"""The central heating (a condensing boiler): what it burns, how it cycles and whether the flow temperature is higher than needed.

Read-only. Every five minutes the analyzer records the outdoor temperature, the flow temperature, the boiler state, the gas
meter and how far the thermostat valves are open. From that it builds daily figures (gas per heating degree day, the share of
hot water, burner runs, burning while all valves are shut) and a table "valve opening against outdoor temperature" that shows
whether the heating curve is higher than the rooms need. Nothing is controlled here.
"""

from __future__ import annotations

import logging
import math
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from homeassistant.exceptions import HomeAssistantError

from .const import (
    CONF_HEATING,
    CONF_NOTIFY_SERVICE,
    CONF_OBSERVED,
    CONF_ROOM_LOADS,
    CONF_WEATHER,
    NOTIFY_PERSISTENT,
    CONF_HEATING_APPLY,
    CONF_HEATING_DETECT,
    CONF_HEATING_KWH_PER_M3,
    CONF_HEATING_KWH_PULSE,
    CONF_HEATING_PULSE_M3,
    CONF_HEATING_TYPE,
    DEFAULT_KWH_PER_M3,
    DEFAULT_KWH_PULSE,
    DEFAULT_PULSE_M3,
    DOMAIN,
    HEATING_TYPES,
)

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = (STATE_UNKNOWN, STATE_UNAVAILABLE, "", None)

SAMPLE_MINUTES = 5
KEEP_DAYS = 400
HDD_BASE = 20.0  # heating degree days (20/15): room temperature 20, no heating needed from a daily mean of 15
HEATING_LIMIT = 15.0
CYCLE_GAP = 10 * 60  # seconds without a gas pulse that end a burner run
IDLE_VALVE = 20.0  # percent: "all valves (almost) shut"
M3_TO_KWH = 10.3  # only if the gas meter reports cubic metres (an estimate)
HEAT_WORDS = ("heat", "heiz")
DHW_WORDS = ("dhw", "water", "wasser", "hot")
STANDBY_WORDS = ("standby", "stand-by", "stand_by", "bereitschaft")  # the heating circuit rests: a burning boiler then heats hot water
BIN_WIDTH = 2  # degrees of outdoor temperature per bin
ENTITY_KEYS = ("outdoor", "flow", "return", "boiler_power", "state", "curve", "cutoff", "min_flow", "gas", "dhw_temp", "dhw_target", "dhw_special", "dhw_circ", "dhw_active", "gas_pulse")
ENERGY = "__energy__"  # as the gas meter: the one of the Energy dashboard
# what a recommendation may write: parameter -> (largest step in one go, default lowest, default highest)
APPLY_PARAMS = {"curve": (0.15, 0.8, 1.6), "cutoff": (4.0, 14.0, 19.0), "min_flow": (6.0, 25.0, 40.0)}
APPLY_COOLDOWN = 24 * 3600  # one change per value and day
RECOMMENDS = {"curve_down": "curve", "curve_up": "curve", "cutoff_down": "cutoff"}  # which recommendation changes which value


def _empty_day() -> dict[str, Any]:
    return {
        "kwh": 0.0, "kwh_heat": 0.0, "kwh_dhw": 0.0, "kwh_other": 0.0, "heat_min": 0.0, "idle_min": 0.0,
        "t_sum": 0.0, "t_n": 0, "flow_sum": 0.0, "flow_n": 0, "vmax_sum": 0.0, "vmax_n": 0,
        "cycles": 0, "cycles_heat": 0, "cycle_min": 0.0, "bins": {}, "short_min": 0.0, "rooms": {}, "gas_events": 0,
        "dhw_t_sum": 0.0, "dhw_t_n": 0, "dhw_target": None, "dhw_charges": 0, "circ_min": 0.0, "special": {}, "obs": {}, "el": {},
    }


def derive_mode(power: float | None, flow: float | None, back: float | None, rise: float | None, limits: dict[str, float]) -> str | None:
    """STANDBY, DHW or HEATING from the power of the boiler (W), the return above the flow and the rise of the hot water (per 10 minutes)."""
    if power is None:
        return None
    if power < limits["power_min"]:
        return "STANDBY"
    if (flow is not None and back is not None and back - flow >= limits["return_delta"]) or (rise is not None and rise >= limits["dhw_rise"]):
        return "DHW"
    return "HEATING"


