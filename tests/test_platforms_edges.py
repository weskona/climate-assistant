"""Edge cases of the shutter controller, the problem monitor and the sensor platforms (the branches the main tests do not reach)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from homeassistant.helpers import entity_registry as er

from custom_components.climate_assistant import binary_sensor, sensor
from custom_components.climate_assistant.const import DOMAIN

from .conftest import TRV, WINDOW, trv_state
from .test_covers import COVER, cover_calls, cover_state, manager_with, sun  # noqa: F401 (cover_calls is a fixture)

T0 = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)


# ---------------------------------------------------------------- covers
async def test_a_schedule_entry_without_a_time_is_skipped(hass, make_manager):
    manager = await make_manager({
        "covers": {COVER: {}},
        "schedules": [{"id": "c1", "name": "Rollos", "kind": "cover", "enabled": True, "entities": [COVER],
                       "entries": [{"days": [0], "start": "07:00"}, {"days": [0], "start": "08:00", "end": "20:00"}]}],
    }, start=False)
    events = manager.covers.events(COVER, T0, True)
    assert [(m, kind) for m, kind, _ in events] == [(480, "open"), (1200, "close")]  # only the complete entry


async def test_closing_in_front_of_an_open_window_stops_at_the_ventilation_position(hass, make_manager, cover_calls):
    cover_state(hass, 20)  # already below the ventilation position (30)
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30})
    moved = await manager.covers._async_close_with_open_window(COVER, 20.0, True)
    assert moved is False and cover_calls == []  # as low as the ventilation position allows: nothing to do


async def test_closing_in_front_of_an_open_window_without_a_vent_position_waits_and_logs_once(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    manager = await manager_with(hass, make_manager)
    assert await manager.covers._async_close_with_open_window(COVER, 100.0, True) is False
    assert await manager.covers._async_close_with_open_window(COVER, 100.0, True) is False
    assert [e["kind"] for e in manager.log].count("cover_postponed") == 1 and cover_calls == []


async def test_a_door_contact_that_does_not_answer_is_found_by_its_registry_class(hass, make_manager):
    registry = er.async_get(hass)
    entry = registry.async_get_or_create("binary_sensor", "test", "door1", suggested_object_id="terrace", original_device_class="door")
    manager = await manager_with(hass, make_manager, cover={"contacts": [entry.entity_id]})
    hass.states.async_set(entry.entity_id, "unavailable")  # no device class in the state: the registry knows it
    assert manager.covers.door_unreachable(COVER) is True
    hass.states.async_set(entry.entity_id, "off")
    assert manager.covers.door_unreachable(COVER) is False
    hass.states.async_set("binary_sensor.window_x", "unavailable", {"device_class": "window"})  # a window may just wait
    manager2 = await manager_with(hass, make_manager, cover={"contacts": ["binary_sensor.window_x"]})
    assert manager2.covers.door_unreachable(COVER) is False


async def test_the_position_of_a_shutter_without_a_number_comes_from_its_state(hass, make_manager):
    manager = await manager_with(hass, make_manager)
    hass.states.async_set(COVER, "open", {})
    assert manager.covers.position(COVER) == 100.0
    hass.states.async_set(COVER, "closed", {})
    assert manager.covers.position(COVER) == 0.0
    hass.states.async_set(COVER, "opening", {})
    assert manager.covers.position(COVER) is None
    hass.states.async_set(COVER, "unavailable")
    assert manager.covers.position(COVER) is None
    manager.covers.log_position(COVER)  # nothing known: nothing logged
    assert not [e for e in manager.log if e["kind"].startswith("cover")]


async def test_the_sun_without_usable_values_never_shades(hass, make_manager):
    manager = await manager_with(hass, make_manager)
    assert manager.covers.sun() is None and manager.covers.sun_hits(COVER) is False  # no sun entity
    hass.states.async_set("sun.sun", "above_horizon", {"elevation": "high"})
    assert manager.covers.sun() is None
    unset = await make_manager({"covers": {COVER: {}}}, start=False)
    sun(hass, 40, 180)
    assert unset.covers.sun_hits(COVER) is False  # a shutter without a direction is not shaded


async def test_an_unusable_brightness_reading_is_ignored(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager, lux_sensor="sensor.lux", lux_threshold=20000)
    hass.states.async_set("sensor.lux", "bright")  # not a number
    assert manager.covers.shade_conditions(COVER) is True
    hass.states.async_set("sensor.lux", "100")  # a number below the threshold: too dark to shade
    assert manager.covers.shade_conditions(COVER) is False


async def test_a_command_to_a_missing_shutter_does_nothing(hass, make_manager, cover_calls):
    manager = await manager_with(hass, make_manager)
    await manager.covers._move("cover.gone", 50, "cover_vent")
    assert cover_calls == [] and manager.log == []


async def test_a_shutter_that_cannot_stop_halfway_only_opens_or_closes(hass, make_manager, cover_calls):
    cover_state(hass, 0, features=3)  # open and close, no position
    manager = await manager_with(hass, make_manager)
    await manager.covers._move(COVER, 100, "cover_daily_open")
    assert cover_calls[-1][0] == "open_cover"
    await manager.covers._move(COVER, 50, "cover_vent")  # halfway cannot be done: nothing is sent
    assert len(cover_calls) == 1 and manager.log[-1]["kind"] == "cover_vent"


async def test_a_failing_shutter_is_logged_and_does_not_raise(hass, make_manager):
    cover_state(hass, 100)

    async def broken(call):
        raise RuntimeError("motor stuck")

    hass.services.async_register("cover", "set_cover_position", broken)
    manager = await manager_with(hass, make_manager)
    await manager.covers._move(COVER, 30, "cover_vent")
    assert manager.log[-1]["kind"] == "error" and "motor stuck" in str(manager.log[-1])


async def test_the_return_after_ventilation_waits_for_a_window_that_was_opened_again(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    hass.states.async_set(WINDOW, "off")
    with patch("custom_components.climate_assistant.covers.async_call_later", side_effect=lambda hass, delay, cb: cb) as later:
        await manager.covers.async_contacts_changed()
        restore = manager.covers._timers[COVER]
    assert later.called
    hass.states.async_set(WINDOW, "on")  # flapping: open again before the timer ran
    await restore(None)
    assert manager.snapshot()["covers"][0]["mode"] == "vent" and hass.states.get(COVER).attributes["current_position"] == 30
    hass.states.async_set(WINDOW, "off")
    await restore(None)  # now it really goes back
    assert hass.states.get(COVER).attributes["current_position"] == 0


async def test_the_closing_that_waited_for_a_window_stays_while_the_door_does_not_answer(hass, make_manager, cover_calls):
    cover_state(hass, 30)
    hass.states.async_set("binary_sensor.door", "unavailable", {"device_class": "door"})
    manager = await manager_with(hass, make_manager, cover={"contacts": ["binary_sensor.door"]})
    st = manager.covers._st(COVER)
    st.update({"mode": "vent", "pending": "close", "vent_prev": 100})
    await manager.covers._async_end_vent(COVER)
    assert st["mode"] == "vent" and st["pending"] == "close" and cover_calls == []
    hass.states.async_set("binary_sensor.door", "off", {"device_class": "door"})
    await manager.covers._async_end_vent(COVER)
    assert "mode" not in st and hass.states.get(COVER).attributes["current_position"] == 0


async def test_stop_cancels_the_timers_and_a_broken_shutter_does_not_stop_the_others(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    manager = await manager_with(hass, make_manager)
    cancelled = []
    manager.covers._timers[COVER] = lambda: cancelled.append(1)
    manager.covers.stop()
    assert cancelled == [1] and manager.covers._timers == {}
    seen = []

    async def evaluate(entity_id, now):
        seen.append(entity_id)
        raise RuntimeError("boom")

    manager.covers.m.options["covers"]["cover.second"] = {}
    with patch.object(manager.covers, "_async_evaluate_one", side_effect=evaluate):
        await manager.covers.async_evaluate(T0)
    assert seen == [COVER, "cover.second"]


async def test_a_shutter_that_is_moving_is_left_alone(hass, make_manager, cover_calls):
    hass.states.async_set(COVER, "opening", {"current_position": 50, "supported_features": 7})
    manager = await manager_with(hass, make_manager)
    await manager.covers.async_evaluate(T0)
    assert cover_calls == []


# --------------------------------------------------------------- monitor
async def test_a_device_taken_out_of_the_settings_is_forgotten_by_the_monitor(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager.monitor._hot["climate.gone"] = T0
    await manager.monitor.async_evaluate(T0)
    assert "climate.gone" not in manager.monitor._hot


async def test_a_low_battery_is_a_problem_with_its_level(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    with patch.object(manager, "battery_low", return_value=True), patch.object(manager, "battery_level", return_value=7):
        await manager.monitor.async_evaluate(T0)
        await manager.monitor.async_evaluate(T0 + timedelta(minutes=11))
    [problem] = manager.monitor.active()
    assert problem["kind"] == "battery" and problem["level"] == 7


async def test_an_open_window_alert_needs_a_number_of_minutes(hass, make_manager):
    trv_state(hass, "heat", target=21)
    for bad in ("soon", None, -5):
        manager = await make_manager({"window_alert": bad})
        assert manager.monitor._window_alert() == 0
    manager = await make_manager({"window_alert": 15})
    assert manager.monitor._window_alert() == 15


async def _problem(hass, make_manager, options):
    trv_state(hass, "heat", target=21)
    manager = await make_manager(options)
    hass.states.async_set(TRV, "unavailable")
    await manager.monitor.async_evaluate(T0)
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=11))
    return manager


async def test_persistent_notifications_are_created_and_dismissed(hass, make_manager):
    calls = []

    async def create(call):
        calls.append(("create", dict(call.data)))

    async def dismiss(call):
        calls.append(("dismiss", dict(call.data)))

    hass.services.async_register("persistent_notification", "create", create)
    hass.services.async_register("persistent_notification", "dismiss", dismiss)
    manager = await _problem(hass, make_manager, {"notify_service": "persistent_notification"})
    assert calls[0][0] == "create" and calls[0][1]["notification_id"] == f"climate_assistant_{TRV}_offline"
    hass.states.async_set(TRV, "heat", {"hvac_modes": ["off", "heat"], "temperature": 21, "current_temperature": 20})
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=12))
    assert [c[0] for c in calls] == ["create", "dismiss"] and calls[1][1] == {"notification_id": f"climate_assistant_{TRV}_offline"}


async def test_a_broken_notification_target_does_not_stop_the_monitor(hass, make_manager, caplog):
    async def broken(call):
        raise RuntimeError("no phone")

    hass.services.async_register("notify", "phone", broken)
    manager = await _problem(hass, make_manager, {"notify_service": "notify.phone"})
    assert [p["kind"] for p in manager.monitor.active()] == ["offline"]
    assert "Sending the notification" in caplog.text


async def test_a_problem_that_was_there_before_a_restart_is_not_announced_again(hass, make_manager):
    calls = []

    async def notify(call):
        calls.append(call.data)

    hass.services.async_register("notify", "phone", notify)
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"notify_service": "notify.phone"})
    manager._retry_count[TRV] = 1
    with patch.object(manager, "battery_low", return_value=True), patch.object(manager, "battery_level", return_value=5):
        manager.monitor._started = datetime.now(timezone.utc)  # just started
        await manager.monitor.async_evaluate(T0)
        await manager.monitor.async_evaluate(T0 + timedelta(minutes=11))
    assert {p["kind"] for p in manager.monitor.active()} == {"no_response", "battery"}
    assert all("battery" not in c["message"].lower() for c in calls)  # the battery was known before: no second message


# --------------------------------------------------------------- sensors
async def _entities(hass, make_manager, module, options=None):
    trv_state(hass, "heat", target=21)
    manager = await make_manager(options or {}, start=False)
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    hass.data[DOMAIN] = {"abc": manager}
    added = []
    await module.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    return manager, added


class _Hooked:
    """Stands in for the entity platform: collects what an entity registers and how often it writes its state."""

    def __init__(self, entity):
        self.entity = entity
        self.removers = []
        self.writes = 0
        entity.async_on_remove = self.removers.append
        entity.async_write_ha_state = lambda: setattr(self, "writes", self.writes + 1)


async def test_the_listeners_of_the_binary_sensors_write_the_state(hass, make_manager):
    manager, added = await _entities(hass, make_manager, binary_sensor, {"schedules": [
        {"id": "h1", "name": "Plan", "kind": "heating", "enabled": True, "entities": [TRV], "entries": []}]})
    problems = next(e for e in added if e.unique_id == "abc_problems")
    schedule = next(e for e in added if e.unique_id.endswith("h1"))
    for entity in (problems, schedule):
        hooked = _Hooked(entity)
        await entity.async_added_to_hass()
        assert len(hooked.removers) == 1
        manager._notify()
        assert hooked.writes >= 1  # the manager's change goes through to the entity
    hooked.removers[0]()


async def test_a_renamed_schedule_follows_and_a_deleted_one_removes_its_sensor(hass, make_manager):
    manager, added = await _entities(hass, make_manager, binary_sensor, {"schedules": [
        {"id": "h1", "name": "Plan", "kind": "heating", "enabled": True, "entities": [TRV], "entries": []}]})
    entity = next(e for e in added if e.unique_id.endswith("h1"))
    hooked = _Hooked(entity)
    manager.entry.options["schedules"][0]["name"] = "Anders"
    entity._changed()
    assert entity._attr_translation_placeholders == {"name": "Anders"} and hooked.writes == 1
    registry = er.async_get(hass)
    entry = registry.async_get_or_create("binary_sensor", DOMAIN, entity.unique_id, suggested_object_id="plan")
    entity.entity_id = entry.entity_id
    manager.entry.options["schedules"] = []
    assert entity.extra_state_attributes == {}  # nothing to tell about a schedule that is gone
    entity._changed()
    assert registry.async_get(entry.entity_id) is None and hooked.writes == 1


async def test_the_heating_binary_sensors_write_their_state_on_every_change(hass, make_manager):
    manager = await make_manager({"heating": {"gas": "sensor.gas"}}, start=False)
    entry = SimpleNamespace(entry_id="abc")
    entity = binary_sensor.BurnerSensor(manager, entry)
    hooked = _Hooked(entity)
    await entity.async_added_to_hass()
    entity._changed()
    assert hooked.writes == 1 and len(hooked.removers) == 1


async def test_the_sensors_write_their_state_and_follow_renamed_areas_and_floors(hass, make_manager):
    manager = await make_manager({"heating": {"gas": "sensor.gas"}}, start=False)
    entry = SimpleNamespace(entry_id="abc")
    house = sensor.HouseTemperatureSensor(manager, entry)
    hooked = _Hooked(house)
    await house.async_added_to_hass()
    house._changed()
    assert hooked.writes == 1 and len(hooked.removers) == 1
    assert house.native_unit_of_measurement == hass.config.units.temperature_unit
    area = sensor.RoomTemperatureSensor(manager, entry, "wohnzimmer")
    area_hook = _Hooked(area)
    with patch.object(area, "_area_name", return_value="Stube"):
        area._changed()
    assert area._attr_translation_placeholders == {"area": "Stube"} and area_hook.writes == 1
    assert area.available is False  # no thermostat in this area: no value
    with patch.object(manager, "area_temperature", return_value=21.0):
        assert area.available is True and area.native_value == 21.0
    with patch.object(sensor.FloorTemperatureSensor, "_floor_name", return_value="EG"):  # the floor registry is not loaded in the tests
        floor = sensor.FloorTemperatureSensor(manager, entry, "eg")
    floor_hook = _Hooked(floor)
    with patch.object(floor, "_floor_name", return_value="Erdgeschoss"):
        floor._changed()
    assert floor._attr_translation_placeholders == {"floor": "Erdgeschoss"} and floor_hook.writes == 1
    with patch.object(manager, "floor_temperature", return_value=None):
        assert floor.available is False
    with patch.object(manager, "floor_temperature", return_value=19.5):
        assert floor.available is True and floor.native_value == 19.5


async def test_the_heating_sensors_say_nothing_without_a_heating(hass, make_manager):
    manager = await make_manager({}, start=False)
    entry = SimpleNamespace(entry_id="abc")
    assert sensor.GasTotalSensor(manager, entry).native_value is None
    assert sensor.BurnerCyclesSensor(manager, entry).native_value is None
    kpi = next(c for c in sensor.HEATING_SENSORS if issubclass(c, sensor._KpiSensor))(manager, entry)
    assert kpi.native_value is None
    with pytest.raises(NotImplementedError):
        sensor._CountSensor._ids(None)  # a count sensor must say what it counts


async def test_the_gas_power_sensor_reports_the_current_power(hass, make_manager):
    manager = await make_manager({"heating": {"gas": "sensor.gas"}}, start=False)
    manager.heating._power = 12.34
    assert sensor.GasPowerSensor(manager, SimpleNamespace(entry_id="abc")).native_value == 12.3
