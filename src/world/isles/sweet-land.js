// Sweetwhirl Isle: the lie of the land. Pure numbers, no props: terrain.js reads this before anything is built.
// All coordinates here are local: 0, 0 is the middle of the isle. The coast and beach are made by terrain.js outside r - 14.
//
// The causeway arrives from -x -z and ends in the middle, so "straight ahead" for a child is +x +z. From there:
// the Celebration Cake across a chocolate river (ahead), the Soft-Serve Mountain (right), Gingerbread Lane (left).
import { fbm, lerp, smooth } from '../../core/math.js';
import { hex, mix } from '../../brand.js';

export const CAKE = { x: 26, z: 28 };
export const HILL = { x: -34, z: 26, r: 19, h: 10.5 };
export const KNOLL = { x: 6, z: -50, r: 12, h: 2.6 };
/** the chocolate river, spring to pond */
export const RIVER = [[-14, 44], [-8, 35], [-2, 27], [7, 20], [13, 13], [21, 5], [31, 1], [42, -6]];
export const POOLS = [{ x: -14, z: 44, r: 6.5 }, { x: 42, z: -6, r: 8 }];
export const CHOC = 2.75, BED = 2.12, BANK = 3.5; // heights of the chocolate, the river bed and the banks
/** biscuit paths that are only painted: a real path would press the hill and the river flat */
const PAINTED = [
  [[1, 1], [3.4, 7], [5.6, 11], [6.9, 12.8]],
  [[14.1, 19], [16, 20.2], [18, 21], [19.5, 21.5]],
  [[-14, 3], [-20, 4], [-23.5, 6]],
];
// where the built things stand (the props, the game and the ground all read these)
export const TEACUPS = { x: -38, z: -12 };
export const BAKERY = { x: 18, z: -5, ry: -0.55 };
export const HOUSE = { x: 36, z: -30, ry: -0.55 };
export const COTTAGES = [[23, -37, 0.35, 0.3], [45, -21, -1.2, 0.55], [19, -26, 0.95, 0.05]];
export const JELLIES = [[-6, -37, 1], [-11, -43, 0.85], [-2, -45, 1.15], [-13, -50, 0.95], [-5, -52, 0.8], [2, -37, 0.75]];
export const JETTY = { x: 24.4, z: -0.75, ry: Math.atan2(10, -4), hx: 1.5, hz: 5.2 };
/** floors and plates: nothing grows through these */
const BARE = [[TEACUPS.x, TEACUPS.z, 9], [HOUSE.x, HOUSE.z, 6.4], [BAKERY.x, BAKERY.z, 4.6], [JETTY.x, JETTY.z, 5], ...COTTAGES.map(([x, z]) => [x, z, 4]), ...JELLIES.map(([x, z, s]) => [x, z, 3 * s + 0.6])];
export const BRIDGE = { x: 10.5, z: 15.9, ux: 0.76, uz: 0.65, half: 5.6 }; // middle, and the way across

const toSeg = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const toLine = (x, z, line) => { let d = 1e9; for (let k = 1; k < line.length; k++) d = Math.min(d, toSeg(x, z, line[k - 1], line[k])); return d; };
export const toRiver = (x, z) => toLine(x, z, RIVER);
/** how far from the middle of the river; the two pools count as a wide part of it */
export const riverDist = (x, z) => {
  let d = toLine(x, z, RIVER);
  for (const p of POOLS) d = Math.min(d, Math.max(0, Math.hypot(x - p.x, z - p.z) - (p.r - 3.2)));
  return d;
};
/** the soft-serve mountain: how much it adds at a point */
const hill = (x, z) => {
  const dx = x - HILL.x, dz = z - HILL.z, d = Math.hypot(dx, dz);
  if (d >= HILL.r) return 0;
  const a = Math.atan2(dz, dx), ridge = 0.95 * Math.sin(a * 3 + d * 0.55) * smooth(7, 11, d) * (1 - smooth(14, HILL.r, d));
  return HILL.h * (1 - smooth(6.4, HILL.r, d)) + ridge;
};

const FUDGE = hex('#A8674F'), FUDGE2 = hex('#8E5443'), RIM = hex('#FFE9D2');
const VANILLA = hex('#FFF0C8'), STRAW = hex('#FFB2CC');
const LAWN_PINK = hex('#FFD3E6'), LAWN_MINT = hex('#B9EED3'), LAWN_LILAC = hex('#E3D4FF');
const BISCUIT = hex('#F5CF9E'), BISCUIT2 = hex('#EBBB85'), PIPE = hex('#FF93BC');

