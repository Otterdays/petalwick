// Shapes the airship is made of: solids, walls with round windows and arched doorways cut out of them,
// smooth surfaces, rails and soft furniture. Everything here works in ship space (y = 0 is the floor).
import { TAU } from '../core/math.js';
import { hex, mix, C } from '../brand.js';

export const W = C.white, CREAM = C.cream, GOLD = C.gold;
export const GLOW = hex('#FFE7A6'), WOOD = hex('#F6C9A8'), WOOD2 = hex('#E9AE9A'), BARK = hex('#A9727E'), LEAF = hex('#7FDDB0'), AQUA = hex('#CFF1FF');
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
export const pale = (c, t = 0.6) => mix(c, W, t);
export const deep = (c, t = 0.2) => mix(c, C.plum, t);
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

// ---------------------------------------------------------------- solids
export const box = (x, z, hx, hz, y0, y1, o) => ({ x, z, hx, hz, ry: 0, y0, y1, ...o });
export const disc = (x, z, r, y0, y1, o) => ({ x, z, r, y0, y1, ...o });
/** a straight run of solid from (ax, az) to (bx, bz), cut into pieces no longer than `len` */
export function run(ax, az, bx, bz, half, y0, y1, len = 2.6, o) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / len - 1e-6)), ry = Math.atan2(-(bz - az), bx - ax);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    return { x: ax + (bx - ax) * q, z: az + (bz - az) * q, hx: L / n / 2 + 0.02, hz: half, ry, y0, y1, ...o };
  });
}

// ---------------------------------------------------------------- quads that always face the right way
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** a flat four-cornered face; the corners go round it either way, `n` says which side is seen */
export function face(m, a, b, c, d, n) {
  const N = n || unit(cross(sub(c, a), sub(d, b)));
  const flip = dot(cross(sub(c, a), sub(d, b)), N) < 0, P = flip ? [a, d, c, b] : [a, b, c, d];
  const q = P.map((p) => m.v(p[0], p[1], p[2], N[0], N[1], N[2]));
  m.quadI(...q);
}
/** a level face looking up (or down) */
export const flatQuad = (m, x0, z0, x1, z1, y, up = 1) => face(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0]);

/** a smooth surface fn(u, v) -> [x, y, z] over 0..1, normals pointing toward `out(p)` */
export function surface(m, fn, nu, nv, out, colour) {
  const base = m.count, keep = m.col, e = 1e-4, N = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v);
    const du = sub(fn(Math.min(1, u + e), v), fn(Math.max(0, u - e), v)), dv = sub(fn(u, Math.min(1, v + e)), fn(u, Math.max(0, v - e)));
    let n = unit(cross(du, dv)); const o = out(p, u, v);
    if (Math.hypot(...cross(du, dv)) < 1e-12) n = unit(o);
    if (dot(n, o) < 0) n = [-n[0], -n[1], -n[2]];
    N.push(n);
    m.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, colour ? colour(u, v, p) : keep);
  }
  const w = nu + 1, at = (k) => [m.p[(base + k) * 3], m.p[(base + k) * 3 + 1], m.p[(base + k) * 3 + 2]];
  const tri = (a, b, c) => {
    const A = at(a), g = cross(sub(at(b), A), sub(at(c), A));
    if (Math.hypot(...g) < 1e-9) return;
    const n = [N[a][0] + N[b][0] + N[c][0], N[a][1] + N[b][1] + N[c][1], N[a][2] + N[b][2] + N[c][2]];
    // the transform that is in force turns points and normals together, so compare in the same space
    const gn = m.m ? unturn(g, m.m.ry) : g;
    if (dot(gn, n) < 0) m.tri(base + a, base + c, base + b); else m.tri(base + a, base + b, base + c);
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; tri(a, a + 1, a + w + 1); tri(a, a + w + 1, a + w); }
}
const unturn = (g, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return [g[0] * c - g[2] * s, g[1], g[0] * s + g[2] * c]; };

