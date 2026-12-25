// The confectioner's kit of Sweetwhirl Isle: icing, sprinkles, candles, fruit. Shapes only, used by the
// isle's props (sweet-cake.js, sweet-props.js) and by its moving things (src/game/isles/sweet-meshes.js).
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline } from '../../gfx/meshbuilder.js';

export const W = C.white, CREAM = C.cream, GOLD = C.gold;
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
export const SPONGE = hex('#FFD98F'), SPONGE2 = hex('#F6BE72'), BERRY = hex('#FF5F86'), BERRY2 = hex('#FF9DB8');
export const CHOCO = hex('#9A5A45'), CHOCO2 = hex('#C08366'), FROST = hex('#FFF3F8'), PINK = hex('#FFB6D5'), PINK2 = hex('#FF86B7');
export const GINGER = hex('#D99562'), GINGER2 = hex('#B8734A'), BISCUIT = hex('#F5CD9A'), BISCUIT2 = hex('#E5AE76'), WAFER = hex('#F7D38E'), WAFER2 = hex('#E2AD63');
export const PISTA = hex('#C8EFA8'), GLOW = hex('#FFE7A6'), LEAF = hex('#72D49A');

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * A smooth surface from a function: at(u, v) returns [x, y, z, nx, ny, nz, colour?] for u, v in 0..1.
 * Every triangle is turned to face the way its normals point, so the caller never has to think about winding.
 */
export function surf(m, nu, nv, at) {
  const P = [], N = [], base = m.count;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const q = at(i / nu, j / nv), n = unit([q[3], q[4], q[5]]);
    P.push(q); N.push(n);
    m.v(q[0], q[1], q[2], n[0], n[1], n[2], i / nu, j / nv, q[6] || m.col);
  }
  const tri = (a, b, c) => {
    const g = cross(sub(P[b], P[a]), sub(P[c], P[a])), k = g[0] * (N[a][0] + N[b][0] + N[c][0]) + g[1] * (N[a][1] + N[b][1] + N[c][1]) + g[2] * (N[a][2] + N[b][2] + N[c][2]);
    if (Math.hypot(g[0], g[1], g[2]) < 1e-8) return;
    if (k >= 0) m.tri(base + a, base + b, base + c); else m.tri(base + a, base + c, base + b);
  };
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; tri(a, a + 1, a + w); tri(a + 1, a + w + 1, a + w); }
}

/** one triangle turned to face away from the point `from` */
export function facet(m, a, b, c, from) {
  const g = cross(sub(b, a), sub(c, a)), mid = [(a[0] + b[0] + c[0]) / 3 - from[0], (a[1] + b[1] + c[1]) / 3 - from[1], (a[2] + b[2] + c[2]) / 3 - from[2]];
  if (g[0] * mid[0] + g[1] * mid[1] + g[2] * mid[2] >= 0) m.tri3(a, b, c); else m.tri3(a, c, b);
}

