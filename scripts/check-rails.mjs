// Checks the Hub filter line and the shop lanes: node scripts/check-rails.mjs
import { buildCraftorio } from '../designs/craftorio.js';
import { LANES, FILTERS, cellsOf } from '../designs/craftorio-rails.js';
import { CRAFTERS } from '../designs/craftorio-crafters.js';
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
    const [x, y, z] = i.at, target = c.small ? `barrel:${x},${y},${z}` : null, hits = [];
    for (const l of LANES.filter(l => l.item)) for (const [a, b, d] of cellsOf(l.path)) if (id(a, b - 1, d) === 'hopper') { const e = follow(a, b - 1, d); if (c.small ? e === target : e === `dropper:${x},${y - 2},${z}`) hits.push(l.item); }
    check(hits.length === 1 && hits[0] === i.item, `${c.name}: ${i.item} at ${i.at} is fed by ${hits.join(' + ') || 'nothing'}`);
  }
}
for (const f of FILTERS) { const e = follow(f.x, 9, -9); check(e === `lane:${f.lane}`, `${f.item} filter feeds ${e}, not ${f.lane}`); }
for (const l of LANES.filter(l => !l.item && !l.wait.length)) check(cellsOf(l.path).filter(([x, y, z]) => y === 13 && id(x, 12, z) === 'hopper').length >= 6, `${l.name} has too few unloading hoppers`);
console.log(`${LANES.length} lanes, ${mine.size} rails, ${FILTERS.length} filters`); console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
