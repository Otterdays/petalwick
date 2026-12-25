// How things high above are made: soft clouds, floating land with hanging rock, water that pours into nothing, trees.
// Everything is drawn a little lit from inside, because the Bloom Map only knows the ground far below:
// a place in the sky is always awake.
import { TAU, noise, smooth } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { skin, ball, limb } from '../gfx/skin.js';

export const W = C.white, GLOW = 0.44;
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const KEEP = 0.03; // a trace of the ground flag: floors never melt away in front of the camera
export const TONE = {
  grass: hex('#8FE6B4'), grass2: hex('#B9F2B0'), moss: hex('#5FCBA6'), path: hex('#FFE9D2'), soil: hex('#F2B79F'), soil2: hex('#D98FA6'),
  rock: hex('#C6B2EC'), rockLow: hex('#8A72CE'), rockTip: hex('#6E63C4'), cloud: hex('#F4EAF7'), cloudLow: hex('#CDBBF4'), cloudWarm: hex('#F8CFE2'),
  water: hex('#7FDCF4'), foam: hex('#F2FDFF'), bark: hex('#A9727E'), pearl: hex('#FFF1FA'), glass: hex('#FFF1C4'), night: hex('#4B4FB4'), night2: hex('#2F2F86'),
};

/** a prop that is always awake: every colour glows at least a little, and is a little lighter, for the shade is deep up here */
export const sky = (o) => ({ shadows: [], solids: [], ...o, build(m, d, v) {
  const plain = m.color; m.color = function (c, e = 0) { return plain.call(this, o.raw ? c : mix(c, W, 0.2), Math.max(e, GLOW)); };
  m.ao = null; m.set({ gloss: 0, sparkle: 0, sway: 0, ground: 0 }); m.color(W); o.build(m, d, v); delete m.color; m.set({ gloss: 0, sparkle: 0, sway: 0, ground: 0 });
} });
/** somewhere to stand that never blocks from below: its bottom is above its top, so walls and cameras ignore it */
export const floor = (x, z, r, y, more) => ({ x, z, r, y0: y + 3, y1: y, platform: 1, ...more });
export const deck = (x, z, hx, hz, y, ry = 0) => ({ x, z, hx, hz, ry, y0: y + 3, y1: y, platform: 1 });

/** recolour everything drawn since vertex v0: f(height in local metres, how much it faces up, old colour, x, z) */
export function tone(m, v0, f) {
  const t = m.m || { x: 0, y: 0, z: 0, s: 1 };
  for (let k = v0; k < m.count; k++) { const c = f((m.p[k * 3 + 1] - t.y) / t.s, m.n[k * 3 + 1], [m.c[k * 4], m.c[k * 4 + 1], m.c[k * 4 + 2]], m.p[k * 3] - t.x, m.p[k * 3 + 2] - t.z); m.c[k * 4] = c[0]; m.c[k * 4 + 1] = c[1]; m.c[k * 4 + 2] = c[2]; }
}
/** one soft cloud from many balls [x, y, z, r, squash]: no seams, lit from above, lilac below */
export function cloud(m, d, list, { cell = 1, top = TONE.cloud, warm = TONE.cloudWarm, low = TONE.cloudLow, melt = 0.5, cap = null } = {}) {
  const v0 = m.count, big = Math.max(...list.map((q) => q[3]));
  const L = d === 2 ? list.filter((q) => q[3] > big * 0.45) : list;
  skin(m, L.map(([x, y, z, r, s = 0.8]) => ball(x, y, z, r, r * s, r)), { cell: cell * S(d, 1.18, 2.05, 3.2), melt: big * melt * 0.6, shade: S(d, 0.16, 0.12, 0) }); if (cap !== null) under(m, v0, cap);
  tone(m, v0, (y, n, c) => { const k = c[0]; const q = n > 0 ? mix(warm, top, smooth(0, 0.7, n)) : mix(warm, low, smooth(0, 0.9, -n)); return q.map((a) => a * (0.86 + 0.14 * k)); });
}
/** nothing drawn since v0 may stick up through the floor */
function under(m, v0, cap) { const t = m.m || { y: 0, s: 1 }, top = t.y + cap * t.s; for (let k = v0; k < m.count; k++) if (m.p[k * 3 + 1] > top) m.p[k * 3 + 1] = top; }

/**
 * a surface from rows of points going outward and down; every row has the same number of points, and closes.
 * at(row, angle, k) -> [x, y, z, colour]
 */
