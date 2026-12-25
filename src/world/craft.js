// Shared modelling tools for the props: soft crowns, rocks, blades of leaf, little flowers, faceted gems
// and bevelled boards. Everything spends its vertices where the outline shows: a crown is ONE closed skin
// round several soft masses (nothing is modelled inside it), so a tree costs less than a pile of balls
// and has a smoother edge. Triangles are wound by checking them against their own normals.
import { TAU } from '../core/math.js';
import { mix, C } from '../brand.js';

const W = C.white;
const unit = (x, y, z) => { const l = Math.sqrt(x * x + y * y + z * z) || 1; return [x / l, y / l, z / l]; };
/** a tiny repeatable hash in 0..1, for shapes that must not change between detail levels */
export const rnd = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** add a triangle of already emitted vertices, turned to face the way its normals point */
export function face(m, a, b, c) {
  const p = m.p, n = m.n;
  const ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2];
  const vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
  const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
  const dot = gx * (n[a * 3] + n[b * 3] + n[c * 3]) + gy * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + gz * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
  if (dot >= 0) m.tri(a, b, c); else m.tri(a, c, b);
}
export const face4 = (m, a, b, c, d) => { face(m, a, b, c); face(m, a, c, d); };

// ---------------------------------------------------------------- the even sphere
const SPHERES = new Map();
/** an icosahedron cut f times along each edge: 10 f^2 + 2 shared points, evenly spread */
export function geodesic(f) {
  if (SPHERES.has(f)) return SPHERES.get(f);
  const t = (1 + Math.sqrt(5)) / 2;
  const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => unit(...v));
  const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const p = [], i = [], seen = new Map();
  const add = (v) => {
    const key = v.map((x) => Math.round(x * 1e5)).join();
    if (!seen.has(key)) { seen.set(key, p.length); p.push(v); }
    return seen.get(key);
  };
  for (const [a, b, c] of F) {
    const row = [];
    for (let r = 0; r <= f; r++) {
      row.push([]);
      for (let s = 0; s <= r; s++) {
        const wa = (f - r) / f, wb = (r - s) / f, wc = s / f;
        row[r].push(add(unit(...[0, 1, 2].map((k) => V[a][k] * wa + V[b][k] * wb + V[c][k] * wc))));
      }
    }
    for (let r = 0; r < f; r++) for (let s = 0; s <= r; s++) {
      i.push(row[r][s], row[r + 1][s], row[r + 1][s + 1]);
      if (s < r) i.push(row[r][s], row[r + 1][s + 1], row[r][s + 1]);
    }
  }
  const out = { p, i };
  SPHERES.set(f, out);
  return out;
}

