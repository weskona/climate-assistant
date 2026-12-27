"""The central heating analysis (read-only)."""
from __future__ import annotations

import copy
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import pytest

from homeassistant.util import dt as dt_util

from custom_components.climate_assistant.heating import _empty_day

from .conftest import TRV, trv_state

GAS, OUT, FLOW, STATE = "sensor.gas", "sensor.outdoor", "sensor.flow", "sensor.boiler_state"
T0 = datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc)


def at(minutes):
    return T0 + timedelta(minutes=minutes)


class _FixedClock:
    """The analyzer's clock: like Home Assistant's dt module, but "now" is T0 (the tests must not depend on the day they run)."""

    def __getattr__(self, name):
        from homeassistant.util import dt as real

        return getattr(real, name)

    def utcnow(self):
        return T0


@pytest.fixture(autouse=True)
def _fixed_day(monkeypatch):
    from custom_components.climate_assistant import heating as heating_module

    monkeypatch.setattr(heating_module, "dt_util", _FixedClock())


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
        "return": "sensor.casa_circuit_0_return_temperature",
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
    assert "sensor.casa_circuit_0_flow_temperature" in candidates[0]["entities"] and "number.casa_circuit_0_heating_curve" in candidates[0]["entities"]
    with patch.object(hass.config_entries, "async_entries", return_value=[other, boiler]), patch(
        "homeassistant.helpers.entity_registry.async_entries_for_config_entry", lambda _registry, entry_id: entities[entry_id]
    ):
        kept = heating_candidates(hass, keep="e2")  # an integration chosen before stays in the list even if it does not look like a heating
    assert {c["title"] for c in kept} == {"myVAILLANT", "Weather"}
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


# ------------------------------------------------------------------ hot water
async def test_hot_water_storage_circulation_and_special_functions_are_recorded(hass, make_manager):
    gas(hass, 1000.0)
    for entity, state in (("sensor.tank", "47.5"), ("sensor.tank_target", "53"), ("binary_sensor.circulation", "on"), ("sensor.special", "LEGIONELLA_PROTECTION")):
        hass.states.async_set(entity, state)
    hass.states.async_set(STATE, "DHW")
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"heating": {"gas": GAS, "state": STATE, "dhw_temp": "sensor.tank", "dhw_target": "sensor.tank_target",
                                              "dhw_circ": "binary_sensor.circulation", "dhw_special": "sensor.special"}})
    manager.heating.sample(at(0))
    manager.heating.sample(at(5))
    hass.states.async_set(STATE, "HEATING")
    manager.heating.sample(at(10))
    hass.states.async_set(STATE, "DHW")  # a new run of hot water heating
    manager.heating.sample(at(15))
    day = manager.heating.report()["days"][-1]
    assert day["dhw_t"] == 47.5 and day["dhw_target"] == 53 and day["charges"] == 2 and day["circ_h"] >= 0.3
    assert "LEGIONELLA_PROTECTION" in day["special"]
    kpis = manager.heating.report()["kpis"]
    assert kpis["dhw_temp_7"] == 47.5 and kpis["dhw_target"] == 53 and "LEGIONELLA_PROTECTION" in kpis["special_7"]
    hass.states.async_set("sensor.special", "None")  # no special function: nothing to record
    before = dict(day["special"])
    manager.heating.sample(at(20))
    assert manager.heating.report()["days"][-1]["special"].keys() == before.keys()


def test_the_hot_water_entities_of_a_boiler_integration_are_recognised():
    from custom_components.climate_assistant.heating import suggest_heating

    rows = MYVAILLANT + [
        row("sensor.casa_domestic_hot_water_0_tank_temperature", "Speicher Temperatur", "temperature", "°C"),
        row("sensor.casa_domestic_hot_water_0_tank_target_temperature", "Speicher Zieltemperatur", "temperature", "°C"),
        row("binary_sensor.casa_circulating_water", "Circulating Water in Casa Domestic Hot Water 0"),
        row("sensor.casa_current_special_function", "Current Special Function"),
    ]
    found = suggest_heating(rows)
    assert found["dhw_temp"] == "sensor.casa_domestic_hot_water_0_tank_temperature"
    assert found["dhw_target"] == "sensor.casa_domestic_hot_water_0_tank_target_temperature"
    assert found["dhw_circ"] == "binary_sensor.casa_circulating_water" and found["dhw_special"] == "sensor.casa_current_special_function"


