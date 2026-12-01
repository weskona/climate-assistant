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


async def test_a_jump_or_reset_of_the_meter_is_not_consumption(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.heating.sample(at(0))
    gas(hass, 5000.0)  # replaced meter / jump
    manager.heating.sample(at(5))
    gas(hass, 10.0)  # reset
    manager.heating.sample(at(10))
    assert manager.heating.report()["days"][-1]["kwh"] == 0.0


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
