/* Climate Assistant panel – vanilla web component, no build step. */

// @font-face rules are ignored inside a shadow root, so they are added once to the page head.
(function loadFonts() {
  if (document.getElementById("climate-assistant-fonts")) return;
  const url = (f) => new URL(`fonts/${f}`, import.meta.url).href;
  const st = document.createElement("style");
  st.id = "climate-assistant-fonts";
  st.textContent = `
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-ext-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
    @font-face{font-family:"Outfit";font-style:normal;font-display:swap;font-weight:100 900;
      src:url(${url("outfit-latin-wght-normal.woff2")}) format("woff2");
      unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}`;
  document.head.appendChild(st);
})();

// The panel is split into parts (panel/*.js). They are loaded with the version of this file in the address, so an update never mixes old and new parts.
// The element is defined at once, without waiting for the parts (Home Assistant may create it right after loading this file, and
// a property set before the definition would be lost); it builds itself as soon as the parts are there.
const v = new URL(import.meta.url).search;
const load = async (name) => (await import(`./panel/${name}.js${v}`));
let I18N, CSS, LOGO;

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));

class ClimateAssistantPanel extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._config = null;
    this._managed = {};
    this._view = "main"; // "main" | "settings"
    this._tab = "devices";
    this._root = this.attachShadow({ mode: "open" });
    this._booted = false;
    this._pkN = 0;
    READY.then(() => this._boot());
    // a property that was set before this class was defined sits on the element itself and would hide the setters: set it again
    for (const k of ["hass", "narrow", "panel", "route"]) if (Object.prototype.hasOwnProperty.call(this, k)) { const val = this[k]; delete this[k]; this[k] = val; }
  }

  /** Builds the page once the parts (texts, styles, views) are loaded. */
  _boot() {
    if (this._booted) return;
    this._booted = true;
    this._root.innerHTML = `
      <style>${CSS}</style>
      <header>
        <button class="menu" title="Menu" aria-label="Menu">☰</button>
        <h1>${LOGO}<span></span></h1>
        <span class="cntpill win" hidden></span>
        <span class="cntpill cov" hidden></span>
        <span class="daypill" hidden></span>
        <span class="modepill winter"></span>
        <button class="logbtn"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M3 5h2v2H3V5zm4 0h14v2H7V5zM3 11h2v2H3v-2zm4 0h14v2H7v-2zM3 17h2v2H3v-2zm4 0h14v2H7v-2z"/></svg></button>
        <button class="gear" hidden><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10.19 4.72 L10.45 2.22 L13.55 2.22 L13.81 4.72 A7.5 7.5 0 0 1 15.86 5.57 L15.86 5.57 L17.82 3.99 L20.01 6.18 L18.43 8.14 A7.5 7.5 0 0 1 19.28 10.19 L19.28 10.19 L21.78 10.45 L21.78 13.55 L19.28 13.81 A7.5 7.5 0 0 1 18.43 15.86 L18.43 15.86 L20.01 17.82 L17.82 20.01 L15.86 18.43 A7.5 7.5 0 0 1 13.81 19.28 L13.81 19.28 L13.55 21.78 L10.45 21.78 L10.19 19.28 A7.5 7.5 0 0 1 8.14 18.43 L8.14 18.43 L6.18 20.01 L3.99 17.82 L5.57 15.86 A7.5 7.5 0 0 1 4.72 13.81 L4.72 13.81 L2.22 13.55 L2.22 10.45 L4.72 10.19 A7.5 7.5 0 0 1 5.57 8.14 L5.57 8.14 L3.99 6.18 L6.18 3.99 L8.14 5.57 A7.5 7.5 0 0 1 10.19 4.72 Z"/><circle cx="12" cy="12" r="3.3"/></svg></button>
      </header>
      <main><div class="alerts" hidden></div><div class="bar"></div><div class="filters"></div><div class="grid"></div></main>`;
    this._root.querySelector(".menu").addEventListener("click", () =>
      this.dispatchEvent(new Event("hass-toggle-menu", { bubbles: true, composed: true })));
    this._root.querySelector(".gear").addEventListener("click", () => (this._view === "settings" ? this._goMain() : this._openSettings()));
    this._root.querySelector(".logbtn").addEventListener("click", () => {
      if (this._view === "log") this._goMain();
      else if (this._view === "settings") { if (this._goMain()) this._openLog(); }
      else this._openLog();
    });
    this._root.querySelector("h1").addEventListener("click", () => { if (this._view !== "main") this._goMain(); });
    this._onKey = (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const path = e.composedPath();
      if (!path.includes(this) && path[0] !== document.body && path[0] !== document.documentElement) return; // an Escape in another dialog of Home Assistant is not ours
      if (path[0] && /^(INPUT|TEXTAREA|SELECT)$/.test(path[0].tagName || "")) return; // nor is one that leaves a text field
      if (this._bulkOpen) { this._bulkOpen = false; this._render(); return; }
      if (this._view !== "main") this._goMain();
    };
    this._root.addEventListener("click", (e) => this._onClick(e));
    this._root.addEventListener("change", (e) => this._onChange(e));
    this._root.addEventListener("input", (e) => this._onInput(e));
    new MutationObserver(() => this._enhancePickers()).observe(this._root, { childList: true, subtree: true }); // long entity lists become a search field
    if (this.isConnected) this.connectedCallback();
    if (this._hass) { this._loadTheme(); this._init(); this._render(); }
  }

  /** A drop-down with many entities is hard to use: it gets a search field (type to filter, or paste an entity id) with its own short result list.
   *  The select stays in the page, hidden, and receives the choice, so the existing handlers keep working. */
  _enhancePickers() {
    for (const sel of this._root.querySelectorAll("select:not([data-pk])")) {
      const opts = [...sel.options];
      const isEntity = (o) => /^[a-z_]+\.[a-z0-9_]+$/.test(o.value);
      if (opts.length < 8 || opts.filter(isEntity).length < opts.length * 0.6) { sel.dataset.pk = "0"; continue; }
      sel.dataset.pk = "1";
      const items = opts.filter((o) => o.value).map((o) => ({ value: o.value, text: o.textContent.trim(), low: o.textContent.trim().toLowerCase() }));
      const map = new Map(items.map((i) => [i.text, i.value]));
      const blank = opts.find((o) => !o.value);
      const wrap = document.createElement("div");
      wrap.className = "pkwrap";
      const input = document.createElement("input");
      input.type = "text"; input.className = "pk"; input.autocomplete = "off"; input.spellcheck = false;
      input.setAttribute("role", "combobox");
      input.style.cssText = sel.style.cssText;
      input.placeholder = (blank ? blank.textContent.trim() : "") || this.t("pickSearch");
      const list = document.createElement("div");
      list.className = "pklist"; list.hidden = true; list.setAttribute("role", "listbox");
      const text = () => { const cur = sel.selectedOptions[0]; return cur && cur.value ? cur.textContent.trim() : ""; };
      input.value = text();
      let active = -1, shown = [];
      const close = () => { list.hidden = true; active = -1; };
      const mark = () => [...list.children].forEach((c, i) => c.classList.toggle("on", i === active));
      const commit = (v) => {
        v = v.trim();
        let val = v === "" ? "" : map.has(v) ? map.get(v) : opts.some((o) => o.value === v) ? v : null;
        if (val === null && /^[a-z_]+\.[a-z0-9_]+$/.test(v) && this._hass && this._hass.states[v]) { sel.add(new Option(v, v)); val = v; } // a pasted entity id that the list does not offer
        if (val === null || (val === "" && !blank) || val === sel.value) { input.value = text(); return; }
        sel.value = val;
        sel.dispatchEvent(new Event("change", { bubbles: true }));
      };
      const refresh = () => {
        const terms = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const hit = terms.length ? items.filter((i) => terms.every((t) => i.low.includes(t))) : items;
        if (terms.length) hit.sort((x, y) => (y.low.startsWith(terms[0]) ? 1 : 0) - (x.low.startsWith(terms[0]) ? 1 : 0)); // names that start with the first word first
        shown = hit.slice(0, 40);
        list.innerHTML = shown.length ? shown.map((i, n) => `<div class="pki" role="option" data-n="${n}">${esc(i.text)}</div>`).join("") + (hit.length > shown.length ? `<div class="pkmore">${esc(this.t("pickMore").replace("{n}", hit.length - shown.length))}</div>` : "") : `<div class="pkmore">${esc(this.t("pickNone"))}</div>`;
        active = shown.length && terms.length ? 0 : -1;
        mark();
        list.hidden = false;
      };
      const choose = (n) => { const it = shown[n]; if (!it) return; input.value = it.text; close(); commit(it.text); };
      input.addEventListener("focus", () => { input.select(); refresh(); });
      input.addEventListener("input", (e) => { e.stopPropagation(); refresh(); }); // typing is no setting: only the choice goes to the select
      input.addEventListener("change", (e) => e.stopPropagation());
      input.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (list.hidden) refresh();
          if (shown.length) { active = (active + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length; mark(); const el = list.children[active]; if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" }); }
        } else if (e.key === "Enter") {
          e.preventDefault();
          if (!list.hidden && active >= 0) choose(active); else { close(); commit(input.value); }
        } else if (e.key === "Escape") {
          if (!list.hidden) { e.stopPropagation(); input.value = text(); close(); }
        }
      });
      input.addEventListener("blur", () => { close(); commit(input.value); });
      list.addEventListener("mousedown", (e) => { // before the blur: the click must not close the list first
        e.preventDefault();
        const it = e.target.closest(".pki");
        if (it) choose(Number(it.dataset.n));
      });
      wrap.append(input, list);
      sel.style.display = "none";
      sel.after(wrap);
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this._lang = (hass.language || "en").startsWith("de") ? "de" : "en";
    if (!this._booted) return; // (the parts with the theme code are not there yet: _boot loads the theme)
    if (first) this._loadTheme();
    else this._applyTheme(); // the theme of Home Assistant may have changed // _boot starts everything with the latest hass
    if (first) { this._init(); this._render(); return; }
    // Home Assistant hands over a new hass object on every state change of the whole house: render at most every
    // few hundred milliseconds, or the buttons are swapped under the mouse and clicks are lost.
    if (this._renderTimer) return;
    this._renderTimer = setTimeout(() => { this._renderTimer = null; this._render(); }, 350);
  }

  /** Replace the content only if it changed: an unchanged button must stay the same element (a click needs the same target twice). */
  _setHtml(el, html) {
    if (el._html === html) return;
    el._html = html;
    el.innerHTML = html;
  }
  set narrow(v) { this._narrow = v; }
  set panel(v) {}
  set route(v) {}
  connectedCallback() {
    if (!this._booted) return; // _boot calls this again
    this._gone = false;
    document.addEventListener("keydown", this._onKey);
    if (this._detached && this._hass) { // HA keeps the panel element and puts it back: start the subscriptions and timers again
      this._detached = false;
      this._init().then(() => { if (this._view === "heating" && !this._gone) this._startHeatLive(); });
    }
  }

  disconnectedCallback() {
    this._gone = true; // a start that is still waiting for the backend must not set up anything afterwards
    this._detached = true;
    for (const k of ["_renderTimer", "_savedTimer"]) if (this[k]) { clearTimeout(this[k]); this[k] = null; }
    document.removeEventListener("keydown", this._onKey);
    for (const k of ["_unsub", "_unsubLog"]) if (this[k]) { this[k](); this[k] = null; }
    clearInterval(this._historyTimer);
    this._historyTimer = null;
    clearInterval(this._heatTimer);
    this._heatTimer = null;
  }

  /** The house temperature of the last 24 hours (recorded by the backend), refreshed every few minutes. */
  async _loadHistory() {
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_history", hours: 24 });
      this._history = res.history || [];
      this._devHistory = res.devices || {};
    } catch (e) {
      this._history = [];
      this._devHistory = {};
    }
    if (this._view === "main") this._render();
  }

  /** Small line chart of the house temperature; hover shows min, max and the span. */
  /** Colour of a temperature: blue cold, green comfortable, red hot (anchors in °C: cold, comfortable from, comfortable to, hot). */
  _tempColor(value, anchors) {
    const f = this._hass.config.unit_system.temperature === "°F";
    const v = f ? (value - 32) * 5 / 9 : value;
    const [cold, lo, hi, hot] = anchors;
    const pts = [[cold, [56, 189, 248]], [lo, [52, 211, 153]], [hi, [52, 211, 153]], [hot, [239, 68, 68]]];
    if (v <= pts[0][0]) return `rgb(${pts[0][1]})`;
    for (let i = 1; i < pts.length; i++) {
      if (v <= pts[i][0]) {
        const [a, ca] = pts[i - 1], [b, cb] = pts[i], k = b === a ? 1 : (v - a) / (b - a);
        return `rgb(${ca.map((c, n) => Math.round(c + (cb[n] - c) * k)).join(",")})`;
      }
    }
    return `rgb(${pts[3][1]})`;
  }

  _spark(col = 1, cls = "") {
    let rows = (this._history || []).filter((r) => typeof r[col] === "number");
    if (cls && rows.length > 2) { // the outdoor sensor is noisy and stepped: average it into 30-minute buckets so the line is as calm as the room line
      const buckets = new Map();
      for (const r of rows) { const k = Math.floor(r[0] / 1800); const b = buckets.get(k) || [0, 0, 0]; b[0] += r[0]; b[1] += r[col]; b[2]++; buckets.set(k, b); }
      const out = [...buckets.values()].map((b) => { const row = []; row[0] = b[0] / b[2]; row[col] = b[1] / b[2]; return row; });
      if (out.length > 1) rows = [...out.slice(0, -1), rows[rows.length - 1]];
    }
    if (rows.length < 2) return "";
    const W = 132, H = 34, pad = 3;
    const end = rows[rows.length - 1][0], start = end - 24 * 3600;
    const temps = rows.map((r) => r[col]);
    let lo = Math.min(...temps), hi = Math.max(...temps);
    const minSpan = cls ? 4 : 1.5; // outdoors: a calm day stays a calm line
    if (hi - lo < minSpan) { const mid = (hi + lo) / 2; lo = mid - minSpan / 2; hi = mid + minSpan / 2; }
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * pad) + pad).toFixed(1);
    const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
    let d = "", prev = null, first = null;
    const segs = []; // continuous pieces: a gap in the data breaks the line and the filled area under it
    for (const r of rows) {
      const t = r[0], v = r[col];
      if (t < start) continue;
      if (prev === null || t - prev > 20 * 60) segs.push([]);
      segs[segs.length - 1].push([x(t), y(v)]);
      d += prev === null || t - prev > 20 * 60 ? `M${x(t)} ${y(v)}` : `L${x(t)} ${y(v)}`;
      if (first === null) first = t;
      prev = t;
    }
    const area = segs.filter((sg) => sg.length > 1).map((sg) => `M${sg[0][0]} ${H - pad} ${sg.map((q) => `L${q[0]} ${q[1]}`).join(" ")} L${sg[sg.length - 1][0]} ${H - pad} Z`).join(" ");
    const last = rows[rows.length - 1];
    const anchors = cls ? [4, 15, 24, 30] : [16, 19.5, 23, 26]; // outdoor and indoor have different "comfortable"
    const stops = Array.from({ length: 10 }, (_, i) => { const v = lo + ((hi - lo) * i) / 9; return `<stop offset="${(i / 9).toFixed(2)}" stop-color="${this._tempColor(v, anchors)}"/>`; }).join("");
    const gid = `sg${col}`;
    const unit = this._hass.config.unit_system.temperature;
    const min = Math.min(...temps).toFixed(1), max = Math.max(...temps).toFixed(1);
    const hours = Math.max(1, Math.round((end - first) / 3600));
    const title = `${this.t(cls ? "outsideTitle" : "historyTitle")} (${hours} h): ${this.t("historyMin")} ${min}${unit} · ${this.t("historyMax")} ${max}${unit}`;
    return `<svg class="spark ${cls}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title>
      <defs><linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="0" y1="${H - pad}" x2="0" y2="${pad}">${stops}</linearGradient></defs>
      <path class="area" style="fill:url(#${gid}); fill-opacity:.16" d="${area}"/>
      <path class="line" style="stroke:url(#${gid})" d="${d}"/><circle class="now" style="fill:${this._tempColor(last[col], anchors)}" cx="${x(last[0])}" cy="${y(last[col])}" r="2.4"/></svg>`;
  }

  /** The outdoor temperature (outdoor sensor of the heating, else the one of the shutter settings) for the header. */
  _outdoorChip() {
    const ids = [(this._config.heating || {}).outdoor, (this._config.cover_settings || {}).outdoor_sensor].filter(Boolean);
    for (const id of ids) {
      const st = this._hass.states[id];
      if (!st || ["unknown", "unavailable"].includes(st.state)) continue;
      const v = parseFloat(id.startsWith("weather.") ? st.attributes.temperature : st.state);
      if (Number.isNaN(v)) continue;
      return `<span class="outside" title="${esc(this.t("outsideTitle"))}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg> ${v.toFixed(1)}${this._hass.config.unit_system.temperature}</span>${this._spark(3, "out")}`;
    }
    return "";
  }

  /** Room temperature, wish and valve of one thermostat over the last 24 hours (in the expanded card). */
  _deviceChart(id) {
    const rows = ((this._devHistory || {})[id] || []).filter((r) => r[1] != null || r[2] != null);
    if (rows.length < 3) return "";
    const W = 300, H = 92, padX = 4, padT = 6, base = H - 4, valveH = 22;
    const end = rows[rows.length - 1][0], start = Math.min(rows[0][0], end - 6 * 3600);
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * padX) + padX).toFixed(1);
    const temps = rows.flatMap((r) => [r[1], r[2]]).filter((v) => v != null);
    let lo = Math.min(...temps), hi = Math.max(...temps);
    if (hi - lo < 2) { const mid = (hi + lo) / 2; lo = mid - 1; hi = mid + 1; }
    lo -= 0.3; hi += 0.3;
    const yT = (v) => (base - valveH - 4 - ((v - lo) / (hi - lo)) * (base - valveH - 4 - padT)).toFixed(1);
    const path = (col, stepped) => {
      let d = "", prev = null, py = null;
      for (const r of rows) {
        const v = r[col];
        if (v == null) { prev = null; continue; }
        if (prev === null || r[0] - prev > 20 * 60) d += `M${x(r[0])} ${yT(v)}`;
        else d += stepped ? `H${x(r[0])}V${yT(v)}` : `L${x(r[0])} ${yT(v)}`;
        prev = r[0];
      }
      return d;
    };
    let valve = "";
    const withValve = rows.filter((r) => r[3] != null);
    if (withValve.length > 2) {
      const yV = (v) => (base - (Math.max(0, Math.min(100, v)) / 100) * valveH).toFixed(1);
      let d = "", prev = null;
      for (const r of withValve) { d += prev === null || r[0] - prev > 20 * 60 ? `M${x(r[0])} ${yV(r[3])}` : `L${x(r[0])} ${yV(r[3])}`; prev = r[0]; }
      valve = `<path class="dv" d="${d}"/>`;
    }
    const unit = this._hass.config.unit_system.temperature;
    const last = rows[rows.length - 1];
    const label = `${this.t("devHistory")}: ${this.t("devRoom")} ${last[1] != null ? last[1].toFixed(1) + unit : "–"}, ${this.t("devWish")} ${last[2] != null ? last[2].toFixed(1) + unit : "–"}`;
    return `<div class="dchart"><div class="ddtitle">${this.t("devHistory")}</div>
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}"><title>${esc(label)}</title>
        <line class="dg" x1="${padX}" x2="${W - padX}" y1="${base - valveH - 2}" y2="${base - valveH - 2}"/>
        ${valve}<path class="dw" d="${path(2, true)}"/><path class="dr" d="${path(1, false)}"/></svg>
      <div class="dleg"><span class="r">${this.t("devRoom")}</span><span class="w">${this.t("devWish")}</span>${withValve.length > 2 ? `<span class="v">${this.t("devValve")}</span>` : ""}</div></div>`;
  }

  /** The current operating mode in the header: normal operation, vacation mode or summer mode. */
  /** Number of open windows (also tilted ones) and of open shutters, to the left of the day and the mode. */
  _updateCounts() {
    const win = this._root.querySelector(".cntpill.win"), cov = this._root.querySelector(".cntpill.cov");
    const wOpen = this._winOpen || [], wTilt = this._winTilted || [], cOpen = this._covOpen || [], cClosed = this._covClosed || [];
    const names = (ids) => ids.map((id) => this._name(id)).join(", ");
    const sig = `${wOpen}|${wTilt}|${cOpen}|${cClosed}|${this._winTotal}|${this._lang}`;
    if (this._cntSig === sig) return;
    this._cntSig = sig;
    const n = wOpen.length + wTilt.length;
    win.hidden = !this._winTotal;
    if (this._winTotal) {
      win.className = `cntpill win ${n ? "some" : ""} ${wTilt.length && !wOpen.length ? "onlyt" : ""}`;
      const ico = (inner) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2"/>${inner}</svg>`;
      const seg = (cls, inner, count, label) => `<span class="seg ${cls}">${ico(inner)}<b>${count}</b><span class="lbl">${label}</span></span>`;
      win.innerHTML = n
        ? (wOpen.length ? seg("o", '<path d="M20 3.5L4 12l16 8.5"/>', wOpen.length, this.t("winOpen")) : "") + (wTilt.length ? seg("t", '<path d="M4 3.5l8 17 8-17"/>', wTilt.length, this.t("winTilted")) : "")
        : seg("", '<path d="M12 3.5v17M4 12h16"/>', 0, this.t("cntWindowMany"));
      win.title = n ? [wOpen.length ? `${this.t("winOpen")}: ${names(wOpen)}` : "", wTilt.length ? `${this.t("winTilted")}: ${names(wTilt)}` : ""].filter(Boolean).join("\n") : this.t("cntWindowsNone");
    }
    const total = cOpen.length + cClosed.length;
    cov.hidden = !total;
    if (total) {
      cov.className = "cntpill cov";
      cov.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M4 8.5h16M4 13.5h16"/></svg><b>${cOpen.length}</b><span class="lbl">${this.t(cOpen.length === 1 ? "cntCoverOne" : "cntCoverMany")}</span>`;
      cov.title = `${this.t("cntCoversOpen")} (${cOpen.length}/${total})${cOpen.length ? ": " + names(cOpen) : ""}`;
    }
  }

  /** Today is a workday or a free day (Workday sensor, else Monday to Friday): shown next to the mode. */
  _updateDay() {
    const el = this._root.querySelector(".daypill");
    if (this._workday === undefined || this._workday === null) { el.hidden = true; return; }
    const sig = `${this._workday}|${this._workdayEntity}|${this._lang}`;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    const free = !this._workday;
    const icon = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>${free ? '<circle cx="12" cy="15.2" r="1.5" fill="currentColor"/>' : '<path d="m9.3 15.2 2 2 3.6-3.8"/>'}</svg>`;
    const label = this.t(free ? "dayFreeShort" : "dayWorkShort");
    const source = this._workdayEntity ? ` · ${this._name(this._workdayEntity)}` : ` · ${this.t("workdayMonFri")}`;
    el.hidden = false;
    el.className = `daypill ${free ? "free" : ""}`;
    el.innerHTML = `${icon}<span>${esc(label)}</span>`;
    el.title = `${this.t(free ? "freeToday" : "workdayToday")}${source}`;
  }

  /** Things that need attention (a device offline, a low battery, a cold radiator ...), above the device list. */
  _updateAlerts() {
    const el = this._root.querySelector(".alerts");
    const list = this._problems || [];
    el.hidden = this._view !== "main" || !list.length;
    if (el.hidden) return;
    const sig = JSON.stringify(list.map((p) => [p.entity_id, p.kind, p.text])) + this._lang;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = `<div class="ahead"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l10 18H2L12 3z"/><path d="M12 10v5M12 18v.5"/></svg>${esc(this.t("prTitle"))}<small>${list.length}</small></div>
      ${list.map((p) => `<div class="arow">${esc(p.text || `${this._name(p.entity_id)}: ${p.kind}`)}</div>`).join("")}`;
  }

  _updateMode() {
    this._updateCounts();
    this._updateDay();
    const el = this._root.querySelector(".modepill");
    // Summer and winter exclude each other; vacation mode can be on top of either.
    const kind = this._summer ? "summer" : "winter";
    const label = this.t(kind === "summer" ? "modeSummer" : "modeWinter");
    const also = (this._vacation ? ` + ${this.t("modeVacation")}` : "") + (this._away && !this._vacation ? ` + ${this.t("modeAway")}` : "");
    const source = kind === "summer" && this._summerEntity ? ` · ${this.t("summerFollows")}: ${this._name(this._summerEntity)}` : "";
    const sig = `${kind}|${this._vacation}|${this._away}|${also}|${source}|${this._lang}`;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    const icon = {
      winter: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5M9.6 4.6 12 6.8l2.4-2.2M9.6 19.4 12 17.2l2.4 2.2M4.2 10.4l3.2-.4-.8-3.1M19.8 13.6l-3.2.4.8 3.1M4.2 13.6l3.2.4-.8 3.1M19.8 10.4l-3.2-.4.8-3.1"/></svg>',
      summer: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.9 1.9M16.8 16.8l1.9 1.9M5.3 18.7l1.9-1.9M16.8 7.2l1.9-1.9"/></svg>',
    }[kind];
    el.className = `modepill ${kind === "summer" ? "summer" : this._vacation || this._away ? "vacation" : "winter"}`;
    el.innerHTML = `${icon}<span>${esc(label + also)}</span>`;
    el.title = `${this.t("modeLabel")}: ${label}${also}${source}`;
  }

  /** Highlight the header button of the current view; the title leads back from settings and log. */
  _markHeader() {
    const R = this._root;
    R.querySelector(".gear").classList.toggle("on", this._view === "settings");
    R.querySelector(".logbtn").classList.toggle("on", this._view === "log");
    R.querySelector("h1").style.cursor = this._view === "main" ? "default" : "pointer";
    if (this._view !== "main") { R.querySelector(".bar")._html = null; R.querySelector(".grid")._html = null; } // another view writes there
    this._updateAlerts();
  }

  /** Back to the overview; asks first if there are unsaved changes in the settings. Returns false if the user stays. */
  _goMain() {
    if (this._view === "settings" && this._isDirty() && !window.confirm(this.t("discard"))) return false;
    this._view = "main";
    this._render();
    return true;
  }

  /** "gas", "heatpump" or "other": the kind of heat generator (the draft while the settings are open): the heating texts follow it. */
  _generator() {
    const c = this._view === "settings" && this._draft ? this._draft : this._config;
    return (c && c.heating_type) || "gas";
  }

  t(k) {
    const g = this._generator();
    const own = I18N[this._lang] || {};
    if (g !== "gas" && own[`${k}@${g}`] !== undefined) return own[`${k}@${g}`];
    if (own[k] !== undefined) return own[k]; // a translation of the language comes before another language's variant
    if (g !== "gas" && I18N.en[`${k}@${g}`] !== undefined) return I18N.en[`${k}@${g}`];
    return I18N.en[k] ?? k;
  }

  async _init() {
    const token = this._initToken = (this._initToken || 0) + 1; // a second start (panel put back) replaces this one
    await this._loadConfig();
    if (this._gone || token !== this._initToken) return;
    this._loadPanelSettings().then(() => this._render());
    clearInterval(this._historyTimer);
    this._loadHistory();
    this._historyTimer = setInterval(() => this._loadHistory(), 5 * 60 * 1000);
    try {
      const unsub = await this._hass.connection.subscribeMessage((snap) => {
        this._managed = Object.fromEntries(snap.devices.map((s) => [s.entity_id, s]));
        this._vacation = !!snap.vacation;
        this._away = !!snap.away;
        this._problems = snap.problems || [];
        this._summer = !!snap.summer;
        this._seasons = snap.seasons || [];
        this._electric = snap.electric || [];
        this._summerEntity = snap.summer_entity || "";
        this._summerControllable = snap.summer_controllable !== false;
        this._covers = snap.covers || [];
        this._workday = snap.workday;
        this._winTotal = snap.windows_total || 0;
        this._winOpen = snap.windows_open || [];
        this._winTilted = snap.windows_tilted || [];
        this._covOpen = snap.covers_open || [];
        this._covClosed = snap.covers_closed || [];
        this._workdayEntity = snap.workday_entity || "";
        this._vacationEntity = snap.vacation_entity || "";
        this._vacationControllable = snap.vacation_controllable !== false;
        this._render();
      }, { type: "climate_assistant/subscribe_state" });
      if (this._gone || token !== this._initToken) unsub(); // a newer start owns the subscription (or the panel is gone): never overwrite its handle
      else this._unsub = unsub;
    } catch (e) { /* panel still works from plain states */ }
    try {
      const unsubLog = await this._hass.connection.subscribeMessage((msg) => {
        this._log = msg.history ? msg.entries : [...(this._log || []), ...msg.entries].slice(-500);
        if (this._view === "log") this._renderLogRows();
      }, { type: "climate_assistant/subscribe_log" });
      if (this._gone || token !== this._initToken) unsubLog();
      else this._unsubLog = unsubLog;
    } catch (e) { /* log view stays empty */ }
  }

  async _loadConfig() {
    try {
      // an answer that never comes (the integration is still starting) must not leave the panel empty: after a while the retry button appears
      let timer;
      const late = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), this._configTimeout || 20000); });
      try { this._config = await Promise.race([this._hass.callWS({ type: "climate_assistant/get_config" }), late]); } finally { clearTimeout(timer); }
      this._configError = false;
    } catch (e) { // never show an empty configuration (saving it would wipe the real one): say so and offer a retry
      this._config = null;
      this._configError = true;
      const gear = this._root.querySelector(".gear");
      if (gear) gear.hidden = true;
      const grid = this._root.querySelector(".grid");
      if (grid) this._setHtml(grid, `<div class="empty">${esc(this.t("configError"))}<br><button class="chip" data-act="reload-config">${esc(this.t("retryBtn"))}</button></div>`);
      return;
    }
    this._render();
  }

  _name(id) {
    const s = this._hass.states[id];
    return String((s && s.attributes.friendly_name) || id);
  }

  /** Name for the card title: without the word "TRV" (it only repeats what every card already is). */
  _title(id) {
    const name = this._name(id);
    const title = name.replace(/\btrv\b/gi, "").replace(/\s{2,}/g, " ").replace(/^[\s\-–:·,]+|[\s\-–:·,]+$/g, "");
    return title || name;
  }

  _entities() {
    if (!this._config) return [];
    return this._config.entities.map((id) => this._hass.states[id]).filter(Boolean)
      .sort((a, b) => this._name(a.entity_id).localeCompare(this._name(b.entity_id)));
  }
}

/** Adds the methods (and static values) of a part to the panel class. */
function mix(target, source) {
  for (const [key, desc] of Object.entries(Object.getOwnPropertyDescriptors(source.prototype))) if (key !== "constructor") Object.defineProperty(target.prototype, key, desc);
  for (const [key, desc] of Object.entries(Object.getOwnPropertyDescriptors(source))) if (!["length", "name", "prototype"].includes(key)) Object.defineProperty(target, key, desc);
}
const READY = (async () => {
  const [texts, styles, ...parts] = await Promise.all([
    load("i18n"), load("styles"),
    ...["main-view", "log-view", "settings-core", "settings-load", "settings-tabs", "settings-covers", "settings-rooms", "air-view", "rooms-view", "rooms-view", "heating-view", "events"].map(load),
  ]);
  ({ I18N } = texts);
  ({ CSS, LOGO } = styles);
  const ctx = { esc, clone, I18N, CSS, LOGO };
  for (const part of parts) mix(ClimateAssistantPanel, part.default(ctx, ClimateAssistantPanel));
})();

ClimateAssistantPanel.ready = READY; // (the tests wait for the parts)
customElements.define("climate-assistant-panel", ClimateAssistantPanel);
