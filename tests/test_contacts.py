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


async def test_tilt_sensor_counts_only_as_part_of_a_window_contact_device(hass, make_manager):
    from unittest.mock import patch

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Bad")

    def register(domain, uid, name, device=None, area=None, device_class=None, unit=None):
        entry = registry.async_get_or_create(
            domain, "test", uid, suggested_object_id=name, device_id=device, original_device_class=device_class, unit_of_measurement=unit)
        if area:
            registry.async_update_entity(entry.entity_id, area_id=area.id)
        return entry.entity_id

    with patch.object(er, "_validate_item", lambda *a, **k: None):
        trv = register("climate", "t1", "bad_trv", area=room)
        window = register("binary_sensor", "w1", "bad_fenster", device="win1", area=room, device_class="window")  # 1. the contact
        angle = register("sensor", "w2", "bad_fenster_winkel", device="win1", unit="°")  # its tilt angle: no area of its own
        battery = register("sensor", "w3", "bad_fenster_batterie", device="win1", unit="%")
        temperature = register("sensor", "w4", "bad_fenster_temperatur", device="win1", unit="°C")
        loose = register("sensor", "x1", "bad_neigung", area=room, unit="°")  # a tilt sensor without such a device
        other = register("sensor", "y1", "kippfenster_neigung", device="other", area=room, unit="°")  # a device without a contact
    for entity in (trv, window, angle, battery, temperature, loose, other):
        hass.states.async_set(entity, "0")
    trv_state(hass, "heat", target=21, entity_id=trv)
    manager = await make_manager({"entities": [trv]})
    assert manager.area_contacts(trv) == sorted([window, angle])
    assert battery not in manager.area_contacts(trv) and temperature not in manager.area_contacts(trv)
    assert loose not in manager.area_contacts(trv) and other not in manager.area_contacts(trv)


async def test_the_area_of_a_contact_device_is_only_used_after_the_device_class_matched(hass, make_manager):
    from unittest.mock import patch

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Flur")
    with patch.object(er, "_validate_item", lambda *a, **k: None):
        trv = registry.async_get_or_create("climate", "test", "f1", suggested_object_id="flur_trv").entity_id
        sensor = registry.async_get_or_create("binary_sensor", "test", "f2", suggested_object_id="flur_bewegung", device_id="pir",
                                               original_device_class="motion").entity_id
        angle = registry.async_get_or_create("sensor", "test", "f3", suggested_object_id="flur_pir_winkel", device_id="pir",
                                              unit_of_measurement="°").entity_id
    for entity in (trv, sensor, angle):
        registry.async_update_entity(entity, area_id=room.id)
    trv_state(hass, "heat", target=21, entity_id=trv)
    manager = await make_manager({"entities": [trv]})
    assert manager.area_contacts(trv) == []  # a motion sensor with an angle is no window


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


async def test_ignoring_a_contact_also_ignores_the_tilt_angle_of_its_device(hass, make_manager):
    from unittest.mock import patch

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Keller")
    with patch.object(er, "_validate_item", lambda *a, **k: None):
        trv = registry.async_get_or_create("climate", "test", "k1", suggested_object_id="keller_trv").entity_id
        window = registry.async_get_or_create("binary_sensor", "test", "k2", suggested_object_id="keller_fenster", device_id="kw",
                                               original_device_class="window").entity_id
        angle = registry.async_get_or_create("sensor", "test", "k3", suggested_object_id="keller_fenster_winkel", device_id="kw",
                                              unit_of_measurement="°").entity_id
    registry.async_update_entity(trv, area_id=room.id)
    registry.async_update_entity(window, area_id=room.id)
    trv_state(hass, "heat", target=21, entity_id=trv)
    manager = await make_manager({"entities": [trv]})
    assert manager.area_contacts(trv) == sorted([window, angle])
    manager.entry.options["ignored_contacts"] = [window]
    await manager.async_reconfigure()
    assert manager.area_contacts(trv) == []


