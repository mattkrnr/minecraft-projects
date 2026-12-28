// Block registry: approximate average colors (hand-picked flat colors, not game textures),
// families used by the palette picker, and stack sizes for the materials calculator.
// Unknown blocks still work: they get a grey color and stack 64.

const B = {};
function add(family, list) {
  for (const [id, color, extra] of list) B[id] = { id, color, family, ...(extra || {}) };
}

add('stone', [
  ['stone', '#7d7d7d'], ['cobblestone', '#7a7a7a'], ['mossy_cobblestone', '#6e7a5e'],
  ['smooth_stone', '#9e9e9e'], ['stone_bricks', '#7a7979'], ['mossy_stone_bricks', '#6d7660'],
  ['cracked_stone_bricks', '#767574'], ['chiseled_stone_bricks', '#777676'],
  ['andesite', '#888889'], ['polished_andesite', '#848786'], ['diorite', '#bcbcbd'], ['polished_diorite', '#c0c1c2'],
  ['granite', '#956755'], ['polished_granite', '#9a6a59'], ['tuff', '#6c6d66'], ['polished_tuff', '#626862'],
  ['tuff_bricks', '#62665f'], ['chiseled_tuff_bricks', '#646960'], ['calcite', '#dfe0dc'], ['dripstone_block', '#866b5c'],
]);
add('deepslate', [
  ['deepslate', '#505053'], ['cobbled_deepslate', '#4d4d50'], ['polished_deepslate', '#48484a'],
  ['deepslate_bricks', '#464646'], ['cracked_deepslate_bricks', '#434343'], ['deepslate_tiles', '#363637'],
  ['cracked_deepslate_tiles', '#343434'], ['chiseled_deepslate', '#363637'], ['reinforced_deepslate', '#4b5049'],
]);
add('quartz', [
  ['quartz_block', '#ece6df'], ['smooth_quartz', '#ece6df'], ['quartz_bricks', '#eae4dc'],
  ['quartz_pillar', '#ebe5de'], ['chiseled_quartz_block', '#e7e1da'],
]);
add('blackstone', [
  ['blackstone', '#2a2328'], ['polished_blackstone', '#35303b'], ['polished_blackstone_bricks', '#302a31'],
  ['chiseled_polished_blackstone', '#35303b'], ['gilded_blackstone', '#3a2e27'], ['basalt', '#515156'], ['polished_basalt', '#5a5a5d'],
]);
add('sandstone', [
  ['sandstone', '#d8cb9b'], ['cut_sandstone', '#d9cd9f'], ['smooth_sandstone', '#dcd0a6'], ['chiseled_sandstone', '#cdbb85'], ['chiseled_red_sandstone', '#b0601f'],
  ['red_sandstone', '#ba6621'], ['cut_red_sandstone', '#bd6a24'], ['smooth_red_sandstone', '#b5621f'],
  ['sand', '#dbcfa3'], ['red_sand', '#be6621'],
]);
add('brick', [
  ['bricks', '#976253'], ['mud_bricks', '#89684f'], ['mushroom_stem', '#cbc4b9'], ['packed_mud', '#8e6b50'], ['terracotta', '#985e43'],
  ['nether_bricks', '#2c1519'], ['red_nether_bricks', '#450709'], ['end_stone', '#dbdea0'], ['end_stone_bricks', '#dadd9e'],
  ['prismarine', '#63a29b'], ['prismarine_bricks', '#63ab9e'], ['dark_prismarine', '#335b4b'], ['purpur_block', '#a97da9'], ['purpur_pillar', '#ab80aa'],
]);
add('copper', [
  ['copper_block', '#c06c50'], ['cut_copper', '#bf6a4f'], ['chiseled_copper', '#b8654a'], ['copper_grate', '#c06c50', { see: true }],
  ['exposed_copper', '#a17e68'], ['exposed_cut_copper', '#9b7a65'], ['weathered_copper', '#6c996e'], ['weathered_cut_copper', '#6d916b'],
  ['oxidized_copper', '#52a385'], ['oxidized_cut_copper', '#4f9a7f'], ['copper_bulb', '#9c5739'],
  ['waxed_copper_block', '#c06c50'], ['waxed_cut_copper', '#bf6a4f'], ['waxed_chiseled_copper', '#b8654a'], ['waxed_copper_grate', '#c06c50', { see: true }],
  ['waxed_exposed_copper', '#a17e68'], ['waxed_exposed_cut_copper', '#9b7a65'], ['waxed_weathered_copper', '#6c996e'], ['waxed_oxidized_copper', '#52a385'],
  ['waxed_oxidized_cut_copper', '#4f9a7f'], ['waxed_copper_bulb', '#9c5739'], ['waxed_oxidized_copper_bulb', '#468669'],
]);
const woods = {
  oak: ['#a2834f', '#6d5533'], spruce: ['#735531', '#3a2615'], birch: ['#c0af79', '#d7d5cb'], jungle: ['#a07351', '#554419'],
  acacia: ['#a85a32', '#676157'], dark_oak: ['#422b14', '#3c2e1a'], mangrove: ['#753630', '#544333'], cherry: ['#e2b2ab', '#371b25'],
  pale_oak: ['#e3d9d4', '#8a817c'], bamboo: ['#c3ad53', '#7f8e33'], crimson: ['#653147', '#5d1a1e'], warped: ['#2b6963', '#3a3a4d'],
};
for (const [w, [plank, log]] of Object.entries(woods)) {
  const stem = w === 'crimson' || w === 'warped';
  add('wood', [
    [`${w}_planks`, plank], [`${w}_${stem ? 'hyphae' : 'wood'}`, log],
    [w === 'bamboo' ? 'bamboo_block' : stem ? `${w}_stem` : `${w}_log`, log],
    [stem ? `stripped_${w}_stem` : w === 'bamboo' ? 'stripped_bamboo_block' : `stripped_${w}_log`, plank],
  ]);
}
add('wood', [['bamboo_mosaic', '#be9f4c']]);
const dyes = {
  white: '#e9ecec', light_gray: '#8e8e86', gray: '#3e4447', black: '#141519', brown: '#724728', red: '#a12722', orange: '#f07613',
  yellow: '#f8c527', lime: '#70b919', green: '#546d1b', cyan: '#158991', light_blue: '#3aafd9', blue: '#35399d', purple: '#792aac',
  magenta: '#bd44b3', pink: '#ed8dac',
};
const terracottas = {
  white: '#d1b2a1', light_gray: '#876a61', gray: '#392a23', black: '#251610', brown: '#4d3324', red: '#8f3d2e', orange: '#a15325',
  yellow: '#ba8523', lime: '#677534', green: '#4c532a', cyan: '#575b5b', light_blue: '#716c89', blue: '#4a3b5b', purple: '#764656',
  magenta: '#95576c', pink: '#a14e4e',
};
for (const [c, hex] of Object.entries(dyes)) {
  add('wool', [[`${c}_wool`, hex], [`${c}_carpet`, hex, { shape: 'flat' }]]);
  add('concrete', [[`${c}_concrete`, shade(hex, -0.08)], [`${c}_concrete_powder`, shade(hex, 0.1)]]);
  add('glass', [[`${c}_stained_glass`, hex, { see: true }], [`${c}_stained_glass_pane`, hex, { see: true, shape: 'pane' }]]);
  add('terracotta', [[`${c}_terracotta`, terracottas[c]], [`${c}_glazed_terracotta`, shade(hex, -0.05)]]);
  add('utility', [[`${c}_shulker_box`, hex, { stack: 1 }], [`${c}_bed`, hex, { stack: 1, shape: 'half' }], [`${c}_wall_banner`, hex, { shape: 'small', stack: 16 }], [`${c}_candle`, hex, { shape: 'small' }]]);
}
add('glass', [['glass', '#c2dde3', { see: true }], ['glass_pane', '#c2dde3', { see: true, shape: 'pane' }], ['tinted_glass', '#2c2630', { see: true }]]);
add('natural', [
  ['grass_block', '#6a9a3f'], ['dirt', '#866043'], ['coarse_dirt', '#77553b'], ['podzol', '#5c3f18'], ['mud', '#3c393c'], ['clay', '#a0a6b3'],
  ['gravel', '#837f7e'], ['moss_block', '#596e2d'], ['moss_carpet', '#596e2d', { shape: 'flat' }], ['snow_block', '#f9fefe'], ['ice', '#91b7fd', { see: true }], ['packed_ice', '#8db4fa'], ['blue_ice', '#74a8fd'],
  ['water', '#3f76e4', { see: true }], ['bubble_column', '#6f9cf0', { see: true }], ['lava', '#d4600f'], ['obsidian', '#0f0b19'], ['crying_obsidian', '#200a3c'], ['netherrack', '#622626'],
  ['soul_sand', '#513e32'], ['soul_soil', '#4b392e'], ['glowstone', '#ab8654'], ['shroomlight', '#f19347'], ['sea_lantern', '#acc8be'],
  ['oak_leaves', '#4a7a2a', { see: true }], ['spruce_leaves', '#3b5d3b', { see: true }], ['birch_leaves', '#5d8a3c', { see: true }],
  ['jungle_leaves', '#4f8a22', { see: true }], ['dark_oak_leaves', '#3e6b22', { see: true }], ['cherry_leaves', '#e5aec6', { see: true }], ['azalea_leaves', '#5a7a2c', { see: true }],
  ['nether_wart_block', '#730a0a'], ['azalea', '#66802f', { shape: 'small' }], ['flowering_azalea', '#7c8a3c', { shape: 'small' }], ['potted_fern', '#5f8a3a', { shape: 'small' }], ['potted_azalea_bush', '#66802f', { shape: 'small' }], ['potted_flowering_azalea_bush', '#7c8a3c', { shape: 'small' }], ['potted_cactus', '#5a8a3a', { shape: 'small' }], ['potted_dead_bush', '#7a5a2c', { shape: 'small' }], ['potted_poppy', '#d0301f', { shape: 'small' }], ['potted_allium', '#b878e8', { shape: 'small' }], ['flowering_azalea_leaves', '#6c7f3a', { see: true }], ['fern', '#5f8a3a', { shape: 'small' }], ['short_grass', '#6a9a3f', { shape: 'small' }], ['dead_bush', '#7a5a2c', { shape: 'small' }],
  ['dandelion', '#ffd83a', { shape: 'small' }], ['poppy', '#d0301f', { shape: 'small' }], ['azure_bluet', '#dfe6d6', { shape: 'small' }], ['oxeye_daisy', '#eef0e2', { shape: 'small' }], ['cornflower', '#4a72d8', { shape: 'small' }], ['allium', '#b878e8', { shape: 'small' }],
  ['farmland', '#5a3a20'], ['nether_portal', '#8a35d6', { see: true }], ['melon', '#72931e'], ['pumpkin', '#c67618'], ['carved_pumpkin', '#c67618'],
  ['sugar_cane', '#95c165', { shape: 'small' }], ['bamboo', '#6f9a2b', { shape: 'small' }], ['kelp', '#578c2d', { shape: 'small' }], ['kelp_plant', '#578c2d', { shape: 'small' }],
  ['wheat', '#c9ab45', { shape: 'small' }], ['oak_sapling', '#4f7a2c', { shape: 'small' }], ['dried_kelp_block', '#323a26'], ['magma_block', '#8e3f1f'], ['crimson_nylium', '#821f1f'],
  ['spawner', '#24343f', { see: true }], ['cobweb', '#e4e9ea', { see: true }],
  ['hay_block', '#a68b0c'], ['bone_block', '#e1ddc9'], ['honeycomb_block', '#e5941e'], ['slime_block', '#70c05a', { see: true }],
]);
add('metal', [
  ['iron_block', '#dcdcdc'], ['gold_block', '#f6d03d'], ['diamond_block', '#62ede4'], ['emerald_block', '#2acb57'], ['lapis_block', '#1e438c'],
  ['redstone_block', '#af1805'], ['netherite_block', '#423d3f'], ['coal_block', '#101010'], ['amethyst_block', '#8562bf'],
  ['raw_iron_block', '#a6876b'], ['raw_copper_block', '#9a6a4f'], ['raw_gold_block', '#dda92e'], ['iron_bars', '#888a88', { see: true, shape: 'pane' }],
  ['chain', '#3d4350', { shape: 'small' }], ['iron_chain', '#3d4350', { shape: 'small' }], ['copper_chain', '#b8654a', { shape: 'small' }], ['heavy_core', '#4b4e56'],
]);
add('redstone', [
  ['redstone_lamp', '#5f3a1f'], ['observer', '#626262'], ['piston', '#9c8a6e'], ['sticky_piston', '#86955f'], ['dispenser', '#7a7a7a'],
  ['dropper', '#7a7a7a'], ['hopper', '#4b4b4f', { shape: 'small' }], ['crafter', '#6d6460'], ['comparator', '#a39f9b', { shape: 'flat' }],
  ['repeater', '#a39f9b', { shape: 'flat' }], ['redstone_wire', '#9e0f05', { shape: 'flat' }], ['redstone_torch', '#c42d14', { shape: 'small' }],
  ['lever', '#706858', { shape: 'small' }], ['stone_button', '#7d7d7d', { shape: 'small' }], ['player_head', '#b58d6e', { shape: 'small' }], ['target', '#e2aa9e'], ['note_block', '#58392a'],
  ['tnt', '#b4422c'], ['daylight_detector', '#82745f', { shape: 'flat' }], ['sculk_sensor', '#0d5262', { shape: 'half' }], ['lightning_rod', '#c06c50', { shape: 'small' }],
  ['rail', '#7e7058', { shape: 'flat' }], ['powered_rail', '#9a7f43', { shape: 'flat' }], ['detector_rail', '#7c6a59', { shape: 'flat' }],
  ['activator_rail', '#73574c', { shape: 'flat' }], ['tripwire_hook', '#8d8d8d', { shape: 'small' }],
]);
add('utility', [
  ['chest', '#a3732a', { shape: 'small' }], ['trapped_chest', '#a3732a', { shape: 'small' }], ['barrel', '#86643a'], ['copper_chest', '#c06c50', { shape: 'small' }], ['waxed_copper_chest', '#c06c50', { shape: 'small' }],
  ['crafting_table', '#81613a'], ['furnace', '#6e6e6e'], ['blast_furnace', '#59585a'], ['smoker', '#6b5a46'], ['smithing_table', '#3a3c4a'],
  ['stonecutter', '#7a7471', { shape: 'half' }], ['loom', '#8f7a5d'], ['cartography_table', '#685140'], ['fletching_table', '#c5b484'],
  ['anvil', '#444444', { shape: 'small' }], ['enchanting_table', '#3f1a25', { shape: 'half' }], ['bookshelf', '#75603e'], ['chiseled_bookshelf', '#8a6a42'], ['jukebox', '#6b4a35'], ['cake', '#e8d8c8', { shape: 'half' }], ['lectern', '#ad8a52', { shape: 'half' }],
  ['composter', '#7e5a2c'], ['cauldron', '#3d3d3f'], ['water_cauldron', '#3f76e4'], ['brewing_stand', '#7a7a6e', { shape: 'small' }], ['grindstone', '#8e8e8e', { shape: 'half' }], ['beacon', '#75dcd7', { see: true }], ['ender_chest', '#1c2b2e', { shape: 'small' }],
  ['torch', '#ffd25e', { shape: 'small' }], ['soul_torch', '#6ce0e8', { shape: 'small' }], ['lantern', '#e2a24a', { shape: 'small' }],
  ['soul_lantern', '#53b8bd', { shape: 'small' }], ['end_rod', '#e8dfd2', { shape: 'small' }], ['ladder', '#7d6439', { shape: 'flat' }],
  ['scaffolding', '#c8a560', { see: true }], ['flower_pot', '#7a4130', { shape: 'small' }], ['oak_sign', '#a2834f', { shape: 'small', stack: 16 }],
  ['white_banner', '#e9ecec', { shape: 'small', stack: 16 }], ['armor_stand', '#8f7148', { shape: 'small', stack: 16 }], ['item_frame', '#82603a', { shape: 'flat' }],
  ['bell', '#e7c34a', { shape: 'small' }], ['campfire', '#6d4d2c', { shape: 'half' }], ['decorated_pot', '#8f4e36', { shape: 'small' }],
]);

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

