// Guide for the furnished Suburban Home versions: the same phases as the plain house, plus one for furniture.
// Any block that differs from the same version built without furniture counts as furniture.
import { makeSuburbanGuide } from './suburban.js';
import { buildSuburban, SUBURBAN_VERSIONS } from '../designs/suburban.js';

const INTROS = {
  base: 'The Suburban Home with furniture in every room, upstairs and in the basement.',
  v1: 'Version 1: calcite walls, oak floors and white tile.',
  v2: 'Version 2: birch plank walls, oak floors and gray stone tile.',
  v3: 'Version 3: stripped birch walls, oak floors and white tile.',
  v4: 'Version 4: stripped birch walls, dark spruce floors and gray stone tile.',
  v5: 'Version 5: smooth sandstone walls, oak floors and white tile.',
  v6: 'Version 6: calcite walls, oak floors and sandstone tile in the kitchen, baths, entry and hall.',
};

export function makeInteriorGuide(version = 'base') {
  const opts = SUBURBAN_VERSIONS[version], base = makeSuburbanGuide(opts), [ox, oy, oz] = base.offset;
  let plain = null;
  return {
    ...base,
    intro: `${INTROS[version]} Build the house first, from this guide or a plain copy: the furniture uses the same origin, so it lines up with a house you’ve already built. ${base.intro}`,
    phases: [...base.phases, {
      key: 'furniture', name: 'Furniture', access: 'Everything is inside, so work room by room with the doors open.',
      steps: [
        'Basement: storage shelves, the gaming nook, the TV area, the game table, ping pong and the gym.',
        'Kitchen and dining room: cabinets first, then the counter tops, the fridge, the table and chairs.',
        'Living room and fireplace room: rugs first, then sofas (stair seats, wool backs and arms), tables and lamps.',
        'Garage: the SUV, shelving and the workbench.',
        'Bedrooms and baths. Place each bed from the foot end so it faces the right way. Fill the tub with water buckets.',
        'Hang the lights, fan blades and banners last. Banners are the curtains, coats, towels and art; the TVs and monitors are black concrete.',
      ],
      check: 'Walk every room. Beds, stairs used as chairs and doors are the blocks Easy Place most often turns the wrong way.',
      gather: 'Wool and carpet need shears and dye. Quartz, glowstone and shroomlight come from the Nether. Banners need a loom only for patterns; these are plain. Chiseled bookshelves, brewing stands and candles are the bottles and books.',
    }],
    phaseOf(x, y, z, state) {
      plain = plain || buildSuburban(opts);
      if (plain.stateAt(x - ox, y - oy, z - oz) !== state) return 'furniture';
      return base.phaseOf(x, y, z, state);
    },
  };
}

export const guide = makeInteriorGuide('base');
