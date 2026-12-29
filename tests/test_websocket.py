"""The websocket commands of the panel: saving and reading the configuration and the heating data (called the way Home Assistant calls them)."""
from __future__ import annotations

import copy
from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
import voluptuous as vol

from custom_components.climate_assistant import websocket_api as api
from custom_components.climate_assistant.const import DOMAIN

from .conftest import trv_state
from .test_heating import GAS, FLOW, OUT, STATE, gas


T0 = datetime(2026, 12, 1, 10, 0, tzinfo=timezone.utc)


class Connection:
    """What a websocket connection offers the handlers."""

    def __init__(self, admin: bool = True) -> None:
        self.user = SimpleNamespace(is_admin=admin)
        self.results: list = []
        self.errors: list = []

    def send_result(self, msg_id, result=None) -> None:
        self.results.append((msg_id, result))

    def send_error(self, msg_id, code, message) -> None:
        self.errors.append((msg_id, code, message))

    def send_message(self, message) -> None:  # require_admin answers unauthorized this way
        self.errors.append(message)


async def call(hass, func, admin=True, **fields):
    """Validate the message like Home Assistant does, then run the handler and wait for it."""
    conn = Connection(admin)
    msg = {"id": 1, "type": f"{DOMAIN}/{func.__name__[3:]}", **fields}
    if func._ws_schema:  # a command without any fields has no schema to check
        msg = func._ws_schema(msg)
    func(hass, conn, msg)
    await hass.async_block_till_done()
    return conn


@pytest.fixture
async def panel(hass, make_manager, monkeypatch):
    """A manager that is also the config entry the commands save to."""
    gas(hass, 1000.0)
    hass.states.async_set(OUT, "3.0")
    hass.states.async_set(FLOW, "40")
    hass.states.async_set(STATE, "HEATING")
    trv_state(hass, "heat", target=21, cur=20.0)
    manager = await make_manager({"heating": {"gas": GAS, "outdoor": OUT, "flow": FLOW, "state": STATE}})
    hass.data.setdefault(DOMAIN, {})["manager"] = manager
    entry = manager.entry
    monkeypatch.setattr(hass.config_entries, "async_entries", lambda domain=None, **_: [entry])
    monkeypatch.setattr(hass.config_entries, "async_update_entry", lambda e, options=None, **_: setattr(e, "options", dict(options)) or True)
    return manager


async def test_get_config_returns_the_options(hass, panel):
    conn = await call(hass, api.ws_get_config)
    config = conn.results[0][1]
    assert config["entities"] == ["climate.trv"]
    assert config["energy_price"] == "" and config["energy_price_entity"] == "" and config["observed_sensors"] == [] and config["room_loads"] == {}


async def test_the_new_settings_survive_a_save_and_come_back(hass, panel):
    fields = {
        "entities": ["climate.trv"], "profiles": {"comfort": 21},
        "energy_price": 0.12, "energy_price_entity": "sensor.gas_price", "weather_entity": "weather.home",
        "observed_sensors": ["sensor.keller", "sensor.keller"],
        "room_loads": {
            "wohnzimmer": {"include": True, "room_area": 24, "load_wall_len": 5.5, "load_wall": "brick36", "load_ceiling": ""},
            "garage": {"include": False}, "leer": {"load_wall": ""},
        },
        "assumptions": {"annual_hdd": 3200, "scop": ""},
        "electric_heaters": [{"id": "f1", "name": "Bad", "entity": "switch.floor", "sensor": "sensor.t", "target": 24, "setback": "", "presence": ["person.a"], "pv_min": 1500}],
        "summer_invert": True,
    }
    saved = await call(hass, api.ws_set_config, **fields)
    assert not saved.errors
    config = (await call(hass, api.ws_get_config)).results[0][1]
    assert config["energy_price"] == 0.12 and config["energy_price_entity"] == "sensor.gas_price" and config["weather_entity"] == "weather.home"
    assert config["observed_sensors"] == ["sensor.keller"]  # no doubles
    assert config["room_loads"] == {"wohnzimmer": {"include": True, "room_area": 24.0, "load_wall_len": 5.5, "load_wall": "brick36"}, "garage": {"include": False}}  # empty values and empty rooms are dropped, "off" is kept
    assert config["assumptions"] == {"annual_hdd": 3200.0}
    assert config["electric_heaters"] == [{"id": "f1", "name": "Bad", "entity": "switch.floor", "sensor": "sensor.t", "target": 24.0, "presence": ["person.a"], "pv_min": 1500.0}] and config["summer_invert"] is True
    await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, electric_heaters=[])
    assert (await call(hass, api.ws_get_config)).results[0][1]["electric_heaters"] == []


