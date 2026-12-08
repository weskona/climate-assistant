import test from "node:test";
import assert from "node:assert/strict";
import { makePanel, PanelClass } from "./load-panel.mjs";

const near = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);

// ---- the price sensor picker
const S = (state, attributes = {}) => ({ state, attributes });
function priceStates() {
  return {
    "sensor.heizung_power": S("1200", { unit_of_measurement: "W" }),
    "sensor.pv_energy": S("5", { unit_of_measurement: "kWh" }),
    "sensor.temp_bad": S("20", { unit_of_measurement: "°C" }),
    "sensor.gas_arbeitspreis": S("0,096402", { unit_of_measurement: "EUR/kWh" }),
    "sensor.gas_ct": S("9", { unit_of_measurement: "ct/kWh" }),
    "sensor.strompreis_dyn": S("unavailable"),
    "sensor.monetary": S("0.2", { device_class: "monetary" }),
    "sensor.text": S("hello"),
    "input_number.preis": S("0.12"),
    "light.kitchen": S("on"),
  };
}

test("the price picker offers prices only, never power, energy or temperature sensors", () => {
  const p = makePanel({ _hass: { states: priceStates() } });
  p._name = (x) => x;
  const list = p._priceEntities("");
  assert.deepEqual(list, ["input_number.preis", "sensor.gas_arbeitspreis", "sensor.gas_ct", "sensor.monetary", "sensor.strompreis_dyn"]);
});

test("the price picker shows everything when asked, and always the chosen entity", () => {
  const p = makePanel({ _hass: { states: priceStates() } });
  p._name = (x) => x;
  assert.ok(p._priceEntities("sensor.temp_bad").includes("sensor.temp_bad"));
  p._priceAll = true;
  assert.equal(p._priceEntities("").length, 9); // all sensors, input_numbers and numbers, no light
});

// ---- observed rooms in the main view
function observed(states, unit = "°C") {
  const p = makePanel({ _config: { observed_sensors: Object.keys(states) }, _hass: { states, config: { unit_system: { temperature: unit } } } });
  p._name = (x) => states[x].attributes.friendly_name || x;
  return p._observedSection();
}

test("an observed room shows its temperature and warns below 10 degrees", () => {
  const html = observed({ "sensor.keller": S("8.5", { friendly_name: "Waschkeller" }), "sensor.garage": S("14.2", { friendly_name: "Garage" }) });
  assert.match(html, /Waschkeller/);
  assert.match(html, /obs cold/);
  assert.equal((html.match(/obs cold/g) || []).length, 1, "only the cold one");
  assert.match(html, /14\.2°C/);
});

test("an observed room without a usable value shows a dash, and Fahrenheit is converted for the warning", () => {
  assert.match(observed({ "sensor.k": S("unavailable", { friendly_name: "Keller" }) }), /<span>–<\/span>/);
  assert.doesNotMatch(observed({ "sensor.k": S("50", { friendly_name: "Keller" }) }, "°F"), /obs cold/); // 50 F = 10 C
  assert.match(observed({ "sensor.k": S("40", { friendly_name: "Keller" }) }, "°F"), /obs cold/); // 4.4 C
});

test("no observed sensors give no block", () => {
  assert.equal(makePanel({ _config: { observed_sensors: [] } })._observedSection(), "");
});

// ---- radiator output
test("a radiator gives less output at a lower flow temperature and more when it is longer", () => {
  const p = makePanel();
  const rad = { radiator_type: "22", radiator_height: 600, radiator_length: 1000 };
  const hot = p._radPower(rad, 75), mild = p._radPower(rad, 55);
  assert.ok(hot.now > mild.now && mild.now > 0);
  assert.ok(p._radPower({ ...rad, radiator_length: 2000 }, 55).now > mild.now * 1.9);
  near(p._radPower({ ...rad, radiator_watt: 1500 }, 70).norm, 1500, 0.1); // the data sheet value replaces the estimate
  assert.equal(p._radPower({}, 55), null);
});

// ---- colours and texts
test("the temperature colour is blue when cold, green when comfortable, red when hot", () => {
  const p = makePanel();
  const anchors = [16, 19.5, 23, 26];
  assert.equal(p._tempColor(10, anchors), "rgb(56,189,248)");
  assert.equal(p._tempColor(21, anchors), "rgb(52,211,153)");
  assert.equal(p._tempColor(30, anchors), "rgb(239,68,68)");
});

test("a missing translation falls back to English and then to the key", () => {
  const p = makePanel({ _lang: "de" });
  assert.equal(p.t("loadTab"), "Heizlast");
  assert.equal(makePanel({ _lang: "xx" }).t("loadTab"), "Heat load");
  assert.equal(p.t("no-such-key"), "no-such-key");
});

test("the panel registers itself as the custom element's class", () => {
  assert.equal(typeof PanelClass, "function");
  assert.ok(PanelClass.prototype._enhancePickers);
});
