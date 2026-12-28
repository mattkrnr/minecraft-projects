// Kelp farm that sits on top of one counter-based XP slice (designs/xp-farms.js) and feeds it.
// Coordinates here are the slice's own: x 0-7, y 0-9, z 0. The farm drops kelp into the slice's top hopper at (5, 9, 0).
export const FLOORS = 4, PITCH = 6, PLANTS = 30; // PLANTS per floor
const BASE = 13, OX = 1, OZ = -7; // where floor 1 starts
export const FARM_BOX = { lo: [1, 9, -11], hi: [9, BASE + FLOORS * PITCH - 2, 9] };
const WALL = 'cobblestone', GLASS = 'glass', SRC = 'water[level=0]';

/** Fuel return: catches the dried kelp blocks, sends them up a bubble column, fills the fuel hopper, and stores the rest. */
export function placeFuelLoop(set) {
  const done = new Set(), put = (x, y, z, b) => { done.add(`${x},${y},${z}`); set(x, y, z, b); };
  put(7, 2, 0, 'hopper[enabled=true,facing=west]'); put(6, 2, 0, 'hopper[enabled=true,facing=south]'); put(6, 2, 1, 'hopper[enabled=true,facing=down]');
  put(6, 1, 1, 'dropper[facing=south,triggered=false]'); put(7, 1, 1, 'observer[facing=east,powered=false]');
  put(7, 2, 1, 'comparator[facing=west,mode=compare,powered=false]'); put(8, 2, 1, 'light_gray_concrete');
  put(8, 1, 1, 'note_block[instrument=harp,note=0,powered=false]');
  put(6, 0, 2, 'soul_sand');
  const water = [];
  for (let y = 1; y <= 10; y++) { put(6, y, 2, 'bubble_column[drag=false]'); water.push([6, y, 2]); }
  put(6, 10, 1, 'water[level=1]'); put(6, 10, 0, 'water[level=2]'); put(7, 10, 0, 'water[level=3]');
  water.push([6, 10, 1], [6, 10, 0], [7, 10, 0]);
  put(6, 9, 0, 'hopper[enabled=true,facing=down]'); put(7, 9, 0, 'hopper[enabled=true,facing=down]');
  put(7, 8, 0, 'chest[facing=north,type=right,waterlogged=false]'); put(8, 8, 0, 'chest[facing=north,type=left,waterlogged=false]');
  put(5, 10, 0, 'hopper[enabled=true,facing=down]'); // bottom of the kelp shaft
  const glass = (x, y, z) => { if (!done.has(`${x},${y},${z}`)) put(x, y, z, GLASS); };
  for (const [x, y, z] of water) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) glass(x + dx, y, z + dz);
  glass(6, 9, 1); for (const [x, z] of [[6, 2], [6, 1], [6, 0], [7, 0]]) glass(x, 11, z);
  for (const [x, z] of [[4, 0], [5, 1], [5, -1]]) glass(x, 11, z); // shaft
}

/** The kelp tower: floors 0 to n-1, each with two rows of 15 kelp. */
export function placeKelpFloor(set, f) {
  const Y = BASE + f * PITCH, at = (x, y, z, b) => set(x + OX, y + Y, z + OZ, b);
  const dust = (x, z, n, s, e, w) => at(x, 2, z, `redstone_wire[east=${e},north=${n},power=0,south=${s},west=${w}]`);
  for (let z = 0; z < 15; z++) {
    for (const [kx, px, lx, lane, dir] of [[2, 1, 3, 0, 'east'], [6, 7, 5, 8, 'west']]) {
      at(kx, -1, z, WALL); at(kx, 0, z, 'kelp[age=0]'); for (let y = 1; y <= 4; y++) at(kx, y, z, SRC);
      at(px, 0, z, WALL); at(px, 1, z, `piston[extended=false,facing=${dir}]`); for (let y = 2; y <= 4; y++) at(px, y, z, WALL);
      for (let y = 0; y <= 3; y++) at(lx, y, z, WALL); at(lx, 4, z, 'water[level=1]');
      at(lane, 1, z, WALL); dust(lane, z, 'side', 'side', 'none', 'none');
    }
    at(4, 4, z, 'oak_fence_gate[facing=north,in_wall=false,open=true,powered=false]');
    if (z !== 7) { at(4, 2, z, WALL); at(4, 3, z, `water[level=${z < 7 ? z + 1 : 15 - z}]`); }
  }
  for (const z of [-1, 15]) { // end walls, with the channel's two water sources inside them
    for (const x of [2, 6]) for (let y = 0; y <= 4; y++) at(x, y, z, WALL);
    for (const x of [3, 5]) { at(x, 3, z, WALL); at(x, 4, z, WALL); }
    at(4, 2, z, WALL); at(4, 3, z, SRC); at(4, 4, z, WALL); at(4, 3, z < 0 ? -2 : 16, WALL);
  }
  for (const z of [6, 8]) { at(4, -1, z, WALL); at(4, 0, z, WALL); at(4, 1, z, WALL); } // shaft walls
  at(3, -1, 7, WALL); at(5, -1, 7, WALL);
  // Harvest timer: an observer on a daylight detector pulses every piston around sunrise and sunset.
  for (let x = 0; x <= 8; x++) { at(x, 1, -2, WALL); dust(x, -2, 'none', x % 8 ? 'none' : 'side', x < 8 ? 'side' : 'none', x > 0 ? 'side' : 'none'); }
  for (const x of [0, 8]) { at(x, 1, -1, WALL); at(x, 2, -1, 'repeater[delay=1,facing=north,locked=false,powered=false]'); }
  const dx = [1, 3, 5, 7][f % 4]; // staggered, so every detector sees the sky
  at(dx, 2, -3, 'observer[facing=north,powered=false]'); at(dx, 2, -4, 'daylight_detector[inverted=false,power=0]');
}
