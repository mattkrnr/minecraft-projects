// Checks the Party Island board: node scripts/check-party-island.mjs [file to write the .litematic to]
import { writeFileSync } from 'node:fs';
import { buildPartyIsland, track, places, LANES, SPACES } from '../designs/party-island.js';
import { readLitematic, writeLitematic } from '../litematic.js';
let bad = 0; const check = (ok, msg) => { if (!ok) { bad++; console.log('  FAIL', msg); } };
const m = buildPartyIsland(), rails = new Map(); let blocks = 0;
m.forEach((x, y, z, p) => { blocks++; if (/rail\[/.test(m.palette[p])) { check(!rails.has(`${x},${z}`), `two rails at ${x},${z}`); rails.set(`${x},${z}`, [x, y, z]); } });
for (const [x, y, z] of rails.values()) { check(m.get(x, y - 1, z), `no ground under the rail at ${x},${y},${z}`); check(!m.get(x, y + 1, z) && !m.get(x, y + 2, z), `something over the rail at ${x},${y},${z}`); }
// Every lane is one closed loop with two stop rails at every space.
const left = new Set(rails.keys()); let lanes = 0;
while (left.size) {
  const go = [[...left][0]], stops = {}; left.delete(go[0]); lanes++;
  while (go.length) {
    const [x, y, z] = rails.get(go.pop()), near = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, k]) => `${x + i},${z + k}`).filter(k => rails.has(k) && Math.abs(rails.get(k)[1] - y) < 2);
    check(near.length === 2, `rail at ${x},${y},${z} touches ${near.length} others`);
    if (/powered=false/.test(m.stateAt(x, y, z))) { const n = track(x - 49, z - 68).space; stops[n] = (stops[n] || 0) + 1; }
    for (const k of near) if (left.delete(k)) go.push(k);
  }
  check(Object.keys(stops).length === SPACES && Object.values(stops).every(n => n === 2), `lane ${lanes} stops: ${JSON.stringify(stops)}`);
}
check(lanes === LANES.length, `${lanes} lanes`);
for (const p of places()) check(p.lo.every(v => v >= 0) && p.hi.every((v, i) => v < [m.sx, m.sy, m.sz][i]), `place ${p.name}`);
const file = await writeLitematic(m, 'Party Island', 'Matt'), back = (await readLitematic(file.buffer)).model;
// The file leaves out the empty border, so compare from the first block in each direction.
const lo = [1e9, 1e9, 1e9]; m.forEach((x, y, z) => { [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v); }); });
let same = 0; back.forEach((x, y, z, p) => { if (m.stateAt(x + lo[0], y + lo[1], z + lo[2]) === back.palette[p]) same++; });
check(same === blocks, `${blocks - same} blocks don’t survive the file format`);
if (process.argv[2]) writeFileSync(process.argv[2], file);
console.log([back.sx, back.sy, back.sz].join(' × '), blocks, 'blocks'); console.log(m.materials().map(x => `${x.count} ${x.id}`).join(', '));
console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
