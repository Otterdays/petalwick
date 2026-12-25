// The dinosaurs of Fernwild Isle: all of them plush, round, smiling and toothless. The three big ones are here;
// hatchlings, the gentle flyer, babies and eggs are in fern-little.js. +z is forward and feet stand at y = 0.
import { TAU } from '../core/math.js';
import { C, mix, hex } from '../brand.js';
import { MeshBuilder, heartOutline } from '../gfx/meshbuilder.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';

const W = C.white, INK = hex('#33203F'), CREAM = hex('#FFF1DC'), BLUSH = hex('#FF93B4');
export const SKIN = 1, GLOSS = 5, GLOW = 6, PLUSH = 8, CLOTH = 0;
const HERO = 0.8, FAR = 0.4;
const both = (f) => [1, -1].flatMap(f);
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];

/** a little modelling kit: every bone number is counted from `base` */
export function kit(q, base = 0) {
  const m = new MeshBuilder(q < 1 ? FAR : HERO), fine = q >= 1;
  const use = (mat, bone, col) => { m.set({ mat, bone: base + bone, bone2: base + bone, weight: 0, tint: 0 }); m.color(col); return m; };
  const B = (bone, more) => ({ bone: base + bone, ...more });
  const plush = (shapes, o, bone = 0, col = W) => { use(PLUSH, bone, col); skin(m, shapes, o); };

  /**
   * two big friendly eyes on their own bone: a dark shining drop, a coloured light low down and two glints.
   * turn: how far each looks outward. lash: a happy little lash over each.
   */
  const eyes = (bone, x, y, z, r, iris = hex('#6E57D8'), turn = 0.45, lash = true) => {
    for (const s of [1, -1]) {
      m.push(s * x, y, z, s * turn);
      use(GLOSS, bone, INK).ball(0, 0, 0, r * 0.84, r, r * 0.52, fine ? 18 : 10, fine ? 12 : 7);
      if (fine) {
        use(GLOW, bone, iris).ball(s * r * 0.08, -r * 0.42, r * 0.34, r * 0.5, r * 0.4, r * 0.24, 12, 8);
        use(GLOW, bone, mix(iris, W, 0.55)).ball(s * r * 0.08, -r * 0.6, r * 0.44, r * 0.26, r * 0.16, r * 0.14, 9, 6);
        use(GLOW, bone, W).ball(-r * 0.22, r * 0.4, r * 0.42, r * 0.28, r * 0.31, r * 0.18, 11, 8);
        use(GLOW, bone, W).ball(r * 0.3, -r * 0.08, r * 0.46, r * 0.13, r * 0.13, r * 0.1, 7, 5);
        if (lash) for (const [a, h] of [[0.55, 1.0], [0.85, 0.72]]) use(SKIN, bone, INK).tube([[s * r * a * 0.78, r * h * 0.78, r * 0.34], [s * r * (a + 0.28), r * (h + 0.1), r * 0.24], [s * r * (a + 0.5), r * (h + 0.34), r * 0.08]], r * 0.075, 5, r * 0.025);
      } else use(GLOW, bone, W).ball(-r * 0.2, r * 0.34, r * 0.46, r * 0.3, r * 0.32, r * 0.2, 6, 4);
      m.pop();
    }
  };
  /** a wide happy mouth: a soft line with turned-up corners */
  const smile = (bone, y, z, w, thick, sag = 0.35, bend = 0.3) => {
    use(SKIN, bone, mix(INK, BLUSH, 0.25));
    m.tube([-1, -0.72, -0.4, 0, 0.4, 0.72, 1].map((t) => [t * w, y + t * t * w * sag, z - t * t * w * bend]), thick, fine ? 6 : 4);
  };
  return { m, use, B, plush, eyes, smile, fine, base };
}

/** the outside of an ellipsoid in a direction, pulled in by `sink` metres */
export const onBall = (c, r, d, sink = 0) => {
  const l = Math.hypot(...d), n = d.map((v) => v / l), t = 1 / Math.hypot(n[0] / r[0], n[1] / r[1], n[2] / r[2]) - sink;
  return [c[0] + n[0] * t, c[1] + n[1] * t, c[2] + n[2] * t];
};

