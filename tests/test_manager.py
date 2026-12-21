"""Behaviour tests for window contacts, restart handling, external sensors and schedules."""
from __future__ import annotations

from datetime import datetime, timezone
from unittest.mock import patch

import time

import pytest

from custom_components.climate_assistant import manager as manager_module

from .conftest import EXT, TRV, WINDOW, trv_state

DEV = {TRV: {"window_sensors": [WINDOW], "window_open_delay": 0, "window_close_delay": 0}}


async def test_restart_with_open_window_pauses_trv(hass, make_manager):
    trv_state(hass, "heat")
    hass.states.async_set(WINDOW, "on")
    manager = await make_manager({"devices": DEV})
    assert hass.states.get(TRV).state == "off"
    assert manager.snapshot()["devices"][0]["paused"] is True
    assert manager.snapshot()["devices"][0]["window_open"] is True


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
    assert manager.snapshot()["devices"][0]["paused"] is True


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
    snap = manager.snapshot()["devices"][0]
    assert snap["current"] == 20.0 and snap["target"] == 21.0


async def test_manual_change_on_trv_is_adopted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_target(TRV, 21)
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 24.0})
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 24.0


def _plan(**extra):
    schedule = {
        "id": "s1",
        "name": "Week",
        "enabled": True,
        "entities": [TRV],
        "entries": [
            {"days": [0, 1, 2, 3, 4], "start": "06:00", "end": "22:00"},
            {"days": [5, 6], "start": "08:00", "end": "23:00"},
        ],
    }
    return {"schedules": [schedule], "plan": {"target": 21, "setback": 17}, **extra}


def _at(year, month, day, hour, minute=0):
    return datetime(year, month, day, hour, minute, tzinfo=timezone.utc)


MONDAY = (2026, 11, 30)
SATURDAY = (2026, 11, 28)


class _FixedClock:
    """The manager's clock: like Home Assistant's dt module, but "now" is a Monday at noon (plans are active)."""

    def __getattr__(self, name):
        from homeassistant.util import dt as real

        return getattr(real, name)

    def now(self, *args, **kwargs):
        return _at(*MONDAY, 12)


@pytest.fixture(autouse=True)
def _monday_noon(monkeypatch):
    """Tests must not depend on the time of day or the weekday they run on."""
    from custom_components.climate_assistant import manager as manager_module

    monkeypatch.setattr(manager_module, "dt_util", _FixedClock())


async def _run(manager, when):
    with patch("custom_components.climate_assistant.manager.dt_util.now", return_value=when):
        manager._started = True
        await manager._async_run_schedules()


