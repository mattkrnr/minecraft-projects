// Craftorio with Farms: the Craftorio site plus every farm that feeds it. Farms marked `works` are real
// machines (craftorio-machines.js, and the Ruin's smelter); the rest are true-to-size shapes for now.
//
// Same world coords as craftorio.js: x east, z south, y up, Hub centered on (0, 0).
//   corners   mob and golem towers, inside the square the belt makes around the round loop
//   sides     crop farms, tree, cobblestone, smelter, witch hut
//   far south a separate plot standing in for the Nether
// Belts: four mixed lines at y=8, one per corner. Each collects its farms and runs into the Hub's upper
// floor, since everything goes through the sorters anyway.
import { Model } from '../model.js';
import { buildCraftorio, pieces as shops } from './craftorio.js';
import { siteExtras } from './craftorio-crafters.js';
import { railExtras } from './craftorio-rails.js';
import { smelter } from './ruin.js';
import { placed, rowFarm, flushTower, ironFarm, wheatFarm, annexFloor, ANNEX } from './craftorio-machines.js';

const OX = 124, OZ = 124, SIZE = [248, 64, 306];
const SITE = 79;             // buildCraftorio() trims to a box that starts at (-79, -79)
export const AFK = [0, 49, 0];       // where your feet are
export const REACH = 128;            // hostile mobs only spawn, and only stay, within this distance
const RING = 82, RAIL = 8;           // belt square, and its rail height (same as the Hub's upper deck)

const DEEP = 'polished_deepslate', COPPER = 'waxed_cut_copper', DARK = 'tinted_glass';
const slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;
const WATER = 'water[level=0]';

// Rectangles are inclusive. `spawn` is the box of floors where hostile mobs have to spawn.
// zone: main = runs from the AFK spot, hands = you stand at it, nether = the other dimension.
export const FARMS = [
  { key: 'creeper', name: 'Creeper farm', item: 'Gunpowder, plus string from spiders', zone: 'main', works: true, x: [58, 79], z: [-79, -58], h: 47, spawn: [28, 44],
    setup: ['Put a water bucket in all 60 dispensers.', 'Put 12 of any one item in one hopper of each ground clock. There are two clocks, one per side.', 'Water should come out on one pulse and go back in on the next.'] },
  { key: 'mob', name: 'Spider / mob farm', item: 'String, plus bones, arrows, gunpowder and rotten flesh', zone: 'main', works: true, x: [-80, -59], z: [-79, -58], h: 47, spawn: [28, 44],
    setup: ['Put a water bucket in all 60 dispensers.', 'Put 12 of any one item in one hopper of each ground clock. There are two clocks, one per side.', 'Water should come out on one pulse and go back in on the next.'] },
  { key: 'drowned', name: 'Drowned farm', item: 'Copper ingots', zone: 'main', x: [-80, -59], z: [58, 79], h: 30, spawn: [12, 24], note: 'Zombies fall into a water tank and turn into drowned, so it works away from an ocean.' },
  { key: 'iron', name: 'Iron farm', item: 'Iron ingots, plus poppies', zone: 'main', works: true, x: [55, 79], z: [58, 79], h: 46, rate: 'Up to about 650 an hour from two cells',
    setup: ['Put 3 villagers in each glass pod and an adult zombie in the cell behind the shutter.', 'Name-tag both zombies so they don’t despawn.', 'Watch the first dusk: the shutters should close, all the villagers should lie down, then the shutters open again.', 'If players on the server skip the night right at dusk, villagers can miss their sleep and iron pauses until the next night.'] },
  { key: 'tree', name: 'Tree farm', item: 'Logs', zone: 'hands', x: [-43, -18], z: [-111, -86], h: 9 },
  { key: 'bamboo', name: 'Bamboo farm', item: 'Bamboo', zone: 'main', works: true, x: [8, 37], z: [-101, -86], h: 24, rate: 'About 11,800 an hour',
    setup: ['Put one hopper minecart on each of the 12 loops and give it a push.', 'Every loop unloads into one of the three barrels at the west end.'] },
  { key: 'smelter', name: 'Super smelter', item: 'One storey each for stone, smooth stone, glass and smooth quartz', zone: 'main', works: true, x: [86, 97], z: [-42, -11], h: 32, rate: 'Up to 5,760 items an hour per storey, 23,040 in all',
    setup: ['Put a hopper minecart on each parking rail, two per storey: one for items, one for fuel.', 'Fill the item chest and the fuel chest, then press the start button once.', 'Keep one storey to one material.'] },
  { key: 'kelp', name: 'Kelp farm', item: 'Kelp, for smelter fuel', zone: 'main', x: [86, 101], z: [6, 29], h: 13 },
  { key: 'cobble', name: 'Cobblestone generator', item: 'Cobblestone', zone: 'hands', x: [86, 99], z: [36, 49], h: 7 },
  { key: 'witch', name: 'Witch farm', item: 'Redstone dust', zone: 'main', x: [-28, -10], z: [86, 104], h: 18, spawn: [2, 8], witch: true, note: 'Has to sit exactly on a real swamp hut, so the hut decides where the whole site goes.' },
  { key: 'portal', name: 'Nether portal', item: 'Gold, quartz and blaze rods arrive here', zone: 'link', x: [14, 24], z: [86, 94], h: 9 },
  { key: 'wheat', name: 'Villager wheat farm', item: 'Wheat, plus seeds', zone: 'main', works: true, x: [-110, -87], z: [-42, -19], h: 18, rate: 'Roughly 1,000 an hour from 12 fields',
    setup: ['Put one jobless villager in each of the 12 fields. Break two glass blocks to get him in, then seal it.', 'Before he takes the composter, throw him 8 stacks of wheat seeds so he can’t pick up wheat.', 'Put one hopper minecart on each of the 60 loops and give it a push.'] },
  { key: 'annex', name: 'Sorting annex', item: 'Room for 216 more item types, on top of the Hub’s 120', zone: 'sort', works: true, x: [-112, -87], z: [86, 111], h: 18,
    setup: ['Spawn golems in each bay, the same as in the Hub.', 'Put one of an item in a chest to claim that chest for it.', 'Anything no chest has claimed ends in the Misc barrel on the bottom floor.'], note: 'The lift from the Hub’s Misc barrels to the overhead belt comes with the belts phase.' },
  { key: 'cane', name: 'Sugar cane farm', item: 'Sugar cane', zone: 'main', works: true, x: [-102, -87], z: [6, 37], h: 24, rate: 'About 1,800 an hour',
    setup: ['Put one hopper minecart on each of the 12 loops and give it a push.', 'Every loop unloads into one of the three barrels at the north end.'] },
  { key: 'gold', name: 'Gold farm', item: 'Gold ingots', zone: 'nether', x: [-38, -9], z: [136, 165], h: 38 },
  { key: 'barter', name: 'Bartering station', item: 'Nether quartz', zone: 'nether', x: [-3, 8], z: [144, 157], h: 8 },
  { key: 'blaze', name: 'Blaze farm', item: 'Blaze rods', zone: 'nether', x: [16, 34], z: [141, 159], h: 14, note: 'Has to be built around a real fortress spawner, and you stand within 16 blocks of it.' },
];

