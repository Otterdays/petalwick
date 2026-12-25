// The places high above, each one prop with its land, its landmark and its way in. Local +z looks the way children
// come and go, so the front half stays open and the landmark stands at the back.
import { KEEP, TAU, C, W, S, TONE, RAINBOW, GLOW, mix, hex, noise, sky, floor, deck, web, cloud, land, landSolids, heightOf, crystals, crystal, pour, stream, tree, bloom, lamp, star } from './sky-kit.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { skin, ball, limb } from '../gfx/skin.js';
import { PROPS, rbox, bowShape } from './props.js';
import { T } from './sky-paths.js';

const GOLD = C.gold, CREAM = C.cream, PINK = hex('#FFB3D0');
/** rounded wall pieces round a circle, leaving gaps [bearing, half width in radians] */
const wall = (x, z, r, y0, y1, gaps = [], n = 14) => Array.from({ length: n }, (_, k) => (k + 0.5) / n * TAU).filter((a) => !gaps.some(([g, w]) => Math.cos(a - g) > Math.cos(w))).map((a) => ({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, ry: a, hx: r * Math.PI / n * 1.04, hz: 0.22, y0, y1 }));
const curve = (n, f) => Array.from({ length: n }, (_, k) => f(k / (n - 1)));
const shine = (m, on = 1, sp = 0) => m.set({ gloss: on, sparkle: sp });
/** a sandy path painted into the land: distance to the nearest of some lines */
const pathTo = (pts, w) => (x, z) => { let b = 1e9; for (let k = 0; k < pts.length - 1; k++) { const [ax, az] = pts[k], [bx, bz] = pts[k + 1], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return b < w; };

// ---------------------------------------------------------------- Cotton Hollow: a village on a cloud
export const HOUSES = [[-13, -7, 1.15, 0], [-5.5, -15, 0.35, 1], [6.5, -14.5, -0.4, 2], [14, -6, -1.2, 3]]; // x, z, which way the door looks, colour
export const HOUSE_R = 3.5;
const HUES = [[C.rose, hex('#FFE1EC')], [C.sky, hex('#DDF1FF')], [C.butter, hex('#FFF3CC')], [C.lilac, hex('#EBE0FF')]];
const SIDE = [-41, 41], SIDE_R = 9.5, ARCH = 14; // two smaller clouds, a rainbow bridge to each
const bridgeAt = (k, n = ARCH) => { const u = (k + 0.5) / n; return [22 + 11.5 * u, Math.sin(u * Math.PI) * 2.3]; };
function house(m, d, [x, z, ry, hue]) {
  const [col, pale] = HUES[hue], R = HOUSE_R, v0 = m.i.length;
  m.push(x, 0, z, ry);
  // the cloud itself: a round marshmallow on a skirt of puffs, with a hole where the door is
  cloud(m, d, [[0, 1.25, 0, R + 0.5, 0.86], ...[0.75, 1.55, 2.35, 3.14, 3.93, 4.73, 5.53].map((a, k) => [Math.sin(a) * (R + 0.1), 0.15 + (k & 1) * 0.15, Math.cos(a) * (R + 0.1), 1.3 + (k % 3) * 0.2, 0.75])], { cell: 0.62, melt: 0.22, warm: mix(pale, C.blush, 0.12), top: mix(pale, W, 0.35), low: mix(pale, TONE.cloudLow, 0.7) });
  const cut = (i) => { const t = m.m, c = Math.cos(t.ry), s = Math.sin(t.ry), X = (m.p[i * 3] - t.x) / t.s, Y = (m.p[i * 3 + 1] - t.y) / t.s, Z = (m.p[i * 3 + 2] - t.z) / t.s; return [X * c - Z * s, Y, X * s + Z * c]; };
  const keep = []; for (let k = v0; k < m.i.length; k += 3) { const q = [0, 1, 2].map((n) => cut(m.i[k + n])), cx = (q[0][0] + q[1][0] + q[2][0]) / 3, cy = (q[0][1] + q[1][1] + q[2][1]) / 3, cz = (q[0][2] + q[1][2] + q[2][2]) / 3; if (!(cz > 1.4 && Math.abs(cx) < 1.42 && cy < 2.75 - 0.35 * cx * cx)) keep.push(m.i[k], m.i[k + 1], m.i[k + 2]); }
  m.i.length = v0; for (const q of keep) m.i.push(q);
  // the room inside: warm walls that can only be seen from within, a rug, a bed, a star that never goes out
  const seg = S(d, 20, 12, 8), rows = S(d, 6, 4, 3), dome = R - 0.15, base = m.count, w = seg + 1, gap = 0.43;
  for (let r = 0; r <= rows; r++) for (let s = 0; s <= seg; s++) { const a = gap + (s / seg) * (TAU - gap * 2), b = r / rows * Math.PI / 2, h = Math.cos(b), n = [-Math.sin(a) * h, -Math.sin(b), -Math.cos(a) * h]; m.color(mix(mix(pale, C.peach, 0.25), W, 0.1 * r), 0.55); m.v(-n[0] * dome, -n[1] * dome, -n[2] * dome, ...n); }
  for (let r = 0; r < rows; r++) for (let s = 0; s < seg; s++) { const a = base + r * w + s, b = a + w; m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); }
  m.color(mix(col, W, 0.35), 0.45).lathe(0, 0, 0, [[0.02, R - 0.1], [0.07, R - 0.2], [0.071, 0.05]], S(d, 22, 12, 7));
  if (d < 2) {
    m.color(col, 0.5).torus(0, 0.08, 0, 1.75, 0.1, S(d, 22, 12), 4, 0, TAU, 'y');
    m.push(-1.7, 0.05, -1.6, 0.8); m.color(TONE.pearl); rbox(m, 0, 0, 0, 1.35, 0.42, 2.2, { seg: S(d, 16, 10), bevel: 0.15 }); m.color(col); rbox(m, 0, 0.36, 0.3, 1.3, 0.24, 1.55, { seg: S(d, 16, 10), bevel: 0.14 }); m.color(W).ball(0, 0.58, -0.75, 0.5, 0.18, 0.3, 9, 6); m.pop();
    m.push(1.9, 0.05, -1.5, -0.7); m.color(CREAM); rbox(m, 0, 0, 0, 1.1, 0.72, 0.7, { seg: S(d, 14, 8), bevel: 0.12 }); m.color(GOLD, 0.6).ball(0, 0.94, 0, 0.16, 0.2, 0.16, 7, 5); m.pop();
    m.color(TONE.glass, 0.95).extrude(starOutline(0.42, 0.2), 0.16, 0, 2.55, 0);
  }
  // a roof like whipped cream: one ridge winding up to a gold star
  const RT = S(d, 20, 11, 6), wide = (t) => 3.55 * (1 - t) ** 0.72 * (0.72 + 0.28 * Math.min(1, t * 9)) + 0.02;
  web(m, RT + 1, S(d, 26, 15, 9), (r, a) => { const t = 1 - r / RT, f = (t * 3.6 - a / TAU + 9) % 1, q = wide(t) + 0.42 * (1 - t * 0.75) * Math.sin(f * Math.PI) ** 0.7 * Math.min(1, (1 - t) * 6), up = 3.15 + t * 4.3, lean = t * t * 0.5; return [Math.sin(a) * q + lean, up, Math.cos(a) * q, mix(mix(col, W, 0.22), mix(col, W, 0.62), Math.sin(f * Math.PI))]; });
  m.color(TONE.cloudWarm).lathe(0, 3.05, 0, [[0, 2.2], [0, 2.7], [0.12, 2.9]], S(d, 20, 11, 7), { capB: false }); m.push(0.5, 7.75, 0, 0.3); m.color(GOLD, 0.8).extrude(starOutline(0.5, 0.25), 0.2); m.pop();
  // door frame, round windows, a bow
  const arch = curve(S(d, 11, 7, 5), (t) => { const a = Math.PI * (1 - t); return [Math.cos(a) * 1.42, 1.5 + Math.sin(a) * 1.35, R + 0.5 - 0.1 * Math.sin(a)]; });
  m.color(col).tube([[-1.42, -0.1, R + 0.5], ...arch, [1.42, -0.1, R + 0.5]], 0.24, S(d, 8, 6, 4));
  if (d < 2) { bowShape(m, 0, 3.15, R + 0.62, 0.62, GOLD, d); m.color(mix(col, W, 0.5)).lathe(0, 0, R + 1.3, [[0.02, 1.5], [0.1, 1.35], [0.101, 0.05]], S(d, 16, 9)); }
  for (const a of [1.35, -1.35, Math.PI]) { m.push(0, 0, 0, a); m.color(col).torus(0, 2.1, R + 0.92, 0.62, 0.13, S(d, 18, 10, 7), S(d, 6, 4, 3)); m.color(TONE.glass, 0.95).ball(0, 2.1, R + 0.88, 0.6, 0.6, 0.16, S(d, 12, 8, 6), S(d, 7, 5, 4)); m.pop(); }
  m.pop();
}
const V = T.village;
PROPS.skyvillage = sky({
  solids: [floor(0, 0, V.r, 0), ...SIDE.map((x) => floor(x, 0, SIDE_R, 0)),
    ...SIDE.flatMap((x) => Array.from({ length: ARCH }, (_, k) => { const [a, y] = bridgeAt(k); return deck(Math.sign(x) * a, 0, 11.5 / ARCH / 2 + 0.08, 1.5, y + 0.1); })),
    ...HOUSES.flatMap(([x, z, ry]) => [...wall(x, z, HOUSE_R + 0.3, 0, 4.2, [[ry, 0.44]], 15), { ...floor(x, z, 2.6, 4.6), bounce: 1 }]),
    { x: 0, z: -4.5, r: 2.2, y0: 0, y1: 0.8 }],
  build(m, d) {
    const r = V.r, B = [[0, -4.6, 0, r * 0.88, 0.2], [0, -7, 0, r * 0.62, 0.42]], n = 11;
    for (let k = 0; k < n; k++) { const a = k / n * TAU, q = 1 + 0.25 * noise(k * 2.7, 1); B.push([Math.sin(a) * r * 0.92, -3.6, Math.cos(a) * r * 0.92, 5.2 * q, 0.62], [Math.sin(a + 0.3) * r * 0.62, -7.4, Math.cos(a + 0.3) * r * 0.62, 5.6 * q, 0.75]); }
    cloud(m, d, B, { cell: 2.3, cap: -0.55 });
    const way = pathTo([[0, 22], [0, 2], [-13, -3], [-20, 0]], 1.7), way2 = pathTo([[0, 2], [13, -3], [21, 0]], 1.7), way3 = pathTo([[-6, -9], [0, 0], [6, -9]], 1.4);
    const top = (rr, seed, paint) => m.set({ ground: KEEP }) && web(m, S(d, 13, 7, 5), S(d, 44, 24, 14), (k, a) => { const N = S(d, 10, 5, 3), q = k <= N ? (k / N) * rr : rr + [0, 0.9, 1.1][k - N], x = Math.sin(a) * q, z = Math.cos(a) * q, w = noise(x * 0.2 + seed, z * 0.2), c = paint && paint(x, z) ? hex('#FFC79E') : mix(hex('#E9D9F2'), hex('#F6C6DE'), Math.min(1, w * 1.15)); return [x, k <= N ? 0 : [0, -0.5, -1.6][k - N], z, c]; });
    top(r, 1, (x, z) => way(x, z) || way2(x, z) || way3(x, z));
    for (const x of SIDE) { m.push(x, 0, 0); top(SIDE_R, x); cloud(m, d, [[0, -3, 0, SIDE_R * 0.9, 0.3], ...Array.from({ length: 7 }, (_, k) => [Math.sin(k / 7 * TAU) * SIDE_R * 0.86, -2.4, Math.cos(k / 7 * TAU) * SIDE_R * 0.86, 3.2 + (k % 3) * 0.4, 0.62]), [0, -5, 0, 5, 0.6]], { cell: 1.9, cap: -0.55 }); m.pop(); }
    m.set({ ground: 0 }); for (const h of HOUSES) house(m, d, h);
    // two rainbow bridges
    for (const s of [-1, 1]) for (let c = 0; c < 6; c++) { const n2 = S(d, 14, 7, 4), z0 = -1.5 + c * 0.5;
      for (let k = 0; k < n2; k++) { const P = (q) => { const u = q / n2; return [s * (21.6 + 12.4 * u), Math.sin(u * Math.PI) * 2.35 + 0.1]; }, [a, ya] = P(k), [b, yb] = P(k + 1); m.color(RAINBOW[c], 0.55); s > 0 ? m.quad([a, ya, z0 + 0.5], [b, yb, z0 + 0.5], [b, yb, z0], [a, ya, z0]) : m.quad([b, yb, z0 + 0.5], [a, ya, z0 + 0.5], [a, ya, z0], [b, yb, z0]); s > 0 ? m.quad([a, ya - 0.3, z0], [b, yb - 0.3, z0], [b, yb - 0.3, z0 + 0.5], [a, ya - 0.3, z0 + 0.5]) : m.quad([b, yb - 0.3, z0], [a, ya - 0.3, z0], [a, ya - 0.3, z0 + 0.5], [b, yb - 0.3, z0 + 0.5]); } }
    for (const s of [-1, 1]) for (const z of [-1.62, 1.62]) { m.color(W).tube(curve(S(d, 10, 6, 4), (u) => {  return [s * (21.6 + 12.4 * u), Math.sin(u * Math.PI) * 2.35 + 0.05, z]; }), 0.2, S(d, 6, 5, 3)); }
    // the well of stars in the middle
    m.push(0, 0, -4.5); shine(m); m.color(TONE.pearl).lathe(0, 0, 0, [[0, 2.3], [0.35, 2.2], [0.8, 2.05], [0.82, 1.7], [0.55, 1.6], [0.56, 0.05]], S(d, 26, 14, 8)); m.color(TONE.water, 0.6).lathe(0, 0, 0, [[0.62, 1.68], [0.64, 0.05]], S(d, 20, 10, 6)); m.color(C.lilac).lathe(0, 0.5, 0, [[0, 0.5], [1.4, 0.22], [1.7, 0.85], [1.85, 0.8], [1.8, 0.05]], S(d, 16, 10, 6)); shine(m, 0); m.color(GOLD, 0.75).extrude(starOutline(0.75, 0.36), 0.28, 0, 3.3, 0); if (d < 2) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; m.color(k & 1 ? C.blush : W).ball(Math.sin(a) * 2.2, 0.36, Math.cos(a) * 2.2, 0.3, 0.24, 0.3, 7, 5); } m.pop();
    for (const [x, z] of [[-3.4, 9], [3.4, 9], [-9, 1.5], [9, 1.5]]) lamp(m, d, x, 0, z, 2.5);
    if (d < 2) for (let k = 0; k < S(d, 16, 9); k++) { const a = k * 2.4 + 1, q = 11 + (k * 3.7) % 11, x = Math.sin(a) * q, z = Math.cos(a) * q; if (HOUSES.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 6.5) || Math.abs(x) < 2.6 || (Math.abs(z) < 3 && Math.abs(x) > 8)) continue; bloom(m, d, x, 0, z, 1, RAINBOW[k % 6]); }
    // a little heart fence where the cloud lambs live
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.22, x = SIDE[0] + Math.sin(a) * 8.6, z = Math.cos(a) * 8.6; if (x > SIDE[0] + 7.4 || d === 2 && k & 1) continue; m.color(W).cyl(x, -0.1, z, 0.12, 0.95, S(d, 6, 4, 4)); m.push(x, 1.05, z, a); m.color(k & 1 ? C.rose : C.blush).extrude(heartOutline(0.32, S(d, 14, 10, 8)), 0.16); m.pop(); }
    m.push(SIDE[1], 0, 0); m.color(hex('#FFD9C0')); rbox(m, 4.2, -0.3, 6.4, 3, 0.36, 5.4, { seg: S(d, 16, 10, 8), bevel: 0.1 }); lamp(m, d, 2, 0, 5, 2.8, C.sky); m.pop();
  },
});