export default {
  id: 'sweet', name: 'Sweetwhirl Isle', icon: '🧁', x: 260, z: 234, r: 78, color: '#FF9BC4', grass: '#BFF0D2',
  lantern: [0, 12],                     // where its Heart Lantern stands
  way: [[112,82],[148,122],[196,172],[232,208],[260,234]], // the causeway from the first island, in world coordinates
  paths: [[[0, 0], [10, -8], [20, -17], [29, -23]], [[0, 0], [-10, -4], [-20, -7], [-28, -10]]], // to Gingerbread Lane, to the teacups
  /** height in metres at a local point; q = distance from the middle */
  land(x, z, q) {
    let h = 3.4 + (fbm(x * 0.03 + 260, z * 0.03 + 234, 3) - 0.5) * 3 * Math.min(1, q / 30);
    const flat = (cx, cz, r0, r1, to = BANK) => { const d = Math.hypot(x - cx, z - cz); if (d < r1) h = lerp(to, h, smooth(r0, r1, d)); };
    const k = Math.hypot(x - KNOLL.x, z - KNOLL.z); if (k < KNOLL.r) h += KNOLL.h * (1 - smooth(2, KNOLL.r, k));
    flat(CAKE.x, CAKE.z, 13.5, 20);      // the cake plate
    flat(-38, -12, 8.5, 14);             // teacups
    flat(31, -27, 13, 20);               // the lane
    flat(18, -5, 5.5, 10);               // the baking table
    flat(-6, -44, 9, 15);                // the jelly field
    const m = hill(x, z); if (m > 0) h = Math.max(h, BANK) + m;
    const dr = riverDist(x, z);
    if (dr < 10) { h = lerp(BANK, h, smooth(5, 10, dr)); h = lerp(BED, h, smooth(2.4, 5, dr)); }
    return h;
  },
  /** paint your own ground: return { c: [r, g, b], k: how strongly 0..1, grow: flowers 0..1 }, or null for grass */
  ground(x, z, h, n1, n2) {
    const own = paint(x, z, n1, n2);
    if (BARE.some(([bx, bz, r]) => (x - bx) ** 2 + (z - bz) ** 2 < r * r)) own.grow = 0;
    return own;
  },
};
function paint(x, z, n1, n2) {
  const dr = riverDist(x, z);
  if (dr < 4.3) return { c: mix(FUDGE, FUDGE2, n2), k: 1, grow: 0 };
  if (dr < 5.1) return { c: mix(RIM, PIPE, Math.max(0, Math.sin((x + z) * 2.4)) * 0.45), k: 1, grow: 0 };
  const d = Math.hypot(x - HILL.x, z - HILL.z);
  if (d < HILL.r + 2) { // vanilla and strawberry, twisting up to the top
    const a = Math.atan2(z - HILL.z, x - HILL.x), s = smooth(-0.3, 0.3, Math.sin(a * 3 - d * 0.55));
    const k = 1 - smooth(HILL.r - 3.5, HILL.r + 2, d);
    return { c: mix(VANILLA, STRAW, s), k, grow: 1 - k };
  }
  let path = 1e9; for (const line of PAINTED) path = Math.min(path, toLine(x, z, line));
  if (path < 2.9) {
    const c = path < 2.2 ? mix(BISCUIT, BISCUIT2, smooth(0.35, 0.75, n2)) : PIPE;
    return { c, k: path < 2.2 ? 1 : 1 - smooth(2.5, 2.9, path), grow: 0 };
  }
  const cd = Math.hypot(x - CAKE.x, z - CAKE.z);
  if (cd < 16.5) { // a lace doily under the cake
    const a = Math.atan2(z - CAKE.z, x - CAKE.x), lace = 14.2 + Math.abs(Math.sin(a * 16)) * 1.3;
    if (cd < lace) return { c: mix(RIM, LAWN_PINK, smooth(12.6, 13, cd) * (1 - smooth(13.3, 13.7, cd))), k: 1, grow: 0 };
  }
  // everywhere else: sugar lawns in three soft flavours
  const pink = smooth(0.56, 0.66, n1), lilac = 1 - smooth(0.34, 0.44, n1);
  if (pink > 0) return { c: LAWN_PINK, k: pink * 0.7, grow: 1 };
  if (lilac > 0) return { c: LAWN_LILAC, k: lilac * 0.65, grow: 1 };
  return { c: LAWN_MINT, k: 0.25, grow: 0.9 };
}
