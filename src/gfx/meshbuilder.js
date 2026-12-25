// Procedural mesh builder. Everything in Petalwick is modelled in code: no asset files.
// One builder feeds two vertex formats:
//   packStatic() 24 bytes: pos f32x3 | normal i8x3 + lampGlow i8 | rgb u8x3 + emissive u8 | ground,sway,gloss,sparkle u8x4
//   packRigged() 28 bytes: pos f32x3 | normal i8x3 + 0 | rgb u8x3 + tintMask u8 | bone0,bone1,weight1,material u8x4 | uv u16x2
import { TAU } from '../core/math.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class MeshBuilder {
  /** q scales every segment count: 1 = hero, ~0.5 = seen from across the plaza */
  constructor(q = 1) {
    this.q = q;
    this.p = []; this.n = []; this.c = []; this.a = []; this.b = []; this.uv = []; this.i = [];
    this.count = 0;
    // current state, applied to every emitted vertex
    this.col = [1, 1, 1]; this.emissive = 0;
    this.ground = 0; this.sway = 0; this.gloss = 0; this.sparkle = 0; this.glow = 0;
    this.bone = 0; this.bone2 = 0; this.weight = 0; this.mat = 0; this.tint = 0;
    this.stack = []; this.m = null; // optional 2D transform {x,y,z,ry,s,sy}
    this.ao = null;       // [y0, y1, dark] gradient in world space
  }
  set(o) { Object.assign(this, o); return this; }
  color(c, emissive = 0) { this.col = c; this.emissive = emissive; return this; }
  push(x, y, z, ry = 0, s = 1) {
    const p = this.m || { x: 0, y: 0, z: 0, ry: 0, s: 1 };
    this.stack.push(this.m);
    const c = Math.cos(p.ry), sn = Math.sin(p.ry);
    this.m = { x: p.x + (x * c + z * sn) * p.s, y: p.y + y * p.s, z: p.z + (-x * sn + z * c) * p.s, ry: p.ry + ry, s: p.s * s };
    return this;
  }
  pop() { this.m = this.stack.pop(); return this; }

  v(x, y, z, nx, ny, nz, u = 0, v = 0, col = this.col) {
    const m = this.m;
    if (m) {
      const c = Math.cos(m.ry), s = Math.sin(m.ry);
      const X = m.x + (x * c + z * s) * m.s, Z = m.z + (-x * s + z * c) * m.s;
      y = m.y + y * m.s; x = X; z = Z;
      const NX = nx * c + nz * s; nz = -nx * s + nz * c; nx = NX;
    }
    let k = 1;
    if (this.ao) { const t = Math.min(1, Math.max(0, (y - this.ao[0]) / (this.ao[1] - this.ao[0]))); k = this.ao[2] + (1 - this.ao[2]) * t; }
    this.p.push(x, y, z); this.n.push(nx, ny, nz);
    this.c.push(col[0] * k, col[1] * k, col[2] * k, this.emissive);
    this.a.push(this.ground, this.sway, this.gloss, this.sparkle, this.glow);
    this.b.push(this.bone, this.bone2, this.weight, this.mat, this.tint);
    this.uv.push(u, v);
    return this.count++;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  quadI(a, b, c, d) { this.i.push(a, b, c, a, c, d); }

  /** flat quad, counter-clockwise seen from the front; two-sided adds the back face */
  quad(a, b, c, d, two = false) {
    const n = norm(cross(sub(b, a), sub(d, a)));
    const q = [a, b, c, d].map((p) => this.v(p[0], p[1], p[2], n[0], n[1], n[2]));
    this.quadI(...q);
    if (two) { const r = [d, c, b, a].map((p) => this.v(p[0], p[1], p[2], -n[0], -n[1], -n[2])); this.quadI(...r); }
  }
  tri3(a, b, c, two = false) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    const q = [a, b, c].map((p) => this.v(p[0], p[1], p[2], n[0], n[1], n[2]));
    this.tri(...q);
    if (two) { const r = [c, b, a].map((p) => this.v(p[0], p[1], p[2], -n[0], -n[1], -n[2])); this.tri(...r); }
  }

  /** axis-aligned box, centre bottom at (x,y,z) */
  box(x, y, z, w, h, d) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.quad([a, y, f], [b, y, f], [b, t, f], [a, t, f]);
    this.quad([b, y, e], [a, y, e], [a, t, e], [b, t, e]);
    this.quad([b, y, f], [b, y, e], [b, t, e], [b, t, f]);
    this.quad([a, y, e], [a, y, f], [a, t, f], [a, t, e]);
    this.quad([a, t, f], [b, t, f], [b, t, e], [a, t, e]);
    return this;
  }

  /** ellipsoid. shade(ny) may return a colour. */
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 10, rings = 7, shade = null) {
    if (this.q !== 1) { seg = Math.max(5, Math.round(seg * this.q)); rings = Math.max(4, Math.round(rings * this.q)); }
    const base = this.count;
    for (let r = 0; r <= rings; r++) {
      const ph = (r / rings) * Math.PI, sp = Math.sin(ph), cp = Math.cos(ph);
      for (let s = 0; s <= seg; s++) {
        const th = (s / seg) * TAU, nx = Math.sin(th) * sp, nz = Math.cos(th) * sp;
        const n = norm([nx / rx, cp / ry, nz / rz]);
        this.v(x + nx * rx, y + cp * ry, z + nz * rz, n[0], n[1], n[2], s / seg, r / rings, shade ? shade(cp, nx, nz) : this.col);
      }
    }
    const w = seg + 1;
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      const a = base + r * w + s, b = a + w;
      if (r > 0) this.tri(a, b, a + 1);
      if (r < rings - 1) this.tri(a + 1, b, b + 1);
    }
    return this;
  }

  /**
   * Loft a tube through rings: {p:[x,y,z], rx, rz, col?, bone?, bone2?, weight?, tint?, mat?}
   * Rings lie in the plane perpendicular to the path unless flat=true (then in XZ).
   */
  loft(rings, seg = 8, { flat = false, capA = true, capB = true, wave = null, open = false } = {}) {
    if (this.q !== 1) seg = Math.max(4, Math.round(seg * this.q));
    const base = this.count, save = { col: this.col, bone: this.bone, bone2: this.bone2, weight: this.weight, tint: this.tint, mat: this.mat };
    const pts = [];
    for (let r = 0; r < rings.length; r++) {
      const R = rings[r], P = R.p;
      const prev = rings[Math.max(0, r - 1)].p, next = rings[Math.min(rings.length - 1, r + 1)].p;
      let d = flat ? [0, 1, 0] : norm(sub(next, prev));
      if (!isFinite(d[0]) || (d[0] === 0 && d[1] === 0 && d[2] === 0)) d = [0, 1, 0];
      const refv = Math.abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0];
      const X = norm(cross(refv, d)), Z = norm(cross(X, d)); // X x Z spans the ring
      const row = [];
      for (let s = 0; s <= seg; s++) {
        const th = (s / seg) * TAU; let k = 1, dy = 0;
        if (wave) { const w = wave(r, th); k = w[0]; dy = w[1] || 0; }
        const cx = Math.sin(th) * R.rx * k, cz = Math.cos(th) * (R.rz ?? R.rx) * k;
        row.push([P[0] - X[0] * cx - Z[0] * cz, P[1] - X[1] * cx - Z[1] * cz + dy, P[2] - X[2] * cx - Z[2] * cz]);
      }
      pts.push(row);
    }
    for (let r = 0; r < rings.length; r++) {
      const R = rings[r];
      if (R.col) this.col = R.col;
      if (R.bone !== undefined) this.bone = R.bone;
      if (R.bone2 !== undefined) this.bone2 = R.bone2;
      if (R.weight !== undefined) this.weight = R.weight;
      if (R.tint !== undefined) this.tint = R.tint;
      if (R.mat !== undefined) this.mat = R.mat;
      for (let s = 0; s <= seg; s++) {
        const q = pts[r][s];
        const du = sub(pts[r][(s + 1) % seg], pts[r][(s - 1 + seg) % seg]);
        const dv = sub(pts[Math.min(rings.length - 1, r + 1)][s], pts[Math.max(0, r - 1)][s]);
        const n = norm(cross(du, dv));
        this.v(q[0], q[1], q[2], n[0], n[1], n[2], s / seg, r / (rings.length - 1));
      }
    }
    const w = seg + 1;
    for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) {
      const a = base + r * w + s, b = a + w;
      this.tri(a, a + 1, b); this.tri(a + 1, b + 1, b);
      if (open) { this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1); }
    }
    const cap = (r, flip) => {
      const R = rings[r], other = rings[r === 0 ? Math.min(1, rings.length - 1) : r - 1];
      const n = norm(sub(R.p, other.p));
      const c = this.v(R.p[0], R.p[1], R.p[2], n[0], n[1], n[2]);
      const first = this.count;
      for (let s = 0; s <= seg; s++) { const q = pts[r][s]; this.v(q[0], q[1], q[2], n[0], n[1], n[2]); }
      for (let s = 0; s < seg; s++) flip ? this.tri(c, first + s + 1, first + s) : this.tri(c, first + s, first + s + 1);
    };
    if (capA) { const R = rings[0]; this.set({ col: R.col || this.col, bone: R.bone ?? this.bone, bone2: R.bone2 ?? this.bone2, weight: R.weight ?? this.weight }); cap(0, true); }
    if (capB) { const R = rings[rings.length - 1]; this.set({ col: R.col || this.col, bone: R.bone ?? this.bone, bone2: R.bone2 ?? this.bone2, weight: R.weight ?? this.weight }); cap(rings.length - 1, false); }
    this.set(save);
    return this;
  }
  /** vertical profile of [y, radius] pairs */
  lathe(x, y, z, prof, seg = 10, opt = {}) {
    return this.loft(prof.map(([h, r, col]) => ({ p: [x, y + h, z], rx: r, col })), seg, { flat: true, capA: false, capB: true, ...opt });
  }
  cyl(x, y, z, r, h, seg = 8, r2 = r) { return this.lathe(x, y, z, [[0, r], [h, r2]], seg); }
  cone(x, y, z, r, h, seg = 8) { return this.lathe(x, y, z, [[0, r], [h * 0.5, r * 0.52], [h, 0.01]], seg, { capB: false }); }
  tube(points, r, seg = 6, r2 = r) {
    return this.loft(points.map((p, k) => ({ p, rx: r + (r2 - r) * (k / (points.length - 1)) })), seg);
  }
  torus(x, y, z, R, r, seg = 16, sides = 6, a0 = 0, a1 = TAU, axis = 'z') {
    if (this.q !== 1) { seg = Math.max(8, Math.round(seg * this.q)); sides = Math.max(4, Math.round(sides * this.q)); }
    const pts = [];
    for (let s = 0; s <= seg; s++) {
      const t = a0 + (a1 - a0) * (s / seg), c = Math.cos(t) * R, q = Math.sin(t) * R;
      pts.push(axis === 'z' ? [x + c, y + q, z] : axis === 'y' ? [x + c, y, z - q] : [x, y + q, z + c]);
    }
    const full = Math.abs(a1 - a0) > 6.28, base = this.count;
    for (let s = 0; s <= seg; s++) {
      const t = a0 + (a1 - a0) * (s / seg);
      const rad = axis === 'z' ? [Math.cos(t), Math.sin(t), 0] : axis === 'y' ? [Math.cos(t), 0, -Math.sin(t)] : [0, Math.sin(t), Math.cos(t)];
      const up = axis === 'z' ? [0, 0, 1] : axis === 'y' ? [0, 1, 0] : [1, 0, 0];
      for (let k = 0; k <= sides; k++) {
        const f = (k / sides) * TAU, cf = Math.cos(f), sf = Math.sin(f);
        const n = [rad[0] * cf + up[0] * sf, rad[1] * cf + up[1] * sf, rad[2] * cf + up[2] * sf];
        this.v(pts[s][0] + n[0] * r, pts[s][1] + n[1] * r, pts[s][2] + n[2] * r, n[0], n[1], n[2]);
      }
    }
    const flip = axis === 'x'; // keep outward winding for every axis
    for (let s = 0; s < seg; s++) for (let k = 0; k < sides; k++) {
      const a = base + s * (sides + 1) + k, b = a + sides + 1;
      if (flip) { this.tri(a, a + 1, b); this.tri(a + 1, b + 1, b); } else { this.tri(a, b, a + 1); this.tri(a + 1, b, b + 1); }
    }
    return full;
  }
  /** five-point heart/star style flat extrusion from a 2D outline (convex-ish fan from centre), facing +z */
  extrude(outline, depth, cx = 0, cy = 0, cz = 0) {
    const n = outline.length, f = depth / 2;
    const c0 = this.v(cx, cy, cz + f, 0, 0, 1), a = this.count;
    for (const [x, y] of outline) this.v(cx + x, cy + y, cz + f, 0, 0, 1);
    for (let k = 0; k < n; k++) this.tri(c0, a + k, a + ((k + 1) % n));
    const c1 = this.v(cx, cy, cz - f, 0, 0, -1), b = this.count;
    for (const [x, y] of outline) this.v(cx + x, cy + y, cz - f, 0, 0, -1);
    for (let k = 0; k < n; k++) this.tri(c1, b + ((k + 1) % n), b + k);
    for (let k = 0; k < n; k++) {
      const p = outline[k], q = outline[(k + 1) % n];
      this.quad([cx + p[0], cy + p[1], cz - f], [cx + q[0], cy + q[1], cz - f], [cx + q[0], cy + q[1], cz + f], [cx + p[0], cy + p[1], cz + f]);
    }
    return this;
  }

  packStatic() {
    const n = this.count, buf = new ArrayBuffer(n * 24), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
    const b8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let k = 0; k < n; k++) {
      const o = k * 24;
      f[k * 6] = this.p[k * 3]; f[k * 6 + 1] = this.p[k * 3 + 1]; f[k * 6 + 2] = this.p[k * 3 + 2];
      i8[o + 12] = this.n[k * 3] * 127; i8[o + 13] = this.n[k * 3 + 1] * 127; i8[o + 14] = this.n[k * 3 + 2] * 127;
      i8[o + 15] = Math.min(1, this.a[k * 5 + 4]) * 127;
      for (let c = 0; c < 4; c++) { u8[o + 16 + c] = b8(this.c[k * 4 + c]); u8[o + 20 + c] = b8(this.a[k * 5 + c]); }
    }
    return { data: new Uint8Array(buf), index: new Uint32Array(this.i), count: n };
  }
  packRigged() {
    const n = this.count, buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf), u16 = new Uint16Array(buf);
    const b8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let k = 0; k < n; k++) {
      const o = k * 28;
      f[k * 7] = this.p[k * 3]; f[k * 7 + 1] = this.p[k * 3 + 1]; f[k * 7 + 2] = this.p[k * 3 + 2];
      i8[o + 12] = this.n[k * 3] * 127; i8[o + 13] = this.n[k * 3 + 1] * 127; i8[o + 14] = this.n[k * 3 + 2] * 127;
      u8[o + 16] = b8(this.c[k * 4]); u8[o + 17] = b8(this.c[k * 4 + 1]); u8[o + 18] = b8(this.c[k * 4 + 2]); u8[o + 19] = b8(this.b[k * 5 + 4]);
      u8[o + 20] = this.b[k * 5]; u8[o + 21] = this.b[k * 5 + 1]; u8[o + 22] = b8(this.b[k * 5 + 2]); u8[o + 23] = this.b[k * 5 + 3];
      u16[o / 2 + 12] = Math.max(0, Math.min(1, this.uv[k * 2])) * 65535; u16[o / 2 + 13] = Math.max(0, Math.min(1, this.uv[k * 2 + 1])) * 65535;
    }
    return { data: new Uint8Array(buf), index: n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), count: n }; // small numbers cannot name more than 65536 corners: a huge model gets big ones instead of a scramble
  }
}

export const heartOutline = (s, n = 20) => Array.from({ length: n }, (_, k) => {
  const t = -(k / n) * TAU; // counter-clockwise from +z
  return [s * 0.0625 * 16 * Math.sin(t) ** 3 * (1), s * 0.0625 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
});
export const starOutline = (R, r = R * 0.5, n = 5) => Array.from({ length: n * 2 }, (_, k) => {
  const a = Math.PI / 2 + (k / (n * 2)) * TAU, q = k % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q];
});
