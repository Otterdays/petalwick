// A closed railway line: a smooth spline measured by arc length, with height, banking and frames.
// Pure maths, no terrain, no DOM: any line, any station and any number of trains can use it.
//
//   const L = new Line(points)              points: [[x, z], ...] round the loop (the last joins the first)
//   L.setHeights(floor, { grade, soft })    floor(x, z, i) = the lowest the rail may be there
//   L.at(s, out)                            x y z, yaw pitch roll, curve at s metres along the line
//   L.nearest(x, z, max)                    { s, d, lat, y } of the closest point, or null
import { wrapPi, clamp } from '../../core/math.js';

const CELL = 12;

/** centripetal Catmull-Rom between p1 and p2 at t: no loops or cusps however unevenly the points lie */
function spline(p0, p1, p2, p3, t) {
  const knot = (a, b) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])));
  const t0 = 0, t1 = t0 + knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), u = t1 + (t2 - t1) * t;
  const mix = (a, b, ta, tb) => [a[0] + (b[0] - a[0]) * (u - ta) / (tb - ta), a[1] + (b[1] - a[1]) * (u - ta) / (tb - ta)];
  const a1 = mix(p0, p1, t0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3), b1 = mix(a1, a2, t0, t2), b2 = mix(a2, a3, t1, t3);
  return mix(b1, b2, t1, t2);
}

/** every value becomes the biggest within w places either side (round the loop) */
const dilate = (a, w) => a.map((_, i) => { let m = -1e9; for (let k = -w; k <= w; k++) { const v = a[(i + k + a.length * 4) % a.length]; if (v > m) m = v; } return m; });
/** the mean of w places either side */
const blur = (a, w) => a.map((_, i) => { let s = 0; for (let k = -w; k <= w; k++) s += a[(i + k + a.length * 4) % a.length]; return s / (w * 2 + 1); });

