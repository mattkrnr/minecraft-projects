// Suburban Home: a single-story blue-gray ranch modeled on Matt's house, at about 1.4 feet per block, with the
// front yard, driveway, deck, patio, two sheds and a finished basement. Furniture is optional (the Interior projects).
// The walls and floors are settings, so the same house comes in several versions to compare.
// World coords: x east, z south (the front faces south), y up. Back wall at z=0 to 1, lawn at y=0,
// house floor at y=1, rooms from y=2 up to the ceiling. Basement floor at y=-5, rooms at y=-4 to -1, ceiling at y=0.
// The garage floor is one block lower than the house, at y=0.
import { Model } from '../model.js';
import { blockInfo, baseId } from '../blocks.js';

// back: rows of the kitchen and back bedrooms; front: rows of the living room and spare; ceiling: y of the ceiling.
// All versions share the roomy layout (34 deep, 6-block ceilings); they differ in walls and floors.
const SIZE = { back: 14, front: 14, ceiling: 8 };
export const SUBURBAN_VERSIONS = {
  base: { ...SIZE, style: 'v1' },
  v1: { ...SIZE, style: 'v1' },
  v2: { ...SIZE, style: 'v2' },
  v3: { ...SIZE, style: 'v3' },
  v4: { ...SIZE, style: 'v4' },
};

// Every z position in the house comes from these few numbers. Kept in one place so the guide can use them too.
export function suburbanLayout({ back = 14, front = 14, ceiling = 8 } = {}) {
  const zb = back + 0, zk = zb + 1, zh = zb + 3, zf = zh + 1 + front, zp = zf - 3, zg = zf + 2, zgw = zb + 2;
  // zb: hall's back wall; zk: kitchen's front wall; zh: hall's front wall; zf: bedroom wing front wall;
  // zp: porch wall (front of the dining room and foyer); zg: garage front; zgw: wall between garage and fireplace room.
  // hc: middle of the fireplace and of the hallway that looks at it; mz: master bedroom's front wall.
  return {
    zb, zk, zh, zf, zp, zg, zgw, yc: ceiling, dz: zg - 20, hc: Math.floor((zgw + 2) / 2), mz: zb - 3,
    Z1: 64 + zg - 20, H: 41 + ceiling - 7,
  };
}

// Floor patterns: parquet squares and a two-tone checkerboard.
const parquet = (log) => (x, z) => `${log}[axis=${((x >> 1) + (z >> 1)) & 1 ? 'x' : 'z'}]`;
const checker = (a, b) => (x, z) => ((x + z) & 1 ? a : b);

// Same furniture in every version (warm wood, leather, red rugs); the walls and floors change.
const COZY = {
  cab: 'spruce', counter: 'oak_slab[type=bottom]', hutch: 'dark_oak', chair: 'spruce', table: 'dark_oak', blade: 'spruce', crown: 'spruce',
  leather: ['brown', 'spruce'], white: ['white', 'smooth_quartz'], base: 'green_terracotta', baseFloor: 'spruce_planks',
};
const STYLES = {
  // Calcite walls, honey oak floors, white tile.
  v1: { ...COZY, name: 'calcite walls, honey oak floors, white tile', wall: 'calcite', floor: 'oak_planks', tile: 'quartz_bricks', dark: 'dark_oak_planks' },
  // Warm plaster walls, dark walnut floors, light stone tile.
  v2: { ...COZY, name: 'warm plaster walls, dark walnut floors, light stone tile', wall: 'white_terracotta', floor: 'dark_oak_planks', tile: 'polished_diorite', dark: 'spruce_planks' },
  // Calcite walls, oak parquet, black and white checkerboard tile.
  v3: { ...COZY, name: 'calcite walls, oak parquet, black and white checkerboard tile', wall: 'calcite', floor: parquet('stripped_oak_log'), tile: checker('smooth_quartz', 'polished_deepslate'), dark: parquet('stripped_dark_oak_log') },
  // Warm plaster walls, pale whitewashed floors, gray stone tile.
  v4: { ...COZY, name: 'warm plaster walls, pale whitewashed floors, gray stone tile', wall: 'white_terracotta', floor: 'pale_oak_planks', tile: 'polished_andesite', dark: 'pale_oak_planks' },
};

const X0 = -20, X1 = 67, Z0 = -41, Y0 = -5;
const SIDING = 'clay', BIRCH = 'birch_planks', TRIM = 'smooth_quartz', ROOF = 'cobbled_deepslate', ROOF_SLAB = 'cobbled_deepslate_slab[type=bottom]', GLASS = 'gray_stained_glass_pane';
const MULCH = 'coarse_dirt';

