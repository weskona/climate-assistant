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

// @font-face rules are ignored inside a shadow root, so they are added once to the page head.
(function loadFonts() {
  if (document.getElementById("heat-assistant-fonts")) return;
  const url = (f) => new URL(`fonts/${f}`, import.meta.url).href;
  const st = document.createElement("style");
  st.id = "heat-assistant-fonts";
  st.textContent = `
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-ext-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
  document.head.appendChild(st);
})();

class HeatAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._loading = false;
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>
        :host { --bg:#0b0d12; --panel:#14171e; --text:#f3f5f9; --muted:#8b91a1; --dim:#5d6373;
                --line:rgba(255,255,255,.065); --tile:rgba(255,255,255,.032); --tileb:rgba(255,255,255,.07);
                --heat:#fb923c; --cool:#38bdf8; --green:#34d399; --red:#f87171;
                display:block; min-height:100vh; background:var(--bg); color:var(--text);
                font-family:'Outfit','Plus Jakarta Sans','Segoe UI',system-ui,sans-serif; }
        * { box-sizing:border-box; }
        header { display:flex; align-items:center; gap:12px; padding:14px 22px; position:sticky; top:0; z-index:2;
                 background:rgba(11,13,18,.85); backdrop-filter:blur(10px); border-bottom:1px solid var(--line); }
        header h1 { font-size:15px; font-weight:600; letter-spacing:.14em; text-transform:uppercase;
                    color:var(--muted); margin:0; flex:1; }
        header button { background:var(--tile); border:1px solid var(--tileb); color:var(--text); cursor:pointer;
                        border-radius:12px; width:38px; height:38px; font-size:18px; }
        header button[hidden] { display:none; }
        header button:hover { border-color:rgba(255,255,255,.18); }
        main { padding:22px; max-width:1400px; margin:0 auto; }
        .bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:22px; }
        .bar .label { font-size:13px; font-weight:600; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); margin-right:6px; }
        .summary { margin-left:auto; color:var(--muted); font-size:14px; }
        .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(300px,1fr)); gap:20px; align-items:start; }
        .card { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line);
                border-radius:30px; padding:20px 22px; position:relative; overflow:hidden; }
        .card.heating { border-color:rgba(251,146,60,.35); box-shadow:0 0 40px -20px var(--heat) inset; }
        .card.cooling { border-color:rgba(56,189,248,.35); box-shadow:0 0 40px -20px var(--cool) inset; }
        .card.unavailable { opacity:.45; }
        .card h2 { font-size:15px; font-weight:600; letter-spacing:.14em; text-transform:uppercase;
                   color:var(--muted); margin:0 0 14px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .top { display:flex; align-items:flex-end; justify-content:space-between; gap:8px; }
        .cur { font-size:56px; font-weight:600; line-height:1; letter-spacing:-.02em; }
        .cur small { font-size:20px; font-weight:400; color:var(--muted); margin-left:2px; }
        .curl { font-size:12px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); margin-bottom:6px; }
        .badge { padding:4px 12px; border-radius:12px; font-size:13px; font-weight:600; background:var(--tile); border:1px solid var(--tileb); color:var(--muted); }
        .badge.heating { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.35); }
        .badge.cooling { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .setpoint { display:flex; align-items:center; gap:10px; margin:18px 0 14px; padding:10px; border-radius:18px;
                    background:var(--tile); border:1px solid var(--tileb); }
        .setpoint .mid { flex:1; text-align:center; }
        .setpoint .lbl { font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); }
        .setpoint .val { font-size:28px; font-weight:600; }
        .round { width:44px; height:44px; border-radius:14px; border:1px solid var(--tileb); background:var(--tile);
                 color:var(--text); font:inherit; font-size:24px; cursor:pointer; transition:border-color .2s; }
        .round:hover:not(:disabled) { border-color:var(--heat); }
        .modes { display:flex; flex-wrap:wrap; gap:6px; }
        button.chip { display:inline-flex; align-items:center; gap:6px; font:inherit; font-size:13.5px; font-weight:600;
                padding:7px 12px; border-radius:12px; background:var(--tile); border:1px solid var(--tileb);
                color:inherit; cursor:pointer; white-space:nowrap; transition:border-color .2s; }
        button.chip:hover:not(:disabled) { border-color:rgba(255,255,255,.2); }
        button.chip.on { color:var(--heat); background:rgba(251,146,60,.12); border-color:rgba(251,146,60,.45); }
        button.chip.cool.on { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.45); }
        button.chip.save { color:var(--green); background:rgba(52,211,153,.12); border-color:rgba(52,211,153,.4); }
        button:disabled { opacity:.4; cursor:default; }
        select, input[type=number], input[type=text] { font:inherit; font-size:14px; color:var(--text); background:var(--tile);
                border:1px solid var(--tileb); border-radius:12px; padding:8px 12px; }
        select { margin-top:10px; width:100%; }
        select option { background:#14171e; }
        .settings { background:linear-gradient(180deg,#161920,#12151b); border:1px solid var(--line); border-radius:30px;
                    padding:22px; max-width:680px; margin:0 auto; }
        .settings h2 { font-size:15px; font-weight:600; letter-spacing:.14em; text-transform:uppercase; color:var(--muted); margin:18px 0 10px; }
        .settings h2:first-child { margin-top:0; }
        .settings .list { max-height:340px; overflow:auto; border:1px solid var(--tileb); border-radius:16px; padding:6px 14px; background:var(--tile); }
        .settings label.row { display:flex; align-items:center; gap:10px; padding:6px 0; }
        .settings input[type=checkbox] { accent-color:var(--heat); width:18px; height:18px; }
        .settings .profrow { display:flex; align-items:center; gap:12px; margin:8px 0; }
        .settings .profrow span { width:110px; color:var(--muted); }
        .settings .actions { display:flex; gap:8px; justify-content:flex-end; margin-top:20px; }
        .settings .err { color:var(--red); margin-top:10px; }
        .empty { text-align:center; color:var(--muted); margin-top:48px; grid-column:1/-1; }
        @media (max-width:600px) { main { padding:14px; } .card { border-radius:24px; padding:16px; } .cur { font-size:46px; } }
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
    const num = (v) => (typeof v === "number" ? v.toFixed(1) : "–");
    const fmt = (v) => (typeof v === "number" ? `${v.toFixed(1)}${unit}` : "–");
    const cardCls = unavailable ? "unavailable" : action === "heating" ? "heating" : action === "cooling" ? "cooling" : "";
    return `
      <div class="card ${cardCls}" data-id="${id}" data-step="${step}">
        <h2 data-more="${id}" title="${name}">${name}</h2>
        <div class="top">
          <div>
            <div class="curl">${this.t("current")}</div>
            <div class="cur">${num(a.current_temperature)}<small>${unit}</small></div>
          </div>
          ${unavailable ? `<span class="badge">${this.t("unavailable")}</span>`
            : action && action !== "off" ? `<span class="badge ${action}">${this.t(action)}</span>` : ""}
        </div>
        <div class="setpoint">
          <button class="round" data-step-dir="-1" ${unavailable || target == null ? "disabled" : ""}>−</button>
          <div class="mid"><div class="lbl">${this.t("target")}</div><div class="val">${fmt(target)}</div></div>
          <button class="round" data-step-dir="1" ${unavailable || target == null ? "disabled" : ""}>+</button>
        </div>
        <div class="modes">
          ${modes.map((m) => `<button class="chip ${m === "cool" ? "cool" : ""} ${s.state === m ? "on" : ""}" data-mode="${m}"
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
          <button class="chip save" data-act="save">${this.t("save")}</button></div>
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
