"""The room evaluation: comfort, heat-up, cooling down, windows, valve, humidity peaks, nights and the score."""
from __future__ import annotations

import math
from datetime import datetime, timedelta, timezone

import pytest

from custom_components.climate_assistant import roomstats as rs
from custom_components.climate_assistant.const import DEV_HUM_SENSOR

from .conftest import TRV, trv_state

T0 = int(datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc).timestamp())  # a Monday, 12:00 UTC
local = lambda ts: datetime.fromtimestamp(ts, timezone.utc)  # noqa: E731 (the tests work in UTC)


def series(n, fn, start=T0):
    return [[start + i * 300, *fn(i)] for i in range(n)]


def test_comfort_counts_the_time_within_a_degree_of_the_wish_by_day_and_night():
    rows = series(60, lambda i: (21.0, 21.0, 20))  # noon: on target
    rows += series(60, lambda i: (19.0, 21.0, 100), start=T0 + 60 * 300)  # a cold stretch the heating did not close
    c = rs.comfort(rows, [], local)
    assert c["day"] == 0.5 and c["night"] is None and c["samples"] == 120
    assert c["deviation"] == pytest.approx(-1.0) and c["under"] == 1.0  # the valve was wide open and the room stayed 2 K too cold
    night = series(40, lambda i: (21.0, 21.0, 0), start=int(datetime(2026, 12, 1, 23, 0, tzinfo=timezone.utc).timestamp()))
    assert rs.comfort(night, [], local)["night"] == 1.0
    assert rs.comfort(rows[:5], [], local) is None  # too little to say anything


def test_samples_with_an_open_window_do_not_count_against_the_room():
    rows = series(40, lambda i: (15.0, 21.0, 100))
    assert rs.comfort(rows, [[T0 - 10, T0 + 40 * 300, 21.0, 15.0]], local) is None  # the whole stretch is disturbed
    assert rs.comfort(rows, [], local)["overall"] == 0.0


def test_preheat_takes_the_median_and_the_minutes_per_degree():
    learn = [{"ts": T0, "minutes": 40, "delta": 2.0}, {"ts": T0 + 1, "minutes": 60, "delta": 3.0}, {"ts": T0 + 2, "minutes": 100, "delta": 2.0}, {"ts": 5, "minutes": 1, "delta": 5.0}, {"ts": T0 + 3, "minutes": 9, "delta": 0.5}]
    result = rs.preheat(learn, T0 - 10)
    assert result == {"count": 3, "minutes": 60, "per_degree": 20, "delta": 2.0}
    assert rs.preheat([], 0) is None
    assert rs.preheat(learn[:2], T0 - 10) is None  # two observations say too little
    assert rs.preheat(learn[:1] * 5, T0 - 10) is None  # the same one held by two thermostats of a room counts once


def _cooling(tau_h, start_temp=21.0, out=0.0, hours=6):
    rows = []
    for i in range(hours * 12):
        t = i * 300 / 3600
        rows.append([T0 + i * 300, out + (start_temp - out) * math.exp(-t / tau_h), 17.0, 0])
    return rows


def test_cooldown_finds_the_time_constant_of_an_idle_room():
    rows = _cooling(30.0)
    outdoor = [(r[0], 0.0) for r in rows]
    result = rs.cooldown(rows, outdoor, [])
    assert result["tau"] == pytest.approx(30.0, rel=0.1) and result["rating"] == "mid"
    assert rs.cooldown(_cooling(60.0, hours=8), [(r[0], 0.0) for r in _cooling(60.0, hours=8)], [])["rating"] == "good"
    poor_rows = _cooling(10.0)
    assert rs.cooldown(poor_rows, [(r[0], 0.0) for r in poor_rows], [])["rating"] == "poor"
    assert rs.cooldown(rows, [], []) is None  # no outdoor temperature
    heated = [[r[0], r[1], 21.0, 60] for r in rows]  # the valve is open: not a cooling stretch
    assert rs.cooldown(heated, outdoor, []) is None
    assert rs.cooldown(rows, outdoor, [[T0, T0 + 6 * 3600, 21, 15]]) is None  # a window was open


