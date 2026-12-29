// Minecraft Party Mini, phase 2: one player's coin bank.
//
// Coins are gold nuggets in a closed loop, so they can't run below 0 or past the cap:
//   bank (decorated pot) -> hopper under it -> dropper facing up -> reserve dropper -> bank
// One pulse to the reserve = +1 coin. One pulse that unlocks the hopper = -1 coin.
//
// Exact count: a comparator on a pot only changes every 4 or 5 coins. So there are five loops, fed the same pulses, whose
// pots start 0, 1, 2, 3 and 4 nuggets ahead. Between them, one comparator changes at every single coin, which gives one lamp
// per coin. Loop 0 is the real bank; losing is blocked while it's empty, or the others would fall out of step.
//
// Each amount has its own pulser: a latch opens a window, a comparator clock ticks every 12 game ticks while it's open,
// and a repeater line closes it after 3 or 10 ticks. Slower than it could be on purpose: at 8 game ticks, torches burn out.
export const BANK = [43, 5, 49];              // size
const OX = 28, OZ = 9;
const BASE = 'polished_andesite', dust = 'redstone_wire', LAMP = 'redstone_lamp[lit=false]';
const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const lit = (n) => `redstone_wire[power=${n}]`;
const rep = (out, delay = 1, on = false) => `repeater[delay=${delay},facing=${OPP[out]},locked=false,powered=${on}]`;
const cmp = (out, mode, on = false) => `comparator[facing=${OPP[out]},mode=${mode},powered=${on}]`;
const wtorch = (f, lit) => `redstone_wall_torch[facing=${f},lit=${lit}]`;
const BX = -12, BZ = 13;                       // the pot
export const STAR_PRICE = 10, CAP = 50, START = 5;
const at = (x, y, z) => [x + OX, y, z + OZ];
export const LOOPS = [0, 1, 2, 3, 4], loopZ = (k) => BZ - 4 * k;
export const POTS = LOOPS.map(k => at(BX, 2, loopZ(k))), RESERVES = LOOPS.map(k => at(BX + 1, 2, loopZ(k))), LOSES = LOOPS.map(k => at(BX, 1, loopZ(k)));
export const STARS = at(-3, 1, 37), STAR_BOX = at(-4, 1, 37);
// Coins at which a pot's comparator reads 1, 2, 3...
const STEP = Array.from({ length: 12 }, (_, i) => Math.max(1, Math.ceil(64 * i / 14)));
/** Lamp for each exact coin count: loop k's lamp j turns on at STEP[j] - k coins. */
export const COINS = Array.from({ length: CAP }, (_, i) => {
  const n = i + 1; for (const k of LOOPS) { const j = STEP.indexOf(n + k); if (j >= 0) return at(BX - 3 - j, 1, loopZ(k)); } throw new Error(`No lamp for ${n}`);
});
// The step lamps read loop 4, so they turn on at these counts. 10 is one of them.
export const STEPS = STEP.slice(1).map((s, i) => [s - 4, at(BX - 2 - i, 1, -7)]);
export const BUTTONS = { plus3: at(-1, 2, 7), plus10: at(-1, 2, 15), minus3: at(-1, 2, 23), minus10: at(1, 2, 36), star: at(-9, 2, 36) };
export const STAR_LAMPS = [3, 6, 9, 12].map(k => at(k - 2, 0, 37));

