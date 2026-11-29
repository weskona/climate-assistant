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
from homeassistant.core import callback
from homeassistant.helpers import selector

from .const import (
    CONF_ENTITIES,
    CONF_PROFILES,
    DEFAULT_PROFILES,
    DOMAIN,
    PROFILE_AWAY,
    PROFILE_COMFORT,
    PROFILE_ECO,
)


def _schema(entities: list[str], profiles: dict[str, float]) -> vol.Schema:
    temp = selector.NumberSelector(
        selector.NumberSelectorConfig(
            min=5, max=30, step=0.5, unit_of_measurement="°C",
            mode=selector.NumberSelectorMode.BOX,
        )
    )
    return vol.Schema(
        {
            vol.Required(CONF_ENTITIES, default=entities): selector.EntitySelector(
                selector.EntitySelectorConfig(domain="climate", multiple=True)
            ),
            vol.Required(PROFILE_COMFORT, default=profiles[PROFILE_COMFORT]): temp,
            vol.Required(PROFILE_ECO, default=profiles[PROFILE_ECO]): temp,
            vol.Required(PROFILE_AWAY, default=profiles[PROFILE_AWAY]): temp,
        }
    )


def _to_options(
    user_input: dict[str, Any], existing: dict[str, Any] | None = None
) -> dict[str, Any]:
    return {
        **(existing or {}),
        CONF_ENTITIES: user_input[CONF_ENTITIES],
        CONF_PROFILES: {
            p: float(user_input[p])
            for p in (PROFILE_COMFORT, PROFILE_ECO, PROFILE_AWAY)
        },
    }


class HeatAssistantConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the initial setup."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                title="Climate Assistant", data={}, options=_to_options(user_input)
            )
        all_climate = self.hass.states.async_entity_ids("climate")
        return self.async_show_form(
            step_id="user", data_schema=_schema(all_climate, DEFAULT_PROFILES)
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return HeatAssistantOptionsFlow()


class HeatAssistantOptionsFlow(OptionsFlow):
    """Edit entities and profiles."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        if user_input is not None:
            return self.async_create_entry(
                data=_to_options(user_input, dict(self.config_entry.options))
            )
        opts = self.config_entry.options
        profiles = {**DEFAULT_PROFILES, **opts.get(CONF_PROFILES, {})}
        return self.async_show_form(
            step_id="init",
            data_schema=_schema(list(opts.get(CONF_ENTITIES, [])), profiles),
        )
