// Panel part "events": methods of the panel class, added to it by climate-assistant-panel.js.
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  // ------------------------------------------------------------------ events
  _onInput(e) {
    const dsx = e.target.dataset || {};
    if (dsx.whatif) { // the what-if card: recompute in place (the page is not rebuilt, so typing is not interrupted)
      this._whatif = this._whatif || { flow: 0, temp: 0 };
      this._whatif[dsx.whatif] = e.target.value === "" ? 0 : parseFloat(e.target.value);
      const out = this._root.querySelector(".wiout");
      if (out && this._wiCalc) out.innerHTML = this._wiCalc(Number(this._whatif.flow) || 0, Number(this._whatif.temp) || 0);
      return;
    }
    if (dsx.markerText !== undefined || dsx.markerDay !== undefined) {
      this._markerDraft = this._markerDraft || { text: "", day: "" };
      if (dsx.markerText !== undefined) this._markerDraft.text = e.target.value; else this._markerDraft.day = e.target.value;
      return;
    }
    if (this._view === "main" && e.target.dataset.ftext !== undefined) {
      this._filter.text = e.target.value;
      const reset = this._root.querySelector("[data-freset]");
      if (reset) reset.hidden = !this._filterActive();
      this._render();
      return;
    }
    if (this._view === "log" && e.target.dataset.logfilter === "text") {
      this._logFilter.text = e.target.value; this._renderLogRows(); return;
    }
    if (this._view !== "settings") return;
    const el = e.target;
    if (el.classList.contains("wflt")) {
      const q = el.value.toLowerCase();
      this._root.querySelectorAll(".wrow").forEach((r) => (r.hidden = !r.dataset.name.includes(q)));
      this._windowFilter = el.value;
      return;
    }
    if (el.classList.contains("flt")) {
      const q = el.value.toLowerCase();
      this._root.querySelectorAll(".list .mrow").forEach((r) => (r.hidden = !r.dataset.name.includes(q)));
      this._root.querySelectorAll(".list .lgroup").forEach((g) => (g.hidden = !g.querySelector(".mrow:not([hidden])")));
      return;
    }
    if (el.dataset.bind && (el.type === "text" || el.type === "number" || el.type === "time")) {
      this._bind(el);
      const rm = /^devices\/(.+)\/(room_area|room_height)$/.exec(el.dataset.bind);
      if (rm) { // the same room: hand the value on to the other thermostats of the room that have none yet
        const value = ((this._draft.devices || {})[rm[1]] || {})[rm[2]];
        if (value !== undefined && value !== "") for (const x of this._roomSiblings(rm[1])) {
          const dev = (this._draft.devices = this._draft.devices || {})[x] = this._draft.devices[x] || {};
          this._handed = this._handed || {};
          const key = `${x}/${rm[2]}`;
          if (dev[rm[2]] === undefined || dev[rm[2]] === "" || dev[rm[2]] === this._handed[key]) { dev[rm[2]] = value; this._handed[key] = value; } // typing "14" passes "1" first: replace what was handed on
        }
      }
      if (/\/(azimuth|azimuth_left|azimuth_right|min_elevation)$/.test(el.dataset.bind)) this._updateAzDiagram();
      if (/^(room_loads\/.+|devices\/.+\/(room_area|room_height))$/.test(el.dataset.bind) && e.type === "change") this._renderSettings(); // the heat load result follows the inputs
      this._updateDirty();
    }
  }

  _bind(el) {
    let v = el.value;
    if (el.dataset.type === "int") v = v === "" ? "" : parseInt(v, 10);
    else if (el.dataset.type === "float") v = v === "" ? "" : parseFloat(v);
    else if (el.dataset.type === "bool") v = el.checked;
    else if (el.dataset.type === "tri") v = v === "" ? "" : v === "1"; // follows the general setting / yes / no
    else if (el.dataset.type === "deg") {
      const n = parseFloat(String(el.value).replace(",", ".").match(/-?\d+(?:\.\d+)?/)?.[0] ?? "");
      if (el.value.trim() === "") v = "";
      else if (!Number.isFinite(n)) { el.classList.add("bad"); el.title = this.t("cvDirectionBad"); return; }
      else v = Math.max(Number(el.dataset.min), Math.min(Number(el.dataset.max), el.dataset.int !== undefined ? Math.round(n) : Math.round(n * 10) / 10));
      el.classList.remove("bad"); el.title = "";
    } else if (el.dataset.type === "pos") {
      const n = parseInt(String(el.value).trim(), 10);
      if (el.value.trim() === "") v = "";
      else if (!Number.isFinite(n)) { el.classList.add("bad"); el.title = this.t("cvDirectionBad"); return; }
      else v = Math.max(0, Math.min(100, n));
      el.classList.remove("bad"); el.title = "";
    } else if (el.dataset.type === "azimuth") {
      v = this._parseAzimuth(el.value);
      el.classList.toggle("bad", v === null);
      el.title = v === null ? this.t("cvDirectionBad") : "";
      if (v === null) return; // typing something unfinished: keep the last valid value
    }
    this._set(el.dataset.bind, v);
  }

  _onChange(e) {
    const el = e.target;
    if (el.dataset && el.dataset.heatImportFile !== undefined) { this._heatImport(el.files && el.files[0]); el.value = ""; return; }
    if (this._view === "log") {
      if (el.dataset.logfilter) { this._logFilter[el.dataset.logfilter] = el.value; this._renderLogRows(); }
      return;
    }
    if (this._view === "settings" && el.dataset.panelset) {
      if (el.dataset.panelset === "title") this._savePanelSetting({ panel_title: el.value });
      else if (el.dataset.panelset === "card") this._savePanelSetting({ dashboard_card: !!el.checked });
      return;
    }
    if (this._view === "settings") {
      if (el.dataset.contactUse !== undefined) {
        const list = this._draft.ignored_contacts;
        const k = list.indexOf(el.dataset.contactUse);
        if (el.checked && k >= 0) list.splice(k, 1);
        else if (!el.checked && k < 0) list.push(el.dataset.contactUse);
        this._renderSettings();
      } else if ((el.dataset.type === "azimuth" || el.dataset.type === "deg" || el.dataset.type === "pos") && el.dataset.bind) {
        this._bind(el);
        const az = /^covers\/(.+)\/azimuth$/.exec(el.dataset.bind || "");
        const cfg = az && (this._draft.covers || {})[az[1]];
        if (cfg && typeof cfg.azimuth === "number") { // a direction is set: both sides start with where the sun can stand in front of the window here
          const auto = this._sunSides(cfg.azimuth, cfg.min_elevation);
          ["azimuth_left", "azimuth_right"].forEach((side, n) => { if (cfg[side] === undefined || cfg[side] === "" || cfg[side] === null) cfg[side] = auto[n]; });
        }
        if (!el.classList.contains("bad")) this._renderSettings(); // normalises the text ("225° SW" becomes 225)
      } else if (el.dataset.coverToggle !== undefined && el.type === "checkbox") {
        this._toggleCover(el.dataset.coverToggle);
        this._renderSettings();
      } else if (el.dataset.awningToggle !== undefined && el.type === "checkbox") {
        this._draft.awnings = this._draft.awnings || {};
        if (el.checked) this._draft.awnings[el.dataset.awningToggle] = this._draft.awnings[el.dataset.awningToggle] || {};
        else delete this._draft.awnings[el.dataset.awningToggle];
        this._dirty = true;
        this._renderSettings();
      } else if (el.dataset.addCoverContact !== undefined) {
        if (el.value) { this._toggle(`covers/${el.dataset.addCoverContact}/contacts`, el.value); this._renderSettings(); }
      } else if (el.dataset.heatRole !== undefined && el.value === "__all__") {
        const role = el.dataset.heatRole;
        const lists = this._heatAll = this._heatAll || {};
        const integ = (this._heatCands || []).find((x) => x.entry_id === (this._draft.heating_integration || ""));
        lists[role] = (lists[role] ?? (integ && !["gas", "gas_pulse"].includes(role) ? 0 : 1)) + 1; // wider list: integration -> whole house -> everything
        el.value = (this._draft.heating || {})[role] || "";
        this._renderSettings();
      } else if (el.dataset.heatInteg !== undefined) {
        const c = (this._heatCands || []).find((x) => x.entry_id === el.value);
        this._draft.heating_integration = el.value;
        this._heatAll = {}; // the lists follow the integration again
        if (c) {
          const h = this._draft.heating || (this._draft.heating = {});
          for (const [role, entity] of Object.entries(c.suggest)) h[role] = entity; // the gas meter stays as it is
        }
        this._renderSettings();
      } else if (el.dataset.copyDev !== undefined) {
        const src = (this._draft.devices || {})[el.value] || {};
        if (el.value) {
          const dst = (this._draft.devices[el.dataset.copyDev] = this._draft.devices[el.dataset.copyDev] || {});
          for (const k of ["window_open_delay", "window_close_delay", "door_open_delay", "preheat_minutes", "use_area_windows"]) { if (src[k] === undefined) delete dst[k]; else dst[k] = src[k]; }
          this._renderSettings();
        }
      } else if (el.dataset.copyCover !== undefined) {
        const src = (this._draft.covers || {})[el.value] || {};
        if (el.value) {
          const dst = this._draft.covers[el.dataset.copyCover];
          for (const k of ["azimuth_left", "azimuth_right", "min_elevation", "shade_position", "vent_position", "daily", "sunset_follow", "sunset_position"]) { if (src[k] === undefined) delete dst[k]; else dst[k] = src[k]; }
          this._renderSettings();
        }
      } else if (el.dataset.importFile !== undefined) {
        this._importBackup(el);
      } else if (el.dataset.priceAll !== undefined) {
        this._priceAll = el.checked; this._renderSettings();
      } else if (el.dataset.addObserved !== undefined) {
        if (el.value) { this._toggle("observed_sensors", el.value); this._renderSettings(); }
      } else if (el.dataset.addElecPresence !== undefined) {
        if (el.value) { this._toggle(`electric_heaters/${el.dataset.addElecPresence}/presence`, el.value); this._renderSettings(); }
      } else if (el.dataset.addPresence !== undefined) {
        if (el.value) { this._toggle("presence_entities", el.value); this._renderSettings(); }
      } else if (el.dataset.addLinked !== undefined) {
        if (el.value) { const dv = (this._draft.devices[el.dataset.addLinked] = this._draft.devices[el.dataset.addLinked] || {}); (dv.linked_trvs = dv.linked_trvs || []).push(el.value); this._renderSettings(); }
      } else if (el.dataset.addVsensor !== undefined) {
        const [si, vi] = el.dataset.addVsensor.split(".").map(Number);
        const v = this._draft.schedules[si].variants[vi];
        if (el.value) { (v.sensors = v.sensors || []).push(el.value); this._renderSettings(); }
      } else if (el.dataset.addContact !== undefined) {
        if (el.value) { this._toggle(`devices/${el.dataset.addContact}/window_sensors`, el.value); this._renderSettings(); }
      } else if (el.dataset.arr && el.type === "checkbox") {
        this._toggle(el.dataset.arr, el.dataset.val);
        this._renderSettings();
      } else if (el.dataset.bind && (el.tagName === "SELECT" || el.type === "checkbox")) {
        this._bind(el);
        if (el.dataset.bind === "cover_settings/outdoor_sensor" && el.value) { // a sensor is chosen: start with the recommended minimum outdoor temperature
          const cs = (this._draft.cover_settings = this._draft.cover_settings || {});
          if (cs.outdoor_min === undefined || cs.outdoor_min === "" || cs.outdoor_min === null) { cs.outdoor_min = this._recommendedOutdoorMin(); this._renderSettings(); }
        }
        this._updateDirty();
        if (el.dataset.rerender !== undefined) this._renderSettings();
      }
      return;
    }
    if (el.dataset.fsel) {
      this._filter[el.dataset.fsel] = el.value;
      this._saveFilter(); this._filterSig = "";
      el.blur(); this._render();
      return;
    }
    const ext = el.closest("select[data-ext]");
    if (ext) { // fan speed and swing of an air conditioner or ventilation
      this._hass.callService("climate", `set_${ext.dataset.ext}`, { entity_id: ext.closest(".card").dataset.id, [ext.dataset.ext]: ext.value });
      return;
    }
    const sel = el.closest("select[data-preset]");
    if (!sel) return;
    this._hass.callService("climate", "set_preset_mode", { entity_id: sel.closest(".card").dataset.id, preset_mode: sel.value });
  }

  _loadExpanded() {
    try { return new Set(JSON.parse(localStorage.getItem("climate_assistant_expanded") || "[]")); } catch (e) { return new Set(); }
  }

  /** Bulk actions only touch the filtered devices; without a filter they apply to all managed ones. */
  /** A pure heater outside summer mode is never left off (option keep_heating): the Off button would do nothing. */
  _mustStayOn(s) {
    if (this._summer || (this._config && this._config.keep_heating === false)) return false;
    const m = (s.attributes && s.attributes.hvac_modes) || [];
    return m.includes("heat") && !m.includes("cool") && !m.includes("heat_cool");
  }

  _targetIds() {
    return this._visibleIds && this._visibleIds.length ? { entity_id: this._visibleIds } : {};
  }

  /** Bulk menu: apply a profile or a mode to all (or all filtered) devices. */
  _bulkPick(value) {
    const [kind, v] = value.split(":");
    if (kind === "profile") this._hass.callService("climate_assistant", "apply_profile", { profile: v, ...this._targetIds() });
    else if (kind === "mode") this._hass.callService("climate_assistant", "set_hvac_mode", { hvac_mode: v, ...this._targetIds() });
  }

  _onClick(e) {
    if (this._bulkOpen && !e.target.closest(".bulkwrap")) { this._bulkOpen = false; this._render(); } // click outside closes the menu
    const tipEl = e.target.closest(".tipbtn");
    if (tipEl && this._view !== "heating") { // explanation bubble in the settings
      const was = tipEl.classList.contains("open");
      this._root.querySelectorAll(".tipbtn.open").forEach((x) => x.classList.remove("open"));
      if (!was) tipEl.classList.add("open");
      e.preventDefault();
      return;
    }
    if (!e.target.closest(".tipbtn")) this._root.querySelectorAll(".tipbtn.open").forEach((b) => b.classList.remove("open")); // a click elsewhere hides an open explanation
    const el = e.target.closest("button, h2");
    if (!el) return;
    if (this._view === "log") { if (el.dataset.act === "back") this._goMain(); return; }
    if (this._view === "roomstats") {
      const el = e.target.closest("[data-act],[data-rs-days]");
      if (!el) return;
      if (el.dataset.act === "back") this._goMain();
      else if (el.dataset.rsDays) { this._rsDays = Number(el.dataset.rsDays); this._openRoomStats(); }
      return;
    }
    if (this._view === "air") {
      if (el.dataset.act === "back") this._goMain();
      else if (el.dataset.airDays) { this._airDays = Number(el.dataset.airDays); this._openAir(); }
      return;
    }
    if (this._view === "heating") {
      if (el.dataset.act === "back") this._goMain();
      else if (el.dataset.heatTab) { this._heatTab = el.dataset.heatTab; this._renderHeating(); }
      else if (el.dataset.task) this._setTask(el.dataset.task, el.dataset.taskState);
      else if (el.dataset.taskReset) this._resetTasks(el.dataset.taskReset.split("|"));
      else if (el.dataset.goset) { this._openSettings(); this._tab = el.dataset.goset; this._renderSettings(); }
      else if (el.dataset.act === "heat-backup") this._heatBackup();
      else if (el.dataset.act === "heat-import") { const f = this._root.querySelector("[data-heat-import-file]"); if (f) f.click(); }
      else if (el.dataset.act === "heat-reset-rooms") this._heatResetRooms();
      else if (el.dataset.markerAdd !== undefined) this._addMarker();
      else if (el.dataset.markerDel) this._deleteMarker(el.dataset.markerDel);
      else if (el.dataset.act === "heat-csv") this._heatCsv();
      else if (el.dataset.act === "heat-print") this._heatPrint();
      else if (el.dataset.heatDays) { this._heatDays = Number(el.dataset.heatDays); this._openHeating(); }
      else if (el.dataset.heatApply) this._heatApply(el.dataset.heatApply, Number(el.dataset.val));
      else if (el.dataset.heatReset !== undefined) this._heatReset();
      else if (el.dataset.tip) { // a tap (no hover on a phone) shows the bubble, another tap hides it; the card does not change
        const was = el.classList.contains("open");
        this._root.querySelectorAll(".tipbtn.open").forEach((b) => b.classList.remove("open"));
        if (!was) el.classList.add("open");
      }
      return;
    }
    if (el.dataset.act === "reload-config") { this._loadConfig(); return; }
    if (el.dataset.act === "heating") { this._openHeating(); return; }
    if (el.dataset.act === "air") { this._openAir(); return; }
    if (el.dataset.act === "roomstats") { this._openRoomStats(); return; }
    if (this._view === "settings") return this._onSettingsClick(el);
    if (el.dataset.bulkToggle !== undefined) { this._bulkOpen = !this._bulkOpen; this._render(); return; }
    if (el.dataset.bulkPick !== undefined) { this._bulkPick(el.dataset.bulkPick); this._bulkOpen = false; this._render(); return; }
    if (el.dataset.ffloor !== undefined) {
      const key = el.dataset.ffloor;
      const fl = this._filter.floors;
      this._filter.floors = key === "" ? [] : fl.includes(key) ? fl.filter((k) => k !== key) : [...fl, key];
      this._saveFilter(); this._filterSig = ""; this._render(); return;
    }
    if (el.dataset.expand !== undefined) {
      this._expanded = this._expanded || this._loadExpanded();
      const key = el.dataset.expand;
      if (this._expanded.has(key)) this._expanded.delete(key); else this._expanded.add(key);
      try { localStorage.setItem("climate_assistant_expanded", JSON.stringify([...this._expanded])); } catch (e) { /* ignore */ }
      this._render(); return;
    }
    if (el.dataset.cover) { this._hass.callService("cover", el.dataset.cover, { entity_id: el.dataset.id }); return; }
    if (el.dataset.ftoggle !== undefined) { this._filterOpen = !this._filterOpen; this._filterSig = ""; this._render(); return; }
    if (el.dataset.freset !== undefined) {
      this._filter = { floors: [], area: "", status: "", type: "", text: "" };
      this._saveFilter(); this._filterSig = ""; this._render(); return;
    }
    const card = el.closest(".card");
    const id = card && card.dataset.id;
    if (el.dataset.boost !== undefined && id) { this._hass.callService("climate_assistant", "boost", { entity_id: id }); return; }
    if (el.dataset.mode && id) {
      this._hass.callService("climate_assistant", "set_hvac_mode", { entity_id: id, hvac_mode: el.dataset.mode });
    } else if (el.dataset.stepDir && id) {
      const s = this._hass.states[id];
      const m = this._managed[id] || {};
      const step = parseFloat(card.dataset.step);
      const a = s.attributes;
      const pend = (this._pending = this._pending || {});
      const shownNow = m.target ?? a.temperature ?? 0;
      const base = this._pendingTarget(id, shownNow); // what the card shows, also while the last value is still on its way to the device
      let v = base + step * parseInt(el.dataset.stepDir, 10);
      v = Math.min(a.max_temp ?? 35, Math.max(a.min_temp ?? 5, v));
      v = +(Math.round(v / step) * step).toFixed(2); // no 21.700000000000003
      this._debounce = this._debounce || {};
      clearTimeout(this._debounce[id]);
      card.querySelector(".val").textContent = `${v.toFixed(1)}${this._hass.config.unit_system.temperature}`;
      pend[id] = { v, until: Date.now() + 8000 }; // stays until the new target arrives (or 8 s): clicks right after the send go on counting
      this._debounce[id] = setTimeout(() => {
        this._hass.callService("climate_assistant", "set_temperature", { entity_id: id, temperature: v });
      }, 600);
    } else if (el.dataset.more) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: el.dataset.more } }));
    }
  }

  /** The target a card shows: the value just clicked while it is on its way, else the real one. */
  _pendingTarget(id, target) {
    const p = this._pending && this._pending[id];
    if (!p) return target;
    if (Date.now() > p.until || (typeof target === "number" && Math.abs(target - p.v) < 1e-6)) { delete this._pending[id]; return target; }
    return p.v;
  }

  _onSettingsClick(el) {
    const d = this._draft;
    const ds = el.dataset;
    if (ds.act === "save") return this._saveSettings();
    if (ds.act === "cancel" || ds.act === "back") { this._goMain(); return; }
    if (ds.selDev !== undefined) { this._selDev = ds.selDev; return this._renderSettings(); }
    if (ds.contactAll !== undefined) { // all / none of the contacts that are visible (after filtering)
      const ids = [...this._root.querySelectorAll(".wrow:not([hidden]) [data-contact-use]")].map((i) => i.dataset.contactUse);
      const rest = d.ignored_contacts.filter((id) => !ids.includes(id));
      d.ignored_contacts = ds.contactAll === "1" ? rest : [...new Set([...rest, ...ids])];
      return this._renderSettings();
    }
    if (ds.selCover !== undefined) { this._selCover = ds.selCover; return this._renderSettings(); }
    if (ds.coverToggle !== undefined) { this._toggleCover(ds.coverToggle); return this._renderSettings(); }
    if (ds.rmCoverContact) { this._toggle(`covers/${ds.rmCoverContact}/contacts`, ds.val); return this._renderSettings(); }
    if (ds.selPlan !== undefined) { this._selPlan = Number(ds.selPlan); return this._renderSettings(); }
    if (ds.addDev !== undefined) { if (!d.entities.includes(ds.addDev)) d.entities.push(ds.addDev); return this._renderSettings(); }
    if (ds.roomPick !== undefined) { this._room = ds.roomPick; return this._renderSettings(); }
    if (ds.roomFloor !== undefined) { const c = this._floorClosed || (this._floorClosed = new Set()); if (c.has(ds.roomFloor)) c.delete(ds.roomFloor); else c.add(ds.roomFloor); return this._renderSettings(); }
    if (ds.roomTab !== undefined) { this._roomTab = ds.roomTab; return this._renderSettings(); }
    if (ds.tab) { this._tab = ds.tab; return this._renderSettings(); }
    if (ds.selall !== undefined) {
      const on = ds.selall === "1";
      this._root.querySelectorAll(".list .mrow:not([hidden]) input[type=checkbox]").forEach((i) => {
        if (i.checked !== on) this._toggle("entities", i.dataset.val);
      });
      return this._renderSettings();
    }
    if (ds.devSched !== undefined) {
      const sc = d.schedules[Number(ds.devSched)];
      if (sc) {
        sc.entities = sc.entities || [];
        const k = sc.entities.indexOf(ds.dev);
        if (k >= 0) sc.entities.splice(k, 1); else sc.entities.push(ds.dev);
      }
      return this._renderSettings();
    }
    if (ds.floorSched !== undefined) {
      const sc = d.schedules[Number(ds.floorSched)];
      const pool = sc && sc.kind === "cover" ? Object.keys(d.covers || {}) : d.entities.filter((id) => this._typeOf(id) === (sc && sc.kind === "ac" ? "ac" : "radiator"));
      const group = this._floorGroups(pool.filter((id) => this._hass.states[id])).find((g) => g.key === ds.floorKey);
      if (sc && group) {
        const all = group.ids.every((id) => sc.entities.includes(id));
        sc.entities = all ? sc.entities.filter((id) => !group.ids.includes(id)) : [...new Set([...sc.entities, ...group.ids])];
      }
      return this._renderSettings();
    }
    if (ds.applyPreheat) {
      const dev = (d.devices[ds.applyPreheat] = d.devices[ds.applyPreheat] || {});
      dev.preheat_minutes = Number(ds.val);
      return this._renderSettings();
    }
    if (ds.act === "theme") { this._setTheme(ds.val); return this._renderSettings(); }
    if (ds.act === "export") return this._exportBackup();
    if (ds.act === "exportRoomData") return this._exportRoomData();
    if (ds.act === "exportLog") return this._exportLog();
    if (ds.act === "import") { const inp = this._root.querySelector("[data-import-file]"); if (inp) inp.click(); return; }
    if (ds.rmContact) { this._toggle(`devices/${ds.rmContact}/window_sensors`, ds.val); return this._renderSettings(); }
    if (ds.arr) { this._toggle(ds.arr, ds.num ? Number(ds.val) : ds.val); return this._renderSettings(); }
    if (ds.addElectric) {
      (this._draft.electric_heaters = this._draft.electric_heaters || []).push({ id: `e${Date.now().toString(36)}`, name: "", entity: "", presence: [] });
      return this._renderSettings();
    }
    if (ds.delElectric !== undefined) { this._draft.electric_heaters.splice(Number(ds.delElectric), 1); return this._renderSettings(); }
    if (ds.addSchedule) {
      const name = `${this.t("schedules")} ${d.schedules.length + 1}`;
      if (ds.addSchedule === "cover") {
        d.schedules.push({ kind: "cover", name, enabled: true, entities: Object.keys(d.covers || {}),
          entries: [{ daytype: "workday", start: "06:30", end: "21:00" }, { daytype: "free", start: "08:30", end: "22:30" }] });
      } else if (ds.addSchedule === "ac") {
        d.schedules.push({ kind: "ac", name, enabled: true, entities: d.entities.filter((x) => this._typeOf(x) === "ac"), entries: [],
          variants: [{ season: "", ac_mode: "cool", ac_target: "", ac_off: true, sensors: [], sensor_mode: "avg", fan_mode: "", swing_mode: "", swing_horizontal_mode: "", preset_mode: "", ac_target_low: "", ac_target_high: "", outdoor_min: "", outdoor_max: "", pv_sensor: "", pv_min: "", pv_delta: "", humidity_sensor: "", humidity_target: "", entries: [{ days: [0, 1, 2, 3, 4], start: "08:00", end: "18:00" }] }] });
      } else {
        d.schedules.push({ kind: "heating", name, enabled: true, target: d.plan.target, setback: d.plan.setback, entities: d.entities.filter((x) => this._typeOf(x) === "radiator"),
          entries: [{ days: [0, 1, 2, 3, 4], start: "06:00", end: "22:00" }, { days: [5, 6], start: "08:00", end: "23:00" }] });
      }
      this._selPlan = d.schedules.length - 1;
      return this._renderSettings();
    }
    if (ds.backfill !== undefined) {
      this._backfill = { busy: true };
      this._renderSettings();
      this._hass.callWS({ type: "climate_assistant/backfill_heating" }).then((r) => { this._backfill = { done: r }; }, (e) => { this._backfill = { error: (e && e.code) || "failed" }; }).then(() => this._renderSettings());
      return;
    }
    if (ds.genTab !== undefined) { this._genTab = ds.genTab; return this._renderSettings(); }
    if (ds.heatSetTab !== undefined) { this._heatSetTab = ds.heatSetTab; return this._renderSettings(); }
    if (ds.ovTab !== undefined) { this._ovTab = Number(ds.ovTab); return this._renderSettings(); }
    if (ds.entryDaytype !== undefined) { // workdays / free days instead of weekdays
      const [tok, j, type] = ds.entryDaytype.split(".");
      const e = this._entryOwner(tok).entries[Number(j)];
      if (e.daytype === type) delete e.daytype; else { e.daytype = type; e.days = []; }
      return this._renderSettings();
    }
    if (ds.entryDay !== undefined) {
      const [tok, j, k] = ds.entryDay.split(".");
      const e = this._entryOwner(tok).entries[Number(j)];
      delete e.daytype;
      e.days = e.days || [];
      const at = e.days.indexOf(Number(k));
      if (at >= 0) e.days.splice(at, 1); else e.days.push(Number(k));
      return this._renderSettings();
    }
    if (ds.radType !== undefined && ds.radDev) {
      const dev = (d.devices[ds.radDev] = d.devices[ds.radDev] || {});
      dev.radiator_type = dev.radiator_type === ds.radType ? "" : ds.radType; // a second click clears it
      return this._renderSettings();
    }
    if (ds.rmLinked !== undefined) {
      const [dev, k] = [ds.rmLinked.slice(0, ds.rmLinked.lastIndexOf(".")), Number(ds.rmLinked.slice(ds.rmLinked.lastIndexOf(".") + 1))];
      ((d.devices[dev] || {}).linked_trvs || []).splice(k, 1);
      return this._renderSettings();
    }
    if (ds.resetFilter !== undefined) {
      if (!window.confirm(this.t("acFilterConfirm"))) return;
      this._hass.callWS({ type: "climate_assistant/reset_filter", entity_id: ds.resetFilter }).then(() => { const m = this._managed[ds.resetFilter]; if (m) m.filter_hours = 0; this._renderSettings(); }).catch(() => {});
      return;
    }
    if (ds.rmVsensor !== undefined) {
      const [si, vi, k] = ds.rmVsensor.split(".").map(Number);
      d.schedules[si].variants[vi].sensors.splice(k, 1);
      return this._renderSettings();
    }
    if (ds.addVariant !== undefined) {
      const sc = d.schedules[Number(ds.addVariant)];
      const used = (sc.variants || []).map((v) => v.season || "");
      const season = !used.length ? "" : !used.includes("summer") ? "summer" : !used.includes("winter") ? "winter" : "";  // the next one is for the season that has no variant yet
      (sc.variants = sc.variants || []).push({ season, ac_mode: season === "winter" ? "heat" : "cool", ac_target: "", ac_off: true, sensors: [], sensor_mode: "avg", fan_mode: "", swing_mode: "", swing_horizontal_mode: "", preset_mode: "", ac_target_low: "", ac_target_high: "", outdoor_min: "", outdoor_max: "", pv_sensor: "", pv_min: "", pv_delta: "", humidity_sensor: "", humidity_target: "", entries: [{ days: [0, 1, 2, 3, 4], start: "08:00", end: "18:00" }] });
      return this._renderSettings();
    }
    if (ds.rmVariant !== undefined) {
      const [si, vi] = ds.rmVariant.split(".").map(Number);
      if (!window.confirm(this.t("rmVariantConfirm").replace("{n}", vi + 1))) return;
      d.schedules[si].variants.splice(vi, 1);
      return this._renderSettings();
    }
    if (ds.rmSchedule !== undefined) {
      const doomed = d.schedules[Number(ds.rmSchedule)];
      if (!window.confirm(this.t("rmPlanConfirm").replace("{name}", (doomed && doomed.name) || "–"))) return;
      d.schedules.splice(Number(ds.rmSchedule), 1);
      this._selPlan = Math.max(0, Math.min(this._selPlan, d.schedules.length - 1));
      return this._renderSettings();
    }
    if (ds.addEntry !== undefined) {
      const owner = this._entryOwner(ds.addEntry);
      owner.entries.push(this._entryKindOf(ds.addEntry) === "cover" ? { daytype: "workday", start: "06:30", end: "21:00" } : { days: [0, 1, 2, 3, 4, 5, 6], start: "06:00", end: "22:00" });
      return this._renderSettings();
    }
    if (ds.rmEntry !== undefined) {
      const [tok, j] = ds.rmEntry.split(".");
      this._entryOwner(tok).entries.splice(Number(j), 1);
      return this._renderSettings();
    }
  }
  };
}
