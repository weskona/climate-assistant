// Panel part "log-view": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // --------------------------------------------------------------------- log
  _openLog() {
    this._view = "log";
    this._logFilter = this._logFilter || { device: "", category: "", text: "" };
    const R = this._root;
    R.querySelector(".filters").innerHTML = ""; this._filterSig = "";
    const ids = [...(this._config.entities || []), ...Object.keys(this._config.covers || {})].sort((a, b) => this._name(a).localeCompare(this._name(b)));
    R.querySelector(".bar").innerHTML = `<button class="chip" data-act="back">← ${this.t("back")}</button><span class="bartitle">${this.t("log")}</span>`;
    this._markHeader();
    R.querySelector(".grid").innerHTML = `<div class="logwrap">
      <div class="logfilters">
        <select data-logfilter="device" data-pk="0"><option value="">${this.t("allDevices")}</option>
          <option value="__global" ${this._logFilter.device === "__global" ? "selected" : ""}>${this.t("globalLog")}</option>
          ${this._floorGroups(ids).map((g, _i, all) => {
            const opts = g.ids.map((id) => `<option value="${esc(id)}" ${this._logFilter.device === id ? "selected" : ""}>${esc(this._name(id))}</option>`).join("");
            return all.length > 1 || g.key !== "__none" ? `<optgroup label="${esc(g.name)}">${opts}</optgroup>` : opts;
          }).join("")}</select>
        <select data-logfilter="category"><option value="">${this.t("allCategories")}</option>
          ${Object.entries(this.t("cat")).map(([k, v]) => `<option value="${k}" ${this._logFilter.category === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        <input type="text" data-logfilter="text" placeholder="${this.t("searchLog")}" value="${esc(this._logFilter.text)}">
        <span class="sub" style="margin:0"><span class="logcount"></span></span>
      </div><div class="logrows"></div></div>`;
    this._renderLogRows();
  }

  _logText(e) {
    const tpl = (this.t("logt") || {})[e.kind];
    if (!tpl) return e.msg;
    const d = e.data || {};
    return tpl.replace(/\{(\w+)\}/g, (_, k) => {
      let v = d[k];
      if (v === undefined || v === null) return "–";
      if (k === "sensor") return this._name(v);
      if (k === "reason_key") return this.t({ window: "elReasonWindow", outside: "elReasonOutside", away: "elReasonAway", pv: "elReasonPv", summer: "elReasonSummer", vacation: "elReasonVacation", no_sensor: "elReasonNoSensor" }[v] || "elReasonWindow");
      if (k === "source") return v === "manual" ? this.t("manual") : this._name(v);
      if (typeof v === "number" && !Number.isInteger(v)) return v.toFixed(1);
      if (k === "window") return { open: this._lang === "de" ? "offen" : "open", closed: this._lang === "de" ? "geschlossen" : "closed", unknown: this._lang === "de" ? "unbekannt" : "unknown" }[v] || v;
      if (typeof v === "boolean") return v ? (this._lang === "de" ? "ja" : "yes") : (this._lang === "de" ? "nein" : "no");
      if (["mode_set"].includes(e.kind) && k === "value") return this.t(v);
      return String(v);
    });
  }

  _renderLogRows() {
    const R = this._root;
    const box = R.querySelector(".logrows");
    if (!box) return;
    const f = this._logFilter;
    const q = f.text.trim().toLowerCase();
    const rows = (this._log || []).filter((e) => {
      if (f.device === "__global" ? e.entity_id : f.device && e.entity_id !== f.device) return false;
      if (f.category && e.category !== f.category) return false;
      if (q && !(`${this._logText(e)} ${e.msg} ${e.entity_id ? this._name(e.entity_id) : ""}`).toLowerCase().includes(q)) return false;
      return true;
    }).reverse();
    const today = new Date().toDateString();
    const fmt = (iso) => {
      const d = new Date(iso);
      const time = d.toLocaleTimeString(this._hass.language, { hour12: false });
      return d.toDateString() === today ? time : `${d.toLocaleDateString(this._hass.language, { day: "2-digit", month: "2-digit" })} ${time}`;
    };
    R.querySelector(".logcount").textContent = `${rows.length} ${this.t("entriesCount")}`;
    const SHOWN = 500; // the newest ones: the list stays quick, the filters and the search reach back further
    box.innerHTML = (rows.length > SHOWN ? `<div class="sub" style="padding:6px 0">${this.t("logMore").replace("{n}", SHOWN)}</div>` : "") + (rows.length ? rows.slice(0, SHOWN).map((e) => `<div class="logrow ${esc(e.category)}">
      <span class="t">${fmt(e.ts)}</span>
      <span class="d" title="${esc(e.entity_id || "")}">${e.entity_id ? esc(this._name(e.entity_id)) : this.t("globalLog")}</span>
      <span class="c">${esc((this.t("cat") || {})[e.category] || e.category)}</span>
      <span class="m">${esc(this._logText(e))}</span></div>`).join("") : `<div class="sub" style="padding:14px 0">${this.t("noEntries")}</div>`);
  }
  };
}
