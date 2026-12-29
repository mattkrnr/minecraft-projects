// The second set of real farms for Craftorio with Farms: cobblestone, trees, kelp, drowned, witch, gold, bartering,
// blaze, and the item link between the two dimensions. Each is written in its own local coords and turned into place
// (`placed`). Every one ends in a hopper at y = 1 that pushes out of the farm, where its belt picks up.
import { hop, clock, placed, TOWER, flushTower } from './craftorio-machines.js';
import { placeKelpFloor } from './kelp-farm.js';

const DEEP = 'polished_deepslate', BARREL = 'barrel[facing=up,open=false]', SMOOTH = 'smooth_stone', GLASS = 'glass';
const water = (l) => `water[level=${l}]`, slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;
const rail = (s) => `rail[shape=${s},waterlogged=false]`, S = 'side';
const wire = (o) => `redstone_wire[${['east', 'north', 'south', 'west'].map(d => `${d}=${o[d] || 'none'}`).join(',')},power=0]`;
const rep = (f, delay = 1) => `repeater[delay=${delay},facing=${f},locked=false,powered=false]`;
const cmp = (f, mode = 'compare') => `comparator[facing=${f},mode=${mode},powered=false]`;

/** Hopper minecarts looping under a solid floor, two columns to a loop. They pick items up through the floor at y + 2 and
 *  unload into the row at z0 - 1, which runs east. */
export function underCarts({ set, fill }, x0, z0, loops, len, y) {
  for (let k = 0; k < loops * 2; k++) for (let i = 0; i < len; i++) {
    const x = x0 + k, east = k % 2 === 0, boost = i % 8 === 5 && i < len - 1;
    const s = i === 0 ? (east ? 'south_east' : 'south_west') : i === len - 1 ? (east ? 'north_east' : 'north_west') : 'north_south';
    set(x, y, z0 + i, boost ? 'redstone_block' : east && i < 3 ? hop('north') : SMOOTH);
    set(x, y + 1, z0 + i, boost ? 'powered_rail[powered=true,shape=north_south,waterlogged=false]' : rail(s));
  }
  fill(x0, y, z0 - 1, x0 + loops * 2 - 1, y, z0 - 1, hop('east'));
}

// ---------- cobblestone ----------
// 14 × 14. Lava runs one block toward water that has already dropped into a trench, so the water never reaches the
// lava and every block in the row comes back about two seconds after it's mined. The floor under the row is hoppers,
// which grab the drops before the lava returns. You stand on the walkway at z = 8 and mine along the row.
export function cobbleFarm({ set, fill }) {
  fill(0, 0, 0, 13, 0, 13, 'stone_bricks'); for (const k of [0, 13]) { fill(0, 0, k, 13, 0, k, 'cobblestone'); fill(k, 0, 0, k, 0, 13, 'cobblestone'); }
  fill(1, 1, 2, 12, 1, 9, 'stone_bricks'); fill(1, 2, 2, 12, 2, 9, 'stone_bricks'); fill(1, 3, 2, 12, 4, 3, 'stone_bricks'); fill(1, 3, 4, 1, 4, 5, GLASS); fill(12, 3, 4, 12, 4, 5, GLASS);
  fill(2, 3, 4, 11, 3, 4, GLASS); // a lid over the lava
  for (let x = 2; x <= 11; x++) {
    set(x, 2, 4, 'lava[level=0]'); set(x, 2, 5, 'cobblestone'); set(x, 1, 5, hop('west'));
    set(x, 1, 6, water(8)); set(x, 2, 6, water(1)); set(x, 2, 7, water(0)); set(x, 1, 7, 'stone_bricks');
  }
  set(1, 1, 5, hop('west')); set(0, 1, 5, hop('west'));
  for (const z of [10, 11]) fill(6, 1, z, 7, z === 10 ? 2 : 1, z, 'stone_bricks'); for (const x of [6, 7]) { set(x, 2, 11, 'stone_brick_stairs[facing=north,half=bottom,shape=straight,waterlogged=false]'); set(x, 1, 12, 'stone_brick_stairs[facing=north,half=bottom,shape=straight,waterlogged=false]'); }
  fill(1, 5, 2, 12, 5, 9, slab('cobblestone')); for (const x of [1, 12]) for (const z of [2, 9]) fill(x, 3, z, x, 4, z, DEEP);
  for (const x of [4, 9]) set(x, 4, 8, 'lantern[hanging=true,waterlogged=false]');
}

