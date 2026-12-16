// Craftorio grounds: a round rail loop with a station at each shop door, paths, two garden plazas,
// two tank yards with smokestacks and pipes, lamps and greenery. Ground level is y=0 (replaces the
// grass layer). Nothing here overwrites a building or bridge: `put` only fills empty cells.

const C = -0.5;            // the site is centered between blocks
const TRACK = 75;          // loop radius
const POST = 'polished_deepslate_wall[east=none,north=none,south=none,up=true,waterlogged=false,west=none]';
const LANTERN = 'lantern[hanging=false,waterlogged=false]';
const HANGING = 'lantern[hanging=true,waterlogged=false]';
const LEAF = 'oak_leaves[distance=7,persistent=true,waterlogged=false]';
const FIRE = 'campfire[facing=north,lit=true,signal_fire=true,waterlogged=false]';
const BULB = 'waxed_copper_bulb[lit=true,powered=false]';
const st = (id, facing, top) => `${id}_stairs[facing=${facing},half=${top ? 'top' : 'bottom'},shape=straight,waterlogged=false]`;
const slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;
const dist = (x, z) => Math.hypot(x - C, z - C);

export function placeGrounds(buildings, { set, get }) {
  const put = (x, y, z, b) => { if (!get(x, y, z)) set(x, y, z, b); };
  const box = (x1, y1, z1, x2, y2, z2, b) => { for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) for (let y = y1; y <= y2; y++) for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) put(x, y, z, b); };
  const disc = (cx, cz, y, r, b, inner = -1) => { for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) { const d = Math.hypot(x - cx, z - cz); if (d <= r && d > inner) put(x, y, z, typeof b === 'function' ? b(x, z, d) : b); } };
  const clear = (x, z, r, h = 8) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let y = 0; y <= h; y++) if (get(x + a, y, z + b)) return false; return true; };
  const lamp = (x, z) => { if (get(x, 1, z)) return; box(x, 1, z, x, 3, z, POST); put(x, 4, z, LANTERN); };
  const tree = (x, z, h = 5, r = 2.9) => {
    for (let y = 1; y <= h; y++) put(x, y, z, 'oak_log[axis=y]');
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -2; c <= 3; c++) if (Math.hypot(a, b, c * 1.1) <= r) put(x + a, h + c, z + b, LEAF);
  };

  loop({ set, put });
  for (const s of [['x', -1, 'spruce_planks'], ['x', 1, 'red_concrete'], ['z', 1, 'bricks'], ['z', -1, 'yellow_concrete']]) station(s, { put, set });

  // Paths: door to station, a square around the Hub, the Hub doors, and links to the corner plazas.
  const path = (x1, z1, x2, z2) => box(Math.min(x1, x2) - 1, 0, Math.min(z1, z2) - 1, Math.max(x1, x2) + 1, 0, Math.max(z1, z2) + 1, 'polished_andesite');
  path(0, -58, 0, -71); path(0, 57, 0, 70); path(65, 0, 70, 0); path(-66, 0, -71, 0);
  const E = 31, W = -32, N = -25, S = 24;
  path(W, N, E, N); path(W, S, E, S); path(E, N, E, S); path(W, N, W, S); path(-12, -18, -12, N); path(12, -18, 12, N);
  path(E, N, E, N - 5); path(W, N, W, N - 5); path(E, S, E, S + 5); path(W, S, W, S + 5);
  disc(C, C, 0, 73.2, 'stone_bricks', 70.4); // promenade inside the loop
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 47; i <= 51; i++) for (let k = -1; k <= 1; k++) { const x = sx > 0 ? i + k : -1 - i - k, z = sz > 0 ? i - k : -1 - i + k; put(x, 0, z, 'polished_andesite'); put(x + 1, 0, z, 'polished_andesite'); }

  garden(39, -40, { put, set, disc, tree, lamp }, 'waxed_cut_copper');
  garden(-40, 39, { put, set, disc, tree, lamp }, 'waxed_cut_copper');
  yard(-40, -40, -1, -1, { put, set, get, disc, box, lamp }, 'yellow_concrete');
  yard(39, 39, 1, 1, { put, set, get, disc, box, lamp }, 'red_concrete');

  // Lamps along the paths and the promenade.
  for (const x of [-22, -6, 6, 22]) { lamp(x, N - 2); lamp(x, S + 2); }
  for (const z of [-16, 15]) { lamp(E + 2, z); lamp(W - 2, z); }
  for (const z of [-60, -68]) for (const x of [-3, 3]) lamp(x, z);
  for (const z of [59, 67]) for (const x of [-3, 3]) lamp(x, z);
  for (let d = 12; d < 360; d += 12) { if (d % 90 === 0) continue; const a = d * Math.PI / 180; lamp(Math.round(C + 69.4 * Math.cos(a)), Math.round(C + 69.4 * Math.sin(a))); }

  // Hedges between the buttress feet.
  for (const bd of buildings) {
    const x0 = bd.x0, x1 = bd.x0 + bd.w - 1, z0 = bd.z0, z1 = bd.z0 + bd.d - 1;
    const hedge = (x, z) => { if (!get(x, 0, z) && !get(x, 1, z) && !get(x, 2, z)) put(x, 1, z, LEAF); };
    for (let x = x0 + 1; x < x1; x++) if ((x - x0) % 8 > 1 && (x - x0) % 8 < 7) { hedge(x, z0 - 2); hedge(x, z1 + 2); }
    for (let z = z0 + 1; z < z1; z++) if ((z - z0) % 8 > 1 && (z - z0) % 8 < 7) { hedge(x0 - 2, z); hedge(x1 + 2, z); }
  }
  // Trees wherever there's open ground inside the loop, then a looser line outside it.
  for (let d = 4; d < 360; d += 8) { const a = d * Math.PI / 180, x = Math.round(C + 65 * Math.cos(a)), z = Math.round(C + 65 * Math.sin(a)); if (clear(x, z, 3)) tree(x, z, 5 + d % 3); }
  for (const [x, z] of [[27, -56], [-28, -57], [27, 55], [-28, 55], [60, -28], [-61, -28], [60, 27], [-61, 27]]) if (clear(x, z, 3)) tree(x, z, 6);
}

