// Panel part "air-view": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // ------------------------------------------------------------ room air
  async _openAir() {
    this._view = "air";
    this._markHeader();
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("airTitle")}</span>`;
    const token = (this._airReq = (this._airReq || 0) + 1);
    if (!this._air) R.querySelector(".grid").innerHTML = `<div class="empty">…</div>`;
    try {
      const res = await this._hass.callWS({ type: "climate_assistant/get_air", days: this._airDays || 7 });
      if (token !== this._airReq) return;
      this._air = res;
    } catch (e) {
      if (token !== this._airReq) return;
      this._air = { rooms: [], limits: {} };
    }
    if (this._view === "air") this._renderAir();
  }

  /** A small line chart of one value over the last 24 hours with the limits as dashed lines. */
  _airChart(series, col, lines, unit) {
    const rows = (series || []).filter((r) => typeof r[col] === "number");
    if (rows.length < 3) return "";
    const W = 300, H = 56, pad = 4;
    const end = rows[rows.length - 1][0], start = Math.min(rows[0][0], end - 6 * 3600);
    const vals = rows.map((r) => r[col]);
    let lo = Math.min(...vals, ...lines.map((l) => l.v)), hi = Math.max(...vals, ...lines.map((l) => l.v));
    if (hi - lo < 1) { lo -= 1; hi += 1; }
    const x = (t) => (((t - start) / (end - start)) * (W - 2 * pad) + pad).toFixed(1);
    const y = (v) => (H - pad - ((v - lo) / (hi - lo)) * (H - 2 * pad)).toFixed(1);
    let d = "", prev = null;
    for (const r of rows) { d += prev === null || r[0] - prev > 30 * 60 ? `M${x(r[0])} ${y(r[col])}` : `L${x(r[0])} ${y(r[col])}`; prev = r[0]; }
    const last = rows[rows.length - 1][col];
    return `<svg class="airchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(`${unit} ${Math.round(last)}`)}">
      ${lines.map((l) => `<line class="al ${l.cls}" x1="${pad}" x2="${W - pad}" y1="${y(l.v)}" y2="${y(l.v)}"/>`).join("")}
      <path class="ap" d="${d}"/></svg>`;
  }

  _renderAir() {
    const R = this._root, a = this._air || { rooms: [] }, rooms = a.rooms || [], lim = a.limits || {};
    const days = this._airDays || 7;
    const count = (v) => rooms.filter((r) => r.verdict === v).length;
    const verdictText = (v) => this.t(v === "good" ? "airGood" : v === "mid" ? "airMid" : v === "bad" ? "airBad" : "airCollect");
    const pct = (v) => Math.round((v || 0) * 100);
    const val = (v, unit = "") => (v == null ? "–" : `${v}${unit}`);
    const cards = rooms.map((r) => {
      const n = r.now || {}, st = r.stats || {};
      const tiles = [
        n.hum != null ? `<div class="at"><span>${this.t("airHum")}</span><b class="${n.hum >= (r.hum_limit || lim.hum_high || 70) ? "bad" : n.hum < (lim.hum_low || 35) ? "mid" : ""}">${Math.round(n.hum)} %</b>${n.dew != null ? `<small>${this.t("airDew").replace("{d}", n.dew)}</small>` : ""}</div>` : "",
        n.co2 != null ? `<div class="at"><span>${this.t("airCo2")}</span><b class="${n.co2 >= (lim.co2_bad || 1400) ? "bad" : n.co2 >= (lim.co2_mid || 1000) ? "mid" : ""}">${Math.round(n.co2)} ppm</b></div>` : "",
        n.voc != null ? `<div class="at"><span>${this.t("airVoc")}</span><b>${Math.round(n.voc)} ${esc(n.voc_unit || "")}</b></div>` : "",
        n.temp != null ? `<div class="at"><span>${this.t("airTemp")}</span><b>${n.temp.toFixed(1)}${this._hass.config.unit_system.temperature}</b></div>` : "",
      ].join("");
      const ch1 = this._airChart(r.series, 1, [{ v: r.hum_limit || lim.hum_high || 70, cls: "bad" }], "%"), ch2 = this._airChart(r.series, 2, [{ v: lim.co2_mid || 1000, cls: "mid" }, { v: lim.co2_bad || 1400, cls: "bad" }], "ppm");
      const charts = (ch1 ? `<div class="airl">${this.t("airHum")} · ${this.t("airLast24")}</div>${ch1}` : "") + (ch2 ? `<div class="airl">${this.t("airCo2")} · ${this.t("airLast24")}</div>${ch2}` : "");
      const lines = [
        st.hum_avg != null ? this.t("airStatHum").replace("{a}", Math.round(st.hum_avg)).replace("{lo}", Math.round(st.hum_min)).replace("{hi}", Math.round(st.hum_max)).replace("{h}", pct(st.hum_high)).replace("{l}", pct(st.hum_low)) : "",
        r.venting ? this.t(r.venting.avg_drop > 0.5 ? "airVent" : "airVentNone").replace("{n}", r.venting.count).replace("{m}", r.venting.avg_minutes).replace("{d}", r.venting.avg_drop) : "",
        st.co2_avg != null ? this.t("airStatCo2").replace("{a}", st.co2_avg).replace("{m}", st.co2_max).replace("{mid}", pct(st.co2_mid)).replace("{bad}", pct(st.co2_bad)) : "",
      ].filter(Boolean);
      const flagKey = { mould: "airFlagMould", humid: "airFlagHumid", dry: "airFlagDry", co2_bad: "airFlagCo2Bad", co2_mid: "airFlagCo2Mid" };
      return `<div class="aircard ${esc(r.verdict || "none")}" data-room="${esc(r.key)}">
        <div class="airhd"><h3>${esc(r.name)}</h3><span class="airv ${esc(r.verdict || "none")}">${verdictText(r.verdict)}</span></div>
        <div class="airtiles">${tiles}</div>
        ${charts}
        ${r.verdict === null ? `<div class="sub">${this.t("airNoRoomData")}</div>` : (r.flags || []).map((f) => `<div class="airflag ${esc(f[1])}">${this.t(flagKey[f[0]] || "airFlagHumid")}</div>`).join("")}
        ${lines.length ? `<div class="airstats">${lines.map((l) => `<div>${esc(l)}</div>`).join("")}<div class="dim">${this.t("airStatBase").replace("{h}", st.hours)}</div></div>` : ""}
      </div>`;
    }).join("");
    R.querySelector(".grid").innerHTML = `<div class="airwrap">
      <div class="airtop"><span class="airsum">${rooms.length ? this.t("airSummary").replace("{n}", rooms.length).replace("{g}", count("good")).replace("{m}", count("mid")).replace("{b}", count("bad")) : ""}</span>
        <span class="airdays">${[1, 3, 7].map((n) => `<button class="chip ${days === n ? "on" : ""}" data-air-days="${n}">${this.t(n === 1 ? "airDay1" : "airDays").replace("{n}", n)}</button>`).join("")}</span></div>
      ${rooms.length ? `<div class="airgrid">${cards}</div>` : `<div class="empty">${this.t("airNone")}</div>`}</div>`;
  }
  };
}