export class Line {
  constructor(points, { ds = 1, bank = 2.6, maxBank = 0.075, smoothBank = 10, minRadius = 31 } = {}) {
    const P = points.length, dense = [];
    for (let k = 0; k < P; k++) {
      const [a, b, c, d] = [points[(k + P - 1) % P], points[k], points[(k + 1) % P], points[(k + 2) % P]];
      const n = Math.max(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) * 2));
      for (let j = 0; j < n; j++) dense.push(spline(a, b, c, d, j / n));
    }
    dense.push(dense[0]);
    const run = [0];
    for (let k = 1; k < dense.length; k++) run.push(run[k - 1] + Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]));
    this.len = run[run.length - 1];
    const n = this.n = Math.round(this.len / ds); this.ds = this.len / n;
    this.X = new Float64Array(n); this.Z = new Float64Array(n); this.Y = new Float64Array(n);
    for (let i = 0, k = 0; i < n; i++) {
      const s = i * this.ds; while (run[k + 1] < s) k++;
      const u = (s - run[k]) / Math.max(1e-9, run[k + 1] - run[k]);
      this.X[i] = dense[k][0] + (dense[k + 1][0] - dense[k][0]) * u; this.Z[i] = dense[k][1] + (dense[k + 1][1] - dense[k][1]) * u;
    }
    this.relax(minRadius);
    // headings, curvature (radians a metre, + turns left) and the banking that goes with it
    this.yaw = new Float64Array(n); this.curve = new Float64Array(n); this.roll = new Float64Array(n);
    for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; this.yaw[i] = Math.atan2(this.X[b] - this.X[a], this.Z[b] - this.Z[a]); }
    for (let i = 0; i < n; i++) this.curve[i] = wrapPi(this.yaw[(i + 1) % n] - this.yaw[(i + n - 1) % n]) / (2 * this.ds);
    const soft = blur(blur(Array.from(this.curve), Math.round(smoothBank / this.ds)), Math.round(smoothBank / this.ds));
    for (let i = 0; i < n; i++) this.roll[i] = clamp(-soft[i] * bank, -maxBank, maxBank); // the outer rail rides higher
    this.grid = new Map();
    for (let i = 0; i < n; i++) { const key = this.key(Math.floor(this.X[i] / CELL), Math.floor(this.Z[i] / CELL)); if (!this.grid.has(key)) this.grid.set(key, []); this.grid.get(key).push(i); }
  }
  /** where a bend is tighter than minRadius, ease it: points there move towards the middle of their neighbours */
  relax(minRadius) {
    const { X, Z } = this;
    for (let pass = 0; pass < 800; pass++) {
      const n = this.n, k = 4, tight = [];
      for (let i = 0; i < n; i++) {
        const a = (i + n - k) % n, b = (i + k) % n, turn = Math.abs(wrapPi(Math.atan2(X[b] - X[i], Z[b] - Z[i]) - Math.atan2(X[i] - X[a], Z[i] - Z[a])));
        if (turn / (k * this.ds) > 1 / minRadius) tight.push(i);
      }
      if (!tight.length) break;
      const move = new Set(); for (const i of tight) for (let j = -6; j <= 6; j++) move.add((i + j + n) % n);
      for (const i of move) { const a = (i + n - 1) % n, b = (i + 1) % n; X[i] += ((X[a] + X[b]) / 2 - X[i]) * 0.5; Z[i] += ((Z[a] + Z[b]) / 2 - Z[i]) * 0.5; }
      if (pass % 40 === 39) this.even();
    }
    this.even();
  }
  /** space the points equally along the line again */
  even() {
    const { X, Z } = this, m = X.length, run = [0];
    for (let i = 1; i <= m; i++) run.push(run[i - 1] + Math.hypot(X[i % m] - X[i - 1], Z[i % m] - Z[i - 1]));
    this.len = run[m]; const x = X.slice(), z = Z.slice(); this.ds = this.len / m;
    for (let i = 1, k = 0; i < m; i++) { const s = i * this.ds; while (run[k + 1] < s) k++; const u = (s - run[k]) / Math.max(1e-9, run[k + 1] - run[k]); X[i] = x[k] + (x[(k + 1) % m] - x[k]) * u; Z[i] = z[k] + (z[(k + 1) % m] - z[k]) * u; }
  }
  key(a, b) { return (a + 512) * 1024 + b + 512; }

  /** lay the rail over floor(x, z, i): no lower than it anywhere, no steeper than grade, no kinks.
   *  levels [{ from, to }] are stretches that are dead level (stations); dips [{ s, y, half }] bring the rail down
   *  to y at s (a level crossing) and ease it away again, but never below hard(x, z, i), the land itself.
   *  L.y is set on every level. */
  setHeights(floor, { grade = 0.055, soft = 9, levels = [], dips = [], hard = null } = {}) {
    const n = this.n, ds = this.ds, w = Math.max(1, Math.round(soft / ds));
    const need = Array.from({ length: n }, (_, i) => floor(this.X[i], this.Z[i], i));
    const climb = (a) => { // the lowest profile above a that is nowhere steeper than grade
      const y = a.slice(), step = grade * ds;
      for (let k = 1; k < n * 2; k++) { const i = k % n, p = (k - 1) % n; if (y[p] - step > y[i]) y[i] = y[p] - step; }
      for (let k = n * 2 - 2; k >= 0; k--) { const i = k % n, p = (k + 1) % n; if (y[p] - step > y[i]) y[i] = y[p] - step; }
      return y;
    };
    let y = climb(need);
    y = blur(blur(dilate(y, w * 2), w), w); // smooth, and never below what was asked for
    // stations are dead level: each takes the highest point of its stretch, and the track eases down from it either way
    const ease = 24, ramp = (d) => (d < ease ? grade * d * d / (2 * ease) : grade * (d - ease / 2));
    for (let pass = 0; pass < 3; pass++) {
      for (const L of levels) {
        const from = Math.round(L.from / ds), to = Math.round(L.to / ds); let top = -1e9;
        for (let k = from - 8; k <= to + 8; k++) { const v = y[(k % n + n) % n]; if (v > top) top = v; }
        L.y = top;
        for (let k = from - n / 2 | 0; k <= to + n / 2; k++) { const i = (k % n + n) % n, v = top - ramp(Math.max(0, from - k, k - to) * ds); if (v > y[i]) y[i] = v; }
      }
    }
    const round = blur(y, 4); for (let i = 0; i < n; i++) y[i] = Math.max(need[i], round[i]);
    const over = (i) => { let v = 1e9; for (const q of dips) v = Math.min(v, q.y + ramp(Math.max(0, Math.abs(this.gap(q.s, i * ds)) - q.half))); return v; };
    const under = hard ? blur(climb(Array.from({ length: n }, (_, i) => hard(this.X[i], this.Z[i], i))), 3) : null, least = (i) => (under ? under[i] : -1e9);
    for (let i = 0; i < n; i++) y[i] = Math.max(Math.min(y[i], over(i)), least(i));
    for (const L of levels) {
      const from = Math.round(L.from / ds), to = Math.round(L.to / ds);
      for (let k = from; k <= to; k++) L.y = Math.min(L.y, over((k % n + n) % n));
      for (let k = from; k <= to; k++) L.y = Math.max(L.y, least((k % n + n) % n));
      for (let k = from - n / 2 | 0; k <= to + n / 2; k++) { const i = (k % n + n) % n, d = ramp(Math.max(0, from - k, k - to) * ds); y[i] = Math.max(Math.min(Math.max(y[i], L.y - d), L.y + d), k >= from && k <= to ? L.y : least(i)); }
    }
    this.Y.set(y);
    return this;
  }

  wrap(s) { s %= this.len; return s < 0 ? s + this.len : s; }
  /** how far forward from a to b, round the loop */
  ahead(a, b) { return this.wrap(b - a); }
  /** the shorter way between two places, signed */
  gap(a, b) { const d = this.wrap(b - a); return d > this.len / 2 ? d - this.len : d; }

  at(s, o = {}) {
    const n = this.n, f = this.wrap(s) / this.ds, i = Math.floor(f) % n, j = (i + 1) % n, u = f - Math.floor(f);
    o.x = this.X[i] + (this.X[j] - this.X[i]) * u; o.z = this.Z[i] + (this.Z[j] - this.Z[i]) * u; o.y = this.Y[i] + (this.Y[j] - this.Y[i]) * u;
    o.yaw = this.yaw[i] + wrapPi(this.yaw[j] - this.yaw[i]) * u;
    o.pitch = -Math.atan2(this.Y[j] - this.Y[i], this.ds); // the engine's own sense: positive is nose down
    o.roll = this.roll[i] + (this.roll[j] - this.roll[i]) * u; o.curve = this.curve[i] + (this.curve[j] - this.curve[i]) * u;
    return o;
  }
  /** a point beside the line: lat metres to the left, up metres above the rail, banking included */
  beside(s, lat, up = 0, o = [0, 0, 0]) {
    const p = this.at(s, TMP), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
    const l = lat * cr - up * sr;
    o[0] = p.x + c * l; o[1] = p.y + lat * sr + up * cr; o[2] = p.z - sn * l; return o;
  }
  /** the closest point of the line, looking no further than max metres. lat > 0 is left of the line */
  nearest(x, z, max = 12) {
    let best = -1, bd = max * max;
    const r = Math.ceil(max / CELL), a0 = Math.floor(x / CELL), b0 = Math.floor(z / CELL);
    for (let a = a0 - r; a <= a0 + r; a++) for (let b = b0 - r; b <= b0 + r; b++) {
      const cell = this.grid.get(this.key(a, b)); if (!cell) continue;
      for (const i of cell) { const dx = x - this.X[i], dz = z - this.Z[i], d = dx * dx + dz * dz; if (d < bd) { bd = d; best = i; } }
    }
    if (best < 0) return null;
    const yaw = this.yaw[best], dx = x - this.X[best], dz = z - this.Z[best], along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    const s = this.wrap(best * this.ds + along), lat = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    return { s, i: best, lat, d: Math.abs(lat), y: this.at(s, TMP).y };
  }
}
const TMP = {};
