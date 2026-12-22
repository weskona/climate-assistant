// Panel part "settings-rooms": the settings tab "Rooms" (a room picker and one tab per kind of device).
export default function ({ esc, clone, I18N, CSS, LOGO }, ClimateAssistantPanel) {
  return class {
  /** The rooms (Home Assistant areas) with their devices: thermostats, air conditioners, shutters, window contacts; "__none" is "no room". */
  _roomIndex() {
    const map = new Map();
    const add = (id, kind) => {
      const l = this._loc(id), key = l.areaId || "__none";
      if (kind === "contacts" && !l.areaId) return; // a contact without a room belongs to no one
      if (!map.has(key)) map.set(key, { key, name: l.areaName || this.t("noArea"), floorId: l.floorId || "__none", floorName: l.floorName || this.t("noFloor"), level: l.level, radiators: [], acs: [], covers: [], awnings: [], contacts: [] });
      map.get(key)[kind].push(id);
    };
    for (const id of this._climateIds()) add(id, this._typeOf(id) === "ac" ? "acs" : "radiators");
    for (const id of this._coverIds()) add(id, "covers");
    for (const id of this._awningIds()) add(id, "awnings");
    for (const id of this._windowContacts()) add(id, "contacts");
    for (const [key, a] of Object.entries(this._hass.areas || {})) { // a room without thermostat, shutter and window contact (a garage): its own group "Without sensors", it still has its heat load
      if (map.has(key)) continue;
      map.set(key, { key, name: a.name || key, floorId: "__empty", floorName: this.t("roomsNoSensors"), level: null, radiators: [], acs: [], covers: [], awnings: [], contacts: [] });
    }
    return [...map.values()];
  }

  /** The rooms grouped by floor (by level, then name; "no floor" and "no room" last). */
  _roomGroups(rooms) {
    const floors = new Map();
    for (const r of rooms) {
      if (!floors.has(r.floorId)) floors.set(r.floorId, { key: r.floorId, name: r.floorName, level: r.level, rooms: [] });
      floors.get(r.floorId).rooms.push(r);
    }
    const rank = (k) => (k === "__empty" ? 2 : k === "__none" ? 1 : 0); // the rooms without sensors come last
    const out = [...floors.values()].sort((a, b) => (rank(a.key) - rank(b.key)) || ((a.level ?? 1e9) - (b.level ?? 1e9)) || a.name.localeCompare(b.name));
    for (const g of out) g.rooms.sort((a, b) => ((a.key === "__none") - (b.key === "__none")) || a.name.localeCompare(b.name));
    return out;
  }

  /** Label key for a room's contacts: only doors say "Doors", only windows "Windows", a mix "Windows & doors". */
  _contactTab(ids) {
    const door = (x) => ["door", "garage_door"].includes(((this._hass.states[x] || {}).attributes || {}).device_class);
    const doors = ids.filter(door).length;
    return doors === 0 ? "windowsTab" : doors === ids.length ? "doorsTab" : "windowsDoorsTab";
  }

  _roomCounts(r) {
    return [[r.radiators, "trvTab"], [r.acs, "acTab"], [r.covers, "coversTab"], [r.awnings, "awningsTab"], [r.contacts, this._contactTab(r.contacts)]].filter(([ids]) => ids.length).map(([ids, l]) => `${ids.length} ${this.t(l)}`).join(" · ");
  }

  /** Settings tab "Rooms": the list of the rooms by floor (floors fold in) on the left, the chosen room with one tab per kind of device on the right. */
  _setRooms() {
    const rooms = this._roomIndex();
    if (!rooms.length) return `<div class="scard"><div class="sub">${this.t("noDevices")}</div></div>`;
    const groups = this._roomGroups(rooms);
    if (!this._room || !rooms.some((r) => r.key === this._room)) this._room = groups[0].rooms[0].key;
    const r = rooms.find((x) => x.key === this._room);
    const closed = this._floorClosed || (this._floorClosed = new Set(groups.map((g) => g.key))); // at first every floor is folded in
    const issues = (x) => this._roomIssues([...x.radiators, ...x.acs, ...x.covers]).length;
    const row = (x) => `<button class="rrow ${x.key === r.key ? "sel" : ""}" data-room-pick="${esc(x.key)}"><b>${esc(x.name)}</b>${issues(x) ? `<span class="rw">⚠ ${issues(x)}</span>` : ""}<small>${esc(this._roomCounts(x))}</small></button>`;
    const list = `<div class="rlist">${groups.map((g) => `${groups.length > 1 || g.key !== "__none" ? `<button class="rfl" data-room-floor="${esc(g.key)}"><span>${closed.has(g.key) ? "▸" : "▾"} ${esc(g.name)}</span><small>${g.rooms.length}</small></button>` : ""}${closed.has(g.key) ? "" : g.rooms.map(row).join("")}`).join("")}</div>`;
    const tabs = [["trv", "trvTab", r.radiators.length], ["ac", "acTab", r.acs.length], ["covers", "coversTab", r.covers.length], ["awnings", "awningsTab", r.awnings.length], ["windows", this._contactTab(r.contacts), r.contacts.length], ["load", "loadTab", r.key === "__none" ? 0 : 1]].filter((x) => x[2] > 0);
    if (!tabs.some((x) => x[0] === this._roomTab)) this._roomTab = tabs.length ? tabs[0][0] : "trv";
    const dev = (html) => `<div class="mdetail rdev">${html}</div>`;
    const body = {
      trv: () => r.radiators.map((id) => dev(this._deviceDetail(id))).join(""),
      ac: () => r.acs.map((id) => dev(this._deviceDetail(id))).join(""),
      covers: () => r.covers.map((id) => dev(this._coverDetail(id))).join(""),
      awnings: () => r.awnings.map((id) => dev(this._awningDetail(id))).join(""),
      windows: () => this._setWindows(r.key),
      load: () => { const lr = this._loadRooms().find((x) => x.key === r.key); return lr ? `<div class="sub" style="margin:0 0 8px">${this.t("loadTabHint")}</div>${this._loadCard(lr)}` : ""; },
    }[this._roomTab];
    return `<div class="rlayout">${list}<div class="rmain">
      <div class="rhead"><h3>${esc(r.name)}</h3><small>${r.floorId === "__none" || r.floorId === "__empty" ? "" : esc(r.floorName) + " · "}${esc(this._roomCounts(r))}</small></div>
      <div class="rtabs">${tabs.map(([k, l, n]) => `<button class="rtab ${this._roomTab === k ? "on" : ""}" data-room-tab="${k}">${this.t(l)}${k === "load" ? "" : `<small>${n}</small>`}</button>`).join("")}</div>
      ${tabs.length ? `<div class="rbody">${body()}</div>` : `<div class="scard"><div class="sub">${this.t("noDevices")}</div></div>`}</div></div>`;
  }
  };
}
