// Suburban Home: a single-story blue-gray ranch modeled on Matt's house, at about 1.4 feet per block, with the
// front yard, driveway, deck, patio, two sheds and a finished basement. Furniture is optional (the Interior projects).
// The depth, ceiling height and decorating style are settings, so the same house comes in several versions.
// World coords: x east, z south (the front faces south), y up. Back wall at z=0 to 1, lawn at y=0,
// house floor at y=1, rooms from y=2 up to the ceiling. Basement floor at y=-5, rooms at y=-4 to -1, ceiling at y=0.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';

// back: rows of the kitchen and back bedrooms; front: rows of the living room and spare; ceiling: y of the ceiling.
export const SUBURBAN_VERSIONS = {
  base: { back: 12, front: 12, ceiling: 7, style: 'home' },
  v1: { back: 10, front: 10, ceiling: 7, style: 'home' },
  v2: { back: 12, front: 12, ceiling: 7, style: 'home' },
  v3: { back: 12, front: 12, ceiling: 7, style: 'modern' },
  v4: { back: 14, front: 14, ceiling: 8, style: 'cozy' },
};

// Every z position in the house comes from these few numbers. Kept in one place so the guide can use them too.
export function suburbanLayout({ back = 12, front = 12, ceiling = 7 } = {}) {
  const zb = back + 0, zk = zb + 1, zh = zb + 3, zf = zh + 1 + front, zp = zf - 3, zg = zf + 2, zgw = zb + 2;
  // zb: hall's back wall; zk: kitchen's front wall; zh: hall's front wall; zf: bedroom wing front wall;
  // zp: porch wall (front of the dining room and foyer); zg: garage front; zgw: wall between garage and fireplace room.
  return { zb, zk, zh, zf, zp, zg, zgw, yc: ceiling, dz: zg - 20, fc: Math.floor((zgw + 1) / 2), Z1: 64 + zg - 20, H: 41 + ceiling - 7 };
}

const STYLES = {
  // Matched to the photos: beige walls, white cabinets with granite, gray sectional, cherry dining set, crown molding.
  home: {
    wall: 'bone_block[axis=y]', tile: 'white_terracotta', floor: 'oak_planks', dark: 'dark_oak_planks', cab: 'quartz_bricks', counter: 'polished_granite_slab[type=bottom]',
    appliance: 'smooth_quartz', sofa: 'stone', armchair: 'polished_andesite', fireSofa: 'smooth_quartz', dining: 'dark_oak', hutch: 'spruce', table: 'dark_oak_slab[type=top]',
    cloth: 'brown_carpet', rug: 'white_carpet', blade: 'birch', crown: 'smooth_quartz', bed: 'white', base: 'green_terracotta', baseFloor: 'dark_oak_planks', fans: true,
  },
  // Clean and modern: white walls, dark floors, flat white cabinets with black counters, an island, recessed lights.
  modern: {
    wall: 'calcite', tile: 'polished_diorite', floor: 'dark_oak_planks', dark: 'dark_oak_planks', cab: 'smooth_quartz', counter: 'polished_blackstone_slab[type=bottom]',
    appliance: 'iron_block', sofa: 'polished_deepslate', armchair: 'polished_blackstone', fireSofa: 'polished_deepslate', dining: 'polished_blackstone', hutch: 'dark_oak', table: 'smooth_quartz_slab[type=top]',
    cloth: null, rug: 'gray_carpet', blade: 'dark_oak', crown: null, bed: 'gray', base: 'light_gray_terracotta', baseFloor: 'polished_deepslate', fans: false,
  },
  // Warm and cozy: warm plaster walls, wood cabinets with butcher-block tops and a brick backsplash, leather, red rugs, books.
  cozy: {
    wall: 'white_terracotta', tile: 'mud_bricks', floor: 'spruce_planks', dark: 'dark_oak_planks', cab: 'spruce_planks', counter: 'oak_slab[type=bottom]',
    appliance: 'smooth_quartz', sofa: 'spruce', armchair: 'oak', fireSofa: 'spruce', dining: 'spruce', hutch: 'dark_oak', table: 'oak_slab[type=top]',
    cloth: 'red_carpet', rug: 'red_carpet', blade: 'spruce', crown: 'spruce', bed: 'red', base: 'green_terracotta', baseFloor: 'spruce_planks', fans: true,
  },
};

const X0 = -20, X1 = 67, Z0 = -41, Y0 = -5;
const SIDING = 'clay', BIRCH = 'birch_planks', TRIM = 'smooth_quartz', ROOF = 'cobbled_deepslate', ROOF_SLAB = 'cobbled_deepslate_slab[type=bottom]', GLASS = 'gray_stained_glass_pane';
const MULCH = 'coarse_dirt';

