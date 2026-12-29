// Working farm machines for Craftorio with Farms, phase 1. Each is written in its own local coords and
// turned into place. scripts/check-farms.mjs checks water, wiring, rails and hopper paths.

// ---------- turning ----------
const CW = { north: 'east', east: 'south', south: 'west', west: 'north' };
const SIDES4 = ['north', 'south', 'east', 'west'];
/** Turn a block state k quarter turns clockwise (seen from above). */
export function turn(state, k) {
  k = ((k % 4) + 4) % 4; const m = state.match(/^([^[]+)\[(.*)\]$/); if (!k || !m) return state;
  const cw = (d) => { for (let i = 0; i < k; i++) d = CW[d] || d; return d; };
  const props = m[2].split(',').map((p) => {
    let [a, v] = p.split('=');
    if (SIDES4.includes(a)) a = cw(a);
    else if (a === 'facing') v = cw(v);
    else if (a === 'orientation') v = v.split('_').map(cw).join('_');
    else if (a === 'axis' && k % 2) v = v === 'x' ? 'z' : v === 'z' ? 'x' : v;
    else if (a === 'shape' && /_/.test(v)) {
      if (v === 'east_west' || v === 'north_south') v = k % 2 ? (v === 'east_west' ? 'north_south' : 'east_west') : v;
      else if (v.startsWith('ascending_')) v = 'ascending_' + cw(v.slice(10));
      else { const s = v.split('_').map(cw); if (s.every(d => SIDES4.includes(d))) v = `${s.find(d => d === 'north' || d === 'south')}_${s.find(d => d === 'east' || d === 'west')}`; }
    }
    return `${a}=${v}`;
  });
  return `${m[1]}[${props.join(',')}]`;
}
/** Local (0,0,0) lands on `at`, turned k quarter turns clockwise. */
export function placed({ set }, [ax, ay, az], k) {
  const rot = (x, z) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, z]; };
  const s = (x, y, z, b) => { const [a, c] = rot(x, z); set(ax + a, ay + y, az + c, turn(b, k)); };
  const fill = (x1, y1, z1, x2, y2, z2, b) => { for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) s(x, y, z, b); };
  return { set: s, fill };
}

export const hop = (f) => `hopper[enabled=true,facing=${f}]`;
const BARREL = 'barrel[facing=up,open=false]', WATER = 'water[level=0]';
const dust = (...on) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${on.includes(d) ? 'side' : 'none'}`).join(',')},power=0]`;
const rail = (s) => `rail[shape=${s},waterlogged=false]`;
const DEEP = 'polished_deepslate';

