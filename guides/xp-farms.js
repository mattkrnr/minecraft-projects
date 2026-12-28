import { inCounterSlice } from '../designs/xp-farms.js';

// Survival build guide for XP Farms. Each phase is a separate machine, so you can stop after any of them.
export const guide = {
  size: [10, 36, 39],
  offset: [0, 0, 0],
  intro: 'From a day-one smoker to a self-running kelp XP farm (phases 1 to 3). Phases 4 and 5 are for a bigger setup; one person doesn’t need them. Phase files put them side by side; to place one anywhere you like, use Download pieces on the 3D build tab. Everything was run on a 26.4.1 server, including hand-built copies of phases 2 and 3. Collecting was simulated, so do one full test in creative before you spend the materials.',
  site: 'The builds sit in a row, 10 wide and 39 deep. The kelp tower goes straight on top of the phase 2 slice and is 36 blocks tall from the bottom of the slice, with open sky above it. To keep it lower, put the slice in a basement: the tower’s first floor starts 12 blocks above the bottom of the slice.',
  phases: [
    {
      key: 'starter', name: 'Starter smoker', access: 'Everything is within reach from the front.',
      steps: [
        'Place the bottom chest, then sneak and place the bottom hopper pointing into it.',
        'Set the smoker on that hopper. Add the fuel hopper on its left side and the food hopper on top, then the two chests.',
        'Put the lever on the front of the stone block.',
        'Fill the top chest with kelp, potatoes or raw meat, and the left chest with fuel.',
        'To collect XP: flip the lever, wait for an item to finish, and take it out of the smoker by hand. Flip the lever back.',
      ],
      check: 'Cooked food should land in the bottom chest, and stop when the lever is on.',
      gather: 'No Nether materials. The 3 hoppers take 15 iron.',
    },
    {
      key: 'counter', name: 'Counter-based slice', access: 'Build bottom to top. The copper bulb and the two facing droppers are easiest to reach before you box them in.',
      steps: [
        'Build it layer by layer. Check the direction of every observer, comparator and dropper.',
        'Hang an empty item frame on the smoker side of the block between the two top comparators. It shares the comparator’s space.',
        'Check the observer between the two bottom pistons. It must sit right against the left piston, facing down. Building often knocks it one block right: if so, break it and put it back.',
        'Put 557 dried kelp (8 stacks + 45) in the left of the two droppers that face each other. Smelt it in phase 1.',
        'Set the bulbs: hold a redstone block against the far-left copper bulb, then take it away. Repeat until that bulb and the upper middle one both stay lit.',
        'Fill the top hopper with kelp first, then put 2 stacks of dried kelp blocks in the hopper beside the smoker. The lamp needs a full stack of fuel left in the smoker, so 1 stack isn’t enough.',
        'If you’re not building phase 3, put a hopper under the open bottom on the right to catch the dried kelp blocks.',
        'When the lamp turns on, take the dried kelp out of the smoker by hand to get the XP. It then starts over.',
      ],
      check: 'The lamp should turn on after 64 items the first time. After that, each charge takes about 14 hours and holds about 1,009 XP: level 0 to 26.',
      gather: 'Also get 1 item frame; it isn’t in the block list. You need 18 Nether quartz, a blaze rod for the bulbs, and glowstone for the lamp. The concrete can be any solid block.',
    },
    {
      key: 'kelp', name: 'Kelp farm', access: 'Build one floor at a time, from the bottom up. You can stop after any floor and add more later, but it takes at least 2 floors to keep up with its own fuel. Leave the shaft down the middle open.',
      steps: [
        'Build the fuel return next to the slice: the hoppers, dropper, soul sand, glass column and chest.',
        'Fill the glass column with 10 water buckets, one per block, from the bottom up. Bubbles should reach the top.',
        'Build floor 1: walls, pistons, ledges and fence gates. Every fence gate must be open; they hold the water back and let kelp through.',
        'Place the redstone, then the daylight detector and its observer. The detector needs open sky.',
        'Pour the water: one bucket on every block of the top layer in both kelp rows (30), and one at each end of the channel down the middle (2). It flows down by itself.',
        'Plant 30 kelp on the floor of the two rows.',
        'Repeat for floors 2 to 4. Each detector sits in a different spot, so none of them shade each other.',
        'Wait until both hoppers above the smoker are full of kelp. Then do the last phase 2 steps: check the observer, set the bulbs, and add 2 stacks of fuel.',
      ],
      check: 'Pistons fire in bursts around sunrise and sunset, so nothing happens for most of the day. A new farm takes about 9 hours to reach full speed: about 730 kelp an hour, and one smoker uses 720.',
      gather: 'Per floor: 30 pistons, 30 kelp, about 365 cobblestone, and 4 Nether quartz. Any solid block can replace the cobblestone, and any wood works for the gates. The fuel return needs 1 soul sand and 2 more quartz. Ignore the water count: you pour 32 buckets a floor.',
    },
    {
      key: 'hybrid', name: 'Modified hybrid', access: 'Build and set up one slice at a time from one end. You can’t reach into a slice once both neighbors are up.',
      steps: [
        'Build the 6 container-based slices first. They start 2 layers higher than the counter-based ones.',
        'In each one, open the upper-left crafter and turn off the first 7 of the 9 slots. Leave the last 2 on.',
        'Reset each container slice before starting the next one: see the steps in phase 5. Building it knocks parts out of place.',
        'Leave one empty column, then build the 2 counter-based slices. Without the gap, the first one never stops. They differ slightly from phase 2 (a second note block instead of the composter, for one), so follow the hologram, not your old build.',
        'In both, check the observer between the bottom pistons as in phase 2, put 557 dried kelp in the left of the two facing droppers and set the copper bulbs the same way as in phase 2.',
        'Hang an empty item frame in all 8 slices, in the same spot as phase 2.',
        'Put dried kelp blocks in all 8 fuel hoppers, then connect the kelp. Container slices hold their blocks until you collect, so each needs about 505 to get through its first charge.',
      ],
      check: 'Each container slice should run about 14.5 hours, then light its lamp and hold about 1,040 to 1,070 XP. Run the Schematic Verifier too. Lit bulbs, powered parts and lamps can show as wrong states; the file is a snapshot of a running machine.',
      gather: 'Also get 8 item frames; they aren’t in the block list. You need 120 Nether quartz, 6 slimeballs and 3 blaze rods. Any copper bulb should work in place of the oxidized ones. Eight smokers running nonstop use about 5,760 kelp an hour.',
    },
    {
      key: 'container', name: 'Spare container-based slice', access: 'Skip this unless you’re making the hybrid longer.',
      steps: [
        'Build it against the container-based end of the hybrid.',
        'Turn off the first 7 slots in the upper-left crafter, and make sure the lower-right one points down.',
        'Hang the item frame.',
        'Reset 1: break the far-left observer, and the bottom row between the two pistons.',
        'Reset 2: put the observer back facing up, in the lower of its two spots (where the hologram shows it). Wait a second.',
        'Reset 3: put the bottom row back to match the hologram: 3 blocks, the observer, the open trapdoor, then an empty space.',
        'Reset 4: the copper bulb should be off. If it’s lit, break it and place it again, then put back the comparator that sat on top.',
        'Add dried kelp blocks to the fuel hopper last.',
      ],
      check: 'If it spits out its blocks when the lamp turns on, the far-left observer is in the wrong spot. Do the reset again. The designer’s sign says a setup made only of these is not recommended.',
      gather: 'Also get 1 item frame. The sticky piston needs a slimeball.',
    },
  ],
  phaseOf: (x, y, z) => (z < 3 ? 'starter' : z < 25 ? (inCounterSlice(x, y, z) ? 'counter' : 'kelp') : z < 37 ? 'hybrid' : 'container'),
};
