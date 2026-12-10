// Palette suggestions from block colors (CIE Lab distances).
import { allBlocks, blockInfo } from './blocks.js';

const BUILD_FAMILIES = new Set(['stone', 'deepslate', 'quartz', 'blackstone', 'sandstone', 'brick', 'copper', 'wood', 'concrete', 'terracotta', 'wool', 'natural', 'metal']);

function lab(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c) => { c /= 255; return c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92; };
  const r = lin(n >> 16), g = lin((n >> 8) & 255), b = lin(n & 255);
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047, y = r * 0.2126 + g * 0.7152 + b * 0.0722, z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const L = 116 * f(y) - 16, A = 500 * (f(x) - f(y)), B = 200 * (f(y) - f(z));
  return { L, a: A, b: B, C: Math.hypot(A, B), h: Math.atan2(B, A) };
}
const dE = (p, q) => Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b);
const chromaDist = (p, q) => Math.hypot(p.a - q.a, p.b - q.b);

let pool;
function candidates() {
  if (!pool) pool = allBlocks().filter(b => BUILD_FAMILIES.has(b.family) && !b.see && !/_(leaves|carpet|bed|shulker_box)$|^(water|lava|tnt|slime_block)$|concrete_powder|glazed/.test(b.id))
    .filter(b => !b.id.startsWith('waxed_'))
    .map(b => ({ ...b, lab: lab(b.color) }));
  return pool;
}
const pick = (list, n, exclude) => list.filter(b => !exclude.has(b.id)).slice(0, n);

/** Suggestions for a main block id: { blend, darker, lighter, accent, windows } (arrays of blocks). */
export function suggest(mainId, opts = {}) {
  const info = blockInfo(mainId); const L0 = lab(info.color); const fam = opts.families;
  const all = candidates().filter(b => b.id !== info.id && (!fam || fam.has(b.family)));
  const used = new Set([info.id]);
  const take = (sorted, n) => { const out = pick(sorted, n, used); out.forEach(b => used.add(b.id)); return out; };
  const blend = take([...all].sort((p, q) => dE(L0, p.lab) - dE(L0, q.lab)), 6);
  const darker = take(all.filter(b => b.lab.L < L0.L - 10 && b.lab.L > L0.L - 45).sort((p, q) => chromaDist(L0, p.lab) - chromaDist(L0, q.lab)), 6);
  const lighter = take(all.filter(b => b.lab.L > L0.L + 10 && b.lab.L < L0.L + 50).sort((p, q) => chromaDist(L0, p.lab) - chromaDist(L0, q.lab)), 6);
  // Accents: noticeably different hue or value but not garish (chroma under ~60).
  const ACCENT_FAM = new Set(['stone', 'deepslate', 'quartz', 'blackstone', 'sandstone', 'brick', 'copper', 'wood', 'terracotta']);
  const accent = take(all.filter(b => ACCENT_FAM.has(b.family) && b.lab.C > 8 && b.lab.C < 55 && dE(L0, b.lab) > 20).sort((p, q) => score(q) - score(p)), 6);
  function score(b) {
    const hueGap = L0.C < 8 ? 1 : Math.abs(Math.atan2(Math.sin(b.lab.h - L0.h), Math.cos(b.lab.h - L0.h))) / Math.PI;
    return hueGap + Math.min(b.lab.C, 35) / 35 - Math.abs(b.lab.L - L0.L) / 120;
  }
  const glass = allBlocks().filter(b => b.family === 'glass' && !b.id.endsWith('_pane')).map(b => ({ ...b, lab: lab(b.color) }));
  const windows = glass.sort((p, q) => windowScore(p) - windowScore(q)).slice(0, 4);
  function windowScore(b) { return b.id === 'glass' ? 0 : b.id === 'tinted_glass' ? (L0.L > 50 ? 5 : 1) : 10 + dE(L0, b.lab) / 4; }
  return { blend, darker, lighter, accent, windows };
}

/** n blocks stepping from block a to block b, each the closest block to the blended color. */
export function gradient(aId, bId, n = 6, opts = {}) {
  const A = lab(blockInfo(aId).color), Bc = lab(blockInfo(bId).color);
  const all = candidates().filter(b => !opts.families || opts.families.has(b.family));
  const out = []; const used = new Set();
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const target = { L: A.L + (Bc.L - A.L) * t, a: A.a + (Bc.a - A.a) * t, b: A.b + (Bc.b - A.b) * t };
    const forced = i === 0 ? aId : i === n - 1 ? bId : null;
    const best = forced ? { ...blockInfo(forced) } : all.filter(b => !used.has(b.id)).sort((p, q) => dE(target, p.lab) - dE(target, q.lab))[0];
    if (best) { out.push(best); used.add(best.id); }
  }
  return out;
}
export const FAMILIES = [...BUILD_FAMILIES];
