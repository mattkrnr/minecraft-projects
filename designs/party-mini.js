// Minecraft Party Mini: a small board game that runs itself.
// Phase 1 is one lane: press Roll, and the cart moves 1 to 4 spaces and stops. Phase 2 is the coin bank, party-mini-bank.js.
//
// How it works:
// - Every space has a "stop" rail: a powered rail on a slope. Off, it holds the cart. A short pulse to every stop at
//   once lets the cart go, and the pulse is over before the cart reaches the next stop. So one pulse = one space.
// - A roll sends 4 pulses down a line. Pulse 1 is dropped by one coin flip, pulses 2 and 3 by another, and pulse 4
//   always goes: 1 + (0 or 1) + (0 or 2) = an even 1 to 4.
// - A coin flip is a dropper holding one stackable and one unstackable item. The hopper reads 1 or 3 depending on which.
// - A latch blocks the button until the roll is over.
import { Model } from '../model.js';
import { placeBank, bankExtras, BANK } from './party-mini-bank.js';

export const RING = 10, SPACES = 8;
const LX = 12, LZ = 20;                       // lane corner in the build
const FLOOR = 'smooth_stone', BASE = 'polished_andesite', RAISED = 'gray_concrete';
const COLORS = ['white', 'lime', 'red', 'yellow', 'lime', 'light_blue', 'red', 'purple'].map(c => `${c}_concrete`);
const dust = 'redstone_wire', OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const rep = (out, delay = 1) => `repeater[delay=${delay},facing=${OPP[out]},locked=false,powered=false]`;
const cmp = (out, mode) => `comparator[facing=${OPP[out]},mode=${mode},powered=false]`;
const DIR = { east: [1, 0], south: [0, 1], west: [-1, 0], north: [0, -1] };

// The ring, clockwise from its top left corner. Each side holds two spaces, 5 rails each.
const SIDES = [['east', 0, 0], ['south', RING, 0], ['west', RING, RING], ['north', 0, RING]];
const RIGHT = { east: 'south', south: 'west', west: 'north', north: 'east' }; // the inside of the ring
/** A cell on side s: `a` rails along from its corner, `d` cells toward the inside. */
function at(s, a, d) {
  const [dir, x, z] = SIDES[s], [ax, az] = DIR[dir], [ix, iz] = DIR[RIGHT[dir]];
  return [LX + x + ax * a + ix * d, LZ + z + az * a + iz * d];
}
/** Where space n's cart stops (0 to 7). */
export const stopAt = (n) => { const [x, z] = at(n >> 1, n % 2 ? 7 : 2, 0); return [x, 2, z]; };

