"""Binary sensors for the schedules: on while a schedule is inside a time window, with the next change as attribute."""
from __future__ import annotations

from datetime import datetime, timezone
from types import SimpleNamespace

from homeassistant.core import SupportsResponse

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


async def test_the_last_workday_and_the_last_free_day_override_their_kind_of_day(hass, make_manager):
    from datetime import date, datetime
    from homeassistant.util import dt as dt_util

    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    covers = manager.covers
    thu, fri, sat, sun, mon = (date(2026, 12, d) for d in (17, 18, 19, 20, 21))
    covers._days = {d.isoformat(): w for d, w in ((thu, True), (fri, False), (sat, False), (sun, False), (mon, True))}  # Friday is a holiday
    entries = covers.prepared([
        {"daytype": "workday", "start": "06:00", "end": "20:00"}, {"daytype": "last_workday", "start": "06:00", "end": "23:00"},
        {"daytype": "free", "start": "08:00", "end": "23:00"}, {"daytype": "last_free", "start": "08:00", "end": "20:00"}])
    kinds = lambda day, today=None: [e["daytype"] for e in entries if covers._applies(e, day, today)]  # noqa: E731
    assert kinds(thu) == ["last_workday"]  # the plain workday entry is replaced the day before a holiday
    assert kinds(fri) == ["free"] and kinds(sat) == ["free"]
    assert kinds(sun) == ["last_free"]  # Monday is a workday
    assert kinds(date(2026, 12, 16)) == ["workday"]  # a normal Wednesday
    # without a "last" entry nothing changes
    plain = covers.prepared([{"daytype": "workday", "start": "06:00", "end": "20:00"}])
    assert covers._applies(plain[0], thu, None)
    # today: the Workday sensor decides
    assert covers.workday_on(thu, False) is False and covers.workday_on(date(2026, 12, 26)) is False and covers.workday_on(date(2026, 12, 29)) is True  # no calendar entry: Monday to Friday


async def test_the_workday_calendar_is_read_from_the_workday_integration(hass, make_manager):
    from datetime import timedelta

    from homeassistant.util import dt as dt_util

    trv_state(hass, "heat", target=21)
    hass.states.async_set("binary_sensor.workday", "on")
    manager = await make_manager({"workday_entity": "binary_sensor.workday"})
    asked = []

    async def check_date(call):
        asked.append(call.data["check_date"])
        return {"binary_sensor.workday": {"workday": call.data["check_date"] != (dt_util.now().date() + timedelta(days=1)).isoformat()}}

    hass.services.async_register("workday", "check_date", check_date, supports_response=SupportsResponse.ONLY)
    manager.covers._days_stamp = None
    await manager.covers.async_refresh_days()
    tomorrow = dt_util.now().date() + timedelta(days=1)
    assert len(asked) == 10 and manager.covers.workday_on(tomorrow) is False
    await manager.covers.async_refresh_days()
    assert len(asked) == 10  # not asked again within hours
    # no integration, or a failing one: Monday to Friday
    manager.covers._days_stamp = None
    manager.options["workday_entity"] = ""
    await manager.covers.async_refresh_days()
    assert manager.covers._days == {}


async def test_a_heating_plan_heats_longer_on_the_last_workday_before_a_holiday(hass, make_manager):
    from datetime import date, datetime

    from homeassistant.util import dt as dt_util

    trv_state(hass, "heat", target=21)
    plan = {"id": "p", "name": "P", "enabled": True, "kind": "heating", "entities": [TRV],
            "entries": [{"daytype": "workday", "start": "06:00", "end": "20:00"}, {"daytype": "last_workday", "start": "06:00", "end": "23:00"}]}
    manager = await make_manager({"schedules": [plan]})
    tz = dt_util.DEFAULT_TIME_ZONE
    manager.covers._days = {date(2026, 12, 17).isoformat(): True, date(2026, 12, 18).isoformat(): False, date(2026, 12, 16).isoformat(): True, date(2026, 12, 15).isoformat(): True}
    thursday_evening, wednesday_evening = datetime(2026, 12, 17, 21, 0, tzinfo=tz), datetime(2026, 12, 16, 21, 0, tzinfo=tz)
    assert manager.plan_active(TRV, thursday_evening) is True  # Friday is free: heats until 23:00
    manager.covers._days[date(2026, 12, 17).isoformat()] = True
    assert manager.plan_active(TRV, wednesday_evening) is False  # a normal workday ends at 20:00
