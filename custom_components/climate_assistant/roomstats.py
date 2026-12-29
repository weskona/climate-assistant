"""Evaluation of one room from the recorded series: comfort, heat-up, cooling down, windows, valve, humidity peaks and the night.

Pure functions over plain lists, so they can be tested without Home Assistant. Rows of the device history are
``[timestamp, room temperature, wish, valve]``, rows of the air history ``[timestamp, temperature, humidity, co2, voc]``,
rows of the window log ``[start, end, temperature at the start, temperature at the end]``.
"""

from __future__ import annotations

import bisect
import math
from datetime import datetime, timedelta
from statistics import median
from typing import Any, Callable

STEP = 300  # seconds between two samples
NIGHT_FROM, NIGHT_TO = 22, 6  # local hours: from 22:00 until 06:00 is the night
COMFORT_TOL = 1.0  # K around the wish that count as comfortable
UNDER_TOL = 1.0  # K below the wish that count as "not reached"
UNDER_STEADY = 36  # samples (3 hours) the wish must have been steady before a cold room with a wide open valve counts
MIN_PREHEAT = 3  # observations before the heat-up time is shown
GRACE = 120 * 60  # seconds after a rise of the wish that are not judged (the heat-up)
UNDER_RECOVER = 120 * 60  # seconds after a window was closed in which a cold room with an open valve is no fault of the heating
UNDER_FULL = 72  # wide-open valve samples (6 hours) from which the "not reached" share counts with its full weight


COMFORT_DEFAULTS: dict[str, Any] = {"tol": COMFORT_TOL, "night_mode": "rate", "night_from": NIGHT_FROM, "night_to": NIGHT_TO,
                                    "grace": GRACE // 60, "skip_off": True, "yellow": 80, "red": 60, "long_windows": False,
                                    "hum_high": 70.0, "vent_rh": 60.0}


def comfort_settings(*layers: dict[str, Any] | None) -> dict[str, Any]:
    """The defaults, overridden by each layer in turn (general setting, then the room's own); invalid values are ignored."""
    cfg = dict(COMFORT_DEFAULTS)
    for layer in layers:
        for key, value in (layer or {}).items():
            if key not in cfg or value in (None, ""):
                continue
            if key == "night_mode":
                if value in ("rate", "skip"):
                    cfg[key] = value
            elif key in ("skip_off", "long_windows"):
                cfg[key] = bool(value)
            elif isinstance(value, (int, float)) and not isinstance(value, bool):
                cfg[key] = value
    if cfg["red"] > cfg["yellow"]:
        cfg["red"] = cfg["yellow"]
    return cfg


def _is_night(hour: int, cfg: dict[str, Any] | None = None) -> bool:
    start, end = (cfg["night_from"], cfg["night_to"]) if cfg else (NIGHT_FROM, NIGHT_TO)
    return hour >= start or hour < end if start > end else start <= hour < end


def _nearest(series: list[tuple[int, float]], ts: int, limit: int = 1800) -> float | None:
    """The value of a sorted (timestamp, value) series closest to ts (None if farther than `limit` seconds)."""
    if not series:
        return None
    lo, hi = 0, len(series) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if series[mid][0] < ts:
            lo = mid + 1
        else:
            hi = mid
    best = series[lo]
    if lo and abs(series[lo - 1][0] - ts) < abs(best[0] - ts):
        best = series[lo - 1]
    return best[1] if abs(best[0] - ts) <= limit else None


def outdoor_series(history: list[list[Any]]) -> list[tuple[int, float]]:
    """(timestamp, outdoor temperature) out of the house history rows [timestamp, average, heating, outdoor]."""
    return [(int(r[0]), float(r[3])) for r in history if len(r) > 3 and isinstance(r[3], (int, float))]


def _in_windows(ts: int, windows: list[list[Any]], slack: int = 1200) -> bool:
    """A sample is "disturbed" while a window of the room is open (and for a short while after it)."""
    return any(w[0] <= ts <= w[1] + slack for w in windows)