// Reserved plots, outlined in white. farm: inside the mob range, so any farm fits. shop: corners just past
// the mob range but still loaded, for new shops or more sorting.
export const ROOM = [
  { name: 'Farm plot A', kind: 'farm', x: [42, 57], z: [-103, -86] }, { name: 'Farm plot B', kind: 'farm', x: [-60, -47], z: [-101, -86] },
  { name: 'Farm plot C', kind: 'farm', x: [-52, -32], z: [86, 104] }, { name: 'Farm plot D', kind: 'farm', x: [30, 52], z: [86, 104] },
  { name: 'Farm plot E', kind: 'farm', x: [-104, -87], z: [41, 56] }, { name: 'Farm plot F', kind: 'farm', x: [-102, -87], z: [-58, -45] }, { name: 'Farm plot G', kind: 'farm', x: [86, 101], z: [-60, -45] },
  { name: 'Shop plot NE', kind: 'shop', x: [86, 111], z: [-112, -87] }, { name: 'Shop plot NW', kind: 'shop', x: [-112, -87], z: [-112, -87] },
  { name: 'Shop plot SE', kind: 'shop', x: [86, 111], z: [86, 111] },
];

const mid = ([a, b]) => Math.floor((a + b) / 2);
/** Farthest hostile spawn floor from the AFK spot, and the simulation distance (chunks) the farm needs. */
export function reach(f) {
  const far = (r) => Math.max(Math.abs(r[0] - AFK[0]), Math.abs(r[1] - AFK[2])), fx = far(f.x), fz = far(f.z);
  const dy = Math.max(...(f.spawn || [0, f.h]).map(y => Math.abs(y - AFK[1])));
  return { blocks: Math.round(Math.hypot(fx, fz, dy)), flat: Math.round(Math.hypot(fx, fz)), chunks: Math.ceil(Math.max(fx, fz) / 16) };
}
/** What the 3D view lists under the model. Boxes are in model coords. */
export const places = () => [
  { name: 'AFK spot', kind: 'afk', lo: [OX - 5, 46, OZ - 5], hi: [OX + 14, 54, OZ + 5], text: `Glass cabin above the Hub’s dome; you stand at y ${AFK[1]}. Every farm marked “from AFK spot” is in range. The dotted lime ring on the ground is the ${REACH}-block limit for hostile mobs.` },
  { name: 'Craftorio', kind: 'site', lo: [OX - 79, 0, OZ - 79], hi: [OX + 78, 44, OZ + 78], text: 'The factory, unchanged. Four belts bring the farms into the Hub’s upper floor.' },
  ...FARMS.map(f => {
    const w = f.x[1] - f.x[0] + 1, d = f.z[1] - f.z[0] + 1, r = reach(f);
    const where = f.zone === 'main' ? `Runs from AFK spot: farthest corner is ${f.spawn ? `${r.blocks} of ${REACH}` : r.flat} blocks away, needs simulation distance ${r.chunks}+.`
      : f.zone === 'hands' ? 'Semi-manual: you stand at the yellow block to work it.'
      : f.zone === 'sort' ? 'Takes over whatever the Hub’s own sorters don’t recognize.'
      : f.zone === 'nether' ? 'In the Nether, so it doesn’t run while you’re at the main AFK spot.' : 'Belt link to the Nether plot.';
    return { name: f.name, kind: f.zone, works: !!f.works, setup: f.setup, lo: [f.x[0] + OX, 0, f.z[0] + OZ], hi: [f.x[1] + OX, f.h, f.z[1] + OZ], text: `${f.item}. ${w} × ${d}, ${f.h} tall. ${f.works ? '' : 'Shape only so far. '}${f.rate ? f.rate + '. ' : ''}${where}${f.note ? ' ' + f.note : ''}` };
  }),
  ...ROOM.map(r => ({ name: r.name, kind: 'room', lo: [r.x[0] + OX, 0, r.z[0] + OZ], hi: [r.x[1] + OX, 12, r.z[1] + OZ],
    text: `Empty ${r.x[1] - r.x[0] + 1} × ${r.z[1] - r.z[0] + 1} plot next to a belt. ${r.kind === 'farm' ? 'Inside the mob range, so any overworld farm can go here.' : 'Outside the mob range but still loaded, so use it for a new shop or more sorters, not a mob farm.'}` })),
];

