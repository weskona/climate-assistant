// Panel part "settings-load": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  /** Number input with a small label above and the unit next to it. */
  // -------- panel radiators: type drawings and an estimate of the output
  static RAD_TYPES = ["10", "11", "20", "21", "22", "30", "33", "towel"];
  static RAD_TOWEL_W_PER_M2 = 800; // a towel rail: about 800 W per square metre of its front at 75/65/20 °C (very rough: the design varies a lot, the data sheet is better)
  static RAD_W_PER_M = { "10": 560, "11": 1010, "20": 1000, "21": 1420, "22": 1800, "30": 1400, "33": 2600 }; // typical catalogue values, 75/65/20 °C, height 600 mm, per metre (an estimate: makers differ by about 10-15 %)
  static RAD_HEIGHT = [[300, 0.55], [400, 0.72], [500, 0.87], [600, 1], [900, 1.35]];

  /** Schematic section through a panel radiator, seen from above: wall at the top, the room at the bottom; plates are bars, fins zigzags. */
  _radSvg(type) {
    if (type === "towel") { // a towel rail seen from the front: two side tubes with rungs
      let rungs = "";
      for (let y = 10; y <= 48; y += 7) rungs += `<line x1="26" x2="66" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>`;
      return `<svg viewBox="0 0 92 59" width="92" height="59" aria-hidden="true"><line x1="26" x2="26" y1="5" y2="54" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/><line x1="66" x2="66" y1="5" y2="54" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>${rungs}</svg>`;
    }
    // seen from above as in the maker's section drawings: the wall at the top, the room at the bottom; a panel is a bar, a convector fin is the square wave behind it
    const plates = Number(type[0]), fins = Number(type[1]);
    let body = `<line x1="6" x2="86" y1="4" y2="4" stroke="currentColor" stroke-width="1.1" opacity=".4" stroke-dasharray="2 2"/>`;
    const top = 8, base = 52, step = plates === 3 ? 13 : 16; // y of the front panel; distance of the panels
    const lowest = base - (plates - 1) * step - (fins ? 9 : 0);
    body += `<rect x="6" y="${Math.min(lowest, base - 8)}" width="2.4" height="${base + 4 - Math.min(lowest, base - 8)}" rx="1" fill="currentColor" opacity=".7"/><rect x="83.6" y="${Math.min(lowest, base - 8)}" width="2.4" height="${base + 4 - Math.min(lowest, base - 8)}" rx="1" fill="currentColor" opacity=".7"/>`; // the end caps
    for (let i = 0; i < plates; i++) {
      const y = base - i * step; // the front panel (towards the room) first
      body += `<rect x="10" y="${y}" width="72" height="3.4" rx="1.4" fill="currentColor"/>`;
      if (i < fins) {
        let pts = `12,${y}`;
        for (let x = 12, up = true; x < 78; x += 5, up = !up) pts += ` ${x},${up ? y - 8 : y} ${x + 5},${up ? y - 8 : y}`;
        body += `<polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" opacity=".85"/>`;
      }
    }
    return `<svg viewBox="0 0 92 59" width="92" height="59" aria-hidden="true">${body}</svg>`;
  }

  /** Estimated output of a radiator in watts: at 75/65/20 °C and at the given flow temperature (EN 442: output ~ (mean excess temperature)^1.3). */
  _radPower(cfg, flow) {
    const base = ClimateAssistantPanel.RAD_W_PER_M[cfg.radiator_type];
    const length = Number(cfg.radiator_length), height = Number(cfg.radiator_height), own = Number(cfg.radiator_watt);
    let norm = own > 0 ? own : null;
    if (norm == null && cfg.radiator_type === "towel" && length > 0 && height > 0) norm = ClimateAssistantPanel.RAD_TOWEL_W_PER_M2 * (length / 1000) * (height / 1000);
    if (norm == null && base && length > 0) {
      const t = ClimateAssistantPanel.RAD_HEIGHT;
      let f = 1;
      if (height > 0) {
        f = height <= t[0][0] ? t[0][1] * height / t[0][0] : height >= t[t.length - 1][0] ? t[t.length - 1][1] * height / t[t.length - 1][0] : (() => { const k = t.findIndex((r) => r[0] >= height); const [h0, f0] = t[k - 1], [h1, f1] = t[k]; return f0 + (f1 - f0) * (height - h0) / (h1 - h0); })();
      }
      norm = base * length / 1000 * f;
    }
    if (norm == null) return null;
    const excess = Number(flow) - 5 - 20; // return about 10 K below the flow, room 20 °C
    const now = Number.isFinite(excess) && flow != null ? (excess > 0 ? norm * Math.pow(excess / 49.83, 1.3) : 0) : null;
    return { norm: Math.round(norm / 10) * 10, now: now == null ? null : Math.round(now / 10) * 10, estimated: !(own > 0) };
  }

  static BUILDING_W_PER_M2 = { old: 110, standard: 75, new: 45 }; // design heat load per m2 at about -12 °C outside (rough guide values)

  /** Heat demand of the room of a radiator against the radiators in it (all radiators of the same area), at the current and the coldest outdoor temperature. */
  static FLOOR_W_PER_M2 = 40; // a rough guide for a loop behind a return temperature limiter (low water temperature), not a measurement

  /** Estimated output (W) of the mechanically regulated underfloor heating loops given for these devices. */
  _floorWatt(cfgs) { return Math.round(cfgs.reduce((a, c) => a + (Number(c.floor_heating_m2) > 0 ? Number(c.floor_heating_m2) : 0), 0) * ClimateAssistantPanel.FLOOR_W_PER_M2); }

  _roomCheck(id, flow, outdoor, src = null, houseIn = undefined) {
    const d = src || this._draft;
    const w = ClimateAssistantPanel.BUILDING_W_PER_M2[d.building_standard];
    const house = (houseIn !== undefined ? houseIn : this._house) || null;
    const area = this._loc(id).areaId;
    const group = d.entities.filter((x) => this._typeOf(x, d) !== "ac" && (x === id || (area && this._loc(x).areaId === area)));
    const dev = (x) => (d.devices || {})[x] || {};
    const owner = group.find((x) => Number(dev(x).room_area) > 0);
    if ((!w && !house) || !owner) return null;
    const volume = (x) => Number(dev(x).room_area) * ((Number(dev(x).room_height) || 2.5) / 2.5); // m2, scaled to the usual height
    // all heated rooms (one per area, a radiator without an area is a room of its own) and the volume of those with a size
    const rooms = new Map();
    for (const x of d.entities.filter((e) => this._typeOf(e, d) !== "ac")) {
      const a = this._loc(x).areaId || x;
      if (!rooms.has(a) || (volume(x) > 0 && !(volume(rooms.get(a)) > 0))) rooms.set(a, x);
    }
    const sized = [...rooms.values()].filter((x) => volume(x) > 0);
    const total = sized.reduce((a, x) => a + volume(x), 0);
    const measured = !!house && sized.length === rooms.size && total > 0; // the whole house is distributed by size only if every room has one
    const design = measured ? house.design * volume(owner) / total : w ? w * volume(owner) : null; // W at the design outdoor temperature
    if (design == null) return null;
    const powers = group.map((x) => this._radPower(dev(x), flow)).filter(Boolean);
    const norm = powers.reduce((a, r) => a + r.norm, 0);
    if (!norm) return null;
    const have = flow != null ? powers.reduce((a, r) => a + (r.now || 0), 0) + this._floorWatt(group.map(dev)) : null;
    const need = (outTemp) => design * Math.max(0, (20 - outTemp)) / 32; // linear between 20 °C (no demand) and -12 °C (design)
    const flowFor = (watt) => { const ratio = watt / norm; return ratio > 1 ? null : Math.round(49.83 * Math.pow(ratio, 1 / 1.3) + 25); };
    const now = outdoor != null ? need(outdoor) : null;
    return { design: Math.round(design / 10) * 10, now: now == null ? null : Math.round(now / 10) * 10, have: have == null ? null : Math.round(have / 10) * 10,
      share: now && have != null ? Math.round(have / now * 100) : null, flowNow: now == null ? null : flowFor(now), flowDesign: flowFor(design), partial: powers.length < group.length, rooms: group.length, measured, houseDays: house ? house.days : 0, houseIncl: !!(house && house.incl), houseKnown: !!house, sizedRooms: sized.length, allRooms: rooms.size };
  }

  /** Where the external temperature can be handed to the thermostat itself: a number entity (named like "external temperature") or a service such as a rest_command. */
  _extPushSelect(id, cfg, bind) {
    const h = this._hass;
    const nums = Object.keys(h.states).filter((x) => x.startsWith("number.")).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    const likely = nums.filter((x) => /extern|external|ext_t/i.test(`${x} ${this._name(x)}`));
    const services = ["rest_command", "script"].flatMap((dom) => Object.keys((h.services || {})[dom] || {}).map((k) => `${dom}.${k}`)).sort();
    const opt = (x, label) => `<option value="${esc(x)}" ${cfg.ext_push === x ? "selected" : ""}>${esc(label)}</option>`;
    const isShelly = ((h.entities || {})[id] || {}).platform === "shelly";
    const known = [...nums, ...services, "shelly.auto"];
    return `<span class="lbl" style="margin-top:8px">${this.t("extPush")}</span>
        <select data-bind="${bind("ext_push")}"><option value="">${this.t("none")}</option>
          ${cfg.ext_push && !known.includes(cfg.ext_push) ? opt(cfg.ext_push, cfg.ext_push) : ""}
          ${isShelly || cfg.ext_push === "shelly.auto" ? opt("shelly.auto", this.t("extPushShelly")) : ""}
          ${likely.length ? `<optgroup label="${esc(this.t("extPushNumbers"))}">${likely.map((x) => opt(x, `${this._name(x)} (${x})`)).join("")}</optgroup>` : ""}
          ${services.length ? `<optgroup label="${esc(this.t("extPushServices"))}">${services.map((x) => opt(x, x)).join("")}</optgroup>` : ""}
          <optgroup label="${esc(this.t("extPushOther"))}">${nums.filter((x) => !likely.includes(x)).map((x) => opt(x, `${this._name(x)} (${x})`)).join("")}</optgroup></select>
        <div class="sub">${this.t("extPushHint")}</div>`;
  }

  /** The other radiators in the same room (same area): the room size is the same for all of them. */
  _roomSiblings(id) {
    const area = this._loc(id).areaId;
    if (!area) return [];
    return this._draft.entities.filter((x) => x !== id && this._typeOf(x) !== "ac" && this._loc(x).areaId === area);
  }

  // optional room heat load (rough guide values): U in W/(m²·K), ceiling / floor as [U, share of the temperature difference]
  static LOAD_WALLS = { brick24: 2.1, brick36: 1.6, aerated36: 0.36, brick_ins: 0.3, modern: 0.2, earth_ins: 0.3, earth: 1.2 };
  static LOAD_WALL_SHARE = { earth_ins: 0.45, earth: 0.45 }; // a basement wall against the ground: the ground stays around 5 °C, so it sees a part of the temperature difference
  static LOAD_GLAZING = { single: 5.0, double_old: 2.8, double_low: 1.3, triple: 0.8 };
  static LOAD_CEILING = { heated: [0, 0], attic: [0.8, 0.8], roof_ins: [0.25, 1], flat: [0.3, 1] };
  static LOAD_FLOOR = { heated: [0, 0], cellar: [1.0, 0.5], ground: [0.5, 0.6], outside: [0.5, 1] };

  /** Heat load of a room at -12 °C outside / 20 °C inside from its walls, windows, ceiling, floor and ventilation. Missing inputs are listed, the rest is still added up. */
  _loadCalc(c) {
    const C = ClimateAssistantPanel, area = Number(c.room_area), h = Number(c.room_height) || 2.5, dT = 32;
    const manual = Number(c.load_watt); // a figure from a heat load report replaces the calculation
    if (manual > 0) return { total: manual, wm2: area > 0 ? manual / area : null, manual: true, missing: [], complete: true };
    if (!(area > 0)) return { missing: ["loadMissArea"], complete: false };
    const missing = [];
    const len = Number(c.load_wall_len) > 0 ? Number(c.load_wall_len) : 0, win = Number(c.load_window_m2) > 0 ? Number(c.load_window_m2) : 0;
    const uWall = Number(c.load_wall_u) > 0 ? Number(c.load_wall_u) : C.LOAD_WALLS[c.load_wall];
    if (!len) missing.push("loadMissLen");
    if (len && !uWall) missing.push("loadMissWall");
    if (win && !C.LOAD_GLAZING[c.load_glazing]) missing.push("loadMissGlazing");
    if (!c.load_ceiling) missing.push("loadMissCeiling");
    if (!c.load_floor) missing.push("loadMissFloor");
    const attic = c.load_attic === true; // only a room that is ticked as under the roof / with dormers uses the two areas
    const dormer = attic && Number(c.load_dormer_m2) > 0 ? Number(c.load_dormer_m2) : 0; // dormer walls count as outside wall
    const roof = attic && Number(c.load_roof_m2) > 0 ? Number(c.load_roof_m2) : area; // a room under the roof: the sloping roof area, not the floor area
    const wallA = Math.max(0, len * h + dormer - win);
    const [uc, fc] = C.LOAD_CEILING[c.load_ceiling] || [0, 0], [uf, ff] = C.LOAD_FLOOR[c.load_floor] || [0, 0];
    const parts = {
      wall: (uWall || 0) * wallA * dT * (C.LOAD_WALL_SHARE[c.load_wall] ?? 1), window: (C.LOAD_GLAZING[c.load_glazing] || 0) * win * dT,
      ceiling: uc * fc * roof * dT, floor: uf * ff * area * dT, vent: 0.34 * 0.5 * area * h * dT, // air change 0.5 per hour
    };
    const total = Object.values(parts).reduce((a, b) => a + b, 0);
    return { parts, total, wm2: total / area, missing, complete: !missing.length };
  }

  static LOAD_KEYS = ["load_watt", "load_wall_len", "load_attic", "load_roof_m2", "load_dormer_m2", "load_window_m2", "load_wall", "load_wall_u", "load_glazing", "load_ceiling", "load_floor"];

  /** The rooms for the heat load: every Home Assistant area (with or without a thermostat) and every thermostat that has no area. */
  _loadRooms(src = this._draft) {
    const groups = new Map();
    for (const x of (src.entities || []).filter((e) => this._typeOf(e, src) !== "ac")) {
      const a = this._loc(x).areaId || x;
      if (!groups.has(a)) groups.set(a, []);
      groups.get(a).push(x);
    }
    for (const a of Object.keys(this._hass.areas || {})) if (!groups.has(a)) groups.set(a, []);
    return [...groups.entries()].map(([key, ids]) => ({ key, ids, name: ids.length && key === ids[0] ? this._name(ids[0]) : (((this._hass.areas || {})[key] || {}).name || (ids[0] ? this._name(ids[0]) : key)) }))
      .sort((x, y) => x.name.localeCompare(y.name));
  }

  /** The stored inputs of a room; values an earlier version kept on the thermostat are the fallback. */
  _roomLoadCfg(r, src = this._draft) {
    const loads = (src.room_loads || {})[r.key] || {};
    const dev = (x) => (src.devices || {})[x] || {};
    const legacy = r.ids.map(dev).find((d) => ClimateAssistantPanel.LOAD_KEYS.some((k) => d[k] !== undefined && d[k] !== "")) || {};
    const size = r.ids.map(dev).find((d) => Number(d.room_area) > 0) || {};
    const pick = (k, alt) => (loads[k] !== undefined && loads[k] !== "" ? loads[k] : alt);
    // size and height of a room with a thermostat are the ones of the radiator settings (one value, edited in either place); a room without one keeps its own
    const out = r.ids.length ? { room_area: size.room_area, room_height: size.room_height } : { room_area: pick("room_area", undefined), room_height: pick("room_height", undefined) };
    for (const k of ClimateAssistantPanel.LOAD_KEYS) out[k] = pick(k, legacy[k]);
    out.power_sensor = loads.power_sensor || ""; // a measured electric heating (not part of the heat load inputs)
    return out;
  }

  /** A room with a thermostat counts unless it is switched off; an area without one only when it is switched on (garage, driveway ...). */
  _roomIncluded(r, src = this._draft) {
    const v = ((src.room_loads || {})[r.key] || {}).include;
    return v !== undefined && v !== "" ? !!v : r.ids.length > 0;
  }

  /** The result for one room, or null when it is left out or nothing about its building parts is entered. */
  _roomLoad(r, src = this._draft) {
    if (!this._roomIncluded(r, src)) return null;
    const c = this._roomLoadCfg(r, src);
    const has = ClimateAssistantPanel.LOAD_KEYS.some((k) => c[k] !== undefined && c[k] !== "" && c[k] !== null);
    return has ? this._loadCalc(c) : null;
  }

  /** An electric heating of the room that is only measured (for example a Shelly with a power sensor). */
  _powerSensorField(bind, selected) {
    const st = this._hass.states;
    const ids = Object.keys(st).filter((x) => x.startsWith("sensor.") && (x === selected || (st[x].attributes || {}).device_class === "power" || /^k?w$/i.test(String((st[x].attributes || {}).unit_of_measurement || "").trim()))).sort((a, b) => this._name(a).localeCompare(this._name(b)));
    return `<span class="lbl" style="margin-top:8px">${this.t("elSensor")}</span>
        <select data-bind="${bind}"><option value="">${this.t("elNone")}</option>${ids.map((x) => `<option value="${esc(x)}" ${selected === x ? "selected" : ""}>${esc(this._name(x))} (${esc(x)} = ${esc(st[x].state)} ${esc((st[x].attributes || {}).unit_of_measurement || "")})</option>`).join("")}</select>
        <div class="sub">${this.t("elSensorHint")}</div>`;
  }

  _loadSection(base, cfg, plain = false, ids = []) {
    const C = ClimateAssistantPanel, bind = (k) => `${esc(base)}/${k}`;
    const sel = (key, table, label, names, blank) => `<span class="lbl" style="margin-top:8px">${this.t(label)}</span>
      <select data-bind="${bind(key)}" data-rerender="1"><option value="">${this.t(blank || "loadPick")}</option>${Object.keys(table).map((k) => `<option value="${k}" ${cfg[key] === k ? "selected" : ""}>${esc(this.t(names[k]))}${Array.isArray(table[k]) ? "" : ` (U ${table[k]})`}</option>`).join("")}</select>`;
    const calc = this._loadCalc(cfg);
    const W = (v) => Math.round(v / 10) * 10;
    const parts = calc.manual ? this.t("loadResManual").replace("{w}", W(calc.total)).replace("{m}", calc.wm2 != null ? Math.round(calc.wm2) : "–") : calc.parts ? `${this.t("loadRes").replace("{w}", W(calc.total)).replace("{m}", Math.round(calc.wm2))}
      <small>${this.t("loadParts").replace("{a}", W(calc.parts.wall)).replace("{b}", W(calc.parts.window)).replace("{c}", W(calc.parts.ceiling)).replace("{d}", W(calc.parts.floor)).replace("{e}", W(calc.parts.vent))}</small>` : "";
    const radParts = ids.map((x) => this._radPower(((this._draft.devices || {})[x]) || {}, 55)).filter(Boolean);
    const elecW = Math.round((((this._elec || {})[base.split("/")[1]]) || 0) / 10) * 10; // measured electric heating of the room (its highest power seen)
    const floorW = this._floorWatt(ids.map((x) => ((this._draft.devices || {})[x]) || {})) + elecW;
    const rad = radParts.length || floorW ? { now: radParts.reduce((a, r) => a + (r.now || 0), 0) + floorW } : null; // all radiators of the room, plus an underfloor loop
    const prov = !!(calc.missing && calc.missing.length); // parts are still missing: the heat load is too low, so the comparison is only provisional (grey instead of a green all-clear)
    const vs = calc.total != null && rad && rad.now ? `<div class="sub radres ${prov ? "prov" : rad.now >= calc.total ? "ok" : rad.now >= calc.total * 0.8 ? "mid" : "bad"}">${this.t("loadVsRad").replace("{w}", W(rad.now)).replace("{p}", Math.round(rad.now / calc.total * 100))}${prov ? ` <small>${this.t("loadProv")}</small>` : ""}${floorW - elecW ? `<br><small>${this.t("loadFloorHeating").replace("{w}", floorW - elecW)}</small>` : ""}${elecW ? `<br><small>${this.t("loadElec").replace("{w}", elecW)}</small>` : ""}</div>` : "";
    return `<${plain ? 'div class="sec"' : `details class="sec" ${calc.total != null || cfg.load_wall_len || cfg.load_window_m2 ? "open" : ""}`}>${plain ? "" : `<summary><h4 style="display:inline">${this.t("loadTitle")}</h4></summary>`}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWatt"), bind("load_watt"), cfg.load_watt, { type: "int", min: 20, max: 30000, step: 10, unit: "W", placeholder: "–" })}</div>
        <div class="sub">${this.t("loadWattHint")}</div>
        ${base.startsWith("room_loads/") ? this._powerSensorField(bind("power_sensor"), cfg.power_sensor) : ""}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWallLen"), bind("load_wall_len"), cfg.load_wall_len, { type: "float", min: 0, max: 80, step: 0.1, unit: "m", placeholder: "–" })}
          ${this._numIn(this.t("loadWindow"), bind("load_window_m2"), cfg.load_window_m2, { type: "float", min: 0, max: 80, step: 0.1, unit: "m²", placeholder: "–" })}</div>
        ${sel("load_wall", C.LOAD_WALLS, "loadWall", { brick24: "lwBrick24", brick36: "lwBrick36", aerated36: "lwAerated36", brick_ins: "lwBrickIns", modern: "lwModern", earth_ins: "lwEarthIns", earth: "lwEarth" })}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("loadWallU"), bind("load_wall_u"), cfg.load_wall_u, { type: "float", min: 0.1, max: 4, step: 0.05, unit: "W/m²K", placeholder: "–" })}</div>
        ${sel("load_glazing", C.LOAD_GLAZING, "loadGlazing", { single: "lgSingle", double_old: "lgDoubleOld", double_low: "lgDoubleLow", triple: "lgTriple" })}
        ${sel("load_ceiling", C.LOAD_CEILING, "loadCeiling", { heated: "lcHeated", attic: "lcAttic", roof_ins: "lcRoofIns", flat: "lcFlat" })}
        ${base.startsWith("room_loads/") ? `<label class="row" style="margin-top:10px"><input type="checkbox" data-type="bool" data-rerender="1" data-bind="${bind("load_attic")}" ${cfg.load_attic ? "checked" : ""}> ${this.t("loadAttic")}</label>
        ${cfg.load_attic ? `<div class="in2" style="margin-top:8px">${this._numIn(this.t("loadRoof"), bind("load_roof_m2"), cfg.load_roof_m2, { type: "float", min: 0, max: 300, step: 0.5, unit: "m²", placeholder: "–" })}
          ${this._numIn(this.t("loadDormer"), bind("load_dormer_m2"), cfg.load_dormer_m2, { type: "float", min: 0, max: 80, step: 0.5, unit: "m²", placeholder: "–" })}</div>
        <div class="sub">${this.t("loadRoofHint")}</div>` : ""}` : ""}
        ${sel("load_floor", C.LOAD_FLOOR, "loadFloor", { heated: "lfHeated", cellar: "lfCellar", ground: "lfGround", outside: "lfOutside" })}
        ${parts ? `<div class="sub radres">${parts}</div>` : ""}${vs}
        ${calc.missing && calc.missing.length ? `<div class="sub">${this.t("loadMissing").replace("{list}", calc.missing.map((k) => this.t(k)).join(", "))}</div>` : ""}</${plain ? "div" : "details"}>`;
  }

  _radSection(id, cfg) {
    // a second thermostat in the same room: take over the room size and height of the other one (as long as this one has none)
    let taken = null;
    for (const key of ["room_area", "room_height"]) {
      if (cfg[key] !== undefined && cfg[key] !== "") continue;
      const from = this._roomSiblings(id).find((x) => Number(((this._draft.devices || {})[x] || {})[key]) > 0);
      if (!from) continue;
      this._draft.devices = this._draft.devices || {};
      cfg = this._draft.devices[id] = { ...(this._draft.devices[id] || cfg), [key]: this._draft.devices[from][key] };
      taken = from;
    }
    const flowId = ((this._draft.heating || {}).flow) || "";
    const flowState = flowId && this._hass.states[flowId];
    const flow = flowState && Number.isFinite(parseFloat(flowState.state)) ? parseFloat(flowState.state) : null;
    const power = this._radPower(cfg, flow);
    const outId = ((this._draft.heating || {}).outdoor) || "";
    const outState = outId && this._hass.states[outId];
    const outdoor = outState && Number.isFinite(parseFloat(outState.state)) ? parseFloat(outState.state) : null;
    const room = this._roomCheck(id, flow, outdoor);
    const roomHtml = room ? `<div class="sub radres">${this.t("roomNeed").replace("{w}", room.design)}${room.now != null ? ` · ${this.t("roomNeedNow").replace("{w}", room.now).replace("{t}", Math.round(outdoor))}` : ""}</div>
        ${room.have != null && room.now ? `<div class="sub radres ${room.share >= 100 ? "ok" : room.share >= 70 ? "mid" : "bad"}">${this.t("roomHave").replace("{w}", room.have).replace("{p}", room.share)}</div>` : ""}
        <div class="sub">${room.flowNow != null ? this.t("roomFlowNow").replace("{t}", room.flowNow) : ""} ${room.flowDesign != null ? this.t("roomFlowDesign").replace("{t}", room.flowDesign) : room.flowNow != null || room.now == null ? this.t("roomFlowNever") : ""}${room.flowNow == null && room.flowDesign == null && room.now != null ? this.t("roomFlowNever") : ""}</div>
        ${room.partial ? `<div class="sub">${this.t("roomPartial")}</div>` : ""}
        <div class="sub">${this.t(room.measured ? "roomSrcMeasured" : "roomSrcStandard").replace("{n}", room.houseDays)}${room.measured && room.houseIncl ? " " + this.t("roomSrcDhw") : ""}${room.houseKnown && !room.measured ? " " + this.t("roomSrcSizes").replace("{a}", room.sizedRooms).replace("{b}", room.allRooms) : ""}</div>` : `<div class="sub">${this.t(!(this._draft.building_standard || this._house) ? "roomNoStandard" : Number(cfg.room_area) > 0 ? "roomNeedRad" : "roomNeedMissing")}</div>`;
    const types = ClimateAssistantPanel.RAD_TYPES.map((k) => `<button class="radbtn ${cfg.radiator_type === k ? "on" : ""}" data-rad-dev="${esc(id)}" data-rad-type="${k}" title="${esc(this.t("radDesc" + k))}">${this._radSvg(k)}<span>${esc(k === "towel" ? this.t("radTowel") : this.t("radTypeName").replace("{t}", k))}</span></button>`).join("");
    const bind = (k) => `devices/${esc(id)}/${k}`;
    const result = power ? `<div class="sub radres">${this.t("radNorm").replace("{w}", power.norm)}${power.estimated ? ` (${this.t("radEstimated")})` : ""}${power.now != null ? ` · ${this.t("radNow").replace("{w}", power.now).replace("{t}", Math.round(flow))}` : ""}</div>` : "";
    return `<div class="sec"><h4>${this.t("radTitle")}</h4>
        <div class="radgrid">${types}</div>
        ${cfg.radiator_type ? `<div class="sub">${this.t("radDesc" + cfg.radiator_type)}</div>` : `<div class="sub">${this.t("radPick")}</div>`}
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("radHeight"), bind("radiator_height"), cfg.radiator_height, { type: "int", min: 150, max: 2500, step: 50, unit: "mm", placeholder: "600" })}
          ${this._numIn(this.t("radLength"), bind("radiator_length"), cfg.radiator_length, { type: "int", min: 200, max: 5000, step: 100, unit: "mm", placeholder: "1000" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("radWatt"), bind("radiator_watt"), cfg.radiator_watt, { type: "int", min: 20, max: 20000, step: 10, unit: "W", placeholder: "–" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("roomArea"), bind("room_area"), cfg.room_area, { type: "float", min: 0.5, max: 300, step: 0.5, unit: "m²", placeholder: "–" })}
          ${this._numIn(this.t("roomHeight"), bind("room_height"), cfg.room_height, { type: "float", min: 1.5, max: 6, step: 0.1, unit: "m", placeholder: "2.5" })}</div>
        <div class="in2" style="margin-top:8px">${this._numIn(this.t("floorLabel"), bind("floor_heating_m2"), cfg.floor_heating_m2, { type: "float", min: 1, max: 200, step: 0.5, unit: "m²", placeholder: "–" })}</div>
        <div class="sub">${this.t("floorHint")}</div>
        ${taken ? `<div class="sub">${this.t("roomTaken").replace("{name}", esc(this._name(taken)))}</div>` : ""}
        ${result}${roomHtml}<div class="sub">${this.t("radHint")}</div></div>`;
  }
  };
}