/** a flat picture: points (u, v) round a middle, laid on the plane through `o` spanned by U and V, seen from side n */
export function picture(m, o, U, V, n, pts) {
  const at = ([u, v]) => [o[0] + U[0] * u + V[0] * v, o[1] + U[1] * u + V[1] * v, o[2] + U[2] * u + V[2] * v];
  const flip = dot(cross(U, V), n) < 0, k0 = m.v(o[0], o[1], o[2], n[0], n[1], n[2]), a = m.count, L = pts.length;
  for (const p of pts) { const q = at(p); m.v(q[0], q[1], q[2], n[0], n[1], n[2]); }
  for (let k = 0; k < L; k++) flip ? m.tri(k0, a + ((k + 1) % L), a + k) : m.tri(k0, a + k, a + ((k + 1) % L));
}
export const circle = (r, n, sx = 1, sy = 1, cx = 0, cy = 0, a0 = 0) => Array.from({ length: n }, (_, k) => [cx + Math.cos(a0 + (k / n) * TAU) * r * sx, cy + Math.sin(a0 + (k / n) * TAU) * r * sy]);
/** flat on the floor (or a ceiling, up = -1), seen from above */
export const rug = (m, x, y, z, pts, up = 1) => picture(m, [x, y, z], [1, 0, 0], [0, 0, -1], [0, up, 0], pts);
export const ringFlat = (m, x, y, z, r0, r1, n, up = 1) => {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, b = ((k + 1) / n) * TAU, P = (r, t) => [x + Math.sin(t) * r, y, z + Math.cos(t) * r];
    face(m, P(r0, a), P(r1, a), P(r1, b), P(r0, b), [0, up, 0]);
  }
};

// ---------------------------------------------------------------- walls with holes
/** half the width of a hole at height y. round: {u, y, r}. arch: {u, w, base, top, rise} */
export function halfAt(h, y) {
  if (h.r) { const q = h.r * h.r - (y - h.y) * (y - h.y); return q > 0 ? Math.sqrt(q) : 0; }
  if (y < h.base - 1e-6) return 0;
  if (y <= h.top + 1e-6) return h.w;
  const q = (y - h.top) / h.rise; return q < 1 ? h.w * Math.sqrt(1 - q * q) : 0;
}
const keys = (h) => (h.r ? [-1, -0.82, -0.45, 0, 0.45, 0.82, 1].map((t) => h.y + t * h.r)
  : [h.base - 1e-4, h.base, ...[0, 0.5, 0.85, 1].map((t) => h.top + t * h.rise)]);
/** one face of a wall standing on the line o + U * u, seen from side n, with holes left open */
function sheetFace(m, o, U, n, L, y0, y1, holes, cell, colourAt, cuts, soft) {
  let ys = [y0, y1, ...cuts.filter((y) => y > y0 && y < y1)];
  const rows = Math.max(1, Math.ceil((y1 - y0) / (cell * 1.35)));
  for (let k = 1; k < rows; k++) ys.push(y0 + ((y1 - y0) * k) / rows);
  for (const h of holes) for (const y of keys(h)) if (y > y0 && y < y1) ys.push(y);
  ys = ys.sort((a, b) => a - b).filter((y, k, all) => !k || y - all[k - 1] > 5e-5);
  const list = [...holes].sort((a, b) => a.u - b.u), keep = m.col, emit = m.emissive;
  // lift the normal toward the sky: a wall turned from the sun must not look muddy
  const l = Math.hypot(1, soft), nx = n[0] / l, ny = soft / l, nz = n[1] / l;
  for (let j = 0; j + 1 < ys.length; j++) {
    const ya = ys[j], yb = ys[j + 1];
    if (yb - ya < 1e-3) continue;
    if (colourAt) m.color(...colourAt((ya + yb) / 2));
    let la = 0, lb = 0;
    for (let k = 0; k <= list.length; k++) {
      const h = list[k], a = h ? halfAt(h, ya) : 0, b = h ? halfAt(h, yb) : 0;
      const ra = h ? h.u - a : L, rb = h ? h.u - b : L, wa = Math.max(0, ra - la), wb = Math.max(0, rb - lb);
      if (wa > 0.02 || wb > 0.02) {
        const nu = Math.max(1, Math.ceil(Math.max(wa, wb) / cell)), at = m.count;
        for (const [y, l, w] of [[ya, la, wa], [yb, lb, wb]]) for (let i = 0; i <= nu; i++) {
          const u = l + (w * i) / nu; m.v(o[0] + U[0] * u, y, o[1] + U[1] * u, nx, ny, nz);
        }
        const flip = -U[1] * n[0] + U[0] * n[1] < 0; // cross(U, up) is the side a plain winding faces
        for (let i = 0; i < nu; i++) {
          const p = at + i, q = p + nu + 1;
          flip ? m.quadI(p, q, q + 1, p + 1) : m.quadI(p, p + 1, q + 1, q);
        }
      }
      if (h) { la = h.u + a; lb = h.u + b; }
    }
  }
  m.color(keep, emit);
}
/** the edge of a hole, as (u, y) points going round it */
export function holeLine(h, y0, n = 24) {
  if (h.r) return Array.from({ length: n + 1 }, (_, k) => [h.u + Math.cos((k / n) * TAU) * h.r, h.y + Math.sin((k / n) * TAU) * h.r]);
  const base = Math.max(y0, h.base), pts = [[h.u - h.w, base]], half = n >> 1;
  for (let k = 0; k <= half; k++) { const a = Math.PI - (k / half) * Math.PI; pts.push([h.u + Math.cos(a) * h.w, h.top + Math.sin(a) * h.rise]); }
  pts.push([h.u + h.w, base]);
  if (h.base > y0) pts.push([h.u - h.w, base]); // a window has a sill too
  return pts;
}
/**
 * A wall from a to b ([x, z]). `front` is the colour seen from its left (the side cross(b - a, up) points to),
 * `back` from the other side; either may be left out. Holes are {u (metres from a), ...}.
 */
