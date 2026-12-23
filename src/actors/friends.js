// Everyone and everything that moves but is not a doll: Cloudponies, Petal Cruisers, Puffkins, Heart Lanterns, the big wheel.
import { TAU } from '../core/math.js';
import { MeshBuilder, heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { Skeleton } from './rig.js';
import { rbox } from '../world/props.js';
import { C, hex, mix } from '../brand.js';
const W = C.white, INK = hex('#3A1F33');
const M = { cloth: 0, skin: 1, hair: 2, glitter: 3, gloss: 5, glow: 6 };
const maker = (q) => { const m = new MeshBuilder(q); const use = (mat, bone, col, tint = 0) => { m.set({ mat, bone, bone2: bone, weight: 0, tint }); m.color(col); return m; }; const rings = (mat, list, seg, tint = 0, opt) => { m.set({ mat, tint, weight: 0 }); m.loft(list.map(([p, rx, col, bone, bone2 = bone, weight = 0, rz]) => ({ p, rx, rz: rz ?? rx, col, bone, bone2, weight })), seg, opt); }; return { m, use, rings }; };
const eyes = (use, bone, x, y, z, r, tiltX = 0.35) => { for (const s of [1, -1]) { use(M.gloss, bone, INK).ball(s * x, y, z, r * 0.62, r, r * 0.55, 10, 8); use(M.glow, bone, W).ball(s * (x + r * 0.22), y + r * 0.36, z + r * 0.42, r * 0.24, r * 0.27, r * 0.2, 7, 5); m2(use, bone, s, x, y, z, r, tiltX); } };
const m2 = (use, bone, s, x, y, z, r) => { use(M.gloss, bone, INK).tube([[s * (x + r * 0.35), y + r * 0.6, z + r * 0.15], [s * (x + r * 1.0), y + r * 0.95, z + r * 0.1]], r * 0.16, 5, r * 0.05); };

// ------------------------------------------------------------------ Cloudpony
export const P = { body: 0, neck: 1, head: 2, tailA: 3, tailB: 4, FL: 5, FR: 6, BL: 7, BR: 8, fl: 9, fr: 10, bl: 11, br: 12, wingL: 13, wingR: 14 };
export const PONY = new Skeleton([['body', -1, 0, 0.85, 0], ['neck', 0, 0, 1.0, 0.42], ['head', 1, 0, 1.52, 0.68], ['tailA', 0, 0, 1.02, -0.55], ['tailB', 3, 0, 0.78, -0.82],
  ['FL', 0, 0.17, 0.72, 0.36], ['FR', 0, -0.17, 0.72, 0.36], ['BL', 0, 0.18, 0.74, -0.36], ['BR', 0, -0.18, 0.74, -0.36], ['fl', 5, 0.17, 0.38, 0.38], ['fr', 6, -0.17, 0.38, 0.38], ['bl', 7, 0.18, 0.38, -0.40], ['br', 8, -0.18, 0.38, -0.40],
  ['wingL', 0, 0.22, 1.12, 0.12], ['wingR', 0, -0.22, 1.12, 0.12]]);
export function buildPony(q = 1) {
  const { m, use, rings } = maker(q), coat = hex('#FFF4F8'), sh = hex('#F3DDEE'), nose = hex('#FFC9D8');
  rings(M.skin, [[[0, 0.86, -0.66], 0.10, coat, 0], [[0, 0.88, -0.56], 0.25, coat, 0, 0, 0, 0.25], [[0, 0.86, -0.30], 0.315, coat, 0, 0, 0, 0.31], [[0, 0.83, 0.02], 0.30, coat, 0, 0, 0, 0.295], [[0, 0.86, 0.32], 0.305, coat, 0, 0, 0, 0.32], [[0, 0.93, 0.52], 0.215, coat, 0, 1, 0.3, 0.26], [[0, 0.96, 0.62], 0.08, coat, 0, 1, 0.4]], 16);
  rings(M.skin, [[[0, 0.92, 0.34], 0.20, coat, 0, 1, 0.3], [[0, 1.12, 0.48], 0.175, coat, 1], [[0, 1.32, 0.58], 0.150, coat, 1], [[0, 1.50, 0.66], 0.145, coat, 1, 2, 0.6]], 13);
  use(M.skin, P.head, coat).ball(0, 1.60, 0.72, 0.215, 0.225, 0.235, 18, 13); m.color(nose).ball(0, 1.52, 0.915, 0.135, 0.118, 0.125, 14, 10);
  for (const s of [1, -1]) {
    use(M.skin, P.head, coat).ball(s * 0.115, 1.85, 0.62, 0.048, 0.115, 0.032, 9, 7); m.color(nose).ball(s * 0.115, 1.85, 0.640, 0.028, 0.082, 0.022, 8, 6);
    use(M.skin, P.head, hex('#FFB3C8')).ball(s * 0.165, 1.545, 0.845, 0.042, 0.030, 0.030, 8, 6); use(M.gloss, P.head, INK).ball(s * 0.045, 1.535, 1.032, 0.012, 0.016, 0.009, 6, 5);
    const legs = s > 0 ? [[P.FL, P.fl, 0.36], [P.BL, P.bl, -0.38]] : [[P.FR, P.fr, 0.36], [P.BR, P.br, -0.38]];
    for (const [U, K, z] of legs) {
      rings(M.skin, [[[s * 0.165, 0.86, z], 0.135, coat, U, 0, 0.4], [[s * 0.172, 0.62, z], 0.108, coat, U], [[s * 0.175, 0.40, z + 0.01], 0.080, coat, U, K, 0.5], [[s * 0.176, 0.22, z], 0.076, coat, K], [[s * 0.177, 0.12, z], 0.092, sh, K]], 11);
      rings(M.gloss, [[[s * 0.177, 0.13, z], 0.094, W, K], [[s * 0.177, 0.0, z + 0.015], 0.112, W, K]], 11, 1);
    }
  }
  eyes(use, P.head, 0.148, 1.625, 0.868, 0.074);
  // mane, forelock, tail: tinted
  for (let k = 0; k < 8; k++) { const t = k / 7, y = 1.84 - t * 0.78, z = 0.60 - t * 0.34 - Math.sin(t * 3.1) * 0.05; use(M.hair, k < 3 ? P.head : P.neck, k & 1 ? W : mix(W, hex('#FFE9F2'), 0.5), 1).ball(Math.sin(k * 1.7) * 0.05, y, z, 0.115, 0.125, 0.125, 11, 8); m.ball(0.12 + Math.sin(k) * 0.03, y - 0.05, z + 0.03, 0.075, 0.13, 0.085, 9, 7); }
  use(M.hair, P.head, W, 1).ball(0.02, 1.82, 0.80, 0.115, 0.080, 0.105, 11, 8); m.ball(0.06, 1.755, 0.885, 0.062, 0.078, 0.050, 9, 7);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, x = Math.cos(a) * 0.055, q = Math.sin(a) * 0.05; rings(M.hair, [[[x * 0.4, 1.0, -0.56 + q * 0.4], 0.055, W, P.tailA], [[x * 1.4, 1.03, -0.74 + q], 0.085, W, P.tailA], [[x * 2.0, 0.84, -0.90 + q], 0.105, W, P.tailA, P.tailB, 0.6], [[x * 2.1, 0.58, -0.95 + q], 0.090, W, P.tailB], [[x * 1.0, 0.36, -0.88 + q], 0.015, W, P.tailB]], 9, 1); }
  for (const s of [1, -1]) { for (let k = 0; k < 3; k++) use(M.glow, P.body, W, 1).ball(s * (0.300 - k * 0.006), 0.95 - (k % 2) * 0.085, -0.36 + k * 0.075, 0.018, 0.034, 0.034, 8, 6); }
  use(M.cloth, P.body, W, 1).ball(0, 1.10, 0.02, 0.215, 0.075, 0.24, 14, 8); use(M.gloss, P.body, C.gold).torus(0, 0.86, 0.16, 0.316, 0.016, 22, 6, 0, TAU, 'z'); // saddle + girth
  for (const s of [1, -1]) for (let k = 0; k < 6; k++) { const t = k / 5; use(M.cloth, s > 0 ? P.wingL : P.wingR, mix(W, hex('#E6DCFF'), t * 0.6)).ball(s * (0.34 + t * 0.62), 1.14 + Math.sin(t * 2.4) * 0.10, 0.10 - t * 0.12, 0.135, 0.030, 0.25 - t * 0.09, 10, 6); }
  return m.packRigged();
}

