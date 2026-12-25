// The little islands of the empty sea, the floating gardens low in the sky and the things in the water.
// Every islet is one idea of its own. Props are named islet...; layoutSmall() runs after everything else and draws from its own dice,
// so nothing that was already there moves. Same rules as props.js: build(m, d, v) in local space, three levels of detail.
import { TAU, rng, noise } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { PROPS, rbox, puff, bowShape, windowPane } from './props.js';
import { SMALL, FLOATS, WATER_THINGS, CONE } from './small-land.js';
import { W, CREAM, GOLD, S, RAINBOW, blob, face, ribbon, daisy, boulder, cushion, heart3, star3, heartOutline, starOutline, heartR, thrifty } from './small-shapes.js';
import { layoutFoliage } from './foliage.js';

const PEARL = hex('#FFF1FA'), SAND = hex('#FFE8C6'), WATER = hex('#8FE0F5'), LEAF = hex('#7FDDB0'), LEAF2 = hex('#5FCFA4'), BARK = hex('#A9727E');
const STONE = [hex('#CDBBEA'), hex('#B9A0E0'), hex('#D9C8F2')], ROCK = hex('#C4AEE4'), PLANK = hex('#FFD9C0'), PLANK2 = hex('#F6BFAE');
const CORAL = ['#FF7FAE', '#FF9A72', '#FFC3D8', '#B79CFF', '#FFD36B'].map(hex);

/** where each shape of a set piece can be stood on or bumped into */
/** big flat rounds keep their own count of sides: thinned, a lawn seen from the sky turns into a pentagon */
function full(m, f) { const q = m.q; m.q = 1; f(); m.q = q; }
const post = (x, z, r, y1, y0 = -2) => ({ x, z, r, y0, y1 });
const deck = (x, z, r, y, thick = 0.5) => ({ x, z, r, y0: y - thick, y1: y, platform: 1 });
const slabAt = (x, z, hx, hz, y1, ry = 0, y0 = -2) => ({ x, z, hx, hz, ry, y0, y1, platform: 1 });
const shade = (r, h, x = 0, z = 0, k = 0.45) => ({ x, z, r, h, k });

/** a few fat flowers on the ground */
function posies(m, d, spots, size = 0.3) {
  if (d) return;
  for (const [k, [x, y, z]] of spots.entries()) {
    if (d === 0) daisy(m, x, y + size * 0.3, z, size * 1.25, LEAF2, 4, k + 0.8, null);
    daisy(m, x, y + size * 0.62, z, size, RAINBOW[(k * 5) % 6], d ? 4 : 5, k, d ? null : GOLD);
  }
}
/** a short round-topped tree in the shape of the island's own */
function puffTree(m, d, x, y, z, h, col, bark = BARK) {
  if (h < 5 && d === 1) { m.color(bark).tube([[x, y - 0.4, z], [x, y + h * 0.66, z]], h * 0.07, 4, h * 0.045); puff(m, x, y + h * 0.74, z, h * 0.34, col, 2); return; }
  m.color(bark).tube([[x, y - 0.4, z], [x + h * 0.04, y + h * 0.4, z], [x, y + h * 0.66, z]], h * 0.075, S(d, 7, 5, 4), h * 0.045);
  m.set({ sway: 0.35 }); puff(m, x, y + h * 0.76, z, h * 0.27, col, d);
  if (d < 2) { puff(m, x + h * 0.2, y + h * 0.63, z + h * 0.06, h * 0.18, col, d); puff(m, x - h * 0.2, y + h * 0.64, z - h * 0.07, h * 0.2, col, d); }
  m.set({ sway: 0 });
}
/** a ribbon of falling water from (x0, y0, z0) down to sea or lawn: quads that curve outwards */
function fall(m, d, x, y0, z, drop, width, yaw = 0) {
  const n = S(d, 4, 3, 2), steps = S(d, 7, 4, 3);
  m.push(x, 0, z, yaw); m.set({ gloss: 1, sparkle: 1 });
  for (let k = 0; k < n; k++) {
    const a = -width / 2 + (k * width) / n, w = width / n, off = (k & 1) * 0.12;
    m.color(k & 1 ? mix(WATER, W, 0.55) : WATER, 0.45);
    for (let q = 0; q < steps; q++) {
      const t0 = q / steps, t1 = (q + 1) / steps, at = (t) => [y0 - drop * t * t * 0.35 - drop * t * 0.65, 2.4 * Math.sqrt(t) + off + Math.sin(t * 11 + k * 1.9) * 0.22 * t];
      const [ya, za] = at(t0), [yb, zb] = at(t1), sa = 1 + t0 * t0 * 1.3, sb = 1 + t1 * t1 * 1.3;
      m.quad([a * sb, yb, zb], [(a + w) * sb, yb, zb], [(a + w) * sa, ya, za], [a * sa, ya, za], true);
    }
  }
  m.set({ gloss: 0, sparkle: 0 });
  if (d < 2) for (let k = 0; k < S(d, 5, 3, 0); k++) { m.color(W, 0.35); blob(m, -width * 0.7 + (k / S(d, 4, 2, 1)) * width * 1.4, y0 - drop + 0.2, 1.5 + (k % 2) * 0.5, 0.55, 0.38, 0.55, W, S(d, 7, 5, 4), S(d, 5, 4, 3)); }
  m.pop();
}

// ------------------------------------------------------------------ 1. Big Shell Sandbar
function scallop(m, d, up) { // a ribbed fan; up = 0 lies open as a dish, 1 stands as a lid
  const n = S(d, 11, 9, 5), col = up ? C.blush : hex('#FFD6E8');
  m.set({ gloss: 0.7, sparkle: 0.3 });
  let last = null;
  for (let k = 0; k < n; k++) {
    const a = -1.25 + (k / (n - 1)) * 2.5, s = Math.sin(a), c = Math.cos(a), w = k & 1 ? 0.56 : 0.66;
    const path = up
      ? [[s * 0.2, 0.3, -1.9], [s * 1.9, 2.0, -2.9], [s * 3.3, 1.0 + c * 3.6, -3.1], [s * 3.7, 1.1 + c * 4.7, -2.4]]
      : [[s * 0.2, 0.3, -1.9], [s * 1.7, 0.25, -1.9 + c * 1.6], [s * 3.3, 0.45, -1.9 + c * 3.1], [s * 3.8, 0.95, -1.9 + c * 3.6]];
    m.color(k & 1 ? mix(col, W, 0.45) : col).loft(path.map((p, q) => ({ p, rx: w * [0.3, 0.75, 1, 0.55][q], rz: [0.18, 0.2, 0.22, 0.16][q] })), S(d, 8, 6, 4));
    if (last) { m.color(mix(col, W, 0.2)); for (let q = 0; q < 3; q++) m.quad(last[q], path[q], path[q + 1], last[q + 1], true); } // the web between the ribs
    last = path;
  }
  m.set({ gloss: 0, sparkle: 0 });
}
function starfish(m, d, x, y, z, r, col, a0 = 0) {
  for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * TAU; m.color(col).tube([[x, y + r * 0.14, z], [x + Math.sin(a) * r * 0.55, y + r * 0.13, z + Math.cos(a) * r * 0.55], [x + Math.sin(a) * r, y + r * 0.07, z + Math.cos(a) * r]], r * 0.24, S(d, 7, 5, 4), r * 0.07); }
  blob(m, x, y + r * 0.16, z, r * 0.3, r * 0.2, r * 0.3, col, S(d, 8, 6, 5), S(d, 5, 4, 3));
}
PROPS.isletshell = {
  shadows: [shade(3.6, 4, 0, -2.5)],
  solids: [deck(0, -0.2, 2.6, 0.5), post(0, 0, 0.8, 1.6), slabAt(0, -2.9, 3.0, 0.4, 3.6)],
  build(m, d) {
    scallop(m, d, 0); scallop(m, d, 1);
    m.set({ gloss: 1, sparkle: 0.8 }); m.color(PEARL, 0.35).ball(0, 1.05, 0.1, 0.85, 0.85, 0.85, S(d, 18, 12, 8), S(d, 12, 8, 6), (cp) => mix(hex('#E8DBFF'), W, 0.5 + cp * 0.5)); m.set({ gloss: 0, sparkle: 0 });
    m.color(C.lilac).torus(0, 0.45, 0.1, 0.7, 0.14, S(d, 18, 10, 7), S(d, 6, 4, 3), 0, TAU, 'y');
    if (d === 2) return;
    starfish(m, d, -4.6, 0, 1.5, 0.9, C.peach, 0.4); starfish(m, d, 4.4, 0, 2.4, 0.65, C.rose, 1.1); starfish(m, d, 2.6, 0, 3.8, 0.4, C.butter, 2);
    m.set({ gloss: 0.8 });
    for (const [x, z, r, c] of [[-3.2, 3.4, 0.32, C.lilac], [5.6, 0.2, 0.26, C.sky], [-6, -0.6, 0.24, C.blush]]) { blob(m, x, r * 0.4, z, r, r * 0.7, r * 1.3, c, S(d, 8, 6, 4), 4); blob(m, x, r * 0.55, z - r, r * 0.6, r * 0.55, r * 0.6, c, S(d, 7, 5, 4), 3); }
    m.set({ gloss: 0 });
  },
};

// ------------------------------------------------------------------ 2. Heartring Atoll: a great heart over the lagoon, rose bushes round the ring
PROPS.isletheart = { // stands in the lagoon at sea level
  shadows: [],
  solids: [{ x: 0, z: 0, r: 3.4, y0: -3, y1: -0.02, platform: 1 }, post(0, 0, 0.55, 3, -3)],
  build(m, d) {
    const seg = S(d, 30, 18, 10);
    m.color(hex('#6FDDA6')).loft([{ p: [0, -0.4, 0], rx: 3.4 }, { p: [0, -0.02, 0], rx: 3.7 }, { p: [0, 0.08, 0], rx: 3.4 }], seg, { flat: true, capA: false, wave: (_, th) => [heartR(th + Math.PI) * 0.95] });
    m.color(PLANK2).cyl(0, -0.3, 0, 0.32, 3.2, S(d, 8, 6, 4), 0.2);
    m.color(C.rose, 0.3); heart3(m, 0, 5.4, 0, 3.0, 1.25, C.rose, S(d, 34, 20, 12));
    m.set({ gloss: 1 }); m.color(GOLD, 0.45); heart3(m, 0, 5.45, 0, 1.55, 1.45, GOLD, S(d, 28, 16, 10)); m.set({ gloss: 0 });
    if (!d) bowShape(m, 0, 2.9, 0.5, 1.0, C.blush, d); if (d < 2) { for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 1.6 + (k % 3) * 0.6; daisy(m, Math.sin(a) * r, 0.14, Math.cos(a) * r, 0.34, k & 1 ? W : C.blush, 5, a); } }
  },
};
PROPS.isletheartrose = { // a mound of roses on the ring
  shadows: [shade(1.3, 1.4)], solids: [],
  build(m, d, v) {
    const col = [C.rose, C.blush, C.peach, hex('#FFC3DE'), C.lilac][Math.floor(v * 5) % 5];
    if (d === 2) return;
    blob(m, 0, 0.35, 0, 1.15, 0.65, 1.0, LEAF2, S(d, 10, 7, 5), S(d, 7, 5, 3));
    for (let k = 0; k < S(d, 8, 5, 0); k++) {
      const a = k * 2.4 + v * 6, r = 0.25 + (k % 3) * 0.32, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 1.0 - r * 0.35;
      daisy(m, x, y, z, 0.3, col, 5, a, null);
      if (d === 0) m.color(mix(col, W, 0.2), 0.05).lathe(x, y + 0.01, z, [[0, 0.16], [0.14, 0.12], [0.2, 0.02]], 6, { capB: false });
    }
  },
};

// ------------------------------------------------------------------ 3. Starfish Shoals: a giant sleeping starfish you can bounce on
PROPS.isletstar = {
  shadows: [shade(5.4, 1.6)], solids: [{ x: 0, z: 0, r: 2.7, y0: 0, y1: 1.45, bounce: 1 }],
  build(m, d) {
    const col = hex('#FF9A72'), g = S(d, 12, 8, 5);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU, s = Math.sin(a), c = Math.cos(a), bend = k & 1 ? 0.5 : -0.5;
      m.color(col).loft([[1.2, 0.55, 1.6, 0.75], [3.4, 0.5, 1.15, 0.6], [5.4, 0.35, 0.65, 0.4], [6.6, 0.55, 0.14, 0.14]].map(([r, y, rx, rz], q) => ({ p: [s * r + c * bend * q * 0.22, y, c * r - s * bend * q * 0.22], rx, rz, col: mix(col, W, q * 0.1) })), g);
      if (d < 2) for (let q = 0; q < S(d, 5, 3, 0); q++) { const r = 2.2 + q * 0.85; m.color(CREAM).ball(s * r + c * bend * q * 0.15, 1.02 - q * 0.1, c * r - s * bend * q * 0.15, 0.2, 0.14, 0.2, S(d, 7, 5, 4), 4); }
    }
    blob(m, 0, 0.55, 0, 2.7, 0.95, 2.7, col, S(d, 24, 16, 9), S(d, 10, 7, 5));
    if (d === 2) return;
    for (const s of [-1, 1]) { m.color(C.plum).torus(s * 0.75, 1.52, 0.25, 0.42, 0.11, 10, 4, 0, Math.PI, 'y'); m.color(C.blush, 0.2).ball(s * 1.35, 1.34, 0.95, 0.38, 0.12, 0.3, 9, 5); }
    m.color(C.plum).torus(0, 1.46, 0.9, 0.42, 0.09, 10, 4, Math.PI, TAU, 'y');
    if (!d) bowShape(m, 1.4, 1.9, -1.1, 0.95, C.sky, d);
  },
};
PROPS.isleturchin = {
  shadows: [shade(0.9, 0.8)], solids: [post(0, 0, 0.6, 0.7)],
  build(m, d, v) {
    if (d === 2) return;
    const col = [C.lilac, C.rose, C.sky][Math.floor(v * 3) % 3];
    blob(m, 0, 0.3, 0, 0.6, 0.45, 0.6, col, S(d, 10, 7, 5), S(d, 7, 5, 3));
    for (let k = 0; k < S(d, 10, 4, 0); k++) {
      const a = k * 2.4, h = 0.15 + (k % 4) * 0.22, r = Math.sqrt(1 - h * h * 0.6);
      m.color(mix(col, W, 0.55)).tube([[Math.cos(a) * r * 0.4, 0.3 + h * 0.4, Math.sin(a) * r * 0.4], [Math.cos(a) * r * 0.82, 0.3 + h * 0.75, Math.sin(a) * r * 0.82]], 0.06, 4, 0.015);
    }
  },
};

