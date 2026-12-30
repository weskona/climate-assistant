// Using the panel: clicking, typing, saving. Plus a click-everything run over every settings tab and the heating page.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { S, start, root, launch, ROOT } from "./harness.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const CONFIG = {
  schedules: [
    { id: "h1", name: "Heizen", kind: "heating", enabled: true, entities: ["climate.wz", "climate.bad"], target: 21, setback: 17, entries: [{ days: [0, 1, 2, 3, 4], start: "06:00", end: "22:00" }] },
    { id: "c1", name: "Rollläden", kind: "cover", enabled: true, entities: ["cover.wz"], entries: [{ daytype: "workday", start: "07:00", end: "20:00" }] },
    { id: "a1", name: "Klima", kind: "ac", enabled: true, entities: ["climate.ac"], variants: [{ season: "summer", ac_mode: "cool", ac_off: true, sensors: [], entries: [{ days: [0], start: "10:00", end: "12:00" }] }], entries: [] },
  ],
  covers: { "cover.wz": { azimuth: 180, shade_position: 30 } },
  devices: { "climate.ac": { device_type: "ac", ac_min_temp: 18, ac_max_temp: 26 }, "climate.bad": { room_area: 8, room_height: 2.5 } },
  entities: ["climate.wz", "climate.bad", "climate.ac"],
  heating: { gas: "sensor.gas", outdoor: "sensor.out", flow: "sensor.flow" },
};
const HEAT = { configured: true, kpis: { house_design_w: 7200, house_w_per_k: 225, house_days: 20 }, days: [], tasks: [], recommendations: [], config: { gas: "sensor.gas" }, diagnostics: {}, markers: [] };

before(async () => { await launch(); });
after(async () => { await S.browser.close(); });

async function begin(extra = CONFIG, opts = { heating: HEAT }) {
  await start(extra, opts);
  await S.page.evaluate(() => {
    window.confirm = () => true;
    window.__el._hass.states["cover.wz"] = { entity_id: "cover.wz", state: "open", attributes: { friendly_name: "WZ Rollladen", current_position: 100 } };
    window.__el._hass.states["climate.ac"] = { entity_id: "climate.ac", state: "cool", attributes: { friendly_name: "Klima", current_temperature: 25, temperature: 23, hvac_modes: ["off", "cool", "heat", "heat_cool"], min_temp: 16, max_temp: 30 } };
    window.__el.hass = { ...window.__el._hass };
  });
  await S.page.waitForTimeout(300);
}
const calls = (pred) => S.page.evaluate((src) => window.__calls.filter(new Function("c", `return ${src}`)), pred);

test("room card: the thermostat and the shutter of a room share one block, problems are listed under the room name", async () => {
  await begin();
  const r = await S.page.evaluate(() => {
    const e = window.__el;
    e._hass.entities["cover.wz"] = { area_id: "wz" };
    e._hass.entities["cover.nowhere"] = {};
    e._hass.states["cover.nowhere"] = { entity_id: "cover.nowhere", state: "open", attributes: { friendly_name: "Keller Rollladen", current_position: 50 } };
    e._covers = [{ entity_id: "cover.wz", position: 100 }, { entity_id: "cover.nowhere", position: 50 }, { entity_id: "cover.x", position: null }];
    e._hass.states["cover.x"] = { entity_id: "cover.x", state: "open", attributes: { friendly_name: "X" } };
    e._hass.entities["cover.x"] = { area_id: "bad" };
    e._managed = { "climate.wz": { unreachable: true, battery: 9, battery_low: true } };
    e._render();
    const R = e.shadowRoot, block = R.querySelector('.area-block.room [data-id="climate.wz"]').closest(".area-block");
    return {
      together: !!block.querySelector('.ccard[data-id="cover.wz"]'),
      issues: [...block.querySelectorAll(".issue")].map((i) => i.textContent),
      badIssue: [...R.querySelector('.area-block.room [data-id="cover.x"]').closest(".area-block").querySelectorAll(".issue")].map((i) => i.textContent),
      separate: !!R.querySelector('.ccard[data-id="cover.nowhere"]') && !R.querySelector('.area-block .ccard[data-id="cover.nowhere"]'),
    };
  });
  assert.equal(r.together, true);
  assert.deepEqual(r.issues, ["⚠ WZ: thermostat does not answer", "⚠ WZ: battery low (9 %)"]);
  assert.deepEqual(r.badIssue, ["⚠ Shutter: position unknown"]);
  assert.equal(r.separate, true);
  await S.page.screenshot({ path: process.env.ROOM_SHOT || "/tmp/room.png" });
});

test("a configuration that never arrives ends in the retry message instead of an empty panel", async () => {
  await begin();
  const r = await S.page.evaluate(async () => {
    const e = window.__el;
    e._configTimeout = 200;
    const good = e._hass.callWS;
    e._hass.callWS = () => new Promise(() => {});
    await e._loadConfig();
    const shown = !!e.shadowRoot.querySelector('[data-act="reload-config"]');
    e._hass.callWS = good;
    e._configTimeout = 0;
    await e._loadConfig();
    return { shown, back: !e.shadowRoot.querySelector('[data-act="reload-config"]') };
  });
  assert.deepEqual(r, { shown: true, back: true });
});

test("plus and minus on a card send one debounced temperature, a mode button sets the mode", async () => {
  await begin();
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('.card[data-id="climate.wz"] [data-step-dir="1"]').click());
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('.card[data-id="climate.wz"] [data-step-dir="1"]').click());
  await S.page.waitForTimeout(900);
  const sent = await calls("c.s === 'set_temperature'");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].data.temperature, 22);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('.card[data-id="climate.wz"] [data-mode="auto"]').click());
  assert.equal((await calls("c.s === 'set_hvac_mode'"))[0].data.hvac_mode, "auto");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("adding a schedule of each kind and saving sends them", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "schedules"; e._renderSettings(); });
  for (const kind of ["heating", "cover", "ac"]) {
    await S.page.evaluate((k) => window.__el.shadowRoot.querySelector(`[data-add-schedule="${k}"]`).click(), kind);
  }
  const names = await S.page.evaluate(() => window.__el._draft.schedules.map((s) => s.kind));
  assert.deepEqual(names, ["heating", "cover", "ac", "heating", "cover", "ac"]);
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const saved = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(saved.schedules.length, 6);
  assert.equal(await S.page.evaluate(() => window.__el._isDirty()), false);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("leaving the settings with unsaved changes asks first", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._draft.profiles.comfort = 23; window.__asked = 0; window.confirm = () => { window.__asked++; return false; }; });
  assert.equal(await S.page.evaluate(() => window.__el._goMain()), false);
  assert.equal(await S.page.evaluate(() => window.__asked), 1);
  assert.equal(await S.page.evaluate(() => { window.confirm = () => true; return window.__el._goMain(); }), true);
  await S.page.close();
});

async function clickAll(scope) {
  // every button once, newest DOM each time; confirm answers yes. Navigation buttons are left out so the run stays on the page.
  const skip = /back|cancel|^save$|^import$|heat-import|heat-print|heat-csv|heat-backup|^export$/;
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const clicked = await S.page.evaluate(([sel, skipSrc, k]) => {
      const R = window.__el.shadowRoot;
      const skipRe = new RegExp(skipSrc);
      const buttons = [...R.querySelectorAll(sel)].filter((b) => !b.disabled && !skipRe.test(b.dataset.act || "") && !b.classList.contains("snb") && !b.closest("[hidden]"));
      if (k >= buttons.length) return false;
      buttons[k].click();
      return true;
    }, [scope, skip.source, i]);
    if (!clicked) break;
    n++;
  }
  return n;
}

