// The belts of Craftorio with Farms. World coords, like craftorio-farms.js.
//
// Four lanes, one per corner of the site, each with one chest minecart bouncing between a far end and the Hub. Farms hang
// ten or more hoppers over the rail, and a passing cart takes one item from each. So every farm gives a little per trip (18 to 27 for the logs, stone, iron and redstone that most recipes need), none can
// flood the line, and a farm that's full just waits. At the Hub the cart stops over a hopper until a clock sends it off.
// The two northern belts carry what the Sawmill needs, so they go to the Hub's filter line. The southeast one carries stone
// and goes to the mix for the Stonemason. The southwest one has nothing the Stonemason uses and goes straight to Compaction.
import { hop, clock, placed } from './craftorio-machines.js';
import { gate } from './craftorio-farmworks.js';

const DEEP = 'polished_deepslate', COPPER = 'waxed_cut_copper', SMOOTH = 'smooth_stone', S = 'side', RAIL = 8;
const N = -83, SOUTH = 82, E = 82, W = -83; // the belt square
const DIRS = { '1,0': 'east', '-1,0': 'west', '0,1': 'south', '0,-1': 'north' };
const way = (a, b) => DIRS[`${Math.sign(b[0] - a[0])},${Math.sign(b[2] - a[2])}`];

export const BELTS = [
  { name: 'Northeast belt', to: 'filter line', path: [[E, RAIL, -14], [E, RAIL, N], [27, RAIL, N], [27, RAIL, -30], [27, 13, -25], [27, 13, -13]] },
  { name: 'Northwest belt', to: 'filter line', path: [[-18, RAIL, N], [W, RAIL, N], [W, RAIL, -26], [-29, RAIL, -26], [-29, RAIL, -23], [-29, 13, -18], [-29, 13, -13]] },
  { name: 'Southeast belt', to: 'mix', path: [[E, RAIL, -11], [E, RAIL, SOUTH], [28, RAIL, SOUTH], [28, RAIL, 30], [28, 13, 25], [28, 13, 12]] },
  { name: 'Southwest belt', to: 'Compaction', path: [[W, RAIL, -2], [W, RAIL, SOUTH], [-29, RAIL, SOUTH], [-29, RAIL, 30], [-29, 13, 25], [-29, 13, 12]] },
  { name: 'Overflow to the annex', far: true, path: [[-84, 14, 90], [-84, 14, 84], [-34, 14, 84], [-34, 14, -10]] },
];
export const BELT_CLOCK = 310; // long enough to empty a cart that the farms' hoppers have filled. 320 is all a clock hopper holds
export function beltCells(path) {
  const out = [path[0]];
  for (const [X, Y, Z] of path.slice(1)) { let [x, y, z] = out[out.length - 1]; while (x !== X || z !== Z) { x += Math.sign(X - x); z += Math.sign(Z - z); y += Math.sign(Y - y); out.push([x, y, z]); } }
  return out;
}
/** Where a waiting end keeps its clock: local (2, 1, 6) is the block behind the rail, with the track on its +z side. */
function station([x, y, z], prev) {
  const dx = Math.sign(x - prev[0]), dz = Math.sign(z - prev[2]), k = { '0,1': 2, '0,-1': 0, '1,0': 1, '-1,0': 3 }[`${dx},${dz}`];
  let a = 2, b = 6; for (let i = 0; i < k; i++) [a, b] = [-b, a];
  return { stop: [x + dx, y, z + dz], at: [x + dx - a, y - 1, z + dz - b], k };
}
export const beltStations = () => BELTS.flatMap(b => { const c = beltCells(b.path), n = c.length; return [station(c[n - 1], c[n - 2]), ...(b.far ? [station(c[0], c[1])] : [])].map(s => ({ ...s, belt: b.name })); });
/** Items the clocks need, for the loaded copies: [x, y, z] of the hopper beside the redstone block. */
export const beltClockItems = () => beltStations().map(({ at, k }) => { let q; placed({ set: (x, y, z) => { q = [x, y, z]; } }, at, k).set(1, 1, 0, ''); return { at: q, count: BELT_CLOCK }; });

