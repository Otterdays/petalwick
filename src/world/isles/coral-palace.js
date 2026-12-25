// The Coral Crown Palace in the middle of the lagoon, and the pearl bridge that leads to it.
// Both stand at the middle of the isle, facing the causeway, with y = 0 at sea level.
import { TAU } from '../../core/math.js';
import { mix, C, hex } from '../../brand.js';
import { heartOutline } from '../../gfx/meshbuilder.js';
import { rbox } from '../props.js';
import * as K from './coral-kit.js';
import { DECK, DAIS, BRIDGE, SWIM_STEPS, THRONES } from './coral-plan.js';

const { S, W, GOLD, CORAL, APRICOT, TURQ, AQUA, PEARL, PINK } = K;
const LIL = C.lilac, ROSE = C.rose, BLUSH = C.blush;
const WALL = hex('#FFE6F0'), WALL2 = hex('#FFD2E4'), ROCK = hex('#F7B8CE'), ROCK2 = hex('#C9A8EE');

// ---------------------------------------------------------------- shapes of the palace
export const KEEP = { x: 0, z: -3.8, r: 3.3 };
export const SPIRES = [
  { x: -7.4, z: -4.2, r: 1.6, h: 9, cols: [ROSE, PINK] }, { x: 7.4, z: -4.2, r: 1.6, h: 9, cols: [TURQ, AQUA] },
  { x: -4.3, z: -8.4, r: 1.4, h: 13.5, cols: [LIL, PINK] }, { x: 4.3, z: -8.4, r: 1.4, h: 13.5, cols: [APRICOT, C.butter] },
];
export const DAIS_RAMPS = [-1, 1].map((s) => K.ramp([s * 8.4, 1.5, DECK.y], [s * DAIS.hx, 1.5, DAIS.y], 2.4));

/** the five steps a swimmer climbs: bearing in degrees, distance out, height */
const STEPS = [[11.6, 1.95], [12.2, 1.4], [12.8, 0.85], [13.4, 0.35], [14, -0.1]];
const swim = SWIM_STEPS.flatMap((deg) => {
  const a = (deg * Math.PI) / 180;
  return STEPS.map(([q, top]) => ({ x: Math.sin(a) * q, z: Math.cos(a) * q, ry: a, hx: 1.9, hz: 0.33, y0: -4, y1: top, platform: 1 }));
});

function seaShellLean(m, d, a, r, y, R, col, lean = 0.45, ribs = 5) {
  const c = Math.cos(lean), s = Math.sin(lean);
  m.push(Math.sin(a) * r, y, Math.cos(a) * r, a);
  K.shell(m, d, { R, ribs, half: 1.3, col, depth: R * 0.16, nv: S(d, 4, 3, 2), xf: ([x, Y, z]) => [x, Y * c - z * s, Y * s + z * c] });
  m.pop();
}

