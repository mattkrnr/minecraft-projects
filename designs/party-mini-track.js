// Minecraft Party Mini: the four-lane board and the one machine that rolls for everybody.
//
// Track: each lane is its own narrow loop of 8 spaces, out and back, so the lanes are identical and sit side by side.
// - Every space has a "stop" rail: a powered rail on a slope. Off, it holds the cart. A short pulse to a lane's stops
//   lets its cart go, and is over before the cart reaches the next one. One pulse = one space.
// Machine: nothing moves until all four players have pressed Roll.
// - Each lane has a latch that remembers its press. When all four are set, one shared repeater line sends 4 pulses.
// - Each lane flips two coins (a dropper with one stackable and one unstackable item; its hopper reads 1 or 3). One coin
//   can block pulses 1 and 2, the other pulse 3, and pulse 4 always goes: an even 1 to 4, different for every lane.
// - The end of the line clears the latches for the next round.
// Shared lines run left to right at height 3, over each lane's own wiring at height 1, and step down where they're needed.
export const LANES = 4, PITCH = 12, SPACES = 8;
export const TRACK = [68, 9, 70];
const OX = 18, OZ = 43;                        // lane 0's left edge, and the back row of rails
const BASE = 'polished_andesite', RAISED = 'gray_concrete', dust = 'redstone_wire', LAMP = 'redstone_lamp[lit=false]';
export const PLAYER = ['red', 'blue', 'lime', 'yellow'];
// Start (star), green, lucky, red, green, candy, unlucky, red.
export const SPACE_COLORS = ['white', 'lime', 'yellow', 'red', 'lime', 'light_blue', 'black', 'red'];
const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const rep = (out, delay = 1, on = false) => `repeater[delay=${delay},facing=${OPP[out]},locked=false,powered=${on}]`;
const lit = (n) => `redstone_wire[power=${n}]`;
const cmp = (out, mode) => `comparator[facing=${OPP[out]},mode=${mode},powered=false]`;
const wtorch = (f, lit) => `redstone_wall_torch[facing=${f},lit=${lit}]`;
const rail = (s) => `rail[shape=${s},waterlogged=false]`, power = (s, on) => `powered_rail[powered=${on},shape=${s},waterlogged=false]`;
const END = 19;                                // the front row of rails
const OUT = [1, 6, 11, 16], BACK = [18, 13, 8, 3]; // where carts stop on the way out (x 2) and back (x 6)
const spaceAt = (n) => (n < 4 ? [2, OUT[n]] : [6, BACK[n - 4]]);
export const stopAt = (lane, n) => { const [x, z] = spaceAt(n); return [OX + lane * PITCH + x, 2, OZ + z]; };
export const consoleAt = (lane) => [OX + lane * PITCH + 4, 2, OZ + END + 3];
export const flipsAt = (lane) => [-16, -7].map(z => [OX + lane * PITCH + 2, 1, OZ + z]); // [worth 1, worth 2]
export const allReady = [OX - 6, 3, OZ - 37];

