"""Constants for Heat Assistant."""

from __future__ import annotations

DOMAIN = "heat_assistant"
VERSION = "0.3.0"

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

PANEL_URL_PATH = "heat-assistant"
PANEL_COMPONENT = "heat-assistant-panel"
PANEL_TITLE = "Heat Assistant"
PANEL_ICON = "mdi:radiator"
STATIC_URL = f"/{DOMAIN}_static"

SERVICE_SET_TEMPERATURE = "set_temperature"
SERVICE_SET_HVAC_MODE = "set_hvac_mode"
SERVICE_APPLY_PROFILE = "apply_profile"

ATTR_PROFILE = "profile"

CONF_DEVICES = "devices"
CONF_SCHEDULES = "schedules"

# Per-device settings (CONF_DEVICES[entity_id])
DEV_WINDOW_SENSORS = "window_sensors"
DEV_TEMP_SENSOR = "temp_sensor"
DEV_OPEN_DELAY = "window_open_delay"
DEV_CLOSE_DELAY = "window_close_delay"
DEFAULT_OPEN_DELAY = 30  # seconds a window must be open before the TRV is paused
DEFAULT_CLOSE_DELAY = 60  # seconds a window must be closed before the TRV resumes

# Schedule entry keys
ENTRY_DAYS = "days"  # 0 = Monday ... 6 = Sunday
ENTRY_TIME = "time"  # "HH:MM"
ENTRY_TEMPERATURE = "temperature"
ENTRY_PROFILE = "profile"
ENTRY_MODE = "mode"

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.state"
SIGNAL_STATE = f"{DOMAIN}_state_updated"
