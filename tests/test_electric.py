"""Electric heating that is only measured (a power sensor, for example a Shelly): recorded per room and day."""
from __future__ import annotations

import pytest

from custom_components.climate_assistant import websocket_api as api

from .conftest import trv_state
from .test_websocket import _save, panel  # noqa: F401  (the fixture that makes the manager the config entry)
from .test_heating import GAS, FLOW, OUT, STATE, at, gas, _fixed_day  # noqa: F401  (the fixture keeps the analyzer clock fixed)

POWER = "sensor.bad_floor_power"


async def _manager(hass, make_manager, extra=None):
    gas(hass, 1000.0)
    hass.states.async_set(OUT, "3.0")
    hass.states.async_set(FLOW, "40")
    hass.states.async_set(STATE, "HEATING")
    trv_state(hass, "heat", target=21, cur=20.0)
    return await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}, "room_loads": {"bad": {"power_sensor": POWER}}, **(extra or {})})


async def test_the_energy_and_the_peak_are_recorded_per_room(hass, make_manager):
    hass.states.async_set(POWER, "600", {"unit_of_measurement": "W", "device_class": "power"})
    manager = await _manager(hass, make_manager)
    manager.heating.sample(at(0))
    hass.states.async_set(POWER, "1200", {"unit_of_measurement": "W"})
    manager.heating.sample(at(5))
    row = manager.heating.electric()[0]
    assert row["key"] == "bad" and row["entity_id"] == POWER
    assert row["peak_w"] == 1200
    assert 0 < row["kwh"] < 0.5 and row["kwh"] == row["kwh_7"]  # a few minutes of 600 to 1200 W
    assert manager.heating.report()["electric"][0]["key"] == "bad"


async def test_a_sensor_in_kilowatt_is_converted_and_unusable_values_are_skipped(hass, make_manager):
    hass.states.async_set(POWER, "1.5", {"unit_of_measurement": "kW"})
    manager = await _manager(hass, make_manager)
    manager.heating.sample(at(0))
    assert manager.heating.electric()[0]["peak_w"] == 1500
    for bad in ("unavailable", "-5", "abc"):
        hass.states.async_set(POWER, bad)
        manager.heating._days.clear()
        manager.heating.sample(at(1))
        assert manager.heating.electric()[0]["peak_w"] == 0, bad


async def test_rooms_without_a_power_sensor_are_not_listed(hass, make_manager):
    manager = await _manager(hass, make_manager, {"room_loads": {"bad": {"include": True}}})
    manager.heating.sample(at(0))
    assert manager.heating.electric() == []


def test_the_power_sensor_and_the_electricity_price_are_accepted_by_the_schema():
    schema = api.ws_set_config._ws_schema
    base = {"id": 3, "type": "climate_assistant/set_config", "entities": [], "profiles": {}}
    ok = schema({**base, "room_loads": {"bad": {"power_sensor": POWER}}, "electricity_price": 0.31, "electricity_price_entity": "sensor.strompreis"})
    assert ok["room_loads"]["bad"]["power_sensor"] == POWER and ok["electricity_price"] == 0.31
    for bad in ({"room_loads": {"bad": {"power_sensor": "light.x"}}}, {"electricity_price": 0}, {"electricity_price_entity": "light.x"}):
        with pytest.raises(Exception):
            schema({**base, **bad})


async def test_the_settings_round_trip_with_the_new_options(hass, panel):
    opts = await _save(hass, room_loads={"bad": {"power_sensor": POWER}}, electricity_price=0.3, electricity_price_entity="sensor.strompreis")
    assert opts["room_loads"]["bad"]["power_sensor"] == POWER and opts["electricity_price"] == 0.3 and opts["electricity_price_entity"] == "sensor.strompreis"
    opts = await _save(hass, room_loads={}, electricity_price="", electricity_price_entity="")
    assert "electricity_price" not in opts and "electricity_price_entity" not in opts and "room_loads" not in opts


async def test_days_with_and_without_the_electric_heating_are_compared_by_the_valve_opening(hass, make_manager):
    from .conftest import TRV

    hass.states.async_set(POWER, "0", {"unit_of_measurement": "W"})
    manager = await _manager(hass, make_manager, {"room_loads": {TRV: {"power_sensor": POWER}}})  # a thermostat without an area is a room of its own
    heating = manager.heating
    for i in range(8):
        day = f"2026-11-{i + 1:02d}"
        on = i % 2 == 0
        heating._days[day] = {**__import__("custom_components.climate_assistant.heating", fromlist=["_empty_day"])._empty_day(), "t_sum": 40.0, "t_n": 10,
            "el": {TRV: {"wh": 1500.0 if on else 0.0, "peak": 900.0 if on else 0.0}},
            "rooms": {TRV: {"vsum": (20.0 if on else 60.0) * 600, "vn": 600.0}}}
    row = heating.electric(28)[0]
    cmp = row["compare"]
    assert cmp["trvs"] == [TRV]
    assert cmp["on"]["n"] == 4 and cmp["off"]["n"] == 4
    assert cmp["on"]["valve"] == 20.0 and cmp["off"]["valve"] == 60.0 and cmp["on"]["kwh"] == 1.5 and cmp["off"]["kwh"] == 0.0
    assert cmp["on"]["out"] == 4.0
    assert len(cmp["days"]) == 8


async def test_days_without_thermostat_data_are_left_out_of_the_comparison(hass, make_manager):
    from .conftest import TRV
    from custom_components.climate_assistant.heating import _empty_day

    hass.states.async_set(POWER, "0", {"unit_of_measurement": "W"})
    manager = await _manager(hass, make_manager, {"room_loads": {TRV: {"power_sensor": POWER}}})
    manager.heating._days["2026-11-01"] = {**_empty_day(), "el": {TRV: {"wh": 900.0, "peak": 500.0}}, "rooms": {TRV: {"vsum": 10.0, "vn": 30.0}}}  # 30 minutes only
    cmp = manager.heating.electric(28)[0]["compare"]
    assert cmp["days"] == [] and cmp["on"]["n"] == 0 and cmp["off"]["n"] == 0
