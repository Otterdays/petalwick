// The play things of Coral Crown Lagoon: the big slides, the stilt huts and their rope bridges,
// the jumping fountains and the sandcastle ring. Structures are built with y = 0 at sea level.
import { TAU } from '../../core/math.js';
import { mix, C, hex } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { rbox } from '../props.js';
import * as K from './coral-kit.js';
import { GROUND, TOWER, TWIN, LONG_SLIDE, TWIN_LANES, PORT_SLIDE, TWIN_TOP, TWIN_RY, TOWER_TOP, TOWER_A, RAMP_A0, HUT_DECK, PADS, FOUNT } from './coral-plan.js';

const { S, W, GOLD, CORAL, APRICOT, TURQ, AQUA, PEARL, PINK, SAND, SAND2, WOOD, WOOD2, RAINBOW } = K;
const LIL = C.lilac, ROSE = C.rose, BUTTER = C.butter, WALL = hex('#FFE6F0'), WALL2 = hex('#FFD2E4');

/** a water chute along local points [x, y, z], w wide: rainbow sides, a stream down the middle, gold lips */
export function chute(m, d, pts, w, { lip = CORAL } = {}) {
  const line = K.curve(pts, S(d, 1.2, 2.8, 4.5)), n = line.length - 1, len = [0];
  for (let k = 1; k <= n; k++) len.push(len[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1], line[k][2] - line[k - 1][2]));
  const frame = (v) => {
    const f = Math.min(n, Math.max(0, v * n)), i = Math.min(n - 1, Math.floor(f)), t = f - i, a = line[i], b = line[i + 1];
    const p = a.map((q, j) => q + (b[j] - q) * t), c = line[Math.max(0, i - 1)], e = line[Math.min(n, i + 2)];
    const tx0 = b[0] - c[0], tz0 = b[2] - c[2], tx1 = e[0] - a[0], tz1 = e[2] - a[2];
    let tx = tx0 + (tx1 - tx0) * t, tz = tz0 + (tz1 - tz0) * t; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    return { p, side: [-tz, tx], s: len[i] + (len[i + 1] - len[i]) * t };
  };
  const cross = (u, v, drop, grow = 1) => {
    const { p, side } = frame(v), k = (u * 2 - 1), e = Math.max(0, Math.abs(k) - 0.55) / 0.45, lat = k * w / 2 * grow;
    return [p[0] + side[0] * lat, p[1] + e * e * 0.62 - drop, p[2] + side[1] * lat];
  };
  const tone = (u, v) => {
    const s = frame(v).s, band = RAINBOW[((Math.floor(s / 2.2) % 6) + 6) % 6];
    if (Math.abs(u - 0.5) < 0.19) return mix(AQUA, W, 0.35 + 0.35 * Math.sin(s * 2.3));
    return mix(band, W, 0.28);
  };
  const nu = S(d, 6, 4, 3);
  m.set({ gloss: 0.8, sparkle: d < 2 ? 0.35 : 0 });
  K.grid(m, nu, n, (u, v) => cross(u, v, 0), tone);
  m.set({ sparkle: 0 });
  K.grid(m, nu, n, (u, v) => cross(u, v, 0.22), (u, v) => mix(RAINBOW[(Math.floor(frame(v).s / 2.2) % 6 + 6) % 6], W, 0.3), true);
  for (const u of [0, 1]) {
    const rim = []; for (let k = 0; k <= n; k++) rim.push(cross(u, k / n, -0.02, 1.02));
    m.color(lip, 0.08); K.stem(m, rim, 0.17, S(d, 5, 3, 3));
    if (d < 2) for (const k of [0, n]) m.color(GOLD, 0.2).ball(...cross(u, k / n, -0.05, 1.02), 0.27, 0.27, 0.27, S(d, 7, 5, 4), S(d, 5, 3, 3));
  }
  if (d === 0) { const end = frame(1); m.color(W, 0.2); for (let k = -1; k <= 1; k++) m.ball(end.p[0] + end.side[0] * k * w * 0.3, end.p[1] - 0.05, end.p[2] + end.side[1] * k * w * 0.3, 0.3, 0.18, 0.3, 5, 3); }
  m.set({ gloss: 0 });
}
/** a coral trunk with two arms, holding up a chute from below */
function cradle(m, d, x, y0, y1, z, col) {
  const g = S(d, 8, 5, 4);
  m.color(col).tube([[x, y0, z], [x + 0.18, (y0 + y1) / 2, z - 0.1], [x, y1 - 0.9, z]], 0.42, g, 0.3);
  if (d < 2) for (const s of [-1, 1]) K.stem(m, [[x, y1 - 1.2, z], [x + s * 0.55, y1 - 0.75, z], [x + s * 0.75, y1 - 0.25, z]], 0.22, S(d, 6, 4, 3), 0.14);
  if (d === 0) { m.color(mix(col, W, 0.3)); K.stem(m, [[x, y0 + (y1 - y0) * 0.45, z], [x + 0.6, y0 + (y1 - y0) * 0.55, z + 0.35], [x + 0.7, y0 + (y1 - y0) * 0.68, z + 0.4]], 0.18, 5, 0.09); m.color(mix(col, W, 0.55), 0.15).ball(x + 0.7, y0 + (y1 - y0) * 0.68, z + 0.4, 0.14, 0.14, 0.14, 5, 4); }
}
/** an arch over a slide's mouth, with a heart */
function mouth(m, d, x, y, z, ry, w, col) {
  m.push(x, y, z, ry);
  m.color(col, 0.05).tube(Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI; return [-Math.cos(a) * w, Math.sin(a) * 1.55 + 0.75, 0]; }), 0.2, S(d, 6, 4, 3));
  for (const s of [-1, 1]) K.stem(m, [[s * w, -0.05, 0], [s * w, 0.8, 0]], 0.24, S(d, 7, 4, 3), 0.2);
  if (d < 2) { m.color(ROSE, 0.5).extrude(heartOutline(0.42, S(d, 18, 10, 8)), 0.2, 0, 2.55, 0); for (const s of [-1, 1]) K.pearl(m, 1, s * w, 1.55, 0, 0.24, PEARL, 0.5); }
  m.pop();
}
/** a conch parasol on a pole */
function parasol(m, d, x, y, z, r, h, col, col2) {
  m.color(W); K.stem(m, [[x, y, z], [x, y + h, z]], 0.2, S(d, 7, 5, 4));
  m.color(mix(col, W, 0.55)).lathe(x, y + h - 0.5, z, [[0, 0.2], [0.5, r * 0.98]], S(d, 20, 11, 7), { capB: false, open: true });
  K.conch(m, d, { x, y: y + h, z, r, h: r * 1.25, col, col2, turns: 1.4, ribs: 6 });
  if (d === 0) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; m.color(k & 1 ? W : col).ball(x + Math.sin(a) * r, y + h - 0.08, z + Math.cos(a) * r, r * 0.2, r * 0.18, r * 0.2, 5, 4); }
}