def test_window_openings_are_merged_and_the_bad_ones_counted():
    outdoor = [(T0, 2.0)]
    windows = [[T0, T0 + 2400, 21.0, 18.0], [T0 + 30, T0 + 2400, 21.0, 18.0],  # the same opening, logged by two thermostats
               [T0 + 10000, T0 + 10000 + 8000, 21.0, 16.0],  # over two hours
               [T0 + 30000, T0 + 30060, 21.0, 21.0]]
    result = rs.windows_summary(windows, outdoor, 2)
    assert result["count"] == 3 and result["per_day"] == 1.5 and result["forgotten"] == 1
    assert result["longest"] == 133 and result["cold"] == 1 and result["avg_drop"] == 3.0
    assert rs.windows_summary([], outdoor, 1) is None
    tolerated = rs.windows_summary(windows, outdoor, 2, tolerate_long=True)  # a bedroom: long openings are shown, but not a problem
    assert tolerated["count"] == 3 and tolerated["longest"] == 133 and tolerated["forgotten"] == 0 and tolerated["cold"] == 0


def test_the_long_windows_setting_is_a_comfort_setting_of_the_room():
    assert rs.comfort_settings()["long_windows"] is False
    assert rs.comfort_settings({"long_windows": True})["long_windows"] is True
    assert rs.comfort_settings({"long_windows": True}, {"long_windows": False})["long_windows"] is False  # the room's own setting wins


def test_the_valve_share_and_mean():
    assert rs.valve(series(20, lambda i: (20, 21, 50 if i % 2 else 0))) == {"mean": 25.0, "open": 0.5}
    assert rs.valve(series(5, lambda i: (20, 21, 50))) is None
    assert rs.valve(series(20, lambda i: (20, 21, None))) is None


def test_humidity_peaks_count_the_showers_and_how_long_the_room_needed_to_dry():
    hums = [50.0] * 12 + [55, 65, 72, 74, 70, 66, 62, 58, 55, 53, 51, 50] + [50.0] * 12
    rows = [[T0 + i * 300, 21.0, h, None, None] for i, h in enumerate(hums)]
    result = rs.humidity_peaks(rows)
    assert result["count"] == 1 and result["peak"] == 74 and result["rise"] == 24 and result["unresolved"] == 0
    assert result["decay"] is not None and 20 <= result["decay"] <= 50
    flat = [[T0 + i * 300, 21.0, 50.0, None, None] for i in range(30)]
    assert rs.humidity_peaks(flat) == {"count": 0}
    stuck = [[T0 + i * 300, 21.0, h, None, None] for i, h in enumerate([50.0] * 12 + [75.0] * 40)]
    assert rs.humidity_peaks(stuck)["unresolved"] == 1
    assert rs.humidity_peaks(flat[:5]) is None


def test_the_night_is_averaged_over_the_nights():
    start = int(datetime(2026, 12, 1, 22, 0, tzinfo=timezone.utc).timestamp())
    rows = [[start + i * 300, 19.0, 50.0, 600 + i * 10, None] for i in range(96)]  # 22:00 to 06:00
    result = rs.night(rows, local)
    assert result["nights"] == 1 and result["temp"] == 19.0 and result["co2_max"] == 1550
    assert result["minutes_over_1000"] > 0 and result["minutes_over_1400"] > 0
    assert rs.night([[T0 + i * 300, 20.0, 50.0, 700, None] for i in range(40)], local) is None  # no night in the data


