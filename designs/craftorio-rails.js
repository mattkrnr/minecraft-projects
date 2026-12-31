// Rails and item filters that join the Hub to the shops.
//
// Each lane is one track with chest minecarts bouncing between its ends, no redstone timing. A cart carries one item,
// picks it up from a hopper over the track at the Hub and drops it into hoppers under the track in the shop. Output
// lanes work the other way and carry a mix. In the Hub they empty into a hopper line with one item filter per bus
// (after the "Craftorio Filter Row Test" build). A bus that's full lets its item pass on, and whatever no filter
// takes goes to the golem sorters. So everything, planks included, passes the Hub before it's used again.
import { hop, placed, clock } from './craftorio-machines.js';
import { CRAFTERS, filterItems } from './craftorio-crafters.js';
import { LINE_SHOPS, lineClocks, lineWires, placeLine } from './craftorio-lines.js';
import { BRIDGES, lanes as busLanes } from './craftorio-bridges.js';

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
  { name: 'Output, ground floor', shop: 'sawmill', wait: ['hub', 'shop'], path: [[9, 13, -9], [3, 13, -9], [3, 13, -10], [3, 8, -15], [3, 8, -36], [3, 0, -44], [3, 0, -49], [-19, 0, -49], [-19, 0, -50], [15, 0, -50]] },
  { name: 'Output, second floor', shop: 'sawmill', wait: ['hub'], path: [[9, 13, -8], [2, 13, -8], [2, 13, -10], [2, 8, -15], [2, 8, -36], [2, 7, -37], [2, 7, -47], [-19, 7, -47], [-19, 7, -48], [18, 7, -48]] },
  { name: 'Planks express', shop: 'sawmill', wait: ['hub', 'shop'], path: [[1, 13, -8], [1, 13, -10], [1, 8, -15], [1, 8, -36], [1, 0, -44], [1, 0, -46]] },
  { name: 'Bamboo', item: 'Bamboo', shop: 'sawmill', wait: ['hub'], path: [[0, 8, -11], [0, 8, -34], [0, 12, -38], [0, 12, -43], [18, 12, -43]] },
  { name: 'String', item: 'String', shop: 'sawmill', wait: ['hub'], path: [[-1, 8, -12], [-1, 8, -34], [-1, 12, -38], [-1, 12, -45], [18, 12, -45]] },
  { name: 'Slabs', item: 'Wood slab', shop: 'sawmill', wait: ['hub'], path: [[-2, 8, -13], [-2, 8, -34], [-2, 12, -38], [-2, 12, -50], [18, 12, -50]] },
  { name: 'Sticks', item: 'Stick', shop: 'sawmill', wait: ['hub'], path: [[-3, 8, -14], [-3, 8, -34], [-3, 12, -38], [-3, 12, -45], [-17, 12, -45], [-17, 12, -50], [-4, 12, -50]] },
  { name: 'Planks, second floor', item: 'Wood planks', shop: 'sawmill', wait: ['hub'], path: [[-4, 8, -15], [-4, 8, -34], [-4, 12, -38], [-4, 12, -43], [-19, 12, -43], [-19, 12, -52], [18, 12, -52]] },
  { name: 'Planks, ground floor', item: 'Wood planks', shop: 'sawmill', wait: ['hub'], path: [[-8, 1, -11], [-2, 1, -11], [-2, 1, -34], [-2, 5, -38], [-2, 5, -51], [-19, 5, -51], [-19, 5, -53], [18, 5, -53]] },
  { name: 'Logs', item: 'Wood log', shop: 'sawmill', wait: ['hub', 'shop'], path: [[-12, 1, -13], [-3, 1, -13], [-3, 1, -34], [-3, 5, -38], [-3, 5, -47]] },
  // Everything else travels as one mix, through the shops one after the other: Hub, Stonemason, Compaction, Redstone
  // Works, golem sorters. Each shop takes what it needs and adds what it made beyond its own stock, so whatever comes
  // out at the end is for storage. A later shop can use what an earlier one makes, never the other way around.
  { name: 'Stone supply', mixed: true, shop: 'stonemason', wait: ['hub', 'shop'], path: [[20, 8, -4], [40, 8, -4], [44, 12, -4], [44, 12, -3], [44, 24, 9], [44, 24, 17], [50, 24, 17]] },
  { name: 'Stone leftovers', mixed: true, shop: 'stonemason', wait: ['hub', 'shop'], path: [[-20, 8, 5], [20, 8, 5], [20, 8, 3], [41, 8, 3], [41, 8, 2], [41, 0, -6], [41, 0, -18], [50, 0, -18]] },
  { name: 'Compaction supply', mixed: true, shop: 'compaction', wait: ['hub', 'shop'], path: [[-21, 1, 1], [-35, 1, 1], [-37, 3, 1], [-39, 3, 1]] },
  { name: 'Compaction leftovers', mixed: true, shop: 'compaction', wait: ['hub', 'shop'], path: [[-2, 8, 14], [-22, 8, 14], [-22, 8, -2], [-41, 8, -2], [-49, 0, -2], [-59, 0, -2], [-59, 0, 3]] },
  { name: 'Redstone supply', mixed: true, shop: 'redstone', wait: ['hub', 'shop'], path: [[-2, 1, 14], [-2, 1, 26], [-2, 3, 28], [-2, 3, 30]] },
  { name: 'Redstone leftovers', mixed: true, shop: 'redstone', wait: ['hub', 'shop'], path: [[16, 8, 7], [1, 8, 7], [1, 8, 32], [1, 0, 40], [1, 0, 50], [3, 0, 50]] },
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
  // The ground floor's planks come first: that row makes what every later shop waits for.
  { item: 'Wood planks', lane: 'Planks, ground floor', x: -8, to: [-8, 2, -11] },
  { item: 'Wood planks', lane: 'Planks, second floor', x: -10, to: [-4, 9, -15] }, { item: 'Wood log', lane: 'Logs', x: -12, to: [-12, 2, -13] },
];