// ---------------------------------------------------------------- the great spiral slide
const TR = 6, TURN = TAU / 40;
export const spiralAngle = (k) => RAMP_A0 + (k + 0.5) * TURN;
export const SPIRAL = Array.from({ length: 40 }, (_, k) => {
  const a = spiralAngle(k);
  return { x: Math.sin(a) * TR, z: Math.cos(a) * TR, ry: a + Math.PI / 2, hx: 1.2, hz: 0.66, top: GROUND + (k + 1) * 0.28 };
});
const SPIRAL_RAIL = SPIRAL.slice(2).map((q, k) => { const a = spiralAngle(k + 2); return { x: Math.sin(a) * (TR + 1.32), z: Math.cos(a) * (TR + 1.32), ry: q.ry, hx: 0.12, hz: 0.72, y0: q.top - 0.45, y1: q.top + 0.85 }; });
// drawn a little wider inwards than they are walked, so the steps grow out of the tower wall
const SPIRAL_DRAW = SPIRAL.map((q, k) => { const a = spiralAngle(k); return { ...q, x: Math.sin(a) * 5.55, z: Math.cos(a) * 5.55, hx: 1.65 }; });
const local = (cx, cz) => ([x, y, z]) => [x - cx, y, z - cz];
const LONG_LOCAL = LONG_SLIDE.map(local(...TOWER));
/** which path points of the long slide get a support, and how deep it goes */
const LONG_HOLD = [[3, -0.5], [5, -0.5], [7, -0.5], [9, -0.5], [11, -3]];

