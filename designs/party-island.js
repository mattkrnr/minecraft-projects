// Party Island: the look and track shape for Minecraft Party Mini. A concept: the rails and scenery are real blocks, but
// there's no redstone in it yet. The working machine is in party-mini.js.
//
// One loop, four lanes wide, winds around a floating island through four areas: beach, candy land, volcano and snow.
import { Model } from '../model.js';

const S = 132, H = 96, CX = 66, CZ = 70, TAU = Math.PI * 2, N = 1440;
export const LANES = [-6, -2, 2, 6], SPACES = 16;
// Two spaces per area are plain, one is special and one is an event.
const KINDS = ['start', 'green', 'red', 'event', 'green', 'candy', 'red', 'event', 'green', 'black', 'red', 'event', 'green', 'yellow', 'red', 'event'];
const PAD = { start: 'white_concrete', green: 'lime_concrete', red: 'red_concrete', event: 'orange_concrete', candy: 'light_blue_concrete', black: 'black_concrete', yellow: 'yellow_concrete' };
const RAINBOW = ['red', 'orange', 'yellow', 'lime', 'light_blue', 'purple', 'pink'];

const hash = (x, z, k = 0) => { let h = (x * 374761393 + z * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s, k) => { // smooth value noise, -1 to 1
  x /= s; z /= s; const X = Math.floor(x), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(z - Z);
  const a = hash(X, Z, k), b = hash(X + 1, Z, k), c = hash(X, Z + 1, k), d = hash(X + 1, Z + 1, k);
  return 2 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) - 1;
};
// The middle of the track. +z is the front (beach), +x candy, -z volcano, -x snow.
const mid = (t) => { const r = 29 + 4.5 * Math.cos(3 * t + .5); return [CX + r * Math.cos(t) * 1.12, CZ + r * Math.sin(t)]; };
const level = (t) => 41 - 6 * Math.sin(t);
const curve = (() => {
  const pts = []; let len = 0;
  for (let i = 0; i < N; i++) {
    const t = i / N * TAU, [x, z] = mid(t), [x2, z2] = mid(t + .001), dx = x2 - x, dz = z2 - z, l = Math.hypot(dx, dz);
    pts.push({ t, x, z, tx: dx / l, tz: dz / l, nx: dz / l, nz: -dx / l, s: len }); len += l / .001 * TAU / N;
  }
  pts.len = len; return pts;
})();
const atLength = (s) => { s = ((s % curve.len) + curve.len) % curve.len; return curve.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a)); };
const START = curve[Math.round(N * .25)].s; // front middle
const spots = Array.from({ length: SPACES }, (_, i) => atLength(START + i * curve.len / SPACES));

