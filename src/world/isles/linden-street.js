// The street furniture of Lindenlight: arched stone bridges, boat landings, market stalls, lamps, bell posts,
// the maypole, the lantern stand, flower tubs and strings of lanterns.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { BASE, BED, BANK, LOOP, CENTRE, canalAt, loopPoint } from './linden-land.js';
import { W, CREAM, GOLD, TIMBER, TIMBER2, WOOD, PLANK, STONE, STONE2, STONE3, LEAF, LEAF2, IRON, GLOW, PETALS, S, pale, deep, pick, rect, bar, fan, arch, disc, gem, block, lantern, garland, skirt } from './linden-kit.js';
import { pretzel } from './linden-shops.js';

const ROSE = hex('#E8768C'), TEAL = hex('#54AEA7'), VIOLET = hex('#8C76CC'), BLUE = hex('#689BD4'), BUTTER = hex('#F6C766');

// ================================================================ arched stone bridges: local z runs across the water
export const BRIDGE = { half: 7, rise: 1.65, w: 3.9 };
const deckAt = (z) => { const q = Math.min(1, Math.max(0, (BRIDGE.half - Math.abs(z)) / (BRIDGE.half - 1.1))); return BRIDGE.rise * q; };
const STEPS = (() => { // walkable slabs, up one side, over the crown, down the other
  const n = 8, len = (BRIDGE.half - 1.1) / n, out = [];
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) out.push({ z: s * (BRIDGE.half - len * (k + 0.5)), hz: len / 2 + 0.03, top: (BRIDGE.rise * (k + 1)) / n });
  out.push({ z: 0, hz: 1.14, top: BRIDGE.rise });
  return out;
})();
export const lindenbridge = {
  shadows: [],
  solids: [
    ...STEPS.map((q) => ({ x: 0, z: q.z, hx: BRIDGE.w / 2, hz: q.hz, y0: Math.abs(q.z) > 4.6 ? -1.6 : q.top - 0.45, y1: q.top, platform: 1 })),
    ...STEPS.filter((q) => Math.abs(q.z) < 6).flatMap((q) => [-1, 1].map((s) => ({ x: s * (BRIDGE.w / 2 + 0.14), z: q.z, hx: 0.14, hz: q.hz, y0: q.top - 0.4, y1: q.top + 0.85 }))),
  ],
  build(m, d) {
    const hw = BRIDGE.w / 2 + 0.28, n = S(d, 28, 12, 7), stone = hex('#E6D0DE');
    const under = (z) => (Math.abs(z) < 4.2 ? -2.6 + 3.55 * Math.sqrt(Math.max(0, 1 - (z / 4.2) ** 2)) : -2.9);
    for (let k = 0; k < n; k++) {
      const z0 = -BRIDGE.half + (2 * BRIDGE.half * k) / n, z1 = -BRIDGE.half + (2 * BRIDGE.half * (k + 1)) / n, y0 = deckAt(z0) + 0.02, y1 = deckAt(z1) + 0.02, u0 = under(z0), u1 = under(z1);
      m.color(stone);
      m.quad([hw, u1, z1], [hw, u0, z0], [hw, y0, z0], [hw, y1, z1]);
      m.quad([-hw, u0, z0], [-hw, u1, z1], [-hw, y1, z1], [-hw, y0, z0]);
      m.color(deep(stone, 0.24)); m.quad([-hw, u0, z0], [hw, u0, z0], [hw, u1, z1], [-hw, u1, z1]);
      if (d < 2 && u0 > -2.8) for (const s of [-1, 1]) { // the ring of arch stones
        m.color(k & 1 ? ROSE : CREAM); const x = s * (hw + 0.02), a = [x, u0, z0], b = [x, u1, z1], c = [x, u1 + 0.34, z1], e = [x, u0 + 0.34, z0];
        s > 0 ? m.quad(b, a, e, c) : m.quad(a, b, c, e);
      }
    }
    for (const q of STEPS) { // the setts you walk on
      const x = BRIDGE.w / 2 + 0.04, a = q.z - q.hz, b = q.z + q.hz, y = q.top + 0.035;
      m.color(Math.round(q.z * 2) & 1 ? STONE3 : hex('#F1D5CB')); m.quad([-x, y, b], [x, y, b], [x, y, a], [-x, y, a]);
      const lo = q.top - 0.24; m.color(STONE); if (q.z < -1) m.quad([x, lo, a], [-x, lo, a], [-x, y, a], [x, y, a]); else if (q.z > 1) m.quad([-x, lo, b], [x, lo, b], [x, y, b], [-x, y, b]);
    }
    // parapets with rounded copings and little lanterns on the end posts
    const line = (x, up) => Array.from({ length: S(d, 15, 7, 5) }, (_, k) => { const z = -BRIDGE.half + 0.5 + ((2 * BRIDGE.half - 1) * k) / (S(d, 15, 7, 5) - 1); return [x, deckAt(z) + up, z]; });
    for (const s of [-1, 1]) {
      const x = s * (BRIDGE.w / 2 + 0.14);
      m.color(stone).tube(line(x, 0.3), 0.19, S(d, 6, 4, 3));
      m.color(CREAM).tube(line(x, 0.88), 0.13, S(d, 7, 4, 3));
      if (d < 2) {
        if (d === 0) for (let z = -BRIDGE.half + 1.4; z < BRIDGE.half - 1; z += 1.12) { m.color(stone); m.lathe(x, deckAt(z) + 0.3, z, [[0, 0.11], [0.26, 0.17], [0.52, 0.09]], S(d, 7, 5), { capB: false }); }
        for (const z of [-BRIDGE.half + 0.45, BRIDGE.half - 0.45]) {
          m.color(stone); block(m, x, deckAt(z) - 0.5, z, 0.46, 1.62, 0.46, 0.12, S(d, 2, 0));
          m.color(ROSE); block(m, x, deckAt(z) + 1.1, z, 0.6, 0.14, 0.6, 0.18, S(d, 2, 0));
          m.color(GLOW, 1); if (d) gem(m, x, deckAt(z) + 1.44, z, 0.24, 0.27, 0.24); else m.ball(x, deckAt(z) + 1.44, z, 0.21, 0.23, 0.21, 10, 7);
          m.color(IRON); gem(m, x, deckAt(z) + 1.72, z, 0.1, 0.1, 0.1);
        }
        for (const z of [-1.9, 1.9]) { m.color(C.rose, 0.2); m.push(x + s * 0.2, 0, z, s * Math.PI / 2); fan(m, heartOutline(0.22, 10), 0, deckAt(z) - 0.02, 0.14); m.pop(); }
      }
    }
  },
};