// Shape-variant suffixes inherit the base block's color.
const VARIANTS = [
  ['_slab', 'slab'], ['_stairs', 'stairs'], ['_wall', 'wall'], ['_fence_gate', 'small'], ['_fence', 'wall'], ['_pressure_plate', 'flat'],
  ['_trapdoor', 'flat'], ['_door', 'door'], ['_button', 'small'], ['_hanging_sign', 'small'], ['_wall_sign', 'small'], ['_sign', 'small'],
];
// Variant base names that differ from the full block's id.
const ALIASES = {
  brick: 'bricks', stone_brick: 'stone_bricks', mossy_stone_brick: 'mossy_stone_bricks', deepslate_brick: 'deepslate_bricks',
  deepslate_tile: 'deepslate_tiles', nether_brick: 'nether_bricks', red_nether_brick: 'red_nether_bricks', end_stone_brick: 'end_stone_bricks',
  mud_brick: 'mud_bricks', polished_blackstone_brick: 'polished_blackstone_bricks', tuff_brick: 'tuff_bricks', quartz: 'quartz_block',
  purpur: 'purpur_block', prismarine_brick: 'prismarine_bricks', bamboo_mosaic: 'bamboo_mosaic', petrified_oak: 'oak_planks',
  waxed_cut_copper: 'cut_copper', waxed_exposed_cut_copper: 'exposed_cut_copper', waxed_weathered_cut_copper: 'weathered_cut_copper',
  waxed_oxidized_cut_copper: 'oxidized_cut_copper', iron: 'iron_block', copper: 'copper_block', waxed_copper: 'copper_block',
};
for (const w of Object.keys(woods)) ALIASES[w] = `${w}_planks`;

