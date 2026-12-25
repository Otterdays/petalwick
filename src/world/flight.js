// Things to fly through: sky rings that point the way from one tall place to the next, and warm updrafts
// (a flower bed on the ground) that carry a glider up. The wind lanes and spouts of the high sky are in sky-paths.js. What they do is in src/game/flight.js.
import { TAU } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { PROPS } from './props.js';

export const RING_R = 2.6;
/** ring centres follow a real glide, a little higher each time to allow for the lift every ring gives */
export const ROUTES = [
  [[-52, 52, 2.8], [-62, 50.5, 14.5]],                                                             // Petal Spire to the Cloud Garden
  [[-93, 45.5, 27], [-118, 42.5, 24.6], [-143, 39.5, 22.2], [-168, 36.5, 19.8], [-193, 33.5, 17.4]], // the long soar to Rainbow Falls
  [[-66, 45.5, 46.5], [-59, 43, 65], [-51.5, 40, 83.5]],                                            // over the western Fairy Spire
  [[-20, 28, -20], [-25.5, 25, -30], [-30, 22, -38]],                                               // from the plaza to the cloud stairs
];
/** where the warm air rises: stand on the flowers, jump and hold */
export const UPDRAFTS = [
  { x: -16, z: -11, top: 33 }, { x: -36, z: 9, top: 55 }, { x: -193, z: 21, top: 34 }, { x: -47, z: 72, top: 42 },
  { x: 38, z: -50, top: 130, rise: 16 }, // the long one, up beside Cotton Hollow
];
export const UPDRAFT_R = 3.4;

const HUES = ['#FF7BAC', '#FFB36B', '#FFE08A', '#8FE3C8', '#7CCBFF', '#B79CFF'].map(hex);
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

PROPS.skyring = { // stands upright, you fly through along +z
  shadows: [], solids: [],
  build(m, d) {
    const seg = S(d, 7, 5, 3), sides = S(d, 5, 4, 3);
    for (let k = 0; k < 6; k++) m.color(HUES[k], 0.55).torus(0, 0, 0, RING_R, 0.2, seg, sides, k / 6 * TAU, (k + 1) / 6 * TAU);
    if (d > 1) return;
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU; m.color(C.white, 0.7).ball(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0, 0.3, 0.3, 0.3, S(d, 6, 5, 4), S(d, 4, 4, 3)); }
  },
};
PROPS.updraft = {
  shadows: [], solids: [],
  build(m, d) {
    const n = S(d, 12, 8, 6);
    m.color(C.butter, 0.35).lathe(0, 0, 0, [[0.02, 1.3], [0.14, 0.9], [0.18, 0.02]], S(d, 18, 10, 6), { capB: false });
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU;
      m.color(k & 1 ? C.blush : mix(C.lilac, C.white, 0.3), 0.25).ball(Math.sin(a) * 2.0, 0.1, Math.cos(a) * 2.0, 0.55, 0.14, 0.55, S(d, 7, 6, 5), S(d, 4, 3, 3));
      if (d < 2) m.color(C.white, 0.6).ball(Math.sin(a + 0.26) * 2.8, 0.14, Math.cos(a + 0.26) * 2.8, 0.14, 0.14, 0.14, S(d, 5, 5, 4), S(d, 3, 3, 3));
    }
  },
};

/** which way ring k of a route faces: toward the next one (the last looks back the way it came) */
export const ringHeading = (route, k) => {
  const a = route[Math.max(0, k === route.length - 1 ? k - 1 : k)], b = route[Math.min(route.length - 1, k === route.length - 1 ? k : k + 1)];
  return Math.atan2(b[0] - a[0], b[2] - a[2]);
};

export function layoutFlight(world) {
  for (const route of ROUTES) for (const [k, [x, y, z]] of route.entries()) world.put('skyring', x, z, { y, ry: ringHeading(route, k) });
  for (const u of UPDRAFTS) world.put('updraft', u.x, u.z);
}
