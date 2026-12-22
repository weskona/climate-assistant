"""Edge cases of the heating analysis and its commands: bad input, missing data, failing services."""
from __future__ import annotations

import logging
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er

from custom_components.climate_assistant import heating as heating_module
from custom_components.climate_assistant.const import DOMAIN
from custom_components.climate_assistant.heating import HeatingAnalyzer, heating_candidates, suggest_heating

from .conftest import TRV, trv_state
from .test_heating import FLOW, GAS, OUT, STATE, T0, at, gas, heating_manager  # noqa: F401  (the autouse clock fixture is imported with it)
from .test_heating import _fixed_day  # noqa: F401
from .test_init import integration  # noqa: F401
from .test_websocket import Connection, call, panel  # noqa: F401
from . import test_websocket as ws


# ---------------------------------------------------------------- readings
async def test_the_energy_of_a_pulse_for_other_generators_falls_back_to_the_default(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    for bad in ("abc", None):
        manager.options["heating_type"] = "heatpump"
        manager.options["heating_kwh_per_pulse"] = bad
        assert heating.pulse_kwh() == heating_module.DEFAULT_KWH_PULSE
    manager.options["heating_kwh_per_pulse"] = "0.5"
    assert heating.pulse_kwh() == 0.5


async def test_burner_and_hot_water_are_unknown_without_a_setup(hass, make_manager):
    manager = await make_manager()  # no heating options at all
    assert manager.heating.burning() is None
    assert manager.heating.heating_hot_water() is None


async def test_cycles_today_counts_the_runs_of_the_day(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    assert manager.heating.cycles_today() == 0
    manager.heating._day(T0)["cycles"] = 3
    assert manager.heating.cycles_today() == 3


async def test_a_failing_energy_dashboard_means_no_gas_source(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    with patch("homeassistant.components.energy.data.async_get_manager", AsyncMock(side_effect=RuntimeError("no dashboard"))):
        await manager.heating.async_refresh_energy()
    assert manager.heating.energy_gas is None


async def test_a_text_state_is_no_number_and_cubic_metres_use_the_chosen_factor(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    hass.states.async_set("sensor.word", "high")
    assert heating._number("sensor.word") is None
    hass.states.async_set(GAS, "10", {"unit_of_measurement": "m³"})
    manager.options["heating_kwh_per_m3"] = "abc"  # unusable factor: the typical one is used
    assert heating._gas() == pytest.approx(10 * heating_module.M3_TO_KWH)
    manager.options["heating_kwh_per_m3"] = 11
    assert heating._gas() == pytest.approx(110)
    hass.states.async_remove(GAS)
    assert heating._gas() is None


async def test_a_meter_that_reports_nothing_is_ignored(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    heating.on_gas_state(None)
    heating.on_gas_state(SimpleNamespace(state="unavailable"))
    hass.states.async_remove(GAS)
    before = heating._gas_prev
    heating.on_gas_state(SimpleNamespace(state="1001"))  # the entity is gone: no value to take
    assert heating._gas_prev == before


# ---------------------------------------------------------------- days, rooms, shading
async def test_old_days_are_dropped_when_a_new_day_starts(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    from datetime import timedelta

    start = T0.date() - timedelta(days=heating_module.KEEP_DAYS + 10)
    heating._days = {(start + timedelta(days=n)).isoformat(): heating_module._empty_day() for n in range(heating_module.KEEP_DAYS + 5)}
    heating._day(T0)
    assert len(heating._days) == heating_module.KEEP_DAYS and T0.date().isoformat() in heating._days


async def test_the_room_table_skips_devices_that_are_no_longer_managed(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    day = heating._day(T0)
    day["rooms"] = {"climate.gone": {"heated": 60.0, "full": 0.0, "short": 0.0}, TRV: {"heated": 60.0, "full": 30.0, "short": 0.0}}
    table = heating._room_table([T0.date().isoformat()])
    assert [row["entity_id"] for row in table] == [TRV]


async def test_a_shutter_in_the_same_room_that_shades_marks_the_room(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    registry = er.async_get(hass)
    from homeassistant.helpers import area_registry as ar

    area = ar.async_get(hass).async_get_or_create("Living")
    trv = registry.async_get_or_create("climate", "test", "trv-id", suggested_object_id="trv")
    shutter = registry.async_get_or_create("cover", "test", "shutter-id", suggested_object_id="shutter")
    registry.async_get_or_create("cover", "test", "other-id", suggested_object_id="other")
    registry.async_update_entity(trv.entity_id, area_id=area.id)
    registry.async_update_entity(shutter.entity_id, area_id=area.id)
    manager._data.setdefault("covers", {})["cover.shutter"] = {"mode": "shaded"}
    manager.covers = SimpleNamespace(ids=lambda: ["cover.other", "cover.shutter", "cover.unregistered"])
    assert heating._shaded(trv.entity_id) is True
    manager._data["covers"]["cover.shutter"]["mode"] = "open"
    assert heating._shaded(trv.entity_id) is False
    assert heating._shaded("climate.without_registry_entry") is False
    manager.covers = None
    assert heating._shaded(trv.entity_id) is False


# ---------------------------------------------------------------- the tick
async def test_a_new_gas_meter_of_the_energy_dashboard_is_picked_up_on_the_hour(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    seen = []

    async def refresh():
        heating.energy_gas = "sensor.other_gas"

    heating.async_refresh_energy = refresh
    manager._resubscribe_state = lambda: seen.append(True)
    await heating.async_tick(T0.replace(minute=0))
    assert seen == [True]


# ---------------------------------------------------------------- observed rooms
async def test_observed_rooms_need_a_controlled_room_and_a_reading(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    manager.options["observed_sensors"] = ["sensor.cellar", "sensor.cellar_missing"]
    hass.states.async_set("sensor.cellar", "9.5")
    day = {}
    with patch.object(manager, "_current_temperature", return_value=None):
        heating._sample_observed(day, 3.0)  # no controlled room: nothing to compare with
    assert day == {}
    heating._sample_observed(day, 3.0)
    assert list(day["obs"]) == ["sensor.cellar"] and day["obs"]["sensor.cellar"]["n"] == 1  # the sensor without a reading is skipped
    heating._day(T0)["obs"] = {"sensor.cellar": {"t": 0.0, "o": 0.0, "h": 0.0, "n": 0}}  # a day without samples gives no mean
    assert [r["entity_id"] for r in heating.observed()] == ["sensor.cellar", "sensor.cellar_missing"]


# ---------------------------------------------------------------- markers and effects
async def test_markers_and_changes_with_a_broken_day_are_skipped(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    heating._markers = [{"id": "m", "day": "not-a-day", "text": "x"}]
    heating._changes = [{"day": "also-wrong", "param": "curve", "old": 1.0, "new": 1.1}]
    assert heating._marker_effects([]) == []
    assert heating._effects([]) == []


# ---------------------------------------------------------------- notifications and outliers
async def test_notifications_go_to_the_chosen_target_and_a_broken_target_is_harmless(hass, make_manager, caplog):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    await heating._async_notify("hello")  # no target: silently nothing
    seen = []

    async def notify(call):
        seen.append(call.data["message"])

    hass.services.async_register("notify", "phone", notify)
    manager.options["notify_service"] = "notify.phone"
    await heating._async_notify("to the phone")
    assert seen == ["to the phone"]
    created = []

    async def create(call):
        created.append(call.data["message"])

    hass.services.async_register("persistent_notification", "create", create)
    manager.options["notify_service"] = heating_module.NOTIFY_PERSISTENT
    await heating._async_notify("on the screen")
    assert created == ["on the screen"]
    manager.options["notify_service"] = "notify.nobody"  # does not exist: logged, not raised
    with caplog.at_level(logging.WARNING):
        await heating._async_notify("lost")
    assert "failed" in caplog.text


async def test_the_outlier_check_does_nothing_without_enough_history(hass, make_manager):
    from datetime import timedelta

    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    yesterday = (T0 + timedelta(days=-1)).date().isoformat()
    heating._days[yesterday] = heating_module._empty_day()
    await heating._async_check_outlier(T0)  # one day, no base: nothing remembered
    assert heating._outlier_day != yesterday
    heating._outlier_day = yesterday
    await heating._async_check_outlier(T0)  # already looked at


# ---------------------------------------------------------------- forecast
async def test_the_forecast_survives_a_failing_weather_service_and_odd_rows(hass, make_manager):
    from datetime import timedelta

    from homeassistant.core import SupportsResponse

    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    manager.options["weather_entity"] = "weather.home"
    assert await heating.async_forecast() is None  # the service does not exist
    tomorrow = (T0 + timedelta(days=1)).date().isoformat()
    rows = [{"datetime": "garbage", "temperature": 5}, {"datetime": tomorrow, "temperature": "warm"}, {"datetime": f"{tomorrow}T12:00:00", "temperature": 8, "templow": 2}]

    async def forecasts(call):
        return {"weather.home": {"forecast": rows}}

    hass.services.async_register("weather", "get_forecasts", forecasts, supports_response=SupportsResponse.ONLY)
    assert await heating.async_forecast() == {"day": tomorrow, "high": 8, "low": 2, "avg": 5.0}
    rows[:] = [{"datetime": "garbage", "temperature": 5}]
    assert await heating.async_forecast() is None


# ---------------------------------------------------------------- applying recommendations
async def test_apply_limits_with_unusable_numbers_fall_back_to_the_defaults(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    manager.options["heating_apply"] = {"allowed": True, "curve_min": "abc"}
    cfg = manager.heating.apply_config()
    assert cfg["allowed"] is True and cfg["limits"]["curve"] == tuple(heating_module.APPLY_PARAMS["curve"][1:])


async def test_apply_refuses_a_jump_larger_than_one_step_and_reset_leaves_unwritable_values(hass, make_manager):
    manager = await heating_manager(hass, make_manager)
    heating = manager.heating
    hass.states.async_set("number.curve", "1.0")
    manager.options["heating"] = {**manager.options["heating"], "curve": "number.curve"}
    manager.options["heating_apply"] = {"allowed": True}
    with patch.object(heating, "report", return_value={"recommendations": [{"kind": "curve_down", "suggest": 0.8}]}):
        with pytest.raises(HomeAssistantError, match="larger than"):
            await heating.async_apply("curve", 0.8)
    heating._base = {"curve": 1.2, "cutoff": 15.0}  # cutoff is no number entity here: it stays as it is
    heating._applied_value = {}
    set_calls = []

    async def set_value(call):
        set_calls.append(call.data["value"])

    hass.services.async_register("number", "set_value", set_value)
    assert await heating.async_reset() == {"curve": 1.2} and set_calls == [1.2]


# ---------------------------------------------------------------- hints and recommendations
def test_the_hints_name_idle_cycling_circulation_and_charging():
    kpis = {"idle_share_14": 25, "cycles_per_day_7": 30, "cycle_minutes_7": 5, "circ_h_7": 14, "charges_7": 12}
    assert [h["kind"] for h in HeatingAnalyzer._hints([], [], kpis, {})] == ["idle", "cycles", "circ", "charges"]


def test_the_recommendations_pass_the_tips_on():
    rows = [{"hdd": 5, "kwh": 30.0}] * 8
    hints = [{"kind": "idle", "share": 25}, {"kind": "cycles", "perday": 30, "minutes": 5}, {"kind": "circ", "hours": 14}]
    kinds = [r["kind"] for r in HeatingAnalyzer._recommendations(rows, [], {}, {}, hints)]
    assert kinds == ["cycles_tip", "idle_tip", "circ_tip"]


# ---------------------------------------------------------------- recognising entities
def test_the_recognition_needs_the_right_words_and_a_temperature_unit():
    rows = [
        {"entity_id": "sensor.boiler_flow_temp", "name": "Flow temp", "device_class": "power", "unit": "W"},  # not a temperature
        {"entity_id": "sensor.boiler_outdoor_temp", "name": "Outdoor", "device_class": "temperature", "unit": "°C"},
        {"entity_id": "sensor.water_storage_x", "name": "tank", "device_class": None, "unit": None},
        {"entity_id": "number.target_x", "name": "target", "device_class": None, "unit": None},  # a target without a tank word
    ]
    found = suggest_heating(rows)
    assert found.get("outdoor") == "sensor.boiler_outdoor_temp" and "flow" not in found and "dhw_target" not in found


async def test_candidate_integrations_leave_out_disabled_entities(hass, monkeypatch):
    from homeassistant.helpers.entity_registry import RegistryEntryDisabler

    entry = SimpleNamespace(entry_id="e1", title="Boiler", domain="vaillant")
    monkeypatch.setattr(hass.config_entries, "async_entries", lambda *a, **k: [entry])
    registry = er.async_get(hass)
    for name, disabled in (("outdoor_temperature", None), ("flow_temperature", None), ("hidden_flow_temperature", RegistryEntryDisabler.USER)):
        registry.async_get_or_create("sensor", "vaillant", name, suggested_object_id=name, disabled_by=disabled)
    monkeypatch.setattr(er, "async_entries_for_config_entry", lambda reg, eid: [e for e in reg.entities.values() if e.platform == "vaillant"])
    for name in ("outdoor_temperature", "flow_temperature"):
        hass.states.async_set(f"sensor.{name}", "5", {"unit_of_measurement": "°C", "device_class": "temperature"})
    found = heating_candidates(hass)
    assert len(found) == 1 and "sensor.hidden_flow_temperature" not in found[0]["entities"]
    assert {"outdoor", "flow"} <= set(found[0]["suggest"])


# ---------------------------------------------------------------- websocket gaps
async def test_the_websocket_apply_and_reset_report_errors(hass, panel, monkeypatch):
    from custom_components.climate_assistant import websocket_api as api

    conn = await call(hass, api.ws_apply_heating, param="curve", value=0.6)
    assert conn.errors[0][1] == "apply_failed"
    monkeypatch.setattr(api._manager(hass).heating, "async_reset", AsyncMock(side_effect=HomeAssistantError("boiler offline")))
    conn = await call(hass, api.ws_reset_heating)
    assert conn.errors[0][1] == "reset_failed" and "boiler offline" in conn.errors[0][2]


async def test_set_config_keeps_or_drops_heating_plan_covers_and_flat_ac_schedules(hass, panel):
    from custom_components.climate_assistant import websocket_api as api

    assert api._num("abc") is None and api._num("") is None and api._num("2.5") == 2.5
    save = lambda **f: call(hass, api.ws_set_config, entities=["climate.trv"], profiles={"comfort": 21}, **f)  # noqa: E731
    options = lambda: hass.config_entries.async_entries()[0].options  # noqa: E731
    conn = await save(heating={"gas": GAS, "outdoor": OUT, "flow": ""}, plan={"target": 21, "setback": 17},
                      covers={"cover.shutter": {"shade_position": 30, "shade_temp": 25}}, cover_settings={"shade_delay": 5, "open_position": 100},
                      schedules=[{"name": "AC", "kind": "ac", "entities": ["climate.trv"], "entries": []}])
    assert not conn.errors, conn.errors
    opts = options()
    assert opts["heating"] == {"gas": GAS, "outdoor": OUT}  # empty roles are dropped
    assert opts["plan"] == {"target": 21, "setback": 17}
    assert opts["covers"]["cover.shutter"]["shade_position"] == 30 and "shade_temp" not in opts["covers"]["cover.shutter"]
    assert opts["cover_settings"] == {"shade_delay": 5}
    assert opts["schedules"][0]["ac_mode"] == "cool" and "variants" not in opts["schedules"][0]
    await save(heating={"gas": ""})
    assert "heating" not in options()


async def test_the_websocket_applies_a_recommendation_and_pushes_log_entries(hass, panel, monkeypatch):
    from custom_components.climate_assistant import websocket_api as api

    manager = api._manager(hass)
    monkeypatch.setattr(manager.heating, "async_apply", AsyncMock())
    conn = await call(hass, api.ws_apply_heating, param="curve", value=1.0)
    assert conn.results[0][1] == {"ok": True}
    manager.heating.async_apply.assert_awaited_once_with("curve", 1.0)

    conn = Connection()
    conn.subscriptions = {}
    api.ws_subscribe_log(hass, conn, {"id": 9, "type": "x"})
    await hass.async_block_till_done()
    before = len(conn.errors)
    manager._event(None, "heating_reset", param="curve", old=1, new=2)  # a new log entry reaches the open panel
    await hass.async_block_till_done()
    assert len(conn.errors) > before  # (the fake connection collects pushed messages in .errors)
    assert any(isinstance(m, dict) and m.get("id") == 9 and m.get("type") == "event" for m in conn.errors)


def _entry():
    entry = MagicMock()
    entry.entry_id = "abc"
    entry.options = {"entities": [TRV], "profiles": {}, "devices": {}, "schedules": []}
    return entry


async def test_a_failed_setup_stops_the_manager_and_forgets_it(hass, integration, monkeypatch):
    monkeypatch.setattr(integration, "async_register_websocket", lambda hass: None)
    monkeypatch.setattr(integration, "async_register_panel", AsyncMock())
    hass.config_entries.async_forward_entry_setups = AsyncMock(side_effect=RuntimeError("platform broke"))
    with pytest.raises(RuntimeError, match="platform broke"):
        await integration.async_setup_entry(hass, _entry())
    assert "abc" not in hass.data[DOMAIN]


async def test_changed_options_reconfigure_or_reload_when_the_generator_type_changes(hass, integration, monkeypatch):
    monkeypatch.setattr(integration, "async_register_websocket", lambda hass: None)
    monkeypatch.setattr(integration, "async_register_panel", AsyncMock())
    hass.config_entries.async_forward_entry_setups = AsyncMock()
    hass.config_entries.async_schedule_reload = MagicMock()
    entry = _entry()
    listeners = []
    entry.add_update_listener = lambda fn: listeners.append(fn) or (lambda: None)
    assert await integration.async_setup_entry(hass, entry)
    manager = hass.data[DOMAIN]["abc"]
    manager.async_reconfigure = AsyncMock()
    await listeners[0](hass, entry)  # same generator type: only the settings are re-read
    manager.async_reconfigure.assert_awaited_once()
    hass.config_entries.async_schedule_reload.assert_not_called()
    entry.options = {**entry.options, "heating_type": "heatpump"}  # the sensor names depend on it: reload
    await listeners[0](hass, entry)
    hass.config_entries.async_schedule_reload.assert_called_once_with("abc")
    await manager.async_stop()


async def test_the_panel_and_the_static_files_are_registered_once(hass, integration, monkeypatch):
    from custom_components.climate_assistant import panel as panel_module

    hass.data.setdefault(DOMAIN, {})
    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    register = AsyncMock()
    monkeypatch.setattr(panel_module.panel_custom, "async_register_panel", register)
    await panel_module.async_register_panel(hass)
    await panel_module.async_register_panel(hass)
    hass.http.async_register_static_paths.assert_awaited_once()
    assert register.await_count == 2 and register.await_args.kwargs["webcomponent_name"] == "climate-assistant-panel"
    assert register.await_args.kwargs["sidebar_title"] == "Climate Assistant"


async def test_the_sidebar_is_renamed_and_the_dashboard_card_switched(hass, integration, monkeypatch):
    from custom_components.climate_assistant import panel as panel_module

    hass.data.setdefault(DOMAIN, {})
    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    register, remove, add_js, remove_js = AsyncMock(), MagicMock(), MagicMock(), MagicMock()
    monkeypatch.setattr(panel_module.panel_custom, "async_register_panel", register)
    monkeypatch.setattr(panel_module.frontend, "async_remove_panel", remove)
    monkeypatch.setattr(panel_module.frontend, "add_extra_js_url", add_js)
    monkeypatch.setattr(panel_module.frontend, "remove_extra_js_url", remove_js)
    assert await panel_module.async_get_settings(hass) == {"panel_title": "", "dashboard_card": False}
    await panel_module.async_save_settings(hass, {"panel_title": "  Heizung \n Zuhause ", "dashboard_card": True})
    assert await panel_module.async_get_settings(hass) == {"panel_title": "Heizung Zuhause", "dashboard_card": True}
    await panel_module.async_register_panel(hass, rename=True)
    remove.assert_called_once()
    assert register.await_args.kwargs["sidebar_title"] == "Heizung Zuhause"
    add_js.assert_called_once()
    assert "climate-assistant-card.js" in add_js.call_args.args[1]
    await panel_module.async_apply_card(hass, True)
    add_js.assert_called_once()  # not loaded twice
    await panel_module.async_apply_card(hass, False)
    remove_js.assert_called_once()
    # a name that cannot be registered after a rename: the default name keeps the entry in the sidebar
    register.reset_mock()
    register.side_effect = [RuntimeError("no"), None]
    await panel_module.async_save_settings(hass, {"panel_title": "Neu", "dashboard_card": False})
    await panel_module.async_register_panel(hass, rename=True)
    assert [c.kwargs["sidebar_title"] for c in register.await_args_list] == ["Neu", "Climate Assistant"]
    assert panel_module.clean_title("x" * 99) == "x" * 40