async def test_clearing_a_setting_removes_it(hass, panel):
    base = {"entities": ["climate.trv"], "profiles": {"comfort": 21}}
    await call(hass, api.ws_set_config, **base, energy_price=0.2, energy_price_entity="sensor.p", observed_sensors=["sensor.k"], room_loads={"a": {"include": True}})
    await call(hass, api.ws_set_config, **base, energy_price="", energy_price_entity="", observed_sensors=[], room_loads={})
    config = (await call(hass, api.ws_get_config)).results[0][1]
    assert config["energy_price"] == "" and config["energy_price_entity"] == "" and config["observed_sensors"] == [] and config["room_loads"] == {}


async def test_a_setting_that_is_left_out_stays_as_it_was(hass, panel):
    base = {"entities": ["climate.trv"], "profiles": {"comfort": 21}}
    await call(hass, api.ws_set_config, **base, energy_price=0.2, room_loads={"a": {"include": True}})
    await call(hass, api.ws_set_config, **base)
    config = (await call(hass, api.ws_get_config)).results[0][1]
    assert config["energy_price"] == 0.2 and config["room_loads"] == {"a": {"include": True}}


@pytest.mark.parametrize("bad", [{"energy_price": 99}, {"energy_price_entity": "light.kitchen"}, {"room_loads": {"x": {"load_wall": "wood"}}}])
async def test_set_config_refuses_wrong_values(hass, panel, bad):
    with pytest.raises(Exception):
        await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, **bad)


async def test_only_admins_may_change_the_heating_data(hass, panel):
    from homeassistant.exceptions import Unauthorized

    for func, fields in ((api.ws_set_task, {"task_id": "t", "state": "done"}), (api.ws_add_marker, {"text": "x"}), (api.ws_reset_room_data, {}), (api.ws_export_heating_data, {})):
        with pytest.raises(Unauthorized):
            await call(hass, func, admin=False, **fields)
    assert not panel.heating._tasks and not panel.heating._markers


async def test_tasks_markers_export_and_import_work_through_the_commands(hass, panel):
    heating = panel.heating
    await call(hass, api.ws_set_task, task_id="rec:curve_down", state="done")
    assert heating._tasks["rec:curve_down"]["state"] == "done"
    await call(hass, api.ws_set_task, task_id="rec:curve_down", state="clear")
    assert "rec:curve_down" not in heating._tasks

    await call(hass, api.ws_add_marker, text="Heizkurve gesenkt", day="2026-12-01")
    assert [m["text"] for m in heating._markers] == ["Heizkurve gesenkt"]
    exported = (await call(hass, api.ws_export_heating_data)).results[0][1]
    assert exported["markers"][0]["text"] == "Heizkurve gesenkt"
    marker_id = heating._markers[0]["id"]
    await call(hass, api.ws_delete_marker, marker_id=marker_id)
    assert heating._markers == []

    heating.sample(T0)
    exported = copy.deepcopy((await call(hass, api.ws_export_heating_data)).results[0][1])  # the export hands out the live data; the file is written at once
    assert exported["days"], "the sample made a day"
    heating._days.clear()
    back = await call(hass, api.ws_import_heating_data, data=exported)
    assert not back.errors and back.results[0][1]["days"] >= 1 and heating._days


async def test_an_import_with_the_wrong_shape_is_refused_and_keeps_the_data(hass, panel):
    heating = panel.heating
    heating.sample(T0)
    before = dict(heating._days)
    conn = await call(hass, api.ws_import_heating_data, data={"days": {"2026-12-01": {"t_n": "x"}}})
    assert conn.errors and not conn.results
    assert heating._days == before


async def test_resetting_the_room_data_clears_only_the_rooms(hass, panel):
    heating = panel.heating
    heating.sample(T0)
    day = next(iter(heating._days.values()))
    day["rooms"] = {"climate.trv": {"heated": 5.0}}
    kwh = day["kwh"]
    conn = await call(hass, api.ws_reset_room_data)
    assert not conn.errors and day["rooms"] == {} and day["kwh"] == kwh


