// Craftorio with Farms: the Craftorio site plus every farm that feeds it. Every farm is a
// real machine: craftorio-machines.js, craftorio-farmworks.js, and the Ruin's smelter. `tested` ones ran on a 26.4 server.
//
// Same world coords as craftorio.js: x east, z south, y up, Hub centered on (0, 0).
//   corners   mob and golem towers, inside the square the belt makes around the round loop
//   sides     crop farms, tree, cobblestone, smelter, witch hut
//   far south a separate plot standing in for the Nether
// Belts (craftorio-belts.js): four mixed lines at y=8, one per corner. Each passes its farms and runs into the Hub.
import { Model } from '../model.js';
import { buildCraftorio, pieces as shops } from './craftorio.js';
import { siteExtras, crafterExtras, filteredCrafter } from './craftorio-crafters.js';
import { railExtras } from './craftorio-rails.js';
import { sorterExtras } from './craftorio-sorter.js';
import { smelter } from './ruin.js';
import { hop, placed, rowFarm, flushTower, ironFarm, wheatFarm, annexFloor, ANNEX } from './craftorio-machines.js';

import { cobbleFarm, treeFarm, kelpFarm, drownedTower, witchFarm, goldFarm, barterFarm, blazeFarm, portalCatch, GOLD } from './craftorio-farmworks.js';
import { belts, beltClockItems } from './craftorio-belts.js';

const OX = 124, OZ = 124, SIZE = [248, 64, 306];
const SITE = 79;             // buildCraftorio() trims to a box that starts at (-79, -79)
export const AFK = [0, 49, 0];       // where your feet are
export const REACH = 128;            // hostile mobs only spawn, and only stay, within this distance

const DEEP = 'polished_deepslate', COPPER = 'waxed_cut_copper', DARK = 'tinted_glass';
const slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;
const WATER = 'water[level=0]';

