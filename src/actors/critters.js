// The wild little animals of the island. Geometry only: seven joints at most, turned by the critter shader
// (0 body, 1 and 2 wings or claws, 3 head, 4 tail, 5 and 6 legs). What they do is in src/game/wild.js.
// White parts marked "tint" take the animal's own colour. +z is forward, feet stand at y = 0.
import { MeshBuilder, heartOutline } from '../gfx/meshbuilder.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';
import { C, CRITTER as K, mix } from '../brand.js';

const W = C.white, FUR = 1, GLOSS = 5, GLOW = 6, SMOOTH = 0;
const O = [0, 0, 0], T = { tint: 1 };
const both = (f) => [1, -1].flatMap((s) => f(s)); // the same thing left and right

/** a small modelling kit: on(joint, colour, tint, material) for single pieces, coat() for one seamless body */
const kit = (q) => {
  const m = new MeshBuilder(q), fine = q >= 1;
  const on = (bone, col, tint = 0, mat = FUR) => { m.set({ bone, bone2: bone, weight: 0, tint, mat }); m.color(col); return m; };
  const coat = (shapes, o, mat = FUR) => { on(0, W, 1, mat); return skin(m, shapes, o); };
  /** big shining eyes: a dark drop, a coloured glow low down, two lights */
  const eyes = (bone, x, y, z, r, col = K.iris, out = 0.35) => { for (const s of [1, -1]) {
    on(bone, K.ink, 0, GLOSS).ball(s * x, y, z, r * 0.78, r, r * 0.55, 10, 7); if (!fine) continue;
    on(bone, col, 0, GLOW).ball(s * (x + r * out * 0.25), y - r * 0.42, z + r * 0.34, r * 0.42, r * 0.34, r * 0.2, 6, 4);
    on(bone, W, 0, GLOW).ball(s * x + r * 0.22, y + r * 0.4, z + r * 0.42, r * 0.3, r * 0.32, r * 0.18, 6, 4); on(bone, W, 0, GLOW).ball(s * x - r * 0.26, y - r * 0.12, z + r * 0.5, r * 0.13, r * 0.13, r * 0.1, 5, 4);
  } };
  const smile = (bone, y, z, w) => { if (fine) { on(bone, K.ink); m.tube([[-w, y + w * 0.45, z - w * 0.25], [-w * 0.5, y - w * 0.15, z], [0, y + w * 0.3, z + w * 0.05], [w * 0.5, y - w * 0.15, z], [w, y + w * 0.45, z - w * 0.25]], w * 0.13, 4); } };
  /** a flat, two-sided shape lying in the x-z plane, for wings */
  const sheet = (outline, y = 0) => { for (const f of [1, -1]) { const c = m.v(...outline.mid.slice(0, 1), y + f * 0.002, outline.mid[1], 0, f, 0), a = m.count, n = outline.pts.length; for (const [x, z] of outline.pts) m.v(x, y + f * 0.002, z, 0, f, 0); for (let k = 0; k < n; k++) { const u = a + k, v = a + (k + 1) % n; (f > 0) === outline.ccw ? m.tri(c, u, v) : m.tri(c, v, u); } } };
  return { m, on, coat, eyes, smile, sheet, fine };
};
/** one wing's outline: a teardrop from the root at angle a, `len` long, scalloped along the edge */
const petal = (s, a, len, wide, scallop = 0) => {
  const n = 12, pts = Array.from({ length: n }, (_, k) => { const t = k / n * Math.PI * 2, u = (1 - Math.cos(t)) / 2, w = Math.sin(t) * wide * Math.pow(Math.max(0.0001, u), 0.55) * (1 + scallop * Math.cos(t * 6)), l = u * len; return [s * (Math.cos(a) * l - Math.sin(a) * w), Math.sin(a) * l + Math.cos(a) * w]; });
  return { pts, mid: [s * Math.cos(a) * len * 0.55, Math.sin(a) * len * 0.55], ccw: s < 0 };
};