export function wall(m, d, { a, b, y0 = 0, y1, t = 0.3, front, back, holes = [], trim = GOLD, glass = false, cuts = [], cutsBack = cuts, soft = 0.9, softBack = 0.45 }) {
  const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), U = [dx / L, dz / L], n = [-U[1], U[0]];
  const at = (u, y, off) => [a[0] + U[0] * u + n[0] * off, y, a[1] + U[1] * u + n[1] * off];
  const cell = S(d, 1.25, 2.5, 40), cut = d < 2 ? holes : [];
  for (const [side, paint] of [[1, front], [-1, back]]) {
    if (!paint) continue;
    const o = [a[0] + n[0] * side * t / 2, a[1] + n[1] * side * t / 2];
    const list = typeof paint === 'function' ? paint : () => [paint.c, paint.e || 0];
    m.color(...list(y0));
    sheetFace(m, o, U, [n[0] * side, n[1] * side], L, y0, y1, cut, cell, list, d < 2 ? (side > 0 ? cuts : cutsBack) : [], side > 0 ? soft : softBack);
    if (d === 2) for (const h of holes) { // far away a window is a warm patch
      if (!h.r && h.base <= y0) continue;
      const Y = h.r ? h.y : (h.base + h.top + h.rise) / 2, rx = h.r || h.w, ry = h.r || (h.top + h.rise - h.base) / 2;
      m.color(GLOW, 0.95); picture(m, at(h.u, Y, side * (t / 2 + 0.03)), [U[0], 0, U[1]], [0, 1, 0], [n[0] * side, 0, n[1] * side], circle(1, 8, rx, ry));
    }
  }
  if (d === 2) return;
  for (const h of holes) {
    const pts = holeLine(h, y0, S(d, 20, 10));
    const mid = h.r ? [h.u, h.y] : [h.u, (Math.max(y0, h.base) + h.top) / 2];
    m.color(h.r || h.base > y0 ? CREAM : pale(C.butter, 0.4), 0.15);
    for (let k = 0; k + 1 < pts.length; k++) { // the reveal: the thickness of the wall, seen inside the hole
      const [u0, v0] = pts[k], [u1, v1] = pts[k + 1];
      const ex = u1 - u0, ey = v1 - v0, l = Math.hypot(ex, ey); if (l < 1e-4) continue;
      let px = -ey / l, py = ex / l; if ((mid[0] - (u0 + u1) / 2) * px + (mid[1] - (v0 + v1) / 2) * py < 0) { px = -px; py = -py; }
      face(m, at(u0, v0, -t / 2), at(u1, v1, -t / 2), at(u1, v1, t / 2), at(u0, v0, t / 2), [U[0] * px, py, U[1] * px]);
    }
    m.set({ gloss: 0.6 }).color(trim, 0.42);
    for (const side of [1, -1]) {
      if (side > 0 ? !front : !back) continue;
      m.tube(pts.map(([u, y]) => at(u, y, side * (t / 2 + 0.02))), h.r || h.base > y0 ? 0.11 : 0.14, S(d, 4, 3));
    }
    m.set({ gloss: 0 });
    if (glass && (h.r || h.base > y0) && d === 0) { // glazing bars
      const r = h.r || h.w, cy = h.r ? h.y : h.top;
      m.color(CREAM, 0.2).tube([at(h.u, h.r ? cy - r : h.base, 0), at(h.u, h.r ? cy + r : h.top + h.rise, 0)], 0.055, 4);
      m.tube([at(h.u - r, cy, 0), at(h.u + r, cy, 0)], 0.055, 4);
    }
  }
}