async def test_a_long_circulation_is_pointed_out(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.options["heating"]["dhw_circ"] = "binary_sensor.circulation"
    for i in range(7):
        key = (at(0) - timedelta(days=i)).date().isoformat()
        day = manager.heating._days.setdefault(key, _empty_day())
        day.update({"circ_min": 16 * 60, "t_sum": 50, "t_n": 10})
    hint = next(h for h in manager.heating.report()["hints"] if h["kind"] == "circ")
    assert hint["hours"] == 16.0


# ------------------------------------------------------------- recommendations
def heating_days(manager, n, temp=5.0, vmax=40.0, heat=40.0, short=0):
    fill(manager, [(i, temp, heat, 5.0, vmax) for i in range(n)])
    for i in range(n):
        manager.heating._days[(at(0) - timedelta(days=i)).date().isoformat()]["short_min"] = short


async def curve_manager(hass, make_manager, curve=1.35, cutoff=19.0):
    hass.states.async_set("sensor.curve", str(curve))
    hass.states.async_set("sensor.cutoff", str(cutoff))
    manager = await heating_manager(hass, make_manager)
    manager.options["heating"].update({"curve": "sensor.curve", "cutoff": "sensor.cutoff"})
    return manager


async def test_nothing_is_recommended_before_there_is_enough_data(hass, make_manager):
    manager = await curve_manager(hass, make_manager)
    heating_days(manager, 4)
    assert [r["kind"] for r in manager.heating.report()["recommendations"]] == ["collecting"]


async def test_a_lower_heating_curve_is_suggested_when_the_valves_are_far_from_open_and_the_rooms_are_warm(hass, make_manager):
    manager = await curve_manager(hass, make_manager)
    heating_days(manager, 10, vmax=45.0)
    [rec] = [r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down"]
    assert rec["current"] == 1.35 and rec["suggest"] == 1.30 and rec["vmax"] == 45 and rec["confidence"] == "low"
    heating_days(manager, 10, vmax=30.0)  # very closed valves: a bigger step
    assert next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")["suggest"] == 1.25


ROOMS = [TRV, "climate.r2", "climate.r3", "climate.r4"]


async def rooms_manager(hass, make_manager):
    for entity in ROOMS[1:]:
        trv_state(hass, "heat", target=21, entity_id=entity)
    manager = await curve_manager(hass, make_manager)
    manager.options["entities"] = ROOMS
    return manager


def room_days(manager, short_rooms, n=10, short_min=40.0):
    """Every room heated 10 hours a day; the given rooms were short of heat for ``short_min`` minutes a day."""
    for i in range(n):
        day = manager.heating._days[(at(0) - timedelta(days=i)).date().isoformat()]
        day["short_min"] = short_min * len(short_rooms)
        day["rooms"] = {r: {"heated": 600.0, "full": 300.0 if r in short_rooms else 100.0, "short": short_min if r in short_rooms else 0.0,
                            "deficit": 1.5 * short_min if r in short_rooms else 0.0, "t": 2.0 * short_min, "tn": short_min, "flow": 50.0 * short_min, "fn": short_min}
                        for r in ROOMS}


async def test_comfort_comes_first_no_lowering_when_the_whole_house_was_short_of_heat(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    heating_days(manager, 10, vmax=45.0)
    room_days(manager, ROOMS)  # every room: 280 minutes in a week clearly below its target with a wide open valve
    report = manager.heating.report()
    assert report["diagnosis"]["kind"] == "house"
    kinds = [r["kind"] for r in report["recommendations"]]
    assert "curve_down" not in kinds and "curve_up" in kinds and "rooms_tip" not in kinds
    assert next(r for r in report["recommendations"] if r["kind"] == "curve_up")["suggest"] == 1.40


async def test_a_single_cold_room_is_a_radiator_problem_not_a_reason_for_a_higher_curve(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    heating_days(manager, 10, vmax=45.0)
    room_days(manager, ["climate.r3"])
    report = manager.heating.report()
    assert report["diagnosis"] == {"kind": "single", "rooms": ["climate.r3"], "hours": 4.7, "of": 4}
    kinds = [r["kind"] for r in report["recommendations"]]
    assert "rooms_tip" in kinds and "curve_up" not in kinds and "curve_down" not in kinds  # comfort first: no lowering either
    assert report["rooms"][0]["entity_id"] == "climate.r3" and report["rooms"][0]["short_share"] == 6.7


async def test_rooms_without_trouble_give_no_diagnosis(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    heating_days(manager, 10, vmax=45.0)
    room_days(manager, [], short_min=0.0)
    assert manager.heating.report()["diagnosis"]["kind"] == "none"


async def test_every_room_is_measured_with_its_conditions(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    for entity in ROOMS:
        manager._dev(entity)["target"] = 21.0
    trv_state(hass, "heat", target=21, cur=19.0)  # r1: 2 degrees too cold
    for entity in ROOMS[1:]:
        trv_state(hass, "heat", target=21, cur=20.9, entity_id=entity)

    def valve(entity_id):
        return {TRV: 100.0, "climate.r2": 100.0, "climate.r3": 40.0}.get(entity_id)  # r4 reports no valve

    with patch.object(manager, "valve_position", side_effect=valve):
        manager.heating.sample(at(0))
        manager.heating.sample(at(5))
    rooms = {r["entity_id"]: r for r in manager.heating.report()["rooms"]}
    assert set(rooms) == {TRV, "climate.r2", "climate.r3"}  # no valve, no measurement
    assert rooms[TRV]["full_h"] > 0 and rooms[TRV]["short_h"] > 0 and rooms[TRV]["deficit"] == 2.0
    assert rooms[TRV]["t_short"] == 3.0 and rooms[TRV]["flow_short"] == 51.5  # outdoor and flow temperature while it lacked heat
    assert rooms["climate.r2"]["full_h"] > 0 and rooms["climate.r2"]["short_h"] == 0  # a wide open valve, but warm enough
    assert rooms["climate.r3"]["full_h"] == 0


async def test_a_lower_cut_off_is_suggested_for_heating_in_warm_weather(hass, make_manager):
    manager = await curve_manager(hass, make_manager, cutoff=19.0)
    heating_days(manager, 10, vmax=80.0)
    fill(manager, [(0, 16.5, 6.0, 4.0, 10.0), (1, 17.0, 5.0, 4.0, 10.0)])
    rec = next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "cutoff_down")
    assert rec["current"] == 19.0 and rec["suggest"] == 16.0 and rec["days"] == 2


async def test_a_room_short_of_heat_with_a_wide_open_valve_counts_as_missing_comfort(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager._dev(TRV)["target"] = 21.0
    trv_state(hass, "heat", target=21, cur=19.0)
    with patch.object(manager, "valve_position", return_value=100.0):
        manager.heating.sample(at(0))
        manager.heating.sample(at(5))
    assert manager.heating.report()["days"][-1]["short_min"] >= 5
    with patch.object(manager, "valve_position", return_value=40.0):  # not at its limit: the supply is not the problem
        manager.heating.sample(at(10))
    assert manager.heating.report()["days"][-1]["short_min"] < 15


async def test_a_change_of_the_heating_curve_is_remembered_and_its_effect_judged(hass, make_manager):
    manager = await curve_manager(hass, make_manager, curve=1.35)
    manager.heating.sample(at(0))  # remembers 1.35
    hass.states.async_set("sensor.curve", "1.3")
    manager.heating.sample(at(5))
    [change] = manager.heating._changes
    assert (change["param"], change["old"], change["new"]) == ("curve", 1.35, 1.3)
    change["day"] = (at(0) - timedelta(days=10)).date().isoformat()
    manager.heating._days.pop(at(0).date().isoformat(), None)  # today's row of this test holds no real consumption
    fill(manager, [(i, 5.0, 45.0, 5.0, 50.0) for i in range(11, 17)])  # before: 3.0 kWh per degree day
    fill(manager, [(i, 5.0, 40.0, 5.0, 50.0) for i in range(1, 10)])  # after: 2.67
    [effect] = manager.heating.report()["effects"]
    assert effect["before"] == 3.0 and effect["after"] == 2.67 and effect["param"] == "curve"


# --------------------------------------------- applying a recommendation (only on request)
async def apply_manager(hass, make_manager, allowed=True, **limits):
    """Heating curve 1.35 as a number entity and ten heating days with far-from-open valves: 'lower to 1.30' is recommended."""
    writes = []

    async def set_value(call):
        writes.append((call.data["entity_id"], call.data["value"]))
        hass.states.async_set(call.data["entity_id"], str(call.data["value"]), {"min": 0.2, "max": 3.5, "step": 0.05})

    hass.services.async_register("number", "set_value", set_value)
    hass.states.async_set("number.curve", "1.35", {"min": 0.2, "max": 3.5, "step": 0.05})
    hass.states.async_set("number.cutoff", "19", {"min": 10, "max": 30, "step": 0.5})
    manager = await heating_manager(hass, make_manager)
    manager.options["heating"].update({"curve": "number.curve", "cutoff": "number.cutoff"})
    manager.options["heating_apply"] = {"allowed": allowed, **limits} if allowed else {}
    heating_days(manager, 10, vmax=45.0)
    return manager, writes


async def test_a_recommendation_can_be_applied_with_the_button_and_the_user_value_is_kept(hass, make_manager):
    manager, writes = await apply_manager(hass, make_manager)
    rec = next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")
    assert rec["param"] == "curve" and rec["can_apply"] is True
    await manager.heating.async_apply("curve", rec["suggest"])
    assert writes == [("number.curve", 1.3)]
    assert manager.heating._base == {"curve": 1.35} and "heating_apply" in [e["kind"] for e in manager.log]
    info = manager.heating.report()["apply"]
    assert info["base"] == {"curve": 1.35} and info["cooldown"]["curve"] > 23
    # restoring: the values from before come back
    restored = await manager.heating.async_reset()
    assert restored == {"curve": 1.35} and writes[-1] == ("number.curve", 1.35) and manager.heating._base == {}


async def test_nothing_is_written_unless_applying_is_allowed(hass, make_manager):
    from homeassistant.exceptions import HomeAssistantError
    import pytest

    manager, writes = await apply_manager(hass, make_manager, allowed=False)
    assert next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")["can_apply"] is False
    with pytest.raises(HomeAssistantError):
        await manager.heating.async_apply("curve", 1.3)
    assert writes == []


async def test_only_the_current_recommendation_can_be_applied(hass, make_manager):
    from homeassistant.exceptions import HomeAssistantError
    import pytest

    manager, writes = await apply_manager(hass, make_manager)
    for param, value in (("curve", 1.0), ("curve", 1.31), ("cutoff", 16.0), ("min_flow", 28.0), ("nonsense", 1.0)):  # other values, no recommendation, not set up
        with pytest.raises(HomeAssistantError):
            await manager.heating.async_apply(param, value)
    assert writes == []


async def test_the_limits_and_the_day_pause_hold(hass, make_manager):
    from homeassistant.exceptions import HomeAssistantError
    import pytest

    manager, writes = await apply_manager(hass, make_manager, curve_min=1.33)  # the suggested 1.30 is below the user's lowest value
    with pytest.raises(HomeAssistantError, match="outside"):
        await manager.heating.async_apply("curve", 1.3)
    manager.options["heating_apply"]["curve_min"] = 1.0
    await manager.heating.async_apply("curve", 1.3)
    heating_days(manager, 10, vmax=45.0)
    rec = next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")
    assert rec["suggest"] == 1.25 and rec["can_apply"] is False  # applied today: one change a day
    with pytest.raises(HomeAssistantError, match="24 hours"):
        await manager.heating.async_apply("curve", 1.25)
    assert writes == [("number.curve", 1.3)]


async def test_a_sensor_cannot_be_written(hass, make_manager):
    from homeassistant.exceptions import HomeAssistantError
    import pytest

    manager, writes = await apply_manager(hass, make_manager)
    hass.states.async_set("sensor.curve", "1.35")
    manager.options["heating"]["curve"] = "sensor.curve"  # a read-only entity
    assert manager.heating.report()["apply"]["writable"]["curve"] is False
    with pytest.raises(HomeAssistantError):
        await manager.heating.async_apply("curve", 1.3)
    assert writes == []


# ------------------------------------------------ the pulse sensor of the gas meter and "hot water active"
PULSE = "binary_sensor.live_pulse"


def pulse(hass, manager, at_ts=None):
    """One pulse: the sensor goes off, then on."""
    hass.states.async_set(PULSE, "off")
    old = hass.states.get(PULSE)
    hass.states.async_set(PULSE, "on")
    new = hass.states.get(PULSE)
    if at_ts is None:
        manager.heating.on_state(PULSE, new, old)
    else:
        with patch("custom_components.climate_assistant.heating.dt_util.utcnow", return_value=datetime.fromtimestamp(at_ts, timezone.utc)):
            manager.heating.on_state(PULSE, new, old)


async def pulse_manager(hass, make_manager, pulse_kwh=None):
    hass.states.async_set(PULSE, "off")
    hass.states.async_set(OUT, "3")
    hass.states.async_set(STATE, "HEATING")
    trv_state(hass, "heat", target=21)
    opts = {"heating": {"gas_pulse": PULSE, "outdoor": OUT, "state": STATE}}
    if pulse_kwh:  # kWh per pulse, given as 0.01 m3 per pulse times a factor
        opts["heating_pulse_m3"] = 0.01
        opts["heating_kwh_per_m3"] = round(pulse_kwh / 0.01, 3)
    return await make_manager(opts)


async def test_every_pulse_of_the_sensor_is_counted_as_energy_in_our_own_meter(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    assert manager.heating.watched() == [PULSE]
    manager.heating.sample(at(0))
    for _ in range(5):
        pulse(hass, manager)
    assert round(manager.heating._pulse_total, 3) == 0.515  # 5 x 0.103 kWh (0.01 m3 of gas)
    manager.heating.sample(at(5))
    assert manager.heating.report()["days"][-1]["heat"] == 0.5
    # it only counts the way on: off -> on, not on -> off, not an unknown state
    hass.states.async_set(PULSE, "off")
    manager.heating.on_state(PULSE, hass.states.get(PULSE), hass.states.get(PULSE))
    assert round(manager.heating._pulse_total, 3) == 0.515


async def test_the_pulse_energy_can_be_set_and_survives_a_restart(hass, make_manager):
    manager = await pulse_manager(hass, make_manager, pulse_kwh=0.1)
    for _ in range(3):
        pulse(hass, manager)
    assert round(manager.heating._pulse_total, 3) == 0.3
    saved = manager.heating._payload()
    assert saved["pulse_total"] == 0.3
    other = await pulse_manager(hass, make_manager, pulse_kwh=0.1)
    other.heating._pulse_total = saved["pulse_total"]  # what async_load does
    pulse(hass, other)
    assert round(other.heating._pulse_total, 3) == 0.4  # no reset, the count goes on


async def test_burner_runs_and_power_come_from_the_pulses(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    base = at(0).timestamp()
    for i in range(6):  # a pulse every 72 seconds: about 5.1 kW
        pulse(hass, manager, at_ts=base + i * 72)
    with patch("custom_components.climate_assistant.heating.dt_util.utcnow", return_value=at(6)):  # a little after the last pulse
        diag = manager.heating.diagnostics()["gas"]
    assert diag["source"] == "pulse" and diag["interval_s"] == 72.0 and diag["power_kw"] == 5.1 and diag["events_today"] == 6
    with patch("custom_components.climate_assistant.heating.dt_util.utcnow", return_value=at(120)):  # two hours later: the burner has long stopped
        assert manager.heating.power_kw() == 0.0
    manager.heating._close_cycle(at(20))  # no pulse for 10 minutes: the run is over
    assert manager.heating.report()["days"][-1]["cycles"] == 1 and manager.heating.diagnostics()["gas"]["cycles_today"] == 1


async def test_hot_water_active_wins_over_the_words_of_the_boiler_state(hass, make_manager):
    hass.states.async_set("binary_sensor.dhw_active", "off")
    manager = await pulse_manager(hass, make_manager)
    manager.options["heating"]["dhw_active"] = "binary_sensor.dhw_active"
    manager.heating.sample(at(0))
    for _ in range(3):
        pulse(hass, manager)
    manager.heating.sample(at(5))  # the state says HEATING, hot water is not active: heating
    hass.states.async_set("binary_sensor.dhw_active", "on")  # the heating circuit state still says HEATING, but hot water is charged
    for _ in range(4):
        pulse(hass, manager)
    manager.heating.sample(at(10))
    day = manager.heating.report()["days"][-1]
    assert day["heat"] == 0.3 and day["dhw"] == 0.4
    assert manager.heating.diagnostics()["category"] == "dhw"


async def test_the_diagnostics_list_every_chosen_sensor_with_its_value(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    diag = manager.heating.diagnostics()
    roles = {s["role"]: s for s in diag["sensors"]}
    assert set(roles) == {"outdoor", "flow", "state", "gas"} and roles["flow"]["state"] == "51.5" and roles["state"]["available"] is True
    assert diag["gas"]["source"] == "meter" and diag["category"] == "heat" and diag["state_text"] == "HEATING"
    hass.states.async_set(FLOW, "unavailable")
    assert next(s for s in manager.heating.diagnostics()["sensors"] if s["role"] == "flow")["available"] is False


async def test_a_short_hot_water_run_is_attributed_by_its_pulses_not_by_the_sample(hass, make_manager):
    """The boiler heated hot water for 4 minutes between two samples: its pulses still count as hot water."""
    hass.states.async_set(STATE, "DHW")
    manager = await pulse_manager(hass, make_manager)
    hass.states.async_set(STATE, "DHW")
    manager.heating.sample(at(0))
    for _ in range(3):
        pulse(hass, manager)
    hass.states.async_set(STATE, "HEATING")  # back to heating before the next sample
    for _ in range(2):
        pulse(hass, manager)
    manager.heating.sample(at(5))
    day = manager.heating.report()["days"][-1]
    assert (day["dhw"], day["heat"]) == (0.3, 0.2) and day["kwh"] == 0.5  # 3 x 0.103 and 2 x 0.103, not counted twice


def test_the_state_of_the_whole_boiler_is_preferred_over_the_state_of_a_circuit():
    from custom_components.climate_assistant.heating import suggest_heating

    rows = MYVAILLANT + [row("sensor.casa_energy_manager_state", "Casa Demandt Energy Manager State")]
    assert suggest_heating(rows)["state"] == "sensor.casa_energy_manager_state"
    assert suggest_heating(MYVAILLANT)["state"] == "sensor.casa_circuit_0_state"  # without it the circuit state is the best there is


async def test_the_energy_per_pulse_is_cubic_metres_times_the_energy_per_cubic_metre(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    assert manager.heating.pulse_kwh() == 0.103  # 0.01 m3 x 10.3 kWh/m3: the defaults
    manager.options["heating_kwh_per_m3"] = 10.0
    manager.options["heating_pulse_m3"] = 0.005
    assert manager.heating.pulse_kwh() == 0.05
    manager.options["heating_pulse_m3"] = "x"  # nonsense falls back to the defaults
    assert manager.heating.pulse_kwh() == 0.103


async def test_a_day_row_of_an_older_version_does_not_stop_the_pulses_or_the_samples(hass, make_manager):
    """Today's row was written before the newer fields (gas_events, rooms, ...) existed: that must not raise."""
    manager = await pulse_manager(hass, make_manager)
    today = dt_util.as_local(T0).date().isoformat()  # the analyzer's "now" in these tests
    manager.heating._days[today] = {k: v for k, v in _empty_day().items() if k in ("kwh", "kwh_heat", "kwh_dhw", "kwh_other", "heat_min", "idle_min", "t_sum", "t_n", "flow_sum", "flow_n", "vmax_sum", "vmax_n", "cycles", "cycles_heat", "cycle_min", "bins")}
    for _ in range(3):
        pulse(hass, manager)
    manager.heating.sample(T0)
    day = manager.heating._days[today]
    assert day["gas_events"] == 3 and "rooms" in day and "short_min" in day and round(day["kwh_heat"], 3) == 0.309
    assert manager.heating.diagnostics()["gas"]["events_today"] == 3


async def test_old_day_rows_are_completed_when_the_data_is_loaded(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    manager.heating._days = {"2026-11-20": {"kwh": 5.0, "kwh_heat": 5.0, "kwh_dhw": 0.0, "kwh_other": 0.0, "t_sum": 10.0, "t_n": 2, "bins": {}}}
    with patch.object(manager.heating._store, "async_load", return_value={"days": manager.heating._days}):
        await manager.heating.async_load()
    assert "rooms" in manager.heating._days["2026-11-20"] and manager.heating.report()["days"][0]["circ_h"] == 0.0


async def test_a_failing_analysis_does_not_stop_the_rest_of_the_minute(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"heating": {"gas": GAS}})
    called = []

    async def broken(_now):
        raise RuntimeError("boom")

    manager.heating.async_tick = broken
    original = manager._learn_tick
    manager._learn_tick = lambda now: (called.append("learn"), original(now))[1]
    await manager._async_minute(at(0))
    assert called == ["learn"]  # the minute went on after the failure


async def test_the_live_values_are_cheap_and_show_the_power_of_the_pulses(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    base = at(0).timestamp()
    for i in range(4):
        pulse(hass, manager, at_ts=base + i * 63)
    with patch("custom_components.climate_assistant.heating.dt_util.utcnow", return_value=at(4)):
        live = manager.heating.live()
    assert live["power"] == 5.9 and live["outdoor"] == 3.0 and live["state"] == "HEATING"  # 0.103 kWh every 63 seconds
    assert manager.heating.diagnostics()["gas"]["events_today"] == 4


async def test_a_burning_boiler_while_the_heating_circuit_is_in_standby_heats_hot_water(hass, make_manager):
    """Someone chose the state of the heating circuit (HEATING / STANDBY) instead of the boiler's overall state."""
    manager = await pulse_manager(hass, make_manager)
    hass.states.async_set(STATE, "STANDBY")
    assert manager.heating.diagnostics()["category"] == "other"  # resting: not claimed to be hot water without burning
    base = at(0).timestamp()
    manager.heating.sample(at(0))
    for i in range(3):
        pulse(hass, manager, at_ts=base + 60 + i * 60)
    manager.heating.sample(at(5))
    day = manager.heating.report()["days"][-1]
    assert (day["dhw"], day["heat"], day["other"]) == (0.3, 0.0, 0.0) and day["charges"] == 1
    hass.states.async_set(STATE, "HEATING")
    pulse(hass, manager, at_ts=base + 400)
    manager.heating.sample(at(10))
    assert manager.heating.report()["days"][-1]["heat"] == 0.1  # heating again: heating gas
    manager.heating._close_cycle(at(40))
    assert manager.heating.report()["days"][-1]["cycles"] == 1


async def _heating_entities(hass, manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant import binary_sensor, sensor
    from custom_components.climate_assistant.const import DOMAIN

    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    hass.data[DOMAIN] = {"abc": manager}
    added = []
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    await binary_sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    return {e.unique_id: e for e in added}


async def test_heating_sensors_exist_only_with_a_heating_and_the_totals_never_decrease(hass, make_manager):
    plain = await make_manager({})
    assert not [k for k in await _heating_entities(hass, plain) if "_heating_" in k]

    manager = await heating_manager(hass, make_manager)
    entities = await _heating_entities(hass, manager)
    assert {k.removeprefix("abc_heating_") for k in entities if k.startswith("abc_heating_")} == {
        "gas_total", "gas_heating_total", "gas_hot_water_total", "gas_power", "gas_today", "gas_per_degree_day",
        "hot_water_share", "burner_cycles", "burner", "hot_water_heating"}
    manager.heating.sample(at(0))
    gas(hass, 1001.0)
    manager.heating.sample(at(5))
    hass.states.async_set(STATE, "DHW")
    gas(hass, 1002.5)
    manager.heating.sample(at(10))
    total, heat, dhw = (entities[f"abc_heating_{k}"].native_value for k in ("gas_total", "gas_heating_total", "gas_hot_water_total"))
    assert (total, heat, dhw) == (2.5, 1.0, 1.5)
    gas(hass, 3.0)  # the meter fell back to zero: the totals keep what was counted
    manager.heating.sample(at(15))
    assert entities["abc_heating_gas_total"].native_value >= 2.5
    assert entities["abc_heating_gas_total"]._attr_state_class == "total_increasing"
    assert entities["abc_heating_hot_water_heating"].is_on is False  # a state text alone is no proof: no burner run, no pulses
    hass.states.async_set("binary_sensor.dhw", "on")
    manager.options["heating"]["dhw_active"] = "binary_sensor.dhw"
    assert entities["abc_heating_hot_water_heating"].is_on is True
    assert entities["abc_heating_gas_today"].native_value is not None


async def test_the_totals_survive_a_restart_and_burner_follows_the_pulses(hass, make_manager):
    from homeassistant.core import State

    hass.states.async_set("binary_sensor.pulse", "off")
    manager = await make_manager({"heating": {"gas_pulse": "binary_sensor.pulse", "state": STATE, "outdoor": OUT}})
    hass.states.async_set(STATE, "HEATING")
    entities = await _heating_entities(hass, manager)
    assert entities["abc_heating_burner"].is_on is False
    manager.heating.on_pulse(State("binary_sensor.pulse", "on"), State("binary_sensor.pulse", "off"))
    assert entities["abc_heating_burner"].is_on is True
    assert entities["abc_heating_gas_heating_total"].native_value == manager.heating.pulse_kwh()
    payload = manager.heating._payload()
    assert payload["totals"]["kwh"] == manager.heating.pulse_kwh()
    manager.heating._totals = {"kwh": 0.0, "heat": 0.0, "dhw": 0.0, "other": 0.0}
    manager.heating._store.async_load = lambda: _async_value(payload)
    await manager.heating.async_load()
    assert manager.heating.totals()["kwh"] == manager.heating.pulse_kwh()


async def _async_value(value):
    return value


def test_the_diagnosis_never_counts_fewer_rooms_than_it_names():
    from custom_components.climate_assistant.heating import HeatingAnalyzer

    table = [{"entity_id": f"climate.r{i}", "heated_h": 5.0, "full_h": 1.6, "short_h": 1.3, "short_share": 20.0} for i in range(3)]  # all with little heating data
    diagnosis = HeatingAnalyzer._diagnose(table)
    assert diagnosis["kind"] == "single" and diagnosis["of"] == 3


async def test_a_value_changed_by_hand_is_not_overwritten_by_the_reset_and_the_pause_stays(hass, make_manager):
    manager, writes = await apply_manager(hass, make_manager)
    rec = next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")
    await manager.heating.async_apply("curve", rec["suggest"])
    hass.states.async_set("number.curve", "1.4", {"min": 0.2, "max": 3.5, "step": 0.05})  # the user changed it afterwards
    assert await manager.heating.async_reset() == {} and len(writes) == 1
    assert manager.heating._applied["curve"] > 0  # apply, reset, apply must not get around the 24 hours


async def test_a_suggestion_outside_the_limits_is_not_offered_for_applying(hass, make_manager):
    manager, _ = await apply_manager(hass, make_manager, curve_min=1.32)
    rec = next(r for r in manager.heating.report()["recommendations"] if r["kind"] == "curve_down")
    assert rec["limit"] is True and rec["can_apply"] is False


async def test_the_own_total_sensor_is_never_the_gas_source(hass, make_manager):
    from homeassistant.helpers import entity_registry as er
    from custom_components.climate_assistant.const import DOMAIN

    own = er.async_get(hass).async_get_or_create("sensor", DOMAIN, "abc_heating_gas_total", suggested_object_id="ca_gas")
    sources = [{"type": "gas", "stat_energy_from": own.entity_id}, {"type": "gas", "stat_energy_from": GAS}]

    async def fake_manager(_hass):
        return _FakeEnergy(sources)

    with patch("homeassistant.components.energy.data.async_get_manager", fake_manager):
        manager = await heating_manager(hass, make_manager)
        await manager.heating.async_refresh_energy()
        assert manager.heating.energy_gas == GAS


async def test_meter_gas_belongs_to_what_the_boiler_did_when_the_meter_moved(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    manager.heating.on_gas_state(hass.states.get(GAS))  # the meter is known
    gas(hass, 1001.0)
    manager.heating.on_gas_state(hass.states.get(GAS))  # burning for heating ...
    hass.states.async_set(STATE, "STANDBY")  # ... and at the next sample the boiler already rests
    manager.heating.sample(at(5))
    day = manager.heating.report()["days"][-1]
    assert (day["heat"], day["dhw"]) == (1.0, 0.0)


async def test_the_pending_save_is_written_when_the_manager_stops(hass, make_manager):
    from homeassistant.helpers.storage import Store

    from custom_components.climate_assistant.const import STORAGE_KEY, STORAGE_VERSION

    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager._data["vacation"] = True
    manager._save()
    await manager.async_stop()
    assert (await Store(hass, STORAGE_VERSION, STORAGE_KEY).async_load())["vacation"] is True


async def test_a_failing_shutter_does_not_stop_the_minute(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    called = []

    async def broken(_now):
        raise RuntimeError("boom")

    manager.covers.async_evaluate = broken
    original = manager._learn_tick
    manager._learn_tick = lambda now: (called.append("learn"), original(now))[1]
    await manager._async_minute(at(0))
    assert called == ["learn"]


async def test_a_burner_run_survives_a_restart(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    base = at(0).timestamp()
    for i in range(3):
        pulse(hass, manager, at_ts=base + i * 60)
    saved = copy.deepcopy(manager.heating._payload())  # the "file": no shared rows with the first manager
    assert saved["cycle"] and saved["cycle"]["start"] == base
    await manager.async_stop()  # the first manager is gone (its minute timer must not close the run, too)
    other = await pulse_manager(hass, make_manager)
    other.heating._store.async_load = lambda: _async_value(saved)
    await other.heating.async_load()
    assert other.heating._cycle == saved["cycle"]
    other.heating._cycle["last"] = at(3).timestamp()  # (the pulses above came with the real clock)
    other.heating._close_cycle(at(30))  # the run is counted when it ends
    assert other.heating._days[dt_util.as_local(at(3)).date().isoformat()]["cycles"] == 1


async def test_the_heating_sensors_are_removed_when_the_heating_is_taken_out(hass, make_manager):
    from homeassistant.helpers import entity_registry as er

    from custom_components.climate_assistant import binary_sensor, sensor
    from custom_components.climate_assistant.const import DOMAIN
    from types import SimpleNamespace

    class Entry(SimpleNamespace):
        def async_on_unload(self, cb):
            self.listeners.append(cb)

    manager = await heating_manager(hass, make_manager)
    entry = Entry(entry_id="abc", listeners=[])
    hass.data[DOMAIN] = {"abc": manager}
    registry = er.async_get(hass)
    from homeassistant.config_entries import ConfigEntry

    real = ConfigEntry(data={}, discovery_keys={}, domain=DOMAIN, minor_version=1, options={}, source="user", title="t", unique_id=None, version=1, entry_id="abc", subentries_data={})
    hass.config_entries._entries[real.entry_id] = real
    for platform, key in ((sensor, "gas_total"), (binary_sensor, "burner")):
        registry.async_get_or_create("sensor" if platform is sensor else "binary_sensor", DOMAIN, f"abc_heating_{key}", config_entry=real)
    added = []
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    await binary_sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    assert len([e for e in er.async_entries_for_config_entry(registry, "abc") if "_heating_" in e.unique_id]) == 2
    manager.options["heating"] = {}
    manager._notify()
    remaining = [e.unique_id for e in er.async_entries_for_config_entry(registry, "abc") if "_heating_" in e.unique_id]
    assert remaining == []


async def test_the_history_remembers_the_outdoor_temperature(hass, make_manager):
    manager = await heating_manager(hass, make_manager, outdoor=3.4)
    manager._sample_history(force=True)
    row = manager.history(1)[-1]
    assert row[3] == 3.4 and len(row) == 4
    hass.states.async_set(OUT, "unavailable")
    manager._data["history"].clear()
    manager._sample_history(force=True)
    assert manager.history(1)[-1][3] is None  # no reading: the curve has a gap


async def test_a_heat_pump_counts_kwh_per_pulse_and_names_its_sensors_energy(hass, make_manager):
    manager = await pulse_manager(hass, make_manager)
    assert manager.heating.heating_type() == "gas" and manager.heating.pulse_kwh() == 0.103
    manager.options["heating_type"] = "heatpump"
    manager.options["heating_kwh_per_pulse"] = 0.001
    assert manager.heating.heating_type() == "heatpump" and manager.heating.pulse_kwh() == 0.001  # an electricity meter: kWh per pulse
    manager.options["heating_type"] = "nonsense"
    assert manager.heating.heating_type() == "gas"
    entities = await _heating_entities(hass, manager)
    assert entities["abc_heating_gas_total"]._attr_translation_key == "gas_total"
    manager.options["heating_type"] = "heatpump"
    entities = await _heating_entities(hass, manager)
    assert entities["abc_heating_gas_total"]._attr_translation_key == "energy_total"  # the same entity, another name


async def test_consumption_over_a_gap_of_missing_samples_still_counts(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 1003.0)
    manager.heating.sample(at(60))  # an hour without samples (restart): the 3 kWh in between count
    assert manager.heating.report()["days"][-1]["kwh"] == 3.0


async def test_today_kwh_is_zero_when_there_is_no_row_for_today(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 1002.0)
    manager.heating.sample(at(5))
    assert manager.heating.report()["kpis"]["today_kwh"] == 2.0
    manager.heating._days = {"2026-11-20": manager.heating._days.pop(next(iter(manager.heating._days)))}  # only an old day is left
    assert manager.heating.report()["kpis"]["today_kwh"] == 0.0


async def test_a_cubic_metre_meter_uses_the_configured_factor(hass, make_manager):
    from custom_components.climate_assistant.const import CONF_HEATING_KWH_PER_M3

    hass.states.async_set(GAS, "100", {"unit_of_measurement": "m³"})
    hass.states.async_set(OUT, "3")
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT}, CONF_HEATING_KWH_PER_M3: 11.0})
    assert manager.heating._gas() == pytest.approx(1100.0)


async def test_pulses_before_home_assistant_has_started_still_count(hass, make_manager):
    hass.states.async_set("binary_sensor.pulse", "off")
    hass.states.async_set(OUT, "3")
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"heating": {"gas_pulse": "binary_sensor.pulse", "outdoor": OUT}})
    manager._started = False
    hass.states.async_set("binary_sensor.pulse", "on")
    await hass.async_block_till_done()
    assert manager.heating._pulse_total > 0


async def test_without_a_state_all_consumption_counts_as_heating_energy(hass, make_manager):
    gas(hass, 1000.0)
    hass.states.async_set(OUT, "3")
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT}})  # no state, no "hot water active"
    manager.heating.sample(at(0))
    gas(hass, 1004.0)
    manager.heating.sample(at(5))
    report = manager.heating.report()
    day = report["days"][-1]
    assert (day["heat"], day["dhw"], day["other"], day["kwh"]) == (4.0, 0.0, 0.0, 4.0)
    assert report["kpis"]["incl_dhw"] is True
    assert manager.heating.splits() is False


async def test_the_heat_load_of_the_house_comes_from_the_energy_per_degree_day(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(offset, 5.0, 60.0, 5.0, 60) for offset in range(1, 11)])  # 10 days at 15 degree days with 60 kWh of heating each
    kpis = manager.heating.report()["kpis"]
    # 60 kWh / 15 Kd = 4 kWh/Kd -> 4000/24 = 166.7 W/K at the efficiency 0.9 -> 150 W/K -> 4800 W at 32 K
    assert kpis["house_w_per_k"] == 150 and kpis["house_design_w"] == 4800 and kpis["house_days"] == 10
    manager.heating._days = {k: v for k, v in list(manager.heating._days.items())[-3:]}  # too little data: no value
    assert manager.heating.report()["kpis"]["house_design_w"] is None


async def test_room_dynamics_heating_rate_cooling_time_window_time_and_valve_mean(hass, make_manager):
    await hass.config.async_set_time_zone("UTC")
    manager = await rooms_manager(hass, make_manager)
    ids = [TRV, "climate.r2"]
    manager.options["entities"] = ids
    for entity in ids:
        manager._dev(entity)["target"] = 21.0
    night = datetime(2026, 12, 1, 23, 0, tzinfo=timezone.utc)
    temps = {TRV: 17.0, "climate.r2": 20.0}
    valves = {TRV: 100.0, "climate.r2": 0.0}

    def valve(entity_id):
        return valves[entity_id]

    with patch.object(manager, "valve_position", side_effect=valve), patch.object(manager.heating, "_number", side_effect=lambda e: 0.0 if e == "sensor.outdoor" else None):
        for i in range(60):  # 5 hours
            now = night + timedelta(minutes=5 * i)
            temps[TRV] = 17.0 + 0.05 * i  # heats up 0.6 K per hour
            temps["climate.r2"] = 20.0 - 0.02 * i  # cools about 0.24 K per hour at 20 K above the outside
            for entity in ids:
                trv_state(hass, "heat", target=21, cur=round(temps[entity], 3), entity_id=entity)
            manager._dev("climate.r2")["paused"] = i >= 50  # the window of r2 opens for the last 50 minutes
            manager.heating.sample(now)
    rooms = {r["entity_id"]: r for r in manager.heating.report()["rooms"]}
    assert rooms[TRV]["rise_rate"] == pytest.approx(0.6, abs=0.05) and rooms[TRV]["valve_avg"] == 100
    assert rooms["climate.r2"]["cool_tau"] == pytest.approx(70, rel=0.2) and rooms["climate.r2"]["valve_avg"] == 0
    assert rooms["climate.r2"]["win_n"] == 1 and rooms["climate.r2"]["win_h"] >= 0.8
    assert rooms[TRV]["cool_tau"] is None and rooms[TRV]["win_h"] == 0


async def test_months_anomalies_and_the_forecast(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    heating_days(manager, 10, vmax=45.0)
    months = manager.heating.report()["months"]
    assert months and months[-1]["month"] == at(0).date().isoformat()[:7] and months[-1]["hdd"] > 0
    # a room that heated up at 1 K/h for two weeks and at 0.4 K/h in the last 3 days, valve open much more
    keys = sorted(manager.heating._days)
    for i, key in enumerate(keys):
        recent = i >= len(keys) - 3
        manager.heating._days[key]["rooms"] = {TRV: {"heated": 600.0, "vsum": 600.0 * (80 if recent else 40), "vn": 600.0, "rise_k": 0.4 * 3 if recent else 1.0 * 3, "rise_min": 180.0}}
    out = manager.heating._anomalies()
    assert {a["kind"] for a in out if a["entity_id"] == TRV} == {"slower", "valve"}
    # no weather entity, no forecast
    assert await manager.heating.async_forecast() is None


async def test_the_valve_with_a_shutter_down_for_the_sun_is_measured_separately(hass, make_manager):
    manager = await rooms_manager(hass, make_manager)
    manager._dev(TRV)["target"] = 21.0
    trv_state(hass, "heat", target=21, cur=20.0)
    shaded = {"on": True}
    with patch.object(manager, "valve_position", return_value=20.0), patch.object(manager.heating, "_shaded", side_effect=lambda e: shaded["on"]):
        for i in range(30):
            manager.heating.sample(at(5 * i))
        shaded["on"] = False
        for i in range(30, 150):
            manager.heating.sample(at(5 * i))
    room = next(r for r in manager.heating.report()["rooms"] if r["entity_id"] == TRV)
    assert room["valve_sun"] == 20 and room["valve_nosun"] == 20


async def test_a_marker_compares_the_consumption_before_and_after(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(i, 5.0, 45.0 if i > 14 else 36.0, 5.0, 50.0) for i in range(30)])  # 15 degree days a day: 3.0 before, 2.4 after
    day = (at(0) - timedelta(days=15)).date().isoformat()
    manager.heating.add_marker("Heizkörper getauscht", day)
    marker = manager.heating.report()["markers"][0]
    assert marker["text"] == "Heizkörper getauscht" and marker["before"] == 3.0 and marker["after"] == 2.4
    assert manager.heating.delete_marker(marker["id"]) and manager.heating.report()["markers"] == []


async def test_the_balance_point_hot_water_profile_and_outlier_alert(hass, make_manager):
    await hass.config.async_set_time_zone("UTC")
    manager = await heating_manager(hass, make_manager)
    rows = []
    for i in range(40):  # the house heats below 14 degrees: 3 kWh per degree below that
        t = -4.0 + i * 0.7
        rows.append((i, t, 3.0 * max(0.0, 14.0 - t), 5.0, 50.0))
    fill(manager, rows)
    assert manager.heating.report()["balance_t"] == pytest.approx(14.0, abs=1.0)
    today = at(0).date().isoformat()
    manager.heating._days[today]["dhw_h"] = {"7": 30.0, "19": 45.0}
    profile = manager.heating.report()["dhw_profile"]
    assert profile[7] >= 30 and profile[19] >= 45 and profile[3] == 0
    # yesterday far above what the weather needs: one message, not a second one
    fill(manager, [(1, 2.0, 150.0, 5.0, 50.0)])
    manager.options["notify_service"] = "persistent_notification"
    calls = []

    async def create(call):
        calls.append(call)

    hass.services.async_register("persistent_notification", "create", create)
    morning = datetime(at(0).year, at(0).month, at(0).day, 8, 0, tzinfo=timezone.utc)
    await manager.heating._async_check_outlier(morning)
    await manager.heating._async_check_outlier(morning)
    assert len(calls) == 1 and "kWh" in calls[0].data["message"]


async def test_backtest_year_degree_days_tasks_export_import_and_reset(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(i + 1, 4.0, 48.0, 5.0, 50.0) for i in range(60)])  # 16 degree days, 3.0 kWh per degree day
    report = manager.heating.report()
    assert report["backtest"] and report["backtest"]["mean_error"] == 0 and len(report["backtest"]["weeks"]) >= 3
    assert report["hdd_year"] is None  # less than 330 days
    fill(manager, [(i + 1, 4.0, 48.0, 5.0, 50.0) for i in range(340)])
    assert manager.heating.report()["hdd_year"] == 16 * 365
    # to-dos: done stays, later comes back after a week, clear removes
    manager.heating.set_task("rec:curve_down", "done")
    manager.heating.set_task("bal:low", "later")
    assert set(manager.heating.report()["tasks"]) == {"rec:curve_down", "bal:low"}
    manager.heating._tasks["bal:low"]["until"] = 1.0
    assert set(manager.heating.report()["tasks"]) == {"rec:curve_down"}
    manager.heating.set_task("rec:curve_down", "clear")
    assert manager.heating.report()["tasks"] == {}
    # export and import
    data = manager.heating.export_data()
    manager.heating._days = {}
    assert manager.heating.import_data(data) == len(data["days"]) and manager.heating._days
    with pytest.raises(ValueError):
        manager.heating.import_data({"days": {"yesterday": {}}})
    with pytest.raises(ValueError):
        manager.heating.import_data({"days": {}})
    # reset the room data of one room, then of all
    for day in manager.heating._days.values():
        day["rooms"] = {TRV: {"heated": 10.0}, "climate.r2": {"heated": 10.0}}
    n = len(manager.heating._days)
    assert manager.heating.reset_room_data(TRV) == n and all(set(d["rooms"]) == {"climate.r2"} for d in manager.heating._days.values())
    manager.heating.reset_room_data()
    assert all(d["rooms"] == {} for d in manager.heating._days.values())


def test_the_websocket_commands_do_not_reuse_the_message_id():
    """``id`` is the message number of the protocol: a command that wants it as its own field never validates."""
    from custom_components.climate_assistant import websocket_api as api

    for func, extra in ((api.ws_set_task, {"task_id": "rec:curve_down", "state": "done"}), (api.ws_delete_marker, {"marker_id": "m1"}), (api.ws_add_marker, {"text": "x", "day": "2026-12-01"})):
        schema = func._ws_schema
        msg = {"id": 7, "type": schema.schema["type"], **extra}
        assert schema(msg)["id"] == 7


async def test_a_forecast_in_utc_is_matched_to_the_local_day(hass, make_manager):
    from datetime import timedelta as td

    await hass.config.async_set_time_zone("Europe/Berlin")
    gas(hass, 1000.0)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}, "weather_entity": "weather.home"})

    async def get_forecasts(call):
        tomorrow_local = (dt_util.as_local(T0) + td(days=1)).date()  # the analyzer's clock stands at T0
        start_utc = dt_util.as_utc(datetime(tomorrow_local.year, tomorrow_local.month, tomorrow_local.day, tzinfo=dt_util.get_default_time_zone()))
        return {"weather.home": {"forecast": [{"datetime": (start_utc - td(days=1)).isoformat(), "temperature": 9.0, "templow": 5.0}, {"datetime": start_utc.isoformat(), "temperature": 2.0, "templow": -2.0}]}}

    from homeassistant.core import SupportsResponse

    hass.services.async_register("weather", "get_forecasts", get_forecasts, supports_response=SupportsResponse.ONLY)
    result = await manager.heating.async_forecast()
    assert result and result["avg"] == 0.0 and result["high"] == 2.0  # the entry that starts at the local midnight of tomorrow, not today's


async def test_import_refuses_wrong_types_and_keeps_the_old_data(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    fill(manager, [(1, 4.0, 48.0, 5.0, 50.0)])
    before = dict(manager.heating._days)
    for bad in ({"days": {"2026-11-01": {"rooms": []}}}, {"days": {"2026-11-01": {"t_n": "x"}}},
                {"days": {"2026-11-01": {"bins": {"x": {}}}}}, {"days": {"2026-11-01": {"bins": {"5": {"n": 1}}}}},
                {"days": {"2026-11-01": {"rooms": {"climate.a": {"heated": "x"}}}}}, {"days": {"2026-11-01": {"special": {"a": "b"}}}}):
        with pytest.raises(ValueError):
            manager.heating.import_data(bad)
    assert manager.heating._days == before
    good_bins = {"5": {"n": 2, "vm": 0.5, "vn": 2, "fl": 40.0, "fn": 2}}
    manager.heating.import_data({"days": {"2026-11-02": {"bins": good_bins, "rooms": {"climate.a": {"heated": 5.0}}, "special": {"party": 10.0}}}})  # (an older export has fewer room fields)
    manager.heating.import_data({"days": {"2026-11-01": {"kwh": 3.0}}, "tasks": {"a": "done", "b": {"state": "done"}}, "markers": [{"id": 1, "day": "x", "text": "y"}]})
    assert manager.heating._tasks == {"b": {"state": "done"}} and manager.heating._markers == []


async def test_the_outlier_check_runs_once_a_day_from_eight_on(hass, make_manager):
    await hass.config.async_set_time_zone("UTC")
    manager = await heating_manager(hass, make_manager)
    calls = []

    async def check(local):
        calls.append(local)

    manager.heating._async_check_outlier = check
    day = datetime(2026, 12, 1, 7, 59, tzinfo=timezone.utc)
    await manager.heating.async_tick(day)
    await manager.heating.async_tick(day.replace(hour=8, minute=17))  # not exactly 8:00: still done
    await manager.heating.async_tick(day.replace(hour=9, minute=0))
    assert len(calls) == 1


def test_the_price_can_come_from_an_entity():
    from custom_components.climate_assistant import websocket_api as api

    schema = api.ws_set_config._ws_schema
    base = {"id": 3, "type": "climate_assistant/set_config", "entities": [], "profiles": {}}
    for entity in ("sensor.tibber_price", "input_number.gas_price", "number.p", "", None):
        assert schema({**base, "energy_price_entity": entity})["energy_price_entity"] == entity
    with pytest.raises(Exception):
        schema({**base, "energy_price_entity": "light.kitchen"})


def test_observed_sensors_are_accepted_by_the_config_schema():
    from custom_components.climate_assistant import websocket_api as api

    schema = api.ws_set_config._ws_schema
    base = {"id": 3, "type": "climate_assistant/set_config", "entities": [], "profiles": {}}
    assert schema({**base, "observed_sensors": ["sensor.waschkeller_temperatur"]})["observed_sensors"] == ["sensor.waschkeller_temperatur"]
    with pytest.raises(Exception):
        schema({**base, "observed_sensors": ["not an entity"]})


async def test_an_observed_room_gets_its_temperature_share(hass, make_manager):
    gas(hass, 1000.0)
    hass.states.async_set(OUT, "3.0")
    hass.states.async_set(FLOW, "40")
    hass.states.async_set(STATE, "HEATING")
    hass.states.async_set("sensor.keller", "11.5")
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}, "observed_sensors": ["sensor.keller"]})
    manager.heating.sample(at(0))
    manager.heating.sample(at(5))
    rows = manager.heating.observed()
    assert len(rows) == 1 and rows[0]["entity_id"] == "sensor.keller"
    assert rows[0]["days"][0]["t"] == 11.5 and rows[0]["share"] == 0.5 and rows[0]["n"] == 1
    hass.states.async_set(OUT, "18.0")  # house and outdoor 2 K apart: no clear difference, the day does not count
    manager.heating._days.clear()
    manager.heating.sample(at(0))
    assert manager.heating.observed()[0]["share"] is None
    assert manager.heating.report()["observed"][0]["entity_id"] == "sensor.keller"


