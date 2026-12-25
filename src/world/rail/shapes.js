// Shapes swept and placed along a railway line. Every face is wound outward.
// A "frame" is the line at one place: the point of the rail, and unit vectors left, up and forward (banking included).
// Cross-sections are lists of [lat, up, colour], listed from the right foot, over the top, to the left foot.
import { TAU } from '../../core/math.js';

const P = {};
export function frameAt(line, s) {
  const p = line.at(s, P), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), cr = Math.cos(p.roll), sr = Math.sin(p.roll), cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  return { s, x: p.x, y: p.y, z: p.z, yaw: p.yaw, L: [c * cr, sr, -sn * cr], U: [-c * sr, cr, sn * sr], F: [sn * cp, -sp, c * cp] };
}
/** a point lat to the left, up above the rail and along forward of a frame */
export const pt = (f, lat, up, along = 0) => [f.x + f.L[0] * lat + f.U[0] * up + f.F[0] * along, f.y + f.L[1] * lat + f.U[1] * up + f.F[1] * along, f.z + f.L[2] * lat + f.U[2] * up + f.F[2] * along];
const dir = (f, a, b, c = 0) => [f.L[0] * a + f.U[0] * b + f.F[0] * c, f.L[1] * a + f.U[1] * b + f.F[1] * c, f.L[2] * a + f.U[2] * b + f.F[2] * c];

/** frames from s0 to s1, both ends included, about step apart */
export function frames(line, s0, s1, step) {
  const n = Math.max(1, Math.ceil((s1 - s0) / step - 0.01));
  return Array.from({ length: n + 1 }, (_, k) => frameAt(line, s0 + (s1 - s0) * k / n));
}