// ------------------------------------------------------------------ 4. Boing Isle: trampoline mushrooms, each higher than the last
const BOINGS = [[5.2, 2.2, 1.1, 1.9, C.rose], [0.4, -4.6, 3.4, 2.2, C.sky], [-5, -0.8, 6.2, 2.4, C.lilac], [-0.6, 3.6, 9.4, 2.5, C.peach]];
function toadstool(m, d, x, z, h, r, col, seed = 0) {
  const g = S(d, 20, 12, 7);
  m.color(CREAM).tube([[x, -0.4, z], [x + 0.15, h * 0.5, z], [x, h - 0.45, z]], r * 0.34, S(d, 9, 6, 4), r * 0.24);
  m.color(mix(col, CREAM, 0.6)).lathe(x, 0, z, [[h - 0.45, r * 0.25], [h - 0.6, r * 0.96]], g, { capB: false });
  m.set({ gloss: 0.6 }).color(col).lathe(x, 0, z, [[h - 0.62, r * 0.98], [h - 0.38, r * 1.08], [h - 0.1, r * 0.92], [h + 0.02, r * 0.55], [h + 0.05, 0.05]], g); m.set({ gloss: 0 });
  if (d < 2) for (let k = 0; k < S(d, 6, 4, 0); k++) { const a = k * 2.4 + seed; m.color(W, 0.45).ball(x + Math.cos(a) * r * 0.6, h - 0.02, z + Math.sin(a) * r * 0.6, r * 0.14, 0.08, r * 0.14, S(d, 8, 5, 4), 4); }
}
PROPS.isletmush = {
  shadows: BOINGS.map(([x, z, h, r]) => shade(r, h, x, z, 0.35)),
  solids: BOINGS.flatMap(([x, z, h, r]) => [{ x, z, r, y0: h - 0.6, y1: h, bounce: 1 }, ...(h > 2 ? [post(x, z, r * 0.3, h - 0.7)] : [])]),
  build(m, d) {
    BOINGS.forEach(([x, z, h, r, col], k) => toadstool(m, d, x, z, h, r, col, k));
    if (d < 2) for (const [k, [x, z, h]] of [[2.6, -1.4, 0.8], [-2.8, 4.2, 0.55], [4, 4.4, 0.7], [-3.4, -4.4, 0.6], [1.2, 0.6, 0.45]].entries()) toadstool(m, 1, x, z, h, h * 0.75, RAINBOW[(k * 2) % 6], k);
    posies(m, d, [[2, 0, 6], [-6.6, 0, 3.2], [6.6, 0, -2.6], [-2, 0, -7], [3.4, 0, -6.4]], 0.34);
  },
};

// ------------------------------------------------------------------ 5. Petal Volcano: a giant flower sleeps in the crater
const CRATER = CONE.rise - CONE.pit; // height of the crater floor above the beach plateau
const slopeAt = (q) => (q > CONE.foot ? 0 : q > CONE.rim ? CONE.rise * ((CONE.foot - q) / (CONE.foot - CONE.rim)) ** 1.15 : CONE.rise - CONE.pit) - CRATER;
function bigPetal(m, d, a, r0, r1, y0, y1, w, col) {
  const s = Math.sin(a), c = Math.cos(a), at = (t) => r0 + (r1 - r0) * t;
  m.color(col, 0.15).loft([[0, w * 0.45, 0.25], [0.4, w, 0.2], [0.78, w * 0.85, 0.16], [1, 0.06, 0.05]].map(([t, rx, rz]) => ({ p: [s * at(t), y0 + (y1 - y0) * Math.sin(t * Math.PI * 0.62) / 0.93, c * at(t)], rx, rz, col: mix(col, W, t * 0.35) })), S(d, 16, 11, 7));
}
PROPS.isletvolcano = { // origin = the crater floor
  shadows: [], solids: [{ x: 0, z: 0, r: 2.1, y0: 0, y1: 1.0, bounce: 1 }],
  build(m, d) {
    for (let k = 0; k < S(d, 10, 8, 6); k++) bigPetal(m, d, (k / S(d, 10, 8, 6)) * TAU, 1.4, 6.3, 0.35, 3.1, 1.5, k & 1 ? C.rose : C.blush);
    if (d < 2) for (let k = 0; k < 7; k++) bigPetal(m, d, (k / 7) * TAU + 0.4, 1.2, 3.7, 0.6, 2.0, 0.8, C.butter);
    blob(m, 0, 0.4, 0, 2.2, 0.65, 2.2, GOLD, S(d, 22, 14, 8), S(d, 9, 6, 4));
    if (d < 2) for (let k = 0; k < 18; k++) { const a = k * 2.4, r = Math.sqrt(k / 18) * 1.8; m.color(k & 1 ? C.peach : C.butter, 0.3).ball(Math.cos(a) * r, 1.05 - r * r * 0.07, Math.sin(a) * r, 0.17, 0.14, 0.17, S(d, 6, 5, 4), 4); }
    // streams of blossom tumbling down the sides
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU + 0.5, col = k & 1 ? C.rose : C.peach, n = S(d, 7, 4, 3);
      for (let q = 0; q < n * 2; q++) {
        const t = (q * 0.5 + 0.2) / n, r = CONE.rim + t * 8, wob = Math.sin(t * 7 + k * 2) * (0.3 + t) + (q & 1 ? 0.55 : -0.55) * (0.4 + t), x = Math.sin(a) * r + Math.cos(a) * wob, z = Math.cos(a) * r - Math.sin(a) * wob;
        m.set({ sparkle: 0.4 }); daisy(m, x, slopeAt(r) + 0.3 + (q % 3) * 0.04, z, (0.45 + t * 0.45 + (q % 3) * 0.1) * (7 / n) ** 0.45, q % 3 === 2 ? mix(col, W, 0.55) : col, 6, q * 1.7 + k, q % 4 ? null : GOLD, 0.74); m.set({ sparkle: 0 });
      }
    }
    // big blooms standing round the rim
    for (let k = 0; k < S(d, 12, 9, 6); k++) {
      const a = (k / S(d, 12, 9, 6)) * TAU + 0.15, x = Math.sin(a) * (CONE.rim + 0.5), z = Math.cos(a) * (CONE.rim + 0.5), y = slopeAt(CONE.rim + 0.5);
      if (d < 2) m.color(LEAF2).cyl(x, y - 0.5, z, 0.12, 1.3, 5);
      daisy(m, x, y + 0.85, z, 0.95, RAINBOW[k % 6], d ? 5 : 6, a, d < 2 ? GOLD : null);
    }
    // the tall heart of the flower, seen from across the sea
    m.color(hex('#FFF1B8'), 0.3).tube([[0, 0.6, 0], [0.3, 3, 0.1], [0, 5.6, 0], [0, 8, 0]], 0.42, S(d, 9, 6, 4), 0.2);
    m.color(GOLD, 0.8).ball(0, 8.6, 0, 1.0, 1.0, 1.0, S(d, 16, 12, 9), S(d, 11, 8, 6));
    if (d < 2) for (let k = 0; k < 5; k++) { // curling stamens round it
      const a = k * 1.256, s = Math.sin(a), c = Math.cos(a), h = 3.6 + (k % 2) * 1.2;
      m.color(C.butter, 0.3).tube([[s * 0.3, 0.8, c * 0.3], [s * 1.1, h * 0.65, c * 1.1], [s * 2.1, h, c * 2.1]], 0.13, 5, 0.08);
      m.color(k & 1 ? C.rose : C.peach, 0.5).ball(s * 2.15, h + 0.15, c * 2.15, 0.36, 0.36, 0.36, 8, 6);
    }
  },
};

// ------------------------------------------------------------------ 6. Sleepy Cat Rock
const CAT = hex('#CFC0EE'), CAT2 = hex('#E9E0FB'), CATEAR = hex('#FFB3CF');
PROPS.isletcat = {
  shadows: [shade(6, 4.4, 0, 0), shade(3, 4, 3.4, 3)],
  solids: [ // a stair of her own curves: tail, haunch, back, head
    { x: -4.4, z: 3.4, r: 1.1, y0: -2, y1: 0.55, platform: 1 }, { x: -4.9, z: 1.2, r: 1.2, y0: -2, y1: 1.1, platform: 1 },
    deck(-3, -0.8, 1.9, 2.1, 3), deck(0, -1.2, 2.8, 3.1, 4), post(3.3, 1.7, 2.2, 3.9), slabAt(1, 4, 1.9, 0.6, 0.55, -0.2),
  ],
  build(m, d) {
    const g = S(d, 26, 16, 9), r = S(d, 14, 10, 6);
    blob(m, -0.4, 1.35, -0.9, 4.6, 2.25, 3.4, CAT, g, r);                    // back
    blob(m, -3.0, 1.0, 0, 2.3, 1.75, 2.5, CAT, S(d, 20, 12, 8), r);           // haunch
    blob(m, 2.5, 1.2, 0.6, 2.2, 1.8, 2.3, CAT, S(d, 20, 12, 8), r);           // shoulders
    blob(m, 3.4, 2.15, 2.1, 2.1, 1.75, 1.85, CAT, g, r);                      // head, resting
    blob(m, 3.4, 1.55, 3.55, 1.05, 0.62, 0.55, CAT2, S(d, 14, 10, 6), S(d, 9, 7, 4)); // muzzle
    for (const s of [-1, 1]) {
      m.color(CAT).loft([{ p: [3.4 + s * 1.15, 3.3, 1.9], rx: 0.72, rz: 0.4 }, { p: [3.4 + s * 1.4, 4.2, 1.9], rx: 0.4, rz: 0.24 }, { p: [3.4 + s * 1.55, 4.85, 1.9], rx: 0.04, rz: 0.04 }], S(d, 10, 7, 5));
      m.color(CATEAR).loft([{ p: [3.4 + s * 1.17, 3.45, 2.16], rx: 0.45, rz: 0.2 }, { p: [3.4 + s * 1.42, 4.3, 2.08], rx: 0.2, rz: 0.1 }, { p: [3.4 + s * 1.5, 4.55, 2.05], rx: 0.02, rz: 0.02 }], S(d, 8, 6, 4));
      blob(m, 3.4 + s * 1.0, 0.35, 3.75, 0.7, 0.45, 1.0, CAT2, S(d, 12, 8, 6), S(d, 7, 5, 4));   // paws under her chin
    }
    // her tail, curled round the front
    m.color(CAT).tube([[-4.3, 0.9, -0.6], [-5.2, 0.65, 1.8], [-3.8, 0.55, 3.8], [-1.2, 0.5, 4.4], [1.0, 0.55, 4.3]], 0.85, S(d, 12, 8, 6), 0.55);
    blob(m, 1.1, 0.55, 4.3, 0.75, 0.6, 0.65, CAT2, S(d, 12, 8, 6), S(d, 8, 6, 4));
    if (d === 2) return;
    for (const s of [-1, 1]) { // shut eyes, rosy cheeks, whiskers
      m.color(C.plum).torus(3.4 + s * 0.85, 2.55, 3.88, 0.36, 0.08, S(d, 10, 7, 0), 4, Math.PI, TAU);
      m.color(C.blush).ball(3.4 + s * 1.35, 1.95, 3.55, 0.36, 0.22, 0.16, 8, 5);
      for (const k of [-1, 1]) m.color(W).tube([[3.4 + s * 0.5, 1.6 + k * 0.12, 4.02], [3.4 + s * 1.7, 1.55 + k * 0.32, 3.9], [3.4 + s * 2.3, 1.45 + k * 0.42, 3.6]], 0.035, 3, 0.012);
    }
    m.color(C.rose).ball(3.4, 1.9, 4.06, 0.24, 0.17, 0.14, 9, 6);
    m.color(C.plum).torus(3.18, 1.55, 4.06, 0.2, 0.045, 7, 4, Math.PI, TAU); m.color(C.plum).torus(3.62, 1.55, 4.06, 0.2, 0.045, 7, 4, Math.PI, TAU);
    if (!d) bowShape(m, 2.1, 3.55, 3.0, 0.95, C.rose, d);
    for (let k = 0; k < S(d, 9, 5, 0); k++) { const a = k * 2.4, r = Math.sqrt((k + 0.3) / 9), x = -0.6 + Math.cos(a) * r * 2.6, z = -1.0 + Math.sin(a) * r * 1.8, y = 1.35 + 2.25 * Math.sqrt(Math.max(0, 1 - ((x + 0.4) / 4.6) ** 2 - ((z + 0.9) / 3.4) ** 2)); daisy(m, x, y + 0.04, z, 0.42, k % 3 ? W : C.butter, 5, a, k % 3 ? GOLD : C.peach); }
    posies(m, d, [[-6, 0, -2.4], [5.8, 0, -1.6], [-1.4, 0, -5.4], [2.4, 0, -5]], 0.36);
  },
};