export function buildSuburban({ furnished = false, back, front, ceiling, style = 'home' } = {}) {
  const L = suburbanLayout({ back, front, ceiling }), S = STYLES[style];
  const { zb, zk, zh, zf, zp, zg, zgw, yc, fc, Z1 } = L;
  const WALL = S.wall, TILE = S.tile, GREEN = S.base;
  const m = new Model(X1 - X0 + 1, L.H, Z1 - Z0 + 1);
  let dz = 0; // the front yard moves forward with the front of the house
  const set = (x, y, z, b) => { z += dz; if (m.inBounds(x - X0, y - Y0, z - Z0)) m.set(x - X0, y - Y0, z - Z0, b); };
  const has = (x, y, z) => m.get(x - X0, y - Y0, z + dz - Z0) !== 0;
  const at = (x, y, z) => baseId(m.stateAt(x - X0, y - Y0, z - Z0) || 'minecraft:air');
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 - X0, y1 - Y0, z1 + dz - Z0, x2 - X0, y2 - Y0, z2 + dz - Z0, b);
  const rnd = (x, y, z) => { let h = Math.imul(x + 91, 374761393) ^ Math.imul(y + 17, 668265263) ^ Math.imul(z + 53, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) % 1000 / 1000; };
  const mid = (a, b) => Math.floor((a + b) / 2);

  // ---------- ground ----------
  fill(X0, 0, Z0, X1, 0, Z1, 'grass_block');
  fill(0, 0, 0, 53, 0, zf, 'dirt'); fill(0, 0, zf + 1, 29, 0, zg, 'dirt');
  dz = L.dz;
  const asphalt = (x, z) => set(x, 0, z, rnd(x, 0, z) < 0.12 ? 'cyan_terracotta' : 'gray_concrete');
  for (let z = 21; z <= Z1 - dz; z++) {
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
  dz = 0;

  // ---------- house shell ----------
  const cy = yc - 1; // top row of air in a room
  fill(1, 1, 2, 52, 1, zf - 1, 'spruce_planks'); fill(1, 1, zgw + 1, 14, 1, zg - 1, 'smooth_stone'); // floors (garage is stone)
  // Tile in the kitchen, foyer, hall and baths; wood in the living, dining and fireplace rooms; dark wood in the master.
  for (const [a, b, c, d] of [[17, 2, 28, zb], [24, zk, 29, zp - 1], [30, zb + 1, 47, zb + 2], [13, 2, 15, zgw - 1], [38, 2, 40, zb - 1], [42, 2, 44, 6]]) fill(a, 1, b, c, 1, d, TILE);
  for (const [a, b, c, d] of [[1, 2, 11, zgw - 1], [16, zk + 1, 22, zp - 1], [31, zh + 1, 44, zf - 1]]) fill(a, 1, b, c, 1, d, S.floor);
  fill(46, 1, 2, 52, 1, zb - 1, S.dark); fill(49, 1, zb, 52, 1, zb + 2, S.dark); fill(42, 1, 8, 44, 1, zb - 1, S.dark);
  fill(0, 1, 1, 53, cy, 1, SIDING); fill(30, 1, 0, 36, cy, 0, SIDING); fill(0, 1, 1, 53, 1, 1, 'smooth_stone'); fill(30, 1, 0, 36, 1, 0, 'smooth_stone'); // back, on a concrete foundation
  fill(0, 1, 2, 0, cy, zg, SIDING); fill(53, 1, 2, 53, cy, zf, SIDING); // ends
  fill(0, 1, zg, 15, cy, zg, SIDING); // garage front
  fill(15, 1, zgw, 15, cy, zg, SIDING); // garage side
  fill(30, 1, zf, 53, cy, zf, SIDING); fill(30, 1, zp, 30, cy, zf, SIDING); // bedroom wing front
  fill(16, 1, zp, 29, cy, zp, BIRCH); // porch wall
  fill(1, yc, 1, 52, yc, zf - 1, 'birch_planks'); fill(1, yc, zf, 30, yc, zg - 1, 'birch_planks'); // ceiling

  // Garage doors with clipped top corners.
  for (const x of [1, 9]) {
    fill(x, 1, zg, x + 5, 4, zg, BIRCH); fill(x, 5, zg, x + 5, 5, zg, TRIM);
    set(x, 4, zg, 'quartz_stairs[facing=west,half=top,shape=straight]'); set(x + 5, 4, zg, 'quartz_stairs[facing=east,half=top,shape=straight]');
    set(x, 4, zg - 1, BIRCH); set(x + 5, 4, zg - 1, BIRCH); // backs the notch under each stair
  }
  fill(7, 6, zg, 8, 6, zg, 'sea_lantern');

  // Porch: brick floor, step, post, beam, picture window, front door, two rocking chairs.
  fill(16, 1, zp + 1, 29, 1, zg, 'bricks');
  fill(25, 1, zg + 1, 27, 1, zg + 1, 'smooth_stone_slab[type=bottom]');
  fill(29, 2, zg, 29, cy - 1, zg, 'pale_oak_fence');
  fill(16, cy, zg, 29, cy, zg, 'birch_slab[type=top]');
  set(16, cy, zg, 'birch_stairs[facing=west,half=top,shape=straight]'); set(29, cy, zg, BIRCH); set(28, cy, zg, 'birch_stairs[facing=east,half=top,shape=straight]');
  fill(17, 3, zp, 22, 5, zp, GLASS);
  for (let x = 17; x <= 22; x++) set(x, 2, zp + 1, 'dark_oak_trapdoor[facing=south,half=top,open=false]');
  fill(25, 2, zp, 27, 5, zp, TRIM);
  set(26, 2, zp, 'spruce_door[facing=north,half=lower,hinge=left,open=false]'); set(26, 3, zp, 'spruce_door[facing=north,half=upper,hinge=left,open=false]');
  set(23, cy, zp + 2, 'lantern[hanging=true]');
  for (const x of [18, 21]) set(x, 2, zp + 3, 'spruce_stairs[facing=north,half=bottom,shape=straight]');

  // Windows. Front ones have dark shutters.
  const frontWindow = (a, b) => {
    fill(a, 3, zf, b, 5, zf, GLASS);
    for (const x of [a - 1, b + 1]) for (const y of [3, 4, 5]) set(x, y, zf + 1, 'dark_oak_trapdoor[facing=south,half=bottom,open=true]');
  };
  frontWindow(35, 40); frontWindow(47, 49);
  // Back, east to west: master bedroom, hall bath, red room in the bump-out, kitchen.
  fill(48, 3, 1, 50, 5, 1, GLASS); fill(38, 4, 1, 40, 5, 1, GLASS);
  fill(32, 2, 0, 34, 5, 0, GLASS); fill(20, 3, 1, 22, 5, 1, GLASS);
  // Sliders: kitchen to the backyard, fireplace room to the deck. The middle two are doors, so they open.
  for (const x of [25, 6]) {
    fill(x, 2, 1, x + 3, 5, 1, GLASS);
    for (const [i, hinge] of [[1, 'right'], [2, 'left']]) for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(x + i, y, 1, `birch_door[facing=south,half=${half},hinge=${hinge},open=false]`);
  }
  fill(53, 3, 7, 53, 5, 9, GLASS); fill(0, 3, zgw + 6, 0, 5, zgw + 8, GLASS); // ends: master bedroom, garage

  // ---------- rooms ----------
  // Walls stand on the floor (y=1) and stop under the ceiling.
  const wall = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, cy, z2, WALL);
  const open = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, 4, z2, 'air'); // wide doorway, 3 tall
  const door = (x, z, facing) => { for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(x, y, z, `birch_door[facing=${facing},half=${half},hinge=left,open=false]`); };
  fill(30, 2, 1, 36, cy, 1, 'air'); fill(30, 1, 1, 36, 1, 1, 'spruce_planks'); // the bump-out opens into the red room
  wall(1, zgw, 15, zgw); door(14, zgw, 'south'); // garage, with the door from the laundry
  wall(12, 2, 12, zgw - 1); wall(16, 2, 16, zgw - 1); open(12, 6, 12, 7); open(16, 6, 16, 7); // half bath, passage, laundry
  wall(13, 5, 15, 5); wall(13, 8, 15, 8); door(14, 5, 'north'); door(14, 8, 'south');
  wall(17, zk, 28, zk); open(19, zk, 21, zk); open(24, zk, 25, zk); // kitchen, to the dining room and the foyer
  wall(29, 2, 29, zb); wall(23, zk + 1, 23, zp - 1); open(23, zk + 2, 23, zk + 4); // kitchen / red room; dining / foyer
  wall(29, zb, 48, zb); wall(48, zb + 1, 48, zb + 2); wall(30, zh, 52, zh); wall(30, zh + 1, 30, zp - 1); open(30, zh + 2, 30, zh + 4); // hall; living from the foyer
  wall(45, zh + 1, 45, zf - 1); door(47, zh, 'south'); // spare
  wall(37, 2, 37, zb - 1); wall(41, 2, 41, zb - 1); wall(45, 2, 45, zb - 1); wall(42, 7, 44, 7); // red room, hall bath, master bath over walk-in
  door(33, zb, 'north'); door(39, zb, 'north'); door(47, zb, 'north'); door(45, 4, 'west'); door(45, zb - 2, 'west');
  // Basement door in the kitchen: the stairs run east, down under the boiler room.
  wall(26, zb - 2, 28, zb - 2); wall(26, zb - 1, 26, zb); door(26, zb - 1, 'east'); fill(27, 1, zb - 1, 28, 1, zb, 'air');
  // Fireplace on the end wall. The chimney runs straight up from it.
  fill(0, 1, fc - 1, 1, cy, fc + 2, 'bricks'); fill(1, 2, fc, 1, 3, fc + 1, 'air');
  for (const z of [fc, fc + 1]) set(1, 2, z, 'campfire[facing=east,lit=true,signal_fire=false,waterlogged=false]');
  // Line the outer walls inside with the room color, except the garage and around windows and doors (they get a deep sill).
  const lining = [];
  for (let x = 1; x <= 52; x++) for (let z = 1; z <= zf - 1; z++) {
    if ((x <= 14 && z >= zgw) || (x >= 16 && x <= 29 && z >= zp)) continue;
    for (let y = 2; y <= cy; y++) if (at(x, y, z) === 'air' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ex, ez]) => at(x + ex, y, z + ez) === SIDING)) lining.push([x, y, z]);
  }
  for (const [x, y, z] of lining) set(x, y, z, WALL);
  // Carpet in the red room (back) and the spare (front).
  for (const [a, b, c, d] of [[30, 2, 36, zb - 1], [46, zh + 1, 51, zf - 2]]) for (let x = a; x <= c; x++) for (let z = b; z <= d; z++) if (at(x, 2, z) === 'air') set(x, 2, z, 'light_gray_carpet');

  // ---------- roof ----------
  // Low pitch: half a block per row. Even rows are slabs, odd rows full blocks, so there are no gaps.
  const ry = (z, a, b) => yc + (Math.min(z - a, b - z) >> 1);
  const roof = (xa, xb, eaveBack, eaveFront) => {
    for (let z = eaveBack; z <= eaveFront; z++) fill(xa, ry(z, eaveBack, eaveFront), z, xb, ry(z, eaveBack, eaveFront), z, Math.min(z - eaveBack, eaveFront - z) % 2 ? ROOF : ROOF_SLAB);
    for (const z of [eaveBack, eaveFront]) fill(xa, cy, z, xb, cy, z, 'smooth_quartz_slab[type=top]');
  };
  const gable = (x, eaveBack, eaveFront) => {
    for (let z = eaveBack + 1; z < eaveFront; z++) for (let y = yc; y < ry(z, eaveBack, eaveFront); y++) set(x, y, z, SIDING);
  };
  gable(0, -1, zg + 1); gable(53, -1, zf + 1);
  roof(30, 54, -1, zf + 1); roof(-1, 30, -1, zg + 1);
  // The main roof sits higher than the wing in front of its ridge, so close the strip under its edge.
  for (let z = 0; z <= zf; z++) for (let y = ry(z, -1, zf + 1); y < ry(z, -1, zg + 1); y++) set(30, y, z, ROOF);
  // Fireplace chimney on the end wall; the tall stack on the back slope is a vent, with nothing under it.
  const chim = ry(fc + 2, -1, zg + 1) + 3, vent = ry(Math.floor(zg / 2), -1, zg + 1) + 3;
  fill(0, yc, fc - 1, 1, chim, fc + 2, 'bricks'); fill(0, chim + 1, fc - 1, 1, chim + 1, fc + 2, 'polished_blackstone_slab[type=bottom]');
  fill(30, yc + 1, 6, 32, vent, 7, 'bricks'); fill(30, vent + 1, 6, 32, vent + 1, 7, 'polished_blackstone_slab[type=bottom]');
  // Skylights on the back slope: two over the kitchen, one over the hall bath. Each has a white shaft down through the attic.
  for (const [a, b] of [[18, 20], [22, 24], [39, 40]]) {
    fill(a, yc + 3, 6, b, yc + 3, 6, 'light_blue_stained_glass'); fill(a, yc, 6, b, yc + 2, 6, 'air');
    fill(a - 1, yc + 1, 5, b + 1, yc + 2, 5, 'smooth_quartz'); fill(a - 1, yc + 1, 7, b + 1, yc + 3, 7, 'smooth_quartz');
    fill(a - 1, yc + 1, 6, a - 1, yc + 2, 6, 'smooth_quartz'); fill(b + 1, yc + 1, 6, b + 1, yc + 2, 6, 'smooth_quartz');
  }
  // Downspouts.
  fill(-1, 1, zg + 1, -1, cy - 1, zg + 1, 'pale_oak_fence'); fill(54, 1, zf + 1, 54, cy - 1, zf + 1, 'pale_oak_fence'); fill(54, 1, -1, 54, cy - 1, -1, 'pale_oak_fence');

  dz = L.dz;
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

  dz = 0;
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
  dz = L.dz; shed(-18, 20, 11, 7, { door: 2, windows: [6, 7, 8], roofBlock: (x, z) => rnd(x, 9, z) < 0.35 ? 'mossy_cobblestone' : 'spruce' }); dz = 0;
  shed(2, -33, 13, 7, { door: 5, windows: [2, 3, 9, 10], roofBlock: () => 'cobbled_deepslate' });
  bush(3, -25, 1, 1, 'dark_oak'); bush(14, -25, 1, 1, 'dark_oak');
  // Trash and recycling bins by the first shed.
  dz = L.dz; for (const [x, lid] of [[-6, 'light_blue'], [-5, 'black']]) { set(x, 1, 22, 'blue_concrete'); set(x, 2, 22, `${lid}_carpet`); } dz = 0;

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
  dz = L.dz; fill(55, 1, 12, X1, 1, 12, 'iron_bars'); dz = 0;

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
  // The big pine beside the driveway, and wild edges along the front of the lot.
  dz = L.dz;
  fill(-11, 1, 41, -11, 29, 41, 'spruce_log[axis=y]');
  for (let y = 7; y <= 32; y++) disc(-11, y, 41, Math.max(y > 30 ? 0 : 1, (33 - y) / 3.4 - (y % 2 ? 1.4 : 0)), leaf('spruce'), y > 26 ? 0 : 0.1);
  for (let z = 33; z <= Z1 - dz; z++) for (let x = X1 - 3; x <= X1; x++) if (rnd(x, 7, z) < 0.45 && !has(x, 1, z)) set(x, 1, z, rnd(x, 8, z) < 0.5 ? 'fern' : 'short_grass');
  dz = 0;

  basement();
  if (furnished) furnish();
  connect(m);
  return m;

  // ---------- furniture (Interior versions only), laid out from the photos of the real house ----------
  function furnish() {
    const st = (b, f, half = 'bottom', shape = 'straight') => `${b}_stairs[facing=${f},half=${half},shape=${shape}]`;
    const td = (b, f, open = true, half = 'bottom') => `${b}_trapdoor[facing=${f},half=${half},open=${open}]`;
    const bed = (x, z, f, color = S.bed) => { const d = { north: [0, 1], south: [0, -1], east: [-1, 0], west: [1, 0] }[f]; set(x, 2, z, `${color}_bed[facing=${f},occupied=false,part=head]`); set(x + d[0], 2, z + d[1], `${color}_bed[facing=${f},occupied=false,part=foot]`); };
    const door2 = (x, y, z, b, f, hinge = 'left') => { set(x, y, z, `${b}_door[facing=${f},half=lower,hinge=${hinge},open=false]`); set(x, y + 1, z, `${b}_door[facing=${f},half=upper,hinge=${hinge},open=false]`); };
    const banner = (x, y, z, f, c) => set(x, y, z, `${c}_wall_banner[facing=${f}]`);
    const hook = (x, y, z, f) => set(x, y, z, `tripwire_hook[attached=false,facing=${f},powered=false]`);
    const lamp = (x, y, z) => set(x, y, z, 'lantern[hanging=false]');
    const carpet = (x1, z1, x2, z2, b) => { for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) if (['air', 'light_gray_carpet'].includes(at(x, 2, z))) set(x, 2, z, b); };
    // Room light: a ceiling fan with a light (home and cozy) or a flush light in the ceiling (modern).
    const light = (x, z) => {
      if (!S.fans) { set(x, yc, z, 'sea_lantern'); return; }
      set(x, cy, z, 'lantern[hanging=true]');
      for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + ex, cy, z + ez, td(S.blade, 'north', false, 'top'));
    };
    // Crown molding: upside-down stairs along every wall of a room, just under the ceiling.
    const crown = (x1, z1, x2, z2) => {
      if (!S.crown) return;
      for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) {
        if (at(x, cy, z) !== 'air') continue;
        for (const [ex, ez, f] of [[0, -1, 'north'], [0, 1, 'south'], [-1, 0, 'west'], [1, 0, 'east']]) {
          const w = at(x + ex, cy, z + ez);
          if (w !== 'air' && !w.includes('glass') && !w.includes('stairs')) { set(x, cy, z, st(S.crown, f, 'top')); break; }
        }
      }
    };
    const CAB = S.cab, TOP = S.counter, APP = S.appliance, cozy = style === 'cozy', modern = style === 'modern';

    // Kitchen (x17..28, z3..zb): cabinets along the back wall with the stove, sink under the window and dishwasher,
    // a short return on the side wall, tall pantry by the slider, fridge and coffee counter on the far wall,
    // an island with stools (a peninsula in the real house), pendants over it.
    fill(17, 2, 3, 23, 2, 3, CAB); fill(17, 2, 4, 17, 2, 5, CAB); fill(17, 3, 3, 23, 3, 3, TOP); fill(17, 3, 4, 17, 3, 5, TOP);
    if (cozy) for (let x = 17; x <= 24; x++) if (at(x, 3, 2) === WALL.replace(/\[.*/, '')) fill(x, 3, 2, x, 4, 2, 'bricks');
    set(18, 2, 3, APP); set(18, 3, 3, 'black_carpet'); set(18, 2, 4, td('iron', 'south')); set(18, 5, 3, APP); // stove and microwave
    set(21, 2, 3, 'water_cauldron[level=3]'); set(21, 3, 3, 'air'); set(22, 2, 3, APP); set(22, 3, 3, TOP); // sink, dishwasher
    for (const x of [17, 19, 23]) set(x, 5, 3, x === 19 && !modern && !cozy ? 'white_stained_glass' : CAB);
    set(17, 5, 4, CAB); set(17, 5, 5, CAB);
    fill(24, 2, 3, 24, 5, 3, CAB); // pantry
    const iz = zb - 3;
    fill(19, 2, iz, 23, 2, iz, CAB); fill(19, 3, iz, 23, 3, iz, TOP);
    for (const x of [20, 22]) set(x, cy, iz, 'lantern[hanging=true]');
    for (const x of [20, 21, 22]) { set(x, 2, iz + 1, modern ? 'dark_oak_fence' : 'birch_fence'); set(x, 3, iz + 1, modern ? 'black_carpet' : 'white_carpet'); }
    fill(28, 2, 5, 28, 3, 5, APP); fill(28, 4, 5, 28, 5, 5, CAB); hook(27, 3, 5, 'west'); // fridge
    for (let z = 6; z <= zb - 3; z++) { set(28, 2, z, CAB); set(28, 3, z, TOP); set(28, 5, z, CAB); }
    set(28, 3, 6, 'brewing_stand');
    light(26, 6);
    // Dining room (x17..22): hutches and a sideboard on the side wall, table with six or more chairs, chandelier.
    const t0 = zk + 4, t1 = zp - 4, dm = mid(t0, t1);
    fill(20, 2, t0, 21, 2, t1, S.table); if (S.cloth) fill(20, 3, t0, 21, 3, t1, S.cloth);
    for (let z = t0 + 1; z <= t1 - 1; z++) { set(19, 2, z, st(S.dining, 'west')); set(22, 2, z, st(S.dining, 'east')); }
    for (const z of [zk + 2, zk + 3, zp - 3, zp - 2]) { set(17, 2, z, `${S.hutch}_planks`); fill(17, 3, z, 17, 4, z, 'glass'); set(17, 5, z, `${S.hutch}_slab[type=bottom]`); set(18, 2, z, td(S.hutch, 'east')); }
    for (let z = zk + 5; z <= zp - 5; z++) { set(17, 2, z, `${S.hutch}_planks`); set(18, 2, z, td(S.hutch, 'east')); }
    set(17, 3, zk + 5, 'white_candle[candles=3,lit=false,waterlogged=false]');
    if (S.fans) { set(20, yc, dm, 'chiseled_quartz_block'); set(20, cy, dm, 'chain[axis=y]'); set(20, cy - 1, dm, 'lantern[hanging=true]'); } else set(20, yc, dm, 'sea_lantern');
    // Foyer: stained-glass pendant, dark wood coat closet, bench with a cushion, coat hooks, mat.
    const fm = mid(zk + 1, zp - 1);
    set(26, yc, fm, 'glowstone'); set(26, cy, fm, modern ? 'white_stained_glass' : 'orange_stained_glass');
    door2(24, 2, zp - 2, 'spruce', 'east'); fill(29, 2, zp - 5, 29, 2, zp - 4, 'dark_oak_slab[type=top]'); fill(29, 3, zp - 5, 29, 3, zp - 4, 'light_gray_carpet');
    hook(29, 4, zp - 3, 'west'); hook(29, 4, zp - 2, 'west'); set(26, 2, zp - 1, 'gray_carpet');
    // Living room (x31..44): L sectional with a chaise against the back and side walls, ottoman, side table and lamp,
    // two armchairs and a footstool by the window, floor lamp, the tree, Genny's bed and toy basket.
    const l0 = zh + 1, l1 = zf - 2, lm = mid(l0, l1);
    carpet(33, l0 + 2, 42, l1 - 2, S.rug);
    fill(37, 2, l0, 43, 2, l0, st(S.sofa, 'north')); set(44, 2, l0, st(S.sofa, 'north', 'bottom', 'inner_right')); fill(44, 2, l0 + 1, 44, 2, l0 + 4, st(S.sofa, 'east'));
    set(36, 2, l0, td(modern ? 'iron' : 'spruce', 'west')); set(44, 2, l0 + 5, td(modern ? 'iron' : 'spruce', 'south'));
    if (modern) { fill(39, 2, lm, 41, 2, lm, 'dark_oak_slab[type=top]'); } else { fill(40, 2, l0 + 4, 41, 2, l0 + 4, 'gray_wool'); set(40, 3, l0 + 4, 'white_carpet'); }
    set(35, 2, l0, 'spruce_slab[type=top]'); lamp(35, 3, l0);
    for (const x of [36, 38]) set(x, 2, l1, st(S.armchair, 'south')); set(37, 2, l1 - 1, 'birch_fence'); set(37, 3, l1 - 1, 'white_carpet');
    fill(44, 2, l1, 44, 3, l1, 'spruce_fence'); lamp(44, 4, l1);
    const needles = 'spruce_leaves[distance=7,persistent=true]', tz = l1 - 1;
    fill(31, 2, tz - 1, 33, 2, tz + 1, 'red_carpet'); fill(31, 3, tz - 1, 33, 4, tz + 1, needles); fill(32, 2, tz, 32, 4, tz, 'spruce_log[axis=y]');
    for (const [ex, ez] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) set(32 + ex, 5, tz + ez, needles);
    if (cy > 6) set(32, 6, tz, needles);
    set(32, cy, tz, 'glowstone'); set(31, 3, tz - 1, 'shroomlight'); set(33, 4, tz + 1, 'glowstone'); set(33, 3, tz - 1, 'sea_lantern'); set(31, 4, tz + 1, 'shroomlight');
    fill(32, 2, l0, 33, 2, l0, 'brown_carpet'); set(34, 2, l0, 'composter[level=0]');
    if (cozy) for (let z = l0 + 5; z <= tz - 3; z++) fill(31, 2, z, 31, 4, z, 'bookshelf');
    if (cozy) { set(44, 2, l0 + 6, 'potted_fern'); }
    light(38, lm);
    // Fireplace room (x2..11): brick surround with glass doors, raised hearth, mantel with candles and a plant,
    // sofa facing the fire with arms, end table and lamp, floor lamp, rug, piano with bench and the orange amp,
    // rocking chair, Genny's crate, ceiling fan.
    fill(2, 2, fc, 2, 3, fc + 1, 'glass_pane'); for (const z of [fc - 1, fc + 2]) fill(2, 2, z, 2, 3, z, 'bricks');
    fill(3, 2, fc - 1, 3, 2, fc + 2, 'brick_slab[type=bottom]'); fill(2, 4, fc - 1, 2, 4, fc + 2, 'spruce_slab[type=top]');
    set(2, 5, fc - 1, 'white_candle[candles=2,lit=false,waterlogged=false]'); set(2, 5, fc + 2, 'potted_azalea_bush');
    const fz = zgw - 1;
    carpet(4, fc - 1, 9, fz - 2, modern ? 'gray_carpet' : cozy ? 'red_carpet' : 'light_gray_carpet');
    fill(4, 2, fz, 8, 2, fz, st(S.fireSofa, 'south')); set(3, 2, fz, td(modern ? 'iron' : 'birch', 'west')); set(9, 2, fz, td(modern ? 'iron' : 'birch', 'east'));
    set(10, 2, fz, 'spruce_slab[type=top]'); lamp(10, 3, fz);
    fill(2, 2, fz - 1, 2, 3, fz - 1, 'spruce_fence'); lamp(2, 4, fz - 1);
    fill(2, 2, 3, 4, 2, 3, 'polished_blackstone_slab[type=top]'); fill(2, 3, 3, 4, 3, 3, 'white_carpet'); set(3, 2, 4, 'polished_blackstone_slab[type=bottom]'); set(5, 2, 3, 'orange_terracotta');
    set(10, 2, fc + 2, st(cozy ? 'oak' : 'spruce', 'east'));
    fill(10, 2, 3, 11, 2, 4, 'iron_bars'); fill(10, 3, 3, 11, 3, 4, td('iron', 'north', false));
    if (cozy) fill(11, 2, fc + 4, 11, 4, fz - 2, 'bookshelf');
    light(7, fc + 1);
    // Half bath and laundry.
    set(13, 2, 3, 'oak_planks'); set(13, 3, 3, 'white_carpet'); set(15, 2, 3, st('quartz', 'north')); set(14, yc, 4, 'glowstone');
    fill(13, 2, zgw - 2, 13, 2, zgw - 1, 'smooth_quartz'); fill(13, 4, zgw - 2, 13, 4, zgw - 1, 'birch_slab[type=top]'); set(15, 2, zgw - 1, 'composter[level=0]');
    // Hall lights.
    set(34, yc, zb + 1, 'glowstone'); set(42, yc, zb + 2, 'glowstone');
    // Red room (x30..36, z2..zb-1): bed under the tall window with a slatted headboard, nightstand and lamp,
    // ladder bookshelf with a plant, desk with a wide monitor and chair, plants, red-orange light.
    bed(32, 2, 'north'); bed(33, 2, 'north'); fill(32, 3, 2, 33, 3, 2, 'birch_fence');
    set(31, 2, 2, 'smooth_quartz'); lamp(31, 3, 2); fill(34, 2, 2, 34, 3, 2, 'bookshelf'); set(34, 4, 2, 'potted_fern');
    fill(30, 2, 5, 30, 2, 6, 'dark_oak_slab[type=top]'); set(30, 2, 7, 'dark_oak_planks'); fill(30, 3, 5, 30, 3, 6, 'black_stained_glass'); set(31, 2, 6, st('quartz', 'east'));
    set(36, 2, zb - 1, 'azalea'); set(36, 2, zb - 2, 'flowering_azalea');
    set(33, yc, mid(2, zb - 1), 'shroomlight'); if (S.fans) light(33, mid(2, zb - 1));
    // Spare (x46..51): upholstered bed against the front wall, corner desk under the window, two dressers,
    // bifold closet, curtains, fan.
    const s0 = zh + 1, s1 = zf - 2;
    bed(50, s1, 'south', 'light_gray'); bed(51, s1, 'south', 'light_gray'); fill(50, 3, s1, 51, 3, s1, 'gray_wool');
    fill(46, 2, s1, 47, 2, s1, 'birch_slab[type=top]'); set(46, 2, s1 - 1, 'birch_slab[type=top]'); set(46, 3, s1, 'black_stained_glass');
    fill(46, 2, s0 + 2, 46, 2, s0 + 3, 'polished_blackstone'); fill(51, 2, s0, 51, 3, s0, 'spruce_planks');
    door2(48, 2, s0, 'birch', 'south', 'left'); door2(49, 2, s0, 'birch', 'south', 'right');
    banner(46, 5, s1, 'north', 'light_blue'); banner(50, 5, s1, 'north', 'light_blue');
    light(48, mid(s0, s1));
    // Master (x46..51, z3..zb-1, nook to zb+2): king bed with a tall headboard, nightstand and lamp, rug,
    // floor-length curtains on both windows, long bifold closet in the nook, fan.
    bed(51, 4, 'east'); bed(51, 5, 'east'); fill(51, 3, 4, 51, 4, 5, td(modern ? 'dark_oak' : 'birch', 'west'));
    set(51, 2, 3, 'dark_oak_planks'); lamp(51, 3, 3);
    carpet(47, 3, 49, 6, modern ? 'gray_carpet' : 'light_gray_carpet'); carpet(50, 3, 50, 3, 'light_gray_carpet'); carpet(50, 6, 50, 6, 'light_gray_carpet');
    for (const y of [3, 5]) banner(47, y, 3, 'south', modern ? 'gray' : 'light_gray');
    for (const z of [6, 10]) if (z <= zb - 1) for (const y of [3, 5]) banner(51, y, z, 'west', modern ? 'gray' : 'light_gray');
    for (let x = 49; x <= 51; x++) door2(x, 2, zb + 2, 'birch', 'north', x % 2 ? 'left' : 'right');
    light(48, 7);
    // Walk-in closet: drawers with a marble top, clothes on a rod.
    fill(42, 2, zb - 1, 43, 2, zb - 1, 'quartz_bricks'); fill(42, 3, zb - 1, 43, 3, zb - 1, 'white_carpet');
    fill(42, 5, 8, 42, 5, zb - 2, 'chain[axis=z]');
    for (let z = 8; z <= zb - 2; z++) { set(42, 4, z, ['blue_wool', 'green_wool', 'gray_wool', 'red_wool'][z % 4]); set(42, 3, z, ['black_wool', 'cyan_wool', 'white_wool'][z % 3]); }
    // Master bath: corner shower behind frosted glass, toilet with a cabinet above, pedestal sink, mirror cabinet.
    set(43, 2, 3, 'white_stained_glass_pane'); set(42, 2, 4, 'white_stained_glass_pane'); fill(43, 3, 3, 43, 4, 3, 'white_stained_glass_pane'); fill(42, 3, 4, 42, 4, 4, 'white_stained_glass_pane');
    set(42, 1, 3, 'smooth_quartz'); hook(42, 4, 3, 'east');
    set(42, 2, 6, st('quartz', 'west')); set(42, 5, 6, 'quartz_bricks'); set(44, 2, 6, 'smooth_quartz_slab[type=top]'); set(44, 4, 6, 'quartz_bricks'); set(43, yc, 5, 'glowstone');
    // Hall bath: tub under the skylight with a shower rod, toilet, vanity with a white top.
    fill(38, 2, 3, 40, 2, 4, 'water_cauldron[level=3]'); fill(38, 5, 5, 40, 5, 5, 'chain[axis=x]');
    set(40, 2, zb - 4, st('quartz', 'east')); set(40, 2, zb - 2, 'spruce_planks'); set(40, 3, zb - 2, 'white_carpet'); set(39, yc, zb - 3, 'glowstone');
    // Crown molding in the main rooms.
    crown(17, 3, 25, zb); crown(25, 3, 28, zb - 3); crown(17, zk + 1, 22, zp - 1); crown(31, zh + 1, 44, zf - 2); crown(2, 3, 11, zgw - 1); crown(13, 3, 15, 4);
  }

  // ---------- basement ----------
  // Under everything but the garage and porch. Open room with a boxed beam and columns, gaming nook and boiler room
  // along the back, storage under the fireplace room. Walls y=-4 to -1, white ceiling at y=0.
  function basement() {
    const inside = (x, z) => z >= 2 && ((x >= 1 && x <= 52 && z <= zgw - 1) || (x >= 16 && x <= 52 && z <= zp - 1) || (x >= 30 && x <= 52 && z <= zf - 1));
    const storage = (x, z) => x >= 1 && x <= 11 && z <= zgw - 1;
    for (let x = 0; x <= 53; x++) for (let z = 1; z <= zf; z++) {
      if (inside(x, z)) {
        set(x, -5, z, storage(x, z) || (x >= 22 && x <= 31 && z <= zb) ? 'smooth_stone' : S.baseFloor);
        fill(x, -4, z, x, -1, z, 'air');
        set(x, 0, z, storage(x, z) ? (z % 2 ? 'air' : 'stripped_spruce_log[axis=x]') : 'smooth_quartz');
      } else if ([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([ex, ez]) => inside(x + ex, z + ez))) {
        const raw = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([ex, ez]) => !inside(x + ex, z + ez) || storage(x + ex, z + ez));
        fill(x, -5, z, x, 0, z, raw ? 'stone_bricks' : GREEN);
      }
    }
    const bwall = (x1, z1, x2, z2, b = GREEN) => fill(x1, -4, z1, x2, 0, z2, b);
    const bdoor = (x, z, facing) => { for (const [y, half] of [[-4, 'lower'], [-3, 'upper']]) set(x, y, z, `birch_door[facing=${facing},half=${half},hinge=left,open=false]`); };
    // Storage, opening off the gaming nook, with lights on the joists.
    bwall(12, 2, 12, zgw - 1); bdoor(12, 7, 'east');
    for (const [x, z] of [[4, 4], [8, 4], [4, zgw - 3 - (zgw - 3) % 2], [8, zgw - 3 - (zgw - 3) % 2]]) set(x, -1, z, 'lantern[hanging=true]');
    // Gaming nook, open to the gym.
    bwall(21, 2, 21, zb + 1);
    // Boiler room, with the stairs boxed in along its front. White wall on the bar side.
    bwall(22, zb + 1, 32, zb + 1, 'smooth_quartz'); bwall(32, 2, 32, zb - 2); bdoor(32, 6, 'east'); bwall(27, zb - 2, 31, zb - 2, 'smooth_quartz');
    set(23, -4, 4, 'blast_furnace[facing=east,lit=false]'); set(23, -3, 4, 'iron_block'); set(24, -4, 2, 'cauldron');
    for (let i = 0; i < 5; i++) {
      const x = 27 + i, y = -i;
      fill(x, y, zb - 1, x, y, zb, 'dark_oak_stairs[facing=west,half=bottom,shape=straight]');
      if (y > -4) fill(x, -4, zb - 1, x, y - 1, zb, 'smooth_quartz');
      if (x > 27) fill(x, y + 1, zb - 1, x, 0, zb, 'air');
    }
    // Boxed beam with columns; the bar sits between the first two, on the front of the boiler room.
    fill(21, -1, zb + 2, 52, -1, zb + 2, 'smooth_quartz');
    for (const x of [22, 30, 35, 41, 47]) fill(x, -4, zb + 2, x, -2, zb + 2, 'quartz_pillar[axis=y]');
    fill(23, -4, zb + 2, 24, -4, zb + 2, 'iron_block'); fill(25, -4, zb + 2, 29, -4, zb + 2, 'quartz_bricks');
    if (furnished) {
      const st = (b, f, half = 'bottom') => `${b}_stairs[facing=${f},half=${half},shape=straight]`;
      const td = (b, f, open = true, half = 'bottom') => `${b}_trapdoor[facing=${f},half=${half},open=${open}]`;
      const sofaWood = style === 'modern' ? 'polished_deepslate' : 'spruce', sz = zb - 3;
      // Storage: wood shelving with bins along the back wall, black wire rack on the end wall, workbench with tools.
      fill(2, -4, 2, 10, -4, 2, 'spruce_slab[type=top]'); fill(2, -3, 2, 10, -3, 2, 'barrel[facing=up,open=false]');
      fill(2, -2, 2, 10, -2, 2, 'spruce_slab[type=top]'); fill(2, -1, 2, 10, -1, 2, 'barrel[facing=up,open=false]');
      fill(1, -4, 4, 1, -4, zgw - 4, td('iron', 'north', false, 'top')); fill(1, -3, 4, 1, -3, zgw - 4, 'barrel[facing=up,open=false]'); fill(1, -2, 4, 1, -2, zgw - 4, td('iron', 'north', false, 'top'));
      fill(3, -4, zgw - 1, 8, -4, zgw - 1, 'spruce_slab[type=top]'); set(4, -4, zgw - 1, 'crafting_table'); set(5, -4, zgw - 1, 'smithing_table');
      set(6, -4, zgw - 1, 'stonecutter[facing=north]'); set(7, -4, zgw - 1, 'grindstone[face=floor,facing=north]');
      // Gaming nook: L-desk, three monitors, PC tower, gaming chair, the snow golem.
      fill(15, -4, 2, 16, -4, 2, 'smooth_quartz_slab[type=top]'); fill(17, -4, 2, 19, -4, 2, 'polished_blackstone_slab[type=top]'); fill(20, -4, 2, 20, -4, 4, 'polished_blackstone_slab[type=top]');
      for (const [x, z] of [[16, 2], [17, 2], [20, 3]]) set(x, -3, z, 'black_stained_glass');
      set(14, -4, 2, 'tinted_glass'); set(17, -4, 3, st('polished_blackstone', 'south'));
      set(14, -4, zb, 'snow_block'); set(14, -3, zb, 'snow_block'); set(14, -2, zb, 'carved_pumpkin[facing=east]');
      // Dartboard with open scoreboard doors, beside the stairs.
      set(34, -2, 2, 'target'); for (const x of [33, 35]) set(x, -2, 2, td('dark_oak', 'south'));
      // TV area: console with doors, TV and game console, rug, bean bag, recliner sofa facing the TV, loveseat on the side wall.
      fill(40, -4, 2, 44, -4, 2, 'dark_oak_planks'); fill(40, -4, 3, 44, -4, 3, td('dark_oak', 'south'));
      fill(41, -3, 2, 43, -2, 2, 'polished_blackstone'); set(44, -3, 2, 'quartz_pillar[axis=y]');
      fill(39, -4, 4, 48, -4, sz - 1, style === 'modern' ? 'gray_carpet' : 'white_carpet'); set(46, -4, 5, 'pink_wool');
      fill(39, -4, sz, 44, -4, sz, st(sofaWood, 'south')); set(38, -4, sz, td('spruce', 'west')); set(45, -4, sz, td('spruce', 'east'));
      fill(52, -4, 4, 52, -4, 5, st(sofaWood, 'east')); set(52, -4, 3, td('spruce', 'north')); set(52, -4, 6, td('spruce', 'south'));
      // Ping pong, game table with the holiday cloth and the board game shelf, gym.
      const pz = mid(zb + 4, zf - 2);
      fill(41, -4, pz - 1, 47, -4, pz + 1, 'smooth_stone_slab[type=top]'); fill(41, -3, pz - 1, 47, -3, pz + 1, 'gray_carpet'); fill(41, -3, pz, 47, -3, pz, 'white_carpet'); fill(44, -3, pz - 1, 44, -3, pz + 1, 'iron_bars');
      fill(33, -4, pz - 1, 36, -4, pz + 1, 'spruce_slab[type=top]');
      for (let x = 33; x <= 36; x++) for (let z = pz - 1; z <= pz + 1; z++) set(x, -3, z, ['red_carpet', 'green_carpet', 'white_carpet'][(x + z) % 3]);
      fill(31, -4, zf - 1, 32, -3, zf - 1, 'bookshelf'); fill(31, -2, zf - 1, 32, -2, zf - 1, 'smooth_quartz_slab[type=bottom]');
      fill(16, -4, zb + 4, 21, -4, zp - 2, 'black_carpet'); fill(17, -4, zb + 5, 17, -4, zp - 3, 'blue_carpet'); fill(20, -4, zb + 5, 20, -4, zp - 3, 'green_carpet');
      fill(16, -4, zb + 3, 17, -4, zb + 3, 'polished_blackstone_slab[type=top]'); fill(16, -3, zb + 3, 17, -3, zb + 3, 'chain[axis=x]');
      fill(16, -4, zp - 3, 16, -4, zp - 2, 'polished_blackstone_slab[type=bottom]'); set(21, -4, zb + 4, 'gray_wool'); set(21, -4, zb + 5, 'orange_terracotta');
      // Bar top, and the boiler with its flue, tank and copper pipes.
      fill(23, -3, zb + 2, 29, -3, zb + 2, 'smooth_quartz_slab[type=bottom]');
      fill(23, -4, 4, 23, -3, 4, 'light_blue_terracotta'); fill(23, -2, 4, 23, -1, 4, 'chain[axis=y]'); set(24, -2, 4, 'iron_block');
      fill(25, -4, 2, 25, -2, 2, 'lightning_rod[facing=up]'); fill(23, -1, 2, 25, -1, 2, 'lightning_rod[facing=east]');
    }
    // Recessed lights.
    for (const x of [16, 25, 36, 42, 48]) for (let z = 4; z <= zf - 2; z += 4) if (inside(x, z) && !storage(x, z) && at(x, 0, z) === 'smooth_quartz') set(x, 0, z, 'glowstone');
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
