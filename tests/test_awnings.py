"""Awnings: wind and rain retract at once, the sun extends and retracts them, a manual move pauses only the sun."""
from __future__ import annotations

from datetime import timedelta

import pytest
from homeassistant.util import dt as dt_util

from .test_covers import cover_calls, cover_state, sun  # noqa: F401 - fixtures

AWN = "cover.markise"
WIND, RAIN = "sensor.wind", "binary_sensor.regen"


async def awning_manager(hass, make_manager, **cfg):
    hass.states.async_set("sensor.outdoor", "25")
    return await make_manager({"awnings": {AWN: {"wind_sensor": WIND, "rain_sensor": RAIN, "outdoor_sensor": "sensor.outdoor", **cfg}}}, start=False)


async def tick(manager, now, minutes):
    now = now + timedelta(minutes=minutes)
    await manager.awnings.async_evaluate(now)
    return now


async def test_the_sun_extends_after_a_delay_and_retracts_when_it_is_gone(hass, make_manager, cover_calls):
    cover_state(hass, 0, AWN)
    sun(hass, 45, 180)
    hass.states.async_set(WIND, "5", {"unit_of_measurement": "km/h"})
    hass.states.async_set(RAIN, "off")
    manager = await awning_manager(hass, make_manager)
    now = dt_util.utcnow()
    now = await tick(manager, now, 0)
    assert cover_calls == []  # the conditions have to hold for a while
    now = await tick(manager, now, 6)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 100})
    sun(hass, 45, 300)  # the sun moved on
    now = await tick(manager, now, 1)
    now = await tick(manager, now, 16)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 0})
    assert manager.awnings.snapshot()[0]["mode"] == ""


async def test_it_stays_in_when_it_is_cold_or_the_sun_is_low(hass, make_manager, cover_calls):
    cover_state(hass, 0, AWN)
    sun(hass, 10, 180)
    manager = await awning_manager(hass, make_manager)
    now = await tick(manager, dt_util.utcnow(), 0)
    now = await tick(manager, now, 10)
    sun(hass, 45, 180)
    hass.states.async_set("sensor.outdoor", "10")
    now = await tick(manager, now, 1)
    now = await tick(manager, now, 10)
    assert cover_calls == []


async def test_wind_above_the_limit_for_the_duration_retracts_and_holds(hass, make_manager, cover_calls):
    cover_state(hass, 100, AWN)
    sun(hass, 45, 180)
    hass.states.async_set(WIND, "15", {"unit_of_measurement": "m/s"})  # 54 km/h
    manager = await awning_manager(hass, make_manager, wind_duration=1, wind_hold=30)
    now = await tick(manager, dt_util.utcnow(), 0)
    assert cover_calls == []  # not long enough yet
    now = await tick(manager, now, 2)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 0})
    assert manager.awnings.snapshot()[0]["mode"] == "locked"
    hass.states.async_set(WIND, "3", {"unit_of_measurement": "m/s"})
    now = await tick(manager, now, 10)
    assert len(cover_calls) == 1  # still held: the sun does not extend it again
    now = await tick(manager, now, 25)
    now = await tick(manager, now, 6)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 100})  # the hold is over: the sun extends it again


async def test_wind_beats_a_manual_move_but_the_sun_does_not(hass, make_manager, cover_calls):
    cover_state(hass, 0, AWN)
    sun(hass, 45, 180)
    hass.states.async_set(WIND, "5", {"unit_of_measurement": "km/h"})
    manager = await awning_manager(hass, make_manager)
    now = dt_util.utcnow()
    now = await tick(manager, now, 0)
    now = await tick(manager, now, 6)
    assert len(cover_calls) == 1
    cover_state(hass, 40, AWN)  # somebody moves it by hand
    now = await tick(manager, now, 3)
    assert manager.awnings.snapshot()[0]["mode"] == "manual"
    sun(hass, 45, 300)
    now = await tick(manager, now, 30)
    assert len(cover_calls) == 1  # the manual move pauses the sun automation
    hass.states.async_set(WIND, "60", {"unit_of_measurement": "km/h"})
    now = await tick(manager, now, 1)
    now = await tick(manager, now, 2)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 0})