// ------------------------------------------------------------------ 7. Teacup Isle: climb the biscuits and paddle in the tea
const BISCUITS = Array.from({ length: 5 }, (_, k) => { const a = -1.5 + k * 0.42; return [Math.sin(a) * 4.7, Math.cos(a) * 4.7, 0.55 * (k + 1)]; });
PROPS.isletteacup = {
  shadows: [shade(5.4, 4, 0, 0, 0.5)],
  solids: [
    { x: 0, z: 0, r: 3.85, y0: -2, y1: 2.75, platform: 1 },
    ...BISCUITS.map(([x, z, h]) => ({ x, z, r: 1.15, y0: -2, y1: h, platform: 1 })), // they lean on the cup: no crack to drop into
    deck(0, 0, 5.8, 0.4),
  ],
  build(m, d) {
    const g = S(d, 34, 20, 11), china = hex('#FFF1F7');
    m.color(C.sky).lathe(0, -0.3, 0, [[0, 5.2], [0.55, 6.2], [0.75, 6.3, mix(C.sky, W, 0.5)], [0.72, 5.9], [0.66, 3.2]], g);
    if (d < 2) m.color(GOLD, 0.2).torus(0, 0.45, 0, 6.28, 0.09, g, 4, 0, TAU, 'y');
    m.set({ gloss: 0.9 }).color(china).lathe(0, 0, 0, [[0.4, 2.3], [0.9, 3.15], [2.0, 4.0], [3.3, 4.35], [3.55, 4.45], [3.62, 4.2], [3.3, 3.95], [2.5, 3.72]], g, { capB: false });
    m.set({ gloss: 1 }).color(china).torus(-4.55, 2.0, 0, 1.3, 0.34, S(d, 20, 12, 8), S(d, 8, 6, 4), Math.PI * 0.5, Math.PI * 1.5, 'z'); m.set({ gloss: 0 });
    m.color(GOLD, 0.25).torus(0, 3.6, 0, 4.33, 0.13, g, S(d, 6, 4, 3), 0, TAU, 'y');
    m.set({ gloss: 1, sparkle: 0.7 }).color(hex('#F4A9A0'), 0.12).lathe(0, 0, 0, [[2.68, 3.82], [2.75, 0.05]], g); m.set({ gloss: 0, sparkle: 0 });
    for (let k = 0; k < S(d, 8, 6, 4); k++) { const a = (k / S(d, 8, 6, 4)) * TAU, col = k & 1 ? C.rose : C.sky; m.push(0, 0, 0, a); heart3(m, 0, 2.05, 4.02, 0.55, 0.28, col, S(d, 18, 12, 8)); m.pop(); }
    BISCUITS.forEach(([x, z, h], k) => { // a stack of macarons for every step
      const n = k + 1, each = (h + 0.1) / n;
      for (let q = 0; q < S(d, n, 1, 1); q++) {
        const col = [C.rose, C.butter, C.mint, C.lilac, C.peach][(q + k) % 5], y = d ? -0.1 : -0.1 + q * each, t = d ? h + 0.1 : each;
        m.color(col).lathe(x, y, z, [[0, 0.7], [t * 0.16, 0.95], [t * 0.38, 0.92], [t * 0.4, 0.78, CREAM], [t * 0.62, 0.78, CREAM], [t * 0.64, 0.92], [t * 0.86, 0.95], [t, 0.7], [t, 0.05]], S(d, 14, 9, 6));
      }
    });
    // a spoon leaning in, two sugar lumps and lazy steam
    m.set({ gloss: 1 }).color(GOLD, 0.2).tube([[1.2, 2.7, -1], [2.6, 4.1, -2.1], [3.9, 6.2, -3.1]], 0.2, S(d, 8, 6, 4), 0.14); blob(m, 4.05, 6.55, -3.22, 0.42, 0.6, 0.22, GOLD, S(d, 10, 7, 5), S(d, 7, 5, 3)); m.set({ gloss: 0 });
    for (const [x, z, a] of [[5.2, 1.6, 0.4], [5.0, -1.9, 1.1]]) { m.push(x, 0.42, z, a); m.color(W, 0.1); rbox(m, 0, 0, 0, 0.9, 0.9, 0.9, { seg: S(d, 12, 8, 6), bevel: 0.2 }); m.pop(); }
    if (d < 2) for (const [x, z, h, ph] of [[-1.6, -0.6, 3.6, 0], [0.1, -1.6, 4.6, 2], [-0.3, 0.9, 3.0, 4]]) { // three curls of steam
      const n = S(d, 7, 4, 0), pts = Array.from({ length: n }, (_, k) => { const t = k / (n - 1); return [x + Math.sin(t * 5 + ph) * 0.55 * t, 3.3 + t * h, z + Math.cos(t * 4 + ph) * 0.3 * t]; });
      m.color(W, 0.7); ribbon(m, pts, pts.map((_, k) => 0.04 + Math.sin((k / (n - 1)) * Math.PI) * 0.22), W, mix(W, C.blush, 0.25), 1.3);
    }
    m.color(W);
  },
};

// ------------------------------------------------------------------ 8. Chiming Stones (they ring: src/game/small.js)
export const CHIMES = Array.from({ length: 7 }, (_, k) => { const a = (k / 7) * TAU + 0.45; return [Math.sin(a) * 6.4, Math.cos(a) * 6.4]; });
PROPS.isletstones = {
  shadows: CHIMES.map(([x, z]) => shade(1.1, 3, x, z)),
  solids: [...CHIMES.map(([x, z]) => post(x, z, 0.75, 3)), { x: 0, z: 0, r: 2.6, y0: -2, y1: 0.5, platform: 1 }, ...[-1, 1].map((s) => post(s * 3.4, -8.2, 0.6, 5))],
  build(m, d) {
    CHIMES.forEach(([x, z], k) => {
      const h = 2.6 + (k % 3) * 0.55, col = STONE[k % 3], glow = RAINBOW[k % 6];
      m.push(x, 0, z, Math.atan2(-x, -z));
      m.color(col); rbox(m, 0, -0.5, 0, 1.45, h + 0.5, 0.72, { seg: S(d, 20, 12, 8), bevel: 0.34, pow: 3.2, taper: 0.82 });
      m.color(glow, 0.95); if (d < 2) if (k & 1) heart3(m, 0, h * 0.62, 0.34, 0.33, 0.14, glow, S(d, 16, 10, 7)); else star3(m, 0, h * 0.62, 0.34, 0.38, 0.14, glow, S(d, 20, 10, 10));
      if (d < 2) blob(m, 0.1, h + 0.02, 0, 0.55, 0.16, 0.34, hex('#A6EBC0'), S(d, 8, 6, 4), 4);
      m.pop();
    });
    m.color(STONE[2]).lathe(0, -0.3, 0, [[0, 2.9], [0.65, 2.7], [0.8, 2.45], [0.81, 0.05]], S(d, 28, 18, 10));
    m.set({ sparkle: 0.6 }).color(C.butter, 0.7); daisy(m, 0, 0.52, 0, 1.7, C.butter, 5, -Math.PI / 2, null); m.set({ sparkle: 0 });
    m.color(C.butter, 0.8).torus(0, 0.52, 0, 1.95, 0.07, S(d, 28, 18, 10), 4, 0, TAU, 'y');
    // the moon gate behind, tall enough to steer by
    for (const s of [-1, 1]) boulder(m, s * 3.4, -0.4, -8.2, [[0, 0.95], [2.4, 0.7], [4.8, 0.62], [5.4, 0.35]], S(d, 12, 8, 6), STONE[1], s + 2);
    m.color(STONE[2]).torus(0, 4.8, -8.2, 3.4, 0.55, S(d, 24, 16, 10), S(d, 8, 6, 4), 0, Math.PI, 'z');
    m.set({ gloss: 1 }).color(GOLD, 0.7); star3(m, 0, 9.5, -8.2, 1.0, 0.45, GOLD, S(d, 20, 10, 10)); m.set({ gloss: 0 });
    posies(m, d, [[9.4, 0, 1], [-9.2, 0, 2], [3, 0, 9], [-4, 0, 8.6]], 0.34);
  },
};

// ------------------------------------------------------------------ 9. Thimblewood: a forest your own size
const LITTLE = [[-9, -3, 3.8], [-6.2, -8.2, 2.9], [-0.6, -10.2, 4.0], [5.8, -8.8, 3.1], [10, -3.4, 2.6], [10, 3.6, 3.9], [-9.4, 4.4, 3.1], [-5.4, 8.6, 3.4], [-5, -4.2, 1.8], [5.4, -3.6, 1.6], [6.4, 4.4, 2.0], [-6.4, 1.6, 1.5]];
PROPS.isletforest = {
  shadows: [...LITTLE.filter((t) => t[2] > 2).map(([x, z, h]) => shade(h * 0.4, h, x, z)), shade(2.4, 9, 0, -3)],
  solids: [...LITTLE.filter((t) => t[2] > 2).map(([x, z, h]) => post(x, z, 0.2 + h * 0.04, h * 0.6)), post(0, -3, 1.75, 4)],
  build(m, d) {
    const hues = ['#8FE3A8', '#FFA2C8', '#7FDCC0', '#C9A8FF', '#FFC3A3', '#A6E88F'].map(hex);
    LITTLE.forEach(([x, z, h], k) => {
      if (d === 2 && h < 2.5) return;
      if (k % 3 === 2) { // a little pine
        m.color(BARK).cyl(x, -0.3, z, h * 0.07, h * 0.35, S(d, 5, 4, 4));
        for (let q = 0; q < S(d, 3, 2, 1); q++) { const t = q / S(d, 3, 2, 1), r = h * 0.3 * (1 - t * 0.6); m.color(hex('#8ACFD9')).lathe(x, h * 0.2 + t * h * 0.55, z, [[0, r * 0.5, hex('#6FB8C8')], [h * 0.04, r, hex('#8ACFD9')], [h * 0.18, r * 0.55, hex('#BDE6EC')], [h * 0.42, 0.02, W]], S(d, 10, 7, 5), { capB: false }); }
      } else puffTree(m, d, x, 0, z, h, hues[k % 6]);
    });
    // the Great Stump: a house with a round door and lit windows, and the tallest tree of the wood growing out of its roof
    const g = S(d, 22, 14, 9);
    m.color(hex('#C9909A')).lathe(0, -0.4, -3, [[0, 2.3], [0.7, 1.9], [3.0, 1.65], [3.4, 1.9]], g, { capB: false });
    m.color(PLANK).lathe(0, 0, -3, [[3.0, 1.9], [3.05, 0.05]], g);
    m.color(C.rose).lathe(0, 0, -3, [[3.0, 2.45], [3.35, 2.25], [4.4, 1.3], [5.1, 0.05]], g, { capB: false });
    puffTree(m, d, 0.2, 3.6, -3.4, 7.2, hex('#FFB0CF'));
    if (d < 2) {
      m.push(0, 0, -3); m.color(CREAM).torus(0, 0.95, 1.76, 0.75, 0.16, S(d, 14, 9, 6), 5, 0, Math.PI, 'z'); m.color(C.lilac); rbox(m, 0, -0.1, 1.72, 1.35, 1.6, 0.22, { seg: S(d, 16, 10, 6), bevel: 0.5 }); m.color(GOLD, 0.4).ball(0.3, 0.8, 1.9, 0.09, 0.09, 0.09, 6, 4);
      for (const a of [-1.05, 1.05]) { m.push(0, 0, 0, a); windowPane(m, 0, 1.75, 1.72, 0.62, 0.8, d); m.pop(); } m.pop();
      for (let k = 0; k < S(d, 6, 3, 0); k++) toadstool(m, 1, Math.cos(k * 1.9) * (3.4 + (k % 3)), Math.sin(k * 1.9) * 2 + 1.6 + (k % 2) * 2, 0.45 + (k % 3) * 0.12, 0.32, RAINBOW[(k * 5) % 6], k);
      for (let k = 0; k < S(d, 6, 4, 0); k++) { const z = -0.6 + k * 2.0; m.color(CREAM).lathe(Math.sin(k * 0.9) * 0.9, 0.0, z, [[0.02, 0.62], [0.09, 0.5], [0.1, 0.05]], S(d, 10, 7, 5)); }
      posies(m, d, [[-3.6, 0, 4.4], [3.4, 0, 4.8], [-3, 0, -7], [3.8, 0, -6.4], [8, 0, -1]], 0.3);
    }
  },
};

// ------------------------------------------------------------------ 10. Peppermint Light: a candy lighthouse on a rock you can climb
const CRAG = Array.from({ length: 6 }, (_, k) => { const a = -0.9 + k * 0.62; return [Math.sin(a) * 4.4, Math.cos(a) * 4.4, 0.55 * (k + 1)]; });
PROPS.isletlight = {
  lamp: 11.6, shadows: [shade(3.2, 13, 0, 0, 0.5)],
  solids: [{ x: 0, z: 0, r: 3.5, y0: -2, y1: 3.3, platform: 1 }, ...CRAG.map(([x, z, h]) => ({ x, z, r: 1.5, y0: -2, y1: h, platform: 1 })), post(0, 0, 1.55, 12)],
  build(m, d) {
    const g = S(d, 22, 14, 9);
    boulder(m, 0, -0.5, 0, [[0, 4.3], [1.2, 4.0], [3.0, 3.7, mix(ROCK, W, 0.3)], [3.8, 3.4, hex('#A6EBC0')]], g, ROCK, 1, 0.07);
    CRAG.forEach(([x, z, h], k) => boulder(m, x, -0.5, z, [[0, 1.6], [h * 0.6 + 0.2, 1.48], [h + 0.3, 1.4, mix(STONE[k % 3], W, 0.15)], [h + 0.5, 1.15, hex('#D9C8F2')], [h + 0.52, 0.05, hex('#C9EBD8')]], S(d, 12, 8, 6), STONE[k % 3], k * 2, 0.08));
    for (let k = 0; k < 6; k++) { const r0 = 1.55 - k * 0.11; m.color(k & 1 ? C.rose : W).lathe(0, 3.3 + k * 1.15, 0, [[0, r0], [1.15, r0 - 0.11]], g, { capB: k === 5 }); }
    m.color(CREAM).lathe(0, 10.15, 0, [[0, 0.95], [0.25, 1.75], [0.45, 1.75], [0.47, 0.9]], g);
    if (d < 2) { for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; m.color(W).cyl(Math.sin(a) * 1.6, 10.6, Math.cos(a) * 1.6, 0.07, 0.6, 4); } m.color(C.rose).torus(0, 11.2, 0, 1.6, 0.08, g, 4, 0, TAU, 'y'); }
    m.color(hex('#FFF1B0'), 1).cyl(0, 10.6, 0, 0.85, 1.55, g);
    m.color(C.rose).lathe(0, 12.15, 0, [[0, 1.45], [0.35, 1.25], [1.1, 0.6], [1.6, 0.04]], g, { capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.5).ball(0, 13.9, 0, 0.3, 0.3, 0.3, S(d, 10, 7, 5), S(d, 7, 5, 4)); m.set({ gloss: 0 });
    if (d < 2) { m.push(0, 3.3, 0); windowPane(m, 0, 2.6, 1.4, 0.7, 1.0, d); windowPane(m, 0, 4.8, 1.2, 0.6, 0.9, d); m.color(CREAM); rbox(m, 0, -0.05, 1.45, 1.1, 1.55, 0.3, { seg: 12, bevel: 0.45 }); m.color(C.sky); rbox(m, 0, -0.02, 1.53, 0.82, 1.32, 0.28, { seg: 12, bevel: 0.35 }); m.pop(); }
    for (let k = 0; k < S(d, 7, 5, 3); k++) { const a = 2.2 + k * 0.6; boulder(m, Math.sin(a) * (5.2 + (k % 2)), -0.6, Math.cos(a) * (5.2 + (k % 2)), [[0, 1.3], [0.9, 1.0], [1.5, 0.4]], S(d, 10, 7, 5), STONE[(k + 1) % 3], k); }
    posies(m, d, [[-2.6, 3.3, -0.6], [2.4, 3.3, -1.6], [0.4, 3.3, -2.7]], 0.34);
  },
};

