// Survival build guide for XP Farms. Each phase is a separate machine, so you can stop after any of them.
export const guide = {
  size: [8, 10, 19],
  offset: [0, 0, 0],
  intro: 'Three XP farms, from day one to the full machine, plus a spare slice. Each one works without the others. Phase files put them side by side; to place one anywhere you like, use Download pieces on the 3D build tab. Not tested in-game on 26.4 yet, so try each one in creative first.',
  site: 'The four builds sit in a row, 8 wide and 19 deep. Leave room underneath phases 2 and 3: dried kelp drops out of the bottom, below the fuel hopper side, and needs a hopper or water stream to catch it. A kelp farm isn’t included.',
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
        'Put 557 dried kelp (8 stacks + 45) in the left of the two droppers that face each other. Smelt it in phase 1.',
        'Power the copper bulb at the far left once.',
        'Put dried kelp blocks in the hopper beside the smoker, and send kelp into the top hopper.',
        'Put a hopper or water stream under the open bottom to catch dried kelp.',
      ],
      check: 'The first run only smelts 64 items. After that it’s calibrated.',
      gather: 'Also get 1 item frame; it isn’t in the block list. You need 18 Nether quartz, a blaze rod for the bulbs, and glowstone for the lamp. The concrete can be any solid block.',
    },
    {
      key: 'hybrid', name: 'Modified hybrid', access: 'Build one slice at a time from one end. You can’t reach into a slice once both neighbors are up.',
      steps: [
        'Build the 6 container-based slices first. They start 2 layers higher than the counter-based ones.',
        'In each one, open the upper-left crafter and turn off the first 7 of the 9 slots. Leave the last 2 on.',
        'Build the 2 counter-based slices. They differ slightly from phase 2 (a second note block instead of the composter, for one), so follow the hologram, not your old build.',
        'In both, put 557 dried kelp in the left of the two facing droppers and power the far-left copper bulb once.',
        'Hang an empty item frame in all 8 slices, in the same spot as phase 2.',
        'Put dried kelp blocks in all 8 fuel hoppers, then connect the kelp.',
      ],
      check: 'Run the Schematic Verifier. Lit bulbs, powered parts and lamps can show as wrong states; the file is a snapshot of a running machine.',
      gather: 'Also get 8 item frames; they aren’t in the block list. You need 120 Nether quartz, 6 slimeballs and 3 blaze rods. Any copper bulb should work in place of the oxidized ones. Eight smokers running nonstop use about 5,760 kelp an hour.',
    },
    {
      key: 'container', name: 'Spare container-based slice', access: 'Skip this unless you’re making the hybrid longer.',
      steps: [
        'Build it against the container-based end of the hybrid.',
        'Turn off the first 7 slots in the upper-left crafter, and make sure the lower-right one points down.',
        'Hang the item frame and add dried kelp blocks to the fuel hopper.',
      ],
      check: 'The designer’s sign says a setup made only of these is not recommended.',
      gather: 'Also get 1 item frame. The sticky piston needs a slimeball.',
    },
  ],
  phaseOf: (x, y, z) => (z < 4 ? 'starter' : z < 7 ? 'counter' : z < 17 ? 'hybrid' : 'container'),
};