// Rectangles are inclusive. `spawn` is the box of floors where hostile mobs have to spawn.
// zone: main = runs from the AFK spot, hands = you stand at it, nether = the other dimension.
export const FARMS = [
  { key: 'creeper', name: 'Creeper farm', item: 'Gunpowder, plus string from spiders', zone: 'main', works: true, tested: true, x: [58, 79], z: [-79, -58], h: 47, spawn: [28, 44],
    setup: ['Put a water bucket in all 60 dispensers.', 'Put 12 of any one item in one hopper of each ground clock. There are two clocks, one per side.', 'Water should come out on one pulse and go back in on the next.'] },
  { key: 'mob', name: 'Spider / mob farm', item: 'String, plus bones, arrows, gunpowder and rotten flesh', zone: 'main', works: true, tested: true, x: [-80, -59], z: [-79, -58], h: 47, spawn: [28, 44],
    setup: ['Put a water bucket in all 60 dispensers.', 'Put 12 of any one item in one hopper of each ground clock. There are two clocks, one per side.', 'Water should come out on one pulse and go back in on the next.'] },
  { key: 'drowned', name: 'Drowned farm', item: 'Copper ingots', zone: 'main', works: true, tested: true, x: [-80, -59], z: [58, 79], h: 47, spawn: [28, 44], rate: 'Slow: about 10 ingots an hour while you stand there',
    setup: ['Put a water bucket in all 60 dispensers, and 12 of any item in each of the two clocks, in the hopper next to the redstone block.', 'Drink nothing, wear armor, and stand at the low gap on the west side.', 'Give the zombies a minute to turn into drowned before you swing, or they die as zombies.', 'Every so often climb the ladder on the east side and clear the spiders and witches from the high gap.'], note: 'Zombies fall into water and turn into drowned, so it works away from an ocean. Copper only drops when you do the killing.' },
  { key: 'iron', name: 'Iron farm', item: 'Iron ingots, plus poppies', zone: 'main', works: true, tested: true, x: [55, 79], z: [58, 79], h: 46, rate: 'About 300 an hour from two cells',
    setup: ['Put 3 villagers in each glass pod and an adult zombie in the cell behind the shutter.', 'Name-tag both zombies so they don’t despawn.', 'Watch the first dusk: the shutters should close, all the villagers should lie down, then the shutters open again.', 'If players on the server skip the night right at dusk, villagers can miss their sleep and iron pauses until the next night.'] },
  { key: 'tree', name: 'Tree farm', item: 'Logs', zone: 'hands', works: true, tested: true, x: [-43, -18], z: [-111, -86], h: 9, rate: 'About 110 logs from one round of 16 trees',
    setup: ['Lay one rail loop at a time and put a hopper minecart on each of the 12.', 'Plant the saplings and light the edges, then come back with an axe.', 'Chop from the ground up. Take saplings back from storage to replant.'] },
  { key: 'bamboo', name: 'Bamboo farm', item: 'Bamboo', zone: 'main', works: true, tested: true, x: [8, 37], z: [-101, -86], h: 25, rate: 'About 11,800 an hour',
    setup: ['Put one hopper minecart on each of the 12 loops and give it a push.', 'Every loop unloads through one of three hoppers at the east end, onto the belt’s line.'] },
  { key: 'smelter', name: 'Super smelter', item: 'One storey each for stone, smooth stone, glass and smooth quartz', zone: 'main', works: true, tested: true, x: [86, 97], z: [-42, -11], h: 32, rate: 'Up to 5,760 items an hour per storey; the pipe out carries about 9,000',
    setup: ['Put a hopper minecart on each parking rail, two per storey: one for items, one for fuel.', 'Fill the item chest and the fuel chest, then press the start button once.', 'Keep one storey to one material.'] },
  { key: 'kelp', name: 'Kelp farm', item: 'Kelp, for smelter fuel', zone: 'main', works: true, tested: true, x: [86, 101], z: [6, 28], h: 31, rate: 'About 700 dried kelp an hour',
    setup: ['Pour water on the top layer of both kelp rows on every floor, and at both ends of the channel between them.', 'Fill the two barrels beside the smokers with coal or dried kelp blocks.', 'The pistons harvest at sunrise and sunset.'] },
  { key: 'cobble', name: 'Cobblestone generator', item: 'Cobblestone', zone: 'hands', works: true, tested: true, x: [86, 99], z: [36, 49], h: 7, rate: 'As fast as you can mine; each block is back in about two seconds',
    setup: ['Pour the water first, then the lava.', 'Stand on the walkway and mine along the row. A few drops burn, about one in seven.'] },
  { key: 'witch', name: 'Witch farm', item: 'Redstone dust', zone: 'main', works: true, tested: true, x: [-28, -10], z: [86, 104], h: 42, spawn: [2, 8], witch: true, rate: 'About 80 redstone an hour on a real hut with nothing around it lit yet',
    setup: ['Clear the hut, but don’t move the floors: witches only spawn inside its old box.', 'Put a water bucket in all 9 dispensers and 12 of any item in the clock.', 'Fill the bubble wall with water, then break and place the soul sand under it once so the bubbles start.', 'Light up everything else within 128 blocks, or other mobs use up the spawns.', 'If the hut is far from the factory, put a barrel at the last hopper and wait on a pillar straight above, about 125 blocks up.'], note: 'Has to sit exactly on a real swamp hut, so the hut decides where the whole site goes.' },
  { key: 'portal', name: 'Nether portal', item: 'Gold, quartz and blaze rods arrive here', zone: 'link', works: true, tested: true, x: [14, 24], z: [86, 94], h: 9,
    setup: ['Light both portals. Their positions have to match: divide the Overworld x and z by 8.', 'Put one hopper minecart on the loop under the floor.', 'Items only come through while you’re in the Nether, because that’s when the Nether farms run.'] },
  { key: 'wheat', name: 'Villager wheat farm', item: 'Wheat, plus seeds', zone: 'main', works: true, tested: true, x: [-110, -87], z: [-42, -19], h: 19, rate: 'Roughly 1,000 an hour from 12 fields',
    setup: ['Put one jobless villager in each of the 12 fields. Break two glass blocks to get him in, then seal it.', 'Before he takes the composter, throw him 8 stacks of wheat seeds so he can’t pick up wheat.', 'Put one hopper minecart on each of the 60 loops and give it a push.'] },
  { key: 'annex', name: 'Sorting annex', item: 'Room for 216 more item types, on top of the Hub’s 120', zone: 'sort', works: true, x: [-112, -87], z: [86, 111], h: 18,
    setup: ['Spawn golems in each bay, the same as in the Hub.', 'Put one of an item in a chest to claim that chest for it.', 'Anything no chest has claimed ends in the Misc barrel on the bottom floor.'], note: 'A cart on the track above the west bridge brings over what the Hub has no room for.' },
  { key: 'cane', name: 'Sugar cane farm', item: 'Sugar cane', zone: 'main', works: true, tested: true, x: [-102, -87], z: [6, 37], h: 25, rate: 'About 1,800 an hour',
    setup: ['Put one hopper minecart on each of the 12 loops and give it a push.', 'Every loop unloads through one of three hoppers at the north end, onto the belt’s line.'] },
  { key: 'gold', name: 'Gold farm', item: 'Gold ingots', zone: 'nether', works: true, tested: true, x: [-38, -8], z: [136, 165], h: 47, rate: 'About 180 ingots an hour, half of them for the piglins',
    setup: ['Build it on top of the Nether roof, in Nether wastes. Check the biome with F3 at the height of the magma floor.', 'Fill the filter hopper with 41 gold nuggets and 4 renamed sticks. Set the lectern to page 9 of a 15-page book, then flip the lever.', 'Put 50 of any item in the clock on the deck.', 'Wait on a pillar straight above, about 60 blocks over the magma. Any lower and the caves under the roof use up the spawns.'] },
  { key: 'barter', name: 'Bartering station', item: 'Nether quartz', zone: 'nether', works: true, tested: true, x: [-3, 8], z: [144, 157], h: 8, rate: 'One trade per piglin every 8 seconds, as long as there’s gold',
    setup: ['Lead one adult piglin into each of the four cells and name-tag it.', 'Put 10 of any item in the clock.', 'Junk comes too: potions, boots, obsidian and blackstone. Give those a chest in the annex.'] },
  { key: 'blaze', name: 'Blaze farm', item: 'Blaze rods', zone: 'nether', works: true, tested: true, x: [16, 34], z: [141, 159], h: 14, rate: 'About 150 rods an hour with a good sword',
    setup: ['Build it around a real fortress spawner, which has to end up in the middle of the room.', 'Lay one rail loop at a time and put a hopper minecart on each of the 3.', 'Drink Fire Resistance, step in through the door and fight from there. Rods only drop when you do the killing.'] },
];

