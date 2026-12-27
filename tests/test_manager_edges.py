"""Edge cases of the manager: air conditioners during vacation and away, mode seeding, shutdown, logging and sensor values."""
from __future__ import annotations

from datetime import timedelta
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from homeassistant.exceptions import HomeAssistantError
from homeassistant.util import dt as dt_util

from custom_components.climate_assistant import manager as manager_mod

from .conftest import EXT, TRV, WINDOW, trv_state

AC = "climate.ac"
AC_OPTS = {"entities": [TRV, AC], "devices": {AC: {"device_type": "ac"}}}
MODES = ("off", "cool", "heat", "dry", "auto")


def ac_state(hass, state, target=24.0, cur=26.0, **attrs):
    trv_state(hass, state, target=target, cur=cur, modes=MODES, entity_id=AC)
    if attrs:
        cur_state = hass.states.get(AC)
        hass.states.async_set(AC, state, {**cur_state.attributes, **attrs})


# ------------------------------------------------------------- vacation / away with air conditioners
async def test_vacation_raises_a_cooling_ac_and_restores_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", target=22.0)
    manager = await make_manager({**AC_OPTS, "away_cool": 27})
    await manager.async_set_vacation(True)
    assert manager._data["devices"][AC]["target"] == 27.0  # raised, never cooled down to the setback of a radiator
    await manager.async_set_vacation(False)
    assert manager._data["devices"][AC]["target"] == 22.0


async def test_vacation_leaves_an_ac_that_is_off_alone(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "off", target=24.0)
    manager = await make_manager(AC_OPTS)
    ac_state(hass, "off", target=24.0)  # (the start switched it to its seeded mode)
    before = manager._data["devices"][AC].get("target")
    await manager.async_set_vacation(True)
    assert manager._data["devices"][AC].get("target") == before


