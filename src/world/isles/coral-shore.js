// Along the shore of Coral Crown Lagoon: the treasure ship, the reef garden, the great clams,
// bent palms, the welcome arch and the turtle's jetty.
import { TAU } from '../../core/math.js';
import { mix, C, hex } from '../../brand.js';
import { heartOutline, starOutline } from '../../gfx/meshbuilder.js';
import { rbox } from '../props.js';
import * as K from './coral-kit.js';
import { GROUND, SHIP_DECK, JETTY } from './coral-plan.js';

const { S, W, GOLD, CORAL, APRICOT, TURQ, AQUA, PEARL, PINK, SAND, SAND2, WOOD, WOOD2, INK, RAINBOW } = K;
const LIL = C.lilac, ROSE = C.rose, BUTTER = C.butter, CREAM = C.cream;

// ---------------------------------------------------------------- the treasure ship: bow to +x, lagoon side +z
const HULL = [hex('#C98F80'), hex('#E3B091'), hex('#D59E88'), hex('#F0C3A0')];
const beam = (x) => 3.85 * Math.sqrt(Math.max(0.02, 1 - (x < 0 ? (x / 12) ** 2 : (x / 9.9) ** 2.4)));
export const NEST = { x: 1, y: SHIP_DECK + 6.5, r: 1.8 };
export const CUSHION = { x: 4.3, z: 1.7, r: 1.25 };
export const PLANK_RAMP = K.ramp([1.8, 10.4, GROUND], [1.8, 3.3, SHIP_DECK], 2.4);
export const STERN = { y: SHIP_DECK + 1.82, x0: -9, x1: -5 };
export const STERN_STAIR = K.ramp([-1.4, 0, SHIP_DECK], [STERN.x1, 0, STERN.y], 2.6);

function hull(m, d) {
  const nu = S(d, 18, 10, 7), nv = S(d, 24, 11, 7), y = SHIP_DECK, x0 = -9.3, x1 = 9.6, X = (v) => x0 + (x1 - x0) * v;
  const section = (u, v, grow = 1, lift = 0) => {
    const x = X(v), phi = u * Math.PI, B = beam(x) * grow, keel = 3.5 * (1 - 0.55 * Math.max(0, (x - 4) / 5.6) ** 2), s = Math.sin(phi);
    return [x, y - keel * Math.pow(Math.max(0, s), 0.75) + lift, B * Math.sign(Math.cos(phi)) * Math.pow(Math.abs(Math.cos(phi)), 0.55) - 0.55 * s * s];
  };
  const tone = (u, v) => {
    const k = Math.min(u, 1 - u) * 2; // 0 at the gunwales, 1 at the keel
    if (k < 0.1) return CORAL; if (k < 0.17) return CREAM; if (k < 0.23) return TURQ;
    return mix(HULL[Math.floor(k * 14 + 0.001) % 4], C.plum, k * 0.2);
  };
  K.grid(m, nu, nv, (u, v) => section(u, v), tone);
  // stern and bow are closed with a fan of planks
  for (const [v, flip] of [[0, false], [1, true]]) {
    const n = S(d, 12, 6, 4), c = [X(v), y - 1, -0.3];
    for (let k = 0; k < n; k++) { const a = section(k / n, v), b = section((k + 1) / n, v); m.color(HULL[k % 4]); if (flip) m.tri3(c, b, a); else m.tri3(c, a, b); }
    m.color(HULL[1]); if (flip) m.tri3(c, section(0, v), section(1, v)); else m.tri3(c, section(1, v), section(0, v));
  }
  // the deck
  K.grid(m, S(d, 10, 5, 2), nv, (u, v) => [X(v), y - 0.02, beam(X(v)) * (u * 2 - 1)], (u) => (Math.floor(u * 9.99) & 1 ? SAND : WOOD));
  // gunwales
  for (const u of [0, 1]) {
    const rim = []; for (let k = 0; k <= S(d, 18, 9, 6); k++) rim.push(section(u, k / S(d, 18, 9, 6), 1.02, 0.05));
    m.color(GOLD, 0.1); K.stem(m, rim, 0.17, S(d, 5, 3, 3));
    if (d === 0) for (let k = 1; k < 26; k += 2) { // little balusters, leaving gaps for the plank and the porthole
      const v = k / 26, x = X(v), z = (u ? -1 : 1) * beam(x) * 0.96;
      if (!u && ((x > 0.3 && x < 3.4) || (x > -5.2 && x < -2.8))) continue;
      m.color(CREAM); K.stem(m, [[x, y - 0.05, z], [x, y + 0.6, z]], 0.09, 4);
      if (k % 4 === 1) K.pearl(m, 1, x, y + 0.72, z, 0.16);
    }
  }
  if (d < 2) for (let k = 0; k < 4; k += 1 + d) for (const s of [1, -1]) { // round windows
    const x = -6 + k * 3.1, z = s * (beam(x) * 0.985) - 0.1;
    if (s > 0 && Math.abs(x + 4) < 1.4) continue;
    m.color(GOLD, 0.2).torus(x, y - 0.95, z, 0.36, 0.1, S(d, 9, 7, 0), 3, 0, TAU, 'z');
    m.color(hex('#FFE7A6'), 0.95).ball(x, y - 0.95, z, 0.32, 0.32, 0.1, S(d, 7, 5, 5), 4);
  }
}

