// XP Farms: smokers that bank kelp XP until you open them.
// The slices are copied from the designer's world download, "Kelp XP Machine" (video: youtube.com/watch?v=V9xB50PA8NA).
// Block states are a snapshot of a working machine, so a pasted copy starts mid-cycle.
// Two fixes, both found by running the slices on a 26.4.1 server:
// - Container-based: the far-left observer starts in the lower of its two spots. In the upper one, the slice empties
//   itself when it finishes instead of when you collect.
// - Hybrid: one empty column between the two groups. Side by side, a powered block in the last container-based slice
//   keeps a dropper in the first counter-based slice switched on, and that slice never stops.
import { Model } from '../model.js';
import { placeFuelLoop, placeKelpFloor, FLOORS } from './kelp-farm.js';

const KEY = {
  a: 'piston[extended=false,facing=east]',
  b: 'light_gray_concrete',
  c: 'observer[facing=up,powered=false]',
  d: 'dark_oak_trapdoor[facing=west,half=top,open=true,powered=false,waterlogged=false]',
  e: 'piston[extended=false,facing=west]',
  f: 'stone_slab[type=top,waterlogged=false]',
  g: 'observer[facing=down,powered=false]',
  h: 'comparator[facing=east,mode=compare,powered=true]',
  i: 'crafter[crafting=false,orientation=west_up,triggered=false]',
  j: 'dropper[facing=down,triggered=false]',
  k: 'comparator[facing=west,mode=compare,powered=false]',
  l: 'redstone_wire[east=side,north=side,power=7,south=side,west=side]',
  m: 'comparator[facing=east,mode=compare,powered=false]',
  n: 'dropper[facing=east,triggered=false]',
  o: 'hopper[enabled=true,facing=down]',
  p: 'sticky_piston[extended=false,facing=down]',
  q: 'crafter[crafting=false,orientation=down_west,triggered=false]',
  r: 'observer[facing=east,powered=false]',
  s: 'activator_rail[powered=false,shape=east_west,waterlogged=false]',
  t: 'waxed_oxidized_copper_bulb[lit=false,powered=false]',
  u: 'redstone_lamp[lit=false]',
  v: 'smoker[facing=west,lit=false]',
  w: 'hopper[enabled=true,facing=west]',
  x: 'spruce_trapdoor[facing=west,half=bottom,open=true,powered=true,waterlogged=false]',
  y: 'dropper[facing=west,triggered=false]',
  z: 'comparator[facing=west,mode=compare,powered=true]',
  A: 'observer[facing=west,powered=false]',
  B: 'waxed_copper_bulb[lit=false,powered=false]',
  C: 'hopper[enabled=true,facing=east]',
  D: 'composter[level=0]',
  E: 'waxed_copper_bulb[lit=true,powered=false]',
  F: 'note_block[instrument=bass,note=0,powered=false]',
  G: 'waxed_copper_bulb[lit=true,powered=true]',
  H: 'hopper[enabled=false,facing=down]',
  I: 'note_block[instrument=harp,note=0,powered=false]',
  J: 'note_block[instrument=basedrum,note=0,powered=true]',
};
// One slice is 8 wide (x) and 1 deep (z). Rows go bottom to top. `tiles` are [x, y, what's inside].
const SLICES = {
  container: {
    rows: ['abbbcd.e', 'b..f.gdc', 'c.bhibjk', '..lbmnof', 'p.gb.qrs', 'c.tkbokb', 'ubmbhvw.', '.....o..'],
    tiles: [
      [3, 2, {signal: 7}],
      [4, 2, {off: [0, 1, 2, 3, 4, 5, 6]}],
      [4, 6, {signal: 5}],
      [5, 6, {items: [[1, 'dried_kelp_block', 64]]}],
    ],
  },
  counter: {
    rows: ['...c....', '.ag.e...', '.c.bc...', 'xhnyzcAj', 'g..mBmCo', 'bf...njD', 'Ezbb.qrF', 'c.GzbHkb', 'ubmbhvw.', '.....o..'],
    tiles: [
      [1, 3, {signal: 14}],
      [2, 3, {items: [[0, 'dried_kelp', 63], [1, 'dried_kelp', 61], [2, 'dried_kelp', 64], [3, 'dried_kelp', 62], [4, 'dried_kelp', 64], [5, 'dried_kelp', 63], [6, 'dried_kelp', 62], [7, 'dried_kelp', 63], [8, 'dried_kelp', 45]]}],
      [3, 3, {items: [[0, 'dried_kelp', 10]]}],
      [4, 3, {signal: 1}],
      [1, 6, {signal: 15}],
      [5, 6, {items: [[0, 'dried_kelp', 1], [1, 'dried_kelp', 1], [2, 'dried_kelp', 1]]}],
      [3, 7, {signal: 15}],
      [4, 8, {signal: 5}],
      [5, 8, {items: [[1, 'dried_kelp_block', 64]]}],
      [6, 8, {items: [[1, 'dried_kelp_block', 51], [2, 'dried_kelp_block', 64], [3, 'dried_kelp_block', 64], [4, 'dried_kelp_block', 64]]}],
    ],
  },
  hybridCounter: {
    rows: ['...c....', '.ag.e...', '.c.bc...', 'xhnyzcjI', 'g..mBmob', 'bf...njc', 'Ezbb.qrJ', 'c.GzbHkb', 'ubmbhvw.', '.....o..'],
    tiles: [
      [1, 3, {signal: 14}],
      [2, 3, {items: [[0, 'dried_kelp', 63], [1, 'dried_kelp', 61], [2, 'dried_kelp', 64], [3, 'dried_kelp', 62], [4, 'dried_kelp', 64], [5, 'dried_kelp', 63], [6, 'dried_kelp', 62], [7, 'dried_kelp', 63], [8, 'dried_kelp', 45]]}],
      [3, 3, {items: [[0, 'dried_kelp', 10]]}],
      [4, 3, {signal: 1}],
      [1, 6, {signal: 15}],
      [5, 6, {items: [[0, 'dried_kelp', 1], [1, 'dried_kelp', 1], [2, 'dried_kelp', 1]]}],
      [3, 7, {signal: 15}],
      [4, 8, {signal: 5}],
      [5, 8, {items: [[1, 'dried_kelp_block', 64]]}],
      [6, 8, {items: [[1, 'dried_kelp_block', 51], [2, 'dried_kelp_block', 64], [3, 'dried_kelp_block', 64], [4, 'dried_kelp_block', 64]]}],
    ],
  },
};
const FRAME_X = 4; // the item frame shares the comparator's space, on the face of the block to its west

