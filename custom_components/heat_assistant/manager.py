"""Runtime logic: desired state, window contacts, schedules, external sensors."""

from __future__ import annotations

import logging
import time as monotonic_time
from collections.abc import Callable
from datetime import datetime, timedelta
from typing import Any

from homeassistant.components.climate import (
    ATTR_HVAC_MODE,
    ATTR_MAX_TEMP,
    ATTR_MIN_TEMP,
    ATTR_TEMPERATURE,
    DOMAIN as CLIMATE_DOMAIN,
    SERVICE_SET_HVAC_MODE,
    SERVICE_SET_TEMPERATURE,
    HVACMode,
)
from homeassistant.const import (
    ATTR_ENTITY_ID,
    EVENT_HOMEASSISTANT_STARTED,
    STATE_ON,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
)
from homeassistant.core import CALLBACK_TYPE, Event, HomeAssistant, callback
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_change,
)
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    CONF_DEVICES,
    CONF_ENTITIES,
    CONF_PLAN,
    CONF_PROFILES,
    CONF_SCHEDULES,
    DEFAULT_CLOSE_DELAY,
    DEFAULT_OPEN_DELAY,
    DEFAULT_PLAN,
    DEFAULT_PROFILES,
    DEV_CLOSE_DELAY,
    DEV_OPEN_DELAY,
    DEV_PREHEAT,
    DEV_SETBACK_TEMP,
    DEV_TARGET_TEMP,
    DEV_TEMP_SENSOR,
    DEV_WINDOW_SENSORS,
    DEV_WINDOW_TEMP,
    ENTRY_DAYS,
    ENTRY_END,
    ENTRY_START,
    PLAN_SETBACK,
    PLAN_TARGET,
    PLAN_WINDOW,
    STORAGE_KEY,
    STORAGE_VERSION,
)

_LOGGER = logging.getLogger(__name__)

_UNKNOWN = (STATE_UNAVAILABLE, STATE_UNKNOWN, None)
_IGNORE_SECONDS = 5  # state changes this soon after our own call are not "manual"
_MIN_OFFSET_INTERVAL = 120  # seconds between external-sensor offset updates
_WEEK = 7 * 24 * 60  # minutes


