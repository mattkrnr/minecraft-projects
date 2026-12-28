// Small WebGL2 voxel viewer/editor. No libraries: builds one mesh of visible faces,
// orbits with mouse/touch, and picks blocks with a voxel ray walk.
import { blockInfo, baseId, parseProps } from './blocks.js';

const SHAPES = {
  full: [[0, 0, 0, 1, 1, 1]], half: [[0, 0, 0, 1, .5, 1]], top: [[0, .5, 0, 1, 1, 1]], flat: [[0, 0, 0, 1, .07, 1]],
  small: [[.25, 0, .25, .75, .62, .75]], pane: [[0, 0, 0, 1, 1, 1]], wall: [[.25, 0, .25, .75, 1, .75]],
};
const FACES = [ // normal, shade
  [[1, 0, 0], .8], [[-1, 0, 0], .8], [[0, 1, 0], 1], [[0, -1, 0], .55], [[0, 0, 1], .68], [[0, 0, -1], .68],
];

function stairBoxes(state, top) {
  const f = (state.match(/facing=(\w+)/) || [])[1] || 'north';
  const base = top ? [0, .5, 0, 1, 1, 1] : [0, 0, 0, 1, .5, 1];
  const y0 = top ? 0 : .5, y1 = top ? .5 : 1;
  const back = { north: [0, y0, 0, 1, y1, .5], south: [0, y0, .5, 1, y1, 1], west: [0, y0, 0, .5, y1, 1], east: [.5, y0, 0, 1, y1, 1] }[f] || [0, y0, 0, 1, y1, .5];
  const left = LEFT[f], sh = (state.match(/shape=(\w+)/) || [])[1] || 'straight'; if (!left || sh === 'straight') return [base, back];
  const cut = (d) => ({ north: [0, 0, 1, .5], south: [0, .5, 1, 1], west: [0, 0, .5, 1], east: [.5, 0, 1, 1] })[d], q = (a, b) => { const [p, r] = [cut(a), cut(b)]; return [Math.max(p[0], r[0]), y0, Math.max(p[1], r[1]), Math.min(p[2], r[2]), y1, Math.min(p[3], r[3])]; };
  const side = sh.endsWith('left') ? left : OPP[left];
  return sh.startsWith('outer') ? [base, q(f, side)] : [base, back, q(OPP[f], side)];
}
// Doors, trapdoors, fences and panes are drawn from their block state; null means use the plain shape.
const T = 3 / 16;
const SIDE = { north: [0, 0, 0, 1, 1, T], south: [0, 0, 1 - T, 1, 1, 1], west: [0, 0, 0, T, 1, 1], east: [1 - T, 0, 0, 1, 1, 1] };
const OPP = { north: 'south', south: 'north', east: 'west', west: 'east' };
const LEFT = { north: 'west', west: 'south', south: 'east', east: 'north' };
const TURN = { north: 'east', east: 'south', south: 'west', west: 'north' };
const PLANTS = /^(short_grass|fern|dead_bush|dandelion|poppy|azure_bluet|oxeye_daisy|cornflower|allium)$/;
function stateBoxes(state) {
  const id = baseId(state), p = parseProps(state);
  if (id.endsWith('_trapdoor')) return [p.open === 'true' ? SIDE[OPP[p.facing] || 'south'] : p.half === 'top' ? [0, 1 - T, 0, 1, 1, 1] : [0, 0, 0, 1, T, 1]];
  if (id.endsWith('_door')) {
    const f = OPP[p.facing] ? p.facing : 'north';
    return [SIDE[p.open === 'true' ? (p.hinge === 'right' ? TURN[f] : OPP[TURN[f]]) : OPP[f]]];
  }
  if (/^(iron_|copper_)?chain$/.test(id)) { const a = .42, b = .58; return [p.axis === 'x' ? [0, a, a, 1, b, b] : p.axis === 'z' ? [a, a, 0, b, b, 1] : [a, 0, a, b, 1, b]]; }
  if (/lantern$/.test(id) && !/jack|sea/.test(id)) { const y = p.hanging === 'true' ? .06 : 0; return [[.31, y, .31, .69, y + .44, .69], [.38, y + .44, .38, .62, y + .56, .62]]; }
  if (id.endsWith('torch')) { const a = .43, b = .57, q = p.facing && SIDE[p.facing] && /wall_/.test(id) ? { north: [a, .2, .72, b, .8, .9], south: [a, .2, .1, b, .8, .28], west: [.72, .2, a, .9, .8, b], east: [.1, .2, a, .28, .8, b] }[p.facing] : [a, 0, a, b, .62, b]; return [q]; }
  if (/^(lightning|end)_rod$/.test(id)) { const a = .42, b = .58, f = p.facing || 'up'; return [f === 'east' || f === 'west' ? [0, a, a, 1, b, b] : f === 'north' || f === 'south' ? [a, a, 0, b, b, 1] : [a, 0, a, b, 1, b]]; }
  if (id.endsWith('_wall_banner') && SIDE[p.facing]) { const w = 1 / 16; return [{ north: [.08, -.85, 1 - w, .92, .85, 1], south: [.08, -.85, 0, .92, .85, w], west: [1 - w, -.85, .08, 1, .85, .92], east: [0, -.85, .08, w, .85, .92] }[p.facing]]; }
  if (id.endsWith('_wall_sign') && SIDE[p.facing]) { const t = .11, o = 1 - t; return [{ north: [0, .28, o, 1, .78, 1], south: [0, .28, 0, 1, .78, t], west: [o, .28, 0, 1, .78, 1], east: [0, .28, 0, t, .78, 1] }[p.facing]]; }
  if (id.endsWith('_sign') && 'rotation' in p && !/hanging/.test(id)) return [[0, .55, .44, 1, 1, .56], [.45, 0, .45, .55, .55, .55]];
  if (PLANTS.test(id)) { const h = /grass|fern/.test(id) ? .75 : .55; return [[.46, 0, .15, .54, h, .85], [.15, 0, .46, .85, h, .54]]; }
  if (id.endsWith('_wall') && 'up' in p) {
    const out = p.up === 'true' ? [[.25, 0, .25, .75, 1, .75]] : [], h = (d) => (p[d] === 'tall' ? 1 : .875), a = .3125, b = .6875;
    if (p.north !== 'none') out.push([a, 0, 0, b, h('north'), .5]); if (p.south !== 'none') out.push([a, 0, .5, b, h('south'), 1]);
    if (p.west !== 'none') out.push([0, 0, a, .5, h('west'), b]); if (p.east !== 'none') out.push([.5, 0, a, 1, h('east'), b]);
    return out.length ? out : null;
  }
  const fence = id.endsWith('_fence');
  if ((fence || id.endsWith('_pane') || id === 'iron_bars') && 'north' in p) {
    const w = fence ? 1 / 8 : 1 / 16, a = .5 - w, b = .5 + w, r = fence ? 1 / 16 : w, c = .5 - r, d = .5 + r;
    const spans = fence ? [[.375, .5625], [.75, .9375]] : [[0, 1]];
    const out = [[a, 0, a, b, 1, b]];
    for (const [y0, y1] of spans) {
      if (p.north === 'true') out.push([c, y0, 0, d, y1, a]);
      if (p.south === 'true') out.push([c, y0, b, d, y1, 1]);
      if (p.west === 'true') out.push([0, y0, c, a, y1, d]);
      if (p.east === 'true') out.push([b, y0, c, 1, y1, d]);
    }
    return out;
  }
  return null;
}
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hash(x, y, z) { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) & 255) / 255; }

