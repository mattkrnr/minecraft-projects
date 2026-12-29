// The two autocrafters every Craftorio recipe is made in, after potato_noir's "Auto Crafting" world.
// Both compare the crafter with a lectern showing signal 9. A crafter counts filled and locked slots, so 9 means
// the recipe is complete and it never crafts early. Each is written in local coords and turned into place.
//
// Both are drawn switched off (lever down). A crafter that starts before its lectern shows page 9 crafts early and
// jams, so the order is: book, locked slots, ingredients (and one full recipe in a lane crafter), then the lever.
// scripts/check-crafters.mjs checks them.
import { hop, placed } from './craftorio-machines.js';
import { RECIPES, itemId } from './craftorio-recipes.js';
import { LINE_LAYOUT } from './craftorio-lines.js';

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

// ---------- lane crafter on a mixed line ----------
// The lane crafter for the shops with one hopper line that carries everything, at (x, 8, 3). Every lane has its own item
// filter (the Hub's design, one block wide), so 9 blocks of height and one more behind (z = -1). Filters may stand side
// by side: a filter's signal never passes 3, and next door that is no more than a resting 2.
// A lane only takes in items while its dropper is empty. Without that the first lane would swallow 900 of an item before
// the next one saw any.
export const MIXED = { tall: 9, line: [8, 3], filter: [7, 3], valve: [2, 1, 7] };
/** `direct`: items that drop in from above instead of from the line (bows don't stack, so no filter can hold them). */
export function mixedLane(t, items, direct = []) {
  const { set } = t; laneCrafter(t, items.length); smallStock.lane(t);
  // Output: under the barrel, through the floor and into the line below. Dust from the valve locks the first hopper at
  // rest; it gets there through the block that holds the "empty lane" repeater.
  set(2, 1, 2, 'hopper[enabled=false,facing=down]'); set(2, 1, 6, SMOOTH); set(2, 1, 5, 'repeater[delay=1,facing=south,locked=false,powered=true]');
  set(2, 1, 4, wire({ north: S, south: S, power: 15 })); set(2, 1, 3, wire({ north: S, south: S, power: 14 }));
  items.forEach((item, i) => {
    const x = 3 + i; set(x, 5, 3, hop('down'));
    if (direct.includes(item)) return;
    // Intake, and the lock that holds it while the dropper has something: two torches up from the dropper's comparator.
    set(x, 6, 3, 'hopper[enabled=false,facing=down]');
    set(x, 4, 5, 'redstone_torch[lit=true]'); set(x, 5, 5, SMOOTH); set(x, 5, 4, torch('north', false)); set(x, 6, 4, SMOOTH);
    if (!i) { // The first lane's filter goes over the crafter: on the wall side it would touch the dust that sets the crafter off.
      set(x, 7, 3, hop('west')); set(2, 7, 3, cmp('east', true)); for (const [q, z] of [[2, 3], [1, 3], [1, 4]]) set(q, 6, z, SMOOTH);
      set(1, 7, 3, wire({ east: S, south: S })); set(1, 7, 4, wire({ north: S, south: S })); set(1, 5, 5, SMOOTH); set(1, 6, 5, wire({ north: U, south: S }));
      set(1, 4, 4, SMOOTH); set(1, 5, 4, 'repeater[delay=1,facing=south,locked=false,powered=false]'); set(1, 5, 3, SMOOTH); set(2, 5, 3, torch('east', true));
      return;
    }
    // The other filters, on the wall side.
    set(x, 7, 3, hop('north')); set(x, 7, 2, cmp('south', true)); for (const z of [2, 1, 0]) set(x, 6, z, SMOOTH);
    set(x, 7, 1, wire({ north: S, south: S })); set(x, 7, 0, wire({ north: S, south: S })); set(x, 5, -1, SMOOTH); set(x, 6, -1, wire({ north: S, south: U }));
    set(x, 4, 0, 'glass'); set(x, 5, 0, 'repeater[delay=1,facing=north,locked=false,powered=false]'); set(x, 5, 1, SMOOTH); set(x, 5, 2, torch('south', true));
  });
}