test("clicking every button of every settings tab throws nothing", async () => {
  await begin();
  const tabs = ["general", "schedules", "devices", "ac", "covers", "windows", "heating", "load", "backup", "overview"];
  let total = 0;
  for (const tab of tabs) {
    await S.page.evaluate((t) => { const e = window.__el; e._openSettings(); e._tab = t; e._renderSettings(); }, tab);
    total += await clickAll(".sbody button");
    await S.page.evaluate((t) => { const e = window.__el; e._tab = t; e._renderSettings(); }, tab);
  }
  assert.ok(total > 30, `only ${total} buttons were clicked`);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("clicking every control on the heating page and the log throws nothing", async () => {
  await begin();
  await S.page.evaluate(async () => { await window.__el._openHeating(); });
  await S.page.waitForTimeout(300);
  const total = await clickAll(".grid button");
  assert.ok(total >= 3, `only ${total} buttons`);
  await S.page.evaluate(async () => { await window.__el._openLog(); });
  await clickAll(".grid button");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the device filter of the log stays a plain drop-down with an arrow, however many devices there are (no search field)", async () => {
  await begin();
  await S.page.evaluate(async () => {
    const e = window.__el;
    e._config.entities = Array.from({ length: 12 }, (_, i) => `climate.raum_${i}`);
    await e._openLog();
  });
  await S.page.waitForTimeout(300);
  const r = await S.page.evaluate(() => {
    const f = window.__el.shadowRoot.querySelector(".logfilters");
    return { select: !!f.querySelector('select[data-logfilter="device"]'), picker: !!f.querySelector("input.pk") };
  });
  assert.deepEqual(r, { select: true, picker: false });
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("typing in a settings field updates the draft and marks it unsaved; cancelling drops it", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._renderSettings(); });
  const field = await root((r) => { const i = r.querySelector('.sbody input[data-bind="profiles/comfort"]'); return !!i; });
  assert.ok(field, "comfort field exists");
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('input[data-bind="profiles/comfort"]'); i.value = "22.5"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); });
  assert.equal(await S.page.evaluate(() => window.__el._draft.profiles.comfort), 22.5);
  assert.equal(await S.page.evaluate(() => window.__el._isDirty()), true);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="cancel"]').click());
  assert.equal(await S.page.evaluate(() => window.__el._config.profiles.comfort), 21);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the browser tests together execute enough of the panel", async () => {
  const { panelCoverage } = await import("./harness.mjs");
  console.log(`# panel code executed by this file: ${(panelCoverage() * 100).toFixed(1)} %`);
  assert.ok(panelCoverage() > 0.3);
});

test("the heating overview shows one verdict and four ratings; the other contents sit on their own tabs", async () => {
  const days = Array.from({ length: 28 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, kwh: 100, heat: 90, dhw: 10, other: 0, hdd: 12, cycles: 20 }));
  const heat = { ...HEAT, days, kpis: { today_kwh: 100, kwh_per_hdd_7: 7.6, cycles_per_day_7: 21, cycle_minutes_7: 55, idle_share_14: 9 },
    live: { state: "HEATING", outdoor: 4.5, flow: 49 }, diagnostics: { category: "heat" }, tasks: [], recommendations: [], hints: [], bins: [] };
  await begin(CONFIG, { heating: heat });
  await S.page.evaluate(async () => { await window.__el._openHeating(); });
  const ov = await root((r) => ({ verdict: (r.querySelector(".hverdict") || {}).className, cards: r.querySelectorAll(".hcards .hcard").length, folds: r.querySelectorAll(".grph").length, tabs: [...r.querySelectorAll(".htab")].map((t) => t.dataset.heatTab) }));
  assert.match(ov.verdict, /hverdict (ok|mid|bad|none)/);
  assert.equal(ov.cards, 4);
  assert.equal(ov.folds, 0, "no folding groups any more");
  assert.deepEqual(ov.tabs.slice(0, 3), ["overview", "improve", "analysis"]);
  assert.ok(ov.tabs.includes("data"));
  for (const tab of ["improve", "data"]) {
    await S.page.evaluate((t) => window.__el.shadowRoot.querySelector(`[data-heat-tab="${t}"]`).click(), tab);
    assert.ok((await root((r) => r.querySelector(".heatwrap").textContent.length)) > 200, tab);
  }
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-heat-tab="overview"]').click());
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector(".hverdict [data-heat-tab]").click());
  assert.equal(await S.page.evaluate(() => window.__el._heatTab), "improve");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the radiator comparison is grey and marked provisional while the heat load is incomplete, and coloured once it is complete", async () => {
  await begin({ ...CONFIG, devices: { "climate.bad": { room_area: 10, room_height: 2.5, radiator_watt: 1300 } } });
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "load"; e._renderSettings(); });
  const bad = (r) => [...r.querySelectorAll(".radres")].map((x) => ({ cls: x.className, txt: x.textContent.replace(/\s+/g, " ") })).find((x) => /Radiator at|Heizkörper bei/.test(x.txt));
  const before = await root(bad);
  assert.ok(before, "the comparison is shown");
  assert.match(before.cls, /prov/);
  assert.match(before.txt, /vorläufig|provisional/);
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('input[data-bind$="/load_wall_len"]'); i.value = "4"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); });
  for (const [key, value] of [["load_wall", "brick36"], ["load_ceiling", "heated"], ["load_floor", "heated"]]) {
    await S.page.evaluate(([k, v]) => { const sel = window.__el.shadowRoot.querySelector(`select[data-bind$="/${k}"]`); sel.value = v; sel.dispatchEvent(new Event("change", { bubbles: true })); }, [key, value]);
  }
  await S.page.waitForTimeout(200);
  const after = await root(bad);
  assert.ok(after && !/prov/.test(after.cls) && !/vorläufig|provisional/.test(after.txt), JSON.stringify(after));
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("an underfloor loop (mechanically regulated) adds to the radiator output of the room and softens the idle rating", async () => {
  const days = Array.from({ length: 28 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, kwh: 100, heat: 90, dhw: 10, other: 0, hdd: 12, cycles: 20 }));
  const heat = { ...HEAT, days, kpis: { today_kwh: 100, kwh_per_hdd_7: 7, cycles_per_day_7: 10, cycle_minutes_7: 40, idle_share_14: 34 }, live: { state: "HEATING", flow: 49 }, diagnostics: { category: "heat" }, tasks: [], recommendations: [], hints: [{ kind: "idle", share: 34 }], bins: [] };
  await begin({ ...CONFIG, devices: { "climate.bad": { room_area: 10, room_height: 2.5, radiator_watt: 1000, floor_heating_m2: 5 } } }, { heating: heat });
  // heat load tab: 5 m² x 40 W/m² = 200 W more
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "load"; e._renderSettings(); });
  const text = await root((r) => [...r.querySelectorAll(".radres")].map((x) => x.textContent.replace(/\s+/g, " ")).join(" | "));
  assert.match(text, /200 W/);
  // the radiator editor has the field
  await S.page.evaluate(() => { const e = window.__el; e._tab = "devices"; e._selDev = "climate.bad"; e._renderSettings(); });
  assert.ok(await root((r) => !!r.querySelector('input[data-bind="devices/climate.bad/floor_heating_m2"]')));
  // heating page: 34 % idle would be red; with the loop it is capped at amber and the note is shown
  await S.page.evaluate(() => { window.__el._isDirty = () => false; });
  await S.page.evaluate(async () => { await window.__el._openHeating(); });
  const ov = await root((r) => ({ verdict: r.querySelector(".hverdict").className, note: r.querySelector(".hcards").textContent }));
  assert.doesNotMatch(ov.verdict, /bad/);
  assert.match(ov.note, /Fußbodenheizung|underfloor/i);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the underfloor area typed into the radiator settings is sent when saving and is still there afterwards", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "devices"; e._selDev = "climate.bad"; e._renderSettings(); });
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('input[data-bind="devices/climate.bad/floor_heating_m2"]'); i.value = "6"; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); });
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.devices["climate.bad"].floor_heating_m2, 6);
  // what the server stores comes back: reopen the settings and read the field
  await S.page.evaluate(() => { const e = window.__el; e._goMain(); e._openSettings(); e._tab = "devices"; e._selDev = "climate.bad"; e._renderSettings(); });
  assert.equal(await root((r) => r.querySelector('input[data-bind="devices/climate.bad/floor_heating_m2"]').value), "6");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("a measured electric heating: power sensor choice is saved, its peak adds to the room, the overview shows kWh and cost", async () => {
  const days = Array.from({ length: 28 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, kwh: 100, heat: 90, dhw: 10, other: 0, hdd: 12, cycles: 20 }));
  const heat = { ...HEAT, days, kpis: { today_kwh: 100, kwh_per_hdd_7: 7, cycles_per_day_7: 10, cycle_minutes_7: 40, idle_share_14: 9 }, live: { state: "HEATING", flow: 49 }, diagnostics: { category: "heat" }, tasks: [], recommendations: [], hints: [], bins: [],
    electric: [{ key: "bad", entity_id: "sensor.floor_power", today_kwh: 1.2, kwh_7: 14.5, kwh: 50, peak_w: 900, days: [] }] };
  await begin({ ...CONFIG, electricity_price: 0.3, room_loads: { bad: { power_sensor: "sensor.floor_power" } } }, { heating: heat });
  await S.page.evaluate(() => { window.__el._hass.states["sensor.floor_power"] = { entity_id: "sensor.floor_power", state: "120", attributes: { friendly_name: "Bad Boden Leistung", device_class: "power", unit_of_measurement: "W" } }; window.__el.hass = { ...window.__el._hass }; });
  await S.page.evaluate(async () => { const e = window.__el; await e._loadHouse(); e._openSettings(); e._tab = "load"; e._renderSettings(); });
  await S.page.waitForTimeout(300);
  // the room card offers the sensor and keeps the choice
  assert.equal(await root((r) => r.querySelector('select[data-bind="room_loads/bad/power_sensor"]').value), "sensor.floor_power");
  // its peak (900 W) is part of the output the heat load is compared with
  const text = await root((r) => [...r.querySelectorAll(".radres")].map((x) => x.textContent.replace(/\s+/g, " ")).join(" | "));
  assert.match(text, /900 W/);
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.room_loads.bad.power_sensor, "sensor.floor_power");
  assert.equal(sent.electricity_price, 0.3);
  // overview: a card with 14.5 kWh and the cost 4.35 EUR
  await S.page.evaluate(() => { window.__el._isDirty = () => false; });
  await S.page.evaluate(async () => { await window.__el._openHeating(); });
  const card = await root((r) => [...r.querySelectorAll(".hcards .hcard")].map((c) => c.textContent.replace(/\s+/g, " ")).find((t) => /14\.5/.test(t)) || "");
  assert.match(card, /14\.5/);
  assert.match(card, /4\.35/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the rooms analysis compares days with and without the electric heating", async () => {
  const days = Array.from({ length: 28 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, kwh: 100, heat: 90, dhw: 10, other: 0, hdd: 12, cycles: 20 }));
  const base = { ...HEAT, days, kpis: { today_kwh: 100, kwh_per_hdd_7: 7, cycles_per_day_7: 10, cycle_minutes_7: 40, idle_share_14: 9 }, live: { state: "HEATING", flow: 49 }, diagnostics: { category: "heat" }, tasks: [], recommendations: [], hints: [], bins: [] };
  const el = (compare) => [{ key: "bad", entity_id: "sensor.floor_power", today_kwh: 1, kwh_7: 10, kwh: 40, peak_w: 900, days: [], compare }];
  const run = async (compare) => {
    await begin({ ...CONFIG, electricity_price: 0.3, energy_price: 0.09, room_loads: { bad: { power_sensor: "sensor.floor_power" } } }, { heating: { ...base, electric: el(compare) } });
    await S.page.evaluate(async () => { window.__el._heatTab = "analysis"; await window.__el._openHeating(); });
    const text = await root((r) => [...r.querySelectorAll(".hsec")].map((x) => x.textContent.replace(/\s+/g, " ")).find((t) => /Elektro-Heizung im Vergleich|Electric heating compared/.test(t)) || "");
    await S.page.close();
    return text;
  };
  const full = await run({ trvs: ["climate.bad"], days: [], on: { n: 5, valve: 20, out: 4, kwh: 2 }, off: { n: 6, valve: 45, out: 5, kwh: 0 } });
  assert.match(full, /20 % open/);
  assert.match(full, /45 %/);
  assert.match(full, /25 points less/);
  assert.match(full, /3 times as expensive/); // 0.30 / (0.09 / 0.9) = 3
  assert.match(full, /0\.60 € a day/); // 2 kWh x 0.30
  const few = await run({ trvs: ["climate.bad"], days: [], on: { n: 1, valve: 20, out: 4, kwh: 2 }, off: { n: 6, valve: 45, out: 5, kwh: 0 } });
  assert.match(few, /Too few days/);
});