// ------------------------------------------------------------------ Petal Cruiser, four seats, no roof, no crashes
export const CAR = new Skeleton([['body', -1, 0, 0.42, 0], ['wFL', 0, 0.80, 0.36, 1.18], ['wFR', 0, -0.80, 0.36, 1.18], ['wBL', 0, 0.80, 0.36, -1.12], ['wBR', 0, -0.80, 0.36, -1.12]]);
export const SEATS = [[0.40, 0.18, 0.28], [-0.40, 0.18, 0.28], [0.40, 0.30, -0.66], [-0.40, 0.30, -0.66]];
export function buildCar(q = 1) {
  const { m, use } = maker(q);
  const sbox = (x, y, z, w, h, d, o) => rbox(m, x, y, z, w, h, d, { seg: 24, bevel: 0.14, pow: 3.6, ...o });
  use(M.gloss, 0, W, 1); sbox(0, 0.28, 0, 1.78, 0.42, 3.75, { bevel: 0.18, foot: 0.94 });
  sbox(0, 0.58, 1.20, 1.56, 0.30, 1.35, { bevel: 0.2, foot: 1.08 }); sbox(0, 0.58, -1.42, 1.56, 0.32, 0.92, { bevel: 0.2, foot: 1.08 });
  for (const s of [1, -1]) sbox(s * 0.78, 0.58, -0.18, 0.22, 0.24, 1.75, { bevel: 0.08 });
  for (const [x, z] of [[0.80, 1.18], [-0.80, 1.18], [0.80, -1.12], [-0.80, -1.12]]) m.ball(x * 0.97, 0.50, z, 0.24, 0.40, 0.52, 14, 10);
  use(M.cloth, 0, hex('#FFF1F6')); sbox(0, 0.40, -0.18, 1.36, 0.14, 2.0, { bevel: 0.05 });
  for (const [x, , z] of SEATS) { const y = z > 0 ? 0.50 : 0.60; use(M.cloth, 0, mix(C.blush, W, 0.35)); sbox(x, y, z, 0.62, 0.18, 0.60, { bevel: 0.08 }); sbox(x, y + 0.10, z - 0.34, 0.60, 0.58, 0.18, { bevel: 0.08 }); use(M.gloss, 0, C.gold).extrude(heartOutline(0.09, 14), 0.03, x, y + 0.45, z - 0.235); }
  use(M.gloss, 0, hex('#D8F2FF')); m.quad([0.66, 0.86, 0.78], [-0.66, 0.86, 0.78], [-0.56, 1.22, 0.56], [0.56, 1.22, 0.56], true); use(M.gloss, 0, C.gold); m.tube([[-0.68, 0.84, 0.79], [-0.57, 1.24, 0.55], [0.57, 1.24, 0.55], [0.68, 0.84, 0.79]], 0.028, 6);
  m.torus(0.40, 0.92, 0.66, 0.15, 0.020, 16, 6);
  for (const z of [1.90, -1.90]) { use(M.gloss, 0, C.gold); m.tube([[-0.72, 0.38, z * 0.965], [0, 0.36, z], [0.72, 0.38, z * 0.965]], 0.065, 8); }
  for (const s of [1, -1]) { use(M.glow, 0, hex('#FFF3C0')).ball(s * 0.52, 0.60, 1.80, 0.15, 0.15, 0.10, 12, 8); use(M.gloss, 0, C.gold).torus(s * 0.52, 0.60, 1.80, 0.155, 0.022, 16, 6); use(M.glow, 0, hex('#FF7FA6')).extrude(heartOutline(0.12, 16), 0.05, s * 0.52, 0.62, -1.86); }
  use(M.gloss, 0, C.gold).extrude(heartOutline(0.17, 18), 0.06, 0, 0.62, 1.88); // heart badge
  for (const s of [1, -1]) use(M.cloth, 0, C.rose).ball(s * 0.17, 0.96, -1.62, 0.18, 0.12, 0.085, 10, 7); use(M.cloth, 0, W).ball(0, 0.95, -1.64, 0.065, 0.075, 0.075, 8, 6);
  for (let b = 1; b < 5; b++) { const [x, y, z] = CAR.pivot[b]; use(M.cloth, b, hex('#5B3A6E')).torus(x, y, z, 0.27, 0.10, 20, 8, 0, TAU, 'x'); use(M.gloss, b, W).ball(x, y, z, 0.075, 0.21, 0.21, 14, 8); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; use(M.gloss, b, C.blush).ball(x + Math.sign(x) * 0.065, y + Math.cos(a) * 0.115, z + Math.sin(a) * 0.115, 0.022, 0.062, 0.062, 8, 5); } use(M.gloss, b, C.gold).ball(x + Math.sign(x) * 0.082, y, z, 0.025, 0.05, 0.05, 8, 5); }
  return m.packRigged();
}