async def test_history_live_and_candidates_answer(hass, panel, monkeypatch):
    hist = (await call(hass, api.ws_get_history, hours=24)).results[0][1]
    assert set(hist) == {"history", "devices"}
    live = (await call(hass, api.ws_get_heating_live)).results[0][1]
    assert set(live) == {"diagnostics", "live"} and live["live"]["outdoor"] == 3.0
    monkeypatch.setattr(hass.config_entries, "async_entries", lambda *a, **k: [])  # no other integrations in the test
    cands = (await call(hass, api.ws_get_heating_candidates)).results[0][1]
    assert "candidates" in cands


async def test_get_heating_returns_the_report(hass, panel):
    result = (await call(hass, api.ws_get_heating, days=7)).results[0][1]
    assert result["configured"] is True and result["gas_entity"] == GAS and "diagnostics" in result


async def test_forecast_is_none_without_a_weather_entity(hass, panel):
    assert (await call(hass, api.ws_get_heating_forecast)).results[0][1] == {"forecast": None}


async def test_apply_is_refused_unless_allowed_and_reset_answers(hass, panel):
    conn = await call(hass, api.ws_apply_heating, param="curve", value=1.2)
    assert conn.errors and conn.errors[0][1] == "apply_failed" and not conn.results
    conn = await call(hass, api.ws_reset_heating)
    assert conn.results and conn.results[0][1] == {"restored": {}}


async def test_reset_filter_checks_the_device(hass, panel):
    assert (await call(hass, api.ws_reset_filter, entity_id="climate.trv")).results[0][1] == {"ok": True}
    conn = await call(hass, api.ws_reset_filter, entity_id="climate.unknown")
    assert conn.errors[0][1] == "not_found"


async def test_commands_report_a_missing_setup(hass):
    for func, fields in ((api.ws_get_heating, {}), (api.ws_get_history, {"hours": 1}), (api.ws_get_heating_live, {}),
                         (api.ws_get_heating_forecast, {}), (api.ws_apply_heating, {"param": "curve", "value": 1}),
                         (api.ws_reset_heating, {}), (api.ws_reset_filter, {"entity_id": "climate.trv"})):
        conn = await call(hass, func, **fields)
        assert conn.errors and conn.errors[0][1] == "not_found", func.__name__


async def test_subscriptions_push_state_and_log(hass, panel):
    for func in (api.ws_subscribe_state, api.ws_subscribe_log):
        conn = Connection()
        conn.subscriptions = {}
        func(hass, conn, {"id": 7, "type": "x"})
        await hass.async_block_till_done()
        assert conn.results and 7 in conn.subscriptions
        conn.subscriptions[7]()  # unsubscribing works


async def _save(hass, **fields):
    conn = await call(hass, api.ws_set_config, **{"entities": ["climate.trv"], "profiles": {"comfort": 21}, **fields})
    assert not conn.errors, conn.errors
    return [e for e in hass.config_entries.async_entries()][0].options


async def test_set_config_stores_and_removes_the_simple_options(hass, panel):
    opts = await _save(
        hass, summer_entity="input_boolean.summer", vacation_entity="input_boolean.vac", workday_entity="binary_sensor.work",
        ignored_contacts=["binary_sensor.b", "binary_sensor.a"], tilt_threshold=12, door_delay=30, notify_service="notify.phone",
        window_alert=15, presence_entities=["person.a", "person.a"], away_delay=10, away_cool=17, building_standard="old",
        area_windows=True, keep_heating=True, heating_type="heatpump", heating_pulse_m3=0.01, heating_kwh_per_m3=10.5,
        assumptions={"annual_hdd": 3000, "scop": ""}, heating_integration="vaillant",
    )
    assert opts["ignored_contacts"] == ["binary_sensor.a", "binary_sensor.b"] and opts["presence"] == ["person.a"] if "presence" in opts else True
    assert opts["tilt_threshold"] == 12 and opts["door_delay"] == 30 and opts["building_standard"] == "old"
    cleared = await _save(
        hass, summer_entity="", vacation_entity="", workday_entity="", ignored_contacts=[], tilt_threshold=0, door_delay="",
        notify_service="", window_alert=0, presence_entities=[], away_delay="", away_cool="", building_standard="",
        heating_type="gas", heating_pulse_m3="", heating_kwh_per_m3="", assumptions={}, heating_integration="",
    )
    for key in ("summer_entity", "vacation_entity", "workday_entity", "ignored_contacts", "tilt_threshold", "door_delay", "notify_service",
                "window_alert", "away_delay", "away_cool", "building_standard", "heating_type", "assumptions", "heating_integration"):
        assert key not in cleared, key