// The loop: a one-wide ring of rails. Diagonal stretches are made of curves, which can't be powered,
// so powered rails go on the straight cells.
function loop({ set, put }) {
  const inside = (x, z) => dist(x, z) <= TRACK;
  const on = (x, z) => inside(x, z) && [-1, 0, 1].some(a => [-1, 0, 1].some(b => !inside(x + a, z + b)));
  for (let x = -78; x <= 77; x++) for (let z = -78; z <= 77; z++) { const d = dist(x, z); if (d > 73.2 && d <= 76.8) put(x, 0, z, 'gravel'); }
  // Walk the ring in order so powered rails are evenly spaced.
  let x = Math.floor(C + TRACK), z = 0, px = x, pz = z - 1, since = 99; const x0 = x, z0 = z;
  do {
    const nb = [[0, -1, 'north'], [0, 1, 'south'], [1, 0, 'east'], [-1, 0, 'west']].filter(([a, b]) => on(x + a, z + b));
    const names = nb.map(n => n[2]), shape = names.join() === 'north,south' ? 'north_south' : names.join() === 'east,west' ? 'east_west' : names.join('_');
    const powered = since >= 12 && Math.min(Math.abs(x - C), Math.abs(z - C)) > 7 && (shape === 'north_south' || shape === 'east_west');
    set(x, 0, z, powered ? 'redstone_block' : 'polished_deepslate');
    set(x, 1, z, powered ? `powered_rail[powered=true,shape=${shape},waterlogged=false]` : `rail[shape=${shape},waterlogged=false]`);
    since = powered ? 0 : since + 1;
    const [a, b] = nb.find(([a, b]) => x + a !== px || z + b !== pz);
    px = x; pz = z; x += a; z += b;
  } while (x !== x0 || z !== z0);
}