def test_the_optional_room_heat_load_fields_are_accepted_by_the_device_schema():
    from custom_components.climate_assistant import websocket_api as api

    fields = {"load_watt": 1250, "load_wall_len": 4.5, "load_window_m2": 2.0, "load_wall": "brick36", "load_wall_u": 1.2, "load_glazing": "double_low", "load_ceiling": "attic", "load_floor": "cellar"}
    result = api._DEVICE(fields)
    assert all(result[k] == v for k, v in fields.items())
    for bad in ({"load_wall": "wood"}, {"load_glazing": "none"}, {"load_wall_len": -1}, {"load_wall_u": 0}):
        with pytest.raises(Exception):
            api._DEVICE(bad)
    api._DEVICE({k: "" for k in fields})  # empty values clear a field


def test_room_loads_are_accepted_per_area_and_validated():
    from custom_components.climate_assistant import websocket_api as api

    schema = api.ws_set_config._ws_schema
    base = {"id": 3, "type": "climate_assistant/set_config", "entities": [], "profiles": {}}
    loads = {"wohnzimmer": {"include": True, "room_area": 24, "load_wall_len": 5.5, "load_wall": "brick36"}, "garage": {"include": False}, "climate.bad": {"load_watt": 900}}
    assert schema({**base, "room_loads": loads})["room_loads"]["garage"] == {"include": False}
    for bad in ({"x": {"load_wall": "wood"}}, {"x": {"unknown": 1}}, {"bad key!": {"include": True}}):
        with pytest.raises(Exception):
            schema({**base, "room_loads": bad})