// ================================================================ the long-neck, who carries everybody
const N = [[0, 4.05, 2.2], [0, 5.55, 3.5], [0, 6.95, 4.3], [0, 8.25, 4.9], [0, 9.35, 5.32]];
const T = [[0, 3.75, -2.2], [0, 3.0, -3.85], [0, 2.15, -5.35], [0, 1.45, -6.65], [0, 1.3, -7.6]];
const HEAD = { c: [0, 9.92, 5.85], r: [0.98, 0.9, 1.0] };
const EYE = onBall(HEAD.c, HEAD.r, [0.6, 0.24, 0.72], 0.04);
const LEG = [[1.2, 1.5], [-1.2, 1.5], [1.2, -1.5], [-1.2, -1.5]];
export const BIG_BONES = [
  ['body', -1, 0, 3.5, 0], ['neck1', 0, ...N[0]], ['neck2', 1, ...N[1]], ['neck3', 2, ...N[2]], ['neck4', 3, ...N[3]], ['head', 4, ...N[4]], ['eyes', 5, 0, EYE[1], EYE[2]],
  ['tail1', 0, ...T[0]], ['tail2', 7, ...T[1]], ['tail3', 8, ...T[2]],
  ...LEG.flatMap(([x, z], k) => [['leg' + k, 0, x, 3.0, z], ['shin' + k, 10 + k * 2, x, 1.55, z]]),
];
/** the top of the long-neck's back at x, z (modelled pose) */
const backTop = (x, z) => Math.max(...[[0, 3.5, 0.05, 1.78, 1.66, 2.5], [0, 3.62, 1.5, 1.45, 1.46, 1.3], [0, 3.48, -1.45, 1.52, 1.46, 1.38]].map(([cx, cy, cz, a, b, c]) => {
  const k = 1 - ((x - cx) / a) ** 2 - ((z - cz) / c) ** 2; return k > 0 ? cy + b * Math.sqrt(k) : 0;
}));
/** five cushions, [x, seat height, z] */
export const BIG_SEATS = [[0, 1.45], [-0.74, 0.35], [0.74, 0.35], [-0.74, -0.95], [0.74, -0.95]].map(([x, z]) => [x, backTop(x, z) + 0.2, z]);
export const BIG_HEAD_AT = HEAD.c;
/** from the tip of the nose up over the head and down the neck to the shoulders: the way up, when she bows */
export const BIG_CLIMB = [[5, [0, 10.45, 6.9]], [5, [0, 10.9, 5.9]], [5, [0, 10.4, 4.95]], [4, [0, 9.3, 4.6]], [3, [0, 8.1, 4.0]], [2, [0, 6.85, 3.3]], [1, [0, 5.75, 2.3]]];

