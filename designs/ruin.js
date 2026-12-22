// Redstone Ruin: the main base. A cracked reactor sphere sits in a collapsing stone ring, with
// brick workshops rebuilt along the side that still stands (north and west).
// Outside, room layout, a working 16-furnace super smelter, and a redstone infection spreading from the
// Nether portal (designs/ruin-infection.js). Other machinery goes in later.
// Coords: x east, z south, y up. Ground at y=0. The ring has collapsed toward the southeast.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';
import { infect, riftPortal, clearWalkway, lampWalkway } from './ruin-infection.js';

const N = 75, H = 30, C = 37, RING = 31;
const AIR = 'air', RB = 'redstone_block', LAMP = 'redstone_lamp[lit=true]';
const ROOF = 'oxidized_cut_copper', TRIM = 'weathered_cut_copper';
const STORAGE = [2, 22, 18, 50], SMELTER = [25, 4, 49, 20], GREENHOUSE = [57, 10, 69, 26], PENS = [61, 31, 71, 51], PORTAL = [45, 54, 64, 68];

// `infected: false` gives the same base with plain walls; the build guide uses it for the early phases.
export function buildRuin({ infected = true } = {}) {
  const m = new Model(N, H, N);
  let ox = 0, oz = 0; // shifts a section's local coordinates into place
  const at = (b, x, y, z) => (typeof b === 'function' ? b(x, y, z) : b);
  const set = (x, y, z, b) => { x += ox; z += oz; if (m.inBounds(x, y, z)) m.set(x, y, z, at(b, x, y, z)); };
  const fill = (x0, y0, z0, x1, y1, z1, b) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, b); };
  const rnd = (x, y, z) => { let h = Math.imul(x + 91, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(z + 53, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000; };
  const pick = (...p) => (x, y, z) => p[Math.floor(rnd(x, y, z) * p.length)];
  const within = ([x0, z0, x1, z1], x, z, pad = 0) => x >= x0 - pad && x <= x1 + pad && z >= z0 - pad && z <= z1 + pad;
  const indoors = (x, z) => [STORAGE, SMELTER, GREENHOUSE, PENS].some(r => within(r, x, z));
  const OLD = pick('stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'mossy_stone_bricks', 'cobblestone', 'mossy_cobblestone');
  const leaf = 'oak_leaves[distance=7,persistent=true]';

  // ---------- ground ----------
  fill(0, 0, 0, N - 1, 0, N - 1, 'grass_block');
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) if (Math.hypot(x - C, z - C) <= RING + 1.3) set(x, 0, z, rnd(x, 1, z) < 0.42 ? 'moss_block' : OLD);
  // Redstone veins run out from the reactor across the courtyard (never under the buildings).
  for (let i = 0; i < 9; i++) {
    let a = i / 9 * Math.PI * 2 + 0.2;
    for (let r = 6; r < RING + 1; r += 0.4) {
      a += (rnd(i, Math.floor(r), 5) - 0.5) * 0.09;
      const x = Math.round(C + r * Math.cos(a)), z = Math.round(C + r * Math.sin(a));
      if (!indoors(x, z)) set(x, 0, z, (x + z) % 5 === 0 ? LAMP : RB);
    }
  }
  fill(C - 1, 0, C + 8, C + 1, 0, N - 1, pick('polished_andesite', 'andesite', 'stone_bricks')); // path in from the south

  // ---------- ring ----------
  for (let a = 0; a < 1080; a++) {
    const t = a / 1080 * Math.PI * 2, lean = Math.cos(t - 0.8);
    const h = Math.round(14 - Math.max(0, lean + 0.35) * 9.5 + rnd(Math.floor(a / 13), 0, 3) * 3 * (lean > -0.4 ? 1 : 0));
    const bay = a % 67.5, off = Math.abs(bay - 33.75), arch = off < 19 ? (off < 13 ? 8 : 6) : 0;
    for (const r of [RING, RING - 1]) {
      const x = Math.round(C + r * Math.cos(t)), z = Math.round(C + r * Math.sin(t));
      if (indoors(x, z) || (Math.abs(x - C) <= 3 && z > C)) continue;
      for (let y = arch + 1; y <= h - (r < RING ? 1 : 0); y++) set(x, y, z, y === 10 ? 'chiseled_stone_bricks' : OLD);
      if (r === RING && h > 10 && a % 18 < 9) set(x, h + 1, z, 'stone_brick_slab[type=bottom]');
      if (rnd(a, 7, r) < 0.07) { set(x, h + 1, z, leaf); if (h - arch > 2) set(x, h, z, leaf); }
    }
  }
  // Fallen stones on the collapsed side.
  for (let i = 0; i < 95; i++) {
    const t = 0.8 + (rnd(i, 1, 1) - 0.5) * 2.6, r = 23 + rnd(i, 2, 2) * 12, x = Math.round(C + r * Math.cos(t)), z = Math.round(C + r * Math.sin(t));
    if ([STORAGE, SMELTER, GREENHOUSE, PENS].some(q => within(q, x, z, 3)) || Math.abs(x - C) <= 2 || within(PORTAL, x, z, 1)) continue;
    set(x, 1, z, rnd(i, 3, 3) < 0.35 ? 'mossy_stone_brick_slab[type=bottom]' : OLD); if (rnd(i, 4, 4) < 0.12) set(x, 2, z, OLD);
  }
  // Gate posts where the path comes in.
  ox = 8; oz = 15;
  for (const [x, h] of [[25, 10], [32, 7]]) { fill(x, 1, 51, x + 1, h, 52, OLD); set(x, h + 1, 51, 'lantern[hanging=false]'); }
  fill(27, 9, 51, 28, 10, 52, OLD); set(29, 10, 51, OLD);
  ox = oz = 0;

  // ---------- reactor: cracked shell you can walk into, hollow glowing core ----------
  const cy = 8, R = 9, SHELL = pick('blackstone', 'polished_blackstone_bricks', 'deepslate_tiles', 'cobbled_deepslate', 'mossy_cobblestone');
  for (let x = C - 10; x <= C + 10; x++) for (let y = 1; y <= cy + 10; y++) for (let z = C - 10; z <= C + 10; z++) {
    const dx = x - C, dy = y - cy, dz = z - C, d = Math.hypot(dx, dy, dz);
    if (d <= 3.4 && d > 2.2) set(x, y, z, (dx + dy + dz) % 3 === 0 && (dx + dz) % 2 === 0 ? LAMP : RB);
    else if (d <= R + 0.3 && d > R - 1) {
      if (dx + dz + dy * 0.8 > 9 + rnd(x, y, z) * 2) continue;
      const v = Math.abs(Math.sin(dx * 0.55 + Math.sin(dy * 0.8) * 1.3) + Math.cos(dz * 0.6 + dy * 0.35));
      set(x, y, z, v < 0.2 ? 'red_concrete' : SHELL);
    }
  }
  for (let x = C - 5; x <= C + 5; x++) for (let z = C - 5; z <= C + 5; z++) if (Math.hypot(x - C, z - C) <= 5.6) set(x, 0, z, 'polished_blackstone_bricks');
  fill(C - 1, 1, C - 1, C + 1, 1, C + 1, 'polished_deepslate'); fill(C, 2, C, C, 4, C, 'polished_deepslate'); // stand
  fill(C - 1, 1, C + 4, C + 1, 4, C + 9, AIR); fill(C - 9, 1, C - 1, C - 4, 4, C + 1, AIR); // ways in: south and west
  for (const [dx, dz] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) set(C + dx, 1, C + dz, 'lantern[hanging=false]');

  // ---------- workshops ----------
  const BRICK = pick('bricks', 'bricks', 'bricks', 'bricks', 'granite');
  const hall = ([x0, z0, x1, z1], y0, h, win, floor) => {
    const top = y0 + h - 1;
    fill(x0, y0, z0, x1, top, z1, BRICK); fill(x0 + 1, y0, z0 + 1, x1 - 1, top, z1 - 1, AIR); fill(x0, y0 - 1, z0, x1, y0 - 1, z1, floor);
    for (let x = x0; x <= x1; x++) for (const z of [z0, z1]) { if ((x - x0) % 4 === 0) fill(x, y0, z, x, top, z, TRIM); else fill(x, y0 + 2, z, x, top - 2, z, win); }
    for (let z = z0; z <= z1; z++) for (const x of [x0, x1]) { if ((z - z0) % 4 === 0) fill(x, y0, z, x, top, z, TRIM); else fill(x, y0 + 2, z, x, top - 2, z, win); }
  };
  // Low gable roof, half a block per row. Slabs on even rows, full blocks on odd rows, brick gable ends.
  const roof = ([x0, z0, x1, z1], y, alongX) => {
    const a0 = (alongX ? z0 : x0) - 1, a1 = (alongX ? z1 : x1) + 1, b0 = alongX ? x0 : z0, b1 = alongX ? x1 : z1;
    for (let a = a0; a <= a1; a++) {
      const i = Math.min(a - a0, a1 - a), ry = y + (i >> 1);
      for (let b = b0; b <= b1; b++) {
        const x = alongX ? b : a, z = alongX ? a : b;
        set(x, ry, z, i % 2 ? ROOF : `${ROOF}_slab[type=bottom]`);
        if (b === b0 || b === b1) fill(x, y, z, x, ry - 1, z, BRICK);
      }
    }
  };
  const chimney = (x, z, h) => { fill(x, 1, z, x + 2, h, z + 2, 'bricks'); fill(x, h - 2, z, x + 2, h - 2, z + 2, TRIM); set(x + 1, h, z + 1, 'hay_block'); set(x + 1, h + 1, z + 1, 'campfire[facing=north,lit=true,signal_fire=true,waterlogged=false]'); };
  const hang = (x, y, z) => set(x, y, z, 'lantern[hanging=true]');

  // Storage hall, ground floor: double chests on both walls (2 high) and two islands, with copper chests in the middle aisle.
  oz = 8;
  hall([2, 14, 18, 42], 1, 9, 'gray_stained_glass_pane', 'polished_andesite');
  const doubleChest = (x, y, z, facing) => { // the pair runs along z
    const [a, b] = facing === 'east' ? ['left', 'right'] : ['right', 'left'];
    set(x, y, z, `chest[facing=${facing},type=${a},waterlogged=false]`); set(x, y, z + 1, `chest[facing=${facing},type=${b},waterlogged=false]`);
  };
  for (const z0 of [15, 30]) for (let k = 0; k < 6; k++) for (const y of [1, 2]) { doubleChest(3, y, z0 + k * 2, 'east'); doubleChest(17, y, z0 + k * 2, 'west'); }
  for (const z0 of [17, 30]) for (let k = 0; k < 5; k++) for (const [x, f] of [[6, 'west'], [7, 'east'], [13, 'west'], [14, 'east']]) doubleChest(x, 1, z0 + k * 2, f);
  for (const z of [20, 24, 33, 37]) set(10, 1, z, 'copper_chest[facing=south,type=single,waterlogged=false]');
  fill(18, 1, 27, 18, 4, 29, AIR); fill(9, 1, 42, 11, 4, 42, AIR); // doors to the reactor and to the south
  // Beams and lights under the open roof.
  roof([2, 26, 18, 42], 10, false);
  for (const z of [30, 34, 38]) { fill(3, 9, z, 17, 9, z, 'dark_oak_planks'); for (const x of [5, 10, 15]) hang(x, 8, z); }

  // Bedroom above the north half of the storage hall. Ladder up from the middle aisle.
  const BED = [2, 14, 18, 26];
  hall(BED, 11, 6, 'glass_pane', 'spruce_planks'); roof(BED, 17, false);
  fill(3, 17, 15, 17, 17, 25, 'dark_oak_planks');
  for (const z of [17, 22]) for (const x of [5, 10, 15]) hang(x, 9, z);
  fill(10, 1, 15, 10, 10, 15, 'ladder[facing=south,waterlogged=false]'); set(10, 11, 15, 'spruce_trapdoor[facing=south,half=bottom,open=true]');
  set(5, 11, 23, 'red_bed[facing=west,occupied=false,part=foot]'); set(4, 11, 23, 'red_bed[facing=west,occupied=false,part=head]');
  fill(6, 11, 18, 14, 11, 22, 'red_carpet');
  fill(3, 11, 15, 3, 13, 18, 'bookshelf'); fill(4, 11, 15, 6, 13, 15, 'bookshelf'); set(5, 11, 17, 'enchanting_table');
  set(3, 11, 22, 'barrel'); set(3, 11, 24, 'barrel'); set(3, 12, 22, 'lantern[hanging=false]'); set(3, 12, 24, 'lantern[hanging=false]');
  fill(17, 11, 16, 17, 11, 19, 'spruce_planks'); set(16, 11, 17, 'spruce_stairs[facing=west,half=bottom,shape=straight]'); // desk
  for (const [z, b] of [[21, 'crafting_table'], [22, 'smithing_table'], [23, 'anvil[facing=north]'], [24, 'ender_chest[facing=west,waterlogged=false]']]) set(17, 11, z, b);
  for (const x of [6, 10, 14]) hang(x, 16, 20);

  oz = 0;

  // Smelter hall. Door on the east side, so a second bank of furnaces can go along the south wall later.
  hall(SMELTER, 1, 8, 'orange_stained_glass_pane', 'polished_deepslate'); roof(SMELTER, 9, true);
  for (let x = 30; x <= 47; x++) for (let z = 16; z <= 19; z++) if (x === 30 || x === 47 || z === 16 || z === 19) set(x, 0, z, 'orange_terracotta');
  fill(49, 1, 11, 49, 4, 13, AIR); fill(50, 0, 11, 52, 0, 13, 'polished_andesite');
  for (const x of [31, 37, 43]) { fill(x, 8, 5, x, 8, 19, 'dark_oak_planks'); hang(x, 7, 10); hang(x, 7, 15); }
  chimney(30, 1, 17); chimney(36, 1, 21); chimney(42, 1, 18);
  smelter(set, fill, 26, 7);

  // Greenhouse: four beds for melons and pumpkins either side of a path, with water channels between them.
  {
    ox = 15; oz = 4;
    const [x0, z0, x1, z1] = [42, 6, 54, 22];
    hall([x0, z0, x1, z1], 1, 5, 'glass', 'polished_andesite');
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const i = Math.min(x - x0, x1 - x); set(x, 6 + (i >> 1), z, (z - z0) % 4 ? 'glass' : TRIM); if (z === z0 || z === z1) fill(x, 6, z, x, 5 + (i >> 1), z, 'glass'); }
    for (const [a, b] of [[43, 46], [50, 53]]) for (const [c, d] of [[7, 11], [13, 17]]) for (let z = c; z <= d; z++) {
      for (const x of [a, b]) set(x, 0, z, 'moss_block');
      set(a + 1, 0, z, z === (c + d) / 2 ? 'water' : 'farmland[moisture=7]'); set(a + 2, 0, z, 'farmland[moisture=7]');
      if (z % 2) { set(a, 1, z, a < 48 ? 'melon' : 'pumpkin'); if (z % 4 === 1) set(b, 1, z, a < 48 ? 'melon' : 'pumpkin'); }
    }
    fill(x0, 1, 19, x0, 4, 21, AIR); for (const z of [10, 14, 18]) hang(48, 8, z);
    ox = oz = 0;
  }

  // Animal pens: cows, sheep, pigs, chickens. A shared fence, a gate each, and a covered strip at the back.
  {
    const [x0, z0, x1, z1] = PENS;
    fill(x0, 0, z0, x1, 0, z1, 'grass_block'); fill(x0, 1, z0, x1, 4, z1, AIR);
    for (let z = z0; z <= z1; z += 5) fill(x0, 1, z, x1, 1, z, 'spruce_fence');
    for (const x of [x0, x1]) fill(x, 1, z0, x, 1, z1, 'spruce_fence');
    for (let k = 0; k < 4; k++) {
      const z = z0 + k * 5;
      set(x0, 1, z + 2, 'spruce_fence_gate[facing=west,in_wall=false,open=false,powered=false]');
      set(x1 - 1, 0, z + 2, 'water'); set(x1 - 1, 1, z + 4, 'hay_block');
    }
    for (let z = z0; z <= z1; z += 5) { fill(x1, 2, z, x1, 3, z, 'spruce_fence'); fill(x1 - 3, 2, z, x1 - 3, 3, z, 'spruce_fence'); set(x0, 2, z, 'lantern[hanging=false]'); }
    fill(x1 - 3, 4, z0, x1, 4, z1, 'oxidized_cut_copper_slab[type=bottom]');
  }

  // Nether portal: the landmark in the collapsed side, and where the infection started.
  riftPortal(m, rnd, OLD);

  // Two trees growing through the ruin.
  for (const [x, z, h] of [[24, 59, 9], [65, 60, 8]]) {
    fill(x, 1, z, x, h, z, 'oak_log[axis=y]');
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let y = -2; y <= 3; y++) if (Math.hypot(i, j, y * 1.4) <= 3.9 && rnd(x + i, y + 9, z + j) < 0.9 && !m.get(x + i, h + y, z + j)) set(x + i, h + y, z + j, leaf);
  }

  if (infected) infect(m, rnd, [STORAGE, SMELTER, GREENHOUSE, PENS]);
  clearWalkway(m);

  // A lamp only stays lit next to a redstone block; swap any that isn't.
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const dark = [];
  m.forEach((x, y, z) => { if (m.stateAt(x, y, z).includes('redstone_lamp') && !dirs.some(([a, b, c]) => m.inBounds(x + a, y + b, z + c) && m.stateAt(x + a, y + b, z + c) === 'minecraft:redstone_block')) dark.push([x, y, z]); });
  for (const [x, y, z] of dark) set(x, y, z, RB);
  lampWalkway(m);
  connect(m);
  return m;
}

