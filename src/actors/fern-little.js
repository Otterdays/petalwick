// The small ones and the one that flies: feathered hatchlings, the gentle glider, the three babies and their eggs.
import { TAU } from '../core/math.js';
import { C, mix, hex } from '../brand.js';
import { heartOutline } from '../gfx/meshbuilder.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';
import { kit, onBall, SKIN, GLOSS, GLOW, CLOTH } from './dinos.js';

const W = C.white, INK = hex('#33203F'), CREAM = hex('#FFF1DC'), BLUSH = hex('#FF93B4'), BEAK = hex('#FFB46E');
const both = (f) => [1, -1].flatMap(f);

// ================================================================ hatchlings
export const CHICKS = 4;
export const CHICK_COATS = [['#FFDA6E', '#FF9CC0'], ['#FFA9CD', '#A98BFF'], ['#9FD4FF', '#FFC35E'], ['#A5EDBB', '#FF8FB0']].map((p) => p.map(hex));
const CHEAD = { c: [0, 0.6, 0.11], r: [0.215, 0.2, 0.19] };
const CEYE = onBall(CHEAD.c, CHEAD.r, [0.52, 0.12, 0.83], 0.008);
export const CHICK_BONES = [
  ['body', -1, 0, 0.3, 0], ['head', 0, 0, 0.46, 0.08], ['eyes', 1, 0, CEYE[1], CEYE[2]],
  ['wingL', 0, 0.18, 0.38, 0], ['wingR', 0, -0.18, 0.38, 0], ['legL', 0, 0.09, 0.2, 0], ['legR', 0, -0.09, 0.2, 0],
];
export const CHICK_N = CHICK_BONES.length;
export function buildChicks(q = 1) {
  const { m, fine } = kit(q, 0);
  for (let k = 0; k < CHICKS; k++) {
    const k0 = k * CHICK_N, [col, crest] = CHICK_COATS[k], belly = mix(col, W, 0.62);
    const at = (mat, bone, c) => { m.set({ mat, bone: k0 + bone, bone2: k0 + bone, weight: 0, tint: 0 }); m.color(c); return m; };
    const b = (bone, more) => ({ bone: k0 + bone, col, ...more });
    plushInto(m, k0, [
      ball(0, 0.32, -0.04, 0.215, 0.205, 0.235, b(0)), ball(0, 0.34, 0.08, 0.16, 0.165, 0.14, b(0)), ball(0, 0.33, -0.24, 0.09, 0.09, 0.1, b(0, { melt: 0.06 })),
      ball(...CHEAD.c, ...CHEAD.r, b(1, { melt: 0.05 })), ball(0, 0.54, 0.27, 0.098, 0.068, 0.09, b(1, { col: mix(col, W, 0.4), melt: 0.035 })),
      patch(0, 0.29, 0.15, 0.14, 0.16, 0.12, belly), patch(0, 0.52, 0.32, 0.09, 0.05, 0.07, belly),
      ...both((s) => [patch(...onBall(CHEAD.c, CHEAD.r, [s * 0.8, -0.28, 0.55]), 0.055, 0.04, 0.05, BLUSH)]),
    ], { cell: 0.031, melt: 0.06, shade: 0.18 });
    const eye = eyesInto(m, k0, fine);
    eye(2, CEYE[0], CEYE[1], CEYE[2], 0.064, hex('#8B5CF0'), 0.5, false);
    smileInto(m, k0, fine)(1, 0.515, 0.36, 0.042, 0.0055, 0.6, 0.5);
    // a tuft, and three tail feathers
    const feather = (bone, from, mid, tip, w, c) => { at(SKIN, bone, c).loft([{ p: from, rx: w * 0.5, rz: w * 0.4 }, { p: mid, rx: w * 1.05, rz: w * 0.7 }, { p: tip, rx: w * 0.3, rz: w * 0.2 }], fine ? 9 : 5); };
    for (const [x, len, c] of [[0, 0.19, crest], [-0.07, 0.13, mix(crest, W, 0.3)], [0.07, 0.14, mix(crest, W, 0.3)]]) feather(1, [x * 0.5, 0.76, 0.1], [x, 0.76 + len * 0.6, 0.08], [x * 1.5, 0.76 + len, -0.02], 0.04, c);
    for (const [x, c] of [[0, crest], [-0.11, col], [0.11, col]]) feather(0, [x * 0.3, 0.36, -0.28], [x, 0.47, -0.38], [x * 1.7, 0.62 - Math.abs(x) * 0.5, -0.42], 0.06, c);
    for (const [bone, s] of [[3, 1], [4, -1]]) { // soft little wings of three feathers
      for (const [y, z, len, c] of [[0.36, -0.01, 0.2, col], [0.31, -0.05, 0.19, mix(col, crest, 0.4)], [0.265, -0.07, 0.15, crest]]) feather(bone, [s * 0.17, y + 0.02, z + 0.07], [s * 0.26, y - 0.02, z - 0.01], [s * 0.28, y - 0.07, z - len * 0.7], 0.062, c);
    }
    for (const [bone, s] of [[5, 1], [6, -1]]) {
      at(GLOSS, bone, BEAK).tube([[s * 0.09, 0.2, 0], [s * 0.095, 0.035, 0.015]], 0.034, fine ? 8 : 4, 0.03);
      for (const t of fine ? [-1, 0, 1] : [0]) at(GLOSS, bone, BEAK).tube([[s * 0.095, 0.03, 0.02], [s * 0.095 + t * 0.045, 0.02, 0.11 - Math.abs(t) * 0.015]], fine ? 0.023 : 0.05, fine ? 6 : 4, fine ? 0.02 : 0.04);
    }
    if (fine) at(GLOSS, 1, C.gold).ball(0.1, 0.78, 0.16, 0.026, 0.026, 0.02, 7, 5);
  }
  return m.packRigged();
}

