import test from "node:test";
import assert from "node:assert/strict";
import { makePanel } from "./load-panel.mjs";

const near = (a, b, eps = 0.5) => assert.ok(Math.abs(a - b) <= eps, `${a} is not close to ${b}`);
const full = { room_area: 16, room_height: 2.5, load_wall_len: 4, load_window_m2: 2, load_wall: "brick36", load_glazing: "double_low", load_ceiling: "heated", load_floor: "heated" };

test("the heat load of a complete room adds walls, windows and ventilation (hand calculated: 710 W)", () => {
  const r = makePanel()._loadCalc(full);
  near(r.parts.wall, 409.6); // (4 m * 2.5 m - 2 m2) * U 1.6 * 32 K
  near(r.parts.window, 83.2); // 2 m2 * U 1.3 * 32 K
  near(r.parts.vent, 217.6); // 16 m2 * 2.5 m * 0.5 / h * 0.34 * 32 K
  near(r.total, 710.4);
  near(r.wm2, 44.4, 0.1);
  assert.equal(r.complete, true);
  assert.deepEqual(r.missing, []);
});

test("ceiling and floor to cold places add losses, to a heated room they add none", () => {
  const p = makePanel();
  const cold = p._loadCalc({ ...full, load_ceiling: "attic", load_floor: "cellar" });
  near(cold.parts.ceiling, 0.8 * 0.8 * 16 * 32); // U * share * area * K
  near(cold.parts.floor, 1.0 * 0.5 * 16 * 32);
  assert.ok(cold.total > p._loadCalc(full).total);
});

test("missing inputs are named and the rest is still added up", () => {
  const r = makePanel()._loadCalc({ room_area: 16 });
  assert.equal(r.complete, false);
  assert.deepEqual(r.missing, ["loadMissLen", "loadMissCeiling", "loadMissFloor"]);
  near(r.total, 217.6); // only the ventilation is known
});

test("windows need a glazing, a wall needs a construction or a U value", () => {
  const p = makePanel();
  assert.ok(p._loadCalc({ ...full, load_glazing: "" }).missing.includes("loadMissGlazing"));
  assert.ok(p._loadCalc({ ...full, load_wall: "" }).missing.includes("loadMissWall"));
  assert.ok(!p._loadCalc({ ...full, load_wall: "", load_wall_u: 0.5 }).missing.includes("loadMissWall"));
});

test("a room without a size cannot be calculated", () => {
  const r = makePanel()._loadCalc({ load_wall_len: 4 });
  assert.deepEqual(r.missing, ["loadMissArea"]);
  assert.equal(r.total, undefined);
});

test("a figure from a heat load report replaces the calculation", () => {
  const p = makePanel();
  const r = p._loadCalc({ ...full, load_watt: 900 });
  assert.equal(r.total, 900);
  assert.equal(r.manual, true);
  near(r.wm2, 900 / 16, 0.01);
  assert.equal(p._loadCalc({ load_watt: 900 }).wm2, null); // no size, no W/m2
});

// ---- the rooms: Home Assistant areas, thermostats, the switch
function house() {
  return makePanel({
    _managed: {},
    _draft: {
      entities: ["climate.wz", "climate.wz2", "climate.bad", "climate.flur", "climate.klima"],
      devices: { "climate.wz": { room_area: 24 }, "climate.bad": { room_area: 8, load_wall: "modern" } },
      room_loads: {},
    },
    _hass: {
      areas: { wohnzimmer: { name: "Wohnzimmer" }, bad: { name: "Bad" }, garage: { name: "Garage" }, keller: { name: "Waschkeller" } },
      entities: { "climate.wz": { area_id: "wohnzimmer" }, "climate.wz2": { area_id: "wohnzimmer" }, "climate.bad": { area_id: "bad" }, "climate.klima": { area_id: "wohnzimmer" } },
      states: {
        "climate.wz": { attributes: { friendly_name: "WZ TRV", hvac_modes: ["off", "heat"] } }, "climate.wz2": { attributes: { friendly_name: "WZ Fenster TRV", hvac_modes: ["off", "heat"] } },
        "climate.bad": { attributes: { friendly_name: "Bad TRV", hvac_modes: ["off", "heat"] } }, "climate.flur": { attributes: { friendly_name: "Flur TRV", hvac_modes: ["off", "heat"] } },
        "climate.klima": { attributes: { friendly_name: "Klima", hvac_modes: ["off", "cool", "heat"] } },
      },
    },
  });
}

