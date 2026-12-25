// Survival build guides: splits a build into phases you can download and build one at a time.
import { Model } from './model.js';

const GUIDES = { suburban: () => import('./guides/suburban.js'), 'suburban-interior': () => import('./guides/suburban-interior.js'), 'suburban-v1': () => import('./guides/suburban-v1.js'), 'suburban-v2': () => import('./guides/suburban-v2.js'), 'suburban-v3': () => import('./guides/suburban-v3.js'), 'suburban-v4': () => import('./guides/suburban-v4.js'), 'suburban-v5': () => import('./guides/suburban-v5.js'), 'suburban-v6': () => import('./guides/suburban-v6.js'), ruin: () => import('./guides/ruin.js'), craftorio: () => import('./guides/craftorio.js') };
export const hasGuide = (design) => design in GUIDES;
export const loadGuide = async (design) => (await GUIDES[design]()).guide;

/** A guide stored as data: `cells` holds each cell's phase number, run-length encoded like a build. */
export function unpackGuide(g) {
  const [sx, sy, sz] = g.size, cells = new Int8Array(sx * sy * sz); let i = 0;
  for (const part of g.cells.split(',')) { const [v, n] = part.split('*').map(Number); cells.fill(v, i, i + n); i += n; }
  return { ...g, phaseOf: (x, y, z) => g.phases[cells[(y * sz + z) * sx + x]]?.key };
}

/** A build with levels, cut down to level n. Each guide phase belongs to a level, and a level includes the ones below it. */
export function atLevel(b, n) {
  const full = Model.fromJSON(b.model), g = unpackGuide(b.guide), level = new Map(g.phases.map(p => [p.key, p.level])), info = b.levels[n - 1];
  const model = new Model(full.sx, Math.min(full.sy, info.height), full.sz); model.palette = full.palette; model.index = full.index;
  full.forEach((x, y, z, p) => { if (y < model.sy && level.get(g.phaseOf(x, y, z)) <= n) model.cells[model.idx(x, y, z)] = p; });
  return { model, guide: { ...g, size: [model.sx, model.sy, model.sz], phases: g.phases.filter(p => p.level <= n), intro: info.intro, site: info.site }, places: b.places.filter(q => (q.level || 1) <= n) };
}

/**
 * Sort every cell into a phase. Most blocks have one phase. Where a guide has a plain version of the build
 * (`clean`), blocks that replace a plain one also get an `early` phase: the plain block goes up first.
 */
export function splitPhases(guide, model) {
  const num = new Map(guide.phases.map((p, i) => [p.key, i])); const [ox, oy, oz] = guide.offset;
  const clean = guide.clean?.(); const swapIn = num.get(guide.swapIn);
  const phase = new Int8Array(model.cells.length).fill(-1), early = new Int8Array(model.cells.length).fill(-1);
  const bare = (s) => s.replace(/\[.*$/, '');
  let swaps = 0;
  model.forEach((x, y, z, p) => {
    const i = model.idx(x, y, z), s = model.palette[p], was = clean?.stateAt(x, y, z);
    const key = guide.phaseOf(x + ox, y + oy, z + oz, s, was);
    phase[i] = num.get(key);
    if (was && was !== 'minecraft:air' && bare(was) !== bare(s) && guide.swapRooms?.includes(key)) { early[i] = phase[i]; phase[i] = swapIn; swaps++; }
  });
  return { phase, early, clean, swaps, swapIn };
}
// The model as it stands after phase n. `only` keeps just what phase n adds; `dim` marks older blocks for the viewer.
function assemble(model, split, n, { only = false, dim = false } = {}) {
  const m = model.clone(); const from = new Int8Array(m.cells.length).fill(-1);
  const swap = new Map();
  for (let i = 0; i < m.cells.length; i++) {
    if (!m.cells[i]) continue;
    if (split.phase[i] <= n) from[i] = split.phase[i];
    else if (split.early[i] >= 0 && split.early[i] <= n) {
      from[i] = split.early[i]; const c = split.clean.cells[i];
      if (!swap.has(c)) swap.set(c, m.pal(split.clean.palette[c]));
      m.cells[i] = swap.get(c);
    } else m.cells[i] = 0;
    if (only && from[i] !== n) m.cells[i] = 0;
  }
  if (!dim) return m;
  const half = m.palette.length; m.palette = [...m.palette, ...m.palette];
  for (let i = 0; i < m.cells.length; i++) if (m.cells[i] && from[i] < n) m.cells[i] += half;
  return { model: m, half };
}
/** Everything built by the end of phase n. Same size as the full build, so all files share one origin. */
export const upToPhase = (model, split, n) => assemble(model, split, n);
/** Just the blocks phase n adds. */
export const onlyPhase = (model, split, n) => assemble(model, split, n, { only: true });
/** Like upToPhase, with earlier phases in the second half of the palette so the viewer can dim them. */
export const previewModel = (model, split, n) => assemble(model, split, n, { dim: true });
/** Materials for each layer that has blocks. */
export function layerMaterials(model) {
  const out = [];
  for (let y = 0; y < model.sy; y++) {
    const sub = new Model(model.sx, 1, model.sz); sub.palette = model.palette; sub.index = model.index;
    sub.cells = model.cells.slice(model.idx(0, y, 0), model.idx(0, y + 1, 0));
    const mats = sub.materials(); if (mats.length) out.push({ y, mats, total: mats.reduce((a, m) => a + m.count, 0) });
  }
  return out;
}

export const LITEMATICA_SETUP = [
  ['Update first', 'Get the newest Litematica and MaLiLib for your Minecraft version. Older 1.21 versions have a security hole when you join servers.'],
  ['Add the file', 'Download a phase below and put it in the <b>schematics</b> folder inside your Minecraft folder.'],
  ['Load it', 'Press <b>M</b>, choose Load Schematics, pick the file and load it with “Create placement” on.'],
  ['Set the origin', 'Open the placement’s settings and type in the origin X, Y and Z. Save the same numbers below. Then lock the placement.'],
  ['Show one layer', 'Press <b>M + Page Up/Down</b> until it says Single Layer. <b>Page Up/Down</b> moves between layers. Switch to All Below when you need to see what’s underneath.'],
  ['Turn on Easy Place', 'Press <b>M + C</b> and find Easy Place Mode under Generic. Hold right-click and sweep over the hologram. It uses blocks from your inventory, not from shulker boxes.'],
  ['Check your work', 'Press <b>M + L</b> for what’s left to gather, and run the Schematic Verifier at the end of each phase. Torches you add will show as extra blocks, which is fine.'],
  ['Move to the next phase', 'Load the next file at the same origin and remove the old placement. Each file also holds the earlier phases, so only the new blocks show as holograms.'],
];