function lane(put) {
  for (let s = 0; s < 4; s++) {
    const [dir] = SIDES[s], back = OPP[dir], ax = dir === 'east' || dir === 'west' ? 'east_west' : 'north_south', inside = RIGHT[dir], outside = OPP[inside];
    const P = (a, d, y, b) => { const [x, z] = at(s, a, d); put(x, y, z, b); };
    const prev = SIDES[(s + 3) % 4][0]; // the corner joins the side before it to this one
    P(0, 0, 1, BASE); P(0, 0, 2, RAISED); P(0, 0, 3, `rail[shape=${[OPP[prev], dir].sort((a, b) => 'nsew'.indexOf(a[0]) - 'nsew'.indexOf(b[0])).join('_')},waterlogged=false]`);
    const high = (a) => { P(a, 0, 1, BASE); P(a, 0, 2, RAISED); P(a, 0, 3, `rail[shape=${ax},waterlogged=false]`); };
    high(1); high(5); high(6);
    for (const [k, a] of [[0, 2], [1, 7]]) {
      const n = s * 2 + k;
      P(a, 0, 1, COLORS[n]); P(a, 0, 2, `powered_rail[powered=false,shape=ascending_${back},waterlogged=false]`);
      P(a + 1, 0, 1, BASE); P(a + 1, 0, 2, `rail[shape=${ax},waterlogged=false]`);
      P(a + 2, 0, 1, 'redstone_block'); P(a + 2, 0, 2, `powered_rail[powered=true,shape=ascending_${dir},waterlogged=false]`);
      // Tripwire over the stop: lights the space's lamp while a cart is there.
      const wire = ax === 'east_west' ? 'east=false,north=true,south=true,west=false' : 'east=true,north=false,south=false,west=true';
      P(a, 0, 3, `tripwire[attached=true,disarmed=false,${wire},powered=false]`);
      P(a, 1, 3, `tripwire_hook[attached=true,facing=${outside},powered=false]`); P(a, 2, 3, RAISED);
      P(a, -1, 3, `tripwire_hook[attached=true,facing=${inside},powered=false]`); P(a, -2, 3, 'redstone_lamp[lit=false]');
      // Step line branch, and a Roll button a rider can reach from the cart.
      P(a, 1, 1, dust);
      P(a + 1, -2, 2, COLORS[n]); P(a + 1, -1, 2, `stone_button[face=wall,facing=${inside},powered=false]`);
    }
  }
  // Step line: a loop of dust just inside the ring.
  for (let i = 2; i < RING - 2; i++) for (let s = 0; s < 4; s++) { const [x, z] = at(s, i, 2); put(x, 1, z, dust); }
  // Roll line: collects every button, one way around the outside.
  const path = [], go = (x, z) => path.push([LX + x, LZ + z]);
  for (let x = 8; x < 12; x++) go(x, -2);
  for (let z = -2; z < 12; z++) go(12, z);
  for (let x = 12; x > -2; x--) go(x, 12);
  for (let z = 12; z > -2; z--) go(-2, z);
  for (let x = -2; x > -10; x--) go(x, -2);
  for (let z = -2; z > -13; z--) go(-10, z);
  go(-10, -13); go(-9, -13); go(-8, -13);
  const posts = new Set(); for (let s = 0; s < 4; s++) for (const a of [3, 8]) posts.add(String(at(s, a, -2)));
  posts.add(String([LX - 10, LZ - 8])); // under the console button
  let run = 0;
  path.forEach(([x, z], i) => {
    const p = path[i - 1], n = path[i + 1], straight = p && n && (p[0] === n[0] || p[1] === n[1]);
    if (++run > 9 && straight && !posts.has(String([x, z])) && !(x === LX - 2 && z === LZ - 2)) {
      const out = Object.keys(DIR).find(d => DIR[d][0] === n[0] - x && DIR[d][1] === n[1] - z); put(x, 1, z, rep(out)); run = 0;
    } else put(x, 1, z, dust);
  });
  for (let x = -1; x <= 3; x++) put(LX + x, 1, LZ - 2, dust);
}

function roller(put0) {
  const put = (x, y, z, b) => put0(x + LX - 4, y, z + LZ - 13, b);
  const line = (x1, x2, z, y = 1) => { for (let x = x1; x <= x2; x++) put(x, y, z, dust); };
  // Gate: lets a press through only when no roll is running.
  put(-3, 1, 0, rep('east')); put(-2, 1, 0, cmp('east', 'subtract')); put(-1, 1, 0, dust);
  // Latch. Lit side = busy.
  put(-1, 1, -1, rep('north')); put(-1, 1, -2, BASE); put(-1, 1, -3, 'redstone_wall_torch[facing=north,lit=true]');
  put(-1, 1, -4, 'redstone_wire[power=15]'); put(-1, 1, -5, BASE); put(-2, 1, -5, 'redstone_wall_torch[facing=west,lit=false]');
  for (let z = -5; z <= -1; z++) put(-3, 1, z, dust);
  put(-2, 1, -2, rep('east'));
  // The busy line also comes down to the gate, through a repeater: anything under full strength lets presses leak past.
  put(-4, 1, 2, BASE); put(-4, 2, 2, dust); put(-3, 1, 2, dust); put(-2, 1, 2, dust); put(-2, 1, 1, rep('north'));
  // Pulse line: four taps, 24 ticks apart, then the reset.
  for (const [x, tap] of [[0], [1], [2], [3, 1], [4], [5], [6], [7, 1], [8], [9], [10], [11, 1], [12], [13], [14], [15, 1], [16], [17], [18], [19, 1]]) put(x, 1, 0, tap ? dust : rep('east', 4));
  for (let z = -5; z <= -1; z++) put(19, 1, z, dust);
  line(1, 18, -5); put(10, 1, -5, rep('west')); put(0, 1, -5, rep('west'));
  for (const x of [3, 7, 11, 15]) put(x, 1, 1, rep('south', x === 15 ? 3 : 1)); // the last one waits as long as the coin-flip gates do
  put(3, 1, 2, dust); put(3, 1, 3, dust); line(7, 11, 2); put(11, 1, 3, dust);
  for (let z = 2; z <= 5; z++) put(15, 1, z, dust);
  // Two coin flips, each blocking its pulses when it comes up unstackable.
  for (const g of [3, 11]) {
    put(g - 6, 1, 4, 'dropper[facing=east,triggered=false]'); put(g - 5, 1, 4, 'hopper[enabled=true,facing=west]');
    put(g - 5, 2, 4, 'glass'); put(g - 4, 1, 4, cmp('east', 'compare')); put(g - 3, 1, 4, dust); put(g - 2, 1, 4, dust); put(g - 1, 1, 4, rep('east'));
    put(g, 1, 4, cmp('south', 'subtract')); put(g, 1, 5, rep('south')); put(g - 6, 1, 3, rep('south'));
  }
  line(3, 15, 6);
  // Busy line, overhead: fires both droppers and locks their hoppers until the roll is over. Each dropper is fed by a
  // repeater, never by dust: with dust, a dropper can miss the power going off and then stop flipping for good.
  put(-4, 1, -3, BASE); put(-4, 2, -3, dust);
  for (let z = -3; z <= 3; z++) { put(-5, 2, z, BASE); put(-5, 3, z, z === 1 ? rep('south') : dust); }
  for (let x = -4; x <= 5; x++) { put(x, 2, 3, BASE); put(x, 3, 3, x === 0 ? rep('east') : dust); }
  put(5, 1, 2, BASE); put(5, 2, 2, dust);
  // Out to the lane, through the block under the rail.
  // The comparator and its 4-tick repeater cut every pulse short, so the rails are off before the cart arrives.
  put(9, 1, 7, rep('south')); line(9, 11, 8); put(11, 1, 9, dust); put(10, 1, 9, rep('west', 4)); put(9, 1, 9, cmp('south', 'subtract'));
  put(9, 1, 10, rep('south')); put(9, 1, 11, dust); put(9, 1, 12, dust); put(9, 1, 14, rep('south'));
  // Console: the same Roll button for playing from outside the board.
  put(-6, 2, 5, 'white_concrete'); put(-7, 2, 5, 'stone_button[face=wall,facing=west,powered=false]');
}

