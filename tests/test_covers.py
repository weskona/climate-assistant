"""Shading by sun position / window orientation and the ventilation position of shutters."""
from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

import pytest
from homeassistant.util import dt as dt_util

from custom_components.climate_assistant.covers import angle_difference

from .conftest import TRV, WINDOW

COVER = "cover.sued"
SET_POSITION = 4  # CoverEntityFeature.SET_POSITION


def cover_state(hass, position, entity_id=COVER, features=SET_POSITION | 3):
    hass.states.async_set(
        entity_id, "open" if position > 0 else "closed", {"current_position": position, "supported_features": features}
    )


def sun(hass, elevation, azimuth):
    hass.states.async_set("sun.sun", "above_horizon", {"elevation": elevation, "azimuth": azimuth})


@pytest.fixture
def cover_calls(hass):
    calls: list[tuple[str, dict]] = []

    async def set_position(call):
        calls.append(("set_cover_position", dict(call.data)))
        cur = hass.states.get(call.data["entity_id"])
        position = call.data["position"]
        hass.states.async_set(call.data["entity_id"], "open" if position else "closed", {**cur.attributes, "current_position": position})

    async def close(call):
        calls.append(("close_cover", dict(call.data)))
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], "closed", {**cur.attributes, "current_position": 0})

    async def open_(call):
        calls.append(("open_cover", dict(call.data)))
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], "open", {**cur.attributes, "current_position": 100})

    hass.services.async_register("cover", "set_cover_position", set_position)
    hass.services.async_register("cover", "close_cover", close)
    hass.services.async_register("cover", "open_cover", open_)
    return calls


def options(cover=None, **settings):
    return {"covers": {COVER: {"azimuth": 180, **(cover or {})}}, "cover_settings": settings}


async def manager_with(hass, make_manager, **kwargs):
    return await make_manager(options(**kwargs), start=False)


def test_angle_difference_wraps_around_north():
    assert angle_difference(350, 10) == 20
    assert angle_difference(180, 180) == 0
    assert angle_difference(0, 180) == 180
    assert angle_difference(90, 270) == 180


async def test_shades_after_the_delay_when_the_sun_hits_the_window(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 175)
    manager = await manager_with(hass, make_manager)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    assert cover_calls == []  # the conditions have to hold for a few minutes first
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 30})]
    assert manager.snapshot()["covers"][0]["mode"] == "shaded"
    assert "cover_shade" in [e["kind"] for e in manager.log]


@pytest.mark.parametrize(
    "elevation, azimuth",
    [(5, 180), (40, 90), (40, 270)],  # sun too low, sun far to the left or right of the window
)
async def test_no_shading_if_the_sun_does_not_hit_the_window(hass, make_manager, cover_calls, elevation, azimuth):
    cover_state(hass, 100)
    sun(hass, elevation, azimuth)
    manager = await manager_with(hass, make_manager)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert cover_calls == []


async def test_orientation_is_configurable_per_window(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 90)  # morning sun in the east
    manager = await manager_with(hass, make_manager, cover={"azimuth": 100, "azimuth_range": 45})
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert len(cover_calls) == 1


async def test_brightness_sensor_must_be_bright_enough(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.lux", "5000")
    manager = await manager_with(hass, make_manager, lux_sensor="sensor.lux", lux_threshold=20000)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == []  # overcast
    hass.states.async_set("sensor.lux", "60000")
    await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=13))
    assert len(cover_calls) == 1


async def test_the_room_temperature_does_not_matter_for_shading(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager, cover={"shade_temp": 24})  # an old setting is ignored
    t0 = at(MON, 11, 0)
    with patch.object(manager.covers, "area", return_value="room"), patch.object(manager, "area_temperature", return_value=15.0):
        await manager.covers.async_evaluate(t0)
        await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert len(cover_calls) == 1  # only the sun (and the outdoor temperature) decide


async def test_shutter_goes_back_when_the_sun_has_moved_on(hass, make_manager, cover_calls):
    cover_state(hass, 80)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert hass.states.get(COVER).attributes["current_position"] == 30
    sun(hass, 40, 280)  # moved on to the west
    await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
    assert len(cover_calls) == 1  # not yet: it should not flap
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert hass.states.get(COVER).attributes["current_position"] == 80  # where it was before shading
    assert manager.snapshot()["covers"][0]["mode"] == ""


async def test_manual_move_pauses_the_automation(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    cover_state(hass, 90)  # somebody opens it again
    await manager.covers.async_evaluate(t0 + timedelta(minutes=10))
    assert manager.snapshot()["covers"][0]["mode"] == "manual"
    await manager.covers.async_evaluate(t0 + timedelta(minutes=20))
    assert len(cover_calls) == 1 and hass.states.get(COVER).attributes["current_position"] == 90
    await manager.covers.async_evaluate(t0 + timedelta(minutes=75))  # the pause is over
    await manager.covers.async_evaluate(t0 + timedelta(minutes=81))
    assert len(cover_calls) == 1  # shaded once today, so not again until tomorrow
    next_day = t0 + timedelta(days=1)
    await manager.covers.async_evaluate(next_day)
    await manager.covers.async_evaluate(next_day + timedelta(minutes=6))
    assert len(cover_calls) == 2


async def test_nothing_moves_while_a_window_is_open(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set(WINDOW, "on")
    manager = await manager_with(hass, make_manager, cover={"contacts": [WINDOW]})
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert cover_calls == []


async def test_shutter_without_position_support_is_closed_and_opened(hass, make_manager, cover_calls):
    cover_state(hass, 100, features=3)  # open/close only
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager, cover={"shade_position": 0})
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == [("close_cover", {"entity_id": COVER})]


# ------------------------------------------------------------------ ventilation
async def test_closed_shutter_goes_to_the_ventilation_position_and_back(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 30
    assert manager.snapshot()["covers"][0]["mode"] == "vent"
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    assert COVER in manager.covers._timers  # goes back after a short delay, the window might be flapping
    await manager.covers._async_end_vent(COVER)
    assert hass.states.get(COVER).attributes["current_position"] == 0
    assert manager.snapshot()["covers"][0]["mode"] == ""
    assert [e["kind"] for e in manager.log if e["kind"].startswith("cover")] == ["cover_vent", "cover_vent_end"]


async def _venting(hass, make_manager):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    assert manager.snapshot()["covers"][0]["mode"] == "vent"
    return manager


async def test_restart_with_a_stale_closed_contact_keeps_the_ventilation_position(hass, make_manager, cover_calls):
    manager = await _venting(hass, make_manager)
    cover_calls.clear()
    manager.covers.begin_grace()  # Home Assistant just restarted
    hass.states.async_set(WINDOW, "off")  # the contact reports a stale "closed" for a moment
    await manager.covers.async_contacts_changed()
    assert COVER not in manager.covers._timers  # no restore timer is started
    await manager.covers._async_vent(COVER)
    # even a timer that was already running does not end the ventilation during the protection
    manager.covers._timers.clear()
    hass.states.async_set(WINDOW, "on")
    manager.covers.stop()
    assert cover_calls == []
    assert manager.snapshot()["covers"][0]["mode"] == "vent"


async def test_after_the_start_up_protection_a_really_closed_window_ends_the_ventilation(hass, make_manager, cover_calls):
    manager = await _venting(hass, make_manager)
    with patch("custom_components.climate_assistant.covers.async_call_later") as later:
        manager.covers.begin_grace()
        done = later.call_args.args[2]
        hass.states.async_set(WINDOW, "off")
        await manager.covers.async_contacts_changed()
        assert manager.covers.starting and COVER not in manager.covers._timers
        await done(None)  # the protection ran out
    assert not manager.covers.starting
    assert COVER in manager.covers._timers  # now the closed window counts: the shutter goes back after the short delay
    await manager.covers._async_end_vent(COVER)
    assert hass.states.get(COVER).attributes["current_position"] == 0


async def test_restart_does_not_read_a_stale_position_as_a_manual_move(hass, make_manager, cover_calls):
    manager = await _venting(hass, make_manager)
    manager.covers.begin_grace()
    cover_state(hass, 100)  # the entity briefly reports "open" after the restart
    await manager.covers.async_evaluate(dt_util.utcnow() + timedelta(minutes=5))
    assert manager.snapshot()["covers"][0]["mode"] == "vent"
    assert "cover_manual" not in [e["kind"] for e in manager.log]
    manager.covers.stop()
    assert not manager.covers.starting


async def test_startup_begins_the_protection(hass, make_manager, cover_calls):
    manager = await manager_with(hass, make_manager)
    await manager._async_startup()
    assert manager.covers.starting
    manager.covers.stop()


async def test_shutter_above_the_ventilation_position_stays_put(hass, make_manager, cover_calls):
    cover_state(hass, 60)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    assert cover_calls == []


async def test_window_reopened_before_the_shutter_went_back_cancels_the_return(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    assert COVER not in manager.covers._timers and len(cover_calls) == 1


async def test_shutter_moved_during_ventilation_is_not_pulled_back(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "off")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [WINDOW]})
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    cover_state(hass, 70)  # opened further by hand
    hass.states.async_set(WINDOW, "off")
    await manager.covers._async_end_vent(COVER)
    assert hass.states.get(COVER).attributes["current_position"] == 70


async def test_ventilation_uses_the_area_contacts_by_default(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "on")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 25})
    manager._area_contacts = {"room": [WINDOW]}
    with patch.object(manager.covers, "area", return_value="room"):
        await manager.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 25


