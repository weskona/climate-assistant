"""Fixtures: a bare Home Assistant core with fake climate services."""
from __future__ import annotations

from types import SimpleNamespace

import sys
import types
from pathlib import Path

import pytest

pytest.importorskip("homeassistant")

# Load the integration's modules without running its __init__ (which pulls in the
# whole HTTP/frontend stack); the tests only need the manager and constants.
_ROOT = Path(__file__).parent.parent / "custom_components"
for _name, _path in (
    ("custom_components", _ROOT),
    ("custom_components.climate_assistant", _ROOT / "climate_assistant"),
):
    _pkg = types.ModuleType(_name)
    _pkg.__path__ = [str(_path)]
    sys.modules.setdefault(_name, _pkg)

from homeassistant.core import CoreState, HomeAssistant  # noqa: E402
from homeassistant.helpers.storage import Store  # noqa: E402

from custom_components.climate_assistant.const import STORAGE_KEY, STORAGE_VERSION  # noqa: E402
from custom_components.climate_assistant.manager import ClimateManager  # noqa: E402

TRV = "climate.trv"
WINDOW = "binary_sensor.window"
EXT = "sensor.room_temp"


def trv_state(hass, state="heat", cur=20.0, target=21.0, modes=("off", "heat", "auto"), entity_id=TRV):
    hass.states.async_set(
        entity_id,
        state,
        {
            "hvac_modes": list(modes),
            "current_temperature": cur,
            "temperature": target,
            "min_temp": 5,
            "max_temp": 30,
            "target_temp_step": 0.5,
        },
    )


@pytest.fixture
async def hass(tmp_path):
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import device_registry as dr
    from homeassistant.helpers import entity_registry as er

    hass = HomeAssistant(str(tmp_path))
    hass.set_state(CoreState.running)
    from homeassistant import config_entries

    hass.config_entries = config_entries.ConfigEntries(hass, {})  # the registries wait for it (HA 2026.11)
    await hass.config_entries.async_initialize()
    if hasattr(dr, "async_setup"):  # newer HA: the device registry is created first, the entity registry needs it
        dr.async_setup(hass)
    await dr.async_load(hass)
    await er.async_load(hass)
    await ar.async_load(hass)
    calls: list[tuple[str, dict]] = []

    async def set_temperature(call):
        calls.append(("set_temperature", dict(call.data)))
        entity_id = call.data["entity_id"]
        cur = hass.states.get(entity_id)
        hass.states.async_set(entity_id, cur.state, {**cur.attributes, "temperature": call.data["temperature"]})

    async def set_hvac_mode(call):
        calls.append(("set_hvac_mode", dict(call.data)))
        entity_id = call.data["entity_id"]
        cur = hass.states.get(entity_id)
        hass.states.async_set(entity_id, call.data["hvac_mode"], dict(cur.attributes))

    hass.services.async_register("climate", "set_temperature", set_temperature)
    hass.services.async_register("climate", "set_hvac_mode", set_hvac_mode)
    hass.calls = calls
    yield hass
    await hass.async_stop(force=True)


@pytest.fixture
def make_manager(hass):
    async def _make(options=None, stored=None, start=True):
        if stored is not None:
            await Store(hass, STORAGE_VERSION, STORAGE_KEY).async_save(stored)
        entry = SimpleNamespace(
            options={"entities": [TRV], "profiles": {}, "devices": {}, "schedules": [], **(options or {})}
        )
        manager = ClimateManager(hass, entry)
        if start:
            await manager.async_start()
            await hass.async_block_till_done()
        return manager

    return _make
