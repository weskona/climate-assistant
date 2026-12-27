"""Rebuild the heating history from the recorder of Home Assistant (once, on request).

Climate Assistant counts gas, hot water and burner behaviour only while it runs. The recorder still holds the readings of the
sensors: the last days as a full state history (replayed here in steps of five minutes with the same rules as live), older
times as hourly long-term statistics (a coarser approximation). Days that were measured live are never overwritten.
"""

from __future__ import annotations

import logging
from bisect import bisect_right
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.util import dt as dt_util

from .const import CONF_HEATING_KWH_PER_M3
from .heating import (
    DHW_WORDS,
    HEAT_WORDS,
    KEEP_DAYS,
    M3_TO_KWH,
    SAMPLE_MINUTES,
    STANDBY_WORDS,
    _empty_day,
    derive_mode,
)

if TYPE_CHECKING:
    from .heating import HeatingAnalyzer

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = ("unknown", "unavailable", "", None)
STATE_DAYS = 14  # how far back the state history is asked for (the recorder keeps what its purge setting allows)
_ROLES = ("outdoor", "flow", "return", "boiler_power", "state", "dhw_temp", "dhw_active")
_ACTIVE = ("on", "true", "1", "ein", "heating", "charging", "active", "running")  # as HeatingAnalyzer._category_now

Series = list[tuple[float, Any]]  # (timestamp, value) sorted by time


class BackfillError(Exception):
    """Why the history cannot be rebuilt (the code is shown to the user)."""


def _at(series: Series, stamps: list[float], ts: float) -> Any:
    """The value that was valid at ts (the last one at or before it), None before the first."""
    i = bisect_right(stamps, ts)
    return series[i - 1][1] if i else None


def _num(value: Any) -> float | None:
    try:
        return None if value in _UNKNOWN else float(value)
    except (TypeError, ValueError):
        return None


def _category(text: str | None, mode: str | None) -> str:
    low = (text or mode or "").lower()
    if any(w in low for w in DHW_WORDS):
        return "dhw"
    if any(w in low for w in HEAT_WORDS):
        return "heat"
    return "other"


def _fill(day: dict[str, Any], category: str, kwh: float, minutes: float, hour: int, dhw_start: bool, *, outdoor, flow, tank, weight: int = 1) -> None:
    """One step (or hour) of the replay in the day's figures, like HeatingAnalyzer.sample does it."""
    if kwh > 0:
        day["kwh"] += kwh
        day[f"kwh_{category}"] += kwh
        if category == "heat":
            day["heat_min"] += minutes
    if outdoor is not None:
        day["t_sum"] += outdoor * weight
        day["t_n"] += weight
    if flow is not None:
        day["flow_sum"] += flow * weight
        day["flow_n"] += weight
    if tank is not None:
        day["dhw_t_sum"] += tank * weight
        day["dhw_t_n"] += weight
    if category == "dhw":
        profile = day.setdefault("dhw_h", {})
        profile[str(hour)] = round(profile.get(str(hour), 0.0) + minutes, 1)
        if dhw_start:
            day["dhw_charges"] += 1


def _round_day(day: dict[str, Any]) -> None:
    for key in ("kwh", "kwh_heat", "kwh_dhw", "kwh_other"):
        day[key] = round(day[key], 3)