const cache = new Map();
/** Info for a block state string like "minecraft:oak_stairs[facing=north]". */
export function blockInfo(state) {
  const base = baseId(state);
  if (cache.has(state)) return cache.get(state);
  let info;
  if (B[base]) info = { ...B[base] };
  else {
    info = null;
    for (const [suf, shape] of VARIANTS) {
      if (base.endsWith(suf)) {
        const root = base.slice(0, -suf.length);
        const full = B[root] || B[ALIASES[root]] || B[root + 's'] || B[root + '_block'] || B[root + '_planks'];
        info = { id: base, color: full ? full.color : '#8a8a8a', family: full ? full.family : 'other', shape, see: full?.see };
        break;
      }
    }
    if (!info) {
      const wall = base.replace(/(^|_)wall_/, '$1');
      info = B[wall] ? { ...B[wall], id: base } : { id: base, color: '#8a8a8a', family: 'other', unknown: true };
    }
  }
  const props = parseProps(state);
  if (info.shape === 'slab') info.shape = props.type === 'double' ? 'full' : props.type === 'top' ? 'top' : 'half';
  if (info.shape === 'stairs') info.shape = props.half === 'top' ? 'stairsTop' : 'stairs';
  if (info.shape === 'door') info.shape = 'small';
  if (base === 'redstone_lamp' && props.lit === 'true') info.color = '#f0a85c';
  if (base.endsWith('campfire') && props.lit === 'true') info.color = '#e8842a';
  if (base.endsWith('copper_bulb') && props.lit === 'true') info.color = '#f2b76b';
  info.count = base === 'nether_portal' || base === 'bubble_column' || (base === 'water' && +props.level > 0) ? 0 : props.type === 'double' ? 2 : 1; // portals are lit, and flowing water spreads by itself
  info.stack = info.stack || stackFor(base);
  info.name = prettyName(base);
  // An upper door/bed half is the same item as the lower one; don't count it twice.
  if ((props.half === 'upper' && base.endsWith('_door')) || (props.part === 'head' && base.endsWith('_bed'))) info.count = 0;
  cache.set(state, info);
  return info;
}