# --------------------------------------------------- open / tilted window counters
def _window_setup(hass):
    """Three window devices in one room: one with a tilt angle, two plain; plus a door, a window without an area."""
    from unittest.mock import patch

    from homeassistant.helpers import area_registry as ar
    from homeassistant.helpers import entity_registry as er

    registry, areas = er.async_get(hass), ar.async_get(hass)
    room = areas.async_create("Wohnzimmer")
    out = {}

    def register(key, domain, uid, name, device=None, area=room, device_class=None, unit=None):
        entry = registry.async_get_or_create(domain, "test", uid, suggested_object_id=name, device_id=device,
                                             original_device_class=device_class, unit_of_measurement=unit)
        if area:
            registry.async_update_entity(entry.entity_id, area_id=area.id)
        out[key] = entry.entity_id

    with patch.object(er, "_validate_item", lambda *a, **k: None):
        register("trv", "climate", "c1", "wz_trv")
        register("tilt_contact", "binary_sensor", "a1", "fenster_kipp", device="d1", device_class="window")
        register("tilt_angle", "sensor", "a2", "fenster_kipp_winkel", device="d1", area=None, unit="°")
        register("plain1", "binary_sensor", "b1", "fenster_links", device="d2", device_class="window")
        register("plain2", "binary_sensor", "c2", "fenster_rechts", device="d3", device_class="opening")
        register("door", "binary_sensor", "e1", "terrassentuer", device="d4", device_class="door")
        register("no_area", "binary_sensor", "f1", "fenster_keller", device="d5", area=None, device_class="window")
    for key in ("tilt_contact", "plain1", "plain2", "door", "no_area"):
        hass.states.async_set(out[key], "off")
    hass.states.async_set(out["tilt_angle"], "0")
    trv_state(hass, "heat", target=21, entity_id=out["trv"])
    return out


async def test_window_counters_count_every_window_device_once(hass, make_manager):
    ids = _window_setup(hass)
    manager = await make_manager({"entities": [ids["trv"]]})
    assert manager.window_status() == {"open": [], "tilted": []}
    hass.states.async_set(ids["tilt_contact"], "on")  # opened wide: the angle is still 0
    hass.states.async_set(ids["plain1"], "on")
    assert manager.window_status()["open"] == sorted([ids["tilt_contact"], ids["plain1"]]) and manager.window_status()["tilted"] == []
    hass.states.async_set(ids["tilt_angle"], "10")  # now tilted: the same device counts as tilted, not as open as well
    status = manager.window_status()
    assert status["tilted"] == [ids["tilt_contact"]] and status["open"] == [ids["plain1"]]
    hass.states.async_set(ids["tilt_contact"], "off")  # contact closed but the angle says tilted
    assert manager.window_status()["tilted"] == [ids["tilt_contact"]]


async def test_doors_ignored_and_arealess_contacts_are_not_counted(hass, make_manager):
    ids = _window_setup(hass)
    manager = await make_manager({"entities": [ids["trv"]], "ignored_contacts": [ids["plain2"]]})
    for key in ("door", "no_area", "plain2", "plain1"):
        hass.states.async_set(ids[key], "on")
    assert manager.window_status() == {"open": [ids["plain1"]], "tilted": []}  # no door, no window without an area, no ignored one


async def test_window_counter_sensors_list_the_devices_and_follow_changes(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant import sensor
    from custom_components.climate_assistant.const import DOMAIN

    ids = _window_setup(hass)
    manager = await make_manager({"entities": [ids["trv"]]})
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    added = []
    hass.data[DOMAIN] = {"abc": manager}
    await sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    opened = next(e for e in added if type(e).__name__ == "OpenWindowsSensor")
    tilted = next(e for e in added if type(e).__name__ == "TiltedWindowsSensor")
    assert opened.native_value == 0 and tilted.native_value == 0
    hass.states.async_set(ids["plain1"], "on")
    hass.states.async_set(ids["tilt_angle"], "12")
    assert (opened.native_value, tilted.native_value) == (1, 1)
    attributes = tilted.extra_state_attributes
    assert attributes["devices"] == [{"name": "fenster_kipp", "area": "Wohnzimmer", "entity_id": ids["tilt_contact"]}] or attributes["devices"][0]["entity_id"] == ids["tilt_contact"]
    assert attributes["windows"][0].endswith("(Wohnzimmer)")
    assert opened.unique_id == "abc_open_windows" and tilted.unique_id == "abc_tilted_windows"


async def test_counter_sensors_are_updated_when_a_window_without_devices_in_its_room_changes(hass, make_manager):
    ids = _window_setup(hass)
    manager = await make_manager({"entities": []})  # no heating device in the room at all
    calls = []
    manager.async_add_listener(lambda: calls.append(1))
    hass.states.async_set(ids["plain1"], "on")
    await hass.async_block_till_done()
    assert calls and manager.window_status()["open"] == [ids["plain1"]]