/** how far a drip hangs below the edge at angle a, 0..1: long fat drops between short ones */
const hang = (a, n, seed) => {
  const t = a * n / TAU, k = Math.floor(t + 1e-6) % n, f = t - Math.floor(t + 1e-6);
  const len = 0.3 + 0.7 * Math.abs(Math.sin((k + seed) * 12.9898)), g = (f - 0.5) / 0.37; // a round-ended drop with a neck of icing either side
  return Math.abs(g) < 1 ? len * (0.6 * Math.sqrt(1 - g * g) + 0.4 * (1 - g * g)) : 0;
};
/** icing poured over the top of a round thing: a rounded lip that runs down the side in drops */
export function drip(m, x, y, z, R, depth, col, n, d, seed = 0, inner = 0) {
  const seg = S(d, n * 5, n * 2, Math.max(10, n >> 1)), lo = mix(col, C.plum, 0.08), hi = mix(col, W, 0.35);
  const hem = (a) => y - 0.22 - (d < 2 ? hang(a, n, seed) * depth : depth * 0.3);
  // the hanging skirt, fat at the bottom of each drop
  surf(m, seg, S(d, 2, 1, 1), (u, v) => {
    const a = u * TAU, s = Math.sin(a), c = Math.cos(a), yy = hem(a) + (y - 0.1 - hem(a)) * v;
    const r = R + 0.1 + 0.16 * Math.sin((1 - v) * Math.PI * 0.75);
    return [x + s * r, yy, z + c * r, s, (0.5 - v) * 0.35, c, mix(lo, col, v)];
  });
  if (d < 1) surf(m, seg, 1, (u, v) => { // the underside of the drops
    const a = u * TAU, s = Math.sin(a), c = Math.cos(a), r = R - 0.03 + v * 0.245; return [x + s * r, hem(a), z + c * r, s * 0.4, -1, c * 0.4, lo];
  });
  // the rounded shoulder and the top
  surf(m, seg, S(d, 2, 1, 1), (u, v) => {
    const a = u * TAU, s = Math.sin(a), c = Math.cos(a), t = v * Math.PI / 2, r = R + 0.26 * Math.cos(t) - 0.12 * v, yy = y - 0.1 + Math.sin(t) * 0.16;
    return [x + s * r, yy, z + c * r, s * Math.cos(t), Math.sin(t) + 0.05, c * Math.cos(t), mix(col, hi, v)];
  });
  surf(m, seg, 1, (u, v) => { const a = u * TAU, r = (R + 0.14) + ((inner || 0.05) - R - 0.14) * v; return [x + Math.sin(a) * r, y + 0.06, z + Math.cos(a) * r, 0, 1, 0, hi]; });
}

/** one hundreds-and-thousands sprinkle lying on a surface with normal n */
export function sprinkle(m, p, n, turn, len, col, r = len * 0.22) {
  const nn = unit(n), side = unit(Math.abs(nn[1]) > 0.9 ? cross(nn, [1, 0, 0]) : cross(nn, [0, 1, 0])), up = cross(nn, side);
  const c = Math.cos(turn) * len / 2, s = Math.sin(turn) * len / 2, ax = side[0] * c + up[0] * s, ay = side[1] * c + up[1] * s, az = side[2] * c + up[2] * s;
  const o = r * 0.75, mid = [p[0] + nn[0] * o, p[1] + nn[1] * o, p[2] + nn[2] * o];
  m.color(col, 0.12).loft([{ p: [mid[0] - ax, mid[1] - ay, mid[2] - az], rx: r * 0.6 }, { p: [mid[0] + ax, mid[1] + ay, mid[2] + az], rx: r }], 4, { capA: false });
}

/** a piped swirl of cream: a ridged dollop with a pointed curl on top */
export function dollop(m, x, y, z, r, col, d) {
  if (d > 1) { m.color(col).ball(x, y + r * 0.4, z, r, r * 0.7, r, 6, 4); return; }
  const n = S(d, 5, 3), hi = mix(col, W, 0.4);
  const prof = d === 0 ? [[0, 1], [0.4, 1.0], [0.7, 0.66], [0.98, 0.56], [1.4, 0.05]] : [[0, 1], [0.6, 0.8], [1.4, 0.05]];
  m.loft(prof.map(([h, k], i) => ({ p: [x + (i === prof.length - 1 ? r * 0.14 : 0), y + h * r, z], rx: r * k, col: mix(col, hi, i / prof.length) })), S(d, 11, 7), { flat: true, capA: false, capB: true, wave: (ring, th) => [1 + 0.16 * Math.cos(th * n + ring * 0.9), 0] });
}

export function cherry(m, x, y, z, r, d) {
  m.set({ gloss: 1 }).color(hex('#FF3F6E')).ball(x, y + r * 0.9, z, r, r * 0.92, r, S(d, 9, 7, 5), S(d, 7, 5, 4), (cp) => mix(hex('#C9285C'), hex('#FF6E92'), (cp + 1) / 2)).set({ gloss: 0 });
  if (d < 2) m.color(hex('#6DBA6A')).tube([[x, y + r * 1.7, z], [x + r * 0.25, y + r * 2.5, z], [x + r * 0.8, y + r * 2.9, z + r * 0.2]], r * 0.09, 3);
  if (d === 0) m.color(W, 0.4).ball(x - r * 0.38, y + r * 1.4, z + r * 0.68, r * 0.17, r * 0.2, r * 0.12, 6, 4);
}