// ---------- trees ----------
// 26 × 26. Sixteen oaks on a dirt floor with hopper minecarts running under all of it, so whatever falls gets picked up.
export const TREE = { spots: [4, 10, 16, 22] };
export function treeFarm(t) {
  const { set, fill } = t;
  fill(0, 0, 0, 25, 0, 25, SMOOTH); fill(0, 1, 0, 25, 3, 25, 'oak_planks'); fill(1, 3, 2, 24, 3, 24, 'grass_block[snowy=false]');
  underCarts(t, 1, 2, 12, 23, 1); set(25, 1, 1, hop('north')); set(25, 1, 0, hop('north'));
  for (const k of [0, 25]) { fill(0, 4, k, 25, 5, k, GLASS); fill(k, 4, 0, k, 5, 25, GLASS); } fill(1, 4, 1, 24, 4, 1, slab('oak'));
  for (const x of TREE.spots) for (const z of TREE.spots) { set(x, 3, z, 'dirt'); set(x, 4, z, 'oak_sapling[stage=0]'); }
  for (const x of [1, 7, 13, 19, 24]) for (const z of [7, 13, 19, 24]) set(x, 4, z, 'lantern[hanging=false,waterlogged=false]');
  // Way in, from the far side.
  fill(12, 4, 25, 13, 5, 25, 'air'); for (let i = 0; i < 3; i++) for (const x of [12, 13]) { if (i < 2) fill(x, 1, 26 + i, x, 2 - i, 26 + i, 'oak_planks'); set(x, 3 - i, 26 + i, 'oak_stairs[facing=north,half=bottom,shape=straight,waterlogged=false]'); }
}

// ---------- kelp ----------
// Four floors of the XP farm's kelp tower (kelp-farm.js) over two smokers, so what leaves is dried kelp.
// Local x and z are the tower's own, moved so it stands at (0, 0). 9 wide, 21 long.
export function kelpFarm({ set, fill }) {
  fill(0, 0, 0, 14, 0, 22, 'prismarine_bricks'); for (const k of [0, 22]) fill(0, 0, k, 14, 0, k, 'dark_prismarine'); for (const k of [0, 14]) fill(k, 0, 0, k, 0, 22, 'dark_prismarine');
  // The tower is written with floor 1 at y = 13, z = -7, x = 1. Here floor 1 sits at y = 8.
  for (let f = 0; f < 4; f++) placeKelpFloor((x, y, z, b) => set(x + 1, y - 5, z + 12, b), f);
  // Under the shaft: a hopper for each smoker, a barrel of fuel beside each, and one way out.
  const x = 6, z = 12;
  set(x - 1, 6, z, GLASS); for (const a of [x, x + 1]) { set(a, 6, z - 1, GLASS); set(a, 6, z + 1, GLASS); } set(x + 2, 6, z, GLASS); set(x + 1, 7, z, GLASS);
  set(x, 6, z, hop('east')); set(x + 1, 6, z, hop('down'));
  for (const a of [x, x + 1]) { set(a, 5, z, hop('down')); set(a, 4, z, 'smoker[facing=south,lit=false]'); }
  for (const [a, f] of [[x - 1, 'east'], [x + 2, 'west']]) { set(a, 4, z, hop(f)); set(a, 5, z, BARREL); fill(a, 1, z, a, 3, z, 'dark_prismarine'); }
  set(x + 1, 3, z, hop('west')); set(x, 3, z, hop('down')); set(x, 2, z, hop('down')); for (let a = x; a >= 0; a--) set(a, 1, z, hop('west'));
  for (const [a, b] of [[2, 1], [10, 1], [2, 21], [10, 21]]) fill(a, 1, b, a, 7, b, 'dark_prismarine');
}