async def test_rain_retracts_a_binary_and_a_numeric_sensor_alike(hass, make_manager, cover_calls):
    cover_state(hass, 100, AWN)
    sun(hass, 45, 180)
    hass.states.async_set(RAIN, "on")
    manager = await awning_manager(hass, make_manager)
    await tick(manager, dt_util.utcnow(), 0)
    assert cover_calls[-1][1]["position"] == 0
    assert manager.awnings.raining(AWN)
    hass.states.async_set("sensor.regenrate", "0.4")
    manager.options["awnings"][AWN].update({"rain_sensor": "sensor.regenrate", "rain_threshold": 0.2})
    assert manager.awnings.raining(AWN)
    hass.states.async_set("sensor.regenrate", "0.0")
    assert not manager.awnings.raining(AWN)


async def test_an_awning_without_positions_is_opened_and_closed(hass, make_manager, cover_calls):
    cover_state(hass, 100, AWN, features=3)
    hass.states.async_set(WIND, "80", {"unit_of_measurement": "km/h"})
    manager = await awning_manager(hass, make_manager, wind_duration=0)
    await tick(manager, dt_util.utcnow(), 0)
    assert cover_calls[-1] == ("close_cover", {"entity_id": AWN})


async def test_without_awnings_nothing_happens(hass, make_manager, cover_calls):
    manager = await make_manager({}, start=False)
    await manager.awnings.async_evaluate()
    assert manager.awnings.ids() == [] and manager.awnings.snapshot() == [] and manager.awnings.watched() == []


async def test_wind_retracts_even_while_the_awning_is_still_moving_or_was_just_moved_by_hand(hass, make_manager, cover_calls):
    sun(hass, 45, 180)
    hass.states.async_set(WIND, "5", {"unit_of_measurement": "km/h"})
    hass.states.async_set(RAIN, "off")
    manager = await awning_manager(hass, make_manager, wind_duration=0)
    now = await tick(manager, dt_util.utcnow(), 0)
    hass.states.async_set(AWN, "opening", {"current_position": 60, "supported_features": 4})  # a gust while it is still extending
    hass.states.async_set(WIND, "80", {"unit_of_measurement": "km/h"})
    now = await tick(manager, now, 1)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 0})
    # someone extends it by hand during the lock: it is retracted again, no manual pause starts
    cover_calls.clear()
    cover_state(hass, 100, AWN)
    now = await tick(manager, now, 2)
    assert cover_calls[-1] == ("set_cover_position", {"entity_id": AWN, "position": 0})
    assert "manual_until" not in manager.awnings._st(AWN)


async def test_a_shorter_wind_lock_does_not_cut_a_longer_rain_lock_and_a_stale_command_is_no_manual_move(hass, make_manager, cover_calls):
    cover_state(hass, 0, AWN)
    sun(hass, 10, 180)
    hass.states.async_set(WIND, "5", {"unit_of_measurement": "km/h"})
    hass.states.async_set(RAIN, "on")
    manager = await awning_manager(hass, make_manager, wind_duration=0, wind_hold=5, rain_hold=60)
    now = await tick(manager, dt_util.utcnow(), 0)
    until = manager.awnings._st(AWN)["lock_until"]
    hass.states.async_set(RAIN, "off")
    hass.states.async_set(WIND, "80", {"unit_of_measurement": "km/h"})
    manager.awnings._st(AWN)["cmd"], manager.awnings._st(AWN)["cmd_ts"] = 100.0, now.timestamp()
    now = await tick(manager, now, 1)
    assert manager.awnings._st(AWN)["lock_until"] == until  # the rain lock stays (the wind hold of 5 minutes is shorter)
    assert "cmd" not in manager.awnings._st(AWN)