/** a whole strawberry, point down, with its leafy hat */
export function strawberry(m, x, y, z, r, d, turn = 0) {
  const g = S(d, 9, 7, 5);
  m.set({ gloss: 0.5 }).color(BERRY).lathe(x, y, z, [[0, r * 0.08, BERRY2], [r * 0.5, r * 0.62, BERRY], [r * 1.25, r, BERRY], [r * 1.7, r * 0.82, hex('#F2487A')], [r * 1.9, r * 0.1, hex('#F2487A')]], g).set({ gloss: 0 });
  if (d < 2) for (let k = 0; k < 5; k++) { const a = turn + (k / 5) * TAU; m.color(LEAF).ball(x + Math.sin(a) * r * 0.42, y + r * 1.9, z + Math.cos(a) * r * 0.42, r * 0.28 + Math.abs(Math.sin(a)) * r * 0.16, r * 0.1, r * 0.28 + Math.abs(Math.cos(a)) * r * 0.16, 5, 3); }
  if (d === 0) for (let k = 0; k < 4; k++) { const a = turn + k * 2.4, h = 0.6 + (k % 3) * 0.38, q = r * (h < 0.8 ? 0.78 : h > 1.3 ? 0.97 : 0.98); m.color(GLOW, 0.3).ball(x + Math.sin(a) * q, y + r * h, z + Math.cos(a) * q, r * 0.08, r * 0.12, r * 0.08, 4, 3); }
}

/** a candy stripe cane or pole along a path of points: bands alternate colour. The ring is carried along the
 *  path without twisting, so it can bend right over like a walking stick */
