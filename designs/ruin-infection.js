// Redstone infection for the Redstone Ruin. It leaks out of the Nether portal and the reactor, then
// runs through the ground, walls, windows and roofs as veins, with crystals bursting out in places.
// Looks only: redstone blocks and lit lamps stay clear of the smelter's parts, gates and trapdoors,
// because a redstone block locks hoppers and opens gates. Those spots get red concrete instead.
import { baseId } from '../blocks.js';

const RB = 'redstone_block', LAMP = 'redstone_lamp[lit=true]';
const PART = /(hopper|rail|repeater|comparator|redstone_wire|dispenser|dropper|piston|_button|_fence_gate|_trapdoor|_door)$/;
const STONE = new Set(['bricks', 'granite', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks', 'cobblestone', 'mossy_cobblestone',
  'weathered_cut_copper', 'oxidized_cut_copper', 'blackstone', 'polished_blackstone_bricks', 'deepslate_tiles', 'cobbled_deepslate']);
const SLABS = new Set(['oxidized_cut_copper_slab', 'stone_brick_slab', 'mossy_stone_brick_slab']);
const GROUND = new Set(['grass_block', 'moss_block', 'stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'cobblestone', 'mossy_cobblestone']);

/** True if a power source here could touch a working part. */
export function nearPart(m, x, y, z) {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let c = -2; c <= 2; c++) if (m.inBounds(x + a, y + b, z + c) && PART.test(baseId(m.stateAt(x + a, y + b, z + c)))) return true;
  return false;
}

/** The landmark: a tall obsidian portal inside a broken arch, facing the courtyard. Frame bottom is flush with the ground. */
export function riftPortal(m, rnd, OLD) {
  const X = 54.5, Z = 61;
  const set = (x, y, z, b) => { if (m.inBounds(x, y, z)) m.set(x, y, z, typeof b === 'function' ? b(x, y, z) : b); };
  for (let x = 45; x <= 64; x++) for (let z = 55; z <= 67; z++) for (let y = 1; y < 18; y++) set(x, y, z, 'air');
  const DARK = (x, y, z) => { const r = rnd(x, y, z); return r < 0.35 ? 'blackstone' : r < 0.7 ? 'polished_blackstone_bricks' : OLD(x, y, z); };
  // Scorched pad with a ragged edge.
  for (let x = 43; x <= 66; x++) for (let z = 51; z <= 71; z++) {
    const d = Math.hypot((x - X) / 1.15, z - Z) + rnd(x, 0, z) * 2.5;
    if (d < 9.5) set(x, 0, z, d < 4 ? 'polished_blackstone_bricks' : rnd(x, 5, z) < 0.3 ? 'netherrack' : DARK(x, 0, z));
  }
  // Arch: the west leg still stands to the crown, the east side has snapped off.
  for (let x = 46; x <= 63; x++) for (let y = 1; y <= 17; y++) for (let z = Z - 1; z <= Z + 1; z++) {
    const dx = x - X, outer = (dx / 8.2) ** 2 + (y / 16.4) ** 2, inner = (dx / 5) ** 2 + (y / 12.4) ** 2;
    if (outer > 1) continue;
    if (dx > 1 && y > 8.5 - (dx - 5) * 0.9 + rnd(x, 3, z) * 2.5) continue;
    if (inner > 1) set(x, y, z, DARK);
  }
  // Buttresses at the feet, and the rubble of the missing half.
  for (const [x0, h] of [[46, 6], [61, 4]]) for (let x = x0; x < x0 + 3; x++) for (const z of [Z - 2, Z + 2]) for (let y = 1; y <= h - Math.floor(rnd(x, 1, z) * 3); y++) set(x, y, z, DARK);
  for (let i = 0; i < 22; i++) { const x = 59 + Math.floor(rnd(i, 1, 8) * 7), z = 56 + Math.floor(rnd(i, 2, 8) * 11); if (z < Z - 1 || z > Z + 1) { set(x, 1, z, DARK); if (rnd(i, 3, 8) < 0.3) set(x, 2, z, DARK); } }
  // Frame: 8 wide, 11 tall, all plain obsidian so it lights. Opening is 6×9.
  for (let x = 51; x <= 58; x++) for (let y = 0; y <= 10; y++) set(x, y, Z, x === 51 || x === 58 || y === 0 || y === 10 ? 'obsidian' : 'nether_portal[axis=x]');
  // Growth squeezing the frame: redstone up both sides and over the top, with lamps in it.
  for (let y = 1; y <= 12; y++) for (const x of [49, 50, 59, 60]) {
    const east = x > 55; if (y > (east ? 7 : 12) || (x === 49 || x === 60) && rnd(x, y, 4) < 0.35) continue;
    set(x, y, Z, y % 4 === 2 ? LAMP : rnd(x, y, 2) < 0.6 ? RB : 'red_nether_bricks');
  }
  for (let x = 50; x <= 57; x++) set(x, 11, Z, x % 3 === 0 ? LAMP : x < 56 || rnd(x, 1, 1) < 0.5 ? RB : 'red_nether_bricks');
  for (const [x, y, z] of [[50, 1, 60], [50, 2, 60], [59, 1, 60], [51, 1, 59], [58, 1, 63], [50, 1, 62]]) set(x, y, z, 'crying_obsidian');
}

/** A crystal: tapers from its base to a point. Only fills air, so it never eats a wall. */
function crystal(m, rnd, x, y, z, [dx, dy, dz], len, r) {
  const l = Math.hypot(dx, dy, dz);
  for (let a = -6; a <= 6; a++) for (let b = 0; b <= len + 1; b++) for (let c = -6; c <= 6; c++) {
    const X = x + a, Y = y + b, Z = z + c; if (!m.inBounds(X, Y, Z) || m.get(X, Y, Z)) continue;
    const t = (a * dx + b * dy + c * dz) / l; if (t < -0.5 || t > len) continue;
    const off = Math.sqrt(Math.max(0, a * a + b * b + c * c - t * t));
    if (off > r * (1 - t / len) + 0.45) continue;
    const skin = t < len * 0.45 && rnd(X, Y, Z) < 0.55;
    m.set(X, Y, Z, nearPart(m, X, Y, Z) ? 'red_concrete' : skin ? (rnd(Z, X, Y) < 0.5 ? 'red_nether_bricks' : 'nether_wart_block') : RB);
  }
}

/** Tendrils that start at the foot of a wall and wind upward, branching and thinning, each to its own height. */
function climb(m, rnd, changes) {
  const kind = (x, y, z) => {
    if (y < 1 || !m.inBounds(x, y, z)) return null; const b = baseId(m.stateAt(x, y, z));
    return STONE.has(b) || (b === 'spruce_planks' && x === 18) ? 'stone' : SLABS.has(b) ? 'slab' : b.endsWith('glass_pane') ? 'pane' : b === 'glass' ? 'glass' : null;
  };
  const done = new Map(); // position -> 2 spine, 1 edge
  const mark = (x, y, z, v) => { const k = `${x},${y},${z}`; if (kind(x, y, z) && (done.get(k) || 0) < v) done.set(k, v); };
  const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let n = 0; const roll = () => rnd(n++, 11, 77);
  const grow = (x, y, z, top, side, depth) => {
    const y0 = y; let run = 0; // steps taken sideways in a row
    while (y <= top) {
      mark(x, y, z, y >= top - 1 ? 1 : 2);
      // Wider near the foot, a single thread higher up.
      if (y - y0 < (top - y0) * 0.45 && !depth) for (const [a, c] of SIDES) if (roll() < 0.4) mark(x + a, y, z + c, 1);
      if (depth < 2 && y > y0 + 1 && roll() < 0.16) grow(x, y, z, y + 1 + Math.floor(roll() * 3), (side + 2) % 4, depth + 1);
      if (roll() < 0.15) side = (side + 2) % 4;
      const turn = [side, (side + 1) % 4, (side + 3) % 4].map(k => SIDES[k]).find(([a, c]) => kind(x + a, y, z + c));
      const up = kind(x, y + 1, z);
      if (turn && run < (up ? 2 : 3) && (!up || roll() < 0.34)) { x += turn[0]; z += turn[1]; run++; } else if (up) { y++; run = 0; } else break;
    }
    return [x, z];
  };
  // Starting points: spread along every wall foot, taller where the wall is closer to the portal or reactor.
  const feet = [];
  m.forEach((x, y, z) => {
    if (y !== 1 || kind(x, 1, z) !== 'stone' || !kind(x, 3, z) || Math.hypot(x - 54.5, z - 61) <= 15) return;
    if (rnd(x, 21, z) < 0.3 && !feet.some(([a, c]) => Math.hypot(a - x, c - z) < 5)) feet.push([x, z]);
  });
  for (const [x, z] of feet) {
    const close = Math.max(0, 1 - Math.min(Math.hypot(x - 54.5, z - 61) - 12, Math.hypot(x - 37, z - 37) - 9) / 30);
    grow(x, 1, z, Math.min(kind(x, 3, z) === 'glass' ? 4 : 9, 3 + Math.round(rnd(x, 22, z) * 4 + close * 4 * rnd(x, 23, z))), Math.floor(rnd(x, 24, z) * 4), 0);
  }
  // A few climb the whole wall, crest the eave and run partway up the roof: [foot x, z, wall top, way upslope, length].
  const roofTop = (x, z) => { for (let y = 24; y > 5; y--) { const b = baseId(m.stateAt(x, y, z)); if (b.startsWith('oxidized_cut_copper') || b === 'glass') return y; } return 0; };
  const creep = (x, z, [dx, dz], len, depth) => {
    for (let i = 0; i < len; i++) {
      const y = m.inBounds(x, 0, z) && roofTop(x, z); if (!y) return;
      mark(x, y, z, 2);
      if (i < len * 0.5 && !depth) for (const k of [-1, 1]) { const a = x + dz * k, c = z + dx * k; if (roll() < 0.5 && m.inBounds(a, 0, c)) mark(a, roofTop(a, c), c, 1); }
      if (!depth && i > 1 && roll() < 0.3) { const k = roll() < 0.5 ? -1 : 1; creep(x + dz * k, z + dx * k, [dx, dz], 2 + Math.floor(roll() * 3), 1); }
      if (roll() < 0.4) { const k = roll() < 0.5 ? -1 : 1; x += dz * k; z += dx * k; const t = m.inBounds(x, 0, z) && roofTop(x, z); if (t) mark(x, t, z, 2); }
      x += dx; z += dz;
    }
  };
  for (const [fx, fz, top, dir, len] of [
    [30, 20, 8, [0, -1], 8], [37, 20, 8, [0, -1], 5], [46, 20, 8, [0, -1], 9], [41, 4, 8, [0, 1], 5], // smelter
    [18, 40, 9, [-1, 0], 6], [18, 47, 9, [-1, 0], 9], [2, 43, 9, [1, 0], 5], // storage hall
    [18, 25, 16, [-1, 0], 8], [18, 31, 16, [-1, 0], 4], // bedroom
    [57, 15, 5, [1, 0], 5], // greenhouse
  ]) { const [x, z] = grow(fx, 1, fz, top, Math.floor(rnd(fx, 31, fz) * 4), 0); creep(fx === 57 ? x : x - dir[0], fx === 57 ? z : z - dir[1], dir, len + 1, 0); }
  for (const [key, v] of done) {
    const [x, y, z] = key.split(',').map(Number), k = kind(x, y, z);
    changes.push([x, y, z, k === 'pane' ? 'red_stained_glass_pane' : k === 'glass' ? 'red_stained_glass' : k === 'slab' ? 'red_nether_brick_slab[type=bottom,waterlogged=false]'
      : v === 2 ? (rnd(y, x, z) < 0.08 ? LAMP : RB) : rnd(z, y, x) < 0.6 ? 'red_nether_bricks' : 'nether_wart_block']);
  }
}

export function infect(m, rnd, rooms) {
  // Smooth 3D noise. Veins follow the lines where it crosses zero, so they stay joined up across faces.
  const s = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z, seed) => {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = s(x - X), v = s(y - Y), w = s(z - Z), g = (a, b, c) => rnd(X + a + seed, Y + b, Z + c + seed);
    return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w) * 2 - 1;
  };
  const vein = (x, y, z) => Math.min(Math.abs(noise(x / 6, y / 7, z / 6, 200) + noise(x / 2.6, y / 2.6, z / 2.6, 400) * 0.3), Math.abs(noise(x / 8, y / 9, z / 8, 700) + noise(x / 3, y / 3, z / 3, 900) * 0.3) * 1.3);
  // How sick a spot is: worst at the portal and the reactor, milder far away and high up.
  const level = (x, y, z) => Math.max(0.42, 1.2 - Math.hypot(x - 54.5, z - 61) / 22, 0.75 - Math.hypot(x - 37, z - 37) / 40) * (1 - Math.min(0.35, y / 50));

  const changes = [];
  m.forEach((x, y, z, p) => {
    const b = baseId(m.palette[p]), L = level(x, y, z);
    if (y === 0) {
      if (!GROUND.has(b) && !['netherrack', 'blackstone'].includes(b) || rooms.some(([a, c, d, e]) => x >= a && x <= d && z >= c && z <= e)) return;
      const out = Math.max(0, Math.hypot(x - 37, z - 37) - 31) / 9, nearPortal = Math.hypot(x - 54.5, z - 61) < 15, G = L * (nearPortal ? 1 : Math.max(0, 0.45 - out));
      const v = vein(x, y, z);
      if (v < 0.06 * G) changes.push([x, y, z, rnd(x, 8, z) < 0.12 ? LAMP : RB]);
      else if (v < 0.15 * G) changes.push([x, y, z, rnd(x, 9, z) < 0.5 ? 'netherrack' : 'nether_wart_block']);
      return;
    }
    if (Math.hypot(x - 54.5, z - 61) > 15) return; // away from the portal it climbs instead: see climb()
    const v = vein(x, y, z);
    const core = v < 0.085 * L, edge = v < 0.15 * L;
    if (STONE.has(b)) {
      if (core) changes.push([x, y, z, rnd(y, x, z) < 0.12 ? LAMP : RB]);
      else if (edge) changes.push([x, y, z, rnd(z, y, x) < 0.6 ? 'red_nether_bricks' : 'nether_wart_block']);
    } else if (SLABS.has(b)) { if (edge) changes.push([x, y, z, 'red_nether_brick_slab[type=bottom,waterlogged=false]']); }
    else if (b.endsWith('glass_pane')) { if (edge) changes.push([x, y, z, 'red_stained_glass_pane']); }
    else if (b === 'glass') { if (edge && y > 0) changes.push([x, y, z, 'red_stained_glass']); }
    else if (b === 'oak_leaves') { if (v < 0.45 * L * L) changes.push([x, y, z, 'nether_wart_block']); }
    else if (b === 'oak_log' && x > 50 && x < 70) changes.push([x, y, z, 'crimson_stem[axis=y]']);
  });
  climb(m, rnd, changes);
  for (const [x, y, z, b] of changes) m.set(x, y, z, (b === RB || b === LAMP) && nearPart(m, x, y, z) ? 'red_concrete' : b);

  // Crystals: a crown around the portal, then smaller bursts where the infection reaches each building.
  for (const [x, z, d, len, r] of [
    [47, 57, [-0.35, 1, -0.3], 9, 1.6], [44, 62, [-0.5, 1, 0.1], 7, 1.3], [48, 66, [-0.3, 1, 0.45], 10, 1.7], [61, 66, [0.4, 1, 0.4], 8, 1.5], [62, 57, [0.35, 1, -0.35], 6, 1.3], [55, 68, [0.05, 1, 0.5], 6, 1.2],
    [20, 28, [0.45, 1, -0.1], 7, 1.3], // storage hall
    [31, 22, [-0.1, 1, 0.5], 6, 1.2], // smelter
    [55, 13, [-0.5, 1, 0.1], 6, 1.2], // greenhouse
  ]) crystal(m, rnd, x, 1, z, d, len, r);
}

// Walkway on both sides of the portal: a pressure plate on top of every lamp. Standing on a plate lights
// the lamp under it and the lamps touching that one, so the light follows you. No dust or repeaters.
const WALK = [[52, 57, 57, 60], [52, 57, 62, 64]];
/** Clear constant power from around the walkway, or its lamps would never turn off. Run before the lit-lamp check. */
export function clearWalkway(m) {
  for (const [x0, x1, z0, z1] of WALK) for (let x = x0 - 1; x <= x1 + 1; x++) for (let z = z0 - 1; z <= z1 + 1; z++) if (/redstone_(block|lamp)/.test(m.stateAt(x, 0, z))) m.set(x, 0, z, 'nether_wart_block');
}
export function lampWalkway(m) {
  for (const [x0, x1, z0, z1] of WALK) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    m.set(x, 0, z, 'redstone_lamp[lit=false]'); m.set(x, 1, z, 'polished_blackstone_pressure_plate[powered=false]');
  }
}
