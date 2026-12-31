// The Sorting Hub's ground floor: hopper filters for everything the factory makes, and two golem bays for the rest.
//
// One long hopper line under the ceiling passes three rows of filters. A slice is one block wide: a filter hopper under
// the line, a hopper that its comparator unlocks, and two barrels, 54 stacks in all. When an item's barrels are full the
// filter fills up too and the line carries on. What no filter takes (shulker boxes don't stack, and anything new) goes to
// the golems. A line hopper right over another one only passes on what that one can't take, so if the golems ever stop,
// the leftovers run on to the overflow and the filters never notice.
//
//   y 6  line        y 5  filter, comparator, dust      y 4  locked hopper, dust     y 3  barrel, torch, repeater
//   y 2  hopper      y 1  barrel
import { RECIPES, itemId } from './craftorio-recipes.js';

export const LINE_Y = 6, WEST = -18, EAST = 20;
/** `front`: z of the barrels. `back`: which way the redstone lies. `flow`: which way the line runs. In the order the line passes them. */
export const FILTER_ROWS = [
  { key: 'south', front: 8, back: -1, flow: 'west', skip: [] },
  { key: 'middle', front: -3, back: 1, flow: 'east', skip: [] },
  { key: 'north', front: -6, back: -1, flow: 'west', skip: [-8] }, // the chain down to the planks lane comes through there
];
const made = (shop) => RECIPES.filter(r => r.shop === shop && !['Shulker box', 'Bow'].includes(r.name)).map(r => r.name);
const SOUTH = ['Stone', 'Smooth stone', 'Cobblestone', 'Cobbled deepslate', ...made('stonemason').filter(n => n !== 'Blast furnace')];
const MIDDLE = [...made('sawmill'), 'Wood log', 'Oak sapling', 'Bamboo', 'String', 'Wheat', 'Wheat seeds', 'Sugar cane', 'Dried kelp', 'Bone', 'Arrow', 'Rotten flesh', 'Gunpowder', 'Glass', 'Smooth quartz', 'Quartz', 'Sand', 'Coal', 'Iron ingot', 'Copper ingot', 'Gold ingot', 'Redstone', 'Glowstone dust', 'Blaze rod', 'Honey block'];
const NORTH = ['Blast furnace', ...made('compaction'), ...made('redstone')].filter(n => n !== 'Honey block');
/** What the golems are left with. Nothing to set up: they claim an empty chest per item. */
export const LEFTOVERS = ['Shulker box', 'Shulker shell', 'Leather', 'White dye', 'White wool', 'Honey bottle', 'Gravel', 'Poppy', 'Spider eye', 'Sugar', 'Glass bottle'];

/** Every filter: { item, id, row, x, z, stack }. */
export const FILTERS_BY_ROW = FILTER_ROWS.map((r, n) => {
  const xs = []; for (let x = WEST; x <= EAST; x++) if (!r.skip.includes(x)) xs.push(x); if (r.flow === 'west') xs.reverse();
  const items = [SOUTH, MIDDLE, NORTH][n]; if (items.length > xs.length) throw new Error(`${r.key} row: ${items.length} items for ${xs.length} filters`);
  return items.map((item, i) => ({ item, id: itemId(item), row: r.key, x: xs[i], z: r.front }));
});
export const SORTED = FILTERS_BY_ROW.flat();
/** Signs and honey bottles stack to 16, so each one counts for four. */
const by16 = (item) => /sign$|^Honey bottle$|^Ender pearl$/.test(item);
export const sorterItems = (item) => [[0, itemId(item), by16(item) ? 10 : 41], ...[1, 2, 3, 4].map(i => [i, 'stick', 1, `Filler ${i}`])];

const S = 'side', SMOOTH = 'smooth_stone', hop = (f, on = true) => `hopper[enabled=${on},facing=${f}]`;
const wire = (o, power) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${o[d] || 'none'}`).join(',')},power=${power}]`;
/** One slice. `beside`: whether there's another one to the west and to the east, whose dust joins this one's. */
export function slice({ set }, x, front, back, beside = {}) {
  const z = (d) => front + back * d, b = back < 0 ? 'north' : 'south', f = back < 0 ? 'south' : 'north', ew = { ...(beside.west && { west: S }), ...(beside.east && { east: S }) };
  set(x, 5, front, hop(b)); set(x, 5, z(1), `comparator[facing=${f},mode=compare,powered=true]`);
  for (const d of [1, 2, 3]) set(x, 4, z(d), SMOOTH);
  set(x, 5, z(2), wire({ ...ew, [f]: S, [b]: S }, 2)); set(x, 5, z(3), wire({ ...ew, [f]: S, [b]: S }, 1));
  set(x, 3, z(4), SMOOTH); set(x, 4, z(4), wire({ ...ew, [f]: 'up', ...(beside.west || beside.east ? {} : { [b]: S }) }, 0));
  set(x, 2, z(3), 'glass'); set(x, 3, z(3), `repeater[delay=1,facing=${b},locked=false,powered=false]`); set(x, 3, z(2), SMOOTH);
  set(x, 3, z(1), `redstone_wall_torch[facing=${f},lit=true]`); // under the block beside the locked hopper
  set(x, 4, front, hop('down', false)); set(x, 3, front, `barrel[facing=${f},open=false]`); set(x, 2, front, hop('down')); set(x, 1, front, `barrel[facing=${f},open=false]`);
}

