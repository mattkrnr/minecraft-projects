// Minecraft Party Mini, phase 2: one player's coin bank.
//
// Coins are gold nuggets in a closed loop, so they can't run below 0 or past the cap:
//   bank (decorated pot) -> hopper under it -> dropper facing up -> reserve dropper -> bank
// One pulse to the reserve = +1 coin. One pulse that unlocks the hopper = -1 coin.
// A comparator on a pot holding 64-stack items reads 3 or more at exactly 10 coins, which is the star's price.
//
// Each amount has its own pulser: a latch opens a window, a comparator clock ticks every 12 game ticks while it's open,
// and a repeater line closes it after 3 or 10 ticks. Slower than it could be on purpose: at 8 game ticks, torches burn out.
export const BANK = [41, 4, 41];              // size
const OX = 27, OZ = 1;
const BASE = 'polished_andesite', dust = 'redstone_wire', LAMP = 'redstone_lamp[lit=false]';
const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const rep = (out, delay = 1, on = false) => `repeater[delay=${delay},facing=${OPP[out]},locked=false,powered=${on}]`;
const cmp = (out, mode, on = false) => `comparator[facing=${OPP[out]},mode=${mode},powered=${on}]`;
const wtorch = (f, lit) => `redstone_wall_torch[facing=${f},lit=${lit}]`;
const BX = -12, BZ = 13;                       // the pot
export const STAR_PRICE = 10, CAP = 50, START = 5;
const at = (x, y, z) => [x + OX, y, z + OZ];
export const POT = at(BX, 2, BZ), RESERVE = at(BX + 1, 2, BZ), LOSE = at(BX, 1, BZ), STARS = at(-3, 1, 37), STAR_BOX = at(-4, 1, 37);
export const BUTTONS = { plus3: at(-1, 2, 7), plus10: at(-1, 2, 15), minus3: at(-1, 2, 23), minus10: at(1, 2, 36), star: at(-9, 2, 36) };
export const COIN_LAMPS = Array.from({ length: 11 }, (_, i) => at(BX - 3 - i, 1, BZ)), STAR_LAMPS = [3, 6, 9, 12].map(k => at(k - 2, 0, 37));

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
  // The loop.
  col(-8, 1, BZ); put(-9, 1, BZ, BASE); put(-9, 2, BZ, dust); put(-10, 1, BZ, BASE); put(-10, 2, BZ, rep('west'));
  put(BX + 1, 2, BZ, 'dropper[facing=west,triggered=false]'); put(BX + 1, 1, BZ, 'dropper[facing=up,triggered=false]');
  put(BX, 2, BZ, 'decorated_pot[cracked=false,facing=north,waterlogged=false]'); put(BX, 1, BZ, 'hopper[enabled=false,facing=east]');
  // Losing coins: this line is normally on, which keeps the hopper locked. The torch fires the lower dropper; a
  // repeater there would power the reserve dropper through it and hand the coin straight back.
  col(-8, 17, 25); put(-9, 1, 17, dust); put(-10, 1, 17, BASE); put(-11, 1, 17, wtorch('west', true));
  for (let z = 15; z <= 17; z++) put(BX, 1, z, `redstone_wire[power=${z - 2}]`); put(BX, 1, 14, rep('north', 1, true));
  put(BX + 1, 1, 15, BASE); put(BX + 1, 2, 15, 'redstone_wire[power=12]'); put(BX + 1, 1, 14, wtorch('north', false));
  // Coin lamps.
  put(BX - 1, 1, BZ, BASE); put(BX - 1, 2, BZ, cmp('west', 'compare'));
  // A lamp also lights from the block next to it, so the row starts with a plain block: lamp n needs strength n.
  put(BX - 2, 1, BZ, BASE); for (let i = 0; i < 11; i++) { put(BX - 2 - i, 2, BZ, dust); put(BX - 3 - i, 1, BZ, LAMP); }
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
  { at: POT, block: 'decorated_pot', item: ['gold_nugget', START] },
  { at: RESERVE, block: 'dropper', items: [[0, 'gold_nugget', CAP - START]] },
  { at: LOSE, block: 'hopper', items: [[0, 'gold_nugget', 1]] },
  { at: STAR_BOX, block: 'dropper', items: [0, 1, 2, 3].map(i => [i, 'wooden_sword', 1]) },
].map(({ at: [x, y, z], ...e }) => ({ x, y, z, ...e }));