// ---------- cane and bamboo ----------
// Runs along x. Across z: B P C C P B P C C P B P C C P B. C = crop, P = piston under observer, B = wiring.
// Each tier is 6 tall:
//   0 floor   1 cart loop   2 mud (cane: water under the pistons)   3 crop   4 crop + piston   5 crop + observer
// An observer sees the third block grow, the dust behind it fires the row, and the pistons snap the crop at
// its second block. Two crops back to back with pistons outside leave drops nowhere to go but the mud, and
// a hopper minecart looping under both rows picks them up through it. Five hoppers under one lane unload it.
export const ROW = { crops: [[2, 3], [7, 8], [12, 13]], wires: [0, 5, 10, 15], tier: 6, tiers: 4 };
export function rowFarm(t, { len, crop, wet, accent, light }) {
  const { set, fill } = t, end = len - 1;
  for (let n = 0; n < ROW.tiers; n++) {
    const y = n * ROW.tier;
    fill(0, y, 0, end, y, 15, 'smooth_stone'); fill(0, y + 1, 0, end, y + 2, 15, 'smooth_stone'); fill(0, y + 3, 0, end, y + 5, 15, 'glass');
    for (const x of [0, end]) for (const z of ROW.wires) fill(x, y + 1, z, x, y + 5, z, DEEP);
    for (const z of [0, 15]) fill(1, y + 2, z, end - 1, y + 2, z, accent);
    for (const z of ROW.wires) { fill(1, y + 4, z, end - 1, y + 4, z, 'smooth_stone'); for (let x = 1; x < end; x++) set(x, y + 5, z, dust('east', 'west')); }
    for (const [a, b] of ROW.crops) for (const [c, p, face] of [[a, a - 1, 'south'], [b, b + 1, 'north']]) for (let x = 1; x < end; x++) {
      if (wet) set(x, y + 2, p, WATER);
      set(x, y + 3, p, light && x % 4 === 2 ? light : 'glass');
      set(x, y + 4, p, `piston[extended=false,facing=${face}]`); set(x, y + 5, p, `observer[facing=${face},powered=false]`);
      set(x, y + 2, c, 'mud'); set(x, y + 3, c, crop); fill(x, y + 4, c, x, y + 5, c, 'air');
      const boost = x % 7 === 0 && x < end - 2;
      if (boost) set(x, y, c, 'redstone_block');
      set(x, y + 1, c, boost ? 'powered_rail[powered=true,shape=east_west,waterlogged=false]' : rail(x === 1 ? (c === a ? 'south_east' : 'north_east') : x === end - 1 ? (c === a ? 'south_west' : 'north_west') : 'east_west'));
    }
    for (const [a] of ROW.crops) {
      for (let x = 1; x <= 5; x++) set(x, y, a, hop('west'));
      if (n) set(0, y, a, hop('down'));
      for (let q = y + 1; q <= y + 5; q++) if (n < ROW.tiers - 1) set(0, q, a, hop('down'));
    }
  }
  for (const [a] of ROW.crops) set(0, 0, a, BARREL);
  const top = ROW.tiers * ROW.tier; fill(0, top, 0, end, top, 15, 'smooth_stone_slab[type=bottom,waterlogged=false]');
}