// ---------------------------------------------------------------- Neverfall: water that pours into nothing
const F = T.falls, F_HILL = [{ x: 0, z: -13.5, r: 10.5, h: 5.4, flat: 0.34 }], fh = heightOf(F_HILL);
export const CHIMES = Array.from({ length: 6 }, (_, k) => { const a = -1.15 + k * 0.46; return [Math.sin(a) * 9.6, Math.cos(a) * 9.6 - 1, 1 + k * 0.17]; });
PROPS.skyfalls = sky({
  solids: [...landSolids(F.r, F_HILL), { x: -2.9, z: -16.3, r: 1.5, y0: 3, y1: 9.5 }, { x: 2.9, z: -16.3, r: 1.5, y0: 3, y1: 9.5 }, ...CHIMES.map(([x, z]) => ({ x, z, r: 0.5, y0: 0, y1: 2.4 })), { x: -15.5, z: -8, r: 0.6, y0: 0, y1: 5 }, { x: 15, z: -9, r: 0.6, y0: 0, y1: 5 }],
  build(m, d) {
    const sand = (x, z) => { const q = Math.hypot(x, z + 1); return q < 8.2; };
    land(m, d, { r: F.r, hills: F_HILL, seed: 2.2, depth: 27, drops: 8, paint: (x, z, g) => (sand(x, z) ? mix(TONE.path, g, 0.15) : g) });
    // the spring: a rock gate on the hill, water stepping down into a round pool
    const v0 = m.count; skin(m, [limb([-3.3, 3.4, -16.4], [-2.6, 9.4, -16.3], 2, 1.3, { col: TONE.rock }), limb([3.3, 3.4, -16.4], [2.6, 9.4, -16.3], 2, 1.3, { col: TONE.rock }), limb([-2.6, 9.7, -16.3], [2.6, 9.9, -16.3], 1.35, 1.3, { col: mix(TONE.rock, W, 0.25) }), ball(0, 11, -16.3, 1.2, 1.3, 1.1, { col: mix(TONE.rock, W, 0.4) })], { cell: S(d, 0.7, 1.2, 2.2), melt: 1, shade: 0.35 });
    for (let k = v0; k < m.count; k++) if (m.n[k * 3 + 1] > 0.72) { const c = mix(TONE.grass, TONE.grass2, 0.4); for (let i = 0; i < 3; i++) m.c[k * 4 + i] = c[i]; }
    m.push(0, 9.1, -15.2); pour(m, d, 3.4, 4.4); m.pop();
    shine(m, 1, 1); for (const [z, y, r] of [[-13.6, 5.46, 2.5], [-8.6, 2.75, 2], [-0.8, 0.1, 6.6]]) { m.color(TONE.water, 0.5).lathe(0, y, z, [[0, r], [0.06, r * 0.96], [0.061, r * 0.5, mix(TONE.water, C.sky, 0.45)], [0.062, 0.05, mix(TONE.water, C.sky, 0.6)]], S(d, 30, 16, 9)); } shine(m, 0);
    for (const [z, y, len, w] of [[-10.6, 5.4, 2.7, 2.4], [-6.7, 2.7, 2.6, 2.8]]) { m.push(0, y, z); pour(m, d, w, len); m.pop(); }
    if (d < 2) for (const [cz, y, r, n] of [[-13.6, 5.35, 2.7, 8], [-8.6, 2.6, 2.2, 7], [-0.8, 0, 6.8, 17]]) for (let k = 0; k < n; k++) { const a = k / n * TAU, s = 0.45 + 0.3 * noise(k * 5.1, r); if (Math.abs(Math.sin(a)) < 0.45 && r < 6 || (r > 6 && (Math.abs(Math.cos(a)) > 0.86 || k % 3 === 1))) continue; m.color(mix(TONE.rock, k & 1 ? W : C.blush, 0.3)).ball(Math.sin(a) * r, y + 0.1, cz + Math.cos(a) * r, s, s * 0.7, s, S(d, 9, 6), S(d, 6, 4)); }
    // two streams to the rim and three great falls
    for (const s of [-1, 1]) { stream(m, d, [[s * 5.8, -1, 1.1], [s * 11, 0.5, 1.2], [s * 17, -0.6, 1.4], [s * (F.r + 1), 0, 2]], 0.09); m.push(s * (F.r + 0.7), -0.05, 0, s * Math.PI / 2); pour(m, d, 4.6, 74); m.pop(); }
    m.push(0, 1.2, -F.r + 0.6, Math.PI); pour(m, d, 3, 58); m.pop();
    // a rainbow that lives in the spray
    for (const [k, c] of RAINBOW.entries()) m.color(c, 0.6).torus(0, 0.5, -11, 15 - k * 0.55, 0.3, S(d, 34, 18, 10), S(d, 5, 4, 3), 0, Math.PI, 'z');
    for (const [k, [x, z, s]] of CHIMES.entries()) crystals(m, d, x, z, s, [RAINBOW[k], mix(RAINBOW[k], W, 0.4)]);
    crystals(m, d, -7, -17, 2.2, [C.lilac, C.sky], fh(-7, -17)); crystals(m, d, 8, -16, 1.8, [C.rose, C.lilac], fh(8, -16));
    tree(m, d, -15.5, 0, -8, 1.15, { crown: hex('#7FE0C0'), seed: 1 }); tree(m, d, 15, 0, -9, 1, { crown: C.blush, seed: 2 });
    if (d < 2) { for (let k = 0; k < S(d, 7, 4); k++) { const a = k * 2.4, q = 2.4 + (k * 1.9) % 3.4; m.color(TONE.moss).lathe(Math.sin(a) * q, 0.16, Math.cos(a) * q - 0.8, [[0, 0.7], [0.07, 0.66], [0.071, 0.05]], S(d, 12, 7)); if (k & 1) bloom(m, d, Math.sin(a) * q, 0.2, Math.cos(a) * q - 0.8, 0.9, C.blush, 0.12); }
      for (let k = 0; k < S(d, 14, 7); k++) { const a = k * 2.4 + 0.7, q = 14 + (k * 2.3) % 8, x = Math.sin(a) * q, z = Math.cos(a) * q; if (Math.abs(z) > 3 && Math.hypot(x, z + 13) > 9) bloom(m, d, x, 0, z, 1.1, [C.sky, W, C.lilac][k % 3]); } }
  },
});

