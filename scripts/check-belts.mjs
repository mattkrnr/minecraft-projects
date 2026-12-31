// Checks the farm belts of Craftorio with Farms: node scripts/check-belts.mjs
import { buildCraftorioFarms, FARMS } from '../designs/craftorio-farms.js';
import { BELTS, LOADERS, loaderBlocks, beltCells, beltStations } from '../designs/craftorio-belts.js';
const m = buildCraftorioFarms(), O = 124; let bad = 0; const fail = (s) => { bad++; if (bad < 40) console.log('  FAIL', s); };
const at = (x, y, z) => m.stateAt(x + O, y, z + O).replace('minecraft:', ''), id = (s) => s.replace(/\[.*/, '');
const D = { north: [0, 0, -1], south: [0, 0, 1], east: [1, 0, 0], west: [-1, 0, 0], down: [0, -1, 0] };
/** Follow a hopper to whatever it ends in. */
function follow(p) { let k = 0, q = p; while (id(at(...q)) === 'hopper' && k++ < 200) { const s = at(...q); if (/enabled=false/.test(s)) return ['locked', q]; const d = D[s.match(/facing=(\w+)/)[1]]; q = q.map((v, i) => v + d[i]); } return [id(at(...q)), q]; }
for (const b of BELTS) {
  const c = beltCells(b.path);
  c.forEach(([x, y, z], i) => {
    if (!/rail\[/.test(at(x, y, z))) return fail(`${b.name}: ${at(x, y, z) || 'nothing'} instead of a rail at ${x},${y},${z}`);
    const over = at(x, y + 1, z); if (!/^air|^hopper/.test(over)) fail(`${b.name}: ${over} over the rail at ${x},${y},${z}`);
    const under = at(x, y - 1, z); if (/^(air|water|glass_pane)/.test(under)) fail(`${b.name}: nothing under ${x},${y},${z}`);
    if (/powered=true/.test(at(x, y, z)) && under !== 'redstone_block') fail(`${b.name}: no power at ${x},${y},${z}`);
    if (i && i < c.length - 1) for (const d of ['east', 'west', 'south', 'north']) { const q = [x + D[d][0], y, z + D[d][2]]; if (/rail\[/.test(at(...q)) && !c.some(e => e.join() === q.join())) fail(`${b.name}: another track beside ${x},${y},${z}`); }
  });
  console.log(`${b.name}: ${c.length} rails`);
}
for (const l of LOADERS) { const [end, q] = follow(l.pipe[0]); if (end !== 'dropper') fail(`${l.farm}: its hoppers end at ${end} ${q}`); }
for (const s of beltStations()) { const [x, y, z] = s.stop; if (at(x, y, z) !== 'polished_deepslate') fail(`${s.belt}: no stop block at ${s.stop}`); }
// Unloading: under the last rail, through to the Hub.
for (const b of BELTS) { const [x, y, z] = b.path[b.path.length - 1]; if (!b.far) { const [end, q] = follow([x, y - 1, z]); if (!/barrel|copper_chest|powered_rail/.test(end)) fail(`${b.name} unloads into ${end} ${q}`); else console.log(`  ${b.name} → ${end} at ${q}`); } }
console.log('  Hub overflow →', ...follow([-22, 1, -6]), ' annex intake →', ...follow([-84, 13, 90]), ' gold →', ...follow([-13, 1, 135]), ' blaze →', ...follow([28, 1, 140]), ' barter →', ...follow([7, 1, 143]), ' ingots →', ...follow([-11, 7, 145]));
// Every loader whole, and each of its lower hoppers over a rail.
for (const l of LOADERS) { const last = new Map(loaderBlocks(l).map(([x, y, z, b]) => [`${x},${y},${z}`, id(b)]));
  for (const [k, b] of last) { const [x, y, z] = k.split(',').map(Number), now = id(at(x, y, z)); if (now !== b) fail(`${l.farm}: ${now} instead of the lift's ${b} at ${k}`); if (y === 9 && b === 'hopper' && !/rail/.test(at(x, 8, z))) fail(`${l.farm}: no rail under the hopper at ${k}`); } }
// The lifts rest with a lit torch, and a lit torch locks every hopper next to it. A farm's hoppers must stay clear of it, and so must the rest.
for (const p of [...LOADERS.map(l => l.pipe[0]), [-22, 1, -6], [-84, 13, 90], [-13, 1, 135], [28, 1, 140], [7, 1, 143], [-11, 7, 145], [22, 11, 12], [-23, 11, 12], [9, 11, -9], ...BELTS.map(b => { const [x, y, z] = b.path[b.path.length - 1]; return [x, y - 1, z]; })]) {
  for (let q = p, k = 0; id(at(...q)) === 'hopper' && k < 200; k++) { const d = D[at(...q).match(/facing=(\w+)/)[1]]; for (const v of Object.values(D)) { const t = q.map((n, i) => n + v[i]); if (/^redstone_(wall_)?torch\[.*lit=true/.test(at(...t))) fail(`hopper at ${q} is locked by the torch at ${t}`); } q = q.map((n, i) => n + d[i]); }
}
// A hopper also takes from any hopper right above it, so past their exits the shares must not run under another line.
for (const p of [[22, 11, 12], [-23, 11, 12], [9, 11, -9]]) for (let q = p, prev = null, k = 0; id(at(...q)) === 'hopper' && k < 200; k++) {
  const up = [q[0], q[1] + 1, q[2]]; if (prev && up.join() !== prev.join() && id(at(...up)) === 'hopper' && up.join() !== '8,12,-9' && q[1] !== 9) fail(`the share's hopper at ${q} empties the one above it`);
  const d = D[at(...q).match(/facing=(\w+)/)[1]]; prev = q; q = q.map((n, i) => n + d[i]);
}
for (const f of FARMS) if (!f.works && f.zone !== 'link') fail(`${f.name} isn't a real machine`);
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