// ================================================================ a boat landing: local +z points out over the water
export const JETTY = { deck: 0.45, len: 1.9 };
const bankAt = (dist) => { const t = Math.min(1, Math.max(0, (dist - 2.2) / (BANK - 2.2))); return BED + (BASE - BED) * t * t * (3 - 2 * t); }; // the bank's height, dist from mid-canal
export const lindenjetty = { // put it at y = 0, its local z = 0 at 4.1 m from the middle of the water
  shadows: [],
  solids: [{ x: 0, z: 0.9, hx: 1.9, hz: 0.98, y0: -2, y1: JETTY.deck, platform: 1 }],
  build(m, d) {
    const T = JETTY.deck;
    m.color(TIMBER2); block(m, 0, T - 0.24, 0.9, 3.8, 0.2, 1.96, 0.1, S(d, 1, 0, 0), { under: true });
    const n = S(d, 8, 4, 2);
    for (let k = 0; k < n; k++) { const x0 = -1.9 + (3.8 * k) / n, x1 = x0 + 3.8 / n - 0.03; m.color(k & 1 ? PLANK : mix(PLANK, WOOD, 0.4)); m.quad([x0, T + 0.005, 1.86], [x1, T + 0.005, 1.86], [x1, T + 0.005, -0.06], [x0, T + 0.005, -0.06]); }
    for (let k = 1; k <= 5; k++) { // steps let into the bank
      const z = -k * 0.55 + 0.05, y = Math.max(T, bankAt(4.1 - z)) + 0.05;
      m.color(k & 1 ? STONE3 : STONE); block(m, 0, y - 0.5, z, 2.3, 0.52, 0.5, 0.14, S(d, 1, 0, 0));
    }
    for (const x of [-1.78, 1.78]) for (const z of [0.1, 1.72]) {
      m.color(TIMBER).cyl(x, -1.6, z, 0.13, T + 1.6 + (z > 1 ? 0.55 : 1.15), S(d, 8, 5, 4));
      if (d < 2) { m.color(z > 1 ? ROSE : CREAM); gem(m, x, T + (z > 1 ? 0.64 : 1.24), z, 0.18, 0.13, 0.18); }
    }
    if (d < 2) {
      for (const x of [-1.78, 1.78]) m.color(CREAM).tube([[x, T + 1.05, 0.1], [x, T + 0.62, 0.9], [x, T + 0.5, 1.72]], 0.04, 4);
      m.color(TIMBER).tube([[1.78, T + 1.15, 0.1], [1.78, T + 2.25, 0.1], [1.45, T + 2.45, 0.35], [1.2, T + 2.3, 0.55]], 0.07, S(d, 6, 4));
      lantern(m, d, 1.2, T + 2.3, 0.55, 0.3, GLOW);
      m.color(ROSE); m.torus(-1.78, T + 0.55, 0.1, 0.26, 0.09, S(d, 14, 8), 5, 0, TAU, 'x');
    }
  },
};

