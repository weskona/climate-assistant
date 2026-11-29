"""Heat Assistant: central panel for controlling climate entities."""

from __future__ import annotations

import logging
from pathlib import Path

import voluptuous as vol
from homeassistant.components import panel_custom
from homeassistant.components.climate import (
    ATTR_HVAC_MODE,
    ATTR_TEMPERATURE,
    ATTR_MAX_TEMP,
    ATTR_MIN_TEMP,
    DOMAIN as CLIMATE_DOMAIN,
    SERVICE_SET_HVAC_MODE as CLIMATE_SET_HVAC_MODE,
    SERVICE_SET_TEMPERATURE as CLIMATE_SET_TEMPERATURE,
    HVACMode,
)
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_ENTITY_ID
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import config_validation as cv

from .const import (
    ATTR_PROFILE,
    CONF_ENTITIES,
    CONF_PROFILES,
    DEFAULT_PROFILES,
    DOMAIN,
    PANEL_COMPONENT,
    PANEL_ICON,
    PANEL_TITLE,
    PANEL_URL_PATH,
    PROFILES,
    SERVICE_APPLY_PROFILE,
    SERVICE_SET_HVAC_MODE,
    SERVICE_SET_TEMPERATURE,
    STATIC_URL,
    VERSION,
)
from .websocket_api import async_register_websocket

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

TEMPERATURE_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTITY_ID): cv.entity_ids,
        vol.Required(ATTR_TEMPERATURE): vol.Coerce(float),
    }
)
HVAC_MODE_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTITY_ID): cv.entity_ids,
        vol.Required(ATTR_HVAC_MODE): vol.Coerce(HVACMode),
    }
)
PROFILE_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTITY_ID): cv.entity_ids,
        vol.Required(ATTR_PROFILE): vol.In(PROFILES),
    }
)


def _managed(entry: ConfigEntry) -> list[str]:
    return list(entry.options.get(CONF_ENTITIES, []))


def _targets(entry: ConfigEntry, call: ServiceCall) -> list[str]:
    """Return requested entities, restricted to the managed ones."""
    managed = _managed(entry)
    requested = call.data.get(ATTR_ENTITY_ID)
    if not requested:
        return managed
    return [e for e in requested if e in managed]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Heat Assistant."""
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = entry

    async def _set_temperature(call: ServiceCall) -> None:
        for entity_id in _targets(entry, call):
            await _set_temp(hass, entity_id, call.data[ATTR_TEMPERATURE])

    async def _set_hvac_mode(call: ServiceCall) -> None:
        for entity_id in _targets(entry, call):
            await _set_mode(hass, entity_id, call.data[ATTR_HVAC_MODE])

    async def _apply_profile(call: ServiceCall) -> None:
        profiles = {**DEFAULT_PROFILES, **entry.options.get(CONF_PROFILES, {})}
        temperature = float(profiles[call.data[ATTR_PROFILE]])
        for entity_id in _targets(entry, call):
            await _set_temp(hass, entity_id, temperature)

    hass.services.async_register(
        DOMAIN, SERVICE_SET_TEMPERATURE, _set_temperature, TEMPERATURE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_HVAC_MODE, _set_hvac_mode, HVAC_MODE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_APPLY_PROFILE, _apply_profile, PROFILE_SCHEMA
    )

    async_register_websocket(hass)
    await _async_register_panel(hass)

    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload Heat Assistant."""
    for service in (
        SERVICE_SET_TEMPERATURE,
        SERVICE_SET_HVAC_MODE,
        SERVICE_APPLY_PROFILE,
    ):
        hass.services.async_remove(DOMAIN, service)
    from homeassistant.components import frontend

    frontend.async_remove_panel(hass, PANEL_URL_PATH)
    hass.data[DOMAIN].pop(entry.entry_id, None)
    return True


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def _async_register_panel(hass: HomeAssistant) -> None:
    """Serve the frontend and register the sidebar panel."""
    if not hass.data[DOMAIN].get("static_registered"):
        await hass.http.async_register_static_paths(
            [
                StaticPathConfig(
                    STATIC_URL,
                    str(Path(__file__).parent / "frontend"),
                    cache_headers=False,
                )
            ]
        )
        hass.data[DOMAIN]["static_registered"] = True

    await panel_custom.async_register_panel(
        hass,
        webcomponent_name=PANEL_COMPONENT,
        frontend_url_path=PANEL_URL_PATH,
        module_url=f"{STATIC_URL}/heat-assistant-panel.js?v={VERSION}",
        sidebar_title=PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        require_admin=False,
        config={},
    )


async def _set_temp(hass: HomeAssistant, entity_id: str, temperature: float) -> None:
    state = hass.states.get(entity_id)
    if state is None:
        _LOGGER.warning("%s not found, skipping", entity_id)
        return
    low = state.attributes.get(ATTR_MIN_TEMP)
    high = state.attributes.get(ATTR_MAX_TEMP)
    if low is not None:
        temperature = max(float(low), temperature)
    if high is not None:
        temperature = min(float(high), temperature)
    await hass.services.async_call(
        CLIMATE_DOMAIN,
        CLIMATE_SET_TEMPERATURE,
        {ATTR_ENTITY_ID: entity_id, ATTR_TEMPERATURE: temperature},
        blocking=True,
    )


async def _set_mode(hass: HomeAssistant, entity_id: str, mode: str) -> None:
    await hass.services.async_call(
        CLIMATE_DOMAIN,
        CLIMATE_SET_HVAC_MODE,
        {ATTR_ENTITY_ID: entity_id, ATTR_HVAC_MODE: mode},
        blocking=True,
    )