// ---------------------------------------------------------------- Starfruit Orchard
const O = T.orchard, O_HILL = [{ x: 0, z: -11, r: 10, h: 3, flat: 0.45 }];
export const OLD_TREE = { x: 0, z: -11, y: 3 }, NEST = 12.4;
export const FRUIT_TREES = [[-15, -3, 1.35], [15.5, -4, 1.3], [-11.5, 8.5, 1.05], [12.5, 8, 1.1]];
const STAIR = Array.from({ length: 21 }, (_, k) => { const a = 0.3 + k * 0.36; return [Math.sin(a) * 3.9, Math.cos(a) * 3.9 + OLD_TREE.z, OLD_TREE.y + 0.45 * (k + 1), a]; }); // up round the old tree to the nest
const starfruit = (m, d, x, y, z, k, s = 1) => star(m, x, y, z, k * 1.9, 0.56 * s, 0.24 * s, [GOLD, C.peach, C.rose, C.butter][k % 4]);
PROPS.skyorchard = sky({
  solids: [...landSolids(O.r, O_HILL), { x: 0, z: OLD_TREE.z, r: 1.9, y0: 0, y1: NEST - 0.6 }, floor(0, OLD_TREE.z, 3.3, NEST), ...STAIR.map(([x, z, y]) => floor(x, z, 0.95, y)), ...FRUIT_TREES.map(([x, z, s]) => ({ x, z, r: 0.55 * s, y0: 0, y1: 5 * s })), { x: 6.8, z: -1.5, r: 0.8, y0: 0, y1: 1 }],
  build(m, d) {
    const way = pathTo([[0, 23], [0, 4], [0, -5]], 1.5), ring = (x, z) => Math.abs(Math.hypot(x, z - 2) - 8) < 0.9;
    land(m, d, { r: O.r, hills: O_HILL, seed: 4.1, grass: hex('#A5E88E'), light: hex('#DDF59A'), crystals: [GOLD, C.peach, C.rose], paint: (x, z, g) => (way(x, z) || ring(x, z) ? mix(TONE.path, g, 0.2) : g) });
    // the Old Star Tree: a great leaning trunk, toadstool steps, a nest to look out from
    m.push(0, OLD_TREE.y, OLD_TREE.z); const v0 = m.count;
    skin(m, [limb([0, -0.6, 0], [0.2, 5, 0], 2, 1.4), limb([0.2, 5, 0], [0, 9.2, 0], 1.4, 1.9), ...[0, 1.3, 2.6, 3.9, 5.2].map((a) => limb([Math.sin(a) * 1.3, 0.6, Math.cos(a) * 1.3], [Math.sin(a) * 3.1, -0.4, Math.cos(a) * 3.1], 0.75, 0.25)), ...[0.4, 2.5, 4.6].map((a) => limb([0, 8.4, 0], [Math.sin(a) * 4.6, 11.4, Math.cos(a) * 4.6], 0.85, 0.4))], { cell: S(d, 0.62, 1.1, 2), melt: 0.8, shade: 0.4 });
    for (let k = v0; k < m.count; k++) { const q = 0.5 + 0.5 * Math.sin(m.p[k * 3] * 3 + m.p[k * 3 + 2] * 3.3), c = mix(TONE.bark, hex('#D9A08F'), q * 0.6); for (let i = 0; i < 3; i++) m.c[k * 4 + i] = c[i]; }
    const ny = NEST - OLD_TREE.y; m.color(hex('#FFD9C0')).lathe(0, ny - 0.9, 0, [[0, 1.6], [0.6, 3.3], [0.9, 3.35], [0.901, 0.05]], S(d, 24, 12, 8)); m.color(GOLD, 0.5).torus(0, ny - 0.05, 0, 3.4, 0.2, S(d, 28, 14, 8), S(d, 6, 4, 3), 0, TAU, 'y');
    m.set({ sway: 0.25 }); cloud(m, d, [0.4, 2.5, 4.6].flatMap((a, q) => [[Math.sin(a) * 5.4, 12.6, Math.cos(a) * 5.4, 3, 0.8], [Math.sin(a + 0.45) * 6.6, 11.6, Math.cos(a + 0.45) * 6.6, 2, 0.8], [Math.sin(a - 0.45) * 6.6, 12, Math.cos(a - 0.45) * 6.6, 2.1, 0.8], [Math.sin(a) * 5, 14.6, Math.cos(a) * 5, 2, 0.8]]), { cell: 0.95, top: hex('#FFF0A8'), warm: hex('#B9EE8E'), low: hex('#5FCB9A') });
    if (d < 2) for (let k = 0; k < S(d, 15, 9); k++) { const q = k % 3, a = [0.4, 2.5, 4.6][q] + (k - 7) * 0.11, R = 6.4 + (k % 4) * 0.7; starfruit(m, d, Math.sin(a) * R, 9.3 + (k % 5) * 0.35, Math.cos(a) * R, k, 1.3); } m.set({ sway: 0 }); m.pop();
    for (const [k, [x, z, y, a]] of STAIR.entries()) { m.color(CREAM).lathe(x, y - 0.75, z, [[0, 0.12], [0.45, 0.3]], S(d, 7, 5, 3), { capB: false }); m.color([C.rose, C.peach, C.lilac][k % 3], 0.5).lathe(x, y - 0.34, z, [[0, 0.7], [0.1, 1], [0.27, 0.92], [0.34, 0.6], [0.341, 0.04]], S(d, 14, 8, 5)); if (d === 0) for (let q = 0; q < 3; q++) m.color(W, 0.7).ball(x + Math.sin(a + q * 2.1) * 0.6, y - 0.06, z + Math.cos(a + q * 2.1) * 0.6, 0.13, 0.05, 0.13, 5, 3); }
    for (const [k, [x, z, s]] of FRUIT_TREES.entries()) tree(m, d, x, 0, z, s, { crown: [hex('#8FE08A'), hex('#A9E57F'), hex('#7FDCA8'), hex('#B7E886')][k], seed: k + 1, fruit: [(M, D, a, b, c, q) => starfruit(M, D, a, b, c, q, 1), S(d, 13, 8, 0)] });
    // baskets, a picnic, a hive
    if (d < 2) { for (const [x, z] of [[-6.5, 5], [7.5, 4.5], [9, -11]]) { m.color(hex('#E9B98C')).lathe(x, 0, z, [[0, 0.5], [0.5, 0.75], [0.62, 0.8], [0.63, 0.6], [0.45, 0.05]], S(d, 14, 8)); m.color(hex('#C98C6B')).torus(x, 0.6, z, 0.78, 0.07, S(d, 16, 9), 4, 0, TAU, 'y'); m.torus(x, 0.6, z, 0.7, 0.05, S(d, 12, 8), 4, 0, Math.PI, 'z'); for (let k = 0; k < 4; k++) starfruit(m, 1, x + Math.sin(k * 1.6) * 0.32, 0.72, z + Math.cos(k * 1.6) * 0.32, k, 0.7); }
      m.color(C.rose); rbox(m, -7, 0.01, -2.5, 3.6, 0.07, 3.6, { seg: 16, bevel: 0.03 }); m.color(W); for (const o of [-0.9, 0.3]) { rbox(m, -7 + o + 0.3, 0.03, -2.5, 0.42, 0.075, 3.4, { seg: 8, bevel: 0.02 }); }
      m.color(CREAM).cyl(-7.4, 0.08, -2.2, 0.3, 0.12, 10); m.color(C.peach).ball(-7.4, 0.32, -2.2, 0.25, 0.2, 0.25, 8, 6);
      for (let k = 0; k < 5; k++) m.color(k & 1 ? hex('#FFC34D') : C.butter, 0.5).ball(6.8, 0.35 + k * 0.36, -1.5, 0.95 - Math.abs(k - 1.2) * 0.2, 0.3, 0.95 - Math.abs(k - 1.2) * 0.2, S(d, 14, 9), 6); m.color(C.plum).ball(6.8, 0.8, -0.62, 0.22, 0.26, 0.12, 8, 6);
      for (let k = 0; k < S(d, 15, 8); k++) { const a = k * 2.4 + 0.3, q = 11 + (k * 2.9) % 11, x = Math.sin(a) * q, z = Math.cos(a) * q; if (Math.abs(x) > 2.4 && Math.hypot(x, z + 11) > 9) bloom(m, d, x, 0, z, 1.1, [C.butter, W, C.peach][k % 3]); } }
  },
});

