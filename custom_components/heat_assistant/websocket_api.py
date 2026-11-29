"""Websocket API used by the Heat Assistant panel."""

from __future__ import annotations

import voluptuous as vol
from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback

from .const import CONF_ENTITIES, CONF_PROFILES, DEFAULT_PROFILES, DOMAIN


@callback
def async_register_websocket(hass: HomeAssistant) -> None:
    """Register websocket commands (idempotent)."""
    if hass.data[DOMAIN].get("ws_registered"):
        return
    websocket_api.async_register_command(hass, ws_get_config)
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
