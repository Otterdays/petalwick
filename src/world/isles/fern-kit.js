// The jungle's own modelling kit: its colours, and smooth two-sided surfaces for leaves, petals and water.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';

export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const W = C.white, CREAM = C.cream, GOLD = C.gold;
export const LEAF = [hex('#2FA57F'), hex('#4CC48A'), hex('#83DE97'), hex('#C6F3A6')];
export const TEAL = hex('#35B5A6'), LIME = hex('#B8EC86');
export const BARK = hex('#BC8477'), BARK_DARK = hex('#96647A'), WOOD = hex('#F6CBA6'), WOOD2 = hex('#E9AE98'), ROPE = hex('#D9A06E');
export const ROCK = [hex('#C6ACD8'), hex('#B395CB'), hex('#DAC4E6')], MOSS = hex('#78D49A');
export const WATER = hex('#86DDF4'), FOAM = hex('#EFFCFF'), MUD = hex('#C9897F'), MUD2 = hex('#DCA593');
export const PETAL = ['#FF7FA9', '#B996FF', '#FFC456', '#6FC7FF', '#FF9577', '#F57FD0'].map(hex);

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** a smooth surface through a grid of points (rows of equal length). colAt(r, s) colours it; two adds the underside */
export function surf(m, P, colAt, { two = true, under = 0.16, flip = false } = {}) {
  const R = P.length, K = P[0].length, N = [];
  const nat = (r, s) => cross(sub(P[r][Math.min(s + 1, K - 1)], P[r][Math.max(s - 1, 0)]), sub(P[Math.min(r + 1, R - 1)][s], P[Math.max(r - 1, 0)][s]));
  for (let r = 0; r < R; r++) for (let s = 0; s < K; s++) {
    let n = nat(r, s);
    if (Math.hypot(n[0], n[1], n[2]) < 1e-7) n = nat(r === 0 ? 1 : r - 1, s); // a row that pinches to a point
    n = norm(n); if (flip) n = [-n[0], -n[1], -n[2]];
    N.push(n);
  }
  for (const side of two ? [1, -1] : [1]) {
    const base = m.count;
    for (let r = 0; r < R; r++) for (let s = 0; s < K; s++) {
      const p = P[r][s], n = N[r * K + s], c = colAt(r, s);
      m.v(p[0], p[1], p[2], n[0] * side, n[1] * side, n[2] * side, 0, 0, side < 0 ? mix(c, C.plum, under) : c);
    }
    const front = (side > 0) !== flip;
    for (let r = 0; r < R - 1; r++) for (let s = 0; s < K - 1; s++) {
      const a = base + r * K + s, b = a + K;
      if (front) { m.tri(a, a + 1, b); m.tri(a + 1, b + 1, b); } else { m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); }
    }
  }
}

export const bez = (a, b, c, t) => { const u = 1 - t; return [0, 1, 2].map((k) => u * u * a[k] + 2 * u * t * b[k] + t * t * c[k]); };

/**
 * A long leaf or frond arching from `a` through `b` to `c`. width: half width at the fattest.
 * n rings; jag: 0 smooth edge, else every other ring is pulled in by it (the fern's leaflets)
 */
export function blade(m, a, b, c, width, col, tip, { n = 10, jag = 0, fold = 0.28, two = true } = {}) {
  const P = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = bez(a, b, c, t), q = bez(a, b, c, Math.min(1, t + 0.02)), o = bez(a, b, c, Math.max(0, t - 0.02));
    const f = norm(sub(q, o)), side = norm(cross(f, [0, 1, 0])), up = norm(cross(side, f));
    let w = width * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9))), 0.75);
    if (jag && i % 2) w *= 1 - jag;
    if (i === n) w = 0.015;
    const lift = w * fold;
    P.push([add(add(p, side, -w), up, lift), p, add(add(p, side, w), up, lift)]);
  }
  const edge = mix(col, C.plum, 0.08);
  surf(m, P, (r, s) => { const t = r / n, c0 = mix(col, tip, t * t); return s === 1 ? mix(c0, W, 0.2) : mix(c0, edge, 0.35); }, { two });
}

/** a broad leaf with notches, like a split jungle leaf. O: where the stalk meets it, A: toward its tip, U: its upward face */
export function splitLeaf(m, O, A, U, len, col, d, { droop = 0.45, seed = 0 } = {}) {
  const f = norm(A), side = norm(cross(f, norm(U))), up = norm(cross(side, f)), n = S(d, 26, 11, 8), rings = d === 0 ? [0, 0.5, 1] : [0, 1];
  const notch = [0.95, 1.5, 2.15];
  const outline = (th) => {
    let k = 0.52 + 0.1 * Math.cos(th) + 0.05 * Math.cos(2 * th);
    if (d < 2) for (const [i, q] of notch.entries()) { const off = Math.abs(Math.atan2(Math.sin(th), Math.cos(th))) - q; k *= 1 - (0.42 - i * 0.04) * Math.exp(-((off / 0.11) ** 2)); }
    const back = Math.abs(Math.atan2(Math.sin(th - Math.PI), Math.cos(th - Math.PI)));
    k *= 1 - 0.45 * Math.exp(-((back / 0.3) ** 2)); // the heart-shaped dip where the stalk goes in
    k *= 1 + 0.18 * Math.exp(-((Math.atan2(Math.sin(th), Math.cos(th)) / 0.35) ** 2)); // and a tip
    return k * len;
  };
  const P = rings.map((t) => Array.from({ length: n + 1 }, (_, s) => {
    const th = (s / n) * TAU + Math.PI, r = outline(th) * t, x = 0.46 * len + Math.cos(th) * r, y = Math.sin(th) * r * 0.92;
    const u = x / len, sag = -droop * len * u * u * 0.55 + Math.abs(y) * Math.abs(y) / len * -0.3 + (t === 0 ? 0.03 : 0) + Math.sin(th * 3 + seed) * 0.02 * t;
    return add(add(add(O, f, x), side, y), up, sag);
  }));
  surf(m, P, (r, s) => (r === 0 ? mix(col, W, 0.22) : mix(col, r === rings.length - 1 ? LEAF[0] : col, 0.3)));
  if (d === 0) { // the midrib and a few veins
    m.color(mix(col, LIME, 0.7));
    const at = (u, y) => add(add(add(O, f, u * len), side, y * len), up, -droop * len * u * u * 0.55 - y * y * len * 0.3 + 0.045);
    m.tube([at(0, 0), at(0.35, 0), at(0.7, 0), at(1.0, 0)], len * 0.022, 4, len * 0.006);
    for (const k of [-1, 1]) for (const u of [0.3]) m.tube([at(u, 0), at(u + 0.09, k * 0.12), at(u + 0.2, k * 0.24)], len * 0.012, 3, len * 0.003);
  }
}