/** the rock it grows from, and the pearl floor on top */
function base(m, d) {
  const g = S(d, 32, 18, 12);
  m.color(ROCK).lathe(0, 0, 0, [[-3.4, 13.2, ROCK2], [-1.3, 11.6, ROCK2], [-0.2, 12.3, ROCK], [0.5, 11.4, ROCK], [1.55, 10.8, WALL2], [2.05, 11.7, WALL], [2.4, 11.55, W], [2.41, 11.2, BLUSH]], g, { capB: false });
  // the floor: rings of pearl, sea glass and rose, like the inside of a shell
  m.set({ gloss: 0.25 });
  m.lathe(0, 0, 0, [[2.41, 11.2, BLUSH], [2.41, 10.5, BLUSH], [2.41, 10.5, PEARL], [2.415, 8.3, PEARL], [2.415, 8.3, AQUA], [2.418, 7.5, AQUA], [2.418, 7.5, PEARL],
    [2.42, 5.6, PEARL], [2.42, 5.6, PINK], [2.422, 4.9, PINK], [2.422, 4.9, PEARL], [2.425, 0.05, PEARL]], g);
  m.set({ gloss: 0 });
  if (d === 0) for (let k = 0; k < 16; k++) { // little stars set into the floor
    const a = (k / 16) * TAU + 0.16; m.color([C.butter, LIL, TURQ, ROSE][k % 4]).ball(Math.sin(a) * 9.4, 2.405, Math.cos(a) * 9.4, 0.34, 0.04, 0.34, 6, 3);
  }
  // a frill of shells at the waterline, open to the sea
  const n = S(d, 14, 10, 8);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + Math.PI / n;
    if (SWIM_STEPS.some((s) => Math.abs(Math.atan2(Math.sin(a - s * Math.PI / 180), Math.cos(a - s * Math.PI / 180))) < 0.24) || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2) continue;
    seaShellLean(m, d, a, 11.55, -0.3, 2.3, [mix(ROSE, W, 0.2), C.butter, LIL, TURQ][k % 4], 0.5, 5);
  }
  // coral grows up out of the water all round
  if (d < 2) for (let k = 0; k < 7; k += 1 + d) {
    const a = (k / 7) * TAU + 0.52, r = 12.5 + (k % 3) * 0.3;
    if (SWIM_STEPS.some((s) => Math.abs(Math.atan2(Math.sin(a - s * Math.PI / 180), Math.cos(a - s * Math.PI / 180))) < 0.3) || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.32) continue;
    const x = Math.sin(a) * r, z = Math.cos(a) * r, col = K.REEF[k % 6];
    if (k % 3 === 2) { m.push(x, 0, z, a); K.fan(m, d, 0, -0.8, 0, 3.2, col, k); m.pop(); }
    else K.branch(m, d, x, -0.9, z, 2.7 + (k % 2) * 0.9, col, k + 3);
  } else for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.6; m.color(K.REEF[k]).ball(Math.sin(a) * 12.4, 0.5, Math.cos(a) * 12.4, 0.9, 1.5, 0.9, 5, 4); }
  // the swimmers' steps
  for (const q of swim) {
    m.push(q.x, 0, q.z, q.ry);
    m.color(q.y1 > 1 ? WALL : mix(AQUA, W, 0.4));
    if (d < 2) rbox(m, 0, -1.2, 0, q.hx * 2, q.y1 + 1.2, q.hz * 2 + 0.1, { seg: S(d, 12, 8, 6), bevel: 0.12, pow: 8 });
    else m.box(0, -1.2, 0, q.hx * 2, q.y1 + 1.2, q.hz * 2);
    m.pop();
  }
}

/** a round tower: flared foot, waist, a frilled gallery and a spiral shell roof */
function spire(m, d, { x, z, r, h, cols }) {
  const g = S(d, 20, 10, 7), y = DECK.y;
  m.color(WALL, 0.12).lathe(x, y, z, [[0, r * 1.35, ROCK], [0.45, r * 1.1, WALL2], [1.2, r, WALL], [h * 0.7, r * 0.86, W], [h * 0.82, r * 0.86, WALL2], [h * 0.9, r * 1.28, W], [h, r * 1.3, WALL2], [h + 0.02, r * 0.9]], g, { capB: false });
  if (d < 2) {
    for (let k = 0; k < S(d, 8, 6, 0); k++) { const a = (k / S(d, 8, 6, 1)) * TAU; m.color(k & 1 ? cols[0] : W).ball(x + Math.sin(a) * r * 1.28, y + h * 0.89, z + Math.cos(a) * r * 1.28, r * 0.25, r * 0.22, r * 0.25, S(d, 6, 5, 4), S(d, 4, 3, 3)); }
    m.color(GOLD, 0.2).torus(x, y + h + 0.03, z, r * 1.27, 0.1, S(d, 20, 12, 8), S(d, 4, 4, 3), 0, TAU, 'y');
    for (const lv of [0.3, 0.55]) for (const ry of [0, -1.4 * Math.sign(x)]) {
      m.push(x, 0, z, ry + lv * 1.2); K.window_(m, d, 0, y + h * lv + 0.8, r * (1 - lv * 0.14) * 0.99, r * 0.5, r * 0.85); m.pop();
    }
    // a ribbon winding up
    if (d === 0) { const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, a = t * TAU * 1.5 + x, q = r * (1.02 - t * 0.14); pts.push([x + Math.sin(a) * q, y + 1 + t * h * 0.7, z + Math.cos(a) * q]); } m.color(cols[0], 0.1); K.stem(m, pts, 0.1, 4); }
  }
  K.conch(m, d, { x, y: y + h, z, r: r * 1.45, h: r * 5.6, col: cols[0], col2: cols[1], turns: 1.8 });
}