class Buf {
  constructor() { this.cap = 8192; this.pos = new Float32Array(this.cap * 3); this.col = new Uint8Array(this.cap * 4); this.n = 0; }
  push(x, y, z, r, g, b, a) {
    if (this.n >= this.cap) {
      this.cap *= 2;
      const p = new Float32Array(this.cap * 3); p.set(this.pos); this.pos = p;
      const c = new Uint8Array(this.cap * 4); c.set(this.col); this.col = c;
    }
    const i = this.n * 3, j = this.n * 4; const P = this.pos, C = this.col;
    P[i] = x; P[i + 1] = y; P[i + 2] = z; C[j] = r; C[j + 1] = g; C[j + 2] = b; C[j + 3] = a; this.n++;
  }
}

export class Viewer {
  constructor(canvas, model, opts = {}) {
    this.canvas = canvas; this.model = model; this.opts = opts;
    const gl = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
    if (!gl) throw new Error('WebGL2 is not available in this browser');
    this.gl = gl;
    this.tool = 'orbit'; this.block = 'minecraft:stone_bricks'; this.brush = 1; this.slice = Infinity;
    this.yaw = Math.PI * 0.25; this.pitch = 0.6; this.dist = 40; this.target = [0, 0, 0];
    this.undoStack = []; this.redoStack = []; this.hover = null; this.boxStart = null;
    this.prog = this.program();
    this.meshes = { solid: this.makeVAO(), glass: this.makeVAO(), lines: this.makeVAO(), hover: this.makeVAO() };
    this.bindInput();
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(canvas);
    this.rebuild(); this.fit();
  }