// Reserved plots, outlined in white. farm: inside the mob range, so any farm fits. shop: corners just past
// the mob range but still loaded, for new shops or more sorting.
export const ROOM = [
  { name: 'Farm plot A', kind: 'farm', x: [46, 58], z: [-103, -88] }, { name: 'Farm plot B', kind: 'farm', x: [-61, -52], z: [-101, -88] },
  { name: 'Farm plot C', kind: 'farm', x: [-53, -37], z: [88, 105] }, { name: 'Farm plot D', kind: 'farm', x: [30, 52], z: [88, 106] },
  { name: 'Farm plot E', kind: 'farm', x: [-104, -87], z: [41, 56] }, { name: 'Farm plot F', kind: 'farm', x: [-101, -88], z: [-61, -51] }, { name: 'Farm plot G', kind: 'farm', x: [86, 101], z: [-60, -45] },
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
  { name: 'Craftorio', kind: 'site', lo: [OX - 79, 0, OZ - 79], hi: [OX + 78, 44, OZ + 78], text: 'The factory, unchanged. Four belts bring what the farms make into the Hub, and one more takes what storage has no room for to the annex.' },
  ...FARMS.map(f => {
    const w = f.x[1] - f.x[0] + 1, d = f.z[1] - f.z[0] + 1, r = reach(f);
    const where = f.zone === 'main' ? `Runs from AFK spot: farthest corner is ${f.spawn ? `${r.blocks} of ${REACH}` : r.flat} blocks away, needs simulation distance ${r.chunks}+.`
      : f.zone === 'hands' ? 'Semi-manual: you stand at the yellow block to work it.'
      : f.zone === 'sort' ? 'Takes whatever the Hub has no room for.'
      : f.zone === 'nether' ? 'In the Nether, so it doesn’t run while you’re at the main AFK spot.' : 'Belt link to the Nether plot.';
    return { name: f.name, kind: f.zone, works: !!f.works, tested: !!f.tested, setup: f.setup, lo: [f.x[0] + OX, 0, f.z[0] + OZ], hi: [f.x[1] + OX, f.h, f.z[1] + OZ], text: `${f.item}. ${w} × ${d}, ${f.h} tall. ${f.rate ? f.rate + '. ' : ''}${where}${f.note ? ' ' + f.note : ''}` };
  }),
  ...ROOM.map(r => ({ name: r.name, kind: 'room', lo: [r.x[0] + OX, 0, r.z[0] + OZ], hi: [r.x[1] + OX, 12, r.z[1] + OZ],
    text: `Empty ${r.x[1] - r.x[0] + 1} × ${r.z[1] - r.z[0] + 1} plot next to a belt. ${r.kind === 'farm' ? 'Inside the mob range, so any overworld farm can go here.' : 'Outside the mob range but still loaded, so use it for a new shop or more sorters, not a mob farm.'}` })),
];