// ---------- flushed mob tower ----------
// 22 × 22. Local x is depth: 0 wiring ledge, 1 wall, 2-9 floor, 10-11 drop shaft, 12-19 floor, 20 wall, 21 ledge.
// Mobs more than 32 blocks from a player stand still, so water has to move them. Dispensers in the walls put
// water down, it runs 8 blocks to the shaft, and the next pulse takes it back up. Between dispensers the floor
// is one block shorter, where the water runs out sooner, so none of it pours down the shaft and breaks the fall.
// Mobs drop at least 24 blocks onto soul campfires over hoppers.
export const TOWER = { floors: [27, 31, 35, 39, 43], heads: [3, 6, 9, 12, 15, 18], tz: 10 };
export function flushTower(t, { wall, accent, creepers, outward }) {
  const { set, fill } = t, { floors, heads, tz } = TOWER, top = floors[floors.length - 1] + 3;
  fill(0, 0, 0, 21, 0, 21, 'stone_bricks'); for (const k of [0, 21]) { fill(0, 0, k, 21, 0, k, accent); fill(k, 0, 0, k, 0, 21, accent); }
  for (const x of [1, 20]) for (const z of [1, 20]) fill(x, 1, z, x, top, z, DEEP);
  // Shell: windows on the end that faces the Hub.
  const back = outward < 0 ? 1 : 20, front = 21 - back;
  for (let y = floors[0] - 1; y <= top; y++) {
    fill(1, y, 2, 1, y, 19, wall); fill(20, y, 2, 20, y, 19, wall); fill(2, y, back, 19, y, back, wall);
    fill(2, y, front, 19, y, front, floors.includes(y + 1) || floors.includes(y) || y === top ? wall : 'tinted_glass');
  }
  fill(2, floors[0] - 1, 2, 19, floors[0] - 1, 19, wall);
  for (const f of floors) {
    fill(2, f, 2, 19, f, 19, 'stone_bricks'); fill(2, f + 1, 2, 19, f + 2, 19, 'air'); fill(2, f + 3, 2, 19, f + 3, 19, wall);
    if (creepers) for (const [a, b] of [[2, 9], [12, 19]]) fill(a, f + 2, 2, b, f + 2, 19, 'spruce_trapdoor[facing=north,half=top,open=false,powered=false,waterlogged=false]');
    for (let z = 2; z <= 19; z++) if (!heads.includes(z)) { set(9, f, z, 'air'); set(12, f, z, 'air'); }
    for (const [ledge, w, face] of [[0, 1, 'east'], [21, 20, 'west']]) {
      for (const z of heads) set(w, f + 1, z, `dispenser[facing=${face},triggered=false]`);
      for (let z = 2; z <= 19; z++) if (z !== tz) { set(ledge, f + 1, z, accent); set(ledge, f + 2, z, dust('north', 'south')); }
    }
  }
  // Shaft: open through every floor, dark all the way down so no light creeps up to the spawn floors.
  for (let y = 1; y <= top - 1; y++) {
    fill(10, y, 2, 11, y, 19, 'air');
    if (y >= floors[0]) continue;
    // The stretch just under the lowest floor is wider, to clear its shorter strips.
    const wide = y === floors[0] - 1 ? 1 : 0;
    fill(10 - wide, y, 2, 11 + wide, y, 19, 'air');
    fill(9 - wide, y, 1, 9 - wide, y, 20, wide ? wall : 'tinted_glass'); fill(12 + wide, y, 1, 12 + wide, y, 20, wide ? wall : 'tinted_glass');
    fill(10 - wide, y, 1, 11 + wide, y, 1, wide ? wall : 'tinted_glass'); fill(10 - wide, y, 20, 11 + wide, y, 20, wide ? wall : 'tinted_glass');
  }
  for (const x of [9, 12]) for (let z = 2; z <= 19; z++) for (const y of floors.slice(1)) if (!heads.includes(z)) set(x, y - 1, z, 'air');
  for (const y of floors) for (const x of [9, 12]) for (let z = 2; z <= 19; z++) if (!heads.includes(z)) for (const q of [y, y + 3]) if (q < top) set(x, q, z, 'air');
  fill(2, top, 2, 19, top, 19, wall); fill(1, top + 1, 1, 20, top + 1, 20, 'deepslate_tile_slab[type=bottom,waterlogged=false]');
  // Kill floor and collection, out to barrels on the belt side.
  const dir = outward < 0 ? 'north' : 'south', out = outward < 0 ? 0 : 21, edge = outward < 0 ? 1 : 20;
  fill(10, 1, 2, 11, 1, 19, hop(dir)); fill(10, 1, edge, 11, 1, edge, hop(dir)); fill(10, 1, out, 11, 1, out, BARREL);
  fill(10, 2, 2, 11, 2, 19, 'soul_campfire[facing=north,lit=true,signal_fire=false,waterlogged=false]');
  // One clock and torch tower per side. The torches flip the signal every two blocks, so every fourth block
  // matches the clock, which is the spacing of the floors.
  for (const [k, at] of [[1, [3, 0, tz - 2]], [3, [18, 0, tz + 2]]]) {
    clock(placed(t, at, k));
    const x = k === 1 ? 0 : 21, last = floors[floors.length - 1] + 2;
    for (let y = 1; y <= last; y++) set(x, y, tz, y % 2 ? DEEP : `redstone_torch[lit=${y % 4 === 2}]`);
  }
}
// Hopper clock. Items pass back and forth between two hoppers; each time one runs dry, the pistons swing the
// redstone block across and the other starts. Output: the block at (2, 1, 3).
export function clock({ set }) {
  // The first hopper is drawn locked by the block beside it. Pasted open, the two would swap one item forever.
  set(1, 1, 0, 'hopper[enabled=false,facing=east]'); set(2, 1, 0, hop('west'));
  set(0, 1, 0, 'comparator[facing=east,mode=compare,powered=false]'); set(3, 1, 0, 'comparator[facing=west,mode=compare,powered=false]');
  set(-1, 1, 0, DEEP); set(4, 1, 0, DEEP);
  set(-1, 1, 1, dust('east', 'north', 'south', 'west')); set(4, 1, 1, dust('east', 'north', 'south', 'west'));
  set(0, 1, 1, 'sticky_piston[extended=false,facing=east]'); set(3, 1, 1, 'sticky_piston[extended=false,facing=west]'); // plain ones jam after one swing
  set(1, 1, 1, 'redstone_block'); set(2, 1, 2, dust('north', 'south'));
}

