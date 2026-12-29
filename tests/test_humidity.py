"""Humidity sensor of a room: value, area detection, dew point, airing hint and the mould warning."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from homeassistant.util import dt as dt_util
from homeassistant.helpers import area_registry as ar, entity_registry as er

from custom_components.climate_assistant.const import DEV_HUM_SENSOR
from custom_components.climate_assistant.manager import ClimateManager

from .conftest import TRV, trv_state

HUM = "sensor.bad_feuchte"
T0 = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)


def hum(hass, value, entity_id=HUM):
    hass.states.async_set(entity_id, str(value), {"device_class": "humidity", "unit_of_measurement": "%"})


async def test_the_manual_sensor_gives_the_humidity_and_the_dew_point(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 60)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    assert manager.humidity(TRV) == 60
    [device] = manager.snapshot()["devices"]
    assert device["humidity"] == 60.0
    assert device["dew_point"] == pytest.approx(12.0, abs=0.3)  # 20 °C at 60 %


async def test_without_a_sensor_there_is_no_humidity(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({})
    assert manager.humidity(TRV) is None
    [device] = manager.snapshot()["devices"]
    assert device["humidity"] is None and device["dew_point"] is None and device["vent_hint"] is False


async def test_unusable_readings_are_ignored(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    for value in ("unavailable", "abc", "150", "-3"):
        hum(hass, value)
        assert manager.humidity(TRV) is None


async def test_the_sensor_of_the_area_is_found_by_itself(hass, make_manager):
    area = ar.async_get(hass).async_create("Bad")
    registry = er.async_get(hass)
    registry.async_get_or_create("climate", "test", "bad_trv", suggested_object_id="bad_trv").entity_id
    entry = registry.async_get_or_create("sensor", "test", "bad_hum", suggested_object_id="bad_feuchte", original_device_class="humidity")
    registry.async_update_entity(entry.entity_id, area_id=area.id)
    trv_entry = registry.async_get(TRV) or registry.async_get_or_create("climate", "test", "trv1", suggested_object_id=TRV.split(".")[1])
    registry.async_update_entity(trv_entry.entity_id, area_id=area.id)
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 55)
    manager = await make_manager({})
    manager._rebuild_areas()
    assert manager.humidity_sensor_ids(TRV) == [HUM]
    assert manager.humidity(TRV) == 55


def test_dew_point_and_absolute_humidity_values():
    assert ClimateManager.dew_point(20.0, 50.0) == pytest.approx(9.3, abs=0.2)
    assert ClimateManager.dew_point(20.0, 0) is None
    assert ClimateManager.absolute_humidity(20.0, 50.0) == pytest.approx(8.6, abs=0.2)
    assert ClimateManager.absolute_humidity(0.0, 80.0) == pytest.approx(3.9, abs=0.2)


async def test_airing_out_is_advised_when_the_air_outside_is_drier(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=21.0)
    hum(hass, 70)
    hass.states.async_set("weather.home", "cloudy", {"humidity": 60, "temperature": 2})
    hass.states.async_set("sensor.aussen", "2")
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}, "weather_entity": "weather.home", "heating": {"outdoor": "sensor.aussen"}})
    assert manager.outdoor_humidity() == 60
    assert manager.snapshot()["devices"][0]["vent_hint"] is True
    hass.states.async_set("weather.home", "cloudy", {"humidity": 100, "temperature": 22})  # muggy outside: airing does not help
    hass.states.async_set("sensor.aussen", "22")
    assert manager.snapshot()["devices"][0]["vent_hint"] is False
    hum(hass, 50)  # dry enough inside
    hass.states.async_set("sensor.aussen", "2")
    hass.states.async_set("weather.home", "cloudy", {"humidity": 60, "temperature": 2})
    assert manager.snapshot()["devices"][0]["vent_hint"] is False


async def test_no_hint_without_outdoor_data(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=21.0)
    hum(hass, 75)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    assert manager.outdoor_humidity() is None
    assert manager.snapshot()["devices"][0]["vent_hint"] is False


async def test_a_humid_room_is_a_mould_problem_after_hours_and_ends_when_dry(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 78)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    await manager.monitor.async_evaluate(T0)
    await manager.monitor.async_evaluate(T0 + timedelta(hours=3))
    assert manager.monitor.active() == []  # not long enough yet
    await manager.monitor.async_evaluate(T0 + timedelta(hours=5))
    [problem] = manager.monitor.active()
    assert problem["kind"] == "mould" and problem["humidity"] == 78
    text = manager.snapshot()["problems"][0]["text"]
    assert "78" in text
    hum(hass, 67)  # still above the clear limit: the warning stays
    await manager.monitor.async_evaluate(T0 + timedelta(hours=6))
    assert [p["kind"] for p in manager.monitor.active()] == ["mould"]
    hum(hass, 60)
    await manager.monitor.async_evaluate(T0 + timedelta(hours=7))
    assert manager.monitor.active() == []


async def test_a_dry_or_unknown_room_is_no_mould_problem(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 50)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    await manager.monitor.async_evaluate(T0)
    await manager.monitor.async_evaluate(T0 + timedelta(hours=9))
    assert manager.monitor.active() == []
    hass.states.async_remove(HUM)
    await manager.monitor.async_evaluate(T0 + timedelta(hours=10))
    assert manager.monitor.active() == []


CO2 = "sensor.bad_co2"


def co2_state(hass, value, unit="ppm", entity_id=CO2):
    hass.states.async_set(entity_id, str(value), {"device_class": "carbon_dioxide", "unit_of_measurement": unit})


async def test_co2_and_voc_values_levels_and_the_airing_hint(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    co2_state(hass, 650)
    hass.states.async_set("sensor.bad_voc", "210", {"device_class": "volatile_organic_compounds", "unit_of_measurement": "µg/m³"})
    manager = await make_manager({"devices": {TRV: {"co2_sensor": CO2}}})
    manager._area_air = {"a": {"voc": ["sensor.bad_voc"]}}
    manager._entity_area[TRV] = "a"
    [device] = manager.snapshot()["devices"]
    assert (device["co2"], device["co2_level"], device["vent_hint"]) == (650, "good", False)
    assert (device["voc"], device["voc_unit"]) == (210, "µg/m³")
    co2_state(hass, 1200)
    assert manager.snapshot()["devices"][0]["co2_level"] == "mid" and manager.snapshot()["devices"][0]["vent_hint"] is False
    co2_state(hass, 1800)
    device = manager.snapshot()["devices"][0]
    assert (device["co2_level"], device["vent_hint"], device["vent_reason"]) == ("bad", True, "co2")
    manager._dev(TRV)["paused"] = True
    with __import__("unittest.mock").mock.patch.object(manager, "window_open", return_value=True):
        assert manager.snapshot()["devices"][0]["vent_hint"] is False  # the window is open already
    for bad in ("unavailable", "x", "20000", "-1"):
        co2_state(hass, bad)
        assert manager.co2(TRV) is None
    assert ClimateManager.co2_level(None) is None


async def test_the_co2_sensor_of_the_area_is_used_without_a_choice(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    co2_state(hass, 900)
    manager = await make_manager({})
    manager._area_air = {"a": {"co2": [CO2]}}
    manager._entity_area[TRV] = "a"
    assert manager.air_sensor_ids(TRV, "co2") == [CO2] and manager.co2(TRV) == 900
    assert manager.air_sensor_ids(TRV, "voc") == []


async def test_stale_air_is_a_problem_after_a_while_and_ends_when_aired(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    co2_state(hass, 1700)
    manager = await make_manager({"devices": {TRV: {"co2_sensor": CO2}}})
    await manager.monitor.async_evaluate(T0)
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=10))
    assert manager.monitor.active() == []
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=25))
    [problem] = manager.monitor.active()
    assert problem["kind"] == "co2" and problem["co2"] == 1700 and "1700" in manager.snapshot()["problems"][0]["text"]
    co2_state(hass, 1300)  # above the clear limit: stays
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=30))
    assert [p["kind"] for p in manager.monitor.active()] == ["co2"]
    co2_state(hass, 700)
    await manager.monitor.async_evaluate(T0 + timedelta(minutes=35))
    assert manager.monitor.active() == []


def seed_air(manager, key, hours, hum=None, co2=None):
    import time

    now = int(time.time())
    rows = []
    for i in range(int(hours * 12)):  # one sample every 5 minutes
        h = hum(i) if callable(hum) else hum
        c = co2(i) if callable(co2) else co2
        rows.append([now - (int(hours * 12) - i) * 300, 20.0, h, c, None])
    manager._data.setdefault("air_history", {})[key] = rows


async def test_the_air_report_rates_rooms_by_how_long_they_were_critical(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 72)
    co2_state(hass, 1500)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM, "co2_sensor": CO2}}})
    seed_air(manager, TRV, 48, hum=lambda i: 75 if i % 2 else 55, co2=lambda i: 1600 if i % 10 == 0 else 700)
    report = manager.air_report(7)
    [room] = report["rooms"]
    assert room["verdict"] == "bad" and {f[0] for f in room["flags"]} == {"mould", "co2_bad"}
    assert room["stats"]["hum_high"] == pytest.approx(0.5, abs=0.02) and room["stats"]["co2_bad"] == pytest.approx(0.1, abs=0.02)
    assert room["now"]["hum"] == 72 and room["now"]["co2"] == 1500 and room["now"]["dew"] is not None
    assert room["name"] and len(room["series"]) <= 100 and room["series"][0][1] in (55, 75)
    assert report["limits"]["co2_bad"] == 1400


async def test_a_good_dry_or_new_room(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 50)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    seed_air(manager, TRV, 24, hum=50)
    assert manager.air_report(7)["rooms"][0]["verdict"] == "good"
    seed_air(manager, TRV, 24, hum=28)
    room = manager.air_report(7)["rooms"][0]
    assert [f[0] for f in room["flags"]] == ["dry"] and room["verdict"] == "mid"
    seed_air(manager, TRV, 24, hum=62, co2=1100)
    assert {f[0] for f in manager.air_report(7)["rooms"][0]["flags"]} == {"humid", "co2_mid"}
    seed_air(manager, TRV, 0.5, hum=50)  # half an hour of data: too little to judge
    room = manager.air_report(7)["rooms"][0]
    assert room["verdict"] is None and room["flags"] == []


async def test_rooms_without_any_air_sensor_are_not_listed_and_sampling_stores_rows(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({})
    assert manager.air_report(7)["rooms"] == []
    manager._sample_air(1000)
    assert manager._data.get("air_history", {}) == {}
    hum(hass, 51)
    manager.options["devices"] = {TRV: {DEV_HUM_SENSOR: HUM}}
    manager._sample_air(2000)
    manager._sample_air(2010)  # the same minute: no second row
    assert [r[2] for r in manager._data["air_history"][TRV]] == [51.0]
    manager.options["entities"] = []
    manager._sample_air(3000)
    assert manager._data["air_history"] == {}  # a device that left the settings is forgotten


async def _boost_manager(hass, make_manager, boost=True, **extra):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 60)
    manager = await make_manager({"humidity_boost": boost, "devices": {TRV: {DEV_HUM_SENSOR: HUM}}, **extra})
    manager._data["devices"].setdefault(TRV, {})["target"] = 21.0
    hass.calls.clear()
    return manager


def _sent(hass):
    return [c[1].get("temperature") for c in hass.calls if c[0] == "set_temperature"]


async def test_humidity_boost_raises_the_setpoint_with_hysteresis(hass, make_manager):
    manager = await _boost_manager(hass, make_manager)
    await manager._async_update_humidity_boost()
    assert not manager.snapshot()["devices"][0]["hum_boost"] and _sent(hass) == []
    hum(hass, 72)
    await manager._async_update_humidity_boost()
    await hass.async_block_till_done()
    assert manager.snapshot()["devices"][0]["hum_boost"] and _sent(hass)[-1] == 22.0
    assert any(e["kind"] == "hum_boost_on" for e in manager._data["log"])
    hum(hass, 67)  # between the two limits: stays on
    await manager._async_update_humidity_boost()
    assert manager.snapshot()["devices"][0]["hum_boost"]
    hum(hass, 60)
    await manager._async_update_humidity_boost()
    await hass.async_block_till_done()
    assert not manager.snapshot()["devices"][0]["hum_boost"] and _sent(hass)[-1] == 21.0
    assert any(e["kind"] == "hum_boost_off" for e in manager._data["log"])


async def test_humidity_boost_is_off_by_default_and_ends_when_switched_off(hass, make_manager):
    manager = await _boost_manager(hass, make_manager, boost=False)
    hum(hass, 80)
    await manager._async_update_humidity_boost()
    assert not manager.snapshot()["devices"][0]["hum_boost"]
    manager.options["humidity_boost"] = True
    await manager._async_update_humidity_boost()
    assert manager.snapshot()["devices"][0]["hum_boost"]
    manager.options["humidity_boost"] = False
    await manager._async_update_humidity_boost()
    await hass.async_block_till_done()
    assert not manager.snapshot()["devices"][0]["hum_boost"] and _sent(hass)[-1] == 21.0


async def test_humidity_boost_skips_paused_off_and_unsensed_devices(hass, make_manager):
    manager = await _boost_manager(hass, make_manager)
    hum(hass, 80)
    manager._data["devices"][TRV]["paused"] = True
    await manager._async_update_humidity_boost()
    assert not manager.snapshot()["devices"][0]["hum_boost"]
    manager._data["devices"][TRV]["paused"] = False
    await manager._async_update_humidity_boost()
    assert manager.snapshot()["devices"][0]["hum_boost"]
    manager._data["devices"][TRV]["paused"] = True  # a window opens: the boost ends
    await manager._async_update_humidity_boost()
    assert not manager.snapshot()["devices"][0]["hum_boost"]


async def test_the_offset_update_does_not_fight_the_humidity_boost(hass, make_manager):
    import time

    hass.states.async_set("sensor.ext", "20.0")
    manager = await _boost_manager(hass, make_manager, devices={TRV: {DEV_HUM_SENSOR: HUM, "temp_sensor": "sensor.ext"}})
    hum(hass, 80)
    await manager._async_update_humidity_boost()
    state = hass.states.get(TRV)
    boosted = manager._setpoint(TRV, 22.0, state)
    sent = []

    async def apply(entity_id):
        sent.append(entity_id)

    manager._async_apply = apply
    manager._last_sent[TRV] = (time.monotonic() - 1000, boosted)  # the boosted value is what the device holds
    await manager._async_update_offset(TRV)
    assert sent == []  # nothing to correct


async def test_the_boost_and_the_air_history_survive_a_restart(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 60)
    rows = [[1000, 20.0, 55.0, None, None]]
    manager = await make_manager(
        {"humidity_boost": True, "devices": {TRV: {DEV_HUM_SENSOR: HUM}}},
        stored={"devices": {TRV: {"mode": "heat", "target": 21.0}}, "applied": {}, "hum_boost": [TRV, "climate.gone"], "air_history": {TRV: rows}},
    )
    assert manager._hum_boost == {TRV}  # (an entity that is no longer managed is dropped)
    assert manager._data["air_history"][TRV][0] == rows[0]  # (the start adds a new sample behind it)


async def test_a_silent_sensor_keeps_the_boost_for_a_while_only(hass, make_manager):
    from custom_components.climate_assistant import manager as mgr

    manager = await _boost_manager(hass, make_manager)
    hum(hass, 80)
    await manager._async_update_humidity_boost()
    hass.states.async_set(HUM, "unavailable")
    await manager._async_update_humidity_boost()
    assert manager.snapshot()["devices"][0]["hum_boost"]  # a short gap
    manager._hum_lost[TRV] -= mgr._HUM_OUTAGE + 1
    await manager._async_update_humidity_boost()
    assert not manager.snapshot()["devices"][0]["hum_boost"]  # a long outage


async def test_what_airing_achieved_is_taken_from_the_window_openings_and_humidity(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 60)
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}})
    base = dt_util.utcnow().timestamp() - 7200
    rows = [[base + i * 300, 20.0, 75.0 if i < 3 else 60.0, None, None] for i in range(20)]
    manager._data["win_log"] = {TRV: [[int(base + 900), int(base + 1500), 20.0, 19.0], [int(base + 3000), int(base + 3030), 20.0, 20.0]]}  # the second one: 30 s only
    result = manager._venting([TRV], rows)
    assert result["count"] == 1 and result["avg_drop"] == 15.0 and result["avg_minutes"] == 10
    assert manager._venting([TRV], []) is None
    manager._data["win_log"] = {}
    assert manager._venting([TRV], rows) is None



async def test_the_room_sensors_report_humidity_co2_mould_and_airing(hass, make_manager):
    from types import SimpleNamespace
    from unittest.mock import patch

    from custom_components.climate_assistant import binary_sensor, sensor
    from custom_components.climate_assistant.const import DEV_CO2_SENSOR, DOMAIN

    trv_state(hass, "heat", target=21, cur=20.0)
    hum(hass, 72)
    hass.states.async_set("sensor.bad_co2", "1500", {"device_class": "carbon_dioxide", "unit_of_measurement": "ppm"})
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM, DEV_CO2_SENSOR: "sensor.bad_co2"}}})
    manager._entity_area[TRV] = "bad"
    assert manager.air_areas("humidity") == ["bad"] and manager.air_areas("co2") == ["bad"]
    entry = SimpleNamespace(entry_id="e1")
    with patch.object(sensor._RoomAirSensor, "_area_name", return_value="Bad"), patch.object(binary_sensor._RoomAirBinary, "_area_name", return_value="Bad"):
        h, c = sensor.RoomHumiditySensor(manager, entry, "bad"), sensor.RoomCo2Sensor(manager, entry, "bad")
        mould, airing = binary_sensor.RoomMouldSensor(manager, entry, "bad"), binary_sensor.RoomAiringSensor(manager, entry, "bad")
    assert h.native_value == 72.0 and h.available and h.extra_state_attributes["dew_point"] is not None
    assert c.native_value == 1500 and c.available
    assert airing.is_on is True  # CO2 above 1400 ppm with the window closed
    assert mould.is_on is False
    await manager.monitor.async_evaluate(T0)
    await manager.monitor.async_evaluate(T0 + timedelta(hours=5))
    assert mould.is_on is True and mould.extra_state_attributes["humidity"] == 72
    hass.states.async_set("sensor.bad_co2", "unavailable")
    hum(hass, "unknown")
    assert h.native_value is None and h.available is False and c.available is False
    assert h.unique_id == "e1_humidity_bad" and mould.unique_id == "e1_room_mould_bad"
    # the platforms add them once per room, also later
    added = []
    hass.data.setdefault(DOMAIN, {})["e1"] = manager
    hum(hass, 60)
    for platform in (sensor, binary_sensor):
        await platform.async_setup_entry(hass, SimpleNamespace(entry_id="e1", async_on_unload=lambda f: None), lambda ents: added.extend(ents))
    names = {type(e).__name__ for e in added}
    assert {"RoomHumiditySensor", "RoomCo2Sensor", "RoomMouldSensor", "RoomAiringSensor"} <= names


async def test_the_numbers_behind_the_airing_advice(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=21.0)
    hum(hass, 70)
    hass.states.async_set("weather.home", "cloudy", {"humidity": 60, "temperature": 2})
    hass.states.async_set("sensor.aussen", "2")
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}, "weather_entity": "weather.home", "heating": {"outdoor": "sensor.aussen"}})
    info = manager.snapshot()["devices"][0]["vent_info"]
    assert info["verdict"] == "yes" and info["abs_in"] == pytest.approx(12.9, abs=0.2) and info["abs_out"] == pytest.approx(3.2, abs=0.2)
    assert info["gain"] == pytest.approx(info["abs_in"] - info["abs_out"], abs=0.11) and info["out_h"] == 60
    hass.states.async_set("weather.home", "cloudy", {"humidity": 100, "temperature": 22})
    hass.states.async_set("sensor.aussen", "22")
    assert manager.snapshot()["devices"][0]["vent_info"]["verdict"] == "outside_wetter"
    hum(hass, 50)
    hass.states.async_set("sensor.aussen", "2")
    hass.states.async_set("weather.home", "cloudy", {"humidity": 60, "temperature": 2})
    assert manager.snapshot()["devices"][0]["vent_info"]["verdict"] == "dry_room"
    hass.states.async_set("weather.home", "cloudy", {"temperature": 2})  # no outdoor humidity: the numbers inside are still shown
    info = manager.snapshot()["devices"][0]["vent_info"]
    assert info["verdict"] == "no_outdoor" and info["abs_in"] is not None and info["abs_out"] is None


async def test_an_own_weather_station_gives_the_outdoor_temperature_and_humidity(hass, make_manager):
    from homeassistant.helpers import device_registry as dr
    from homeassistant.config_entries import ConfigEntry

    entry = ConfigEntry(data={}, discovery_keys={}, domain="test", minor_version=1, options={}, source="user", title="station", unique_id=None, version=1, subentries_data=None)
    hass.config_entries._entries[entry.entry_id] = entry
    device = dr.async_get(hass).async_get_or_create(config_entry_id=entry.entry_id, identifiers={("test", "station")})
    registry = er.async_get(hass)
    for key, value, cls in (("t", "1.5", "temperature"), ("h", "88", "humidity"), ("p", "1012", "pressure")):
        registry.async_get_or_create("sensor", "test", f"st_{key}", suggested_object_id=f"station_{key}", device_id=device.id, config_entry=entry)
        hass.states.async_set(f"sensor.station_{key}", value, {"device_class": cls})
    for key, value, name in (("a_feels", "-3.0", "Gefühlte Temperatur"), ("b_dew", "0.1", "Taupunkt")):  # derived values with the same device class must not count as the air temperature
        registry.async_get_or_create("sensor", "test", f"st_{key}", suggested_object_id=f"station_{key}", device_id=device.id, config_entry=entry, original_name=name)
        hass.states.async_set(f"sensor.station_{key}", value, {"device_class": "temperature", "friendly_name": name})
    trv_state(hass, "heat", target=21, cur=21.0)
    hum(hass, 70)
    hass.states.async_set("weather.home", "cloudy", {"humidity": 10, "temperature": 20})
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}, "weather_entity": "weather.home", "outdoor_station": device.id})
    assert manager.outdoor_humidity() == 88 and manager.outdoor_now() == 1.5  # the station wins over the weather entity
    info = manager.snapshot()["devices"][0]["vent_info"]
    assert info["out_h"] == 88 and info["out_t"] == 1.5
    hass.states.async_set("sensor.station_h", "unavailable", {"device_class": "humidity"})  # a silent station: the weather entity takes over
    assert manager.outdoor_humidity() == 10


async def test_the_humidity_limits_can_be_set_in_the_comfort_settings(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=21.0)
    hum(hass, 66)
    hass.states.async_set("weather.home", "cloudy", {"humidity": 40, "temperature": 5})
    hass.states.async_set("sensor.aussen", "5")
    manager = await make_manager({"devices": {TRV: {DEV_HUM_SENSOR: HUM}}, "weather_entity": "weather.home", "heating": {"outdoor": "sensor.aussen"}})
    manager._entity_area[TRV] = "bad"
    device = manager.snapshot()["devices"][0]
    assert device["hum_limit"] == 70.0 and device["vent_hint"] is True  # by default: too humid from 70 %, airing advised from 60 %
    manager.options["comfort"] = {"hum_high": 65, "vent_rh": 68}
    device = manager.snapshot()["devices"][0]
    assert device["hum_limit"] == 65.0 and device["vent_hint"] is False  # 66 % is below the new airing limit of 68 %
    assert manager.vent_info(TRV, 66.0, 21.0)["verdict"] == "dry_room"
    manager.options["comfort_rooms"] = {"bad": {"vent_rh": 55, "hum_high": 80}}  # the room's own setting wins
    assert manager.hum_limit(TRV) == 80.0 and manager.vent_info(TRV, 66.0, 21.0)["verdict"] == "yes"
    assert manager.air_report(1)["limits"]["hum_high"] == 65.0
