// What moves high above: balloons, the sky whale, the Moonboat, sails, planets, buds, cloud lambs and the moon rabbit.
// Unless a Skeleton is given, every bone's own middle is at 0, 0, 0: the game writes its matrix (see bone() in sky.js).
import { TAU } from '../core/math.js';
import { C, hex, mix } from '../brand.js';
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';
import { Skeleton } from '../actors/rig.js';
import { rbox, bowShape } from '../world/props.js';
import { MILL, PINWHEELS, MOONFLOWER, SWING } from '../world/sky-places.js';

const W = C.white, INK = hex('#3A1F33'), M = { cloth: 0, skin: 1, gloss: 5, glow: 6, plush: 8 };
export const RAIN = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const maker = (q) => { const m = new MeshBuilder(1), n = (a) => Math.max(3, Math.round(a * (q < 1 ? 0.55 : 1))); return { m, n, hi: q === 1, use: (mat, bone, col) => { m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }); m.color(col); return m; } }; };

// ---------------------------------------------------------------- hot-air balloons: one bone
export const BALLOON = { seats: 6, floor: 0.35, seatR: 1.12, sit: 1.2 };
/** cols: the gores, in turn */
export const buildBalloon = (cols, big = true) => (q) => {
  const { m, n, use, hi } = maker(q), G = 12, rows = hi ? 13 : 7, cs = hi ? 4 : 2, y0 = 5.2, H = 9.6, prof = (t) => 4.5 * Math.pow(Math.sin(Math.min(1, 0.13 + t * 0.87) * Math.PI * 0.5 + (t > 0.62 ? 0 : 0)), 0.9) * Math.sqrt(Math.max(0, 1 - ((t - 0.62) / (t > 0.62 ? 0.385 : 1.12)) ** 2));
  for (let g = 0; g < G; g++) { // each gore is its own puffed strip, so the colours stay crisp
    use(M.cloth, 0, cols[g % cols.length]); const base = m.count;
    for (let r = 0; r <= rows; r++) for (let s = 0; s <= cs; s++) { const t = r / rows, u = s / cs, a = (g + u) / G * TAU, R = prof(t) * (1 + 0.045 * Math.sin(u * Math.PI)), e = 0.02, dr = (prof(Math.min(1, t + e)) - prof(Math.max(0, t - e))) / ((Math.min(1, t + e) - Math.max(0, t - e)) * H), k = 1 / Math.hypot(1, dr), b = a + (u - 0.5) * 0.35, band = t > 0.44 && t < 0.56; m.v(Math.sin(a) * R, y0 + t * H, Math.cos(a) * R, Math.sin(b) * k, -dr * k, Math.cos(b) * k, 0, 0, band ? C.cream : undefined); }
    for (let r = 0; r < rows; r++) for (let s = 0; s < cs; s++) { const a = base + r * (cs + 1) + s, b = a + cs + 1; m.tri(a, a + 1, b); m.tri(a + 1, b + 1, b); }
  }
  for (let k = 0; k < G; k++) { const a = (k + 0.5) / G * TAU, r = prof(0.5) * 1.05; m.push(Math.sin(a) * r, y0 + H * 0.5, Math.cos(a) * r, a); use(M.gloss, 0, k & 1 ? C.rose : C.gold); if (hi) m.extrude(k & 1 ? heartOutline(0.5, 14) : starOutline(0.5, 0.25), 0.1); m.pop(); }
  use(M.gloss, 0, C.gold).torus(0, y0 + 0.03, 0, prof(0), 0.12, n(24), n(6), 0, TAU, 'y'); m.ball(0, y0 + H + 0.05, 0, 0.42, 0.3, 0.42, n(12), n(7));
  if (hi) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, r = prof(0.16); use(M.cloth, 0, k & 1 ? W : C.blush).ball(Math.sin(a) * r, y0 + 0.16 * H, Math.cos(a) * r, 0.42, 0.34, 0.3, 8, 6); }
  // ropes, a kind little flame, and a basket with a cushioned bench all round
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; use(M.cloth, 0, C.cream).tube([[Math.sin(a) * 1.62, 1.3, Math.cos(a) * 1.62], [Math.sin(a) * prof(0) * 0.97, y0, Math.cos(a) * prof(0) * 0.97]], 0.045, 4); }
  use(M.gloss, 0, C.gold).lathe(0, 3.7, 0, [[0, 0.18], [0.3, 0.42], [0.34, 0.05]], n(12)); use(M.glow, 0, C.butter).ball(0, 4.45, 0, 0.26, 0.55, 0.26, n(10), n(8));
  const wick = hex('#E9B98C'), dark = hex('#CF9574'); use(M.cloth, 0, wick).lathe(0, 0, 0, [[0, 1.25], [0.2, 1.45], [1.35, 1.75], [1.37, 1.6], [0.36, 1.35], [0.35, 0.05]], n(28)); for (const y of hi ? [0.35, 0.65, 0.95] : [0.65]) use(M.cloth, 0, dark).torus(0, y, 0, 1.49 + (y - 0.2) * 0.26, 0.05, n(28), 4, 0, TAU, 'y'); use(M.cloth, 0, C.rose).torus(0, 1.36, 0, 1.68, 0.13, n(28), n(7), 0, TAU, 'y');
  if (big && hi) { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; use(M.cloth, 0, RAIN[k]).ball(Math.sin(a) * 1.05, 0.62, Math.cos(a) * 1.05, 0.38, 0.13, 0.36, 10, 6); } }
  if (hi) for (let k = 0; k < 4; k++) { const a = (k + 0.5) / 4 * TAU; m.push(Math.sin(a) * 1.75, 0.85, Math.cos(a) * 1.75, a); bowShape(use(M.cloth, 0, W) && m, 0, 0, 0, 0.36, RAIN[k + 1], 1); m.pop(); }
  return m.packRigged();
};

