// Craftorio site layout: Sorting Hub in the middle, four themed shops around it with
// 16-block gaps, and rail decks from each shop to the Hub plus direct shop-to-shop links.
// Shells only (floors, walls, windows, roofs, doorways, rail decks); machinery goes inside later.
import { Model } from '../model.js';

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
  { key: 'stonemason', name: 'Stonemason', x0: 40, z0: -20, w: 24, d: 40, floors: 2, fh: 6, door: 'west' },
  { key: 'redstone', name: 'Redstone Works', x0: -20, z0: 32, w: 40, d: 24, floors: 2, fh: 6, door: 'north' },
  { key: 'compaction', name: 'Compaction & Utility', x0: -64, z0: -20, w: 24, d: 40, floors: 2, fh: 6, door: 'east' },
];

const openingAbove = ([x, z]) => [x, 2, z, 'air']; // rail runs through the wall at y=1

export function buildCraftorio() {
  const OX = 66, OZ = 58; // shift so every coordinate is >= 0
  const m = new Model(132, 18, 118);
  const set = (x, y, z, b) => m.set(x + OX, y, z + OZ, b);
  const get = (x, y, z) => m.get(x + OX, y, z + OZ);
  const fill = (x1, y1, z1, x2, y2, z2, b) => m.fill(x1 + OX, y1, z1 + OZ, x2 + OX, y2, z2 + OZ, b);

  for (const bd of BUILDINGS) shell(bd, STYLES[bd.key], set, fill);

  // Doorways: 3 wide, 4 tall, centered on each side that faces another building.
  const door = (x, z, axis) => {
    for (let dy = 1; dy <= 4; dy++) for (let k = -1; k <= 1; k++) set(axis === 'x' ? x + k : x, dy, axis === 'x' ? z : z + k, 'air');
  };
  door(0, -16, 'x'); door(0, 15, 'x'); door(-24, 0, 'z'); door(23, 0, 'z');
  door(0, -33, 'x'); door(0, 32, 'x'); door(40, 0, 'z'); door(-41, 0, 'z');

  // Rail decks: polished deepslate 3 wide at floor level, rail down the middle, powered rail every 8.
  const deck = (x1, z1, x2, z2) => {
    const alongX = z1 === z2;
    const [a, b] = alongX ? [Math.min(x1, x2), Math.max(x1, x2)] : [Math.min(z1, z2), Math.max(z1, z2)];
    for (let t = a; t <= b; t++) {
      const x = alongX ? t : x1, z = alongX ? z1 : t;
      for (let k = -1; k <= 1; k++) { const xx = alongX ? x : x + k, zz = alongX ? z + k : z; if (!get(xx, 0, zz)) set(xx, 0, zz, 'polished_deepslate'); }
      const powered = t % 8 === 0;
      if (powered) set(x, 0, z, 'redstone_block');
      set(x, 1, z, `${powered ? 'powered_rail' : 'rail'}[shape=${alongX ? 'east_west' : 'north_south'}${powered ? ',powered=true' : ''}]`);
    }
  };
  // Hub spokes (rail runs 4 blocks into each building through the doorways).
  deck(0, -36, 0, -12); deck(0, 11, 0, 35); deck(20, 0, 44, 0); deck(-45, 0, -20, 0);
  // Direct shop-to-shop links around the ring (L-shaped, outside the Hub).
  const ring = [
    [[19, -44], [52, -44], [52, -20]], // Sawmill east wall -> Stonemason north wall
    [[52, 19], [52, 44], [19, 44]], // Stonemason south wall -> Redstone Works east wall
    [[-20, 44], [-52, 44], [-52, 19]], // Redstone Works west wall -> Compaction south wall
    [[-52, -20], [-52, -44], [-20, -44]], // Compaction north wall -> Sawmill west wall
  ];
  for (const [p, q, r] of ring) {
    deck(p[0], p[1], q[0], q[1]); deck(q[0], q[1], r[0], r[1]);
    set(...openingAbove(p)); set(...openingAbove(r));
  }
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
    fill(x1 - 4, f * fh, z1 - 4, x1 - 2, f * fh, z1 - 2, 'air');
    for (let y = f * fh - fh + 1; y <= f * fh; y++) set(x1 - 3, y, z1 - 1, 'ladder[facing=north]');
  }
}
