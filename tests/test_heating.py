"""The central heating analysis (read-only)."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from custom_components.climate_assistant.heating import _empty_day

from .conftest import TRV, trv_state

GAS, OUT, FLOW, STATE = "sensor.gas", "sensor.outdoor", "sensor.flow", "sensor.boiler_state"
T0 = datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc)


def at(minutes):
    return T0 + timedelta(minutes=minutes)


def gas(hass, kwh):
    hass.states.async_set(GAS, str(kwh), {"unit_of_measurement": "kWh", "device_class": "energy"})


async def heating_manager(hass, make_manager, boiler="HEATING", outdoor=3.0, flow=51.5):
    gas(hass, 1000.0)
    hass.states.async_set(OUT, str(outdoor))
    hass.states.async_set(FLOW, str(flow))
    hass.states.async_set(STATE, boiler)
    trv_state(hass, "heat", target=21, cur=20.0)
    return await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}})


async def test_gas_between_two_samples_is_attributed_to_the_boiler_state(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 1001.0)
    manager.heating.sample(at(5))
    hass.states.async_set(STATE, "DHW")  # hot water
    gas(hass, 1002.5)
    manager.heating.sample(at(10))
    day = manager.heating.report()["days"][-1]
    assert (day["heat"], day["dhw"], day["kwh"]) == (1.0, 1.5, 2.5)
    assert manager.heating.report()["kpis"]["dhw_share_7"] == 60


async def test_a_jump_of_the_meter_is_not_consumption(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 5000.0)  # replaced meter / jump
    manager.heating.sample(at(5))
    assert manager.heating.report()["days"][-1]["kwh"] == 0.0


async def test_a_counter_that_falls_back_to_zero_loses_nothing(hass, make_manager):
    """ESPHome counters start at zero again after an update or a reboot of the sensor."""
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 1000.6)
    manager.heating.sample(at(5))
    gas(hass, 0.3)  # reset, and 0.3 kWh were counted since
    manager.heating.sample(at(10))
    gas(hass, 0.9)
    manager.heating.sample(at(15))
    assert manager.heating.report()["days"][-1]["kwh"] == 1.5  # 0.6 + 0.3 + 0.6
    # the pulses after a reset still make a burner run
    manager.heating._gas_prev = 1000.0
    gas(hass, 0.1)
    manager.heating.on_gas_state(hass.states.get(GAS))
    assert manager.heating._cycle is not None


async def test_burning_for_heating_with_every_valve_shut_counts_as_idle(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    with patch.object(manager, "valve_position", return_value=5.0):
        manager.heating.sample(at(0))
        gas(hass, 1000.2)
        manager.heating.sample(at(5))
    day = manager.heating.report()["days"][-1]
    assert day["idle_min"] == 5 and day["heat_min"] == 5
    with patch.object(manager, "valve_position", return_value=70.0):
        gas(hass, 1000.4)
        manager.heating.sample(at(10))
    assert manager.heating.report()["days"][-1]["idle_min"] == 5  # open valves: not idle


async def test_burner_runs_are_counted_from_the_gas_pulses(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    base = at(0).timestamp()
    pulses = [base, base + 120, base + 240]  # one run of about 4 minutes
    value = 1000.0
    for stamp in pulses:
        value += 0.1
        gas(hass, round(value, 1))
        with patch("custom_components.climate_assistant.heating.dt_util.utcnow", return_value=datetime.fromtimestamp(stamp, timezone.utc)):
            manager.heating.on_gas_state(hass.states.get(GAS))
    manager.heating._close_cycle(at(5))  # only 1 minute since the last pulse: still running
    assert manager.heating._cycle is not None
    manager.heating._close_cycle(at(20))
    assert manager.heating._cycle is None
    day = manager.heating._days[next(iter(manager.heating._days))]
    assert day["cycles"] == 1 and day["cycle_min"] == 3.0  # the first pulse only sets the meter; the run lasted from the second to the third


def fill(manager, rows):
    """rows: (day offset, mean outdoor, heat kWh, dhw kWh, mean max valve)"""
    for offset, temp, heat, dhw, vmax in rows:
        key = (at(0) - timedelta(days=offset)).date().isoformat()
        day = manager.heating._days.setdefault(key, _empty_day())
        day.update({"t_sum": temp * 10, "t_n": 10, "kwh_heat": heat, "kwh_dhw": dhw, "kwh": heat + dhw, "vmax_sum": vmax * 10, "vmax_n": 10})
        b = str(int(temp // 2) * 2)
        day["bins"][b] = {"n": 40, "vm": vmax * 40, "vn": 40, "fl": 45.0 * 40, "fn": 40}


async def test_gas_per_heating_degree_day_and_the_share_of_hot_water(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(i, 5.0, 45.0, 5.0, 50.0) for i in range(7)])  # 15 degree days a day: 3 kWh per degree day
    kpis = manager.heating.report()["kpis"]
    assert kpis["kwh_per_hdd_7"] == 3.0 and kpis["dhw_share_7"] == 10


async def test_hints_point_out_a_flow_temperature_that_is_higher_than_the_rooms_need(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(i, 8.0, 30.0, 5.0, 35.0) for i in range(5)])  # mild weather, valves only a third open
    hints = {h["kind"]: h for h in manager.heating.report()["hints"]}
    assert hints["mild_valves"]["vmax"] == 35 and hints["mild_valves"]["flow"] == 45
    fill(manager, [(i, 8.0, 30.0, 5.0, 85.0) for i in range(5)])  # valves wide open: the curve is not too high
    assert "mild_valves" not in {h["kind"] for h in manager.heating.report()["hints"]}


async def test_heating_in_warm_weather_is_pointed_out(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.options["heating"]["cutoff"] = "sensor.cutoff"
    hass.states.async_set("sensor.cutoff", "19")
    fill(manager, [(0, 16.5, 6.0, 4.0, 10.0), (1, 17.0, 5.0, 4.0, 10.0)])
    hint = next(h for h in manager.heating.report()["hints"] if h["kind"] == "limit")
    assert hint["days"] == 2 and hint["kwh"] == 11 and hint["cutoff"] == 19.0


async def test_nothing_happens_without_configured_entities(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    assert manager.heating.configured() is False
    await manager.heating.async_tick(at(0))
    assert manager.heating.report()["days"] == []


# ------------------------------------------------------ recognising a boiler integration
def row(entity_id, name, device_class=None, unit=None):
    return {"entity_id": entity_id, "name": name, "device_class": device_class, "unit": unit}


MYVAILLANT = [
    row("sensor.casa_circuit_0_flow_temperature", "Casa Circuit 0 Flow Temperature", "temperature", "°C"),
    row("sensor.casa_circuit_1_flow_temperature", "Casa Circuit 1 Flow Temperature", "temperature", "°C"),
    row("sensor.casa_outdoor_temperature", "Casa Outdoor Temperature", "temperature", "°C"),
    row("sensor.casa_circuit_0_state", "Casa Circuit 0 State"),
    row("sensor.casa_circuit_0_cooling_state", "Casa Circuit 0 Cooling State"),
    row("number.casa_circuit_0_heating_curve", "Casa Circuit 0 Heating Curve"),
    row("number.casa_circuit_0_min_flow_temperature_setpoint", "Casa Circuit 0 Min Flow Temperature Setpoint", None, "°C"),
    row("number.casa_circuit_0_heating_threshold_outdoor_temperature", "Casa Circuit 0 Heating Threshold Outdoor Temperature", None, "°C"),
    row("sensor.casa_circuit_0_return_temperature", "Casa Circuit 0 Return Temperature", "temperature", "°C"),
    row("sensor.casa_water_pressure", "Casa Water Pressure", "pressure", "bar"),
]


def test_a_boiler_integration_is_recognised_by_what_its_entities_are_called():
    from custom_components.climate_assistant.heating import suggest_heating

    found = suggest_heating(MYVAILLANT)
    assert found == {
        "outdoor": "sensor.casa_outdoor_temperature",
        "flow": "sensor.casa_circuit_0_flow_temperature",  # circuit 0 before circuit 1, never the return temperature
        "state": "sensor.casa_circuit_0_state",  # not the cooling state
        "curve": "number.casa_circuit_0_heating_curve",
        "cutoff": "number.casa_circuit_0_heating_threshold_outdoor_temperature",
        "min_flow": "number.casa_circuit_0_min_flow_temperature_setpoint",
    }


def test_an_integration_without_heating_entities_gives_nothing():
    from custom_components.climate_assistant.heating import suggest_heating

    assert suggest_heating([row("sensor.living_room_temperature", "Living room temperature", "temperature", "°C"), row("light.lamp", "Lamp")]) == {}


async def test_candidates_list_the_integrations_that_look_like_a_heating(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant.heating import heating_candidates

    boiler = SimpleNamespace(entry_id="e1", title="myVAILLANT", domain="myskunk")
    other = SimpleNamespace(entry_id="e2", title="Weather", domain="met")
    entities = {
        "e1": [SimpleNamespace(entity_id=r["entity_id"], name=None, original_name=r["name"], device_class=None,
                               original_device_class=r["device_class"], unit_of_measurement=r["unit"], disabled_by=None) for r in MYVAILLANT],
        "e2": [SimpleNamespace(entity_id="weather.home", name=None, original_name="Home", device_class=None, original_device_class=None,
                               unit_of_measurement=None, disabled_by=None)],
    }
    with patch.object(hass.config_entries, "async_entries", return_value=[other, boiler]), patch(
        "homeassistant.helpers.entity_registry.async_entries_for_config_entry", lambda _registry, entry_id: entities[entry_id]
    ):
        candidates = heating_candidates(hass)
    assert [c["title"] for c in candidates] == ["myVAILLANT"]  # the weather integration is no heating
    assert candidates[0]["suggest"]["flow"] == "sensor.casa_circuit_0_flow_temperature" and "gas" not in candidates[0]["suggest"]


# ------------------------------------------------ gas meter from the Energy dashboard
class _FakeEnergy:
    def __init__(self, sources):
        self.data = {"energy_sources": sources}


async def test_the_gas_meter_can_come_from_the_energy_dashboard(hass, make_manager):
    sources = [{"type": "grid", "flow_from": []}, {"type": "gas", "stat_energy_from": GAS, "entity_energy_price": None}]

    async def fake_manager(_hass):
        return _FakeEnergy(sources)

    with patch("homeassistant.components.energy.data.async_get_manager", fake_manager):
        gas(hass, 1000.0)
        hass.states.async_set(OUT, "3")
        trv_state(hass, "heat", target=21)
        manager = await make_manager({"heating": {"gas": "__energy__", "outdoor": OUT}})
        await manager.heating.async_refresh_energy()
        assert manager.heating.energy_gas == GAS and manager.heating.gas_entity() == GAS and manager.heating.watched() == [GAS]
        manager.heating.sample(at(0))
        gas(hass, 1000.5)
        manager.heating.sample(at(5))
        assert manager.heating.report()["days"][-1]["kwh"] == 0.5
        # an own choice wins; without any gas meter nothing is read
        manager.options["heating"]["gas"] = "sensor.my_own"
        assert manager.heating.gas_entity() == "sensor.my_own"
        sources.clear()
        manager.options["heating"]["gas"] = "__energy__"
        await manager.heating.async_refresh_energy()
        assert manager.heating.gas_entity() == "" and manager.heating.watched() == []
