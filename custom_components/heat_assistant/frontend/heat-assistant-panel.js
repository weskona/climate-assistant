/* Heat Assistant panel – vanilla web component, no build step. */
// English is the default and fallback; German is used when Home Assistant is set to German.
const I18N = {
  de: {
    settings: "Einstellungen", save: "Speichern", cancel: "Abbrechen", devices: "Geräte", profiles: "Profil-Temperaturen", saveError: "Speichern fehlgeschlagen", filter: "Filtern…", selAll: "Alle", selNone: "Keine",
    title: "Heat Assistant", all: "Alle Geräte", comfort: "Komfort", eco: "Eco", away: "Abwesend",
    off: "Aus", heat: "Heizen", cool: "Kühlen", heat_cool: "Heizen/Kühlen", auto: "Auto",
    dry: "Trocknen", fan_only: "Lüfter", current: "Ist", target: "Soll",
    heating: "heizt", cooling: "kühlt", idle: "inaktiv", unavailable: "nicht verfügbar",
    empty: "Keine Geräte ausgewählt. Wähle sie unter Einstellungen → Geräte & Dienste → Heat Assistant → Konfigurieren.",
    preset: "Voreinstellung", avgNote: "Ø Ist", active: "heizen aktiv",
  },
  en: {
    settings: "Settings", save: "Save", cancel: "Cancel", devices: "Devices", profiles: "Profile temperatures", saveError: "Saving failed", filter: "Filter…", selAll: "All", selNone: "None",
    title: "Heat Assistant", all: "All devices", comfort: "Comfort", eco: "Eco", away: "Away",
    off: "Off", heat: "Heat", cool: "Cool", heat_cool: "Heat/Cool", auto: "Auto",
    dry: "Dry", fan_only: "Fan", current: "Current", target: "Target",
    heating: "heating", cooling: "cooling", idle: "idle", unavailable: "unavailable",
    empty: "No devices selected. Choose them under Settings → Devices & services → Heat Assistant → Configure.",
    preset: "Preset", avgNote: "Avg current", active: "heating active",
  },
};

class HeatAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._loading = false;
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>
        :host { display:block; background:var(--primary-background-color); color:var(--primary-text-color);
                min-height:100vh; font-family:var(--paper-font-body1_-_font-family, Roboto, sans-serif); }
        header { display:flex; align-items:center; gap:12px; padding:0 16px; height:56px;
                 background:var(--app-header-background-color, var(--primary-color));
                 color:var(--app-header-text-color, #fff); position:sticky; top:0; z-index:1; }
        header button.menu { background:none; border:0; color:inherit; cursor:pointer; padding:8px; }
        header h1 { font-size:20px; font-weight:400; margin:0; flex:1; }
        main { padding:16px; max-width:1200px; margin:0 auto; }
        .bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:16px; }
        .bar .label { font-weight:500; margin-right:8px; }
        .summary { margin-left:auto; color:var(--secondary-text-color); font-size:14px; }
        .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(280px,1fr)); gap:16px; }
        .card { background:var(--card-background-color,#fff); border-radius:12px; padding:16px;
                box-shadow:var(--ha-card-box-shadow, 0 2px 4px rgba(0,0,0,.15)); }
        .card.unavailable { opacity:.5; }
        .card h2 { font-size:16px; margin:0 0 4px; font-weight:500; cursor:pointer; }
        .sub { font-size:13px; color:var(--secondary-text-color); display:flex; justify-content:space-between; }
        .badge { padding:1px 8px; border-radius:10px; font-size:12px; background:var(--divider-color); }
        .badge.heating { background:var(--state-climate-heat-color, #ff8100); color:#fff; }
        .badge.cooling { background:var(--state-climate-cool-color, #2b9af9); color:#fff; }
        .setpoint { display:flex; align-items:center; justify-content:center; gap:20px; margin:16px 0; }
        .setpoint .val { font-size:36px; font-weight:300; min-width:110px; text-align:center; }
        .round { width:44px; height:44px; border-radius:50%; border:1px solid var(--divider-color);
                 background:none; color:var(--primary-text-color); font-size:24px; cursor:pointer; }
        .round:hover:not(:disabled) { background:var(--secondary-background-color); }
        .modes { display:flex; flex-wrap:wrap; gap:6px; }
        button.chip, select { border:1px solid var(--divider-color); background:none; color:var(--primary-text-color);
                font:inherit; font-size:13px; padding:6px 12px; border-radius:16px; cursor:pointer; }
        button.chip.on { background:var(--primary-color); color:var(--text-primary-color,#fff); border-color:transparent; }
        button:disabled { opacity:.4; cursor:default; }
        select { margin-top:10px; width:100%; border-radius:8px; }
        .settings { background:var(--card-background-color,#fff); border-radius:12px; padding:16px; max-width:640px; margin:0 auto; }
        .settings h2 { font-size:16px; margin:16px 0 8px; font-weight:500; }
        .settings label.row { display:flex; align-items:center; gap:8px; padding:4px 0; }
        .settings .list { max-height:340px; overflow:auto; border:1px solid var(--divider-color); border-radius:8px; padding:4px 12px; }
        .settings input[type=number], .settings input[type=text] { font:inherit; padding:6px 8px; border:1px solid var(--divider-color);
                border-radius:8px; background:none; color:var(--primary-text-color); }
        .settings .profrow { display:flex; align-items:center; gap:12px; margin:6px 0; }
        .settings .profrow span { width:100px; }
        .settings .actions { display:flex; gap:8px; justify-content:flex-end; margin-top:16px; }
        .settings .err { color:var(--error-color,#db4437); margin-top:8px; }
        .empty { text-align:center; color:var(--secondary-text-color); margin-top:48px; }
      </style>
      <header>
        <button class="menu" title="Menu">☰</button>
        <h1></h1>
        <button class="menu gear" title="" hidden>⚙</button>
      </header>
      <main><div class="bar"></div><div class="grid"></div></main>`;
    this._root.querySelector(".menu").addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    this._root.querySelector(".gear").addEventListener("click", () => this._openSettings());
    this._root.addEventListener("click", (e) => this._onClick(e));
    this._root.addEventListener("change", (e) => this._onChange(e));
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._lang = (hass.language || "en").startsWith("de") ? "de" : "en";
    if (first) this._loadConfig();
    this._render();
  }
  set narrow(v) { this._narrow = v; }
  set panel(v) {}
  set route(v) {}

  t(k) { return (I18N[this._lang] || {})[k] || I18N.en[k] || k; }

  async _loadConfig() {
    try {
      this._config = await this._hass.callWS({ type: "heat_assistant/get_config" });
    } catch (e) {
      this._config = { entities: [], profiles: {} };
    }
    this._render();
  }

  _entities() {
    if (!this._config) return [];
    return this._config.entities
      .map((id) => this._hass.states[id])
      .filter(Boolean)
      .sort((a, b) => (a.attributes.friendly_name || a.entity_id)
        .localeCompare(b.attributes.friendly_name || b.entity_id));
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (this._editing) return;
    this._root.querySelector(".gear").hidden = !(this._hass.user && this._hass.user.is_admin);
    this._root.querySelector(".gear").title = this.t("settings");
    // Don't clobber an open <select> while the user is interacting with it.
    if (this._root.activeElement && this._root.activeElement.tagName === "SELECT") return;
    const R = this._root;
    R.querySelector("h1").textContent = this.t("title");
    const list = this._entities();
    const profiles = this._config.profiles || {};

    const temps = list.map((s) => s.attributes.current_temperature).filter((v) => typeof v === "number");
    const avg = temps.length ? (temps.reduce((a, b) => a + b, 0) / temps.length).toFixed(1) : "–";
    const heating = list.filter((s) => s.attributes.hvac_action === "heating").length;
    const unit = this._hass.config.unit_system.temperature;

    R.querySelector(".bar").innerHTML = list.length ? `
      <span class="label">${this.t("all")}:</span>
      ${["comfort", "eco", "away"].map((p) =>
        `<button class="chip" data-profile="${p}">${this.t(p)} · ${profiles[p] ?? "?"}${unit}</button>`).join("")}
      <button class="chip" data-allmode="off">${this.t("off")}</button>
      <button class="chip" data-allmode="heat">${this.t("heat")}</button>
      <span class="summary">${this.t("avgNote")}: ${avg}${unit} · ${heating} ${this.t("active")}</span>` : "";

    const grid = R.querySelector(".grid");
    if (!list.length) {
      grid.innerHTML = `<div class="empty">${this.t("empty")}</div>`;
      return;
    }
    grid.innerHTML = list.map((s) => this._card(s, unit)).join("");
  }

  _card(s, unit) {
    const a = s.attributes;
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const step = a.target_temp_step || (unit === "°F" ? 1 : 0.5);
    const target = a.temperature;
    const modes = a.hvac_modes || [];
    const action = a.hvac_action;
    const presets = a.preset_modes || [];
    const id = s.entity_id;
    const name = a.friendly_name || id;
    const fmt = (v) => (typeof v === "number" ? `${v.toFixed(1)}${unit}` : "–");
    return `
      <div class="card ${unavailable ? "unavailable" : ""}" data-id="${id}" data-step="${step}">
        <h2 data-more="${id}">${name}</h2>
        <div class="sub">
          <span>${this.t("current")}: ${fmt(a.current_temperature)}</span>
          ${unavailable ? `<span class="badge">${this.t("unavailable")}</span>`
            : action && action !== "off" ? `<span class="badge ${action}">${this.t(action)}</span>` : ""}
        </div>
        <div class="setpoint">
          <button class="round" data-step-dir="-1" ${unavailable || target == null ? "disabled" : ""}>−</button>
          <div class="val">${fmt(target)}</div>
          <button class="round" data-step-dir="1" ${unavailable || target == null ? "disabled" : ""}>+</button>
        </div>
        <div class="modes">
          ${modes.map((m) => `<button class="chip ${s.state === m ? "on" : ""}" data-mode="${m}"
            ${unavailable ? "disabled" : ""}>${this.t(m)}</button>`).join("")}
        </div>
        ${presets.length ? `<select data-preset ${unavailable ? "disabled" : ""}>
          ${presets.map((p) => `<option value="${p}" ${a.preset_mode === p ? "selected" : ""}>${this.t("preset")}: ${p}</option>`).join("")}
        </select>` : ""}
      </div>`;
  }

  _openSettings() {
    this._editing = true;
    const R = this._root;
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("climate."))
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    // keep configured entities that currently have no state, too
    for (const id of this._config.entities) if (!all.includes(id)) all.push(id);
    const sel = new Set(this._config.entities);
    const p = this._config.profiles || {};
    R.querySelector(".bar").innerHTML = "";
    R.querySelector(".grid").innerHTML = `
      <div class="settings" style="grid-column:1/-1;width:100%">
        <h2>${this.t("devices")}</h2>
        <div style="display:flex;gap:8px;margin-bottom:8px">
          <input type="text" class="flt" placeholder="${this.t("filter")}" style="flex:1">
          <button class="chip" data-selall="1">${this.t("selAll")}</button>
          <button class="chip" data-selall="0">${this.t("selNone")}</button>
        </div>
        <div class="list">${all.map((id) => `<label class="row" data-name="${(this._name(id) + " " + id).toLowerCase()}">
          <input type="checkbox" value="${id}" ${sel.has(id) ? "checked" : ""}>
          <span>${this._name(id)} <small style="color:var(--secondary-text-color)">${id}</small></span></label>`).join("")}</div>
        <h2>${this.t("profiles")}</h2>
        ${["comfort", "eco", "away"].map((k) => `<div class="profrow"><span>${this.t(k)}</span>
          <input type="number" min="5" max="35" step="0.5" data-prof="${k}" value="${p[k] ?? ""}"> ${this._hass.config.unit_system.temperature}</div>`).join("")}
        <div class="err" hidden>${this.t("saveError")}</div>
        <div class="actions"><button class="chip" data-act="cancel">${this.t("cancel")}</button>
          <button class="chip on" data-act="save">${this.t("save")}</button></div>
      </div>`;
    R.querySelector(".flt").addEventListener("input", (ev) => {
      const q = ev.target.value.toLowerCase();
      R.querySelectorAll(".list label").forEach((l) => (l.hidden = !l.dataset.name.includes(q)));
    });
  }

  _name(id) {
    const s = this._hass.states[id];
    return (s && s.attributes.friendly_name) || id;
  }

  async _saveSettings() {
    const R = this._root;
    const entities = [...R.querySelectorAll(".list input:checked")].map((i) => i.value);
    const profiles = {};
    R.querySelectorAll("input[data-prof]").forEach((i) => { if (i.value !== "") profiles[i.dataset.prof] = parseFloat(i.value); });
    try {
      this._config = await this._hass.callWS({ type: "heat_assistant/set_config", entities, profiles });
      this._editing = false;
      this._render();
    } catch (e) {
      const err = R.querySelector(".err");
      err.hidden = false;
      err.textContent = `${this.t("saveError")}: ${e.message || ""}`;
    }
  }

  _onClick(e) {
    const el = e.target.closest("button, h2");
    if (!el) return;
    if (el.dataset.selall !== undefined) {
      this._root.querySelectorAll(".list label:not([hidden]) input").forEach((i) => (i.checked = el.dataset.selall === "1"));
      return;
    }
    if (el.dataset.act === "save") return this._saveSettings();
    if (el.dataset.act === "cancel") { this._editing = false; return this._render(); }
    const card = el.closest(".card");
    const id = card && card.dataset.id;
    if (el.dataset.profile) {
      this._hass.callService("heat_assistant", "apply_profile", { profile: el.dataset.profile });
    } else if (el.dataset.allmode) {
      this._hass.callService("heat_assistant", "set_hvac_mode", { hvac_mode: el.dataset.allmode });
    } else if (el.dataset.mode && id) {
      this._hass.callService("climate", "set_hvac_mode", { entity_id: id, hvac_mode: el.dataset.mode });
    } else if (el.dataset.stepDir && id) {
      const s = this._hass.states[id];
      const step = parseFloat(card.dataset.step);
      const a = s.attributes;
      const base = card.dataset.pending ? parseFloat(card.dataset.pending) : (a.temperature || 0);
      let v = base + step * parseInt(el.dataset.stepDir, 10);
      if (a.min_temp != null) v = Math.max(a.min_temp, v);
      if (a.max_temp != null) v = Math.min(a.max_temp, v);
      v = Math.round(v / step) * step;
      // Debounce so rapid clicks result in one service call.
      this._debounce = this._debounce || {};
      clearTimeout(this._debounce[id]);
      card.querySelector(".val").textContent = `${v.toFixed(1)}${this._hass.config.unit_system.temperature}`;
      card.dataset.pending = v;
      this._debounce[id] = setTimeout(() => {
        delete card.dataset.pending;
        this._hass.callService("climate", "set_temperature", { entity_id: id, temperature: v });
      }, 600);
    } else if (el.dataset.more) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.more } }));
    }
  }

  _onChange(e) {
    const sel = e.target.closest("select[data-preset]");
    if (!sel) return;
    const id = sel.closest(".card").dataset.id;
    this._hass.callService("climate", "set_preset_mode", { entity_id: id, preset_mode: sel.value });
  }
}

customElements.define("heat-assistant-panel", HeatAssistantPanel);