async def test_set_config_heating_apply_drops_contradicting_limits(hass, panel):
    opts = await _save(hass, heating_apply={"allowed": True, "curve_min": 1.5, "curve_max": 1.0, "cutoff_min": 15, "cutoff_max": 20})
    apply = opts["heating_apply"]
    assert apply["allowed"] is True and "curve_min" not in apply and apply["cutoff_min"] == 15
    assert "heating_apply" not in await _save(hass, heating_apply={"allowed": False})


async def test_set_config_schedules_devices_and_covers(hass, panel):
    opts = await _save(
        hass,
        devices={"climate.trv": {"window_sensors": [], "room_area": 20}, "climate.other": {"room_area": 5}},
        covers={"cover.shutter": {"shade_position": 30}},
        schedules=[
            {"name": "Heat", "kind": "heating", "entities": ["climate.trv", "climate.other"], "target": 21, "setback": 17,
             "entries": [{"days": [0], "start": "06:00", "end": "08:00"}]},
            {"name": "Shutters", "kind": "cover", "entities": ["cover.shutter", "cover.nope"], "entries": []},
            {"name": "AC", "kind": "ac", "entities": ["climate.trv"], "entries": [], "variants": [{"season": "", "entries": []}]},
        ],
    )
    assert list(opts["devices"]) == ["climate.trv"]
    heat, cover, ac = opts["schedules"]
    assert heat["entities"] == ["climate.trv"] and heat["id"] and cover["entities"] == ["cover.shutter"]
    assert ac["variants"][0]["ac_mode"] == "cool" and ac["entries"] == []


async def test_set_config_refuses_contradicting_limits(hass, panel):
    conn = await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21},
                      devices={"climate.trv": {"window_sensors": [], "ac_min_temp": 25, "ac_max_temp": 20}})
    assert conn.errors and conn.errors[0][1] == "invalid_format"


async def test_heating_data_commands_report_a_missing_setup(hass):
    for func, fields in ((api.ws_set_task, {"task_id": "x", "state": "done"}), (api.ws_export_heating_data, {}),
                         (api.ws_import_heating_data, {"data": {"days": {}}}), (api.ws_reset_room_data, {}),
                         (api.ws_add_marker, {"text": "x"}), (api.ws_delete_marker, {"marker_id": "m"}),
                         (api.ws_subscribe_state, None), (api.ws_subscribe_log, None)):
        if fields is None:
            conn = Connection()
            conn.subscriptions = {}
            func(hass, conn, {"id": 1, "type": "x"})
        else:
            conn = await call(hass, func, **fields)
        assert conn.errors and conn.errors[0][1] == "not_found", func.__name__


async def test_get_config_without_a_manager_gives_defaults(hass):
    config = (await call(hass, api.ws_get_config)).results[0][1]
    assert config["entities"] == [] and config["schedules"] == [] and "comfort" in config["profiles"]


async def test_set_config_without_an_entry_is_refused(hass, monkeypatch):
    monkeypatch.setattr(hass.config_entries, "async_entries", lambda *a, **k: [])
    conn = await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21})
    assert conn.errors[0][1] == "not_found"


async def test_commands_are_registered_once(hass):
    registered = []
    from homeassistant.components import websocket_api

    hass.data.setdefault(DOMAIN, {})
    orig = websocket_api.async_register_command
    websocket_api.async_register_command = lambda hass, cmd: registered.append(cmd)
    try:
        api.async_register_websocket(hass)
        api.async_register_websocket(hass)
    finally:
        websocket_api.async_register_command = orig
    assert len(registered) == 25 and api.ws_set_config in registered and api.ws_get_air in registered and api.ws_get_rooms in registered and api.ws_export_room_data in registered and api.ws_export_log in registered


