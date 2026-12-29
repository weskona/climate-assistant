"""Websocket API used by the Climate Assistant panel."""

from __future__ import annotations

import logging
import uuid
from typing import Any

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv

from .const import (
    CONF_AREA_WINDOWS,
    CONF_AWAY_DELAY,
    CONF_DOOR_DELAY,
    CONF_HEATING,
    CONF_HEATING_APPLY,
    CONF_HEATING_DETECT,
    CONF_HEATING_INTEGRATION,
    CONF_HEATING_KWH_PER_M3,
    CONF_HEATING_KWH_PULSE,
    CONF_HEATING_PULSE_M3,
    CONF_HEATING_TYPE,
    HEATING_TYPES,
    CONF_NOTIFY_SERVICE,
    CONF_OBSERVED,
    CONF_ELECTRIC,
    CONF_ROOM_LOADS,
    CONF_PRESENCE,
    CONF_WINDOW_ALERT,
    CONF_HUM_BOOST,
    CONF_KEEP_HEATING,
    CONF_SUMMER_INVERT,
    CONF_COMFORT,
    CONF_COMFORT_ROOMS,
    CONF_AWNINGS,
    CONF_COVER_SETTINGS,
    CONF_COVERS,
    COVER_AZIMUTH,
    COVER_CONTACTS,
    COVER_NO_CONTACTS,
    COVER_SUNSET_FOLLOW,
    COVER_OPEN_MODE,
    COVER_CLOSE_MODE,
    COVER_DARK_POSITION,
    COVER_LOCKOUT,
    COVER_VAC_JITTER,
    COVER_VAC_OPEN,
    COVER_LIFT_ON_OPEN,
    COVER_SUNRISE_OFFSET,
    COVER_SUNSET_OFFSET,
    COVER_LUX_SENSOR,
    COVER_LUX_THRESHOLD,
    COVER_MANUAL_PAUSE,
    COVER_FORECAST_FROM,
    COVER_FORECAST_HIGH,
    COVER_FORECAST_OUTDOOR,
    COVER_FORECAST_WEATHER,
    COVER_OUTDOOR_MIN,
    COVER_OUTDOOR_SENSOR,
    COVER_MIN_ELEVATION,
    COVER_OPEN_DELAY,
    COVER_LEFT,
    COVER_RANGE,
    COVER_RIGHT,
    COVER_SHADE_DELAY,
    COVER_SHADE_POSITION,
    COVER_TV_ENTITY,
    COVER_TV_FROM,
    COVER_TV_POSITION,
    COVER_TV_POWER,
    COVER_TV_TO,
    COVER_SUNSET_POSITION,
    COVER_VENT_POSITION,
    CONF_DEVICES,
    CONF_ENTITIES,
    CONF_PLAN,
    CONF_PROFILES,
    CONF_SCHEDULES,
    CONF_SUMMER_ENTITY,
    CONF_IGNORED_CONTACTS,
    CONF_TILT_THRESHOLD,
    CONF_VACATION_ENTITY,
    NOTIFY_PERSISTENT,
    CONF_WORKDAY_ENTITY,
    COVER_CLOSE_FREE,
    COVER_CLOSE_POSITION,
    COVER_CLOSE_WORKDAY,
    COVER_DAILY,
    COVER_OPEN_FREE,
    COVER_OPEN_POSITION,
    COVER_OPEN_WORKDAY,
    DEFAULT_PLAN,
    DEFAULT_PROFILES,
    DEV_AREA_WINDOWS,
    DEV_CLOSE_DELAY,
    DEFAULT_AWAY_DELAY,
    DEV_DOOR_DELAY,
    DEV_OPEN_DELAY,
    DEV_PREHEAT,
    DEV_COOLING_ONLY,
    DEV_HIDE_WINTER,
    DEV_TYPE,
    DEVICE_TYPES,
    AC_MODES,
    AC_SEASONS,
    CONF_AWAY_COOL,
    CONF_ASSUMPTIONS,
    CONF_BUILDING,
    CONF_PRICE,
    CONF_PRICE_EL,
    CONF_PRICE_EL_ENTITY,
    CONF_PRICE_ENTITY,
    CONF_OUTDOOR_STATION,
    CONF_WEATHER,
    DEFAULT_AWAY_COOL,
    DEV_AC_MAX,
    DEV_AC_MIN,
    DEV_FILTER_HOURS,
    DEV_EXT_PUSH,
    DEV_RAD_HEIGHT,
    DEV_LOAD_CEILING,
    DEV_LOAD_DORMER,
    DEV_LOAD_ROOF,
    DEV_LOAD_FLOOR,
    DEV_LOAD_GLAZING,
    DEV_LOAD_WALL,
    DEV_LOAD_WATT,
    DEV_LOAD_WALL_LEN,
    DEV_LOAD_WALL_U,
    DEV_LOAD_WINDOW,
    DEV_FLOOR_M2,
    DEV_ROOM_AREA,
    DEV_ROOM_HEIGHT,
    DEV_RAD_LENGTH,
    DEV_RAD_TYPE,
    DEV_RAD_WATT,
    DEV_LINKED_TRVS,
    DEV_MIN_OFF,
    DEV_MIN_ON,
    DEV_TRV_HOLD,
    PLAN_AC_HIGH,
    PLAN_AC_HUM,
    PLAN_AC_HUM_TARGET,
    PLAN_AC_LOW,
    PLAN_AC_OUT_MAX,
    PLAN_AC_OUT_MIN,
    PLAN_AC_PRESET,
    PLAN_AC_PV,
    PLAN_AC_PV_MIN,
    PLAN_AC_PV_DELTA,
    PLAN_AC_FAN,
    PLAN_AC_SENSOR_MODE,
    PLAN_AC_SENSORS,
    PLAN_AC_SWING,
    PLAN_AC_SWING_H,
    SENSOR_MODES,
    PLAN_AC_MODE,
    PLAN_AC_OFF,
    PLAN_AC_TARGET,
    DEV_SETBACK_TEMP,
    DEV_TARGET_TEMP,
    DEV_CO2_SENSOR,
    DEV_HUM_SENSOR,
    DEV_TEMP_SENSOR,
    DEV_VALVE_SENSOR,
    DEV_WINDOW_SENSORS,
    DEV_WINDOW_TEMP,
    DOMAIN,
    ENTRY_DAYS,
    ENTRY_END,
    ENTRY_START,
    PLAN_SETBACK,
    PLAN_TARGET,
    PLAN_WINDOW,
    PROFILES,
)
from .manager import ClimateManager
from .panel import async_apply_card, async_get_settings, async_register_panel, async_save_settings, clean_title


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    """Register websocket commands (idempotent)."""
    if hass.data[DOMAIN].get("ws_registered"):
        return
    websocket_api.async_register_command(hass, ws_get_config)
    websocket_api.async_register_command(hass, ws_set_config)
    websocket_api.async_register_command(hass, ws_subscribe_state)
    websocket_api.async_register_command(hass, ws_subscribe_log)
    websocket_api.async_register_command(hass, ws_get_history)
    websocket_api.async_register_command(hass, ws_get_air)
    websocket_api.async_register_command(hass, ws_get_rooms)
    websocket_api.async_register_command(hass, ws_export_room_data)
    websocket_api.async_register_command(hass, ws_export_log)
    websocket_api.async_register_command(hass, ws_get_panel_settings)
    websocket_api.async_register_command(hass, ws_set_panel_settings)
    websocket_api.async_register_command(hass, ws_get_heating)
    websocket_api.async_register_command(hass, ws_get_heating_candidates)
    websocket_api.async_register_command(hass, ws_get_heating_live)
    websocket_api.async_register_command(hass, ws_get_heating_forecast)
    websocket_api.async_register_command(hass, ws_set_task)
    websocket_api.async_register_command(hass, ws_export_heating_data)
    websocket_api.async_register_command(hass, ws_import_heating_data)
    websocket_api.async_register_command(hass, ws_reset_room_data)
    websocket_api.async_register_command(hass, ws_add_marker)
    websocket_api.async_register_command(hass, ws_delete_marker)
    websocket_api.async_register_command(hass, ws_reset_filter)
    websocket_api.async_register_command(hass, ws_apply_heating)
    websocket_api.async_register_command(hass, ws_backfill_heating)
    websocket_api.async_register_command(hass, ws_reset_heating)
    hass.data[DOMAIN]["ws_registered"] = True

