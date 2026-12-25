// The airship's game room: what stands still. One set of six games placed relative to one frame
// { x, y, z, ry, w, d } (centre of the floor, turn, width, depth; y is the floor itself). The games
// themselves are in game/gameroom.js and what moves is in actors/gamethings.js. Local +x is right,
// +z is the front, where the door belongs. Every prop name starts with "game". Same prop rules as
// props.js. The set needs a clear floor of at least 14 x 10 m and 5 m of height.
//
//   back wall (-z)   the paint wall (left), the marble run (right), the bowling arch (far right)
//   left (-x)        the friendly frog, then the singing flower garden toward the front
//   middle           the glow dance floor under a mirror ball
//   right (+x)       the bowling lane, rolled from the front
import { TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { PROPS, rbox, puff, bowShape } from './props.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold;
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
const WOOD = hex('#F4C9A8'), WOOD2 = hex('#EAB492'), DARK = mix(C.plum, C.lilac, 0.34), LEAF = hex('#7FDDB0'), LEAF2 = hex('#5FC996');

export const FRAME = { x: 0, y: 60, z: 330, ry: 0, w: 14, d: 10 }; // the stand-in floor, for the lab and the tests

/** local (a right, b front) -> world [x, z] */
export const toWorld = (f, a, b) => [f.x + a * Math.cos(f.ry) + b * Math.sin(f.ry), f.z - a * Math.sin(f.ry) + b * Math.cos(f.ry)];
/** world -> local [a, b] */
export const toLocal = (f, x, z) => { const dx = x - f.x, dz = z - f.z, c = Math.cos(f.ry), s = Math.sin(f.ry); return [dx * c - dz * s, dx * s + dz * c]; };

// ---------------------------------------------------------------- where everything stands (local metres)
export function spots(f) {
  const hw = f.w / 2, hd = f.d / 2, back = -hd;
  const lane = { a: hw - 1.2, half: 0.8, ball: 0.2, back: back + 0.6, bowl: back + 8.55 };
  const pins = [[0, back + 2.1], [-0.27, back + 1.55], [0.27, back + 1.55], [-0.54, back + 1.0], [0, back + 1.0], [0.54, back + 1.0]].map(([u, b]) => [lane.a + u, b]);
  const rack = { a: hw - 2.38, b: back + 9.35 };
  rack.slots = [-0.45, 0, 0.45].map((s) => [rack.a, rack.b + s, 0.46]);
  const wall = { a: -2.3, b: back + 0.25, hw: 2.2, y0: 0.75, y1: 3.1, face: back + 0.33 };
  const marble = { a: 2.2, b: back + 0.3, face: back + 0.3 };
  const frog = { a: -hw + 1.0, b: -1.2, yaw: Math.PI / 2 };
  const toss = { a: frog.a + 2.4, b: frog.b };
  const basket = { a: toss.a, b: toss.b + 0.95 };
  const bagSlots = Array.from({ length: 10 }, (_, k) => [basket.a + ((k % 5) - 2) * 0.17, basket.b + (k < 5 ? -0.13 : 0.13), 0.22 + (k < 5 ? 0 : 0.07)]);
  const song = { a: -4.0 + (7 - hw), b: 2.0, ring: 2.4, padRing: 1.45, turns: [-0.2, 0.3, 0.8, 1.3, 1.8] };
  const flowers = song.turns.map((t) => [song.a - Math.sin(t) * song.ring, song.b + Math.cos(t) * song.ring, Math.atan2(Math.sin(t), -Math.cos(t))]);
  const petals = song.turns.map((t) => [song.a - Math.sin(t) * song.padRing, song.b + Math.cos(t) * song.padRing]);
  const floor = { a: 0, b: 0.45, cols: 5, rows: 4, size: 0.92, top: 0.065 };
  floor.cells = Array.from({ length: floor.cols * floor.rows }, (_, k) =>
    [floor.a + ((k % floor.cols) - (floor.cols - 1) / 2) * floor.size, floor.b + (Math.floor(k / floor.cols) - (floor.rows - 1) / 2) * floor.size]);
  // the buttons: where the post stands. kind: 0 show the picture, 1 drop a marble, 2 and 3 switch the ways, 4 sing
  const buttons = [
    { a: 0.3, b: back + 1.05 }, { a: marble.a, b: back + 1.35 }, { a: marble.a - 1.05, b: back + 1.2 }, { a: marble.a + 1.05, b: back + 1.2 }, { a: song.a, b: song.b },
  ];
  return { hw, hd, lane, pins, rack, wall, marble, frog, toss, basket, bagSlots, song, flowers, petals, floor, buttons, puff: [2.9, hd - 0.6], lamps: [[-hw + 0.45, back + 0.45], [-hw + 0.45, hd - 0.45]] };
}

// ---------------------------------------------------------------- the marble run's ways, in board space (u right, y up)
export const RUN = {
  wide: 1.5, top: 3.75, z: 0.14, r: 0.12,
  in: [[0, 3.5], [0, 3.14]],
  upL: [[0, 3.14], [-0.3, 2.96], [-1.14, 2.62], [-1.3, 2.42], [-1.14, 2.22], [-0.36, 1.92], [0, 1.66]],
  upR: [[0, 3.14], [0.3, 2.96], [1.14, 2.62], [1.3, 2.42], [1.14, 2.22], [0.36, 1.92], [0, 1.66]],
  lowL: [[0, 1.66], [-0.36, 1.46], [-1.14, 1.24], [-1.3, 1.04], [-1.14, 0.88], [-0.4, 0.72], [0, 0.56]],
  lowR: [[0, 1.66], [0.36, 1.46], [1.14, 1.24], [1.3, 1.04], [1.14, 0.88], [0.4, 0.72], [0, 0.56]],
  switches: [[0, 3.14], [0, 1.66]],
  wheel: [0.72, 3.14], bell: [-0.72, 3.18],
};

const CUP = [[0, 0.06], [0.05, 0.13], [0.3, 0.15], [0.33, 0.13]];
// Whatever stands between a camera and its child melts away. Rugs, lanes and pads must not: a touch of
// the `ground` flag keeps them solid (it takes under a tenth of its colour from the land far below).
const UNDERFOOT = 0.08;
const underfoot = (build) => (m, d, v) => { const was = m.ground; m.ground = UNDERFOOT; build(m, d, v); m.ground = was; };

// ---------------------------------------------------------------- the stand-in floor (lab and tests only)
PROPS.gamefloor = {
  shadows: [],
  solids: [{ x: 0, z: 0, hx: 8, hz: 6, y0: -0.6, y1: 0, platform: 1 }],
  build(m, d) {
    m.ao = null;
    m.color(hex('#E9D2F0')).box(0, -0.6, 0, 16, 0.57, 12);
    const n = S(d, 8, 4, 2);
    for (let i = 0; i < n * 2; i++) for (let j = 0; j < n; j++) { // wide honey planks
      m.color((i + j) & 1 ? hex('#F6D2B4') : hex('#F1C6A6'));
      const x0 = -8 + (i * 16) / (n * 2), x1 = x0 + 16 / (n * 2), z0 = -6 + (j * 12) / n, z1 = z0 + 12 / n;
      m.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0]);
    }
  },
};