async def test_a_shutter_without_contact_ignores_the_contacts_of_its_room(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WINDOW, "on")  # the contact of the neighbouring window
    manager = await manager_with(hass, make_manager, cover={"vent_position": 25, "no_contacts": True})
    manager._area_contacts = {"room": [WINDOW]}
    with patch.object(manager.covers, "area", return_value="room"):
        assert manager.covers.contacts(COVER) == [] and manager.covers.contacts_open(COVER) is None
        await manager.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 0  # no ventilation position: the open window is not its own


# ------------------------------------------------------------------ daily times
from datetime import datetime, timezone  # noqa: E402

WORKDAY = "binary_sensor.workday_sensor"
DAY_TIMES = {"open_workday": "06:30", "close_workday": "21:00", "open_free": "08:30", "close_free": "22:30"}


def at(day, hour, minute=0):
    return datetime(2026, 11, day, hour, minute, tzinfo=timezone.utc)


MON, SAT = 30, 28  # 2026-11-30 is a Monday, 2026-11-28 a Saturday


async def daily_manager(hass, make_manager, cover=None, workday_entity=WORKDAY, **extra):
    opts = options(cover=cover, **{**DAY_TIMES, **extra})
    opts["covers"][COVER].pop("azimuth")  # no shading in these tests
    if workday_entity:
        opts["workday_entity"] = workday_entity
    return await make_manager(opts, start=False)


async def test_opens_and_closes_at_the_workday_times(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    manager = await daily_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 5, 0))  # night: the first run only notes where we are
    assert cover_calls == []
    await manager.covers.async_evaluate(at(MON, 6, 29))
    assert cover_calls == []
    await manager.covers.async_evaluate(at(MON, 6, 30))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 100})]
    await manager.covers.async_evaluate(at(MON, 12, 0))
    assert len(cover_calls) == 1  # only once
    await manager.covers.async_evaluate(at(MON, 21, 0))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})
    assert [e["kind"] for e in manager.log if e["kind"].startswith("cover_daily")] == ["cover_daily_open", "cover_daily_close"]


async def test_free_days_use_their_own_times(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "off")  # e.g. a public holiday
    manager = await daily_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 6, 0))
    await manager.covers.async_evaluate(at(MON, 7, 0))
    assert cover_calls == []  # a free day: not yet 08:30
    await manager.covers.async_evaluate(at(MON, 8, 30))
    assert len(cover_calls) == 1


async def test_without_a_workday_sensor_the_weekend_is_free(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    manager = await daily_manager(hass, make_manager, workday_entity=None)
    await manager.covers.async_evaluate(at(SAT, 6, 0))
    await manager.covers.async_evaluate(at(SAT, 7, 0))
    assert cover_calls == []
    await manager.covers.async_evaluate(at(SAT, 8, 30))
    assert len(cover_calls) == 1
    snapshot = manager.snapshot()["covers"][0]
    assert (snapshot["open_at"], snapshot["close_at"]) in (("06:30", "21:00"), ("08:30", "22:30"))  # of today, whatever day it is


async def test_unavailable_workday_sensor_falls_back_to_the_weekdays(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "unavailable")
    manager = await daily_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 6, 0))
    await manager.covers.async_evaluate(at(MON, 6, 30))
    assert len(cover_calls) == 1  # Monday: workday times


async def test_missed_time_is_caught_up_after_a_restart(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    manager = await daily_manager(hass, make_manager)
    manager._data["covers"] = {COVER: {"daily_done": ["2026-11-29:close:1350"]}}  # last done yesterday evening
    await manager.covers.async_evaluate(at(MON, 7, 15))  # Home Assistant was down at 06:30
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 100})]


async def test_closing_waits_for_an_open_window(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(WINDOW, "on")
    manager = await daily_manager(hass, make_manager, cover={"contacts": [WINDOW]})
    await manager.covers.async_evaluate(at(MON, 20, 0))
    await manager.covers.async_evaluate(at(MON, 21, 0))
    await manager.covers.async_evaluate(at(MON, 21, 30))
    assert cover_calls == [] and "cover_postponed" in [e["kind"] for e in manager.log]
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_evaluate(at(MON, 21, 45))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 0})]


async def test_daily_time_wins_over_a_manual_pause_and_shading(hass, make_manager, cover_calls):
    cover_state(hass, 60)
    hass.states.async_set(WORKDAY, "on")
    manager = await daily_manager(hass, make_manager)
    manager._data["covers"] = {COVER: {"daily_done": [], "manual_until": at(MON, 23, 0).timestamp(), "mode": "shaded", "shade_prev": 100}}
    await manager.covers.async_evaluate(at(MON, 6, 30))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 100})]
    assert manager.snapshot()["covers"][0]["mode"] == ""


