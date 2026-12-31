// Survival build guide for Craftorio: Hub first, then one shop at a time, then the grounds.
// Coordinates are the ones used in designs/craftorio.js (x east, z south, Hub centered on 0, 0).
import { baseId } from '../blocks.js';
import { BUILDINGS, buildCraftorio } from '../designs/craftorio.js';
import { BRIDGES, lanes } from '../designs/craftorio-bridges.js';
import { FILTERS_BY_ROW, FILTER_ROWS, SORTED, LEFTOVERS, placeSorter, sorterItems } from '../designs/craftorio-sorter.js';
import { itemId } from '../designs/craftorio-recipes.js';
import { CRAFTERS, inCrafter } from '../designs/craftorio-crafters.js';
import { lineClocks } from '../designs/craftorio-lines.js';
import { LANES, CLOCKS, CLOCK_ITEMS, inRails, railsKnown } from '../designs/craftorio-rails.js';

// The sorter's own blocks, and which of its phases each belongs to.
const sorter = new Map(); { const put = (x, y, z) => sorter.set(`${x},${y},${z}`, z >= 11 && x > 0 || (y === 4 && (x === 22 || z === 10)) || (y >= 4 && y <= 5 && z === -5) ? 'hub-golems' : 'hub-sorters'); placeSorter({ set: put, fill: (a, b, c, d, e, f) => { for (let x = Math.min(a, d); x <= Math.max(a, d); x++) for (let y = b; y <= e; y++) for (let z = Math.min(c, f); z <= Math.max(c, f); z++) put(x, y, z); } }); }
const clockItems = (name) => CLOCKS.find(c => c.name === name).items || CLOCK_ITEMS;
const SHOPS = [
  { key: 'sawmill', floors: [6], top: 12, name: 'Sawmill', side: 'north', roof: 'Build the timber gable from the long edges to the ridge. Put torches all over the attic floor before you close it. Then build the saw blade on top and the log hoist on the west side.', high: 'The blade stands well above the ridge. Scaffold up both sides of it.', gather: 'Stripped spruce logs are the timber frame. Use an axe on spruce logs after placing them, or strip them first.' },
  { key: 'stonemason', floors: [6, 12, 18], top: 24, name: 'Stonemason', side: 'east', roof: 'Build the sloped edges. Put torches on the ceiling below before the flat deck covers it. Then build the three brick chimneys, then the quarry crane.', high: 'Build the crane legs and beams before hanging the quartz block from them.', gather: 'Smooth stone is stone smelted a second time, so start the furnaces early.' },
  { key: 'redstone', floors: [9, 18, 27], top: 36, name: 'Redstone Works', side: 'south', roof: 'Build the round base, then the core and its red glass shell together, then the four leaning pylons.', high: 'Put the lamps and redstone blocks in before closing each ring of glass. You can’t reach them afterward.', gather: 'Redstone lamps need glowstone, so plan a Nether trip. Tinted glass uses amethyst shards.' },
  { key: 'compaction', floors: [9, 18], top: 27, name: 'Compaction & Utility', side: 'west', roof: 'Build the press base and posts, then the block and plate, then the ram and the top. The two silos can go up any time.', high: 'Build the press from the bottom up. The plate and ram hang in the middle, so use scaffolding inside the posts.', gather: 'This is the most quartz-heavy shop. Yellow and black concrete make the hazard stripes.' },
];
const shopPhases = SHOPS.flatMap((s) => [
  {
    key: `${s.key}-walls`, group: s.name, name: 'Walls and floors', access: 'Finish one floor and light it before you start the next.',
    steps: [
      `The ${s.name} stands ${s.side} of the Hub. Lay the ground floor.`,
      'Raise the walls and outside trim together, one layer at a time, from inside.',
      'Keep the 3-wide door on the far side clear, and the wide opening that faces the Hub.',
      `Layer ${s.floors[0]}: lay the second floor around the ladder hole in the corner. Place the ladder as you go up.`,
      'Put torches on both floors, then raise the second story.',
      ...(s.floors.length > 1 ? [`Layer${s.floors.length > 2 ? 's' : ''} ${s.floors.slice(1).join(' and ')}: do the same for the next floor${s.floors.length > 2 ? 's' : ''}. Light each one before you go higher.`] : []),
    ],
    check: 'The opening facing the Hub should line up with the Hub’s own opening. Check this before you go on to the bridge.',
    gather: s.gather,
  },
  {
    key: `${s.key}-crafters`, group: s.name, name: 'Autocrafters', access: 'Do this before the roof, while there’s light and headroom. Leave every lever switched on (that’s off for the crafter) until its settings are done.',
    steps: [
      'Build one crafter first and get it running before you build the rest.',
      'Place each layer from the floor up. Put the sticky piston in before the observer it pushes, and the lectern’s book in while you can still reach it.',
      'Put a book and quill with 15 pages in each lectern and turn it to page 9.',
      'Lock the empty slots in each crafter, using the settings below.',
      ...(s.key === 'sawmill' || s.key === 'stonemason' ? ['Each small crafter has a chiseled bookshelf beside it. Put one book in the bottom middle slot, and nothing else. It keeps about 600 items in the shop’s barrel before any go to storage.'] : []),
      ...(s.key !== 'sawmill' ? ['In each filter hopper, put 41 of the crafter’s ingredient in the first slot. Fill the other four slots with one renamed stick each, all with different names. The honey filter takes 10 bottles.'] : []),
      s.key === 'sawmill' ? 'The rails fill the inputs. To get signs, fences, barrels and scaffolding going sooner, put a stack of each ingredient in their droppers yourself.' : 'The hopper line fills these by itself.',
      'Put one full recipe in each lane crafter by hand. It holds that until every lane has stock, then keeps itself going.',
      'Flip the lever last. A crafter that starts before its lectern shows page 9 crafts the wrong thing and jams.',
    ],
    check: 'Each one should craft, then stop by itself at its stock: about 600 items in the Stonemason, about two stacks in Compaction and Redstone Works. If one jams, switch it off, empty the crafter, check the page and the locked slots, and start it again.',
    gather: 'Each crafter also needs a 15-page book and quill, which isn’t in the list. ' + (s.key === 'sawmill' ? 'The lane crafters have hoppers on top instead of barrels, for the rails.' : s.key === 'stonemason' ? 'You need 35 books, 41 filter items for each of the 35 crafters, and 140 renamed sticks.' : (() => { const own = CRAFTERS.filter(c => c.shop === s.key), n = own.reduce((t, c) => t + c.inputs.filter(i => !i.direct).length, 0); return `There are ${own.length} crafters with ${n} filters between them. Every filter takes 41 items and 4 renamed sticks, so ${n * 4} sticks.${s.key === 'compaction' ? ' The blast furnace crafter is in here too, because the Stonemason has no room for its nine lanes.' : ''}`; })()),
  },
  {
    key: `${s.key}-roof`, group: s.name, name: 'Roof', access: s.high,
    steps: [`Layer ${s.top}: close the top of the building. Light the top floor first.`, s.roof, 'Take the scaffolding down from the top.'],
    check: 'Look at it from the Hub side and the far side. Stairs placed by Easy Place sometimes face the wrong way.',
    gather: 'Check the layer list below and carry one or two layers at a time.',
  },
  {
    key: `${s.key}-bridge`, group: s.name, name: 'Bridge to the Hub', access: 'Build the lower deck, then the posts, then the upper deck. Walk on each deck to build the next.',
    steps: [
      'Lay the lower deck on layers 0 and 1. Each powered rail sits on a redstone block.',
      'Build the four frames and the beams between them.',
      'Lay the upper deck on layers 7 and 8, directly above the lower one.',
      'Add the glass roof with its copper ribs.',
    ],
    check: 'Send a minecart along a few lanes of each deck. It should make it all the way across.',
    gather: 'Rails need a lot of iron, and powered rails need gold. You can lay only the lanes you need now and add the rest later.',
  },
  ...(s.key === 'sawmill' ? [{
    key: 'sawmill-rails', group: s.name, name: 'Rails', access: 'Needs the Hub’s filter line and the bridge. The second-floor tracks run in the attic floor, so get up there through the roof space.',
    steps: [
      'Place the hoppers, track beds and the launch clock first. Every hopper has a direction, so sneak and check each one.',
      `Lay one lane at a time, from the Hub to its far end, in this order: ${LANES.filter(l => l.shop === 'sawmill').map(l => l.name.toLowerCase()).join(', ')}. Lanes next to each other tangle if you lay them side by side.`,
      `Put ${clockItems('Sawmill, planks express')} of any item in one hopper of the clock. It has to be a different number from the Hub’s clocks.`,
      'Put exactly one chest minecart on each lane. Two on a lane will jam.',
      'Fill the two planks barrels in the Hub once by hand, so nothing waits on the first planks.',
      'Keep the logs, bamboo and string barrels in the Hub stocked until the farms are hooked up.',
    ],
    check: 'About every minute and a half the carts at the Hub should leave together, and all of them should come back.',
    gather: '10 chest minecarts, which aren’t in the list. The powered rails take most of the gold.',
  }] : []),
  ...(s.key === 'stonemason' ? [{
    key: 'stonemason-rails', group: s.name, name: 'Stone line and rails', access: 'Needs the crafters and the bridge. Work from the top floor down, the way the items go.',
    steps: [
      'Run the hopper line from the top: along one wall and back along the other on each floor, then down to the next. Sneak and check every direction.',
      'Add the four hoppers under each crafter. They drop what it makes into the line one floor down.',
      'Under the dust that runs over those hoppers, the floor is glass. Keep it glass, or the line below locks up.',
      `Fill the clocks: ${clockItems('Stonemason, top')} of any item in the one at the top, ${clockItems('Stonemason, ground floor')} in the one by the track on the ground floor, and ${clockItems('Stonemason, valve 1')} in the valve clock on each floor.`,
      'Lay both lanes from the Hub to the shop, one at a time, and put one chest minecart on each.',
      'Fill the barrel over the Hub’s second floor with stone, cobblestone, cobbled deepslate, quartz, smooth stone and smooth quartz.',
    ],
    check: 'Two things to look for: the carts wait at both ends until a clock sends them off, and each filter still has its 41 items after an hour.',
    gather: '2 chest minecarts. Each floor has a lever by its valve clock. Leave it off for a slow, even trickle to storage, or switch it on to send everything above the shop’s stock at once.',
  }] : []),
  ...(['compaction', 'redstone'].includes(s.key) ? [{
    key: `${s.key}-rails`, group: s.name, name: 'Mixed line and rails', access: 'Needs the crafters and the bridge. Work from the top floor down, the way the items go.',
    steps: [
      'Build the lift beside the door on the Hub side: a dropper that feeds a column of water over soul sand, all the way to the top floor. Use a water bucket on every block of it.',
      'Run the hopper line from the top of the lift: past both rows of crafters on each floor, then down to the next. Sneak and check every direction.',
      'Add the hoppers under each crafter. They drop what it makes into the line one floor down.',
      ...(s.key === 'redstone' ? ['The bow crafter is different: its pipe goes straight down to the dispenser crafter, because bows don’t stack and no filter can hold them.'] : []),
      'Build the two torch towers at the ends of the crafter rows. They open the crafters’ output hoppers for a moment with every beat of the valve clocks.',
      `Fill the four clocks on the ground floor, from left to right as you face the Hub: ${lineClocks().filter(c => c.part === s.key).map(c => `${c.items} for the ${c.name.split(', ')[1]}`).join(', ')}. Any item works.`,
      'Lay both lanes, one at a time, and put one chest minecart on each.',
      'Put one of each ingredient in the lane crafters, then flip the levers.',
    ],
    check: 'The line should never fill up. If it does, look at the cart at the end: it has to leave with every beat of its clock.',
    gather: '2 chest minecarts. If you pasted the shop, break the soul sand under the lift and place it again, so the bubbles start.',
  }] : []),
]);