function lane(put, k) {
  const p = (x, y, z, b) => put(k * PITCH + x, y, z, b);
  const high = (x, z, shape) => { p(x, 1, z, BASE); p(x, 2, z, RAISED); p(x, 3, z, rail(shape)); };
  high(2, 0, 'south_east'); high(6, 0, 'south_west'); high(2, END, 'north_east'); high(6, END, 'north_west');
  for (const z of [0, END]) { high(3, z, 'east_west'); high(5, z, 'east_west'); p(4, 1, z, BASE); p(4, 2, z, 'redstone_block'); p(4, 3, z, power('east_west', true)); }
  for (const [x, stops, dz] of [[2, OUT, 1], [6, BACK, -1]]) {
    const ahead = dz > 0 ? 'south' : 'north', side = x === 2 ? -1 : 1, outer = x + side * 2, inner = side < 0 ? 'east' : 'west', out = OPP[inner];
    stops.forEach((z, i) => {
      const n = (x === 2 ? 0 : 4) + i, color = `${SPACE_COLORS[n]}_concrete`;
      p(x, 1, z, color); p(x, 2, z, power(`ascending_${OPP[ahead]}`, false));
      p(x, 1, z + dz, BASE); p(x, 2, z + dz, rail('north_south'));
      p(x, 1, z + dz * 2, 'redstone_block'); p(x, 2, z + dz * 2, power(`ascending_${ahead}`, true));
      if (i < 3) { high(x, z + dz * 3, 'north_south'); high(x, z + dz * 4, 'north_south'); }
      p(x, 3, z, 'tripwire[attached=true,disarmed=false,east=true,north=false,powered=false,south=false,west=true]');
      p(x + side, 3, z, `tripwire_hook[attached=true,facing=${inner},powered=false]`); p(outer, 3, z, LAMP);
      p(x - side, 3, z, `tripwire_hook[attached=true,facing=${out},powered=false]`); p(4, 3, z, RAISED);
      p(x - side, 1, z, dust);                 // branch of the step line, pointing at the block under the stop
      p(outer, 2, z + dz, color); p(x + side, 2, z + dz, `stone_button[face=wall,facing=${inner},powered=false]`);
    });
  }
  p(4, 1, -2, dust); p(4, 1, -1, rep('south')); for (let z = 1; z < END; z++) p(4, 1, z, z === 9 ? rep('south') : dust);
  // Roll line: from the back right corner, around the front, and up the left side to the latch.
  const path = []; for (let z = 2; z < 21; z++) path.push([8, z]); for (let x = 8; x > 0; x--) path.push([x, 21]); for (let z = 21; z > -30; z--) path.push([0, z]);
  path.push([0, -30], [1, -30], [2, -30], [3, -30]);
  const posts = new Set([...BACK.map(z => [8, z - 1]), ...OUT.map(z => [0, z + 1]), [4, 21]].map(String)); let run = 0;
  path.forEach(([x, z], i) => {
    const a = path[i - 1], b = path[i + 1];
    if (++run > 9 && a && b && (a[0] === b[0] || a[1] === b[1]) && !posts.has(String([x, z]))) { p(x, 1, z, rep(b[1] < z ? 'north' : b[1] > z ? 'south' : b[0] < x ? 'west' : 'east')); run = 0; } else p(x, 1, z, dust);
  });
  p(4, 2, 21, `${PLAYER[k]}_concrete`); p(4, 2, 22, 'stone_button[face=wall,facing=south,powered=false]');
  // Latch: remembers this player's press.
  p(3, 1, -31, rep('north')); p(3, 1, -32, BASE); p(3, 1, -33, wtorch('north', true)); p(3, 1, -34, 'redstone_wire[power=15]'); p(3, 1, -35, rep('north')); p(3, 1, -36, BASE);
  p(2, 1, -36, wtorch('west', false)); for (let z = -36; z <= -32; z++) p(1, 1, z, dust); p(2, 1, -32, dust);
  // Not ready -> the shared "still waiting" line.
  p(4, 1, -34, rep('east', 1, true)); p(5, 1, -34, lit(15)); p(5, 1, -35, lit(14)); p(5, 1, -36, BASE); p(5, 2, -36, lit(13));
  p(3, 1, -37, rep('south')); drop(p, 3, -40);
  // Coin flips and their gates.
  for (const z of [-16, -7]) {
    p(2, 1, z, 'dropper[facing=east,triggered=false]'); p(3, 1, z, 'hopper[enabled=true,facing=west]'); p(3, 2, z, 'glass');
    p(4, 1, z, cmp('east', 'compare')); p(5, 1, z, dust); p(6, 1, z, dust); p(7, 1, z, rep('east')); p(8, 1, z, cmp('south', 'subtract'));
    p(8, 1, z + 1, rep('south')); p(8, 1, z + 2, dust); p(9, 1, z + 2, dust);
    drop(p, 2, z - 7); p(2, 1, z - 4, dust); p(2, 1, z - 3, dust); p(2, 1, z - 2, dust); p(2, 1, z - 1, rep('south'));
    drop(p, 8, z - 4); p(8, 1, z - 1, dust);
  }
  // Moves for this lane.
  drop(p, 10, -27); p(10, 1, -24, rep('south')); for (let z = -23; z <= -3; z++) p(10, 1, z, z === -12 ? rep('south') : dust);
  for (let x = 9; x >= 4; x--) p(x, 1, -3, x === 7 ? rep('west') : dust);
}
/** Bring a shared line at height 3, row z, down to height 1 two rows further on. */
function drop(p, x, z) { p(x, 1, z + 1, BASE); p(x, 2, z + 1, dust); p(x, 1, z + 2, dust); }

