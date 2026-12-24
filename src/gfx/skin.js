// One seamless skin over many soft shapes. Balls and limbs melt into each other like clay (a smooth union of distance
// fields) and only the outside is meshed (surface nets), so there are no creases and nothing hidden to draw.
// Runs once while loading. Colours, joints and a little baked shade flow smoothly from shape to shape.
import { clamp } from '../core/math.js';

/** shapes for skin(). Every one takes {col, tint, bone, melt} from its last argument */
export const ball = (x, y, z, rx, ry = rx, rz = rx, o = {}) => ({ c: [x, y, z], r: [rx, ry, rz], ...o });
export const limb = (a, b, ra, rb = ra, o = {}) => ({ a, b, ra, rb, ...o });
/** colour only: no new shape, just a patch where this ball touches the skin */
export const patch = (x, y, z, rx, ry, rz, col, o = {}) => ({ c: [x, y, z], r: [rx, ry, rz], col, paint: true, ...o });

const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z); // Math.hypot is many times slower, and this runs millions of times
const dist = (s, x, y, z) => {
  if (s.c) {
    const C = s.c, R = s.r, a = R[0], b = R[1], c = R[2], X = (x - C[0]) / a, Y = (y - C[1]) / b, Z = (z - C[2]) / c, k0 = len(X, Y, Z), k1 = len(X / a, Y / b, Z / c);
    return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
  }
  const A = s.a, ax = A[0], ay = A[1], az = A[2], bx = s.b[0] - ax, by = s.b[1] - ay, bz = s.b[2] - az, X = x - ax, Y = y - ay, Z = z - az, t = clamp((X * bx + Y * by + Z * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  return len(X - bx * t, Y - by * t, Z - bz * t) - (s.ra + (s.rb - s.ra) * t);
};

/**
 * m: MeshBuilder to add to (material and transform as set there; m.q < 1 cuts coarser). shapes: from ball/limb/patch.
 * cell: size of the finest detail in metres; melt: how far shapes flow into each other; shade: darkness in the folds.
 */
export function skin(m, shapes, { cell = 0.03, melt = 0.05, shade = 0.35 } = {}) {
  if (m.q < 0.7) cell *= 2.1;
  const fat = (r) => Math.max(r, cell * 0.62); // anything thinner than the grid would slip through it: tips, tails and noses are kept just thick enough
  shapes = shapes.map((s) => (s.paint ? s : s.c ? { ...s, r: s.r.map(fat) } : { ...s, ra: fat(s.ra), rb: fat(s.rb) }));
  const solid = shapes.filter((s) => !s.paint), paint = shapes.filter((s) => s.paint);
  let near = solid; // only the shapes that matter in this corner: most of the work on a body is far from its ears
  const field = (x, y, z) => { let d = 1e9; for (let n = 0; n < near.length; n++) { const s = near[n], q = dist(s, x, y, z), k = s.melt ?? melt; if (d > 1e8) { d = q; continue; } const h = Math.max(k - Math.abs(d - q), 0) / k; d = Math.min(d, q) - h * h * k * 0.25; } return d; };
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const s of solid) for (let a = 0; a < 3; a++) { const l = s.c ? s.c[a] - s.r[a] : Math.min(s.a[a] - s.ra, s.b[a] - s.rb), h = s.c ? s.c[a] + s.r[a] : Math.max(s.a[a] + s.ra, s.b[a] + s.rb); lo[a] = Math.min(lo[a], l); hi[a] = Math.max(hi[a], h); }
  const pad = cell * 1.6 + melt * 0.3, n = lo.map((l, a) => Math.ceil((hi[a] - l + pad * 2) / cell) + 1), at = (a, k) => lo[a] - pad + k * cell, [nx, ny, nz] = n, id = (i, j, k) => (k * ny + j) * nx + i;
  // sample, but step over blocks that are clearly empty or clearly full
  const V = new Float32Array(nx * ny * nz), B = 4, far = B * cell * 1.05 + melt * 0.5, lists = new Map(), block = (i, j, k) => (k >> 2) * 4096 + (j >> 2) * 64 + (i >> 2);
  const focus = (i, j, k) => { near = lists.get(block(i, j, k)) || solid; };
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c0 = [at(0, i + 1.5), at(1, j + 1.5), at(2, k + 1.5)], ds = solid.map((s) => dist(s, ...c0)), least = Math.min(...ds), reach = B * cell * 2.6 + Math.max(...solid.map((s) => s.melt ?? melt)) * 1.5; near = solid.filter((s, q) => ds[q] < least + reach); lists.set(block(i, j, k), near);
    const mid = field(...c0), skip = mid > far * 1.4; // inside, stretched balls lie about distance: always look closer there
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[id(a, b, c)] = skip ? mid : field(at(0, a), at(1, b), at(2, c));
  }
  const vert = new Map(), keep = { bone: m.bone, bone2: m.bone2, weight: m.weight, tint: m.tint };
  const grad = (x, y, z) => { const e = cell * 0.35, g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)], l = Math.hypot(...g) || 1; return g.map((v) => v / l); };
  const point = (i, j, k) => { // one vertex for each little cube the surface passes through
    const key = id(i, j, k), old = vert.get(key); if (old !== undefined) return old;
    focus(i, j, k); let x = 0, y = 0, z = 0, c = 0;
    for (const [da, db] of EDGES) { const u = V[id(i + da[0], j + da[1], k + da[2])], w = V[id(i + db[0], j + db[1], k + db[2])]; if ((u < 0) === (w < 0)) continue; const t = u / (u - w); x += da[0] + (db[0] - da[0]) * t; y += da[1] + (db[1] - da[1]) * t; z += da[2] + (db[2] - da[2]) * t; c++; }
    let p = [at(0, i + x / c), at(1, j + y / c), at(2, k + z / c)], q = grad(...p); const d = clamp(field(...p), -cell * 0.6, cell * 0.6); p = p.map((v, a) => v - q[a] * d); q = grad(...p);
    let total = 0, tint = 0; const col = [0, 0, 0], pull = new Map(), soft = melt * 0.3 + 0.004;
    for (const s of near) { const w = Math.exp(-Math.max(-0.02, dist(s, ...p)) / soft); total += w; tint += w * (s.tint || 0); const sc = s.col || m.col; for (let a = 0; a < 3; a++) col[a] += w * sc[a]; const b = s.bone ?? keep.bone; pull.set(b, (pull.get(b) || 0) + w); }
    for (let a = 0; a < 3; a++) col[a] /= total; tint /= total;
    for (const s of paint) { const w = clamp(0.5 - dist(s, ...p) / (cell * 1.1), 0, 1); for (let a = 0; a < 3; a++) col[a] += (s.col[a] - col[a]) * w; tint += ((s.tint || 0) - tint) * w; }
    const h = melt * 1.2 + cell, open = clamp(field(p[0] + q[0] * h, p[1] + q[1] * h, p[2] + q[2] * h) / h, 0, 1), dim = 1 - shade * (1 - open);
    const [one, two] = [...pull].sort((a, b) => b[1] - a[1]); m.set({ bone: one[0], bone2: two ? two[0] : one[0], weight: two ? two[1] / (one[1] + two[1]) : 0, tint });
    const v = m.v(...p, ...q, 0, 0, col.map((c) => c * dim)); vert.set(key, v); return v;
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = V[id(i, j, k)] < 0;
    if (inside !== V[id(i + 1, j, k)] < 0) face(m, inside, point(i, j - 1, k - 1), point(i, j, k - 1), point(i, j, k), point(i, j - 1, k));
    if (inside !== V[id(i, j + 1, k)] < 0) face(m, inside, point(i - 1, j, k - 1), point(i - 1, j, k), point(i, j, k), point(i, j, k - 1));
    if (inside !== V[id(i, j, k + 1)] < 0) face(m, inside, point(i - 1, j - 1, k), point(i, j - 1, k), point(i, j, k), point(i - 1, j, k));
  }
  m.set(keep); return m;
}
const face = (m, out, a, b, c, d) => (out ? m.quadI(a, b, c, d) : m.quadI(d, c, b, a));
const CORNER = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].map(([a, b]) => [CORNER[a], CORNER[b]]);
