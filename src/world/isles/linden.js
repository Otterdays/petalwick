// Lindenlight: what stands on it. Shapes go into PROPS, layout() places them.
// A pastel old German village on the water: the chiming clock tower and the great linden on the market square,
// the canal round the miller's island, the bakery, Lantern Hill and the town gate where the causeway arrives.
import { PROPS } from '../props.js';
import ISLE, { LOOP, loopPoint, HILL, CENTRE } from './linden-land.js';
import { HOUSES } from './linden-houses.js';
import { lindenclock, lindentree, lindengate, lindenwall, TOWER, WALK, LOOKOUT } from './linden-town.js';
import { lindenbakery, lindenmill } from './linden-shops.js';
import { lindenbridge, lindenjetty, lindenstall, lindenlamp, lindenbellpost, lindenmaypole, lindenlanterns, lindentub, lindengarland, lindenquay, BRIDGE, JETTY } from './linden-street.js';

Object.assign(PROPS, HOUSES, { lindenclock, lindentree, lindengate, lindenwall, lindenbakery, lindenmill, lindenbridge, lindenjetty, lindenstall, lindenlamp, lindenbellpost, lindenmaypole, lindenlanterns, lindentub, lindengarland, lindenquay });

// ---------------------------------------------------------------- where things are (local), shared with the game
export const AT = {
  clock: [-4, -32], tree: [11, -10], bakery: [25, 2], mill: [-28.5, -4], maypole: [33, -7], lanterns: [HILL.x, HILL.z], gate: [10.5, 40],
  bells: [[-12, -21.5], [-8, -20], [-4, -19.5], [0, -20], [4, -21.5]],
  stalls: [[-9, 4, Math.PI / 2], [15.5, 9, -2.2], [15.5, -22, -0.7], [-9, -11, 0.9]], // flowers, pretzels, toys, lanterns
};
export const GATE_RY = 0.265;
/** a point in the gate's own space, as isle coordinates */
export const gateAt = (x, z) => [AT.gate[0] + x * Math.cos(GATE_RY) + z * Math.sin(GATE_RY), AT.gate[1] - x * Math.sin(GATE_RY) + z * Math.cos(GATE_RY)];

/** the two landings: where the deck is, which way it faces, how far round the loop, and the way back to land */
export const DOCKS = [[-19, -4], [-46, 10]].map(([tx, tz]) => {
  let best = 0, near = 1e9;
  for (let s = 0; s < LOOP.len; s += 0.25) { const p = loopPoint(s), d = Math.hypot(p[0] - tx, p[1] - tz); if (d < near) { near = d; best = s; } }
  const [x, z, , nx, nz] = loopPoint(best), at = 4.1;
  return { s: best, nx, nz, x: x + nx * at, z: z + nz * at, ry: Math.atan2(-nx, -nz), deck: [x + nx * 3.2, z + nz * 3.2] };
});
export const BRIDGES = [{ x: -19, z: -16, ry: Math.PI / 2 }, { x: -34.6, z: 16.6, ry: 0 }];