  // ---------- GL setup ----------
  program() {
    const gl = this.gl;
    const vs = `#version 300 es
      in vec3 aPos; in vec4 aCol; uniform mat4 uMVP; out vec4 vCol; out float vDepth;
      void main(){ gl_Position = uMVP * vec4(aPos,1.0); vCol = aCol; vDepth = gl_Position.w; }`;
    const fs = `#version 300 es
      precision mediump float; in vec4 vCol; in float vDepth; uniform float uFog; out vec4 o;
      void main(){ float f = clamp((vDepth - uFog) / (uFog * 3.0), 0.0, 0.55); o = vec4(mix(vCol.rgb, vec3(0.08,0.09,0.11), f), vCol.a); }`;
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aCol'); gl.linkProgram(p);
    this.uMVP = gl.getUniformLocation(p, 'uMVP'); this.uFog = gl.getUniformLocation(p, 'uFog');
    return p;
  }
  makeVAO() {
    const gl = this.gl; const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bindVertexArray(null);
    return { vao, pb, cb, ib, count: 0 };
  }
  upload(mesh, buf, indices) {
    const gl = this.gl; gl.bindVertexArray(mesh.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pb); gl.bufferData(gl.ARRAY_BUFFER, buf.pos.subarray(0, buf.n * 3), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.cb); gl.bufferData(gl.ARRAY_BUFFER, buf.col.subarray(0, buf.n * 4), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);
    gl.bindVertexArray(null); mesh.count = indices.length;
  }