_LOGGER = logging.getLogger(__name__)


def _manager_option(hass: HomeAssistant, key: str) -> Any:
    manager = _manager(hass)
    return manager.options.get(key) if manager is not None else None


_SUBS = f"{DOMAIN}_subscriptions"


def _attach(sub: dict[str, Any], manager: ClimateManager) -> None:
    """Connect an open panel subscription to a manager (and send what the panel needs to start from)."""
    connection, msg_id = sub["connection"], sub["id"]
    if sub["kind"] == "state":

        @callback
        def _send() -> None:
            connection.send_message(websocket_api.event_message(msg_id, manager.snapshot()))

        sub["inner"] = manager.async_add_listener(_send)
        _send()
    else:

        @callback
        def _send_entry(entry: dict[str, Any]) -> None:
            connection.send_message(websocket_api.event_message(msg_id, {"entries": [entry]}))

        sub["inner"] = manager.async_add_log_listener(_send_entry)
        connection.send_message(websocket_api.event_message(msg_id, {"entries": manager.log, "history": True}))


def _subscribe(hass: HomeAssistant, connection, msg_id: int, kind: str, manager: ClimateManager) -> None:
    subs = hass.data.setdefault(_SUBS, [])
    sub: dict[str, Any] = {"connection": connection, "id": msg_id, "kind": kind, "inner": None}
    subs.append(sub)

    @callback
    def _unsubscribe() -> None:
        if sub["inner"] is not None:
            sub["inner"]()
            sub["inner"] = None
        if sub in subs:
            subs.remove(sub)

    connection.subscriptions[msg_id] = _unsubscribe
    connection.send_result(msg_id)
    _attach(sub, manager)


@callback
def async_rebind_subscriptions(hass: HomeAssistant, manager: ClimateManager) -> None:
    """After a reload of the integration the panels that are open follow the new manager (they would otherwise stop updating)."""
    for sub in list(hass.data.get(_SUBS, [])):
        if sub["inner"] is not None:
            sub["inner"]()
        _attach(sub, manager)


def _manager(hass: HomeAssistant) -> ClimateManager | None:
    for value in hass.data.get(DOMAIN, {}).values():
        if isinstance(value, ClimateManager):
            return value
    return None


def _config(manager: ClimateManager) -> dict[str, Any]:
    options = manager.options
    return {
        "entities": options.get(CONF_ENTITIES, []),
        "profiles": manager.profiles(),
        "plan": {**DEFAULT_PLAN, **options.get(CONF_PLAN, {})},
        "area_windows": options.get(CONF_AREA_WINDOWS, True),
        "keep_heating": options.get(CONF_KEEP_HEATING, True),
        "summer_invert": options.get(CONF_SUMMER_INVERT, False),
        "comfort": dict(options.get(CONF_COMFORT) or {}),
        "comfort_rooms": {k: dict(v) for k, v in (options.get(CONF_COMFORT_ROOMS) or {}).items()},
        "humidity_boost": options.get(CONF_HUM_BOOST, False),
        "summer_entity": options.get(CONF_SUMMER_ENTITY) or "",
        "vacation_entity": options.get(CONF_VACATION_ENTITY) or "",
        "workday_entity": options.get(CONF_WORKDAY_ENTITY) or "",
        "tilt_threshold": options.get(CONF_TILT_THRESHOLD) or "",
        "door_delay": options.get(CONF_DOOR_DELAY, ""),
        "notify_service": options.get(CONF_NOTIFY_SERVICE, ""),
        "window_alert": options.get(CONF_WINDOW_ALERT, ""),
        "heating": {k: v for k, v in (options.get(CONF_HEATING) or {}).items() if v},
        "energy_gas": manager.heating.energy_gas or "",
        "heating_apply": dict(options.get(CONF_HEATING_APPLY) or {}),
        "heating_detect": dict(options.get(CONF_HEATING_DETECT) or {}),
        "heating_type": options.get(CONF_HEATING_TYPE, "gas"),
        "heating_kwh_per_pulse": options.get(CONF_HEATING_KWH_PULSE, ""),
        "heating_pulse_m3": options.get(CONF_HEATING_PULSE_M3, ""),
        "heating_kwh_per_m3": options.get(CONF_HEATING_KWH_PER_M3, ""),
        "heating_integration": options.get(CONF_HEATING_INTEGRATION, ""),
        "presence_entities": list(options.get(CONF_PRESENCE, [])),
        "observed_sensors": list(options.get(CONF_OBSERVED, [])),
        "room_loads": dict(options.get(CONF_ROOM_LOADS, {})),
        "electric_heaters": list(options.get(CONF_ELECTRIC, [])),
        "away_delay": options.get(CONF_AWAY_DELAY, DEFAULT_AWAY_DELAY),
        "away_cool": options.get(CONF_AWAY_COOL, DEFAULT_AWAY_COOL),
        "building_standard": options.get(CONF_BUILDING, ""),
        "energy_price": options.get(CONF_PRICE, ""),
        "energy_price_entity": options.get(CONF_PRICE_ENTITY, ""),
        "electricity_price": options.get(CONF_PRICE_EL, ""),
        "electricity_price_entity": options.get(CONF_PRICE_EL_ENTITY, ""),
        "assumptions": options.get(CONF_ASSUMPTIONS, {}),
        "weather_entity": options.get(CONF_WEATHER, ""),
        "outdoor_station": options.get(CONF_OUTDOOR_STATION, ""),
        "ignored_contacts": options.get(CONF_IGNORED_CONTACTS, []),
        "devices": options.get(CONF_DEVICES, {}),
        "schedules": options.get(CONF_SCHEDULES, []),
        "covers": options.get(CONF_COVERS, {}),
        "cover_settings": options.get(CONF_COVER_SETTINGS, {}),
        "awnings": options.get(CONF_AWNINGS, {}),
    }


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_config"})
@callback
def ws_get_config(hass: HomeAssistant, connection, msg) -> None:
    """Return the full configuration."""
    manager = _manager(hass)
    if manager is None:
        connection.send_result(
            msg["id"],
            {
                "entities": [],
                "profiles": DEFAULT_PROFILES,
                "plan": DEFAULT_PLAN,
                "area_windows": True,
                "devices": {},
                "schedules": [],
                "covers": {},
                "cover_settings": {},
            },
        )
        return
    connection.send_result(msg["id"], _config(manager))


def _schedule_entity(value):
    """Schedules control climate entities (heating) or covers (shutters)."""
    value = cv.entity_id(value)
    if value.split(".")[0] not in ("climate", "cover"):
        raise vol.Invalid("not a climate or cover entity")
    return value


