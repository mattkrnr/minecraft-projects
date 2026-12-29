// Checks the downloadable pieces of both Craftorio projects: node scripts/check-pieces.mjs
import { buildCraftorio, pieces as shopPieces, BUILDINGS } from '../designs/craftorio.js';
import { buildCraftorioFarms, pieces as farmPieces, FARMS } from '../designs/craftorio-farms.js';
import { TaggedModel, extract, pieceTags } from '../pieces.js';
import { readLitematic, writeLitematic } from '../litematic.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const states = (m) => { const t = m.clone(); t.trim(); return t; };
const same = (a, b) => a.sx === b.sx && a.sy === b.sy && a.sz === b.sz && a.cells.every((p, i) => a.palette[p] === b.palette[b.cells[i]]);
const diff = (a, b) => { let n = 0; a.cells.forEach((p, i) => { if (a.palette[p] !== b.palette[b.cells[i]]) n++; }); return n; };

const plainA = buildCraftorio(), A = buildCraftorio(TaggedModel), plainB = buildCraftorioFarms(), B = buildCraftorioFarms(TaggedModel);
check(same(plainA, A), 'tagging changes Craftorio'); check(same(plainB, B), 'tagging changes Craftorio with Farms');
for (const [m, n] of [[A, 'Craftorio'], [B, 'with Farms']]) { let u = 0; m.cells.forEach((p, i) => { if (p && !m.owner[i]) u++; }); check(!u, `${n}: ${u} blocks with no owner`); }
for (const x of farmPieces()) for (const bus of x.bus ? [false, true] : [false]) {
  const part = extract(B, plainB, pieceTags(x, bus)), t = states(part), name = x.name + (bus ? ' + bus' : '');
  check(t.blockCount() > 50, `${name} is empty`);
  const back = (await readLitematic(await writeLitematic(part, name))).model; check(same(t, back), `${name} doesn't survive the file format`);
  // The Hub with Farms has the belts' hoppers through its walls and its last Misc barrel drained, nothing more.
  if (x.bus) { const a = extract(A, plainA, pieceTags(x, bus)), b = extract(B, plainB, pieceTags(x, bus)), n = (m) => m.blockCount(); if (x.key === 'hub') check(Math.abs(n(a) - n(b)) < 40, `${name}: ${n(a) - n(b)} blocks differ`); else check(same(t, states(a)), `${name} differs between the two projects`); }
  let rails = 0; t.forEach((a, y, z, p) => { if (/rail\[/.test(t.palette[p])) rails++; });
  if (x.bus && x.key !== 'hub') check(bus ? rails > 0 : rails === 0 || x.with?.some(t => B.tags.includes(t) && t.startsWith('rails:')), `${name} has ${rails} rails`);
  console.log(`${name.padEnd(34)} ${[t.sx, t.sy, t.sz].join(' × ').padEnd(16)} ${t.blockCount()} blocks${x.shape ? '  (shape only)' : ''}`);
}
// A farm is everything in its box: compare with a plain crop.
for (const f of FARMS) {
  const part = extract(B, null, [f.key]); let miss = {}, n = 0, outside = 0;
  for (let y = 0; y < B.sy; y++) for (let z = 0; z < B.sz; z++) for (let x = 0; x < B.sx; x++) {
    const i = B.idx(x, y, z), X = x - 124, Z = z - 124, inn = X >= f.x[0] && X <= f.x[1] && Z >= f.z[0] && Z <= f.z[1];
    if (inn && y <= f.h && B.cells[i] && !part.cells[i]) { const o = B.tags[B.owner[i]]; miss[o] = (miss[o] || 0) + 1; }
    if (!inn && part.cells[i]) outside++;
  }
  if (Object.keys(miss).length || outside) console.log(`  ${f.name}: left out`, miss, `outside its box: ${outside}`);
}
// All shops and buses together, plus the grounds, are the whole site again.
check(diff(extract(A, plainA, A.tags), plainA) === 0, 'all pieces together are not the whole site');
// Edits in the 3D view come along.
const edit = plainA.clone(), h = BUILDINGS.find(b => b.key === 'sawmill'); edit.set(h.x0 + 79 + 10, 3, h.z0 + 79 + 10, 'gold_block');
check(extract(A, edit, ['sawmill']).palette.some((s, i) => s === 'minecraft:gold_block' && extract(A, edit, ['sawmill']).cells.includes(i)), 'an added block is lost');
check(!extract(A, edit, ['hub']).cells.includes(extract(A, edit, ['hub']).palette.indexOf('minecraft:gold_block')), 'an added block lands in the wrong piece');
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