/** Pieces to download one at a time (pieces.js). Farms that aren't real machines yet are marked `shape`. */
export const pieces = () => [...shops(),
  ...FARMS.map(f => ({ key: f.key, name: f.name, shape: !f.works && f.zone !== 'link',
    group: f.zone === 'nether' ? 'Nether farms' : ['smelter', 'annex', 'portal'].includes(f.key) ? 'Smelting, sorting and travel' : 'Overworld farms' })),
  { key: 'afk', name: 'AFK cabin and lift', group: 'Smelting, sorting and travel' }];

export const extras = () => [...siteExtras(OX, OZ), ...railExtras(OX, OZ)];

export function buildCraftorioFarms(M = Model) {
  const m = new M(...SIZE);
  const set = (x, y, z, b) => { if (m.inBounds(x + OX, y, z + OZ)) m.set(x + OX, y, z + OZ, b); };
  const get = (x, y, z) => m.get(x + OX, y, z + OZ);
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 + OX, y1, z1 + OZ, x2 + OX, y2, z2 + OZ, b);

  const site = buildCraftorio(M), pal = site.palette.map(s => m.pal(s));
  if (m.adopt) m.adopt(site, OX - SITE, 0, OZ - SITE);
  else site.forEach((x, y, z, p) => { m.cells[m.idx(x - SITE + OX, y, z - SITE + OZ)] = pal[p]; });

  const t = { set, get, fill, m };
  m.tag = 'markers';
  // The other dimension: a slab of netherrack with a dark rim, well clear of the site.
  fill(-44, 0, 130, 40, 0, 171, 'netherrack');
  frame(t, [-44, 40], [130, 171], 0, 'crimson_nylium', 2); frame(t, [-44, 40], [130, 171], 0, 'polished_blackstone_bricks');
  const byKey = Object.fromEntries(FARMS.map(f => [f.key, f]));
  for (const f of FARMS) { m.tag = f.key; BUILD[f.key](t, f); }
  m.tag = 'belts'; belts(t, byKey);
  m.tag = 'markers';
  for (const r of ROOM) { frame(t, r.x, r.z, 0, 'white_concrete'); for (const [a, b] of corners(r)) fill(a, 1, b, a, 2, b, r.kind === 'farm' ? 'lime_concrete' : 'light_blue_concrete'); }
  m.tag = 'afk'; afkCabin(t);
  m.tag = 'markers';
  // Edge of the mob range at ground level, dotted.
  const R = Math.sqrt(REACH ** 2 - AFK[1] ** 2);
  for (let i = 0; i < 180; i++) { const a = i * Math.PI / 90, x = Math.round(R * Math.cos(a)), z = Math.round(R * Math.sin(a)); if (!get(x, 0, z)) set(x, 0, z, 'lime_concrete'); }
  return m;
}

// ---------- shared pieces ----------
function frame({ fill }, [x0, x1], [z0, z1], y, b, inset = 0) {
  x0 += inset; x1 -= inset; z0 += inset; z1 -= inset;
  fill(x0, y, z0, x1, y, z0, b); fill(x0, y, z1, x1, y, z1, b); fill(x0, y, z0, x0, y, z1, b); fill(x1, y, z0, x1, y, z1, b);
}
function pad(t, f, floor, rim) { t.fill(f.x[0], 0, f.z[0], f.x[1], 0, f.z[1], floor); frame(t, f.x, f.z, 0, rim); }
const corners = (f, i = 0) => [[f.x[0] + i, f.z[0] + i], [f.x[1] - i, f.z[0] + i], [f.x[0] + i, f.z[1] - i], [f.x[1] - i, f.z[1] - i]];
/** Where you stand to work a farm by hand. */
const stand = ({ set }, x, y, z) => set(x, y, z, 'yellow_concrete');

