"""Contacts that report a tilt angle (0 = closed, e.g. 10 = tilted) next to plain binary sensors."""
from __future__ import annotations

from types import SimpleNamespace

import pytest

from custom_components.climate_assistant.contacts import contact_open, is_tilt_sensor

from .conftest import TRV, trv_state
from .test_covers import COVER, cover_calls, cover_state, manager_with  # noqa: F401

TILT = "sensor.fenster_neigung"


def state(value):
    return SimpleNamespace(state=value)


@pytest.mark.parametrize(
    "value, expected",
    [("0", False), ("0.0", False), ("10", True), ("10.5", True), ("90", True), ("on", True), ("off", False),
     ("tilted", True), ("Open", True), ("closed", False), ("unavailable", None), ("unknown", None), ("foo", None), ("", None)],
)
def test_contact_open_understands_binary_and_angle_states(value, expected):
    assert contact_open(state(value)) is expected


def test_contact_open_threshold_ignores_small_values():
    assert contact_open(state("2"), threshold=3) is False
    assert contact_open(state("4"), threshold=3) is True
    assert contact_open(None) is None


@pytest.mark.parametrize(
    "domain, text, unit, expected",
    [("sensor", "sensor.wz_fenster_tilt", None, True), ("sensor", "sensor.fenster_neigung", None, True), ("sensor", "sensor.x Kippwinkel", "°", True),
     ("sensor", "sensor.fenster_angle", "°", True), ("sensor", "sensor.fenster_angle", None, False), ("sensor", "sensor.temperatur", "°C", False),
     ("binary_sensor", "binary_sensor.fenster_tilt", None, False), ("sensor", "sensor.trv_valve_angle", None, False)],
)
def test_tilt_sensors_are_recognised_by_name(domain, text, unit, expected):
    assert is_tilt_sensor(domain, text, unit) is expected


async def test_tilted_window_pauses_the_thermostat_and_closing_resumes_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(TILT, "0")
    options = {"entities": [TRV], "devices": {TRV: {"window_sensors": [TILT], "window_open_delay": 0, "window_close_delay": 0}}}
    manager = await make_manager(options)
    assert manager.window_open(TRV) is False
    hass.states.async_set(TILT, "10")  # tilted
    await hass.async_block_till_done()
    assert manager.window_open(TRV) is True and manager._data["devices"][TRV]["paused"] is True
    assert "window_open" in [e["kind"] for e in manager.log]
    hass.states.async_set(TILT, "0")
    await hass.async_block_till_done()
    assert manager.window_open(TRV) is False and not manager._data["devices"][TRV]["paused"]
    assert [e["kind"] for e in manager.log if e["kind"].startswith("window_")] == ["window_open", "window_closed"]


async def test_tilt_threshold_option(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(TILT, "2")
    options = {"entities": [TRV], "tilt_threshold": 3, "devices": {TRV: {"window_sensors": [TILT]}}}
    manager = await make_manager(options, start=False)
    assert manager.window_open(TRV) is False  # sensor noise below the threshold
    hass.states.async_set(TILT, "5")
    assert manager.window_open(TRV) is True


async def test_tilt_sensor_in_the_area_counts_as_a_contact(hass, make_manager):
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Bad")
    trv = registry.async_get_or_create("climate", "test", "t1", suggested_object_id="bad_trv").entity_id
    tilt = registry.async_get_or_create("sensor", "test", "t2", suggested_object_id="bad_fenster_neigung").entity_id
    temp = registry.async_get_or_create("sensor", "test", "t3", suggested_object_id="bad_temperatur", unit_of_measurement="°C").entity_id
    for entity in (trv, tilt, temp):
        registry.async_update_entity(entity, area_id=room.id)
    trv_state(hass, "heat", target=21, entity_id=trv)
    hass.states.async_set(tilt, "0")
    manager = await make_manager({"entities": [trv]})
    assert manager.area_contacts(trv) == [tilt]  # the temperature sensor is not a contact


async def test_shutter_goes_to_the_ventilation_position_when_the_window_is_tilted(hass, make_manager, cover_calls):  # noqa: F811
    cover_state(hass, 0)
    hass.states.async_set(TILT, "0")
    manager = await manager_with(hass, make_manager, cover={"vent_position": 30, "contacts": [TILT]})
    hass.states.async_set(TILT, "10")
    await manager.covers.async_contacts_changed()
    assert hass.states.get(COVER).attributes["current_position"] == 30
    hass.states.async_set(TILT, "0")
    await manager.covers.async_contacts_changed()
    await manager.covers._async_end_vent(COVER)
    assert hass.states.get(COVER).attributes["current_position"] == 0


async def test_ignored_contacts_are_not_picked_up_for_the_room_but_still_work_when_chosen_by_hand(hass, make_manager):
    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Flur")
    trv = registry.async_get_or_create("climate", "test", "i1", suggested_object_id="flur_trv").entity_id
    window = registry.async_get_or_create("binary_sensor", "test", "i2", suggested_object_id="flur_fenster", original_device_class="window").entity_id
    door = registry.async_get_or_create("binary_sensor", "test", "i3", suggested_object_id="haustuer", original_device_class="door").entity_id
    for entity in (trv, window, door):
        registry.async_update_entity(entity, area_id=room.id)
    trv_state(hass, "heat", target=21, entity_id=trv)
    hass.states.async_set(window, "off")
    hass.states.async_set(door, "off")
    manager = await make_manager({"entities": [trv]})
    assert manager.area_contacts(trv) == sorted([window, door])
    manager.entry.options["ignored_contacts"] = [door]  # the front door should not stop the heating
    await manager.async_reconfigure()
    assert manager.area_contacts(trv) == [window]
    manager.entry.options["devices"] = {trv: {"window_sensors": [door]}}  # ...unless somebody chooses it for this device
    assert door in manager.window_sensors(trv)
