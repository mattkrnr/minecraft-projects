// Party Island: the board for Minecraft Party Mini, sized for building by hand in survival.
// Rails and scenery only for now; the working roll machine is in party-mini.js.
//
// - It sits on the sea (or flat ground) instead of floating. The bottom layer goes on the water's surface.
// - Everything is a shell: one block of ground, plus the cliff faces you can see. The inside is empty, for the redstone.
// - The track is a big plus sign, four lanes wide. Each arm is an area with three spaces: on the way out, across the end and
//   on the way back. Every space is on a straight stretch, level across all four lanes, which the stops need.
import { Model } from '../model.js';

const A = 12, B = 32;                          // half width and length of an arm, to the middle of the track
export const LANES = [-6, -2, 2, 6], SPACES = 12;
const S = 99, H = 50, D = 118, CX = 49, CZ = 68, EDGE = 7;
const LEVEL = { beach: 3, candy: 7, volcano: 11, snow: 7 };
const RAINBOW = ['red', 'orange', 'yellow', 'lime', 'light_blue', 'purple', 'pink'];
// In travel order: up the beach's right side, round candy land, over the volcano, down through the snow, back to the start.
const KINDS = ['green', 'red', 'event', 'candy', 'green', 'event', 'black', 'red', 'event', 'yellow', 'event', 'start'];
const PAD = { green: 'lime_wool', red: 'red_wool', event: 'orange_wool', candy: 'light_blue_wool', black: 'black_wool', yellow: 'yellow_wool' };

const hash = (x, z, k = 0) => { let h = (x * 374761393 + z * 668265263 + k * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, z, s, k) => {
  x /= s; z /= s; const X = Math.floor(x), Z = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - X), v = f(z - Z);
  const a = hash(X, Z, k), b = hash(X + 1, Z, k), c = hash(X, Z + 1, k), d = hash(X + 1, Z + 1, k);
  return 2 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) - 1;
};
/** How far a cell is outside the middle of the track (negative = inside). Lane k is every cell where this is k. */
const offset = (x, z) => { const X = Math.abs(x), Z = Math.abs(z); return Math.min(Math.max(X - A, Z - B), Math.max(X - B, Z - A)); };
const armOf = (x, z) => (Math.abs(z) >= Math.abs(x) ? (z > 0 ? 'beach' : 'volcano') : x > 0 ? 'candy' : 'snow');
// Every stop is two powered rails in a row, going downhill. Off, they hold a cart; a pulse lets it roll away. It takes two
// because carts arrive at different speeds: an empty one stops on the first, one with a rider can need the second.
// Side stretches, in travel order. Each has 7 cells that are straight in every lane: a space, and a net 2 blocks up or down.
const W0 = A + 7, W1 = B - 7;                  // that window, measured from the center
const UP = ['stop', 'stop', 'low', 'climb', 'climb', 'climb', 'climb'], DOWN = ['flat', 'flat', 'stop', 'stop', 'low', 'kick', 'flat'];
/** Ground level and the kind of rail for a cell, and which space it belongs to. */
export function track(x, z) {
  const arm = armOf(x, z), long = arm === 'beach' || arm === 'volcano', m = long ? Math.abs(z) : Math.abs(x), side = long ? x : z, top = LEVEL[arm];
  const right = x > 0 || (x === 0 && z < 0), junction = (long ? z > 0 : z > 0) ? 5 : 9;
  // Travel is up the right half (climbing) and down the left half.
  const outward = arm === 'candy' ? z > 0 : arm === 'snow' ? z < 0 : arm === 'volcano' ? x > 0 : x < 0;
  if (m >= W0 && m <= W1) {
    const i = outward ? m - W0 : W1 - m, seq = (arm === 'beach' ? x > 0 : arm === 'candy' ? true : arm === 'volcano' ? x > 0 : false) ? UP : DOWN, from = outward ? junction : top;
    let h = from; for (let q = 0; q < i; q++) { if (seq[q] === 'climb') h++; if (seq[q] === 'stop') h--; }
    const k = seq[i]; if (k === 'stop') h--;
    const base = { beach: x > 0 ? 0 : 10, candy: z > 0 ? 1 : 3, volcano: x > 0 ? 4 : 6, snow: z < 0 ? 7 : 9 }[arm], at = seq.indexOf('stop');
    return { h, k, space: i >= at && i <= at + 2 ? base : -1 };
  }
  if (m < W0) return { h: junction, k: 'flat', space: -1 };
  const t = { beach: x, candy: -z, volcano: -x, snow: z }[arm], end = { beach: 11, candy: 2, volcano: 5, snow: 8 }[arm]; // along the far end
  if (Math.abs(t) <= 2 && Math.abs(offset(x, z)) <= EDGE + 5) return { h: top - (t === -2 || t === 2 ? 1 : 2), k: ['stop', 'stop', 'low', 'climb', 'climb'][t + 2], space: t < 1 ? end : -1 };
  return { h: top, k: 'flat', space: -1 };
}
const BOOST = 5;                               // a booster every few blocks: enough for empty carts
const VOLCANO = [0, -(B + 18)];