def test_the_score_combines_what_is_there_and_lists_what_costs_points():
    parts = {"comfort": {"overall": 0.9, "under": 0.0}, "air_verdict": "good", "windows": {"cold": 0, "forgotten": 0}, "cooldown": {"rating": "good"}}
    assert rs.score(parts) == (96, [])  # the comfort share of 0.9 costs the 4 points
    bad = {"comfort": {"overall": 0.4, "under": 0.5}, "air_verdict": "bad", "windows": {"cold": 3, "forgotten": 1}, "cooldown": {"rating": "poor"}, "preheat": {"per_degree": 90}}
    value, notes = rs.score(bad)
    assert value < 40 and {n[0] for n in notes} == {"comfort", "under", "air_burst", "forgotten", "poor_insulation", "slow_heatup"}
    assert rs.score({}) == (None, [])


async def test_the_room_report_puts_the_parts_together(hass, make_manager):
    import time

    trv_state(hass, "heat", target=21, cur=21.0)
    manager = await make_manager({})
    manager._entity_area[TRV] = "bad"
    now = int(time.time())
    base = now - 6 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 21.0, 21.0, 30] for i in range(72)]}
    manager._data["history"] = [[base + i * 300, 21.0, 1, 5.0] for i in range(72)]
    manager._data["win_log"] = {TRV: [[base + 600, base + 1500, 21.0, 19.5]]}
    report = manager.room_report(1)
    [room] = report["rooms"]
    assert room["key"] == "bad" and room["comfort"]["overall"] == 1.0 and room["valve"]["mean"] == 30.0
    assert room["windows"]["count"] == 1 and room["score"] is not None and room["valve_share"] == 1.0
    assert room["devices"] == [TRV]


async def test_window_openings_are_recorded_when_the_last_contact_closes(hass, make_manager):
    from custom_components.climate_assistant.const import DEV_WINDOW_SENSORS

    trv_state(hass, "heat", target=21, cur=20.5)
    hass.states.async_set("binary_sensor.fenster", "off", {"device_class": "window"})
    manager = await make_manager({"devices": {TRV: {DEV_WINDOW_SENSORS: ["binary_sensor.fenster"]}}})
    hass.states.async_set("binary_sensor.fenster", "on", {"device_class": "window"})
    await hass.async_block_till_done()
    assert TRV in manager._win_since
    trv_state(hass, "heat", target=21, cur=19.0)
    hass.states.async_set("binary_sensor.fenster", "off", {"device_class": "window"})
    await hass.async_block_till_done()
    [row] = manager._data["win_log"][TRV]
    assert row[2] == 20.5 and row[3] == 19.0 and TRV not in manager._win_since


async def test_the_room_evaluation_sensors_show_the_figures_and_are_added_per_room(hass, make_manager):
    import time
    from types import SimpleNamespace
    from unittest.mock import patch

    from custom_components.climate_assistant import sensor
    from custom_components.climate_assistant.const import DOMAIN

    trv_state(hass, "heat", target=21, cur=21.0)
    manager = await make_manager({})
    manager._entity_area[TRV] = "bad"
    base = int(time.time()) - 6 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 21.0, 21.0, 30] for i in range(72)]}
    manager._data["history"] = [[base + i * 300, 21.0, 1, 5.0] for i in range(72)]
    manager._data["win_log"] = {TRV: [[base + 600, base + 1500, 21.0, 19.5]]}
    entry = SimpleNamespace(entry_id="e1", async_on_unload=lambda f: None)
    with patch.object(sensor._RoomAirSensor, "_area_name", return_value="Bad"):
        score, comfort, heat, cool, airing = (cls(manager, entry, "bad") for cls in sensor.ROOM_EVAL_SENSORS)
    assert score.native_value is not None and score.available and isinstance(score.extra_state_attributes["notes"], list)
    assert comfort.native_value == 100.0 and comfort.extra_state_attributes["day"] is not None
    assert heat.available is False and cool.native_value is None and cool.extra_state_attributes["rating"] is None
    assert airing.native_value is not None
    assert manager.room_eval("nowhere") == {}
    assert score.unique_id == "e1_room_score_bad"
    added = []
    hass.data.setdefault(DOMAIN, {})["e1"] = manager
    await sensor.async_setup_entry(hass, entry, lambda ents: added.extend(ents))
    assert {"RoomScoreSensor", "RoomComfortSensor", "RoomHeatupSensor", "RoomCoolingSensor", "RoomAiringSensor"} <= {type(e).__name__ for e in added}