def _climate_id(value):
    value = cv.entity_id(value)
    if not value.startswith("climate."):
        raise vol.Invalid("not a climate entity")
    return value


def _domain_id(domain: str):
    def _check(value):
        value = cv.entity_id(value)
        if not value.startswith(f"{domain}."):
            raise vol.Invalid(f"not a {domain} entity")
        return value

    return _check


def _contact_id(value):
    """A window/door contact: a binary sensor, or a sensor/number reporting a tilt angle."""
    value = cv.entity_id(value)
    if value.split(".")[0] not in ("binary_sensor", "sensor", "number"):
        raise vol.Invalid("not a contact entity")
    return value


def _time(value):
    value = str(value)
    parts = value.split(":")
    if len(parts) < 2:
        raise vol.Invalid("time must be HH:MM")
    hour, minute = int(parts[0]), int(parts[1])
    if not (0 <= hour < 24 and 0 <= minute < 60):
        raise vol.Invalid("time out of range")
    return f"{hour:02d}:{minute:02d}"


_TEMP = vol.All(vol.Coerce(float), vol.Range(min=5, max=35))

_OPT_TEMP = vol.Any(None, "", _TEMP)

_DEVICE = vol.Schema(
    {
        vol.Optional(DEV_WINDOW_SENSORS, default=list): [_contact_id],
        vol.Optional(DEV_TEMP_SENSOR): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(DEV_HUM_SENSOR): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(DEV_CO2_SENSOR): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(DEV_AREA_WINDOWS): cv.boolean,
        vol.Optional(DEV_VALVE_SENSOR): vol.Any(None, "", _domain_id("sensor"), _domain_id("number")),
        vol.Optional(DEV_OPEN_DELAY): vol.All(vol.Coerce(int), vol.Range(min=0, max=3600)),
        vol.Optional(DEV_DOOR_DELAY): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=3600))),
        vol.Optional(DEV_CLOSE_DELAY): vol.All(vol.Coerce(int), vol.Range(min=0, max=3600)),
        vol.Optional(DEV_TARGET_TEMP): _OPT_TEMP,
        vol.Optional(DEV_SETBACK_TEMP): _OPT_TEMP,
        vol.Optional(DEV_WINDOW_TEMP): _OPT_TEMP,
        vol.Optional(DEV_PREHEAT): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=480))),
        vol.Optional(DEV_TYPE): vol.Any(None, "", vol.In(list(DEVICE_TYPES))),
        vol.Optional(DEV_LINKED_TRVS): [_climate_id],
        vol.Optional(DEV_TRV_HOLD): vol.Any(None, "", vol.In(["cool", "heat", "both", "never"])),
        vol.Optional(DEV_MIN_ON): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=120))),
        vol.Optional(DEV_MIN_OFF): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=120))),
        vol.Optional(DEV_AC_MIN): _OPT_TEMP,
        vol.Optional(DEV_AC_MAX): _OPT_TEMP,
        vol.Optional(DEV_FILTER_HOURS): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=100000))),
        vol.Optional(DEV_COOLING_ONLY): cv.boolean,
        vol.Optional(DEV_HIDE_WINTER): cv.boolean,
        vol.Optional(DEV_RAD_TYPE): vol.Any(None, "", vol.In(["10", "11", "20", "21", "22", "30", "33", "towel"])),
        vol.Optional(DEV_RAD_HEIGHT): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=150, max=2500))),
        vol.Optional(DEV_RAD_LENGTH): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=200, max=5000))),
        vol.Optional(DEV_EXT_PUSH): vol.Any(None, "", vol.All(str, vol.Match(r"^[a-z_]+\.[a-z0-9_]+$"))),
        vol.Optional(DEV_ROOM_AREA): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.5, max=300))),
        vol.Optional(DEV_FLOOR_M2): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1, max=200))),
        vol.Optional(DEV_ROOM_HEIGHT): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1.5, max=6))),
        vol.Optional(DEV_LOAD_WATT): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=20, max=30000))),
        vol.Optional(DEV_LOAD_WALL_LEN): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=80))),
        vol.Optional(DEV_LOAD_WINDOW): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=80))),
        vol.Optional(DEV_LOAD_WALL): vol.Any(None, "", vol.In(["brick24", "brick36", "aerated36", "brick_ins", "modern", "earth_ins", "earth"])),
        vol.Optional(DEV_LOAD_WALL_U): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.1, max=4))),
        vol.Optional(DEV_LOAD_GLAZING): vol.Any(None, "", vol.In(["single", "double_old", "double_low", "triple"])),
        vol.Optional(DEV_LOAD_CEILING): vol.Any(None, "", vol.In(["heated", "attic", "roof_ins", "flat"])),
        vol.Optional(DEV_LOAD_FLOOR): vol.Any(None, "", vol.In(["heated", "cellar", "ground", "outside"])),
        vol.Optional(DEV_RAD_WATT): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=20, max=20000))),
    }
)

_OPT_TIME = vol.Any(None, "", _time)

_ELECTRIC = vol.Schema(
    {
        vol.Required("id"): vol.All(str, vol.Match(r"^[A-Za-z0-9_\-]{1,40}$")),
        vol.Optional("name"): vol.Any(None, "", vol.All(str, vol.Length(max=80))),
        vol.Required("entity"): vol.Any(_domain_id("climate"), _domain_id("switch"), _domain_id("input_boolean")),
        vol.Optional("sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("target"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=5, max=40))),
        vol.Optional("setback"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=5, max=40))),
        vol.Optional("hysteresis"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.2, max=5))),
        vol.Optional("schedule"): vol.Any(None, "", cv.string),
        vol.Optional("presence"): [cv.entity_id],
        vol.Optional("pv_sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("pv_min"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=100000))),
        vol.Optional("pv_delta"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=10))),
    }
)

_HOUR = vol.All(vol.Coerce(int), vol.Range(min=0, max=23))
_COMFORT = vol.Schema({
    vol.Optional("tol"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.3, max=5))),
    vol.Optional("night_mode"): vol.Any(None, "", vol.In(["rate", "skip"])),
    vol.Optional("night_from"): vol.Any(None, "", _HOUR),
    vol.Optional("night_to"): vol.Any(None, "", _HOUR),
    vol.Optional("grace"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=360))),
    vol.Optional("skip_off"): vol.Any(None, "", cv.boolean),
    vol.Optional("long_windows"): vol.Any(None, "", cv.boolean),
    vol.Optional("hum_high"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=50, max=90))),
    vol.Optional("vent_rh"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=40, max=85))),
    vol.Optional("yellow"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=10, max=100))),
    vol.Optional("red"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=99))),
})
_ROOM_LOAD = vol.Schema(
    {
        vol.Optional("include"): cv.boolean,
        vol.Optional("load_attic"): vol.Any(None, "", cv.boolean),  # a room under the roof / with dormers: the two areas below count
        vol.Optional(DEV_LOAD_ROOF): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=300))),
        vol.Optional(DEV_LOAD_DORMER): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=80))),
        vol.Optional("power_sensor"): vol.Any(None, "", _domain_id("sensor")),  # an electric heating of the room, measured (for example a Shelly): shown and counted, not controlled
        vol.Optional(DEV_ROOM_AREA): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.5, max=300))),
        vol.Optional(DEV_ROOM_HEIGHT): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1.5, max=6))),
        vol.Optional(DEV_LOAD_WATT): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=20, max=30000))),
        vol.Optional(DEV_LOAD_WALL_LEN): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=80))),
        vol.Optional(DEV_LOAD_WINDOW): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=80))),
        vol.Optional(DEV_LOAD_WALL): vol.Any(None, "", vol.In(["brick24", "brick36", "aerated36", "brick_ins", "modern", "earth_ins", "earth"])),
        vol.Optional(DEV_LOAD_WALL_U): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.1, max=4))),
        vol.Optional(DEV_LOAD_GLAZING): vol.Any(None, "", vol.In(["single", "double_old", "double_low", "triple"])),
        vol.Optional(DEV_LOAD_CEILING): vol.Any(None, "", vol.In(["heated", "attic", "roof_ins", "flat"])),
        vol.Optional(DEV_LOAD_FLOOR): vol.Any(None, "", vol.In(["heated", "cellar", "ground", "outside"])),
    }
)