// ---------- small stock ----------
// Compaction and Redstone Works use costly things, so their crafters stop at about 2 stacks instead of 21: otherwise the
// first iron block crafter on the line would take 12,000 iron before anyone else got some. A repeater in the output
// barrel's signal path turns a reading of 2 into a full one. Small crafters need a pitch of 5 for it.
// The glass matters: a solid block there would play the next crafter's note block, and the two would set each other off.
const smallStock = {
  lane: ({ set }) => { set(0, 2, 2, wire({ east: S, north: U, south: S, power: 14 })); set(0, 2, 1, 'glass'); set(0, 3, 1, wire({ east: S, south: S, power: 13 })); set(1, 3, 1, 'repeater[delay=1,facing=west,locked=false,powered=true]'); },
  small: ({ set }) => { set(0, 1, -2, wire({ south: S, east: U })); set(1, 1, -2, SMOOTH); set(1, 2, -2, wire({ west: S, south: S })); set(1, 2, -1, 'repeater[delay=1,facing=north,locked=false,powered=false]'); },
};

export const FILTERED = { deep: 9, line: [3, 5], filter: [3, 4, 1] };

// ---------- where they go ----------
// World coords, like craftorio.js. A lane row starts at `at` and runs the way `k` points (0 east, 1 south, 2 west,
// 3 north), with the lever and barrels on the side away from the wall. A small row steps 4 blocks along the wall.
// Every row leaves the bus rails, the doors and the ladder hole clear.
const BY_MATERIAL = (shop) => RECIPES.filter(r => r.shop === shop && isSmall(r))
  .map((r, i) => [r, i]).sort(([a, i], [b, j]) => lanesOf(a)[0].localeCompare(lanesOf(b)[0]) || i - j).map(([r]) => r.name);
const chunk = (list, a, b) => list.slice(a, b);
const saw = BY_MATERIAL('sawmill').filter(n => n !== 'Wood planks' && n !== 'Ladder');
// How many crafters deep a stone recipe is. The ones that others need are placed so the line passes them in time:
// the first four of tier 1 drop just ahead of whoever uses them, and the deepslate tiles come last on their floor.
const TIERS = [
  ['Cobbled deepslate slab', 'Quartz block', 'Polished deepslate', 'Stone bricks', 'Furnace', 'Cobbled deepslate stairs', 'Cobbled deepslate wall', 'Smooth quartz slab', 'Smooth quartz stairs', 'Smooth stone slab', 'Stone slab', 'Stone stairs', 'Stone button', 'Stone pressure plate'],
  ['Stone brick slab', 'Deepslate bricks', 'Quartz slab', 'Chiseled deepslate', 'Stone brick stairs', 'Stone brick wall', 'Polished deepslate slab', 'Polished deepslate stairs', 'Polished deepslate wall', 'Quartz stairs', 'Quartz pillar', 'Quartz bricks'],
  ['Deepslate brick slab', 'Deepslate brick stairs', 'Deepslate brick wall', 'Chiseled quartz block', 'Chiseled stone bricks', 'Deepslate tiles'],
  ['Deepslate tile slab', 'Deepslate tile stairs', 'Deepslate tile wall'],
];
const tier = (n) => TIERS[n - 1];
export const LAYOUT = [
  // The Sawmill is laid out around its rails (craftorio-rails.js): everything made from planks sits in one line.
  { shop: 'sawmill', floor: 0, small: true, k: 1, at: [15, -53], step: [-4, 0], names: chunk(saw, 0, 5) },
  { shop: 'sawmill', floor: 0, small: true, k: 1, at: [-5, -53], step: [-4, 0], names: chunk(saw, 5) },
  { shop: 'sawmill', floor: 0, small: true, k: 2, at: [-3, -46], step: [0, 0], names: ['Wood planks'] },
  { shop: 'sawmill', floor: 1, small: true, k: 1, at: [-5, -50], step: [0, 0], lift: 1, names: ['Ladder'] },
  { shop: 'sawmill', floor: 1, k: 0, at: [-19, -55], names: ['Wood sign'] },
  { shop: 'sawmill', floor: 1, k: 0, at: [6, -55], names: ['Barrel'] },
  { shop: 'sawmill', floor: 1, k: 2, at: [18, -40], names: ['Scaffolding'] },
  { shop: 'sawmill', floor: 1, k: 2, at: [-8, -40], names: ['Wood fence'] },

  // The Stonemason's crafters share one mixed line, so each has its own filter. Listed in the order the line passes
  // them, from the top floor down. What a crafter makes drops into the line one floor lower, so every recipe sits at
  // least one floor below the ones it needs: raw stone on top, then what is cut from that, and so on.
  { shop: 'stonemason', floor: 3, small: true, filtered: true, k: 0, at: [47, 9], step: [0, -4], names: tier(1).slice(4, 11) },
  { shop: 'stonemason', floor: 3, small: true, filtered: true, k: 2, at: [60, -15], step: [0, 4], names: [...tier(1).slice(11), ...tier(1).slice(0, 4)] },
  { shop: 'stonemason', floor: 2, small: true, filtered: true, k: 2, at: [60, 9], step: [0, -4], names: tier(2).slice(0, 7) },
  { shop: 'stonemason', floor: 2, small: true, filtered: true, k: 0, at: [47, -15], step: [0, 4], names: tier(2).slice(7) },
  { shop: 'stonemason', floor: 1, small: true, filtered: true, k: 0, at: [47, -15], step: [0, 4], names: tier(3) },
  { shop: 'stonemason', floor: 0, small: true, filtered: true, k: 0, at: [47, -3], step: [0, -4], names: tier(4) },

  // Compaction & Utility and Redstone Works (craftorio-lines.js).
  ...LINE_LAYOUT,
];
const FH = 6; // floor height of the Sawmill and the Stonemason
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const spin = ([x, y, z], k) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, y, z]; };