// ---------------------------------------------------------------- shared furniture
/** a soft round cushion, fat in the middle, sitting on y */
export function cushion(m, x, y, z, r, h, col, d, button = false) {
  m.color(col).lathe(x, y, z, [[0, r * 0.82, deep(col, 0.14)], [h * 0.28, r, col], [h * 0.68, r * 0.96, col], [h, r * 0.62, pale(col, 0.22)], [h * 0.93, 0.02, pale(col, 0.1)]], S(d, 10, 8, 6), { capB: false });
  if (button && d === 0) m.color(GOLD, 0.15).ball(x, y + h * 0.96, z, 0.07, 0.05, 0.07, 6, 4);
}
/** a plump pillow: a squashed, pinched ball */
export function pillow(m, x, y, z, w, h, dd, col, ry, d) {
  m.push(x, y, z, ry);
  m.color(col).ball(0, h / 2, 0, w / 2, h / 2, dd / 2, S(d, 9, 7, 5), S(d, 6, 5, 4), (cp) => (cp > 0 ? mix(col, W, cp * 0.35) : mix(col, C.plum, -cp * 0.15)));
  m.pop();
}
/** a string of tiny lamps hanging in a curve from a to b */
export function fairyString(m, a, b, sag, n, d, cols = [GLOW]) {
  if (d > 1) return;
  const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  if (d === 0) m.color(deep(C.lilac, 0.2)).tube(Array.from({ length: 9 }, (_, k) => P(k / 8)), 0.018, 3);
  const c = S(d, Math.ceil(n * 0.72), Math.ceil(n / 2));
  for (let k = 0; k < c; k++) { const p = P((k + 0.5) / c); m.color(cols[k % cols.length], 1).ball(p[0], p[1] - 0.07, p[2], 0.07, 0.09, 0.07, S(d, 5, 4), 3); }
}
/** triangular flags on a sagging string */
export function bunting(m, a, b, sag, n, d, size = 0.34) {
  if (d > 1) return;
  const P = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  if (d === 0) m.color(CREAM).tube(Array.from({ length: 9 }, (_, k) => P(k / 8)), 0.02, 3);
  const c = S(d, n, Math.ceil(n / 2));
  for (let k = 0; k < c; k++) {
    const p = P((k + 0.12) / c), q = P((k + 0.88) / c), s = size * S(d, 1, 1.7);
    m.color(RAINBOW[k % 6], 0.15);
    m.tri3(p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - s, (p[2] + q[2]) / 2], true);
  }
}
/** a potted plant with round leaves and a few blooms */
export function planter(m, x, y, z, s, col, d) {
  m.color(col).lathe(x, y, z, [[0, 0.3 * s], [0.08 * s, 0.36 * s], [0.5 * s, 0.5 * s], [0.58 * s, 0.56 * s], [0.66 * s, 0.5 * s], [0.62 * s, 0.02]], S(d, 14, 9, 6), { capB: false });
  if (d === 2) return;
  for (let k = 0; k < S(d, 6, 4); k++) {
    const a = k * 2.4, r = k ? 0.3 * s : 0, h = 0.95 * s + (k ? 0 : 0.3 * s);
    m.color(k & 1 ? LEAF : pale(LEAF, 0.25)).ball(x + Math.sin(a) * r, y + h - (k % 3) * 0.06 * s, z + Math.cos(a) * r, 0.3 * s, 0.32 * s, 0.3 * s, S(d, 6, 5), S(d, 5, 4));
    if (k && d === 0) m.color(RAINBOW[k % 6], 0.2).ball(x + Math.sin(a + 0.3) * r * 1.8, y + h + 0.1 * s, z + Math.cos(a + 0.3) * r * 1.8, 0.1 * s, 0.09 * s, 0.1 * s, 5, 3);
  }
}