export function buildBig(q = 1) {
  const { m, use, B, plush, eyes, smile, fine } = kit(q);
  const col = hex('#8DBBF8'), col2 = hex('#A6CDFB'), spot = hex('#B59CFA'), belly = CREAM, rose = hex('#FF9AC2');
  const c = { col }, seg = (a, b, ra, rb, bone, k = col) => limb(a, b, ra, rb, B(bone, { col: k, melt: 0.22 }));
  const shapes = [
    ball(0, 3.5, 0.05, 1.78, 1.66, 2.5, B(0, c)), ball(0, 3.62, 1.5, 1.45, 1.46, 1.3, B(0, c)), ball(0, 3.48, -1.45, 1.52, 1.46, 1.38, B(0, c)),
    seg(N[0], N[1], 1.04, 0.8, 1), seg(N[1], N[2], 0.8, 0.66, 2), seg(N[2], N[3], 0.66, 0.58, 3), seg(N[3], N[4], 0.58, 0.56, 4),
    ball(...HEAD.c, ...HEAD.r, B(5, { col, melt: 0.2 })), ball(0, 9.62, 6.55, 0.74, 0.54, 0.66, B(5, { col: col2, melt: 0.26 })),
    seg(T[0], T[1], 1.12, 0.74, 7), seg(T[1], T[2], 0.74, 0.47, 8), seg(T[2], T[3], 0.47, 0.25, 9), seg(T[3], T[4], 0.25, 0.14, 9),
    ...LEG.flatMap(([x, z], k) => [
      limb([x * 0.95, 3.15, z], [x, 1.55, z], 0.82, 0.62, B(10 + k * 2, { col, melt: 0.3 })),
      limb([x, 1.55, z], [x, 0.55, z], 0.6, 0.58, B(11 + k * 2, { col, melt: 0.16 })),
      ball(x, 0.4, z + 0.1, 0.7, 0.42, 0.74, B(11 + k * 2, { col: mix(col, spot, 0.35), melt: 0.18 })),
    ]),
    // ears like two little petals
    ...both((s) => [ball(s * 0.98, 10.55, 5.55, 0.3, 0.34, 0.2, B(5, { col, melt: 0.14 })), patch(s * 1.02, 10.6, 5.72, 0.2, 0.23, 0.14, rose)]),
    // a cream front, from chin to tail
    patch(0, 2.0, 0.1, 1.32, 0.86, 2.55, belly), patch(0, 2.95, 2.35, 0.86, 1.0, 0.7, belly),
    ...[0.12, 0.37, 0.62, 0.87].flatMap((t) => [0, 1, 2].map((i) => { const a = N[i], b = N[i + 1], p = a.map((v, j) => v + (b[j] - v) * t), r = [0.92, 0.72, 0.62][i]; return patch(p[0], p[1] - r * 0.52, p[2] + r * 0.78, r * 0.62, r * 0.55, r * 0.5, belly); })),
    patch(0, 9.18, 6.45, 0.62, 0.34, 0.62, belly),
    // lilac freckles
    ...both((s) => [[1.35, 4.55, 0.7, 0.42], [1.62, 3.9, -0.35, 0.3], [1.1, 4.75, -1.5, 0.4], [1.45, 4.15, -2.1, 0.24], [1.3, 4.3, 1.7, 0.22], [0.55, 6.2, 3.45, 0.2], [0.5, 7.5, 4.15, 0.16], [0.62, 3.3, -3.4, 0.24]].map(([x, y, z, r]) => patch(s * x, y, z, r, r, r * 1.1, spot))),
    ...both((s) => [patch(...onBall([0, 9.66, 6.2], [0.98, 0.7, 0.9], [s * 0.78, -0.2, 0.52]), 0.24, 0.17, 0.2, BLUSH)]),
  ];
  plush(shapes, { cell: 0.167, melt: 0.3, shade: 0.24 });

  eyes(6, EYE[0], EYE[1], EYE[2], 0.33, hex('#7A5FE0'), 0.66);
  smile(5, 9.5, 7.24, 0.46, 0.042, 0.46, 0.42);
  for (const s of [-1, 1]) { const q = onBall([0, 9.66, 6.2], [0.98, 0.72, 0.94], [s * 0.82, -0.14, 0.55], 0.03); use(SKIN, 5, hex('#FF9EC0')); m.push(q[0], q[1], q[2], s * 0.95); m.ball(0, 0, 0, 0.21, 0.14, 0.07, fine ? 14 : 8, fine ? 8 : 5); m.pop(); }
  for (const s of [-1, 1]) use(SKIN, 5, mix(col, INK, 0.55)).ball(s * 0.2, 9.86, 7.13, 0.055, 0.042, 0.03, 8, 5);

  // soft round petals down the back of the neck and along the tail
  const petal = (bone, p, up, fwd, r, k) => {
    const tip = [p[0], p[1] + up[1] * r * 1.55, p[2] + up[2] * r * 1.55];
    use(SKIN, bone, k).loft([
      { p: [p[0], p[1] - up[1] * r * 0.35, p[2] - up[2] * r * 0.35], rx: r * 0.34, rz: r * 0.62 }, { p: [p[0], p[1] + up[1] * r * 0.55, p[2] + up[2] * r * 0.55], rx: r * 0.3, rz: r * 0.9 },
      { p: [p[0], p[1] + up[1] * r * 1.2, p[2] + up[2] * r * 1.2], rx: r * 0.22, rz: r * 0.66 }, { p: tip, rx: r * 0.03, rz: r * 0.08 },
    ], fine ? 9 : 6);
  };
  for (let i = 0; i < 4; i++) for (const [j, t] of [0.22, 0.72].entries()) {
    const a = N[i], b = N[i + 1], p = a.map((v, k) => v + (b[k] - v) * t), d = [0, b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[1], d[2]), up = [0, d[2] / l, -d[1] / l], r = [1.04, 0.8, 0.66, 0.58][i] - 0.05 - t * 0.1;
    petal(i + 1, [0, p[1] + up[1] * r, p[2] + up[2] * r], up, d, 0.34 - i * 0.025 - j * 0.015, (i * 2 + j) % 2 ? C.butter : rose);
  }
  for (let i = 0; i < 3; i++) for (const [j, t] of [0.2, 0.7].entries()) {
    const a = T[i], b = T[i + 1], p = a.map((v, k) => v + (b[k] - v) * t), d = [b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), up = [0, -d[1] / l, d[0] / l], r = [1.12, 0.74, 0.47][i] - t * 0.3;
    petal(i + 7, [0, p[1] + up[1] * r * 0.9, p[2] + up[2] * r * 0.9], up, d, 0.36 - i * 0.07 - j * 0.03, (i * 2 + j) % 2 ? rose : C.butter);
  }
  // a sprig and a five-petal flower behind one ear
  use(SKIN, 5, hex('#57C58C')).loft([{ p: [0.12, 10.78, 5.72], rx: 0.05 }, { p: [0.42, 11.18, 5.45], rx: 0.2, rz: 0.04 }, { p: [0.62, 11.3, 5.18], rx: 0.02 }], fine ? 8 : 5);
  use(SKIN, 5, hex('#8EE09A')).loft([{ p: [-0.05, 10.8, 5.7], rx: 0.05 }, { p: [-0.22, 11.22, 5.5], rx: 0.16, rz: 0.04 }, { p: [-0.36, 11.36, 5.28], rx: 0.02 }], fine ? 8 : 5);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; use(SKIN, 5, rose).ball(0.42 + Math.cos(a) * 0.2, 10.77 + Math.sin(a) * 0.2, 6.05, 0.16, 0.16, 0.07, fine ? 10 : 6, fine ? 7 : 4); }
  use(GLOSS, 5, C.gold).ball(0.42, 10.77, 6.12, 0.11, 0.11, 0.08, 10, 6);

  // toes, round as beans
  LEG.forEach(([x, z], k) => { for (const t of fine ? [-1, 0, 1] : [0]) use(GLOSS, 11 + k * 2, CREAM).ball(x + t * 0.3, 0.19, z + 0.78 - Math.abs(t) * 0.1, fine ? 0.14 : 0.36, 0.17, 0.11, 10, 7); });

  // ---- the saddle: a ribbon round the middle and five flower cushions
  for (const [z, k] of [[0.95, C.rose], [-0.3, C.lilac]]) {
    const pts = []; const a = 1.78 * Math.sqrt(1 - ((z - 0.05) / 2.5) ** 2) + 0.07, b = 1.66 * Math.sqrt(1 - ((z - 0.05) / 2.5) ** 2) + 0.07;
    for (let i = 0; i <= (fine ? 28 : 14); i++) { const t = (i / (fine ? 28 : 14)) * TAU; pts.push([Math.cos(t) * a, 3.5 + Math.sin(t) * b, z]); }
    use(CLOTH, 0, k).tube(pts, 0.11, fine ? 7 : 4);
  }
  for (const [k, [x, y, z]] of BIG_SEATS.entries()) {
    const col1 = [C.rose, C.butter, C.mint, C.lilac, C.peach][k], lift = y - 0.12;
    for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU + k; use(CLOTH, 0, col1).ball(x + Math.cos(t) * 0.3, lift - 0.04, z + Math.sin(t) * 0.3, 0.2, 0.11, 0.2, fine ? 10 : 6, fine ? 6 : 4); }
    use(CLOTH, 0, mix(col1, W, 0.55)).ball(x, lift, z, 0.34, 0.14, 0.34, fine ? 14 : 8, fine ? 7 : 4);
    if (fine) use(GLOSS, 0, C.gold).ball(x, lift + 0.13, z, 0.055, 0.035, 0.055, 7, 4);
  }
  use(GLOSS, 0, C.gold).extrude(heartOutline(0.34, fine ? 18 : 10), 0.16, 0, backTop(0, 2.05) + 0.3, 2.05); // a little handle bow at the front
  return m.packRigged();
}

