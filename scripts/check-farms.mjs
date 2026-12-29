// Checks the working farms in Craftorio with Farms against the game's block rules: node scripts/check-farms.mjs
// It can't replace a creative-world test, but it catches water, wiring, rail and hopper mistakes.
import { buildCraftorioFarms, FARMS, ROOM, AFK, REACH } from '../designs/craftorio-farms.js';
import { TOWER, IRON, WHEAT, ANNEX } from '../designs/craftorio-machines.js';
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
    if (b === 'redstone_wire') solid(go(p, 'down')) || id(at(...go(p, 'down'))) === 'glass' ? ok('dust supported') : fail(`${n} has no solid block under it`);
    if (/rail$/.test(b)) {
      const under = id(at(...go(p, 'down'))); /air|water|glass/.test(under) ? fail(`${n} unsupported`) : ok('rail supported');
      // Every rail end must meet a rail that points back.
      const ends = prop(s, 'shape').split('_');
      for (const d of ends) { const q = at(...go(p, d)); if (/rail$/.test(id(q))) (prop(q, 'shape').split('_').includes(OPP[d])) ? ok('rail joins') : fail(`${n} doesn't join ${d}`); else if (f.key !== 'smelter' && !solid(go(p, d))) fail(`${n} runs out ${d}`); }
      if (b === 'powered_rail' && prop(s, 'powered') === 'true') Object.keys(D).some(d => id(at(...go(p, d))) === 'redstone_block') ? ok('booster powered') : fail(`${n} has no power`);
    }
    if (b === 'observer' && f.key !== 'kelp') { // sees the crop; its back feeds dust that powers the block behind the piston below
      const d = prop(s, 'facing'), crop = id(at(...go(go(p, d), 'down', 2))), back = go(p, OPP[d]), pist = go(p, 'down');
      /cane|bamboo/.test(crop) && id(at(...back)) === 'redstone_wire' && id(at(...pist)) === 'piston' && prop(at(...pist), 'facing') === d && solid(go(pist, OPP[d])) ? ok('observer → dust → piston') : fail(`${n} isn't wired`);
    }
    if (b === 'sugar_cane') H.some(d => id(at(...go(go(p, 'down'), d))) === 'water') ? ok('cane watered') : fail(`${n} is dry`);
    if (b === 'bamboo') { let best = 0; for (let a = -5; a <= 5; a++) for (let c = -3; c <= 0; c++) for (let e = -5; e <= 5; e++) if (id(at(p[0] + a, p[1] + 2 + c, p[2] + e)) === 'glowstone') best = Math.max(best, 15 - Math.abs(a) - Math.abs(c) - Math.abs(e)); best >= 9 ? ok('bamboo lit (9+)') : fail(`${n} light ${best}`); }
    if (b === 'water' && +prop(s, 'level') < 7) (id(at(...go(p, 'down'))) === 'water' ? [] : [...H, 'down']).every(d => { const q = id(at(...go(p, d))); return q === 'water' || !/air|rail|redstone|cane|bamboo/.test(q); }) ? ok('water contained') : fail(`${n} leaks`);
    if (b === 'hopper') {
      if (Object.keys(D).some(d => /^(redstone_block|redstone_torch)$/.test(id(at(...go(p, d)))))) { if (H.some(d => id(at(...go(p, d))) === 'comparator')) ok('clock hopper'); else fail(`${n} is locked by redstone next to it`); }
      // Follow it to a container.
      let q = p, k = 0; while (id(at(...q)) === 'hopper' && k++ < 120) q = go(q, prop(at(...q), 'facing'));
      /barrel|chest|furnace|dropper|smoker|crafter/.test(id(at(...q))) ? ok('hopper reaches a container') : H.some(d => id(at(...go(p, d))) === 'comparator') || f.key === 'smelter' ? ok('clock / cart loader') : fail(`${n} ends at ${id(at(...q))}`);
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

// ---------- iron ----------
{
  const f = FARMS.find(f => f.key === 'iron'), X = f.x[0] + 3, Z = f.z[0], L = (x, y, z) => at(X + x, y, Z + z), I = (x, y, z) => id(L(x, y, z));
  // Where could a golem land? Same search as the game: 8 blocks around each villager, 6 up to 6 down, first full
  // block with room above. Glass, tinted glass and bottom slabs don't count, and the floor needs air or water on it.
  const banned = /^(glass|tinted_glass|glowstone|sea_lantern|.*_slab|hopper|.*fence_gate|.*lantern|dirt_path)$/, clear = /^(air|water|redstone_torch|repeater|comparator|redstone_wire)$/;
  for (const P of IRON.cells) {
    const V = P + IRON.V, hits = {};
    for (const vx of [9, 10, 11]) for (const vz of [9, 10, 11]) for (let x = vx - 8; x <= vx + 8; x++) for (let z = vz - 8; z <= vz + 8; z++) for (let y = V + 6; y >= V - 6; y--) {
      const under = I(x, y - 1, z); if (!OPEN.test(under) && !banned.test(under) && !/_bed|air|water|lava/.test(under) && /^(air|water)$/.test(I(x, y, z)) && clear.test(I(x, y + 1, z)) && clear.test(I(x, y + 2, z))) { hits[y - 1] = (hits[y - 1] || 0) + 1; if (y - 1 !== P && y - 1 !== P - 1) fail(`golem could land on ${under} at ${x},${y - 1},${z}`); break; }
    }
    ok('golems only land on the platform'); console.log(`Iron cell at ${P}: golem floors`, hits);
    // Water carries every platform cell to the hole.
    for (let x = 1; x <= 20; x++) for (let z = 1; z <= 20; z++) {
      let c = [x, z], k = 0; const hole = ([a, b]) => a >= 9 && a <= 12 && b >= 9 && b <= 12;
      while (!hole(c) && k++ < 60) {
        const [a, b] = c, tr = a >= 9 && a <= 12, y = tr ? P : P + 1; if (I(a, y, b) !== 'water') { fail(`no water at ${a},${y},${b}`); break; }
        const lv = +prop(L(a, y, b), 'level'); c = tr ? [a, b + (b < 9 ? 1 : -1)] : [a + (a < 9 ? 1 : -1), b];
        const nx = I(c[0], tr ? P : (c[0] >= 9 && c[0] <= 12 ? P : P + 1), c[1]); if (!hole(c) && nx === 'water' && !(c[0] >= 9 && c[0] <= 12 && !tr) && +prop(L(c[0], y, c[1]), 'level') !== lv + 1) fail(`flow stalls at ${c}`);
      }
      hole(c) ? ok('golem reaches the hole') : fail(`stuck from ${x},${z}`);
    }
    const h = P - 5; for (let x = 9; x <= 12; x++) for (let z = 9; z <= 12; z++) I(x, h, z) === 'hopper' && I(x, h + 1, z) === 'air' && I(x, h + 2, z) === 'crimson_fence_gate' && I(x, h + 3, z) === 'lava' && I(x, h + 4, z) === 'air' ? ok('lava blade column') : fail(`kill chamber at ${x},${z}`);
    // Sight line from every villager position (standing, or on a bed) to the zombie's eyes, shutter open then closed.
    const see = (shut) => { let n = 0; for (const vx of [9.35, 10.5, 11.65]) for (const [vz, up] of [[11.5, 0], [11.35, 0], [10.5, .5625], [9.5, .5625]]) { const A = [vx, V + up + 1.62, vz], B = [10.5, V + 1.74, 13.5]; let free = true; for (let i = 1; i < 200; i++) { const q = A.map((v, k) => Math.floor(v + (B[k] - v) * i / 200)); if (shut && q[2] === 12 && q[1] === V + 1) free = false; if (!/^(air|.*_bed)$/.test(I(...q))) free = false; } n += free; } return n; };
    see(false) === 12 ? ok('zombie visible') : fail(`only ${see(false)} of 12 spots see the zombie`); see(true) === 0 ? ok('shutter hides zombie') : fail('shutter leaks');
  }
  // Run the shutter circuit for every sky signal and see when the pistons fire.
  const cells = []; for (let y = 12; y <= 46; y++) for (let x = -3; x <= 21; x++) for (let z = 0; z <= 21; z++) if (/redstone_wire|repeater|comparator|redstone_torch/.test(I(x, y, z))) cells.push([x, y, z]);
  const K = (p) => p.join(), closes = [];
  for (let S = 0; S <= 15; S++) {
    const w = new Map(); let on = new Map(), changed = true, n = 0;
    const strong = (p) => { const dn = go(p, 'down'); if (I(...dn) === 'redstone_torch' && on.get(K(dn))) return 15; for (const d of H) { const q = go(p, d); if (/repeater|comparator/.test(I(...q)) && prop(L(...q), 'facing') === d) return on.get(K(q)) || 0; } return 0; };
    const isBlock = (p) => !OPEN.test(I(...p)) && !/glass|daylight/.test(I(...p));
    const dustInto = (p) => { let v = w.get(K(go(p, 'up'))) || 0; for (const d of H) { const q = go(p, d); if (I(...q) === 'redstone_wire' && prop(L(...q), OPP[d]) === 'side') v = Math.max(v, w.get(K(q)) || 0); } return v; };
    const power = (p) => isBlock(p) ? Math.max(strong(p), dustInto(p)) : 0;
    const signal = (p, from) => { const b = I(...p); return b === 'redstone_wire' ? w.get(K(p)) || 0 : b === 'daylight_detector' ? S : /repeater|comparator/.test(b) ? (prop(L(...p), 'facing') === from ? on.get(K(p)) || 0 : 0) : isBlock(p) ? power(p) : 0; };
    while (changed && n++ < 300) {
      changed = false; const put = (m, k, v) => { if ((m.get(k) || 0) !== v) { m.set(k, v); changed = true; } };
      for (const p of cells) {
        const b = I(...p), k = K(p);
        if (b === 'redstone_wire') { let v = 0; for (const d of H) { const q = go(p, d), c = I(...q); if (c === 'redstone_wire') v = Math.max(v, (w.get(K(q)) || 0) - 1); else if (c === 'daylight_detector') v = Math.max(v, S); else if (/repeater|comparator/.test(c) && prop(L(...q), 'facing') === d) v = Math.max(v, on.get(K(q)) || 0); else if (isBlock(q)) v = Math.max(v, strong(q)); } put(w, k, v); }
        else if (b === 'repeater') { const d = prop(L(...p), 'facing'); put(on, k, signal(go(p, d), OPP[d] && d) ? 15 : 0); }
        else if (b === 'comparator') { const d = prop(L(...p), 'facing'), side = Math.max(...H.filter(e => e !== d && e !== OPP[d]).map(e => { const q = go(p, e); return I(...q) === 'redstone_wire' ? w.get(K(q)) || 0 : /repeater|comparator/.test(I(...q)) ? signal(q, e) : 0; })); put(on, k, Math.max(0, signal(go(p, d), d) - side)); }
        else put(on, k, power(go(p, 'down')) ? 0 : 15);
      }
    }
    closes.push(IRON.cells.map(P => [9, 10, 11].every(x => power([x, P + IRON.V + 3, 13]) > 0) ? 1 : [9, 10, 11].some(x => power([x, P + IRON.V + 3, 13]) > 0) ? '?' : 0).join(''));
  }
  const want = closes.map((_, S) => S >= 4 && S <= 8 ? '11' : '00'); closes.join() === want.join() ? ok('shutters close at sky signal 4 to 8 only') : fail(`shutter table ${closes.map((c, i) => i + ':' + c).join(' ')}`);
}
// ---------- wheat: light, water and one loop under every crop ----------
{
  const f = FARMS.find(f => f.key === 'wheat'); let crops = 0;
  each(f, (p, s) => {
    const b = id(s); if (b === 'farmland') { let wet = false; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) if (/waterlogged=true/.test(at(p[0] + a, p[1], p[2] + c))) wet = true; if (!wet) fail(`dry farmland at ${p}`); /rail/.test(id(at(...go(p, 'down')))) ? ok('cart under every crop') : fail(`no rail under ${p}`); }
    if (b === 'wheat') { crops++; let best = 0; for (let a = -6; a <= 6; a++) for (let c = -6; c <= 6; c++) for (let e = 0; e <= 2; e++) if (id(at(p[0] + a, p[1] + e, p[2] + c)) === 'lantern') best = Math.max(best, 15 - Math.abs(a) - Math.abs(c) - e); best >= 9 ? ok('wheat lit (9+)') : fail(`wheat light ${best} at ${p}`); }
  }); console.log('Wheat crops:', crops);
}
// ---------- annex: follow an unknown item from the belt to Misc ----------
{
  const f = FARMS.find(f => f.key === 'annex'); let p = [f.x[1] - 3, 12, f.z[0] + 5], bays = 0, chests = 0, k = 0;
  const pour = (q) => { while (id(at(...q)) === 'hopper' && k++ < 900) q = go(q, prop(at(...q), 'facing')); return q; };
  p = pour(p);
  while (id(at(...p)) === 'waxed_copper_chest' && bays < 99) {
    bays++; const d = prop(at(...p), 'facing'), y = p[1]; // the aisle runs the way the copper chest faces
    const side = H.filter(e => e !== d && e !== OPP[d]), lane = id(at(...go(p, side[0]))) === 'waxed_copper_chest' ? go(p, side[0]) : go(p, side[1]);
    for (const l of [p, lane]) for (let i = 1; i <= 4; i++) { if (id(at(...go(l, d, i))) !== 'air' || id(at(...go(go(l, d, i), 'up'))) !== 'air') fail(`aisle blocked at ${go(l, d, i)}`); for (const e of side) for (const up of [0, 1]) { const q = go(l, d, i); q[1] += up; if (id(at(...go(q, e))) === 'chest') chests += .5; } }
    const over = [p, lane].map(l => go(l, d, 5)).find(q => id(at(...q)) === 'hopper'); if (!over || id(at(...go(over, 'up'))) !== 'chest') { fail(`no overflow chest in bay ${bays}`); break; }
    p = pour(over);
  }
  id(at(...p)) === 'barrel' && bays === 27 && chests === 216 ? ok('annex chain reaches Misc') : fail(`annex ends at ${id(at(...p))} ${p} after ${bays} bays, ${chests} chests`);
  console.log(`Annex: ${bays} bays, ${chests} item chests`);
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