// ---------------------------------------------------------------- the glow dance floor
PROPS.gamedance = {
  shadows: [],
  solids: [{ x: 0, z: 0, hx: 2.52, hz: 2.06, y0: -0.3, y1: 0.065, platform: 1 }],
  build(m, d) {
    const hx = 2.52, hz = 2.06;
    m.ao = null;
    m.color(DARK);
    rbox(m, 0, -0.05, 0, hx * 2, 0.095, hz * 2, { seg: S(d, 40, 24, 16), bevel: 0.03, pow: 14 });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { // glassy tiles in two soft tones
      const x = (i - 2) * 0.92, z = (j - 1.5) * 0.92;
      m.set({ gloss: 0.9 }).color((i + j) & 1 ? hex('#D8C6F6') : hex('#F2EAFF'), 0.12);
      rbox(m, x, 0.02, z, 0.84, 0.045, 0.84, { seg: S(d, 20, 12, 8), bevel: 0.015, pow: 7 });
      m.set({ gloss: 0 });
      if (d === 0) { // a faint motif in each, so it is pretty even at rest
        const shape = [heartOutline(0.12, 14), starOutline(0.13, 0.06), heartOutline(0.12, 14), starOutline(0.13, 0.065, 4)][(i + j * 3) % 4];
        m.color((i + j) & 1 ? hex('#EADCFF') : hex('#E0D0FA'), 0.1).push(x, 0.066, z);
        for (let k = 0; k < shape.length; k++) {
          const p = shape[k], q = shape[(k + 1) % shape.length];
          m.tri3([0, 0.001, 0], [p[0], 0.001, -p[1]], [q[0], 0.001, -q[1]]);
        }
        m.pop();
      }
    }
    // a rolled gold rim with little bulbs all the way round
    const rim = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
    for (let k = 0; k < 4; k++) {
      const a = rim[k], b = rim[(k + 1) % 4];
      m.set({ gloss: 1 }).color(GOLD, 0.18).tube([[a[0], 0.04, a[1]], [b[0], 0.04, b[1]]], 0.055, S(d, 8, 5, 4));
      m.set({ gloss: 0 });
    }
    if (d < 2) for (let k = 0; k < 4; k++) {
      const a = rim[k], b = rim[(k + 1) % 4], n = k & 1 ? 8 : 10;
      for (let i = 0; i < n; i++) {
        const t = i / n, col = RAINBOW[(i + k) % 6];
        m.color(mix(col, W, 0.2), 0.8).ball(a[0] + (b[0] - a[0]) * t, 0.075, a[1] + (b[1] - a[1]) * t, 0.065, 0.05, 0.065, S(d, 8, 6), S(d, 5, 4));
      }
    }
    // the mirror ball: a rosette in the ceiling, a chain, and a ball that winks as you walk round it
    m.ground = 0; // (up there the camera may see through it)
    m.color(GOLD, 0.15).lathe(0, 4.93, 0, [[0, 0.06], [0.03, 0.2], [0.07, 0.22]], S(d, 16, 10, 7));
    m.color(mix(GOLD, C.plum, 0.25)).cyl(0, 4.28, 0, 0.022, 0.68, S(d, 6, 4, 4));
    const seg = S(d, 22, 14, 8), rows = S(d, 14, 9, 6);
    m.set({ gloss: 1, sparkle: 1 });
    m.ball(0, 3.95, 0, 0.34, 0.34, 0.34, seg, rows);
    for (let k = m.count - (seg + 1) * (rows + 1); k < m.count; k++) { // little coloured facets
      const x = m.p[k * 3], y = m.p[k * 3 + 1], z = m.p[k * 3 + 2];
      const q = Math.abs(Math.floor((Math.atan2(x - (m.m ? m.m.x : 0), z - (m.m ? m.m.z : 0)) + 7) * 3.1) + Math.floor(y * 9));
      const col = mix([C.sky, C.blush, C.lilac, W, C.butter][q % 5], W, 0.35);
      m.c[k * 4] = col[0]; m.c[k * 4 + 1] = col[1]; m.c[k * 4 + 2] = col[2]; m.c[k * 4 + 3] = 0.3;
    }
    m.set({ gloss: 0, sparkle: 0 });
    m.color(C.rose).ball(0, 3.58, 0, 0.07, 0.07, 0.07, S(d, 8, 6, 4), S(d, 6, 4, 3));
  },
};