def _opt(coerce, low, high):
    return vol.Any(None, "", vol.All(vol.Coerce(coerce), vol.Range(min=low, max=high)))


_COVER = vol.Schema(
    {
        vol.Optional(COVER_AZIMUTH): _opt(float, 0, 360),
        vol.Optional(COVER_RANGE): _opt(int, 0, 180),
        vol.Optional(COVER_LEFT): _opt(int, 0, 180),
        vol.Optional(COVER_RIGHT): _opt(int, 0, 180),
        vol.Optional(COVER_MIN_ELEVATION): _opt(float, 0, 60),
        vol.Optional(COVER_SHADE_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_TV_ENTITY): vol.Any(None, "", _domain_id("media_player"), _domain_id("sensor"), _domain_id("switch"), _domain_id("binary_sensor"), _domain_id("input_boolean")),
        vol.Optional(COVER_TV_FROM): _opt(float, 0, 360),
        vol.Optional(COVER_TV_TO): _opt(float, 0, 360),
        vol.Optional(COVER_TV_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_TV_POWER): _opt(float, 0, 5000),
        vol.Optional("shade_temp"): _opt(float, 5, 45),  # gone: only the outdoor temperature regulates the shading
        vol.Optional(COVER_VENT_POSITION): _opt(int, 1, 100),
        vol.Optional(COVER_CONTACTS, default=list): [_contact_id],
        vol.Optional(COVER_NO_CONTACTS): vol.Any(None, "", cv.boolean),
        vol.Optional(COVER_DAILY): cv.boolean,
        vol.Optional(COVER_SUNSET_FOLLOW): vol.Any(None, "", cv.boolean),
        vol.Optional(COVER_OPEN_MODE): vol.Any(None, "", vol.In(["time", "sunrise", "before_sunrise", "never"])),
        vol.Optional(COVER_CLOSE_MODE): vol.Any(None, "", vol.In(["time", "sunset", "sunset_late"])),
        vol.Optional(COVER_DARK_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_LOCKOUT): vol.Any(None, "", cv.boolean),
        vol.Optional(COVER_VAC_OPEN): vol.Any(None, "", cv.boolean),
        vol.Optional(COVER_VAC_JITTER): _opt(int, 0, 120),
        vol.Optional(COVER_LIFT_ON_OPEN): vol.Any(None, "", cv.boolean),
        vol.Optional(COVER_SUNRISE_OFFSET): _opt(int, -180, 180),
        vol.Optional(COVER_SUNSET_OFFSET): _opt(int, -180, 180),
        vol.Optional(COVER_SUNSET_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_OPEN_WORKDAY): _OPT_TIME,
        vol.Optional(COVER_CLOSE_WORKDAY): _OPT_TIME,
        vol.Optional(COVER_OPEN_FREE): _OPT_TIME,
        vol.Optional(COVER_CLOSE_FREE): _OPT_TIME,
    }
)

_AWNING = vol.Schema(
    {
        vol.Optional("azimuth"): _opt(float, 0, 360),
        vol.Optional("range"): _opt(int, 0, 180),
        vol.Optional("min_elevation"): _opt(float, 0, 90),
        vol.Optional("min_outdoor"): _opt(float, -30, 50),
        vol.Optional("outdoor_sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("lux_sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("lux_min"): _opt(float, 0, 200000),
        vol.Optional("indoor_sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("indoor_min"): _opt(float, 0, 40),
        vol.Optional("out_position"): _opt(int, 0, 100),
        vol.Optional("in_position"): _opt(int, 0, 100),
        vol.Optional("sun_delay"): _opt(int, 0, 240),
        vol.Optional("retract_delay"): _opt(int, 0, 240),
        vol.Optional("manual_pause"): _opt(int, 0, 1440),
        vol.Optional("wind_sensor"): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional("wind_limit"): _opt(float, 1, 200),
        vol.Optional("wind_duration"): _opt(float, 0, 60),
        vol.Optional("wind_hold"): _opt(int, 0, 1440),
        vol.Optional("rain_sensor"): vol.Any(None, "", cv.entity_id),
        vol.Optional("rain_threshold"): _opt(float, 0, 100000),
        vol.Optional("rain_hold"): _opt(int, 0, 1440),
    }
)

_COVER_SETTINGS = vol.Schema(
    {
        vol.Optional(COVER_LUX_SENSOR): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(COVER_OUTDOOR_SENSOR): vol.Any(None, "", _domain_id("sensor"), _domain_id("weather")),
        vol.Optional(COVER_OUTDOOR_MIN): _opt(float, -30, 50),
        vol.Optional(COVER_FORECAST_HIGH): _opt(float, -30, 60),
        vol.Optional(COVER_FORECAST_OUTDOOR): _opt(float, -30, 50),
        vol.Optional(COVER_FORECAST_WEATHER): vol.Any(None, "", _domain_id("weather")),
        vol.Optional(COVER_FORECAST_FROM): vol.Any(None, "", cv.string),
        vol.Optional(COVER_LUX_THRESHOLD): _opt(float, 0, 200000),
        vol.Optional(COVER_SHADE_DELAY): _opt(int, 0, 120),
        vol.Optional(COVER_OPEN_DELAY): _opt(int, 0, 240),
        vol.Optional(COVER_MANUAL_PAUSE): _opt(int, 0, 1440),
        vol.Optional(COVER_SUNRISE_OFFSET): _opt(int, -180, 180),
        vol.Optional(COVER_SUNSET_OFFSET): _opt(int, -180, 180),
        vol.Optional(COVER_OPEN_WORKDAY): _OPT_TIME,
        vol.Optional(COVER_CLOSE_WORKDAY): _OPT_TIME,
        vol.Optional(COVER_OPEN_FREE): _OPT_TIME,
        vol.Optional(COVER_CLOSE_FREE): _OPT_TIME,
        vol.Optional(COVER_OPEN_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_CLOSE_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_SUNSET_POSITION): _opt(int, 0, 100),
        vol.Optional("position_scale"): vol.Any(None, "", vol.In(["open", "closed"])),  # gone: positions always use Home Assistant's scale
    }
)

_ENTRY = vol.Schema(
    {
        vol.Optional(ENTRY_DAYS, default=list): [vol.All(int, vol.Range(min=0, max=6))],
        vol.Optional("daytype"): vol.Any(None, "", vol.In(["workday", "free", "last_workday", "last_free"])),  # shutter schedules: workdays / free days instead of weekdays
        vol.Required(ENTRY_START): _time,
        vol.Required(ENTRY_END): _time,
    }
)

_VARIANT = vol.Schema(
    {
        vol.Optional("season", default=""): vol.In(list(AC_SEASONS)),
        vol.Optional(PLAN_AC_MODE): vol.Any(None, "", vol.In(list(AC_MODES))),
        vol.Optional(PLAN_AC_TARGET): _OPT_TEMP,
        vol.Optional(PLAN_AC_OFF): cv.boolean,
        vol.Optional(PLAN_AC_SENSORS): [_domain_id("sensor")],
        vol.Optional(PLAN_AC_SENSOR_MODE): vol.Any(None, "", vol.In(list(SENSOR_MODES))),
        vol.Optional(PLAN_AC_LOW): _OPT_TEMP,
        vol.Optional(PLAN_AC_HIGH): _OPT_TEMP,
        vol.Optional(PLAN_AC_OUT_MIN): vol.Any(None, "", vol.Coerce(float)),
        vol.Optional(PLAN_AC_OUT_MAX): vol.Any(None, "", vol.Coerce(float)),
        vol.Optional(PLAN_AC_PV): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(PLAN_AC_PV_MIN): vol.Any(None, "", vol.Coerce(float)),
        vol.Optional(PLAN_AC_PV_DELTA): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=10))),
        vol.Optional(PLAN_AC_HUM): vol.Any(None, "", _domain_id("sensor")),
        vol.Optional(PLAN_AC_HUM_TARGET): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=20, max=90))),
        vol.Optional(PLAN_AC_PRESET): vol.Any(None, "", cv.string),
        vol.Optional(PLAN_AC_FAN): vol.Any(None, "", cv.string),
        vol.Optional(PLAN_AC_SWING): vol.Any(None, "", cv.string),
        vol.Optional(PLAN_AC_SWING_H): vol.Any(None, "", cv.string),
        vol.Optional("entries", default=list): [_ENTRY],
    }
)
_SCHEDULE = vol.Schema(
    {
        vol.Optional("id"): cv.string,
        vol.Required("name"): vol.All(cv.string, vol.Length(max=64)),
        vol.Optional("enabled", default=True): cv.boolean,
        vol.Optional("kind", default="heating"): vol.In(["heating", "cover", "ac"]),
        vol.Required("entities"): [_schedule_entity],
        vol.Optional("entries", default=list): [_ENTRY],
        vol.Optional("variants"): [_VARIANT],  # air conditioner plans: one variant per season, each with its own mode, target and time windows
        vol.Optional(COVER_OPEN_POSITION): _opt(int, 0, 100),  # shutter schedules: positions
        vol.Optional(COVER_CLOSE_POSITION): _opt(int, 0, 100),
        vol.Optional(COVER_SUNSET_POSITION): _opt(int, 0, 100),
        vol.Optional(PLAN_TARGET): _OPT_TEMP,  # temperatures of the plan
        vol.Optional(PLAN_SETBACK): _OPT_TEMP,
        vol.Optional(PLAN_WINDOW): _OPT_TEMP,
        vol.Optional(PLAN_AC_MODE): vol.Any(None, "", vol.In(list(AC_MODES))),  # air conditioners in this plan
        vol.Optional(PLAN_AC_TARGET): _OPT_TEMP,
        vol.Optional(PLAN_AC_OFF): cv.boolean,
    }
)