async def test_a_shutter_can_be_taken_out_of_the_daily_automation(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    off = await daily_manager(hass, make_manager, cover={"daily": False})
    await off.covers.async_evaluate(at(MON, 6, 0))
    await off.covers.async_evaluate(at(MON, 6, 30))
    assert cover_calls == []


async def test_daily_closing_with_a_tilted_window_stops_at_the_ventilation_position(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(WINDOW, "on")  # tilted
    manager = await daily_manager(hass, make_manager, cover={"contacts": [WINDOW], "vent_position": 30})
    await manager.covers.async_evaluate(at(MON, 20, 0))
    await manager.covers.async_evaluate(at(MON, 21, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 30})]
    await manager.covers.async_evaluate(at(MON, 22, 0))
    assert len(cover_calls) == 1  # stays there while the window is open
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)  # the window has been closed for a while
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})  # now the rest
    assert manager.snapshot()["covers"][0]["mode"] == ""
    assert "cover_daily_vent" in [e["kind"] for e in manager.log]


async def test_open_window_before_the_closing_time_then_closing_stays_at_ventilation(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(WINDOW, "off")
    manager = await daily_manager(hass, make_manager, cover={"contacts": [WINDOW], "vent_position": 30})
    await manager.covers.async_evaluate(at(MON, 20, 0))
    hass.states.async_set(WINDOW, "on")
    await manager.covers.async_contacts_changed()
    assert cover_calls == []  # the shutter is above the ventilation position: nothing to do
    await manager.covers.async_evaluate(at(MON, 21, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 30})]


# --------------------------------------------------------- once per day
async def shaded_manager(hass, make_manager):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.lux", "60000")
    manager = await manager_with(hass, make_manager, lux_sensor="sensor.lux", lux_threshold=20000)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert hass.states.get(COVER).attributes["current_position"] == 30
    return manager, t0


async def test_clouds_do_not_open_a_shaded_shutter(hass, make_manager, cover_calls):
    manager, t0 = await shaded_manager(hass, make_manager)
    hass.states.async_set("sensor.lux", "3000")  # a cloud
    for minutes in (10, 20, 40, 60):
        await manager.covers.async_evaluate(t0 + timedelta(minutes=minutes))
    assert len(cover_calls) == 1 and manager.snapshot()["covers"][0]["mode"] == "shaded"


async def test_cooling_room_does_not_open_a_shaded_shutter(hass, make_manager, cover_calls):
    manager, t0 = await shaded_manager(hass, make_manager)
    with patch.object(manager.covers, "area", return_value="room"), patch.object(manager, "area_temperature", return_value=18.0):
        for minutes in (10, 30, 60):
            await manager.covers.async_evaluate(t0 + timedelta(minutes=minutes))
    assert len(cover_calls) == 1


async def test_shading_happens_only_once_per_day(hass, make_manager, cover_calls):
    manager, t0 = await shaded_manager(hass, make_manager)
    sun(hass, 40, 280)  # the sun has moved on: the shutter opens again
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=50))
    assert hass.states.get(COVER).attributes["current_position"] == 100 and len(cover_calls) == 2
    sun(hass, 40, 180)  # in front of the window again (e.g. the elevation limit was crossed twice)
    for minutes in (60, 70, 90, 120):
        await manager.covers.async_evaluate(t0 + timedelta(minutes=minutes))
    assert len(cover_calls) == 2  # not today any more
    next_day = t0 + timedelta(days=1)
    await manager.covers.async_evaluate(next_day)
    await manager.covers.async_evaluate(next_day + timedelta(minutes=6))
    assert len(cover_calls) == 3  # tomorrow it shades again


# ---------------------------------------------------------------- sunset
def sun_state(hass, state, elevation=-5, azimuth=270):
    hass.states.async_set("sun.sun", state, {"elevation": elevation, "azimuth": azimuth})


async def sunset_manager(hass, make_manager, cover=None, schedules=None, **extra):
    opts = options(cover=cover, **{**DAY_TIMES, "sunset_position": 20, **extra})
    opts["schedules"] = schedules or []
    opts["covers"][COVER].pop("azimuth")
    opts["workday_entity"] = WORKDAY
    return await make_manager(opts, start=False)


async def test_shutter_moves_to_the_sunset_position(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 15, 0))
    assert cover_calls == []
    sun_state(hass, "below_horizon")  # 16:00 sunset
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 20})]
    await manager.covers.async_evaluate(at(MON, 17, 0))
    assert len(cover_calls) == 1  # once
    await manager.covers.async_evaluate(at(MON, 21, 0))  # the daily closing follows later
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})
    assert [e["kind"] for e in manager.log if e["kind"] in ("cover_sunset", "cover_daily_close")] == ["cover_sunset", "cover_daily_close"]


async def test_night_before_sunrise_is_not_a_sunset(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "below_horizon")
    manager = await sunset_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 4, 0))
    await manager.covers.async_evaluate(at(MON, 5, 0))
    assert cover_calls == []


async def test_sunset_never_opens_a_shutter(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == []


async def test_sunset_after_the_closing_time_is_skipped(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager, close_workday="15:30")  # closes before sunset
    await manager.covers.async_evaluate(at(MON, 15, 0))
    await manager.covers.async_evaluate(at(MON, 15, 30))
    cover_calls.clear()
    cover_state(hass, 100)
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == []
    await manager.covers.async_evaluate(at(MON, 16, 1))  # (the first look found the shutter moved by hand: the daily check is next minute)
    assert cover_calls == []
    skipped = [e for e in manager.log if e["kind"] == "cover_sunset_skip_closing"]
    assert skipped and skipped[0]["data"]["at"] == "15:30"  # the log says why nothing moved


async def test_sunset_with_a_tilted_window_stops_at_the_ventilation_position(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(WINDOW, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager, cover={"contacts": [WINDOW], "vent_position": 50})
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 50})]
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 20})


async def test_a_schedule_can_have_its_own_sunset_position(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    entries = [{"daytype": "workday", "start": "06:30", "end": "21:00"}]
    manager = await sunset_manager(hass, make_manager, schedules=[cover_schedule(entries, sunset_position=60)])
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 60})]


# ------------------------------------------------------------- shutter schedules
def cover_schedule(entries, **extra):
    return {"id": "c1", "name": "Rollos", "kind": "cover", "enabled": True, "entities": [COVER], "entries": entries, **extra}


async def schedule_manager(hass, make_manager, schedules, **extra):
    opts = options(**{**DAY_TIMES, **extra})
    opts["covers"][COVER].pop("azimuth")
    opts["workday_entity"] = WORKDAY
    opts["schedules"] = schedules
    return await make_manager(opts, start=False)


async def test_schedule_opens_and_closes_on_workdays_and_free_days(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    entries = [{"daytype": "workday", "start": "06:00", "end": "20:00"}, {"daytype": "free", "start": "09:00", "end": "23:00"}]
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries)])
    await manager.covers.async_evaluate(at(MON, 5, 0))
    await manager.covers.async_evaluate(at(MON, 6, 0))  # the schedule, not the default 06:30
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 100})]
    await manager.covers.async_evaluate(at(MON, 20, 0))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})
    snap = manager.snapshot()["covers"][0]
    assert (snap["open_at"], snap["close_at"]) == ("06:00", "20:00")


