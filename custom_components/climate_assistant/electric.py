"""Electric floor heating: a device that is not a radiator thermostat of the house.

Every heater has its own time windows (one of the heating plans, chosen by id: its day types and windows count), its own
presence (persons / device trackers: nobody home = setback) and can use a PV surplus (a power sensor above a limit raises the
target by some degrees). It is a ``climate`` entity (its target is set) or a ``switch`` / ``input_boolean`` with a temperature
sensor (Climate Assistant switches it itself, two-point control with a hysteresis and a minimum time between switching).
"""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from homeassistant.components.climate import DOMAIN as CLIMATE_DOMAIN
from homeassistant.const import ATTR_ENTITY_ID, ATTR_TEMPERATURE, STATE_OFF, STATE_ON
from homeassistant.util import dt as dt_util

from .const import CONF_ELECTRIC

if TYPE_CHECKING:
    from .manager import ClimateManager

_LOGGER = logging.getLogger(__name__)
_UNKNOWN = ("unknown", "unavailable", None)
MIN_SWITCH_SECONDS = 300  # a switched heater stays so for at least this long (relay, floor)
DEFAULT_TARGET, DEFAULT_SETBACK, DEFAULT_HYST = 22.0, 17.0, 0.5
SWITCH_DOMAINS = ("switch", "input_boolean")


def _number(state) -> float | None:
    if state is None or state.state in _UNKNOWN:
        return None
    try:
        return float(state.state)
    except ValueError:
        return None


