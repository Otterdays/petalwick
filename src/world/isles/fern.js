// Fernwild Isle: what stands on it. Shapes go into PROPS, layout() places them.
// Plants are in fern-flora.js, everything built in fern-places.js, the measurements in fern-land.js.
import { TAU, rng } from '../../core/math.js';
import land, { HILL, FALLS, POOL, POND, STREAM, NEST, DRUMS, PERCH, TREES, RAMP_FOOT, MUD, LOOP, along, gridHeight, trailAt } from './fern-land.js';
import './fern-flora.js';
import { CANOPY_AT, SLIDE_PATH } from './fern-places.js';

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [['bunny', -34, 40, 3], ['hedgehog', 39, -35, 3], ['deer', -48, -29, 3], ['crab', 30, 61, 3]];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'hearthill', icon: '🌋', name: 'Heart Hill', x: HILL.x, z: HILL.z, r: 22, y: null },
  { key: 'splashcave', icon: '💦', name: 'Splash Cave', x: (FALLS.x + POOL.x) / 2, z: (FALLS.z + POOL.z) / 2, r: 11, y: null },
  { key: 'eggnest', icon: '🥚', name: 'Egg Nest', x: NEST.x, z: NEST.z, r: 9, y: null },
  { key: 'drumring', icon: '🥁', name: 'Drum Ring', x: DRUMS.x, z: DRUMS.z, r: 9, y: null },
];

/** where drum k stands, local */
export const drumAt = (k) => { const a = (k / DRUMS.n) * TAU + 0.5; return [DRUMS.x + Math.cos(a) * DRUMS.r, DRUMS.z + Math.sin(a) * DRUMS.r]; };