// ---------------------------------------------------------------- the sky whale, 24 m from nose to fluke. She looks along +z
export const WH = { body: 0, tailA: 1, tailB: 2, finL: 3, finR: 4, lids: 5 };
export const WHALE = new Skeleton([['body', -1, 0, 0, 0], ['tailA', 0, 0, 0.3, -5], ['tailB', 1, 0, 1.0, -9.4], ['finL', 0, 3.4, -1.4, 3.2], ['finR', 0, -3.4, -1.4, 3.2], ['lids', 0, 0, 0, 0]]);
export const WHALE_SEATS = [[0, 4.32, 4.4], [0.95, 4.42, 2.1], [-0.95, 4.42, 2.1], [0.95, 4.3, -0.5], [-0.95, 4.3, -0.5], [0, 4.0, -2.8]];
export function buildWhale(q = 1) {
  const { m, n, use, hi } = maker(q), blue = hex('#86B8FF'), top = hex('#8F9BF7'), cream = hex('#FFF3EA'), B = (col, bone = 0, melt = 1.4) => ({ col, bone, melt });
  use(M.plush, 0, blue); skin(m, [ball(0, 0.1, 4.6, 4.05, 3.55, 5.2, B(blue)), ball(0, 0.55, 0, 3.9, 3.35, 6, B(top)), ball(0, -1.15, 4, 3.45, 2.75, 5.6, B(cream)), limb([0, 0.3, -4.4], [0, 1.0, -9.4], 2.55, 1.15, B(blue, 1)), limb([0, 1.0, -9.2], [0, 1.7, -12.4], 1.15, 0.6, B(top, 2)),
    ...[1, -1].flatMap((s) => [limb([s * 0.3, 1.7, -12.3], [s * 2.6, 2.15, -14.2], 0.62, 0.62, B(top, 2, 0.7)), limb([s * 2.4, 2.15, -14.1], [s * 4.2, 2.45, -14.3], 0.6, 0.2, B(top, 2, 0.7)), limb([s * 3.1, -1.4, 3.4], [s * 5.6, -2.5, 1.6], 0.95, 0.72, B(blue, s > 0 ? 3 : 4, 0.8)), limb([s * 5.4, -2.45, 1.7], [s * 7.4, -2.9, -0.6], 0.72, 0.22, B(top, s > 0 ? 3 : 4, 0.8))]),
    ...[1, -1].map((s) => patch(s * 3.35, 0.15, 7.0, 0.95, 0.6, 0.95, hex('#FFB6CF')))], { cell: hi ? 0.5 : 0.9, melt: 1.2, shade: 0.18 });
  if (hi) for (let k = -3; k <= 3; k++) use(M.cloth, 0, hex('#F3CFDC')).tube(Array.from({ length: 6 }, (_, i) => { const z = 8.4 - i * 1.7, x = k * 0.72 * (1 - 0.35 * ((z - 4) / 5) ** 2), h = Math.max(0, 1 - ((z - 4) / 5.6) ** 2 - (x / 3.45) ** 2); return [x, -1.15 - 2.75 * Math.sqrt(h) - 0.03, z]; }), 0.055, 4);
  for (const s of [1, -1]) { // big kind eyes, and a smile
    use(M.gloss, 0, INK).ball(s * 3.42, 1.05, 6.55, 0.36, 0.62, 0.55, n(14), n(10)); use(M.glow, 0, W).ball(s * 3.68, 1.34, 6.78, 0.13, 0.2, 0.17, n(8), n(6)); m.ball(s * 3.73, 0.8, 6.5, 0.07, 0.1, 0.09, 6, 4);
    use(M.cloth, 0, INK).tube([[s * 3.2, 2.0, 6.9], [s * 3.32, 2.08, 6.5], [s * 3.4, 1.96, 6.1]], 0.07, 5);
  }
  use(M.cloth, 0, hex('#7A5BA8')).tube(Array.from({ length: n(15) }, (_, k, L) => k).map((k) => { const t = k / (n(15) - 1) * 2 - 1, a = t * 1.12; return [Math.sin(a) * 3.93, -0.72 + 0.62 * t * t, 4.6 + Math.cos(a) * 5.08 * 0.985]; }), 0.085, 5);
  // star freckles that glow, a blanket of clouds with cushions, a garland, and a lantern that lights the way
  for (let k = 0; k < (hi ? 22 : 8); k++) { const s = k & 1 ? 1 : -1, z = 5.5 - (k >> 1) * 0.95, a = 0.95 + 0.28 * Math.sin(k * 2.3), g = Math.sqrt(Math.max(0, 1 - (z / 6.0) ** 2)); if (g < 0.25) continue; use(M.glow, 0, k % 3 ? C.butter : W).ball(s * Math.sin(a) * 3.92 * g, 0.55 + Math.cos(a) * 3.38 * g, z, 0.13 + 0.05 * (k % 3), 0.13 + 0.05 * (k % 3), 0.13, 6, 5); }
  use(M.cloth, 0, W); skin(m, [ball(0, 3.35, 3.9, 1.9, 0.62, 1.7), ball(0, 3.48, 1.6, 2.15, 0.62, 1.9), ball(0, 3.4, -0.9, 2.1, 0.62, 1.8), ball(0, 3.05, -3, 1.7, 0.62, 1.5)], { cell: hi ? 0.36 : 0.7, melt: 0.6, shade: 0.12 });
  for (const [k, [x, y, z]] of WHALE_SEATS.entries()) use(M.plush, 0, RAIN[k]).ball(x, y - 0.42, z, 0.55, 0.2, 0.55, n(14), n(7));
  for (let k = 0; k < n(26); k++) { const a = (k / (n(26) - 1) * 2 - 1) * 1.35; use(M.cloth, 0, RAIN[k % 6]).ball(Math.sin(a) * 4.02, 0.4 + Math.cos(a) * 3.55, 6.0, 0.3, 0.3, 0.3, hi ? 8 : 5, hi ? 6 : 4); }
  use(M.gloss, 0, C.gold).tube([[0, 3.3, 6.6], [0, 5.2, 7.2], [0, 5.9, 8.3], [0, 5.6, 9]], 0.1, n(7)); use(M.glow, 0, C.butter).extrude(starOutline(0.62, 0.3), 0.3, 0, 4.9, 9.05);
  return m.packRigged();
}