function sail(m, d, x, y0, w, h, col, col2) {
  const belly = 1.1, P = (u, v) => [x + belly * Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.82 + 0.25), y0 + v * h, (u - 0.5) * w * (1 - v * 0.12)];
  const tone = (u) => (Math.floor(u * 6.999) & 1 ? col2 : col);
  K.grid(m, S(d, 14, 7, 7), S(d, 5, 3, 2), P, tone, true);
  K.grid(m, S(d, 14, 7, 7), S(d, 5, 3, 2), P, (u) => mix(tone(u), C.plum, 0.1));
  for (const yy of [y0 + h + 0.08, y0 - 0.08]) m.color(WOOD2).tube([[x, yy, -w * 0.5], [x, yy, w * 0.5]], 0.11, S(d, 5, 4, 3));
  if (d < 2) { m.push(x + belly * 0.95 + 0.1, y0 + h * 0.5, 0, Math.PI / 2); m.color(ROSE, 0.3).extrude(heartOutline(Math.min(w, h) * 0.2, S(d, 20, 12, 8)), 0.1); m.pop(); }
}

function ship(m, d) {
  const y = SHIP_DECK;
  hull(m, d);
  // masts, sails and flags
  m.color(WOOD2).tube([[1, y, 0], [1, y + 14, 0]], 0.3, S(d, 7, 5, 4), 0.16).tube([[6.8, y, 0], [6.8, y + 9, 0]], 0.24, S(d, 7, 5, 4), 0.13);
  sail(m, d, 1.35, y + 2.6, 6.4, 3.4, CREAM, PINK);
  sail(m, d, 1.3, y + 8.6, 5, 3.4, CREAM, AQUA);
  sail(m, d, 7.1, y + 3, 4.4, 4.2, CREAM, mix(LIL, W, 0.45));
  for (const [x, top, col] of [[1, y + 14, ROSE], [6.8, y + 9, TURQ]]) {
    K.pearl(m, d, x, top + 0.18, 0, 0.27, GOLD, 0.3);
    m.set({ sway: 0.5 }).color(col, 0.1); m.quad([x, top - 0.05, 0], [x - 1.9, top - 0.45, 0], [x - 1.7, top - 0.75, 0], [x, top - 1.05, 0], true); m.set({ sway: 0 });
    if (d === 0) { m.color(BUTTER, 0.5).push(x - 0.55, top - 0.55, 0.03); m.extrude(starOutline(0.28), 0.04); m.pop(); }
  }
  // ropes
  if (d < 2) for (const [a, b] of [[[1, y + 13.6, 0], [-8.8, y + 2.4, 0]], [[6.8, y + 8.8, 0], [9.6, y + 0.4, -0.2]], [[1, y + 13.6, 0], [6.8, y + 8.8, 0]]]) { m.color(SAND2); K.stem(m, [a, b], 0.045, 3); }
  // the crow's nest
  m.color(WOOD).lathe(NEST.x, NEST.y - 0.4, 0, [[0, 0.5], [0.4, NEST.r, SAND2], [0.41, 0.02]], S(d, 18, 10, 8), { capB: false });
  for (let k = 0; k < S(d, 10, 8, 5); k++) { const a = (k / S(d, 10, 8, 5)) * TAU, x = NEST.x + Math.sin(a) * NEST.r * 0.93, z = Math.cos(a) * NEST.r * 0.93; m.color(k & 1 ? CORAL : CREAM); K.stem(m, [[x, NEST.y - 0.1, z], [x, NEST.y + 0.65, z]], 0.08, 4); }
  m.color(GOLD, 0.15).torus(NEST.x, NEST.y + 0.66, 0, NEST.r * 0.93, 0.09, S(d, 20, 14, 10), 3, 0, TAU, 'y');
  // a giant sea urchin cushion that bounces you up there
  m.set({ gloss: 0.4 }).color(LIL).lathe(CUSHION.x, y - 0.05, CUSHION.z, [[0, CUSHION.r * 0.9], [0.25, CUSHION.r], [0.55, CUSHION.r * 0.85, mix(LIL, W, 0.4)], [0.68, 0.02, PINK]], S(d, 24, 14, 9), { wave: d < 2 ? (i, th) => [1 + 0.06 * Math.cos(th * 10), 0] : null }); m.set({ gloss: 0 });
  if (d === 0) for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; K.pearl(m, 1, CUSHION.x + Math.sin(a) * 0.78, y + 0.6, CUSHION.z + Math.cos(a) * 0.78, 0.13, BUTTER, 0.4); }
  // the porthole the slide comes out of
  m.color(GOLD, 0.2).torus(-4, y + 0.72, 3.25, 1.1, 0.24, S(d, 22, 14, 10), S(d, 5, 4, 3), 0, TAU, 'z');
  m.color(CORAL).torus(-4, y + 0.72, 3.25, 1.4, 0.13, S(d, 22, 14, 10), 3, 0, TAU, 'z');
  if (d === 0) for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.4; K.pearl(m, 1, -4 + Math.cos(a) * 1.4, y + 0.72 + Math.sin(a) * 1.4, 3.3, 0.15); }
  // the stern cabin
  const mid = (STERN.x0 + STERN.x1) / 2, len = STERN.x1 - STERN.x0, h = STERN.y - y;
  m.color(PINK); rbox(m, mid, y - 0.05, 0, len, h + 0.03, 5.6, { seg: S(d, 24, 14, 8), bevel: 0.14, pow: 10 });
  m.color(SAND); rbox(m, mid, STERN.y - 0.06, 0, len - 0.3, 0.075, 5.3, { seg: S(d, 24, 14, 8), bevel: 0.03, pow: 10 });
  if (d < 2) {
    for (const s of [-1, 1]) for (const x of [-8, -6]) { m.push(x, 0, 0, s > 0 ? 0 : Math.PI); K.window_(m, d, 0, y + 0.95, 2.79, 0.75, 0.95); m.pop(); }
    for (const z of [-2.55, 2.55]) { m.color(GOLD, 0.15).tube([[STERN.x0 + 0.2, STERN.y + 0.8, z], [STERN.x1 - 0.1, STERN.y + 0.8, z]], 0.085, 5); for (let k = 0; k < 4; k++) { m.color(CREAM); K.stem(m, [[STERN.x0 + 0.3 + k * 1.15, STERN.y - 0.05, z], [STERN.x0 + 0.3 + k * 1.15, STERN.y + 0.8, z]], 0.08, S(d, 4, 3, 3)); } }
    for (const z of [-1.9, 1.9]) { m.color(WOOD2).cyl(STERN.x0 + 0.35, STERN.y, z, 0.09, 1.2, 7); K.pearl(m, 1, STERN.x0 + 0.35, STERN.y + 1.4, z, 0.3, BUTTER, 0.85); }
  }
  // the treasure chest: open, full of gold and pearls
  const cx = -7.4, cy = STERN.y;
  m.color(ROSE); rbox(m, cx, cy, 0, 1.2, 0.75, 1.9, { seg: S(d, 16, 10, 8), bevel: 0.1, pow: 8 });
  m.color(ROSE).push(cx - 0.6, cy + 0.72, 0); m.tube([[-0.2, 0.35, -0.95], [-0.2, 0.35, 0.95]], 0.45, S(d, 10, 7, 6)); m.pop();
  m.set({ gloss: 1, sparkle: 1 }).color(GOLD, 0.3).ball(cx + 0.05, cy + 0.7, 0, 0.52, 0.3, 0.85, S(d, 12, 8, 7), S(d, 6, 5, 4)); m.set({ gloss: 0, sparkle: 0 });
  if (d === 0) {
    for (const z of [-0.65, 0.65]) m.color(GOLD, 0.2).box(cx + 0.02, cy, z, 1.24, 0.76, 0.14);
    for (let k = 0; k < 9; k++) K.pearl(m, 1, cx + Math.sin(k * 2.4) * 0.35, cy + 0.96 - (k % 3) * 0.05, -0.65 + k * 0.16, 0.13, [PEARL, AQUA, PINK][k % 3], 0.35);
    for (let k = 0; k < 6; k++) m.color(GOLD, 0.3).lathe(cx + 0.9 + Math.sin(k * 2) * 0.3, cy + 0.02 + k * 0.012, -0.8 + k * 0.33, [[0, 0.2], [0.05, 0.2], [0.051, 0.02]], 10);
  }
  // the plank up from the sand, and the stairs to the stern
  K.drawSteps(m, d, PLANK_RAMP, { cols: [WOOD, SAND] });
  K.drawRails(m, d, PLANK_RAMP, { every: 3, post: WOOD2, rope: CORAL });
  K.drawSteps(m, d, STERN_STAIR, { base: y, cols: [WOOD, PINK] });
  // anchor and starfish resting in the sand
  if (d === 0) {
    m.color(LIL).torus(8.2, GROUND + 0.2, 4.2, 0.8, 0.14, 16, 6, Math.PI, TAU, 'z');
    m.tube([[8.2, GROUND - 0.6, 4.2], [8.2, GROUND + 1.5, 4.2]], 0.14, 7).torus(8.2, GROUND + 1.75, 4.2, 0.27, 0.08, 14, 5, 0, TAU, 'z');
    m.tube([[7.6, GROUND + 1.15, 4.2], [8.8, GROUND + 1.15, 4.2]], 0.1, 6);
    K.starfish(m, d, -1.5, GROUND, 6, 0.7, APRICOT, 2); K.starfish(m, d, 5.2, GROUND, 5.8, 0.55, ROSE, 1);
  }
}