def replay_states(series: dict[str, Series], first: float, last: float, *, limits: dict[str, float], kw: bool, gas_factor: float, tz) -> dict[str, dict[str, Any]]:
    """The days between the timestamps first and last (whole local days) from the state histories, in steps of five minutes."""
    stamps = {role: [t for t, _ in rows] for role, rows in series.items()}
    step = SAMPLE_MINUTES * 60
    days: dict[str, dict[str, Any]] = {}
    previous = "other"
    changed = first - step  # when the gas meter last moved
    ts = first
    while ts < last:
        values = {role: _at(rows, stamps[role], ts) for role, rows in series.items()}
        before = {role: _at(rows, stamps[role], ts - 600) for role, rows in series.items() if role == "dhw_temp"}
        gas_now, gas_before = _num(values.get("gas")), _num(_at(series["gas"], stamps["gas"], ts - step)) if "gas" in series else None
        tank, tank_old = _num(values.get("dhw_temp")), _num(before.get("dhw_temp"))
        rise = tank - tank_old if tank is not None and tank_old is not None else None
        power = _num(values.get("boiler_power"))
        if power is not None and kw:
            power *= 1000
        text = None if "state" not in series else str(values.get("state") or "")
        mode = None if text is not None else derive_mode(power, _num(values.get("flow")), _num(values.get("return")), rise, limits)
        category = "dhw" if str(values.get("dhw_active") or "").strip().lower() in _ACTIVE else _category(text, mode)
        kwh = 0.0
        if gas_now is not None and gas_before is not None:
            delta = (gas_now - gas_before) * gas_factor
            span = min((ts - changed) / 60, 360.0)  # a meter that updates every quarter of an hour or hour moves by what it burned since its last update
            if 0 < delta <= 50 * max(SAMPLE_MINUTES, span) / 60:
                kwh = delta
        if gas_now is not None and gas_before is not None and gas_now != gas_before:
            changed = ts
        if kwh > 0 and category == "other" and (mode == "STANDBY" or any(w in (text or "").lower() for w in STANDBY_WORDS)):
            category = "dhw"  # burning while the heating circuit rests: hot water
        local = datetime.fromtimestamp(ts, tz)
        day = days.setdefault(local.date().isoformat(), _empty_day())
        _fill(day, category, kwh, float(SAMPLE_MINUTES), local.hour, category == "dhw" and previous != "dhw", outdoor=_num(values.get("outdoor")), flow=_num(values.get("flow")), tank=tank)
        previous = category
        ts += step
    for day in days.values():
        _round_day(day)
    return days


def replay_hours(hours: list[dict[str, Any]], *, limits: dict[str, float], kw: bool, gas_factor: float, tz) -> dict[str, dict[str, Any]]:
    """Days from hourly statistics: every row has start, gas (kWh/m³ change in the hour) and the means of the other sensors."""
    days: dict[str, dict[str, Any]] = {}
    previous, last_tank, last_start = "other", None, None
    for row in hours:
        power = _num(row.get("boiler_power"))
        if power is not None and kw:
            power *= 1000
        tank = _num(row.get("dhw_temp"))
        contiguous = last_start is not None and row["start"] - last_start <= 3600 + 1  # a gap in the statistics: no rise can be told
        rise = (tank - last_tank) / 6 if tank is not None and last_tank is not None and contiguous else None  # per hour -> per ten minutes
        last_tank, last_start = tank, row["start"]
        mode = derive_mode(power, _num(row.get("flow")), _num(row.get("return")), rise, limits)
        category = _category(None, mode)
        kwh = (_num(row.get("gas")) or 0.0) * gas_factor
        if kwh > 0 and category == "other":
            category = "dhw"
        local = datetime.fromtimestamp(row["start"], tz)
        day = days.setdefault(local.date().isoformat(), _empty_day())
        _fill(day, category, kwh if 0 < kwh <= 50 else 0.0, 60.0, local.hour, category == "dhw" and previous != "dhw", outdoor=_num(row.get("outdoor")), flow=_num(row.get("flow")), tank=tank, weight=12)
        previous = category
    for day in days.values():
        _round_day(day)
    return days


# ----------------------------------------------------------------- recorder access (replaced in the tests)
async def fetch_states(hass, entity_ids: list[str], start: datetime, end: datetime) -> dict[str, Series]:
    from homeassistant.components.recorder import get_instance, history

    out: dict[str, Series] = {}
    for entity_id in entity_ids:
        states = await get_instance(hass).async_add_executor_job(history.state_changes_during_period, hass, start, end, entity_id, True, False, None, True)
        rows = states.get(entity_id, [])
        out[entity_id] = [(s.last_changed.timestamp(), s.state) for s in rows if s.state not in _UNKNOWN]
    return out


