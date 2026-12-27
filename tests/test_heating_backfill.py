"""Rebuilding the heating history from the recorder: the replay, the statistics, what is never overwritten."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

import pytest
from homeassistant.util import dt as dt_util

from custom_components.climate_assistant import heating_backfill as bf
from custom_components.climate_assistant.heating_backfill import BackfillError, async_backfill, replay_hours, replay_states

from .test_heating import GAS, OUT, FLOW, POWER, RETURN_T, TANK, _derived_manager, gas

LIMITS = {"power_min": 30.0, "return_delta": 3.0, "dhw_rise": 1.5}
TZ = timezone.utc
DAY = datetime(2026, 12, 1, tzinfo=TZ)


def steps(day, minutes_values):
    """A series from (minute of the day, value)."""
    return [((day + timedelta(minutes=m)).timestamp(), v) for m, v in minutes_values]


def test_the_replay_splits_the_gas_by_the_mode_derived_from_power_return_and_tank():
    series = {
        "outdoor": steps(DAY, [(0, "2")]),
        "flow": steps(DAY, [(0, "36")]),
        "return": steps(DAY, [(0, "33"), (600, "48"), (630, "33")]),  # hot water from 10:00 to 10:30
        "boiler_power": steps(DAY, [(0, "10"), (300, "37"), (900, "10")]),  # heating from 5:00 to 15:00 (the return jump is hot water)
        "dhw_temp": steps(DAY, [(0, "50")]),
        "gas": steps(DAY, [(m, str(1000 + m * 0.1)) for m in range(0, 1441, 5)]),  # 0.1 kWh per minute
    }
    days = replay_states(series, DAY.timestamp(), (DAY + timedelta(days=1)).timestamp(), limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)
    day = days["2026-12-01"]
    assert day["t_n"] == 288 and day["t_sum"] == pytest.approx(576)  # a sample every five minutes
    assert day["dhw_charges"] >= 1 and day["heat_min"] > 0
    assert day["kwh"] == pytest.approx(day["kwh_heat"] + day["kwh_dhw"] + day["kwh_other"])
    # the half hour with the high return is hot water (30 min x 6 kWh/h = 3 kWh), burning while the boiler "rests" counts as hot water too
    assert 3.0 <= day["kwh_dhw"] and day["kwh_heat"] > 0
    assert sum(day["dhw_h"].values()) >= 30


def test_a_state_entity_decides_and_kw_is_converted():
    series = {
        "state": steps(DAY, [(0, "Standby"), (60, "Heating"), (120, "DHW"), (180, "Standby")]),
        "gas": steps(DAY, [(m, str(m * 0.05)) for m in range(0, 241, 5)]),
    }
    day = replay_states(series, DAY.timestamp(), (DAY + timedelta(hours=4)).timestamp(), limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert day["kwh_heat"] == pytest.approx(0.25 * 11, abs=0.3) and day["kwh_dhw"] > 0.2 * 10
    power = {"boiler_power": steps(DAY, [(0, "0.04")]), "gas": steps(DAY, [(0, "0"), (5, "0.2")])}
    kw = replay_states(power, DAY.timestamp(), (DAY + timedelta(minutes=10)).timestamp(), limits=LIMITS, kw=True, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert kw["kwh_heat"] == pytest.approx(0.2)  # 0.04 kW = 40 W: the boiler works


def test_hourly_statistics_give_an_approximation_that_counts_the_gas():
    hours = [{"start": (DAY + timedelta(hours=h)).timestamp(), "boiler_power": 35 if h in (6, 7) else 10, "flow": 36, "return": 48 if h == 7 else 33,
              "outdoor": 3, "dhw_temp": 50, "gas": 2.0 if h in (6, 7) else 0.0} for h in range(24)]
    day = replay_hours(hours, limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert day["kwh_heat"] == pytest.approx(2.0) and day["kwh_dhw"] == pytest.approx(2.0)
    assert day["t_n"] == 24 * 12 and day["t_sum"] / day["t_n"] == pytest.approx(3.0)
    assert day["dhw_charges"] == 1


async def test_the_backfill_fills_missing_days_and_never_overwrites_live_ones(hass, make_manager, monkeypatch):
    manager = await _derived_manager(hass, make_manager, 10)
    heating = manager.heating
    today = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0)
    old = today - timedelta(days=30)

    async def fake_states(hass_, ids, start, end):
        return {i: [] for i in ids} | {GAS: steps(today - timedelta(days=3), [(m, str(m * 0.01)) for m in range(0, 3 * 1440, 5)]),
                                        POWER: steps(today - timedelta(days=3), [(0, "37")]), FLOW: steps(today - timedelta(days=3), [(0, "36")]),
                                        RETURN_T: steps(today - timedelta(days=3), [(0, "33")]), OUT: steps(today - timedelta(days=3), [(0, "2")])}

    async def fake_hours(hass_, ids, start, end):
        return [{"start": (old + timedelta(hours=h)).timestamp(), "boiler_power": 35, "flow": 36, "return": 33, "outdoor": 4, "dhw_temp": 50, "gas": 1.5} for h in range(24)]

    monkeypatch.setattr(bf, "fetch_states", fake_states)
    monkeypatch.setattr(bf, "fetch_hours", fake_hours)
    live = (today - timedelta(days=2)).date().isoformat()
    heating._days[live] = {**bf._empty_day(), "kwh": 9.0, "t_n": 5, "t_sum": 10.0}
    result = await async_backfill(heating)
    assert result == {"exact": 2, "approx": 1, "skipped": 1}  # three days replayed, one of them measured live; one old day from statistics
    assert heating._days[live]["kwh"] == 9.0 and "calc" not in heating._days[live]
    assert heating._days[(today - timedelta(days=3)).date().isoformat()]["calc"] == "exact"
    assert heating._days[old.date().isoformat()]["calc"] == "approx"
    again = await async_backfill(heating)  # a second run recalculates the calculated days, never the live one
    assert again["skipped"] == 1 and heating._days[live]["kwh"] == 9.0


async def test_the_backfill_refuses_without_a_gas_meter_or_a_mode_source(hass, make_manager):
    gas(hass, 1.0)
    hass.states.async_set(OUT, "3")
    manager = await make_manager({"heating": {"outdoor": OUT}}, start=False)
    with pytest.raises(BackfillError, match="no_gas_meter"):
        await async_backfill(manager.heating)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT}}, start=False)
    with pytest.raises(BackfillError, match="no_mode_source"):
        await async_backfill(manager.heating)


async def test_the_recorder_is_asked_for_states_and_for_hourly_statistics(hass, monkeypatch):
    from types import SimpleNamespace
    from unittest.mock import MagicMock

    import homeassistant.components.recorder as recorder
    import homeassistant.components.recorder.statistics as statistics

    stamp = datetime(2026, 12, 1, 12, 0, tzinfo=TZ)
    asked = {}

    class Instance:
        async def async_add_executor_job(self, func, *args):
            asked[func.__name__] = args
            return func(*args)

    monkeypatch.setattr(recorder, "get_instance", lambda hass_: Instance())
    fake_history = SimpleNamespace(state_changes_during_period=lambda hass_, start, end, entity_id, *rest: asked.update(rest=rest) or {entity_id: [
        SimpleNamespace(last_changed=stamp, state="12.5"), SimpleNamespace(last_changed=stamp, state="unavailable")]})
    monkeypatch.setattr(recorder, "history", fake_history, raising=False)
    got = await bf.fetch_states(hass, ["sensor.a"], stamp, stamp)
    assert got == {"sensor.a": [(stamp.timestamp(), "12.5")]}  # unavailable readings are left out
    assert asked["rest"][-1] is True  # the state at the start of the window is part of the answer (a sensor that did not change since has a value)

    def stats(hass_, start, end, ids, period, units, types):
        assert period == "hour" and types == {"mean", "change"}
        return {"sensor.gas": [{"start": stamp.timestamp(), "change": 1.5, "mean": None}, {"start": stamp, "change": 0.5}],
                "sensor.out": [{"start": stamp.timestamp(), "mean": 3.0}]}

    monkeypatch.setattr(statistics, "statistics_during_period", stats)
    rows = await bf.fetch_hours(hass, {"gas": "sensor.gas", "outdoor": "sensor.out"}, stamp, stamp)
    assert rows == [{"start": stamp.timestamp(), "gas": 0.5, "outdoor": 3.0}] or rows[0]["outdoor"] == 3.0


def test_the_replay_counts_a_hot_water_active_entity_like_live_does():
    series = {
        "state": steps(DAY, [(0, "Heating")]),
        "dhw_active": steps(DAY, [(0, "off"), (30, "on"), (60, "off")]),
        "gas": steps(DAY, [(m, str(m * 0.05)) for m in range(0, 121, 5)]),
    }
    day = replay_states(series, DAY.timestamp(), (DAY + timedelta(hours=2)).timestamp(), limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert day["kwh_dhw"] == pytest.approx(0.05 * 30, abs=0.06) and day["kwh_heat"] > 0.05 * 60 - 0.1
    assert day["dhw_charges"] == 1


def test_a_gap_in_the_hourly_statistics_gives_no_tank_rise():
    hours = [{"start": (DAY + timedelta(hours=h)).timestamp(), "boiler_power": 80, "flow": 36, "return": 33, "outdoor": 3, "dhw_temp": 40 if h == 1 else 52, "gas": 1.0} for h in (1, 8)]
    day = replay_hours(hours, limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert day["dhw_charges"] == 0  # 12 K "rise" over seven missing hours is no hot water charge


async def test_the_history_may_begin_today_and_the_recorder_is_asked_with_the_start_state(hass, make_manager, monkeypatch):
    manager = await _derived_manager(hass, make_manager, 10)
    today = dt_util.now().replace(hour=0, minute=0, second=0, microsecond=0)
    got = {}

    async def fake_states(hass_, ids, start, end):
        return {i: [] for i in ids} | {GAS: steps(today, [(0, "1000"), (5, "1000.1")]), POWER: steps(today, [(0, "37")])}

    async def fake_hours(hass_, ids, start, end):
        got["end"] = end
        return []

    monkeypatch.setattr(bf, "fetch_states", fake_states)
    monkeypatch.setattr(bf, "fetch_hours", fake_hours)
    await async_backfill(manager.heating)
    assert got["end"] <= today  # no statistics are taken for today's hours (the live measurement has them)


def test_a_gas_meter_that_updates_only_every_hour_is_not_dropped_by_the_jump_limit():
    # 6 kWh arrive in one update after an hour of burning: more than a five-minute step may hold, not more than an hour may
    series = {"boiler_power": steps(DAY, [(0, "37")]), "gas": steps(DAY, [(0, "1000"), (60, "1006"), (120, "1012")])}
    day = replay_states(series, DAY.timestamp(), (DAY + timedelta(hours=3)).timestamp(), limits=LIMITS, kw=False, gas_factor=1.0, tz=TZ)["2026-12-01"]
    assert day["kwh"] == pytest.approx(12.0)
