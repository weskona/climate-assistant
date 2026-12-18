// Shared setup of the browser tests: the panel in Chromium with a mocked Home Assistant.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
export let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(join(process.env.NODE_PATH || "", "playwright"))); }

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../custom_components/climate_assistant/frontend");
const HTML = `<!doctype html><html><body style="margin:0"><climate-assistant-panel></climate-assistant-panel>
<script type="module" src="http://ha.test/climate-assistant-panel.js?v=test"></script></body></html>`;

export const COVERAGE = { files: {} }; // executed bytes per panel file
export const S = { browser: null, page: null, errors: [] };
let page, errors;

export const mk = (name, state, cur, target) => ({ state, attributes: { friendly_name: name, current_temperature: cur, temperature: target, hvac_action: "idle", hvac_modes: ["off", "heat", "auto"], min_temp: 5, max_temp: 30 } });

export async function start(extra = {}, opts = {}) {
  page = await S.browser.newPage({ viewport: { width: 1150, height: 900 } });
  errors = S.errors = [];
  S.page = page;
  await page.coverage.startJSCoverage();
  const close = page.close.bind(page);
  page.close = async () => { // keep what the page executed: the panel's share of executed code is reported at the end
    const cov = await page.coverage.stopJSCoverage();
    for (const mine of cov.filter((c) => c.url.includes("/climate-assistant-panel.js") || c.url.includes("/panel/"))) {
      const name = new URL(mine.url).pathname;
      const bytes = (COVERAGE.files[name] ||= new Uint8Array(mine.source.length));
      const hit = new Uint8Array(mine.source.length);
      for (const f of mine.functions) for (const r of f.ranges) hit.fill(r.count > 0 ? 1 : 0, r.startOffset, r.endOffset); // nested ranges: the inner one wins
      for (let i = 0; i < hit.length; i++) bytes[i] |= hit[i];
    }
    return close();
  };
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route("http://ha.test/**", (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === "/") return r.fulfill({ status: 200, contentType: "text/html", body: HTML });
    r.fulfill({ status: 200, body: readFileSync(join(ROOT, u.pathname)), contentType: u.pathname.endsWith(".js") ? "text/javascript" : "font/woff2" });
  });
  await page.goto("http://ha.test/");
  await page.evaluate(async ([extraConfig, o]) => {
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
      floors: {}, areas, devices: {}, entities: { "climate.wz": { area_id: "wz" }, "climate.bad": { area_id: "bad" } }, states, language: o.language || "en", user: { is_admin: true }, config: { unit_system: { temperature: "°C" } },
      callWS: async (m) => {
        window.__calls.push(m);
        if (m.type === "climate_assistant/get_heating") return (o.heating || { configured: false });
        if (m.type === "climate_assistant/get_history") return { history: [], devices: {} };
        if (m.type === "climate_assistant/set_config") { config = { ...config, ...m }; return config; }
        return config;
      },
      connection: { subscribeMessage: async (cb, req) => { if (req.type === "climate_assistant/subscribe_log") cb({ history: true, entries: [] }); else cb({ devices: [], summer: false, vacation: false }); return () => {}; } },
      callService: (d, s, data) => window.__calls.push({ d, s, data }),
    };
  }, [extra, { language: opts.language, heating: opts.heating }]);
  await page.waitForTimeout(500);
}

export const root = (fn, ...args) => S.page.evaluate(([src, a]) => new Function("r", "args", `return (${src})(r, ...args)`)(window.__el.shadowRoot, a), [fn.toString(), args]);


export const launch = async () => { S.browser = await chromium.launch(); return S.browser; };

/** Share of the panel's code that the run executed (0..1). */
export const panelCoverage = () => {
  const all = Object.values(COVERAGE.files);
  const total = all.reduce((n, b) => n + b.length, 0);
  return total ? all.reduce((n, b) => n + b.reduce((x, y) => x + y, 0), 0) / total : 0;
};