// ---------------------------------------------------------------- Whale's Rest: a pier on a quiet cloud lagoon
const R0 = T.whale;
PROPS.skywhalerest = sky({
  solids: [floor(0, 0, R0.r, 0), deck(0, -R0.r - 1.4, 1.7, 3.4, 0.3), { x: -9.5, z: -8, r: 2.1, y0: 0, y1: 11 }, { x: 9.3, z: -9.5, r: 0.35, y0: 0, y1: 4.5 }, { x: 12.7, z: -9.5, r: 0.35, y0: 0, y1: 4.5 }, { x: -8.5, z: -1.5, r: 1.5, y0: 0, y1: 0.7, bounce: 1 }, { x: -5.8, z: -4.4, r: 1.3, y0: 0, y1: 0.6, bounce: 1 }],
  build(m, d) {
    const way = pathTo([[0, 19], [0, -20]], 1.6);
    land(m, d, { r: R0.r, seed: 6.3, depth: 18, grass: hex('#F7D9BE'), light: hex('#FBE9CF'), drops: 6, vines: false, crystals: [C.sky, C.mint], edge: hex('#F7DDC4'), paint: (x, z) => (way(x, z) ? hex('#FFB9A6') : mix(hex('#F4D3B8'), hex('#FBE6C8'), noise(x * 0.3, z * 0.3))) });
    // a bank of cloud all round: her bed
    cloud(m, d, Array.from({ length: 12 }, (_, k) => { const a = k / 12 * TAU + 0.26, q = R0.r + 3.5; return [Math.sin(a) * q, -3.4 - (k % 2), Math.cos(a) * q, 4.2 + (k % 3) * 0.8, 0.55]; }).filter((q) => q[2] < 18), { cell: 1.6, melt: 0.7 });
    // the pier
    for (let k = 0; k < S(d, 8, 4, 2); k++) { const n = S(d, 8, 4, 2), l = 7.2 / n; m.color(k & 1 ? hex('#FFD9C0') : hex('#F9C3B4')); rbox(m, 0, -0.05, -R0.r + 2.2 - (k + 0.5) * l, 3.5, 0.35, l * 0.94, { seg: S(d, 12, 8, 8), bevel: 0.08 }); }
    for (const s of [-1, 1]) for (const z of [1.2, -1.6, -4.6]) { m.color(W).cyl(s * 1.85, -1.4, -R0.r + z, 0.2, 2.7, S(d, 9, 6, 4)); m.color(C.rose, 0.6).ball(s * 1.85, 1.42, -R0.r + z, 0.32, 0.32, 0.32, S(d, 10, 7, 4), S(d, 7, 5, 3)); }
    // the lighthouse with a heart for a lamp
    m.push(-9.5, 0, -8); shine(m, 0.5); const seg = S(d, 28, 14, 8), band = [];
    for (let k = 0; k < 6; k++) { const y = k * 1.45, r = (q) => 2.1 - q * 0.085; band.push([y, r(y), k & 1 ? TONE.pearl : C.rose], [y + 1.44, r(y + 1.44), k & 1 ? TONE.pearl : C.rose]); }
    m.lathe(0, -0.1, 0, band, seg, { capB: false }); shine(m, 0); m.color(GOLD, 0.5).lathe(0, 8.5, 0, [[0, 1.3], [0.2, 2], [0.45, 2], [0.451, 0.05]], seg); m.color(TONE.glass, 0.95).lathe(0, 8.9, 0, [[0, 1.05], [1.9, 1.05]], S(d, 16, 10, 6), { capB: false }); m.color(C.lilac).lathe(0, 10.7, 0, [[0, 1.75], [0.3, 1.6], [1.2, 0.7], [2, 0.04]], seg, { capB: false });
    m.color(C.rose, 0.95).extrude(heartOutline(0.62, S(d, 20, 12, 8)), 0.34, 0, 13.3, 0);
    if (d < 2) { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.color(W).cyl(Math.sin(a) * 1.85, 8.9, Math.cos(a) * 1.85, 0.06, 0.7, 4); } m.color(W).torus(0, 9.6, 0, 1.85, 0.07, S(d, 22, 12), 4, 0, TAU, 'y'); m.push(0, 0, 0, 0.8); m.color(C.lilac); rbox(m, 0, 0, 1.75, 1.3, 2.1, 0.7, { seg: 14, bevel: 0.45 }); m.color(GOLD).ball(0.35, 1, 2.12, 0.1, 0.1, 0.1, 6, 5); m.pop(); for (const y of [3.4, 6]) { m.push(0, 0, 0, 0.8); m.color(TONE.glass, 0.95).ball(0, y, 2.1 - y * 0.085, 0.42, 0.55, 0.14, 10, 7); m.color(W).torus(0, y, 2.1 - y * 0.085, 0.48, 0.1, 14, 5); m.pop(); } } m.pop();
    // the whale bell
    m.color(W); for (const x of [9.3, 12.7]) m.lathe(x, -0.1, -9.5, [[0, 0.5], [0.4, 0.3], [4, 0.22]], S(d, 12, 7, 4)); m.tube([[8.9, 4, -9.5], [10, 4.8, -9.5], [11, 5.05, -9.5], [12, 4.8, -9.5], [13.1, 4, -9.5]], 0.26, S(d, 8, 5, 4)); shine(m); m.color(GOLD, 0.5).lathe(11, 2.4, -9.5, [[0, 1.05], [0.15, 0.95], [0.8, 0.62], [1.5, 0.42], [1.8, 0.05]], S(d, 20, 11, 6)); m.ball(11, 2.35, -9.5, 0.24, 0.24, 0.24, 7, 5); shine(m, 0); if (d < 2) bowShape(m, 11, 5.4, -9.4, 0.7, C.sky, d);
    // shells to bounce on, cloud corals, bubbles
    for (const [x, z, r, c] of [[-8.5, -1.5, 1.5, C.blush], [-5.8, -4.4, 1.3, C.lilac]]) { m.color(c).ball(x, 0.05, z, r, 0.68, r, S(d, 22, 12, 7), S(d, 10, 6, 4)); if (d < 2) for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; m.color(mix(c, W, 0.5)).tube([[x + Math.sin(a) * 0.2, 0.74, z + Math.cos(a) * 0.2], [x + Math.sin(a) * r * 0.6, 0.62, z + Math.cos(a) * r * 0.6], [x + Math.sin(a) * r * 1.02, 0.08, z + Math.cos(a) * r * 1.02]], 0.07, 4); } }
    for (const [k, [x, z, h]] of [[-15.5, -3, 4.6], [-4.5, 15, 3.2], [15.5, -4.5, 4.2], [17, 4.5, 3], [-5, -15, 3.6]].entries()) { const c = [C.rose, C.peach, C.lilac, C.mint, C.sky][k]; m.set({ sway: 0.3 }); m.color(TONE.pearl).tube([[x, -0.2, z], [x + 0.25, h * 0.45, z], [x - 0.1, h, z]], 0.24, S(d, 9, 6, 4), 0.13); cloud(m, d, [[x - 0.1, h + 0.7, z, 1.2, 0.9], [x + 0.75, h + 0.3, z + 0.3, 0.75, 0.9], [x - 0.9, h + 0.35, z - 0.2, 0.8, 0.9], [x, h + 0.3, z + 0.8, 0.7, 0.9], [x + 0.1, h + 0.35, z - 0.85, 0.7, 0.9]], { cell: 0.42, melt: 0.3, top: mix(c, W, 0.55), warm: mix(c, W, 0.3), low: mix(c, C.lilac, 0.3) }); m.set({ sway: 0 }); }
  },
});