async def test_plan_active_uses_target_inactive_uses_setback(hass, make_manager):
    trv_state(hass, "heat", target=10)
    manager = await make_manager(_plan(), start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    await _run(manager, _at(*MONDAY, 23))
    assert hass.states.get(TRV).attributes["temperature"] == 17.0
    await _run(manager, _at(*SATURDAY, 7))  # weekend window starts at 08:00
    assert hass.states.get(TRV).attributes["temperature"] == 17.0
    await _run(manager, _at(*SATURDAY, 9))
    assert hass.states.get(TRV).attributes["temperature"] == 21.0


async def test_manual_change_is_kept_until_next_plan_change(hass, make_manager):
    trv_state(hass, "heat", target=10)
    manager = await make_manager(_plan(), start=False)
    await _run(manager, _at(*MONDAY, 7))
    await manager.async_set_target(TRV, 23)
    hass.calls.clear()
    await _run(manager, _at(*MONDAY, 12))  # still inside the same window
    assert hass.calls == []
    assert hass.states.get(TRV).attributes["temperature"] == 23.0
    await _run(manager, _at(*MONDAY, 22, 30))  # window ended
    assert hass.states.get(TRV).attributes["temperature"] == 17.0


async def test_window_over_midnight(hass, make_manager):
    trv_state(hass, "heat", target=10)
    options = _plan()
    options["schedules"][0]["entries"] = [{"days": [4], "start": "22:00", "end": "06:00"}]  # Friday night
    manager = await make_manager(options, start=False)
    await _run(manager, _at(2026, 11, 27, 23))  # Friday 23:00
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    await _run(manager, _at(2026, 11, 28, 5))  # Saturday 05:00 - still Friday's window
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    await _run(manager, _at(2026, 11, 28, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 17.0


async def test_preheat_starts_before_window(hass, make_manager):
    trv_state(hass, "heat", target=10)
    options = _plan(devices={TRV: {"preheat_minutes": 30}})
    manager = await make_manager(options, start=False)
    await _run(manager, _at(*MONDAY, 5, 29))
    assert hass.states.get(TRV).attributes["temperature"] == 17.0
    await _run(manager, _at(*MONDAY, 5, 30))
    assert hass.states.get(TRV).attributes["temperature"] == 21.0


async def test_device_overrides_global_plan_temperatures(hass, make_manager):
    trv_state(hass, "heat", target=10)
    options = _plan(devices={TRV: {"target_temp": 22.5, "setback_temp": 15}})
    manager = await make_manager(options, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 22.5
    await _run(manager, _at(*MONDAY, 23))
    assert hass.states.get(TRV).attributes["temperature"] == 15.0


async def test_device_without_schedule_is_not_touched(hass, make_manager):
    trv_state(hass, "heat", target=19)
    manager = await make_manager({"schedules": []}, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.calls == []


async def test_disabled_schedule_is_ignored(hass, make_manager):
    trv_state(hass, "heat", target=19)
    options = _plan()
    options["schedules"][0]["enabled"] = False
    manager = await make_manager(options, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.calls == []


async def test_window_temperature_instead_of_off(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    options = {"devices": DEV, "plan": {"target": 21, "setback": 17, "window": 6}}
    await make_manager(options)
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    state = hass.states.get(TRV)
    assert state.state == "heat" and state.attributes["temperature"] == 6.0
    hass.states.async_set(WINDOW, "off")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).attributes["temperature"] == 21.0


async def test_device_window_temperature_override(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "on")
    dev = {TRV: {**DEV[TRV], "window_temp": 7}}
    await make_manager({"devices": dev, "plan": {"target": 21, "setback": 17}})
    assert hass.states.get(TRV).attributes["temperature"] == 7.0


async def test_vacation_mode_holds_setback_and_restores(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager(_plan(), start=False)
    await manager.async_set_target(TRV, 22)
    await manager.async_set_vacation(True)
    assert hass.states.get(TRV).attributes["temperature"] == 17.0
    assert manager.snapshot()["vacation"] is True
    await _run(manager, _at(*MONDAY, 7))  # schedules are paused during vacation
    assert hass.states.get(TRV).attributes["temperature"] == 17.0
    await manager.async_set_vacation(False)
    assert manager.vacation is False


async def test_vacation_survives_restart(hass, make_manager):
    trv_state(hass, "heat", target=17)
    manager = await make_manager(
        {}, stored={"devices": {TRV: {"target": 17.0, "mode": "heat"}}, "applied": {}, "vacation": True}
    )
    assert manager.vacation is True


def _kinds(manager, entity_id=TRV):
    return [e["kind"] for e in manager.log if e["entity_id"] == entity_id]


async def test_activity_log_records_window_cycle(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    manager = await make_manager({"devices": DEV})
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    hass.states.async_set(WINDOW, "off")
    await hass.async_block_till_done()
    kinds = _kinds(manager)
    for expected in ("check", "window_open", "paused", "send", "window_closed", "resumed"):
        assert expected in kinds, (expected, kinds)
    assert kinds.index("window_open") < kinds.index("paused") < kinds.index("window_closed") < kinds.index("resumed")
    paused = next(e for e in manager.log if e["kind"] == "paused")
    assert paused["category"] == "window" and "open window" in paused["msg"]


async def test_log_entries_have_readable_message_and_are_published(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    seen = []
    hass.bus.async_listen("climate_assistant_event", lambda e: seen.append(e.data))
    await manager.async_set_target(TRV, 22.5)
    await hass.async_block_till_done()
    entry = next(e for e in manager.log if e["kind"] == "target_set")
    assert entry["msg"] == "Target set to 22.5" and entry["category"] == "user"
    assert any(d["kind"] == "target_set" and d["entity_id"] == TRV for d in seen)


async def test_plan_changes_and_commands_are_logged(hass, make_manager):
    trv_state(hass, "heat", target=10)
    manager = await make_manager(_plan(), start=False)
    await _run(manager, _at(*MONDAY, 7))
    await _run(manager, _at(*MONDAY, 23))
    kinds = _kinds(manager)
    assert kinds.count("plan_active") == 1 and kinds.count("plan_inactive") == 1
    assert "send" in kinds


async def test_log_is_capped_and_persisted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    for i in range(manager_module._LOG_LIMIT + 50):
        manager._event(TRV, "target_set", value=i)
    assert len(manager.log) == manager_module._LOG_LIMIT
    await manager._store.async_save(manager._data)
    again = await make_manager(start=False)
    await again._store.async_load()  # no crash loading what we saved


async def test_valve_position_from_attribute_and_logged(hass, make_manager):
    trv_state(hass, "heat", target=21)
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "pi_heating_demand": 0})
    manager = await make_manager()
    assert manager.snapshot()["devices"][0]["valve"] == 0.0
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "pi_heating_demand": 3})  # tiny change: no log
    hass.states.async_set(TRV, "heat", {**hass.states.get(TRV).attributes, "pi_heating_demand": 55})
    await hass.async_block_till_done()
    valves = [e for e in manager.log if e["kind"] == "valve"]
    assert [e["data"]["value"] for e in valves] == [0, 55]
    assert manager.snapshot()["devices"][0]["valve"] == 55.0


async def test_valve_position_from_configured_sensor(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set("sensor.valve", "40")
    manager = await make_manager({"devices": {TRV: {"valve_sensor": "sensor.valve"}}})
    assert manager.snapshot()["devices"][0]["valve"] == 40.0
    hass.states.async_set("sensor.valve", "unavailable")
    assert manager.snapshot()["devices"][0]["valve"] is None


async def test_state_is_imported_from_pre_rename_storage(hass, make_manager):
    from homeassistant.helpers.storage import Store
    from custom_components.climate_assistant.const import LEGACY_STORAGE_KEY, STORAGE_VERSION

    trv_state(hass, "heat", target=19)
    await Store(hass, STORAGE_VERSION, LEGACY_STORAGE_KEY).async_save(
        {"devices": {TRV: {"target": 22.0, "mode": "heat"}}, "applied": {}, "vacation": True, "log": []}
    )
    manager = await make_manager()
    assert manager.vacation is True
    assert manager.snapshot()["devices"][0]["target"] == 22.0
    assert "migrated" in [e["kind"] for e in manager.log]


async def test_own_storage_wins_over_legacy_storage(hass, make_manager):
    from homeassistant.helpers.storage import Store
    from custom_components.climate_assistant.const import LEGACY_STORAGE_KEY, STORAGE_VERSION

    trv_state(hass, "heat", target=19)
    await Store(hass, STORAGE_VERSION, LEGACY_STORAGE_KEY).async_save({"devices": {TRV: {"target": 30.0}}, "applied": {}})
    manager = await make_manager({}, stored={"devices": {TRV: {"target": 20.0, "mode": "heat"}}, "applied": {}})
    assert manager.snapshot()["devices"][0]["target"] == 20.0
    assert "migrated" not in [e["kind"] for e in manager.log]


# ---------------------------------------------------------------- areas
def _living_room(hass):
    """Living room with two TRVs and three windows, plus a window in another room."""
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    ent_reg, areas = er.async_get(hass), ar.async_get(hass)
    living, bath = areas.async_create("Wohnzimmer"), areas.async_create("Bad")

    def register(domain, uid, name, area, device_class=None):
        entry = ent_reg.async_get_or_create(domain, "test", uid, suggested_object_id=name, original_device_class=device_class)
        ent_reg.async_update_entity(entry.entity_id, area_id=area.id)
        return entry.entity_id

    trvs = [register("climate", f"t{i}", f"trv{i}", living) for i in (1, 2)]
    windows = [register("binary_sensor", f"w{i}", f"fenster{i}", living, "window") for i in (1, 2, 3)]
    other = register("binary_sensor", "wb", "bad_fenster", bath, "window")
    for trv in trvs:
        trv_state(hass, "heat", target=21, entity_id=trv)
    for window in [*windows, other]:
        hass.states.async_set(window, "off")
    return trvs, windows, other, living


def _no_delay(*trvs, **extra):
    return {"entities": list(trvs), "devices": {t: {"window_open_delay": 0, "window_close_delay": 0, **extra} for t in trvs}}


async def test_any_window_in_area_switches_all_trvs_in_area_off_and_back_on(hass, make_manager):
    trvs, windows, _other, _area = _living_room(hass)
    await make_manager(_no_delay(*trvs))
    hass.states.async_set(windows[0], "on")
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["off", "off"]
    hass.states.async_set(windows[1], "on")  # a second window opens
    await hass.async_block_till_done()
    hass.states.async_set(windows[0], "off")  # first one closes, second still open
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["off", "off"]
    hass.states.async_set(windows[1], "off")  # all closed
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["heat", "heat"]
    assert [hass.states.get(t).attributes["temperature"] for t in trvs] == [21.0, 21.0]


async def test_window_in_other_area_has_no_effect(hass, make_manager):
    trvs, _windows, other, _area = _living_room(hass)
    await make_manager(_no_delay(*trvs))
    hass.states.async_set(other, "on")
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["heat", "heat"]


async def test_device_can_opt_out_of_area_contacts(hass, make_manager):
    trvs, windows, _other, _area = _living_room(hass)
    options = _no_delay(*trvs)
    options["devices"][trvs[1]]["use_area_windows"] = False
    await make_manager(options)
    hass.states.async_set(windows[0], "on")
    await hass.async_block_till_done()
    assert hass.states.get(trvs[0]).state == "off"
    assert hass.states.get(trvs[1]).state == "heat"


async def test_area_contacts_can_be_switched_off_globally(hass, make_manager):
    trvs, windows, _other, _area = _living_room(hass)
    await make_manager({**_no_delay(*trvs), "area_windows": False})
    hass.states.async_set(windows[0], "on")
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["heat", "heat"]


async def test_open_window_at_startup_pauses_every_trv_in_the_area(hass, make_manager):
    trvs, windows, _other, _area = _living_room(hass)
    hass.states.async_set(windows[2], "on")
    manager = await make_manager(_no_delay(*trvs))
    assert [hass.states.get(t).state for t in trvs] == ["off", "off"]
    assert all(d["paused"] for d in manager.snapshot()["devices"])
    assert set(manager.snapshot()["devices"][0]["area_contacts"]) == set(windows)


async def test_moving_a_window_into_the_area_is_picked_up(hass, make_manager):
    from homeassistant.helpers import entity_registry as er

    trvs, _windows, other, area = _living_room(hass)
    await make_manager(_no_delay(*trvs))
    hass.states.async_set(other, "on")  # open, but in the bathroom
    await hass.async_block_till_done()
    assert hass.states.get(trvs[0]).state == "heat"
    er.async_get(hass).async_update_entity(other, area_id=area.id)  # now it belongs to the living room
    await hass.async_block_till_done()
    assert [hass.states.get(t).state for t in trvs] == ["off", "off"]


async def test_snapshot_lists_the_schedules_of_a_device(hass, make_manager):
    trv_state(hass, "heat", target=19)
    options = _plan()
    options["schedules"].append({"id": "s2", "name": "Urlaub", "enabled": False, "entities": [TRV],
                                 "entries": [{"days": [0], "start": "06:00", "end": "07:00"}]})
    options["schedules"].append({"id": "s3", "name": "Other", "enabled": True, "entities": ["climate.other"], "entries": []})
    manager = await make_manager(options, start=False)
    assert manager.snapshot()["devices"][0]["schedules"] == ["Week"]  # disabled and foreign plans are not listed


# ------------------------------------------------------------ device entities
def _trv_device(hass, with_valve=True):
    """A thermostat that shares a device with battery, valve and other entities."""
    from unittest.mock import patch

    from homeassistant.helpers import entity_registry as er

    ent_reg = er.async_get(hass)

    def register(domain, uid, name, device_class=None, key=None):
        entry = ent_reg.async_get_or_create(
            domain, "test", uid, suggested_object_id=name, original_device_class=device_class,
            translation_key=key, device_id="dev1",
        )
        return entry.entity_id

    with patch.object(er, "_validate_item", lambda *a, **k: None):
        register("climate", "c", "trv")
        ids = {
            "battery": register("sensor", "b", "trv_battery", "battery"),
            **({"valve": register("sensor", "v", "trv_pi_heating_demand")} if with_valve else {}),
            "offset": register("number", "o", "trv_local_temperature_calibration"),
            "child": register("switch", "k", "trv_child_lock"),
            "closing": register("number", "x", "trv_valve_closing_degree"),
        }
        other = ent_reg.async_get_or_create("sensor", "test", "foreign", suggested_object_id="other_device_sensor")
    return "climate.trv", ids, other.entity_id


async def test_battery_valve_and_device_entities_are_found(hass, make_manager):
    trv, ids, other = _trv_device(hass)
    trv_state(hass, "heat", target=21, entity_id=trv)
    hass.states.async_set(ids["battery"], "85")
    hass.states.async_set(ids["valve"], "35")
    manager = await make_manager({"entities": [trv]})
    snap = manager.snapshot()["devices"][0]
    assert snap["battery"] == 85.0 and snap["battery_low"] is False
    assert snap["valve"] == 35.0 and snap["valve_source"] == ids["valve"]
    assert set(snap["device_entities"]) == set(ids.values())  # not the thermostat itself, not other devices
    assert other not in snap["device_entities"]


async def test_valve_config_closing_degree_is_not_mistaken_for_valve_position(hass, make_manager):
    trv, ids, _other = _trv_device(hass, with_valve=False)  # only a *setting* named valve_closing_degree
    trv_state(hass, "heat", target=21, entity_id=trv)
    hass.states.async_set(ids["closing"], "100")
    manager = await make_manager({"entities": [trv]})
    assert manager.valve_entity(trv) is None
    assert manager.snapshot()["devices"][0]["valve"] is None


async def test_low_battery_is_logged_once_until_it_recovers(hass, make_manager):
    trv, ids, _other = _trv_device(hass)
    trv_state(hass, "heat", target=21, entity_id=trv)
    hass.states.async_set(ids["battery"], "50")
    manager = await make_manager({"entities": [trv]})
    for level in ("19", "15", "12"):
        hass.states.async_set(ids["battery"], level)
        await hass.async_block_till_done()
    assert [e["kind"] for e in manager.log].count("battery_low") == 1
    hass.states.async_set(ids["battery"], "90")  # new battery
    await hass.async_block_till_done()
    hass.states.async_set(ids["battery"], "10")
    await hass.async_block_till_done()
    assert [e["kind"] for e in manager.log].count("battery_low") == 2
    assert manager.snapshot()["devices"][0]["battery_low"] is True


# ---------------------------------------------------------------- summer mode
SUMMER = "input_boolean.sommer"


def _register_switchable(hass, entity_id=SUMMER, domain="input_boolean"):
    async def turn_on(call):
        hass.states.async_set(call.data["entity_id"], "on")

    async def turn_off(call):
        hass.states.async_set(call.data["entity_id"], "off")

    hass.services.async_register(domain, "turn_on", turn_on)
    hass.services.async_register(domain, "turn_off", turn_off)


async def test_summer_mode_without_entity_switches_off_and_restores(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_summer(True)
    assert hass.states.get(TRV).state == "off"
    snap = manager.snapshot()
    assert snap["summer"] is True and snap["summer_entity"] is None and snap["summer_controllable"] is True
    await manager.async_set_summer(False)
    state = hass.states.get(TRV)
    assert state.state == "heat" and state.attributes["temperature"] == 21.0  # desired state restored
    assert [e["kind"] for e in manager.log].count("summer_on") == 1


async def test_summer_mode_follows_the_configured_entity(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(SUMMER, "off")
    manager = await make_manager({"summer_entity": SUMMER})
    assert hass.states.get(TRV).state == "heat"
    hass.states.async_set(SUMMER, "on")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off" and manager.summer is True
    hass.states.async_set(SUMMER, "unavailable")  # unknown: keep the last mode
    await hass.async_block_till_done()
    assert manager.summer is True and hass.states.get(TRV).state == "off"
    hass.states.async_set(SUMMER, "off")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat" and manager.summer is False


async def test_a_winter_mode_entity_works_the_other_way_round(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set("input_boolean.winter", "on")
    manager = await make_manager({"summer_entity": "input_boolean.winter", "summer_invert": True})
    assert manager.summer is False and hass.states.get(TRV).state == "heat"  # on = winter
    hass.states.async_set("input_boolean.winter", "off")
    await hass.async_block_till_done()
    assert manager.summer is True and hass.states.get(TRV).state == "off"  # off = summer
    async def turn_on(call):
        hass.states.async_set("input_boolean.winter", "on")

    hass.services.async_register("input_boolean", "turn_on", turn_on)
    await manager.async_set_summer(False)  # winter mode on = the entity is switched on
    await hass.async_block_till_done()
    assert hass.states.get("input_boolean.winter").state == "on" and manager.summer is False


async def test_summer_entity_on_at_startup_switches_everything_off(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(SUMMER, "on")
    manager = await make_manager({"summer_entity": SUMMER})
    assert hass.states.get(TRV).state == "off" and manager.summer is True
    assert "summer_on" in [e["kind"] for e in manager.log]


async def test_summer_mode_is_kept_across_a_restart_when_the_entity_is_unknown(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(SUMMER, "unavailable")
    manager = await make_manager(
        {"summer_entity": SUMMER}, stored={"devices": {TRV: {"target": 21.0, "mode": "heat"}}, "applied": {}, "summer": True}
    )
    assert manager.summer is True and hass.states.get(TRV).state == "off"


async def test_window_temperature_is_not_used_in_summer_mode(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    options = {"devices": DEV, "plan": {"target": 21, "setback": 17, "window": 6}}
    manager = await make_manager(options)
    await manager.async_set_summer(True)
    hass.states.async_set(WINDOW, "on")  # would normally set 6 degrees
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"
    await manager.async_set_summer(False)  # window still open: stays paused, not heating
    assert manager.snapshot()["devices"][0]["paused"] is True


async def test_schedules_are_paused_in_summer_mode_and_resume_after(hass, make_manager):
    trv_state(hass, "heat", target=10)
    manager = await make_manager(_plan(), start=False)
    manager._init_desired(TRV)  # what the startup does: learn the device's current mode and target
    await manager.async_set_summer(True)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).state == "off"
    with patch("custom_components.climate_assistant.manager.dt_util.now", return_value=_at(*MONDAY, 7)):
        await manager.async_set_summer(False)
    state = hass.states.get(TRV)
    assert state.state == "heat" and state.attributes["temperature"] == 21.0  # the plan applies again


async def test_device_coming_back_in_summer_mode_is_switched_off_again(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_summer(True)
    hass.states.async_set(TRV, "unavailable")
    await hass.async_block_till_done()
    trv_state(hass, "heat", target=21)  # e.g. a valve that rebooted into heat mode
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off" and manager.summer is True


async def test_manual_changes_during_summer_mode_are_not_adopted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_summer(True)
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 28.0})
    await hass.async_block_till_done()
    await manager.async_set_summer(False)
    assert manager.snapshot()["devices"][0]["target"] == 21.0  # the pre-summer state, not the manual 28


async def test_thermostat_without_off_mode_goes_to_minimum_temperature_in_summer(hass, make_manager):
    trv_state(hass, "heat", target=21, modes=("heat",))
    manager = await make_manager()
    await manager.async_set_summer(True)
    assert hass.states.get(TRV).attributes["temperature"] == 5


async def test_switching_summer_mode_switches_the_configured_entity(hass, make_manager):
    trv_state(hass, "heat", target=21)
    _register_switchable(hass)
    hass.states.async_set(SUMMER, "off")
    manager = await make_manager({"summer_entity": SUMMER})
    await manager.async_set_summer(True)
    await hass.async_block_till_done()
    assert hass.states.get(SUMMER).state == "on" and hass.states.get(TRV).state == "off"
    await manager.async_set_summer(False)
    await hass.async_block_till_done()
    assert hass.states.get(SUMMER).state == "off" and hass.states.get(TRV).state == "heat"


async def test_read_only_summer_entity_cannot_be_switched_from_here(hass, make_manager):
    from homeassistant.exceptions import ServiceValidationError

    trv_state(hass, "heat", target=21)
    hass.states.async_set("binary_sensor.sommer", "off")
    manager = await make_manager({"summer_entity": "binary_sensor.sommer"})
    assert manager.snapshot()["summer_controllable"] is False
    with pytest.raises(ServiceValidationError):
        await manager.async_set_summer(True)
    hass.states.async_set("binary_sensor.sommer", "on")  # but it still drives the mode
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"


# ------------------------------------------------ temperatures live in the heating plan
def _plans(*extra):
    """Plans for TRV: Mon-Fri 06-22; further plans can be given as dicts."""
    base = {"id": "p1", "name": "Week", "enabled": True, "entities": [TRV],
            "entries": [{"days": [0, 1, 2, 3, 4], "start": "06:00", "end": "22:00"}]}
    return [base, *extra]


async def test_plan_temperatures_come_from_the_plan(hass, make_manager):
    trv_state(hass, "heat", target=10)
    plans = _plans()
    plans[0].update({"target": 23, "setback": 15})
    manager = await make_manager({"schedules": plans, "plan": {"target": 21, "setback": 17}}, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 23.0  # not the global 21
    await _run(manager, _at(*MONDAY, 23))
    assert hass.states.get(TRV).attributes["temperature"] == 15.0  # not the global 17


async def test_each_plan_has_its_own_temperatures(hass, make_manager):
    trv_state(hass, "heat", target=10)
    weekend = {"id": "p2", "name": "Weekend", "enabled": True, "entities": [TRV], "target": 25, "setback": 14,
               "entries": [{"days": [5, 6], "start": "08:00", "end": "23:00"}]}
    plans = _plans(weekend)
    plans[0].update({"target": 22, "setback": 16})
    manager = await make_manager({"schedules": plans}, start=False)
    await _run(manager, _at(*SATURDAY, 9))  # only the weekend plan is active: its target applies
    assert hass.states.get(TRV).attributes["temperature"] == 25.0
    await _run(manager, _at(*MONDAY, 9))  # only the week plan is active
    assert hass.states.get(TRV).attributes["temperature"] == 22.0
    await _run(manager, _at(*MONDAY, 23))  # nothing active: setback of the first plan
    assert hass.states.get(TRV).attributes["temperature"] == 16.0


async def test_first_active_plan_wins_when_several_are_active(hass, make_manager):
    trv_state(hass, "heat", target=10)
    second = {"id": "p2", "name": "Boost", "enabled": True, "entities": [TRV], "target": 25,
              "entries": [{"days": [0, 1, 2, 3, 4], "start": "06:00", "end": "22:00"}]}
    plans = _plans(second)
    plans[0]["target"] = 22
    manager = await make_manager({"schedules": plans}, start=False)
    await _run(manager, _at(*MONDAY, 9))
    assert hass.states.get(TRV).attributes["temperature"] == 22.0


async def test_plan_without_temperatures_uses_the_global_defaults(hass, make_manager):
    trv_state(hass, "heat", target=10)
    manager = await make_manager({"schedules": _plans(), "plan": {"target": 20.5, "setback": 16.5}}, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 20.5
    await _run(manager, _at(*MONDAY, 23))
    assert hass.states.get(TRV).attributes["temperature"] == 16.5


async def test_window_open_temperature_comes_from_the_plan(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    plans = _plans()
    plans[0]["window"] = 6
    await make_manager({"devices": DEV, "schedules": plans})
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    state = hass.states.get(TRV)
    assert state.state == "heat" and state.attributes["temperature"] == 6.0  # not switched off


async def test_plan_without_window_temperature_switches_the_device_off(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    await make_manager({"devices": DEV, "schedules": _plans()})
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"


async def test_vacation_mode_uses_the_setback_of_the_plan(hass, make_manager):
    trv_state(hass, "heat", target=21)
    plans = _plans()
    plans[0]["setback"] = 14
    manager = await make_manager({"schedules": plans, "plan": {"target": 21, "setback": 17}})
    await manager.async_set_vacation(True)
    assert hass.states.get(TRV).attributes["temperature"] == 14.0


async def test_older_device_overrides_still_win_over_the_plan(hass, make_manager):
    trv_state(hass, "heat", target=10)
    plans = _plans()
    plans[0].update({"target": 23, "setback": 15})
    manager = await make_manager({"schedules": plans, "devices": {TRV: {"target_temp": 19}}}, start=False)
    await _run(manager, _at(*MONDAY, 7))
    assert hass.states.get(TRV).attributes["temperature"] == 19.0


# --------------------------------------------------------- temperature history
async def test_house_temperature_is_the_average_of_all_devices(hass, make_manager):
    trv_state(hass, "heat", target=19, cur=20.0)
    hass.states.async_set("climate.other", "heat", {"current_temperature": 22.0, "hvac_action": "heating"})
    options = _plan()
    options["entities"] = [TRV, "climate.other"]
    manager = await make_manager(options, start=False)
    assert manager.house_temperature() == (21.0, 1)


async def test_history_is_recorded_and_limited_to_the_requested_hours(hass, make_manager):
    import time

    trv_state(hass, "heat", target=19, cur=20.5)
    manager = await make_manager(_plan(), start=False)
    now = int(time.time())
    manager._data["history"] = [[now - 30 * 3600, 18.0, 0], [now - 3600, 19.0, 1]]
    manager._sample_history(force=True)
    assert [row[1] for row in manager.history(24)] == [19.0, 20.5]  # the 30 hour old sample is left out
    assert len(manager.history(48)) == 3
    manager._sample_history(force=True)  # sampled again within the same minute: ignored
    assert len(manager.history(48)) == 3


async def test_history_is_only_sampled_every_five_minutes(hass, make_manager):
    from unittest.mock import patch

    from homeassistant.util import dt as dt_util

    trv_state(hass, "heat", target=19, cur=20.5)
    manager = await make_manager(_plan(), start=False)
    with patch("custom_components.climate_assistant.manager.dt_util.utcnow", return_value=dt_util.utcnow().replace(minute=7)):
        manager._sample_history()
    assert manager.history(1) == []
    with patch("custom_components.climate_assistant.manager.dt_util.utcnow", return_value=dt_util.utcnow().replace(minute=10)):
        manager._sample_history()
    assert len(manager._data["history"]) == 1


# ------------------------------------------------------ vacation mode entity
VACATION = "input_boolean.urlaub"


async def test_vacation_mode_follows_the_configured_entity(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(VACATION, "off")
    options = {**_plan(), "vacation_entity": VACATION}
    manager = await make_manager(options)
    assert manager.vacation is False
    hass.states.async_set(VACATION, "on")
    await hass.async_block_till_done()
    assert manager.vacation is True and hass.states.get(TRV).attributes["temperature"] == 17.0
    hass.states.async_set(VACATION, "unavailable")  # unknown: keep the last mode
    await hass.async_block_till_done()
    assert manager.vacation is True
    hass.states.async_set(VACATION, "off")
    await hass.async_block_till_done()
    assert manager.vacation is False and hass.states.get(TRV).attributes["temperature"] == 21.0


async def test_vacation_entity_on_at_startup_starts_vacation_mode(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(VACATION, "on")
    manager = await make_manager({**_plan(), "vacation_entity": VACATION})
    assert manager.vacation is True and hass.states.get(TRV).attributes["temperature"] == 17.0


async def test_switching_vacation_mode_switches_the_configured_entity(hass, make_manager):
    trv_state(hass, "heat", target=21)
    _register_switchable(hass, VACATION)
    hass.states.async_set(VACATION, "off")
    manager = await make_manager({**_plan(), "vacation_entity": VACATION})
    await manager.async_set_vacation(True)
    await hass.async_block_till_done()
    assert hass.states.get(VACATION).state == "on" and manager.vacation is True
    await manager.async_set_vacation(False)
    await hass.async_block_till_done()
    assert hass.states.get(VACATION).state == "off" and manager.vacation is False


async def test_read_only_vacation_entity_cannot_be_switched_from_here(hass, make_manager):
    from homeassistant.exceptions import ServiceValidationError

    trv_state(hass, "heat", target=21)
    hass.states.async_set("binary_sensor.urlaub", "off")
    manager = await make_manager({**_plan(), "vacation_entity": "binary_sensor.urlaub"})
    assert manager.snapshot()["vacation_controllable"] is False
    with pytest.raises(ServiceValidationError):
        await manager.async_set_vacation(True)


# ------------------------------------------------------------------- sensors
async def test_room_temperature_averages_the_devices_of_the_area(hass, make_manager):
    trvs, _windows, _other, living = _living_room(hass)
    trv_state(hass, "heat", target=21, cur=20.0, entity_id=trvs[0])
    trv_state(hass, "heat", target=21, cur=22.0, entity_id=trvs[1])
    manager = await make_manager(_no_delay(*trvs))
    assert manager.areas() == [living.id]
    assert manager.area_temperature(living.id) == 21.0
    assert manager.area_temperature("nowhere") is None
    assert manager.house_temperature() == (21.0, 0)


async def test_room_temperature_prefers_the_external_sensor(hass, make_manager):
    trvs, _windows, _other, living = _living_room(hass)
    trv_state(hass, "heat", target=21, cur=25.0, entity_id=trvs[0])
    trv_state(hass, "heat", target=21, cur=25.0, entity_id=trvs[1])
    hass.states.async_set(EXT, "19.0")
    options = _no_delay(*trvs)
    options["devices"][trvs[0]]["temp_sensor"] = EXT
    manager = await make_manager(options)
    assert manager.area_temperature(living.id) == 22.0  # (19 from the sensor + 25) / 2


async def test_sensor_entities_report_house_and_room(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant.sensor import HouseTemperatureSensor, RoomTemperatureSensor

    trvs, _windows, _other, living = _living_room(hass)
    trv_state(hass, "heat", target=21, cur=20.0, entity_id=trvs[0])
    trv_state(hass, "heat", target=21, cur=22.0, entity_id=trvs[1])
    manager = await make_manager(_no_delay(*trvs))
    entry = SimpleNamespace(entry_id="abc")
    house, room = HouseTemperatureSensor(manager, entry), RoomTemperatureSensor(manager, entry, living.id)
    assert house.native_value == 21.0 and house.extra_state_attributes == {"devices": 2, "heating": 0}
    assert room.native_value == 21.0 and room.available is True
    assert room._attr_translation_placeholders == {"area": "Wohnzimmer"}
    assert house.unique_id == "abc_house_temperature" and room.unique_id == f"abc_area_{living.id}"
    hass.states.async_remove(trvs[0])
    hass.states.async_remove(trvs[1])
    assert room.native_value is None and room.available is False
    assert house.native_value is None


async def test_sensor_platform_adds_rooms_that_appear_later(hass, make_manager):
    from types import SimpleNamespace

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    from custom_components.climate_assistant import sensor
    from custom_components.climate_assistant.const import DOMAIN

    registry = er.async_get(hass)
    trv = registry.async_get_or_create("climate", "test", "k1", suggested_object_id="kitchen_trv").entity_id
    trv_state(hass, "heat", target=21, cur=20.0, entity_id=trv)
    manager = await make_manager(_no_delay(trv))
    added, unloads = [], []
    entry = SimpleNamespace(entry_id="abc", async_on_unload=unloads.append)
    hass.data[DOMAIN] = {"abc": manager}
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    assert [type(e).__name__ for e in added] == ["HouseTemperatureSensor", "OpenWindowsSensor", "TiltedWindowsSensor", "OpenCoversSensor", "ClosedCoversSensor"]  # no room yet
    area = ar.async_get(hass).async_create("Küche")
    registry.async_update_entity(trv, area_id=area.id)
    await hass.async_block_till_done()
    assert [type(e).__name__ for e in added] == ["HouseTemperatureSensor", "OpenWindowsSensor", "TiltedWindowsSensor", "OpenCoversSensor", "ClosedCoversSensor", "RoomTemperatureSensor", "RoomScoreSensor", "RoomComfortSensor", "RoomHeatupSensor", "RoomCoolingSensor", "RoomAiringSensor"]
    manager._notify()  # a second change does not add the room twice
    assert len(added) == 11
    assert len(unloads) == 1


async def test_snapshot_reports_the_window_temperature_while_paused(hass, make_manager):
    trv_state(hass, "heat", target=22)
    hass.states.async_set(WINDOW, "off")
    options = {**_plan(), "entities": [TRV], "devices": {TRV: {"window_sensors": [WINDOW], "window_open_delay": 0, "window_close_delay": 0}}}
    options["plan"]["window"] = 7
    manager = await make_manager(options)
    assert manager.snapshot()["devices"][0]["window_target"] is None  # window closed
    hass.states.async_set(WINDOW, "on")
    await hass.async_block_till_done()
    device = manager.snapshot()["devices"][0]
    assert device["paused"] is True and device["window_target"] == 7.0 and device["target"] == 21.0  # the wish stays


# ------------------------------------------------------------- floor sensors
async def _two_floors(hass):
    """Two rooms on two floors, each with one thermostat (20 and 24 degrees), plus one room without a floor."""
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er
    from homeassistant.helpers import floor_registry as fr

    floors, areas, registry = fr.async_get(hass), ar.async_get(hass), er.async_get(hass)
    await floors.async_load()  # the floor registry is not loaded in a bare test core
    ground, upper = floors.async_create("Erdgeschoss"), floors.async_create("Obergeschoss")
    layout = [("Küche", ground.floor_id, 20.0), ("Wohnzimmer", ground.floor_id, 22.0),
              ("Bad", upper.floor_id, 26.0), ("Keller", None, 15.0)]
    trvs = []
    for i, (name, floor, temp) in enumerate(layout):
        area = areas.async_create(name)
        if floor:
            areas.async_update(area.id, floor_id=floor)
        entity = registry.async_get_or_create("climate", "test", f"f{i}", suggested_object_id=f"trv_f{i}").entity_id
        registry.async_update_entity(entity, area_id=area.id)
        trv_state(hass, "heat", target=21, cur=temp, entity_id=entity)
        trvs.append(entity)
    return trvs, ground, upper


async def test_floor_temperature_averages_all_rooms_of_the_floor(hass, make_manager):
    trvs, ground, upper = await _two_floors(hass)
    manager = await make_manager(_no_delay(*trvs))
    assert manager.floors() == sorted([ground.floor_id, upper.floor_id])  # the cellar has no floor
    assert manager.floor_temperature(ground.floor_id) == 21.0  # (20 + 22) / 2
    assert manager.floor_temperature(upper.floor_id) == 26.0
    assert manager.floor_temperature("nope") is None


async def test_floor_sensor_follows_the_floor_name_and_is_added_later(hass, make_manager):
    from types import SimpleNamespace

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import floor_registry as fr

    from custom_components.climate_assistant import sensor
    from custom_components.climate_assistant.const import DOMAIN

    trvs, ground, upper = await _two_floors(hass)
    areas = ar.async_get(hass)
    bath = next(a for a in areas.async_list_areas() if a.name == "Bad")
    areas.async_update(bath.id, floor_id=None)  # the upper floor is empty at first
    manager = await make_manager(_no_delay(*trvs))
    added, entry = [], SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    hass.data[DOMAIN] = {"abc": manager}
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    kinds = sorted(type(e).__name__ for e in added)
    assert kinds.count("FloorTemperatureSensor") == 1 and kinds.count("RoomTemperatureSensor") == 4
    areas.async_update(bath.id, floor_id=upper.floor_id)  # the bathroom moves to the upper floor
    await hass.async_block_till_done()
    floors = [e for e in added if type(e).__name__ == "FloorTemperatureSensor"]
    assert len(floors) == 2
    upper_sensor = next(e for e in floors if e._floor_id == upper.floor_id)
    assert upper_sensor.native_value == 26.0 and upper_sensor.unique_id == f"abc_floor_{upper.floor_id}"
    fr.async_get(hass).async_update(upper.floor_id, name="Dachgeschoss")
    assert upper_sensor._floor_name() == "Dachgeschoss"


# ------------------------------------------------------- failed commands are retried
def _failing_set_temperature(hass, failures):
    """A thermostat that does not answer (like a radio device out of reach) for the first `failures` commands."""
    from homeassistant.exceptions import HomeAssistantError

    calls = {"n": 0}

    async def set_temperature(call):
        calls["n"] += 1
        if calls["n"] <= failures:
            raise HomeAssistantError("Device communication error occurred while calling action")
        entity_id = call.data["entity_id"]
        cur = hass.states.get(entity_id)
        hass.states.async_set(entity_id, cur.state, {**cur.attributes, "temperature": call.data["temperature"]})

    hass.services.async_remove("climate", "set_temperature")
    hass.services.async_register("climate", "set_temperature", set_temperature)
    return calls


async def test_a_failed_command_is_retried_until_the_device_takes_it(hass, make_manager):
    trv_state(hass, "heat", target=16.5)
    manager = await make_manager(_plan(), start=False)
    calls = _failing_set_temperature(hass, failures=2)
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        await manager.async_set_target(TRV, 21.0)  # 1st command fails
        assert hass.states.get(TRV).attributes["temperature"] == 16.5 and [d for d, _ in scheduled] == [15]
        assert "retry" in [e["kind"] for e in manager.log]
        _, retry = scheduled.pop()
        await retry(None)  # 2nd command fails as well
        assert [d for d, _ in scheduled] == [30]  # the next retry waits longer
        _, retry = scheduled.pop()
        await retry(None)  # 3rd command goes through
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    assert scheduled == [] and TRV not in manager._retry_timers and TRV not in manager._retry_count


async def test_retries_go_on_every_5_minutes_and_write_little_to_the_log(hass, make_manager):
    trv_state(hass, "heat", target=16.5)
    manager = await make_manager(_plan(), start=False)
    _failing_set_temperature(hass, failures=999)
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    delays = []
    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        await manager.async_set_target(TRV, 21.0)
        for _ in range(70):  # about five hours of a thermostat that does not answer
            delay, retry = scheduled.pop()
            delays.append(delay)
            await retry(None)
    assert delays[:6] == [15, 30, 60, 120, 300, 300] and set(delays[4:]) == {300}  # never gives up
    kinds = [e["kind"] for e in manager.log]
    assert kinds.count("retry") == 5 and 1 <= kinds.count("retry_slow") <= 6  # about once an hour
    assert len(manager.log) < 40  # 70 attempts must not fill the log


async def test_the_retries_end_when_the_device_answers_again(hass, make_manager):
    trv_state(hass, "heat", target=16.5)
    manager = await make_manager(_plan(), start=False)
    _failing_set_temperature(hass, failures=7)  # fails through the fast retries and a few slow ones
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        await manager.async_set_target(TRV, 21.0)
        while scheduled:
            _, retry = scheduled.pop()
            await retry(None)
    assert hass.states.get(TRV).attributes["temperature"] == 21.0
    assert TRV not in manager._retry_timers and TRV not in manager._retry_count


async def test_a_retry_does_not_resend_what_the_device_has_already(hass, make_manager):
    trv_state(hass, "heat", target=16.5)
    manager = await make_manager(_plan(), start=False)
    calls = _failing_set_temperature(hass, failures=1)
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        await manager.async_set_target(TRV, 21.0)
        hass.states.async_set(TRV, "heat", {**hass.states.get(TRV).attributes, "temperature": 21.0})  # it took it after all
        _, retry = scheduled.pop()
        await retry(None)
    assert calls["n"] == 1  # no second command


# ------------------------------------------- stale values of a device are not taken for a wish
async def test_a_device_that_kept_its_old_setpoint_does_not_change_the_desired_temperature(hass, make_manager):
    """The command did not arrive: the thermostat still shows 7, and a new temperature reading must not be mistaken
    for the user turning it down to 7 (the kitchen stayed cold because of that)."""
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_target(TRV, 21)  # desired 21, sent
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 7.0})  # the device has not taken it (a real change: adopted below)
    await hass.async_block_till_done()
    manager._data["devices"][TRV]["target"] = 21.0  # forget that, we only want the situation: desired 21, device on 7
    manager._last_sent[TRV] = (time.monotonic() - 3600, 21.0)
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "current_temperature": 18.4})  # only a new reading
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 21.0


async def test_a_real_change_of_the_setpoint_is_still_adopted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"keep_heating": False})
    await manager.async_set_target(TRV, 21)
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 19.0})  # somebody turned it down
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 19.0
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "off", dict(cur.attributes))  # and off
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["mode"] == "off"


async def test_nothing_is_adopted_while_a_failed_command_is_waiting_for_its_retry(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_target(TRV, 21)
    manager._ignore_until.clear()
    manager._retry_timers[TRV] = lambda: None  # a retry is pending
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 7.0})
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 21.0


async def test_the_temperature_reading_still_updates_the_offset_of_an_external_sensor(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=24.0)
    hass.states.async_set(EXT, "20.0")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": EXT}}})
    await manager.async_set_target(TRV, 21)
    assert hass.states.get(TRV).attributes["temperature"] == 25.0  # 21 + (24 - 20)
    manager._ignore_until.clear()
    manager._last_sent[TRV] = (time.monotonic() - 3600, 25.0)  # sent long ago (relative to now, not to the boot of the machine)
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "current_temperature": 22.0})  # the TRV now reads less
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 21.0
    assert hass.states.get(TRV).attributes["temperature"] == 23.0  # 21 + (22 - 20): the setpoint follows


async def test_snapshot_marks_a_device_that_does_not_answer(hass, make_manager):
    trv_state(hass, "heat", target=16.5)
    manager = await make_manager(_plan(), start=False)
    _failing_set_temperature(hass, failures=1)
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        assert manager.snapshot()["devices"][0]["unreachable"] is False
        await manager.async_set_target(TRV, 21.0)
        assert manager.snapshot()["devices"][0]["unreachable"] is True  # shown on the card
        _, retry = scheduled.pop()
        await retry(None)
    assert manager.snapshot()["devices"][0]["unreachable"] is False


async def test_the_log_shows_the_wish_when_the_external_sensor_shifts_the_setpoint(hass, make_manager):
    hass.states.async_set("sensor.room", "19.0", {"device_class": "temperature"})
    trv_state(hass, "heat", target=15.0, cur=15.0)
    manager = await make_manager({**_plan(), "devices": {TRV: {"temp_sensor": "sensor.room"}}}, start=False)
    manager.log.clear()
    await manager.async_set_target(TRV, 22.0)
    sent = [e for e in manager.log if e["kind"] in ("send", "send_shift")]
    assert sent and sent[-1]["kind"] == "send_shift" and sent[-1]["data"]["value"] == 18.0 and sent[-1]["data"]["wish"] == 22.0


# ----------------------------------------------------- heating is not left off outside summer mode
async def test_off_by_service_outside_summer_mode_is_set_back_to_heat(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_mode(TRV, "off")
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat"
    assert manager.snapshot()["devices"][0]["mode"] == "heat"
    assert "heat_kept" in [e["kind"] for e in manager._data["log"]]
    assert ("set_hvac_mode", {"entity_id": TRV, "hvac_mode": "off"}) not in hass.calls  # off never reaches the device


async def test_off_on_the_device_itself_outside_summer_mode_is_set_back_to_heat(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._ignore_until.clear()
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "off", dict(cur.attributes))  # somebody switched the thermostat off
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat"
    assert manager.snapshot()["devices"][0]["mode"] == "heat"


async def test_a_stored_off_wish_outside_summer_mode_is_corrected_at_startup(hass, make_manager):
    trv_state(hass, "off", target=21)
    manager = await make_manager(stored={"devices": {TRV: {"mode": "off", "target": 21.0}}})
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat"
    assert manager.snapshot()["devices"][0]["mode"] == "heat"


async def test_off_is_allowed_in_summer_mode_and_the_option_can_switch_the_guard_off(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    await manager.async_set_summer(True)
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"  # summer mode switches the thermostats off
    await manager.async_set_summer(False)
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "heat"  # and back
    trv_state(hass, "heat", target=21, entity_id="climate.trv2")
    manager2 = await make_manager({"entities": ["climate.trv2"], "keep_heating": False})
    await manager2.async_set_mode("climate.trv2", "off")
    await hass.async_block_till_done()
    assert hass.states.get("climate.trv2").state == "off"


async def test_an_air_conditioner_may_be_switched_off_outside_summer_mode(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat", "dry"), entity_id="climate.ac")
    manager = await make_manager({"entities": ["climate.ac"]})
    await manager.async_set_mode("climate.ac", "off")
    await hass.async_block_till_done()
    assert hass.states.get("climate.ac").state == "off"


async def test_summer_mode_switches_a_thermostat_off_again_that_somebody_turned_on(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    await manager.async_set_summer(True)
    assert hass.states.get(TRV).state == "off"
    manager._ignore_until.clear()
    trv_state(hass, "heat", target=21)  # someone switches it on at the device
    await hass.async_block_till_done()
    assert hass.states.get(TRV).state == "off"


async def test_stopping_the_manager_removes_the_state_listener(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    assert manager._started and manager._state_unsub
    await manager.async_stop()
    assert manager._state_unsub is None and not manager._started


async def test_a_device_taken_out_of_the_settings_loses_its_timers_and_its_window_pause(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    cancelled = []
    manager._retry_timers[TRV] = lambda: cancelled.append("retry")
    manager._timers[TRV] = lambda: cancelled.append("timer")
    manager._retry_count[TRV] = 2
    manager._dev(TRV)["paused"] = True
    manager.options["entities"] = []  # removed in the settings
    await manager.async_reconfigure()
    assert sorted(cancelled) == ["retry", "timer"] and TRV not in manager._retry_timers and TRV not in manager._timers
    assert not manager._data["devices"][TRV].get("paused")


async def test_a_mode_the_device_does_not_offer_is_not_stored(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool"))
    manager = await make_manager({})
    await manager.async_set_mode(TRV, "heat")
    assert manager._dev(TRV).get("mode") != "heat" and "mode_set" not in [e["kind"] for e in manager.log]
    await manager.async_set_mode(TRV, "off")
    assert manager._dev(TRV)["mode"] == "off"


async def _door_scheduled_delays(hass, make_manager, states, **options):
    """Open the given contacts and return the delays the open timers were started with."""
    trv_state(hass, "heat", target=21)
    for entity_id, device_class in (("binary_sensor.door", "door"), (WINDOW, "window")):
        hass.states.async_set(entity_id, "off", {"device_class": device_class})
    manager = await make_manager({**_plan(), "entities": [TRV], **options, "devices": {TRV: {"window_sensors": [WINDOW, "binary_sensor.door"], "window_open_delay": 30, "window_close_delay": 60, **options.pop("device", {})}}}, start=False)
    manager._started = True
    delays = []

    def fake_call_later(_hass, delay, action):
        delays.append(delay)
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        for entity_id in states:
            hass.states.async_set(entity_id, "on", {"device_class": "door" if "door" in entity_id else "window"})
            await manager._async_reconcile(TRV, immediate=False)
    return delays


async def test_a_door_has_its_own_tolerance_time_and_a_window_keeps_the_window_time(hass, make_manager):
    assert await _door_scheduled_delays(hass, make_manager, ["binary_sensor.door"], door_delay=60) == [60]
    assert await _door_scheduled_delays(hass, make_manager, [WINDOW], door_delay=60) == [30]
    # a door and then a window: the window time counts again
    assert await _door_scheduled_delays(hass, make_manager, ["binary_sensor.door", WINDOW], door_delay=60) == [60, 30]


async def test_without_a_door_tolerance_a_door_is_treated_like_a_window(hass, make_manager):
    assert await _door_scheduled_delays(hass, make_manager, ["binary_sensor.door"]) == [30]


async def test_the_device_door_tolerance_wins_over_the_general_one(hass, make_manager):
    options = {"door_delay": 60, "device": {"door_open_delay": 90}}
    assert await _door_scheduled_delays(hass, make_manager, ["binary_sensor.door"], **options) == [90]


async def test_a_device_rounding_our_setpoint_is_not_taken_as_a_wish(hass, make_manager):
    """A thermostat that keeps whole degrees reports 18.5 as 18: that is its rounding, the wish must not drift."""
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"keep_heating": False})
    await manager.async_set_target(TRV, 22)
    await hass.async_block_till_done()  # (the events of our own command are processed first)
    manager._ignore_until.clear()
    manager._sent_at[TRV] = manager._last_sent[TRV] = (monotonic_time_now(), 18.5)  # what we just sent (shifted by the external sensor)
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 18.0})  # the device stored 18
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 22.0
    manager._sent_at[TRV] = manager._last_sent[TRV] = (monotonic_time_now(), 18.5)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 24.0})  # a real change is still adopted
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 24.0


def monotonic_time_now():
    from custom_components.climate_assistant import manager as manager_module

    return manager_module.monotonic_time.monotonic()


async def test_the_external_temperature_goes_to_the_thermostat_and_the_setpoint_is_not_shifted(hass, make_manager):
    from custom_components.climate_assistant.manager import _PUSH_MIN

    trv_state(hass, "heat", target=21, cur=18.0)
    hass.states.async_set("sensor.room", "20.0")
    hass.states.async_set("number.trv_ext", "0", {"min": -10, "max": 50, "step": 0.1})
    manager = await make_manager({"keep_heating": False, "devices": {TRV: {"temp_sensor": "sensor.room", "ext_push": "number.trv_ext"}}})
    calls = []

    async def set_value(call):
        calls.append(dict(call.data))

    hass.services.async_register("number", "set_value", set_value)
    state = hass.states.get(TRV)
    assert manager._setpoint(TRV, 21.0, state) == 19.0  # nothing was pushed yet: shifted by the 2 K difference (18 against 20)
    await manager._async_push_external()
    assert calls == [{"entity_id": "number.trv_ext", "value": 20.0}]
    assert manager._setpoint(TRV, 21.0, state) == 21.0  # the thermostat knows the room temperature itself now
    await manager._async_push_external()
    assert len(calls) == 1  # not again within 5 minutes
    manager._pushed[TRV] = (manager._pushed[TRV][0] - _PUSH_MIN - 1, 20.0)
    hass.states.async_set("sensor.room", "20.5")
    await manager._async_push_external()
    assert calls[-1]["value"] == 20.5


async def test_a_service_such_as_a_rest_command_gets_the_temperature(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    hass.states.async_set("sensor.room", "20.04")
    manager = await make_manager({"keep_heating": False, "devices": {TRV: {"temp_sensor": "sensor.room", "ext_push": "rest_command.kuche_ext"}}})
    calls = []

    async def rest(call):
        calls.append(dict(call.data))

    hass.services.async_register("rest_command", "kuche_ext", rest)
    await manager._async_push_external()
    assert calls == [{"temperature": 20.0}]


async def test_a_shelly_gen1_gets_the_temperature_at_the_address_of_the_integration(hass, make_manager):
    from unittest.mock import patch

    trv_state(hass, "heat", target=21, cur=18.0)
    hass.states.async_set("sensor.room", "20.04")
    manager = await make_manager({"keep_heating": False, "devices": {TRV: {"temp_sensor": "sensor.room", "ext_push": "shelly.auto"}}})
    seen = []

    class _Response:
        def raise_for_status(self):
            return None

        async def __aenter__(self):
            return self

        async def __aexit__(self, *exc):
            return False

    class _Session:
        def get(self, url, **kwargs):
            seen.append((url, kwargs["params"]))
            return _Response()

    with patch.object(manager, "_shelly_target", return_value=("192.168.33.92", None)), patch("custom_components.climate_assistant.manager.async_get_clientsession", return_value=_Session()):
        await manager._async_push_external()
    assert seen == [("http://192.168.33.92/ext_t", {"temp": 20.0})]
    assert manager._push_active(TRV) is True


async def test_shelly_auto_refuses_a_device_of_another_integration(hass, make_manager):
    import pytest
    from homeassistant.exceptions import HomeAssistantError

    trv_state(hass, "heat", target=21)
    manager = await make_manager({"keep_heating": False})
    with pytest.raises(HomeAssistantError):
        manager._shelly_target(TRV)


async def test_two_quick_user_changes_in_a_row_are_both_taken_as_wishes(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"keep_heating": False})
    await hass.async_block_till_done()
    manager._ignore_until.clear()
    manager._sent_at.pop(TRV, None)
    cur = hass.states.get(TRV)
    hass.states.async_set(TRV, "heat", {**cur.attributes, "temperature": 21.5})
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 21.5
    hass.states.async_set(TRV, "heat", {**hass.states.get(TRV).attributes, "temperature": 22.0})  # a second click within the window
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["target"] == 22.0


async def test_the_shifted_setpoint_is_reset_when_the_external_temperature_is_pushed_for_the_first_time(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=23.0)
    hass.states.async_set("sensor.room", "21.0")
    hass.states.async_set("number.trv_ext", "0", {"min": -10, "max": 50, "step": 0.1})
    manager = await make_manager({"keep_heating": False, "devices": {TRV: {"temp_sensor": "sensor.room", "ext_push": "number.trv_ext"}}})

    async def set_value(call):
        pass

    hass.services.async_register("number", "set_value", set_value)
    manager._dev(TRV)["target"] = 21.0
    await manager._async_apply(TRV)
    assert manager._last_sent[TRV][1] == 23.0  # shifted by the 2 K between the thermostat and the room sensor
    await manager._async_push_external()
    assert manager._last_sent[TRV][1] == 21.0  # the real target now


async def test_a_failing_push_is_not_retried_every_minute(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    hass.states.async_set("sensor.room", "20.0")
    manager = await make_manager({"keep_heating": False, "devices": {TRV: {"temp_sensor": "sensor.room", "ext_push": "rest_command.nothing"}}})
    attempts = []

    async def broken(call):
        attempts.append(1)
        raise RuntimeError("offline")

    hass.services.async_register("rest_command", "nothing", broken)
    await manager._async_push_external()
    await manager._async_push_external()
    await manager._async_push_external()
    assert len(attempts) == 1


async def test_boost_raises_the_target_for_a_while_and_sets_it_back(hass, make_manager):
    from homeassistant.util import dt as dt_util

    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    await manager.async_set_target(TRV, 21.0)
    await manager.async_boost(TRV, 30)
    assert manager._dev(TRV)["target"] == 23.0 and "boost_on" in [e["kind"] for e in manager.log]
    assert next(d for d in manager.snapshot()["devices"] if d["entity_id"] == TRV)["boost_until"] is not None
    await manager.async_boost(TRV, 10, 24)  # a second boost keeps the original wish
    assert manager._data["boost"][TRV]["prev"] == 21.0 and manager._dev(TRV)["target"] == 24.0
    await manager._async_update_boost()
    assert TRV in manager._data["boost"]  # not over yet
    manager._data["boost"][TRV]["until"] = dt_util.utcnow().timestamp() - 1
    await manager._async_update_boost()
    assert manager._dev(TRV)["target"] == 21.0 and not manager._data["boost"] and "boost_off" in [e["kind"] for e in manager.log]
    # somebody set another target meanwhile: it stays
    await manager.async_boost(TRV, 5)
    await manager.async_set_target(TRV, 19.0)
    manager._data["boost"][TRV]["until"] = 0
    await manager._async_update_boost()
    assert manager._dev(TRV)["target"] == 19.0 and not manager._data["boost"]


async def test_the_periods_of_summer_and_winter_mode_are_recorded(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    [first] = manager.seasons()
    assert first[0] == "winter" and first[2] is None  # the mode on since the recording began
    await manager.async_set_summer(True)
    await manager.async_set_summer(False)
    kinds = [p[0] for p in manager.seasons()]
    assert kinds == ["winter", "summer"] and manager.seasons()[0][2] is None and manager.seasons()[1][2] is not None
    assert manager.snapshot()["seasons"] == manager.seasons()
    for _ in range(30):
        manager._record_season(True)
    assert len(manager._data["seasons"]) == 20



async def test_repeated_startup_lines_cannot_push_out_what_happened(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager._data["log"].clear()
    manager._event(None, "cover_sunset", position=40)
    manager._event(None, "cover_daily_close", position=0, daytype="workday", at="22:30")
    for i in range(manager_module._LOG_LIMIT // 2 + 50):  # a restart wrote a check and two plan lines for each device, ten times over
        manager._event(TRV, "check", window="closed", paused=False)
        manager._event(TRV, "plan_active", value=21)
    kinds = [e["kind"] for e in manager.log]
    assert len(kinds) == manager_module._LOG_LIMIT
    assert kinds[:2] == ["cover_sunset", "cover_daily_close"]
    for i in range(manager_module._LOG_LIMIT + 5):  # nothing but important lines: the oldest go as before
        manager._event(None, "cover_sunset", position=i)
    assert len(manager.log) == manager_module._LOG_LIMIT and manager.log[-1]["data"]["position"] == manager_module._LOG_LIMIT + 4
