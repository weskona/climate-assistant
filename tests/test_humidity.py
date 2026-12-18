"""Humidity sensor of a room: value, area detection, dew point, airing hint and the mould warning."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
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
