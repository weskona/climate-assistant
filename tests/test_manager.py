"""Behaviour tests for window contacts, restart handling, external sensors and schedules."""
from __future__ import annotations

from datetime import datetime, timezone
from unittest.mock import patch

from .conftest import EXT, TRV, WINDOW, trv_state

DEV = {TRV: {"window_sensors": [WINDOW], "window_open_delay": 0, "window_close_delay": 0}}


async def test_restart_with_open_window_pauses_trv(hass, make_manager):
    trv_state(hass, "heat")
    hass.states.async_set(WINDOW, "on")
    manager = await make_manager({"devices": DEV})
    assert hass.states.get(TRV).state == "off"
    assert manager.snapshot()[0]["paused"] is True
    assert manager.snapshot()[0]["window_open"] is True


async def test_restart_window_closed_while_paused_resumes(hass, make_manager):
    """HA was down while paused; window got closed meanwhile -> restore desired state."""
    trv_state(hass, "off", target=5)
    hass.states.async_set(WINDOW, "off")
    await make_manager(
        {"devices": DEV},
        stored={"devices": {TRV: {"paused": True, "mode": "heat", "target": 21.0}}, "applied": {}},
    )
    state = hass.states.get(TRV)
    assert state.state == "heat"
    assert state.attributes["temperature"] == 21.0


async def test_restart_window_closed_not_paused_leaves_trv_alone(hass, make_manager):
    trv_state(hass, "heat", target=19)
    hass.states.async_set(WINDOW, "off")
    await make_manager({"devices": DEV})
    assert hass.calls == []


async def test_restart_window_unknown_waits_then_reacts(hass, make_manager):
    trv_state(hass, "heat")
    hass.states.async_set(WINDOW, "unavailable")
    manager = await make_manager({"devices": DEV})
    assert hass.states.get(TRV).state == "heat"  # nothing decided yet
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"
    assert manager.snapshot()[0]["paused"] is True


async def test_window_open_close_cycle(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    await make_manager({"devices": DEV})
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"
    hass.states.async_set(WINDOW, "off")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat"
    assert hass.states.get(TRV).attributes["temperature"] == 21.0


async def test_trv_without_off_mode_gets_min_temp(hass, make_manager):
    trv_state(hass, "heat", target=21, modes=("heat",))
    hass.states.async_set(WINDOW, "on")
    await make_manager({"devices": DEV})
    assert hass.states.get(TRV).attributes["temperature"] == 5


async def test_user_target_during_pause_is_kept_for_resume(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "on")
    manager = await make_manager({"devices": DEV})
    await manager.async_set_target(TRV, 23)
    assert hass.states.get(TRV).state == "off"
    hass.states.async_set(WINDOW, "off")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).attributes["temperature"] == 23.0


async def test_external_sensor_shifts_setpoint(hass, make_manager):
    trv_state(hass, "heat", cur=24.0, target=21)  # TRV sits on a hot radiator
    hass.states.async_set(EXT, "20.0")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": EXT}}})
    await manager.async_set_target(TRV, 21)
    # room is 20.0, TRV thinks 24.0 -> TRV must be told 21 + 4 = 25
    assert hass.states.get(TRV).attributes["temperature"] == 25.0
    snap = manager.snapshot()[0]
    assert snap["current"] == 20.0 and snap["target"] == 21.0


async def test_manual_change_on_trv_is_adopted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_target(TRV, 21)
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 24.0})
    await hass.async_block_till_done()
    assert manager.snapshot()[0]["target"] == 24.0


async def test_schedule_applies_latest_block_once(hass, make_manager):
    trv_state(hass, "heat", target=17)
    schedule = {
        "id": "s1",
        "name": "Week",
        "enabled": True,
        "entities": [TRV],
        "entries": [
            {"days": [0, 1, 2, 3, 4], "time": "06:00", "temperature": 21},
            {"days": [0, 1, 2, 3, 4], "time": "22:00", "profile": "eco"},
        ],
    }
    manager = await make_manager({"schedules": [schedule]}, start=False)
    monday_7 = datetime(2026, 11, 30, 7, 0, tzinfo=timezone.utc)  # a Monday
    with patch("custom_components.heat_assistant.manager.dt_util.now", return_value=monday_7):
        manager._started = True
        await manager._async_run_schedules()
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    # a manual change afterwards is not overridden within the same block
    hass.calls.clear()
    with patch("custom_components.heat_assistant.manager.dt_util.now", return_value=monday_7):
        await manager._async_run_schedules()
    assert hass.calls == []
    # night block uses the eco profile
    monday_23 = datetime(2026, 11, 30, 23, 0, tzinfo=timezone.utc)
    with patch("custom_components.heat_assistant.manager.dt_util.now", return_value=monday_23):
        await manager._async_run_schedules()
    assert hass.states.get(TRV).attributes["temperature"] == 18.0


async def test_schedule_on_weekend_uses_friday_night_block(hass, make_manager):
    trv_state(hass, "heat", target=21)
    schedule = {"id": "s1", "name": "W", "entities": [TRV],
                "entries": [{"days": [4], "time": "22:00", "temperature": 16}]}
    manager = await make_manager({"schedules": [schedule]}, start=False)
    sunday = datetime(2026, 11, 29, 12, 0, tzinfo=timezone.utc)
    with patch("custom_components.heat_assistant.manager.dt_util.now", return_value=sunday):
        manager._started = True
        await manager._async_run_schedules()
    assert hass.states.get(TRV).attributes["temperature"] == 16.0