// [design, x, z, faces towards x, z, paint]
const HOMES = [
  ['lindengable', 14, -32, 2, -10, 0.05], ['lindenturret', 24.5, -30, 8, -14, 0.75], ['lindenoriel', 28, 18, 9, 9, 0.4],
  ['lindenstep', -17, -47, -6, -28, 0.55], ['lindendormer', 15, -48, 4, -30, 0.25], ['lindengable', -33, -43.5, -33, -10, 0.9],
  ['lindenoriel', -47, -40, -36, -18, 0.1], ['lindenstep', -11, 29.5, 3, 21, 0.2], ['lindendormer', -31, 31.5, -31, 0, 0.62],
  ['lindenturret', -46, 27, -36, 12, 0.35], ['lindengable', 42, 4, 20, 0, 0.7], ['lindendormer', 40, 22, 20, 10, 0.95], ['lindenstep', 47, -13, 30, -5, 0.45],
];
const LAMPS = [ // x, z, towards x, z
  [-6.5, 8.5, 0, 2], [10.5, 11.5, 2, 4], [18, -2.5, 8, -2], [-13, -9, -4, -8], [8.5, -24, 2, -14], [-13.5, -24.5, -6, -20],
  [22, 12, 16, 6], [28, -13.5, 24, -18], [34.5, -31.5, 39, -37], [-13, 18.5, -4, 18], [-1.5, 31.5, 6, 30], [17, 35, 9, 33],
  [-23, 25, -26, 20], [-37, -15, -31, -14], [-37, 5, -32, 4], [-24, -37, -24, -30],
];
const TUBS = [ // x, z, v (above 0.66: a flower cart)
  [-10, -3, 0.9], [19.5, 7.5, 0.2], [19.5, -4, 0.5], [-9.5, -24, 0.1], [2.8, -26.2, 0.35], [-11.5, -26.2, 0.6], [10, 27, 0.8], [-20, 24, 0.15],
  [-44, -9, 0.95], [-33, -22, 0.45], [35, 14, 0.4], [4, 46.5, 0.2], [16.5, 43.5, 0.5],
];
const TREES = [ // the island's own blossoms and poplars, for green between the roofs
  ['swirl', -43, -13, 0.3], ['swirl', -41, 0, 0.6], ['blossom', -45, -4, 0.1], ['blossom', -52, -33, 0.9], ['swirl', -26, -48, 0.5],
  ['swirl', 27, -50, 0.2], ['blossom', 52, -24, 0.65], ['blossom', 52, 24, 0.15], ['swirl', -44, 40, 0.8],
];
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [
  ['cat', -5, 3, 2], ['cat', 20, -17, 1], ['cat', -39, -5, 2], ['bunny', 44, -28, 4], ['bunny', -46, -18, 3],
  ['hedgehog', -16, 37, 3], ['hedgehog', 24, -41, 2], ['deer', -14, -58, 3], ['deer', 53, 10, 3],
];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'chimetower', icon: '🕰️', name: 'Chiming Tower', x: -4, z: -28, r: 11, y: null },
  { key: 'lindensquare', icon: '🌳', name: 'Linden Square', x: 2, z: -5, r: 18, y: null },
  { key: 'millwater', icon: '🛶', name: "Miller's Water", x: -36, z: -7, r: 23, y: null },
  { key: 'lanternhill', icon: '🏮', name: 'Lantern Hill', x: HILL.x, z: HILL.z, r: 14, y: null },
];

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star) {
  const ground = (x, z) => world.height(ISLE.x + x, ISLE.z + z);

  put('lindenclock', ...AT.clock, { y: ground(...AT.clock) });
  put('lindentree', ...AT.tree, { ry: Math.PI });
  put('lindenbakery', ...AT.bakery, { ry: -Math.PI / 2 });
  put('lindenmill', ...AT.mill);
  put('lindenmaypole', ...AT.maypole);
  put('lindenlanterns', ...AT.lanterns, { ry: face(...AT.lanterns, 2, -5) });

  // the gate across the causeway, with the wall running off both ways
  const gy = ground(...AT.gate);
  put('lindengate', ...AT.gate, { ry: GATE_RY, y: gy });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    const [x, z] = gateAt(s * (7.6 + 3 + 6 * k), 0);
    put('lindenwall', x, z, { ry: GATE_RY, y: gy, v: k < 3 ? 0.2 : s < 0 ? 0.9 : 0.6 });
  }

  const bridgeY = BRIDGES.map((b) => {
    const ex = Math.sin(b.ry) * BRIDGE.half, ez = Math.cos(b.ry) * BRIDGE.half, y = (ground(b.x + ex, b.z + ez) + ground(b.x - ex, b.z - ez)) / 2;
    put('lindenbridge', b.x, b.z, { ry: b.ry, y });
    return y;
  });
  for (const q of DOCKS) put('lindenjetty', q.x, q.z, { ry: q.ry, y: 0 });

  for (const [type, x, z, tx, tz, v] of HOMES) put(type, x, z, { ry: face(x, z, tx, tz), v });
  AT.stalls.forEach(([x, z, ry], k) => put('lindenstall', x, z, { ry, v: (k + 0.5) / 4 }));
  AT.bells.forEach(([x, z], k) => put('lindenbellpost', x, z, { v: (k + 0.5) / 5 }));
  for (const [x, z, tx, tz] of LAMPS) put('lindenlamp', x, z, { ry: face(x, z, tx, tz) });
  for (const [x, z, v] of TUBS) put('lindentub', x, z, { v, ry: (v * 17) % 6 });
  put('lindenquay', CENTRE.x, CENTRE.z, { y: 0 });
  put('lindengarland', 5.9, 23, { ry: GATE_RY });
  put('lindengarland', 25.5, -18.5, { ry: 0.9 });
  for (const [type, x, z, v] of TREES) put(type, x, z, { v, s: 0.85 + v * 0.3, ry: v * 6 });

  // ---- wish stars: up high, over the water and in secret corners
  const up = (x, z, y) => star(x, z, 1.15, y);
  up(...gateAt(0.6, 0.4), gy + LOOKOUT);
  up(...gateAt(0, -1.6), gy + WALK);
  up(...gateAt(-25, 0), gy + WALK);
  up(...gateAt(27, 0), gy + WALK);
  BRIDGES.forEach((b, k) => up(b.x, b.z, bridgeY[k] + BRIDGE.rise));
  for (const s of [22, 52, 92]) { const p = loopPoint(s); up(p[0] - p[3] * 0.5, p[1] - p[4] * 0.5, 0.35); } // over the water: catch these from a boat
  up(AT.tree[0] - 5.6, AT.tree[1] - 2.4, ground(...AT.tree) + 10.4);                 // over the springy cushion
  up(AT.clock[0], AT.clock[1] + 4.2, ground(...AT.clock) + TOWER.balconyY);        // on the clock's balcony
  up(AT.clock[0] - 9.4, AT.clock[1] + 2.6, ground(...AT.clock) + 9.5);             // over the big drum
  up(AT.clock[0], AT.clock[1] - 7, ground(AT.clock[0], AT.clock[1] - 7));
  up(HILL.x - 4, HILL.z - 3, ground(HILL.x - 4, HILL.z - 3));
  up(AT.bakery[0] + 1.6, AT.bakery[1] + 2.4, ground(...AT.bakery) + 0.22);
  up(AT.mill[0], AT.mill[1], ground(...AT.mill) + 10.4);                            // on the miller's roof
  up(-45, -9, ground(-45, -9));
  up(AT.maypole[0] + 2.6, AT.maypole[1] + 1.5, ground(...AT.maypole));
}
