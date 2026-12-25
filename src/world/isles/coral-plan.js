// Where things are on Coral Crown Lagoon, in numbers both the props and the game use.
// x, z are local to the isle; y is metres above the sea.
import { TAU } from '../../core/math.js';
import { at, GROUND, ENTRY, TOWER, TWIN, SHIP, PIT, FOUNT, HUTS } from './coral-land.js';

export { at, GROUND, ENTRY, TOWER, TWIN, SHIP, PIT, FOUNT, HUTS };

/** a local point of something standing at (cx, cz) turned ry, as [x, z] on the isle */
export const turned = (cx, cz, ry, lx, lz) => [cx + lx * Math.cos(ry) + lz * Math.sin(ry), cz - lx * Math.sin(ry) + lz * Math.cos(ry)];
const rad = (deg) => (deg * Math.PI) / 180;
/** turned so its front looks at the middle of the lagoon */
export const inward = ([x, z]) => Math.atan2(-x, -z);

// ---------------------------------------------------------------- the palace and the pearl bridge
export const PALACE_RY = rad(ENTRY);
export const DECK = { y: 2.4, r: 11.2 }, DAIS = { y: 4.4, hx: 3.4, z0: -0.9, z1: 3.0 };
export const BRIDGE = { foot: 36, low: GROUND, crest: 4.92, from: 19, to: 24, w: 4 };
export const SWIM_STEPS = [-100, 100]; // bearings in the palace's own frame
/** five places to sit, palace frame: [x, seat height, z] */
export const THRONES = [[0, 5.15, 0.85], [-1.45, 4.97, 1.15], [1.45, 4.97, 1.15], [-2.7, 4.92, 1.6], [2.7, 4.92, 1.6]];
export const palaceAt = (lx, lz) => turned(0, 0, PALACE_RY, lx, lz);

// ---------------------------------------------------------------- slides. Points are [x, y, z] on the isle
export const TOWER_TOP = GROUND + 40 * 0.28;                        // 13.8
export const TOWER_DIR = [-TOWER[0] / 57, -TOWER[1] / 57];          // towards the lagoon
export const TOWER_A = Math.atan2(TOWER_DIR[0], TOWER_DIR[1]);
export const RAMP_A0 = TOWER_A - 0.75;                              // where the spiral ramp starts
const out = (d) => [TOWER[0] + TOWER_DIR[0] * d, TOWER[1] + TOWER_DIR[1] * d];
const P = ([x, z], y) => [x, y, z];
export const LONG_SLIDE = [P(out(3.6), TOWER_TOP), P(out(6.5), 13.3), [43, 11.8, -10], [40, 10.4, -2], [43, 9.2, 6], [49, 8, 12],
  [42, 6.8, 15], [36, 5.8, 9], [37, 4.8, -1], [35, 3.8, -10], [32, 2.7, -12], [28.5, 1.4, -10], [24.8, 0.3, -7.6]];

export const TWIN_RY = inward(TWIN);
export const TWIN_TOP = GROUND + 20 * 0.28;                         // 8.2
export const twinAt = (lx, lz) => turned(TWIN[0], TWIN[1], TWIN_RY, lx, lz);
export const TWIN_LANES = [-1, 1].map((s) => [[1.5, TWIN_TOP, 2.2], [1.5, 7.6, 5], [2.3, 5.9, 10], [1.1, 4.6, 15], [2.1, 3, 20], [1.6, 1.3, 24.5], [1.7, 0.3, 28]]
  .map(([x, y, z]) => P(twinAt(s * x, z), y)));

export const SHIP_RY = inward(SHIP);
export const shipAt = (lx, lz) => turned(SHIP[0], SHIP[1], SHIP_RY, lx, lz);
export const SHIP_DECK = GROUND + 3;
export const PORT_SLIDE = [[-4, SHIP_DECK, 2.8], [-4.1, 4.9, 4.4], [-5.2, 3.9, 6.4], [-6.9, 3.2, 7.8], [-8.8, 2.85, 7.9]].map(([x, y, z]) => P(shipAt(x, z), y));

/** every slide: its path, half the width children spread over, and how it looks */
export const SLIDES = [
  { id: 'long', path: LONG_SLIDE, lanes: [-0.7, 0.7], width: 3.1, splash: true },
  { id: 'twinA', path: TWIN_LANES[0], lanes: [-0.25, 0.25], width: 2, splash: true },
  { id: 'twinB', path: TWIN_LANES[1], lanes: [-0.25, 0.25], width: 2, splash: true },
  { id: 'porthole', path: PORT_SLIDE, lanes: [0], width: 1.8, splash: false },
];

// ---------------------------------------------------------------- the turtle's swim
export const TURTLE = { r: 20.5, dock: rad(270), speed: 5.2 };
export const JETTY = { from: 33.2, to: 23.5, y: 0.6, bearing: 270 };

// ---------------------------------------------------------------- clams, fountain, sandcastle, hammocks
export const CLAMS = [188, 201, 214, 227, 240].map((deg) => ({ p: at(deg, 33.5), ry: rad(deg) }));
export const PADS = Array.from({ length: 5 }, (_, k) => [FOUNT[0] + Math.sin(k * TAU / 5 + 0.3) * 4.6, FOUNT[1] + Math.cos(k * TAU / 5 + 0.3) * 4.6]);
export const TOWERS = Array.from({ length: 12 }, (_, k) => {
  const a = (k / 12) * TAU + 0.26; return [PIT[0] + Math.sin(a) * 5.4, PIT[1] + Math.cos(a) * 5.4];
});

export const HUT_DECK = GROUND + 3;
export const hutAt = (k, lx, lz) => turned(HUTS[k][0], HUTS[k][1], inward(HUTS[k]), lx, lz);
export const PALM_HAMMOCK = at(198, 62);
const hang = (k, x) => { const [X, Z] = hutAt(k, x, 2.9); return { x: X, z: Z, y: HUT_DECK, ry: inward(HUTS[k]) }; };
/** swinging beds: each hangs between two posts along its own local x */
export const HAMMOCKS = [hang(0, -2.3), hang(1, -2.3), hang(1, 2.3), hang(2, -2.3),
  { x: PALM_HAMMOCK[0], z: PALM_HAMMOCK[1], y: GROUND, ry: inward(PALM_HAMMOCK) }];