async def test_the_room_data_export_holds_the_series_but_not_the_log(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=21.0)
    manager = await make_manager({})
    manager._entity_area[TRV] = "bad"
    manager._data["device_history"] = {TRV: [[1, 21.0, 21.0, 30]], "climate.stranger": [[1, 1, 1, 1]]}
    manager._data["win_log"] = {TRV: [[1, 2, 21.0, 19.0]]}
    manager._data["air_history"] = {"bad": [[1, 21.0, 50, 600, None]]}
    manager._data["history"] = [[1, 21.0, 1, 5.0]]
    data = manager.export_room_data()
    assert data["climate_assistant_room_data"] == 1 and "log" not in data
    assert list(data["device_history"]) == [TRV] and data["win_log"][TRV] and data["air_history"]["bad"] and data["history"]
    assert data["rooms"]["bad"]["devices"] == [TRV] and data["devices"][TRV]["type"] == "radiator"


def test_a_room_that_keeps_its_heat_is_not_uncomfortable_and_the_heat_up_is_not_judged():
    # night: the room stays 3 K above the setback: it is too warm, which is shown but not held against the comfort
    night = series(60, lambda i: (21.0, 18.0, 0), start=int(datetime(2026, 12, 1, 23, 0, tzinfo=timezone.utc).timestamp()))
    c = rs.comfort(night, [], local)
    assert c["night"] == 1.0 and c["warm"] == 1.0 and c["overall"] == 1.0
    # the wish is raised by 2 K and the room needs time: the first two hours are not judged
    rows = series(24, lambda i: (19.0, 19.0, 0))
    rows += series(24, lambda i: (19.0, 21.0, 100), start=T0 + 24 * 300)  # 2 h after the rise
    rows += series(24, lambda i: (21.0, 21.0, 0), start=T0 + 48 * 300)
    c = rs.comfort(rows, [], local)
    assert c["overall"] == 1.0 and c["samples"] == 48
    # under: only after a steady wish of three hours and with enough samples
    cold = series(60, lambda i: (18.0, 21.0, 100))
    assert rs.comfort(cold, [], local)["under"] == 1.0
    assert rs.comfort(cold[:40], [], local)["under"] is None  # 4 samples after the steady time: too few


def _shutter_rows(closed_k, open_k):
    """Hour stretches of an idle room: with the shutter closed or open, cooling by the given rate per Kelvin of difference."""
    rows, cover, outdoor, t = [], [], [], T0
    for n in range(18):
        state = 0 if n % 2 == 0 else 100
        k = closed_k if state == 0 else open_k
        room = 21.0
        for i in range(24):
            rows.append([t, room, 18.0, 0])
            cover.append([t, state, 0])
            outdoor.append((t, 0.0))
            room -= k * (room - 0.0) * 300 / 3600
            t += 300
        t += 3600  # (a break: the next stretch does not follow on)
    return rows, cover, outdoor


def test_the_shutter_effect_compares_closed_and_open_stretches():
    rows, cover, outdoor = _shutter_rows(0.02, 0.04)
    result = rs.shutter(rows, cover, outdoor, [])
    assert result["night"]["n_closed"] == 9 and result["night"]["n_open"] == 9
    assert result["night"]["closed"] < result["night"]["open"] and result["night"]["saving"] > 0.3
    assert "sun" not in result
    assert rs.shutter(rows, cover, outdoor, [[T0, T0 + 10**6, 0, 0]]) is None  # a window disturbs everything
    assert rs.shutter(rows[:10], cover[:10], outdoor, []) is None


