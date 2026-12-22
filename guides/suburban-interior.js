// Guide for the furnished Suburban Home: the same phases as the plain house, plus one for furniture.
// Any block that differs from the plain build counts as furniture.
import { guide as base } from './suburban.js';
import { buildSuburban } from '../designs/suburban.js';

let plain = null;
const [ox, oy, oz] = base.offset;

export const guide = {
  ...base,
  intro: 'The Suburban Home with furniture in every room, upstairs and in the basement. Build the house first, from this guide or the Suburban Home project: both use the same origin, so the furniture lines up with a house you’ve already built.',
  phases: [...base.phases, {
    key: 'furniture', name: 'Furniture', access: 'Everything is inside, so work room by room with the doors open.',
    steps: [
      'Basement: storage barrels, the gaming nook, the TV area, the game table, ping pong and the gym.',
      'Kitchen and dining room: cabinets first, then the granite tops, stools, table and chairs.',
      'Living room and fireplace room: rugs before sofas, then the tree.',
      'Bedrooms and baths. Place each bed from the foot end so it faces the right way.',
      'Hang the lanterns last.',
    ],
    check: 'Walk every room. Beds, stairs used as chairs and doors are the blocks Easy Place most often turns the wrong way.',
    gather: 'Wool and carpet need shears and dye. Quartz, glowstone and shroomlight come from the Nether. Note blocks make the piano.',
  }],
  phaseOf(x, y, z, state) {
    plain = plain || buildSuburban();
    if (plain.stateAt(x - ox, y - oy, z - oz) !== state) return 'furniture';
    return base.phaseOf(x, y, z, state);
  },
};