// ================================================================ the three-horned one, round as a bun
const THEAD = { c: [0, 1.56, 1.45], r: [0.7, 0.64, 0.62] };
const TEYE = onBall(THEAD.c, THEAD.r, [0.56, 0.2, 0.8], 0.02);
export const TRIKE_BONES = [
  ['body', -1, 0, 1.2, -0.1], ['head', 0, 0, 1.4, 0.85], ['eyes', 1, 0, TEYE[1], TEYE[2]], ['tail', 0, 0, 1.15, -1.1],
  ...[[0.56, 0.6], [-0.56, 0.6], [0.58, -0.72], [-0.58, -0.72]].map(([x, z], k) => ['leg' + k, 0, x, 1.0, z]),
];
export const TRIKE_SEATS = [[0, 2.14, 0.08], [0, 2.1, -0.66]];
export const TRIKE_MOUTH = [0, 1.22, 2.35];
export function buildTrike(q = 1, base = 0) {
  const { m, use, B, plush, eyes, smile, fine } = kit(q, base);
  const col = hex('#FFAE93'), col2 = hex('#FFC3AC'), spot = hex('#FF8F86'), c = { col };
  plush([
    ball(0, 1.2, -0.22, 0.98, 0.85, 1.12, B(0, c)), ball(0, 1.24, 0.42, 0.84, 0.78, 0.74, B(0, c)),
    ...[[0.56, 0.6], [-0.56, 0.6], [0.58, -0.72], [-0.58, -0.72]].flatMap(([x, z], k) => [
      limb([x * 0.9, 1.0, z], [x * 1.05, 0.35, z], 0.37, 0.31, B(4 + k, { col, melt: 0.16 })), ball(x * 1.06, 0.23, z + 0.07, 0.39, 0.25, 0.42, B(4 + k, { col: col2, melt: 0.1 }))]),
    limb([0, 1.3, 0.72], [0, 1.52, 1.25], 0.56, 0.52, B(1, c)), ball(...THEAD.c, ...THEAD.r, B(1, { col, melt: 0.14 })), ball(0, 1.34, 1.93, 0.47, 0.38, 0.42, B(1, { col: col2, melt: 0.16 })),
    limb([0, 1.18, -1.05], [0, 0.82, -1.98], 0.48, 0.11, B(3, { col, melt: 0.2 })),
    patch(0, 0.62, 0.0, 0.66, 0.42, 1.15, CREAM), patch(0, 0.9, 0.95, 0.5, 0.45, 0.4, CREAM), patch(0, 1.12, 2.1, 0.36, 0.2, 0.34, CREAM),
    ...both((s) => [[0.78, 1.68, -0.35, 0.22], [0.62, 1.9, -0.7, 0.16], [0.86, 1.45, 0.25, 0.14], [0.5, 1.55, -1.2, 0.14]].map(([x, y, z, r]) => patch(s * x, y, z, r, r, r, spot))),
    ...both((s) => [patch(...onBall(THEAD.c, THEAD.r, [s * 0.82, -0.28, 0.6]), 0.17, 0.12, 0.15, BLUSH)]),
  ], { cell: 0.07, melt: 0.2, shade: 0.24 });

  // the frill: a great soft fan with a scalloped edge and a flower in the middle of each side
  const rose = hex('#FF8FB8'), FY = 1.98, FZ = 0.98;
  plush([ball(0, FY, FZ, 1.0, 0.8, 0.17, B(1, { col: rose })), ball(0, FY - 0.5, FZ + 0.12, 0.66, 0.42, 0.22, B(1, { col, melt: 0.2 })),
    patch(0, FY + 0.05, FZ, 0.7, 0.56, 0.5, hex('#D3A6FF')), patch(0, FY, FZ, 0.46, 0.36, 0.5, hex('#FFD9E8'))], { cell: 0.065, melt: 0.1, shade: 0.2 });
  for (let k = 0; k < 9; k++) { const a = -0.22 + (k / 8) * (Math.PI + 0.44); use(SKIN, 1, k % 2 ? C.butter : mix(C.butter, W, 0.45)).ball(Math.cos(a) * 0.98, FY + Math.sin(a) * 0.78, FZ, 0.17, 0.17, 0.14, fine ? 12 : 7, fine ? 8 : 5); }
  if (fine) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; use(SKIN, 1, W).ball(s * 0.58 + Math.cos(a) * 0.09, 2.33 + Math.sin(a) * 0.09, FZ + 0.18, 0.07, 0.07, 0.035, 8, 5); use(GLOSS, 1, C.gold).ball(s * 0.58, 2.33, FZ + 0.21, 0.05, 0.05, 0.035, 8, 5); }

  // three horns, stubby and round at the tips
  const horn = (a, b, c2, r0, r1) => {
    use(GLOSS, 1, CREAM).tube([a, b, c2], r0, fine ? 12 : 6, r1);
    m.color(mix(C.butter, W, 0.3)).ball(...c2, r1 * 1.12, r1 * 1.12, r1 * 1.12, fine ? 10 : 6, fine ? 7 : 4);
  };
  for (const s of [-1, 1]) horn([s * 0.27, 1.98, 1.66], [s * 0.36, 2.27, 1.9], [s * 0.42, 2.46, 2.14], 0.15, 0.078);
  horn([0, 1.58, 2.25], [0, 1.76, 2.4], [0, 1.94, 2.45], 0.13, 0.07);

  eyes(2, TEYE[0], TEYE[1], TEYE[2], 0.19, hex('#4FA8C8'), 0.52);
  smile(1, 1.2, 2.33, 0.27, 0.022, 0.45, 0.45);
  for (const s of [-1, 1]) use(SKIN, 1, mix(col, INK, 0.5)).ball(s * 0.13, 1.45, 2.34, 0.03, 0.025, 0.02, 7, 5);

  [[0.56, 0.6], [-0.56, 0.6], [0.58, -0.72], [-0.58, -0.72]].forEach(([x, z], k) => { for (const t of fine ? [-1, 0, 1] : [0]) use(GLOSS, 4 + k, CREAM).ball(x * 1.06 + t * 0.18, 0.11, z + 0.45 - Math.abs(t) * 0.06, fine ? 0.085 : 0.22, 0.1, 0.07, 9, 6); });

  // saddle
  const band = []; for (let i = 0; i <= (fine ? 26 : 13); i++) { const t = (i / (fine ? 26 : 13)) * TAU; band.push([Math.cos(t) * 1.02, 1.21 + Math.sin(t) * 0.9, -0.22]); }
  use(CLOTH, 0, C.lilac).tube(band, 0.07, fine ? 6 : 4);
  for (const [k, [x, y, z]] of TRIKE_SEATS.entries()) {
    for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU + k; use(CLOTH, 0, k ? C.sky : C.mint).ball(x + Math.cos(t) * 0.25, y - 0.13, z + Math.sin(t) * 0.25, 0.17, 0.09, 0.17, fine ? 10 : 6, fine ? 6 : 4); }
    use(CLOTH, 0, C.butter).ball(x, y - 0.09, z, 0.3, 0.11, 0.3, fine ? 14 : 8, fine ? 7 : 4);
  }
  use(GLOSS, 0, C.gold).tube([[-0.3, 2.14, 0.5], [-0.14, 2.36, 0.52], [0.14, 2.36, 0.52], [0.3, 2.14, 0.5]], 0.045, fine ? 7 : 4);
  return m.packRigged();
}

