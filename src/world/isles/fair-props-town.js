// The fair's streets: the entrance arch, the big top, the stands, the star button, lamps and strings of light.
import { TAU } from '../../core/math.js';
import { mix, hex } from '../../brand.js';
import { PROPS, rbox, bowShape } from '../props.js';
import { TENT } from './fair-plan.js';
import { W, CREAM, GOLD, ROSE, BUTTER, SKY, MINT, LILAC, PEACH, BLUSH, DEEP, BERRY, RED, WOOD, PLANK, BRIGHT, S, tint, shade, revolve, bulb, star3d, candy, strut, flag, garland, disc, foot, balloon } from './fair-kit.js';

const around = (n, f) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU; f(Math.sin(a), Math.cos(a), k, a); } };

// ---------------------------------------------------------------- the entrance arch
export const ARCH_HALF = 5.7;
PROPS.fairarch = {
  shadows: [-1, 1].map((s) => ({ x: s * ARCH_HALF, z: 0, r: 1.2, h: 9, k: 0.45 })),
  solids: [-1, 1].map((s) => ({ x: s * ARCH_HALF, z: 0, r: 1.05, y0: -1, y1: 7 })), lamp: 6,
  build(m, d) {
    const g = S(d, 24, 14, 8);
    for (const s of [-1, 1]) {
      const x = s * ARCH_HALF;
      m.color(LILAC).lathe(x, -0.3, 0, [[0, 1.25], [0.6, 1.15], [0.75, 0.95], [1.3, 0.85], [1.4, 0.7]], g, { capB: true });
      candy(m, x, 0, 1.05, 6.4, 0.62, s < 0 ? ROSE : SKY, CREAM, d, 0.5);
      m.color(CREAM).lathe(x, 6.3, 0, [[0, 0.66], [0.2, 0.98], [0.5, 1.02], [0.62, 0.86]], g, { capB: true });
      revolve(m, x, 6.9, 0, [[0, 1.1], [0.25, 0.94], [0.9, 0.55], [1.7, 0.24], [2.25, 0.03]], S(d, 16, 12, 8), (i, j) => ((j >> (d > 1 ? 0 : 1)) & 1 ? CREAM : s < 0 ? BERRY : mix(SKY, DEEP, 0.35)));
      flag(m, x, 9.0, 0, 1.6, s < 0 ? BUTTER : ROSE, d, s * 1.45);
      around(S(d, 12, 8, 0), (sx, sz, k) => bulb(m, x + sx * 1.02, 6.8, sz * 1.02, 0.11, BRIGHT[k % 6]));
      if (d < 2) for (const z of [-0.66, 0.66]) star3d(m, x, 4.2, z, 0.55, 0.14, GOLD, 0.45);
    }
    // the great curve: a padded ribbon of colour blocks with a gold edge and two rows of lights
    const seg = S(d, 24, 14, 8), P = (t, off = 0, z = 0) => [-Math.cos(t * Math.PI) * (ARCH_HALF + off * 0.2), 5.7 + Math.sin(t * Math.PI) * (2.9 + off) + off * (1 - Math.sin(t * Math.PI)) * 0.2, z];
    for (let k = 0; k < seg; k++) {
      const a = k / seg, b = (k + 1) / seg, col = k & 1 ? CREAM : BRIGHT[[0, 4, 2, 3, 1, 5][(k >> 1) % 6]];
      m.color(col).tube([P(a), P((a + b) / 2), P(b)], 0.44, S(d, 10, 6, 4));
    }
    m.set({ gloss: 1 }).color(GOLD, 0.2);
    for (const off of [-0.56, 0.56]) m.tube(Array.from({ length: S(d, 25, 13, 7) }, (_, k) => P(k / (S(d, 25, 13, 7) - 1), off)), 0.11, S(d, 7, 5, 3));
    m.set({ gloss: 0 });
    const n = S(d, 26, 12, 6);
    for (let k = 0; k < n; k++) for (const z of [-0.47, 0.47]) { const p = P((k + 0.5) / n, 0, z); bulb(m, p[0], p[1], p[2], S(d, 0.11, 0.17, 0.28), k & 1 ? CREAM : BUTTER, 1); }
    // on the crest: the great star with a bow, seen from the causeway
    const top = 5.7 + 2.9;
    star3d(m, 0, top + 2.05, 0, 1.75, 0.46, GOLD, 0.45);
    for (const z of [-0.36, 0.36]) star3d(m, 0, top + 2.05, z, 0.72, 0.2, CREAM, 0.8);
    for (const s of [-1, 1]) if (d < 2) { m.push(0, top + 0.5, s * 0.42, s < 0 ? Math.PI : 0); bowShape(m, 0, 0, 0, 1.15, ROSE, d); m.pop(); }
    for (const s of [-1, 1]) { star3d(m, s * 2.6, top + 0.95, 0, 0.62, 0.2, BUTTER, 0.55); star3d(m, s * 4.1, top - 0.05, 0, 0.44, 0.16, ROSE, 0.55); }
    if (d < 2) for (const [x, y, c] of [[-2.4, 6.6, SKY], [0, 7.0, ROSE], [2.4, 6.6, MINT]]) { // hanging stars under the curve
      strut(m, [x, y + 0.45, 0], [x, y + 1.6, 0], 0.025, DEEP); m.push(0, 0, 0, 0); star3d(m, x, y, 0, 0.45, 0.14, c, 0.7); m.pop();
    }
  },
};

