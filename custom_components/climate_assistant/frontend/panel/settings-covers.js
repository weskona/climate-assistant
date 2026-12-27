// Panel part "settings-covers": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // -------- shutters: list on the left, settings of the selected shutter on the right
  _coverIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("cover.") && !(id in (this._draft.awnings || {})) && (!this._isAwning(id) || id in (this._draft.covers || {})));
    for (const id of Object.keys(this._draft.covers || {})) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  _setCovers() {
    const d = this._draft;
    const ids = this._coverIds();
    if (!ids.length) return `<div class="scard"><div class="sub">${this.t("cvNone")}</div></div>`;
    if (!this._selCover || !ids.includes(this._selCover)) this._selCover = Object.keys(d.covers).find((id) => ids.includes(id)) || ids[0];
    const groups = this._floorGroups(ids);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = groups.map((g) => `<div class="lgroup">${showFloors ? `<div class="listhd">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const l = this._loc(id);
      const on = id in d.covers;
      return `<div class="mrow ${id === this._selCover ? "sel" : ""} ${on ? "" : "off"}" data-name="${esc(`${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase())}">
        <label class="ck"><input type="checkbox" data-cover-toggle="${esc(id)}" ${on ? "checked" : ""}></label>
        <button class="mname" data-sel-cover="${esc(id)}"><span>${esc(this._name(id))}</span><small>${esc(l.areaName || id)}</small></button></div>`;
    }).join("")}</div>`).join("");
    return `<div class="md">
      <div class="mlist"><div class="msearch"><input type="text" class="flt" placeholder="${this.t("filter")}"></div><div class="list">${list}</div></div>
      <div class="mdetail">${this._coverDetail(this._selCover)}</div></div>`;
  }

  /** An awning is a cover of the device class "awning" (it is not offered as a shutter unless it is one already). */
  _isAwning(id) {
    return ((this._hass.states[id] || {}).attributes || {}).device_class === "awning";
  }

  _awningIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("cover.") && this._isAwning(id) && !(id in (this._draft.covers || {})));
    for (const id of Object.keys(this._draft.awnings || {})) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  /** One awning in the room: switch it on, then wind and rain protection and the sun rules. Optional; nothing is controlled while it is off. */
  _awningDetail(id) {
    const aw = this._draft.awnings || {};
    const l = this._loc(id);
    const head = `<div class="dhead"><h3>${esc(this._name(id))}<small>${l.areaName ? esc(l.areaName) + " · " : ""}${esc(id)}</small></h3>
      <label class="row"><input type="checkbox" data-awning-toggle="${esc(id)}" ${id in aw ? "checked" : ""}> ${this.t("awOn")}</label></div>`;
    if (!(id in aw)) return `${head}<div class="sub">${this.t("awHint")}</div>`;
    const states = this._hass.states;
    const sensors = Object.keys(states).filter((x) => x.startsWith("sensor.")).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const rain = Object.keys(states).filter((x) => x.startsWith("binary_sensor.") || x.startsWith("sensor.")).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const c = aw[id] || {};
    const pick = (key, list, label) => {
      const cur = c[key] || "";
      const opts = cur && !list.includes(cur) ? [...list, cur] : list;
      return `<label class="in"><span>${label}</span><select data-bind="awnings/${esc(id)}/${key}"><option value="">${this.t("none")}</option>
        ${opts.map((x) => `<option value="${esc(x)}" ${cur === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select></label>`;
    };
    const n = (label, key, o) => this._numIn(label, `awnings/${esc(id)}/${key}`, c[key], o);
    return `${head}<div class="sub">${this.t("awHint")}</div>
      <div class="sec"><h4>${this.t("awWind")}</h4>${pick("wind_sensor", sensors, this.t("awWindSensor"))}
        <div class="in2" style="margin-top:8px">${n(this.t("awWindLimit"), "wind_limit", { min: 1, max: 200, step: 1, unit: "km/h", placeholder: "40" })}
          ${n(this.t("awWindDuration"), "wind_duration", { min: 0, max: 60, step: 0.5, unit: "min", placeholder: "1" })}
          ${n(this.t("awHold"), "wind_hold", { type: "int", min: 0, max: 1440, step: 5, unit: "min", placeholder: "30" })}</div></div>
      <div class="sec"><h4>${this.t("awRain")}</h4>${pick("rain_sensor", rain, this.t("awRainSensor"))}
        <div class="in2" style="margin-top:8px">${n(this.t("awRainThr"), "rain_threshold", { min: 0, max: 100000, step: 0.1, unit: "", placeholder: "–" })}
          ${n(this.t("awHold"), "rain_hold", { type: "int", min: 0, max: 1440, step: 5, unit: "min", placeholder: "30" })}</div></div>
      <div class="sec"><h4>${this.t("awSun")}</h4>
        <div class="in2">${n(this.t("awAzimuth"), "azimuth", { min: 0, max: 360, step: 5, unit: "°", placeholder: "180" })}
          ${n(this.t("awRange"), "range", { type: "int", min: 0, max: 180, step: 5, unit: "°", placeholder: "80" })}
          ${n(this.t("awElevation"), "min_elevation", { min: 0, max: 90, step: 1, unit: "°", placeholder: "20" })}</div>
        <div class="in2" style="margin-top:8px">${n(this.t("awOutdoorMin"), "min_outdoor", { min: -30, max: 50, step: 1, placeholder: "18" })}
          ${n(this.t("awSunDelay"), "sun_delay", { type: "int", min: 0, max: 240, step: 1, unit: "min", placeholder: "5" })}
          ${n(this.t("awRetractDelay"), "retract_delay", { type: "int", min: 0, max: 240, step: 1, unit: "min", placeholder: "15" })}</div>
        <div style="margin-top:8px">${pick("lux_sensor", sensors, this.t("awLux"))}${pick("indoor_sensor", sensors, this.t("awIndoor"))}</div>
        <div class="in2" style="margin-top:8px">${n(this.t("awLuxMin"), "lux_min", { min: 0, max: 200000, step: 1000, unit: "lx", placeholder: "20000" })}
          ${n(this.t("awIndoorMin"), "indoor_min", { min: 0, max: 40, step: 0.5, placeholder: "24" })}
          ${n(this.t("awManualPause"), "manual_pause", { type: "int", min: 0, max: 1440, step: 5, unit: "min", placeholder: "120" })}</div>
        <div class="in2" style="margin-top:8px">${n(this.t("awOutPos"), "out_position", { type: "int", min: 0, max: 100, step: 5, unit: "%", placeholder: "100" })}
          ${n(this.t("awInPos"), "in_position", { type: "int", min: 0, max: 100, step: 5, unit: "%", placeholder: "0" })}</div></div>`;
  }

  _coverDetail(id) {
    const d = this._draft;
    const on = id in d.covers;
    const l = this._loc(id);
    const head = `<div class="dhead"><h3>${esc(this._name(id))}<small>${l.areaName ? esc(l.areaName) + " · " : ""}${esc(id)}</small></h3>
      ${on ? "" : `<button class="chip save" data-cover-toggle="${esc(id)}" data-on="1">+ ${this.t("cvOn")}</button>`}</div>`;
    if (!on) return `${head}<div class="sub">${this.t("cvOff")}</div>`;
    const cfg = d.covers[id] || {};
    const bind = (k) => `covers/${esc(id)}/${k}`;
    const contacts = cfg.contacts || [];
    const binary = Object.keys(this._hass.states).filter((x) => x.startsWith("binary_sensor.") && !contacts.includes(x));
    const isContact = (x) => ["window", "door", "opening", "garage_door"].includes(this._hass.states[x].attributes.device_class);
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const opt = (x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`;
    const n = (label, key, o) => this._numIn(label, bind(key), cfg[key], o);
    return `${head}<div class="dgrid">
      <div class="sec" style="grid-column:1/-1"><label class="in"><span>${this.t("copyFrom")}</span><select data-copy-cover="${esc(id)}"><option value="">${this.t("copyPick")}</option>
        ${Object.keys(d.covers || {}).filter((x) => x !== id && this._hass.states[x]).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
        <div class="sub">${this.t("copyCoverHint")}</div></div>
      <div class="sec"><h4>${this.t("cvShading")}</h4>
        ${(() => { this._sunAuto = this._sunSides(cfg.azimuth, cfg.min_elevation); return ""; })()}
        <div class="inrow">${this._azimuthIn(this.t("cvAzimuth"), bind("azimuth"), cfg.azimuth)}${this._degIn(this.t("cvLeft"), bind("azimuth_left"), cfg.azimuth_left, { min: 0, max: 180, int: true, placeholder: `${this._sunAuto[0]}°` })}${this._degIn(this.t("cvRight"), bind("azimuth_right"), cfg.azimuth_right, { min: 0, max: 180, int: true, placeholder: `${this._sunAuto[1]}°` })}</div>
        <div class="azdiag">${this._azimuthDiagram(cfg.azimuth, cfg.azimuth_left, cfg.azimuth_right, cfg.min_elevation)}</div>
        <div class="sub" style="margin:2px 0 8px">${this.t("cvAngleHint")}</div>
        <div class="in2">${this._degIn(this.t("cvElevation"), bind("min_elevation"), cfg.min_elevation, { min: 0, max: 60, placeholder: "10°" })}${this._posIn(this.t("cvShadePos"), bind("shade_position"), cfg.shade_position, 30)}</div></div>
      <div class="sec"><h4>${this.t("cvTvTitle")}</h4>
        <div class="sub" style="margin:0 0 8px">${this.t("cvTvHint")}</div>
        <span class="lbl">${this.t("cvTvEntity")}</span>
        <select data-bind="${bind("tv_entity")}" data-rerender="1"><option value="">${this.t("none")}</option>
          ${this._tvEntities(cfg.tv_entity).map((x) => `<option value="${esc(x)}" ${cfg.tv_entity === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${cfg.tv_entity ? `<div class="inrow" style="margin-top:8px">${this._degIn(this.t("cvTvFrom"), bind("tv_from"), cfg.tv_from, { min: 0, max: 360, int: true, placeholder: "°" })}${this._degIn(this.t("cvTvTo"), bind("tv_to"), cfg.tv_to, { min: 0, max: 360, int: true, placeholder: "°" })}</div>
        <div class="in2" style="margin-top:8px">${this._posIn(this.t("cvTvPos"), bind("tv_position"), cfg.tv_position)}
          ${cfg.tv_entity.startsWith("sensor.") ? this._numIn(this.t("cvTvPower"), bind("tv_power_min"), cfg.tv_power_min, { type: "float", min: 0, max: 5000, step: 5, unit: "W", placeholder: "20" }) : ""}</div>` : ""}</div>
      <div class="sec"><h4>${this.t("cvVentTitle")}</h4>
        <div class="in2">${this._posIn(this.t("cvVentPos"), bind("vent_position"), cfg.vent_position)}</div>
        <div class="sub">${this.t("cvVentHint")}</div>
        <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-rerender="1" data-bind="${bind("no_contacts")}" ${cfg.no_contacts ? "checked" : ""}> ${this.t("cvNoContacts")}</label>
        ${cfg.no_contacts ? `<div class="sub">${this.t("cvNoContactsHint")}</div>` : `<span class="lbl" style="margin-top:8px">${this.t("cvContacts")}</span>
        <div class="chips">${contacts.map((x) => `<span class="tag">${esc(this._name(x))}<button data-rm-cover-contact="${esc(id)}" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-cover-contact="${esc(id)}"><option value="">${this.t("addContact")}</option>
          ${binary.filter(isContact).sort(sortName).map(opt).join("")}
          ${this._tiltSensors(contacts).length ? `<optgroup label="${this.t("tiltGroup")}">${this._tiltSensors(contacts).sort(sortName).map(opt).join("")}</optgroup>` : ""}
          <optgroup label="…">${binary.filter((x) => !isContact(x)).sort(sortName).map(opt).join("")}</optgroup></select>
        <div class="sub">${this.t("cvContactsHint")}</div>`}
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("lockout_guard")}" ${cfg.lockout_guard ? "checked" : ""}> ${this.t("cvLockout")}</label>
        <div class="sub">${this.t("cvLockoutHint")}</div>
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("lift_on_open")}" ${cfg.lift_on_open ? "checked" : ""}> ${this.t("cvLift")}</label>
        <div class="sub">${this.t("cvLiftHint")}</div></div>
      <div class="sec"><h4>${this.t("cvDaily")}</h4>
        <label class="row"><input type="checkbox" data-type="bool" data-bind="${bind("daily")}" ${cfg.daily !== false ? "checked" : ""}> ${this.t("cvDailyOn")}</label>
        ${cfg.daily !== false ? `<div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("cvOpenMode")}</span><select data-bind="${bind("open_mode")}" data-pk="0" data-rerender="1">
            ${[["", "cvModeTime"], ["sunrise", "cvModeSunrise"], ["before_sunrise", "cvModeBeforeSunrise"], ["never", "cvModeNever"]].map(([v, l]) => `<option value="${v}" ${(cfg.open_mode || "") === v ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
          <label class="in"><span>${this.t("cvCloseMode")}</span><select data-bind="${bind("close_mode")}" data-pk="0">
            ${[["", "cvModeTime"], ["sunset", "cvModeSunset"], ["sunset_late", "cvModeSunsetLate"]].map(([v, l]) => `<option value="${v}" ${(cfg.close_mode || "") === v ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label></div>
          ${cfg.open_mode === "sunrise" ? `<div class="in2" style="margin-top:6px">${this._posIn(this.t("cvDarkPos"), bind("dark_position"), cfg.dark_position)}</div><div class="sub">${this.t("cvDarkHint")}</div>` : ""}
          <div class="in2" style="margin-top:6px">${this._numIn(this.t("cvSunriseOffset"), bind("sunrise_offset"), cfg.sunrise_offset, { type: "int", min: -180, max: 180, step: 5, unit: "min", placeholder: String(((this._draft.cover_settings || {}).sunrise_offset) ?? 0) })}
            ${this._numIn(this.t("cvSunsetOffset"), bind("sunset_offset"), cfg.sunset_offset, { type: "int", min: -180, max: 180, step: 5, unit: "min", placeholder: String(((this._draft.cover_settings || {}).sunset_offset) ?? 0) })}</div>
          <div class="sub">${this.t("cvSunHint")}</div>
          <label class="row"><input type="checkbox" data-type="bool" data-rerender="1" data-bind="${bind("sunset_follow")}" ${cfg.sunset_follow ? "checked" : ""}> ${this.t("cvSunsetOn")}</label>
          ${cfg.sunset_follow ? `<div class="in2" style="margin-top:6px">${this._posIn(this.t("cvSunsetPos"), bind("sunset_position"), cfg.sunset_position)}</div><div class="sub">${this.t("cvSunsetHint")}</div>` : ""}` : ""}
        <div class="sub">${this.t("cvDailyHint")}</div>
        ${cfg.daily !== false ? `<label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("vacation_open")}" ${cfg.vacation_open ? "checked" : ""}> ${this.t("cvVacOpen")}</label>
        <div class="sub">${this.t("cvVacOpenHint")}</div>
        <div class="in2" style="margin-top:6px">${this._numIn(this.t("cvVacJitter"), bind("vacation_jitter"), cfg.vacation_jitter, { type: "int", min: 0, max: 120, step: 5, unit: "min", placeholder: "0" })}</div>
        <div class="sub">${this.t("cvVacJitterHint")}</div>` : ""}</div>
    </div>`;
  }

  /** The weather entities (their forecast gives the high of the day). */
  _weatherEntities(current) {
    const ids = Object.keys(this._hass.states).filter((x) => x.startsWith("weather."));
    if (current && !ids.includes(current)) ids.push(current);
    return ids.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  /** What can tell that the TV is on: media players, switches and power sensors. */
  _tvEntities(current) {
    const st = this._hass.states;
    const ids = Object.keys(st).filter((x) => x.startsWith("media_player.") || x.startsWith("switch.") || (x.startsWith("sensor.") && st[x].attributes.device_class === "power"));
    if (current && !ids.includes(current)) ids.push(current);
    return ids.sort((a, b) => (a.startsWith("media_player.") ? 0 : 1) - (b.startsWith("media_player.") ? 0 : 1) || this._name(a).localeCompare(this._name(b)));
  }

  _posIn(label, bind, value, fallback = "") {
    const unit = this.t("cvUnitOpen"); // positions are always Home Assistant's: 0 = closed, 100 = fully open
    const sh = (v) => (v === "" || v === undefined || v === null ? "" : `${Number(v)} ${unit}`);
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="numeric" data-type="pos" data-bind="${bind}"
      value="${esc(sh(value))}" placeholder="${esc(sh(fallback) || "–")}"></div></label>`;
  }

  /** Contacts the way the integration finds them: binary sensors of the window/door classes, and the tilt angles
   *  (degrees, or named like a tilt sensor) on the same device. A tilt sensor without such a device is no contact. */
  _contactModel() {
    const h = this._hass, ent = h.entities || {};
    const classes = ["window", "door", "opening", "garage_door"];
    const primary = Object.keys(h.states).filter((id) => id.startsWith("binary_sensor.") && classes.includes(h.states[id].attributes.device_class));
    const byDevice = {};
    for (const id of primary) { const dev = (ent[id] || {}).device_id; if (dev) (byDevice[dev] = byDevice[dev] || []).push(id); }
    const tiltOf = {}, tiltIds = new Set();
    for (const id of Object.keys(h.states)) {
      if (!(id.startsWith("sensor.") || id.startsWith("number."))) continue;
      const dev = (ent[id] || {}).device_id;
      if (!dev || !byDevice[dev]) continue;
      const st = h.states[id];
      if (st.attributes.unit_of_measurement === "°" || /tilt|neigung|kipp|winkel/i.test(`${id} ${st.attributes.friendly_name || ""}`)) {
        (tiltOf[byDevice[dev][0]] = tiltOf[byDevice[dev][0]] || []).push(id);
        tiltIds.add(id);
      }
    }
    return { primary, tiltOf, tiltIds };
  }

  /** The tilt sensors that belong to window contact devices. */
  _tiltSensors(exclude = []) {
    return [...this._contactModel().tiltIds].filter((id) => !exclude.includes(id));
  }

  /** Compass points: 16 directions, 22.5 degrees apart (German uses O for east). */
  _compassPoints() {
    return this._lang === "de"
      ? ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]
      : ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  }

  _compassName(deg) { return this._compassPoints()[Math.round(deg / 22.5) % 16]; }

  /** Understands what a phone compass shows: "225", "225°", "225° SW", "SW", "Südwest"... Returns degrees, "" for empty or null if invalid. */
  _parseAzimuth(text) {
    const t = String(text ?? "").trim();
    if (!t) return "";
    const num = t.match(/-?\d+(?:[.,]\d+)?/);
    if (num) {
      const v = parseFloat(num[0].replace(",", "."));
      return Number.isFinite(v) ? Math.round((((v % 360) + 360) % 360) * 10) / 10 : null;
    }
    const key = t.toUpperCase().replace(/Ü/g, "UE").replace(/Ä/g, "AE").replace(/Ö/g, "OE").replace(/ß/g, "SS").replace(/[^A-Z]/g, "");
    const words = { NORD: 0, NORDEN: 0, NORTH: 0, NORDOST: 45, NORDOSTEN: 45, NORTHEAST: 45, OST: 90, OSTEN: 90, EAST: 90, SUEDOST: 135, SUEDOSTEN: 135, SOUTHEAST: 135,
      SUED: 180, SUEDEN: 180, SUD: 180, SOUTH: 180, SUEDWEST: 225, SUEDWESTEN: 225, SOUTHWEST: 225, WEST: 270, WESTEN: 270, NORDWEST: 315, NORDWESTEN: 315, NORTHWEST: 315 };
    if (key in words) return words[key];
    for (const list of [this._compassPoints(), ["N", "NNO", "NO", "ONO", "O", "OSO", "SO", "SSO", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"], ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"]]) {
      const i = list.indexOf(key);
      if (i >= 0) return i * 22.5;
    }
    return null;
  }

  /** Explains the shading angles: top view (window direction and the sun range left/right) and side view (minimum sun height). */
  /**
   * How far left and right of a window direction the sun can stand in front of it at this location: over the whole year the
   * sun is above `minElev` only on some compass bearings (at 52 degrees north it never gets far north of north-east). With the
   * whole half in front of the window (90 degrees to each side) as the limit. Returns [left, right] in degrees.
   */
  /** Recommended minimum outdoor temperature for shading: 18 degrees around 50 N, a little warmer further south, cooler further north (a rule of thumb). */
  _recommendedOutdoorMin() {
    const lat = this._hass && this._hass.config && this._hass.config.latitude;
    if (typeof lat !== "number") return 18;
    return Math.round(Math.max(14, Math.min(22, 18 + (50 - Math.abs(lat)) * 0.15)));
  }

  /** Colour of a rating from 0 (good) to 1 (bad): green, through yellow, to red, with no hard edges. */
  _scoreColor(score) {
    const k = Math.max(0, Math.min(1, score));
    const stops = [[0, [52, 211, 153]], [0.5, [250, 204, 21]], [1, [239, 68, 68]]];
    for (let i = 1; i < stops.length; i++) {
      if (k <= stops[i][0]) {
        const [a, ca] = stops[i - 1], [b, cb] = stops[i], f = (k - a) / (b - a);
        return `rgb(${ca.map((c, n) => Math.round(c + (cb[n] - c) * f)).join(",")})`;
      }
    }
    return "rgb(239,68,68)";
  }

  /** A value between lo (good, 0) and hi (bad, 1), in between smooth. */
  _score(value, lo, hi) { return value == null || !Number.isFinite(Number(value)) ? null : Math.max(0, Math.min(1, (Number(value) - lo) / (hi - lo))); }

  _sunSides(azimuth, minElev) {
    const lat = this._hass && this._hass.config && this._hass.config.latitude;
    if (typeof azimuth !== "number" || typeof lat !== "number") return [90, 90];
    const rad = Math.PI / 180, phi = lat * rad, e = (Number.isFinite(Number(minElev)) ? Number(minElev) : 10) * rad;
    let left = 0, right = 0;
    for (let k = 0; k <= 40; k++) { // the declination of the sun over the year: -23.44 .. +23.44 degrees
      const dec = (-23.44 + (46.88 * k) / 40) * rad;
      for (let h = 0; h < 360; h += 1) { // the hour angle: the sun's way over the day
        const H = (h - 180) * rad;
        if (Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) < e) continue;
        const a = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / rad + 180 + 360) % 360;
        const off = ((a - azimuth + 540) % 360) - 180;
        if (off >= -90 && off <= 90) { if (off < 0) left = Math.max(left, -off); else right = Math.max(right, off); }
      }
    }
    return [Math.round(left), Math.round(right)];
  }

  _azimuthDiagram(azimuth, left, right, elevation) {
    const has = typeof azimuth === "number";
    const auto = this._sunSides(azimuth, elevation);
    const deg = (v, dflt) => (v === "" || v === undefined || v === null || !Number.isFinite(Number(v)) ? dflt : Math.max(0, Math.min(180, Number(v))));
    const lf = deg(left, auto[0]), rt = deg(right, auto[1]);
    const el = Math.max(0, Math.min(60, Number(elevation ?? 10)));
    const rad = (deg) => (deg * Math.PI) / 180;
    // top view: 0 degrees = north = up, clockwise
    const cx = 86, cy = 88, r = 56;
    const pt = (deg, len) => [(cx + len * Math.sin(rad(deg))).toFixed(1), (cy - len * Math.cos(rad(deg))).toFixed(1)];
    const dirs = this._lang === "de" ? ["N", "O", "S", "W"] : ["N", "E", "S", "W"];
    let top = `<circle class="rose" cx="${cx}" cy="${cy}" r="${r}"/><path class="rose" d="M${cx} ${cy - r - 4}V${cy + r + 4}M${cx - r - 4} ${cy}H${cx + r + 4}"/>
      <text x="${cx}" y="${cy - r - 9}" text-anchor="middle">${dirs[0]}</text><text x="${cx + r + 10}" y="${cy + 3}" text-anchor="middle">${dirs[1]}</text>
      <text x="${cx}" y="${cy + r + 17}" text-anchor="middle">${dirs[2]}</text><text x="${cx - r - 10}" y="${cy + 3}" text-anchor="middle">${dirs[3]}</text>`;
    if (has) {
      const a0 = azimuth - lf, a1 = azimuth + rt, span = lf + rt;
      const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
      if (span >= 360) top += `<circle class="sun" cx="${cx}" cy="${cy}" r="${r}"/>`;
      else if (span > 0) top += `<path class="sun" d="M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 ${span > 180 ? 1 : 0} 1 ${x1} ${y1}Z"/>`;
      const [wx0, wy0] = pt(azimuth - 9, r + 1), [wx1, wy1] = pt(azimuth + 9, r + 1), [tx, ty] = pt(azimuth, r - 4);
      // the compass values of the two edges of the fan: beside each edge, the text running away from the fan
      if (span < 360) {
        const norm = (a) => Math.round(((a % 360) + 360) % 360);
        const label = (angle, away, text) => {
          // away = the direction along the rim that leads out of the fan (counterclockwise for the left edge, clockwise for the right one)
          const dx = away * Math.cos(rad(angle)), dy = away * Math.sin(rad(angle));
          const [px, py] = pt(angle, r - 14);
          // the text runs away from the fan; if it would run mostly up or down, it runs towards the middle of the compass instead
          const anchor = Math.abs(dx) > 0.5 ? (dx > 0 ? "start" : "end") : (Number(px) < cx ? "start" : "end");
          return `<text class="edge" x="${(Number(px) + dx * 7).toFixed(1)}" y="${(Number(py) + dy * 7 + 3).toFixed(1)}" text-anchor="${anchor}">${text}</text>`;
        };
        top += label(a0, -1, `L ${norm(a0)}°`) + label(a1, 1, `R ${norm(a1)}°`);
      }
      top += `<line class="dir" x1="${cx}" y1="${cy}" x2="${tx}" y2="${ty}"/><path class="win" d="M${wx0} ${wy0}A${r + 1} ${r + 1} 0 0 1 ${wx1} ${wy1}"/>
        <circle class="house" cx="${cx}" cy="${cy}" r="5"/>`;
    }
    // side view: wall on the left, the sun comes from the right; the shaded wedge is "high enough"
    const ox = 214, oy = 132, len = 74;
    const [ex, ey] = [(ox + len * Math.cos(rad(el))).toFixed(1), (oy - len * Math.sin(rad(el))).toFixed(1)];
    const side = `<line class="rose" x1="${ox - 18}" y1="${oy}" x2="${ox + len + 10}" y2="${oy}"/>
      <path class="sun" d="M${ox} ${oy}L${ex} ${ey}A${len} ${len} 0 0 0 ${ox} ${oy - len}Z"/>
      <line class="dir" x1="${ox}" y1="${oy}" x2="${ex}" y2="${ey}" stroke-dasharray="4 3"/>
      <rect class="house" x="${ox - 14}" y="${oy - 74}" width="14" height="74"/><line class="win" x1="${ox}" y1="${oy - 62}" x2="${ox}" y2="${oy - 22}"/>
      <text x="${(Number(ex) + 6).toFixed(1)}" y="${(Number(ey) + 3).toFixed(1)}">${el}°</text><text x="${ox + len - 8}" y="${oy + 16}" text-anchor="middle">${this.t("diagEl")}</text>`;
    const caption = has ? `${this.t("diagWindow")} ${azimuth}° (${this._compassName(azimuth)}) · ${this.t("diagAz")} ${this.t("diagLeft")} ${lf}° / ${this.t("diagRight")} ${rt}° · ${this.t("diagEl")} ≥ ${el}°` : this.t("diagNone");
    return `<svg viewBox="0 0 330 168" role="img" aria-label="${esc(caption)}"><title>${esc(caption)}</title>
      <text x="4" y="12" class="cap">${this.t("diagTop")}</text><text x="${ox - 18}" y="12" class="cap">${this.t("diagSide")}</text>${top}${side}</svg>
      <div class="cap2">${esc(caption)}</div>`;
  }

  _updateAzDiagram() {
    const box = this._root.querySelector(".azdiag");
    const cfg = (this._draft && this._draft.covers && this._draft.covers[this._selCover]) || null;
    if (box && cfg) box.innerHTML = this._azimuthDiagram(cfg.azimuth, cfg.azimuth_left, cfg.azimuth_right, cfg.min_elevation);
  }

  /** A number of degrees shown with its unit ("45°"); it accepts input with or without the sign. */
  _degIn(label, bind, value, { min = 0, max = 360, int = false, placeholder = "", unit = "°", sep = "" } = {}) {
    const has = typeof value === "number" && Number.isFinite(value);
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="decimal" data-type="deg" data-min="${min}" data-max="${max}" ${int ? "data-int" : ""}
      data-bind="${bind}" value="${has ? esc(`${value}${sep}${unit}`) : ""}" placeholder="${esc(placeholder)}"></div></label>`;
  }

  /** The window's direction: free text (what the phone compass shows) plus a pick list of compass points. */
  _azimuthIn(label, bind, value) {
    const has = typeof value === "number";
    return `<label class="in"><span>${label}</span><div class="inw"><input type="text" inputmode="decimal" data-type="azimuth" data-bind="${bind}"
      value="${has ? esc(`${value}° ${this._compassName(value)}`) : ""}" placeholder="180° S"></div></label>`;
  }

  /** What the shutters take from the weather: outdoor temperature, early shading on a hot day, brightness. Shown in the weather section. */
  _coverWeather() {
    const cs = this._draft.cover_settings || {};
    const lux = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "illuminance")
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    if (cs.lux_sensor && !lux.includes(cs.lux_sensor)) lux.push(cs.lux_sensor);
    const ent = this._hass.entities || {};
    const ownDevices = new Set([...(this._draft.entities || []), ...Object.keys(this._draft.covers || {})].map((id) => (ent[id] || {}).device_id).filter(Boolean));
    const outdoor = Object.keys(this._hass.states).filter((x) => x.startsWith("weather.")
      || (x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature" && !ownDevices.has((ent[x] || {}).device_id)))
      .sort((a, b) => (a.startsWith("weather.") ? 0 : 1) - (b.startsWith("weather.") ? 0 : 1) || this._name(a).localeCompare(this._name(b)));
    if (cs.outdoor_sensor && !outdoor.includes(cs.outdoor_sensor)) outdoor.push(cs.outdoor_sensor);
    const n = (label, key, o) => this._numIn(label, `cover_settings/${key}`, cs[key], o);
    return `<div class="scard"><h3>${this.t("cvWeatherTitle")}</h3>
      <span class="lbl" style="margin-top:14px">${this.t("cvOutdoor")}</span>
      <select data-bind="cover_settings/outdoor_sensor"><option value="">${this.t("none")}</option>
        ${outdoor.map((x) => `<option value="${esc(x)}" ${cs.outdoor_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
      <div class="in2" style="margin-top:8px">${n(this.t("cvOutdoorMin"), "outdoor_min", { min: -30, max: 50, step: 1, placeholder: String(this._recommendedOutdoorMin()) })}</div>
      <div class="sub">${this.t("cvOutdoorHint")}</div>
      <span class="lbl" style="margin-top:14px">${this.t("cvFcWeather")}</span>
      <select data-bind="cover_settings/forecast_weather"><option value="">${this.t("cvFcWeatherDefault")}</option>
        ${this._weatherEntities(cs.forecast_weather).map((x) => `<option value="${esc(x)}" ${cs.forecast_weather === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
      <div class="in2" style="margin-top:8px">${n(this.t("cvFcHigh"), "forecast_high", { min: -30, max: 60, step: 1, unit: "°C", placeholder: "—" })}
        ${n(this.t("cvFcOutdoor"), "forecast_outdoor_min", { min: -30, max: 50, step: 1, unit: "°C", placeholder: "18" })}</div>
      <label class="in" style="margin-top:8px"><span>${this.t("cvFcFrom")}</span><input type="time" data-bind="cover_settings/forecast_from" value="${esc(cs.forecast_from || "")}" placeholder="10:00"></label>
      <div class="sub">${this.t("cvFcHint")}</div>
      <span class="lbl" style="margin-top:14px">${this.t("cvLux")}</span>
      <select data-bind="cover_settings/lux_sensor"><option value="">${this.t("none")}</option>
        ${lux.map((x) => `<option value="${esc(x)}" ${cs.lux_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
      <div class="in2" style="margin-top:8px">${n(this.t("cvLuxThr"), "lux_threshold", { min: 0, max: 200000, step: 1000, unit: "lx", placeholder: "20000" })}</div></div>`;
  }

  /** Time input with a small label; the label shows the default time if there is one. */
  _coverGeneral() {
    const cs = this._draft.cover_settings || {};
    const n = (label, key, o) => this._numIn(label, `cover_settings/${key}`, cs[key], o);
    return `<div class="sec" style="margin-top:14px"><h4>${this.t("cvGeneral")}</h4>
      <div class="sub" style="margin:0 0 12px">${this.t("cvShadeHow")}</div>
      <div class="in2" style="margin-top:8px">${n(this.t("cvShadeDelay"), "shade_delay", { type: "int", min: 0, max: 120, step: 1, unit: "", placeholder: "5" })}</div>
      <div class="in2" style="margin-top:8px">${n(this.t("cvOpenDelay"), "open_delay", { type: "int", min: 0, max: 240, step: 1, unit: "", placeholder: "15" })}
        ${n(this.t("cvManualPause"), "manual_pause", { type: "int", min: 0, max: 1440, step: 5, unit: "", placeholder: "60" })}</div>
      <div class="in2" style="margin-top:8px">${n(this.t("cvSunriseOffset"), "sunrise_offset", { type: "int", min: -180, max: 180, step: 5, unit: "min", placeholder: "0" })}
        ${n(this.t("cvSunsetOffset"), "sunset_offset", { type: "int", min: -180, max: 180, step: 5, unit: "min", placeholder: "0" })}</div>
      <div class="sub">${this.t("cvGeneralHint")}</div></div>`;
  }

  // -------- windows: settings and all contacts with their state and what reacts to them
  /** Window/door contacts and tilt sensors (plus every contact that is configured somewhere). */
  _windowContacts() {
    const h = this._hass, d = this._draft || this._config || {};
    const model = this._contactModel();
    const ids = new Set(model.primary.filter((id) => this._loc(id).areaId)); // without an area a contact is not found automatically
    for (const c of Object.values(d.devices || {})) for (const id of c.window_sensors || []) ids.add(id);
    for (const c of Object.values(d.covers || {})) for (const id of c.contacts || []) ids.add(id);
    return [...ids].filter((id) => h.states[id] && !model.tiltIds.has(id)); // tilt angles are shown with their contact
  }

  /** Open/tilted/closed for a contact: its own state, or tilted if one of the tilt angles of its device is above the threshold. */
  _contactState(id) {
    const threshold = Number((this._draft || this._config || {}).tilt_threshold) || 0;
    for (const t of this._contactModel().tiltOf[id] || []) {
      const st = this._hass.states[t], n = Number(st && st.state);
      if (st && st.state !== "" && Number.isFinite(n) && n > threshold) return { open: true, label: `${this.t("winTilted")} · ${st.state}${st.attributes.unit_of_measurement || "°"}` };
    }
    return this._ownContactState(id);
  }

  _ownContactState(id) {
    const st = this._hass.states[id];
    const raw = String(st ? st.state : "").trim().toLowerCase();
    const threshold = Number((this._draft || this._config || {}).tilt_threshold) || 0;
    if (!st || ["unknown", "unavailable", ""].includes(raw)) return { open: null, label: this.t("unavailable") };
    if (["on", "open", "opened", "true", "offen"].includes(raw)) return { open: true, label: this.t("winOpen") };
    if (["tilted", "tilt", "kipp", "gekippt"].includes(raw)) return { open: true, label: this.t("winTilted") };
    if (["off", "closed", "close", "false", "zu", "geschlossen"].includes(raw)) return { open: false, label: this.t("winClosed") };
    const n = Number(raw);
    if (Number.isFinite(n)) return n > threshold ? { open: true, label: `${this.t("winTilted")} · ${raw}${st.attributes.unit_of_measurement || "°"}` } : { open: false, label: this.t("winClosed") };
    return { open: null, label: raw };
  }
  };
}
