// Craftorio site layout: Sorting Hub in the middle, four themed shops around it with
// 16-block gaps and two-deck bus bridges from each shop to the Hub (craftorio-bridges.js).
// Items made in one shop and used in another travel through the Hub. Loop rail, stations,
// plazas, tank yards and greenery are in craftorio-grounds.js.
// Shells and doorways here; facades, roofs and signature features are in
// craftorio-exterior.js. The Hub's ground floor is in craftorio-sorter.js; the shops' autocrafters are in craftorio-crafters.js.
import { Model } from '../model.js';
import { dressExterior } from './craftorio-exterior.js';
import { placeBridges } from './craftorio-bridges.js';
import { placeGrounds } from './craftorio-grounds.js';
import { placeSorter, sorterExtras } from './craftorio-sorter.js';
import { placeRails, railExtras } from './craftorio-rails.js';
import { placeCrafters, siteExtras } from './craftorio-crafters.js';

const STYLES = {
  hub: { wall: 'deepslate_bricks', pillar: 'polished_deepslate', trim: 'waxed_cut_copper', roof: 'deepslate_tiles', window: 'waxed_copper_grate', floor: 'polished_deepslate', accent: 'waxed_copper_bulb' },
  sawmill: { wall: 'stone_bricks', pillar: 'polished_deepslate', trim: 'deepslate_bricks', roof: 'deepslate_tiles', window: 'glass', floor: 'smooth_stone', accent: 'lantern' },
  stonemason: { wall: 'smooth_stone', pillar: 'stone_bricks', trim: 'chiseled_stone_bricks', roof: 'polished_deepslate', window: 'glass', floor: 'stone_bricks', accent: 'lantern' },
  redstone: { wall: 'polished_deepslate', pillar: 'quartz_pillar', trim: 'smooth_quartz', roof: 'deepslate_tiles', window: 'tinted_glass', floor: 'deepslate_tiles', accent: 'redstone_lamp' },
  compaction: { wall: 'quartz_bricks', pillar: 'polished_deepslate', trim: 'deepslate_tiles', roof: 'smooth_quartz', window: 'glass', floor: 'polished_deepslate', accent: 'lantern' },
};

// World coords: x east, z south, y up. Hub centered on (0, 0).
export const BUILDINGS = [
  { key: 'hub', name: 'Sorting Hub', x0: -24, z0: -16, w: 48, d: 32, floors: 2, fh: 7 },
  { key: 'sawmill', name: 'Sawmill', x0: -20, z0: -56, w: 40, d: 24, floors: 2, fh: 6, door: 'south' },
  { key: 'stonemason', name: 'Stonemason', x0: 40, z0: -20, w: 24, d: 40, floors: 4, fh: 6, door: 'west' },
  { key: 'redstone', name: 'Redstone Works', x0: -20, z0: 32, w: 40, d: 24, floors: 4, fh: 9, door: 'north' },
  { key: 'compaction', name: 'Compaction & Utility', x0: -64, z0: -20, w: 24, d: 40, floors: 3, fh: 9, door: 'east', stairs: [-61, 16, 'east'] },
];

// Pieces the 3D tab can download one at a time (pieces.js). `key` is the tag its blocks are placed under;
// `bus` lists the tags of its bridges: the span itself, plus the ends that run inside the building.
const SHOPS = ['sawmill', 'stonemason', 'redstone', 'compaction'];
export const pieces = () => [...BUILDINGS.map(({ key, name }) => key === 'hub'
  ? { key, name, group: 'Craftorio shops', with: ['rails:hub'], bus: SHOPS.flatMap(k => [`bus:${k}`, `bus:${k}@hub`]), busName: 'all 4 buses' }
  : { key, name, group: 'Craftorio shops', bus: [`bus:${key}`, `bus:${key}@shop`], busName: 'bus to Hub', with: [`crafters:${key}`, `rails:${key}`] }),
  ...BUILDINGS.slice(1).map(({ key, name }) => ({ key: `crafters:${key}`, name: `${name} crafters`, group: 'Autocrafters only' }))];

/** What the crafters need stored in .litematic files. buildCraftorio() trims to a box that starts at (-79, -79). */
export const extras = () => [...siteExtras(79, 79), ...railExtras(79, 79), ...sorterExtras(79, 79)];