// ---------------------------------------------------------------- the big top
export const tentWall = (k) => (k / 24) * TAU;               // wedge k runs from tentWall(k) to tentWall(k+1), 0 = the front
export const OPEN = [22, 23, 0, 1, 17, 18];                  // the front doors and a side way out
export const STAGE = { z: -5.6, r: 3.3, top: 0.5 };
export const SPOTS_AT = [[-6.6, 4.4, -2.6], [6.6, 4.4, -2.6], [-5.4, 4.4, 5], [5.4, 4.4, 5]]; // where the spotlights hang
const R = TENT.r, WALL = TENT.wall;
const ROOF = [[WALL - 0.02, R + 0.55], [WALL + 0.45, R - 0.15], [WALL + 1.65, R * 0.7], [WALL + 3.9, R * 0.36], [WALL + 6.1, R * 0.13], [WALL + 7.3, 0.28]];
const wallAt = (th, r = R) => [Math.sin(th) * r, Math.cos(th) * r];
PROPS.fairbigtop = {
  shadows: [{ x: 0, z: 0, r: R * 0.95, h: 8, k: 0.28 }, { x: 0, z: -3, r: 4, h: 9, k: 0.2 }],
  solids: [
    ...Array.from({ length: 24 }, (_, k) => k).filter((k) => !OPEN.includes(k)).map((k) => { const th = tentWall(k + 0.5), [x, z] = wallAt(th); return { x, z, ry: th, hx: R * Math.sin(Math.PI / 24) + 0.02, hz: 0.16, y0: -1, y1: WALL }; }),
    { x: 0, z: STAGE.z, r: STAGE.r, y0: -1, y1: STAGE.top, platform: 1 }, { x: 0, z: STAGE.z, r: STAGE.r + 0.75, y0: -1, y1: 0.25, platform: 1 },
  ],
  lamp: 5,
  build(m, d) {
    const sub = S(d, 2, 1, 1);
    // the roof: red and cream wedges, warm inside
    revolve(m, 0, 0, 0, ROOF, 24 * sub, (i, j) => (Math.floor(j / sub) & 1 ? CREAM : RED), { inside: d < 2, warm: 0.3 });
    m.color(GOLD, 0.25).lathe(0, WALL + 7.2, 0, [[0, 0.42], [0.3, 0.55], [0.7, 0.3], [0.95, 0.05]], S(d, 16, 10, 6), { capB: false });
    flag(m, 0, WALL + 8.1, 0, 2.3, BUTTER, d, 1.2);
    // the valance: little tongues round the eave
    for (let k = 0; k < 24; k++) {
      const a = tentWall(k), b = tentWall(k + 1), col = k & 1 ? ROSE : BUTTER, A = wallAt(a, R + 0.55), B = wallAt(b, R + 0.55), M = wallAt((a + b) / 2, R + 0.6);
      const y = WALL - 0.02;
      m.color(col); m.quad([A[0], y - 0.34, A[1]], [B[0], y - 0.34, B[1]], [B[0], y, B[1]], [A[0], y, A[1]], true);
      if (d < 2) m.tri3([A[0], y - 0.34, A[1]], [M[0], y - 0.78, M[1]], [B[0], y - 0.34, B[1]], true);
      bulb(m, A[0] * 1.012, y - 0.05, A[1] * 1.012, S(d, 0.12, 0.16, 0.3), BRIGHT[k % 6]);
    }
    // the walls: curtains with soft folds, and the doorways tied back
    for (let k = 0; k < 24; k++) {
      if (OPEN.includes(k)) continue;
      const n = S(d, 4, 2, 1);
      for (let i = 0; i < n; i++) {
        const a = tentWall(k + i / n), b = tentWall(k + (i + 1) / n), ra = R - 0.02 + (d < 2 && i & 1 ? 0.2 : 0), rb = R - 0.02 + (d < 2 && !(i & 1) && n > 1 ? 0.2 : 0);
        const A = wallAt(a, ra), B = wallAt(b, rb);
        m.color(k & 1 ? tint(ROSE, 0.55) : CREAM, 0.16);
        m.quad([A[0], -0.1, A[1]], [B[0], -0.1, B[1]], [B[0], WALL, B[1]], [A[0], WALL, A[1]], true);
      }
    }
    for (let k = 0; k < 24; k++) { // thin posts between the wedges, not across a doorway
      if (OPEN.includes(k) && OPEN.includes((k + 23) % 24)) continue;
      const [x, z] = wallAt(tentWall(k), R + 0.08);
      m.color(GOLD, 0.15).cyl(x, -0.1, z, 0.11, WALL + 0.15, S(d, 7, 5, 3));
    }
    if (d < 2) for (const [k, side] of [[22, -1], [2, 1], [17, -1], [19, 1]]) { // swept-back curtains beside each way in
      const th = tentWall(k), [x, z] = wallAt(th, R + 0.05), [dx, dz] = wallAt(th + Math.PI / 2, side);
      m.color(RED).tube([[x, WALL, z], [x - dx * 0.7, WALL * 0.72, z - dz * 0.7], [x + dx * 0.05, WALL * 0.4, z + dz * 0.05], [x - dx * 0.3, -0.1, z - dz * 0.3]], 0.3, S(d, 9, 6), 0.42);
      m.color(GOLD, 0.3).ball(x, WALL * 0.4, z, 0.4, 0.14, 0.4, S(d, 10, 6), S(d, 6, 4));
    }
    // a garland round the inside, and strings up to the middle
    if (d < 2) for (let k = 0; k < 12; k++) { const A = wallAt(tentWall(k * 2), R - 0.5), B = wallAt(tentWall(k * 2 + 2), R - 0.5); garland(m, [A[0], WALL - 0.15, A[1]], [B[0], WALL - 0.15, B[1]], 0.35, S(d, 0.9, 1.8), d, 0.1, k); }
    if (d === 0) for (let k = 0; k < 6; k++) { const A = wallAt(tentWall(k * 4 + 2), R - 0.6); garland(m, [A[0], WALL + 0.1, A[1]], [0, WALL + 4.6, 0], 0.5, 1.2, d, 0.09, k); }
    // the stage: two round steps, a velvet backdrop with a star
    m.color(LILAC).lathe(0, -0.1, STAGE.z, [[0, STAGE.r + 0.75], [0.35, STAGE.r + 0.72]], S(d, 30, 18, 10), { capB: false });
    m.color(tint(LILAC, 0.45)).lathe(0, 0.25, STAGE.z, [[0, STAGE.r + 0.72], [0.01, 0.02]], S(d, 30, 18, 10), { capB: false });
    m.color(BERRY).lathe(0, 0.2, STAGE.z, [[0, STAGE.r], [0.3, STAGE.r - 0.04]], S(d, 30, 18, 10), { capB: false });
    revolve(m, 0, 0, STAGE.z, [[0.5, STAGE.r - 0.04], [0.505, STAGE.r * 0.55], [0.51, 0.02]], S(d, 30, 18, 10), (i, j) => (i === 0 ? GOLD : (j >> (d ? 0 : 1)) & 1 ? PLANK : tint(PEACH, 0.4)));
    { // a velvet curtain in soft folds, with a gold rail along the top
      const n = S(d, 36, 18, 8), P = (k, y) => { const th = Math.PI * (0.6 + (k / n) * 0.8), [x, z] = wallAt(th, R - (k & 1 ? 0.75 : 0.35)); return [x, y, z]; };
      for (let k = 0; k < n; k++) { m.color((k >> (d ? 0 : 1)) & 1 ? BERRY : mix(BERRY, RED, 0.55), 0.18); m.quad(P(k, -0.1), P(k + 1, -0.1), P(k + 1, 4.1), P(k, 4.1), true); }
      m.color(GOLD, 0.3).tube(Array.from({ length: S(d, 13, 7, 5) }, (_, k) => { const th = Math.PI * (0.6 + (k / (S(d, 13, 7, 5) - 1)) * 0.8), [x, z] = wallAt(th, R - 0.55); return [x, 4.15, z]; }), 0.16, S(d, 8, 5, 3));
    }
    star3d(m, 0, 2.7, -R + 1.25, 1.3, 0.2, GOLD, 0.75); star3d(m, 0, 2.7, -R + 1.5, 0.55, 0.12, CREAM, 0.9);
    for (let k = 0; k < S(d, 9, 5, 0); k++) { const a = Math.PI * (k / (S(d, 9, 5) - 1)) - Math.PI / 2; bulb(m, Math.sin(a) * (STAGE.r + 0.05), STAGE.top - 0.1, STAGE.z + Math.cos(a) * (STAGE.r + 0.05), 0.1, BRIGHT[k % 6], 1); }
    // the posts the spotlights hang from
    for (const [x, y, z] of SPOTS_AT) {
      m.color(DEEP).cyl(x, -0.1, z, 0.1, y + 0.45, S(d, 8, 5, 4)); if (d < 2) foot(m, x, 0, z, 0.3, 0.22, LILAC, d);
      m.color(GOLD, 0.2).ball(x, y + 0.45, z, 0.16, 0.16, 0.16, S(d, 8, 5, 4), S(d, 6, 4, 3));
    }
    // two candy-striped door posts with stars to say: come in
    for (const s of [-1, 1]) { const [x, z] = wallAt(s * tentWall(2), R + 0.75); candy(m, x, z, -0.1, 4.1, 0.2, RED, CREAM, d); foot(m, x, 0, z, 0.36, 0.3, LILAC, d); star3d(m, x, 4.55, z, 0.5, 0.15, GOLD, 0.6); }
  },
};