export const guide = {
  size: [158, 61, 158],
  offset: [-79, 0, -79],
  intro: 'A 158 × 158 site, about 87,000 blocks. The Hub comes first, with its item sorter inside. Then each shop is its own set of phases. Start with the Sawmill: it’s the first one that runs by itself, from logs, bamboo and string to 15 finished items. Then the Stonemason, Compaction and Redstone Works, in that order: one mix of raw items travels through all three, each takes what it needs, and what’s left goes to storage. Every shop keeps stock first and sends the rest on. The shops hold 91 autocrafters, one per recipe.',
  site: 'Pick flat ground at least 158 blocks each way, with 61 blocks of open air above. The origin is the northwest corner. Set its Y to the height of the existing grass blocks, not the air above them. On a swamp, fill the water first.',
  phases: [
    {
      key: 'hub-walls', group: 'Sorting Hub', name: 'Ground floor', access: 'The two doors are on the north wall. The four wide openings lead to the shops, so block them off at night until the bridges are built.',
      steps: [
        'Find the middle of the site and lay the Hub floor on layer 0.',
        'Layers 1 to 6: raise the walls, pillars and outside trim together, from inside.',
        'Place the ladder in the southeast corner as the wall goes up.',
        'Light the floor with torches.',
      ],
      check: 'Stand in each opening and look straight out. Nothing on the site should be in the way for 16 blocks.',
      gather: 'Deepslate bricks and polished deepslate both come from cobbled deepslate in a stonecutter. Grass outside the buildings may show as extra until the grounds are done. Ignore it.',
    },
    {
      key: 'hub-sorters', group: 'Sorting Hub', name: 'Item filters', access: 'Build these before the second floor. Work from the back of a row toward the barrels, and from the floor up.',
      steps: [
        'Build four filters at the east end of the south row first, with a few hoppers of line over them, and test them before you build the rest.',
        'In each slice: barrel, hopper and barrel in front, the locked hopper and the filter hopper above them, and the torch, repeater and dust behind.',
        'In each filter hopper, put one of its item in the first slot and one renamed stick in each of the other four, all with different names. The filter map below says which item goes where. A filter keeps the first 41 it gets (10 for signs) and passes on the rest.',
        'Never leave a filter hopper empty under the line, or it fills with junk. If you don’t have its item yet, put a fifth renamed stick in the first slot.',
        'Drop a mix of items in the line. Past its first 41, each item should land in its own barrels, and other items should go by.',
        'If that works, build the rest: south row from east to west, middle row from west to east, north row from east to west.',
        'Run the line under the ceiling over all three rows, then down by the west wall into the overflow barrel. Every hopper points the way the line runs.',
        'Add the storage alarm: a comparator on the overflow barrel, dust, a repeater, two lamps and a bell.',
      ],
      check: 'Every torch behind the filters should be lit when nothing comes in. A dark one means that filter has too much in it or a filler is missing.',
      gather: `You need ${SORTED.length} × 4 renamed sticks. Rename a stack at a time, a different name for each slot, plus a few spares under a fifth name.`,
    },
    {
      key: 'hub-golems', group: 'Sorting Hub', name: 'Golem bays', access: 'Two sealed bays by the south wall, for shulker boxes and anything without a filter. If you’re inside, stand on a temporary block to climb out over the chests.',
      steps: [
        'Place the chests, then the hoppers under and beside the overflow chests.',
        'Run the hopper line that starts under the end of the main line: along the ceiling between the north and middle rows, then down the east side to the first copper chest.',
        'Make 3 golems per aisle: a copper block with a carved pumpkin on top. Break the extra copper chest each one leaves.',
        'Wax all of them with honeycomb so they don’t freeze into statues.',
        'Drop in a shulker box. It should end up in one of the chests.',
      ],
      check: 'If the golems ever stop, nothing else does: what they can’t take runs on to the overflow barrel, and the alarm goes off.',
      gather: 'Each golem takes 1 copper block, 1 carved pumpkin and 1 honeycomb. None of those are in the list below. Golems pick a chest for each new item themselves.',
    },
    {
      key: 'hub-upper', group: 'Sorting Hub', name: 'Second floor', access: 'Use the ladder in the southeast corner. Leave its hole open.',
      steps: [
        'Layer 7: lay the second floor, with the hanging lanterns under it. Leave the holes for the hopper columns, and use glass where the plan has it: dust on a solid block there would hold up the sorter’s line below.',
        'Layers 8 to 13: raise the upper walls.',
      ],
      check: 'Put a few stacks in the overflow barrel. The lamps should light up.',
      gather: 'The tracks on this floor belong to the shops. Lay each pair when you build its shop.',
    },
    {
      key: 'hub-line', group: 'Sorting Hub', name: 'Filter line', access: 'It hangs up to 6 blocks above the second floor. Use scaffolding, and build it before the roof.',
      steps: [
        'Place the long hopper line, the seven filters under it and the chains that lead north to the lanes.',
        'In each filter hopper, put 41 of its item in the first slot. Fill the other four slots with one renamed stick each, all with different names.',
        `Build the six launch clocks and their dust. Put ${CLOCK_ITEMS} of any item in each, in the hopper next to the redstone block.`,
        `Build the small seventh clock near the east end of the line and put ${clockItems('Hub, share')} items in it. It opens the side exit under the Sawmill’s output half of the time, so sticks, chests and slabs also go straight to the Redstone Works.`,
        'Run the hoppers from that side exit through the Hub’s second floor to the south wall, down through both floors and into the side of the cart to the Redstone Works.',
        'Drop a few mixed items in the east end of the line and watch where they go.',
      ],
      check: 'Each filter should keep its 41 items. If one drains, look at its redstone torch: it has to be lit.',
      gather: 'You need 28 renamed sticks and an anvil. From east to west the filters are bamboo, string, slabs, sticks, planks, planks, logs.',
    },
    {
      key: 'hub-roof', group: 'Sorting Hub', name: 'Roof, clock and dome', access: 'Use the flat roof as your work deck. Build the dome with scaffolding inside the drum, and leave one gap to climb out.',
      steps: [
        'Build the sloped edges. Put torches on the ceiling below before the flat deck covers it, because the gap is 4 blocks tall.',
        'Build the four corner turrets.',
        'Raise the round drum and its four clock faces.',
        'Light the inside of the drum, then build the dome one ring at a time, with the small lantern on top.',
        'Take the scaffolding out through the gap, then close it.',
      ],
      check: 'All four clocks should read 3:00.',
      gather: 'The dome is waxed oxidized copper. Use honeycomb on it once it’s fully green, or use fresh copper and wait.',
    },
    ...shopPhases,
    {
      key: 'paths', group: 'Grounds', name: 'Paths and lamps', access: 'All at ground level.',
      steps: ['Lay the square path around the Hub and the links to each door.', 'Lay the round walkway near the edge.', 'Place the lamp posts. Each is three walls with a lantern on top.'],
      check: 'Walk from the Hub to every shop door.', gather: 'Dig out the grass first. Easy Place can’t swap a block that’s already there.',
    },
    {
      key: 'loop', group: 'Grounds', name: 'Rail loop and stations', access: 'Lay the whole loop before the station roofs, so you can ride it to check.',
      steps: ['Lay the gravel bed and the rails. Fix any rail that curves the wrong way by placing it again.', 'Build the stop at each station, with its button and barrel.', 'Ride the loop clockwise and test all four stops.', 'Build the four station roofs.'],
      check: 'The cart should hold at each stop until you press the button.', gather: 'Put spare minecarts in the station barrels.',
    },
    {
      key: 'gardens', group: 'Grounds', name: 'Garden plazas', access: 'Work from the fountain outward.',
      steps: ['Lay both round floors, northeast and southwest.', 'Build the fountains and fill them with water.', 'Add the trees, planters, benches and lamps.'],
      check: 'The fountain water should sit still inside its ring.', gather: 'Bring 2 water buckets and make an endless source nearby.',
    },
    {
      key: 'yards', group: 'Grounds', name: 'Tank yards', access: 'Build the pipes after both neighboring shops are up, because each pipe ends on a shop wall.',
      steps: ['Lay both round floors, northwest and southeast.', 'Build the tanks and the smokestacks. Both are hollow, so scaffold up inside and leave a gap to get out.', 'Run the pipes to the shop walls.'],
      check: 'Light the campfires on the smokestacks last.', gather: 'The smokestacks use most of the bricks on the site.',
    },
    {
      key: 'green', group: 'Grounds', name: 'Trees and hedges', access: 'Trunks first, then leaves from the bottom up.',
      steps: ['Place the hedges between the buttresses.', 'Plant the trees inside the loop.'],
      check: 'Make sure no tree hangs over the rail loop.', gather: 'Use shears for leaves. You can also grow real oaks instead of copying each tree.',
    },
  ],
  phaseOf(x, y, z, state) {
    if (!railsKnown()) buildCraftorio();
    const part = inRails(x, y, z); if (part) return part === 'hub' ? 'hub-line' : `${part}-rails`;
    if (inCrafter(x, y, z)) return `${BUILDINGS.slice(1).find(bd => x > bd.x0 && x < bd.x0 + bd.w && z > bd.z0 && z < bd.z0 + bd.d).key}-crafters`;
    const b = baseId(state), rail = /rail$/.test(b);
    const r = Math.hypot(x + .5, z + .5), at = (cx, cz) => Math.hypot(x - cx, z - cz) <= 14.5;
    const inBox = (bd, pad) => x >= bd.x0 - pad && x < bd.x0 + bd.w + pad && z >= bd.z0 - pad && z < bd.z0 + bd.d + pad;
    if (at(39, -40) || at(-40, 39)) return 'gardens';
    if (at(-40, -40) || at(39, 39)) return 'yards';
    if (r > 73.2 || (r > 69.5 && Math.min(Math.abs(x + .5), Math.abs(z + .5)) < 10 && y > 0 && !/(_wall|^lantern)$/.test(b))) return 'loop';
    if (b === 'oak_log' || b === 'oak_leaves') return 'green';
    // Pipes from the tank yards run along these lines to the shop walls.
    const pipe = (v) => [-46, -44, 43, 45].includes(v), shop = BUILDINGS.slice(1).find(bd => inBox(bd, 0));
    if (!shop && y >= 1 && y <= 5 && ((pipe(z) && Math.abs(x) >= 20 && Math.abs(x) < 40 && (y === 5 || Math.abs(x) > 23)) || (pipe(x) && Math.abs(z) >= 20 && Math.abs(z) < 40 && (y === 5 || Math.abs(z) > 23)))) return 'yards';
    // Bridges, including the rails that run 4 blocks into each building.
    for (const br of BRIDGES) {
      const alongX = br.hubSide === 'east' || br.hubSide === 'west', sign = br.hubSide === 'north' || br.hubSide === 'west' ? -1 : 1;
      const t = alongX ? x : z, k = alongX ? z : x, hub = { north: -16, south: 15, west: -24, east: 23 }[br.hubSide];
      const i = (t - hub) * sign, [p, q] = lanes(br);
      if (k >= p - 2 && k <= q + 2 && y <= 12 && ((i > 0 && i < 17) || (rail && (y === 1 || y === 8) && k >= p && k <= q && i >= -4 && i <= 20))) return `${br.key}-bridge`;
    }
    for (const bd of BUILDINGS) {
      const H = bd.floors * bd.fh, hub = bd.key === 'hub';
      const hoist = bd.key === 'sawmill' && x >= -30 && x < -20 && z >= -52 && z <= -37 && y >= 7;
      if (!inBox(bd, 3) && !hoist) continue;
      if (y === 0 && b === 'polished_andesite' && !inBox(bd, 0)) break; // a path
      if (b.endsWith('_wall') || (b === 'lantern' && y === 4 && !inBox(bd, 2))) break; // a lamp post
      if (y >= H || hoist) return `${bd.key}-roof`;
      if (!hub) return `${bd.key}-walls`;
      const own = hub && y <= 6 && sorter.get(`${x},${y},${z}`); if (own) return b === 'lantern' ? 'hub-upper' : own;
      const inside = x > -24 && x < 23 && z > -16 && z < 15;
      if (inside && y >= 1 && y <= 6 && b !== 'ladder') return 'hub-upper';
      return y >= 7 ? 'hub-upper' : 'hub-walls';
    }
    return 'paths';
  },
  // Which item each filter takes, in the order of the line. `items` is the planner's list, for whatever has no filter.
  chestMap(items) {
    const ids = new Set([...SORTED.map(f => f.id), ...LEFTOVERS.map(itemId)]), rest = [...new Set([...LEFTOVERS, ...items.map(i => i.name).filter(n => !ids.has(itemId(n)))])], end = { west: 'east', east: 'west' };
    return [...FILTERS_BY_ROW.map((row, n) => { const { key, flow } = FILTER_ROWS[n]; return { name: `${key[0].toUpperCase()}${key.slice(1)} row`, note: `${row.length} filters, from the ${end[flow]} end`, numbered: true, items: row.map(f => { const c = sorterItems(f.item)[0][2]; return c === 41 ? f.item : `${f.item} (${c})`; }) }; }),
      { name: 'Golem bays', note: 'No filters. They sort these by themselves', items: rest }];
  },
  chestPhase: 'hub-sorters',
  // Settings for the crafters built in a phase, in model coords.
  crafterMap(phase) {
    const shop = phase.match(/^(.*)-crafters$/)?.[1]; if (!shop) return null;
    return CRAFTERS.filter(c => c.shop === shop).map(c => ({ name: c.name, makes: c.makes, small: c.small, floor: c.floor + 1, at: [c.at[0] + 79, c.at[1], c.at[2] + 79], locked: c.locked, lanes: c.inputs.map(i => i.item) }));
  },
};