// ------------------------------------------------------------------ 11. Keyhole Arch: sail through underneath, or land on top
export const ARCH = { gap: 11, top: 11.4 };
PROPS.isletarch = {
  shadows: [shade(3.2, 9, -ARCH.gap, 0), shade(3.2, 9, ARCH.gap, 0)],
  solids: [post(-ARCH.gap, 0, 2.3, 8), post(ARCH.gap, 0, 2.3, 8), slabAt(0, 0, 4.4, 2.1, ARCH.top, 0, ARCH.top - 1.2),
    ...[-1, 1].flatMap((s) => [slabAt(s * 6.1, 0, 1.7, 1.9, 10.2, 0, 8.8), slabAt(s * 9, 0, 1.3, 1.9, 8.4, 0, 6.6)])],
  build(m, d) {
    const G = ARCH.gap, g = S(d, 16, 11, 7), n = S(d, 16, 10, 6);
    for (const s of [-1, 1]) {
      boulder(m, s * G, -0.6, 0, [[0, 3.6], [1.6, 2.6], [2.6, 2.55, STONE[2]], [3.0, 2.35, STONE[1]], [5, 2.2, mix(ROCK, W, 0.2)], [5.4, 2.4, STONE[2]], [5.9, 2.25, STONE[1]], [8, 2.5], [8.8, 1.6]], g, ROCK, s * 3, 0.055);
      if (!d) for (const q of [-1, 1]) { // ivy winding up, with blossom on it
        const at = (t) => { const a = q * (0.5 + t * 2.2) + (s > 0 ? Math.PI : 0), r = 3.4 - Math.min(1, t * 2.4) * 0.9; return [s * G + Math.sin(a) * r, 0.2 + t * 7.4, Math.cos(a) * r]; };
        m.color(LEAF2).tube([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.2, S(d, 5, 4, 3), 0.09);
        for (let k = 1; k < S(d, 7, 4, 0); k++) { const [x, y, z] = at(k / S(d, 7, 4, 0)); blob(m, x, y, z, 0.42, 0.3, 0.42, k & 1 ? LEAF : LEAF2, 6, 4); blob(m, x + (x - s * G) * 0.14, y + 0.2, z * 1.14, 0.24, 0.22, 0.24, RAINBOW[(k * 2 + q + 1) % 6], 6, 4); }
      }
    }
    // the span
    const path = Array.from({ length: n + 1 }, (_, k) => { const a = Math.PI * (1 - k / n), c = Math.cos(a), s = Math.sin(a); return { p: [c * G, 6 + s * 4.1, 0], rx: 1.45 + Math.abs(c) * 0.75, rz: 2.0, col: mix(ROCK, STONE[2], s) }; });
    m.color(ROCK).loft(path, S(d, 14, 10, 6));
    full(m, () => { m.color(hex('#A6EBC0')); rbox(m, 0, ARCH.top - 0.55, 0, 9, 0.55, 4.3, { seg: S(d, 26, 18, 12), bevel: 0.3, pow: 3 }); });
    if (d < 2) for (let k = 0; k < S(d, 14, 8, 0); k++) { const a = (k / S(d, 14, 8, 0)) * TAU; blob(m, Math.cos(a) * 4.2, ARCH.top - 0.4, Math.sin(a) * 2.0, 0.8, 0.45, 0.7, k & 1 ? LEAF : hex('#A6EBC0'), S(d, 8, 6, 4), 4); }
    for (const s of [-1, 1]) { blob(m, s * 6.2, 9.85, 0, 2.3, 0.5, 2.15, hex('#A6EBC0'), g, S(d, 7, 5, 4)); blob(m, s * 9.2, 8.2, 0, 2.0, 0.45, 2.1, hex('#A6EBC0'), g, S(d, 7, 5, 4)); }
    puffTree(m, d, -3.4, ARCH.top, -0.8, 3.6, hex('#FFA2C8')); puffTree(m, d, 3.6, ARCH.top, -0.9, 2.8, hex('#C9A8FF'));
    // a rainbow keyhole hanging under the middle
    m.color(GOLD, 0.6).torus(0, 7.3, 0, 1.3, 0.22, S(d, 24, 14, 9), S(d, 6, 5, 4));
    m.color(W).tube([[0, 8.6, 0], [0, 9.6, 0]], 0.07, 4);
    m.color(C.rose, 0.7); heart3(m, 0, 7.3, 0, 0.75, 0.35, C.rose, S(d, 24, 14, 10));
    if (d < 2) for (let k = 0; k < 16; k++) { // flowers trailing from the span
      const t = (k + 0.5) / 16, a = Math.PI * (1 - t), x = Math.cos(a) * G * 0.93, y = 6 + Math.sin(a) * 4.1 - 1.3, len = 0.7 + (k * 7 % 5) * 0.32, z = k & 1 ? 1.7 : -1.7;
      ribbon(m, [[x, y + 0.8, z], [x + 0.14, y - len * 0.5, z], [x, y - len, z]], [0.1, 0.13, 0.04], LEAF2, LEAF, 0.8);
      m.set({ sway: 0.5 }); blob(m, x, y - len - 0.12, z, 0.3, 0.3, 0.3, RAINBOW[k % 6], 7, 5); blob(m, x + 0.16, y - len * 0.45, z + Math.sign(z) * 0.08, 0.2, 0.2, 0.2, RAINBOW[(k + 3) % 6], 6, 4); m.set({ sway: 0 });
    }
    posies(m, d, [[-G - 0.4, 2.4, 2.9], [G + 0.4, 2.4, 2.9], [0, ARCH.top, 1.4], [1.8, ARCH.top, 1], [-1.4, ARCH.top, 1.3]], 0.34);
  },
};

// ------------------------------------------------------------------ 12. Rainbow Twins: two little hills and a bow you can run over
export const TWIN = { gap: 12.5, end: 10, rise: 4.4 };
const bowY = (x) => TWIN.rise * Math.max(0, 1 - (x / TWIN.end) ** 2);
const BOW_STEPS = Array.from({ length: 36 }, (_, k) => { const x = -TWIN.end + (k + 0.5) * (TWIN.end / 18), top = bowY(x) + 0.25; return slabAt(x, 0, TWIN.end / 36 + 0.05, 1.9, top, 0, top - 0.5); });
PROPS.islettwins = {
  shadows: [shade(2.2, 3, 0, 0, 0.35), shade(2.4, 6, -TWIN.gap - 2.4, -2.4), shade(2.4, 6, TWIN.gap + 2.4, -2.4)],
  solids: [...BOW_STEPS, ...[-1, 1].map((s) => post(s * (TWIN.gap + 2.4), -2.4, 0.35, 3))],
  build(m, d) {
    const n = S(d, 18, 10, 6);
    for (const [k, col] of RAINBOW.entries()) {
      const z = -1.8 + k * 0.6 + 0.3;
      for (let q = 0; q < n; q++) {
        const x0 = -TWIN.end + (q / n) * TWIN.end * 2, x1 = -TWIN.end + ((q + 1) / n) * TWIN.end * 2, y0 = bowY(x0) + 0.25, y1 = bowY(x1) + 0.25;
        m.color(col, 0.2).quad([x0, y0, z + 0.3], [x1, y1, z + 0.3], [x1, y1, z - 0.3], [x0, y0, z - 0.3]);
        m.color(mix(col, W, 0.25)).quad([x0, y0 - 0.45, z - 0.3], [x1, y1 - 0.45, z - 0.3], [x1, y1 - 0.45, z + 0.3], [x0, y0 - 0.45, z + 0.3]);
      }
    }
    for (const s of [-1, 1]) {
      const pts = Array.from({ length: n + 1 }, (_, q) => { const x = -TWIN.end + (q / n) * TWIN.end * 2; return [x, bowY(x) + 0.08, s * 1.9]; });
      m.color(W).tube(pts, 0.24, S(d, 7, 5, 4));
      if (d < 2) { m.color(GOLD, 0.2).tube(pts.map(([x, y, z]) => [x, y + 1.0, z]).filter((_, q) => q % 2 === 0 || q === n), 0.09, 5); for (let q = 0; q <= n; q += S(d, 6, 10, 9)) { m.color(W).cyl(pts[q][0], pts[q][1], pts[q][2], 0.08, 1.0, 4); m.color(RAINBOW[q % 6]).ball(pts[q][0], pts[q][1] + 1.12, pts[q][2], 0.18, 0.18, 0.18, S(d, 8, 6, 4), 4); } }
    }
    for (const s of [-1, 1]) { // a tree and a pot of gold on each side
      puffTree(m, d, s * (TWIN.gap + 2.4), 0, -2.4, s < 0 ? 5.8 : 4.8, s < 0 ? hex('#FFC3A3') : hex('#8FE3C8'));
      const x = s * (TWIN.gap + 0.6), z = 3.4, g = S(d, 16, 10, 7);
      m.color(C.lilac).lathe(x, -0.1, z, [[0, 0.5], [0.3, 0.95], [0.85, 0.9], [1.0, 0.68], [1.14, 0.78], [1.15, 0.6]], g, { capB: false });
      m.color(GOLD, 0.45); blob(m, x, 1.08, z, 0.64, 0.25, 0.64, GOLD, g, S(d, 6, 4, 3));
      if (d < 2) for (let k = 0; k < 7; k++) { m.color(GOLD, 0.5).ball(x + Math.cos(k * 2.3) * 0.4, 1.28 + (k % 2) * 0.1, z + Math.sin(k * 2.3) * 0.4, 0.17, 0.07, 0.17, 7, 4); }
      posies(m, d, [[s * (TWIN.gap - 0.6), 0, -4.4], [s * (TWIN.gap + 4), 0, 1.4]], 0.36);
    }
  },
};

// ------------------------------------------------------------------ 13. Swingpalm Cay
function frond(m, d, x, y, z, a, len, col) {
  const cx = Math.cos(a), cz = Math.sin(a), pts = [[0, 0], [0.3, 0.22], [0.66, 0.16], [1, -0.26]].map(([t, h]) => [x + cx * t * len, y + h * len * 0.75, z + cz * t * len]);
  ribbon(m, d ? [pts[0], pts[2], pts[3]] : pts, d ? [0.25, len * 0.2, 0.04] : [0.15, len * 0.2, len * 0.17, 0.03], col, mix(col, C.butter, 0.45), 0.8, 0.5);
}
function palm(m, d, path, r, crown, len) {
  m.color(hex('#D9A98C')).tube(path, r, S(d, 10, 7, 5), r * 0.6);
  if (d === 0) for (let k = 1; k < 8; k++) { const t = k / 8 * (path.length - 1), i = Math.floor(t), f = t - i, p = path[i].map((v, q) => v + (path[i + 1][q] - v) * f); m.color(hex('#C08A78')).torus(p[0], p[1], p[2], r * (1 - 0.4 * k / 8), 0.06, 10, 4, 0, TAU, 'y'); }
  const [x, y, z] = path[path.length - 1], n = S(d, 9, 7, 5);
  for (let k = 0; k < n; k++) frond(m, d, x, y, z, (k / n) * TAU, len * (k & 1 ? 0.85 : 1), k & 1 ? hex('#5FD3A5') : hex('#86E3A8'));
  if (d < 2) for (let k = 0; k < 3; k++) blob(m, x + Math.cos(k * 2.1) * 0.35, y - 0.25, z + Math.sin(k * 2.1) * 0.35, 0.33, 0.33, 0.33, hex('#FF9CC6'), S(d, 9, 6, 4), S(d, 6, 4, 3));
}
PROPS.isletswing = {
  shadows: [shade(3.4, 9, 2.4, 0, 0.35)], solids: [post(-2.2, 0, 0.55, 5), { x: 2.2, z: 0.3, r: 0.75, y0: -1, y1: 0.55 }],
  build(m, d) {
    palm(m, d, [[-2.2, -0.5, 0], [-2.0, 3.0, 0], [-0.9, 5.8, 0], [1.1, 7.8, 0], [3.2, 8.6, 0]], 0.55, 1, 4.4);
    palm(m, d, [[-3.4, -0.5, -1.6], [-4.2, 2.4, -2.2], [-5, 4.4, -2.8]], 0.32, 1, 2.8);
    // the swing: two ribbons and a plank that rocks in the breeze
    m.set({ sway: 0.9 });
    for (const s of [-1, 1]) m.color(C.cream).tube([[2.2 + s * 0.65, 7.9, 0.3], [2.2 + s * 0.65, 1.15, 0.3]], 0.05, 4);
    m.color(C.rose); rbox(m, 2.2, 0.9, 0.3, 1.8, 0.22, 0.75, { seg: S(d, 14, 9, 6), bevel: 0.09 });
    if (!d) { bowShape(m, 1.55, 2.2, 0.42, 0.4, C.butter, d); bowShape(m, 2.85, 2.2, 0.42, 0.4, C.sky, d); } if (d < 2) { heart3(m, 2.2, 1.0, 0.7, 0.25, 0.12, C.blush, 12); }
    m.set({ sway: 0 });
    posies(m, d, [[-3.6, 0, 1.6], [-0.6, 0, 2.8], [4.2, 0, -1.4], [0.6, 0, -2.6]], 0.36);
  },
};

// ------------------------------------------------------------------ 14. Glimmer Geode
function crystal(m, d, x, y, z, h, r, lean, a, col) {
  const dx = Math.sin(a) * lean, dz = Math.cos(a) * lean;
  m.set({ gloss: 1, sparkle: 1 }).color(col, 0.45).loft([{ p: [x, y - 0.4, z], rx: r * 0.8 }, { p: [x + dx * h * 0.72, y + h * 0.72, z + dz * h * 0.72], rx: r, col: mix(col, W, 0.2) }, { p: [x + dx * h, y + h, z + dz * h], rx: 0.03, col: W }], S(d, 6, 6, 4)); m.set({ gloss: 0, sparkle: 0 });
}
PROPS.isletgeode = {
  lamp: 2.6, shadows: [shade(4.8, 4, 0, -2)],
  solids: [post(0, -2.4, 2.9, 8), ...[[-4.4, -1.2], [-3.2, -4], [0, -5], [3.2, -4], [4.4, -1.2]].map(([x, z]) => post(x, z, 1.8, 3.6))],
  build(m, d) {
    const g = S(d, 14, 9, 6);
    for (const [k, [x, z, h]] of [[-4.4, -1.2, 2.8], [-3.2, -4, 4.4], [0, -5, 5.2], [3.2, -4, 4.2], [4.4, -1.2, 2.6]].entries()) {
      boulder(m, x, -0.5, z, [[0, 2.0], [h * 0.5, 1.85], [h * 0.86, 1.4, mix(STONE[k % 3], W, 0.25)], [h + 0.45, 0.75], [h + 0.75, 0.05, mix(STONE[k % 3], W, 0.5)]], g, STONE[k % 3], k * 3, 0.16);
      const inx = -x * 0.2, inz = -(z + 1) * 0.2; // crystals lining the inside of the cracked stone
      for (let q = 0; q < S(d, 4, 2, 0); q++) crystal(m, d, x + inx + (q - 1.5) * 0.5, 0.2 + (q & 1) * 0.5 * h * 0.4, z + inz + 0.3, 1.1 + (q % 3) * 0.4, 0.28, 0.5, Math.atan2(inx, inz) + (q - 1.5) * 0.4, [C.lilac, C.sky, C.blush][q % 3]);
    }
    crystal(m, d, 0, 0, -1.6, 9, 1.0, 0.02, 0, hex('#B9A6FF'));
    for (let k = 0; k < S(d, 7, 6, 3); k++) { const a = k * 0.9, r = 1.25 + (k % 2) * 0.5; crystal(m, d, Math.cos(a) * r, 0, -1.6 + Math.sin(a) * r, 2.2 + (k % 3), 0.42, 0.35, Math.atan2(Math.cos(a), Math.sin(a)), [C.lilac, hex('#A9E4FF'), C.blush][k % 3]); }
    if (d < 2) { for (let k = 0; k < S(d, 12, 7, 0); k++) { const a = -1.6 + k * 0.28; crystal(m, 1, Math.sin(a) * 6.2, 0, Math.cos(a) * 6.2 - 1.6, 0.55 + (k % 3) * 0.25, 0.16, 0.25, a, [C.sky, C.lilac, C.rose][k % 3]); } }
    m.set({ sparkle: 1 }).color(hex('#D9CBFF'), 0.35).lathe(0, 0, -1, [[0.04, 3.4], [0.06, 0.05]], S(d, 24, 14, 9)); m.set({ sparkle: 0 });
  },
};

// ------------------------------------------------------------------ 15. Message Beach: a giant bottle washed up, and a map that says where to stand
PROPS.isletbottle = {
  shadows: [shade(2.6, 3, -1, -1.6)],
  solids: [slabAt(-1.4, -1.8, 3.4, 1.7, 2.6, 0, -2), slabAt(2.9, -1.8, 1.0, 0.7, 1.5)],
  build(m, d) {
    const glass = hex('#A8EAD9'), seg = S(d, 22, 14, 9);
    m.set({ gloss: 1, sparkle: 0.5 }).color(glass, 0.12).loft([[-4.9, 1.2, 0.25], [-4.6, 1.3, 1.45], [-3.9, 1.35, 1.75], [0.6, 1.35, 1.75], [1.6, 1.3, 1.25], [2.3, 1.25, 0.7], [3.6, 1.25, 0.66], [3.75, 1.25, 0.82], [3.95, 1.25, 0.78]].map(([x, y, r], k) => ({ p: [x, y, -1.8], rx: r, col: k > 6 ? mix(glass, W, 0.4) : glass })), seg, { capB: false });
    m.set({ gloss: 0, sparkle: 0 });
    // glints on the glass and the letter poking out of the neck
    m.color(W, 0.6).tube([[-3.6, 2.6, -0.62], [-1, 2.75, -0.45], [0.4, 2.62, -0.58]], 0.09, 5);
    m.color(CREAM, 0.15).tube([[2.9, 1.25, -1.8], [5.0, 1.55, -1.7]], 0.42, S(d, 12, 8, 6), 0.45);
    m.color(C.rose).torus(4.3, 1.45, -1.73, 0.47, 0.11, S(d, 14, 9, 6), 5, 0, TAU, 'x');
    blob(m, 5.4, 0.35, 0.6, 0.55, 0.45, 0.55, hex('#D9A98C'), S(d, 12, 8, 6), S(d, 8, 6, 4));
    // the unrolled map
    m.push(-0.8, 0, 2.7, 0.12); m.color(CREAM, 0.1); rbox(m, 0, -0.05, 0, 4.6, 0.12, 3.0, { seg: S(d, 16, 10, 8), bevel: 0.05, pow: 9 });
    if (d < 2) {
      m.color(C.rose, 0.3); for (const [x, z] of [[-1.5, 0.7], [-0.9, 0.3], [-0.2, 0.45], [0.35, 0.0], [0.8, -0.45]]) m.ball(x, 0.09, z, 0.13, 0.03, 0.13, 7, 4);
      m.tube([[1.15, 0.1, -0.95], [1.85, 0.1, -0.35]], 0.09, 5); m.tube([[1.85, 0.1, -0.95], [1.15, 0.1, -0.35]], 0.09, 5);
      m.color(C.lilac).torus(-1.6, 0.09, -0.6, 0.45, 0.06, 12, 4, 0, TAU, 'y'); daisy(m, -1.6, 0.06, -0.6, 0.3, C.sky, 5, 0);
      m.color(GOLD, 0.4); daisy(m, 0.1, 0.09, -0.9, 0.4, GOLD, 5, -Math.PI / 2, null);
    }
    m.pop();
    if (d === 2) return;
    starfish(m, d, -5.6, 0, 1.6, 0.7, C.peach, 0.3); starfish(m, d, 4.6, 0, 2.8, 0.45, C.lilac, 1);
    for (let k = 0; k < S(d, 6, 3, 0); k++) { m.set({ gloss: 0.8 }); blob(m, -5 + k * 1.9, 0.08, 4.9 - (k % 2), 0.26, 0.18, 0.34, CORAL[k % 5], S(d, 8, 6, 4), 4); m.set({ gloss: 0 }); }
  },
};

// ------------------------------------------------------------------ 16. Paper Boat Cove: a folded boat as big as a house
PROPS.isletpaper = {
  shadows: [shade(5, 5, 0, 0, 0.4)],
  solids: [deck(0, 0, 2.9, 1.15, 3), deck(-3.3, 0, 1.6, 1.15, 3), deck(3.3, 0, 1.6, 1.15, 3), slabAt(0, 3.0, 1.5, 0.75, 0.6), post(0, -0.4, 0.3, 8)],
  build(m, d) {
    const paper = hex('#FFF9F0'), fold = hex('#E8E0FA'), pink = hex('#FFD0E2');
    const tri = (a, b, c, col) => { m.color(col, 0.05); m.tri3(a, b, c, true); };
    for (const s of [-1, 1]) { // the two sides of the hull, folded in three
      const bow = [-7, 2.7, 0], stern = [7, 2.7, 0], a = [-3.2, 1.7, s * 3.0], b = [3.2, 1.7, s * 3.0], k0 = [-3.6, -0.15, s * 1.0], k1 = [3.6, -0.15, s * 1.0];
      tri(bow, k0, a, s > 0 ? paper : fold); tri(a, k0, k1, s > 0 ? fold : paper); tri(a, k1, b, s > 0 ? paper : fold); tri(b, k1, stern, s > 0 ? fold : paper);
      tri([-3.45, 0.55, s * 1.75], [3.45, 0.55, s * 1.75], [3.3, 1.15, s * 2.4], pink); tri([-3.45, 0.55, s * 1.75], [3.3, 1.15, s * 2.4], [-3.3, 1.15, s * 2.4], pink);
      m.color(C.rose, 0.2).tube([bow, a, b, stern], 0.1, S(d, 6, 5, 4));
    }
    m.color(PLANK); rbox(m, 0, 0.9, 0, 7.6, 0.25, 4.2, { seg: S(d, 24, 14, 10), bevel: 0.08, pow: 2.6 });
    for (const s of [-1, 1]) tri([0, 7.6, 0], [s * 3.6, 1.15, 0], [0, 1.15, s * 0.9], s > 0 ? paper : fold), tri([0, 7.6, 0], [0, 1.15, -s * 0.9], [s * 3.6, 1.15, 0], s > 0 ? fold : paper);
    m.color(C.rose).tube([[0, 7.5, 0], [0, 9.0, 0]], 0.08, 4); tri([0, 9.0, 0], [0, 8.2, 0], [1.6, 8.6, 0], C.butter);
    if (d < 2) {
      for (const [x, y, c] of [[-1.4, 2.6, C.sky], [1.3, 3.4, C.rose], [-0.6, 4.6, C.butter]]) { m.color(c, 0.3); heart3(m, x, y, 0.95 - y * 0.1, 0.34, 0.16, c, S(d, 16, 10, 8)); }
      m.color(PLANK2); rbox(m, 0, -0.1, 3.0, 3, 0.7, 1.5, { seg: 12, bevel: 0.1 });
      for (const s of [-1, 1]) { // bunting from the mast head to bow and stern
        const at = (t) => [s * t * 6.9, 7.4 - t * 4.7 - Math.sin(t * Math.PI) * 0.7, 0];
        m.color(W).tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.03, 3);
        for (let k = 1; k < 7; k++) { const [x, y] = at(k / 7); tri([x - 0.3, y, 0], [x, y - 0.65, 0], [x + 0.3, y, 0], RAINBOW[(k + (s > 0 ? 3 : 0)) % 6]); }
      }
    }
    posies(m, d, [[-7.4, 0, 3.6], [6.8, 0, -3.8], [-5.4, 0, -4.6], [5.8, 0, 4.2]], 0.36);
  },
};