_PLAN = vol.Schema(
    {
        vol.Required(PLAN_TARGET): _TEMP,
        vol.Required(PLAN_SETBACK): _TEMP,
        vol.Optional(PLAN_WINDOW): _OPT_TEMP,
    }
)


def _clean(mapping: dict[str, Any]) -> dict[str, Any]:
    """Drop empty values so options stay small."""
    return {k: v for k, v in mapping.items() if v not in (None, "")}


def _num(value):
    try:
        return None if value in (None, "") else float(value)
    except (TypeError, ValueError):
        return None


def _check_ranges(msg: dict[str, Any]) -> str | None:
    """Pairs of limits that contradict each other would only fail later at a device (and be retried for ever)."""
    for entity_id, cfg in (msg.get("devices") or {}).items():
        low, high = _num(cfg.get(DEV_AC_MIN)), _num(cfg.get(DEV_AC_MAX))
        if low is not None and high is not None and low >= high:
            return f"{entity_id}: the lowest target must be below the highest"
    for schedule in msg.get("schedules") or []:
        for n, variant in enumerate(schedule.get("variants") or [], 1):
            low, high = _num(variant.get(PLAN_AC_LOW)), _num(variant.get(PLAN_AC_HIGH))
            if low is not None and high is not None and low + 0.5 > high:
                return f"{schedule.get('name')}: variant {n}: the lower target must be at least 0.5 below the upper one"
            out_min, out_max = _num(variant.get(PLAN_AC_OUT_MIN)), _num(variant.get(PLAN_AC_OUT_MAX))
            if out_min is not None and out_max is not None and out_min > out_max:
                return f"{schedule.get('name')}: variant {n}: the lowest outdoor temperature is above the highest"
    return None


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_config",
        vol.Required("entities"): [_climate_id],
        vol.Required("profiles"): vol.Schema({vol.In(PROFILES): _TEMP}),
        vol.Optional("plan"): _PLAN,
        vol.Optional("area_windows"): cv.boolean,
        vol.Optional("keep_heating"): cv.boolean,
        vol.Optional("summer_invert"): cv.boolean,
        vol.Optional("comfort"): _COMFORT,
        vol.Optional("comfort_rooms"): {vol.All(str, vol.Match(r"^[A-Za-z0-9_.\-]{1,100}$")): _COMFORT},
        vol.Optional("humidity_boost"): cv.boolean,
        vol.Optional("notify_service"): vol.Any(None, "", NOTIFY_PERSISTENT, vol.Match(r"^notify\.[a-z0-9_]+$")),
        vol.Optional("presence_entities"): [cv.entity_id],
        vol.Optional("observed_sensors"): [cv.entity_id],
        vol.Optional("electric_heaters"): vol.All([_ELECTRIC], vol.Length(max=20)),
        vol.Optional("room_loads"): {vol.All(str, vol.Match(r"^[A-Za-z0-9_.\-]{1,100}$")): _ROOM_LOAD},
        vol.Optional("heating_integration"): vol.Any(None, "", cv.string),
        vol.Optional("heating_type"): vol.In(list(HEATING_TYPES)),
        vol.Optional("heating_kwh_per_pulse"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.000001, max=100))),
        vol.Optional("heating_pulse_m3"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.0001, max=10))),
        vol.Optional("heating_kwh_per_m3"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1, max=20))),
        vol.Optional("heating_detect"): vol.Schema({
            vol.Optional("power_min"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1, max=5000))),
            vol.Optional("return_delta"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=30))),
            vol.Optional("dhw_rise"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.1, max=20))),
        }),
        vol.Optional("heating_apply"): vol.Schema({
            vol.Optional("allowed"): cv.boolean,
            **{vol.Optional(f"{p}_{b}"): vol.Any(None, "", vol.Coerce(float)) for p in ("curve", "cutoff", "min_flow") for b in ("min", "max")},
        }),
        vol.Optional("heating"): vol.Schema({vol.In(["outdoor", "flow", "return", "boiler_power", "state", "curve", "cutoff", "min_flow", "gas", "dhw_temp", "dhw_target", "dhw_special", "dhw_circ", "dhw_active", "gas_pulse"]): vol.Any(None, "", "__energy__", cv.entity_id)}),
        vol.Optional("window_alert"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=1440))),
        vol.Optional("away_delay"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=240))),
        vol.Optional("away_cool"): _OPT_TEMP,
        vol.Optional("assumptions"): vol.Schema({
            vol.Optional("annual_hdd"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=500, max=6000))),
            vol.Optional("scop"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1.5, max=8))),
            vol.Optional("co2"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=1))),
            vol.Optional("room_temp_pct"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=1, max=15))),
        }),
        vol.Optional("energy_price"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.001, max=5))),
        vol.Optional("energy_price_entity"): vol.Any(None, "", vol.Match(r"^(sensor|input_number|number)\.[a-z0-9_]+$")),
        vol.Optional("electricity_price"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0.001, max=5))),
        vol.Optional("electricity_price_entity"): vol.Any(None, "", vol.Match(r"^(sensor|input_number|number)\.[a-z0-9_]+$")),
        vol.Optional("weather_entity"): vol.Any(None, "", vol.Match(r"^weather\.[a-z0-9_]+$")),
        vol.Optional("outdoor_station"): vol.Any(None, "", vol.Match(r"^[a-f0-9]{1,64}$")),
        vol.Optional("building_standard"): vol.Any(None, "", vol.In(["old", "standard", "new"])),
        vol.Optional("door_delay"): vol.Any(None, "", vol.All(vol.Coerce(int), vol.Range(min=0, max=3600))),
        vol.Optional("summer_entity"): vol.Any(None, "", cv.entity_id),
        vol.Optional("vacation_entity"): vol.Any(None, "", cv.entity_id),
        vol.Optional("workday_entity"): vol.Any(None, "", _domain_id("binary_sensor")),
        vol.Optional("ignored_contacts"): [_contact_id],
        vol.Optional("tilt_threshold"): vol.Any(None, "", vol.All(vol.Coerce(float), vol.Range(min=0, max=90))),
        vol.Optional("devices"): {_climate_id: _DEVICE},
        vol.Optional("schedules"): [_SCHEDULE],
        vol.Optional("covers"): {_domain_id("cover"): _COVER},
        vol.Optional("cover_settings"): _COVER_SETTINGS,
        vol.Optional("awnings"): {_domain_id("cover"): _AWNING},
    }
)
@websocket_api.async_response
async def ws_set_config(hass: HomeAssistant, connection, msg) -> None:
    """Save the configuration (admin only). Omitted keys are left unchanged."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    entry = entries[0]
    problem = _check_ranges(msg)
    if problem:
        connection.send_error(msg["id"], "invalid_format", problem)
        return
    options = dict(entry.options)
    entities = list(dict.fromkeys(msg["entities"]))
    options[CONF_ENTITIES] = entities
    options[CONF_PROFILES] = {**DEFAULT_PROFILES, **msg["profiles"]}
    if "summer_entity" in msg:
        if msg["summer_entity"]:
            options[CONF_SUMMER_ENTITY] = msg["summer_entity"]
        else:
            options.pop(CONF_SUMMER_ENTITY, None)
    if "vacation_entity" in msg:
        if msg["vacation_entity"]:
            options[CONF_VACATION_ENTITY] = msg["vacation_entity"]
        else:
            options.pop(CONF_VACATION_ENTITY, None)
    if "workday_entity" in msg:
        if msg["workday_entity"]:
            options[CONF_WORKDAY_ENTITY] = msg["workday_entity"]
        else:
            options.pop(CONF_WORKDAY_ENTITY, None)
    if "ignored_contacts" in msg:
        if msg["ignored_contacts"]:
            options[CONF_IGNORED_CONTACTS] = sorted(set(msg["ignored_contacts"]))
        else:
            options.pop(CONF_IGNORED_CONTACTS, None)
    if "tilt_threshold" in msg:
        if msg["tilt_threshold"] not in (None, "", 0):
            options[CONF_TILT_THRESHOLD] = msg["tilt_threshold"]
        else:
            options.pop(CONF_TILT_THRESHOLD, None)
    if "door_delay" in msg:
        if msg["door_delay"] in (None, ""):
            options.pop(CONF_DOOR_DELAY, None)
        else:
            options[CONF_DOOR_DELAY] = msg["door_delay"]
    if "notify_service" in msg:
        if msg["notify_service"]:
            options[CONF_NOTIFY_SERVICE] = msg["notify_service"]
        else:
            options.pop(CONF_NOTIFY_SERVICE, None)
    if "heating" in msg:
        heating = {k: v for k, v in msg["heating"].items() if v}
        if heating:
            options[CONF_HEATING] = heating
        else:
            options.pop(CONF_HEATING, None)
    if "heating_integration" in msg:
        if msg["heating_integration"]:
            options[CONF_HEATING_INTEGRATION] = msg["heating_integration"]
        else:
            options.pop(CONF_HEATING_INTEGRATION, None)
    if "heating_type" in msg:
        if msg["heating_type"] == "gas":
            options.pop(CONF_HEATING_TYPE, None)
        else:
            options[CONF_HEATING_TYPE] = msg["heating_type"]
    for key, option in (("heating_pulse_m3", CONF_HEATING_PULSE_M3), ("heating_kwh_per_m3", CONF_HEATING_KWH_PER_M3), ("heating_kwh_per_pulse", CONF_HEATING_KWH_PULSE)):
        if key in msg:
            if msg[key] in (None, ""):
                options.pop(option, None)
            else:
                options[option] = msg[key]
    if "heating_detect" in msg:
        detect = {k: v for k, v in msg["heating_detect"].items() if v not in (None, "")}
        if detect:
            options[CONF_HEATING_DETECT] = detect
        else:
            options.pop(CONF_HEATING_DETECT, None)
    if "heating_apply" in msg:
        apply = {k: v for k, v in msg["heating_apply"].items() if v is not None and v != "" and not (k == "allowed" and v is False)}
        for param in ("curve", "cutoff", "min_flow"):  # a lower limit above the upper one makes no sense: drop both
            low, high = apply.get(f"{param}_min"), apply.get(f"{param}_max")
            if low is not None and high is not None and float(low) >= float(high):
                apply.pop(f"{param}_min", None)
                apply.pop(f"{param}_max", None)
        if apply:
            options[CONF_HEATING_APPLY] = apply
        else:
            options.pop(CONF_HEATING_APPLY, None)
    if "window_alert" in msg:
        if msg["window_alert"] in (None, "", 0):
            options.pop(CONF_WINDOW_ALERT, None)
        else:
            options[CONF_WINDOW_ALERT] = msg["window_alert"]
    if "presence_entities" in msg:
        if msg["presence_entities"]:
            options[CONF_PRESENCE] = list(dict.fromkeys(msg["presence_entities"]))
        else:
            options.pop(CONF_PRESENCE, None)
    if "electric_heaters" in msg:
        heaters = [{k: v for k, v in h.items() if v not in (None, "", [])} for h in msg["electric_heaters"]]
        if heaters:
            options[CONF_ELECTRIC] = heaters
        else:
            options.pop(CONF_ELECTRIC, None)
    if "room_loads" in msg:
        loads = {}
        for key, fields in msg["room_loads"].items():
            kept = {k: v for k, v in fields.items() if v not in (None, "")}
            if kept:
                loads[key] = kept
        if loads:
            options[CONF_ROOM_LOADS] = loads
        else:
            options.pop(CONF_ROOM_LOADS, None)
    if "observed_sensors" in msg:
        if msg["observed_sensors"]:
            options[CONF_OBSERVED] = list(dict.fromkeys(msg["observed_sensors"]))
        else:
            options.pop(CONF_OBSERVED, None)
    if "away_delay" in msg:
        if msg["away_delay"] in (None, ""):
            options.pop(CONF_AWAY_DELAY, None)
        else:
            options[CONF_AWAY_DELAY] = msg["away_delay"]
    if "away_cool" in msg:
        if msg["away_cool"] in (None, ""):
            options.pop(CONF_AWAY_COOL, None)
        else:
            options[CONF_AWAY_COOL] = msg["away_cool"]
    if "assumptions" in msg:
        assumptions = {k: v for k, v in msg["assumptions"].items() if v not in (None, "")}
        if assumptions:
            options[CONF_ASSUMPTIONS] = assumptions
        else:
            options.pop(CONF_ASSUMPTIONS, None)
    for key, option in (("energy_price", CONF_PRICE), ("energy_price_entity", CONF_PRICE_ENTITY), ("electricity_price", CONF_PRICE_EL), ("electricity_price_entity", CONF_PRICE_EL_ENTITY), ("weather_entity", CONF_WEATHER), ("outdoor_station", CONF_OUTDOOR_STATION)):
        if key in msg:
            if msg[key] in (None, ""):
                options.pop(option, None)
            else:
                options[option] = msg[key]
    if "building_standard" in msg:
        if msg["building_standard"] in (None, ""):
            options.pop(CONF_BUILDING, None)
        else:
            options[CONF_BUILDING] = msg["building_standard"]
    if "area_windows" in msg:
        options[CONF_AREA_WINDOWS] = msg["area_windows"]
    if "humidity_boost" in msg:
        options[CONF_HUM_BOOST] = msg["humidity_boost"]
    if "summer_invert" in msg:
        options[CONF_SUMMER_INVERT] = msg["summer_invert"]
    if "comfort" in msg:
        kept = {k: v for k, v in msg["comfort"].items() if v not in (None, "")}
        if kept:
            options[CONF_COMFORT] = kept
        else:
            options.pop(CONF_COMFORT, None)
    if "comfort_rooms" in msg:
        rooms = {k: {a: b for a, b in v.items() if b not in (None, "")} for k, v in msg["comfort_rooms"].items()}
        rooms = {k: v for k, v in rooms.items() if v}
        if rooms:
            options[CONF_COMFORT_ROOMS] = rooms
        else:
            options.pop(CONF_COMFORT_ROOMS, None)
    if "keep_heating" in msg:
        options[CONF_KEEP_HEATING] = msg["keep_heating"]
    if "plan" in msg:
        options[CONF_PLAN] = _clean(msg["plan"])
    if "devices" in msg:
        options[CONF_DEVICES] = {
            eid: _clean(cfg) for eid, cfg in msg["devices"].items() if eid in entities
        }
    if "schedules" in msg:
        cover_ids = set(msg["covers"]) if "covers" in msg else set(options.get(CONF_COVERS, {}))
        schedules = []
        for raw_schedule in msg["schedules"]:
            schedule = dict(raw_schedule)
            schedule["id"] = schedule.get("id") or uuid.uuid4().hex[:8]
            allowed = cover_ids if schedule["kind"] == "cover" else set(entities)
            domain = "cover" if schedule["kind"] == "cover" else "climate"
            schedule["entities"] = [e for e in schedule["entities"] if e in allowed and e.startswith(f"{domain}.")]
            schedule["entries"] = [_clean(e) for e in schedule["entries"]]
            for key in (PLAN_TARGET, PLAN_SETBACK, PLAN_WINDOW, COVER_OPEN_POSITION, COVER_CLOSE_POSITION, COVER_SUNSET_POSITION):
                if schedule.get(key) in (None, ""):  # an empty value means "not set"
                    schedule.pop(key, None)
            keep = {
                "heating": (PLAN_TARGET, PLAN_SETBACK, PLAN_WINDOW, PLAN_AC_MODE, PLAN_AC_TARGET, PLAN_AC_OFF),  # (an older heating plan may still carry an air conditioner mode)
                "cover": (COVER_OPEN_POSITION, COVER_CLOSE_POSITION, COVER_SUNSET_POSITION),
                "ac": (PLAN_AC_MODE, PLAN_AC_TARGET, PLAN_AC_OFF),
            }
            for kind, keys in keep.items():
                if kind != schedule["kind"]:
                    for key in keys:
                        schedule.pop(key, None)  # each kind only keeps its own settings
            if schedule["kind"] == "ac":
                variants = [
                    {**_clean(v), "season": v.get("season") or "", "ac_mode": v.get("ac_mode") or "cool", "entries": [_clean(e) for e in v.get("entries", [])]}
                    for v in schedule.get("variants") or []
                ]
                if variants:  # the variants carry everything: no flat mode / target / windows next to them
                    schedule["variants"] = variants
                    for key in (PLAN_AC_MODE, PLAN_AC_TARGET, PLAN_AC_OFF):
                        schedule.pop(key, None)
                    schedule["entries"] = []
                else:
                    schedule.pop("variants", None)
                    schedule["ac_mode"] = schedule.get("ac_mode") or "cool"
            else:
                schedule.pop("variants", None)
            schedules.append(schedule)
        options[CONF_SCHEDULES] = schedules
    if "covers" in msg:
        # times and the sunset position live in the schedules and the default times, no longer per shutter
        gone = (COVER_OPEN_WORKDAY, COVER_CLOSE_WORKDAY, COVER_OPEN_FREE, COVER_CLOSE_FREE, "shade_temp")
        options[CONF_COVERS] = {eid: {k: v for k, v in _clean(cfg).items() if k not in gone} for eid, cfg in msg["covers"].items()}
    if "awnings" in msg:
        options[CONF_AWNINGS] = {eid: _clean(cfg) for eid, cfg in msg["awnings"].items()}
    if "cover_settings" in msg:
        gone_settings = ("position_scale", COVER_OPEN_WORKDAY, COVER_CLOSE_WORKDAY, COVER_OPEN_FREE, COVER_CLOSE_FREE, COVER_OPEN_POSITION, COVER_CLOSE_POSITION)  # default times and positions are gone: shutters follow their schedules
        options[CONF_COVER_SETTINGS] = {k: v for k, v in _clean(msg["cover_settings"]).items() if k not in gone_settings}
    hass.config_entries.async_update_entry(entry, options=options)
    connection.send_result(msg["id"], _config(_manager(hass)))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_history", vol.Optional("hours", default=24): vol.All(vol.Coerce(float), vol.Range(min=1, max=168))}
)
@callback
def ws_get_history(hass: HomeAssistant, connection, msg) -> None:
    """Return the recorded house temperature as [timestamp, average, heating devices, outdoor temperature] rows."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"history": manager.history(msg["hours"]), "devices": manager.device_history(msg["hours"])})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_air", vol.Optional("days", default=7): vol.All(vol.Coerce(float), vol.Range(min=1, max=7))}
)
@callback
def ws_get_air(hass: HomeAssistant, connection, msg) -> None:
    """The evaluation of the room air (humidity, CO2, VOC) per room."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], manager.air_report(msg["days"]))


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_rooms", vol.Optional("days", default=7): vol.All(vol.Coerce(float), vol.Range(min=1, max=7))}
)
@callback
def ws_get_rooms(hass: HomeAssistant, connection, msg) -> None:
    """The evaluation of every room: comfort, heat-up, cooling down, windows, valve, humidity peaks, nights."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], manager.room_report(msg["days"]))


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/export_log"})
@websocket_api.require_admin
@callback
def ws_export_log(hass: HomeAssistant, connection, msg) -> None:
    """The activity log with the shutter states as one file."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], manager.export_log())


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/export_room_data"})
@websocket_api.require_admin
@callback
def ws_export_room_data(hass: HomeAssistant, connection, msg) -> None:
    """The recorded room series (history, windows, air, heat-up) as one file, without the activity log."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], manager.export_room_data())


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_heating", vol.Optional("days", default=28): vol.All(vol.Coerce(int), vol.Range(min=1, max=400))}
)
@websocket_api.require_admin
@callback
def ws_get_heating(hass: HomeAssistant, connection, msg) -> None:
    """The analysis of the central heating (gas, cycling, flow temperature against the valves)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"configured": manager.heating.configured(), "config": manager.heating.config(), "gas_entity": manager.heating.gas_entity(), "diagnostics": manager.heating.diagnostics(), **manager.heating.report(msg["days"])})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/set_task", vol.Required("task_id"): vol.All(str, vol.Length(min=1, max=120)), vol.Required("state"): vol.In(["done", "later", "wrong", "clear"])})
@websocket_api.require_admin
@callback
def ws_set_task(hass: HomeAssistant, connection, msg) -> None:
    """Mark a to-do of the heating analysis as done, for later or as not correct (or bring it back)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    manager.heating.set_task(msg["task_id"], msg["state"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/export_heating_data"})
@websocket_api.require_admin
@callback
def ws_export_heating_data(hass: HomeAssistant, connection, msg) -> None:
    """The collected data of the heating analysis (to keep it when the server is replaced)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], manager.heating.export_data())


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/import_heating_data", vol.Required("data"): dict})
@websocket_api.require_admin
@callback
def ws_import_heating_data(hass: HomeAssistant, connection, msg) -> None:
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    try:
        count = manager.heating.import_data(msg["data"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return
    connection.send_result(msg["id"], {"days": count})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/reset_room_data", vol.Optional("entity_id"): _climate_id})
@websocket_api.require_admin
@callback
def ws_reset_room_data(hass: HomeAssistant, connection, msg) -> None:
    """Forget the measured room values (of one room or all), for example after a radiator was replaced."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"days": manager.heating.reset_room_data(msg.get("entity_id"))})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/add_marker", vol.Required("text"): vol.All(str, vol.Length(min=1, max=80)), vol.Optional("day"): vol.Match(r"^\d{4}-\d{2}-\d{2}$")})
