// What grows on Fernwild: ferns, split leaves and flowers as big as houses, and little clumps underfoot.
import { TAU } from '../../core/math.js';
import { mix, C, hex } from '../../brand.js';
import { PROPS } from '../props.js';
import { S, W, CREAM, GOLD, LEAF, TEAL, LIME, PETAL, BARK, surf, blade, splitLeaf, bez, add, norm, cross } from './fern-kit.js';

// ---------------------------------------------------------------- the giant fern
PROPS.fernfrond = {
  shadows: [{ x: 0, z: 0, r: 2.4, h: 3, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.6, y0: -0.5, y1: 1.6 }],
  build(m, d, v) {
    const n = S(d, 8, 7, 5), col = v < 0.34 ? LEAF[1] : v < 0.67 ? TEAL : LEAF[2];
    m.set({ sway: 0.14 });
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + v * 5, L = 3.1 + ((k * 5) % 3) * 0.55, H = 2.5 + (k % 2) * 1.1, cx = Math.cos(a), cz = Math.sin(a);
      blade(m, [cx * 0.2, 0, cz * 0.2], [cx * L * 0.34, H * 1.45, cz * L * 0.34], [cx * L, H * 0.45, cz * L], 0.64,
        k % 3 ? col : mix(col, LEAF[0], 0.35), k % 2 ? LEAF[3] : LIME, { n: S(d, 14, 8, 4), jag: S(d, 0.55, 0.45, 0) });
    }
    m.set({ sway: 0.06 });
    if (d < 2) for (let k = 0; k < S(d, 2, 1); k++) { // fiddleheads curled up in the middle
      const a = k * 2.2 + v * 3, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3, h = 1.2 + k * 0.45;
      m.color(mix(LIME, W, 0.15)).tube([[x * 0.4, 0, z * 0.4], [x, h * 0.6, z], [x * 1.4, h, z * 1.4]], 0.09, 5, 0.08);
      m.push(x * 1.4, h, z * 1.4, -a);
      m.torus(0.2, 0, 0, 0.2, 0.075, 8, 4, -0.3, Math.PI * 1.7);
      m.color(C.butter, 0.2).ball(0.22, 0.03, 0, 0.09, 0.09, 0.09, 6, 4);
      m.pop();
    }
    if (d < 2) m.color(LEAF[0]).ball(0, 0.15, 0, 0.55, 0.38, 0.55, S(d, 10, 7), 5);
    m.set({ sway: 0 });
  },
};

// ---------------------------------------------------------------- the split-leaf giant
PROPS.fernmonstera = {
  shadows: [{ x: 0, z: 0, r: 2.6, h: 4, k: 0.45 }], solids: [{ x: 0, z: 0, r: 0.55, y0: -0.5, y1: 3 }],
  build(m, d, v) {
    const n = S(d, 5, 4, 3);
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + v * 6, h = 1.5 + k * 0.62, out = 1.1 - k * 0.09, cx = Math.cos(a), cz = Math.sin(a);
      const at = [cx * out, h, cz * out], col = k % 3 === 0 ? LEAF[1] : k % 3 === 1 ? TEAL : LEAF[2];
      m.color(mix(LEAF[1], LIME, 0.35)).tube([[cx * 0.1, -0.3, cz * 0.1], [cx * out * 0.35, h * 0.75, cz * out * 0.35], at], 0.13, S(d, 7, 5, 4), 0.07);
      m.set({ sway: 0.1 });
      splitLeaf(m, at, [cx, 0.16 - k * 0.02, cz], [cx * -0.2, 1, cz * -0.2], 3.3 - k * 0.14 + (k & 1) * 0.3, col, d, { seed: k });
      m.set({ sway: 0 });
    }
    // a tall pale spathe flower with a sunny finger in it
    const P = [];
    for (let r = 0; r <= S(d, 5, 3, 2); r++) {
      const t = r / S(d, 5, 3, 2), w = Math.sin(Math.PI * Math.min(0.96, t * 0.86 + 0.08)) * 0.7, y = 3.6 + t * 2.0;
      P.push(Array.from({ length: S(d, 7, 5, 4) }, (_, s) => { const q = (s / (S(d, 7, 5, 4) - 1) - 0.5) * 3.6; return [Math.sin(q) * w, y - Math.cos(q) * 0.14 * t, -Math.cos(q) * w * 0.75 + t * t * 0.6]; }));
    }
    m.color(mix(LEAF[1], LIME, 0.4)).tube([[0, -0.3, 0], [0.1, 2.2, -0.2], [0, 3.62, -0.1]], 0.1, S(d, 6, 5, 4), 0.09);
    surf(m, P, (r) => mix(CREAM, C.blush, Math.pow(r / (P.length - 1), 2)), { under: 0.06, flip: true });
    if (d < 2) m.set({ gloss: 0.4 }).color(C.butter, 0.55).tube([[0, 3.65, -0.1], [0, 4.4, 0.0], [0, 4.95, 0.12]], 0.17, 7, 0.1).set({ gloss: 0 });
    if (d < 2) m.color(C.butter, 0.55).ball(0, 4.97, 0.12, 0.11, 0.13, 0.11, 7, 5);
  },
};

