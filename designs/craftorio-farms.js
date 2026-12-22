// Craftorio with Farms: the Craftorio site plus every farm that feeds it, to judge space and pick the
// AFK spot. Farms are true-to-size shapes with no working redstone yet.
//
// Same world coords as craftorio.js: x east, z south, y up, Hub centered on (0, 0).
//   corners   mob and golem towers, inside the square the belt makes around the round loop
//   sides     crop farms, tree, cobblestone, smelter, witch hut
//   far south a separate plot standing in for the Nether
// Belts: four mixed lines at y=8, one per corner. Each collects its farms and runs into the Hub's upper
// floor, since everything goes through the sorters anyway.
import { Model } from '../model.js';
import { buildCraftorio } from './craftorio.js';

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
  { key: 'creeper', name: 'Creeper farm', item: 'Gunpowder', zone: 'main', x: [58, 79], z: [-79, -58], h: 30, spawn: [6, 24] },
  { key: 'mob', name: 'Spider / mob farm', item: 'String', zone: 'main', x: [-80, -59], z: [-79, -58], h: 30, spawn: [6, 24] },
  { key: 'drowned', name: 'Drowned farm', item: 'Copper ingots', zone: 'main', x: [-80, -59], z: [58, 79], h: 30, spawn: [12, 24], note: 'Zombies fall into a water tank and turn into drowned, so it works away from an ocean.' },
  { key: 'iron', name: 'Iron farm', item: 'Iron ingots', zone: 'main', x: [58, 79], z: [58, 79], h: 22, note: 'Kept far from the wheat villagers so the two don’t share beds.' },
  { key: 'tree', name: 'Tree farm', item: 'Logs', zone: 'hands', x: [-43, -18], z: [-111, -86], h: 9 },
  { key: 'bamboo', name: 'Bamboo farm', item: 'Bamboo', zone: 'main', x: [8, 37], z: [-101, -86], h: 13 },
  { key: 'smelter', name: 'Super smelter', item: 'Stone, smooth stone, glass, smooth quartz', zone: 'main', x: [86, 97], z: [-42, -11], h: 10 },
  { key: 'kelp', name: 'Kelp farm', item: 'Kelp, for smelter fuel', zone: 'main', x: [86, 101], z: [6, 29], h: 13 },
  { key: 'cobble', name: 'Cobblestone generator', item: 'Cobblestone', zone: 'hands', x: [86, 99], z: [36, 49], h: 7 },
  { key: 'witch', name: 'Witch farm', item: 'Redstone dust', zone: 'main', x: [-28, -10], z: [86, 104], h: 18, spawn: [2, 8], witch: true, note: 'Has to sit exactly on a real swamp hut, so the hut decides where the whole site goes.' },
  { key: 'portal', name: 'Nether portal', item: 'Gold, quartz and blaze rods arrive here', zone: 'link', x: [14, 24], z: [86, 94], h: 9 },
  { key: 'wheat', name: 'Villager wheat farm', item: 'Wheat', zone: 'main', x: [-110, -87], z: [-42, -19], h: 10 },
  { key: 'cane', name: 'Sugar cane farm', item: 'Sugar cane', zone: 'main', x: [-102, -87], z: [6, 37], h: 13 },
  { key: 'gold', name: 'Gold farm', item: 'Gold ingots', zone: 'nether', x: [-38, -9], z: [136, 165], h: 38 },
  { key: 'barter', name: 'Bartering station', item: 'Nether quartz', zone: 'nether', x: [-3, 8], z: [144, 157], h: 8 },
  { key: 'blaze', name: 'Blaze farm', item: 'Blaze rods', zone: 'nether', x: [16, 34], z: [141, 159], h: 14, note: 'Has to be built around a real fortress spawner, and you stand within 16 blocks of it.' },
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
      : f.zone === 'nether' ? 'In the Nether, so it doesn’t run while you’re at the main AFK spot.' : 'Belt link to the Nether plot.';
    return { name: f.name, kind: f.zone, lo: [f.x[0] + OX, 0, f.z[0] + OZ], hi: [f.x[1] + OX, f.h, f.z[1] + OZ], text: `${f.item}. ${w} × ${d}, ${f.h} tall. ${where}${f.note ? ' ' + f.note : ''}` };
  }),
];

