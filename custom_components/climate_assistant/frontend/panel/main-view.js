// Panel part "main-view": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // ------------------------------------------------------------------ appearance
  /** The chosen design: "auto" (follows the theme of Home Assistant), "light" or "dark". It is kept in the browser and in the user account. */
  _themeMode() {
    const m = this._themePref;
    return m === "light" || m === "dark" ? m : "auto";
  }

  _applyTheme() {
    const m = this._themeMode();
    const dark = m === "dark" ? true : m === "light" ? false : !(this._hass && this._hass.themes && this._hass.themes.darkMode === false);
    const v = dark ? "dark" : "light";
    if (this.getAttribute("data-theme") !== v) this.setAttribute("data-theme", v);
  }

  async _loadTheme() {
    try { this._themePref = localStorage.getItem("climate_assistant_theme") || ""; } catch (e) { /* no storage */ }
    this._applyTheme();
    try {
      const r = await this._hass.callWS({ type: "frontend/get_user_data", key: "climate_assistant_theme" });
      const v = r && r.value;
      if ((v === "light" || v === "dark" || v === "auto") && v !== this._themePref) { this._themePref = v === "auto" ? "" : v; this._applyTheme(); }
    } catch (e) { /* the account has no stored choice */ }
  }

  _setTheme(mode) {
    if (!["auto", "light", "dark"].includes(mode)) return;
    this._themePref = mode === "auto" ? "" : mode;
    try { localStorage.setItem("climate_assistant_theme", this._themePref); } catch (e) { /* no storage */ }
    if (this._hass && this._hass.callWS) this._hass.callWS({ type: "frontend/set_user_data", key: "climate_assistant_theme", value: mode }).catch(() => {});
    this._applyTheme();
  }

  async _loadPanelSettings() {
    try { this._panelSettings = await this._hass.callWS({ type: "climate_assistant/get_panel_settings" }); } catch (e) { this._panelSettings = this._panelSettings || {}; }
  }

  async _savePanelSetting(patch) {
    try { this._panelSettings = await this._hass.callWS({ type: "climate_assistant/set_panel_settings", ...patch }); } catch (e) { this._toast(String((e && e.message) || e)); }
    this._render();
  }

  /** A short message at the bottom of the panel (an error that would otherwise go unnoticed). */
  /** The numbers behind the airing advice: water in the air inside and outside (g/m³) and what that means. */
  _ventInfo(v) {
    const n = (x) => String(x).replace(".", this._lang === "de" ? "," : ".");
    const out = v.abs_out == null ? "–" : n(v.abs_out);
    const title = [this.t("viTitle").replace("{i}", n(v.abs_in)).replace("{o}", out).replace("{t}", v.out_t ?? "–").replace("{h}", v.out_h ?? "–"), this.t("vi_" + v.verdict)].join(" · ");
    return `<span class="mini vinfo ${v.verdict === "yes" ? "yes" : ""}" title="${esc(title)}">💨 ${n(v.abs_in)} / ${out} g/m³ <small>${esc(this.t("vi_" + v.verdict))}</small></span>`;
  }

  _toast(text) {
    const box = document.createElement("div");
    box.setAttribute("role", "alert");
    box.textContent = text;
    box.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:9;max-width:80%;padding:10px 16px;border-radius:8px;background:var(--red,#c0392b);color:#fff;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,.4)";
    this._root.appendChild(box);
    setTimeout(() => box.remove(), 5000);
  }

  // ------------------------------------------------------------------ main view
  _render() {
    if (!this._hass || !this._config) return;
    const R = this._root;
    R.querySelector(".gear").hidden = !(this._hass.user && this._hass.user.is_admin);
    R.querySelector(".gear").title = this.t("settings");
    R.querySelector(".logbtn").title = this.t("log");
    this._markHeader();
    R.querySelector("h1 span").textContent = (this._panelSettings || {}).panel_title || this.t("title");
    this._updateMode();
    this._updateAlerts();
    if (this._view !== "main") return; // settings and log re-render themselves on demand
    // Don't clobber an open <select> while the user is interacting with it.
    if (R.activeElement && R.activeElement.tagName === "SELECT") return;
    const cfgDevices = this._config.devices || {};
    const hideWinter = (s) => !this._summer && !!this._config.summer_entity && !!(cfgDevices[s.entity_id] || {}).hide_winter; // an air conditioner the user does not want to see in winter mode
    const all = this._entities().filter((s) => !hideWinter(s));
    const f = this._filter || (this._filter = this._loadFilter());
    this._renderFilters(all);
    const active = this._filterActive();
    const list = all.filter((s) => this._matches(s, f));
    this._visibleIds = active ? list.map((s) => s.entity_id) : null; // bulk actions follow the filter
    const profiles = this._config.profiles || {};
    const unit = this._hass.config.unit_system.temperature;
    const avgOf = (items) => {
      const cur = items.map((s) => (this._managed[s.entity_id] || {}).current ?? s.attributes.current_temperature)
        .filter((v) => typeof v === "number");
      return cur.length ? (cur.reduce((a, b) => a + b, 0) / cur.length).toFixed(1) : "–";
    };
    const heatingOf = (items) => items.filter((s) => s.attributes.hvac_action === "heating").length;
    R.querySelector(".bar").classList.toggle("summerdim", !!this._summer);
    this._setHtml(R.querySelector(".bar"), list.length ? `
      <div class="bulkwrap">
        <button class="chip bulkbtn ${this._bulkOpen ? "on" : ""}" data-bulk-toggle="1" aria-haspopup="menu" aria-expanded="${this._bulkOpen ? "true" : "false"}" title="${this.t("bulkAll")}">
          <span>${active ? `${this.t("bulkFiltered")} (${list.length})…` : this.t("bulkAll")}</span>
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
        ${this._bulkOpen ? `<div class="bulkmenu" role="menu">
          <div class="bulkhd">${this.t("bulkProfiles")}</div>
          ${["comfort", "eco", "away"].map((p) => `<button class="bi" role="menuitem" data-bulk-pick="profile:${p}"><span>${this.t(p)}</span><b>${profiles[p] ?? "?"}${unit}</b></button>`).join("")}
          <div class="bulkhd">${this.t("bulkModes")}</div>
          ${list.some((s) => !this._mustStayOn(s)) ? `<button class="bi" role="menuitem" data-bulk-pick="mode:off"><span>${this.t("off")}</span></button>` : ""}
          <button class="bi" role="menuitem" data-bulk-pick="mode:heat"><span>${this.t("heat")}</span></button>
        </div>` : ""}
      </div>
      ${Object.values(this._config.heating || {}).some(Boolean) && this._hass.user && this._hass.user.is_admin ? `<button class="chip" data-act="heating"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/></svg>${this.t("heatingTitle")}</button>` : ""}
      ${Object.values(this._managed || {}).some((x) => x && (x.humidity != null || x.co2 != null || x.voc != null)) ? `<button class="chip" data-act="air">💧 ${this.t("airTitle")}</button>` : ""}
      <button class="chip" data-act="roomstats">📊 ${this.t("rsTitle")}</button>
      <span class="summary">${this._outdoorChip()}${this._spark()}<span>Ø ${avgOf(list)}${unit} · ${heatingOf(list)} ${this.t("active")}</span></span>` : "");
    const grid = R.querySelector(".grid");
    const covers = this._visibleCovers(), coverById = Object.fromEntries(covers.map((c) => [c.entity_id, c]));
    const roomCovers = covers.filter((c) => this._loc(c.entity_id).areaId).map((c) => c.entity_id); // a room's shutters belong to its room card
    if (!list.length && !roomCovers.length) {
      const shutters = this._coversSection();
      this._setHtml(grid, `${shutters && all.length ? "" : `<div class="empty">${this.t(all.length ? "noMatch" : "empty")}</div>`}${shutters}${this._observedSection()}${this._electricSection()}`); // a search that only finds shutters needs no "no devices" message
      return;
    }
    const groups = this._floorGroups([...list.map((s) => s.entity_id), ...roomCovers]);
    const showHd = groups.some((g) => g.key !== "__none");
    this._setHtml(grid, `<div class="floorwrap">${groups.map((g) => {
      return `<section class="floor">${showHd ? `<h3 class="floorhd"><span>${esc(g.name)}</span><small>${g.ids.length}</small></h3>` : ""}
        ${(() => {
          const areaGroups = this._areaGroups(g.ids);
          const showAreas = areaGroups.some((x) => x.id !== "__none");
          return `<div class="areas">${areaGroups.map((x) => {
            const issues = this._roomIssues(x.ids);
            return `<div class="area-block room">${showAreas ? `<h4 class="areahd"><span>${esc(x.name)}</span>${this._windowChip(x.ids)}</h4>` : ""}
            ${issues.length ? `<div class="issues">${issues.map((i) => `<div class="issue">⚠ ${esc(i)}</div>`).join("")}</div>` : ""}
            <div class="cards">${x.ids.map((id) => (coverById[id] ? this._coverCard(coverById[id], !showAreas) : this._card(this._hass.states[id], unit, !showAreas))).join("")}</div></div>`;
          }).join("")}</div>`;
        })()}</section>`;
    }).join("")}</div>${this._coversSection()}${this._observedSection()}${this._electricSection()}`);
  }

  /** Rooms without a controlled radiator (e.g. the laundry cellar): a temperature sensor is all there is, so they are only shown and watched. */
  _observedSection() {
    const ids = ((this._config || {}).observed_sensors || []).filter((x) => this._hass.states[x]);
    if (!ids.length) return "";
    const unit = this._hass.config.unit_system.temperature;
    const items = ids.map((id) => {
      const st = this._hass.states[id], v = parseFloat(st.state);
      if (Number.isNaN(v)) return `<div class="obs"><b>${esc(this._name(id))}</b><span>–</span></div>`;
      const c = unit === "°F" ? (v - 32) * 5 / 9 : v;
      const cold = c < 10; // below 10 °C: mould and frost risk in a room nobody heats
      return `<div class="obs${cold ? " cold" : ""}" ${cold ? `title="${esc(this.t("obsCold"))}"` : ""}><b>${esc(this._name(id))}</b><span style="color:${this._tempColor(v, [16, 19.5, 23, 26])}">${v.toFixed(1)}${esc(unit)}</span>${cold ? `<small>${this.t("obsColdShort")}</small>` : ""}</div>`;
    }).join("");
    return `<div class="floorwrap"><section class="floor"><h3 class="floorhd"><span>${this.t("obsSection")}</span><small>${ids.length}</small></h3><div class="obsrow">${items}</div></section></div>`;
  }

  /** Electric floor heaters (set up on the page "Electric"): name, temperature, target and why it heats or not. */
  _electricSection() {
    const list = this._electric || [];
    if (!list.length) return "";
    const unit = this._hass.config.unit_system.temperature;
    const reason = { window: "elReasonWindow", outside: "elReasonOutside", away: "elReasonAway", pv: "elReasonPv", summer: "elReasonSummer", vacation: "elReasonVacation", managed: "elReasonManaged", unavailable: "elReasonUnavailable", no_sensor: "elReasonNoSensor", unsupported: "elReasonUnsupported" };
    const items = list.map((h) => `<div class="obs elec${h.on ? " heating" : ""}" title="${esc(this.t(reason[h.reason] || "elReasonWindow"))}"><b>${h.on ? "🔥 " : ""}${esc(h.name)}</b>
      <span style="color:${h.temp != null ? this._tempColor(Number(h.temp), [16, 19.5, 23, 26]) : "inherit"}">${h.temp != null ? Number(h.temp).toFixed(1) + esc(unit) : "–"}</span>
      <small>→ ${h.wish != null ? Number(h.wish).toFixed(1) + esc(unit) : "–"} · ${this.t(reason[h.reason] || "elReasonWindow")}</small></div>`).join("");
    return `<div class="floorwrap"><section class="floor"><h3 class="floorhd"><span>${this.t("elSection")}</span><small>${list.length}</small></h3><div class="obsrow">${items}</div></section></div>`;
  }

  /** Name of a shutter on its card: no "Rollo" in front (the card says it is a shutter) and no doubled name ("Rollo Esszimmer Rollo Esszimmer"). */
  _coverTitle(id) {
    let name = this._name(id).trim();
    const half = name.length % 2 === 1 ? name.slice(0, (name.length - 1) / 2) : "";
    if (half && name === `${half} ${half}`) name = half; // exactly twice the same text
    const short = name.replace(/^(rollos?|roll{1,2}[aä]den|jalousien?|shutters?)\s+/i, "").trim();
    return short || name;
  }

  /** A small window whose shutter slats come down from the top: the more closed, the more slats. */
  _shutterGraphic(pos) {
    const known = typeof pos === "number";
    const h = known ? Math.round((100 - Math.max(0, Math.min(100, pos))) / 100 * 50) : 0; // height of the closed part (window pane: 50 px)
    let slats = "";
    for (let y = 12; y < 6 + h - 2; y += 6) slats += `<path d="M6 ${y}H50" class="gl"/>`;
    return `<svg viewBox="0 0 56 64" width="56" height="64" aria-hidden="true">
      <rect x="1" y="1" width="54" height="62" rx="9" class="gf"/>
      <rect x="6" y="6" width="44" height="50" rx="4" class="gp"/>
      ${known && h > 0 ? `<rect x="6" y="6" width="44" height="${h}" rx="3" class="gs"/>${slats}<rect x="6" y="${6 + h - 3}" width="44" height="3" rx="1.5" class="gr"/>` : ""}
      ${known ? "" : `<text x="28" y="37" text-anchor="middle" class="gq">?</text>`}
    </svg>`;
  }

  /** The shutters that match the filter (the statuses and device types are about thermostats, so a filter on them hides all shutters). */
  _visibleCovers() {
    const f = this._filter || (this._filter = this._loadFilter());
    return (this._covers || []).filter((c) => this._hass.states[c.entity_id] && this._coverMatches(c.entity_id, f)); // the search and floor filters apply to the shutters, too
  }

  /** One shutter as a card: position, what the automation is doing and open/close buttons. In a room it sits next to the thermostats. */
  _coverCard(c, showArea = true) {
    const id = c.entity_id;
    const badge = { shaded: "cvShaded", vent: "cvVent", manual: "cvManual" };
        const pos = c.position, l = this._loc(id);
        const hasPos = typeof pos === "number";
        const closed = hasPos && Math.round(pos) === 0;
        const times = [c.open_at ? "↑ " + esc(c.open_at) : "", c.sunset_position != null ? "☾ " + Math.round(c.sunset_position) + " %" : "", c.close_at ? "↓ " + esc(c.close_at) : ""].filter(Boolean);
        const noPlan = c.daily !== false && !c.open_at && !c.close_at; // no schedule and no default times: it never opens or closes by the clock
        const stop = ((this._hass.states[id].attributes || {}).supported_features ?? 8) & 8;
        const ico = (d, w = 2.4) => `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
        const btn = (act, label, inner) => `<button class="rbtn" data-cover="${act}" data-id="${esc(id)}" title="${this.t(label)}" aria-label="${this.t(label)}">${inner}</button>`;
    return `<div class="ccard ${c.mode ? "m-" + c.mode : ""}" data-id="${esc(id)}">
          <div class="cgfx">${this._shutterGraphic(pos)}</div>
          <div class="cmain">
            <div class="chead"><h2 title="${esc(this._name(id))}">${esc(this._coverTitle(id))}</h2></div>
            ${showArea && l.areaName && !this._coverTitle(id).toLowerCase().includes(l.areaName.toLowerCase()) ? `<div class="area">${esc(l.areaName)}</div>` : ""}
            <div class="cposrow"><div class="cpos">${hasPos ? Math.round(pos) + " %" : "–"}<small> ${this.t(closed ? "cvStateClosed" : "cvStateOpen")}</small></div>${c.mode && badge[c.mode] ? `<span class="badge ${esc(c.mode)}">${this.t(badge[c.mode])}</span>` : ""}</div>
          </div>
          <div class="cfoot"><span class="ctimes">${times.join(" · ")}${noPlan ? `<span class="noplan" title="${esc(this.t("cvNoPlanHint"))}">${times.length ? " · " : ""}${this.t("cvNoPlan")}</span>` : ""}</span>
            <span class="cbtns">${btn("open_cover", "cvOpen", ico("M6 15l6-6 6 6"))}${stop ? btn("stop_cover", "cvStop", `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>`) : ""}${btn("close_cover", "cvClose", ico("M6 9l6 6 6-6"))}</span></div></div>`;
  }

  /** The shutters of no room (a room's shutters are shown in its room card). */
  _coversSection() {
    const covers = this._visibleCovers().filter((c) => !this._loc(c.entity_id).areaId);
    if (!covers.length) return "";
    const order = this._floorGroups(covers.map((c) => c.entity_id)).flatMap((g) => g.ids);
    const byId = Object.fromEntries(covers.map((c) => [c.entity_id, c]));
    return `<div class="floorwrap"><section class="floor"><h3 class="floorhd"><span>${this.t("cvTitle")}</span><small>${covers.length}</small>
      ${this._workday === undefined ? "" : `<small>${this.t(this._workday ? "workdayToday" : "freeToday")}</small>`}</h3>
      <div class="cards">${order.map((id) => this._coverCard(byId[id])).join("")}</div></section></div>`;
  }

  /** The problems of a room, one line each (the second line of the room card): a thermostat that does not answer, an empty battery, a shutter without a position. */
  _roomIssues(ids) {
    const out = [];
    for (const id of ids) {
      const m = this._managed[id] || {}, st = this._hass.states[id];
      const c = (this._covers || []).find((x) => x.entity_id === id);
      if (c) {
        if (st && typeof c.position !== "number") out.push(this.t("issueCoverPos"));
        continue;
      }
      const name = this._title(id);
      if (m.unreachable) out.push(this.t("issueNoAnswer").replace("{n}", name));
      if (m.battery_low || (m.battery != null && m.battery <= 15)) out.push(this.t("issueBattery").replace("{n}", name).replace("{b}", m.battery != null ? ` (${Math.round(m.battery)} %)` : ""));
    }
    return [...new Set(out)];
  }

  // ---------------------------------------------------------- floors and filter
  /** Area and floor of an entity from Home Assistant's registries (entity area, else device area). */
  _loc(id) {
    const h = this._hass;
    const ent = (h.entities || {})[id];
    let areaId = ent && ent.area_id;
    if (!areaId && ent && ent.device_id) areaId = ((h.devices || {})[ent.device_id] || {}).area_id;
    const area = areaId ? (h.areas || {})[areaId] : null;
    const floor = area && area.floor_id ? (h.floors || {})[area.floor_id] : null;
    return {
      areaId: areaId || "", areaName: (area && area.name) || "",
      floorId: floor ? (floor.floor_id || area.floor_id) : "", floorName: (floor && floor.name) || "",
      level: floor && typeof floor.level === "number" ? floor.level : null,
    };
  }

  /** Group entity ids by floor (by level, then name; "no floor" last), rooms sorted inside a floor. */
  _floorGroups(ids) {
    const groups = new Map();
    for (const id of ids) {
      const l = this._loc(id);
      const key = l.floorId || "__none";
      if (!groups.has(key)) groups.set(key, { key, name: l.floorName || this.t("noFloor"), level: l.level, ids: [] });
      groups.get(key).ids.push(id);
    }
    const out = [...groups.values()];
    out.sort((a, b) => ((a.key === "__none") - (b.key === "__none")) || ((a.level ?? 1e9) - (b.level ?? 1e9)) || a.name.localeCompare(b.name));
    for (const g of out) {
      g.ids.sort((a, b) => this._loc(a).areaName.localeCompare(this._loc(b).areaName) || this._name(a).localeCompare(this._name(b)));
    }
    return out;
  }

  /** Group entity ids by area (by name; "no area" last). */
  _areaGroups(ids) {
    const groups = new Map();
    for (const id of ids) {
      const l = this._loc(id);
      const key = l.areaId || "__none";
      if (!groups.has(key)) groups.set(key, { id: key, name: l.areaName || this.t("noArea"), ids: [] });
      groups.get(key).ids.push(id);
    }
    return [...groups.values()].sort((a, b) => ((a.id === "__none") - (b.id === "__none")) || a.name.localeCompare(b.name));
  }

  /** One chip per room: window icon plus "n open" or "closed"; the tooltip lists every contact. */
  _windowChip(ids) {
    const sensors = [...new Set(ids.flatMap((id) => (this._managed[id] || {}).window_sensors || []))];
    if (!sensors.length) return "";
    const states = sensors.map((sid) => (this._hass.states[sid] || {}).state);
    const tilted = sensors.filter((sid) => (this._winTilted || []).includes(sid)).length;
    const open = sensors.filter((sid, i) => states[i] === "on" && !(this._winTilted || []).includes(sid)).length;
    const title = sensors.map((sid, i) => `${this._name(sid)}: ${(this._winTilted || []).includes(sid) ? this.t("winTilted") : states[i] === "on" ? this.t("contactOpen") : states[i] === "off" ? this.t("contactClosed") : this.t("unavailable")}`).join("\n");
    const icon = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M12 3v18M4 12h16"/></svg>`;
    const text = [open ? `${open} ${this.t("contactOpen")}` : "", tilted ? `${tilted} ${this.t("winTilted")}` : ""].filter(Boolean).join(" · ") || this.t("contactClosed");
    return `<span class="contact ${open ? "open" : tilted ? "tilted" : "closed"}" title="${esc(title)}">${icon}${text}</span>`;
  }

  _loadFilter() {
    const base = { floors: [], area: "", status: "", type: "", text: "" };
    try { return { ...base, ...JSON.parse(localStorage.getItem("climate_assistant_filter") || "{}"), text: "" }; } catch (e) { return base; }
  }

  _saveFilter() {
    try { localStorage.setItem("climate_assistant_filter", JSON.stringify({ floors: this._filter.floors, area: this._filter.area, status: this._filter.status })); } catch (e) { /* ignore */ }
  }

  _filterActive() {
    const f = this._filter || {};
    return !!((f.floors && f.floors.length) || f.area || f.status || f.type || (f.text || "").trim());
  }

  _coverMatches(id, f) {
    const l = this._loc(id);
    if (f.floors.length && !f.floors.includes(l.floorId || "__none")) return false;
    if (f.area && l.areaId !== f.area) return false;
    if (f.status || f.type) return false; // the statuses (heating, window open ...) and the device types are about thermostats
    const q = (f.text || "").trim().toLowerCase();
    return !q || `${this._name(id)} ${this._coverTitle(id)} ${l.areaName} ${l.floorName} ${id}`.toLowerCase().includes(q);
  }

  _matches(s, f) {
    const id = s.entity_id;
    const m = this._managed[id] || {};
    const l = this._loc(id);
    if (f.floors.length && !f.floors.includes(l.floorId || "__none")) return false;
    if (f.area && l.areaId !== f.area) return false;
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const statuses = {
      heating: s.attributes.hvac_action === "heating", window: m.window_open === true, paused: !!m.paused,
      plan_active: m.plan_active === true, plan_inactive: m.plan_active === false, unavailable,
    };
    if (f.status && !statuses[f.status]) return false;
    if (f.type && (m.device_type || "radiator") !== f.type) return false;
    const q = (f.text || "").trim().toLowerCase();
    if (q && !`${this._name(id)} ${l.areaName} ${l.floorName} ${id}`.toLowerCase().includes(q)) return false;
    return true;
  }

  _renderFilters(all) {
    const R = this._root;
    const box = R.querySelector(".filters");
    if (!all.length) { box.innerHTML = ""; this._filterSig = ""; return; }
    const f = this._filter;
    const groups = this._floorGroups(all.map((s) => s.entity_id));
    const hasFloors = groups.some((g) => g.key !== "__none");
    f.floors = f.floors.filter((k) => groups.some((g) => g.key === k)); // forget floors that no longer exist
    const areaMap = new Map();
    for (const s of all) {
      const l = this._loc(s.entity_id);
      if (!l.areaId || (f.floors.length && !f.floors.includes(l.floorId || "__none"))) continue;
      areaMap.set(l.areaId, l.areaName);
    }
    if (f.area && !areaMap.has(f.area)) f.area = "";
    const areas = [...areaMap].sort((a, b) => a[1].localeCompare(b[1]));
    const extra = !!(this._filterOpen || f.area || f.status || f.type);
    const sig = JSON.stringify([groups.map((g) => [g.key, g.name, g.ids.length]), areas, f.floors, f.area, f.status, f.type, this._lang, extra]);
    if (sig === this._filterSig) return;
    if (box.contains(R.activeElement)) return; // keep focus while typing
    this._filterSig = sig;
    const statuses = [["heating", "stHeating"], ["window", "stWindow"], ["paused", "stPaused"], ["plan_active", "stPlanActive"],
      ["plan_inactive", "stPlanInactive"], ["unavailable", "stUnavailable"]];
    box.innerHTML = `
      <div class="frow">
        ${hasFloors ? `<button class="chip ${f.floors.length ? "" : "on"}" data-ffloor="">${this.t("allShort")}</button>
          ${groups.map((g) => `<button class="chip ${f.floors.includes(g.key) ? "on" : ""}" data-ffloor="${esc(g.key)}">${esc(g.name)}</button>`).join("")}` : ""}
        <input type="text" data-ftext placeholder="${this.t("searchDevices")}" value="${esc(f.text)}">
        <button class="chip ${extra ? "on" : ""}" data-ftoggle><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M3 5h18l-7 8.2V19l-4-2v-3.8z"/></svg> ${this.t("filterBtn")}</button>
        <button class="chip" data-freset title="${this.t("resetFilter")}" ${this._filterActive() ? "" : "hidden"}>↺</button>
      </div>
      ${extra ? `<div class="frow">
        ${areas.length ? `<select data-fsel="area"><option value="">${this.t("allAreas")}</option>
          ${areas.map(([id, name]) => `<option value="${esc(id)}" ${f.area === id ? "selected" : ""}>${esc(name)}</option>`).join("")}</select>` : ""}
        <select data-fsel="type"><option value="">${this.t("typeAll")}</option>
          <option value="radiator" ${f.type === "radiator" ? "selected" : ""}>${this.t("typeRadiators")}</option><option value="ac" ${f.type === "ac" ? "selected" : ""}>${this.t("typeAcs")}</option></select>
        <select data-fsel="status"><option value="">${this.t("statusAll")}</option>
          ${statuses.map(([k, l]) => `<option value="${k}" ${f.status === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select>
      </div>` : ""}`;
  }

  _card(s, unit, showArea = true) {
    const a = s.attributes;
    const m = this._managed[s.entity_id] || {};
    const unavailable = s.state === "unavailable" || s.state === "unknown";
    const step = unit === "°F" ? 1 : 0.5; // the buttons always move in half degrees (a device with 0.1 steps would need many clicks)
    const target = m.target ?? a.temperature;
    const mode = m.mode ?? s.state;
    // while a window is open the device holds the window temperature (or is off); the wish comes back afterwards
    const holding = !!m.paused && !this._summer && mode !== "off";
    const modes = a.hvac_modes || [];
    const action = a.hvac_action;
    const presets = a.preset_modes || [];
    const id = s.entity_id;
    const current = m.current ?? a.current_temperature;
    const num = (v) => (typeof v === "number" ? v.toFixed(1) : "–");
    const fmt = (v) => (typeof v === "number" ? `${v.toFixed(1)}${unit}` : "–");
    // icon + percentage in the card's top right corner
    const valveIcon = `<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M6 3h2v18H6zm5 0h2v18h-2zm5 0h2v18h-2z"/><path d="M2 8h3v8H2zm17 0h3v8h-3z"/></svg>`;
    const batteryIcon = (pct) => `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2.5" y="7" width="17" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="20.5" y="10" width="1.6" height="4" rx=".6" fill="currentColor"/><rect x="4.2" y="8.7" width="${Math.max(0, Math.min(100, pct)) * 0.136}" height="6.6" rx="1" fill="currentColor"/></svg>`;
    const isAc = m.device_type === "ac";
    const typeIcon = isAc
      ? `<span class="mini typ ac" title="${esc(this.t("typeAc"))}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M4.9 7l14.2 10M19.1 7 4.9 17"/></svg>${this.t("typeAc")}</span>`
      : `<span class="mini typ" title="${esc(this.t("typeRadiator"))}"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M6 4h2v16H6zm5 0h2v16h-2zm5 0h2v16h-2z"/></svg></span>`;
    const badges = [
      m.device_type ? typeIcon : "",
      m.ac_hold ? `<span class="mini typ" title="${esc(this.t("acHoldTitle"))}">❄ ${this.t("acHoldBadge")}</span>` : "",
      m.device_type === "ac" && m.run_today ? `<span class="mini typ" title="${esc(this.t("acRunTitle"))}">⏱ ${(m.run_today / 60).toFixed(1)} h</span>` : "",
      m.unreachable ? `<span class="mini lowbat" title="${esc(this.t("noAnswerTitle"))}">⚠ ${this.t("noAnswer")}</span>` : "",
      m.humidity != null ? `<span class="mini hum ${m.humidity >= (m.hum_limit || 70) ? "high" : ""}" title="${esc(this.t("humTitle").replace("{h}", Math.round(m.humidity)).replace("{d}", m.dew_point ?? "–"))}${m.humidity >= (m.hum_limit || 70) ? " · " + esc(this.t("humHigh")) : ""}">💧 ${Math.round(m.humidity)} %${m.hum_boost ? ` <b title="${esc(this.t("humBoostBadge"))}">+1</b>` : ""}</span>` : "",
      m.co2 != null ? `<span class="mini co2 ${esc(m.co2_level || "")}" title="${esc(this.t("co2Title").replace("{v}", m.co2).replace("{l}", this.t({ good: "co2Good", mid: "co2Mid", bad: "co2Bad" }[m.co2_level] || "co2Good")))}">CO₂ ${m.co2}</span>` : "",
      m.voc != null ? `<span class="mini voc" title="${esc(this.t("vocTitle").replace("{v}", m.voc).replace("{u}", m.voc_unit || ""))}">VOC ${m.voc}</span>` : "",
      m.vent_info ? this._ventInfo(m.vent_info) : "",
      m.vent_hint ? `<span class="mini vent" title="${esc(this.t(m.vent_reason === "co2" ? "ventCo2Title" : "ventHintTitle"))}">🌬 ${this.t("ventHint")}</span>` : "",
      m.valve != null ? `<span class="mini vt ${m.valve > 0 ? "on" : ""}" title="${this.t("valve")}: ${Math.round(m.valve)} %">${valveIcon}${Math.round(m.valve)} %</span>` : "",
      m.battery != null ? `<span class="mini bat ${m.battery_low ? "low" : ""}" title="${this.t("battery")}: ${Math.round(m.battery)} %">${batteryIcon(m.battery)}${Math.round(m.battery)} %</span>`
        : m.battery_low != null ? `<span class="mini bat ${m.battery_low ? "low" : ""}" title="${this.t("battery")}">${batteryIcon(m.battery_low ? 12 : 100)}${this.t(m.battery_low ? "batteryLow" : "ok")}</span>` : "",
    ].join("");
    this._expanded = this._expanded || this._loadExpanded();
    const expanded = this._expanded.has(id);
    const cardCls = (this._summer ? "summer " : "") + (unavailable ? "unavailable" : m.paused ? "" : action === "heating" ? "heating" : action === "cooling" ? "cooling" : "");
    const badge = unavailable ? `<span class="badge">${this.t("unavailable")}</span>`
      : this._summer ? `<span class="badge summer">☀ ${this.t("summerBadge")}</span>`
      // the room header already shows an open window, so the card only says that the device is paused
      : m.paused ? `<span class="badge warn">${this.t(m.window_open && showArea ? "windowOpen" : "windowPaused")}</span>`
      : action && action !== "off" ? `<span class="badge ${esc(action)}">${esc(this.t(action))}</span>` : "";
    return `
      <div class="card ${cardCls}" data-id="${id}" data-step="${step}">
        <div class="chead"><h2 title="${esc(this._name(id))}">${esc(this._title(id))}</h2>
          <div class="badges">${badges}<button class="exp ${expanded ? "on" : ""}" data-expand="${esc(id)}" aria-expanded="${expanded ? "true" : "false"}" aria-label="${this.t("more")}" title="${this.t("more")}">${expanded ? "▴" : "▾"}</button></div></div>
        ${showArea && this._loc(id).areaName ? `<div class="area">${esc(this._loc(id).areaName)}</div>` : ""}
        <div class="main">
          <div class="currow"><span class="cur">${num(current)}</span>
            <span class="side"><span class="curl">${this.t("current")}</span><span class="unit">${unit}</span></span></div>
          <div class="setpoint ${holding ? "holding" : ""}" ${holding ? `title="${esc(this.t("holdTitle").replace("{temp}", fmt(target)))}"` : ""}>
            <button class="round" aria-label="−" data-step-dir="-1" ${unavailable || target == null || holding ? "disabled" : ""}>−</button>
            <div class="mid"><div class="lbl">${this.t("target")}</div>
              <div class="val">${holding ? (typeof m.window_target === "number" ? fmt(m.window_target) : this.t("off")) : fmt(this._pendingTarget(id, target))}</div></div>
            <button class="round" aria-label="+" data-step-dir="1" ${unavailable || target == null || holding ? "disabled" : ""}>+</button>
          </div>
        </div>
        <div class="row3">
          <div class="modes">
            ${modes.filter((x) => !(x === "off" && this._mustStayOn(s))).map((x) => {
              // the button of the running mode names the plan: the active one, else the assigned one (dashed: outside its time windows)
              const planOn = mode === x && (x === "heat" || isAc), act = m.active_plans || [], own = m.schedules || [];
              const label = !planOn ? this.t(x) : act.length ? esc(act.join(" + ")) : own.length ? esc(own.join(" + ")) : this.t("noHeatPlan");
              const idle = planOn && !act.length && own.length;
              const tip = !planOn ? "" : `title="${esc(idle ? this.t("planOutside") : act.length ? this.t(x) : this.t("noHeatPlan"))}"`;
              return `<button class="chip ${x === "cool" ? "cool" : ""} ${mode === x ? "on" : ""} ${idle ? "idleplan" : ""}" data-mode="${x}" ${unavailable ? "disabled" : ""} ${tip}>${label}</button>`;
            }).join("")}
          </div>
          ${badge}
        </div>
        ${expanded ? `<div class="more">
          ${[["fan_mode", "fan_modes", "fanMode"], ["swing_mode", "swing_modes", "swingMode"], ["swing_horizontal_mode", "swing_horizontal_modes", "swingHMode"]].map(([cur, list, label]) => (a[list] || []).length ? `<select data-ext="${cur}" ${unavailable ? "disabled" : ""}>
            ${a[list].map((p) => `<option value="${esc(p)}" ${a[cur] === p ? "selected" : ""}>${this.t(label)}: ${esc(p)}</option>`).join("")}
          </select>` : "").join("")}
          ${isAc ? "" : `<button class="chip ${m.boost_until ? "on" : ""}" data-boost="1" ${unavailable ? "disabled" : ""} title="${esc(this.t("boostHint"))}">🔥 ${m.boost_until ? this.t("boostUntil").replace("{t}", new Date(m.boost_until * 1000).toLocaleTimeString(this._lang, { hour: "2-digit", minute: "2-digit" })) : this.t("boost")}</button>`}
          ${presets.length ? `<select data-preset ${unavailable ? "disabled" : ""}>
            ${presets.map((p) => `<option value="${esc(p)}" ${a.preset_mode === p ? "selected" : ""}>${this.t("preset")}: ${esc(p)}</option>`).join("")}
          </select>` : ""}
          ${(m.ext_temp != null || m.plan_active != null || this._vacation) ? `<div class="info">
            ${m.ext_temp != null ? `<span>${this.t("extSensor")}: ${fmt(m.ext_temp)}</span>` : ""}
            ${this._vacation ? `<span>${this.t("vacationOn")}</span>` : m.plan_active != null ? `<span>${this.t(m.plan_active ? "planActive" : "planInactive")}${(m.schedules || []).length ? " · " + esc(m.schedules.join(", ")) : ""}</span>` : ""}
          </div>` : ""}
          ${this._deviceChart(id)}
          ${this._deviceDetails(id, m)}
        </div>` : ""}
      </div>`;
  }

  /** List of the other entities of the thermostat's device (battery, valve, signal, settings...). */
  _deviceDetails(id, m) {
    const states = (m.device_entities || []).map((e) => this._hass.states[e]).filter(Boolean);
    if (!states.length) return "";
    const base = this._name(id).toLowerCase();
    const order = { sensor: 1, binary_sensor: 2, number: 3, select: 4, switch: 5 };
    const rank = (st) => (st.attributes.device_class === "battery" ? -2 : st.entity_id === m.valve_source ? -1 : 0);
    const label = (st) => {
      const n = (st.attributes.friendly_name || st.entity_id);
      return n.toLowerCase().startsWith(base) && n.length > base.length ? n.slice(base.length).trim().replace(/^./, (c) => c.toUpperCase()) : n;
    };
    const value = (st) => {
      const v = st.state;
      if (v === "unavailable" || v === "unknown") return this.t("unavailable");
      if (st.entity_id.startsWith("binary_sensor.") && st.attributes.device_class === "battery") return this.t(v === "on" ? "batteryLow" : "ok");
      if (v === "on" || v === "off") return this.t(v === "on" ? "stateOn" : "stateOff");
      const num = Number(v);
      const text = v !== "" && !Number.isNaN(num) ? String(Math.round(num * 10) / 10) : v;
      return st.attributes.unit_of_measurement ? `${text} ${st.attributes.unit_of_measurement}` : text;
    };
    states.sort((a, b) => rank(a) - rank(b) || (order[a.entity_id.split(".")[0]] || 9) - (order[b.entity_id.split(".")[0]] || 9)
      || label(a).localeCompare(label(b)));
    return `<div class="dd"><div class="ddtitle">${this.t("deviceData")} · ${states.length}</div>
      <div class="ddrows">${states.map((st) => `<button class="ddrow ${st.attributes.device_class === "battery" && m.battery_low ? "low" : ""}" data-more="${esc(st.entity_id)}" title="${esc(st.entity_id)}">
        <span class="k">${esc(label(st))}</span><span class="v">${esc(value(st))}</span></button>`).join("")}</div></div>`;
  }
  };
}