export function buildPartyIsland(M = Model) {
  const m = new M(S, H, D), top = new Int16Array(S * D), info = new Array(S * D);
  const set = (x, y, z, b) => { x = Math.round(x) + CX; y = Math.round(y); z = Math.round(z) + CZ; if (m.inBounds(x, y, z)) m.set(x, y, z, b); };
  const cell = (x, z) => info[(Math.round(z) + CZ) * S + Math.round(x) + CX], ground = (x, z) => top[(Math.round(z) + CZ) * S + Math.round(x) + CX];
  const shell = (x, y, z, r, b, sy = 1) => { for (let i = -r - 1; i <= r + 1; i++) for (let j = -r - 1; j <= r + 1; j++) for (let k = -r - 1; k <= r + 1; k++) { const d = Math.hypot(i, j / sy, k); if (d <= r + .3 && d > r - .85) set(x + i, y + j, z + k, typeof b === 'function' ? b(i, j, k) : b); } };
  const disc = (x, y, z, r, b, hole = -1) => { for (let i = -Math.ceil(r); i <= r + 1; i++) for (let k = -Math.ceil(r); k <= r + 1; k++) { const d = Math.hypot(i, k); if (d <= r + .3 && d > hole) set(x + i, y, z + k, typeof b === 'function' ? b(i, k) : b); } };

  // Heights first.
  for (let Z = 0; Z < D; Z++) for (let X = 0; X < S; X++) {
    const x = X - CX, z = Z - CZ, off = offset(x, z), arm = armOf(x, z), cone = Math.hypot(x - VOLCANO[0], z - VOLCANO[1]) + noise(x, z, 5, 8) * 1.3;
    const edge = off - EDGE - 6 - 1.6 * noise(x, z, 8, 1); let h = 0;
    if (off >= -EDGE && edge <= 0) h = track(x, z).h;
    if (off > EDGE && h) h = Math.max(2, Math.round(h + (arm === 'beach' ? -(off - EDGE) * .35 : noise(x, z, 6, 3) * 1.2)));
    if (off > EDGE && cone < 17) h = Math.max(h, Math.round(cone < 3 ? 29 : 32 - cone * 1.75));
    if (h <= 0) continue;
    top[Z * S + X] = h; info[Z * S + X] = { off, arm, road: Math.abs(off) <= EDGE, cone };
  }
  // Then one block of ground, and whatever cliff shows below it.
  for (let Z = 0; Z < D; Z++) for (let X = 0; X < S; X++) {
    const c = info[Z * S + X]; if (!c) continue; const x = X - CX, z = Z - CZ, y = top[Z * S + X], r = hash(x, z, 9), t = c.road ? track(x, z) : null;
    const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, k]) => (X + i < 0 || X + i >= S || Z + k < 0 || Z + k >= D ? 0 : top[(Z + k) * S + X + i])));
    let b;
    if (c.arm === 'beach') b = c.road ? (Math.abs(c.off) === EDGE ? 'spruce_planks' : 'cut_sandstone') : 'sandstone';
    if (c.arm === 'candy') b = c.road ? (Math.abs(c.off) === EDGE ? 'red_wool' : (Math.floor((x + z + 200) / 3) & 1 ? 'white_wool' : 'pink_wool')) : 'pink_wool';
    if (c.arm === 'volcano') b = c.road ? (Math.abs(c.off) === EDGE ? 'magma_block' : r < .3 ? 'deepslate_tiles' : 'polished_deepslate') : r < .1 ? 'magma_block' : r < .4 ? 'cobblestone' : 'cobbled_deepslate';
    if (c.arm === 'snow') b = c.road ? (Math.abs(c.off) === EDGE ? 'spruce_planks' : (Math.floor((x - z + 200) / 3) & 1 ? 'light_blue_wool' : 'white_wool')) : 'snow_block';
    if (t?.space >= 0 && Math.abs(c.off) < EDGE) b = KINDS[t.space] === 'start' ? ((x + z) & 1 ? 'white_wool' : 'yellow_wool') : PAD[KINDS[t.space]];
    if (c.arm === 'volcano' && c.cone < 17 && !c.road) { const a = Math.atan2(z - VOLCANO[1], x - VOLCANO[0]); if (c.cone < 3 || [1.57, .55, 2.6].some(f => Math.abs(a - f - .15 * Math.sin(c.cone * .8)) < 1.1 / Math.max(3, c.cone))) b = 'orange_concrete'; }
    for (let q = Math.max(1, low + 1); q < y; q++) set(x, q, z, c.arm === 'beach' ? 'sandstone' : c.arm === 'candy' ? (q & 2 ? 'pink_wool' : 'white_wool') : c.arm === 'snow' ? (q > y - 3 ? 'snow_block' : 'stone') : hash(x, q, z) < .3 ? 'cobblestone' : 'cobbled_deepslate');
    set(x, y, z, b);
  }

  // Rails: every lane follows the same steps.
  for (const lane of LANES) for (let x = -B - 7; x <= B + 7; x++) for (let z = -B - 7; z <= B + 7; z++) {
    if (offset(x, z) !== lane) continue;
    const on = (i, k) => offset(x + i, z + k) === lane, n = on(0, -1), s = on(0, 1), e = on(1, 0), w = on(-1, 0), t = track(x, z), y = ground(x, z) + 1;
    if ((n || s) && (e || w)) { set(x, y, z, `rail[shape=${n ? 'north' : 'south'}_${e ? 'east' : 'west'}]`); continue; }
    // Which way is ahead: counter-clockwise seen from above, starting to the right along the beach.
    const arm = armOf(x, z), m = arm === 'beach' || arm === 'volcano' ? Math.abs(z) : Math.abs(x); let ahead;
    if (m > W1 && (arm === 'beach' || arm === 'volcano' ? e || w : n || s)) ahead = { beach: 'east', candy: 'north', volcano: 'west', snow: 'south' }[arm];
    else ahead = n || s ? (x > 0 ? 'north' : 'south') : z > 0 ? 'east' : 'west';
    const back = { north: 'south', south: 'north', east: 'west', west: 'east' }[ahead], flat = n || s ? 'north_south' : 'east_west';
    if (t.k === 'low') set(x, y, z, `rail[shape=${flat}]`);
    else if (t.k === 'flat' || t.k === 'kick') { const p = t.k === 'kick' || (!(m >= W0 && m <= W1) && (n || s ? z : x) % BOOST === 0); // never beside a stop: powered rails pass power along
      set(x, y, z, p ? `powered_rail[powered=true,shape=${flat}]` : `rail[shape=${flat}]`); }
    else set(x, y, z, `powered_rail[powered=${t.k !== 'stop'},shape=ascending_${t.k === 'stop' ? back : ahead}]`);
  }

  // Something beside every space that shows what it does.
  const O = EDGE + 3, side = (W0 + W1) / 2 + 5;
  const spots = [[A + O, side], [side, A + O], [B + O, 0], [side, -A - O], [A + O, -side], [-A - 3, -B - O], [-A - O, -side], [-side, -A - O], [-B - O, 0], [-side, A + O], [-A - O, side], [A - 1, B + O]];
  spots.forEach(([x, z], n) => {
    const y = ground(x, z), k = KINDS[n]; if (!y) return;
    if (k === 'green') for (const [dx, dz, h] of [[0, 0, 4], [1, 1, 2], [-1, 1, 3], [1, -1, 1]]) for (let q = 1; q <= h; q++) set(x + dx, y + q, z + dz, q % 2 ? 'yellow_wool' : 'yellow_concrete');
    if (k === 'red') { disc(x, y, z, 1, 'orange_concrete'); for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) for (let q = 1; q <= 3; q++) set(x + dx, y + q, z + dz, q === 3 ? 'red_wool' : 'cobbled_deepslate'); }
    if (k === 'event') { for (let q = 1; q <= 3; q++) set(x, y + q, z, 'spruce_fence'); shell(x, y + 6, z, 2, (i, j) => (j & 1 ? 'orange_wool' : 'white_wool')); }
    if (k === 'candy') { for (const i of [-1, 1]) for (const j of [-1, 1]) for (let q = 1; q <= 3; q++) set(x + i, y + q, z + j, 'birch_fence'); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) set(x + i, y + 4, z + j, i ? 'light_blue_wool' : 'white_wool'); set(x, y + 1, z, 'light_blue_wool'); }
    if (k === 'yellow' || k === 'black') { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let h = 0; h < 3; h++) set(x + i, y + 2 + h, z + j, (h === 1 && Math.abs(i) + Math.abs(j) === 1) ? (k === 'yellow' ? 'white_wool' : 'red_wool') : `${k}_wool`); set(x, y + 1, z, 'spruce_fence'); }
  });

  // Rainbow arches where the areas meet, a gold one at the start, and a rock tunnel under the volcano.
  const hoop = (fx, fz, dx, dz, y, r, colors) => { const seen = new Set(); let c = 0; for (let a = 0; a <= 90; a++) { const f = a / 90 * Math.PI, u = Math.round(r * Math.cos(f)), v = Math.round(r * .95 * Math.sin(f)); if (seen.has(`${u},${v}`)) continue; seen.add(`${u},${v}`); const b = colors[Math.floor(c++ / 3) % colors.length]; for (const w of [0, 1]) set(fx + dx * u + dz * w, y + v, fz + dz * u + dx * w, b); } };
  const bows = RAINBOW.map(c => `${c}_wool`), J = A + 7;
  hoop(A, J, 1, 0, 6, 8, bows); hoop(A, -J - 1, 1, 0, 10, 8, bows); hoop(-A, -J - 1, 1, 0, 10, 8, bows); hoop(-A, J, 1, 0, 6, 8, bows);
  hoop(3, B, 0, 1, 4, 8, ['yellow_wool', 'yellow_wool', 'white_wool', 'white_wool']);
  for (let x = -7; x <= 7; x++) for (let a = 0; a <= 60; a++) { const f = a / 60 * Math.PI, r = 8 + (hash(x, a >> 3, 4) < .25 ? 1 : 0), z = -B + Math.round(r * Math.cos(f)), y = 11 + Math.round(8 * Math.sin(f)), c = (Math.round(z) + CZ) * S + x + CX; if (y > top[c] + (info[c]?.road ? 4 : 0)) set(x, y, z, hash(x, y, z) < .1 ? 'magma_block' : hash(x, y, z) < .4 ? 'cobblestone' : 'cobbled_deepslate'); }

  // Nothing may hang into the lanes: a rider needs three clear blocks above every rail.
  for (let x = -B - 7; x <= B + 7; x++) for (let z = -B - 7; z <= B + 7; z++) if (LANES.includes(offset(x, z))) for (let q = 2; q <= 4; q++) m.set(x + CX, ground(x, z) + q, z + CZ, 0);

  // Star tower: hollow, rainbow winding up, standing in the lagoon.
  disc(0, 1, 0, 5, 'grass_block'); disc(0, 1, 0, 4, 'white_wool');
  for (let y = 2; y <= 27; y++) { const r = 3.6 - y * .045; disc(0, y, 0, r, (i, k) => { const w = (Math.atan2(k, i) / Math.PI / 2 * 14 + y * .6 + 280) % 14; return w < 7 ? `${RAINBOW[Math.floor(w)]}_wool` : 'white_wool'; }, r - 1); }
  disc(0, 28, 0, 4, 'yellow_wool'); disc(0, 29, 0, 2, 'white_wool'); for (let y = 30; y <= 33; y++) set(0, y, 0, 'white_wool');
  { const R = 9, pt = Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R * .46 : R; return [r * Math.cos(a), r * Math.sin(a)]; });
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { let c = false; for (let a = 0, q = 9; a < 10; q = a++) if ((pt[a][1] > j) !== (pt[q][1] > j) && i < (pt[q][0] - pt[a][0]) * (j - pt[a][1]) / (pt[q][1] - pt[a][1]) + pt[a][0]) c = !c; if (c) for (const k of [0, 1]) set(i, 39 + j, k, Math.hypot(i, j) < 2.6 ? 'shroomlight' : 'yellow_wool'); } }

  // Scenery, kept off the track and away from the space markers.
  const taken = spots.map(([x, z]) => [x, z, 2.5]);
  const scatter = (arm, count, r, seed, fn) => { for (let i = 0, n = 0; i < 1500 && n < count; i++) { const x = Math.floor(hash(i, seed, 1) * S) - CX, z = Math.floor(hash(i, seed, 2) * D) - CZ; let ok = !taken.some(q => Math.hypot(q[0] - x, q[1] - z) < r + q[2] + 1); for (let a = -r; a <= r && ok; a++) for (let b = -r; b <= r && ok; b++) { const c = cell(x + a, z + b); ok = c && c.arm === arm && c.off > EDGE && (c.cone > 17 || arm !== 'volcano'); } if (!ok) continue; taken.push([x, z, r]); fn(x, ground(x, z), z, n); n++; } };
  scatter('beach', 1, 2, 11, (x, y, z) => { // sandcastle
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) { const e = Math.max(Math.abs(i), Math.abs(k)) === 2, c = Math.abs(i) === 2 && Math.abs(k) === 2; for (let q = 1; q <= (c ? 5 : e ? 2 : Math.abs(i) + Math.abs(k) < 1 ? 7 : 0); q++) set(x + i, y + q, z + k, c && q === 5 ? 'chiseled_sandstone' : 'cut_sandstone'); } set(x, y + 8, z, 'spruce_fence'); set(x, y + 9, z, 'red_wool'); });
  scatter('beach', 7, 1, 12, (x, y, z, s) => { const h = 6 + s % 3; for (let q = 1; q <= h; q++) set(x, y + q, z, 'jungle_log'); set(x, y + h + 1, z, 'jungle_leaves[persistent=true]'); for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { set(x + i, y + h + 1, z + k, 'jungle_leaves[persistent=true]'); set(x + i * 2, y + h + 1, z + k * 2, 'jungle_leaves[persistent=true]'); set(x + i * 3, y + h, z + k * 3, 'jungle_leaves[persistent=true]'); } });
  scatter('beach', 5, 1, 13, (x, y, z, s) => { for (let q = 1; q <= 3; q++) set(x, y + q, z, 'birch_fence'); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) set(x + i, y + 4, z + k, (i + k) & 1 ? 'white_wool' : `${RAINBOW[s]}_wool`); });
  scatter('candy', 1, 2, 24, (x, y, z) => { for (let q = 1; q <= 5; q++) disc(x, y + q, z, q * .5, 'brown_wool', q * .5 - 1); shell(x, y + 8, z, 3, 'pink_wool'); shell(x, y + 12, z, 2, 'white_wool'); set(x, y + 15, z, 'red_wool'); });
  scatter('candy', 6, 1, 21, (x, y, z, s) => { const h = 5 + s % 4, c = RAINBOW[s % 7]; for (let q = 1; q <= h; q++) set(x, y + q, z, 'birch_fence'); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const d = Math.hypot(i, j); if (d <= 2.4) set(x, y + h + 3 + j, z + i, ((d * 1.1 + Math.atan2(j, i) / Math.PI + 9) % 2) < 1 ? `${c}_wool` : 'white_wool'); } });
  scatter('candy', 5, 1, 22, (x, y, z, s) => { const h = 6 + s % 2, w = (q) => (q % 4 < 2 ? 'red_wool' : 'white_wool'); for (let q = 1; q <= h; q++) set(x, y + q, z, w(q)); set(x, y + h + 1, z + 1, w(h + 1)); set(x, y + h, z + 2, w(h + 2)); });
  scatter('snow', 1, 2, 31, (x, y, z) => { shell(x, y + 2, z, 2, 'snow_block'); shell(x, y + 6, z, 1, 'snow_block'); set(x, y + 6, z, 'snow_block'); disc(x, y + 8, z, 1, 'black_wool'); set(x, y + 9, z, 'black_wool'); set(x, y + 6, z + 2, 'orange_wool'); });
  scatter('snow', 8, 1, 33, (x, y, z, s) => { const h = 6 + s % 3; for (let q = 1; q <= h; q++) set(x, y + q, z, 'spruce_log'); for (const [q, r] of [[2, 2], [4, 1.5], [6, 1]]) disc(x, y + q, z, r, (i, k) => (i || k ? 'spruce_leaves[persistent=true]' : 'spruce_log')); set(x, y + h + 1, z, 'snow_block'); });
  scatter('snow', 5, 1, 34, (x, y, z, s) => { const h = 4 + s % 4; for (let q = 1; q <= h; q++) { set(x, y + q, z, 'packed_ice'); if (q < h / 2) { set(x + 1, y + q, z, 'packed_ice'); set(x, y + q, z + 1, 'packed_ice'); } } });
  return m;
}
export const places = () => {
  const spot = (name, lo, hi, text) => ({ name, kind: 'spot', lo: [lo[0] + CX, lo[1], lo[2] + CZ], hi: [hi[0] + CX, hi[1], hi[2] + CZ], text });
  return [
    spot('Start', [-10, 0, B - 9], [10, 14, B + 9], 'Everyone starts at the gold arch on the beach and heads right.'),
    spot('Star tower', [-10, 0, -6], [10, 49, 6], 'The star you’re racing to buy. Hollow, standing in the lagoon.'),
    spot('Volcano tunnel', [-10, 8, -B - 10], [10, 22, -B + 10], 'The track cuts under the foot of the volcano.'),
  ];
};
