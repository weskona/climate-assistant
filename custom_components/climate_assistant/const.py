"""Constants for Climate Assistant."""

from __future__ import annotations

DOMAIN = "climate_assistant"
# Name of the integration before it was renamed; used to import old settings and state
LEGACY_DOMAIN = "heat_assistant"
LEGACY_STORAGE_KEY = f"{LEGACY_DOMAIN}.state"
VERSION = "0.58.0-beta.39"

CONF_ENTITIES = "entities"
CONF_PROFILES = "profiles"

PROFILE_COMFORT = "comfort"
PROFILE_ECO = "eco"
PROFILE_AWAY = "away"
PROFILES = (PROFILE_COMFORT, PROFILE_ECO, PROFILE_AWAY)

DEFAULT_PROFILES: dict[str, float] = {
    PROFILE_COMFORT: 21.0,
    PROFILE_ECO: 18.0,
    PROFILE_AWAY: 16.0,
}

PANEL_URL_PATH = "climate-assistant"
PANEL_COMPONENT = "climate-assistant-panel"
PANEL_TITLE = "Climate Assistant"
PANEL_ICON = "mdi:radiator"
STATIC_URL = f"/{DOMAIN}_static"

SERVICE_SET_TEMPERATURE = "set_temperature"
SERVICE_SET_HVAC_MODE = "set_hvac_mode"
SERVICE_APPLY_PROFILE = "apply_profile"
SERVICE_SET_VACATION = "set_vacation"
SERVICE_SET_SUMMER = "set_summer_mode"
SERVICE_BOOST = "boost"
BOOST_DEFAULT_MINUTES = 30
BOOST_DEFAULT_K = 2.0
ATTR_ENABLED = "enabled"

ATTR_PROFILE = "profile"