class HeatManager:
    """Owns the desired state of every managed climate entity."""

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self.hass = hass
        self.entry = entry
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._data: dict[str, Any] = {"devices": {}, "applied": {}, "vacation": False}
        self._unsubs: list[CALLBACK_TYPE] = []
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._listeners: list[Callable[[], None]] = []
        self._ignore_until: dict[str, float] = {}
        self._last_sent: dict[str, tuple[float, float]] = {}
        self._started = False

    # ------------------------------------------------------------------ config
    @property
    def options(self) -> dict[str, Any]:
        return self.entry.options

    @property
    def entities(self) -> list[str]:
        return list(self.options.get(CONF_ENTITIES, []))

    def device_cfg(self, entity_id: str) -> dict[str, Any]:
        return self.options.get(CONF_DEVICES, {}).get(entity_id, {})

    def _dev(self, entity_id: str) -> dict[str, Any]:
        return self._data["devices"].setdefault(entity_id, {})

    def profiles(self) -> dict[str, float]:
        return {**DEFAULT_PROFILES, **self.options.get(CONF_PROFILES, {})}

    _PLAN_DEVICE_KEYS = {
        PLAN_TARGET: DEV_TARGET_TEMP,
        PLAN_SETBACK: DEV_SETBACK_TEMP,
        PLAN_WINDOW: DEV_WINDOW_TEMP,
    }

    def plan_temp(self, entity_id: str, kind: str) -> float | None:
        """Temperature for ``kind`` (target/setback/window): device override, else global."""
        value = self.device_cfg(entity_id).get(self._PLAN_DEVICE_KEYS[kind])
        if value is None:
            value = self.options.get(CONF_PLAN, {}).get(kind, DEFAULT_PLAN.get(kind))
        return None if value is None else float(value)

    @property
    def vacation(self) -> bool:
        return bool(self._data.get("vacation"))

    async def async_set_vacation(self, enabled: bool) -> None:
        """Vacation mode: every device holds its setback temperature, schedules are paused."""
        if enabled == self.vacation:
            return
        self._data["vacation"] = enabled
        for entity_id in self.entities:
            dev = self._dev(entity_id)
            if enabled:
                dev["vacation_prev"] = dev.get("target")
                setback = self.plan_temp(entity_id, PLAN_SETBACK)
                if setback is not None:
                    dev["target"] = setback
            else:
                prev = dev.pop("vacation_prev", None)
                if prev is not None:
                    dev["target"] = prev
        self._data["applied"].clear()
        self._save()
        for entity_id in self.entities:
            await self._async_apply(entity_id)
        if not enabled:
            await self._async_run_schedules()  # schedule devices go back to their plan
        self._notify()

    # --------------------------------------------------------------- lifecycle
    async def async_start(self) -> None:
        stored = await self._store.async_load()
        if stored:
            self._data = {
                "devices": stored.get("devices", {}),
                "applied": stored.get("applied", {}),
                "vacation": bool(stored.get("vacation", False)),
            }
        self._subscribe()
        self._unsubs.append(
            async_track_time_change(self.hass, self._async_minute, second=0)
        )
        if self.hass.is_running:
            await self._async_startup()
        else:
            self._unsubs.append(
                self.hass.bus.async_listen_once(
                    EVENT_HOMEASSISTANT_STARTED, self._async_on_started
                )
            )

    async def _async_on_started(self, _event: Event) -> None:
        await self._async_startup()

    async def _async_startup(self) -> None:
        """After (re)start: check every window contact and reconcile."""
        self._started = True
        for entity_id in self.entities:
            self._init_desired(entity_id)
            await self._async_reconcile(entity_id, immediate=True)
        await self._async_run_schedules()
        self._notify()

    async def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()

    async def async_reconfigure(self) -> None:
        """Options changed: re-subscribe and re-evaluate (no reload needed)."""
        self._resubscribe_state()
        self._data["applied"].clear()  # settings changed: re-apply the current plan state
        if self._started:
            for entity_id in self.entities:
                self._init_desired(entity_id)
                await self._async_reconcile(entity_id, immediate=True)
            await self._async_run_schedules()
        self._notify()

    # ------------------------------------------------------------ subscriptions
    def _watched(self) -> list[str]:
        watched: list[str] = []
        for entity_id in self.entities:
            watched.append(entity_id)
            cfg = self.device_cfg(entity_id)
            watched.extend(cfg.get(DEV_WINDOW_SENSORS, []))
            if cfg.get(DEV_TEMP_SENSOR):
                watched.append(cfg[DEV_TEMP_SENSOR])
        return list(dict.fromkeys(watched))

    def _subscribe(self) -> None:
        self._state_unsub = async_track_state_change_event(
            self.hass, self._watched(), self._async_state_event
        )

    def _resubscribe_state(self) -> None:
        if getattr(self, "_state_unsub", None):
            self._state_unsub()
        self._subscribe()

    def async_add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.append(listener)

        def _remove() -> None:
            self._listeners.remove(listener)

        return _remove

    @callback
    def _notify(self) -> None:
        for listener in list(self._listeners):
            listener()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self._data, 1)

    # ------------------------------------------------------------ desired state
    def _init_desired(self, entity_id: str) -> None:
        """Seed the desired state from the device the first time we see it."""
        dev = self._dev(entity_id)
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return
        if dev.get("mode") is None:
            modes = state.attributes.get("hvac_modes") or []
            if state.state != HVACMode.OFF:
                dev["mode"] = state.state
            elif HVACMode.HEAT in modes:
                dev["mode"] = HVACMode.HEAT
            elif modes:
                dev["mode"] = next((m for m in modes if m != HVACMode.OFF), HVACMode.OFF)
        if dev.get("target") is None:
            temp = state.attributes.get(ATTR_TEMPERATURE)
            if isinstance(temp, (int, float)):
                dev["target"] = float(temp)
        self._save()

    async def async_set_target(self, entity_id: str, temperature: float) -> None:
        self._dev(entity_id)["target"] = float(temperature)
        self._save()
        await self._async_apply(entity_id)
        self._notify()

    async def async_set_mode(self, entity_id: str, mode: str) -> None:
        self._dev(entity_id)["mode"] = str(mode)
        self._save()
        await self._async_apply(entity_id)
        self._notify()

    async def async_apply_profile(self, entity_id: str, profile: str) -> None:
        await self.async_set_target(entity_id, float(self.profiles()[profile]))

    # --------------------------------------------------------------- windows
    def window_open(self, entity_id: str) -> bool | None:
        """True if any contact is open, False if all closed, None if unknown."""
        sensors = self.device_cfg(entity_id).get(DEV_WINDOW_SENSORS, [])
        known = False
        for sensor in sensors:
            state = self.hass.states.get(sensor)
            if state is None or state.state in _UNKNOWN:
                continue
            known = True
            if state.state == STATE_ON:
                return True
        return False if known else None

    async def _async_reconcile(self, entity_id: str, immediate: bool) -> None:
        """Bring the device in line with the current window state."""
        cfg = self.device_cfg(entity_id)
        is_open = self.window_open(entity_id)
        dev = self._dev(entity_id)
        if is_open is None:
            # no contact configured or all unknown: keep whatever was stored
            if dev.get("paused"):
                await self._async_pause(entity_id)
            elif not cfg.get(DEV_WINDOW_SENSORS):
                await self._async_apply(entity_id)
            return
        if immediate:
            self._cancel_timer(entity_id)
            if is_open:
                await self._async_pause(entity_id)
            elif dev.get("paused"):
                await self._async_resume(entity_id)
            else:
                await self._async_apply(entity_id)
            return
        self._schedule_window(entity_id, is_open, cfg)

    def _schedule_window(self, entity_id: str, is_open: bool, cfg: dict) -> None:
        paused = bool(self._dev(entity_id).get("paused"))
        if is_open == paused:
            self._cancel_timer(entity_id)  # already in the right state
            return
        delay = cfg.get(DEV_OPEN_DELAY if is_open else DEV_CLOSE_DELAY)
        if delay is None:
            delay = DEFAULT_OPEN_DELAY if is_open else DEFAULT_CLOSE_DELAY
        self._cancel_timer(entity_id)

        async def _fire(_now: datetime) -> None:
            self._timers.pop(entity_id, None)
            # re-check: the window may have changed meanwhile
            if self.window_open(entity_id) != is_open:
                return
            if is_open:
                await self._async_pause(entity_id)
            else:
                await self._async_resume(entity_id)
            self._notify()

        if delay <= 0:
            self.hass.async_create_task(_fire(dt_util.utcnow()))
        else:
            self._timers[entity_id] = async_call_later(self.hass, delay, _fire)

    def _cancel_timer(self, entity_id: str) -> None:
        if cancel := self._timers.pop(entity_id, None):
            cancel()

    async def _async_pause(self, entity_id: str) -> None:
        dev = self._dev(entity_id)
        if not dev.get("paused"):
            dev["paused"] = True
            self._save()
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return  # enforced once the device is back (see _async_state_event)
        modes = state.attributes.get("hvac_modes") or []
        window_temp = self.plan_temp(entity_id, PLAN_WINDOW)
        mode = dev.get("mode")
        if window_temp is not None and mode != HVACMode.OFF:
            if mode and mode != state.state and mode in modes:
                await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: mode})
            window_temp = self._clamp(window_temp, state)
            if state.attributes.get(ATTR_TEMPERATURE) != window_temp:
                await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: window_temp})
        elif HVACMode.OFF in modes:
            if state.state != HVACMode.OFF:
                await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: HVACMode.OFF})
        else:
            low = state.attributes.get(ATTR_MIN_TEMP)
            if low is not None and state.attributes.get(ATTR_TEMPERATURE) != low:
                await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: low})

    async def _async_resume(self, entity_id: str) -> None:
        dev = self._dev(entity_id)
        dev["paused"] = False
        self._save()
        await self._async_apply(entity_id)

    # ------------------------------------------------------------- applying
    def ext_temp(self, entity_id: str) -> float | None:
        sensor = self.device_cfg(entity_id).get(DEV_TEMP_SENSOR)
        if not sensor:
            return None
        state = self.hass.states.get(sensor)
        if state is None or state.state in _UNKNOWN:
            return None
        try:
            return float(state.state)
        except ValueError:
            return None

    @staticmethod
    def _clamp(value: float, state) -> float:
        low, high = state.attributes.get(ATTR_MIN_TEMP), state.attributes.get(ATTR_MAX_TEMP)
        if low is not None:
            value = max(float(low), value)
        if high is not None:
            value = min(float(high), value)
        return value

    def _setpoint(self, entity_id: str, target: float, state) -> float:
        """Setpoint sent to the TRV, shifted so it regulates on the external sensor."""
        value = target
        ext = self.ext_temp(entity_id)
        cur = state.attributes.get("current_temperature")
        if ext is not None and isinstance(cur, (int, float)):
            value = target + (float(cur) - ext)
        step = float(state.attributes.get("target_temp_step") or 0.5)
        return round(self._clamp(round(value / step) * step, state), 2)

    async def _async_apply(self, entity_id: str) -> None:
        dev = self._dev(entity_id)
        if dev.get("paused"):
            await self._async_pause(entity_id)
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return
        mode = dev.get("mode")
        modes = state.attributes.get("hvac_modes") or []
        if mode and mode != state.state and mode in modes:
            await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: mode})
        if mode == HVACMode.OFF:
            return
        target = dev.get("target")
        if target is None:
            return
        setpoint = self._setpoint(entity_id, float(target), state)
        current = state.attributes.get(ATTR_TEMPERATURE)
        self._last_sent[entity_id] = (monotonic_time.monotonic(), setpoint)
        if current is None or abs(float(current) - setpoint) > 1e-6:
            await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: setpoint})

    async def _call(self, entity_id: str, service: str, data: dict[str, Any]) -> None:
        self._ignore_until[entity_id] = monotonic_time.monotonic() + _IGNORE_SECONDS
        try:
            await self.hass.services.async_call(
                CLIMATE_DOMAIN, service, {ATTR_ENTITY_ID: entity_id, **data}, blocking=True
            )
        except Exception:  # noqa: BLE001 - a broken device must not stop the others
            _LOGGER.exception("Calling %s on %s failed", service, entity_id)

    # --------------------------------------------------------------- events
    async def _async_state_event(self, event: Event) -> None:
        changed = event.data["entity_id"]
        new = event.data.get("new_state")
        old = event.data.get("old_state")
        if not self._started:
            return
        for entity_id in self.entities:
            cfg = self.device_cfg(entity_id)
            if changed in cfg.get(DEV_WINDOW_SENSORS, []):
                await self._async_reconcile(entity_id, immediate=False)
                self._notify()
            elif changed == cfg.get(DEV_TEMP_SENSOR):
                await self._async_update_offset(entity_id)
                self._notify()
            elif changed == entity_id and new is not None:
                await self._async_device_event(entity_id, old, new)
                self._notify()

    async def _async_device_event(self, entity_id: str, old, new) -> None:
        dev = self._dev(entity_id)
        was_gone = old is None or old.state in _UNKNOWN
        if new.state in _UNKNOWN:
            return
        if was_gone:
            # device came back (e.g. after a restart): reconcile with window state
            self._init_desired(entity_id)
            await self._async_reconcile(entity_id, immediate=True)
            return
        if dev.get("paused"):
            return
        if monotonic_time.monotonic() < self._ignore_until.get(entity_id, 0):
            return
        # a change we did not cause: adopt it as the new desired state
        modes = new.attributes.get("hvac_modes") or []
        if new.state != dev.get("mode") and new.state in modes:
            dev["mode"] = new.state
            self._save()
        target = new.attributes.get(ATTR_TEMPERATURE)
        if isinstance(target, (int, float)) and new.state != HVACMode.OFF:
            step = float(new.attributes.get("target_temp_step") or 0.5)
            last = self._last_sent.get(entity_id)
            if last is None or abs(float(target) - last[1]) >= step:
                shift = 0.0
                ext = self.ext_temp(entity_id)
                cur = new.attributes.get("current_temperature")
                if ext is not None and isinstance(cur, (int, float)):
                    shift = float(cur) - ext
                dev["target"] = float(target) - shift
                self._last_sent[entity_id] = (monotonic_time.monotonic(), float(target))
                self._save()
            elif old is not None and old.attributes.get("current_temperature") != new.attributes.get(
                "current_temperature"
            ):
                await self._async_update_offset(entity_id)

    async def _async_update_offset(self, entity_id: str) -> None:
        """Re-shift the TRV setpoint when the external sensor / TRV reading moved."""
        dev = self._dev(entity_id)
        if dev.get("paused") or dev.get("mode") == HVACMode.OFF or dev.get("target") is None:
            return
        if self.ext_temp(entity_id) is None:
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return
        setpoint = self._setpoint(entity_id, float(dev["target"]), state)
        step = float(state.attributes.get("target_temp_step") or 0.5)
        last = self._last_sent.get(entity_id)
        if last is not None:
            if monotonic_time.monotonic() - last[0] < _MIN_OFFSET_INTERVAL:
                return
            if abs(setpoint - last[1]) < step:
                return
        await self._async_apply(entity_id)

    # ------------------------------------------------------------- schedules
    async def _async_minute(self, _now: datetime) -> None:
        if not self._started:
            return
        await self._async_run_schedules()
        self._notify()

    @staticmethod
    def _minutes(value: str) -> int | None:
        try:
            hour, minute = (int(p) for p in str(value).split(":")[:2])
        except ValueError:
            return None
        return hour * 60 + minute

    @classmethod
    def _entry_active(cls, entry: dict[str, Any], now: datetime, preheat: int = 0) -> bool:
        """True if ``now`` lies in the window of ``entry`` (starting ``preheat`` min early)."""
        start = cls._minutes(entry.get(ENTRY_START, ""))
        end = cls._minutes(entry.get(ENTRY_END, ""))
        if start is None or end is None:
            return False
        length = (end - start) % (24 * 60) or 24 * 60  # end <= start continues past midnight
        position = now.weekday() * 24 * 60 + now.hour * 60 + now.minute
        for day in entry.get(ENTRY_DAYS, []):
            begin = day * 24 * 60 + start - preheat
            for shift in (-_WEEK, 0, _WEEK):  # windows wrap around the end of the week
                if begin + shift <= position < begin + shift + preheat + length:
                    return True
        return False

    def _schedules_for(self, entity_id: str) -> list[dict[str, Any]]:
        return [
            sc
            for sc in self.options.get(CONF_SCHEDULES, [])
            if sc.get("enabled", True) and entity_id in sc.get("entities", [])
        ]

    def plan_active(self, entity_id: str, now: datetime | None = None) -> bool | None:
        """True/False if a heating schedule applies to the device, None if it has none."""
        schedules = self._schedules_for(entity_id)
        if not schedules:
            return None
        now = now or dt_util.now()
        preheat = int(self.device_cfg(entity_id).get(DEV_PREHEAT, 0) or 0)
        return any(
            self._entry_active(entry, now, preheat)
            for schedule in schedules
            for entry in schedule.get("entries", [])
        )

    async def _async_run_schedules(self) -> None:
        """Switch devices between target and setback temperature when the plan changes."""
        if self.vacation:
            return
        now = dt_util.now()
        for entity_id in self.entities:
            active = self.plan_active(entity_id, now)
            if active is None:
                continue
            key = "active" if active else "inactive"
            applied = self._data["applied"]
            if applied.get(entity_id) == key:
                continue  # already applied; manual changes stay until the next change
            applied[entity_id] = key
            temperature = self.plan_temp(entity_id, PLAN_TARGET if active else PLAN_SETBACK)
            if temperature is not None:
                self._dev(entity_id)["target"] = temperature
            self._save()
            await self._async_apply(entity_id)

    # --------------------------------------------------------------- snapshot
    def snapshot(self) -> dict[str, Any]:
        devices = []
        for entity_id in self.entities:
            dev = self._data["devices"].get(entity_id, {})
            state = self.hass.states.get(entity_id)
            ext = self.ext_temp(entity_id)
            trv = state.attributes.get("current_temperature") if state else None
            devices.append(
                {
                    "entity_id": entity_id,
                    "target": dev.get("target"),
                    "mode": dev.get("mode"),
                    "paused": bool(dev.get("paused")),
                    "window_open": self.window_open(entity_id),
                    "ext_temp": ext,
                    "current": ext if ext is not None else trv,
                    "plan_active": self.plan_active(entity_id),
                }
            )
        return {"devices": devices, "vacation": self.vacation}