// Dark mob tower: solid walls, with tinted glass on the two sides facing the Hub so you can see in.
// Mobs spawn on the floors, water flushes them to the middle shaft, and they drop to the kill floor.
function tower(t, f, { wall, accent, floors, inside }) {
  const { set, fill } = t, x = [f.x[0] + 1, f.x[1] - 1], z = [f.z[0] + 1, f.z[1] - 1], cx = mid(x), cz = mid(z), top = f.h - 3;
  pad(t, f, 'stone_bricks', accent);
  for (let y = 5; y <= top; y++) frame(t, x, z, y, wall);
  const gx = f.x[0] > 0 ? x[0] : x[1], gz = f.z[0] > 0 ? z[0] : z[1];
  fill(gx, 6, z[0] + 2, gx, top - 1, z[1] - 2, DARK); fill(x[0] + 2, 6, gz, x[1] - 2, top - 1, gz, DARK);
  for (const [a, b] of corners({ x, z })) fill(a, 1, b, a, top + 1, b, DEEP);
  for (const y of floors) {
    fill(x[0] + 1, y - 1, z[0] + 1, x[1] - 1, y - 1, z[1] - 1, 'stone_bricks');
    fill(cx - 1, y, z[0] + 1, cx + 2, y, z[1] - 1, WATER); fill(x[0] + 1, y, cz - 1, x[1] - 1, y, cz + 2, WATER);
    fill(cx - 1, y - 1, cz - 1, cx + 2, y, cz + 2, 'air');
    inside?.(y, x, z, cx, cz);
  }
  fill(x[0], top, z[0], x[1], top, z[1], wall); frame(t, x, z, top, accent); frame(t, x, z, top + 1, slab('deepslate_tile'));
  // Drop shaft and collection.
  for (let y = 1; y <= 4; y++) frame(t, [cx - 2, cx + 3], [cz - 2, cz + 3], y, 'glass');
  fill(cx - 1, 1, cz - 1, cx + 2, 1, cz + 2, 'hopper[enabled=true,facing=down]');
}