/** smooth normals of a closed skin from its own faces */
function skinNormals(pos, idx) {
  const n = pos.map(() => [0, 0, 0]);
  for (let k = 0; k < idx.length; k += 3) {
    const A = pos[idx[k]], B = pos[idx[k + 1]], D = pos[idx[k + 2]];
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = D[0] - A[0], vy = D[1] - A[1], vz = D[2] - A[2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (let q = 0; q < 3; q++) { const t = n[idx[k + q]]; t[0] += x; t[1] += y; t[2] += z; }
  }
  return n.map((v) => unit(...v));
}
/** emit points and faces through the builder; col(k, normal) picks each colour */
function emit(m, pos, idx, col, nrm = skinNormals(pos, idx)) {
  const base = m.count;
  for (let k = 0; k < pos.length; k++) { const P = pos[k], N = nrm[k]; m.v(P[0], P[1], P[2], N[0], N[1], N[2], 0, 0, col(k, N)); }
  for (let k = 0; k < idx.length; k += 3) m.tri(base + idx[k], base + idx[k + 1], base + idx[k + 2]);
  return base;
}

// ---------------------------------------------------------------- soft crowns
/** how far a ray from the middle leaves one mass: an ellipsoid [x, y, z, r, sq] */
const reach = (l, u) => {
  const [x, y, z, r, sq = 0.86] = l, uy = u[1] / sq, cy = y / sq;
  const a = u[0] * u[0] + uy * uy + u[2] * u[2], b = u[0] * x + uy * cy + u[2] * z, c = x * x + cy * cy + z * z - r * r, D = b * b - a * c;
  return D > 0 ? (b + Math.sqrt(D)) / a : 0;
};
/**
 * One soft skin round several overlapping masses, centred on (cx,cy,cz). lobes: [x,y,z,r,squash] from the middle;
 * the first should be the big one that holds the middle. Light on top of every mass, deeper under it and in
 * the seams. Returns a function that finds the surface for any direction, to stick blossoms on.
 */
export function crown(m, cx, cy, cz, lobes, f, col, { soft = 0.07, hi = 0.42, lo = 0.24, deep = C.plum, light = W, bumps = 0 } = {}) {
  const G = geodesic(f), pos = [], own = [], seam = [];
  let top = 0, bot = 0;
  for (const l of lobes) { top = Math.max(top, l[1] + l[3] * (l[4] ?? 0.86)); bot = Math.min(bot, l[1] - l[3] * (l[4] ?? 0.86)); }
  const at = (u) => {
    let t1 = 0, t2 = 0, who = 0;
    for (let k = 0; k < lobes.length; k++) {
      const t = reach(lobes[k], u);
      if (t > t1) { t2 = t1; t1 = t; who = k; } else if (t > t2) t2 = t;
    }
    let t = t1 + soft * Math.exp((t2 - t1) / soft); // the seams are filled in, never creased
    if (bumps) t *= 1 + bumps * Math.sin(u[0] * 9 + 1) * Math.sin(u[1] * 8 + 2) * Math.sin(u[2] * 9);
    return [t, who, t1 - t2];
  };
  for (const u of G.p) {
    const [t, who, gap] = at(u);
    pos.push([cx + u[0] * t, cy + u[1] * t, cz + u[2] * t]); own.push(who); seam.push(gap);
  }
  emit(m, pos, G.i, (k, N) => {
    const l = lobes[own[k]], y = pos[k][1] - cy;
    const up = Math.max(-1, Math.min(1, (y - l[1]) / (l[3] * (l[4] ?? 0.86)))); // where on its own mass
    const h = (y - bot) / (top - bot || 1);                                      // where in the whole crown
    const t = N[1] * 0.45 + up * 0.35 + (h - 0.55) * 0.9;
    let c = t > 0 ? mix(col, light, Math.min(1, t) * hi * 1.3) : mix(col, deep, Math.min(1, -t) * lo * 1.3);
    if (seam[k] < 0.22) c = mix(c, deep, (1 - seam[k] / 0.22) * 0.07);
    return c;
  });
  return (u) => { const v = unit(...u), t = at(v)[0]; return [[cx + v[0] * t, cy + v[1] * t, cz + v[2] * t], v]; };
}

// ---------------------------------------------------------------- little things
/**
 * A flat flower of `petals` rounded petals facing n: 3 * petals + 1 vertices, one-sided. The heart sits proud.
 */
export function bloom(m, p, n, r, col, petals = 5, heart = C.butter, spin = 0) {
  const [a, b, c] = unit(...n), l = Math.sqrt(a * a + c * c);
  const U = l > 0.01 ? [c / l, 0, -a / l] : [1, 0, 0], V = [b * U[2] - c * U[1], c * U[0] - a * U[2], a * U[1] - b * U[0]];
  const tip = mix(col, W, 0.35), o = m.v(p[0] + a * r * 0.3, p[1] + b * r * 0.3, p[2] + c * r * 0.3, a, b, c, 0, 0, heart);
  const step = TAU / petals, rim = petals * 3;
  for (let k = 0; k < petals; k++) for (const [da, q, up, tone] of [[-0.5, 0.48, 0.02, col], [-0.25, 1, 0.14, tip], [0.25, 1, 0.14, tip]]) {
    const t = (k + da) * step + spin, x = Math.cos(t) * r * q, y = Math.sin(t) * r * q, z = r * up;
    m.v(p[0] + U[0] * x + V[0] * y + a * z, p[1] + U[1] * x + V[1] * y + b * z, p[2] + U[2] * x + V[2] * y + c * z, a, b, c, 0, 0, tone);
  }
  for (let k = 0; k < rim; k++) face(m, o, o + 1 + k, o + 1 + (k + 1) % rim);
}

/**
 * A leaf or frond along a spine of points, folded down its middle and two-sided.
 * widths: half width at each point. up: how far the edges lift from the midrib.
 */
export function blade(m, spine, widths, col, { up = 0.35, under = null, mid = null, two = true } = {}) {
  const n = spine.length;
  const side = spine.map((_, k) => {
    const a = spine[Math.max(0, k - 1)], b = spine[Math.min(n - 1, k + 1)];
    return unit(-(b[2] - a[2]), 0, b[0] - a[0]);
  });
  const c2 = under || mix(col, C.plum, 0.14), rib = mid || mix(col, W, 0.28);
  for (let s = 0; s < (two ? 2 : 1); s++) for (const e of [-1, 1]) {
    const base = m.count;
    for (let k = 0; k < n; k++) {
      const P = spine[k], S = side[k], w = widths[k], a = spine[Math.max(0, k - 1)], b = spine[Math.min(n - 1, k + 1)];
      const T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], E = [S[0] * e, up, S[2] * e];
      let N = unit(T[1] * E[2] - T[2] * E[1], T[2] * E[0] - T[0] * E[2], T[0] * E[1] - T[1] * E[0]);
      if ((N[1] < 0) !== (s === 1)) N = [-N[0], -N[1], -N[2]];
      const lift = s ? -0.012 : 0;
      m.v(P[0], P[1] + lift, P[2], N[0], N[1], N[2], 0, 0, s ? c2 : rib);
      m.v(P[0] + S[0] * e * w, P[1] + up * w + lift, P[2] + S[2] * e * w, N[0], N[1], N[2], 0, 0, s ? c2 : col);
    }
    for (let k = 0; k < n - 1; k++) {
      const a = base + k * 2;
      if (widths[k] > 1e-4) face(m, a, a + 1, a + 2);
      if (widths[k + 1] > 1e-4) face(m, a + 1, a + 3, a + 2);
      else if (widths[k] > 1e-4) face(m, a + 1, a + 3, a + 2);
    }
  }
}

