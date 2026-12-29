// Hub <-> shop bus bridges: two decks, directly above each other, one lane per ingredient.
// Lower deck (ground) runs Hub -> shop. Upper deck runs back to the Hub and adds one mixed
// output lane. Both decks are the same width, so the lower deck has one spare lane.
//
// `ingredients` is how many lanes the shop needs, less one for its output. The Sawmill has a lane per ingredient. The
// other shops get everything mixed in one cart, so 4 lanes would do. Change a number here and the bridge, openings and
// posts follow.
export const BRIDGES = [
  { key: 'sawmill', hubSide: 'north', shopSide: 'south', ingredients: 7, accent: 'spruce_planks' },
  { key: 'stonemason', hubSide: 'east', shopSide: 'west', ingredients: 7, accent: 'bricks' },
  { key: 'redstone', hubSide: 'south', shopSide: 'north', ingredients: 3, accent: 'red_concrete' },
  { key: 'compaction', hubSide: 'west', shopSide: 'east', ingredients: 3, accent: 'yellow_concrete' },
];
export const UPPER = 7;       // upper deck floor; rails sit on top of it
export const OPEN_TOP = 10;   // highest cleared block of the upper opening
/** First and last lane, centered on the Hub's axis. */
export const lanes = (b) => { const w = b.ingredients + 1, a = -Math.floor(w / 2); return [a, a + w - 1]; };

const HANGING = 'lantern[hanging=true,waterlogged=false]';
const slab = (id, type = 'bottom') => `${id}_slab[type=${type},waterlogged=false]`;

export function placeBridges(buildings, { set, tag }) {
  const hub = buildings.find(b => b.key === 'hub');
  for (const br of BRIDGES) {
    const shop = buildings.find(b => b.key === br.key), alongX = br.hubSide === 'east' || br.hubSide === 'west';
    const edge = (bd, side) => ({ north: bd.z0, south: bd.z0 + bd.d - 1, west: bd.x0, east: bd.x0 + bd.w - 1 })[side];
    const wh = edge(hub, br.hubSide), ws = edge(shop, br.shopSide), dir = Math.sign(ws - wh), len = Math.abs(ws - wh);
    const [a, b] = lanes(br);
    // i counts blocks out from the Hub wall (0) to the shop wall (len); k is the lane.
    const p = (i, y, k, blk) => { const t = wh + dir * i; alongX ? set(t, y, k, blk) : set(k, y, t, blk); };
    const shape = alongX ? 'east_west' : 'north_south';

    for (let i = -4; i <= len + (shop.fh > 8 ? 0 : 4); i++) { // the shops on one line have a floor in the way, so their decks stop at the wall
      // Tags for pieces.js. Openings and their frames belong to the wall they're in; decks and rails are the bus.
      const bus = `bus:${br.key}${i <= 0 ? '@hub' : i >= len ? '@shop' : ''}`, wall = i === 0 ? 'hub' : i === len ? br.key : bus;
      const out = i > 0 && i < len, powered = (((wh + dir * i) % 8) + 8) % 8 === 0;
      for (let k = a; k <= b; k++) {
        for (const [y, top] of [[0, 4], [UPPER, OPEN_TOP]]) {
          tag(wall); for (let q = y + 1; q <= top; q++) p(i, q, k, 'air');
          tag(bus);
          p(i, y, k, powered ? 'redstone_block' : 'polished_deepslate');
          p(i, y + 1, k, `${powered ? 'powered_rail' : 'rail'}[shape=${shape}${powered ? ',powered=true' : ''}]`);
        }
        if (out) { p(i, 5, k, 'air'); p(i, 6, k, 'air'); }
        if (i === 0 || i === len) { tag(wall); p(i, 5, k, 'polished_deepslate'); p(i, 6, k, 'polished_deepslate'); p(i, OPEN_TOP + 1, k, 'waxed_cut_copper'); }
      }
      tag(wall);
      for (const k of [a - 1, b + 1]) {
        if (i === 0 || i === len) for (let y = 1; y <= OPEN_TOP + 1; y++) p(i, y, k, 'polished_deepslate'); // jambs
        if (!out) continue;
        for (let y = 0; y <= OPEN_TOP; y++) p(i, y, k, 'air');
        p(i, 0, k, 'waxed_cut_copper'); p(i, UPPER - 1, k, 'waxed_cut_copper'); p(i, UPPER, k, br.accent); p(i, UPPER + 1, k, slab('waxed_cut_copper'));
      }
    }
    tag(`bus:${br.key}`);
    // Frames: posts both sides, beam under the upper deck, posts up to the glass roof.
    const frames = [1, Math.round(len / 3), Math.round(2 * len / 3), len - 1];
    for (const i of frames) {
      for (const k of [a - 1, b + 1]) {
        for (let y = 1; y <= OPEN_TOP; y++) if (y !== UPPER) p(i, y, k, 'polished_deepslate');
        p(i, 4, k, br.accent);
      }
      for (let k = a; k <= b; k++) p(i, UPPER - 1, k, 'waxed_cut_copper');
      if (i > 1 && i < len - 1) for (let k = a + 1; k <= b - 1; k += 5) p(i, UPPER - 2, k, HANGING);
    }
    // Glass roof with copper ribs. Stops short of the cornices at both ends.
    for (let i = 3; i <= len - 3; i++) {
      const rib = frames.includes(i) || i === 3 || i === len - 3;
      for (const k of [a - 1, b + 1]) p(i, OPEN_TOP + 1, k, 'waxed_cut_copper');
      for (const k of [a - 2, b + 2]) p(i, OPEN_TOP + 1, k, slab('waxed_cut_copper', 'top'));
      for (let k = a; k <= b; k++) p(i, OPEN_TOP + 2, k, rib ? 'waxed_cut_copper' : 'glass');
      for (const k of [a - 1, b + 1]) p(i, OPEN_TOP + 2, k, slab('waxed_cut_copper'));
    }
  }
}