// ---------- farms ----------
const BUILD = {
  creeper(t, f) {
    // Trapdoors under each ceiling leave room for creepers and spiders, but nothing taller.
    flushTower(placed(t, [f.x[0], 0, f.z[0]], 0), { wall: 'deepslate_bricks', accent: 'green_concrete', creepers: true, outward: -1 });
    face(t, f, 'lime_concrete', 'black_concrete');
  },
  mob(t, f) { flushTower(placed(t, [f.x[0], 0, f.z[0]], 0), { wall: 'cobbled_deepslate', accent: 'white_concrete', outward: -1 }); },
  drowned(t, f) {
    tower(t, f, { wall: 'prismarine_bricks', accent: 'oxidized_cut_copper', floors: [15, 19, 23] });
    // Conversion tank under the spawn floors.
    const x = [f.x[0] + 4, f.x[1] - 4], z = [f.z[0] + 4, f.z[1] - 4];
    t.fill(f.x[0] + 1, 5, f.z[0] + 1, f.x[1] - 1, 12, f.z[1] - 1, 'air');
    t.fill(x[0], 5, z[0], x[1], 12, z[1], 'glass'); t.fill(x[0] + 1, 6, z[0] + 1, x[1] - 1, 12, z[1] - 1, WATER); t.fill(x[0], 5, z[0], x[1], 5, z[1], 'prismarine');
    for (const [a, b] of corners(f, 1)) t.fill(a, 1, b, a, 13, b, DEEP);
    t.fill(f.x[0] + 1, 13, f.z[0] + 1, f.x[1] - 1, 13, f.z[1] - 1, 'prismarine'); t.fill(x[0] + 5, 13, z[0] + 5, x[1] - 5, 13, z[1] - 5, WATER);
  },
  iron(t, f) { ironFarm(placed(t, [f.x[0] + 3, 0, f.z[0]], 0)); },
  tree(t, f) {
    const { set, fill } = t;
    pad(t, f, 'grass_block', 'oak_planks');
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const x = f.x[0] + 4 + i * 6, z = f.z[0] + 4 + k * 6; set(x, 0, z, 'dirt');
      if ((i + k) % 3 === 2) { set(x, 1, z, 'oak_sapling[stage=0]'); continue; }
      for (let y = 1; y <= 5; y++) set(x, y, z, 'oak_log[axis=y]');
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = 4; c <= 7; c++) if (Math.abs(a) + Math.abs(b) <= (c < 6 ? 3 : 1) && (a || b || c > 5)) set(x + a, c, z + b, 'oak_leaves[distance=1,persistent=false,waterlogged=false]');
    }
    stand(t, mid(f.x), 0, mid(f.z)); fill(mid(f.x) + 1, 0, f.z[1] - 2, mid(f.x) + 1, 0, f.z[1], 'hopper[enabled=true,facing=south]');
  },
  bamboo(t, f) { rowFarm(placed(t, [f.x[0], 0, f.z[0]], 0), { len: 30, crop: 'bamboo[age=0,leaves=none,stage=0]', accent: 'bamboo_planks', light: 'glowstone' }); },
  // Turned so it runs north-south; local z points west.
  cane(t, f) { rowFarm(placed(t, [f.x[1], 0, f.z[0]], 1), { len: 32, crop: 'sugar_cane[age=0]', wet: true, accent: 'lime_concrete' }); },
  kelp(t, f) {
    const { set, fill } = t, { x, z } = f;
    pad(t, f, 'prismarine_bricks', 'dark_prismarine');
    fill(x[0] + 1, 1, z[0] + 1, x[1] - 1, 10, z[1] - 1, 'glass'); fill(x[0] + 2, 1, z[0] + 2, x[1] - 2, 10, z[1] - 2, WATER);
    for (let a = x[0] + 3; a < x[1] - 1; a += 2) for (let b = z[0] + 3; b < z[1] - 1; b += 2) for (let y = 1; y <= 6 + (a * 3 + b) % 3; y++) set(a, y, b, 'kelp_plant');
    for (const [a, b] of corners(f, 1)) fill(a, 1, b, a, 11, b, 'dark_prismarine');
    frame(t, x, z, 11, slab('dark_prismarine'), 1); fill(mid(x) - 1, 12, mid(z) - 1, mid(x) + 1, 13, mid(z) + 1, 'dried_kelp_block');
  },
  smelter(t, f) {
    // Four storeys of the Ruin's 16-furnace smelter, turned so the fronts face the Hub.
    const { set, fill } = t, { x, z } = f, [x0, x1] = x, [z0, z1] = z;
    for (let n = 0; n < 4; n++) {
      const y = n * 8; fill(x0, y, z0, x1, y, z1, 'smooth_stone'); frame(t, x, z, y, 'bricks');
      const p = placed(t, [x1 - 2, y, z0 + 4], 1); smelter(p.set, p.fill, 0, 1);
      for (let k = z0; k <= z1; k += k + 8 > z1 && k < z1 ? z1 - k : 8) for (const c of x) fill(c, y + 1, k, c, y + 7, k, 'bricks');
      // Ladder in the south end, with a hole through the floor above.
      for (let q = 1; q <= 8; q++) set(x1 - 1, y + q, z1 - 1, 'ladder[facing=west,waterlogged=false]');
      fill(x1, y + 1, z1 - 1, x1, y + 7, z1 - 1, 'bricks');
      for (const k of [z0 + 2, z1 - 3]) set(x0 + 5, y + 7, k, 'lantern[hanging=true,waterlogged=false]');
    }
    fill(x0, 32, z0, x1, 32, z1, 'glass'); frame(t, x, z, 32, 'bricks'); for (let n = 1; n < 4; n++) set(x1 - 1, n * 8, z1 - 1, 'ladder[facing=west,waterlogged=false]');
    for (let n = 0; n < 4; n++) for (const k of [z0 + 2, z1 - 3]) set(x0 + 5, n * 8 + 7, k, 'lantern[hanging=true,waterlogged=false]');
  },
  cobble(t, f) {
    const { set, fill } = t, { x, z } = f, cx = mid(x), cz = mid(z);
    pad(t, f, 'stone_bricks', 'cobblestone');
    // Lava and water either side of a wall of cobblestone, pushed toward the player by pistons.
    fill(x[0] + 2, 1, z[0] + 2, x[1] - 2, 1, z[0] + 6, 'stone_bricks');
    fill(x[0] + 2, 2, z[0] + 2, x[1] - 2, 4, z[0] + 2, 'stone_bricks');
    fill(x[0] + 3, 2, z[0] + 3, x[1] - 3, 2, z[0] + 3, 'lava[level=0]'); fill(x[0] + 3, 2, z[0] + 5, x[1] - 3, 2, z[0] + 5, WATER); fill(x[0] + 3, 2, z[0] + 4, x[1] - 3, 4, z[0] + 4, 'cobblestone');
    for (const a of [x[0] + 2, x[1] - 2]) { fill(a, 1, z[0] + 2, a, 4, z[0] + 6, 'glass'); set(a, 5, z[0] + 4, 'piston[extended=false,facing=south]'); }
    fill(x[0] + 3, 5, z[0] + 4, x[1] - 3, 5, z[0] + 4, 'piston[extended=false,facing=down]');
    fill(x[0] + 3, 0, z[0] + 7, x[1] - 3, 0, z[0] + 7, 'hopper[enabled=true,facing=down]');
    stand(t, cx, 0, cz + 3);
    for (const [a, b] of corners(f)) fill(a, 1, b, a, 6, b, DEEP); frame(t, x, z, 7, slab('cobblestone'));
  },
  witch(t, f) {
    const { set, fill } = t, cx = mid(f.x), cz = mid(f.z);
    pad(t, f, 'mud', 'mangrove_planks');
    // The hut's 7 × 9 spawn area holds the floors; mobs drop out into a water ring.
    const x = [cx - 3, cx + 3], z = [cz - 4, cz + 4];
    fill(x[0] - 3, 0, z[0] - 3, x[1] + 3, 0, z[1] + 3, WATER); fill(x[0], 0, z[0], x[1], 0, z[1], 'spruce_planks');
    for (const y of [1, 4, 7]) fill(x[0], y, z[0], x[1], y, z[1], 'spruce_planks');
    for (const [a, b] of corners({ x, z })) fill(a, 1, b, a, 10, b, 'oak_log[axis=y]');
    for (let y = 1; y <= 10; y++) frame(t, [x[0] - 4, x[1] + 4], [z[0] - 4, z[1] + 4], y, y === 10 ? 'spruce_planks' : DARK);
    fill(x[0] - 3, 10, z[0] - 3, x[1] + 3, 10, z[1] + 3, 'spruce_planks');
    // Witch-hat roof.
    for (let i = 0; i <= 6; i++) fill(cx - 6 + i, 11 + i, cz - 6 + i, cx + 6 - i, 11 + i, cz + 6 - i, 'purple_concrete');
    fill(cx, 18, cz, cx, 18, cz, 'redstone_block');
  },
  portal(t, f) {
    pad(t, f, 'polished_blackstone_bricks', 'gilded_blackstone');
    gate(t, mid(f.x), mid(f.z));
  },
  wheat(t, f) { wheatFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  annex(t, f) {
    const { set, fill } = t, { x, z } = f, E = x[1] - 3, Z = z[0] + 4, posts = [0, 8, 17, 25];
    for (const y of [0, 5, 10, 15]) { fill(x[0], y, z[0], x[1], y, z[1], y === 15 ? 'deepslate_tiles' : 'polished_deepslate'); frame(t, x, z, y, COPPER); }
    for (const y of [0, 5, 10]) for (let q = y + 1; q <= y + 4; q++) frame(t, x, z, q, q === y + 1 || q === y + 4 ? 'deepslate_bricks' : 'waxed_copper_grate');
    for (const a of posts) for (const b of posts) if (!(a % 25) || !(b % 25)) fill(x[0] + a, 1, z[0] + b, x[0] + a, 14, z[0] + b, DEEP);
    // Bottom up, so each floor's drop pipe goes in last.
    [...ANNEX.floors].reverse().forEach((y, i) => annexFloor(i === 1 ? placed(t, [E - 20, y, Z + 17], 2) : placed(t, [E, y, Z], 0), i === 0));
    frame(t, x, z, 16, slab(COPPER)); fill(x[0] + 9, 16, z[0] + 9, x[1] - 9, 16, z[1] - 9, 'waxed_oxidized_cut_copper'); fill(x[0] + 11, 17, z[0] + 11, x[1] - 11, 17, z[1] - 11, 'waxed_oxidized_cut_copper'); fill(x[0] + 12, 18, z[0] + 12, x[1] - 12, 18, z[1] - 12, COPPER);
    // Ladder, door and lights.
    for (let q = 1; q <= 10; q++) set(x[1] - 1, q, z[1] - 1, 'ladder[facing=north,waterlogged=false]');
    fill(x[0] + 13, 1, z[0], x[0] + 14, 3, z[0], 'air');
    for (const y of [4, 9, 14]) for (const a of [3, 9, 16, 22]) for (const b of [2, 9, 16, 23]) if (t.get(x[0] + a, y, z[0] + b) === 0) set(x[0] + a, y, z[0] + b, 'lantern[hanging=true,waterlogged=false]');
  },
  gold(t, f) {
    const { set, fill } = t, cx = mid(f.x), cz = mid(f.z);
    frame(t, f.x, f.z, 0, 'gold_block');
    // Magma floors for zombified piglins around an open drop shaft.
    for (const y of [4, 8]) { fill(f.x[0] + 1, y, f.z[0] + 1, f.x[1] - 1, y, f.z[1] - 1, 'magma_block'); fill(cx - 2, y, cz - 2, cx + 3, y, cz + 3, 'air'); }
    for (const [a, b] of corners(f, 1)) fill(a, 1, b, a, 8, b, 'polished_blackstone_bricks');
    fill(cx - 2, 1, cz - 2, cx + 3, 1, cz + 3, 'hopper[enabled=true,facing=down]');
    // Its own AFK perch, 24+ blocks above the top floor so it doesn't stop spawns.
    fill(cx, 9, cz, cx, 32, cz, 'polished_blackstone_wall[east=none,north=none,south=none,up=true,waterlogged=false,west=none]');
    fill(cx - 2, 33, cz - 2, cx + 2, 33, cz + 2, 'polished_blackstone_bricks'); set(cx, 33, cz, 'lime_concrete');
    for (let y = 34; y <= 36; y++) frame(t, [cx - 2, cx + 2], [cz - 2, cz + 2], y, 'glass'); fill(cx - 2, 37, cz - 2, cx + 2, 37, cz + 2, 'gold_block');
  },
  barter(t, f) {
    const { set, fill } = t, { x, z } = f;
    pad(t, f, 'polished_blackstone_bricks', 'quartz_block');
    // Piglins in small cells, fed gold from droppers above.
    for (let b = z[0] + 2; b <= z[1] - 3; b += 4) for (const a of [x[0] + 2, x[1] - 4]) {
      for (let y = 1; y <= 3; y++) { frame(t, [a, a + 2], [b, b + 2], y, 'glass'); } fill(a, 4, b, a + 2, 4, b + 2, 'gold_block'); set(a + 1, 5, b + 1, 'dropper[facing=down,triggered=false]'); set(a + 1, 0, b + 1, 'soul_sand');
    }
    for (const [a, b] of corners(f)) fill(a, 1, b, a, 7, b, 'quartz_pillar[axis=y]'); frame(t, x, z, 8, slab('smooth_quartz'));
  },
  blaze(t, f) {
    const { set, fill } = t, { x, z } = f, cx = mid(x), cz = mid(z);
    pad(t, f, 'nether_bricks', 'orange_concrete');
    for (let y = 1; y <= 11; y++) frame(t, x, z, y, 'nether_bricks', 2);
    fill(x[0] + 5, 3, z[0] + 2, x[1] - 5, 9, z[0] + 2, DARK); fill(x[1] - 2, 3, z[0] + 5, x[1] - 2, 9, z[1] - 5, DARK);
    fill(cx, 1, cz, cx, 5, cz, 'nether_brick_fence[east=false,north=false,south=false,waterlogged=false,west=false]'); set(cx, 6, cz, 'spawner');
    frame(t, x, z, 12, 'nether_bricks', 2); frame(t, x, z, 13, slab('nether_brick'), 2);
    for (const [a, b] of corners(f, 2)) { fill(a, 1, b, a, 13, b, 'red_nether_bricks'); set(a, 14, b, 'shroomlight'); }
    stand(t, cx, 0, z[0] + 1);
  },
};

