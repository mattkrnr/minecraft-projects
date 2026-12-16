// Redstone Ruin: the main base. A cracked reactor sphere sits in a collapsing stone ring, with
// brick workshops rebuilt along the side that still stands (north and west).
// This is the outside plus the room layout. Machinery goes in later.
// Coords: x east, z south, y up. Ground at y=0. The ring has collapsed toward the southeast.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';

const N = 59, H = 30, C = 29;
const AIR = 'air', RB = 'redstone_block', LAMP = 'redstone_lamp[lit=true]';
const ROOF = 'oxidized_cut_copper', TRIM = 'weathered_cut_copper';
const STORAGE = [2, 14, 18, 42], SMELTER = [20, 4, 40, 16], GREENHOUSE = [42, 6, 54, 22], PENS = [45, 25, 55, 45];

export function buildRuin() {
  const m = new Model(N, H, N);
  const at = (b, x, y, z) => (typeof b === 'function' ? b(x, y, z) : b);
  const set = (x, y, z, b) => { if (m.inBounds(x, y, z)) m.set(x, y, z, at(b, x, y, z)); };
  const fill = (x0, y0, z0, x1, y1, z1, b) => { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) set(x, y, z, b); };
  const rnd = (x, y, z) => { let h = Math.imul(x + 91, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(z + 53, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000; };
  const pick = (...p) => (x, y, z) => p[Math.floor(rnd(x, y, z) * p.length)];
  const within = ([x0, z0, x1, z1], x, z, pad = 0) => x >= x0 - pad && x <= x1 + pad && z >= z0 - pad && z <= z1 + pad;
  const indoors = (x, z) => [STORAGE, SMELTER, GREENHOUSE, PENS].some(r => within(r, x, z));
  const OLD = pick('stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'mossy_stone_bricks', 'cobblestone', 'mossy_cobblestone');
  const leaf = 'oak_leaves[distance=7,persistent=true]';

  // ---------- ground ----------
  fill(0, 0, 0, N - 1, 0, N - 1, 'grass_block');
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) if (Math.hypot(x - C, z - C) <= 25.3) set(x, 0, z, rnd(x, 1, z) < 0.42 ? 'moss_block' : OLD);
  // Redstone veins run out from the reactor across the courtyard (never under the buildings).
  for (let i = 0; i < 9; i++) {
    let a = i / 9 * Math.PI * 2 + 0.2;
    for (let r = 6; r < 25; r += 0.4) {
      a += (rnd(i, Math.floor(r), 5) - 0.5) * 0.09;
      const x = Math.round(C + r * Math.cos(a)), z = Math.round(C + r * Math.sin(a));
      if (!indoors(x, z)) set(x, 0, z, (x + z) % 5 === 0 ? LAMP : RB);
    }
  }
  fill(28, 0, 37, 30, 0, N - 1, pick('polished_andesite', 'andesite', 'stone_bricks')); // path in from the south

  // ---------- ring ----------
  for (let a = 0; a < 1080; a++) {
    const t = a / 1080 * Math.PI * 2, lean = Math.cos(t - 0.8);
    const h = Math.round(14 - Math.max(0, lean + 0.35) * 9.5 + rnd(Math.floor(a / 13), 0, 3) * 3 * (lean > -0.4 ? 1 : 0));
    const bay = a % 67.5, off = Math.abs(bay - 33.75), arch = off < 19 ? (off < 13 ? 8 : 6) : 0;
    for (const r of [24, 23]) {
      const x = Math.round(C + r * Math.cos(t)), z = Math.round(C + r * Math.sin(t));
      if (indoors(x, z) || (Math.abs(x - C) <= 3 && z > C)) continue;
      for (let y = arch + 1; y <= h - (r === 23 ? 1 : 0); y++) set(x, y, z, y === 10 ? 'chiseled_stone_bricks' : OLD);
      if (r === 24 && h > 10 && a % 18 < 9) set(x, h + 1, z, 'stone_brick_slab[type=bottom]');
      if (rnd(a, 7, r) < 0.07) { set(x, h + 1, z, leaf); if (h - arch > 2) set(x, h, z, leaf); }
    }
  }
  // Fallen stones on the collapsed side.
  for (let i = 0; i < 70; i++) {
    const t = 0.8 + (rnd(i, 1, 1) - 0.5) * 2.6, r = 17 + rnd(i, 2, 2) * 11, x = Math.round(C + r * Math.cos(t)), z = Math.round(C + r * Math.sin(t));
    if (indoors(x, z) || Math.abs(x - C) <= 2 || within([37, 41, 46, 50], x, z)) continue;
    set(x, 1, z, rnd(i, 3, 3) < 0.35 ? 'mossy_stone_brick_slab[type=bottom]' : OLD); if (rnd(i, 4, 4) < 0.12) set(x, 2, z, OLD);
  }
  // Gate posts where the path comes in.
  for (const [x, h] of [[25, 10], [32, 7]]) { fill(x, 1, 51, x + 1, h, 52, OLD); set(x, h + 1, 51, 'lantern[hanging=false]'); }
  fill(27, 9, 51, 28, 10, 52, OLD); set(29, 10, 51, OLD);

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
  hall(STORAGE, 1, 9, 'gray_stained_glass_pane', 'polished_andesite');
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

  // Smelter hall: empty floor with the machine area marked in orange.
  hall(SMELTER, 1, 8, 'orange_stained_glass_pane', 'polished_deepslate'); roof(SMELTER, 9, true);
  for (let x = 23; x <= 37; x++) for (let z = 6; z <= 11; z++) if (x === 23 || x === 37 || z === 6 || z === 11) set(x, 0, z, 'orange_terracotta');
  fill(29, 1, 16, 31, 4, 16, AIR);
  for (const x of [24, 30, 36]) { fill(x, 8, 5, x, 8, 15, 'dark_oak_planks'); hang(x, 7, 8); hang(x, 7, 13); }
  chimney(23, 1, 17); chimney(29, 1, 21); chimney(35, 1, 18);

  // Greenhouse: four beds for melons and pumpkins either side of a path, with water channels between them.
  {
    const [x0, z0, x1, z1] = GREENHOUSE;
    hall(GREENHOUSE, 1, 5, 'glass', 'polished_andesite');
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const i = Math.min(x - x0, x1 - x); set(x, 6 + (i >> 1), z, (z - z0) % 4 ? 'glass' : TRIM); if (z === z0 || z === z1) fill(x, 6, z, x, 5 + (i >> 1), z, 'glass'); }
    for (const [a, b] of [[43, 46], [50, 53]]) for (const [c, d] of [[7, 11], [13, 17]]) for (let z = c; z <= d; z++) {
      for (const x of [a, b]) set(x, 0, z, 'moss_block');
      set(a + 1, 0, z, z === (c + d) / 2 ? 'water' : 'farmland[moisture=7]'); set(a + 2, 0, z, 'farmland[moisture=7]');
      if (z % 2) { set(a, 1, z, a < 48 ? 'melon' : 'pumpkin'); if (z % 4 === 1) set(b, 1, z, a < 48 ? 'melon' : 'pumpkin'); }
    }
    fill(x0, 1, 19, x0, 4, 21, AIR); for (const z of [10, 14, 18]) hang(48, 8, z);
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

  // Nether portal in the rubble.
  fill(38, 0, 42, 45, 0, 49, pick('blackstone', 'netherrack', 'mossy_cobblestone', 'polished_blackstone_bricks'));
  fill(40, 1, 46, 43, 5, 46, 'obsidian'); fill(41, 2, 46, 42, 4, 46, 'nether_portal[axis=x]');
  for (const [x, y, z] of [[39, 1, 46], [39, 2, 46], [44, 1, 47], [45, 1, 45], [40, 1, 48]]) set(x, y, z, 'crying_obsidian');
  for (const x of [39, 44]) set(x, 1, 43, 'lantern[hanging=false]');

  // Two trees growing through the ruin.
  for (const [x, z, h] of [[20, 48, 9], [50, 51, 8]]) {
    fill(x, 1, z, x, h, z, 'oak_log[axis=y]');
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let y = -2; y <= 3; y++) if (Math.hypot(i, j, y * 1.4) <= 3.9 && rnd(x + i, y + 9, z + j) < 0.9 && !m.get(x + i, h + y, z + j)) set(x + i, h + y, z + j, leaf);
  }

  // A lamp only stays lit next to a redstone block; swap any that isn't.
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const dark = [];
  m.forEach((x, y, z) => { if (m.stateAt(x, y, z).includes('redstone_lamp') && !dirs.some(([a, b, c]) => m.inBounds(x + a, y + b, z + c) && m.stateAt(x + a, y + b, z + c) === 'minecraft:redstone_block')) dark.push([x, y, z]); });
  for (const [x, y, z] of dark) set(x, y, z, RB);
  connect(m);
  return m;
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