// ------------------------------------------------------------------ Puffkin: our own creature. A dandelion that decided to be a pet.
export const PUFF = new Skeleton([['body', -1, 0, 0.24, 0], ['earL', 0, 0.10, 0.42, 0], ['earR', 0, -0.10, 0.42, 0], ['tail', 0, 0, 0.26, -0.24], ['footL', 0, 0.09, 0.05, 0.05], ['footR', 0, -0.09, 0.05, 0.05]]);
export function buildPuffkin(q = 1) {
  const { m, use, rings } = maker(q);
  use(M.skin, 0, W, 1).ball(0, 0.27, 0, 0.255, 0.245, 0.24, 18, 13); for (let k = 0; k < 22; k++) { const y = 1 - (k + 0.5) / 11, r = Math.sqrt(1 - y * y), a = k * 2.4, z = Math.sin(a) * r; if (z > 0.45 && y < 0.65) continue; m.color(k & 1 ? W : mix(W, C.plum, 0.05)); m.ball(Math.cos(a) * r * 0.215, 0.27 + y * 0.205, z * 0.20, 0.072, 0.068, 0.072, 8, 6); }
  use(M.skin, 0, hex('#FFF8F2')).ball(0, 0.215, 0.115, 0.165, 0.145, 0.135, 14, 10); eyes(use, 0, 0.085, 0.315, 0.205, 0.046); use(M.gloss, 0, hex('#FF7FA0')).ball(0, 0.268, 0.256, 0.018, 0.013, 0.012, 7, 5);
  for (const s of [1, -1]) { use(M.skin, 0, hex('#FFB3C8')).ball(s * 0.145, 0.262, 0.188, 0.030, 0.020, 0.018, 8, 5); const E = s > 0 ? 1 : 2; rings(M.skin, [[[s * 0.09, 0.42, 0], 0.045, W, E, E, 0, 0.026], [[s * 0.17, 0.56, 0], 0.070, W, E, E, 0, 0.034], [[s * 0.27, 0.56, 0], 0.062, W, E, E, 0, 0.030], [[s * 0.33, 0.44, 0], 0.012, W, E, E, 0, 0.010]], 9, 1); use(M.skin, s > 0 ? 4 : 5, W, 1).ball(s * 0.09, 0.035, 0.075, 0.062, 0.038, 0.092, 9, 6); }
  use(M.cloth, 3, W, 1).ball(0, 0.27, -0.28, 0.095, 0.095, 0.085, 11, 8);
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; use(M.cloth, 0, k & 1 ? C.blush : C.rose).ball(Math.cos(a) * 0.052, 0.545, Math.sin(a) * 0.052 + 0.02, 0.040, 0.018, 0.040, 8, 5); } use(M.gloss, 0, C.gold).ball(0, 0.56, 0.02, 0.026, 0.020, 0.026, 7, 5);
  return m.packRigged();
}

