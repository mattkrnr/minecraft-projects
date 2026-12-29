// Sorting Hub interior: copper golem sorters downstairs, unloading tracks upstairs.
//
// A golem gives up after ten chests, so the sorter is split into sealed bays of 8 item chests plus one
// overflow chest. Whatever a bay doesn't know goes in its overflow chest, and hoppers pass it to the next bay.
// Three rows of five bays run east to west. A row's last bay empties into a Misc barrel (golems ignore barrels).
//
// One bay, from x (east end) going west:
//   x        copper chest (pair), the golems' pickup, with glass over it
//   x-1..-4  aisle, 2 wide, with item chests 2 high on both sides (they face in; players open them from behind)
//   x-5      overflow chest (pair) at y=2, over a hopper
//   x-6      second hopper, under glass, feeding the next bay's copper chest
export const BAYS = 5, PITCH = 7, EAST = 16, PER_BAY = 8;
export const ROWS = [ // z of the north chest wall
  { key: 'north', z: -9 }, { key: 'middle', z: -2 }, { key: 'south', z: 5 },
];
const hopper = (f) => `hopper[enabled=true,facing=${f}]`;
const chest = (id, facing, type) => `${id}[facing=${facing},type=${type},waterlogged=false]`;
const HANGING = 'lantern[hanging=true,waterlogged=false]';

export function placeHub({ set, fill }) {
  for (const { z } of ROWS) for (let n = 0; n < BAYS; n++) {
    const x = EAST - n * PITCH, a = z + 1, b = z + 2; // a, b: the two aisle lanes
    // Solid side walls at the ends of the bay, with a copper cap.
    for (const w of [x, x - 5, x - 6]) for (const s of [z, z + 3]) { fill(w, 1, s, w, 2, s, 'polished_deepslate'); set(w, 3, s, 'waxed_cut_copper_slab[type=bottom,waterlogged=false]'); }
    // West-facing pairs along z would hide the join; both pairs face into the aisle they serve.
    set(x, 1, a, chest('waxed_copper_chest', 'west', 'right')); set(x, 1, b, chest('waxed_copper_chest', 'west', 'left'));
    set(x, 2, a, 'glass'); set(x, 2, b, 'glass');
    for (const e of [x - 1, x - 3]) for (const y of [1, 2]) {
      set(e, y, z, chest('chest', 'south', 'left')); set(e - 1, y, z, chest('chest', 'south', 'right'));
      set(e, y, z + 3, chest('chest', 'north', 'right')); set(e - 1, y, z + 3, chest('chest', 'north', 'left'));
    }
    set(x - 5, 1, a, hopper('west')); set(x - 5, 1, b, 'polished_deepslate');
    set(x - 5, 2, a, chest('chest', 'east', 'left')); set(x - 5, 2, b, chest('chest', 'east', 'right'));
    const last = n === BAYS - 1;
    set(x - 6, 1, a, last ? 'barrel[facing=up,open=false]' : hopper('west')); set(x - 6, 1, b, 'polished_deepslate');
    set(x - 6, 2, a, 'glass'); set(x - 6, 2, b, 'glass');
  }
  // Lights over the walkways and the bays.
  for (const z of [-11, -4, 3, 10]) for (const x of [-17, -13, -6, 5, 13]) if (Math.abs(x) < 17 || Math.abs(z) < 10) set(x, 6, z, HANGING);
  for (const { z } of ROWS) for (let n = 0; n < BAYS; n++) set(EAST - 3 - n * PITCH, 6, z + 1, HANGING);
  for (const x of [-18, -9, 0, 9, 18]) for (const z of [-9, -2, 5]) set(x, 13, z, HANGING);
}