// ================================================================ market stalls: v picks flowers, pretzels, toys or lanterns
export const STALL_KINDS = ['flowers', 'pretzels', 'toys', 'lanterns'];
export const lindenstall = {
  shadows: [{ x: 0, z: 0, r: 2, h: 3, k: 0.45, solid: 1 }],
  solids: [{ x: 0, z: -0.05, hx: 1.5, hz: 0.55, y0: -1, y1: 1.05 }, ...[-1.55, 1.55].map((x) => ({ x, z: -0.55, r: 0.14, y0: -1, y1: 3 }))],
  build(m, d, v) {
    m.glow *= 0.2; // lamplight, not a glare
    const kind = Math.floor(v * 4), main = [ROSE, BUTTER, TEAL, VIOLET][kind], T = 1.0;
    m.color(WOOD); block(m, 0, -0.3, 0, 3.0, 1.22, 1.1, 0.14, S(d, 2, 0, 0), { top: false });
    m.color(PLANK); block(m, 0, T - 0.1, 0.04, 3.2, 0.14, 1.34, 0.18, S(d, 2, 1, 0), { under: true });
    if (d < 2) { // a skirt of painted scallops
      for (let k = 0; k < 6; k++) { const x = -1.25 + k * 0.5; m.color(k & 1 ? CREAM : main); fan(m, Array.from({ length: S(d, 9, 5) }, (_, i) => { const a = Math.PI + (i / (S(d, 9, 5) - 1)) * Math.PI; return [Math.cos(a) * 0.25, Math.sin(a) * 0.36]; }), x, 0.86, 0.56); rect(m, x - 0.25, 0.855, x + 0.25, 0.92, 0.562); }
      m.color(C.rose, 0.2); fan(m, heartOutline(0.2, 10), 0, 0.38, 0.562);
    }
    for (const x of [-1.55, 1.55]) { m.color(TIMBER); m.cyl(x, -0.3, -0.55, 0.09, 3.35, S(d, 8, 5, 4)); if (d < 2) { m.color(GOLD, 0.3); gem(m, x, 3.2, -0.55, 0.14, 0.18, 0.14); } }
    // the awning: stripes rising to the back, with a scalloped edge
    const stripes = S(d, 8, 8, 4), sw = 3.8 / stripes;
    for (let k = 0; k < stripes; k++) {
      const x = -1.9 + k * sw, col = k & 1 ? CREAM : main;
      m.color(col); m.quad([x, 2.45, 0.95], [x + sw, 2.45, 0.95], [x + sw, 2.95, 0.1], [x, 2.95, 0.1], true);
      m.quad([x, 2.95, 0.1], [x + sw, 2.95, 0.1], [x + sw, 3.05, -0.75], [x, 3.05, -0.75], true);
      if (d < 2) { m.quad([x, 2.45, 0.95], [x + sw * 0.2, 2.22, 0.96], [x + sw * 0.8, 2.22, 0.96], [x + sw, 2.45, 0.95], true); m.color(pale(col, 0.4)); gem(m, x + sw / 2, 2.2, 0.96, 0.06, 0.07, 0.06); }
    }
    GOODS[kind](m, d ? 2 : 0, T + 0.04);
    if (d === 1 && kind === 1) { m.color(hex('#EDB06A')); gem(m, -0.6, T + 0.3, 0.1, 0.45, 0.22, 0.45); }
  },
};
const GOODS = [
  (m, d, T) => { // flowers: buckets of bouquets
    for (const [x, z, c, s] of [[-1.15, 0.05, C.rose, 1], [-0.4, 0.3, C.butter, 0.85], [0.35, -0.02, C.lilac, 1.1], [1.12, 0.22, C.peach, 0.95]]) {
      m.color(x < 0 ? C.sky : C.mint).lathe(x, T, z, [[0, 0.13 * s], [0.34 * s, 0.2 * s]], S(d, 10, 6, 4), { capB: false });
      if (d === 2) { m.color(c); gem(m, x, T + 0.55, z, 0.3, 0.24, 0.3); continue; }
      m.color(LEAF); gem(m, x, T + 0.4 * s, z, 0.24, 0.14, 0.24);
      for (let k = 0; k < S(d, 9, 4); k++) { const a = k * 2.4, r = k ? 0.17 : 0; m.color(k % 3 === 2 ? pale(c, 0.5) : c); gem(m, x + Math.cos(a) * r * s, T + (0.6 - (k ? 0.08 : -0.04) + (k % 3) * 0.03) * s, z + Math.sin(a) * r * s, 0.11 * s, 0.1 * s, 0.11 * s); if (d === 0 && k % 2 === 0) { m.color(C.butter, 0.2); gem(m, x + Math.cos(a) * r * s, T + (0.7 - (k ? 0.08 : -0.04)) * s, z + Math.sin(a) * r * s, 0.035); } }
    }
    if (d === 0) for (const x of [-1.6, 1.6]) { m.color(TIMBER2); m.lathe(x * 1.1, 0, 0.75, [[0, 0.2], [0.34, 0.28]], 10, { capB: false }); m.color(LEAF2); gem(m, x * 1.1, 0.45, 0.75, 0.33, 0.22, 0.33); for (let k = 0; k < 6; k++) { m.color(pick(PETALS, k / 6)); gem(m, x * 1.1 + Math.cos(k) * 0.2, 0.62, 0.75 + Math.sin(k) * 0.2, 0.1); } }
  },
  (m, d, T) => { // pretzels: on a rail and in a basket
    m.color(WOOD); if (d < 2) { m.tube([[-1.45, 2.1, -0.5], [1.45, 2.1, -0.5]], 0.04, 4); }
    for (let k = 0; k < S(d, 5, 3, 0); k++) { const x = -1.1 + k * S(d, 0.55, 1.1); pretzel(m, x, 1.86, -0.46, 0.46, 1); }
    m.color(TIMBER2); m.lathe(-0.6, T, 0.08, [[0, 0.34], [0.2, 0.47]], S(d, 14, 8, 5), { capB: false }); m.color(hex('#EDB06A')); disc(m, -0.6, T + 0.15, 0.08, 0.43, S(d, 14, 8));
    if (d < 2) { for (let k = 0; k < 5; k++) { const a = k * 1.3; m.push(-0.6 + Math.cos(a) * 0.2, 0, 0.08 + Math.sin(a) * 0.2, a * 0.4); pretzel(m, 0, T + 0.36 + (k & 1) * 0.06, 0, 0.36, 1); m.pop(); } for (const [x, c] of [[0.35, C.rose], [0.75, C.butter], [1.15, C.lilac]]) { m.color(c, 0.15); m.cyl(x, T, 0.15, 0.13, 0.28, S(d, 10, 6)); m.color(CREAM); m.cyl(x, T + 0.28, 0.15, 0.15, 0.06, S(d, 10, 6)); } }
  },
  (m, d, T) => { // toys: a wooden horse, blocks, a drum and a jack-in-the-box
    if (d === 2) { m.color(ROSE); gem(m, -0.8, T + 0.3, 0.1, 0.35, 0.3, 0.2); m.color(BLUE); gem(m, 0.6, T + 0.2, 0.1, 0.4, 0.2, 0.2); return; }
    m.color(BUTTER); m.ball(-0.95, T + 0.4, 0.1, 0.3, 0.19, 0.16, S(d, 12, 7), S(d, 8, 5)); m.tube([[-0.74, T + 0.45, 0.1], [-0.62, T + 0.75, 0.1]], 0.085, S(d, 8, 5), 0.075); m.ball(-0.55, T + 0.78, 0.1, 0.15, 0.11, 0.1, S(d, 9, 6), S(d, 6, 4));
    m.color(ROSE); for (const s of [-1, 1]) for (const x of [-1.12, -0.8]) m.cyl(x, T + 0.06, 0.1 + s * 0.09, 0.04, 0.3, 4);
    if (d === 0) { m.color(TIMBER); m.torus(-0.96, T + 0.44, 0.1, 0.4, 0.03, 16, 4, -2.5, -0.64, 'z'); m.color(ROSE); m.tube([[-0.68, T + 0.88, 0.1], [-0.85, T + 0.7, 0.1], [-0.9, T + 0.52, 0.1]], 0.05, 5, 0.02); m.color(IRON); gem(m, -0.5, T + 0.82, 0.2, 0.025); }
    for (const [x, y, z, c] of [[-0.1, 0, 0.3, C.sky], [0.22, 0, 0.26, C.rose], [0.06, 0.29, 0.28, C.mint]]) { m.color(c); block(m, x, T + y, z, 0.28, 0.28, 0.28, 0.05, S(d, 1, 0)); if (d === 0) { m.color(CREAM); fan(m, starOutline(0.085, 0.04), x, T + y + 0.14, z + 0.145); } }
    m.color(VIOLET); block(m, 0.75, T, 0.05, 0.42, 0.4, 0.42, 0.06, S(d, 1, 0)); m.color(CREAM); m.ball(0.75, T + 0.68, 0.05, 0.16, 0.16, 0.16, S(d, 10, 7), S(d, 7, 5)); m.color(ROSE); m.lathe(0.75, T + 0.78, 0.05, [[0, 0.17], [0.28, 0.02]], S(d, 10, 7)); m.color(IRON); for (const s of [-1, 1]) gem(m, 0.75 + s * 0.06, T + 0.7, 0.2, 0.025);
    m.color(C.peach); m.cyl(1.25, T, 0.2, 0.2, 0.24, S(d, 14, 8)); m.color(CREAM); disc(m, 1.25, T + 0.245, 0.2, 0.21, S(d, 14, 8));
    for (const [x, c] of [[-1.3, C.rose], [-0.3, C.lilac], [0.4, C.butter], [1.2, C.sky]]) { m.set({ sway: 0.4 }).color(c); m.ball(x, 2.25 + Math.abs(x) * 0.06, -0.5, 0.16, 0.2, 0.16, S(d, 10, 6), S(d, 7, 5)); m.set({ sway: 0 }); m.color(IRON); m.tube([[x, 1.4, -0.55], [x, 2.06, -0.5]], 0.008, 3); }
  },
  (m, d, T) => { // lanterns, hung and stood
    const cols = [hex('#FFC45E'), hex('#FF8FB4'), hex('#8FD8FF'), hex('#C3A0FF')];
    for (let k = 0; k < 4; k++) lantern(m, d, -1.15 + k * 0.77, 2.3 - (k % 2) * 0.12, 0.55, 0.26, cols[k]);
    for (let k = 0; k < S(d, 4, 2); k++) lantern(m, d, -1.05 + k * S(d, 0.7, 2.1), T + 0.62, 0.05, 0.3, cols[(k + 2) % 4]);
  },
];

