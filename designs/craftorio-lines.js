// Compaction & Utility and Redstone Works: the two shops that run on one mixed hopper line each.
//
// Everything the Stonemason leaves over comes here by cart, and what one shop leaves goes on to the next. A cart
// empties into a bubble elevator on the Hub side of the shop, which lifts the mix to a hopper line under the top
// ceiling. The line passes both rows of crafters on a floor, drops a floor and does it again. Every crafter takes what it
// needs through its own filters. A little of what it makes drops into the line below now and then, so parts always sit
// at least one floor above whoever uses them. The end of the line loads the cart back to the Hub.
//
// Both shops are drawn in the Redstone Works' own coords: the Hub side is the north wall at z = 32, and the inside
// runs from x -19 to 18 and z 33 to 54. `frame` turns that into place for the other shop.
import { hop, placed, clock } from './craftorio-machines.js';

export const FH9 = 9; // floor height here: the lane crafter with its filters is 9 tall
const SMOOTH = 'smooth_stone', DEEP = 'polished_deepslate', GLASS = 'glass', LOCKED = (f) => `hopper[enabled=false,facing=${f}]`;
const rep = (f, delay = 1) => `repeater[delay=${delay},facing=${f},locked=false,powered=false]`;

/** Lines: corner points in shop coords. `supply` and `back`: which bridge lane brings and which takes away. */
export const LINE_SHOPS = {
  compaction: { frame: [-9, 0, 0], k: 1, floors: 3, supply: 1, back: -2, top: 23,
    path: [[2, 23, 32], [2, 23, 33], [18, 23, 33], [18, 23, 37], [-19, 23, 37], [-19, 23, 50], [18, 23, 50], [18, 17, 50], [18, 17, 37], [-19, 17, 37], [-19, 17, 50], [16, 17, 50], [16, 8, 50], [18, 8, 50], [18, 8, 37], [-19, 8, 37], [-19, 8, 50], [13, 8, 50], [13, 5, 50], [3, 5, 50], [3, 1, 50]] },
  redstone: { frame: [0, 0, 0], k: 0, floors: 4, supply: -2, back: 1, top: 35,
    path: [[-3, 35, 32], [-3, 35, 33], [18, 35, 33], [18, 35, 37], [-19, 35, 37], [-19, 35, 50], [18, 35, 50], [18, 26, 50], [18, 26, 37],
      // around the pipe that drops bows into the dispenser crafter
      [-9, 26, 37], [-9, 26, 38], [-11, 26, 38], [-11, 26, 37],
      [-19, 26, 37], [-19, 26, 50], [16, 26, 50], [16, 17, 50], [18, 17, 50], [18, 17, 37], [-19, 17, 37], [-19, 17, 50], [14, 17, 50], [14, 8, 50], [18, 8, 50], [18, 8, 37], [-19, 8, 37], [-19, 8, 50], [13, 8, 50], [13, 5, 50], [3, 5, 50], [3, 1, 50]] },
};
const rot = (x, z, k) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, z]; };
/** Shop coords to world coords. */
export const toWorld = (shop, [x, y, z]) => { const { frame: f, k } = LINE_SHOPS[shop], [a, c] = rot(x, z, k); return [a + f[0], y, c + f[2]]; };

