// Where the townsfolk and the wild animals live. Only places; what they do is in src/game/folk.js and src/game/wild.js.
// Nothing here is solid or drawn into the island, and it uses its own dice, so the old layout stays where it was.
import { rng, TAU, clamp } from '../core/math.js';
import { REGIONS } from './terrain.js';
import { ISLE_HERDS } from './isles/index.js';

const LAKE = REGIONS[6];
export const DUCK_RING = 25.9; // metres from the middle of Mirror Lake: outside the lily pads, inside the shore
export const DUCK_BAYS = [[3.5, 0.74], [5.66, 0.72]]; // bearing and half-width of the open water between the lily paths, away from the road

/** the nearest dry, open spot to x, z: nothing solid within r */
export function openSpot(world, x, z, r = 0.6, low = 0.6) {
  for (let k = 0; k < 160; k++) {
    const a = k * 2.4, d = Math.sqrt(k) * 0.7, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d;
    if (world.height(X, Z) < low) continue;
    if (!world.solids.some((s) => Math.hypot(s.x - X, s.z - Z) < s.R + r && world.inside(s, X, Z, r))) return [X, Z];
  }
  return [x, z];
}

/** a ring of deep, open sea beyond the shore in this direction, for a pod to circle */
export function seaRing(world, bearing, r) {
  for (let d = 190; d < 262; d += 2) {
    const x = Math.cos(bearing) * d, z = Math.sin(bearing) * d; let deep = true;
    for (let k = 0; k < 12 && deep; k++) for (const q of [r, r * 0.5, r + 3]) if (world.height(x + Math.cos(k / 12 * TAU) * q, z + Math.sin(k / 12 * TAU) * q) > -2.4) { deep = false; break; }
    if (deep) return { x, z, r };
  }
  return null;
}

/** animals that live on the ground: [kind, x, z, how many] */
export const HERDS = [
  ['bunny', 4, 116, 5], ['bunny', -42, -24, 4], ['bunny', 30, -92, 4], ['bunny', 46, 62, 4], ['bunny', -76, 66, 3], ['bunny', -27, 6, 3], ['bunny', 29, 2, 3],
  ['cat', -15, 27, 2], ['cat', 27, 28, 1], ['cat', 18, -16, 1], ['cat', -9, 26, 1], ['cat', 122, 50, 1], ['cat', 13, -112, 1],
  ['hedgehog', -122, 70, 3], ['hedgehog', -150, 46, 2], ['hedgehog', 42, -58, 2], ['hedgehog', -34, 92, 2],
  ['deer', -98, 92, 4], ['deer', 76, -28, 3], ['deer', -38, -96, 3],
  ['penguin', 122, -90, 6], ['penguin', 112, -104, 4], ['crab', 158, 56, 6], ['crab', 170, 30, 4], ['crab', 186, 62, 3],
];
/** flocks: where each one is happy to land, in turn */
const PERCHES = [
  [[9, 21], [-10, 16], [10, -1], [-7, -15], [15, 34]],
  [[-6, 30], [20, 32], [34, -6], [-30, -14], [-40, 26]], [[6, 92], [36, 118], [10, 150], [44, 104], [-18, 112]], [[8, -92], [-22, -108], [26, -112], [4, -62], [40, -76]],
  [[-104, 48], [-120, 34], [-90, 30], [-128, 82], [-70, 40]], [[96, 30], [130, 52], [148, 34], [108, 60], [140, 70]], [[-88, -56], [-76, -78], [-60, -50], [-122, -46], [-84, -106]],
];