// ================================================================ a curly street lamp
export const lindenlamp = {
  shadows: [{ x: 0, z: 0, r: 0.3, h: 3, k: 0.4 }], solids: [{ x: 0, z: 0, r: 0.2, y0: 0, y1: 3 }], lamp: 3.0,
  build(m, d) {
    m.color(STONE2).lathe(0, -0.3, 0, [[0, 0.34], [0.46, 0.3], [0.56, 0.16]], S(d, 10, 6, 4), { capB: false });
    m.color(IRON).lathe(0, 0.2, 0, [[0, 0.13], [0.4, 0.085], [2.9, 0.065], [3.25, 0.09]], S(d, 8, 5, 3), { capB: false });
    if (d < 2) {
      m.tube([[0, 3.3, 0], [0, 3.72, 0.1], [0, 3.82, 0.4], [0, 3.62, 0.62], [0, 3.52, 0.62]], 0.045, S(d, 5, 3));
      m.tube([[0, 2.7, 0], [0, 3.0, 0.3], [0, 3.32, 0.3], [0, 3.36, 0.12]], 0.03, 3);
      m.color(GOLD, 0.3); gem(m, 0, 3.62, 0, 0.09, 0.16, 0.09);
      if (d === 0) { m.color(ROSE); m.torus(0, 2.6, 0, 0.1, 0.035, 10, 4, 0, TAU, 'y'); }
    }
    lantern(m, d, 0, 3.52, 0.62, 0.38, GLOW);
  },
};