// ---------- launch clocks ----------
// A hopper clock (craftorio-machines.js) whose observer sends one short pulse each time it swings, about every
// 90 seconds with 220 items in it. The longer a cart waits, the more it moves per trip. The pulse powers the stop blocks behind waiting carts, which launches them.
export const CLOCK_ITEMS = 220;
// A shop's clock holds fewer items than the Hub's. With equal ones a cart could reach the shop just before every pulse
// and leave again with one item, trip after trip.
export const CLOCKS = [
  { name: 'Hub, second floor', part: 'hub', at: [-5, 7, 2], k: 2 },
  { name: 'Hub, ground floor', part: 'hub', at: [-21, 0, -11], k: 3 },
  { name: 'Sawmill, planks express', part: 'sawmill', at: [-12, 0, -40], k: 3, items: 260 },
  { name: 'Stonemason, top', part: 'stonemason', at: [56, 24, 7], k: 1, items: 205 },
  { name: 'Stonemason, ground floor', part: 'stonemason', at: [57, 0, -18], k: 1, items: 190 },
  // One valve per Stonemason floor: each pulse, every four minutes, lets about one block per crafter go on to storage, so the first recipe on
  // the line can't use up the stone for the rest.
  ...[0, 1, 2, 3].map(f => ({ name: `Stonemason, valve ${f + 1}`, part: 'stonemason', valve: true, at: [56, 6 * f, 14], k: 1, items: 310 })),
  // The Hub's ends of the lanes that run past the Stonemason.
  { name: 'Hub, southwest', part: 'hub', at: [-6, 7, 7], k: 1 },
  { name: 'Hub, southeast', part: 'hub', at: [8, 7, 13], k: 3 },
  { name: 'Hub, ground floor west', part: 'hub', at: [-12, 0, 10], k: 1 },
  { name: 'Hub, ground floor south', part: 'hub', at: [-10, 0, 13], k: 3 },
  // This one launches nothing: it opens the side exit under the Sawmill's output half of the time (shareLine).
  { name: 'Hub, share', part: 'hub', at: [12, 7, -13], k: 0, items: 100, share: true },
  ...lineClocks(),
];
function placeClocks(parts) {
  const rep = (f, delay = 1) => `repeater[delay=${delay},facing=${f},locked=false,powered=false]`;
  for (const c of CLOCKS) {
    const t = placed({ set: parts[c.part] }, c.at, c.k); clock(t); if (c.share) continue;
    t.set(2, 1, 3, 'observer[facing=north,powered=false]'); t.set(2, 1, 4, rep('north', 4)); t.set(2, 1, 5, dust('north', 'south'));
    if (c.valve && c.at[1]) for (const [x, z] of [[-1, 1], [4, 1], [2, 2], [2, 5]]) t.set(x, 0, z, GLASS); // a line may run under it
  }
  // Second floor of the Hub: a sheet of dust, with a repeater into the stop behind each cart. Then up a stair of
  // blocks to the stop above the filter line, where the planks express waits.
  const h = parts.hub, wires = new Set(), wire = (x, y, z) => wires.add(key(x, y, z));
  for (let z = -4; z >= -8; z--) wire(-7, 8, z);
  for (let x = -6; x <= 0; x++) wire(x, 8, -8);
  // Carts bump if two neighbors take a corner together, so String, Sticks and every other pair of lanes that turn side
  // by side leave 14 ticks apart (`late`).
  for (const [x, stop, late] of [[0, -10], [-1, -11, 1], [-2, -12], [-3, -13, 1], [-4, -14]]) { for (let z = -9; z > stop + 1 + (late ? 1 : 0); z--) wire(x, 8, z); h(x, 8, stop + 1, rep('south', late ? 4 : 1)); if (late) h(x, 8, stop + 2, rep('south', 4)); }
  // A plank or two per beat also leave the ground floor's chain for the later shops (note blocks, pistons, tripwire hooks). The
  // Sawmill alone could use them all.
  h(-7, 8, -9, DEEP); wire(-7, 9, -9); h(-7, 8, -10, 'redstone_wall_torch[facing=north,lit=true]');
  h(1, 8, -8, rep('west')); for (let x = 2; x <= 7; x++) wire(x, 8, -8); wire(7, 8, -7);
  for (let i = 1; i <= 5; i++) { h(7 - i, 7 + i, -7, DEEP); wire(7 - i, 8 + i, -7); }
  // Three steps up to the block under the side exit.
  // The dust next to the clock's moving block is on half of the time. Its comparators would not do: they are only off for a moment.
  wire(14, 8, -11); for (let x = 14; x >= 10; x--) wire(x, 8, -10); wire(10, 8, -11); h(9, 8, -11, DEEP); wire(9, 9, -11); h(9, 9, -10, DEEP); wire(9, 10, -10); h(9, 10, -9, DEEP);
  // A second stair to the two output lanes.
  for (let i = 1; i <= 5; i++) { h(7 + i, 7 + i, -7, DEEP); wire(7 + i, 8 + i, -7); }
  for (const z of [-7, -8, -9]) { h(13, 12, z, DEEP); wire(13, 13, z); }
  for (const x of [11, 12]) for (const z of [-8, -9]) h(x, 12, z, DEEP);
  h(12, 13, -8, rep('east', 4)); h(11, 13, -8, rep('east', 4)); h(12, 13, -9, rep('east')); wire(11, 13, -9);
  // Ground floor of the Hub.
  for (const q of [[-15, -13], [-15, -12], [-15, -11], [-14, -11]]) wire(q[0], 1, q[1]);
  h(-14, 1, -13, rep('west')); h(-13, 1, -11, rep('west', 4)); h(-12, 1, -11, rep('west', 4)); wire(-11, 1, -11); wire(-10, 1, -11);
  // Sawmill: around the planks crafter and onto the express's stop block.
  const m = parts.sawmill; for (let x = -6; x <= -4; x++) wire(x, 1, -42); m(-3, 1, -42, rep('west')); for (let x = -2; x <= 0; x++) wire(x, 1, -42); for (let z = -43; z >= -47; z--) wire(0, 1, z); wire(1, 1, -47);
  // And along the aisle to the ground floor's output cart, which waits at the sticks: every later shop needs plenty of them.
  for (let x = 2; x <= 4; x++) { m(x, 1, -47, SMOOTH); wire(x, 2, -47); } wire(5, 1, -47); m(6, 1, -47, rep('west')); for (let x = 7; x <= 14; x++) wire(x, 1, -47); // over the track that crosses here
  m(15, 1, -47, rep('west')); wire(16, 1, -47); wire(16, 1, -48); wire(16, 1, -49); wire(16, 1, -50);
  // The same pulse climbs beside the planks crafter to the end of the log lane.
  for (let i = 1; i <= 4; i++) { m(-6, i, -42 - i, SMOOTH); wire(-6, 1 + i, -42 - i); }
  for (const z of [-47, -48]) { m(-6, 4, z, SMOOTH); wire(-6, 5, z); } m(-5, 4, -48, SMOOTH); wire(-5, 5, -48); m(-4, 4, -48, SMOOTH); m(-4, 5, -48, rep('west'));
  // The mixed lanes. Stone supply: along the second floor to its stop.
  wire(7, 8, -6); h(8, 8, -6, rep('west')); for (let x = 9; x <= 13; x++) wire(x, 8, -6); wire(13, 8, -5); for (let x = 13; x <= 18; x++) wire(x, 8, -4);
  // Southwest: to the stops of the Stonemason's and Compaction's leftovers.
  for (let x = -12; x >= -21; x--) if (x === -16) h(x, 8, 9, rep('east')); else wire(x, 8, 9); for (const z of [8, 7, 6]) wire(-21, 8, z);
  for (const z of [9, 10, 11, 12, 13]) wire(-11, 8, z); for (let x = -10; x <= -4; x++) if (x === -8) h(x, 8, 13, rep('west')); else wire(x, 8, 13);
  for (let x = -4; x <= -1; x++) wire(x, 8, 12); h(-1, 8, 13, rep('north'));
  // Southeast: to the end of the whole trip, over the golems' first chest.
  for (const x of [14, 15, 16, 17]) wire(x, 8, 11); for (const z of [10, 9, 8]) wire(17, 8, z);
  // Ground floor: the two loading stops.
  for (let x = -18; x >= -20; x--) wire(x, 1, 12); for (let z = 11; z >= 2; z--) if (z === 7) h(-20, 1, z, rep('south')); else wire(-20, 1, z);
  for (const x of [-4, -3, -2]) wire(x, 1, 11); wire(-2, 1, 12);
  stoneWires(parts.stonemason, wire, rep);
  for (const shop of Object.keys(LINE_SHOPS)) lineWires(shop, parts[shop], wire, CRAFTERS);
  // Dust joins whatever dust or repeater lies next to it.
  const axis = (x, y, z) => { const f = parts.get(x, y, z).match(/^minecraft:(?:repeater|observer)\[.*facing=(\w+)/)?.[1]; return f && (f === 'east' || f === 'west' ? 'x' : 'z'); };
  for (const w of wires) {
    const [x, y, z] = w.split(',').map(Number), on = [];
    for (const [d, dx, dz] of DIRS) { const n = key(x + dx, y, z + dz); if (wires.has(n) || axis(x + dx, y, z + dz) === (dx ? 'x' : 'z')) on.push(d); else if (wires.has(key(x + dx, y + 1, z + dz))) on.push(`${d}^`); else if (wires.has(key(x + dx, y - 1, z + dz))) on.push(d); }
    if (on.length === 1) on.push({ east: 'west', west: 'east', north: 'south', south: 'north' }[on[0].replace('^', '')]);
    parts[partOf(x, z)](x, y, z, dust(...on));
  }
  // Power at rest. A paste keeps the states as drawn, so valves drawn dead would let everything through until the first pulse.
  const level = new Map(), todo = [], at = (x, y, z) => parts.get(x, y, z).replace('minecraft:', ''), lit = (x, y, z) => /^redstone_(wall_)?torch\[.*lit=true/.test(at(x, y, z));
  const feed = (x, y, z, p) => { const k = key(x, y, z); if (p > 0 && wires.has(k) && !(level.get(k) >= p)) { level.set(k, p); todo.push([x, y, z]); } };
  for (const w of wires) { const [x, y, z] = w.split(',').map(Number); if (DIRS.some(([, dx, dz]) => lit(x + dx, y, z + dz) || (at(x + dx, y, z + dz) === DEEP && lit(x + dx, y - 1, z + dz))) || lit(x, y + 1, z)) feed(x, y, z, 15); }
  while (todo.length) { const [x, y, z] = todo.pop(), p = level.get(key(x, y, z)), s = at(x, y, z);
    for (const [d, dx, dz] of DIRS) { const a = s.match(new RegExp(`${d}=(\\w+)`))[1]; if (a === 'none') continue; const X = x + dx, Z = z + dz; feed(X, y, Z, p - 1); if (a === 'up') feed(X, y + 1, Z, p - 1); feed(X, y - 1, Z, p - 1);
      const r = at(X, y, Z); if (r.startsWith('repeater') && r.includes(`facing=${{ east: 'west', west: 'east', north: 'south', south: 'north' }[d]}`)) { parts[partOf(X, Z)](X, y, Z, r.replace('powered=false', 'powered=true')); feed(X + dx, y, Z + dz, 15); } } }
  for (const [k, p] of level) { const [x, y, z] = k.split(',').map(Number); parts[partOf(x, z)](x, y, z, at(x, y, z).replace('power=0', `power=${p}`)); }
}

const partOf = (x, z) => x > 23 ? 'stonemason' : x < -24 ? 'compaction' : z <= -17 ? 'sawmill' : z >= 16 ? 'redstone' : 'hub';
export function placeRails({ set, get, tag }) {
  cells = new Map();
  const put = (part) => (x, y, z, b) => { tag(`rails:${part}`); set(x, y, z, b); if (/^air/.test(b)) cells.delete(key(x, y, z)); else cells.set(key(x, y, z), part); };
  const hub = put('hub'), saw = put('sawmill'), stone = put('stonemason'), parts = { hub, sawmill: saw, stonemason: stone, compaction: put('compaction'), redstone: put('redstone'), get };
  hubLine(hub); shopHoppers(saw); stoneLine(stone); chainGolems(hub); handOver(hub); shareLine(hub); alarm(hub);
  const taken = new Set(LANES.flatMap(l => cellsOf(l.path).map(c => key(...c))));
  // The bridges' straight rails run a few blocks into the buildings. Clear the ones no lane uses.
  for (const x of [-4, -3, -2, -1, 0, 1, 2, 3]) for (const y of [1, 8]) for (let z = -37; z <= -34; z++) if (!taken.has(key(x, y, z)) && LANES.some(l => cellsOf(l.path).some(c => c[0] === x && c[1] === y && c[2] === -33))) saw(x, y, z, 'air');
  const clear = (x, y, z) => { if (!taken.has(key(x, y, z)) && /rail\[/.test(get(x, y, z))) { parts[partOf(x, z)](x, y, z, 'air'); if (y === 8 && (x > 23 || x < -40 || z > 32) && get(x, 7, z) !== 'minecraft:air' && !taken.has(key(x, 7, z))) parts[partOf(x, z)](x, 7, z, 'air'); else if (/redstone_block/.test(get(x, y - 1, z))) parts[partOf(x, z)](x, y - 1, z, DEEP); } };
  for (const b of BRIDGES) if (b.key !== 'sawmill') { const [a0, b0] = busLanes(b); for (let k = a0; k <= b0; k++) for (const y of [1, 8]) for (let i = -23; i <= 63; i++) { const [x, z] = { stonemason: [i, k], compaction: [-i, k], redstone: [k, i] }[b.key], inHub = Math.abs(x) <= 23 && Math.abs(z) <= 15, inShop = { stonemason: x >= 41, compaction: x <= -42, redstone: z >= 33 }[b.key]; if ((inHub && i > 9) || inShop) clear(x, y, z); } }
  for (const shop of Object.keys(LINE_SHOPS)) placeLine(shop, parts[shop], CRAFTERS);
  for (const lane of LANES) layLane(lane, { parts, get, taken });
  // The track down into a line shop cuts one block of the floor above it, more than a cart needs.
  parts.compaction(-42, 9, -2, DEEP); parts.redstone(1, 9, 33, 'deepslate_tiles');
  placeClocks(parts);
}

function hubLine(set) {
  const { y, z, east, west } = LINE;
  for (let x = west; x <= east; x++) set(x, y, z, hop('west'));
  for (let x = 4; x <= east; x++) set(x, y, z - 1, hop('south')); // second unloading strip, beside the first
  // Leftovers skip the Stonemason, which needs nothing made of wood: around the end of the line, west and south high over
  // the tracks, and down into the side of the cart to Compaction. Later shops need the sticks, chests, slabs and string.
  set(west, y, z, hop('north')); set(west, y, z - 1, hop('north')); set(west, y, z - 2, hop('down'));
  for (let x = west; x > -21; x--) set(x, y - 1, z - 2, hop('west')); for (let q = z - 2; q < 0; q++) set(-21, y - 1, q, hop('south'));
  for (let q = y - 1; q > 1; q--) set(-21, q, 0, hop('down')); set(-21, 1, 0, hop('south'));
  // Planks from their own valve (placeClocks) join them, in the floor: a hopper right under the other chains would empty them.
  set(-8, y - 4, z - 2, 'hopper[enabled=false,facing=down]'); for (let x = -8; x > -21; x--) set(x, y - 5, z - 2, hop('west')); for (let q = z - 2; q < 0; q++) set(-21, y - 5, q, hop('south'));
  // The mix starts at a barrel over the stone lane. The farm belts end there, and it's where you drop things off by hand.
  for (let q = y - 1; q >= 9; q--) set(20, q, -4, hop('down')); set(20, y, -4, 'barrel[facing=up,open=false]');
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
    if (c.small) for (const y of [0, 1]) set(c.inputs[0].at[0], c.inputs[0].at[1] + y, c.inputs[0].at[2], hop('down')); // a hopper for the barrel: thirteen of those would hold 22,000 planks back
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
  // A passing cart drops one plank per hopper. Sticks, chests and slabs are needed all over the site, so they get three or four.
  for (const [x, f] of [[15, 'west'], [16, 'west'], [9, 'east'], [8, 'east'], [7, 'east'], [1, 'west'], [0, 'west'], [-1, 'west']]) set(x, 4, -53, hop(f));
  // Small crafters: out from under the barrel to the nearest output track.
  for (const c of CRAFTERS.filter(c => c.shop === 'sawmill' && c.small)) {
    const [x, y, z] = c.origin;
    if (c.name === 'Wood planks') for (let q = x; q <= 0; q++) set(q, y, z, hop('east'));
    else if (c.name === 'Ladder') for (let q = z; q <= -49; q++) set(x, y, q, hop('south'));
    else for (let q = z; q <= -51; q++) set(x, y, q, hop('south'));
  }
  // The first five share one line in the floor to where the cart waits, or each would only get an item or two onto it per trip.
  for (let x = -1; x < 15; x++) set(x, 0, -51, hop('east'));
  for (const x of [1, 5, 9, 13]) set(x, 0, -52, GLASS); // dust on a solid block here would lock the line
}

// ---------- Stonemason ----------
// The mixed line starts at the top and winds down past all 35 crafters: north and back on the third floor, north and
// back on the second, north on the first. Each floor's line hangs 5 above that floor.
const STONE = CRAFTERS.filter(c => c.shop === 'stonemason');
export const STONE_LINE = [[50, 23, 17], [50, 23, -18], [57, 23, -18], [57, 23, 15], [57, 17, 15], [57, 17, -18], [50, 17, -18], [50, 17, 18], [58, 17, 18], [58, 11, 18], [57, 11, 18], [57, 11, -18], [50, 11, -18], [50, 11, 18], [50, 5, 18], [50, 5, -18], [50, 1, -18]];
function stoneLine(set) {
  const cs = [STONE_LINE[0]];
  for (const [X, Y, Z] of STONE_LINE.slice(1)) { let [x, y, z] = cs[cs.length - 1]; while (x !== X || y !== Y || z !== Z) { x += Math.sign(X - x); y += Math.sign(Y - y); z += Math.sign(Z - z); cs.push([x, y, z]); } }
  cs.forEach((c, i) => { const n = cs[i + 1]; set(...c, hop(!n || n[1] < c[1] ? 'down' : DIRS.find(([, dx, dz]) => dx === n[0] - c[0] && dz === n[2] - c[2])[0])); });
  // Each crafter's output: out from under its barrel and down into the line on the floor below. The first hopper waits
  // for the shop's stock (stockGate), the third one for the floor's valve. On the ground floor they join a line in the
  // floor, into the side of the cart.
  for (const c of STONE.filter(c => c.filtered)) { const [x, y, z] = c.origin, s = c.k === 0 ? 1 : -1, f = s < 0 ? 'west' : 'east';
    set(x, y, z, `hopper[enabled=false,facing=${f}]`); set(x + s, y, z, hop(f)); set(x + 2 * s, y, z, `hopper[enabled=false,facing=${f}]`); set(x + 3 * s, y, z, `hopper[enabled=false,facing=${y ? 'down' : 'east'}]`); }
  for (let z = Math.max(...STONE.filter(c => c.filtered && !c.floor).map(c => c.origin[2])); z >= -17; z--) set(51, 0, z, hop(z > -17 ? 'north' : 'west')); set(50, 0, -17, hop('north'));
}
function stoneWires(set, wire, rep) {
  // Top: the clock sits on the ceiling between the two rows. Dust over a hopper line would lock it through the block.
  for (let z = 9; z <= 17; z++) wire(51, 25, z);
  // Ground floor: around the corner and onto the block at the end of the track.
  for (const z of [-16, -17, -18]) wire(51, 1, z);
  // Valves: a torch keeps the output hoppers locked through dust that runs right over them, and the clock blinks
  // it off. The floor under the dust is glass, or the line below would lock too. The lever holds the valve open.
  for (let f = 0; f < 4; f++) {
    const y = 6 * f, rows = STONE.filter(c => c.filtered && c.floor === f), run = (x, k) => { const zs = rows.filter(c => c.k === k).map(c => c.origin[2]); if (!zs.length) return;
      for (let z = x === 50 ? 14 : 10; z >= Math.min(...zs); z--) { if (z === 10 || z === -1) set(x, y + 1, z, rep('south')); else wire(x, y + 1, z); if (!zs.includes(z)) set(x, y, z, GLASS); else wire(x + (k ? 1 : -1), y + 1, z); } }; // one block toward the crafter too: the line pulls from a hopper right over it, locked or not
    set(50, y + 1, 16, DEEP); set(50, y + 2, 16, 'lever[face=floor,facing=north,powered=false]'); set(50, y + 1, 15, 'redstone_wall_torch[facing=north,lit=true]');
    run(50, 0); if (rows.some(c => c.k === 2)) { for (let x = 51; x <= 57; x++) { wire(x, y + 1, 11); set(x, y, 11, GLASS); } run(57, 2); }
  }
}

// ---------- golem rows ----------
// The three sorter rows work as one, from the south row to the north one: what a row doesn't know goes on to the next,
// and only the last ends in a Misc barrel. A low hopper line runs back east along the walkway between them.
function chainGolems(set) {
  for (const z of [6, -1]) {
    set(-18, 1, z, hop('west')); for (let q = z; q > z - 3; q--) set(-19, 1, q, hop('north'));
    for (let x = -19; x < 17; x++) set(x, 1, z - 3, hop('east')); for (let q = z - 3; q > z - 7; q--) set(17, 1, q, hop('north')); set(17, 1, z - 7, hop('west'));
  }
}
/** Where one shop's leftovers become the next one's supply: hoppers under the upper track, down to a cart on the ground. */
// Half of the Sawmill's ground floor goods (sticks, chests, slabs and more) go straight into the Redstone Works' cart. By the
// long way they would first have to fill the sign and fence crafters and everything in Compaction, which takes days.
// With the farms, half of what the southern belts bring joins in (craftorio-belts.js).
function shareLine(set) {
  set(9, 11, -9, 'hopper[enabled=false,facing=west]'); set(8, 11, -9, hop('down')); for (let z = -9; z < 9; z++) set(8, 10, z, hop('south'));
  for (let x = 8; x > 0; x--) set(x, 10, 9, hop('west')); for (const z of [9, 10, 11]) set(0, 10, z, hop('south'));
  set(0, 10, 12, hop('down')); // the belts' share comes in from the side below, so it can't crowd this out
  for (let y = 9; y > 1; y--) set(0, y, 12, hop('down')); set(0, 1, 12, hop('south')); set(0, 1, 13, hop('south')); set(0, 1, 14, hop('west')); set(-1, 1, 14, hop('west'));
}
function handOver(set) {
  for (let y = 7; y > 6; y--) set(-20, y, 5, hop('down')); for (let z = 5; z > 1; z--) set(-20, 6, z, hop('north')); set(-20, 6, 1, hop('west')); for (let y = 6; y >= 2; y--) set(-21, y, 1, hop('down'));
  for (let y = 7; y >= 2; y--) set(-2, y, 14, hop('down'));
  for (let y = 7; y >= 2; y--) set(16, y, 7, hop('down')); // the end of the trip: the golems' first chest
}

// ---------- storage alarm ----------
// Nothing here ever destroys an item, so a full store backs everything up. A comparator on the very last Misc barrel
// lights two lamps by the Hub's west wall and rings a bell once it's about a third full.
function alarm(set) {
  set(-18, 1, -7, 'comparator[facing=north,mode=compare,powered=false]');
  for (let x = -18; x > -21; x--) set(x, 1, -5, x === -18 ? dust('north', 'west') : dust('east', 'west')); set(-21, 1, -5, 'repeater[delay=1,facing=east,locked=false,powered=false]');
  for (const y of [1, 2]) set(-22, y, -5, 'redstone_lamp[lit=false]'); set(-22, 1, -6, 'bell[attachment=single_wall,facing=west,powered=false]');
}

// ---------- laying a lane ----------
const REACTS = /^minecraft:(hopper|redstone_wire|comparator|repeater|dropper|crafter|redstone_wall_torch|note_block|sticky_piston|observer)\b/;
function layLane(lane, { parts, get, taken }) {
  // A cart full of stone drags more, so a mixed lane has every rail of a slope powered.
  const cells = cellsOf(lane.path), last = cells.length - 1;
  const way = (a, b) => DIRS.find(([, dx, dz]) => dx === Math.sign(b[0] - a[0]) && dz === Math.sign(b[2] - a[2]))[0];
  const near = (x, y, z) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => REACTS.test(get(x + a, y + b, z + c)));
  const stop = (e, n) => key(2 * e[0] - n[0], e[1], 2 * e[2] - n[2]), stops = [stop(cells[0], cells[1]), stop(cells[last], cells[last - 1])];
  let since = 4; const powered = [];
  cells.forEach((c, i) => {
    const [x, y, z] = c, a = cells[i - 1], b = cells[i + 1], set = parts[partOf(x, z)];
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
    // A powered rail passes its power on to the next one, so the one before a waiting end stays plain, or no cart would ever wait there.
    const beside = (i === 1 && lane.wait.includes('hub')) || (i === last - 1 && lane.wait.includes('shop')), want = !waits && !beside && (end || since >= (slope ? (lane.mixed ? 0 : 1) : lane.item === 'Stick' ? 3 : 6));
    if (end && !spot && !waits) throw new Error(`${lane.name}: can't power the end at ${c}`);
    const on = want && spot; since = on ? 0 : since + 1; if (on) powered.push(i);
    if (y > 0 && !hopperUnder) set(x, y - 1, z, on ? BLOCK : /redstone_wire/.test(get(x, y - 2, z)) ? GLASS : /air$|rail\[/.test(get(x, y - 1, z)) || get(x, y - 1, z).includes(BLOCK) ? SMOOTH : get(x, y - 1, z));
    if (on && y === 0) set(...spot, BLOCK);
    set(x, y, z, on ? `powered_rail[powered=true,shape=${shape},waterlogged=false]` : `${waits ? 'powered_rail[powered=false,' : 'rail['}shape=${shape},waterlogged=false]`);
    if (slope) for (const q of [1, 2]) if (!taken.has(key(x, y + q, z)) && !/hopper|redstone_block/.test(get(x, y + q, z)) && !taken.has(key(x, y + q + 1, z))) set(x, y + q, z, 'air');
    if (y === 12 || y === 0) { const s = get(x, y + 1, z); if (!/air$|hopper/.test(s)) throw new Error(`${lane.name}: no headroom at ${c}, ${s}`); }
  });
  // A solid block past each end: a powered rail against one sends the cart back.
  for (const [e, n] of [[cells[0], cells[1]], [cells[last], cells[last - 1]]]) {
    const x = 2 * e[0] - n[0], z = 2 * e[2] - n[2], was = get(x, e[1], z), set = parts[partOf(e[0], e[2])];
    if (/air$|glass|slab|stairs|rail\[/.test(was) && !taken.has(key(x, e[1], z))) set(x, e[1], z, DEEP);
  }
  lane.powered = powered.length; lane.length = cells.length;
}

/** Stored data for the Hub's filters: 41 of the item, and four named sticks so nothing else fits. */
export const railExtras = (ox, oz) => [...CLOCKS.map(c => { let q; placed({ set: (x, y, z) => { q = [x, y, z]; } }, c.at, c.k).set(1, 1, 0, ''); return { x: q[0] + ox, y: q[1], z: q[2] + oz, block: 'hopper', items: Array.from({ length: Math.ceil((c.items || CLOCK_ITEMS) / 64) }, (_, i) => [i, 'cobblestone', Math.min(64, (c.items || CLOCK_ITEMS) - 64 * i)]) }; }), ...FILTERS.flatMap(f => {
  const at = (y, z, block) => ({ x: f.x + ox, y, z: z + oz, block });
  return [{ ...at(LINE.y - 1, LINE.z, 'hopper'), items: filterItems(f.item) }, { ...at(LINE.y - 1, LINE.z + 1, 'comparator'), signal: 2 }];
})];
let cells;
/** Which part a rail, hopper or wire belongs to ('hub', 'sawmill', 'stonemason'). World coords; needs a build first. */
export const inRails = (x, y, z) => cells?.get(key(x, y, z));
export const railsKnown = () => !!cells;