// ---------------------------------------------------------------- Sleepybud Garden: every bud waits for a child
const G = T.garden, G_HILL = [{ x: 0, z: -10, r: 9.5, h: 2.6, flat: 0.5 }], gh = heightOf(G_HILL);
export const MOONFLOWER = { x: 0, z: -10, y: 2.6 };
export const BUDS = Array.from({ length: 12 }, (_, k) => { // a big heart drawn in buds
  const t = -(k + 0.5) / 12 * TAU, x = 11.2 * Math.sin(t) ** 3, z = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.72 + 1.5; return [x, z, gh(x, z)];
});
PROPS.skygarden = sky({
  solids: [...landSolids(G.r, G_HILL), ...[-1, 1].flatMap((s) => [{ x: s * 2.6, z: 12.5, r: 0.3, y0: 0, y1: 4 }, { x: s * 16, z: -7, r: 0.6, y0: 0, y1: 5 }]), { x: 0, z: -10, r: 0.9, y0: 2, y1: 8 }],
  build(m, d) {
    const line = pathTo([...BUDS, BUDS[0]].map(([x, z]) => [x, z]), 0.75), way = pathTo([[0, 22], [0, 8]], 1.5);
    land(m, d, { r: G.r, hills: G_HILL, seed: 8.4, grass: hex('#8FE0C2'), light: hex('#C6F5C4'), crystals: [C.rose, C.blush, C.lilac], paint: (x, z, g) => (way(x, z) || line(x, z) ? mix(hex('#FFDCEB'), g, 0.15) : g) });
    // leaves waiting under each bud (the buds themselves move, see src/game/sky-models.js)
    for (const [k, [x, z, y]] of BUDS.entries()) { for (let q = 0; q < S(d, 5, 4, 3); q++) { const a = q / S(d, 5, 4, 3) * TAU + k; m.color(q & 1 ? TONE.moss : mix(TONE.moss, TONE.grass2, 0.5)).loft([{ p: [x + Math.sin(a) * 0.15, y + 0.05, z + Math.cos(a) * 0.15], rx: 0.2, rz: 0.08 }, { p: [x + Math.sin(a) * 0.75, y + 0.42, z + Math.cos(a) * 0.75], rx: 0.4, rz: 0.08 }, { p: [x + Math.sin(a) * 1.35, y + 0.18, z + Math.cos(a) * 1.35], rx: 0.03, rz: 0.03 }], S(d, 7, 5, 4)); } }
    // the Moonflower's stem and its great leaves
    m.push(0, MOONFLOWER.y, MOONFLOWER.z); m.color(TONE.moss).tube([[0, -0.4, 0], [0.5, 2, 0.1], [-0.3, 4.2, 0], [0, 6.2, 0]], 0.62, S(d, 12, 8, 5), 0.42);
    for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.3, l = k & 1 ? 3.2 : 4.1; m.color(k & 1 ? mix(TONE.moss, TONE.grass2, 0.5) : hex('#6FD6AE')).loft([{ p: [Math.sin(a) * 0.4, 0.3, Math.cos(a) * 0.4], rx: 0.4, rz: 0.14 }, { p: [Math.sin(a) * l * 0.5, 1.7, Math.cos(a) * l * 0.5], rx: 1, rz: 0.14 }, { p: [Math.sin(a) * l * 0.85, 1.45, Math.cos(a) * l * 0.85], rx: 0.75, rz: 0.12 }, { p: [Math.sin(a) * l * 1.1, 0.55, Math.cos(a) * l * 1.1], rx: 0.04, rz: 0.04 }], S(d, 10, 7, 4)); } m.pop();
    // rose arches at the gate, curly topiary, a bench of petals
    m.color(W).torus(0, 2.6, 12.5, 2.6, 0.17, S(d, 22, 12, 8), S(d, 7, 5, 3), 0, Math.PI, 'z'); for (const s of [-1, 1]) m.cyl(s * 2.6, -0.1, 12.5, 0.17, 2.8, S(d, 8, 5, 4)); if (d < 2) for (let k = 0; k < S(d, 17, 9); k++) { const a = k / S(d, 16, 8) * Math.PI; m.color([C.rose, C.blush, W][k % 3], 0.5).ball(Math.cos(a) * 2.6, 2.6 + Math.sin(a) * 2.6, 12.5 + (k & 1 ? 0.16 : -0.1), 0.36, 0.33, 0.36, 8, 5); }
    for (const s of [-1, 1]) { m.color(TONE.bark).cyl(s * 16, -0.2, -7, 0.35, 1.2, S(d, 8, 5, 4)); for (let k = 0; k < 4; k++) { m.color(hex('#74D9AE')).ball(s * 16 + Math.sin(k * 2.2) * 0.2, 1.7 + k * 1.25, -7 + Math.cos(k * 2.2) * 0.2, 1.75 - k * 0.38, 0.95 - k * 0.12, 1.75 - k * 0.38, S(d, 20, 11, 7), S(d, 10, 6, 4), (c) => mix(hex('#4FBF9A'), hex('#B4F2C0'), c * 0.5 + 0.5)); } m.color(GOLD, 0.6).ball(s * 16, 6.55, -7, 0.32, 0.32, 0.32, 8, 6); }
    if (d < 2) for (let k = 0; k < S(d, 34, 16); k++) { const a = k * 2.399, q = 9 + (k * 2.17) % 13, x = Math.sin(a) * q, z = Math.cos(a) * q; if (Math.abs(x) < 2.6 && z > 0 || line(x, z) || Math.hypot(x, z + 10) < 5 || BUDS.some(([bx, bz]) => Math.hypot(x - bx, z - bz) < 1.8)) continue; bloom(m, d, x, gh(x, z), z, 0.9 + (k % 3) * 0.25, RAINBOW[k % 6]); }
    for (const [x, z] of [[-6, 15], [6, 15]]) lamp(m, d, x, 0, z, 2.4, C.blush);
  },
});

