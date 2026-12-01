"""Binary sensors for the schedules: on while a schedule is inside a time window, with the next change as attribute."""
from __future__ import annotations

from datetime import datetime, timezone
from types import SimpleNamespace

from .conftest import TRV, trv_state

MON, SAT = 30, 28  # 2026-11-30 is a Monday, 2026-11-28 a Saturday
WORKDAY = "binary_sensor.workday_sensor"


def at(day, hour, minute=0, month=11):
    return datetime(2026, month, day, hour, minute, tzinfo=timezone.utc)


def heating(**extra):
    return {"id": "h1", "name": "Wochenplan", "kind": "heating", "enabled": True, "entities": [TRV],
            "entries": [{"days": [0, 1, 2, 3, 4], "start": "06:00", "end": "22:00"}, {"days": [5, 6], "start": "08:00", "end": "23:00"}], **extra}


def shutters(**extra):
    return {"id": "c1", "name": "Rollos", "kind": "cover", "enabled": True, "entities": ["cover.sued"],
            "entries": [{"daytype": "workday", "start": "06:30", "end": "21:00"}, {"daytype": "free", "start": "08:30", "end": "22:30"}], **extra}


async def test_heating_schedule_is_active_inside_its_windows_and_knows_the_next_change(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"schedules": [heating()]}, start=False)
    schedule = heating()
    assert manager.schedule_state(schedule, at(MON, 12)) == (True, at(MON, 22))
    assert manager.schedule_state(schedule, at(MON, 5)) == (False, at(MON, 6))
    assert manager.schedule_state(schedule, at(MON, 23)) == (False, at(1, 6, month=12))  # Tuesday morning
    assert manager.schedule_state(schedule, at(SAT, 7)) == (False, at(SAT, 8))  # the weekend window starts at 08:00


async def test_a_window_past_midnight_stays_active_after_midnight(hass, make_manager):
    manager = await make_manager({}, start=False)
    schedule = heating(entries=[{"days": [4], "start": "22:00", "end": "06:00"}])  # Friday evening until Saturday morning
    assert manager.schedule_state(schedule, at(SAT, 2)) == (True, at(SAT, 6))
    assert manager.schedule_state(schedule, at(SAT, 7))[0] is False


async def test_shutter_schedule_follows_workdays_and_free_days(hass, make_manager):
    hass.states.async_set(WORKDAY, "on")
    manager = await make_manager({"workday_entity": WORKDAY}, start=False)
    assert manager.schedule_state(shutters(), at(MON, 7)) == (True, at(MON, 21))  # workday: from 06:30
    hass.states.async_set(WORKDAY, "off")  # today is a holiday
    assert manager.schedule_state(shutters(), at(MON, 7)) == (False, at(MON, 8, 30))


async def test_disabled_schedule_is_never_active(hass, make_manager):
    manager = await make_manager({}, start=False)
    assert manager.schedule_state(heating(enabled=False), at(MON, 12)) == (False, None)


async def test_schedule_sensors_are_created_per_schedule_and_follow_changes(hass, make_manager):
    from homeassistant.helpers import entity_registry as er

    from custom_components.climate_assistant import binary_sensor
    from custom_components.climate_assistant.const import DOMAIN

    trv_state(hass, "heat", target=21)
    manager = await make_manager({"schedules": [heating(), shutters()]}, start=False)
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    added = []
    hass.data[DOMAIN] = {"abc": manager}
    await binary_sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    assert sorted(e.unique_id for e in added if "_schedule_" in e.unique_id) == ["abc_schedule_c1", "abc_schedule_h1"]
    assert any(e.unique_id == "abc_problems" for e in added)  # the "needs attention" sensor
    heat = next(e for e in added if e.unique_id.endswith("h1"))
    assert heat._attr_translation_placeholders == {"name": "Wochenplan"}
    attributes = heat.extra_state_attributes
    assert attributes["kind"] == "heating" and attributes["enabled"] is True and attributes["entities"] == [TRV]
    assert attributes["windows"][0] == {"days": [0, 1, 2, 3, 4], "start": "06:00", "end": "22:00"}
    assert isinstance(attributes["next_event"], datetime)  # like the schedule helpers
    assert next(e for e in added if e.unique_id.endswith("c1")).extra_state_attributes["kind"] == "shutters"
    # a new schedule gets its sensor, a renamed one its new name
    manager.entry.options["schedules"] = [heating(name="Neu benannt"), shutters(), {**heating(), "id": "h2", "name": "Zweiter"}]
    manager._notify()
    assert sorted(e.unique_id for e in added if "_schedule_" in e.unique_id) == ["abc_schedule_c1", "abc_schedule_h1", "abc_schedule_h2"]
    assert heat._schedule()["name"] == "Neu benannt"
    # a deleted schedule makes its sensor unavailable (and removes it from the registry once it is registered)
    manager.entry.options["schedules"] = [shutters()]
    assert heat.available is False and heat.is_on is None
    assert er.async_get(hass).async_get(heat.entity_id or "none") is None


async def test_a_heating_window_can_be_for_workdays_or_free_days(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WORKDAY, "on")
    schedule = heating(entries=[{"daytype": "workday", "start": "06:00", "end": "22:00"}, {"daytype": "free", "start": "08:00", "end": "23:00"}])
    manager = await make_manager({"schedules": [schedule], "workday_entity": WORKDAY}, start=False)
    assert manager.schedule_state(schedule, at(MON, 7)) == (True, at(MON, 22))
    hass.states.async_set(WORKDAY, "off")  # a public holiday on a Monday
    assert manager.schedule_state(schedule, at(MON, 7))[0] is False  # the free-day window starts at 08:00
    assert manager.schedule_state(schedule, at(MON, 9))[0] is True
    assert manager._active_schedules(TRV, at(MON, 9)) == [schedule] and manager._active_schedules(TRV, at(MON, 7)) == []


async def test_the_snapshot_names_the_active_heating_plans(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"schedules": [heating(entries=[{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}])]}, start=False)
    device = next(d for d in manager.snapshot()["devices"] if d["entity_id"] == TRV)
    assert device["active_plans"] == ["Wochenplan"]
    manager.options["schedules"] = [heating(entries=[])]
    assert next(d for d in manager.snapshot()["devices"] if d["entity_id"] == TRV)["active_plans"] == []
