"""Setting up and unloading the integration (services and panel registration)."""
from __future__ import annotations

import importlib.util
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import pytest

from custom_components.climate_assistant.const import DOMAIN, SERVICE_SET_TEMPERATURE

from .conftest import TRV


@pytest.fixture
def integration():
    path = Path(__file__).parent.parent / "custom_components" / "climate_assistant" / "__init__.py"
    spec = importlib.util.spec_from_file_location("custom_components.climate_assistant.real_init", path, submodule_search_locations=None)
    mod = importlib.util.module_from_spec(spec)
    mod.__package__ = "custom_components.climate_assistant"  # so that the relative imports work
    spec.loader.exec_module(mod)
    return mod


async def test_setup_registers_services_and_unload_removes_them(hass, integration, monkeypatch):
    monkeypatch.setattr(integration, "async_register_websocket", lambda hass: None)
    monkeypatch.setattr(integration, "_async_register_panel", AsyncMock())
    entry = MagicMock()
    entry.entry_id = "abc"
    entry.options = {"entities": [TRV], "profiles": {}, "devices": {}, "schedules": []}
    hass.config_entries.async_forward_entry_setups = AsyncMock()
    hass.config_entries.async_unload_platforms = AsyncMock(return_value=True)
    from homeassistant.components import frontend
    monkeypatch.setattr(frontend, "async_remove_panel", lambda *a, **k: None)

    assert await integration.async_setup_entry(hass, entry)
    assert hass.services.has_service(DOMAIN, SERVICE_SET_TEMPERATURE)
    manager = hass.data[DOMAIN]["abc"]
    assert integration._targets(manager, SimpleNamespace(data={})) == [TRV]
    assert integration._targets(manager, SimpleNamespace(data={"entity_id": [TRV, "climate.other"]})) == [TRV]

    assert await integration.async_unload_entry(hass, entry)
    assert not hass.services.has_service(DOMAIN, SERVICE_SET_TEMPERATURE) and "abc" not in hass.data[DOMAIN]


async def test_a_failed_unload_of_the_platforms_changes_nothing(hass, integration):
    hass.config_entries.async_unload_platforms = AsyncMock(return_value=False)
    assert not await integration.async_unload_entry(hass, MagicMock())