// ---------------------------------------------------------------- the reef garden. v chooses what grows
const reefKind = (v) => Math.min(3, Math.floor(v * 4));
const tone = (v) => K.REEF[Math.floor(v * 97) % 6];
function reef(m, d, v) {
  const kind = reefKind(v), col = tone(v), seed = Math.floor(v * 1000) + 1;
  m.color(mix(col, hex('#C9A8EE'), 0.65)).ball(0, -0.08, 0, 1.15, 0.24, 1.05, S(d, 10, 7, 5), S(d, 5, 4, 3));
  if (d === 2) { m.color(col).ball(0, kind === 1 ? 0.5 : 1, 0, 0.6, kind === 1 ? 0.55 : 1, 0.5, 5, 3); return; }
  if (kind === 0) { // branching coral
    K.branch(m, d, 0, 0, 0, 2.1, col, seed);
    if (d === 0) { K.branch(m, 1, 0.9, 0, 0.45, 1.1, K.REEF[(seed + 2) % 6], seed + 1); K.starfish(m, 1, -0.9, 0.12, 0.45, 0.4, APRICOT, v * 6); }
  } else if (kind === 1) { // anemones and a brain coral
    K.anemone(m, d, -0.2, 0.1, 0.1, 1.05, col, seed);
    m.color(mix(APRICOT, W, 0.2)).lathe(0.95, -0.05, -0.35, [[0, 0.45], [0.3, 0.68], [0.65, 0.48], [0.8, 0.05]], S(d, 18, 9, 7), { wave: d < 2 ? (i, th) => [1 + 0.1 * Math.sin(th * 7 + i * 2.2), 0] : null });
    if (d === 0) K.anemone(m, 1, 0.55, 0.05, 0.75, 0.55, K.REEF[(seed + 3) % 6], seed + 2);
  } else if (kind === 2) { // tube sponges
    for (const [k, [x, z, h, r]] of [[0, 0, 1.7, 0.33], [0.6, 0.25, 1.15, 0.27], [-0.5, 0.35, 0.95, 0.24], [0.15, -0.6, 1.35, 0.25], [-0.6, -0.4, 0.6, 0.2]].entries()) {
      if (d === 1 && k > 2) break;
      const c = K.REEF[(seed + (k & 1) * 2) % 6];
      m.color(mix(c, C.plum, 0.14)).lathe(x, 0, z, [[0, r * 0.8], [h * 0.4, r, c], [h * 0.85, r * 0.85], [h, r * 1.3, mix(c, W, 0.4)], [h - 0.02, r * 0.85, mix(c, C.plum, 0.3)], [h - 0.25, 0.02]], S(d, 10, 6, 5), { capB: false });
      if (d === 0) m.color(BUTTER, 0.6).ball(x, h - 0.1, z, r * 0.3, r * 0.2, r * 0.3, 5, 4);
    }
  } else { // a sea fan in front of a little one
    K.fan(m, d, 0, 0, 0, 2.4, col, seed);
    if (d === 0) { K.fan(m, 1, 0.9, 0, 0.55, 1.3, K.REEF[(seed + 4) % 6], seed + 6); K.anemone(m, 1, -0.85, 0.1, 0.4, 0.6, K.REEF[(seed + 1) % 6], seed); }
  }
}

