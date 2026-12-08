// Browser tests: the real panel in Chromium with a mocked Home Assistant (states, registries, websocket).
// Run: npm i --no-save playwright && npx playwright install chromium && node --test tests/frontend/e2e/
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(join(process.env.NODE_PATH || "", "playwright"))); }

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../custom_components/climate_assistant/frontend");
const HTML = `<!doctype html><html><body style="margin:0"><climate-assistant-panel></climate-assistant-panel>
<script type="module" src="http://ha.test/climate-assistant-panel.js"></script></body></html>`;

let browser, page, errors;

const mk = (name, state, cur, target) => ({ state, attributes: { friendly_name: name, current_temperature: cur, temperature: target, hvac_action: "idle", hvac_modes: ["off", "heat", "auto"], min_temp: 5, max_temp: 30 } });

async function start(extra = {}) {
  page = await browser.newPage({ viewport: { width: 1150, height: 900 } });
  errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("http://ha.test/**", (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === "/") return r.fulfill({ status: 200, contentType: "text/html", body: HTML });
    r.fulfill({ status: 200, body: readFileSync(join(ROOT, u.pathname)), contentType: u.pathname.endsWith(".js") ? "text/javascript" : "font/woff2" });
  });
  await page.goto("http://ha.test/");
  await page.evaluate(async (extraConfig) => {
    await customElements.whenDefined("climate-assistant-panel");
    const states = {
      "climate.wz": { entity_id: "climate.wz", ...{ state: "heat", attributes: { friendly_name: "WZ TRV", current_temperature: 20.4, temperature: 21, hvac_action: "heating", hvac_modes: ["off", "heat", "auto"], min_temp: 5, max_temp: 30 } } },
      "climate.bad": { entity_id: "climate.bad", state: "heat", attributes: { friendly_name: "Bad TRV", current_temperature: 22, temperature: 22, hvac_action: "idle", hvac_modes: ["off", "heat", "auto"], min_temp: 5, max_temp: 30 } },
      "input_boolean.sommermodus": { state: "off", attributes: { friendly_name: "Sommermodus" } },
      "sensor.keller_temp": { state: "8.5", attributes: { friendly_name: "Waschkeller Temperatur", device_class: "temperature", unit_of_measurement: "°C" } },
    };
    for (let i = 0; i < 40; i++) states[`input_boolean.t${i}`] = { state: "off", attributes: { friendly_name: `Schalter ${i % 2 ? "Drucker" : "Pool"} ${i}` } };
    for (const [k, v] of Object.entries(states)) v.entity_id = k;
    window.__calls = [];
    let config = { plan: { target: 21, setback: 17 }, entities: ["climate.wz", "climate.bad"], profiles: { comfort: 21, eco: 18, away: 16 }, devices: {}, schedules: [], covers: {}, cover_settings: {}, ...extraConfig };
    const el = document.querySelector("climate-assistant-panel");
    window.__el = el;
    const areas = { wz: { area_id: "wz", name: "Wohnzimmer" }, bad: { area_id: "bad", name: "Bad" }, garage: { area_id: "garage", name: "Garage" } };
    el.hass = {
      floors: {}, areas, devices: {}, entities: { "climate.wz": { area_id: "wz" }, "climate.bad": { area_id: "bad" } }, states, language: "en", user: { is_admin: true }, config: { unit_system: { temperature: "°C" } },
      callWS: async (m) => {
        window.__calls.push(m);
        if (m.type === "climate_assistant/get_heating") return { configured: false };
        if (m.type === "climate_assistant/get_history") return { history: [], devices: {} };
        if (m.type === "climate_assistant/set_config") { config = { ...config, ...m }; return config; }
        return config;
      },
      connection: { subscribeMessage: async (cb, req) => { if (req.type === "climate_assistant/subscribe_log") cb({ history: true, entries: [] }); else cb({ devices: [], summer: false, vacation: false }); return () => {}; } },
      callService: (d, s, data) => window.__calls.push({ d, s, data }),
    };
  }, extra);
  await page.waitForTimeout(500);
}

const root = (fn, ...args) => page.evaluate(([src, a]) => new Function("r", "args", `return (${src})(r, ...args)`)(window.__el.shadowRoot, a), [fn.toString(), args]);

before(async () => { browser = await chromium.launch(); });
after(async () => { await browser.close(); });

