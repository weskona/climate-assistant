// A tour through every page of the panel with a rich configuration, in both languages: nothing may throw and every page must render.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { S, start, root, launch } from "./harness.mjs";

const CONFIG = {
  schedules: [
    { id: "h1", name: "Heizen", kind: "heating", enabled: true, entities: ["climate.wz", "climate.bad"], target: 21, setback: 17, entries: [{ days: [0, 1, 2, 3, 4], start: "06:00", end: "22:00" }] },
    { id: "c1", name: "Rollläden", kind: "cover", enabled: true, entities: ["cover.wz"], open_position: 100, close_position: 0, entries: [{ days: [0, 1, 2, 3, 4, 5, 6], start: "07:00", end: "20:00" }] },
    { id: "a1", name: "Klima", kind: "ac", enabled: true, entities: ["climate.ac"], variants: [{ season: "summer", ac_mode: "cool", entries: [] }], entries: [] },
  ],
  covers: { "cover.wz": { azimuth: 180, shade_position: 30 } },
  devices: { "climate.ac": { device_type: "ac", ac_min_temp: 18, ac_max_temp: 26 }, "climate.bad": { room_area: 8, room_height: 2.5 } },
  entities: ["climate.wz", "climate.bad", "climate.ac"],
  heating: { gas: "sensor.gas", outdoor: "sensor.out", flow: "sensor.flow" },
  energy_price: 0.12, weather_entity: "weather.home",
};
const HEAT = { configured: true, kpis: { house_design_w: 7200, house_w_per_k: 225, house_days: 20 }, days: [], tasks: [], recommendations: [], config: { gas: "sensor.gas" }, diagnostics: {} };
const TABS = ["overview", "general", "schedules", "devices", "ac", "covers", "windows", "heating", "load", "backup"];

before(async () => { await launch(); });
after(async () => { await S.browser.close(); });

async function addStates() {
  await S.page.evaluate(() => {
    const st = window.__el._hass.states;
    st["cover.wz"] = { entity_id: "cover.wz", state: "open", attributes: { friendly_name: "WZ Rollladen", current_position: 100 } };
    st["climate.ac"] = { entity_id: "climate.ac", state: "cool", attributes: { friendly_name: "Klima", current_temperature: 25, temperature: 23, hvac_modes: ["off", "cool", "heat", "heat_cool"], min_temp: 16, max_temp: 30 } };
    window.__el.hass = { ...window.__el._hass };
  });
}

for (const language of ["en", "de"]) {
  test(`every page renders without an error (${language})`, async () => {
    await start(CONFIG, { language, heating: HEAT });
    await addStates();
    await S.page.waitForTimeout(300);
    for (const tab of TABS) {
      await S.page.evaluate((t) => { const e = window.__el; e._openSettings(); e._tab = t; e._renderSettings(); }, tab);
      await S.page.waitForTimeout(120);
      const text = await root((r) => (r.querySelector(".sbody") || {}).textContent || "");
      assert.ok(text.trim().length > 20, `tab ${tab} is empty`);
      assert.ok(!/undefined|\[object|NaN/.test(text), `tab ${tab}: ${text.match(/.{20}(undefined|\[object|NaN).{20}/)}`);
    }
    for (const open of ["_openLog", "_openHeating", "_goMain"]) {
      await S.page.evaluate(async (m) => { const e = window.__el; if (e._view === "settings") e._isDirty = () => false; await e[m](); }, open);
      await S.page.waitForTimeout(200);
    }
    assert.deepEqual(S.errors, []);
    await S.page.close();
  });
}
