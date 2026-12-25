// Starspin Fair in numbers: where everything stands. Pure data and sums, no props, no DOM:
// the land, the props and the game all read it, so nothing can drift apart. Local coordinates.
import { fbm, smooth, lerp } from '../../core/math.js';

export const ISLE = { x: 317, z: -148, r: 78 };
export const G = 3.4;                 // the height of the fairground
export const LANTERN = [0, 12];

// gentle hills for the coaster to run over: x, z, radius, height
export const HILLS = [[47, -37, 16, 4], [53, 41, 14, 3.5], [-5, -58, 14, 3], [-52, -17, 13, 2.6]];
export function land(x, z, q) {
  let h = G + (fbm(x * 0.05 + 317, z * 0.05 - 148, 3) - 0.5) * 1.8 * smooth(50, 62, q);
  for (const [hx, hz, r, a] of HILLS) { const d = Math.hypot(x - hx, z - hz); if (d < r) h += a * (0.5 + 0.5 * Math.cos(Math.PI * d / r)); }
  return h;
}
/** the ground at a local point, as terrain.js makes it (the soft beach included, the path pressing left out) */
export function groundAt(x, z) {
  const q = Math.hypot(x, z), a = Math.atan2(z, x), R = ISLE.r + 5 * Math.sin(a * 3 + ISLE.x) + 3 * Math.sin(a * 7 + ISLE.z);
  return lerp(land(x, z, q), -9, smooth(R - 14, R + 14, q));
}

export const ARCH = { x: -44, z: 24 };              // over the causeway, facing whoever arrives
export const TENT = { x: -31, z: -20, r: 10, ry: 0.86, wall: 3.4 };
export const RINK = { x: -38, z: 1, r: 8.5 };
export const BALLOONS = { x: -23, z: 2 };
export const POPCORN = { x: -31, z: 31 };
export const FLOSS = { x: -20, z: 25 };
export const SWINGS = { x: -12, z: 39, low: 5.6, high: 10.8, arm: 3.6, chain: 4.6, seats: 6 };
export const SWAN = { x: 13, z: 40, pivot: 7.4, len: 5.8 };
export const CUPS = { x: 19, z: -5, r: 5.2, deck: 0.42, cup: 2.75, seats: 6, n: 3 };
export const BUMPER = { x: 26, z: 19, r: 7.6, n: 6 };
export const BUTTON = { x: 12, z: 14 };
export const BOUNCE = { x: 32, z: -4, r: 2.1 };
export const STATION = { z: -42, x0: -9.5, x1: 10.5, z0: -40.95, z1: -36.2, top: 0.56 };
export const PATHS = [
  [[0, 0], [0.5, -14], [0, -26], [0, -34.5]],
  [[-2, 1], [-9, 11], [-9, 26], [-12, 30.5]],
];
