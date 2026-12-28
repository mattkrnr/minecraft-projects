// The two autocrafters every Craftorio recipe is made in, after potato_noir's "Auto Crafting" world.
// Both compare the crafter with a lectern showing signal 9. A crafter counts filled and locked slots, so 9 means
// the recipe is complete and it never crafts early. Each is written in local coords and turned into place.
//
// Both are drawn switched off (lever down). A crafter that starts before its lectern shows page 9 crafts early and
// jams, so the order is: book, locked slots, ingredients (and one full recipe in a lane crafter), then the lever.
// scripts/check-crafters.mjs checks them.
import { hop, placed } from './craftorio-machines.js';
import { RECIPES } from './craftorio-recipes.js';

const SMOOTH = 'smooth_stone';
const wire = (o) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${o[d] || 'none'}`).join(',')},power=${o.power || 0}]`;
const cmp = (f, on = false) => `comparator[facing=${f},mode=compare,powered=${on}]`;
const obs = (f) => `observer[facing=${f},powered=false]`;
const torch = (f, lit) => `redstone_wall_torch[facing=${f},lit=${lit}]`;
const barrel = (f) => `barrel[facing=${f},open=false]`;
const crafter = 'crafter[crafting=false,orientation=down_west,triggered=false]'; // drops straight into the barrel under it
const lectern = (f) => `lectern[facing=${f},has_book=true,powered=false]`;
const S = 'side', U = 'up';

/** Recipes with one ingredient go in the small crafter, the rest in the lane crafter. */
export const isSmall = (r) => new Set(r.slots.filter(Boolean)).size === 1;
export const lanesOf = (r) => r.slots.filter(Boolean);

// ---------- lane crafter ----------
// One lane per filled slot, nearest the crafter first, so items arrive in slot order. n + 3 long (x), 7 deep (z),
// 6 tall counting the barrels. y = 0 is the floor it stands on.
// Droppers fire one after another along the observer line. The crafter holds a finished recipe until every lane has
// stock again, then crafts it and fires the next batch at the same moment, so there is never more than one batch on
// its way. The first recipe goes in by hand. The lever holds the crafter the same way an empty lane does.
export const LANE = { deep: 7, tall: 5, long: (n) => n + 3, crafter: [2, 3, 2], out: [2, 2, 2], lectern: [4, 3, 1], input: (i) => [3 + i, 5, 3] };
export function laneCrafter({ set }, n) {
  // "Full" detector: crafter -> comparator -> dust over the top of the crafter. Its two sides hold the lectern's 9 and
  // the output barrel's signal, which loses 2 on the way, so the machine stops when the barrel reads 12 (about 80% full).
  set(...LANE.out, barrel('west')); set(1, 2, 2, cmp('east')); for (const [x, z] of [[1, 2], [0, 2], [0, 1]]) set(x, 1, z, SMOOTH);
  set(0, 2, 2, wire({ east: S, north: S, south: S, power: 14 })); set(0, 2, 1, wire({ south: S, east: U, power: 13 })); set(1, 2, 1, SMOOTH); set(1, 3, 1, wire({ east: S, west: S, power: 12 }));
  set(2, 2, 1, SMOOTH); set(2, 3, 1, cmp('south')); set(3, 3, 1, cmp('east', true)); set(4, 3, 1, lectern('east'));
  set(2, 3, 0, SMOOTH); set(2, 4, 0, wire({ north: S, south: U })); set(2, 4, 1, SMOOTH); set(2, 5, 1, wire({ north: S, south: S })); set(2, 4, 2, wire({ north: U, south: S }));
  set(...LANE.crafter, crafter);
  // Loop piston: lets go when the crafter fills, and the observer it drags starts the next batch.
  set(3, 3, 0, torch('east', true)); set(4, 3, 0, wire({ south: S, west: S, power: 15 })); set(4, 2, 0, SMOOTH); set(3, 2, 0, SMOOTH);
  set(4, 1, 0, 'sticky_piston[extended=true,facing=west]'); set(3, 1, 0, 'piston_head[facing=west,short=false,type=sticky]'); set(2, 1, 0, obs('down'));
  // "A lane is empty" line, back to both pistons.
  set(4, 1, 1, 'repeater[delay=1,facing=south,locked=false,powered=true]');
  for (const [z, power] of [[2, 11], [3, 12], [4, 13]]) set(4, 1, z, wire({ north: S, south: S, power }));
  set(4, 1, 5, wire({ north: S, south: U, power: 14 }));
  // The same line, around to the crafter's comparator: an empty lane counts as 10 or more on its side, like a full barrel.
  set(2, 1, 6, SMOOTH); set(2, 2, 6, 'repeater[delay=1,facing=east,locked=false,powered=true]'); set(1, 1, 6, SMOOTH); set(1, 2, 6, wire({ north: S, west: S, power: 15 }));
  set(1, 1, 5, SMOOTH); set(1, 2, 5, wire({ south: S, west: S, power: 14 })); set(0, 1, 5, SMOOTH); set(0, 2, 5, wire({ north: S, east: S, power: 15 }));
  set(0, 1, 4, SMOOTH); set(0, 2, 4, 'repeater[delay=1,facing=south,locked=false,powered=true]'); set(0, 1, 3, SMOOTH); set(0, 2, 3, wire({ north: S, south: S, power: 15 }));
  set(0, 2, 6, SMOOTH); set(0, 3, 6, 'lever[face=floor,facing=north,powered=true]');
  for (let i = 0; i < n; i++) {
    const x = 3 + i;
    set(x, 2, 1, i % 2 ? obs('west') : `note_block[instrument=${i ? 'harp' : 'basedrum'},note=0,powered=false]`); // the firing line
    set(x, 2, 2, obs('north')); set(x, 2, 3, SMOOTH); set(x, 2, 4, SMOOTH);
    set(x, 3, 2, hop('west')); set(x, 4, 2, 'composter[level=0]');
    set(x, 3, 3, 'dropper[facing=north,triggered=false]'); set(x, 4, 3, hop('down')); set(x, 5, 3, barrel('south'));
    set(x, 3, 4, cmp('north')); set(x, 3, 5, SMOOTH); set(x, 3, 6, torch('south', true));
    set(x, 1, 6, SMOOTH); set(x, 2, 6, wire({ east: S, west: S, north: i === 1 ? S : '', power: 15 }));
  }
}