function tower(m, d) {
  const g = S(d, 26, 14, 9), top = TOWER_TOP;
  m.color(WALL).lathe(0, -0.5, 0, [[0, 5.3, hex('#F7B8CE')], [3.6, 4.55, WALL2], [6.5, 4.15, WALL], [top - 2.2, 4.0, W], [top - 0.6, 4.25, WALL2], [top, 4.85, PINK], [top + 0.5, 4.7, PINK]], g, { capB: false });
  m.set({ gloss: 0.3 }).color(PEARL).lathe(0, 0, 0, [[top - 0.02, 4.85, PINK], [top, 4.2, PINK], [top, 4.2, PEARL], [top + 0.005, 0.02, PEARL]], g); m.set({ gloss: 0 });
  if (d < 2) {
    for (const [y, r] of [[4.6, 4.45], [8.2, 4.12], [top - 0.9, 4.25]]) m.color(y > 8 ? TURQ : ROSE, 0.1).torus(0, y, 0, r, 0.2, S(d, 28, 16, 12), S(d, 4, 3, 3), 0, TAU, 'y');
    for (let k = 0; k < 7; k++) { m.push(0, 0, 0, TOWER_A + 0.4 + k * 0.7); K.window_(m, d, 0, 4 + k * 1.2, 4.42 - k * 0.05, 1.0, 1.5); m.pop(); }
    for (let k = 0; k < S(d, 16, 10, 0); k++) { const a = (k / S(d, 16, 10, 1)) * TAU; m.color(k & 1 ? W : APRICOT).ball(Math.sin(a) * 4.72, top - 0.4, Math.cos(a) * 4.72, 0.58, 0.48, 0.58, S(d, 6, 5, 4), S(d, 4, 3, 3)); }
  }
  K.drawSteps(m, d, SPIRAL_DRAW, { cols: [PEARL, mix(TURQ, W, 0.45)], thick: 0.56 });
  K.drawRails(m, d, SPIRAL.slice(2), { sides: [1], every: 3, post: W, rope: CORAL });
  // a giant conch for a roof, high over the deck
  parasol(m, d, -Math.sin(TOWER_A) * 0.6, top, -Math.cos(TOWER_A) * 0.6, 4.3, 4.6, ROSE, BUTTER);
  const mx = LONG_LOCAL[0][0], mz = LONG_LOCAL[0][2];
  mouth(m, d, mx, top, mz, TOWER_A, 1.85, CORAL);
  chute(m, d, LONG_LOCAL, 3.1);
  for (const [k, base] of LONG_HOLD) { const [x, y, z] = LONG_LOCAL[k]; cradle(m, d, x, base, y - 0.15, z, K.REEF[k % 6]); }
}

// ---------------------------------------------------------------- twin slides, side by side
/** the isle path of a lane as a local point of the twin tower */
const twinLocal = ([x, y, z]) => { const dx = x - TWIN[0], dz = z - TWIN[1], c = Math.cos(TWIN_RY), s = Math.sin(TWIN_RY); return [dx * c - dz * s, y, dx * s + dz * c]; };
const TWIN_LOCAL = TWIN_LANES.map((p) => p.map(twinLocal));
export const TWIN_RAMP = K.ramp([15.3, 0, GROUND], [3.2, 0, TWIN_TOP], 2.6);
const TWIN_LEGS = [[-2.9, -2.1], [2.9, -2.1], [-2.9, 2.1], [2.9, 2.1]];