// Shops on the rails keep their own stock first (stockGate). Not the planks: the whole Sawmill runs on them.
const gated = (shop, name, small, capped) => !!small && !capped && name !== 'Wood planks';
/** Every crafter with its settings, in world coords: { name, shop, floor, small, at, out, lectern, lever, inputs, locked }. */
export const CRAFTERS = LAYOUT.flatMap(({ shop, floor, small, filtered = false, k, at, step, names, lift = 0, fh = FH, mixed = false, capped = false, direct = [], recipeShop = shop }) => {
  let [x, z] = at;
  return names.map((name) => {
    const r = RECIPES.find(q => q.name === name && q.shop === recipeShop), items = lanesOf(r), n = items.length, M = small ? SMALL : LANE;
    const o = [x, floor * fh + lift, z], w = (p) => spin(p, k).map((v, i) => v + o[i]);
    if (small) { x += step[0]; z += step[1]; }
    // A lane crafter with an even number of lanes ends in an observer that would feed its neighbor's dust: leave a gap.
    else { const len = LANE.long(n) + (n % 2 ? 0 : 1); x += DIR[k][0] * len; z += DIR[k][1] * len; }
    return { name, shop, recipeShop, floor, fh, lift, mixed, direct, small: !!small, filtered, capped, gated: gated(shop, name, small, capped), k, origin: o, makes: r.makes, slots: r.slots, at: w(M.crafter), out: w(M.out), lectern: w(M.lectern), lever: w(small ? [-1, 2, 1] : [0, 3, 6]),
      inputs: small ? [{ item: items[0], at: w(filtered ? FILTERED.filter : SMALL.input) }] : items.map((item, i) => ({ item, at: w(mixed ? [3 + i, direct.includes(item) ? 5 : 7, 3] : LANE.input(i)), direct: direct.includes(item) })), locked: r.slots.flatMap((s, i) => s ? [] : [i + 1]) };
  });
});

const draw = (c, t) => { if (c.mixed) mixedLane(t, c.inputs.map(i => i.item), c.direct); else if (!c.small) laneCrafter(t, c.inputs.length); else if (c.filtered) filteredCrafter(t); else smallCrafter(t); if (c.gated) stockGate(t); if (c.small && c.capped) smallStock.small(t); };
export function placeCrafters({ set, tag = () => {} }) {
  for (const c of CRAFTERS) { tag(`crafters:${c.shop}`); const t = placed({ set }, c.origin, c.k); if (c.lift) for (const [x, z] of [[0, -2], [1, -2], [0, -1], [-1, 0], [-1, -1], [-1, -2]]) t.set(x, 0, z, SMOOTH); draw(c, t); }
}
let cells;
/** Is this cell part of a crafter? World coords. */
export function inCrafter(x, y, z) {
  if (!cells) { cells = new Set(); placeCrafters({ set: (...c) => cells.add(c.slice(0, 3).join()) }); }
  return cells.has(`${x},${y},${z}`);
}