// ---------------------------------------------------------------- the balloon cart
PROPS.fairballoons = {
  shadows: [{ x: 0, z: 0, r: 1.3, h: 2, k: 0.4 }], solids: [{ x: 0, z: 0, r: 1.15, y0: 0, y1: 1.2 }],
  build(m, d) {
    const g = S(d, 18, 10, 6);
    m.color(SKY); rbox(m, 0, 0.45, 0, 2, 0.75, 1.15, { seg: S(d, 28, 16, 8), bevel: 0.2 });
    m.color(CREAM); rbox(m, 0, 1.12, 0, 2.15, 0.14, 1.3, { seg: S(d, 28, 16, 8), bevel: 0.05 });
    for (const x of [-0.72, 0.72]) for (const z of [-0.66, 0.66]) {
      m.set({ gloss: 1 }).color(ROSE).torus(x, 0.36, z, 0.3, 0.07, S(d, 18, 10, 8), S(d, 7, 5, 4)); m.set({ gloss: 0 });
      if (d < 2) { m.color(GOLD, 0.2).ball(x, 0.36, z, 0.08, 0.08, 0.08, 7, 5); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; strut(m, [x - Math.cos(a) * 0.28, 0.36 - Math.sin(a) * 0.28, z], [x + Math.cos(a) * 0.28, 0.36 + Math.sin(a) * 0.28, z], 0.025, CREAM); } }
    }
    for (const s of [-1, 1]) if (d < 2) star3d(m, s * 0.5, 0.82, 0.6, 0.22, 0.07, GOLD, 0.45);
    // a striped umbrella on a gold stem
    m.color(GOLD, 0.15).cyl(-0.55, 1.2, -0.1, 0.05, 1.75, S(d, 8, 5, 4));
    revolve(m, -0.55, 2.7, -0.1, [[0, 1.3], [0.3, 0.95], [0.52, 0.45], [0.6, 0.02]], S(d, 24, 16, 8), (i, j) => ((j >> (d ? 0 : 1)) & 1 ? CREAM : ROSE), { inside: d < 2 });
    bulb(m, -0.55, 3.42, -0.1, 0.12, GOLD, 0.8);
    // a great bunch of balloons, nodding
    const bunch = [[0, 1.75, 0, 0], [0.5, 1.45, 0.25, 2], [-0.45, 1.35, 0.3, 1], [0.2, 2.35, -0.2, 3], [0.75, 2.05, -0.1, 4], [-0.2, 2.6, 0.2, 5], [0.55, 2.8, 0.05, 0], [0.1, 1.9, 0.5, 4], [0.95, 1.55, -0.25, 1], [0.35, 1.2, -0.45, 3]];
    for (const [i, [bx, by, bz, c]] of bunch.entries()) {
      if (d > 1 && i > 5) break;
      m.set({ sway: 0.3 + by * 0.1 }); balloon(m, 0.45 + bx * 0.85, 1.4 + by, bz, 0.34, BRIGHT[c], d);
      if (d < 2) { m.color(CREAM).tube([[0.6, 1.25, 0], [0.45 + bx * 0.6, 0.95 + by * 0.75, bz * 0.6], [0.45 + bx * 0.85, 1.0 + by, bz]], 0.012, 3); }
      m.set({ sway: 0 });
    }
  },
};

