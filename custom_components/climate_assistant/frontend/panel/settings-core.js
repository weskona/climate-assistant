// Panel part "settings-core": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // ---------------------------------------------------------------- settings
  /** The editable copy of the saved configuration (also used again after saving, so ids and defaults are in sync). */
  _buildDraft() {
    this._draft = clone(this._config);
    this._normalizeDraft();
    this._orig = JSON.stringify(this._draft);
  }

  /** Bring a draft (also an imported backup) into the shape the editors rely on. */
  _normalizeDraft() {
    const d = this._draft;
    const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
    d.entities = (Array.isArray(d.entities) ? d.entities : []).filter((x) => typeof x === "string");
    d.presence_entities = (Array.isArray(d.presence_entities) ? d.presence_entities : []).filter((x) => typeof x === "string");
    d.observed_sensors = (Array.isArray(d.observed_sensors) ? d.observed_sensors : []).filter((x) => typeof x === "string");
    d.room_loads = obj(d.room_loads);
    d.comfort = obj(d.comfort);
    d.comfort_rooms = obj(d.comfort_rooms);
    d.electric_heaters = (Array.isArray(d.electric_heaters) ? d.electric_heaters : []).filter((h) => h && typeof h === "object" && h.id).map((h) => ({ ...h, presence: Array.isArray(h.presence) ? h.presence : [] }));
    for (const [id, dv] of Object.entries(obj(d.devices))) { // values an earlier version kept on the thermostat move to its room
      const old = ClimateAssistantPanel.LOAD_KEYS.filter((k) => dv && dv[k] !== undefined && dv[k] !== "");
      if (!old.length) continue;
      const key = this._loc(id).areaId || id, tgt = (d.room_loads[key] = obj(d.room_loads[key]));
      for (const k of old) { if (tgt[k] === undefined || tgt[k] === "") tgt[k] = dv[k]; dv[k] = ""; }
    }
    d.profiles = obj(d.profiles);
    if (!d.devices || typeof d.devices !== "object" || Array.isArray(d.devices)) d.devices = {};
    for (const [k, v] of Object.entries(d.devices)) d.devices[k] = obj(v);
    if (!Array.isArray(d.schedules)) d.schedules = [];
    d.schedules = d.schedules.filter((sc) => sc && typeof sc === "object").map((sc) => ({ ...sc, entities: Array.isArray(sc.entities) ? sc.entities : [], entries: (Array.isArray(sc.entries) ? sc.entries : []).filter((e) => e && typeof e === "object") }));
    for (const sc of d.schedules) { // an air conditioner plan of the first version (one mode, one set of windows) is one variant
      if (sc.kind === "ac" && !Array.isArray(sc.variants)) {
        sc.variants = [{ season: "", ac_mode: sc.ac_mode || "cool", ac_target: sc.ac_target ?? "", ac_off: sc.ac_off !== false, entries: sc.entries }];
        sc.entries = [];
        delete sc.ac_mode; delete sc.ac_target; delete sc.ac_off;
      }
      if (sc.kind === "ac") sc.variants = sc.variants.filter((v) => v && typeof v === "object").map((v) => ({ ...v, entries: Array.isArray(v.entries) ? v.entries : [], sensors: Array.isArray(v.sensors) ? v.sensors : [] }));
    }
    if (!d.covers || typeof d.covers !== "object" || Array.isArray(d.covers)) d.covers = {};
    for (const [k, v] of Object.entries(d.covers)) d.covers[k] = obj(v);
    if (!Array.isArray(d.ignored_contacts)) d.ignored_contacts = [];
    this._draft.devices = this._draft.devices || {};
    this._draft.plan = { target: 21, setback: 17, ...(this._draft.plan || {}) };
    // entries from the older slot-based format (single "time") become time windows
    this._draft.schedules = (this._draft.schedules || []).map((sc) => ({
      ...sc, entries: (sc.entries || []).map((e) => ({ days: e.days || [], ...(e.daytype ? { daytype: e.daytype } : {}), start: e.start ?? e.time ?? "06:00", end: e.end ?? "22:00" })),
    }));
    // temperatures belong to the heating plan now: plans without them take over the former global values
    const gp = this._draft.plan;
    for (const sc of this._draft.schedules) {
      if (sc.target === undefined) sc.target = gp.target;
      if (sc.setback === undefined) sc.setback = gp.setback;
      if (sc.window === undefined && gp.window !== undefined) sc.window = gp.window;
    }
    this._draft.ignored_contacts = this._draft.ignored_contacts || [];
    this._windowFilter = "";
    this._bulkOpen = false;
    this._draft.covers = this._draft.covers || {};
    for (const c of Object.values(this._draft.covers)) {
      if (c.azimuth_range !== undefined) { // one value for both sides became left and right
        if (c.azimuth_left === undefined) c.azimuth_left = c.azimuth_range;
        if (c.azimuth_right === undefined) c.azimuth_right = c.azimuth_range;
        delete c.azimuth_range;
      }
    }
    this._draft.cover_settings = this._draft.cover_settings || {};
    const cset = this._draft.cover_settings;
    if (cset.outdoor_sensor && (cset.outdoor_min === undefined || cset.outdoor_min === "" || cset.outdoor_min === null)) cset.outdoor_min = this._recommendedOutdoorMin(); // the recommended minimum (by latitude) is shown as the value
    this._draft.heating = { ...(this._draft.heating || {}) };
    this._draft.heating_apply = { ...(this._draft.heating_apply || {}) };
    this._draft.heating_detect = { ...(this._draft.heating_detect || {}) };
    this._draft.awnings = Object.fromEntries(Object.entries(this._draft.awnings || {}).map(([k, v]) => [k, { ...(v && typeof v === "object" ? v : {}) }]));
    this._draft.heating_integration = this._draft.heating_integration || "";
    // the sunset action is a setting of each shutter (tick + position): take over what its schedule or the general settings said
    for (const [id, c] of Object.entries(this._draft.covers)) {
      if (c.sunset_follow !== undefined) continue;
      if (c.sunset_position !== undefined && c.sunset_position !== "" && c.sunset_position !== null) { c.sunset_follow = true; continue; }
      const sc = this._draft.schedules.find((s) => s.kind === "cover" && s.enabled !== false && (s.entities || []).includes(id) && s.sunset_position !== undefined && s.sunset_position !== "" && s.sunset_position !== null);
      const old = sc ? sc.sunset_position : this._draft.cover_settings.sunset_position;
      if (old !== undefined && old !== "" && old !== null) { c.sunset_follow = true; c.sunset_position = old; } else c.sunset_follow = false;
    }
  }

  /** The measured heat load of the house (from the heating analysis), asked once when the settings open. */
  async _loadHouse() {
    const hasElectric = Object.values(this._config.room_loads || {}).some((c) => c && c.power_sensor);
    if (!Object.values(this._config.heating || {}).some(Boolean) && !hasElectric) { this._house = null; this._elec = {}; return; }
    try {
      const r = await this._hass.callWS({ type: "climate_assistant/get_heating", days: 28 });
      this._elec = Object.fromEntries(((r && r.electric) || []).map((e) => [e.key, e.peak_w]));
      const k = (r && r.kpis) || {};
      this._house = k.house_design_w ? { design: k.house_design_w, perK: k.house_w_per_k, days: k.house_days, incl: !!k.house_incl_dhw } : null;
    } catch (e) { this._house = null; }
    if (this._view === "settings" && ["devices", "load"].includes(this._tab)) this._renderSettings();
  }

  _openSettings() {
    this._loadHouse();
    this._view = "settings";
    this._buildDraft();
    this._selCover = null;
    if (!["general", "devices", "ac", "windows", "schedules", "covers", "overview", "heating", "load", "electric", "backup"].includes(this._tab)) this._tab = "devices";
    this._selDev = null;
    this._selPlan = 0;
    this._savedNote = false;
    this._error = "";
    this._renderSettings();
  }

  _isDirty() { return JSON.stringify(this._draft) !== this._orig; }

  _updateDirty() {
    const el = this._root.querySelector(".dirty");
    if (el) el.hidden = !this._isDirty();
    const note = this._root.querySelector(".saved");
    if (note && this._isDirty()) note.hidden = true;
  }

  /** The object that holds the time windows a token points to: "3" = schedule 3, "3~1" = variant 1 of schedule 3. */
  _entryOwner(token) {
    const [si, vi] = String(token).split("~");
    const sc = this._draft.schedules[Number(si)];
    return vi === undefined ? sc : sc.variants[Number(vi)];
  }

  _entryKindOf(token) { return this._draft.schedules[Number(String(token).split("~")[0])].kind; }

  /** "radiator" or "ac": the choice in the draft, else what the backend recognised, else the modes the device offers. */
  _typeOf(id, src = null) {
    const chosen = (((src || this._draft).devices || {})[id] || {}).device_type;
    if (chosen === "radiator" || chosen === "ac") return chosen;
    const known = (this._managed[id] || {}).device_type;
    if (known) return known;
    const modes = ((this._hass.states[id] || {}).attributes || {}).hvac_modes || [];
    return modes.includes("cool") || modes.includes("heat_cool") ? "ac" : "radiator";
  }

  _climateIds() {
    const all = Object.keys(this._hass.states).filter((id) => id.startsWith("climate."));
    for (const id of this._draft.entities) if (!all.includes(id)) all.push(id);
    return all.sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }

  _renderSettings() {
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("settings")}</span>`;
    this._markHeader();
    const d = this._draft;
    const nav = [["overview", "overview", ""], ["general", "general", ""], ["schedules", "schedules", d.schedules.length], ["rooms", "roomsTab", this._roomIndex().length], ["heating", "heatingTab", ""], ["electric", "electricTab", d.electric_heaters.length || ""], ["backup", "backupTitle", ""]];
    // the former tabs (thermostats, air conditioners, shutters, windows, heat load) are tabs of a room now
    const legacy = { devices: "trv", ac: "ac", covers: "covers", windows: "windows", load: "load" };
    if (legacy[this._tab]) { this._roomTab = legacy[this._tab]; this._tab = "rooms"; }
    const body = { general: () => this._setGeneral(), rooms: () => this._setRooms(), schedules: () => this._setPlans(), overview: () => this._setOverview(), heating: () => this._setHeating(), electric: () => this._setElectric(), backup: () => this._setBackup() }[this._tab]();
    const scroll = window.scrollY;
    const listTop = (R.querySelector(".list") || {}).scrollTop || 0;
    R.querySelector(".grid").innerHTML = `<div class="setwrap">
      <div class="set">
        <nav class="snav">${nav.map(([k, l, n]) => `<button class="snb ${this._tab === k ? "on" : ""}" data-tab="${k}"><span>${this.t(l)}</span>${n === "" ? "" : `<small>${n}</small>`}</button>`).join("")}</nav>
        <section class="sbody">${body}</section>
      </div>
      <div class="sbar">
        <span class="dirty" ${this._isDirty() ? "" : "hidden"}>● ${this.t("unsaved")}</span>
        <span class="saved" ${this._savedNote && !this._isDirty() ? "" : "hidden"}>✓ ${this.t("saved")}</span>
        <span class="err" ${this._error ? "" : "hidden"}>${esc(this._error)}</span>
        <button class="chip" data-act="cancel">${this.t("cancel")}</button>
        <button class="chip save" data-act="save">${this.t("save")}</button>
      </div></div>`;
    const list = R.querySelector(".list");
    if (list) list.scrollTop = listTop;
    window.scrollTo(0, scroll);
  }

  /** Keys that make up the settings: they go into a backup file and come back from one. */
  static BACKUP_KEYS = ["entities", "profiles", "plan", "devices", "schedules", "covers", "cover_settings", "area_windows", "keep_heating", "summer_invert", "heating_detect", "awnings", "comfort", "comfort_rooms", "humidity_boost",
    "summer_entity", "vacation_entity", "workday_entity", "ignored_contacts", "tilt_threshold", "door_delay", "window_alert", "notify_service",
    "presence_entities", "observed_sensors", "room_loads", "electric_heaters", "away_delay", "away_cool", "building_standard", "energy_price", "energy_price_entity", "electricity_price", "electricity_price_entity", "weather_entity", "assumptions", "heating_type", "heating", "heating_integration", "heating_apply", "heating_pulse_m3", "heating_kwh_per_m3", "heating_kwh_per_pulse"];

  _exportBackup() {
    const config = {};
    for (const k of ClimateAssistantPanel.BACKUP_KEYS) if (this._draft[k] !== undefined) config[k] = this._draft[k];
    const blob = new Blob([JSON.stringify({ climate_assistant_backup: 1, exported: new Date().toISOString(), config }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `climate-assistant-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /** The activity log (with the shutter states) as a file: to look at why something did not happen. */
  async _exportLog() {
    try {
      const data = await this._hass.callWS({ type: "climate_assistant/export_log" });
      const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `climate-assistant-log-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      this._error = String((e && e.message) || e);
      this._renderSettings();
    }
  }

  /** The recorded room series (history, windows, air, heat-up) as a file: for looking at the room evaluation with real data. */
  async _exportRoomData() {
    try {
      const data = await this._hass.callWS({ type: "climate_assistant/export_room_data" });
      const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `climate-assistant-room-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      this._error = String((e && e.message) || e);
      this._renderSettings();
    }
  }

  /** Read a backup file into the unsaved draft: nothing is stored until the user saves. */
  async _importBackup(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.climate_assistant_backup !== 1 || typeof data.config !== "object") throw new Error("format");
      for (const k of ClimateAssistantPanel.BACKUP_KEYS) if (data.config[k] !== undefined) this._draft[k] = data.config[k];
      this._normalizeDraft(); // a hand-made or old file must not break the editors
      this._error = "";
      this._renderSettings();
      this._updateDirty();
    } catch (e) {
      this._error = this.t("importError");
      this._renderSettings();
    }
  }

  async _saveSettings() {
    if (this._saving) return; // a second click while the first save is on its way
    this._saving = true;
    try { await this._saveSettingsNow(); } finally { this._saving = false; }
  }

  async _saveSettingsNow() {
    const d = this._draft;
    const schedules = d.schedules.map((sc) => ({
      id: sc.id, name: sc.name || "Schedule", enabled: sc.enabled !== false, kind: ["cover", "ac"].includes(sc.kind) ? sc.kind : "heating", // every kind keeps its kind when saved
      target: sc.target ?? "", setback: sc.setback ?? "", window: sc.window ?? "", 
      open_position: sc.open_position ?? "", close_position: sc.close_position ?? "", sunset_position: "",
      entities: sc.entities || [],
      entries: sc.entries.map((e) => ({ days: (e.days || []).slice().sort(), daytype: e.daytype || "", start: e.start || "06:00", end: e.end || "22:00" })),
      ...(sc.kind !== "ac" && sc.kind !== "cover" && sc.ac_mode !== undefined ? { ac_mode: sc.ac_mode, ac_target: sc.ac_target ?? "", ac_off: sc.ac_off !== false } : {}), // an older heating plan keeps its air conditioner part
      ...(sc.kind === "ac" ? { variants: (sc.variants || []).map((v) => ({ season: v.season || "", ac_mode: v.ac_mode || "cool", ac_target: v.ac_target ?? "", ac_off: v.ac_off !== false,
        sensors: v.sensors || [], sensor_mode: v.sensor_mode || "avg", fan_mode: v.fan_mode || "", swing_mode: v.swing_mode || "", swing_horizontal_mode: v.swing_horizontal_mode || "", preset_mode: v.preset_mode || "",
        ac_target_low: v.ac_target_low ?? "", ac_target_high: v.ac_target_high ?? "", outdoor_min: v.outdoor_min ?? "", outdoor_max: v.outdoor_max ?? "", pv_sensor: v.pv_sensor || "", pv_min: v.pv_min ?? "", pv_delta: v.pv_delta ?? "", humidity_sensor: v.humidity_sensor || "", humidity_target: v.humidity_target ?? "",
        entries: v.entries.filter(Boolean).map((e) => ({ days: (e.days || []).slice().sort(), daytype: e.daytype || "", start: e.start || "06:00", end: e.end || "22:00" })) })) } : {}),
    }));
    const devices = {};
    for (const id of d.entities) {
      const c = d.devices[id] || {};
      devices[id] = { use_area_windows: c.use_area_windows !== false, window_sensors: c.window_sensors || [], temp_sensor: c.temp_sensor || "", humidity_sensor: c.humidity_sensor || "", co2_sensor: c.co2_sensor || "", valve_sensor: c.valve_sensor || "" };
      if (c.window_open_delay !== undefined) devices[id].window_open_delay = c.window_open_delay;
      if (c.window_close_delay !== undefined) devices[id].window_close_delay = c.window_close_delay;
      devices[id].door_open_delay = c.door_open_delay ?? "";
      devices[id].preheat_minutes = c.preheat_minutes ?? "";
      devices[id].device_type = c.device_type || "";
      devices[id].cooling_only = !!c.cooling_only;
      devices[id].hide_winter = !!c.hide_winter;
      devices[id].linked_trvs = c.linked_trvs || [];
      for (const k of ["trv_hold", "min_on_minutes", "min_off_minutes", "ac_min_temp", "ac_max_temp", "filter_hours", "radiator_type", "radiator_height", "radiator_length", "radiator_watt", "room_area", "room_height", "floor_heating_m2", "ext_push", "load_watt", "load_wall_len", "load_window_m2", "load_wall", "load_wall_u", "load_glazing", "load_ceiling", "load_floor"]) devices[id][k] = c[k] ?? "";
      for (const k of ["target_temp", "setback_temp", "window_temp"]) devices[id][k] = ""; // moved into the heating plans
    }
    try {
      this._config = await this._hass.callWS({
        type: "climate_assistant/set_config", entities: d.entities, profiles: d.profiles, area_windows: d.area_windows !== false, keep_heating: d.keep_heating !== false, summer_invert: !!d.summer_invert, heating_detect: d.heating_detect || {}, comfort: d.comfort || {}, comfort_rooms: d.comfort_rooms || {}, electric_heaters: (d.electric_heaters || []).filter((h) => h.entity).map((h) => ({ id: h.id, name: h.name || "", entity: h.entity, sensor: h.sensor || "", target: h.target ?? "", setback: h.setback ?? "", hysteresis: h.hysteresis ?? "", schedule: h.schedule || "", presence: h.presence || [], pv_sensor: h.pv_sensor || "", pv_min: h.pv_min ?? "", pv_delta: h.pv_delta ?? "" })), humidity_boost: !!d.humidity_boost, door_delay: d.door_delay ?? "", away_cool: d.away_cool ?? "", building_standard: d.building_standard || "", energy_price: d.energy_price ?? "", energy_price_entity: d.energy_price_entity || "", electricity_price: d.electricity_price ?? "", electricity_price_entity: d.electricity_price_entity || "", weather_entity: d.weather_entity || "", outdoor_station: d.outdoor_station || "", assumptions: d.assumptions || {}, heating_type: d.heating_type || "gas", heating_kwh_per_pulse: d.heating_kwh_per_pulse ?? "", heating: d.heating || {}, heating_integration: d.heating_integration || "", heating_pulse_m3: d.heating_pulse_m3 ?? "", heating_kwh_per_m3: d.heating_kwh_per_m3 ?? "", heating_apply: d.heating_apply || {}, window_alert: d.window_alert ?? "", presence_entities: d.presence_entities || [], observed_sensors: d.observed_sensors || [], room_loads: d.room_loads || {}, away_delay: d.away_delay ?? "", notify_service: d.notify_service || "", summer_entity: d.summer_entity || "", vacation_entity: d.vacation_entity || "", workday_entity: d.workday_entity || "", tilt_threshold: d.tilt_threshold ?? "", ignored_contacts: d.ignored_contacts || [],
        plan: { target: d.plan.target, setback: d.plan.setback, window: d.plan.window ?? "" }, devices, schedules,
        covers: Object.fromEntries(Object.entries(d.covers || {}).map(([id, c]) => [id, {
          azimuth: c.azimuth ?? "", azimuth_left: c.azimuth_left ?? "", azimuth_right: c.azimuth_right ?? "", min_elevation: c.min_elevation ?? "", shade_position: c.shade_position ?? "", tv_entity: c.tv_entity || "", tv_from: c.tv_from ?? "", tv_to: c.tv_to ?? "", tv_position: c.tv_position ?? "", tv_power_min: c.tv_power_min ?? "",
          vent_position: c.vent_position ?? "", contacts: c.contacts || [], no_contacts: c.no_contacts ? true : "", daily: c.daily !== false, lockout_guard: c.lockout_guard === true, vacation_open: c.vacation_open === true, vacation_jitter: c.vacation_jitter ?? "", lift_on_open: c.lift_on_open === true, open_mode: c.open_mode || "", dark_position: c.open_mode === "sunrise" ? (c.dark_position ?? "") : "", close_mode: c.close_mode || "", sunrise_offset: c.sunrise_offset ?? "", sunset_offset: c.sunset_offset ?? "", sunset_follow: c.sunset_follow === true, sunset_position: c.sunset_follow === true ? (c.sunset_position ?? "") : "" }])),
        awnings: d.awnings || {},
        cover_settings: { lux_sensor: (d.cover_settings || {}).lux_sensor || "", outdoor_sensor: (d.cover_settings || {}).outdoor_sensor || "", outdoor_min: (d.cover_settings || {}).outdoor_min ?? "", forecast_high: (d.cover_settings || {}).forecast_high ?? "", forecast_weather: (d.cover_settings || {}).forecast_weather || "", forecast_from: (d.cover_settings || {}).forecast_from || "", forecast_outdoor_min: (d.cover_settings || {}).forecast_outdoor_min ?? "", lux_threshold: (d.cover_settings || {}).lux_threshold ?? "",
          shade_delay: (d.cover_settings || {}).shade_delay ?? "", open_delay: (d.cover_settings || {}).open_delay ?? "", manual_pause: (d.cover_settings || {}).manual_pause ?? "", sunrise_offset: (d.cover_settings || {}).sunrise_offset ?? "", sunset_offset: (d.cover_settings || {}).sunset_offset ?? "",
          sunset_position: "" }, // the sunset action is set per shutter
      });
      // stay on the settings page: take over what was saved (new ids...), clear the "unsaved" mark and say so
      this._buildDraft();
      this._error = "";
      this._savedNote = true;
      clearTimeout(this._savedTimer);
      this._savedTimer = setTimeout(() => { this._savedNote = false; const note = this._root.querySelector(".saved"); if (note) note.hidden = true; }, 2500);
      this._renderSettings();
    } catch (e) {
      this._error = `${this.t("saveError")}: ${e.message || ""}`;
      this._renderSettings();
    }
  }
  };
}