// ================================================================ a post for one of the five chiming bells (the bell itself moves)
export const BELL_COLS = [ROSE, BUTTER, VIOLET, TEAL, BLUE];
export const lindenbellpost = {
  shadows: [{ x: 0, z: 0, r: 0.6, h: 2.4, k: 0.4 }], solids: [{ x: 0, z: -0.42, r: 0.17, y0: -1, y1: 2.6 }, { x: 0, z: 0, r: 0.8, y0: -1, y1: 0.14, platform: 1 }],
  build(m, d, v) {
    const col = BELL_COLS[Math.floor(v * 5)];
    m.color(STONE3).lathe(0, -0.3, 0, [[0, 0.92], [0.4, 0.86], [0.44, 0.74], [0.442, 0.02]], S(d, 24, 10, 6), { capB: false });
    if (d < 2) { m.color(col); m.torus(0, 0.13, 0, 0.66, 0.05, S(d, 24, 12), 4, 0, TAU, 'y'); m.color(pale(col, 0.4)); disc(m, 0, 0.152, 0, 0.3, S(d, 14, 8)); }
    m.color(TIMBER).tube([[0, 0, -0.45], [0, 1.6, -0.45], [0, 2.28, -0.34], [0, 2.46, -0.02], [0, 2.34, 0.14]], 0.095, S(d, 8, 5, 4), 0.06);
    if (d < 2) {
      m.color(col); gem(m, 0, 2.62, -0.2, 0.15, 0.17, 0.15);
      m.color(col); m.tube([[0, 1.75, -0.42], [0.22, 1.98, -0.36], [0.36, 1.82, -0.34], [0.28, 1.72, -0.35]], 0.035, 4); m.tube([[0, 1.75, -0.42], [-0.22, 1.98, -0.36], [-0.36, 1.82, -0.34], [-0.28, 1.72, -0.35]], 0.035, 4);
      if (d === 0) for (const x of [-0.5, 0.5]) { m.color(LEAF); gem(m, x, 0.22, -0.3, 0.19, 0.13, 0.19); m.color(col); gem(m, x, 0.36, -0.3, 0.09); }
    }
  },
};