def comfort(rows: list[list[Any]], windows: list[list[Any]], local: Callable[[int], datetime], cfg: dict[str, Any] | None = None) -> dict[str, Any] | None:
    """Share of the time the room was not too cold (not more than COMFORT_TOL below its wish; by day and by night), the mean
    deviation, the share of the time it was too warm (more than COMFORT_TOL above: a room keeps its heat after a setback, so this
    is shown but does not count against the comfort) and the share of the time it stayed UNDER_TOL below a wish that had not
    changed for UNDER_STEADY samples although the valve was wide open. The GRACE after a rise of the wish by 1 K or more (the heat-up)
    and the times of an open window are left out; so are the times the thermostat was switched off (cfg["skip_off"]) and, if chosen, the night."""
    cfg = cfg or COMFORT_DEFAULTS
    tol, grace = cfg["tol"], cfg["grace"] * 60
    stats = {"day": [0, 0], "night": [0, 0]}  # [comfortable, counted]
    dev_sum = dev_n = warm = 0
    under = under_n = 0
    last_rise = -grace
    for i, r in enumerate(rows):
        ts, room, wish, valve = r[0], r[1], r[2], r[3] if len(r) > 3 else None
        if i and wish is not None and rows[i - 1][2] is not None and wish - rows[i - 1][2] >= 1:
            last_rise = ts
        if room is None or wish is None or _in_windows(ts, windows):
            continue
        off = len(r) > 4 and r[4]
        steady = i >= UNDER_STEADY and all(rows[i - k][2] == wish for k in range(1, UNDER_STEADY + 1))
        if steady and valve is not None and valve >= 80 and not _in_windows(ts, windows, UNDER_RECOVER):
            under_n += 1
            if wish - room >= UNDER_TOL:
                under += 1
        if ts - last_rise < grace:
            continue  # heating up after the wish was raised: the heat-up time tells about it
        if off and cfg["skip_off"]:
            continue  # the heating was switched off on purpose: a cooling room is no fault
        night = _is_night(local(ts).hour, cfg)
        if night and cfg["night_mode"] == "skip":
            continue
        part = stats["night" if night else "day"]
        part[1] += 1
        if room >= wish - tol:
            part[0] += 1
        if room > wish + tol:
            warm += 1
        dev_sum += room - wish
        dev_n += 1
    counted = stats["day"][1] + stats["night"][1]
    if counted < 12:
        return None
    share = lambda p: None if p[1] < 6 else round(p[0] / p[1], 3)  # noqa: E731
    return {
        "day": share(stats["day"]), "night": share(stats["night"]),
        "overall": round((stats["day"][0] + stats["night"][0]) / counted, 3), "warm": round(warm / counted, 3),
        "deviation": round(dev_sum / dev_n, 2), "samples": counted,
        "under": None if under_n < 12 else round(under / under_n, 3), "under_n": under_n, "under_total": round(under / counted, 3),
        "limits": [cfg["red"], cfg["yellow"]],
    }


def preheat(learn_rows: list[dict[str, Any]], since: int) -> dict[str, Any] | None:
    """How long a heat-up took: the median time, the median minutes per degree and the number of observations."""
    rows = list({r["ts"]: r for r in learn_rows if r.get("ts", 0) >= since and r.get("delta", 0) >= 1.0}.values())  # (two thermostats of a room may hold the same one)
    if len(rows) < MIN_PREHEAT:
        return None
    return {
        "count": len(rows), "minutes": round(median(r["minutes"] for r in rows)),
        "per_degree": round(median(r["minutes"] / r["delta"] for r in rows)), "delta": round(median(r["delta"] for r in rows), 1),
    }