// Everything that isn't redstone: a lawn over the wiring, a striped tent over the roller, and a star in the middle.
// It only fills empty cells, so it can't break the machine.
function dress(m) {
  const deco = (x, y, z, b) => { if (!m.get(x, y, z)) m.set(x, y, z, b); };
  const X1 = 1, X2 = 27, Z1 = 18, Z2 = 35;
  // Space pads, then the lawn around them.
  for (let n = 0; n < SPACES; n++) for (let a = -1; a <= 1; a++) for (const d of [-2, -3]) { const [x, z] = at(n >> 1, (n % 2 ? 7 : 2) + a, d); deco(x, 2, z, COLORS[n]); }
  for (let x = X1; x <= X2; x++) for (let z = Z1; z <= Z2; z++) {
    const edge = x === X1 || x === X2 || z === Z2;
    // The Roll buttons sit in pockets at this height; they're already placed, so they stay open.
    deco(x, 2, z, edge ? 'spruce_planks' : 'grass_block[snowy=false]'); if (edge) deco(x, 1, z, 'spruce_planks');
  }
  for (const [x, z] of [[X1, Z2], [X2, Z2], [X2, Z1], [X1, Z1]]) { deco(x, 3, z, 'spruce_fence'); deco(x, 4, z, 'lantern[hanging=false,waterlogged=false]'); }
  // The star, where the winner's 10 coins go.
  const cx = LX + 5, cz = LZ + 5, G = 'gold_block';
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) deco(cx + x, 3, cz + z, x || z ? 'smooth_quartz_slab[type=bottom,waterlogged=false]' : 'smooth_quartz');
  for (const [dx, y] of [[-1, 4], [1, 4], [0, 5], [-1, 5], [1, 5], [-2, 6], [-1, 6], [1, 6], [2, 6], [0, 7], [0, 8]]) deco(cx + dx, y, cz, G);
  deco(cx, 4, cz, 'smooth_quartz'); deco(cx, 6, cz, 'glowstone');
  // Tent.
  const stripe = (x) => (x % 4 < 2 ? 'red_wool' : 'white_wool');
  for (let x = 2; x <= 28; x++) {
    for (let y = 1; y <= 3; y++) { deco(x, y, 0, stripe(x)); if (y > 1 || x !== LX + 5) deco(x, y, 17, stripe(x)); }
    for (let z = 0; z <= 17; z++) { const h = Math.min(z, 17 - z, 6); if (z % 17 === 0 || h >= 0) deco(x, 4 + (h >> 1), z, stripe(x)); if (h && !(h & 1)) deco(x, 3 + (h >> 1), z, stripe(x)); }
  }
  for (let z = 0; z <= 17; z++) {
    deco(1, 1, z, 'spruce_planks'); for (let y = 1; y <= 3; y++) deco(28, y, z, 'red_wool');
    for (let y = 2; y <= 3 + (Math.min(z, 17 - z, 6) >> 1); y++) { deco(2, y, z, 'red_wool'); if (y > 3) deco(28, y, z, 'red_wool'); }
  }
}