function twin(m, d) {
  const y = TWIN_TOP, g = S(d, 10, 6, 5);
  m.color(PINK); rbox(m, 0, y - 0.55, 0, 6.6, 0.55, 5, { seg: S(d, 24, 14, 8), bevel: 0.16, pow: 9 });
  m.quad([-3.1, y - 0.55, -2.3], [3.1, y - 0.55, -2.3], [3.1, y - 0.55, 2.3], [-3.1, y - 0.55, 2.3]);
  m.color(PEARL); rbox(m, 0, y - 0.06, 0, 6.2, 0.07, 4.6, { seg: S(d, 24, 14, 8), bevel: 0.03, pow: 9 });
  for (const [k, [x, z]] of TWIN_LEGS.entries()) {
    m.color(K.REEF[k]).tube([[x * 1.12, -0.3, z * 1.15], [x, y * 0.5, z], [x * 0.96, y - 0.4, z * 0.96]], 0.45, g, 0.28);
    if (d === 0) m.color(W).torus(x * 1.02, y * 0.55, z * 1.04, 0.42, 0.12, 12, 4, 0, TAU, 'y');
    if (d < 2) { m.color(K.REEF[k]); K.stem(m, [[x, y * 0.6, z], [x * 0.3, y - 0.55, z]], 0.16, S(d, 6, 4, 3)); }
  }
  K.drawSteps(m, d, TWIN_RAMP, { cols: [PEARL, mix(LIL, W, 0.45)] });
  K.drawRails(m, d, TWIN_RAMP, { every: 4, post: W, rope: TURQ });
  if (d < 2) for (const k of [6, 13]) for (const s of [-1, 1]) { const q = TWIN_RAMP[k]; m.color(LIL).cyl(q.x, GROUND - 0.3, s * 0.9, 0.17, q.top - GROUND, S(d, 8, 6, 4)); }
  // back rail and two little conch roofs
  for (const s of [-1, 1]) parasol(m, d, s * 2.55, y, -1.75, 1.5, 3.1, s < 0 ? TURQ : LIL, W);
  if (d < 2) { m.color(GOLD, 0.15).tube([[-3, y + 0.85, -2.25], [3, y + 0.85, -2.25]], 0.09, 5); for (let k = 0; k < 7; k++) { const x = -3 + k; m.color(W); K.stem(m, [[x, y - 0.1, -2.25], [x, y + 0.9, -2.25]], 0.08, S(d, 5, 3, 3)); if (d === 0) K.pearl(m, 1, x, y + 1, -2.25, 0.15); } }
  for (const [k, lane] of TWIN_LOCAL.entries()) {
    mouth(m, d, lane[0][0], y, lane[0][2], 0, 1.1, k ? APRICOT : LIL);
    chute(m, d, lane, 2, { lip: k ? APRICOT : LIL });
  }
  for (const [i, base] of [[1, -0.5], [3, -0.5], [5, -3]]) for (const [k, lane] of TWIN_LOCAL.entries()) { const [x, py, z] = lane[i]; cradle(m, d, x, base, py - 0.15, z, k ? APRICOT : LIL); }
}

// ---------------------------------------------------------------- stilt huts. v picks the colour, and whether there is a ramp
const HUT_COLS = [[CORAL, PINK], [TURQ, AQUA], [LIL, hex('#E6D9FF')]];
const hutKind = (v) => Math.min(2, Math.floor(v * 3));
const HUT_RAMP = K.ramp([2.4, 10.8, GROUND], [2.4, 3.9, HUT_DECK], 2.2);
const HUT_BASE = [
  { x: 0, z: 0, hx: 4.5, hz: 4, y0: HUT_DECK - 0.4, y1: HUT_DECK, platform: 1 },
  { x: 0, z: -1.5, r: 2.55, y0: HUT_DECK, y1: HUT_DECK + 6 },
];
const HUT_SOLIDS = [[...HUT_BASE, ...K.stepSolids(HUT_RAMP), ...K.railSolids(HUT_RAMP)], HUT_BASE];

