// A build is a box of cells. Each cell holds an index into `palette`
// (block state strings; index 0 is always air).
//
// Stored format (also what Claude generates for new designs):
//   { size: [x, y, z], palette: ["minecraft:air", "minecraft:stone", ...], data: "1*40,0*12,..." }
// data is run-length encoded palette indices in x-fastest, then z, then y order.

import { blockInfo } from './blocks.js';

export const AIR = 'minecraft:air';
// Normalize "oak_stairs[half=top,facing=north]" to "minecraft:oak_stairs[facing=north,half=top]".
const norm = (s) => {
  s = String(s).trim(); if (!s.includes(':') || s.indexOf(':') > s.indexOf('[') && s.includes('[')) s = 'minecraft:' + s;
  const m = s.match(/^([^[]+)\[(.*)\]$/);
  return m ? `${m[1]}[${m[2].split(',').map(p => p.trim()).filter(Boolean).sort().join(',')}]` : s;
};

export class Model {
  constructor(sx = 16, sy = 16, sz = 16) {
    this.sx = sx; this.sy = sy; this.sz = sz;
    this.cells = new Uint16Array(sx * sy * sz);
    this.palette = [AIR];
    this.index = new Map([[AIR, 0]]);
  }
  idx(x, y, z) { return (y * this.sz + z) * this.sx + x; }
  inBounds(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz; }
  get(x, y, z) { return this.inBounds(x, y, z) ? this.cells[this.idx(x, y, z)] : 0; }
  stateAt(x, y, z) { return this.palette[this.get(x, y, z)]; }
  pal(state) {
    state = norm(state);
    if (/^minecraft:(cave_|void_)?air$/.test(state)) return 0;
    let i = this.index.get(state);
    if (i === undefined) { i = this.palette.length; this.palette.push(state); this.index.set(state, i); }
    return i;
  }
  /** Set a block; grows the box if needed. Returns the offset applied to existing coords by growth. */
  set(x, y, z, state) {
    const p = typeof state === 'number' ? state : this.pal(state);
    let shift = [0, 0, 0];
    if (!this.inBounds(x, y, z)) {
      if (p === 0) return shift;
      shift = this.grow(x, y, z);
      x += shift[0]; y += shift[1]; z += shift[2];
    }
    this.cells[this.idx(x, y, z)] = p;
    return shift;
  }
  fill(x1, y1, z1, x2, y2, z2, state) {
    const p = this.pal(state);
    for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++)
      for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++)
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++)
          if (this.inBounds(x, y, z)) this.cells[this.idx(x, y, z)] = p;
  }
  grow(x, y, z) {
    const pad = 8;
    const lo = [x < 0 ? -x + pad : 0, y < 0 ? -y + pad : 0, z < 0 ? -z + pad : 0];
    const hi = [x >= this.sx ? x - this.sx + 1 + pad : 0, y >= this.sy ? y - this.sy + 1 + pad : 0, z >= this.sz ? z - this.sz + 1 + pad : 0];
    const nx = this.sx + lo[0] + hi[0], ny = this.sy + lo[1] + hi[1], nz = this.sz + lo[2] + hi[2];
    const cells = new Uint16Array(nx * ny * nz);
    for (let yy = 0; yy < this.sy; yy++) for (let zz = 0; zz < this.sz; zz++) {
      const src = this.idx(0, yy, zz);
      const dst = ((yy + lo[1]) * nz + (zz + lo[2])) * nx + lo[0];
      cells.set(this.cells.subarray(src, src + this.sx), dst);
    }
    this.cells = cells; this.sx = nx; this.sy = ny; this.sz = nz;
    return lo;
  }
  /** Shrink to the smallest box holding every block; returns the offset removed. */
  trim() {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -1, y1 = -1, z1 = -1;
    this.forEach((x, y, z) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); z0 = Math.min(z0, z); x1 = Math.max(x1, x); y1 = Math.max(y1, y); z1 = Math.max(z1, z); });
    if (x1 < 0) return [0, 0, 0];
    const m = new Model(x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1);
    m.palette = this.palette; m.index = this.index;
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      const src = this.idx(x0, y, z);
      m.cells.set(this.cells.subarray(src, src + m.sx), m.idx(0, y - y0, z - z0));
    }
    Object.assign(this, { sx: m.sx, sy: m.sy, sz: m.sz, cells: m.cells });
    return [x0, y0, z0];
  }
  forEach(fn) {
    const { sx, sz, cells } = this;
    for (let i = 0; i < cells.length; i++) {
      const p = cells[i];
      if (p) { const x = i % sx, r = (i - x) / sx, z = r % sz, y = (r - z) / sz; fn(x, y, z, p); }
    }
  }
  replaceAll(fromState, toState) {
    const from = this.index.get(norm(fromState)); if (from === undefined) return 0;
    const to = this.pal(toState); let n = 0;
    for (let i = 0; i < this.cells.length; i++) if (this.cells[i] === from) { this.cells[i] = to; n++; }
    return n;
  }
  /** Material list: [{state id, name, count, stack}] sorted by count. */
  materials() {
    const counts = new Map();
    const per = new Uint32Array(this.palette.length);
    for (let i = 0; i < this.cells.length; i++) per[this.cells[i]]++;
    for (let p = 1; p < per.length; p++) {
      if (!per[p]) continue;
      const info = blockInfo(this.palette[p]);
      if (!info.count) continue;
      const key = info.id;
      const cur = counts.get(key) || { id: key, name: info.name, count: 0, stack: info.stack, color: info.color };
      cur.count += per[p] * info.count;
      counts.set(key, cur);
    }
    return [...counts.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }
  blockCount() { let n = 0; for (let i = 0; i < this.cells.length; i++) if (this.cells[i]) n++; return n; }
  clone() {
    const m = new Model(this.sx, this.sy, this.sz);
    m.cells.set(this.cells); m.palette = [...this.palette]; m.index = new Map(this.index); return m;
  }
  toJSON() {
    // Drop unused palette entries so saved data stays small.
    const used = new Uint8Array(this.palette.length);
    for (let i = 0; i < this.cells.length; i++) used[this.cells[i]] = 1;
    used[0] = 1;
    const remap = new Int32Array(this.palette.length).fill(-1); const palette = [];
    this.palette.forEach((s, i) => { if (used[i]) { remap[i] = palette.length; palette.push(s); } });
    const parts = []; let prev = -1, run = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const v = remap[this.cells[i]];
      if (v === prev) run++; else { if (run) parts.push(run === 1 ? `${prev}` : `${prev}*${run}`); prev = v; run = 1; }
    }
    if (run) parts.push(run === 1 ? `${prev}` : `${prev}*${run}`);
    return { size: [this.sx, this.sy, this.sz], palette, data: parts.join(',') };
  }
  static fromJSON(j) {
    if (!j || !j.size) return new Model();
    const [sx, sy, sz] = j.size; const m = new Model(sx, sy, sz);
    m.palette = j.palette.map(norm); m.index = new Map(m.palette.map((s, i) => [s, i]));
    if (m.palette[0] !== AIR) throw new Error('palette[0] must be minecraft:air');
    let i = 0;
    for (const part of String(j.data || '').split(',')) {
      if (!part) continue;
      const [v, n] = part.split('*'); const val = +v, cnt = n ? +n : 1;
      m.cells.fill(val, i, i + cnt); i += cnt;
    }
    return m;
  }
}
