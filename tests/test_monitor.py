"""Problems that need attention, and the away mode."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from .conftest import TRV, trv_state

T0 = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)


def minutes(n):
    return T0 + timedelta(minutes=n)


async def test_an_unreachable_device_is_a_problem_only_after_a_while(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    hass.states.async_set(TRV, "unavailable")
    assert await manager.monitor.async_evaluate(minutes(0)) is False and manager.monitor.active() == []
    assert await manager.monitor.async_evaluate(minutes(11)) is True
    [problem] = manager.monitor.active()
    assert (problem["entity_id"], problem["kind"]) == (TRV, "offline")
    assert "problem" in [e["kind"] for e in manager.log]
    hass.states.async_set(TRV, "heat", {"hvac_modes": ["off", "heat"], "temperature": 21, "current_temperature": 20})
    assert await manager.monitor.async_evaluate(minutes(12)) is True and manager.monitor.active() == []
    assert "problem_cleared" in [e["kind"] for e in manager.log]


async def test_a_device_that_takes_no_commands_is_a_problem(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager._retry_count[TRV] = 3  # the retries keep failing
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert [p["kind"] for p in manager.monitor.active()] == ["no_response"]


async def test_a_radiator_that_stays_cold_with_the_valve_open_is_a_problem(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    with patch.object(manager, "valve_position", return_value=100.0):
        await manager.monitor.async_evaluate(minutes(0))
        await manager.monitor.async_evaluate(minutes(30))
        assert manager.monitor.active() == []  # not long enough yet
        await manager.monitor.async_evaluate(minutes(50))
        [problem] = manager.monitor.active()
        assert problem["kind"] == "cold" and problem["minutes"] >= 45
        trv_state(hass, "heat", target=21, cur=19.0)  # it got warmer after all
        await manager.monitor.async_evaluate(minutes(60))
        assert manager.monitor.active() == []


async def test_a_warming_room_is_no_problem_even_with_the_valve_open(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    with patch.object(manager, "valve_position", return_value=100.0):
        for i, temp in enumerate((18.0, 18.5, 19.0, 19.5, 20.0)):
            trv_state(hass, "heat", target=21, cur=temp)
            await manager.monitor.async_evaluate(minutes(i * 15))
    assert manager.monitor.active() == []


async def test_problems_are_sent_to_the_chosen_notification_target(hass, make_manager):
    calls = []

    async def notify(call):
        calls.append(call.data)

    hass.services.async_register("notify", "mobile_app_test", notify)
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"notify_service": "notify.mobile_app_test"})
    hass.states.async_set(TRV, "unavailable")
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert len(calls) == 1 and calls[0]["title"] == "Climate Assistant" and "not reachable" in calls[0]["message"]
    await manager.monitor.async_evaluate(minutes(20))
    assert len(calls) == 1  # once per problem, not every minute


async def test_the_problem_sensor_and_the_snapshot_list_the_problems(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant import binary_sensor
    from custom_components.climate_assistant.const import DOMAIN

    trv_state(hass, "heat", target=21)
    manager = await make_manager({}, start=False)
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    added = []
    hass.data[DOMAIN] = {"abc": manager}
    await binary_sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    sensor = next(e for e in added if e.unique_id == "abc_problems")
    assert sensor.is_on is False and sensor.extra_state_attributes["count"] == 0
    manager._retry_count[TRV] = 3
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert sensor.is_on is True and sensor.extra_state_attributes["problems"][0]["kind"] == "no_response"
    assert manager.snapshot()["problems"][0]["entity_id"] == TRV


# ------------------------------------------------------------------ away mode
PERSON = "person.anna"


async def away_manager(hass, make_manager, delay=0, **extra):
    hass.states.async_set(PERSON, "home")
    trv_state(hass, "heat", target=21)
    return await make_manager({"presence_entities": [PERSON], "away_delay": delay, "profiles": {"comfort": 21, "eco": 18, "away": 16}, **extra})


async def test_nobody_home_holds_the_away_temperature_and_coming_back_restores_the_wish(hass, make_manager):
    manager = await away_manager(hass, make_manager)
    manager._dev(TRV)["target"] = 21.0
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True and manager._dev(TRV)["target"] == 16.0 and manager.snapshot()["away"] is True
    assert hass.states.get(TRV).attributes["temperature"] == 16.0
    hass.states.async_set(PERSON, "home")
    await hass.async_block_till_done()
    assert manager.away is False and manager._dev(TRV)["target"] == 21.0
    assert [e["kind"] for e in manager.log if e["kind"].startswith("away")] == ["away_on", "away_off"]


async def test_away_waits_for_the_delay_and_a_lower_wish_is_not_raised(hass, make_manager):
    manager = await away_manager(hass, make_manager, delay=10)
    manager._dev(TRV)["target"] = 14.0
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        hass.states.async_set(PERSON, "not_home")
        await hass.async_block_till_done()
    assert manager.away is False and [d for d, _ in scheduled] == [600]  # not yet
    await scheduled[0][1](None)
    assert manager.away is True and manager._dev(TRV)["target"] == 14.0  # 14 is lower than 16: kept


async def test_somebody_back_before_the_delay_cancels_away(hass, make_manager):
    manager = await away_manager(hass, make_manager, delay=10)
    cancelled = []
    with patch("custom_components.climate_assistant.manager.async_call_later", lambda _h, _d, _a: (lambda: cancelled.append(1))):
        hass.states.async_set(PERSON, "not_home")
        await hass.async_block_till_done()
        hass.states.async_set(PERSON, "home")
        await hass.async_block_till_done()
    assert cancelled and manager.away is False


async def test_vacation_wins_over_away_and_schedules_pause_while_away(hass, make_manager):
    manager = await away_manager(hass, make_manager)
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True
    await manager.async_set_vacation(True)  # vacation takes over: away ends, the wish is given back first
    assert manager.vacation is True and manager.away is False
    await manager.async_set_vacation(False)  # nobody is home: away starts again
    assert manager.away is True


async def test_an_air_conditioner_is_not_touched_by_away_mode(hass, make_manager):
    hass.states.async_set(PERSON, "home")
    trv_state(hass, "heat", target=21)
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id="climate.ac")
    manager = await make_manager({"entities": [TRV, "climate.ac"], "presence_entities": [PERSON], "away_delay": 0})
    manager._dev(TRV)["target"] = 21.0
    manager._dev("climate.ac")["target"] = 24.0
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True and manager._dev(TRV)["target"] == 16.0 and manager._dev("climate.ac")["target"] == 24.0