function hut(m, d, v) {
  const kind = hutKind(v), [col, pale] = HUT_COLS[kind], y = HUT_DECK, g = S(d, 22, 12, 8);
  for (const [x, z] of [[-4, -3.4], [4, -3.4], [-4, 3.4], [4, 3.4], [0, -3.4], [0, 3.4]]) {
    m.color(WOOD2); K.stem(m, [[x * 1.08, -0.6, z * 1.08], [x, y - 0.3, z]], 0.27, S(d, 7, 5, 4), 0.2);
    if (d === 0 && z > 0) m.color(W).torus(x * 1.01, GROUND + 0.5, z * 1.01, 0.28, 0.09, 10, 4, 0, TAU, 'y');
  }
  if (d === 0) for (const z of [-3.4, 3.4]) for (const s of [-1, 1]) { m.color(WOOD); K.stem(m, [[s * 4, GROUND + 0.4, z], [0, y - 0.6, z]], 0.11, 4); }
  // the deck: broad planks
  for (let k = 0; k < S(d, 9, 3, 1); k++) {
    const n = S(d, 9, 3, 1), w = 9 / n, x = -4.5 + (k + 0.5) * w;
    m.color(k & 1 ? SAND : WOOD).box(x, y - 0.3, 0, w - 0.02, 0.3, 8);
    m.quad([x - w / 2, y - 0.3, -4], [x + w / 2, y - 0.3, -4], [x + w / 2, y - 0.3, 4], [x - w / 2, y - 0.3, 4]);
  }
  m.color(col).box(0, y - 0.42, 4.02, 9.1, 0.3, 0.12);
  // a round little house
  m.color(pale).lathe(0, y, -1.5, [[0, 2.75, col], [0.3, 2.55, pale], [2.4, 2.45, W], [2.75, 2.7, col], [2.8, 2.2]], g, { capB: false });
  K.conch(m, d, { x: 0, y: y + 2.75, z: -1.5, tip: d === 0, r: 3.5, h: 4.2, col, col2: kind === 1 ? W : BUTTER, turns: 1.3, ribs: 7 });
  if (d < 2) {
    for (let k = 0; k < S(d, 12, 8, 0); k++) { const a = (k / S(d, 12, 8, 1)) * TAU; m.color(k & 1 ? W : col).ball(Math.sin(a) * 3.4, y + 2.72, -1.5 + Math.cos(a) * 3.4, 0.46, 0.35, 0.46, S(d, 5, 4, 4), S(d, 4, 3, 3)); }
    // the door: a shell in a frame, and round windows either side
    m.color(W).extrude(arch(0.82, 1.95, S(d, 8, 4, 2)), 0.12, 0, y, 0.98); m.color(col).extrude(arch(0.64, 1.72, S(d, 8, 4, 2)), 0.12, 0, y, 1.04);
    m.push(0, y + 1.05, 1.13); K.shell(m, S(d, 1, 2, 2), { R: 0.55, ribs: 5, half: 1.3, col: pale, depth: 0.1, nv: 3 }); m.pop();
    for (const s of [-1, 1]) { m.push(0, 0, -1.5, s * 0.95); K.window_(m, d, 0, y + 1.45, 2.5, 0.85, 1.05); m.pop(); m.push(0, 0, -1.5, s * 2.2); K.window_(m, d, 0, y + 1.45, 2.5, 0.85, 1.05); m.pop(); }
    // porch posts with lanterns, and a star on top
    for (const s of [-1, 1]) { m.color(W); K.stem(m, [[s * 4.3, y, 3.8], [s * 4.3, y + 1.5, 3.8]], 0.13, S(d, 6, 4, 3)); K.pearl(m, 1, s * 4.3, y + 1.65, 3.8, 0.28, BUTTER, 0.85); }
    for (const s of [-1, 1]) { m.color(W); K.stem(m, [[s * 4.3, y, -3.8], [s * 4.3, y + 1.1, -3.8]], 0.13, S(d, 6, 4, 3)); m.color(col).ball(s * 4.3, y + 1.2, -3.8, 0.23, 0.23, 0.23, S(d, 6, 4, 3), S(d, 4, 3, 3)); }
    m.color(GOLD, 0.2).tube([[-4.3, y + 1.0, -3.8], [0, y + 0.85, -3.85], [4.3, y + 1.0, -3.8]], 0.06, 5);
    if (d === 0) K.starfish(m, d, -3.1, y, 1.7, 0.6, APRICOT, v * 7);
  }
  if (kind !== 1) { // the ramp down to the sand
    K.drawSteps(m, d, HUT_RAMP, { cols: [WOOD, SAND] });
    K.drawRails(m, d, HUT_RAMP, { every: 4, post: WOOD2, rope: col });
  }
}
/** an arched door outline, standing on y = 0 */
function arch(w, h, n) {
  const pts = [[-w, 0], [w, 0]];
  for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI; pts.push([Math.cos(a) * w, h - w + Math.sin(a) * w]); }
  return pts;
}

