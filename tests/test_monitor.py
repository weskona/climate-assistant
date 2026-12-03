"""Problems that need attention, and the away mode."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from .conftest import TRV, trv_state

T0 = datetime(2026, 11, 30, 12, 0, tzinfo=timezone.utc)


def minutes(n):
    return T0 + timedelta(minutes=n)


async def test_an_unreachable_device_is_a_problem_only_after_a_while(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    hass.states.async_set(TRV, "unavailable")
    assert await manager.monitor.async_evaluate(minutes(0)) is False and manager.monitor.active() == []
    assert await manager.monitor.async_evaluate(minutes(11)) is True
    [problem] = manager.monitor.active()
    assert (problem["entity_id"], problem["kind"]) == (TRV, "offline")
    assert "problem" in [e["kind"] for e in manager.log]
    hass.states.async_set(TRV, "heat", {"hvac_modes": ["off", "heat"], "temperature": 21, "current_temperature": 20})
    assert await manager.monitor.async_evaluate(minutes(12)) is True and manager.monitor.active() == []
    assert "problem_cleared" in [e["kind"] for e in manager.log]


async def test_a_device_that_takes_no_commands_is_a_problem(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager._retry_count[TRV] = 3  # the retries keep failing
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert [p["kind"] for p in manager.monitor.active()] == ["no_response"]


async def test_a_radiator_that_stays_cold_with_the_valve_open_is_a_problem(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    with patch.object(manager, "valve_position", return_value=100.0):
        await manager.monitor.async_evaluate(minutes(0))
        await manager.monitor.async_evaluate(minutes(30))
        assert manager.monitor.active() == []  # not long enough yet
        await manager.monitor.async_evaluate(minutes(50))
        [problem] = manager.monitor.active()
        assert problem["kind"] == "cold" and problem["minutes"] >= 45
        trv_state(hass, "heat", target=21, cur=19.0)  # it got warmer after all
        await manager.monitor.async_evaluate(minutes(60))
        assert manager.monitor.active() == []


async def test_a_warming_room_is_no_problem_even_with_the_valve_open(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=18.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    with patch.object(manager, "valve_position", return_value=100.0):
        for i, temp in enumerate((18.0, 18.5, 19.0, 19.5, 20.0)):
            trv_state(hass, "heat", target=21, cur=temp)
            await manager.monitor.async_evaluate(minutes(i * 15))
    assert manager.monitor.active() == []


async def test_problems_are_sent_to_the_chosen_notification_target(hass, make_manager):
    calls = []

    async def notify(call):
        calls.append(call.data)

    hass.services.async_register("notify", "mobile_app_test", notify)
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"notify_service": "notify.mobile_app_test"})
    hass.states.async_set(TRV, "unavailable")
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert len(calls) == 1 and calls[0]["title"] == "Climate Assistant" and "not reachable" in calls[0]["message"]
    await manager.monitor.async_evaluate(minutes(20))
    assert len(calls) == 1  # once per problem, not every minute


async def test_the_problem_sensor_and_the_snapshot_list_the_problems(hass, make_manager):
    from types import SimpleNamespace

    from custom_components.climate_assistant import binary_sensor
    from custom_components.climate_assistant.const import DOMAIN

    trv_state(hass, "heat", target=21)
    manager = await make_manager({}, start=False)
    entry = SimpleNamespace(entry_id="abc", async_on_unload=lambda cb: None)
    added = []
    hass.data[DOMAIN] = {"abc": manager}
    await binary_sensor.async_setup_entry(hass, entry, lambda entities: added.extend(entities))
    sensor = next(e for e in added if e.unique_id == "abc_problems")
    assert sensor.is_on is False and sensor.extra_state_attributes["count"] == 0
    manager._retry_count[TRV] = 3
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert sensor.is_on is True and sensor.extra_state_attributes["problems"][0]["kind"] == "no_response"
    assert manager.snapshot()["problems"][0]["entity_id"] == TRV


# ------------------------------------------------------------------ away mode
PERSON = "person.anna"


async def away_manager(hass, make_manager, delay=0, **extra):
    hass.states.async_set(PERSON, "home")
    trv_state(hass, "heat", target=21)
    return await make_manager({"presence_entities": [PERSON], "away_delay": delay, "profiles": {"comfort": 21, "eco": 18, "away": 16}, **extra})


async def test_nobody_home_holds_the_away_temperature_and_coming_back_restores_the_wish(hass, make_manager):
    manager = await away_manager(hass, make_manager)
    manager._dev(TRV)["target"] = 21.0
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True and manager._dev(TRV)["target"] == 16.0 and manager.snapshot()["away"] is True
    assert hass.states.get(TRV).attributes["temperature"] == 16.0
    hass.states.async_set(PERSON, "home")
    await hass.async_block_till_done()
    assert manager.away is False and manager._dev(TRV)["target"] == 21.0
    assert [e["kind"] for e in manager.log if e["kind"].startswith("away")] == ["away_on", "away_off"]


async def test_away_waits_for_the_delay_and_a_lower_wish_is_not_raised(hass, make_manager):
    manager = await away_manager(hass, make_manager, delay=10)
    manager._dev(TRV)["target"] = 14.0
    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append((delay, action))
        return lambda: None

    with patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        hass.states.async_set(PERSON, "not_home")
        await hass.async_block_till_done()
    assert manager.away is False and [d for d, _ in scheduled] == [600]  # not yet
    await scheduled[0][1](None)
    assert manager.away is True and manager._dev(TRV)["target"] == 14.0  # 14 is lower than 16: kept


async def test_somebody_back_before_the_delay_cancels_away(hass, make_manager):
    manager = await away_manager(hass, make_manager, delay=10)
    cancelled = []
    with patch("custom_components.climate_assistant.manager.async_call_later", lambda _h, _d, _a: (lambda: cancelled.append(1))):
        hass.states.async_set(PERSON, "not_home")
        await hass.async_block_till_done()
        hass.states.async_set(PERSON, "home")
        await hass.async_block_till_done()
    assert cancelled and manager.away is False


async def test_vacation_wins_over_away_and_schedules_pause_while_away(hass, make_manager):
    manager = await away_manager(hass, make_manager)
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True
    await manager.async_set_vacation(True)  # vacation takes over: away ends, the wish is given back first
    assert manager.vacation is True and manager.away is False
    await manager.async_set_vacation(False)  # nobody is home: away starts again
    assert manager.away is True


async def test_an_air_conditioner_that_cools_is_raised_in_away_mode_and_a_radiator_lowered(hass, make_manager):
    hass.states.async_set(PERSON, "home")
    trv_state(hass, "heat", target=21)
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id="climate.ac")
    manager = await make_manager({"entities": [TRV, "climate.ac"], "presence_entities": [PERSON], "away_delay": 0})
    manager._dev(TRV)["target"] = 21.0
    manager._dev("climate.ac")["target"] = 24.0
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager.away is True and manager._dev(TRV)["target"] == 16.0 and manager._dev("climate.ac")["target"] == 28.0  # an air conditioner that cools is raised, nobody needs it cool


# ------------------------------------------------------- window open too long
async def test_a_window_that_stays_open_is_reported_after_the_chosen_time(hass, make_manager):
    from .conftest import WINDOW

    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "on", {"device_class": "window"})
    manager = await make_manager({"window_alert": 20, "devices": {TRV: {"window_sensors": [WINDOW], "window_open_delay": 0}}})
    manager._dev(TRV)["paused"] = True
    await manager.monitor.async_evaluate(minutes(0))
    assert manager.monitor.active() == []
    await manager.monitor.async_evaluate(minutes(21))
    [problem] = manager.monitor.active()
    assert problem["kind"] == "window" and problem["minutes"] == 21
    hass.states.async_set(WINDOW, "off", {"device_class": "window"})
    await manager.monitor.async_evaluate(minutes(22))
    assert manager.monitor.active() == []


async def test_no_window_alert_without_the_setting(hass, make_manager):
    from .conftest import WINDOW

    trv_state(hass, "heat", target=21)
    hass.states.async_set(WINDOW, "on", {"device_class": "window"})
    manager = await make_manager({"devices": {TRV: {"window_sensors": [WINDOW]}}})
    manager._dev(TRV)["paused"] = True
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(300))
    assert manager.monitor.active() == []


# ----------------------------------------------------------- device history
async def test_every_device_keeps_a_day_of_room_wish_and_valve_samples(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=19.5)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    with patch.object(manager, "valve_position", return_value=65.0):
        manager._sample_device_history(1_800_000_000)
        manager._sample_device_history(1_800_000_000 + 300)
    rows = manager._data["device_history"][TRV]
    assert rows[-2:] == [[1_800_000_000, 19.5, 21.0, 65.0], [1_800_000_300, 19.5, 21.0, 65.0]]
    assert len(rows) >= 2 and TRV in manager.device_history(100000000)  # the window is relative to now


# ------------------------------------------------------ passive learning
async def test_heat_up_times_are_observed_and_only_suggested(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=17.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    base = datetime.now(timezone.utc)
    for minutes_needed in (30, 40, 50):
        trv_state(hass, "heat", target=21, cur=17.0)
        manager._learn_begin(TRV, 21.0, base)
        assert TRV in manager._learning
        trv_state(hass, "heat", target=21, cur=20.8)  # reached
        manager._learning[TRV]["t0"] -= minutes_needed * 60
        manager._learn_tick(datetime.now(timezone.utc))
        assert TRV not in manager._learning
    info = manager.learned_preheat(TRV)
    assert info == {"count": 3, "suggest": 40}  # the median, rounded to five minutes
    assert manager._dev(TRV).get("preheat_minutes") is None and manager.device_cfg(TRV).get("preheat_minutes") is None  # nothing is applied
    assert manager.snapshot()["devices"][0]["learn"] == info


async def test_a_disturbed_heat_up_is_not_an_observation(hass, make_manager):
    trv_state(hass, "heat", target=21, cur=17.0)
    manager = await make_manager({})
    manager._dev(TRV)["target"] = 21.0
    manager._learn_begin(TRV, 21.0, datetime.now(timezone.utc))
    manager._dev(TRV)["paused"] = True  # a window was opened
    trv_state(hass, "heat", target=21, cur=20.9)
    manager._learn_tick(datetime.now(timezone.utc))
    assert TRV not in manager._learning and manager.learned_preheat(TRV)["count"] == 0
    # nothing to observe if the room is already (nearly) warm
    trv_state(hass, "heat", target=21, cur=20.5)
    manager._dev(TRV)["paused"] = False
    manager._learn_begin(TRV, 21.0, datetime.now(timezone.utc))
    assert TRV not in manager._learning


async def test_an_attribute_update_of_the_person_does_not_restart_the_away_delay(hass, make_manager):
    manager = await away_manager(hass, make_manager, delay=10)
    from unittest.mock import patch as _patch

    scheduled = []

    def fake_call_later(_hass, delay, action):
        scheduled.append(delay)
        return lambda: None

    with _patch("custom_components.climate_assistant.manager.async_call_later", fake_call_later):
        hass.states.async_set(PERSON, "not_home", {"latitude": 1.0})
        await hass.async_block_till_done()
        hass.states.async_set(PERSON, "not_home", {"latitude": 1.1})  # GPS moves, the state stays
        hass.states.async_set(PERSON, "not_home", {"latitude": 1.2})
        await hass.async_block_till_done()
    assert scheduled == [600]


async def test_an_unreachable_thermostat_gets_the_away_temperature_too(hass, make_manager):
    manager = await away_manager(hass, make_manager)
    manager._dev(TRV)["target"] = 21.0
    hass.states.async_set(TRV, "unavailable")
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager._dev(TRV)["target"] == 16.0  # it will get it when it is back


async def test_the_end_of_vacation_sends_the_plan_without_a_jump_through_the_old_wish(hass, make_manager):
    from .conftest import trv_state as _trv

    _trv(hass, "heat", target=21)
    manager = await make_manager({"schedules": [{"id": "s1", "name": "W", "enabled": True, "entities": [TRV], "kind": "heating", "target": 22.0, "setback": 17.0,
                                                  "entries": [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]}]})
    await manager.async_set_target(TRV, 19)  # a wish of its own before the vacation
    sent = []

    async def set_temperature(call):
        sent.append(call.data["temperature"])
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], cur.state, {**cur.attributes, "temperature": call.data["temperature"]})

    await manager.async_set_vacation(True)
    hass.services.async_remove("climate", "set_temperature")
    hass.services.async_register("climate", "set_temperature", set_temperature)
    await manager.async_set_vacation(False)
    assert sent == [22.0]


async def test_a_silent_external_sensor_is_not_used_any_more(hass, make_manager):
    from unittest.mock import patch as _patch

    from datetime import timedelta
    from homeassistant.util import dt as real_dt

    trv_state(hass, "heat", cur=24.0, target=21)
    hass.states.async_set("sensor.room", "20.0")
    manager = await make_manager({"devices": {TRV: {"temp_sensor": "sensor.room"}}})
    assert manager.ext_temp(TRV) == 20.0
    with _patch("custom_components.climate_assistant.manager.dt_util.utcnow", return_value=real_dt.utcnow() + timedelta(hours=4)):
        assert manager.ext_temp(TRV) is None  # silent for four hours: the thermostat's own value counts


async def test_unimportant_changes_are_saved_in_one_go(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({})
    manager._save(slow=True)
    first = manager._slow_save
    manager._save(slow=True)
    assert first is not None and manager._slow_save is first  # one pending write, not one per change
    await manager.async_stop()
    assert manager._slow_save is None


# ------------------------------------------------ radiators and air conditioners
AC = "climate.ac"


def _ac_plan(**extra):
    return {"id": "p1", "name": "Büro", "kind": "heating", "enabled": True, "entities": [AC, TRV], "target": 21.0, "setback": 17.0,
            "entries": [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}], **extra}


async def test_the_device_type_is_recognised_and_can_be_chosen(hass, make_manager):
    trv_state(hass, "heat", target=21)
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    hass.states.async_set("climate.pump", "heat", {"hvac_modes": ["off", "heat"], "temperature": 22, "current_temperature": 20})
    manager = await make_manager({"entities": [TRV, AC, "climate.pump"], "devices": {"climate.pump": {"device_type": "ac"}}})
    assert (manager.device_type(TRV), manager.device_type(AC), manager.device_type("climate.pump")) == ("radiator", "ac", "ac")  # a heat pump is chosen by hand
    manager.options["devices"][AC] = {"device_type": "radiator"}
    assert manager.device_type(AC) == "radiator"  # the choice wins
    snap = {d["entity_id"]: d["device_type"] for d in manager.snapshot()["devices"]}
    assert snap[TRV] == "radiator" and snap[AC] == "radiator"


async def test_an_air_conditioner_follows_its_own_mode_in_the_plan_and_may_heat(hass, make_manager):
    from datetime import datetime, timezone
    from unittest.mock import patch as _patch

    trv_state(hass, "heat", target=21)
    trv_state(hass, "off", target=24, modes=("off", "cool", "heat", "heat_cool"), entity_id=AC)
    manager = await make_manager({"entities": [TRV, AC], "schedules": [_ac_plan(ac_mode="heat", ac_target=23.0)]}, start=False)
    sent = []

    async def set_mode(call):
        sent.append(("mode", call.data["entity_id"], call.data["hvac_mode"]))
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], call.data["hvac_mode"], dict(cur.attributes))

    async def set_temp(call):
        sent.append(("temp", call.data["entity_id"], call.data["temperature"]))
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], cur.state, {**cur.attributes, "temperature": call.data["temperature"]})

    hass.services.async_register("climate", "set_hvac_mode", set_mode)
    hass.services.async_remove("climate", "set_temperature")
    hass.services.async_register("climate", "set_temperature", set_temp)
    manager._started = True
    await manager._async_run_schedules()  # Monday noon (the test clock): the plan is active
    assert ("mode", AC, "heat") in sent and ("temp", AC, 23.0) in sent  # the air conditioner heats to its own target
    assert ("temp", TRV, 21.0) not in [x for x in sent if x[1] == AC]  # the radiator keeps the plan's target (21 is what it has)
    # outside the windows it goes off (default), the radiator goes to the setback
    manager.options["schedules"] = [_ac_plan(ac_mode="heat", ac_target=23.0, entries=[{"days": [6], "start": "00:00", "end": "01:00"}])]
    manager._data["applied"].clear()
    sent.clear()
    await manager._async_run_schedules()
    assert ("mode", AC, "off") in sent and manager._dev(TRV)["target"] == 17.0


async def test_a_plan_without_an_air_conditioner_mode_treats_it_like_a_radiator(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    manager = await make_manager({"entities": [AC], "schedules": [_ac_plan(entities=[AC])]}, start=False)
    manager._started = True
    await manager._async_run_schedules()
    assert manager._dev(AC)["target"] == 21.0 and manager._dev(AC).get("mode") != "off"


async def test_an_air_conditioner_that_heats_is_lowered_in_away_mode_one_that_cools_is_not(hass, make_manager):
    hass.states.async_set(PERSON, "home")
    trv_state(hass, "heat", target=22, modes=("off", "cool", "heat"), entity_id="climate.ac_heat")
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    manager = await make_manager({"entities": ["climate.ac_heat", AC], "presence_entities": [PERSON], "away_delay": 0, "profiles": {"comfort": 21, "eco": 18, "away": 16}})
    manager._dev("climate.ac_heat")["target"] = 22.0
    manager._dev(AC)["target"] = 24.0
    hass.states.async_set(PERSON, "not_home")
    await hass.async_block_till_done()
    assert manager._dev("climate.ac_heat")["target"] == 16.0 and manager._dev(AC)["target"] == 28.0  # the one that cools is raised to the away cooling target


async def _service_log(hass):
    sent = []

    async def set_mode(call):
        sent.append((call.data["entity_id"], call.data["hvac_mode"]))
        cur = hass.states.get(call.data["entity_id"])
        hass.states.async_set(call.data["entity_id"], call.data["hvac_mode"], dict(cur.attributes))

    hass.services.async_remove("climate", "set_hvac_mode")
    hass.services.async_register("climate", "set_hvac_mode", set_mode)
    return sent


async def test_a_cooling_only_air_conditioner_is_off_in_winter_and_left_alone_in_summer(hass, make_manager):
    trv_state(hass, "heat", target=21)
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    sent = await _service_log(hass)
    manager = await make_manager({"entities": [TRV, AC], "devices": {AC: {"cooling_only": True}}, "schedules": [_ac_plan(ac_mode="cool")]})
    assert (AC, "off") in sent and hass.states.get(AC).state == "off"  # winter: switched off at the start
    assert not any(x[0] == TRV for x in sent)  # the radiator is not touched
    assert next(d for d in manager.snapshot()["devices"] if d["entity_id"] == AC)["cooling_only"] is True
    # somebody switches it on in winter: it goes off again
    sent.clear()
    manager._ignore_until.clear()
    hass.states.async_set(AC, "cool", dict(hass.states.get(AC).attributes))
    await hass.async_block_till_done()
    assert (AC, "off") in sent
    # summer: Climate Assistant does not switch it off, and a manual start stays
    await manager.async_set_summer(True)
    sent.clear()
    manager._ignore_until.clear()
    hass.states.async_set(AC, "cool", dict(hass.states.get(AC).attributes))
    await hass.async_block_till_done()
    assert (AC, "off") not in sent and hass.states.get(AC).state == "cool"
    # the plan does not touch it, and away mode neither
    assert manager._dev(AC).get("mode") != "heat"


async def test_cooling_only_needs_an_air_conditioner(hass, make_manager):
    trv_state(hass, "heat", target=21)
    manager = await make_manager({"entities": [TRV], "devices": {TRV: {"cooling_only": True}}})
    assert manager.cooling_only(TRV) is False  # a radiator thermostat is never "cooling only"


async def test_an_air_conditioner_schedule_switches_mode_and_target_and_leaves_radiators_alone(hass, make_manager):
    trv_state(hass, "heat", target=21)
    trv_state(hass, "off", target=24, modes=("off", "cool", "heat", "heat_cool"), entity_id=AC)
    plan = {"id": "a1", "name": "Kühlen", "kind": "ac", "enabled": True, "entities": [AC, TRV], "ac_mode": "cool", "ac_target": 23.0,
            "entries": [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]}
    manager = await make_manager({"entities": [TRV, AC], "schedules": [plan]}, start=False)
    manager._started = True
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "cool" and manager._dev(AC)["target"] == 23.0
    assert manager._schedules_for(TRV) == []  # an air conditioner plan is not for a radiator, even if it is listed
    # outside the window: off by default; with "leave as is" nothing changes
    plan["entries"] = [{"days": [6], "start": "00:00", "end": "01:00"}]
    manager._data["applied"].clear()
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "off"
    plan["ac_off"] = False
    manager._dev(AC)["mode"] = "heat"
    manager._data["applied"].clear()
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "heat"


def _ac_variants_plan(**extra):
    allday = [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]
    return {"id": "v1", "name": "Klima", "kind": "ac", "enabled": True, "entities": [AC], "entries": [], "variants": [
        {"season": "winter", "ac_mode": "heat", "ac_target": 22.0, "ac_off": True, "entries": allday},
        {"season": "summer", "ac_mode": "cool", "ac_target": 24.0, "ac_off": True, "entries": allday},
    ], **extra}


async def test_an_air_conditioner_plan_has_a_variant_for_winter_and_one_for_summer(hass, make_manager):
    trv_state(hass, "heat", target=21)
    trv_state(hass, "off", target=25, modes=("off", "cool", "heat", "heat_cool"), entity_id=AC)
    sent = await _service_log(hass)
    manager = await make_manager({"entities": [TRV, AC], "schedules": [_ac_variants_plan()], "devices": {AC: {"min_on_minutes": 0, "min_off_minutes": 0}}})
    assert manager._dev(AC)["mode"] == "heat" and manager._dev(AC)["target"] == 22.0  # winter mode: the winter variant
    assert hass.states.get(AC).state == "heat"
    sent.clear()
    await manager.async_set_summer(True)
    await hass.async_block_till_done()
    assert manager._dev(AC)["mode"] == "cool" and manager._dev(AC)["target"] == 24.0  # summer mode: the summer variant, the air conditioner is not switched off
    assert hass.states.get(AC).state == "cool"
    assert (AC, "off") not in sent and (TRV, "off") in sent  # the radiator goes off in summer, as always
    await manager.async_set_summer(False)
    await hass.async_block_till_done()
    assert manager._dev(AC)["mode"] == "heat" and manager._dev(AC)["target"] == 22.0


async def test_outside_the_windows_of_the_variant_the_air_conditioner_goes_off(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    plan = _ac_variants_plan()
    plan["variants"][0]["entries"] = [{"days": [6], "start": "00:00", "end": "00:01"}]  # winter: only a minute on Sundays
    manager = await make_manager({"entities": [AC], "schedules": [plan]}, start=False)
    manager._started = True
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "off"
    plan["variants"][0]["ac_off"] = False
    manager._dev(AC)["mode"] = "cool"
    manager._data["applied"].clear()
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "cool"  # "leave it" outside the windows


async def test_an_air_conditioner_without_a_plan_for_summer_is_switched_off_by_summer_mode(hass, make_manager):
    trv_state(hass, "heat", target=22, modes=("off", "cool", "heat"), entity_id=AC)
    plan = _ac_variants_plan()
    plan["variants"] = plan["variants"][:1]  # winter only
    manager = await make_manager({"entities": [AC], "schedules": [plan]})
    await manager.async_set_summer(True)
    await hass.async_block_till_done()
    assert hass.states.get(AC).state == "off"


async def test_an_air_conditioner_regulates_by_the_sensors_of_the_running_variant(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), cur=23.0, entity_id=AC)
    for sensor, value in (("sensor.r1", "24.0"), ("sensor.r2", "26.0"), ("sensor.r3", "25.0")):
        hass.states.async_set(sensor, value)
    plan = _ac_variants_plan()
    plan["variants"][0].update({"sensors": ["sensor.r1", "sensor.r2", "sensor.r3"], "sensor_mode": "max"})  # winter variant: the warmest room counts
    plan["variants"][1].update({"sensors": ["sensor.r1", "sensor.r2", "sensor.r3"], "sensor_mode": "avg"})
    manager = await make_manager({"entities": [AC], "schedules": [plan]}, start=False)
    manager._started = True
    await manager._async_run_schedules()
    assert manager.ext_temp(AC) == 26.0  # warmest of the three rooms
    manager._dev(AC)["ac_sensor_mode"] = "min"
    assert manager.ext_temp(AC) == 24.0
    manager._dev(AC)["ac_sensor_mode"] = "avg"
    assert manager.ext_temp(AC) == 25.0
    hass.states.async_set("sensor.r2", "unavailable")  # a room without a reading is left out
    assert manager.ext_temp(AC) == 24.5
    assert {"sensor.r1", "sensor.r2", "sensor.r3"} <= set(manager._watched())  # and they are watched


async def test_the_variant_sets_fan_and_swing_when_it_starts(hass, make_manager):
    trv_state(hass, "cool", target=24, modes=("off", "cool", "heat"), entity_id=AC)
    attrs = dict(hass.states.get(AC).attributes, fan_modes=["auto", "low", "high"], fan_mode="auto", swing_modes=["off", "vertical", "horizontal", "both"], swing_mode="off")
    hass.states.async_set(AC, "cool", attrs)
    sent = []

    async def set_fan(call):
        sent.append(("fan", call.data["fan_mode"]))

    async def set_swing(call):
        sent.append(("swing", call.data["swing_mode"]))

    hass.services.async_register("climate", "set_fan_mode", set_fan)
    hass.services.async_register("climate", "set_swing_mode", set_swing)
    plan = _ac_variants_plan()
    plan["variants"][0].update({"fan_mode": "high", "swing_mode": "both", "swing_horizontal_mode": "on"})
    manager = await make_manager({"entities": [AC], "schedules": [plan]}, start=False)
    manager._started = True
    await manager._async_run_schedules()
    assert ("fan", "high") in sent and ("swing", "both") in sent  # the horizontal swing is not offered by this device: left out
    sent.clear()
    manager._data["applied"].clear()
    hass.states.async_set(AC, "heat", dict(attrs, fan_mode="high", swing_mode="both"))
    await manager._async_run_schedules()
    assert sent == []  # already as wanted


# ----------------------------------------------- air conditioner extras (conflict, protection, limits, conditions)
async def _ac_world(hass, make_manager, ac_cfg=None, plan=None, ac_state="cool", ac_attrs=None, **extra):
    trv_state(hass, "heat", target=21, entity_id=TRV)
    attrs = {"hvac_modes": ["off", "cool", "heat", "heat_cool", "dry"], "temperature": 24, "current_temperature": 26.0, "min_temp": 16, "max_temp": 30, "target_temp_step": 0.5, **(ac_attrs or {})}
    hass.states.async_set(AC, ac_state, attrs)
    cfg = {"min_on_minutes": 0, "min_off_minutes": 0, **(ac_cfg or {})}
    options = {"entities": [TRV, AC], "devices": {AC: cfg}, "schedules": [plan] if plan else [], **extra}
    return await make_manager(options, start=False)


async def test_radiators_in_the_same_rooms_wait_at_their_setback_while_the_air_conditioner_cools(hass, make_manager):
    manager = await _ac_world(hass, make_manager, ac_cfg={"linked_trvs": [TRV]}, ac_state="off")
    manager._started = True
    manager._dev(TRV)["target"] = 21.0
    assert manager._ac_hold_temp(TRV) is None  # off: nothing
    hass.states.async_set(AC, "cool", dict(hass.states.get(AC).attributes))
    assert manager._ac_hold_temp(TRV) == manager.plan_temp(TRV, "setback")
    await manager._async_apply(TRV)
    assert hass.states.get(TRV).attributes["temperature"] == manager.plan_temp(TRV, "setback")  # lowered, the wish (21) is kept
    assert manager._dev(TRV)["target"] == 21.0
    manager.options["devices"][AC]["trv_hold"] = "heat"  # only while it heats: cooling does not hold the radiators
    assert manager._ac_hold_temp(TRV) is None


async def test_the_compressor_protection_holds_a_change_back_until_the_run_is_long_enough(hass, make_manager):
    from unittest.mock import patch as _patch

    sent = await _service_log(hass)
    manager = await _ac_world(hass, make_manager, ac_cfg={"min_on_minutes": 5, "min_off_minutes": 5}, ac_state="cool")
    manager._started = True
    manager._mode_since[AC] = ("cool", __import__("time").monotonic() - 60)  # it cools for one minute
    manager._dev(AC)["mode"] = "heat"
    scheduled = []

    def fake_later(_hass, delay, action):
        scheduled.append(delay)
        return lambda: None

    with _patch("custom_components.climate_assistant.manager._call_later_slow", fake_later):
        await manager._async_apply(AC)
    assert sent == [] and scheduled and 230 < scheduled[0] < 250  # 4 more minutes
    manager._mode_since[AC] = ("cool", __import__("time").monotonic() - 400)
    await manager._async_apply(AC)
    assert (AC, "heat") in sent


async def test_heat_cool_sends_both_setpoints_and_the_limits_hold(hass, make_manager):
    plan = _ac_variants_plan()
    plan["variants"] = [{"season": "", "ac_mode": "heat_cool", "ac_target_low": 21.0, "ac_target_high": 25.0, "ac_off": True,
                         "entries": [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]}]
    manager = await _ac_world(hass, make_manager, plan=plan, ac_state="heat_cool", ac_attrs={"target_temp_low": 18.0, "target_temp_high": 28.0, "temperature": None, "current_temperature": None})
    manager._started = True
    calls = []

    async def set_temp(call):
        calls.append(dict(call.data))

    hass.services.async_remove("climate", "set_temperature")
    hass.services.async_register("climate", "set_temperature", set_temp)
    await manager._async_run_schedules()
    assert {"entity_id": AC, "target_temp_low": 21.0, "target_temp_high": 25.0} in calls
    # the limits of the device: the target never goes outside
    manager.options["devices"][AC].update({"ac_min_temp": 22.0, "ac_max_temp": 26.0})
    hass.states.async_set(AC, "cool", {"hvac_modes": ["off", "cool"], "temperature": 24, "current_temperature": 24.0, "min_temp": 16, "max_temp": 30, "target_temp_step": 0.5})
    manager._dev(AC).update({"mode": "cool", "target": 18.0})
    manager._dev(AC).pop("target_low", None)
    manager._dev(AC).pop("target_high", None)
    calls.clear()
    await manager._async_apply(AC)
    assert calls and calls[-1]["temperature"] == 22.0


async def test_a_variant_inside_outdoor_limits_only_and_pv_is_a_preference(hass, make_manager):
    allday = [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]
    plan = {"id": "v2", "name": "Klima", "kind": "ac", "enabled": True, "entities": [AC], "entries": [], "variants": [
        {"season": "", "ac_mode": "cool", "ac_target": 24.0, "ac_off": True, "outdoor_min": 22.0, "pv_sensor": "sensor.pv", "pv_min": 1500, "pv_delta": 1.5, "entries": allday},
        {"season": "", "ac_mode": "heat", "ac_target": 22.0, "ac_off": True, "outdoor_max": 10.0, "entries": allday},
    ]}
    hass.states.async_set("sensor.out", "30")
    hass.states.async_set("sensor.pv", "0")  # no solar power: it must be cool anyway
    manager = await _ac_world(hass, make_manager, plan=plan, ac_state="off", heating={"outdoor": "sensor.out"})
    manager._started = True
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "cool" and manager._dev(AC)["target"] == 24.0  # hot outside: cooling at the normal target
    hass.states.async_set("sensor.pv", "3000")  # solar power: a bit cooler
    await manager._async_run_schedules()
    assert manager._dev(AC)["target"] == 22.5
    hass.states.async_set("sensor.out", "5")  # cold outside: the heating variant
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "heat" and manager._dev(AC)["target"] == 22.0
    hass.states.async_set("sensor.out", "15")  # between the limits: no variant fits, the air conditioner goes off
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "off"


async def test_dry_mode_pauses_when_the_room_is_dry_enough(hass, make_manager):
    allday = [{"days": [0, 1, 2, 3, 4, 5, 6], "start": "00:00", "end": "23:59"}]
    plan = {"id": "v3", "name": "Trocknen", "kind": "ac", "enabled": True, "entities": [AC], "entries": [], "variants": [
        {"season": "", "ac_mode": "dry", "ac_off": True, "humidity_sensor": "sensor.hum", "humidity_target": 55, "entries": allday}]}
    hass.states.async_set("sensor.hum", "70")
    manager = await _ac_world(hass, make_manager, plan=plan, ac_state="off")
    manager._started = True
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "dry"
    hass.states.async_set("sensor.hum", "54")
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "off"  # dry enough
    hass.states.async_set("sensor.hum", "57")  # within 3 points above: stays off (no flapping)
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "off"
    hass.states.async_set("sensor.hum", "60")
    await manager._async_run_schedules()
    assert manager._dev(AC)["mode"] == "dry"


async def test_operating_hours_and_the_filter_reminder(hass, make_manager):
    from datetime import datetime, timezone

    manager = await _ac_world(hass, make_manager, ac_cfg={"filter_hours": 1}, ac_state="cool", ac_attrs={"hvac_action": "cooling"})
    manager._started = True
    for _ in range(59):
        manager._track_ac_runtime(datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc))
    assert manager.filter_minutes(AC) == 59
    manager._track_ac_runtime(datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc))
    assert manager.filter_minutes(AC) == 60
    kinds = [k for (_e, k) in manager.monitor._conditions(datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc))]
    assert "filter" in kinds
    manager.reset_filter(AC)
    assert manager.filter_minutes(AC) == 0
    assert "filter" not in [k for (_e, k) in manager.monitor._conditions(datetime(2026, 12, 2, 12, 0, tzinfo=timezone.utc))]


def test_contradicting_limits_are_refused_by_the_websocket_check():
    from custom_components.climate_assistant.websocket_api import _check_ranges

    assert _check_ranges({"devices": {AC: {"ac_min_temp": 26, "ac_max_temp": 20}}})
    assert _check_ranges({"devices": {AC: {"ac_min_temp": 20, "ac_max_temp": 26}}}) is None
    assert _check_ranges({"schedules": [{"name": "x", "variants": [{"ac_target_low": 24, "ac_target_high": 24}]}]})
    assert _check_ranges({"schedules": [{"name": "x", "variants": [{"outdoor_min": 30, "outdoor_max": 20}]}]})
    assert _check_ranges({"schedules": [{"name": "x", "variants": [{"outdoor_min": "", "outdoor_max": 20}]}]}) is None


async def test_a_cooling_only_air_conditioner_that_is_gone_in_winter_is_not_a_problem(hass, make_manager):
    manager = await _ac_world(hass, make_manager, ac_cfg={"device_type": "ac", "cooling_only": True}, ac_state="off")
    manager._started = True
    hass.states.async_set(AC, "unavailable")  # switched off at the plug / the cloud does not answer
    await manager.monitor.async_evaluate(minutes(0))
    await manager.monitor.async_evaluate(minutes(11))
    assert [p["entity_id"] for p in manager.monitor.active()] == []
    manager.options["devices"][AC]["cooling_only"] = False  # a unit that is meant to be reachable is reported
    await manager.monitor.async_evaluate(minutes(12))
    await manager.monitor.async_evaluate(minutes(23))  # (the grace period of 10 minutes starts again)
    assert [(p["entity_id"], p["kind"]) for p in manager.monitor.active()] == [(AC, "offline")]