// ---------------------------------------------------------------- Pinwheel Rise
const PW = T.pinwheel;
export const MILL = { x: 0, z: -12, h: 11.4, r: 7.6 };             // its sails turn at this height
export const PINWHEELS = [[-13, -5, 5.2, 2.6], [13.5, -5, 6, 2.9], [-15, 5, 4, 2], [16, 5, 4.4, 2.1]]; // x, z, height, radius
PROPS.skypinwheel = sky({
  solids: [floor(0, 0, PW.r, 0), { x: 0, z: MILL.z, r: 3.3, y0: 0, y1: 12 }, ...PINWHEELS.map(([x, z, h]) => ({ x, z, r: 0.3, y0: 0, y1: h }))],
  build(m, d) {
    const ring = (x, z) => Math.abs(Math.hypot(x, z) - 11.5) < 1.1 || Math.hypot(x, z) < 1.4, way = pathTo([[0, 21], [0, 10]], 1.4);
    land(m, d, { r: PW.r, seed: 3.7, grass: hex('#9FE8D8'), light: hex('#D2F7DA'), crystals: [C.mint, C.sky, C.butter], paint: (x, z, g) => (ring(x, z) || way(x, z) ? mix(hex('#FFF0CF'), g, 0.15) : g) });
    // the mill: a cream tower with a skirt of petals and a bonnet roof
    const seg = S(d, 30, 16, 9); m.push(0, 0, MILL.z); shine(m, 0.4);
    m.color(TONE.pearl).lathe(0, -0.2, 0, [[0, 3.7, mix(C.peach, W, 0.45)], [0.7, 3.45, mix(C.peach, W, 0.45)], [0.72, 3.3, TONE.pearl], [6, 2.55, TONE.pearl], [9.6, 2.3, TONE.pearl]], seg, { capB: false }); shine(m, 0);
    m.color(C.sky).lathe(0, 9.2, 0, [[0, 3], [0.35, 2.95], [1.5, 2.6], [3, 1.7], [4.1, 0.6], [4.5, 0.04]], seg, { capB: false }); m.color(GOLD, 0.6).ball(0, 13.9, 0, 0.36, 0.42, 0.36, S(d, 10, 7, 5), S(d, 8, 5, 4));
    m.color(W).torus(0, 9.3, 0, 2.95, 0.2, S(d, 30, 15, 9), S(d, 7, 5, 3), 0, TAU, 'y');
    if (d < 2) { for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; m.color(k & 1 ? W : C.blush).ball(Math.sin(a) * 2.9, 8.95, Math.cos(a) * 2.9, 0.5, 0.42, 0.3, 8, 5); }
      for (const [a, y] of [[0.75, 4.4], [-0.75, 4.4], [0, 6.9], [2.2, 5], [-2.2, 5]]) { m.push(0, 0, 0, a); const R = 3.32 - y * 0.125; m.color(C.sky).torus(0, y, R, 0.6, 0.14, S(d, 18, 10), 5); m.color(TONE.glass, 0.95).ball(0, y, R - 0.03, 0.56, 0.56, 0.13, S(d, 12, 8), S(d, 7, 5)); m.pop(); }
      m.color(C.rose); rbox(m, 0, -0.1, 3.1, 1.7, 2.7, 0.7, { seg: S(d, 18, 10), bevel: 0.6 }); m.color(CREAM); rbox(m, 0, -0.1, 3.05, 2.2, 3.05, 0.5, { seg: S(d, 18, 10), bevel: 0.75 }); m.color(GOLD, 0.5).ball(0.5, 1.2, 3.5, 0.12, 0.12, 0.12, 7, 5); }
    m.color(GOLD, 0.4); m.tube([[0, MILL.h, 2.2], [0, MILL.h, 3.9]], 0.34, S(d, 10, 7, 5)); m.pop();
    // candy-striped posts for the pinwheels
    for (const [k, [x, z, h]] of PINWHEELS.entries()) { const n = S(d, 9, 5, 1); for (let q = 0; q < n; q++) m.color(q & 1 ? W : [C.rose, C.lilac, C.butter, C.sky][k]).cyl(x, -0.1 + q * h / n, z, 0.17, h / n + 0.02, S(d, 9, 6, 4)); if (d < 2) for (const s of [-1, 1]) m.color(TONE.moss).loft([{ p: [x, 0.6, z], rx: 0.1, rz: 0.06 }, { p: [x + s * 0.8, 1.35, z], rx: 0.36, rz: 0.07 }, { p: [x + s * 1.5, 1.2, z], rx: 0.03, rz: 0.03 }], 6); }
    // the wind's own flower in the middle, bunting between tall poles
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = (k + 0.5) / 8 * TAU, P = (t, R) => [Math.sin(t) * R, 0, Math.cos(t) * R], [x, , z] = P(a, 14.6); if (Math.cos(a) > 0.6 || Math.cos(a) < -0.6) continue; const nx = P(a + TAU / 8, 14.6); if (Math.cos(a + TAU / 8) > 0.6 || Math.cos(a + TAU / 8) < -0.7 || d === 2) continue; for (let q = 1; q < 9; q++) { const u = q / 9, X = x + (nx[0] - x) * u, Z = z + (nx[2] - z) * u, Y = 3.7 - Math.sin(u * Math.PI) * 0.7; m.push(X, Y, Z, b + Math.PI / 2 + 1.57); m.color(RAINBOW[q % 6], 0.5).tri3([-0.3, 0, 0], [0, -0.62, 0], [0.3, 0, 0], true); m.pop(); } m.color(W).tube([[x, 3.7, z], [(x + nx[0]) / 2, 3, (z + nx[2]) / 2], [nx[0], 3.7, nx[2]]], 0.04, 3); for (const [px, , pz] of [[x, 0, z], nx]) { m.color(W).cyl(px, -0.1, pz, 0.1, 3.9, 5); m.color(GOLD, 0.6).ball(px, 3.95, pz, 0.2, 0.2, 0.2, 7, 5); } }
    if (d < 2) for (let k = 0; k < S(d, 24, 12); k++) { const a = k * 2.399 + 0.5, q = 13.5 + (k * 1.7) % 7.5, x = Math.sin(a) * q, z = Math.cos(a) * q; if (Math.abs(x) < 4.5 && z < -8 || Math.abs(x) < 2.5) continue; bloom(m, d, x, 0, z, 1.1, [W, C.sky, C.butter][k % 3], 0.9); }
  },
});