// ---------------------------------------------------------------- rope bridge between huts, along its own x
export const WALK_HALF = 7.2;
const walkRails = [-1, 1].map((s) => ({ x: 0, z: s * 1.22, hx: 4.6, hz: 0.1, y0: HUT_DECK - 0.4, y1: HUT_DECK + 0.85 }));
function walk(m, d) {
  const y = HUT_DECK, n = S(d, 20, 7, 3), w = WALK_HALF * 2 / n;
  for (let k = 0; k < n; k++) {
    const x = -WALK_HALF + (k + 0.5) * w;
    m.color([WOOD, SAND, mix(PINK, W, 0.3)][k % 3]).box(x, y - 0.14, 0, w - 0.06 * (d === 0), 0.14, 2.2);
    m.quad([x - w / 2, y - 0.14, -1.1], [x + w / 2, y - 0.14, -1.1], [x + w / 2, y - 0.14, 1.1], [x - w / 2, y - 0.14, 1.1]);
  }
  for (const s of [-1, 1]) {
    const z = s * 1.18, hang = (x, top, dip) => top - dip * (1 - (x / WALK_HALF) ** 2);
    const rope = (top, dip, r, col) => { const pts = []; for (let k = 0; k <= S(d, 14, 8, 3); k++) { const x = -WALK_HALF + (k / S(d, 14, 8, 3)) * WALK_HALF * 2; pts.push([x, hang(x, top, dip), z]); } m.color(col); K.stem(m, pts, r, S(d, 5, 3, 3)); };
    rope(y - 0.2, 0.55, 0.09, WOOD2); rope(y + 1.15, 0.42, 0.08, CORAL);
    if (d === 0) for (let k = 0; k <= 8; k++) { const x = -WALK_HALF + k * WALK_HALF / 4; m.color(WOOD2); K.stem(m, [[x, hang(x, y - 0.2, 0.55), z], [x, hang(x, y + 1.15, 0.42), z]], 0.045, 3); if (k % 2 === 0) K.pearl(m, 1, x, hang(x, y + 1.15, 0.42) + 0.12, z, 0.12, RAINBOW[(k / 2) % 6], 0.35); }
  }
}