export function web(m, rows, seg, at) {
  const base = m.count, P = [], w = seg + 1;
  for (let r = 0; r < rows; r++) for (let s = 0; s <= seg; s++) P.push(at(r, s === seg ? 0 : (s / seg) * TAU, s === seg ? 0 : s));
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  for (let r = 0; r < rows; r++) for (let s = 0; s <= seg; s++) {
    const du = sub(P[r * w + (s + 1) % seg], P[r * w + (s - 1 + seg) % seg]), dv = sub(P[Math.min(rows - 1, r + 1) * w + s], P[Math.max(0, r - 1) * w + s]);
    let n = [dv[1] * du[2] - dv[2] * du[1], dv[2] * du[0] - dv[0] * du[2], dv[0] * du[1] - dv[1] * du[0]]; const l = Math.hypot(...n);
    n = l > 1e-7 ? n.map((v) => v / l) : [0, 1, 0]; const p = P[r * w + s]; m.v(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, p[3]);
  }
  for (let r = 0; r < rows - 1; r++) for (let s = 0; s < seg; s++) { const a = base + r * w + s, b = a + w; if (r > 0) m.tri(a, b, a + 1); else if (Math.hypot(P[0][0] - P[1][0], P[0][2] - P[1][2]) > 0.01) m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); }
}