// ================================================================ the maypole (its ribbons turn)
export const MAY_TOP = 8.3;
export const lindenmaypole = {
  shadows: [{ x: 0, z: 0, r: 0.5, h: 9, k: 0.35 }], solids: [{ x: 0, z: 0, r: 0.26, y0: -1, y1: 9 }],
  build(m, d) {
    const g = S(d, 16, 8, 5);
    m.color(STONE3).lathe(0, -0.3, 0, [[0, 1.0], [0.42, 0.92], [0.5, 0.7], [0.55, 0.24]], S(d, 24, 10, 6), { capB: false });
    m.color(CREAM).lathe(0, 0, 0, [[0, 0.22], [MAY_TOP + 0.7, 0.14]], g, { capB: false });
    if (d < 2) { // candy stripes winding up
      for (let s = 0; s < 2; s++) m.color(s ? BLUE : ROSE).tube(Array.from({ length: S(d, 64, 24) }, (_, k) => { const t = k / (S(d, 64, 24) - 1), a = t * TAU * 6 + s * Math.PI, r = 0.215 - t * 0.075; return [Math.sin(a) * r, 0.5 + t * MAY_TOP, Math.cos(a) * r]; }), 0.05, 4);
    }
    m.color(LEAF).torus(0, MAY_TOP - 0.25, 0, 0.95, 0.17, S(d, 28, 14, 8), S(d, 6, 4, 3), 0, TAU, 'y');
    if (d < 2) {
      for (let k = 0; k < S(d, 12, 6); k++) { const a = (k / S(d, 12, 6)) * TAU; m.color(pick(PETALS, (k % 6) / 6)); gem(m, Math.sin(a) * 1.02, MAY_TOP - 0.14, Math.cos(a) * 1.02, 0.17, 0.15, 0.17); }
      m.color(WOOD); for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.4; m.tube([[0, MAY_TOP + 0.2, 0], [Math.sin(a) * 0.92, MAY_TOP - 0.22, Math.cos(a) * 0.92]], 0.03, 3); }
      skirt(m, d, 0, 0, 1.25, 1.25, 10, 0.1);
    }
    m.set({ gloss: 1 }).color(GOLD, 0.4).ball(0, MAY_TOP + 0.85, 0, 0.24, 0.24, 0.24, S(d, 10, 6, 5), S(d, 7, 5, 4));
    fan(m, starOutline(0.55, 0.25), 0, MAY_TOP + 1.55, 0.02); m.push(0, 0, 0, Math.PI); fan(m, starOutline(0.55, 0.25), 0, MAY_TOP + 1.55, 0.02); m.pop(); m.set({ gloss: 0 });
  },
};