/** a trunk or limb that flares into roots at its foot. rings: [x, y, z, radius]; roots: how many */
export function trunk(m, rings, seg, col, { roots = 0, flare = 0.7, turn = 0, tip = false } = {}) {
  const n = rings.length;
  m.loft(rings.map(([x, y, z, r], k) => ({ p: [x, y, z], rx: r, col: mix(mix(col, C.plum, 0.22), mix(col, W, 0.22), k / (n - 1 || 1)) })), seg, {
    capA: false, capB: tip,
    wave: roots ? (r, th) => [r === 0 ? 1 + flare * Math.max(0, Math.cos(roots * th + turn)) ** 2 : r === 1 ? 1 + flare * 0.18 * Math.max(0, Math.cos(roots * th + turn)) : 1] : null,
  });
}

// ---------------------------------------------------------------- rocks and boulders
/**
 * A rounded boulder: an even sphere pushed about, its underside flattened so it sits in the ground.
 * paint(y01, normal, k) returns the colour.
 */
export function boulder(m, cx, cy, cz, rx, ry, rz, f, paint, { seed = 0, rough = 0.16 } = {}) {
  const G = geodesic(f);
  const pos = G.p.map(([x, y, z]) => {
    const k = 1 + rough * (Math.sin(x * 3.1 + seed) * Math.sin(z * 2.7 + seed * 2) + 0.6 * Math.sin(y * 4.3 + x * 2.2 + seed * 3));
    return [cx + x * rx * k, cy + (y < -0.35 ? -0.35 + (y + 0.35) * 0.25 : y) * ry * k, cz + z * rz * k];
  });
  emit(m, pos, G.i, (k, N) => paint(G.p[k][1], N, k));
}

// ---------------------------------------------------------------- crystals
/**
 * A faceted crystal from `base` to `tip`: flat faces on purpose, deep at the foot, pale at the point,
 * and lit from inside (emissive falls off upwards). Faces turn in alternate tones so they read.
 */