const bump = (h, x, z) => h.h * (1 - smooth(h.flat ?? 0.25, 1, Math.hypot(x - h.x, z - h.z) / h.r));
export const heightOf = (hills) => (x, z) => { let y = 0; for (const h of hills) y += bump(h, x, z); return y; };
/** what a child stands on: the flat, and soft little steps up each hill */
export function landSolids(r, hills = []) {
  const out = [floor(0, 0, r, 0)];
  for (const h of hills) { const n = Math.ceil(h.h / 0.24); for (let k = 1; k <= n; k++) { // where the hill passes this height
    const y = h.h * (k - 0.5) / n; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const q = (lo + hi) / 2; if (1 - smooth(h.flat ?? 0.25, 1, q) > y / h.h) lo = q; else hi = q; }
    out.push(floor(h.x, h.z, h.r * lo, h.h * k / n)); } }
  return out;
}
/** a floating isle: rolling top, a rim that turns under, a band of earth and rock hanging below in long drops */
export function land(m, d, { r, hills = [], depth = r * 1.05, seed = 1, paint = null, grass = TONE.grass, light = TONE.grass2, drops = 7, vines = true, crystals = [C.lilac, C.rose, C.sky], edge = null, fine = 1 }) {
  const seg = S(d, fine < 1 ? 26 : 44, fine < 1 ? 14 : 26, fine < 1 ? 9 : 13), hgt = heightOf(hills), inner = S(d, fine < 1 ? 3 : 8, fine < 1 ? 2 : 4, fine < 1 ? 1 : 3), rim = S(d, 6, 4, 3);
  const wob = (a) => (r / 24) * (1.1 + 0.55 * Math.sin(a * 5 + seed) + 0.4 * Math.sin(a * 9 + seed * 2)), sink = [[0, 0], [1, -0.35], [0.95, -1.15], [0.1, -1.7], [-0.5, -3], [-1.7, -5.2]], pick = S(d, [0, 1, 2, 3, 4, 5], [0, 2, 3, 5], [0, 2, 5]);
  const col = (x, z, y) => { const n = noise(x * 0.16 + seed * 7, z * 0.16 + 3) * 0.7 + noise(x * 0.5, z * 0.5 + seed) * 0.3, g = mix(mix(TONE.moss, grass, smooth(0.1, 0.5, n)), light, smooth(0.45, 0.85, n) * 0.8 + Math.min(0.2, y * 0.04)); return paint ? paint(x, z, g, y) : g; };
  m.set({ ground: KEEP }); web(m, inner + rim, seg, (k, a) => {
    if (k < inner) { const q = (k / inner) ** 0.85 * r, x = Math.sin(a) * q, z = Math.cos(a) * q, y = hgt(x, z); return [x, y, z, col(x, z, y)]; }
    const i = pick[k - inner], [o, y] = sink[i], w = wob(a), q = r + w * (i < 3 ? o : o > 0 ? o : 0) + (o < 0 ? o * r / 24 : 0), x = Math.sin(a) * q, z = Math.cos(a) * q, sway = i > 2 ? 0.35 * Math.sin(a * 7 + seed) : 0;
    return [x, y * (r / 24) + sway, z, i < 3 ? mix(edge || col(x, z, 0), W, i === 1 ? 0.12 : 0) : i === 3 ? TONE.soil : i === 4 ? TONE.soil2 : mix(TONE.rock, TONE.soil2, 0.3)];
  });
  m.set({ ground: 0 }); const v0 = m.count, sc = r / 24, shapes = [ball(0, -5.4 * sc, 0, r * 0.93, 4.2 * sc, r * 0.93), limb([0, -r * 0.62, 0], [r * 0.12, -depth, r * 0.08], r * 0.46, r * 0.035)];
  for (let k = 0; k < drops; k++) { const a = (k / drops) * TAU + seed, q = r * (0.45 + 0.22 * noise(k * 3.1, seed)), long = depth * (0.42 + 0.4 * noise(k * 1.7 + 9, seed * 3)), x = Math.sin(a) * q, z = Math.cos(a) * q; shapes.push(limb([x, -8.5 * sc, z], [x * 0.86, -long, z * 0.86], r * 0.25, r * 0.03)); }
  skin(m, shapes, { cell: r * S(d, 0.12, 0.2, 0.3) / (fine < 1 ? 0.72 : 1), melt: r * 0.13, shade: 0.3 }); under(m, v0, -1.6 * sc);
  tone(m, v0, (y, n, c) => { const t = smooth(-4 * sc, -depth * 0.95, y), k = 0.78 + 0.22 * c[0], b = 0.5 + 0.5 * Math.sin(y * 1.1 / sc + 2 * noise(y, seed)); return mix(mix(mix(TONE.rock, TONE.soil2, 0.25 * (1 - t)), TONE.rockLow, smooth(0, 0.5, t)), TONE.rockTip, smooth(0.5, 1, t)).map((v) => v * k * (0.93 + 0.09 * b)); });
  if (d < 2) { m.set({ gloss: 1, sparkle: 0.8 }); for (let k = 0; k < drops; k++) { // crystals grow where the rock is oldest
    const a = (k / drops) * TAU + seed + 0.45, q = r * 0.5, y = -(8 + 5 * noise(k, seed)) * sc, x = Math.sin(a) * q, z = Math.cos(a) * q; crystal(m, d, x, y, z, 1.0 * sc, 5.2 * sc, crystals[k % crystals.length], Math.sin(a) * 0.35, Math.cos(a) * 0.35, -1); } m.set({ gloss: 0, sparkle: 0 }); }
  if (vines && d < 2) for (let k = 0; k < S(d, 9, 5) * fine; k++) { const a = k * 2.399 + seed, q = r + wob(a) * 0.7, x = Math.sin(a) * q, z = Math.cos(a) * q, l = (2.5 + 4.5 * noise(k * 2.2, seed)) * sc; vine(m, d, x, -0.8 * sc, z, l, k); }
}
export function vine(m, d, x, y, z, l, k) {
  const n = S(d, 4, 2, 2), pts = Array.from({ length: n + 1 }, (_, q) => [x + Math.sin(q * 1.3 + k) * 0.16 * q, y - l * q / n, z + Math.cos(q * 1.1 + k) * 0.16 * q]);
  m.set({ sway: 0.5 }).color(TONE.moss).tube(pts, 0.1, S(d, 4, 3), 0.04);
  for (let q = 1; q <= n; q++) m.color(q === n ? RAINBOW[k % 6] : TONE.grass, q === n ? 0.6 : 0).ball(...pts[q], 0.3, 0.22, 0.3, S(d, 6, 5), S(d, 4, 3));
  m.set({ sway: 0 });
}
/** a six-sided crystal from x, y, z leaning by (lx, lz); up = 1 or -1 */
export function crystal(m, d, x, y, z, r, h, col, lx = 0, lz = 0, up = 1) {
  const P = (t) => [x + lx * h * t, y + up * h * t, z + lz * h * t], hi = mix(col, W, 0.55);
  const rings = [{ p: P(0), rx: r * 0.75, col: mix(col, C.plum, 0.12) }, { p: P(0.62), rx: r, col }, { p: P(1), rx: 0.02, col: hi }];
  m.color(col, 0.62).loft(rings, S(d, 6, 6, 4), { capA: false, capB: false });
}
export function crystals(m, d, x, z, s, cols, y = 0) {
  m.set({ gloss: 1, sparkle: 0.7 }); const n = S(d, 6, 4, 2);
  for (let k = 0; k < n; k++) { const a = k * 2.2, q = k ? s * 0.55 : 0, h = s * (k ? 1.1 + 0.8 * ((k * 0.37) % 1) : 2.7); crystal(m, d, x + Math.sin(a) * q, y - 0.3, z + Math.cos(a) * q, s * (k ? 0.24 : 0.42), h, cols[k % cols.length], Math.sin(a) * 0.32 * (k ? 1 : 0), Math.cos(a) * 0.32 * (k ? 1 : 0)); }
  m.set({ gloss: 0, sparkle: 0 });
}
/** a two-sided quad lit as if it looked at the sky: water has no dark side */
export const lit = (m, q) => { const v = q.map((p) => m.v(p[0], p[1], p[2], 0, 0.95, 0.3)); m.quadI(...v); m.quadI(v[3], v[2], v[1], v[0]); };
/** water over a rim and down into nothing: strands of different length that thin out into drops. Faces +z */
export function pour(m, d, w, len) {
  const n = S(d, 7, 5, 3), rows = S(d, 7, 5, 3);
  m.set({ gloss: 1, sparkle: 1 });
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n, x0 = (u - 0.5) * w, l = len * (0.55 + 0.45 * Math.sin(u * Math.PI)) * (k & 1 ? 0.82 : 1), hw = (w / n) * 0.62, z0 = (k & 1) * 0.16, a = k & 1 ? mix(TONE.water, W, 0.6) : TONE.water;
    const P = (r) => { const t = r / rows, y = -l * t, z = 0.9 * Math.sqrt(Math.min(1, t * 9)) + z0 + t * 1.6, q = hw * (1 - t ** 2.2 * 0.94), x = x0 * (1 + t * 0.35); return [[x - q, y, z], [x + q, y, z]]; };
    for (let r = 0; r < rows; r++) { const [a0, a1] = P(r), [b0, b1] = P(r + 1); m.color(mix(a, W, 0.5 * r / rows), 0.5); lit(m, [b0, b1, a1, a0]); }
    if (d < 2) for (let q = 0; q < S(d, 4, 2); q++) m.color(TONE.foam, 0.6).ball(x0 * 1.35 + Math.sin(k * 3 + q) * 0.5, -l - 1.4 - q * 2.4, 2.4 + z0, 0.2 - q * 0.03, 0.55 - q * 0.08, 0.2 - q * 0.03, 5, 4);
  }
  m.set({ gloss: 0, sparkle: 0 });
  if (d < 2) for (let k = 0; k < S(d, 5, 3); k++) m.color(TONE.foam, 0.6).ball((k / S(d, 4, 2) - 0.5) * w, 0.05, 0.35, 0.42, 0.26, 0.42, 7, 5);
}
/** a flat ribbon of water lying on the land between points [x, z, width], y above the ground */
export function stream(m, d, pts, y = 0.07) {
  const n = S(d, 12, 6, 3), P = (u) => { const q = u * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), t = q - k; return pts[k].map((v, i) => v + (pts[k + 1][i] - v) * t); };
  m.set({ gloss: 1, sparkle: 0.8 });
  for (let k = 0; k < n; k++) { const a = P(k / n), b = P((k + 1) / n), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l, nz = -dx / l;
    m.color(k & 1 ? mix(TONE.water, W, 0.22) : TONE.water, 0.5); m.quad([a[0] - nx * a[2], y, a[1] - nz * a[2]], [b[0] - nx * b[2], y, b[1] - nz * b[2]], [b[0] + nx * b[2], y, b[1] + nz * b[2]], [a[0] + nx * a[2], y, a[1] + nz * a[2]], true); }
  m.set({ gloss: 0, sparkle: 0 });
}
/** a soft-crowned tree. fruit: [colour, count] */
export function tree(m, d, x, y, z, s, { crown = C.blush, lean = 0.3, fruit = null, trunk = TONE.bark, seed = 1 } = {}) {
  m.push(x, y, z, seed * 1.7, s);
  m.color(trunk).tube([[0, -0.4, 0], [lean * 0.3, 1.2, 0], [lean * 0.8, 2.6, 0.1], [lean, 4, 0]], 0.5, S(d, 9, 6, 4), 0.26);
  if (d < 2) { for (const a of [0.4, 2.6, 4.5]) m.tube([[0, 0.35, 0], [Math.sin(a) * 0.55, 0.02, Math.cos(a) * 0.55], [Math.sin(a) * 0.95, -0.2, Math.cos(a) * 0.95]], 0.2, 5, 0.07); m.tube([[lean * 0.6, 2.1, 0], [lean + 0.9, 3.4, 0.4]], 0.17, 5, 0.1); m.tube([[lean * 0.5, 2.3, 0], [lean - 1, 3.5, -0.3]], 0.17, 5, 0.1); }
  const v0 = m.count, B = [[0, 5.3, 0, 1.9], [1.5, 4.5, 0.6, 1.35], [-1.5, 4.6, -0.3, 1.4], [0.2, 4.4, -1.5, 1.3], [-0.3, 4.4, 1.5, 1.3], [0.7, 6.4, 0.2, 1.15], [-0.9, 6, 0.5, 1.05]];
  m.set({ sway: 0.35 }); skin(m, B.slice(0, S(d, 7, 7, 4)).map(([a, b, c, r]) => ball(lean + a, b, c, r, r * 0.86, r)), { cell: S(d, 0.52, 0.95, 1.7), melt: 0.45, shade: 0.35 });
  tone(m, v0, (q, n, c) => { const k = 0.84 + 0.16 * c[0], t = n * 0.5 + 0.5; return mix(mix(crown, C.plum, 0.07), mix(crown, W, 0.55), t).map((v) => v * k); });
  if (fruit && d < 2) for (let k = 0; k < fruit[1]; k++) { const a = k * 2.399 + seed, b = -0.55 + 1.1 * ((k * 0.618) % 1), h = Math.sqrt(1 - b * b), R = 2.72; fruit[0](m, d, lean + Math.sin(a) * h * R, 4.95 + b * 2.1, Math.cos(a) * h * R, k); }
  m.set({ sway: 0 }); m.pop();
}
/** a little five-petal flower on a stem: a cup of petals round a gold heart, 37 vertices */
export function bloom(m, d, x, y, z, s, col, h = 0.7) {
  m.set({ sway: 0.25 }); s *= 1.25; const r = 0.46 * s, Y = y + h * s, n = S(d, 15, 10), hi = mix(col, W, 0.4);
  if (d === 0) { const g = TONE.moss; m.color(g).quad([x - 0.05, y - 0.05, z], [x + 0.05, y - 0.05, z], [x + 0.04, Y, z], [x - 0.04, Y, z], true); }
  m.color(col, 0.5); const o = m.v(x, Y, z, 0, 1, 0, 0, 0, hi); for (let k = 0; k < n; k++) { const a = k / n * TAU, q = r * (n === 15 ? (k % 3 ? 1 : 0.5) : k & 1 ? 0.55 : 1); m.v(x + Math.sin(a) * q, Y + r * 0.35, z + Math.cos(a) * q, Math.sin(a) * 0.3, 0.95, Math.cos(a) * 0.3, 0, 0, col); }
  for (let k = 0; k < n; k++) { m.tri(o, o + 1 + k, o + 1 + (k + 1) % n); m.tri(o, o + 1 + (k + 1) % n, o + 1 + k); }
  if (d < 2) m.color(C.gold, 0.7).ball(x, Y + 0.1 * s, z, 0.13 * s, 0.1 * s, 0.13 * s, 5, 3);
  m.set({ sway: 0 });
}
/** a plump little star with two faces, 22 vertices */
export function star(m, x, y, z, ry, R, fat, col, glow = 0.8) {
  m.push(x, y, z, ry); m.color(col, glow);
  for (const f of [1, -1]) { const o = m.v(0, 0, fat * f, 0, 0, f); for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + k / 10 * TAU * f, q = k & 1 ? R * 0.52 : R; m.v(Math.cos(a) * q, Math.sin(a) * q, 0, Math.cos(a) * 0.6, Math.sin(a) * 0.6, f * 0.5); } for (let k = 0; k < 10; k++) m.tri(o, o + 1 + k, o + 1 + (k + 1) % 10); }
  m.pop();
}
/** a lamp on a post: gold collar, glowing drop */
export function lamp(m, d, x, y, z, h, col = TONE.glass) {
  m.color(TONE.pearl).lathe(x, y - 0.1, z, [[0, 0.34], [0.2, 0.16], [h * 0.9, 0.1]], S(d, 9, 6, 4)); if (d < 2) m.color(C.gold, 0.5).torus(x, y + h * 0.9, z, 0.2, 0.07, S(d, 16, 8), 5, 0, TAU, 'y');
  m.color(col, 0.95).ball(x, y + h + 0.16, z, 0.34, 0.42, 0.34, S(d, 18, 10, 6), S(d, 12, 7, 4));
}
export const ease = (u) => u * u * (3 - 2 * u);
export { KEEP, TAU, C, mix, hex, noise, smooth };