function keep(m, d) {
  const { x, z, r } = KEEP, y = DECK.y, g = S(d, 28, 14, 9);
  m.color(WALL, 0.12).lathe(x, y, z, [[0, r * 1.18, ROCK], [0.6, r * 1.03, WALL2], [1.4, r, WALL], [6.6, r * 0.92, W], [7.4, r * 0.92, WALL2], [8.1, r * 1.24, W], [8.6, r * 1.26, PINK], [8.62, r * 0.7]], g, { capB: false });
  m.color(WALL, 0.12).lathe(x, y + 8.4, z, [[0, r * 0.82, W], [0.5, r * 0.74, WALL], [5.2, r * 0.66, W], [5.7, r * 0.9, WALL2], [6.1, r * 0.92, PINK], [6.12, r * 0.5]], g, { capB: false });
  if (d < 2) {
    for (const [yy, rr, n] of [[8.55, r * 1.25, S(d, 18, 10, 0)], [14.45, r * 0.91, S(d, 14, 8, 0)]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU; m.color(k & 1 ? ROSE : W).ball(x + Math.sin(a) * rr, y + yy - 0.35, z + Math.cos(a) * rr, 0.46, 0.36, 0.46, S(d, 6, 5, 4), S(d, 4, 3, 3));
      if (d === 0 && k % 2 === 0) K.pearl(m, 1, x + Math.sin(a) * rr, y + yy + 0.2, z + Math.cos(a) * rr, 0.16);
    }
    m.color(GOLD, 0.2).torus(x, y + 8.66, z, r * 1.24, 0.13, g, 5, 0, TAU, 'y'); m.torus(x, y + 14.55, z, r * 0.9, 0.11, g, 5, 0, TAU, 'y');
    for (const ry of [1.35, -1.35, Math.PI]) for (const [yy, rr] of [[3, r * 0.97], [5.6, r * 0.94]]) { m.push(x, 0, z, ry); K.window_(m, d, 0, y + yy, rr, 0.9, 1.45); m.pop(); }
    for (const ry of [0, 1.25, -1.25, Math.PI]) { m.push(x, 0, z, ry); K.window_(m, d, 0, y + 11.6, r * 0.7, 0.85, 1.5); m.pop(); }
  }
  K.conch(m, d, { x, y: y + 14.5, z, r: r * 1.12, h: 12.5, col: ROSE, col2: mix(C.butter, ROSE, 0.15), turns: 2.4, ribs: 5, tip: false });
  // the crown: a great glowing pearl held by five gold petals
  const top = y + 14.5 + 12.5;
  m.set({ gloss: 1 }).color(GOLD, 0.3);
  if (d < 2) for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; m.tube([[x, top - 0.7, z], [x + Math.sin(a) * 0.95, top + 0.1, z + Math.cos(a) * 0.95], [x + Math.sin(a) * 1.05, top + 1.1, z + Math.cos(a) * 1.05]], 0.17, S(d, 5, 4, 3), 0.05); }
  m.set({ gloss: 0 });
  K.pearl(m, d, x, top + 0.75, z, 0.95, PEARL, 0.85);
}