// ------------------------------------------------------------------ Heart Lantern: every region has one to wake
export const LANTERN = new Skeleton([['base', -1, 0, 0, 0], ['heart', 0, 0, 2.55, 0]]);
export function buildLantern(q = 1) {
  const { m, use, rings } = maker(q);
  rings(M.cloth, [[[0, -0.6, 0], 1.75, C.cream, 0], [[0, 0.18, 0], 1.6, C.cream, 0], [[0, 0.32, 0], 1.45, hex('#FFD3E4'), 0], [[0, 0.36, 0], 0.7, hex('#FFD3E4'), 0], [[0, 1.2, 0], 0.26, W, 0], [[0, 1.5, 0], 0.34, W, 0]], 22, 0, { flat: true });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; use(M.cloth, 0, k & 1 ? C.blush : W).ball(Math.sin(a) * 0.42, 1.56, Math.cos(a) * 0.42, 0.24, 0.10, 0.24, 10, 6); }
  use(M.gloss, 0, C.gold).torus(0, 2.55, 0, 1.05, 0.055, 32, 7); for (const s of [1, -1]) m.tube([[s * 0.25, 1.5, 0], [s * 0.55, 1.62, 0], [s * 0.72, 1.80, 0]], 0.05, 6);
  use(M.glow, 1, W, 1); for (const s of [1, -1]) m.ball(s * 0.27, 2.72, 0, 0.37, 0.36, 0.26, 16, 11); m.loft([{ p: [0, 1.98, 0], rx: 0.02, rz: 0.02 }, { p: [0, 2.25, 0], rx: 0.30, rz: 0.17 }, { p: [0, 2.5, 0], rx: 0.53, rz: 0.24 }, { p: [0, 2.68, 0], rx: 0.62, rz: 0.25 }], 18, { flat: true });
  return m.packRigged();
}