export function baseId(state) {
  return String(state).replace(/^minecraft:/, '').replace(/\[.*$/, '');
}
export function parseProps(state) {
  const m = String(state).match(/\[(.*)\]$/);
  const out = {};
  if (m) for (const kv of m[1].split(',')) { const [k, v] = kv.split('='); if (k) out[k.trim()] = (v || '').trim(); }
  return out;
}
export function prettyName(base) {
  return base.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
}
function stackFor(base) {
  if (/(_sign|_hanging_sign|_banner|armor_stand|snowball|ender_pearl|egg|bucket)$/.test(base)) return 16;
  if (/(shulker_box|_bed|bucket|minecart|_boat)$/.test(base)) return 1;
  return 64;
}

/** All full blocks in the registry, for the picker. */
export function allBlocks() {
  return Object.values(B).filter(b => !b.shape || b.shape === 'full');
}
/** Every id in the registry, plus common slab/stairs/wall variants, for search. */
export function searchableIds() {
  const ids = Object.keys(B);
  const extra = [];
  for (const b of Object.values(B)) {
    if (b.family === 'copper' && !b.id.includes('cut_copper')) continue;
    if (['stone', 'deepslate', 'quartz', 'blackstone', 'sandstone', 'brick', 'copper', 'wood'].includes(b.family) && !b.shape) {
      const root = b.id.replace(/_planks$|_block$/, '').replace(/bricks$/, 'brick').replace(/tiles$/, 'tile');
      extra.push(`${root}_slab`, `${root}_stairs`);
      if (b.family !== 'wood' && b.family !== 'copper' && b.family !== 'quartz') extra.push(`${root}_wall`);
      if (b.family === 'wood' && b.id.endsWith('_planks')) extra.push(`${root}_fence`, `${root}_door`, `${root}_trapdoor`);
    }
  }
  return [...new Set([...ids, ...extra])].sort();
}
export { B as BLOCKS };