function track({ set, get, fill }, belt, taken) {
  const cells = beltCells(belt.path), last = cells.length - 1; let since = 5;
  for (const [x, y, z] of cells) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (!taken.has(`${x + i},${y},${z + k}`)) { fill(x + i, y, z + k, x + i, y + 2, z + k, 'air'); if (!taken.has(`${x + i},${y - 1},${z + k}`)) set(x + i, y - 1, z + k, i || k ? COPPER : DEEP); }
  cells.forEach(([x, y, z], i) => {
    const a = cells[i - 1], b = cells[i + 1], up = [a, b].find(n => n && n[1] > y), sides = [a, b].filter(Boolean).map(n => way([x, y, z], n));
    const shape = up ? `ascending_${way([x, y, z], up)}` : sides.every(s => /east|west/.test(s)) ? 'east_west' : sides.every(s => /north|south/.test(s)) ? 'north_south' : `${sides.find(s => /north|south/.test(s))}_${sides.find(s => /east|west/.test(s))}`;
    const waits = i === last || (i === 0 && belt.far), end = i === 0 && !belt.far, straight = !/^(north|south)_(east|west)$/.test(shape), slope = up || (a && a[1] !== y) || (b && b[1] !== y), nearStop = i > last - 4 || (belt.far && i < 4);
    const on = straight && !waits && !nearStop && (end || slope || since >= 6); since = on ? 0 : since + 1;
    set(x, y - 1, z, on ? 'redstone_block' : DEEP);
    set(x, y, z, on || waits ? `powered_rail[powered=${!!on},shape=${shape},waterlogged=false]` : `rail[shape=${shape},waterlogged=false]`); taken.add(`${x},${y},${z}`); taken.add(`${x},${y - 1},${z}`);
    if (i % 8 === 0) { let free = true; for (let q = 1; q < y - 1; q++) if (get(x, q, z)) free = false; if (free) fill(x, get(x, 0, z) ? 1 : 0, z, x, y - 2, z, DEEP); }
  });
  if (!belt.far) { const [e, n] = cells; set(2 * e[0] - n[0], e[1], 2 * e[2] - n[2], DEEP); }
}
function stations(t) {
  for (const { stop, at, k } of beltStations()) {
    const c = placed(t, at, k), dust = 'redstone_wire[east=none,north=side,power=0,south=side,west=none]';
    c.fill(-1, 0, 0, 4, 0, 5, SMOOTH); c.fill(-1, 1, 0, 4, 2, 5, 'air'); clock(c);
    c.set(2, 1, 3, 'observer[facing=north,powered=false]'); c.set(2, 1, 4, 'repeater[delay=4,facing=north,locked=false,powered=false]'); c.set(2, 1, 5, dust);
    t.set(...stop, DEEP);
    const y = at[1] - 1; for (const [x, z] of [[-1, 0], [4, 0], [-1, 5], [4, 5]]) { let q; placed({ set: (...p) => { q = p; } }, at, k).set(x, 0, z, ''); let yy = y; while (yy > 0 && !t.get(q[0], yy, q[2])) t.set(q[0], yy--, q[2], DEEP); }
  }
}

/** Hoppers from corner to corner, each pushing into the next one, the last toward `into`. */
function pipe({ set }, pts, into) {
  const cs = [pts[0]];
  for (const [X, Y, Z] of pts.slice(1)) { let [x, y, z] = cs[cs.length - 1]; while (x !== X || y !== Y || z !== Z) { if (y !== Y) y += Math.sign(Y - y); else if (x !== X) x += Math.sign(X - x); else z += Math.sign(Z - z); cs.push([x, y, z]); } }
  cs.push(into); for (let i = 0; i < cs.length - 1; i++) set(...cs[i], hop(cs[i + 1][1] < cs[i][1] ? 'down' : way(cs[i], cs[i + 1])));
}

// ---------- pump and lift ----------
/** A dropper at (0, 1, 0) facing +z that fires at hopper speed while there is something in it. The wiring lies on the
 *  side `m` points to (+x or -x); items come in from the other side, or for a lift from the front. */
export function pump({ set }, m = 1) { // the second repeater brings the side signal back to 15, or a full dropper would stop the clock
  const o = m > 0 ? 'east' : 'west', b = m > 0 ? 'west' : 'east', w = (q) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${q[d] || 'none'}`).join(',')},power=0]`;
  for (let i = 0; i <= 3; i++) for (const z of [-1, 0]) if (i || z) set(m * i, 0, z, SMOOTH);
  set(0, 1, 0, 'dropper[facing=south,triggered=false]'); set(m, 1, 0, `comparator[facing=${b},mode=subtract,powered=false]`); set(2 * m, 1, 0, `repeater[delay=1,facing=${b},locked=false,powered=false]`);
  set(3 * m, 1, 0, w({ [b]: S, north: S })); set(3 * m, 1, -1, w({ south: S, [b]: S })); set(2 * m, 1, -1, `repeater[delay=1,facing=${o},locked=false,powered=false]`); set(m, 1, -1, w({ [o]: S, south: S, [b]: 'up' }));
  set(0, 1, -1, SMOOTH); set(0, 2, -1, w({ east: S, west: S }));
}
/** Dropper tower: every dropper hands its item to the one above, and a torch tower along the back sets them all off. A hopper
 *  at (0, H - 1, 0) takes over at the top. When that's full the items simply stay put. A bubble lift would keep going, and
 *  what floats at the top is gone after five minutes. About one item a second. */