// ---------------------------------------------------------------- the bowling lane (origin on the back wall, under the lane's middle)
PROPS.gamelane = {
  shadows: [],
  solids: [
    { x: 0, z: 4.45, hx: 0.82, hz: 4.2, y0: -0.3, y1: 0.04, platform: 1 },
    ...[-0.93, 0.93].flatMap((x) => [{ x, z: 2.6, hx: 0.13, hz: 1.3, y0: -0.3, y1: 0.24, platform: 1 }, { x, z: 5.2, hx: 0.13, hz: 1.3, y0: -0.3, y1: 0.24, platform: 1 }]),
    ...[-0.75, 0, 0.75].map((x) => ({ x, z: 0.12, hx: 0.38, hz: 0.14, y0: 0, y1: 1.1 })),
  ],
  build(m, d) {
    const len0 = 0.25, len1 = 8.65;
    m.ao = null;
    const planks = 7, pw = 1.64 / planks;
    for (let k = 0; k < planks; k++) {
      m.set({ gloss: 0.7 }).color(k & 1 ? WOOD : mix(WOOD, C.butter, 0.35));
      rbox(m, -0.82 + pw * (k + 0.5), -0.02, (len0 + len1) / 2, pw - 0.012, 0.06, len1 - len0, { seg: S(d, 20, 12, 8), bevel: 0.015, pow: 14 });
    }
    m.set({ gloss: 0 });
    // the bowl line and the arrows that show which way
    for (let k = 0; k < 8; k++) m.color(k & 1 ? C.rose : W, 0.15).box(-0.72 + k * 0.205, 0.036, 7.8, 0.19, 0.008, 0.09);
    if (d < 2) for (let k = 0; k < 3; k++) for (const x of [-0.34, 0, 0.34]) {
      const z = 6.35 - k * 0.75 + Math.abs(x) * 0.5;
      m.color(RAINBOW[(k + 3) % 6], 0.2);
      m.tri3([x - 0.13, 0.043, z + 0.17], [x, 0.043, z - 0.1], [x, 0.043, z + 0.03]);
      m.tri3([x, 0.043, z - 0.1], [x + 0.13, 0.043, z + 0.17], [x, 0.043, z + 0.03]);
    }
    // where the pins stand
    if (d < 2) for (const [x, z] of [[0, 2.1], [-0.27, 1.55], [0.27, 1.55], [-0.54, 1.0], [0, 1.0], [0.54, 1.0]]) {
      m.color(C.lilac, 0.2).lathe(x, 0.03, z, [[0, 0.14], [0.012, 0.12], [0.014, 0.01]], S(d, 16, 10));
    }
    // candy bumpers: soft rolls in two colours, rounded at both ends
    for (const x of [-0.93, 0.93]) {
      const n = S(d, 12, 8, 4), z0 = 1.25, z1 = 6.55;
      for (let k = 0; k < n; k++) {
        const a = z0 + ((z1 - z0) * k) / n, b = z0 + ((z1 - z0) * (k + 1)) / n;
        m.color(k & 1 ? CREAM : C.rose, 0.06).tube([[x, 0.12, a], [x, 0.12, b]], 0.125, S(d, 10, 7, 5));
      }
      for (const z of [z0, z1]) m.set({ gloss: 1 }).color(GOLD, 0.2).ball(x, 0.12, z, 0.165, 0.165, 0.165, S(d, 10, 7, 5), S(d, 7, 5, 4));
      m.set({ gloss: 0 });
    }
    // the gutter the balls come home along
    m.color(mix(C.lilac, C.plum, 0.12)); rbox(m, -1.18, -0.02, 4.9, 0.34, 0.045, 8.0, { seg: S(d, 20, 12, 8), bevel: 0.02, pow: 12 });
    m.color(GOLD, 0.15);
    for (const x of [-1.355, -1.005]) m.tube([[x, 0.035, 0.95], [x, 0.035, 8.88]], 0.022, S(d, 6, 4, 3));
    // a rainbow over the pins, standing in two clouds
    m.ground = 0; // (the arch stands up, so the camera may see through it)
    for (let k = 0; k < 5; k++) {
      m.color(RAINBOW[k], 0.28).torus(0, 0.42, 0.14, 1.0 - k * 0.105, 0.056, S(d, 26, 16, 10), S(d, 8, 5, 4), 0, Math.PI);
    }
    m.color(mix(C.lilac, W, 0.62)).extrude(Array.from({ length: 17 }, (_, k) => [Math.cos((k / 16) * Math.PI) * 0.55, Math.sin((k / 16) * Math.PI) * 0.55]), 0.08, 0, 0.42, 0.08);
    for (const s of [-1, 1]) {
      m.color(mix(C.sky, W, 0.55), 0.08);
      for (const [x, y, r] of [[0.78, 0.28, 0.27], [1.04, 0.2, 0.2], [0.55, 0.2, 0.2], [0.82, 0.52, 0.17]]) puff(m, s * x, y, 0.17, r, mix(C.sky, W, 0.7), d, 0.9);
    }
    // a sleepy-happy star on top
    m.set({ gloss: 0.8 }).color(GOLD, 0.45).extrude(starOutline(0.42, 0.21), 0.14, 0, 1.8, 0.12);
    m.set({ gloss: 0 });
    for (const s of [-1, 1]) {
      m.color(C.plum).tube([[s * 0.15, 1.82, 0.2], [s * 0.1, 1.855, 0.21], [s * 0.05, 1.82, 0.2]], 0.014, 4);
      m.color(C.blush).ball(s * 0.18, 1.74, 0.19, 0.045, 0.03, 0.015, 7, 4);
    }
    m.color(C.plum).tube([[-0.06, 1.74, 0.2], [0, 1.705, 0.21], [0.06, 1.74, 0.2]], 0.014, 4);
    // a soft backstop at the foot of the arch
    m.color(C.blush); rbox(m, 0, -0.05, 0.3, 2.0, 0.34, 0.24, { seg: S(d, 20, 12, 8), bevel: 0.14, pow: 4 });
  },
};