// Open station over the loop: posts, a copper-edged roof with the shop's accent, benches, lanterns.
function station([axis, dir, accent], { put, set }) {
  // u runs along the track, v is the distance out from the middle of the site.
  const p = (u, y, v, b) => { const o = dir > 0 ? v - 1 : -v; axis === 'x' ? put(u, y, o, b) : put(o, y, u, b); };
  const out = axis === 'x' ? (dir > 0 ? 'south' : 'north') : (dir > 0 ? 'east' : 'west');
  const inn = { north: 'south', south: 'north', east: 'west', west: 'east' }[out];
  for (const u of [-8, -3, 2, 7]) for (const v of [71, 78]) { p(u, 0, v, 'stone_bricks'); for (let y = 1; y <= 4; y++) p(u, y, v, y === 3 ? accent : 'polished_deepslate'); }
  for (let u = -9; u <= 8; u++) {
    for (let v = 71; v <= 78; v++) p(u, 5, v, v === 71 || v === 78 || u === -9 || u === 8 ? 'waxed_cut_copper' : [-8, -3, 2, 7].includes(u) ? 'polished_deepslate' : slab('deepslate_tile', 'top'));
    p(u, 5, 70, slab('waxed_cut_copper', 'top')); p(u, 5, 79, slab('waxed_cut_copper', 'top'));
    p(u, 6, 72, st('deepslate_tile', out)); p(u, 6, 77, st('deepslate_tile', inn));
    for (const v of [73, 76]) p(u, 6, v, 'deepslate_tiles');
    for (const v of [74, 75]) p(u, 6, v, accent);
    for (const v of [73, 74, 75, 76]) p(u, 7, v, slab('deepslate_tile'));
  }
  for (const u of [-6, 5]) for (const v of [73, 77]) p(u, 4, v, 'polished_deepslate'), p(u, 3, v, HANGING);
  for (const u of [-7, -6, -5, 4, 5, 6]) p(u, 1, 72, st('spruce', inn));
  stop([axis, dir], { set });
}

// Working stop. Carts run clockwise (seen from above). The track climbs one block, then comes down
// a slope made of one unpowered powered rail, which brakes the cart and holds it. The button on the
// post beside it powers that rail, so the cart rolls off downhill, and a booster takes it from there.
// s counts blocks along the direction of travel; the cart waits at s = 0.
function stop([axis, dir], { set }) {
  const fwd = axis === 'x' ? (dir > 0 ? 'west' : 'east') : (dir > 0 ? 'south' : 'north');
  const back = { north: 'south', south: 'north', east: 'west', west: 'east' }[fwd];
  const sign = fwd === 'east' || fwd === 'south' ? 1 : -1;
  const p = (s, y, v, b) => { const o = dir > 0 ? v - 1 : -v, u = s * sign; axis === 'x' ? set(u, y, o, b) : set(o, y, u, b); };
  const flat = axis === 'x' ? 'east_west' : 'north_south', V = TRACK;
  const rail = (shape) => `rail[shape=${shape},waterlogged=false]`;
  const booster = (shape, on) => `powered_rail[powered=${on},shape=${shape},waterlogged=false]`;
  for (let s = -6; s <= 6; s++) { p(s, 0, V, 'polished_deepslate'); p(s, 1, V, rail(flat)); }
  p(-3, 0, V, 'redstone_block'); p(-3, 1, V, booster(`ascending_${fwd}`, true));  // up
  for (const s of [-2, -1]) { p(s, 1, V, 'polished_deepslate'); p(s, 2, V, rail(flat)); }
  p(0, 1, V, booster(`ascending_${back}`, false));                                // brake, facing downhill
  p(3, 0, V, 'redstone_block'); p(3, 1, V, booster(flat, true));                  // away
  p(0, 1, V - 1, 'polished_deepslate');
  p(0, 2, V - 1, `stone_button[face=floor,facing=${back},powered=false]`);
  p(2, 1, V - 1, 'barrel[facing=up,open=false]');                                 // spare carts
}

// Round plaza: fountain in the middle, four trees in planters, benches and lamps.
function garden(cx, cz, { put, set, disc, tree, lamp }, trim) {
  disc(cx, cz, 0, 13.3, (x, z, d) => d > 12.2 ? 'stone_bricks' : d > 7.6 && d <= 8.6 ? trim : Math.abs(x - cx) === Math.abs(z - cz) ? 'stone_bricks' : 'polished_andesite');
  disc(cx, cz, 1, 4.5, 'smooth_quartz', 3.5);
  disc(cx, cz, 1, 3.5, 'water[level=0]', 1.2);
  disc(cx, cz, 1, 1.2, 'smooth_quartz'); for (let y = 2; y <= 4; y++) put(cx, y, cz, 'quartz_pillar[axis=y]');
  disc(cx, cz, 5, 1.2, trim); put(cx, 6, cz, BULB); put(cx, 7, cz, slab(trim));
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = cx + a * 7, z = cz + b * 7;
    set(x, 0, z, 'grass_block'); tree(x, z, 5);
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (i || k) put(x + i, 1, z + k, i && k ? slab('stone_brick') : LEAF);
  }
  for (const [a, b, f] of [[0, -1, 'north'], [0, 1, 'south'], [1, 0, 'east'], [-1, 0, 'west']]) {
    for (const k of [-3, -2, 2, 3]) put(cx + a * 10 + (b ? k : 0), 1, cz + b * 10 + (a ? k : 0), st('spruce', f));
    for (const k of [-5, 5]) lamp(cx + a * 10 + (b ? k : 0), cz + b * 10 + (a ? k : 0));
  }
}

