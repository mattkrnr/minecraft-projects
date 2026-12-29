// Read and write Litematica .litematic files (gzipped NBT) in the browser.
import { Model, AIR } from './model.js';

// ---------- NBT ----------
class Reader {
  constructor(buf) { this.v = new DataView(buf); this.p = 0; this.td = new TextDecoder(); }
  u8() { return this.v.getUint8(this.p++); }
  i8() { return this.v.getInt8(this.p++); }
  i16() { const n = this.v.getInt16(this.p); this.p += 2; return n; }
  u16() { const n = this.v.getUint16(this.p); this.p += 2; return n; }
  i32() { const n = this.v.getInt32(this.p); this.p += 4; return n; }
  str() { const n = this.u16(); const s = this.td.decode(new Uint8Array(this.v.buffer, this.v.byteOffset + this.p, n)); this.p += n; return s; }
  payload(t) {
    switch (t) {
      case 1: return this.i8();
      case 2: return this.i16();
      case 3: return this.i32();
      case 4: { const hi = this.i32(), lo = this.v.getUint32(this.p); this.p += 4; return (BigInt(hi) << 32n) | BigInt(lo); }
      case 5: { const n = this.v.getFloat32(this.p); this.p += 4; return n; }
      case 6: { const n = this.v.getFloat64(this.p); this.p += 8; return n; }
      case 7: { const n = this.i32(); const a = new Int8Array(this.v.buffer.slice(this.v.byteOffset + this.p, this.v.byteOffset + this.p + n)); this.p += n; return a; }
      case 8: return this.str();
      case 9: { const et = this.u8(), n = this.i32(); const a = []; for (let i = 0; i < n; i++) a.push(this.payload(et)); return a; }
      case 10: { const o = {}; for (;;) { const tt = this.u8(); if (tt === 0) break; const name = this.str(); o[name] = this.payload(tt); } return o; }
      case 11: { const n = this.i32(); const a = new Int32Array(n); for (let i = 0; i < n; i++) a[i] = this.i32(); return a; }
      case 12: {
        // Long arrays come back as 32-bit words, low word first, so bit-packed data reads as one stream.
        const n = this.i32(); const w = new Uint32Array(n * 2);
        for (let i = 0; i < n; i++) { w[2 * i + 1] = this.v.getUint32(this.p); w[2 * i] = this.v.getUint32(this.p + 4); this.p += 8; }
        return { longWords: w };
      }
      default: throw new Error('Bad NBT tag ' + t);
    }
  }
}

class Writer {
  constructor() { this.buf = new Uint8Array(1 << 16); this.v = new DataView(this.buf.buffer); this.p = 0; this.te = new TextEncoder(); }
  need(n) {
    if (this.p + n <= this.buf.length) return;
    let len = this.buf.length; while (len < this.p + n) len *= 2;
    const b = new Uint8Array(len); b.set(this.buf); this.buf = b; this.v = new DataView(b.buffer);
  }
  u8(n) { this.need(1); this.v.setUint8(this.p++, n); }
  i16(n) { this.need(2); this.v.setInt16(this.p, n); this.p += 2; }
  i32(n) { this.need(4); this.v.setInt32(this.p, n); this.p += 4; }
  str(s) { const b = this.te.encode(s); this.need(2 + b.length); this.v.setUint16(this.p, b.length); this.p += 2; this.buf.set(b, this.p); this.p += b.length; }
  i64(big) { this.i32(Number(BigInt.asIntN(32, big >> 32n))); this.i32(Number(BigInt.asIntN(32, big))); }
  named(t, name, fn) { this.u8(t); this.str(name); fn(); }
  bytes() { return this.buf.slice(0, this.p); }
}
// Tagged values for writing.
const T = {
  byte: (v) => ({ t: 1, v }), float: (v) => ({ t: 5, v }), double: (v) => ({ t: 6, v }), ints: (v) => ({ t: 11, v }),
  int: (v) => ({ t: 3, v }), long: (v) => ({ t: 4, v: BigInt(v) }), str: (v) => ({ t: 8, v }),
  list: (et, v) => ({ t: 9, et, v }), comp: (v) => ({ t: 10, v }), longs: (words) => ({ t: 12, v: words }),
};
function writeTag(w, tag) {
  switch (tag.t) {
    case 1: w.u8(tag.v & 255); break;
    case 3: w.i32(tag.v); break;
    case 5: w.need(4); w.v.setFloat32(w.p, tag.v); w.p += 4; break;
    case 6: w.need(8); w.v.setFloat64(w.p, tag.v); w.p += 8; break;
    case 11: w.i32(tag.v.length); for (const n of tag.v) w.i32(n); break;
    case 4: w.i64(tag.v); break;
    case 8: w.str(tag.v); break;
    case 9: w.u8(tag.v.length ? tag.et : 0); w.i32(tag.v.length); for (const x of tag.v) writeTag(w, x); break;
    case 10: for (const [k, x] of Object.entries(tag.v)) { w.u8(x.t); w.str(k); writeTag(w, x); } w.u8(0); break;
    case 12: { const n = tag.v.length / 2; w.i32(n); for (let i = 0; i < n; i++) { w.need(8); w.v.setUint32(w.p, tag.v[2 * i + 1]); w.v.setUint32(w.p + 4, tag.v[2 * i]); w.p += 8; } break; }
  }
}

