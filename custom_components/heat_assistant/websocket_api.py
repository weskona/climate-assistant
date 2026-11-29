"""Websocket API used by the Heat Assistant panel."""

from __future__ import annotations

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv

from .const import CONF_ENTITIES, CONF_PROFILES, DEFAULT_PROFILES, DOMAIN, PROFILES


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    """Register websocket commands (idempotent)."""
    if hass.data[DOMAIN].get("ws_registered"):
        return
    websocket_api.async_register_command(hass, ws_get_config)
    websocket_api.async_register_command(hass, ws_set_config)
    hass.data[DOMAIN]["ws_registered"] = True


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/get_config"})
@callback
def ws_get_config(hass: HomeAssistant, connection, msg) -> None:
    """Return managed entities and temperature profiles."""
    entries = [
        e for e in hass.config_entries.async_entries(DOMAIN) if e.options is not None
    ]
    if not entries:
        connection.send_result(msg["id"], {"entities": [], "profiles": DEFAULT_PROFILES})
        return
    options = entries[0].options
    connection.send_result(
        msg["id"],
        {
            "entities": options.get(CONF_ENTITIES, []),
            "profiles": {**DEFAULT_PROFILES, **options.get(CONF_PROFILES, {})},
        },
    )


def _climate_id(value):
    value = cv.entity_id(value)
    if not value.startswith("climate."):
        raise vol.Invalid("not a climate entity")
    return value


_TEMP = vol.All(vol.Coerce(float), vol.Range(min=5, max=35))


@websocket_api.require_admin
@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_config",
        vol.Required("entities"): [_climate_id],
        vol.Required("profiles"): vol.Schema({vol.In(PROFILES): _TEMP}),
    }
)
@callback
def ws_set_config(hass: HomeAssistant, connection, msg) -> None:
    """Save managed entities and profiles (admin only)."""
    entries = hass.config_entries.async_entries(DOMAIN)
    if not entries:
        connection.send_error(msg["id"], "not_found", "Heat Assistant is not set up")
        return
    entities = list(dict.fromkeys(msg["entities"]))
    profiles = {**DEFAULT_PROFILES, **msg["profiles"]}
    hass.config_entries.async_update_entry(
        entries[0], options={CONF_ENTITIES: entities, CONF_PROFILES: profiles}
    )
    connection.send_result(msg["id"], {"entities": entities, "profiles": profiles})
