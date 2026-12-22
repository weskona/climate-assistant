// Browser tests: the real panel in Chromium with a mocked Home Assistant (states, registries, websocket).
// Run: npm i --no-save playwright && npx playwright install chromium && node --test tests/frontend/e2e/
import test, { before, after } from "node:test";
import assert from "node:assert/strict";

import { S, start as begin, root, launch } from "./harness.mjs";

let browser, page, errors;
const start = async (extra, opts) => { await begin(extra, opts); page = S.page; errors = S.errors; };

before(async () => { browser = await launch(); });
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
  await page.evaluate(() => window.__el._openSettings());
  const room = (key) => page.evaluate((k) => { const e = window.__el; e._tab = "rooms"; e._room = k; e._roomTab = "load"; e._renderSettings(); }, key);
  const cards = [];
  for (const k of ["bad", "garage", "wz"]) { // every room has its heat load tab, a garage without thermostat is off until it is switched on
    await room(k);
    cards.push(await root((r) => { const c = r.querySelector(".rbody .scard"); return `${c.querySelector("h3").textContent.trim()}:${c.querySelector('input[data-bind$="/include"]').checked ? "on" : "off"}`; }));
  }
  assert.deepEqual(cards, ["Bad:on", "Garage (no thermostat):off", "Wohnzimmer:on"]);
  await room("bad");

  const type = async (selector, value) => page.evaluate(([s, v]) => { const el = window.__el.shadowRoot.querySelector(s); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); }, [selector, value]);
  await type('input[data-bind$="/room_area"]', "20"); // the first room is Bad
  await type('input[data-bind$="/load_wall_len"]', "4");
  await page.evaluate(() => { const el = window.__el.shadowRoot.querySelector('select[data-bind$="/load_wall"]'); el.value = "brick36"; el.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(200);
  assert.match(await root((r) => r.querySelector(".radres").textContent.replace(/\s+/g, " ")), /780 W \(39 W\/m²\)/); // wall 510 + ventilation 270

  await room("garage");
  await page.evaluate(() => { const cb = window.__el.shadowRoot.querySelector('input[data-bind$="/include"]'); cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); });
  await page.waitForTimeout(200);
  const saved = await page.evaluate(async () => { window.__calls.length = 0; await window.__el._saveSettingsNow(); return window.__calls.find((c) => c.type === "climate_assistant/set_config").room_loads; });
  assert.deepEqual(saved, { bad: { load_wall_len: 4, load_wall: "brick36" }, garage: { include: true } });
  assert.deepEqual(errors, []);
  await page.close();
});

test("the room size is one value: changed in the heat load tab it shows in the radiator settings", async () => {
  await start();
  await page.evaluate(() => { const e = window.__el; e._openSettings(); e._tab = "rooms"; e._room = "bad"; e._roomTab = "load"; e._renderSettings(); });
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
  const where = () => root((r) => { const b = r.querySelectorAll("input.pk")[1].getBoundingClientRect(); return { x: b.x + 20, y: b.y + b.height / 2 }; });
  let box = await where();
  await page.mouse.click(box.x, box.y);
  await page.keyboard.type("drucker 3", { delay: 20 });
  const list = await root((r) => { const l = [...r.querySelectorAll(".pklist")].find((x) => !x.hidden); const b = l.getBoundingClientRect(); return { h: b.height, n: l.querySelectorAll(".pki").length, texts: [...l.querySelectorAll(".pki")].map((x) => x.textContent) }; });
  assert.ok(list.h <= 250, `the list is ${list.h}px high`);
  assert.ok(list.n > 0 && list.texts.every((t) => /drucker/i.test(t) && /3/.test(t)));
  await page.keyboard.press("Enter");
  assert.match(await page.evaluate(() => window.__el._draft.vacation_entity || ""), /^input_boolean\.t\d*3\d*$/);

  box = await where();
  await page.mouse.click(box.x, box.y);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("input_boolean.t12");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => window.__el._draft.vacation_entity), "input_boolean.t12");
  box = await where();
  await page.mouse.click(box.x, box.y);
  await page.keyboard.press("Control+A");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => window.__el._draft.vacation_entity || ""), "");
  assert.deepEqual(errors, []);
  await page.close();
});
