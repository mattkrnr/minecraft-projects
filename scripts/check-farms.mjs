// Checks the working farms in Craftorio with Farms against the game's block rules: node scripts/check-farms.mjs
// It can't replace a creative-world test, but it catches water, wiring, rail and hopper mistakes.
import { buildCraftorioFarms, FARMS, ROOM, AFK, REACH } from '../designs/craftorio-farms.js';
import { TOWER, ROW } from '../designs/craftorio-machines.js';
const O = 124, m = buildCraftorioFarms(); let bad = 0; const count = {};
const at = (x, y, z) => m.stateAt(x + O, y, z + O).replace('minecraft:', '');
const id = (s) => s.replace(/\[.*/, ''), prop = (s, k) => (s.match(new RegExp(`[\\[,]${k}=([^,\\]]+)`)) || [])[1];
const fail = (msg) => { if (bad++ < 25) console.log('  FAIL', msg); }, ok = (k) => { count[k] = (count[k] || 0) + 1; };
const D = { north: [0, 0, -1], south: [0, 0, 1], east: [1, 0, 0], west: [-1, 0, 0], up: [0, 1, 0], down: [0, -1, 0] }, H = ['north', 'south', 'east', 'west'], OPP = { north: 'south', south: 'north', east: 'west', west: 'east', up: 'down', down: 'up' };
const go = ([x, y, z], d, n = 1) => [x + D[d][0] * n, y + D[d][1] * n, z + D[d][2] * n];
const OPEN = /^(air|water|redstone_wire|rail|powered_rail|detector_rail|sugar_cane|bamboo|glass|tinted_glass|hopper|comparator|repeater|redstone_torch|.*_slab|.*_trapdoor|ladder|piston|observer|redstone_block|glowstone|.*lantern|.*_wall|.*_pane|chest|soul_campfire|.*_stairs|.*button)$/;
const solid = (p) => !OPEN.test(id(at(...p)));
const each = (f, fn) => { for (let y = 0; y <= f.h; y++) for (let z = f.z[0]; z <= f.z[1]; z++) for (let x = f.x[0]; x <= f.x[1]; x++) fn([x, y, z], at(x, y, z)); };

for (const f of FARMS.filter(f => f.works)) {
  console.log(f.name);
  each(f, (p, s) => {
    const b = id(s), n = `${b} at ${p}`;
    if (b === 'redstone_wire') solid(go(p, 'down')) ? ok('dust supported') : fail(`${n} has no solid block under it`);
    if (/rail$/.test(b)) {
      const under = id(at(...go(p, 'down'))); /air|water|glass/.test(under) ? fail(`${n} unsupported`) : ok('rail supported');
      // Every rail end must meet a rail that points back.
      const ends = prop(s, 'shape').split('_');
      for (const d of ends) { const q = at(...go(p, d)); if (/rail$/.test(id(q))) (prop(q, 'shape').split('_').includes(OPP[d])) ? ok('rail joins') : fail(`${n} doesn't join ${d}`); else if (f.key !== 'smelter') fail(`${n} runs out ${d}`); }
      if (b === 'powered_rail' && prop(s, 'powered') === 'true') Object.keys(D).some(d => id(at(...go(p, d))) === 'redstone_block') ? ok('booster powered') : fail(`${n} has no power`);
    }
    if (b === 'observer') { // sees the crop; its back feeds dust that powers the block behind the piston below
      const d = prop(s, 'facing'), crop = id(at(...go(go(p, d), 'down', 2))), back = go(p, OPP[d]), pist = go(p, 'down');
      /cane|bamboo/.test(crop) && id(at(...back)) === 'redstone_wire' && id(at(...pist)) === 'piston' && prop(at(...pist), 'facing') === d && solid(go(pist, OPP[d])) ? ok('observer → dust → piston') : fail(`${n} isn't wired`);
    }
    if (b === 'sugar_cane') H.some(d => id(at(...go(go(p, 'down'), d))) === 'water') ? ok('cane watered') : fail(`${n} is dry`);
    if (b === 'bamboo') { let best = 0; for (let a = -5; a <= 5; a++) for (let c = -3; c <= 0; c++) for (let e = -5; e <= 5; e++) if (id(at(p[0] + a, p[1] + 2 + c, p[2] + e)) === 'glowstone') best = Math.max(best, 15 - Math.abs(a) - Math.abs(c) - Math.abs(e)); best >= 9 ? ok('bamboo lit (9+)') : fail(`${n} light ${best}`); }
    if (b === 'water') [...H, 'down'].every(d => { const q = id(at(...go(p, d))); return q === 'water' || !/air|rail|redstone|cane|bamboo/.test(q); }) ? ok('water contained') : fail(`${n} leaks`);
    if (b === 'hopper') {
      if (Object.keys(D).some(d => /^(redstone_block|redstone_torch)$/.test(id(at(...go(p, d)))))) { if (p[1] === 1 && /flush/.test(f.key + 'flush') && H.some(d => id(at(...go(p, d))) === 'comparator')) ok('clock hopper'); else fail(`${n} is locked by redstone next to it`); }
      // Follow it to a container.
      let q = p, k = 0; while (id(at(...q)) === 'hopper' && k++ < 80) q = go(q, prop(at(...q), 'facing'));
      /barrel|chest|furnace/.test(id(at(...q))) ? ok('hopper reaches a container') : H.some(d => id(at(...go(p, d))) === 'comparator') || f.key === 'smelter' ? ok('clock / cart loader') : fail(`${n} ends at ${id(at(...q))}`);
    }
    if (b === 'dispenser') { const back = go(p, OPP[prop(s, 'facing')]); solid(back) && id(at(...go(back, 'up'))) === 'redstone_wire' ? ok('dispenser wired') : fail(`${n} not wired`); }
  });
}

// Water: spread from every dispenser with the game's rules (level drops by 1 a block, heads for a drop
// within 4 blocks) and make sure it covers the floor, never falls down the shaft, and always pushes inward.
for (const f of FARMS.filter(f => /creeper|mob/.test(f.key))) for (const F of TOWER.floors) {
  const y = F + 1, X = f.x[0], Z = f.z[0], lv = new Map(), key = (x, z) => `${x},${z}`; let q = [], spill = 0;
  const free = (x, yy, z) => /^(air|.*_trapdoor)$/.test(id(at(x, yy, z)));
  for (const z of TOWER.heads) for (const x of [2, 19]) { lv.set(key(X + x, Z + z), 0); q.push([X + x, Z + z]); }
  const dist = (x, z) => { const seen = new Set([key(x, z)]); let ring = [[x, z]]; for (let d = 0; d <= 4; d++) { for (const [a, b] of ring) if (d && free(a, y - 1, b)) return d; const nx = []; for (const [a, b] of ring) for (const h of H) { const c = a + D[h][0], e = b + D[h][2]; if (free(c, y, e) && !seen.has(key(c, e))) { seen.add(key(c, e)); nx.push([c, e]); } } ring = nx; } return 9; };
  while (q.length) {
    const [x, z] = q.shift(), l = lv.get(key(x, z)); if (free(x, y - 1, z)) { spill++; continue; } if (l >= 7) continue;
    let opts = H.map(h => [x + D[h][0], z + D[h][2]]).filter(([a, b]) => free(a, y, b)); const ds = opts.map(([a, b]) => free(a, y - 1, b) ? 0 : dist(a, b)), best = Math.min(...ds);
    opts.filter((_, i) => ds[i] === best || best >= 4).forEach(([a, b]) => { const k = key(a, b); if (!lv.has(k) || lv.get(k) > l + 1) { lv.set(k, l + 1); q.push([a, b]); } });
  }
  let floor = 0;
  for (let x = 2; x <= 19; x++) for (let z = 2; z <= 19; z++) {
    if (free(X + x, F, Z + z)) continue; floor++;
    const k = key(X + x, Z + z); if (!lv.has(k)) { fail(`${f.name} floor ${F}: dry at ${x},${z}`); continue; }
    const inward = x < 10 ? 1 : -1, here = lv.get(k), ahead = lv.get(key(X + x + inward, Z + z)), behind = lv.get(key(X + x - inward, Z + z));
    (ahead > here || behind < here) ? ok('floor cells flushed inward') : fail(`${f.name} floor ${F}: no push at ${x},${z}`);
  }
  if (spill) fail(`${f.name} floor ${F}: water pours down the shaft in ${spill} places`);
  if (F === TOWER.floors[0]) console.log(`${f.name}: ${floor} spawn blocks a floor, ${floor * TOWER.floors.length} in all`);
  for (let x = 10; x <= 11; x++) for (let z = 2; z <= 19; z++) for (let yy = 3; yy <= F; yy++) if (id(at(X + x, yy, Z + z)) !== 'air') fail(`${f.name}: shaft blocked at ${x},${yy},${z}`);
}
// Torch towers: walk up from the clock and make sure every ledge gets the clock's own signal, not its inverse.
for (const f of FARMS.filter(f => /creeper|mob/.test(f.key))) for (const x of [f.x[0], f.x[1]]) {
  const z = f.z[0] + TOWER.tz, on = new Map([[1, true]]); // clock on: the base block is powered
  for (let y = 2; y <= TOWER.floors.at(-1) + 2; y++) { const s = id(at(x, y, z)); on.set(y, s === 'redstone_torch' ? !on.get(y - 1) : on.get(y - 1)); if ((y % 2 === 0) !== (s === 'redstone_torch')) fail(`torch tower broken at ${x},${y}`); }
  for (const F of TOWER.floors) id(at(x, F + 2, z)) === 'polished_deepslate' && on.get(F + 2) && id(at(x, F + 2, z - 1)) === 'redstone_wire' ? ok('ledge in step with clock') : fail(`${f.name}: ledge at ${F + 2} doesn't follow the clock`);
}

// Space: nothing overlaps, mob floors are in range, reserved plots are empty.
const boxes = [...FARMS, ...ROOM];
boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => { if (a.x[0] <= b.x[1] && b.x[0] <= a.x[1] && a.z[0] <= b.z[1] && b.z[0] <= a.z[1]) fail(`${a.name} overlaps ${b.name}`); }));
for (const r of ROOM) {
  for (let x = r.x[0] + 1; x < r.x[1]; x++) for (let z = r.z[0] + 1; z < r.z[1]; z++) for (let y = 0; y < 60; y++) if (at(x, y, z) !== 'air' && id(at(x, y, z)) !== 'lime_concrete') { fail(`${r.name} has ${at(x, y, z)}`); y = z = x = 999; }
  const far = Math.hypot(Math.max(...r.x.map(Math.abs)), Math.max(...r.z.map(Math.abs)), AFK[1]); if (r.kind === 'farm' && far > REACH) fail(`${r.name} reaches ${far.toFixed(0)}`);
}
for (const f of FARMS.filter(f => f.spawn && f.zone === 'main')) { const far = Math.max(...f.spawn.map(y => Math.hypot(Math.max(...f.x.map(Math.abs)), Math.max(...f.z.map(Math.abs)), y - AFK[1]))); far <= REACH ? ok('mob floors in range') : fail(`${f.name} ${far}`); }
console.log(count); console.log(bad ? `${bad} problems` : 'All checks passed'); process.exit(bad ? 1 : 0);