async def test_schedule_can_use_weekdays(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    entries = [{"days": [0, 1, 2], "start": "07:00", "end": "20:00"}]  # Monday to Wednesday only
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries)])
    await manager.covers.async_evaluate(at(SAT, 6, 0))
    await manager.covers.async_evaluate(at(SAT, 7, 30))
    assert cover_calls == []  # Saturday: no entry, and the default times do not apply either
    await manager.covers.async_evaluate(at(MON, 6, 0))
    await manager.covers.async_evaluate(at(MON, 7, 0))
    assert len(cover_calls) == 1


async def test_schedule_positions_override_the_defaults(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    entries = [{"days": [0], "start": "07:00", "end": "20:00"}]
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries, close_position=10, open_position=90)])
    cover_state(hass, 0)
    await manager.covers.async_evaluate(at(MON, 6, 0))
    await manager.covers.async_evaluate(at(MON, 7, 0))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 90})
    await manager.covers.async_evaluate(at(MON, 20, 0))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 10})


async def test_schedule_closing_with_a_tilted_window_stops_at_ventilation_then_uses_its_position(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WINDOW, "on")
    entries = [{"days": [0], "start": "07:00", "end": "20:00"}]
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries, close_position=10)], cover={"vent_position": 40, "contacts": [WINDOW]})
    manager._data["covers"] = {COVER: {"daily_done": []}}
    await manager.covers.async_evaluate(at(MON, 7, 0))
    cover_calls.clear()
    await manager.covers.async_evaluate(at(MON, 20, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 40})]
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 10})


async def test_overnight_entry_closes_the_next_morning(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    entries = [{"days": [0], "start": "22:00", "end": "06:00"}]  # open at night (e.g. a bedroom window shutter)
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries)])
    events_monday = manager.covers.events(COVER, at(MON, 12, 0), True)
    assert events_monday == [(22 * 60, "open", None)]
    tuesday = manager.covers.events(COVER, datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc), True)
    assert tuesday == [(6 * 60, "close", None)]


async def test_a_shutter_without_a_schedule_keeps_the_default_times(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    other = cover_schedule([{"days": [0], "start": "09:00", "end": "10:00"}])
    other["entities"] = ["cover.other"]  # a different shutter
    manager = await schedule_manager(hass, make_manager, [other])
    await manager.covers.async_evaluate(at(MON, 6, 0))
    await manager.covers.async_evaluate(at(MON, 6, 30))
    assert len(cover_calls) == 1  # the default workday time


async def test_disabled_schedule_is_ignored_and_heating_ignores_shutter_schedules(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    entries = [{"days": [0], "start": "09:00", "end": "10:00"}]
    manager = await schedule_manager(hass, make_manager, [cover_schedule(entries, enabled=False)])
    assert manager.covers.schedules(COVER) == []
    heating = cover_schedule(entries)
    heating["entities"] = [TRV, COVER]
    manager2 = await schedule_manager(hass, make_manager, [heating])
    assert manager2._schedules_for(TRV) == []  # a shutter schedule never controls a thermostat


def test_websocket_accepts_shutter_schedules():
    from custom_components.climate_assistant.websocket_api import _SCHEDULE

    schedule = _SCHEDULE({"name": "Rollos", "kind": "cover", "entities": ["cover.a"], "close_position": 10,
                          "entries": [{"daytype": "workday", "start": "6:30", "end": "20:00"}]})
    assert schedule["entries"][0]["start"] == "06:30" and schedule["kind"] == "cover" and schedule["entries"][0]["days"] == []
    heating = _SCHEDULE({"name": "Heizung", "entities": ["climate.a"], "entries": [{"days": [0, 1], "start": "06:00", "end": "22:00"}]})
    assert heating["kind"] == "heating"


# ----------------------------------------------------- open / closed shutter counters
async def test_shutters_are_counted_as_open_or_closed(hass, make_manager):
    cover_state(hass, 0)  # cover.sued: closed
    cover_state(hass, 40, "cover.west")
    cover_state(hass, 100, "cover.nord")
    hass.states.async_set("cover.unbekannt", "unavailable")
    cover_state(hass, 100, "cover.ohne_automatik")  # not under control: not counted
    opts = {"covers": {c: {} for c in (COVER, "cover.west", "cover.nord", "cover.unbekannt")}}
    manager = await make_manager(opts, start=False)
    status = manager.covers.status()
    assert status["closed"] == [COVER]
    assert sorted(status["open"]) == ["cover.nord", "cover.west"]  # partly open counts as open; unknown is left out


async def test_shutter_counter_sensors_list_the_shutters_and_follow_changes(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant import sensor
    from custom_components.climate_assistant.const import DOMAIN

    cover_state(hass, 0)
    cover_state(hass, 100, "cover.west")
    manager = await make_manager({"covers": {COVER: {}, "cover.west": {}}})
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    added = []
    hass.data[DOMAIN] = {"abc": manager}
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    opened = next(e for e in added if type(e).__name__ == "OpenCoversSensor")
    closed = next(e for e in added if type(e).__name__ == "ClosedCoversSensor")
    assert (opened.native_value, closed.native_value) == (1, 1)
    cover_state(hass, 0, "cover.west")
    assert (opened.native_value, closed.native_value) == (0, 2)
    attributes = closed.extra_state_attributes
    assert len(attributes["shutters"]) == 2 and {e["entity_id"] for e in attributes["entities"]} == {COVER, "cover.west"}
    assert opened.unique_id == "abc_open_covers" and closed.unique_id == "abc_closed_covers"


async def test_counters_are_refreshed_when_a_shutter_moves(hass, make_manager):
    cover_state(hass, 100)
    manager = await make_manager({"covers": {COVER: {}}})
    calls = []
    manager.async_add_listener(lambda: calls.append(1))
    cover_state(hass, 0)
    await hass.async_block_till_done()
    assert calls and manager.covers.status()["closed"] == [COVER]


# --------------------------------------------------------- outdoor temperature
async def test_no_shading_while_it_is_cold_outside(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.aussen", "6.5")
    manager = await manager_with(hass, make_manager, outdoor_sensor="sensor.aussen", outdoor_min=15)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == []  # winter sun: welcome
    hass.states.async_set("sensor.aussen", "21.0")
    await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=13))
    assert len(cover_calls) == 1


async def test_outdoor_temperature_can_come_from_a_weather_entity_and_defaults_to_18(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("weather.home", "sunny", {"temperature": 17.0})
    manager = await manager_with(hass, make_manager, outdoor_sensor="weather.home")  # no minimum set: 18
    assert manager.covers.outdoor_temperature() == 17.0 and manager.covers.shade_conditions(COVER) is False
    hass.states.async_set("weather.home", "sunny", {"temperature": 19.0})
    assert manager.covers.shade_conditions(COVER) is True


async def test_an_unknown_outdoor_temperature_is_ignored(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.aussen", "unavailable")
    manager = await manager_with(hass, make_manager, outdoor_sensor="sensor.aussen", outdoor_min=15)
    assert manager.covers.outdoor_temperature() is None and manager.covers.shade_conditions(COVER) is True
    hass.states.async_set("sensor.aussen", "abc")
    assert manager.covers.shade_conditions(COVER) is True


async def test_a_shaded_shutter_stays_shaded_when_it_gets_colder_outside(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.aussen", "25")
    manager = await manager_with(hass, make_manager, outdoor_sensor="sensor.aussen", outdoor_min=15)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert len(cover_calls) == 1
    hass.states.async_set("sensor.aussen", "10")  # a cold gust must not make it fly up and down
    for minutes in (20, 40, 60):
        await manager.covers.async_evaluate(t0 + timedelta(minutes=minutes))
    assert len(cover_calls) == 1


# ------------------------------------------------- left and right of the window direction
async def shade_at(hass, make_manager, sun_azimuth, **cover):
    cover_state(hass, 100)
    sun(hass, 40, sun_azimuth)
    manager = await manager_with(hass, make_manager, cover=cover)
    return manager.covers.sun_hits(COVER)


async def test_the_sun_range_can_be_set_separately_for_left_and_right(hass, make_manager):
    # window to the south (180): 10 degrees to the left (counterclockwise, towards the east), 60 to the right (towards the west)
    sides = {"azimuth": 180, "azimuth_left": 10, "azimuth_right": 60}
    assert await shade_at(hass, make_manager, 175, **sides) is True  # 5 to the left
    assert await shade_at(hass, make_manager, 165, **sides) is False  # 15 to the left: too far
    assert await shade_at(hass, make_manager, 235, **sides) is True  # 55 to the right
    assert await shade_at(hass, make_manager, 250, **sides) is False  # 70 to the right: too far


async def test_the_sides_work_across_north(hass, make_manager):
    sides = {"azimuth": 350, "azimuth_left": 20, "azimuth_right": 40}  # from 330 over north to 30
    assert await shade_at(hass, make_manager, 335, **sides) is True
    assert await shade_at(hass, make_manager, 25, **sides) is True
    assert await shade_at(hass, make_manager, 35, **sides) is False
    assert await shade_at(hass, make_manager, 320, **sides) is False


async def test_a_single_old_range_still_counts_for_both_sides(hass, make_manager):
    old = {"azimuth": 180, "azimuth_range": 30}
    assert await shade_at(hass, make_manager, 155, **old) is True and await shade_at(hass, make_manager, 205, **old) is True
    assert await shade_at(hass, make_manager, 140, **old) is False and await shade_at(hass, make_manager, 215, **old) is False
    one_side = {"azimuth": 180, "azimuth_range": 30, "azimuth_right": 50}  # only the right side changed
    assert await shade_at(hass, make_manager, 225, **one_side) is True and await shade_at(hass, make_manager, 140, **one_side) is False


async def test_zero_on_one_side_means_only_the_other_side(hass, make_manager):
    afternoon = {"azimuth": 180, "azimuth_left": 0, "azimuth_right": 90}
    assert await shade_at(hass, make_manager, 200, **afternoon) is True
    assert await shade_at(hass, make_manager, 170, **afternoon) is False


async def test_snapshot_carries_the_header_counters(hass, make_manager):
    cover_state(hass, 0)
    cover_state(hass, 100, "cover.west")
    manager = await make_manager({"covers": {COVER: {}, "cover.west": {}}})
    snap = manager.snapshot()
    assert snap["covers_open"] == ["cover.west"] and snap["covers_closed"] == [COVER]
    assert snap["windows_open"] == [] and snap["windows_tilted"] == [] and snap["windows_total"] == 0


async def test_a_shutter_that_cannot_stop_halfway_is_not_taken_for_manually_moved(hass, make_manager, cover_calls):
    cover_state(hass, 100, features=3)  # open/close only
    sun(hass, 40, 175)
    manager = await manager_with(hass, make_manager)
    t0 = at(MON, 11, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))  # would shade to 30 %: nothing can be sent
    assert cover_calls == [] and "cmd" not in manager.covers._st(COVER)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=8))
    assert "cover_manual" not in [e["kind"] for e in manager.log]


async def test_every_resting_position_of_a_shutter_is_logged(hass, make_manager):
    cover_state(hass, 100)
    manager = await make_manager(options())
    manager.covers.log_position(COVER)  # first sight: only remembered
    cover_state(hass, 40)
    await hass.async_block_till_done()
    hass.states.async_set(COVER, "closing", {"current_position": 20, "supported_features": SET_POSITION | 3})
    await hass.async_block_till_done()  # on its way: not logged
    cover_state(hass, 0)
    await hass.async_block_till_done()
    rows = [e["data"] for e in manager.log if e["kind"] == "cover_position"]
    assert rows == [{"position": 40, "previous": 100}, {"position": 0, "previous": 40}]
    cover_state(hass, 0)  # same position again: nothing new
    await hass.async_block_till_done()
    assert len([e for e in manager.log if e["kind"] == "cover_position"]) == 2


async def test_a_shutter_can_be_left_out_of_the_sunset_action(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager, cover={"sunset_follow": False})
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    await manager.covers.async_evaluate(at(MON, 17, 0))
    assert cover_calls == [] and manager.covers.sunset_position(COVER) is None  # no sunset move for this one
    await manager.covers.async_evaluate(at(MON, 21, 0))  # the daily closing still happens
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 0})]