export const CRITTERS = {
  bunny: { r: 0.5, pivots: [O, O, O, [0, 0.27, 0.08], [0, 0.18, -0.2], [0, 0.12, 0.1], [0, 0.12, -0.08]],
    build({ on, coat, eyes, smile }) {
      coat([ball(0, 0.17, -0.05, 0.135, 0.145, 0.165, T), ball(0, 0.19, 0.07, 0.095, 0.115, 0.09, T), ball(0, 0.375, 0.11, 0.135, 0.118, 0.12, { ...T, bone: 3 }), ball(0, 0.335, 0.185, 0.062, 0.045, 0.05, { ...T, bone: 3 }),
        ...both((s) => [limb([s * 0.055, 0.45, 0.07], [s * 0.085, 0.7, 0.03], 0.038, 0.03, { ...T, bone: 3, melt: 0.03 }), ball(s * 0.095, 0.115, -0.085, 0.06, 0.09, 0.095, { ...T, bone: 6 }), ball(s * 0.08, 0.035, 0.0, 0.042, 0.035, 0.1, { ...T, bone: 6, melt: 0.03 }), limb([s * 0.06, 0.13, 0.12], [s * 0.06, 0.035, 0.15], 0.038, 0.034, { ...T, bone: 5, melt: 0.03 })]),
        ball(0, 0.2, -0.225, 0.07, 0.07, 0.062, { col: W, bone: 4, melt: 0.015 }), patch(0, 0.17, 0.15, 0.075, 0.1, 0.07, K.belly), patch(0, 0.33, 0.235, 0.055, 0.04, 0.05, K.belly), ...both((s) => [patch(s * 0.074, 0.6, 0.085, 0.021, 0.1, 0.05, C.blush), patch(s * 0.105, 0.335, 0.19, 0.032, 0.022, 0.04, C.blush)])], { cell: 0.024, melt: 0.055 });
      eyes(3, 0.066, 0.392, 0.208, 0.031); on(3, K.nose, 0, GLOSS).ball(0, 0.357, 0.238, 0.017, 0.012, 0.01, 6, 4); smile(3, 0.325, 0.232, 0.024);
    } },
  cat: { r: 0.55, pivots: [O, O, O, [0, 0.36, 0.16], [0, 0.3, -0.24], [0, 0.24, 0.14], [0, 0.24, -0.16]],
    build({ on, coat, eyes, smile, m }) {
      const TAIL = { ...T, bone: 4, melt: 0.03 };
      coat([ball(0, 0.27, 0.06, 0.115, 0.115, 0.15, T), ball(0, 0.265, -0.14, 0.12, 0.12, 0.145, T), ball(0, 0.475, 0.23, 0.15, 0.128, 0.122, { ...T, bone: 3 }), ...both((s) => [ball(s * 0.035, 0.43, 0.325, 0.045, 0.036, 0.036, { ...T, bone: 3, melt: 0.025 }), limb([s * 0.088, 0.55, 0.22], [s * 0.115, 0.655, 0.21], 0.05, 0.012, { ...T, bone: 3, melt: 0.025 }),
        limb([s * 0.065, 0.24, 0.15], [s * 0.065, 0.045, 0.165], 0.052, 0.042, { ...T, bone: 5, melt: 0.035 }), limb([s * 0.075, 0.24, -0.17], [s * 0.072, 0.045, -0.16], 0.065, 0.042, { ...T, bone: 6, melt: 0.035 })]),
        limb([0, 0.3, -0.24], [0, 0.38, -0.36], 0.034, 0.032, TAIL), limb([0, 0.38, -0.36], [0.02, 0.54, -0.38], 0.032, 0.032, TAIL), limb([0.02, 0.54, -0.38], [0.07, 0.62, -0.32], 0.034, 0.038, TAIL),
        patch(0, 0.25, 0.2, 0.075, 0.09, 0.07, K.belly), patch(0, 0.42, 0.35, 0.075, 0.045, 0.05, K.belly), patch(0.07, 0.63, -0.31, 0.06, 0.05, 0.06, K.belly), ...both((s) => [patch(s * 0.1, 0.6, 0.245, 0.028, 0.045, 0.03, C.blush), patch(s * 0.112, 0.42, 0.305, 0.034, 0.024, 0.04, C.blush), patch(s * 0.065, 0.035, 0.18, 0.06, 0.03, 0.07, K.belly)])], { cell: 0.026, melt: 0.06 });
      eyes(3, 0.068, 0.492, 0.33, 0.035, C.mint); on(3, K.nose, 0, GLOSS).ball(0, 0.45, 0.364, 0.016, 0.011, 0.01, 6, 4); smile(3, 0.42, 0.366, 0.026);
      on(0, C.rose).torus(0, 0.365, 0.17, 0.098, 0.017, 14, 5, 0, Math.PI * 2, 'y'); on(0, C.gold, 0, GLOSS); m.ball(0, 0.335, 0.27, 0.026, 0.026, 0.026, 7, 5);
    } },
  hedgehog: { r: 0.35, pivots: [O, O, O, [0, 0.13, 0.12], O, [0, 0.06, 0.08], [0, 0.06, -0.08]],
    build({ on, coat, eyes, smile, m, fine }) {
      coat([ball(0, 0.135, -0.03, 0.145, 0.125, 0.17, { col: K.spine }), ball(0, 0.13, 0.13, 0.105, 0.095, 0.09, { col: K.face, bone: 3, melt: 0.03 }), limb([0, 0.115, 0.19], [0, 0.125, 0.25], 0.045, 0.02, { col: K.face, bone: 3 }), ...both((s) => [ball(s * 0.085, 0.205, 0.115, 0.034, 0.034, 0.018, { col: K.face, bone: 3, melt: 0.015 }), ball(s * 0.075, 0.03, 0.09, 0.034, 0.032, 0.05, { col: K.face, bone: 5, melt: 0.02 }), ball(s * 0.08, 0.03, -0.09, 0.034, 0.032, 0.05, { col: K.face, bone: 6, melt: 0.02 })]), ...both((s) => [patch(s * 0.078, 0.115, 0.2, 0.026, 0.018, 0.03, C.blush)])], { cell: 0.022, melt: 0.04 });
      const N = fine ? 46 : 22; for (let k = 0; k < N; k++) { // soft rounded prickles, combed backwards
        const y = 1 - (k + 0.5) / N * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > 0.62) continue; const L = fine ? 0.05 : 0.065, X = x * 0.135, Y = 0.14 + y * 0.115, Z = z * 0.16 - 0.03;
        on(0, k % 3 ? K.spine2 : K.spine); m.tube([[X, Y, Z], [X + x * L, Y + y * L * 0.8 + 0.01, Z + z * L - 0.03]], 0.034, 6, 0.014);
      }
      on(3, K.ink, 0, GLOSS).ball(0, 0.13, 0.268, 0.021, 0.018, 0.016, 7, 5); eyes(3, 0.048, 0.162, 0.2, 0.023); smile(3, 0.093, 0.228, 0.017);
    } },
  deer: { r: 1.1, pivots: [O, O, O, [0, 0.9, 0.3], [0, 0.82, -0.36], [0, 0.64, 0.24], [0, 0.64, -0.26]],
    build({ on, coat, eyes, smile, m, fine }) {
      const H = { ...T, bone: 3 };
      coat([ball(0, 0.74, 0.14, 0.175, 0.19, 0.24, T), ball(0, 0.74, -0.18, 0.18, 0.18, 0.23, T), limb([0, 0.82, 0.26], [0, 1.1, 0.4], 0.12, 0.078, H), ball(0, 1.24, 0.45, 0.138, 0.13, 0.145, H), ball(0, 1.185, 0.585, 0.066, 0.056, 0.085, H),
        ...both((s) => [limb([s * 0.11, 1.31, 0.4], [s * 0.27, 1.37, 0.35], 0.045, 0.022, { ...H, melt: 0.04 }), limb([s * 0.095, 0.66, 0.25], [s * 0.1, 0.36, 0.25], 0.07, 0.042, { ...T, bone: 5 }), limb([s * 0.1, 0.36, 0.25], [s * 0.1, 0.05, 0.25], 0.042, 0.036, { ...T, bone: 5 }), limb([s * 0.1, 0.68, -0.26], [s * 0.1, 0.36, -0.3], 0.09, 0.042, { ...T, bone: 6 }), limb([s * 0.1, 0.36, -0.3], [s * 0.1, 0.05, -0.27], 0.042, 0.036, { ...T, bone: 6 })]),
        ball(0, 0.86, -0.42, 0.055, 0.085, 0.055, { col: W, bone: 4, melt: 0.03 }), patch(0, 0.62, 0.1, 0.13, 0.12, 0.34, K.belly), patch(0, 0.86, 0.42, 0.07, 0.16, 0.12, K.belly), patch(0, 1.16, 0.62, 0.08, 0.055, 0.1, K.belly),
        ...both((s) => [patch(s * 0.21, 1.345, 0.395, 0.06, 0.02, 0.03, C.blush), patch(s * 0.11, 1.18, 0.53, 0.04, 0.026, 0.05, C.blush), patch(s * 0.1, 0.03, 0.25, 0.08, 0.05, 0.08, K.hoof), patch(s * 0.1, 0.03, -0.27, 0.08, 0.05, 0.08, K.hoof), ...[[0.1, 0.9, 0.05], [0.13, 0.86, -0.1], [0.09, 0.92, -0.2], [0.15, 0.8, -0.24], [0.16, 0.8, 0.13]].map(([x, y, z]) => patch(s * x, y, z, 0.034, 0.034, 0.034, K.belly))])], { cell: 0.042, melt: 0.09 });
      on(3, K.nose, 0, GLOSS).ball(0, 1.215, 0.665, 0.027, 0.02, 0.018, 7, 5); eyes(3, 0.098, 1.265, 0.548, 0.042, C.lilac); smile(3, 1.165, 0.668, 0.026);
      for (const s of [1, -1]) { on(3, C.gold, 0, GLOSS); m.tube([[s * 0.05, 1.34, 0.42], [s * 0.1, 1.46, 0.39], [s * 0.09, 1.57, 0.42]], 0.02, 6, 0.014); m.tube([[s * 0.1, 1.46, 0.39], [s * 0.17, 1.52, 0.4]], 0.015, 5, 0.01); if (fine) for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; on(3, s > 0 ? C.rose : C.lilac).ball(s * 0.09 + Math.cos(a) * 0.026, 1.58, 0.42 + Math.sin(a) * 0.026, 0.022, 0.013, 0.022, 6, 4); } on(3, C.butter).ball(s * 0.09, 1.587, 0.42, 0.018, 0.015, 0.018, 6, 4); }
    } },
  penguin: { r: 0.5, pivots: [O, [0.13, 0.42, 0], [-0.13, 0.42, 0], [0, 0.48, 0], O, [0.07, 0.05, 0], [-0.07, 0.05, 0]],
    build({ on, coat, eyes, m }) {
      const N = { col: K.coat };
      coat([ball(0, 0.27, -0.01, 0.18, 0.235, 0.165, N), ball(0, 0.58, 0, 0.155, 0.14, 0.14, { ...N, bone: 3 }), limb([0, 0.7, 0], [0, 0.755, -0.03], 0.026, 0.01, { ...N, bone: 3, melt: 0.03 }), limb([0, 0.12, -0.13], [0, 0.07, -0.22], 0.05, 0.02, N), ...both((s) => [limb([s * 0.14, 0.41, 0], [s * 0.3, 0.38, 0.01], 0.042, 0.026, { ...N, bone: s > 0 ? 1 : 2, melt: 0.03 })]),
        patch(0, 0.26, 0.13, 0.135, 0.2, 0.1, K.belly), ...both((s) => [patch(s * 0.06, 0.585, 0.115, 0.078, 0.092, 0.07, K.belly), patch(s * 0.115, 0.545, 0.115, 0.034, 0.026, 0.05, C.blush)])], { cell: 0.03, melt: 0.07 });
      eyes(3, 0.062, 0.605, 0.127, 0.029, C.sky); on(3, K.beak, 0, GLOSS).ball(0, 0.562, 0.158, 0.034, 0.02, 0.045, 8, 5);
      on(0, W, 1).torus(0, 0.465, 0, 0.135, 0.038, 18, 6, 0, Math.PI * 2, 'y'); on(0, W, 1).ball(0.085, 0.385, 0.14, 0.036, 0.085, 0.022, 7, 5); on(0, W).ball(0.085, 0.315, 0.148, 0.038, 0.018, 0.024, 6, 4); // a little scarf
      for (const s of [1, -1]) for (const [dx, dz] of [[0, 0.075], [0.03, 0.06], [-0.03, 0.06]]) on(s > 0 ? 5 : 6, K.beak).ball(s * 0.075 + dx, 0.022, dz - 0.01, 0.026, 0.022, 0.05, 6, 4);
    } },
  crab: { r: 0.32, pivots: [O, [0.13, 0.13, 0.08], [-0.13, 0.13, 0.08], O, O, [0, 0.1, 0], [0, 0.1, 0]],
    build({ m, on, coat, eyes, smile, fine }) {
      coat([ball(0, 0.125, 0, 0.17, 0.09, 0.125, T), ...both((s) => [limb([s * 0.06, 0.18, 0.06], [s * 0.062, 0.25, 0.075], 0.02, 0.018, T), limb([s * 0.13, 0.13, 0.08], [s * 0.225, 0.16, 0.14], 0.026, 0.024, { ...T, bone: s > 0 ? 1 : 2 }), ball(s * 0.265, 0.2, 0.155, 0.066, 0.058, 0.04, { ...T, bone: s > 0 ? 1 : 2 }), limb([s * 0.29, 0.22, 0.155], [s * 0.285, 0.3, 0.16], 0.03, 0.01, { ...T, bone: s > 0 ? 1 : 2, melt: 0.012 }), limb([s * 0.235, 0.22, 0.155], [s * 0.225, 0.285, 0.16], 0.026, 0.01, { ...T, bone: s > 0 ? 1 : 2, melt: 0.012 })]),
        patch(0, 0.075, 0.07, 0.14, 0.05, 0.09, K.belly), ...both((s) => [patch(s * 0.105, 0.12, 0.09, 0.03, 0.02, 0.04, C.blush), patch(s * 0.05, 0.215, -0.03, 0.026, 0.02, 0.026, K.belly)])], { cell: 0.021, melt: 0.035 }, SMOOTH);
      for (const s of [1, -1]) { on(0, W).ball(s * 0.062, 0.272, 0.08, 0.043, 0.045, 0.04, 9, 7); for (let k = 0; k < 3; k++) { on(k & 1 ? 5 : 6, W, 1, SMOOTH); m.tube([[s * 0.12, 0.11, 0.03 - k * 0.055], [s * 0.215, 0.115, 0.03 - k * 0.075], [s * 0.25, 0.004, 0.03 - k * 0.09]], 0.02, fine ? 5 : 4, 0.009); } }
      eyes(0, 0.062, 0.276, 0.11, 0.026); smile(0, 0.13, 0.125, 0.03);
    } },
  duck: { r: 0.4, pivots: [O, [0.12, 0.17, 0], [-0.12, 0.17, 0], [0, 0.22, 0.12], [0, 0.16, -0.2], O, O],
    build({ on, coat, eyes }) {
      coat([ball(0, 0.11, -0.03, 0.15, 0.115, 0.19, T), ball(0, 0.12, 0.09, 0.11, 0.1, 0.09, T), limb([0, 0.16, 0.11], [0, 0.3, 0.13], 0.075, 0.07, { ...T, bone: 3 }), ball(0, 0.35, 0.14, 0.108, 0.1, 0.105, { ...T, bone: 3 }), limb([0, 0.14, -0.17], [0, 0.23, -0.28], 0.07, 0.022, { ...T, bone: 4 }), limb([0, 0.44, 0.13], [0, 0.485, 0.1], 0.02, 0.008, { ...T, bone: 3, melt: 0.03 }), ...both((s) => [ball(s * 0.14, 0.15, -0.04, 0.04, 0.06, 0.125, { ...T, bone: s > 0 ? 1 : 2, melt: 0.02 }), patch(s * 0.088, 0.325, 0.205, 0.03, 0.022, 0.04, C.blush)])], { cell: 0.026, melt: 0.055 });
      on(3, K.beak, 0, GLOSS).ball(0, 0.325, 0.255, 0.052, 0.018, 0.055, 9, 5); on(3, K.beak, 0, GLOSS).ball(0, 0.342, 0.245, 0.034, 0.018, 0.04, 8, 5); eyes(3, 0.062, 0.37, 0.218, 0.025); for (const s of [1, -1]) on(3, C.rose).ball(s * 0.035 + 0.05, 0.445, 0.14, 0.032, 0.024, 0.018, 7, 5); on(3, C.gold, 0, GLOSS).ball(0.05, 0.445, 0.15, 0.014, 0.014, 0.014, 6, 4);
    } },
  frog: { r: 0.32, pivots: [O, O, O, [0, 0.1, 0.02], O, [0, 0.07, 0.08], [0, 0.07, -0.06]],
    build({ coat, eyes, m, on, fine }) {
      coat([ball(0, 0.09, -0.03, 0.13, 0.085, 0.13, T), ball(0, 0.165, 0.05, 0.135, 0.082, 0.105, { ...T, bone: 3 }), ...both((s) => [ball(s * 0.072, 0.24, 0.05, 0.046, 0.046, 0.044, { ...T, bone: 3, melt: 0.025 }), limb([s * 0.085, 0.09, 0.07], [s * 0.105, 0.025, 0.115], 0.03, 0.022, { ...T, bone: 5 }), ball(s * 0.115, 0.03, 0.135, 0.036, 0.016, 0.03, { ...T, bone: 5, melt: 0.015 }), ball(s * 0.13, 0.065, -0.07, 0.05, 0.055, 0.085, { ...T, bone: 6, melt: 0.025 }), ball(s * 0.15, 0.022, 0.0, 0.034, 0.02, 0.07, { ...T, bone: 6, melt: 0.02 })]),
        patch(0, 0.08, 0.09, 0.1, 0.06, 0.07, K.belly), patch(0, 0.125, 0.14, 0.1, 0.03, 0.05, K.belly), ...both((s) => [patch(s * 0.1, 0.165, 0.125, 0.026, 0.018, 0.03, C.blush), patch(s * 0.05, 0.165, -0.09, 0.024, 0.024, 0.03, K.belly)])], { cell: 0.023, melt: 0.045 }, SMOOTH);
      eyes(3, 0.074, 0.248, 0.086, 0.029, C.butter); if (fine) { on(3, K.ink); m.tube([[-0.055, 0.165, 0.135], [-0.028, 0.152, 0.152], [0, 0.148, 0.157], [0.028, 0.152, 0.152], [0.055, 0.165, 0.135]], 0.0045, 4); }
    } },
  bird: { r: 0.4, pivots: [O, [0.055, 0.14, 0], [-0.055, 0.14, 0], [0, 0.17, 0.05], [0, 0.13, -0.09], O, O],
    build({ on, coat, eyes, sheet, fine }) {
      coat([ball(0, 0.12, 0, 0.082, 0.08, 0.105, T), ball(0, 0.215, 0.065, 0.074, 0.069, 0.07, { ...T, bone: 3 }), limb([0, 0.125, -0.08], [0, 0.145, -0.2], 0.04, 0.018, { ...T, bone: 4 }), limb([0, 0.275, 0.06], [0, 0.31, 0.03], 0.013, 0.005, { ...T, bone: 3, melt: 0.025 }), patch(0, 0.1, 0.075, 0.062, 0.06, 0.055, K.belly), ...both((s) => [patch(s * 0.056, 0.195, 0.115, 0.02, 0.015, 0.025, C.blush)])], { cell: 0.02, melt: 0.035 });
      on(3, K.beak, 0, GLOSS); limbCone(on(3, K.beak, 0, GLOSS)); eyes(3, 0.042, 0.228, 0.118, 0.017);
      for (const s of [1, -1]) { const b = s > 0 ? 1 : 2; [[0.12, 0.3, 0.075, 1], [-0.12, 0.27, 0.06, 0.6], [-0.36, 0.21, 0.05, 0]].forEach(([a, len, w, k], i) => { on(b, mix(W, C.white, k), 1); const P = petal(s, a, len, w); P.pts = P.pts.map(([x, z]) => [x + s * 0.045, z]); P.mid[0] += s * 0.045; sheet(P, 0.142 - i * 0.004); }); if (fine) { on(b, W); const P = petal(s, 0.1, 0.13, 0.05); P.pts = P.pts.map(([x, z]) => [x + s * 0.045, z]); P.mid[0] += s * 0.045; sheet(P, 0.147); } on(0, K.beak).ball(s * 0.032, 0.02, 0.012, 0.011, 0.026, 0.02, 5, 4); }
    } },
  butterfly: { r: 0.25, pivots: [O, O, O, O, O, O, O],
    build({ m, on, sheet, fine }) {
      on(0, C.plum).ball(0, 0, -0.01, 0.014, 0.015, 0.062, 6, 5); on(0, C.plum).ball(0, 0.012, 0.062, 0.022, 0.021, 0.02, 6, 5); if (fine) for (const s of [1, -1]) { on(0, C.plum); m.tube([[s * 0.008, 0.025, 0.07], [s * 0.035, 0.065, 0.115]], 0.0035, 4); on(0, C.gold).ball(s * 0.036, 0.067, 0.117, 0.008, 0.008, 0.008, 5, 4); }
      for (const s of [1, -1]) { const b = s > 0 ? 1 : 2; on(b, mix(C.plum, W, 0.35), 1); sheet(petal(s, 0.62, 0.185, 0.095, 0.05)); sheet(petal(s, -0.72, 0.145, 0.08, 0.09)); // a darker rim, the colour, then a pale heart to each wing
        for (const f of [1, -1]) { on(b, W, 1); sheet(petal(s, 0.62, 0.162, 0.076, 0.04), f * 0.003); sheet(petal(s, -0.72, 0.124, 0.062, 0.06), f * 0.003); on(b, W); sheet(petal(s, 0.62, 0.085, 0.034), f * 0.006); sheet(petal(s, -0.72, 0.065, 0.028), f * 0.006); } }
    } },
  glowbug: { r: 0.2, pivots: [O, O, O, O, O, O, O],
    build({ on }) {
      on(0, C.plum).ball(0, 0.012, 0.03, 0.022, 0.022, 0.028, 5, 4); on(0, W, 1, GLOW).ball(0, 0, -0.025, 0.038, 0.036, 0.046, 7, 5);
      for (const s of [1, -1]) on(s > 0 ? 1 : 2, W).ball(s * 0.055, 0.02, 0, 0.055, 0.005, 0.028, 5, 4);
    } },
  fish: { r: 0.35, pivots: [O, O, O, O, [0, 0, -0.12], O, O],
    build({ coat, eyes, on }) {
      coat([ball(0, 0, 0.02, 0.062, 0.088, 0.13, T), limb([0, 0, -0.08], [0, 0, -0.16], 0.036, 0.016, { ...T, bone: 4 }), ...both((s) => [limb([0, s * 0.01, -0.16], [0, s * 0.085, -0.235], 0.02, 0.022, { ...T, bone: 4, melt: 0.02 }), limb([s * 0.05, -0.02, 0.03], [s * 0.115, -0.045, -0.01], 0.017, 0.012, { ...T, melt: 0.02 }), patch(s * 0.05, -0.015, 0.105, 0.025, 0.018, 0.03, C.blush)]), limb([0, 0.075, 0.02], [0, 0.125, -0.05], 0.022, 0.01, { ...T, melt: 0.03 }), patch(0, -0.055, 0.04, 0.06, 0.045, 0.11, K.belly)], { cell: 0.022, melt: 0.04 }, SMOOTH);
      eyes(0, 0.045, 0.028, 0.105, 0.024); on(0, C.blush).ball(0, -0.015, 0.152, 0.018, 0.012, 0.01, 6, 4);
    } },
  dolphin: { r: 1.6, pivots: [O, O, O, O, [0, 0, -0.75], O, O],
    build({ coat, eyes, m, on, fine }) {
      const D = { col: K.dolphin }, F = { ...D, bone: 4 };
      coat([ball(0, 0.03, 0.2, 0.29, 0.29, 0.62, D), limb([0, 0.03, -0.1], [0, 0.02, -0.75], 0.24, 0.12, D), limb([0, 0.02, -0.75], [0, 0, -1.12], 0.12, 0.05, F), ball(0, 0.05, 0.68, 0.215, 0.215, 0.22, D), limb([0, -0.03, 0.82], [0, -0.05, 1.1], 0.1, 0.066, { ...D, melt: 0.1 }), limb([0, 0.26, 0.05], [0, 0.55, -0.2], 0.075, 0.02, D), ...both((s) => [limb([s * 0.2, -0.1, 0.38], [s * 0.52, -0.24, 0.12], 0.07, 0.022, D), ball(s * 0.19, 0, -1.24, 0.21, 0.045, 0.11, { ...F, melt: 0.09 }), patch(s * 0.19, -0.01, 0.76, 0.05, 0.035, 0.08, C.blush)]), patch(0, -0.2, 0.25, 0.24, 0.16, 0.7, K.belly), patch(0, -0.115, 1, 0.09, 0.05, 0.25, K.belly)], { cell: 0.055, melt: 0.16 }, SMOOTH);
      eyes(0, 0.192, 0.1, 0.76, 0.055, C.sky); if (fine) for (const s of [1, -1]) { on(0, K.ink); m.tube([[s * 0.045, -0.06, 1.13], [s * 0.088, -0.045, 1], [s * 0.135, -0.01, 0.88]], 0.009, 4); }
    } },
  whale: { r: 9, pivots: [O, [2.6, -0.8, 1], [-2.6, -0.8, 1], O, [0, 0.4, -4], O, O], // the cloud whale, who only ever drifts by
    build({ m, on, coat, eyes, fine }) {
      const D = { col: K.whale }, F = { ...D, bone: 4 };
      coat([ball(0, 0, 2.1, 3, 2.55, 3.5, D), limb([0, 0.2, 0], [0, 0.45, -3.6], 2.1, 0.95, D), limb([0, 0.45, -3.6], [0, 0.95, -6.2], 0.95, 0.35, F), ...both((s) => [limb([0, 0.95, -6.2], [s * 2.3, 1.35, -7.3], 0.5, 0.26, { ...F, melt: 0.7 }), limb([s * 2.3, -0.9, 1.6], [s * 4.9, -1.7, 0], 0.62, 0.26, { ...D, bone: s > 0 ? 1 : 2, melt: 0.6 }), patch(s * 2.5, -0.35, 4, 0.55, 0.4, 0.8, C.blush)]), patch(0, -1.75, 2.4, 2.8, 1.5, 3.7, K.belly)], { cell: 0.5, melt: 1.1, shade: 0.2 }, SMOOTH);
      eyes(0, 2.28, 0.42, 4.1, 0.42, C.sky); if (fine) for (const s of [1, -1]) { on(0, K.ink); m.tube([[s * 0.4, -0.5, 5.55], [s * 1.3, -0.62, 5.2], [s * 2.05, -0.2, 4.55]], 0.05, 5); }
      on(0, W, 0, SMOOTH); skin(m, [[0, 2.7, 0.6, 1.3], [1.15, 2.5, -0.2, 0.9], [-1.15, 2.5, 0, 0.95], [0.3, 2.6, 1.9, 0.9], [-0.4, 2.35, -1.4, 0.8]].map(([x, y, z, r]) => ball(x, y, z, r, r * 0.75, r)), { cell: 0.34, melt: 0.5, shade: 0.25 }); // a cloud asleep on its back
      on(0, C.rose, 0, GLOW).extrude(heartOutline(0.55, 18), 0.22, 0, 4.1, 0.5);
    } },
};
const limbCone = (m) => m.tube([[0, 0.212, 0.125], [0, 0.205, 0.178]], 0.018, 6, 0.003);
/** {data, index, count} ready for Renderer.setCritter; q as everywhere: 1 near, about half far away */
export const buildCritter = (kind, q = 1) => { const k = kit(q); CRITTERS[kind].build(k); return k.m.packRigged(); };
