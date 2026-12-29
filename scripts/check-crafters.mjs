// Checks the autocrafters in the Craftorio shops: node scripts/check-crafters.mjs
import { buildCraftorio, BUILDINGS, extras } from '../designs/craftorio.js';
import { CRAFTERS, placeCrafters, isSmall, lanesOf } from '../designs/craftorio-crafters.js';
import { RECIPES } from '../designs/craftorio-recipes.js';
import { TaggedModel } from '../pieces.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const id = (s) => s.replace('minecraft:', '').replace(/\[.*/, '');

check(CRAFTERS.length === RECIPES.length, `${CRAFTERS.length} crafters for ${RECIPES.length} recipes`);
for (const r of RECIPES) check(CRAFTERS.filter(c => c.name === r.name && c.recipeShop === r.shop).length === 1, `${r.name} isn't placed exactly once`);
for (const c of CRAFTERS) check(c.small === isSmall(RECIPES.find(r => r.name === c.name)), `${c.name} is in the wrong kind of crafter`);

// Each cell belongs to one crafter, stands inside its shop, and was empty before (or floor, for the torch in the floor).
const m = buildCraftorio(TaggedModel), S = 79, seen = new Map(), at = (x, y, z) => m.stateAt(x + S, y, z + S);
let who = null; const mine = new Map(), last = new Map();
let n = -1; placeCrafters({ tag: () => { who = CRAFTERS[++n]; }, set: (x, y, z, b) => {
  const k = `${x},${y},${z}`, bd = BUILDINGS.find(q => q.key === who.shop); const was = mine.get(k); mine.set(k, id(b));
  // Neighbors in a filtered row share a bookshelf, which first goes down as the lever's plain block.
  check(!seen.has(k) || seen.get(k) === who || [id(b), was].every(v => /^(chiseled_bookshelf|smooth_stone)$/.test(v)), `${who.name} overlaps ${seen.get(k)?.name} at ${k}`); seen.set(k, who);
  check(x > bd.x0 && x < bd.x0 + bd.w - 1 && z > bd.z0 && z < bd.z0 + bd.d - 1 && y < bd.floors * bd.fh, `${who.name} leaves the building at ${k}`);
  const i = m.idx(x + S, y, z + S), railed = /^rails:/.test(m.tags[m.owner[i]]); // rails swap barrels for hoppers
  const under = m.under.get(i)?.filter(([t]) => !/^crafters:/.test(m.tags[t]));
  check(y % bd.fh !== 0, `${who.name} replaces floor with ${b}`); check(!under?.length || under.every(([, p]) => m.palette[p] === 'minecraft:air') || (who.lift && y % bd.fh === who.lift), `${who.name} replaces ${under?.length && m.palette[under[0][1]]} at ${k}`);
  mine.set(k, id(b)); last.set(k, [who, b, railed]);
} });
for (const [k, [who, b, railed]] of last) { const [x, y, z] = k.split(',').map(Number); check(railed || who.filtered || (who.gated && id(at(x, y, z)) === 'chiseled_bookshelf') || id(at(x, y, z)) === id(b), `${who.name}: ${k} was covered by ${at(x, y, z)}`); }
const ex = extras(); check(ex.filter(e => e.off).length === 91 && ex.filter(e => e.page).length === 91, 'stored data is missing for some crafters');
for (const e of ex) check(id(m.stateAt(e.x, e.y, e.z)) === e.block, `stored ${e.block} data at ${e.x},${e.y},${e.z} has no block`);
// Redstone of one crafter must not sit against a part of another that reacts to it.
const POWER = /^(redstone_wire|redstone_wall_torch|lever|observer)$/, REACT = /^(redstone_wire|redstone_wall_torch|comparator|repeater|hopper|dropper|crafter|note_block|sticky_piston)$/;
const pass0 = (x, y, z) => /^(air|hopper|redstone_wire|comparator|repeater|.*torch|lever|.*rail|ladder|glass|lectern|.*slab)$/.test(id(at(x, y, z)));
const near = {};
for (const [k, a] of mine) if (POWER.test(a)) { const [x, y, z] = k.split(',').map(Number);
  for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const q = `${x + dx},${y + dy},${z + dz}`, b = mine.get(q); if (b && REACT.test(b) && seen.get(q) !== seen.get(k)) (near[`${a} beside ${b}`] ||= []).push(`${seen.get(k).name}/${seen.get(q).name} ${k}`); } }
