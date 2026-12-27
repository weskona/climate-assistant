"""Electric floor heating: plan, presence, PV surplus, climate and switch control."""

from __future__ import annotations

from datetime import datetime

from homeassistant.util import dt as dt_util

from .conftest import TRV, trv_state

FLOOR_C = "climate.floor"
SW = "switch.floor_relay"
SENSOR = "sensor.floor_temp"
PV = "sensor.pv_surplus"
PERSON = "person.anna"


def _plan(entries):
    return {"id": "pl", "name": "Floor", "enabled": True, "kind": "heating", "entities": [], "entries": entries}


def _noon():
    return datetime(2026, 12, 16, 12, 0, tzinfo=dt_util.DEFAULT_TIME_ZONE)  # a Wednesday


async def _calls(hass):
    sent = []

    async def svc(call):
        sent.append((call.domain, call.service, dict(call.data)))
        if call.service in ("turn_on", "turn_off"):
            hass.states.async_set(call.data["entity_id"], "on" if call.service == "turn_on" else "off")

    for domain, service in (("switch", "turn_on"), ("switch", "turn_off"), ("climate", "set_temperature"), ("climate", "set_hvac_mode")):
        hass.services.async_register(domain, service, svc)
    return sent


async def test_a_switch_is_controlled_two_point_with_its_plan_and_presence(hass, make_manager):
    trv_state(hass, "heat", target=21)
    sent = await _calls(hass)
    heater = {"id": "f1", "name": "Bath", "entity": SW, "sensor": SENSOR, "target": 24, "setback": 18, "hysteresis": 1, "schedule": "pl", "presence": [PERSON]}
    plan = _plan([{"days": [2], "start": "08:00", "end": "20:00"}])
    manager = await make_manager({"electric_heaters": [heater], "schedules": [plan]})
    hass.states.async_set(SW, "off")
    hass.states.async_set(PERSON, "home")
    hass.states.async_set(SENSOR, "22.0")
    await manager.electric.async_evaluate(_noon())
    assert sent[-1][:2] == ("switch", "turn_on") and manager.electric.status()[0]["reason"] == "window" and manager.electric.status()[0]["wish"] == 24
    # warm enough: off, but not within five minutes of the last change
    hass.states.async_set(SENSOR, "25.0")
    sent.clear()
    await manager.electric.async_evaluate(_noon())
    assert sent == []
    manager.electric._switched.clear()
    await manager.electric.async_evaluate(_noon())
    assert sent[-1][:2] == ("switch", "turn_off")
    # nobody home: the setback
    hass.states.async_set(PERSON, "not_home")
    hass.states.async_set(SENSOR, "17.0")
    manager.electric._switched.clear()
    await manager.electric.async_evaluate(_noon())
    assert manager.electric.status()[0]["reason"] == "away" and manager.electric.status()[0]["wish"] == 18
    # outside the window (evening)
    hass.states.async_set(PERSON, "home")
    await manager.electric.async_evaluate(datetime(2026, 12, 16, 22, 0, tzinfo=dt_util.DEFAULT_TIME_ZONE))
    assert manager.electric.status()[0]["reason"] == "outside"
    # a silent sensor: off
    hass.states.async_set(SW, "on")
    hass.states.async_set(SENSOR, "unavailable")
    await manager.electric.async_evaluate(_noon())
    assert sent[-1][:2] == ("switch", "turn_off") and manager.electric.status()[0]["reason"] == "no_sensor"


async def test_pv_surplus_raises_the_target_and_a_climate_entity_gets_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    sent = await _calls(hass)
    heater = {"id": "f2", "entity": FLOOR_C, "target": 22, "setback": 17, "pv_sensor": PV, "pv_min": 1500, "pv_delta": 2}
    manager = await make_manager({"electric_heaters": [heater]})
    hass.states.async_set(FLOOR_C, "off", {"hvac_modes": ["off", "heat"], "temperature": 17, "current_temperature": 20})
    hass.states.async_set(PV, "2000")
    await manager.electric.async_evaluate(_noon())
    assert ("climate", "set_hvac_mode", {"entity_id": FLOOR_C, "hvac_mode": "heat"}) in sent
    assert ("climate", "set_temperature", {"entity_id": FLOOR_C, "temperature": 24.0}) in sent and manager.electric.status()[0]["reason"] == "pv"
    hass.states.async_set(PV, "1300")  # still on: 20 % below the limit is the way off
    await manager.electric.async_evaluate(_noon())
    assert manager.electric.status()[0]["wish"] == 24
    hass.states.async_set(PV, "1000")
    await manager.electric.async_evaluate(_noon())
    assert manager.electric.status()[0]["wish"] == 22
    # summer mode: off
    await manager.async_set_summer(True)
    hass.states.async_set(FLOOR_C, "heat", {"hvac_modes": ["off", "heat"], "temperature": 22})
    sent.clear()
    await manager.electric.async_evaluate(_noon())
    assert ("climate", "set_hvac_mode", {"entity_id": FLOOR_C, "hvac_mode": "off"}) in sent
    # a thermostat that the house manages is left to its own plans; a missing device is reported
    manager.options["electric_heaters"] = [{"id": "f3", "entity": TRV}, {"id": "f4", "entity": "switch.nowhere"}, {"id": "f5", "entity": "light.x"}]
    hass.states.async_set("light.x", "on")
    await manager.electric.async_evaluate(_noon())
    assert [s["reason"] for s in manager.electric.status()] == ["managed", "unavailable", "unsupported"]
    assert manager.snapshot()["electric"] == manager.electric.status()


async def test_switching_and_a_new_reason_are_written_to_the_log(hass, make_manager):
    trv_state(hass, "heat", target=21)
    await _calls(hass)
    heater = {"id": "f1", "name": "Bath", "entity": SW, "sensor": SENSOR, "target": 24, "setback": 18, "hysteresis": 1, "presence": [PERSON]}
    manager = await make_manager({"electric_heaters": [heater]})
    hass.states.async_set(SW, "off")
    hass.states.async_set(PERSON, "home")
    hass.states.async_set(SENSOR, "22.0")
    await manager.electric.async_evaluate(_noon())
    kinds = lambda: [e["kind"] for e in manager.log if e["kind"].startswith("electric")]  # noqa: E731
    assert kinds() == []  # the first look only sets the baseline
    hass.states.async_set(SENSOR, "25.0")
    manager.electric._switched.clear()
    await manager.electric.async_evaluate(_noon())
    assert kinds() == ["electric_off"]
    hass.states.async_set(PERSON, "not_home")
    await manager.electric.async_evaluate(_noon())
    assert kinds() == ["electric_off", "electric_mode"] and manager.log[-1]["data"]["reason_key"] == "away"


async def test_a_climate_that_rounds_to_its_step_is_not_set_again_every_minute(hass, make_manager):
    trv_state(hass, "heat", target=21)
    sent = await _calls(hass)
    manager = await make_manager({"electric_heaters": [{"id": "f2", "entity": FLOOR_C, "target": 21.3, "setback": 17}]})
    hass.states.async_set(FLOOR_C, "heat", {"hvac_modes": ["off", "heat"], "temperature": 21.5, "target_temp_step": 0.5, "current_temperature": 20})
    await manager.electric.async_evaluate(_noon())
    assert not [s for s in sent if s[1] == "set_temperature"]  # 21.5 is what 21.3 becomes on this device
