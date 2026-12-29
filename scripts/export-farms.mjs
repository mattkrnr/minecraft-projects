// Writes Craftorio with Farms as .litematic files: node scripts/export-farms.mjs <folder>
// The Overworld site in one file, each farm on its own, and the witch farm turned for a hut that runs east-west.
import fs from 'node:fs'; import path from 'node:path';
import { buildCraftorioFarms, FARMS, extras } from '../designs/craftorio-farms.js';
import { TaggedModel, extract } from '../pieces.js';
import { witchFarm } from '../designs/craftorio-farmworks.js';
import { placed } from '../designs/craftorio-machines.js';
import { Model } from '../model.js';
import { writeLitematic } from '../litematic.js';
const out = process.argv[2]; if (!out) throw new Error('Give a folder');
const O = 124, stored = extras();
const save = async (file, m, name, x = stored) => { fs.mkdirSync(path.dirname(path.join(out, file)), { recursive: true }); fs.writeFileSync(path.join(out, file), await writeLitematic(m, name, 'Matt', { extras: x })); console.log(file, m.blockCount()); };
const all = buildCraftorioFarms(TaggedModel), site = new Model(all.sx, all.sy, all.sz);
all.forEach((x, y, z, p) => { if (z - O < 121) site.set(x, y, z, all.palette[p]); });
await save('Craftorio with Farms - Overworld.litematic', site, 'Craftorio with Farms');
const nether = new Model(all.sx, all.sy, all.sz); all.forEach((x, y, z, p) => { if (z - O >= 131 && all.tags[all.owner[all.idx(x, y, z)]] !== 'markers') nether.set(x, y, z, all.palette[p]); });
await save('Nether farms together.litematic', nether, 'Nether farms');
for (const f of FARMS) await save(`Farms/${f.name.replace('/', 'and')}.litematic`, extract(all, null, [f.key]), f.name);
const w = new Model(19, 64, 19); witchFarm(placed({ set: (x, y, z, b) => w.set(x, y, z, b) }, [18, 0, 0], 1));
await save('Farms/Witch farm, turned for a hut that runs east-west.litematic', w, 'Witch farm, turned', []);