// ------------------------------------------------------------------ 17. Hopscotch Stones: a sandy knot and a spiral of stepping stones out in the sea
PROPS.isletpads = {
  shadows: [shade(1.2, 5)], solids: [post(0, 0, 0.3, 4.4), { x: 0, z: 0, r: 1.8, y0: -2, y1: 0.3, platform: 1 }],
  build(m, d) {
    m.color(STONE[2]).lathe(0, -0.3, 0, [[0, 2.0], [0.55, 1.85], [0.6, 0.05]], S(d, 24, 14, 9));
    m.color(W).cyl(0, 0, 0, 0.14, 4.6, S(d, 8, 6, 4), 0.1);
    for (let k = 0; k < 5; k++) m.color(RAINBOW[k]).lathe(0, 0.5 + k * 0.8, 0, [[0, 0.19], [0.4, 0.19]], S(d, 8, 6, 4), { capB: false });
    m.set({ sway: 0.4 }); m.color(C.rose, 0.2).quad([0.1, 3.5, 0], [2.2, 3.95, 0], [2.2, 4.0, 0], [0.1, 4.55, 0], true); m.set({ sway: 0 });
    m.set({ gloss: 1 }).color(GOLD, 0.7); star3(m, 0, 5.05, 0, 0.55, 0.28, GOLD, S(d, 20, 10, 10)); m.set({ gloss: 0 });
    posies(m, d, [[1.2, 0.3, 0.6], [-1.1, 0.3, -0.7], [-0.4, 0.3, 1.3]], 0.32);
  },
};
PROPS.isletstep = { // one stone, at sea level: swimmers walk straight up onto it
  shadows: [], solids: [{ x: 0, z: 0, r: 1.3, y0: -3, y1: -0.02, platform: 1 }],
  build(m, d, v) {
    const col = RAINBOW[Math.floor(v * 6) % 6];
    full(m, () => boulder(m, 0, -1.6, 0, [[0, 0.8], [1.62, 1.45, mix(STONE[0], W, 0.35)], [1.7, 1.28, mix(col, W, 0.55)]], S(d, 16, 10, 8), STONE[Math.floor(v * 3) % 3], v * 9, 0.04));
    if (d === 0) daisy(m, 0, 0.09, 0, 0.62, col, 5, v * 6, null);
  },
};

// ================================================================== the floating gardens
/** a lawn on a point of rock, with roots and trailing vines. The lawn's top is y = 0. */
function floatRock(m, d, R, seed, rock = STONE[0], lawn = hex('#A6EBC0')) {
  const g = S(d, 22, 13, 9);
  m.ao = null;
  full(m, () => {
    boulder(m, 0, 0, 0, [[-R * 1.25, 0.15, mix(rock, C.plum, 0.25)], [-R * 0.92, R * 0.3, mix(rock, C.plum, 0.14)], [-R * 0.62, R * 0.55], [-R * 0.3, R * 0.8, mix(rock, W, 0.12)], [-1.0, R * 0.98, mix(rock, W, 0.3)]], g, rock, seed, 0.11);
    boulder(m, 0, 0, 0, [[-1.25, R * 0.95, mix(lawn, C.plum, 0.2)], [-0.75, R * 1.05], [-0.2, R * 1.03, mix(lawn, W, 0.25)], [0, R * 0.95, mix(lawn, W, 0.08)], [0.01, R * 0.72, mix(lawn, C.butter, 0.24)], [0.015, R * 0.42, mix(lawn, C.sky, 0.14)], [0.02, 0.05, mix(lawn, C.butter, 0.18)]], g, lawn, seed * 2, 0.035);
  });
  if (!d) for (let k = 0; k < 16; k++) { // tufts of grass and small flowers over the lawn
    const a = k * 2.4 + seed, r = R * 0.83 * Math.sqrt((k + 0.6) / 16), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (k % 2) daisy(m, x, 0.12, z, 0.24 + (k % 3) * 0.06, k % 4 === 1 ? W : RAINBOW[k % 6], 5, a, null);
    else for (let q = 0; q < 2; q++) ribbon(m, [[x, -0.05, z], [x + Math.cos(a + q * 2.6) * 0.42, 0.42, z + Math.sin(a + q * 2.6) * 0.42]], [0.14, 0.01], LEAF2, mix(lawn, C.butter, 0.3), 0.3);
  }
  for (let k = 0; k < S(d, 4, 3, 1); k++) { const a = k * 1.9 + seed, r = R * (0.42 + (k % 2) * 0.16), x = Math.cos(a) * r, z = Math.sin(a) * r; full(m, () => boulder(m, x, 0, z, [[-R * (1.0 + (k % 3) * 0.18), 0.05], [-R * 0.82, R * 0.12], [-R * 0.62, R * 0.2], [-R * 0.3, R * 0.3]], S(d, 8, 6, 5), mix(rock, W, k * 0.07), k, 0.08)); }
  if (d > 1) return;
  for (let k = 0; k < S(d, 8, 4, 0); k++) { // hanging roots
    const a = k * 2.4 + seed, r = R * (0.45 + (k % 4) * 0.13), x = Math.cos(a) * r, z = Math.sin(a) * r, top = -R * 0.55 + (r / R) * R * 0.35, len = 2.2 + (k * 7 % 5) * 0.8;
    m.set({ sway: 0.5 }).color(hex('#B9827E')).tube([[x, top, z], [x * 1.08, top - len * 0.5, z * 1.08], [x * 1.04, top - len, z * 1.04]], 0.14, 4, 0.02); m.set({ sway: 0 });
  }
  for (let k = 0; k < S(d, 10, 5, 0); k++) { // vines over the edge, ending in a flower
    const a = (k / S(d, 10, 5, 0)) * TAU + seed, x = Math.cos(a) * R * 1.02, z = Math.sin(a) * R * 1.02, len = 1.4 + (k * 5 % 4) * 0.8;
    ribbon(m, [[x, -0.3, z], [x * 1.06, -len * 0.5, z * 1.06], [x * 1.03, -len, z * 1.03]], [0.45, 0.32, 0.06], LEAF2, LEAF, 0.7);
    if (!d && k % 2 === 0) daisy(m, x * 1.04, -len * 0.55 + 0.12, z * 1.04, 0.36, RAINBOW[k % 6], 5, k);
  }
}
const floatShadow = (R) => [shade(R, 3, 0, 0, 0.22)];
const floatDeck = (R) => ({ x: 0, z: 0, r: R * 0.98, y0: -1.8, y1: 0.02, platform: 1 });
/** flowers round the rim, leaving the front open to land */
function rim(m, d, R, n = 18, seed = 0) {
  if (d) return;
  const many = S(d, n - 4, n >> 2, 0);
  for (let k = 0; k < many; k++) {
    const a = (k / many) * TAU + seed, x = Math.sin(a) * R * 0.88, z = Math.cos(a) * R * 0.88; if (z > R * 0.6) continue;
    if (!d && k % 2 === 0) blob(m, x, 0.18, z, 0.65, 0.42, 0.65, k & 2 ? LEAF : LEAF2, 8, 5); else daisy(m, x, 0.2, z, 0.55, LEAF2, 4, a + 0.8, null);
    daisy(m, x, 0.62, z, 0.4, RAINBOW[k % 6], d ? 4 : 5, a, d ? null : GOLD);
  }
}

