// Tiny skeletal rig. A Skeleton is shared data; a Rig is one posed instance that owns one row of the bone texture.
import { aff, affMul } from '../core/math.js';
import { ROW_W, BONE0 } from '../gfx/layout.js';

export class Skeleton {
  /** bones: [name, parentIndex, x, y, z] in bind pose */
  constructor(bones) { this.n = bones.length; this.names = bones.map((b) => b[0]); this.parent = bones.map((b) => b[1]); this.pivot = bones.map((b) => [b[2], b[3], b[4]]); this.id = Object.fromEntries(this.names.map((n, k) => [n, k])); }
}
const L = new Float32Array(12);

export class Rig {
  constructor(skel, row) {
    this.s = skel; this.row = row; const n = skel.n;
    this.rx = new Float32Array(n); this.ry = new Float32Array(n); this.rz = new Float32Array(n); this.sc = new Float32Array(n).fill(1); // current
    this.tx = new Float32Array(n); this.ty = new Float32Array(n); this.tz = new Float32Array(n);                                     // target
    this.J = new Float32Array(n * 12); this.off = [0, 0, 0]; this.toff = [0, 0, 0];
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