test("the panel starts without a script error and shows both thermostats", async () => {
  await start();
  assert.equal(await root((r) => r.querySelectorAll(".card").length), 2);
  assert.deepEqual(errors, []);
  await page.close();
});

test("an observed room appears on the main page with a cold warning", async () => {
  await start({ observed_sensors: ["sensor.keller_temp"] });
  const html = await root((r) => (r.querySelector(".obsrow") || {}).innerHTML || "");
  assert.match(html, /Waschkeller Temperatur/);
  assert.match(html, /obs cold/);
  assert.deepEqual(errors, []);
  await page.close();
});

test("the heat load tab lists the areas, a garage is off until it is switched on, the result follows the inputs and is saved", async () => {
  await start();
  await page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "load"; e._renderSettings(); });
  await page.waitForTimeout(300);
  const cards = await root((r) => [...r.querySelectorAll(".sbody .scard")].slice(1).map((c) => `${c.querySelector("h3").textContent.trim()}:${c.querySelector('input[data-bind$="/include"]').checked ? "on" : "off"}`));
  assert.deepEqual(cards, ["Bad:on", "Garage (no thermostat):off", "Wohnzimmer:on"]);

  const type = async (selector, value) => page.evaluate(([s, v]) => { const el = window.__el.shadowRoot.querySelector(s); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, [selector, value]);
  await type('input[data-bind$="/room_area"]', "20"); // the first room is Bad
  await type('input[data-bind$="/load_wall_len"]', "4");
  await page.evaluate(() => { const el = window.__el.shadowRoot.querySelector('select[data-bind$="/load_wall"]'); el.value = "brick36"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(200);
  assert.match(await root((r) => r.querySelector(".radres").textContent.replace(/\s+/g, " ")), /780 W \(39 W\/m²\)/); // wall 510 + ventilation 270

  await page.evaluate(() => { const cb = [...window.__el.shadowRoot.querySelectorAll('input[data-bind$="/include"]')].find((x) => !x.checked); cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(200);
  const saved = await page.evaluate(async () => { window.__calls.length = 0; await window.__el._saveSettingsNow(); return window.__calls.find((c) => c.type === "climate_assistant/set_config").room_loads; });
  assert.deepEqual(saved, { bad: { load_wall_len: 4, load_wall: "brick36" }, garage: { include: true } });
  assert.deepEqual(errors, []);
  await page.close();
});

test("the room size is one value: changed in the heat load tab it shows in the radiator settings", async () => {
  await start();
  await page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "load"; e._renderSettings(); });
  await page.evaluate(() => { const el = window.__el.shadowRoot.querySelector('input[data-bind$="/room_area"]'); el.value = "18"; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); });
  const draft = await page.evaluate(() => window.__el._draft.devices["climate.bad"]);
  assert.equal(draft.room_area, 18);
  await page.close();
});

test("a long entity list becomes a search field with a short result list; typing filters, Enter chooses, an id can be pasted", async () => {
  await start();
  await page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "general"; e._renderSettings(); });
  await page.waitForTimeout(300);
  assert.ok((await root((r) => r.querySelectorAll("input.pk").length)) >= 2, "summer and vacation mode become search fields");
  const box = await root((r) => { const b = r.querySelectorAll("input.pk")[1].getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; });
  await page.mouse.click(box.x, box.y);
  await page.keyboard.type("drucker 3", { delay: 20 });
  const list = await root((r) => { const l = [...r.querySelectorAll(".pklist")].find((x) => !x.hidden); const b = l.getBoundingClientRect(); return { h: b.height, n: l.querySelectorAll(".pki").length, texts: [...l.querySelectorAll(".pki")].map((x) => x.textContent) }; });
  assert.ok(list.h <= 250, `the list is ${list.h}px high`);
  assert.ok(list.n > 0 && list.texts.every((t) => /drucker/i.test(t) && /3/.test(t)));
  await page.keyboard.press("Enter");
  assert.match(await page.evaluate(() => window.__el._draft.vacation_entity || ""), /^input_boolean\.t\d*3\d*$/);

  await page.mouse.click(box.x, box.y);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("input_boolean.t12");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => window.__el._draft.vacation_entity), "input_boolean.t12");
  await page.mouse.click(box.x, box.y);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => window.__el._draft.vacation_entity || ""), "");
  assert.deepEqual(errors, []);
  await page.close();
});
