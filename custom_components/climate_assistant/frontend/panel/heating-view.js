// Panel part "heating-view": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  async _openHeating() {
    this._view = "heating";
    this._markHeader();
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("heatingTitle")}</span>`;
    const token = (this._heatReq = (this._heatReq || 0) + 1);
    if (!this._heat) R.querySelector(".grid").innerHTML = `<div class="empty">…</div>`; // not the previous page under the new title
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_heating", days: this._heatDays || 28 });
      if (token !== this._heatReq) return; // a newer request (another range) is on its way
      this._heat = res;
    } catch (e) {
      if (token !== this._heatReq) return;
      this._heat = null;
    }
    if (this._view === "heating") { this._renderHeating(); this._startHeatLive(); }
  }

  async _setTask(id, state) {
    try { await this._hass.callWS({ type: "climate_assistant/set_task", task_id: id, state }); } catch (e) { /* the list stays as it is */ }
    this._openHeating();
  }

  async _resetTasks(ids) {
    for (const id of ids) { try { await this._hass.callWS({ type: "climate_assistant/set_task", task_id: id, state: "clear" }); } catch (e) { /* next */ } }
    this._openHeating();
  }

  async _heatBackup() {
    try {
      const data = await this._hass.callWS({ type: "climate_assistant/export_heating_data" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
      a.download = "climate-assistant-heating-data.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (e) { this._heatMsg = this.t("bkFail"); this._renderHeating(); }
  }

  async _heatImport(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!confirm(this.t("bkImportConfirm"))) return;
      const r = await this._hass.callWS({ type: "climate_assistant/import_heating_data", data });
      this._heatMsg = this.t("bkDone").replace("{n}", r.days);
    } catch (e) { this._heatMsg = this.t("bkFail"); }
    this._openHeating();
  }

  async _heatResetRooms() {
    if (!confirm(this.t("bkConfirm"))) return;
    try { await this._hass.callWS({ type: "climate_assistant/reset_room_data" }); } catch (e) { /* unchanged */ }
    this._openHeating();
  }

  async _addMarker() {
    const d = this._markerDraft || {};
    if (!String(d.text || "").trim()) return;
    try {
      await this._hass.callWS({ type: "climate_assistant/add_marker", text: String(d.text).trim().slice(0, 80), ...(d.day ? { day: d.day } : {}) });
      this._markerDraft = { text: "", day: "" };
    } catch (e) { /* the page shows the old list */ }
    this._openHeating();
  }

  async _deleteMarker(id) {
    try { await this._hass.callWS({ type: "climate_assistant/delete_marker", marker_id: id }); } catch (e) { /* unchanged */ }
    this._openHeating();
  }

  _heatRows() {
    const h = this._heat || {}, de = String(this._hass.language || "").startsWith("de");
    const L = (a, b) => (de ? a : b);
    const rows = [[L("Monate", "Months")], [L("Monat", "Month"), L("Heizenergie kWh", "Heating kWh"), L("Gesamt kWh", "Total kWh"), L("Gradtage", "Degree days"), L("kWh je Gradtag", "kWh per degree day")]];
    for (const m of h.months || []) rows.push([m.month, m.heat, m.kwh, m.hdd, m.hdd ? (m.heat / m.hdd).toFixed(2) : ""]);
    rows.push([], [L("Räume", "Rooms")], [L("Raum", "Room"), L("Heizstunden", "Heating h"), L("Ventil voll h", "Valve full h"), L("zu kalt h", "too cold h"), L("Ventil Ø %", "Valve avg %"), L("Aufheizen K/h", "Heating up K/h"), L("Auskühl-τ h", "Cooling τ h"), L("Fenster h", "Window h"), L("Fenster Öffnungen", "Window openings")]);
    for (const r of h.rooms || []) rows.push([this._name(r.entity_id), r.heated_h, r.full_h, r.short_h, r.valve_avg, r.rise_rate, r.cool_tau, r.win_h, r.win_n]);
    rows.push([], [L("Empfehlungen", "Recommendations")], [L("Art", "Kind"), L("Jetzt", "Now"), L("Vorschlag", "Suggestion")]);
    for (const r of h.recommendations || []) rows.push([r.kind, r.current ?? "", r.suggest ?? ""]);
    return rows;
  }

  _heatCsv() {
    if (!this._heat) return;
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "\ufeff" + this._heatRows().map((r) => r.map(q).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "climate-assistant-heating.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  _heatPrint() {
    if (!this._heat) return;
    const w = window.open("", "_blank");
    if (!w) return;
    const body = this._heatRows().map((r) => (r.length ? `<tr>${r.map((c, i) => (r.length === 1 ? `<th colspan="9" style="text-align:left;padding-top:14px">${esc(c)}</th>` : `<td>${esc(c ?? "")}</td>`)).join("")}</tr>` : "")).join("");
    w.document.write(`<!doctype html><meta charset="utf-8"><title>Climate Assistant</title><style>body{font:13px sans-serif;margin:24px}table{border-collapse:collapse}td,th{border-bottom:1px solid #ccc;padding:3px 10px}</style><h2>Climate Assistant · ${esc(new Date().toLocaleDateString(this._hass.language))}</h2><table>${body}</table>`);
    w.document.close();
    w.focus();
    w.print();
  }

  async _loadForecast() {
    if (this._forecastBusy || !(this._config || {}).weather_entity) return;
    this._forecastBusy = true;
    try { this._forecast = ((await this._hass.callWS({ type: "climate_assistant/get_heating_forecast" })) || {}).forecast || null; } catch (e) { this._forecast = null; }
    this._forecastBusy = false;
    this._forecastAt = Date.now();
    if (this._view === "heating") this._renderHeating();
  }

  _renderHeating() {
    if (!this._forecastAt || Date.now() - this._forecastAt > 3600000) this._loadForecast();
    const R = this._root, h = this._heat;
    const grid = R.querySelector(".grid");
    if (!h || !h.configured) { grid.innerHTML = `<div class="empty">${this.t("heatNoData")}</div>`; return; }
    const k = h.kpis || {}, live = h.live || {}, days = h.days || [];
    // hot water is shown when its sensors are set up (or gas was already booked to hot water)
    const hasDhw = ["dhw_temp", "dhw_target", "dhw_special", "dhw_circ", "dhw_active"].some((key) => (h.config || {})[key]) || days.some((r) => r.dhw > 0);
    const n = (v, d = 1, u = "") => (v === null || v === undefined ? "–" : `${Number(v).toFixed(d).replace(/\.0+$/, "")}${u}`);
    // a card with an "i": hover shows the explanation, a tap opens it (a phone has no hover)
    // score: 0 = good ... 1 = bad (null = no rating): colours the value and shows where it lies on a green-to-red scale
    const card = (label, value, sub, tip, score = null, scale = "") => `<div class="hcard"><div class="hl">${label}${tip ? ` <button class="tipbtn" data-tip="${tip}" data-text="${esc(this.t("tip_" + tip))}" aria-label="${esc(this.t("tipWhat"))}">ⓘ</button>` : ""}</div><div class="hv" ${score != null ? `style="color:${this._scoreColor(score)}"` : ""}>${value}</div>${sub ? `<div class="hs">${sub}</div>` : ""}${score != null ? `<div class="hscale" title="${esc(`${this.t("scaleTitle")} ${scale}`)}"><i style="left:${(score * 100).toFixed(1)}%;background:${this._scoreColor(score)}"></i></div>` : ""}</div>`;
    const liveRow = (label, value) => `<div class="ovrow"><span>${label}</span><b>${value}</b></div>`;
    const tip = (arr) => arr.join(" · ");
    // daily gas: stacked bars heating / hot water, heating degree days as dots
    const bars = (() => {
      if (!days.length) return `<div class="sub">${this.t("heatCollecting")}</div>`;
      const W = 320, H = 110, padB = 16, pad = 4, bw = (W - 2 * pad) / days.length;
      const max = Math.max(1, ...days.map((r) => r.kwh)), maxH = Math.max(1, ...days.map((r) => r.hdd || 0));
      const y = (v) => (H - padB - (v / max) * (H - padB - 8)).toFixed(1);
      const body = days.map((r, i) => {
        const x = (pad + i * bw + bw * 0.12).toFixed(1), w = (bw * 0.76).toFixed(1);
        const yHeat = y(r.heat), yTop = y(r.heat + r.dhw + r.other);
        const t = tip([r.day, `${n(r.kwh)} kWh`, `${this.t("heatKpiHeat")} ${n(r.heat)}`, `${this.t("heatDhw")} ${n(r.dhw)}`, r.hdd != null ? `${this.t("heatHdd")} ${n(r.hdd)}` : ""].filter(Boolean));
        return `<g><title>${esc(t)}</title><rect class="hb2" x="${x}" y="${yTop}" width="${w}" height="${(yHeat - yTop).toFixed(1)}"/><rect class="hb1" x="${x}" y="${yHeat}" width="${w}" height="${(H - padB - yHeat).toFixed(1)}"/></g>`;
      }).join("");
      const line = days.map((r, i) => (r.hdd == null ? "" : `${i && days[i - 1].hdd != null ? "L" : "M"}${(pad + i * bw + bw / 2).toFixed(1)} ${(H - padB - (r.hdd / maxH) * (H - padB - 8)).toFixed(1)}`)).join("");
      const first = days[0].day.slice(5), last = days[days.length - 1].day.slice(5);
      return `<svg viewBox="0 0 ${W} ${H}" class="hsvg" role="img" aria-label="${esc(this.t("heatDaily"))}">${body}<path class="hl1" d="${line}"/>
        <text x="${pad}" y="${H - 3}" class="ht">${esc(first)}</text><text x="${W - pad}" y="${H - 3}" class="ht" text-anchor="end">${esc(last)}</text></svg>
        <div class="hleg"><span style="--c:#fb923c">${this.t("heatKpiHeat")}</span>${hasDhw ? `<span style="--c:#38bdf8">${this.t("heatDhw")}</span>` : ""}<span style="--c:#e5e7eb" class="hlegtip" tabindex="0" data-text="${esc(this.t("tip_hdd"))}">${this.t("heatHdd")} ⓘ</span></div>`;
    })();
    // value per outdoor temperature (2 degree bins)
    const binChart = (field, unit, guides, max, labelKey, floor = 0) => {
      const bins = (h.bins || []).filter((b) => b[field] != null);
      if (bins.length < 2) return `<div class="sub">${this.t("heatCollecting")}</div>`;
      const W = 320, H = 118, padB = 16, padT = 12, padL = 30, pad = 6, bw = (W - padL - pad) / bins.length;
      const y = (v) => Number((H - padB - ((Math.min(Math.max(v, floor), max) - floor) / (max - floor)) * (H - padB - padT)).toFixed(1));
      const body = bins.map((b, i) => {
        const x = (padL + i * bw + bw * 0.12).toFixed(1), w = (bw * 0.76).toFixed(1), thin = b.n < 12, cx = (padL + i * bw + bw / 2).toFixed(1);
        return `<g><title>${esc(`${b.t}…${b.t + 2} °C: ${n(b[field], 0)}${unit} (${Math.round(b.n * 5 / 60 * 10) / 10} h)`)}</title><rect class="hb3 ${thin ? "thin" : ""}" x="${x}" y="${y(b[field])}" width="${w}" height="${(H - padB - y(b[field])).toFixed(1)}"/>
          <text x="${cx}" y="${(y(b[field]) - 3).toFixed(1)}" class="hv" text-anchor="middle">${n(b[field], 0)}</text>
          <text x="${cx}" y="${H - 3}" class="ht" text-anchor="middle">${b.t}…${b.t + 2}</text></g>`;
      }).join("");
      // the axis: guide lines (dashed) and the lowest/highest value, labelled in the left margin where no bar hides them
      const marks = [...new Set([...guides, floor, max])].sort((a, b) => a - b);
      const g = marks.map((v) => `<line class="hg" x1="${padL}" x2="${W - pad}" y1="${y(v)}" y2="${y(v)}"/><text x="${padL - 3}" y="${(y(v) + 3).toFixed(1)}" class="ht" text-anchor="end">${v}${unit.trim() === "%" ? " %" : "°"}</text>`).join("");
      return `<svg viewBox="0 0 ${W} ${H}" class="hsvg" role="img" aria-label="${esc(this.t(labelKey))}">${g}${body}</svg><div class="sub" style="margin-top:2px">${this.t("heatXaxis")}</div>`;
    };
    const hint = (x) => {
      const key = { mild_valves: "heatHintMild", idle: this._floorWatt(Object.values(this._config.devices || {})) > 0 ? "heatHintIdleFloor" : "heatHintIdle", cycles: "heatHintCycles", limit: "heatHintLimit", circ: "heatHintCirc", charges: "heatHintCharges" }[x.kind];
      return `<div class="hhint">${esc(this.t(key).replace("{vmax}", x.vmax).replace("{flow}", x.flow ?? "–").replace("{share}", x.share).replace("{perday}", x.perday).replace("{minutes}", x.minutes).replace("{days}", x.days).replace("{kwh}", x.kwh).replace("{cutoff}", x.cutoff ?? "–").replace("{hours}", x.hours).replace("{perday}", x.perday))}</div>`;
    };
    const conf = (c) => `<span class="rconf ${c}">${this.t("recConf_" + c)}</span>`;
    const fill = (text, x) => text.replace(/\{(\w+)\}/g, (_, key) => (x[key] === undefined || x[key] === null ? "–" : String(x[key]).replace(/\.0+$/, "")));
    const recKey = { collecting: "recCollecting", curve_down: "recCurveDown", curve_up: "recCurveUp", cutoff_down: "recCutoffDown", cycles_tip: "recCyclesTip", idle_tip: "recIdleTip", circ_tip: "recCircTip", rooms_tip: "recRoomsTip" };
    const ap = h.apply || { allowed: false, writable: {}, cooldown: {}, base: {} };
    const baseNames = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff"), min_flow: this.t("heatMinFlow") };
    const baseRows = Object.entries(ap.base || {}).map(([p, v]) => `${esc(baseNames[p] || p)} ${n(v, 2)}`).join(" · ");
    const resetBar = baseRows ? `<div class="hhint">${this.t("applyBase")}: ${baseRows} <button class="chip" data-heat-reset="1" style="margin-left:8px">${this.t("heatReset")}</button></div>` : "";
    const recs = (h.recommendations || []).length
      ? h.recommendations.map((r) => `<div class="rrec ${r.kind === "collecting" ? "muted" : ""} ${r.suggest === undefined ? "noval" : ""}">${r.suggest !== undefined ? `<div class="rval"><span>${n(r.current, 2)}</span> → <b>${n(r.suggest, 2)}</b></div>` : ""}<div class="rtxt">${esc(fill(this.t(recKey[r.kind] || "recCollecting"), r.rooms ? { ...r, rooms: r.rooms.map((id) => this._name(id)).join(", ") } : r))}${r.param && !r.can_apply && ap.allowed ? `<div class="sub">${esc(this.t(r.limit ? "applyLimit" : ap.writable[r.param] ? "applyWait" : "applyNotNumber").replace("{h}", ap.cooldown[r.param]))}</div>` : ""}</div>
        <div class="rside">${r.confidence ? conf(r.confidence) : ""}${r.can_apply ? `<button class="chip save" data-heat-apply="${r.param}" data-val="${r.suggest}">${this.t("heatApply")}</button>` : ""}</div></div>`).join("")
      : `<div class="sub" style="margin-top:0">${this.t("recNone")}</div>`;
    const paramName = { curve: this.t("heatCurve"), cutoff: this.t("heatCutoff") };
    const effects = (h.effects || []).map((e) => {
      const head = `${esc(paramName[e.param] || e.param)} ${n(e.old, 2)} → ${n(e.new, 2)} (${esc(e.day)})`;
      if (e.before == null || e.after == null) return `<div class="hhint">${head}: ${esc(this.t("effNone").replace("{n}", e.days_after))}</div>`;
      const pct = Math.round((e.after / e.before - 1) * 100);
      const weather = e.t_before != null && e.t_after != null && Math.abs(e.t_before - e.t_after) > 4 ? ` ${esc(this.t("effWeather").replace("{a}", n(e.t_before, 1)).replace("{b}", n(e.t_after, 1)))}` : "";
      return `<div class="hhint">${head}: ${esc(this.t("heatPerHdd"))} ${n(e.before, 2)} → <b>${n(e.after, 2)}</b> kWh (${pct > 0 ? "+" : ""}${pct} %).${weather}</div>`;
    }).join("");
    const diag = h.diagnosis || { kind: "none", rooms: [] };
    const roomRows = (h.rooms || []).filter((r) => r.full_h > 0 || r.short_h > 0);
    const maxFull = Math.max(1, ...roomRows.map((r) => r.full_h));
    // radiator values (saved settings) against the demand at the moment a room was too cold
    const cfgNow = this._config || {};
    const ass = cfgNow.assumptions || {};
    const annualHdd = Number(ass.annual_hdd) || 3000, scop = Number(ass.scop) || 3, roomPct = Number(ass.room_temp_pct) || 6; // your own values (settings, General) or guide values
    const radSrc = { entities: cfgNow.entities || [], devices: cfgNow.devices || {}, building_standard: cfgNow.building_standard || "" };
    const radHouse = k.house_design_w ? { design: k.house_design_w, perK: k.house_w_per_k, days: k.house_days, incl: !!k.house_incl_dhw } : null;
    const radVerdict = (r) => {
      if (!(r.short_h > 0) || !radSrc.entities.includes(r.entity_id)) return null;
      const dev = radSrc.devices[r.entity_id] || {};
      if (!this._radPower(dev, 50) && !radSrc.entities.some((x) => x !== r.entity_id && this._loc(x).areaId && this._loc(x).areaId === this._loc(r.entity_id).areaId && this._radPower(radSrc.devices[x] || {}, 50))) return { kind: "none" };
      const ck = r.flow_short != null && r.t_short != null ? this._roomCheck(r.entity_id, r.flow_short, r.t_short, radSrc, radHouse) : null;
      if (!ck || ck.share == null) return { kind: "none" };
      return { kind: ck.share < 100 ? "small" : "ok", ck, flow: r.flow_short };
    };
    const verdicts = roomRows.map((r) => [r, radVerdict(r)]).filter(([, v]) => v);
    const radSmall = verdicts.filter(([, v]) => v.kind === "small").length, radOk = verdicts.filter(([, v]) => v.kind === "ok").length;
    const radLine = (r) => {
      const v = (verdicts.find(([x]) => x === r) || [])[1];
      if (!v) return "";
      if (v.kind === "none") return `<br><small>${esc(this.t("roomsRadNone"))}</small>`;
      const ck = v.ck;
      if (v.kind === "ok") return `<br><small>${esc(this.t("roomsRadOk").replace("{p}", ck.share).replace("{f}", n(v.flow, 0)))}</small>`;
      return `<br><small class="radbad">${esc(this.t("roomsRadSmall").replace("{f}", n(v.flow, 0)).replace("{p}", ck.share).replace("{h}", ck.have).replace("{n}", ck.now))} ${esc(ck.flowNow != null ? this.t("roomsRadFlow").replace("{t}", ck.flowNow) : this.t("roomsRadNever"))}</small>`;
    };
    const roomsSec = roomRows.length ? `<div class="hsec"><h3>${this.t("roomsTitle")}</h3>
      <div class="hhint" style="padding-top:0">${esc(this.t("roomsDiag_" + diag.kind).replace("{n}", diag.rooms.length).replace("{of}", diag.of ?? "").replace("{names}", diag.rooms.map((id) => this._name(id)).join(", ")).replace("{hours}", diag.hours ?? ""))}</div>
      ${radSmall || radOk ? `<div class="hhint">${esc(this.t("roomsRadSum").replace("{a}", radSmall).replace("{b}", radOk))}</div>` : ""}
      <div class="rtable">${roomRows.map((r) => `<div class="rtr ${r.short_share >= 5 && r.short_h >= 1 ? "bad" : ""}">
        <span class="rn">${esc(this._name(r.entity_id))}</span>
        <span class="rb"><i style="width:${(r.full_h / maxFull * 100).toFixed(0)}%"></i><i class="s" style="width:${(r.short_h / maxFull * 100).toFixed(0)}%"></i></span>
        <span class="rv">${n(r.full_h)} h <small>${this.t("roomsFull")}</small></span>
        <span class="rv">${r.short_h > 0 ? `<b>${n(r.short_h)} h</b> <small>${this.t("roomsShort")}${r.deficit != null ? `, Ø −${n(r.deficit)} °C` : ""}${r.t_short != null ? `, ${n(r.t_short, 0)} °C ${this.t("roomsOutside")}` : ""}${r.flow_short != null ? `, ${this.t("roomsFlow")} ${n(r.flow_short, 0)} °C` : ""}</small>${radLine(r)}` : `<small>–</small>`}</span></div>`).join("")}</div>
      <div class="sub">${this.t("roomsNote")}</div></div>` : "";
    // room behaviour measured from operation: valve opening, heating up, cooling, window time
    const behSec = (() => {
      const rows = (h.rooms || []).filter((r) => r.valve_avg != null || r.rise_rate != null || r.cool_tau != null || r.win_h > 0);
      if (!rows.length) return "";
      const taus = rows.map((r) => r.cool_tau).filter((v) => v != null).sort((a, b) => a - b);
      const med = taus.length >= 3 ? taus[Math.floor(taus.length / 2)] : null;
      const cell = (r) => {
        const notes = [];
        if (r.valve_avg != null && r.heated_h >= 20) { if (r.valve_avg < 25) notes.push(this.t("behValveLow")); else if (r.valve_avg >= 70) notes.push(this.t("behValveHigh")); }
        if (med != null && r.cool_tau != null) { if (r.cool_tau < 0.6 * med) notes.push(this.t("behCoolFast")); else if (r.cool_tau > 1.5 * med) notes.push(this.t("behCoolSlow")); }
        if (r.rise_rate != null) notes.push(this.t("behPre").replace("{m}", Math.round(120 / r.rise_rate)));
        if (r.valve_sun != null) notes.push(this.t("behSun").replace("{a}", r.valve_sun).replace("{b}", r.valve_nosun));
        if (r.win_n >= 3) { const avg = r.win_h * 60 / r.win_n; if (avg >= 30) notes.push(this.t("behWinLong").replace("{m}", Math.round(avg))); else if (avg <= 12) notes.push(this.t("behWinShort").replace("{m}", Math.round(avg))); }
        return notes.length ? `<div class="sub" style="margin:2px 0 0">${notes.map(esc).join(" · ")}</div>` : "";
      };
      return `<div class="hsec"><h3>${this.t("behTitle")}</h3><div class="sub" style="margin-top:0">${this.t("behIntro")}</div>
        <div class="rtable">${rows.map((r) => `<div class="rtr behrow"><span class="rn">${esc(this._name(r.entity_id))}</span>
          <span class="rv"><small>${this.t("behValve")}</small> <b>${r.valve_avg != null ? r.valve_avg + " %" : "–"}</b></span>
          <span class="rv"><small>${this.t("behRise")}</small> <b>${r.rise_rate != null ? esc(this.t("behRiseVal").replace("{r}", n(r.rise_rate, 1)).replace("{m}", Math.round(60 / r.rise_rate))) : "–"}</b></span>
          <span class="rv"><small>${this.t("behCool")}</small> <b>${r.cool_tau != null ? esc(this.t("behCoolVal").replace("{t}", n(r.cool_tau, 0))) : "–"}</b></span>
          <span class="rv"><small>${this.t("behWin")}</small> <b>${r.win_h > 0 ? esc(this.t("behWinVal").replace("{h}", n(r.win_h)).replace("{n}", r.win_n)) : "–"}</b></span>
          <div style="grid-column:1 / -1">${cell(r)}</div></div>`).join("")}</div>
        <div class="sub">${this.t("behNote")}</div></div>`;
    })();
    // radiators against the heat demand of each room (from the saved settings; the same estimate as in the settings dialog)
    const radData = (() => {
      const src = radSrc, house = radHouse;
      const flow = live.flow != null ? Number(live.flow) : null, outdoor = live.outdoor != null ? Number(live.outdoor) : null;
      const groups = new Map();
      for (const x of src.entities.filter((e) => this._typeOf(e, src) !== "ac")) {
        const a = this._loc(x).areaId || x;
        if (!groups.has(a)) groups.set(a, []);
        groups.get(a).push(x);
      }
      const rows = [...groups.entries()].map(([a, ids]) => {
        const name = a !== ids[0] ? (((this._hass.areas || {})[a] || {}).name || this._name(ids[0])) : this._name(ids[0]);
        const hasRad = ids.some((x) => this._radPower(src.devices[x] || {}, flow));
        const hasSize = ids.some((x) => Number((src.devices[x] || {}).room_area) > 0);
        const area = Number(((ids.map((x) => src.devices[x] || {}).find((d) => Number(d.room_area) > 0)) || {}).room_area) || null;
        const norm = ids.reduce((a2, x) => a2 + ((this._radPower(src.devices[x] || {}, flow) || {}).norm || 0), 0);
        return { name, ids, hasRad, hasSize, area, norm, check: this._roomCheck(ids[0], flow, outdoor, src, house) };
      });
      const done = rows.filter((r) => r.check && r.check.now != null).sort((x, y) => (x.check.share ?? 999) - (y.check.share ?? 999));
      return { flow, outdoor, rows, done };
    })();
    const priceSt = cfgNow.energy_price_entity ? this._hass.states[cfgNow.energy_price_entity] : null;
    const priceLive = priceSt ? parseFloat(String(priceSt.state).replace(",", ".")) / (/ct|cent/i.test((priceSt.attributes || {}).unit_of_measurement || "") ? 100 : 1) : NaN; // a price in ct/kWh is converted to €
    const elSt = cfgNow.electricity_price_entity ? this._hass.states[cfgNow.electricity_price_entity] : null;
    const elLive = elSt ? parseFloat(String(elSt.state).replace(",", ".")) / (/ct|cent/i.test((elSt.attributes || {}).unit_of_measurement || "") ? 100 : 1) : NaN;
    const elPrice = elLive > 0 ? elLive : Number(cfgNow.electricity_price) > 0 ? Number(cfgNow.electricity_price) : null;
    const electric = h.electric || [];
    this._elec = Object.fromEntries(electric.map((e) => [e.key, e.peak_w]));
    const elKwh7 = electric.reduce((a, e) => a + (e.kwh_7 || 0), 0), elToday = electric.reduce((a, e) => a + (e.today_kwh || 0), 0), elPeak = Math.max(0, ...electric.map((e) => e.peak_w || 0));
    const price = priceLive > 0 ? priceLive : Number(cfgNow.energy_price) > 0 ? Number(cfgNow.energy_price) : null; // the entity wins, the fixed price is the fallback
    const co2 = ass.co2 != null && ass.co2 !== "" ? Number(ass.co2) : this._generator() === "gas" ? 0.2 : this._generator() === "heatpump" ? 0.38 : null; // kg per kWh: natural gas / the German electricity mix (a guide)
    const money = (kwh) => (price ? `${n(kwh * price, 2)} €` : "");
    const roomOf = (r) => (h.rooms || []).find((x) => r.ids.includes(x.entity_id)) || {};
    const rowName = (entityId) => { const r = radData.rows.find((x) => x.ids.includes(entityId)); return r ? r.name : this._name(entityId); };
    // (8) anomalies: rooms that behave differently in the last 3 days
    const anomalySec = (h.anomalies || []).length ? `<div class="hsec"><h3>${this.t("anoTitle")}</h3>${h.anomalies.map((a) => `<div class="hhint bad">${esc(this.t(a.kind === "slower" ? "anoSlower" : "anoValve").replace("{room}", rowName(a.entity_id)).replace("{now}", a.kind === "slower" ? n(a.now, 1) : a.now).replace("{before}", a.kind === "slower" ? n(a.before, 1) : a.before))}</div>`).join("")}</div>` : "";
    // (1) hydraulic balancing hints from valve opening and radiator reserve
    const balanceSec = (() => {
      const rooms = (h.rooms || []).filter((r) => r.valve_avg != null && r.heated_h >= 20);
      const high = rooms.filter((r) => r.valve_avg >= 70).map((r) => rowName(r.entity_id));
      const low = rooms.filter((r) => r.valve_avg < 25).map((r) => rowName(r.entity_id));
      if (!high.length && !low.length) return "";
      const uniq = (l) => [...new Set(l)].join(", ");
      return `<div class="hsec"><h3>${this.t("balTitle")}</h3>
        ${low.length ? `<div class="hhint">${esc(this.t("balLow").replace("{names}", uniq(low)))}</div>` : ""}
        ${high.length ? `<div class="hhint">${esc(this.t("balHigh").replace("{names}", uniq(high)))}</div>` : ""}
        <div class="sub">${this.t("balNote")}</div></div>`;
    })();
    // optional room heat load (walls, windows, ...) next to the radiators and the measured load of the house
    const loadSec = (() => {
      const src = { ...radSrc, room_loads: cfgNow.room_loads || {} };
      const incl = this._loadRooms(src).filter((r) => this._roomIncluded(r, src));
      const rows = incl.map((r) => ({ r, c: this._roomLoad(r, src) })).filter((x) => x.c && x.c.total != null);
      if (!rows.length) return "";
      const W = (v) => Math.round(v / 10) * 10;
      const full = rows.filter((x) => x.c.complete);
      const sum = full.reduce((a, x) => a + x.c.total, 0);
      const measured = this._house && this._house.design ? this._house.design : null;
      const comparable = measured && full.length === incl.length;
      return `<div class="hsec"><h3>${this.t("loadAnTitle")}</h3><div class="rtable">${rows.map(({ r, c }) => {
        const have = r.ids.reduce((a, x) => a + ((this._radPower(radSrc.devices[x] || {}, 55) || {}).now || 0), 0);
        const cover = have && c.total ? Math.round(have / c.total * 100) : null;
        return `<div class="rtr behrow"><span class="rn">${esc(r.name)}${c.complete ? "" : ` <small>(${this.t("loadAnPartialRoom")})</small>`}</span>
          <span class="rv"><small>${this.t("loadAnLoad")}</small> <b>${W(c.total)} W${c.wm2 != null ? ` · ${Math.round(c.wm2)} W/m²` : ""}${c.manual ? ` <small>(${this.t("loadAnManual")})</small>` : ""}</b></span>
          <span class="rv"><small>${this.t("loadAnRad")}</small> <b>${have ? W(have) + " W" : "–"}</b></span>
          <span class="rv"><small>${this.t("loadAnCover")}</small> <b style="color:${cover == null ? "inherit" : cover >= 100 ? "#34d399" : cover >= 80 ? "#facc15" : "#ef4444"}">${cover != null ? cover + " %" : "–"}</b></span></div>`;
      }).join("")}</div>
        ${comparable ? `<div class="hhint">${esc(this.t("loadAnSum").replace("{a}", W(sum)).replace("{b}", W(measured)).replace("{p}", Math.round((sum - measured) / measured * 100)))}</div>` : `<div class="hhint">${esc(this.t("loadAnPartial").replace("{n}", full.length).replace("{m}", incl.length))}</div>`}
        <div class="sub">${this.t("loadAnNote")}</div></div>`;
    })();
    // unheated rooms (laundry cellar): how close they stay to the heated house = the buffer they give the neighbours
    const obsSec = (() => {
      const list = (h.observed || []).filter((o) => (o.days || []).length);
      if (!list.length) return "";
      return `<div class="hsec"><h3>${this.t("obsAnTitle")}</h3>${list.map((o) => {
        const pts = o.days;
        const lastDay = pts[pts.length - 1];
        const W = 220, H = 56, pad = 4;
        const all = pts.flatMap((q) => [q.t, q.out, q.house]);
        const lo = Math.min(...all) - 1, hi = Math.max(...all) + 1;
        const x = (i) => (pts.length < 2 ? W / 2 : pad + (i / (pts.length - 1)) * (W - 2 * pad)).toFixed(1);
        const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
        const line = (key, color, dash) => `<path d="${pts.map((q, i) => `${i ? "L" : "M"}${x(i)} ${y(q[key])}`).join(" ")}" fill="none" stroke="${color}" stroke-width="1.6" ${dash ? 'stroke-dasharray="3 3"' : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
        const share = o.share, pct = share != null ? Math.round(share * 100) : null;
        const verdict = share == null ? this.t("obsAnNone") : share < 0.3 ? this.t("obsAnCold") : share < 0.6 ? this.t("obsAnMid") : this.t("obsAnWarm");
        const st = this._hass.states[o.entity_id];
        return `<div class="rtr behrow" style="display:block"><div><b>${esc(this._name(o.entity_id))}</b> <small>${st && !Number.isNaN(parseFloat(st.state)) ? n(parseFloat(st.state), 1) + " °C" : ""}</small></div>
          <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-width:${W}px;height:auto;display:block;margin:6px 0" role="img" aria-label="${esc(this.t("obsAnTitle"))}">${line("house", "#34d399", true)}${line("out", "#38bdf8", true)}${line("t", "#facc15")}</svg>
          <small style="color:var(--dim)"><span style="color:#facc15">━</span> ${this.t("obsAnRoom")} · <span style="color:#34d399">╌</span> ${this.t("obsAnHouse")} · <span style="color:#38bdf8">╌</span> ${this.t("obsAnOut")}</small>
          <div class="hhint">${pct != null ? `<b>${pct} %</b> ${this.t("obsAnShare").replace("{n}", o.n)} ` : ""}${esc(verdict)}</div></div>`;
      }).join("")}<div class="sub">${this.t("obsAnNote")}</div></div>`;
    })();
    // (9) comparison of the rooms
    const compareSec = (() => {
      const total = radData.done.reduce((a, r) => a + (r.check.design || 0), 0);
      const week = days.slice(-7).reduce((a, r) => a + (r.heat || 0), 0);
      const rows = radData.rows.map((r) => ({ r, d: roomOf(r), wm2: r.check && r.area ? r.check.design / r.area : null })).filter((x) => x.wm2 != null || x.d.cool_tau != null || x.d.short_share != null);
      if (rows.length < 2) return "";
      rows.sort((a, b) => (b.wm2 ?? -1) - (a.wm2 ?? -1));
      return `<div class="hsec"><h3>${this.t("cmpTitle")}</h3><div class="rtable">${rows.map(({ r, d, wm2 }) => `<div class="rtr behrow"><span class="rn">${esc(r.name)}</span>
        <span class="rv"><small>${this.t("cmpLoad")}</small> <b>${wm2 != null ? n(wm2, 0) + " W/m²" : "–"}</b></span>
        <span class="rv"><small>${this.t("behCool")}</small> <b>${d.cool_tau != null ? "τ " + n(d.cool_tau, 0) + " h" : "–"}</b></span>
        <span class="rv"><small>${this.t("cmpCold")}</small> <b>${d.short_share != null ? n(d.short_share, 0) + " %" : "–"}</b></span>
        <span class="rv"><small>${this.t("cmpCost")}</small> <b>${price && total && r.check && week ? money(week * (r.check.design / total)) : "–"}</b></span></div>`).join("")}</div>
        <div class="sub">${this.t("cmpNote")}</div></div>`;
    })();
    // (2) radiator replacement and (3) low temperature: what the radiators would have to be for a lower flow temperature
    const lowTempSec = (() => {
      const done = radData.done;
      if (!done.length) return "";
      const lines = [35, 45, 55].map((T) => {
        const ok = done.filter((r) => r.check.flowDesign != null && r.check.flowDesign <= T);
        const bad = done.filter((r) => !ok.includes(r));
        return `<div class="hhint">${esc(this.t("lowLine").replace("{t}", T).replace("{a}", ok.length).replace("{b}", done.length))}${bad.length && T <= 55 ? ` <small style="color:var(--dim)">${esc(this.t("lowNot").replace("{names}", bad.map((r) => r.name).join(", ")))}</small>` : ""}</div>`;
      }).join("");
      const need55 = (design) => design / Math.pow((55 - 25) / 49.83, 1.3);
      const swaps = done.filter((r) => r.check.design && (r.check.flowDesign == null || r.check.flowDesign > 55) && (radSrc.devices[r.ids[0]] || {}).radiator_type !== "towel").slice(0, 5).map((r) => {
        const dev = radSrc.devices[r.ids[0]] || {};
        const height = Number(dev.radiator_height) || 600;
        const want = need55(r.check.design);
        const others = r.norm - ((this._radPower(dev, null) || {}).norm || 0);
        const order = ["11", "21", "22", "33"];
        const cur = order.indexOf(dev.radiator_type);
        for (const t of order.slice(Math.max(0, cur))) {
          const perM = (this._radPower({ radiator_type: t, radiator_height: height, radiator_length: 1000 }, null) || {}).norm;
          if (!perM) continue;
          const len = Math.ceil(Math.max(0, want - others) / perM * 10) * 100;
          if (len <= 2000) return `<div class="hhint">${esc(this.t("swapLine").replace("{name}", r.name).replace("{w}", Math.round(want / 10) * 10).replace("{have}", r.norm).replace("{type}", t).replace("{h}", height).replace("{l}", Math.max(400, len)))}</div>`;
        }
        return `<div class="hhint">${esc(this.t("swapNone").replace("{name}", r.name).replace("{w}", Math.round(want / 10) * 10).replace("{have}", r.norm))}</div>`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("lowTitle")}</h3>${lines}${swaps ? `<div class="hhint" style="font-weight:600;border-top:0">${this.t("swapTitle")}</div>${swaps}` : ""}<div class="sub">${this.t("lowNote")}</div></div>`;
    })();
    // (4) tomorrow: weather forecast and the heating it needs
    const fc = this._forecast && this._forecast.avg != null ? this._forecast : null;
    const forecastSec = (() => {
      if (!cfgNow.weather_entity) return "";
      if (!fc) return `<div class="hsec"><h3>${this.t("fcTitle")}</h3><div class="sub" style="margin-top:0">${this.t("fcNone")}</div></div>`;
      const hdd = fc.avg < 15 ? Math.max(0, 20 - fc.avg) : 0;
      const kwh = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * hdd : null;
      const flows = radData.rows.map((r) => (radSrc.entities.length ? this._roomCheck(r.ids[0], radData.flow, fc.avg, radSrc, radHouse) : null)).filter((c) => c && c.flowNow != null).map((c) => c.flowNow);
      const colder = radData.outdoor != null && fc.avg <= radData.outdoor - 3;
      return `<div class="hsec"><h3>${this.t("fcTitle")}</h3>
        <div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("fcLine").replace("{avg}", n(fc.avg, 0)).replace("{lo}", fc.low != null ? n(fc.low, 0) : "–").replace("{hi}", n(fc.high, 0)))}</div>
        ${kwh != null ? `<div class="hhint">${esc(this.t("fcKwh").replace("{k}", n(kwh, 0)).replace("{g}", n(hdd, 1)))}${price ? ` (${esc(money(kwh))})` : ""}</div>` : ""}
        ${flows.length ? `<div class="hhint">${esc(this.t("fcFlow").replace("{t}", Math.max(...flows)))}</div>` : ""}
        ${colder ? `<div class="hhint">${esc(this.t("fcColder").replace("{d}", n(radData.outdoor - fc.avg, 0)))}</div>` : ""}</div>`;
    })();
    // (10) the same month a year earlier, corrected for the weather by degree days
    const yearSec = (() => {
      const ms = h.months || [];
      const by = Object.fromEntries(ms.map((m) => [m.month, m]));
      const lines = ms.slice().reverse().map((m) => {
        const [y, mo] = m.month.split("-");
        const old = by[`${Number(y) - 1}-${mo}`];
        if (!old || m.hdd < 30 || old.hdd < 30 || m.days < 20 || old.days < 20) return null;
        const a = m.heat / m.hdd, b = old.heat / old.hdd, ch = Math.round((a / b - 1) * 100);
        return `<div class="hhint">${esc(this.t("yearLine").replace("{m}", `${mo}/${y}`).replace("{a}", n(a, 2)).replace("{o}", `${mo}/${Number(y) - 1}`).replace("{b}", n(b, 2)).replace("{p}", (ch > 0 ? "+" : "") + ch))}</div>`;
      }).filter(Boolean).slice(0, 4);
      if (!ms.length) return "";
      return `<div class="hsec"><h3>${this.t("yearTitle")}</h3>${lines.length ? lines.join("") : `<div class="sub" style="margin-top:0">${this.t("yearNone")}</div>`}</div>`;
    })();
    // what-if: the effect of a lower flow temperature or another room temperature on consumption and costs (from your own consumption per degree day)
    const gen = this._generator();
    const wi = this._whatif = this._whatif || { flow: 0, temp: 0 };
    const annualHeat = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * annualHdd : null; // degree days a year: your value or a guide of 3000
    const whatIfCalc = (flowD, tempD) => {
      if (annualHeat == null) return `<div class="sub" style="margin-top:0">${this.t("wiNoData")}</div>`;
      const perK = gen === "gas" ? [0.4, 0.7] : gen === "heatpump" ? [2, 3] : null;
      const parts = [[0, 0]];
      const flowSave = perK && flowD < 0 ? [-flowD * perK[0], -flowD * perK[1]] : perK && flowD > 0 ? [-flowD * perK[1], -flowD * perK[0]] : [0, 0];
      const tempSave = [-tempD * roomPct * 0.85, -tempD * roomPct * 1.15].sort((a, b) => a - b);
      const lo = Math.min(flowSave[0] + tempSave[0], flowSave[1] + tempSave[1]), hi = Math.max(flowSave[0] + tempSave[0], flowSave[1] + tempSave[1]);
      const kw = (p) => Math.round(annualHeat * p / 100 / 10) * 10;
      const fmt = (v) => (v > 0 ? "−" : v < 0 ? "+" : "±") + Math.abs(v);
      const cost = price ? ` (${fmt(Math.round(kw(lo) * price))} … ${fmt(Math.round(kw(hi) * price))} €)`.replace(/−/g, "−") : "";
      const reserve = radData.flow != null && radData.done.length ? Math.round(radData.flow - Math.max(...radData.done.map((r) => r.check.flowNow ?? 0))) : null;
      const warn = flowD < 0 ? (reserve == null ? this.t("wiNoRes") : -flowD > reserve ? this.t("wiWarn").replace("{r}", Math.max(0, reserve)) : this.t("wiOk").replace("{r}", reserve)) : "";
      const word = (v) => (v > 0 ? this.t("wiSave") : this.t("wiMore"));
      return `<div class="hhint" style="padding-top:0;border-top:0"><b>${esc(this.t("wiResult").replace("{a}", fmt(kw(lo))).replace("{b}", fmt(kw(hi))))}</b>${esc(cost)}</div>${warn ? `<div class="hhint">${esc(warn)}</div>` : ""}`;
    };
    this._wiCalc = whatIfCalc;
    const whatIfSec = `<div class="hsec"><h3>${this.t("wiTitle")}</h3>
      <div class="in2">${this._numIn(this.t("wiFlow"), "wi_flow", wi.flow, { type: "float", min: -15, max: 10, step: 1, unit: "K", placeholder: "0" }).replace('data-bind="wi_flow"', 'data-whatif="flow"')}
        ${this._numIn(this.t("wiTemp"), "wi_temp", wi.temp, { type: "float", min: -3, max: 3, step: 0.5, unit: "K", placeholder: "0" }).replace('data-bind="wi_temp"', 'data-whatif="temp"')}</div>
      <div class="wiout" style="margin-top:8px">${whatIfCalc(Number(wi.flow) || 0, Number(wi.temp) || 0)}</div>
      <div class="sub">${this.t("wiNote").replace("{h}", annualHdd).replace("{p}", n(roomPct, 0))}</div></div>`;
    // measures: what the user did, and the consumption per degree day before and after
    const md = this._markerDraft = this._markerDraft || { text: "", day: "" };
    const markerSec = `<div class="hsec"><h3>${this.t("mkTitle")}</h3>
      ${(h.markers || []).map((m) => {
        const eff = m.before != null && m.after != null ? (() => { const ch = Math.round((m.after / m.before - 1) * 100); return this.t("mkEffect").replace("{b}", n(m.before, 2)).replace("{a}", n(m.after, 2)).replace("{p}", (ch > 0 ? "+" : "") + ch); })() : this.t("mkWait").replace("{n}", m.days_after);
        return `<div class="hhint"><b>${esc(m.text)}</b> <small style="color:var(--dim)">${esc(m.day)}</small> <button class="chip" data-marker-del="${esc(m.id)}" aria-label="${esc(this.t("remove"))}">×</button><br><small>${esc(eff)}</small></div>`;
      }).join("") || `<div class="sub" style="margin-top:0">${this.t("mkNone")}</div>`}
      <div class="in2" style="margin-top:8px"><label class="in"><span>${this.t("mkText")}</span><div class="inw"><input type="text" maxlength="80" data-marker-text="1" value="${esc(md.text)}" placeholder="${esc(this.t("mkPlaceholder"))}"></div></label>
        <label class="in"><span>${this.t("mkDay")}</span><div class="inw"><input type="date" data-marker-day="1" value="${esc(md.day)}"></div></label></div>
      <div class="chips" style="margin-top:8px"><button class="chip save" data-marker-add="1">${this.t("mkAdd")}</button></div>
      <div class="sub">${this.t("mkNote")}</div></div>`;
    // the building: heating limit, key figure per m2, which rooms to improve first, planning aid for a heat pump
    const buildingSec = (() => {
      const lines = [];
      const bt = h.balance_t;
      if (bt != null) {
        const cut = live.cutoff != null ? Number(live.cutoff) : null;
        let hint = "";
        if (cut != null && cut > bt + 1.5) hint = this.t("bldLimitHigh").replace("{c}", n(cut, 0)).replace("{s}", Math.round(bt + 1));
        else if (cut != null && cut < bt - 1.5) hint = this.t("bldLimitLow").replace("{c}", n(cut, 0));
        lines.push(`<div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("bldLimit").replace("{t}", n(bt, 1)))}${hint ? " " + esc(hint) : ""}</div>`);
      }
      // the heated floor area: every room of the heat load calculation (with or without a thermostat, e.g. living rooms in the cellar; rooms can be left out there)
      const lsrc = { ...radSrc, room_loads: cfgNow.room_loads || {} };
      const incl = this._loadRooms(lsrc).filter((r) => this._roomIncluded(r, lsrc));
      const sized = incl.filter((r) => Number(this._roomLoadCfg(r, lsrc).room_area) > 0);
      const area = incl.length ? sized.reduce((a, r) => a + Number(this._roomLoadCfg(r, lsrc).room_area), 0) : radData.rows.reduce((a, r) => a + (r.area || 0), 0);
      const withArea = incl.length ? sized.length : radData.rows.filter((r) => r.area).length;
      const roomCount = incl.length || radData.rows.length;
      const dhwDay = days.length ? days.reduce((a, r) => a + (r.dhw || 0), 0) / days.length : 0;
      const annualAll = annualHeat != null ? annualHeat + dhwDay * 365 : null;
      if (area > 0 && annualAll != null) {
        const v = annualAll / area;
        const cls = [[30, "A+"], [50, "A"], [75, "B"], [100, "C"], [130, "D"], [160, "E"], [200, "F"], [250, "G"]].find(([lim]) => v < lim);
        lines.push(`<div class="hhint">${esc(this.t("bldKey").replace("{v}", Math.round(v)).replace("{c}", cls ? cls[1] : "H").replace("{a}", Math.round(area)).replace("{n}", withArea).replace("{m}", roomCount))}</div>`);
      }
      const cmp = radData.rows.map((r) => ({ r, w: r.check && r.area ? r.check.design / r.area : null, tau: roomOf(r).cool_tau })).filter((x) => x.w != null);
      if (cmp.length >= 3) {
        const med = cmp.map((x) => x.w).sort((a, b) => a - b)[Math.floor(cmp.length / 2)];
        const taus = cmp.map((x) => x.tau).filter((v) => v != null).sort((a, b) => a - b);
        const tmed = taus.length >= 3 ? taus[Math.floor(taus.length / 2)] : null;
        const worst = cmp.map((x) => ({ ...x, score: x.w / med + (tmed && x.tau ? tmed / x.tau : 1) })).sort((a, b) => b.score - a.score).slice(0, 3).filter((x) => x.w > med * 1.15 || (tmed && x.tau && x.tau < tmed * 0.7));
        if (worst.length) lines.push(`<div class="hhint">${esc(this.t("bldImprove").replace("{names}", worst.map((x) => `${x.r.name} (${n(x.w, 0)} W/m²${x.tau ? `, τ ${n(x.tau, 0)} h` : ""})`).join(", ")))}</div>`);
      }
      if (annualAll != null && (gen === "gas" || gen === "other")) {
        const el = annualAll / scop; // the assumed seasonal performance factor
        lines.push(`<div class="hhint">${esc(this.t("bldHeatpump").replace("{s}", n(scop, 1)).replace("{e}", Math.round(el / 10) * 10).replace("{a}", Math.round(el * 0.15 / 10) * 10).replace("{b}", Math.round(el * 0.25 / 10) * 10))}</div>`);
      }
      return lines.length ? `<div class="hsec"><h3>${this.t("bldTitle")}</h3>${lines.join("")}<div class="sub">${this.t("bldNote").replace("{h}", annualHdd)}</div></div>` : "";
    })();
    // data quality: how much data each figure rests on
    const dataSec = (() => {
      const rooms = h.rooms || [];
      const row = (label, have, need, unit) => `<div class="ovrow"><span>${esc(label)}</span><b style="color:${have >= need ? "#34d399" : "#fbbf24"}">${have} ${esc(unit)} · ${esc(this.t(have >= need ? "dqEnough" : "dqFew").replace("{n}", need))}</b></div>`;
      return `<div class="hsec"><h3>${this.t("dqTitle")}</h3>
        ${row(this.t("dqDays"), k.days || 0, 28, this.t("dqDaysUnit"))}
        ${row(this.t("dqHouse"), k.house_days || 0, 10, this.t("dqColdDays"))}
        ${row(this.t("dqRise"), rooms.filter((r) => r.rise_rate != null).length, Math.max(1, rooms.length), this.t("dqRooms"))}
        ${row(this.t("dqCool"), rooms.filter((r) => r.cool_tau != null).length, Math.max(1, rooms.length), this.t("dqRooms"))}
        ${row(this.t("dqMonths"), (h.months || []).length, 13, this.t("dqMonthsUnit"))}
        <div class="sub">${this.t("dqNote")}</div></div>`;
    })();
    const exportSec = `<div class="hsec"><h3>${this.t("exTitle")}</h3><div class="chips"><button class="chip" data-act="heat-csv">${this.t("exCsv")}</button><button class="chip" data-act="heat-print">${this.t("exPrint")}</button></div><div class="sub">${this.t("exNote")}</div></div>`;
    const dg = h.diagnostics;
    const age = (m) => (m === null || m === undefined ? "–" : m < 1 ? "<1 min" : m < 120 ? `${Math.round(m)} min` : `${Math.round(m / 60)} h`);
    const roleName = { outdoor: "heatOutdoor", flow: "heatFlow", return: "heatReturn", boiler_power: "heatBoilerPower", state: "heatState", gas: "heatGas", gas_pulse: "heatGasPulse", curve: "heatCurve", cutoff: "heatCutoff", min_flow: "heatMinFlow", dhw_temp: "heatDhwTemp", dhw_target: "heatDhwTarget", dhw_special: "heatDhwSpecial", dhw_circ: "heatDhwCirc", dhw_active: "heatDhwActive" };
    const diagInner = () => { const dg = h.diagnostics; return dg ? `<h3>${this.t("diagTitle")}</h3>
      <div class="ovrow"><span>${this.t("diagNow")}</span><b>${esc({ heat: this.t("heatKpiHeat"), dhw: this.t("heatDhw"), other: this.t("diagOther") }[dg.category] || dg.category)}${dg.state_text ? ` (${esc(dg.state_text)})` : ""}</b></div>
      ${dg.gas && dg.gas.entity_id ? `<div class="ovrow"><span>${this.t("diagGas")}</span><b>${dg.gas.source === "pulse" ? `${this.t("diagPulses")}: ${dg.gas.events_today} ${this.t("diagToday")}${dg.gas.interval_s ? `, ${this.t("diagEvery")} ${n(dg.gas.interval_s, 0)} s` : ""}${dg.gas.power_kw ? `, ≈ ${n(dg.gas.power_kw)} kW` : ""}` : `${this.t("diagChanges")}: ${dg.gas.events_today} ${this.t("diagToday")}${dg.gas.step != null ? `, ${this.t("diagStep")} ${n(dg.gas.step, 3)} kWh` : ""}`}${dg.gas.since_change_min != null ? `, ${this.t("diagLast")} ${age(dg.gas.since_change_min)}` : ""}</b></div>
      <div class="ovrow"><span>${this.t("diagKwhToday")}</span><b>${this.t("heatKpiHeat")} ${n(dg.gas.kwh_today.heat, 2)} · ${this.t("heatDhw")} ${n(dg.gas.kwh_today.dhw, 2)} · ${this.t("diagOther")} ${n(dg.gas.kwh_today.other, 2)} kWh · ${dg.gas.cycles_today} ${this.t("diagRuns")}</b></div>` : ""}
      ${(dg.sensors || []).map((s) => `<div class="ovrow"><span>${esc(this.t(roleName[s.role] || "diagSensor"))}<br><small style="color:var(--dim)">${esc(s.entity_id)}</small></span><b>${s.available ? `${esc(s.state)}${s.unit ? " " + esc(s.unit) : ""} <small style="color:var(--dim)">(${this.t("diagChanged")} ${age(s.age_min)})</small>` : `<span style="color:var(--red,#f87171)">${this.t("unavailable")}</span>`}</b></div>`).join("")}
      <div class="sub">${this.t("diagHint")}</div>` : ""; };
    const diagSec = h.diagnostics ? `<div class="hsec" data-live="diag">${diagInner()}</div>` : "";
    const special = Object.entries(k.special_7 || {}).map(([key, min]) => `${esc(key)}: ${Math.round(min)} min`).join(" · ");
    const dhwProfile = h.dhw_profile || [];
    const dhwMax = Math.max(1, ...dhwProfile);
    const dhwExtra = dhwProfile.some((v) => v > 0) ? `<div class="hsec"><h3>${this.t("dhwProfile")}</h3>
      <svg viewBox="0 0 240 70" class="hsvg" style="max-width:520px;height:auto" role="img" aria-label="${esc(this.t("dhwProfile"))}">${dhwProfile.map((v, i) => `<g><title>${i}:00 · ${v} min</title><rect class="hb2" x="${(i * 10 + 1).toFixed(0)}" y="${(52 - v / dhwMax * 48).toFixed(1)}" width="8" height="${(v / dhwMax * 48).toFixed(1)}" style="fill:#38bdf8"/></g>`).join("")}
        ${[0, 6, 12, 18].map((i) => `<text x="${i * 10 + 1}" y="66" class="ht">${i}</text>`).join("")}</svg>
      ${k.circ_h_7 != null && k.circ_h_7 >= 14 ? `<div class="hhint">${esc(this.t("dhwCircLong").replace("{h}", n(k.circ_h_7, 0)))}</div>` : ""}
      <div class="sub">${this.t("dhwProfileNote")}</div></div>` : (k.circ_h_7 != null && k.circ_h_7 >= 14 ? `<div class="hsec"><div class="hhint" style="border-top:0">${esc(this.t("dhwCircLong").replace("{h}", n(k.circ_h_7, 0)))}</div></div>` : "");
    const dhwSec = hasDhw && (k.dhw_temp_7 != null || k.circ_h_7 != null || k.charges_7 != null || live.dhw_temp != null) ? `<div class="hsec"><h3>${this.t("dhwTitle")}</h3><div class="hcards" style="margin-bottom:0">
        ${card(this.t("dhwTemp"), k.dhw_temp_7 != null ? `${n(k.dhw_temp_7)} <small>°C</small>` : "–", this.t("last7"))}
        ${card(this.t("dhwTarget"), k.dhw_target != null ? `${n(k.dhw_target)} <small>°C</small>` : "–", "")}
        ${card(this.t("dhwCirc"), k.circ_h_7 != null ? `${n(k.circ_h_7)} <small>h</small>` : "–", this.t("dhwPerDay"))}
        ${card(this.t("dhwCharges"), k.charges_7 != null ? `${n(k.charges_7)}` : "–", this.t("dhwPerDay"))}</div>
        ${special ? `<div class="sub">${this.t("dhwSpecial")}: ${special} (${this.t("last7")})</div>` : ""}</div>` : "";
    const range = [7, 28, 90].map((d) => `<button class="chip ${(this._heatDays || 28) === d ? "on" : ""}" data-heat-days="${d}">${d} ${this.t("heatDaysUnit")}</button>`).join("");
    const nowInner = () => {
      const live = h.live || {}, cat = (h.diagnostics || {}).category || "other";
      const tile = (label, value, cls = "") => `<div class="htile ${cls}"><span>${label}</span><b>${value}</b></div>`;
      const chip = (label, value) => `<span class="hchip">${label} <b>${value}</b></span>`;
      return `<div class="hstate ${cat}"><i></i><div><span>${this.t("heatState")}</span><b>${esc(live.state ?? "–")}${live.derived ? ` <small>(${this.t("heatDerived")})</small>` : ""}</b></div></div>
        <div class="htiles">${tile(this.t("heatOutdoor"), n(live.outdoor, 1, " °C"))}${tile(this.t("heatFlow"), n(live.flow, 1, " °C"))}${live.return != null ? tile(this.t("heatReturn"), n(live.return, 1, " °C")) : ""}${tile(this.t("heatPower"), n(live.power, 1, " kW"))}${tile(this.t("heatValveMax"), n(live.valve_max, 0, " %"))}
          ${live.dhw_temp != null ? tile(this.t("dhwTemp"), `${n(live.dhw_temp, 1)} °C${live.dhw_target != null ? ` <small>→ ${n(live.dhw_target, 1)}</small>` : ""}`) : ""}</div>
        <div class="hchips">${live.return != null && live.flow != null ? chip(this.t("heatSpread"), n(live.flow - live.return, 1, " K")) : ""}${chip(this.t("heatCurve"), n(live.curve, 2))}${chip(this.t("heatCutoff"), n(live.cutoff, 1, " °C"))}${chip(this.t("heatMinFlow"), n(live.min_flow, 1, " °C"))}
          ${live.circulation != null ? chip(this.t("dhwCirc"), live.circulation ? this.t("stateOn") : this.t("stateOff")) : ""}${live.dhw_special != null && !/^(none|off|normal)$/i.test(live.dhw_special) ? chip(this.t("dhwSpecialShort"), esc(live.dhw_special)) : ""}</div>
        ${live.return != null && live.return >= 55 && this._generator() === "gas" && /heat/i.test(String(live.state || "")) ? `<div class="hhint">${esc(this.t("heatReturnHigh"))}</div>` : ""}`; };
    this._heatLive = { diag: diagInner, now: nowInner };
    const tab = this._heatTab = ["overview", "improve", "analysis", "rad", "dhw", "data", "diag"].includes(this._heatTab) ? this._heatTab : "overview";
    const available = (id) => (id !== "diag" || h.diagnostics) && (id !== "dhw" || dhwSec);
    if (!available(tab)) this._heatTab = "overview";
    const tabs = [["overview", this.t("heatTabOverview")], ["improve", this.t("heatTabImprove")], ["analysis", this.t("heatTabAnalysis")], ["rad", this.t("heatTabRad")], ["dhw", this.t("dhwTitle")], ["data", this.t("heatTabData")], ["diag", this.t("diagTitle")]]
      .filter(([id]) => available(id)).map(([id, label]) => `<button role="tab" aria-selected="${this._heatTab === id}" class="htab ${this._heatTab === id ? "on" : ""}" data-heat-tab="${id}">${esc(label)}</button>`).join("");
    // ratings: energy per degree day against the earlier days of the range (lower is better), runs per day and their length, idle running
    const hddDays = days.slice(0, -7).filter((r) => r.hdd != null && r.hdd >= 3 && r.heat > 0);
    const baseHdd = hddDays.length >= 7 ? hddDays.reduce((a, r) => a + r.heat, 0) / hddDays.reduce((a, r) => a + r.hdd, 0) : null;
    // until there are enough earlier days: a rough fixed guide (TODO: drop it once the own history is enough; a heat pump needs about a third of the energy, "other" has no guide)
    const g = this._generator();
    const guide = g === "gas" ? [1.5, 6] : g === "heatpump" ? [0.5, 2] : null;
    const hddOwn = baseHdd && k.kwh_per_hdd_7 != null;
    // today against what the same weather needed on the earlier days (heating energy per degree day), scaled to the part of the day that has passed; only from noon on and with a baseline of its own
    const nowL = new Date(), today = days[days.length - 1];
    const frac = (nowL.getHours() * 60 + nowL.getMinutes()) / 1440;
    const todayOk = baseHdd && today && today.day === `${nowL.getFullYear()}-${String(nowL.getMonth() + 1).padStart(2, "0")}-${String(nowL.getDate()).padStart(2, "0")}` && today.hdd != null && today.hdd >= 3 && frac >= 0.5;
    const todayScore = todayOk ? this._score(today.heat / (baseHdd * today.hdd * frac), 0.8, 1.4) : null;
    const hddScore = hddOwn ? this._score(k.kwh_per_hdd_7 / baseHdd, 0.85, 1.25) : guide && k.kwh_per_hdd_7 != null ? this._score(k.kwh_per_hdd_7, guide[0], guide[1]) : null;
    const cycScore = k.cycles_per_day_7 == null ? null : Math.max(this._score(k.cycles_per_day_7, 4, 20), k.cycle_minutes_7 != null ? this._score(k.cycle_minutes_7, 20, 4) ?? 0 : 0);
    const floorHouse = this._floorWatt(Object.values(this._config.devices || {})) > 0; // a mechanically regulated underfloor loop draws heat while every valve is shut: part of the idle share is intended
    const idleScore = floorHouse && k.idle_share_14 != null ? Math.min(0.45, this._score(k.idle_share_14, 5, 35)) : this._score(k.idle_share_14, 5, 35);
    const kpis = `<div class="hcards">
        ${card(this.t("heatToday"), `${n(k.today_kwh)} <small>kWh</small>`, "", "gas", todayScore, this.t("scaleToday"))}
        ${card(this.t("heatPerHdd"), k.kwh_per_hdd_7 != null ? `${n(k.kwh_per_hdd_7, 2)} <small>kWh</small>` : "–", this.t(k.incl_dhw ? "heatPerHddSubAll" : "heatPerHddSub"), "hdd", hddScore, this.t(hddOwn ? "scaleHdd" : "scaleHddGuide"))}
        ${card(this.t("heatCycles"), k.cycles_per_day_7 != null ? `${n(k.cycles_per_day_7)}` : "–", k.cycle_minutes_7 != null ? `Ø ${n(k.cycle_minutes_7)} min` : this.t("last7"), "cycles", cycScore, this.t("scaleCycles"))}
        ${card(this.t("heatIdle"), k.idle_share_14 != null ? `${k.idle_share_14} <small>%</small>` : "–", this.t(floorHouse ? "heatIdleSubFloor" : "heatIdleSub"), "idle", idleScore, this.t("scaleIdle"))}
        ${electric.length ? card(this.t("elCardTitle"), `${n(elKwh7)} <small>kWh</small>`, `${this.t("elCardSub").replace("{t}", n(elToday, 1)).replace("{w}", Math.round(elPeak))}${elPrice ? ` · ${this.t("elCost").replace("{c}", n(elKwh7 * elPrice, 2))}` : ""}`, "el") : ""}
      </div>`;
    // weekly report: the last 7 days against the 7 before, weather corrected by degree days
    const weekSec = (() => {
      const heating = (list) => ({ k: list.reduce((a, r) => a + (r.heat || 0), 0), g: list.reduce((a, r) => a + (r.hdd || 0), 0) });
      const last = days.slice(-7), prev = days.slice(-14, -7);
      if (last.length < 7) return `<div class="hsec"><h3>${this.t("weekTitle")}</h3><div class="sub" style="margin-top:0">${this.t("weekNoData")}</div></div>`;
      const a = heating(last), b = prev.length === 7 ? heating(prev) : null;
      const per = (x) => (x.g >= 5 ? n(x.k / x.g, 2) : "–");
      const lines = [this.t("weekNow").replace("{k}", n(a.k, 0)).replace("{g}", n(a.g, 0)).replace("{p}", per(a))];
      if (b) lines.push(this.t("weekPrev").replace("{k}", n(b.k, 0)).replace("{g}", n(b.g, 0)).replace("{p}", per(b)));
      if (b && a.g >= 5 && b.g >= 5) {
        const ch = Math.round((a.k / a.g) / (b.k / b.g) * 100 - 100);
        lines.push(Math.abs(ch) < 4 ? this.t("weekSame") : ch < 0 ? this.t("weekBetter").replace("{p}", -ch) : this.t("weekWorse").replace("{p}", ch));
      }
      const wk = last.reduce((x, r) => x + (r.kwh || 0), 0);
      if (price) lines.push(this.t("weekCost").replace("{c}", n(wk * price, 2)).replace("{k}", n(wk, 0)).replace("{p}", n(price, 2)) + (co2 ? " " + this.t("weekCo2").replace("{x}", n(wk * co2, 0)) : ""));
      else if (co2) lines.push(this.t("weekCo2").replace("{x}", n(wk * co2, 0)));
      const cold = (diag.rooms || []).map((id) => this._name(id));
      lines.push(cold.length ? this.t("weekRooms").replace("{names}", cold.join(", ")) : this.t("weekRoomsNone"));
      const open = (h.recommendations || []).filter((r) => r.suggest !== undefined || /_tip$/.test(r.kind)).length;
      if (open) lines.push(this.t("weekRecs").replace("{n}", open));
      return `<div class="hsec"><h3>${this.t("weekTitle")}</h3>${lines.map((l, i) => `<div class="hhint" ${i === 0 ? 'style="padding-top:0;border-top:0"' : ""}>${esc(l)}</div>`).join("")}</div>`;
    })();
    const recSec = `<div class="hsec hrecs"><h3>${this.t("recTitle")}</h3>${this._heatMsg ? `<div class="hhint">${esc(this._heatMsg)}</div>` : ""}${recs}${resetBar}<div class="sub">${this.t("recNote")}</div></div>`;
    const hintSec = `<div class="hsec"><h3>${this.t("heatHints")}</h3>${(h.hints || []).length ? h.hints.map(hint).join("") : `<div class="sub" style="margin-top:0">${this.t("heatNoHints").replace("{n}", k.days || 0)}</div>`}</div>`;
    const radSec = (() => {
      const src = radSrc, house = radHouse;
      const { flow, outdoor, rows, done } = radData;
      if (!done.length && !rows.some((r) => r.hasRad)) return `<div class="hsec"><h3>${this.t("radTabTitle")}</h3><div class="sub" style="margin-top:0">${this.t("radTabEmpty")}</div></div>`;
      const missing = rows.filter((r) => !done.includes(r)).map((r) => `<div class="ovrow"><span>${esc(r.name)}</span><b>${esc(this.t(!r.hasRad ? "radTabMissingRad" : !r.hasSize && !house && !src.building_standard ? "radTabMissingStd" : !r.hasSize ? "radTabMissingSize" : "radTabMissingStd"))}</b></div>`).join("");
      const names = (list) => list.map((r) => esc(r.name)).join(", ");
      const never = done.filter((r) => r.check.flowDesign == null);
      const low = done.filter((r) => r.check.share != null && r.check.share < 100 && !never.includes(r));
      const big = done.filter((r) => r.check.share != null && r.check.share >= 200);
      const worst = (key) => done.reduce((a, r) => (r.check[key] != null && (!a || r.check[key] > a.check[key]) ? r : a), null);
      const wd = worst("flowDesign"), wn = worst("flowNow");
      const flowN = flow != null && wn ? wn.check.flowNow : null;
      const reserve = flowN != null ? Math.round(flow - flowN) : null;
      const gen = this._generator();
      const perK = gen === "gas" ? [0.4, 0.7] : gen === "heatpump" ? [2, 3] : null;
      const usable = reserve != null ? Math.max(0, reserve - 3) : 0; // keep 3 K as a safety margin
      const annual = k.kwh_per_hdd_7 != null ? k.kwh_per_hdd_7 * annualHdd : null;
      const cautious = (h.diagnosis || {}).kind && h.diagnosis.kind !== "none";
      const advice = [
        never.length || reserve == null ? "" : reserve >= 6 && !cautious ? `<div class="hhint">${this.t("radTabReserve").replace("{f}", n(flow, 0)).replace("{n}", flowN).replace("{r}", reserve)}${wd && wd.check.flowDesign != null ? " " + this.t("radTabDesignNote").replace("{d}", wd.check.flowDesign) : ""}</div>` : "",
        reserve != null && reserve < 0 && wn ? `<div class="hhint bad">${this.t("radTabTight").replace("{f}", n(flow, 0)).replace("{n}", flowN).replace("{name}", esc(wn.name))}</div>` : "",
        reserve != null && reserve >= 6 && !cautious && perK && annual && usable > 0 ? `<div class="hhint">${this.t("radTabSave").replace("{a}", perK[0]).replace("{b}", perK[1]).replace("{h}", annualHdd).replace("{k}", usable).replace("{x}", Math.round(annual * perK[0] / 100 * usable / 10) * 10).replace("{y}", Math.round(annual * perK[1] / 100 * usable / 10) * 10)}</div>` : "",
        reserve != null && reserve >= 6 && cautious ? `<div class="hhint">${this.t("radTabCaution")}</div>` : "",
      ].join("");
      const msgs = advice + [
        never.length ? `<div class="hhint bad">${this.t("radTabTooSmall").replace("{names}", names(never))}</div>` : "",
        !never.length && wd ? `<div class="hhint">${this.t("radTabLimitDesign").replace("{t}", wd.check.flowDesign).replace("{name}", esc(wd.name))}</div>` : "",
        wn ? `<div class="hhint">${this.t("radTabLimitNow").replace("{t}", wn.check.flowNow).replace("{name}", esc(wn.name))}</div>` : "",
        low.length && flow != null ? `<div class="hhint bad">${this.t("radTabLow").replace("{names}", names(low))}</div>` : "",
        big.length ? `<div class="hhint">${this.t("radTabBig").replace("{names}", names(big))}</div>` : "",
      ].join("");
      const c0 = done[0] || rows.find((r) => r.check);
      const measured = !!(c0 && c0.check && c0.check.measured);
      const sum = this.t("radTabSummary").replace("{a}", done.length).replace("{b}", rows.length).replace("{w}", house ? house.design : "–").replace("{src}", this.t(measured ? "radTabSrcMeasured" : "radTabSrcStandard")).replace("{flow}", flow != null ? `${n(flow, 0)} °C` : "–").replace("{out}", outdoor != null ? `${n(outdoor, 0)} °C` : "–");
      const table = done.map((r) => {
        const ck = r.check, cls = ck.share >= 100 ? "ok" : ck.share >= 70 ? "mid" : "bad";
        const flows = [ck.flowNow != null ? this.t("radTabFlowNeed").replace("{t}", ck.flowNow) : "", ck.flowDesign != null ? this.t("radTabFlowDesign").replace("{t}", ck.flowDesign) : this.t("radTabNever")].filter(Boolean).join(" · ");
        return `<div class="rtr radrow ${cls}"><span class="rn">${esc(r.name)}</span>
          <span class="rb"><i class="${cls}" style="width:${(Math.min(ck.share ?? 0, 150) / 150 * 100).toFixed(0)}%"></i></span>
          <span class="rv"><b>${ck.share ?? "–"} %</b> <small>${ck.have != null ? this.t("radTabHave").replace("{h}", ck.have).replace("{n}", ck.now) : ""}</small></span>
          <span class="rv"><small>${esc(flows)}${ck.partial ? ` · ${esc(this.t("roomPartial"))}` : ""}</small></span></div>`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("radTabTitle")}</h3>
        <div class="sub" style="margin-top:0">${this.t("radTabIntro")}</div><div class="sub">${esc(sum)}</div>${msgs}
        ${table ? `<div class="rtable">${table}</div>` : ""}</div>
        ${missing ? `<div class="hsec"><h3>${this.t("radTabMissingTitle")}</h3>${missing}</div>` : ""}
        <div class="hsec"><div class="sub" style="margin-top:0">${this.t("radTabNote")}</div></div>`;
    })();
    // to-dos: everything the analysis found, sorted by benefit; done / later / not correct is stored for all devices
    const taskState = h.tasks || {};
    const tasks = [];
    for (const r of h.recommendations || []) if (r.suggest !== undefined && r.kind !== "collecting") tasks.push({ id: `rec:${r.kind}`, benefit: 3, text: this.t("tkRec").replace("{p}", paramName[r.param] || r.kind).replace("{a}", n(r.current, 2)).replace("{b}", n(r.suggest, 2)) });
    for (const a of h.anomalies || []) tasks.push({ id: `ano:${a.entity_id}:${a.kind}`, benefit: 3, text: this.t(a.kind === "slower" ? "anoSlower" : "anoValve").replace("{room}", rowName(a.entity_id)).replace("{now}", a.kind === "slower" ? n(a.now, 1) : a.now).replace("{before}", a.kind === "slower" ? n(a.before, 1) : a.before) });
    (() => {
      const rooms = (h.rooms || []).filter((r) => r.valve_avg != null && r.heated_h >= 20);
      const uniq = (l) => [...new Set(l)].join(", ");
      const low = rooms.filter((r) => r.valve_avg < 25).map((r) => rowName(r.entity_id)), high = rooms.filter((r) => r.valve_avg >= 70).map((r) => rowName(r.entity_id));
      if (low.length) tasks.push({ id: "bal:low", benefit: 2, text: this.t("balLow").replace("{names}", uniq(low)) });
      if (high.length) tasks.push({ id: "bal:high", benefit: 2, text: this.t("balHigh").replace("{names}", uniq(high)) });
      for (const r of rooms) if (r.win_n >= 3 && r.win_h * 60 / r.win_n >= 30) tasks.push({ id: `win:${r.entity_id}`, benefit: 1, text: this.t("tkWin").replace("{name}", rowName(r.entity_id)).replace("{m}", Math.round(r.win_h * 60 / r.win_n)) });
    })();
    for (const [r, v] of verdicts) if (v.kind === "small") tasks.push({ id: `rad:${r.entity_id}`, benefit: 2, text: this.t("tkRad").replace("{name}", rowName(r.entity_id)).replace("{p}", v.ck.share).replace("{f}", n(v.flow, 0)) });
    tasks.sort((a, b) => b.benefit - a.benefit);
    const hiddenTasks = tasks.filter((t) => taskState[t.id]);
    const shownTasks = tasks.filter((t) => !taskState[t.id]).slice(0, 6);
    const tasksSec = `<div class="hsec"><h3>${this.t("tkTitle")}</h3>
      ${shownTasks.map((t, i) => `<div class="hhint" ${i === 0 ? 'style="padding-top:0;border-top:0"' : ""}>${esc(t.text)}<div class="chips" style="margin-top:6px"><button class="chip" data-task="${esc(t.id)}" data-task-state="done">${this.t("tkDone")}</button><button class="chip" data-task="${esc(t.id)}" data-task-state="later">${this.t("tkLater")}</button><button class="chip" data-task="${esc(t.id)}" data-task-state="wrong">${this.t("tkWrong")}</button></div></div>`).join("") || `<div class="sub" style="margin-top:0">${this.t("tkNone")}</div>`}
      ${hiddenTasks.length ? `<div class="sub">${esc(this.t("tkHidden").replace("{n}", hiddenTasks.length))} <button class="chip" data-task-reset="${esc(hiddenTasks.map((t) => t.id).join("|"))}">${this.t("tkBack")}</button></div>` : ""}
      <div class="sub">${this.t("tkNote")}</div></div>`;
    // what is still missing for the analysis, with a jump to the setting
    const readySec = (() => {
      const noSize = radData.rows.filter((r) => !r.hasSize).length, noRad = radData.rows.filter((r) => !r.hasRad).length;
      const items = [
        [noSize === 0 && radData.rows.length > 0, this.t("rdSizes").replace("{n}", noSize), "devices"],
        [noRad === 0 && radData.rows.length > 0, this.t("rdRad").replace("{n}", noRad), "devices"],
        [!!cfgNow.building_standard || !!k.house_design_w, this.t("rdBuilding"), "general"],
        [!!price, this.t("rdPrice"), "general"],
        [!!cfgNow.weather_entity, this.t("rdWeather"), "general"],
        [!!cfgNow.notify_service, this.t("rdNotify"), "general"],
      ];
      const done = items.filter((i) => i[0]).length;
      return `<div class="hsec"><h3>${this.t("rdTitle")}</h3>
        <div class="hhint" style="padding-top:0;border-top:0"><b>${esc(this.t("rdProgress").replace("{a}", done).replace("{b}", items.length))}</b>
          <div class="hscale" style="margin-top:6px;background:linear-gradient(90deg,#ef4444,#facc15 50%,#34d399)"><i style="left:${(done / items.length * 100).toFixed(0)}%;background:#34d399"></i></div></div>
        ${items.filter((i) => !i[0]).map((i) => `<div class="ovrow"><span>${esc(i[1])}</span><button class="chip" data-goset="${i[2]}">${this.t("rdSet")}</button></div>`).join("")}</div>`;
    })();
    // how good were the estimates
    const backtestSec = (() => {
      const bt = h.backtest;
      const year = h.hdd_year != null ? this.t("btYear").replace("{y}", h.hdd_year).replace("{a}", annualHdd) : this.t("btYearNone").replace("{a}", annualHdd);
      return `<div class="hsec"><h3>${this.t("btTitle")}</h3>
        ${bt ? `<div class="hhint" style="padding-top:0;border-top:0">${esc(this.t("btLine").replace("{n}", bt.weeks.length).replace("{e}", bt.mean_error))}</div>${bt.weeks.slice().reverse().map((w) => `<div class="hhint"><small>${esc(this.t("btWeek").replace("{d}", w.from).replace("{p}", w.predicted).replace("{a}", w.actual).replace("{e}", (w.error > 0 ? "+" : "") + w.error))}</small></div>`).join("")}` : `<div class="sub" style="margin-top:0">${this.t("btNone")}</div>`}
        <div class="hhint">${esc(year)}</div></div>`;
    })();
    const backupSec = `<div class="hsec"><h3>${this.t("bkTitle")}</h3><div class="chips"><button class="chip" data-act="heat-backup">${this.t("bkBackup")}</button><button class="chip" data-act="heat-import">${this.t("bkImport")}</button><button class="chip" data-act="heat-reset-rooms">${this.t("bkReset")}</button></div>
      ${this._heatMsg ? `<div class="hhint">${esc(this._heatMsg)}</div>` : ""}<input type="file" accept="application/json,.json" data-heat-import-file="1" hidden><div class="sub">${this.t("bkNote")}</div></div>`;
    // electric heating (measured): the thermostat valves of the room on days with and without it, and what the electricity costs
    const elecSec = (() => {
      if (!electric.length) return "";
      const names = Object.fromEntries(this._loadRooms(this._config).map((r) => [r.key, r.name]));
      const gasPrice = price ? price / 0.9 : null; // gas price per kWh of heat (boiler efficiency about 90 %)
      const blocks = electric.map((e) => {
        const c = e.compare || { on: { n: 0 }, off: { n: 0 } }, on = c.on, off = c.off, lines = [];
        if (on.n >= 3 && off.n >= 3 && on.valve != null && off.valve != null) {
          lines.push(this.t("elCmpValve").replace("{a}", n(on.valve, 0)).replace("{n}", on.n).replace("{oa}", n(on.out, 1)).replace("{b}", n(off.valve, 0)).replace("{m}", off.n).replace("{ob}", n(off.out, 1)));
          const diff = off.valve - on.valve;
          lines.push(this.t(diff >= 5 ? "elCmpLess" : "elCmpSame").replace("{d}", n(diff, 0)));
          if (on.out != null && off.out != null && Math.abs(on.out - off.out) > 3) lines.push(this.t("elCmpWeather").replace("{a}", n(on.out, 1)).replace("{b}", n(off.out, 1)));
        } else lines.push(this.t("elCmpFew").replace("{n}", on.n).replace("{m}", off.n));
        if (on.kwh != null) lines.push(this.t("elCmpUse").replace("{k}", n(on.kwh, 1)) + (elPrice ? " " + this.t("elCmpCost").replace("{c}", n(on.kwh * elPrice, 2)) : ""));
        if (elPrice && gasPrice) lines.push(this.t("elCmpPrice").replace("{e}", n(elPrice, 2)).replace("{g}", n(gasPrice, 2)).replace("{x}", n(elPrice / gasPrice, 1)));
        return `<div class="hhint" style="padding-top:0;border-top:0"><b>${esc(names[e.key] || e.key)}</b></div>${lines.map((l) => `<div class="hhint">${esc(l)}</div>`).join("")}`;
      }).join("");
      return `<div class="hsec"><h3>${this.t("elCmpTitle")}</h3>${blocks}<div class="sub">${this.t("elCmpNote")}</div></div>`;
    })();
    // one sentence for the whole page: the worst of the four ratings above
    const rated = [[todayScore, "heatToday"], [hddScore, "heatPerHdd"], [cycScore, "heatCycles"], [idleScore, "heatIdle"]].filter(([sc]) => sc != null);
    const badOnes = rated.filter(([sc]) => sc >= 0.67).map(([, key]) => this.t(key)), midOnes = rated.filter(([sc]) => sc >= 0.34 && sc < 0.67).map(([, key]) => this.t(key));
    const level = !rated.length ? "none" : badOnes.length ? "bad" : midOnes.length ? "mid" : "ok";
    const openRecs = (h.recommendations || []).filter((r) => r.suggest !== undefined || /_tip$/.test(r.kind)).length;
    const verdict = `<div class="hverdict ${level}"><i></i><div><b>${esc(level === "none" ? this.t("verdictNone") : level === "ok" ? this.t("verdictOk") : this.t(level === "bad" ? "verdictBad" : "verdictMid").replace("{list}", (level === "bad" ? badOnes : midOnes).join(", ")))}</b>
      <span>${esc(this.t("verdictTodo").replace("{n}", shownTasks.length).replace("{r}", openRecs))}</span></div><button class="chip" data-heat-tab="improve">${this.t("verdictGo")}</button></div>`;
    const views = {
      overview: `${verdict}${kpis}<div class="hmain"><div>${tasksSec}${weekSec}${forecastSec}</div>
        <div><div class="hsec"><h3>${this.t("heatDaily")}</h3>${bars}</div></div></div>`,
      improve: `${recSec}${whatIfSec}${effects ? `<div class="hsec"><h3>${this.t("effTitle")}</h3>${effects}</div>` : ""}${markerSec}`,
      data: `${buildingSec}${yearSec}${readySec}${backtestSec}${dataSec}${exportSec}${backupSec}`,
      analysis: `${roomsSec}${elecSec}${loadSec}${obsSec}${balanceSec}${behSec}${compareSec}<div class="hgrid">
        <div class="hsec"><h3>${this.t("heatValveChart")}</h3>${binChart("vmax", " %", [50, 80], 100, "heatValveChart")}<div class="sub">${this.t("heatValveHint")}</div></div>
        <div class="hsec"><h3>${this.t("heatFlowChart")}</h3>${binChart("flow", " °C", [], Math.ceil(Math.max(...((h.bins || []).map((b) => b.flow || 0))) / 5) * 5 + 5, "heatFlowChart", Math.floor(Math.min(...((h.bins || []).filter((b) => b.flow != null).map((b) => b.flow)), 60) / 5) * 5 - 5)}</div></div>${hintSec}`,
      rad: radSec + lowTempSec,
      dhw: dhwSec ? dhwSec + dhwExtra : dhwSec,
      diag: diagSec,
    };
    this._setHtml(grid, `<div class="heatwrap">
      <div class="hhero" data-live="now">${nowInner()}</div>
      <div class="hbar"><div class="htabs" role="tablist">${tabs}</div><div class="hrange">${range}</div></div>
      <div class="sub hnote">${this.t(ap.allowed ? "heatReadOnlyApply" : "heatReadOnly")}</div>
      ${views[this._heatTab]}</div>`);
  }

  /** While the heating page is open: the diagnostics and the current values follow live, the whole page is refreshed once a minute. */
  _startHeatLive() {
    clearInterval(this._heatTimer);
    this._heatFull = Date.now();
    this._heatTimer = setInterval(() => this._heatLiveTick(), 4000);
  }

  async _heatLiveTick() {
    if (this._view !== "heating" || !this._heat) { clearInterval(this._heatTimer); this._heatTimer = null; return; }
    try {
      if (Date.now() - this._heatFull > 60000) {
        this._heat = await this._hass.callWS({ type: "climate_assistant/get_heating", days: this._heatDays || 28 });
        this._heatFull = Date.now();
        if (this._view === "heating") this._renderHeating();
        return;
      }
      const res = await this._hass.callWS({ type: "climate_assistant/get_heating_live" });
      if (this._view !== "heating" || !this._heat) return;
      this._heat.diagnostics = res.diagnostics;
      this._heat.live = res.live;
      const grid = this._root.querySelector(".grid");
      for (const key of ["diag", "now"]) {
        const el = grid.querySelector(`[data-live="${key}"]`);
        if (el && this._heatLive && this._heatLive[key]) this._setHtml(el, this._heatLive[key]());
      }
      grid._html = null; // the live parts changed: the next full render must not be skipped as "unchanged"
    } catch (e) { /* the next tick tries again */ }
  }
  };
}