// ---------------------------------------------------------------- great clams. The lid and pearl move: see game/isles/coral
export const CLAM = { R: 1.75, hinge: [0, 0.52, -0.95] };
/** half a clam: a ribbed dish from its hinge at the origin towards +z. lift(v) gives its curve */
export function clamHalf(m, d, lift, outer, inner) {
  const nu = S(d, 28, 14, 7), nv = S(d, 5, 3, 2), R = CLAM.R;
  const P = (under) => (u, v) => {
    const a = (u * 2 - 1) * 1.3, wave = Math.abs(Math.sin(u * 7 * Math.PI)), r = R * v * (1 - 0.09 * (1 - wave));
    return [Math.sin(a) * r, lift(v) + 0.13 * v * wave - (under ? 0.13 * (1 - v * 0.8) : 0), Math.cos(a) * r];
  };
  const shade = (col) => (u, v) => mix(mix(col, W, Math.abs(Math.sin(u * 7 * Math.PI)) * 0.35 * v), C.plum, (1 - v) * 0.12);
  // u runs towards +x and v towards +z, so the plain grid faces down
  K.grid(m, nu, nv, P(false), shade(inner), true);
  if (d < 2) K.grid(m, nu, nv, P(true), shade(outer));
  const rim = []; for (let k = 0; k <= nu; k++) rim.push(P(false)(k / nu, 1));
  if (d < 2) { m.color(PEARL, 0.15).set({ gloss: 0.8 }); K.stem(m, rim, 0.085, S(d, 5, 3, 3)); m.set({ gloss: 0 }); }
}
const clamCol = (v) => [mix(ROSE, W, 0.3), TURQ, LIL, C.peach, BUTTER][Math.min(4, Math.floor(v * 5))];
function clamBase(m, d, v) {
  const col = clamCol(v), [, y, z] = CLAM.hinge;
  m.push(0, y - 0.16, z); clamHalf(m, d, (q) => -0.24 * Math.sin(q * Math.PI) + 0.22 * q * q, mix(col, C.plum, 0.08), mix(col, W, 0.45)); m.pop();
  m.set({ gloss: 0.3 }).color(mix(col, ROSE, 0.35)).ball(0, 0.34, 0.02, 0.62, 0.14, 0.55, S(d, 12, 8, 6), S(d, 6, 4, 3)); m.set({ gloss: 0 });
  m.color(SAND2).ball(0, 0.02, -0.15, 1.2, 0.22, 1, S(d, 10, 7, 6), S(d, 4, 3, 3));
  if (d === 0) { for (const s of [-1, 1]) K.pearl(m, 1, s * 0.34, 0.54, z + 0.06, 0.15, GOLD, 0.2); K.starfish(m, 1, 1.6, 0, 0.9, 0.38, APRICOT, v * 9); K.pearl(m, 1, -1.5, 0.1, 0.8, 0.13); }
}