// ================================================================ where the floating lanterns are lit
export const lindenlanterns = {
  shadows: [{ x: 0, z: 0, r: 2.2, h: 1, k: 0.3 }], lamp: 2.6,
  solids: [{ x: 0, z: 0, r: 2.4, y0: -1.5, y1: 0.3, platform: 1 }, { x: 0, z: -1.5, hx: 1.3, hz: 0.2, y0: -1, y1: 3.2 }],
  build(m, d) {
    const g = S(d, 32, 14, 8), cols = [hex('#FFC45E'), hex('#FF8FB4'), hex('#8FD8FF'), hex('#C3A0FF'), hex('#FFE27A'), hex('#8FE8C0')];
    m.color(STONE2).lathe(0, -1.3, 0, [[0, 2.62], [1.45, 2.55]], g, { capB: false });
    m.color(STONE3).lathe(0, 0, 0, [[0.15, 2.55], [0.27, 2.5], [0.3, 2.3], [0.302, 0.02]], g, { capB: false });
    if (d < 2) { m.color(C.lilac); disc(m, 0, 0.308, 0.1, 1.45, S(d, 24, 12)); m.color(CREAM); disc(m, 0, 0.314, 0.1, 1.15, S(d, 24, 12)); m.color(C.butter, 0.3); m.push(0, 0.32, 0.1); lie(m, starOutline(0.9, 0.42)); m.pop(); }
    for (const x of [-1.25, 1.25]) { m.color(TIMBER); m.cyl(x, 0.2, -1.5, 0.11, 2.9, S(d, 8, 5, 4)); if (d < 2) { m.color(GOLD, 0.3); gem(m, x, 3.24, -1.5, 0.15, 0.2, 0.15); } }
    m.color(TIMBER); for (const y of [2.0, 2.95]) m.tube([[-1.3, y, -1.5], [1.3, y, -1.5]], 0.065, S(d, 6, 4, 3));
    for (let j = 0; j < S(d, 2, 2, 1); j++) for (let k = 0; k < 4; k++) lantern(m, d, -0.87 + k * 0.58, j ? 1.96 : 2.9, -1.5, 0.25, cols[(k + j * 2) % 6]);
    for (const s of [-1, 1]) {
      m.color(TIMBER).tube([[s * 2.1, 0.2, 0.5], [s * 2.15, 2.0, 0.5], [s * 1.9, 2.55, 0.6], [s * 1.6, 2.42, 0.7]], 0.08, S(d, 6, 4, 3));
      lantern(m, d, s * 1.6, 2.42, 0.7, 0.42, s < 0 ? cols[0] : cols[1]);
    }
    skirt(m, d, 0, 0, 2.95, 2.95, 20, 0.6);
  },
};
function lie(m, pts) { const c = m.v(0, 0, 0, 0, 1, 0), a = m.count, n = pts.length; for (const [x, u] of pts) m.v(x, 0, -u, 0, 1, 0); for (let k = 0; k < n; k++) m.tri(c, a + k, a + ((k + 1) % n)); }

// ================================================================ flower tubs, and (v > 0.66) the flower seller's cart
export const lindentub = {
  shadows: [{ x: 0, z: 0, r: 0.9, h: 1.2, k: 0.4 }],
  solids: [{ x: 0, z: 0, r: 0.6, y0: -1, y1: 0.75 }],
  build(m, d, v) {
    const c = pick([C.rose, C.butter, C.lilac, C.peach, C.sky], (v * 7) % 1), cart = v > 0.66;
    if (cart) {
      m.color(TEAL); block(m, 0, 0.5, 0, 1.7, 0.42, 0.95, 0.14, S(d, 2, 0, 0), { under: true });
      if (d < 2) { for (const x of [-0.55, 0.55]) for (const z of [-0.54, 0.54]) { m.color(TIMBER); m.torus(x, 0.33, z, 0.3, 0.06, S(d, 14, 8), 4); m.color(CREAM); gem(m, x, 0.33, z, 0.09, 0.09, 0.05); for (const a of [0, Math.PI / 2]) { m.color(TIMBER); bar(m, x - Math.cos(a) * 0.28, 0.33 - Math.sin(a) * 0.28, x + Math.cos(a) * 0.28, 0.33 + Math.sin(a) * 0.28, 0.06, z + 0.003); } } m.color(WOOD); m.tube([[0.8, 0.75, 0], [1.35, 0.95, 0]], 0.05, 4); }
    } else {
      m.color(WOOD).lathe(0, -0.2, 0, [[0, 0.46], [0.45, 0.62], [0.88, 0.56]], S(d, 14, 8, 5), { capB: false });
      if (d < 2) { m.color(IRON); for (const [y, r] of [[0.08, 0.55], [0.55, 0.6]]) m.torus(0, y, 0, r, 0.035, S(d, 16, 10), 4, 0, TAU, 'y'); }
    }
    const top = cart ? 0.95 : 0.72, wx = cart ? 0.6 : 0.34, wz = cart ? 0.3 : 0.34;
    if (d > 0) { m.color(LEAF); gem(m, 0, top + 0.12, 0, wx + 0.25, 0.25, wz + 0.25); m.color(c); gem(m, 0, top + 0.34, 0, wx, 0.18, wz); return; }
    for (let k = 0; k < 5; k++) { const a = k * 0.9 + v * 6, r = k ? 1 : 0; m.color(k & 1 ? LEAF : LEAF2); gem(m, Math.cos(a) * wx * r, top + 0.04, Math.sin(a) * wz * r, 0.3, 0.2, 0.3); }
    for (let k = 0; k < 11; k++) { const a = k * 2.4, r = Math.sqrt((k + 0.5) / 11); const x = Math.cos(a) * r * (wx + 0.1), z = Math.sin(a) * r * (wz + 0.1), y = top + 0.36 - r * 0.14 + (k % 3) * 0.04; m.color(k % 4 === 3 ? pale(c, 0.55) : c); gem(m, x, y, z, 0.13, 0.11, 0.13); if (k % 3 === 0) { m.color(C.butter, 0.25); gem(m, x, y + 0.1, z, 0.04); } }
  },
};