test("humidity boost: the switch is off by default, saved when switched on and the card shows +1", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._renderSettings(); });
  const box = 'input[data-bind="humidity_boost"]';
  assert.equal(await root((r, b) => r.querySelector(b)?.checked, box), false);
  await S.page.evaluate((b) => { const c = window.__el.shadowRoot.querySelector(b); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); }, box);
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await S.page.evaluate(() => window.__calls.filter((c) => c.type === "climate_assistant/set_config")))[0];
  assert.equal(sent.humidity_boost, true);
  const html = await S.page.evaluate(() => {
    const e = window.__el;
    e._managed = { "climate.bad": { humidity: 74, dew_point: 17, hum_boost: true } };
    return e._card(e._hass.states["climate.bad"], "°C", true);
  });
  assert.match(html, /💧 74 % <b[^>]*>\+1<\/b>/);
});

test("humidity: the sensor choice is saved, the card shows humidity (red when high) and the airing hint", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el;
    e._hass.states["sensor.bad_feuchte"] = { entity_id: "sensor.bad_feuchte", state: "55", attributes: { friendly_name: "Bad Feuchte", device_class: "humidity", unit_of_measurement: "%" } };
    e.hass = { ...e._hass };
    e._openSettings(); e._tab = "devices"; e._selDev = "climate.bad"; e._renderSettings();
  });
  // the select offers the humidity sensor and the choice is sent when saving
  assert.ok(await root((r) => [...r.querySelectorAll('select[data-bind="devices/climate.bad/humidity_sensor"] option')].some((o) => o.value === "sensor.bad_feuchte")));
  await S.page.evaluate(() => { const s = window.__el.shadowRoot.querySelector('select[data-bind="devices/climate.bad/humidity_sensor"]'); s.value = "sensor.bad_feuchte"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await S.page.evaluate(() => window.__calls.filter((c) => c.type === "climate_assistant/set_config")))[0];
  assert.equal(sent.devices["climate.bad"].humidity_sensor, "sensor.bad_feuchte");
  // the card
  const html = await S.page.evaluate(() => {
    const e = window.__el, s = e._hass.states["climate.bad"];
    e._managed = { "climate.bad": { humidity: 74.4, dew_point: 17.1, vent_hint: true } };
    const a = e._card(s, "°C", true);
    e._managed = { "climate.bad": { humidity: 48, dew_point: 9, vent_hint: false } };
    const b = e._card(s, "°C", true);
    e._managed = { "climate.bad": {} };
    return [a, b, e._card(s, "°C", true)];
  });
  assert.match(html[0], /mini hum high[^>]*>💧 74 %/);
  assert.match(html[0], /mini vent/);
  const vi = await S.page.evaluate(() => {
    const e = window.__el, s = e._hass.states["climate.bad"];
    e._managed = { "climate.bad": { humidity: 70, vent_info: { abs_in: 12.9, abs_out: 3.2, out_t: 2, out_h: 60, gain: 9.7, verdict: "yes" } } };
    const a = e._card(s, "°C", true);
    e._managed = { "climate.bad": { humidity: 70, vent_info: { abs_in: 12.9, abs_out: null, out_t: null, out_h: null, gain: null, verdict: "no_outdoor" } } };
    return [a, e._card(s, "°C", true)];
  });
  assert.match(vi[0], /mini vinfo yes[^>]*>💨 12[.,]9 \/ 3[.,]2 g\/m³/);
  assert.match(vi[1], /mini vinfo [^>]*>💨 12[.,]9 \/ – g\/m³/);
  const air = await S.page.evaluate(() => {
    const e = window.__el;
    e._managed = { "climate.bad": { co2: 1650, co2_level: "bad", voc: 320, voc_unit: "µg/m³", vent_hint: true, vent_reason: "co2" } };
    return e._card(e._hass.states["climate.bad"], "°C", true);
  });
  assert.match(air, /mini co2 bad[^>]*>CO₂ 1650/);
  assert.match(air, /mini voc[^>]*>VOC 320/);
  assert.match(air, /mini vent/);
  assert.ok(await root((r) => !!r.querySelector('select[data-bind="devices/climate.bad/co2_sensor"]')));
  assert.match(html[1], /mini hum "[^>]*>💧 48 %|mini hum [^h]/);
  assert.doesNotMatch(html[1], /mini vent/);
  assert.doesNotMatch(html[2], /mini hum|mini vent/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("room air tab: the chip appears with a sensor, rooms are rated, flags and charts show, the range can be changed", async () => {
  await begin();
  const series = Array.from({ length: 40 }, (_, i) => [1800000000 + i * 1800, 50 + (i % 20), 600 + i * 30]);
  const AIR = { days: 7, limits: { hum_high: 70, hum_low: 35, co2_mid: 1000, co2_bad: 1400 }, rooms: [
    { key: "bad", name: "Bad", verdict: "bad", flags: [["mould", "bad"], ["co2_mid", "mid"]], now: { hum: 74, co2: 1100, voc: 210, voc_unit: "µg/m³", temp: 22.1, dew: 17.5 }, series,
      stats: { samples: 900, hours: 75, hum_avg: 66, hum_min: 40, hum_max: 82, hum_high: 0.3, hum_low: 0, co2_avg: 900, co2_max: 1500, co2_mid: 0.4, co2_bad: 0.02 } },
    { key: "wz", name: "Wohnzimmer", verdict: "good", flags: [], now: { hum: 48, co2: null, voc: null, temp: 21 }, series: [], stats: { samples: 900, hours: 75, hum_avg: 49, hum_min: 40, hum_max: 58, hum_high: 0, hum_low: 0 } },
    { key: "neu", name: "Neu", verdict: null, flags: [], now: { hum: 50, co2: null, voc: null, temp: null }, series: [], stats: { samples: 3, hours: 0.2 } },
  ] };
  await S.page.evaluate((air) => {
    const e = window.__el;
    e._managed = { "climate.bad": { humidity: 74 } };
    window.__airCalls = [];
    const orig = e._hass.callWS;
    e._hass.callWS = async (m) => { if (m.type === "climate_assistant/get_air") { window.__airCalls.push(m); return air; } return orig(m); };
    e._render();
  }, AIR);
  assert.ok(await root((r) => !!r.querySelector('button[data-act="air"]')));
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('button[data-act="air"]').click());
  await S.page.waitForTimeout(300);
  const view = await root((r) => ({
    cards: [...r.querySelectorAll(".aircard")].map((c) => ({ cls: c.className, name: c.querySelector("h3").textContent, v: c.querySelector(".airv").textContent, flags: c.querySelectorAll(".airflag").length, charts: c.querySelectorAll(".airchart").length, txt: c.textContent })),
    sum: r.querySelector(".airsum").textContent,
  }));
  assert.equal(view.cards.length, 3);
  assert.match(view.cards[0].cls, /bad/); assert.equal(view.cards[0].name, "Bad"); assert.equal(view.cards[0].flags, 2); assert.equal(view.cards[0].charts, 2);
  assert.match(view.cards[0].txt, /74 %/); assert.match(view.cards[0].txt, /1100 ppm/); assert.match(view.cards[0].txt, /210 µg/); assert.match(view.cards[0].txt, /30 % of the time above 70 %/);
  assert.match(view.cards[1].cls, /good/); assert.equal(view.cards[1].flags, 0);
  assert.match(view.cards[2].txt, /Not enough readings/);
  assert.match(view.sum, /3 rooms: 1 good · 0 attention · 1 critical/);
  // the range
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-air-days="3"]').click());
  await S.page.waitForTimeout(200);
  assert.equal(await S.page.evaluate(() => window.__airCalls.at(-1).days), 3);
  // back to the overview
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="back"]').click());
  assert.ok(await root((r) => !!r.querySelector(".card")));
  // no rooms: explanation
  await S.page.evaluate(() => { const e = window.__el; const orig = e._hass.callWS; e._hass.callWS = async (m) => (m.type === "climate_assistant/get_air" ? { rooms: [], limits: {} } : orig(m)); return e._openAir(); });
  await S.page.waitForTimeout(200);
  assert.match(await root((r) => r.querySelector(".empty").textContent), /No rooms with a humidity/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("room evaluation page: chip, cards with score, tiles, notes and lines, range chips, empty state", async () => {
  await begin();
  const RS = { days: 7, rooms: [
    { key: "bad", name: "Bad", score: 55, notes: [["forgotten", "bad"], ["poor_insulation", "mid"]],
      comfort: { day: 0.7, night: 0.9, overall: 0.75, deviation: -0.6, samples: 500, under: 0.2 },
      preheat: { count: 4, minutes: 45, per_degree: 20, delta: 2.2 },
      cooldown: { tau: 12, runs: 3, rating: "poor" },
      windows: { count: 10, per_day: 1.4, minutes_per_day: 20, longest: 95, avg_drop: 1.8, cold: 2, forgotten: 1 },
      valve: { mean: 40, open: 0.3 }, valve_share: 0.3,
      peaks: { count: 3, peak: 82, rise: 20, decay: 40, unresolved: 1 }, night: { nights: 5, temp: 21.2, co2_max: 1500, minutes_over_1000: 120, minutes_over_1400: 30 }, venting: null },
    { key: "wz", name: "Wohnzimmer", score: null, notes: [], comfort: null, preheat: null, cooldown: null, windows: null, valve: null, peaks: { count: 0 }, night: null, venting: null },
  ] };
  await S.page.evaluate((rs) => {
    const e = window.__el; window.__rsCalls = [];
    const orig = e._hass.callWS;
    e._hass.callWS = async (m) => { if (m.type === "climate_assistant/get_rooms") { window.__rsCalls.push(m); return rs; } return orig(m); };
    e._render();
  }, RS);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('button[data-act="roomstats"]').click());
  await S.page.waitForTimeout(300);
  const v = await root((r) => ({ cards: [...r.querySelectorAll(".aircard")].map((c) => ({ cls: c.className, txt: c.textContent, flags: c.querySelectorAll(".airflag").length })), sum: r.querySelector(".airsum").textContent }));
  assert.equal(v.cards.length, 2);
  assert.match(v.cards[0].cls, /bad/); assert.equal(v.cards[0].flags, 2);
  assert.match(v.cards[0].txt, /55\/100/); assert.match(v.cards[0].txt, /20 min per K/); assert.match(v.cards[0].txt, /τ 12 h/); assert.match(v.cards[0].txt, /Humidity peaks: 3×/); assert.match(v.cards[0].txt, /CO₂ max 1500/);
  assert.match(v.cards[1].txt, /Not enough readings|collect/i);
  assert.match(v.sum, /2 rooms|1 rooms|rooms/);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-rs-days="3"]').click());
  await S.page.waitForTimeout(200);
  assert.equal(await S.page.evaluate(() => window.__rsCalls.at(-1).days), 3);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="back"]').click());
  assert.ok(await root((r) => !!r.querySelector(".card")));
  await S.page.evaluate(() => { const e = window.__el; const orig = e._hass.callWS; e._hass.callWS = async (m) => (m.type === "climate_assistant/get_rooms" ? { rooms: [] } : orig(m)); return e._openRoomStats(); });
  await S.page.waitForTimeout(200);
  assert.match(await root((r) => r.querySelector(".empty").textContent), /No data yet/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("boiler settings: helpers (input_number, input_boolean) and switches can be chosen for temperatures and hot water", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states;
    st["input_number.vorlauf_temp"] = { entity_id: "input_number.vorlauf_temp", state: "41", attributes: { friendly_name: "Vorlauf Temperatur" } };
    st["switch.ww_zirkulation"] = { entity_id: "switch.ww_zirkulation", state: "off", attributes: { friendly_name: "Zirkulation Pumpe" } };
    st["input_boolean.warmwasser"] = { entity_id: "input_boolean.warmwasser", state: "off", attributes: { friendly_name: "Warmwasser aktiv" } };
    e._openSettings(); e._tab = "heating"; e._heatSetTab = "dhw"; e._heatCands = []; e._renderSettings();
  });
  const dhw = await root((r) => ({ circ: [...r.querySelectorAll('[data-heat-role="dhw_circ"] option')].map((o) => o.value), active: [...r.querySelectorAll('[data-heat-role="dhw_active"] option')].map((o) => o.value) }));
  assert.ok(dhw.circ.includes("switch.ww_zirkulation")); assert.ok(dhw.active.includes("input_boolean.warmwasser"));
  await S.page.evaluate(() => { const e = window.__el; e._heatSetTab = "heating"; e._renderSettings(); });
  const flow = await root((r) => [...r.querySelectorAll('[data-heat-role="flow"] option')].map((o) => o.value));
  assert.ok(flow.includes("input_number.vorlauf_temp"));
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("an air conditioner card offers fan speed and swing and sets them through climate services", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states["climate.bad"];
    st.attributes = { ...st.attributes, fan_modes: ["auto", "low", "high"], fan_mode: "auto", swing_modes: ["off", "vertical"], swing_mode: "off" };
    e._hass = { ...e._hass };
    e._expanded = new Set(["climate.bad"]);
    e._render();
  });
  assert.ok(await root((r) => !!r.querySelector('select[data-ext="fan_mode"]') && !!r.querySelector('select[data-ext="swing_mode"]') && !r.querySelector('select[data-ext="swing_horizontal_mode"]')));
  await S.page.evaluate(() => { const sel = window.__el.shadowRoot.querySelector('select[data-ext="fan_mode"]'); sel.value = "high"; sel.dispatchEvent(new Event("change", { bubbles: true })); });
  const call = await S.page.evaluate(() => window.__calls.filter((c) => c.s === "set_fan_mode").at(-1));
  assert.deepEqual(call, { d: "climate", s: "set_fan_mode", data: { entity_id: "climate.bad", fan_mode: "high" } });
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("electric heaters: add one, fill it, add a person, save sends the list, remove it", async () => {
  await begin({ ...CONFIG, schedules: [{ id: "pl", name: "Floor plan", kind: "heating", enabled: true, entities: [], entries: [{ days: [0], start: "06:00", end: "22:00" }] }] });
  await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states;
    st["switch.floor"] = { entity_id: "switch.floor", state: "off", attributes: { friendly_name: "Floor relay" } };
    st["person.anna"] = { entity_id: "person.anna", state: "home", attributes: { friendly_name: "Anna" } };
    e._electric = [];
    e._openSettings(); e._tab = "electric"; e._renderSettings();
  });
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector("[data-add-electric]").click());
  await S.page.evaluate(() => {
    const r = window.__el.shadowRoot, sel = r.querySelector('select[data-bind="electric_heaters/0/entity"]');
    sel.value = "switch.floor"; sel.dispatchEvent(new Event("change", { bubbles: true }));
  });
  assert.ok(await root((r) => !!r.querySelector('input[data-bind="electric_heaters/0/hysteresis"]'))); // a switch needs a hysteresis
  await S.page.evaluate(() => {
    const r = window.__el.shadowRoot;
    const set = (q, v, ev) => { const el = r.querySelector(q); el.value = v; el.dispatchEvent(new Event(ev, { bubbles: true })); };
    set('select[data-bind="electric_heaters/0/schedule"]', "pl", "change");
    set('input[data-bind="electric_heaters/0/target"]', "24", "input");
    set('[data-add-elec-presence="0"]', "person.anna", "change");
  });
  const draft = await S.page.evaluate(() => window.__el._draft.electric_heaters[0]);
  assert.equal(draft.schedule, "pl"); assert.equal(draft.target, 24); assert.deepEqual(draft.presence, ["person.anna"]); assert.equal(draft.entity, "switch.floor");
  await S.page.evaluate(() => window.__calls.splice(0));
  await S.page.evaluate(() => window.__el._saveSettingsNow && window.__el._saveSettingsNow());
  await S.page.waitForTimeout(200);
  const sent = await S.page.evaluate(() => window.__calls.find((c) => c.type === "climate_assistant/set_config"));
  assert.equal(sent.electric_heaters.length, 1); assert.equal(sent.electric_heaters[0].entity, "switch.floor"); assert.equal(sent.electric_heaters[0].target, 24);
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector("[data-del-electric]").click());
  assert.equal(await S.page.evaluate(() => window.__el._draft.electric_heaters.length), 0);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("electric heaters are shown on the overview with temperature, target and reason, and their log messages are translated", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el;
    e._electric = [{ id: "f1", name: "Bad Fußboden", entity: "switch.f", temp: 21.2, wish: 24, on: true, reason: "pv" }, { id: "f2", name: "Flur", entity: "switch.g", temp: null, wish: 17, on: false, reason: "away" }];
    e._render();
  });
  const rows = await root((r) => [...r.querySelectorAll(".obs.elec")].map((x) => ({ heating: x.classList.contains("heating"), txt: x.textContent })));
  assert.equal(rows.length, 2);
  assert.ok(rows[0].heating); assert.match(rows[0].txt, /Bad Fußboden/); assert.match(rows[0].txt, /21\.2/); assert.match(rows[0].txt, /24\.0/); assert.match(rows[0].txt, /PV surplus/);
  assert.match(rows[1].txt, /nobody home/);
  const text = await S.page.evaluate(() => { const e = window.__el; e._lang = "de"; return e._logText({ kind: "electric_mode", msg: "x", data: { name: "Flur", reason_key: "away", wish: 17 } }); });
  assert.match(text, /Elektroheizung Flur/); assert.match(text, /niemand zu Hause/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the backup page offers an export of the room data that asks the backend and downloads a file", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el; window.__dl = [];
    const orig = e._hass.callWS;
    e._hass.callWS = async (m) => (m.type === "climate_assistant/export_room_data" ? { climate_assistant_room_data: 1, rooms: {} } : orig(m));
    HTMLAnchorElement.prototype.click = function () { window.__dl.push(this.download); };
    e._openSettings(); e._tab = "backup"; e._renderSettings();
  });
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="exportRoomData"]').click());
  await S.page.waitForTimeout(200);
  assert.match(await S.page.evaluate(() => window.__dl[0]), /^climate-assistant-room-data-\d{4}-\d{2}-\d{2}\.json$/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the backup page offers an export of the log that asks the backend and downloads a file", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el; window.__dl = [];
    const orig = e._hass.callWS;
    e._hass.callWS = async (m) => (m.type === "climate_assistant/export_log" ? { climate_assistant_log: 1, log: [], covers: {} } : orig(m));
    HTMLAnchorElement.prototype.click = function () { window.__dl.push(this.download); };
    e._openSettings(); e._tab = "backup"; e._renderSettings();
  });
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="exportLog"]').click());
  await S.page.waitForTimeout(200);
  assert.match(await S.page.evaluate(() => window.__dl[0]), /^climate-assistant-log-\d{4}-\d{2}-\d{2}\.json$/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("an element that got its hass before the class was defined still starts (Home Assistant may create it early)", async () => {
  const page = await S.browser.newPage({ viewport: { width: 900, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("http://ha.test/**", (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === "/") return r.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><body></body>" });
    r.fulfill({ status: 200, body: readFileSync(join(ROOT, u.pathname)), contentType: u.pathname.endsWith(".js") ? "text/javascript" : "font/woff2" });
  });
  await page.goto("http://ha.test/");
  await page.evaluate(async () => {
    const el = document.createElement("climate-assistant-panel"); // not defined yet: a plain element
    document.body.append(el);
    el.hass = {
      floors: {}, areas: {}, devices: {}, entities: {}, states: { "climate.wz": { entity_id: "climate.wz", state: "heat", attributes: { friendly_name: "WZ", current_temperature: 20, temperature: 21, hvac_modes: ["off", "heat"], min_temp: 5, max_temp: 30 } } },
      language: "en", user: { is_admin: true }, config: { unit_system: { temperature: "°C" } },
      callWS: async () => ({ plan: { target: 21, setback: 17 }, entities: ["climate.wz"], profiles: {}, devices: {}, schedules: [], covers: {}, cover_settings: {} }),
      connection: { subscribeMessage: async (cb) => { cb({ devices: [], summer: false, vacation: false }); return () => {}; } },
    };
    const s = document.createElement("script");
    s.type = "module"; s.src = "http://ha.test/climate-assistant-panel.js?v=early";
    document.head.append(s);
    await customElements.whenDefined("climate-assistant-panel");
  });
  await page.waitForTimeout(800);
  const text = await page.evaluate(() => document.querySelector("climate-assistant-panel").shadowRoot.querySelector("h1 span").textContent);
  await page.close();
  assert.deepEqual(errors, []);
  assert.equal(text, "Climate Assistant");
});

test("settings by room: tabs on top, the room list on the left with foldable floors, one tab per kind of device", async () => {
  await begin();
  const r = await S.page.evaluate(async () => {
    const e = window.__el;
    e._hass.floors = { eg: { floor_id: "eg", name: "Erdgeschoss", level: 0 }, og: { floor_id: "og", name: "Obergeschoss", level: 1 } };
    e._hass.areas = { wz: { area_id: "wz", name: "Wohnzimmer", floor_id: "eg" }, bad: { area_id: "bad", name: "Bad", floor_id: "og" }, garage: { area_id: "garage", name: "Garage" } };
    e._hass.entities["cover.wz"] = { area_id: "wz" };
    e._openSettings(); e._tab = "devices"; e._renderSettings(); // the old tab name leads to the rooms
    const R = e.shadowRoot, q = (s) => R.querySelector(s), all = (s) => [...R.querySelectorAll(s)];
    const names = () => all(".rlist .rrow").map((b) => b.querySelector("b").textContent);
    const out = {};
    out.nav = all(".snav .snb").map((b) => b.dataset.tab);
    out.tab = e._tab;
    out.floors = all(".rlist .rfl").map((b) => b.dataset.roomFloor);
    out.list = names(); // at first every floor is folded in
    q('[data-room-floor="eg"]').click(); // unfold the ground floor
    out.eg = names();
    for (const k of ["og", "__none", "__empty"]) q(`[data-room-floor="${k}"]`).click();
    out.all = names();
    q('[data-room-floor="og"]').click(); // fold one in again
    out.folded = names();
    q('[data-room-pick="wz"]').click();
    out.room = e._room;
    out.head = q(".rhead h3").textContent;
    out.tabs = all(".rtab").map((b) => b.dataset.roomTab);
    q('[data-room-tab="covers"]').click();
    out.cover = !!q('.rbody [data-bind^="covers/cover.wz/"]');
    return out;
  });
  assert.deepEqual(r.nav, ["overview", "general", "schedules", "rooms", "heating", "electric", "backup"]);
  assert.equal(r.tab, "rooms");
  assert.deepEqual(r.floors, ["eg", "og", "__none", "__empty"]); // the floors by level, "no floor", then the rooms without sensors
  assert.deepEqual(r.list, []);
  assert.deepEqual(r.eg, ["Wohnzimmer"]);
  assert.deepEqual(r.all, ["Wohnzimmer", "Bad", "No area", "Garage"]);
  assert.deepEqual(r.folded, ["Wohnzimmer", "No area", "Garage"]);
  assert.equal(r.room, "wz");
  assert.equal(r.head, "Wohnzimmer");
  assert.ok(r.tabs.includes("trv") && r.tabs.includes("covers") && r.tabs.includes("load"));
  assert.equal(r.cover, true);
  await S.page.screenshot({ path: process.env.ROOMS_SHOT || "/tmp/rooms.png" });
});

test("the heated floor area of the building key figure adds up the rooms of the heat load calculation, also rooms without a thermostat", async () => {
  const days = Array.from({ length: 28 }, (_, i) => ({ day: `2026-11-${String(i + 1).padStart(2, "0")}`, kwh: 100, heat: 90, dhw: 10, other: 0, hdd: 12, cycles: 20 }));
  const heating = { ...HEAT, days, kpis: { today_kwh: 100, kwh_per_hdd_7: 7, cycles_per_day_7: 10, cycle_minutes_7: 40, idle_share_14: 9 }, live: { state: "HEATING", flow: 49 }, tasks: [], recommendations: [], hints: [] };
  const cfg = { ...CONFIG, devices: { ...CONFIG.devices, "climate.bad": { room_area: 8 }, "climate.wz": { room_area: 20 } }, room_loads: { keller: { include: true, room_area: 13.32 } } };
  await begin(cfg, { heating });
  await S.page.evaluate(async () => { const e = window.__el; e._hass.areas = { keller: { name: "Keller" } }; e._heatTab = "data"; await e._openHeating(); });
  const text = await root((r) => [...r.querySelectorAll(".hhint")].map((x) => x.textContent.replace(/\s+/g, " ")).join(" | "));
  assert.match(text, /for 41 m² of room area \(3 of 3 rooms with a size\)/, text); // 20 + 8 m² of the thermostat rooms and 13.32 m² of the cellar room without one
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the heating page shows the return temperature with the spread and warns of a high return with a gas boiler", async () => {
  const heating = { ...HEAT, live: { state: "HEATING", flow: 62, return: 58, outdoor: 3 }, tasks: [], recommendations: [], hints: [] };
  await begin(CONFIG, { heating });
  await S.page.evaluate(async () => { window.__el._heatTab = "overview"; await window.__el._openHeating(); });
  const text = await root((r) => [...r.querySelectorAll(".htiles, .hchips, .hhint")].map((x) => x.textContent.replace(/\s+/g, " ")).join(" | "));
  assert.match(text, /(Return temperature|Rücklauftemperatur)\s*58 °C/, text);
  assert.match(text, /(Spread|Spreizung)\s*4 K/);
  assert.match(text, /55 °C/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the comfort settings can be set generally and per room and are sent when saving", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._genTab = "comfort"; e._renderSettings(); });
  const setVal = (sel, val, evt = "change") => S.page.evaluate(([s, v, ev]) => { const i = window.__el.shadowRoot.querySelector(s); i.value = v; i.dispatchEvent(new Event(ev, { bubbles: true })); }, [sel, val, evt]);
  const opts = await S.page.evaluate(() => [...window.__el.shadowRoot.querySelectorAll('select[data-bind="comfort/night_mode"] option')].map((o) => o.textContent.trim()));
  assert.equal(opts.length, new Set(opts).size); // no entry twice (it was "Rate like the day" two times)
  assert.equal(opts.length, 2);
  await setVal('[data-bind="comfort/tol"]', "2", "input");
  await setVal('select[data-bind="comfort/night_mode"]', "skip");
  await setVal('select[data-bind="comfort/skip_off"]', "0");
  await S.page.evaluate(() => { const d = window.__el.shadowRoot.querySelector("details[data-cf]"); d.open = true; });
  const key = await S.page.evaluate(() => window.__el.shadowRoot.querySelector("details[data-cf]").dataset.cf);
  await setVal(`[data-bind="comfort_rooms/${key}/tol"]`, "0.5", "input");
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.deepEqual(sent.comfort, { tol: 2, night_mode: "skip", skip_off: false });
  assert.deepEqual(sent.comfort_rooms[key], { tol: 0.5 });
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("a room with a comfort hint explains how the value is calculated and uses the chosen limits", async () => {
  const rs = { rooms: [{ key: "wz", name: "Wohnzimmer", devices: ["climate.wz"], score: 70, notes: [["comfort", "mid"]],
    comfort: { overall: 0.7, day: 0.7, night: 0.7, warm: 0, deviation: -0.5, samples: 100, limits: [40, 90], cfg: { tol: 1.5, night_mode: "skip", night_from: 23, night_to: 5, grace: 90, skip_off: true, yellow: 90, red: 40 } } }] };
  await begin(CONFIG, { heating: HEAT, rs });
  await S.page.evaluate(() => { const e = window.__el; e._rs = window.__rs || e._rs; });
  await S.page.evaluate((r) => { const e = window.__el; e._rs = r; e._view = "roomstats"; e._renderRoomStats(); }, rs);
  const info = await root((r) => r.querySelector(".rsinfo").textContent.replace(/\s+/g, " "));
  assert.match(info, /1[.,]5/);
  assert.match(info, /90 Minuten|90 minutes/);
  assert.match(info, /23[–-]5/);
  assert.match(info, /90 %.*40 %|90 %, red below 40 %|gelb unter 90 %|Yellow below 90 %/i);
  assert.equal(await root((r) => r.querySelector(".airtiles .at b").className), "mid");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("an air conditioner marked 'hide in winter mode' disappears in winter mode and returns in summer mode", async () => {
  const cfg = { ...CONFIG, summer_entity: "input_boolean.summer", devices: { ...CONFIG.devices, "climate.ac": { device_type: "ac", hide_winter: true } } };
  await begin(cfg);
  const ids = () => root((r) => [...r.querySelectorAll(".card[data-id]")].map((c) => c.dataset.id));
  await S.page.evaluate(() => { const e = window.__el; e._summer = false; e._renderMain ? e._renderMain() : e._render(); });
  assert.ok(!(await ids()).includes("climate.ac"));
  assert.ok((await ids()).includes("climate.wz"));
  await S.page.evaluate(() => { const e = window.__el; e._summer = true; e._renderMain ? e._renderMain() : e._render(); });
  assert.ok((await ids()).includes("climate.ac"));
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("a shutter can follow sunrise and sunset with offsets, and the values are sent when saving", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "rooms"; e._roomTab = "covers"; e._room = e._loc("cover.wz").areaId || "__none"; e._renderSettings(); });
  const setVal = (sel, val, evt) => S.page.evaluate(([s, v, ev]) => { const i = window.__el.shadowRoot.querySelector(s); i.value = v; i.dispatchEvent(new Event(ev, { bubbles: true })); }, [sel, val, evt]);
  await setVal('select[data-bind="covers/cover.wz/open_mode"]', "sunrise", "change");
  await setVal('select[data-bind="covers/cover.wz/close_mode"]', "sunset", "change");
  await setVal('[data-bind="covers/cover.wz/sunset_offset"]', "15", "input");
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.covers["cover.wz"].open_mode, "sunrise");
  assert.equal(sent.covers["cover.wz"].close_mode, "sunset");
  assert.equal(sent.covers["cover.wz"].sunset_offset, 15);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the lock-out protection and the lift-on-open option are off by default and sent when ticked", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "rooms"; e._roomTab = "covers"; e._room = e._loc("cover.wz").areaId || "__none"; e._renderSettings(); });
  const checked = (sel) => S.page.evaluate((s) => window.__el.shadowRoot.querySelector(s).checked, sel);
  assert.equal(await checked('input[data-bind="covers/cover.wz/lockout_guard"]'), false);
  assert.equal(await checked('input[data-bind="covers/cover.wz/lift_on_open"]'), false);
  await S.page.evaluate(() => { for (const k of ["lockout_guard", "lift_on_open"]) { const i = window.__el.shadowRoot.querySelector(`input[data-bind="covers/cover.wz/${k}"]`); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); } });
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.covers["cover.wz"].lockout_guard, true);
  assert.equal(sent.covers["cover.wz"].lift_on_open, true);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the design follows Home Assistant, can be set to light or dark, and the choice is stored for the user", async () => {
  await begin();
  const theme = () => S.page.evaluate(() => window.__el.getAttribute("data-theme"));
  await S.page.evaluate(() => { const e = window.__el; e._themePref = ""; e.hass = { ...e._hass, themes: { darkMode: false } }; });
  assert.equal(await theme(), "light"); // auto: Home Assistant is light
  await S.page.evaluate(() => { const e = window.__el; e.hass = { ...e._hass, themes: { darkMode: true } }; });
  assert.equal(await theme(), "dark");
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._genTab = "system"; e._renderSettings(); window.__calls.length = 0; });
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="theme"][data-val="light"]').click());
  assert.equal(await theme(), "light");
  const saved = (await calls("c.type === 'frontend/set_user_data'"))[0];
  assert.equal(saved.value, "light");
  await S.page.evaluate(() => { const e = window.__el; e.hass = { ...e._hass, themes: { darkMode: true } }; });
  assert.equal(await theme(), "light"); // the own choice wins over Home Assistant
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-act="theme"][data-val="auto"]').click());
  assert.equal(await theme(), "dark");
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the sidebar name and the dashboard card are changed in the appearance card", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._genTab = "system"; e._renderSettings(); window.__calls.length = 0; });
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('[data-panelset="title"]'); i.value = "Heizung Zuhause"; i.dispatchEvent(new Event("change", { bubbles: true })); });
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('[data-panelset="card"]'); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); });
  const sent = await calls("c.type === 'climate_assistant/set_panel_settings'");
  assert.deepEqual(sent.map((c) => [c.panel_title, c.dashboard_card]), [["Heizung Zuhause", undefined], [undefined, true]]);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the dashboard card shows the panel inside a dashboard", async () => {
  await begin();
  const result = await S.page.evaluate(async () => {
    await import("http://ha.test/climate-assistant-card.js?v=test");
    const card = document.createElement("climate-assistant-card");
    document.body.appendChild(card);
    card.setConfig({ height: 700 });
    card.hass = window.__el._hass;
    await new Promise((r) => setTimeout(r, 900));
    const panel = card.shadowRoot.querySelector("climate-assistant-panel");
    return { embedded: panel && panel.hasAttribute("embedded"), cards: panel && panel.shadowRoot.querySelectorAll(".card").length, size: card.getCardSize(),
      registered: window.customCards.some((c) => c.type === "climate-assistant-card") };
  });
  assert.equal(result.embedded, true);
  assert.ok(result.cards >= 2);
  assert.equal(result.registered, true);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("boiler without a state entity: a power sensor can be chosen, the thresholds appear and are sent, the mode is marked as derived", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states;
    st["sensor.therme_leistung"] = { entity_id: "sensor.therme_leistung", state: "37", attributes: { friendly_name: "Therme Leistung", device_class: "power", unit_of_measurement: "W" } };
    e._openSettings(); e._tab = "heating"; e._heatSetTab = "heating"; e._heatCands = []; e._renderSettings();
  });
  const opts = await root((r) => [...r.querySelectorAll('[data-heat-role="boiler_power"] option')].map((o) => o.value));
  assert.ok(opts.includes("sensor.therme_leistung"));
  assert.equal(await root((r) => !!r.querySelector('[data-bind="heating_detect/power_min"]')), false); // no sensor chosen yet
  await S.page.evaluate(() => { const e = window.__el; e._draft.heating = { ...e._draft.heating, boiler_power: "sensor.therme_leistung" }; delete e._draft.heating.state; e._renderSettings(); });
  assert.equal(await root((r) => !!r.querySelector('[data-bind="heating_detect/power_min"]')), true);
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('[data-bind="heating_detect/power_min"]'); i.value = "25"; i.dispatchEvent(new Event("input", { bubbles: true })); });
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.heating.boiler_power, "sensor.therme_leistung");
  assert.deepEqual(sent.heating_detect, { power_min: 25 });
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the heating page marks a mode derived from measurements", async () => {
  const heating = { ...HEAT, live: { state: "DHW", derived: true, flow: 36, return: 48 }, tasks: [], recommendations: [], hints: [] };
  await begin(CONFIG, { heating });
  await S.page.evaluate(async () => { window.__el._heatTab = "overview"; await window.__el._openHeating(); });
  const text = await root((r) => r.querySelector(".hstate").textContent.replace(/\s+/g, " "));
  assert.match(text, /DHW \((from measurements|aus Messwerten)\)/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});