@websocket_api.require_admin
@callback
def ws_add_marker(hass: HomeAssistant, connection, msg) -> None:
    """Note something that was done (a radiator replaced, a window sealed): the heating analysis compares the consumption before and after."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    manager.heating.add_marker(msg["text"].strip(), msg.get("day"))
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/delete_marker", vol.Required("marker_id"): str})
@websocket_api.require_admin
@callback
def ws_delete_marker(hass: HomeAssistant, connection, msg) -> None:
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"ok": manager.heating.delete_marker(msg["marker_id"])})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/backfill_heating"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_backfill_heating(hass: HomeAssistant, connection, msg) -> None:
    """Rebuild the heating history from the recorder (once, on request; days measured live stay as they are)."""
    from .heating_backfill import BackfillError, async_backfill

    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    try:
        result = await async_backfill(manager.heating)
    except BackfillError as err:
        connection.send_error(msg["id"], str(err), str(err))
        return
    except Exception as err:  # noqa: BLE001 - the recorder may be missing or busy
        _LOGGER.exception("Rebuilding the heating history failed")
        connection.send_error(msg["id"], "failed", str(err))
        return
    manager._notify()
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_heating_forecast"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_get_heating_forecast(hass: HomeAssistant, connection, msg) -> None:
    """Tomorrow's weather from the chosen weather entity (None without one or without a forecast)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"forecast": await manager.heating.async_forecast()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/reset_filter", vol.Required("entity_id"): _climate_id})