// ---------- the line ----------
const step = (path) => { const out = [path[0]]; for (const [X, Y, Z] of path.slice(1)) { let [x, y, z] = out[out.length - 1]; while (x !== X || y !== Y || z !== Z) { x += Math.sign(X - x); y += Math.sign(Y - y); z += Math.sign(Z - z); out.push([x, y, z]); } } return out; };
/** Corner points of the hopper lines, from first to last. */
export const SORT_LINES = {
  // From the end of the whole trip, over all three rows, and down the west side to the overflow.
  main: [[16, 7, 7], [16, 6, 7], [21, 6, 7], [21, 6, 8], [-19, 6, 8], [-19, 6, -3], [21, 6, -3], [21, 6, -6], [-20, 6, -6], [-20, 5, -6], [-22, 5, -6], [-22, 1, -6]],
  // What no filter took: from under the end of the main line, along the aisle's ceiling to the golems.
  golems: [[-19, 5, -6], [-19, 5, -5], [20, 5, -5], [20, 4, -5], [22, 4, -5], [22, 4, 10], [18, 4, 10], [18, 4, 12], [18, 1, 12]],
};
export const lineSteps = (key) => step(SORT_LINES[key]);
const way = ([x, y, z], [X, Y, Z]) => Y < y ? 'down' : X > x ? 'east' : X < x ? 'west' : Z > z ? 'south' : 'north';

// ---------- golem bays ----------
// A golem gives up after ten chests, so a bay has 8 double chests plus one overflow chest, whose hoppers pass on what the
// bay has no room for. Going west from x: copper chest (the golems' pickup, a hopper over it), a 2-wide aisle with chests
// on both sides, the overflow chest over a hopper, one more hopper. The last bay ends in a Misc barrel.
export const BAYS = 2, PITCH = 7, BAY_EAST = 18, BAY_Z = 11, PER_BAY = 8;
const chest = (id, facing, type) => `${id}[facing=${facing},type=${type},waterlogged=false]`, HANGING = 'lantern[hanging=true,waterlogged=false]';

export function placeSorter({ set, fill }) {
  for (const [n, row] of FILTERS_BY_ROW.entries()) { const { front, back } = FILTER_ROWS[n], xs = new Set(row.map(f => f.x)); for (const { x } of row) slice({ set }, x, front, back, { west: xs.has(x - 1), east: xs.has(x + 1) }); }
  for (const key of ['main', 'golems']) { const cs = lineSteps(key); cs.slice(0, -1).forEach((c, i) => set(...c, hop(way(c, cs[i + 1])))); }
  set(...SORT_LINES.main.at(-1), 'barrel[facing=up,open=false]'); // the overflow. With the farms it's a hopper on the way to the annex
  // Alarm: a comparator on the overflow lights two lamps and rings a bell.
  set(-21, 1, -6, 'comparator[facing=west,mode=compare,powered=false]');
  set(-20, 1, -6, wire({ west: S, south: S }, 0)); for (const z of [-5, -4]) set(-20, 1, z, wire({ north: S, south: S }, 0));
  set(-20, 1, -3, 'repeater[delay=1,facing=north,locked=false,powered=false]'); for (const y of [1, 2]) set(-20, y, -2, 'redstone_lamp[lit=false]'); set(-19, 1, -2, 'bell[attachment=floor,facing=north,powered=false]');
  for (let n = 0; n < BAYS; n++) {
    const x = BAY_EAST - n * PITCH, z = BAY_Z, a = z + 1, b = z + 2, last = n === BAYS - 1;
    for (const w of [x, x - 5, x - 6]) for (const s of [z, z + 3]) { fill(w, 1, s, w, 2, s, 'polished_deepslate'); set(w, 3, s, 'waxed_cut_copper_slab[type=bottom,waterlogged=false]'); }
    set(x, 1, a, chest('waxed_copper_chest', 'west', 'right')); set(x, 1, b, chest('waxed_copper_chest', 'west', 'left'));
    if (n) set(x, 2, a, 'glass'); set(x, 2, b, 'glass');
    for (const e of [x - 1, x - 3]) for (const y of [1, 2]) {
      set(e, y, z, chest('chest', 'south', 'left')); set(e - 1, y, z, chest('chest', 'south', 'right'));
      set(e, y, z + 3, chest('chest', 'north', 'right')); set(e - 1, y, z + 3, chest('chest', 'north', 'left'));
    }
    set(x - 5, 1, a, hop('west')); set(x - 5, 1, b, 'polished_deepslate');
    set(x - 5, 2, a, chest('chest', 'east', 'left')); set(x - 5, 2, b, chest('chest', 'east', 'right'));
    set(x - 6, 1, a, last ? 'barrel[facing=up,open=false]' : hop('west')); set(x - 6, 1, b, 'polished_deepslate');
    set(x - 6, 2, a, 'glass'); set(x - 6, 2, b, 'glass');
  }
  for (const [z, xs] of [[-12, [-17, -5, 5, 13]], [-4, [-17, -13, -6, 5, 13]], [9, [-17, -13, -6, 5, 13]], [12, [-6, 9, 15]]]) for (const x of xs) set(x, 6, z, HANGING);
  for (const x of [-18, -9, 0, 9, 18]) for (const z of [-9, -2, 5]) set(x, 13, z, HANGING);
}
/** What the filters need stored in .litematic files, moved by (ox, oz). */
export const sorterExtras = (ox, oz) => SORTED.flatMap(({ item, x, z }) => { const back = FILTER_ROWS.find(r => r.front === z).back; return [
  { x: x + ox, y: 5, z: z + oz, block: 'hopper', items: sorterItems(item) }, { x: x + ox, y: 5, z: z + back + oz, block: 'comparator', signal: 2 }]; });
