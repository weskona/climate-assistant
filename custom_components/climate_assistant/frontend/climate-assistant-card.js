// Dashboard card: shows the whole Climate Assistant panel inside a dashboard (type: custom:climate-assistant-card).
// It loads the panel module on demand (the same file and version as the sidebar panel) and hands over hass.
const panelUrl = new URL(`climate-assistant-panel.js${new URL(import.meta.url).search}`, import.meta.url).href;

class ClimateAssistantCard extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._panel = null;
    this._config = {};
    this._attach = this.attachShadow({ mode: "open" });
  }

  setConfig(config) {
    this._config = config || {};
    this._build();
  }

  static getStubConfig() { return {}; }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: 12, rows: 12, min_columns: 6 }; }

  set hass(hass) {
    this._hass = hass;
    if (this._panel) this._panel.hass = hass;
  }

  async _build() {
    if (this._panel || this._loading) return;
    this._loading = true;
    try {
      await import(panelUrl);
      await customElements.whenDefined("climate-assistant-panel");
      const el = document.createElement("climate-assistant-panel");
      el.setAttribute("embedded", "");
      const h = Number(this._config.height);
      if (h > 200) el.style.setProperty("--ca-card-height", `${Math.round(h)}px`);
      this._attach.innerHTML = `<style>:host { display:block; border-radius:var(--ha-card-border-radius, 12px); overflow:hidden; } climate-assistant-panel { display:block; }</style>`;
      this._attach.appendChild(el);
      this._panel = el;
      el.narrow = false;
      if (this._hass) el.hass = this._hass;
    } catch (err) {
      this._attach.innerHTML = `<div style="padding:16px;color:var(--error-color,#db4437)">Climate Assistant: ${String(err && err.message || err)}</div>`;
    } finally {
      this._loading = false;
    }
  }
}

if (!customElements.get("climate-assistant-card")) customElements.define("climate-assistant-card", ClimateAssistantCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "climate-assistant-card")) {
  window.customCards.push({ type: "climate-assistant-card", name: "Climate Assistant", description: "The Climate Assistant panel inside a dashboard", preview: false });
}