// ---------------------------------------------------------------- popcorn
PROPS.fairpopcorn = {
  shadows: [{ x: 0, z: 0, r: 1.4, h: 3, k: 0.45 }], solids: [{ x: 0, z: 0, r: 1.25, y0: 0, y1: 2.4 }],
  build(m, d) {
    m.color(RED); rbox(m, 0, 0.35, 0, 2.2, 0.85, 1.4, { seg: S(d, 28, 16, 8), bevel: 0.18 });
    m.color(CREAM); rbox(m, 0, 1.15, 0, 2.35, 0.13, 1.55, { seg: S(d, 28, 16, 8), bevel: 0.05 });
    if (d < 2) for (let k = -2; k <= 2; k++) { m.color(CREAM); rbox(m, k * 0.42, 0.45, 0.7, 0.18, 0.6, 0.06, { seg: 8, bevel: 0.02 }); }
    for (const x of [-0.8, 0.8]) { m.set({ gloss: 1 }).color(GOLD, 0.1).torus(x, 0.34, 0.74, 0.3, 0.07, S(d, 18, 10, 8), S(d, 7, 5, 4)); m.set({ gloss: 0 }); if (d < 2) m.color(CREAM).ball(x, 0.34, 0.74, 0.1, 0.1, 0.06, 7, 5); }
    // the glass cabinet: four gold posts, warm light and a heap of popcorn
    for (const x of [-1, 1]) for (const z of [-0.62, 0.62]) m.color(GOLD, 0.2).cyl(x, 1.25, z, 0.07, 1.05, S(d, 8, 5, 4));
    m.color(tint(BUTTER, 0.45), 0.55); m.quad([-1, 1.28, -0.66], [1, 1.28, -0.66], [1, 2.3, -0.66], [-1, 2.3, -0.66], true);
    const pop = S(d, 46, 16, 6);
    for (let k = 0; k < pop; k++) {
      const a = k * 2.4, q = Math.sqrt((k + 0.5) / pop), x = Math.sin(a) * q * 0.85, z = Math.cos(a) * q * 0.45, y = 1.36 + (1 - q * q) * 0.45 + (k % 3) * 0.04;
      m.color(k % 3 ? hex('#FFE9A6') : hex('#FFC94D'), 0.42).ball(x, y, z, S(d, 0.14, 0.24, 0.36), S(d, 0.12, 0.2, 0.3), S(d, 0.14, 0.24, 0.36), S(d, 6, 5), S(d, 4, 4));
    }
    revolve(m, 0, 2.28, 0, [[0, 1.45], [0.14, 1.42], [0.6, 0.9], [0.82, 0.1]], S(d, 24, 16, 8), (i, j) => ((j >> (d ? 0 : 1)) & 1 ? CREAM : RED), { inside: d < 2 });
    around(S(d, 14, 8, 0), (sx, sz, k) => bulb(m, sx * 1.44, 2.28, sz * 1.44, 0.09, k & 1 ? BUTTER : CREAM, 1));
    // the giant bucket on top, overflowing
    revolve(m, 0, 3.05, 0, [[0, 0.36], [0.85, 0.56]], S(d, 24, 16, 8), (i, j) => ((j >> (d ? 0 : 1)) & 1 ? CREAM : RED));
    m.color(GOLD, 0.2).torus(0, 3.9, 0, 0.56, 0.06, S(d, 24, 14, 8), S(d, 6, 4, 3), 0, TAU, 'y');
    for (let k = 0; k < S(d, 16, 8, 3); k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / S(d, 16, 8, 3)) * 0.45, r = S(d, 0.18, 0.25, 0.4); m.color(k % 3 ? hex('#FFE9A6') : hex('#FFC94D'), 0.42).ball(Math.sin(a) * q, 3.98 + (0.45 - q) * 0.7, Math.cos(a) * q, r, r * 0.85, r, S(d, 7, 5, 5), S(d, 5, 4, 4)); }
    if (d < 2) star3d(m, 0, 3.45, 0.62, 0.24, 0.07, GOLD, 0.6);
  },
};