PROPS.gamerack = { // where the plush balls wait
  shadows: [],
  solids: [{ x: 0, z: 0, hx: 0.24, hz: 0.72, y0: 0, y1: 0.5, platform: 1 }],
  build(m, d) {
    m.ao = null;
    m.color(C.lilac); rbox(m, 0, -0.05, 0, 0.46, 0.2, 1.46, { seg: S(d, 20, 12, 8), bevel: 0.07, pow: 7 });
    for (const x of [-0.14, 0.14]) m.color(W).tube([[x, 0.27, -0.7], [x, 0.27, 0.7]], 0.032, S(d, 7, 5, 4));
    for (const z of [-0.7, -0.225, 0.225, 0.7]) {
      for (const x of [-0.14, 0.14]) m.color(W).cyl(x, 0.12, z, 0.026, 0.17, S(d, 6, 4, 4));
      if (d < 2) m.color(GOLD, 0.2).ball(0, 0.3, z, 0.03, 0.03, 0.17, 6, 4);
    }
    for (const z of [-0.76, 0.76]) {
      m.color(C.lilac).cyl(0, 0, z, 0.06, 0.6, S(d, 8, 6, 4));
      m.set({ gloss: 1 }).color(C.rose, 0.25).extrude(heartOutline(0.13, S(d, 16, 10, 8)), 0.08, 0, 0.72, z);
      m.set({ gloss: 0 });
    }
  },
};

// ---------------------------------------------------------------- the paint wall (origin on the floor, in the middle of the canvas)
const POTCOL = PLAYERS.slice(0, 5).map((p) => p.color);
PROPS.gamewall = {
  shadows: [],
  solids: [...[-1.8, -0.9, 0, 0.9, 1.8].map((x) => ({ x, z: 0, hx: 0.45, hz: 0.14, y0: 0, y1: 3.4 })), ...[-1.2, 0, 1.2].map((x) => ({ x, z: 0.3, hx: 0.6, hz: 0.14, y0: 0, y1: 0.6, platform: 1 }))],
  build(m, d) {
    m.ao = null;
    const sides = S(d, 10, 7, 5);
    // the canvas, on a soft board
    m.color(mix(C.lilac, W, 0.2)); rbox(m, 0, 0.62, -0.02, 4.62, 2.62, 0.12, { seg: S(d, 40, 24, 16), bevel: 0.05, pow: 18 });
    m.color(mix(CREAM, C.lilac, 0.045), 0.1);
    m.quad([-2.2, 0.75, 0.075], [2.2, 0.75, 0.075], [2.2, 3.1, 0.075], [-2.2, 3.1, 0.075]);
    // frame: fat candy tubes with a gold pipe inside
    for (const [a, b] of [[[-2.28, 0.68], [2.28, 0.68]], [[2.28, 0.68], [2.28, 3.17]], [[2.28, 3.17], [-2.28, 3.17]], [[-2.28, 3.17], [-2.28, 0.68]]]) {
      m.color(C.rose, 0.06).tube([[a[0], a[1], 0.08], [b[0], b[1], 0.08]], 0.11, sides);
      m.set({ gloss: 1 }).color(GOLD, 0.25).tube([[a[0] * 0.952, a[1] + (a[1] > 1 ? -0.09 : 0.09), 0.12], [b[0] * 0.952, b[1] + (b[1] > 1 ? -0.09 : 0.09), 0.12]], 0.03, S(d, 6, 4, 3));
      m.set({ gloss: 0 });
    }
    for (const sx of [-1, 1]) for (const y of [0.68, 3.17]) { // a flower at each corner
      const x = sx * 2.28;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        m.color(mix(C.butter, W, 0.25), 0.2).ball(x + Math.sin(a) * 0.14, y + Math.cos(a) * 0.14, 0.14, 0.105, 0.105, 0.07, S(d, 10, 7, 5), S(d, 6, 5, 4));
      }
      m.set({ gloss: 1 }).color(C.rose, 0.3).ball(x, y, 0.2, 0.085, 0.085, 0.07, S(d, 10, 7, 5), S(d, 6, 5, 4));
      m.set({ gloss: 0 });
    }
    // a scalloped awning and a bow
    const n = 14;
    for (let k = 0; k < n; k++) {
      const x = -2.08 + (k + 0.5) * (4.16 / n);
      m.color(k & 1 ? W : C.blush, 0.06).ball(x, 3.33, 0.12, 0.165, 0.14, 0.1, S(d, 12, 8, 6), S(d, 8, 5, 4));
    }
    m.color(C.rose).tube([[-2.1, 3.43, 0.1], [2.1, 3.43, 0.1]], 0.055, sides);
    bowShape(m, 0, 3.56, 0.12, 0.42, C.rose, d);
    // legs
    for (const x of [-1.95, 1.95]) {
      m.color(mix(C.lilac, W, 0.2)).tube([[x, 0.7, -0.02], [x, -0.05, 0.02]], 0.1, sides);
      m.color(GOLD, 0.2).ball(x, 0.05, 0.02, 0.17, 0.09, 0.17, sides, 4);
    }
    // the paint shelf: a pot for every colour, with a brush standing in it
    m.color(WOOD); rbox(m, 0, 0.4, 0.28, 3.6, 0.09, 0.34, { seg: S(d, 24, 16, 10), bevel: 0.04, pow: 12 });
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.68, col = POTCOL[k];
      m.color(mix(col, W, 0.55)).lathe(x, 0.48, 0.29, CUP, S(d, 14, 9, 6), { capB: false });
      m.set({ gloss: 1 }).color(col, 0.2).lathe(x, 0.76, 0.29, [[0, 0.138], [0.022, 0.13], [0.03, 0.01]], S(d, 14, 9, 6));
      m.ball(x, 0.6, 0.445, 0.07, 0.09, 0.02, S(d, 9, 6, 4), S(d, 6, 4, 3)); // a drip down the front
      m.set({ gloss: 0 });
      if (d < 2) {
        m.color(WOOD2).tube([[x + 0.02, 0.72, 0.28], [x + 0.13, 1.02, 0.22]], 0.017, 5);
        m.color(col).ball(x + 0.145, 1.06, 0.21, 0.035, 0.06, 0.035, 7, 5);
      }
    }
  },
};