// Rows: north row (k 0) from the Hub-side wall, south row (k 2) from the far wall. [floor, k, x, name], x is the crafter's own x = 0.
const lanes = (shop, rows, more = {}) => rows.map(([floor, k, x, name]) => ({ shop, floor, fh: FH9, mixed: true, k: (k + LINE_SHOPS[shop].k) % 4, at: at2(shop, x, k ? 53 : 34), names: [name], ...more[name] }));
// Small crafters sit on a line 5 above their floor: k 3 along the north line, k 1 along the south one.
const small = (shop, rows) => rows.map(([floor, k, x, name]) => ({ shop, floor, fh: FH9, small: true, filtered: true, capped: !!floor, k: (k + LINE_SHOPS[shop].k) % 4, at: at2(shop, x, k === 3 ? 40 : 47), step: [0, 0], names: [name] }));
function at2(shop, x, z) { const w = toWorld(shop, [x, 0, z]); return [w[0], w[2]]; }
export const LINE_LAYOUT = [
  // Cheap parts first, the nine-to-one blocks last.
  ...small('compaction', [[2, 3, 8, 'Paper'], [2, 3, 3, 'Iron bars'], [2, 3, -2, 'Glass pane'], [2, 3, -7, 'Carpet'], [2, 3, -12, 'Glowstone'], [2, 3, -17, 'Iron nugget'],
    [2, 1, -12, 'Hay bale'], [2, 1, -7, 'Dried kelp block'], [2, 1, -2, 'Copper block'], [2, 1, 3, 'Gold block'], [2, 1, 8, 'Iron block']]),
  // The blast furnace is a Stonemason recipe, but its line has no room for nine lanes. Everything it needs passes here next.
  ...lanes('compaction', [[1, 0, 2, 'Blast furnace'], [1, 0, -4, 'Firework rocket'], [1, 0, -16, 'Concrete powder'], [1, 2, 13, 'Item frame'], [1, 2, 1, 'Shulker box'], [1, 2, -13, 'Torch'], [0, 2, -4, 'Lantern']], { 'Blast furnace': { recipeShop: 'stonemason' } }),
  ...lanes('redstone', [[3, 0, -18, 'Redstone torch'], [3, 0, -12, 'Bow'], [3, 0, -2, 'Daylight detector'], [3, 0, 10, 'Copper bulb'], [3, 2, 13, 'TNT'], [3, 2, 1, 'Note block'], [3, 2, -11, 'Redstone lamp'],
    [2, 0, -17, 'Dispenser'], [2, 0, -5, 'Dropper'], [2, 0, 7, 'Rail'], [2, 2, 3, 'Comparator'], [2, 2, 13, 'Repeater'], [2, 2, -7, 'Observer'],
    [1, 0, -18, 'Piston'], [1, 0, -6, 'Powered rail'], [1, 0, 6, 'Activator rail'], [1, 2, 13, 'Detector rail'], [1, 2, 1, 'Hopper'], [1, 2, -9, 'Lever'],
    [0, 2, -4, 'Target block'], [0, 2, -12, 'Tripwire hook']], { Dispenser: { direct: ['Bow'] } }),
  ...small('redstone', [[0, 1, 11, 'Redstone block'], [0, 1, 7, 'Honey block']]),
];

/** Parts that other crafters here wait for. They sit at the west end of their rows and leave through a faster valve. */
const PARTS = ['Iron nugget', 'Torch', 'Redstone torch'];
/** Clocks, in world coords. The valve clock is slow: one item per crafter every two minutes or so goes on to storage. */
export const lineClocks = () => Object.entries(LINE_SHOPS).flatMap(([part, s]) => [
  { name: `${part}, parts`, at: [-18, 0, 33], items: part === 'compaction' ? 60 : 20 }, { name: `${part}, ground row`, at: [-11, 0, 33], items: 289 }, { name: `${part}, cart`, at: [4, 0, 33], items: 210 }, { name: `${part}, valves`, at: [12, 0, 33], items: 300 },
].map(c => ({ ...c, part, k: s.k, at: toWorld(part, c.at) })));

/** Every hopper of the line, in shop coords. */
export function lineCells(shop) {
  const { path } = LINE_SHOPS[shop], cs = [path[0]];
  for (const [X, Y, Z] of path.slice(1)) { let [x, y, z] = cs[cs.length - 1]; while (x !== X || y !== Y || z !== Z) { x += Math.sign(X - x); y += Math.sign(Y - y); z += Math.sign(Z - z); cs.push([x, y, z]); } }
  return cs;
}
const way = (dx, dz) => dx ? (dx > 0 ? 'east' : 'west') : dz > 0 ? 'south' : 'north';