// ---------- iron ----------
// 22 × 22 with a 3-wide control strip on the west (local x -3 to -1). Two golem cells, 28 blocks apart so
// neither notices the other's golems. In each: 3 villagers in a glass pod see a zombie, panic, and a golem
// lands on the platform below (everything else in reach is glass, which golems can't spawn on). Water takes it
// to a 4 × 4 hole, where lava held up by open fence gates burns its head while the iron drops clear underneath.
//
// Villagers must sleep once a day and can't while they see the zombie. Two inverted daylight detectors close a
// shutter between them when the sky signal is 4 to 8, about half a minute at dusk and again at dawn. Rain (3)
// doesn't trip it. A torch tower carries the same signal to the upper cell.
export const IRON = { cells: [6, 34], V: 6 };
export function ironFarm(t) {
  const { set, fill } = t, rep = (f) => `repeater[delay=1,facing=${f},locked=false,powered=false]`;
  fill(-3, 0, 0, 21, 0, 21, 'smooth_stone'); for (const k of [0, 21]) fill(-3, 0, k, 21, 0, k, 'iron_block'); fill(-3, 0, 0, -3, 0, 21, 'iron_block'); fill(21, 0, 0, 21, 0, 21, 'iron_block');
  for (const x of [0, 21]) for (const z of [0, 21]) fill(x, 1, z, x, IRON.cells[1] + 2, z, DEEP);
  for (const P of IRON.cells) {
    const V = P + IRON.V, C = V + 4;
    // Platform: water from the east and west edges into a trench one block down, then along it to the hole.
    fill(1, P, 1, 20, P, 20, 'smooth_stone'); fill(9, P - 1, 1, 12, P - 1, 20, 'smooth_stone'); fill(9, P, 1, 12, P, 20, 'air');
    fill(8, P - 1, 0, 8, P - 1, 21, 'stone_bricks'); fill(13, P - 1, 0, 13, P - 1, 21, 'stone_bricks'); fill(9, P - 1, 0, 12, P, 0, 'stone_bricks'); fill(9, P - 1, 21, 12, P, 21, 'stone_bricks');
    for (let y = P; y <= P + 2; y++) { const b = y === P + 2 ? 'glass' : 'stone_bricks'; fill(0, y, 0, 21, y, 0, b); fill(0, y, 21, 21, y, 21, b); fill(0, y, 0, 0, y, 21, b); fill(21, y, 0, 21, y, 21, b); }
    for (let z = 1; z <= 20; z++) for (let i = 0; i < 8; i++) for (const x of [1 + i, 20 - i]) set(x, P + 1, z, `water[level=${i}]`);
    for (let x = 9; x <= 12; x++) for (let i = 0; i < 8; i++) for (const z of [1 + i, 20 - i]) set(x, P, z, `water[level=${i}]`);
    // Kill chamber.
    const h = P - 5;
    for (let y = h; y <= P - 1; y++) { fill(8, y, 8, 13, y, 13, y === h + 3 ? 'stone_bricks' : y >= h + 1 && y < P - 1 ? 'glass' : 'stone_bricks'); fill(9, y, 9, 12, y, 12, 'air'); }
    for (let x = 9; x <= 12; x++) for (let z = 9; z <= 12; z++) {
      const edge = (x === 9 || x === 12) + (z === 9 || z === 12);
      set(x, h, z, hop(z > 9 ? 'north' : 'west'));
      set(x, h + 2, z, 'crimson_fence_gate[facing=north,in_wall=false,open=true,powered=false]'); set(x, h + 3, z, `lava[level=${edge * 2}]`);
    }
    set(8, h, 9, hop('west')); if (h === 1) { fill(7, h, 9, 1, h, 9, hop('west')); set(0, h, 9, BARREL); }
    // Pod: beds along the north, floor of glass, window with a shutter, zombie behind it.
    fill(8, V - 1, 8, 12, V + 3, 14, 'glass'); fill(9, V, 9, 11, V + 2, 11, 'air');
    for (const x of [9, 10, 11]) { set(x, V, 9, 'white_bed[facing=north,occupied=false,part=head]'); set(x, V, 10, 'white_bed[facing=north,occupied=false,part=foot]'); set(x, V + 1, 12, 'air'); set(x, V + 2, 12, 'smooth_stone'); set(x, V + 3, 12, 'sticky_piston[extended=false,facing=down]'); set(x, V + 4, 12, 'glass'); }
    fill(9, V - 1, 13, 11, V + 3, 13, 'smooth_stone'); fill(10, V, 13, 10, V + 1, 13, 'air'); fill(8, V, 14, 12, V + 2, 14, 'smooth_stone'); fill(9, V - 1, 13, 11, V - 1, 13, 'glass');
    fill(8, V + 3, 14, 12, V + 3, 14, 'glass'); fill(8, V, 14, 12, V + 2, 14, 'glass');
    // Signal line in from the control strip, on glass, over to the blocks behind the pistons.
    fill(0, C - 1, 13, 8, C - 1, 13, 'glass'); set(0, C, 13, rep('west')); for (let x = 1; x <= 11; x++) set(x, C, 13, dust('east', 'west'));
  }
  // Control strip, on the lower cell's level.
  const C = IRON.cells[0] + IRON.V + 4, D = 'daylight_detector[inverted=true,power=0]';
  fill(-3, C - 1, 0, -1, C - 1, 13, 'glass'); for (const [x, z] of [[-3, 0], [-1, 0], [-3, 13]]) fill(x, 1, z, x, C - 2, z, DEEP);
  set(-1, C, 0, D); set(-1, C, 1, dust('north', 'south')); set(-1, C, 2, 'comparator[facing=north,mode=subtract,powered=false]');
  for (let z = 3; z <= 6; z++) set(-1, C, z, dust('north', 'south')); set(-1, C, 7, rep('north')); for (let z = 8; z <= 12; z++) set(-1, C, z, dust('north', 'south'));
  set(-3, C, 13, D); for (let z = 4; z <= 12; z++) set(-3, C, z, dust('north', 'south')); set(-3, C, 3, rep('south'));
  set(-3, C, 2, dust('east', 'south')); set(-2, C, 2, dust('east', 'west'));
  pipe(t);
  const top = IRON.cells[1] + IRON.V + 4;
  for (let y = C; y <= top; y++) set(-1, y, 13, (y - C) % 2 ? `redstone_torch[lit=${(y - C) % 4 === 1}]` : DEEP);
}
// The upper cell's iron: out through the west rim, then down the strip to the shared barrel.
function pipe({ set, fill }) {
  const h = IRON.cells[1] - 5;
  for (let x = 7; x >= 0; x--) set(x, h, 9, hop('west')); set(-1, h, 9, hop('west')); set(-2, h, 9, hop('down'));
  for (let y = h - 1; y >= 2; y--) set(-2, y, 9, hop('down')); set(-2, 1, 9, hop('east')); set(-1, 1, 9, hop('east'));
}

