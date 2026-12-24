// Tiny skeletal rig. A Skeleton is shared data; a Rig is one posed instance that owns one row of the bone texture.
import { aff, affMul } from '../core/math.js';
import { ROW_W, BONE0 } from '../gfx/layout.js';

export class Skeleton {
  /** bones: [name, parentIndex, x, y, z] in bind pose */
  constructor(bones) { this.n = bones.length; this.names = bones.map((b) => b[0]); this.parent = bones.map((b) => b[1]); this.pivot = bones.map((b) => [b[2], b[3], b[4]]); this.id = Object.fromEntries(this.names.map((n, k) => [n, k])); }
}
const L = new Float32Array(12);
const STEP = 1 / 120;  // the longest spring step: the same feel at 20 and at 60 fps

export class Rig {
  constructor(skel, row) {
    this.s = skel; this.row = row; const n = skel.n;
    this.rx = new Float32Array(n); this.ry = new Float32Array(n); this.rz = new Float32Array(n); this.sc = new Float32Array(n).fill(1); // current
    this.tx = new Float32Array(n); this.ty = new Float32Array(n); this.tz = new Float32Array(n);                                     // target
    this.J = new Float32Array(n * 12); this.off = [0, 0, 0]; this.toff = [0, 0, 0];
    this.wx = new Float32Array(n); this.wy = new Float32Array(n); this.wz = new Float32Array(n); this.woff = [0, 0, 0]; // spring speeds
    this.give = new Float32Array(n).fill(1); // per-bone stiffness: below 1 a joint drags behind (follow-through)
    this.kx = new Float32Array(n); this.ky = new Float32Array(n); this.kz = new Float32Array(n); this.koff = [0, 0, 0];  // a kept pose, for blending
    this.tint = [1, 1, 1, 0]; this.par = [0, 0, 0, 0];
  }
  reset() { this.tx.fill(0); this.ty.fill(0); this.tz.fill(0); this.toff[0] = this.toff[1] = this.toff[2] = 0; return this; }
  set(b, x, y = 0, z = 0) { this.tx[b] = x; this.ty[b] = y; this.tz[b] = z; }
  /** glide every joint toward its target: free, forgiving blending between any two animations */
  ease(rate, dt) {
    const k = 1 - Math.exp(-rate * dt);
    for (let b = 0; b < this.s.n; b++) { this.rx[b] += (this.tx[b] - this.rx[b]) * k; this.ry[b] += (this.ty[b] - this.ry[b]) * k; this.rz[b] += (this.tz[b] - this.rz[b]) * k; }
    for (let a = 0; a < 3; a++) this.off[a] += (this.toff[a] - this.off[a]) * k;
  }
  /** like ease, but with weight: joints gather speed, overshoot a little and settle. zeta 1 = no overshoot */
  spring(w, dt, zeta = 0.85) {
    const n = Math.max(1, Math.ceil(dt / STEP - 0.01)), h = dt / n;
    for (let b = 0; b < this.s.n; b++) {
      const k = w * this.give[b], a = h * k * k, d = 1 / (1 + 2 * zeta * k * h + h * a);
      for (let i = 0; i < n; i++) {
        this.wx[b] = (this.wx[b] + a * (this.tx[b] - this.rx[b])) * d; this.rx[b] += h * this.wx[b];
        this.wy[b] = (this.wy[b] + a * (this.ty[b] - this.ry[b])) * d; this.ry[b] += h * this.wy[b];
        this.wz[b] = (this.wz[b] + a * (this.tz[b] - this.rz[b])) * d; this.rz[b] += h * this.wz[b];
      }
    }
    const a = h * w * w, d = 1 / (1 + 2 * zeta * w * h + h * a);
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { this.woff[j] = (this.woff[j] + a * (this.toff[j] - this.off[j])) * d; this.off[j] += h * this.woff[j]; }
  }
  /** keep the current targets, then start afresh: aim a second pose and mix() the two */
  keep() { this.kx.set(this.tx); this.ky.set(this.ty); this.kz.set(this.tz); for (let j = 0; j < 3; j++) this.koff[j] = this.toff[j]; return this.reset(); }
  /** 0 = the kept pose, 1 = the newest one */
  mix(k) {
    for (let b = 0; b < this.s.n; b++) { this.tx[b] = this.kx[b] + (this.tx[b] - this.kx[b]) * k; this.ty[b] = this.ky[b] + (this.ty[b] - this.ky[b]) * k; this.tz[b] = this.kz[b] + (this.tz[b] - this.kz[b]) * k; }
    for (let j = 0; j < 3; j++) this.toff[j] = this.koff[j] + (this.toff[j] - this.koff[j]) * k;
  }
  /** write skinning matrices for this frame */
  write(out, x, y, z, yaw, pitch = 0, roll = 0, scale = 1) {
    const { s, J } = this, o = this.row * ROW_W * 4; out.set(this.tint, o); out.set(this.par, o + 4);
    for (let b = 0; b < s.n; b++) {
      const p = s.parent[b], v = s.pivot[b];
      if (p < 0) {
        aff(L, 0, v[0] + this.off[0], v[1] + this.off[1], v[2] + this.off[2], this.rx[b], this.ry[b], this.rz[b], this.sc[b]);
        aff(ROOT, 0, x, y, z, pitch, yaw, roll, scale); affMul(J, b * 12, ROOT, 0, L, 0);
      } else { const q = s.pivot[p]; aff(L, 0, v[0] - q[0], v[1] - q[1], v[2] - q[2], this.rx[b], this.ry[b], this.rz[b], this.sc[b]); affMul(J, b * 12, J, p * 12, L, 0); }
      const j = b * 12, t = o + (BONE0 + b * 3) * 4;
      for (let r = 0; r < 3; r++) { const a = J[j + r * 4], c = J[j + r * 4 + 1], d = J[j + r * 4 + 2]; out[t + r * 4] = a; out[t + r * 4 + 1] = c; out[t + r * 4 + 2] = d; out[t + r * 4 + 3] = J[j + r * 4 + 3] - a * v[0] - c * v[1] - d * v[2]; }
    }
  }
  /** world position of a point given in bind-pose space of bone b (valid after write) */
  point(b, p, o = [0, 0, 0]) { const j = b * 12, v = this.s.pivot[b], J = this.J, x = p[0] - v[0], y = p[1] - v[1], z = p[2] - v[2]; for (let r = 0; r < 3; r++) o[r] = J[j + r * 4] * x + J[j + r * 4 + 1] * y + J[j + r * 4 + 2] * z + J[j + r * 4 + 3]; return o; }
}
const ROOT = new Float32Array(12);