async def test_the_return_temperature_is_part_of_the_live_values(hass, make_manager):
    hass.states.async_set(FLOW, "45")
    hass.states.async_set("sensor.return_t", "38.5")
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "return": "sensor.return_t", "state": STATE}})
    live = manager.heating.live()
    assert live["return"] == 38.5 and live["flow"] == 45.0
    assert "return" in manager.heating.config()
    manager2 = await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}})
    assert manager2.heating.live()["return"] is None


POWER, RETURN_T, TANK = "sensor.boiler_power", "sensor.return_t", "sensor.tank_t"


async def _derived_manager(hass, make_manager, power, flow=36.0, back=33.0, tank=50.0, **detect):
    gas(hass, 1000.0)
    hass.states.async_set(OUT, "3")
    hass.states.async_set(FLOW, str(flow))
    hass.states.async_set(RETURN_T, str(back))
    hass.states.async_set(TANK, str(tank))
    hass.states.async_set(POWER, str(power), {"unit_of_measurement": "W"})
    trv_state(hass, "heat", target=21, cur=20.0)
    opts = {"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "return": RETURN_T, "dhw_temp": TANK, "boiler_power": POWER}}
    if detect:
        opts["heating_detect"] = detect
    return await make_manager(opts)


async def test_without_a_state_entity_the_mode_follows_the_power_the_return_and_the_tank(hass, make_manager):
    manager = await _derived_manager(hass, make_manager, 10)
    heating = manager.heating
    assert heating.derived() and heating._state_text() == "STANDBY" and heating._category_now() == "other"
    hass.states.async_set(POWER, "37", {"unit_of_measurement": "W"})
    assert heating._state_text() == "HEATING" and heating._category_now() == "heat"  # working, return below the flow
    hass.states.async_set(RETURN_T, "48")  # the return is clearly above the flow: the tank is being charged
    assert heating._state_text() == "DHW" and heating._category_now() == "dhw"
    assert heating.live()["derived"] is True and heating.live()["state"] == "DHW"
    hass.states.async_set(RETURN_T, "33")
    heating._dhw_hist = [(1000.0, 47.0), (1300.0, 48.5), (1600.0, 50.5)]  # the tank warms by 3.5 K in 10 minutes
    assert heating._dhw_rise() == pytest.approx(4.0) and heating._state_text() == "DHW"  # (2 K in the last 5 minutes, scaled to 10)
    heating._dhw_hist = [(1000.0, 55.0), (1300.0, 54.8), (1600.0, 54.6)]
    assert heating._state_text() == "HEATING"
    hass.states.async_set(POWER, "0.037", {"unit_of_measurement": "kW"})
    assert heating._state_text() == "HEATING"  # kW is converted: 0.037 kW are 37 W
    hass.states.async_set(POWER, "0.01", {"unit_of_measurement": "kW"})
    assert heating._state_text() == "STANDBY"
    hass.states.async_set(POWER, "unavailable")
    assert heating._state_text() is None


async def test_the_thresholds_are_adjustable_and_a_state_entity_wins(hass, make_manager):
    manager = await _derived_manager(hass, make_manager, 25, power_min=20, return_delta=10)
    assert manager.heating._state_text() == "HEATING"  # 25 W are enough with a lower limit
    hass.states.async_set(RETURN_T, "40")
    assert manager.heating._state_text() == "HEATING"  # +4 K is not enough for a limit of 10 K
    assert manager.heating.detect_settings() == {"power_min": 20.0, "return_delta": 10.0, "dhw_rise": 1.5}
    assert manager.heating.splits()
    withstate = await heating_manager(hass, make_manager, boiler="DHW")
    assert not withstate.heating.derived() and withstate.heating._state_text() == "DHW"


async def test_the_tank_history_keeps_a_quarter_of_an_hour(hass, make_manager):
    from datetime import datetime, timezone

    manager = await _derived_manager(hass, make_manager, 40)
    heating = manager.heating
    heating._dhw_hist = []
    start = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)
    for minute in range(0, 30):
        hass.states.async_set(TANK, str(50 + minute * 0.2))
        heating._note_dhw(start + timedelta(minutes=minute))
    assert len(heating._dhw_hist) <= 16 and heating._dhw_hist[-1][1] == pytest.approx(55.8)
    assert heating._dhw_rise() == pytest.approx(2.0, abs=0.3)  # 0.2 K per minute
    heating._note_dhw(start + timedelta(minutes=29, seconds=10))
    assert len(heating._dhw_hist) <= 16  # a second reading within 50 seconds is skipped


async def test_a_meter_that_updates_only_every_hour_keeps_its_consumption(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    for minute in range(5, 60, 5):
        manager.heating.sample(at(minute))  # the meter shows no change for an hour
    gas(hass, 1006.0)  # 6 kWh in one update: more than a five-minute sample may hold, normal for an hour
    manager.heating.sample(at(60))
    assert manager.heating.report()["days"][-1]["kwh"] == pytest.approx(6.0)
    gas(hass, 1060.0)  # a jump of 54 kWh within five minutes is still no consumption
    manager.heating.sample(at(65))
    assert manager.heating.report()["days"][-1]["kwh"] == pytest.approx(6.0)


async def test_a_value_whose_entity_is_unavailable_during_the_reset_keeps_its_original(hass, make_manager, monkeypatch):
    manager = await heating_manager(hass, make_manager)
    manager.heating._base = {"curve": 1.35}
    monkeypatch.setattr(manager.heating, "_writable", lambda param: False)
    assert await manager.heating.async_reset() == {} and manager.heating._base == {"curve": 1.35}  # it can still be put back later
