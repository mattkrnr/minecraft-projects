// Craftorio exteriors (phase 1): wall depth, buttresses, portals, rooflines and one signature
// feature per building. Everything sits on or outside the shell, so rooms, doorways and rail
// openings stay as they were. Called by craftorio.js after the shells and rail decks are placed.

import { BRIDGES, OPEN_TOP, lanes } from './craftorio-bridges.js';

const IN = { south: 'north', north: 'south', east: 'west', west: 'east' }; // toward the building
const SIDES = ['north', 'south', 'east', 'west'];
const st = (id, facing, top) => `${id}_stairs[facing=${facing},half=${top ? 'top' : 'bottom'},shape=straight,waterlogged=false]`;
const slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;
const CABLE = 'iron_bars[east=false,north=false,south=false,waterlogged=false,west=false]';
const LAMP = 'redstone_lamp[lit=true]';
const BULB = 'waxed_copper_bulb[lit=true,powered=false]';
const HANGING = 'lantern[hanging=true,waterlogged=false]';
const FIRE = 'campfire[facing=north,lit=true,signal_fire=true,waterlogged=false]';
const ROD = 'lightning_rod[facing=up,powered=false,waterlogged=false]';

// trim: block and its stair/slab family. lintel: the accent line over ground-floor windows.
const LOOK = {
  hub: { pier: 'polished_deepslate', fam: 'waxed_cut_copper', trim: 'waxed_cut_copper', wallFam: 'deepslate_brick', base: 'polished_deepslate', lintel: slab('waxed_cut_copper', 'top'), inlay: 'waxed_chiseled_copper' },
  sawmill: { pier: 'stripped_spruce_log[axis=y]', fam: 'deepslate_brick', trim: 'deepslate_bricks', wallFam: 'spruce', base: 'stone_brick', lintel: slab('spruce', 'top'), upper: 'spruce_planks' },
  stonemason: { pier: 'stone_bricks', fam: 'stone_brick', trim: 'chiseled_stone_bricks', wallFam: 'stone_brick', base: 'polished_andesite', lintel: slab('brick', 'top'), inlay: 'bricks' },
  redstone: { pier: 'quartz_pillar[axis=y]', fam: 'smooth_quartz', trim: 'smooth_quartz', wallFam: 'polished_deepslate', base: 'deepslate_tile', lintel: slab('smooth_quartz', 'top'), inlay: 'red_concrete' },
  compaction: { pier: 'polished_deepslate', fam: 'deepslate_tile', trim: 'deepslate_tiles', wallFam: 'quartz', base: 'polished_deepslate', lintel: slab('deepslate_tile', 'top'), inlay: 'yellow_concrete' },
};
// Openings to keep clear: [side, center along the wall, big door?]
const OPENINGS = {
  hub: [['north', -12, 1], ['north', 12, 1]],
  sawmill: [['north', 0, 1]],
  stonemason: [['east', 0, 1]],
  redstone: [['south', 0, 1]],
  compaction: [['west', 0, 1]],
};

export function dressExterior(buildings, { set, get, fill, tag }) {
  for (const bd of buildings) { tag(bd.key); facade(bd, LOOK[bd.key], { set, get, fill }); }
  const by = Object.fromEntries(buildings.map(b => [b.key, b]));
  tag('hub'); hubRoof(by.hub, { set, fill });
  tag('sawmill'); sawmillRoof(by.sawmill, { set, fill });
  tag('stonemason'); stonemasonRoof(by.stonemason, { set, fill });
  tag('redstone'); redstoneRoof(by.redstone, { set, fill });
  tag('compaction'); compactionRoof(by.compaction, { set, fill });
}

