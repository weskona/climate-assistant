"""Things that need attention: a thermostat that is offline or takes no commands, a low battery, a radiator that stays cold.

The monitor looks once a minute. A condition has to last a while before it counts as a problem (a short radio gap is
no problem), a problem is written to the log, fired as an event and, if a notification target is set, sent there.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import TYPE_CHECKING, Any

from homeassistant.const import STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from .const import CONF_NOTIFY_SERVICE, CONF_WINDOW_ALERT, DEV_FILTER_HOURS, NOTIFY_PERSISTENT

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = (STATE_UNKNOWN, STATE_UNAVAILABLE, "", None)

# seconds a condition has to last before it is a problem
GRACE = {"offline": 600, "no_response": 600, "battery": 0, "cold": 0, "window": 0, "filter": 0, "mould": 4 * 3600, "co2": 20 * 60}  # (a window waits for its own setting)
CO2_ALERT = 1400.0  # ppm: stale air for a while is a problem ...
CO2_CLEAR = 1200.0  # ... and ends below this
HUM_MOULD = 70.0  # percent relative humidity: above this for hours a room is at risk of mould
HUM_MOULD_CLEAR = 65.0  # ... and the warning ends below this
COLD_VALVE = 90.0  # percent: "valve fully open"
COLD_SECONDS = 45 * 60  # fully open for so long ...
COLD_RISE = 0.3  # ... and the room did not get warmer by this much ...
COLD_GAP = 1.0  # ... although it is this much below the wish: the radiator stays cold

TEXTS = {
    "de": {
        "offline": "{name} ist nicht erreichbar.",
        "no_response": "{name} nimmt keine Befehle an.",
        "battery": "{name}: Batterie schwach{level}.",
        "cold": "{name}: Das Ventil ist seit {minutes} min voll offen, aber der Raum wird nicht wärmer. Heizkörper kalt (Kessel, Pumpe, Ventil)?",
        "window": "{name}: Ein Fenster ist seit {minutes} min offen, die Heizung pausiert.",
        "filter": "{name}: Der Filter sollte gereinigt werden ({hours} Betriebsstunden seit der letzten Reinigung).",
        "co2": "{name}: Die Luft ist verbraucht (CO₂ {co2} ppm seit {minutes} min). Bitte lüften.",
        "mould": "{name}: Die Luftfeuchte liegt seit {minutes} min bei {humidity} % – Schimmelgefahr. Lüften oder gezielt heizen.",
    },
    "en": {
        "offline": "{name} is not reachable.",
        "no_response": "{name} does not accept commands.",
        "battery": "{name}: battery low{level}.",
        "cold": "{name}: the valve has been fully open for {minutes} min but the room is not getting warmer. Radiator cold (boiler, pump, valve)?",
        "window": "{name}: a window has been open for {minutes} min, heating is paused.",
        "filter": "{name}: the filter should be cleaned ({hours} operating hours since it was last cleaned).",
        "co2": "{name}: the air is stale (CO2 {co2} ppm for {minutes} min). Please air the room.",
        "mould": "{name}: the humidity has been {humidity} % for {minutes} min – risk of mould. Air the room or heat it.",
    },
}


class ProblemMonitor:
    """Detects, remembers and announces problems of the controlled devices."""

    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass: HomeAssistant = manager.hass
        self._seen: dict[tuple[str, str], dict[str, Any]] = {}  # (device, kind) -> since, declared, detail
        self._started = dt_util.utcnow()
        self._hot: dict[str, tuple[datetime, float]] = {}  # device -> (valve fully open since, room temperature then)

    # ------------------------------------------------------------- detection
    def _cold(self, entity_id: str, now: datetime) -> dict[str, Any] | None:
        m = self.m
        dev = m._dev(entity_id)
        valve = m.valve_position(entity_id)
        room = m._current_temperature(entity_id)
        target = dev.get("target")
        if (
            valve is None or valve < COLD_VALVE or room is None or target is None
            or m.summer or dev.get("paused") or dev.get("mode") == "off" or float(target) - room < COLD_GAP
        ):
            self._hot.pop(entity_id, None)
            return None
        since, start = self._hot.setdefault(entity_id, (now, room))
        if room - start >= COLD_RISE:  # it is getting warmer: start counting again
            self._hot[entity_id] = (now, room)
            return None
        seconds = (now - since).total_seconds()
        return {"minutes": int(seconds // 60)} if seconds >= COLD_SECONDS else None

    def _conditions(self, now: datetime) -> dict[tuple[str, str], dict[str, Any]]:
        out: dict[tuple[str, str], dict[str, Any]] = {}
        alert = self._window_alert()
        for gone in [e for e in self._hot if e not in self.m.entities]:
            self._hot.pop(gone, None)  # a device taken out of the settings
        mould_areas: set[str] = set()
        co2_areas: set[str] = set()
        for entity_id in self.m.entities:
            state = self.hass.states.get(entity_id)
            if state is None or state.state in _UNKNOWN:
                self._hot.pop(entity_id, None)
                if not self.m._cooling_only_idle(entity_id):  # a cooling-only air conditioner that is left alone (winter) may well be dead: nobody needs it
                    out[(entity_id, "offline")] = {}
                continue
            if entity_id in self.m._retry_count:
                out[(entity_id, "no_response")] = {}
            if self.m.battery_low(entity_id):
                out[(entity_id, "battery")] = {"level": self.m.battery_level(entity_id)}
            if (cold := self._cold(entity_id, now)) is not None:
                out[(entity_id, "cold")] = cold
            if alert and not self.m.summer and self.m._dev(entity_id).get("paused") and self.m.window_open(entity_id):
                out[(entity_id, "window")] = {}
            if (mould := self._mould(entity_id, mould_areas)) is not None:
                out[(entity_id, "mould")] = mould
            if (co2 := self._co2(entity_id, co2_areas)) is not None:
                out[(entity_id, "co2")] = co2
            limit = self.m.device_cfg(entity_id).get(DEV_FILTER_HOURS)
            if limit not in (None, "", 0) and self.m.device_type(entity_id) == "ac" and self.m.filter_minutes(entity_id) >= float(limit) * 60:
                out[(entity_id, "filter")] = {"hours": round(self.m.filter_minutes(entity_id) / 60)}
        return out

    def _mould(self, entity_id: str, areas: set[str]) -> dict[str, Any] | None:
        """Humid for hours: the room is at risk of mould. One warning per room (its first device), it ends below HUM_MOULD_CLEAR."""
        key = self.m._entity_area.get(entity_id) or entity_id
        if key in areas:
            return None
        humidity = self.m.humidity(entity_id)
        if humidity is None:
            return None
        limit = HUM_MOULD_CLEAR if (entity_id, "mould") in self._seen else HUM_MOULD  # hysteresis: once reported it stays until clearly dry
        if humidity < limit:
            return None
        areas.add(key)
        return {"humidity": round(humidity), "minutes": 0}  # (the minutes are filled in when it is evaluated)

    def _co2(self, entity_id: str, areas: set[str]) -> dict[str, Any] | None:
        """Stale air for a while (CO2 sensor): one warning per room, it ends below CO2_CLEAR."""
        key = self.m._entity_area.get(entity_id) or entity_id
        if key in areas:
            return None
        ppm = self.m.co2(entity_id)
        if ppm is None or ppm < (CO2_CLEAR if (entity_id, "co2") in self._seen else CO2_ALERT):
            return None
        areas.add(key)
        return {"co2": round(ppm), "minutes": 0}

    def _window_alert(self) -> int:
        """Minutes a window may stay open before it is reported; 0 = off."""
        try:
            return max(0, int(self.m.options.get(CONF_WINDOW_ALERT) or 0))
        except (TypeError, ValueError):
            return 0

    # --------------------------------------------------------------- results
    def active(self) -> list[dict[str, Any]]:
        """The problems that are declared (they lasted long enough), for the panel and the binary sensor."""
        rows = []
        for (entity_id, kind), entry in self._seen.items():
            if entry["declared"]:
                rows.append({"entity_id": entity_id, "kind": kind, "since": entry["since"].isoformat(), **entry["detail"]})
        return sorted(rows, key=lambda r: (r["since"], r["entity_id"]))

    def text(self, entity_id: str, kind: str, detail: dict[str, Any]) -> str:
        language = "de" if str(self.hass.config.language).startswith("de") else "en"
        state = self.hass.states.get(entity_id)
        level = detail.get("level")
        return TEXTS[language][kind].format(
            name=state.name if state else entity_id,
            level=f" ({level:.0f} %)" if isinstance(level, (int, float)) else "",
            minutes=detail.get("minutes", 0),
            humidity=detail.get("humidity", 0),
            co2=detail.get("co2", 0),
            hours=detail.get("hours", 0),
        )

    async def async_evaluate(self, now: datetime) -> bool:
        """Look at all devices; True if a problem appeared or disappeared."""
        current = self._conditions(now)
        changed = False
        for key, detail in current.items():
            entry = self._seen.get(key)
            if entry is None:
                entry = self._seen[key] = {"since": now, "declared": False, "detail": detail}
            entry["detail"] = detail
            grace = self._window_alert() * 60 if key[1] == "window" else GRACE[key[1]]
            if key[1] in ("window", "mould", "co2"):
                detail["minutes"] = int((now - entry["since"]).total_seconds() // 60)
            if not entry["declared"] and (now - entry["since"]).total_seconds() >= grace:
                entry["declared"] = True
                changed = True
                await self._announce(key, entry, True)
        for key in [k for k in self._seen if k not in current]:
            entry = self._seen.pop(key)
            if entry["declared"]:
                changed = True
                await self._announce(key, entry, False)
        return changed

    # ---------------------------------------------------------- announcement
    async def _announce(self, key: tuple[str, str], entry: dict[str, Any], appeared: bool) -> None:
        entity_id, kind = key
        text = self.text(entity_id, kind, entry["detail"])
        self.m._event(entity_id, "problem" if appeared else "problem_cleared", problem=kind, text=text)
        target = self.m.options.get(CONF_NOTIFY_SERVICE)
        if not target:
            return
        if appeared and kind in ("battery", "cold", "filter") and (dt_util.utcnow() - self._started).total_seconds() < 180:
            return  # still the same condition as before the restart: no second message (the panel and the log show it)
        notification_id = f"climate_assistant_{entity_id}_{kind}"
        try:
            if target == NOTIFY_PERSISTENT:
                if appeared:
                    await self.hass.services.async_call(
                        "persistent_notification", "create",
                        {"title": "Climate Assistant", "message": text, "notification_id": notification_id}, blocking=True,
                    )
                else:
                    await self.hass.services.async_call(
                        "persistent_notification", "dismiss", {"notification_id": notification_id}, blocking=True
                    )
            elif appeared and target.startswith("notify."):
                await self.hass.services.async_call(
                    "notify", target.split(".", 1)[1], {"title": "Climate Assistant", "message": text}, blocking=True
                )
        except Exception:  # noqa: BLE001 - a broken notification target must not stop the monitor
            _LOGGER.warning("Sending the notification for %s failed", entity_id, exc_info=True)
