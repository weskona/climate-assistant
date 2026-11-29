/* Heat Assistant panel – vanilla web component, no build step. */

// English is the default and fallback; German is used when Home Assistant is set to German.
const I18N = {
  de: {
    title: "Heat Assistant", all: "Alle Geräte", comfort: "Komfort", eco: "Eco", away: "Abwesend",
    off: "Aus", heat: "Heizen", cool: "Kühlen", heat_cool: "Heizen/Kühlen", auto: "Auto",
    dry: "Trocknen", fan_only: "Lüfter", current: "Ist", target: "Soll",
    heating: "heizt", cooling: "kühlt", idle: "inaktiv", unavailable: "nicht verfügbar",
    empty: "Keine Geräte ausgewählt. Öffne die Einstellungen (Zahnrad), um Geräte hinzuzufügen.",
    preset: "Voreinstellung", avgNote: "Ø Ist", active: "heizen aktiv",
    settings: "Einstellungen", save: "Speichern", cancel: "Abbrechen", devices: "Geräte", profiles: "Profile",
    schedules: "Heizpläne", saveError: "Speichern fehlgeschlagen", filter: "Filtern…", selAll: "Alle", selNone: "Keine",
    windowOpen: "Fenster offen – pausiert", windowPaused: "pausiert", extSensor: "Sensor",
    deviceSettings: "Geräteeinstellungen", windowContacts: "Fensterkontakte", addContact: "Kontakt hinzufügen…",
    tempSensor: "Externer Temperatursensor", none: "Keiner", openDelay: "Verzögerung Fenster auf (s)",
    closeDelay: "Verzögerung Fenster zu (s)", selectDevices: "Gesteuerte Geräte",
    devicesHint: "Fensterkontakt öffnen → Gerät wird ausgeschaltet; Fenster zu → vorheriger Zustand. Der Externe Sensor ersetzt das Thermometer des Thermostats.",
    profileTemps: "Profil-Temperaturen", newSchedule: "Neuer Heizplan", name: "Name", enabled: "Aktiv",
    addEntry: "Zeitpunkt hinzufügen", remove: "Entfernen", scheduleDevices: "Geräte", temperature: "Temperatur",
    profile: "Profil", kindOff: "Aus", scheduleHint: "Innerhalb eines Zeitfensters gilt die Zieltemperatur, außerhalb die Absenktemperatur. Manuelle Änderungen bleiben bis zum nächsten Wechsel bestehen. Ende vor Start = über Mitternacht.",
    planTemps: "Temperaturen des Heizplans", targetTemp: "Zieltemperatur (Heizplan aktiv)",
    setbackTemp: "Absenktemperatur (Heizplan inaktiv)", windowTemp: "Temperatur bei offenem Fenster",
    windowTempHint: "Leer = Gerät ausschalten", preheat: "Vorheizen (Minuten vor Beginn)",
    quickProfiles: "Schnellprofile", overrideHint: "Leer = Standardwert aus dem Tab „Profile“ verwenden.",
    vacation: "Urlaub", vacationOn: "Urlaubsmodus aktiv", planActive: "Plan aktiv", planInactive: "Plan inaktiv",
    from: "von", to: "bis", addWindow: "Zeitfenster hinzufügen",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"], noSchedules: "Noch keine Heizpläne.",
  },
  en: {
    title: "Heat Assistant", all: "All devices", comfort: "Comfort", eco: "Eco", away: "Away",
    off: "Off", heat: "Heat", cool: "Cool", heat_cool: "Heat/Cool", auto: "Auto",
    dry: "Dry", fan_only: "Fan", current: "Current", target: "Target",
    heating: "heating", cooling: "cooling", idle: "idle", unavailable: "unavailable",
    empty: "No devices selected. Open the settings (gear) to add devices.",
    preset: "Preset", avgNote: "Avg current", active: "heating active",
    settings: "Settings", save: "Save", cancel: "Cancel", devices: "Devices", profiles: "Profiles",
    schedules: "Schedules", saveError: "Saving failed", filter: "Filter…", selAll: "All", selNone: "None",
    windowOpen: "Window open – paused", windowPaused: "paused", extSensor: "Sensor",
    deviceSettings: "Device settings", windowContacts: "Window contacts", addContact: "Add contact…",
    tempSensor: "External temperature sensor", none: "None", openDelay: "Delay window open (s)",
    closeDelay: "Delay window closed (s)", selectDevices: "Controlled devices",
    devicesHint: "Window contact opens → device is switched off; window closes → previous state is restored. The external sensor replaces the thermostat's own thermometer.",
    profileTemps: "Profile temperatures", newSchedule: "New schedule", name: "Name", enabled: "Enabled",
    addEntry: "Add time slot", remove: "Remove", scheduleDevices: "Devices", temperature: "Temperature",
    profile: "Profile", kindOff: "Off", scheduleHint: "Inside a time window the target temperature applies, outside it the setback temperature. Manual changes are kept until the next change. An end before the start continues past midnight.",
    planTemps: "Heating plan temperatures", targetTemp: "Target temperature (plan active)",
    setbackTemp: "Setback temperature (plan inactive)", windowTemp: "Temperature when a window is open",
    windowTempHint: "Empty = switch the device off", preheat: "Preheat (minutes before start)",
    quickProfiles: "Quick profiles", overrideHint: "Empty = use the default from the Profiles tab.",
    vacation: "Vacation", vacationOn: "Vacation mode on", planActive: "Plan active", planInactive: "Plan inactive",
    from: "from", to: "to", addWindow: "Add time window",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], noSchedules: "No schedules yet.",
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

const CSS = `
        :host { --bg:#0b0d12; --panel:#14171e; --text:#f3f5f9; --muted:#8b91a1; --dim:#5d6373;
                --line:rgba(255,255,255,.065); --tile:rgba(255,255,255,.032); --tileb:rgba(255,255,255,.07);
                --heat:#fb923c; --cool:#38bdf8; --green:#34d399; --red:#f87171;
                display:block; min-height:100vh; color-scheme:dark; background:var(--bg); color:var(--text);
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

        .tabs { display:flex; gap:6px; margin-bottom:16px; }
        .settings .sub { color:var(--muted); font-size:13px; margin:-4px 0 10px; }
        .dev, .sch { border:1px solid var(--tileb); border-radius:18px; padding:14px; margin-bottom:12px; background:var(--tile); }
        .dev h3, .sch h3 { margin:0 0 10px; font-size:15px; font-weight:600; }
        .dev .fld { margin:10px 0; }
        .dev .lbl, .sch .lbl { display:block; font-size:11px; font-weight:600; letter-spacing:.1em; text-transform:uppercase; color:var(--dim); margin-bottom:6px; }
        .chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
        .tag { display:inline-flex; align-items:center; gap:6px; padding:4px 6px 4px 12px; border-radius:12px; font-size:13px;
               background:rgba(52,211,153,.1); border:1px solid rgba(52,211,153,.3); }
        .tag button { background:none; border:0; color:inherit; cursor:pointer; font-size:16px; padding:0 4px; }
        .settings select { margin:0; width:100%; }
        .row2 { display:flex; gap:12px; flex-wrap:wrap; }
        .row2 > div { flex:1; min-width:120px; }
        .row2 input { width:100%; }
        .entry { display:flex; flex-wrap:wrap; align-items:center; gap:8px; padding:10px 0; border-top:1px solid var(--line); }
        .entry .days { display:flex; gap:4px; }
        .entry .days button { width:34px; padding:6px 0; justify-content:center; }
        .entry input[type=time] { width:120px; color-scheme:dark; }
        .entry input[type=number] { width:90px; }
        .entry select { width:auto; min-width:130px; }
        .entry .x { margin-left:auto; }
        .badge.warn { color:var(--cool); background:rgba(56,189,248,.12); border-color:rgba(56,189,248,.35); }
        .info { font-size:12.5px; color:var(--muted); margin-top:10px; display:flex; gap:12px; flex-wrap:wrap; }
        .settings { max-width:820px; }
`;
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));

class HeatAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._managed = {};
    this._view = "main"; // "main" | "settings"
    this._tab = "devices";
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `
      <style>${CSS}</style>
      <header>
        <button class="menu" title="Menu">☰</button>
        <h1></h1>
        <button class="gear" hidden>⚙</button>
      </header>
      <main><div class="bar"></div><div class="grid"></div></main>`;
    this._root.querySelector(".menu").addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    this._root.querySelector(".gear").addEventListener("click", () => this._openSettings());
    this._root.addEventListener("click", (e) => this._onClick(e));
    this._root.addEventListener("change", (e) => this._onChange(e));
    this._root.addEventListener("input", (e) => this._onInput(e));
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._lang = (hass.language || "en").startsWith("de") ? "de" : "en";
    if (first) this._init();
    this._render();
  }
  set narrow(v) { this._narrow = v; }
  set panel(v) {}
  set route(v) {}
  disconnectedCallback() { if (this._unsub) { this._unsub(); this._unsub = null; } }

  t(k) { const v = (I18N[this._lang] || {})[k]; return v !== undefined ? v : (I18N.en[k] ?? k); }

  async _init() {
    await this._loadConfig();
    try {
      this._unsub = await this._hass.connection.subscribeMessage((snap) => {
        this._managed = Object.fromEntries(snap.devices.map((s) => [s.entity_id, s]));
        this._vacation = !!snap.vacation;
        this._render();
      }, { type: "heat_assistant/subscribe_state" });
    } catch (e) { /* panel still works from plain states */ }
  }

  async _loadConfig() {
    try {
      this._config = await this._hass.callWS({ type: "heat_assistant/get_config" });
    } catch (e) {
      this._config = { entities: [], profiles: {}, devices: {}, schedules: [] };
    }
    this._render();
  }

  _name(id) {
    const s = this._hass.states[id];
    return (s && s.attributes.friendly_name) || id;
  }

  _entities() {
    if (!this._config) return [];
    return this._config.entities.map((id) => this._hass.states[id]).filter(Boolean)
      .sort((a, b) => this._name(a.entity_id).localeCompare(this._name(b.entity_id)));
  }

  // ------------------------------------------------------------------ main view
  _render() {
    if (!this._hass || !this._config) return;
    const R = this._root;
    R.querySelector(".gear").hidden = !(this._hass.user && this._hass.user.is_admin);
    R.querySelector(".gear").title = this.t("settings");
    R.querySelector("h1").textContent = this.t("title");
    if (this._view === "settings") return; // settings re-render themselves on demand
    // Don't clobber an open <select> while the user is interacting with it.
    if (R.activeElement && R.activeElement.tagName === "SELECT") return;
    const list = this._entities();
    const profiles = this._config.profiles || {};
    const unit = this._hass.config.unit_system.temperature;
    const cur = list.map((s) => (this._managed[s.entity_id] || {}).current ?? s.attributes.current_temperature)
      .filter((v) => typeof v === "number");
    const avg = cur.length ? (cur.reduce((a, b) => a + b, 0) / cur.length).toFixed(1) : "–";
    const heating = list.filter((s) => s.attributes.hvac_action === "heating").length;
    R.querySelector(".bar").innerHTML = list.length ? `
      <span class="label">${this.t("all")}:</span>
      ${["comfort", "eco", "away"].map((p) =>
        `<button class="chip" data-profile="${p}">${this.t(p)} · ${profiles[p] ?? "?"}${unit}</button>`).join("")}
      <button class="chip" data-allmode="off">${this.t("off")}</button>
      <button class="chip" data-allmode="heat">${this.t("heat")}</button>
      <button class="chip ${this._vacation ? "on" : ""}" data-vacation="${this._vacation ? "0" : "1"}">${this.t("vacation")}</button>
      <span class="summary">${this.t("avgNote")}: ${avg}${unit} · ${heating} ${this.t("active")}</span>` : "";
    const grid = R.querySelector(".grid");
    grid.innerHTML = list.length ? list.map((s) => this._card(s, unit)).join("")
      : `<div class="empty">${this.t("empty")}</div>`;
  }

  _card(s, unit) {
    const a = s.attributes;
    const m = this._managed[s.entity_id] || {};
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const step = a.target_temp_step || (unit === "°F" ? 1 : 0.5);
    const target = m.target ?? a.temperature;
    const mode = m.mode ?? s.state;
    const modes = a.hvac_modes || [];
    const action = a.hvac_action;
    const presets = a.preset_modes || [];
    const id = s.entity_id;
    const current = m.current ?? a.current_temperature;
    const num = (v) => (typeof v === "number" ? v.toFixed(1) : "–");
    const fmt = (v) => (typeof v === "number" ? `${v.toFixed(1)}${unit}` : "–");
    const cardCls = unavailable ? "unavailable" : m.paused ? "" : action === "heating" ? "heating" : action === "cooling" ? "cooling" : "";
    const badge = unavailable ? `<span class="badge">${this.t("unavailable")}</span>`
      : m.paused ? `<span class="badge warn">${this.t(m.window_open ? "windowOpen" : "windowPaused")}</span>`
      : action && action !== "off" ? `<span class="badge ${action}">${this.t(action)}</span>` : "";
    return `
      <div class="card ${cardCls}" data-id="${id}" data-step="${step}">
        <h2 data-more="${id}" title="${esc(this._name(id))}">${esc(this._name(id))}</h2>
        <div class="top">
          <div><div class="curl">${this.t("current")}</div>
            <div class="cur">${num(current)}<small>${unit}</small></div></div>
          ${badge}
        </div>
        <div class="setpoint">
          <button class="round" data-step-dir="-1" ${unavailable || target == null ? "disabled" : ""}>−</button>
          <div class="mid"><div class="lbl">${this.t("target")}</div><div class="val">${fmt(target)}</div></div>
          <button class="round" data-step-dir="1" ${unavailable || target == null ? "disabled" : ""}>+</button>
        </div>
        <div class="modes">
          ${modes.map((x) => `<button class="chip ${x === "cool" ? "cool" : ""} ${mode === x ? "on" : ""}" data-mode="${x}"
            ${unavailable ? "disabled" : ""}>${this.t(x)}</button>`).join("")}
        </div>
        ${presets.length ? `<select data-preset ${unavailable ? "disabled" : ""}>
          ${presets.map((p) => `<option value="${esc(p)}" ${a.preset_mode === p ? "selected" : ""}>${this.t("preset")}: ${esc(p)}</option>`).join("")}
        </select>` : ""}
        ${(m.ext_temp != null || m.plan_active != null || this._vacation) ? `<div class="info">
          ${m.ext_temp != null ? `<span>${this.t("extSensor")}: ${fmt(m.ext_temp)}</span>` : ""}
          ${this._vacation ? `<span>${this.t("vacationOn")}</span>` : m.plan_active != null ? `<span>${this.t(m.plan_active ? "planActive" : "planInactive")}</span>` : ""}
        </div>` : ""}
      </div>`;
  }

  // ---------------------------------------------------------------- settings
  _openSettings() {
    this._view = "settings";
    this._draft = clone(this._config);
    this._draft.devices = this._draft.devices || {};
    this._draft.plan = { target: 21, setback: 17, ...(this._draft.plan || {}) };
    // entries from the older slot-based format (single "time") become time windows
    this._draft.schedules = (this._draft.schedules || []).map((sc) => ({
      ...sc, entries: (sc.entries || []).map((e) => ({ days: e.days || [], start: e.start ?? e.time ?? "06:00", end: e.end ?? "22:00" })),
    }));
    this._error = "";
    this._renderSettings();
  }

  _climateIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("climate."));
    for (const id of this._draft.entities) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  _renderSettings() {
    const R = this._root;
    const scroll = window.scrollY;
    const tabs = ["devices", "schedules", "profiles"];
    R.querySelector(".bar").innerHTML = `<div class="tabs">${tabs.map((k) =>
      `<button class="chip ${this._tab === k ? "on" : ""}" data-tab="${k}">${this.t(k)}</button>`).join("")}</div>`;
    const body = { devices: () => this._devicesTab(), schedules: () => this._schedulesTab(), profiles: () => this._profilesTab() }[this._tab]();
    R.querySelector(".grid").innerHTML = `
      <div class="settings" style="grid-column:1/-1;width:100%">
        ${body}
        <div class="err" ${this._error ? "" : "hidden"}>${esc(this._error)}</div>
        <div class="actions"><button class="chip" data-act="cancel">${this.t("cancel")}</button>
          <button class="chip save" data-act="save">${this.t("save")}</button></div>
      </div>`;
    window.scrollTo(0, scroll);
  }

  _devicesTab() {
    const d = this._draft;
    const ids = this._climateIds();
    const binary = Object.keys(this._hass.states).filter((id) => id.startsWith("binary_sensor."));
    const isContact = (id) => ["window", "door", "opening", "garage_door"].includes(this._hass.states[id].attributes.device_class);
    const temps = Object.keys(this._hass.states).filter((id) => id.startsWith("sensor.")
      && this._hass.states[id].attributes.device_class === "temperature");
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const opt = (id) => `<option value="${esc(id)}">${esc(this._name(id))} (${esc(id)})</option>`;
    const blocks = d.entities.filter((id) => ids.includes(id)).map((id) => {
      const cfg = d.devices[id] || {};
      const sensors = cfg.window_sensors || [];
      const contacts = binary.filter((b) => !sensors.includes(b));
      return `<div class="dev"><h3>${esc(this._name(id))} <small style="color:var(--dim)">${esc(id)}</small></h3>
        <div class="fld"><span class="lbl">${this.t("windowContacts")}</span>
          <div class="chips">${sensors.map((s) => `<span class="tag">${esc(this._name(s))}
            <button data-rm-contact="${esc(id)}" data-val="${esc(s)}">×</button></span>`).join("")}</div>
          <select data-add-contact="${esc(id)}"><option value="">${this.t("addContact")}</option>
            ${contacts.filter(isContact).sort(sortName).map(opt).join("")}
            <optgroup label="…">${contacts.filter((b) => !isContact(b)).sort(sortName).map(opt).join("")}</optgroup></select></div>
        <div class="fld"><span class="lbl">${this.t("tempSensor")}</span>
          <select data-bind="devices/${esc(id)}/temp_sensor"><option value="">${this.t("none")}</option>
            ${temps.sort(sortName).map((t) => `<option value="${esc(t)}" ${cfg.temp_sensor === t ? "selected" : ""}>${esc(this._name(t))} (${esc(t)})</option>`).join("")}</select></div>
        <div class="row2 fld">
          ${[["target_temp", "targetTemp"], ["setback_temp", "setbackTemp"], ["window_temp", "windowTemp"]].map(([k, l]) => `
            <div><span class="lbl">${this.t(l)}</span>
              <input type="number" min="5" max="35" step="0.5" data-type="float" data-bind="devices/${esc(id)}/${k}" value="${cfg[k] ?? ""}"
                placeholder="${d.plan[{ target_temp: "target", setback_temp: "setback", window_temp: "window" }[k]] ?? ""}"></div>`).join("")}
          <div><span class="lbl">${this.t("preheat")}</span>
            <input type="number" min="0" max="480" data-type="int" data-bind="devices/${esc(id)}/preheat_minutes" value="${cfg.preheat_minutes ?? ""}" placeholder="0"></div>
        </div>
        <div class="row2 fld">
          <div><span class="lbl">${this.t("openDelay")}</span>
            <input type="number" min="0" max="3600" data-type="int" data-bind="devices/${esc(id)}/window_open_delay" value="${cfg.window_open_delay ?? 30}"></div>
          <div><span class="lbl">${this.t("closeDelay")}</span>
            <input type="number" min="0" max="3600" data-type="int" data-bind="devices/${esc(id)}/window_close_delay" value="${cfg.window_close_delay ?? 60}"></div>
        </div></div>`;
    }).join("");
    return `<h2>${this.t("selectDevices")}</h2>
      <div style="display:flex;gap:8px;margin-bottom:8px">
        <input type="text" class="flt" placeholder="${this.t("filter")}" style="flex:1">
        <button class="chip" data-selall="1">${this.t("selAll")}</button>
        <button class="chip" data-selall="0">${this.t("selNone")}</button></div>
      <div class="list">${ids.map((id) => `<label class="row" data-name="${esc((this._name(id) + " " + id).toLowerCase())}">
        <input type="checkbox" data-arr="entities" data-val="${esc(id)}" ${d.entities.includes(id) ? "checked" : ""}>
        <span>${esc(this._name(id))} <small style="color:var(--secondary-text-color,var(--muted))">${esc(id)}</small></span></label>`).join("")}</div>
      <h2>${this.t("deviceSettings")}</h2><div class="sub">${this.t("devicesHint")} ${this.t("overrideHint")}</div>${blocks}`;
  }

  _profilesTab() {
    const p = this._draft.profiles || {};
    const plan = this._draft.plan || {};
    const unit = this._hass.config.unit_system.temperature;
    const row = (label, bind, value, hint = "") => `<div class="profrow"><span style="width:260px">${label}</span>
      <input type="number" min="5" max="35" step="0.5" data-type="float" data-bind="${bind}" value="${value ?? ""}"> ${unit}
      ${hint ? `<small style="color:var(--dim)">${hint}</small>` : ""}</div>`;
    return `<h2>${this.t("planTemps")}</h2>
      ${row(this.t("targetTemp"), "plan/target", plan.target)}
      ${row(this.t("setbackTemp"), "plan/setback", plan.setback)}
      ${row(this.t("windowTemp"), "plan/window", plan.window, this.t("windowTempHint"))}
      <h2>${this.t("quickProfiles")}</h2>` + ["comfort", "eco", "away"].map((k) =>
      row(this.t(k), `profiles/${k}`, p[k])).join("");
  }

  _schedulesTab() {
    const d = this._draft;
    const ids = d.entities.filter((id) => this._hass.states[id]);
    const scs = d.schedules.map((sc, i) => `
      <div class="sch"><div class="row2">
          <div><span class="lbl" style="font-size:11px;color:var(--dim)">${this.t("name")}</span>
            <input type="text" data-bind="schedules/${i}/name" value="${esc(sc.name)}"></div>
          <label class="row" style="align-self:end"><input type="checkbox" data-type="bool" data-bind="schedules/${i}/enabled" ${sc.enabled !== false ? "checked" : ""}> ${this.t("enabled")}</label>
          <button class="chip" style="align-self:end" data-rm-schedule="${i}">${this.t("remove")}</button></div>
        <div class="fld" style="margin-top:10px"><span class="lbl">${this.t("scheduleDevices")}</span>
          <div class="chips">${ids.map((id) => `<button class="chip ${sc.entities.includes(id) ? "on" : ""}" data-arr="schedules/${i}/entities" data-val="${esc(id)}">${esc(this._name(id))}</button>`).join("")}</div></div>
        ${sc.entries.map((e, j) => `<div class="entry">
          <div class="days">${this.t("days").map((n, k) => `<button class="chip ${(e.days || []).includes(k) ? "on" : ""}" data-arr="schedules/${i}/entries/${j}/days" data-num="1" data-val="${k}">${n.slice(0, 2)}</button>`).join("")}</div>
          <span class="lbl" style="font-size:12px;color:var(--dim)">${this.t("from")}</span>
          <input type="time" data-bind="schedules/${i}/entries/${j}/start" value="${esc(e.start || "06:00")}">
          <span class="lbl" style="font-size:12px;color:var(--dim)">${this.t("to")}</span>
          <input type="time" data-bind="schedules/${i}/entries/${j}/end" value="${esc(e.end || "22:00")}">
          <button class="chip x" data-rm-entry="${i}.${j}">×</button></div>`).join("")}
        <button class="chip" data-add-entry="${i}" style="margin-top:8px">+ ${this.t("addWindow")}</button></div>`).join("");
    return `<h2>${this.t("schedules")}</h2><div class="sub">${this.t("scheduleHint")}</div>
      ${scs || `<div class="sub">${this.t("noSchedules")}</div>`}
      <button class="chip" data-add-schedule="1">+ ${this.t("newSchedule")}</button>`;
  }

  // draft helpers -----------------------------------------------------------
  _path(path) {
    const keys = path.split("/");
    let o = this._draft;
    for (let i = 0; i < keys.length - 1; i++) {
      if (o[keys[i]] === undefined) o[keys[i]] = {};
      o = o[keys[i]];
    }
    return [o, keys[keys.length - 1]];
  }

  _set(path, value) {
    const [o, k] = this._path(path);
    if (value === "" || value === null || (typeof value === "number" && Number.isNaN(value))) delete o[k];
    else o[k] = value;
  }

  _toggle(path, val) {
    const [o, k] = this._path(path);
    const arr = o[k] || (o[k] = []);
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1); else arr.push(val);
  }

  async _saveSettings() {
    const d = this._draft;
    const schedules = d.schedules.map((sc) => ({
      id: sc.id, name: sc.name || "Schedule", enabled: sc.enabled !== false,
      entities: sc.entities || [],
      entries: sc.entries.map((e) => ({ days: (e.days || []).slice().sort(), start: e.start || "06:00", end: e.end || "22:00" })),
    }));
    const devices = {};
    for (const id of d.entities) {
      const c = d.devices[id] || {};
      devices[id] = { window_sensors: c.window_sensors || [], temp_sensor: c.temp_sensor || "" };
      if (c.window_open_delay !== undefined) devices[id].window_open_delay = c.window_open_delay;
      if (c.window_close_delay !== undefined) devices[id].window_close_delay = c.window_close_delay;
      for (const k of ["target_temp", "setback_temp", "window_temp", "preheat_minutes"]) devices[id][k] = c[k] ?? "";
    }
    try {
      this._config = await this._hass.callWS({
        type: "heat_assistant/set_config", entities: d.entities, profiles: d.profiles,
        plan: { target: d.plan.target, setback: d.plan.setback, window: d.plan.window ?? "" }, devices, schedules,
      });
      this._view = "main";
      this._render();
    } catch (e) {
      this._error = `${this.t("saveError")}: ${e.message || ""}`;
      this._renderSettings();
    }
  }

  // ------------------------------------------------------------------ events
  _onInput(e) {
    if (this._view !== "settings") return;
    const el = e.target;
    if (el.classList.contains("flt")) {
      const q = el.value.toLowerCase();
      this._root.querySelectorAll(".list label").forEach((l) => (l.hidden = !l.dataset.name.includes(q)));
      return;
    }
    if (el.dataset.bind && (el.type === "text" || el.type === "number" || el.type === "time")) {
      this._bind(el);
    }
  }

  _bind(el) {
    let v = el.value;
    if (el.dataset.type === "int") v = v === "" ? "" : parseInt(v, 10);
    else if (el.dataset.type === "float") v = v === "" ? "" : parseFloat(v);
    else if (el.dataset.type === "bool") v = el.checked;
    this._set(el.dataset.bind, v);
  }

  _onChange(e) {
    const el = e.target;
    if (this._view === "settings") {
      if (el.dataset.addContact !== undefined) {
        if (el.value) { this._toggle(`devices/${el.dataset.addContact}/window_sensors`, el.value); this._renderSettings(); }
      } else if (el.dataset.arr && el.type === "checkbox") {
        this._toggle(el.dataset.arr, el.dataset.val);
        this._renderSettings();
      } else if (el.dataset.bind && (el.tagName === "SELECT" || el.type === "checkbox")) {
        this._bind(el);
      }
      return;
    }
    const sel = el.closest("select[data-preset]");
    if (!sel) return;
    this._hass.callService("climate", "set_preset_mode", { entity_id: sel.closest(".card").dataset.id, preset_mode: sel.value });
  }

  _onClick(e) {
    const el = e.target.closest("button, h2");
    if (!el) return;
    if (this._view === "settings") return this._onSettingsClick(el);
    const card = el.closest(".card");
    const id = card && card.dataset.id;
    if (el.dataset.profile) {
      this._hass.callService("heat_assistant", "apply_profile", { profile: el.dataset.profile });
    } else if (el.dataset.vacation !== undefined) {
      this._hass.callService("heat_assistant", "set_vacation", { enabled: el.dataset.vacation === "1" });
    } else if (el.dataset.allmode) {
      this._hass.callService("heat_assistant", "set_hvac_mode", { hvac_mode: el.dataset.allmode });
    } else if (el.dataset.mode && id) {
      this._hass.callService("heat_assistant", "set_hvac_mode", { entity_id: id, hvac_mode: el.dataset.mode });
    } else if (el.dataset.stepDir && id) {
      const s = this._hass.states[id];
      const m = this._managed[id] || {};
      const step = parseFloat(card.dataset.step);
      const a = s.attributes;
      const base = card.dataset.pending ? parseFloat(card.dataset.pending) : (m.target ?? a.temperature ?? 0);
      let v = base + step * parseInt(el.dataset.stepDir, 10);
      v = Math.min(a.max_temp ?? 35, Math.max(a.min_temp ?? 5, v));
      v = Math.round(v / step) * step;
      this._debounce = this._debounce || {};
      clearTimeout(this._debounce[id]);
      card.querySelector(".val").textContent = `${v.toFixed(1)}${this._hass.config.unit_system.temperature}`;
      card.dataset.pending = v;
      this._debounce[id] = setTimeout(() => {
        delete card.dataset.pending;
        this._hass.callService("heat_assistant", "set_temperature", { entity_id: id, temperature: v });
      }, 600);
    } else if (el.dataset.more) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.more } }));
    }
  }

  _onSettingsClick(el) {
    const d = this._draft;
    const ds = el.dataset;
    if (ds.act === "save") return this._saveSettings();
    if (ds.act === "cancel") { this._view = "main"; return this._render(); }
    if (ds.tab) { this._tab = ds.tab; return this._renderSettings(); }
    if (ds.selall !== undefined) {
      const on = ds.selall === "1";
      this._root.querySelectorAll(".list label:not([hidden]) input").forEach((i) => {
        if (i.checked !== on) this._toggle("entities", i.dataset.val);
      });
      return this._renderSettings();
    }
    if (ds.rmContact) { this._toggle(`devices/${ds.rmContact}/window_sensors`, ds.val); return this._renderSettings(); }
    if (ds.arr) { this._toggle(ds.arr, ds.num ? Number(ds.val) : ds.val); return this._renderSettings(); }
    if (ds.addSchedule) {
      d.schedules.push({ name: `${this.t("schedules")} ${d.schedules.length + 1}`, enabled: true, entities: [...d.entities],
        entries: [{ days: [0, 1, 2, 3, 4], start: "06:00", end: "22:00" },
                  { days: [5, 6], start: "08:00", end: "23:00" }] });
      return this._renderSettings();
    }
    if (ds.rmSchedule !== undefined) { d.schedules.splice(Number(ds.rmSchedule), 1); return this._renderSettings(); }
    if (ds.addEntry !== undefined) {
      d.schedules[Number(ds.addEntry)].entries.push({ days: [0, 1, 2, 3, 4, 5, 6], start: "06:00", end: "22:00" });
      return this._renderSettings();
    }
    if (ds.rmEntry !== undefined) {
      const [i, j] = ds.rmEntry.split(".").map(Number);
      d.schedules[i].entries.splice(j, 1);
      return this._renderSettings();
    }
  }
}

customElements.define("heat-assistant-panel", HeatAssistantPanel);