// ---------- drowned ----------
// The mob tower with a different bottom. Mobs land in water that carries them from both ends to a pit two blocks square
// and four deep, full of falling water. Zombies sink, stay under and turn into drowned after about 45 seconds. Copper
// only drops when a player does the killing, so there is a half-block gap at their feet for your sword, and a second
// one at the surface for what floats. No creeper can see you through either.
export function drownedTower(t, look) {
  const { set, fill } = t; flushTower(t, look);
  fill(10, 1, 1, 11, 7, 20, 'air'); fill(10, 1, 0, 11, 1, 0, 'stone_bricks'); fill(10, 1, 21, 11, 1, 21, 'stone_bricks');
  for (let y = 1; y <= 7; y++) { for (const x of [9, 12]) fill(x, y, 1, x, y, 20, y > 5 ? 'tinted_glass' : 'prismarine_bricks'); fill(10, y, 1, 11, y, 1, 'prismarine_bricks'); fill(10, y, 20, 11, y, 20, 'prismarine_bricks'); }
  fill(10, 2, 2, 11, 5, 19, 'prismarine_bricks');
  for (const [end, d] of [[2, 1], [19, -1]]) for (const x of [10, 11]) {
    set(x, 6, end, 'prismarine_bricks'); set(x, 7, end, water(0)); set(x, 7, end + d, water(1)); set(x, 6, end + d, water(8));
    for (let i = 2; i <= 7; i++) set(x, 6, end + i * d, water(i - 1));
  }
  for (const x of [10, 11]) for (const z of [10, 11]) { set(x, 6, z, water(7)); for (let y = 5; y >= 2; y--) set(x, y, z, water(8)); set(x, 1, z, hop('south')); }
  for (let z = 12; z <= 20; z++) { set(10, 1, z, hop('south')); set(11, 1, z, hop(z === 20 ? 'west' : 'south')); } set(10, 1, 21, hop('south'));
  // A lid closes over the pit with every beat of the tower's clock. What floats has its head in the way and suffocates.
  for (const [w, p, d, face] of [[9, 8, -1, 'east'], [12, 13, 1, 'west']]) for (const z of [10, 11]) {
    set(w, 7, z, SMOOTH); set(p, 7, z, `sticky_piston[extended=false,facing=${face}]`);
    set(p + d, 6, z, SMOOTH); set(p + d, 7, z, rep(d < 0 ? 'west' : 'east'));
    if (z === 11) { set(p + 2 * d, 6, z, SMOOTH); set(p + 2 * d, 7, z, wire({ north: S, [face]: S })); }
    else for (let x = p + 2 * d, k = 0; k < 6; x += d, k++) { set(x, 6, z, SMOOTH); set(x, 7, z, wire({ east: S, west: S, ...(k ? {} : { south: S }) })); }
  }
  // Your side: a gap at their feet on the west, and one at the surface on the east for spiders, up a ladder.
  for (const z of [10, 11]) set(9, 2, z, slab('prismarine_brick', 'top')); set(12, 6, 11, slab('prismarine_brick'));
  fill(13, 4, 11, 13, 4, 13, 'prismarine_bricks'); fill(13, 5, 10, 13, 6, 10, 'prismarine_bricks'); for (let y = 1; y <= 4; y++) set(13, y, 14, 'ladder[facing=south,waterlogged=false]'); fill(13, 1, 13, 13, 3, 13, DEEP);
}

// ---------- witch ----------
// 19 × 19, around the 7 × 9 box where a swamp hut lets witches spawn: x 6-12, z 5-13, y 2-8 here. Three floors inside
// the box, flushed like the mob towers (nothing moves on its own that far from you). At the west edge the witches drop
// into a slot full of open fence gates, which hold the water apart, and slide over ice into a wall of bubbles. It lifts them 33 blocks, a
// second row of gates lets them out, and the drop back down is more than their 26 health. Witches drink against fire,
// water and poison, but not against that.
export const WITCH = { box: { x: [6, 12], y: [2, 8], z: [5, 13] }, floors: [1, 4, 7], top: 33 };
export function witchFarm(t) {
  const { set, fill } = t, T = WITCH.top, WALL = 'spruce_planks', gate = 'spruce_fence_gate[facing=west,in_wall=false,open=true,powered=false]';
  fill(0, 0, 0, 18, 0, 18, 'mud_bricks'); for (const k of [0, 18]) { fill(0, 0, k, 18, 0, k, 'mangrove_planks'); fill(k, 0, 0, k, 0, 18, 'mangrove_planks'); }
  fill(5, 1, 4, 13, 10, 14, WALL); fill(6, 2, 5, 12, 9, 13, 'air'); for (const z of [4, 14]) for (const f of WITCH.floors) fill(6, f + 1, z, 12, f + 2, z, 'tinted_glass');
  fill(5, 1, 5, 5, 1, 13, 'packed_ice'); fill(5, 2, 5, 5, 9, 13, gate);
  for (const f of WITCH.floors) {
    fill(6, f, 5, 12, f, 13, WALL); 
    for (const z of [6, 9, 12]) set(13, f + 1, z, 'dispenser[facing=west,triggered=false]');
    for (let z = 5; z <= 13; z++) { set(14, f + 1, z, 'mangrove_planks'); set(14, f + 2, z, wire({ north: S, south: S })); }
  }
  // Clock and torch tower. The torches flip the pulse on the way up, which only shifts when a floor gets its turn.
  clock(placed(t, [17, 0, 2], 1)); for (let y = 1; y <= 9; y++) set(14, y, 4, y % 2 ? DEEP : `redstone_torch[lit=${y % 4 === 2}]`);
  // Bubbles, one block thick and nine wide.
  fill(3, 1, 4, 3, T + 3, 14, GLASS); fill(4, 1, 4, 4, T + 3, 4, GLASS); fill(4, 1, 14, 4, T + 3, 14, GLASS); fill(5, 11, 4, 5, T + 3, 14, GLASS); fill(4, 1, 5, 4, T, 13, 'bubble_column[drag=false]'); fill(4, 0, 5, 4, 0, 13, 'soul_sand');
  // Over the top, across the ice and down.
  fill(2, 1, 4, 2, T + 3, 4, GLASS); fill(2, 1, 14, 2, T + 3, 14, GLASS); fill(1, 1, 4, 1, T + 3, 14, GLASS); fill(2, 1, 5, 2, T + 3, 13, 'air');
  fill(3, T, 5, 3, T, 13, water(1)); fill(3, T + 1, 5, 3, T + 2, 13, 'air'); for (const y of [0, 1]) fill(2, T + y, 5, 2, T + y, 13, gate);
  for (let z = 5; z <= 13; z++) { set(2, 1, z, hop(z < 9 ? 'south' : z > 9 ? 'north' : 'west')); set(2, 2, z, 'soul_campfire[facing=north,lit=true,signal_fire=false,waterlogged=false]'); } set(1, 1, 9, hop('west')); set(0, 1, 9, hop('west'));
  // Witch's hat.
  fill(0, T + 4, 3, 6, T + 4, 15, 'purple_concrete'); fill(1, T + 5, 6, 5, T + 5, 12, 'purple_concrete'); fill(2, T + 6, 8, 4, T + 6, 10, 'purple_concrete'); fill(3, T + 7, 9, 3, T + 8, 9, 'purple_concrete');
  fill(5, 11, 3, 15, 11, 15, slab('mangrove'));
}