// ---------------------------------------------------------------- the jumping fountains
export const SPOUT = 3.5; // top of the centre piece
function splash(m, d) {
  const g = S(d, 36, 20, 12), y = GROUND;
  m.color(WALL).lathe(0, y - 0.25, 0, [[0, 7.4], [0.3, 7.3], [0.37, 7.05, PINK], [0.29, 6.8], [0.27, 0.05, mix(AQUA, W, 0.5)]], g);
  if (d < 2) {
    for (const [r, col] of [[2.45, TURQ], [6.45, LIL]]) m.color(col, 0.1).torus(0, y + 0.03, 0, r, 0.09, S(d, 36, 20, 0), 3, 0, TAU, 'y');
    for (let k = 0; k < S(d, 12, 8, 0); k++) { const a = (k / S(d, 12, 8, 1)) * TAU + 0.1; m.push(Math.sin(a) * 6.95, y - 0.05, Math.cos(a) * 6.95, a); K.shell(m, S(d, 1, 2, 2), { R: 0.85, ribs: 4, half: 1.3, col: k & 1 ? mix(ROSE, W, 0.35) : mix(TURQ, W, 0.25), depth: 0.2, rim: null, nv: 3, xf: ([x, Y, z]) => [-x, 0.08 - z + Y * 0.16, Y] }); m.pop(); }
  }
  // five starfish pads
  for (const [k, [px, pz]] of PADS.entries()) {
    const x = px - FOUNT[0], z = pz - FOUNT[1], col = [ROSE, BUTTER, LIL, TURQ, APRICOT][k];
    m.color(col, 0.2).lathe(x, y, z, [[0, 1.25], [0.07, 1.2], [0.09, 1.0, W], [0.095, 0.02, mix(col, W, 0.45)]], S(d, 22, 11, 8));
    m.set({ gloss: 0.3 }).color(col, 0.25); m.push(x, y + 0.1, z);
    if (d === 0) K.starfish(m, d, 0, -0.04, 0, 0.82, col, k); else if (d === 1) { m.color(col, 0.25).extrude(starOutline(0.75, 0.32).map(([a, b]) => [a, b]), 0.02); } else m.lathe(0, 0, 0, [[0, 0.6], [0.05, 0.02]], 5);
    m.pop(); m.set({ gloss: 0 });
  }
  // the centre: three shell bowls, one on another, and a pearl
  const bowl = (yy, r, col, col2) => {
    m.color(col).lathe(0, y + yy, 0, [[0, r * 0.45], [r * 0.14, r * 0.8], [r * 0.33, r, col2], [r * 0.4, r * 0.95, W], [r * 0.33, r * 0.82]], S(d, 26, 14, 9), { capB: false, wave: d < 2 ? (i, th) => [1 + 0.06 * Math.abs(Math.sin(th * 6)) * (i > 1 ? 1 : 0.3), 0] : null });
    m.set({ gloss: 1, sparkle: 0.8 }).color(K.LAGOON, 0.2).lathe(0, y + yy, 0, [[r * 0.3, r * 0.86], [r * 0.31, 0.02]], S(d, 24, 14, 8)); m.set({ gloss: 0, sparkle: 0 });
  };
  m.color(PEARL).lathe(0, y, 0, [[0, 1.1], [0.35, 0.75], [0.6, 0.55]], S(d, 24, 14, 8));
  bowl(0.3, 1.8, PINK, CORAL); m.color(WALL2).cyl(0, y + 0.8, 0, 0.36, 0.9, g); bowl(1.55, 1.2, AQUA, TURQ); m.color(WALL2).cyl(0, y + 1.9, 0, 0.22, 0.8, S(d, 14, 9, 6)); bowl(2.5, 0.75, mix(LIL, W, 0.3), LIL);
  K.pearl(m, d, 0, y + SPOUT - 0.25, 0, 0.36, PEARL, 0.75);
  if (d === 0) for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.9; K.branch(m, 1, Math.sin(a) * 1.35, y, Math.cos(a) * 1.35, 1.25, K.REEF[k * 2], k + 8); }
}

// ---------------------------------------------------------------- the sandcastle ring
function sandpit(m, d) {
  const y = GROUND;
  const n = S(d, 20, 14, 10);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, r = 8.3;
    if (Math.abs(Math.sin(a / 2)) < 0.08) continue;
    m.color([PINK, SAND2, W, mix(TURQ, W, 0.4)][k % 4]).ball(Math.sin(a) * r, y + 0.05, Math.cos(a) * r, S(d, 0.55, 1.0, 1.8), 0.32, 0.42, S(d, 8, 5, 4), S(d, 5, 3, 3));
  }
  const bucket = (x, z, col, lean) => {
    m.color(col).lathe(x, y - 0.05, z, [[0, 0.42], [0.85, 0.6], [0.95, 0.66, W], [0.9, 0.52], [0.72, 0.48, SAND2]], S(d, 14, 9, 7));
    if (d < 2) { m.color(W).torus(x, y + 0.88, z, 0.62, 0.05, S(d, 10, 6, 0), 3, 0, Math.PI, lean); m.color(BUTTER).extrude(starOutline(0.2), 0.06, x, y + 0.45, z + 0.53); }
  };
  bucket(6.6, 2.6, ROSE, 'z'); bucket(-6.9, -1.4, TURQ, 'x'); bucket(-4.6, 5.6, BUTTER, 'z');
  if (d < 2) {
    for (const [x, z, a, col] of [[5.9, 4.1, 0.6, LIL], [-6.2, 3.6, -1.1, CORAL]]) { // little spades stuck in the sand
      m.color(col).tube([[x, y + 0.15, z], [x + Math.sin(a) * 0.35, y + 1.05, z + Math.cos(a) * 0.35]], 0.08, 6);
      m.ball(x, y + 0.12, z, 0.27, 0.24, 0.09, S(d, 10, 6, 4), S(d, 7, 5, 3));
      m.torus(x + Math.sin(a) * 0.4, y + 1.2, z + Math.cos(a) * 0.4, 0.17, 0.055, 10, 4, 0, TAU, 'z');
    }
    K.starfish(m, d, 6.9, y, -2.8, 0.7, APRICOT, 1); K.starfish(m, d, -2.6, y, -7, 0.55, ROSE, 2);
    for (const [x, z, col, a] of [[3.6, -6.8, PINK, 0.4], [-7.2, 2.2, AQUA, 2.4]]) { m.push(x, y, z, a); K.shell(m, S(d, 1, 2, 2), { R: 0.75, ribs: 5, half: 1.3, col, depth: 0.2, nv: 3, xf: ([X, Y, Z]) => [X, Y * 0.5 - Z * 0.86, Y * 0.86 + Z * 0.5] }); m.pop(); }
    // a beach ball
    m.set({ gloss: 0.7 });
    m.ball(7.4, y + 0.55, 0.6, 0.58, 0.58, 0.58, S(d, 14, 9, 7), S(d, 9, 6, 5), (cp, nx, nz) => RAINBOW[((Math.floor((Math.atan2(nx, nz) / TAU + 0.5) * 6)) % 6 + 6) % 6]);
    m.set({ gloss: 0 });
  }
}