// ---------------------------------------------------------------- bent palms
function frond(m, d, x, y, z, a, len, col, droop) {
  const c = Math.cos(a), s = Math.sin(a), nv = S(d, 6, 3, 2), nu = 2;
  const P = (u, v) => {
    const k = u * 2 - 1, r = len * v, w = (Math.sin(v * Math.PI * 0.92 + 0.12) * 0.62) * (1 - 0.18 * (d === 0 ? Math.abs(Math.sin(v * 22)) : 0));
    return [x + s * r + c * k * w, y + Math.sin(v * 2.1) * 0.85 - droop * v * v - Math.abs(k) * 0.22 * w, z + c * r - s * k * w];
  };
  const shade = (u, v) => mix(mix(col, BUTTER, v * 0.35), C.plum, Math.abs(u - 0.5) < 0.1 ? 0.18 : 0);
  K.grid(m, nu, nv, P, shade); K.grid(m, nu, nv, P, (u, v) => mix(shade(u, v), C.plum, 0.12), true);
}
function palm(m, d, v) {
  const L = 0.7 + v * 1.3, H = 4.6 + (v * 7 % 1) * 1.4, g = S(d, 8, 5, 4);
  const P = (t) => [L * t * t, H * t - 0.4 * (1 - t), 0.25 * Math.sin(t * 3)];
  const n = S(d, 6, 3, 2);
  for (let k = 0; k < n; k++) { m.color(k & 1 ? hex('#D9A98C') : hex('#EBC3A0')); K.stem(m, [P(k / n), P((k + 0.6) / n), P((k + 1) / n)], 0.34 - 0.14 * k / n, g, 0.25 - 0.14 * k / n); }
  const [x, y, z] = P(1), leaves = S(d, 7, 5, 4);
  m.set({ sway: 0.55 });
  for (let k = 0; k < leaves; k++) frond(m, d, x, y, z, v * 6 + (k / leaves) * TAU, 2.7 + (k % 3) * 0.35, k & 1 ? K.LEAF : K.LEAF2, 1.5 + (k % 2) * 0.7);
  m.set({ sway: 0 });
  if (d < 2) for (let k = 0; k < 3; k++) { const a = k * 2.1 + v; m.set({ gloss: 0.4 }).color([APRICOT, BUTTER, CORAL][k]).ball(x + Math.cos(a) * 0.3, y - 0.22, z + Math.sin(a) * 0.3, 0.26, 0.3, 0.26, S(d, 7, 5, 4), S(d, 5, 4, 3)); m.set({ gloss: 0 }); }
  if (d === 0) for (let k = 0; k < 4; k++) { m.color(K.LEAF); K.stem(m, [[Math.sin(k * 1.7) * 0.4, -0.1, Math.cos(k * 1.7) * 0.4], [Math.sin(k * 1.7) * 0.7, 0.45, Math.cos(k * 1.7) * 0.7], [Math.sin(k * 1.7) * 1.05, 0.4, Math.cos(k * 1.7) * 1.05]], 0.08, 3, 0.015); }
}