/** Pieces to download one at a time (pieces.js). Farms that aren't real machines yet are marked `shape`. */
export const pieces = () => [...shops(),
  ...FARMS.map(f => ({ key: f.key, name: f.name, shape: !f.works && f.zone !== 'link',
    group: f.zone === 'nether' ? 'Nether farms' : ['smelter', 'annex', 'portal'].includes(f.key) ? 'Smelting, sorting and travel' : 'Overworld farms' })),
  { key: 'afk', name: 'AFK cabin and lift', group: 'Smelting, sorting and travel' }];

export const extras = () => [...siteExtras(OX, OZ), ...railExtras(OX, OZ), ...sorterExtras(OX, OZ),
  ...beltClockItems().map(({ at: [x, y, z], count }) => ({ x: x + OX, y, z: z + OZ, block: 'hopper', items: Array.from({ length: Math.ceil(count / 64) }, (_, i) => [i, 'cobblestone', Math.min(64, count - 64 * i)]) })), ...goldExtras()];
/** The nugget crafter's filter, book and signals. */
function goldExtras() {
  const f = FARMS.find(f => f.key === 'gold'), o = [f.x[0] + OX + GOLD.crafter[0], GOLD.crafter[1], f.z[0] + OZ + GOLD.crafter[2]];
  return crafterExtras({ filtered: true, locked: [], origin: o, inputs: [{ item: 'Gold nugget', at: [o[0] + 3, o[1] + 4, o[2] + 1] }] }, (set) => filteredCrafter(placed({ set }, o, 0)));
}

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
  for (const f of FARMS) { m.tag = f.key; BUILD[f.key](t, f); }
  belts(t);
  m.tag = 'markers';
  for (const r of ROOM) { frame(t, r.x, r.z, 0, 'white_concrete'); for (const [a, b] of corners(r)) fill(a, 1, b, a, 2, b, r.kind === 'farm' ? 'lime_concrete' : 'light_blue_concrete'); }
  m.tag = 'afk'; afkCabin(t);
  m.tag = 'markers';
  // Edge of the mob range at ground level, dotted.
  const R = Math.sqrt(REACH ** 2 - AFK[1] ** 2);
  for (let i = 0; i < 180; i++) { const a = i * Math.PI / 90, x = Math.round(R * Math.cos(a)), z = Math.round(R * Math.sin(a)); if (!get(x, 0, z)) set(x, 0, z, 'lime_concrete'); }
  return m;
}