/** the outward normal (in lat, up) of the edge from a to b, for a section listed right to left over the top */
const edge = (a, b) => { const x = -(b[1] - a[1]), y = b[0] - a[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/**
 * Draw a cross-section along frames F. prof(k) may give a different section at each frame (same length).
 * smooth: round the shading across the section's points. O = the origin the mesh is built about.
 */
export function sweep(m, F, prof, O, { smooth = false } = {}) {
  const sec = typeof prof === 'function' ? F.map((_, k) => prof(k)) : F.map(() => prof), n = sec[0].length;
  const vert = (k, j, nx, ny) => {
    const f = F[k], q = sec[k][j], p = pt(f, q[0], q[1]), d = dir(f, nx, ny);
    if (q[2]) m.col = q[2];
    return m.v(p[0] - O[0], p[1] - O[1], p[2] - O[2], d[0], d[1], d[2]);
  };
  if (smooth) {
    const at = F.map((_, k) => sec[k].map((q, j) => {
      const a = j > 0 ? edge(sec[k][j - 1], q) : null, b = j < n - 1 ? edge(q, sec[k][j + 1]) : null;
      const x = (a ? a[0] : 0) + (b ? b[0] : 0), y = (a ? a[1] : 0) + (b ? b[1] : 0), l = Math.hypot(x, y) || 1;
      return vert(k, j, x / l, y / l);
    }));
    for (let k = 0; k < F.length - 1; k++) for (let j = 0; j < n - 1; j++) m.quadI(at[k][j], at[k + 1][j], at[k + 1][j + 1], at[k][j + 1]);
    return;
  }
  for (let j = 0; j < n - 1; j++) {
    let pa = null, pb = null;
    for (let k = 0; k < F.length; k++) {
      const [nx, ny] = edge(sec[k][j], sec[k][j + 1]), a = vert(k, j, nx, ny), b = vert(k, j + 1, nx, ny);
      if (k) m.quadI(pa, a, b, pb);
      pa = a; pb = b;
    }
  }
}

/** close the end of a swept section. way = +1 faces forward, -1 back. The section must be convex seen from its foot */
export function cap(m, f, sec, way, O, col = null) {
  const d = dir(f, 0, 0, way), mid = [(sec[0][0] + sec[sec.length - 1][0]) / 2, (sec[0][1] + sec[sec.length - 1][1]) / 2];
  const v = (q) => { const p = pt(f, q[0], q[1]); m.col = col || q[2] || m.col; return m.v(p[0] - O[0], p[1] - O[1], p[2] - O[2], d[0], d[1], d[2]); };
  const c = v(mid), ring = sec.map(v);
  for (let j = 0; j < ring.length - 1; j++) way > 0 ? m.tri(c, ring[j + 1], ring[j]) : m.tri(c, ring[j], ring[j + 1]);
}

/**
 * A block sitting in a frame: lat0..lat1 across, up0..up1 high, a0..a1 along. topIn pulls the top in all round
 * (a soft bevel). faces: which to draw, any of 't' top, 'l' left, 'r' right, 'f' front, 'b' back, 'u' under.
 */
export function block(m, f, lat0, lat1, up0, up1, a0, a1, O, { topIn = 0, faces = 'tlrfb', col = null, topCol = null } = {}) {
  if (col) m.col = col;
  const base = m.col;
  const P8 = (lat, up, a) => { const p = pt(f, lat, up, a); return [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; };
  const t = topIn, b = [P8(lat0, up0, a0), P8(lat1, up0, a0), P8(lat1, up0, a1), P8(lat0, up0, a1)], u = [P8(lat0 + t, up1, a0 + t), P8(lat1 - t, up1, a0 + t), P8(lat1 - t, up1, a1 - t), P8(lat0 + t, up1, a1 - t)];
  const face = (q, c) => { m.col = c || base; m.quad(q[0], q[1], q[2], q[3]); };
  // index 0 = right back, 1 = left back, 2 = left front, 3 = right front  (lat1 is left)
  if (faces.includes('t')) face([u[0], u[3], u[2], u[1]], topCol);
  if (faces.includes('u')) face([b[0], b[1], b[2], b[3]]);
  if (faces.includes('l')) face([b[2], b[1], u[1], u[2]]);
  if (faces.includes('r')) face([b[0], b[3], u[3], u[0]]);
  if (faces.includes('f')) face([b[3], b[2], u[2], u[3]]);
  if (faces.includes('b')) face([b[1], b[0], u[0], u[1]]);
  m.col = base;
}

/** a rounded boulder or cushion: a low dome of n sides sitting at (x, y, z) */
export function dome(m, x, y, z, rx, ry, rz, n, col, top, turn = 0) {
  const ring = (k, sc, h, c) => Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * TAU, cx = Math.cos(a), cz = -Math.sin(a);
    const nx = cx / rx, ny = k ? 1.4 / ry : 0.25 / ry, nz = cz / rz, l = Math.hypot(nx, ny, nz) || 1;
    return m.v(x + cx * rx * sc, y + h, z + cz * rz * sc, nx / l, ny / l, nz / l, 0, 0, c);
  });
  const a = ring(0, 1, 0, col), b = ring(1, 0.78, ry * 0.72, col), c = m.v(x, y + ry, z, 0, 1, 0, 0, 0, top);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.quadI(a[i], a[j], b[j], b[i]); m.tri(b[i], b[j], c); }
}

/** a five-petal flower lying on a surface with normal N: 11 vertices */
export function bloom(m, p, N, r, col, heart) {
  const l = Math.hypot(N[0], N[2]), U = l > 0.01 ? [N[2] / l, 0, -N[0] / l] : [1, 0, 0];
  const V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]];
  const at = (a, k, h, c) => { const x = Math.cos(a) * k, y = Math.sin(a) * k; return m.v(p[0] + U[0] * x + V[0] * y + N[0] * h, p[1] + U[1] * x + V[1] * y + N[1] * h, p[2] + U[2] * x + V[2] * y + N[2] * h, N[0], N[1], N[2], 0, 0, c); };
  const c = at(0, 0, r * 0.5, heart), ring = [];
  for (let k = 0; k < 10; k++) ring.push(at((k / 10) * TAU, k & 1 ? r * 0.5 : r, r * 0.25, col));
  for (let k = 0; k < 10; k++) m.tri(c, ring[k], ring[(k + 1) % 10]);
}