  // ---------- mesh ----------
  rebuild() {
    const m = this.model; const top = Math.min(m.sy - 1, this.slice);
    const infos = m.palette.map((s, i) => {
      if (!i) return null; const inf = blockInfo(s);
      const shape = inf.shape || 'full';
      const boxes = shape === 'stairs' || shape === 'stairsTop' ? stairBoxes(s, shape === 'stairsTop') : SHAPES[shape] || SHAPES.full;
      const own = stateBoxes(s);
      const see = !!inf.see && !/_leaves$/.test(baseId(s)); // leaves are solid, so trees don't look like ghosts
      let rgb = hexRGB(inf.color); if (this.opts.dim?.(i)) { const g = (rgb[0] + rgb[1] + rgb[2]) / 3; rgb = rgb.map(c => (c * 0.15 + g * 0.85) * 0.45 + 18); }
      return { rgb, see, full: !own && (boxes === SHAPES.full || shape === 'pane'), boxes: own || boxes };
    });
    const opaqueFull = (x, y, z) => {
      if (y > top || !m.inBounds(x, y, z)) return false;
      const p = m.cells[m.idx(x, y, z)]; const inf = infos[p]; return !!inf && inf.full && !inf.see;
    };
    const solid = new Buf(), glass = new Buf(); const si = [], gi = [];
    const { sx, sz } = m;
    for (let y = 0; y <= top; y++) for (let z = 0; z < sz; z++) for (let x = 0; x < sx; x++) {
      const p = m.cells[(y * sz + z) * sx + x]; if (!p) continue;
      const inf = infos[p]; const buf = inf.see ? glass : solid; const ind = inf.see ? gi : si;
      const tint = 0.93 + hash(x, y, z) * 0.1; const alpha = inf.see ? 120 : 255;
      for (const box of inf.boxes) {
        for (const [[nx, ny, nz], shade] of FACES) {
          if (inf.full) {
            const xx = x + nx, yy = y + ny, zz = z + nz;
            if (opaqueFull(xx, yy, zz)) continue;
            if (inf.see && yy <= top && m.get(xx, yy, zz) === p) continue;
          }
          const k = shade * tint;
          const r = Math.min(255, inf.rgb[0] * k), g = Math.min(255, inf.rgb[1] * k), b = Math.min(255, inf.rgb[2] * k);
          const [x0, y0, z0, x1, y1, z1] = box; const base = buf.n;
          const X0 = x + x0, X1 = x + x1, Y0 = y + y0, Y1 = y + y1, Z0 = z + z0, Z1 = z + z1;
          if (nx === 1) { buf.push(X1, Y0, Z0, r, g, b, alpha); buf.push(X1, Y1, Z0, r, g, b, alpha); buf.push(X1, Y1, Z1, r, g, b, alpha); buf.push(X1, Y0, Z1, r, g, b, alpha); }
          else if (nx === -1) { buf.push(X0, Y0, Z1, r, g, b, alpha); buf.push(X0, Y1, Z1, r, g, b, alpha); buf.push(X0, Y1, Z0, r, g, b, alpha); buf.push(X0, Y0, Z0, r, g, b, alpha); }
          else if (ny === 1) { buf.push(X0, Y1, Z0, r, g, b, alpha); buf.push(X0, Y1, Z1, r, g, b, alpha); buf.push(X1, Y1, Z1, r, g, b, alpha); buf.push(X1, Y1, Z0, r, g, b, alpha); }
          else if (ny === -1) { buf.push(X0, Y0, Z1, r, g, b, alpha); buf.push(X0, Y0, Z0, r, g, b, alpha); buf.push(X1, Y0, Z0, r, g, b, alpha); buf.push(X1, Y0, Z1, r, g, b, alpha); }
          else if (nz === 1) { buf.push(X1, Y0, Z1, r, g, b, alpha); buf.push(X1, Y1, Z1, r, g, b, alpha); buf.push(X0, Y1, Z1, r, g, b, alpha); buf.push(X0, Y0, Z1, r, g, b, alpha); }
          else { buf.push(X0, Y0, Z0, r, g, b, alpha); buf.push(X0, Y1, Z0, r, g, b, alpha); buf.push(X1, Y1, Z0, r, g, b, alpha); buf.push(X1, Y0, Z0, r, g, b, alpha); }
          ind.push(base, base + 1, base + 2, base, base + 2, base + 3);
        }
      }
    }
    this.upload(this.meshes.solid, solid, new Uint32Array(si));
    this.upload(this.meshes.glass, glass, new Uint32Array(gi));
    this.buildGrid();
    this.draw();
  }
  buildGrid() {
    const m = this.model; const b = new Buf(); const idx = [];
    const line = (a, c, col) => { const i = b.n; b.push(...a, ...col); b.push(...c, ...col); idx.push(i, i + 1); };
    const g = [70, 76, 86, 255];
    for (let x = 0; x <= m.sx; x += (m.sx > 64 ? 8 : 1)) line([x, 0, 0], [x, 0, m.sz], g);
    for (let z = 0; z <= m.sz; z += (m.sz > 64 ? 8 : 1)) line([0, 0, z], [m.sx, 0, z], g);
    if (this.slice < m.sy) { // outline the slice plane
      const y = this.slice + 1, c = [217, 135, 74, 255];
      line([0, y, 0], [m.sx, y, 0], c); line([m.sx, y, 0], [m.sx, y, m.sz], c); line([m.sx, y, m.sz], [0, y, m.sz], c); line([0, y, m.sz], [0, y, 0], c);
    }
    this.upload(this.meshes.lines, b, new Uint32Array(idx));
  }
  boxLines(a, c, col) {
    const b = new Buf(); const idx = [];
    const [x0, y0, z0] = [Math.min(a[0], c[0]) - .01, Math.min(a[1], c[1]) - .01, Math.min(a[2], c[2]) - .01];
    const [x1, y1, z1] = [Math.max(a[0], c[0]) + 1.01, Math.max(a[1], c[1]) + 1.01, Math.max(a[2], c[2]) + 1.01];
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
    for (const p of P) b.push(...p, ...col);
    idx.push(0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7);
    this.upload(this.meshes.hover, b, new Uint32Array(idx));
  }