export const COUNTER_Z = 14; // the kelp tower stands over this slice, z 3 to 23
const HYBRID_Z = 27, CONTAINER_Z = 38;
const PARTS = [ // slice, z, y
  ['counter', 'counter', COUNTER_Z, 0],
  ...Array.from({ length: 6 }, (_, i) => ['hybrid', 'container', HYBRID_Z + i, 2]),
  ...Array.from({ length: 2 }, (_, i) => ['hybrid', 'hybridCounter', HYBRID_Z + 7 + i, 0]),
  ['container', 'container', CONTAINER_Z, 0],
];

export function buildXpFarms(M = Model) {
  const m = new M(10, 36, 39), tag = (t) => { m.tag = t; };
  tag('starter');
  const chest = 'chest[facing=south,type=single,waterlogged=false]';
  m.set(0, 0, 0, chest); m.set(1, 0, 0, 'hopper[enabled=true,facing=west]');
  m.set(2, 0, 0, 'stone'); m.set(2, 0, 1, 'lever[face=wall,facing=south,powered=false]');
  m.set(0, 1, 0, 'hopper[enabled=true,facing=east]'); m.set(1, 1, 0, 'smoker[facing=south,lit=false]');
  m.set(0, 2, 0, chest); m.set(1, 2, 0, 'hopper[enabled=true,facing=down]'); m.set(1, 3, 0, chest);
  for (const [part, slice, z, y0] of PARTS) {
    tag(part);
    SLICES[slice].rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') m.set(x, y + y0, z, KEY[c]); }));
  }
  tag('kelp'); const put = (x, y, z, b) => m.set(x, y, z + COUNTER_Z, b);
  placeFuelLoop(put); for (let f = 0; f < FLOORS; f++) placeKelpFloor(put, f);
  return m;
}
/** Is this cell part of the counter-based slice under the kelp tower? */
export const inCounterSlice = (x, y, z) => z === COUNTER_Z && (SLICES.counter.rows[y]?.[x] || '.') !== '.';