export function gem(m, base, tip, r, sides, col, { spin = 0, glow = 0.35, shoulder = 0.72 } = {}) {
  const d = unit(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]);
  const ref = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const X = unit(ref[1] * d[2] - ref[2] * d[1], ref[2] * d[0] - ref[0] * d[2], ref[0] * d[1] - ref[1] * d[0]);
  const Z = [d[1] * X[2] - d[2] * X[1], d[2] * X[0] - d[0] * X[2], d[0] * X[1] - d[1] * X[0]];
  const len = Math.hypot(tip[0] - base[0], tip[1] - base[1], tip[2] - base[2]);
  const ring = (t, q) => Array.from({ length: sides }, (_, k) => {
    const a = (k / sides) * TAU + spin, c = Math.cos(a) * q, s = Math.sin(a) * q;
    return [0, 1, 2].map((i) => base[i] + d[i] * len * t + X[i] * c + Z[i] * s);
  });
  const lo = ring(0, r * 0.72), hi = ring(shoulder, r);
  const foot = mix(col, C.plum, 0.12), was = m.emissive;
  const poly = (pts, cols, glows, out) => {
    const u = [0, 1, 2].map((i) => pts[1][i] - pts[0][i]), v = [0, 1, 2].map((i) => pts[pts.length - 1][i] - pts[0][i]);
    let N = unit(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    if (N[0] * out[0] + N[1] * out[1] + N[2] * out[2] < 0) N = [-N[0], -N[1], -N[2]];
    const q = pts.map((p, k) => { m.emissive = glows[k]; return m.v(p[0], p[1], p[2], N[0], N[1], N[2], 0, 0, cols[k]); });
    for (let k = 1; k + 1 < q.length; k++) face(m, q[0], q[k], q[k + 1]);
  };
  for (let k = 0; k < sides; k++) {
    const j = (k + 1) % sides, tone = k % 2 ? mix(col, W, 0.22) : col, a = ((k + 0.5) / sides) * TAU + spin;
    const out = [0, 1, 2].map((i) => X[i] * Math.cos(a) + Z[i] * Math.sin(a));
    poly([lo[k], lo[j], hi[j], hi[k]], [foot, foot, tone, tone], [glow + 0.3, glow + 0.3, glow, glow], out);
    poly([hi[k], hi[j], tip], [mix(tone, W, 0.15), mix(tone, W, 0.15), mix(col, W, 0.7)], [glow, glow, glow + 0.2], out);
  }
  m.emissive = was;
}

// ---------------------------------------------------------------- boards with rounded edges
const EDGE_N = [[-1, 0], [-1, 0], [0, 1], [0, 1], [1, 0], [1, 0], [0, -1], [0, -1]]; // (y, z) per corner
/**
 * A plank along x, centred on (x, z) with its underside at y. The corners of the cross-section are cut and
 * the light rolls round them, so it reads as rounded. 32 vertices.
 */
export function board(m, x, y, z, w, h, d, col, b = 0.04) {
  const c = Math.min(b, h * 0.45, d * 0.45);
  const ring = [[0, -d / 2 + c], [0, d / 2 - c], [c, d / 2], [h - c, d / 2], [h, d / 2 - c], [h, -d / 2 + c], [h - c, -d / 2], [c, -d / 2]];
  const hi = mix(col, W, 0.22), lo = mix(col, C.plum, 0.14), tone = (p) => (p[0] > h * 0.5 ? hi : lo);
  const base = m.count;
  for (const s of [-1, 1]) for (let k = 0; k < 8; k++) m.v(x + s * w / 2, y + ring[k][0], z + ring[k][1], 0, EDGE_N[k][0], EDGE_N[k][1], 0, 0, tone(ring[k]));
  for (let k = 0; k < 8; k++) { const j = (k + 1) % 8; face4(m, base + k, base + j, base + 8 + j, base + 8 + k); }
  for (const s of [-1, 1]) {
    const q = ring.map((p) => m.v(x + s * w / 2, y + p[0], z + p[1], s, 0, 0, 0, 0, tone(p)));
    for (let k = 1; k < 7; k++) face(m, q[0], q[k], q[k + 1]);
  }
}

// ---------------------------------------------------------------- surfaces of revolution with ridges
/**
 * A lathe whose radius can change round the circle: prof [y, r, colour], k(th, row) scales each point.
 * For scallops, gills, ridged domes and twisted shapes. Returns nothing; smooth normals, no caps.
 */
export function ridged(m, x, y, z, prof, seg, k = () => 1, dy = () => 0) {
  m.loft(prof.map(([h, r, col]) => ({ p: [x, y + h, z], rx: r, col })), seg, { flat: true, capA: false, capB: false, wave: (row, th) => [k(th, row), dy(th, row)] });
}

/**
 * A surface swept round an upright axis at (x,y,z), smooth unless a row is given twice (a crisp edge).
 * fn(row, th, s) -> [radius, height, colour]. Rows run from the underside up and over the top; a row of
 * radius 0 is a single point. a0/a1 sweep only part of the circle (for stripes that must not bleed).
 */