const box = (bd) => ({ x0: bd.x0, z0: bd.z0, x1: bd.x0 + bd.w - 1, z1: bd.z0 + bd.d - 1, H: bd.floors * bd.fh });
// Place along a wall: t runs along it, o is how far outside it (0 = the wall itself, negative = inside).
function at(bd, side, t, o) {
  const { x0, x1, z0, z1 } = box(bd);
  return side === 'south' ? [t, z1 + o] : side === 'north' ? [t, z0 - o] : side === 'east' ? [x1 + o, t] : [x0 - o, t];
}
const span = (bd, side) => { const b = box(bd); return side === 'north' || side === 'south' ? [b.x0, b.x1] : [b.z0, b.z1]; };
// A full ring around the building at offset o; corners are full blocks so stairs never need corner shapes.
function ring(bd, set, y, o, block, corner) {
  for (const side of SIDES) {
    const [a, b] = span(bd, side);
    for (let t = a - o + 1; t <= b + o - 1; t++) { const [x, z] = at(bd, side, t, o); set(x, y, z, typeof block === 'function' ? block(side) : block); }
    for (const t of [a - o, b + o]) { const [x, z] = at(bd, side, t, o); set(x, y, z, corner); }
  }
}

function facade(bd, s, { set, get }) {
  const { H } = box(bd), fh = bd.fh;
  const put = (side, t, y, o, b) => { const [x, z] = at(bd, side, t, o); set(x, y, z, b); };
  // Bus openings on this building: [side, first lane, last lane].
  const bus = BRIDGES.filter(b => bd.key === 'hub' || b.key === bd.key).map(b => [bd.key === 'hub' ? b.hubSide : b.shopSide, ...lanes(b)]);
  const inBus = (side, t, y, pad = 1) => bus.some(([sd, a, b]) => sd === side && t >= a - pad && t <= b + pad && y <= OPEN_TOP + 1);
  const blocked = (side, t, y, pad = 2) => inBus(side, t, y) || OPENINGS[bd.key].some(([sd, c, big]) => sd === side && Math.abs(t - c) <= pad && y <= (big ? 6 : 4));

  for (const side of SIDES) {
    const [a, b] = span(bd, side), inn = IN[side];
    const piers = [a]; for (let t = a + 8; t < b; t += 8) piers.push(t); piers.push(b);

    for (let t = a; t <= b; t++) { const [x, z] = at(bd, side, t, 1); if (!get(x, 0, z)) set(x, 0, z, s.trim); }

    for (let i = 0; i < piers.length - 1; i++) {
      const l = piers[i] + 1, r = piers[i + 1] - 1;
      for (let t = l; t <= r; t++) {
        if (!blocked(side, t, 1)) put(side, t, 1, 1, st(s.base, inn));                 // battered base
        if (!blocked(side, t, 5, 3)) put(side, t, 5, 1, s.lintel);                      // accent line
        if (!blocked(side, t, fh, 3)) put(side, t, fh, 1, st(s.fam, inn, true));        // floor band
        if (!inBus(side, t, fh + 1)) put(side, t, fh + 1, 1, slab(s.fam));                                           // upper sill
        if (!inBus(side, t, H - 1)) put(side, t, H - 1, 1, st(s.fam, inn, true));                                   // cornice corbel
        if (s.upper) for (let y = fh + 1; y < H; y++) {                                 // timber upper story
          if (y < fh + 2 || y > fh + 4 || t === l || t === r) put(side, t, y, 0, s.upper);
        }
      }
      // Arched window heads: stairs in the top corners of each opening.
      if (r - l >= 4) for (let f = 0; f < bd.floors; f++) {
        const y = f * fh + 4, left = side === 'north' || side === 'south' ? ['west', 'east'] : ['north', 'south'];
        if (blocked(side, l + 1, y, 1) || blocked(side, r - 1, y, 1)) continue;
        put(side, l + 1, y, 0, st(s.wallFam, left[0], true)); put(side, r - 1, y, 0, st(s.wallFam, left[1], true));
      }
    }
    // Buttresses, with a deeper stepped foot and an accent inlay on the upper story.
    piers.forEach((t) => {
      const end = t === a || t === b, over = blocked(side, t, 1);
      for (let y = inBus(side, t, 1) ? OPEN_TOP + 2 : over ? 7 : 1; y < H; y++) put(side, t, y, 1, s.inlay && !end && y > fh + 1 && y < H - 2 ? s.inlay : s.pier);
      if (!over) {
        put(side, t, 0, 2, s.trim);
        for (let y = 1; y <= 3; y++) put(side, t, y, 2, s.pier);
        put(side, t, 4, 2, st(s.base, inn));
      }
    });
    // Corner piers wrap the corner.
    for (const t of [a - 1, b + 1]) for (let y = 0; y < H; y++) put(side, t, y, 1, y ? s.pier : s.trim);
    // Cornice.
    for (let t = a - 1; t <= b + 1; t++) put(side, t, H, 1, s.trim);
    for (let t = a - 1; t <= b + 1; t++) put(side, t, H, 2, st(s.fam, inn, true));
  }
  ring(bd, set, H, 2, (side) => st(s.fam, IN[side], true), s.trim);
  ring(bd, set, H + 1, 2, slab(s.fam), slab(s.fam));

  // Portals: jambs, header and a canopy with hanging lanterns over the doors; a plain frame on rail openings.
  for (const [side, c, big] of OPENINGS[bd.key]) {
    const top = big ? 5 : 3;
    for (const k of [-2, 2]) for (let y = 1; y < top; y++) put(side, c + k, y, 1, s.pier);
    for (let k = -2; k <= 2; k++) put(side, c + k, top, 1, s.trim);
    if (!big) { for (let k = -2; k <= 2; k++) put(side, c + k, top + 1, 1, slab(s.fam)); continue; }
    for (let k = -3; k <= 3; k++) for (let o = 1; o <= 3; o++) put(side, c + k, 6, o, o === 3 || Math.abs(k) === 3 ? slab(s.fam) : s.trim);
    for (const k of [-2, 2]) { put(side, c + k, 5, 2, HANGING); }
  }
}