// ---------- small crafter ----------
// 4 deep (x), one every 4 blocks along a row (z), 4 tall. Same check, one hopper in. The full signal also locks that
// hopper, so nothing slips in while it crafts. The input barrels of a row line up at x = 0. The lever locks the hopper.
// The comparator's sides hold the lectern (south) and the output barrel (north, less 2), so it stops at 12 as well.
export const SMALL = { deep: 4, tall: 4, pitch: 4, crafter: [0, 2, 0], out: [0, 1, 0], lectern: [1, 2, 2], input: [0, 3, 1] };
export function smallCrafter({ set }) {
  set(...SMALL.crafter, crafter); set(...SMALL.out, barrel('west'));
  for (const [x, z] of [[1, 0], [1, 1], [1, -1], [-1, 1]]) set(x, 1, z, SMOOTH);
  set(1, 2, 0, cmp('west')); set(1, 2, 1, cmp('south', true)); set(...SMALL.lectern, lectern('west'));
  set(0, 1, -1, cmp('south')); set(0, 1, -2, wire({ south: S, east: S })); set(1, 1, -2, wire({ west: S, south: U })); set(1, 2, -1, wire({ north: S, south: S }));
  set(2, 2, 0, SMOOTH); set(2, 3, 0, wire({ east: S, west: U })); set(1, 3, 0, SMOOTH); set(1, 4, 0, wire({ east: S, west: S })); set(0, 3, 0, wire({ east: U, west: S }));
  set(0, 2, 1, 'hopper[enabled=false,facing=north]'); set(...SMALL.input, barrel('west')); set(-1, 2, 1, 'lever[face=floor,facing=north,powered=true]');
}

// ---------- where they go ----------
// World coords, like craftorio.js. A lane row starts at `at` and runs the way `k` points (0 east, 1 south, 2 west,
// 3 north), with the lever and barrels on the side away from the wall. A small row steps 4 blocks along the wall.
// Every row leaves the bus rails, the doors and the ladder hole clear.
const BY_MATERIAL = (shop) => RECIPES.filter(r => r.shop === shop && isSmall(r))
  .map((r, i) => [r, i]).sort(([a, i], [b, j]) => lanesOf(a)[0].localeCompare(lanesOf(b)[0]) || i - j).map(([r]) => r.name);