// ------------------------------------------------------------------ the big wheel at Pearly Cove
export const CABINS = 8, WHEEL_R = 8.6;
export const WHEEL = new Skeleton([['rim', -1, 0, 0, 0], ...Array.from({ length: CABINS }, (_, k) => { const a = k / CABINS * TAU; return ['c' + k, 0, Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, 0]; })]);
export function buildWheel(q = 1) {
  const { m, use } = maker(q), cols = [C.rose, C.butter, C.sky, C.mint, C.lilac, C.peach, C.blush, C.gold];
  for (const z of [-1.1, 1.1]) { use(M.gloss, 0, W).torus(0, 0, z, WHEEL_R, 0.16, 56, 7); m.color(C.blush).torus(0, 0, z, WHEEL_R * 0.55, 0.09, 40, 6); for (let k = 0; k < CABINS; k++) { const a = k / CABINS * TAU; use(M.gloss, 0, k & 1 ? W : C.blush).tube([[0, 0, z], [Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, z]], 0.085, 6); } for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; use(M.glow, 0, cols[k % 8]).ball(Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R, z * 1.17, 0.15, 0.15, 0.15, 7, 5); } }
  use(M.glow, 0, C.butter).extrude(starOutline(1.1), 0.4, 0, 0, 1.35);
  for (let k = 0; k < CABINS; k++) { const [x, y] = WHEEL.pivot[k + 1], b = k + 1, c = cols[k]; use(M.gloss, b, W).tube([[x, y, -1.1], [x, y, 1.1]], 0.07, 6); use(M.gloss, b, c); m.lathe(x, y - 1.75, 0, [[0, 0.35], [0.12, 0.72], [0.55, 0.86], [0.62, 0.80], [0.30, 0.62], [0.26, 0.05]], 18); for (const s of [1, -1]) use(M.gloss, b, W).tube([[x + s * 0.76, y - 1.15, 0], [x + s * 0.62, y - 0.1, 0]], 0.035, 5); use(M.cloth, b, W); m.lathe(x, y - 0.25, 0, [[0, 0.92], [0.12, 0.86], [0.42, 0.42], [0.56, 0.04]], 18, { open: true }); m.color(c); for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; m.ball(x + Math.sin(a) * 0.90, y - 0.27, Math.cos(a) * 0.90, 0.10, 0.09, 0.10, 6, 5); } }
  return m.packRigged();
}
