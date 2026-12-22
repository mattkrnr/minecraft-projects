// Survival build guide for Suburban Home. Coordinates are the ones used in designs/suburban.js
// (x east, z south, y up); `offset` turns model cells into them.
import { baseId } from '../blocks.js';
import { suburbanLayout } from '../designs/suburban.js';

// One guide for every version of the house: positions come from the same layout numbers as the design.
export function makeSuburbanGuide(opts = {}) {
  const L = suburbanLayout(opts), { zb, zp, zf, zg, zgw, yc, dz } = L, depth = L.Z1 + 42, high = L.H - 5;
  return {
  size: [88, L.H, depth],
  offset: [-20, -5, -41],
  intro: `An 88 × ${depth} lot with the front facing south. Needs Minecraft 1.21.4 or later, for the pale oak fences. Covers the basement, the exterior, the main floor walls, doors and floors, the yard and the sheds. The furnished versions add furniture at the same origin.`,
  site: `Pick flat grass at least 88 blocks east–west and ${depth} north–south, with ${high} blocks of open air above. The origin is the northwest corner at the basement floor. Set its Y to 5 below your grass blocks, so the lawn you already have counts as built.`,
  phases: [
    {
      key: 'basement', name: 'Basement', access: 'Dig it out first, while there’s nothing above you. The stairs come up into the kitchen later.',
      steps: [
        'Dig the basement 6 blocks deep under the house. The garage and the front porch have no basement.',
        'Layer 0 (the basement floor): spruce, with smooth stone in the boiler room and storage.',
        'Layers 1 to 4: outer walls, then the storage, boiler and gaming nook walls. The bar wall is white quartz.',
        'Build the stairs inside the boiler room. Fill under each step as you go.',
        'Layer 5: the white ceiling and glowstone lights. Over the storage room, joists go on every other row.',
        'Add the beam and columns, the bar, the furniture and the barrels.',
      ],
      check: 'Walk from the bottom of the stairs to every area. Light every dark corner before the main floor closes the top.',
      gather: 'Green terracotta: 8 terracotta + 1 green dye (cactus smelted). Quartz and glowstone come from the Nether. Nothing in the basement uses sand.',
    },
    {
      key: 'ground', name: 'Ground and paths', access: 'Everything is on one layer, so nothing can trap you.',
      steps: [
        'Stay on layer 0. Where your land is already grass, there is nothing to place.',
        'Dig out the house footprint, driveway, front walk, planting beds, patio and stepping stones first. Easy Place can’t swap a block that’s already there.',
        'Fill them in: dirt under the house, then the driveway, walk, beds, patio and the spruce floors of the two sheds.',
        'Light the lot with torches so nothing spawns while you work.',
      ],
      check: 'Walk from the driveway to the front step, and from the patio to the back shed. Moving the house is easy now and painful later.',
      gather: 'Gray concrete: 4 sand + 4 gravel + 1 gray dye makes 8 powder, then touch it with water. If you need extra grass blocks, use Silk Touch.',
    },
    {
      key: 'shell', name: 'Floors and walls', access: 'Leave the window and door openings empty. They are your way in and out.',
      steps: [
        'Layer 0 in the garage: its smooth stone floor sits one block below the house, level with the driveway.', 'Layer 1: lay the house floors and the smooth stone foundation, including the brick porch floor. The floor pattern changes by version.',
        'Layers 2 to 6: raise the walls one layer at a time, from inside, so you can stand on the floor.',
        'Put torches in the garage and main house.',
        'Check the stairs at the top corners of the garage doors by hand. Easy Place can face them the wrong way.',
      ],
      check: 'Stand in every room and look for dark corners. Run the Schematic Verifier before going up.',
      gather: 'The blue-gray walls are clay blocks. Each clay block you mine drops 4 balls, which craft back into 1 block. Smooth stone comes from a furnace. The porch wall and garage doors are birch planks.',
    },
    {
      key: 'rooms', name: 'Room walls and doors', access: 'Do this before the ceiling, so you can work from above and keep an eye on every room.',
      steps: [
        'Layer 2: lay out every wall first and walk through the rooms. The gaps are doorways.',
        'Layers 2 to 6: raise the walls. The wide doorways are 3 blocks tall.',
        'Place the doors by hand if Easy Place turns them the wrong way.',
        'Build the fireplace on the left end wall, lined up with the hall that looks at it. The bricks behind it are part of the outside wall.',
        'The garage door is in the fireplace room. Put the stone step under it on the garage side.',
        'Put a torch in every room, closets and stairwell included.',
      ],
      check: 'Walk from the front door to every room. The stairwell off the hall is empty until the basement is added.',
      gather: 'Polished diorite: mine diorite underground, then turn 4 into 4 polished at a crafting table or use a stonecutter. A campfire is 3 sticks, 1 coal or charcoal and 3 logs.',
    },
    {
      key: 'openings', name: 'Ceiling, windows and porch', access: 'Finish the inside first, then the porch. The front door and both sliders let you in and out.',
      steps: [
        'Layer 7: place the birch ceiling. Stand on top of the walls and work inward.',
        'Place torches on top of the ceiling, every 8 blocks along the middle. This is the attic floor, and the roof is about to close over it.',
        'Fill in the window panes, then place the front door and the slider doors from outside.',
        'Build the porch: post, beam, step, two spruce chairs and the hanging lantern.',
        'Add the dark shutters beside the front windows. They are trapdoors, so right-click each one open.',
      ],
      check: 'Torches on the ceiling? The attic is up to 4 blocks tall, so mobs can spawn in it. Easy Place won’t remind you, because the torches aren’t in the schematic.',
      gather: '6 gray stained glass makes 16 panes.',
    },
    {
      key: 'roof', name: 'Roof and chimneys', access: 'The roof rises half a block per row, so you can walk up it as you build. No scaffolding needed beyond getting onto the first row.',
      steps: [
        'Build both brick stacks first. The end one carries on up from the fireplace. The tall one starts inside the attic.',
        'Fill in the clay triangles at the two ends of the house.',
        'Layer 6: hang the quartz slabs along the front and back edges.',
        'Start at the back edge and work up, then do the front. Rows alternate: slab, full block, slab.',
        'Place the skylights as you reach them, and close the top row last.',
        'Add the downspouts at the corners.',
      ],
      check: 'Before closing the top row, look into the attic once more for torches. Mobs can also spawn on the roof’s full-block rows, so light it or the yard well.',
      gather: 'Use a stonecutter: 1 cobbled deepslate makes 2 slabs. Smooth quartz is quartz blocks smelted in a furnace.',
    },
    {
      key: 'backyard', name: 'Deck and patio', access: 'All at ground level.',
      steps: [
        'Build the deck floor, then its railing, steps and lanterns.',
        'Build the landing and steps at the back slider, with the dark railings.',
        'Add the chairs, side table, smoker and AC unit.',
        'Run the iron bar fence line on the right side of the house.',
      ],
      check: 'Walk up the deck steps and the slider steps. Grass under the deck turns to dirt by itself, so ignore the verifier there.',
      gather: 'The green chair is a waxed oxidized cut copper stair. Oxidizing takes a long time, so start one early or swap the block.',
    },
    {
      key: 'sheds', name: 'Sheds and bins', access: 'Place each shed’s doors before its roof, and light the inside before closing the top.',
      steps: [
        'Back shed: walls, window panes, then the double doors.',
        'Put a torch inside, then build the roof from both edges to the middle.',
        'Do the same for the side shed. Its roof mixes spruce and mossy cobblestone.',
        'Add the trash and recycling bins.',
      ],
      check: 'Open both sets of doors and look inside for dark spots.',
      gather: 'Mossy cobblestone is cobblestone plus a vine or a moss block.',
    },
    {
      key: 'planting', name: 'Garden beds', access: 'Work from the house outward so you don’t have to climb over bushes.',
      steps: [
        'Build the red Japanese maple by the porch: a fence post with nether wart blocks over it.',
        'Place the bushes along the right wing and by the back shed.',
        'Fill in the azaleas and ferns, then the wild grass on the east edge of the lot.',
      ],
      check: 'Make sure you can still walk to the front door.',
      gather: 'Bring shears for leaves, ferns and grass. Leaves you place by hand never decay.',
    },
    {
      key: 'trees', name: 'Trees', access: 'Trunk first, then climb with scaffolding beside it. Fill leaves from the bottom up, and take the scaffolding down last.',
      steps: [
        'Start with the small dogwood on the front lawn for practice.',
        'Build the big pine beside the driveway.',
        'Build the back and side trees one at a time. Finish each before starting the next.',
        'Use All Below here instead of Single Layer, so you can see where the trunk is.',
      ],
      check: 'The verifier may mark leaves near trunks as the wrong state. If the block type is right, leave it.',
      gather: 'This is the biggest gathering job after the lawn. Shears with Unbreaking help a lot. You can stop before this phase and still have a finished house.',
    },
  ],
  // Which phase a block belongs to. Works from position and type, so edits to the build still land somewhere sensible.
  phaseOf(x, y, z, state) {
    const b = baseId(state), leaf = b.endsWith('_leaves');
    if (y === 0 && x >= 1 && x <= 14 && z > zgw && z <= zg) return 'shell'; // the garage floor, a step below the house
    if (y < 0 || (y === 0 && x >= 0 && x <= 53 && z >= 1 && z <= zf && b !== 'dirt')) return 'basement';
    if (y <= 0) return 'ground';
    if (b.endsWith('_log')) return 'trees';
    if (leaf) return y <= 4 ? 'planting' : 'trees';
    if (['azalea', 'fern', 'short_grass', 'nether_wart_block'].includes(b) || (x === 20 && z === 24 + dz)) return 'planting';
    if ((x <= -5 && z >= 19 + dz && z <= 27 + dz) || (z <= -26 && x >= 1 && x <= 15)) return 'sheds';
    const inHouse = x >= 0 && x <= 53 && z >= 0 && z <= zg + 1;
    const bump = z === 0 && x >= 30 && x <= 36;
    if (y <= yc - 1 && b !== 'smooth_quartz_slab' && b !== 'pale_oak_fence' && (z < 0 || x > 54 || (z === 0 && !bump))) return 'backyard';
    if (y >= yc) return y === yc && b === 'birch_planks' ? 'openings' : 'roof';
    if (b === 'smooth_quartz_slab' || !inHouse) return 'roof';
    if (y >= 2 && b !== 'clay' && x >= 1 && x <= 52 && z >= 2 && z <= (x <= 15 ? zg - 1 : x <= 29 ? zp - 1 : zf - 1)) return 'rooms';
    if (/(_pane|_door|_trapdoor|_fence|_slab)$/.test(b) || b === 'lantern' || b === 'spruce_stairs' || b === 'birch_stairs' || (z === zg && x >= 16 && x <= 29 && y === yc - 1)) return 'openings';
    return 'shell';
  },
};
}

export const guide = makeSuburbanGuide();
