"""Runtime logic: desired state, window contacts, schedules, external sensors."""

from __future__ import annotations

import asyncio
import logging
import math
import re
import time as monotonic_time
from collections.abc import Callable
from datetime import datetime, time as dtime, timedelta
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
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import floor_registry as fr
from homeassistant.helpers.event import async_call_later as _call_later_slow  # (own name: tests patch the retry timers)
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_time_change,
)
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .contacts import contact_open, is_tilt_sensor
from .awnings import AwningController
from .covers import CoverController
from .electric import ElectricController
from .heating import HeatingAnalyzer
from .monitor import ProblemMonitor
from . import roomstats
from .const import (
    CONF_AREA_WINDOWS,
    CONF_AWAY_DELAY,
    CONF_DOOR_DELAY,
    CONF_PRESENCE,
    CONF_HUM_BOOST,
    CONF_KEEP_HEATING,
    CONF_DEVICES,
    CONF_ENTITIES,
    CONF_PLAN,
    CONF_PROFILES,
    CONF_SCHEDULES,
    CONF_SUMMER_ENTITY,
    BOOST_DEFAULT_K,
    BOOST_DEFAULT_MINUTES,
    CONF_SUMMER_INVERT,
    CONF_COMFORT,
    CONF_COMFORT_ROOMS,
    CONF_IGNORED_CONTACTS,
    CONF_TILT_THRESHOLD,
    CONF_OUTDOOR_STATION,
    CONF_WEATHER,
    CONF_VACATION_ENTITY,
    CONF_WORKDAY_ENTITY,
    CONTACT_CLASSES,
    WINDOW_CLASSES,
    DEFAULT_AWAY_DELAY,
    DEFAULT_CLOSE_DELAY,
    DEFAULT_OPEN_DELAY,
    DEFAULT_PLAN,
    DEFAULT_PROFILES,
    DEV_AREA_WINDOWS,
    DEV_CLOSE_DELAY,
    DEV_DOOR_DELAY,
    DEV_OPEN_DELAY,
    DEV_ROOM_AREA,
    DEV_ROOM_HEIGHT,
    DEV_PREHEAT,
    CONF_AWAY_COOL,
    DEFAULT_AWAY_COOL,
    DEFAULT_MIN_RUN,
    DEV_AC_MAX,
    DEV_AC_MIN,
    DEV_COOLING_ONLY,
    DEV_EXT_PUSH,
    DEV_LINKED_TRVS,
    DEV_MIN_OFF,
    DEV_MIN_ON,
    DEV_TRV_HOLD,
    DEV_TYPE,
    DEVICE_TYPES,
    PLAN_AC_FAN,
    PLAN_AC_HIGH,
    PLAN_AC_HUM,
    PLAN_AC_HUM_TARGET,
    PLAN_AC_LOW,
    PLAN_AC_MODE,
    PLAN_AC_OUT_MAX,
    PLAN_AC_OUT_MIN,
    PLAN_AC_PRESET,
    PLAN_AC_PV,
    PLAN_AC_PV_MIN,
    PLAN_AC_PV_DELTA,
    PLAN_AC_OFF,
    PLAN_AC_SENSOR_MODE,
    PLAN_AC_SENSORS,
    PLAN_AC_SWING,
    PLAN_AC_SWING_H,
    PLAN_AC_TARGET,
    DEV_SETBACK_TEMP,
    DEV_TARGET_TEMP,
    DEV_CO2_SENSOR,
    HUM_BOOST_K,
    HUM_DRY,
    HUM_MOULD,
    HUM_MOULD_CLEAR,
    DEV_HUM_SENSOR,
    DEV_TEMP_SENSOR,
    DEV_VALVE_SENSOR,
    DEV_WINDOW_SENSORS,
    DEV_WINDOW_TEMP,
    ENTRY_END,
    ENTRY_START,
    PLAN_SETBACK,
    PLAN_TARGET,
    PLAN_WINDOW,
    LEGACY_STORAGE_KEY,
    STORAGE_KEY,
    STORAGE_VERSION,
    VERSION,
    SUMMER_CONTROLLABLE,
)

_LOGGER = logging.getLogger(__name__)

_UNKNOWN = (STATE_UNAVAILABLE, STATE_UNKNOWN, None)
_IGNORE_SECONDS = 5  # state changes this soon after our own call are not "manual"
_RETRY_DELAYS = (15, 30, 60, 120, 300)  # seconds before trying again after a command to a device failed
_SLOW_RETRY = 300  # ...and then every 5 minutes until the device answers
CO2_MID = 1000.0  # ppm: above this the air is stuffy
CO2_BAD = 1400.0  # ppm: above this airing out is due
VENT_MIN_RH = 60.0  # percent: below this a room does not need airing out for its humidity
VENT_GAIN = 2.0  # g/m3: airing helps when the air outside holds this much less water than the air inside
_AIR_KINDS = {"carbon_dioxide": "co2", "volatile_organic_compounds": "voc", "volatile_organic_compounds_parts": "voc"}
_EXT_STALE = 3 * 3600  # seconds after which an external temperature sensor counts as stale
_SLOW_SAVE = 30  # seconds that unimportant changes (log, history) wait before they are written
EXT_PUSH_SHELLY = "shelly.auto"  # the value of the setting: the address comes from the Shelly integration
_PUSH_MIN = 290  # seconds between two pushes of the external temperature to a thermostat
_PUSH_KEEP = 900  # an unchanged value is sent again after this long (some devices forget it)
_PUSH_VALID = 1800  # after this long without a successful push the setpoint is shifted again
_ROUNDING_WINDOW = 120  # seconds after our own command in which a slightly different setpoint is taken as the device rounding it
_ROUNDING_MAX = 1.0  # K
_MIN_OFFSET_INTERVAL = 120  # seconds between external-sensor offset updates
# climate attributes that commonly carry the valve position (percent)
_VALVE_ATTRIBUTES = ("valve_position", "pi_heating_demand", "position", "valve_opening", "heating_demand")
_VALVE_LOG_STEP = 10  # log valve position changes of at least this many percent points
_BATTERY_LOW = 20  # percent; at or below this a battery counts as low
# words in a sibling entity's id/name that mark a valve position (best match first) and words that rule it out
_VALVE_KEYS = ("valve_position", "valve_opening", "pi_heating_demand", "heating_demand", "valve")
_VALVE_EXCLUDE = ("battery", "detection", "adapt", "closing", "opening_degree", "alarm", "stuck", "fault", "motor", "offset", "calibrat")
_FREQUENT_EVENTS = {"check", "send", "valve", "battery", "offset", "retry", "retry_slow", "cover_position"}  # pure log lines: written with the next slow save
_LOG_LIMIT = 2000  # entries kept (and persisted) in the activity log: several days
_NOISY_EVENTS = {"check", "plan_active", "plan_inactive", "send", "send_shift", "valve", "battery", "offset", "retry", "retry_slow"}  # repeated on every restart or reload: they are dropped first, so they cannot push out what happened
_HISTORY_STEP = 5  # minutes between two samples of the house temperature
_HISTORY_LIMIT = 7 * 24 * 60 // _HISTORY_STEP  # a week of samples
_HUM_OUTAGE = 1800  # seconds a silent humidity sensor keeps the boost
_AIR_HISTORY_LIMIT = 7 * 24 * 60 // _HISTORY_STEP  # a week of air samples per room (temperature, humidity, CO2, VOC)
_DEVICE_HISTORY_LIMIT = 7 * 24 * 60 // _HISTORY_STEP  # a week of samples per device (room, wish, valve): the panel draws the last day, the room evaluation uses all
_WIN_LOG_LIMIT = 300  # window openings kept per device
_LEARN_LIMIT = 40  # heat-up observations kept per device
_LEARN_MAX_MINUTES = 240  # an observation that has not reached the target after this long is dropped
EVENT_NAME = "climate_assistant_event"

# category per event kind (used by the panel's log filter)
LOG_CATEGORIES = {
    "start": "system", "migrated": "system", "areas_changed": "system", "battery_low": "system", "hum_boost_on": "plan", "hum_boost_off": "plan", "summer_on": "plan", "summer_off": "plan", "heat_kept": "plan", "check": "system", "config": "system", "device_unavailable": "system",
    "device_back": "system", "problem": "error", "problem_cleared": "system", "heating_apply": "plan", "heating_reset": "plan", "away_on": "plan", "away_off": "plan",
    "window_open": "window", "window_closed": "window", "pause_scheduled": "window",
    "resume_scheduled": "window", "paused": "window", "resumed": "window",
    "plan_active": "plan", "plan_inactive": "plan", "vacation_on": "plan", "vacation_off": "plan",
    "cover_shade": "cover", "cover_unshade": "cover", "awning_out": "cover", "awning_in": "cover", "awning_wind": "cover", "awning_rain": "cover", "awning_manual": "cover", "cover_vent": "cover", "cover_vent_end": "cover", "cover_manual": "cover", "cover_position": "cover", "cover_daily_open": "cover", "cover_open_skipped_vacation": "cover", "cover_daily_close": "cover", "cover_postponed": "cover", "cover_sunset": "cover", "cover_sunset_skip_closing": "cover", "cover_sunset_skip_pending": "cover", "cover_daily_vent": "cover",
    "target_set": "user", "mode_set": "user", "boost_on": "user", "boost_off": "plan", "electric_on": "plan", "electric_off": "plan", "electric_mode": "plan", "adopted": "user",
    "send": "command", "send_shift": "command", "retry": "command", "retry_slow": "error", "offset": "command", "valve": "valve", "error": "error",
}

_MESSAGES = {
    "start": "Home Assistant started, checking {count} device(s)",
    "battery_low": "Battery low ({value})",
    "hum_boost_on": "High humidity ({humidity} %): setpoint raised by {delta} °C",
    "hum_boost_off": "Humidity back to normal: setpoint back to the plan",
    "summer_on": "Summer mode on ({source}): control paused, thermostats switched off",
    "summer_off": "Summer mode off ({source}): control resumed",
    "problem": "Needs attention: {text}",
    "heating_apply": "Heating: {param} set from {old} to {new} (recommendation applied)",
    "heating_reset": "Heating: {param} put back to {new} (your own value)",
    "problem_cleared": "Solved: {text}",
    "away_on": "Nobody home: away mode, {value} °",
    "away_off": "Somebody is home again: away mode off",
    "heat_kept": "Off ignored outside summer mode: the thermostat is switched back to heat",
    "areas_changed": "Areas or devices changed, window contacts re-evaluated",
    "migrated": "Imported state and log from the previous Heat Assistant installation",
    "check": "Startup check: window {window}, paused={paused}",
    "config": "Settings changed, plan state re-applied",
    "device_unavailable": "Device became unavailable",
    "device_back": "Device is available again, reconciling",
    "window_open": "Window contact {sensor} opened",
    "window_closed": "Window contact {sensor} closed",
    "pause_scheduled": "Will pause in {delay}s if the window stays open",
    "resume_scheduled": "Will resume in {delay}s if the window stays closed",
    "paused": "Paused because of an open window ({action})",
    "resumed": "Resumed after window closed",
    "plan_active": "Heating plan active, target {value}",
    "plan_inactive": "Heating plan inactive, setback {value}",
    "vacation_on": "Vacation mode on, setback {value}",
    "vacation_off": "Vacation mode off",
    "target_set": "Target set to {value}",
    "electric_on": "Electric heater {name}: on ({temp} °, target {wish} °)",
    "electric_off": "Electric heater {name}: off ({temp} °, target {wish} °)",
    "electric_mode": "Electric heater {name}: {reason}, target {wish} °",
    "boost_on": "Boost for {minutes} min: target {value}",
    "boost_off": "Boost over: target back to {value}",
    "mode_set": "Mode set to {value}",
    "adopted": "Change on the device adopted: {what}",
    "send": "Sent {service} {value}",
    "send_shift": "Sent {service} {value} (wish {wish}, shifted by the external sensor)",
    "offset": "External sensor {ext} vs thermostat {trv}: setpoint {value}",
    "valve": "Valve position {value} %",
    "cover_shade": "Shading: shutter moves to {position} % (was {previous} %)",
    "cover_unshade": "Shading over: shutter moves back to {position} %",
    "awning_out": "Sun: awning extends to {position} %",
    "awning_in": "Sun gone: awning retracts to {position} %",
    "awning_wind": "Wind ({wind} km/h) above the limit: awning retracts to {position} %",
    "awning_rain": "Rain: awning retracts to {position} %",
    "awning_manual": "Awning moved by hand: the sun automation pauses for {minutes} min",
    "cover_vent": "Window open: shutter moves to the ventilation position {position} % (was {previous} %)",
    "cover_vent_end": "Window closed: shutter moves back to {position} %",
    "cover_daily_open": "Daily time ({daytype}, {at}): shutter opens to {position} %",
    "cover_open_skipped_vacation": "Daily opening ({at}) skipped: this shutter only opens by itself in vacation mode",
    "cover_daily_close": "Daily time ({daytype}, {at}): shutter closes to {position} %",
    "cover_daily_vent": "Daily time ({daytype}, {at}): window open, shutter closes only to the ventilation position {position} %",
    "cover_sunset": "Sunset: shutter moves to {position} %",
    "cover_sunset_skip_closing": "Sunset: no move, the closing time {at} has already passed",
    "cover_sunset_skip_pending": "Sunset: no move, the shutter is closing at its closing time",
    "cover_postponed": "Closing postponed: a window or door of the shutter is open",
    "cover_manual": "Moved manually to {position} %: automation paused for {minutes} min",
    "cover_position": "Shutter is now at {position} % (was {previous} %)",
    "retry": "The device did not take the last command, trying again in {delay} s (attempt {attempt})",
    "retry_slow": "The device is still not reachable ({hours} h so far): trying again every 5 minutes until it answers",
    "error": "Command {service} failed: {error}",
}


_DERIVED_TEMPERATURE = re.compile(r"feel|gef(ü|ue)hlt|apparent|dew|tau ?punkt|taupunkt|chill|humidex|heat.?index|hitze|wet.?bulb|frost", re.I)  # derived values of a weather station that share the device class temperature


