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
    t0 = dt_util.utcnow()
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
    t0 = dt_util.utcnow()
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert cover_calls == []


async def test_orientation_is_configurable_per_window(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 90)  # morning sun in the east
    manager = await manager_with(hass, make_manager, cover={"azimuth": 100, "azimuth_range": 45})
    t0 = dt_util.utcnow()
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert len(cover_calls) == 1


async def test_brightness_sensor_must_be_bright_enough(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set("sensor.lux", "5000")
    manager = await manager_with(hass, make_manager, lux_sensor="sensor.lux", lux_threshold=20000)
    t0 = dt_util.utcnow()
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    assert cover_calls == []  # overcast
    hass.states.async_set("sensor.lux", "60000")
    await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
    await manager.covers.async_evaluate(t0 + timedelta(minutes=13))
    assert len(cover_calls) == 1


async def test_cool_rooms_are_not_shaded(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager, cover={"shade_temp": 24})
    t0 = dt_util.utcnow()
    with patch.object(manager.covers, "area", return_value="room"), patch.object(manager, "area_temperature", return_value=21.0):
        await manager.covers.async_evaluate(t0)
        await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
        assert cover_calls == []  # free solar heat in a room that is not warm yet
    with patch.object(manager.covers, "area", return_value="room"), patch.object(manager, "area_temperature", return_value=25.5):
        await manager.covers.async_evaluate(t0 + timedelta(minutes=7))
        await manager.covers.async_evaluate(t0 + timedelta(minutes=13))
    assert len(cover_calls) == 1


async def test_shutter_goes_back_when_the_sun_has_moved_on(hass, make_manager, cover_calls):
    cover_state(hass, 80)
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager)
    t0 = dt_util.utcnow()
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
    t0 = dt_util.utcnow()
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=6))
    cover_state(hass, 90)  # somebody opens it again
    await manager.covers.async_evaluate(t0 + timedelta(minutes=10))
    assert manager.snapshot()["covers"][0]["mode"] == "manual"
    await manager.covers.async_evaluate(t0 + timedelta(minutes=20))
    assert len(cover_calls) == 1 and hass.states.get(COVER).attributes["current_position"] == 90
    await manager.covers.async_evaluate(t0 + timedelta(minutes=75))  # the pause is over
    await manager.covers.async_evaluate(t0 + timedelta(minutes=81))
    assert len(cover_calls) == 2


async def test_nothing_moves_while_a_window_is_open(hass, make_manager, cover_calls):
    cover_state(hass, 100)
    sun(hass, 40, 180)
    hass.states.async_set(WINDOW, "on")
    manager = await manager_with(hass, make_manager, cover={"contacts": [WINDOW]})
    t0 = dt_util.utcnow()
    await manager.covers.async_evaluate(t0)
    await manager.covers.async_evaluate(t0 + timedelta(minutes=30))
    assert cover_calls == []


async def test_shutter_without_position_support_is_closed_and_opened(hass, make_manager, cover_calls):
    cover_state(hass, 100, features=3)  # open/close only
    sun(hass, 40, 180)
    manager = await manager_with(hass, make_manager, cover={"shade_position": 0})
    t0 = dt_util.utcnow()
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