// Tank yard: two storage tanks, a smokestack, a horizontal tank, and pipes into both neighbor shops.
// (sx, sz) points away from the Hub.
function yard(cx, cz, sx, sz, { put, set, get, disc, box, lamp }, accent) {
  const X = (u) => cx + sx * u, Z = (v) => cz + sz * v;
  disc(cx, cz, 0, 13.3, (x, z, d) => d > 12.2 ? 'stone_bricks' : 'smooth_stone');
  // Pipes first, so tanks and walls close them off. Each ends against a shop wall.
  const wallX = sx < 0 ? -21 : 20, wallZ = sz < 0 ? -21 : 20;
  const PIPE = 'waxed_copper_block', FLANGE = 'polished_deepslate';
  const run = (alongX, from, to, fixed, y, block) => {
    const step = Math.sign(to - from);
    for (let t = from, i = 0; ; t += step, i++) {
      const end = t === to, b = end || i % 5 === 0 ? FLANGE : block, [x, z] = alongX ? [t, fixed] : [fixed, t];
      if (end) set(x, y, z, b); else put(x, y, z, b);
      if (i % 5 === 0 && i && !end && Math.abs(to - t) > 2) for (let k = 1; k < y; k++) put(x, k, z, POST);
      if (end) break;
    }
  };
  for (const [k, b, y] of [[-1, PIPE, 5], [1, accent, 5]]) {
    run(true, X(-6), wallX, Z(5 + k), y, b); run(false, Z(-6), wallZ, X(5 + k), y, b);
  }
  const tank = (u, v, r, h) => {
    const x = X(u), z = Z(v);
    disc(x, z, 1, r + .8, 'polished_deepslate');
    for (let y = 2; y <= h; y++) disc(x, z, y, r, y === h - 1 ? accent : y % 4 === 0 ? 'waxed_cut_copper' : 'smooth_quartz', r - 1.2);
    disc(x, z, h + 1, r + .5, 'deepslate_tiles'); disc(x, z, h + 2, r - 1, 'deepslate_tiles'); disc(x, z, h + 3, 1.2, 'waxed_cut_copper');
  };
  tank(-6, 5, 3.6, 10); tank(5, -6, 3.6, 13);
  // Smokestack, tapering as it rises.
  const x = X(6), z = Z(6);
  disc(x, z, 1, 4.3, 'stone_bricks'); disc(x, z, 2, 4.3, 'stone_bricks');
  for (let y = 3; y <= 27; y++) { const r = y < 10 ? 3.3 : y < 19 ? 2.9 : 2.3; disc(x, z, y, r, y === 9 || y === 18 ? 'stone_bricks' : y > 22 && y < 25 ? accent : 'bricks', r - 1.2); }
  disc(x, z, 28, 3.3, 'chiseled_stone_bricks', 1.1); disc(x, z, 28, 1.1, 'hay_block'); disc(x, z, 29, 1.1, FIRE); disc(x, z, 29, 2.3, slab('stone_brick'), 1.1);
  // Horizontal tank on cradles.
  for (let u = -9; u <= -2; u++) for (let a = -1; a <= 1; a++) for (let b = 0; b <= 2; b++) {
    if (Math.abs(a) === 1 && b !== 1 && (u === -9 || u === -2)) continue;
    put(X(u), 2 + b, Z(-5 + a), u === -9 || u === -2 ? 'waxed_cut_copper' : u === -6 || u === -5 ? accent : 'polished_andesite');
  }
  for (const u of [-8, -3]) for (const a of [-1, 0, 1]) put(X(u), 1, Z(-5 + a), 'polished_deepslate');
  lamp(X(0), Z(11)); lamp(X(11), Z(0)); lamp(X(0), Z(-1));
}