function hip(bd, set, y, o, steps, fam, rib) {
  for (let i = 0; i < steps; i++) ring(bd, set, y + i, o - i, (side) => st(fam, IN[side]), rib);
}
// Filled or hollow round layer centered on (cx, cz); centers on .5 give even widths.
function disc(set, cx, cz, y, r, block, inner = -1) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
    const d = Math.hypot(x - cx, z - cz); if (d > r || d <= inner) continue;
    const b = typeof block === 'function' ? block(x, z, d) : block; if (b) set(x, y, z, b);
  }
}

// ---------- Sorting Hub: copper dome on a clock drum, corner turrets ----------
function hubRoof(bd, { set, fill }) {
  const { x0, x1, z0, z1, H } = box(bd), cx = -0.5, cz = -0.5;
  hip(bd, set, H + 1, 1, 5, 'deepslate_tile', 'waxed_cut_copper');
  const yD = H + 5; // roof deck
  fill(x0 + 4, yD, z0 + 4, x1 - 4, yD, z1 - 4, 'deepslate_tiles');
  ring(bd, set, yD + 1, -4, slab('waxed_cut_copper'), BULB);
  // Corner turrets.
  for (const [tx, tz] of [[x0, z0], [x1 - 2, z0], [x0, z1 - 2], [x1 - 2, z1 - 2]]) {
    fill(tx, H + 1, tz, tx + 2, H + 7, tz + 2, 'polished_deepslate');
    for (const y of [H + 4, H + 5]) for (const [a, b] of [[1, 0], [1, 2], [0, 1], [2, 1]]) set(tx + a, y, tz + b, 'waxed_copper_grate');
    set(tx + 1, H + 4, tz + 1, BULB);
    fill(tx - 1, H + 8, tz - 1, tx + 3, H + 8, tz + 3, 'waxed_cut_copper');
    pyramid(set, tx - 1, H + 9, tz - 1, 5, 'waxed_oxidized_cut_copper', 'waxed_oxidized_cut_copper');
    set(tx + 1, H + 12, tz + 1, ROD);
  }
  // Drum.
  const spoke = (x, z) => { const a = Math.atan2(z - cz, x - cx) / (Math.PI / 8); return Math.abs(a - Math.round(a)) < 0.3; };
  disc(set, cx, cz, yD + 1, 11.2, 'polished_deepslate', 8.4);
  for (let y = yD + 2; y <= yD + 7; y++) disc(set, cx, cz, y, 10.2, (x, z) => spoke(x, z) ? 'polished_deepslate' : y === yD + 2 || y === yD + 7 ? 'deepslate_bricks' : 'waxed_copper_grate', 8.9);
  disc(set, cx, cz, yD + 8, 11.2, 'waxed_cut_copper', 8.4);
  // Dome with ribs, then a lantern cupola.
  const yB = yD + 9, R = 10.2, HT = 10;
  for (let y = 0; y <= HT; y++) {
    const r = R * Math.sqrt(Math.max(0, 1 - (y / (HT + .6)) ** 2)), up = R * Math.sqrt(Math.max(0, 1 - ((y + 1) / (HT + .6)) ** 2));
    disc(set, cx, cz, yB + y, r, (x, z, d) => d > 3 && spokeRib(x - cx, z - cz) ? 'waxed_cut_copper' : 'waxed_oxidized_cut_copper', Math.min(r - 1.1, up - .4));
  }
  const yL = yB + HT;
  disc(set, cx, cz, yL, 2.9, 'waxed_cut_copper');
  for (let y = 1; y <= 3; y++) { disc(set, cx, cz, yL + y, 2.2, (x, z) => Math.abs(x - cx) > 1 && Math.abs(z - cz) > 1 ? null : Math.max(Math.abs(x - cx), Math.abs(z - cz)) > 1 ? 'waxed_copper_grate' : BULB); }
  fill(-2, yL + 4, -2, 1, yL + 4, 1, 'waxed_cut_copper'); fill(-1, yL + 5, -1, 0, yL + 5, 0, 'waxed_oxidized_cut_copper');
  set(0, yL + 6, 0, ROD);
  // Clock faces on all four sides of the drum.
  for (const side of SIDES) {
    const p = (t, y, o, b) => { const v = 10 + o; const [x, z] = side === 'south' ? [t, v - 1] : side === 'north' ? [t, -v] : side === 'east' ? [v - 1, t] : [-v, t]; set(x, y, z, b); };
    const cy = yD + 5.5, flip = side === 'north' || side === 'east'; // so every face reads 3:00
    for (let t = -6; t <= 5; t++) for (let y = yD + 1; y <= yD + 11; y++) {
      const d = Math.hypot(t + .5, y - cy); if (d > 5.7 && y > yD + 6) continue;
      for (let o = -1; o <= 1; o++) p(t, y, o, 'polished_deepslate');
      if (d <= 5.7) p(t, y, 2, d > 4.6 ? 'waxed_cut_copper' : 'smooth_quartz');
    }
    for (let y = yD + 5; y <= yD + 9; y++) p(flip ? 0 : -1, y, 2, 'black_concrete'); // minute hand
    for (let t = 0; t <= 2; t++) p(flip ? -1 - t : t, yD + 5, 2, 'black_concrete'); // hour hand
  }
}
const spokeRib = (dx, dz) => Math.min(Math.abs(dx), Math.abs(dz)) < 1;
function pyramid(set, x, y, z, n, fam, cap) {
  for (let i = 0; n - 2 * i > 0; i++) {
    const a = i, b = n - 1 - i;
    for (let p = a; p <= b; p++) for (let q = a; q <= b; q++) {
      const ew = p === a || p === b, ns = q === a || q === b;
      set(x + p, y + i, z + q, a === b || (ew && ns) || (!ew && !ns) ? cap : ew ? st(fam, p === a ? 'east' : 'west') : st(fam, q === a ? 'south' : 'north'));
    }
  }
}

