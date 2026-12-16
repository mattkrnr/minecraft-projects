// Suburban Home: a single-story blue-gray ranch at about 1.5 blocks per meter, with the
// front yard, driveway, deck, patio and two sheds. Exterior only; the inside is empty.
// World coords: x east, z south (the front faces south), y up. Back wall at z=0, lawn at y=0.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';

const X0 = -13, X1 = 44, Z0 = -27, Z1 = 42, H = 24;
const SIDING = 'clay', CREAM = 'smooth_sandstone', TRIM = 'smooth_quartz', ROOF = 'cobbled_deepslate', ROOF_SLAB = 'cobbled_deepslate_slab[type=bottom]', GLASS = 'gray_stained_glass_pane';
const MULCH = 'coarse_dirt';

export function buildSuburban() {
  const m = new Model(X1 - X0 + 1, H, Z1 - Z0 + 1);
  const set = (x, y, z, b) => { if (m.inBounds(x - X0, y, z - Z0)) m.set(x - X0, y, z - Z0, b); };
  const has = (x, y, z) => m.get(x - X0, y, z - Z0) !== 0;
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 - X0, y1, z1 - Z0, x2 - X0, y2, z2 - Z0, b);
  const rnd = (x, y, z) => { let h = Math.imul(x + 91, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(z + 53, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000; };

  // ---------- ground ----------
  fill(X0, 0, Z0, X1, 0, Z1, 'grass_block');
  fill(0, 0, 0, 35, 0, 12, 'dirt'); fill(0, 0, 13, 19, 0, 13, 'dirt');
  const asphalt = (x, z) => set(x, 0, z, rnd(x, 0, z) < 0.12 ? 'cyan_terracotta' : 'gray_concrete');
  for (let z = 14; z <= Z1; z++) {
    const t = Math.max(0, Math.min(1, (z - 19) / 20)), s = t * t * (3 - 2 * t);
    const lo = Math.round(-4 + 11 * s), hi = Math.round(10 + 5 * s);
    for (let x = lo; x <= hi; x++) asphalt(x, z);
  }
  // Planting beds: by the porch, and along the right wing.
  fill(11, 0, 14, 18, 0, 17, MULCH);
  for (let x = 20; x <= 37; x++) for (let z = 13; z <= 17 + Math.round(Math.sin((x - 20) / 5)); z++) set(x, 0, z, MULCH);
  // Curved paver walk from the driveway to the porch step.
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, x = (1 - t) ** 2 * 10 + 2 * t * (1 - t) * 17 + t * t * 17, z = (1 - t) ** 2 * 20 + 2 * t * (1 - t) * 20 + t * t * 14;
    for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const xx = Math.floor(x + dx), zz = Math.floor(z + dz); if (xx >= 11 && zz >= 14) set(xx, 0, zz, 'cut_sandstone'); }
  }

  // ---------- house shell ----------
  fill(1, 1, 1, 34, 1, 11, 'spruce_planks'); fill(1, 1, 1, 9, 1, 12, 'smooth_stone'); // floors (garage is stone)
  fill(0, 1, 0, 35, 5, 0, SIDING); // back
  fill(0, 1, 0, 0, 5, 13, SIDING); fill(35, 1, 0, 35, 5, 12, SIDING); // ends
  fill(0, 1, 13, 10, 5, 13, SIDING); // garage front
  fill(10, 1, 1, 10, 5, 13, SIDING); // garage / porch side
  fill(20, 1, 12, 35, 5, 12, SIDING); fill(20, 1, 10, 20, 5, 12, SIDING); // right wing
  fill(11, 1, 10, 19, 5, 10, CREAM); // porch wall
  fill(1, 6, 1, 34, 6, 11, 'birch_planks'); fill(1, 6, 12, 20, 6, 12, 'birch_planks'); // ceiling

  // Garage doors with clipped top corners.
  for (const x of [1, 6]) {
    fill(x, 1, 13, x + 3, 3, 13, 'cut_sandstone'); fill(x, 4, 13, x + 3, 4, 13, TRIM);
    set(x, 3, 13, 'quartz_stairs[facing=west,half=top,shape=straight]'); set(x + 3, 3, 13, 'quartz_stairs[facing=east,half=top,shape=straight]');
    set(x, 3, 12, 'cut_sandstone'); set(x + 3, 3, 12, 'cut_sandstone'); // backs the notch under each stair
  }
  set(5, 5, 13, 'sea_lantern');

  // Porch: brick floor, step, post, arched beam, picture window, door, two rocking chairs.
  fill(11, 1, 11, 19, 1, 13, 'bricks');
  fill(16, 1, 14, 18, 1, 14, 'smooth_stone_slab[type=bottom]');
  fill(19, 2, 13, 19, 4, 13, 'pale_oak_fence');
  fill(11, 5, 13, 19, 5, 13, 'smooth_sandstone_slab[type=top]');
  set(11, 5, 13, 'smooth_sandstone_stairs[facing=west,half=top,shape=straight]'); set(19, 5, 13, CREAM); set(18, 5, 13, 'smooth_sandstone_stairs[facing=east,half=top,shape=straight]');
  fill(12, 3, 10, 15, 4, 10, GLASS);
  for (let x = 12; x <= 15; x++) set(x, 2, 11, 'dark_oak_trapdoor[facing=south,half=top,open=false]');
  fill(16, 2, 10, 18, 4, 10, TRIM);
  set(17, 2, 10, 'spruce_door[facing=north,half=lower,hinge=left,open=false]'); set(17, 3, 10, 'spruce_door[facing=north,half=upper,hinge=left,open=false]');
  set(16, 5, 11, 'lantern[hanging=true]');
  for (const x of [12, 15]) set(x, 2, 12, 'spruce_stairs[facing=north,half=bottom,shape=straight]');

  // Windows. Front ones have dark shutters.
  const front = (a, b) => {
    fill(a, 3, 12, b, 4, 12, GLASS);
    for (const x of [a - 1, b + 1]) for (const y of [3, 4]) set(x, y, 13, 'dark_oak_trapdoor[facing=south,half=bottom,open=true]');
  };
  front(23, 26); front(31, 32);
  for (const [a, b] of [[3, 4], [22, 24], [29, 31]]) fill(a, 3, 0, b, 4, 0, GLASS);
  fill(11, 2, 0, 14, 4, 0, GLASS); // glass doors to the deck
  fill(35, 3, 5, 35, 4, 7, GLASS); fill(0, 3, 6, 0, 4, 7, GLASS);

  // ---------- roof ----------
  // Low pitch: half a block per row. Even rows are slabs, odd rows full blocks, so there are no gaps.
  const roof = (xa, xb, eaveBack, eaveFront) => {
    for (let z = eaveBack; z <= eaveFront; z++) {
      const i = Math.min(z - eaveBack, eaveFront - z), y = 6 + (i >> 1);
      fill(xa, y, z, xb, y, z, i % 2 ? ROOF : ROOF_SLAB);
    }
    for (const z of [eaveBack, eaveFront]) fill(xa, 5, z, xb, 5, z, 'smooth_quartz_slab[type=top]');
  };
  const gable = (x, eaveBack, eaveFront) => {
    for (let z = eaveBack + 1; z < eaveFront; z++) { const i = Math.min(z - eaveBack, eaveFront - z); for (let y = 6; y < 6 + (i >> 1); y++) set(x, y, z, SIDING); }
  };
  gable(0, -1, 14); gable(35, -1, 13);
  roof(20, 36, -1, 13); roof(-1, 20, -1, 14);
  // Brick chimney at the garage end, small flue past the porch.
  fill(1, 7, 5, 2, 11, 5, 'bricks'); fill(1, 12, 5, 2, 12, 5, 'polished_blackstone_slab[type=bottom]');
  set(15, 10, 6, 'brick_wall[up=true]'); set(15, 11, 6, 'polished_blackstone_slab[type=bottom]');
  // Downspouts.
  fill(-1, 1, 14, -1, 4, 14, 'pale_oak_fence'); fill(36, 1, 13, 36, 4, 13, 'pale_oak_fence');

  // ---------- front planting ----------
  const leaf = (kind) => `${kind}_leaves[distance=7,persistent=true]`;
  const bush = (cx, cz, r, h, kind) => {
    for (let y = 1; y <= h; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) {
      const d = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r + 0.3) + ((y - 1) / h) ** 2;
      if (d <= 1.02 && !has(x, y, z)) set(x, y, z, leaf(kind));
    }
  };
  // Weeping Japanese maple.
  set(13, 1, 15, 'dark_oak_fence');
  for (const [x, z] of [[12, 15], [13, 15], [14, 15], [13, 14], [13, 16]]) set(x, 2, z, 'nether_wart_block');
  for (const [x, z] of [[11, 15], [15, 15], [12, 16], [14, 16]]) set(x, 1, z, 'nether_wart_block');
  for (const [x, z] of [[11, 14], [11, 16], [12, 14], [14, 17]]) if (!has(x, 1, z)) set(x, 1, z, 'azalea');
  bush(18.5, 20, 1.3, 2, 'dark_oak'); bush(22, 14.5, 1, 1, 'oak'); bush(25, 14.5, 1, 1, 'oak');
  bush(28.5, 15.5, 2, 3, 'azalea'); bush(33, 14.5, 1.2, 2, 'oak');
  for (const [x, z] of [[21, 17], [23, 17], [26, 18], [30, 17], [31, 16], [35, 15], [36, 15], [34, 17]]) if (!has(x, 1, z)) { set(x, 0, z, MULCH); set(x, 1, z, rnd(x, 5, z) < 0.6 ? 'azalea' : 'fern'); }

  // Dogwood on the front lawn: short trunk and flat, layered branches.
  const disc = (cx, y, cz, r, b, holes = 0.1) => { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) { const d = Math.hypot(x - cx, z - cz); if (d <= r + 0.2 && !(d > r - 1 && rnd(x, y, z) < holes * 3) && !has(x, y, z)) set(x, y, z, b); } };
  fill(23, 1, 23, 23, 5, 23, 'oak_log[axis=y]');
  disc(23, 3, 23, 2.2, leaf('oak'), 0.2); disc(23, 4, 23, 3.2, leaf('oak')); disc(23, 5, 23, 2.6, leaf('oak')); disc(23, 6, 23, 2, leaf('oak')); disc(23, 7, 23, 1, leaf('oak'), 0);

  // ---------- sheds ----------
  const shed = (x, z, w, d, { door, windows, roofBlock }) => { // south-facing, ridge along x
    const x2 = x + w - 1, z2 = z + d - 1;
    fill(x, 0, z, x2, 0, z2, 'spruce_planks');
    fill(x, 1, z, x2, 3, z2, SIDING); fill(x + 1, 1, z + 1, x2 - 1, 3, z2 - 1, 'air');
    for (const cx of [x, x2]) for (const cz of [z, z2]) fill(cx, 1, cz, cx, 3, cz, CREAM);
    for (const [i, hinge] of [[0, 'left'], [1, 'right']]) for (const [y, half] of [[1, 'lower'], [2, 'upper']]) set(x + door + i, y, z2, `birch_door[facing=north,half=${half},hinge=${hinge},open=false]`);
    for (const wx of windows) set(x + wx, 2, z2, GLASS);
    for (let k = z - 1; k <= z2 + 1; k++) {
      const i = Math.min(k - z + 1, z2 + 1 - k), y = 3 + i, mid = (z2 + 1 - k) === (k - z + 1);
      for (let xx = x - 1; xx <= x2 + 1; xx++) {
        const r = roofBlock(xx, k);
        set(xx, y, k, mid ? `${r}_slab[type=bottom]` : `${r}_stairs[facing=${k < (z + z2) / 2 ? 'south' : 'north'},half=bottom,shape=straight]`);
      }
      for (const gx of [x, x2]) for (let yy = 4; yy < y; yy++) set(gx, yy, k, SIDING);
    }
  };
  shed(-12, 13, 7, 5, { door: 1, windows: [5], roofBlock: (x, z) => rnd(x, 9, z) < 0.35 ? 'mossy_cobblestone' : 'spruce' });
  shed(1, -22, 9, 5, { door: 3, windows: [1, 7], roofBlock: () => 'cobbled_deepslate' });
  bush(2, -16, 0.8, 1, 'dark_oak'); bush(8, -16, 0.8, 1, 'dark_oak');
  // Trash and recycling bins by the first shed.
  for (const [x, lid] of [[-4, 'light_blue'], [-3, 'black']]) { set(x, 1, 14, 'blue_concrete'); set(x, 2, 14, `${lid}_carpet`); }

  // ---------- backyard ----------
  // Deck: level with the house floor, railing on the open sides, steps down to the patio.
  fill(7, 1, -8, 16, 1, -1, 'spruce_planks');
  fill(7, 2, -8, 16, 2, -8, 'spruce_fence'); fill(7, 2, -8, 7, 2, -1, 'spruce_fence'); fill(16, 2, -8, 16, 2, -6, 'spruce_fence'); set(16, 2, -1, 'spruce_fence'); set(16, 2, -2, 'spruce_fence');
  fill(17, 1, -5, 17, 1, -3, 'spruce_stairs[facing=west,half=bottom,shape=straight]');
  for (const z of [-6, -4]) set(9, 2, z, 'acacia_stairs[facing=west,half=bottom,shape=straight]');
  for (const [x, z] of [[7, -8], [16, -8]]) set(x, 3, z, 'lantern[hanging=false]');
  // Paver patio with a pebble strip along the house.
  for (let x = 17; x <= 29; x++) for (let z = -10; z <= -1; z++) {
    if (Math.hypot(Math.max(0, x - 25), Math.max(0, -6 - z)) > 4.6) continue;
    const r = rnd(x, 3, z); set(x, 0, z, r < 0.6 ? 'polished_andesite' : r < 0.82 ? 'andesite' : 'polished_granite');
  }
  fill(19, 0, -1, 28, 0, -1, 'gravel');
  // Pellet smoker and a side table.
  fill(23, 1, -5, 24, 1, -5, 'polished_basalt[axis=x]'); set(23, 2, -5, 'polished_blackstone_wall[up=true]');
  set(21, 1, -5, 'dark_oak_fence'); set(21, 2, -5, 'dark_oak_pressure_plate');
  // Stepping stones to the shed.
  for (const [x, z] of [[16, -10], [15, -11], [13, -12], [11, -13], [9, -14], [7, -15], [5, -16], [4, -16], [5, -15]]) set(x, 0, z, 'cobblestone');
  // Fence line on the right side of the house.
  fill(37, 1, 8, X1, 1, 8, 'iron_bars');

  // ---------- trees ----------
  const maple = (x, z, h, r, kind = 'oak') => {
    fill(x, 1, z, x, h - 1, z, kind === 'dark_oak' ? 'spruce_log[axis=y]' : 'oak_log[axis=y]');
    const cy = h - 1, ry = r * 1.25;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let xx = x - r; xx <= x + r; xx++) for (let zz = z - r; zz <= z + r; zz++) {
      const d = ((xx - x) / (r + .2)) ** 2 + ((y - cy) / ry) ** 2 + ((zz - z) / (r + .2)) ** 2;
      if (d <= 1 && !(d > 0.6 && rnd(xx, y, zz) < 0.28) && !has(xx, y, zz)) set(xx, y, zz, leaf(kind));
    }
  };
  for (const t of [[-9, -23, 16, 4], [-2, -24, 18, 3, 'dark_oak'], [14, -23, 17, 4], [21, -24, 18, 3], [28, -22, 16, 4, 'dark_oak'], [35, -23, 18, 4], [41, -18, 16, 3], [-10, -13, 17, 3], [-9, -3, 16, 3, 'dark_oak'], [41, -6, 17, 3, 'dark_oak'], [41, 3, 16, 3]]) maple(...t);
  // The big pine beside the driveway.
  fill(-7, 1, 27, -7, 19, 27, 'spruce_log[axis=y]');
  for (let y = 5; y <= 21; y++) disc(-7, y, 27, Math.max(y > 19 ? 0 : 1, (22 - y) / 3.4 - (y % 2 ? 1.1 : 0)), leaf('spruce'), y > 16 ? 0 : 0.1);
  // Wild edges along the lot.
  for (let z = 22; z <= Z1; z++) for (const x of [X1, X1 - 1, X1 - 2]) if (rnd(x, 7, z) < 0.45 && !has(x, 1, z)) set(x, 1, z, rnd(x, 8, z) < 0.5 ? 'fern' : 'short_grass');

  connect(m);
  return m;
}

// Fences, bars and panes store which sides they join to, so pasted builds look right without updates.
function connect(m) {
  const kind = (s) => { const b = baseId(s); return b.endsWith('_fence') ? 'fence' : b.endsWith('_pane') || b === 'iron_bars' ? 'pane' : null; };
  const joins = m.palette.map((s, i) => {
    if (!i) return null; const b = baseId(s), inf = blockInfo(s);
    return { kind: kind(s), solid: (!inf.shape || inf.shape === 'full') && !b.endsWith('_leaves') };
  });
  const todo = [];
  m.forEach((x, y, z, p) => {
    const k = joins[p]?.kind; if (!k) return;
    const side = (dx, dz) => { const j = joins[m.get(x + dx, y, z + dz)]; return !!j && (j.kind === k || j.solid); };
    const b = m.palette[p].replace(/\[.*$/, '');
    todo.push([x, y, z, `${b}[east=${side(1, 0)},north=${side(0, -1)},south=${side(0, 1)},waterlogged=false,west=${side(-1, 0)}]`]);
  });
  for (const t of todo) m.set(...t);
}