function shared(put) {
  const hi = (x, z, b) => { put(x, 2, z, BASE); put(x, 3, z, b); };
  const across = (z, from, flow, last) => { for (let x = from; x <= last; x++) hi(x, z, x >= 0 && x % PITCH === 0 || x === -6 && from < -6 ? rep(flow) : dust); };
  const right = (LANES - 1) * PITCH;
  // Still waiting: on whenever nobody has pressed, so it has to be built switched on.
  for (let x = right + 5, n = 0; x >= -3; x--) {
    if (x >= 0 && x % PITCH === 0) { hi(x, -37, rep('west', 1, true)); n = 16; } else { n = Math.max(n - 1, x >= 0 && x % PITCH === 5 ? 12 : 0); hi(x, -37, lit(n)); }
  }
  hi(-4, -37, BASE); put(-5, 3, -37, wtorch('west', false)); put(-5, 2, -37, BASE);
  for (const x of [-6, -7, -8]) hi(x, -37, dust); // everyone is ready
  // Short pulse to start the line; stays blocked until the round is over.
  hi(-9, -37, cmp('west', 'subtract')); hi(-8, -36, dust); hi(-8, -35, dust); hi(-9, -35, dust); hi(-9, -36, rep('north', 4)); hi(-10, -37, dust);
  put(-11, 1, -37, BASE); put(-11, 2, -37, dust); for (let x = -12; x >= -16; x--) put(x, 1, -37, x === -13 ? rep('west') : dust);
  for (let z = -36; z <= -6; z++) put(-16, 1, z, z === -28 || z === -17 ? rep('south') : dust);
  put(-15, 1, -6, BASE); put(-15, 2, -6, dust); hi(-14, -6, dust);
  // The line: a wait while the coins flip, then four moves 32 ticks apart, then clear.
  const taps = new Set([-10, -15, -20, -25, -31]);
  for (let z = -7; z >= -31; z--) hi(-14, z, taps.has(z) ? dust : rep('north', 4));
  for (const z of [-10, -15, -20, -25]) hi(-13, z, rep('east'));
  for (let z = -15; z <= -10; z++) hi(-12, z, dust); across(-11, -11, 'east', right + 8);
  across(-20, -12, 'east', right + 8);
  for (const z of [-25, -26, -27]) hi(-12, z, dust); across(-27, -11, 'east', right + 10);
  for (let z = -32; z >= -40; z--) hi(-14, z, z === -33 ? rep('north') : dust); across(-40, -13, 'east', right + 3);
  // Ready also fires every coin flip and locks its hopper until the round is over.
  put(-6, 1, -36, BASE); put(-6, 2, -36, dust); put(-6, 1, -35, dust); put(-5, 1, -35, rep('east'));
  for (let z = -35; z <= -14; z++) put(-4, 1, z, z === -26 ? rep('south') : dust);
  for (const z of [-23, -14]) { put(-3, 1, z, BASE); put(-3, 2, z, dust); across(z, -2, 'east', right + 2); }
}

