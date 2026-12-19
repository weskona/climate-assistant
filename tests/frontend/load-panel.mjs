// Loads the panel file in Node without a browser: only the class is needed, so the few browser globals it touches at load time are stubbed.
import { cpSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

let PanelClass = null;
globalThis.HTMLElement = class {};
globalThis.customElements = { define: (_name, cls) => { PanelClass = cls; }, get: () => undefined, whenDefined: async () => {} };
globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
globalThis.window = globalThis.window || globalThis;
globalThis.document = { addEventListener: () => {}, removeEventListener: () => {}, getElementById: () => ({}), createElement: () => ({}), head: { appendChild: () => {} } };

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "../../custom_components/climate_assistant/frontend");
const copy = mkdtempSync(join(tmpdir(), "ca-panel-")); // a copy with a package.json: the browser loads the files as modules, Node needs to be told
cpSync(source, copy, { recursive: true });
writeFileSync(join(copy, "package.json"), '{"type":"module"}');
await import(pathToFileURL(join(copy, "climate-assistant-panel.js")).href);

if (!PanelClass) throw new Error("the panel did not register its element");
await PanelClass.ready; // the parts (views, texts, styles) are added after the element is defined
export { PanelClass };

/** A panel object without a constructor run (that one needs a shadow DOM): the methods under test only read what the test sets. */
export function makePanel(fields = {}) {
  const panel = Object.create(PanelClass.prototype);
  panel._lang = "en";
  panel._hass = { language: "en", states: {}, areas: {}, entities: {}, devices: {}, config: { unit_system: { temperature: "°C" } }, ...(fields._hass || {}) };
  Object.assign(panel, fields);
  panel._hass = { language: "en", states: {}, areas: {}, entities: {}, devices: {}, config: { unit_system: { temperature: "°C" } }, ...(fields._hass || {}) };
  return panel;
}