def test_the_shutter_effect_in_the_sun_is_the_warming_difference():
    rows, cover, outdoor, t = [], [], [], T0
    for n in range(18):
        state = 0 if n % 2 == 0 else 100
        for i in range(24):
            rows.append([t, 20.0 + i * (0.02 if state == 0 else 0.1), 18.0, 0])
            cover.append([t, state, 1])
            outdoor.append((t, 5.0))
            t += 300
        t += 3600
    result = rs.shutter(rows, cover, outdoor, [])
    assert result["sun"]["difference"] > 0.5 and result["sun"]["n_open"] == 9 and "night" not in result


async def test_the_shutters_are_recorded_and_reach_the_report_and_the_export(hass, make_manager, monkeypatch):
    import time

    monkeypatch.setattr(rs, "SHUT_MIN", 2)  # (the test data runs through real times of day: a few stretches per band)

    trv_state(hass, "heat", target=21, cur=21.0)
    hass.states.async_set("cover.rl", "open", {"current_position": 100})
    manager = await make_manager({"covers": {"cover.rl": {}}})
    manager._entity_area[TRV] = "bad"
    manager.covers.area = lambda e: "bad"
    manager._data["cover_history"] = {}
    manager._sample_covers(1000)
    manager._sample_covers(1010)  # (less than a minute later: not recorded again)
    assert manager._data["cover_history"]["cover.rl"] == [[1000, 100, 0, None]]
    hass.states.async_set("weather.home", "cloudy", {"cloud_coverage": 99})
    manager.options["weather_entity"] = "weather.home"
    manager._sample_covers(2000)
    assert manager._data["cover_history"]["cover.rl"][-1] == [2000, 100, 0, 99.0]
    now = int(time.time())
    base = now - 24 * 3600
    rows, cover, outdoor = _shutter_rows(0.02, 0.04)
    shift = base - T0
    manager._data["device_history"] = {TRV: [[r[0] + shift, *r[1:]] for r in rows]}
    manager._data["cover_history"] = {"cover.rl": [[c[0] + shift, *c[1:]] for c in cover]}
    manager._data["history"] = [[o[0] + shift, 21.0, 1, 0.0] for o in outdoor]
    [room] = manager.room_report(2)["rooms"]
    assert room["shutter"]["night"]["saving"] > 0.3
    data = manager.export_room_data()
    assert data["cover_history"]["cover.rl"] and data["covers"] == {"cover.rl": "bad"}


def test_clouds_take_the_sun_away_and_the_night_is_compared_within_the_night():
    rows, cover, outdoor, t = [], [], [], T0
    for n in range(18):
        state = 0 if n % 2 == 0 else 100
        for i in range(24):
            rows.append([t, 20.0 + i * 0.1, 18.0, 0])
            cover.append([t, state, 1, 90])  # the sun would be on the window, but the sky is closed
            outdoor.append((t, 5.0))
            t += 300
        t += 3600
    assert rs.shutter(rows, cover, outdoor, [], local) is None  # no sun, and a cold room that warms: no night loss to compare either
    # night: stretches in the night hours are compared among themselves
    rows, cover, outdoor = _shutter_rows(0.02, 0.04)
    shift = int(datetime(2026, 12, 1, 21, 0, tzinfo=timezone.utc).timestamp()) - T0
    night = [[r[0] + shift, *r[1:]] for r in rows], [[c[0] + shift, *c[1:]] for c in cover], [(o[0] + shift, o[1]) for o in outdoor]
    result = rs.shutter(*night, [], local)
    assert result is None or result["night"]["band"] in ("night", "day")