// ---------------------------------------------------------------- Stargazer Dome
const Q = T.stars;
export const DOME = { x: 0, z: -10.5, r: 7.4, top: 5.4 }, ORRERY = { x: -12.5, z: 2.5 }, SCOPE = { x: 0, z: -10.5 };
const PILLARS = Array.from({ length: 8 }, (_, k) => { const a = (k + 0.5) / 8 * TAU; return [Math.sin(a) * (DOME.r - 0.7), Math.cos(a) * (DOME.r - 0.7) + DOME.z]; });
PROPS.skystars = sky({
  solids: [floor(0, 0, Q.r, 0), floor(DOME.x, DOME.z, DOME.r + 0.9, 0.22), floor(DOME.x, DOME.z, DOME.r, 0.44), ...PILLARS.map(([x, z]) => ({ x, z, r: 0.62, y0: 0, y1: 6 })), { x: 0, z: DOME.z, r: 1.5, y0: 0, y1: 3 }, { x: ORRERY.x, z: ORRERY.z, r: 1.15, y0: 0, y1: 3 }, { x: 13, z: -3, r: 0.6, y0: 0, y1: 5 }],
  build(m, d) {
    const night = (x, z) => Math.hypot(x, z - 2.5) < 7.4;
    land(m, d, { r: Q.r, seed: 5.5, depth: 24, grass: hex('#8FB8F0'), light: hex('#C9C2FF'), crystals: [C.lilac, GOLD, C.sky], drops: 8, paint: (x, z, g) => (night(x, z) ? mix(TONE.night, TONE.night2, 0.5 + 0.5 * Math.sin(Math.hypot(x, z - 2.5) * 0.4)) : g) });
    // a floor of night with the constellations laid in gold
    if (d < 2) { m.color(GOLD, 0.6).torus(0, 0.04, 2.5, 7.4, 0.2, S(d, 48, 24), 5, 0, TAU, 'y'); const D = [[-4.6, 5.2], [-3, 3.4], [-1.2, 3.9], [0.4, 2.2], [2.6, 2.6], [4.2, 0.8], [3.2, -1.4], [0.6, -1], [-2.2, -1.6], [-4.6, -0.2], [1.8, 6.6], [-0.6, 7.4]];
      for (const [k, [x, z]] of D.entries()) { m.push(x, 0.05, z, k); m.color(k % 3 ? C.butter : W, 0.95).lathe(0, 0, 0, [[0, 0.32], [0.07, 0.2], [0.09, 0.02]], 8); m.pop(); } for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3], [7, 8], [8, 9], [10, 11], [10, 4]]) m.color(C.butter, 0.6).tube([[D[a][0], 0.04, D[a][1]], [D[b][0], 0.04, D[b][1]]], 0.045, 4); }
    // the open dome on eight pillars
    m.push(0, 0, DOME.z); const seg = S(d, 44, 24, 12), R = DOME.r; shine(m, 0.5);
    m.color(TONE.pearl).lathe(0, 0, 0, [[-0.4, R + 1], [0.2, R + 0.95], [0.22, R + 0.85], [0.23, R + 0.1], [0.42, R + 0.05], [0.44, R - 0.05], [0.441, 0.05]], seg);
    for (const [x, z] of PILLARS) { m.color(TONE.pearl).lathe(x, 0.4, z - DOME.z, [[0, 0.72], [0.35, 0.62], [0.5, 0.46], [4.5, 0.4], [4.7, 0.62], [5, 0.7]], S(d, 14, 8, 5)); if (d < 2) m.color(GOLD, 0.5).torus(x, 4.95, z - DOME.z, 0.5, 0.1, S(d, 14, 8), 5, 0, TAU, 'y'); }
    m.color(TONE.pearl).lathe(0, DOME.top, 0, [[0, R - 1.4], [0, R + 0.15], [0.3, R + 0.4], [0.75, R + 0.3], [0.9, R]], seg, { capB: false });
    // two half shells leave a slit for the telescope: outside deep blue, inside a sky of its own
    const shell = (a0, a1, r, inn) => { const n = S(d, 15, 9, 5), rows = S(d, 9, 6, 4), base = m.count, w = n + 1, s = inn ? -1 : 1; for (let q = 0; q <= rows; q++) for (let k = 0; k <= n; k++) { const e = q / rows * Math.PI / 2, wide = 0.62 / Math.max(0.12, Math.cos(e)), g = Math.min(1.45, Math.asin(Math.min(1, wide * 1.7 / r * 1.0))), a = a0 + g + (a1 - a0 - 2 * g) * k / n, h = Math.cos(e); m.color(inn ? mix(TONE.night2, hex('#7A5FD0'), q / rows) : mix(hex('#6E78E8'), hex('#A9A0FF'), q / rows), inn ? 0.6 : GLOW); m.v(Math.sin(a) * h * r, DOME.top + 0.85 + Math.sin(e) * r * 0.86, Math.cos(a) * h * r, Math.sin(a) * h * s, Math.sin(e) * s, Math.cos(a) * h * s); } for (let q = 0; q < rows; q++) for (let k = 0; k < n; k++) { const a = base + q * w + k, b = a + w; if (inn) { m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); } else { m.tri(a, a + 1, b); m.tri(a + 1, b + 1, b); } } };
    for (const a of [0, Math.PI]) { shell(a, a + Math.PI, R, false); shell(a, a + Math.PI, R - 0.25, true); }
    if (d < 2) { for (const a of [0, Math.PI]) for (const s of [-1, 1]) { m.color(GOLD, 0.5).tube(curve(S(d, 10, 6), (t) => { const e = t * 1.36, g = Math.min(1.45, Math.asin(Math.min(1, 0.62 / Math.max(0.12, Math.cos(e)) * 1.7 / R))) * s + a; return [Math.sin(g) * Math.cos(e) * R, DOME.top + 0.85 + Math.sin(e) * R * 0.86, Math.cos(g) * Math.cos(e) * R]; }), 0.14, 5); }
      for (let k = 0; k < S(d, 26, 12); k++) { const a = k * 2.399, e = 0.15 + ((k * 0.618) % 1) * 1.1; if (Math.abs(Math.sin(a)) * Math.cos(e) < 0.24) continue; m.color(k % 3 ? C.butter : W, 0.95).ball(Math.sin(a) * Math.cos(e) * (R + 0.02), DOME.top + 0.85 + Math.sin(e) * R * 0.863, Math.cos(a) * Math.cos(e) * (R + 0.02), 0.2, 0.2, 0.2, 6, 4); m.ball(Math.sin(a) * Math.cos(e) * (R - 0.3), DOME.top + 0.85 + Math.sin(e) * (R - 0.3) * 0.86, Math.cos(a) * Math.cos(e) * (R - 0.3), 0.13, 0.13, 0.13, 5, 3); } }
    // the telescope: brass and pearl, looking out over the garden of the sky
    m.color(C.lilac).lathe(0, 0.44, 0, [[0, 1.5], [0.4, 1.35], [0.5, 0.7], [2.2, 0.5], [2.4, 0.75]], S(d, 20, 10, 6)); const dir = [0, 0.78, 0.62], P = (t) => [0, 3.4 + dir[1] * t, dir[2] * t]; const tube = (a, b, r, r2, c, e) => m.color(c, e).loft([{ p: P(a), rx: r }, { p: P(b), rx: r2 }], S(d, 20, 11, 6));
    tube(-2.2, -1.4, 0.34, 0.42, GOLD, 0.4); tube(-1.4, 1.4, 0.62, 0.66, TONE.pearl); tube(1.4, 1.75, 0.82, 0.82, GOLD, 0.4); tube(1.75, 5.2, 0.76, 0.86, hex('#FFC1D8')); tube(5.2, 5.6, 1.04, 1.08, GOLD, 0.4); tube(5.6, 5.66, 0.86, 0.8, C.sky, 0.9); if (d < 2) m.color(GOLD, 0.4).tube([P(-2.2), [0, 1.75, -1.75]], 0.2, 7);
    shine(m, 0); m.pop();
    // the orrery's pedestal (the planets turn, see the game)
    m.color(TONE.pearl).lathe(ORRERY.x, -0.1, ORRERY.z, [[0, 1.5], [0.3, 1.35], [0.45, 0.8], [2, 0.42], [2.4, 0.7], [2.5, 0.05]], S(d, 22, 12, 7)); m.color(GOLD, 0.5).cyl(ORRERY.x, 2.3, ORRERY.z, 0.12, 1.7, 7);
    tree(m, d, 13, 0, -3, 1.1, { crown: C.lilac, seed: 2, trunk: hex('#8D7BC8'), fruit: [(M, D, a, b, c, q) => M.color(C.butter, 0.95).ball(a, b, c, 0.2, 0.2, 0.2, 6, 4), S(d, 10, 6, 0)] });
    for (const [x, z] of [[-8, 11.5], [8, 11.5]]) lamp(m, d, x, 0, z, 2.6, C.butter);
    if (d < 2) for (let k = 0; k < S(d, 22, 11); k++) { const a = k * 2.399 + 0.4, q = 11 + (k * 2.3) % 10, x = Math.sin(a) * q, z = Math.cos(a) * q; if (Math.hypot(x, z + 10.5) < 9.5 || Math.hypot(x + 12.5, z - 2.5) < 5 || Math.abs(x) < 2.4) continue; bloom(m, d, x, 0, z, 1, [C.butter, C.lilac, W][k % 3]); }
  },
});