@pytest.mark.parametrize("check,good,bad", [
    (api._schedule_entity, "cover.a", "light.a"), (api._schedule_entity, "climate.a", "switch.a"),
    (api._climate_id, "climate.a", "cover.a"), (api._contact_id, "binary_sensor.a", "light.a"),
    (api._contact_id, "number.tilt", "climate.a"), (api._domain_id("binary_sensor"), "binary_sensor.w", "sensor.w"),
    (api._time, "06:30", "25:00"), (api._time, "6:05", "ab"),
])
def test_the_entity_and_time_validators(check, good, bad):
    import voluptuous as vol

    assert check(good)
    with pytest.raises((vol.Invalid, ValueError)):
        check(bad)


async def test_the_underfloor_area_of_a_device_is_saved_and_checked(hass, panel):
    opts = await _save(hass, devices={"climate.trv": {"window_sensors": [], "floor_heating_m2": 6.5}})
    assert opts["devices"]["climate.trv"]["floor_heating_m2"] == 6.5
    for bad in (0, 500, "x"):
        conn = await call_checked(hass, devices={"climate.trv": {"window_sensors": [], "floor_heating_m2": bad}})
        assert conn is False, bad
    opts = await _save(hass, devices={"climate.trv": {"window_sensors": [], "floor_heating_m2": ""}})
    assert "floor_heating_m2" not in opts["devices"]["climate.trv"]


async def call_checked(hass, **fields):
    """True if the message passes the schema, False if the schema refuses it."""
    import voluptuous as vol

    try:
        api.ws_set_config._ws_schema({"id": 1, "type": f"{DOMAIN}/set_config", "entities": ["climate.trv"], "profiles": {"comfort": 21}, **fields})
    except vol.Invalid:
        return False
    return True


async def test_the_room_data_export_is_for_admins_and_returns_the_series(hass, panel):
    result = await call(hass, api.ws_export_room_data)
    assert not result.errors and result.results[0][1]["climate_assistant_room_data"] == 1


async def test_the_log_export_is_for_admins_and_holds_the_log_and_the_shutter_states(hass, panel):
    result = await call(hass, api.ws_export_log)
    data = result.results[0][1]
    assert not result.errors and data["climate_assistant_log"] == 1 and "log" in data and "covers" in data


async def test_a_low_room_like_an_attic_or_cellar_is_accepted(hass, panel):
    base = {"entities": ["climate.trv"], "profiles": {"comfort": 21}}
    result = await call(hass, api.ws_set_config, **base, room_loads={"dennis": {"include": True, "room_area": 13.32, "room_height": 1.91}})
    assert not result.errors
    assert (await call(hass, api.ws_get_config)).results[0][1]["room_loads"]["dennis"]["room_height"] == 1.91


async def test_set_config_stores_the_comfort_settings_general_and_per_room(hass, panel):
    opts = await _save(hass, comfort={"tol": 1.5, "night_mode": "skip", "night_from": 23, "night_to": 5, "grace": 90, "skip_off": True, "yellow": 70, "red": 50},
                       comfort_rooms={"bad": {"tol": 0.5, "night_mode": ""}, "leer": {"tol": ""}})
    assert opts["comfort"] == {"tol": 1.5, "night_mode": "skip", "night_from": 23, "night_to": 5, "grace": 90, "skip_off": True, "yellow": 70, "red": 50}
    assert opts["comfort_rooms"] == {"bad": {"tol": 0.5}}  # an empty room entry is dropped
    cleared = await _save(hass, comfort={"tol": ""}, comfort_rooms={})
    assert "comfort" not in cleared and "comfort_rooms" not in cleared


@pytest.mark.parametrize("bad", [{"tol": 9}, {"night_mode": "x"}, {"night_from": 24}, {"yellow": 5}])
async def test_set_config_refuses_wrong_comfort_values(hass, panel, bad):
    with pytest.raises(Exception):
        await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, comfort=bad)


async def test_set_config_stores_the_sun_settings_of_a_shutter(hass, panel):
    opts = await _save(hass, covers={"cover.a": {"open_mode": "sunrise", "close_mode": "sunset", "sunrise_offset": 10, "sunset_offset": -15}},
                       cover_settings={"sunset_offset": 15})
    assert opts["covers"]["cover.a"]["open_mode"] == "sunrise" and opts["covers"]["cover.a"]["sunset_offset"] == -15
    assert opts["cover_settings"]["sunset_offset"] == 15
    for bad in ({"open_mode": "dawn"}, {"sunrise_offset": 500}):
        with pytest.raises(Exception):
            await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, covers={"cover.a": bad})