// Pixel creeper face on the side away from the site.
function face({ set }, f, skin, dark) {
  const rows = ['........', '........', '.##..##.', '.##..##.', '...##...', '..####..', '..####..', '..#..#..'], z = f.z[0] + 1, x = mid(f.x) - 7;
  rows.forEach((r, j) => [...r].forEach((c, i) => { for (const a of [0, 1]) for (const b of [0, 1]) set(x + i * 2 + a, 45 - j * 2 - b, z, c === '#' ? dark : skin); }));
}
function gate({ set, fill }, cx, z) {
  fill(cx - 2, 1, z, cx + 3, 7, z, 'obsidian'); fill(cx - 1, 2, z, cx + 2, 6, z, 'nether_portal[axis=x]');
}

// ---------- belts ----------
// A 3-wide deck on posts: rail down the middle, copper edges. Straight runs only; `path` turns corners.
function track({ set, get, fill }, pts, y = RAIL) {
  const cells = []; let [x, z] = pts[0]; cells.push([x, z]);
  for (const [X, Z] of pts.slice(1)) while (x !== X || z !== Z) { x += Math.sign(X - x); z += Math.sign(Z - z); cells.push([x, z]); }
  const isRail = (a, b) => /rail/.test(railAt.get(`${a},${y},${b}`) || '');
  for (const [a, b] of cells) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (!isRail(a + i, b + k)) { fill(a + i, y, b + k, a + i, y + 2, b + k, 'air'); set(a + i, y - 1, b + k, i || k ? COPPER : DEEP); }
  const D = { '1,0': 'east', '-1,0': 'west', '0,1': 'south', '0,-1': 'north' }, order = ['north', 'south', 'east', 'west'];
  cells.forEach(([a, b], i) => {
    if (isRail(a, b)) return; // a branch meeting a line that's already there
    const n = [cells[i - 1], cells[i + 1]].filter(Boolean).map(([c, d]) => D[`${c - a},${d - b}`]).sort((p, q) => order.indexOf(p) - order.indexOf(q));
    const s = n.join('_'), shape = n.length < 2 ? (/east|west/.test(s) ? 'east_west' : 'north_south') : s, on = i % 8 === 4 && (shape === 'east_west' || shape === 'north_south');
    const r = on ? `powered_rail[powered=true,shape=${shape},waterlogged=false]` : `rail[shape=${shape},waterlogged=false]`;
    if (on) set(a, y - 1, b, 'redstone_block'); else set(a, y - 1, b, DEEP);
    set(a, y, b, r); railAt.set(`${a},${y},${b}`, r);
    if (i % 8 === 0) { let free = true; for (let q = 1; q < y - 1; q++) if (get(a, q, b)) free = false; if (free) fill(a, get(a, 0, b) ? 1 : 0, b, a, y - 2, b, DEEP); }
  });
}
let railAt = new Map();
function belts(t, f) {
  const { set, fill } = t; railAt = new Map();
  // One line per corner of the belt square, then the trunk into the Hub's upper floor.
  // Trunks run between the shops and the corner plazas, over the round loop.
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const X = sx > 0 ? RING : -RING - 1, Z = sz > 0 ? RING : -RING - 1, tx = sx > 0 ? 27 : -28, tz = sz > 0 ? 12 : -13, wall = sx > 0 ? 22 : -23;
    track(t, [[sx > 0 ? 4 : -5, Z], [X, Z], [X, sz > 0 ? 4 : -5]]);
    // The northwest one comes in from the west instead, to miss the Sawmill's log crane.
    track(t, sx < 0 && sz < 0 ? [[X, -25], [tx, -25], [tx, tz], [wall, tz]] : [[tx, Z], [tx, tz], [wall, tz]]);
    set(wall - sx, RAIL, tz, 'barrel[facing=up,open=false]');
  }
  // Farm outputs: a lift up to belt height at the farm's edge, then a short spur.
  const spur = (from, to) => { track(t, [from, to]); const [x, z] = from; fill(x, 1, z, x, RAIL - 2, z, 'dropper[facing=up,triggered=false]'); };
  const N = -RING - 1, S = RING, E = RING, W = -RING - 1;
  spur([mid(f.tree.x) + 1, f.tree.z[1] + 2], [mid(f.tree.x) + 1, N]); spur([f.bamboo.x[0], f.bamboo.z[1] + 2], [f.bamboo.x[0], N]);
  for (const k of ['witch', 'portal']) spur([mid(f[k].x), f[k].z[0] - 2], [mid(f[k].x), S]);
  for (const k of ['smelter', 'kelp', 'cobble']) { const z = k === 'smelter' ? f[k].z[0] + 25 : mid(f[k].z); spur([f[k].x[0] - 2, z], [E, z]); }
  spur([f.wheat.x[1] + 2, f.wheat.z[0] + 12], [W, f.wheat.z[0] + 12]); spur([f.cane.x[1] + 2, f.cane.z[0]], [W, f.cane.z[0]]);
  // Overflow line: the Hub's unknown items, on a deck above the southwest trunk, to the annex's top floor.
  track(t, [[-23, 12], [-28, 12], [-28, S], [W, S], [W, f.annex.z[0] + 5], [f.annex.x[1] - 1, f.annex.z[0] + 5]], 13);
  t.m.tag = 'annex'; // the intake is part of the annex
  for (const i of [2, 3]) { set(f.annex.x[1] - i, 12, f.annex.z[0] + 5, DEEP); set(f.annex.x[1] - i, 13, f.annex.z[0] + 5, 'rail[shape=east_west,waterlogged=false]'); }
  set(f.annex.x[1] - 3, 12, f.annex.z[0] + 5, 'hopper[enabled=true,facing=down]'); set(f.annex.x[1] - 4, 13, f.annex.z[0] + 5, DEEP);
  t.m.tag = 'belts';
  // Corner towers sit right against the belt.
  for (const k of ['creeper', 'mob', 'drowned', 'iron']) { const x = mid(f[k].x), z = f[k].z[0] < 0 ? f[k].z[0] - 1 : f[k].z[1] + 1; fill(x, 1, z, x, RAIL - 2, z, 'dropper[facing=up,triggered=false]'); }
  // Nether side: a ground line past all three farms to the matching portal.
  const y = 1, z = 133, r = (x, on) => { set(x, y - 1, z, on ? 'redstone_block' : 'polished_blackstone_bricks'); set(x, y, z, on ? 'powered_rail[powered=true,shape=east_west,waterlogged=false]' : 'rail[shape=east_west,waterlogged=false]'); };
  for (let x = mid(f.gold.x); x <= mid(f.blaze.x); x++) if (x < 9 || x > 14) r(x, x % 8 === 0);
  for (const k of ['gold', 'barter', 'blaze']) for (let q = z + 1; q < f[k].z[0]; q++) { set(mid(f[k].x), 1, q, 'rail[shape=north_south,waterlogged=false]'); }
  gate(t, 11, z);
}