def cooldown(rows: list[list[Any]], outdoor: list[tuple[int, float]], windows: list[list[Any]]) -> dict[str, Any] | None:
    """How fast the room loses heat: the time constant tau (hours) of the cooling towards the outdoor temperature.

    Only stretches of at least 90 minutes with the heating idle (valve closed, or the wish below the room) and no open window count.
    """
    runs: list[list[tuple[int, float]]] = []
    cur: list[tuple[int, float]] = []
    for r in rows:
        ts, room, wish, valve = r[0], r[1], r[2], r[3] if len(r) > 3 else None
        idle = room is not None and ((valve is not None and valve == 0) or (valve is None and wish is not None and wish <= room - 0.5))
        if idle and not _in_windows(ts, windows) and (not cur or ts - cur[-1][0] <= STEP * 2):
            cur.append((ts, room))
            continue
        if len(cur) >= 18:
            runs.append(cur)
        cur = [(ts, room)] if idle and not _in_windows(ts, windows) else []
    if len(cur) >= 18:
        runs.append(cur)
    taus = []
    for run in runs:
        out = [o for ts, _ in run if (o := _nearest(outdoor, ts)) is not None]
        if len(out) < len(run) * 0.8:
            continue
        mean_out = sum(out) / len(out)
        t0, t1 = run[0][1], run[-1][1]
        # the ends are averaged over a few samples: the sensors move in steps of 0.1 to 0.5 K
        a = sum(v for _, v in run[:3]) / 3
        b = sum(v for _, v in run[-3:]) / 3
        hours = (run[-1][0] - run[0][0]) / 3600
        if a - b < 0.3 or b - mean_out < 1.5 or a - mean_out < 4 or hours < 1.2 or t0 is None or t1 is None:
            continue
        taus.append(hours / math.log((a - mean_out) / (b - mean_out)))
    if len(taus) < 1:
        return None
    tau = median(taus)
    return {"tau": round(tau, 1), "runs": len(taus), "rating": "good" if tau >= 40 else "mid" if tau >= 20 else "poor"}


SHUT_CLOSED = 25  # position (0..100) up to which a shutter counts as closed
SHUT_OPEN = 75  # and from which it counts as open
SHUT_MIN = 8  # hour-long stretches per state before a comparison is made
SHUT_CLOUDS = 50  # cloud cover (%) from which the sun does not count as shining
SHUT_SETTLE = 12  # samples (an hour) after the heating went idle that are not used: the radiator still gives off heat


