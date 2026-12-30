// Panel part "settings-tabs": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // Candidates for the price sensor: money or per-kWh units, price-like names; power / energy / voltage sensors are left out unless "show all" is ticked
  _priceEntities(selected) {
    const states = this._hass.states;
    const unitOf = (x) => String((states[x].attributes || {}).unit_of_measurement || "").trim();
    const money = /(€|eur|ct|cent|\$|chf|£)/i;
    const nameLike = /(price|preis|tarif|tariff|kosten|cost|strompreis|gaspreis)/i;
    const notPrice = /^(w|kw|mw|wh|kwh|mwh|a|v|hz|var|va|°c|°f|%|lx|db|dbm|m³|m3|l|km|kg|s|min|h|d)$/i;
    return Object.keys(states).filter((x) => {
      if (!/^(sensor|input_number|number)\./.test(x)) return false;
      if (x === selected || this._priceAll) return true;
      const u = unitOf(x), a = states[x].attributes || {};
      if (a.device_class === "monetary" || money.test(u)) return true;
      if (notPrice.test(u)) return false;
      return nameLike.test(x) || nameLike.test(String(a.friendly_name || ""));
    }).sort((x, y) => this._name(x).localeCompare(this._name(y)));
  }

  /** The drop-down for a price sensor (the list is narrowed to price-like entities unless "show all" is ticked). */
  /** Devices that measure temperature and humidity (a weather station): [id, name] pairs. */
  _stationDevices(current) {
    const ent = this._hass.entities || {}, dev = this._hass.devices || {}, kinds = {};
    for (const [id, e] of Object.entries(ent)) {
      const st = this._hass.states[id];
      if (!e.device_id || !st || !id.startsWith("sensor.")) continue;
      (kinds[e.device_id] = kinds[e.device_id] || new Set()).add(st.attributes.device_class);
    }
    return Object.entries(kinds).filter(([id, k]) => (k.has("temperature") && k.has("humidity")) || id === current)
      .map(([id]) => [id, (dev[id] || {}).name_by_user || (dev[id] || {}).name || id]).sort((a, b) => a[1].localeCompare(b[1]));
  }

  /** Every reading the chosen station has, as a short list. */
  _stationReadings(deviceId) {
    if (!deviceId) return "";
    const ent = this._hass.entities || {};
    const dev = (this._hass.devices || {})[deviceId] || {}, prefix = String(dev.name_by_user || dev.name || "").trim();
    const rows = Object.entries(ent).filter(([id, e]) => e.device_id === deviceId && id.startsWith("sensor.") && this._hass.states[id] && !["unknown", "unavailable", ""].includes(this._hass.states[id].state))
      .map(([id]) => {
        const st = this._hass.states[id];
        let name = this._name(id);
        if (prefix && name.startsWith(prefix + " ")) name = name.slice(prefix.length + 1); // "Wetterstation Luftfeuchtigkeit" -> "Luftfeuchtigkeit"
        return [name, `${st.state}${st.attributes.unit_of_measurement ? " " + st.attributes.unit_of_measurement : ""}`];
      }).sort((a, b) => a[0].localeCompare(b[0]));
    return rows.length ? `<div class="sub" style="margin-top:8px;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 18px">${rows.map(([n, v]) => `<span style="display:flex;justify-content:space-between;gap:8px"><span>${esc(n)}</span><b>${esc(v)}</b></span>`).join("")}</div>` : "";
  }

  _priceSelect(bind, selected) {
    const st = this._hass.states;
    return `<select data-bind="${bind}"><option value="">${this.t("priceEntityNone")}</option>
          ${this._priceEntities(selected).map((x) => `<option value="${esc(x)}" ${selected === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)}${Number.isFinite(parseFloat(String(st[x].state).replace(",", "."))) ? ` = ${esc(st[x].state)}${esc((st[x].attributes || {}).unit_of_measurement ? " " + st[x].attributes.unit_of_measurement : "")}` : ""})</option>`).join("")}</select>`;
  }

  _numIn(label, bind, value, { type = "float", min = 5, max = 35, step = 0.5, placeholder = "", unit = null } = {}) {
    const u = unit === null ? this._hass.config.unit_system.temperature : unit;
    return `<label class="in"><span>${label}</span><div class="inw"><input type="number" min="${min}" max="${max}" step="${step}" data-type="${type}"
      data-bind="${bind}" value="${esc(value ?? "")}" placeholder="${esc(placeholder)}">${u ? `<i>${esc(u)}</i>` : ""}</div></label>`;
  }

  // -------- general
  _setBackup() {
    return `<div class="scard"><h3>${this.t("backupTitle")}</h3>
        <div class="chips"><button class="chip" data-act="export">${this.t("backupExport")}</button><button class="chip" data-act="import">${this.t("backupImport")}</button></div>
        <div class="sub" style="margin-top:14px"><b>${this.t("roomDataTitle")}</b></div>
        <div class="chips"><button class="chip" data-act="exportRoomData">${this.t("roomDataExport")}</button><button class="chip" data-act="exportLog">${this.t("logExport")}</button></div>
        <div class="sub">${this.t("roomDataHint")}</div>
        <div class="sub">${this.t("logExportHint")}</div>
        <input type="file" accept="application/json,.json" data-import-file="1" hidden>
        <div class="sub">${this.t("backupHint")}</div></div>`;
  }

  /** The comfort settings of the room evaluation: the same fields for the general setting (base "comfort") and for one room (base "comfort_rooms/<key>"). */
  _comfortFields(base, cfg, room = false) {
    const gen = this._draft.comfort || {};
    const ph = (k, def) => (room && gen[k] !== undefined && gen[k] !== "" ? gen[k] : def);
    const num = (label, key, o, def) => this._numIn(label, `${base}/${key}`, cfg[key], { placeholder: String(ph(key, def)), ...o });
    const tri = (label, key, def) => `<label class="in"><span>${label}</span><select data-bind="${base}/${key}" data-type="tri" data-pk="0"><option value="">${room ? this.t("cfFollow") : this.t("cfDefault")}</option>
      <option value="1" ${cfg[key] === true ? "selected" : ""}>${this.t("cfYes")}</option><option value="0" ${cfg[key] === false ? "selected" : ""}>${this.t("cfNo")}</option></select></label>`;
    const mode = `<label class="in"><span>${this.t("cfNight")}</span><select data-bind="${base}/night_mode" data-pk="0">${room ? `<option value="">${this.t("cfFollow")}</option>` : ""}
      ${["rate", "skip"].map((m) => `<option value="${m}" ${cfg.night_mode === m || (!room && m === "rate" && cfg.night_mode !== "skip") ? "selected" : ""}>${this.t(m === "rate" ? "cfNightRate" : "cfNightSkip")}</option>`).join("")}</select></label>`;
    return `<div class="inrow">${num(this.t("cfTol"), "tol", { min: 0.3, max: 5, step: 0.1 }, 1)}${num(this.t("cfGrace"), "grace", { type: "int", min: 0, max: 360, step: 5, unit: "min" }, 120)}</div>
      <div class="inrow">${mode}${tri(this.t("cfSkipOff"), "skip_off", true)}</div>
      <div class="inrow">${num(this.t("cfHumHigh"), "hum_high", { min: 50, max: 90, step: 1, unit: "%" }, 70)}${num(this.t("cfVentRh"), "vent_rh", { min: 40, max: 85, step: 1, unit: "%" }, 60)}</div>
      <div class="sub">${this.t("cfHumHint")}</div>
      <div class="inrow">${tri(this.t("cfLongWin"), "long_windows", false)}</div>
      <div class="sub">${this.t("cfLongWinHint")}</div>
      <div class="inrow">${num(this.t("cfNightFrom"), "night_from", { type: "int", min: 0, max: 23, step: 1, unit: this.t("cfOclock") }, 22)}${num(this.t("cfNightTo"), "night_to", { type: "int", min: 0, max: 23, step: 1, unit: this.t("cfOclock") }, 6)}</div>
      <div class="inrow">${num(this.t("cfYellow"), "yellow", { type: "int", min: 10, max: 100, step: 5, unit: "%" }, 80)}${num(this.t("cfRed"), "red", { type: "int", min: 0, max: 99, step: 5, unit: "%" }, 60)}</div>`;
  }

  /** Design (auto / light / dark, per user), the name in the sidebar and the dashboard card. */
  _appearanceCard() {
    const mode = this._themeMode(), ps = this._panelSettings || {};
    const b = (v, label) => `<button type="button" class="chip ${mode === v ? "save" : ""}" data-act="theme" data-val="${v}" aria-pressed="${mode === v}">${this.t(label)}</button>`;
    return `<div class="scard"><h3>${this.t("apTitle")}</h3>
      <span class="lbl">${this.t("apTheme")}</span>
      <div class="chips">${b("auto", "apAuto")}${b("light", "apLight")}${b("dark", "apDark")}</div>
      <div class="sub">${this.t("apThemeHint")}</div>
      <label class="in" style="margin-top:12px"><span>${this.t("apName")}</span><input type="text" maxlength="40" data-panelset="title" value="${esc(ps.panel_title || "")}" placeholder="Climate Assistant"></label>
      <div class="sub">${this.t("apNameHint")}</div>
      <label class="row" style="margin-top:12px"><input type="checkbox" data-panelset="card" ${ps.dashboard_card ? "checked" : ""}> ${this.t("apCard")}</label>
      <div class="sub">${this.t("apCardHint")}</div></div>`;
  }

  _comfortCard() {
    const d = this._draft;
    const rooms = this._loadRooms(d).filter((r) => r.ids.length);
    const open = this._cfOpen || (this._cfOpen = new Set());
    return `<div class="scard"><h3>${this.t("cfTitle")}</h3><div class="sub" style="margin-top:0">${this.t("cfHint")}</div>
      ${this._comfortFields("comfort", d.comfort || {})}
      <div class="sub" style="margin-top:12px"><b>${this.t("cfRooms")}</b> – ${this.t("cfRoomsHint")}</div>
      ${rooms.map((r) => {
        const cfg = (d.comfort_rooms || {})[r.key] || {};
        const set = Object.keys(cfg).length;
        return `<details data-cf="${esc(r.key)}" ${open.has(r.key) ? "open" : ""} style="margin-top:6px"><summary>${esc(r.name)}${set ? ` <small>• ${this.t("cfOwn")}</small>` : ""}</summary>${this._comfortFields(`comfort_rooms/${r.key}`, cfg, true)}</details>`;
      }).join("")}</div>`;
  }

  _setGeneral() {
    const d = this._draft;
    const p = d.profiles || {};
    const plan = d.plan || {};
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const modeOptions = (current) => ["input_boolean", "switch", "binary_sensor", "schedule"].map((dom) => {
      const opts = Object.keys(this._hass.states).filter((id) => id.startsWith(dom + ".")).sort(sortName);
      return opts.length ? `<optgroup label="${dom}">${opts.map((id) => `<option value="${esc(id)}" ${current === id ? "selected" : ""}>${esc(this._name(id))} (${esc(id)})</option>`).join("")}</optgroup>` : "";
    }).join("");
    const summer = modeOptions(d.summer_entity), vacation = modeOptions(d.vacation_entity);
    const binaries = Object.keys(this._hass.states).filter((id) => id.startsWith("binary_sensor.")).sort(sortName);
    const workdayFirst = (id) => /workday|werktag|feiertag|holiday/i.test(id) ? 0 : 1;
    const workday = binaries.sort((a, b) => workdayFirst(a) - workdayFirst(b) || sortName(a, b))
      .map((id) => `<option value="${esc(id)}" ${d.workday_entity === id ? "selected" : ""}>${esc(this._name(id))} (${esc(id)})</option>`).join("");
    const cards = {
      profiles: `<div class="scard"><h3>${this.t("quickProfiles")}</h3>
        <div class="inrow">${["comfort", "eco", "away"].map((k) => this._numIn(this.t(k), `profiles/${k}`, p[k])).join("")}</div></div>`,
      summer: `<div class="scard"><h3>${this.t("summerEntity")}</h3>
        <select data-bind="summer_entity"><option value="">${this.t("summerNone")}</option>${summer}</select>
        <div class="sub">${this.t("summerHint")}</div>
        ${(this._seasons || []).length ? `<div class="sub" style="margin-top:10px"><b>${this.t("seasonsTitle")}</b><br>${this._seasons.slice(0, 6).map(([kind, from, to]) => {
          const f = (ts) => new Date(ts * 1000).toLocaleDateString(this._lang, { day: "2-digit", month: "2-digit", year: "numeric" });
          const days = Math.max(1, Math.round(((to || Date.now() / 1000) - from) / 86400));
          return `${kind === "summer" ? "☀" : "❄"} ${this.t(kind === "summer" ? "periodSummer" : "periodWinter")}: ${f(from)} – ${to ? f(to) : this.t("seasonNow")} (${days} ${this.t("seasonDays")})`;
        }).map(esc).join("<br>")}</div>` : ""}
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="summer_invert" ${d.summer_invert ? "checked" : ""}> ${this.t("summerInvert")}</label>
        <div class="sub">${this.t("summerInvertHint")}</div>
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="keep_heating" ${d.keep_heating !== false ? "checked" : ""}> ${this.t("keepHeating")}</label>
        <div class="sub">${this.t("keepHeatingHint")}</div>
        <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="humidity_boost" ${d.humidity_boost ? "checked" : ""}> ${this.t("humBoost")}</label>
        <div class="sub">${this.t("humBoostHint")}</div></div>`,
      appearance: this._appearanceCard(),
      comfort: this._comfortCard(),
      vacation: `<div class="scard"><h3>${this.t("vacationEntity")}</h3>
        <select data-bind="vacation_entity"><option value="">${this.t("summerNone")}</option>${vacation}</select>
        <div class="sub">${this.t("vacationHint")}</div></div>`,
      observed: `<div class="scard"><h3>${this.t("obsTitle")}</h3>
        <div class="chips">${(d.observed_sensors || []).map((x) => `<span class="tag">${esc(this._name(x))}<button data-arr="observed_sensors" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-observed="1"><option value="">${this.t("obsAdd")}</option>
          ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && ["temperature"].includes((this._hass.states[x].attributes || {}).device_class) && !(d.observed_sensors || []).includes(x)).sort((a, b) => this._name(a).localeCompare(this._name(b))).map((x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <div class="sub">${this.t("obsHint")}</div></div>`,
      presence: `<div class="scard"><h3>${this.t("presenceTitle")}</h3>
        <div class="chips">${(d.presence_entities || []).map((x) => `<span class="tag">${esc(this._name(x))}<button data-arr="presence_entities" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-presence="1"><option value="">${this.t("presenceAdd")}</option>
          ${Object.keys(this._hass.states).filter((x) => (x.startsWith("person.") || x.startsWith("device_tracker.")) && !(d.presence_entities || []).includes(x)).sort((a, b) => this._name(a).localeCompare(this._name(b))).map((x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("awayDelay"), "away_delay", d.away_delay, { type: "int", min: 0, max: 240, step: 5, unit: "", placeholder: "10" })}
          ${this._numIn(this.t("awayCool"), "away_cool", d.away_cool, { min: 15, max: 35, step: 0.5, placeholder: "28" })}</div>
        <div class="sub">${this.t("presenceHint")}</div></div>`,
      building: `<div class="scard"><h3>${this.t("buildingTitle")}</h3>
        <select data-bind="building_standard"><option value="">${this.t("buildingNone")}</option>
          ${[["old", "buildingOld"], ["standard", "buildingStandard"], ["new", "buildingNew"]].map(([k, l]) => `<option value="${k}" ${d.building_standard === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select>
        <div class="sub">${this.t("buildingHint")}</div></div>`,
      energy: `<div class="scard"><h3>${this.t("energyPrice")}</h3>
        <div class="in2">${this._numIn(this.t("energyPrice"), "energy_price", d.energy_price, { type: "float", min: 0.001, max: 5, step: 0.005, unit: "€", placeholder: "0.12" })}</div>
        <span class="lbl" style="margin-top:8px">${this.t("priceEntity")}</span>
        ${this._priceSelect("energy_price_entity", d.energy_price_entity)}
        <label class="row" style="margin-top:6px"><input type="checkbox" data-price-all="1" ${this._priceAll ? "checked" : ""}> ${this.t("priceAll")}</label>
        <div class="sub">${this.t("energyPriceHint")} ${this.t("priceEntityHint")}</div>
        </div>`,
      electricity: `<div class="scard"><h3>${this.t("elPrice")}</h3>
        <div class="in2">${this._numIn(this.t("elPrice"), "electricity_price", d.electricity_price, { type: "float", min: 0.001, max: 5, step: 0.005, unit: "€", placeholder: "0.30" })}</div>
        ${this._priceSelect("electricity_price_entity", d.electricity_price_entity)}
        <div class="sub">${this.t("elPriceHint")}</div>
        </div>`,
      weather: `<div class="scard"><h3>${this.t("weatherTitle")}</h3>
        <select data-bind="weather_entity"><option value="">${this.t("weatherNone")}</option>
          ${Object.keys(this._hass.states).filter((x) => x.startsWith("weather.")).sort().map((x) => `<option value="${esc(x)}" ${d.weather_entity === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select>
        <div class="sub">${this.t("weatherHint")}</div>
        <span class="lbl" style="margin-top:14px">${this.t("stationTitle")}</span>
        <select data-bind="outdoor_station"><option value="">${this.t("stationNone")}</option>
          ${this._stationDevices(d.outdoor_station).map(([id, name]) => `<option value="${esc(id)}" ${d.outdoor_station === id ? "selected" : ""}>${esc(name)}</option>`).join("")}</select>
        ${this._stationReadings(d.outdoor_station)}
        <div class="sub">${this.t("stationHint")}</div></div>`,
      assumptions: `<div class="scard"><h3>${this.t("assTitle")}</h3>
        <div class="in2">${this._numIn(this.t("assHdd"), "assumptions/annual_hdd", (d.assumptions || {}).annual_hdd, { type: "int", min: 500, max: 6000, step: 50, unit: "Kd", placeholder: "3000" })}
          ${this._numIn(this.t("assScop"), "assumptions/scop", (d.assumptions || {}).scop, { type: "float", min: 1.5, max: 8, step: 0.1, unit: "", placeholder: "3" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("assCo2"), "assumptions/co2", (d.assumptions || {}).co2, { type: "float", min: 0, max: 1, step: 0.01, unit: "kg/kWh", placeholder: "0.2" })}
          ${this._numIn(this.t("assRoom"), "assumptions/room_temp_pct", (d.assumptions || {}).room_temp_pct, { type: "float", min: 1, max: 15, step: 0.5, unit: "%", placeholder: "6" })}</div>
        <div class="sub">${this.t("assHint")}</div></div>`,
      notify: `<div class="scard"><h3>${this.t("notifyTitle")}</h3>
        <select data-bind="notify_service"><option value="">${this.t("notifyNone")}</option>
          <option value="persistent_notification" ${d.notify_service === "persistent_notification" ? "selected" : ""}>${this.t("notifyPersistent")}</option>
          ${Object.keys(((this._hass.services || {}).notify) || {}).filter((x) => x !== "send_message" && x !== "persistent_notification").sort().map((x) => `<option value="notify.${esc(x)}" ${d.notify_service === `notify.${x}` ? "selected" : ""}>notify.${esc(x)}</option>`).join("")}</select>
        <div class="sub">${this.t("notifyHint")}</div></div>`,
      workday: `<div class="scard"><h3>${this.t("workdayEntity")}</h3>
        <select data-bind="workday_entity"><option value="">${this.t("workdayNone")}</option>${workday}</select>
        <div class="sub">${this.t("workdayHint")}</div></div>`,
      coverWeather: this._coverWeather(),
      covers: `<div class="scard flat">${this._coverGeneral()}</div>`,
      windows: this._windowGlobalsCard(),
    };
    const sections = [
      ["operation", "gsOperation", ["summer", "profiles", "vacation", "presence", "workday"]],
      ["comfort", "gsComfort", ["comfort", "windows", "observed"]],
      ["covers", "gsCovers", ["covers"]],
      ["weather", "gsWeather", ["weather", "coverWeather"]],
      ["energy", "gsEnergy", ["energy", "electricity", "building", "assumptions"]],
      ["system", "gsSystem", ["appearance", "notify"]],
    ];
    const tab = this._genTab = sections.some(([id]) => id === this._genTab) ? this._genTab : "operation";
    const titles = (keys) => keys.map((k) => ((/<h[34]>(.*?)<\/h[34]>/.exec(cards[k]) || [])[1] || "").replace(/<[^>]*>/g, "").trim()).filter(Boolean).join(" · ");
    const list = sections.map(([id, label, keys]) => `<button class="rrow ${tab === id ? "sel" : ""}" data-gen-tab="${id}"><b>${esc(this.t(label))}</b><small>${esc(titles(keys))}</small></button>`).join("");
    const [, label, keysOf] = sections.find(([id]) => id === tab);
    return `<div class="rlayout"><div class="rlist">${list}</div><div class="rmain">
      <div class="rhead"><h3>${esc(this.t(label))}</h3></div>
      <div class="gcols">${keysOf.map((k) => this._tidyHints(cards[k])).join("")}</div></div></div>`;
  }

  /** Long hint texts show their first sentence; the rest folds in behind "More", so a card stays short. */
  _tidyHints(html) {
    return html.replace(/<div class="sub"([^>]*)>([^<]{110,})<\/div>/g, (all, attrs, text) => {
      const cut = text.search(/(?<!\be\.g|\bz\. ?B|\bi\.e|\bd\. ?h|\bu\. ?a)[.!?](\s|$)/);
      const first = cut > 20 && cut < 130 ? text.slice(0, cut + 1) : "";
      const rest = text.slice(first.length).trim();
      return rest ? `<div class="sub"${attrs}>${first} <details class="more"><summary>${this.t(first ? "gsMore" : "gsHint")}</summary>${rest}</details></div>` : all;
    });
  }

  // -------- devices: list on the left, settings of the selected device on the right
  _setDevices(kind = "radiator") {
    const d = this._draft;
    const ids = this._climateIds().filter((id) => this._typeOf(id) === kind);
    if (!ids.length) return `<div class="scard"><div class="sub">${this.t(kind === "ac" ? "noAcs" : "noDevices")}</div></div>`;
    if (!this._selDev || !ids.includes(this._selDev)) this._selDev = d.entities.find((id) => ids.includes(id)) || ids[0];
    const groups = this._floorGroups(ids);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = groups.map((g) => `<div class="lgroup">${showFloors ? `<div class="listhd">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const l = this._loc(id);
      const on = d.entities.includes(id);
      return `<div class="mrow ${id === this._selDev ? "sel" : ""} ${on ? "" : "off"}" data-name="${esc(`${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase())}">
        <label class="ck" title="${this.t("selectDevices")}"><input type="checkbox" data-arr="entities" data-val="${esc(id)}" ${on ? "checked" : ""}></label>
        <button class="mname" data-sel-dev="${esc(id)}"><span>${esc(this._name(id))}</span><small>${esc(l.areaName || id)}</small></button></div>`;
    }).join("")}</div>`).join("");
    return `<div class="md">
      <div class="mlist">
        <div class="msearch"><input type="text" class="flt" placeholder="${this.t("filter")}">
          <button class="chip" data-selall="1">${this.t("selAll")}</button><button class="chip" data-selall="0">${this.t("selNone")}</button></div>
        <div class="list">${list}</div></div>
      <div class="mdetail">${this._deviceDetail(this._selDev)}</div></div>`;
  }

  _deviceDetail(id) {
    const d = this._draft;
    const on = d.entities.includes(id);
    const l = this._loc(id);
    const head = `<div class="dhead"><h3>${esc(this._name(id))}<small>${l.areaName ? esc(l.areaName) + " · " : ""}${esc(id)}</small></h3>
      ${on ? "" : `<button class="chip save" data-add-dev="${esc(id)}">+ ${this.t("addDevice")}</button>`}</div>`;
    if (!on) return `${head}<div class="sub">${this.t("notControlled")}</div>`;
    const cfg = d.devices[id] || {};
    const m = this._managed[id] || {};
    const sensors = cfg.window_sensors || [];
    const binary = Object.keys(this._hass.states).filter((x) => x.startsWith("binary_sensor.") && !sensors.includes(x));
    const isContact = (x) => ["window", "door", "opening", "garage_door"].includes(this._hass.states[x].attributes.device_class);
    const temps = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature");
    const hums = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "humidity");
    const co2s = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "carbon_dioxide");
    const valves = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") || x.startsWith("number."));
    const sortName = (a, b) => this._name(a).localeCompare(this._name(b));
    const opt = (x) => `<option value="${esc(x)}">${esc(this._name(x))} (${esc(x)})</option>`;
    const myKind = this._typeOf(id) === "ac" ? "ac" : "heating";
    const plans = (d.schedules || []).map((sc, idx) => ({ ...sc, _i: idx })).filter((sc) => (sc.kind || "heating") === myKind);
    const hasPlan = plans.some((sc) => (sc.entities || []).includes(id));
    const unit = this._hass.config.unit_system.temperature;
    const deg = (v) => (v === undefined || v === null || v === "" ? "–" : `${v}${unit}`);
    const planLines = plans.filter((sc) => (sc.entities || []).includes(id)).map((sc) => sc.kind === "ac" ? `<div class="sub" style="margin:4px 0 0"><b>${esc(sc.name || "–")}</b>: ${(sc.variants || []).map((v) => `${this.t(v.season === "summer" ? "seasonSummer" : v.season === "winter" ? "seasonWinter" : "seasonAlways").split(" (")[0]} ${this.t(v.ac_mode || "cool")}${v.ac_target !== "" && v.ac_target != null ? ` ${v.ac_target}°` : ""}`).join(" · ")}</div>` : `<div class="sub" style="margin:4px 0 0"><b>${esc(sc.name || "–")}</b>:
      ${this.t("lblTarget")} ${deg(sc.target)} · ${this.t("lblSetback")} ${deg(sc.setback)} · ${this.t("lblWindow")} ${sc.window === undefined || sc.window === null || sc.window === "" ? this.t("stateOff") : deg(sc.window)}</div>`).join("");
    const areaContacts = m.area_contacts || [];
    const bind = (k) => `devices/${esc(id)}/${k}`;
    return `${head}<div class="dgrid">
      <div class="sec" style="grid-column:1/-1"><label class="in"><span>${this.t("copyFrom")}</span><select data-copy-dev="${esc(id)}"><option value="">${this.t("copyPick")}</option>
        ${d.entities.filter((x) => x !== id && this._hass.states[x]).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
        <div class="sub">${this.t("copyDevHint")}</div></div>
      <div class="sec"><h4>${this.t("devType")}</h4>
        <select data-bind="${bind("device_type")}" data-rerender="1"><option value="" ${cfg.device_type ? "" : "selected"}>${this.t("devTypeAuto")} (${this.t(m.device_type === "ac" ? "typeAc" : "typeRadiator")})</option>
          <option value="radiator" ${cfg.device_type === "radiator" ? "selected" : ""}>${this.t("typeRadiator")}</option><option value="ac" ${cfg.device_type === "ac" ? "selected" : ""}>${this.t("typeAc")}</option></select>
        <div class="sub">${this.t("devTypeHint")}</div>
        ${this._typeOf(id) === "ac" ? `<label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("cooling_only")}" ${cfg.cooling_only ? "checked" : ""}> ${this.t("coolingOnly")}</label>
          <div class="sub">${this.t("coolingOnlyHint")}</div>
          <label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-bind="${bind("hide_winter")}" ${cfg.hide_winter ? "checked" : ""}> ${this.t("hideWinter")}</label>
          <div class="sub">${this.t("hideWinterHint")}</div>` : ""}</div>
      ${(cfg.device_type || m.device_type) === "ac" ? `<div class="sec"><h4>${this.t("acDevTitle")}</h4>
        <span class="lbl">${this.t("acLinked")}</span>
        <div class="chips">${(cfg.linked_trvs || []).map((x, k) => `<span class="tag">${esc(this._name(x))}<button data-rm-linked="${esc(id)}.${k}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-linked="${esc(id)}"><option value="">${this.t("acLinkedAdd")}</option>
          ${d.entities.filter((x) => x !== id && this._typeOf(x) === "radiator" && !(cfg.linked_trvs || []).includes(x)).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select>
        <label class="in" style="margin-top:8px"><span>${this.t("acHoldWhen")}</span><select data-bind="${bind("trv_hold")}">
          ${[["", "acHoldBoth"], ["cool", "acHoldCool"], ["heat", "acHoldHeat"], ["never", "acHoldNever"]].map(([k, l]) => `<option value="${k}" ${(cfg.trv_hold || "") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
        <div class="sub">${this.t("acLinkedHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acMinOn"), bind("min_on_minutes"), cfg.min_on_minutes, { type: "int", min: 0, max: 120, step: 1, unit: "min", placeholder: "5" })}
          ${this._numIn(this.t("acMinOff"), bind("min_off_minutes"), cfg.min_off_minutes, { type: "int", min: 0, max: 120, step: 1, unit: "min", placeholder: "5" })}</div>
        <div class="sub">${this.t("acProtectHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acTempMin"), bind("ac_min_temp"), cfg.ac_min_temp, { min: 5, max: 35, step: 0.5, placeholder: "–" })}
          ${this._numIn(this.t("acTempMax"), bind("ac_max_temp"), cfg.ac_max_temp, { min: 5, max: 35, step: 0.5, placeholder: "–" })}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("acFilterHours"), bind("filter_hours"), cfg.filter_hours, { type: "int", min: 0, max: 100000, step: 50, unit: "h", placeholder: this.t("stateOff") })}</div>
        <div class="sub">${this.t("acRunInfo").replace("{today}", m.run_today != null ? (m.run_today / 60).toFixed(1) : "–").replace("{filter}", m.filter_hours != null ? m.filter_hours : "–")}
          <button class="chip" data-reset-filter="${esc(id)}" style="margin-left:6px">${this.t("acFilterReset")}</button></div></div>` : ""}
      ${this._typeOf(id) !== "ac" ? this._radSection(id, cfg) : ""}
      <div class="sec"><h4>${this.t("devicePlan")}</h4>
        ${plans.length ? `<div class="chips">${plans.map((sc) => `<button class="chip ${(sc.entities || []).includes(id) ? "on" : ""}" data-dev-sched="${sc._i}" data-dev="${esc(id)}">${esc(sc.name || "–")}${sc.enabled === false ? ` <small>(${this.t("planOff")})</small>` : ""}</button>`).join("")}</div>
          <div class="sub">${this.t(hasPlan ? "planMulti" : "noPlan")}</div>`
        : `<div class="sub">${this.t("createPlanFirst")} <button class="chip" data-tab="schedules">${this.t("schedules")}</button></div>`}
        ${planLines}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblPreheat"), bind("preheat_minutes"), cfg.preheat_minutes, { type: "int", min: 0, max: 480, step: 5, placeholder: "0", unit: "" })}</div>
        ${(() => {
          const l = (m.learn || {});
          if (!l.count) return `<div class="sub">${this.t("learnNone")}</div>`;
          return l.suggest
            ? `<div class="sub">${this.t("learnSuggest").replace("{n}", l.suggest).replace("{c}", l.count)} <button class="chip" data-apply-preheat="${esc(id)}" data-val="${l.suggest}">${this.t("learnApply")}</button></div>`
            : `<div class="sub">${this.t("learnFew").replace("{c}", l.count)}</div>`;
        })()}</div>
      <div class="sec"><h4>${this.t("windowContacts")}</h4>
        ${areaContacts.length ? `<label class="row"><input type="checkbox" data-type="bool" data-bind="${bind("use_area_windows")}" ${cfg.use_area_windows !== false ? "checked" : ""}> ${this.t("useAreaWindows")}</label>
          <div class="sub" style="margin:0 0 6px">${areaContacts.map((c) => esc(this._name(c))).join(", ")}</div>` : ""}
        <div class="chips">${sensors.map((s) => `<span class="tag">${esc(this._name(s))}<button data-rm-contact="${esc(id)}" data-val="${esc(s)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <select data-add-contact="${esc(id)}"><option value="">${this.t("addContact")}</option>
          ${binary.filter(isContact).sort(sortName).map(opt).join("")}
          ${this._tiltSensors(sensors).length ? `<optgroup label="${this.t("tiltGroup")}">${this._tiltSensors(sensors).sort(sortName).map(opt).join("")}</optgroup>` : ""}
          <optgroup label="…">${binary.filter((x) => !isContact(x)).sort(sortName).map(opt).join("")}</optgroup></select>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblOpen"), bind("window_open_delay"), cfg.window_open_delay ?? 30, { type: "int", min: 0, max: 3600, step: 5, unit: "" })}
          ${this._numIn(this.t("lblClose"), bind("window_close_delay"), cfg.window_close_delay ?? 60, { type: "int", min: 0, max: 3600, step: 5, unit: "" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("lblDoorOpen"), bind("door_open_delay"), cfg.door_open_delay, { type: "int", min: 0, max: 3600, step: 5, unit: "", placeholder: this.t("lblDoorDefault") })}</div></div>
      <div class="sec"><h4>${this.t("sensorsSection")}</h4>
        <span class="lbl">${this.t("tempSensor")}</span>
        <select data-bind="${bind("temp_sensor")}"><option value="">${this.t("none")}</option>
          ${temps.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.temp_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        <span class="lbl" style="margin-top:8px">${this.t("humSensor")}</span>
        <select data-bind="${bind("humidity_sensor")}"><option value="">${this.t("none")}</option>
          ${hums.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.humidity_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.humidity_sensor && m.humidity != null ? `<div class="sub">${this.t("humDetected")}: ${m.humidity.toFixed(0)} %</div>` : ""}
        <span class="lbl" style="margin-top:8px">${this.t("co2Sensor")}</span>
        <select data-bind="${bind("co2_sensor")}"><option value="">${this.t("none")}</option>
          ${co2s.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.co2_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.co2_sensor && m.co2 != null ? `<div class="sub">${this.t("humDetected")}: ${m.co2} ppm</div>` : ""}
        <span class="lbl" style="margin-top:8px">${this.t("valveSensor")}</span>
        <select data-bind="${bind("valve_sensor")}"><option value="">${this.t("none")}</option>
          ${valves.sort(sortName).map((x) => `<option value="${esc(x)}" ${cfg.valve_sensor === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)})</option>`).join("")}</select>
        ${!cfg.valve_sensor && m.valve_source ? `<div class="sub">${this.t("detected")}: ${esc(this._name(m.valve_source))}</div>` : ""}
        ${this._typeOf(id) !== "ac" ? this._extPushSelect(id, cfg, bind) : ""}</div>
    </div>`;
  }

  /** The entities of the central heating (read-only analysis). */
  /** The heat load settings of one room (the card of the room). */
  _loadCard(r) {
    const on = this._roomIncluded(r);
    const cfg = this._roomLoadCfg(r);
    const bind = (k) => `room_loads/${esc(r.key)}/${k}`;
    const sizeDev = r.ids.find((x) => Number(((this._draft.devices || {})[x] || {}).room_area) > 0) || r.ids[0];
    const sizeBind = (k) => (sizeDev ? `devices/${esc(sizeDev)}/${k}` : bind(k)); // the size is the one of the radiator settings
    return `<div class="scard"><h3>${esc(r.name)}${r.ids.length ? "" : ` <small style="color:var(--dim);font-weight:400">${this.t("loadNoTrv")}</small>`}</h3>
      ${r.ids.length ? `<div class="sub" style="margin-top:0">${r.ids.map((x) => esc(this._name(x))).join(" · ")}</div>` : ""}
      <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-bind="${bind("include")}" data-rerender="1" ${on ? "checked" : ""}> ${this.t("loadIncl")}</label>
      ${on ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("roomArea"), sizeBind("room_area"), cfg.room_area, { type: "float", min: 0.5, max: 300, step: 0.5, unit: "m²", placeholder: "–" })}
        ${this._numIn(this.t("roomHeight"), sizeBind("room_height"), cfg.room_height, { type: "float", min: 1.5, max: 6, step: 0.1, unit: "m", placeholder: "2.5" })}</div>
      ${this._loadSection(`room_loads/${r.key}`, cfg, true, r.ids)}` : ""}</div>`;
  }

  _setHeating() {
    const d = this._draft, h = d.heating || (d.heating = {});
    // What each role looks like, so a list shows only entities that can be meant (not every sensor of the house) and the likeliest first.
    const num = (st) => st.state !== "" && !Number.isNaN(Number(st.state));
    const unitOf = (st) => st.attributes.unit_of_measurement;
    const kinds = {
      // a temperature may also come from a number or an input_number (the boiler has no integration: the value is typed in or copied by an automation)
      temp: (st, likely) => /^(sensor|number|input_number)\./.test(st.entity_id) && (st.attributes.device_class === "temperature" || ["°C", "°F"].includes(unitOf(st)) || (!st.entity_id.startsWith("sensor.") && likely) || (st.entity_id.startsWith("sensor.") && num(st) && likely)),
      text: (st) => st.entity_id.startsWith("sensor.") && !num(st) && !["unknown", "unavailable"].includes(st.state),
      watt: (st) => /^(sensor|number|input_number)\./.test(st.entity_id) && (st.attributes.device_class === "power" || ["W", "kW"].includes(unitOf(st))),
      energy: (st) => st.entity_id.startsWith("sensor.") && (["gas", "energy"].includes(st.attributes.device_class) || ["kWh", "Wh", "MWh", "m³", "m3", "ft³"].includes(unitOf(st))),
      binary: (st) => st.entity_id.startsWith("binary_sensor."),
      onoff: (st) => /^(binary_sensor|switch|input_boolean)\./.test(st.entity_id) || (st.entity_id.startsWith("sensor.") && ["on", "off", "ein", "aus"].includes(String(st.state).toLowerCase())),
      value: (st, likely) => /^(number|input_number)\./.test(st.entity_id) || (st.entity_id.startsWith("sensor.") && num(st) && likely), // a numeric sensor only if its name fits
    };
    const roles = {
      outdoor: ["temp", /outdoor|outside|auss?en|außen/], flow: ["temp", /flow|vorlauf/], return: ["temp", /return|r(ü|ue)ck/], boiler_power: ["watt", /boiler|therme|heiz|kessel|heat/], state: ["text", /energy.?manager/, /state|zustand|status/], gas: ["energy", /gas/],
      gas_pulse: ["binary", /pulse|impuls/], curve: ["value", /curve|kurve/], cutoff: ["value", /cut.?off|threshold|abschalt/], min_flow: ["value", /min.*(flow|vorlauf)/],
      dhw_active: ["onoff", /domestic.?hot.?water|warmwasser/], dhw_temp: ["temp", /tank|speicher|storage|hot.?water|warmwasser/], dhw_target: ["value", /(target|desired|ziel).*(tank|speicher|storage|water)|(tank|speicher|storage|water).*(target|desired|ziel)/],
      dhw_circ: ["onoff", /circulat|zirkul/], dhw_special: ["text", /special|sonder/],
    };
    const mode0 = (this._heatAll = this._heatAll || {});
    const integ0 = (this._heatCands || []).find((c) => c.entry_id === (d.heating_integration || ""));
    const own = new Set(integ0 ? integ0.entities || [] : []);
    const pick = (key) => {
      const [kind, ...tiers] = roles[key]; // the name patterns, the best one first
      const label = { outdoor: "heatOutdoor", flow: "heatFlow", return: "heatReturn", boiler_power: "heatBoilerPower", state: "heatState", gas: "heatGas", gas_pulse: "heatGasPulse", curve: "heatCurve", cutoff: "heatCutoff", min_flow: "heatMinFlow", dhw_active: "heatDhwActive", dhw_temp: "heatDhwTemp", dhw_target: "heatDhwTarget", dhw_circ: "heatDhwCirc", dhw_special: "heatDhwSpecial" }[key];
      const states = Object.values(this._hass.states);
      // 0 = the chosen integration's entities, 1 = the whole house (the gas meter is rarely part of the boiler's integration), 2 = everything
      const mode = mode0[key] ?? (integ0 && !["gas", "gas_pulse"].includes(key) ? 0 : 1);
      const rank = (st) => {
        const text = `${st.entity_id} ${this._name(st.entity_id)}`.toLowerCase();
        const i = tiers.findIndex((re) => re.test(text));
        return i < 0 ? tiers.length : i;
      };
      const fitting = (st) => kinds[kind](st, rank(st) < tiers.length);
      const fits = mode === 2 ? (st) => ["sensor", "binary_sensor", "number", "input_number", "switch", "input_boolean"].includes(st.entity_id.split(".")[0]) : mode === 0 ? (st) => own.has(st.entity_id) && fitting(st) : fitting;
      let list = states.filter((st) => fits(st) || st.entity_id === h[key]).sort((a, b) => rank(a) - rank(b) || this._name(a.entity_id).localeCompare(this._name(b.entity_id)));
      if (mode === 0 && list.filter((st) => st.entity_id !== h[key]).length === 0) list = states.filter((st) => own.has(st.entity_id)); // nothing fits: everything of the integration
      const opt = (st) => `<option value="${esc(st.entity_id)}" ${h[key] === st.entity_id ? "selected" : ""}>${esc(this._name(st.entity_id))} · ${esc(st.entity_id)}</option>`;
      const likely = list.filter((st) => rank(st) < tiers.length), others = list.filter((st) => rank(st) === tiers.length);
      const energy = key === "gas" && (d.heating_type || "gas") === "gas" ? `<option value="__energy__" ${h.gas === "__energy__" ? "selected" : ""} ${this._config.energy_gas ? "" : "disabled"}>${this._config.energy_gas ? `${this.t("heatGasEnergy")}: ${esc(this._name(this._config.energy_gas))}` : this.t("heatGasEnergyNone")}</option>` : "";
      return `<label class="in" style="margin-top:14px"><span>${this.t(label)}</span><select data-bind="heating/${key}" data-heat-role="${key}"><option value="">${this.t("none")}</option>${energy}
        ${likely.length ? `<optgroup label="${this.t("pickLikely")}">${likely.slice(0, 20).map(opt).join("")}</optgroup>` : ""}
        ${others.length ? `<optgroup label="${mode === 2 ? this.t("pickAll") : this.t("pickOthers")}">${others.slice(0, mode === 2 ? 400 : 60).map(opt).join("")}</optgroup>` : ""}
        ${mode === 2 ? "" : `<option value="__all__">${this.t(mode === 0 ? "pickHouse" : "pickShowAll")}</option>`}</select></label>`;
    };
    const cands = this._heatCands;
    if (cands === undefined) this._loadHeatCandidates();
    const integ = `<label class="in" style="margin-top:10px"><span>${this.t("heatIntegration")}</span><select data-heat-integ="1"><option value="">${this.t("heatIntegrationPick")}</option>
        ${(cands || []).map((c) => `<option value="${esc(c.entry_id)}" ${d.heating_integration === c.entry_id ? "selected" : ""}>${esc(c.domain)} · ${esc(c.title)}</option>`).join("")}</select></label>
      <div class="sub">${cands == null ? "…" : integ0 ? this.t("heatIntegrationChosen").replace("{n}", own.size) : cands.length ? this.t("heatIntegrationHint") : this.t("heatIntegrationNone")}</div>`;
    const tab = this._heatSetTab = ["heating", "dhw", "gas"].includes(this._heatSetTab) ? this._heatSetTab : "heating";
    const tabs = [["heating", this.t("heatSetTabHeating")], ["dhw", this.t("dhwTitle")], ["gas", this.t("heatSetTabGas")]]
      .map(([id, label]) => `<button role="tab" aria-selected="${tab === id}" class="htab ${tab === id ? "on" : ""}" data-heat-set-tab="${id}">${esc(label)}</button>`).join("");
    const fields = (html) => `<div class="hfields">${html}</div>`;
    const panes = {
      heating: `<div class="scard"><h3>${this.t("heatingTitle")}</h3><div class="sub" style="margin-top:0">${this.t("heatingSetHint")}</div>
        <label class="in" style="margin-top:10px"><span>${this.t("heatTypeTitle")}</span><select data-bind="heating_type" data-rerender="1">
          ${[["gas", "heatTypeGas"], ["heatpump", "heatTypeHeatpump"], ["other", "heatTypeOther"]].map(([k, l]) => `<option value="${k}" ${(d.heating_type || "gas") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
        <div class="sub">${this.t("heatTypeHint")}</div>
        ${integ}
        ${fields(`${pick("outdoor")}${pick("flow")}${pick("return")}${pick("boiler_power")}${pick("state")}`)}
        ${(d.heating || {}).boiler_power && !(d.heating || {}).state ? `<div class="sub" style="margin-top:8px">${this.t("heatDetectHint")}</div>
        <div class="in2" style="margin-top:6px">${this._numIn(this.t("heatDetectPower"), "heating_detect/power_min", (d.heating_detect || {}).power_min, { type: "float", min: 1, max: 5000, step: 1, unit: "W", placeholder: "30" })}
          ${this._numIn(this.t("heatDetectReturn"), "heating_detect/return_delta", (d.heating_detect || {}).return_delta, { type: "float", min: 0, max: 30, step: 0.5, unit: "K", placeholder: "3" })}
          ${this._numIn(this.t("heatDetectRise"), "heating_detect/dhw_rise", (d.heating_detect || {}).dhw_rise, { type: "float", min: 0.1, max: 20, step: 0.1, unit: "K", placeholder: "1.5" })}</div>` : ""}
        <div class="sub" style="margin-top:14px">${this.t("heatingSetHint2")}</div>
        ${fields(`${pick("curve")}${pick("cutoff")}${pick("min_flow")}`)}</div>`,
      dhw: `<div class="scard"><h3>${this.t("dhwTitle")}</h3><div class="sub" style="margin-top:0">${this.t("heatingSetHint3")}</div>
        ${fields(`${pick("dhw_active")}${pick("dhw_temp")}${pick("dhw_target")}${pick("dhw_circ")}${pick("dhw_special")}`)}</div>`,
      gas: `<div class="scard"><h3>${this.t("heatSetTabGas")}</h3>
        ${fields(`${pick("gas")}${pick("gas_pulse")}`)}
        ${(d.heating_type || "gas") === "gas" ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("heatPulseM3"), "heating_pulse_m3", d.heating_pulse_m3, { min: 0.0001, max: 10, step: 0.001, unit: "m³", placeholder: "0.01" })}${this._numIn(this.t("heatKwhPerM3"), "heating_kwh_per_m3", d.heating_kwh_per_m3, { min: 1, max: 20, step: 0.1, unit: "kWh/m³", placeholder: "10.3" })}</div>
        <div class="sub">${this.t("heatPulseHint")} <b>${this.t("heatPulseResult")}: ${(((Number(d.heating_pulse_m3) || 0.01) * (Number(d.heating_kwh_per_m3) || 10.3))).toFixed(3)} kWh</b></div>`
          : `<div class="in2" style="margin-top:8px">${this._numIn(this.t("heatKwhPulse"), "heating_kwh_per_pulse", d.heating_kwh_per_pulse, { min: 0.000001, max: 100, step: 0.0001, unit: "kWh", placeholder: "0.001" })}</div>
        <div class="sub">${this.t("heatPulseHint")} <b>${this.t("heatPulseResult")}: ${(Number(d.heating_kwh_per_pulse) || 0.001).toFixed(4)} kWh</b></div>`}</div>`,
    };
    return `<div class="htabs" role="tablist" style="margin-bottom:12px">${tabs}</div>${panes[tab]}${tab === "heating" ? `<div class="scard"><h3>${this.t("applyTitle")}</h3>
        <label class="row"><input type="checkbox" data-type="bool" data-bind="heating_apply/allowed" ${(d.heating_apply || {}).allowed ? "checked" : ""}> ${this.t("applyAllow")}</label>
        <div class="sub">${this.t("applyHint")}</div>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("heatCurve") + " min", "heating_apply/curve_min", (d.heating_apply || {}).curve_min, { min: 0.2, max: 3.5, step: 0.05, unit: "", placeholder: "0.8" })}${this._numIn(this.t("heatCurve") + " max", "heating_apply/curve_max", (d.heating_apply || {}).curve_max, { min: 0.2, max: 3.5, step: 0.05, unit: "", placeholder: "1.6" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("heatCutoff") + " min", "heating_apply/cutoff_min", (d.heating_apply || {}).cutoff_min, { min: 5, max: 30, step: 0.5, placeholder: "14" })}${this._numIn(this.t("heatCutoff") + " max", "heating_apply/cutoff_max", (d.heating_apply || {}).cutoff_max, { min: 5, max: 30, step: 0.5, placeholder: "19" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("heatMinFlow") + " min", "heating_apply/min_flow_min", (d.heating_apply || {}).min_flow_min, { min: 15, max: 60, step: 1, placeholder: "25" })}${this._numIn(this.t("heatMinFlow") + " max", "heating_apply/min_flow_max", (d.heating_apply || {}).min_flow_max, { min: 15, max: 60, step: 1, placeholder: "40" })}</div></div>` : ""}${tab === "gas" ? this._backfillCard() : ""}`;
  }

  /** Rebuild the history of the heating analysis from the recorder (once, on request). */
  _backfillCard() {
    const b = this._backfill || {};
    const result = b.error ? `<div class="sub" style="color:var(--red)">${esc(this.t(["no_gas_meter", "no_mode_source"].includes(b.error) ? `bf_${b.error}` : "bfFailed"))}</div>`
      : b.done ? `<div class="sub">${esc(this.t("bfDone").replace("{e}", b.done.exact).replace("{a}", b.done.approx).replace("{s}", b.done.skipped))}</div>` : "";
    return `<div class="scard"><h3>${this.t("bfTitle")}</h3><div class="sub" style="margin-top:0">${this.t("bfHint")}</div>
      <button class="chip" data-backfill="1" ${b.busy ? "disabled" : ""}>${this.t(b.busy ? "bfBusy" : "bfButton")}</button>${result}</div>`;
  }

  async _loadHeatCandidates() {
    this._heatCands = null; // loading: asked only once
    try {
      this._heatCands = (await this._hass.callWS({ type: "climate_assistant/get_heating_candidates" })).candidates || [];
    } catch (e) {
      this._heatCands = [];
    }
    if (this._view === "settings" && this._tab === "heating") this._renderSettings();
  }

  /** Apply a recommended value to the boiler (only after a confirmation; the backend checks it once more). */
  async _heatApply(param, value) {
    const names = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff"), min_flow: this.t("heatMinFlow") };
    const old = ((this._heat || {}).live || {})[param];
    if (!window.confirm(this.t("applyConfirm").replace("{name}", names[param]).replace("{old}", old ?? "–").replace("{new}", value))) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/apply_heating", param, value });
      this._heatMsg = this.t("applyDone").replace("{name}", names[param]).replace("{new}", value);
    } catch (e) {
      this._heatMsg = `${this.t("applyFailed")}: ${e.message || ""}`;
    }
    if (this._view === "heating") this._openHeating(); // not when the user has gone elsewhere meanwhile
  }

  async _heatReset() {
    if (!window.confirm(this.t("resetConfirm"))) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/reset_heating" });
      this._heatMsg = this.t("resetDone");
    } catch (e) {
      this._heatMsg = `${this.t("applyFailed")}: ${e.message || ""}`;
    }
    if (this._view === "heating") this._openHeating(); // not when the user has gone elsewhere meanwhile
  }

  /** Read-only list of what can be set generally and what per device. */
  _setOverview() {
    const data = this.t("ovData") || [];
    const at = Math.min(this._ovTab || 0, Math.max(0, data.length - 1));
    const tabs = data.map(([title], i) => `<button role="tab" aria-selected="${at === i}" class="htab ${at === i ? "on" : ""}" data-ov-tab="${i}">${esc(title)}</button>`).join("");
    const [title, text, rows] = data[at] || ["", "", []];
    return `<div class="htabs" role="tablist" style="margin-bottom:12px">${tabs}</div>
      <div class="ovsec"><h3>${esc(title)}</h3><div class="sub">${esc(text)}</div>
      ${rows.map(([name, value]) => `<div class="ovrow"><span>${esc(name)}</span><b>${esc(value)}</b></div>`).join("")}</div>`;
  }

  /** The house-wide window settings (tilt angle, door delay, open-window alert), shown under "General". */
  _windowGlobalsCard() {
    const d = this._draft;
    // a setting as a tile: label, the field and an "i" with the long explanation (a bubble, like on the heating page)
    const tipBtn = (hint) => `<button type="button" class="tipbtn" data-tip="1" data-text="${esc(hint)}" aria-label="${esc(this.t("tipWhat"))}">ⓘ</button>`;
    const tile = (label, hint, input) => `<div class="stile">${input(`${esc(label)} ${tipBtn(hint)}`)}</div>`;
    return `<div class="scard"><h3>${this.t("windowsSection")}</h3>
        <div class="sgrid">
          <div class="stile stoggle"><label class="swrow"><input type="checkbox" data-type="bool" data-bind="area_windows" ${d.area_windows !== false ? "checked" : ""}><span>${this.t("areaWindows")}</span></label>
            <div class="sub">${this.t("areaHint")}</div></div>
          ${tile(this.t("tiltThreshold"), this.t("tiltHint"), (lbl) => this._numIn(lbl, "tilt_threshold", d.tilt_threshold, { min: 0, max: 90, step: 1, unit: "°", placeholder: "0" }))}
          ${tile(this.t("doorDelay"), this.t("doorDelayHint"), (lbl) => this._numIn(lbl, "door_delay", d.door_delay, { type: "int", min: 0, max: 3600, step: 5, unit: "s", placeholder: this.t("lblDoorDefault") }))}
          ${tile(this.t("windowAlert"), this.t("windowAlertHint"), (lbl) => this._numIn(lbl, "window_alert", d.window_alert, { type: "int", min: 0, max: 1440, step: 5, unit: "min", placeholder: this.t("stateOff") }))}
        </div></div>`;
  }

  /** The window contacts of one room (a room key; "__none" = no room) with what reacts to each. */
  _setWindows(roomKey) {
    const d = this._draft;
    const contacts = this._windowContacts().filter((id) => (this._loc(id).areaId || "__none") === roomKey);
    // what reacts to which contact (from the current, possibly unsaved settings)
    const areaOn = d.area_windows !== false;
    const ignored = d.ignored_contacts || [];
    const q = (this._windowFilter || "").toLowerCase();
    const inArea = (contact, device) => { const a = this._loc(contact).areaId; return !!a && a === this._loc(device).areaId; };
    const heating = (contact) => d.entities.filter((id) => {
      const c = d.devices[id] || {};
      return (c.window_sensors || []).includes(contact) || (areaOn && c.use_area_windows !== false && inArea(contact, id) && this._isContactId(contact) && !ignored.includes(contact));
    });
    const shutters = (contact) => Object.keys(d.covers || {}).filter((id) => {
      if ((d.covers[id] || {}).no_contacts) return false;
      const own = (d.covers[id] || {}).contacts || [];
      return own.length ? own.includes(contact) : inArea(contact, id) && this._isContactId(contact) && !ignored.includes(contact);
    });
    const groups = this._floorGroups(contacts);
    const showFloors = groups.some((g) => g.key !== "__none");
    const list = contacts.length ? groups.map((g) => `${showFloors ? `<div class="listhd" style="margin-top:10px">${esc(g.name)}</div>` : ""}${g.ids.map((id) => {
      const s = this._contactState(id), l = this._loc(id);
      const h = heating(id).map((x) => this._name(x)), c = shutters(id).map((x) => this._name(x));
      const affects = [h.length ? `${this.t("winHeating")}: ${h.map(esc).join(", ")}` : "", c.length ? `${this.t("winShutters")}: ${c.map(esc).join(", ")}` : ""].filter(Boolean).join(" · ");
      const off = ignored.includes(id);
      const dev = (this._hass.devices || {})[((this._hass.entities || {})[id] || {}).device_id] || {};
      const made = [dev.manufacturer, dev.model].filter(Boolean).join(" ");
      const hay = `${this._name(id)} ${id} ${l.areaName} ${l.floorName}`.toLowerCase();
      return `<div class="wrow ${off ? "ign" : ""}" data-name="${esc(hay)}" ${q && !hay.includes(q) ? "hidden" : ""}>
        <label class="ck" title="${this.t("winUse")}"><input type="checkbox" data-contact-use="${esc(id)}" ${off ? "" : "checked"}></label>
        <i class="wdot ${s.open === null ? "unknown" : s.open ? "open" : ""}"></i>
        <div class="wn"><b title="${esc(id)}">${esc(this._name(id))}</b><small>${l.areaName ? esc(l.areaName) + " · " : ""}${made ? esc(made) + " · " : ""}${off ? this.t("winIgnored") + (affects ? " · " + this.t("winAffects") + " " + affects : "") : affects ? `${this.t("winAffects")} ${affects}` : this.t("winNoEffect")}</small></div>
        <span class="ws ${s.open ? "open" : ""}">${esc(s.label)}</span></div>`;
    }).join("")}`).join("") : `<div class="sub">${this.t("winNone")}</div>`;
    const tipBtn = (hint) => `<button type="button" class="tipbtn" data-tip="1" data-text="${esc(hint)}" aria-label="${esc(this.t("tipWhat"))}">ⓘ</button>`;
    const nowOpen = contacts.filter((id) => this._contactState(id).open).length;
    return `<div class="wins">
      <div class="scard"><div class="chd"><h3>${this.t("winContacts")} <small class="cnt">${contacts.length}${nowOpen ? ` · ${nowOpen} ${this.t("winOpenNow")}` : ""}</small> ${tipBtn(`${this.t("winContactsHint")} ${this.t("winContactsHint2")}`)}</h3>
        </div>
        <div class="wlist">${list}</div></div>
    </div>`;
  }

  /** Contacts that count for a whole room automatically (the others only where they are chosen by hand). */
  _isContactId(id) { return this._contactModel().primary.includes(id); }

  // -------- schedules (heating and shutters): list on the left, editor on the right
  _setPlans() {
    const d = this._draft;
    const ids = d.entities.filter((id) => this._hass.states[id]);
    const n = d.schedules.length;
    if (this._selPlan >= n) this._selPlan = Math.max(0, n - 1);
    const i = this._selPlan;
    const isCover = (sc) => sc && sc.kind === "cover";
    const isAc = (sc) => sc && sc.kind === "ac";
    const radiators = ids.filter((x) => this._typeOf(x) === "radiator"), acs = ids.filter((x) => this._typeOf(x) === "ac");
    const list = d.schedules.map((sc, k) => `<button class="mname plan ${k === i ? "sel" : ""}" data-sel-plan="${k}">
      <span><b class="dot ${sc.enabled !== false ? "on" : ""}"></b>${esc(sc.name || "–")}</span>
      <small>${this.t(isCover(sc) ? "kindCover" : isAc(sc) ? "kindAc" : "kindHeating")} · ${(sc.entities || []).length} ${this.t(isCover(sc) ? "coversTab" : (sc.entities || []).length === 1 ? "deviceOne" : "deviceMany")} · ${(sc.kind === "ac" ? (sc.variants || []).reduce((n, v) => n + (v.entries || []).length, 0) : (sc.entries || []).length)} ${this.t("planWindows")}</small></button>`).join("");
    const sc = d.schedules[i];
    const head = !sc ? "" : `<div class="dhead"><input type="text" class="pname" maxlength="64" data-bind="schedules/${i}/name" value="${esc(sc.name)}">
        <label class="row"><input type="checkbox" data-type="bool" data-bind="schedules/${i}/enabled" ${sc.enabled !== false ? "checked" : ""}> ${this.t("enabled")}</label>
        <button class="chip" data-rm-schedule="${i}">${this.t("remove")}</button></div>`;
    // one row per floor: a button for the whole floor (none / some / all of its devices in the plan) and the devices
    const floorRows = (list) => {
      const groups = this._floorGroups(list);
      const showFloors = groups.some((g) => g.key !== "__none");
      return groups.map((g) => {
        const n = g.ids.filter((id) => (sc.entities || []).includes(id)).length;
        const state = n === 0 ? "none" : n === g.ids.length ? "all" : "part";
        return `<div class="fgrp">${showFloors ? `<button class="fchip ${state}" data-floor-sched="${i}" data-floor-key="${esc(g.key)}" title="${this.t("floorSelect")}">${esc(g.name)}<small>${n}/${g.ids.length}</small></button>` : ""}<div class="chips">${g.ids.map((id) => `<button class="chip ${(sc.entities || []).includes(id) ? "on" : ""}" data-arr="schedules/${i}/entities" data-val="${esc(id)}">${esc(this._title(id))}</button>`).join("")}</div></div>`;
      }).join("");
    };
    // the time windows of a plan (owner = the plan) or of a variant of an air conditioner plan (owner = the variant); tok finds the owner again
    const windowsSec = (hint = "scheduleHint", owner = sc, path = `schedules/${i}`, tok = `${i}`, title = true) => `      <div class="${title ? "sec" : "vwin"}">${title ? `<h4>${this.t("planWindows")}</h4>` : ""}
        ${owner.entries.map((e, j) => `<div class="entry">
          <div class="days"><button class="chip wide ${e.daytype === "workday" ? "on" : ""}" data-entry-daytype="${tok}.${j}.workday">${this.t("dayWork")}</button>
            <button class="chip wide ${e.daytype === "free" ? "on" : ""}" data-entry-daytype="${tok}.${j}.free">${this.t("dayFree")}</button>
            <button class="chip wide ${e.daytype === "last_workday" ? "on" : ""}" title="${this.t("dayLastWorkHint")}" data-entry-daytype="${tok}.${j}.last_workday">${this.t("dayLastWork")}</button>
            <button class="chip wide ${e.daytype === "last_free" ? "on" : ""}" title="${this.t("dayLastFreeHint")}" data-entry-daytype="${tok}.${j}.last_free">${this.t("dayLastFree")}</button>
            ${this.t("days").map((nm, k) => `<button class="chip ${!e.daytype && (e.days || []).includes(k) ? "on" : ""}" data-entry-day="${tok}.${j}.${k}">${nm.slice(0, 2)}</button>`).join("")}</div>
          <div class="tms">
            <span class="tm"><span>${this.t("from")}</span><input type="time" data-bind="${path}/entries/${j}/start" value="${esc(e.start || "06:00")}"></span>
            <span class="tm"><span>${this.t("to")}</span><input type="time" data-bind="${path}/entries/${j}/end" value="${esc(e.end || "22:00")}"></span>
            <button class="chip x" data-rm-entry="${tok}.${j}" title="${this.t("remove")}" aria-label="${this.t("remove")}">×</button></div></div>`).join("")}
        <button class="chip" data-add-entry="${tok}" style="margin-top:8px">+ ${this.t("addWindow")}</button>
        ${hint ? `<div class="sub">${this.t(hint)}</div>` : ""}</div>`;
    const heatingEditor = () => `${head}
      <div class="sec"><h4>${this.t("planTemps")}</h4>
        <div class="inrow">${this._numIn(this.t("lblTarget"), `schedules/${i}/target`, sc.target)}${this._numIn(this.t("lblSetback"), `schedules/${i}/setback`, sc.setback)}${this._numIn(this.t("lblWindow"), `schedules/${i}/window`, sc.window, { placeholder: "–" })}</div>
        <div class="sub">${this.t("planTempsHint")}</div></div>
      <div class="sec"><h4>${this.t("scheduleDevices")}</h4>
        ${floorRows(radiators)}</div>
${windowsSec()}`;
    // the modes to choose from: what the chosen air conditioners offer (all of them while none is chosen); the stored one stays visible
    const acPicked = (sc && sc.entities || []).filter((x) => this._typeOf(x) === "ac");
    const acModeCount = Object.fromEntries(["cool", "heat", "heat_cool", "auto", "dry", "fan_only"].map((m) => [m, acPicked.filter((x) => (((this._hass.states[x] || {}).attributes || {}).hvac_modes || []).includes(m)).length]));
    const acModeOptions = ["cool", "heat", "heat_cool", "auto", "dry", "fan_only"].filter((m) => !acPicked.length || acModeCount[m] > 0 || (sc && (sc.variants || []).some((v) => (v.ac_mode || "cool") === m)));
    // fan speeds and swing modes of the chosen air conditioners (what each device offers itself)
    const attrUnion = (key) => [...new Set(acPicked.flatMap((x) => ((this._hass.states[x] || {}).attributes || {})[key] || []))];
    const fanModes = attrUnion("fan_modes"), swingModes = attrUnion("swing_modes"), swingHModes = attrUnion("swing_horizontal_modes");
    const roomSensors = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "temperature")
      .sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const pickOpts = (list, cur, none) => `<option value="" ${cur ? "" : "selected"}>${none}</option>${[...new Set([...list, ...(cur ? [cur] : [])])].map((x) => `<option value="${esc(x)}" ${cur === x ? "selected" : ""}>${esc(x)}</option>`).join("")}`;
    const variantCard = (v, n) => {
      const path = `schedules/${i}/variants/${n}`;
      return `<div class="sec vcard"><div class="vhead"><h4>${this.t("variantTitle").replace("{n}", n + 1)}</h4>
          ${(sc.variants || []).length > 1 ? `<button class="chip" data-rm-variant="${i}.${n}">${this.t("remove")}</button>` : ""}</div>
        <div class="in2"><label class="in"><span>${this.t("variantSeason")}</span><select data-bind="${path}/season">
            ${[["", "seasonAlways"], ["winter", "seasonWinter"], ["summer", "seasonSummer"]].map(([k, l]) => `<option value="${k}" ${(v.season || "") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label>
          <label class="in"><span>${this.t("acMode")}</span><select data-bind="${path}/ac_mode">
            ${acModeOptions.map((x) => `<option value="${x}" ${(v.ac_mode || "cool") === x ? "selected" : ""}>${this.t(x)}${acModeCount[x] < acPicked.length ? ` (${this.t("acModeSome")})` : acModeCount[x] === 0 ? ` (${this.t("acModeNone")})` : ""}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acTarget"), `${path}/ac_target`, v.ac_target, { placeholder: this.t("acTargetSame") })}</div>
        ${["heat_cool", "auto"].includes(v.ac_mode) ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("acTargetLow"), `${path}/ac_target_low`, v.ac_target_low, { placeholder: this.t("acTargetSame") })}${this._numIn(this.t("acTargetHigh"), `${path}/ac_target_high`, v.ac_target_high, { placeholder: this.t("acTargetSame") })}</div>
          <div class="sub">${this.t("acRangeHint")}</div>` : ""}
        <label class="row" style="margin-top:8px"><input type="checkbox" data-type="bool" data-bind="${path}/ac_off" ${v.ac_off !== false ? "checked" : ""}> ${this.t("acOff")}</label>
        <h5 class="vsub">${this.t("acRooms")}</h5>
        <div class="chips">${(v.sensors || []).map((x, k) => `<span class="tag">${esc(this._name(x))}<button data-rm-vsensor="${i}.${n}.${k}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
        <div class="in2"><label class="in"><span>${this.t("acRoomAdd")}</span><select data-add-vsensor="${i}.${n}"><option value="">${this.t("acRoomPick")}</option>
            ${roomSensors.filter((x) => !(v.sensors || []).includes(x)).map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select></label>
          <label class="in"><span>${this.t("acRoomMode")}</span><select data-bind="${path}/sensor_mode">
            ${[["avg", "acRoomAvg"], ["max", "acRoomMax"], ["min", "acRoomMin"]].map(([k, l]) => `<option value="${k}" ${(v.sensor_mode || "avg") === k ? "selected" : ""}>${this.t(l)}</option>`).join("")}</select></label></div>
        <div class="sub">${this.t("acRoomsHint")}</div>
        <h5 class="vsub">${this.t("acFanSwing")}</h5>
        <div class="in2"><label class="in"><span>${this.t("acFan")}</span><select data-bind="${path}/fan_mode">${pickOpts(fanModes, v.fan_mode, this.t("acTargetSame"))}</select></label>
          <label class="in"><span>${this.t("acSwing")}</span><select data-bind="${path}/swing_mode">${pickOpts(swingModes, v.swing_mode, this.t("acTargetSame"))}</select></label>
          ${swingHModes.length || v.swing_horizontal_mode ? `<label class="in"><span>${this.t("acSwingH")}</span><select data-bind="${path}/swing_horizontal_mode">${pickOpts(swingHModes, v.swing_horizontal_mode, this.t("acTargetSame"))}</select></label>` : ""}</div>
        <label class="in" style="margin-top:8px"><span>${this.t("acPreset")}</span><select data-bind="${path}/preset_mode">${pickOpts(attrUnion("preset_modes"), v.preset_mode, this.t("acTargetSame"))}</select></label>
        <h5 class="vsub">${this.t("acConditions")}</h5>
        <div class="in2">${this._numIn(this.t("acOutMin"), `${path}/outdoor_min`, v.outdoor_min, { min: -40, max: 50, step: 1, placeholder: "–" })}${this._numIn(this.t("acOutMax"), `${path}/outdoor_max`, v.outdoor_max, { min: -40, max: 50, step: 1, placeholder: "–" })}</div>
        <div class="sub">${this.t("acOutHint")}</div>
        <div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("acPvSensor")}</span><select data-bind="${path}/pv_sensor"><option value="" ${v.pv_sensor ? "" : "selected"}>${this.t("none")}</option>
            ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && ["power", "energy"].includes(this._hass.states[x].attributes.device_class) || x === v.pv_sensor).sort((a, b) => this._name(a).localeCompare(this._name(b)))
              .map((x) => `<option value="${esc(x)}" ${v.pv_sensor === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acPvMin"), `${path}/pv_min`, v.pv_min, { min: 0, max: 100000, step: 100, unit: "W", placeholder: "1500" })}
          ${this._numIn(this.t("acPvDelta"), `${path}/pv_delta`, v.pv_delta, { min: 0, max: 10, step: 0.5, placeholder: "1.5" })}</div>
        <div class="sub">${this.t("acPvHint")}</div>
        ${v.ac_mode === "dry" ? `<div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("acHumSensor")}</span><select data-bind="${path}/humidity_sensor"><option value="" ${v.humidity_sensor ? "" : "selected"}>${this.t("none")}</option>
            ${Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.") && this._hass.states[x].attributes.device_class === "humidity" || x === v.humidity_sensor).sort((a, b) => this._name(a).localeCompare(this._name(b)))
              .map((x) => `<option value="${esc(x)}" ${v.humidity_sensor === x ? "selected" : ""}>${esc(this._name(x))}</option>`).join("")}</select></label>
          ${this._numIn(this.t("acHumTarget"), `${path}/humidity_target`, v.humidity_target, { min: 20, max: 90, step: 1, unit: "%", placeholder: "55" })}</div>
        <div class="sub">${this.t("acHumHint")}</div>` : ""}
        <h5 class="vsub">${this.t("planWindows")}</h5>
        ${windowsSec("", v, path, `${i}~${n}`, false)}</div>`;
    };
    const acEditor = () => `${head}
      <div class="sec"><h4>${this.t("scheduleDevices")}</h4>
        ${acs.length ? floorRows(acs) : `<div class="sub">${this.t("noAcs")}</div>`}</div>
      <div class="sec"><h4>${this.t("acSettings")}</h4><div class="sub" style="margin-top:0">${this.t("acHint")}</div></div>
      ${(sc.variants || []).map(variantCard).join("")}
      <button class="chip save" data-add-variant="${i}" style="margin-top:4px">+ ${this.t("addVariant")}</button>`;
    const coverEditor = () => {
      const covers = Object.keys(d.covers || {}).filter((id) => this._hass.states[id]);
      const gs = d.cover_settings || {};
      return `${head}
      <div class="sec"><h4>${this.t("scheduleCovers")}</h4>
        ${covers.length ? floorRows(covers)
          : `<div class="sub">${this.t("noCoverToAdd")} <button class="chip" data-tab="covers">${this.t("coversTab")}</button></div>`}</div>
      <div class="sec"><h4>${this.t("planWindows")}</h4>
        ${sc.entries.map((e, j) => `<div class="entry">
          <div class="days"><button class="chip wide ${e.daytype === "workday" ? "on" : ""}" data-entry-daytype="${i}.${j}.workday">${this.t("dayWork")}</button>
            <button class="chip wide ${e.daytype === "free" ? "on" : ""}" data-entry-daytype="${i}.${j}.free">${this.t("dayFree")}</button>
            <button class="chip wide ${e.daytype === "last_workday" ? "on" : ""}" title="${this.t("dayLastWorkHint")}" data-entry-daytype="${i}.${j}.last_workday">${this.t("dayLastWork")}</button>
            <button class="chip wide ${e.daytype === "last_free" ? "on" : ""}" title="${this.t("dayLastFreeHint")}" data-entry-daytype="${i}.${j}.last_free">${this.t("dayLastFree")}</button>
            ${this.t("days").map((nm, k) => `<button class="chip ${!e.daytype && (e.days || []).includes(k) ? "on" : ""}" data-entry-day="${i}.${j}.${k}">${nm.slice(0, 2)}</button>`).join("")}</div>
          <div class="tms">
            <span class="tm"><span>${this.t("openAt")}</span><input type="time" data-bind="schedules/${i}/entries/${j}/start" value="${esc(e.start || "06:30")}"></span>
            <span class="tm"><span>${this.t("closeAt")}</span><input type="time" data-bind="schedules/${i}/entries/${j}/end" value="${esc(e.end || "21:00")}"></span>
            <button class="chip x" data-rm-entry="${i}.${j}" title="${this.t("remove")}" aria-label="${this.t("remove")}">×</button></div></div>`).join("")}
        <button class="chip" data-add-entry="${i}" style="margin-top:8px">+ ${this.t("addWindow")}</button></div>
      <div class="sec"><h4>${this.t("coverPositions")}</h4>
        <div class="inrow">${this._posIn(this.t("cvOpenPos"), `schedules/${i}/open_position`, sc.open_position, gs.open_position ?? 100)}${this._posIn(this.t("cvClosePos"), `schedules/${i}/close_position`, sc.close_position, gs.close_position ?? 0)}</div>
        <div class="sub">${this.t("coverScheduleHint")}</div></div>`;
    };
    const editor = !sc ? `<div class="sub">${this.t("noSchedules")}</div>` : isCover(sc) ? coverEditor() : isAc(sc) ? acEditor() : heatingEditor();
    return `<div class="md">
      <div class="mlist"><div class="list">${list || `<div class="sub" style="padding:6px">${this.t("noSchedules")}</div>`}</div>
        <button class="chip save" style="margin-top:8px;width:100%;justify-content:center" data-add-schedule="heating">+ ${this.t("newHeatingSchedule")}</button>
        <button class="chip save" style="margin-top:6px;width:100%;justify-content:center" data-add-schedule="ac">+ ${this.t("newAcSchedule")}</button>
        <button class="chip save" style="margin-top:6px;width:100%;justify-content:center" data-add-schedule="cover">+ ${this.t("newCoverSchedule")}</button></div>
      <div class="mdetail">${editor}</div></div>`;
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

  _toggleCover(id) {
    if (id in this._draft.covers) delete this._draft.covers[id];
    else this._draft.covers[id] = {};
    this._selCover = id;
  }

  /** Electric floor heaters: each with its own plan, presence and PV surplus. */
  _setElectric() {
    const d = this._draft, list = d.electric_heaters || (d.electric_heaters = []);
    const st = Object.fromEntries((this._electric || []).map((x) => [x.id, x]));
    const ents = Object.keys(this._hass.states).filter((x) => /^(climate|switch|input_boolean)\./.test(x) && !this._draft.entities.includes(x)).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const sensors = Object.keys(this._hass.states).filter((x) => x.startsWith("sensor.")).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const opts = (ids, cur) => ids.map((x) => `<option value="${esc(x)}" ${cur === x ? "selected" : ""}>${esc(this._name(x))} · ${esc(x)}</option>`).join("");
    const plans = d.schedules.filter((s) => (s.kind || "heating") === "heating");
    const reason = { window: "elReasonWindow", outside: "elReasonOutside", away: "elReasonAway", pv: "elReasonPv", summer: "elReasonSummer", vacation: "elReasonVacation", managed: "elReasonManaged", unavailable: "elReasonUnavailable", no_sensor: "elReasonNoSensor", unsupported: "elReasonUnsupported" };
    const cards = list.map((h, i) => {
      const s = st[h.id], b = `electric_heaters/${i}`;
      const isSwitch = h.entity && !h.entity.startsWith("climate.");
      const people = Object.keys(this._hass.states).filter((x) => (x.startsWith("person.") || x.startsWith("device_tracker.")) && !(h.presence || []).includes(x)).sort((a, c) => this._name(a).localeCompare(this._name(c)));
      return `<div class="scard"><h3>${esc(h.name || this._name(h.entity) || h.id)}</h3>
        ${s ? `<div class="sub" style="margin-top:0">${s.temp != null ? `${Number(s.temp).toFixed(1)} ${esc(this._hass.config.unit_system.temperature)}` : "–"} → ${s.wish != null ? Number(s.wish).toFixed(1) : "–"} · ${s.on === true ? "🔥" : s.on === false ? "○" : ""} ${this.t(reason[s.reason] || "elReasonWindow")}</div>` : ""}
        <label class="in" style="margin-top:10px"><span>${this.t("elName")}</span><input type="text" data-bind="${b}/name" value="${esc(h.name || "")}"></label>
        <label class="in" style="margin-top:10px"><span>${this.t("elEntity")}</span><select data-bind="${b}/entity" data-rerender="1"><option value="">${this.t("none")}</option>${opts(ents.includes(h.entity) ? ents : [...ents, h.entity].filter(Boolean), h.entity)}</select></label>
        <label class="in" style="margin-top:10px"><span>${this.t("elTempSensor")}${isSwitch ? " *" : ""}</span><select data-bind="${b}/sensor"><option value="">${this.t("none")}</option>${opts(sensors, h.sensor)}</select></label>
        <div class="in2" style="margin-top:10px">${this._numIn(this.t("elTarget"), `${b}/target`, h.target, { placeholder: "22" })}${this._numIn(this.t("elSetback"), `${b}/setback`, h.setback, { placeholder: "17" })}</div>
        ${isSwitch ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("elHyst"), `${b}/hysteresis`, h.hysteresis, { min: 0.2, max: 5, step: 0.1, placeholder: "0.5", unit: "K" })}</div><div class="sub">${this.t("elSwitchHint")}</div>` : ""}
        <label class="in" style="margin-top:10px"><span>${this.t("elPlan")}</span><select data-bind="${b}/schedule"><option value="">${this.t("elPlanNone")}</option>${plans.map((p) => `<option value="${esc(p.id)}" ${h.schedule === p.id ? "selected" : ""}>${esc(p.name || p.id)}</option>`).join("")}</select></label>
        <div class="sub">${this.t("elPlanHint")}</div>
        <div style="margin-top:10px"><span class="sub">${this.t("elPresence")}</span>
          <div class="chips">${(h.presence || []).map((x) => `<span class="tag">${esc(this._name(x))}<button data-arr="${b}/presence" data-val="${esc(x)}" aria-label="${esc(this.t("remove"))}">×</button></span>`).join("")}</div>
          <select data-add-elec-presence="${i}"><option value="">${this.t("elPresenceAdd")}</option>${people.map((x) => `<option value="${esc(x)}">${esc(this._name(x))}</option>`).join("")}</select>
          <div class="sub">${this.t("elPresenceHint")}</div></div>
        <label class="in" style="margin-top:10px"><span>${this.t("elPv")}</span><select data-bind="${b}/pv_sensor"><option value="">${this.t("none")}</option>${opts(sensors, h.pv_sensor)}</select></label>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("elPvMin"), `${b}/pv_min`, h.pv_min, { min: 0, max: 100000, step: 50, unit: "W", placeholder: "1500" })}${this._numIn(this.t("elPvDelta"), `${b}/pv_delta`, h.pv_delta, { min: 0, max: 10, step: 0.5, unit: "K", placeholder: "2" })}</div>
        <div class="sub">${this.t("elPvHint")}</div>
        <button class="chip" style="margin-top:12px" data-del-electric="${i}">${this.t("elRemove")}</button></div>`;
    }).join("");
    return `<div class="sub" style="margin-bottom:10px">${this.t("elHint")}</div>${cards}
      <button class="chip save" style="width:100%;justify-content:center" data-add-electric="1">+ ${this.t("elAdd")}</button>`;
  }

  _toggle(path, val) {
    const [o, k] = this._path(path);
    const arr = o[k] || (o[k] = []);
    const i = arr.indexOf(val);
    if (i >= 0) arr.splice(i, 1); else arr.push(val);
  }
  };
}