/** One farm on its own, in world coords, for tests: calls set(x, y, z, block). */
export function buildFarm(key, M = Model) {
  const m = new M(...SIZE), f = FARMS.find(f => f.key === key);
  BUILD[key]({ m, set: (x, y, z, b) => { if (m.inBounds(x + OX, y, z + OZ)) m.set(x + OX, y, z + OZ, b); }, get: (x, y, z) => m.get(x + OX, y, z + OZ), fill: (a, b, c, d, e, g, q) => m.fill(a + OX, b, c + OZ, d + OX, e, g + OZ, q) }, f);
  const out = []; m.forEach((x, y, z, p) => out.push([x - OX, y, z - OZ, m.palette[p]])); return out;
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
  drowned(t, f) { drownedTower(placed(t, [f.x[0], 0, f.z[0]], 0), { wall: 'dark_prismarine', accent: 'oxidized_cut_copper', outward: 1 }); },
  iron(t, f) { ironFarm(placed(t, [f.x[0] + 3, 0, f.z[0]], 0)); },
  tree(t, f) { treeFarm(placed(t, [f.x[1], 0, f.z[1]], 2)); },
  bamboo(t, f) { t.fill(f.x[0], 0, f.z[0], f.x[1], 0, f.z[1], 'smooth_stone'); rowFarm(placed(t, [f.x[1], 1, f.z[1]], 2), { len: 30, crop: 'bamboo[age=0,leaves=none,stage=0]', accent: 'bamboo_planks', light: 'glowstone' }); },
  // Turned so it runs north-south; local z points west.
  cane(t, f) { t.fill(f.x[0], 0, f.z[0], f.x[1], 0, f.z[1], 'smooth_stone'); rowFarm(placed(t, [f.x[1], 1, f.z[0]], 1), { len: 32, crop: 'sugar_cane[age=0]', wet: true, accent: 'lime_concrete' }); },
  kelp(t, f) { kelpFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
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
    // Finished items: all four storeys drop into one pipe at the south end.
    for (let n = 0; n < 4; n++) for (const k of [25, 26]) set(x1 - 3, n * 8 + 1, z0 + k, hop('south')); for (let y = 25; y >= 2; y--) set(x1 - 3, y, z0 + 27, hop('down'));
    fill(x0, 32, z0, x1, 32, z1, 'glass'); frame(t, x, z, 32, 'bricks'); for (let n = 1; n < 4; n++) set(x1 - 1, n * 8, z1 - 1, 'ladder[facing=west,waterlogged=false]');
    for (let n = 0; n < 4; n++) for (const k of [z0 + 2, z1 - 3]) set(x0 + 5, n * 8 + 7, k, 'lantern[hanging=true,waterlogged=false]');
  },
  cobble(t, f) { cobbleFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  witch(t, f) { witchFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  portal(t, f) { portalCatch(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  wheat(t, f) { t.fill(f.x[0], 0, f.z[0], f.x[1], 0, f.z[1], 'smooth_stone'); wheatFarm(placed(t, [f.x[0], 1, f.z[0]], 0)); },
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
  gold(t, f) { goldFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  barter(t, f) { barterFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
  blaze(t, f) { blazeFarm(placed(t, [f.x[0], 0, f.z[0]], 0)); },
};

// Pixel creeper face on the side away from the site.
function face({ set }, f, skin, dark) {
  const rows = ['........', '........', '.##..##.', '.##..##.', '...##...', '..####..', '..####..', '..#..#..'], z = f.z[0] + 1, x = mid(f.x) - 7;
  rows.forEach((r, j) => [...r].forEach((c, i) => { for (const a of [0, 1]) for (const b of [0, 1]) set(x + i * 2 + a, 45 - j * 2 - b, z, c === '#' ? dark : skin); }));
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