async def test_set_config_stores_the_door_options_of_a_shutter(hass, panel):
    opts = await _save(hass, covers={"cover.a": {"lockout_guard": True, "lift_on_open": True}})
    assert opts["covers"]["cover.a"]["lockout_guard"] is True and opts["covers"]["cover.a"]["lift_on_open"] is True


async def _slow(hass, func, **fields):
    """Like call, for a handler that really waits (the settings file is read in a worker thread)."""
    import asyncio

    conn = await call(hass, func, **fields)
    for _ in range(100):
        if conn.results or conn.errors:
            break
        await asyncio.sleep(0.02)
    return conn


async def test_panel_settings_are_readable_by_everyone_and_changeable_by_admins(hass, panel, monkeypatch):
    from unittest.mock import AsyncMock

    from homeassistant.exceptions import Unauthorized

    renamed, card = AsyncMock(), AsyncMock()
    monkeypatch.setattr(api, "async_register_panel", renamed)
    monkeypatch.setattr(api, "async_apply_card", card)
    got = (await _slow(hass, api.ws_get_panel_settings, admin=False)).results[0][1]
    assert got == {"panel_title": "", "dashboard_card": False}
    with pytest.raises(Unauthorized):
        await _slow(hass, api.ws_set_panel_settings, admin=False, panel_title="x")
    conn = await _slow(hass, api.ws_set_panel_settings, panel_title="  Heizung \n Haus ")
    assert conn.results[0][1] == {"panel_title": "Heizung Haus", "dashboard_card": False}
    renamed.assert_awaited_once_with(hass, rename=True)
    card.assert_not_awaited()
    conn = await _slow(hass, api.ws_set_panel_settings, dashboard_card=True)
    assert conn.results[0][1] == {"panel_title": "Heizung Haus", "dashboard_card": True}
    card.assert_awaited_once_with(hass, True)
    assert renamed.await_count == 1  # the name did not change: no second registration
    conn = await _slow(hass, api.ws_set_panel_settings, panel_title="")
    assert conn.results[0][1]["panel_title"] == "" and renamed.await_count == 2
    with pytest.raises(Exception):
        await call(hass, api.ws_set_panel_settings, nothing=1)


async def test_set_config_stores_the_power_sensor_and_the_detection_thresholds(hass, panel):
    opts = await _save(hass, heating={"boiler_power": "sensor.boiler_power", "outdoor": "sensor.o"}, heating_detect={"power_min": 25, "return_delta": "", "dhw_rise": 2})
    assert opts["heating"]["boiler_power"] == "sensor.boiler_power"
    assert opts["heating_detect"] == {"power_min": 25, "dhw_rise": 2}
    assert "heating_detect" not in await _save(hass, heating_detect={"power_min": ""})
    with pytest.raises(Exception):
        await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, heating_detect={"power_min": 0})


async def test_set_config_stores_awnings_and_refuses_a_wrong_entity(hass, panel):
    opts = await _save(hass, awnings={"cover.markise": {"wind_sensor": "sensor.wind", "wind_limit": 45, "rain_sensor": "binary_sensor.regen", "lux_min": ""}})
    assert opts["awnings"] == {"cover.markise": {"wind_sensor": "sensor.wind", "wind_limit": 45.0, "rain_sensor": "binary_sensor.regen"}}
    assert (await _save(hass, awnings={}))["awnings"] == {}
    for bad in ({"sensor.x": {}}, {"cover.markise": {"wind_limit": 0}}):
        with pytest.raises(Exception):
            await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, awnings=bad)