export function buildSuburban({ furnished = false, back, front, ceiling, style = 'v1' } = {}) {
  const L = suburbanLayout({ back, front, ceiling }), S = STYLES[style];
  const { zb, zk, zh, zf, zp, zg, zgw, yc, hc, mz, Z1 } = L;
  const WALL = S.wall, GREEN = S.base;
  const m = new Model(X1 - X0 + 1, L.H, Z1 - Z0 + 1);
  const lone = new Set(); // fences that stand alone (stools, lamps): they don't join their neighbors
  let dz = 0; // the front yard moves forward with the front of the house
  const set = (x, y, z, b) => { z += dz; if (m.inBounds(x - X0, y - Y0, z - Z0)) m.set(x - X0, y - Y0, z - Z0, b); };
  const has = (x, y, z) => m.get(x - X0, y - Y0, z + dz - Z0) !== 0;
  const at = (x, y, z) => baseId(m.stateAt(x - X0, y - Y0, z - Z0) || 'minecraft:air');
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 - X0, y1 - Y0, z1 + dz - Z0, x2 - X0, y2 - Y0, z2 + dz - Z0, b);
  const paint = (x1, z1, x2, z2, b, y = 1) => { for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) set(x, y, z, typeof b === 'function' ? b(x, z) : b); };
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
    const t = i / 90, x = (1 - t) ** 2 * 15 + 2 * t * (1 - t) * 27 + t * t * 27, z = (1 - t) ** 2 * 30 + 2 * t * (1 - t) * 30 + t * t * 21;
    for (let dx = 0; dx < 3; dx++) for (let dz = 0; dz < 3; dz++) { const xx = Math.floor(x + dx), zz = Math.floor(z + dz); if (xx >= 16 && zz >= 21) set(xx, 0, zz, 'polished_andesite'); }
  }
  dz = 0;

  // ---------- house shell ----------
  const cy = yc - 1; // top row of air in a room
  fill(1, 1, 2, 52, 1, zf - 1, 'spruce_planks'); // subfloor, covered room by room below
  // Garage: concrete floor one block below the house, level with the driveway.
  fill(1, 1, zgw + 1, 14, 1, zf - 1, 'air'); fill(1, 0, zgw + 1, 14, 0, zg, 'smooth_stone');
  // Tile in the kitchen, foyer, hall and baths; wood in the living, dining and fireplace rooms and the master suite.
  for (const [a, b, c, d] of [[17, 2, 28, zb], [27, zk + 1, 29, zp - 1], [30, zb + 1, 47, zb + 2], [13, 2, 15, zgw - 1], [38, 2, 40, zb - 1], [49, mz + 1, 52, zb + 2]]) paint(a, b, c, d, S.tile);
  for (const [a, b, c, d] of [[1, 2, 11, zgw - 1], [16, zk + 1, 26, zp - 1], [31, zh + 1, 52, zf - 1]]) paint(a, b, c, d, S.floor);
  paint(42, 2, 52, mz - 1, S.dark); paint(42, mz, 48, zb - 1, S.dark);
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
  fill(27, 1, zg + 1, 29, 1, zg + 1, 'smooth_stone_slab[type=bottom]');
  fill(29, 2, zg, 29, cy - 1, zg, 'pale_oak_fence');
  fill(16, cy, zg, 29, cy, zg, 'birch_slab[type=top]');
  set(16, cy, zg, 'birch_stairs[facing=west,half=top,shape=straight]'); set(29, cy, zg, BIRCH); set(28, cy, zg, 'birch_stairs[facing=east,half=top,shape=straight]');
  fill(17, 3, zp, 22, 5, zp, GLASS);
  for (let x = 17; x <= 22; x++) set(x, 2, zp + 1, 'dark_oak_trapdoor[facing=south,half=top,open=false]');
  fill(27, 2, zp, 29, 5, zp, TRIM);
  set(28, 2, zp, 'spruce_door[facing=north,half=lower,hinge=left,open=false]'); set(28, 3, zp, 'spruce_door[facing=north,half=upper,hinge=left,open=false]');
  set(24, cy, zp + 2, 'lantern[hanging=true]');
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
  fill(53, 4, mz + 2, 53, 5, mz + 3, 'white_stained_glass_pane'); // frosted window in the master bath

  // ---------- rooms ----------
  // Walls stand on the floor (y=1) and stop under the ceiling.
  const wall = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, cy, z2, WALL);
  const open = (x1, z1, x2, z2) => fill(x1, 2, z1, x2, 4, z2, 'air'); // wide doorway, 3 tall
  const door = (x, z, facing, hinge = 'left', wood = 'birch') => { for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(x, y, z, `${wood}_door[facing=${facing},half=${half},hinge=${hinge},open=false]`); };
  // A row of closet doors with a wall above them, the way bifold closets look.
  const closet = (x1, z1, x2, z2, facing, wood = 'birch') => { fill(x1, 4, z1, x2, cy, z2, WALL); let i = 0; for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) door(x, z, facing, i++ % 2 ? 'right' : 'left', wood); };
  fill(30, 2, 1, 36, cy, 1, 'air'); fill(30, 1, 1, 36, 1, 1, 'spruce_planks'); // the bump-out opens into the red room
  // Garage: the door is in the fireplace room, with a step down to the garage floor.
  wall(1, zgw, 15, zgw); fill(1, 1, zgw, 14, 1, zgw, WALL); door(7, zgw, 'south'); set(7, 1, zgw + 1, 'stone_stairs[facing=north,half=bottom,shape=straight]');
  // Half bath, a three-wide hall that looks straight at the fireplace, and the laundry closet.
  wall(12, 2, 12, zgw - 1); wall(16, 2, 16, zgw - 1); open(12, hc - 1, 12, hc + 1); open(16, hc - 1, 16, hc + 1);
  wall(13, hc - 2, 15, hc - 2); wall(13, hc + 2, 15, hc + 2); door(14, hc - 2, 'north'); door(14, hc + 2, 'south');
  wall(17, zk, 28, zk); open(19, zk, 22, zk); // kitchen, open to the dining room
  wall(29, 2, 29, zb); wall(26, zk + 1, 26, zp - 1); open(26, zk + 7, 26, zk + 9); // kitchen / red room; dining / foyer
  wall(27, zk + 2, 29, zk + 2); closet(27, zk + 2, 28, zk + 2, 'south', 'spruce'); // dark wood coat closet in the foyer
  wall(29, zb, 48, zb); wall(48, zb + 1, 48, zb + 2); wall(30, zh, 52, zh); wall(30, zh + 1, 30, zp - 1); open(30, zh + 2, 30, zh + 4); // hall; living from the foyer
  wall(45, zh + 1, 45, zf - 1); door(46, zh, 'south'); // spare
  wall(47, zh + 1, 47, zh + 1); closet(48, zh + 2, 51, zh + 2, 'south'); // spare closet, half the length of the master's
  wall(37, 2, 37, zb - 1); wall(41, 2, 41, zb - 1); // red room | hall bath | master suite
  // Master suite: a square bedroom with a long closet on one side, a short hall past the walk-in to the bath.
  wall(42, mz, 52, mz); open(46, mz, 47, mz); wall(45, mz + 1, 45, zb - 1); wall(48, mz + 1, 48, zb - 1);
  wall(43, 3, 43, 3); wall(43, mz - 1, 43, mz - 1); closet(43, 4, 43, mz - 2, 'east');
  door(33, zb, 'north'); door(39, zb, 'north'); door(43, zb, 'north'); door(47, zb, 'north'); door(48, mz + 2, 'west');
  // Basement door in the kitchen: the stairs run east, down under the boiler room.
  wall(26, zb - 2, 28, zb - 2); wall(26, zb - 1, 26, zb); door(26, zb - 1, 'east'); fill(27, 1, zb - 1, 28, 1, zb, 'air');
  // Fireplace on the end wall, centered on the hall. The chimney runs straight up from it.
  fill(0, 1, hc - 2, 1, cy, hc + 2, 'bricks'); fill(1, 2, hc - 1, 1, 3, hc + 1, 'air');
  for (let z = hc - 1; z <= hc + 1; z++) set(1, 2, z, 'campfire[facing=east,lit=true,signal_fire=false,waterlogged=false]');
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
  const chim = ry(hc + 2, -1, zg + 1) + 3, vent = ry(Math.floor(zg / 2), -1, zg + 1) + 3;
  fill(0, yc, hc - 2, 1, chim, hc + 2, 'bricks'); fill(0, chim + 1, hc - 2, 1, chim + 1, hc + 2, 'polished_blackstone_slab[type=bottom]');
  fill(30, yc + 1, 6, 32, vent, 7, 'bricks'); fill(30, vent + 1, 6, 32, vent + 1, 7, 'polished_blackstone_slab[type=bottom]');
  // Skylights on the back slope: two over the kitchen, one over the hall bath's tub. Each has a white shaft down through the attic.
  // Near the back eave both roofs rise the same way, so one formula gives the roof height there.
  const roofY = (z) => yc + ((z + 1) >> 1);
  const skylight = (a, b, z) => {
    const g = roofY(z);
    fill(a, g, z, b, g, z, 'light_blue_stained_glass'); fill(a, yc, z, b, g - 1, z, 'air');
    for (const zz of [z - 1, z + 1]) fill(a - 1, yc + 1, zz, b + 1, roofY(zz) - 1, zz, 'smooth_quartz');
    for (const x of [a - 1, b + 1]) fill(x, yc + 1, z, x, g - 1, z, 'smooth_quartz');
  };
  skylight(18, 20, 6); skylight(22, 24, 6); skylight(38, 40, 4);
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
  connect(m, lone);
  return m;

  // ---------- furniture (Interior versions only) ----------
  // Laid out for the standard layout (14 back rows, 14 front rows, ceiling at y=8). Built from ideas Minecraft builders
  // use for furniture: two-deep sofas with stair seats and wool backs, upholstered headboards, trapdoor cabinet doors,
  // vessel sinks, plates made of pressure plates, banners as TVs, curtains, coats and art, candle chandeliers.
  function furnish() {
    furnishHelpers();
    const { st, td, slab, candle, potted, pot, books, bottles, hook, lever, button, banner, post, sofa, armchair, chair, rug, fan, lamp, plant, crown, LANTERN, HANG, PLATE, GOLD, D } = H;
    const CAB = `${S.cab}_planks`, TOP = S.counter, WOOD = `${S.hutch}_planks`;
    const [LC, LM] = S.leather, [WC, WM] = S.white;
    const plank = (x, y, z) => set(x, y, z, WOOD);
    // Base cabinet with a counter on top and a door facing the room.
    const counter = (x, z, front, door = true) => { set(x, 2, z, CAB); set(x, 3, z, TOP); if (door) { const [fx, fz] = D[front]; set(x + fx, 2, z + fz, td(S.cab, front)); } };
    const upper = (x, z, front) => { const [fx, fz] = D[front]; for (const y of [5, 6]) { set(x, y, z, CAB); set(x + fx, y, z + fz, td(S.cab, front)); } };
    const sinkBowl = (x, y, z, f) => { set(x, y, z, 'water_cauldron[level=3]'); set(x, y + 1, z, hook(f)); };

    // ---- Kitchen (x17..28, z3..14) ----
    // Back wall: stove with a hood, sink under the window with a copper faucet and herbs on the sill, dishwasher, tall pantry.
    for (let x = 17; x <= 24; x++) for (const y of [3, 4]) if (at(x, y, 2) === baseId(WALL)) set(x, y, 2, 'bricks'); // brick backsplash
    counter(17, 3, 'south', false); counter(19, 3, 'south'); counter(20, 3, 'south'); counter(23, 3, 'south');
    set(18, 2, 3, 'blast_furnace[facing=south,lit=false]'); set(18, 3, 3, 'heavy_weighted_pressure_plate[power=0]');
    set(18, 5, 3, 'hopper[enabled=true,facing=down]'); set(18, 6, 3, CAB); set(18, 6, 4, td(S.cab, 'south'));
    set(21, 2, 3, 'water_cauldron[level=3]'); set(21, 3, 2, 'lightning_rod[facing=south,powered=false,waterlogged=false]');
    set(20, 3, 2, potted('fern')); set(22, 3, 2, potted('azalea_bush'));
    counter(22, 3, 'south', false); set(22, 2, 4, td('iron', 'south')); // dishwasher
    fill(24, 2, 3, 24, 6, 3, CAB); for (let y = 2; y <= 6; y++) set(24, y, 4, td(S.cab, 'south'));
    for (const x of [17, 19, 23]) upper(x, 3, 'south');
    set(19, 3, 3, pot('south')); set(23, 3, 3, bottles(true, false, true)); set(17, 3, 3, 'spruce_pressure_plate[powered=false]');
    // Side wall: counter with uppers, a cake, the trash and recycling.
    for (const z of [4, 5, 6]) { counter(17, z, 'east'); upper(17, z, 'east'); }
    set(17, 3, 5, 'cake[bites=0]'); set(17, 2, 7, 'composter[level=0]');
    // Far wall: French-door fridge with a freezer drawer, then the coffee bar with mugs and a spice shelf.
    plant(28, 3, 'flowering_azalea_leaves');
    fill(28, 2, 5, 28, 4, 6, 'iron_block'); fill(28, 5, 5, 28, 6, 6, CAB);
    for (const [z, hinge] of [[5, 'left'], [6, 'right']]) {
      for (const [y, half] of [[2, 'lower'], [3, 'upper']]) set(27, y, z, `iron_door[facing=west,half=${half},hinge=${hinge},open=false,powered=false]`);
      set(27, 4, z, td('iron', 'west')); for (const y of [5, 6]) set(27, y, z, td(S.cab, 'west'));
    }
    for (let z = 7; z <= 11; z++) { counter(28, z, 'west'); if (z !== 9) upper(28, z, 'west'); }
    set(28, 5, 9, books('west', 0b101101)); set(28, 6, 9, books('west', 0b010111));
    set(28, 3, 7, bottles(true, false, false)); set(28, 3, 8, pot('west')); set(28, 3, 9, 'flower_pot'); set(28, 3, 11, potted('fern'));
    // Island with four stools and three pendant lights.
    for (let x = 20; x <= 24; x++) { for (const z of [8, 9]) { set(x, 2, z, CAB); set(x, 3, z, TOP); } set(x, 2, 7, td(S.cab, 'north')); }
    for (const x of [20, 21, 23, 24]) { post(x, 2, 10, 'dark_oak_fence'); set(x, 3, 10, 'red_carpet'); }
    set(21, 3, 9, pot('south')); set(23, 3, 8, potted('azalea_bush')); set(22, 3, 9, 'spruce_pressure_plate[powered=false]');
    for (const x of [20, 22, 24]) { set(x, cy, 8, 'chain[axis=y]'); set(x, cy - 1, 8, HANG); }
    fill(20, 2, 4, 22, 2, 4, 'red_carpet'); fill(26, 2, 2, 27, 2, 2, 'brown_carpet');
    set(17, 2, 13, 'flower_pot'); set(17, 2, 14, 'flower_pot'); // Genny's bowls
    fan(26, 10, 1);

    // ---- Dining room (x17..25, z16..28): room on both sides of the chairs now ----
    rug(18, 17, 24, 27, 'brown', 'red');
    fill(20, 2, 19, 22, 2, 25, slab(S.table, 'top'));
    for (let z = 20; z <= 24; z++) { chair(19, z, 'west'); chair(23, z, 'east'); set(20, 3, z, PLATE); set(22, 3, z, PLATE); }
    chair(21, 18, 'north'); chair(21, 26, 'south'); set(21, 3, 19, GOLD); set(21, 3, 25, GOLD);
    set(21, 3, 20, candle('white', 3)); set(21, 3, 22, potted('flowering_azalea_bush')); set(21, 3, 24, candle('white', 3));
    // Candle chandelier: a chain from the ceiling, four fence arms with candles, a lantern under the middle.
    set(21, cy, 22, 'chain[axis=y]'); for (const [x, z] of [[21, 22], [20, 22], [22, 22], [21, 21], [21, 23]]) set(x, cy - 1, z, 'dark_oak_fence');
    for (const [x, z] of [[20, 22], [22, 22], [21, 21], [21, 23]]) set(x, cy, z, candle('white', 1));
    set(21, cy - 2, 22, HANG);
    // China hutches at both ends of the long wall, a sideboard with lamps between them, art over it.
    for (const z of [17, 18, 26, 27]) { plank(17, 2, z); set(18, 2, z, td(S.hutch, 'east')); set(17, 3, z, books('east', z % 2 ? 0b110110 : 0b011011)); set(17, 4, z, books('east', 0b101101)); set(17, 5, z, slab(S.hutch)); }
    for (let z = 20; z <= 24; z++) { plank(17, 2, z); set(18, 2, z, td(S.hutch, 'east')); }
    set(17, 3, 20, LANTERN); set(17, 3, 21, pot('east')); set(17, 3, 22, potted('azalea_bush')); set(17, 3, 23, candle('white', 2)); set(17, 3, 24, LANTERN);
    ['light_blue', 'white', 'light_blue'].forEach((c, i) => banner(17, 6, 21 + i, 'east', c));
    plant(25, 17); plant(25, 27, 'flowering_azalea_leaves');

    // ---- Foyer (x27..29, z18..28) and coat closet (z16) ----
    rug(27, 18, 29, 27, 'brown', 'red'); set(28, 2, 28, 'brown_carpet');
    fill(27, 5, zk + 1, 29, 5, zk + 1, 'chain[axis=x]'); ['blue', 'brown', 'gray'].forEach((c, i) => banner(27 + i, 4, zk + 1, 'south', c));
    for (const z of [23, 24]) { set(29, 2, z, st(S.hutch, 'east')); set(29, 5, z, hook('west')); }
    banner(29, 4, 23, 'west', 'blue'); banner(29, 4, 24, 'west', 'brown'); set(29, 2, 25, td(S.hutch, 'north', false)); // bench, coats on hooks, boot tray
    set(27, 2, 19, slab(S.hutch, 'top')); set(27, 2, 20, slab(S.hutch, 'top')); set(27, 3, 19, LANTERN); set(27, 3, 20, 'flower_pot');
    fill(27, 4, 19, 27, 5, 20, 'glass_pane'); set(27, 2, 27, pot('east')); plant(29, 18);
    set(28, cy, 22, 'chain[axis=y]'); set(28, cy - 1, 22, 'orange_stained_glass'); set(28, cy - 2, 22, HANG);

    // ---- Living room (x31..44, z18..30) ----
    rug(34, 21, 42, 28, 'brown', 'red'); rug(37, 23, 39, 26, 'orange', 'red');
    // Big L sectional: back along the hall wall, return along the spare's wall, wool backs and arms, accent pillows.
    sofa(35, 19, 42, 19, 'north', LC, LM, [true, false]);
    set(43, 2, 19, st(LM, 'north', 'bottom', 'inner_right')); for (const [x, z] of [[43, 18], [44, 18], [44, 19]]) { set(x, 2, z, `${LC}_wool`); set(x, 3, z, `${LC}_carpet`); }
    sofa(43, 20, 43, 26, 'east', LC, LM, [false, true]);
    set(36, 3, 18, 'orange_carpet'); set(41, 3, 18, 'yellow_carpet'); set(44, 3, 22, 'orange_carpet');
    fill(38, 2, 22, 40, 2, 23, slab(S.table));
    plank(33, 2, 19); set(33, 3, 19, LANTERN); lamp(32, 18); lamp(44, 30);
    // TV on the wall by the foyer, low console with a soundbar, a game console, a plant and a lamp; bookcase.
    for (let z = 23; z <= 26; z++) banner(31, 5, z, 'east', 'black');
    fill(31, 2, 22, 31, 2, 27, slab(S.hutch, 'top'));
    set(31, 3, 22, potted('fern')); set(31, 3, 24, 'polished_blackstone_pressure_plate[powered=false]'); set(31, 3, 25, 'polished_blackstone_pressure_plate[powered=false]');
    set(31, 3, 26, 'observer[facing=up,powered=false]'); set(31, 3, 27, LANTERN); fill(31, 2, 28, 31, 4, 28, 'bookshelf');
    // Two armchairs by the front window with a footstool and a side table between them.
    armchair(36, 29, 'south', LC, LM); armchair(40, 29, 'south', LC, LM);
    set(38, 2, 28, slab(LM)); plank(38, 2, 30); set(38, 3, 30, LANTERN);
    // Art over the sofa, Genny's bed and toy basket, plants, ceiling fan.
    ['cyan', 'light_blue', 'white', 'light_blue'].forEach((c, i) => banner(37 + i, 6, 18, 'south', c));
    fill(32, 2, 29, 33, 2, 30, 'brown_carpet'); set(34, 2, 30, 'composter[level=4]');
    plant(44, 29, 'flowering_azalea_leaves');
    fan(38, 24, 2);

    // ---- Fireplace room (x2..11, z3..15), looking at the fireplace from the hall ----
    // Brick surround with a low screen, raised hearth, a corbeled mantel with candles and plants, art above it.
    fill(2, 2, hc - 2, 2, cy, hc + 2, 'bricks'); fill(2, 3, hc - 1, 2, 3, hc + 1, 'air'); fill(2, 2, hc - 1, 2, 2, hc + 1, 'iron_bars');
    fill(3, 2, hc - 2, 3, 2, hc + 2, slab('brick'));
    fill(3, 5, hc - 3, 3, 5, hc + 3, st(S.hutch, 'west', 'top'));
    set(3, 6, hc - 3, potted('fern')); set(3, 6, hc - 2, candle('white', 3)); set(3, 6, hc + 2, pot('east')); set(3, 6, hc + 3, candle('white', 2));
    ['light_blue', 'cyan', 'light_blue'].forEach((c, i) => banner(3, 7, hc - 1 + i, 'east', c));
    set(3, 2, hc + 3, 'lightning_rod[facing=up,powered=false,waterlogged=false]');
    // Built-in shelves on both sides, with a firewood cubby in each.
    for (const [zw, zc] of [[hc - 4, hc - 5], [hc + 4, hc + 5]]) {
      set(2, 2, zw, 'oak_log[axis=x]'); plank(2, 2, zc); set(3, 2, zc, td(S.hutch, 'east'));
      for (const z of [zw, zc]) { set(2, 3, z, books('east', 0b110101)); set(2, 4, z, books('east', 0b011110)); set(2, 5, z, 'bookshelf'); set(2, 6, z, slab(S.hutch)); }
    }
    rug(4, hc - 4, 7, hc + 4, 'red', 'light_gray');
    // White slipcovered sofa facing the fire, coffee table, two leather armchairs across from each other.
    sofa(8, hc - 2, 8, hc + 2, 'east', WC, WM);
    set(9, 3, hc - 1, 'light_blue_carpet'); set(9, 3, hc + 1, 'light_blue_carpet');
    fill(5, 2, hc - 1, 6, 2, hc + 1, slab(S.table));
    armchair(5, 4, 'north', LC, LM); armchair(5, zgw - 2, 'south', LC, LM);
    lamp(2, 3); lamp(2, zgw - 1);
    // Upright piano with its bench and the orange amp, against the garage wall.
    fill(8, 2, zgw - 1, 10, 3, zgw - 1, 'polished_blackstone'); fill(8, 4, zgw - 1, 10, 4, zgw - 1, slab('polished_blackstone'));
    fill(8, 2, zgw - 2, 10, 2, zgw - 2, slab('polished_blackstone', 'top')); fill(8, 3, zgw - 2, 10, 3, zgw - 2, slab('quartz'));
    fill(8, 2, zgw - 3, 9, 2, zgw - 3, slab(S.hutch)); banner(9, 5, zgw - 2, 'north', 'white');
    set(11, 2, zgw - 1, 'orange_terracotta'); set(11, 3, zgw - 1, 'black_carpet'); set(11, 2, zgw - 2, button('polished_blackstone', 'wall', 'north'));
    // Rocking chair by the hall, Genny's crate in the corner, a big plant.
    set(11, 2, hc - 3, st('spruce', 'east')); set(11, 2, hc - 4, td('spruce', 'north')); set(11, 2, hc - 2, td('spruce', 'south'));
    fill(10, 2, 3, 11, 2, 3, 'iron_bars'); fill(10, 3, 3, 11, 3, 3, td('iron', 'north', false)); set(10, 2, 4, 'brown_carpet');
    plant(11, hc + 3); fill(7, 2, 2, 8, 2, 2, 'brown_carpet');
    fan(6, hc, 2);

    // ---- Half bath (x13..15, z3..6): pedestal sink, toilet, mirror, towel ----
    set(13, 2, 4, 'quartz_pillar[axis=y]'); sinkBowl(13, 3, 4, 'east'); set(13, 5, 4, 'glass_pane'); set(13, 6, 4, 'end_rod[facing=east]');
    set(15, 2, 4, st('quartz', 'east')); set(15, 3, 4, candle('white', 1, false)); set(15, 3, 5, hook('west'));
    banner(13, 4, 6, 'east', 'white'); fill(14, 2, 4, 14, 2, 5, 'light_blue_carpet'); set(15, 2, 6, potted('fern'));
    set(14, yc, 4, 'glowstone');
    // Hall to the fireplace: runner and small art on both walls.
    rug(13, hc - 1, 15, hc + 1, 'brown', 'red');
    for (const x of [13, 15]) { banner(x, 5, hc - 1, 'south', 'green'); banner(x, 5, hc + 1, 'north', 'yellow'); }
    set(14, yc, hc, 'glowstone');
    // Laundry closet: washer and dryer with knobs, shelf with detergent, utility sink, hamper.
    for (const x of [13, 14]) { set(x, 2, zgw - 1, 'dropper[facing=north,triggered=false]'); set(x, 3, zgw - 1, 'white_concrete'); set(x, 3, zgw - 2, button('stone', 'wall', 'north')); }
    fill(13, 5, zgw - 1, 15, 5, zgw - 1, slab(S.cab, 'top')); set(13, 6, zgw - 1, pot('north')); set(14, 6, zgw - 1, 'white_shulker_box[facing=up]'); set(15, 6, zgw - 1, bottles(true, true, false));
    set(15, 2, zgw - 1, 'cauldron'); set(15, 3, zgw - 1, hook('north')); set(15, 2, zgw - 3, 'composter[level=2]');
    set(14, yc, zgw - 2, 'glowstone');

    // ---- Hall (x30..47, z15..16) ----
    [['orange', 34], ['light_blue', 37], ['green', 41], ['orange', 44]].forEach(([c, x]) => banner(x, 5, zb + 2, 'north', c));
    [['yellow', 36], ['light_blue', 41], ['white', 45]].forEach(([c, x]) => banner(x, 5, zb + 1, 'south', c));
    for (const [x, z] of [[33, zb + 1], [38, zb + 2], [43, zb + 1], [46, zb + 2], [27, zb - 1]]) set(x, yc, z, 'glowstone');

    // ---- Red room (x30..36, z2..13): bed under the tall window, desk with a wide monitor, ladder bookshelf ----
    rug(31, 4, 35, 8, 'red', 'white');
    fill(32, 2, 1, 33, 3, 1, 'birch_fence'); // slatted headboard in the window bay
    bedPair(32, 2, 'north', 'red'); fill(32, 2, 4, 33, 2, 4, td('spruce', 'south')); set(31, 2, 3, td('spruce', 'west')); set(34, 2, 3, td('spruce', 'east'));
    plank(31, 2, 2); set(31, 3, 2, LANTERN); plank(34, 2, 2); set(34, 3, 2, potted('flowering_azalea_bush')); set(34, 2, 1, 'flowering_azalea');
    set(30, 2, 6, slab(S.hutch, 'top')); set(30, 2, 7, slab(S.hutch, 'top')); plank(30, 2, 8); set(31, 2, 8, td(S.hutch, 'east'));
    banner(30, 5, 6, 'east', 'black'); banner(30, 5, 7, 'east', 'black');
    set(30, 3, 6, 'polished_blackstone_pressure_plate[powered=false]'); set(30, 3, 7, button('stone', 'floor', 'east')); set(30, 3, 8, candle('red', 2));
    set(31, 2, 7, st('polished_blackstone', 'east')); set(31, 3, 7, td('dark_oak', 'west'));
    fill(36, 2, 3, 36, 4, 4, 'bookshelf'); set(36, 5, 3, potted('fern')); set(36, 5, 4, candle('white', 2));
    fill(36, 2, 11, 36, 3, 12, WOOD); for (const y of [2, 3]) for (const z of [11, 12]) set(35, y, z, td(S.hutch, 'west'));
    set(36, 4, 11, pot('west')); set(36, 4, 12, LANTERN); fill(36, 5, 11, 36, 6, 12, 'glass_pane');
    ['orange', 'red'].forEach((c, i) => banner(30, 5, 10 + i, 'east', c));
    set(36, 2, 13, 'azalea'); plant(30, 13, 'flowering_azalea_leaves');
    set(33, yc, 7, 'shroomlight'); fan(33, 8, 2);

    // ---- Hall bath (x38..40, z3..13): tub and shower under the skylight, double vanity with vessel sinks ----
    fill(38, 2, 2, 40, 3, 2, 'quartz_bricks'); fill(38, 6, 2, 40, 6, 2, 'quartz_bricks'); // tile around the tub, under the window
    fill(38, 2, 3, 40, 2, 4, 'water[level=0]'); fill(38, 2, 5, 40, 2, 5, 'smooth_quartz');
    set(40, 5, 3, hook('west')); set(40, 3, 3, lever('wall', 'west')); fill(38, 5, 5, 40, 5, 5, 'chain[axis=x]');
    banner(38, 4, 5, 'south', 'white'); banner(40, 4, 5, 'south', 'white'); fill(39, 2, 6, 39, 2, 7, 'light_blue_carpet');
    set(40, 2, 7, st('quartz', 'east')); set(40, 3, 7, candle('white', 1, false)); set(40, 3, 8, hook('west'));
    for (let z = 8; z <= 10; z++) set(38, 2, z, CAB); set(38, 3, 9, slab('smooth_quartz')); set(39, 2, 9, td(S.cab, 'east'));
    sinkBowl(38, 3, 8, 'east'); sinkBowl(38, 3, 10, 'east'); fill(38, 5, 8, 38, 6, 10, 'glass_pane'); set(38, 7, 9, 'end_rod[facing=east]');
    banner(40, 4, 10, 'west', 'white'); banner(40, 4, 11, 'west', 'light_blue');
    set(38, 2, 12, CAB); for (const y of [3, 4, 5]) set(38, y, 12, books('east', y === 4 ? 0b111111 : 0b011011));
    set(40, 2, 13, 'composter[level=1]'); set(40, 2, 12, potted('fern')); set(39, yc, 9, 'glowstone');

    // ---- Master bedroom (x44..51, z3..10) with the long closet behind it (x42) ----
    rug(46, 3, 50, 8, 'brown', 'red');
    // King bed against the end wall with a tall upholstered headboard and a crown over it, nightstands, lamps, bench.
    fill(52, 2, 3, 52, 4, 6, 'light_gray_wool'); fill(51, 5, 3, 51, 5, 6, st(S.hutch, 'east', 'top'));
    bedPair(51, 4, 'east', 'white');
    for (const z of [3, 6]) { plank(51, 2, z); set(51, 3, z, LANTERN); }
    set(50, 2, 3, td(S.hutch, 'north')); set(50, 2, 6, td(S.hutch, 'south')); fill(49, 2, 4, 49, 2, 5, td(S.hutch, 'west'));
    fill(48, 2, 4, 48, 2, 5, slab(S.hutch));
    // Reading chair under the end window, with a floor lamp.
    armchair(51, 8, 'east', LC, LM); lamp(51, 10);
    // Long dresser with a big mirror on the back wall.
    fill(44, 2, 3, 46, 3, 3, WOOD); for (let x = 44; x <= 46; x++) for (const y of [2, 3]) set(x, y, 4, td(S.hutch, 'south'));
    set(44, 4, 3, pot('south')); set(45, 4, 3, LANTERN); set(46, 4, 3, potted('azalea_bush')); fill(44, 5, 3, 46, 6, 3, 'glass_pane');
    banner(47, 6, 3, 'south', 'light_gray'); banner(47, 4, 3, 'south', 'light_gray'); banner(51, 6, 10, 'west', 'light_gray');
    ['white', 'light_gray', 'white'].forEach((c, i) => banner(48 + i, 5, 10, 'north', c));
    // Inside the long closet: clothes on a rod, a shelf above.
    fill(42, 5, 3, 42, 5, 10, 'chain[axis=z]');
    for (let z = 3; z <= 10; z++) { banner(42, 4, z, 'east', ['blue', 'white', 'gray', 'red', 'black', 'light_blue', 'green', 'brown'][z % 8]); set(42, 6, z, slab(S.hutch, 'top')); }
    plant(44, 10); fan(47, 7, 2);
    // Walk-in closet off the hall: clothes, drawers with a marble top, boxes up high.
    fill(42, 5, mz + 1, 42, 5, zb - 1, 'chain[axis=z]'); banner(42, 4, mz + 1, 'east', 'cyan'); banner(42, 4, zb - 1, 'east', 'gray');
    fill(44, 2, mz + 1, 44, 3, zb - 1, 'quartz_bricks'); for (const z of [mz + 1, zb - 1]) for (const y of [2, 3]) set(43, y, z, td('birch', 'west'));
    set(44, 4, mz + 1, candle('white', 2, false)); set(44, 4, zb - 1, pot('west'));
    fill(42, 6, mz + 1, 44, 6, zb - 1, slab('birch', 'top')); set(42, 7, mz + 1, 'white_shulker_box[facing=up]'); set(44, 7, zb - 1, 'brown_shulker_box[facing=up]');
    set(43, yc, mz + 1, 'glowstone');
    // Short hall to the bath: runner and art.
    fill(46, 2, mz + 1, 47, 2, zb - 1, 'red_carpet'); banner(46, 5, mz + 1, 'east', 'green'); banner(46, 5, zb - 1, 'east', 'lime'); set(47, yc, mz + 1, 'glowstone');
    // Master bath (x49..51, z12..16): double vanity with vessel sinks, toilet, big walk-in corner shower.
    for (let x = 49; x <= 51; x++) set(x, 2, mz + 1, CAB); set(50, 3, mz + 1, slab('smooth_quartz'));
    sinkBowl(49, 3, mz + 1, 'south'); sinkBowl(51, 3, mz + 1, 'south'); fill(49, 5, mz + 1, 51, 6, mz + 1, 'glass_pane'); set(50, 7, mz + 1, 'end_rod[facing=south]');
    fill(49, 2, mz + 2, 50, 2, mz + 2, td(S.cab, 'south'));
    set(51, 2, mz + 2, st('quartz', 'east')); set(49, 3, mz + 3, hook('east'));
    fill(50, 2, mz + 3, 51, 6, mz + 3, 'white_stained_glass_pane'); paint(49, mz + 4, 51, zb + 2, 'polished_andesite');
    set(50, 5, zb + 2, hook('north')); set(51, 2, zb + 2, slab('smooth_quartz')); set(50, 2, mz + 4, button('stone', 'floor', 'north'));
    set(52, 4, mz + 2, potted('fern'));
    set(50, yc, mz + 2, 'glowstone'); set(50, yc, zb + 1, 'glowstone');

    // ---- Spare (x46..51, z20..30): upholstered bed against the front wall, corner desk, two dressers, blue curtains ----
    rug(47, 21, 51, 27, 'light_blue', 'white');
    fill(50, 2, zf - 1, 51, 4, zf - 1, 'gray_wool');
    bedPair(50, zf - 2, 'south', 'light_gray'); plank(49, 2, zf - 2); set(49, 3, zf - 2, LANTERN);
    set(49, 2, zf - 3, td('birch', 'west')); fill(50, 2, zf - 4, 51, 2, zf - 4, td('birch', 'north'));
    fill(50, 2, zf - 5, 51, 2, zf - 5, slab('birch'));
    for (const [x, z] of [[46, zf - 4], [46, zf - 3], [46, zf - 2], [47, zf - 2]]) set(x, 2, z, slab('birch', 'top'));
    banner(46, 5, zf - 3, 'east', 'black'); set(46, 3, zf - 3, 'polished_blackstone_pressure_plate[powered=false]'); set(46, 3, zf - 4, button('stone', 'floor', 'east'));
    set(46, 3, zf - 2, potted('cactus')); set(47, 3, zf - 2, LANTERN); set(47, 2, zf - 3, st('polished_blackstone', 'east')); set(47, 3, zf - 3, td('birch', 'west'));
    fill(46, 2, 21, 46, 4, 22, WOOD); for (let y = 2; y <= 4; y++) for (const z of [21, 22]) set(47, y, z, td(S.hutch, 'east'));
    set(46, 5, 21, pot('east')); set(46, 5, 22, candle('white', 2, false));
    fill(46, 2, 24, 46, 3, 25, WOOD); for (const y of [2, 3]) for (const z of [24, 25]) set(47, y, z, td(S.hutch, 'east'));
    set(46, 4, 24, LANTERN); set(46, 4, 25, potted('fern')); fill(46, 5, 24, 46, 6, 25, 'glass_pane');
    banner(46, 6, zf - 2, 'north', 'light_blue'); banner(50, 6, zf - 2, 'north', 'light_blue');
    fill(48, 5, zh + 1, 51, 5, zh + 1, 'chain[axis=x]'); for (let x = 48; x <= 51; x++) banner(x, 4, zh + 1, 'south', ['pink', 'white', 'purple', 'light_gray'][x % 4]);
    plant(51, 20, 'flowering_azalea_leaves'); fan(49, 24, 2);

    // ---- Garage: an SUV in the left bay, storage, workbench and tools in the right one ----
    car(2, 22);
    for (let z = 18; z <= 22; z++) {
      const c = ['gray', 'light_blue', 'red', 'green', 'white'][z % 5];
      set(14, 1, z, `${c}_shulker_box[facing=up]`); set(14, 2, z, td('iron', 'north', false, 'top'));
      set(14, 3, z, `${['white', 'gray', 'blue'][z % 3]}_shulker_box[facing=up]`); set(14, 4, z, td('iron', 'north', false, 'top')); if (z % 2) set(14, 5, z, 'barrel[facing=up,open=false]');
    }
    fill(14, 1, 24, 14, 1, 27, 'spruce_planks'); fill(14, 2, 24, 14, 2, 27, slab('spruce')); set(14, 2, 25, 'anvil[facing=north]'); set(14, 2, 27, 'grindstone[face=floor,facing=north]');
    for (let z = 24; z <= 27; z++) set(14, 4, z, hook('west')); set(14, 3, 24, lever('wall', 'west')); set(14, 3, 26, lever('wall', 'west'));
    fill(14, 1, 29, 14, 2, 29, 'white_concrete'); set(13, 2, 29, lever('wall', 'west')); // garage fridge
    set(13, 1, 32, 'gray_concrete'); set(13, 2, 32, 'black_carpet'); set(14, 1, 32, 'blue_concrete'); set(14, 2, 32, 'blue_carpet'); // trash and recycling
    fill(13, 1, zgw + 1, 13, 4, zgw + 1, 'ladder[facing=south,waterlogged=false]');
    fill(9, 6, 18, 12, 6, 19, td('iron', 'north', false, 'top')); for (let x = 9; x <= 12; x++) set(x, 7, 18, `${['red', 'green', 'white', 'gray'][x % 4]}_shulker_box[facing=up]`);
    for (const x of [4, 11]) { set(x, cy, 26, 'light_gray_concrete'); fill(x, cy, 27, x, cy, zg - 1, 'chain[axis=z]'); }
    for (const [x, z] of [[4, 19], [11, 23], [4, 28], [11, 30]]) set(x, yc, z, 'glowstone');
    // Porch: doormat and potted plants by the door.
    set(28, 2, zp + 1, 'brown_carpet'); set(27, 2, zp + 1, potted('flowering_azalea_bush')); set(29, 2, zp + 1, potted('fern'));

    // Crown molding in the main rooms.
    crown(17, 3, 28, zb); crown(17, zk + 1, 25, zp - 1); crown(31, zh + 1, 44, zf - 2); crown(2, 3, 11, zgw - 1); crown(44, 3, 51, mz - 1); crown(46, zh + 1, 51, zf - 2); crown(30, 2, 36, zb - 1);
  }

  // Two beds side by side make a queen or king. (x, z) is the first head; the second is to its side.
  function bedPair(x, z, f, color) {
    const foot = H.D[H.OPP[f]], side = f === 'north' || f === 'south' ? [1, 0] : [0, 1];
    for (const i of [0, 1]) {
      const hx = x + side[0] * i, hz = z + side[1] * i;
      set(hx, 2, hz, `${color}_bed[facing=${f},occupied=false,part=head]`); set(hx + foot[0], 2, hz + foot[1], `${color}_bed[facing=${f},occupied=false,part=foot]`);
    }
  }

  // An SUV, 4 wide and 10 long, nose toward the house: wheels with hubcaps, headlights and grille, sloped windshield,
  // tinted windows, seats inside, tail lights, mirrors.
  function car(x, z) {
    const BODY = 'white_concrete', DARK = 'black_concrete', TINT = 'gray_stained_glass', x2 = x + 3, zr = z + 9;
    for (let zz = z; zz <= zr; zz++) for (let xx = x; xx <= x2; xx++) {
      const edge = xx === x || xx === x2, wheel = edge && [z + 1, z + 2, z + 7, z + 8].includes(zz);
      set(xx, 1, zz, zz === z || zz === zr ? DARK : wheel ? DARK : edge ? BODY : DARK);
      set(xx, 2, zz, edge || zz <= z + 3 || zz === zr ? BODY : 'air');
      if (zz >= z + 4) set(xx, 4, zz, BODY);
      if (zz >= z + 5 && zz < zr) set(xx, 3, zz, edge ? TINT : 'air');
    }
    set(x, 2, z, 'sea_lantern'); set(x2, 2, z, 'sea_lantern'); set(x + 1, 2, z, 'iron_bars'); set(x + 2, 2, z, 'iron_bars');
    fill(x, 3, z + 3, x2, 3, z + 3, 'smooth_quartz_stairs[facing=south,half=bottom,shape=straight]');
    fill(x, 3, z + 4, x2, 3, z + 4, TINT); fill(x + 1, 2, z + 4, x + 2, 2, z + 4, 'polished_blackstone');
    for (const zz of [z + 5, z + 7]) fill(x + 1, 2, zz, x + 2, 2, zz, 'polished_blackstone_stairs[facing=south,half=bottom,shape=straight]');
    fill(x + 1, 2, zr - 1, x + 2, 2, zr - 1, 'black_carpet');
    set(x, 3, zr - 1, BODY); set(x2, 3, zr - 1, BODY);
    set(x, 2, zr, 'red_stained_glass'); set(x2, 2, zr, 'red_stained_glass'); set(x, 3, zr, BODY); set(x2, 3, zr, BODY); fill(x + 1, 3, zr, x + 2, 3, zr, TINT);
    for (const zz of [z + 1, z + 7]) { set(x - 1, 1, zz, 'stone_button[face=wall,facing=west,powered=false]'); set(x2 + 1, 1, zz, 'stone_button[face=wall,facing=east,powered=false]'); }
    set(x - 1, 3, z + 4, 'polished_blackstone_button[face=wall,facing=west,powered=false]'); set(x2 + 1, 3, z + 4, 'polished_blackstone_button[face=wall,facing=east,powered=false]');
  }

  // Shared furniture pieces, also used in the basement.
  var H;
  function furnishHelpers() {
    if (H) return H;
    const D = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
    const SIDE = { north: [1, 0], south: [1, 0], east: [0, 1], west: [0, 1] };
    const st = (b, f, half = 'bottom', shape = 'straight') => `${b}_stairs[facing=${f},half=${half},shape=${shape}]`;
    const td = (b, f, open = true, half = 'bottom') => `${b}_trapdoor[facing=${f},half=${half},open=${open}]`;
    const slab = (b, t = 'bottom') => `${b}_slab[type=${t}]`;
    const candle = (c, n = 3, lit = true) => `${c}_candle[candles=${n},lit=${lit},waterlogged=false]`;
    const potted = (p) => `potted_${p}`;
    const pot = (f = 'north') => `decorated_pot[cracked=false,facing=${f},waterlogged=false]`;
    const books = (f, mask) => `chiseled_bookshelf[facing=${f},${[0, 1, 2, 3, 4, 5].map(i => `slot_${i}_occupied=${!!((mask >> i) & 1)}`).join(',')}]`;
    const bottles = (a, b, c) => `brewing_stand[has_bottle_0=${a},has_bottle_1=${b},has_bottle_2=${c}]`;
    const hook = (f) => `tripwire_hook[attached=false,facing=${f},powered=false]`;
    const lever = (face, f) => `lever[face=${face},facing=${f},powered=false]`;
    const button = (b, face, f) => `${b}_button[face=${face},facing=${f},powered=false]`;
    const banner = (x, y, z, f, c) => set(x, y, z, `${c}_wall_banner[facing=${f}]`);
    const post = (x, y, z, b) => { set(x, y, z, b); lone.add(m.idx(x - X0, y - Y0, z - Z0)); };
    const LANTERN = 'lantern[hanging=false,waterlogged=false]', HANG = 'lantern[hanging=true,waterlogged=false]';
    const PLATE = 'heavy_weighted_pressure_plate[power=0]', GOLD = 'light_weighted_pressure_plate[power=0]';
    const wool = (x, y, z, c, top = true) => { set(x, y, z, `${c}_wool`); if (top) set(x, y + 1, z, `${c}_carpet`); };
    // Sofa: stair seats from (x1,z1) to (x2,z2), a wool back behind them toward `back`, wool arms at the ends.
    const sofa = (x1, z1, x2, z2, back, C, M, arms = [true, true], y = 2) => {
      const [bx, bz] = D[back], ux = Math.sign(x2 - x1), uz = Math.sign(z2 - z1);
      for (let x = x1, z = z1; ; x += ux, z += uz) { set(x, y, z, st(M, back)); wool(x + bx, y, z + bz, C); if (x === x2 && z === z2) break; }
      [[x1 - ux, z1 - uz], [x2 + ux, z2 + uz]].forEach(([x, z], i) => { if (arms[i]) { wool(x, y, z, C, false); wool(x + bx, y, z + bz, C); } });
    };
    // Armchair: one seat, wool back, wool arms on both sides. 3 wide, 2 deep.
    const armchair = (x, z, back, C, M, y = 2) => {
      const [bx, bz] = D[back], [sx, sz] = SIDE[back];
      set(x, y, z, st(M, back)); wool(x + bx, y, z + bz, C);
      for (const s of [1, -1]) { wool(x + s * sx, y, z + s * sz, C, false); wool(x + s * sx + bx, y, z + s * sz + bz, C); }
    };
    // Dining chair: a stair seat with a trapdoor for a tall back.
    const chair = (x, z, back, wood = S.chair, y = 2) => { set(x, y, z, st(wood, back)); set(x, y + 1, z, td(wood, OPP[back])); };
    // Rug with a border, laid only on bare floor or other carpet, so furniture placed later sits on top.
    const rug = (x1, z1, x2, z2, edge, field, y = 2) => {
      for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) {
        const b = at(x, y, z); if (b !== 'air' && !b.endsWith('_carpet')) continue;
        set(x, y, z, `${x === x1 || x === x2 || z === z1 || z === z2 ? edge : field}_carpet`);
      }
    };
    // Ceiling fan: a light in the middle and blades r long, just under the ceiling.
    const fan = (x, z, r = 1) => {
      set(x, yc - 1, z, HANG);
      for (let i = 1; i <= r; i++) for (const [ex, ez] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(x + ex * i, yc - 1, z + ez * i, td(S.blade, 'north', false, 'top'));
    };
    // Floor lamp: a dark post with a lantern on top. Big plant: a pot with two layers of leaves.
    const lamp = (x, z, y = 2) => { post(x, y, z, 'dark_oak_fence'); post(x, y + 1, z, 'dark_oak_fence'); set(x, y + 2, z, LANTERN); };
    const plant = (x, z, leaves = 'azalea_leaves', y = 2) => { set(x, y, z, pot()); for (const k of [1, 2]) set(x, y + k, z, `${leaves}[distance=7,persistent=true,waterlogged=false]`); };
    // Crown molding: upside-down stairs along every wall of a room, just under the ceiling.
    const crown = (x1, z1, x2, z2) => {
      for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) {
        if (at(x, yc - 1, z) !== 'air') continue;
        for (const [ex, ez, f] of [[0, -1, 'north'], [0, 1, 'south'], [-1, 0, 'west'], [1, 0, 'east']]) {
          const w = at(x + ex, yc - 1, z + ez);
          if (w !== 'air' && !/glass|stairs|banner|_door|trapdoor|chain|lantern|candle|leaves|fence/.test(w)) { set(x, yc - 1, z, st(S.crown, f, 'top')); break; }
        }
      }
    };
    H = { D, OPP, st, td, slab, candle, potted, pot, books, bottles, hook, lever, button, banner, post, sofa, armchair, chair, rug, fan, lamp, plant, crown, LANTERN, HANG, PLATE, GOLD };
    return H;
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
    fill(23, -4, zb + 2, 24, -4, zb + 2, 'iron_block'); fill(25, -4, zb + 2, 29, -4, zb + 2, 'spruce_planks');
    if (furnished) basementFurniture();
    // Recessed lights.
    for (const x of [16, 25, 36, 42, 48]) for (let z = 4; z <= zf - 2; z += 4) if (inside(x, z) && !storage(x, z) && at(x, 0, z) === 'smooth_quartz') set(x, 0, z, 'glowstone');
  }

  function basementFurniture() {
    furnishHelpers();
    const { st, td, slab, candle, potted, pot, books, bottles, hook, lever, button, banner, post, sofa, chair, rug, lamp, plant, LANTERN, HANG } = H;
    const Y = -4, bz = zb + 2; // floor-level row, and the beam row the bar sits in
    // Storage: wood shelving with plastic bins along the back wall (red and green ones for the holidays), wire rack with
    // barrels on the end wall, workbench with a pegboard of tools, paint cans.
    for (let x = 2; x <= 10; x++) {
      set(x, -4, 2, slab('spruce', 'top')); set(x, -3, 2, `${['red', 'green', 'gray', 'white', 'blue'][x % 5]}_shulker_box[facing=up]`);
      set(x, -2, 2, slab('spruce', 'top')); set(x, -1, 2, x % 3 ? 'barrel[facing=up,open=false]' : `${['red', 'green'][x % 2]}_shulker_box[facing=up]`);
    }
    fill(1, -4, 4, 1, -4, zgw - 4, td('iron', 'north', false, 'top')); fill(1, -3, 4, 1, -3, zgw - 4, 'barrel[facing=up,open=false]'); fill(1, -2, 4, 1, -2, zgw - 4, td('iron', 'north', false, 'top'));
    fill(1, -1, 4, 1, -1, zgw - 4, 'chest[facing=east,type=single,waterlogged=false]');
    fill(3, -4, zgw - 1, 8, -4, zgw - 1, slab('spruce', 'top')); set(4, -4, zgw - 1, 'crafting_table'); set(5, -4, zgw - 1, 'smithing_table');
    set(6, -4, zgw - 1, 'stonecutter[facing=north]'); set(7, -4, zgw - 1, 'grindstone[face=floor,facing=north]');
    for (let x = 3; x <= 8; x++) set(x, -2, zgw - 1, x % 2 ? hook('north') : lever('wall', 'north'));
    set(10, -4, zgw - 1, 'red_shulker_box[facing=up]'); set(10, -3, zgw - 1, 'green_shulker_box[facing=up]'); set(11, -4, zgw - 1, 'green_shulker_box[facing=up]');
    set(2, -4, zgw - 2, 'cauldron'); set(2, -4, zgw - 3, 'cauldron');

    // Gaming nook: L-desk, three monitors and a side one, RGB candles, a glowing PC, gaming chair, trophy shelf, the snow golem.
    fill(15, Y, 2, 19, Y, 2, slab('polished_blackstone', 'top')); fill(20, Y, 2, 20, Y, 4, slab('polished_blackstone', 'top'));
    for (const x of [16, 17, 18]) banner(x, -1, 2, 'south', 'black'); banner(20, -1, 3, 'west', 'black');
    set(17, -3, 2, 'polished_blackstone_pressure_plate[powered=false]'); set(18, -3, 2, button('stone', 'floor', 'south'));
    set(15, -3, 2, candle('purple', 2)); set(19, -3, 2, candle('cyan', 2)); set(20, -3, 4, potted('cactus'));
    set(14, Y, 2, 'crying_obsidian'); set(14, -3, 2, 'tinted_glass');
    set(17, Y, 3, st('red_nether_brick', 'south')); set(17, -3, 3, td('crimson', 'north')); set(16, Y, 3, td('crimson', 'west')); set(18, Y, 3, td('crimson', 'east'));
    rug(14, 4, 19, 9, 'purple', 'gray', Y);
    fill(13, -2, 9, 13, -2, 12, slab('spruce', 'top'));
    set(13, -1, 9, 'bell[attachment=floor,facing=east,powered=false]'); set(13, -1, 10, 'carved_pumpkin[facing=east]'); set(13, -1, 11, candle('magenta', 3)); set(13, -1, 12, pot('east'));
    banner(20, -2, 10, 'west', 'purple'); banner(20, -2, 11, 'west', 'cyan');
    set(14, Y, zb, 'snow_block'); set(14, -3, zb, 'snow_block'); set(14, -2, zb, 'carved_pumpkin[facing=east]');

    // Boiler room: boiler with its flue and copper pipes, water heater, shelf of supplies.
    fill(23, -4, 4, 23, -3, 4, 'light_blue_terracotta'); fill(23, -2, 4, 23, -1, 4, 'chain[axis=y]'); set(24, -2, 4, 'iron_block');
    fill(25, -4, 2, 25, -2, 2, 'lightning_rod[facing=up,powered=false,waterlogged=false]'); fill(23, -1, 2, 25, -1, 2, 'lightning_rod[facing=east,powered=false,waterlogged=false]');
    fill(28, -4, 2, 28, -2, 2, 'smooth_quartz'); set(28, -1, 2, 'lightning_rod[facing=up,powered=false,waterlogged=false]');
    fill(31, -4, 3, 31, -4, 5, slab('spruce', 'top')); set(31, -3, 3, 'barrel[facing=up,open=false]'); set(31, -3, 5, 'white_shulker_box[facing=up]');

    // Bar: counter top with bottles, wine, beer taps and an ice bucket, a back bar of bottles in the wall,
    // three stools, pendant lights; a high-top table with two stools.
    fill(23, -3, bz, 29, -3, bz, 'polished_granite');
    [bottles(true, true, true), candle('green', 3, false), lever('floor', 'south'), lever('floor', 'south'), candle('brown', 4, false), pot('south'), bottles(true, false, true)]
      .forEach((b, i) => set(23 + i, -2, bz, b));
    for (let x = 23; x <= 29; x++) set(x, -2, bz - 1, books('south', [0b101101, 0b111011, 0b011111, 0b110110][x % 4]));
    for (const x of [24, 26, 28]) { post(x, Y, bz + 1, 'dark_oak_fence'); set(x, -3, bz + 1, 'red_carpet'); }
    for (const x of [24, 28]) set(x, -1, bz + 1, HANG);
    post(26, Y, bz + 5, 'dark_oak_fence'); post(26, -3, bz + 5, 'dark_oak_fence'); set(26, -2, bz + 5, slab('dark_oak'));
    for (const x of [25, 27]) { post(x, Y, bz + 5, 'dark_oak_fence'); set(x, -3, bz + 5, 'black_carpet'); }

    // Dartboard with open scoreboard doors and a chalkboard, beside the stairs; throw line.
    set(34, -2, 2, 'target[power=0]'); for (const x of [33, 35]) set(x, -2, 2, td('dark_oak', 'south')); banner(36, -1, 2, 'south', 'black');
    fill(33, Y, 9, 35, Y, 9, 'white_carpet');

    // TV area: a wide TV, console with doors, a soundbar and game console, tower speakers, big sectional with cup
    // holders, loveseat on the side wall, coffee table, the pink bean bag, floor lamp, shelves of games.
    rug(38, 4, 47, 9, 'gray', 'white', Y);
    for (let x = 40; x <= 44; x++) banner(x, -1, 2, 'south', 'black');
    fill(39, Y, 2, 45, Y, 2, 'dark_oak_planks'); for (let x = 39; x <= 45; x++) set(x, Y, 3, td('dark_oak', 'south'));
    set(40, -3, 2, potted('fern')); fill(41, -3, 2, 43, -3, 2, 'polished_blackstone_pressure_plate[powered=false]'); set(44, -3, 2, 'observer[facing=up,powered=false]'); set(45, -3, 2, LANTERN);
    for (const x of [38, 46]) fill(x, Y, 2, x, -3, 2, 'note_block[instrument=harp,note=0,powered=false]');
    sofa(39, 10, 45, 10, 'south', 'gray', 'polished_deepslate', [true, true], Y);
    set(38, -3, 10, 'flower_pot'); set(46, -3, 10, 'flower_pot');
    sofa(51, 5, 51, 7, 'east', 'gray', 'polished_deepslate', [true, true], Y);
    fill(41, Y, 6, 43, Y, 7, slab('dark_oak')); set(47, Y, 5, 'pink_wool'); lamp(47, 11, Y);
    for (let z = 10; z <= 13; z++) for (let y = -4; y <= -2; y++) set(52, y, z, y === -3 ? 'bookshelf' : books('west', (z * 7 + y) & 63 | 9));

    // Card table with green felt and a hand of cards, chairs all around; board game shelf on the front wall.
    const pz = mid(zb + 4, zf - 2);
    fill(33, Y, pz - 1, 36, Y, pz + 1, slab('spruce', 'top')); fill(33, -3, pz - 1, 36, -3, pz + 1, 'green_carpet'); set(34, -3, pz, 'white_carpet'); set(35, -3, pz, 'white_carpet');
    for (let z = pz - 1; z <= pz + 1; z++) { chair(32, z, 'west', 'spruce', Y); chair(37, z, 'east', 'spruce', Y); }
    for (const x of [34, 35]) { chair(x, pz - 2, 'north', 'spruce', Y); chair(x, pz + 2, 'south', 'spruce', Y); }
    for (let x = 31; x <= 33; x++) for (let y = -4; y <= -2; y++) set(x, y, zf - 1, y === -3 ? 'bookshelf' : books('north', (x * 5 + y) & 63 | 18));
    // Ping pong: blue table with a white center line, a net and two paddles.
    fill(41, Y, pz - 1, 47, Y, pz + 1, slab('smooth_stone', 'top')); fill(41, -3, pz - 1, 47, -3, pz + 1, 'blue_carpet'); fill(41, -3, pz, 47, -3, pz, 'white_carpet');
    fill(44, -3, pz - 1, 44, -3, pz + 1, 'white_stained_glass_pane');
    set(41, -3, pz + 1, 'crimson_pressure_plate[powered=false]'); set(47, -3, pz - 1, 'crimson_pressure_plate[powered=false]');

    // Gym: rubber floor and yoga mats, a power rack with a loaded barbell and a bench, dumbbells on a rack under a mirror,
    // spare plates, a treadmill, an exercise bike, a speaker.
    fill(18, Y, zb + 10, 18, Y, zb + 13, 'blue_carpet'); fill(19, Y, zb + 10, 19, Y, zb + 13, 'green_carpet');
    for (const [x, z] of [[17, zb + 4], [19, zb + 4], [17, zb + 6], [19, zb + 6]]) fill(x, Y, z, x, -1, z, 'iron_bars');
    for (const [x, z] of [[18, zb + 4], [18, zb + 6], [17, zb + 5], [19, zb + 5]]) set(x, -1, z, 'iron_bars');
    fill(17, -2, zb + 7, 19, -2, zb + 7, 'chain[axis=x]'); for (const x of [16, 20]) set(x, -2, zb + 7, 'grindstone[face=floor,facing=north]');
    fill(18, Y, zb + 5, 18, Y, zb + 6, slab('polished_blackstone'));
    for (let z = zb + 9; z <= zb + 12; z++) { set(16, Y, z, td('iron', 'north', false, 'top')); set(16, -3, z, 'chain[axis=x]'); }
    fill(16, -2, zb + 9, 16, -1, zb + 12, 'glass_pane');
    for (const x of [21, 23]) fill(x, Y, zb + 4, x, -2, zb + 4, 'iron_bars'); set(22, -2, zb + 4, 'iron_bars'); fill(22, Y, zb + 4, 22, Y, zb + 6, slab('polished_blackstone'));
    set(21, Y, zb + 10, 'iron_bars'); set(21, -3, zb + 10, slab('polished_blackstone')); fill(21, Y, zb + 9, 21, -3, zb + 9, 'iron_bars'); set(21, -2, zb + 9, lever('floor', 'north'));
    set(21, Y, zb + 14, 'jukebox[has_record=false]'); set(16, Y, zb + 14, 'grindstone[face=floor,facing=east]'); set(17, Y, zb + 14, 'grindstone[face=floor,facing=east]');
    for (let x = 16; x <= 21; x++) for (let z = zb + 3; z <= zp - 1; z++) if (at(x, Y, z) === 'air') set(x, Y, z, 'black_carpet');
    plant(29, zp - 1, 'azalea_leaves', Y); plant(31, zb + 3, 'flowering_azalea_leaves', Y);
  }
}

// Fences, bars and panes store which sides they join to, so pasted builds look right without updates.
// Fences listed in `lone` (stools, lamp posts) stand alone.
function connect(m, lone = new Set()) {
  const kind = (s) => { const b = baseId(s); return b.endsWith('_fence') ? 'fence' : b.endsWith('_pane') || b === 'iron_bars' ? 'pane' : null; };
  const joins = m.palette.map((s, i) => {
    if (!i) return null; const b = baseId(s), inf = blockInfo(s);
    return { kind: kind(s), solid: (!inf.shape || inf.shape === 'full') && !b.endsWith('_leaves') };
  });
  const todo = [];
  m.forEach((x, y, z, p) => {
    const k = joins[p]?.kind; if (!k) return;
    const alone = lone.has(m.idx(x, y, z));
    const side = (dx, dz) => { if (alone) return false; const j = joins[m.get(x + dx, y, z + dz)]; return !!j && (j.kind === k || j.solid); };
    const b = m.palette[p].replace(/\[.*$/, '');
    todo.push([x, y, z, `${b}[east=${side(1, 0)},north=${side(0, -1)},south=${side(0, 1)},waterlogged=false,west=${side(-1, 0)}]`]);
  });
  for (const t of todo) m.set(...t);
}
