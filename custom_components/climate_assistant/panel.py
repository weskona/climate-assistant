"""The sidebar panel and the dashboard card: registration, the name in the sidebar and the card switch.

Settings that belong to the panel itself (not to the heating) live in their own small store: the name in the sidebar and
whether the panel may also be used as a dashboard card. Everything here is best effort: a failure is logged and the
integration goes on as without it.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN, PANEL_COMPONENT, PANEL_ICON, PANEL_TITLE, PANEL_URL_PATH, STATIC_URL, VERSION

_LOGGER = logging.getLogger(__name__)

CARD_FILE = "climate-assistant-card.js"
SETTINGS_KEY = f"{DOMAIN}.panel_settings"
TITLE_MAX = 40


def clean_title(value: Any) -> str:
    """The name in the sidebar: plain text, one line, at most TITLE_MAX characters; empty means the default."""
    return " ".join(str(value or "").split())[:TITLE_MAX]


def _store(hass: HomeAssistant) -> Store:
    return Store(hass, 1, SETTINGS_KEY)


async def async_get_settings(hass: HomeAssistant) -> dict[str, Any]:
    """The panel settings; everything is default (or off) until somebody changes it."""
    try:
        data = await _store(hass).async_load()
    except Exception as err:  # noqa: BLE001 - a broken file means "defaults"
        _LOGGER.warning("Climate Assistant: panel settings could not be read (%s)", err)
        data = None
    data = data if isinstance(data, dict) else {}
    return {"panel_title": clean_title(data.get("panel_title")), "dashboard_card": bool(data.get("dashboard_card"))}


async def async_save_settings(hass: HomeAssistant, settings: dict[str, Any]) -> None:
    await _store(hass).async_save({"panel_title": clean_title(settings.get("panel_title")), "dashboard_card": bool(settings.get("dashboard_card"))})


def _card_url() -> str:
    return f"{STATIC_URL}/{CARD_FILE}?v={VERSION}"


async def async_apply_card(hass: HomeAssistant, enabled: bool) -> None:
    """Load the dashboard card on every dashboard page (or stop doing so). Never raises."""
    state = hass.data.setdefault(DOMAIN, {})
    try:
        if enabled and not state.get("card_loaded"):
            frontend.add_extra_js_url(hass, _card_url())
            state["card_loaded"] = True
        elif not enabled and state.get("card_loaded"):
            frontend.remove_extra_js_url(hass, _card_url())
            state["card_loaded"] = False
    except Exception as err:  # noqa: BLE001 - the card must never break the integration
        _LOGGER.warning("Climate Assistant: the dashboard card could not be switched (%s)", err)


async def async_register_panel(hass: HomeAssistant, *, rename: bool = False) -> None:
    """Serve the frontend and register the sidebar panel under the chosen name (or rename it)."""
    state = hass.data.setdefault(DOMAIN, {})
    if not state.get("static_registered"):
        await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "frontend"), cache_headers=False)])
        state["static_registered"] = True
    settings = await async_get_settings(hass)
    if rename:
        frontend.async_remove_panel(hass, PANEL_URL_PATH, warn_if_unknown=False)
    for name in dict.fromkeys((settings["panel_title"] or PANEL_TITLE, PANEL_TITLE)):
        try:
            await panel_custom.async_register_panel(
                hass,
                webcomponent_name=PANEL_COMPONENT,
                frontend_url_path=PANEL_URL_PATH,
                module_url=f"{STATIC_URL}/climate-assistant-panel.js?v={VERSION}",
                sidebar_title=name,
                sidebar_icon=PANEL_ICON,
                require_admin=False,
                config={},
            )
            break
        except Exception:  # noqa: BLE001 - after a rename the panel must not vanish: fall back to the default name
            if not rename or name == PANEL_TITLE:
                raise
            _LOGGER.warning("Climate Assistant: the sidebar entry could not be renamed, using the default name")
    await async_apply_card(hass, settings["dashboard_card"])
