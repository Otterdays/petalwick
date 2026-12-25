// The airship's measurements, shared by its shapes, its solids, its game and its test.
// Ship space: +z is the prow, x = across, y = 0 is the one floor level of the rooms and the promenade deck.
import { TAU, clamp, lerp } from '../core/math.js';

/** where the ship hangs. ry turns it so the plaza sees its side and the cloud whale passes clear */
export const SHIP = { x: 96, y: 36, z: 96, ry: -Math.PI / 4 };
const CS = Math.cos(SHIP.ry), SN = Math.sin(SHIP.ry);
/** ship space to world */
export const shipXZ = (a, b) => [SHIP.x + a * CS + b * SN, SHIP.z - a * SN + b * CS];
export const toShip = (x, y, z) => { const dx = x - SHIP.x, dz = z - SHIP.z; return [dx * CS - dz * SN, y - SHIP.y, dx * SN + dz * CS]; };
export const shipPoint = (a, h, b) => { const [x, z] = shipXZ(a, b); return [x, SHIP.y + h, z]; };

export const WALL = 0.3;
/** the five rooms, stern to prow: inner half width, from, to, ceiling */
export const ROOMS = {
  bed: { x: 8, z0: -24, z1: -15, h: 5.8, name: 'Starry Bunk Room' },
  galley: { x: 8, z0: -14.7, z1: -7, h: 5.8, name: 'Cake Galley' },
  hall: { x: 8, z0: -6.7, z1: 6, h: 8.2, name: 'Grand Hall' },
  game: { x: 8, z0: 6.3, z1: 18.3, h: 7, name: 'Game Room' },
  bridge: { x: 7, z0: 18.6, z1: 26, h: 6, name: 'Bridge' },
};
/** the doorways, all open: half width, where the straight sides end, how high the arch goes above that */
export const DOOR = { cross: { w: 4.2, top: 3.1, rise: 0.9 }, side: { w: 2, top: 3.4, rise: 0.9 }, wing: { w: 1.7, top: 3.2, rise: 0.9 } };
export const SIDE_DOORS = { hall: 3, bridge: 22 };

/** the game room's clear floor, for whoever puts games in it: centre of the floor, size, turn (local +x is w, +z is d) */
const GAME_MID = 12.3;
export const GAMEROOM = { x: shipXZ(0, GAME_MID)[0], y: SHIP.y, z: shipXZ(0, GAME_MID)[1], ry: SHIP.ry, w: 14, d: 10.4 };

// ---------------------------------------------------------------- the deck
export const STERN = -30, PROW = 36, BEAM = 11.6;
/** half the width of the deck at z */
export function deckHalf(z) {
  if (z <= STERN || z >= PROW) return 0;
  if (z < -22) return BEAM * Math.sqrt(1 - ((-22 - z) / (-22 - STERN)) ** 2);
  if (z > 20) return BEAM * (1 - ((z - 20) / (PROW - 20)) ** 2) ** 0.75;
  return BEAM;
}
/** points round the deck edge, `inset` metres in, about `step` apart, closed */
export function deckEdge(step = 1.7, inset = 0.14) {
  const fine = [], n = 400;
  for (let k = 0; k <= n; k++) { const z = STERN + ((PROW - STERN) * (1 - Math.cos((k / n) * Math.PI))) / 2; fine.push([deckHalf(z), z]); }
  const loop = [...fine, ...fine.slice(1, -1).reverse().map(([x, z]) => [-x, z])];
  let total = 0; const len = loop.map((p, k) => { const q = loop[(k + 1) % loop.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); total += l; return l; });
  const count = Math.round(total / step), out = [];
  for (let k = 0, i = 0, at = 0; k < count; k++) {
    const want = (k / count) * total;
    while (at + len[i] < want) at += len[i++];
    const p = loop[i], q = loop[(i + 1) % loop.length], t = (want - at) / (len[i] || 1);
    out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]);
  }
  return out.map(([x, z]) => { const r = Math.hypot(x, z - clamp(z, -14, 14)) || 1; return [x - (x / r) * inset, z - ((z - clamp(z, -14, 14)) / r) * inset]; });
}

/** deck lamp posts: they carry the lanterns that change colour */
export const LAMPS = [
  ...[-19, -8, 9, 17].flatMap((z) => [[-10.9, z], [10.9, z]]),
  [-7.6, 29], [7.6, 29], [-2.6, 34], [2.6, 34], [-6.6, -28], [6.6, -28],
];
export const LAMP_H = 2.6;

// ---------------------------------------------------------------- the balloon
export const ENV = { y: 21, z: -1, f: 32, b: 33, rx: 12.6, ry: 10.6 };
export const envProfile = (t) => (t >= 0 ? Math.max(0, 1 - t ** 2.3) ** 0.6 : Math.max(0, 1 - t * t) ** 0.72);
const gore = (th) => 1 + 0.05 * (Math.sqrt(Math.abs(Math.sin(th * 6))) - 0.65);
/** a point on the envelope: t = -1 tail .. 1 nose, th = 0 underneath, PI/2 starboard, PI on top */
export function envPoint(t, th, lift = 0) {
  const r = envProfile(t), g = gore(th);
  return [(ENV.rx * r * g + lift) * Math.sin(th), ENV.y - (ENV.ry * r * g + lift) * Math.cos(th), ENV.z + t * (t < 0 ? ENV.b : ENV.f)];
}

// ---------------------------------------------------------------- ways up and down (ground spots in ship space)
export const LIFT = { x: -17, z: 0, seats: 5, ring: 2.1, land: (k) => [-10, -3 + k * 2.1] };
export const LAUNCH = { x: 17, z: 11, land: (k) => [9.8, 5.6 + k * 1.3] };
export const SLIDE = { x: 0, z: -41, entry: [0, -28.4] };
/** the helter-skelter: points from the stern tip down to the ground. `low` = ground height at the end, ship space */
export function slidePath(low, n = 140) {
  const turns = 3.5 * Math.PI, pts = [[0, 0.15, -28.4], [0, 0.85, -29.3]];
  for (let k = 0; k <= n; k++) {
    const u = k / n, a = u * turns, r = 11 - 3 * Math.min(1, a / 1.6), down = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
    pts.push([Math.sin(a) * r, lerp(1.25, low + 0.55, down), SLIDE.z + Math.cos(a) * r]);
  }
  const end = pts[pts.length - 1];
  for (let k = 1; k <= 5; k++) pts.push([end[0], lerp(end[1], low + 0.3, k / 5), end[2] + k * 0.9]);
  return pts;
}
export const slideEnd = () => [-8, SLIDE.z + 4.5];