async def test_the_log_names_the_time_that_fired_and_the_card_lists_every_closing_time(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    # two schedules act on the same shutter: the earlier closing time is the one that fires first
    late = cover_schedule([{"daytype": "workday", "start": "07:00", "end": "22:30"}])
    early = {**cover_schedule([{"daytype": "workday", "start": "07:00", "end": "22:07"}]), "id": "c2", "name": "Test"}
    manager = await schedule_manager(hass, make_manager, [late, early])
    await manager.covers.async_evaluate(at(MON, 22, 0))
    await manager.covers.async_evaluate(at(MON, 22, 7))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})
    closing = [e for e in manager.log if e["kind"] == "cover_daily_close"]
    assert closing and "22:07" in closing[-1]["msg"]
    assert manager.snapshot()["covers"][0]["close_at"] == "22:07 / 22:30"


async def test_moving_the_closing_time_later_still_closes_at_the_new_time(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    schedule = cover_schedule([{"daytype": "workday", "start": "07:00", "end": "22:07"}])
    manager = await schedule_manager(hass, make_manager, [schedule])
    await manager.covers.async_evaluate(at(MON, 22, 0))
    await manager.covers.async_evaluate(at(MON, 22, 7))  # the plan said 22:07 (a test)
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 0})]
    cover_state(hass, 100)  # opened by hand
    schedule["entries"][0]["end"] = "22:30"  # the plan is put back to 22:30
    await manager.covers.async_evaluate(at(MON, 22, 8))
    await manager.covers.async_evaluate(at(MON, 22, 10))  # manual move recognised, automation paused
    assert len(cover_calls) == 1  # editing the plan did not reopen anything
    await manager.covers.async_evaluate(at(MON, 22, 30))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0}) and len(cover_calls) == 2


async def test_moving_the_closing_time_later_does_not_reopen_a_closed_shutter(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    schedule = cover_schedule([{"daytype": "workday", "start": "07:00", "end": "22:07"}])
    manager = await schedule_manager(hass, make_manager, [schedule])
    await manager.covers.async_evaluate(at(MON, 22, 0))
    await manager.covers.async_evaluate(at(MON, 22, 7))
    cover_state(hass, 0)  # it closed
    cover_calls.clear()
    schedule["entries"][0]["end"] = "22:30"
    await manager.covers.async_evaluate(at(MON, 22, 8))
    assert cover_calls == []  # no "opening" because the last event of the day is now the morning one
    await manager.covers.async_evaluate(at(MON, 22, 30))
    assert cover_calls == []  # already closed: nothing to do


async def test_the_sunset_action_is_a_setting_of_the_shutter_itself(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager, cover={"sunset_follow": True, "sunset_position": 40}, sunset_position=None)
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 40})]


