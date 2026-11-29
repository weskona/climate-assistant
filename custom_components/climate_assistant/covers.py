"""Shutters: shading by sun position and window orientation, and a ventilation position.

Shading: while the sun is high enough, shines onto the window (azimuth within a range of the direction the window
faces), is bright enough (optional lux sensor) and the room is warm enough (optional), the shutter moves to its
shading position; when the conditions are gone for a while it goes back to where it was. A manual move pauses the
automation for a while. Nothing is moved while a window or door of the shutter is open.

Ventilation: if a shutter is lower than its ventilation position and its window is opened, it goes to the ventilation
position and returns to where it was once the window is closed again.
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from homeassistant.components.cover import CoverEntityFeature
from homeassistant.const import STATE_ON
from homeassistant.core import CALLBACK_TYPE, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_call_later
from homeassistant.util import dt as dt_util

from .const import (
    CONF_COVER_SETTINGS,
    CONF_COVERS,
    COVER_AZIMUTH,
    COVER_CONTACTS,
    COVER_LUX_SENSOR,
    COVER_LUX_THRESHOLD,
    COVER_MANUAL_PAUSE,
    COVER_MIN_ELEVATION,
    COVER_OPEN_DELAY,
    COVER_RANGE,
    COVER_SHADE_DELAY,
    COVER_SHADE_POSITION,
    COVER_SHADE_TEMP,
    COVER_VENT_POSITION,
    DEFAULT_COVER,
    DEFAULT_COVER_SETTINGS,
)

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = ("unknown", "unavailable", None)
_MOVING = ("opening", "closing")
_VENT_RESTORE_DELAY = 20  # seconds the window must stay closed before the shutter goes back
_SETTLE = 90  # seconds after our own command before a different position counts as a manual move
_TOLERANCE = 5  # percent difference that counts as "moved"


def angle_difference(a: float, b: float) -> float:
    """Smallest difference between two compass angles in degrees (0..180)."""
    diff = abs(a - b) % 360
    return 360 - diff if diff > 180 else diff


class CoverController:
    """Runs the shading and ventilation logic for the configured shutters."""

    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass = manager.hass
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._want: dict[str, tuple[bool, float]] = {}  # entity -> (wanted shading, since)

    # ------------------------------------------------------------- settings
    def ids(self) -> list[str]:
        return list(self.m.options.get(CONF_COVERS, {}))

    def cfg(self, entity_id: str) -> dict[str, Any]:
        return {**DEFAULT_COVER, **self.m.options.get(CONF_COVERS, {}).get(entity_id, {})}

    def settings(self) -> dict[str, Any]:
        return {**DEFAULT_COVER_SETTINGS, **self.m.options.get(CONF_COVER_SETTINGS, {})}

    def _st(self, entity_id: str) -> dict[str, Any]:
        return self.m._data.setdefault("covers", {}).setdefault(entity_id, {})

    def watched(self) -> list[str]:
        """Entities whose changes matter: the shutters' contacts and the sun."""
        out: list[str] = []
        for entity_id in self.ids():
            out += self.contacts(entity_id)
        return out

    # ----------------------------------------------------------------- state
    def area(self, entity_id: str) -> str | None:
        entry = er.async_get(self.hass).async_get(entity_id)
        return self.m._area_of(entry) if entry else None

    def contacts(self, entity_id: str) -> list[str]:
        own = self.cfg(entity_id).get(COVER_CONTACTS)
        if own:
            return list(own)
        area = self.area(entity_id)
        return list(self.m._area_contacts.get(area, [])) if area else []

    def contacts_open(self, entity_id: str) -> bool | None:
        known = False
        for sensor in self.contacts(entity_id):
            state = self.hass.states.get(sensor)
            if state is None or state.state in _UNKNOWN:
                continue
            known = True
            if state.state == STATE_ON:
                return True
        return False if known else None

    def position(self, entity_id: str) -> float | None:
        """0 = closed .. 100 = open; None if unknown."""
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return None
        value = state.attributes.get("current_position")
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            return float(value)
        return {"open": 100.0, "closed": 0.0}.get(state.state)

    def _moving(self, entity_id: str) -> bool:
        state = self.hass.states.get(entity_id)
        return state is not None and state.state in _MOVING

    def sun(self) -> tuple[float, float] | None:
        """(elevation, azimuth) of the sun."""
        state = self.hass.states.get("sun.sun")
        if state is None:
            return None
        try:
            return float(state.attributes["elevation"]), float(state.attributes["azimuth"])
        except (KeyError, TypeError, ValueError):
            return None

    def want_shade(self, entity_id: str) -> bool:
        """Do the sun, the brightness and the room temperature call for shading right now?"""
        cfg = self.cfg(entity_id)
        if cfg.get(COVER_AZIMUTH) in (None, ""):
            return False
        sun = self.sun()
        if sun is None:
            return False
        elevation, azimuth = sun
        if elevation < float(cfg[COVER_MIN_ELEVATION]):
            return False
        if angle_difference(azimuth, float(cfg[COVER_AZIMUTH])) > float(cfg[COVER_RANGE]):
            return False
        lux_sensor = self.settings().get(COVER_LUX_SENSOR)
        if lux_sensor:
            lux = self.hass.states.get(lux_sensor)
            try:
                if lux is not None and lux.state not in _UNKNOWN and float(lux.state) < float(self.settings()[COVER_LUX_THRESHOLD]):
                    return False
            except ValueError:
                pass  # no usable reading: ignore the brightness
        threshold = cfg.get(COVER_SHADE_TEMP)
        if threshold not in (None, ""):
            area = self.area(entity_id)
            temp = self.m.area_temperature(area) if area else None
            if temp is not None and temp < float(threshold):
                return False
        return True

    # ------------------------------------------------------------- commands
    async def _move(self, entity_id: str, position: float, kind: str, **data: Any) -> None:
        """Send the shutter to a position (or open/close it if it cannot do positions)."""
        state = self.hass.states.get(entity_id)
        if state is None:
            return
        position = max(0, min(100, round(position)))
        st = self._st(entity_id)
        st["cmd"], st["cmd_ts"] = float(position), dt_util.utcnow().timestamp()
        self.m._save()
        self.m._event(entity_id, kind, position=position, **data)
        features = state.attributes.get("supported_features") or 0
        if features & CoverEntityFeature.SET_POSITION:
            service, payload = "set_cover_position", {"entity_id": entity_id, "position": position}
        elif position <= 0:
            service, payload = "close_cover", {"entity_id": entity_id}
        elif position >= 100:
            service, payload = "open_cover", {"entity_id": entity_id}
        else:
            return  # cannot stop halfway
        try:
            await self.hass.services.async_call("cover", service, payload, blocking=True)
        except Exception as err:  # noqa: BLE001 - a failing shutter must not stop the others
            self.m._event(entity_id, "error", service=f"cover.{service}", error=str(err))

    # ------------------------------------------------------------ ventilation
    async def async_contacts_changed(self) -> None:
        for entity_id in self.ids():
            await self._async_vent(entity_id)

    async def _async_vent(self, entity_id: str) -> None:
        vent = self.cfg(entity_id).get(COVER_VENT_POSITION)
        st = self._st(entity_id)
        is_open = self.contacts_open(entity_id)
        if is_open is True:
            self._cancel(entity_id)
            if st.get("mode") == "vent" or vent in (None, ""):
                return
            position = self.position(entity_id)
            if position is not None and position < float(vent) - 1:
                st["vent_prev"], st["vent_from"] = position, st.get("mode")
                st["mode"] = "vent"
                await self._move(entity_id, float(vent), "cover_vent", previous=round(position))
        elif is_open is False and st.get("mode") == "vent":
            self._cancel(entity_id)

            async def _restore(_now) -> None:
                self._timers.pop(entity_id, None)
                if self.contacts_open(entity_id) is True:
                    return
                await self._async_end_vent(entity_id)

            self._timers[entity_id] = async_call_later(self.hass, _VENT_RESTORE_DELAY, _restore)

    async def _async_end_vent(self, entity_id: str) -> None:
        st = self._st(entity_id)
        if st.get("mode") != "vent":
            return
        previous = st.pop("vent_prev", None)
        st["mode"] = st.pop("vent_from", None)
        position = self.position(entity_id)
        # only take it back if it is still where we put it (otherwise somebody moved it meanwhile)
        if previous is not None and position is not None and abs(position - float(st.get("cmd", position))) <= _TOLERANCE:
            await self._move(entity_id, previous, "cover_vent_end")
        else:
            st["cmd"] = None
            self.m._save()

    def _cancel(self, entity_id: str) -> None:
        if cancel := self._timers.pop(entity_id, None):
            cancel()

    def stop(self) -> None:
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()

    # ---------------------------------------------------------------- shading
    async def async_evaluate(self, now=None) -> None:
        """Called every minute: manual moves, shading and un-shading."""
        now_ts = (now or dt_util.utcnow()).timestamp()
        for entity_id in self.ids():
            await self._async_evaluate_one(entity_id, now_ts)

    async def _async_evaluate_one(self, entity_id: str, now_ts: float) -> None:
        st = self._st(entity_id)
        position = self.position(entity_id)
        if position is None or self._moving(entity_id):
            return
        cmd = st.get("cmd")
        if cmd is not None and now_ts - st.get("cmd_ts", 0) > _SETTLE and abs(position - cmd) > _TOLERANCE:
            pause = int(self.settings()[COVER_MANUAL_PAUSE])
            for key in ("mode", "cmd", "shade_prev", "vent_prev", "vent_from"):
                st.pop(key, None)
            st["manual_until"] = now_ts + pause * 60
            self._cancel(entity_id)
            self.m._save()
            self.m._event(entity_id, "cover_manual", position=round(position), minutes=pause)
            return
        if now_ts < st.get("manual_until", 0) or st.get("mode") == "vent":
            return
        if self.contacts_open(entity_id) is True:
            return  # never move a shutter in front of an open window or door
        wanted = self.want_shade(entity_id)
        last, since = self._want.get(entity_id, (wanted, now_ts))  # the conditions have to hold for a while first
        if wanted != last:
            since = now_ts
        self._want[entity_id] = (wanted, since)
        settings = self.settings()
        if st.get("mode") != "shaded":
            shade = float(self.cfg(entity_id)[COVER_SHADE_POSITION])
            if wanted and now_ts - since >= int(settings[COVER_SHADE_DELAY]) * 60 and position > shade + 1:
                st["shade_prev"], st["mode"] = position, "shaded"
                await self._move(entity_id, shade, "cover_shade", previous=round(position))
        elif not wanted and now_ts - since >= int(settings[COVER_OPEN_DELAY]) * 60:
            previous = st.pop("shade_prev", 100.0)
            st["mode"] = None
            await self._move(entity_id, previous, "cover_unshade")

    # --------------------------------------------------------------- snapshot
    def snapshot(self) -> list[dict[str, Any]]:
        now_ts = dt_util.utcnow().timestamp()
        out = []
        for entity_id in self.ids():
            st = self._st(entity_id)
            mode = st.get("mode") or ("manual" if now_ts < st.get("manual_until", 0) else "")
            cfg = self.cfg(entity_id)
            out.append(
                {
                    "entity_id": entity_id,
                    "position": self.position(entity_id),
                    "mode": mode,
                    "area": self.area(entity_id),
                    "shading": cfg.get(COVER_AZIMUTH) not in (None, ""),
                    "vent": cfg.get(COVER_VENT_POSITION) not in (None, ""),
                    "manual_until": st.get("manual_until") if mode == "manual" else None,
                }
            )
        return out