// ---------------------------------------------------------------- the Moon Perch
const M0 = T.moon;
export const CRESCENT = { x: 3, y: 19.5, z: -13, R: 15.5 };
/** the middle of the crescent's body at bearing a (0 = right, anticlockwise), and how thick it is there */
export const moonAt = (a) => { const u = (a - 0.95) / 4.38, k = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI); return [CRESCENT.x + Math.cos(a) * CRESCENT.R * (1 - 0.17 * k), CRESCENT.y + Math.sin(a) * CRESCENT.R * (1 - 0.17 * k), CRESCENT.z, 0.35 + 5.4 * k ** 0.85]; };
export const SWING = { x: CRESCENT.x + 5.6, z: CRESCENT.z, top: 0, seat: 1.05 };
const PERCH_Y = CRESCENT.y + CRESCENT.R + 1.7;
export const PERCH = { x: moonAt(2.05)[0], z: CRESCENT.z, y: PERCH_Y + 0.35, r: 3 };
SWING.top = moonAt(1.12)[1] - 0.6; SWING.x = moonAt(1.12)[0];
const PILLOW = [[10.5, 9.5, 1.9, C.blush], [15.2, 4.2, 1.6, C.lilac], [7.2, 14.4, 1.5, C.butter]];
PROPS.skymoon = sky({
  solids: [floor(0, 0, M0.r, 0), floor(PERCH.x, PERCH.z, PERCH.r, PERCH.y), ...[2.9, 3.4, 3.9, 4.4].map((a) => { const [x, y, z, r] = moonAt(a); return { x, z, r: r * 0.85, y0: Math.max(0, y - r), y1: y + r * 0.6 }; }), ...PILLOW.map(([x, z, r]) => ({ x, z, r, y0: 0, y1: 0.9, bounce: 1 }))],
  build(m, d) {
    const r = M0.r, B = [[0, -4.6, 0, r * 0.88, 0.2], [0, -8, 0, r * 0.6, 0.5]], n = 10; for (let k = 0; k < n; k++) { const a = k / n * TAU, q = 1 + 0.3 * noise(k * 3.3, 7); B.push([Math.sin(a) * r * 0.9, -3.4, Math.cos(a) * r * 0.9, 5.6 * q, 0.62], [Math.sin(a + 0.3) * r * 0.55, -8.5, Math.cos(a + 0.3) * r * 0.55, 6 * q, 0.8]); }
    cloud(m, d, B, { cell: 2.3, cap: -0.55, warm: hex('#FAD9C0'), top: hex('#F3EADF'), low: hex('#BFAEF2') });
    const way = pathTo([[0, 23], [0, 4], [5, -8]], 1.6); m.set({ ground: KEEP }); web(m, S(d, 13, 7, 5), S(d, 44, 24, 14), (k, a) => { const N = S(d, 10, 5, 3), q = k <= N ? (k / N) * r : r + [0, 0.9, 1.1][k - N], x = Math.sin(a) * q, z = Math.cos(a) * q; return [x, k <= N ? 0 : [0, -0.5, -1.6][k - N], z, way(x, z) ? hex('#FFCB80') : mix(hex('#F3E3CC'), hex('#D9CBF6'), Math.min(1, 1.2 * noise(x * 0.17, z * 0.17 + 5)))]; }); m.set({ ground: 0 });
    // the moon: plump and golden, asleep and smiling
    { const N = S(d, 46, 26, 15), K = S(d, 24, 14, 8), base = m.count, A0 = 0.95, A1 = 0.95 + 4.38; m.set({ sparkle: d < 2 ? 0.25 : 0, gloss: 0.4 });
      for (let k = 0; k <= N; k++) { const a = A0 + (A1 - A0) * k / N, [x, y, z, t] = moonAt(a), c = Math.cos(a), s = Math.sin(a), rr = k === 0 || k === N ? 0.04 : t, e = (moonAt(Math.min(A1, a + 0.05))[3] - moonAt(Math.max(A0, a - 0.05))[3]) / (0.1 * CRESCENT.R); for (let q = 0; q <= K; q++) { const h = q / K * TAU, u = Math.cos(h), w = Math.sin(h), l = Math.hypot(1, e), n = [(c * u + s * e) / l, (s * u - c * e) / l, w / l], f = n[1] * 0.5 + 0.5; m.color([1, 1, 1], 0.8); m.v(x + c * u * rr, y + s * u * rr, z + w * rr * 0.9, ...n, 0, 0, mix(mix(hex('#FFC18A'), hex('#FFE59C'), Math.min(1, f * 1.7)), hex('#FFFAE0'), Math.max(0, f * 2 - 1))); } }
      for (let k = 0; k < N; k++) for (let q = 0; q < K; q++) { const a = base + k * (K + 1) + q, b = a + K + 1; m.tri(a, b, a + 1); m.tri(a + 1, b, b + 1); } shine(m, 0); }
    if (d < 2) for (const [a, h, r] of [[2.35, 0.8, 0.9], [2.62, 1.35, 0.6], [3.95, 1.0, 1.0], [4.35, 1.5, 0.6], [4.2, 0.6, 0.45]]) { const [x, y, z, t] = moonAt(a), u = Math.cos(h), w = Math.sin(h); m.color(hex('#FFE9B4')).ball(x + Math.cos(a) * u * t * 0.97, y + Math.sin(a) * u * t * 0.97, z + w * t * 0.87, r, r, 0.16, S(d, 18, 10), S(d, 8, 5)); } // soft craters
    { const f = moonAt(3.14), x = f[0], y = f[1], t = f[3], ink = hex('#8A4B6E'), on = (dx, dy) => f[2] + 0.9 * t * Math.sqrt(Math.max(0.05, 1 - (dx / t) ** 2)) - 0.02 * dy * dy; // a face on the round of her cheek
      for (const s of [-1, 1]) { const e = 0.35 + s * 1.95; m.push(x + e, y + 1.5, on(e, 1.5) + 0.02, s * 0.42); m.color(ink, 0.5).torus(0, 0, 0, 0.92, 0.2, S(d, 18, 10, 6), S(d, 7, 5, 3), Math.PI, TAU); if (d === 0) for (const q of [-1, 0, 1]) m.tube([[q * 0.6, -0.72 + Math.abs(q) * 0.12, 0], [q * 0.9, -1.12 + Math.abs(q) * 0.2, 0.05]], 0.1, 5, 0.03); m.pop(); m.push(x + 0.35 + s * 3.0, y - 0.4, on(0.35 + s * 3.0, 0.4), s * 0.7); m.color(C.rose, 0.6).ball(0, 0, 0, 0.8, 0.52, 0.2, S(d, 16, 9, 6), S(d, 9, 6, 4)); m.pop(); }
      m.color(ink, 0.5).torus(x + 0.35, y - 0.3, on(0.35, 0) + 0.06, 0.95, 0.19, S(d, 18, 10, 6), S(d, 7, 5, 3), Math.PI * 1.1, Math.PI * 1.9); }
    // a perch on her brow with a flag of hearts, stars hung from her horn
    m.color(TONE.pearl).lathe(PERCH.x, PERCH.y - 1.4, PERCH.z, [[0, 1.2], [1, PERCH.r], [1.4, PERCH.r], [1.401, 0.05]], S(d, 26, 14, 8)); m.color(GOLD, 0.7).torus(PERCH.x, PERCH.y - 0.15, PERCH.z, PERCH.r + 0.03, 0.17, S(d, 30, 16, 8), S(d, 6, 4, 3), 0, TAU, 'y');
    m.color(W).cyl(PERCH.x - 1.9, PERCH.y, PERCH.z - 1.4, 0.1, 5, S(d, 7, 5, 4)); m.color(C.rose, 0.7).extrude(heartOutline(0.95, S(d, 20, 14, 8)), 0.18, PERCH.x - 0.95, PERCH.y + 4.1, PERCH.z - 1.4); m.color(GOLD, 0.7).ball(PERCH.x - 1.9, PERCH.y + 5.1, PERCH.z - 1.4, 0.22, 0.22, 0.22, 7, 5);
    for (const [k, [a, l]] of [[1.75, 6], [2.05, 9.5], [1.48, 3.8], [2.4, 5.2]].entries()) { const [x, y, z, t] = moonAt(a), y0 = y - t * 0.8; m.color(W, 0.6).tube([[x, y0, z], [x, y0 - l, z]], 0.045, 3); m.push(x, y0 - l - 0.55, z, k); m.color([C.butter, C.rose, C.sky, C.lilac][k], 0.9).extrude(starOutline(0.8, 0.39), 0.32); m.pop(); }
    for (const [x, z, q, c] of PILLOW) { m.color(c).ball(x, 0.32, z, q, 0.6, q, S(d, 24, 13, 7), S(d, 10, 6, 4), (h) => mix(mix(c, C.plum, 0.15), mix(c, W, 0.4), h * 0.5 + 0.5)); if (d < 2) { m.color(GOLD, 0.6).ball(x, 0.94, z, 0.2, 0.1, 0.2, 8, 4); m.color(mix(c, W, 0.6)).torus(x, 0.32, z, q, 0.09, S(d, 26, 14), 5, 0, TAU, 'y'); } }
    for (const [x, z] of [[-3.2, 12], [3.2, 12], [-15, -4], [16.5, -3]]) lamp(m, d, x, 0, z, 2.6, C.butter);
    crystals(m, d, -8, -17, 1.8, [C.butter, C.peach]); crystals(m, d, 16.5, -11, 1.5, [C.lilac, C.butter]);
    if (d < 2) for (let k = 0; k < S(d, 18, 9); k++) { const a = k * 2.399 + 0.9, q = 9 + (k * 2.6) % 12, x = Math.sin(a) * q, z = Math.cos(a) * q; if (z < -6 || Math.abs(x) < 2.4 || PILLOW.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.6)) continue; bloom(m, d, x, 0, z, 1.1, [C.butter, W, C.blush][k % 3]); }
  },
});