def shutter(rows: list[list[Any]], cover: list[list[Any]], outdoor: list[tuple[int, float]], windows: list[list[Any]],
            local: Callable[[int], datetime] | None = None) -> dict[str, Any] | None:
    """What the shutters do for the room: hour-long idle stretches (heating off, no window) with the shutter closed or open all the time are compared.

    "night": heat loss per hour and Kelvin of the difference to the outdoor air without direct sun (closed against open, within the same time of day);
    "sun" (only with a clear sky when the cloud cover is known): rise of the room temperature (K/h) while the sun shines on the window (closed against open).
    """
    series = [(int(r[0]), float(r[1]), bool(r[2]) and not (len(r) > 3 and isinstance(r[3], (int, float)) and r[3] >= SHUT_CLOUDS))
              for r in cover if len(r) > 2 and isinstance(r[1], (int, float))]
    if len(series) < 24 or len(rows) < 24:
        return None
    stamps = [x[0] for x in series]

    def state_at(ts: int):
        i = bisect.bisect_left(stamps, ts)
        near = [series[j] for j in (i - 1, i) if 0 <= j < len(series) and abs(series[j][0] - ts) <= 600]
        return min(near, key=lambda x: abs(x[0] - ts)) if near else None

    stretches: list[list[list[Any]]] = []
    cur: list[list[Any]] = []
    for r in rows:
        room, wish, valve = r[1], r[2], r[3] if len(r) > 3 else None
        idle = room is not None and ((valve is not None and valve == 0) or (valve is None and wish is not None and wish <= room - 0.5))
        if idle and not _in_windows(r[0], windows) and (not cur or r[0] - cur[-1][0] <= STEP * 2):
            cur.append(r)
            continue
        if len(cur) >= 12 + SHUT_SETTLE:
            stretches.append(cur[SHUT_SETTLE:])
        cur = [r] if idle and not _in_windows(r[0], windows) else []
    if len(cur) >= 12 + SHUT_SETTLE:
        stretches.append(cur[SHUT_SETTLE:])
    found: dict[tuple[str, str], list[float]] = {}
    sunny: list[tuple[str, float, float]] = []  # (state, rise K/h, difference to the outdoor air)
    for run in stretches:
        for i in range(0, len(run) - 11, 12):
            chunk = run[i:i + 12]
            states = [state_at(r[0]) for r in chunk]
            if any(s is None for s in states):
                continue
            positions = [s[1] for s in states]
            sun = {bool(s[2]) for s in states}
            kind = "closed" if max(positions) <= SHUT_CLOSED else "open" if min(positions) >= SHUT_OPEN else None
            if kind is None or len(sun) != 1:
                continue
            a = sum(r[1] for r in chunk[:3]) / 3
            b = sum(r[1] for r in chunk[-3:]) / 3
            hours = (chunk[-1][0] - chunk[0][0]) / 3600
            out = [o for r in chunk if (o := _nearest(outdoor, r[0])) is not None]
            if hours < 0.8 or len(out) < 10:
                continue
            diff = sum(r[1] for r in chunk) / len(chunk) - sum(out) / len(out)
            if sun.pop():
                sunny.append((kind, (b - a) / hours, diff))
            elif diff >= 3:
                night_time = local is not None and all(local(r[0]).hour >= 21 or local(r[0]).hour < 7 for r in chunk)
                found.setdefault((("night" if night_time else "day"), kind), []).append(max(0.0, (a - b) / hours) / diff)
    # the loss to the cold outdoor air is added back to the rise in the sun, with the loss rate the room showed at night in the same state
    band = max(("night", "day"), key=lambda b: min(len(found.get((b, "closed"), [])), len(found.get((b, "open"), []))))  # the time of day with the most comparisons
    for kind in ("closed", "open"):
        found[("night", kind)] = found.get((band, kind), [])
    night_all = found.get(("night", "closed"), []) + found.get(("night", "open"), [])
    loss = {k: median(v) for k in ("closed", "open") if len(v := found.get(("night", k), [])) >= SHUT_MIN}
    if night_all and len(night_all) >= SHUT_MIN:
        loss = {k: loss.get(k, median(night_all)) for k in ("closed", "open")}
    for kind, rise, diff in sunny:
        found.setdefault(("sun", kind), []).append(rise + (loss[kind] * max(diff, 0) if loss else 0))
    result: dict[str, Any] = {}
    for what, digits in (("night", 3), ("sun", 2)):
        closed, opened = found.get((what, "closed"), []), found.get((what, "open"), [])
        if len(closed) >= SHUT_MIN and len(opened) >= SHUT_MIN:
            c, o = median(closed), median(opened)
            result[what] = {"closed": round(c, digits), "open": round(o, digits), "n_closed": len(closed), "n_open": len(opened)}
            if what == "night":
                result[what]["saving"] = round(1 - c / o, 2) if o > 0 else None
                result[what]["band"] = band
            else:
                result[what]["difference"] = round(o - c, 2)
                result[what]["compensated"] = bool(loss)
    return result or None


def windows_summary(windows: list[list[Any]], outdoor: list[tuple[int, float]], days: float, tolerate_long: bool = False) -> dict[str, Any] | None:
    """Window openings: how many, how long, how much the room cooled down while open, and the ones that hurt (cold, forgotten).
    `tolerate_long`: long openings are normal in this room (a bedroom): they are shown, but neither a note nor points off."""
    rows = sorted((w for w in windows if w[1] > w[0]), key=lambda w: w[0])
    merged: list[list[Any]] = []
    for w in rows:  # two thermostats of a room log the same opening
        if merged and w[0] - merged[-1][0] <= 120:
            merged[-1][1] = max(merged[-1][1], w[1])
            continue
        merged.append(list(w))
    if not merged:
        return None
    minutes = [(w[1] - w[0]) / 60 for w in merged]
    drops = [w[2] - w[3] for w in merged if len(w) > 3 and w[2] is not None and w[3] is not None and 5 <= (w[1] - w[0]) / 60 <= 90]
    cold = sum(1 for w, m in zip(merged, minutes) if m >= 30 and (o := _nearest(outdoor, int(w[0]))) is not None and o < 5)
    return {
        "count": len(merged), "per_day": round(len(merged) / max(days, 1), 1), "minutes_per_day": round(sum(minutes) / max(days, 1)),
        "longest": round(max(minutes)), "avg_drop": None if not drops else round(sum(drops) / len(drops), 1),
        "cold": 0 if tolerate_long else cold, "forgotten": 0 if tolerate_long else sum(1 for m in minutes if m >= 120),
    }