// ---------------------------------------------------------------- candy floss
const cloud = (m, x, y, z, r, col, d) => {
  const hi = mix(col, W, 0.45), tone = (cp) => mix(col, hi, Math.max(0, cp));
  m.color(col, 0.15);
  for (const [dx, dy, dz, k] of S(d, [[0, 0, 0, 1], [0.55, 0.25, 0.1, 0.72], [-0.5, 0.3, -0.1, 0.68], [0.1, 0.75, 0, 0.7], [0.2, -0.45, 0.3, 0.6], [-0.2, -0.1, -0.55, 0.62]], [[0, 0, 0, 1.15], [0.3, 0.55, 0, 0.8]], [[0, 0.2, 0, 1.35]]))
    m.ball(x + dx * r, y + dy * r, z + dz * r, r * k, r * k * 0.95, r * k, S(d, 9, 7, 6), S(d, 6, 5, 4), tone);
};
PROPS.fairfloss = {
  shadows: [{ x: 0, z: 0, r: 1.5, h: 3, k: 0.4 }], solids: [{ x: 0, z: 0, r: 1.3, y0: 0, y1: 1.3 }],
  build(m, d) {
    const g = S(d, 26, 16, 8);
    revolve(m, 0, 0, 0, [[-0.1, 1.3], [0.2, 1.22], [1.0, 1.25], [1.12, 1.36]], g, (i, j) => ((j >> (d ? 0 : 1)) & 1 ? CREAM : mix(ROSE, W, 0.15)));
    m.color(CREAM).lathe(0, 1.1, 0, [[0, 1.4], [0.13, 1.36], [0.15, 0.7]], g, { capB: false });
    m.color(SKY).lathe(0, 1.24, 0, [[0, 0.68], [0.34, 0.9], [0.4, 0.82]], g, { capB: false });
    cloud(m, 0, 1.55, 0, 0.42, BLUSH, d);
    for (const s of [-1, 1]) { m.color(GOLD, 0.15).cyl(s * 1.15, 1.2, -0.55, 0.06, 1.75, S(d, 8, 5, 4)); }
    revolve(m, 0, 2.85, -0.1, [[0, 1.55], [0.12, 1.5], [0.55, 0.8], [0.72, 0.04]], S(d, 24, 16, 8), (i, j) => ((j >> (d ? 0 : 1)) & 1 ? BUTTER : LILAC), { inside: d < 2 });
    around(S(d, 14, 8, 0), (sx, sz, k) => bulb(m, sx * 1.55, 2.84, sz * 1.55 - 0.1, 0.09, BRIGHT[k % 6], 1));
    // floss on sticks, waiting to be chosen
    for (const [x, z, c] of [[-0.95, 0.55, BLUSH], [-0.5, 0.95, SKY], [0.5, 0.95, LILAC], [0.95, 0.55, BLUSH]]) {
      strut(m, [x, 1.2, z], [x * 1.08, 1.72, z * 1.08], 0.028, CREAM); cloud(m, x * 1.1, 1.95, z * 1.1, 0.2, c, d);
    }
    // and a giant one on the roof
    strut(m, [0, 3.4, -0.1], [0, 4.0, -0.1], 0.09, CREAM); cloud(m, 0, 4.45, -0.1, 0.6, BLUSH, d);
    m.color(W, 0.35); if (d < 2) for (let k = 0; k < S(d, 14, 6); k++) { const a = k * 0.62; m.ball(Math.sin(a) * 0.62 * (1 - k / 30), 4.05 + k * 0.065, Math.cos(a) * 0.62 * (1 - k / 30) - 0.1, 0.09, 0.09, 0.09, 5, 4); }
  },
};