// the kit's plush, eyes and smile, but writing into a builder that already exists, at another bone number
function plushInto(m, base, shapes, o) { m.set({ mat: 8, bone: base, bone2: base, weight: 0, tint: 0 }); m.color(W); skin(m, shapes, o); }
function eyesInto(m, base, fine) {
  return (bone, x, y, z, r, iris, turn, lash) => {
    const use = (mat, c) => { m.set({ mat, bone: base + bone, bone2: base + bone, weight: 0, tint: 0 }); m.color(c); return m; };
    for (const s of [1, -1]) {
      m.push(s * x, y, z, s * turn);
      use(GLOSS, INK).ball(0, 0, 0, r * 0.84, r, r * 0.52, fine ? 14 : 8, fine ? 10 : 6);
      if (fine) {
        use(GLOW, iris).ball(s * r * 0.08, -r * 0.42, r * 0.34, r * 0.5, r * 0.4, r * 0.24, 9, 6);
        use(GLOW, W).ball(-r * 0.22, r * 0.4, r * 0.42, r * 0.29, r * 0.32, r * 0.18, 9, 6);
        use(GLOW, W).ball(r * 0.3, -r * 0.1, r * 0.46, r * 0.14, r * 0.14, r * 0.1, 6, 4);
        if (lash) use(SKIN, INK).tube([[s * -r * 0.55, r * 0.95, r * 0.18], [s * r * 0.2, r * 1.16, r * 0.14], [s * r * 0.9, r * 0.9, 0]], r * 0.09, 4, r * 0.05);
      } else use(GLOW, W).ball(-r * 0.2, r * 0.34, r * 0.46, r * 0.3, r * 0.32, r * 0.2, 5, 4);
      m.pop();
    }
  };
}
function smileInto(m, base, fine) {
  return (bone, y, z, w, thick, sag, bend) => {
    m.set({ mat: SKIN, bone: base + bone, bone2: base + bone, weight: 0, tint: 0 }); m.color(mix(INK, BLUSH, 0.25));
    m.tube([-1, -0.6, 0, 0.6, 1].map((t) => [t * w, y + t * t * w * sag, z - t * t * w * bend]), thick, fine ? 5 : 3);
  };
}

