"""Climate Assistant: central panel for controlling climate entities."""

from __future__ import annotations

import logging

import voluptuous as vol
from homeassistant.components.climate import (
    ATTR_HVAC_MODE,
    ATTR_TEMPERATURE,
    HVACMode,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_ENTITY_ID
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.helpers import config_validation as cv

from .const import (
    ATTR_ENABLED,
    PLATFORMS,
    ATTR_PROFILE,
    DOMAIN,
    PANEL_URL_PATH,
    PROFILES,
    SERVICE_APPLY_PROFILE,
    SERVICE_BOOST,
    SERVICE_SET_HVAC_MODE,
    SERVICE_SET_SUMMER,
    SERVICE_SET_TEMPERATURE,
    SERVICE_SET_VACATION,
)
from .manager import ClimateManager
from .panel import async_apply_card, async_register_panel
from .websocket_api import async_rebind_subscriptions, async_register_websocket

_LOGGER = logging.getLogger(__name__)

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

TEMPERATURE_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTITY_ID): cv.entity_ids,
        vol.Required(ATTR_TEMPERATURE): vol.All(vol.Coerce(float), vol.Range(min=5, max=35)),  # also keeps nan and inf out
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

BOOST_SCHEMA = vol.Schema(
    {
        vol.Optional(ATTR_ENTITY_ID): cv.entity_ids,
        vol.Optional("duration"): vol.All(vol.Coerce(float), vol.Range(min=1, max=480)),
        vol.Optional(ATTR_TEMPERATURE): vol.All(vol.Coerce(float), vol.Range(min=5, max=35)),
    }
)

VACATION_SCHEMA = vol.Schema({vol.Required(ATTR_ENABLED): cv.boolean})


def _targets(manager: ClimateManager, call: ServiceCall) -> list[str]:
    """Return requested entities, restricted to the managed ones."""
    managed = manager.entities
    requested = call.data.get(ATTR_ENTITY_ID)
    if not requested:
        return managed
    return [e for e in requested if e in managed]


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Set up Climate Assistant."""
    manager = ClimateManager(hass, entry)
    hass.data.setdefault(DOMAIN, {})[entry.entry_id] = manager

    async def _set_temperature(call: ServiceCall) -> None:
        for entity_id in _targets(manager, call):
            await manager.async_set_target(entity_id, call.data[ATTR_TEMPERATURE])

    async def _set_hvac_mode(call: ServiceCall) -> None:
        for entity_id in _targets(manager, call):
            await manager.async_set_mode(entity_id, call.data[ATTR_HVAC_MODE])

    async def _apply_profile(call: ServiceCall) -> None:
        for entity_id in _targets(manager, call):
            await manager.async_apply_profile(entity_id, call.data[ATTR_PROFILE])

    hass.services.async_register(
        DOMAIN, SERVICE_SET_TEMPERATURE, _set_temperature, TEMPERATURE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_HVAC_MODE, _set_hvac_mode, HVAC_MODE_SCHEMA
    )
    hass.services.async_register(
        DOMAIN, SERVICE_APPLY_PROFILE, _apply_profile, PROFILE_SCHEMA
    )

    async def _boost(call: ServiceCall) -> None:
        for entity_id in _targets(manager, call):
            await manager.async_boost(entity_id, call.data.get("duration"), call.data.get(ATTR_TEMPERATURE))

    hass.services.async_register(DOMAIN, SERVICE_BOOST, _boost, BOOST_SCHEMA)

    async def _set_vacation(call: ServiceCall) -> None:
        await manager.async_set_vacation(call.data[ATTR_ENABLED])

    hass.services.async_register(
        DOMAIN, SERVICE_SET_VACATION, _set_vacation, VACATION_SCHEMA
    )

    async def _set_summer(call: ServiceCall) -> None:
        await manager.async_set_summer(call.data[ATTR_ENABLED])

    hass.services.async_register(
        DOMAIN, SERVICE_SET_SUMMER, _set_summer, VACATION_SCHEMA
    )

    async_register_websocket(hass)
    await async_register_panel(hass)
    try:
        await manager.async_start()
        await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    except Exception:
        await manager.async_stop()  # do not leave listeners and timers of a failed setup behind
        hass.data[DOMAIN].pop(entry.entry_id, None)
        await _async_remove_panel_and_services(hass)  # a retry (reload) must find the panel and the services as they were before
        raise
    async_rebind_subscriptions(hass, manager)  # panels that are open follow a reloaded integration

    heating_type = manager.heating.heating_type()

    async def _options_updated(hass: HomeAssistant, updated: ConfigEntry) -> None:
        if manager.heating.heating_type() != heating_type:
            hass.config_entries.async_schedule_reload(updated.entry_id)  # the sensor names depend on the generator type
            return
        await manager.async_reconfigure()

    entry.async_on_unload(entry.add_update_listener(_options_updated))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Unload Climate Assistant."""
    if not await hass.config_entries.async_unload_platforms(entry, PLATFORMS):
        return False  # still fully working: leave services, panel and manager alone
    await _async_remove_panel_and_services(hass)
    manager: ClimateManager = hass.data[DOMAIN].pop(entry.entry_id)
    await manager.async_stop()
    return True


async def _async_remove_panel_and_services(hass: HomeAssistant) -> None:
    """Take the services, the sidebar panel and the dashboard card back out."""
    for service in (
        SERVICE_SET_TEMPERATURE,
        SERVICE_SET_HVAC_MODE,
        SERVICE_APPLY_PROFILE,
        SERVICE_BOOST,
        SERVICE_SET_VACATION,
        SERVICE_SET_SUMMER,
    ):
        hass.services.async_remove(DOMAIN, service)
    from homeassistant.components import frontend

    try:
        frontend.async_remove_panel(hass, PANEL_URL_PATH)
    except Exception:  # noqa: BLE001 - not registered (the setup failed before it)
        pass
    await async_apply_card(hass, False)
