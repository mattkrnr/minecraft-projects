// Suburban Home: a single-story blue-gray ranch at about 2.25 blocks per meter, with the
// front yard, driveway, deck, patio and two sheds. Main floor walls, doors and floors; a furnished basement.
// World coords: x east, z south (the front faces south), y up. Back wall at z=0 to 1, lawn at y=0,
// house floor at y=1, rooms at y=2 to 6, ceiling at y=7. Basement floor at y=-5, rooms at y=-4 to -1, ceiling at y=0.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';

const X0 = -20, X1 = 67, Z0 = -41, Z1 = 64, Y0 = -5, H = 41;
const SIDING = 'clay', BIRCH = 'birch_planks', TRIM = 'smooth_quartz', ROOF = 'cobbled_deepslate', ROOF_SLAB = 'cobbled_deepslate_slab[type=bottom]', GLASS = 'gray_stained_glass_pane';
const GREEN = 'green_terracotta', MULCH = 'coarse_dirt', WALL = 'polished_diorite', TILE = 'white_terracotta';

export function buildSuburban({ furnished = false } = {}) {
  const m = new Model(X1 - X0 + 1, H, Z1 - Z0 + 1);
  const set = (x, y, z, b) => { if (m.inBounds(x - X0, y - Y0, z - Z0)) m.set(x - X0, y - Y0, z - Z0, b); };
  const has = (x, y, z) => m.get(x - X0, y - Y0, z - Z0) !== 0;
  const at = (x, y, z) => baseId(m.stateAt(x - X0, y - Y0, z - Z0) || 'minecraft:air');
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 - X0, y1 - Y0, z1 - Z0, x2 - X0, y2 - Y0, z2 - Z0, b);
  const rnd = (x, y, z) => { let h = Math.imul(x + 91, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(z + 53, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000; };

  // ---------- ground ----------
  fill(X0, 0, Z0, X1, 0, Z1, 'grass_block');
  fill(0, 0, 0, 53, 0, 18, 'dirt'); fill(0, 0, 19, 29, 0, 20, 'dirt');
  const asphalt = (x, z) => set(x, 0, z, rnd(x, 0, z) < 0.12 ? 'cyan_terracotta' : 'gray_concrete');
  for (let z = 21; z <= Z1; z++) {
    const t = Math.max(0, Math.min(1, (z - 29) / 30)), s = t * t * (3 - 2 * t);
    const lo = Math.round(-6 + 16.5 * s), hi = Math.round(15 + 7.5 * s);
    for (let x = lo; x <= hi; x++) asphalt(x, z);
  }
  // Planting beds: by the porch, and along the right wing.
  fill(16, 0, 21, 27, 0, 26, MULCH);
  for (let x = 30; x <= 56; x++) for (let z = 19; z <= 25 + Math.round(1.5 * Math.sin((x - 30) / 7.5)); z++) set(x, 0, z, MULCH);
  // Curved paver walk from the driveway to the porch step, three wide.
  for (let i = 0; i <= 90; i++) {
    const t = i / 90, x = (1 - t) ** 2 * 15 + 2 * t * (1 - t) * 24 + t * t * 24, z = (1 - t) ** 2 * 30 + 2 * t * (1 - t) * 30 + t * t * 21;
    for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) { const xx = Math.floor(x + dx), zz = Math.floor(z + dz); if (xx >= 16 && zz >= 21) set(xx, 0, zz, 'polished_andesite'); }
  }

  // ---------- house shell ----------
  fill(1, 1, 2, 52, 1, 17, 'spruce_planks'); fill(1, 1, 11, 14, 1, 19, 'smooth_stone'); // floors (garage is stone)
  // Tan tile in the kitchen, foyer, hall and baths; oak in the living, dining and fireplace rooms; dark wood in the master.
  for (const [a, b, c, d] of [[17, 2, 28, 8], [24, 9, 29, 14], [30, 9, 47, 10], [13, 2, 15, 9], [40, 2, 41, 7], [43, 2, 44, 4]]) fill(a, 1, b, c, 1, d, TILE);
  for (const [a, b, c, d] of [[1, 2, 11, 9], [16, 10, 22, 14], [31, 12, 44, 17]]) fill(a, 1, b, c, 1, d, 'oak_planks');
  fill(46, 1, 2, 52, 1, 10, 'dark_oak_planks'); fill(43, 1, 6, 44, 1, 7, 'dark_oak_planks');
  fill(0, 1, 1, 53, 6, 1, SIDING); fill(30, 1, 0, 38, 6, 0, SIDING); fill(0, 1, 1, 53, 1, 1, 'smooth_stone'); fill(30, 1, 0, 38, 1, 0, 'smooth_stone'); // back, on a concrete foundation
  fill(0, 1, 2, 0, 6, 20, SIDING); fill(53, 1, 2, 53, 6, 18, SIDING); // ends
  fill(0, 1, 20, 15, 6, 20, SIDING); // garage front
  fill(15, 1, 15, 15, 6, 20, SIDING); // garage / porch side
  fill(30, 1, 18, 53, 6, 18, SIDING); fill(30, 1, 15, 30, 6, 18, SIDING); // right wing
  fill(16, 1, 15, 29, 6, 15, BIRCH); // porch wall
  fill(1, 7, 1, 52, 7, 17, 'birch_planks'); fill(1, 7, 18, 30, 7, 19, 'birch_planks'); // ceiling

  // Garage doors with clipped top corners.
  for (const x of [1, 9]) {
    fill(x, 1, 20, x + 5, 4, 20, BIRCH); fill(x, 5, 20, x + 5, 5, 20, TRIM);
    set(x, 4, 20, 'quartz_stairs[facing=west,half=top,shape=straight]'); set(x + 5, 4, 20, 'quartz_stairs[facing=east,half=top,shape=straight]');
    set(x, 4, 19, BIRCH); set(x + 5, 4, 19, BIRCH); // backs the notch under each stair
  }
  fill(7, 6, 20, 8, 6, 20, 'sea_lantern');

  // Porch: brick floor, step, post, arched beam, picture window, door, two rocking chairs.
  fill(16, 1, 16, 29, 1, 20, 'bricks');
  fill(24, 1, 21, 26, 1, 21, 'smooth_stone_slab[type=bottom]');
  fill(29, 2, 20, 29, 5, 20, 'pale_oak_fence');
  fill(16, 6, 20, 29, 6, 20, 'birch_slab[type=top]');
  set(16, 6, 20, 'birch_stairs[facing=west,half=top,shape=straight]'); set(29, 6, 20, BIRCH); set(28, 6, 20, 'birch_stairs[facing=east,half=top,shape=straight]');
  fill(17, 3, 15, 22, 5, 15, GLASS);
  for (let x = 17; x <= 22; x++) set(x, 2, 16, 'dark_oak_trapdoor[facing=south,half=top,open=false]');
  fill(24, 2, 15, 26, 5, 15, TRIM);
  set(25, 2, 15, 'spruce_door[facing=north,half=lower,hinge=left,open=false]'); set(25, 3, 15, 'spruce_door[facing=north,half=upper,hinge=left,open=false]');
  set(23, 6, 17, 'lantern[hanging=true]');
  for (const x of [18, 21]) set(x, 2, 18, 'spruce_stairs[facing=north,half=bottom,shape=straight]');

  // Windows. Front ones have dark shutters.
  const front = (a, b) => {
    fill(a, 3, 18, b, 5, 18, GLASS);
    for (const x of [a - 1, b + 1]) for (const y of [3, 4, 5]) set(x, y, 19, 'dark_oak_trapdoor[facing=south,half=bottom,open=true]');
  };
  front(35, 40); front(47, 49);
  // Back, east to west: master bedroom, hall bath, back bedroom in the bump-out, kitchen.
  fill(48, 3, 1, 50, 5, 1, GLASS); fill(40, 4, 1, 41, 5, 1, GLASS);
  fill(34, 2, 0, 36, 5, 0, GLASS); fill(20, 3, 1, 22, 5, 1, GLASS);
  // Sliders: kitchen to the backyard, fireplace room to the deck. The middle two are doors, so they open.
  for (const x of [25, 6]) {
    fill(x, 2, 1, x + 3, 5, 1, GLASS);
    for (const [i, hinge] of [[1, 'right'], [2, 'left']]) for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(x + i, y, 1, `birch_door[facing=south,half=${half},hinge=${hinge},open=false]`);
  }
  fill(53, 3, 7, 53, 5, 9, GLASS); fill(0, 3, 14, 0, 5, 16, GLASS); // ends: master bedroom, garage

  // ---------- rooms ----------
  // Walls stand on the floor (y=1) and stop under the ceiling (y=7).
  const wall = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, 6, z2, WALL);
  const open = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, 4, z2, 'air'); // wide doorway, 3 tall
  const door = (x, z, facing) => { for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(x, y, z, `birch_door[facing=${facing},half=${half},hinge=left,open=false]`); };
  // The bump-out opens into the back bedroom and the stairwell.
  for (const [a, b] of [[30, 38]]) { fill(a, 2, 1, b, 6, 1, 'air'); fill(a, 1, 1, b, 1, 1, 'spruce_planks'); }
  wall(1, 10, 15, 10); fill(15, 1, 10, 15, 1, 14, 'smooth_stone'); wall(15, 10, 15, 14); // garage
  wall(12, 2, 12, 9); wall(16, 2, 16, 9); wall(13, 4, 15, 4); wall(13, 7, 15, 7); // half bath, passage, laundry
  open(12, 5, 12, 6); open(16, 5, 16, 6); door(14, 4, 'north'); door(14, 7, 'south'); door(14, 10, 'south');
  wall(17, 9, 28, 9); open(24, 9, 25, 9); open(19, 9, 21, 9); // kitchen, to the foyer and the dining room
  wall(23, 10, 23, 14); open(23, 11, 23, 13); // dining room
  wall(30, 11, 47, 11); wall(30, 12, 30, 14); open(30, 12, 30, 13); wall(45, 12, 45, 17); door(47, 11, 'south'); // living room, front bedroom
  wall(29, 2, 29, 8); wall(30, 8, 48, 8); wall(48, 9, 48, 11); wall(49, 11, 52, 11); // hall
  wall(39, 2, 39, 7); wall(42, 2, 42, 7); wall(45, 2, 45, 7); wall(43, 5, 44, 5); // red bedroom, hall bath, master bath over closet
  door(34, 8, 'north'); door(40, 8, 'north'); door(47, 8, 'north'); door(45, 3, 'west'); door(45, 6, 'west');
  // Basement door in the kitchen: the stairs run east, down under the boiler room.
  wall(25, 6, 28, 6); wall(25, 7, 25, 8); door(25, 7, 'east'); fill(26, 1, 7, 27, 1, 8, 'air');
  // Carpet in the red room (back) and the spare (front).
  fill(30, 2, 1, 38, 2, 7, 'light_gray_carpet'); fill(46, 2, 12, 52, 2, 17, 'light_gray_carpet');
  // Fireplace on the end wall. The chimney runs straight up from it.
  fill(0, 1, 4, 1, 6, 7, 'bricks'); fill(1, 2, 5, 1, 3, 6, 'air');
  for (const z of [5, 6]) set(1, 2, z, 'campfire[facing=east,lit=true,signal_fire=false,waterlogged=false]');

  // ---------- roof ----------
  // Low pitch: half a block per row. Even rows are slabs, odd rows full blocks, so there are no gaps.
  const roof = (xa, xb, eaveBack, eaveFront) => {
    for (let z = eaveBack; z <= eaveFront; z++) {
      const i = Math.min(z - eaveBack, eaveFront - z), y = 7 + (i >> 1);
      fill(xa, y, z, xb, y, z, i % 2 ? ROOF : ROOF_SLAB);
    }
    for (const z of [eaveBack, eaveFront]) fill(xa, 6, z, xb, 6, z, 'smooth_quartz_slab[type=top]');
  };
  const gable = (x, eaveBack, eaveFront) => {
    for (let z = eaveBack + 1; z < eaveFront; z++) { const i = Math.min(z - eaveBack, eaveFront - z); for (let y = 7; y < 7 + (i >> 1); y++) set(x, y, z, SIDING); }
  };
  gable(0, -1, 21); gable(53, -1, 19);
  roof(30, 54, -1, 19); roof(-1, 30, -1, 21);
  // The main roof sits a block higher than the wing in front, so close the strip under its edge.
  for (let z = 11; z <= 18; z++) set(30, 6 + ((21 - z) >> 1), z, ROOF);
  // Fireplace chimney on the end wall; the tall stack on the back slope is a vent, with nothing under it.
  fill(0, 7, 4, 1, 15, 7, 'bricks'); fill(0, 16, 4, 1, 16, 7, 'polished_blackstone_slab[type=bottom]');
  fill(27, 8, 6, 29, 18, 7, 'bricks'); fill(27, 19, 6, 29, 19, 7, 'polished_blackstone_slab[type=bottom]');
  // Skylights on the back slope: two over the kitchen, one over the hall bath. Each has a white shaft down through the attic.
  for (const [a, b] of [[18, 20], [22, 24], [40, 41]]) {
    fill(a, 10, 6, b, 10, 6, 'light_blue_stained_glass'); fill(a, 7, 6, b, 9, 6, 'air');
    fill(a - 1, 8, 5, b + 1, 9, 5, 'smooth_quartz'); fill(a - 1, 8, 7, b + 1, 10, 7, 'smooth_quartz'); fill(a - 1, 8, 6, a - 1, 9, 6, 'smooth_quartz'); fill(b + 1, 8, 6, b + 1, 9, 6, 'smooth_quartz');
  }
  // Downspouts.
  fill(-1, 1, 21, -1, 5, 21, 'pale_oak_fence'); fill(54, 1, 19, 54, 5, 19, 'pale_oak_fence'); fill(54, 1, -1, 54, 5, -1, 'pale_oak_fence');

  // ---------- front planting ----------
  const leaf = (kind) => `${kind}_leaves[distance=7,persistent=true]`;
  const bush = (cx, cz, r, h, kind) => {
    for (let y = 1; y <= h; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) {
      const d = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r + 0.3) + ((y - 1) / h) ** 2;
      if (d <= 1.02 && !has(x, y, z)) set(x, y, z, leaf(kind));
    }
  };
  // Weeping Japanese maple: a flat crown with a drooping skirt.
  fill(20, 1, 24, 20, 2, 24, 'dark_oak_fence');
  for (let x = 17; x <= 23; x++) for (let z = 21; z <= 27; z++) {
    const d = Math.hypot(x - 20, z - 24);
    if (d <= 2.3) set(x, 3, z, 'nether_wart_block');
    else if (d <= 3.2) { set(x, 2, z, 'nether_wart_block'); if (rnd(x, 1, z) < 0.45) set(x, 1, z, 'nether_wart_block'); }
  }
  for (const [x, z] of [[16, 21], [17, 21], [16, 22], [16, 25], [23, 21], [17, 26]]) if (!has(x, 1, z)) set(x, 1, z, 'azalea');
  bush(29, 31, 2, 3, 'dark_oak'); bush(33, 21.5, 1.5, 2, 'oak'); bush(38, 21.5, 1.5, 2, 'oak');
  bush(43, 23, 3, 4, 'azalea'); bush(50, 21.5, 1.8, 3, 'oak');
  for (const [x, z] of [[31, 25], [32, 24], [35, 25], [36, 24], [39, 26], [40, 25], [46, 25], [47, 24], [47, 21], [52, 23], [53, 22], [54, 22], [55, 23], [51, 25], [54, 20]]) if (!has(x, 1, z)) { set(x, 0, z, MULCH); set(x, 1, z, rnd(x, 5, z) < 0.6 ? 'azalea' : 'fern'); }

  // Dogwood on the front lawn: short trunk and flat, layered branches.
  const disc = (cx, y, cz, r, b, holes = 0.1) => { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) { const d = Math.hypot(x - cx, z - cz); if (d <= r + 0.2 && !(d > r - 1 && rnd(x, y, z) < holes * 3) && !has(x, y, z)) set(x, y, z, b); } };
  fill(35, 1, 35, 35, 8, 35, 'oak_log[axis=y]');
  for (const [y, r, holes] of [[5, 3.3, 0.2], [6, 4.8, 0.1], [7, 4.4, 0.1], [8, 3.8, 0.1], [9, 3, 0.1], [10, 1.5, 0]]) disc(35, y, 35, r, leaf('oak'), holes);

  // ---------- sheds ----------
  const shed = (x, z, w, d, { door, windows, roofBlock }) => { // south-facing, ridge along x
    const x2 = x + w - 1, z2 = z + d - 1;
    fill(x, 0, z, x2, 0, z2, 'spruce_planks');
    fill(x, 1, z, x2, 4, z2, SIDING); fill(x + 1, 1, z + 1, x2 - 1, 4, z2 - 1, 'air');
    for (const cx of [x, x2]) for (const cz of [z, z2]) fill(cx, 1, cz, cx, 4, cz, BIRCH);
    for (const [i, hinge] of [[0, 'left'], [1, 'right']]) for (const [y, half] of [[1, 'lower'], [2, 'upper']]) set(x + door + i, y, z2, `birch_door[facing=north,half=${half},hinge=${hinge},open=false]`);
    for (const wx of windows) fill(x + wx, 2, z2, x + wx, 3, z2, GLASS);
    for (let k = z - 1; k <= z2 + 1; k++) {
      const i = Math.min(k - z + 1, z2 + 1 - k), y = 4 + i, mid = (z2 + 1 - k) === (k - z + 1);
      for (let xx = x - 1; xx <= x2 + 1; xx++) {
        const r = roofBlock(xx, k);
        set(xx, y, k, mid ? `${r}_slab[type=bottom]` : `${r}_stairs[facing=${k < (z + z2) / 2 ? 'south' : 'north'},half=bottom,shape=straight]`);
      }
      for (const gx of [x, x2]) for (let yy = 5; yy < y; yy++) set(gx, yy, k, SIDING);
    }
  };
  shed(-18, 20, 11, 7, { door: 2, windows: [6, 7, 8], roofBlock: (x, z) => rnd(x, 9, z) < 0.35 ? 'mossy_cobblestone' : 'spruce' });
  shed(2, -33, 13, 7, { door: 5, windows: [2, 3, 9, 10], roofBlock: () => 'cobbled_deepslate' });
  bush(3, -25, 1, 1, 'dark_oak'); bush(14, -25, 1, 1, 'dark_oak');
  // Trash and recycling bins by the first shed.
  for (const [x, lid] of [[-6, 'light_blue'], [-5, 'black']]) { set(x, 1, 22, 'blue_concrete'); set(x, 2, 22, `${lid}_carpet`); }

  // ---------- backyard ----------
  // Deck behind the garage end: level with the house floor, railing, steps down to the patio.
  fill(3, 1, -12, 17, 1, 0, 'spruce_planks');
  fill(3, 2, -12, 17, 2, -12, 'spruce_fence'); fill(3, 2, -12, 3, 2, 0, 'spruce_fence'); fill(17, 2, -12, 17, 2, -7, 'spruce_fence'); fill(17, 2, -2, 17, 2, 0, 'spruce_fence');
  fill(18, 1, -6, 18, 1, -3, 'spruce_stairs[facing=west,half=bottom,shape=straight]');
  for (const z of [-9, -7, -5]) set(6, 2, z, 'acacia_stairs[facing=west,half=bottom,shape=straight]');
  for (const [x, z] of [[3, -12], [10, -12], [17, -12]]) set(x, 3, z, 'lantern[hanging=false]');
  // Paver patio with a pebble strip along the house.
  for (let x = 18; x <= 38; x++) for (let z = -14; z <= -1; z++) {
    if (Math.hypot(Math.max(0, x - 30), Math.max(0, -6 - z)) > 8.2) continue;
    const r = rnd(x, 3, z); set(x, 0, z, r < 0.6 ? 'polished_andesite' : r < 0.82 ? 'andesite' : 'polished_granite');
  }
  fill(18, 0, 0, 23, 0, 0, 'gravel');
  // Landing and steps at the slider, with dark railings.
  fill(24, 1, -2, 29, 1, 0, 'mud_bricks');
  fill(25, 1, -3, 28, 1, -3, 'mud_brick_stairs[facing=south,half=bottom,shape=straight]');
  for (const x of [24, 29]) { fill(x, 2, -2, x, 2, 0, 'dark_oak_fence'); set(x, 1, -3, 'dark_oak_fence'); }
  // Pellet smoker, side table and the green Adirondack chair.
  fill(20, 1, -2, 21, 1, -2, 'polished_basalt[axis=x]'); set(20, 2, -2, 'polished_blackstone_wall[up=true]');
  set(23, 1, -7, 'dark_oak_fence'); set(23, 2, -7, 'dark_oak_pressure_plate');
  set(24, 1, -8, 'waxed_oxidized_cut_copper_stairs[facing=south,half=bottom,shape=straight]');
  // Outdoor AC unit.
  fill(41, 0, -1, 42, 0, -1, 'smooth_stone'); fill(41, 1, -1, 42, 1, -1, 'light_gray_concrete'); fill(41, 2, -1, 42, 2, -1, 'iron_trapdoor[facing=north,half=bottom,open=false]');
  // Stepping stones to the shed, two wide.
  for (const [x, z] of [[19, -15], [18, -17], [16, -18], [15, -20], [13, -21], [12, -23], [10, -24], [8, -25], [7, -26]]) fill(x, 0, z, x + 1, 0, z, 'cobblestone');
  // Fence line on the right side of the house.
  fill(55, 1, 12, X1, 1, 12, 'iron_bars');

  // ---------- trees ----------
  // The widest trees get 2x2 trunks.
  const maple = (x, z, h, r, kind = 'oak') => {
    const w = r >= 6 ? 1 : 0;
    fill(x, 1, z, x + w, h - 1, z + w, kind === 'dark_oak' ? 'spruce_log[axis=y]' : 'oak_log[axis=y]');
    const cy = h - 1, ry = r * 1.25;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let xx = x - r; xx <= x + r; xx++) for (let zz = z - r; zz <= z + r; zz++) {
      const d = ((xx - x) / (r + .2)) ** 2 + ((y - cy) / ry) ** 2 + ((zz - z) / (r + .2)) ** 2;
      if (d <= 1 && !(d > 0.6 && rnd(xx, y, zz) < 0.28) && !has(xx, y, zz)) set(xx, y, zz, leaf(kind));
    }
  };
  for (const t of [[-13, -34, 24, 6], [-3, -36, 27, 5, 'dark_oak'], [21, -34, 25, 6], [31, -36, 27, 5], [42, -33, 24, 6, 'dark_oak'], [52, -34, 27, 6], [61, -27, 24, 5], [-15, -19, 25, 5], [-14, -4, 24, 5, 'dark_oak'], [61, -9, 25, 5, 'dark_oak'], [61, 5, 24, 5]]) maple(...t);
  // The big pine beside the driveway.
  fill(-11, 1, 41, -11, 29, 41, 'spruce_log[axis=y]');
  for (let y = 7; y <= 32; y++) disc(-11, y, 41, Math.max(y > 30 ? 0 : 1, (33 - y) / 3.4 - (y % 2 ? 1.4 : 0)), leaf('spruce'), y > 26 ? 0 : 0.1);
  // Wild edges along the lot.
  for (let z = 33; z <= Z1; z++) for (let x = X1 - 3; x <= X1; x++) if (rnd(x, 7, z) < 0.45 && !has(x, 1, z)) set(x, 1, z, rnd(x, 8, z) < 0.5 ? 'fern' : 'short_grass');

  basement();
  if (furnished) furnish();
  connect(m);
  return m;

  // ---------- basement ----------
  // Under everything but the garage and porch. Open room with a boxed beam and columns, gaming nook and boiler room
  // along the back, storage under the fireplace room. Walls y=-4 to -1, white ceiling at y=0.
  // ---------- furniture (the furnished version only), matched to the photos of the real house ----------
  function furnish() {
    const st = (b, f, half = 'bottom', shape = 'straight') => `${b}_stairs[facing=${f},half=${half},shape=${shape}]`;
    const td = (b, f, open = true, half = 'bottom') => `${b}_trapdoor[facing=${f},half=${half},open=${open}]`;
    const bed = (x, z, f, color = 'white', y = 2) => { const d = { north: [0, 1], south: [0, -1], east: [-1, 0], west: [1, 0] }[f]; set(x, y, z, `${color}_bed[facing=${f},occupied=false,part=head]`); set(x + d[0], y, z + d[1], `${color}_bed[facing=${f},occupied=false,part=foot]`); };
    const door2 = (x, y, z, b, f, hinge = 'left') => { set(x, y, z, `${b}_door[facing=${f},half=lower,hinge=${hinge},open=false]`); set(x, y + 1, z, `${b}_door[facing=${f},half=upper,hinge=${hinge},open=false]`); };
    const banner = (x, y, z, f, c) => set(x, y, z, `${c}_wall_banner[facing=${f}]`);
    const hook = (x, y, z, f) => set(x, y, z, `tripwire_hook[attached=false,facing=${f},powered=false]`);
    // Ceiling fan: light in the middle, four blades just under the ceiling.
    const fan = (x, z, blade, y = 6) => { set(x, y, z, 'lantern[hanging=true]'); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + dx, y, z + dz, td(blade, 'north', false, 'top')); };
    // Crown molding: white upside-down stairs along every wall of a room, just under the ceiling.
    const crown = (x1, z1, x2, z2, y = 6) => {
      for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) {
        if (at(x, y, z) !== 'air') continue;
        for (const [dx, dz, f] of [[0, -1, 'north'], [0, 1, 'south'], [-1, 0, 'west'], [1, 0, 'east']]) {
          const w = at(x + dx, y, z + dz);
          if (w !== 'air' && !w.includes('glass')) { set(x, y, z, st('smooth_quartz', f, 'top')); break; }
        }
      }
    };
    const GRANITE = 'polished_granite_slab[type=bottom]', CAB = 'quartz_bricks', WHITE = 'smooth_quartz';

    // Kitchen: white cabinets with granite tops along the back and side walls, a peninsula with two stools; sink under the window,
    // white stove with the microwave above, dishwasher, glass-front uppers by the window, tall pantry by the slider,
    // fridge and coffee counter on the far wall, pendant lights over the peninsula and a ceiling fan.
    fill(17, 2, 2, 24, 2, 2, CAB); set(17, 2, 3, CAB); fill(19, 2, 6, 22, 2, 6, CAB);
    fill(17, 3, 2, 24, 3, 2, GRANITE); set(17, 3, 3, GRANITE); fill(19, 3, 6, 22, 3, 6, GRANITE);
    set(21, 2, 2, 'water_cauldron[level=3]'); set(21, 3, 2, 'air'); set(22, 2, 2, WHITE);
    set(17, 2, 4, WHITE); set(17, 3, 4, 'black_carpet'); set(18, 2, 4, td('iron', 'east')); set(17, 5, 4, WHITE);
    set(17, 5, 3, CAB); set(17, 5, 2, CAB); fill(18, 5, 2, 19, 5, 2, 'white_stained_glass'); fill(23, 5, 2, 24, 5, 2, CAB);
    fill(28, 2, 2, 28, 5, 2, CAB);
    fill(28, 2, 4, 28, 3, 4, WHITE); set(28, 4, 4, CAB); hook(27, 3, 4, 'west');
    set(28, 2, 5, CAB); set(28, 3, 5, GRANITE);
    for (const x of [20, 21]) { set(x, 2, 7, 'birch_fence'); set(x, 3, 7, 'white_carpet'); }
    for (const x of [19, 21]) set(x, 6, 5, 'lantern[hanging=true]');
    fan(23, 4, 'birch');
    // Dining room: table with the brown cloth and six chairs, chandelier on a ceiling medallion,
    // two glass-front china hutches with a sideboard between them, crown molding.
    fill(19, 2, 11, 20, 2, 13, 'dark_oak_slab[type=top]'); fill(19, 3, 11, 20, 3, 13, 'brown_carpet');
    for (let z = 11; z <= 13; z++) { set(18, 2, z, st('dark_oak', 'west')); set(21, 2, z, st('dark_oak', 'east')); }
    for (const z of [10, 11, 13, 14]) { set(16, 2, z, 'spruce_planks'); fill(16, 3, z, 16, 4, z, 'glass'); set(16, 5, z, 'spruce_slab[type=bottom]'); set(17, 2, z, td('spruce', 'east')); }
    set(16, 2, 12, 'spruce_planks'); set(17, 2, 12, td('spruce', 'east')); set(16, 3, 12, 'white_candle[candles=3,lit=false,waterlogged=false]');
    set(19, 7, 12, 'chiseled_quartz_block'); set(19, 6, 12, 'chain[axis=y]'); set(19, 5, 12, 'lantern[hanging=true]');
    // Foyer: stained-glass pendant, dark wood coat closet, shoe bench with a cushion, coat hooks, door mat.
    set(26, 7, 12, 'glowstone'); set(26, 6, 12, 'orange_stained_glass');
    door2(24, 2, 14, 'spruce', 'east'); fill(28, 2, 14, 29, 2, 14, 'dark_oak_slab[type=top]'); fill(28, 3, 14, 29, 3, 14, 'light_gray_carpet');
    hook(27, 4, 14, 'north'); hook(28, 4, 14, 'north'); set(25, 2, 14, 'gray_carpet');
    // Living room: cream rug, gray L sectional with a chaise and arms, ottoman with a blanket, side table and lamp,
    // two blue-gray armchairs and a footstool by the window, floor lamp, the tree in the corner, Genny's bed and toy basket.
    fill(33, 2, 13, 42, 2, 16, 'white_carpet');
    fill(37, 2, 12, 43, 2, 12, st('stone', 'north')); set(44, 2, 12, st('stone', 'north', 'bottom', 'inner_right')); fill(44, 2, 13, 44, 2, 15, st('stone', 'east'));
    set(36, 2, 12, td('iron', 'west')); set(44, 2, 16, td('iron', 'south'));
    fill(40, 2, 14, 41, 2, 14, 'gray_wool'); set(40, 3, 14, 'white_carpet');
    set(35, 2, 12, 'spruce_slab[type=top]'); set(35, 3, 12, 'lantern[hanging=false]');
    for (const x of [35, 37]) set(x, 2, 17, st('polished_andesite', 'south')); set(36, 2, 16, 'birch_fence'); set(36, 3, 16, 'white_carpet');
    fill(44, 2, 17, 44, 3, 17, 'spruce_fence'); set(44, 4, 17, 'lantern[hanging=false]');
    const needles = 'spruce_leaves[distance=7,persistent=true]';
    fill(31, 2, 15, 33, 2, 17, 'red_carpet'); fill(31, 3, 15, 33, 4, 17, needles); fill(32, 2, 16, 32, 4, 16, 'spruce_log[axis=y]');
    for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(32 + dx, 5, 16 + dz, needles);
    set(32, 6, 16, 'glowstone'); set(31, 3, 15, 'shroomlight'); set(33, 4, 17, 'glowstone'); set(33, 3, 15, 'sea_lantern'); set(31, 4, 17, 'shroomlight');
    fill(32, 2, 12, 33, 2, 12, 'brown_carpet'); set(34, 2, 12, 'composter[level=0]');
    fan(38, 14, 'dark_oak');
    // Fireplace room: brick surround with glass doors and a raised hearth, wood mantel with candles and a plant,
    // cream leather sofa with arms, end table and lamp, floor lamp, striped rug, black digital piano with a bench and
    // the orange amp, rocking chair, Genny's crate, ceiling fan.
    fill(2, 2, 5, 2, 3, 6, 'glass_pane'); for (const z of [4, 7]) fill(2, 2, z, 2, 3, z, 'bricks');
    fill(3, 2, 4, 3, 2, 7, 'brick_slab[type=bottom]'); fill(2, 4, 4, 2, 4, 7, 'spruce_slab[type=top]');
    set(2, 5, 4, 'white_candle[candles=2,lit=false,waterlogged=false]'); set(2, 5, 7, 'potted_azalea_bush');
    fill(4, 2, 4, 8, 2, 7, 'light_gray_carpet');
    fill(3, 2, 9, 6, 2, 9, st('smooth_quartz', 'south')); set(2, 2, 9, td('birch', 'west')); set(7, 2, 9, td('birch', 'east'));
    set(8, 2, 9, 'spruce_slab[type=top]'); set(8, 3, 9, 'lantern[hanging=false]');
    fill(2, 2, 8, 2, 3, 8, 'spruce_fence'); set(2, 4, 8, 'lantern[hanging=false]');
    fill(2, 2, 2, 4, 2, 2, 'polished_blackstone_slab[type=top]'); fill(2, 3, 2, 4, 3, 2, 'white_carpet'); set(3, 2, 3, 'polished_blackstone_slab[type=bottom]'); set(5, 2, 2, 'orange_terracotta');
    set(9, 2, 6, st('spruce', 'east'));
    fill(10, 2, 2, 11, 2, 3, 'iron_bars'); fill(10, 3, 2, 11, 3, 3, td('iron', 'north', false));
    fan(6, 5, 'dark_oak');
    // Half bath: wood vanity with a white top, toilet, ceiling light. Laundry: washer and dryer, shelf, basket.
    set(13, 2, 2, 'oak_planks'); set(13, 3, 2, 'white_carpet'); set(15, 2, 2, st('quartz', 'north')); set(14, 7, 3, 'glowstone');
    fill(13, 2, 8, 13, 2, 9, WHITE); fill(13, 4, 8, 13, 4, 9, 'birch_slab[type=top]'); set(15, 2, 9, 'composter[level=0]');
    // Hall: flush ceiling lights.
    set(34, 7, 10, 'glowstone'); set(43, 7, 9, 'glowstone');
    // Red room: white bed under the tall window with a slatted wood headboard, white nightstand and lamp,
    // ladder bookshelf with a plant, dark desk with a wide monitor and white chair, big plants, red-glowing fan light.
    bed(35, 1, 'north'); bed(36, 1, 'north'); fill(35, 3, 1, 36, 3, 1, 'birch_fence');
    set(34, 2, 1, WHITE); set(34, 3, 1, 'lantern[hanging=false]');
    fill(37, 2, 1, 37, 3, 1, 'bookshelf'); set(37, 4, 1, 'potted_fern');
    fill(30, 2, 3, 30, 2, 4, 'dark_oak_slab[type=top]'); set(30, 2, 5, 'dark_oak_planks'); fill(30, 3, 3, 30, 3, 4, 'black_stained_glass'); set(31, 2, 4, st('quartz', 'east'));
    set(38, 2, 7, 'azalea'); set(38, 2, 6, 'flowering_azalea');
    set(34, 7, 4, 'shroomlight'); fan(34, 4, 'birch');
    // Spare: gray upholstered bed, light wood corner desk under the window, black dresser, tall brown dresser,
    // white bifold closet, blue curtains, ceiling fan.
    bed(50, 17, 'south', 'light_gray'); bed(51, 17, 'south', 'light_gray'); fill(50, 3, 17, 51, 3, 17, 'gray_wool');
    fill(46, 2, 17, 47, 2, 17, 'birch_slab[type=top]'); set(46, 2, 16, 'birch_slab[type=top]'); set(46, 3, 17, 'black_stained_glass');
    fill(46, 2, 13, 46, 2, 14, 'polished_blackstone'); fill(52, 2, 12, 52, 3, 12, 'spruce_planks');
    door2(49, 2, 12, 'birch', 'south', 'left'); door2(50, 2, 12, 'birch', 'south', 'right');
    banner(46, 5, 17, 'north', 'light_blue'); banner(50, 5, 17, 'north', 'light_blue');
    fan(49, 14, 'dark_oak');
    // Master: king bed with a cream channel headboard, dark nightstand and lamp, gray rug, floor-length curtains on
    // both windows, long white bifold closet, white ceiling fan.
    bed(52, 4, 'east'); bed(52, 5, 'east'); fill(52, 3, 4, 52, 4, 5, td('birch', 'west'));
    set(52, 2, 3, 'dark_oak_planks'); set(52, 3, 3, 'lantern[hanging=false]');
    fill(49, 2, 3, 50, 2, 6, 'light_gray_carpet'); set(51, 2, 3, 'light_gray_carpet'); set(51, 2, 6, 'light_gray_carpet');
    for (const x of [47, 51]) for (const y of [3, 5]) banner(x, y, 2, 'south', 'light_gray');
    for (const z of [6, 10]) for (const y of [3, 5]) banner(52, y, z, 'west', 'light_gray');
    for (let x = 49; x <= 51; x++) door2(x, 2, 10, 'birch', 'south', x % 2 ? 'left' : 'right');
    fan(49, 5, 'birch');
    // Walk-in closet: white drawers with a marble top, hanging clothes on a rod.
    fill(43, 2, 7, 44, 2, 7, CAB); fill(43, 3, 7, 44, 3, 7, 'white_carpet'); fill(43, 5, 6, 43, 5, 7, 'chain[axis=z]'); set(43, 4, 6, 'blue_wool'); set(43, 3, 6, 'green_wool');
    // Master bath: corner shower behind frosted glass, toilet with a cabinet above, pedestal sink, light.
    fill(44, 2, 2, 44, 4, 2, 'white_stained_glass_pane'); set(43, 1, 2, WHITE); hook(43, 4, 2, 'south');
    set(43, 2, 4, st('quartz', 'west')); set(43, 5, 4, CAB); set(44, 2, 4, 'smooth_quartz_slab[type=top]'); set(44, 7, 3, 'glowstone');
    // Hall bath: jetted tub under the skylight with a shower rod, toilet, cherry vanity with a white top, light.
    fill(40, 2, 2, 41, 2, 3, 'water_cauldron[level=3]'); fill(40, 5, 4, 41, 5, 4, 'chain[axis=x]');
    set(41, 2, 5, st('quartz', 'east')); set(41, 2, 6, 'spruce_planks'); set(41, 3, 6, 'white_carpet'); set(40, 7, 4, 'glowstone');
    // Crown molding where the house has it.
    crown(17, 2, 24, 8); crown(25, 2, 28, 5); crown(16, 10, 22, 14); crown(31, 12, 44, 17); crown(1, 2, 11, 9); crown(13, 2, 15, 3);
  }

  function basement() {
    const inside = (x, z) => z >= 2 && ((x >= 1 && x <= 52 && z <= 9) || (x >= 16 && x <= 52 && z <= 14) || (x >= 30 && x <= 52 && z <= 17));
    const storage = (x, z) => x >= 1 && x <= 11 && z <= 9;
    for (let x = 0; x <= 53; x++) for (let z = 1; z <= 18; z++) {
      if (inside(x, z)) {
        set(x, -5, z, storage(x, z) || (x >= 22 && x <= 30 && z <= 8) ? 'smooth_stone' : 'dark_oak_planks');
        fill(x, -4, z, x, -1, z, 'air');
        set(x, 0, z, storage(x, z) ? (z % 2 ? 'air' : 'stripped_spruce_log[axis=x]') : 'smooth_quartz');
      } else if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([dx, dz]) => inside(x + dx, z + dz))) {
        const raw = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dz]) => !inside(x + dx, z + dz) || storage(x + dx, z + dz));
        fill(x, -5, z, x, 0, z, raw ? 'stone_bricks' : GREEN);
      }
    }
    const bwall = (x1, z1, x2, z2, b = GREEN) => fill(x1, -4, z1, x2, 0, z2, b);
    const bdoor = (x, z, facing) => { for (const [y, half] of [[-4, 'lower'], [-3, 'upper']]) set(x, y, z, `birch_door[facing=${facing},half=${half},hinge=left,open=false]`); };
    // Storage, opening off the gaming nook. Barrels along the walls, a workbench, lanterns on the joists.
    bwall(12, 2, 12, 9); bdoor(12, 5, 'east');
    for (const [x, z] of [[4, 4], [8, 4], [6, 8]]) set(x, -1, z, 'lantern[hanging=true]');
    // Gaming nook: open to the gym, L-desk with three monitors, and the snow golem.
    bwall(21, 2, 21, 9);
    // Boiler room, with the stairs boxed in along its front. White wall on the bar side.
    bwall(22, 9, 31, 9, 'smooth_quartz'); bwall(31, 2, 31, 6); bdoor(31, 4, 'east'); bwall(26, 6, 30, 6, 'smooth_quartz');
    set(23, -4, 3, 'blast_furnace[facing=east,lit=false]'); set(23, -3, 3, 'iron_block'); set(24, -4, 2, 'cauldron');
    for (let i = 0; i < 5; i++) {
      const x = 26 + i, y = -i;
      fill(x, y, 7, x, y, 8, 'dark_oak_stairs[facing=west,half=bottom,shape=straight]');
      if (y > -4) fill(x, -4, 7, x, y - 1, 8, 'smooth_quartz');
      if (x > 26) fill(x, y + 1, 7, x, 0, 8, 'air');
    }
    // Bar on the front of the boiler room, between two columns: mini fridge and white cabinets.
    fill(21, -1, 10, 52, -1, 10, 'smooth_quartz'); // boxed beam
    for (const x of [22, 29, 33, 39, 45, 51]) fill(x, -4, 10, x, -2, 10, 'quartz_pillar[axis=y]');
    fill(23, -4, 10, 24, -4, 10, 'iron_block'); fill(25, -4, 10, 28, -4, 10, 'quartz_bricks');
    if (furnished) {
      const st = (b, f, half = 'bottom') => `${b}_stairs[facing=${f},half=${half},shape=straight]`;
      const td = (b, f, open = true, half = 'bottom') => `${b}_trapdoor[facing=${f},half=${half},open=${open}]`;
      // Storage: wood shelving with bins along the back wall, black wire rack on the end wall, workbench with tools.
      fill(2, -4, 2, 10, -4, 2, 'spruce_slab[type=top]'); fill(2, -3, 2, 10, -3, 2, 'barrel[facing=up,open=false]');
      fill(2, -2, 2, 10, -2, 2, 'spruce_slab[type=top]'); fill(2, -1, 2, 10, -1, 2, 'barrel[facing=up,open=false]');
      fill(1, -4, 3, 1, -4, 8, td('iron', 'north', false, 'top')); fill(1, -3, 3, 1, -3, 8, 'barrel[facing=up,open=false]'); fill(1, -2, 3, 1, -2, 8, td('iron', 'north', false, 'top'));
      fill(3, -4, 9, 8, -4, 9, 'spruce_slab[type=top]'); set(4, -4, 9, 'crafting_table'); set(5, -4, 9, 'smithing_table');
      set(6, -4, 9, 'stonecutter[facing=north]'); set(7, -4, 9, 'grindstone[face=floor,facing=north]');
      // Gaming nook: L-desk (white on the left, black on the right), three monitors, PC tower, black gaming chair, the snow golem.
      fill(15, -4, 2, 16, -4, 2, 'smooth_quartz_slab[type=top]'); fill(17, -4, 2, 19, -4, 2, 'polished_blackstone_slab[type=top]'); fill(20, -4, 2, 20, -4, 4, 'polished_blackstone_slab[type=top]');
      for (const [x, z] of [[16, 2], [17, 2], [20, 3]]) set(x, -3, z, 'black_stained_glass');
      set(14, -4, 2, 'tinted_glass'); set(17, -4, 3, st('polished_blackstone', 'south'));
      set(14, -4, 8, 'snow_block'); set(14, -3, 8, 'snow_block'); set(14, -2, 8, 'carved_pumpkin[facing=east]');
      // Dartboard with open scoreboard doors, beside the stairs.
      set(33, -2, 2, 'target'); for (const x of [32, 34]) set(x, -2, 2, td('dark_oak', 'south'));
      // TV area: console with cabinet doors, TV and console, cream rug, pink bean bag, brown leather recliner sofa
      // facing the TV and a loveseat along the side wall, both with arms, and a side table.
      fill(39, -4, 2, 43, -4, 2, 'dark_oak_planks'); fill(39, -4, 3, 43, -4, 3, td('dark_oak', 'south'));
      fill(40, -3, 2, 42, -2, 2, 'polished_blackstone'); set(43, -3, 2, 'quartz_pillar[axis=y]');
      fill(38, -4, 4, 47, -4, 5, 'white_carpet'); set(45, -4, 4, 'pink_wool');
      fill(38, -4, 6, 42, -4, 6, st('spruce', 'south')); set(37, -4, 6, td('spruce', 'west')); set(43, -4, 6, td('spruce', 'east'));
      fill(52, -4, 3, 52, -4, 4, st('spruce', 'east')); set(52, -4, 2, td('spruce', 'north')); set(52, -4, 5, td('spruce', 'south')); set(52, -4, 6, 'spruce_slab[type=top]');
      // Ping pong: gray top on legs, white center line, net.
      fill(40, -4, 13, 46, -4, 15, 'smooth_stone_slab[type=top]'); fill(40, -3, 13, 46, -3, 15, 'gray_carpet'); fill(40, -3, 14, 46, -3, 14, 'white_carpet');
      fill(43, -3, 13, 43, -3, 15, 'iron_bars');
      // Game table with the holiday tablecloth; white cube shelf of board games.
      fill(33, -4, 12, 36, -4, 14, 'spruce_slab[type=top]');
      for (let x = 33; x <= 36; x++) for (let z = 12; z <= 14; z++) set(x, -3, z, ['red_carpet', 'green_carpet', 'white_carpet'][(x + z) % 3]);
      fill(31, -4, 17, 32, -3, 17, 'bookshelf'); fill(31, -2, 17, 32, -2, 17, 'smooth_quartz_slab[type=bottom]');
      // Gym: black rubber mats with blue and green exercise mats, dumbbell rack, step platform, exercise ball, foam roller.
      fill(16, -4, 11, 21, -4, 14, 'black_carpet'); fill(17, -4, 12, 17, -4, 14, 'blue_carpet'); fill(20, -4, 12, 20, -4, 14, 'green_carpet');
      fill(16, -4, 10, 17, -4, 10, 'polished_blackstone_slab[type=top]'); fill(16, -3, 10, 17, -3, 10, 'chain[axis=x]');
      fill(16, -4, 13, 16, -4, 14, 'polished_blackstone_slab[type=bottom]'); set(21, -4, 11, 'gray_wool'); set(21, -4, 12, 'orange_terracotta');
      // Bar: white quartz counter over the cabinets and beverage fridge.
      fill(23, -3, 10, 28, -3, 10, 'smooth_quartz_slab[type=bottom]');
      // Boiler room: blue boiler with its flue, expansion tank, copper pipes.
      fill(23, -4, 3, 23, -3, 3, 'light_blue_terracotta'); fill(23, -2, 3, 23, -1, 3, 'chain[axis=y]'); set(24, -2, 3, 'iron_block');
      fill(25, -4, 2, 25, -2, 2, 'lightning_rod[facing=up]'); fill(23, -1, 2, 25, -1, 2, 'lightning_rod[facing=east]');
    }
    // Recessed lights.
    for (const x of [16, 25, 35, 41, 48]) for (const z of [4, 8, 13, 16]) if (inside(x, z) && !storage(x, z) && at(x, 0, z) === 'smooth_quartz') set(x, 0, z, 'glowstone');
  }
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