export function lift(t, H, m = 1, exit = 'south') {
  const { set } = t, b = m > 0 ? 'west' : 'east', o = m > 0 ? 'east' : 'west'; pump(t, m);
  set(2 * m, 1, 0, `repeater[delay=4,facing=${b},locked=false,powered=false]`); // slow enough for the torches
  set(0, 2, -1, 'air'); set(0, 1, -1, `repeater[delay=1,facing=${o},locked=false,powered=false]`); set(-m, 0, -1, SMOOTH); set(-m, 0, 0, SMOOTH); set(-m, 1, -1, DEEP);
  set(m, 1, -1, `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${d === 'north' ? 'none' : S}`).join(',')},power=0]`);
  set(-m, 1, 0, 'redstone_wall_torch[facing=south,lit=true]');
  for (let y = 1; y <= H - 2; y++) { set(0, y, 0, 'dropper[facing=up,triggered=false]'); if (y > 1) set(-m, y, 0, y % 2 ? `redstone_torch[lit=${y % 4 === 1}]` : DEEP); }
  set(0, H - 1, 0, hop(exit));
}
/** Lift plus ten hoppers over the rail at z = 3, running the way `s` points. */
export const LOAD = 10;
function loader(t, m, s, n = LOAD) {
  lift(t, RAIL + 3, m); for (const z of [1, 2]) t.set(0, RAIL + 2, z, hop('south'));
  for (let i = 0; i < n; i++) { t.set(s * i, RAIL + 2, 3, i === n - 1 ? hop('down') : hop(s > 0 ? 'east' : 'west')); t.set(s * i, RAIL + 1, 3, hop('down')); }
}

// Where each farm's lift stands, and the hoppers that bring its items there. They must not come in past the lift's torch (the side
// opposite `m`): it's lit whenever the lift rests, so it would lock them and the lift would never start again. side: the edge of the belt square it's outside of.
export const LOADERS = [
  { farm: 'smelter', side: 'E', at: -8, m: -1, s: 1, n: 20, pipe: [[94, 1, -15], [84, 1, -15], [84, 1, -8]] },
  { farm: 'kelp', side: 'E', at: 31, m: -1, s: -1, pipe: [[85, 1, 18], [84, 1, 18], [84, 1, 31]] },
  { farm: 'cobble', side: 'E', at: 52, m: -1, s: 1, n: 20, pipe: [[85, 1, 41], [84, 1, 41], [84, 1, 52]] },
  { farm: 'creeper', side: 'N', at: 70, m: -1, s: 1, pipe: [[68, 1, -80], [68, 1, -85], [70, 1, -85]] },
  { farm: 'bamboo', side: 'N', at: 43, m: -1, s: 1, pipe: [[38, 1, -98], [38, 1, -85], [43, 1, -85]] },
  { farm: 'tree', side: 'N', at: -46, m: -1, s: 1, n: 27, pipe: [[-43, 1, -85], [-43, 1, -84], [-48, 1, -84], [-48, 1, -85], [-46, 1, -85]] },
  { farm: 'mob', side: 'N', at: -66, m: -1, s: 1, pipe: [[-70, 1, -80], [-70, 1, -85], [-66, 1, -85]] },
  { farm: 'wheat', side: 'W', at: -46, m: -1, s: 1, pipe: [[-86, 1, -30], [-85, 1, -30], [-85, 1, -46]] },
  { farm: 'cane', side: 'W', at: 10, m: 1, s: 1, pipe: [[-99, 1, 5], [-85, 1, 5], [-85, 1, 10]] },
  { farm: 'drowned', side: 'S', at: -71, m: -1, s: 1, pipe: [[-70, 1, 80], [-70, 1, 84], [-71, 1, 84]] },
  { farm: 'witch', side: 'S', at: -34, m: -1, s: 1, n: 20, pipe: [[-29, 1, 95], [-29, 1, 84], [-34, 1, 84]] },
  { farm: 'portal', side: 'S', at: 30, m: 1, s: -1, pipe: [[15, 1, 85], [15, 1, 84], [30, 1, 84]] },
  { farm: 'iron', side: 'S', at: 58, m: -1, s: 1, n: 18, pipe: [[58, 1, 67], [58, 1, 78], [59, 1, 78], [59, 1, 84], [58, 1, 84]] },
];
const PLACE = { N: (a) => [[a, 0, N - 3], 0], E: (a) => [[E + 3, 0, a], 1], S: (a) => [[a, 0, SOUTH + 3], 2], W: (a) => [[W - 3, 0, a], 3] };

/** One loader's own blocks, to check that nothing else took their place. */
export function loaderBlocks(l) { const out = [], [at, k] = PLACE[l.side](l.at), t = { set: (x, y, z, b) => out.push([x, y, z, b]) }; loader(placed(t, at, k), l.m, l.s ?? l.m, l.n); return out; }
export function belts(t) {
  const taken = new Set(), { set, fill } = t;
  t.m.tag = 'belts';
  for (const b of BELTS) { t.m.tag = b.far ? 'annex' : 'belts'; track(t, b, taken); }
  t.m.tag = 'belts'; stations(t);
  for (const l of LOADERS) {
    const [at, k] = PLACE[l.side](l.at); t.m.tag = 'belts';
    loader(placed(t, at, k), l.m, l.s ?? l.m, l.n); pipe(t, l.pipe, [at[0], 1, at[2]]);
  }
  pipe(t, [[-86, 1, -42]], [-85, 1, -42]); // the wheat farm's other half
  // Into the Hub, high along its walls.
  pipe(t, [[27, 12, -13], [10, 12, -13], [10, 12, -8]], [9, 12, -8]); // past the hopper with the side exit
  pipe(t, [[-29, 12, -13], [-29, 12, -14], [10, 12, -14]], [10, 12, -13]);
  pipe(t, [[28, 12, 12], [20, 12, 12], [20, 12, -3]], [20, 12, -4]); pipe(t, [[-29, 12, 12], [-21, 12, 12], [-21, 12, 2], [-21, 1, 2]], [-21, 1, 1]);
  // Half of what the southern belts bring goes straight to the Redstone Works. Otherwise the Stonemason and Compaction would
  // fill up on it first, and the last shop would stand empty for days. The station's own clock does the sharing: the dust
  // beside its moving block is on half of the time, and a torch on the block under that dust passes it on to the side exit's lock.
  for (const s of [1, -1]) {
    const X = s > 0 ? 22 : -23, torch = s > 0 ? 27 : -28; // the block under the dust is one further out
    const lock = (x, y, z, b) => { set(x, y - 1, z, SMOOTH); set(x, y, z, b); }, away = s > 0 ? 'west' : 'east';
    set(torch, 12, 7, `redstone_wall_torch[facing=${away},lit=true]`);
    for (let x = torch - s, p = 15; x !== X; x -= s) lock(x, 12, 7, `redstone_wire[east=side,north=none,power=${p--},south=none,west=side]`);
    set(s > 0 ? 25 : -27, 13, 7, SMOOTH); // or the dust would climb into the clock's own
    lock(X, 12, 7, `redstone_wire[east=${s > 0 ? S : 'none'},north=none,power=11,south=side,west=${s > 0 ? 'none' : S}]`);
    for (let z = 8; z <= 9; z++) lock(X, 12, z, `redstone_wire[east=none,north=side,power=${18 - z},south=side,west=none]`);
    lock(X, 12, 10, 'redstone_wire[east=none,north=side,power=8,south=side,west=none]'); lock(X, 11, 11, 'redstone_wire[east=none,north=up,power=7,south=side,west=none]');
    if (s > 0) pipe(t, [[21, 11, 12], [21, 9, 12], [15, 9, 12]], [14, 9, 12]);
    set(X, 11, 12, `hopper[enabled=false,facing=${s > 0 ? 'west' : 'down'}]`);
  }
  pipe(t, [[-23, 10, 12], [-23, 9, 12], [-1, 9, 12]], [0, 9, 12]); // both join the Sawmill's share
  // What the Hub has no chest for: out through the west wall, up, and by cart to the annex.
  t.m.tag = 'annex';
  pipe(t, [[-18, 1, -8], [-23, 1, -8], [-23, 1, -10], [-26, 1, -10], [-26, 1, -9]], [-26, 1, -8]); lift(placed(t, [-26, 0, -8], 2), 16, 1, 'south');
  pipe(t, [[-26, 15, -8], [-34, 15, -8], [-34, 15, -10]], [-34, 14, -10]);
  pipe(t, [[-84, 13, 90], [-90, 13, 90], [-90, 13, 91]], [-90, 12, 91]); set(-90, 12, 91, hop('down')); // onto the annex's first copper chest
  // ---------- Nether ----------
  t.m.tag = 'belts';
  pipe(t, [[-11, 7, 145], [-4, 7, 145], [-4, 7, 149]], [-3, 7, 149]); // gold for the piglins
  pipe(t, [[-13, 1, 135], [-13, 1, 134], [10, 1, 134], [10, 1, 132]], [11, 1, 132]); pipe(t, [[7, 1, 143], [7, 1, 135]], [7, 1, 134]);
  pipe(t, [[28, 1, 140], [28, 1, 134], [11, 1, 134]], [10, 1, 134]);
  pump(placed(t, [11, 0, 132], 2), -1); gate(t, 8, 0, 131);
}