export function placeLine(shop, setW, crafters) {
  const s = LINE_SHOPS[shop], t = placed({ set: setW }, s.frame, s.k), { set } = t, cs = lineCells(shop);
  cs.forEach((c, i) => { const n = cs[i + 1]; set(...c, hop(!n || n[1] < c[1] ? 'down' : way(n[0] - c[0], n[2] - c[2]))); });
  for (const c of crafters.filter(c => c.shop === shop)) {
    const p = placed({ set: setW }, c.origin, c.k).set, ground = !c.floor;
    if (!c.small && !ground) p(4, 0, 3, GLASS); // dust runs over the line of the floor below here
    if (c.small) { // out from under the barrel, and into the line below (or the cart's own line in the ground floor)
      for (let x = 0; x < 3; x++) p(x, 0, 0, x ? hop('east') : LOCKED('east')); p(3, 0, 0, ground ? hop('east') : hop('down')); if (!ground) p(0, 0, -2, GLASS);
      continue;
    }
    if (c.name === 'Bow') { // straight down the pipe to the dispenser crafter: bows don't stack, so they stay off the line
      for (const [y, z, b] of [[1, 2, hop('down')], [1, 3, 'air'], [1, 4, 'air'], [1, 5, 'air'], [0, 2, hop('south')]]) p(2, y, z, b); for (let y = 0; y >= -3; y--) p(2, y, 3, hop('down')); continue;
    }
    p(2, 0, 2, hop(ground ? 'north' : 'south')); p(2, 0, ground ? 1 : 3, ground ? hop('west') : hop('down'));
  }
  // Ground floor: its crafters' extras run through the floor into the side of the cart.
  const low = crafters.filter(c => c.shop === shop && !c.floor && !c.small); const far = Math.min(...low.map(c => LINE_LAYOUT.length && shopX(shop, c) - 2));
  for (let x = far; x < 3; x++) set(x, 0, 52, hop('east')); set(3, 0, 52, hop('north')); set(3, 0, 51, hop('north'));
  const lowSmall = crafters.filter(c => c.shop === shop && !c.floor && c.small).map(c => shopX(shop, c)); if (lowSmall.length) for (let x = Math.max(...lowSmall); x > 3; x--) set(x, 0, 51, hop('west'));
  elevator(shop, t);
  for (let f = 0; f < s.floors; f++) for (const x of [-14, -6, 2, 10]) set(x, f * FH9 + 8, 44, 'lantern[hanging=true,waterlogged=false]');
}
/** A crafter's x in shop coords. */
const shopX = (shop, c) => { const s = LINE_SHOPS[shop]; return s.k ? c.origin[2] : c.origin[0]; };