// --- Cascade Garden: a pool that spills all the way to the sea
PROPS.isletcascade = {
  shadows: floatShadow(13), solids: [floatDeck(13), post(-5.5, -4.5, 0.9, 7), post(7.6, -2.6, 0.5, 4)],
  build(m, d, v) {
    const R = 13, g = S(d, 28, 16, 10), deckY = this.deck?.(v) ?? 36;
    floatRock(m, d, R, 1.3);
    m.color(STONE[2]).torus(1, 0.1, 3, 3.9, 0.42, g, S(d, 8, 6, 4), 0, TAU, 'y');
    m.set({ gloss: 1, sparkle: 1 }).color(WATER, 0.3).lathe(1, 0, 3, [[0.12, 3.8], [0.14, 0.05]], g);
    for (let z = 6; z < 12; z += 1.5) { m.color(WATER, 0.35).quad([0.1, 0.1, z + 1.5], [1.9, 0.1, z + 1.5], [1.9, 0.1, z], [0.1, 0.1, z]); }
    m.set({ gloss: 0, sparkle: 0 });
    fall(m, d, 1, 0.1, 11.9, deckY, 3.4);
    if (d < 2) { fall(m, d, -12.2, -0.3, -1, deckY - 0.3, 0.9, -Math.PI / 2); }
    // a willow of blossom, a little arched bridge over the stream and a second tree
    willow(m, d, -5.5, -4.5, 7.4, C.blush); puffTree(m, d, 7.6, 0, -2.6, 5.2, hex('#8FE3A8'));
    m.color(PLANK).torus(1, -0.9, 8.6, 2.3, 0.32, S(d, 18, 10, 7), S(d, 6, 4, 3), 0.42, Math.PI - 0.42, 'z');
    if (d < 2) for (const s of [-1, 1]) m.color(C.rose).torus(1, 0.0, 8.6 + s * 0.4, 2.2, 0.09, 14, 4, 0.5, Math.PI - 0.5, 'z');
    rim(m, d, R, 24, 0.3);
    posies(m, d, [[-4, 0, 4], [-6.4, 0, 2], [6, 0, 5], [8.4, 0, 3], [4, 0, -5], [0, 0, -7], [-9, 0, 0]], 0.42);
  },
};
/** a small weeping tree: a round crown with strands of blossom hanging from it */
function willow(m, d, x, z, h, col, strands = 16) {
  m.color(BARK).tube([[x, -0.4, z], [x + 0.35, h * 0.35, z], [x - 0.15, h * 0.62, z], [x, h * 0.8, z]], h * 0.1, S(d, 9, 6, 4), h * 0.04);
  m.set({ sway: 0.25 }); puff(m, x, h * 0.84, z, h * 0.26, col, d, 0.7); if (d < 2) { puff(m, x + h * 0.2, h * 0.76, z + h * 0.08, h * 0.17, col, d, 0.75); puff(m, x - h * 0.19, h * 0.78, z - h * 0.1, h * 0.18, col, d, 0.75); }
  const n = S(d, strands, strands >> 1, 0);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + x, r = h * (0.24 + (k % 3) * 0.055), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y = h * 0.78, len = h * (0.34 + (k * 5 % 4) * 0.055);
    ribbon(m, [[px, y, pz], [px + Math.cos(a) * 0.25, y - len * 0.5, pz + Math.sin(a) * 0.25], [px + Math.cos(a) * 0.2, y - len, pz + Math.sin(a) * 0.2]], [h * 0.028, h * 0.045, h * 0.008], mix(col, C.lilac, 0.35), mix(col, W, 0.4), 1.1);
  }
  m.set({ sway: 0 });
}

// --- Dangleroot Grove: an old bonsai whose roots hang far below
PROPS.isletroots = {
  shadows: floatShadow(11), solids: [floatDeck(11), post(-1.5, -2.5, 1.3, 8), { x: 6.2, z: 2.6, r: 1.7, y0: 0, y1: 1.5, bounce: 1 }],
  build(m, d) {
    const R = 11;
    floatRock(m, d, R, 4.1, STONE[1], hex('#9FE3B4'));
    m.color(BARK).tube([[-1.5, -0.5, -2.5], [-2.8, 2.2, -2.2], [-0.6, 4.2, -2.8], [0.6, 6.2, -2.4], [-0.6, 7.6, -2.2]], 1.15, S(d, 11, 8, 5), 0.4);
    m.tube([[-1.2, 3.6, -2.7], [-4.2, 4.6, -1.6], [-5.6, 5.6, -1.4]], 0.45, S(d, 7, 5, 4), 0.22); m.tube([[0.3, 5.4, -2.5], [3.2, 5.9, -3.4], [4.6, 6.7, -3.4]], 0.4, S(d, 7, 5, 4), 0.2);
    for (const [x, y, z, r, col] of [[-0.8, 8.9, -2.3, 3.3, '#8FE3A8'], [-6.2, 6.4, -1.3, 2.3, '#A6E88F'], [5.2, 7.4, -3.4, 2.1, '#7FDCC0']]) { m.set({ sway: 0.2 }); puff(m, x, y, z, r, hex(col), d, 0.55); if (d < 2) puff(m, x + r * 0.55, y - r * 0.15, z + r * 0.3, r * 0.6, hex(col), d, 0.6); m.set({ sway: 0 }); if (d === 0) for (let k = 0; k < 8; k++) { const a = k * 2.4; daisy(m, x + Math.cos(a) * r * 0.6, y + r * 0.45, z + Math.sin(a) * r * 0.6, 0.38, k & 1 ? W : C.blush, 5, a); } }
    if (d < 2) for (let k = 0; k < S(d, 7, 4, 0); k++) { const a = k * 2.4 + 1, x = Math.cos(a) * R * 0.99, z = Math.sin(a) * R * 0.99; m.set({ sway: 0.6 }).color(BARK).tube([[x * 0.8, 0.15, z * 0.8], [x * 1.04, -0.8, z * 1.04], [x * 0.98, -6 - (k % 3) * 2, z * 0.98]], 0.26, 5, 0.03); m.set({ sway: 0 }); }
    toadstool(m, d, 6.2, 2.6, 1.5, 1.7, C.peach, 2);
    m.push(-6, 0, 4.2, 0.9); PROPS.bench.build(m, d, 0.4); m.pop();
    rim(m, d, R, 18, 1.2);
  },
};

// --- Lantern Lift: paper lanterns that never come down
const LANTERNS = [[0, 9.5, -1, 1.5], [-6, 6.4, -3, 1.0], [5.6, 7.4, -4, 1.1], [-4.2, 11.5, 2, 0.75], [4, 12.6, 1, 0.85], [7.4, 4.6, 1.6, 0.7], [-7.6, 8.6, 1, 0.65], [1.4, 14.8, -3, 0.9]];
function paperLantern(m, d, x, y, z, r, col) {
  const g = S(d, 16, 10, 7);
  m.color(col, 0.85).lathe(x, y - r, z, [[0, r * 0.45], [r * 0.35, r * 0.88], [r, r], [r * 1.65, r * 0.88], [r * 2, r * 0.45]], g, { capB: false });
  if (d < 2) { m.color(GOLD, 0.3).cyl(x, y + r * 0.94, z, r * 0.5, r * 0.2, g); m.cyl(x, y - r * 1.14, z, r * 0.5, r * 0.2, g); }
  if (d < 2) { m.color(GOLD, 0.5).tube([[x, y - r * 1.1, z], [x, y - r * 1.9, z]], r * 0.05, 3); m.color(C.rose, 0.4).ball(x, y - r * 2.05, z, r * 0.16, r * 0.22, r * 0.16, 6, 4); }
}
PROPS.isletlantern = {
  lamp: 4.6, shadows: floatShadow(9), solids: [floatDeck(9), post(0, -1, 0.55, 8), ...[-1, 1].map((s) => post(s * 4.2, 4.6, 0.25, 3.4))],
  build(m, d) {
    const R = 9;
    floatRock(m, d, R, 2.2, STONE[2], hex('#8FD8C0'));
    m.color(C.lilac).lathe(0, -0.3, -1, [[0, 1.2], [0.8, 0.55], [7.2, 0.3], [8, 0.55]], S(d, 12, 8, 6));
    for (const [k, [x, y, z, r]] of LANTERNS.entries()) { if (d === 2 && k > 4) continue; m.set({ sway: k ? 0.6 : 0 }); paperLantern(m, d, x, y, z, r, [C.rose, C.butter, C.peach, C.sky, C.lilac, C.mint][k % 6]); } m.set({ sway: 0 });
    for (const s of [-1, 1]) { m.color(W).cyl(s * 4.2, -0.2, 4.6, 0.16, 3.6, S(d, 8, 6, 4)); paperLantern(m, d, s * 4.2, 3.9, 4.6, 0.5, C.butter); }
    if (d < 2) { m.color(C.rose).tube([[-4.2, 3.3, 4.6], [-2, 2.7, 4.6], [0, 2.55, 4.6], [2, 2.7, 4.6], [4.2, 3.3, 4.6]], 0.05, 4); for (let k = -3; k <= 3; k++) { const x = k * 1.1, y = 2.55 + (k / 3.8) ** 2 * 0.75; m.color(RAINBOW[(k + 3) % 6], 0.2).tri3([x - 0.35, y, 4.6], [x, y - 0.65, 4.6], [x + 0.35, y, 4.6], true); } }
    rim(m, d, R, 16, 0.1);
  },
};

// --- Teapot Pour: a teapot as big as a room, pouring a waterfall out of the sky
PROPS.isletteapot = {
  shadows: floatShadow(10), solids: [floatDeck(10), post(-1.5, -2, 3.5, 6.4), ...[[5.2, 3.4], [-6, 2.6]].map(([x, z]) => post(x, z, 1.1, 1.1))],
  build(m, d, v) {
    const R = 10, g = S(d, 30, 18, 10), china = hex('#CDEBFF'), deckY = this.deck?.(v) ?? 23;
    floatRock(m, d, R, 5.4, STONE[0], hex('#B4EC9C'));
    full(m, () => {
      m.set({ gloss: 0.9 }).color(china).lathe(-1.5, 0, -2, [[0, 2.2], [0.5, 3.0], [1.8, 3.85], [3.3, 3.7], [4.7, 2.7], [5.2, 1.8], [5.25, 1.6]], S(d, 24, 13, 9), { capB: false });
      m.color(C.rose).lathe(-1.5, 0, -2, [[5.2, 1.9], [5.5, 1.75], [6.1, 0.9], [6.2, 0.05]], S(d, 24, 13, 9));
    }); blob(m, -1.5, 6.55, -2, 0.55, 0.5, 0.55, GOLD, S(d, 12, 8, 6), S(d, 8, 6, 4));
    m.color(china).tube([[1.6, 2.0, -0.4], [3.6, 2.9, 1.3], [4.3, 4.6, 2.1], [5.3, 5.2, 3.0]], 0.85, S(d, 12, 8, 6), 0.45);
    m.torus(-5.2, 2.9, -2, 1.75, 0.42, S(d, 20, 12, 8), S(d, 8, 6, 4), Math.PI * 0.42, Math.PI * 1.58, 'z'); m.set({ gloss: 0 });
    if (d < 2) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; m.push(-1.5, 0, -2, a); m.color(k & 1 ? C.rose : C.butter, 0.1); heart3(m, 0, 2.4, 3.72, 0.55, 0.25, k & 1 ? C.rose : C.butter, S(d, 16, 10, 8)); m.pop(); }
    // tea pours from the spout into a cup-pool, over the edge and down to the sea
    m.set({ gloss: 1, sparkle: 1 }).color(hex('#FFC9B8'), 0.4).tube([[5.35, 5.15, 3.05], [6.2, 4.3, 3.8], [6.5, 2.4, 4.1], [6.5, 0.2, 4.2]], 0.3, S(d, 8, 6, 4), 0.55);
    m.color(WATER, 0.3).lathe(6.3, 0, 4.2, [[0.1, 2.2], [0.12, 0.05]], S(d, 20, 12, 8)); m.set({ gloss: 0, sparkle: 0 });
    fall(m, d, 7.2, 0.05, 5.6, deckY, 1.8, 0.85);
    for (const [x, z, col] of [[-6, 2.6, C.butter], [-2.6, 6.2, C.blush]]) { m.color(col).lathe(x, -0.1, z, [[0, 0.65], [0.3, 0.95], [1.2, 1.15], [1.25, 0.95], [0.8, 0.85]], S(d, 18, 11, 7), { capB: false }); m.color(hex('#F4A9A0'), 0.1).lathe(x, 0, z, [[0.95, 0.93], [0.97, 0.05]], S(d, 18, 11, 7)); if (d < 2) m.color(col).torus(x - 1.2, 0.65, z, 0.34, 0.11, 10, 5, 0, TAU, 'z'); }
    rim(m, d, R, 18, 2.6);
    posies(m, d, [[1, 0, 6], [-6.6, 0, -4], [4, 0, -6.6], [7, 0, -1.4]], 0.45);
  },
};