/** Lawn, pads, tent and signs of life. Only fills empty cells, so it can't break the machine. */
function dress(m) {
  const deco = (x, y, z, b) => { if (!m.get(x, y, z)) m.set(x, y, z, b); };
  const wide = (LANES - 1) * PITCH + 8, X1 = OX - 3, X2 = OX + wide + 3, Z1 = OZ - 1, Z2 = OZ + END + 4;
  for (let k = 0; k < LANES; k++) {
    const x0 = OX + k * PITCH;
    for (let n = 0; n < SPACES; n++) { const [x, z] = spaceAt(n), s = x === 2 ? -1 : 1; for (let d = 1; d <= 3; d++) for (let a = -1; a <= 1; a++) deco(x0 + x + s * d, 2, OZ + z + a, `${SPACE_COLORS[n]}_concrete`); }
    for (let x = 2; x <= 6; x++) for (const z of [END + 3, END + 4]) deco(x0 + x, 1, OZ + z, `${PLAYER[k]}_concrete`);
  }
  for (let x = X1; x <= X2; x++) for (let z = Z1; z <= Z2 - 2; z++) {
    const edge = x === X1 || x === X2 || z === Z2 - 2;
    deco(x, 2, z, edge ? 'spruce_planks' : 'grass_block[snowy=false]'); if (edge) deco(x, 1, z, 'spruce_planks');
  }
  for (let x = X1; x <= X2; x++) deco(x, 1, Z2 - 1, 'spruce_planks'); // hides the roll line along the front
  for (const x of [X1, X2]) for (const z of [Z1, Z2 - 2]) { deco(x, 3, z, 'spruce_fence'); deco(x, 4, z, 'lantern[hanging=false,waterlogged=false]'); }
  // A gold star in the middle of the board.
  const cx = OX + PITCH * 2 - 2, cz = OZ + 10;
  deco(cx, 3, cz, 'smooth_quartz'); deco(cx, 4, cz, 'smooth_quartz');
  for (const [dx, y] of [[0, 5], [-1, 5], [1, 5], [-2, 6], [-1, 6], [1, 6], [2, 6], [0, 7], [0, 8]]) deco(cx + dx, y, cz, 'gold_block');
  deco(cx, 6, cz, 'glowstone');
  // Tent over the machine.
  const tx1 = 0, tx2 = OX + wide + 3, tz2 = OZ - 2, stripe = (x) => (x % 4 < 2 ? 'red_wool' : 'white_wool');
  for (let x = tx1; x <= tx2; x++) for (let z = 0; z <= tz2; z++) {
    const rise = (n) => Math.min(n, tz2 - n, 9) >> 1, h = rise(z), wall = z === 0 || z === tz2, side = x === tx1 || x === tx2;
    deco(x, 4 + h, z, stripe(x)); if (Math.min(rise(z - 1), rise(z + 1)) < h) deco(x, 3 + h, z, stripe(x)); // only where the roof steps up
    if (wall || side) for (let y = z === tz2 ? 2 : 1; y < 4 + h; y++) deco(x, y, z, stripe(side ? z : x));
  }
}

export function placeTrack(m) {
  m.fill(0, 0, 0, TRACK[0] - 1, 0, OZ - 2, 'smooth_stone'); m.fill(OX - 4, 0, OZ - 1, TRACK[0] - 1, 0, TRACK[2] - 1, 'smooth_stone');
  const put = (x, y, z, b) => m.set(x + OX, y, z + OZ, b);
  for (let k = 0; k < LANES; k++) lane(put, k);
  shared(put); dress(m);
}
export const trackExtras = () => Array.from({ length: LANES }, (_, k) => flipsAt(k)).flat().map(([x, y, z]) => ({ x, y, z, block: 'dropper', items: [[0, 'cobblestone', 1], [1, 'wooden_sword', 1]] }));