// ---------------------------------------------------------------- push buttons: the post. Its cap moves (game/gameroom.js)
const BUTTON_COL = [C.rose, C.sky, C.mint, C.butter, C.lilac];
PROPS.gamebutton = {
  shadows: [],
  solids: [{ x: 0, z: 0, r: 0.2, y0: 0, y1: 0.86, platform: 1 }],
  build(m, d, v) {
    const k = Math.min(4, Math.floor(v * 5)), col = BUTTON_COL[k], g = S(d, 18, 12, 8);
    m.color(mix(col, C.plum, 0.12)).lathe(0, -0.05, 0, [[0, 0.3], [0.09, 0.28], [0.14, 0.12]], g);
    m.color(W).lathe(0, 0.08, 0, [[0, 0.1], [0.35, 0.08], [0.6, 0.12]], g, { capB: false });
    m.color(col).lathe(0, 0.66, 0, [[0, 0.11], [0.1, 0.22], [0.16, 0.22], [0.18, 0.18]], g);
    m.set({ gloss: 1 }).color(GOLD, 0.2).torus(0, 0.84, 0, 0.185, 0.022, S(d, 24, 16, 10), S(d, 6, 4, 4), 0, TAU, 'y');
    m.set({ gloss: 0 });
    // what it does, drawn on the front
    m.color(CREAM, 0.25).ball(0, 0.46, 0.09, 0.14, 0.14, 0.045, S(d, 14, 10, 7), S(d, 8, 6, 4));
    const z = 0.14, ink = mix(col, C.plum, 0.4);
    if (k === 0) { // a picture in a frame
      m.color(ink, 0.2);
      for (const [a, b] of [[[-0.065, 0.41], [0.065, 0.41]], [[0.065, 0.41], [0.065, 0.51]], [[0.065, 0.51], [-0.065, 0.51]], [[-0.065, 0.51], [-0.065, 0.41]]]) m.tube([[a[0], a[1], z], [b[0], b[1], z]], 0.011, 4);
      m.color(C.gold, 0.4).extrude(heartOutline(0.038, 10), 0.015, 0, 0.462, z);
    } else if (k === 1) { // a marble with a way down
      m.color(ink, 0.2).ball(0, 0.43, z, 0.036, 0.036, 0.022, 8, 6);
      m.color(ink, 0.2).tube([[-0.07, 0.53, z], [0.04, 0.49, z], [0.005, 0.47, z]], 0.011, 4);
    } else if (k === 2 || k === 3) { // two ways
      m.color(ink, 0.2).tube([[0, 0.39, z], [0, 0.45, z], [-0.065, 0.52, z]], 0.014, 5);
      m.tube([[0, 0.45, z], [0.065, 0.52, z]], 0.014, 5);
      for (const s of [-1, 1]) m.ball(s * 0.065, 0.525, z, 0.024, 0.024, 0.018, 7, 5);
    } else { // a note
      m.color(ink, 0.2).ball(-0.028, 0.42, z, 0.036, 0.028, 0.02, 8, 6);
      m.tube([[0.004, 0.425, z], [0.004, 0.53, z], [0.058, 0.502, z]], 0.012, 4);
    }
  },
};

