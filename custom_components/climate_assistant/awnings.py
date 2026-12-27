"""Awnings: safety first (wind, rain), then sun and temperature.

Wind: above the limit for a set time the awning retracts at once, whatever else is going on (also after a manual move),
and stays in for a set time. Rain: it retracts and stays in for a while. Sun: while the sun is in the awning's azimuth
range, high enough, and it is warm (and bright / the room warm, if those sensors are set) the awning extends; when
the conditions are gone for a while it retracts again. A manual move pauses the sun automation (not the wind).
Everything is optional and per awning; without awnings configured nothing happens.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from homeassistant.components.cover import CoverEntityFeature
from homeassistant.util import dt as dt_util

from .const import CONF_AWNINGS

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)

DEFAULT_AWNING: dict[str, Any] = {
    "azimuth": 180, "range": 80, "min_elevation": 20, "min_outdoor": 18, "lux_min": 20000, "indoor_min": 24,
    "out_position": 100, "in_position": 0, "sun_delay": 5, "retract_delay": 15, "manual_pause": 120,
    "wind_limit": 40, "wind_duration": 1, "wind_hold": 30, "rain_threshold": None, "rain_hold": 30,
}
_UNKNOWN = ("unknown", "unavailable", None, "")
_SETTLE = 90  # seconds after our own command before a different position counts as manual
_TOLERANCE = 5
_ON = ("on", "true", "1", "rain", "raining", "rainy", "pouring", "wet", "ein")
_SPEED = {"m/s": 3.6, "mph": 1.609344, "kn": 1.852, "kt": 1.852, "km/h": 1.0}  # to km/h


class AwningController:
    """Moves the configured awnings."""

    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass = manager.hass
        self._now = None
        self._want: dict[str, tuple[bool, float]] = {}

    def ids(self) -> list[str]:
        return list(self.m.options.get(CONF_AWNINGS, {}))

    def cfg(self, entity_id: str) -> dict[str, Any]:
        stored = {k: v for k, v in self.m.options.get(CONF_AWNINGS, {}).get(entity_id, {}).items() if v not in (None, "")}
        return {**DEFAULT_AWNING, **stored}

    def _st(self, entity_id: str) -> dict[str, Any]:
        return self.m._data.setdefault("awnings", {}).setdefault(entity_id, {})

    def watched(self) -> list[str]:
        """The wind and rain sensors: a gust must not wait for the next minute."""
        out: list[str] = []
        for entity_id in self.ids():
            cfg = self.cfg(entity_id)
            out += [cfg[k] for k in ("wind_sensor", "rain_sensor") if cfg.get(k)]
        return out

    # ---------------------------------------------------------------- readings
    def _number(self, entity_id: str | None) -> float | None:
        state = self.hass.states.get(entity_id) if entity_id else None
        if state is None or state.state in _UNKNOWN:
            return None
        try:
            return float(state.state)
        except ValueError:
            return None

    def wind_kmh(self, entity_id: str) -> float | None:
        sensor = self.cfg(entity_id).get("wind_sensor")
        value = self._number(sensor)
        if value is None:
            return None
        unit = str(self.hass.states.get(sensor).attributes.get("unit_of_measurement") or "km/h").lower()
        return value * _SPEED.get(unit, 1.0)

    def raining(self, entity_id: str) -> bool:
        cfg = self.cfg(entity_id)
        state = self.hass.states.get(cfg.get("rain_sensor")) if cfg.get("rain_sensor") else None
        if state is None or state.state in _UNKNOWN:
            return False
        if str(state.state).lower() in _ON:
            return True
        threshold = cfg.get("rain_threshold")
        value = self._number(cfg["rain_sensor"])
        return threshold not in (None, "") and value is not None and value > float(threshold)

    def sun_hits(self, entity_id: str) -> bool:
        cfg = self.cfg(entity_id)
        sun = self.m.covers.sun()
        if sun is None:
            return False
        elevation, azimuth = sun
        if elevation < float(cfg["min_elevation"]):
            return False
        offset = (azimuth - float(cfg["azimuth"]) + 540) % 360 - 180
        return abs(offset) <= float(cfg["range"])

    def sun_conditions(self, entity_id: str) -> bool:
        """Warm, bright and (if set) a warm room enough to extend; not needed to stay out."""
        cfg = self.cfg(entity_id)
        outdoor = self._number(cfg.get("outdoor_sensor")) if cfg.get("outdoor_sensor") else self.m.covers.outdoor_temperature()
        if outdoor is not None and outdoor < float(cfg["min_outdoor"]):
            return False
        lux = self._number(cfg.get("lux_sensor"))
        if lux is not None and lux < float(cfg["lux_min"]):
            return False
        indoor = self._number(cfg.get("indoor_sensor"))
        return not (indoor is not None and indoor < float(cfg["indoor_min"]))

    # ----------------------------------------------------------------- moving
    async def _move(self, entity_id: str, position: float, kind: str, **data: Any) -> None:
        state = self.hass.states.get(entity_id)
        if state is None:
            return
        position = max(0, min(100, round(position)))
        st = self._st(entity_id)
        if (state.attributes.get("supported_features") or 0) & CoverEntityFeature.SET_POSITION:
            service, payload = "set_cover_position", {"entity_id": entity_id, "position": position}
        elif position <= 50:
            service, payload = "close_cover", {"entity_id": entity_id}
            position = 0
        else:
            service, payload = "open_cover", {"entity_id": entity_id}
            position = 100
        st["cmd"], st["cmd_ts"] = float(position), (self._now or dt_util.utcnow()).timestamp()
        self.m._save()
        self.m._event(entity_id, kind, position=position, **data)
        try:
            await self.hass.services.async_call("cover", service, payload, blocking=True)
        except Exception as err:  # noqa: BLE001
            self.m._event(entity_id, "error", service=f"cover.{service}", error=str(err))

    # --------------------------------------------------------------- the rules
    async def async_evaluate(self, now=None) -> None:
        now = now or dt_util.utcnow()
        self._now = now
        try:
            for entity_id in self.ids():
                try:
                    await self._async_one(entity_id, now)
                except Exception:  # noqa: BLE001 - one broken awning must not stop the others
                    _LOGGER.exception("Evaluating %s failed", entity_id)
        finally:
            self._now = None

    def _retracted(self, entity_id: str, position: float, cfg: dict[str, Any]) -> bool:
        return position <= float(cfg["in_position"]) + _TOLERANCE

    async def _async_one(self, entity_id: str, now) -> None:
        ts = now.timestamp()
        cfg, st = self.cfg(entity_id), self._st(entity_id)
        position = self.m.covers.position(entity_id)
        if position is None:
            return
        # wind and rain come first, whatever else is going on (a move under way, a manual pause, a manual move just made)
        wind = self.wind_kmh(entity_id)
        if wind is not None and wind > float(cfg["wind_limit"]):
            st.setdefault("wind_since", ts)
            if ts - st["wind_since"] >= float(cfg["wind_duration"]) * 60:
                st["lock_until"], st["lock_kind"] = max(st.get("lock_until", 0), ts + float(cfg["wind_hold"]) * 60), "wind"
        else:
            st.pop("wind_since", None)
        if self.raining(entity_id):
            st["lock_until"], st["lock_kind"] = max(st.get("lock_until", 0), ts + float(cfg["rain_hold"]) * 60), st.get("lock_kind") or "rain"
        if ts < st.get("lock_until", 0):
            st["mode"] = None  # no sun state is kept while locked (it is decided afresh when the lock ends)
            if not self._retracted(entity_id, position, cfg):
                if ts - st.get("lock_cmd", 0) > 60:
                    st["lock_cmd"] = ts
                    await self._move(entity_id, float(cfg["in_position"]), f"awning_{st.get('lock_kind', 'wind')}", wind=round(wind) if wind is not None else None)
            else:
                st.pop("cmd", None)  # it stands where it should: an earlier command must not look like a manual move later
            self._want.pop(entity_id, None)
            return
        if self.m.covers._moving(entity_id):
            return
        cmd = st.get("cmd")
        if not self.m.covers.starting and cmd is not None and ts - st.get("cmd_ts", 0) > _SETTLE and abs(position - cmd) > _TOLERANCE:
            for key in ("mode", "cmd"):
                st.pop(key, None)
            st["manual_until"] = ts + int(cfg["manual_pause"]) * 60
            self.m._save()
            self.m._event(entity_id, "awning_manual", position=round(position), minutes=int(cfg["manual_pause"]))
            return
        st.pop("lock_kind", None)
        if ts < st.get("manual_until", 0):
            self._want.pop(entity_id, None)  # the delays start afresh after the pause
            return
        # sun: extend when it hits and the conditions hold for a while, retract when they are gone for a while
        out = st.get("mode") == "out"
        wanted = self.sun_hits(entity_id) and (out or self.sun_conditions(entity_id))
        last, since = self._want.get(entity_id, (wanted, ts))
        if wanted != last:
            since = ts
        self._want[entity_id] = (wanted, since)
        if not out:
            if wanted and ts - since >= float(cfg["sun_delay"]) * 60 and position < float(cfg["out_position"]) - _TOLERANCE:
                st["mode"] = "out"
                await self._move(entity_id, float(cfg["out_position"]), "awning_out")
        elif not wanted and ts - since >= float(cfg["retract_delay"]) * 60:
            st["mode"] = None
            await self._move(entity_id, float(cfg["in_position"]), "awning_in")

    def snapshot(self) -> list[dict[str, Any]]:
        now_ts = (self._now or dt_util.utcnow()).timestamp()
        out = []
        for entity_id in self.ids():
            st = self._st(entity_id)
            mode = "locked" if now_ts < st.get("lock_until", 0) else st.get("mode") or ("manual" if now_ts < st.get("manual_until", 0) else "")
            out.append({"entity_id": entity_id, "mode": mode, "lock": st.get("lock_kind") if mode == "locked" else None,
                        "position": self.m.covers.position(entity_id), "wind": self.wind_kmh(entity_id), "raining": self.raining(entity_id)})
        return out