async def test_ticked_without_a_position_does_nothing_and_never_uses_a_former_shared_value(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    manager = await sunset_manager(hass, make_manager, cover={"sunset_follow": True})  # the general settings still say 20
    assert manager.covers.sunset_position(COVER) is None
    # a shutter that was never saved with the new settings keeps the shared value until it is saved
    old = await sunset_manager(hass, make_manager)
    assert old.covers.sunset_position(COVER) == 20.0


async def test_snapshot_tells_whether_a_shutter_follows_daily_times(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    manager = await manager_with(hass, make_manager)  # no schedule, no default times
    snap = manager.snapshot()["covers"][0]
    assert snap["daily"] is True and snap["open_at"] is None and snap["close_at"] is None
    off = await manager_with(hass, make_manager, **{})
    off.options["covers"][COVER]["daily"] = False
    assert off.snapshot()["covers"][0]["daily"] is False


async def test_the_daily_close_waits_while_a_door_contact_does_not_answer(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    door = "binary_sensor.terrace_door"
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(door, "unavailable", {"device_class": "door"})
    manager = await daily_manager(hass, make_manager, cover={"contacts": [door]})
    await manager.covers.async_evaluate(at(MON, 12, 0))
    await manager.covers.async_evaluate(at(MON, 21, 0))
    assert cover_calls == []  # nobody knows whether the door is open
    hass.states.async_set(door, "off", {"device_class": "door"})
    await manager.covers.async_evaluate(at(MON, 21, 1))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 0})


def test_websocket_accepts_radiator_and_room_data():
    from custom_components.climate_assistant.websocket_api import _DEVICE

    device = _DEVICE({"radiator_type": "towel", "radiator_height": "1800", "radiator_length": 600, "room_area": "14.5", "room_height": 2.6, "radiator_watt": ""})
    assert device["radiator_type"] == "towel" and device["radiator_height"] == 1800 and device["room_area"] == 14.5
    import pytest
    import voluptuous as vol

    with pytest.raises(vol.Invalid):
        _DEVICE({"radiator_type": "44"})
    with pytest.raises(vol.Invalid):
        _DEVICE({"room_area": 0.2})


async def test_a_queued_sunset_is_kept_until_it_is_made_also_over_a_restart(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    hass.states.async_set(WINDOW, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager, cover={"contacts": [WINDOW], "vent_position": 50})
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    st = manager.covers._st(COVER)
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 50})]
    assert st["pending"] == "sunset" and not st.get("sunset")  # queued, not yet "done": a restart now must not lose it
    # a new evaluation does not queue it twice or mark it done
    await manager.covers.async_evaluate(at(MON, 16, 1))
    assert manager.covers._st(COVER)["pending"] == "sunset" and not manager.covers._st(COVER).get("sunset")
    # the window is closed: the sunset is made and the day is done
    hass.states.async_set(WINDOW, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 20})
    st = manager.covers._st(COVER)
    assert st["sunset"] and "pending" not in st
    # an unknown position keeps a queued closing instead of dropping it
    st["mode"], st["pending"] = "vent", "sunset"
    st.pop("sunset")
    hass.states.async_set(COVER, "unavailable")
    await manager.covers._async_end_vent(COVER)
    assert manager.covers._st(COVER)["pending"] == "sunset"


async def test_an_old_sunset_marker_that_was_only_queued_does_not_block_the_move(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    manager = await sunset_manager(hass, make_manager)
    await manager.covers.async_evaluate(at(MON, 15, 0))
    sun_state(hass, "below_horizon")
    manager.covers._st(COVER)["sunset"] = "2026-11-30"  # (a marker of an earlier version: the move was queued, then lost in a restart)
    await manager.covers.async_evaluate(at(MON, 17, 0))  # after the sunset, before the closing time
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 20})]
    st = manager.covers._st(COVER)
    assert st["sunset_made"] == st["sunset"]
    await manager.covers.async_evaluate(at(MON, 17, 5))
    assert len(cover_calls) == 1  # and it stays once a day


async def _sun_manager(hass, make_manager, rise, sets, cover=None, **settings):
    manager = await make_manager(options(cover, **{**DAY_TIMES, **settings}), start=False)
    manager.covers.sun_minute = lambda local, event, offset=0: (rise if event == "sunrise" else sets) + offset  # noqa: E731
    return manager


async def test_a_shutter_opens_at_sunrise_but_not_before_its_time(hass, make_manager):
    late = await _sun_manager(hass, make_manager, 8 * 60 + 10, 16 * 60 + 40, {"open_mode": "sunrise"})
    assert late.covers.events(COVER, at(MON, 12, 0), True)[0] == (8 * 60 + 10, "open", None)  # sunrise after 06:30: at sunrise
    early = await _sun_manager(hass, make_manager, 5 * 60 + 20, 20 * 60, {"open_mode": "sunrise"})
    assert early.covers.events(COVER, at(MON, 12, 0), True)[0] == (6 * 60 + 30, "open", None)  # sunrise before: at its time


async def test_a_shutter_closes_at_sunset_or_at_sunset_but_not_before_its_time(hass, make_manager):
    winter = await _sun_manager(hass, make_manager, 7 * 60, 16 * 60 + 40, {"close_mode": "sunset_late"})
    assert winter.covers.events(COVER, at(MON, 12, 0), True)[-1] == (21 * 60, "close", None)  # sunset before 21:00: at 21:00
    summer = await _sun_manager(hass, make_manager, 4 * 60, 21 * 60 + 40, {"close_mode": "sunset_late"})
    assert summer.covers.events(COVER, at(MON, 12, 0), True)[-1] == (21 * 60 + 40, "close", None)  # later sunset: at sunset
    exact = await _sun_manager(hass, make_manager, 7 * 60, 16 * 60 + 40, {"close_mode": "sunset"})
    assert exact.covers.events(COVER, at(MON, 12, 0), True)[-1] == (16 * 60 + 40, "close", None)  # exactly at sunset, whatever the time


async def test_without_a_closing_time_the_sun_alone_closes(hass, make_manager):
    manager = await make_manager(options({"close_mode": "sunset"}, open_workday="06:30"), start=False)
    manager.covers.sun_minute = lambda local, event, offset=0: (8 * 60 if event == "sunrise" else 17 * 60) + offset  # noqa: E731
    assert manager.covers.events(COVER, at(MON, 12, 0), True) == [(6 * 60 + 30, "open", None), (17 * 60, "close", None)]


async def test_a_dark_position_is_taken_at_the_time_and_sunrise_opens_fully(hass, make_manager):
    m = await _sun_manager(hass, make_manager, 8 * 60 + 15, 17 * 60, {"open_mode": "sunrise", "dark_position": 43})
    assert m.covers.events(COVER, at(MON, 12, 0), True)[:2] == [(6 * 60 + 30, "open", 43.0), (8 * 60 + 15, "open", None)]
    light = await _sun_manager(hass, make_manager, 5 * 60, 17 * 60, {"open_mode": "sunrise", "dark_position": 43})
    assert light.covers.events(COVER, at(MON, 12, 0), True)[0] == (6 * 60 + 30, "open", None)  # sunrise is earlier: no dark position


