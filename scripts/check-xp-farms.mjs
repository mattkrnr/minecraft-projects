// Checks the XP Farms files: node scripts/check-xp-farms.mjs [folder to write the .litematic files to]
import { writeFileSync } from 'node:fs';
import { buildXpFarms, pieces, extras } from '../designs/xp-farms.js';
import { guide } from '../guides/xp-farms.js';
import { splitPhases, upToPhase } from '../guide.js';
import { TaggedModel, extract } from '../pieces.js';
import { readLitematic, writeLitematic } from '../litematic.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const m = buildXpFarms(), site = buildXpFarms(TaggedModel), ex = extras();
check(guide.size.every((v, i) => v === [m.sx, m.sy, m.sz][i]), 'guide size');
for (const e of ex) check(m.stateAt(e.x, e.y, e.z).replace(/^minecraft:|\[.*/g, '') === e.block, `extra at ${e.x},${e.y},${e.z}`);
const split = splitPhases(guide, m); check(split.phase.every((p, i) => (p >= 0) === !!m.cells[i]), 'a block has no phase');
check(upToPhase(m, split, guide.phases.length - 1).blockCount() === m.blockCount(), 'phases miss blocks');
for (const p of pieces()) {
  const part = extract(site, m, [p.key, ...(p.bus || [])]), file = await writeLitematic(part, p.name, 'Matt', { extras: ex }), back = (await readLitematic(file.buffer)).model;
  const t = part.clone(); t.trim();
  check(t.sx === back.sx && t.sy === back.sy && t.sz === back.sz && t.cells.every((c, i) => t.palette[c] === back.palette[back.cells[i]]), `${p.name} doesn't survive the file format`);
  console.log(p.name, [t.sx, t.sy, t.sz].join(' × '), t.blockCount(), 'blocks', p.key === 'hybrid' || p.key === 'container' || p.key === 'counter' ? t.materials().map(x => `${x.count} ${x.id}`).join(', ') : '');
  if (process.argv[2]) writeFileSync(`${process.argv[2]}/${p.name.replace(/[()]/g, '')}.litematic`, file);
}
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