for (const [k, v] of Object.entries(near)) console.log('  look at', k, v.length, v.slice(0, 4).join(' · '));
// Dust that points at a solid block powers it, and a barrel under a crafter would pass that on.
for (const c of CRAFTERS) { const [x, y, z] = c.out; for (const [d, dx, dz] of [['west', 1, 0], ['east', -1, 0], ['north', 0, 1], ['south', 0, -1]]) { const s = at(x + dx, y, z + dz); if (/redstone_wire/.test(s)) check(s.includes(`${d}=none`) || !c.small || s.includes(`${{ west: 'north', east: 'north', north: 'west', south: 'west' }[d]}=side`), `${c.name}: dust points at its barrel`); } }
// Dust climbs, so two crafters' dust must not touch diagonally either.
for (const [k, a] of mine) if (a === 'redstone_wire') { const [x, y, z] = k.split(',').map(Number);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) { const q = `${x + dx},${y + dy},${z + dz}`; if (mine.get(q) !== 'redstone_wire' || seen.get(q) === seen.get(k)) continue;
    const open = dy === 0 || (dy === 1 ? pass0(x, y + 1, z) : pass0(x + dx, y, z + dz)); check(!open, `dust of ${seen.get(k).name} at ${k} joins ${seen.get(q).name}'s at ${q}`); } }
// Room to walk: every lever and output barrel can be reached from the door or ladder.
for (const bd of BUILDINGS.slice(1)) {
  // You can walk over dust and repeaters, step up one block, and drop down.
  const pass = (x, y, z) => /^(air|ladder|.*rail|redstone_wire|repeater|comparator|lever|.*torch)$/.test(id(at(x, y, z))), stand = (x, y, z) => pass(x, y, z) && pass(x, y + 1, z) && (!pass(x, y - 1, z) || id(at(x, y, z)) === 'ladder' || id(at(x, y - 1, z)) === 'ladder');
  const inside = ([x, y, z]) => x > bd.x0 && x < bd.x0 + bd.w - 1 && z > bd.z0 && z < bd.z0 + bd.d - 1 && y >= 0 && y < bd.floors * bd.fh;
  const lad = bd.stairs ? [bd.stairs[0] - 2, 1, bd.stairs[1]] : [bd.x0 + bd.w - 4, 1, bd.z0 + bd.d - 2], door = { sawmill: [0, 1, -55], redstone: [0, 1, 54], stonemason: [62, 1, 0], compaction: [-63, 1, 0] }[bd.key], q = [lad, door], got = new Set(q.map(String));
  while (q.length) { const [x, y, z] = q.pop(), next = []; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [0, 1, -1]) if (dy < 1 || pass(x, y + 2, z)) next.push([x + dx, y + dy, z + dz]); next.push([x, y + 1, z], [x, y - 1, z]);
    for (const c of next) if (!got.has(String(c)) && inside(c) && stand(...c)) { got.add(String(c)); q.push(c); } }
  for (const c of CRAFTERS.filter(c => c.shop === bd.key)) for (const [part, p] of [['lever', c.lever], ['lectern', c.lectern], ['crafter', c.at], ['output', c.out], ...c.inputs.map(i => [i.item, i.at])]) {
    let best = Infinity; for (const g of got) { const [x, y, z] = g.split(',').map(Number); if (Math.floor(y / bd.fh) !== c.floor) continue; best = Math.min(best, Math.hypot(Math.max(0, Math.abs(p[0] - x) - .5), p[1] < y + 1.6 ? Math.max(0, y + 1.6 - p[1] - 1) : p[1] - y - 1.6, Math.max(0, Math.abs(p[2] - z) - .5))); }
    check(best <= 4.5, `${bd.name}: ${c.name} ${part} is ${best.toFixed(1)} blocks from anywhere you can stand`);
  }
}
const by = (f) => BUILDINGS.slice(1).map(b => `${b.name} ${CRAFTERS.filter(c => c.shop === b.key && f(c)).length}`).join(', ');
console.log('Small:', by(c => c.small)); console.log('Lane: ', by(c => !c.small));
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