async function gunzip(buf) {
  const u = new Uint8Array(buf);
  if (u[0] !== 0x1f || u[1] !== 0x8b) return buf;
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(s).arrayBuffer();
}
async function gzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

const bitsFor = (n) => Math.max(2, 32 - Math.clz32(Math.max(1, n - 1)));
const stateString = (e) => {
  const props = e.Properties ? Object.entries(e.Properties).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`) : [];
  return props.length ? `${e.Name}[${props.join(',')}]` : e.Name;
};

/** Parse a .litematic ArrayBuffer into { model, name, author }. All regions are merged. */
export async function readLitematic(buf) {
  const r = new Reader(await gunzip(buf));
  if (r.u8() !== 10) throw new Error('Not an NBT file');
  r.str();
  const root = r.payload(10);
  if (!root.Regions) throw new Error('No Regions — is this a .litematic file?');
  const regions = Object.values(root.Regions).map((reg) => {
    const pos = reg.Position, size = reg.Size;
    const min = { x: pos.x + (size.x < 0 ? size.x + 1 : 0), y: pos.y + (size.y < 0 ? size.y + 1 : 0), z: pos.z + (size.z < 0 ? size.z + 1 : 0) };
    return { reg, min, ax: Math.abs(size.x), ay: Math.abs(size.y), az: Math.abs(size.z) };
  });
  const lo = { x: Math.min(...regions.map(r => r.min.x)), y: Math.min(...regions.map(r => r.min.y)), z: Math.min(...regions.map(r => r.min.z)) };
  const hi = { x: Math.max(...regions.map(r => r.min.x + r.ax)), y: Math.max(...regions.map(r => r.min.y + r.ay)), z: Math.max(...regions.map(r => r.min.z + r.az)) };
  const m = new Model(hi.x - lo.x, hi.y - lo.y, hi.z - lo.z);
  for (const { reg, min, ax, ay, az } of regions) {
    const pal = (reg.BlockStatePalette || []).map(e => m.pal(stateString(e)));
    const bits = bitsFor(pal.length), mask = (1 << bits) - 1;
    const words = reg.BlockStates?.longWords; if (!words) continue;
    const ox = min.x - lo.x, oy = min.y - lo.y, oz = min.z - lo.z;
    let i = 0;
    for (let y = 0; y < ay; y++) for (let z = 0; z < az; z++) for (let x = 0; x < ax; x++, i++) {
      const bp = i * bits, w = bp >>> 5, off = bp & 31;
      let v = words[w] >>> off;
      if (off + bits > 32) v |= words[w + 1] << (32 - off);
      v &= mask;
      const p = pal[v];
      if (p) m.cells[m.idx(x + ox, y + oy, z + oz)] = p;
    }
  }
  const meta = root.Metadata || {};
  return { model: m, name: meta.Name || '', author: meta.Author || '' };
}

// Sign text, container contents, crafter slots and item frames, from a design's extras(). Anything whose block is gone is left out.
const FRAME_DIR = { south: [0, 0, 1, 3], west: [-1, 0, 90, 4], north: [0, -1, 180, 2], east: [1, 0, 270, 5] }; // x, z, yaw, facing id
const stack = ([item, count, more]) => ({ id: T.str('minecraft:' + item), count: T.int(count), ...(more ? { components: T.comp(itemParts(more)) } : {}) });
/** more: { potion, bundle: [[item, count]], loaded: [item, shots], multishot: 1 } */
const itemParts = ({ potion, bundle, loaded, multishot } = {}) => ({
  ...(potion ? { 'minecraft:potion_contents': T.comp({ potion: T.str('minecraft:' + potion) }) } : {}),
  ...(bundle ? { 'minecraft:bundle_contents': T.list(10, bundle.map(b => T.comp(stack(b)))) } : {}),
  ...(loaded ? { 'minecraft:charged_projectiles': T.list(10, Array.from({ length: loaded[1] }, () => T.comp({ ...stack([loaded[0], 1]), ...(loaded[0] === 'firework_rocket' ? { components: T.comp({ 'minecraft:fireworks': T.comp({ flight_duration: T.byte(1), explosions: T.list(10, [T.comp({ shape: T.str('large_ball'), colors: T.ints([15435844]) })]) }) }) } : {}) }))) } : {}),
  ...(multishot ? { 'minecraft:enchantments': T.comp({ levels: T.comp({ 'minecraft:multishot': T.int(1) }) }) } : {}),
});
function extraTags(m, extras, [ox, oy, oz]) {
  const tiles = [], entities = [];
  for (const e of extras) {
    const x = e.x - ox, y = e.y - oy, z = e.z - oz;
    if (m.stateAt(x, y, z).replace(/^minecraft:|\[.*$/g, '') !== e.block) continue;
    if (e.frame) {
      const [dx, dz, yaw, id] = FRAME_DIR[e.frame];
      entities.push(T.comp({
        id: T.str('minecraft:item_frame'), Facing: T.byte(id), Fixed: T.byte(0), Invisible: T.byte(0),
        Pos: T.list(6, [x + .5 - dx * .46875, y + .5, z + .5 - dz * .46875].map(T.double)), Rotation: T.list(5, [yaw, 0].map(T.float)),
        TileX: T.int(x), TileY: T.int(y), TileZ: T.int(z),
      }));
      continue;
    }
    if (e.sign) { // four lines, the same on both sides
      const side = () => T.comp({ messages: T.list(8, [0, 1, 2, 3].map(i => T.str(JSON.stringify(e.sign[i] || '')))), color: T.str('black'), has_glowing_text: T.byte(0) });
      tiles.push(T.comp({ id: T.str('minecraft:sign'), x: T.int(x), y: T.int(y), z: T.int(z), is_waxed: T.byte(1), front_text: side(), back_text: side() }));
      continue;
    }
    const tag = { id: T.str('minecraft:' + e.block), x: T.int(x), y: T.int(y), z: T.int(z) };
    if (e.signal !== undefined) tag.OutputSignal = T.int(e.signal);
    if (e.block === 'decorated_pot' && e.items) tag.item = T.comp(stack(e.items[0].slice(1)));
    else if (e.items) tag.Items = T.list(10, e.items.map(([slot, item, count, name, burst, more]) => T.comp({ Slot: T.byte(slot), id: T.str('minecraft:' + item), count: T.int(count), ...(name || burst || more ? { components: T.comp({
      ...itemParts(more),
      ...(name ? { 'minecraft:custom_name': T.str(JSON.stringify(name)) } : {}),
      ...(burst ? { 'minecraft:fireworks': T.comp({ flight_duration: T.byte(1), explosions: T.list(10, [T.comp({ shape: T.str('large_ball'), colors: T.ints([burst]) })]) }) } : {}), // burst: the color
    }) } : {}) })));
    if (e.page) { // a lectern with a 15-page book open at this page, which makes a comparator read the page number
      tag.Page = T.int(e.page - 1);
      tag.Book = T.comp({ id: T.str('minecraft:writable_book'), count: T.int(1), components: T.comp({ 'minecraft:writable_book_content': T.comp({ pages: T.list(10, Array.from({ length: 15 }, () => T.comp({ raw: T.str('') }))) }) }) });
    }
    if (e.lastSlot !== undefined) tag.last_interacted_slot = T.int(e.lastSlot);
    if (e.item) tag.item = T.comp({ id: T.str('minecraft:' + e.item[0]), count: T.int(e.item[1]) }); // decorated pot
    if (e.off) tag.disabled_slots = T.ints(e.off);
    tiles.push(T.comp(tag));
  }
  return { tiles, entities };
}

/** Build a .litematic file (Uint8Array) from a model. */
export async function writeLitematic(model, name = 'Build', author = '', { trim = true, extras = [] } = {}) {
  const m = model.clone(), cutOff = trim ? m.trim() : [0, 0, 0]; // phase files keep the full box so they all share one origin
  const { sx, sy, sz } = m;
  const used = [...new Set(m.cells)].sort((a, b) => a - b);
  if (used[0] !== 0) used.unshift(0);
  const remap = new Map(used.map((p, i) => [p, i]));
  const bits = bitsFor(used.length);
  const vol = sx * sy * sz;
  const nLongs = Math.ceil((vol * bits) / 64);
  const words = new Uint32Array(nLongs * 2);
  for (let i = 0; i < vol; i++) {
    const v = remap.get(m.cells[i]); if (!v) continue;
    const bp = i * bits, w = bp >>> 5, off = bp & 31;
    words[w] |= v << off;
    if (off + bits > 32) words[w + 1] |= v >>> (32 - off);
  }
  const palette = used.map((p) => {
    const s = m.palette[p] || AIR;
    const mt = s.match(/^([^[]+)(?:\[(.*)\])?$/);
    const entry = { Name: T.str(mt[1]) };
    if (mt[2]) entry.Properties = T.comp(Object.fromEntries(mt[2].split(',').map(kv => { const [k, v] = kv.split('='); return [k, T.str(v)]; })));
    return T.comp(entry);
  });
  const { tiles, entities } = extraTags(m, extras, cutOff);
  const now = BigInt(Date.now());
  const vec = (x, y, z) => T.comp({ x: T.int(x), y: T.int(y), z: T.int(z) });
  const root = T.comp({
    MinecraftDataVersion: T.int(3953), // 1.21; Litematica upgrades older data versions on load
    Version: T.int(7), SubVersion: T.int(1), // 7: item format from 1.20.5 and later
    Metadata: T.comp({
      Name: T.str(name), Author: T.str(author), Description: T.str('Made in Minecraft Projects'),
      EnclosingSize: vec(sx, sy, sz), RegionCount: T.int(1), TimeCreated: T.long(now), TimeModified: T.long(now),
      TotalBlocks: T.int(m.blockCount()), TotalVolume: T.int(vol),
    }),
    Regions: T.comp({
      [name]: T.comp({
        Position: vec(0, 0, 0), Size: vec(sx, sy, sz), BlockStatePalette: T.list(10, palette), BlockStates: T.longs(words),
        TileEntities: T.list(10, tiles), Entities: T.list(10, entities), PendingBlockTicks: T.list(10, []), PendingFluidTicks: T.list(10, []),
      }),
    }),
  });
  const w = new Writer();
  w.u8(10); w.str(''); writeTag(w, root);
  return await gzip(w.bytes());
}