export function buildCraftorioFarms() {
  const m = new Model(...SIZE);
  const set = (x, y, z, b) => { if (m.inBounds(x + OX, y, z + OZ)) m.set(x + OX, y, z + OZ, b); };
  const get = (x, y, z) => m.get(x + OX, y, z + OZ);
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 + OX, y1, z1 + OZ, x2 + OX, y2, z2 + OZ, b);

  const site = buildCraftorio(), pal = site.palette.map(s => m.pal(s));
  site.forEach((x, y, z, p) => { m.cells[m.idx(x - SITE + OX, y, z - SITE + OZ)] = pal[p]; });

  const t = { set, get, fill };
  // The other dimension: a slab of netherrack with a dark rim, well clear of the site.
  fill(-44, 0, 130, 40, 0, 171, 'netherrack');
  frame(t, [-44, 40], [130, 171], 0, 'crimson_nylium', 2); frame(t, [-44, 40], [130, 171], 0, 'polished_blackstone_bricks');
  const byKey = Object.fromEntries(FARMS.map(f => [f.key, f]));
  for (const f of FARMS) BUILD[f.key](t, f);
  belts(t, byKey);
  afkCabin(t);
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
    // Trapdoors under each ceiling leave room for creepers but not for anything taller.
    tower(t, f, { wall: 'deepslate_bricks', accent: 'green_concrete', floors: [7, 11, 15, 19, 23], inside: (y, x, z, cx, cz) => {
      for (let a = x[0] + 2; a < x[1]; a += 3) for (let b = z[0] + 2; b < z[1]; b += 3) if (Math.abs(a - cx) > 2 && Math.abs(b - cz) > 2) t.set(a, y + 2, b, 'dark_oak_trapdoor[facing=north,half=top,open=false,powered=false,waterlogged=false]');
    } });
    face(t, f, 'lime_concrete', 'black_concrete');
  },
  mob(t, f) {
    tower(t, f, { wall: 'cobbled_deepslate', accent: 'white_concrete', floors: [7, 11, 15, 19, 23] });
    // Cobwebs on the roof corners mark which tower this is.
    const y = f.h - 1; for (const [a, b] of corners(f, 3)) for (let i = -1; i <= 1; i++) { t.set(a + i, y, b, 'cobweb'); t.set(a, y, b + i, 'cobweb'); }
  },
  drowned(t, f) {
    tower(t, f, { wall: 'prismarine_bricks', accent: 'oxidized_cut_copper', floors: [15, 19, 23] });
    // Conversion tank under the spawn floors.
    const x = [f.x[0] + 4, f.x[1] - 4], z = [f.z[0] + 4, f.z[1] - 4];
    t.fill(f.x[0] + 1, 5, f.z[0] + 1, f.x[1] - 1, 12, f.z[1] - 1, 'air');
    t.fill(x[0], 5, z[0], x[1], 12, z[1], 'glass'); t.fill(x[0] + 1, 6, z[0] + 1, x[1] - 1, 12, z[1] - 1, WATER); t.fill(x[0], 5, z[0], x[1], 5, z[1], 'prismarine');
    for (const [a, b] of corners(f, 1)) t.fill(a, 1, b, a, 13, b, DEEP);
    t.fill(f.x[0] + 1, 13, f.z[0] + 1, f.x[1] - 1, 13, f.z[1] - 1, 'prismarine'); t.fill(x[0] + 5, 13, z[0] + 5, x[1] - 5, 13, z[1] - 5, WATER);
  },
  iron(t, f) {
    const { set, fill } = t, cx = mid(f.x), cz = mid(f.z);
    pad(t, f, 'smooth_stone', 'iron_block');
    // Golem platform with water pushing to a center kill chute, villager pod above it.
    const x = [f.x[0] + 2, f.x[1] - 2], z = [f.z[0] + 2, f.z[1] - 2];
    for (const [a, b] of corners(f, 2)) fill(a, 1, b, a, 10, b, DEEP);
    fill(x[0], 9, z[0], x[1], 9, z[1], 'smooth_stone'); for (let y = 10; y <= 11; y++) frame(t, x, z, y, y === 10 ? 'stone_bricks' : 'glass');
    fill(x[0] + 1, 10, z[0] + 1, x[1] - 1, 10, z[1] - 1, WATER);
    fill(cx - 1, 9, cz - 1, cx + 2, 10, cz + 2, 'air');
    for (let y = 1; y <= 8; y++) frame(t, [cx - 2, cx + 3], [cz - 2, cz + 3], y, 'glass');
    fill(cx - 1, 6, cz - 1, cx + 2, 6, cz + 2, 'lava[level=0]'); fill(cx - 1, 1, cz - 1, cx + 2, 1, cz + 2, 'hopper[enabled=true,facing=down]');
    // Pod: villagers in beds, a zombie to scare them.
    const p = [cx - 4, cx + 5], q = [cz - 4, cz + 5];
    for (const [a, b] of corners({ x: p, z: q })) fill(a, 10, b, a, 20, b, DEEP);
    fill(p[0], 15, q[0], p[1], 15, q[1], 'spruce_planks');
    for (let y = 16; y <= 19; y++) frame(t, p, q, y, 'glass');
    for (const [a, b] of corners({ x: p, z: q })) fill(a, 16, b, a, 20, b, DEEP);
    for (let i = 0; i < 4; i++) { set(p[0] + 1 + i * 2, 16, q[0] + 1, 'white_bed[facing=north,occupied=false,part=head]'); set(p[0] + 1 + i * 2, 16, q[0] + 2, 'white_bed[facing=north,occupied=false,part=foot]'); set(p[0] + 1 + i * 2, 16, q[1] - 1, 'fletching_table'); }
    fill(p[0], 20, q[0], p[1], 20, q[1], 'smooth_stone'); fill(cx, 21, cz, cx + 1, 22, cz + 1, 'iron_block');
  },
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
  // Rows of cane or bamboo between piston walls, stacked in tiers, under glass.
  bamboo(t, f) { rows(t, f, { crop: 'bamboo[age=1,leaves=none,stage=0]', soil: 'mud', accent: 'bamboo_planks', post: 'stripped_bamboo_block[axis=y]', tall: 4, tiers: [1, 7] }); },
  cane(t, f) { rows(t, f, { crop: 'sugar_cane[age=0]', soil: 'mud', accent: 'lime_concrete', post: 'stripped_birch_log[axis=y]', tall: 3, tiers: [1, 7], water: true }); },
  kelp(t, f) {
    const { set, fill } = t, { x, z } = f;
    pad(t, f, 'prismarine_bricks', 'dark_prismarine');
    fill(x[0] + 1, 1, z[0] + 1, x[1] - 1, 10, z[1] - 1, 'glass'); fill(x[0] + 2, 1, z[0] + 2, x[1] - 2, 10, z[1] - 2, WATER);
    for (let a = x[0] + 3; a < x[1] - 1; a += 2) for (let b = z[0] + 3; b < z[1] - 1; b += 2) for (let y = 1; y <= 6 + (a * 3 + b) % 3; y++) set(a, y, b, 'kelp_plant');
    for (const [a, b] of corners(f, 1)) fill(a, 1, b, a, 11, b, 'dark_prismarine');
    frame(t, x, z, 11, slab('dark_prismarine'), 1); fill(mid(x) - 1, 12, mid(z) - 1, mid(x) + 1, 13, mid(z) + 1, 'dried_kelp_block');
  },
  smelter(t, f) {
    const { set, fill } = t, { x, z } = f, a = x[0] + 3, b = x[1] - 3;
    pad(t, f, 'smooth_stone', 'bricks');
    // Two facing banks of furnaces, hoppers above and below, minecart line over the top.
    for (let k = z[0] + 2; k <= z[1] - 2; k++) for (const [c, face] of [[a, 'east'], [b, 'west']]) {
      for (const y of [1, 4]) { set(c, y, k, 'hopper[enabled=true,facing=down]'); set(c, y + 1, k, `furnace[facing=${face},lit=true]`); set(c, y + 2, k, 'hopper[enabled=true,facing=down]'); }
      set(c, 7, k, k % 8 ? 'rail[shape=north_south,waterlogged=false]' : 'powered_rail[powered=true,shape=north_south,waterlogged=false]');
    }
    for (let k = z[0]; k <= z[1]; k += k + 8 > z[1] && k < z[1] ? z[1] - k : 8) { for (const c of x) fill(c, 1, k, c, 9, k, 'bricks'); fill(x[0], 9, k, x[1], 9, k, 'bricks'); }
    fill(x[0], 9, z[0], x[0], 9, z[1], 'bricks'); fill(x[1], 9, z[0], x[1], 9, z[1], 'bricks'); fill(x[0] + 1, 10, z[0], x[1] - 1, 10, z[1], 'glass');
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
  wheat(t, f) {
    const { set, fill } = t, { x, z } = f;
    pad(t, f, 'grass_block', 'hay_block');
    for (const a of [x[0] + 2, x[1] - 10]) for (const b of [z[0] + 2, z[1] - 10]) {
      fill(a, 0, b, a + 8, 0, b + 8, 'farmland[moisture=7]'); fill(a, 1, b, a + 8, 1, b + 8, 'wheat[age=7]');
      set(a + 4, 0, b + 4, WATER); set(a + 4, 1, b + 4, 'composter[level=0]');
    }
    // Glasshouse over all four plots.
    for (let y = 1; y <= 7; y++) frame(t, x, z, y, 'glass'); frame(t, x, z, 7, 'spruce_planks');
    for (let i = 0; i < 3; i++) { fill(x[0] + 4 * i, 8 + i, z[0], x[0] + 4 * i + 3, 8 + i, z[1], 'glass'); fill(x[1] - 4 * i - 3, 8 + i, z[0], x[1] - 4 * i, 8 + i, z[1], 'glass'); }
    for (const a of [x[0], mid(x), x[1]]) for (const b of [z[0], mid(z), z[1]]) fill(a, 1, b, a, 7, b, 'stripped_spruce_log[axis=y]');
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

function rows(t, f, { crop, soil, accent, post, tall, tiers, water }) {
  const { set, fill } = t, { x, z } = f, alongX = x[1] - x[0] > z[1] - z[0];
  const U = alongX ? x : z, V = alongX ? z : x, p = (u, y, v, b) => alongX ? set(u, y, v, b) : set(v, y, u, b);
  pad(t, f, 'smooth_stone', accent);
  // Each tier, across: plants | piston wall | plants, twice, with a collection lane between.
  for (const y of tiers) for (let u = U[0] + 1; u < U[1]; u++) for (const c of [V[0] + 4, V[1] - 4]) {
    for (const v of [c - 1, c + 1]) { p(u, y, v, soil); for (let i = 1; i <= tall; i++) p(u, y + i, v, crop); }
    p(u, y, c, 'smooth_stone'); p(u, y + 1, c, 'smooth_stone'); p(u, y + 2, c, 'piston[extended=false,facing=north]'); p(u, y + 3, c, 'observer[facing=north,powered=false]');
    for (const v of [c - 2, c + 2]) p(u, y, v, water ? WATER : 'hopper[enabled=true,facing=down]');
  }
  const us = []; for (let u = U[0]; u < U[1] - 3; u += 8) us.push(u); us.push(U[1]);
  for (let y = 1; y <= 12; y++) for (const v of V) for (let u = U[0]; u <= U[1]; u++) if (us.includes(u)) p(u, y, v, post); else if (y > 1 && y !== 6) p(u, y, v, 'glass'); else p(u, y, v, accent);
  for (const u of us) for (let v = V[0]; v <= V[1]; v++) p(u, 12, v, post);
  fill(x[0], 13, z[0], x[1], 13, z[1], 'glass'); frame(t, x, z, 13, slab('smooth_stone'));
}
// Pixel creeper face on the side away from the site.
function face({ set }, f, skin, dark) {
  const rows = ['........', '........', '.##..##.', '.##..##.', '...##...', '..####..', '..####..', '..#..#..'], z = f.z[0] + 1, x = mid(f.x) - 7;
  rows.forEach((r, j) => [...r].forEach((c, i) => { for (const a of [0, 1]) for (const b of [0, 1]) set(x + i * 2 + a, 23 - j * 2 - b, z, c === '#' ? dark : skin); }));
}
function gate({ set, fill }, cx, z) {
  fill(cx - 2, 1, z, cx + 3, 7, z, 'obsidian'); fill(cx - 1, 2, z, cx + 2, 6, z, 'nether_portal[axis=x]');
}

// ---------- belts ----------
// A 3-wide deck on posts: rail down the middle, copper edges. Straight runs only; `path` turns corners.
function track({ set, get, fill }, pts, y = RAIL) {
  const cells = []; let [x, z] = pts[0]; cells.push([x, z]);
  for (const [X, Z] of pts.slice(1)) while (x !== X || z !== Z) { x += Math.sign(X - x); z += Math.sign(Z - z); cells.push([x, z]); }
  const isRail = (a, b) => /rail/.test(railAt.get(`${a},${b}`) || '');
  for (const [a, b] of cells) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (!isRail(a + i, b + k)) { fill(a + i, y, b + k, a + i, y + 2, b + k, 'air'); set(a + i, y - 1, b + k, i || k ? COPPER : DEEP); }
  const D = { '1,0': 'east', '-1,0': 'west', '0,1': 'south', '0,-1': 'north' }, order = ['north', 'south', 'east', 'west'];
  cells.forEach(([a, b], i) => {
    if (isRail(a, b)) return; // a branch meeting a line that's already there
    const n = [cells[i - 1], cells[i + 1]].filter(Boolean).map(([c, d]) => D[`${c - a},${d - b}`]).sort((p, q) => order.indexOf(p) - order.indexOf(q));
    const s = n.join('_'), shape = n.length < 2 ? (/east|west/.test(s) ? 'east_west' : 'north_south') : s, on = i % 8 === 4 && (shape === 'east_west' || shape === 'north_south');
    const r = on ? `powered_rail[powered=true,shape=${shape},waterlogged=false]` : `rail[shape=${shape},waterlogged=false]`;
    if (on) set(a, y - 1, b, 'redstone_block'); else set(a, y - 1, b, DEEP);
    set(a, y, b, r); railAt.set(`${a},${b}`, r);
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
  for (const k of ['tree', 'bamboo']) spur([mid(f[k].x) + 1, f[k].z[1] + 2], [mid(f[k].x) + 1, N]);
  for (const k of ['witch', 'portal']) spur([mid(f[k].x), f[k].z[0] - 2], [mid(f[k].x), S]);
  for (const k of ['smelter', 'kelp', 'cobble']) spur([f[k].x[0] - 2, mid(f[k].z)], [E, mid(f[k].z)]);
  for (const k of ['wheat', 'cane']) spur([f[k].x[1] + 2, mid(f[k].z)], [W, mid(f[k].z)]);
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
