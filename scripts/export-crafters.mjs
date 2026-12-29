// Writes every autocrafter as .litematic files: node scripts/export-crafters.mjs <folder>
// One file per recipe, one per shop, and the whole site. Locked slots and lectern books are stored in the files.
import fs from 'node:fs'; import path from 'node:path';
import { buildCraftorio, BUILDINGS, extras } from '../designs/craftorio.js';
import { CRAFTERS, smallCrafter, laneCrafter, inCrafter, crafterExtras } from '../designs/craftorio-crafters.js';
import { Model } from '../model.js';
import { writeLitematic } from '../litematic.js';
const out = process.argv[2]; if (!out) throw new Error('Give a folder');
const save = async (file, m, name, extras) => { fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); fs.writeFileSync(path.join(out, file), await writeLitematic(m, name, 'Matt', { extras })); };
for (const c of CRAFTERS) {
  const m = new Model(16, 8, 12), O = [2, 0, 3], set = (x, y, z, b) => m.set(x + O[0], y, z + O[2], b);
  // A floor to stand on, so the redstone has something under it.
  if (c.small) { for (let x = -1; x <= 2; x++) for (let z = -2; z <= 2; z++) set(x, 0, z, 'smooth_stone'); }
  else { for (let x = 0; x < c.inputs.length + 3; x++) for (let z = 0; z <= 6; z++) set(x, 0, z, 'smooth_stone'); }
  const place = (set) => c.small ? smallCrafter({ set }) : laneCrafter({ set }, c.inputs.length); place(set);
  await save(`Single crafters/${BUILDINGS.find(b => b.key === c.shop).name.replace('&', 'and')}/${c.name} crafter.litematic`, m, `${c.name} crafter`, crafterExtras(c, place).map(e => ({ ...e, x: e.x + O[0], z: e.z + O[2] })));
}
const site = buildCraftorio(), S = 79, stored = extras();
for (const b of BUILDINGS.slice(1)) {
  const m = new Model(site.sx, site.sy, site.sz);
  site.forEach((x, y, z, p) => { const X = x - S, Z = z - S; if (X >= b.x0 && X < b.x0 + b.w && Z >= b.z0 && Z < b.z0 + b.d && inCrafter(X, y, Z)) m.set(x, y, z, site.palette[p]); });
  await save(`Shop crafters/${b.name.replace('&', 'and')} crafters.litematic`, m, `${b.name} crafters`, stored);
}
{ // The Hub, the Sawmill and the bridge between them: everything that runs by itself so far.
  const m = new Model(site.sx, site.sy, site.sz); site.forEach((x, y, z, p) => { const X = x - S, Z = z - S; if (X >= -30 && X <= 29 && Z >= -60 && Z <= 19) m.set(x, y, z, site.palette[p]); });
  await save('Hub and Sawmill.litematic', m, 'Hub and Sawmill', stored);
}
{ // The same, with the Stonemason.
  const m = new Model(site.sx, site.sy, site.sz); site.forEach((x, y, z, p) => { const X = x - S, Z = z - S; if (X >= -30 && X <= 69 && Z >= -60 && Z <= 24) m.set(x, y, z, site.palette[p]); });
  await save('Hub, Sawmill and Stonemason.litematic', m, 'Hub, Sawmill and Stonemason', stored);
}
await save('Craftorio full site.litematic', site, 'Craftorio', stored);
