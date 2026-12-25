// Sweetwhirl Isle: what stands on it. Shapes are in sweet-cake.js and sweet-props.js; layout() places them.
import { TAU, rng } from '../../core/math.js';
import { CAKE, TOP_Y, TOP_R, BIG_CANDLE, SPIRAL, SLIDE, slidePoint } from './sweet-cake.js';
import { RIVER_AT, riverLine, JETTY, HOUSE_BED, CUPCAKE } from './sweet-props.js';
import LAND, { HILL, POOLS, BRIDGE, CHOC, BANK, riverDist } from './sweet-land.js';

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [['penguin', -37, 31, 5], ['bunny', 8, -38, 5], ['cat', 27, -18, 3], ['deer', 48, 14, 4], ['hedgehog', -24, -36, 3]];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'sweetcake', icon: '🎂', name: 'Celebration Cake', x: CAKE.x, z: CAKE.z, r: 15, y: null },
  { key: 'sweetpeak', icon: '🍦', name: 'Soft-Serve Peak', x: HILL.x, z: HILL.z, r: 20, y: null },
  { key: 'sweetriver', icon: '🍫', name: 'Chocolate River', x: 14, z: 10, r: 12, y: null },
  { key: 'sweetlane', icon: '🍪', name: 'Gingerbread Lane', x: 31, z: -28, r: 15, y: null },
];

// where the things you can do are (the game reads these)
export const TEACUPS = { x: -38, z: -12 };
export const BAKERY = { x: 18, z: -5, ry: -0.55 };
export const HOUSE = { x: 36, z: -30, ry: -0.55 };
export const COTTAGES = [[23, -37, 0.35, 0.3], [45, -21, -1.2, 0.55], [19, -26, 0.95, 0.05]];
export const JELLIES = [[-6, -37, 1], [-11, -43, 0.85], [-2, -45, 1.15], [-13, -50, 0.95], [-5, -52, 0.8], [3, -38, 0.75], [-14, -35, 0.7]];
export const STONES = [-4.1, -2.05, 0, 2.05, 4.1].map((o) => [-5 + o * 0.8, 31 + o * 0.6]);
const DONUT = [-33, -33];
const LAMPS = [[4, -6.4], [15, -16], [26, -23.5], [-7.6, 0.4], [-19, -9.8], [-30, -2], [0.4, 8], [14, 24.5], [30, -34], [-17, 5.5], [-31, -26.5], [-26, -35]];
const GUMDROPS = [[-10, -24], [11, -30], [42, 11], [-47, -2], [-22, -20], [44, -34], [13, -46], [-56, 14], [8, 51], [38, 46], [-50, 40], [52, 4]];