CONF_DEVICES = "devices"
CONF_SCHEDULES = "schedules"
# Shutters / covers: shading by sun position and window orientation, and a ventilation position
CONF_COVERS = "covers"  # {cover entity: settings}
CONF_AWNINGS = "awnings"  # per awning: sun range, wind and rain protection
CONF_COVER_SETTINGS = "cover_settings"  # global shading settings
COVER_AZIMUTH = "azimuth"  # direction the window faces in degrees (0 = north, 180 = south); unset = no shading
COVER_RANGE = "azimuth_range"  # legacy: the same number of degrees to both sides (used if left/right are not set)
COVER_LEFT = "azimuth_left"  # degrees the sun may be left (counterclockwise) of the window direction
COVER_RIGHT = "azimuth_right"  # degrees the sun may be right (clockwise) of the window direction
COVER_MIN_ELEVATION = "min_elevation"  # sun must be at least this high (degrees)
COVER_TV_ENTITY = "tv_entity"  # per shutter: a media player, switch or power sensor that tells the TV is on (TV shading; off while empty)
COVER_TV_FROM = "tv_from"  # sun azimuth range (degrees, may wrap past north) in which the sun shines on the TV, independent of the window direction
COVER_TV_TO = "tv_to"
COVER_TV_POSITION = "tv_position"  # position while the sun shines on the TV and it is on
COVER_TV_POWER = "tv_power_min"  # a power sensor counts as "on" from this many watts (default 20)
COVER_SHADE_POSITION = "shade_position"  # position (0 closed .. 100 open) while shading
COVER_VENT_POSITION = "vent_position"  # position while a window is open (unset = no ventilation position)
COVER_NO_CONTACTS = "no_contacts"  # this shutter has no contact of its own: it ignores the contacts of its room
COVER_CONTACTS = "contacts"  # contacts of this cover's window; unset = all contacts of its area
COVER_OUTDOOR_SENSOR = "outdoor_sensor"  # outdoor temperature (a temperature sensor or a weather entity): shade only when it is warm outside
COVER_FORECAST_HIGH = "forecast_high"  # shade early: the forecast high of today is above this (empty = off)
COVER_FORECAST_WEATHER = "forecast_weather"  # ... the weather entity whose forecast high counts (else the general weather entity, else the outdoor source if it is one)
COVER_FORECAST_FROM = "forecast_from"  # ... from this time of day (HH:MM)
COVER_FORECAST_OUTDOOR = "forecast_outdoor_min"  # ... and the outdoor temperature is at least this
COVER_OUTDOOR_MIN = "outdoor_min"  # minimum outdoor temperature for shading
COVER_LUX_SENSOR = "lux_sensor"
COVER_LUX_THRESHOLD = "lux_threshold"
COVER_SHADE_DELAY = "shade_delay"  # minutes the sun conditions must hold before shading
COVER_OPEN_DELAY = "open_delay"  # minutes the conditions must be gone before the shutter opens again
COVER_MANUAL_PAUSE = "manual_pause"  # minutes the automation pauses after a manual move
# Daily opening and closing: default times (global, optionally overridden per shutter) for workdays and free days
CONF_WORKDAY_ENTITY = "workday_entity"  # binary sensor of the Workday integration: on = workday (default: Monday-Friday)
COVER_SUNSET_FOLLOW = "sunset_follow"  # per shutter: take part in the sunset action (default on)
COVER_DAILY = "daily"  # per shutter: follow the daily times (default on)
COVER_OPEN_WORKDAY = "open_workday"
COVER_CLOSE_WORKDAY = "close_workday"
COVER_OPEN_FREE = "open_free"
COVER_CLOSE_FREE = "close_free"
COVER_OPEN_POSITION = "open_position"  # position the daily opening moves to (default 100)
COVER_CLOSE_POSITION = "close_position"  # position the daily closing moves to (default 0)
COVER_SUNSET_POSITION = "sunset_position"  # position (HA scale) at sunset, global default and per shutter override
COVER_OPEN_MODE = "open_mode"  # per shutter: "time" (default: the opening time), "sunrise" (at sunrise, but not before the opening time), "before_sunrise" (at the opening time, only on days it is before sunrise) or "never" (no daily opening)
COVER_CLOSE_MODE = "close_mode"  # per shutter: "time" (default), "sunset" (exactly at sunset) or "sunset_late" (at sunset, but not before the closing time)
COVER_LOCKOUT = "lockout_guard"  # per shutter (off by default): while a contact of it is open, a shutter that is driven down is driven back up
COVER_VAC_OPEN = "vacation_open"  # per shutter (off by default): the daily opening only happens while vacation mode is on (a presence simulation)
COVER_VAC_JITTER = "vacation_jitter"  # per shutter: minutes the daily times may shift at random (each day differently) while vacation mode is on
COVER_LIFT_ON_OPEN = "lift_on_open"  # per shutter (off by default): opening a contact moves a lower shutter fully up (a door to the terrace); it returns when the contact is closed
COVER_DARK_POSITION = "dark_position"  # with open_mode "sunrise": the position it moves to at its opening time while it is still dark (sunrise opens it fully)
COVER_SUNRISE_OFFSET = "sunrise_offset"  # minutes after (+) or before (-) sunrise; general setting, a shutter may have its own
COVER_SUNSET_OFFSET = "sunset_offset"  # minutes after (+) or before (-) sunset (the sunset position and "close at sunset")
COVER_TIME_KEYS = (COVER_OPEN_WORKDAY, COVER_CLOSE_WORKDAY, COVER_OPEN_FREE, COVER_CLOSE_FREE)
DEFAULT_COVER = {
    COVER_RANGE: 90, COVER_MIN_ELEVATION: 10, COVER_SHADE_POSITION: 30,
}
DEFAULT_COVER_SETTINGS = {
    COVER_LUX_THRESHOLD: 20000, COVER_OUTDOOR_MIN: 18, COVER_SHADE_DELAY: 5, COVER_OPEN_DELAY: 15, COVER_MANUAL_PAUSE: 60,
    COVER_OPEN_POSITION: 100, COVER_CLOSE_POSITION: 0,
}
PLATFORMS = ["sensor", "binary_sensor"]  # sensors (temperatures, counters) and one binary sensor per schedule
CONF_VACATION_ENTITY = "vacation_entity"  # existing on/off entity that switches vacation mode on and off
CONF_SUMMER_ENTITY = "summer_entity"  # existing on/off entity that switches summer mode on and off
# entities that can serve as the summer mode switch (state "on" = summer); only the first two can be switched from here
SUMMER_DOMAINS = ("input_boolean", "switch", "binary_sensor", "schedule")
SUMMER_CONTROLLABLE = ("input_boolean", "switch")
CONF_IGNORED_CONTACTS = "ignored_contacts"  # contacts that are not picked up automatically for their room
CONF_TILT_THRESHOLD = "tilt_threshold"  # angle sensors: a value above this counts as open/tilted (default 0)
CONF_HEATING_INTEGRATION = "heating_integration"  # the config entry of the boiler's integration (its entities are offered first)
CONF_HEATING_PULSE_M3 = "heating_pulse_m3"  # cubic metres of gas per pulse of the gas meter's pulse sensor
CONF_HEATING_KWH_PER_M3 = "heating_kwh_per_m3"  # kWh per cubic metre (calorific value x conversion factor, on the gas bill)
CONF_HEATING_TYPE = "heating_type"  # what makes the heat: a gas boiler (default), a heat pump or something else
HEATING_TYPES = ("gas", "heatpump", "other")
CONF_HEATING_KWH_PULSE = "heating_kwh_per_pulse"  # energy of one pulse of an electricity / energy meter (heat pump, other)
DEFAULT_KWH_PULSE = 0.001  # 1000 pulses per kWh
DEFAULT_PULSE_M3 = 0.01
DEFAULT_KWH_PER_M3 = 10.3
CONF_HEATING_APPLY = "heating_apply"  # {allowed, curve_min, curve_max, cutoff_min, cutoff_max, min_flow_min, min_flow_max}: may a recommendation be applied by a button
CONF_HEATING_DETECT = "heating_detect"  # thresholds that tell heating from hot water without a state entity: {power_min W, return_delta K, dhw_rise K per 10 min}
CONF_HEATING = "heating"  # entities of the central heating (read-only analysis): outdoor, flow, state, curve, cutoff, min_flow, gas
CONF_WINDOW_ALERT = "window_alert"  # minutes a window may stay open (heating paused) before it counts as a problem; empty = off
CONF_NOTIFY_SERVICE = "notify_service"  # where problems are announced: "persistent_notification" or a notify service such as "notify.mobile_app_x"
NOTIFY_PERSISTENT = "persistent_notification"
CONF_ELECTRIC = "electric_heaters"  # electric floor heaters: [{id, name, entity, sensor, target, setback, hysteresis, schedule, presence, pv_sensor, pv_min, pv_delta}]
CONF_COMFORT = "comfort"  # how the room evaluation rates comfort: {tol, night_mode, night_from, night_to, grace, skip_off, yellow, red}
CONF_COMFORT_ROOMS = "comfort_rooms"  # the same per room (area key); what a room leaves out follows the general setting
CONF_ROOM_LOADS = "room_loads"  # per room (area): which rooms enter the heat load calculation and their size / building parts
CONF_OBSERVED = "observed_sensors"  # temperature sensors of rooms without a controlled radiator (laundry cellar): shown and watched only
CONF_PRESENCE = "presence_entities"  # persons / trackers: nobody home = away
CONF_AWAY_DELAY = "away_delay"  # minutes nobody has to be home before the house goes into away mode
DEFAULT_AWAY_DELAY = 10
CONF_DOOR_DELAY = "door_delay"  # seconds a door must be open before the thermostats react (default: the window delay)
CONF_HUM_BOOST = "humidity_boost"  # opt-in: at mould-risk humidity a radiator is set 1 K higher (default off)
CONF_SUMMER_INVERT = "summer_invert"  # the summer entity means winter mode: on = winter (summer mode off), off = summer
CONF_KEEP_HEATING = "keep_heating"  # outside summer mode a heating thermostat is never left switched off (default on)
CONF_AREA_WINDOWS = "area_windows"  # use the contacts of a device's area automatically (default on)
# device classes of binary sensors that count as window/door contacts
CONTACT_CLASSES = ("window", "door", "opening", "garage_door")
WINDOW_CLASSES = ("window", "opening")  # contacts that count as windows for the open/tilted window sensors