// [x, z, size] by hand: framed round the walk, never on it
const BLOOMS = [[-1, 61, 1.1], [28, 57, 0.95], [60.5, 23, 1.05], [-59, -7, 1], [-45, -40, 0.9], [46, -43, 1.15], [-14, 4, 0.72]];
const SPLITS = [[-36, -27, 1.1], [-11, 44, 0.8], [1, 39, 0.75], [-37, 35.5, 0.8], [42, 30, 1], [47, -17, 1.05], [23, -46, 1.15], [-15, -45, 1], [-60, 21, 1.1], [62, -13, 1]];
const FRONDS = [[-10, -17, 1], [17, -11, 0.85], [-39, -13, 1.15], [-23, -28, 1.1], [-38.5, 27, 0.9], [-22, 40, 0.85], [12, 39, 0.8], [17, 41.5, 0.9], [44, 11, 1], [41, 25, 0.8], [20, -44, 1], [37, -37, 1.1], [-5, -50, 1], [-30, -35, 1.2], [-55, -22, 1], [55, 33, 1.1]];
const PALMS = [[-57, 33], [-58, -28], [-30, -58], [61, -26], [45, 52], [-48, 47], [62, 6], [8, 64]];

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star, isle = land) {
  const r = rng(6509), at = (x, z) => world.height(isle.x + x, isle.z + z);

  put('ferncrater', HILL.x, HILL.z);
  put('ferncanopy', CANOPY_AT[0], CANOPY_AT[1], { y: CANOPY_AT[2] });
  put('fernfalls', FALLS.x, FALLS.z, { ry: FALLS.ry });
  put('fernpool', POOL.x, POOL.z);
  put('fernnest', NEST.x, NEST.z);
  for (let k = 0; k < DRUMS.n; k++) { const [x, z] = drumAt(k); put('ferndrum', x, z, { v: (k + 0.5) / 6, ry: k * 1.1 }); }
  put('fernmud', SLIDE_PATH.x0, SLIDE_PATH.z0, { y: SLIDE_PATH.y0 });
  put('fernperch', PERCH.x, PERCH.z, { ry: 0.3 });

  for (const [k, [x, z, s]] of BLOOMS.entries()) put('fernbloom', x, z, { s, v: ((k % 6) + 0.5) / 6, ry: Math.atan2(-x, -z + 20) }); // every face turned inwards
  for (const [x, z, s] of SPLITS) put('fernmonstera', x, z, { s, v: r(), ry: r() * TAU });
  for (const [x, z, s] of FRONDS) put('fernfrond', x, z, { s, v: r(), ry: r() * TAU });
  for (const [x, z] of PALMS) put('palm', x, z, { s: 1.25 + r() * 0.35, v: r(), ry: r() * TAU });

  // little clumps: thick on the hill's skirts and the stream banks, never where feet or water go
  const clear = (x, z) => along(LOOP, x, z) > 2.6 && world.T.pathDist(isle.x + x, isle.z + z) > 4.4 && Math.hypot(x, z - 12) > 6 && Math.hypot(x - DRUMS.x, z - DRUMS.z) > 6.4
    && Math.hypot(x - NEST.x, z - NEST.z) > 5.4 && Math.hypot(x - POOL.x, z - POOL.z) > POOL.r + 1 && along(STREAM, x, z) > 2 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 1
    && along(MUD, x, z) > 2.6 && Math.hypot(x - FALLS.x, z - FALLS.z) > 7 && Math.hypot(x - PERCH.x, z - PERCH.z) > 3.4 && RAMP_FOOT.every(([a, b]) => Math.hypot(x - a, z - b) > 3.5)
    && Math.hypot(x - HILL.x, z - HILL.z) > HILL.rim + 4 && TREES.every(([a, b]) => Math.hypot(x - a, z - b) > 2.2);
  let made = 0;
  for (let k = 0; k < 900 && made < 30; k++) {
    let x, z;
    if (k & 1) { const a = r() * TAU, d = 14 + r() * 13; x = HILL.x + Math.cos(a) * d; z = HILL.z + Math.sin(a) * d; }
    else { const a = r() * TAU, d = 12 + Math.sqrt(r()) * 50; x = Math.cos(a) * d; z = Math.sin(a) * d; }
    if (!clear(x, z) || at(x, z) < 2.4) continue;
    put('fernsprout', x, z, { v: r(), s: 0.8 + r() * 0.7, ry: r() * TAU }); made++;
  }

  // --- wish stars, each somewhere worth going
  const falls = (a, b) => [FALLS.x + a * Math.cos(FALLS.ry) + b * Math.sin(FALLS.ry), FALLS.z - a * Math.sin(FALLS.ry) + b * Math.cos(FALLS.ry)];
  { const [x, z] = falls(0, -1.2); star(x, z, 1.2, at(x, z)); }                                   // in the cave behind the water
  star(-32, -0.8, 1.2, at(-32, -0.8));                                                            // over the stream
  star(HILL.x, HILL.z, 1.5, at(HILL.x, HILL.z) + 0.4);                                             // in the crater
  for (const a of [0.2, 2.6]) { const x = HILL.x + Math.cos(a) * 5.4, z = HILL.z + Math.sin(a) * 5.4; star(x, z, 1.3, at(x, z)); }
  for (const s of [0.28, 0.62]) { const [x, z] = trailAt(s); star(x, z, 1.3, at(x, z)); }         // up the winding trail
  for (const [k, [x, z, h]] of TREES.entries()) star(x + (k === 1 ? 2.2 : -2.0), z + 1.1, 1.3, CANOPY_AT[2] + h); // the canopy decks
  star((TREES[0][0] + TREES[1][0]) / 2, (TREES[0][1] + TREES[1][1]) / 2, 1.3, CANOPY_AT[2] + (TREES[0][2] + TREES[1][2]) / 2); // and the long bridge
  for (const k of [16, 32]) { const [x, z] = SLIDE_PATH.pts[k]; star(x, z, 1.25, gridHeight(x, z)); } // caught while sliding
  star(NEST.x, NEST.z, 1.2, at(NEST.x, NEST.z));
  star(DRUMS.x, DRUMS.z, 1.3, at(DRUMS.x, DRUMS.z));
  star(-53.5, -5, 1.3, at(-53.5, -5));                                                            // behind the flowers
  star(55, 21, 1.3, at(55, 21));
}