// ---------- wheat ----------
// 24 × 24, three storeys of four fields. Each field is 10 × 10 with one farmer whose pockets are full of seeds:
// he keeps replanting but can't pick up wheat, so it stays on the ground for the hopper minecarts looping
// underneath. Water is a waterlogged slab, so the rails below stay dry.
export const WHEAT = { tiers: 3, tier: 6, at: [1, 13] };
export function wheatFarm(t, accent = 'hay_block') {
  const { set, fill } = t;
  for (let n = 0; n < WHEAT.tiers; n++) {
    const y = n * WHEAT.tier; fill(0, y, 0, 23, y + 2, 23, 'smooth_stone'); fill(0, y + 3, 0, 23, y + 5, 23, 'glass');
    for (const k of [0, 23]) { fill(0, y + 2, k, 23, y + 2, k, accent); fill(k, y + 2, 0, k, y + 2, 23, accent); }
    for (const x of [0, 11, 12, 23]) for (const z of [0, 11, 12, 23]) fill(x, y + 1, z, x, y + 5, z, 'stripped_spruce_log[axis=y]');
    for (const X of WHEAT.at) for (const Z of WHEAT.at) {
      fill(X, y + 2, Z, X + 9, y + 2, Z + 9, 'farmland[moisture=7]'); fill(X, y + 3, Z, X + 9, y + 3, Z + 9, 'wheat[age=7]'); fill(X, y + 4, Z, X + 9, y + 5, Z + 9, 'air');
      for (const k of [4, 5]) { set(X + k, y + 2, Z + k, 'smooth_stone_slab[type=bottom,waterlogged=true]'); set(X + k, y + 3, Z + k, 'air'); }
      set(X, y + 2, Z + 9, 'smooth_stone'); set(X, y + 3, Z + 9, 'composter[level=0]'); set(X + 9, y + 2, Z, 'smooth_stone'); set(X + 9, y + 3, Z, 'air');
      for (const a of [2, 7]) for (const b of [2, 7]) set(X + a, y + 5, Z + b, 'lantern[hanging=true,waterlogged=false]');
      for (let k = 0; k < 10; k += 2) for (const [x, east] of [[X + k, 1], [X + k + 1, 0]]) for (let i = 0; i < 10; i++) {
        const s = i === 0 ? (east ? 'south_east' : 'south_west') : i === 9 ? (east ? 'north_east' : 'north_west') : 'north_south', boost = i === 5;
        if (boost) set(x, y, Z + i, 'redstone_block'); else if (east && i < 3) set(x, y, Z + i, hop('north'));
        set(x, y + 1, Z + i, boost ? 'powered_rail[powered=true,shape=north_south,waterlogged=false]' : rail(s));
      }
    }
    for (const z of [0, 12]) { fill(1, y, z, 22, y, z, hop('east')); if (n) set(23, y, z, hop('down')); if (n < WHEAT.tiers - 1) for (let q = y + 1; q <= y + 5; q++) set(23, q, z, hop('down')); }
  }
  for (const z of [0, 12]) set(23, 0, z, BARREL);
  const top = WHEAT.tiers * WHEAT.tier; fill(0, top, 0, 23, top, 23, 'smooth_stone_slab[type=bottom,waterlogged=false]');
}