// ---------- Sawmill: timber gable, giant saw blade, log hoist ----------
function sawmillRoof(bd, { set, fill }) {
  const { x0, x1, z0, z1, H } = box(bd), zc = (z0 + z1) / 2;
  for (const x of [x0, x1]) for (let z = z0; z <= z1; z++) {
    const k = Math.min(z - z0, z1 - z);
    for (let y = H + 1; y <= H + k + 1; y++) {
      const post = k % 4 === 0, beam = (y - H - 1) % 5 === 0;
      set(x, y, z, beam ? 'stripped_spruce_log[axis=z]' : post ? 'stripped_spruce_log[axis=y]' : 'spruce_planks');
    }
    for (let y = H + 3; y <= H + 5; y++) if (k === 6 || k === 7) set(x, y, z, 'glass');
  }
  for (let i = 0; i < 14; i++) for (let x = x0 - 2; x <= x1 + 2; x++) {
    const edge = x < x0 - 1 || x > x1 + 1, fam = edge ? 'spruce' : 'deepslate_tile';
    set(x, H + i, z0 - 2 + i, st(fam, 'south')); set(x, H + i, z1 + 2 - i, st(fam, 'north'));
    if (edge && i) { set(x, H + i - 1, z0 - 2 + i, st('spruce', 'north', true)); set(x, H + i - 1, z1 + 2 - i, st('spruce', 'south', true)); }
  }
  const yR = H + 14; // ridge cap
  for (let x = x0 - 2; x <= x1 + 2; x++) for (const z of [Math.floor(zc), Math.ceil(zc)]) set(x, yR, z, slab('deepslate_tile'));
  // Blade: rises out of the ridge, two blocks thick.
  const cx = -0.5, cy = H + 14.5, R = 9.3;
  for (let x = -13; x <= 12; x++) for (let y = yR; y <= yR + 13; y++) {
    const d = Math.hypot(x - cx, y - cy), a = ((Math.atan2(y - cy, x - cx) / (2 * Math.PI) * 20) % 1 + 1) % 1;
    const b = d <= 2.6 ? 'polished_deepslate' : d <= 3.6 ? 'spruce_planks' : d <= R - 1.2 ? 'smooth_stone' : d <= R ? 'polished_andesite' : d <= R + 2.2 * (1 - a) ? 'smooth_quartz' : null;
    if (b) for (const z of [Math.floor(zc), Math.ceil(zc)]) set(x, y, z, b);
  }
  for (const z of [Math.floor(zc) - 1, Math.ceil(zc) + 1]) { // bearings
    fill(-3, H + 12, z, 2, yR + 1, z, 'polished_deepslate'); fill(-2, yR + 2, z, 1, yR + 2, z, 'polished_deepslate');
  }
  // Hoist beam out of the west gable with a bundle of logs, hung beside the wall.
  const yH = H + 8;
  for (const z of [Math.floor(zc), Math.ceil(zc)]) {
    fill(x0 - 9, yH, z, x0, yH, z, 'stripped_spruce_log[axis=x]');
    for (let i = 1; i <= 3; i++) { set(x0 - i, yH - 4 + i, z, st('spruce', 'east', true)); if (i > 1) set(x0 - i + 1, yH - 4 + i, z, 'spruce_planks'); }
    set(x0 - 9, yH + 1, z, slab('polished_deepslate')); set(x0 - 8, yH + 1, z, slab('polished_deepslate'));
  }
  for (const z of [-48, -41]) { for (let y = H - 1; y < yH - 1; y++) set(x0 - 8, y, z, CABLE); }
  fill(x0 - 8, yH - 1, -48, x0 - 8, yH - 1, -41, 'polished_deepslate');
  for (let x = x0 - 9; x <= x0 - 7; x++) for (let y = H - 4; y <= H - 2; y++) if (y < H - 2 || x === x0 - 8) fill(x, y, -50, x, y, -39, 'spruce_log[axis=z]');
}