def test_the_sun_gain_adds_back_the_loss_to_the_cold_outdoor_air():
    rows, cover, outdoor = _shutter_rows(0.02, 0.04)
    t = rows[-1][0] + 7200
    for n in range(18):
        state = 0 if n % 2 == 0 else 100
        room = 21.0
        for i in range(24):
            rows.append([t, room, 18.0, 0])
            cover.append([t, state, 1])
            outdoor.append((t, 0.0))
            room += 0.0  # the room stays level: gain and loss cancel, the gain is what the loss was
            t += 300
        t += 3600
    result = rs.shutter(rows, cover, outdoor, [])
    assert result["sun"]["compensated"] is True
    assert result["sun"]["open"] > result["sun"]["closed"] > 0  # level room in the cold = the sun made up for the loss (more with the open shutter)
    raw_rows, raw_cover, raw_out = _shutter_rows(0.02, 0.04)
    assert "sun" not in rs.shutter(raw_rows, raw_cover, raw_out, [])


def test_the_airing_advice_does_not_contradict_the_window_warning():
    base = {"comfort": {"overall": 0.9, "under": 0.0}, "air_verdict": "bad", "windows": {"cold": 0, "forgotten": 0}}
    for flags, key in ((["co2_bad"], "air_co2"), (["mould"], "air_humid"), (["dry"], "air_dry"), ([], "air")):
        assert ["air" if key == "air" else key, "bad"] in rs.score({**base, "air_flags": flags})[1]
    forgotten = rs.score({**base, "air_flags": ["co2_bad"], "windows": {"cold": 0, "forgotten": 2}})[1]
    assert ["air_burst", "bad"] in forgotten and ["forgotten", "bad"] in forgotten


def test_a_cold_room_after_a_long_window_is_not_a_fault_of_the_heating_and_a_small_sample_weighs_less():
    rows = series(120, lambda i: (19.0, 21.0, 100))  # ten hours: cold, wish steady, valve wide open
    assert rs.comfort(rows, [], local)["under"] == 1.0
    window = [[T0, T0 + 120 * 300 - 100, 21.0, 18.0]]  # a window open practically all the time: nothing is left to judge
    assert rs.comfort(rows, window, local) is None or rs.comfort(rows, window, local)["under"] is None
    c = {"overall": 1.0, "under": 1.0, "under_n": 12}
    small, _ = rs.score({"comfort": c})
    big, _ = rs.score({"comfort": {**c, "under_n": 72}})
    assert small > big
    assert rs.comfort(rows, [], local)["under_total"] > 0


def _bal(key, share, volume, warm=0.0, under=0.0, under_n=48, overall=0.95, valve=30):
    return {"key": key, "name": key.title(), "share": share, "volume": volume, "warm": warm, "under": under, "under_n": under_n, "overall": overall, "valve": valve}


def test_the_heat_distribution_names_the_rooms_that_get_too_much_or_too_little():
    # the dining room takes half of the valve time with a fifth of the volume and is too warm; the guest bath is cold with an open valve
    result = rs.balance([_bal("dining", 0.5, 20, warm=0.6), _bal("living", 0.3, 50), _bal("bath", 0.2, 30, under=0.5, overall=0.5, valve=80)])
    states = {r["key"]: r["state"] for r in result["rooms"]}
    assert states == {"dining": "over", "living": "ok", "bath": "under"} and result["advice"] == "uneven"
    assert result["rooms"][0]["key"] == "bath"  # the undersupplied first
    assert result["rooms"][1]["demand"] == 0.2
    only_over = rs.balance([_bal("a", 0.6, 20, warm=0.7), _bal("b", 0.4, 80)])
    assert only_over["advice"] == "over"
    assert rs.balance([_bal("a", 0.5, 40), _bal("b", 0.5, 40)])["advice"] == "ok"
    assert rs.balance([_bal("a", 0.5, 40)]) is None  # one room has nothing to compare with
    # without sizes the warm share alone decides
    unsized = rs.balance([_bal("a", 0.5, None, warm=0.6), _bal("b", 0.5, None)])
    assert unsized["rooms"][0]["state"] == "over" and unsized["rooms"][0]["demand"] is None