def valve(rows: list[list[Any]]) -> dict[str, Any] | None:
    """Mean valve opening and the share of the time the valve was open."""
    values = [r[3] for r in rows if len(r) > 3 and isinstance(r[3], (int, float))]
    if len(values) < 12:
        return None
    return {"mean": round(sum(values) / len(values), 1), "open": round(sum(1 for v in values if v > 0) / len(values), 3)}


def humidity_peaks(rows: list[list[Any]]) -> dict[str, Any] | None:
    """Short humidity peaks (showering, cooking): a rise of 12 points or more within half an hour, and how long the room needed to dry again."""
    hum = [(r[0], r[2]) for r in rows if r[2] is not None]
    if len(hum) < 24:
        return None
    events = []
    i = 6
    while i < len(hum):
        base = min(h for _, h in hum[i - 6:i])
        if hum[i][1] - base >= 12:
            j, top = i, hum[i][1]
            while j + 1 < len(hum) and j - i < 12 and hum[j + 1][1] >= top:  # the climb goes on for up to an hour
                j += 1
                top = hum[j][1]
            decay = None
            for k in range(j, min(len(hum), j + 36)):  # three hours at most
                if hum[k][1] <= base + 5:
                    decay = round((hum[k][0] - hum[j][0]) / 60)
                    break
            events.append((top, top - base, decay))
            i = j + 12
        else:
            i += 1
    if not events:
        return {"count": 0}
    decays = [e[2] for e in events if e[2] is not None]
    return {
        "count": len(events), "peak": round(sum(e[0] for e in events) / len(events)), "rise": round(sum(e[1] for e in events) / len(events)),
        "decay": None if not decays else round(sum(decays) / len(decays)), "unresolved": len(events) - len(decays),
    }


def night(rows: list[list[Any]], local: Callable[[int], datetime]) -> dict[str, Any] | None:
    """The nights (22:00 to 06:00): temperature and CO2, averaged over the nights."""
    nights: dict[Any, dict[str, list[float]]] = {}
    for r in rows:
        t = local(r[0])
        if not _is_night(t.hour):
            continue
        day = t.date() if t.hour >= NIGHT_FROM else (t - timedelta(days=1)).date()
        bucket = nights.setdefault(day, {"temp": [], "co2": []})
        if r[1] is not None:
            bucket["temp"].append(r[1])
        if r[3] is not None:
            bucket["co2"].append(r[3])
    full = [b for b in nights.values() if len(b["co2"]) >= 24]  # at least two hours of CO2 readings
    if not full:
        return None
    temps = [sum(b["temp"]) / len(b["temp"]) for b in full if b["temp"]]
    return {
        "nights": len(full), "temp": None if not temps else round(sum(temps) / len(temps), 1),
        "co2_max": round(sum(max(b["co2"]) for b in full) / len(full)),
        "minutes_over_1000": round(sum(sum(1 for v in b["co2"] if v >= 1000) for b in full) * STEP / 60 / len(full)),
        "minutes_over_1400": round(sum(sum(1 for v in b["co2"] if v >= 1400) for b in full) * STEP / 60 / len(full)),
    }


BAL_WARM = 0.4  # share of the time too warm from which a room counts as oversupplied
BAL_RATIO = 1.2  # valve share against the share by size from which it does
BAL_UNDER = 0.25  # share of "not reached despite an open valve" from which a room counts as undersupplied