/** Things a block list can't hold: what's inside containers, crafter slots that are turned off, and item frames. */
export function extras() {
  const out = [];
  for (const [, slice, z, y0] of PARTS) {
    const { rows, tiles } = SLICES[slice];
    for (const [x, y, t] of tiles) out.push({ x, y: y + y0, z, block: KEY[rows[y][x]].replace(/\[.*/, ''), ...t });
    out.push({ x: FRAME_X, y: rows.length - 2 + y0, z, block: 'comparator', frame: 'east' });
  }
  return out;
}

const GROUP = 'XP farms';
export const pieces = () => [
  { key: 'starter', name: 'Starter smoker', group: GROUP, note: 'Day one. No Nether materials' },
  { key: 'counter', name: 'Counter-based slice', group: GROUP, note: 'One slice, after your first Nether trip' },
  { key: 'kelp', name: 'Kelp farm', group: GROUP, note: 'Feeds one counter-based slice and returns its fuel', bus: ['counter'], busName: 'the slice it sits on', busFile: 'with slice' },
  { key: 'hybrid', name: 'Modified hybrid (8 slices)', group: GROUP, note: 'The one the designer recommends' },
  { key: 'container', name: 'Container-based slice', group: GROUP, note: 'Designer doesn’t recommend a setup made only of these' },
];

const FRAME = 'Check for the empty item frame: it goes on the smoker side of the block between the two top comparators.';
const COUNTER = 'Put 557 dried kelp (8 stacks + 45) in the left of the two droppers that face each other.';
const BULBS = 'Pasted in creative, the bulbs are already set. Built by hand: power the far-left copper bulb with a redstone block, then take it away. Repeat until that bulb and the upper middle one both stay lit.';
const LATCH = 'Built by hand: the observer between the two bottom pistons must sit right against the left piston, facing down. If it has moved, break it and put it back before you set the bulbs.';
const FUEL = 'Keep dried kelp blocks in the fuel hopper. One charge burns about 505.';
const CRAFTER = 'In the upper-left crafter, turn off the first 7 of the 9 slots. Leave the last 2 on.';
export const places = () => [
  { name: 'Starter smoker', kind: 'spot', lo: [0, 0, 0], hi: [2, 3, 1], text: 'Kelp or other food goes in the top chest, fuel in the left chest. Flip the lever to lock the bottom hopper, then take one cooked item out by hand to collect the XP.' },
  { name: 'Counter-based slice', works: true, tested: true, lo: [0, 0, COUNTER_Z], hi: [7, 9, COUNTER_Z], text: 'One smoker. Kelp goes in the top hopper and dried kelp blocks in the one beside the smoker.',
    setup: [LATCH, COUNTER, BULBS, FUEL, FRAME, 'The first run only smelts 64. After that, each charge takes about 14 hours and holds about 1,009 XP.'] },
  { name: 'Kelp farm with slice', works: true, tested: true, lo: [0, 0, COUNTER_Z - 11], hi: [9, 35, COUNTER_Z + 9], text: '120 kelp on 4 floors, feeding one slice nonstop. Kelp drops down the shaft into the slice, and the dried kelp blocks ride a bubble column back up as fuel. Extra blocks go in the chest.',
    setup: ['Pasted in creative: it starts on its own at the next sunrise or sunset.', 'Leave open sky above the four daylight detectors.', 'Built by hand: follow phase 3 in the Guide tab.'] },
  { name: 'Modified hybrid', works: true, tested: true, lo: [0, 0, HYBRID_Z], hi: [7, 9, HYBRID_Z + 8], text: 'Six container-based slices and two counter-based ones, with an empty column between the groups. Keep that gap, or the counter slice next to it never stops.',
    setup: ['In all 8 slices: ' + FRAME[0].toLowerCase() + FRAME.slice(1), 'Container slices: ' + CRAFTER[0].toLowerCase() + CRAFTER.slice(1), 'Counter slices: ' + COUNTER[0].toLowerCase() + COUNTER.slice(1), 'Pasted in creative: that’s all, just keep kelp and fuel coming. Built by hand: do the reset steps in the Guide tab first.'] },
  { name: 'Container-based slice', works: true, tested: true, lo: [0, 0, CONTAINER_Z], hi: [7, 7, CONTAINER_Z], text: 'A spare slice for making the hybrid longer. The designer’s sign says not to use a setup made only of these.',
    setup: [CRAFTER, FUEL, FRAME, 'Pasted in creative: ready to go. Built by hand: do the reset steps in the Guide tab first.'] },
];