export function striped(m, pts, r, a, b, seg = 8, band = 0.35, r2 = r, steps = 0) {
  const L = [0]; for (let k = 1; k < pts.length; k++) L.push(L[k - 1] + Math.hypot(...sub(pts[k], pts[k - 1])));
  const len = L[L.length - 1], n = steps || Math.max(1, Math.round(len / band));
  const at = (t) => { let k = 1; while (k < pts.length - 1 && L[k] < t) k++; const q = (t - L[k - 1]) / (L[k] - L[k - 1] || 1); return pts[k - 1].map((v, i) => v + (pts[k][i] - v) * q); };
  let side = null; const rings = [];
  for (let k = 0; k <= n; k++) {
    const t = (k / n) * len, p = at(t), dir = unit(sub(at(Math.min(len, t + 0.05)), at(Math.max(0, t - 0.05))));
    if (!side) side = unit(cross(Math.abs(dir[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], dir));
    else { const d = side[0] * dir[0] + side[1] * dir[1] + side[2] * dir[2]; side = unit([side[0] - dir[0] * d, side[1] - dir[1] * d, side[2] - dir[2] * d]); }
    rings.push({ p, x: side, y: unit(cross(dir, side)), dir, r: r + (r2 - r) * (k / n) });
  }
  for (let k = 0; k < n; k++) {
    const A = rings[k], B = rings[k + 1], col = k & 1 ? b : a;
    surf(m, seg, 1, (u, v) => {
      const q = v ? B : A, c = Math.cos(u * TAU), s = Math.sin(u * TAU), nx = q.x[0] * c + q.y[0] * s, ny = q.x[1] * c + q.y[1] * s, nz = q.x[2] * c + q.y[2] * s;
      return [q.p[0] + nx * q.r, q.p[1] + ny * q.r, q.p[2] + nz * q.r, nx, ny, nz, col];
    });
  }
  for (const [q, way, col] of [[rings[0], -1, a], [rings[n], 1, (n - 1) & 1 ? b : a]]) { // closed ends
    const was = m.col; m.col = col;
    const nx = q.dir[0] * way, ny = q.dir[1] * way, nz = q.dir[2] * way, mid = m.v(q.p[0], q.p[1], q.p[2], nx, ny, nz), first = m.count;
    for (let k = 0; k <= seg; k++) { const c = Math.cos((k / seg) * TAU) * q.r, s = Math.sin((k / seg) * TAU) * q.r; m.v(q.p[0] + q.x[0] * c + q.y[0] * s, q.p[1] + q.x[1] * c + q.y[1] * s, q.p[2] + q.x[2] * c + q.y[2] * s, nx, ny, nz); }
    for (let k = 0; k < seg; k++) way > 0 ? m.tri(mid, first + k, first + k + 1) : m.tri(mid, first + k + 1, first + k);
    m.col = was;
  }
}

/** one colour of the same: a tube that stays outward however it bends, tapering from r to r2 */
export const bent = (m, pts, r, seg, r2 = r) => striped(m, pts, r, m.col, m.col, seg, 1e9, r2, pts.length - 1);

/** a birthday candle with a twisted stripe and a wick; the flame is added by the caller */
export function candle(m, x, y, z, h, r, col, d) {
  const n = S(d, 5, 3, 2), rings = [];
  for (let k = 0; k < n; k++) { const c = k & 1 ? W : col; rings.push({ p: [x, y + (k / n) * h, z], rx: r, col: c }, { p: [x, y + ((k + 1) / n) * h, z], rx: r, col: c }); }
  m.set({ gloss: 0.5 }).loft(rings, S(d, 8, 6, 5), { flat: true, capA: false, capB: true }); m.set({ gloss: 0 });
  if (d < 2) m.color(C.plum).cyl(x, y + h - 0.02, z, r * 0.09, r * 0.55, 4);
  if (d === 0) m.color(mix(col, W, 0.55)).torus(x, y + h - r * 0.2, z, r * 0.92, r * 0.2, 8, 4, 0, TAU, 'y'); // melted wax round the top
}

/** a flame: a fat teardrop, glowing */
export function flame(m, x, y, z, r, d = 0) {
  const prof = d === 0 ? [[0, r * 0.3], [r * 0.3, r * 0.82], [r * 0.75, r], [r * 1.35, r * 0.74], [r * 2.0, r * 0.36], [r * 2.7, 0.02]] : [[0, r * 0.3], [r * 0.75, r], [r * 1.7, r * 0.52], [r * 2.7, 0.02]];
  m.color(hex('#FFC043'), 1).lathe(x, y, z, prof, S(d, 9, 7, 5), { capB: false, capA: true });
  if (d < 2) m.color(hex('#FFF4C2'), 1).ball(x, y + r * 0.85, z + r * 0.62, r * 0.42, r * 0.62, r * 0.42, S(d, 6, 5), 4);
}

/** a sugared gumdrop */
export function gumdrop(m, x, y, z, r, col, d) {
  const lo = mix(col, C.plum, 0.12), hi = mix(col, W, 0.45), prof = d === 0 ? [[0, r * 0.92, lo], [r * 0.45, r, col], [r * 1.0, r * 0.74, col], [r * 1.34, r * 0.36, hi], [r * 1.42, 0.02, hi]] : [[0, r * 0.92, lo], [r * 0.8, r * 0.88, col], [r * 1.42, 0.02, hi]];
  m.set({ sparkle: d < 2 ? 0.55 : 0 }).color(col, 0.1).lathe(x, y - r * 0.1, z, prof, S(d, 11, 8, 5), { capB: false });
  m.set({ sparkle: 0 });
}

/** a slab of anything, filled from y0 to y1, its top edge chamfered. rbox is rounder; this is forty vertices */
export function block(m, x, y0, z, hx, hz, y1, ry = 0, bevel = 0.05) {
  m.push(x, 0, z, ry);
  const ring = (y, i) => [[-hx + i, y, hz - i], [hx - i, y, hz - i], [hx - i, y, -hz + i], [-hx + i, y, -hz + i]];
  const a = ring(y0, 0), b = ring(y1 - bevel, 0), c = ring(y1, bevel);
  for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; m.quad(a[k], a[j], b[j], b[k]); m.quad(b[k], b[j], c[j], c[k]); }
  m.quad(c[0], c[1], c[2], c[3]); m.quad(a[3], a[2], a[1], a[0]);
  m.pop();
}

/** a puffy heart facing +z: two thicknesses, the front one lighter */
export function puffHeart(m, x, y, z, s, col, d) {
  m.color(col, 0.12).extrude(heartOutline(s, S(d, 12, 9, 8)), s * 0.3, x, y, z);
  if (d === 0) m.color(mix(col, W, 0.35), 0.15).extrude(heartOutline(s * 0.62, 12), s * 0.5, x, y + s * 0.04, z);
}