/** coral arches from the keep to the four spires */
function arches(m, d) {
  if (d > 1) return;
  for (const [k, q] of SPIRES.entries()) {
    const y = DECK.y + q.h * 0.74, from = [q.x, y, q.z], to = [KEEP.x, y + 0.6, KEEP.z];
    const mid = [(from[0] + to[0]) / 2, y + 2.2, (from[2] + to[2]) / 2];
    const pts = K.curve([from, mid, to], 1.3);
    m.color(K.REEF[k], 0.05); K.stem(m, d ? K.curve([from, mid, to], 2.4) : pts, 0.26, S(d, 6, 4, 4));
    if (d === 0) for (let i = 1; i < pts.length - 1; i += 2) { const [a, b, c] = pts[i]; m.color(mix(K.REEF[k], W, 0.5), 0.2).ball(a, b + 0.33, c, 0.18, 0.22, 0.18, 5, 4); }
  }
}

function dais(m, d) {
  const mid = (DAIS.z0 + DAIS.z1) / 2, depth = DAIS.z1 - DAIS.z0;
  m.color(WALL2); rbox(m, 0, DECK.y - 0.05, mid, DAIS.hx * 2, DAIS.y - DECK.y + 0.03, depth, { seg: S(d, 32, 16, 8), bevel: 0.14, pow: 10 });
  m.color(PEARL); rbox(m, 0, DAIS.y - 0.06, mid, DAIS.hx * 2 - 0.35, 0.075, depth - 0.35, { seg: S(d, 32, 16, 8), bevel: 0.03, pow: 10 });
  if (d < 2) {
    for (let k = 0; k < 7; k++) { // a row of little shells along the front
      m.push(-2.7 + k * 0.9, DECK.y + 0.1, DAIS.z1 + 0.03); K.shell(m, S(d, 1, 2, 2), { R: 0.55, ribs: 4, half: 1.25, col: k & 1 ? PINK : AQUA, depth: 0.14, rim: null, nv: 3 }); m.pop();
    }
    m.color(GOLD, 0.2).tube([[-DAIS.hx + 0.1, DAIS.y - 0.04, DAIS.z1], [DAIS.hx - 0.1, DAIS.y - 0.04, DAIS.z1]], 0.09, 5);
  }
  for (const steps of DAIS_RAMPS) {
    K.drawSteps(m, d, steps, { base: DECK.y, cols: [PINK, PEARL] });
    K.drawRails(m, d, steps, { sides: [-1, 1], every: 4, high: 0.7, post: W, rope: GOLD, knob: PEARL });
  }
}

function thrones(m, d) {
  // the great shell behind them all
  K.shell(m, d, { R: 4.3, half: 1.22, ribs: 11, col: PINK, col2: W, back: mix(LIL, W, 0.2), depth: 0.55, xf: ([x, y, z]) => [x, y + DAIS.y - 0.05, z - 0.02] });
  if (d < 2) {
    for (let k = 1; k < 11; k++) { const a = (-1 + k / 5.5 - 0.0) * 1.22; K.pearl(m, 1, Math.sin(a) * 4.42, DAIS.y + Math.cos(a) * 4.06 + 0.3, -0.45, 0.2); }
    m.color(ROSE, 0.55).extrude(heartOutline(0.62, S(d, 20, 12, 8)), 0.25, 0, DAIS.y + 3.15, 0.05);
    m.color(GOLD, 0.3).torus(0, DAIS.y + 3.1, 0.02, 0.9, 0.09, 24, 5);
  }
  for (const [k, [x, seat, z]] of THRONES.entries()) {
    const big = k === 0 ? 1.3 : 1, col = [ROSE, TURQ, LIL, APRICOT, C.butter][k];
    m.color(WALL).lathe(x, DAIS.y - 0.05, z, [[0, 0.52 * big], [0.14, 0.34 * big], [seat - DAIS.y - 0.2, 0.42 * big], [seat - DAIS.y - 0.1, 0.6 * big]], S(d, 18, 10, 6), { capB: false });
    m.set({ gloss: 0.3 }).color(col).lathe(x, seat - 0.16, z, [[0, 0.6 * big], [0.1, 0.63 * big], [0.16, 0.5 * big], [0.17, 0.02]], S(d, 18, 10, 6)); m.set({ gloss: 0 });
    m.push(x, seat - 0.05, z - 0.55 * big); K.shell(m, d, { R: 1.05 * big, ribs: 5, half: 1.15, col: mix(col, W, 0.45), depth: 0.22, nv: S(d, 4, 3, 2) }); m.pop();
  }
}