// Super smelter: 16 furnaces in a row, front facing south. X is the west end, A is the furnace row.
//   y=1  output hoppers, pushing east into a double chest
//   y=2  furnaces, with fuel hoppers behind them
//   y=3  input hoppers on top of the furnaces; behind them, the fuel cart's track
//   y=4  the input cart's track
// The input cart parks under the loading hoppers on an unpowered powered rail. Arriving, it trips a detector
// rail; the pulse runs through 7 repeaters (2.8 seconds), then powers the parking rail and sends it off.
// Each pass drops one item in every input hopper, so the furnaces share the load. The fuel cart waits for the same pulse.
// Power sources sit diagonal to every working hopper, because a powered hopper locks.
export function smelter(set, fill, X, A) {
  const BASE = 'polished_deepslate', EW = 'shape=east_west', HOP = (f) => `hopper[enabled=true,facing=${f}]`;
  const POWERED = `powered_rail[powered=true,${EW},waterlogged=false]`, RAIL = `rail[${EW},waterlogged=false]`;
  const first = X + 5, last = X + 20, boost = [X + 8, X + 13, X + 17];
  for (let x = first; x <= last; x++) {
    set(x, 1, A, HOP('east')); set(x, 2, A, 'furnace[facing=south,lit=false]'); set(x, 3, A, HOP('down')); set(x, 4, A, boost.includes(x) ? POWERED : RAIL);
    set(x, 2, A - 1, HOP('south')); set(x, 3, A - 1, boost.includes(x) ? POWERED : RAIL);
  }
  // Output chest.
  set(X + 21, 1, A, 'chest[facing=south,type=right,waterlogged=false]'); set(X + 22, 1, A, 'chest[facing=south,type=left,waterlogged=false]');
  // Loading platform, solid below the circuit.
  fill(X, 1, A, X + 4, 2, A + 4, BASE); fill(X, 3, A, X + 4, 3, A, BASE); fill(X, 3, A + 1, X, 4, A + 4, BASE);
  // Input track: stop block, parking rail, plain rail, detector, boosters, far stop.
  set(X, 4, A, BASE); set(X + 1, 4, A, `powered_rail[powered=false,${EW},waterlogged=false]`); set(X + 2, 4, A, RAIL);
  set(X + 3, 4, A, `detector_rail[powered=false,${EW},waterlogged=false]`); set(X + 4, 4, A, POWERED);
  set(X + 21, 3, A, BASE); set(X + 21, 4, A, POWERED); fill(X + 22, 3, A, X + 22, 4, A, BASE);
  for (const x of [X + 4, ...boost, X + 21]) set(x, 4, A + 1, 'redstone_block');
  // Delay line under the glass floor: out from the detector, across, and back to the parking rail.
  const rep = (x, z, f) => set(x, 3, z, `repeater[delay=4,facing=${f},locked=false,powered=false]`);
  const dust = (x, z, on) => set(x, 3, z, `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${on.includes(d) ? 'side' : 'none'}`).join(',')},power=0]`);
  for (const k of [1, 2, 3]) { rep(X + 3, A + k, 'north'); rep(X + 1, A + k, 'south'); }
  dust(X + 3, A + 4, ['north', 'west']); rep(X + 2, A + 4, 'east'); dust(X + 1, A + 4, ['east', 'north']);
  fill(X + 1, 4, A + 1, X + 4, 4, A + 4, 'glass'); fill(X + 4, 3, A + 1, X + 4, 3, A + 4, 'glass');
  set(X + 4, 4, A + 1, 'redstone_block');
  // Input chest with two hoppers into the parked cart: one from above, one from the side.
  set(X + 1, 5, A, HOP('down')); set(X + 1, 5, A + 1, HOP('down')); set(X + 1, 4, A + 1, HOP('north'));
  set(X + 1, 6, A, 'chest[facing=east,type=left,waterlogged=false]'); set(X + 1, 6, A + 1, 'chest[facing=east,type=right,waterlogged=false]');
  // Fuel track behind the furnaces. Its parking rail touches the same powered block, so both carts leave together.
  fill(X, 1, A - 2, X + 4, 2, A - 1, BASE); set(X, 3, A - 1, BASE);
  set(X + 1, 3, A - 1, `powered_rail[powered=false,${EW},waterlogged=false]`); set(X + 2, 3, A - 1, RAIL); set(X + 3, 3, A - 1, RAIL); set(X + 4, 3, A - 1, POWERED);
  set(X + 1, 4, A - 1, HOP('down')); set(X + 1, 4, A - 2, HOP('down')); set(X + 1, 3, A - 2, HOP('south'));
  set(X + 1, 5, A - 2, 'chest[facing=east,type=left,waterlogged=false]'); set(X + 1, 5, A - 1, 'chest[facing=east,type=right,waterlogged=false]');
  fill(X + 21, 1, A - 1, X + 21, 2, A - 1, BASE); set(X + 21, 3, A - 1, POWERED); fill(X + 22, 1, A - 1, X + 22, 3, A - 1, BASE);
  for (const x of [X + 4, ...boost, X + 21]) { fill(x, 1, A - 2, x, 2, A - 2, BASE); set(x, 3, A - 2, 'redstone_block'); }
  // Start button: sends the same pulse by hand, to launch the carts the first time.
  set(X + 1, 3, A + 5, BASE); set(X + 1, 3, A + 6, 'stone_button[face=wall,facing=south,powered=false]');
  // Steps up to the platform.
  for (let k = 0; k < 4; k++) { const x = X + 5 + k, y = 4 - k; for (const z of [A + 3, A + 4]) { if (y > 1) fill(x, 1, z, x, y - 1, z, BASE); set(x, y, z, 'polished_deepslate_stairs[facing=west,half=bottom,shape=straight]'); } }
}

// Fences and panes store which sides they join to, so pasted builds look right without updates.
function connect(m) {
  const kind = (b) => b.endsWith('_fence') ? 'fence' : b.endsWith('_pane') ? 'pane' : null;
  const joins = m.palette.map((s, i) => {
    if (!i) return null; const b = baseId(s), inf = blockInfo(s);
    return { kind: kind(b), gate: b.endsWith('_fence_gate'), solid: (!inf.shape || inf.shape === 'full') && !b.endsWith('_leaves') && !['melon', 'pumpkin', 'water', 'nether_portal'].includes(b) };
  });
  const todo = [];
  m.forEach((x, y, z, p) => {
    const k = joins[p]?.kind; if (!k) return;
    const side = (dx, dz) => { const j = joins[m.get(x + dx, y, z + dz)]; return !!j && (j.kind === k || j.solid || (k === 'fence' && j.gate)); };
    todo.push([x, y, z, `${m.palette[p].replace(/\[.*$/, '')}[east=${side(1, 0)},north=${side(0, -1)},south=${side(0, 1)},waterlogged=false,west=${side(-1, 0)}]`]);
  });
  for (const t of todo) m.set(...t);
}