async def test_the_offsets_move_sunrise_and_sunset_and_a_shutter_may_have_its_own(hass, make_manager):
    m = await _sun_manager(hass, make_manager, 8 * 60, 17 * 60 + 30, {"open_mode": "sunrise", "close_mode": "sunset"}, sunrise_offset=15, sunset_offset=15)
    assert m.covers.events(COVER, at(MON, 12, 0), True) == [(8 * 60 + 15, "open", None), (17 * 60 + 45, "close", None)]
    own = await _sun_manager(hass, make_manager, 8 * 60, 17 * 60 + 30, {"open_mode": "sunrise", "close_mode": "sunset", "sunset_offset": -30}, sunset_offset=15)
    assert own.covers.events(COVER, at(MON, 12, 0), True)[-1] == (17 * 60, "close", None)


async def test_a_shutter_set_to_never_does_not_open_by_itself_but_still_closes(hass, make_manager):
    m = await _sun_manager(hass, make_manager, 8 * 60, 17 * 60, {"open_mode": "never"})
    assert m.covers.events(COVER, at(MON, 12, 0), True) == [(21 * 60, "close", None)]


async def test_the_sunset_move_waits_for_the_offset(hass, make_manager):
    m = await _sun_manager(hass, make_manager, 8 * 60, 17 * 60, {"sunset_follow": True, "sunset_position": 40}, sunset_offset=45)
    hass.states.async_set("sun.sun", "below_horizon", {"elevation": -3, "azimuth": 250})
    assert not m.covers._sunset_passed(at(MON, 17, 30), COVER)  # the sun is down, but the offset says 17:45
    assert m.covers._sunset_passed(at(MON, 17, 50), COVER)


async def test_sun_minute_gives_a_time_of_the_day_or_nothing(hass, make_manager):
    m = await make_manager(options(**DAY_TIMES), start=False)
    value = m.covers.sun_minute(dt_util_now(), "sunrise")
    assert value is None or 0 <= value < 24 * 60


def dt_util_now():
    from homeassistant.util import dt as dt_util

    return dt_util.now()


async def test_a_shutter_opens_at_its_time_only_on_days_that_time_is_before_sunrise(hass, make_manager):
    dark = await _sun_manager(hass, make_manager, 7 * 60, 17 * 60, {"open_mode": "before_sunrise"})
    assert dark.covers.events(COVER, at(MON, 12, 0), True)[0] == (6 * 60 + 30, "open", None)  # 06:30 is before sunrise at 07:00
    light = await _sun_manager(hass, make_manager, 6 * 60 + 10, 17 * 60, {"open_mode": "before_sunrise"})
    assert light.covers.events(COVER, at(MON, 12, 0), True) == [(21 * 60, "close", None)]  # sunrise is earlier: no opening today
    shifted = await _sun_manager(hass, make_manager, 6 * 60 + 10, 17 * 60, {"open_mode": "before_sunrise"}, sunrise_offset=30)
    assert shifted.covers.events(COVER, at(MON, 12, 0), True)[0] == (6 * 60 + 30, "open", None)  # with +30 min 06:40 is after the time


TERRACE = "binary_sensor.terrace_door"


async def _door_manager(hass, make_manager, position, **cover):
    cover_state(hass, position)
    hass.states.async_set(TERRACE, "off")
    manager = await manager_with(hass, make_manager, cover={"contacts": [TERRACE], **cover})
    manager.covers._grace = None
    return manager


async def test_the_lock_out_guard_drives_a_shutter_back_up_that_is_closed_while_the_door_is_open(hass, make_manager, cover_calls):
    manager = await _door_manager(hass, make_manager, 100, lockout_guard=True)
    hass.states.async_set(TERRACE, "on")
    await manager.covers.async_contacts_changed()
    assert manager.covers._st(COVER)["guard_pos"] == 100
    cover_state(hass, 0)  # someone closes it by hand, by a switch or another automation
    await manager.covers.async_guard(COVER)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 100})
    assert [e["kind"] for e in manager.log if e["kind"] == "cover_lockout_guard"] == ["cover_lockout_guard"]
    hass.states.async_set(TERRACE, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers.async_guard(COVER)
    assert "guard_pos" not in manager.covers._st(COVER)  # the door is closed: nothing to keep any more
    cover_state(hass, 0)
    before = len(cover_calls)
    await manager.covers.async_guard(COVER)
    assert len(cover_calls) == before  # a closed door: it may be closed


async def test_the_lock_out_guard_is_off_by_default_and_does_not_drive_a_shutter_that_was_already_low(hass, make_manager, cover_calls):
    off = await _door_manager(hass, make_manager, 100)
    hass.states.async_set(TERRACE, "on")
    await off.covers.async_contacts_changed()
    cover_state(hass, 0)
    await off.covers.async_guard(COVER)
    assert not cover_calls  # without the option nothing happens
    low = await _door_manager(hass, make_manager, 20, lockout_guard=True)
    hass.states.async_set(TERRACE, "on")
    await low.covers.async_contacts_changed()
    cover_state(hass, 0)
    await low.covers.async_guard(COVER)
    assert low.covers._st(COVER)["guard_pos"] == 20 and cover_calls[-1][1]["position"] == 20  # back to where it stood, not further up


async def test_a_shutter_that_lifts_on_opening_goes_fully_up_and_returns_when_the_door_is_closed(hass, make_manager, cover_calls):
    manager = await _door_manager(hass, make_manager, 0, lift_on_open=True)
    hass.states.async_set(TERRACE, "on")
    await manager.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 100
    hass.states.async_set(TERRACE, "off")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)
    assert hass.states.get(COVER).attributes["current_position"] == 0
    plain = await _door_manager(hass, make_manager, 0)
    hass.states.async_set(TERRACE, "on")
    await plain.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 0  # without the option nothing moves


async def test_vacation_only_opening_and_the_random_shift(hass, make_manager, cover_calls):
    cover_state(hass, 0)
    hass.states.async_set(WORKDAY, "on")
    manager = await daily_manager(hass, make_manager, cover={"vacation_open": True, "vacation_jitter": 20})
    manager._data["covers"] = {COVER: {"daily_done": []}}
    await manager.covers.async_evaluate(at(MON, 6, 30))
    assert cover_calls == []  # not in vacation mode: it stays closed
    manager._data["covers"] = {COVER: {"daily_done": []}}
    manager._data["vacation"] = True
    local, events = at(MON, 6, 30), [(390, "open", None), (1320, "close", None)]
    shifted = manager.covers._vacation_events(COVER, local, events)
    assert shifted == manager.covers._vacation_events(COVER, local, events)  # the same all day
    assert all(abs(a[0] - b[0]) <= 20 for a, b in zip(shifted, events))
    assert any(manager.covers._vacation_events(COVER, local + timedelta(days=d), events) != shifted for d in range(1, 6))  # another day, another shift
    await manager.covers.async_evaluate(at(MON, 12, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 100})]
    manager._data["vacation"] = False
    assert manager.covers._vacation_events(COVER, local, events) == events