/** pearls on coral posts round the edge of the floor */
function rim(m, d) {
  if (d > 0) return;
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * TAU, deg = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI;
    if (deg < 14 || Math.abs(deg - Math.abs(SWIM_STEPS[0])) < 12) continue;
    const x = Math.sin(a) * 10.95, z = Math.cos(a) * 10.95;
    m.color(CORAL); K.stem(m, [[x, DECK.y - 0.05, z], [x, DECK.y + 0.55, z]], 0.14, 5, 0.08);
    K.pearl(m, 1, x, DECK.y + 0.62, z, k & 1 ? 0.17 : 0.23, PEARL, 0.45);
  }
}

export const PALACE_PROPS = {
  coralpalace: {
    shadows: [{ x: 0, z: -2, r: 10, h: 14, k: 0.45 }],
    solids: [
      { x: 0, z: 0, r: 11.45, y0: -5, y1: DECK.y, platform: 1 },
      { x: KEEP.x, z: KEEP.z, r: KEEP.r + 0.15, y0: DECK.y, y1: 24 },
      ...SPIRES.map((q) => ({ x: q.x, z: q.z, r: q.r * 1.2, y0: DECK.y, y1: DECK.y + q.h + 4 })),
      { x: 0, z: (DAIS.z0 + DAIS.z1) / 2, hx: DAIS.hx, hz: (DAIS.z1 - DAIS.z0) / 2, y0: DECK.y, y1: DAIS.y, platform: 1 },
      ...DAIS_RAMPS.flatMap((s) => K.stepSolids(s, DECK.y)),
      ...swim,
    ],
    build(m, d) {
      m.ao = null;
      base(m, d); keep(m, d); for (const q of SPIRES) spire(m, d, q); arches(m, d); dais(m, d); thrones(m, d); rim(m, d);
    },
  },
};

// ---------------------------------------------------------------- the pearl bridge: high enough for the turtle
const B = BRIDGE;
export const BRIDGE_STEPS = [
  K.ramp([0, DECK.r - 0.15, DECK.y], [0, B.from, B.crest], B.w),
  [{ x: 0, z: (B.from + B.to) / 2, ry: 0, hx: B.w / 2, hz: (B.to - B.from) / 2 + 0.06, top: B.crest }],
  K.ramp([0, B.foot, B.low], [0, B.to, B.crest], B.w),
];
/** height of the walkway at distance z from the middle */
const deckAt = (z) => (z < B.from ? DECK.y + (B.crest - DECK.y) * Math.max(0, z - DECK.r) / (B.from - DECK.r) : z < B.to ? B.crest : B.low + (B.crest - B.low) * Math.max(0, B.foot - z) / (B.foot - B.to));
const PIERS = [15.2, 27.6];
const crestRail = Array.from({ length: 9 }, (_, k) => ({ x: 0, z: B.from + 0.3 + k * (B.to - B.from - 0.6) / 8, ry: 0, hx: B.w / 2, hz: 0.3, top: B.crest }));

