"""Config flow for Climate Assistant."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .const import (
    CONF_ENTITIES,
    CONF_PROFILES,
    DEFAULT_PROFILES,
    DOMAIN,
    LEGACY_DOMAIN,
    PANEL_URL_PATH,
    PROFILE_AWAY,
    PROFILE_COMFORT,
    PROFILE_ECO,
)


def legacy_options(hass: HomeAssistant) -> dict[str, Any] | None:
    """Options of an entry from before the rename (it stays in the registry even if its code is gone)."""
    entries = hass.config_entries.async_entries(LEGACY_DOMAIN)
    return dict(entries[0].options) if entries else None


def _schema(entities: list[str]) -> vol.Schema:
    """One field: the thermostats. Everything else (profile temperatures, plans, windows, shutters ...) is set in the panel."""
    return vol.Schema(
        {
            vol.Required(CONF_ENTITIES, default=entities): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="climate", multiple=True)
            ),
        }
    )


def _to_options(
    user_input: dict[str, Any], existing: dict[str, Any] | None = None
) -> dict[str, Any]:
    """The chosen thermostats; profile temperatures only if the input has them (older forms did), else the existing or the defaults."""
    profiles = {**DEFAULT_PROFILES, **((existing or {}).get(CONF_PROFILES) or {})}
    for profile in (PROFILE_COMFORT, PROFILE_ECO, PROFILE_AWAY):
        if profile in user_input:
            profiles[profile] = float(user_input[profile])
    return {
        **(existing or {}),
        CONF_ENTITIES: list(user_input[CONF_ENTITIES]),
        CONF_PROFILES: profiles,
    }


class ClimateAssistantConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the initial setup."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        legacy = legacy_options(self.hass)  # settings of the pre-rename installation, if any
        errors: dict[str, str] = {}
        if user_input is not None:
            if user_input.get(CONF_ENTITIES):
                # devices, schedules and plan temperatures are carried over from the old entry
                return self.async_create_entry(
                    title="Climate Assistant", data={}, options=_to_options(user_input, legacy)
                )
            errors[CONF_ENTITIES] = "no_device"
        entities = list(user_input[CONF_ENTITIES]) if user_input else (list(legacy.get(CONF_ENTITIES, [])) if legacy else [])
        return self.async_show_form(
            step_id="user",
            data_schema=_schema(entities),
            errors=errors,
            description_placeholders={"panel": f"/{PANEL_URL_PATH}"},
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return ClimateAssistantOptionsFlow()


class ClimateAssistantOptionsFlow(OptionsFlow):
    """Add or remove thermostats; everything else is in the panel."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            if user_input.get(CONF_ENTITIES):
                return self.async_create_entry(
                    data=_to_options(user_input, dict(self.config_entry.options))
                )
            errors[CONF_ENTITIES] = "no_device"
        opts = self.config_entry.options
        entities = list(user_input[CONF_ENTITIES]) if user_input else list(opts.get(CONF_ENTITIES, []))
        return self.async_show_form(
            step_id="init",
            data_schema=_schema(entities),
            errors=errors,
            description_placeholders={"panel": f"/{PANEL_URL_PATH}"},
        )