// ---------------------------------------------------------------- the marble run (origin on the floor, in the middle of the board)
const RAILS = [['upL', C.sky], ['upR', C.rose], ['lowL', C.mint], ['lowR', C.butter]];
PROPS.gamemarble = {
  shadows: [],
  solids: [...[-1.14, -0.38, 0.38, 1.14].map((x) => ({ x, z: 0.06, hx: 0.38, hz: 0.2, y0: 0, y1: 3.8 }))],
  build(m, d) {
    m.ao = null;
    const sides = S(d, 8, 6, 4), back = mix(mix(C.sky, C.lilac, 0.55), C.plum, 0.1);
    // the board: a tall soft arch
    m.color(back, 0.06); rbox(m, 0, 0.22, -0.08, 3.0, 2.9, 0.14, { seg: S(d, 40, 24, 16), bevel: 0.05, pow: 18 });
    m.extrude(Array.from({ length: S(d, 25, 17, 11) }, (_, k, a) => { const t = (k / S(d, 24, 16, 10)) * Math.PI; return [Math.cos(t) * 1.5, Math.sin(t) * 0.74]; }), 0.139, 0, 3.08, -0.08);
    const edge = [[-1.5, 0.2, 0], [-1.5, 3.08, 0]];
    for (let k = 1; k < S(d, 18, 10, 6); k++) { const t = Math.PI - (k / S(d, 18, 10, 6)) * Math.PI; edge.push([Math.cos(t) * 1.5, 3.08 + Math.sin(t) * 0.74, 0]); }
    edge.push([1.5, 3.08, 0], [1.5, 0.2, 0]);
    for (let k = 1; k < edge.length; k++) m.set({ gloss: 0.6 }).color(W, 0.05).tube([edge[k - 1], edge[k]], 0.085, sides);
    for (const p of edge.slice(1, -1)) m.ball(p[0], p[1], p[2], 0.086, 0.086, 0.086, sides, 4);
    m.set({ gloss: 0 });
    // little stars in the night of the board
    if (d < 2) for (const [x, y, r] of [[-0.66, 2.4, 0.07], [0.62, 2.45, 0.055], [-0.72, 1.62, 0.05], [0.8, 1.66, 0.075], [-0.5, 1.02, 0.055], [0.55, 1.04, 0.05], [-1.22, 3.14, 0.055], [1.2, 3.18, 0.07], [0.02, 2.3, 0.09], [0, 1.1, 0.075]]) {
      m.color(C.butter, 0.75).extrude(starOutline(r, r * 0.45), 0.02, x, y, -0.002);
    }
    // the ways: two round rails each, and a soft lip behind
    const off = RUN.r + 0.028;
    for (const [name, col] of RAILS) {
      const pts = RUN[name];
      for (let k = 1; k < pts.length; k++) {
        const a = pts[k - 1], b = pts[k];
        for (const z of [0.075, 0.215]) m.set({ gloss: 0.8 }).color(col, 0.3).tube([[a[0], a[1] - off, z], [b[0], b[1] - off, z]], 0.03, S(d, 6, 4, 3));
        if (d < 2) { m.ball(b[0], b[1] - off, 0.075, 0.032, 0.032, 0.032, 6, 4); m.ball(b[0], b[1] - off, 0.215, 0.032, 0.032, 0.032, 6, 4); }
      }
      m.set({ gloss: 0 });
      if (d < 2) for (let k = 2; k < pts.length - 1; k += 2) m.color(W).tube([[pts[k][0], pts[k][1] - off - 0.01, 0], [pts[k][0], pts[k][1] - off - 0.01, 0.215]], 0.018, 5);
    }
    // the hopper at the top, where marbles drop in
    m.color(C.rose, 0.1).lathe(0, 3.48, RUN.z, [[0, 0.11], [0.05, 0.14], [0.22, 0.27], [0.26, 0.28]], S(d, 20, 14, 9), { capB: false });
    m.set({ gloss: 1 }).color(GOLD, 0.3).torus(0, 3.74, RUN.z, 0.28, 0.035, S(d, 24, 16, 10), S(d, 6, 4, 4), 0, TAU, 'y');
    m.set({ gloss: 0 });
    // the catch tray at the bottom
    m.color(C.blush); rbox(m, 0, 0.22, 0.16, 1.0, 0.17, 0.3, { seg: S(d, 20, 14, 10), bevel: 0.07, pow: 5 });
    m.color(GOLD, 0.3).tube([[-0.46, 0.415, 0.3], [0.46, 0.415, 0.3]], 0.03, sides);
    // pegs the bell and the wheel hang from, and feet
    m.color(GOLD, 0.2).tube([[RUN.bell[0], RUN.bell[1] + 0.2, 0], [RUN.bell[0], RUN.bell[1] + 0.19, 0.14]], 0.025, 5);
    m.tube([[RUN.wheel[0], RUN.wheel[1], 0], [RUN.wheel[0], RUN.wheel[1], 0.1]], 0.035, 5);
    for (const x of [-1.3, 1.3]) {
      m.color(C.lilac).lathe(x, -0.05, 0, [[0, 0.27], [0.11, 0.24], [0.2, 0.12], [0.3, 0.09]], S(d, 14, 10, 7));
    }
  },
};

