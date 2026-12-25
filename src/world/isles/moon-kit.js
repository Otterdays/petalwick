// Moonpetal Isle: its colours and a few shapes of its own. Everything winds counter-clockwise from outside.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';

export const PEARL = hex('#F1ECFF'), SILVER = hex('#D6D2F6'), LILAC = C.lilac, VIOLET = hex('#9C84E8'), INDIGO = hex('#6D63C4'),
  NIGHT = hex('#47408E'), MINT = C.mint, TEAL = hex('#5FCBC6'), LEAF = hex('#6ED3B4'), DEEPLEAF = hex('#4BAFA6'),
  GOLD = C.gold, BUTTER = C.butter, ROSE = C.rose, BLUSH = C.blush, SKY = C.sky, PEACH = C.peach, WHITE = C.white, PLUM = C.plum,
  MOONGLOW = hex('#FFF4C2'), AQUA = hex('#A9F0FF'), ORCHID = hex('#E9A8FF');
export const CHOIR_COL = ['#FF78B0', '#FF9E7A', '#FFD257', '#5FDFB2', '#62C2FF', '#9B7BFF', '#E787F0'].map(hex);
export const PETALS = ['#EFE6FF', '#FFDDF1', '#DCEBFF', '#E3D2FF', '#FFE9F6'].map(hex);

export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const light = (c, t) => mix(c, WHITE, t);
export const deep = (c, t) => mix(c, PLUM, t);

/** a surface of revolution round (x, z): prof = [[y, radius, colour?], ...] from the bottom or the outside in */
export const rev = (m, x, z, prof, seg, wave = null) => m.loft(prof.map(([y, r, col]) => ({ p: [x, y, z], rx: r, col })), seg, { flat: true, capA: false, capB: false, wave });

/**
 * A smooth sheet: at(u, v) gives a point, u and v from 0 to 1. The front is the side where u goes right
 * and v goes up. two = draw the back too; flip = only the back. tone(u, v) may give each point a colour.
 */
export function sheet(m, at, nu, nv, { two = false, flip = false, tone = null, back = null } = {}) {
  const E = 0.012, lim = (t) => Math.min(1 - E, Math.max(E, t)), pts = [], nrm = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, a = lim(u), b = lim(v), p = at(a + E, b), q = at(a - E, b), r = at(a, b + E), s = at(a, b - E);
    const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], ex = r[0] - s[0], ey = r[1] - s[1], ez = r[2] - s[2];
    const n = [dy * ez - dz * ey, dz * ex - dx * ez, dx * ey - dy * ex], l = Math.hypot(...n) || 1;
    pts.push(at(u, v)); nrm.push([n[0] / l, n[1] / l, n[2] / l]);
  }
  const side = (sign, col) => {
    const base = m.count;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * (nu + 1) + i, p = pts[k], n = nrm[k];
      m.v(p[0], p[1], p[2], n[0] * sign, n[1] * sign, n[2] * sign, i / nu, j / nv, col ? col(i / nu, j / nv) : m.col);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
      if (sign > 0) { m.tri(a, b, c); m.tri(b, d, c); } else { m.tri(a, c, b); m.tri(b, c, d); }
    }
  };
  if (!flip) side(1, tone);
  if (two || flip) side(-1, back || tone);
}

/** a cut crystal: a six-sided (or so) prism with a point, standing at base and leaning along dir */
export function shard(m, base, dir, len, rad, sides, col, tip = light(col, 0.55)) {
  const l = Math.hypot(...dir) || 1, d = dir.map((v) => v / l), ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let U = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const ul = Math.hypot(...U) || 1; U = U.map((v) => v / ul);
  const V = [d[1] * U[2] - d[2] * U[1], d[2] * U[0] - d[0] * U[2], d[0] * U[1] - d[1] * U[0]];
  const ring = (t, r) => Array.from({ length: sides }, (_, k) => { const a = (k / sides) * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r; return [0, 1, 2].map((q) => base[q] + d[q] * len * t + U[q] * c + V[q] * s); });
  const A = ring(0, rad * 0.78), B = ring(0.72, rad), T = [0, 1, 2].map((q) => base[q] + d[q] * len), keep = m.col, em = m.emissive;
  for (let k = 0; k < sides; k++) {
    const n = (k + 1) % sides, tone = [light(col, 0.22), col, deep(col, 0.12)][k % 3];
    m.color(tone, em); m.quad(A[k], A[n], B[n], B[k]);
    m.color(k & 1 ? tip : light(tone, 0.3), em); m.tri3(B[k], B[n], T);
  }
  m.color(keep, em);
}

/** a fat little star, glowing */
export function starGem(m, x, y, z, r, col, depth = r * 0.4, glow = 0.7) {
  const pts = Array.from({ length: 10 }, (_, k) => { const a = Math.PI / 2 + (k / 10) * TAU, q = k % 2 ? r * 0.48 : r; return [Math.cos(a) * q, Math.sin(a) * q]; });
  m.color(col, glow).extrude(pts, depth, x, y, z);
}
/** a crescent moon standing in the x-y plane, horns to the right */
export function crescent(m, x, y, z, R, depth, col, glow = 0.6, n = 16, turn = 0) {
  const ct = Math.cos(turn), st = Math.sin(turn); // turn = a quarter circle stands the horns up
  const at = (side) => (u, v) => { // u from the top horn to the bottom one, v across the band from outer to inner edge
    const a = Math.PI * 0.32 + u * Math.PI * 1.36, w = Math.sin(u * Math.PI), ox = Math.cos(a) * R, oy = Math.sin(a) * R;
    const ix = Math.cos(a) * R * (1 - 0.52 * w) + R * 0.12 * w, iy = Math.sin(a) * R * (1 - 0.46 * w);
    const t = side > 0 ? v : 1 - v;
    const px = ox + (ix - ox) * t, py = oy + (iy - oy) * t;
    return [x + px * ct - py * st, y + px * st + py * ct, z + side * depth * 0.5 * Math.pow(Math.max(0, Math.sin(t * Math.PI)), 0.55)];
  };
  const em = m.emissive, keep = m.col; m.color(col, glow);
  sheet(m, at(1), n, 4); sheet(m, at(-1), n, 4); // the two rounded faces meet at both edges
  m.color(keep, em);
}
export { mix, TAU };