// ---------------------------------------------------------------- flowers as big as houses
PROPS.fernbloom = {
  shadows: [{ x: 0, z: 0, r: 2.8, h: 6, k: 0.45 }], solids: [{ x: 0, z: 0, r: 0.6, y0: -0.5, y1: 5 }],
  build(m, d, v) {
    const k0 = Math.floor(v * 6) % 6, col = PETAL[k0], inner = mix(col, W, 0.55), H = 5.4 + ((k0 * 3) % 4) * 0.45;
    const lean = ((k0 % 3) - 1) * 0.45, top = [lean, H, 0.35];
    m.color(mix(LEAF[1], LEAF[2], 0.5)).tube([[0, -0.4, 0], [lean * -0.3, H * 0.34, -0.1], [lean * 0.4, H * 0.7, 0], top], 0.38, S(d, 10, 7, 5), 0.24);
    for (let k = 0; k < S(d, 4, 3, 2); k++) { // broad leaves at the foot
      const a = k * 1.7 + k0, cx = Math.cos(a), cz = Math.sin(a);
      blade(m, [cx * 0.25, 0.2, cz * 0.25], [cx * 1.5, 2.2 - k * 0.2, cz * 1.5], [cx * 3.1, 0.8, cz * 3.1], 0.72, LEAF[1], LEAF[3], { n: S(d, 6, 4, 3), fold: 0.32 });
    }
    m.push(top[0], top[1], top[2]);
    const tip = 0.55; // the head looks a little toward whoever comes: toward +z
    const c = Math.cos(tip), s = Math.sin(tip), T = ([x, y, z]) => [x, y * c - z * s, y * s + z * c];
    const petals = S(d, 7, 7, 6), rows = S(d, 6, 4, 3), cols = S(d, 5, 3, 3);
    for (const [ring, R0, R1, rise, wide, turn, cc] of [[0, 0.6, 3.1, 0.85, 1.12, 0, col], [1, 0.45, 2.15, 1.25, 0.82, 0.5, inner]]) {
      if (ring && d === 2) continue;
      for (let k = 0; k < petals; k++) {
        const a = ((k + turn) / petals) * TAU, sa = Math.sin(a), ca = Math.cos(a);
        const P = Array.from({ length: rows }, (_, r) => {
          const t = r / (rows - 1), w = wide * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.86)), 0.7) * (r === rows - 1 ? 0.45 : 1);
          const rad = R0 + (R1 - R0) * t, y = 0.2 + rise * t * t + ring * 0.2;
          return Array.from({ length: cols }, (_, q) => { const e = q / (cols - 1) - 0.5; return T([sa * rad + ca * e * w * 2, y + e * e * 0.9 * w - (r === rows - 1 ? 0.04 : 0), ca * rad - sa * e * w * 2]); });
        });
        surf(m, P, (r, q) => { const t = r / (rows - 1); const base = mix(mix(cc, C.butter, 0.45), cc, Math.min(1, t * 2)); return q === (cols >> 1) ? mix(base, W, 0.22) : mix(base, W, t * t * 0.3); }, { under: 0.1, flip: true });
      }
    }
    // the glowing middle, a friendly round cushion
    const dome = T([0, 0.42, 0]);
    m.color(C.butter, 0.75).ball(dome[0], dome[1], dome[2], 0.82, 0.55, 0.82, S(d, 16, 11, 8), S(d, 9, 6, 4), (cp) => mix(C.gold, hex('#FFF3BD'), Math.max(0, cp)));
    if (d < 2) for (let k = 0; k < S(d, 8, 0, 0); k++) {
      const a = k * 2.4, r = 0.15 + (k / 8) * 0.55, p = T([Math.sin(a) * r, 0.42 + 0.55 * Math.sqrt(Math.max(0, 1 - (r / 0.82) ** 2)), Math.cos(a) * r]);
      m.color(k & 1 ? C.blush : W, 0.7).ball(p[0], p[1], p[2], 0.11, 0.11, 0.11, 5, 4);
    }
    if (d < 2) m.color(LEAF[2]).lathe(0, -0.35, 0, [[0, 0.24], [0.25, 0.62], [0.5, 0.72], [0.6, 0.05]], S(d, 12, 8));
    m.pop();
  },
};

// ---------------------------------------------------------------- little clumps underfoot
PROPS.fernsprout = {
  shadows: [], solids: [],
  build(m, d, v) {
    if (d === 2) return;
    const n = S(d, 5, 2, 0), col = v < 0.5 ? LEAF[2] : LEAF[1];
    m.set({ sway: 0.35 });
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + v * 9, cx = Math.cos(a), cz = Math.sin(a), L = 0.62 + (k % 3) * 0.14;
      blade(m, [0, -0.05, 0], [cx * L * 0.35, 0.72, cz * L * 0.35], [cx * L, 0.28, cz * L], 0.13, col, LEAF[3], { n: S(d, 3, 2), fold: 0.4, two: true });
    }
    for (let k = 0; k < (d ? 0 : 2); k++) {
      const a = k * 2.3 + v * 17, x = Math.cos(a) * 0.3 * (k ? 1 : 0.2), z = Math.sin(a) * 0.3 * (k ? 1 : 0.2), h = 0.55 - k * 0.1, c = PETAL[(Math.floor(v * 36) + k) % 6];
      m.color(LEAF[1]).tube([[x * 0.5, 0, z * 0.5], [x, h, z]], 0.022, 3);
      m.color(c).ball(x, h + 0.02, z, 0.15, 0.06, 0.15, 6, 3);
      m.color(C.butter, 0.35).ball(x, h + 0.07, z, 0.055, 0.04, 0.055, 5, 3);
    }
    m.set({ sway: 0 });
  },
};