// ================================================================ the chime-back
const SHEAD = { c: [0, 1.3, 1.86], r: [0.52, 0.48, 0.5] };
const SEYE = onBall(SHEAD.c, SHEAD.r, [0.68, 0.22, 0.72], 0.02);
const SLEG = [[0.5, 0.55], [-0.5, 0.55], [0.54, -0.8], [-0.54, -0.8]];
/** nine plates: [z, height, foot of the plate, a little left or right] */
export const PLATES = [1.12, 0.78, 0.42, 0.04, -0.36, -0.76, -1.15, -1.54, -1.92].map((z, k) => {
  const top = Math.max(...[[1.05, -0.15, 0.78, 1.3], [1.32, -0.4, 0.64, 0.8]].map(([cy, cz, ry, rz]) => { const q = 1 - ((z - cz) / rz) ** 2; return q > 0 ? cy + ry * Math.sqrt(q) : 0; }));
  const foot = z > 1 ? 1.55 : z < -1.4 ? (z < -1.7 ? 1.05 : 1.3) : Math.max(top, 1.55) - 0.04;
  return [z, [0.36, 0.5, 0.66, 0.76, 0.8, 0.72, 0.6, 0.46, 0.34][k], foot, (k % 2 ? 1 : -1) * 0.07];
});
export const STEGO_BONES = [
  ['body', -1, 0, 1.05, -0.1], ['head', 0, 0, 1.05, 1.0], ['eyes', 1, 0, SEYE[1], SEYE[2]], ['tail', 0, 0, 1.05, -1.25],
  ...SLEG.map(([x, z], k) => ['leg' + k, 0, x, 0.85, z]),
  ...PLATES.map(([z, , y, x], k) => ['plate' + k, z < -1.3 ? 3 : 0, x, y, z]),
];
export function buildStego(q = 1, base = 0) {
  const { m, use, B, plush, eyes, smile, fine } = kit(q, base);
  const col = hex('#C3A6F5'), col2 = hex('#D5C0FA'), spot = hex('#A98BEE'), c = { col };
  plush([
    ball(0, 1.05, -0.15, 0.84, 0.79, 1.3, B(0, c)), ball(0, 1.32, -0.4, 0.66, 0.64, 0.8, B(0, c)),
    ...SLEG.flatMap(([x, z], k) => [limb([x * 0.9, 0.86, z], [x * 1.05, 0.3, z], 0.33, 0.27, B(4 + k, { col, melt: 0.14 })), ball(x * 1.06, 0.2, z + 0.06, 0.34, 0.22, 0.37, B(4 + k, { col: col2, melt: 0.08 }))]),
    limb([0, 1.02, 0.9], [0, 1.16, 1.55], 0.48, 0.35, B(1, c)), ball(...SHEAD.c, ...SHEAD.r, B(1, { col, melt: 0.14 })), ball(0, 1.15, 2.24, 0.34, 0.27, 0.32, B(1, { col: col2, melt: 0.12 })),
    limb([0, 1.08, -1.2], [0, 0.72, -2.25], 0.45, 0.19, B(3, { col, melt: 0.18 })), ball(0, 0.75, -2.38, 0.24, 0.22, 0.24, B(3, { col: CREAM, melt: 0.05 })),
    ...both((s) => [limb([s * 0.12, 0.76, -2.32], [s * 0.42, 0.98, -2.55], 0.1, 0.12, B(3, { col: CREAM, melt: 0.04 }))]),
    patch(0, 0.5, -0.05, 0.56, 0.42, 1.25, CREAM), patch(0, 0.82, 1.12, 0.42, 0.34, 0.42, CREAM), patch(0, 0.98, 2.3, 0.28, 0.16, 0.3, CREAM),
    ...both((s) => [[0.76, 1.3, -0.1, 0.2], [0.72, 1.12, -0.62, 0.13], [0.66, 1.55, 0.3, 0.13], [0.5, 1.02, -1.45, 0.14]].map(([x, y, z, r]) => patch(s * x, y, z, r, r, r, spot))),
    ...both((s) => [patch(...onBall(SHEAD.c, SHEAD.r, [s * 0.82, -0.3, 0.58]), 0.13, 0.09, 0.12, BLUSH)]),
  ], { cell: 0.062, melt: 0.18, shade: 0.24 });
  eyes(2, SEYE[0], SEYE[1], SEYE[2], 0.16, hex('#3FAE9A'), 0.72);
  smile(1, 1.04, 2.54, 0.17, 0.016, 0.5, 0.5);
  for (const s of [-1, 1]) use(SKIN, 1, mix(col, INK, 0.5)).ball(s * 0.09, 1.23, 2.55, 0.024, 0.02, 0.016, 7, 5);
  SLEG.forEach(([x, z], k) => { for (const t of fine ? [-1, 0, 1] : [0]) use(GLOSS, 4 + k, CREAM).ball(x * 1.06 + t * 0.15, 0.1, z + 0.4 - Math.abs(t) * 0.05, fine ? 0.07 : 0.19, 0.085, 0.06, 8, 5); });

  // the chiming plates: flat round petals, one colour each, with a paler heart
  PLATES.forEach(([z, h, y, x], k) => {
    const bone = 8 + k, main = RAINBOW[k % 6], rows = fine ? [[-0.12, 0.34], [0.14, 0.5], [0.42, 0.6], [0.7, 0.54], [0.9, 0.36], [1.0, 0.06]] : [[-0.12, 0.36], [0.4, 0.6], [0.8, 0.44], [1.0, 0.06]];
    use(GLOSS, bone, main).loft(rows.map(([t, w]) => ({ p: [x, y + h * t, z - t * t * h * 0.18], rx: t > 0.95 ? 0.02 : 0.085 - t * 0.02, rz: w * h * 0.78, col: mix(main, W, Math.max(0, t - 0.35) * 0.5) })), fine ? 14 : 8);
    for (const s of [-1, 1]) { use(GLOW, bone, mix(main, W, 0.62)); m.ball(x + s * 0.072, y + h * 0.5, z - h * 0.04, 0.022, h * 0.17, h * 0.15, fine ? 10 : 6, fine ? 7 : 4); }
  });
  return m.packRigged();
}