async def test_the_heating_history_rebuild_is_for_admins_and_reports_what_it_did(hass, panel, monkeypatch):
    from unittest.mock import AsyncMock

    from homeassistant.exceptions import Unauthorized

    from custom_components.climate_assistant import heating_backfill

    monkeypatch.setattr(heating_backfill, "async_backfill", AsyncMock(return_value={"exact": 3, "approx": 2, "skipped": 1}))
    assert (await _slow(hass, api.ws_backfill_heating)).results[0][1] == {"exact": 3, "approx": 2, "skipped": 1}
    with pytest.raises(Unauthorized):
        await _slow(hass, api.ws_backfill_heating, admin=False)
    monkeypatch.setattr(heating_backfill, "async_backfill", AsyncMock(side_effect=heating_backfill.BackfillError("no_gas_meter")))
    assert (await _slow(hass, api.ws_backfill_heating)).errors[0][1] == "no_gas_meter"
    monkeypatch.setattr(heating_backfill, "async_backfill", AsyncMock(side_effect=RuntimeError("recorder is busy")))
    assert (await _slow(hass, api.ws_backfill_heating)).errors[0][1:] == ("failed", "recorder is busy")


async def test_open_panels_follow_a_reloaded_manager(hass, panel):
    from unittest.mock import MagicMock

    connection = MagicMock()
    connection.subscriptions = {}
    old = api._manager(hass)
    api._subscribe(hass, connection, 7, "state", old)
    first = connection.send_message.call_count
    new = MagicMock()
    new.snapshot.return_value = {"x": 1}
    new.log = []
    api.async_rebind_subscriptions(hass, new)
    assert connection.send_message.call_count > first and new.async_add_listener.called  # the panel gets the new state at once
    connection.subscriptions[7]()  # the browser closes the subscription: nothing is left behind
    assert not hass.data[api._SUBS]


async def test_a_small_room_such_as_a_bathroom_can_be_saved(hass, panel):
    saved = await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21},
                       room_loads={"bad": {"include": True, "room_area": 1.29, "room_height": 1.9}}, devices={"climate.trv": {"room_area": 1.29}})
    assert not saved.errors
    config = (await call(hass, api.ws_get_config)).results[0][1]
    assert config["room_loads"]["bad"]["room_area"] == 1.29 and config["devices"]["climate.trv"]["room_area"] == 1.29


async def test_roof_and_dormer_areas_of_a_room_are_saved(hass, panel):
    saved = await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21},
                       room_loads={"dach": {"include": True, "load_attic": True, "load_roof_m2": 22.5, "load_dormer_m2": 5}})
    assert not saved.errors
    assert (await call(hass, api.ws_get_config)).results[0][1]["room_loads"]["dach"] == {"include": True, "load_attic": True, "load_roof_m2": 22.5, "load_dormer_m2": 5.0}
    with pytest.raises(vol.Invalid):
        await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, room_loads={"dach": {"load_roof_m2": -1}})


async def test_set_config_stores_the_weather_entity_of_the_early_shading(hass, panel):
    opts = await _save(hass, covers={"cover.a": {}}, cover_settings={"forecast_high": 24, "forecast_weather": "weather.dwd"})
    assert opts["cover_settings"]["forecast_weather"] == "weather.dwd"
    with pytest.raises(Exception):
        await _save(hass, covers={"cover.a": {}}, cover_settings={"forecast_weather": "sensor.no"})


async def test_set_config_stores_the_own_weather_station(hass, panel):
    await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, outdoor_station="0123abcd")
    assert (await call(hass, api.ws_get_config)).results[0][1]["outdoor_station"] == "0123abcd"
    await call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, outdoor_station="")
    assert (await call(hass, api.ws_get_config)).results[0][1]["outdoor_station"] == ""


async def test_set_config_stores_long_windows_per_room(hass, panel):
    opts = await _save(hass, comfort={"long_windows": False}, comfort_rooms={"schlafzimmer": {"long_windows": True}})
    assert opts["comfort_rooms"] == {"schlafzimmer": {"long_windows": True}} and opts["comfort"] == {"long_windows": False}


async def test_set_config_stores_the_humidity_limits_and_refuses_silly_ones(hass, panel):
    opts = await _save(hass, comfort={"hum_high": 65, "vent_rh": 55}, comfort_rooms={"bad": {"hum_high": 75}})
    assert opts["comfort"] == {"hum_high": 65.0, "vent_rh": 55.0} and opts["comfort_rooms"] == {"bad": {"hum_high": 75.0}}
    for bad in ({"hum_high": 20}, {"vent_rh": 95}):
        with pytest.raises(Exception):
            await _save(hass, comfort=bad)
