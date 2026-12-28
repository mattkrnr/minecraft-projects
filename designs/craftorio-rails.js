// Rails and item filters that join the Hub to the shops. The Sawmill is done; the other shops follow the same pattern.
//
// Each lane is one track with chest minecarts bouncing between its ends, no redstone timing. A cart carries one item,
// picks it up from a hopper over the track at the Hub and drops it into hoppers under the track in the shop. Output
// lanes work the other way and carry a mix. In the Hub they empty into a hopper line with one item filter per bus
// (after the "Craftorio Filter Row Test" build). A bus that's full lets its item pass on, and whatever no filter
// takes goes to the golem sorters. So everything, planks included, passes the Hub before it's used again.
import { hop, placed, clock } from './craftorio-machines.js';
import { CRAFTERS } from './craftorio-crafters.js';
import { itemId } from './craftorio-recipes.js';

const DEEP = 'polished_deepslate', SMOOTH = 'smooth_stone', BLOCK = 'redstone_block', GLASS = 'glass';
const dust = (...on) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => { const h = on.find(o => o.startsWith(d)); return `${d}=${h ? (h.endsWith('^') ? 'up' : 'side') : 'none'}`; }).join(',')},power=0]`;
const DIRS = [['east', 1, 0], ['west', -1, 0], ['south', 0, 1], ['north', 0, -1]];
const key = (x, y, z) => `${x},${y},${z}`;

// ---------- lanes ----------
// Corner points [x, y, z]. Between two points a lane runs straight, one block down or up per step when y changes.
// Listed from the Hub end to the shop end. The lanes are in building order, east to west: rails join any loose end beside
// them, and this way every new lane runs along finished track.
// `wait`: ends where the cart stops under (or over) a hopper until the clock launches it.
export const LANES = [
  { name: 'Output, ground floor', shop: 'sawmill', wait: ['hub'], path: [[9, 13, -9], [3, 13, -9], [3, 13, -10], [3, 8, -15], [3, 8, -36], [3, 0, -44], [3, 0, -49], [-19, 0, -49], [-19, 0, -50], [18, 0, -50]] },
  { name: 'Output, second floor', shop: 'sawmill', wait: ['hub'], path: [[9, 13, -8], [2, 13, -8], [2, 13, -10], [2, 8, -15], [2, 8, -36], [2, 7, -37], [2, 7, -47], [-19, 7, -47], [-19, 7, -48], [18, 7, -48]] },
  { name: 'Planks express', shop: 'sawmill', wait: ['hub', 'shop'], path: [[1, 13, -8], [1, 13, -10], [1, 8, -15], [1, 8, -36], [1, 0, -44], [1, 0, -46]] },
  { name: 'Bamboo', item: 'Bamboo', shop: 'sawmill', wait: ['hub'], path: [[0, 8, -11], [0, 8, -34], [0, 12, -38], [0, 12, -43], [18, 12, -43]] },
  { name: 'String', item: 'String', shop: 'sawmill', wait: ['hub'], path: [[-1, 8, -12], [-1, 8, -34], [-1, 12, -38], [-1, 12, -45], [18, 12, -45]] },
  { name: 'Slabs', item: 'Wood slab', shop: 'sawmill', wait: ['hub'], path: [[-2, 8, -13], [-2, 8, -34], [-2, 12, -38], [-2, 12, -50], [18, 12, -50]] },
  { name: 'Sticks', item: 'Stick', shop: 'sawmill', wait: ['hub'], path: [[-3, 8, -14], [-3, 8, -34], [-3, 12, -38], [-3, 12, -45], [-17, 12, -45], [-17, 12, -50], [-4, 12, -50]] },
  { name: 'Planks, second floor', item: 'Wood planks', shop: 'sawmill', wait: ['hub'], path: [[-4, 8, -15], [-4, 8, -34], [-4, 12, -38], [-4, 12, -43], [-19, 12, -43], [-19, 12, -52], [18, 12, -52]] },
  { name: 'Planks, ground floor', item: 'Wood planks', shop: 'sawmill', wait: ['hub'], path: [[-10, 1, -11], [-2, 1, -11], [-2, 1, -34], [-2, 5, -38], [-2, 5, -51], [-19, 5, -51], [-19, 5, -53], [18, 5, -53]] },
  { name: 'Logs', item: 'Wood log', shop: 'sawmill', wait: ['hub', 'shop'], path: [[-12, 1, -13], [-3, 1, -13], [-3, 1, -34], [-3, 5, -38], [-3, 5, -47]] },
];
/** Every cell of a lane, in order. */
export function cellsOf(path) {
  const out = [path[0]];
  for (const [X, Y, Z] of path.slice(1)) { let [x, y, z] = out[out.length - 1]; while (x !== X || z !== Z) { x += Math.sign(X - x); z += Math.sign(Z - z); y += Math.sign(Y - y); out.push([x, y, z]); } }
  return out;
}

// ---------- Hub filter line ----------
// Runs west along z = -8 at y = 12, over one filter per bus. `x` is the filter, `to` the cell just over the lane.
// Chains at y = 9 carry each bus to its lane; they nest, so none of them cross.
const LINE = { y: 12, z: -8, east: 9, west: -13 };
export const FILTERS = [
  { item: 'Bamboo', lane: 'Bamboo', x: 0, to: [0, 9, -11] }, { item: 'String', lane: 'String', x: -2, to: [-1, 9, -12] },
  { item: 'Wood slab', lane: 'Slabs', x: -4, to: [-2, 9, -13] }, { item: 'Stick', lane: 'Sticks', x: -6, to: [-3, 9, -14] },
  { item: 'Wood planks', lane: 'Planks, second floor', x: -8, to: [-4, 9, -15] },
  { item: 'Wood planks', lane: 'Planks, ground floor', x: -10, to: [-10, 2, -11] }, { item: 'Wood log', lane: 'Logs', x: -12, to: [-12, 2, -13] },
];

// ---------- launch clocks ----------
// A hopper clock (craftorio-machines.js) whose observer sends one short pulse each time it swings, about every
// 40 seconds with 100 items in it. The pulse powers the stop blocks behind waiting carts, which launches them.
export const CLOCK_ITEMS = 100;
export const CLOCKS = [
  { name: 'Hub, second floor', part: 'hub', at: [-5, 7, 2], k: 2 },
  { name: 'Hub, ground floor', part: 'hub', at: [-21, 0, -11], k: 3 },
  { name: 'Sawmill, planks express', part: 'sawmill', at: [-12, 0, -40], k: 3 },
];
function placeClocks(parts) {
  const rep = (f, delay = 1) => `repeater[delay=${delay},facing=${f},locked=false,powered=false]`;
  for (const c of CLOCKS) {
    const t = placed({ set: parts[c.part] }, c.at, c.k); clock(t);
    t.set(2, 1, 3, 'observer[facing=north,powered=false]'); t.set(2, 1, 4, rep('north', 4)); t.set(2, 1, 5, dust('north', 'south'));
  }
  // Second floor of the Hub: a sheet of dust, with a repeater into the stop behind each cart. Then up a stair of
  // blocks to the stop above the filter line, where the planks express waits.
  const h = parts.hub, wires = new Set(), wire = (x, y, z) => wires.add(key(x, y, z));
  for (let z = -4; z >= -8; z--) wire(-7, 8, z);
  for (let x = -6; x <= 0; x++) wire(x, 8, -8);
  // Carts bump if two neighbors take a corner together, so String, Sticks and every other pair of lanes that turn side
  // by side leave 14 ticks apart (`late`).
  for (const [x, stop, late] of [[0, -10], [-1, -11, 1], [-2, -12], [-3, -13, 1], [-4, -14]]) { for (let z = -9; z > stop + 1 + (late ? 1 : 0); z--) wire(x, 8, z); h(x, 8, stop + 1, rep('south', late ? 4 : 1)); if (late) h(x, 8, stop + 2, rep('south', 4)); }
  h(1, 8, -8, rep('west')); for (let x = 2; x <= 7; x++) wire(x, 8, -8); wire(7, 8, -7);
  for (let i = 1; i <= 5; i++) { h(7 - i, 7 + i, -7, DEEP); wire(7 - i, 8 + i, -7); }
  // A second stair to the two output lanes.
  for (let i = 1; i <= 5; i++) { h(7 + i, 7 + i, -7, DEEP); wire(7 + i, 8 + i, -7); }
  for (const z of [-7, -8, -9]) { h(13, 12, z, DEEP); wire(13, 13, z); }
  for (const x of [11, 12]) for (const z of [-8, -9]) h(x, 12, z, DEEP);
  h(12, 13, -8, rep('east', 4)); h(11, 13, -8, rep('east', 4)); h(12, 13, -9, rep('east')); wire(11, 13, -9);
  // Ground floor of the Hub.
  for (const q of [[-15, -13], [-15, -12], [-15, -11], [-14, -11]]) wire(q[0], 1, q[1]);
  h(-14, 1, -13, rep('west')); h(-13, 1, -11, rep('west', 4)); h(-12, 1, -11, rep('west', 4));
  // Sawmill: around the planks crafter and onto the express's stop block.
  const m = parts.sawmill; for (let x = -6; x <= -4; x++) wire(x, 1, -42); m(-3, 1, -42, rep('west')); for (let x = -2; x <= 0; x++) wire(x, 1, -42); for (let z = -43; z >= -47; z--) wire(0, 1, z); wire(1, 1, -47);
  // The same pulse climbs beside the planks crafter to the end of the log lane.
  for (let i = 1; i <= 4; i++) { m(-6, i, -42 - i, SMOOTH); wire(-6, 1 + i, -42 - i); }
  for (const z of [-47, -48]) { m(-6, 4, z, SMOOTH); wire(-6, 5, z); } m(-5, 4, -48, SMOOTH); wire(-5, 5, -48); m(-4, 4, -48, SMOOTH); m(-4, 5, -48, rep('west'));
  // Dust joins whatever dust or repeater lies next to it.
  const axis = (x, y, z) => { const f = parts.get(x, y, z).match(/^minecraft:(?:repeater|observer)\[.*facing=(\w+)/)?.[1]; return f && (f === 'east' || f === 'west' ? 'x' : 'z'); };
  for (const w of wires) {
    const [x, y, z] = w.split(',').map(Number), on = [];
    for (const [d, dx, dz] of DIRS) { const n = key(x + dx, y, z + dz); if (wires.has(n) || axis(x + dx, y, z + dz) === (dx ? 'x' : 'z')) on.push(d); else if (wires.has(key(x + dx, y + 1, z + dz))) on.push(`${d}^`); else if (wires.has(key(x + dx, y - 1, z + dz))) on.push(d); }
    if (on.length === 1) on.push({ east: 'west', west: 'east', north: 'south', south: 'north' }[on[0].replace('^', '')]);
    (z > -17 ? h : m)(x, y, z, dust(...on));
  }
}

export function placeRails({ set, get, tag }) {
  cells = new Map();
  const put = (part) => (x, y, z, b) => { tag(`rails:${part}`); set(x, y, z, b); if (/^air/.test(b)) cells.delete(key(x, y, z)); else cells.set(key(x, y, z), /rail\[/.test(b) ? 'track' : part); };
  const hub = put('hub'), saw = put('sawmill');
  hubLine(hub); shopHoppers(saw);
  const taken = new Set(LANES.flatMap(l => cellsOf(l.path).map(c => key(...c))));
  // The bridge's straight rails run a few blocks into the shop. Clear the ones a lane has climbed away from.
  for (const x of new Set(LANES.map(l => l.path.find(c => c[2] <= -16)?.[0] ?? l.path[l.path.length - 1][0]))) for (const y of [1, 8]) for (let z = -37; z <= -34; z++) if (!taken.has(key(x, y, z)) && LANES.some(l => cellsOf(l.path).some(c => c[0] === x && c[1] === y && c[2] === -33))) saw(x, y, z, 'air');
  for (const lane of LANES) layLane(lane, { hub, shop: saw, get, taken });
  placeClocks({ hub, sawmill: saw, get });
}

function hubLine(set) {
  const { y, z, east, west } = LINE;
  for (let x = west; x <= east; x++) set(x, y, z, hop('west'));
  for (let x = 4; x <= east; x++) set(x, y, z - 1, hop('south')); // second unloading strip, beside the first
  // Leftovers: around the end of the line and back east to the golems' first copper chest.
  set(west, y, z, hop('north')); set(west, y, z - 1, hop('north')); set(west, y, z - 2, hop('down'));
  for (let x = west; x < 16; x++) set(x, y - 1, z - 2, hop('east'));
  set(16, y - 1, z - 2, hop('south')); set(16, y - 1, z - 1, hop('south')); for (let q = y - 1; q >= 8; q--) set(16, q, z, hop('down'));
  for (const f of FILTERS) {
    const x = f.x;
    // Filter hopper, the hopper it empties through, and the lock that holds the last 41 items back.
    set(x, y - 1, z, hop('south')); set(x, y - 2, z, 'hopper[enabled=false,facing=north]'); // sideways, so only the locked hopper under it can empty it
    set(x, y - 1, z + 1, 'comparator[facing=north,mode=compare,powered=true]');
    for (const d of [1, 2, 3]) set(x, y - 2, z + d, DEEP);
    set(x, y - 1, z + 2, dust('north', 'south')); set(x, y - 1, z + 3, dust('north', 'south'));
    set(x, y - 3, z + 4, DEEP); set(x, y - 2, z + 4, dust('north^', 'south'));
    set(x, y - 4, z + 3, DEEP); set(x, y - 3, z + 3, 'repeater[delay=1,facing=south,locked=false,powered=false]');
    set(x, y - 3, z + 2, DEEP); set(x, y - 3, z + 1, 'redstone_wall_torch[facing=north,lit=true]');
    // Bus barrel, then the chain to the lane.
    set(x, y - 2, z - 1, 'barrel[facing=up,open=false]');
    const [X, Y, Z] = f.to; for (let q = z - 1; q > Z; q--) set(x, y - 3, q, hop('north'));
    for (let q = x; q < X; q++) set(q, y - 3, Z, hop('east'));
    for (let q = y - 3; q >= Y; q--) set(X, q, Z, hop('down'));
  }
}

function shopHoppers(set) {
  for (const c of CRAFTERS.filter(c => c.shop === 'sawmill')) {
    const [ox, oy, oz] = c.origin;
    if (c.small) set(c.inputs[0].at[0], c.inputs[0].at[1] + 1, c.inputs[0].at[2], hop('down'));
    else {
      // Main track right over the droppers, second track two blocks toward the aisle, so carts never corner side by side. The barrels give way to hoppers.
      const main = { 'Wood sign': 'Wood planks', Barrel: 'Wood planks', Scaffolding: 'Bamboo', 'Wood fence': 'Wood planks' }[c.name], s = c.k === 0 ? 1 : -1;
      for (const { item, at: [x, y, z] } of c.inputs) {
        if (item === main) set(x, y, z, hop('down'));
        else { const back = hop(s > 0 ? 'north' : 'south'); set(x, y, z, DEEP); set(x, y, z + 2 * s, hop('down')); set(x, y - 1, z + 2 * s, back); set(x, y - 1, z + s, back); }
      }
      // Output: straight out from under the crafter to the track in the aisle.
      const q = (x, z) => set(ox + s * x, oy + 1, oz + s * z, hop(s > 0 ? 'south' : 'north'));
      for (let i = 2; i <= (c.name === 'Scaffolding' ? 7 : 6); i++) q(2, i);
    }
  }
  // Small crafters: out from under the barrel to the nearest output track.
  for (const c of CRAFTERS.filter(c => c.shop === 'sawmill' && c.small)) {
    const [x, y, z] = c.origin;
    if (c.name === 'Wood planks') for (let q = x; q <= 0; q++) set(q, y, z, hop('east'));
    else if (c.name === 'Ladder') for (let q = z; q <= -49; q++) set(x, y, q, hop('south'));
    else for (let q = z; q <= -51; q++) set(x, y, q, hop('south'));
  }
}

// ---------- laying a lane ----------
const REACTS = /^minecraft:(hopper|redstone_wire|comparator|repeater|dropper|crafter|redstone_wall_torch|note_block|sticky_piston|observer)\b/;
function layLane(lane, { hub, shop, get, taken }) {
  const cells = cellsOf(lane.path), last = cells.length - 1;
  const way = (a, b) => DIRS.find(([, dx, dz]) => dx === Math.sign(b[0] - a[0]) && dz === Math.sign(b[2] - a[2]))[0];
  const near = (x, y, z) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => REACTS.test(get(x + a, y + b, z + c)));
  const stop = (e, n) => key(2 * e[0] - n[0], e[1], 2 * e[2] - n[2]), stops = [stop(cells[0], cells[1]), stop(cells[last], cells[last - 1])];
  let since = 4; const powered = [];
  cells.forEach((c, i) => {
    const [x, y, z] = c, a = cells[i - 1], b = cells[i + 1], set = z > -17 ? hub : shop;
    const sides = [a && way(c, a), b && way(c, b)].filter(Boolean), up = [a, b].find(n => n && n[1] > y);
    let shape;
    if (up) shape = `ascending_${way(c, up)}`;
    else if (sides.every(s => s === 'east' || s === 'west')) shape = 'east_west';
    else if (sides.every(s => s === 'north' || s === 'south')) shape = 'north_south';
    else shape = `${sides.find(s => s === 'north' || s === 'south')}_${sides.find(s => s === 'east' || s === 'west')}`;
    const straight = !/^(north|south)_(east|west)$/.test(shape), end = i === 0 || i === last, waits = (i === 0 && lane.wait.includes('hub')) || (i === last && lane.wait.includes('shop')), hopperUnder = /hopper/.test(get(x, y - 1, z));
    const slope = shape.startsWith('asc') || (a && a[1] !== y) || (b && b[1] !== y);
    // Power: a redstone block under the rail, or beside it where the track lies in the ground.
    let spot = null;
    if (straight && !hopperUnder && !waits) {
      if (y > 0) { if (!near(x, y - 1, z)) spot = [x, y - 1, z]; }
      else spot = DIRS.map(([, dx, dz]) => [x + dx, 0, z + dz]).find(q => !taken.has(key(...q)) && !stops.includes(key(...q)) && !/hopper|air$/.test(get(...q)) && !near(...q)) || null;
    }
    const want = !waits && (end || since >= (slope ? 1 : 6));
    if (end && !spot && !waits) throw new Error(`${lane.name}: can't power the end at ${c}`);
    const on = want && spot; since = on ? 0 : since + 1; if (on) powered.push(i);
    if (y > 0 && !hopperUnder) set(x, y - 1, z, on ? BLOCK : /redstone_wire/.test(get(x, y - 2, z)) ? GLASS : /air$/.test(get(x, y - 1, z)) || get(x, y - 1, z).includes(BLOCK) ? SMOOTH : get(x, y - 1, z));
    if (on && y === 0) set(...spot, BLOCK);
    set(x, y, z, on ? `powered_rail[powered=true,shape=${shape},waterlogged=false]` : `${waits ? 'powered_rail[powered=false,' : 'rail['}shape=${shape},waterlogged=false]`);
    if (slope) for (const q of [1, 2]) if (!taken.has(key(x, y + q, z)) && !/hopper|redstone_block/.test(get(x, y + q, z)) && !taken.has(key(x, y + q + 1, z))) set(x, y + q, z, 'air');
    if (y === 12 || y === 0) { const s = get(x, y + 1, z); if (!/air$|hopper/.test(s)) throw new Error(`${lane.name}: no headroom at ${c}, ${s}`); }
  });
  // A solid block past each end: a powered rail against one sends the cart back.
  for (const [e, n] of [[cells[0], cells[1]], [cells[last], cells[last - 1]]]) {
    const x = 2 * e[0] - n[0], z = 2 * e[2] - n[2], was = get(x, e[1], z), set = e[2] > -17 ? hub : shop;
    if (/air$|glass|slab|stairs|rail\[/.test(was) && !taken.has(key(x, e[1], z))) set(x, e[1], z, DEEP);
  }
  lane.powered = powered.length; lane.length = cells.length;
}

/** Stored data for the Hub's filters: 41 of the item, and four named sticks so nothing else fits. */
export const railExtras = (ox, oz) => [...CLOCKS.map(c => { let q; placed({ set: (x, y, z) => { q = [x, y, z]; } }, c.at, c.k).set(1, 1, 0, ''); return { x: q[0] + ox, y: q[1], z: q[2] + oz, block: 'hopper', items: [[0, 'cobblestone', 64], [1, 'cobblestone', CLOCK_ITEMS - 64]] }; }), ...FILTERS.flatMap(f => {
  const at = (y, z, block) => ({ x: f.x + ox, y, z: z + oz, block });
  return [{ ...at(LINE.y - 1, LINE.z, 'hopper'), items: [[0, itemId(f.item), 41], ...[1, 2, 3, 4].map(i => [i, 'stick', 1, `Filler ${i}`])] }, { ...at(LINE.y - 1, LINE.z + 1, 'comparator'), signal: 2 }];
})];
let cells;
/** 'track' for a lane's rail, or the part ('hub', 'sawmill') for what serves it. World coords; needs a build first. */
export const inRails = (x, y, z) => cells?.get(key(x, y, z));
export const railsKnown = () => !!cells;
