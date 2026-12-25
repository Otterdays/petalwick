// A small skeleton writer for Fernwild's animals. Like rig.js, with two differences: several animals can share one
// bone row (each starts at its own bone number), and a part can be squashed about its pivot without dragging its
// children along, which is how chests breathe and eyes blink.
import { aff, affMul } from '../core/math.js';
import { ROW_W, BONE0 } from '../gfx/layout.js';

const L = new Float32Array(12), ROOT = new Float32Array(12);

export class DinoRig {
  /** bones: [name, parent index or -1, x, y, z] in the pose the mesh was modelled in; parents come first */
  constructor(bones, row, base = 0) {
    const n = this.n = bones.length; this.row = row; this.base = base;
    this.parent = bones.map((b) => b[1]); this.pivot = bones.map((b) => [b[2], b[3], b[4]]);
    this.id = Object.fromEntries(bones.map((b, k) => [b[0], k]));
    for (const k of ['rx', 'ry', 'rz', 'ox', 'oy', 'oz']) this[k] = new Float32Array(n);
    for (const k of ['sx', 'sy', 'sz']) this[k] = new Float32Array(n).fill(1);
    this.J = new Float32Array(n * 12);
  }
  reset() { this.rx.fill(0); this.ry.fill(0); this.rz.fill(0); this.ox.fill(0); this.oy.fill(0); this.oz.fill(0); this.sx.fill(1); this.sy.fill(1); this.sz.fill(1); return this; }
  write(out, x, y, z, yaw, pitch = 0, roll = 0, scale = 1) {
    const { J } = this; aff(ROOT, 0, x, y, z, pitch, yaw, roll, scale);
    for (let b = 0; b < this.n; b++) {
      const p = this.parent[b], v = this.pivot[b], q = p < 0 ? null : this.pivot[p];
      aff(L, 0, v[0] - (q ? q[0] : 0) + this.ox[b], v[1] - (q ? q[1] : 0) + this.oy[b], v[2] - (q ? q[2] : 0) + this.oz[b], this.rx[b], this.ry[b], this.rz[b]);
      affMul(J, b * 12, p < 0 ? ROOT : J, p < 0 ? 0 : p * 12, L, 0);
      const j = b * 12, t = this.row * ROW_W * 4 + (BONE0 + (this.base + b) * 3) * 4;
      for (let r = 0; r < 3; r++) {
        const a = J[j + r * 4] * this.sx[b], c = J[j + r * 4 + 1] * this.sy[b], d = J[j + r * 4 + 2] * this.sz[b];
        out[t + r * 4] = a; out[t + r * 4 + 1] = c; out[t + r * 4 + 2] = d; out[t + r * 4 + 3] = J[j + r * 4 + 3] - a * v[0] - c * v[1] - d * v[2];
      }
    }
  }
  /** where a point of bone b (given in the modelled pose) is now, after write */
  point(b, p, o = [0, 0, 0]) {
    const j = b * 12, v = this.pivot[b], J = this.J, x = p[0] - v[0], y = p[1] - v[1], z = p[2] - v[2];
    for (let r = 0; r < 3; r++) o[r] = J[j + r * 4] * x + J[j + r * 4 + 1] * y + J[j + r * 4 + 2] * z + J[j + r * 4 + 3];
    return o;
  }
  /** blink: eyes are one bone whose middle is at eye height, so squashing it shuts them */
  blink(b, shut) { this.sy[b] = 1 - shut * 0.92; }
}

/** the two header texels of a row: white tint (nothing here is tinted) and how brightly eyes and jewels shine */
export function rowHead(out, row, shine = 0.85) {
  const o = row * ROW_W * 4;
  out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = shine; out[o + 4] = out[o + 5] = out[o + 6] = out[o + 7] = 0;
}