// ================================================================ the gentle glider
const FHEAD = { c: [0, 0.82, 1.9], r: [0.57, 0.53, 0.55] };
const FEYE = onBall(FHEAD.c, FHEAD.r, [0.55, 0.14, 0.82], 0.015);
export const FLY_BONES = [
  ['body', -1, 0, 0, 0], ['head', 0, 0, 0.3, 1.15], ['eyes', 1, 0, FEYE[1], FEYE[2]],
  ['wingL', 0, 0.55, 0.2, 0.2], ['tipL', 3, 2.85, 0.22, 0.1], ['wingR', 0, -0.55, 0.2, 0.2], ['tipR', 5, -2.85, 0.22, 0.1],
  ['tail', 0, 0, 0, -1.15],
];
export const FLY_N = FLY_BONES.length;
/** two places on the back, [x, seat height, z] */
export const FLY_SEATS = [[0, 0.78, 0.3], [0, 0.72, -0.55]];
export function buildFlyer(q = 1, base = 0) {
  const { m, use, B, plush, eyes, smile, fine } = kit(q, base);
  const col = hex('#FFA9C6'), col2 = hex('#FFC1D6'), sky = hex('#8FD8F6'), lilac = hex('#BFA6FF'), butter = C.butter, c = { col };
  plush([
    ball(0, 0, -0.1, 0.8, 0.68, 1.3, B(0, c)), ball(0, 0.04, 0.72, 0.63, 0.6, 0.64, B(0, c)),
    limb([0, 0.18, 0.95], [0, 0.62, 1.62], 0.44, 0.36, B(1, c)), ball(...FHEAD.c, ...FHEAD.r, B(1, { col, melt: 0.14 })),
    limb([0, 0.66, 2.3], [0, 0.55, 2.86], 0.25, 0.11, B(1, { col: hex('#FFD48C'), melt: 0.07 })),
    limb([0, 1.12, 1.78], [0, 1.6, 0.98], 0.22, 0.1, B(1, { col: lilac, melt: 0.09 })), ball(0, 1.62, 0.94, 0.17, 0.17, 0.19, B(1, { col: butter, melt: 0.05 })),
    limb([0, 0, -1.15], [0, -0.1, -2.2], 0.32, 0.09, B(7, { col, melt: 0.14 })),
    ...both((s) => [ball(s * 0.19, -0.1, -2.38, 0.24, 0.08, 0.27, B(7, { col: lilac, melt: 0.07 })), ball(s * 0.4, -0.55, 0.05, 0.19, 0.17, 0.28, B(0, { col: col2, melt: 0.12 }))]),
    patch(0, -0.45, 0.35, 0.6, 0.42, 1.25, CREAM), patch(0, 0.22, 1.35, 0.3, 0.34, 0.36, CREAM),
    ...both((s) => [patch(...onBall(FHEAD.c, FHEAD.r, [s * 0.82, -0.3, 0.56]), 0.15, 0.1, 0.13, BLUSH), patch(s * 0.62, 0.3, -0.55, 0.16, 0.16, 0.18, lilac), patch(s * 0.7, 0.1, -0.05, 0.12, 0.12, 0.13, lilac)]),
  ], { cell: 0.078, melt: 0.2, shade: 0.22 });
  eyes(2, FEYE[0], FEYE[1], FEYE[2], 0.175, hex('#4A8FE8'), 0.55);
  smile(1, 0.55, 2.62, 0.17, 0.016, 0.7, 0.9);
  for (const s of [-1, 1]) use(SKIN, 1, mix(col, INK, 0.5)).ball(s * 0.08, 0.76, 2.68, 0.028, 0.022, 0.02, 7, 5);

  // ---- wings: two soft lengths a side, scalloped and spotted, like a painted kite
  for (const [inner, outer, s] of [[3, 4, 1], [5, 6, -1]]) {
    const ring = (x, y, z, chord, thick, bone, two, w, k) => ({ p: [s * x, y, z], rx: chord, rz: thick, bone: base + bone, bone2: base + (two ?? bone), weight: w || 0, col: k });
    use(SKIN, inner, sky).loft([
      ring(0.4, 0.16, 0.14, 0.82, 0.16, 0, inner, 0.55, sky), ring(1.05, 0.22, 0.12, 0.98, 0.11, inner, inner, 0, sky),
      ring(1.9, 0.27, 0.1, 0.96, 0.09, inner, inner, 0, mix(sky, W, 0.18)), ring(2.85, 0.24, 0.08, 0.86, 0.08, inner, outer, 0.5, sky),
    ], fine ? 18 : 9, { capB: false });
    use(SKIN, outer, sky).loft([
      ring(2.85, 0.24, 0.08, 0.86, 0.08, inner, outer, 0.5, sky), ring(3.65, 0.23, -0.04, 0.72, 0.07, outer, outer, 0, mix(sky, lilac, 0.35)),
      ring(4.45, 0.2, -0.24, 0.48, 0.06, outer, outer, 0, mix(sky, lilac, 0.75)), ring(5.1, 0.17, -0.52, 0.07, 0.03, outer, outer, 0, lilac),
    ], fine ? 18 : 9, { capA: false });
    // the arm along the front edge
    const edge = [[0.5, 0.22, 0.9], [1.4, 0.33, 1.08], [2.85, 0.31, 0.93]];
    use(SKIN, inner, col).tube(edge.map(([x, y, z]) => [s * x, y, z]), 0.15, fine ? 9 : 5, 0.11);
    use(SKIN, outer, col).tube([[2.85, 0.31, 0.93], [3.9, 0.29, 0.54], [4.7, 0.23, 0.03], [5.12, 0.18, -0.48]].map(([x, y, z]) => [s * x, y, z]), 0.11, fine ? 8 : 5, 0.045);
    // scallops along the trailing edge, spots and a heart on top
    for (const [x, z, r, bone, k] of [[0.95, -0.82, 0.3, inner, 0], [1.6, -0.84, 0.31, inner, 1], [2.3, -0.8, 0.3, inner, 0], [3.05, -0.73, 0.27, outer, 1], [3.7, -0.7, 0.23, outer, 0], [4.3, -0.68, 0.18, outer, 1]]) {
      use(SKIN, bone, k ? butter : col2).ball(s * x, 0.22, z, r, 0.065, r * 0.82, fine ? 12 : 7, fine ? 6 : 4);
    }
    if (fine) for (const [x, z, r, bone] of [[1.25, -0.2, 0.17, inner], [2.25, 0.34, 0.13, inner], [3.4, -0.12, 0.14, outer], [4.1, -0.14, 0.09, outer]]) for (const up of [1, -1]) use(SKIN, bone, up > 0 ? W : col2).ball(s * x, 0.23 + up * 0.085, z, r, 0.022, r, 12, 4);
  }
  // cushions and a ribbon to hold
  for (const [k, [x, y, z]] of FLY_SEATS.entries()) {
    for (let i = 0; i < 6; i++) { const t = (i / 6) * TAU + k; use(CLOTH, 0, k ? C.butter : C.mint).ball(x + Math.cos(t) * 0.24, y - 0.14, z + Math.sin(t) * 0.24, 0.16, 0.085, 0.16, fine ? 9 : 6, fine ? 6 : 4); }
    use(CLOTH, 0, W).ball(x, y - 0.1, z, 0.28, 0.11, 0.28, fine ? 12 : 8, fine ? 7 : 4);
  }
  const band = []; for (let i = 0; i <= (fine ? 24 : 12); i++) { const t = (i / (fine ? 24 : 12)) * TAU; band.push([Math.cos(t) * 0.82, Math.sin(t) * 0.71, -0.12]); }
  use(CLOTH, 0, C.rose).tube(band, 0.065, fine ? 6 : 4);
  use(GLOSS, 0, C.gold).extrude(heartOutline(0.17, 14), 0.11, 0, 0.84, 0.92);
  return m.packRigged();
}