@callback
def ws_reset_filter(hass: HomeAssistant, connection, msg) -> None:
    """The filter of an air conditioner was cleaned: count the operating hours from zero."""
    manager = _manager(hass)
    if manager is None or msg["entity_id"] not in manager.entities:
        connection.send_error(msg["id"], "not_found", "Unknown device")
        return
    manager.reset_filter(msg["entity_id"])
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_heating_live"})
@websocket_api.require_admin
@callback
def ws_get_heating_live(hass: HomeAssistant, connection, msg) -> None:
    """The diagnostics and the current values of the heating page (asked for every few seconds while it is open)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    connection.send_result(msg["id"], {"diagnostics": manager.heating.diagnostics(), "live": manager.heating.live()})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/apply_heating", vol.Required("param"): vol.In(["curve", "cutoff", "min_flow"]), vol.Required("value"): vol.Coerce(float)})
@websocket_api.async_response
async def ws_apply_heating(hass: HomeAssistant, connection, msg) -> None:
    """Apply a value the heating page recommends (only if allowed in the settings, within the limits, once a day)."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    try:
        await manager.heating.async_apply(msg["param"], msg["value"])
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "apply_failed", str(err))
        return
    connection.send_result(msg["id"], {"ok": True})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/reset_heating"})
@websocket_api.async_response
async def ws_reset_heating(hass: HomeAssistant, connection, msg) -> None:
    """Put the user's own values back that were there before the first applied recommendation."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return
    try:
        restored = await manager.heating.async_reset()
    except HomeAssistantError as err:
        connection.send_error(msg["id"], "reset_failed", str(err))
        return
    connection.send_result(msg["id"], {"restored": restored})


@websocket_api.require_admin
@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_heating_candidates"})
@callback
def ws_get_heating_candidates(hass: HomeAssistant, connection, msg) -> None:
    """Integrations that look like a heating system, with the entities that can be taken from each."""
    from .heating import heating_candidates

    connection.send_result(msg["id"], {"candidates": heating_candidates(hass, _manager_option(hass, CONF_HEATING_INTEGRATION))})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe_state"})
@callback
def ws_subscribe_state(hass: HomeAssistant, connection, msg) -> None:
    """Push the managed state (desired target, window, external sensor) on every change."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return

    _subscribe(hass, connection, msg["id"], "state", manager)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/subscribe_log"})