// ---------- Stonemason: hipped roof, brick chimneys, quarry gantry ----------
function stonemasonRoof(bd, { set, fill }) {
  const { x0, x1, z0, z1, H } = box(bd);
  hip(bd, set, H + 1, 1, 5, 'stone_brick', 'bricks');
  const yD = H + 5; fill(x0 + 4, yD, z0 + 4, x1 - 4, yD, z1 - 4, 'polished_andesite');
  for (const [x, z] of [[x1 - 8, z0 + 5], [x1 - 8, z1 - 9], [x0 + 5, z1 - 9]]) {   // chimneys, 5x5 foot
    const h = x === x0 + 5 ? 8 : 13;
    fill(x - 1, yD + 1, z - 1, x + 3, yD + 2, z + 3, 'stone_bricks');
    fill(x, yD + 3, z, x + 2, yD + h, z + 2, 'bricks');
    fill(x, yD + 7, z, x + 2, yD + 7, z + 2, 'stone_bricks');
    fill(x - 1, yD + h - 1, z - 1, x + 3, yD + h - 1, z + 3, 'chiseled_stone_bricks');
    set(x + 1, yD + h, z + 1, 'hay_block'); set(x + 1, yD + h + 1, z + 1, FIRE);
    for (const [a, b] of [[0, 0], [2, 0], [0, 2], [2, 2]]) set(x + a, yD + h + 1, z + b, slab('brick'));
  }
  // Gantry: four legs, rails, a trolley and a block of quartz on cables.
  const xa = x0 + 5, xb = x1 - 5, za = -7, zb = 6, yT = yD + 13;
  for (const x of [xa, xb]) {
    for (const z of [za, zb]) {
      fill(x, yD + 1, z, x, yT, z, 'polished_deepslate'); set(x, yD + 1, z - 1, st('polished_deepslate', 'south')); set(x, yD + 1, z + 1, st('polished_deepslate', 'north'));
    }
    fill(x, yT, za - 3, x, yT, zb + 3, 'polished_deepslate');
    for (const [z, f] of [[za + 1, 'north'], [zb - 1, 'south']]) set(x, yT - 1, z, st('polished_deepslate', f, true));
  }
  fill(xa - 2, yT + 1, -2, xb + 2, yT + 1, -2, 'polished_deepslate'); fill(xa - 2, yT + 1, 1, xb + 2, yT + 1, 1, 'polished_deepslate');
  const mx = (xa + xb + 1) / 2; // trolley center
  fill(mx - 2, yT + 2, -2, mx + 1, yT + 2, 1, 'deepslate_tiles'); fill(mx - 1, yT + 3, -1, mx, yT + 3, 0, 'bricks');
  fill(mx - 2, yT + 1, -2, mx + 1, yT + 1, 1, 'deepslate_tiles');
  for (const x of [mx - 2, mx + 1]) for (const z of [-2, 1]) for (let y = yD + 9; y <= yT; y++) set(x, y, z, CABLE);
  fill(mx - 2, yD + 5, -2, mx + 1, yD + 8, 1, 'smooth_quartz');
  // Cut stone waiting on the deck below.
  fill(mx - 3, yD + 1, -3, mx + 2, yD + 1, 2, slab('smooth_stone')); fill(mx - 2, yD + 1, -2, mx + 1, yD + 1, 1, 'chiseled_quartz_block');
}