// ---------- AFK cabin ----------
// A sealed glass cabin over the spire. High enough to clear the Hub, low enough that every tower's floors
// stay inside 128 blocks. The bubble lift comes up from the Hub roof.
function afkCabin({ set, get, fill }) {
  const [cx, feet, cz] = AFK, y = feet - 1, x = [cx - 4, cx + 4], z = [cz - 4, cz + 4];
  for (let q = y - 1; q > 0 && !get(cx, q, cz); q--) set(cx, q, cz, DEEP);
  fill(x[0], y, z[0], x[1], y, z[1], DEEP); frame({ fill }, x, z, y, COPPER); fill(cx - 1, y, cz - 1, cx + 1, y, cz + 1, 'lime_concrete');
  for (let q = y + 1; q <= y + 4; q++) frame({ fill }, x, z, q, 'glass');
  for (const [a, b] of corners({ x, z })) fill(a, y + 1, b, a, y + 4, b, DEEP);
  fill(x[0], y + 5, z[0], x[1], y + 5, z[1], COPPER); fill(cx - 1, y + 5, cz - 1, cx + 1, y + 5, cz + 1, 'sea_lantern');
  // Lift and catwalk.
  const L = 13; let base = y; while (base > 0 && !get(L, base - 1, 0)) base--;
  for (let q = base; q <= y + 2; q++) { frame({ fill }, [L - 1, L + 1], [-1, 1], q, 'glass'); set(L, q, 0, 'water[level=0]'); }
  fill(x[1] + 1, y, -1, L - 2, y, 1, COPPER); for (const k of [-2, 2]) fill(x[1] + 1, y + 1, k, L - 2, y + 1, k, 'glass');
  fill(L - 1, y + 1, 0, L - 1, y + 2, 0, 'air'); fill(x[1], y + 1, 0, x[1], y + 2, 0, 'air');
}