// ================================================================ three eggs and who is inside
export const EGGS = 3, EGG_BONES = [['shell', -1, 0, 0, 0], ['cap', 0, 0, 0.78, 0]];
export const EGG_COATS = [[hex('#FFF3E0'), hex('#B79CFF')], [hex('#DFF8EE'), hex('#FF8FB8')], [hex('#FFEFB0'), hex('#66C4F4')]];
const SEAM = 0.78;
export function buildEggs(q = 1, base = 8) {
  const { m, fine } = kit(q, base);
  const seg = fine ? 30 : 15, zig = (th) => Math.abs((((th / TAU) * 10) % 1 + 1) % 1 * 2 - 1) - 0.5;
  const seamAt = (i) => (r, th) => [1, r === i ? zig(th) * 0.13 : 0];
  EGG_COATS.forEach(([shell, spot], k) => {
    const k0 = base + k * EGG_BONES.length;
    const on = (b, mat, c, glow = 0) => { m.set({ mat, bone: k0 + b, bone2: k0 + b, weight: 0, tint: 0 }); m.color(c, glow); return m; };
    on(0, GLOSS, shell).lathe(0, 0, 0, [[0.03, 0.2], [0.11, 0.39], [0.3, 0.52], [0.52, 0.56], [SEAM, 0.49]], seg, { capB: false, wave: seamAt(4) });
    on(0, GLOSS, mix(shell, INK, 0.08)).lathe(0, 0, 0, [[SEAM, 0.485], [0.55, 0.53]], seg, { capB: false, wave: seamAt(0) }); // the inside of the cup (rings run downward, so it faces in)
    on(0, GLOW, C.butter).lathe(0, 0, 0, [[0.6, 0.52], [0.66, 0.3], [0.68, 0.03]], seg);
    on(1, GLOSS, shell).lathe(0, 0, 0, [[SEAM, 0.49], [1.0, 0.39], [1.17, 0.27], [1.27, 0.15], [1.32, 0.02]], seg, { capB: true, wave: seamAt(0) });
    on(1, GLOSS, mix(shell, INK, 0.08)).lathe(0, 0, 0, [[1.25, 0.14], [1.0, 0.38], [SEAM, 0.485]].map((q) => q), seg, { capB: false, wave: seamAt(2) }); // and inside the lid
    const prof = (y) => { const P = [[0.03, 0.2], [0.11, 0.39], [0.3, 0.52], [0.52, 0.56], [SEAM, 0.49], [1.0, 0.39], [1.17, 0.27], [1.32, 0.02]]; for (let i = 1; i < P.length; i++) if (y <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (y - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 0.02; };
    for (const [y, a, r, b] of [[0.28, 0.2, 0.12, 0], [0.5, 1.7, 0.1, 0], [0.33, 3.1, 0.085, 0], [0.55, 4.3, 0.13, 0], [0.25, 5.3, 0.1, 0], [0.98, 0.9, 0.095, 1], [1.08, 2.9, 0.075, 1], [0.93, 4.9, 0.11, 1]]) {
      const R = prof(y) - 0.012; m.push(Math.sin(a) * R, y, Math.cos(a) * R, a); on(b, GLOSS, spot).ball(0, 0, 0, r, r, 0.035, fine ? 12 : 7, fine ? 8 : 5); m.pop();
    }
    if (fine) on(0, GLOW, mix(spot, W, 0.4)).extrude(heartOutline(0.12, 14), 0.04, 0, 0.42, 0.555);
  });
  return m.packRigged();
}

// babies: a tiny long-neck, a tiny three-horn and a tiny chime-back. body, head, eyes, tail
export const BABY_N = 4;
const BH = [{ c: [0, 0.82, 0.3], r: [0.2, 0.19, 0.2] }, { c: [0, 0.48, 0.34], r: [0.23, 0.21, 0.2] }, { c: [0, 0.4, 0.38], r: [0.19, 0.17, 0.18] }];
const BE = BH.map((h) => onBall(h.c, h.r, [0.55, 0.16, 0.82], 0.008));
export const BABY_BONES = BH.map((h, k) => [['body', -1, 0, 0.26, 0], ['head', 0, 0, [0.42, 0.38, 0.32][k], 0.18], ['eyes', 1, 0, BE[k][1], BE[k][2]], ['tail', 0, 0, 0.26, -0.22]]);
export function buildBabies(q = 1, base = 14) {
  const { m, fine } = kit(q, base);
  [hex('#96C3FA'), hex('#FFB39A'), hex('#C7ACF7')].forEach((col, k) => {
    const k0 = base + k * BABY_N, c = (b, more) => ({ bone: k0 + b, col, ...more }), H = BH[k], E = BE[k];
    const shapes = [
      ball(0, 0.27, -0.02, 0.23, 0.2, 0.28, c(0)),
      ...[[0.14, 0.13], [-0.14, 0.13], [0.14, -0.15], [-0.14, -0.15]].map(([x, z]) => limb([x, 0.24, z], [x * 1.08, 0.07, z + 0.01], 0.09, 0.08, c(0, { melt: 0.05 }))),
      limb([0, 0.25, -0.22], [0, 0.17, k ? -0.45 : -0.55], 0.13, 0.04, c(3, { melt: 0.05 })),
      ball(...H.c, ...H.r, c(1, { melt: 0.05 })),
      patch(0, 0.14, 0.04, 0.17, 0.1, 0.28, CREAM), patch(0, H.c[1] - 0.09, H.c[2] + 0.17, 0.11, 0.07, 0.07, mix(col, CREAM, 0.7)),
      ...both((s) => [patch(...onBall(H.c, H.r, [s * 0.82, -0.3, 0.55]), 0.055, 0.04, 0.05, BLUSH)]),
    ];
    if (k === 0) shapes.push(limb([0, 0.34, 0.12], [0, 0.74, 0.27], 0.11, 0.09, c(1, { melt: 0.07 })));
    plushInto(m, k0, shapes, { cell: 0.036, melt: 0.07, shade: 0.18 });
    eyesInto(m, k0, fine)(2, E[0], E[1], E[2], [0.062, 0.067, 0.058][k], [hex('#7A5FE0'), hex('#4FA8C8'), hex('#3FAE9A')][k], 0.52, false);
    smileInto(m, k0, fine)(1, H.c[1] - 0.085, H.c[2] + H.r[2] * 0.95, 0.05, 0.006, 0.55, 0.5);
    const on = (b, mat, col2) => { m.set({ mat, bone: k0 + b, bone2: k0 + b, weight: 0, tint: 0 }); m.color(col2); return m; };
    if (k === 0) for (let i = 0; i < 3; i++) on(1, SKIN, i & 1 ? C.butter : BLUSH).ball(0, 0.96 - i * 0.14, 0.14 - i * 0.04, 0.03, 0.07, 0.05, 8, 5);
    if (k === 1) {
      on(1, SKIN, hex('#FF8FB8')).ball(0, 0.62, 0.17, 0.3, 0.24, 0.055, fine ? 18 : 10, fine ? 10 : 6);
      for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI; on(1, SKIN, C.butter).ball(Math.cos(a) * 0.29, 0.62 + Math.sin(a) * 0.23, 0.17, 0.055, 0.055, 0.045, 8, 5); }
      for (const s of [-1, 1]) on(1, GLOSS, CREAM).tube([[s * 0.09, 0.64, 0.45], [s * 0.13, 0.75, 0.53]], 0.042, fine ? 8 : 5, 0.028);
      on(1, GLOSS, CREAM).tube([[0, 0.5, 0.52], [0, 0.57, 0.6]], 0.034, fine ? 8 : 5, 0.022);
    }
    if (k === 2) for (const [z, h, i] of [[0.12, 0.13, 0], [-0.02, 0.17, 1], [-0.16, 0.15, 2], [-0.28, 0.1, 3]]) on(0, GLOSS, [C.rose, C.butter, C.mint, C.sky][i]).loft([{ p: [0, 0.42, z], rx: 0.03, rz: h * 0.3 }, { p: [0, 0.45 + h * 0.5, z - 0.01], rx: 0.03, rz: h * 0.6 }, { p: [0, 0.46 + h, z - 0.03], rx: 0.006, rz: 0.012 }], fine ? 9 : 6);
  });
  return m.packRigged();
}