// ---------------------------------------------------------------- the great star button
export const BUTTON_PAD = 2.5;
PROPS.fairstarbutton = {
  shadows: [{ x: 0, z: 0, r: 2.4, h: 1, k: 0.3 }, { x: 0, z: -2.1, r: 1, h: 2, k: 0.35 }],
  solids: [{ x: 0, z: 0, r: BUTTON_PAD, y0: -1, y1: 0.3, platform: 1 }, { x: 0, z: 0, r: 0.55, y0: 0, y1: 0.85, platform: 1 }, { x: 0, z: -2.35, hx: 1.1, hz: 0.35, y0: 0, y1: 1.2 }],
  build(m, d) {
    disc(m, 0, 0, 0, BUTTON_PAD, 0.3, LILAC, d, tint(LILAC, 0.4));
    around(S(d, 18, 10, 6), (sx, sz, k) => bulb(m, sx * (BUTTON_PAD - 0.22), 0.36, sz * (BUTTON_PAD - 0.22), S(d, 0.1, 0.13, 0.2), BRIGHT[k % 6]));
    m.color(CREAM).lathe(0, 0.25, 0, [[0, 0.7], [0.15, 0.45], [0.4, 0.42], [0.48, 0.55]], S(d, 24, 14, 8), { capB: true });
    // the button: a fat star lying on its back
    const P = (k, r, y) => { const a = (k / 10) * TAU, q = k % 2 ? r * 0.56 : r; return [Math.sin(a) * q, y, Math.cos(a) * q]; };
    m.color(GOLD, 0.45); for (let k = 0; k < 10; k++) {
      m.quad(P(k, 1.35, 0.68), P(k + 1, 1.35, 0.68), P(k + 1, 1.45, 0.82), P(k, 1.45, 0.82));
      m.quad(P(k, 1.45, 0.82), P(k + 1, 1.45, 0.82), P(k + 1, 1.1, 0.97), P(k, 1.1, 0.97));
      m.tri3([0, 1.14, 0], P(k, 1.1, 0.97), P(k + 1, 1.1, 0.97));
      m.tri3([0, 0.6, 0], P(k + 1, 1.35, 0.68), P(k, 1.35, 0.68));
    }
    m.color(CREAM, 0.9).ball(0, 1.12, 0, 0.3, 0.1, 0.3, S(d, 14, 8, 6), S(d, 8, 5, 4));
    // three firework pots behind, waiting
    for (const [x, c, h] of [[-0.75, ROSE, 0.85], [0, SKY, 1.15], [0.75, MINT, 0.85]]) {
      const z = -2.35; revolve(m, x, 0, z, [[0, 0.3], [h, 0.3], [h + 0.02, 0.38], [h + 0.14, 0.36]], S(d, 14, 10, 6), c);
      m.color(DEEP).lathe(x, h, z, [[0, 0.3], [0.02, 0.02]], S(d, 14, 10, 6), { capB: false });
      star3d(m, x, h * 0.55, z + 0.32, 0.17, 0.05, BUTTER, 0.7);
      candy(m, x, z, h - 0.1, h + 0.55, 0.16, c, CREAM, d, 1.6);                  // a rocket peeping out, waiting
      m.color(BERRY).lathe(x, h + 0.55, z, [[0, 0.24], [0.04, 0.22], [0.46, 0.02]], S(d, 12, 8, 5), { capB: false });
      star3d(m, x, h + 1.14, z, 0.14, 0.045, GOLD, 0.8);
    }
  },
};