def balance(rooms: list[dict[str, Any]]) -> dict[str, Any] | None:
    """Who gets too much and who too little heat (a stand-in for a hydraulic balancing, which needs adjustable valves).

    Each room: key, name, share (its share of the valve time), volume (m3 or None), warm / under / under_n / overall (comfort) and valve (mean opening).
    Oversupplied: often too warm and (where the size is known) a valve share at least BAL_RATIO times the share by size.
    Undersupplied: the target is not reached although the valve is wide open, or the comfort is low with a valve that is mostly open.
    """
    if len(rooms) < 2:
        return None
    sized = [r for r in rooms if r.get("volume") and r.get("share") is not None]
    vol_total = sum(r["volume"] for r in sized)
    share_total = sum(r["share"] for r in sized)
    out = []
    for r in rooms:
        demand = ratio = valve_share = None
        if r.get("volume") and len(sized) >= 2 and share_total > 0:
            demand = r["volume"] / vol_total
            valve_share = r["share"] / share_total
            ratio = valve_share / demand
        under = ((r.get("under") or 0) >= BAL_UNDER and r.get("under_n", 0) >= 24) or ((1 if r.get("overall") is None else r["overall"]) < 0.7 and (r.get("valve") or 0) >= 60)
        over = (r.get("warm") or 0) >= BAL_WARM and (ratio is None or ratio >= BAL_RATIO)
        out.append({"key": r["key"], "name": r["name"], "state": "under" if under else "over" if over else "ok",
                    "valve_share": None if valve_share is None else round(valve_share, 3), "demand": None if demand is None else round(demand, 3)})
    over_n = sum(1 for r in out if r["state"] == "over")
    under_n = sum(1 for r in out if r["state"] == "under")
    advice = "uneven" if over_n and under_n else "over" if over_n else "under" if under_n else "ok"
    return {"rooms": sorted(out, key=lambda r: ({"under": 0, "over": 1, "ok": 2}[r["state"]], r["name"].lower())), "advice": advice}


def score(parts: dict[str, Any]) -> tuple[int | None, list[list[str]]]:
    """One number per room (100 = nothing to improve) and the points that cost something: [key, "bad" | "mid"]."""
    items: list[tuple[float, float]] = []  # (weight, points 0..1)
    notes: list[list[str]] = []
    c = parts.get("comfort")
    if c:
        items.append((40, c["overall"]))
        red, yellow = c.get("limits", [60, 80])
        if c["overall"] < red / 100:
            notes.append(["comfort", "bad"])
        elif c["overall"] < yellow / 100:
            notes.append(["comfort", "mid"])
        if c.get("under") is not None:
            weight = 20 * min(1.0, c.get("under_n", UNDER_FULL) / UNDER_FULL)  # a small sample costs fewer points
            items.append((weight, 1 - min(1, c["under"] * 2)))
            if c["under"] >= 0.25:
                notes.append(["under", "bad"])
            elif c["under"] >= 0.1:
                notes.append(["under", "mid"])
    if c and c.get("warm") is not None and c["warm"] >= 0.5:
        notes.append(["too_warm", "mid"])  # wasted heat: shown, but no points off (a room keeps its heat after a setback)
    air = parts.get("air_verdict")
    if air:
        items.append((20, {"good": 1.0, "mid": 0.6, "bad": 0.2}[air]))
        if air != "good":
            flag = (parts.get("air_flags") or [""])[0]
            long_open = bool(parts.get("windows") and parts["windows"].get("forgotten"))
            kind = "air_dry" if flag == "dry" else "air_burst" if long_open else "air_humid" if flag in ("mould", "humid") else "air_co2" if flag.startswith("co2") else "air"
            notes.append([kind, "bad" if air == "bad" else "mid"])
    w = parts.get("windows")
    if w:
        bad = w["cold"] + w["forgotten"]
        items.append((10, 1 - min(1, bad / 4)))
        if w["forgotten"]:
            notes.append(["forgotten", "bad"])
        elif w["cold"] >= 2:
            notes.append(["cold_windows", "mid"])
    cd = parts.get("cooldown")
    if cd:
        items.append((10, {"good": 1.0, "mid": 0.65, "poor": 0.3}[cd["rating"]]))
        if cd["rating"] == "poor":
            notes.append(["poor_insulation", "mid"])
    ph = parts.get("preheat")
    if ph and ph["per_degree"] >= 60:
        notes.append(["slow_heatup", "mid"])
    if not items:
        return None, notes
    total = sum(wgt for wgt, _ in items)
    return round(100 * sum(wgt * pts for wgt, pts in items) / total), notes