// ---------------------------------------------------------------- the Moonboat: a crescent with two sails and slow feather wings
export const BOAT = new Skeleton([['hull', -1, 0, 0, 0], ['sailA', 0, 0, 1, 1.4], ['sailB', 0, 0, 1, -2.4], ['wingL', 0, 1.6, 0.6, 0], ['wingR', 0, -1.6, 0.6, 0], ['star', 0, 0, 5.1, 6.9]]);
export const BOAT_SEATS = [[0.62, 1.42, 3.1], [-0.62, 1.42, 3.1], [0.78, 1.42, 0.1], [-0.78, 1.42, 0.1], [0.55, 1.42, -3.7], [-0.55, 1.42, -3.7]];
export function buildBoat(q = 1) {
  const { m, n, use, hi } = maker(q), rows = hi ? 22 : 11, cs = hi ? 14 : 8, L = 6.6;
  const at = (t) => { const z = (t * 2 - 1) * L, e = Math.abs(t * 2 - 1); return { z, w: 1.95 * Math.sqrt(Math.max(0, 1 - e ** 2.6)) + 0.04, low: -0.75 + 3.4 * e ** 3, rim: 1.05 + 3.3 * e ** 3.2 }; };
  for (const inn of [false, true]) { const base = m.count, P = []; for (let r = 0; r <= rows; r++) for (let s = 0; s <= cs; s++) { const o = at(r / rows), a = (s / cs - 0.5) * Math.PI, k = inn ? 0.9 : 1, y = o.rim - (o.rim - o.low) * Math.cos(a) * (inn ? 0.52 : 1); P.push([Math.sin(a) * o.w * k, y, o.z * (inn ? 0.97 : 1)]); }
    for (let r = 0; r <= rows; r++) for (let s = 0; s <= cs; s++) { const g = (a, b) => P[Math.min(rows, Math.max(0, a)) * (cs + 1) + Math.min(cs, Math.max(0, b))], d1 = g(r, s + 1).map((v, i) => v - g(r, s - 1)[i]), d2 = g(r + 1, s).map((v, i) => v - g(r - 1, s)[i]); let N = [d2[1] * d1[2] - d2[2] * d1[1], d2[2] * d1[0] - d2[0] * d1[2], d2[0] * d1[1] - d2[1] * d1[0]]; const l = Math.hypot(...N) || 1; N = N.map((v) => v / l * (inn ? -1 : 1)); const u = s / cs, stripe = Math.abs(u - 0.5) > 0.3; use(inn ? M.cloth : M.gloss, 0, inn ? hex('#FFDCC6') : stripe ? hex('#FFE59A') : hex('#FFCB6B')); m.v(...g(r, s), ...N); }
    for (let r = 0; r < rows; r++) for (let s = 0; s < cs; s++) { const a = base + r * (cs + 1) + s, b = a + cs + 1; if (inn) { m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); } else { m.tri(a, a + 1, b); m.tri(a + 1, b + 1, b); } } }
  for (const s of [1, -1]) use(M.gloss, 0, C.rose).tube(Array.from({ length: n(18) }, (_, k) => { const o = at(k / (n(18) - 1)); return [s * o.w * 0.97, o.rim + 0.02, o.z * 0.99]; }), 0.13, n(7));
  use(M.cloth, 0, hex('#F6BFA8')); rbox(m, 0, 0.2, -0.2, 2.9, 0.12, 8.6, { seg: n(20), bevel: 0.04 }); for (const [z, w, c] of [[3.1, 2.5, C.blush], [0.1, 3.1, C.sky], [-3.7, 2.3, C.lilac]]) { use(M.plush, 0, c); rbox(m, 0, 0.3, z, w, 0.46, 0.85, { seg: n(18), bevel: 0.18 }); rbox(m, 0, 0.6, z - 0.42, w, 0.72, 0.22, { seg: n(16), bevel: 0.1 }); }
  for (const [b, z, h, r, c1, c2] of [[1, 1.4, 6.4, 2.35, W, C.blush], [2, -2.4, 5.2, 1.85, W, C.sky]]) { // round sails, puffed by the wind
    use(M.gloss, 0, C.gold).cyl(0, 0.2, z, 0.12, h + 1.3, n(8), 0.08); use(M.glow, 0, C.butter).ball(0, h + 1.65, z, 0.2, 0.2, 0.2, 8, 6);
    const S = hi ? 10 : 6, R = hi ? 9 : 6, base = m.count, cy = h - r + 0.7, pt = (i, j) => { const u = i / S * 2 - 1, v = j / R * 2 - 1, X = u * Math.sqrt(1 - v * v / 2), Y = v * Math.sqrt(1 - u * u / 2); return [X * r * 1.06, cy + Y * r, z + 0.2 + 0.75 * (1 - X * X - Y * Y)]; };
    for (const back of [false, true]) { const b0 = m.count; for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const p = pt(i, j), nx = (p[0]) / r * 0.62, ny = (p[1] - cy) / r * 0.62, l = Math.hypot(nx, ny, 1), s = back ? -1 : 1; use(M.cloth, b, (j / R * 6 | 0) & 1 ? c2 : c1); m.v(p[0], p[1], p[2] - (back ? 0.03 : 0), nx / l * s, ny / l * s, s / l); } for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = b0 + j * (S + 1) + i, d = a + S + 1; if (back) { m.tri(a, d, a + 1); m.tri(a + 1, d, d + 1); } else { m.tri(a, a + 1, d); m.tri(a + 1, d + 1, d); } } } void base;
    use(M.glow, b, b === 1 ? C.rose : C.gold); m.extrude(b === 1 ? heartOutline(0.75, n(18)) : starOutline(0.7, 0.34), 0.1, 0, cy, z + 1.0); use(M.gloss, b, C.gold); for (const y of [-0.98, 0.98]) m.tube([[-r * 0.72, cy + y * r * 0.98, z + 0.2], [r * 0.72, cy + y * r * 0.98, z + 0.2]], 0.07, 5);
  }
  for (const s of [1, -1]) for (let k = 0; k < 7; k++) { const t = k / 6; use(M.plush, s > 0 ? 3 : 4, mix(W, k & 1 ? C.lilac : C.blush, 0.25 + t * 0.25)).ball(s * (1.9 + t * 3.3), 0.75 + Math.sin(t * 2.4) * 0.65, 0.2 - t * 1.1, 0.72, 0.13, 1.5 - t * 0.75, n(12), n(6)); }
  use(M.gloss, 0, C.gold).tube([[0, 4.2, 6.4], [0, 5.3, 6.7], [0, 5.55, 7.1], [0, 5.35, 7.4]], 0.09, n(6)); use(M.glow, 5, C.butter).extrude(starOutline(0.55, 0.27), 0.28, 0, 4.75, 7.4);
  if (hi) for (const z of [-5.6, -4.8, 4.9, 5.7]) for (const s of [1, -1]) use(M.cloth, 0, z > 0 ? C.rose : C.mint).ball(s * at((z / L + 1) / 2).w * 0.95, at((z / L + 1) / 2).rim + 0.2, z, 0.24, 0.22, 0.24, 8, 6);
  return m.packRigged();
}