async def fetch_hours(hass, entity_ids: dict[str, str], start: datetime, end: datetime) -> list[dict[str, Any]]:
    """Hourly rows over all roles: the mean of every sensor, the change of the gas meter."""
    from homeassistant.components.recorder import get_instance
    from homeassistant.components.recorder.statistics import statistics_during_period

    ids = set(entity_ids.values())
    stats = await get_instance(hass).async_add_executor_job(statistics_during_period, hass, start, end, ids, "hour", None, {"mean", "change"})
    rows: dict[float, dict[str, Any]] = {}
    for role, entity_id in entity_ids.items():
        for item in stats.get(entity_id, []):
            begin = item["start"]
            begin = begin.timestamp() if hasattr(begin, "timestamp") else float(begin)
            rows.setdefault(begin, {"start": begin})[role] = item.get("change") if role == "gas" else item.get("mean")
    return [rows[k] for k in sorted(rows)]


async def async_backfill(analyzer: HeatingAnalyzer) -> dict[str, int]:
    """Fill the days the live measurement does not have. Returns how many days were built exactly / approximately / skipped."""
    cfg = analyzer.config()
    gas_entity = analyzer.gas_entity()
    if cfg["gas_pulse"] or not gas_entity:
        raise BackfillError("no_gas_meter")
    if not (cfg["state"] or cfg["boiler_power"] or cfg["dhw_active"]):
        raise BackfillError("no_mode_source")
    hass, tz = analyzer.hass, dt_util.get_default_time_zone()
    roles = {role: cfg[role] for role in _ROLES if cfg[role]}
    ids = {**roles, "gas": gas_entity}
    gas_state = analyzer._state(gas_entity)
    unit = str(gas_state.attributes.get("unit_of_measurement") or "") if gas_state is not None else ""
    gas_factor = float(analyzer.m.options.get(CONF_HEATING_KWH_PER_M3) or M3_TO_KWH) if unit in ("m³", "m3") else 1.0
    power_state = analyzer._state(cfg["boiler_power"]) if cfg["boiler_power"] else None
    kw = power_state is not None and str(power_state.attributes.get("unit_of_measurement") or "").lower() == "kw"
    limits = analyzer.detect_settings()
    now = dt_util.now()
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    start = today - timedelta(days=STATE_DAYS)
    histories = await fetch_states(hass, list(ids.values()), start, today)
    series = {role: histories.get(entity_id, []) for role, entity_id in ids.items()}
    built: dict[str, dict[str, Any]] = {}
    if series["gas"]:
        first = max(series["gas"][0][0], start.timestamp())
        first_day = datetime.fromtimestamp(first, tz).replace(hour=0, minute=0, second=0, microsecond=0)
        if datetime.fromtimestamp(first, tz) > first_day:
            first_day += timedelta(days=1)  # the first day has to be covered from its start
        if first_day < today:
            replayed = replay_states({k: v for k, v in series.items() if v}, first_day.timestamp(), today.timestamp(), limits=limits, kw=kw, gas_factor=gas_factor, tz=tz)
            for key, day in replayed.items():
                day["calc"] = "exact"
                built[key] = day
        stats_end = min(first_day, today)  # (the history may begin today)
    else:
        stats_end = today
    if not cfg["state"]:  # the classification of older times needs numbers; a state text cannot be averaged
        stats_start = today - timedelta(days=KEEP_DAYS)
        hours = await fetch_hours(hass, ids, stats_start, stats_end)
        for key, day in replay_hours(hours, limits=limits, kw=kw, gas_factor=gas_factor, tz=tz).items():
            if key in built or day["t_n"] < 12 * 20 or day["kwh"] <= 0:
                continue  # a day needs most of its hours
            day["calc"] = "approx"
            built[key] = day
    exact = approx = skipped = 0
    for key, day in sorted(built.items()):
        old = analyzer._days.get(key)
        if old is not None and not old.get("calc") and (old.get("kwh", 0) or old.get("t_n", 0)):
            skipped += 1  # measured live
            continue
        analyzer._days[key] = {**_empty_day(), **day}
        exact += day["calc"] == "exact"
        approx += day["calc"] == "approx"
    for old in sorted(analyzer._days)[:-KEEP_DAYS]:
        analyzer._days.pop(old, None)
    analyzer._save()
    return {"exact": exact, "approx": approx, "skipped": skipped}