class HeatingAnalyzer:
    """Collects the heating data and turns it into a report."""

    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass: HomeAssistant = manager.hass
        self._store: Store = Store(self.hass, 1, f"{DOMAIN}_heating")
        self._days: dict[str, dict[str, Any]] = {}
        self._last: dict[str, Any] | None = None  # the last sample: timestamp and gas meter
        self._params: dict[str, float] = {}  # the last seen heating curve / cut-off
        self._changes: list[dict[str, Any]] = []  # when they were changed (to judge the effect)
        self._base: dict[str, float] = {}  # the user's own values before the first applied recommendation
        self._applied: dict[str, float] = {}  # when a value was last applied (timestamp)
        self._gas_prev: float | None = None  # the meter at the last pulse (for the burner runs)
        self._cycle: dict[str, Any] | None = None  # the burner run in progress
        self._dhw_hist: list[tuple[float, float]] = []  # (timestamp, hot water temperature) of the last quarter of an hour
        self._power: float | None = None  # kW over the last sample interval
        self._steps: list[float] = []  # the last increases of the gas meter (a pulse is one step)
        self._pulse_total: float = 0.0  # kWh counted from the pulse sensor (our own meter: it never falls back to zero)
        self._applied_value: dict[str, float] = {}  # the value we wrote last (a reset only restores what we changed)
        self._pulse_times: list[float] = []  # the last pulses
        self._totals: dict[str, float] = {"kwh": 0.0, "heat": 0.0, "dhw": 0.0, "other": 0.0}  # never decreasing sums for the sensors (Energy dashboard)
        self._kpi_cache: tuple[float, dict[str, Any]] | None = None
        self._markers: list[dict[str, Any]] = []  # things the user did (a radiator replaced, ...): the consumption before and after
        self._tasks: dict[str, dict[str, Any]] = {}  # to-dos of the analysis: done, for later or "not correct"
        self._outlier_checked: str | None = None
        self._outlier_day: str | None = None  # the day an unusually high consumption was last announced
        self._dyn: dict[str, dict[str, Any]] = {}  # per room: the last temperature and window state (to measure how fast it heats up and cools down)
        self._last_gas_change: float | None = None  # when the gas meter last changed
        self.energy_gas: str | None = None  # the gas source of the Energy dashboard, if there is one

    # ------------------------------------------------------------------ setup
    def config(self) -> dict[str, str]:
        raw = self.m.options.get(CONF_HEATING) or {}
        return {k: str(raw.get(k) or "") for k in ENTITY_KEYS}

    def configured(self) -> bool:
        return any(self.config().values())

    def gas_entity(self) -> str:
        """The gas meter: the one chosen here, or the gas source of the Energy dashboard."""
        gas = self.config()["gas"]
        return (self.energy_gas or "") if gas == ENERGY else gas

    def heating_type(self) -> str:
        """"gas" (a gas boiler, default), "heatpump" or "other": what the energy meter counts and what the labels say."""
        value = self.m.options.get(CONF_HEATING_TYPE)
        return value if value in HEATING_TYPES else "gas"

    def pulse_kwh(self) -> float:
        """Energy of one pulse: for gas cubic metres per pulse times kWh per cubic metre (0.01 x 10.3 = 0.103 kWh); an
        electricity or energy meter (heat pump, other) says kWh per pulse itself."""
        if self.heating_type() != "gas":
            try:
                return round(float(self.m.options.get(CONF_HEATING_KWH_PULSE) or DEFAULT_KWH_PULSE), 6)
            except (TypeError, ValueError):
                return DEFAULT_KWH_PULSE
        try:
            m3 = float(self.m.options.get(CONF_HEATING_PULSE_M3) or DEFAULT_PULSE_M3)
            factor = float(self.m.options.get(CONF_HEATING_KWH_PER_M3) or DEFAULT_KWH_PER_M3)
        except (TypeError, ValueError):
            return round(DEFAULT_PULSE_M3 * DEFAULT_KWH_PER_M3, 5)
        return round(m3 * factor, 5)

    def splits(self) -> bool:
        """Can heating and hot water be told apart? Only with a state or a "hot water active" entity; without them all
        consumption counts as heating energy (hot water included) so that the key figures per degree day still work."""
        cfg = self.config()
        return bool(cfg["state"] or cfg["dhw_active"] or cfg["boiler_power"])

    def watched(self) -> list[str]:
        out = [e for e in (self.gas_entity(), self.config()["gas_pulse"]) if e]
        return list(dict.fromkeys(out))

    def on_state(self, entity_id: str, new, old) -> None:
        """A state change of the gas meter or of its pulse sensor."""
        if entity_id and entity_id == self.config()["gas_pulse"]:
            self.on_pulse(new, old)
        else:
            self.on_gas_state(new)

    def on_pulse(self, new, old) -> None:
        """One pulse = the pulse sensor goes from off to on: add its energy to our own meter."""
        if new is None or old is None or str(new.state).lower() != "on" or str(old.state).lower() != "off":
            return
        if self._gas_prev is None:
            self._gas_prev = self._pulse_total  # so that the very first pulse counts for the burner run, too
        self._pulse_total = round(self._pulse_total + self.pulse_kwh(), 4)
        self._pulse_times = [*self._pulse_times[-29:], dt_util.utcnow().timestamp()]
        # every pulse is attributed to what the boiler does at this moment: a hot water run of four minutes is shorter than a sample interval
        day = self._day(dt_util.as_local(dt_util.utcnow()))
        category = self._burning_category()
        self._add_kwh(day, category, self.pulse_kwh())
        self.on_gas_state(new)  # the burner-run logic works on the increase of the meter
        self._save()

    def _add_kwh(self, day: dict[str, Any], category: str, kwh: float) -> None:
        day["kwh"] += kwh
        day[f"kwh_{category}"] += kwh
        self._totals["kwh"] += kwh
        self._totals[category] += kwh

    def totals(self) -> dict[str, float]:
        return {k: round(v, 3) for k, v in self._totals.items()}

    def burning(self) -> bool | None:
        """Is the burner running right now (pulses came in a short while ago)? None without a gas source."""
        if not (self.config()["gas_pulse"] or self.gas_entity()):
            return None
        return self._cycle is not None

    def heating_hot_water(self) -> bool | None:
        if not self.configured():
            return None
        active = self._state(self.config()["dhw_active"])
        if active is not None and str(active.state).strip().lower() in ("on", "true", "1", "ein", "heating", "charging", "active", "running"):
            return True
        return bool(self._cycle) and self._burning_category() == "dhw"  # a state text alone ("hot water standby") is no proof: the burner has to run

    def kpis(self) -> dict[str, Any]:
        """The figures of the report, at most once a minute (the sensors ask often)."""
        now = dt_util.utcnow().timestamp()
        if self._kpi_cache is None or now - self._kpi_cache[0] > 60:
            self._kpi_cache = (now, self.report()["kpis"])
        return self._kpi_cache[1]

    def cycles_today(self) -> int:
        day = self._days.get(dt_util.as_local(dt_util.utcnow()).date().isoformat())
        return int(day["cycles"]) if day else 0

    def power_kw(self) -> float | None:
        cfg = self.config()
        value = self._pulse_power() if cfg["gas_pulse"] else (None if self._power is None else round(self._power, 1))
        return value

    async def async_refresh_energy(self) -> None:
        """Look up the gas source of the Energy dashboard (the first one that is set up)."""
        found = None
        try:
            from homeassistant.components.energy.data import async_get_manager

            manager = await async_get_manager(self.hass)
            for source in (manager.data or {}).get("energy_sources", []):
                entity_id = source.get("stat_energy_from")
                if source.get("type") == "gas" and entity_id:
                    entry = er.async_get(self.hass).async_get(entity_id)
                    if entry is not None and entry.platform == DOMAIN:
                        continue  # our own total (added to the dashboard): reading it back would freeze the analysis
                    found = entity_id
                    break
        except Exception:  # noqa: BLE001 - no Energy dashboard: just no source
            _LOGGER.debug("Reading the Energy dashboard failed", exc_info=True)
        self.energy_gas = found

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self._days = dict(data.get("days", {}))
        for day in self._days.values():  # rows of older versions get the fields that were added later
            for field, value in _empty_day().items():
                day.setdefault(field, value)
        self._last = data.get("last")
        self._params = dict(data.get("params", {}))
        self._changes = list(data.get("changes", []))
        self._markers = list(data.get("markers", []))
        self._tasks = dict(data.get("tasks") or {})
        self._outlier_day = data.get("outlier_day")
        self._pulse_total = float(data.get("pulse_total", 0.0) or 0.0)
        cycle = data.get("cycle")
        if isinstance(cycle, dict) and {"start", "last", "category"} <= set(cycle):
            self._cycle = cycle  # a burner run that was going on at the restart: the next tick closes it (or the next pulse goes on with it)
        saved = data.get("totals")
        if saved:
            self._totals = {k: float(saved.get(k, 0.0) or 0.0) for k in self._totals}
        else:  # from the days we have
            for key, field in (("kwh", "kwh"), ("heat", "kwh_heat"), ("dhw", "kwh_dhw"), ("other", "kwh_other")):
                self._totals[key] = sum(d.get(field, 0.0) for d in self._days.values())
        self._base = dict(data.get("base", {}))
        self._applied = dict(data.get("applied", {}))
        self._applied_value = {k: float(v) for k, v in (data.get("applied_value") or {}).items()}
        await self.async_refresh_energy()

    def _save(self) -> None:
        self._store.async_delay_save(self._payload, 60)

    def _payload(self) -> dict[str, Any]:
        return {"days": self._days, "last": self._last, "params": self._params, "changes": self._changes, "base": self._base, "applied": self._applied, "applied_value": self._applied_value, "cycle": self._cycle, "pulse_total": self._pulse_total, "totals": self._totals, "markers": self._markers, "tasks": self._tasks, "outlier_day": self._outlier_day}

    async def async_stop(self) -> None:
        await self._store.async_save(self._payload())

    # ---------------------------------------------------------------- readings
    def _state(self, entity_id: str):
        state = self.hass.states.get(entity_id) if entity_id else None
        return None if state is None or state.state in _UNKNOWN else state

    def _number(self, entity_id: str) -> float | None:
        state = self._state(entity_id)
        if state is None:
            return None
        try:
            return float(state.state)
        except ValueError:
            return None

    def _gas(self) -> float | None:
        """The gas meter in kWh: our own count of the pulse sensor, else the meter entity (cubic metres are converted with a typical factor)."""
        if self.config()["gas_pulse"]:
            return self._pulse_total
        entity_id = self.gas_entity()
        value = self._number(entity_id)
        state = self._state(entity_id)
        if value is None or state is None:
            return None
        if state.attributes.get("unit_of_measurement") in ("m³", "m3"):
            try:
                return value * float(self.m.options.get(CONF_HEATING_KWH_PER_M3) or M3_TO_KWH)
            except (TypeError, ValueError):
                return value * M3_TO_KWH
        return value

    def _category_now(self) -> str:
        """What the boiler is doing: hot water if the "hot water active" entity says so, else judged by the words of its state."""
        active = self._state(self.config()["dhw_active"])
        if active is not None and str(active.state).strip().lower() in ("on", "true", "1", "ein", "heating", "charging", "active", "running"):
            return "dhw"
        return self._category(self._state_text())

    @staticmethod
    def _category(text: str | None) -> str:
        low = (text or "").lower()
        if any(w in low for w in DHW_WORDS):
            return "dhw"
        if any(w in low for w in HEAT_WORDS):
            return "heat"
        return "other"

    def _burning_category(self) -> str:
        """The kind of a burning moment: like the state says, but a boiler that burns while the heating circuit is in standby heats hot water."""
        category = self._category_now()
        if category == "other" and any(w in (self._state_text() or "").lower() for w in STANDBY_WORDS):
            return "dhw"
        return category

    def _circulating(self) -> bool | None:
        state = self._state(self.config()["dhw_circ"])
        if state is None:
            return None
        return str(state.state).lower() in ("on", "true", "1", "ein", "running", "active")

    _ROOM_FIELDS = ("heated", "full", "short", "deficit", "t", "tn", "flow", "fn", "vsum", "vn", "rise_k", "rise_min", "cool_drop", "cool_x", "cool_min", "win_min", "win_n", "sun_vsum", "sun_vn")

    def _sample_rooms(self, day: dict[str, Any], minutes: float, outdoor: float | None, flow: float | None, now: datetime | None = None) -> bool:
        """Per room: minutes heated, with the valve wide open, and "short" = clearly below target although the valve is wide open
        (the heating cannot deliver more to this room). Also how fast the room heats up and cools down, the mean valve opening and
        the time the heating was paused by an open window. True if any room is short."""
        any_short = False
        hour = dt_util.as_local(now).hour if now is not None else None
        ts = now.timestamp() if now is not None else None
        for entity_id in self.m.entities:
            dev = self.m._dev(entity_id)
            target = dev.get("target")
            room = self.m._current_temperature(entity_id)
            valve = self.m.valve_position(entity_id)
            paused = bool(dev.get("paused"))
            prev = self._dyn.get(entity_id)
            self._dyn[entity_id] = {"ts": ts, "room": room, "paused": paused}

            def entry() -> dict[str, float]:
                return day["rooms"].setdefault(entity_id, {f: 0.0 for f in self._ROOM_FIELDS})

            if paused:
                e = entry()
                e["win_min"] = e.get("win_min", 0.0) + minutes
                if not (prev or {}).get("paused"):
                    e["win_n"] = e.get("win_n", 0.0) + 1
            if paused or dev.get("mode") == "off" or target is None or room is None or valve is None:
                continue
            entry_ = entry()
            entry_["heated"] += minutes
            entry_["vsum"] = entry_.get("vsum", 0.0) + valve * minutes
            entry_["vn"] = entry_.get("vn", 0.0) + minutes
            if self._shaded(entity_id):  # a shutter of the room is down because of the sun: the valve opening meanwhile
                entry_["sun_vsum"] = entry_.get("sun_vsum", 0.0) + valve * minutes
                entry_["sun_vn"] = entry_.get("sun_vn", 0.0) + minutes
            step = None
            if prev and prev.get("room") is not None and prev.get("ts") is not None and ts is not None:
                real = (ts - prev["ts"]) / 60
                if 0 < real <= 10 and not prev.get("paused"):
                    step = (room - prev["room"], real / 60)  # temperature change and hours since the last sample
            if step is not None:
                d_t, hours = step
                if valve >= 50 and target - room >= 0.3:  # heating up towards the target
                    entry_["rise_k"] = entry_.get("rise_k", 0.0) + d_t
                    entry_["rise_min"] = entry_.get("rise_min", 0.0) + hours * 60
                elif valve <= 5 and outdoor is not None and hour is not None and (hour >= 22 or hour < 6) and room - outdoor >= 5 and d_t <= 0.2:
                    # closed valve at night (no sun): the room loses heat to the outside; the sum of the drops over the sum of (room - outdoor) * hours is the loss rate
                    entry_["cool_drop"] = entry_.get("cool_drop", 0.0) + max(0.0, -d_t)
                    entry_["cool_x"] = entry_.get("cool_x", 0.0) + (room - outdoor) * hours
                    entry_["cool_min"] = entry_.get("cool_min", 0.0) + hours * 60
            if valve >= 90:
                entry_["full"] += minutes
                gap = float(target) - room
                if gap >= 1.0:
                    any_short = True
                    entry_["short"] += minutes
                    entry_["deficit"] += gap * minutes
                    if outdoor is not None:
                        entry_["t"] += outdoor * minutes
                        entry_["tn"] += minutes
                    if flow is not None:
                        entry_["flow"] += flow * minutes
                        entry_["fn"] += minutes
        return any_short

    def _shaded(self, entity_id: str) -> bool:
        """Is a shutter in the room of this device down because of the sun?"""
        covers = getattr(self.m, "covers", None)
        if covers is None:
            return False
        registry = er.async_get(self.hass)
        entry = registry.async_get(entity_id)
        area = self.m._area_of(entry) if entry else None
        if not area:
            return False
        states = self.m._data.get("covers", {})
        for cover_id in covers.ids():
            cover = registry.async_get(cover_id)
            if cover and self.m._area_of(cover) == area and (states.get(cover_id) or {}).get("mode") == "shaded":
                return True
        return False

    def _room_table(self, keys: list[str]) -> list[dict[str, Any]]:
        """Per room over the given days: hours heated, hours with a wide open valve, hours short of heat and under which conditions."""
        agg: dict[str, dict[str, float]] = {}
        for key in keys:
            for entity_id, e in self._days[key].get("rooms", {}).items():
                a = agg.setdefault(entity_id, {f: 0.0 for f in self._ROOM_FIELDS})
                for field in a:
                    a[field] += e.get(field, 0.0)
        table = []
        for entity_id, a in agg.items():
            if (a["heated"] <= 0 and a["win_min"] <= 0) or entity_id not in self.m.entities:
                continue
            table.append({
                "entity_id": entity_id, "heated_h": round(a["heated"] / 60, 1), "full_h": round(a["full"] / 60, 1), "short_h": round(a["short"] / 60, 1),
                "short_share": round(a["short"] / a["heated"] * 100, 1) if a["heated"] else 0.0,
                "deficit": round(a["deficit"] / a["short"], 1) if a["short"] else None,
                "t_short": round(a["t"] / a["tn"], 1) if a["tn"] else None, "flow_short": round(a["flow"] / a["fn"], 1) if a["fn"] else None,
                # the mean valve opening while heated, how fast the room heats up (K per hour, from 1 hour of data), the time constant of its cooling
                # (hours, from 3 hours of closed valve at night) and the time the heating was paused by an open window
                "valve_avg": round(a["vsum"] / a["vn"]) if a["vn"] >= 180 else None,
                "rise_rate": round(a["rise_k"] / a["rise_min"] * 60, 2) if a["rise_min"] >= 60 and a["rise_k"] > 0 else None,
                "cool_tau": round(a["cool_x"] / a["cool_drop"], 1) if a["cool_min"] >= 180 and a["cool_drop"] > 0 else None,
                "win_h": round(a["win_min"] / 60, 1), "win_n": int(a["win_n"]),
                # mean valve opening with a shutter down for the sun against without (not corrected for the weather)
                "valve_sun": round(a["sun_vsum"] / a["sun_vn"]) if a["sun_vn"] >= 120 and a["vn"] - a["sun_vn"] >= 600 else None,
                "valve_nosun": round((a["vsum"] - a["sun_vsum"]) / (a["vn"] - a["sun_vn"])) if a["sun_vn"] >= 120 and a["vn"] - a["sun_vn"] >= 600 else None,
            })
        return sorted(table, key=lambda r: (-r["short_h"], -r["full_h"], r["entity_id"]))

    @staticmethod
    def _diagnose(table: list[dict[str, Any]]) -> dict[str, Any]:
        """Is the lack of heat a problem of the whole house (the heating curve) or of single rooms (a radiator, the balancing)?"""
        affected = [r for r in table if r["short_h"] >= 1.0 and r["short_share"] >= 5]
        with_data = [r for r in table if r["heated_h"] >= 10]
        if not affected:
            return {"kind": "none", "rooms": []}
        house = len(with_data) >= 3 and len(affected) >= max(3, 0.6 * len(with_data))
        return {"kind": "house" if house else "single", "rooms": [r["entity_id"] for r in affected], "hours": round(sum(r["short_h"] for r in affected), 1), "of": max(len([r for r in table if r["heated_h"] > 0]), len(affected))}

    def _track_params(self, day_key: str, curve: float | None, cutoff: float | None) -> None:
        for name, value in (("curve", curve), ("cutoff", cutoff)):
            if value is None:
                continue
            previous = self._params.get(name)
            if previous is not None and abs(previous - value) > 1e-6:
                self._changes.append({"day": day_key, "param": name, "old": previous, "new": value})
                del self._changes[:-20]
            self._params[name] = value

    def _valves(self) -> tuple[float | None, float | None]:
        """Largest and mean valve opening of the rooms that are being heated."""
        values = []
        for entity_id in self.m.entities:
            dev = self.m._dev(entity_id)
            if dev.get("mode") == "off" or dev.get("paused"):
                continue
            valve = self.m.valve_position(entity_id)
            if valve is not None:
                values.append(valve)
        if not values:
            return None, None
        return max(values), sum(values) / len(values)

    def _day(self, local: datetime) -> dict[str, Any]:
        key = local.date().isoformat()
        day = self._days.get(key)
        if day is None:
            day = self._days[key] = _empty_day()
            for old in sorted(self._days)[:-KEEP_DAYS]:
                self._days.pop(old, None)
        for field, value in _empty_day().items():  # a row written by an older version lacks the newer fields
            day.setdefault(field, value)
        return day

    # ---------------------------------------------------------------- sampling
    def on_gas_state(self, state) -> None:
        """Every pulse of the gas meter: pulses close together make one burner run."""
        if state is None or state.state in _UNKNOWN:
            return
        value = self._gas()
        if value is None:
            return
        previous, self._gas_prev = self._gas_prev, value
        if previous is not None and value != previous:
            self._last_gas_change = dt_util.utcnow().timestamp()
            self._day(dt_util.as_local(dt_util.utcnow()))["gas_events"] += 1
            if value > previous and value - previous <= 5:
                self._steps = [*self._steps[-49:], round(value - previous, 3)]
        if previous is not None and value < previous:
            previous = 0.0  # reset: the pulses since then count
        if previous is None or value <= previous or value - previous > 5:
            return
        now = dt_util.utcnow().timestamp()
        if self._cycle is None:
            self._cycle = {"start": now, "last": now, "category": self._burning_category()}
        self._cycle["last"] = now
        self._cycle["category"] = self._burning_category()

    def _state_text(self) -> str | None:
        cfg = self.config()
        if not cfg["state"]:
            return self._derived_state()  # no state entity: judged from the power, the return and the hot water temperature
        state = self._state(cfg["state"])
        return state.state if state is not None else None

    DETECT_DEFAULTS = {"power_min": 30.0, "return_delta": 3.0, "dhw_rise": 1.5}

    def detect_settings(self) -> dict[str, float]:
        """The thresholds of the derived mode: the defaults, overridden by the user's values."""
        out = dict(self.DETECT_DEFAULTS)
        for key, value in (self.m.options.get(CONF_HEATING_DETECT) or {}).items():
            try:
                if key in out and value not in (None, ""):
                    out[key] = float(value)
            except (TypeError, ValueError):
                continue
        return out

    def derived(self) -> bool:
        """Is the mode of the boiler derived from measurements (a power sensor and no state entity)?"""
        cfg = self.config()
        return bool(cfg["boiler_power"] and not cfg["state"])

    def _note_dhw(self, now: datetime) -> None:
        """Keep the hot water temperature of the last quarter of an hour: its rise tells that the tank is being charged."""
        value = self._number(self.config()["dhw_temp"])
        if value is None:
            return
        history = self._dhw_hist
        if history and now.timestamp() - history[-1][0] < 50:
            return
        history.append((now.timestamp(), value))
        while history and now.timestamp() - history[0][0] > 15 * 60:
            history.pop(0)

    def _dhw_rise(self) -> float | None:
        """Rise of the hot water temperature over (about) the last ten minutes, scaled to ten minutes; None without enough history."""
        history = self._dhw_hist
        if len(history) < 3:
            return None
        ts, value = history[-1]
        older = [h for h in history if ts - h[0] >= 5 * 60]
        if not older:
            return None
        t0, v0 = older[-1] if ts - older[-1][0] <= 12 * 60 else older[0]
        span = max(ts - t0, 60)
        return (value - v0) * 600 / span

    def _derived_state(self) -> str | None:
        """Heating, hot water or standby from the power of the boiler (it works above the threshold), the return temperature (clearly above
        the flow: the tank is being charged) and the rise of the hot water temperature. None without a power reading."""
        cfg = self.config()
        if not cfg["boiler_power"]:
            return None
        power = self._number(cfg["boiler_power"])
        if power is None:
            return None
        state = self._state(cfg["boiler_power"])
        if state is not None and str(state.attributes.get("unit_of_measurement") or "").lower() == "kw":
            power *= 1000
        return derive_mode(power, self._number(cfg["flow"]), self._number(cfg["return"]), self._dhw_rise(), self.detect_settings())

    def _close_cycle(self, now: datetime) -> None:
        run = self._cycle
        if run is None or now.timestamp() - run["last"] < CYCLE_GAP:
            return
        self._cycle = None
        day = self._day(dt_util.as_local(dt_util.utc_from_timestamp(run["last"])))
        day["cycles"] += 1
        day["cycles_heat"] += 1 if run["category"] == "heat" else 0
        day["cycle_min"] += max(1.0, (run["last"] - run["start"]) / 60 + 1)
        self._save()

    async def async_tick(self, now: datetime) -> None:
        """Once a minute: close burner runs, every few minutes take a sample."""
        if not self.configured():
            return
        self._note_dhw(now)
        if now.minute == 0:
            old = self.energy_gas
            await self.async_refresh_energy()
            if self.energy_gas != old:
                self.m._resubscribe_state()  # another gas meter to watch
        self._close_cycle(now)
        local = dt_util.as_local(now)
        if local.hour >= 8 and self._outlier_checked != local.date().isoformat():
            self._outlier_checked = local.date().isoformat()  # once a day, from 8 o'clock on (a restart at 8:00 does not skip it)
            await self._async_check_outlier(local)
        if now.minute % SAMPLE_MINUTES:
            return
        self.sample(now)

    def sample(self, now: datetime) -> None:
        cfg = self.config()
        ts = now.timestamp()
        day = self._day(dt_util.as_local(now))
        outdoor, flow = self._number(cfg["outdoor"]), self._number(cfg["flow"])
        vmax, _ = self._valves()
        category = self._category_now()
        gas = self._gas()
        kwh = 0.0
        minutes = float(SAMPLE_MINUTES)
        last = self._last
        gap = coarse = False
        if gas is not None and last and last.get("gas") is not None and 0 < ts - last["ts"] <= 6 * 3600:
            real = (ts - last["ts"]) / 60
            gap = real > 15  # samples were missing (restart, sensor offline): the consumption in between still counts, the timing does not
            minutes = float(SAMPLE_MINUTES) if gap else real
            delta = gas - last["gas"]
            if delta < 0:  # the counter fell back (an update or reboot of the sensor): what it shows now was counted since the reset
                delta = gas
            # a meter that only updates every quarter of an hour or hour moves by what it burned since its last update, not since the last sample
            span = min((ts - last.get("gas_ts", last["ts"])) / 60, 360.0)
            coarse = span > real + 1
            if 0 <= delta <= 50 * max(real, span) / 60:  # a jump is not consumption
                kwh = delta
        self._power = kwh * 60 / minutes if gas is not None and last and not gap and not coarse else None
        if kwh > 0:
            category = self._burning_category()  # burning while the heating circuit is in standby: hot water
            if not cfg["gas_pulse"] and self._cycle is not None:
                category = self._cycle["category"]  # what it was doing when the meter moved, not what the state says after the burner stopped
        if kwh > 0:
            if not cfg["gas_pulse"]:  # with the pulse sensor every pulse was attributed when it came
                self._add_kwh(day, category, kwh)
            if category == "heat":
                day["heat_min"] += minutes
                if vmax is not None and vmax < IDLE_VALVE:
                    day["idle_min"] += minutes  # burning for heating while every valve is (almost) shut
        if outdoor is not None:
            day["t_sum"] += outdoor
            day["t_n"] += 1
        if outdoor is not None:
            self._sample_observed(day, outdoor)
        self._sample_electric(day, minutes)
        if flow is not None:
            day["flow_sum"] += flow
            day["flow_n"] += 1
        if vmax is not None:
            day["vmax_sum"] += vmax
            day["vmax_n"] += 1
        if outdoor is not None and (vmax is not None or flow is not None):
            key = str(int(math.floor(outdoor / BIN_WIDTH)) * BIN_WIDTH)
            entry = day["bins"].setdefault(key, {"n": 0, "vm": 0.0, "vn": 0, "fl": 0.0, "fn": 0})
            entry["n"] += 1
            if vmax is not None:
                entry["vm"] += vmax
                entry["vn"] += 1
            if flow is not None:
                entry["fl"] += flow
                entry["fn"] += 1
        if self._sample_rooms(day, minutes, outdoor, flow, now):
            day["short_min"] += minutes
        self._track_params(dt_util.as_local(now).date().isoformat(), self._number(cfg["curve"]), self._number(cfg["cutoff"]))
        # hot water: storage temperature, target, circulation pump, special functions, new runs of hot water heating
        storage, target = self._number(cfg["dhw_temp"]), self._number(cfg["dhw_target"])
        if storage is not None:
            day["dhw_t_sum"] += storage
            day["dhw_t_n"] += 1
        if target is not None:
            day["dhw_target"] = target
        if self._circulating():
            day["circ_min"] += minutes
        special = self._state(cfg["dhw_special"])
        if special is not None and str(special.state).strip().lower() not in ("none", "off", "", "normal"):
            day["special"][str(special.state)] = round(day["special"].get(str(special.state), 0) + minutes, 1)
        if category == "dhw":  # when hot water is made (a usage profile over the day)
            profile = day.setdefault("dhw_h", {})
            hour_key = str(dt_util.as_local(now).hour)
            profile[hour_key] = round(profile.get(hour_key, 0.0) + minutes, 1)
        if category == "dhw" and (last or {}).get("cat") != "dhw":
            day["dhw_charges"] += 1
        changed = gas is not None and (not last or gas != last.get("gas"))
        self._last = {"ts": ts, "gas": gas if gas is not None else (last or {}).get("gas"), "cat": category,
                      "gas_ts": ts if changed or not last else last.get("gas_ts", last["ts"])}  # a missing reading keeps the last valid one
        self._save()

    # ------------------------------------------------------------------ report
    @staticmethod
    def _hdd(day: dict[str, Any]) -> float | None:
        if not day["t_n"]:
            return None
        mean = day["t_sum"] / day["t_n"]
        return round(HDD_BASE - mean, 1) if mean < HEATING_LIMIT else 0.0

    def _pulse_interval(self) -> float | None:
        """Typical time between two pulses in seconds (the median of the last ones)."""
        times = self._pulse_times
        gaps = sorted(b - a for a, b in zip(times, times[1:]) if b - a < 1800)
        return round(gaps[len(gaps) // 2], 1) if gaps else None

    def _pulse_power(self) -> float | None:
        interval = self._pulse_interval()
        if self._pulse_times and dt_util.utcnow().timestamp() - self._pulse_times[-1] > CYCLE_GAP:
            return 0.0  # no pulse for a while: the burner is off, the last power is not valid any more
        return round(self.pulse_kwh() * 3600 / interval, 1) if interval else None

    def diagnostics(self) -> dict[str, Any]:
        """What the analysis sees right now: every chosen sensor with its value and age, and what the gas meter reports."""
        cfg = self.config()
        now = dt_util.utcnow()
        entities = {**cfg, "gas": "" if cfg["gas_pulse"] else self.gas_entity()}
        sensors = []
        for role in ENTITY_KEYS:
            entity_id = entities.get(role) or ""
            if not entity_id:
                continue
            state = self._state(entity_id)
            sensors.append({
                "role": role, "entity_id": entity_id, "available": state is not None,
                "state": None if state is None else str(state.state), "unit": None if state is None else state.attributes.get("unit_of_measurement"),
                "age_min": None if state is None else round((now - state.last_changed).total_seconds() / 60, 1),
            })
        today = self._days.get(dt_util.as_local(now).date().isoformat()) or _empty_day()
        steps = sorted(self._steps)
        return {
            "sensors": sensors, "category": self._category_now(), "state_text": self._state_text(),
            "gas": {
                "source": "pulse" if cfg["gas_pulse"] else "meter", "pulse_kwh": self.pulse_kwh() if cfg["gas_pulse"] else None,
                "interval_s": self._pulse_interval(), "power_kw": self._pulse_power(),
                "entity_id": cfg["gas_pulse"] or self.gas_entity(), "value": self._gas(), "events_today": today.get("gas_events", 0),
                "step": steps[len(steps) // 2] if steps else None, "steps_seen": len(steps),
                "since_change_min": None if self._last_gas_change is None else round((now.timestamp() - self._last_gas_change) / 60, 1),
                "kwh_today": {"heat": round(today["kwh_heat"], 2), "dhw": round(today["kwh_dhw"], 2), "other": round(today["kwh_other"], 2)},
                "cycles_today": today["cycles"], "cycle_open": self._cycle is not None,
            },
            "samples_today": round((today["t_n"] or today["vmax_n"] or 0)), "last_sample_min": None if not self._last else round((now.timestamp() - self._last["ts"]) / 60, 1),
        }

    def live(self) -> dict[str, Any]:
        """The current values (what the page shows under "Now"); cheap, the panel asks for it every few seconds."""
        cfg = self.config()
        return {
            "outdoor": self._number(cfg["outdoor"]), "flow": self._number(cfg["flow"]), "return": self._number(cfg["return"]), "state": self._state_text(),
            "curve": self._number(cfg["curve"]), "cutoff": self._number(cfg["cutoff"]), "min_flow": self._number(cfg["min_flow"]),
            "power": self._pulse_power() if cfg["gas_pulse"] else (None if self._power is None else round(self._power, 1)), "valve_max": self._valves()[0],
            "dhw_temp": self._number(cfg["dhw_temp"]), "dhw_target": self._number(cfg["dhw_target"]),
            "derived": self.derived(), "dhw_special": (self._state(cfg["dhw_special"]).state if self._state(cfg["dhw_special"]) is not None else None),
            "circulation": self._circulating(),
        }

    def _sample_observed(self, day: dict[str, Any], outdoor: float) -> None:
        """Rooms without a controlled radiator: their temperature next to the outdoor and the house temperature (sums per day)."""
        temps = [v for e in self.m.entities if self.m.device_type(e) != "ac" and (v := self.m._current_temperature(e)) is not None]
        if not temps:
            return
        house = sum(temps) / len(temps)  # the controlled rooms (all of them, with or without an area)
        obs = day.setdefault("obs", {})
        for entity_id in self.m.options.get(CONF_OBSERVED, []):
            value = self._number(entity_id)
            if value is None:
                continue
            entry = obs.setdefault(entity_id, {"t": 0.0, "o": 0.0, "h": 0.0, "n": 0})
            entry["t"] += value
            entry["o"] += outdoor
            entry["h"] += house
            entry["n"] += 1

    def _electric_sensors(self) -> dict[str, str]:
        """Rooms with a measured electric heating: room key -> power sensor."""
        return {key: cfg["power_sensor"] for key, cfg in (self.m.options.get(CONF_ROOM_LOADS) or {}).items() if isinstance(cfg, dict) and cfg.get("power_sensor")}

    def _power_w(self, entity_id: str) -> float | None:
        """The power of a sensor in W (a sensor in kW is converted)."""
        value = self._number(entity_id)
        if value is None or value < 0:
            return None
        state = self._state(entity_id)
        unit = str((state.attributes or {}).get("unit_of_measurement", "")).strip().lower() if state is not None else ""
        return value * 1000 if unit == "kw" else value

    def _sample_electric(self, day: dict[str, Any], minutes: float) -> None:
        """Energy (Wh) and the highest power (W) of the electric heating per room and day."""
        for key, entity_id in self._electric_sensors().items():
            watt = self._power_w(entity_id)
            if watt is None:
                continue
            entry = day.setdefault("el", {}).setdefault(key, {"wh": 0.0, "peak": 0.0})
            entry["wh"] += watt * minutes / 60
            entry["peak"] = max(entry["peak"], watt)

    def _room_key(self, entity_id: str) -> str:
        """The key of the room of a thermostat in the room settings: its area, else the thermostat itself."""
        from homeassistant.helpers import entity_registry as er

        entry = er.async_get(self.hass).async_get(entity_id)
        return (self.m._area_of(entry) if entry else None) or entity_id

    ELECTRIC_ON_KWH = 0.3  # from this much electricity a day the electric heating counts as "on" that day

    def _electric_compare(self, room: str, keys: list[str]) -> dict[str, Any]:
        """Days with and without the electric heating of a room: how far the valves of the room's thermostats were open and the weather."""
        trvs = [e for e in self.m.entities if self.m.device_type(e) != "ac" and self._room_key(e) == room]
        groups: dict[str, list[dict[str, float]]] = {"on": [], "off": []}
        days = []
        for key in keys:
            d = self._days[key]
            el = (d.get("el") or {}).get(room)
            vsum = sum((d.get("rooms") or {}).get(e, {}).get("vsum", 0.0) for e in trvs)
            vn = sum((d.get("rooms") or {}).get(e, {}).get("vn", 0.0) for e in trvs)
            if el is None or vn < 120:  # no measurement, or less than two hours of heating data from the thermostats
                continue
            kwh = el["wh"] / 1000
            out = d["t_sum"] / d["t_n"] if d["t_n"] else None
            row = {"day": key, "kwh": round(kwh, 2), "valve": round(vsum / vn, 1), "out": None if out is None else round(out, 1)}
            days.append(row)
            groups["on" if kwh >= self.ELECTRIC_ON_KWH else "off"].append(row)

        def mean(rows: list[dict[str, float]], field: str) -> float | None:
            values = [r[field] for r in rows if r[field] is not None]
            return round(sum(values) / len(values), 1) if values else None

        return {
            "trvs": trvs, "days": days,
            **{g: {"n": len(rows), "valve": mean(rows, "valve"), "out": mean(rows, "out"), "kwh": mean(rows, "kwh")} for g, rows in groups.items()},
        }

    def electric(self, days: int = 28) -> list[dict[str, Any]]:
        """Per room with an electric heating: kWh today, in 7 days and in the range, and the highest power seen."""
        keys = sorted(self._days)[-days:]
        today = dt_util.as_local(dt_util.utcnow()).date().isoformat()
        out = []
        for room, entity_id in self._electric_sensors().items():
            rows = [(k, (self._days[k].get("el") or {}).get(room)) for k in keys]
            rows = [(k, e) for k, e in rows if e]
            out.append({
                "key": room, "entity_id": entity_id,
                "today_kwh": round(sum(e["wh"] for k, e in rows if k == today) / 1000, 2),
                "kwh_7": round(sum(e["wh"] for k, e in rows[-7:]) / 1000, 1),
                "kwh": round(sum(e["wh"] for k, e in rows) / 1000, 1),
                "peak_w": round(max((e["peak"] for k, e in rows), default=0)),
                "days": [{"day": k, "kwh": round(e["wh"] / 1000, 2)} for k, e in rows],
                "compare": self._electric_compare(room, keys),
            })
        return out

    def observed(self, days: int = 28) -> list[dict[str, Any]]:
        """Per observed room: the daily means and the temperature share (room - outdoor) / (house - outdoor) over the heating days."""
        keys = sorted(self._days)[-days:]
        out = []
        for entity_id in self.m.options.get(CONF_OBSERVED, []):
            rows, num, den = [], 0.0, 0.0
            for key in keys:
                e = (self._days[key].get("obs") or {}).get(entity_id)
                if not e or not e.get("n"):
                    continue
                t, o, h = e["t"] / e["n"], e["o"] / e["n"], e["h"] / e["n"]
                share = (t - o) / (h - o) if h - o >= 5 else None  # a day without a clear difference says nothing
                if share is not None:
                    num += t - o
                    den += h - o
                rows.append({"day": key, "t": round(t, 1), "out": round(o, 1), "house": round(h, 1), "share": None if share is None else round(max(0.0, min(1.2, share)), 2)})
            out.append({"entity_id": entity_id, "days": rows, "share": round(max(0.0, min(1.2, num / den)), 2) if den else None, "n": len([r for r in rows if r["share"] is not None])})
        return out

    def _row(self, key: str) -> dict[str, Any]:
        d = self._days[key]
        mean = d["t_sum"] / d["t_n"] if d["t_n"] else None
        split = self.splits()
        return {
            "day": key, "kwh": round(d["kwh"], 1), "heat": round(d["kwh_heat"] + (0 if split else d["kwh_other"]), 1), "dhw": round(d["kwh_dhw"], 1),
            "other": round(d["kwh_other"] if split else 0.0, 1), "t": None if mean is None else round(mean, 1), "hdd": self._hdd(d),
            "cycles": d["cycles"], "cycle_min": round(d["cycle_min"] / d["cycles"], 1) if d["cycles"] else None,
            "idle_min": round(d["idle_min"]), "heat_min": round(d["heat_min"]), "short_min": round(d.get("short_min", 0)),
            "flow": round(d["flow_sum"] / d["flow_n"], 1) if d["flow_n"] else None,
            "vmax": round(d["vmax_sum"] / d["vmax_n"], 1) if d["vmax_n"] else None,
            "dhw_t": round(d["dhw_t_sum"] / d["dhw_t_n"], 1) if d.get("dhw_t_n") else None, "dhw_target": d.get("dhw_target"),
            "circ_h": round(d.get("circ_min", 0) / 60, 1), "charges": d.get("dhw_charges", 0), "special": dict(d.get("special", {})),
        }

    def report(self, days: int = 28) -> dict[str, Any]:
        every = [self._row(k) for k in sorted(self._days)]
        rows = every[-days:]
        keys = [r["day"] for r in rows]
        bins: dict[int, dict[str, float]] = {}
        for key in keys:
            for b, e in self._days[key]["bins"].items():
                agg = bins.setdefault(int(b), {"n": 0, "vm": 0.0, "vn": 0, "fl": 0.0, "fn": 0})
                for field in ("n", "vm", "vn", "fl", "fn"):
                    agg[field] += e[field]
        table = [
            {"t": b, "n": a["n"], "vmax": round(a["vm"] / a["vn"], 1) if a["vn"] else None, "flow": round(a["fl"] / a["fn"], 1) if a["fn"] else None}
            for b, a in sorted(bins.items())
        ]
        week = rows[-7:]
        heat7 = sum(r["heat"] for r in week)
        hdd7 = sum(r["hdd"] or 0 for r in week)
        total7 = sum(r["kwh"] for r in week)
        cycles7 = sum(r["cycles"] for r in week)
        cyc_min7 = sum((r["cycle_min"] or 0) * r["cycles"] for r in week)
        cfg = self.config()
        kpis = {
            **self._house_load(every),
            "days": len(rows),
            "incl_dhw": not self.splits(),
            "today_kwh": rows[-1]["kwh"] if rows and rows[-1]["day"] == dt_util.as_local(dt_util.utcnow()).date().isoformat() else 0.0 if rows else None,
            "kwh_per_hdd_7": round(heat7 / hdd7, 2) if hdd7 >= 5 else None,
            "dhw_share_7": round(sum(r["dhw"] for r in week) / total7 * 100) if total7 > 1 else None,
            "cycles_per_day_7": round(cycles7 / len(week), 1) if week else None,
            "cycle_minutes_7": round(cyc_min7 / cycles7, 1) if cycles7 else None,
            "idle_share_14": self._idle_share(rows[-14:]),
            "short_min_7": sum(r["short_min"] for r in week),
            "dhw_temp_7": self._mean([r["dhw_t"] for r in week]),
            "dhw_target": next((r["dhw_target"] for r in reversed(rows) if r["dhw_target"] is not None), None),
            "circ_h_7": round(sum(r["circ_h"] for r in week) / len(week), 1) if week and cfg["dhw_circ"] else None,
            "charges_7": round(sum(r["charges"] for r in week) / len(week), 1) if week and (cfg["dhw_temp"] or cfg["state"]) else None,
            "special_7": self._special_sum(week),
        }
        live = self.live()
        hints = self._hints(rows, table, kpis, live)
        rooms = self._room_table(keys)
        diagnosis = self._diagnose(self._room_table(keys[-7:]))  # the comfort window: the last week
        recommendations = self._recommendations(rows, table, kpis, live, hints, diagnosis)
        apply = self._apply_info()
        for rec in recommendations:
            param = RECOMMENDS.get(rec["kind"])
            if param:
                rec["param"] = param
                low, high = self._limits(param)
                rec["limit"] = not low <= rec["suggest"] <= high  # the suggestion lies outside what may be written
                step = APPLY_PARAMS[param][0]
                rec["too_far"] = rec.get("current") is not None and abs(rec["suggest"] - rec["current"]) > step + 1e-9  # one step per 24 hours at most
                rec["can_apply"] = bool(apply["allowed"] and apply["writable"][param] and apply["cooldown"][param] <= 0 and not rec["limit"] and not rec["too_far"])
        return {
            "days": rows, "bins": table, "kpis": kpis, "live": live, "hints": hints,
            "recommendations": recommendations, "effects": self._effects(every), "apply": apply,
            "rooms": rooms, "diagnosis": diagnosis, "months": self._months(every), "anomalies": self._anomalies(),
            "markers": self._marker_effects(every), "dhw_profile": self._dhw_profile(keys), "balance_t": self._balance_point(every),
            "observed": self.observed(days), "electric": self.electric(days), "backtest": self._backtest(every), "hdd_year": self._hdd_year(every), "tasks": self._open_tasks(),
        }

    def set_task(self, task_id: str, state: str) -> None:
        if state == "clear":
            self._tasks.pop(task_id, None)
        else:
            self._tasks[task_id] = {"state": state, "until": dt_util.utcnow().timestamp() + 7 * 86400 if state == "later" else None}
        self._save()

    def _open_tasks(self) -> dict[str, dict[str, Any]]:
        """The marked to-dos; one set aside "for later" comes back after 7 days."""
        now = dt_util.utcnow().timestamp()
        return {k: v for k, v in self._tasks.items() if not (v.get("state") == "later" and (v.get("until") or 0) <= now)}

    def export_data(self) -> dict[str, Any]:
        return {"version": 1, "days": self._days, "markers": self._markers, "changes": self._changes, "tasks": self._tasks}

    def import_data(self, data: dict[str, Any]) -> int:
        """Take over exported days (and notes); the energy sums for the Energy dashboard are not touched."""
        import re

        days = data.get("days")
        if not isinstance(days, dict) or not days or len(days) > 800:
            raise ValueError("no days in the file")
        number = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)  # noqa: E731
        clean: dict[str, dict[str, Any]] = {}
        for key, day in days.items():
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", str(key)) or not isinstance(day, dict):
                raise ValueError(f"not a day: {key}")
            merged = {**_empty_day(), **day}
            for field, default in _empty_day().items():
                value = merged[field]
                if isinstance(default, dict):
                    if not isinstance(value, dict):
                        raise ValueError(f"{key}: {field} is not a table")
                elif not number(value) and not (value is None and field == "dhw_target"):
                    raise ValueError(f"{key}: {field} is not a number")
            shapes = {  # the tables of a day: what the report reads from every entry
                "bins": ("n", "vm", "vn", "fl", "fn"), "rooms": (), "obs": ("t", "o", "h", "n"), "el": ("wh", "peak"),
            }
            for field, names in shapes.items():
                for name, entry in merged[field].items():
                    if not isinstance(entry, dict) or not all(number(v) for v in entry.values()) or not all(number(entry.get(n)) for n in names) or (field == "bins" and not re.fullmatch(r"-?\d+", str(name))):
                        raise ValueError(f"{key}: {field} has a broken entry")
            if not all(number(v) for v in merged["special"].values()):
                raise ValueError(f"{key}: special has a broken entry")
            clean[key] = merged
        markers = [m for m in (data.get("markers") or []) if isinstance(m, dict) and all(isinstance(m.get(f), str) for f in ("id", "day", "text")) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", m["day"])][-30:]
        changes = [c for c in (data.get("changes") or []) if isinstance(c, dict) and isinstance(c.get("day"), str) and re.fullmatch(r"\d{4}-\d{2}-\d{2}", c["day"])][-60:]
        tasks = {k: v for k, v in (data.get("tasks") or {}).items() if isinstance(k, str) and isinstance(v, dict) and v.get("state") in ("done", "later", "wrong")} if isinstance(data.get("tasks"), dict) else {}
        self._days, self._markers, self._changes, self._tasks = clean, markers, changes, tasks
        self._save()
        return len(clean)

    def reset_room_data(self, entity_id: str | None = None) -> int:
        count = 0
        for day in self._days.values():
            rooms = day.get("rooms") or {}
            if entity_id is None and rooms:
                day["rooms"] = {}
                count += 1
            elif entity_id is not None and entity_id in rooms:
                del rooms[entity_id]
                count += 1
        self._dyn.pop(entity_id, None) if entity_id else self._dyn.clear()
        self._save()
        return count

    @staticmethod
    def _backtest(every: list[dict[str, Any]]) -> dict[str, Any] | None:
        """How well "consumption per degree day of the 4 weeks before" predicted each of the last weeks: the basis of the what-if
        and the forecast. Returns the weeks (predicted, actual) and the mean error."""
        today = dt_util.as_local(dt_util.utcnow()).date().isoformat()
        rows = [r for r in every if r["day"] < today]
        weeks = []
        end = len(rows)
        while end - 7 >= 28 and len(weeks) < 8:
            window, base = rows[end - 7:end], [r for r in rows[end - 35:end - 7] if (r["hdd"] or 0) >= 3 and r["heat"] > 0]
            hw, hb = sum(r["hdd"] or 0 for r in window), sum(r["hdd"] or 0 for r in base)
            actual = sum(r["heat"] for r in window)
            if len(base) >= 10 and hw >= 20 and hb > 0 and actual > 0:
                predicted = sum(r["heat"] for r in base) / hb * hw
                weeks.append({"from": window[0]["day"], "predicted": round(predicted), "actual": round(actual), "error": round((predicted - actual) / actual * 100)})
            end -= 7
        if not weeks:
            return None
        weeks.reverse()
        return {"weeks": weeks, "mean_error": round(sum(abs(w["error"]) for w in weeks) / len(weeks))}

    @staticmethod
    def _hdd_year(every: list[dict[str, Any]]) -> int | None:
        """Heating degree days of your own location over the last year (scaled up if a few days are missing); needs 330 days."""
        rows = [r["hdd"] for r in every[-365:] if r["hdd"] is not None]
        return round(sum(rows) * 365 / len(rows)) if len(rows) >= 330 else None

    def add_marker(self, text: str, day: str | None = None) -> None:
        local = dt_util.as_local(dt_util.utcnow()).date().isoformat()
        self._markers.append({"id": f"m{len(self._markers)}_{int(dt_util.utcnow().timestamp())}", "day": day or local, "text": text[:80]})
        self._markers = self._markers[-30:]
        self._save()

    def delete_marker(self, marker_id: str) -> bool:
        before = len(self._markers)
        self._markers = [m for m in self._markers if m["id"] != marker_id]
        self._save()
        return len(self._markers) != before

    def _marker_effects(self, every: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """For each marker: heating energy per degree day in the 14 days before and in the 14 days after."""
        from datetime import date, timedelta

        out = []
        for marker in self._markers:
            try:
                day = date.fromisoformat(marker["day"])
            except ValueError:
                continue
            before = [r for r in every if day - timedelta(days=14) <= date.fromisoformat(r["day"]) < day]
            after = [r for r in every if day < date.fromisoformat(r["day"]) <= day + timedelta(days=14)]
            hb, ha = sum(r["hdd"] or 0 for r in before), sum(r["hdd"] or 0 for r in after)
            entry = {**marker, "before": None, "after": None, "days_after": len(after), "t_before": self._mean([r["t"] for r in before]), "t_after": self._mean([r["t"] for r in after])}
            if hb >= 8 and ha >= 8:
                entry["before"] = round(sum(r["heat"] for r in before) / hb, 2)
                entry["after"] = round(sum(r["heat"] for r in after) / ha, 2)
            out.append(entry)
        return out

    def _dhw_profile(self, keys: list[str]) -> list[float]:
        """Minutes of hot water heating per hour of the day, summed over the days."""
        out = [0.0] * 24
        for key in keys:
            for hour, minutes in (self._days[key].get("dhw_h") or {}).items():
                out[int(hour)] += minutes
        return [round(v) for v in out]

    @staticmethod
    def _balance_point(every: list[dict[str, Any]]) -> float | None:
        """The outdoor temperature below which the house really starts to use heating energy: the best fit of
        "energy = a * (limit - outdoor temperature)" (only where it is positive) to the daily heating energy."""
        pts = [(r["t"], r["heat"]) for r in every if r["t"] is not None and r["heat"] is not None]
        if len(pts) < 30:
            return None
        best: tuple[float, float] | None = None
        for i in range(16, 41):
            limit = i / 2  # 8.0 ... 20.0
            xs = [max(0.0, limit - t) for t, _ in pts]
            denom = sum(x * x for x in xs)
            if denom <= 0 or sum(1 for x in xs if x > 0) < 10 or sum(1 for x in xs if x == 0) < 5:
                continue
            a = sum(x * y for x, (_, y) in zip(xs, pts)) / denom
            sse = sum((a * x - y) ** 2 for x, (_, y) in zip(xs, pts))
            if best is None or sse < best[1]:
                best = (limit, sse)
        return best[0] if best else None

    async def _async_notify(self, text: str) -> None:
        target = self.m.options.get(CONF_NOTIFY_SERVICE)
        if not target:
            return
        try:
            if target == NOTIFY_PERSISTENT:
                await self.hass.services.async_call("persistent_notification", "create", {"title": "Climate Assistant", "message": text, "notification_id": "climate_assistant_consumption"}, blocking=True)
            elif target.startswith("notify."):
                await self.hass.services.async_call("notify", target.split(".", 1)[1], {"title": "Climate Assistant", "message": text}, blocking=True)
        except Exception:  # noqa: BLE001 - a broken notification target must not stop the analysis
            _LOGGER.warning("Sending the consumption notification failed", exc_info=True)

    async def _async_check_outlier(self, local: datetime) -> None:
        """Once a morning: was yesterday's heating energy far above what the weather needed (a window open all night, a boiler fault)?"""
        from datetime import timedelta

        yesterday = (local.date() - timedelta(days=1)).isoformat()
        if self._outlier_day == yesterday or yesterday not in self._days:
            return
        rows = [self._row(k) for k in sorted(self._days)]
        row = next((r for r in rows if r["day"] == yesterday), None)
        base = [r for r in rows if r["day"] < yesterday and (r["hdd"] or 0) >= 3 and r["heat"] > 0][-28:]
        if row is None or (row["hdd"] or 0) < 4 or len(base) < 10:
            return
        expected = sum(r["heat"] for r in base) / sum(r["hdd"] for r in base) * row["hdd"]
        if row["heat"] > 1.5 * expected and row["heat"] - expected >= 8:
            self._outlier_day = yesterday
            self._save()
            de = str(self.hass.config.language or "").startswith("de")
            text = (f"Gestern wurden {row['heat']:.0f} kWh Heizenergie verbraucht, das Wetter hätte etwa {expected:.0f} kWh erwarten lassen. Ein Fenster über Nacht offen oder ein Fehler an der Heizung?" if de
                    else f"Yesterday {row['heat']:.0f} kWh of heating energy were used, the weather would have suggested about {expected:.0f} kWh. A window open overnight or a fault in the heating?")
            await self._async_notify(text)

    @staticmethod
    def _months(every: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Heating energy and degree days per calendar month (all stored days), to compare a month with the same month of the year before."""
        out: dict[str, dict[str, float]] = {}
        for r in every:
            m = out.setdefault(r["day"][:7], {"heat": 0.0, "kwh": 0.0, "hdd": 0.0, "days": 0})
            m["heat"] += r["heat"] or 0.0
            m["kwh"] += r["kwh"] or 0.0
            m["hdd"] += r["hdd"] or 0.0
            m["days"] += 1
        return [{"month": k, "heat": round(v["heat"], 1), "kwh": round(v["kwh"], 1), "hdd": round(v["hdd"], 1), "days": int(v["days"])} for k, v in sorted(out.items())]

    def _anomalies(self) -> list[dict[str, Any]]:
        """Rooms that behave clearly differently in the last 3 days than in the 14 days before: they heat up slower or the valve is open much more."""
        keys = sorted(self._days)
        recent, base = keys[-3:], keys[-17:-3]
        if len(recent) < 3 or len(base) < 7:
            return []

        def agg(day_keys, entity_id):
            a = {"vsum": 0.0, "vn": 0.0, "rise_k": 0.0, "rise_min": 0.0}
            for k in day_keys:
                e = self._days[k].get("rooms", {}).get(entity_id) or {}
                for f in a:
                    a[f] += e.get(f, 0.0)
            return a

        out = []
        for entity_id in self.m.entities:
            now, before = agg(recent, entity_id), agg(base, entity_id)
            if now["rise_min"] >= 30 and before["rise_min"] >= 120 and now["rise_k"] > 0 and before["rise_k"] > 0:
                r_now, r_before = now["rise_k"] / now["rise_min"] * 60, before["rise_k"] / before["rise_min"] * 60
                if r_now < 0.6 * r_before:
                    out.append({"entity_id": entity_id, "kind": "slower", "now": round(r_now, 2), "before": round(r_before, 2)})
            if now["vn"] >= 240 and before["vn"] >= 720:
                v_now, v_before = now["vsum"] / now["vn"], before["vsum"] / before["vn"]
                if v_now - v_before >= 25:
                    out.append({"entity_id": entity_id, "kind": "valve", "now": round(v_now), "before": round(v_before)})
        return out

    async def async_forecast(self) -> dict[str, Any] | None:
        """Tomorrow's temperatures from the weather entity (daily forecast), or None."""
        entity_id = self.m.options.get(CONF_WEATHER)
        if not entity_id:
            return None
        try:
            result = await self.hass.services.async_call("weather", "get_forecasts", {"entity_id": entity_id, "type": "daily"}, blocking=True, return_response=True)
        except Exception:  # noqa: BLE001 - a weather integration without a forecast is no error for the analysis
            return None
        days = ((result or {}).get(entity_id) or {}).get("forecast") or []
        tomorrow = (dt_util.as_local(dt_util.utcnow()) + timedelta(days=1)).date().isoformat()

        def local_day(value: Any) -> str:
            parsed = dt_util.parse_datetime(str(value))  # UTC time stamps are turned into the local day; one without a zone is local already
            return (dt_util.as_local(parsed) if parsed is not None and parsed.tzinfo else parsed).date().isoformat() if parsed is not None else str(value)[:10]

        for d in days:
            if local_day(d.get("datetime", "")) == tomorrow:
                high, low = d.get("temperature"), d.get("templow")
                if isinstance(high, (int, float)):
                    avg = (high + low) / 2 if isinstance(low, (int, float)) else float(high)
                    return {"day": tomorrow, "high": high, "low": low, "avg": round(avg, 1)}
        return None

    # ------------------------------------------------- applying a recommendation
    def apply_config(self) -> dict[str, Any]:
        raw = self.m.options.get(CONF_HEATING_APPLY) or {}
        limits = {}
        for param, (_, low, high) in APPLY_PARAMS.items():
            try:
                limits[param] = (float(raw.get(f"{param}_min", low)), float(raw.get(f"{param}_max", high)))
            except (TypeError, ValueError):
                limits[param] = (low, high)
        return {"allowed": bool(raw.get("allowed")), "limits": limits}

    def _limits(self, param: str) -> tuple[float, float]:
        """The allowed range of a value: the configured limits, narrowed by what the number entity itself accepts."""
        low, high = self.apply_config()["limits"][param]
        state = self._state(self.config()[param])
        if state is not None:
            entity_min, entity_max = state.attributes.get("min"), state.attributes.get("max")
            if isinstance(entity_min, (int, float)):
                low = max(low, float(entity_min))
            if isinstance(entity_max, (int, float)):
                high = min(high, float(entity_max))
        return low, high

    def _writable(self, param: str) -> bool:
        entity_id = self.config()[param]
        return bool(entity_id) and entity_id.split(".")[0] == "number" and self._number(entity_id) is not None

    def _apply_info(self) -> dict[str, Any]:
        cfg = self.apply_config()
        now = dt_util.utcnow().timestamp()
        return {
            "allowed": cfg["allowed"],
            "limits": {p: list(v) for p, v in cfg["limits"].items()},
            "writable": {p: self._writable(p) for p in APPLY_PARAMS},
            "base": dict(self._base),
            "cooldown": {p: round(max(0.0, APPLY_COOLDOWN - (now - self._applied.get(p, 0))) / 3600, 1) if p in self._applied else 0.0 for p in APPLY_PARAMS},
        }

    async def _write(self, param: str, value: float) -> None:
        entity_id = self.config()[param]
        await self.hass.services.async_call("number", "set_value", {"entity_id": entity_id, "value": value}, blocking=True)

    async def async_apply(self, param: str, value: float) -> None:
        """Write a value that the heating page currently recommends (and nothing else) to the boiler's number entity."""
        cfg = self.apply_config()
        if not cfg["allowed"]:
            raise HomeAssistantError("Applying recommendations is not allowed (Settings > Heating)")
        if param not in APPLY_PARAMS or not self._writable(param):
            raise HomeAssistantError(f"{param} is not set up as a number entity that can be written")
        recommended = next((r for r in self.report()["recommendations"] if RECOMMENDS.get(r["kind"]) == param and abs(r["suggest"] - value) < 1e-6), None)
        if recommended is None:
            raise HomeAssistantError("This is not a current recommendation")
        entity_id = self.config()[param]
        current = self._number(entity_id)
        step, _, _ = APPLY_PARAMS[param]
        low, high = self._limits(param)
        if not low <= value <= high:
            raise HomeAssistantError(f"{value} is outside the allowed range {low} to {high}")
        if abs(value - current) > step + 1e-9:
            raise HomeAssistantError(f"The change is larger than {step} in one go")
        if dt_util.utcnow().timestamp() - self._applied.get(param, 0) < APPLY_COOLDOWN:
            raise HomeAssistantError("This value was already changed in the last 24 hours")
        self._base.setdefault(param, current)
        await self._write(param, value)
        self._applied[param] = dt_util.utcnow().timestamp()
        self._applied_value[param] = value
        self._save()
        self.m._event(None, "heating_apply", param=param, old=current, new=value)

    async def async_reset(self) -> dict[str, float]:
        """Put the values back that were there before the first applied recommendation."""
        restored: dict[str, float] = {}
        for param, base in list(self._base.items()):
            if not self._writable(param):
                continue
            now = self._number(self.config()[param])
            mine = self._applied_value.get(param)
            if mine is not None and now is not None and abs(now - mine) > 1e-6:
                continue  # changed by hand since: those are the user's values now, do not overwrite them
            await self._write(param, base)
            self.m._event(None, "heating_reset", param=param, old=now, new=base)
            restored[param] = base
        for param in list(self._base):
            if self._writable(param) or param in restored:
                self._base.pop(param, None)  # (a value whose entity is unavailable right now keeps its original: it can still be restored later)
        self._applied_value.clear()  # (the 24 hour pause after an applied value stays: apply, reset, apply must not get around it)
        self._save()
        return restored

    # ------------------------------------------------------- recommendations
    @staticmethod
    def _recommendations(rows, table, kpis, live, hints, diagnosis=None) -> list[dict[str, Any]]:
        """Concrete suggestions with a value and the reasons. Comfort comes first: nothing is suggested to lower while rooms
        were short of heat, and with too little data nothing is suggested at all. They are suggestions for you to try."""
        heating_days = len([r for r in rows if (r["hdd"] or 0) > 0 and r["kwh"] > 0])
        out: list[dict[str, Any]] = []
        confidence = "low" if heating_days < 14 else "medium" if heating_days < 28 else "high"
        short = kpis.get("short_min_7") or 0
        comfort_ok, comfort_bad = short <= 30, short >= 120
        if heating_days < 7:
            return [{"kind": "collecting", "days": heating_days, "need": 7}]
        cold = [b for b in table if b["t"] < 15 and b["vmax"] is not None and b["n"] >= 12]
        samples = sum(b["n"] for b in cold)
        vmax = sum(b["vmax"] * b["n"] for b in cold) / samples if samples >= 36 else None
        curve = live.get("curve")
        diagnosis = diagnosis or {"kind": "none", "rooms": []}
        if diagnosis["kind"] == "single":
            # only a few rooms are short of heat: a higher curve for the whole house would be wasted, the radiators are to be checked
            out.append({"kind": "rooms_tip", "rooms": diagnosis["rooms"], "hours": diagnosis["hours"], "confidence": confidence})
        if curve is not None and vmax is not None:
            if comfort_bad and diagnosis["kind"] == "house":
                out.append({"kind": "curve_up", "current": curve, "suggest": round(curve + 0.05, 2), "short": short, "confidence": confidence})
            elif comfort_ok and vmax < 60:
                step = 0.10 if vmax < 40 else 0.05
                suggest = round(max(0.6, curve - step), 2)
                if suggest < curve:
                    out.append({"kind": "curve_down", "current": curve, "suggest": suggest, "vmax": round(vmax), "short": short, "confidence": confidence})
        limit = next((h for h in hints if h["kind"] == "limit"), None)
        cutoff = live.get("cutoff")
        if limit is not None and cutoff is not None and cutoff > 16 and comfort_ok:
            out.append({"kind": "cutoff_down", "current": cutoff, "suggest": 16.0, "days": limit["days"], "kwh": limit["kwh"], "confidence": confidence})
        for kind in ("cycles", "idle"):
            hint = next((h for h in hints if h["kind"] == kind), None)
            if hint is not None:
                out.append({"kind": f"{kind}_tip", **{k: v for k, v in hint.items() if k != "kind"}, "confidence": confidence})
        circ = next((h for h in hints if h["kind"] == "circ"), None)
        if circ is not None:
            out.append({"kind": "circ_tip", "hours": circ["hours"], "confidence": confidence})
        return out

    def _effects(self, every: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """For each change of the heating curve or the cut-off: gas per degree day in the week before and in the following weeks."""
        from datetime import date, timedelta

        out = []
        for change in self._changes[-6:]:
            try:
                day = date.fromisoformat(change["day"])
            except ValueError:
                continue
            before = [r for r in every if day - timedelta(days=7) <= date.fromisoformat(r["day"]) < day]
            after = [r for r in every if day < date.fromisoformat(r["day"]) <= day + timedelta(days=14)]
            hb, ha = sum(r["hdd"] or 0 for r in before), sum(r["hdd"] or 0 for r in after)
            entry = {**change, "before": None, "after": None, "days_after": len(after), "t_before": self._mean([r["t"] for r in before]), "t_after": self._mean([r["t"] for r in after])}
            if hb >= 5 and ha >= 5:
                entry["before"] = round(sum(r["heat"] for r in before) / hb, 2)
                entry["after"] = round(sum(r["heat"] for r in after) / ha, 2)
            out.append(entry)
        return out

    DESIGN_DELTA = 32.0  # K: 20 °C inside, -12 °C outside (the usual design point)

    def _house_load(self, every: list[dict[str, Any]]) -> dict[str, Any]:
        """The heat load of the whole house as it was measured: heating energy per degree day, turned into watts per kelvin and
        into the load at the design point. Only with enough cold days; the energy counts at the efficiency of the generator
        (gas boiler about 0.9, heat pump about 3 times the electricity), so it is an estimate, with sun and inner gains inside."""
        rows = [r for r in every[-42:] if r["hdd"] is not None and r["hdd"] >= 3 and r["heat"] > 0]
        hdd = sum(r["hdd"] for r in rows)
        out: dict[str, Any] = {"house_w_per_k": None, "house_design_w": None, "house_days": len(rows), "house_incl_dhw": not self.splits()}
        if len(rows) < 7 or hdd < 50:
            return out
        factor = {"gas": 0.9, "heatpump": 3.0}.get(self.heating_type(), 1.0)
        per_k = sum(r["heat"] for r in rows) / hdd * factor * 1000 / 24
        out["house_w_per_k"] = round(per_k)
        out["house_design_w"] = round(per_k * self.DESIGN_DELTA / 10) * 10
        return out

    @staticmethod
    def _mean(values: list[float | None]) -> float | None:
        known = [v for v in values if v is not None]
        return round(sum(known) / len(known), 1) if known else None

    @staticmethod
    def _special_sum(rows: list[dict[str, Any]]) -> dict[str, float]:
        out: dict[str, float] = {}
        for r in rows:
            for key, minutes in r["special"].items():
                out[key] = round(out.get(key, 0) + minutes, 1)
        return out

    @staticmethod
    def _idle_share(rows: list[dict[str, Any]]) -> float | None:
        heat = sum(r["heat_min"] for r in rows)
        return round(sum(r["idle_min"] for r in rows) / heat * 100) if heat >= 120 else None

    @staticmethod
    def _hints(rows, table, kpis, live) -> list[dict[str, Any]]:
        """Observations, not instructions: what the data suggests about the heating curve, the cut-off and the cycling."""
        hints: list[dict[str, Any]] = []
        mild = [b for b in table if 4 <= b["t"] < 14 and b["vmax"] is not None]
        samples = sum(b["n"] for b in mild)
        if samples >= 24:  # at least two hours of data in mild weather
            vmax = sum(b["vmax"] * b["n"] for b in mild) / samples
            flows = [b for b in mild if b["flow"] is not None]
            flow = sum(b["flow"] * b["n"] for b in flows) / sum(b["n"] for b in flows) if flows else None
            if vmax < 50:
                hints.append({"kind": "mild_valves", "vmax": round(vmax), "flow": None if flow is None else round(flow)})
        idle = kpis["idle_share_14"]
        if idle is not None and idle >= 10:
            hints.append({"kind": "idle", "share": idle})
        perday, minutes = kpis["cycles_per_day_7"], kpis["cycle_minutes_7"]
        if perday is not None and minutes is not None and perday >= 25 and minutes < 10:
            hints.append({"kind": "cycles", "perday": perday, "minutes": minutes})
        circ = kpis.get("circ_h_7")
        if circ is not None and circ >= 12:
            hints.append({"kind": "circ", "hours": circ})
        charges = kpis.get("charges_7")
        if charges is not None and charges >= 10:
            hints.append({"kind": "charges", "perday": charges})
        warm = [r for r in rows[-14:] if r["t"] is not None and r["t"] >= HEATING_LIMIT and r["heat"] > 3]
        if len(warm) >= 2:
            hints.append({"kind": "limit", "days": len(warm), "kwh": round(sum(r["heat"] for r in warm)), "cutoff": live.get("cutoff")})
        return hints


# ----------------------------------------------------------- recognising entities
_RULES: dict[str, dict[str, Any]] = {
    "outdoor": {"domains": ("sensor",), "any": ("outdoor", "outside", "aussen", "außen"), "none": ("min", "cutoff", "threshold", "setpoint", "forecast")},
    "flow": {"domains": ("sensor",), "any": ("flow_temp", "flow temp", "vorlauf"), "none": ("min", "desired", "target", "setpoint", "return", "ruecklauf", "rücklauf", "cooling")},
    "return": {"domains": ("sensor",), "any": ("return_temp", "return temp", "return_flow", "return flow", "ruecklauf", "rücklauf"), "none": ("min", "desired", "target", "setpoint", "cooling")},
    "state": {"domains": ("sensor",), "any": ("state", "zustand", "status"), "none": ("cooling", "water", "battery", "error", "pressure", "zone", "ventilation"),
              "prefer": ("energy_manager", "energy manager")},  # the state of the whole boiler (heating / hot water), not of one circuit
    "curve": {"domains": ("number", "sensor"), "any": ("curve", "kurve"), "none": ()},
    "cutoff": {"domains": ("number", "sensor"), "any": ("cutoff", "cut_off", "cut off", "threshold", "abschalt"), "none": ("cooling", "hot_water", "hotwater", "dhw")},
    "min_flow": {"domains": ("number", "sensor"), "any": ("min_flow", "min flow", "minimum_flow", "minimum flow", "min_vorlauf", "min. vorlauf"), "none": ()},
    "gas": {"domains": ("sensor",), "any": ("gas",), "none": ("price", "cost", "preis")},
    "dhw_temp": {"domains": ("sensor",), "any": ("tank_temp", "tank temp", "storage_temp", "storage temp", "speicher temp", "dhw_temp", "hot_water_temp", "hot water temp"),
                 "none": ("target", "desired", "ziel", "setpoint", "legionella", "special")},
    "dhw_target": {"domains": ("sensor", "number"), "any": ("target", "desired", "ziel", "setpoint"), "need": ("tank", "storage", "speicher", "dhw", "hot_water", "hot water", "domestic"),
                   "none": ("legionella", "circulation", "min_flow", "flow_temp")},
    "dhw_special": {"domains": ("sensor",), "any": ("special_function", "special function", "sonderfunktion"), "none": ()},
    "dhw_circ": {"domains": ("binary_sensor", "sensor", "switch"), "any": ("circulat", "zirkulation"), "none": ("pressure",)},
    "dhw_active": {"domains": ("binary_sensor", "sensor"), "any": ("domestic_hot_water", "domestic hot water", "warmwasser"),
                   "none": ("temp", "target", "desired", "ziel", "circulat", "zirkulation", "special", "sonder", "legionella", "energy", "mode", "betriebsart", "setpoint", "cop", "tank", "storage", "speicher", "pressure")},
}


def suggest_heating(rows: list[dict[str, Any]]) -> dict[str, str]:
    """Which entity of an integration is the outdoor temperature, flow temperature ... ? ``rows`` describe the entities
    (entity_id, name, device_class, unit); the best match per role wins (circuit 0 / the shortest name first)."""
    found: dict[str, str] = {}
    for role, rule in _RULES.items():
        best: tuple[int, int, int, str] | None = None
        for row in rows:
            entity_id = row["entity_id"]
            if entity_id.split(".")[0] not in rule["domains"]:
                continue
            text = f"{entity_id} {row.get('name') or ''}".lower().replace("-", "_")
            if not any(w in text for w in rule["any"]) or any(w in text for w in rule["none"]):
                continue
            if rule.get("need") and not any(w in text for w in rule["need"]):
                continue
            if role in ("outdoor", "flow", "return") and row.get("device_class") not in (None, "temperature") and row.get("unit") not in ("°C", "°F"):
                continue
            score = (0 if any(t in text for t in rule.get("prefer", ())) else 1,
                     0 if any(t in text for t in ("circuit_0", "circuit 0", "zone_1", "zone 1")) else 1, len(entity_id), entity_id)
            if best is None or score < best:
                best = score
        if best is not None:
            found[role] = best[3]
    return found


def heating_candidates(hass: HomeAssistant, keep: str | None = None) -> list[dict[str, Any]]:
    """The integrations that provide entities looking like a heating system, each with what could be taken from it."""
    from homeassistant.helpers import entity_registry as er

    registry = er.async_get(hass)
    out = []
    for entry in hass.config_entries.async_entries():
        rows = []
        for ent in er.async_entries_for_config_entry(registry, entry.entry_id):
            if ent.disabled_by is not None:
                continue
            state = hass.states.get(ent.entity_id)
            rows.append({
                "entity_id": ent.entity_id,
                "name": (state.name if state is not None else None) or ent.name or ent.original_name,
                "device_class": ent.device_class or ent.original_device_class,
                "unit": ent.unit_of_measurement,
            })
        found = suggest_heating(rows)
        found.pop("gas", None)  # the gas meter is usually your own, not the boiler's
        if len(found) >= 2 or entry.entry_id == keep:  # the integration chosen before stays in the list
            ids = sorted(r["entity_id"] for r in rows if r["entity_id"].split(".")[0] in ("sensor", "binary_sensor", "number"))
            out.append({"entry_id": entry.entry_id, "title": entry.title, "domain": entry.domain, "suggest": found, "entities": ids})
    return sorted(out, key=lambda c: (-len(c["suggest"]), c["title"].lower()))