/** What goes in a filter hopper: 41 of the item, and four renamed sticks so nothing else fits. */
export const filterItems = (name) => [[0, itemId(name), name === 'Honey bottle' ? 10 : 41], // honey stacks to 16, so each one counts for four
  ...[1, 2, 3, 4].map(i => [i, 'stick', 1, `Filler ${i}`])];
/** Stored data for one crafter's blocks: locked slots, the lectern's book, each comparator's signal and its filter. */
export function crafterExtras(c, place) {
  const out = [];
  for (const { item, at: [x, y, z], direct } of c.filtered || c.mixed ? c.inputs : []) if (!direct) out.push({ x, y, z, block: 'hopper', items: filterItems(item) });
  place((x, y, z, b) => {
    const block = b.replace(/\[.*$/, ''), at = { x, y, z, block };
    if (block === 'crafter') out.push({ ...at, off: c.locked.map(i => i - 1) });
    if (block === 'lectern') out.push({ ...at, page: 9 });
    if (block === 'chiseled_bookshelf') out.push({ ...at, items: [[4, 'book', 1]], lastSlot: 4 });
    if (block === 'comparator') {
      const f = c.filtered && c.inputs[0].at, byFilter = f && y === f[1] && Math.abs(x - f[0]) + Math.abs(z - f[2]) === 1;
      out.push({ ...at, signal: byFilter || (c.mixed && y === c.origin[1] + 7) ? 2 : c.gated && y === c.origin[1] + 1 && b.includes('powered=true') ? 5 : b.includes('powered=true') ? 9 : 0 });
    }
  });
  return out;
}
/** The same for every crafter on the site, moved by (ox, oz) into model coords. */
export const siteExtras = (ox, oz) => CRAFTERS.flatMap(c => crafterExtras({ ...c, inputs: c.inputs.map(i => ({ ...i, at: [i.at[0] + ox, i.at[1], i.at[2] + oz] })) }, (set) => {
  const t = placed({ set: (x, y, z, b) => set(x + ox, y, z + oz, b) }, c.origin, c.k); draw(c, t);
}));

// ---------- shop first, then storage ----------
// Keeps a small crafter's output hopper locked until its shop barrel reads 7 (about 740 blocks); what comes after that
// may leave for storage. A chiseled bookshelf whose bottom middle slot was used last reads 5, and the comparator beside
// it passes that on for as long as the barrel's signal, from the dust next to it, is no higher. The shelf belongs
// to the crafter before this one in the row, where it also carries the lever.
export const SHELF = 'chiseled_bookshelf[facing=west,slot_0_occupied=false,slot_1_occupied=false,slot_2_occupied=false,slot_3_occupied=false,slot_4_occupied=true,slot_5_occupied=false]';
export function stockGate({ set }) {
  set(-1, 1, 1, SHELF); set(-1, 1, -3, SHELF); set(-1, 1, -2, cmp('north', true)); // its dust runs over the floor beside the hopper
  set(-1, 1, -1, wire({ north: S, south: S, east: S, power: 5 })); set(-1, 1, 0, wire({ north: S, south: S, power: 4 }));
  set(0, 1, -2, wire({ south: S, east: S, west: S }));
}

// ---------- small crafter on a mixed line ----------
// For the shops that need too many ingredients for one lane each. A hopper line with everything on it runs past a row
// of these at (3, 5), and each has its own item filter (the Hub's design), so it takes only what it needs and the
// rest goes on to the next. No input barrel: once a crafter's stock is full, its share passes down the line.
// 9 deep (x -1 to 7), 5 tall, one every 4 blocks. Tested on 26.4.
export function filteredCrafter(t) {
  const { set } = t; smallCrafter(t);
  set(0, 3, 1, hop('down')); set(1, 3, 1, hop('west')); set(2, 3, 1, hop('west')); set(3, 3, 1, 'hopper[enabled=false,facing=west]');
  set(3, 4, 1, hop('east')); set(4, 4, 1, cmp('west', true)); for (const x of [4, 5, 6]) set(x, 3, 1, SMOOTH);
  set(5, 4, 1, wire({ east: S, west: S })); set(6, 4, 1, wire({ east: S, west: S })); set(7, 2, 1, SMOOTH); set(7, 3, 1, wire({ east: S, west: U }));
  set(6, 1, 1, SMOOTH); set(6, 2, 1, 'repeater[delay=1,facing=east,locked=false,powered=false]'); set(5, 2, 1, SMOOTH); set(4, 2, 1, torch('west', true));
}