# Per-device settings (CONF_DEVICES[entity_id])
DEV_WINDOW_SENSORS = "window_sensors"
DEV_TEMP_SENSOR = "temp_sensor"
DEV_CO2_SENSOR = "co2_sensor"  # CO2 sensor of the room (by default the one in the device's area)
DEV_HUM_SENSOR = "humidity_sensor"  # humidity sensor of the room (by default the one in the device's area)
DEV_DOOR_DELAY = "door_open_delay"  # per device: own door tolerance, else the general one, else the window delay
DEV_OPEN_DELAY = "window_open_delay"
DEV_CLOSE_DELAY = "window_close_delay"
DEFAULT_OPEN_DELAY = 30  # seconds a window must be open before the TRV is paused
DEFAULT_CLOSE_DELAY = 60  # seconds a window must be closed before the TRV resumes

# Heating plan temperatures: global defaults live in options[CONF_PLAN],
# every device can override them in CONF_DEVICES[entity_id].
CONF_PLAN = "plan"
PLAN_TARGET = "target"  # while a heating schedule is active
PLAN_SETBACK = "setback"  # while no heating schedule is active
PLAN_WINDOW = "window"  # while a window is open; unset = switch the device off
DEFAULT_PLAN: dict[str, float] = {PLAN_TARGET: 21.0, PLAN_SETBACK: 17.0}
DEV_TARGET_TEMP = "target_temp"
DEV_SETBACK_TEMP = "setback_temp"
DEV_WINDOW_TEMP = "window_temp"
DEV_VALVE_SENSOR = "valve_sensor"  # optional sensor/number with the valve position in %
DEV_AREA_WINDOWS = "use_area_windows"  # also react to the window/door contacts in the device's area (default on)
DEV_TYPE = "device_type"  # "radiator" or "ac"; empty = recognised from the modes the device offers
DEVICE_TYPES = ("radiator", "ac")
DEV_HIDE_WINTER = "hide_winter"  # an air conditioner: its card is hidden on the panel in winter mode (only a display setting)
DEV_COOLING_ONLY = "cooling_only"  # an air conditioner used only for cooling: left alone in winter mode, and in summer mode unless it has a plan
PLAN_AC_MODE = "ac_mode"  # air conditioners in a heating plan: the mode inside the time windows (empty = like a radiator: only the temperature)
PLAN_AC_TARGET = "ac_target"  # ... and its target temperature (empty = the plan's target)
PLAN_AC_OFF = "ac_off"  # ... switch off outside the time windows (default on)
DEV_LINKED_TRVS = "linked_trvs"  # air conditioner: the radiator thermostats that are lowered while it runs in the same rooms
DEV_TRV_HOLD = "trv_hold"  # ... when: "cool", "heat" or "both" (default)
DEV_MIN_ON = "min_on_minutes"  # air conditioner: shortest run before the mode may change (compressor protection, default 5)
DEV_MIN_OFF = "min_off_minutes"  # ... and shortest pause before it may start again (default 5)
DEV_AC_MIN = "ac_min_temp"  # air conditioner: the target never goes below / above these
DEV_AC_MAX = "ac_max_temp"
DEV_FILTER_HOURS = "filter_hours"  # air conditioner: operating hours after which the filter is to be cleaned (0 = no reminder)
DEV_RAD_TYPE = "radiator_type"  # panel radiator: 10, 11, 20, 21, 22, 30 or 33 (DIN EN 442)
DEV_RAD_HEIGHT = "radiator_height"  # mm
DEV_RAD_LENGTH = "radiator_length"  # mm
DEV_RAD_WATT = "radiator_watt"  # rated output at 75/65/20 from the data sheet (replaces the estimate)
DEV_EXT_PUSH = "ext_push"  # a number entity or a service (e.g. rest_command.x) that is given the external room temperature
DEV_LOAD_WATT = "load_watt"  # the room heat load from a report (W): replaces the calculation from the building parts
DEV_LOAD_WALL_LEN = "load_wall_len"  # m of outside wall of the room (optional room heat load)
DEV_LOAD_ROOF = "load_roof_m2"  # m2 of (sloping) roof above the room: replaces the floor area as the ceiling area (rooms under the roof)
DEV_LOAD_DORMER = "load_dormer_m2"  # m2 of dormer walls (cheeks, front without the windows): added to the outside wall area
DEV_LOAD_WINDOW = "load_window_m2"  # m2 of windows and outside doors
DEV_LOAD_WALL = "load_wall"  # wall construction preset
DEV_LOAD_WALL_U = "load_wall_u"  # own U value of the outside wall (replaces the preset)
DEV_LOAD_GLAZING = "load_glazing"
DEV_LOAD_CEILING = "load_ceiling"
DEV_LOAD_FLOOR = "load_floor"
DEV_FLOOR_M2 = "floor_heating_m2"  # m2 of an underfloor heating loop in the room that is regulated mechanically (a return temperature limiter) and not by this integration
DEV_ROOM_AREA = "room_area"  # m2 of the room the radiator heats (several radiators of one area share it)
DEV_ROOM_HEIGHT = "room_height"  # m
CONF_ASSUMPTIONS = "assumptions"  # the user's own values for the estimates of the heating analysis: annual_hdd, scop, co2, room_temp_pct
CONF_PRICE_ENTITY = "energy_price_entity"  # a sensor / number with the current price per kWh (overrides the fixed price)
CONF_PRICE_EL_ENTITY = "electricity_price_entity"  # the same for the electricity price (electric heating measured with a power sensor)
CONF_PRICE_EL = "electricity_price"  # price of one kWh of electricity (EUR)
CONF_PRICE = "energy_price"  # price of one kWh of the heating energy (EUR): costs in the heating analysis
CONF_OUTDOOR_STATION = "outdoor_station"  # device id of an own weather station: its temperature and humidity sensors are the outdoor values (the weather entity otherwise)
CONF_WEATHER = "weather_entity"  # a weather entity: the forecast for tomorrow in the heating analysis
CONF_BUILDING = "building_standard"  # "old", "standard" or "new": how much heat a square metre needs (a rough guide)
DEFAULT_MIN_RUN = 5
CONF_AWAY_COOL = "away_cool"  # target an air conditioner that cools is raised to while nobody is home
DEFAULT_AWAY_COOL = 28.0
PLAN_AC_SENSORS = "sensors"  # variant of an air conditioner plan: the room temperature sensors it regulates by (several rooms)
PLAN_AC_SENSOR_MODE = "sensor_mode"  # ... and how their values are combined
SENSOR_MODES = ("avg", "min", "max")  # mean, coolest room, warmest room
PLAN_AC_LOW = "ac_target_low"  # variant: the two setpoints of the modes heat/cool and auto
PLAN_AC_HIGH = "ac_target_high"
PLAN_AC_OUT_MIN = "outdoor_min"  # variant: only while the outdoor temperature is inside these limits
PLAN_AC_OUT_MAX = "outdoor_max"
PLAN_AC_PV = "pv_sensor"  # variant: only while this power sensor (solar surplus, W) shows at least pv_min
PLAN_AC_PV_MIN = "pv_min"
PLAN_AC_PV_DELTA = "pv_delta"  # ... and by how many degrees it cools more (heats more) then; it never blocks or switches off
PLAN_AC_HUM = "humidity_sensor"  # variant with the mode "dry": dry down to this humidity, then off
PLAN_AC_HUM_TARGET = "humidity_target"
PLAN_AC_PRESET = "preset_mode"
PLAN_AC_FAN = "fan_mode"  # ... fan speed, vertical and horizontal swing (empty = leave as it is)
PLAN_AC_SWING = "swing_mode"
PLAN_AC_SWING_H = "swing_horizontal_mode"
AC_SEASONS = ("", "summer", "winter")  # a variant of an air conditioner plan: always, in summer mode, in winter mode (summer mode off)
AC_MODES = ("cool", "heat", "heat_cool", "auto", "dry", "fan_only")
DEV_PREHEAT = "preheat_minutes"  # start heating this long before a schedule window begins

# Schedule entry keys: a time window in which the schedule is active
ENTRY_DAYS = "days"  # 0 = Monday ... 6 = Sunday; the window starts on these days
ENTRY_START = "start"  # "HH:MM"
ENTRY_END = "end"  # "HH:MM"; an end before the start continues past midnight

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.state"
SIGNAL_STATE = f"{DOMAIN}_state_updated"

HUM_MOULD = 70.0  # percent relative humidity: above this for hours a room is at risk of mould
HUM_MOULD_CLEAR = 65.0  # ... and the warning ends below this
HUM_DRY = 35.0  # percent: a room that stays below this is too dry
HUM_BOOST_K = 1.0