const chunk = (list, a, b) => list.slice(a, b);
const saw = BY_MATERIAL('sawmill').filter(n => n !== 'Wood planks' && n !== 'Ladder'), stone = BY_MATERIAL('stonemason'), util = BY_MATERIAL('compaction');
export const LAYOUT = [
  // The Sawmill is laid out around its rails (craftorio-rails.js): everything made from planks sits in one line.
  { shop: 'sawmill', floor: 0, small: true, k: 1, at: [16, -53], step: [-4, 0], names: chunk(saw, 0, 5) },
  { shop: 'sawmill', floor: 0, small: true, k: 1, at: [-5, -53], step: [-4, 0], names: chunk(saw, 5) },
  { shop: 'sawmill', floor: 0, small: true, k: 2, at: [-3, -46], step: [0, 0], names: ['Wood planks'] },
  { shop: 'sawmill', floor: 1, small: true, k: 1, at: [-5, -50], step: [0, 0], lift: 1, names: ['Ladder'] },
  { shop: 'sawmill', floor: 1, k: 0, at: [-19, -55], names: ['Wood sign'] },
  { shop: 'sawmill', floor: 1, k: 0, at: [6, -55], names: ['Barrel'] },
  { shop: 'sawmill', floor: 1, k: 2, at: [18, -40], names: ['Scaffolding'] },
  { shop: 'sawmill', floor: 1, k: 2, at: [-8, -40], names: ['Wood fence'] },

  { shop: 'stonemason', floor: 0, small: true, k: 0, at: [47, -17], step: [0, 4], names: chunk(stone, 0, 9) },
  { shop: 'stonemason', floor: 0, small: true, k: 0, at: [52, -17], step: [0, 4], names: chunk(stone, 9, 18) },
  { shop: 'stonemason', floor: 1, small: true, k: 0, at: [47, -17], step: [0, 4], names: chunk(stone, 18, 27) },
  { shop: 'stonemason', floor: 1, small: true, k: 0, at: [52, -17], step: [0, 4], names: chunk(stone, 27) },
  { shop: 'stonemason', floor: 1, k: 1, at: [62, -19], names: ['Blast furnace'] },

  { shop: 'redstone', floor: 0, k: 0, at: [-19, 38], names: ['Dispenser', 'Observer', 'Dropper'] },
  { shop: 'redstone', floor: 0, k: 2, at: [13, 53], names: ['Piston', 'Comparator', 'Powered rail'] },
  { shop: 'redstone', floor: 1, k: 0, at: [-19, 38], names: ['Target block', 'Copper bulb', 'Hopper', 'Bow'] },
  { shop: 'redstone', floor: 1, k: 2, at: [13, 53], names: ['Note block', 'Activator rail', 'Repeater'] },
  { shop: 'redstone', floor: 2, k: 0, at: [-19, 33], names: ['TNT', 'Tripwire hook', 'Redstone lamp', 'Redstone torch', 'Lever'] },
  { shop: 'redstone', floor: 2, k: 2, at: [13, 48], names: ['Rail', 'Daylight detector', 'Detector rail'] },
  { shop: 'redstone', floor: 2, small: true, k: 1, at: [10, 52], step: [-4, 0], names: ['Redstone block', 'Honey block'] },

  { shop: 'compaction', floor: 0, small: true, k: 0, at: [-57, -17], step: [0, 4], names: chunk(util, 0, 9) },
  { shop: 'compaction', floor: 0, small: true, k: 0, at: [-51, -17], step: [0, 4], names: chunk(util, 9) },
  { shop: 'compaction', floor: 1, k: 3, at: [-63, 18], names: ['Lantern', 'Item frame', 'Concrete powder'] },
  { shop: 'compaction', floor: 1, k: 1, at: [-48, -19], names: ['Shulker box', 'Torch', 'Firework rocket'] },
];
const FH = 6; // floor height of every shop
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const spin = ([x, y, z], k) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, y, z]; };