class ClimateManager:
    """Owns the desired state of every managed climate entity."""

    def __init__(self, hass: HomeAssistant, entry) -> None:
        self.hass = hass
        self.entry = entry
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._data: dict[str, Any] = {"devices": {}, "applied": {}, "vacation": False, "away": False, "summer": False, "learn": {}, "device_history": {}, "log": [], "history": [], "covers": {}, "cover_history": {}, "ac_run": {}, "air_history": {}, "hum_boost": [], "win_log": {}, "boost": {}, "seasons": [], "started": None}
        self._log_listeners: list[Callable[[dict[str, Any]], None]] = []
        self._unsubs: list[CALLBACK_TYPE] = []
        self._reconfigure_lock = asyncio.Lock()
        self._timers: dict[str, CALLBACK_TYPE] = {}
        self._listeners: list[Callable[[], None]] = []
        self._ignore_until: dict[str, float] = {}
        self._pushed: dict[str, tuple[float, float]] = {}  # entity -> (time, value) of the last external temperature given to the thermostat
        self._push_failed: set[str] = set()
        self._last_sent: dict[str, tuple[float, float]] = {}
        self._sent_at: dict[str, tuple[float, float]] = {}  # (time, setpoint) of our own last command only (a taken-over wish does not count)
        self._push_fail_at: dict[str, float] = {}
        self._last_valve: dict[str, float | None] = {}
        self._entity_area: dict[str, str] = {}  # managed entity -> area id
        self._device_entities: dict[str, list[str]] = {}  # managed entity -> other entities of its device
        self._device_meta: dict[str, dict[str, str]] = {}  # those entities -> domain, device class, name text
        self._battery_low_logged: dict[str, bool] = {}
        self._area_contacts: dict[str, list[str]] = {}  # area id -> window/door contacts
        self._area_humidity: dict[str, list[str]] = {}  # area id -> humidity sensors
        self._area_air: dict[str, dict[str, list[str]]] = {}  # area id -> {"co2": [...], "voc": [...]}
        self._windows: list[dict[str, list[str]]] = []  # one entry per window device: its contacts and tilt angles
        self._retry_timers: dict[str, CALLBACK_TYPE] = {}  # device -> timer of its next retry
        self._ac_timers: dict[str, CALLBACK_TYPE] = {}  # air conditioner -> timer that applies its wish after the compressor pause
        self._mode_since: dict[str, tuple[str, float]] = {}  # air conditioner -> (mode, when it began): for the minimum run and pause
        self._retry_count: dict[str, int] = {}  # device -> retries done since the last success
        self._failures: dict[str, int] = {}  # device -> failed commands so far
        self._started = False
        self._started_unsub = None
        self._slow_save = None
        self.covers = CoverController(self)
        self.awnings = AwningController(self)
        self.electric = ElectricController(self)
        self.monitor = ProblemMonitor(self)
        self.heating = HeatingAnalyzer(self)
        self._away_timer: CALLBACK_TYPE | None = None
        self._learning: dict[str, dict[str, Any]] = {}  # device -> a heat-up that is being observed
        self._hum_boost: set[str] = set()  # devices whose setpoint is raised by the humidity boost
        self._win_since: dict[str, tuple[float, float | None]] = {}  # device -> (since when a window is open, room temperature then)
        self._hum_lost: dict[str, float] = {}  # device -> since when its humidity sensor gives no value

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

    def plan_temp(
        self, entity_id: str, kind: str, schedules: list[dict[str, Any]] | None = None
    ) -> float | None:
        """Temperature for ``kind`` (target/setback/window).

        It lives in the heating plan: the first of the device's plans (or of ``schedules``) that sets it
        wins. A temperature override on the device (older versions) comes first, the global default last.
        """
        value = self.device_cfg(entity_id).get(self._PLAN_DEVICE_KEYS[kind])
        if value is None:
            for schedule in self._schedules_for(entity_id) if schedules is None else schedules:
                if schedule.get(kind) not in (None, ""):
                    value = schedule[kind]
                    break
        if value is None:
            value = self.options.get(CONF_PLAN, {}).get(kind, DEFAULT_PLAN.get(kind))
        return None if value is None else float(value)

    @property
    def vacation(self) -> bool:
        return bool(self._data.get("vacation"))

    def vacation_entity(self) -> str | None:
        return self.options.get(CONF_VACATION_ENTITY) or None

    def vacation_controllable(self) -> bool:
        entity = self.vacation_entity()
        return entity is None or entity.split(".")[0] in SUMMER_CONTROLLABLE

    def _vacation_from_entity(self) -> bool | None:
        """State of the configured switch entity: True/False, None if none configured or unknown."""
        entity = self.vacation_entity()
        state = self.hass.states.get(entity) if entity else None
        if state is None or state.state not in ("on", "off"):
            return None
        return state.state == "on"

    async def async_set_vacation(self, enabled: bool) -> None:
        """Switch vacation mode. With a configured entity that entity is the source of truth and gets switched."""
        entity = self.vacation_entity()
        if not entity:
            await self._async_apply_vacation(enabled)
            return
        domain = entity.split(".")[0]
        if domain not in SUMMER_CONTROLLABLE:
            raise ServiceValidationError(f"Vacation mode follows {entity}, which cannot be switched from here")
        await self.hass.services.async_call(
            domain, "turn_on" if enabled else "turn_off", {ATTR_ENTITY_ID: entity}, blocking=True
        )  # its state change switches the mode

    async def _async_sync_vacation(self) -> None:
        """Follow the configured entity (unknown/unavailable keeps the last known mode)."""
        value = self._vacation_from_entity()
        if value is not None:
            await self._async_apply_vacation(value)

    async def _async_apply_vacation(self, enabled: bool) -> None:
        """Vacation mode: every device holds its setback temperature, schedules are paused."""
        if enabled == self.vacation:
            return
        if enabled and self.away:
            await self._async_apply_away(False, apply=False)  # vacation takes over: give back the wishes first
        self._data["vacation"] = enabled
        for entity_id in self.entities:
            dev = self._dev(entity_id)
            self._event(entity_id, "vacation_on" if enabled else "vacation_off", value=self.plan_temp(entity_id, PLAN_SETBACK))
            if enabled:
                dev["vacation_prev"] = dev.get("target")
                state = self.hass.states.get(entity_id)
                if self.device_type(entity_id) == "ac" and state is not None and state.state in (HVACMode.COOL, HVACMode.DRY):
                    away_cool = float(self.options.get(CONF_AWAY_COOL, DEFAULT_AWAY_COOL) or DEFAULT_AWAY_COOL)  # an air conditioner that cools is raised, never cooled down to the radiator setback
                    dev["target"] = max(away_cool, float(dev.get("target") or 0))
                    continue
                if self.device_type(entity_id) == "ac" and (state is None or state.state not in (HVACMode.HEAT, HVACMode.HEAT_COOL, HVACMode.AUTO)):
                    continue  # off or unknown: nothing to lower
                setback = self.plan_temp(entity_id, PLAN_SETBACK)
                if setback is not None:
                    dev["target"] = setback
            else:
                if "vacation_prev" in dev:
                    prev = dev.pop("vacation_prev")
                    if prev is None:
                        dev.pop("target", None)  # it had no wish of its own before
                    else:
                        dev["target"] = prev
        self._data["applied"].clear()
        self._save()
        if not enabled:
            await self._async_run_schedules()  # schedule devices go straight to their plan (no brief jump to the old wish first)
        for entity_id in self.entities:
            await self._async_apply(entity_id)
        if not enabled:
            await self._async_sync_away()  # nobody home after all: away mode starts
        self._notify()

    # --------------------------------------------------------------- presence
    @property
    def away(self) -> bool:
        """Nobody is home (persons / trackers): the devices hold the away temperature, schedules are paused."""
        return bool(self._data.get("away"))

    def presence_entities(self) -> list[str]:
        return list(self.options.get(CONF_PRESENCE, []))

    def presence_home(self) -> bool | None:
        """True if somebody is home, False if nobody is, None without a usable presence entity."""
        known = False
        for entity_id in self.presence_entities():
            state = self.hass.states.get(entity_id)
            if state is None or state.state in _UNKNOWN:
                continue
            known = True
            if state.state in ("home", "on"):
                return True
        return False if known else None

    async def _async_check_presence(self) -> None:
        """Somebody came home: away mode ends at once. Nobody is home: it starts after the delay."""
        if self._away_timer:
            self._away_timer()
            self._away_timer = None
        home = self.presence_home()
        if home is None:
            return
        delay = int(self.options.get(CONF_AWAY_DELAY, DEFAULT_AWAY_DELAY) or 0) * 60
        if home or delay <= 0:
            await self._async_sync_away()
            return

        async def _fire(_now: datetime) -> None:
            self._away_timer = None
            await self._async_sync_away()  # looks again: somebody may have come back meanwhile

        self._away_timer = async_call_later(self.hass, delay, _fire)

    async def _async_sync_away(self) -> None:
        home = self.presence_home()
        if home is None:
            return  # nothing usable: keep the last mode
        summer_ac = self.summer and any(self._ac_season_variants(e) for e in self.entities)  # an air conditioner that cools by plan in summer
        want = home is False and not self.vacation and (not self.summer or summer_ac)
        if want != self.away:
            await self._async_apply_away(want)

    async def _async_apply_away(self, enabled: bool, apply: bool = True) -> None:
        """Away mode: every device holds the away temperature (never raising a lower wish), schedules are paused."""
        if enabled == self.away:
            return
        self._data["away"] = enabled
        away_temp = self.profiles().get("away")
        self._event(None, "away_on" if enabled else "away_off", value=away_temp)
        for entity_id in self.entities:
            dev = self._dev(entity_id)
            if enabled:
                if self.cooling_only(entity_id):
                    continue  # left alone
                state = self.hass.states.get(entity_id)
                if state is not None and state.state == HVACMode.COOL and self.device_type(entity_id) == "ac":
                    away_cool = float(self.options.get(CONF_AWAY_COOL, DEFAULT_AWAY_COOL) or DEFAULT_AWAY_COOL)  # cooling: raised, nobody needs it cool
                    dev["away_prev"] = dev.get("target")
                    dev["target"] = max(away_cool, float(dev.get("target") or 0))
                    continue
                heating_now = state is not None and state.state == HVACMode.HEAT  # an air conditioner that heats is lowered, too
                if not (self._is_heater(entity_id, unknown=True) or heating_now):  # an unreachable thermostat gets the away temperature, too, when it comes back
                    continue  # an air conditioner that cools or is off keeps its target
                dev["away_prev"] = dev.get("target")
                if away_temp is not None and dev.get("mode") != HVACMode.OFF:
                    current = dev.get("target")
                    dev["target"] = float(away_temp) if current is None else min(float(away_temp), float(current))
            else:
                if "away_prev" in dev:
                    prev = dev.pop("away_prev")
                    if prev is None:
                        dev.pop("target", None)  # it had no wish of its own before
                    else:
                        dev["target"] = prev
        self._data["applied"].clear()
        self._save()
        if apply:
            if not enabled:
                await self._async_run_schedules()  # schedule devices go straight to their plan (no brief jump to the old wish first)
            for entity_id in self.entities:
                await self._async_apply(entity_id)
        self._notify()

    # ------------------------------------------------------------- summer mode
    @property
    def summer(self) -> bool:
        """Summer mode pauses all control and keeps the thermostats switched off."""
        return bool(self._data.get("summer"))

    def summer_entity(self) -> str | None:
        return self.options.get(CONF_SUMMER_ENTITY) or None

    def summer_inverted(self) -> bool:
        """Option "the entity is the winter mode": it is on in winter and off in summer."""
        return bool(self.options.get(CONF_SUMMER_INVERT, False))

    def summer_controllable(self) -> bool:
        entity = self.summer_entity()
        return entity is None or entity.split(".")[0] in SUMMER_CONTROLLABLE

    def _summer_from_entity(self) -> bool | None:
        """State of the configured switch entity: True/False, None if none configured or unknown."""
        entity = self.summer_entity()
        state = self.hass.states.get(entity) if entity else None
        if state is None or state.state not in ("on", "off"):
            return None
        return (state.state == "on") != self.summer_inverted()

    async def async_set_summer(self, enabled: bool) -> None:
        """Switch summer mode. With a configured entity that entity is the source of truth and gets switched."""
        entity = self.summer_entity()
        if not entity:
            await self._async_apply_summer(enabled, "manual")
            return
        domain = entity.split(".")[0]
        if domain not in SUMMER_CONTROLLABLE:
            raise ServiceValidationError(f"Summer mode follows {entity}, which cannot be switched from here")
        await self.hass.services.async_call(
            domain, "turn_on" if enabled != self.summer_inverted() else "turn_off", {ATTR_ENTITY_ID: entity}, blocking=True
        )  # its state change switches the mode

    async def _async_sync_summer(self, startup: bool = False) -> None:
        """Follow the configured entity (unknown/unavailable keeps the last known mode)."""
        value = self._summer_from_entity()
        if value is None:
            return
        if startup:  # before the devices are reconciled: just adopt the state
            if value != self.summer:
                self._data["summer"] = value
                self._record_season(value)
                self._save()
                self._event(None, "summer_on" if value else "summer_off", source=self.summer_entity())
            return
        await self._async_apply_summer(value, self.summer_entity())

    def _record_season(self, summer: bool) -> None:
        """Keep the periods of summer and winter mode: [kind, start, end or None], the last 20."""
        now = dt_util.utcnow().timestamp()
        periods = self._data.setdefault("seasons", [])
        if periods and periods[-1][2] is None:
            periods[-1][2] = now
        periods.append(["summer" if summer else "winter", now, None])
        del periods[:-20]

    def seasons(self) -> list[list[Any]]:
        """The periods of summer and winter mode, newest first: [kind, start, end (None = running)]. The mode that has been
        on since the start of the recording begins at the time it was first seen."""
        periods = [list(p) for p in self._data.get("seasons", [])]
        if not periods:
            periods = [["summer" if self.summer else "winter", self._data.get("started") or dt_util.utcnow().timestamp(), None]]
        return periods[::-1]

    async def _async_apply_summer(self, enabled: bool, source: str | None) -> None:
        if enabled == self.summer:
            return
        if enabled and self.away:
            await self._async_apply_away(False, apply=False)
        self._data["summer"] = enabled
        self._record_season(enabled)
        self._save()
        self._event(None, "summer_on" if enabled else "summer_off", source=source)
        if enabled:
            await self._async_run_schedules()  # air conditioners with a plan for the summer start with their summer variant (no jump through the winter state)
        for entity_id in self.entities:
            await self._async_apply(entity_id)  # on: everything off; off: the desired state is restored
        if not enabled:
            self._data["applied"].clear()
            for entity_id in self.entities:
                await self._async_reconcile(entity_id, immediate=True)  # window state first
            await self._async_run_schedules()
            await self._async_sync_away()
        self._notify()

    async def _async_switch_off(self, entity_id: str) -> None:
        """Switch the device off (or to its minimum temperature if it has no off mode)."""
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return  # enforced once the device is back
        if HVACMode.OFF in (state.attributes.get("hvac_modes") or []):
            if state.state != HVACMode.OFF:
                await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: HVACMode.OFF})
        else:
            low = state.attributes.get(ATTR_MIN_TEMP)
            if low is not None and state.attributes.get(ATTR_TEMPERATURE) != low:
                await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: low})

    # --------------------------------------------------------------- lifecycle
    async def async_start(self) -> None:
        stored = await self._store.async_load()
        migrated = False
        if stored is None:  # first start after the rename: take over the old state and log
            stored = await Store(self.hass, STORAGE_VERSION, LEGACY_STORAGE_KEY).async_load()
            migrated = bool(stored)
        if stored:
            self._data = {
                "devices": stored.get("devices", {}),
                "applied": stored.get("applied", {}),
                "vacation": bool(stored.get("vacation", False)),
                "away": bool(stored.get("away", False)),
                "learn": dict(stored.get("learn", {})),
                "device_history": dict(stored.get("device_history", {})),
                "summer": bool(stored.get("summer", False)),
                "log": list(stored.get("log", []))[-_LOG_LIMIT:],
                "history": list(stored.get("history", []))[-_HISTORY_LIMIT:],
                "covers": dict(stored.get("covers", {})),
                "awnings": dict(stored.get("awnings", {})),
                "cover_history": dict(stored.get("cover_history", {})),
                "ac_run": dict(stored.get("ac_run", {})),
                "air_history": dict(stored.get("air_history", {})),
                "hum_boost": list(stored.get("hum_boost", [])),
                "win_log": dict(stored.get("win_log", {})),
                "boost": dict(stored.get("boost", {})),
                "seasons": [list(p) for p in stored.get("seasons", [])],
                "started": stored.get("started") or dt_util.utcnow().timestamp(),
            }
            self._hum_boost = {e for e in self._data["hum_boost"] if e in self.entities}  # a boost survives a restart
        if migrated:
            self._event(None, "migrated")
        await self.heating.async_load()
        self._rebuild_areas()
        for registry_event in (
            er.EVENT_ENTITY_REGISTRY_UPDATED, dr.EVENT_DEVICE_REGISTRY_UPDATED,
            ar.EVENT_AREA_REGISTRY_UPDATED, fr.EVENT_FLOOR_REGISTRY_UPDATED,
        ):
            self._unsubs.append(self.hass.bus.async_listen(registry_event, self._async_registry_event))
        self._subscribe()
        self._unsubs.append(
            async_track_time_change(self.hass, self._async_minute, second=0)
        )
        if self.hass.is_running:
            await self._async_startup()
        else:
            self._started_unsub = self.hass.bus.async_listen_once(
                EVENT_HOMEASSISTANT_STARTED, self._async_on_started
            )

    async def _async_on_started(self, _event: Event) -> None:
        self._started_unsub = None  # fired: there is nothing left to unsubscribe
        await self._async_startup()

    async def _guarded(self, what: str, coro) -> None:
        """One step of the start-up: an error in it is logged and must not stop the others (the minute loop is guarded the same way)."""
        try:
            await coro
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Climate Assistant start-up: %s failed", what)

    async def _async_startup_device(self, entity_id: str) -> None:
        self._init_desired(entity_id)
        await self._async_reconcile(entity_id, immediate=True)
        self._log_valve(entity_id)
        self._log_battery(entity_id)
        self._track_window(entity_id, started=self._window_open_since(entity_id))  # a window that is open already counts from when it was opened

    async def _async_startup(self) -> None:
        """After (re)start: check every window contact and reconcile."""
        self._started = True
        self.covers.begin_grace()  # shutters in the ventilation position must not move because of stale start-up values
        self._event(None, "start", count=len(self.entities))
        await self._guarded("summer", self._async_sync_summer(startup=True))
        for entity_id in self.entities:
            await self._guarded(entity_id, self._async_startup_device(entity_id))
        await self._guarded("vacation", self._async_sync_vacation())  # follow the configured entity (needs the desired state set up above)
        await self._guarded("away", self._async_sync_away())  # nobody home while we were down (or somebody came back)
        await self._guarded("schedules", self._async_run_schedules())
        await self._guarded("contacts", self.covers.async_contacts_changed())  # a window may have been opened while we were away
        try:
            self._sample_history(force=True)
        except Exception:  # noqa: BLE001
            _LOGGER.exception("Climate Assistant start-up: sampling the history failed")
        self._notify()

    async def async_stop(self) -> None:
        for unsub in self._unsubs:
            unsub()
        self._unsubs.clear()
        if getattr(self, "_started_unsub", None):
            self._started_unsub()
            self._started_unsub = None
        if getattr(self, "_state_unsub", None):
            self._state_unsub()
            self._state_unsub = None
        self._started = False
        for cancel in self._timers.values():
            cancel()
        self._timers.clear()
        for cancel in self._retry_timers.values():
            cancel()
        self._retry_timers.clear()
        for cancel in self._ac_timers.values():
            cancel()
        self._ac_timers.clear()
        if self._away_timer:
            self._away_timer()
            self._away_timer = None
        await self.heating.async_stop()
        self.covers.stop()
        if self._slow_save is not None:
            self._slow_save()
            self._slow_save = None
        await self._store.async_save(self._data)  # a change of the last second must survive a reload

    async def async_reconfigure(self) -> None:
        """Options changed: re-subscribe and re-evaluate (no reload needed). Two saves in a row are handled one after the other."""
        async with self._reconfigure_lock:
            await self._async_reconfigure()

    async def _async_reconfigure(self) -> None:
        self._rebuild_areas()
        await self.heating.async_refresh_energy()  # a changed gas choice or Energy dashboard: watch the right meter
        self._resubscribe_state()
        await self._async_release_removed()
        if self._started:
            await self._async_sync_summer()
            await self._async_sync_vacation()  # a newly chosen vacation entity is followed at once
        self._data["applied"].clear()  # settings changed: re-apply the current plan state
        if self._started:
            self._event(None, "config")
            for entity_id in self.entities:
                self._init_desired(entity_id)
                await self._async_reconcile(entity_id, immediate=True)
            await self._async_run_schedules()
            await self.covers.async_contacts_changed()
            await self._async_check_presence()
        self._notify()

    async def _async_release_removed(self) -> None:
        """Devices taken out of the settings: stop their timers and retries and give back one that waits at its window temperature."""
        managed = set(self.entities)
        for entity_id in list(self._timers):
            if entity_id not in managed:
                self._timers.pop(entity_id)()
        for entity_id in list(self._retry_timers):
            if entity_id not in managed:
                self._retry_timers.pop(entity_id)()
                self._retry_count.pop(entity_id, None)
        for entity_id in list(self._pushed):
            if entity_id not in managed:
                self._pushed.pop(entity_id, None)
        for entity_id in list(self._ac_timers):
            if entity_id not in managed:
                self._ac_timers.pop(entity_id)()
        for entity_id in list(self._mode_since):
            if entity_id not in managed:
                self._mode_since.pop(entity_id, None)
        for entity_id in list(self._data.get("ac_run", {})):
            if entity_id not in managed:
                self._data["ac_run"].pop(entity_id, None)
        for entity_id, dev in list(self._data["devices"].items()):
            if entity_id not in managed and dev.get("paused"):
                dev["paused"] = False
                self._save()
                if self._started:
                    await self._async_apply(entity_id)  # one last time: back to the wish instead of staying at the window temperature

    # ------------------------------------------------------------ subscriptions
    def _watched(self) -> list[str]:
        watched: list[str] = [e for e in (self.summer_entity(), self.vacation_entity()) if e]
        watched.extend(self.presence_entities())
        watched.extend(self.heating.watched())
        watched.extend(self.covers.watched())
        watched.extend(self._window_entities())
        watched.extend(self.covers.ids())
        watched.extend(self.awnings.ids())
        watched.extend(self.awnings.watched())
        for entity_id in self.entities:
            watched.append(entity_id)
            cfg = self.device_cfg(entity_id)
            watched.extend(self.window_sensors(entity_id))
            watched.extend(self._ext_sensor_ids(entity_id))
            if cfg.get(DEV_VALVE_SENSOR):
                watched.append(cfg[DEV_VALVE_SENSOR])
            watched.extend(e for e in (self.battery_entity(entity_id), self.battery_low_entity(entity_id), self.valve_entity(entity_id)) if e)
        return list(dict.fromkeys(watched))

    def _subscribe(self) -> None:
        self._state_unsub = async_track_state_change_event(
            self.hass, self._watched(), self._async_state_event
        )

    def _resubscribe_state(self) -> None:
        if getattr(self, "_state_unsub", None):
            self._state_unsub()
            self._state_unsub = None
        self._subscribe()

    def async_add_listener(self, listener: Callable[[], None]) -> CALLBACK_TYPE:
        self._listeners.append(listener)

        def _remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return _remove

    @callback
    def _notify(self) -> None:
        for listener in list(self._listeners):
            listener()

    # ----------------------------------------------------------------- log
    @property
    def log(self) -> list[dict[str, Any]]:
        return list(self._data["log"])

    def async_add_log_listener(self, listener: Callable[[dict[str, Any]], None]) -> CALLBACK_TYPE:
        self._log_listeners.append(listener)

        def _remove() -> None:
            if listener in self._log_listeners:
                self._log_listeners.remove(listener)

        return _remove

    def _event(self, entity_id: str | None, kind: str, **data: Any) -> None:
        """Record what happened: activity log, Home Assistant log and a bus event."""
        try:
            message = _MESSAGES.get(kind, kind).format(**{k: ("–" if v is None else v) for k, v in data.items()})
        except (KeyError, IndexError):
            message = kind
        entry = {
            "ts": dt_util.utcnow().isoformat(),
            "entity_id": entity_id,
            "kind": kind,
            "category": LOG_CATEGORIES.get(kind, "system"),
            "data": data,
            "msg": message,
        }
        log = self._data["log"]
        log.append(entry)
        while len(log) > _LOG_LIMIT:  # the oldest noisy line goes first: ten reloads of the settings (a check and two plan lines per device each) must not wipe the shutter moves of the evening
            del log[next((i for i, e in enumerate(log) if e["kind"] in _NOISY_EVENTS), 0)]
        self._save(slow=kind in _FREQUENT_EVENTS)
        level = logging.WARNING if kind == "error" else logging.INFO
        _LOGGER.log(level, "[%s] %s", entity_id or "global", message)
        self.hass.bus.async_fire(
            EVENT_NAME, {"entity_id": entity_id, "kind": kind, "category": entry["category"], "message": message, **data}
        )
        for listener in list(self._log_listeners):
            try:
                listener(entry)
            except Exception:  # noqa: BLE001 - a broken panel connection must not break the controller
                _LOGGER.debug("A log listener failed", exc_info=True)

    def _save(self, slow: bool = False) -> None:
        """Write the data soon; `slow` (log lines, history) only collects them for half a minute: fewer writes on an SD card."""
        if slow:
            if self._slow_save is None:
                self._slow_save = _call_later_slow(self.hass, _SLOW_SAVE, self._flush_slow)
            return
        self._store.async_delay_save(lambda: self._data, 1)

    async def _flush_slow(self, _now: datetime) -> None:
        self._slow_save = None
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
        self._event(entity_id, "target_set", value=float(temperature))
        self._dev(entity_id)["target"] = float(temperature)
        self._save()
        await self._async_apply(entity_id)
        self._notify()

    async def async_boost(self, entity_id: str, minutes: float | None = None, temperature: float | None = None) -> None:
        """Heat up quickly: for ``minutes`` the target is raised (``temperature``, else 2 K above the wish), then it goes back."""
        if self.device_type(entity_id) == "ac":
            return
        minutes = float(minutes or BOOST_DEFAULT_MINUTES)
        boosts = self._data.setdefault("boost", {})
        dev = self._dev(entity_id)
        previous = boosts[entity_id]["prev"] if entity_id in boosts else dev.get("target")
        if temperature is None:
            temperature = float(dev.get("target") or self._current_temperature(entity_id) or 20.0) + BOOST_DEFAULT_K
        state = self.hass.states.get(entity_id)
        temperature = self._clamp(float(temperature), state) if state is not None else float(temperature)
        boosts[entity_id] = {"until": dt_util.utcnow().timestamp() + minutes * 60, "prev": previous, "wish": temperature}
        self._event(entity_id, "boost_on", minutes=round(minutes), value=temperature)
        self._dev(entity_id)["target"] = temperature
        self._save()
        await self._async_apply(entity_id)
        self._notify()

    async def _async_update_boost(self) -> None:
        """Once a minute: a boost that is over sets the target back (unless somebody set another target meanwhile)."""
        boosts = self._data.get("boost") or {}
        now = dt_util.utcnow().timestamp()
        for entity_id in [e for e, b in boosts.items() if e not in self.entities or b["until"] <= now]:
            b = boosts.pop(entity_id)
            dev = self._dev(entity_id) if entity_id in self.entities else {}  # (a device taken out of the settings gets no record)
            if entity_id in self.entities and b.get("prev") is not None and dev.get("target") == b.get("wish"):
                dev["target"] = float(b["prev"])
                self._event(entity_id, "boost_off", value=float(b["prev"]))
                await self._async_apply(entity_id)
            self._save()
            self._notify()

    async def async_set_mode(self, entity_id: str, mode: str) -> None:
        state = self.hass.states.get(entity_id)
        modes = state.attributes.get("hvac_modes") if state is not None else None
        if modes and str(mode) not in modes:
            return  # the device does not offer it (e.g. "heat" for an air conditioner): do not store a mode it can never reach
        self._event(entity_id, "mode_set", value=str(mode))
        self._dev(entity_id)["mode"] = str(mode)
        self._save()
        await self._async_apply(entity_id)
        self._notify()

    async def async_apply_profile(self, entity_id: str, profile: str) -> None:
        await self.async_set_target(entity_id, float(self.profiles()[profile]))

    # --------------------------------------------------------------- windows
    # ------------------------------------------------------------------ areas
    def _area_of(self, entry) -> str | None:
        """Area of a registry entry: its own, else the area of its device."""
        if entry.area_id:
            return entry.area_id
        if entry.device_id:
            device = dr.async_get(self.hass).async_get(entry.device_id)
            return device.area_id if device else None
        return None

    def _rebuild_areas(self) -> bool:
        """Work out which contacts/devices sit in which area and which entities belong to each device."""
        managed = set(self.entities)
        ignored = set(self.options.get(CONF_IGNORED_CONTACTS, []))
        entity_area: dict[str, str] = {}
        contacts: dict[str, list[str]] = {}
        by_device: dict[str, list] = {}
        managed_device: dict[str, str] = {}
        entries = [e for e in er.async_get(self.hass).entities.values() if not e.disabled]
        # 1. the contacts: binary sensors of the window/door classes, and the devices they belong to
        contact_devices: dict[str, list[str]] = {}  # device -> its contact entities
        device_area: dict[str, str] = {}  # device -> area of its contact
        for entry in entries:
            if entry.domain == "binary_sensor" and (entry.device_class or entry.original_device_class) in CONTACT_CLASSES and entry.device_id:
                contact_devices.setdefault(entry.device_id, []).append(entry.entity_id)
                if (found := self._area_of(entry)) and entry.device_id not in device_area:
                    device_area[entry.device_id] = found
        # the windows (one per device) for the open/tilted counters: contacts of the window classes with an area, not ignored
        windows: dict[str, dict[str, list[str]]] = {}
        for entry in entries:
            if (
                entry.domain == "binary_sensor"
                and (entry.device_class or entry.original_device_class) in WINDOW_CLASSES
                and entry.entity_id not in ignored
                and self._area_of(entry) is not None
            ):
                windows.setdefault(entry.device_id or entry.entity_id, {"contacts": [], "tilt": []})["contacts"].append(entry.entity_id)
        for entry in entries:
            if entry.device_id:
                by_device.setdefault(entry.device_id, []).append(entry)
                if entry.entity_id in managed:
                    managed_device[entry.entity_id] = entry.device_id
            is_contact = entry.domain == "binary_sensor" and (entry.device_class or entry.original_device_class) in CONTACT_CLASSES
            # 2. a tilt angle only counts as part of such a device (it is no window contact on its own)
            is_tilt = (
                not is_contact
                and entry.device_id in contact_devices
                and is_tilt_sensor(
                    entry.domain,
                    " ".join(filter(None, [entry.entity_id, entry.translation_key, entry.original_name, entry.name])),
                    entry.unit_of_measurement,
                )
            )
            is_contact = is_contact or is_tilt
            if entry.entity_id not in managed and not is_contact:
                continue
            # 3. the area is only looked at for what passed the filters above (a tilt sensor uses its device's contact area)
            area = self._area_of(entry) or (device_area.get(entry.device_id) if is_tilt else None)
            if area is None:
                continue
            if entry.entity_id in managed:
                entity_area[entry.entity_id] = area
            if is_tilt:
                off = entry.entity_id in ignored or any(c in ignored for c in contact_devices[entry.device_id])
            else:
                off = entry.entity_id in ignored
            if is_tilt and not off and entry.device_id in windows:
                windows[entry.device_id]["tilt"].append(entry.entity_id)
            if is_contact and not off:  # ignored contacts only count where chosen by hand
                contacts.setdefault(area, []).append(entry.entity_id)
        for sensors in contacts.values():
            sensors.sort()
        humidity: dict[str, list[str]] = {}
        for entry in entries:
            if entry.domain == "sensor" and (entry.device_class or entry.original_device_class) == "humidity" and (found := self._area_of(entry)):
                humidity.setdefault(found, []).append(entry.entity_id)
        for sensors in humidity.values():
            sensors.sort()
        self._area_humidity = humidity
        air: dict[str, dict[str, list[str]]] = {}
        for entry in entries:
            kind = _AIR_KINDS.get((entry.device_class or entry.original_device_class) or "") if entry.domain == "sensor" else None
            if kind and (found := self._area_of(entry)):
                air.setdefault(found, {}).setdefault(kind, []).append(entry.entity_id)
        for kinds in air.values():
            for sensors in kinds.values():
                sensors.sort()
        self._area_air = air
        device_entities: dict[str, list[str]] = {}
        meta: dict[str, dict[str, str]] = {}
        for entity_id, device_id in managed_device.items():
            siblings = [
                e for e in by_device[device_id]
                if e.entity_id != entity_id and e.domain != "climate" and not e.hidden_by
            ]
            device_entities[entity_id] = sorted(e.entity_id for e in siblings)
            for e in siblings:
                meta[e.entity_id] = {
                    "domain": e.domain,
                    "device_class": e.device_class or e.original_device_class or "",
                    "text": " ".join(filter(None, [e.entity_id, e.translation_key, e.original_name])).lower(),
                }
        window_list = [{"contacts": sorted(w["contacts"]), "tilt": sorted(w["tilt"])} for w in windows.values()]
        window_list.sort(key=lambda w: w["contacts"])
        changed = (entity_area, contacts, device_entities, meta, window_list) != (
            self._entity_area, self._area_contacts, self._device_entities, self._device_meta, self._windows,
        )
        self._windows = window_list
        self._entity_area, self._area_contacts = entity_area, contacts
        self._device_entities, self._device_meta = device_entities, meta
        return changed

    async def _async_registry_event(self, event: Event) -> None:
        if not self._rebuild_areas():
            if event.event_type in (ar.EVENT_AREA_REGISTRY_UPDATED, fr.EVENT_FLOOR_REGISTRY_UPDATED):
                self._notify()  # an area moved to another floor or a name changed: the sensors follow
            return
        self._resubscribe_state()
        if self._started:
            self._event(None, "areas_changed")
            for entity_id in self.entities:
                await self._async_reconcile(entity_id, immediate=True)
        self._notify()

    # ------------------------------------------------------- device entities
    def device_entities(self, entity_id: str) -> list[str]:
        """The other entities of the thermostat's Home Assistant device (battery, valve, ...)."""
        return list(self._device_entities.get(entity_id, []))

    def _sibling(self, entity_id: str, match) -> str | None:
        for sid in self._device_entities.get(entity_id, []):
            if match(self._device_meta.get(sid, {})):
                return sid
        return None

    def battery_entity(self, entity_id: str) -> str | None:
        return self._sibling(entity_id, lambda m: m.get("domain") == "sensor" and m.get("device_class") == "battery")

    def battery_low_entity(self, entity_id: str) -> str | None:
        return self._sibling(entity_id, lambda m: m.get("domain") == "binary_sensor" and m.get("device_class") == "battery")

    def valve_entity(self, entity_id: str) -> str | None:
        """A sensor/number of the same device that carries the valve position."""
        for key in _VALVE_KEYS:
            found = self._sibling(
                entity_id,
                lambda m, k=key: m.get("domain") in ("sensor", "number")
                and k in m.get("text", "")
                and not any(x in m.get("text", "") for x in _VALVE_EXCLUDE),
            )
            if found:
                return found
        return None

    def battery_level(self, entity_id: str) -> float | None:
        sid = self.battery_entity(entity_id)
        state = self.hass.states.get(sid) if sid else None
        if state is None or state.state in _UNKNOWN:
            return None
        return self._percent(state.state)

    def battery_low(self, entity_id: str) -> bool | None:
        level = self.battery_level(entity_id)
        if level is not None:
            return level <= _BATTERY_LOW
        sid = self.battery_low_entity(entity_id)
        state = self.hass.states.get(sid) if sid else None
        if state is None or state.state in _UNKNOWN:
            return None
        return state.state == STATE_ON

    def _log_battery(self, entity_id: str) -> None:
        low = self.battery_low(entity_id)
        if low is None:
            return
        if low and not self._battery_low_logged.get(entity_id):
            level = self.battery_level(entity_id)
            self._event(entity_id, "battery_low", value=f"{level:.0f} %" if level is not None else "low")
        self._battery_low_logged[entity_id] = low

    def area_contacts(self, entity_id: str) -> list[str]:
        """Window/door contacts in the same area as the device."""
        area = self._entity_area.get(entity_id)
        return list(self._area_contacts.get(area, [])) if area else []

    def window_sensors(self, entity_id: str) -> list[str]:
        """Contacts that pause the device: its own plus, by default, those of its area."""
        cfg = self.device_cfg(entity_id)
        sensors = list(cfg.get(DEV_WINDOW_SENSORS, []))
        if self.options.get(CONF_AREA_WINDOWS, True) and cfg.get(DEV_AREA_WINDOWS, True):
            sensors += [s for s in self.area_contacts(entity_id) if s not in sensors]
        return sensors

    def _is_door(self, sensor: str) -> bool:
        state = self.hass.states.get(sensor)
        return state is not None and state.attributes.get("device_class") in ("door", "garage_door")

    def door_delay(self, entity_id: str) -> int | None:
        """Seconds a door has to be open before the thermostat reacts: the device's own, else the general one; None = like a window."""
        for value in (self.device_cfg(entity_id).get(DEV_DOOR_DELAY), self.options.get(CONF_DOOR_DELAY)):
            if value not in (None, ""):
                return int(value)
        return None

    def window_open(self, entity_id: str) -> bool | None:
        """True if any contact is open, False if all closed, None if unknown."""
        sensors = self.window_sensors(entity_id)
        known = False
        for sensor in sensors:
            is_open = contact_open(self.hass.states.get(sensor), self.tilt_threshold())
            if is_open is None:
                continue
            known = True
            if is_open:
                return True
        return False if known else None

    def window_status(self) -> dict[str, list[str]]:
        """Open and tilted windows, each window device counted once: tilted if its angle is above the threshold,
        else open if one of its contacts is open. Lists the contact entity of every window."""
        threshold = self.tilt_threshold()
        status: dict[str, list[str]] = {"open": [], "tilted": []}
        for window in self._windows:
            if any(contact_open(self.hass.states.get(t), threshold) is True for t in window["tilt"]):
                status["tilted"].append(window["contacts"][0])
            elif any(contact_open(self.hass.states.get(c), threshold) is True for c in window["contacts"]):
                status["open"].append(window["contacts"][0])
        return status

    def _window_entities(self) -> list[str]:
        return [e for w in self._windows for e in (*w["contacts"], *w["tilt"])]

    def tilt_threshold(self) -> float:
        """Angle sensors report 0 for a closed window; a value above this threshold counts as open or tilted."""
        try:
            return float(self.options.get(CONF_TILT_THRESHOLD) or 0)
        except (TypeError, ValueError):
            return 0.0

    async def _async_reconcile(self, entity_id: str, immediate: bool) -> None:
        """Bring the device in line with the current window state."""
        if self._cooling_only_idle(entity_id):
            await self._async_apply(entity_id)  # no window logic for it: left alone
            return
        cfg = self.device_cfg(entity_id)
        is_open = self.window_open(entity_id)
        dev = self._dev(entity_id)
        if immediate and self.window_sensors(entity_id):
            self._event(
                entity_id, "check",
                window={True: "open", False: "closed", None: "unknown"}[is_open],
                paused=bool(dev.get("paused")),
            )
        if is_open is None:
            # no contact configured or all unknown: keep whatever was stored
            if dev.get("paused"):
                await self._async_pause(entity_id)
            elif not self.window_sensors(entity_id):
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
        if is_open:
            opened = [s for s in self.window_sensors(entity_id) if contact_open(self.hass.states.get(s), self.tilt_threshold()) is True]
            door = self.door_delay(entity_id)
            if door is not None and opened and all(self._is_door(s) for s in opened):
                delay = door  # only doors are open: they get their own tolerance time
        self._cancel_timer(entity_id)
        if delay > 0:
            self._event(entity_id, "pause_scheduled" if is_open else "resume_scheduled", delay=delay)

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
        window_temp = None if self.device_type(entity_id) == "ac" else self.plan_temp(entity_id, PLAN_WINDOW)  # an air conditioner is switched off while a window is open
        if not dev.get("paused"):
            dev["paused"] = True
            self._save()
            self._event(
                entity_id, "paused",
                action=f"{window_temp} °" if window_temp is not None and dev.get("mode") != HVACMode.OFF else "off",
            )
        if self._summer_off(entity_id):  # summer mode wins: no window temperature, the device stays off
            await self._async_switch_off(entity_id)
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return  # enforced once the device is back (see _async_state_event)
        modes = state.attributes.get("hvac_modes") or []
        mode = dev.get("mode")
        if window_temp is not None and mode != HVACMode.OFF:
            if mode and mode != state.state and mode in modes:
                await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: mode})
            window_temp = self._clamp(window_temp, state)
            if state.attributes.get(ATTR_TEMPERATURE) != window_temp:
                await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: window_temp})
        else:
            await self._async_switch_off(entity_id)

    async def _async_resume(self, entity_id: str) -> None:
        dev = self._dev(entity_id)
        dev["paused"] = False
        self._save()
        self._event(entity_id, "resumed")
        await self._async_apply(entity_id)

    # ------------------------------------------------------------- applying
    @staticmethod
    def _percent(value: Any) -> float | None:
        try:
            number = float(value)
        except (TypeError, ValueError):
            return None
        return max(0.0, min(100.0, number))

    def valve_position(self, entity_id: str) -> float | None:
        """Valve opening in percent: configured sensor, else a known climate attribute."""
        sensor = self.device_cfg(entity_id).get(DEV_VALVE_SENSOR)
        if sensor:
            state = self.hass.states.get(sensor)
            if state is not None and state.state not in _UNKNOWN:
                return self._percent(state.state)
            return None
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        for attribute in _VALVE_ATTRIBUTES:
            if (value := self._percent(state.attributes.get(attribute))) is not None:
                return value
        sibling = self.valve_entity(entity_id)  # a sensor/number of the same device
        if sibling and (sstate := self.hass.states.get(sibling)) is not None and sstate.state not in _UNKNOWN:
            return self._percent(sstate.state)
        return None

    def _log_valve(self, entity_id: str) -> None:
        """Log the valve position on a significant change (not on every report)."""
        value = self.valve_position(entity_id)
        if value is None:
            return
        last = self._last_valve.get(entity_id)
        if last is None or abs(value - last) >= _VALVE_LOG_STEP or (value == 0) != (last == 0):
            self._last_valve[entity_id] = value
            self._event(entity_id, "valve", value=round(value))

    def _ext_sensor_ids(self, entity_id: str) -> list[str]:
        """Every sensor that can regulate the device: its own one and those of the variants of its air conditioner plans."""
        ids = [s for s in (self.device_cfg(entity_id).get(DEV_TEMP_SENSOR),) if s]
        for variant in self._ac_variants(entity_id):
            ids.extend(variant["sensors"])
        return list(dict.fromkeys(ids))

    def ext_temp(self, entity_id: str) -> float | None:
        """The room temperature the device regulates by: the sensors of the running air conditioner variant (mean, coolest or
        warmest room), else the device's own external sensor. None = the thermostat's own value counts."""
        dev = self._dev(entity_id)
        sensors = list(dev.get("ac_sensors") or [])
        how = dev.get("ac_sensor_mode") or "avg"
        if not sensors:
            own = self.device_cfg(entity_id).get(DEV_TEMP_SENSOR)
            sensors = [own] if own else []
        values = []
        for sensor in sensors:
            state = self.hass.states.get(sensor)
            if state is None or state.state in _UNKNOWN:
                continue
            seen = getattr(state, "last_reported", None) or state.last_updated
            if (dt_util.utcnow() - seen).total_seconds() > _EXT_STALE:
                continue  # a sensor that has been silent for hours is not a measurement any more
            try:
                values.append(float(state.state))
            except ValueError:
                continue
        if not values:
            return None
        return min(values) if how == "min" else max(values) if how == "max" else sum(values) / len(values)

    # --------------------------------------------------------------- humidity
    def humidity_sensor_ids(self, entity_id: str) -> list[str]:
        """The humidity sensors of a device's room: the one chosen for the device, else those in its area."""
        own = self.device_cfg(entity_id).get(DEV_HUM_SENSOR)
        if own:
            return [own]
        area = self._entity_area.get(entity_id)
        return list(self._area_humidity.get(area, [])) if area else []

    def humidity(self, entity_id: str) -> float | None:
        """Relative humidity of the device's room in percent (mean of its sensors), None without a usable sensor."""
        values = []
        for sensor in self.humidity_sensor_ids(entity_id):
            state = self.hass.states.get(sensor)
            if state is None or state.state in _UNKNOWN:
                continue
            seen = getattr(state, "last_reported", None) or state.last_updated
            if (dt_util.utcnow() - seen).total_seconds() > _EXT_STALE:
                continue
            try:
                value = float(state.state)
            except ValueError:
                continue
            if 0 <= value <= 100:
                values.append(value)
        return sum(values) / len(values) if values else None

    @staticmethod
    def absolute_humidity(temperature: float, relative: float) -> float:
        """Water in the air in g/m3 (Magnus formula)."""
        return 216.7 * (relative / 100 * 6.112 * math.exp(17.62 * temperature / (243.12 + temperature))) / (273.15 + temperature)

    @staticmethod
    def dew_point(temperature: float, relative: float) -> float | None:
        if relative <= 0:
            return None
        gamma = math.log(relative / 100) + 17.62 * temperature / (243.12 + temperature)
        return 243.12 * gamma / (17.62 - gamma)

    def outdoor_humidity(self) -> float | None:
        """Outdoor humidity: the own weather station, else the weather entity (its humidity attribute)."""
        own = self.station_value("humidity")
        if own is not None and 0 <= own <= 100:
            return own
        state = self.hass.states.get(self.options.get(CONF_WEATHER) or "")
        if state is None:
            return None
        value = state.attributes.get("humidity")
        return float(value) if isinstance(value, (int, float)) and 0 <= value <= 100 else None

    def air_sensor_ids(self, entity_id: str, kind: str) -> list[str]:
        """The CO2 / VOC sensors of a device's room: the one chosen for the device (CO2 only), else those in its area."""
        own = self.device_cfg(entity_id).get(DEV_CO2_SENSOR) if kind == "co2" else None
        if own:
            return [own]
        area = self._entity_area.get(entity_id)
        return list(self._area_air.get(area, {}).get(kind, [])) if area else []

    def air_value(self, entity_id: str, kind: str) -> tuple[float, str] | None:
        """Mean reading of the room's CO2 (ppm) or VOC sensors and its unit, None without a usable sensor."""
        values, unit = [], ""
        for sensor in self.air_sensor_ids(entity_id, kind):
            state = self.hass.states.get(sensor)
            if state is None or state.state in _UNKNOWN:
                continue
            seen = getattr(state, "last_reported", None) or state.last_updated
            if (dt_util.utcnow() - seen).total_seconds() > _EXT_STALE:
                continue
            try:
                value = float(state.state)
            except ValueError:
                continue
            if 0 <= value <= (10000 if kind == "co2" else 100000):
                values.append(value)
                unit = unit or str(state.attributes.get("unit_of_measurement") or "")
        return (sum(values) / len(values), unit) if values else None

    def co2(self, entity_id: str) -> float | None:
        found = self.air_value(entity_id, "co2")
        return found[0] if found else None

    @staticmethod
    def co2_level(ppm: float | None) -> str | None:
        return None if ppm is None else "good" if ppm < CO2_MID else "mid" if ppm < CO2_BAD else "bad"

    def room_comfort(self, entity_id: str) -> dict[str, Any]:
        """The comfort settings that count for the room of a device: the defaults, the general setting, then the room's own."""
        key = self._entity_area.get(entity_id)
        return roomstats.comfort_settings(self.options.get(CONF_COMFORT), (self.options.get(CONF_COMFORT_ROOMS) or {}).get(key))

    def hum_limit(self, entity_id: str) -> float:
        """From which relative humidity a room counts as too humid (mould risk): setting "hum_high", default 70 %."""
        return float(self.room_comfort(entity_id)["hum_high"])

    def vent_info(self, entity_id: str, humidity: float | None, room: float | None) -> dict[str, Any] | None:
        """The numbers behind the airing advice: water in the air inside and outside (g/m3) and the verdict (yes / dry_room / outside_wetter / window_open / no_outdoor)."""
        if humidity is None or room is None:
            return None
        out_t, out_h = self.outdoor_now(), self.outdoor_humidity()
        inside = self.absolute_humidity(room, humidity)
        info: dict[str, Any] = {"abs_in": round(inside, 1), "out_t": None if out_t is None else round(out_t, 1),
                                "out_h": None if out_h is None else round(out_h), "abs_out": None, "gain": None}
        if out_t is None or out_h is None:
            info["verdict"] = "no_outdoor"
            return info
        outside = self.absolute_humidity(out_t, out_h)
        info["abs_out"], info["gain"] = round(outside, 1), round(inside - outside, 1)
        info["verdict"] = ("window_open" if self.window_open(entity_id) else "dry_room" if humidity < float(self.room_comfort(entity_id)["vent_rh"])
                           else "yes" if inside - outside >= VENT_GAIN else "outside_wetter")
        return info

    def vent_hint(self, entity_id: str, humidity: float | None, room: float | None) -> bool:
        """Airing out would dry the room: it is humid inside and the air outside holds clearly less water than the air inside."""
        out_t, out_h = self.outdoor_now(), self.outdoor_humidity()
        if humidity is None or room is None or out_t is None or out_h is None or humidity < float(self.room_comfort(entity_id)["vent_rh"]) or self.window_open(entity_id):
            return False
        return self.absolute_humidity(room, humidity) - self.absolute_humidity(out_t, out_h) >= VENT_GAIN

    @staticmethod
    def _clamp(value: float, state) -> float:
        low, high = state.attributes.get(ATTR_MIN_TEMP), state.attributes.get(ATTR_MAX_TEMP)
        if low is not None:
            value = max(float(low), value)
        if high is not None:
            value = min(float(high), value)
        return value

    def _push_active(self, entity_id: str) -> bool:
        """The external temperature is handed to the thermostat itself (and it did arrive lately): then the setpoint is not shifted."""
        if not self.device_cfg(entity_id).get(DEV_EXT_PUSH):
            return False
        pushed = self._pushed.get(entity_id)
        return pushed is not None and monotonic_time.monotonic() - pushed[0] < _PUSH_VALID

    def _offset_ext(self, entity_id: str) -> float | None:
        """The external temperature the setpoint is shifted by: none if the thermostat gets it directly."""
        return None if self._push_active(entity_id) else self.ext_temp(entity_id)

    async def _async_push_external(self) -> None:
        """Give each thermostat that can take it the temperature of its external sensor (a number entity, or a service such as a
        rest_command that is called with ``temperature``): about every 5 minutes, sooner is not needed and costs battery."""
        for entity_id in self.entities:
            target = self.device_cfg(entity_id).get(DEV_EXT_PUSH)
            ext = self.ext_temp(entity_id) if target else None
            if ext is None:
                continue
            value = round(ext, 1)
            last = self._pushed.get(entity_id)
            now = monotonic_time.monotonic()
            if last is not None and (now - last[0] < _PUSH_MIN or (abs(last[1] - value) < 0.1 and now - last[0] < _PUSH_KEEP)):
                continue
            if now - self._push_fail_at.get(entity_id, -_PUSH_MIN) < _PUSH_MIN:
                continue  # it failed lately: not every minute (an offline thermostat would hold the minute step up)
            was_active = self._push_active(entity_id)
            domain, _, name = str(target).partition(".")
            try:
                if domain == "number":
                    await self.hass.services.async_call("number", "set_value", {"entity_id": target, "value": value}, blocking=True)
                elif target == EXT_PUSH_SHELLY:
                    await self._async_push_shelly(entity_id, value)
                else:
                    await self.hass.services.async_call(domain, name, {"temperature": value}, blocking=True)
            except Exception as err:  # noqa: BLE001
                if self._pushed.pop(entity_id, None) is not None or entity_id not in self._push_failed:
                    _LOGGER.warning("The external temperature could not be sent to %s via %s: %s (the setpoint is shifted instead)", entity_id, target, err)
                self._push_failed.add(entity_id)
                self._push_fail_at[entity_id] = now
                continue
            self._push_failed.discard(entity_id)
            self._push_fail_at.pop(entity_id, None)
            self._pushed[entity_id] = (now, value)
            if not was_active:
                await self._async_apply(entity_id)  # from now on the setpoint is the real target, not shifted by the external sensor

    def _shelly_target(self, entity_id: str):
        """Address (and login, if there is one) of a Shelly Gen1 thermostat, taken from the Shelly integration."""
        from aiohttp import BasicAuth

        entity = er.async_get(self.hass).async_get(entity_id)
        entry = self.hass.config_entries.async_get_entry(entity.config_entry_id) if entity and entity.config_entry_id else None
        if entry is None or entry.domain != "shelly":
            raise HomeAssistantError(f"{entity_id} is not a device of the Shelly integration")
        if entry.data.get("gen", 1) != 1:
            raise HomeAssistantError(f"{entity_id}: only Shelly Gen1 devices take the external temperature this way")
        host = entry.data.get("host")
        if not host:
            raise HomeAssistantError(f"{entity_id}: the Shelly integration has no address for it")
        user, password = entry.data.get("username"), entry.data.get("password")
        return host, BasicAuth(user, password) if user and password else None

    async def _async_push_shelly(self, entity_id: str, value: float) -> None:
        """Shelly Gen1 thermostat: the temperature goes to its own address (``/ext_t?temp=``), no rest_command needed."""
        from aiohttp import ClientTimeout

        host, auth = self._shelly_target(entity_id)
        session = async_get_clientsession(self.hass)
        async with session.get(f"http://{host}/ext_t", params={"temp": value}, auth=auth, timeout=ClientTimeout(total=10)) as response:
            response.raise_for_status()

    def _setpoint(self, entity_id: str, target: float, state) -> float:
        """Setpoint sent to the TRV, shifted so it regulates on the external sensor."""
        value = target
        ext = self._offset_ext(entity_id)
        cur = state.attributes.get("current_temperature")
        if ext is not None and isinstance(cur, (int, float)):
            value = target + (float(cur) - ext)
        step = float(state.attributes.get("target_temp_step") or 0.5)
        return round(self._clamp(round(value / step) * step, state), 2)

    def humidity_boost(self) -> bool:
        """Option "humidity boost" (default off): a radiator in a damp room is set 1 K higher."""
        return bool(self.options.get(CONF_HUM_BOOST, False))

    async def _async_update_humidity_boost(self) -> None:
        """Once a minute: switch the boost on at mould-risk humidity, off again below the clear level (hysteresis).
        A sensor that is silent for a short while keeps the state (a longer outage ends it)."""
        changed: list[str] = []
        if not self.humidity_boost() or self.summer or self.vacation or self.away:
            changed = list(self._hum_boost)
            self._hum_boost.clear()
        else:
            now = monotonic_time.monotonic()
            for entity_id in self.entities:
                dev = self._data["devices"].get(entity_id, {})
                humidity = self.humidity(entity_id)
                on = entity_id in self._hum_boost
                if humidity is None:
                    since = self._hum_lost.setdefault(entity_id, now)
                    silent = on and now - since < _HUM_OUTAGE
                else:
                    self._hum_lost.pop(entity_id, None)
                    silent = False
                eligible = (
                    (humidity is not None or silent) and self.device_type(entity_id) != "ac" and self._is_heater(entity_id)
                    and dev.get("mode") != HVACMode.OFF and not dev.get("paused") and dev.get("target") is not None
                )
                if eligible and not on and humidity is not None and humidity >= self.hum_limit(entity_id):
                    self._hum_boost.add(entity_id)
                    changed.append(entity_id)
                    self._event(entity_id, "hum_boost_on", humidity=round(humidity), delta=HUM_BOOST_K)
                elif on and (not eligible or (humidity is not None and humidity < self.hum_limit(entity_id) - (HUM_MOULD - HUM_MOULD_CLEAR))):
                    self._hum_boost.discard(entity_id)
                    changed.append(entity_id)
                    self._event(entity_id, "hum_boost_off")
        if sorted(self._hum_boost) != self._data.get("hum_boost"):
            self._data["hum_boost"] = sorted(self._hum_boost)
            self._save()
        for entity_id in changed:
            await self._async_apply(entity_id)

    def _window_open_since(self, entity_id: str) -> float | None:
        """Since when the window contacts of a device report open: the oldest change among the open ones."""
        times = [state.last_changed.timestamp() for s in self.window_sensors(entity_id)
                 if (state := self.hass.states.get(s)) is not None and contact_open(state, self.tilt_threshold()) is True]
        return min(times) if times else None

    def _track_window(self, entity_id: str, started: float | None = None) -> None:
        """Keep the openings of a device's windows ([start, end, room temperature at the start, at the end]) for the room evaluation.
        `started` is the time an already open window was opened (at the start-up, when no change is seen)."""
        is_open = self.window_open(entity_id)
        now = dt_util.utcnow().timestamp()
        since = self._win_since.get(entity_id)
        if is_open and since is None:
            self._win_since[entity_id] = (min(started, now) if started else now, self._current_temperature(entity_id))
        elif is_open is False and since is not None:
            self._win_since.pop(entity_id)
            rows = self._data.setdefault("win_log", {}).setdefault(entity_id, [])
            rows.append([int(since[0]), int(now), since[1], self._current_temperature(entity_id)])
            del rows[:-_WIN_LOG_LIMIT]
            self._save()

    def keep_heating(self) -> bool:
        """Option "keep heating" (default on): outside summer mode a heating thermostat is not left switched off."""
        return bool(self.options.get(CONF_KEEP_HEATING, True))

    def _is_heater(self, entity_id: str, unknown: bool = False) -> bool:
        """A pure heater: it offers heat and cannot cool (an air conditioner is not touched by away mode).
        `unknown` is the answer for a device that is unreachable right now (its modes cannot be seen)."""
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return unknown
        modes = state.attributes.get("hvac_modes") or []
        return HVACMode.HEAT in modes and HVACMode.COOL not in modes and HVACMode.HEAT_COOL not in modes

    def device_type(self, entity_id: str) -> str:
        """"radiator" or "ac": what the device was set to, else recognised from its modes (a device that can cool is an air
        conditioner; a heat pump that only offers heating is set by hand). An unreachable device counts as a radiator."""
        chosen = self.device_cfg(entity_id).get(DEV_TYPE)
        if chosen in DEVICE_TYPES:
            return chosen
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return "radiator"
        modes = state.attributes.get("hvac_modes") or []
        return "ac" if (HVACMode.COOL in modes or HVACMode.HEAT_COOL in modes) else "radiator"

    def cooling_only(self, entity_id: str) -> bool:
        """An air conditioner that is only used for cooling: Climate Assistant leaves it alone (in summer mode only with a plan for it it cools by plan)."""
        return bool(self.device_cfg(entity_id).get(DEV_COOLING_ONLY)) and self.device_type(entity_id) == "ac"

    def _ac_variants(self, entity_id: str) -> list[dict[str, Any]]:
        """The variants of the air conditioner plans this device is in: season, mode, target, off outside, time windows.
        A plan without variants (older) is one variant for both seasons."""
        if self.device_type(entity_id) != "ac":
            return []
        out = []
        for sc in self.options.get(CONF_SCHEDULES, []):
            if sc.get("kind") != "ac" or not sc.get("enabled", True) or entity_id not in sc.get("entities", []):
                continue
            raw = sc.get("variants")
            if raw is None:
                raw = [{"season": "", PLAN_AC_MODE: sc.get(PLAN_AC_MODE), PLAN_AC_TARGET: sc.get(PLAN_AC_TARGET), PLAN_AC_OFF: sc.get(PLAN_AC_OFF, True), "entries": sc.get("entries", [])}]
            for n, v in enumerate(raw):
                out.append({"id": f"{sc.get('id')}:{n}", "season": v.get("season") or "", "mode": v.get(PLAN_AC_MODE) or HVACMode.COOL,
                            "target": v.get(PLAN_AC_TARGET), "off": v.get(PLAN_AC_OFF, True), "entries": v.get("entries", []),
                            "sensors": list(v.get(PLAN_AC_SENSORS) or []), "sensor_mode": v.get(PLAN_AC_SENSOR_MODE) or "avg",
                            "fan": v.get(PLAN_AC_FAN) or "", "swing": v.get(PLAN_AC_SWING) or "", "swing_h": v.get(PLAN_AC_SWING_H) or "",
                            "low": v.get(PLAN_AC_LOW), "high": v.get(PLAN_AC_HIGH), "out_min": v.get(PLAN_AC_OUT_MIN), "out_max": v.get(PLAN_AC_OUT_MAX),
                            "pv": v.get(PLAN_AC_PV) or "", "pv_min": v.get(PLAN_AC_PV_MIN), "pv_delta": v.get(PLAN_AC_PV_DELTA), "hum": v.get(PLAN_AC_HUM) or "", "hum_target": v.get(PLAN_AC_HUM_TARGET),
                            "preset": v.get(PLAN_AC_PRESET) or ""})
        return out

    def _season(self) -> str:
        return "summer" if self.summer else "winter"

    def _ac_season_variants(self, entity_id: str) -> list[dict[str, Any]]:
        """The variants that count in the current season (summer mode on = summer)."""
        season = self._season()
        return [v for v in self._ac_variants(entity_id) if v["season"] in ("", season)]

    def _summer_off(self, entity_id: str) -> bool:
        """Summer mode switches the device off, unless it is an air conditioner with a plan for the season (it cools by plan)."""
        return self.summer and not self._ac_season_variants(entity_id)

    def _number_of(self, entity: str | None) -> float | None:
        state = self.hass.states.get(entity) if entity else None
        if state is None or state.state in _UNKNOWN:
            return None
        try:
            return float(state.state)
        except ValueError:
            return None

    def _variant_ok(self, v: dict[str, Any]) -> bool:
        """The condition of a variant: outdoor temperature inside its limits. A value that is not there (no outdoor sensor, sensor
        unavailable) does not block the variant."""
        out = self.outdoor_now()
        if out is not None:
            if v["out_min"] not in (None, "") and out < float(v["out_min"]):
                return False
            if v["out_max"] not in (None, "") and out > float(v["out_max"]):
                return False
        return True

    def _pv_boost(self, v: dict[str, Any]) -> float:
        """Degrees an air conditioner goes further while there is solar power (cooler when cooling, warmer when heating). Only a
        preference: with no surplus, or when the wallbox takes it, the normal target holds - it must be cool anyway."""
        if not v["pv"] or v["pv_min"] in (None, "") or v["pv_delta"] in (None, ""):
            return 0.0
        power = self._number_of(v["pv"])
        if power is None:
            return 0.0
        dev = self._dev(v.get("entity") or "") if v.get("entity") else {}
        on = bool(dev.get("ac_pv_on"))
        limit = float(v["pv_min"]) * (0.8 if on else 1.0)  # it switches on at the limit and off 20 % below: no flipping around it
        now_on = power >= limit
        if v.get("entity"):
            dev["ac_pv_on"] = now_on
        return float(v["pv_delta"]) if now_on else 0.0

    def _dry_enough(self, entity_id: str, v: dict[str, Any]) -> bool:
        """Dry mode with a humidity sensor: off once the room is as dry as wanted, on again 3 points above that."""
        if v["mode"] != HVACMode.DRY or not v["hum"] or v["hum_target"] in (None, ""):
            return False
        humidity = self._number_of(v["hum"])
        if humidity is None:
            return False
        dev = self._dev(entity_id)
        limit = float(v["hum_target"]) + (3.0 if dev.get("ac_dryoff") else 0.0)
        dev["ac_dryoff"] = humidity <= limit
        return bool(dev["ac_dryoff"])

    # ------------------------------------------------- air conditioner and radiators in the same rooms
    def _ac_hold_temp(self, entity_id: str) -> float | None:
        """The setback temperature a radiator thermostat is held at because an air conditioner runs in its rooms (None = no)."""
        for ac in self.entities:
            if ac == entity_id or entity_id not in (self.device_cfg(ac).get(DEV_LINKED_TRVS) or []) or self.device_type(ac) != "ac":
                continue
            when = self.device_cfg(ac).get(DEV_TRV_HOLD) or "both"
            state = self.hass.states.get(ac)
            if when == "never" or state is None or state.state in _UNKNOWN or state.state == HVACMode.OFF:
                continue
            action = state.attributes.get("hvac_action")
            cooling = state.state in (HVACMode.COOL, HVACMode.DRY) or action == "cooling"
            heating = state.state == HVACMode.HEAT or action == "heating"
            if (cooling and when in ("cool", "both")) or (heating and when in ("heat", "both")):
                return self.plan_temp(entity_id, PLAN_SETBACK)
        return None

    def _ac_run_wait(self, entity_id: str, current: str, wanted: str) -> float:
        """Seconds the compressor protection still holds a change back: a run is not cut short, a pause not cut short."""
        if self.device_type(entity_id) != "ac" or current == wanted:
            return 0.0
        since = self._mode_since.get(entity_id)
        if since is None or since[0] != current:
            return 0.0  # unknown how long it has been so: no wait
        cfg = self.device_cfg(entity_id)
        key, default = (DEV_MIN_OFF, DEFAULT_MIN_RUN) if current == HVACMode.OFF else (DEV_MIN_ON, DEFAULT_MIN_RUN)
        minutes = cfg.get(key)
        minutes = default if minutes in (None, "") else float(minutes)
        return max(0.0, minutes * 60 - (monotonic_time.monotonic() - since[1]))

    def _ac_later(self, entity_id: str, seconds: float) -> None:
        """Apply the wish again when the compressor protection is over."""
        if entity_id in self._ac_timers:
            return

        async def _again(_now: datetime) -> None:
            self._ac_timers.pop(entity_id, None)
            if not self._started or entity_id not in self.entities:
                return
            await self._async_apply(entity_id)
            self._notify()

        self._ac_timers[entity_id] = _call_later_slow(self.hass, seconds + 1, _again)

    def _track_ac_runtime(self, now: datetime) -> None:
        """Count the minutes an air conditioner works (today and since the filter was cleaned)."""
        runs = self._data.setdefault("ac_run", {})
        day = dt_util.as_local(now).date().isoformat()
        counted = False
        for entity_id in self.entities:
            if self.device_type(entity_id) != "ac":
                continue
            state = self.hass.states.get(entity_id)
            if state is None or state.state in _UNKNOWN or state.state == HVACMode.OFF:
                continue
            action = state.attributes.get("hvac_action")
            if action in ("idle", "off") or (action is None and state.state not in (HVACMode.COOL, HVACMode.HEAT, HVACMode.HEAT_COOL, HVACMode.DRY, HVACMode.AUTO, HVACMode.FAN_ONLY)):
                continue
            counted = True
            row = runs.setdefault(entity_id, {"filter": 0, "days": {}})
            row["filter"] = row.get("filter", 0) + 1
            row["days"][day] = row["days"].get(day, 0) + 1
            for old in sorted(row["days"])[:-14]:
                row["days"].pop(old, None)
        if counted:
            self._save(slow=True)

    def run_minutes_today(self, entity_id: str) -> int:
        row = (self._data.get("ac_run") or {}).get(entity_id) or {}
        return int((row.get("days") or {}).get(dt_util.as_local(dt_util.utcnow()).date().isoformat(), 0))

    def filter_minutes(self, entity_id: str) -> int:
        return int(((self._data.get("ac_run") or {}).get(entity_id) or {}).get("filter", 0))

    def reset_filter(self, entity_id: str) -> None:
        row = (self._data.setdefault("ac_run", {})).setdefault(entity_id, {"filter": 0, "days": {}})
        row["filter"] = 0
        self._save()
        self._notify()

    def _clear_ac_state(self, entity_id: str) -> None:
        """What a variant left on a device (room sensors, the two setpoints, extras waiting to be sent) goes when no variant runs."""
        dev = self._dev(entity_id)
        for key in ("ac_sensors", "ac_sensor_mode", "target_low", "target_high", "ac_extras", "ac_extras_done", "ac_dryoff", "ac_pv_on"):
            dev.pop(key, None)

    async def _async_run_ac(self, entity_id: str, now: datetime) -> None:
        """An air conditioner with plans: the variant of the season that is inside one of its time windows sets mode and target;
        outside all of them it is switched off (if the variant says so) or left as it is."""
        variants = self._ac_season_variants(entity_id)
        if not variants:
            self._clear_ac_state(entity_id)
            return  # no plan for this season: summer mode switches it off (as any device), winter leaves it alone
        preheat = int(self.device_cfg(entity_id).get(DEV_PREHEAT, 0) or 0)
        active = next((v for v in variants if any(self._entry_active(e, now, preheat) for e in v["entries"]) and self._variant_ok(v)), None)
        dry_off = bool(active and self._dry_enough(entity_id, active))  # the room is dry enough: the dry mode pauses
        boost = self._pv_boost({**active, "entity": entity_id}) if active else 0.0
        key = f"ac:{self._season()}:{active['id']}{':dry' if dry_off else ''}{':pv' if boost else ''}" if active else f"ac:{self._season()}:outside"
        applied = self._data["applied"]
        if applied.get(entity_id) == key:
            return
        applied[entity_id] = key
        dev = self._dev(entity_id)
        if active:
            dev["mode"] = HVACMode.OFF if dry_off else active["mode"]
            sign = -1.0 if active["mode"] in (HVACMode.COOL, HVACMode.DRY) else 1.0 if active["mode"] == HVACMode.HEAT else 0.0
            if active["target"] not in (None, ""):
                dev["target"] = float(active["target"]) + sign * boost
            else:
                dev.pop("target", None)  # no target in this variant: the device keeps its own setpoint (not the one of the variant before)
            for field, key_name, edge in (("low", "target_low", 1.0), ("high", "target_high", -1.0)):  # heat/cool: the low one rises, the high one falls
                if active[field] not in (None, ""):
                    dev[key_name] = float(active[field]) + (edge * boost if active["mode"] in (HVACMode.HEAT_COOL, HVACMode.AUTO) else 0.0)
                else:
                    dev.pop(key_name, None)
            dev["ac_sensors"], dev["ac_sensor_mode"] = active["sensors"], active["sensor_mode"]  # the rooms it regulates by while this variant runs
            if dev.get("ac_extras", {}).get("id") != active["id"]:
                dev["ac_extras"] = {"id": active["id"], **{k: active[k] for k in ("fan", "swing", "swing_h", "preset")}}  # sent once the device is on
                dev.pop("ac_extras_done", None)
            if not (active["mode"] == HVACMode.DRY and active["hum"]):
                dev.pop("ac_dryoff", None)
            self._event(entity_id, "plan_active", value=dev.get("target"))
        else:
            self._clear_ac_state(entity_id)
            self._event(entity_id, "plan_inactive", value=None)
            if any(v["off"] for v in variants):
                dev["mode"] = HVACMode.OFF
        self._save()
        await self._async_apply(entity_id)

    async def _async_apply_ac_extras(self, entity_id: str) -> None:
        """Fan speed, swing and preset of the running variant, sent once as soon as the device is on (also after a compressor pause
        or a window pause); a change by hand stays until the next variant starts."""
        dev = self._dev(entity_id)
        variant = dev.get("ac_extras")
        if not variant or dev.get("ac_extras_done") == variant.get("id") or dev.get("paused"):
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN or state.state == HVACMode.OFF:
            return
        dev["ac_extras_done"] = variant["id"]
        self._save()
        for key, modes, current, service, field in (
            ("fan", "fan_modes", "fan_mode", "set_fan_mode", "fan_mode"),
            ("swing", "swing_modes", "swing_mode", "set_swing_mode", "swing_mode"),
            ("swing_h", "swing_horizontal_modes", "swing_horizontal_mode", "set_swing_horizontal_mode", "swing_horizontal_mode"),
            ("preset", "preset_modes", "preset_mode", "set_preset_mode", "preset_mode"),
        ):
            want = variant.get(key)
            if not want or want not in (state.attributes.get(modes) or []) or state.attributes.get(current) == want:
                continue
            if not self.hass.services.has_service(CLIMATE_DOMAIN, service):
                continue  # an older Home Assistant without this service
            await self._call(entity_id, service, {field: want})

    def _cooling_only_idle(self, entity_id: str) -> bool:
        """A cooling-only air conditioner that Climate Assistant leaves to itself: winter and summer without a
        plan for it. With a summer variant it cools by plan in summer."""
        return self.cooling_only(entity_id) and not (self.summer and self._ac_season_variants(entity_id))

    def _ac_plan(self, entity_id: str, plans: list[dict[str, Any]]) -> dict[str, Any] | None:
        """The first plan among ``plans`` that says what an air conditioner does in it (None: it behaves like a radiator)."""
        if self.device_type(entity_id) != "ac":
            return None
        return next((sc for sc in plans if sc.get(PLAN_AC_MODE) or sc.get("kind") == "ac"), None)

    def _must_stay_on(self, entity_id: str) -> bool:
        """True for a pure heater (it offers heat and no cooling) while summer mode is off and the option is on.
        An air conditioner (it can cool) may be switched off any time."""
        if self.summer or not self.keep_heating():
            return False
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return False
        modes = state.attributes.get("hvac_modes") or []
        return HVACMode.HEAT in modes and HVACMode.COOL not in modes and HVACMode.HEAT_COOL not in modes

    async def _async_apply(self, entity_id: str) -> None:
        await self._async_apply_core(entity_id)
        await self._async_apply_ac_extras(entity_id)  # fan, swing and preset of a running air conditioner variant, once

    async def _async_apply_core(self, entity_id: str) -> None:
        dev = self._dev(entity_id)
        if self._cooling_only_idle(entity_id):
            return  # not ours (winter and summer alike): its owner decides
        if self._summer_off(entity_id):
            await self._async_switch_off(entity_id)
            return
        if dev.get("mode") == HVACMode.OFF and self._must_stay_on(entity_id):
            # whoever set it (service, panel, the device itself, a stored wish): it only goes off with summer mode
            dev["mode"] = HVACMode.HEAT
            self._event(entity_id, "heat_kept")
            self._save()
        if dev.get("paused"):
            await self._async_pause(entity_id)
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return
        mode = dev.get("mode")
        modes = state.attributes.get("hvac_modes") or []
        if mode and mode != state.state and mode in modes:
            wait = self._ac_run_wait(entity_id, state.state, mode)
            if wait > 0:  # compressor protection: the change comes when the run (or the pause) is long enough
                self._event(entity_id, "ac_wait", minutes=round(wait / 60, 1))
                self._ac_later(entity_id, wait)
                return
            await self._call(entity_id, SERVICE_SET_HVAC_MODE, {ATTR_HVAC_MODE: mode})
        if mode == HVACMode.OFF:
            return
        target = dev.get("target")
        hold = self._ac_hold_temp(entity_id)
        if hold is not None:  # an air conditioner runs in the same rooms: this radiator waits at its setback temperature
            target = hold if target is None else min(float(target), hold)
        if entity_id in self._hum_boost and target is not None and self.device_type(entity_id) != "ac":
            target = float(target) + HUM_BOOST_K  # humidity boost (opt-in): a little warmer against mould
        has_range = dev.get("target_low") is not None and dev.get("target_high") is not None
        if target is None and not has_range:
            return
        cfg = self.device_cfg(entity_id)
        if self.device_type(entity_id) == "ac":  # the limits of this air conditioner
            low_limit, high_limit = cfg.get(DEV_AC_MIN), cfg.get(DEV_AC_MAX)
            if target is not None and low_limit not in (None, ""):
                target = max(float(target), float(low_limit))
            if target is not None and high_limit not in (None, ""):
                target = min(float(target), float(high_limit))
            low, high = dev.get("target_low"), dev.get("target_high")
            attrs = state.attributes
            if mode in (HVACMode.HEAT_COOL, HVACMode.AUTO) and low is not None and high is not None and "target_temp_low" in attrs and "target_temp_high" in attrs:
                ext, cur = self._offset_ext(entity_id), attrs.get("current_temperature")
                shift = float(cur) - ext if ext is not None and isinstance(cur, (int, float)) else 0.0  # the same shift by the external sensor for both
                step = float(attrs.get("target_temp_step") or 0.5)
                low_limit, high_limit = cfg.get(DEV_AC_MIN), cfg.get(DEV_AC_MAX)

                def bound(value: float) -> float:
                    value = float(value) + shift
                    if low_limit not in (None, ""):
                        value = max(value, float(low_limit))
                    if high_limit not in (None, ""):
                        value = min(value, float(high_limit))
                    return round(self._clamp(round(value / step) * step, state), 2)

                lo, hi = bound(low), bound(high)
                if lo >= hi:  # the device would refuse it: keep the two apart by one step
                    hi = round(self._clamp(lo + step, state), 2)
                if attrs.get("target_temp_low") != lo or attrs.get("target_temp_high") != hi:
                    await self._call(entity_id, SERVICE_SET_TEMPERATURE, {"target_temp_low": lo, "target_temp_high": hi})
                return
        if target is None:
            return
        setpoint = self._setpoint(entity_id, float(target), state)
        current = state.attributes.get(ATTR_TEMPERATURE)
        self._last_sent[entity_id] = self._sent_at[entity_id] = (monotonic_time.monotonic(), setpoint)
        if current is None or abs(float(current) - setpoint) > 1e-6:
            await self._call(entity_id, SERVICE_SET_TEMPERATURE, {ATTR_TEMPERATURE: setpoint}, wish=float(target))

    async def _call(self, entity_id: str, service: str, data: dict[str, Any], wish: float | None = None) -> None:
        self._ignore_until[entity_id] = monotonic_time.monotonic() + _IGNORE_SECONDS
        quiet = self._quiet(entity_id)
        if not quiet:
            value = data.get(ATTR_TEMPERATURE, data.get(ATTR_HVAC_MODE))
            if wish is not None and value is not None and abs(float(value) - float(wish)) > 1e-6:
                self._event(entity_id, "send_shift", service=service, value=value, wish=wish)  # setpoint shifted by the external sensor
            else:
                self._event(entity_id, "send", service=service, value=value)
        try:
            await self.hass.services.async_call(
                CLIMATE_DOMAIN, service, {ATTR_ENTITY_ID: entity_id, **data}, blocking=True
            )
        except Exception as err:  # noqa: BLE001 - a broken device must not stop the others
            _LOGGER.debug("Calling %s on %s failed", service, entity_id, exc_info=True)
            self._failures[entity_id] = self._failures.get(entity_id, 0) + 1
            if not quiet:
                self._event(entity_id, "error", service=service, error=str(err) or type(err).__name__)
            self._schedule_retry(entity_id)

    def _quiet(self, entity_id: str) -> bool:
        """During the slow retries only every twelfth attempt (once an hour) is written to the log, or it would fill up."""
        attempts = self._retry_count.get(entity_id, 0) - len(_RETRY_DELAYS)
        return attempts > 0 and attempts % 12 != 0

    def _schedule_retry(self, entity_id: str) -> None:
        """A command failed (e.g. a thermostat that was out of radio reach): look again after a while and send what is missing."""
        if entity_id in self._retry_timers:
            return
        attempt = self._retry_count.get(entity_id, 0)
        self._retry_count[entity_id] = attempt + 1
        if attempt < len(_RETRY_DELAYS):
            delay = _RETRY_DELAYS[attempt]
            self._event(entity_id, "retry", delay=delay, attempt=attempt + 1)
        else:  # it stays unreachable: go on every 5 minutes until it answers, writing to the log only now and then
            delay = _SLOW_RETRY
            slow = attempt - len(_RETRY_DELAYS)
            if slow % 12 == 0:
                self._event(entity_id, "retry_slow", hours=slow // 12)

        async def _retry(_now: datetime) -> None:
            self._retry_timers.pop(entity_id, None)
            before = self._failures.get(entity_id, 0)
            await self._async_apply(entity_id)  # sends only what the device does not have yet
            if self._failures.get(entity_id, 0) == before:
                self._retry_count.pop(entity_id, None)  # it worked
            self._notify()

        self._retry_timers[entity_id] = async_call_later(self.hass, delay, _retry)

    # --------------------------------------------------------------- events
    async def _async_state_event(self, event: Event) -> None:
        changed = event.data["entity_id"]
        new = event.data.get("new_state")
        old = event.data.get("old_state")
        if changed in self.heating.watched():  # pulses count even before Home Assistant has fully started
            try:
                self.heating.on_state(changed, new, old)
            except Exception:  # noqa: BLE001
                _LOGGER.exception("The heating analysis failed on a pulse")
            if self._started:
                self._notify()  # the heating sensors follow every pulse
        if not self._started:
            return
        if changed == self.summer_entity():
            await self._async_sync_summer()
            self._notify()
        if changed == self.vacation_entity():
            await self._async_sync_vacation()
            await self._async_sync_away()  # vacation ended while nobody is home: away mode starts
            self._notify()
        if changed in self.presence_entities() and (new is None or old is None or new.state != old.state):  # a GPS attribute update must not restart the away delay
            await self._async_check_presence()
            self._notify()
        if changed in self.covers.watched():
            await self.covers.async_contacts_changed()
            self._notify()
        if changed in self.awnings.watched():
            await self.awnings.async_evaluate()  # a gust or the first drops do not wait for the next minute
            self._notify()
        if changed in self.covers.ids():
            self.covers.log_position(changed)
            await self.covers.async_guard(changed)
        if changed in self._window_entities() or changed in self.covers.ids():
            self._notify()  # the counters of open/tilted windows and of open/closed shutters
        for entity_id in self.entities:
            cfg = self.device_cfg(entity_id)
            if changed in self.window_sensors(entity_id):
                now_open = contact_open(new, self.tilt_threshold())
                if now_open is not None and now_open != contact_open(old, self.tilt_threshold()):
                    self._event(entity_id, "window_open" if now_open else "window_closed", sensor=changed)
                self._track_window(entity_id)
                await self._async_reconcile(entity_id, immediate=False)
                self._notify()
            elif changed in self._ext_sensor_ids(entity_id):
                await self._async_update_offset(entity_id)
                self._notify()
            elif changed == cfg.get(DEV_VALVE_SENSOR):
                self._log_valve(entity_id)
                self._notify()
            elif changed in (self.battery_entity(entity_id), self.battery_low_entity(entity_id)):
                self._log_battery(entity_id)
                self._notify()
            elif changed == self.valve_entity(entity_id):
                self._log_valve(entity_id)
                self._notify()
            elif changed == entity_id and new is not None:
                await self._async_device_event(entity_id, old, new)
                self._notify()

    async def _async_device_event(self, entity_id: str, old, new) -> None:
        dev = self._dev(entity_id)
        if old is not None and new.state != old.state and self.device_type(entity_id) == "ac":
            self._mode_since[entity_id] = (new.state, monotonic_time.monotonic())  # for the compressor protection
        if old is not None and self.device_cfg(entity_id).get(DEV_LINKED_TRVS) and (new.state != old.state or new.attributes.get("hvac_action") != old.attributes.get("hvac_action")):
            for trv in self.device_cfg(entity_id)[DEV_LINKED_TRVS]:  # the radiators in the same rooms follow what the air conditioner does
                if trv in self.entities and trv != entity_id:
                    await self._async_apply(trv)
        if not self.device_cfg(entity_id).get(DEV_VALVE_SENSOR):
            self._log_valve(entity_id)
        was_gone = old is None or old.state in _UNKNOWN
        if new.state in _UNKNOWN:
            if not was_gone:
                self._event(entity_id, "device_unavailable")
            return
        if was_gone:
            # device came back (e.g. after a restart): reconcile with window state
            self._event(entity_id, "device_back")
            self._init_desired(entity_id)
            await self._async_reconcile(entity_id, immediate=True)
            return
        if monotonic_time.monotonic() < self._ignore_until.get(entity_id, 0):
            _LOGGER.debug("[%s] state change right after our own command, ignored", entity_id)
            return
        if self._cooling_only_idle(entity_id):
            return  # its owner decides
        if self._summer_off(entity_id):
            await self._async_switch_off(entity_id)  # summer mode keeps the thermostats off, whoever switched one on
            return
        if dev.get("paused"):
            return
        # A change we did not cause is adopted as the new desired state, but only if the device itself changed its mode or
        # setpoint: an update that leaves them as they were (a new temperature reading...) says nothing about what the
        # user wants, and a device that did not take our last command still shows its old values.
        if entity_id in self._retry_timers:
            return  # our last command did not arrive yet: what the device shows is stale, not a wish
        modes = new.attributes.get("hvac_modes") or []
        if new.state != old.state and new.state != dev.get("mode") and new.state in modes:
            dev["mode"] = new.state
            self._event(entity_id, "adopted", what=f"mode {new.state}")
            self._save()
            if new.state == HVACMode.OFF and self._must_stay_on(entity_id):
                await self._async_apply(entity_id)  # switched off outside summer mode: back to heat
                return
        target = new.attributes.get(ATTR_TEMPERATURE)
        setpoint_changed = target != old.attributes.get(ATTR_TEMPERATURE)
        step = float(new.attributes.get("target_temp_step") or 0.5)
        last = self._last_sent.get(entity_id)
        own = self._sent_at.get(entity_id)
        if (
            isinstance(target, (int, float))
            and new.state != HVACMode.OFF
            and setpoint_changed
            and (last is None or abs(float(target) - last[1]) >= step - 1e-6)
            # a device that keeps only whole degrees reports our 18.5 back as 18 a few seconds later: that is its rounding, not a wish
            and not (own is not None and monotonic_time.monotonic() - own[0] < _ROUNDING_WINDOW and abs(float(target) - own[1]) <= _ROUNDING_MAX + 1e-6)
        ):
            shift = 0.0
            ext = self._offset_ext(entity_id)
            cur = new.attributes.get("current_temperature")
            if ext is not None and isinstance(cur, (int, float)):
                shift = float(cur) - ext
            dev["target"] = float(target) - shift
            self._event(entity_id, "adopted", what=f"target {dev['target']:.1f}")
            self._last_sent[entity_id] = (monotonic_time.monotonic(), float(target))
            self._save()
        elif old.attributes.get("current_temperature") != new.attributes.get("current_temperature"):
            await self._async_update_offset(entity_id)

    async def _async_update_offset(self, entity_id: str) -> None:
        """Re-shift the TRV setpoint when the external sensor / TRV reading moved."""
        dev = self._dev(entity_id)
        if self._summer_off(entity_id) or dev.get("paused") or dev.get("mode") == HVACMode.OFF or dev.get("target") is None:
            return
        if self._offset_ext(entity_id) is None:
            return
        state = self.hass.states.get(entity_id)
        if state is None or state.state in _UNKNOWN:
            return
        boost = HUM_BOOST_K if entity_id in self._hum_boost and self.device_type(entity_id) != "ac" else 0.0
        setpoint = self._setpoint(entity_id, float(dev["target"]) + boost, state)  # the same value _async_apply would send
        step = float(state.attributes.get("target_temp_step") or 0.5)
        last = self._last_sent.get(entity_id)
        if last is not None:
            if monotonic_time.monotonic() - last[0] < _MIN_OFFSET_INTERVAL:
                return
            if abs(setpoint - last[1]) < step - 1e-6:
                return
        self._event(
            entity_id, "offset", ext=self.ext_temp(entity_id),
            trv=state.attributes.get("current_temperature"), value=setpoint,
        )
        await self._async_apply(entity_id)

    # ------------------------------------------------------------- schedules
    async def _async_minute(self, _now: datetime) -> None:
        if not self._started:
            return
        # one failing step must never stop the rest of the minute
        for name, step in (
            ("schedules", lambda: self._async_run_schedules()),
            ("shutters", lambda: self.covers.async_evaluate(_now)),
            ("awnings", lambda: self.awnings.async_evaluate(_now)),
            ("problem monitor", lambda: self.monitor.async_evaluate(_now)),
            ("humidity boost", lambda: self._async_update_humidity_boost()),
            ("boost", lambda: self._async_update_boost()),
            ("electric heating", lambda: self.electric.async_evaluate(_now)),
            ("workday calendar", lambda: self.covers.async_refresh_days()),
            ("heating analysis", lambda: self.heating.async_tick(_now)),
            ("external temperature", lambda: self._async_push_external()),
        ):
            try:
                await step()
            except Exception:  # noqa: BLE001
                _LOGGER.exception("The %s failed", name)
        for name, call in (("learning", lambda: self._learn_tick(dt_util.utcnow())), ("history", lambda: self._sample_history()), ("air conditioner runtime", lambda: self._track_ac_runtime(_now))):
            try:
                call()
            except Exception:  # noqa: BLE001
                _LOGGER.exception("The %s failed", name)
        self._notify()

    # --------------------------------------------------------------- history
    def _current_temperature(self, entity_id: str) -> float | None:
        """Measured temperature of a device: the external sensor if there is one, else the thermostat's own."""
        state = self.hass.states.get(entity_id)
        if state is None:
            return None
        ext = self.ext_temp(entity_id)
        current = ext if ext is not None else state.attributes.get("current_temperature")
        if isinstance(current, (int, float)) and not isinstance(current, bool):
            return float(current)
        return None

    def house_temperature(self) -> tuple[float, int] | None:
        """Average current temperature of all managed devices and how many of them are heating."""
        values = [v for v in (self._current_temperature(e) for e in self.entities) if v is not None]
        heating = sum(
            1 for e in self.entities
            if (state := self.hass.states.get(e)) is not None and state.attributes.get("hvac_action") == "heating"
        )
        return (round(sum(values) / len(values), 2), heating) if values else None

    def areas(self) -> list[str]:
        """Areas that contain at least one managed device."""
        return sorted({area for entity_id, area in self._entity_area.items() if entity_id in self.entities})

    def _average(self, in_group) -> float | None:
        values = [
            v for e, a in self._entity_area.items()
            if e in self.entities and in_group(a) and (v := self._current_temperature(e)) is not None
        ]
        return round(sum(values) / len(values), 2) if values else None

    def area_temperature(self, area_id: str) -> float | None:
        """Average current temperature of the managed devices in an area."""
        return self._average(lambda area: area == area_id)

    def _floor_of(self, area_id: str) -> str | None:
        area = ar.async_get(self.hass).async_get_area(area_id)
        return area.floor_id if area else None

    def floors(self) -> list[str]:
        """Floors that contain at least one area with managed devices."""
        return sorted({floor for area in self.areas() if (floor := self._floor_of(area))})

    def floor_temperature(self, floor_id: str) -> float | None:
        """Average current temperature of the managed devices on a floor."""
        return self._average(lambda area: self._floor_of(area) == floor_id)

    def station_value(self, device_class: str) -> float | None:
        """A reading of the own weather station (a device chosen in the settings): the first sensor of the device with this device class."""
        device_id = self.options.get(CONF_OUTDOOR_STATION)
        if not device_id:
            return None
        found: list[tuple[bool, str, float]] = []
        for entry in er.async_get(self.hass).entities.values():
            if entry.device_id != device_id or entry.domain != "sensor" or entry.disabled:
                continue
            state = self.hass.states.get(entry.entity_id)
            if state is None or (state.attributes.get("device_class") or entry.device_class or entry.original_device_class) != device_class:
                continue
            try:
                value = float(state.state)
            except (TypeError, ValueError):
                continue
            name = f"{entry.entity_id} {entry.original_name or ''} {entry.name or ''} {state.attributes.get('friendly_name') or ''}"
            found.append((bool(_DERIVED_TEMPERATURE.search(name)), entry.entity_id, value))  # feels-like, dew point, wind chill ... are temperatures too, but not the air temperature
        return min(found)[2] if found else None

    def outdoor_now(self) -> float | None:
        """The outdoor temperature: the outdoor sensor of the heating, else the own weather station, else the one of the shutter settings."""
        value = self.heating._number(self.heating.config()["outdoor"]) if self.heating.config()["outdoor"] else None
        if value is None:
            value = self.station_value("temperature")
        return value if value is not None else self.covers.outdoor_temperature()

    def _sample_history(self, force: bool = False) -> None:
        """Remember the house temperature every few minutes ([timestamp, average, heating devices, outdoor temperature])."""
        now = dt_util.utcnow()
        if not force and now.minute % _HISTORY_STEP:
            return
        self._sample_device_history(int(now.timestamp()))
        self._sample_air(int(now.timestamp()))
        self._sample_covers(int(now.timestamp()))
        sample = self.house_temperature()
        if sample is None:
            return
        history = self._data.setdefault("history", [])
        stamp = int(now.timestamp())
        if history and stamp - history[-1][0] < 60:  # already sampled this minute
            return
        outdoor = self.outdoor_now()
        history.append([stamp, sample[0], sample[1], None if outdoor is None else round(outdoor, 1)])
        del history[:-_HISTORY_LIMIT]
        self._save(slow=True)

    # -------------------------------------------------- passive learning of heat-up times
    def _learn_begin(self, entity_id: str, target: float, now: datetime) -> None:
        """A heating plan just started: remember where the room was, to find out how long it takes to reach the target."""
        room = self._current_temperature(entity_id)
        if room is None or target - room < 1.0 or not self._is_heater(entity_id) or self._dev(entity_id).get("paused"):
            return
        self._learning[entity_id] = {"t0": dt_util.utcnow().timestamp(), "start": room, "target": target, "outdoor": self.covers.outdoor_temperature()}

    def _learn_tick(self, now: datetime) -> None:
        """Once a minute: a room that reached the target ends an observation; a disturbed or too long one is dropped."""
        for entity_id, run in list(self._learning.items()):
            dev = self._dev(entity_id)
            elapsed = now.timestamp() - run["t0"]
            room = self._current_temperature(entity_id)
            if (
                dev.get("paused") or self.summer or self.vacation or self.away or room is None
                or dev.get("target") != run["target"] or elapsed > _LEARN_MAX_MINUTES * 60
            ):
                self._learning.pop(entity_id)  # window opened, plan changed, manual change ...: no clean observation
            elif room >= run["target"] - 0.3:
                self._learning.pop(entity_id)
                rows = self._data.setdefault("learn", {}).setdefault(entity_id, [])
                rows.append({"ts": int(run["t0"]), "minutes": max(1, round(elapsed / 60)), "delta": round(run["target"] - run["start"], 1), "outdoor": run["outdoor"]})
                del rows[:-_LEARN_LIMIT]
                self._save()

    def learned_preheat(self, entity_id: str) -> dict[str, Any]:
        """What the observations say: how many there are and the median heat-up time (a suggestion for "preheat", never applied)."""
        rows = self._data.get("learn", {}).get(entity_id, [])[-15:]
        count = len(self._data.get("learn", {}).get(entity_id, []))
        if len(rows) < 3:
            return {"count": count, "suggest": None}
        minutes = sorted(r["minutes"] for r in rows)
        median = minutes[len(minutes) // 2]
        return {"count": count, "suggest": min(_LEARN_MAX_MINUTES, max(5, int(round(median / 5.0)) * 5))}

    def _sample_device_history(self, stamp: int) -> None:
        """Room temperature, wish and valve of every device ([timestamp, room, wish, valve]); the panel draws them in the card."""
        store = self._data.setdefault("device_history", {})
        for entity_id in self.entities:
            rows = store.setdefault(entity_id, [])
            if rows and stamp - rows[-1][0] < 60:
                continue
            state = self.hass.states.get(entity_id)
            rows.append([stamp, self._current_temperature(entity_id), self._data["devices"].get(entity_id, {}).get("target"), self.valve_position(entity_id),
                         1 if state is not None and state.state == "off" else 0])
            del rows[:-_DEVICE_HISTORY_LIMIT]
        for entity_id in [e for e in store if e not in self.entities]:
            store.pop(entity_id)

    def _cloud_cover(self) -> float | None:
        """Cloud cover (%) of the chosen weather entity, None without one."""
        entity_id = self.options.get(CONF_WEATHER)
        state = self.hass.states.get(entity_id) if entity_id else None
        value = state.attributes.get("cloud_coverage") if state is not None else None
        return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else None

    def _sample_covers(self, stamp: int) -> None:
        """Position of every shutter and whether the sun shines on it ([timestamp, position, sun]): the room evaluation compares closed and open."""
        store = self._data.setdefault("cover_history", {})
        ids = self.covers.ids()
        for entity_id in ids:
            position = self.covers.position(entity_id)
            if position is None:
                continue
            rows = store.setdefault(entity_id, [])
            if rows and stamp - rows[-1][0] < 60:
                continue
            rows.append([stamp, round(position), 1 if self.covers.sun_hits(entity_id) else 0, self._cloud_cover()])
            del rows[:-_DEVICE_HISTORY_LIMIT]
        for entity_id in [e for e in store if e not in ids]:
            store.pop(entity_id)

    # ------------------------------------------------------------ room air
    def _air_rooms(self) -> dict[str, list[str]]:
        """Room key (its area, else the device itself) -> the managed devices of the room."""
        rooms: dict[str, list[str]] = {}
        for entity_id in self.entities:
            rooms.setdefault(self._entity_area.get(entity_id) or entity_id, []).append(entity_id)
        return rooms

    def air_areas(self, kind: str) -> list[str]:
        """Areas with a managed device that has a sensor of this kind ("humidity", "co2"): they get a sensor of the room."""
        found = []
        for area in self.areas():
            devices = [e for e in self.entities if self._entity_area.get(e) == area]
            ids = self.humidity_sensor_ids if kind == "humidity" else (lambda e: self.air_sensor_ids(e, "co2"))
            if any(ids(e) for e in devices):
                found.append(area)
        return found

    def room_air(self, area_id: str) -> dict[str, Any]:
        """The air of one room for its sensors: humidity, dew point, CO2, whether airing is advised and whether there is a mould problem."""
        devices = [e for e in self.entities if self._entity_area.get(e) == area_id]
        now = self._air_now(devices)
        dew = None if now["hum"] is None or now["temp"] is None else self.dew_point(now["temp"], now["hum"])
        vent = any(
            self.vent_hint(e, self.humidity(e), self._current_temperature(e))
            or ((c := self.co2(e)) is not None and c >= CO2_BAD and not self.window_open(e))
            for e in devices
        )
        mould = any(p["kind"] == "mould" and p["entity_id"] in devices for p in self.monitor.active())
        return {"humidity": now["hum"], "dew_point": None if dew is None else round(dew, 1), "co2": now["co2"], "vent": vent, "mould": mould,
                "boost": any(e in self._hum_boost for e in devices)}

    def _air_now(self, devices: list[str]) -> dict[str, Any]:
        """The current readings of a room (the first device that has a sensor of each kind answers)."""
        out: dict[str, Any] = {"hum": None, "co2": None, "voc": None, "voc_unit": None, "temp": None}
        temps = [t for e in devices if (t := self._current_temperature(e)) is not None]
        out["temp"] = sum(temps) / len(temps) if temps else None
        for entity_id in devices:
            if out["hum"] is None:
                out["hum"] = self.humidity(entity_id)
            if out["co2"] is None:
                out["co2"] = self.co2(entity_id)
            if out["voc"] is None and (voc := self.air_value(entity_id, "voc")):
                out["voc"], out["voc_unit"] = voc
        return out

    def _sample_air(self, stamp: int) -> None:
        """Temperature, humidity, CO2 and VOC of every room that has such a sensor ([timestamp, temp, humidity, co2, voc])."""
        store = self._data.setdefault("air_history", {})
        rooms = self._air_rooms()
        for key, devices in rooms.items():
            now = self._air_now(devices)
            if now["hum"] is None and now["co2"] is None and now["voc"] is None:
                continue
            rows = store.setdefault(key, [])
            if rows and stamp - rows[-1][0] < 60:
                continue
            rnd = lambda v, n=1: None if v is None else round(v, n)  # noqa: E731
            rows.append([stamp, rnd(now["temp"]), rnd(now["hum"]), rnd(now["co2"], 0), rnd(now["voc"], 0)])
            del rows[:-_AIR_HISTORY_LIMIT]
        for key in [k for k in store if k not in rooms]:
            store.pop(key)

    def _room_name(self, key: str, devices: list[str]) -> str:
        area = ar.async_get(self.hass).async_get_area(key) if key not in self.entities else None
        if area is not None:
            return area.name
        state = self.hass.states.get(devices[0])
        return state.name if state else devices[0]

    def _venting(self, devices: list[str], rows: list[list[Any]]) -> dict[str, Any] | None:
        """What airing achieved: for every window opening of 3 to 60 minutes the humidity at the start and 5 minutes after the end.
        Needs the humidity history and the recorded window openings. None without a single usable opening."""
        hum = [(r[0], r[2]) for r in rows if r[2] is not None]
        if not hum:
            return None
        openings = sorted((w for e in devices for w in self._data.get("win_log", {}).get(e, [])), key=lambda w: w[0])
        drops, minutes, last = [], [], -1e9
        for w in openings:
            start, end = w[0], w[1]
            if start - last <= 120:  # two thermostats of the room log the same opening
                continue
            last = start
            if not 180 <= end - start <= 3600:
                continue
            before = [h for s_, h in hum if start - _HISTORY_STEP * 60 <= s_ <= start + 60]
            after = [h for s_, h in hum if end + 120 <= s_ <= end + 600]
            if before and after:
                drops.append(before[0] - after[-1])
                minutes.append((end - start) / 60)
        if not drops:
            return None
        return {"count": len(drops), "avg_drop": round(sum(drops) / len(drops), 1), "avg_minutes": round(sum(minutes) / len(minutes)),
                "best_drop": round(max(drops), 1)}

    def export_room_data(self) -> dict[str, Any]:
        """The recorded series of the rooms (no activity log): to look at the room evaluation with real data or to find a fault."""
        keep = set(self.entities)
        data = self._data
        return {
            "climate_assistant_room_data": 1,
            "exported": dt_util.utcnow().isoformat(),
            "version": VERSION,
            "rooms": {key: {"name": self._room_name(key, devices), "devices": devices} for key, devices in self._air_rooms().items()},
            "devices": {e: {"type": self.device_type(e), "name": (self.hass.states.get(e).name if self.hass.states.get(e) else e)} for e in self.entities},
            "device_history": {e: rows for e, rows in data.get("device_history", {}).items() if e in keep},
            "win_log": {e: rows for e, rows in data.get("win_log", {}).items() if e in keep},
            "learn": {e: rows for e, rows in data.get("learn", {}).items() if e in keep},
            "air_history": data.get("air_history", {}),
            "history": data.get("history", []),
            "cover_history": {e: rows for e, rows in data.get("cover_history", {}).items() if e in self.covers.ids()},
            "covers": {e: self.covers.area(e) for e in self.covers.ids()},
        }

    def export_log(self) -> dict[str, Any]:
        """The activity log and the state of the shutters (queued moves, day markers): to find out why something did not happen."""
        return {
            "climate_assistant_log": 1,
            "exported": dt_util.utcnow().isoformat(),
            "version": VERSION,
            "log": self.log,
            "covers": {e: dict(st) for e, st in self._data.get("covers", {}).items()},
            "awnings": {e: dict(st) for e, st in self._data.get("awnings", {}).items()},
        }

    def room_eval(self, area_id: str) -> dict[str, Any]:
        """The week's evaluation of one room for its sensors (cached for ten minutes: the report is expensive)."""
        stamp = dt_util.utcnow().timestamp()
        cache = getattr(self, "_eval_cache", None)
        if cache is None or stamp - cache[0] > 600:
            cache = self._eval_cache = (stamp, {r["key"]: r for r in self.room_report(7)["rooms"]})
        return cache[1].get(area_id) or {}

    def room_report(self, days: float = 7) -> dict[str, Any]:
        """The evaluation of every room from the recorded series: comfort, heat-up, cooling down, windows, valve, humidity peaks, nights."""
        now = dt_util.utcnow().timestamp()
        since = now - days * 86400
        outdoor = roomstats.outdoor_series(self._data.get("history", []))
        local = lambda ts: dt_util.as_local(dt_util.utc_from_timestamp(ts))  # noqa: E731
        air = {r["key"]: r for r in self.air_report(days)["rooms"]}
        rooms = []
        for key, devices in self._air_rooms().items():
            heaters = [e for e in devices if self.device_type(e) != "ac"]
            hist = [r for e in heaters for r in self._data.get("device_history", {}).get(e, []) if r[0] >= since]
            by_dev = {e: [r for r in self._data.get("device_history", {}).get(e, []) if r[0] >= since] for e in heaters}
            windows = [w for e in devices for w in self._data.get("win_log", {}).get(e, []) if w[1] >= since]
            windows += [[int(self._win_since[e][0]), int(now), self._win_since[e][1], self._current_temperature(e)] for e in devices if e in self._win_since]  # an opening that is still going on
            learn = [r for e in heaters for r in self._data.get("learn", {}).get(e, [])]
            air_rows = [r for r in self._data.get("air_history", {}).get(key, []) if r[0] >= since]
            parts: dict[str, Any] = {}
            # comfort and the rest are worked out per thermostat and then pooled (two thermostats of a room count by their samples)
            cfg = roomstats.comfort_settings(self.options.get(CONF_COMFORT), (self.options.get(CONF_COMFORT_ROOMS) or {}).get(key))
            per = [(roomstats.comfort(rows, windows, local, cfg), len(rows)) for rows in by_dev.values()]
            per = [(c, n) for c, n in per if c]
            if per:
                total = sum(c["samples"] for c, _ in per)
                pool = lambda k: (None if not [c for c, _ in per if c.get(k) is not None] else round(  # noqa: E731
                    sum(c[k] * c["samples"] for c, _ in per if c.get(k) is not None) / sum(c["samples"] for c, _ in per if c.get(k) is not None), 3))
                parts["comfort"] = {"day": pool("day"), "night": pool("night"), "overall": pool("overall"), "warm": pool("warm"), "under": pool("under"),
                                    "deviation": round(sum(c["deviation"] * c["samples"] for c, _ in per) / total, 2), "samples": total,
                                    "limits": per[0][0]["limits"], "cfg": cfg, "under_n": sum(c["under_n"] for c, _ in per), "under_total": round(sum(c["under_total"] * c["samples"] for c, _ in per) / total, 3)}
            parts["preheat"] = roomstats.preheat(learn, int(since))
            cds = [c for rows in by_dev.values() if (c := roomstats.cooldown(rows, outdoor, windows))]
            if cds:
                tau = sorted(c["tau"] for c in cds)[len(cds) // 2]
                parts["cooldown"] = {"tau": tau, "runs": sum(c["runs"] for c in cds), "rating": "good" if tau >= 40 else "mid" if tau >= 20 else "poor"}
            parts["windows"] = roomstats.windows_summary(windows, outdoor, days, bool(cfg.get("long_windows")))
            covers_here = [c for c in self.covers.ids() if self.covers.area(c) == key]
            effects = [x for rows in by_dev.values() for c in covers_here
                       if (x := roomstats.shutter(rows, [r for r in self._data.get("cover_history", {}).get(c, []) if r[0] >= since], outdoor, windows, local))]
            parts["shutter"] = effects[0] if effects else None
            valves = [v for rows in by_dev.values() if (v := roomstats.valve(rows))]
            if valves:
                parts["valve"] = {"mean": round(sum(v["mean"] for v in valves) / len(valves), 1), "open": round(sum(v["open"] for v in valves) / len(valves), 3)}
            parts["peaks"] = roomstats.humidity_peaks(air_rows)
            parts["night"] = roomstats.night(air_rows, local)
            a = air.get(key)
            parts["air_verdict"] = a["verdict"] if a else None
            parts["venting"] = a["venting"] if a else None
            parts["air_flags"] = [f[0] for f in a["flags"]] if a else []
            result, notes = roomstats.score({k: parts.get(k) for k in ("comfort", "air_verdict", "air_flags", "windows", "cooldown", "preheat")})
            if not any(parts.get(k) for k in ("comfort", "cooldown", "windows", "valve", "peaks", "night", "preheat", "shutter")) and result is None:
                continue
            rooms.append({"key": key, "name": self._room_name(key, devices), "devices": devices, "score": result, "notes": notes, **parts})
        mean_total = sum(r["valve"]["mean"] for r in rooms if r.get("valve")) or 0  # the share of the valve time: who heats how much (a guide, not a measurement)
        for r in rooms:
            r["valve_share"] = round(r["valve"]["mean"] / mean_total, 3) if r.get("valve") and mean_total else None
        rooms.sort(key=lambda r: (r["score"] is None, r["score"] if r["score"] is not None else 0, r["name"].lower()))
        return {"rooms": rooms, "days": days, "balance": roomstats.balance([self._balance_input(r) for r in rooms if r.get("comfort") and r.get("valve")])}

    def _balance_input(self, room: dict[str, Any]) -> dict[str, Any]:
        """What the heat distribution needs of a room of the report (the size from the device settings, if given)."""
        areas = [float(a) for e in room["devices"] if (a := self.device_cfg(e).get(DEV_ROOM_AREA)) not in (None, "")]
        heights = [float(h) for e in room["devices"] if (h := self.device_cfg(e).get(DEV_ROOM_HEIGHT)) not in (None, "")]
        c = room["comfort"]
        return {"key": room["key"], "name": room["name"], "share": room.get("valve_share"), "volume": max(areas) * (heights[0] if heights else 2.5) if areas else None,
                "warm": c.get("warm"), "under": c.get("under"), "under_n": c.get("under_n", 0), "overall": c.get("overall"), "valve": room["valve"]["mean"]}

    def air_report(self, days: float = 7) -> dict[str, Any]:
        """The evaluation of the room air: current values, how long the humidity and the CO2 were in the critical ranges, a verdict."""
        cutoff = dt_util.utcnow().timestamp() - days * 86400
        rooms = []
        for key, devices in self._air_rooms().items():
            now = self._air_now(devices)
            rows = [r for r in self._data.get("air_history", {}).get(key, []) if r[0] >= cutoff]
            if now["hum"] is None and now["co2"] is None and now["voc"] is None and not rows:
                continue
            hum_limit = self.hum_limit(devices[0]) if devices else HUM_MOULD
            hum = [r[2] for r in rows if r[2] is not None]
            co2 = [r[3] for r in rows if r[3] is not None]
            share = lambda vals, test: round(sum(1 for v in vals if test(v)) / len(vals), 3) if vals else None  # noqa: E731
            stats: dict[str, Any] = {"samples": len(rows), "hours": round(len(rows) * _HISTORY_STEP / 60, 1)}
            if hum:
                stats.update(hum_avg=round(sum(hum) / len(hum), 1), hum_min=round(min(hum), 1), hum_max=round(max(hum), 1),
                             hum_high=share(hum, lambda v: v >= hum_limit), hum_low=share(hum, lambda v: v < HUM_DRY))
            if co2:
                stats.update(co2_avg=round(sum(co2) / len(co2)), co2_max=round(max(co2)), co2_mid=share(co2, lambda v: v >= CO2_MID),
                             co2_bad=share(co2, lambda v: v >= CO2_BAD))
            flags = []
            enough = len(rows) >= 12  # an hour of data
            if hum and enough:
                if stats["hum_high"] >= 0.2:
                    flags.append(["mould", "bad"])
                elif stats["hum_high"] >= 0.05 or stats["hum_avg"] >= hum_limit - 10:
                    flags.append(["humid", "mid"])
                if stats["hum_avg"] < HUM_DRY and stats["hum_low"] >= 0.5:
                    flags.append(["dry", "mid"])
            if co2 and enough:
                if stats["co2_bad"] >= 0.05:
                    flags.append(["co2_bad", "bad"])
                elif stats["co2_mid"] >= 0.2:
                    flags.append(["co2_mid", "mid"])
            verdict = None if not enough else "bad" if any(f[1] == "bad" for f in flags) else "mid" if flags else "good"
            day = [r for r in rows if r[0] >= dt_util.utcnow().timestamp() - 86400]
            step = max(1, -(-len(day) // 96))  # (rounded up: at most 96 points)
            dew = None if now["hum"] is None or now["temp"] is None else self.dew_point(now["temp"], now["hum"])
            rooms.append({
                "venting": self._venting(devices, rows),
                "key": key, "name": self._room_name(key, devices), "devices": devices, "hum_limit": hum_limit,
                "now": {**now, "dew": None if dew is None else round(dew, 1)}, "stats": stats, "flags": flags, "verdict": verdict,
                "series": [[r[0], r[2], r[3]] for r in day[::step]],
            })
        rooms.sort(key=lambda r: ({"bad": 0, "mid": 1, "good": 2, None: 3}[r["verdict"]], r["name"].lower()))
        return {"rooms": rooms, "days": days, "limits": {"hum_high": float(roomstats.comfort_settings(self.options.get(CONF_COMFORT))["hum_high"]), "hum_low": HUM_DRY, "co2_mid": CO2_MID, "co2_bad": CO2_BAD}}

    def device_history(self, hours: float = 24) -> dict[str, list[list[float | None]]]:
        cutoff = dt_util.utcnow().timestamp() - hours * 3600
        return {e: [r for r in rows if r[0] >= cutoff] for e, rows in self._data.get("device_history", {}).items() if e in self.entities}

    def history(self, hours: float = 24) -> list[list[float]]:
        cutoff = dt_util.utcnow().timestamp() - hours * 3600
        return [row for row in self._data.get("history", []) if row[0] >= cutoff]

    @staticmethod
    def _minutes(value: str) -> int | None:
        try:
            hour, minute = (int(p) for p in str(value).split(":")[:2])
        except ValueError:
            return None
        return hour * 60 + minute

    def _entry_active(self, entry: dict[str, Any], now: datetime, preheat: int = 0) -> bool:
        """True if ``now`` lies in the window of ``entry`` (starting ``preheat`` min early).

        An entry is for weekdays or for workdays / free days (the Workday sensor knows today; other days count Monday to Friday).
        """
        start = self._minutes(entry.get(ENTRY_START, ""))
        end = self._minutes(entry.get(ENTRY_END, ""))
        if start is None or end is None:
            return False
        length = (end - start) % (24 * 60) or 24 * 60  # end <= start continues past midnight
        workday = self.covers.is_workday(now)
        for offset in (-1, 0, 1):  # a window may have started yesterday, or start early (preheating) before tomorrow
            day = (now + timedelta(days=offset)).date()
            if not self.covers._applies(entry, day, workday if offset == 0 else None):
                continue
            begin = datetime.combine(day, dtime(start // 60, start % 60), tzinfo=now.tzinfo) - timedelta(minutes=preheat)
            if begin <= now < begin + timedelta(minutes=preheat + length):
                return True
        return False

    @staticmethod
    def _entries_of(schedule: dict[str, Any]) -> list[dict[str, Any]]:
        """All time windows of a plan (an air conditioner plan keeps them in its variants)."""
        entries = ClimateManager._entries_prepared(schedule.get("entries") or [])
        for variant in schedule.get("variants") or []:
            entries.extend(ClimateManager._entries_prepared(variant.get("entries") or []))
        return entries

    @staticmethod
    def _entries_prepared(entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
        from .covers import CoverController

        return CoverController.prepared(list(entries))

    def _schedules_for(self, entity_id: str) -> list[dict[str, Any]]:
        """The device's plans: heating plans (an air conditioner in one is treated like a radiator unless the plan says
        otherwise) and, for an air conditioner, its air conditioner plans."""
        ac = self.device_type(entity_id) == "ac"
        return [
            sc
            for sc in self.options.get(CONF_SCHEDULES, [])
            if sc.get("enabled", True) and entity_id in sc.get("entities", [])
            and sc.get("kind", "heating") != "cover" and (sc.get("kind") != "ac" or ac)
        ]

    def _active_schedules(self, entity_id: str, now: datetime) -> list[dict[str, Any]]:
        """The device's heating plans that are in one of their time windows right now."""
        preheat = int(self.device_cfg(entity_id).get(DEV_PREHEAT, 0) or 0)
        return [
            schedule
            for schedule in self._schedules_for(entity_id)
            if any(self._entry_active(entry, now, preheat) for entry in self._entries_of(schedule))
        ]

    def schedule_state(self, schedule: dict[str, Any], now: datetime | None = None) -> tuple[bool, datetime | None]:
        """Is a schedule (heating or shutters) inside one of its time windows, and when does that change next?

        Looks at the windows of yesterday (they may run past midnight) up to a week ahead. A disabled schedule is never
        active and has no next change.
        """
        now = now or dt_util.now()
        if not schedule.get("enabled", True):
            return False, None
        workday = self.covers.is_workday(now)
        active, change = False, None
        for offset in range(-1, 8):
            day = (now + timedelta(days=offset)).date()
            for entry in self._entries_of(schedule):
                start, end = self._minutes(entry.get(ENTRY_START, "")), self._minutes(entry.get(ENTRY_END, ""))
                if start is None or end is None:
                    continue
                if not self.covers._applies(entry, day, workday if offset == 0 else None):
                    continue
                begin = datetime.combine(day, dtime(start // 60, start % 60), tzinfo=now.tzinfo)
                finish = begin + timedelta(minutes=(end - start) % (24 * 60) or 24 * 60)  # end <= start runs past midnight
                if begin <= now < finish:
                    active = True
                for moment in (begin, finish):
                    if moment > now and (change is None or moment < change):
                        change = moment
        return active, change

    def plan_active(self, entity_id: str, now: datetime | None = None) -> bool | None:
        """True/False if a heating schedule applies to the device, None if it has none."""
        if not self._schedules_for(entity_id):
            return None
        return bool(self._active_schedules(entity_id, now or dt_util.now()))

    async def _async_run_schedules(self) -> None:
        """Switch devices between target and setback temperature when the plan changes."""
        if self.vacation or self.away:
            return
        now = dt_util.now()
        for entity_id in self.entities:
            if self._cooling_only_idle(entity_id):
                continue
            if self._ac_variants(entity_id):
                try:
                    await self._async_run_ac(entity_id, now)  # air conditioner plans (also in summer mode)
                except Exception:  # noqa: BLE001 - one broken air conditioner must not stop the others
                    _LOGGER.exception("The air conditioner plan of %s failed", entity_id)
                continue
            self._clear_ac_state(entity_id)
            schedules = self._schedules_for(entity_id)
            if not schedules or self.summer:
                continue
            active_plans = self._active_schedules(entity_id, now)
            active = bool(active_plans)
            # a change from one active plan to another applies the new plan's target, too
            key = "active:" + ",".join(str(sc.get("id")) for sc in active_plans) if active else "inactive"
            applied = self._data["applied"]
            if applied.get(entity_id) == key:
                continue  # already applied; manual changes stay until the next change
            was_inactive = applied.get(entity_id) == "inactive"
            applied[entity_id] = key
            # the target comes from the plan that is active, the setback from the device's first plan
            temperature = (
                self.plan_temp(entity_id, PLAN_TARGET, active_plans)
                if active
                else self.plan_temp(entity_id, PLAN_SETBACK, schedules)
            )
            ac = self._ac_plan(entity_id, active_plans if active else schedules)
            if ac is not None:  # an air conditioner has its own mode (and target) in the plan; it may heat or cool
                own = ac.get("kind") == "ac"  # an air conditioner plan has no plan temperatures; a heating plan with a mode (older) has
                target = ac.get(PLAN_AC_TARGET)
                if active:
                    temperature = float(target) if target not in (None, "") else (None if own else temperature)
                    self._dev(entity_id)["mode"] = ac.get(PLAN_AC_MODE) or HVACMode.COOL
                elif ac.get(PLAN_AC_OFF, True):
                    self._dev(entity_id)["mode"] = HVACMode.OFF
                    temperature = None
                elif own:
                    temperature = None  # outside the windows it is left as it is
            self._event(entity_id, "plan_active" if active else "plan_inactive", value=temperature)
            if temperature is not None:
                self._dev(entity_id)["target"] = temperature
            self._save()
            await self._async_apply(entity_id)
            if active and was_inactive and temperature is not None and ac is None:
                self._learn_begin(entity_id, float(temperature), now)

    # --------------------------------------------------------------- snapshot
    def snapshot(self) -> dict[str, Any]:
        devices = []
        for entity_id in self.entities:
            dev = self._data["devices"].get(entity_id, {})
            state = self.hass.states.get(entity_id)
            ext = self.ext_temp(entity_id)
            trv = state.attributes.get("current_temperature") if state else None
            hold = bool(dev.get("paused")) and not self.summer and dev.get("mode") != HVACMode.OFF
            humidity = self.humidity(entity_id)
            co2 = self.co2(entity_id)
            voc = self.air_value(entity_id, "voc")
            room = ext if ext is not None else trv
            room = float(room) if isinstance(room, (int, float)) else None
            devices.append(
                {
                    "entity_id": entity_id,
                    "target": dev.get("target"),
                    "mode": dev.get("mode"),
                    "paused": bool(dev.get("paused")),
                    "learn": self.learned_preheat(entity_id),
                    "unreachable": entity_id in self._retry_count,  # the last command did not arrive, we keep trying
                    # what the device actually holds while a window is open: the plan's window temperature (None = off)
                    "window_target": self.plan_temp(entity_id, PLAN_WINDOW) if hold else None,
                    "window_open": self.window_open(entity_id),
                    "ext_temp": ext,
                    "current": ext if ext is not None else trv,
                    "hum_boost": entity_id in self._hum_boost,
                    "boost_until": (self._data.get("boost") or {}).get(entity_id, {}).get("until"),
                    "humidity": None if humidity is None else round(humidity, 1),
                    "hum_limit": self.hum_limit(entity_id),
                    "dew_point": None if humidity is None or room is None or (dp := self.dew_point(room, humidity)) is None else round(dp, 1),
                    "vent_hint": self.vent_hint(entity_id, humidity, room) or (co2 is not None and co2 >= CO2_BAD and not self.window_open(entity_id)),
                    "vent_info": self.vent_info(entity_id, humidity, room),
                    "vent_reason": "co2" if co2 is not None and co2 >= CO2_BAD else "humidity",
                    "co2": None if co2 is None else round(co2),
                    "co2_level": self.co2_level(co2),
                    "voc": None if voc is None else round(voc[0]),
                    "voc_unit": None if voc is None else voc[1],
                    "plan_active": self.plan_active(entity_id),
                    "schedules": [sc.get("name") or str(sc.get("id")) for sc in self._schedules_for(entity_id)],
                    "device_type": self.device_type(entity_id),
                    "cooling_only": self.cooling_only(entity_id),
                    "ac_hold": self._ac_hold_temp(entity_id) is not None,
                    "run_today": self.run_minutes_today(entity_id) if self.device_type(entity_id) == "ac" else None,
                    "filter_hours": round(self.filter_minutes(entity_id) / 60, 1) if self.device_type(entity_id) == "ac" else None,
                    "active_plans": [sc.get("name") or str(sc.get("id")) for sc in self._active_schedules(entity_id, dt_util.now())],
                    "valve": self.valve_position(entity_id),
                    "valve_source": self.valve_entity(entity_id),
                    "battery": self.battery_level(entity_id),
                    "battery_low": self.battery_low(entity_id),
                    "device_entities": self.device_entities(entity_id),
                    "window_sensors": self.window_sensors(entity_id),
                    "area_contacts": self.area_contacts(entity_id)
                    if self.options.get(CONF_AREA_WINDOWS, True) and self.device_cfg(entity_id).get(DEV_AREA_WINDOWS, True)
                    else [],
                }
            )
        return {
            "devices": devices,
            "vacation": self.vacation,
            "summer": self.summer,
            "seasons": self.seasons(),
            "electric": self.electric.status(),
            "summer_entity": self.summer_entity(),
            "summer_controllable": self.summer_controllable(),
            "vacation_entity": self.vacation_entity(),
            "vacation_controllable": self.vacation_controllable(),
            "covers": self.covers.snapshot(),
            "awnings": self.awnings.snapshot(),
            "windows_total": len(self._windows),
            "windows_open": self.window_status()["open"],
            "windows_tilted": self.window_status()["tilted"],
            "covers_open": self.covers.status()["open"],
            "covers_closed": self.covers.status()["closed"],
            "problems": [{**p, "text": self.monitor.text(p["entity_id"], p["kind"], p)} for p in self.monitor.active()],
            "away": self.away,
            "presence_entities": list(self.options.get(CONF_PRESENCE, [])),
            "workday": self.covers.is_workday(dt_util.now()),
            "workday_entity": self.options.get(CONF_WORKDAY_ENTITY) or None,
        }
