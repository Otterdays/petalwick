// Not animals: the little things an animal borrows for a moment. Closed eyelids for a sleeper, a floating Z, the
// squirrel's acorn and the peacock's fan. Each is drawn like a critter of its own, placed by src/game/wild.js.
import { W, O, C, K, FUR, GLOSS, GLOW, ball, patch } from './critters-kit.js';
import { mix } from '../brand.js';

export const PARTS = {
  lids: { r: 2, pivots: [O, O, O, O, O, O, O], // one closed eye, of radius 1: scale it by the eye's radius. Its colour is the face round it
    build({ m, on, fine }) {
      const seg = fine ? 12 : 6, rings = fine ? 8 : 5;
      on(0, W, 1).ball(0, 0, 0, 0.98, 1.18, 0.7, seg, rings);
      on(0, K.ink, 0, GLOSS); m.tube([[-0.8, 0.02, 0.56], [-0.45, -0.3, 0.72], [0, -0.4, 0.78], [0.45, -0.3, 0.72], [0.8, 0.02, 0.56]], 0.11, fine ? 5 : 3, 0.07);
    } },
  zed: { r: 0.15, pivots: [O, O, O, O, O, O, O],
    build({ m, on, fine }) { on(0, W, 1, GLOW); const s = fine ? 6 : 4; m.tube([[-0.05, 0.055, 0], [0.05, 0.055, 0]], 0.014, s); m.tube([[0.048, 0.052, 0], [-0.048, -0.052, 0]], 0.014, s); m.tube([[-0.05, -0.055, 0], [0.05, -0.055, 0]], 0.014, s); } },
  acorn: { r: 0.1, pivots: [O, O, O, O, O, O, O],
    build({ on, fine }) {
      const n = fine ? 10 : 6; on(0, mix(C.gold, C.peach, 0.6), 0, GLOSS).ball(0, -0.008, 0, 0.032, 0.038, 0.032, n, n - 3); on(0, K.hoof).ball(0, 0.022, 0, 0.037, 0.018, 0.037, n, 5); on(0, K.hoof).ball(0, 0.043, 0, 0.007, 0.012, 0.007, 4, 3); on(0, C.gold, 0, GLOW).ball(0.014, 0.004, 0.028, 0.006, 0.008, 0.004, 4, 3);
    } },
  peafan: { r: 0.95, pivots: [O, O, O, O, O, O, O], // a half fan on each wing joint: turned towards each other they gather into a train
    build({ on, card, m, fine }) {
      const N = 7, seg = fine ? 14 : 6, oval = (cx, cy, a, long, wide) => Array.from({ length: seg }, (_, k) => { const t = k / seg * Math.PI * 2, u = Math.cos(t) * long, v = Math.sin(t) * wide * (1 + 0.18 * Math.cos(t)); return [cx + Math.cos(a) * u - Math.sin(a) * v, cy + Math.sin(a) * u + Math.cos(a) * v]; });
      for (const s of [1, -1]) for (let k = 0; k < N; k++) {
        const a0 = (k + 0.5) / (N * 2) * Math.PI, a = s > 0 ? a0 : Math.PI - a0, b = s > 0 ? 1 : 2, c = Math.cos(a), d = Math.sin(a), z = 0.004 + k * 0.0022, L = 0.55 + 0.045 * (k & 1), at = (l) => [c * l, d * l];
        on(b, W, 1, FUR); card(...at(L * 0.55), oval(...at(L * 0.55), a, L * 0.47, 0.062), z);
        on(b, mix(W, C.mint, 0.55), 1); card(...at(L), oval(...at(L), a, 0.155, 0.105), z + 0.0004);
        on(b, C.gold, 0, GLOW); card(...at(L + 0.02), oval(...at(L + 0.02), a, 0.078, 0.064), z + 0.0011);
        if (fine) on(b, C.sky, 0, GLOW), card(...at(L + 0.026), oval(...at(L + 0.026), a, 0.052, 0.045), z + 0.0017);
        if (!fine) continue;
        on(b, mix(C.plum, C.sky, 0.25)); card(...at(L + 0.032), oval(...at(L + 0.032), a, 0.028, 0.027), z + 0.0023);
        on(b, mix(W, C.butter, 0.6)); for (const f of [1, -1]) m.tube([[c * 0.05, d * 0.05, f * (z + 0.001)], [c * (L - 0.16), d * (L - 0.16), f * (z + 0.001)]], 0.005, 3);
      }
    } },
};