async def test_a_device_without_a_wish_of_its_own_gets_none_back_after_vacation(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._data["devices"][TRV].pop("target", None)
    await manager.async_set_vacation(True)
    assert manager._data["devices"][TRV].get("target") is not None  # the setback
    manager._data["devices"][TRV]["vacation_prev"] = None
    await manager.async_set_vacation(False)
    assert "target" not in manager._data["devices"][TRV]


async def test_away_skips_a_cooling_only_device_and_clears_a_missing_wish(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", target=24.0)
    manager = await make_manager({**AC_OPTS, "profiles": {"away": 16}})
    manager.cooling_only = lambda entity_id: entity_id == AC
    await manager._async_apply_away(True, apply=False)
    assert "away_prev" not in manager._data["devices"][AC]
    manager._data["devices"][TRV]["away_prev"] = None
    manager._data["away"] = True
    await manager._async_apply_away(False, apply=False)
    assert "target" not in manager._data["devices"][TRV]


async def test_away_keeps_the_target_of_an_ac_that_is_off(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "off", target=24.0)
    manager = await make_manager({**AC_OPTS, "profiles": {"away": 16}})
    ac_state(hass, "off", target=24.0)
    manager._data["devices"][AC].pop("away_prev", None)
    await manager._async_apply_away(True, apply=False)
    assert "away_prev" not in manager._data["devices"][AC]


async def test_summer_mode_ends_away_first(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._data["away"] = True
    await manager._async_apply_summer(True, None)
    assert manager.summer is True and manager.away is False


async def test_switching_off_an_unavailable_device_waits_for_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    hass.states.async_set(TRV, "unavailable")
    hass.calls.clear()
    await manager._async_switch_off(TRV)
    assert hass.calls == []


# ------------------------------------------------------------------ start and stop
async def test_startup_waits_for_home_assistant_and_stop_cancels_everything(hass, make_manager, monkeypatch):
    trv_state(hass, "heat", target=21)
    monkeypatch.setattr(type(hass), "is_running", property(lambda self: False))
    manager = await make_manager(start=False)
    await manager.async_start()
    assert manager._started_unsub is not None and not manager._started
    monkeypatch.undo()
    await manager._async_on_started(None)
    assert manager._started and manager._started_unsub is None

    for name in ("_timers", "_retry_timers", "_ac_timers"):
        getattr(manager, name)["x"] = MagicMock()
    manager._away_timer = MagicMock()
    manager._started_unsub = MagicMock()
    stops = [t for n in ("_timers", "_retry_timers", "_ac_timers") for t in [getattr(manager, n)["x"]]] + [manager._away_timer, manager._started_unsub]
    await manager.async_stop()
    assert all(s.called for s in stops)
    assert manager._timers == {} and manager._away_timer is None and manager._started_unsub is None


async def test_removed_devices_lose_their_leftovers(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool")
    manager = await make_manager(AC_OPTS)
    cancel = MagicMock()
    manager._pushed[AC] = 1
    manager._ac_timers[AC] = cancel
    manager._mode_since[AC] = 1
    manager._data.setdefault("ac_run", {})[AC] = {"filter": 3, "days": {}}
    manager.entry.options = {**manager.entry.options, "entities": [TRV]}
    await manager.async_reconfigure()
    assert AC not in manager._pushed and AC not in manager._ac_timers and AC not in manager._mode_since
    assert AC not in manager._data["ac_run"] and cancel.called


# --------------------------------------------------------------------- the log
async def test_a_log_line_with_missing_fields_falls_back_to_its_kind(hass, make_manager, monkeypatch):
    manager = await make_manager()
    monkeypatch.setitem(manager_mod._MESSAGES, "x_kind", "needs {nothing}")
    manager._event(None, "x_kind")
    assert manager._data["log"][-1]["msg"] == "x_kind"


async def test_a_broken_log_listener_does_not_break_the_controller(hass, make_manager):
    manager = await make_manager()
    good = []

    def broken(entry):
        raise RuntimeError("panel gone")

    manager.async_add_log_listener(broken)
    manager.async_add_log_listener(good.append)
    manager._event(None, "start", count=1)
    assert len(good) == 1


async def test_frequent_log_lines_are_saved_in_one_slow_batch(hass, make_manager):
    manager = await make_manager()
    manager._slow_save = object()
    manager._save(slow=True)  # one batch is already waiting
    manager._slow_save = None
    await manager._flush_slow(dt_util.utcnow())
    assert manager._slow_save is None


# --------------------------------------------------------------- seeding the wish
async def test_the_mode_of_an_off_device_is_seeded_from_its_modes(hass, make_manager):
    trv_state(hass, "off", target=5, modes=("off", "auto"))
    manager = await make_manager({"devices": {TRV: {}}}, stored={"devices": {}, "applied": {}})
    assert manager._data["devices"][TRV]["mode"] == "auto"  # no heat mode: the first mode that is not off


async def test_an_off_device_that_only_knows_off_keeps_no_mode(hass, make_manager):
    trv_state(hass, "off", target=5, modes=("off",))
    manager = await make_manager()
    assert manager._data["devices"][TRV]["mode"] == "off"


# ----------------------------------------------------------------- sensor values
async def test_battery_low_binary_sensor_state(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._device_entities[TRV] = ["binary_sensor.bat"]
    manager._device_meta["binary_sensor.bat"] = {"domain": "binary_sensor", "device_class": "battery"}
    assert manager.battery_low(TRV) is None  # the sensor does not exist yet
    hass.states.async_set("binary_sensor.bat", "on")
    assert manager.battery_low(TRV) is True
    hass.states.async_set("binary_sensor.bat", "off")
    assert manager.battery_low(TRV) is False


async def test_a_bad_tilt_threshold_counts_as_zero(hass, make_manager):
    manager = await make_manager({"tilt_threshold": "abc"})
    assert manager.tilt_threshold() == 0.0


async def test_a_non_numeric_external_sensor_is_ignored(hass, make_manager):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(EXT, "warm")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": EXT}}})
    assert manager.ext_temp(TRV) is None


async def test_number_of_reads_only_real_numbers(hass, make_manager):
    manager = await make_manager()
    hass.states.async_set("sensor.n", "abc")
    assert manager._number_of("sensor.n") is None
    hass.states.async_set("sensor.n", "unavailable")
    assert manager._number_of("sensor.n") is None
    hass.states.async_set("sensor.n", "2.5")
    assert manager._number_of("sensor.n") == 2.5


# -------------------------------------------------------------------------- Shelly
async def test_shelly_address_needs_a_gen1_device_with_a_host(hass, make_manager, monkeypatch):
    manager = await make_manager()
    ent = SimpleNamespace(entity_id=TRV, config_entry_id="cfg")
    monkeypatch.setattr(manager_mod.er, "async_get", lambda _hass: SimpleNamespace(async_get=lambda _id: ent))

    def entry(**data):
        return SimpleNamespace(domain="shelly", data=data)

    cases = [({"gen": 2, "host": "h"}, "Gen1"), ({"gen": 1}, "no address")]
    for data, text in cases:
        hass.config_entries.async_get_entry = lambda _id, d=data: entry(**d)
        with pytest.raises(HomeAssistantError, match=text):
            manager._shelly_target(ent.entity_id)
    hass.config_entries.async_get_entry = lambda _id: entry(gen=1, host="10.0.0.5", username="u", password="p")
    host, auth = manager._shelly_target(ent.entity_id)
    assert host == "10.0.0.5" and auth.login == "u"
    hass.config_entries.async_get_entry = lambda _id: entry(gen=1, host="10.0.0.5")
    assert manager._shelly_target(ent.entity_id) == ("10.0.0.5", None)


# =============================================================== timers and guards
@pytest.fixture
def later(monkeypatch):
    """Capture the callbacks the manager hands to the timers instead of waiting for them."""
    scheduled = []

    def fake(hass, delay, cb):
        scheduled.append((delay, cb))
        return lambda: None

    monkeypatch.setattr(manager_mod, "async_call_later", fake)
    monkeypatch.setattr(manager_mod, "_call_later_slow", fake)
    return scheduled


async def test_presence_without_a_usable_entity_is_unknown(hass, make_manager):
    manager = await make_manager({"presence_entities": ["person.a", "person.b"]})
    hass.states.async_set("person.a", "unknown")
    assert manager.presence_home() is None
    hass.states.async_set("person.b", "not_home")
    assert manager.presence_home() is False


async def test_away_and_summer_do_nothing_twice(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"profiles": {"away": 16}})
    await manager._async_apply_away(True, apply=False)
    log = len(manager._data["log"])
    await manager._async_apply_away(True, apply=False)
    assert len(manager._data["log"]) == log
    await manager._async_apply_summer(False, None)  # it is not summer
    assert len(manager._data["log"]) == log


async def test_a_paused_device_without_contacts_stays_paused(hass, make_manager):
    trv_state(hass, "off", target=5)
    manager = await make_manager({"devices": {TRV: {}}})
    manager._data["devices"][TRV]["paused"] = True
    await manager._async_reconcile(TRV, immediate=False)
    assert hass.states.get(TRV).state == "off"


async def test_a_window_that_changed_before_the_timer_fires_changes_nothing(hass, make_manager, later):
    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "off")
    manager = await make_manager({"devices": {TRV: {"window_sensors": [WINDOW], "window_open_delay": 60, "window_close_delay": 60}}})
    later.clear()
    hass.states.async_set(WINDOW, "on")
    await manager._async_reconcile(TRV, immediate=False)
    assert later
    hass.states.async_set(WINDOW, "off")  # closed again within the delay
    await later[-1][1](None)
    assert not manager._data["devices"][TRV].get("paused")
    assert hass.states.get(TRV).state == "heat"


async def test_applying_to_an_unavailable_device_waits_for_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    hass.states.async_set(TRV, "unavailable")
    hass.calls.clear()
    await manager._async_apply(TRV)
    assert hass.calls == []


async def test_failed_commands_are_retried_once_per_device(hass, make_manager, later):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    later.clear()
    manager._schedule_retry(TRV)
    manager._schedule_retry(TRV)  # already waiting
    assert len(later) == 1
    manager._retry_timers.pop(TRV)
    await later[0][1](None)  # it works now: the counter starts again
    assert TRV not in manager._retry_count


# ------------------------------------------------------------ air conditioner helpers
def variant(**kw):
    base = {"pv": None, "pv_min": None, "pv_delta": None, "mode": "cool", "hum": None, "hum_target": None}
    return {**base, **kw}


async def test_solar_boost_needs_a_reading_and_switches_with_hysteresis(hass, make_manager):
    manager = await make_manager(AC_OPTS)
    v = variant(pv="sensor.pv", pv_min=1000, pv_delta=2, entity=AC)
    assert manager._pv_boost(v) == 0.0  # no reading yet
    hass.states.async_set("sensor.pv", "1200")
    assert manager._pv_boost(v) == 2.0
    hass.states.async_set("sensor.pv", "900")
    assert manager._pv_boost(v) == 2.0  # still on: it only switches off 20 % below the limit
    hass.states.async_set("sensor.pv", "700")
    assert manager._pv_boost(v) == 0.0


async def test_dry_mode_waits_for_a_humidity_reading(hass, make_manager):
    manager = await make_manager(AC_OPTS)
    v = variant(mode="dry", hum="sensor.hum", hum_target=50)
    assert manager._dry_enough(AC, v) is False  # no reading: keep drying
    hass.states.async_set("sensor.hum", "45")
    assert manager._dry_enough(AC, v) is True


async def test_the_compressor_wait_is_applied_once_and_then_again(hass, make_manager, later):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", target=24.0)
    manager = await make_manager(AC_OPTS)
    later.clear()
    manager._ac_later(AC, 30)
    manager._ac_later(AC, 30)  # one timer is enough
    assert len(later) == 1 and later[0][0] == 31
    manager._ac_timers.pop(AC)
    hass.calls.clear()
    manager._data["devices"][AC]["mode"] = "heat"
    await later[0][1](None)
    assert any(c[0] == "set_hvac_mode" for c in hass.calls) and AC not in manager._ac_timers
    manager._ac_later(AC, 5)
    manager._ac_timers.pop(AC)
    manager._started = False
    hass.calls.clear()
    await later[-1][1](None)  # stopped meanwhile: nothing is sent
    assert hass.calls == []


async def test_the_runtime_of_an_ac_counts_only_while_it_works(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", hvac_action="cooling")
    manager = await make_manager(AC_OPTS)
    now = dt_util.utcnow()
    manager._track_ac_runtime(now)
    assert manager._data["ac_run"][AC]["filter"] == 1
    ac_state(hass, "cool", hvac_action="idle")
    manager._track_ac_runtime(now)
    assert manager._data["ac_run"][AC]["filter"] == 1  # idle: not counted
    ac_state(hass, "off")
    manager._track_ac_runtime(now)
    assert manager._data["ac_run"][AC]["filter"] == 1
    ac_state(hass, "cool", hvac_action=None)
    hass.states.async_set(AC, "fan_only")  # no action, a mode that does not run the compressor... still counts as running
    manager._track_ac_runtime(now)
    row = manager._data["ac_run"][AC]
    row["days"].update({f"2020-01-{d:02d}": 5 for d in range(1, 20)})
    manager._track_ac_runtime(now)
    assert len(row["days"]) == 14  # only the last two weeks are kept


async def test_ac_extras_wait_for_a_running_device_and_a_known_service(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", fan_modes=["low", "high"], fan_mode="low")
    manager = await make_manager(AC_OPTS)
    dev = manager._data["devices"][AC]
    dev["ac_extras"] = {"id": "v1", "fan": "high"}
    ac_state(hass, "off", fan_modes=["low", "high"], fan_mode="low")
    await manager._async_apply_ac_extras(AC)
    assert dev.get("ac_extras_done") != "v1"  # off: not yet
    ac_state(hass, "cool", fan_modes=["low", "high"], fan_mode="low")
    await manager._async_apply_ac_extras(AC)  # no set_fan_mode service in this Home Assistant: skipped
    assert dev["ac_extras_done"] == "v1"
    assert not any(c[0] == "set_fan_mode" for c in hass.calls)


async def test_an_ac_in_heat_cool_gets_a_range_inside_its_limits(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "heat_cool", target_temp_low=18.0, target_temp_high=20.0)
    hass.states.async_set(AC, "heat_cool", {**hass.states.get(AC).attributes, "hvac_modes": ["off", "heat_cool"]})
    manager = await make_manager({**AC_OPTS, "devices": {AC: {"device_type": "ac", "ac_min_temp": 19, "ac_max_temp": 21}}})
    manager._data["devices"][AC].update({"mode": "heat_cool", "target_low": 17.0, "target_high": 25.0})
    seen = []

    async def call(entity_id, service, data):
        seen.append(data)

    manager._call = call
    await manager._async_apply(AC)
    assert seen and seen[0]["target_temp_low"] == 19.0 and seen[0]["target_temp_high"] == 21.0
    manager._data["devices"][AC].update({"target_low": 20.0, "target_high": 20.2})
    seen.clear()
    await manager._async_apply(AC)
    assert seen and seen[0]["target_temp_high"] > seen[0]["target_temp_low"]  # kept apart by one step


# =============================================================== state events and the minute tick
async def _settle(hass):
    await hass.async_block_till_done()


async def test_pausing_an_unavailable_device_waits_for_it(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    hass.states.async_set(TRV, "unavailable")
    hass.calls.clear()
    await manager._async_pause(TRV)
    assert manager._data["devices"][TRV]["paused"] is True and hass.calls == []


async def test_a_heater_that_is_unavailable_is_not_forced_on(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"keep_heating": True})
    hass.states.async_set(TRV, "unavailable")
    assert manager._must_stay_on(TRV) is False


async def test_a_device_without_a_wish_is_left_alone(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._data["devices"][TRV].pop("target", None)
    hass.calls.clear()
    await manager._async_apply(TRV)
    assert not any(c[0] == "set_temperature" for c in hass.calls)


async def test_a_failing_pulse_analysis_does_not_stop_the_events(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager.heating.watched = lambda: {"sensor.pulse"}

    def broken(*args):
        raise RuntimeError("bad pulse")

    manager.heating.on_state = broken
    event = SimpleNamespace(data={"entity_id": "sensor.pulse", "new_state": None, "old_state": None})
    await manager._async_state_event(event)  # nothing is raised


async def test_a_contact_of_a_shutter_is_passed_on(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    seen = []

    async def changed():
        seen.append(1)

    manager.covers.watched = lambda: ["binary_sensor.shutter_contact"]
    manager.covers.async_contacts_changed = changed
    await manager._async_state_event(SimpleNamespace(data={"entity_id": "binary_sensor.shutter_contact", "new_state": None, "old_state": None}))
    assert seen


async def test_a_valve_sensor_is_logged(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"devices": {TRV: {"valve_sensor": "sensor.valve"}}})
    logged = []
    manager._log_valve = lambda entity_id: logged.append(entity_id)
    await manager._async_state_event(SimpleNamespace(data={"entity_id": "sensor.valve", "new_state": None, "old_state": None}))
    assert logged == [TRV]


async def test_the_radiators_linked_to_an_ac_follow_its_mode(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool")
    manager = await make_manager({**AC_OPTS, "devices": {AC: {"device_type": "ac", "linked_trvs": [TRV, AC, "climate.other"]}}})
    applied = []
    real = manager._async_apply

    async def spy(entity_id):
        applied.append(entity_id)
        await real(entity_id)

    manager._async_apply = spy
    await manager._async_device_event(AC, hass.states.get(AC), SimpleNamespace(state="heat", attributes={"hvac_action": "heating"}))
    assert applied == [TRV]  # not itself, not a device that is not managed


async def test_a_change_of_a_paused_device_is_not_adopted(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._data["devices"][TRV]["paused"] = True
    manager._ignore_until.pop(TRV, None)
    old = hass.states.get(TRV)
    trv_state(hass, "heat", target=25)
    await manager._async_device_event(TRV, old, hass.states.get(TRV))
    assert manager._data["devices"][TRV]["target"] == 21.0


async def test_a_change_at_the_thermostat_is_adopted_minus_the_external_shift(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=22.0)
    hass.states.async_set(EXT, "20.0")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": EXT}}})
    manager._ignore_until.pop(TRV, None)
    manager._retry_timers.pop(TRV, None)
    manager._sent_at.pop(TRV, None)
    manager._last_sent.pop(TRV, None)
    old = hass.states.get(TRV)
    trv_state(hass, "heat", target=24, cur=22.0)  # somebody turned the knob: 24 on a thermostat that reads 2 degrees too warm
    await manager._async_device_event(TRV, old, hass.states.get(TRV))
    assert manager._data["devices"][TRV]["target"] == 22.0


async def test_the_offset_update_has_many_reasons_to_wait(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=22.0)
    hass.states.async_set(EXT, "20.0")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": EXT}}})
    sent = []

    async def apply(entity_id):
        sent.append(entity_id)

    manager._async_apply = apply
    dev = manager._data["devices"][TRV]
    dev["paused"] = True
    await manager._async_update_offset(TRV)
    dev["paused"] = False
    hass.states.async_set(TRV, "unavailable")
    await manager._async_update_offset(TRV)
    trv_state(hass, "heat", target=21, cur=22.0)
    import time
    setpoint = manager._setpoint(TRV, 21.0, hass.states.get(TRV))
    manager._last_sent[TRV] = (time.monotonic(), setpoint + 3)
    await manager._async_update_offset(TRV)  # sent a moment ago
    manager._last_sent[TRV] = (time.monotonic() - 1000, setpoint)
    await manager._async_update_offset(TRV)  # nothing to change
    assert sent == []
    manager._last_sent[TRV] = (time.monotonic() - 1000, setpoint + 2)
    await manager._async_update_offset(TRV)
    assert sent == [TRV]


async def test_the_minute_tick_survives_failing_steps(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    now = dt_util.utcnow()
    manager._started = False
    await manager._async_minute(now)  # not started: nothing happens

    def broken(*a):
        raise RuntimeError("boom")

    manager._started = True
    manager._learn_tick = broken
    manager._sample_history = broken
    manager.heating.async_tick = lambda _now: broken()
    await manager._async_minute(now)  # logs and carries on


async def test_a_reading_that_is_not_a_number_is_no_temperature(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    hass.states.async_set(TRV, "heat", {"current_temperature": "n/a"})
    assert manager._current_temperature(TRV) is None


async def test_the_history_of_a_removed_device_is_dropped(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._data.setdefault("device_history", {})["climate.gone"] = [[1, 20, 21, None]]
    manager._sample_device_history(int(dt_util.utcnow().timestamp()))
    assert "climate.gone" not in manager._data["device_history"]


# ------------------------------------------------------------------- schedules
def test_times_that_are_not_times():
    assert manager_mod.ClimateManager._minutes("ab") is None
    assert manager_mod.ClimateManager._minutes("07:30") == 450


async def test_an_entry_without_a_valid_time_is_never_active(hass, make_manager):
    manager = await make_manager()
    assert manager._entry_active({"start": "xx", "end": "12:00", "days": [0, 1, 2, 3, 4, 5, 6]}, dt_util.now()) is False
    schedule = {"enabled": True, "entries": [{"start": "xx", "end": "12:00", "days": [0]}], "variants": [{"entries": [{"start": "01:00", "end": "02:00", "days": [0]}]}]}
    assert len(manager._entries_of(schedule)) == 2
    assert manager.schedule_state(schedule)[0] in (True, False)  # the broken entry is skipped


async def test_a_failing_ac_plan_does_not_stop_the_others(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool")
    plan = {"id": "p", "name": "AC", "kind": "ac", "enabled": True, "entities": [AC], "entries": [], "variants": [{"id": "v", "season": "", "ac_mode": "cool", "entries": []}]}
    manager = await make_manager({**AC_OPTS, "schedules": [plan]})

    async def broken(entity_id, now):
        raise RuntimeError("boom")

    manager._async_run_ac = broken
    manager._data["applied"].clear()
    await manager._async_run_schedules()  # logs, does not raise


async def test_an_ac_plan_outside_its_windows_may_leave_the_device_as_it_is(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", target=24.0)
    tomorrow = (dt_util.now().weekday() + 1) % 7
    plan = {"id": "p", "name": "AC", "kind": "ac", "enabled": True, "entities": [AC], "ac_mode": "cool", "ac_off": False,
            "entries": [{"days": [tomorrow], "start": "10:00", "end": "11:00"}]}
    manager = await make_manager({**AC_OPTS, "schedules": [plan]})
    manager._data["applied"].clear()
    await manager._async_run_schedules()
    assert manager._data["devices"][AC].get("mode") != "off"


async def test_an_ac_with_a_range_but_no_single_target_gets_nothing_in_cool_mode(hass, make_manager):
    trv_state(hass, "heat", target=21)
    ac_state(hass, "cool", target=24.0, target_temp_low=18.0, target_temp_high=22.0)
    manager = await make_manager(AC_OPTS)
    manager._data["devices"][AC].update({"mode": "cool", "target": None, "target_low": 18.0, "target_high": 22.0})
    hass.calls.clear()
    await manager._async_apply(AC)
    assert not any(c[0] == "set_temperature" for c in hass.calls)


async def test_a_valve_and_a_battery_sensor_of_the_same_device_are_logged(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager()
    manager._device_entities[TRV] = ["sensor.trv_valve_position", "sensor.trv_battery"]
    manager._device_meta["sensor.trv_valve_position"] = {"domain": "sensor", "text": "valve_position"}
    manager._device_meta["sensor.trv_battery"] = {"domain": "sensor", "device_class": "battery"}
    valves, batteries = [], []
    manager._log_valve = valves.append
    manager._log_battery = batteries.append
    for sensor in ("sensor.trv_valve_position", "sensor.trv_battery"):
        await manager._async_state_event(SimpleNamespace(data={"entity_id": sensor, "new_state": None, "old_state": None}))
    assert valves == [TRV] and batteries == [TRV]


async def test_one_failing_step_of_the_start_up_does_not_stop_the_others(hass, make_manager, caplog, monkeypatch):
    manager = await make_manager(start=False)

    async def broken(*args, **kwargs):
        raise RuntimeError("summer entity broke")

    monkeypatch.setattr(manager, "_async_sync_summer", broken)
    monkeypatch.setattr(manager, "_sample_history", lambda force=False: (_ for _ in ()).throw(RuntimeError("history")))
    notified = []
    manager.async_add_listener(lambda: notified.append(1))
    await manager._async_startup()
    assert notified and "summer failed" in caplog.text and "sampling the history failed" in caplog.text


async def test_two_option_saves_in_a_row_are_applied_one_after_the_other(hass, make_manager, monkeypatch):
    import asyncio

    manager = await make_manager()
    running, overlap = [], []

    async def slow():
        running.append(1)
        overlap.append(len(running))
        await asyncio.sleep(0.01)
        running.pop()

    monkeypatch.setattr(manager, "_async_reconfigure", slow)
    await asyncio.gather(manager.async_reconfigure(), manager.async_reconfigure())
    assert max(overlap) == 1