// ---------- Redstone Works: glowing reactor core with four pylons ----------
function redstoneRoof(bd, { set, fill }) {
  const { x0, x1, z0, z1, H } = box(bd), cx = -0.5, cz = (z0 + z1) / 2, y0 = H + 1, top = H + 19;
  // Parapet lights: a redstone block under each lamp keeps it lit.
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const onX = x === x0 || x === x1 || (x - x0) % 8 === 0, onZ = z === z0 || z === z1 || (z - z0) % 8 === 0;
    if (((z === z0 || z === z1) && onX) || ((x === x0 || x === x1) && onZ)) { set(x, H + 1, z, 'redstone_block'); set(x, H + 2, z, LAMP); }
  }
  disc(set, cx, cz, y0, 8.3, 'polished_deepslate'); disc(set, cx, cz, y0 + 1, 7.3, 'smooth_quartz');
  for (let y = y0 + 2; y <= top; y++) {
    const k = (y - y0 - 2) % 5, band = k === 4;
    disc(set, cx, cz, y, band ? 6.3 : 5.4, band ? 'smooth_quartz' : 'red_stained_glass', band ? 3.3 : 4.3);
    disc(set, cx, cz, y, 2.3, (x, z, d) => d < 1 ? 'redstone_block' : LAMP);
  }
  disc(set, cx, cz, top + 1, 6.3, 'polished_deepslate'); disc(set, cx, cz, top + 2, 5.3, 'deepslate_tiles'); disc(set, cx, cz, top + 3, 3.3, 'polished_deepslate');
  disc(set, cx, cz, top + 4, 1.5, 'redstone_block'); set(0, top + 5, Math.ceil(cz), ROD);
  // Pylons lean in over the core.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const P = (a, b) => [sx < 0 ? -1 - a : a, sz < 0 ? Math.floor(cz) - b : Math.ceil(cz) + b];
    const col = (a, b, ya, yb, blk) => { const [x, z] = P(a, b); fill(x, ya, z, x, yb, z, blk); };
    for (const a of [7, 8]) for (const b of [7, 8]) { col(a, b, y0, y0 + 2, 'polished_deepslate'); col(a, b, y0 + 3, y0 + 12, a === b ? 'quartz_pillar[axis=y]' : 'red_concrete'); }
    for (const a of [6, 7]) for (const b of [6, 7]) col(a, b, y0 + 13, y0 + 15, 'smooth_quartz');
    for (const a of [5, 6]) for (const b of [5, 6]) col(a, b, y0 + 16, y0 + 17, 'smooth_quartz');
    for (const a of [4, 5]) for (const b of [4, 5]) col(a, b, y0 + 18, y0 + 18, 'smooth_quartz');
  }
  // Coolant stacks at each end of the roof.
  for (const x of [x0 + 5, x1 - 6]) for (const z of [z0 + 5, z1 - 6]) {
    fill(x, y0, z, x + 1, y0 + 5, z + 1, 'polished_deepslate'); fill(x, y0 + 3, z, x + 1, y0 + 3, z + 1, 'red_concrete'); fill(x, y0 + 6, z, x + 1, y0 + 6, z + 1, slab('smooth_quartz'));
  }
}

