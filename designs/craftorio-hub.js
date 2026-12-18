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
  tracks({ set });
}

// Each shop's output lane carries on across the upper floor and parks over the first copper chest of its row.
// The cart waits on an unpowered powered rail with a hopper under it; the button on the stop block sends it back.
export const TRACKS = {
  sawmill: { row: 'north', cells: path([1, -11], [18, -11], [18, -8], [16, -8]), stop: [15, -8] },
  stonemason: { row: 'middle', cells: path([18, 3], [18, 0], [16, 0]), stop: [15, 0] },
  redstone: { row: 'south', cells: path([10, 10], [18, 10], [18, 6], [16, 6]), stop: [15, 6] },
  compaction: { row: 'south', cells: path([-19, 9], [13, 9], [13, 7], [16, 7]), stop: [17, 7] },
};
const FROM = { sawmill: [1, -12], stonemason: [19, 3], redstone: [10, 11], compaction: [-20, 9] }; // last bridge rail
function path(...pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) { let [x, z] = out[out.length - 1]; const [X, Z] = pts[i]; while (x !== X || z !== Z) { x += Math.sign(X - x); z += Math.sign(Z - z); out.push([x, z]); } }
  return out;
}
function tracks({ set }) {
  const dir = ([x, z], [a, b]) => a > x ? 'east' : a < x ? 'west' : b > z ? 'south' : 'north';
  for (const [key, t] of Object.entries(TRACKS)) {
    let since = 3;
    t.cells.forEach((c, i) => {
      const [x, z] = c, end = i === t.cells.length - 1;
      const sides = new Set([dir(c, i ? t.cells[i - 1] : FROM[key]), dir(c, end ? t.stop : t.cells[i + 1])]);
      const shape = sides.has('east') && sides.has('west') ? 'east_west' : sides.has('north') && sides.has('south') ? 'north_south' : ['north', 'south'].find(s => sides.has(s)) + '_' + ['east', 'west'].find(s => sides.has(s));
      const straight = shape === 'east_west' || shape === 'north_south', left = t.cells.length - 1 - i;
      const boost = straight && left > 2 && (since >= 6 || (left <= 5 && since >= 3));
      if (end) {
        set(x, 8, z, `powered_rail[powered=false,shape=${shape},waterlogged=false]`);
        for (let y = 2; y <= 7; y++) set(x, y, z, hopper('down'));
      } else if (boost) { set(x, 7, z, 'redstone_block'); set(x, 8, z, `powered_rail[powered=true,shape=${shape},waterlogged=false]`); }
      else set(x, 8, z, `rail[shape=${shape},waterlogged=false]`);
      since = boost ? 0 : since + 1;
    });
    const [x, z] = t.stop;
    set(x, 8, z, 'polished_deepslate'); set(x, 9, z, 'stone_button[face=floor,facing=north,powered=false]');
  }
}
