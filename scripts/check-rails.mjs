// Checks the Hub filter line and the shop lanes: node scripts/check-rails.mjs
import { buildCraftorio } from '../designs/craftorio.js';
import { LANES, FILTERS, CLOCKS, STONE_LINE, cellsOf } from '../designs/craftorio-rails.js';
import { CRAFTERS as ALL } from '../designs/craftorio-crafters.js';
import { LINE_SHOPS, lineCells, toWorld } from '../designs/craftorio-lines.js';
const CRAFTERS = ALL.filter(c => ['sawmill', 'stonemason'].includes(c.shop));
import { placed, clock } from '../designs/craftorio-machines.js';
import { TaggedModel } from '../pieces.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const m = buildCraftorio(), S = 79, full = (x, y, z) => m.stateAt(x + S, y, z + S).replace('minecraft:', ''), id = (x, y, z) => full(x, y, z).replace(/\[.*/, '');
const D = { east: [1, 0], west: [-1, 0], south: [0, 1], north: [0, -1] };
const THIN = /^(air|hopper|redstone_wire|comparator|repeater|.*torch|lever|.*rail|ladder|lantern|.*slab|glass|composter)$/;
const mine = new Map(LANES.flatMap(l => cellsOf(l.path).map(c => [String(c), l.name])));
check(mine.size === LANES.reduce((n, l) => n + cellsOf(l.path).length, 0), 'two lanes share a cell');
for (const l of LANES) {
  const cs = cellsOf(l.path), under = new Map();
  cs.forEach(([x, y, z], i) => {
    check(/rail$/.test(id(x, y, z)), `${l.name}: no rail at ${x},${y},${z} (${id(x, y, z)})`);
    if (y > 0) check(!THIN.test(id(x, y - 1, z)) || /^(hopper|glass)$/.test(id(x, y - 1, z)), `${l.name}: nothing holds the rail at ${x},${y},${z} (${id(x, y - 1, z)})`);
    const top = id(x, y + 1, z); check(!full(x, y, z).includes('ascending') || THIN.test(top) && top !== 'glass', `${l.name}: slope blocked at ${x},${y},${z} by ${top}`);
    if (id(x, y - 1, z) === 'hopper') under.set(`${x},${y - 1},${z}`, i);
    // Rails next to each other must join: the neighbor is where the shape says.
    const shape = full(x, y, z).match(/shape=(\w+)/)[1], want = shape.startsWith('asc') ? [shape.slice(10), { east: 'west', west: 'east', north: 'south', south: 'north' }[shape.slice(10)]] : shape.split('_');
    for (const n of [cs[i - 1], cs[i + 1]]) if (n) check(want.some(w => D[w][0] === n[0] - x && D[w][1] === n[2] - z), `${l.name}: ${shape} at ${x},${y},${z} doesn't reach ${n}`);
  });
  for (const e of [[cs[0], cs[1]], [cs.at(-1), cs.at(-2)]]) { const [a, b] = e, w = [2 * a[0] - b[0], a[1], 2 * a[2] - b[2]]; check(/^powered/.test(id(...a)), `${l.name}: end at ${a} isn't powered`); check(!THIN.test(id(...w)) && id(...w) !== 'redstone_block', `${l.name}: nothing solid past the end at ${w} (${id(...w)})`); }
}
// Leaving a corner a cart hangs over the next row for a tick, so no other lane may have a pickup within 2 blocks of one.
for (const l of LANES) { const cs = cellsOf(l.path); cs.forEach((c, i) => { const a = cs[i - 1], b = cs[i + 1]; if (!a || !b || a[0] === b[0] || a[2] === b[2]) return;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const p = [c[0] + dx, c[1], c[2] + dz], who = mine.get(String(p)); check(!who || who === l.name || (!l.item && !LANES.find(q => q.name === who).item) || id(p[0], p[1] - 1, p[2]) !== 'hopper', `${l.name}: carts swing over ${who}'s pickup at ${p}`); } }); }
// Two lanes that turn side by side end up bumping, however they're timed. The output lanes in the Hub are the one
// exception: equal lengths, one clock, 14 ticks apart.
const corners = LANES.flatMap(l => { const cs = cellsOf(l.path); return cs.filter((c, i) => cs[i - 1] && cs[i + 1] && cs[i - 1][0] !== cs[i + 1][0] && cs[i - 1][2] !== cs[i + 1][2]).map(c => [l, c]); });
for (const [a, p] of corners) for (const [b, q] of corners) if (a.name < b.name && (a.item || b.item)) check(Math.max(Math.abs(p[0] - q[0]), Math.abs(p[2] - q[2])) > 1 || p[1] !== q[1], `${a.name} and ${b.name} corner side by side at ${p}`);
// Follow a hopper to where its items end up.
const follow = (x, y, z) => { for (let n = 0; n < 200; n++) { const s = full(x, y, z), i = id(x, y, z); if (mine.has(`${x},${y},${z}`)) return `lane:${mine.get(`${x},${y},${z}`)}`; if (i !== 'hopper') return `${i}:${x},${y},${z}`; const f = s.match(/facing=(\w+)/)[1]; if (f === 'down') y--; else { x += D[f][0]; z += D[f][1]; } } return 'loop'; };
for (const c of CRAFTERS.filter(c => c.shop === 'sawmill')) {
  const out = follow(c.out[0], c.out[1] - 1, c.out[2]); check(/^lane:(Output|Planks express)/.test(out), `${c.name}: output goes to ${out}`);
  // Its inputs: walk back from every pickup under a lane.
  for (const i of c.inputs) {
    const [x, y, z] = i.at, target = c.small ? `crafter:${c.at}` : null, hits = [];
    for (const l of LANES.filter(l => l.item)) for (const [a, b, d] of cellsOf(l.path)) if (id(a, b - 1, d) === 'hopper') { const e = follow(a, b - 1, d); if (c.small ? e === target : e === `dropper:${x},${y - 2},${z}`) hits.push(l.item); }
    check(new Set(hits).size === 1 && hits[0] === i.item, `${c.name}: ${i.item} at ${i.at} is fed by ${hits.join(' + ') || 'nothing'}`);
  }
}
for (const f of FILTERS) { const e = follow(f.x, 9, -9); check(e === `lane:${f.lane}`, `${f.item} filter feeds ${e}, not ${f.lane}`); }
for (const l of LANES.filter(l => !l.item && !l.wait.length)) check(cellsOf(l.path).filter(([x, y, z]) => y === 13 && id(x, 12, z) === 'hopper').length >= 6, `${l.name} has too few unloading hoppers`);
// Rails, hoppers and wires only replace floors, old track, and a lane crafter's input barrels.
const tm = buildCraftorio(TaggedModel), covered = {};
for (const [i, u] of tm.under) if (/^rails:/.test(tm.tags[tm.owner[i]])) { const now = tm.palette[tm.cells[i]].replace(/minecraft:|\[.*/g, ''), was = tm.palette[u[u.length - 1][1]].replace(/minecraft:|\[.*/g, ''), top = tm.palette[u[0][1]].replace(/minecraft:|\[.*/g, ''); const y = Math.floor(i / (tm.sx * tm.sz)), x = i % tm.sx - S, z = Math.floor((i % (tm.sx * tm.sz)) / tm.sx) - S;
  if (Object.keys(LINE_SHOPS).some(k => { const sh = LINE_SHOPS[k], e = sh.path[0], w = toWorld(k, e); return Math.abs(x - w[0]) <= 5 && Math.abs(z - w[2]) <= 5 && (k === 'redstone' ? z < 34 : x > -43); }) || (now === 'hopper' && top === 'glass')) continue; // the elevator goes up through the trim
  if (y >= 28 && y <= 28 && x === -10 && z >= 36 && z <= 39) continue; // the bow pipe
  const crafter = /^crafters:/.test(tm.tags[u[0][0]]); if (crafter ? !(/^(barrel|smooth_stone)$/.test(top) && x < 23) : !/^(air|barrel|polished_deepslate|deepslate_tiles|smooth_stone|stone_bricks|redstone_block|.*rail|.*planks|lantern)$/.test(top) || (top !== 'air' && y % 6 && y > 1 && x > 23 && y !== 7 && y !== 8)) (covered[`${now} over ${top}${crafter ? ' (crafter)' : ''}`] ||= []).push(`${x},${y},${z}`); void was; }
for (const [k, v] of Object.entries(covered)) check(false, `${k}: ${v.length}, ${v.slice(0, 5).join(' ')}`);
// Stonemason: the line reaches the leftovers cart, every filter hangs right under it, and what a crafter makes drops
// back into the line before it passes anyone who needs it.
const line = new Map(); { let [x, y, z] = STONE_LINE[0]; for (let n = 0; n < 600 && id(x, y, z) === 'hopper'; n++) { line.set(`${x},${y},${z}`, n); const f = full(x, y, z).match(/facing=(\w+)/)[1]; if (f === 'down') y--; else { x += D[f][0]; z += D[f][1]; } } check(mine.get(`${x},${y},${z}`) === 'Stone leftovers', `the stone line ends at ${x},${y},${z}`); }
const drops = {}; for (const c of CRAFTERS.filter(c => c.filtered)) { let [x, y, z] = c.out; y--; for (let n = 0; n < 30 && !line.has(`${x},${y},${z}`) && id(x, y, z) === 'hopper'; n++) { const f = full(x, y, z).match(/facing=(\w+)/)[1]; if (f === 'down') y--; else { x += D[f][0]; z += D[f][1]; } }
  const at = line.get(`${x},${y},${z}`); drops[c.name] = at ?? Infinity; check(at !== undefined || (!c.floor && mine.get(`${x},${y},${z}`) === 'Stone leftovers'), `${c.name}: output goes to ${id(x, y, z)} at ${x},${y},${z}`); }
for (const c of CRAFTERS.filter(c => c.filtered)) { const [x, y, z] = c.inputs[0].at, at = line.get(`${x},${y + 1},${z}`), from = drops[c.inputs[0].item]; check(at !== undefined, `${c.name}'s filter isn't under the line`); check(from === undefined || from <= at, `${c.name}: ${c.inputs[0].item} joins the line after it has passed`); }
// The two line shops: the same, for every ingredient of every crafter.
for (const [shop, sh] of Object.entries(LINE_SHOPS)) {
  const cs = ALL.filter(c => c.shop === shop), pos = new Map(), step = ([x, y, z]) => { const f = full(x, y, z).match(/facing=(\w+)/)[1]; return f === 'down' ? [x, y - 1, z] : [x + D[f][0], y, z + D[f][1]]; };
  let p = toWorld(shop, sh.path[0]); for (let n = 0; n < 1500 && id(...p) === 'hopper'; n++) { pos.set(String(p), n); p = step(p); }
  check(mine.get(String(p))?.toLowerCase().startsWith(shop) && pos.size === lineCells(shop).length, `the ${shop} line ends at ${p} after ${pos.size} of ${lineCells(shop).length} hoppers`);
  const from = {}, made = new Set(cs.map(c => c.name));
  for (const c of cs) { let q = [c.out[0], c.out[1] - 1, c.out[2]]; for (let n = 0; n < 60 && !pos.has(String(q)) && (id(...q) === 'hopper' ); n++) q = step(q);
    if (c.name === 'Bow') { check(id(...q) === 'dropper' && String([q[0], q[1] + 2, q[2]]) === String(cs.find(d => d.name === 'Dispenser').inputs.find(i => i.direct).at), `Bow: the pipe ends in ${id(...q)} at ${q}`); continue; }
    from[c.name] = pos.get(String(q)) ?? Infinity; check(pos.has(String(q)) || (!c.floor && mine.get(String(q))?.toLowerCase().startsWith(shop)), `${c.name}: output goes to ${id(...q)} at ${q}`); }
  for (const c of cs) for (const i of c.inputs) if (!i.direct) { const at = pos.get(String([i.at[0], i.at[1] + 1, i.at[2]])); check(id(...i.at) === 'hopper' && at !== undefined, `${c.name}: the filter for ${i.item} isn't under the line`); check(!made.has(i.item) || from[i.item] <= at, `${c.name}: ${i.item} joins the line after it has passed`); }
  // Locks: every hopper that waits for a valve has dust on it, or on a floor block beside it.
  m.forEach((X, y, Z) => { const x = X - S, z = Z - S, b = id(x, y, z); if (b !== 'hopper' || y % 9 || !y || !full(x, y, z).includes('enabled=false') || (shop === 'redstone' ? z < 33 || z > 54 : x > -42 || x < -63)) return;
    const on = (a, c) => id(a, y + 1, c) === 'redstone_wire' && !full(a, y + 1, c).includes('power=0'); check(on(x, z) || Object.values(D).some(([a, c]) => !THIN.test(id(x + a, y, z + c)) && on(x + a, z + c)) || (id(x, y + 1, z) === 'smooth_stone' && Object.values(D).some(([a, c]) => on(x + a, z + c))), `nothing locks the hopper at ${x},${y},${z}`); });
}
// Dust, or anything else that powers the block it stands on, must not sit one block above a hopper.
m.forEach((x, y, z) => { const X = x - S, Z = z - S; if (id(X, y, Z) === 'hopper' && !THIN.test(id(X, y + 1, Z)) && !/^(barrel|chest|dropper|crafter|composter|piston)/.test(id(X, y + 1, Z)) && /^(redstone_wire|lever|redstone_block)$/.test(id(X, y + 2, Z)) && !(X < 23 && Z < -30)) check(false, `hopper at ${X},${y},${Z} is locked by ${id(X, y + 2, Z)} above`); });
const swing = new Set(CLOCKS.map(c => { let o; placed({ set: (x, y, z) => { o = [x, y, z]; } }, c.at, c.k).set(1, 1, 1, ''); return String(o); })); // the clocks' own blocks move
// Nothing outside a clock may touch its dust, or it never swings again.
for (const c of CLOCKS.filter(c => !c.share)) { const own = new Set(), dusts = []; const t = placed({ set: (x, y, z, b) => { own.add(`${x},${y},${z}`); if (/redstone_wire/.test(b)) dusts.push([x, y, z]); } }, c.at, c.k); clock(t); t.set(1, 1, 2, ''); t.set(2, 1, 3, ''); t.set(1, 1, 1, '');
  for (const [x, y, z] of dusts) for (const [dx, dz] of Object.values(D)) for (const dy of [0, 1, -1]) { const q = [x + dx, y + dy, z + dz]; check(own.has(String(q)) || !/^(redstone_wire|repeater|comparator|redstone_block|redstone_torch|lever)$/.test(id(...q)) || (id(...q) === 'repeater' && !dy), `${c.name}: ${id(...q)} at ${q} touches its dust`); } }
// Dust beside a redstone block is always on, so nothing it leads to ever switches.
m.forEach((x, y, z) => { const X = x - S, Z = z - S; if (id(X, y, Z) === 'redstone_wire') for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) check(id(X + a, y + b, Z + c) !== 'redstone_block' || swing.has(`${X + a},${y + b},${Z + c}`), `dust at ${X},${y},${Z} is always on, from the redstone block at ${X + a},${y + b},${Z + c}`); });
// Follow each clock's pulse through dust and repeaters to every waiting cart's stop block (or the rail itself).
{
  const lit = new Set(), q = [];
  const go = (x, y, z, p) => { const k = `${x},${y},${z}`; if (p > 0 && id(x, y, z) === 'redstone_wire' && !(lit[k] >= p)) { lit[k] = p; q.push([x, y, z]); } };
  for (const c of CLOCKS.filter(c => !c.share)) { let o; placed({ set: (x, y, z) => { o = [x, y, z]; } }, c.at, c.k).set(2, 1, 5, ''); go(...o, 15); }
  const hit = new Set();
  while (q.length) { const [x, y, z] = q.pop(), p = lit[`${x},${y},${z}`], s = full(x, y, z); hit.add(`${x},${y - 1},${z}`);
    for (const [d, [dx, dz]] of Object.entries(D)) { const a = s.match(new RegExp(`${d}=(\\w+)`))[1]; if (a === 'none') continue; const X = x + dx, Z = z + dz; hit.add(`${X},${y},${Z}`);
      go(X, y, Z, p - 1); if (a === 'up' && THIN.test(id(x, y + 1, z))) go(X, y + 1, Z, p - 1); if (THIN.test(id(X, y, Z))) go(X, y - 1, Z, p - 1);
      let r = [X, y, Z]; for (let n = 0; n < 5 && id(...r) === 'repeater'; n++) { const f = full(...r).match(/facing=(\w+)/)[1], [ex, ez] = D[f]; if (ex !== -dx || ez !== -dz) break; r = [r[0] + dx, y, r[2] + dz]; hit.add(String(r)); go(...r, 15); } } }
  for (const l of LANES) { const cs = cellsOf(l.path); for (const [w, a, b] of [['hub', cs[0], cs[1]], ['shop', cs.at(-1), cs.at(-2)]]) if (l.wait.includes(w)) check(hit.has(`${2 * a[0] - b[0]},${a[1]},${2 * a[2] - b[2]}`) || hit.has(String(a)), `${l.name}: no pulse reaches the ${w} end`); }
}
// Dust, repeaters and comparators pop off anything that isn't a solid top, a rail for one.
for (let y = 1; y < 45; y++) for (let x = -S; x <= S; x++) for (let z = -S; z <= S; z++) if (/^(redstone_wire|repeater|comparator)$/.test(id(x, y, z))) check(!/^(air|.*rail|redstone_wire|comparator|repeater|.*torch|lever|ladder|chest|.*chest)$/.test(id(x, y - 1, z)), `${id(x, y, z)} at ${x},${y},${z} has nothing to stand on (${id(x, y - 1, z)})`);
console.log(`${LANES.length} lanes, ${mine.size} rails, ${FILTERS.length} filters`); for (const l of LANES) { const c = cellsOf(l.path); for (const [e, n] of [['hub', c[1]], ['shop', c[c.length - 2]]]) if (l.wait.includes(e)) check(id(...n) !== 'powered_rail', `${l.name}: a powered rail beside the ${e} end keeps it switched on`); }
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