// --- Moon Nest: a golden crescent to sit in, stars on strings and lavender
function crescent(m, d, x, y, z, r, col) {
  const n = S(d, 16, 10, 7), pts = Array.from({ length: n + 1 }, (_, k) => { const t = k / n, a = Math.PI * (0.62 + t * 1.42), fat = Math.sin(t * Math.PI) ** 0.7; return { p: [x + Math.cos(a) * r, y + Math.sin(a) * r, z], rx: 0.06 + fat * r * 0.28, rz: 0.06 + fat * r * 0.2, col: mix(col, W, 0.35 - t * 0.3) }; });
  m.set({ gloss: 0.8 }).color(col, 0.55).loft(pts, S(d, 14, 9, 6)); m.set({ gloss: 0 });
}
PROPS.isletmoon = {
  lamp: 3, shadows: floatShadow(9), solids: [floatDeck(9), slabAt(0, -2.5, 2.8, 0.9, 0.85), post(-3.6, -2.5, 0.8, 5), post(6, -3, 0.3, 8)],
  build(m, d) {
    const R = 9;
    floatRock(m, d, R, 0.6, STONE[1], hex('#9FB8EE'));
    crescent(m, d, 0, 5.1, -2.5, 4.3, C.butter);
    if (d < 2) { m.color(C.plum).torus(-3.55, 5.2, -1.45, 0.4, 0.08, 9, 4, Math.PI, TAU); m.color(C.blush).ball(-3.2, 4.5, -1.5, 0.45, 0.28, 0.2, 8, 5); }
    // a shepherd's crook of little stars
    m.color(W).tube([[6, -0.4, -3], [6.2, 5.5, -3], [5.2, 8.2, -3], [2.8, 9.2, -3], [1.2, 8.4, -3]], 0.2, S(d, 8, 6, 4), 0.09);
    for (const [k, [x, y, z, len]] of [[1.2, 8.4, -3, 2.2], [3.2, 9.1, -3, 1.2], [-6, 0, -0.5, 0], [5.6, 0, 3, 0]].entries()) {
      if (len) { m.set({ sway: 0.7 }).color(W).tube([[x, y, z], [x, y - len, z]], 0.025, 3); m.color(GOLD, 0.9); star3(m, x, y - len - 0.45, z, 0.55, 0.25, GOLD, S(d, 20, 10, 10)); m.set({ sway: 0 }); }
      else { m.color(W).cyl(x, -0.3, z, 0.1, 2.6 + k * 0.3, S(d, 6, 4, 4)); m.color(k & 1 ? C.lilac : C.sky, 0.9); star3(m, x, 2.7 + k * 0.3, z, 0.6, 0.3, k & 1 ? C.lilac : C.sky, S(d, 20, 10, 10)); }
    }
    if (d < 2) for (let k = 0; k < S(d, 15, 7, 0); k++) { const a = k * 2.4, r = 3.6 + (k % 5) * 0.95, x = Math.cos(a) * r, z = Math.abs(Math.sin(a)) * r * 0.85; if (z > 6.4 || (Math.abs(x) < 2.5 && z < 2)) continue; ribbon(m, [[x, -0.1, z], [x + 0.05, 0.7, z]], [0.05, 0.04], LEAF2); m.color(C.lilac, 0.25).lathe(x + 0.05, 0.6, z, [[0, 0.06], [0.2, 0.19], [0.55, 0.13], [0.82, 0.02]], S(d, 6, 4, 4), { capB: false }); }
    rim(m, d, R, 16, 0.5);
  },
};

// --- Sky Gazebo: six white posts, a rose dome and wisteria
const POSTS = Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * TAU + Math.PI / 6; return [Math.sin(a) * 4, Math.cos(a) * 4 - 1.5]; });
PROPS.isletgazebo = {
  shadows: floatShadow(10), solids: [floatDeck(10), ...POSTS.map(([x, z]) => post(x, z, 0.3, 4.5)), { x: 0, z: -1.5, r: 4.3, y0: -0.5, y1: 0.35, platform: 1 }, { x: 0, z: -1.5, r: 3.4, y0: 4.4, y1: 4.9, platform: 1 }],
  build(m, d) {
    const R = 10, g = S(d, 28, 18, 10);
    floatRock(m, d, R, 3.1, STONE[2], hex('#A6EBC0'));
    m.color(CREAM).lathe(0, -0.2, -1.5, [[0, 4.9], [0.45, 4.7], [0.55, 4.45], [0.56, 0.05]], g);
    for (const [x, z] of POSTS) { m.color(W).cyl(x, 0, z, 0.26, 4.6, S(d, 12, 8, 5), 0.2); if (d < 2) { m.color(C.blush).torus(x, 0.6, z, 0.3, 0.09, 10, 5, 0, TAU, 'y'); m.color(GOLD, 0.2).torus(x, 4.3, z, 0.27, 0.09, 10, 5, 0, TAU, 'y'); } }
    m.color(W).torus(0, 4.6, -1.5, 4.1, 0.28, g, S(d, 8, 6, 4), 0, TAU, 'y');
    m.color(C.rose).lathe(0, 4.7, -1.5, [[0, 4.75], [0.35, 4.55], [1.5, 3.6], [2.5, 2.0], [3.0, 0.4], [3.4, 0.05]], g, { capB: false });
    m.color(C.blush).lathe(0, 4.55, -1.5, [[0.15, 0.05], [0, 4.6]], g, { capB: false }); // the ceiling, seen from below
    if (d < 2) for (let k = 0; k < S(d, 16, 9, 0); k++) { const a = (k / S(d, 16, 9, 0)) * TAU; m.color(k & 1 ? W : C.blush).ball(Math.sin(a) * 4.6, 4.75, Math.cos(a) * 4.6 - 1.5, 0.42, 0.36, 0.42, S(d, 8, 6, 4), S(d, 6, 4, 3)); }
    m.set({ gloss: 1 }).color(GOLD, 0.5); heart3(m, 0, 8.9, -1.5, 0.8, 0.4, GOLD, S(d, 24, 14, 10)); m.set({ gloss: 0 });
    m.color(GOLD, 0.3).cyl(0, 7.9, -1.5, 0.14, 0.5, S(d, 6, 4, 4));
    if (d < 2) for (let k = 0; k < S(d, 22, 9, 0); k++) { // wisteria from the eaves
      const a = (k / S(d, 22, 9, 0)) * TAU, x = Math.sin(a) * 4.45, z = Math.cos(a) * 4.45 - 1.5, len = 0.7 + (k * 7 % 5) * 0.3; if (z > 1.9) continue;
      m.set({ sway: 0.8 }); ribbon(m, [[x, 4.6, z], [x, 4.6 - len * 0.55, z], [x, 4.6 - len, z]], [0.14, 0.25, 0.04], C.lilac, hex('#FFC3DE'), 1); m.set({ sway: 0 });
    }
    rim(m, d, R, 20, 0.8); posies(m, d, [[-6.6, 0, 3], [6.8, 0, 2.4], [-7, 0, -3], [6.6, 0, -4]], 0.45);
    if (d < 2) { m.push(0, 0.35, -3.2, 0); PROPS.bench.build(m, d, 0.15); m.pop(); }
  },
};

// --- Crystal Comet: a rock of crystals with a star on a spire
PROPS.isletcomet = {
  lamp: 4, shadows: floatShadow(9), solids: [floatDeck(9), post(0, -2, 1.3, 9), post(-4.2, -0.5, 0.8, 3), post(4.4, -1.2, 0.8, 3)],
  build(m, d) {
    const R = 9;
    floatRock(m, d, R, 6.6, STONE[1], hex('#C6B8F5'));
    for (let k = 0; k < S(d, 7, 5, 3); k++) { const a = k * 0.95; crystal(m, d, Math.cos(a) * R * 0.45, -R * 0.62, Math.sin(a) * R * 0.45, -(3.5 + (k % 3) * 1.4), 0.75, -0.22, Math.atan2(Math.cos(a), Math.sin(a)), [C.lilac, hex('#A9E4FF'), C.blush][k % 3]); }
    crystal(m, d, 0, 0, -2, 9.4, 1.15, 0.03, 1, hex('#B9D8FF'));
    for (let k = 0; k < S(d, 6, 5, 3); k++) { const a = k * 1.1 + 0.4, r = 1.5 + (k % 2) * 0.5; crystal(m, d, Math.cos(a) * r, 0, -2 + Math.sin(a) * r, 2.4 + (k % 3), 0.45, 0.35, Math.atan2(Math.cos(a), Math.sin(a)), [C.lilac, hex('#A9E4FF'), C.blush][k % 3]); }
    for (const [x, z] of [[-4.2, -0.5], [4.4, -1.2]]) { crystal(m, d, x, 0, z, 3.2, 0.6, 0.12, x, C.blush); crystal(m, d, x + 0.7, 0, z + 0.4, 1.8, 0.35, 0.4, x + 2, C.lilac); }
    m.set({ gloss: 1 }).color(GOLD, 0.9); star3(m, 0, 11.2, -2, 1.7, 0.75, GOLD, S(d, 30, 20, 10)); m.set({ gloss: 0 });
    for (const [k, c] of RAINBOW.entries()) if (d < 2 || k % 2 === 0) m.color(c, 0.55).torus(0, 8 - k * 0.35, -2, 2.4 + k * 0.4, 0.13, S(d, 24, 16, 10), 4, 0, TAU, 'y');
    rim(m, d, R, 14, 0.2);
  },
};

// --- Mushroom Drift: bounce gardens to fling you onward
const DRIFT = [[-3, -2, 2.6, 2.2, C.rose], [3.6, -1.2, 1.1, 1.9, C.sky], [0.6, 4, 0.7, 1.6, C.butter]];
PROPS.isletdrift = {
  shadows: floatShadow(9), solids: [floatDeck(9), ...DRIFT.map(([x, z, h, r]) => ({ x, z, r, y0: Math.max(0, h - 0.6), y1: h, bounce: 1 }))],
  build(m, d) {
    const R = 9;
    floatRock(m, d, R, 7.7, STONE[0], hex('#8FD8C0'));
    DRIFT.forEach(([x, z, h, r, col], k) => toadstool(m, d, x, z, h, r, col, k));
    toadstool(m, d, 1.5, -5, 8.4, 2.3, C.lilac, 4);
    if (d < 1) for (let k = 0; k < 5; k++) { const a = k * 2.4; toadstool(m, 1, Math.cos(a) * (5 + (k % 3)), Math.sin(a) * (5 + (k % 3)), 0.6 + (k % 3) * 0.2, 0.55, RAINBOW[k % 6], k); }
    rim(m, d, R, 16, 0.9);
  },
};

