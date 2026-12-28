// Checks the autocrafters in the Craftorio shops: node scripts/check-crafters.mjs
import { buildCraftorio, BUILDINGS, extras } from '../designs/craftorio.js';
import { CRAFTERS, placeCrafters, isSmall, lanesOf } from '../designs/craftorio-crafters.js';
import { RECIPES } from '../designs/craftorio-recipes.js';
import { TaggedModel } from '../pieces.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const id = (s) => s.replace('minecraft:', '').replace(/\[.*/, '');

check(CRAFTERS.length === RECIPES.length, `${CRAFTERS.length} crafters for ${RECIPES.length} recipes`);
for (const r of RECIPES) check(CRAFTERS.filter(c => c.name === r.name && c.shop === r.shop).length === 1, `${r.name} isn't placed exactly once`);
for (const c of CRAFTERS) check(c.small === isSmall(RECIPES.find(r => r.name === c.name)), `${c.name} is in the wrong kind of crafter`);

// Each cell belongs to one crafter, stands inside its shop, and was empty before (or floor, for the torch in the floor).
const m = buildCraftorio(TaggedModel), S = 79, seen = new Map(), at = (x, y, z) => m.stateAt(x + S, y, z + S);
let who = null; const mine = new Map();
let n = -1; placeCrafters({ tag: () => { who = CRAFTERS[++n]; }, set: (x, y, z, b) => {
  const k = `${x},${y},${z}`, bd = BUILDINGS.find(q => q.key === who.shop); mine.set(k, id(b));
  check(!seen.has(k), `${who.name} overlaps ${seen.get(k)?.name} at ${k}`); seen.set(k, who);
  check(x > bd.x0 && x < bd.x0 + bd.w - 1 && z > bd.z0 && z < bd.z0 + bd.d - 1 && y < bd.floors * bd.fh, `${who.name} leaves the building at ${k}`);
  const under = m.under.get(m.idx(x + S, y, z + S));
  if (y % bd.fh === 0) check(id(b) === 'redstone_wall_torch' && under, `${who.name} replaces floor with ${b}`); else check(!under, `${who.name} replaces ${under && m.palette[under[0][1]]} at ${k}`);
  check(id(at(x, y, z)) === id(b), `${who.name}: ${k} was covered by ${at(x, y, z)}`);
} });
const ex = extras(); check(ex.filter(e => e.off).length === 91 && ex.filter(e => e.page).length === 91, 'stored data is missing for some crafters');
for (const e of ex) check(id(m.stateAt(e.x, e.y, e.z)) === e.block, `stored ${e.block} data at ${e.x},${e.y},${e.z} has no block`);
// Redstone of one crafter must not sit against a part of another that reacts to it.
const POWER = /^(redstone_wire|redstone_wall_torch|lever|observer)$/, REACT = /^(redstone_wire|redstone_wall_torch|comparator|repeater|hopper|dropper|crafter|note_block|sticky_piston)$/;
const near = {};
for (const [k, a] of mine) if (POWER.test(a)) { const [x, y, z] = k.split(',').map(Number);
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = `${x + dx},${y + dy},${z + dz}`, b = mine.get(q); if (b && REACT.test(b) && seen.get(q) !== seen.get(k)) (near[`${a} beside ${b}`] ||= []).push(`${seen.get(k).name}/${seen.get(q).name} ${k}`); } }
for (const [k, v] of Object.entries(near)) console.log('  look at', k, v.length, v.slice(0, 4).join(' · '));
// Room to walk: every lever and output barrel can be reached from the door or ladder.
for (const bd of BUILDINGS.slice(1)) {
  const pass = (x, y, z) => { const s = id(at(x, y, z)); return s === 'air' || s === 'ladder' || /rail$/.test(s); }, stand = (x, y, z) => pass(x, y, z) && pass(x, y + 1, z);
  const lad = [bd.x0 + bd.w - 4, bd.z0 + bd.d - 2]; const q = [[lad[0], 1, lad[1]]], got = new Set(q.map(String));
  while (q.length) { const [x, y, z] = q.pop(); const next = [[x + 1, y, z], [x - 1, y, z], [x, y, z + 1], [x, y, z - 1]].filter(([, yy]) => (yy - 1) % bd.fh === 0); if (id(at(x, y, z)) === 'ladder' || id(at(x, y - 1, z)) === 'ladder') next.push([x, y + 1, z]); if (id(at(x, y - 1, z)) === 'ladder') next.push([x, y - 1, z]);
    for (const c of next) if (!got.has(String(c)) && c[1] < bd.floors * bd.fh && c[0] > bd.x0 && c[0] < bd.x0 + bd.w - 1 && c[2] > bd.z0 && c[2] < bd.z0 + bd.d - 1 && stand(...c)) { got.add(String(c)); q.push(c); } }
  for (const c of CRAFTERS.filter(c => c.shop === bd.key)) for (const [part, p] of [['lever', c.lever], ['lectern', c.lectern], ['crafter', c.at], ['output', c.out], ...c.inputs.map(i => [i.item, i.at])]) {
    let best = Infinity; for (const g of got) { const [x, y, z] = g.split(',').map(Number); if (y !== c.floor * bd.fh + 1) continue; best = Math.min(best, Math.hypot(Math.max(0, Math.abs(p[0] - x) - .5), p[1] < y + 1.6 ? Math.max(0, y + 1.6 - p[1] - 1) : p[1] - y - 1.6, Math.max(0, Math.abs(p[2] - z) - .5))); }
    check(best <= 4.5, `${bd.name}: ${c.name} ${part} is ${best.toFixed(1)} blocks from anywhere you can stand`);
  }
}
const by = (f) => BUILDINGS.slice(1).map(b => `${b.name} ${CRAFTERS.filter(c => c.shop === b.key && f(c)).length}`).join(', ');
console.log('Small:', by(c => c.small)); console.log('Lane: ', by(c => !c.small));
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
