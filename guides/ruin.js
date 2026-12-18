// Survival build guide for Redstone Ruin. Livable rooms come first, then the full outside.
// The infection replaces wall blocks, so rooms are built plain (`clean`) and changed over in the last phase.
import { baseId } from '../blocks.js';
import { buildRuin } from '../designs/ruin.js';

const within = (x0, z0, x1, z1, x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
const BASICS = 'Move in first', OUTSIDE = 'The full outside';

export const guide = {
  size: [75, 30, 75],
  offset: [0, 0, 0],
  intro: 'A 75 × 75 site. Phases 1 to 7 give you a storage hall, bedroom, smelter and food. Phases 8 to 12 add the ruin around them. The rooms go up in plain brick and copper first, and the redstone infection comes last, so you don’t need Nether blocks to move in.',
  site: 'Pick flat grass at least 75 blocks each way, with 30 blocks of open air above. The origin is the northwest corner. Set its Y to the height of your existing grass blocks, not the air above them. The path in comes from the south.',
  clean: () => buildRuin({ infected: false }),
  phases: [
    {
      key: 'floors', group: BASICS, name: 'Building floors', access: 'One flat layer. Only the storage hall and smelter floors go in now.',
      steps: [
        'Stay on layer 0. Grass that’s already there counts as built.',
        'Dig out the storage hall floor (west side) and the smelter floor (north side), then fill them in.',
        'Stand on both floors and look toward the middle of the site. The reactor goes there.',
        'Light the whole site with torches.',
      ],
      check: 'Check that both floors line up with the holograms. Until phase 8 is done, the verifier will call leftover grass on layer 0 “extra” or wrong. Ignore that.',
      gather: 'Polished andesite is the storage floor. Polished deepslate is the smelter floor. A stonecutter makes both.',
    },
    {
      key: 'storage', group: BASICS, name: 'Storage hall', access: 'There are two doorways with no doors: east toward the reactor and south. Keep both clear, and block them with a couple of blocks at night.',
      steps: [
        'Layers 1 to 9: raise the walls from inside. Copper columns first, then brick, then panes.',
        'Place the ladder on the north wall as the wall goes up. It’s your way to the bedroom.',
        'Place the chests. Each pair should join into a double chest. If two won’t join, sneak while placing the second against the first.',
        'Hang the beams and lanterns over the south half.',
        'Build the roof over the south half, from both edges to the ridge. You can walk up it as you go.',
      ],
      check: 'Climb the ladder to the top. The north half stays open above until the bedroom floor goes in next.',
      gather: 'The roof is oxidized copper and the columns are weathered copper. Copper takes a long time to age, so place some outside early. You can build with fresh copper and let it age in place.',
    },
    {
      key: 'bedroom', group: BASICS, name: 'Bedroom', access: 'Leave the ladder hole open when you lay the floor. The trapdoor goes over it.',
      steps: [
        'Layer 10: lay the spruce floor around the ladder.',
        'Hang the lanterns under the new floor, so the hall below is lit.',
        'Raise the walls, then place the bed, shelves, enchanting table and desk before the ceiling.',
        'Put in the dark oak ceiling and place torches on top of it.',
        'Build the roof over the top, closing the ridge last.',
      ],
      check: 'Sleep in the bed once to set your spawn. The space above the ceiling is 3 blocks tall at the middle, so mobs will spawn there if you forget the torches.',
      gather: 'If you don’t have the ender chest, anvil or enchanting table yet, leave the spot empty and come back.',
    },
    {
      key: 'machine', group: BASICS, name: 'Super smelter', access: 'Build this before its walls, so you can reach it from every side.',
      steps: [
        'Place the deepslate platform and supports.',
        'Layers 1 to 3: output hoppers, then furnaces, then the hoppers behind and on top. Sneak to place hoppers against furnaces.',
        'Check every hopper’s direction by hand. One wrong hopper stops the line, and Easy Place can get this wrong.',
        'Lay the two tracks with their redstone blocks. Every rail should run straight east to west.',
        'Place the repeaters and dust. Right-click each repeater until it’s on its longest delay. Then cover them with the glass.',
        'Add the loading hoppers and chests, the start button and the steps.',
        'Put one hopper minecart on each parking rail, at the west end of both tracks. Carts aren’t in the schematic.',
      ],
      check: 'Load a stack of something to smelt and some coal, then press the button. Both carts should leave, come back and park. Fix it now, while it’s open.',
      gather: 'This phase is heavy on iron, gold for the powered rails, and redstone. You also need 2 hopper minecarts, which aren’t in the list below.',
    },
    {
      key: 'smelter', group: BASICS, name: 'Smelter hall', access: 'The doorway is on the east side. Keep it clear.',
      steps: [
        'Layers 1 to 8: raise the walls around the smelter.',
        'Hang the beams and lanterns before the roof goes on.',
        'Build the three chimneys on the north side. Pillar up beside them, or use scaffolding.',
        'Build the roof from both edges to the ridge.',
        'Put a hay block and a lit campfire on top of each chimney for smoke.',
      ],
      check: 'Run the smelter once more with the hall finished.',
      gather: 'A campfire takes 3 sticks, 1 coal and 3 logs. The hay block under it makes the smoke rise higher.',
    },
    {
      key: 'greenhouse', group: BASICS, name: 'Greenhouse', access: 'The doorway is on the west side. Plant before the glass roof so you have headroom.',
      steps: [
        'Dig the beds one layer down. Make sure the ground under the water is solid.',
        'Place the moss rows, then dirt where the farmland goes. Add water, then use a hoe. Farmland can’t be placed directly.',
        'Plant melon and pumpkin seeds on the farmland. The fruit in the schematic just shows where it will grow, so skip it.',
        'Build the walls, then the glass roof from the sides to the middle.',
      ],
      check: 'Farmland next to water turns dark. If it stays light, the water isn’t reaching it.',
      gather: 'You need 4 water buckets, or 1 bucket and a nearby water source.',
    },
    {
      key: 'pens', group: BASICS, name: 'Animal pens', access: 'Each pen has a gate on the west side. Bring animals in before you build the covered strip.',
      steps: [
        'Build the outer fence and the dividers, with the four gates.',
        'Add the water spots and hay blocks.',
        'Lead in two each of cows, sheep, pigs and chickens.',
        'Build the posts and the copper cover at the back.',
      ],
      check: 'Walk around the outside and look for gaps in the fence. That’s the last of the basics. You can live here now.',
      gather: 'Bring wheat for cows and sheep, carrots for pigs and seeds for chickens.',
    },
    {
      key: 'courtyard', group: OUTSIDE, name: 'Courtyard and paths', access: 'All on layer 0.',
      steps: [
        'Work in wedges from the middle out, replacing grass with the moss and old stone mix.',
        'Lay the redstone veins as you reach them. Lamps light up by themselves beside a redstone block.',
        'Lay the stone path out to the south.',
        'Take out the torches you no longer need.',
      ],
      check: 'Most of the old stone is random, so a wrong mossy or cracked block doesn’t matter.',
      gather: 'Redstone blocks are 9 dust each, so this takes a lot. Bone meal on one moss block spreads more moss over nearby stone. Nether wart blocks, netherrack and blackstone need a trip to the Nether. Skip those until then.',
    },
    {
      key: 'reactor', group: OUTSIDE, name: 'Reactor', access: 'Build the core before the shell. The shell has openings on the south and west, plus the big crack.',
      steps: [
        'Build the stand, then the glowing core on top of it.',
        'Layers 1 to 8: build the shell outward from the openings, one layer at a time.',
        'Layers 9 to 17: the shell curves back in. Stand on the last layer or use scaffolding inside.',
        'Place the four lanterns around the stand.',
      ],
      check: 'Walk in from the south and out to the west. Leave the cracked side open, since the missing blocks are part of the design.',
      gather: 'The shell is a dark mix of blackstone and deepslate. Any of them can stand in for another.',
    },
    {
      key: 'ring', group: OUTSIDE, name: 'Ring, gate and trees', access: 'Build the ring in sections between arches. Put scaffolding on the outside, and move it along as you finish.',
      steps: [
        'Start with the tall northwest side and follow the ring around.',
        'Use All Below for the arches, so you can see what holds them up.',
        'Build the gate posts where the south path comes in.',
        'Scatter the fallen stones on the southeast side.',
        'Grow the trees through the ruin: trunk first, then leaves from the bottom up.',
      ],
      check: 'Walk under every arch. The ring gets lower toward the southeast, which is the collapsed side.',
      gather: 'Craft stone bricks with moss blocks or vines to make them mossy, and smelt them to crack them. Place leaves by hand so they don’t decay. The tree by the portal has a crimson stem trunk from the Nether.',
    },
    {
      key: 'portal', group: OUTSIDE, name: 'Nether portal', access: 'You can build just the obsidian frame any time after phase 1, if you want Nether access sooner.',
      steps: [
        'Lay the scorched pad. The bottom of the frame sits in the ground on layer 0.',
        'Build the obsidian frame: 8 wide and 11 tall.',
        'Place the lamp walkway on both sides of the frame, with a pressure plate on every lamp.',
        'Build the broken arch with scaffolding. The west side reaches the top and the east side is snapped off.',
        'Add the redstone growth and the crystals last.',
        'Light the frame with flint and steel. The purple holograms disappear when it lights.',
      ],
      check: 'Step on the plates. The lamps should turn on under you and off again behind you. If one stays on, look for a redstone block beside it.',
      gather: 'Obsidian corners are part of the look, so get the full count. Crying obsidian comes from ruined portals and bartering.',
    },
    {
      key: 'infection', group: OUTSIDE, name: 'Redstone infection', access: 'You’re changing blocks in finished walls. Do one building at a time, in daylight, and never open more than you can close.',
      steps: [
        'Easy Place can’t swap a block that’s already there, so break each one before you place its replacement.',
        'Storage hall and bedroom: break each marked block and put the red one in its place, from the bottom up.',
        'Do the same for the smelter hall, then the greenhouse.',
        'Follow the tendrils onto the roofs.',
        'Add the three crystals by the storage hall, smelter and greenhouse.',
      ],
      check: 'Run the smelter again. If it stopped, a redstone block is too close to a hopper. Red concrete is used there on purpose.',
      gather: 'Use Silk Touch on the glass you take out, so you can reuse it.',
    },
  ],
  phaseOf(x, y, z, state, plain) {
    const b = baseId(state), was = plain ? baseId(plain) : b;
    const portalDist = Math.hypot(x - 54.5, z - 61), mid = Math.hypot(x - 37, z - 37);
    if (y === 0) {
      if (within(61, 31, 71, 51, x, z)) return 'pens';
      if (within(57, 10, 69, 26, x, z)) return 'greenhouse';
      if (within(2, 22, 18, 50, x, z) || within(25, 4, 49, 20, x, z) || within(50, 11, 52, 13, x, z) || b === 'grass_block') return 'floors';
      return Math.hypot((x - 54.5) / 1.15, z - 61) < 9.6 ? 'portal' : 'courtyard';
    }
    if (was === 'oak_log' || was === 'oak_leaves') return 'ring';
    if (was === 'air') return portalDist <= 17 ? 'portal' : 'infection';
    if (mid > 29 && mid < 32 && /(stone_bricks|cobblestone|stone_brick_slab)$/.test(was)) return 'ring'; // old stones that touch a workshop
    if (within(1, 21, 19, 51, x, z)) return y >= 10 && z <= 34 || (b === 'lantern' && z <= 32) ? 'bedroom' : 'storage';
    if (within(26, 5, 48, 19, x, z) && y <= 6) return 'machine';
    if (within(24, 1, 50, 21, x, z)) return 'smelter';
    if (within(57, 10, 69, 26, x, z)) return 'greenhouse';
    if (within(61, 31, 71, 51, x, z)) return 'pens';
    if (mid <= 10) return 'reactor';
    return portalDist <= 15 && x >= 43 && !(mid > 29.4 && mid < 31.9 && !within(45, 55, 64, 67, x, z)) ? 'portal' : 'ring';
  },
  // Rooms that go up plain and change over in the infection phase.
  swapIn: 'infection', swapRooms: ['storage', 'bedroom', 'smelter', 'greenhouse'],
};