test("the rooms are all areas plus every thermostat without an area; air conditioners are no rooms", () => {
  const rooms = house()._loadRooms();
  assert.deepEqual(rooms.map((r) => r.name), ["Bad", "Flur TRV", "Garage", "Waschkeller", "Wohnzimmer"]);
  assert.deepEqual(rooms.find((r) => r.key === "wohnzimmer").ids, ["climate.wz", "climate.wz2"]); // two thermostats, one room
  assert.deepEqual(rooms.find((r) => r.key === "garage").ids, []);
  assert.deepEqual(rooms.find((r) => r.key === "climate.flur").ids, ["climate.flur"]);
});

test("rooms with a thermostat count by default, areas without one only when switched on", () => {
  const p = house();
  const by = Object.fromEntries(p._loadRooms().map((r) => [r.key, r]));
  assert.equal(p._roomIncluded(by.wohnzimmer), true);
  assert.equal(p._roomIncluded(by.garage), false);
  p._draft.room_loads = { garage: { include: true }, wohnzimmer: { include: false } };
  assert.equal(p._roomIncluded(by.garage), true);
  assert.equal(p._roomIncluded(by.wohnzimmer), false);
});

test("the size of a room with a thermostat is the one of its radiator settings; a room without keeps its own", () => {
  const p = house();
  const by = Object.fromEntries(p._loadRooms().map((r) => [r.key, r]));
  assert.equal(p._roomLoadCfg(by.wohnzimmer).room_area, 24);
  p._draft.room_loads = { wohnzimmer: { room_area: 99 }, keller: { room_area: 12, load_wall_len: 3 } };
  assert.equal(p._roomLoadCfg(by.wohnzimmer).room_area, 24, "the thermostat's value wins, there is one value");
  assert.equal(p._roomLoadCfg(by.keller).room_area, 12);
  assert.equal(p._roomLoadCfg(by.keller).load_wall_len, 3);
});

test("values an earlier version kept on the thermostat are still found", () => {
  const p = house();
  const bad = p._loadRooms().find((r) => r.key === "bad");
  assert.equal(p._roomLoadCfg(bad).load_wall, "modern");
});

test("a room that is switched off or has no building data gives no result", () => {
  const p = house();
  const by = Object.fromEntries(p._loadRooms().map((r) => [r.key, r]));
  assert.equal(p._roomLoad(by.wohnzimmer), null, "no building data yet");
  assert.ok(p._roomLoad(by.bad), "the legacy construction counts as data");
  p._draft.room_loads = { bad: { include: false } };
  assert.equal(p._roomLoad(by.bad), null, "switched off");
  p._draft.room_loads = { garage: { include: true, room_area: 30, load_watt: 1500 } };
  assert.equal(p._roomLoad(by.garage).total, 1500, "an area without a thermostat works once switched on");
});

test("a new draft takes over the values kept on a thermostat", () => {
  const p = house();
  p._draft.devices["climate.bad"].load_wall_len = 3.5;
  p._normalizeDraft();
  assert.equal(p._draft.room_loads.bad.load_wall, "modern");
  assert.equal(p._draft.room_loads.bad.load_wall_len, 3.5);
  assert.equal(p._draft.devices["climate.bad"].load_wall, "", "moved, not copied");
});

test("a basement wall against the ground loses less heat than the same wall in the open air", () => {
  const p = makePanel();
  const air = p._loadCalc({ ...full, load_wall: "brick_ins" }).parts.wall;
  const earth = p._loadCalc({ ...full, load_wall: "earth_ins" }).parts.wall;
  assert.ok(Math.abs(earth - air * 0.45) < 1e-6, `${earth} vs ${air}`); // the same U (0.3), 45 % of the temperature difference
  assert.ok(p._loadCalc({ ...full, load_wall: "earth" }).parts.wall > earth); // not insulated: more
});

test("a room under the roof: the sloping roof area replaces the floor area as the ceiling and dormer walls count as outside wall", () => {
  const p = makePanel();
  const attic = { ...full, load_ceiling: "roof_ins", load_attic: true };
  const flat = p._loadCalc(attic);
  near(flat.parts.ceiling, 0.25 * 1 * 16 * 32); // as before: the floor area (U 0.25, whole temperature difference)
  const roofed = p._loadCalc({ ...attic, load_roof_m2: 22, load_dormer_m2: 5 });
  near(roofed.parts.ceiling, 0.25 * 22 * 32);
  near(roofed.parts.wall, (4 * 2.5 + 5 - 2) * 1.6 * 32); // the dormer walls are added to the outside wall, the windows come off
  near(roofed.total - flat.total, (22 - 16) * 0.25 * 32 + 5 * 1.6 * 32);
  assert.deepEqual(p._loadCalc({ ...attic, load_roof_m2: "", load_dormer_m2: 0 }), flat); // empty or 0: exactly as before
  assert.deepEqual(p._loadCalc({ ...attic, load_attic: false, load_roof_m2: 22, load_dormer_m2: 5 }), flat); // without the tick the two areas are not used
});
