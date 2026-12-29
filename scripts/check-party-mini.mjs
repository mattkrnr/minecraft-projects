// Checks the Minecraft Party Mini files: node scripts/check-party-mini.mjs [file to write the .litematic to]
import { writeFileSync } from 'node:fs';
import { buildPartyMini, extras, places, stopAt, LANES, COINS, BANK_X } from '../designs/party-mini.js';
import { SPACES } from '../designs/party-mini-track.js';
import { readLitematic, writeLitematic } from '../litematic.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const m = buildPartyMini(), ex = extras(), id = (x, y, z) => m.stateAt(x, y, z).replace(/^minecraft:|\[.*/g, '');
for (const e of ex) check(id(e.x, e.y, e.z) === e.block, `extra at ${e.x},${e.y},${e.z}: ${id(e.x, e.y, e.z)}`);
for (let k = 0; k < LANES; k++) for (let n = 0; n < SPACES; n++) { const [x, y, z] = stopAt(k, n); check(id(x, y, z) === 'powered_rail' && id(x, y + 1, z) === 'tripwire', `lane ${k} space ${n}`); }
COINS.forEach(([x, y, z], i) => check(id(x + BANK_X, y, z) === 'redstone_lamp', `lamp for ${i + 1} coins`));
for (const p of places()) check(p.hi.every((v, i) => v < [m.sx, m.sy, m.sz][i]) && p.lo.every(v => v >= 0), `place ${p.name}`);
m.forEach((x, y, z, p) => { if (/redstone_wire|repeater|comparator|rail/.test(m.palette[p])) check(m.get(x, y - 1, z), `nothing under ${m.palette[p]} at ${x},${y},${z}`); });
const file = await writeLitematic(m, 'Minecraft Party Mini', 'Matt', { extras: ex }), back = (await readLitematic(file.buffer)).model;
check(m.sx === back.sx && m.sy === back.sy && m.sz === back.sz && m.cells.every((c, i) => m.palette[c] === back.palette[back.cells[i]]), 'doesn’t survive the file format');
if (process.argv[2]) writeFileSync(process.argv[2], file);
console.log([m.sx, m.sy, m.sz].join(' × '), m.materials().slice(0, 30).map(x => `${x.count} ${x.id}`).join(', '));
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