export const PARK_PROPS = {
  coralslide: {
    shadows: [{ x: 0, z: 0, r: 7, h: 14 }],
    solids: [
      { x: 0, z: 0, r: 4.6, y0: -2, y1: TOWER_TOP - 0.5 },
      { x: 0, z: 0, r: 4.85, y0: TOWER_TOP - 0.5, y1: TOWER_TOP, platform: 1 },
      { x: -Math.sin(TOWER_A) * 0.6, z: -Math.cos(TOWER_A) * 0.6, r: 0.3, y0: TOWER_TOP, y1: TOWER_TOP + 5 },
      ...K.stepSolids(SPIRAL), ...SPIRAL_RAIL,
      ...LONG_HOLD.map(([k]) => ({ x: LONG_LOCAL[k][0], z: LONG_LOCAL[k][2], r: 0.45, y0: -5, y1: LONG_LOCAL[k][1] - 1.4 })),
    ],
    build(m, d) { m.ao = null; tower(m, d); },
  },
  coraltwin: {
    shadows: [{ x: 0, z: 0, r: 4, h: 8 }],
    solids: [
      { x: 0, z: 0, hx: 3.3, hz: 2.5, y0: TWIN_TOP - 0.5, y1: TWIN_TOP, platform: 1 },
      ...TWIN_LEGS.map(([x, z]) => ({ x, z, r: 0.35, y0: -1, y1: TWIN_TOP - 0.5 })),
      ...K.stepSolids(TWIN_RAMP, GROUND - 1), ...K.railSolids(TWIN_RAMP.slice(2)),
    ],
    build(m, d) { m.ao = null; twin(m, d); },
  },
  coralhut: {
    shadows: [{ x: 0, z: -0.5, r: 4.6, h: 7 }],
    solids: HUT_BASE,
    solidsFor: (v) => HUT_SOLIDS[hutKind(v) === 1 ? 1 : 0],
    build(m, d, v) { m.ao = null; hut(m, d, v); },
  },
  coralwalk: {
    shadows: [{ x: 0, z: 0, r: 2, h: 2, k: 0.3 }],
    solids: [{ x: 0, z: 0, hx: WALK_HALF, hz: 1.1, y0: HUT_DECK - 0.4, y1: HUT_DECK, platform: 1 }, ...walkRails],
    build(m, d) { m.ao = null; walk(m, d); },
  },
  coralsplash: {
    shadows: [{ x: 0, z: 0, r: 2, h: 3.5 }],
    solids: [{ x: 0, z: 0, r: 1.75, y0: GROUND - 1, y1: GROUND + 1.0 }, { x: 0, z: 0, r: 0.9, y0: GROUND, y1: GROUND + SPOUT }],
    build(m, d) { m.ao = null; splash(m, d); },
  },
  coralsandpit: {
    shadows: [], solids: [],
    build(m, d) { m.ao = null; sandpit(m, d); },
  },
};
export { PORT_SLIDE };