export function buildPartyIsland(M = Model) {
  const m = new M(S, H, S), top = new Int16Array(S * S), info = new Array(S * S);
  const set = (x, y, z, b) => { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (m.inBounds(x, y, z)) m.set(x, y, z, b); };
  const air = (x, y, z, b) => { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (m.inBounds(x, y, z) && !m.get(x, y, z)) m.set(x, y, z, b); };
  const ground = (x, z) => top[Math.round(z) * S + Math.round(x)] || 0;
  const ball = (x, y, z, r, b, sy = 1) => { for (let i = -r - 1; i <= r + 1; i++) for (let j = -r - 1; j <= r + 1; j++) for (let k = -r - 1; k <= r + 1; k++) if (Math.hypot(i, j / sy, k) <= r + .3) set(x + i, y + j, z + k, typeof b === 'function' ? b(i, j, k) : b); };
  const disc = (x, y, z, r, b) => { for (let i = -Math.ceil(r); i <= r; i++) for (let k = -Math.ceil(r); k <= r; k++) if (Math.hypot(i, k) <= r + .3) set(x + i, y, z + k, typeof b === 'function' ? b(i, k) : b); };
  const zone = (t) => ['candy', 'beach', 'snow', 'volcano'][Math.floor((((t + Math.PI / 4) % TAU) + TAU) % TAU / (Math.PI / 2))];

  // Land.
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    let best = null, bd = 1e9; for (let i = 0; i < N; i += 3) { const p = curve[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = p; } }
    const side = (x - best.x) * best.nx + (z - best.z) * best.nz, off = Math.sign(side) * Math.sqrt(bd), a = Math.atan2(z - CZ, x - CX);
    const biome = zone(a + noise(x, z, 9, 5) * .12), edge = 21 + 3 * noise(x, z, 14, 1) + 2 * noise(x, z, 5, 2) - off;
    if (edge < 0) continue;
    const road = Math.abs(off) <= 8.6; let y = level(best.t), block, under = 'stone', pool = false;
    if (off < -8.6) { // the bowl in the middle
      const f = Math.min(1, (-off - 8.6) / 5); y = y * (1 - f) + 33 * f; pool = y < 35;
    } else if (!road) y += (off - 8.6) * (biome === 'volcano' ? .35 : biome === 'snow' ? .22 : biome === 'beach' ? -.28 : .05) + noise(x, z, 7, 3) * Math.min(1.6, (off - 8.6) / 3);
    y = Math.round(y);
    const r = hash(x, z, 9);
    if (biome === 'beach') { block = road ? (r < .5 ? 'smooth_sandstone' : 'cut_sandstone') : 'sand'; under = 'sandstone'; }
    if (biome === 'candy') { block = road ? ((Math.floor(best.s / 3) & 1) ? 'white_concrete' : 'pink_concrete') : r < .8 ? 'pink_wool' : 'magenta_wool'; under = 'pink_terracotta'; }
    if (biome === 'volcano') { block = road ? (r < .3 ? 'polished_blackstone' : 'polished_blackstone_bricks') : r < .14 ? 'magma_block' : r < .5 ? 'basalt' : 'blackstone'; under = 'blackstone'; }
    if (biome === 'snow') { block = road ? (r < .5 ? 'packed_ice' : 'light_blue_concrete') : 'snow_block'; under = 'stone'; }
    if (road && Math.abs(off) > 7.7) block = { beach: 'spruce_planks', candy: 'red_concrete', volcano: 'gilded_blackstone', snow: 'blue_ice' }[biome];
    const deep = Math.round(3 + 38 * (1 - Math.exp(-edge / 26)) + 4 * noise(x, z, 6, 4) + (hash(x, z, 6) < .04 ? 4 : 0));
    for (let d = 1; d <= deep + y - 34; d++) set(x, y - d, z, d < 4 ? under : hash(x, d, z) < .12 ? 'andesite' : hash(x, d, z + 7) < .1 ? 'cobblestone' : 'stone');
    set(x, y, z, pool ? 'prismarine' : block); if (pool) for (let w = y + 1; w <= 35; w++) set(x, w, z, 'water');
    top[z * S + x] = pool ? 35 : y; info[z * S + x] = { off, biome, t: best.t, s: best.s, edge, road, pool };
  }
  const place = (t, off) => { const p = curve[((Math.round(t / TAU * N) % N) + N) % N]; return [Math.round(p.x + p.nx * off), Math.round(p.z + p.nz * off)]; };

  // Space pads, across all four lanes.
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const i = info[z * S + x]; if (!i?.road || Math.abs(i.off) > 7.7) continue;
    spots.forEach((p, n) => { const d = Math.abs(i.s - p.s), g = Math.min(d, curve.len - d); if (g <= 2.2) set(x, top[z * S + x], z, KINDS[n] === 'start' ? ((x + z) & 1 ? 'white_concrete' : 'gold_block') : PAD[KINDS[n]]); });
  }

  // Rails: walk each lane cell by cell, and climb only on straight pieces, as Minecraft needs.
  // Bends sit on a 2-block grid, so there's always a straight piece between two of them for a booster.
  for (const o of LANES) {
    const path = [], step = (x, z, t) => path.push({ x, z, t });
    const push = (x, z, t) => { const l = path.at(-1); if (!l) return step(x, z, t); while (path.at(-1).z !== z) step(path.at(-1).x, path.at(-1).z + Math.sign(z - path.at(-1).z), t); while (path.at(-1).x !== x) step(path.at(-1).x + Math.sign(x - path.at(-1).x), path.at(-1).z, t); };
    for (const p of [...curve, curve[0]]) push(Math.round((p.x + p.nx * o) / 2) * 2, Math.round((p.z + p.nz * o) / 2) * 2, p.t);
    while (path.length > 1 && path[0].x === path.at(-1).x && path[0].z === path.at(-1).z) path.pop();
    if (path[0].x !== path.at(-1).x && path[0].z !== path.at(-1).z) path.push({ x: path[0].x, z: path.at(-1).z, t: path.at(-1).t });
    for (let i = path.length - 1; i >= 0; i--) { const a = path[(i + path.length - 1) % path.length], b = path[(i + 1) % path.length]; if (a.x === b.x && a.z === b.z) path.splice(i, 1); }
    const L = path.length, dir = (a, b) => (b.x > a.x ? 'east' : b.x < a.x ? 'west' : b.z > a.z ? 'south' : 'north');
    const straight = (i) => { const a = path[(i + L - 1) % L], b = path[(i + 1) % L]; return a.x === b.x || a.z === b.z; };
    let y = Math.round(level(path[0].t)), since = 9; const y0 = y;
    path.forEach((c, i) => {
      const a = path[(i + L - 1) % L], b = path[(i + 1) % L], want = i > L - 12 ? y0 : Math.round(level(c.t)); let shape, ry = y;
      if (straight(i)) {
        const d = dir(a, b); shape = a.x === b.x ? 'north_south' : 'east_west';
        if (want > y) { shape = `ascending_${d}`; y++; } else if (want < y) { shape = `ascending_${dir(b, a)}`; y--; ry = y; }
      } else { const s = [dir(c, a), dir(c, b)]; shape = `${s.find(q => q === 'north' || q === 'south')}_${s.find(q => q === 'east' || q === 'west')}`; }
      const g = top[c.z * S + c.x], keep = m.stateAt(c.x, g, c.z);
      for (let q = Math.min(g, ry); q <= ry; q++) set(c.x, q, c.z, keep); for (let q = ry + 1; q <= g; q++) m.set(c.x, q, c.z, 0);
      const boost = /ascending/.test(shape) || straight(i) && since > 3; since = boost ? 0 : since + 1;
      top[c.z * S + c.x] = ry; set(c.x, ry + 1, c.z, `${boost ? 'powered_rail' : 'rail'}[shape=${shape}${boost ? ',powered=true' : ''}]`);
    });
  }

  // Something built beside every space, so you know what it does without reading a sign.
  spots.forEach((p, n) => {
    const [x, z] = [Math.round(p.x + p.nx * 12), Math.round(p.z + p.nz * 12)], y = ground(x, z), k = KINDS[n];
    if (k === 'green') { for (const [dx, dz, h] of [[0, 0, 5], [2, 1, 3], [-2, 1, 4], [1, -2, 2], [-1, -2, 1]]) for (let q = 1; q <= h; q++) { set(x + dx, y + q, z + dz, q % 2 ? 'gold_block' : 'yellow_concrete'); set(x + dx + 1, y + q, z + dz, q % 2 ? 'gold_block' : 'yellow_concrete'); } }
    if (k === 'red') { disc(x, y, z, 3, 'polished_blackstone'); disc(x, y, z, 2, 'lava'); for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) for (let q = 1; q <= 4; q++) set(x + dx, y + q, z + dz, q === 4 ? 'red_concrete' : 'nether_bricks'); }
    if (k === 'event') { for (let q = 1; q <= 4; q++) set(x, y + q, z, 'orange_concrete'); ball(x, y + 8, z, 3, (i, j) => (Math.abs(i) + Math.abs(j) < 2 ? 'glowstone' : j & 1 ? 'orange_wool' : 'white_wool')); }
    if (k === 'candy') { for (let q = 1; q <= 5; q++) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (q === 1 || q === 5 || (Math.abs(i) === 2 && Math.abs(j) === 2)) set(x + i, y + q, z + j, q === 1 ? 'light_blue_concrete' : q === 5 ? ((i + 8) % 2 ? 'light_blue_wool' : 'white_wool') : 'birch_planks'); for (let i = -1; i <= 1; i++) set(x + i, y + 2, z, ['magenta_concrete', 'lime_concrete', 'yellow_concrete'][i + 1]); }
    if (k === 'yellow' || k === 'black') { const c = k === 'yellow' ? 'yellow_concrete' : 'black_concrete', q = k === 'yellow' ? 'white_concrete' : 'red_concrete'; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let h = 0; h < 5; h++) set(x + i, y + 3 + h, z + j, c);
      const mark = ['.##.', '#..#', '..#.', '....', '..#.'], bad = ['#..#', '.##.', '.##.', '#..#', '....'];
      for (const f of [-1, 1]) (k === 'yellow' ? mark : bad).forEach((row, r) => [...row].forEach((ch, c2) => { if (ch === '#') { set(x + c2 - 1.5 + .5, y + 7 - r, z + f * 2, q); set(x + f * 2, y + 7 - r, z + c2 - 1.5 + .5, q); } })); }
  });

  // Balloon arches: a gold one at the start, and one wherever the area changes.
  const arch = (p, colors, r = 11, fat = 1) => { const y = level(p.t); for (let a = 0; a <= 60; a++) { const f = a / 60 * Math.PI, c = Math.floor(a / 3); ball(p.x + p.nx * r * Math.cos(f), y + 1 + r * 1.05 * Math.sin(f), p.z + p.nz * r * Math.cos(f), fat, colors[c % colors.length]); } };
  for (const q of [0, 1, 2, 3]) arch(curve[Math.round(N * (q / 4 + 1 / 8))], RAINBOW.map(c => `${c}_wool`));
  arch(spots[0], ['gold_block', 'gold_block', 'white_wool', 'white_wool'], 12, 1);

  // Star tower: a white lighthouse with a rainbow winding up it, rising out of the pool.
  const starAt = (cx, cy, cz, R, thick, b) => {
    const pt = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .45 : R; return [r * Math.cos(a), r * Math.sin(a)]; });
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { let c = false; for (let a = 0, q = 9; a < 10; q = a++) if ((pt[a][1] > j) !== (pt[q][1] > j) && i < (pt[q][0] - pt[a][0]) * (j - pt[a][1]) / (pt[q][1] - pt[a][1]) + pt[a][0]) c = !c;
      if (c) for (let k = 0; k < thick; k++) set(cx + i, cy + j, cz + k, Math.hypot(i, j) < R * .28 ? 'yellow_concrete' : b); }
  };
  disc(CX, 34, CZ, 8, 'smooth_quartz'); disc(CX, 35, CZ, 8, 'smooth_quartz'); disc(CX, 36, CZ, 7, 'grass_block'); disc(CX, 36, CZ, 6, 'smooth_quartz');
  for (let y = 36; y <= 66; y++) { const r = 5.2 - (y - 36) * .07; disc(CX, y, CZ, r, (i, k) => { const w = (Math.atan2(k, i) / TAU * 14 + y * .55 + 280) % 14; return w < 7 && Math.hypot(i, k) > r - 1.2 ? `${RAINBOW[Math.floor(w)]}_concrete` : 'smooth_quartz'; }); }
  disc(CX, 67, CZ, 6, 'gold_block'); disc(CX, 68, CZ, 4, 'smooth_quartz'); for (let y = 69; y <= 78; y++) disc(CX, y, CZ, 1, 'smooth_quartz'); starAt(CX, 80, CZ - 1, 12, 3, 'gold_block');

  // Props, each kept off the track and the pool.
  const free = (x, z, r) => { for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) { const c = info[Math.round(z + k) * S + Math.round(x + i)]; if (!c || c.road || c.pool) return false; } return !spots.some(p => Math.hypot(p.x + p.nx * 12 - x, p.z + p.nz * 12 - z) < r + 5); };
  const taken = []; const scatter = (biome, count, r, gap, seed, fn) => { for (let i = 0, n = 0; i < 900 && n < count; i++) { const x = 3 + Math.floor(hash(i, seed, 1) * (S - 6)), z = 3 + Math.floor(hash(i, seed, 2) * (S - 6)); if (info[z * S + x]?.biome !== biome || info[z * S + x].off < 0 || !free(x, z, r) || taken.some(q => Math.hypot(q[0] - x, q[1] - z) < gap + q[2])) continue; taken.push([x, z, r]); fn(x, ground(x, z), z, i); n++; } };
  // Beach.
  scatter('beach', 1, 4, 5, 11, (x, y, z) => { // sandcastle
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) for (let q = 1; q <= 4; q++) if (Math.max(Math.abs(i), Math.abs(k)) === 4 && (q < 4 || (i + k) & 1)) set(x + i, y + q, z + k, 'smooth_sandstone');
    for (const i of [-4, 4]) for (const k of [-4, 4]) { for (let q = 1; q <= 7; q++) disc(x + i, y + q, z + k, 1, 'cut_sandstone'); set(x + i, y + 8, z + k, 'chiseled_sandstone'); set(x + i, y + 9, z + k, 'red_wool'); }
    for (let q = 1; q <= 10; q++) disc(x, y + q, z, 2, 'sandstone'); set(x, y + 11, z, 'spruce_fence'); set(x, y + 12, z, 'spruce_fence'); set(x + 1, y + 12, z, 'blue_wool'); });
  scatter('beach', 12, 1, 4, 12, (x, y, z, s) => { const h = 7 + s % 4, lx = s % 3 - 1; let px = x; for (let q = 1; q <= h; q++) { px = x + Math.round(lx * (q / h) ** 2 * 2); set(px, y + q, z, 'jungle_log'); }
    for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) for (let q = 1; q <= (i && k ? 3 : 4); q++) air(px + i * q, y + h + 1 - (q > 2 ? q - 2 : 0), z + k * q, 'jungle_leaves[persistent=true]'); set(px, y + h + 1, z, 'jungle_leaves[persistent=true]'); set(px + 1, y + h, z, 'brown_wool'); });
  scatter('beach', 8, 2, 2, 13, (x, y, z, s) => { const c = RAINBOW[s % 7]; for (let q = 1; q <= 4; q++) set(x, y + q, z, 'birch_fence'); disc(x, y + 5, z, 2, (i, k) => ((Math.atan2(k, i) + 7) / .785 & 1 ? `${c}_wool` : 'white_wool')); set(x, y + 6, z, `${c}_wool`); });
  // Candy land.
  scatter('candy', 1, 4, 4, 24, (x, y, z) => { for (let q = 1; q <= 9; q++) disc(x, y + q, z, .5 + q * .42, (i, k) => ((i + k + q + 20) % 3 ? 'smooth_sandstone' : 'brown_concrete')); ball(x, y + 13, z, 5, 'pink_wool'); ball(x, y + 19, z, 4, 'white_wool'); ball(x, y + 24, z, 2, 'red_concrete'); });
  scatter('candy', 9, 2, 4, 21, (x, y, z, s) => { const h = 7 + s % 6, c = RAINBOW[s % 7]; for (let q = 1; q <= h; q++) set(x, y + q, z, 'white_concrete'); const R = 3 + s % 2; for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { const d = Math.hypot(i, j); if (d <= R + .3) for (const k of [0, 1]) set(x + i, y + h + R + j, z + k, ((d * 1.1 + Math.atan2(j, i) / TAU * 2 + 9) % 2) < 1 ? `${c}_concrete` : 'white_concrete'); } });
  scatter('candy', 7, 2, 3, 22, (x, y, z, s) => { const h = 8 + s % 3, w = (q) => (q % 4 < 2 ? 'red_concrete' : 'white_concrete'); for (let q = 1; q <= h; q++) set(x, y + q, z, w(q)); set(x + 1, y + h + 1, z, w(h + 1)); set(x + 2, y + h + 1, z, w(h + 2)); set(x + 3, y + h, z, w(h + 3)); set(x + 3, y + h - 1, z, w(h + 4)); });
  scatter('candy', 10, 2, 2, 23, (x, y, z, s) => { for (let q = 0; q < 3; q++) disc(x, y + q + 1, z, 2 - q * .8, `${RAINBOW[s % 7]}_concrete`); });
  // Volcano: one big cone behind the track, with lava running down it.
  { const vx = CX, vz = 17; for (let i = -23; i <= 23; i++) for (let k = -23; k <= 23; k++) { const X = vx + i, Z = vz + k; if (X < 0 || Z < 0 || X >= S || Z >= S) continue; const c = info[Z * S + X]; if (c && c.off < 10.5) continue;
      const d = Math.hypot(i, k) + noise(X, Z, 5, 8) * 1.6, h = d < 5 ? 78 : 78 - (d - 5) ** .93 * 2.6; if (h < 40) continue; const base = c ? ground(X, Z) : Math.round(40 - (23 - d) * .9), a = Math.atan2(k, i);
      const flow = [1.57, .7, 2.5].some(f => Math.abs(a - f - .12 * Math.sin(d * .7)) < 1.3 / Math.max(4, d)); const y1 = Math.round(d < 4 ? 73 : h);
      for (let y = base; y <= y1; y++) set(X, y, Z, y === y1 && (d < 4 || flow) ? 'lava' : y > y1 - 2 && hash(X, y, Z) < .1 ? 'magma_block' : hash(X, y, Z) < .35 ? 'basalt' : 'blackstone'); top[Z * S + X] = y1; if (c) c.road = c.road; } 
    for (const [dx, y, r] of [[0, 83, 3], [3, 88, 4], [-2, 91, 3]]) ball(vx + dx, y, vz, r, 'gray_wool', .7); }
  // The track runs through the foot of the volcano: a rock arch over all four lanes.
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) { const c = info[z * S + x]; if (!c || Math.abs(c.off) > 12.5) continue; const along = Math.abs(c.t - Math.PI * 1.5) * 30; if (along > 9 + noise(x, z, 4, 7) * 2) continue;
    const inner = Math.abs(c.off) < 10 ? 9 * Math.sqrt(1 - (c.off / 10) ** 2) : 0, y0 = Math.round(level(c.t)), outer = 12.5 * Math.sqrt(Math.max(0, 1 - (c.off / 12.6) ** 2)) + noise(x, z, 4, 6);
    for (let y = y0 + 1; y <= y0 + outer; y++) if (y > y0 + inner) air(x, y, z, hash(x, y, z) < .12 ? 'magma_block' : hash(x, y, z) < .45 ? 'basalt' : 'blackstone'); }
  // Snow.
  scatter('snow', 1, 4, 4, 32, (x, y, z) => { for (let i = -4; i <= 4; i++) for (let j = 0; j <= 4; j++) for (let k = -4; k <= 4; k++) { const d = Math.hypot(i, j, k); if (d <= 4.4 && d > 3.3) set(x + i, y + 1 + j, z + k, (i + j * 2 + k + 20) % 4 ? 'snow_block' : 'packed_ice'); } for (let q = 1; q <= 2; q++) for (const i of [3, 4, 5]) m.set(x + i, y + q, z, 0); });
  scatter('snow', 1, 4, 5, 31, (x, y, z) => { ball(x, y + 4, z, 4, 'snow_block'); ball(x, y + 10, z, 3, 'snow_block'); ball(x, y + 15, z, 2, 'snow_block'); disc(x, y + 18, z, 3, 'black_concrete'); for (let q = 19; q < 22; q++) disc(x, y + q, z, 1.6, q === 19 ? 'red_wool' : 'black_concrete');
    for (const k of [-1, 1]) set(x + 2, y + 16, z + k, 'black_concrete'); set(x + 3, y + 15, z, 'orange_concrete'); set(x + 4, y + 15, z, 'orange_concrete'); disc(x, y + 13, z, 2.4, 'red_wool'); for (const q of [9, 11]) set(x + 3, y + q, z, 'black_concrete'); });
  scatter('snow', 15, 2, 2, 33, (x, y, z, s) => { const h = 8 + s % 5; for (let q = 1; q <= h; q++) set(x, y + q, z, 'spruce_log'); for (let q = 3; q <= h + 1; q++) { const r = q > h ? .4 : (h - q) % 3 * .8 + (h - q) * .2 + .6; disc(x, y + q, z, Math.min(3, r), (i, k) => (!i && !k && q <= h ? 'spruce_log' : (h - q) % 3 === 0 ? 'snow_block' : 'spruce_leaves[persistent=true]')); } });
  scatter('snow', 7, 1, 2, 34, (x, y, z, s) => { const h = 6 + s % 7; for (let q = 1; q <= h; q++) disc(x, y + q, z, 1.8 * (1 - q / h), q & 1 ? 'packed_ice' : 'blue_ice'); });

  // Hot air balloons, and water falling off the edge of the beach.
  for (const [x, y, z, a, b] of [[8, 78, 112, 'red', 'white'], [116, 76, 100, 'purple', 'yellow'], [116, 82, 34, 'light_blue', 'pink']]) {
    ball(x, y, z, 5, (i, j, k) => ((Math.atan2(k, i) + Math.PI) / TAU * 10 & 1 ? `${a}_wool` : `${b}_wool`), 1.2); for (const i of [-1, 1]) for (const k of [-1, 1]) for (let q = 7; q < 10; q++) set(x + i, y - q, z + k, 'spruce_fence'); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (const q of [10, 11]) if (q === 11 || i || k) set(x + i, y - q, z + k, 'spruce_planks'); }
  for (const t of [1.15, 2.05]) for (let o = 9; o < 30; o += .5) for (let w = -2; w <= 2; w++) { const p = curve[Math.round(t / TAU * N) + w * 3], x = Math.round(p.x + p.nx * o), z = Math.round(p.z + p.nz * o), c = info[z * S + x]; if (c && !c.road && o > 13) { const y = ground(x, z); if (/sand|water/.test(m.stateAt(x, y, z)) && !m.get(x, y + 1, z)) set(x, y, z, 'water'); if (c.edge < 1.2) for (let q = 1; q < 24; q++) { const [ex, ez] = [Math.round(x + p.nx), Math.round(z + p.nz)]; if (!info[ez * S + ex]) air(ex, y - q + 1, ez, 'water'); } } }
  return m;
}

export const places = () => [
  { name: 'Start', kind: 'spot', lo: [CX - 14, 30, CZ + 20], hi: [CX + 14, 50, CZ + 46], text: 'Everyone starts at the gold arch on the beach. All four lanes follow the same path.' },
  { name: 'Star tower', kind: 'spot', lo: [CX - 13, 33, CZ - 9], hi: [CX + 13, 92, CZ + 9], text: 'The star you’re racing to buy, visible from the whole track.' },
  { name: 'Volcano tunnel', kind: 'spot', lo: [CX - 24, 40, 10], hi: [CX + 24, 80, CZ - 14], text: 'The track cuts through the foot of the volcano.' },
];
