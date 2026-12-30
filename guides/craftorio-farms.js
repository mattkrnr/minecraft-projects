// Survival guide for Craftorio with Farms: one phase per farm, then the belts. The factory itself has its own guide.
// World coords as in designs/craftorio-farms.js (Hub centered on 0, 0).
import { FARMS } from '../designs/craftorio-farms.js';
import { BELTS, BELT_CLOCK, beltCells } from '../designs/craftorio-belts.js';

const tracks = new Set(BELTS.filter(b => !b.far).flatMap(b => beltCells(b.path)).map(([x, , z]) => `${x},${z}`)), over = new Set(beltCells(BELTS.find(b => b.far).path).map(([x, , z]) => `${x},${z}`));
const near = (set, x, z, r) => { for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) if (set.has(`${x + i},${z + k}`)) return true; return false; };
const group = (f) => f.zone === 'nether' ? 'Nether' : ['smelter', 'annex', 'portal'].includes(f.key) ? 'Smelting, sorting and travel' : 'Overworld farms';
const ORDER = ['iron', 'creeper', 'mob', 'bamboo', 'cane', 'wheat', 'tree', 'cobble', 'smelter', 'kelp', 'drowned', 'witch', 'portal', 'gold', 'barter', 'blaze', 'annex'];
const NEEDS = {
  iron: 'Start here. Every other part needs hoppers and rails.', witch: 'This one can’t move. Find the hut and measure from it before you lay out anything else.',
  gold: 'Bring fire resistance and lots of blocks. Work on the Nether roof.', blaze: 'You need a fortress with a blaze spawner. Block off the ways in first.', drowned: 'Build it like the mob tower. Only the bottom is different.',
};
export const guide = {
  size: [248, 64, 306], offset: [-124, 0, -124],
  intro: 'Craftorio plus every farm that feeds it, about 180,000 blocks. Build the factory with its own guide (the Craftorio project), then add farms in any order. Each one ends in a hopper, and its belt picks up from there. A farm without a belt still works: put a barrel at the end and carry the items to the mix barrel on the Hub’s second floor.',
  site: 'The witch farm has to sit on a real swamp hut, so that decides where everything goes. Lay the farm’s box over the hut’s, then measure the rest of the site from there. The Nether plot is only drawn next to the site. Build those three farms in the Nether.',
  phases: [
    { key: 'site', group: 'Factory', name: 'Craftorio', access: 'This is the whole factory in one phase, for checking positions.', steps: ['Open the Craftorio project and build it with that guide.', 'Come back here when at least the Hub and the Sawmill are done.'], check: 'The Hub’s center has to be exactly where this plan puts it, or no belt will line up.', gather: 'Use the lists in the Craftorio project instead.' },
    ...ORDER.map(k => FARMS.find(f => f.key === k)).map(f => ({ key: f.key, group: group(f), name: f.name, access: NEEDS[f.key] || 'Finish the shell first, then the machinery from the bottom up.',
      steps: ['Build it from the bottom up. Sneak to place hoppers, and check which way each one points.', ...(/tree|blaze|portal|wheat|cane|bamboo/.test(f.key) ? ['Finish one rail loop before you start the next. Rails side by side join up wrong if you mix them.'] : []), ...(f.setup || [])],
      check: `Makes: ${f.item.toLowerCase()}. ${f.rate ? f.rate + '.' : 'Put a barrel at its last hopper and see that it fills.'}`, gather: f.note || 'Water buckets, minecarts and mobs aren’t in the list below.' })),
    { key: 'belts', group: 'Belts', name: 'The four belts', access: 'Decks run 8 blocks up. Build the posts, then the deck, then the rails.', steps: [
      'Build one belt at a time, from the Hub outward: the hoppers through the Hub’s wall first, then the track.',
      'At each farm, build the dropper tower and the ten hoppers over the rail. Don’t put solid blocks above those hoppers.',
      'The two southern belts have a side exit just inside the Hub. A line of dust from the belt’s clock locks it half of the time. What goes through joins the pipe to the Redstone Works.',
      `Fill each belt’s clock with ${BELT_CLOCK} of any item, in the hopper next to the redstone block.`,
      'Put exactly one chest minecart on each belt.',
      'Drop a few stacks into a farm’s last hopper and follow them all the way in.',
    ], check: 'The cart waits at the Hub until its clock sends it off, then comes back from the far end by itself. Each pass takes one item per hopper, so a farm sends more once its ten hoppers have filled up.', gather: '4 chest minecarts. The ten hoppers at each farm hold up to 3,200 items before they’re full, and each small crafter takes in about 1,600 before it’s full, so the first day looks slow. To speed it up, put logs in the Hub’s logs barrel and iron, stone and redstone in the mix barrel yourself.' },
    { key: 'overflow', group: 'Belts', name: 'Overflow line to the annex', access: 'Runs 14 blocks up, over the west bridge.', steps: [
      'Swap the Hub’s last Misc barrel for a hopper that points west, and run the hoppers out through the wall.', 'Build the dropper tower, then the track to the annex.', `Fill both clocks with ${BELT_CLOCK} of any item and put one chest minecart on the track.`,
    ], check: 'Put an item no chest knows in the Hub’s first copper chest. It should end up in the annex.', gather: '1 chest minecart.' },
    { key: 'extras', group: 'Belts', name: 'AFK cabin and markers', access: 'The cabin sits above the Hub’s dome.', steps: ['Build the bubble lift up from the Hub’s roof, then the cabin.', 'Skip the colored outlines unless you want to see the empty plots.'], check: 'Every farm that runs from the cabin needs a simulation distance of 7 or more.', gather: 'Two water buckets and one block of soul sand for the lift.' },
  ],
  phaseOf(x, y, z) {
    for (const f of FARMS) if (x >= f.x[0] && x <= f.x[1] && z >= f.z[0] && z <= f.z[1] && y <= f.h) return f.key;
    if (Math.abs(x) <= 14 && Math.abs(z) <= 5 && y >= 46) return 'extras';
    if (z >= 125) return y >= 1 ? 'belts' : 'extras';
    if (y >= 11 && x < -24 && near(over, x, z, 1)) return 'overflow';
    if (x < -24 && x >= -36 && z <= -5 && z >= -17 && y >= 1 && (y > 11 ? z > -9 || x < -32 : z >= -10 && x >= -31)) return z >= -10 && (y < 12 || y > 13) ? 'overflow' : 'belts';
    const inSite = x >= -79 && x <= 78 && z >= -79 && z <= 78;
    if (near(tracks, x, z, 5) && y >= 1 && (!inSite || y >= 7)) return 'belts';
    return inSite ? 'site' : y >= 1 ? 'belts' : 'extras';
  },
};