// ---------------------------------------------------------------- a fairground lamp
PROPS.fairlamp = {
  shadows: [{ x: 0, z: 0, r: 0.3, h: 3.5, k: 0.35 }], solids: [{ x: 0, z: 0, r: 0.22, y0: 0, y1: 3 }], lamp: 3.6,
  build(m, d, v) {
    foot(m, 0, 0, 0, 0.3, 0.3, LILAC, d);
    candy(m, 0, 0, 0.1, 3.15, 0.09, BRIGHT[Math.floor(v * 5.99)], CREAM, d);
    m.color(GOLD, 0.2).lathe(0, 3.1, 0, [[0, 0.1], [0.1, 0.3], [0.16, 0.22]], S(d, 10, 7, 5), { capB: true });
    m.color(tint(BUTTER, 0.4), 0.95).ball(0, 3.58, 0, 0.34, 0.36, 0.34, S(d, 12, 8, 5), S(d, 8, 5, 4));
    if (d < 2) { m.color(GOLD, 0.2).lathe(0, 3.86, 0, [[0, 0.24], [0.14, 0.14], [0.2, 0.02]], S(d, 10, 7), { capB: false }); star3d(m, 0, 4.3, 0, 0.22, 0.06, GOLD, 0.7); }
  },
};

// ---------------------------------------------------------------- a string of lights between two posts; v = span / 40
export const span = (v) => v * 40;
PROPS.fairlights = {
  shadows: [], solids: [],
  solidsFor: (v) => [-1, 1].map((s) => ({ x: (s * span(v)) / 2, z: 0, r: 0.16, y0: 0, y1: 4.6 })),
  build(m, d, v) {
    const h = span(v) / 2;
    for (const x of [-h, h]) {
      if (d < 2) foot(m, x, 0, 0, 0.2, 0.2, LILAC, d);
      m.color(CREAM).cyl(x, -0.1, 0, 0.07, 4.65, S(d, 6, 4, 3));
      m.color(GOLD, 0.3).ball(x, 4.65, 0, 0.14, 0.14, 0.14, S(d, 7, 5, 4), S(d, 5, 4, 3));
    }
    garland(m, [-h, 4.5, 0], [h, 4.5, 0], Math.min(0.9, span(v) * 0.07), 1.2, d, 0.11, Math.round(v * 97));
  },
};