test("a room with only door contacts says doors, with only windows windows, with both windows and doors", async () => {
  await begin();
  const r = await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states;
    st["binary_sensor.tuer"] = { entity_id: "binary_sensor.tuer", state: "off", attributes: { device_class: "door" } };
    st["binary_sensor.fenster"] = { entity_id: "binary_sensor.fenster", state: "off", attributes: { device_class: "window" } };
    return [e._contactTab(["binary_sensor.tuer"]), e._contactTab(["binary_sensor.fenster"]), e._contactTab(["binary_sensor.tuer", "binary_sensor.fenster"]), e._contactTab([])];
  });
  assert.deepEqual(r, ["doorsTab", "windowsTab", "windowsDoorsTab", "windowsTab"]);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("awnings: found by device class in their room, switched on there, saved, and not offered as shutters", async () => {
  await begin();
  await S.page.evaluate(() => {
    const e = window.__el, st = e._hass.states;
    st["cover.markise"] = { entity_id: "cover.markise", state: "closed", attributes: { friendly_name: "Markise", device_class: "awning", current_position: 0 } };
    st["sensor.wind_kmh"] = { entity_id: "sensor.wind_kmh", state: "12", attributes: { friendly_name: "Wind", unit_of_measurement: "km/h" } };
    e._openSettings(); e._tab = "rooms"; e._room = "__none"; e._roomTab = "awnings"; e._renderSettings();
  });
  assert.equal(await S.page.evaluate(() => window.__el._coverIds().includes("cover.markise")), false);
  assert.equal(await root((r) => !!r.querySelector('[data-bind="awnings/cover.markise/wind_limit"]')), false); // off until switched on
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-awning-toggle="cover.markise"]').click());
  assert.equal(await root((r) => !!r.querySelector('[data-bind="awnings/cover.markise/wind_limit"]')), true);
  await S.page.evaluate(() => { const s = window.__el.shadowRoot.querySelector('[data-bind="awnings/cover.markise/wind_sensor"]'); s.value = "sensor.wind_kmh"; s.dispatchEvent(new Event("change", { bubbles: true })); });
  await S.page.evaluate(() => { const i = window.__el.shadowRoot.querySelector('[data-bind="awnings/cover.markise/wind_limit"]'); i.value = "45"; i.dispatchEvent(new Event("input", { bubbles: true })); });
  await S.page.evaluate(() => { window.__calls.length = 0; return window.__el._saveSettingsNow(); });
  const sent = (await calls("c.type === 'climate_assistant/set_config'"))[0];
  assert.equal(sent.awnings["cover.markise"].wind_sensor, "sensor.wind_kmh");
  assert.equal(Number(sent.awnings["cover.markise"].wind_limit), 45);
  assert.ok(!("cover.markise" in sent.covers)); // an awning is no shutter
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector('[data-awning-toggle="cover.markise"]').click());
  assert.equal(await root((r) => !!r.querySelector('[data-bind="awnings/cover.markise/wind_limit"]')), false);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("the general settings are grouped in sections, every card is in exactly one, and switching keeps the draft", async () => {
  await begin();
  const r = await S.page.evaluate(() => {
    const e = window.__el; e._openSettings(); e._tab = "general";
    const seen = {};
    for (const t of ["operation", "comfort", "covers", "weather", "energy", "system"]) { e._genTab = t; e._renderSettings(); seen[t] = [...e.shadowRoot.querySelectorAll(".gcols > .scard")].map((c) => ((c.querySelector("h3, h4") || {}).textContent || "").trim()); }
    e._genTab = "operation"; e._renderSettings();
    const i = e.shadowRoot.querySelector('[data-bind="profiles/comfort"]'); i.value = "23"; i.dispatchEvent(new Event("input", { bubbles: true }));
    e.shadowRoot.querySelector('[data-gen-tab="energy"]').click();
    const tab = e._genTab; e.shadowRoot.querySelector('[data-gen-tab="operation"]').click();
    e._genTab = "weather"; e._renderSettings();
    const has = (k) => !!e.shadowRoot.querySelector(`[data-bind="${k}"]`);
    const weatherBinds = { station: has("outdoor_station") && has("weather_entity"), forecast: has("cover_settings/forecast_weather"), outdoor: has("cover_settings/outdoor_sensor"), lux: has("cover_settings/lux_sensor") };
    e._genTab = "covers"; e._renderSettings();
    const shutterWeather = has("cover_settings/outdoor_sensor") || has("cover_settings/lux_sensor") || has("cover_settings/forecast_weather");
    e._genTab = "operation"; e._renderSettings();
    return { seen, weatherBinds, shutterWeather, tab, comfort: e.shadowRoot.querySelector('[data-bind="profiles/comfort"]').value };
  });
  const all = Object.values(r.seen).flat();
  assert.equal(all.length, new Set(all).size);
  assert.ok(all.length >= 12);
  assert.ok(Object.values(r.seen).every((x) => x.length > 0));
  assert.equal(r.tab, "energy");
  assert.equal(r.comfort, "23");
  assert.equal(r.weatherBinds.station && r.weatherBinds.forecast && r.weatherBinds.outdoor && r.weatherBinds.lux, true); // everything weather is in one section
  assert.equal(r.shutterWeather, false);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("heating settings: the history can be rebuilt from the recorder and the result is shown", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "heating"; e._heatSetTab = "gas"; e._heatCands = []; e._renderSettings(); });
  assert.equal(await root((r) => !!r.querySelector("[data-backfill]")), true);
  await S.page.evaluate(() => { const e = window.__el; const call = e._hass.callWS; e._hass.callWS = (m) => (m.type === "climate_assistant/backfill_heating" ? Promise.resolve({ exact: 3, approx: 40, skipped: 1 }) : call(m)); window.__calls.length = 0; });
  await S.page.evaluate(() => window.__el.shadowRoot.querySelector("[data-backfill]").click());
  await S.page.waitForTimeout(300);
  assert.match(await root((r) => r.querySelector("[data-backfill]").closest(".scard").textContent.replace(/\s+/g, " ")), /3 (days exact|Tage genau)/);
  await S.page.evaluate(() => { const e = window.__el; e._hass.callWS = () => Promise.reject({ code: "no_gas_meter" }); window.__el.shadowRoot.querySelector("[data-backfill]").click(); });
  await S.page.waitForTimeout(300);
  assert.match(await root((r) => r.querySelector("[data-backfill]").closest(".scard").textContent), /gas meter|Gaszähler/);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("radiator settings: a room size without radiator data says what is missing, not that the size is missing", async () => {
  await begin();
  const html = await S.page.evaluate(() => {
    const e = window.__el;
    e._openSettings();
    const id = e._draft.entities.find((x) => e._typeOf(x, e._draft) !== "ac");
    e._draft.building_standard = "standard";
    e._draft.devices = { ...(e._draft.devices || {}), [id]: { room_area: 35.24 } };
    const withSize = e._radSection(id, e._draft.devices[id]);
    e._draft.devices[id] = {};
    return { withSize, without: e._radSection(id, e._draft.devices[id]), tag: e.t("roomNeedRad"), miss: e.t("roomNeedMissing") };
  });
  assert.ok(html.withSize.includes(html.tag) && !html.withSize.includes(html.miss));
  assert.ok(html.without.includes(html.miss));
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("settings: an electric heater without an entity is not sent and the awning pickers offer no weather entity", async () => {
  await begin();
  const r = await S.page.evaluate(async () => {
    const e = window.__el;
    e._openSettings();
    e._hass.states["weather.home"] = { entity_id: "weather.home", state: "sunny", attributes: { friendly_name: "Wetter", temperature: 20 } };
    e._hass.states["sensor.wind_x"] = { entity_id: "sensor.wind_x", state: "5", attributes: { friendly_name: "Wind X" } };
    e._draft.awnings = { "cover.markise": {} };
    const html = e._awningDetail("cover.markise");
    e._draft.electric_heaters = [{ id: "e1", name: "leer", entity: "", presence: [] }, { id: "e2", name: "voll", entity: "climate.ac", presence: [] }];
    window.__calls.length = 0;
    await e._saveSettingsNow();
    const sent = window.__calls.find((m) => m.type === "climate_assistant/set_config");
    return { weather: html.includes("weather.home"), sensor: html.includes("sensor.wind_x"), heaters: ((sent || {}).electric_heaters || []).map((h) => h.id) };
  });
  assert.equal(r.weather, false);
  assert.equal(r.sensor, true);
  assert.deepEqual(r.heaters, ["e2"]);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("panel: an error while saving the panel title is shown, and Escape from another dialog or a text field does not leave the view", async () => {
  await begin();
  const r = await S.page.evaluate(async () => {
    const e = window.__el;
    e._hass.callWS = () => Promise.reject(new Error("no admin"));
    await e._savePanelSetting({ title: "x" });
    const toast = e._root.querySelector("[role=alert]");
    e._view = "log";
    const key = (target) => { const ev = new KeyboardEvent("keydown", { key: "Escape", bubbles: true, composed: true }); target.dispatchEvent(ev); };
    const other = document.createElement("div");
    document.body.appendChild(other);
    key(other);
    const stayedOutside = e._view === "log";
    key(document.body);
    return { toast: toast && toast.textContent, stayedOutside, left: e._view !== "log" };
  });
  assert.equal(r.toast, "no admin");
  assert.equal(r.stayedOutside, true);
  assert.equal(r.left, true);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("heat load: the roof and dormer fields appear only when the room is ticked as under the roof", async () => {
  await begin();
  await S.page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "load"; e._renderSettings(); });
  const count = () => root((r) => r.querySelectorAll('input[data-bind$="/load_roof_m2"]').length);
  const box = 'input[data-bind$="/load_attic"]';
  assert.equal(await root((r) => !!r.querySelector('input[data-bind$="/load_attic"]')), true);
  assert.equal(await count(), 0);
  await S.page.evaluate(() => { const c = window.__el.shadowRoot.querySelector('input[data-bind$="/load_attic"]'); c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); });
  await S.page.waitForTimeout(200);
  assert.equal(await count() > 0, true);
  assert.equal(await root((r) => !!r.querySelector('input[data-bind$="/load_dormer_m2"]')), true);
  assert.ok(box);
  assert.deepEqual(S.errors, []);
  await S.page.close();
});

test("settings: a weather station device is offered with all its readings", async () => {
  await begin();
  const out = await S.page.evaluate(() => {
    const e = window.__el, h = e._hass;
    h.devices = { dev_ws: { name: "Wetterstation" }, dev_other: { name: "Nur Temperatur" } };
    h.entities = { ...h.entities, "sensor.ws_t": { device_id: "dev_ws" }, "sensor.ws_h": { device_id: "dev_ws" }, "sensor.ws_p": { device_id: "dev_ws" }, "sensor.o_t": { device_id: "dev_other" } };
    h.states = { ...h.states,
      "sensor.ws_t": { state: "1.5", attributes: { device_class: "temperature", unit_of_measurement: "°C", friendly_name: "Außen Temperatur" } },
      "sensor.ws_h": { state: "88", attributes: { device_class: "humidity", unit_of_measurement: "%", friendly_name: "Außen Feuchte" } },
      "sensor.ws_p": { state: "1012", attributes: { device_class: "pressure", unit_of_measurement: "hPa", friendly_name: "Wetterstation Luftdruck" } },
      "sensor.o_t": { state: "3", attributes: { device_class: "temperature", friendly_name: "Nur T" } } };
    const names = e._stationDevices("").map((x) => x[1]);
    e._draft = { ...(e._draft || {}), outdoor_station: "dev_ws" };
    return { names, readings: e._stationReadings("dev_ws") };
  });
  assert.deepEqual(out.names, ["Wetterstation"]);
  assert.match(out.readings, /88 %/);
  assert.match(out.readings, /1012 hPa/);
  assert.doesNotMatch(out.readings, /Wetterstation Luftdruck/); // the name of the device in front of a reading is cut off
  await S.page.close();
});