// ---------------------------------------------------------------- the welcome arch over the causeway's end
export const GATE_HALF = 5;
function gate(m, d) {
  for (const s of [-1, 1]) {
    const x = s * GATE_HALF, g = S(d, 18, 11, 8);
    m.color(PEARL, 0.12).lathe(x, -0.5, 0, [[0, 1.3, hex('#F7B8CE')], [0.9, 0.9, PINK], [1.3, 0.62, PEARL], [6.3, 0.5, W], [6.8, 0.9, PINK], [7.05, 0.8, W]], g, { capB: false });
    if (d < 2) { const pts = [], n = S(d, 24, 12, 0); for (let k = 0; k <= n; k++) { const t = k / n, a = t * TAU * 2.2 * s; pts.push([x + Math.sin(a) * 0.62, 0.8 + t * 5.2, Math.cos(a) * 0.62]); } m.color(s < 0 ? TURQ : LIL, 0.1); K.stem(m, pts, 0.13, S(d, 4, 3, 3)); }
    K.conch(m, S(d, 1, 1, 2), { x, y: 6.55, z: 0, r: 0.95, h: 2.6, col: s < 0 ? TURQ : LIL, col2: W, turns: 1.6 });
    K.branch(m, S(d, 0, 1, 2), x + s * 1.3, 0, 0.3, 2.2, s < 0 ? CORAL : APRICOT, s + 3);
    if (d === 0) K.anemone(m, 1, x + s * 0.4, 0, 1.4, 0.7, s < 0 ? LIL : TURQ, s + 9);
  }
  // the arch of coral
  const top = (k, n, lift) => { const a = (k / n) * Math.PI; return [-Math.cos(a) * GATE_HALF, 6.3 + Math.sin(a) * lift, 0]; };
  for (const [lift, r, col] of [[2.5, 0.28, CORAL], [1.7, 0.15, PINK]]) m.color(col, 0.05).tube(Array.from({ length: S(d, 17, 9, 7) }, (_, k) => top(k, S(d, 16, 8, 6), lift)), r, S(d, 7, 5, 4));
  if (d < 2) {
    for (let k = 2; k <= 18; k += S(d, 2, 4, 4)) { const [x, y] = top(k, 20, 2.5); K.pearl(m, 1, x, y + 0.42, 0, 0.22, k & 2 ? PEARL : AQUA, 0.5); }
    for (let k = 3; k <= 17; k += 7) { const [x, y] = top(k, 20, 1.6); m.color(SAND2).tube([[x, y, 0], [x, y - 0.55, 0]], 0.025, 4); m.color(k === 10 ? ROSE : BUTTER, 0.6).push(x, y - 0.85, 0); m.extrude(k === 10 ? heartOutline(0.34, 16) : starOutline(0.34), 0.14); m.pop(); }
  }
  m.push(0, 8.6, 0); K.shell(m, S(d, 0, 1, 2), { R: 1.5, half: 1.4, ribs: 9, col: PINK, col2: W, depth: 0.3 }); m.pop();
  K.pearl(m, d, 0, 9.05, 0.3, 0.34, PEARL, 0.75);
}