export function placeBank(put0) {
  const put = (x, y, z, b) => put0(x + OX, y, z + OZ, b);
  const col = (x, z1, z2) => { for (let z = z1; z <= z2; z++) put(x, 1, z, dust); };
  const button = (x, z, color) => { put(x, 2, z, color); put(x, 2, z + 1, 'stone_button[face=wall,facing=south,powered=false]'); };
  // Pulsers: `delays` are the repeaters that time the window.
  const pulser = (z0, right, left) => {
    const p = (x, z, b) => put(x, 1, z0 + z, b), w = right.length;
    p(-1, 0, dust); p(-1, -1, rep('north')); p(-1, -2, BASE); p(-1, -3, wtorch('north', true)); p(-1, -4, 'redstone_wire[power=15]');
    p(-1, -5, BASE); p(-2, -5, wtorch('west', false)); for (let z = -5; z <= -2; z++) p(-3, z, dust); p(-2, -2, rep('east'));
    right.forEach((d, i) => p(i, 0, rep('east', d))); for (let z = 0; z >= -5; z--) p(w, z, dust);
    for (let x = 1; x < w; x++) p(x, -5, x <= left.length ? rep('west', left[x - 1]) : dust);
    p(0, -5, rep('west'));
    p(-4, -4, dust); p(-5, -4, cmp('west', 'subtract')); p(-6, -4, dust); p(-6, -3, dust); p(-6, -2, dust); p(-5, -2, dust); p(-5, -3, rep('north', 2));
    p(-7, -4, rep('west')); p(-8, -4, dust);
  };
  const three = [[4, 4, 4], [4, 1]], ten = [[4, 4, 4, 4, 4, 4, 4, 4], [4, 4, 4, 4, 4, 4, 3]];
  pulser(5, ...three); pulser(13, ...ten); pulser(21, ...three); pulser(29, ...ten);
  put(-1, 1, 6, dust); button(-1, 6, 'lime_concrete'); put(-1, 1, 14, dust); button(-1, 14, 'yellow_concrete'); put(-1, 1, 22, dust); button(-1, 22, 'red_concrete');
  // The loops. All five gain from one line at the bottom and lose from one line overhead.
  col(-8, -3, BZ);
  for (const k of LOOPS) {
    const z = loopZ(k), sig = STEP.filter(v => v <= START + k).length;
    put(-9, 1, z, BASE); put(-9, 2, z, dust); put(-10, 1, z, BASE); put(-10, 2, z, rep('west'));
    put(BX + 1, 2, z, 'dropper[facing=west,triggered=false]'); put(BX + 1, 1, z, 'dropper[facing=up,triggered=false]');
    put(BX, 2, z, 'decorated_pot[cracked=false,facing=north,waterlogged=false]'); put(BX, 1, z, 'hopper[enabled=false,facing=east]');
    // The lose line is normally on, which keeps the hopper locked. The torch fires the lower dropper; a repeater there
    // would power the reserve dropper through it and hand the coin straight back.
    const n = k === 0 ? 8 : k % 2 ? 13 : 9;
    put(-10, 2, z + 2, BASE); put(-10, 3, z + 2, lit(n - 1)); put(BX + 1, 1, z + 2, BASE); put(BX + 1, 2, z + 2, lit(n - 2)); put(BX, 1, z + 2, lit(n - 3));
    put(BX, 1, z + 1, rep('north', 1, true)); put(BX + 1, 1, z + 1, wtorch('north', false));
    // Lamp row. A lamp also lights from the block next to it, so the row starts with a plain block.
    put(BX - 1, 1, z, BASE); put(BX - 1, 2, z, cmp('west', 'compare', true)); put(BX - 2, 1, z, BASE);
    for (let i = 0; i < 12; i++) { put(BX - 2 - i, 2, z, lit(Math.max(0, sig - i))); put(BX - 3 - i, 1, z, 'white_concrete'); }
  }
  COINS.forEach(([x, y, z], i) => {
    put0(x, y, z, `redstone_lamp[lit=${i < START}]`); put0(x, y, z - 1, 'oak_wall_sign[facing=north,waterlogged=false]');
  });
  // Step lamps: the same signal carried on through a block, so it doesn't fade.
  const sig = STEP.filter(v => v <= START + 4).length;
  put(BX, 1, -4, BASE); put(BX, 2, -4, cmp('north', 'compare', true)); put(BX, 1, -5, BASE); put(BX, 2, -5, BASE); put(BX, 1, -6, BASE); put(BX, 2, -6, cmp('north', 'compare', true));
  put(BX, 1, -7, BASE); put(BX - 1, 1, -7, BASE);
  for (let i = 0; i < 12; i++) put(BX - i, 2, -7, lit(Math.max(0, sig - i)));
  STEPS.forEach(([, [x, y, z]], i) => put0(x, y, z, `redstone_lamp[lit=${i + 2 <= sig}]`));
  // Lose line: blocked at 0 coins, then flipped, then up and over.
  col(-8, 17, 25); put(-8, 1, 19, dust); put(-9, 1, 19, dust); put(-10, 1, 19, cmp('west', 'subtract')); put(-11, 1, 19, BASE); put(-11, 1, 18, wtorch('north', true));
  put(-11, 1, 17, lit(15)); put(-10, 1, 17, BASE); put(-10, 2, 17, lit(14)); put(-9, 2, 17, BASE); put(-9, 3, 17, lit(13));
  for (let z = 16, n = 12; z >= -1; z--) {
    put(-9, 3, z, BASE); if (z === 14 || z === 6) { put(-9, 4, z, rep('north', 1, true)); n = 15; } else put(-9, 4, z, lit(n--));
  }
  // Any coins at all?
  put(-14, 1, 14, BASE); put(-14, 2, 14, rep('south', 1, true)); put(-14, 1, 15, BASE); put(-14, 2, 15, lit(15));
  for (let z = 16; z <= 21; z++) put(-14, 1, z, lit(30 - z)); put(-14, 1, 22, BASE); put(-13, 1, 22, wtorch('east', false));
  put(-12, 1, 22, dust); put(-11, 1, 22, dust); col(-10, 21, 22); put(-10, 1, 20, rep('north')); // full strength, or a pulse leaks past
  // Star: only gets through with 10 coins.
  put(-16, 1, 14, BASE); put(-16, 2, 14, rep('south')); put(-16, 1, 15, BASE); put(-16, 2, 15, dust);
  for (let z = 16; z <= 37; z++) put(-16, 1, z, z === 24 || z === 34 ? rep('south') : dust);
  for (let x = -15; x <= -8; x++) put(x, 1, 37, x === -14 ? rep('east') : dust);
  put(-7, 1, 37, BASE); put(-6, 1, 37, wtorch('east', true)); put(-6, 1, 36, 'redstone_wire[power=15]');
  put(-9, 1, 35, dust); put(-8, 1, 35, dust); put(-7, 1, 35, dust); put(-6, 1, 35, cmp('east', 'subtract')); put(-5, 1, 35, dust); put(-4, 1, 35, dust);
  button(-9, 35, 'white_concrete');
  put(-3, 1, 35, rep('east')); put(-2, 1, 35, dust); put(-1, 1, 35, dust); col(-1, 30, 34); put(0, 1, 35, dust); put(1, 1, 35, dust); button(1, 35, 'purple_concrete');
  put(-4, 1, 36, rep('south')); put(-4, 1, 37, 'dropper[facing=east,triggered=false]'); put(-3, 1, 37, 'hopper[enabled=true,facing=down]'); put(-3, 2, 37, 'glass');
  put(-2, 1, 37, cmp('east', 'compare'));
  for (let k = 1; k <= 11 + 1; k++) put(k - 2, 1, 37, dust);
  for (const k of [3, 6, 9, 12]) put(k - 2, 0, 37, LAMP);
}
export const bankExtras = () => [
  ...LOOPS.flatMap(k => [
    { at: POTS[k], block: 'decorated_pot', items: [[0, 'gold_nugget', START + k]] },
    { at: RESERVES[k], block: 'dropper', items: [[0, 'gold_nugget', CAP - START]] },
    { at: LOSES[k], block: 'hopper', items: [[0, 'gold_nugget', 1]] },
    { at: at(BX - 1, 2, loopZ(k)), block: 'comparator', signal: STEP.filter(v => v <= START + k).length },
  ]),
  ...[-4, -6].map(z => ({ at: at(BX, 2, z), block: 'comparator', signal: STEP.filter(v => v <= START + 4).length })),
  ...COINS.map(([x, y, z], i) => ({ at: [x, y, z - 1], block: 'oak_wall_sign', sign: ['', String(i + 1), '', ''] })),
  { at: STAR_BOX, block: 'dropper', items: [0, 1, 2, 3].map(i => [i, 'wooden_sword', 1]) },
].map(({ at: [x, y, z], ...e }) => ({ x, y, z, ...e }));