export function buildCraftorio(M = Model) {
  const OX = 84, OZ = 84; // shift so every coordinate is >= 0
  const m = new M(168, 80, 168), tag = (t) => { m.tag = t; };
  const set = (x, y, z, b) => m.set(x + OX, y, z + OZ, b);
  const get = (x, y, z) => m.get(x + OX, y, z + OZ);
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 + OX, y1, z1 + OZ, x2 + OX, y2, z2 + OZ, b);

  for (const bd of BUILDINGS) { tag(bd.key); shell(bd, STYLES[bd.key], set, fill); }

  // Walk-in doors, 3 wide and 4 tall: the far side of each shop, and two on the Hub's north wall.
  // The sides facing the Hub are taken up by the bus bridges.
  const door = (x, z, axis) => {
    for (let dy = 1; dy <= 4; dy++) for (let k = -1; k <= 1; k++) set(axis === 'x' ? x + k : x, dy, axis === 'x' ? z : z + k, 'air');
  };
  tag('hub'); door(-12, -16, 'x'); door(12, -16, 'x');
  tag('sawmill'); door(0, -56, 'x'); tag('redstone'); door(0, 55, 'x'); tag('stonemason'); door(63, 0, 'z'); tag('compaction'); door(-64, 0, 'z');

  dressExterior(BUILDINGS, { set, get, fill, tag });
  placeBridges(BUILDINGS, { set, tag });
  tag('hub'); placeSorter({ set, fill });
  placeCrafters({ set, tag });
  placeRails({ set, get: (x, y, z) => m.stateAt(x + OX, y, z + OZ), tag });
  tag('grounds'); placeGrounds(BUILDINGS, { set, get });
  m.trim();
  return m;
}

function shell(bd, s, set, fill) {
  const { x0, z0, w, d, floors, fh } = bd;
  const x1 = x0 + w - 1, z1 = z0 + d - 1, H = floors * fh;
  // Ground floor and upper floors.
  for (let f = 0; f <= floors; f++) fill(x0, f * fh, z0, x1, f * fh, z1, f === floors ? s.roof : s.floor);
  // Walls.
  for (let y = 1; y < H; y++) {
    fill(x0, y, z0, x1, y, z0, s.wall); fill(x0, y, z1, x1, y, z1, s.wall);
    fill(x0, y, z0, x0, y, z1, s.wall); fill(x1, y, z0, x1, y, z1, s.wall);
  }
  // Trim band at each floor line and a parapet around the roof.
  for (let f = 1; f <= floors; f++) {
    const y = f * fh;
    fill(x0, y, z0, x1, y, z0, s.trim); fill(x0, y, z1, x1, y, z1, s.trim); fill(x0, y, z0, x0, y, z1, s.trim); fill(x1, y, z0, x1, y, z1, s.trim);
  }
  const yP = H + 1;
  fill(x0, yP, z0, x1, yP, z0, s.trim); fill(x0, yP, z1, x1, yP, z1, s.trim); fill(x0, yP, z0, x0, yP, z1, s.trim); fill(x1, yP, z0, x1, yP, z1, s.trim);
  // Pillars every 8 blocks along each wall, plus corners, full height to the parapet.
  const xs = [x0]; for (let x = x0 + 8; x < x1; x += 8) xs.push(x); xs.push(x1);
  const zs = [z0]; for (let z = z0 + 8; z < z1; z += 8) zs.push(z); zs.push(z1);
  for (const x of xs) for (const z of [z0, z1]) fill(x, 1, z, x, yP, z, s.pillar);
  for (const z of zs) for (const x of [x0, x1]) fill(x, 1, z, x, yP, z, s.pillar);
  // Windows: a 2-tall strip in each bay on every floor, one block in from the pillars.
  for (let f = 0; f < floors; f++) {
    const wy0 = f * fh + 2, wy1 = f * fh + Math.min(4, fh - 2);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i] + 2, b = xs[i + 1] - 2; if (b < a) continue;
      fill(a, wy0, z0, b, wy1, z0, s.window); fill(a, wy0, z1, b, wy1, z1, s.window);
    }
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i] + 2, b = zs[i + 1] - 2; if (b < a) continue;
      fill(x0, wy0, a, x0, wy1, b, s.window); fill(x1, wy0, a, x1, wy1, b, s.window);
    }
  }
  // Accent lights on top of each pillar.
  for (const x of xs) for (const z of [z0, z1]) set(x, yP + 1, z, s.accent);
  for (const z of zs) for (const x of [x0, x1]) set(x, yP + 1, z, s.accent);
  // Stair hole between floors (3x3 in the back corner) with a ladder column.
  for (let f = 1; f < floors; f++) {
    const [sx, sz, face] = bd.stairs || [x1 - 3, z1 - 3, 'north'], [lx, lz] = face === 'north' ? [sx, sz + 2] : [sx - 2, sz];
    fill(sx - 1, f * fh, sz - 1, sx + 1, f * fh, sz + 1, 'air');
    for (let y = f * fh - fh + 1; y <= f * fh; y++) set(lx, y, lz, `ladder[facing=${face}]`);
  }
}
