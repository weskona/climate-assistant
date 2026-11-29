"""Constants for Heat Assistant."""

from __future__ import annotations

DOMAIN = "heat_assistant"
VERSION = "0.2.0"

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