// ================================================================ two posts and a sagging string of lanterns, 9 m across
export const lindengarland = {
  shadows: [{ x: -4.5, z: 0, r: 0.3, h: 3, k: 0.35 }, { x: 4.5, z: 0, r: 0.3, h: 3, k: 0.35 }],
  solids: [-4.5, 4.5].map((x) => ({ x, z: 0, r: 0.18, y0: -1, y1: 4.2 })),
  build(m, d) {
    for (const x of [-4.5, 4.5]) {
      m.color(STONE2).lathe(x, -0.3, 0, [[0, 0.3], [0.5, 0.25], [0.6, 0.13]], S(d, 8, 5, 4), { capB: false });
      m.color(TIMBER); m.cyl(x, 0.2, 0, 0.1, 4.1, S(d, 8, 5, 4), 0.075);
      if (d < 2) { m.color(ROSE); gem(m, x, 4.42, 0, 0.17, 0.2, 0.17); m.set({ sway: 0.5 }).color(x < 0 ? C.rose : C.sky).tri3([x, 4.3, 0], [x, 3.85, 0], [x + (x < 0 ? -0.75 : 0.75), 4.08, 0], true); m.set({ sway: 0 }); }
    }
    garland(m, d, [-4.5, 4.2, 0], [4.5, 4.2, 0], 0.85, 9, 0.24);
  },
};

// ================================================================ the canal's stone edging: flat kerbstones at the water and along the top
// One prop for the whole loop, laid from the middle of the miller's island.
export const lindenquay = {
  shadows: [], solids: [],
  build(m, d) {
    const L = LOOP.len, step = S(d, 2.3, 5, 9);
    const gap = (x, z) => BRIDGE_GAPS.some(([u, v, r]) => Math.hypot(x - u, z - v) < r);
    //          from the middle of the water, half width, top, how far the face drops, tone
    for (const [off, half, y, drop, tone] of [[3.7, 0.3, 0.22, 0.6, STONE], [5.75, 0.34, BASE + 0.1, 0.3, STONE3]]) {
      if (d === 2 && off > 4) continue;
      for (const side of [-1, 1]) for (let i = 0, s = 0; s < L; s += step, i++) {
        const at = (u, across) => { const p = loopPoint(u), r = (off + across) * side; return [p[0] + p[3] * r, p[1] + p[4] * r]; };
        const end = Math.min(L, s + step), [cx, cz] = at((s + end) / 2, 0), [hit, along] = canalAt(cx, cz);
        if (gap(cx, cz) || Math.abs(hit - off) > 0.45 || (off > 4 && along > 390)) continue;
        const lift = (i % 3) * 0.012, top = y + lift, P = (u, k, h) => { const [x, z] = at(u, k * half); return [x - CENTRE.x, h, z - CENTRE.z]; };
        const a = P(s + 0.04, -1, top), b = P(end - 0.04, -1, top), c = P(end - 0.04, 1, top), e = P(s + 0.04, 1, top);
        m.color(i & 1 ? tone : mix(tone, C.blush, 0.22));
        if (side > 0) m.quad(a, b, c, e); else m.quad(e, c, b, a);
        if (d < 2) { // the faces towards the water and away from it
          m.color(deep(tone, 0.14));
          const fa = P(s + 0.04, -1, top - drop), fb = P(end - 0.04, -1, top - drop), fc = P(end - 0.04, 1, top - drop), fe = P(s + 0.04, 1, top - drop);
          if (side > 0) { m.quad(fa, fb, b, a); m.quad(fc, fe, e, c); } else { m.quad(a, b, fb, fa); m.quad(c, e, fe, fc); }
        }
      }
    }
  },
};
const BRIDGE_GAPS = [[-19, -16, 3.0], [-24.7, -16, 3.2], [-13.3, -16, 3.2], [-34.6, 16.6, 3.0], [-34.6, 11, 3.2], [-34.6, 22.2, 3.2], [-15, -4.3, 3], [-50, 13.5, 3]];