// ---------------------------------------------------------------- sails of the mill (bone 0), pinwheels (1..4), kites (5..7)
export function buildSails(q = 1) {
  const { m, n, use, hi } = maker(q), R = MILL.r;
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, c = Math.cos(a), s = Math.sin(a), P = (u, v, z) => [c * u - s * v, s * u + c * v, z], col = RAIN[k];
    use(M.cloth, 0, W).tube([P(0.3, 0, 0), P(R, 0, 0)], 0.16, n(7), 0.09);
    const nn = hi ? 8 : 4; for (let i = 0; i < nn; i++) { const u0 = 1.3 + (R - 1.5) * i / nn, u1 = 1.3 + (R - 1.5) * (i + 1) / nn, w = (u) => 0.75 + 1.25 * Math.sin((u - 1.1) / (R - 0.6) * 2.75), z = 0.22; use(M.cloth, 0, i & 1 ? mix(col, W, 0.5) : col); m.quad(P(u0, 0.1, 0.02), P(u1, 0.1, 0.02), P(u1, 0.1 + w(u1), z + 0.25), P(u0, 0.1 + w(u0), z + 0.25), true); } }
  use(M.gloss, 0, C.gold).ball(0, 0, 0.12, 0.75, 0.75, 0.42, n(20), n(12)); use(M.glow, 0, C.rose).extrude(heartOutline(0.42, n(18)), 0.2, 0, 0, 0.55);
  for (const [k, [, , , r]] of PINWHEELS.entries()) { const b = k + 1, cols = [RAIN[k], RAIN[(k + 2) % 6]]; // paper pinwheel: folded corners
    for (let f = 0; f < 8; f++) { const a = f / 8 * TAU, P = (t, u, z) => [Math.cos(a + t) * u, Math.sin(a + t) * u, z]; use(M.cloth, b, cols[f & 1]); m.tri3([0, 0, 0.02], P(0, r, 0.05), P(0.62, r * 0.78, 0.5), true); use(M.cloth, b, mix(cols[f & 1], W, 0.5)); m.tri3([0, 0, 0.3], P(0.62, r * 0.78, 0.5), P(0.25, r * 0.42, 0.62), true); }
    use(M.gloss, b, C.gold).ball(0, 0, 0.42, 0.3, 0.3, 0.24, n(12), n(8)); }
  for (let k = 0; k < 3; k++) { const b = 5 + k, c = RAIN[k * 2], d = RAIN[k * 2 + 1], z = 0; use(M.cloth, b, c); m.quad([0, -1.6, z], [1.1, 0.35, z + 0.2], [0, 1.3, z], [0, 0, 0.3], true); use(M.cloth, b, d); m.quad([0, 1.3, z], [-1.1, 0.35, z + 0.2], [0, -1.6, z], [0, 0, 0.3], true); use(M.gloss, b, W).tube([[0, 1.3, 0.02], [0, -1.6, 0.02]], 0.04, 4); for (let i = 0; i < 5; i++) { const y = -2 - i * 0.6, x = Math.sin(i * 1.1) * 0.35; use(M.cloth, b, RAIN[(i + k) % 6]).ball(x, y, 0, 0.26, 0.12, 0.08, 6, 4); } }
  return m.packRigged();
}
// ---------------------------------------------------------------- the orrery: sun 0, five planets 1..5, ring frames 6, 7. And shooting star 8
export const PLANETS = [[1.5, 0.3, 0.9, C.peach], [2.3, 0.42, 0.62, C.sky], [3.2, 0.5, 0.42, C.mint], [4.2, 0.72, 0.28, C.butter], [5.2, 0.55, 0.2, C.lilac]]; // reach, size, speed, colour
export function buildOrrery(q = 1) {
  const { m, n, use } = maker(q); use(M.glow, 0, C.butter).ball(0, 0, 0, 0.85, 0.85, 0.85, n(24), n(15)); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; use(M.glow, 0, C.gold).loft([{ p: [Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0], rx: 0.17, rz: 0.08 }, { p: [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0], rx: 0.01, rz: 0.01 }], 5); }
  for (const [k, [reach, r, , c]] of PLANETS.entries()) { const b = k + 1; use(M.gloss, b, c).ball(0, 0, 0, r, r, r, n(18), n(12), (h, x) => mix(mix(c, C.plum, 0.12), mix(c, W, 0.5), 0.5 + 0.5 * Math.sin(h * 7 + x * 2))); use(M.gloss, 6, C.gold).torus(0, -0.02 * k, 0, reach, 0.035, n(40), 4, 0, TAU, 'y'); if (k === 3) use(M.gloss, b, mix(C.rose, W, 0.4)).torus(0, 0, 0, r * 1.65, 0.1, n(28), 5, 0, TAU, 'y'); if (k === 1) use(M.gloss, b, W).ball(0.7, 0.2, 0, 0.13, 0.13, 0.13, 7, 5); }
  return m.packRigged();
}
// ---------------------------------------------------------------- the garden: buds 0..11 shut, 12..23 open; the Moonflower shut 24, open 25
const BUDCOL = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
export function buildBuds(q = 1) {
  const { m, n, use, hi } = maker(q); const petals = (b, N, r, rise, w, c, y, o) => { for (let k = 0; k < N; k++) { const a = k / N * TAU + o, s = Math.sin(a), t = Math.cos(a); use(M.plush, b, c).loft([{ p: [s * 0.12 * r, y, t * 0.12 * r], rx: w * 0.3, rz: 0.06 * r }, { p: [s * r * 0.55, y + rise * 0.35, t * r * 0.55], rx: w, rz: 0.07 * r, col: mix(c, W, 0.22) }, { p: [s * r, y + rise, t * r], rx: w * 0.3, rz: 0.04 * r, col: mix(c, W, 0.5) }], hi ? 7 : 5); } };
  for (let k = 0; k < 12; k++) { const c = BUDCOL[k % 6]; use(M.cloth, k, hex('#5FCBA6')).cyl(0, -0.2, 0, 0.12, 0.9, 5); use(M.plush, k, mix(c, W, 0.15)).lathe(0, 0.55, 0, [[0, 0.1], [0.25, 0.48], [0.6, 0.55], [1.05, 0.3], [1.35, 0.03]], n(14)); if (hi) for (let p = 0; p < 4; p++) { const a = p / 4 * TAU; use(M.cloth, k, hex('#7FDDB0')).loft([{ p: [Math.sin(a) * 0.1, 0.5, Math.cos(a) * 0.1], rx: 0.16, rz: 0.05 }, { p: [Math.sin(a) * 0.52, 0.85, Math.cos(a) * 0.52], rx: 0.2, rz: 0.04 }, { p: [Math.sin(a) * 0.5, 1.3, Math.cos(a) * 0.5], rx: 0.02, rz: 0.02 }], 5); }
    const b = 12 + k; use(M.cloth, b, hex('#5FCBA6')).cyl(0, -0.2, 0, 0.12, 1.2, 5); petals(b, 7, 1.35, 0.4, 0.42, c, 0.9, 0); if (hi) petals(b, 7, 0.95, 0.6, 0.32, mix(c, W, 0.35), 0.98, 0.45); use(M.glow, b, C.butter).ball(0, 1.12, 0, 0.34, 0.24, 0.34, n(12), n(7)); }
  use(M.plush, 24, hex('#D9C6FF')).lathe(0, -0.3, 0, [[0, 0.3], [0.7, 1.35], [1.8, 1.6], [3.2, 0.9], [4.2, 0.05]], n(26)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; use(M.plush, 24, mix(C.lilac, W, 0.2 + (k & 1) * 0.2)).loft([{ p: [Math.sin(a) * 0.4, 0, Math.cos(a) * 0.4], rx: 0.5, rz: 0.1 }, { p: [Math.sin(a) * 1.5, 1.4, Math.cos(a) * 1.5], rx: 0.75, rz: 0.12 }, { p: [Math.sin(a) * 0.7, 3.4, Math.cos(a) * 0.7], rx: 0.12, rz: 0.05 }], n(8)); }
  petals(25, 10, 5.2, 1.0, 1.35, C.lilac, 0, 0); petals(25, 10, 3.9, 1.9, 1.05, mix(C.blush, W, 0.2), 0.12, 0.31); petals(25, 8, 2.4, 2.1, 0.72, C.cream, 0.25, 0.1); use(M.glow, 25, C.butter).ball(0, 0.75, 0, 1.0, 0.7, 1.0, n(22), n(12)); if (hi) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; use(M.gloss, 25, C.gold).tube([[Math.sin(a) * 0.7, 0.9, Math.cos(a) * 0.7], [Math.sin(a) * 1.2, 2.1, Math.cos(a) * 1.2]], 0.05, 4); use(M.glow, 25, C.gold).ball(Math.sin(a) * 1.2, 2.2, Math.cos(a) * 1.2, 0.15, 0.15, 0.15, 6, 5); }
  return m.packRigged();
}
// ---------------------------------------------------------------- five cloud lambs, bones 0..4 (head 5..9)
export function buildLambs(q = 1) {
  const { m, n, use, hi } = maker(q); for (let k = 0; k < 5; k++) { const c = mix(RAIN[(k * 2 + 5) % 6], W, 0.72), h = 5 + k, L = [ball(0, 0.62, 0, 0.42, 0.36, 0.52, { col: c })]; for (let i = 0; i < 16; i++) { const y = 1 - (i + 0.5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.4; L.push(ball(Math.cos(a) * r * 0.36, 0.64 + y * 0.3, Math.sin(a) * r * 0.46, 0.17, 0.17, 0.17, { col: i & 1 ? c : W })); }
    use(M.plush, k, c); skin(m, L, { cell: hi ? 0.075 : 0.15, melt: 0.07, shade: 0.4 }); for (const [x, z] of [[0.2, 0.26], [-0.2, 0.26], [0.2, -0.26], [-0.2, -0.26]]) use(M.plush, k, hex('#FFE3DC')).cyl(x, 0, z, 0.075, 0.38, 7);
    use(M.plush, h, hex('#FFE9E2')); skin(m, [ball(0, 0, 0.16, 0.2, 0.2, 0.26), ...[1, -1].map((s) => limb([s * 0.14, 0.09, 0.02], [s * 0.42, 0.02, -0.02], 0.085, 0.05)), ball(0, 0.17, 0, 0.17, 0.12, 0.15, { col: c })], { cell: hi ? 0.05 : 0.1, melt: 0.05, shade: 0.2 }); for (const s of [1, -1]) { use(M.gloss, h, INK).ball(s * 0.125, 0.05, 0.345, 0.034, 0.045, 0.025, 7, 5); use(M.plush, h, hex('#FFB3C8')).ball(s * 0.15, -0.045, 0.33, 0.035, 0.022, 0.02, 6, 4); } use(M.plush, h, hex('#FF8FB2')).ball(0, -0.01, 0.415, 0.03, 0.02, 0.016, 6, 4); use(M.gloss, h, C.gold).ball(0, -0.22, 0.12, 0.06, 0.07, 0.06, 8, 6); }
  return m.packRigged();
}
// ---------------------------------------------------------------- the moon rabbit: body 0, head 1, ears 2 3, arms 4 5. And the star swing, 6
export function buildRabbit(q = 1) {
  const { m, n, use, hi } = maker(q), fur = hex('#FFF7F0'), pink = hex('#FFC1D4'), cell = hi ? 0.07 : 0.14;
  use(M.plush, 0, fur); skin(m, [ball(0, 0.62, 0, 0.44, 0.55, 0.4), ball(0, 0.6, 0.2, 0.3, 0.36, 0.26, { col: hex('#FFEBD9') }), ...[1, -1].map((s) => limb([s * 0.2, 0.12, 0], [s * 0.22, 0.1, 0.34], 0.15, 0.13)), ball(0, 0.45, -0.42, 0.17, 0.17, 0.17, { col: W })], { cell, melt: 0.09, shade: 0.25 });
  use(M.cloth, 0, C.lilac).torus(0, 1.08, 0, 0.27, 0.1, n(18), n(7), 0, TAU, 'y'); m.push(0, 1.0, 0.33); bowShape(use(M.cloth, 0, C.rose), 0, 0, 0, 0.26, C.rose, 1); m.pop();
  use(M.plush, 1, fur); skin(m, [ball(0, 0.3, 0.02, 0.42, 0.37, 0.37), ball(0, 0.2, 0.28, 0.2, 0.15, 0.14, { col: W }), ...[1, -1].map((s) => patch(s * 0.29, 0.18, 0.24, 0.1, 0.07, 0.1, pink))], { cell, melt: 0.08, shade: 0.2 }); for (const s of [1, -1]) { use(M.gloss, 1, INK).ball(s * 0.17, 0.34, 0.34, 0.055, 0.08, 0.04, 9, 7); use(M.glow, 1, W).ball(s * 0.185, 0.37, 0.373, 0.02, 0.026, 0.014, 6, 4); } use(M.gloss, 1, hex('#FF7FA0')).ball(0, 0.26, 0.425, 0.04, 0.028, 0.022, 7, 5);
  for (const s of [1, -1]) { use(M.plush, s > 0 ? 2 : 3, fur); skin(m, [ball(0, 0.38, 0, 0.12, 0.44, 0.08), patch(0, 0.4, 0.07, 0.07, 0.32, 0.06, pink)], { cell: cell * 0.8, melt: 0.03, shade: 0.1 }); use(M.plush, s > 0 ? 4 : 5, fur); skin(m, [limb([0, 0, 0], [s * 0.1, -0.36, 0.1], 0.11, 0.12)], { cell, melt: 0.03 }); }
  // the swing hangs from its own middle at 0, 0, 0, seat SWING.top - SWING.seat below
  const l = SWING.top - SWING.seat, w = 2.6; for (const s of [1, -1]) { use(M.cloth, 6, W).tube([[s * w * 0.35, 0, 0], [s * w, -l + 0.2, 0]], 0.06, 5); for (let k = 1; k < (hi ? 11 : 6); k++) { const u = k / (hi ? 11 : 6); use(M.glow, 6, RAIN[k % 6]).ball(s * w * (0.35 + 0.65 * u), -l * u, 0, 0.15, 0.15, 0.15, 7, 5); } }
  use(M.gloss, 6, hex('#FFDC7A')).tube([[-w - 0.4, -l + 0.75, 0], [-w * 0.6, -l + 0.12, 0], [0, -l - 0.05, 0], [w * 0.6, -l + 0.12, 0], [w + 0.4, -l + 0.75, 0]], 0.26, n(12)); use(M.plush, 6, C.blush); rbox(m, 0, -l - 0.05, 0, w * 1.75, 0.3, 0.95, { seg: n(20), bevel: 0.12 });
  return m.packRigged();
}
export { MOONFLOWER };