/** keep trees off everything else */
const clear = (x, z, gap = 0) => {
  const near = (px, pz, r) => Math.hypot(x - px, z - pz) < r + gap;
  if (riverDist(x, z) < 6.6 + gap) return false;
  if (near(CAKE.x, CAKE.z, 15) || near(HILL.x, HILL.z, 17) || near(TEACUPS.x, TEACUPS.z, 9.5) || near(BAKERY.x, BAKERY.z, 6.5) || near(HOUSE.x, HOUSE.z, 8) || near(0, 12, 8) || near(...DONUT, 11)) return false;
  if (near(JETTY.x, JETTY.z, 8) || near(BRIDGE.x, BRIDGE.z, 9) || near(-5, 31, 8)) return false;
  if (COTTAGES.some(([cx, cz]) => near(cx, cz, 5)) || JELLIES.some(([jx, jz]) => near(jx, jz, 4)) || LAMPS.some(([lx, lz]) => near(lx, lz, 1.5)) || GUMDROPS.some(([gx, gz]) => near(gx, gz, 2))) return false;
  if (x < 6 && z < 6 && Math.abs(x - z) < 9) return false; // the causeway comes in here
  for (let k = 0; k <= SLIDE.n; k += 3) { const p = SLIDE.pts[k]; if (near(p[0], p[2], 3.5)) return false; }
  for (const line of [[[0, 0], [10, -8], [20, -17], [29, -23]], [[0, 0], [-10, -4], [-20, -7], [-28, -10]], [[1, 1], [6, 13]], [[-14, 3], [-24, 6]], [[18, -5], [29, -23]]]) {
    for (let k = 1; k < line.length; k++) { const [ax, az] = line[k - 1], [bx, bz] = line[k]; for (let i = 0; i <= 6; i++) if (near(ax + (bx - ax) * i / 6, az + (bz - az) * i / 6, 5)) return false; }
  }
  return true;
};

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star, isle) {
  const r = rng(52525), face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const ground = (x, z) => world.height(isle.x + x, isle.z + z);

  const cake = put('sweetcake', CAKE.x, CAKE.z), Y = cake.y;
  put('sweetsoftserve', HILL.x, HILL.z);
  put('sweetriver', RIVER_AT[0], RIVER_AT[1], { y: 0 });
  put('sweetdonut', ...DONUT, { ry: Math.PI / 4 });
  put('sweetteacups', TEACUPS.x, TEACUPS.z);
  put('sweetbakery', BAKERY.x, BAKERY.z, { ry: BAKERY.ry });
  const house = put('sweethouse', HOUSE.x, HOUSE.z, { ry: HOUSE.ry });
  for (const [x, z, ry, v] of COTTAGES) put('sweetcottage', x, z, { ry, v });
  for (const [k, [x, z]] of STONES.entries()) put('sweetmacaron', x, z, { y: CHOC, v: (k * 0.41) % 1 });
  for (const [x, z, s] of JELLIES) put('sweetjelly', x, z, { s });
  for (const [x, z] of LAMPS) if (riverDist(x, z) > 5.2) put('sweetlamp', x, z, { ry: r() * TAU });
  for (const [k, [x, z]] of GUMDROPS.entries()) put('sweetgumdrop', x, z, { v: (k * 0.37) % 1, s: 0.9 + r() * 0.6, ry: r() * TAU });

  // the sweet woods: lollipops to the west and south, candy floss to the north and east
  const grove = (type, spots, n) => {
    const placed = [];
    for (let k = 0, made = 0; k < 500 && made < n; k++) {
      const [cx, cz, rad] = spots[k % spots.length], a = r() * TAU, q = Math.sqrt(r()) * rad, x = cx + Math.cos(a) * q, z = cz + Math.sin(a) * q;
      if (Math.hypot(x, z) > 55 || !clear(x, z) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 5)) continue;
      placed.push([x, z]); made++; put(type, x, z, { v: r(), s: 0.85 + r() * 0.45, ry: face(x, z, 0, 0) + (r() - 0.5) * 0.9 });
    }
  };
  grove('sweetlolly', [[-44, 6, 12], [6, -28, 12], [22, -48, 10], [-44, -22, 12], [48, -6, 8], [-10, -20, 8]], 16);
  grove('sweetfloss', [[46, 18, 12], [4, 46, 12], [30, 50, 11], [-44, 42, 10], [-20, -52, 10], [-20, 52, 8]], 14);

  // ---- wish stars
  const at = (x, z, y) => star(x, z, 0, y);
  for (const k of [8, 22, 34, 47]) { const q = SPIRAL[k]; at(CAKE.x + q.x, CAKE.z + q.z, Y + q.top + 1.3); } // up the biscuit steps
  at(CAKE.x - 2.4, CAKE.z + 1, Y + TOP_Y + 1.3); at(CAKE.x + 2.4, CAKE.z - 1.6, Y + TOP_Y + 1.3);          // on the very top
  at(CAKE.x - 9, CAKE.z - 9.5, Y + TOP_Y - 1);                                                             // glide into this one
  for (const [dx, dz] of [[-5.4, 0.5], [1.5, 5.4]]) at(HILL.x + dx, HILL.z + dz, ground(HILL.x + dx, HILL.z + dz) + 1.3);
  { const p = slidePoint(0.52); at(p[0], p[2], p[1] + 0.9); }                                              // whee
  for (const [x, z, up] of [[-6, -37, 7.5], [-2, -45, 9.5], [-13, -50, 6]]) at(x, z, ground(x, z) + up);   // bounce for these
  at(STONES[2][0], STONES[2][1], CHOC + 1.9);
  { const line = riverLine(4); for (const k of [7, line.length - 6]) at(line[k][0], line[k][1], CHOC + 1.7); } // from a boat
  { const c = Math.cos(HOUSE.ry), s = Math.sin(HOUSE.ry); at(HOUSE.x + HOUSE_BED.x * c + HOUSE_BED.z * s, HOUSE.z - HOUSE_BED.x * s + HOUSE_BED.z * c, house.y + 2.1); }
  at(DONUT[0], DONUT[1], ground(...DONUT) + 1.4);
  at(45, -31, ground(45, -31) + 1.3);
}
