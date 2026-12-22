// Panel part "rooms-view": the page "Room evaluation" (comfort, heat-up, cooling down, windows, valve, humidity peaks, nights per room).
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  async _openRoomStats() {
    this._view = "roomstats";
    this._markHeader();
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("rsTitle")}</span>`;
    const token = (this._rsReq = (this._rsReq || 0) + 1);
    if (!this._rs) R.querySelector(".grid").innerHTML = `<div class="empty">…</div>`;
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_rooms", days: this._rsDays || 7 });
      if (token !== this._rsReq) return;
      this._rs = res;
    } catch (e) {
      if (token !== this._rsReq) return;
      this._rs = { rooms: [] };
    }
    if (this._view === "roomstats") this._renderRoomStats();
  }

  _renderRoomStats() {
    const R = this._root, rooms = (this._rs || {}).rooms || [], days = this._rsDays || 7;
    const unit = this._hass.config.unit_system.temperature;
    const pct = (v) => (v == null ? "–" : Math.round(v * 100));
    const level = (s) => (s == null ? "none" : s >= 80 ? "good" : s >= 60 ? "mid" : "bad");
    const fill = (key, map) => this.t(key).replace(/\{(\w+)\}/g, (_, k) => (map[k] ?? "–"));
    const noteKey = { comfort: "rsNComfort", under: "rsNUnder", air: "rsNAir", air_humid: "rsNAirHumid", air_co2: "rsNAirCo2", air_dry: "rsNAirDry", air_burst: "rsNAirBurst", forgotten: "rsNForgotten", cold_windows: "rsNColdWin", poor_insulation: "rsNInsul", slow_heatup: "rsNSlow", too_warm: "rsNWarm" };
    const tile = (label, value, sub, cls = "") => `<div class="at"><span>${label}</span><b class="${cls}">${value}</b>${sub ? `<small>${sub}</small>` : ""}</div>`;
    const comfortInfo = (c) => fill("rsInfo", { t: c.cfg.tol, u: unit, g: c.cfg.grace, y: c.limits[1], r: c.limits[0] })
      + (c.cfg.skip_off ? ` ${this.t("rsInfoOff")}` : "") + (c.cfg.night_mode === "skip" ? ` ${fill("rsInfoNightSkip", { a: c.cfg.night_from, b: c.cfg.night_to })}` : ` ${fill("rsInfoNight", { a: c.cfg.night_from, b: c.cfg.night_to })}`) + ` ${fill("rsInfoEnd", { y: c.limits[1], r: c.limits[0] })}`;
    const cards = rooms.map((r) => {
      const c = r.comfort, p = r.preheat, cd = r.cooldown, w = r.windows, v = r.valve;
      const tiles = [
        c ? tile(this.t("rsComfort"), `${pct(c.overall)} %`, fill("rsComfortSub", { d: pct(c.day), n: pct(c.night) }), c.overall < (c.limits || [60, 80])[0] / 100 ? "bad" : c.overall < (c.limits || [60, 80])[1] / 100 ? "mid" : "") : "",
        p ? tile(this.t("rsPreheat"), fill("rsPreheatVal", { m: p.per_degree }), fill("rsPreheatSub", { m: p.minutes, d: p.delta, n: p.count }), p.per_degree >= 60 ? "mid" : "") : "",
        cd ? tile(this.t("rsCool"), `τ ${cd.tau} h`, this.t(cd.rating === "good" ? "rsCoolGood" : cd.rating === "mid" ? "rsCoolMid" : "rsCoolPoor"), cd.rating === "poor" ? "bad" : cd.rating === "mid" ? "mid" : "") : "",
        w ? tile(this.t("rsWin"), fill("rsWinVal", { n: w.per_day }), fill("rsWinSub", { m: w.minutes_per_day }), w.forgotten ? "bad" : "") : "",
        v ? tile(this.t("rsValve"), `${Math.round(v.mean)} %`, r.valve_share != null ? fill("rsValveSub", { s: pct(r.valve_share) }) : "") : "",
      ].join("");
      const lines = [
        c ? fill("rsDev", { d: (c.deviation > 0 ? "+" : "") + c.deviation.toFixed(1), u: unit }) : "",
        c && c.warm >= 0.2 ? fill("rsWarm", { w: pct(c.warm) }) : "",
        c && c.under != null && c.under > 0 ? fill("rsUnder", { u: pct(c.under), t: pct(c.under_total) }) : "",
        w ? fill("rsWinLine", { l: w.longest, d: w.avg_drop == null ? "–" : w.avg_drop }) : "",
        w && w.cold ? fill("rsCold", { c: w.cold }) : "",
        w && w.forgotten ? fill("rsForgot", { f: w.forgotten }) : "",
        r.peaks && r.peaks.count ? fill("rsPeaks", { n: r.peaks.count, p: r.peaks.peak, m: r.peaks.decay ?? "–" }) + (r.peaks.unresolved ? ` ${fill("rsPeaksOpen", { u: r.peaks.unresolved })}` : "") : "",
        r.night ? fill("rsNight", { t: r.night.temp ?? "–", c: r.night.co2_max, a: r.night.minutes_over_1000, b: r.night.minutes_over_1400, n: r.night.nights }) : "",
        r.shutter && r.shutter.night ? fill(r.shutter.night.saving != null && r.shutter.night.saving >= 0.15 ? "rsShutNight" : "rsShutNightNone", { s: Math.round((r.shutter.night.saving || 0) * 100), c: r.shutter.night.n_closed, o: r.shutter.night.n_open }) : "",
        r.shutter && r.shutter.sun ? fill(r.shutter.sun.difference >= 0.2 ? "rsShutSun" : "rsShutSunNone", { d: r.shutter.sun.difference.toFixed(1), c: r.shutter.sun.n_closed, o: r.shutter.sun.n_open }) : "",
        r.venting ? this.t(r.venting.avg_drop > 0.5 ? "airVent" : "airVentNone").replace("{n}", r.venting.count).replace("{m}", r.venting.avg_minutes).replace("{d}", r.venting.avg_drop) : "",
      ].filter(Boolean);
      return `<div class="aircard ${level(r.score)}" data-room="${esc(r.key)}">
        <div class="airhd"><h3>${esc(r.name)}</h3><span class="airv ${level(r.score)}">${r.score == null ? this.t("airCollect") : `${r.score}/100`}</span></div>
        ${tiles ? `<div class="airtiles">${tiles}</div>` : ""}
        ${(r.notes || []).some((n) => n[0] === "comfort") && c && c.cfg ? `<details class="rsinfo"><summary>ⓘ ${this.t("rsInfoTitle")}</summary><div class="sub">${esc(comfortInfo(c))}</div></details>` : ""}
        ${(r.notes || []).map((n) => `<div class="airflag ${esc(n[1])}">${this.t(noteKey[n[0]] || "rsNComfort")}</div>`).join("")}
        ${lines.length ? `<div class="airstats">${lines.map((l) => `<div>${esc(l)}</div>`).join("")}</div>` : ""}
      </div>`;
    }).join("");
    const bal = (this._rs || {}).balance;
    const balCard = bal ? `<div style="grid-column:1/-1" class="aircard ${bal.advice === "ok" ? "good" : "mid"}"><div class="airhd"><h3>${this.t("rsBalTitle")}</h3></div>
        <div class="airflag ${bal.advice === "ok" ? "" : "mid"}">${this.t({ uneven: "rsBalAdvUneven", over: "rsBalAdvOver", under: "rsBalAdvUnder", ok: "rsBalAdvOk" }[bal.advice])}</div>
        <div class="airstats">${bal.rooms.map((r) => `<div><b>${esc(r.name)}</b>: ${this.t({ over: "rsBalOver", under: "rsBalUnder", ok: "rsBalOk" }[r.state])}${r.demand != null ? ` (${fill("rsBalLine", { v: pct(r.valve_share), d: pct(r.demand) })})` : ""}</div>`).join("")}</div>
        <div class="airstats" style="margin-top:8px"><div>${this.t("rsBalHint")}</div></div></div>` : "";
    const scored = rooms.filter((x) => x.score != null);
    R.querySelector(".grid").innerHTML = `<div class="airwrap">
      <div class="airtop"><span class="airsum">${scored.length ? fill("rsSummary", { n: rooms.length, b: esc(scored[scored.length - 1].name), w: esc(scored[0].name) }) : ""}</span>
        <span class="airdays">${[1, 3, 7].map((n) => `<button class="chip ${days === n ? "on" : ""}" data-rs-days="${n}">${this.t(n === 1 ? "airDay1" : "airDays").replace("{n}", n)}</button>`).join("")}</span></div>
      ${rooms.length ? `${balCard ? `<div class="airgrid" style="margin-bottom:12px">${balCard}</div>` : ""}<div class="airgrid">${cards}</div><div class="sub" style="margin-top:12px">${this.t("rsBasis").replace("{d}", days)}</div>` : `<div class="empty">${this.t("rsNone")}</div>`}</div>`;
  }
  };
}