// ---------- bubble elevator ----------
// The cart's hopper feeds a dropper, and a comparator that watches the dropper makes it fire at hopper speed for as
// long as there's something in it. Items ride the bubbles to the top and wash into the first hopper of the line.
function elevator(shop, { set, fill }) {
  const { supply: a, top } = LINE_SHOPS[shop], m = a > 0 ? 1 : -1, x = a + m, out = m > 0 ? 'east' : 'west', back = m > 0 ? 'west' : 'east', H = top + 1;
  const W = (o) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => { const q = m > 0 ? d : { east: 'west', west: 'east' }[d] || d; return `${d}=${o[q] || 'none'}`; }).join(',')},power=0]`, S = 'side';
  set(a, 2, 30, hop('down')); set(a, 1, 30, hop(out));
  for (let i = 0; i <= 3; i++) for (const z of [29, 30]) { set(x + m * i, 0, z, SMOOTH); for (const y of [1, 2, 3]) set(x + m * i, y, z, 'air'); }
  for (let y = 1; y <= H + 1; y++) { for (const [q, z] of [[x - 1, 31], [x + 1, 31], [x, 30]]) if (!(q === a && y === 3)) set(q, y, z, GLASS); if (y <= H) set(x, y, 31, 'water[level=0]'); }
  set(x, H + 1, 31, GLASS); set(x, 0, 31, 'soul_sand');
  for (let y = 1; y <= H + 1; y++) set(x, y, 32, DEEP);
  set(x, H, 32, 'water[level=1]'); for (const q of [x - 1, x + 1]) set(q, H, 32, DEEP); set(x, H, 33, DEEP); set(x, H - 1, 32, hop('south'));
  set(x, 1, 30, 'dropper[facing=south,triggered=false]');
  set(x + m, 1, 30, `comparator[facing=${back},mode=subtract,powered=false]`); set(x + 2 * m, 1, 30, rep(back));
  set(x + 3 * m, 1, 30, W({ west: S, north: S })); set(x + 3 * m, 1, 29, W({ south: S, west: S })); set(x + 2 * m, 1, 29, W({ east: S, west: S })); set(x + m, 1, 29, W({ east: S, south: S, west: 'up' }));
  set(x, 1, 29, SMOOTH); set(x, 2, 29, W({ east: S, west: S }));
}

// ---------- wiring ----------
/** Valves and cart pulses. `wire` marks dust, which joins up by itself afterwards (craftorio-rails.js). */
export function lineWires(shop, setW, wireW, crafters) {
  const s = LINE_SHOPS[shop], { set } = placed({ set: setW }, s.frame, s.k), wire = (x, y, z) => wireW(...toWorld(shop, [x, y, z]));
  const mine = crafters.filter(c => c.shop === shop && c.name !== 'Bow');
  // The slow clock's pulse climbs a torch tower at the east end, the parts' clock another one at the west end.
  wire(14, 1, 38); for (let z = 38; z <= 43; z++) { wire(13, 1, z); wire(-15, 1, z); } wire(14, 1, 43); wire(-16, 1, 38); wire(-16, 1, 43);
  const nets = [new Set(), new Set()];
  for (const [tx, m, fast] of [[15, -1, false], [-17, 1, true]]) valves(tx, m, mine.filter(c => c.floor && PARTS.includes(c.name) === fast), nets[+fast]);
  // The two valves must not touch: joined dust would only open when both pulse at once.
  for (const k of nets[0]) { const [x, y, z] = k.split(',').map(Number); for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (nets[1].has(`${x + a},${y},${z + b}`)) throw new Error(`${shop}: the valves' dust joins at ${k}`); }
  // Every second block of a tower flips the pulse, so each floor taps it where it's on at rest.
  function valves(tx, m, list, net) {
    const dust = (x, y, z) => { net.add(`${x},${y},${z}`); wire(x, y, z); };
    const top = Math.max(...list.map(c => c.floor)), side = m < 0 ? 'west' : 'east', back = m < 0 ? 'east' : 'west', last = FH9 * top + (top === 3 ? 2 : 1);
    for (let y = 1; y <= last; y++) set(tx, y, 43, y % 2 ? DEEP : `redstone_torch[lit=${y % 4 === 2}]`);
    for (let f = 1; f <= top; f++) {
      const y = f * FH9 + 1, rows = list.filter(c => c.floor === f); if (!rows.length) continue; let T = tx + m, start = 15;
      if (f === 3) { set(T, y + 1, 43, `redstone_wall_torch[facing=${side},lit=true]`); set(T + m, y, 43, SMOOTH); dust(T + m, y + 1, 43); T += 2 * m; start = 14; }
      const north = [], south = [];
      for (const c of rows) { const x = shopX(shop, c), k = (c.k - s.k + 4) % 4; if (c.small) (k === 3 ? north : south).push(x); else (k === 0 ? north : south).push(k === 0 ? x + 2 : x - 2); }
      for (let z = north.length ? 42 : 43; z <= (south.length ? 45 : 43); z++) dust(T, y, z);
      for (const [z, xs, dz] of [[42, north, -1], [45, south, 1]]) if (xs.length) {
        const branch = (x) => { dust(x, y, z + dz); if (rows[0].small) set(x + dz, y, z + dz, rep(dz < 0 ? 'east' : 'west')); };
        // The repeater goes nowhere. It bends the dust, which would hold a small crafter powered if it pointed at the
        // barrel; more dust there would upset the stock reading.
        if (xs.includes(T)) branch(T);
        for (const d of [-1, 1]) { let p = start - Math.abs(z - 43); const ends = xs.filter(q => (q - T) * d > 0); if (!ends.length) continue;
          for (let x = T + d; (x - (d < 0 ? Math.min(...ends) : Math.max(...ends))) * d <= 0; x += d) {
            if (--p <= 7 && !xs.some(q => Math.abs(q - x) <= 1)) { set(x, y, z, rep(d < 0 ? 'east' : 'west')); p = 16; } else dust(x, y, z);
            if (xs.includes(x)) branch(x);
          } }
      }
    }
  }
  // Ground row: its own clock and torch.
  const low = mine.filter(c => !c.floor && !c.small).map(c => shopX(shop, c) - 2);
  for (let z = 39; z <= 43; z++) wire(-9, 1, z); set(-9, 1, 44, DEEP); set(-9, 1, 45, 'redstone_wall_torch[facing=south,lit=true]');
  for (let x = Math.min(-9, ...low); x <= Math.max(-9, ...low); x++) { if (x !== -9) wire(x, 1, 45); if (low.includes(x)) wire(x, 1, 46); }
  // Launch pulses: the cart at the end of the line, and the one at the elevator.
  for (let z = 39; z <= 44; z++) wire(6, 1, z); wire(5, 1, 44); for (let z = 44; z <= 50; z++) wire(4, 1, z);
  const a = s.supply, from = a < s.back ? -9 : 6; for (let x = Math.min(from, a); x <= Math.max(from, a); x++) wire(x, 1, 38);
  for (const z of [37, 36, 35]) wire(a, 1, z); set(a, 1, 34, SMOOTH); wire(a, 2, 34); set(a, 2, 33, SMOOTH); wire(a, 3, 33); set(a, 2, 32, SMOOTH); set(a, 1, 32, SMOOTH); set(a, 3, 32, rep('south'));
}