async def test_the_report_carries_the_heat_distribution(hass, make_manager):
    import time

    trv_state(hass, "heat", target=21, cur=21.0)
    manager = await make_manager({"devices": {TRV: {"room_area": 20, "room_height": 2.4}}})
    manager._entity_area[TRV] = "bad"
    now = int(time.time())
    base = now - 6 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 21.0, 21.0, 30] for i in range(72)]}
    manager._data["history"] = [[base + i * 300, 21.0, 1, 5.0] for i in range(72)]
    room = manager.room_report(1)["rooms"][0]
    assert manager._balance_input(room)["volume"] == pytest.approx(48.0)
    assert manager.room_report(1)["balance"] is None  # one room only


def _night_start(day=1):
    return int(datetime(2026, 12, day, 23, 0, tzinfo=timezone.utc).timestamp())


def test_times_with_the_heating_switched_off_are_not_rated():
    rows = series(40, lambda i: (21.0, 21.0, 20, 0))  # noon, on target
    rows += series(40, lambda i: (17.0, 21.0, 0, 1), start=T0 + 40 * 300)  # the thermostat was off and the room cooled
    assert rs.comfort(rows, [], local)["overall"] == 1.0
    cfg = rs.comfort_settings({"skip_off": False})
    assert rs.comfort(rows, [], local, cfg)["overall"] == 0.5


def test_the_night_can_be_left_out_and_its_hours_and_limits_are_adjustable():
    day = series(40, lambda i: (21.0, 21.0, 20, 0))
    cold_night = series(40, lambda i: (18.0, 21.0, 0, 0), start=_night_start())
    rows = day + cold_night
    assert rs.comfort(rows, [], local)["overall"] == 0.5
    skip = rs.comfort(rows, [], local, rs.comfort_settings({"night_mode": "skip"}))
    assert skip["overall"] == 1.0 and skip["night"] is None
    # a night that starts at 1 o'clock: the first two hours of the cold stretch (23:00-01:00) are then day
    late = rs.comfort(rows, [], local, rs.comfort_settings({"night_from": 1, "night_to": 5}))
    assert late["day"] == 0.625 and late["night"] == 0.0
    # a wider tolerance accepts 18 K against 21 K
    assert rs.comfort(rows, [], local, rs.comfort_settings({"tol": 3.5}))["overall"] == 1.0
    assert rs.comfort(rows, [], local, rs.comfort_settings({"tol": 3.5, "yellow": 70, "red": 40}))["limits"] == [40, 70]


def test_the_heat_up_time_after_a_rise_is_adjustable():
    rows = series(10, lambda i: (19.0, 19.0, 50, 0)) + series(40, lambda i: (19.0, 21.0, 100, 0), start=T0 + 10 * 300)
    assert rs.comfort(rows, [], local)["samples"] == 10 + 40 - 24  # two hours after the rise are not judged
    assert rs.comfort(rows, [], local, rs.comfort_settings({"grace": 0}))["samples"] == 50


def test_comfort_settings_ignore_nonsense_and_a_room_overrides_the_general_setting():
    cfg = rs.comfort_settings({"tol": 2, "night_mode": "skip", "bogus": 1, "yellow": 50, "red": 70}, {"tol": 0.5, "night_mode": "nope", "grace": ""})
    assert cfg["tol"] == 0.5 and cfg["night_mode"] == "skip" and "bogus" not in cfg and cfg["red"] == 50  # red never above yellow
    assert rs.comfort_settings(None)["tol"] == 1.0


def test_the_score_note_follows_the_chosen_limits():
    base = {"comfort": {"overall": 0.7, "warm": 0.0, "limits": [60, 80]}}
    assert rs.score(base)[1] == [["comfort", "mid"]]
    assert rs.score({"comfort": {"overall": 0.7, "warm": 0.0, "limits": [75, 90]}})[1] == [["comfort", "bad"]]
    assert rs.score({"comfort": {"overall": 0.7, "warm": 0.0, "limits": [40, 60]}})[1] == []