export function revolve(m, x, y, z, rows, seg, fn, { a0 = 0, a1 = TAU, twist = null } = {}) {
  const full = a1 - a0 >= TAU - 1e-6, cols = full ? seg : seg + 1, pos = [], col = [], id = [], idx = [];
  for (let i = 0; i < rows; i++) {
    const row = [], point = fn(i, a0, 0)[0] < 1e-4;
    for (let s = 0; s < (point ? 1 : cols); s++) {
      const th = a0 + ((a1 - a0) * s) / seg, [r, h, c] = fn(i, th, s);
      const q = twist ? th + twist(i) : th; // ridges stay on their column while the column winds round
      row.push(pos.length); pos.push([x + Math.sin(q) * r, y + h, z + Math.cos(q) * r]); col.push(c);
    }
    id.push(row);
  }
  const at = (i, s) => (id[i].length === 1 ? id[i][0] : id[i][full ? s % seg : s]);
  for (let i = 0; i + 1 < rows; i++) for (let s = 0; s < seg; s++) {
    const a = at(i, s), b = at(i, s + 1), c = at(i + 1, s + 1), d = at(i + 1, s);
    if (a !== b && b !== c) idx.push(a, b, c);
    if (c !== d && a !== d) idx.push(a, c, d);
  }
  emit(m, pos, idx, (k) => col[k]);
}
/** a revolve from a list of [radius, height, colour] */
export const turned = (m, x, y, z, prof, seg) => revolve(m, x, y, z, prof.length, seg, (i) => prof[i]);

/** a little dome stuck on a surface at p facing n: spots on mushrooms, studs, pearls. sides + 1 vertices */
export function dot(m, p, n, r, col, sides = 7, lift = 0.35) {
  const [a, b, c] = unit(...n), l = Math.sqrt(a * a + c * c);
  const U = l > 0.01 ? [c / l, 0, -a / l] : [1, 0, 0], V = [b * U[2] - c * U[1], c * U[0] - a * U[2], a * U[1] - b * U[0]];
  const o = m.v(p[0] + a * r * lift, p[1] + b * r * lift, p[2] + c * r * lift, a, b, c, 0, 0, mix(col, W, 0.25));
  for (let k = 0; k < sides; k++) {
    const t = (k / sides) * TAU, x = Math.cos(t), y = Math.sin(t), N = unit(a + (U[0] * x + V[0] * y) * 0.7, b + (U[1] * x + V[1] * y) * 0.7, c + (U[2] * x + V[2] * y) * 0.7);
    m.v(p[0] + (U[0] * x + V[0] * y) * r, p[1] + (U[1] * x + V[1] * y) * r, p[2] + (U[2] * x + V[2] * y) * r, N[0], N[1], N[2], 0, 0, col);
  }
  for (let k = 0; k < sides; k++) face(m, o, o + 1 + k, o + 1 + (k + 1) % sides);
}

/** a flat two-sided polygon fan: flags, pennants, petals. pts in order round the edge, first is the hub */
export function flat2(m, pts, col, edge = col) {
  const u = [0, 1, 2].map((i) => pts[1][i] - pts[0][i]), v = [0, 1, 2].map((i) => pts[2][i] - pts[0][i]);
  const N = unit(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
  for (const s of [1, -1]) {
    const q = pts.map((p, k) => m.v(p[0], p[1], p[2], N[0] * s, N[1] * s, N[2] * s, 0, 0, k ? edge : col));
    for (let k = 1; k + 1 < q.length; k++) face(m, q[0], q[k], q[k + 1]);
  }
}

/**
 * Any sheet laid out as a grid: fn(i, j) -> [x, y, z, colour], rows i across columns j. Smooth normals.
 * It faces the side from which j runs left to right and i runs bottom to top; flip for the other side.
 */
export function skin(m, rows, cols, fn, flip = false) {
  const pos = [], col = [], idx = [];
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const [x, y, z, c] = fn(i, j); pos.push([x, y, z]); col.push(c); }
  for (let i = 0; i + 1 < rows; i++) for (let j = 0; j + 1 < cols; j++) {
    const a = i * cols + j, b = a + 1, c = a + cols + 1, d = a + cols;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  }
  emit(m, pos, idx, (k) => col[k]);
}