// ---------- sorting annex ----------
// The Hub's golem bays again (see craftorio-hub.js), three rows of three on each of three floors. Items the Hub
// didn't know arrive over the top floor's first copper chest. Rows snake back and forth and each floor drops into
// the one below, so anything nobody knows ends in one Misc barrel at the bottom.
export const ANNEX = { floors: [10, 5, 0], bays: 3, rows: 3, perBay: 8 };
export function annexFloor(t, last) {
  const { set } = t, row = (r) => {
    for (let n = 0; n < ANNEX.bays; n++) {
      const x = -7 * n, ch = (id, f, ty) => `${id}[facing=${f},type=${ty},waterlogged=false]`;
      for (const w of [x, x - 5, x - 6]) for (const s of [0, 3]) { r.fill(w, 1, s, w, 2, s, DEEP); r.set(w, 3, s, 'waxed_cut_copper_slab[type=bottom,waterlogged=false]'); }
      r.set(x, 1, 1, ch('waxed_copper_chest', 'west', 'right')); r.set(x, 1, 2, ch('waxed_copper_chest', 'west', 'left')); r.fill(x, 2, 1, x, 2, 2, 'glass');
      for (const e of [x - 1, x - 3]) for (const y of [1, 2]) { r.set(e, y, 0, ch('chest', 'south', 'left')); r.set(e - 1, y, 0, ch('chest', 'south', 'right')); r.set(e, y, 3, ch('chest', 'north', 'right')); r.set(e - 1, y, 3, ch('chest', 'north', 'left')); }
      r.set(x - 5, 1, 1, hop('west')); r.set(x - 5, 1, 2, DEEP); r.set(x - 5, 2, 1, ch('chest', 'east', 'left')); r.set(x - 5, 2, 2, ch('chest', 'east', 'right'));
      r.set(x - 6, 1, 1, hop('west')); r.set(x - 6, 1, 2, DEEP); r.fill(x - 6, 2, 1, x - 6, 2, 2, 'glass');
    }
  };
  row(placed(t, [0, 0, 0], 0)); row(placed(t, [-20, 0, 10], 2)); row(placed(t, [0, 0, 14], 0));
  for (let z = 1; z <= 7; z++) set(-20, 1, z, hop('south'));
  for (let z = 9; z <= 14; z++) set(0, 1, z, hop('south'));
  if (last) set(-20, 1, 15, BARREL); else for (let y = 1; y >= -3; y--) set(-20, y, 15, hop('down'));
}
