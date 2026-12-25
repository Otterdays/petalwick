// Moonpetal Isle: where everything is, in the isle's own metres (0, 0 = the middle). Pure numbers, so the
// land, the props, the game and the tests all read the same map. The causeway comes in from +x, +z.
import { TAU } from '../../core/math.js';

const toward = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);

/** the Moonpetal Observatory on its two terraces. ry turns its front (+z) to the causeway */
export const OBS = { x: -32, z: -18, ry: toward(-32, -18, 45, 26), top: 17, foot: 29, floor: 0.5, balcony: 8, pillars: 10, pillarR: 8.6, drumR: 6.05 };
/** the ramp round the outside, from the terrace up to the balcony. Angles are from the front, toward +x */
export const RAMP = { r: 12.25, half: 1.15, a0: 0.62, a1: 3.25, steps: 28, landing: 3 };
export const RAMP_STEP = (RAMP.a1 - RAMP.a0) / RAMP.steps;

/** the crater pool and its stepping moons: [dx, dz, height above the sea] from its middle */
export const POOL = { x: 24, z: -32, r: 9, rim: 14 };
export const MOON_R = 1.35;
export const MOONS = [[-6.6, 4.4, 0.1], [-3.6, 2.3, 0.55], [-0.6, 0.3, 0.95], [2.4, -1.9, 1.35], [5.6, -0.8, 1], [6, 2.6, 0.6], [3, 5, 0.2], [-2.9, -3.8, 0.75], [0.8, -6, 1.6]];

/** seven singing crystals in a ring: their own note, colour and height */
export const CHOIR = { x: -2, z: -34, r: 6.5, n: 7 };
export const choirAt = (k) => { const a = (k / CHOIR.n) * TAU + 0.45; return [CHOIR.x + Math.sin(a) * CHOIR.r, CHOIR.z + Math.cos(a) * CHOIR.r]; };

/** giant moonflowers: [x, z, height of the flower's heart, where its leaf stair starts] */
export const FLOWERS = [[6, 30, 1.6, -2.8], [16, 38, 2.8, -2.5], [8, 49, 4, -3], [22, 51, 5.2, -2.3], [-2, 54, 6.4, 2.75]];
export const LEAF = { r: 2.85, size: 1.05, turn: 0.345, head: 2.3, rise: 0.45 };
export const leafCount = (h) => Math.ceil(h / LEAF.rise) - 1;
/** the direction the stair arrives at the flower from */
export const arrival = ([, , h, a0]) => a0 + (leafCount(h) - 0.5) * LEAF.turn;

/** the lantern tree: ten hooks, and the constellation that lights above it */
export const WILLOW = { x: -14, z: 36, hooks: 10, hr: 3.9, hy: 3.25 };
export const hookAt = (k) => { const a = (k / WILLOW.hooks) * TAU + 0.3; return [WILLOW.x + Math.sin(a) * WILLOW.hr, WILLOW.z + Math.cos(a) * WILLOW.hr]; };

export const CAVE = { x: -40, z: 26, r: 7.2, door: 0.44, ry: toward(-40, 26, -12, 10) };
export const DOCK = { x: 28, z: -7, r: 4.2, deck: 0.45 };
export const ARCH = { x: 43, z: 24.8, half: 6.4, ry: toward(0, 0, 45, 26) };
/** the moon boat's round: [x, z, height above the sea]. It starts and ends over its landing pad */
export const VOYAGE = [[44, -2, 11], [52, 24, 17], [34, 48, 19], [0, 62, 19], [-34, 50, 19], [-56, 22, 20], [-58, -18, 25], [-36, -50, 22], [-2, -57, 16], [30, -45, 12], [40, -22, 9]];

/** the little places: stars hang near them and the tests walk to them */
export const PLAZA = { x: 0, z: 4, r: 12 };
