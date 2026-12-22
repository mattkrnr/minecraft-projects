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
function clock({ set }) {
  set(1, 1, 0, hop('east')); set(2, 1, 0, hop('west'));
  set(0, 1, 0, 'comparator[facing=east,mode=compare,powered=false]'); set(3, 1, 0, 'comparator[facing=west,mode=compare,powered=false]');
  set(-1, 1, 0, DEEP); set(4, 1, 0, DEEP);
  set(-1, 1, 1, dust('east', 'north', 'south', 'west')); set(4, 1, 1, dust('east', 'north', 'south', 'west'));
  set(0, 1, 1, 'piston[extended=false,facing=east]'); set(3, 1, 1, 'piston[extended=false,facing=west]');
  set(1, 1, 1, 'redstone_block'); set(2, 1, 2, dust('north', 'south'));
}