async def test_a_room_uses_its_own_comfort_settings_over_the_general_ones(hass, make_manager):
    import time

    trv_state(hass, "heat", target=21, cur=19.0)
    manager = await make_manager({"comfort": {"tol": 1.0}, "comfort_rooms": {"bad": {"tol": 3.0}}})
    manager._entity_area[TRV] = "bad"
    base = int(time.time()) - 6 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 19.0, 21.0, 30, 0] for i in range(72)]}
    manager._data["history"] = [[base + i * 300, 19.0, 1, 5.0] for i in range(72)]
    [room] = manager.room_report(1)["rooms"]
    assert room["comfort"]["overall"] == 1.0 and room["comfort"]["limits"] == [60, 80]  # 2 K cold is fine for this room
    manager.options["comfort_rooms"] = {}
    manager._entity_area[TRV] = "bad"
    [room] = manager.room_report(1)["rooms"]
    assert room["comfort"]["overall"] == 0.0


def test_a_room_with_no_comfort_at_all_and_an_open_valve_is_undersupplied():
    result = rs.balance([_bal("a", 0.5, 40), _bal("cold", 0.5, 40, overall=0.0, valve=80)])
    assert {r["key"]: r["state"] for r in result["rooms"]}["cold"] == "under"  # 0 % is not "unknown"


async def test_a_window_that_is_open_for_a_day_counts_in_the_room_evaluation(hass, make_manager):
    from custom_components.climate_assistant.const import DEV_WINDOW_SENSORS

    trv_state(hass, "heat", target=21, cur=20.5)
    hass.states.async_set("binary_sensor.fenster", "on", {"device_class": "window"})  # already open when Climate Assistant starts
    manager = await make_manager({"devices": {TRV: {DEV_WINDOW_SENSORS: ["binary_sensor.fenster"]}}})
    assert TRV in manager._win_since  # no change is seen, but the open window is picked up at the start
    import time

    manager._entity_area[TRV] = "gast"
    now = int(time.time())
    manager._win_since[TRV] = (now - 24 * 3600, 20.0)  # open for 24 hours
    base = now - 30 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 21.0, 21.0, 0] for i in range(360)]}
    manager._data["history"] = [[base + i * 300, 21.0, 1, 5.0] for i in range(360)]
    [room] = manager.room_report(7)["rooms"]
    assert room["windows"]["count"] == 1 and room["windows"]["longest"] >= 24 * 60 - 1 and room["windows"]["forgotten"] == 1


async def test_a_bedroom_with_long_open_windows_gets_no_note_and_no_points_off(hass, make_manager):
    import time

    from custom_components.climate_assistant.const import DEV_WINDOW_SENSORS

    trv_state(hass, "heat", target=21, cur=20.5)
    hass.states.async_set("binary_sensor.fenster", "on", {"device_class": "window"})
    manager = await make_manager({"devices": {TRV: {DEV_WINDOW_SENSORS: ["binary_sensor.fenster"]}}})
    manager._entity_area[TRV] = "schlaf"
    now = int(time.time())
    manager._win_since[TRV] = (now - 8 * 3600, 20.0)
    base = now - 12 * 3600
    manager._data["device_history"] = {TRV: [[base + i * 300, 21.0, 21.0, 0] for i in range(144)]}
    manager._data["history"] = [[base + i * 300, 21.0, 1, 5.0] for i in range(144)]
    [room] = manager.room_report(7)["rooms"]
    assert room["windows"]["forgotten"] == 1
    manager.options["comfort_rooms"] = {"schlaf": {"long_windows": True}}
    [room] = manager.room_report(7)["rooms"]
    assert room["windows"]["forgotten"] == 0 and room["windows"]["longest"] >= 8 * 60 - 1
    assert "forgotten" not in [n[0] for n in room["notes"]]
