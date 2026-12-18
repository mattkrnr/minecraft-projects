// Survival build guides: splits a build into phases you can download and build one at a time.
import { Model } from './model.js';

const GUIDES = { suburban: () => import('./guides/suburban.js') };
export const hasGuide = (design) => design in GUIDES;
export const loadGuide = async (design) => (await GUIDES[design]()).guide;

/** Phase number for every cell of the model (-1 for air). */
export function splitPhases(guide, model) {
  const num = new Map(guide.phases.map((p, i) => [p.key, i])); const [ox, oy, oz] = guide.offset;
  const out = new Int8Array(model.cells.length).fill(-1);
  model.forEach((x, y, z, p) => { out[model.idx(x, y, z)] = num.get(guide.phaseOf(x + ox, y + oy, z + oz, model.palette[p])); });
  return out;
}
/** Same-size copy holding only the cells whose phase passes `keep`. */
export function pickPhases(model, phases, keep) {
  const m = model.clone();
  for (let i = 0; i < m.cells.length; i++) if (m.cells[i] && !keep(phases[i])) m.cells[i] = 0;
  return m;
}
/** Everything up to phase n, with earlier phases moved to a second half of the palette so the viewer can dim them. */
export function previewModel(model, phases, n) {
  const m = pickPhases(model, phases, (p) => p <= n); const half = m.palette.length;
  m.palette = [...m.palette, ...m.palette];
  for (let i = 0; i < m.cells.length; i++) if (m.cells[i] && phases[i] < n) m.cells[i] += half;
  return { model: m, half };
}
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