// ================================================================== things in the water
PROPS.isletraft = { // lily rafts, big enough to stand on
  shadows: [],
  solids: [{ x: 0, z: 0, r: 2.3, y0: -3, y1: -0.02, platform: 1 }, { x: 4.1, z: 1.4, r: 1.6, y0: -3, y1: -0.02, platform: 1 }, { x: -2.2, z: 3.6, r: 1.4, y0: -3, y1: -0.02, platform: 1 }],
  build(m, d, v) {
    if (d === 2) { for (const [x, z, r] of [[0, 0, 2.5], [4.1, 1.4, 1.75], [-2.2, 3.6, 1.55]]) full(m, () => m.color(hex('#86E3A8')).lathe(x, 0, z, [[0.1, r], [0.12, 0.05]], 7)); return; }
    for (const [k, [x, z, r, a]] of [[0, 0, 2.5, 0], [4.1, 1.4, 1.75, 2], [-2.2, 3.6, 1.55, 4], [2.4, -3.2, 0.9, 1], [-3.8, -0.6, 0.75, 5]].entries()) {
      if (d > 1 && k > 2) continue;
      if (d && k > 2) continue;
      full(m, () => m.color(k & 1 ? hex('#6FDDA6') : hex('#86E3A8')).loft([{ p: [x, -0.25, z], rx: r * 0.9 }, { p: [x, 0.05, z], rx: r * 1.05 }, { p: [x, 0.14, z], rx: r, col: hex('#A6EBC0') }], S(d, k > 2 ? 9 : 14, 10, 8), { flat: true, capA: false, wave: (_, th) => [1 - Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(th - a), Math.cos(th - a))) * 3.2) * 0.55] }));
    }
    const col = v < 0.34 ? C.blush : v < 0.67 ? W : C.lilac;
    for (const [x, z, s] of d ? [[-1, -0.8, 1]] : [[-1, -0.8, 1], [4.6, 1.8, 0.7]]) for (let k = 0; k < S(d, 5, 4, 4); k++) { const a = (k / S(d, 5, 4, 4)) * TAU; ribbon(m, [[x, 0.2, z], [x + Math.sin(a) * 0.55 * s, 0.45 * s, z + Math.cos(a) * 0.55 * s], [x + Math.sin(a) * 0.85 * s, 0.85 * s, z + Math.cos(a) * 0.85 * s]], [0.1 * s, 0.3 * s, 0.02], col, mix(col, W, 0.45), 0, 1.2); }
    m.color(GOLD, 0.35).ball(-1, 0.45, -0.8, 0.28, 0.22, 0.28, S(d, 8, 6, 4), 4);
  },
};
PROPS.isletcoral = {
  shadows: [], solids: [{ x: 0, z: 0, r: 1.1, y0: -3, y1: 1.0 }, { x: 2.3, z: 0.8, r: 0.6, y0: -3, y1: 0.7 }],
  build(m, d, v) {
    const c = (k) => CORAL[(Math.floor(v * 5) + k) % 5];
    if (d === 2) { for (const [k, [x, z, h]] of [[0, 0, 1.9], [1.2, 0.4, 1.2], [-1.1, -0.5, 1.0]].entries()) m.color(c(k), 0.12).cone(x, 0, z, 0.5, h, 5); return; }
    boulder(m, 0, -1.4, 0, [[0, 2.3], [1.0, 1.7], [1.6, 0.5]], S(d, 11, 7, 5), STONE[0], v * 9, 0.2);
    for (let k = 0; k < S(d, 4, 3, 3); k++) { // branching coral
      const a = k * 2.4 + v * 6, r = k ? 0.9 + (k % 2) * 0.5 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 1.9 - (k % 3) * 0.4, col = c(k);
      m.color(col, 0.12).tube(d ? [[x * 0.6, -0.4, z * 0.6], [x * 1.1, h, z * 1.1]] : [[x * 0.6, -0.4, z * 0.6], [x, h * 0.55, z], [x * 1.1, h, z * 1.1]], 0.27, S(d, 6, 4, 4), 0.15);
      if (d < 2) blob(m, x * 1.1, h + 0.08, z * 1.1, 0.25, 0.25, 0.25, mix(col, W, 0.25), S(d, 6, 5, 4), 4);
      if (!d) for (const s of [-1, 1]) { const bx = x + Math.cos(a + 1.6) * s * 0.55, bz = z + Math.sin(a + 1.6) * s * 0.55; m.color(mix(col, W, 0.1), 0.12).tube([[x, h * 0.4, z], [bx, h * 0.75, bz]], 0.15, 4, 0.1); }
    }
    if (d === 2) return;
    // a fan coral and a brain coral
    m.color(c(2), 0.1); cushion(m, 2.3, 0.3, 0.8, 1.0, 0.24, (th) => 1 + 0.1 * Math.cos(th * 9), S(d, 18, 12, 8), c(2));
    blob(m, -1.9, 0.05, -0.9, 0.85, 0.6, 0.85, c(3), S(d, 9, 6, 4), S(d, 6, 4, 3));
  },
};
PROPS.isletbuoy = { // a bell buoy: it rings as you pass (src/game/small.js)
  shadows: [], solids: [{ x: 0, z: 0, r: 0.95, y0: -3, y1: 0.55, platform: 1 }, post(0, 0, 0.3, 3.4, 0.5)], lamp: 3.6,
  build(m, d, v) {
    const c = [C.rose, C.sky, C.peach, C.lilac][Math.floor(v * 4) % 4], g = S(d, 13, 8, 6);
    if (d === 2) { m.color(c).cone(0, -0.3, 0, 1.1, 1.4, 6); m.color(W).cone(0, 0.8, 0, 0.45, 2.6, 5); return; }
    m.set({ gloss: 0.6 }).color(c).lathe(0, -0.6, 0, [[0, 0.5], [0.3, 1.05], [0.75, 1.1], [0.95, 0.9]], g, { capB: false });
    m.color(W).lathe(0, -0.6, 0, [[0.95, 0.9], [1.15, 0.65], [1.17, 0.05]], g); if (!d) m.color(c).torus(0, 0.22, 0, 1.1, 0.11, g, 4, 0, TAU, 'y'); m.set({ gloss: 0 });
    m.set({ sway: 0.5 });
    for (let k = 0; k < S(d, 4, 3, 2); k++) { const a = (k / S(d, 4, 3, 2)) * TAU + 0.78; m.color(W).tube([[Math.sin(a) * 0.62, 0.5, Math.cos(a) * 0.62], [Math.sin(a) * 0.3, 2.85, Math.cos(a) * 0.3]], 0.065, S(d, 5, 4, 3)); }
    m.set({ gloss: 1 }).color(GOLD, 0.35).lathe(0, 1.35, 0, [[0, 0.52], [0.12, 0.44], [0.55, 0.32], [0.78, 0.14], [0.8, 0.03]], g, { capB: false }); m.ball(0, 1.32, 0, 0.13, 0.13, 0.13, 6, 4); m.set({ gloss: 0 });
    m.color(c).cyl(0, 2.8, 0, 0.42, 0.14, g); m.color(hex('#FFF1B0'), 1).ball(0, 3.2, 0, 0.28, 0.32, 0.28, S(d, 12, 8, 6), S(d, 8, 6, 4));
    m.color(c).lathe(0, 3.45, 0, [[0, 0.36], [0.3, 0.03]], g, { capB: false }); if (!d) daisy(m, 0, 2.97, 0, 0.55, c, 6, v, null);
    m.set({ sway: 0 });
  },
};
PROPS.isletneedle = {
  shadows: [shade(2.2, 10, 0, 0, 0.3)], solids: [post(0, 0, 1.6, 10, -3), post(3, 1.2, 0.9, 4, -3)],
  build(m, d, v) {
    const g = S(d, 14, 9, 7), h = 8 + v * 5, col = STONE[Math.floor(v * 3) % 3];
    boulder(m, 0, -2.5, 0, [[0, 2.8], [2.5, 2.0], [2.5 + h * 0.45, 1.5, mix(col, W, 0.18)], [2.5 + h * 0.62, 1.7], [2.5 + h * 0.9, 1.0, mix(col, W, 0.35)], [2.5 + h, 0.5]], g, col, v * 7, 0.15);
    boulder(m, 3, -2.2, 1.2, [[0, 1.6], [3.8, 0.95], [5.4, 0.6], [6.2, 0.2]], g, STONE[(Math.floor(v * 3) + 1) % 3], v * 3, 0.15);
    if (d < 2) boulder(m, -2.2, -2, -1.4, [[0, 1.2], [2.6, 0.8], [3.6, 0.2]], S(d, 8, 5, 4), mix(col, W, 0.2), v * 5, 0.2);
    blob(m, 0, h + 0.1, 0, 1.05, 0.45, 1.05, hex('#A6EBC0'), g, S(d, 7, 5, 4));
    puffTree(m, d ? 2 : 1, 0.1, h + 0.2, 0, 2.6, v < 0.5 ? hex('#FFA2C8') : hex('#8FE3A8'));
    if (d < 2) { blob(m, 0.6, h * 0.55, 1.45, 0.6, 0.28, 0.5, hex('#A6EBC0'), S(d, 9, 6, 4), 4); daisy(m, 0.6, h * 0.55 + 0.25, 1.55, 0.34, C.rose, 5, v * 6); for (let k = 0; k < S(d, 7, 0, 0); k++) { const a = k * 0.9 + v; daisy(m, Math.cos(a) * 2.7, 0.04, Math.sin(a) * 2.7, 0.65, W, 4, a, null); } }
  },
};
PROPS.isletboat = { // a little boat lying at anchor: climb aboard from the water
  shadows: [], solids: [slabAt(0, -0.2, 1.45, 2.6, 0.5, 0, -3), { x: 0, z: 2.9, r: 0.9, y0: -3, y1: 0.5, platform: 1 }, slabAt(0, -3.3, 1.5, 0.45, -0.02, 0, -3), post(0, 0.5, 0.18, 6, 0.5)],
  build(m, d, v) {
    const k = Math.floor(v * 5) % 5, hull = [C.rose, C.sky, C.peach, C.lilac, C.mint][k], sail = [C.butter, C.blush, W, C.butter, C.blush][k], seg = S(d, 11, 9, 7);
    m.color(hull).loft([[-3.2, 1.5, 0.42], [-2.6, 1.75, 0.55], [0, 1.95, 0.65], [2.2, 1.55, 0.6], [3.4, 0.8, 0.5], [4.1, 0.08, 0.3]].map(([z, rx, ry]) => ({ p: [0, 0.02, z], rx, rz: ry })), seg);
    m.color(W).tube([[1.55, 0.3, -3.2], [2.0, 0.34, 0], [1.6, 0.36, 2.2], [0.82, 0.42, 3.4], [0, 0.55, 4.15]], 0.14, S(d, 7, 5, 4));
    m.tube([[-1.55, 0.3, -3.2], [-2.0, 0.34, 0], [-1.6, 0.36, 2.2], [-0.82, 0.42, 3.4], [0, 0.55, 4.15]], 0.14, S(d, 7, 5, 4)); m.tube([[-1.55, 0.3, -3.2], [1.55, 0.3, -3.2]], 0.14, S(d, 7, 5, 4));
    m.color(PLANK); rbox(m, 0, 0.3, -0.1, 3.2, 0.24, 6, { seg: S(d, 22, 14, 10), bevel: 0.08, pow: 3 });
    m.color(PLANK2); rbox(m, 0, -0.35, -3.35, 2.8, 0.36, 0.8, { seg: S(d, 12, 8, 6), bevel: 0.1 });
    m.color(BARK).cyl(0, 0.4, 0.5, 0.15, 6.6, S(d, 8, 6, 4), 0.09);
    m.set({ sway: 0.35 });
    const tri = (a, b, c, col) => { m.color(col, 0.08); m.tri3(a, b, c, true); };
    const n = S(d, 3, 2, 1); // a billowing sail in stripes, and a small one in front
    for (let q = 0; q < n; q++) { const t0 = q / n, t1 = (q + 1) / n, at = (t) => [[0, 6.6 - t * 5.2, 0.4 - Math.sin(t * Math.PI) * 0.1], [Math.sin(t * Math.PI) * 0.55, 6.6 - t * 5.2, 0.4 - t * 3.1]]; const [a, b] = at(t0), [c, e] = at(t1), col = q & 1 ? W : sail; if (q) tri(a, c, e, col), tri(a, e, b, col); else tri(a, c, e, col); }
    tri([0, 6.2, 0.62], [0, 1.4, 3.7], [0.25, 1.5, 0.65], mix(hull, W, 0.5));
    tri([0, 7.3, 0.5], [0, 6.7, 0.5], [0, 7.0, -0.9], hull);
    m.set({ sway: 0 });
    if (d < 2) {
      if (!d) for (const [x, z] of [[-1.2, -2.2], [1.25, 1.2]]) m.color(W).torus(x * 1.45, 0.25, z, 0.45, 0.16, 9, 4, 0, TAU, 'x');
      m.color(C.plum).tube([[0, 0.45, 4.05], [0, -0.5, 4.8], [0, -1.6, 5.0]], 0.035, 3);
      m.color(C.butter); rbox(m, -0.7, 0.54, -1.6, 0.9, 0.55, 0.7, { seg: 8, bevel: 0.15 }); daisy(m, -0.7, 1.12, -1.6, 0.34, C.rose, 5, 0);
    }
  },
};

// ================================================================== where everything goes
thrifty(Object.keys(PROPS).filter((k) => k.startsWith('islet')), PROPS, [0.66, 0.45, 0.38]);
/** how high each floating garden is, so its waterfall reaches the sea */
for (const f of FLOATS) { const def = PROPS['islet' + f.id]; def.deck = () => f.y; }

export const NAMES = { shell: 'isletshell', heart: 'isletheart', star: 'isletstar', mush: 'isletmush', volcano: 'isletvolcano', cat: 'isletcat', teacup: 'isletteacup', stones: 'isletstones', forest: 'isletforest', light: 'isletlight', arch: 'isletarch', twins: 'islettwins', swing: 'isletswing', geode: 'isletgeode', bottle: 'isletbottle', paper: 'isletpaper', pads: 'isletpads' };
const local = (p, a, b) => [p.x + a * Math.cos(p.ry) + b * Math.sin(p.ry), p.z - a * Math.sin(p.ry) + b * Math.cos(p.ry)];

/** star(x, z, up, y) comes from World.layout, so these stars join the list after all the others */
export function layoutSmall(world, star) {
  if (world.skipSmall) return; // the tests compare a world with and without all this
  const r = rng(20261231), put = (type, x, z, o) => world.put(type, x, z, o);
  world.smallFrom = world.props.length; world.smallStars = world.stars.length;
  const made = {};
  for (const i of SMALL) {
    const face = Math.atan2(-i.x, -i.z); // the front of everything looks toward the middle of the world
    let ry = face, y = null;
    if (i.shape === 'twin') ry = i.ry; else if (i.shape === 'oval') ry = Math.abs(face) > Math.PI / 2 ? Math.PI : 0; else if (i.shape === 'heart' || i.shape === 'star') ry = 0;
    if (i.id === 'heart') y = 0;
    if (i.id === 'arch' || i.id === 'twins') y = i.top;
    if (i.id === 'pads') { const p = put('isletpads', i.x, i.z, { ry }); made[i.id] = p; continue; }
    made[i.id] = put(NAMES[i.id], i.x, i.z, { ry, y });
  }
  const at = (p, a, b, up = 1.3, y = null) => { const [x, z] = local(p, a, b); star(x, z, up, y ?? p.y); };
  const P = made;

  // a star on (nearly) every islet, on the thing that makes it what it is
  at(P.shell, 0, 0.1, 1.3, P.shell.y + 1.6);
  at(P.heart, 0, 2.4, 1.2, 0);
  at(P.star, 0, 0, 3.2);
  at(P.mush, -0.6, 3.6, 1.6, P.mush.y + 9.4); at(P.mush, -5, -0.8, 6, P.mush.y + 6.2);
  at(P.volcano, 0, 0, 9, P.volcano.y + 1); at(P.volcano, 3.2, 0, 1.3, P.volcano.y);
  at(P.cat, 0, -1.2, 1.3, P.cat.y + 3.1);
  at(P.teacup, 0, 0, 1.3, P.teacup.y + 2.75);
  at(P.stones, 0, 0, 1.3, P.stones.y + 0.5);
  at(P.forest, 0, 4);
  at(P.light, 2.3, 1, 1.3, P.light.y + 3.3);
  at(P.arch, 0, 0, 1.3, P.arch.y + ARCH.top);
  at(P.twins, 0, 0, 1.3, P.twins.y + TWIN.rise + 0.25);
  at(P.swing, 2.2, 0.3, 1.5, P.swing.y + 0.55);
  at(P.geode, 0, 2.4);
  at(P.bottle, -1.4, -1.8, 1.3, P.bottle.y + 2.6);
  at(P.paper, 3.3, 0, 1.3, P.paper.y + 1.15);
  at(P.pads, 0, 1.2, 1.3, P.pads.y + 0.3);

  // rose mounds round the heart, urchins round the starfish, stepping stones for hopscotch
  const heart = SMALL.find((i) => i.id === 'heart'), ring = heartOutline(heart.r * 0.82 - 3.8, 9);
  for (const [k, [a, b]] of ring.entries()) { const x = heart.x + a, z = heart.z - b; if (world.height(x, z) > 0.55) put('isletheartrose', x, z, { v: (k * 0.21) % 1, ry: k, s: 0.85 + (k % 3) * 0.15 }); }
  for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.63, x = P.star.x + Math.sin(a) * 7.6, z = P.star.z + Math.cos(a) * 7.6; put('isleturchin', x, z, { v: k / 5, s: 1 + (k % 2) * 0.35 }); }
  for (let k = 0; k < 13; k++) { const a = k * 0.68 + 0.3, d = 8.2 + k * 0.76, x = P.pads.x + Math.sin(a) * d, z = P.pads.z + Math.cos(a) * d; put('isletstep', x, z, { y: 0, v: (k * 0.167 + 0.01) % 1, ry: a }); }
  { const x = P.pads.x + Math.sin(9.26) * 18.6, z = P.pads.z + Math.cos(9.26) * 18.6; star(x, z, 1.3, 0); }
  // palms where a beach wants shade
  for (const [id, a, b, s] of [['shell', -6.5, -3, 0.9], ['bottle', 6.6, -3.6, 1], ['heart', -13.6, 4, 1.15], ['heart', 13.6, 4, 1.05], ['teacup', -7.4, -4.6, 1.1], ['forest', 12.6, -7.6, 1.1], ['cat', 7.8, -5.4, 1.2], ['paper', -8.4, -5, 1.1], ['mush', -7.4, -5, 1]]) {
    const [x, z] = local(P[id], a, b); if (world.height(x, z) > 0.4) put('palm', x, z, { v: r(), s, ry: r() * TAU });
  }

  for (const f of FLOATS) {
    const ry = Math.atan2(-f.x, -f.z), p = put('islet' + f.id, f.x, f.z, { y: f.y, ry }); made[f.id] = p;
    at(p, 0, f.r * 0.62); at(p, f.r * 0.62, 0.5);
  }
  at(made.drift, 1.5, -5, 1.5, made.drift.y + 8.4);

  for (const [kind, list] of Object.entries(WATER_THINGS)) list.forEach(([x, z], k) => put('islet' + kind, x, z, { y: 0, v: (k * 0.373 + 0.07) % 1, ry: r() * TAU, s: kind === 'needle' || kind === 'coral' ? 0.85 + r() * 0.35 : 1 }));
  for (const [x, z] of [WATER_THINGS.raft[0], WATER_THINGS.raft[4], WATER_THINGS.boat[1], WATER_THINGS.boat[3]]) star(x, z, 1.4, 0.5);

  layoutFoliage(world);
}
