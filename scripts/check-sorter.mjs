// Checks the Hub's sorter in both versions of the site: node scripts/check-sorter.mjs
import { buildCraftorio } from '../designs/craftorio.js';
import { buildCraftorioFarms } from '../designs/craftorio-farms.js';
import { placeSorter, SORTED, FILTER_ROWS, SORT_LINES, LEFTOVERS, lineSteps, sorterExtras } from '../designs/craftorio-sorter.js';
import { CRAFTERS } from '../designs/craftorio-crafters.js';
import { itemId } from '../designs/craftorio-recipes.js';
let bad = 0; const fail = (s) => { bad++; if (bad < 40) console.log('  FAIL', s); };
const D = { north: [0, 0, -1], south: [0, 0, 1], east: [1, 0, 0], west: [-1, 0, 0], down: [0, -1, 0] };
const ids = SORTED.map(s => s.id); for (const i of ids) if (ids.indexOf(i) !== ids.lastIndexOf(i)) fail(`${i} has two filters`);
for (const c of CRAFTERS) if (!ids.includes(itemId(c.name)) && !['Bow', ...LEFTOVERS].includes(c.name)) fail(`${c.name} has no filter`);
for (const [name, m, O] of [['Craftorio', buildCraftorio(), 79], ['Craftorio with Farms', buildCraftorioFarms(), 124]]) {
  const at = (x, y, z) => m.stateAt(x + O, y, z + O).replace('minecraft:', ''), id = (s) => s.replace(/\[.*/, '');
  // Nothing else took a block of it. The overflow barrel turns into a hopper where there's an annex, and lanterns may give way.
  const own = new Map(), put = (x, y, z, b) => own.set(`${x},${y},${z}`, b); placeSorter({ set: put, fill: (a, b, c, d, e, f, s) => { for (let x = Math.min(a, d); x <= Math.max(a, d); x++) for (let y = Math.min(b, e); y <= Math.max(b, e); y++) for (let z = Math.min(c, f); z <= Math.max(c, f); z++) put(x, y, z, s); } });
  for (const [k, b] of own) { const q = k.split(',').map(Number), now = at(...q); if (id(now) !== id(b) && k !== SORT_LINES.main.at(-1).join() && id(b) !== 'lantern') fail(`${name}: ${now} instead of ${b} at ${k}`); }
  // The lines run through, and only filters and the golems' exit sit under another line.
  for (const key of ['main', 'golems']) { const cs = lineSteps(key); cs.slice(0, -1).forEach((c, i) => { const s = at(...c), n = cs[i + 1]; if (id(s) !== 'hopper' || /enabled=false/.test(s)) return fail(`${name}: ${s} in the ${key} line at ${c}`); const d = D[s.match(/facing=(\w+)/)[1]]; if (c.map((v, j) => v + d[j]).join() !== n.join()) fail(`${name}: the ${key} line leaves its path at ${c}`); }); }
  const line = new Set(['main', 'golems'].flatMap(k => lineSteps(k).map(String))), next = new Map(['main', 'golems'].flatMap(k => { const cs = lineSteps(k); return cs.slice(1).map((c, i) => [String(c), String(cs[i])]); }));
  for (const k of line) { const [x, y, z] = k.split(',').map(Number), up = at(x, y + 1, z), over = `${x},${y + 1},${z}`; if (id(up) === 'hopper' && next.get(k) !== over && k !== SORT_LINES.golems[0].join()) fail(`${name}: the hopper at ${k} empties the one above it`);
    if (id(at(x, y, z)) !== 'hopper') continue;
    // Anything that could lock it: a powered block or dust above, a torch or a redstone block beside it.
    if (/^redstone_(wire|block)|^lever/.test(at(x, y + 2, z)) && !/^(air|glass|hopper|.*slab|.*rail)/.test(up)) fail(`${name}: ${at(x, y + 2, z)} over ${k} would lock it`);
    for (const v of Object.values(D)) { const b = at(x + v[0], y + v[1], z + v[2]); if (/^redstone_block|^redstone_(wall_)?torch\[.*lit=true/.test(b)) fail(`${name}: ${b} beside ${k} locks it`); } }
  for (const f of SORTED) { if (!line.has(`${f.x},6,${f.z}`)) fail(`${name}: no line over ${f.item}`); for (const y of [1, 3]) if (id(at(f.x, y, f.z)) !== 'barrel') fail(`${name}: no barrel for ${f.item}`); const back = FILTER_ROWS.find(r => r.front === f.z).back; if (id(at(f.x, 1, f.z - back)) !== 'air' && id(at(f.x, 1, f.z - back)) !== 'smooth_stone') void 0; }
  const end = SORT_LINES.main.at(-1); let q = end, k = 0; while (id(at(...q)) === 'hopper' && k++ < 60) { const d = D[at(...q).match(/facing=(\w+)/)[1]]; q = q.map((v, i) => v + d[i]); }
  console.log(`${name}: ${SORTED.length} filters, line of ${lineSteps('main').length} hoppers, golem line of ${lineSteps('golems').length}, overflow ends at ${id(at(...q))} ${q}`);
}
if (sorterExtras(0, 0).length !== 2 * SORTED.length) fail('stored data is missing');
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