// ---------------------------------------------------------------- the turtle's jetty, along +z into the lagoon
const LEN = JETTY.from - JETTY.to;
export const JETTY_STEPS = [
  K.ramp([0, 2.8, JETTY.y], [0, -0.4, 2.0], 2.8),
  [{ x: 0, z: (2.6 + LEN) / 2, ry: 0, hx: 1.4, hz: (LEN - 2.6) / 2, top: JETTY.y }],
];
function jetty(m, d) {
  K.drawSteps(m, d, JETTY_STEPS[0], { base: -0.5, cols: [WOOD, SAND] });
  const n = S(d, 12, 6, 2), w = (LEN - 2.6) / n;
  for (let k = 0; k < n; k++) { const z = 2.6 + (k + 0.5) * w; m.color(k & 1 ? SAND : WOOD).box(0, JETTY.y - 0.22, z, 2.8, 0.22, w - 0.05 * (d === 0)); m.quad([-1.4, JETTY.y - 0.22, z - w / 2], [1.4, JETTY.y - 0.22, z - w / 2], [1.4, JETTY.y - 0.22, z + w / 2], [-1.4, JETTY.y - 0.22, z + w / 2]); }
  for (const s of [-1, 1]) for (const z of [0.4, 3.6, 6.6, LEN - 0.35]) {
    m.color(WOOD2); K.stem(m, [[s * 1.55, -2.8, z], [s * 1.55, JETTY.y + 0.7 + (z < 1 ? 1 : 0), z]], 0.2, S(d, 6, 4, 3), 0.16);
    K.pearl(m, d, s * 1.55, JETTY.y + 0.85 + (z < 1 ? 1 : 0), z, 0.22, z > LEN - 1 ? BUTTER : PEARL, z > LEN - 1 ? 0.85 : 0.35);
    if (d === 0 && (z < 1 || z > LEN - 1)) m.color(CORAL).torus(s * 1.55, JETTY.y + 0.35 + (z < 1 ? 1 : 0), z, 0.2, 0.07, 8, 3, 0, TAU, 'y');
  }
  if (d < 2) for (const s of [-1, 1]) m.color(SAND2).tube([[s * 1.55, 2.0, 0.4], [s * 1.55, 1.05, 2], [s * 1.55, 1.0, 3.6], [s * 1.55, 0.75, 5.1], [s * 1.55, 1.0, 6.6]], 0.07, 5);
  // a turtle sign, so everybody knows who calls here
  m.color(WOOD2).cyl(-2.4, 0.4, 0.2, 0.13, 3, S(d, 9, 6, 4));
  if (d > 0) m.color(TURQ).ball(-2.4, 3.55, 0.2, 0.55, 0.45, 0.3, 6, 4);
  m.color(CREAM).ball(-2.4, 3.55, 0.2, 0.95, 0.85, 0.16, S(d, 14, 10, 8), S(d, 7, 5, 4));
  if (d === 0) for (const s of [-1, 1]) {
    const z = 0.2 + s * 0.17;
    m.color(TURQ, 0.15).ball(-2.45, 3.55, z, 0.45, 0.36, 0.09, 14, 7); m.color(K.LEAF).ball(-1.9, 3.62, z, 0.18, 0.17, 0.08, 10, 6);
    for (const [a, b] of [[-0.36, -0.3], [0.3, -0.3], [-0.36, 0.3], [0.3, 0.3]]) m.ball(-2.45 + a, 3.55 + b, z, 0.14, 0.09, 0.06, 8, 5);
    m.color(INK).ball(-1.84, 3.68, z + s * 0.07, 0.035, 0.04, 0.02, 6, 4);
  }
}

