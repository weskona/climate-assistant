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
    monkeypatch.setattr(integration, "async_register_panel", AsyncMock())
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


async def test_the_services_reach_only_managed_thermostats(hass, integration, monkeypatch):
    from .conftest import trv_state

    monkeypatch.setattr(integration, "async_register_websocket", lambda hass: None)
    monkeypatch.setattr(integration, "async_register_panel", AsyncMock())
    hass.config_entries.async_forward_entry_setups = AsyncMock()
    entry = MagicMock()
    entry.entry_id = "abc"
    entry.options = {"entities": [TRV], "profiles": {}, "devices": {}, "schedules": []}
    trv_state(hass, "heat", target=21, cur=20.0)
    assert await integration.async_setup_entry(hass, entry)
    manager = hass.data[DOMAIN]["abc"]

    await hass.services.async_call(DOMAIN, "set_temperature", {"temperature": 22.5, "entity_id": [TRV, "climate.stranger"]}, blocking=True)
    assert hass.states.get(TRV).attributes["temperature"] == 22.5
    await hass.services.async_call(DOMAIN, "set_hvac_mode", {"hvac_mode": "auto"}, blocking=True)
    assert hass.states.get(TRV).state == "auto"
    await hass.services.async_call(DOMAIN, "apply_profile", {"profile": "eco"}, blocking=True)
    assert hass.states.get(TRV).attributes["temperature"] == manager.profiles()["eco"]
    await hass.services.async_call(DOMAIN, "boost", {"duration": 15, "temperature": 24}, blocking=True)
    assert hass.states.get(TRV).attributes["temperature"] == 24 and manager._data["boost"][TRV]["prev"] is not None
    await hass.services.async_call(DOMAIN, "set_vacation", {"enabled": True}, blocking=True)
    assert manager.vacation is True
    await hass.services.async_call(DOMAIN, "set_summer_mode", {"enabled": True}, blocking=True)
    await manager.async_stop()


async def test_a_failed_setup_takes_the_services_and_the_panel_back_so_a_retry_can_succeed(hass, integration, monkeypatch):
    from homeassistant.components import frontend

    removed = []
    monkeypatch.setattr(integration, "async_register_websocket", lambda hass: None)
    monkeypatch.setattr(integration, "async_register_panel", AsyncMock())
    monkeypatch.setattr(frontend, "async_remove_panel", lambda *a, **k: removed.append(a))
    hass.config_entries.async_forward_entry_setups = AsyncMock(side_effect=RuntimeError("platform broke"))
    entry = MagicMock()
    entry.entry_id = "abc"
    entry.options = {"entities": [TRV], "profiles": {}, "devices": {}, "schedules": []}
    with pytest.raises(RuntimeError):
        await integration.async_setup_entry(hass, entry)
    assert not hass.services.has_service(DOMAIN, SERVICE_SET_TEMPERATURE) and removed and "abc" not in hass.data[DOMAIN]
    hass.config_entries.async_forward_entry_setups = AsyncMock()
    assert await integration.async_setup_entry(hass, entry)  # the retry works


async def test_the_set_temperature_service_refuses_nan_inf_and_absurd_values(hass, integration, monkeypatch):
    import voluptuous as vol

    for bad in (float("nan"), float("inf"), 99, 1):
        with pytest.raises(vol.Invalid):
            integration.TEMPERATURE_SCHEMA({"temperature": bad})
    assert integration.TEMPERATURE_SCHEMA({"temperature": "21.5"})["temperature"] == 21.5
