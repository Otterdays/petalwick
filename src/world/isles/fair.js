// Starspin Fair: what stands on it. Shapes go into PROPS (in the fair-props-* files), layout() places them.
import { TAU } from '../../core/math.js';
import './fair-props-coaster.js';
import './fair-props-rides.js';
import './fair-props-town.js';
import { PIECES, pieceAt, supports, STATION_AT } from './fair-props-coaster.js';
import { G, ARCH, TENT, RINK, BALLOONS, POPCORN, FLOSS, SWINGS, SWAN, CUPS, BUMPER, BUTTON, BOUNCE } from './fair-plan.js';

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [['penguin', -44, 11, 5], ['bunny', -9, -53, 5], ['bunny', 28, 48, 4], ['cat', -27, 14, 3], ['deer', 22, -55, 3], ['hedgehog', -4, 55, 3], ['crab', 55, 26, 4]];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'faircoaster', icon: '🎢', name: 'Star Comet Station', x: 0, z: -39, r: 11 },
  { key: 'fairbigtop', icon: '🎪', name: 'Twinkle Big Top', x: TENT.x, z: TENT.z, r: 12 },
  { key: 'fairrink', icon: '⛸️', name: 'Glow Skating Ring', x: RINK.x, z: RINK.z, r: 10 },
  { key: 'fairswings', icon: '🎠', name: 'Sky Swings', x: SWINGS.x, z: SWINGS.z, r: 10 },
];

const toward = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
// strings of lights: from post to post
export const LIGHTS = [
  [-39, 13, -29, 7.5], [-29, 7.5, -17, -1], [-37, 31, -27, 24], [-27, 24, -17, 18.5], [-17, 18.5, -17, -1],
  [-17, -1, -9, -13], [-9, -13, 9, -13], [9, -13, 14, 4], [14, 4, 6, 24], [6, 24, -4, 24.5], [-4, 24.5, -2, 47], [-2, 47, 8, 52],
  [-22, -7, -17, -1], [9, -13, 20, -17], [6, 24, 18, 28.5],
];
export const LAMPS = [[-33, 11.5], [-24.5, 19], [-6, -17.5], [6.5, -17.5], [-6.5, -31], [6.5, -31], [-22, 33.5], [2, 33], [22, 9], [-22, -6]];
const TREES = [['blossom', -52, 9], ['swirl', -48, -10], ['blossom', -46, -30], ['swirl', -16, -52], ['blossom', 7, -56], ['blossom', 44, -12], ['swirl', 52, 8],
  ['blossom', 43, 44], ['swirl', -48, 40], ['bush', -14, -7], ['bush', 13, -18], ['bush', -30, -38], ['bush', 30, 32]];

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star) {
  put('fairarch', ARCH.x, ARCH.z, { ry: toward(0, 0, -47, 26) });
  for (let k = 0; k < PIECES; k++) { // the track: heights are written into the pieces, so they are put at sea level
    const [x, z] = pieceAt(k), p = put('fairtrack', x, z, { v: k / PIECES, y: 0 });
    if (p) p.shadows = supports().filter((q) => q.piece === k).map((q) => ({ x: p.x + q.x - x, z: p.z + q.z - z, r: 0.4, h: q.y - q.g, k: 0.3 }));
  }
  put('fairstation', STATION_AT.x, STATION_AT.z);
  put('fairswingtower', SWINGS.x, SWINGS.z);
  put('fairswingframe', SWAN.x, SWAN.z);
  put('fairteadeck', CUPS.x, CUPS.z);
  put('fairbumper', BUMPER.x, BUMPER.z);
  put('fairrink', RINK.x, RINK.z, { ry: Math.PI / 2 });
  put('fairbounce', BOUNCE.x, BOUNCE.z);
  put('fairbigtop', TENT.x, TENT.z, { ry: TENT.ry });
  put('fairballoons', BALLOONS.x, BALLOONS.z, { ry: toward(BALLOONS.x, BALLOONS.z, 0, 4) });
  put('fairpopcorn', POPCORN.x, POPCORN.z, { ry: toward(POPCORN.x, POPCORN.z, -20, 17) });
  put('fairfloss', FLOSS.x, FLOSS.z, { ry: toward(FLOSS.x, FLOSS.z, -10, 14) });
  put('fairstarbutton', BUTTON.x, BUTTON.z, { ry: toward(BUTTON.x, BUTTON.z, 0, 4) });
  LAMPS.forEach(([x, z], k) => put('fairlamp', x, z, { v: (k % 6) / 6 }));
  for (const [ax, az, bx, bz] of LIGHTS) put('fairlights', (ax + bx) / 2, (az + bz) / 2, { ry: Math.atan2(-(bz - az), bx - ax), v: Math.hypot(bx - ax, bz - az) / 40 });
  TREES.forEach(([type, x, z], k) => put(type, x, z, { v: (k * 0.37) % 1, ry: k * 2.3, s: type === 'bush' ? 1 : 1.1 }));

  // wish stars. On the coaster they hang low enough to be reached from the ground as well
  for (const [x, z, y] of [[72.6, 8, 1.8], [75.6, 17.5, 1.7], [72.4, 29, 2.2], [40.9, 12.5, 5.1], [36.4, -11.6, 5.6], [-6, -23.6, 6.0]]) star(x, z, 0, y);
  for (let k = 0; k < 3; k++) { const a = k * (TAU / 3) + 0.4; star(RINK.x + Math.sin(a) * 4.8, RINK.z + Math.cos(a) * 4.8, 1.2); }
  star(TENT.x - Math.sin(TENT.ry) * 5.6, TENT.z - Math.cos(TENT.ry) * 5.6, 1.3);
  for (const y of [4.2, 7.2, 10.2]) star(BOUNCE.x, BOUNCE.z, 0, G + y);       // bounce, bounce, up you go
  star(BUTTON.x, BUTTON.z, 1.7);
  for (const s of [-1, 1]) star(SWAN.x + s * 4.4, SWAN.z, 0, G + 2.6);
  for (const s of [-1, 1]) star(BUMPER.x + s * 3.4, BUMPER.z - s * 2, 1.2);
  star(ARCH.x, ARCH.z, 1.3);
  star(8.6, -37.6, 1.3);
}
