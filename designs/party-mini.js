// Minecraft Party Mini: a small board game that runs itself.
// The four-lane board and its roll machine are in party-mini-track.js. The coin bank is in party-mini-bank.js, standing
// beside the board as a test for one player until it's wired to the spaces.
import { Model } from '../model.js';
import { placeTrack, trackExtras, TRACK, LANES, PITCH, stopAt, consoleAt } from './party-mini-track.js';
import { placeBank, bankExtras, BANK, BUTTONS, COINS, STEPS, CAP } from './party-mini-bank.js';

export const BANK_X = TRACK[0] + 4;
const moved = ([x, y, z]) => [x + BANK_X, y, z];
export function buildPartyMini(M = Model) {
  const m = new M(BANK_X + BANK[0], TRACK[1], TRACK[2]);
  placeTrack(m);
  m.fill(BANK_X, 0, 0, BANK_X + BANK[0] - 1, 0, BANK[2] - 1, 'smooth_stone');
  placeBank((x, y, z, b) => m.set(x + BANK_X, y, z, b));
  return m;
}
export const extras = () => [...trackExtras(), ...bankExtras().map(e => ({ ...e, x: e.x + BANK_X }))];

export const places = () => {
  const [ax, , az] = stopAt(0, 0), [bx, , bz] = consoleAt(LANES - 1), steps = STEPS.map(s => s[0]);
  return [
    { name: 'Four-lane board', works: true, tested: true, lo: [0, 0, 0], hi: TRACK.map(v => v - 1), text: 'Four side-by-side lanes, one per player. When all four have pressed Roll, every cart moves its own 1 to 4 spaces at once. A round takes about 10 seconds.',
      setup: ['Put a minecart on the white space of each lane, at the end by the tent: the first sloped rail on the left side of the loop. Its lamp turns on.', 'Built by hand: put 1 cobblestone and 1 wooden sword in each of the 8 droppers. Pasted in creative, they’re already there.', 'Riding: sit in your cart and press the button beside your space. From outside: press the colored button at the front of your lane.', 'It waits for all four players, so to test alone, press one button in each lane.'] },
    { name: 'Coin bank test', works: true, tested: true, lo: [BANK_X, 0, 0], hi: [BANK_X + BANK[0] - 1, BANK[1] - 1, BANK[2] - 1], text: `One player’s coins, shown two ways: a numbered lamp for every coin up to ${CAP}, and a row of step lamps. It isn’t connected to the board yet.`,
      setup: ['Pasted in creative: ready to go, starting with 5 coins.', 'Built by hand: the five decorated pots start with 5, 6, 7, 8 and 9 gold nuggets, going away from the buttons. Each dropper facing a pot gets 45, each hopper under a pot gets 1, and the dropper by the white button gets 4 wooden swords (the stars).', 'Buttons: green +3, yellow +10, red −3, purple −10, white buys a star for 10. Press one at a time and let it finish.', 'Exact count: the highest numbered lamp that’s lit.', `Step lamps: they turn on at ${steps.slice(0, -1).join(', ')} and ${steps.at(-1)} coins. Three lit means you can buy a star.`] },
    { name: 'Player consoles', kind: 'spot', lo: [ax, 0, bz - 2], hi: [bx + 2, 3, bz + 1], text: 'One Roll button per player, for playing from outside the board.' },
    { name: 'Start spaces', kind: 'spot', lo: [ax - 3, 0, az - 1], hi: [ax + (LANES - 1) * PITCH + 1, 4, az + 1], text: 'Where each cart starts.' },
    { name: 'Coin numbers', kind: 'spot', lo: moved([1, 0, 0]).map((v, i) => (i === 2 ? 1 : v)), hi: moved([17, 4, 24]), text: 'The numbered lamps, with the step lamps in the back row.' },
  ];
};
export { stopAt, LANES, BUTTONS, COINS };