async def test_early_shading_when_a_hot_day_is_forecast(hass, make_manager, cover_calls):
    from homeassistant.core import SupportsResponse

    asked = []
    high = {"value": 26.0}

    async def forecasts(call):
        asked.append(call.data["entity_id"])
        return {"weather.home": {"forecast": [{"datetime": at(MON, 0, 0).isoformat(), "temperature": high["value"]}]}}

    hass.services.async_register("weather", "get_forecasts", forecasts, supports_response=SupportsResponse.ONLY)
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.aussen", "20.0")
    opts = options(outdoor_sensor="sensor.aussen", outdoor_min=25, forecast_high=24, forecast_outdoor_min=20, forecast_from="10:00")
    manager = await make_manager({**opts, "weather_entity": "weather.home"}, start=False)
    t0 = at(MON, 9, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == []  # before the time of day
    t1 = at(MON, 10, 0)
    await manager.covers.async_evaluate(t1)
    await manager.covers.async_evaluate(t1 + timedelta(minutes=6))
    assert len(cover_calls) == 1 and asked == ["weather.home"] * 2  # 9:00 and 10:00; the call at 10:06 uses the cached value
    # a cooler forecast or a colder morning: no early shading; without the setting nothing is asked
    manager.covers._forecast_high = 22.0
    assert manager.covers._forecast_allows(20.0) is False
    manager.covers._forecast_high = 26.0
    assert manager.covers._forecast_allows(19.0) is False
    manager.covers._forecast_asked = None
    high["value"] = 21.0
    await manager.covers._async_refresh_forecast(t1 + timedelta(hours=2))
    assert manager.covers._forecast_high == 21.0
    manager.options["cover_settings"] = {**manager.options["cover_settings"], "forecast_high": ""}
    await manager.covers._async_refresh_forecast(t1 + timedelta(hours=5))
    assert manager.covers._forecast_high is None and manager.covers._forecast_allows(20.0) is False


async def test_tv_shading_follows_the_sun_range_and_the_tv(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 300)  # not in front of the window (south), but on the TV
    hass.states.async_set("media_player.tv", "off")
    manager = await make_manager(options(cover={"tv_entity": "media_player.tv", "tv_from": 280, "tv_to": 320, "tv_position": 20}), start=False)
    t0 = at(MON, 17, 0)
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == []  # the TV is off
    hass.states.async_set("media_player.tv", "playing")
    await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=13))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 20})]
    assert manager.snapshot()["covers"][0]["mode"] == "shaded"
    cover_state(hass, 20)
    hass.states.async_set("media_player.tv", "off")
    await manager.covers.async_evaluate(t0 + timedelta(minutes=14))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 100})  # back to where it was


async def test_tv_range_over_north_and_the_other_entity_kinds(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    manager = await make_manager(options(cover={"tv_entity": "sensor.tv_power", "tv_from": 340, "tv_to": 20, "tv_position": 10, "tv_power_min": 30}), start=False)
    hass.states.async_set("sensor.tv_power", "45")
    sun(hass, 40, 5)
    assert manager.covers.tv_shading(COVER) is True
    hass.states.async_set("sensor.tv_power", "12")
    assert manager.covers.tv_shading(COVER) is False
    hass.states.async_set("sensor.tv_power", "45")
    sun(hass, 40, 100)
    assert manager.covers.tv_shading(COVER) is False  # the sun is elsewhere
    sun(hass, 5, 5)
    assert manager.covers.tv_shading(COVER) is False  # too low
    sun(hass, 40, 5)
    hass.states.async_set("sensor.tv_power", "abc")
    assert manager.covers.tv_shading(COVER) is False
    manager.options["covers"][COVER]["tv_entity"] = "switch.tv"
    hass.states.async_set("switch.tv", "on")
    assert manager.covers.tv_shading(COVER) is True


async def test_the_lock_out_guard_leaves_our_own_closing_to_the_ventilation_position_alone(hass, make_manager, cover_calls):
    manager = await _door_manager(hass, make_manager, 100, lockout_guard=True, vent_position=40)
    hass.states.async_set(TERRACE, "on")
    await manager.covers.async_contacts_changed()
    await manager.covers._move(COVER, 40, "cover_daily_vent", daytype="workday", at="22:00")  # the daily closing stops at the ventilation position
    moved = len(cover_calls)
    cover_state(hass, 70)  # on its way
    await manager.covers.async_guard(COVER)
    cover_state(hass, 40)
    await manager.covers.async_guard(COVER)
    assert len(cover_calls) == moved and manager.covers._st(COVER)["guard_pos"] == 40
    manager.covers._st(COVER)["cmd_ts"] -= 600
    cover_state(hass, 0)  # now someone closes it by hand: that is still driven back
    await manager.covers.async_guard(COVER)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": COVER, "position": 40})


async def test_the_sunset_is_not_skipped_by_a_closing_that_belongs_to_yesterdays_entry(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    hass.states.async_set(WORKDAY, "on")
    sun_state(hass, "above_horizon", 5)
    entries = [{"daytype": "workday", "start": "07:00", "end": "02:00"}, {"daytype": "free", "start": "07:00", "end": "02:00"}]  # open over midnight
    manager = await sunset_manager(hass, make_manager, schedules=[cover_schedule(entries)])
    await manager.covers.async_evaluate(at(MON, 15, 0))
    cover_calls.clear()
    sun_state(hass, "below_horizon")
    await manager.covers.async_evaluate(at(MON, 16, 0))
    assert cover_calls == [("set_cover_position", {"entity_id": COVER, "position": 20})]
    assert not [e for e in manager.log if e["kind"] == "cover_sunset_skip_closing"]


async def test_tv_full_circle_and_a_power_threshold_of_zero(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 123)
    hass.states.async_set("sensor.tv_power", "0.5")
    manager = await make_manager(options(cover={"tv_entity": "sensor.tv_power", "tv_from": 0, "tv_to": 360, "tv_position": 10, "tv_power_min": 0}), start=False)
    assert manager.covers.tv_shading(COVER) is True  # any direction; 0 W counts as the threshold, not "unset"
    hass.states.async_set("sensor.tv_power", "-1")
    assert manager.covers.tv_shading(COVER) is False


async def test_early_shading_takes_the_high_from_its_own_weather_entity(hass, make_manager, cover_calls):
    from homeassistant.core import SupportsResponse

    asked = []

    async def forecasts(call):
        asked.append(call.data["entity_id"])
        return {call.data["entity_id"]: {"forecast": [{"datetime": at(MON, 0, 0).isoformat(), "temperature": 26.0}]}}

    hass.services.async_register("weather", "get_forecasts", forecasts, supports_response=SupportsResponse.ONLY)
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.aussen", "20.0")  # the current temperature comes from a sensor; there is no general weather entity
    opts = options(outdoor_sensor="sensor.aussen", outdoor_min=25, forecast_high=24, forecast_outdoor_min=20, forecast_from="10:00", forecast_weather="weather.dwd")
    manager = await make_manager(opts, start=False)
    t1 = at(MON, 10, 0)
    await manager.covers.async_evaluate(t1)
    await manager.covers.async_evaluate(t1 + timedelta(minutes=6))
    assert asked == ["weather.dwd"] and len(cover_calls) == 1