// ---------- gold ----------
// 30 × 30. Magma floors, where nothing but zombified piglins and magma cubes can stand up to spawn, with a pit in the
// middle of each. A turtle egg on a post in the pit draws the piglins (zombies can't leave one alone), and the open
// trapdoors around it look like floor to them. They fall 25 blocks. Nine of the nuggets they drop make an ingot in the
// crafter on the west side. You wait on the ground next door: far enough for spawns, near enough to keep it going.
export const GOLD = { floors: [39, 43, 47], c: 14, crafter: [18, 7, 13] };
export function goldFarm(t) {
  const { set, fill } = t, { floors, c } = GOLD, top = floors[floors.length - 1] + 4;
  for (const [x, z] of [[1, 1], [1, 27], [27, 1], [27, 27]]) fill(x, 0, z, x, top, z, 'polished_blackstone_bricks');
  for (const f of floors) {
    fill(1, f, 1, 27, f, 27, 'magma_block'); fill(c - 1, f, c - 1, c + 1, f, c + 1, 'air');
    for (let y = f + 1; y <= f + 3; y++) { fill(1, y, 0, 27, y, 0, 'polished_blackstone_bricks'); fill(1, y, 28, 27, y, 28, 'polished_blackstone_bricks'); fill(0, y, 1, 0, y, 27, 'polished_blackstone_bricks'); fill(28, y, 1, 28, y, 27, 'polished_blackstone_bricks'); }
    set(c, f, c, 'gold_block'); set(c, f + 1, c, 'turtle_egg[eggs=1,hatch=0]');
    for (const [dx, dz, face] of [[-1, -1, 'south'], [0, -1, 'south'], [1, -1, 'south'], [-1, 1, 'north'], [0, 1, 'north'], [1, 1, 'north'], [-1, 0, 'east'], [1, 0, 'west']]) set(c + dx, f, c + dz, `crimson_trapdoor[facing=${face},half=top,open=true,powered=false,waterlogged=false]`);
  }
  fill(1, top, 1, 27, top, 27, slab('polished_blackstone_brick'));
  // Kill floor up on a tower, so the ingots can run on to the bartering station from above.
  for (const x of [c - 2, c + 2]) for (const z of [c - 2, c + 2]) fill(x, 0, z, x, 18, z, 'polished_blackstone_bricks');
  for (let y = 13; y <= 18; y++) { fill(c - 2, y, c - 1, c - 2, y, c + 1, GLASS); fill(c + 2, y, c - 1, c + 2, y, c + 1, GLASS); fill(c - 1, y, c - 2, c + 1, y, c - 2, GLASS); fill(c - 1, y, c + 2, c + 1, y, c + 2, GLASS); }
  for (let x = c - 1; x <= c + 1; x++) for (let z = c - 1; z <= c + 1; z++) { set(x, 13, z, hop(z < c ? 'south' : z > c ? 'north' : 'east')); set(x, 14, z, 'soul_campfire[facing=north,lit=true,signal_fire=false,waterlogged=false]'); }
  return c;
}