class ElectricController:
    def __init__(self, manager: ClimateManager) -> None:
        self.m = manager
        self.hass = manager.hass
        self._status: dict[str, dict[str, Any]] = {}
        self._pv_on: dict[str, bool] = {}
        self._last: dict[str, tuple[Any, Any]] = {}  # id -> (reason, on) as last logged
        self._switched: dict[str, float] = {}  # id -> time the switch was last changed by us

    def heaters(self) -> list[dict[str, Any]]:
        return [h for h in self.m.options.get(CONF_ELECTRIC, []) if h.get("id") and h.get("entity")]

    def status(self) -> list[dict[str, Any]]:
        return [self._status[h["id"]] for h in self.heaters() if h["id"] in self._status]

    def _home(self, heater: dict[str, Any]) -> bool:
        """Somebody is home: the own persons / trackers of the heater, else the house's presence (away mode)."""
        own = heater.get("presence") or []
        if own:
            states = [self.hass.states.get(e) for e in own]
            known = [s for s in states if s is not None and s.state not in _UNKNOWN]
            return not known or any(s.state in ("home", "on") for s in known)  # no usable tracker: do not freeze the floor
        return not self.m.away

    def _in_window(self, heater: dict[str, Any], now) -> bool:
        plan = heater.get("schedule")
        if not plan:
            return True
        schedule = next((s for s in self.m.options.get("schedules", []) if s.get("id") == plan and s.get("enabled", True)), None)
        if schedule is None:
            return True  # the plan is gone: no window rule
        return self.m.schedule_state(schedule, now)[0]

    def _pv_boost(self, heater: dict[str, Any]) -> float:
        sensor, limit, delta = heater.get("pv_sensor"), heater.get("pv_min"), heater.get("pv_delta")
        if not sensor or limit in (None, "") or delta in (None, ""):
            return 0.0
        value = _number(self.hass.states.get(sensor))
        on = self._pv_on.get(heater["id"], False)
        if value is None:
            self._pv_on[heater["id"]] = False
            return 0.0
        threshold = float(limit) * (0.8 if on else 1.0)  # on at the limit, off 20 % below: no flipping around it
        self._pv_on[heater["id"]] = value >= threshold
        return float(delta) if self._pv_on[heater["id"]] else 0.0

    async def async_evaluate(self, now) -> None:
        for heater in self.heaters():
            try:
                await self._evaluate(heater, now)
            except Exception:  # noqa: BLE001 - one broken heater must not stop the others
                _LOGGER.exception("The electric heater %s failed", heater.get("id"))

    async def _evaluate(self, heater: dict[str, Any], now) -> None:
        hid, entity = heater["id"], heater["entity"]
        domain = entity.split(".")[0]
        info: dict[str, Any] = {"id": hid, "name": heater.get("name") or entity, "entity": entity, "temp": None, "wish": None, "on": None, "reason": ""}
        self._status[hid] = info
        if entity in self.m.entities:
            info["reason"] = "managed"  # a thermostat of the house: it has its own plans
            return
        target = float(heater.get("target") if heater.get("target") not in (None, "") else DEFAULT_TARGET)
        setback = float(heater.get("setback") if heater.get("setback") not in (None, "") else DEFAULT_SETBACK)
        sensor = heater.get("sensor")
        state = self.hass.states.get(entity)
        temp = _number(self.hass.states.get(sensor)) if sensor else None
        if temp is None and domain == CLIMATE_DOMAIN and state is not None:
            temp = state.attributes.get("current_temperature")
        info["temp"] = temp
        if self.m.summer:
            wish, reason = None, "summer"
        elif self.m.vacation:
            wish, reason = setback, "vacation"
        elif not self._home(heater):
            wish, reason = setback, "away"
        elif not self._in_window(heater, now):
            wish, reason = setback, "outside"
        else:
            wish, reason = target, "window"
        if wish is not None:
            boost = self._pv_boost(heater)
            if boost and reason != "vacation":
                wish += boost
                reason = "pv"
        else:
            self._pv_on[hid] = False
        info["wish"], info["reason"] = wish, reason
        if state is None or state.state in _UNKNOWN:
            info["reason"] = "unavailable"
            return
        if domain == CLIMATE_DOMAIN:
            await self._climate(entity, state, wish, info)
        elif domain in SWITCH_DOMAINS:
            await self._switch(hid, entity, state, wish, temp, float(heater.get("hysteresis") or DEFAULT_HYST), info)
        else:
            info["reason"] = "unsupported"
        self._log(hid, entity, info)

    _REASONS = {"window": "in its time window", "outside": "outside its time window (setback)", "away": "nobody home (setback)", "pv": "PV surplus",
                "summer": "summer mode (off)", "vacation": "vacation (setback)", "no_sensor": "no temperature value (off)"}

    def _log(self, hid: str, entity: str, info: dict[str, Any]) -> None:
        """Write to the activity log when the heater switches or the reason for its target changes (not the first look)."""
        now = (info["reason"], info["on"])
        before = self._last.get(hid)
        self._last[hid] = now
        if before is None or before == now:
            return
        data = {"name": info["name"], "temp": info["temp"], "wish": info["wish"]}
        if before[1] != now[1] and now[1] is not None:
            self.m._event(entity, "electric_on" if now[1] else "electric_off", **data)
        elif before[0] != now[0] and info["reason"] in self._REASONS:
            self.m._event(entity, "electric_mode", reason=self._REASONS[info["reason"]], reason_key=info["reason"], **data)

    async def _climate(self, entity: str, state, wish: float | None, info: dict[str, Any]) -> None:
        if wish is None:  # summer: off
            if state.state != STATE_OFF:
                await self._svc(CLIMATE_DOMAIN, "set_hvac_mode", {ATTR_ENTITY_ID: entity, "hvac_mode": STATE_OFF})
            info["on"] = False
            return
        if state.state == STATE_OFF and "heat" in (state.attributes.get("hvac_modes") or []):
            await self._svc(CLIMATE_DOMAIN, "set_hvac_mode", {ATTR_ENTITY_ID: entity, "hvac_mode": "heat"})
        current = state.attributes.get(ATTR_TEMPERATURE)
        step = float(state.attributes.get("target_temp_step") or 0.0)
        if current is None or abs(float(current) - wish) > max(0.05, step / 2 + 1e-6):  # (a device that rounds to its step is where it should be)
            await self._svc(CLIMATE_DOMAIN, "set_temperature", {ATTR_ENTITY_ID: entity, ATTR_TEMPERATURE: wish})
        info["on"] = state.attributes.get("hvac_action") == "heating" if state.attributes.get("hvac_action") else None

    async def _switch(self, hid: str, entity: str, state, wish: float | None, temp: float | None, hyst: float, info: dict[str, Any]) -> None:
        domain = entity.split(".")[0]
        on = state.state == STATE_ON
        info["on"] = on
        if wish is None or temp is None:  # summer, or a sensor that is silent: a floor heater is never left running blind
            want = False
            if temp is None and wish is not None:
                info["reason"] = "no_sensor"
        elif temp <= wish - hyst / 2:
            want = True
        elif temp >= wish + hyst / 2:
            want = False
        else:
            want = on
        if want == on:
            return
        now = dt_util.utcnow().timestamp()
        if now - self._switched.get(hid, 0) < MIN_SWITCH_SECONDS and temp is not None and wish is not None:
            return  # not too often (a safety off for a missing sensor or summer is not held back)
        self._switched[hid] = now
        await self._svc(domain, "turn_on" if want else "turn_off", {ATTR_ENTITY_ID: entity})
        info["on"] = want

    async def _svc(self, domain: str, service: str, data: dict[str, Any]) -> None:
        try:
            await self.hass.services.async_call(domain, service, data, blocking=True)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("Calling %s.%s failed", domain, service, exc_info=True)
