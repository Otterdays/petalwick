// Shared shapes for the little islands and the greenery: cheap, rounded, and lit from above.
import { TAU } from '../core/math.js';
import { mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';

export const W = C.white, CREAM = C.cream, GOLD = C.gold;
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];

/** an ellipsoid, lighter on top and deeper below */
export function blob(m, x, y, z, rx, ry, rz, col, seg = 10, rings = 7, light = 0.36, dark = 0.18) {
  const hi = mix(col, W, light), lo = mix(col, C.plum, dark);
  m.color(col, m.emissive).ball(x, y, z, rx, ry, rz, seg, rings, (cp) => (cp > 0 ? mix(col, hi, cp) : mix(col, lo, -cp)));
}

/** one triangle whose winding follows its vertex normals, however the corners were given */
export function face(m, a, b, c) {
  const p = m.p, n = m.n, ux = p[b * 3] - p[a * 3], uy = p[b * 3 + 1] - p[a * 3 + 1], uz = p[b * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2];
  const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
  if (gx * (n[a * 3] + n[b * 3] + n[c * 3]) + gy * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + gz * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]) >= 0) m.tri(a, b, c);
  else m.tri(a, c, b);
}

/** a leaf or blade: a two-sided ribbon along pts ([x, y, z]), half as wide as wid at each. Both faces are lit softly from above, so foliage never turns black. */
export function ribbon(m, pts, wid, col, tip = col, sway = 0, lift = 0.7) {
  const sw = m.sway, rows = [];
  for (let k = 0; k < pts.length; k++) {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    // the side direction: level with the ground, square to the way the leaf goes
    let sx = tz, sz = -tx, sl = Math.hypot(sx, sz); if (sl < 0.02) { const dx = pts[pts.length - 1][0] - pts[0][0], dz = pts[pts.length - 1][2] - pts[0][2]; sx = dz; sz = -dx; sl = Math.hypot(sx, sz); if (sl < 1e-4) { sx = 1; sz = 0; sl = 1; } } sx /= sl; sz /= sl;
    let nx = -sz * ty, ny = sz * tx - sx * tz, nz = sx * ty; if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
    rows.push({ p: pts[k], sx: sx * wid[k], sz: sz * wid[k], nx, ny, nz, t: k / (pts.length - 1) });
  }
  for (const side of [1, -1]) {
    const ids = rows.map((r) => {
      let x = r.nx * side, y = r.ny * side + lift, z = r.nz * side; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const c = mix(col, tip, r.t); m.sway = sway * r.t * r.t;
      return [m.v(r.p[0] - r.sx, r.p[1], r.p[2] - r.sz, x, y, z, 0, 0, c), m.v(r.p[0] + r.sx, r.p[1], r.p[2] + r.sz, x, y, z, 0, 0, c)];
    });
    for (let k = 0; k < ids.length - 1; k++) { const [a, b] = ids[k], [c, d] = ids[k + 1]; face(m, a, b, d); face(m, a, d, c); }
  }
  m.sway = sw;
}

/** a flat flower that looks up: n petals and a golden eye, 2n + 1 vertices (plus 5 for the eye) */
export function daisy(m, x, y, z, r, col, n = 5, a0 = 0, eye = GOLD, notch = 0.64) {
  const c = m.v(x, y + r * 0.22, z, 0, 1, 0, 0, 0, mix(col, W, 0.45)), ids = [];
  for (let k = 0; k < n * 2; k++) {
    const a = a0 + (k / (n * 2)) * TAU, q = k & 1 ? r * notch : r, cx = Math.cos(a), cz = Math.sin(a);
    ids.push(m.v(x + cx * q, y + (k & 1 ? r * 0.1 : r * 0.16), z + cz * q, cx * 0.25, 0.97, cz * 0.25, 0, 0, col));
  }
  for (let k = 0; k < n * 2; k++) face(m, c, ids[k], ids[(k + 1) % (n * 2)]);
  if (eye) { const e = m.v(x, y + r * 0.42, z, 0, 1, 0, 0, 0, mix(eye, W, 0.3)), q = []; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; q.push(m.v(x + Math.cos(a) * r * 0.3, y + r * 0.26, z + Math.sin(a) * r * 0.3, Math.cos(a) * 0.5, 0.86, Math.sin(a) * 0.5, 0, 0, eye)); } for (let k = 0; k < 5; k++) face(m, e, q[k], q[(k + 1) % 5]); }
}

/** a lumpy rounded boulder or pillar: rings of [y, radius] with a gentle wobble, so no two sides are alike */
export function boulder(m, x, y, z, prof, seg, col, seed = 0, rough = 0.14) {
  m.color(col).loft(prof.map(([h, r, c]) => ({ p: [x, y + h, z], rx: r, col: c || col })), seg, {
    flat: true, capA: false, capB: true,
    wave: (r, th) => [1 + rough * (Math.sin(th * 3 + seed + r * 1.7) * 0.6 + Math.sin(th * 5 + seed * 2.3 - r) * 0.4)],
  });
}

// ------------------------------------------------------------------ puffy flat shapes
const HEART = heartOutline(1, 64).map(([x, y]) => [Math.atan2(-x, y), Math.hypot(x, y)]).map(([a, r]) => [(a + TAU) % TAU, r]).sort((a, b) => a[0] - b[0]);
/** radius of the brand heart at angle th from straight up */
export const heartR = (th) => {
  const a = ((th % TAU) + TAU) % TAU;
  let i = HEART.findIndex((q) => q[0] > a); if (i < 0) i = 0;
  const p = HEART[(i - 1 + HEART.length) % HEART.length], q = HEART[i], span = (q[0] - p[0] + TAU) % TAU || 1;
  return p[1] + (q[1] - p[1]) * (((a - p[0] + TAU) % TAU) / span);
};
/** a cushion of a shape, facing +z: rim(th) is the radius at angle th from straight up */
export function cushion(m, x, y, z, r, thick, rim, seg, col) {
  const prof = [[-1, 0.05], [-0.82, 0.72], [-0.4, 0.97], [0.4, 0.97], [0.82, 0.72], [1, 0.05]];
  m.color(col, m.emissive).loft(prof.map(([t, k]) => ({ p: [x, y, z + t * thick / 2], rx: r * k, col: t > 0 ? mix(col, W, t * 0.3) : col })), seg, { wave: (_, th) => [rim(th)], capA: false, capB: false });
}
export const heart3 = (m, x, y, z, r, thick, col, seg = 28) => cushion(m, x, y, z, r, thick, heartR, seg, col);
export const starRim = (inner = 0.52, n = 5) => (th) => { const k = ((th / TAU) * n % 1 + 1) % 1, t = 1 - Math.abs(k * 2 - 1); return 1 + (inner - 1) * t; };
export const star3 = (m, x, y, z, r, thick, col, seg = 20) => cushion(m, x, y, z, r, thick, starRim(), seg, col);
export { heartOutline, starOutline };

/** the builder rounds every ball, loft and ring with fewer sides for these props: they are many, and far from the camera most of the time */
export function thrifty(ids, props, q) {
  for (const id of ids) {
    const def = props[id], f = def.build;
    def.build = function (m, d, v) { const was = m.q; m.q = was * q[d]; f.call(this, m, d, v); m.q = was; return m; };
  }
}