export function layoutLife(world) {
  const r = rng(4711), at = (x, z, q = 0.6, low) => openSpot(world, x, z, q, low), life = {};
  life.herds = [...HERDS, ...ISLE_HERDS].map(([kind, x, z, n]) => ({ kind, spots: Array.from({ length: n }, (_, k) => at(x + Math.cos(k * 2.4) * (1 + k * 0.9), z + Math.sin(k * 2.4) * (1 + k * 0.9), 0.5)) }));
  life.flocks = PERCHES.map((list) => list.map(([x, z]) => at(x, z, 2)));
  const spread = (n, list, reach) => Array.from({ length: n }, (_, k) => { const [x, z] = list[k % list.length], a = r() * TAU, d = 2 + r() * reach; return at(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.3, 0.9); });
  const mids = REGIONS.map((g) => [g.x, g.z]);
  life.butterflies = spread(56, [[0, 10], mids[4], mids[1], mids[5], [0, 10], [67, 145], [-60, 26], [50, -30]], 26);
  life.glowbugs = spread(84, [mids[5], mids[5], mids[4], [0, 10], mids[1], [-46, 147], [0, 10]], 17);
  life.pads = world.props.filter((p) => p.type === 'lily' && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < 27).map((p) => ({ x: p.x, z: p.z, y: Math.max(0.1, world.surface(p.x, p.z, 1)) }));
  life.lake = { x: LAKE.x, z: LAKE.z, r: DUCK_RING };
  life.pods = [seaRing(world, 0.12, 9), seaRing(world, 1.25, 9), seaRing(world, 2.7, 9)].filter(Boolean);
  life.fish = [...Array.from({ length: 5 }, (_, k) => ({ x: LAKE.x + Math.cos(k * 1.26 + 0.9) * 15, z: LAKE.z + Math.sin(k * 1.26 + 0.9) * 15, wander: 3 })), ...life.pods.map((p) => ({ x: p.x, z: p.z, wander: 6 }))];
  life.gulls = [{ x: 172, z: 40, r: 26, y: 19 }, { x: 176, z: -8, r: 15, y: 25 }, { x: -207, z: 16, r: 20, y: 27 }, { x: 2, z: 212, r: 18, y: 15 }];

  // townsfolk. Everybody has a place and a thing they love doing.
  const F = life.folk = [], roads = world.T.roads;
  roads.forEach((road, k) => { const n = k === 6 ? 6 : 1; for (let q = 0; q < n; q++) F.push({ does: 'stroll', road: k, at: (q + 0.4) / n * (road.length - 2), way: q & 1 ? -1 : 1 }); });
  const [cx, cz] = at(18, 27, 1.2), [mx, mz] = at(8, 128, 1.2), [px, pz] = at(-16, -106, 1.2);
  for (const [x, z] of [[cx, cz], [mx, mz], [px, pz]]) for (const s of [-1, 1]) F.push({ does: 'chat', x: x + s * 0.62, z, yaw: -s * Math.PI / 2, first: s > 0 });
  const st = world.stage, out = Math.atan2(140 - st.x, 45 - st.z);
  for (let k = 0; k < 4; k++) { const side = (k - 1.5) * 1.9, d = 8.5 + (k & 1) * 1.2, [x, z] = at(st.x + Math.sin(out) * d + Math.cos(out) * side, st.z + Math.cos(out) * d - Math.sin(out) * side, 0.5); F.push({ does: 'dance', x, z, yaw: out + Math.PI }); }
  for (let k = 0; k < 4; k++) F.push({ does: 'ring', x: 0, z: 10, r: 13.3 + (k & 1) * 0.9, turn: k * 1.45, pace: 1.2 }); // round and round the Wishing Fountain
  const [rx, rz] = at(30, 98, 3.4);
  for (let k = 0; k < 4; k++) F.push({ does: 'ring', x: rx, z: rz, r: 1.9, turn: k / 4 * TAU, small: 1 });
  for (const [x, z, yaw] of [[-96, -53, -2.6], [144, 64, 0.9]]) { const [X, Z] = at(x, z, 0.8); F.push({ does: 'sit', x: X, z: Z, yaw }); }
  return life;
}
export const strollAt = (road, u, way, out) => { // a point on the right-hand side of a road, and which way it leads
  const n = road.length - 1, v = clamp(u, 0, n - 1e-3), k = Math.floor(v), t = v - k, a = road[k], b = road[k + 1], dx = (b[0] - a[0]) * way, dz = (b[1] - a[1]) * way, l = Math.hypot(dx, dz) || 1;
  out[0] = a[0] + (b[0] - a[0]) * t - dz / l * 2.2; out[1] = a[1] + (b[1] - a[1]) * t + dx / l * 2.2; out[2] = Math.atan2(dx, dz); return out;
};