// ---------- Compaction & Utility: giant press between two silos ----------
function compactionRoof(bd, { set, fill }) {
  const { H } = box(bd), y0 = H + 1, cx = -52.5, xa = -59, xb = -46, za = -7, zb = 6, yT = y0 + 17;
  const hazard = (x, y, z) => ((x + y + z) % 4 + 4) % 4 < 2 ? 'yellow_concrete' : 'black_concrete';
  const haz = (x1, y1, z1, x2, y2, z2) => { for (let x = x1; x <= x2; x++) for (let y = y1; y <= y2; y++) for (let z = z1; z <= z2; z++) set(x, y, z, hazard(x, y, z)); };
  fill(xa, y0, za, xb, y0, zb, 'polished_deepslate'); haz(xa, y0, za, xb, y0, za); haz(xa, y0, zb, xb, y0, zb); haz(xa, y0, za, xa, y0, zb); haz(xb, y0, za, xb, y0, zb);
  for (const x of [xa, xb - 1]) for (const z of [za, zb - 1]) { fill(x, y0 + 1, z, x + 1, yT, z + 1, 'polished_deepslate'); haz(x, y0 + 4, z, x + 1, y0 + 5, z + 1); }
  fill(xa - 1, yT + 1, za - 1, xb + 1, yT + 1, zb + 1, 'deepslate_tiles'); fill(xa, yT + 2, za, xb, yT + 3, zb, 'smooth_quartz'); fill(xa + 1, yT + 4, za + 1, xb - 1, yT + 4, zb - 1, slab('deepslate_tile'));
  fill(-54, yT + 4, -2, -51, yT + 6, 1, 'polished_deepslate'); fill(-54, yT + 7, -2, -51, yT + 7, 1, 'yellow_concrete');
  fill(-54, y0 + 10, -2, -51, yT, 1, 'smooth_stone');                                          // ram
  fill(-57, y0 + 8, -5, -48, y0 + 9, 4, 'deepslate_tiles'); haz(-57, y0 + 7, -5, -48, y0 + 7, 4); // plate
  fill(-55, y0 + 1, -3, -50, y0 + 4, 2, 'polished_andesite');                                  // the block being pressed
  for (const y of [y0 + 2, y0 + 3]) for (const [x1, z1, x2, z2] of [[-55, -3, -50, -3], [-55, 2, -50, 2], [-55, -3, -55, 2], [-50, -3, -50, 2]]) fill(x1, y, z1, x2, y, z2, 'smooth_stone');
  for (const cz of [-13.5, 12.5]) {                                                             // silos
    disc(set, cx, cz, y0, 4.6, 'polished_deepslate');
    for (let y = 1; y <= 10; y++) disc(set, cx, cz, y0 + y, 4, y === 8 ? 'yellow_concrete' : y % 4 === 0 ? 'polished_deepslate' : 'quartz_bricks', 2.9);
    disc(set, cx, cz, y0 + 11, 4.6, 'deepslate_tiles'); disc(set, cx, cz, y0 + 12, 3.3, 'deepslate_tiles'); disc(set, cx, cz, y0 + 13, 1.6, 'polished_deepslate');
  }
}