/** Every crafter with its settings, in world coords: { name, shop, floor, small, at, out, lectern, lever, inputs, locked }. */
export const CRAFTERS = LAYOUT.flatMap(({ shop, floor, small, k, at, step, names, lift = 0 }) => {
  let [x, z] = at;
  return names.map((name) => {
    const r = RECIPES.find(q => q.name === name && q.shop === shop), items = lanesOf(r), n = items.length, M = small ? SMALL : LANE;
    const o = [x, floor * FH + lift, z], w = (p) => spin(p, k).map((v, i) => v + o[i]);
    if (small) { x += step[0]; z += step[1]; }
    // A lane crafter with an even number of lanes ends in an observer that would feed its neighbor's dust: leave a gap.
    else { const len = LANE.long(n) + (n % 2 ? 0 : 1); x += DIR[k][0] * len; z += DIR[k][1] * len; }
    return { name, shop, floor, lift, small: !!small, k, origin: o, makes: r.makes, slots: r.slots, at: w(M.crafter), out: w(M.out), lectern: w(M.lectern), lever: w(small ? [-1, 2, 1] : [0, 3, 6]),
      inputs: small ? [{ item: items[0], at: w(SMALL.input) }] : items.map((item, i) => ({ item, at: w(LANE.input(i)) })), locked: r.slots.flatMap((s, i) => s ? [] : [i + 1]) };
  });
});

export function placeCrafters({ set, tag = () => {} }) {
  for (const c of CRAFTERS) { tag(`crafters:${c.shop}`); const t = placed({ set }, c.origin, c.k); if (c.lift) for (const [x, z] of [[0, -2], [1, -2], [0, -1]]) t.set(x, 0, z, SMOOTH); c.small ? smallCrafter(t) : laneCrafter(t, c.inputs.length); }
}
let cells;
/** Is this cell part of a crafter? World coords. */
export function inCrafter(x, y, z) {
  if (!cells) { cells = new Set(); placeCrafters({ set: (...c) => cells.add(c.slice(0, 3).join()) }); }
  return cells.has(`${x},${y},${z}`);
}

/** Stored data for one crafter's blocks: locked slots, the lectern's book and each comparator's signal. */
export function crafterExtras(c, place) {
  const out = [];
  place((x, y, z, b) => {
    const block = b.replace(/\[.*$/, ''), at = { x, y, z, block };
    if (block === 'crafter') out.push({ ...at, off: c.locked.map(i => i - 1) });
    if (block === 'lectern') out.push({ ...at, page: 9 });
    if (block === 'comparator') out.push({ ...at, signal: b.includes('powered=true') ? 9 : 0 });
  });
  return out;
}
/** The same for every crafter on the site, moved by (ox, oz) into model coords. */
export const siteExtras = (ox, oz) => CRAFTERS.flatMap(c => crafterExtras(c, (set) => {
  const t = placed({ set: (x, y, z, b) => set(x + ox, y, z + oz, b) }, c.origin, c.k); c.small ? smallCrafter(t) : laneCrafter(t, c.inputs.length);
}));

// ---------- small crafter on a mixed line ----------
// For the shops that need too many ingredients for one lane each. A hopper line with everything on it runs past a row
// of these at (3, 5), and each has its own item filter (the Hub's design), so it takes only what it needs and the
// rest goes on to the next. No input barrel: once a crafter's stock is full, its share passes down the line.
// 9 deep (x -1 to 7), 5 tall, one every 4 blocks. Tested on 26.4; no shop uses it yet.
export const FILTERED = { deep: 9, line: [3, 5], filter: [3, 4, 1] };
export function filteredCrafter(t) {
  const { set } = t; smallCrafter(t);
  set(0, 3, 1, hop('down')); set(1, 3, 1, hop('west')); set(2, 3, 1, hop('west')); set(3, 3, 1, 'hopper[enabled=false,facing=west]');
  set(3, 4, 1, hop('east')); set(4, 4, 1, cmp('west', true)); for (const x of [4, 5, 6]) set(x, 3, 1, SMOOTH);
  set(5, 4, 1, wire({ east: S, west: S })); set(6, 4, 1, wire({ east: S, west: S })); set(7, 2, 1, SMOOTH); set(7, 3, 1, wire({ east: S, west: U }));
  set(6, 1, 1, SMOOTH); set(6, 2, 1, 'repeater[delay=1,facing=east,locked=false,powered=false]'); set(5, 2, 1, SMOOTH); set(4, 2, 1, torch('west', true));
}
