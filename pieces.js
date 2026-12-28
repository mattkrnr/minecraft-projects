// Download single buildings or farms out of a big site.
//
// A design runs once more on a TaggedModel, which remembers which part placed each block. That gives exact
// pieces: a shop comes out whole where a belt or pipe cuts into it, and without its neighbors' blocks.
import { Model } from './model.js';

// Parts laid over buildings. What they cover is kept, so a piece can be taken with or without them.
const OVERLAY = /^(bus:|crafters:|rails:|belts$|grounds$|afk$|markers$)/;

export class TaggedModel extends Model {
  constructor(...size) {
    super(...size);
    this.tags = ['']; this.tag = '';           // tag: whose blocks are being placed right now
    this.owner = new Uint8Array(this.cells.length);
    this.under = new Map();                    // cell -> [[owner, block], ...], newest first
  }
  id(tag) { let i = this.tags.indexOf(tag); if (i < 0) i = this.tags.push(tag) - 1; return i; }
  own(i) {
    const t = this.id(this.tag), was = this.owner[i]; if (t === was) return;
    if (!OVERLAY.test(this.tag)) this.under.delete(i);
    else if (was) this.under.set(i, [[was, this.cells[i]], ...(this.under.get(i) || [])]);
    this.owner[i] = t;
  }
  set(x, y, z, state) {
    if (!this.inBounds(x, y, z)) throw new Error(`Block outside the design at ${x}, ${y}, ${z}`);
    this.own(this.idx(x, y, z)); return super.set(x, y, z, state);
  }
  fill(x1, y1, z1, x2, y2, z2, state) {
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++)
      for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) if (this.inBounds(x, y, z)) this.set(x, y, z, state);
  }
  /** Copy another tagged model in, owners and all. */
  adopt(from, dx, dy, dz) {
    const tag = from.tags.map(t => this.id(t)), pal = from.palette.map(s => this.pal(s));
    for (let y = 0, i = 0; y < from.sy; y++) for (let z = 0; z < from.sz; z++) for (let x = 0; x < from.sx; x++, i++) {
      if (!from.owner[i]) continue;
      const j = this.idx(x + dx, y + dy, z + dz);
      this.owner[j] = tag[from.owner[i]]; this.cells[j] = pal[from.cells[i]];
      const u = from.under.get(i); if (u) this.under.set(j, u.map(([t, p]) => [tag[t], pal[p]]));
    }
  }
  trim() {
    const { sx, sz, owner, under } = this, [x0, y0, z0] = super.trim();
    this.owner = new Uint8Array(this.cells.length); this.under = new Map();
    for (let y = 0; y < this.sy; y++) for (let z = 0; z < this.sz; z++) for (let x = 0; x < this.sx; x++) {
      const i = ((y + y0) * sz + z + z0) * sx + x + x0, j = this.idx(x, y, z);
      this.owner[j] = owner[i]; const u = under.get(i); if (u) this.under.set(j, u);
    }
    return [x0, y0, z0];
  }
}

/** Load a design's pieces, or null if it has none. */
export async function loadPieces(design) {
  if (!design) return null;
  const mod = await import(`./designs/${design}.js`); if (!mod.pieces) return null;
  const build = Object.values(mod).find(f => typeof f === 'function' && /^build/.test(f.name));
  return { list: mod.pieces(), build: () => build(TaggedModel) };
}

/** What's inside a design's containers, and its item frames, for .litematic files. Most designs have none. */
export async function loadExtras(design) {
  return design ? (await import(`./designs/${design}.js`)).extras?.() || [] : [];
}

/** Every tag that goes into a piece. */
export const pieceTags = (piece, withBus) => [piece.key, ...(piece.with || []), ...(withBus ? piece.bus || [] : [])];

/**
 * Cut the blocks with these tags out of the site, at their real positions.
 * `live` is the build as it is now; edits made in the 3D view come along when they're in or right around a piece.
 */
export function extract(site, live, tags) {
  const want = new Set(tags.map(t => site.tags.indexOf(t)).filter(i => i > 0));
  const out = new Model(site.sx, site.sy, site.sz), map = (from) => from.palette.map(s => out.pal(s));
  const gen = map(site), now = live ? map(live) : null;
  const box = live && bounds(site, want), sx = site.sx, layer = sx * site.sz;
  for (let i = 0; i < site.cells.length; i++) {
    const t = site.owner[i], edited = now && now[live.cells[i]] !== gen[site.cells[i]];
    if (edited) {
      const x = i % sx, y = Math.floor(i / layer), z = Math.floor((i % layer) / sx);
      if (want.has(t) || (!t && x >= box[0] && x <= box[3] && y >= box[1] && y <= box[4] && z >= box[2] && z <= box[5])) { out.cells[i] = now[live.cells[i]]; continue; }
    }
    if (!t) continue;
    if (want.has(t)) { out.cells[i] = gen[site.cells[i]]; continue; }
    const u = site.under.get(i)?.find(([o]) => want.has(o)); if (u) out.cells[i] = gen[u[1]];
  }
  return out;
}
function bounds(site, want) {
  const b = [Infinity, Infinity, Infinity, -1, -1, -1];
  for (let y = 0, i = 0; y < site.sy; y++) for (let z = 0; z < site.sz; z++) for (let x = 0; x < site.sx; x++, i++) if (want.has(site.owner[i])) {
    b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x); b[4] = Math.max(b[4], y); b[5] = Math.max(b[5], z);
  }
  return b;
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = (u) => { let c = ~0; for (const b of u) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
/** Plain .zip of [{ name, data: Uint8Array }]. Not compressed, since .litematic files already are. */
export function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  const rec = (fields) => { const v = new DataView(new ArrayBuffer(fields.reduce((a, [n]) => a + n, 0))); let p = 0; for (const [n, x] of fields) { n === 4 ? v.setUint32(p, x, true) : v.setUint16(p, x, true); p += n; } return new Uint8Array(v.buffer); };
  for (const { name, data } of files) {
    const n = enc.encode(name), crc = crc32(data);
    const common = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 33], [4, crc], [4, data.length], [4, data.length], [2, n.length], [2, 0]];
    dir.push(rec([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), n);
    parts.push(rec([[4, 0x04034b50], ...common]), n, data); at += 30 + n.length + data.length;
  }
  const size = dir.reduce((a, d) => a + d.length, 0);
  const all = [...parts, ...dir, rec([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])];
  const out = new Uint8Array(all.reduce((a, d) => a + d.length, 0)); let p = 0; for (const d of all) { out.set(d, p); p += d.length; }
  return out;
}