// ---------------------------------------------------------------- the frog's lily pad, toss mat and beanbag basket (origin under the frog, facing +z)
/** where the five water lilies are, in the frog pad's own space (y: where their light sits) */
export const BUDS = Array.from({ length: 5 }, (_, k) => { const a = (k - 2) * 0.56; return [Math.sin(a) * 1.22, 0.24, Math.cos(a) * 1.22]; });
PROPS.gamefrogpad = {
  shadows: [],
  solids: [{ x: 0, z: -0.1, r: 0.72, y0: 0, y1: 1.45 }, { x: -0.95, z: 2.4, hx: 0.22, hz: 0.48, y0: 0, y1: 0.18, platform: 1 }],
  build(m, d) {
    m.ao = null;
    const g = S(d, 30, 18, 12);
    // the lily pad, with its notch at the back
    m.color(LEAF2).lathe(0, -0.05, 0, [[0, 0.95], [0.07, 1.04], [0.1, 0.98], [0.085, 0.01]], g);
    if (d < 2) for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU + 0.2;
      m.color(mix(LEAF2, W, 0.35)).tube([[0, 0.052, 0], [Math.sin(a) * 0.9, 0.05, Math.cos(a) * 0.9]], 0.012, 4);
    }
    // the toss mat: a flower to stand on
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU;
      m.color(k & 1 ? C.blush : mix(C.butter, W, 0.3), 0.08).lathe(Math.sin(a) * 0.36, -0.03 + (k & 1) * 0.002, 2.4 + Math.cos(a) * 0.36, [[0, 0.23], [0.045, 0.22], [0.052, 0.01]], S(d, 14, 10, 7));
    }
    m.color(mix(LEAF, W, 0.25), 0.1).lathe(0, -0.02, 2.4, [[0, 0.34], [0.055, 0.32], [0.062, 0.01]], S(d, 20, 14, 8));
    // two little webbed footprints, pointing at the frog
    if (d < 2) for (const x of [-0.11, 0.11]) {
      m.color(LEAF2, 0.15).ball(x, 0.045, 2.44, 0.055, 0.012, 0.08, 8, 4);
      for (const t of [-0.05, 0, 0.05]) m.ball(x + t, 0.045, 2.34 + Math.abs(t) * 0.3, 0.024, 0.012, 0.028, 6, 4);
    }
    // the basket beside it (local -x: it stands toward the front of the room once the pad is turned)
    m.color(WOOD); rbox(m, -0.95, -0.02, 2.4, 0.46, 0.18, 0.98, { seg: S(d, 20, 14, 10), bevel: 0.06, pow: 6 });
    m.color(WOOD2).tube([[-0.73, 0.17, 1.95], [-0.73, 0.17, 2.85], [-1.17, 0.17, 2.85], [-1.17, 0.17, 1.95], [-0.73, 0.17, 1.95]], 0.035, S(d, 7, 5, 4));
    // five water lilies round the front of the pad: one more lights up for every beanbag swallowed
    for (const [x, , z] of BUDS) {
      m.color(LEAF2).lathe(x, -0.03, z, [[0, 0.17], [0.05, 0.19], [0.06, 0.01]], S(d, 14, 10, 7));
      const n = S(d, 7, 5, 4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, at = (r, y) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
        m.color(i & 1 ? mix(C.blush, W, 0.25) : W, 0.12).loft([
          { p: at(0.035, 0.05), rx: 0.035, rz: 0.02 }, { p: at(0.12, 0.1), rx: 0.065, rz: 0.022 }, { p: at(0.165, 0.2), rx: 0.008, rz: 0.008 },
        ], S(d, 8, 6, 4));
      }
      m.color(C.butter, 0.5).ball(x, 0.11, z, 0.065, 0.06, 0.065, S(d, 10, 8, 6), S(d, 7, 5, 4));
    }
  },
};
// ---------------------------------------------------------------- the singing garden
export const FLOWER_COL = [C.rose, C.butter, C.mint, C.sky, C.lilac];
PROPS.gameflower = { // stalk, leaves and a mossy cushion; the singing head is rigged
  shadows: [],
  solids: [{ x: 0, z: -0.06, r: 0.24, y0: 0, y1: 1.3 }],
  build(m, d, v) {
    const k = Math.min(4, Math.floor(v * 5)), col = FLOWER_COL[k], sides = S(d, 8, 6, 4);
    m.color(mix(LEAF2, C.plum, 0.06)).lathe(0, -0.1, -0.06, [[0, 0.3], [0.16, 0.36], [0.27, 0.24], [0.31, 0.06]], S(d, 16, 11, 8));
    m.color(LEAF).tube([[0, 0.1, -0.06], [0.04, 0.55, -0.12], [0, 1.06, -0.1]], 0.05, sides, 0.038);
    for (const s of [-1, 1]) {
      const y = s > 0 ? 0.34 : 0.55;
      m.color(s > 0 ? LEAF : LEAF2, 0.05).loft([
        { p: [s * 0.03, y, -0.09], rx: 0.02, rz: 0.015 }, { p: [s * 0.17, y + 0.14, -0.05], rx: 0.11, rz: 0.028 },
        { p: [s * 0.34, y + 0.2, 0], rx: 0.085, rz: 0.022 }, { p: [s * 0.47, y + 0.17, 0.04], rx: 0.012, rz: 0.01 },
      ], S(d, 10, 7, 5));
    }
    if (d < 2) for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.7;
      m.color(mix(col, W, 0.4), 0.15).ball(Math.sin(a) * 0.28, 0.17, -0.06 + Math.cos(a) * 0.28, 0.06, 0.035, 0.06, 7, 4);
    }
  },
};
PROPS.gamepetal = { // the pad a child steps on to sing that flower's note
  shadows: [],
  solids: [{ x: 0, z: 0, r: 0.34, y0: -0.3, y1: 0.05, platform: 1 }],
  build(m, d, v) {
    const k = Math.min(4, Math.floor(v * 5)), col = FLOWER_COL[k];
    m.color(mix(col, C.plum, 0.18)).lathe(0, -0.03, 0, [[0, 0.36], [0.055, 0.345], [0.06, 0.3]], S(d, 24, 16, 10), { capB: false });
    m.set({ gloss: 0.8 }).color(col, 0.14).lathe(0, -0.02, 0, [[0, 0.32], [0.062, 0.3], [0.07, 0.01]], S(d, 24, 16, 10));
    m.set({ gloss: 0 });
    if (d === 2) return;
    const mark = k === 0 ? heartOutline(0.14, 16) : k === 1 ? starOutline(0.16, 0.075) : k === 2 ? starOutline(0.15, 0.09, 6) : k === 3 ? starOutline(0.16, 0.1, 4) : starOutline(0.15, 0.11, 8);
    m.color(mix(col, W, 0.7), 0.35).push(0, 0.053, 0);
    for (let i = 0; i < mark.length; i++) { const p = mark[i], q = mark[(i + 1) % mark.length]; m.tri3([0, 0, 0], [p[0], 0, -p[1]], [q[0], 0, -q[1]]); }
    m.pop();
  },
};