@callback
def ws_subscribe_log(hass: HomeAssistant, connection, msg) -> None:
    """Send the activity log history, then every new entry as it happens."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Climate Assistant is not set up")
        return

    _subscribe(hass, connection, msg["id"], "log", manager)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_panel_settings"})
@websocket_api.async_response
async def ws_get_panel_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """The name in the sidebar and the card switch (readable by everyone, changeable by admins only)."""
    connection.send_result(msg["id"], await async_get_settings(hass))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_panel_settings",
        vol.Optional("panel_title"): vol.All(str, vol.Length(max=200)),
        vol.Optional("dashboard_card"): bool,
    }
)
@websocket_api.async_response
async def ws_set_panel_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Change the sidebar name (the entry is renamed at once) and switch the dashboard card on or off."""
    if "panel_title" not in msg and "dashboard_card" not in msg:
        connection.send_error(msg["id"], "invalid_format", "nothing to change")
        return
    current = await async_get_settings(hass)
    new = dict(current)
    if "panel_title" in msg:
        new["panel_title"] = clean_title(msg["panel_title"])
    if "dashboard_card" in msg:
        new["dashboard_card"] = msg["dashboard_card"]
    await async_save_settings(hass, new)
    if new["panel_title"] != current["panel_title"]:
        await async_register_panel(hass, rename=True)
    elif new["dashboard_card"] != current["dashboard_card"]:
        await async_apply_card(hass, new["dashboard_card"])
    connection.send_result(msg["id"], await async_get_settings(hass))