export const SHORE_PROPS = {
  coralship: {
    shadows: [{ x: -4, z: -0.5, r: 4.5, h: 6 }, { x: 4, z: -0.5, r: 4.5, h: 6 }],
    solids: [
      { x: -1.6, z: 0, hx: 7.4, hz: 3.35, y0: -1, y1: SHIP_DECK, platform: 1 },
      { x: 7.2, z: -0.1, hx: 1.4, hz: 2.4, y0: -1, y1: SHIP_DECK, platform: 1 },
      { x: (STERN.x0 + STERN.x1) / 2, z: 0, hx: (STERN.x1 - STERN.x0) / 2, hz: 2.8, y0: SHIP_DECK, y1: STERN.y, platform: 1 },
      { x: -7.4, z: 0, hx: 0.65, hz: 1, y0: STERN.y, y1: STERN.y + 0.75 },
      { x: 1, z: 0, r: 0.3, y0: SHIP_DECK, y1: NEST.y - 0.4 }, { x: 6.8, z: 0, r: 0.25, y0: SHIP_DECK, y1: SHIP_DECK + 9 },
      { x: NEST.x, z: 0, r: NEST.r, y0: NEST.y - 0.4, y1: NEST.y, platform: 1 },
      { x: CUSHION.x, z: CUSHION.z, r: CUSHION.r, y0: SHIP_DECK, y1: SHIP_DECK + 0.55, bounce: 1 },
      ...K.stepSolids(PLANK_RAMP), ...K.railSolids(PLANK_RAMP.slice(3)), ...K.stepSolids(STERN_STAIR, SHIP_DECK),
    ],
    build(m, d) { m.ao = null; ship(m, d); },
  },
  coralreef: {
    shadows: [{ x: 0, z: 0, r: 1.3, h: 1.4, k: 0.35 }],
    solids: [],
    solidsFor: (v) => (reefKind(v) === 0 || reefKind(v) === 3 ? [{ x: 0, z: 0, r: 0.45, y0: -2, y1: 1.6 }] : []),
    build(m, d, v) { reef(m, d, v); },
  },
  coralclam: {
    shadows: [{ x: 0, z: 0, r: 1.5, h: 1, k: 0.35 }],
    solids: [{ x: 0, z: 0, r: 1.15, y0: -1, y1: 0.45, platform: 1 }],
    build(m, d, v) { clamBase(m, d, v); },
  },
  coralpalm: {
    shadows: [{ x: 0.6, z: 0, r: 2.3, h: 6 }],
    solids: [{ x: 0, z: 0, r: 0.36, y0: -1, y1: 4 }],
    build(m, d, v) { palm(m, d, v); },
  },
  coralgate: {
    shadows: [{ x: -GATE_HALF, z: 0, r: 1.4, h: 9 }, { x: GATE_HALF, z: 0, r: 1.4, h: 9 }],
    solids: [-1, 1].map((s) => ({ x: s * GATE_HALF, z: 0, r: 0.95, y0: -2, y1: 5 })),
    build(m, d) { gate(m, d); },
  },
  coraljetty: {
    shadows: [{ x: -2.4, z: 0.2, r: 0.7, h: 3.5 }],
    solids: [
      ...K.stepSolids(JETTY_STEPS.flat(), -4),
      { x: -2.4, z: 0.2, r: 0.2, y0: -1, y1: 4 },
      ...[-1, 1].map((s) => ({ x: s * 1.55, z: LEN - 0.35, r: 0.2, y0: -3, y1: 1.6 })),
    ],
    build(m, d) { m.ao = null; jetty(m, d); },
  },
};