export const BRIDGE_PROPS = {
  coralbridge: {
    shadows: [{ x: 0, z: 31, r: 2.6, h: 2, k: 0.35 }],
    solids: [
      ...K.stepSolids(BRIDGE_STEPS.flat()),
      ...K.railSolids(BRIDGE_STEPS.flat()),
      ...PIERS.map((z) => ({ x: 0, z, r: 0.75, y0: -5, y1: deckAt(z) - 0.4 })),
    ],
    build(m, d) {
      m.ao = null;
      for (const [k, steps] of BRIDGE_STEPS.entries()) {
        if (k === 1) { m.color(PEARL).box(0, B.crest - 0.3, (B.from + B.to) / 2, B.w, 0.3, B.to - B.from + 0.12); m.quad([-B.w / 2, B.crest - 0.3, B.from], [B.w / 2, B.crest - 0.3, B.from], [B.w / 2, B.crest - 0.3, B.to], [-B.w / 2, B.crest - 0.3, B.to]); if (d < 2) { m.color(PINK).box(0, B.crest - 0.02, (B.from + B.to) / 2, 1.3, 0.035, B.to - B.from); } }
        else K.drawSteps(m, d, steps, { cols: [PEARL, PINK] });
      }
      K.drawRails(m, d, BRIDGE_STEPS[0], { every: 3, post: W, rope: CORAL, knob: PEARL });
      K.drawRails(m, d, crestRail, { every: 4, post: W, rope: CORAL, knob: PEARL });
      K.drawRails(m, d, BRIDGE_STEPS[2], { every: 3, post: W, rope: CORAL, knob: PEARL });
      // edges and the arches underneath
      for (const s of [-1, 1]) {
        const x = s * (B.w / 2 + 0.05), edge = [];
        for (let z = DECK.r; z <= B.foot + 0.01; z += S(d, 1, 2.5, 5)) edge.push([x, deckAt(z) - 0.22, z]);
        m.set({ gloss: 0.6 }).color(mix(LIL, W, 0.35)); K.stem(m, edge, 0.24, S(d, 6, 4, 3)); m.set({ gloss: 0 });
        const spans = [[DECK.r, PIERS[0]], [PIERS[0], PIERS[1]], [PIERS[1], B.foot - 2.4]];
        for (const [a, b] of spans) {
          // a solid pearl arch from pier to pier, edged in coral
          const under = (t) => { const z = a + (b - a) * t; return deckAt(z) - 0.45 - (1 - Math.sin(t * Math.PI)) ** 1.5 * Math.min(2.4, (b - a) * 0.2); };
          const at = (u, v) => [x * 0.9, under(u) + (deckAt(a + (b - a) * u) - 0.28 - under(u)) * v, a + (b - a) * u];
          const n = S(d, 12, 6, 3), shade = (u, v) => mix(WALL2, W, v * 0.6);
          m.color(WALL2); K.grid(m, n, 1, at, shade, s > 0); K.grid(m, n, 1, at, shade, s < 0);
          m.color(CORAL); K.stem(m, Array.from({ length: n + 1 }, (_, k) => at(k / n, 0)), 0.2, S(d, 5, 3, 3));
          if (d === 0) for (const t of [0.14, 0.86]) K.pearl(m, 1, x * 0.93, (under(t) + deckAt(a + (b - a) * t) - 0.28) / 2, a + (b - a) * t, 0.2, AQUA, 0.4);
        }
        if (d < 2) { m.color(ROSE, 0.45).push(x + s * 0.2, B.crest - 0.35, (B.from + B.to) / 2, s * Math.PI / 2); m.extrude(heartOutline(0.4, 16), 0.18, 0, 0, 0); m.pop(); }
      }
      for (const z of PIERS) {
        const top = deckAt(z) - 0.3, g = S(d, 16, 9, 6);
        m.color(WALL).lathe(0, -3, z, [[0, 1.3, ROCK2], [2.6, 0.82, ROCK], [3.6, 0.62, WALL2], [top + 2.3, 0.5, W], [top + 3, 1.25, PINK], [top + 3.1, 0.9]], g, { capB: false });
        if (d === 0) { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.color(k & 1 ? W : TURQ).ball(Math.sin(a) * 0.68, 0.62, z + Math.cos(a) * 0.68, 0.26, 0.22, 0.26, 5, 3); } K.branch(m, 1, 0.8, -1, z + 0.4, 2, CORAL, z | 0); }
      }
      // two tall pearl lamps where the bridge leaves the shore
      for (const s of [-1, 1]) {
        const x = s * (B.w / 2 + 0.55);
        m.color(CORAL).lathe(x, B.low - 0.5, B.foot + 0.2, [[0, 0.5], [0.7, 0.2], [2.9, 0.13], [3.15, 0.36]], S(d, 14, 8, 6), { capB: false });
        K.pearl(m, d, x, B.low + 3, B.foot + 0.2, 0.44, PEARL, 0.8);
      }
    },
  },
};