const BANK_X = 32; // the coin bank stands beside the lane
export function buildPartyMini(M = Model) {
  const m = new M(BANK_X + BANK[0], 9, BANK[2]), put = (x, y, z, b) => m.set(x, y, z, b);
  m.fill(0, 0, 0, 28, 0, 36, FLOOR); m.fill(BANK_X, 0, 0, BANK_X + BANK[0] - 1, 0, BANK[2] - 1, FLOOR);
  lane(put); roller(put); dress(m);
  placeBank((x, y, z, b) => put(x + BANK_X, y, z, b));
  return m;
}
export const DROPPERS = [3, 11].map(g => [g - 6 + LX - 4, 1, 4 + LZ - 13]);
export const CONSOLE = [-7 + LX - 4, 2, 5 + LZ - 13];
/** What's in the droppers: one stackable and one unstackable item each. */
export const extras = () => DROPPERS.map(([x, y, z]) => ({ x, y, z, block: 'dropper', items: [[0, 'cobblestone', 1], [1, 'wooden_sword', 1]] })).concat(bankExtras().map(e => ({ ...e, x: e.x + BANK_X })));

const CART = 'Put a minecart on any sloped rail with a tripwire over it. Its lamp turns on.';
const FILL = 'Built by hand: put 1 cobblestone and 1 wooden sword in each of the 2 droppers. Pasted in creative, they’re already there.';
export const places = () => [
  { name: 'One-lane test', works: true, tested: true, lo: [0, 0, 0], hi: [28, 8, 36], text: 'One lane with 8 spaces. Press any Roll button and the cart moves 1 to 4 spaces by itself, about 6 seconds a roll. Extra presses do nothing until the roll is over.',
    setup: [CART, FILL, 'Riding version: sit in the cart and press the button next to your space.', 'Console version: leave the cart empty and press the button on the white block.'] },
  { name: 'Coin bank test', works: true, tested: true, lo: [BANK_X, 0, 0], hi: [BANK_X + BANK[0] - 1, 3, BANK[2] - 1], text: 'One player’s coins and stars, with test buttons: green +3, yellow +10, red −3, purple −10, white buys a star for 10. It isn’t connected to the board yet.',
    setup: ['Pasted in creative: check that the decorated pot has 5 gold nuggets, the dropper facing it has 45, and the hopper under it has 1.', 'Built by hand: put those in yourself, plus 4 wooden swords in the dropper by the white button. Those are the stars.', 'Press one button at a time and let it finish: about 2 seconds for 3 coins, 6 for 10.', 'Coin lamps turn on at 1, 5, 10, 14, 19, 23, 28, 32, 37, 42 and 46 coins. Three lamps means you can buy a star. Star lamps are in the floor.'] },
  { name: 'Board', kind: 'spot', lo: [LX - 2, 0, LZ - 2], hi: [LX + 12, 3, LZ + 12], text: 'Each colored block is a space, with a lamp and a Roll button beside it. The colors are placeholders; spaces don’t pay out yet.' },
  { name: 'Console button', kind: 'spot', lo: [CONSOLE[0], 0, CONSOLE[2] - 1], hi: [CONSOLE[0] + 2, 3, CONSOLE[2] + 1], text: 'The Roll button for playing from outside the board.' },
  { name: 'Coin flips', kind: 'spot', lo: [DROPPERS[0][0] - 1, 0, DROPPERS[0][2] - 2], hi: [DROPPERS[1][0] + 7, 3, DROPPERS[1][2] + 2], text: 'Two droppers decide the roll. The left one is worth 0 or 1 extra spaces, the right one 0 or 2, so 1 to 4 are equally likely.' },
];