  // ---------- camera ----------
  /** Aim at part of the build: lo and hi are opposite corners. */
  focus(lo, hi) {
    this.target = [0, 1, 2].map(a => (lo[a] + hi[a] + 1) / 2); this.dist = Math.max(14, Math.hypot(...hi.map((v, a) => v + 1 - lo[a])) * 1.15); this.draw();
  }
  fit() {
    const m = this.model; this.target = [m.sx / 2, Math.min(m.sy, 12) / 3, m.sz / 2];
    this.dist = Math.max(12, Math.hypot(m.sx, m.sy, m.sz) * 0.9); this.draw();
  }
  camera() {
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const eye = [this.target[0] + this.dist * cp * Math.sin(this.yaw), this.target[1] + this.dist * sp, this.target[2] + this.dist * cp * Math.cos(this.yaw)];
    const f = norm(sub(this.target, eye)); const r = norm(cross(f, [0, 1, 0])); const u = cross(r, f);
    return { eye, f, r, u };
  }
  matrix() {
    const { eye, f, r, u } = this.camera();
    const w = this.canvas.width, h = this.canvas.height, aspect = w / Math.max(1, h);
    const fov = 50 * Math.PI / 180, t = 1 / Math.tan(fov / 2), near = 0.1, far = this.dist * 6 + 500;
    const view = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1];
    const proj = [t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0];
    return mul(proj, view);
  }
  ray(px, py) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((px - rect.left) / rect.width) * 2 - 1, ny = 1 - ((py - rect.top) / rect.height) * 2;
    const { eye, f, r, u } = this.camera(); const t = Math.tan(25 * Math.PI / 180), aspect = rect.width / Math.max(1, rect.height);
    const d = norm([f[0] + r[0] * nx * t * aspect + u[0] * ny * t, f[1] + r[1] * nx * t * aspect + u[1] * ny * t, f[2] + r[2] * nx * t * aspect + u[2] * ny * t]);
    return { o: eye, d };
  }

  // ---------- picking ----------
  pick(px, py) {
    const { o, d } = this.ray(px, py); const m = this.model; const top = Math.min(m.sy - 1, this.slice);
    // Enter the grid box.
    let tmin = 0, tmax = Infinity; const lo = [0, 0, 0], hi = [m.sx, top + 1, m.sz];
    let enterAxis = -1;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) { tmax = -1; break; } continue; }
      let t1 = (lo[a] - o[a]) / d[a], t2 = (hi[a] - o[a]) / d[a]; if (t1 > t2) [t1, t2] = [t2, t1];
      if (t1 > tmin) { tmin = t1; enterAxis = a; } tmax = Math.min(tmax, t2);
    }
    if (tmax >= tmin && tmax > 0) {
      const p = [o[0] + d[0] * (tmin + 1e-4), o[1] + d[1] * (tmin + 1e-4), o[2] + d[2] * (tmin + 1e-4)];
      const c = p.map((v, a) => Math.min(Math.floor(v), hi[a] - 1));
      const step = d.map(v => (v > 0 ? 1 : -1));
      const tDelta = d.map(v => Math.abs(1 / v));
      const tMax = c.map((v, a) => { const next = v + (step[a] > 0 ? 1 : 0); return tmin + (next - p[a]) / d[a]; });
      let n = [0, 0, 0]; if (enterAxis >= 0) n[enterAxis] = -step[enterAxis];
      for (let i = 0; i < 2000; i++) {
        if (c[0] < 0 || c[1] < 0 || c[2] < 0 || c[0] >= hi[0] || c[1] >= hi[1] || c[2] >= hi[2]) break;
        if (m.get(c[0], c[1], c[2])) return { x: c[0], y: c[1], z: c[2], n };
        const a = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : (tMax[1] < tMax[2] ? 1 : 2);
        c[a] += step[a]; tMax[a] += tDelta[a]; n = [0, 0, 0]; n[a] = -step[a];
      }
    }
    // Missed every block: use the ground plane so you can build on empty space.
    if (d[1] < -1e-6) {
      const t = -o[1] / d[1]; const x = Math.floor(o[0] + d[0] * t), z = Math.floor(o[2] + d[2] * t);
      return { x, y: -1, z, n: [0, 1, 0], ground: true };
    }
    return null;
  }
  targetCell(hit) {
    if (!hit) return null;
    if (this.tool === 'place' || (this.tool === 'box' && !this.opts.boxErase?.())) return [hit.x + hit.n[0], hit.y + hit.n[1], hit.z + hit.n[2]];
    if (hit.ground) return null;
    return [hit.x, hit.y, hit.z];
  }

  // ---------- editing ----------
  snapshot() {
    const m = this.model;
    this.undoStack.push({ sx: m.sx, sy: m.sy, sz: m.sz, cells: m.cells.slice(), palette: [...m.palette] });
    if (this.undoStack.length > 40) this.undoStack.shift();
    this.redoStack = [];
  }
  restore(from, to) {
    const s = from.pop(); if (!s) return;
    const m = this.model; to.push({ sx: m.sx, sy: m.sy, sz: m.sz, cells: m.cells.slice(), palette: [...m.palette] });
    Object.assign(m, { sx: s.sx, sy: s.sy, sz: s.sz, cells: s.cells, palette: s.palette, index: new Map(s.palette.map((p, i) => [p, i])) });
    this.rebuild(); this.opts.onChange?.();
  }
  undo() { this.restore(this.undoStack, this.redoStack); }
  redo() { this.restore(this.redoStack, this.undoStack); }

  apply(px, py) {
    const hit = this.pick(px, py); const m = this.model;
    if (this.tool === 'pick') { if (hit && !hit.ground) this.opts.onPick?.(m.stateAt(hit.x, hit.y, hit.z)); return; }
    if (this.tool === 'inspect') { this.opts.onInspect?.(hit && !hit.ground ? { ...hit, state: m.stateAt(hit.x, hit.y, hit.z) } : null); return; }
    const c = this.targetCell(hit); if (!c) return;
    if (this.tool === 'box') {
      if (!this.boxStart) { this.boxStart = c; this.boxLines(c, c, [63, 176, 164, 255]); this.draw(); this.opts.onBoxStart?.(); return; }
      this.snapshot();
      const a = this.boxStart; this.boxStart = null;
      const lo = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2])], hi = [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2])];
      const state = this.opts.boxErase?.() ? 'minecraft:air' : this.block;
      if (state !== 'minecraft:air') {
        for (const corner of [lo, hi]) { const s = m.set(corner[0], corner[1], corner[2], state); for (let i = 0; i < 3; i++) { lo[i] += s[i]; hi[i] += s[i]; this.target[i] += s[i]; } }
      }
      m.fill(lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], state);
      this.after(); return;
    }
    this.snapshot();
    const r = (this.brush - 1) / 2; const cells = [];
    for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) cells.push([c[0] + dx, c[1] + dy, c[2] + dz]);
    let shift = [0, 0, 0];
    for (const [x, y, z] of cells) {
      const X = x + shift[0], Y = y + shift[1], Z = z + shift[2];
      if (Y < 0 && this.tool !== 'erase') continue;
      if (this.tool === 'place') { if (!m.get(X, Y, Z)) { const s = m.set(X, Y, Z, this.block); shift = shift.map((v, i) => v + s[i]); } }
      else if (this.tool === 'erase') m.set(X, Y, Z, 0);
      else if (this.tool === 'paint') { if (m.get(X, Y, Z)) m.set(X, Y, Z, this.block); }
    }
    if (shift.some(Boolean)) { this.target = this.target.map((v, i) => v + shift[i]); }
    this.after();
  }
  after() { this.hover = null; this.rebuild(); this.opts.onChange?.(); }
  setTool(t) { this.tool = t; this.boxStart = null; this.meshes.hover.count = 0; this.draw(); }
  setSlice(y) { this.slice = y; this.rebuild(); }
  setModel(m) { this.model = m; this.undoStack = []; this.redoStack = []; this.rebuild(); this.fit(); }

  // ---------- input ----------
  bindInput() {
    const c = this.canvas; const pts = new Map(); let down = null, pinch = null;
    c.style.touchAction = 'none';
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: Date.now(), moved: 0, button: e.button, shift: e.shiftKey };
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }; if (down) down.moved = 99; }
    });
    c.addEventListener('pointermove', (e) => {
      const prev = pts.get(e.pointerId);
      if (!prev) { this.updateHover(e.clientX, e.clientY); return; }
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        this.dist = clamp(this.dist * pinch.d / Math.max(1, d), 3, 800); this.pan(mx - pinch.mx, my - pinch.my); pinch = { d, mx, my }; this.draw(); return;
      }
      if (!down) return;
      down.moved += Math.abs(dx) + Math.abs(dy);
      if (down.moved < 6) return;
      if (down.button === 2 || down.button === 1 || down.shift) this.pan(dx, dy);
      else { this.yaw -= dx * 0.008; this.pitch = clamp(this.pitch + dy * 0.008, -1.45, 1.45); }
      this.draw();
    });
    const end = (e) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = null;
      if (down && pts.size === 0) {
        if (down.moved < 6 && Date.now() - down.t < 600 && down.button === 0 && this.tool !== 'orbit') this.apply(e.clientX, e.clientY);
        down = null;
      }
    };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('pointerleave', () => { if (!pts.size && !this.boxStart) { this.meshes.hover.count = 0; this.draw(); } });
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.dist = clamp(this.dist * Math.exp(e.deltaY * 0.0012), 3, 800); this.draw(); }, { passive: false });
  }
  pan(dx, dy) {
    const { r, u } = this.camera(); const s = this.dist * 0.0016;
    for (let i = 0; i < 3; i++) this.target[i] += (-r[i] * dx + u[i] * dy) * s;
  }
  updateHover(px, py) {
    if (this.tool === 'orbit') return;
    const c = this.targetCell(this.pick(px, py));
    if (!c) { this.meshes.hover.count = 0; this.draw(); return; }
    const r = this.tool === 'box' || this.tool === 'pick' || this.tool === 'inspect' ? 0 : (this.brush - 1) / 2;
    const col = this.tool === 'erase' ? [224, 90, 79, 255] : [255, 255, 255, 255];
    if (this.boxStart) this.boxLines(this.boxStart, c, [63, 176, 164, 255]);
    else this.boxLines([c[0] - r, c[1] - r, c[2] - r], [c[0] + r, c[1] + r, c[2] + r], col);
    this.draw();
  }

  // ---------- draw ----------
  draw() {
    if (this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = 0; this.render(); });
  }
  render() {
    const gl = this.gl, c = this.canvas; const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0.08, 0.09, 0.11, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(this.prog); gl.uniformMatrix4fv(this.uMVP, false, new Float32Array(this.matrix())); gl.uniform1f(this.uFog, this.dist * 1.2);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    const drawMesh = (mesh, mode) => { if (!mesh.count) return; gl.bindVertexArray(mesh.vao); gl.drawElements(mode, mesh.count, gl.UNSIGNED_INT, 0); };
    drawMesh(this.meshes.solid, gl.TRIANGLES);
    drawMesh(this.meshes.lines, gl.LINES);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    drawMesh(this.meshes.glass, gl.TRIANGLES);
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    drawMesh(this.meshes.hover, gl.LINES);
    gl.bindVertexArray(null);
  }
  snapshotPNG() { this.render(); return this.canvas.toDataURL('image/png'); }
  dispose() { this.ro.disconnect(); cancelAnimationFrame(this.raf); }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function mul(a, b) { // column-major 4x4
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