// ---------------------------------------------------------------- lamps and a cushion
PROPS.gamelamp = {
  shadows: [], solids: [{ x: 0, z: 0, r: 0.22, y0: 0, y1: 2.6 }], lamp: 2.85,
  build(m, d) {
    const g = S(d, 14, 9, 6);
    m.color(C.lilac).lathe(0, -0.05, 0, [[0, 0.32], [0.1, 0.3], [0.18, 0.1], [0.4, 0.06], [2.5, 0.045]], g);
    m.set({ gloss: 1 }).color(GOLD, 0.2).torus(0, 2.4, 0, 0.08, 0.025, g, 5, 0, TAU, 'y');
    m.set({ gloss: 0 }).color(hex('#FFF0B8'), 1).extrude(starOutline(0.38, 0.19), 0.16, 0, 2.85, 0);
    if (d < 2) { bowShape(m, 0, 2.34, 0.07, 0.2, C.rose, d); for (const s of [-1, 1]) m.color(C.plum, 0.1).ball(s * 0.075, 2.87, 0.085, 0.022, 0.03, 0.012, 6, 4); }
  },
};
PROPS.gamepuff = { // two heart cushions to flop on
  shadows: [], solids: [{ x: 0, z: 0, r: 0.52, y0: 0, y1: 0.42, platform: 1 }],
  build(m, d) {
    const g = S(d, 26, 16, 10);
    m.color(C.rose).lathe(0, -0.05, 0, [[0, 0.48], [0.1, 0.62], [0.24, 0.58], [0.29, 0.3]], g);
    m.color(C.blush).lathe(0, 0.2, 0, [[0, 0.36], [0.08, 0.48], [0.19, 0.44], [0.23, 0.02]], g);
    m.set({ gloss: 1 }).color(GOLD, 0.25).torus(0, 0.22, 0, 0.52, 0.02, g, S(d, 5, 4, 3), 0, TAU, 'y');
    m.set({ gloss: 0 });
    if (d < 2) for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + 0.6;
      m.color(CREAM, 0.2).extrude(heartOutline(0.09, 12), 0.04, Math.sin(a) * 0.6, 0.13, Math.cos(a) * 0.6);
    }
  },
};

for (const name of ['gamefloor', 'gamedance', 'gamelane', 'gamefrogpad', 'gamepetal']) PROPS[name].build = underfoot(PROPS[name].build);

// ---------------------------------------------------------------- layout
/** put the whole set into the world. star(x, z, up, y) as World.layout has it, or leave it out */
export function layoutGameroom(world, frame = FRAME, star = null) {
  const S_ = spots(frame), y = frame.y;
  const put = (type, a, b, o = {}) => { const [x, z] = toWorld(frame, a, b); return world.put(type, x, z, { ...o, y, ry: frame.ry + (o.ry || 0) }); };
  put('gamedance', S_.floor.a, S_.floor.b);
  put('gamelane', S_.lane.a, -S_.hd);
  put('gamerack', S_.rack.a, S_.rack.b);
  put('gamewall', S_.wall.a, S_.wall.b);
  put('gamemarble', S_.marble.a, S_.marble.b);
  put('gamefrogpad', S_.frog.a, S_.frog.b, { ry: S_.frog.yaw });
  S_.flowers.forEach(([a, b, yaw], k) => put('gameflower', a, b, { ry: yaw, v: (k + 0.5) / 5 }));
  S_.petals.forEach(([a, b], k) => put('gamepetal', a, b, { v: (k + 0.5) / 5 }));
  S_.buttons.forEach(({ a, b }, k) => put('gamebutton', a, b, { v: (k + 0.5) / 5 }));
  for (const [a, b] of S_.lamps) put('gamelamp', a, b);
  put('gamepuff', ...S_.puff);
  if (star) { const [x, z] = toWorld(frame, 2.9, S_.hd - 1.5); star(x, z, 1.2, y); }
}
