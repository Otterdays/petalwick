// Where the townsfolk and the wild animals live. Only places; what they do is in src/game/folk.js and src/game/wild.js.
// Nothing here is solid or drawn into the island, and it uses its own dice, so the old layout stays where it was.
import { rng, TAU, clamp } from '../core/math.js';
import { PROPS } from './props.js';
import { REGIONS } from './terrain.js';
import { ISLE_HERDS } from './isles/index.js';
import { ISLES } from './isles/land.js';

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
  // added later, at the end, so that nobody above ever moved
  ['fox', -112, 36, 3], ['fox', -46, 96, 2], ['squirrel', -24, 40, 2], ['squirrel', -128, 74, 3], ['squirrel', 46, 106, 2], ['squirrel', -90, -54, 2],
  ['redpanda', -152, 70, 4], ['lamb', 46, 126, 5], ['unicorn', -4, 148, 3], ['peacock', -20, -114, 3], ['seal', 172, 80, 4],
];
/** who lives on each far isle: [kind, x, z (both from the middle of the isle), how many]. Isle grounds change: openSpot settles everybody. */
export const WILD_ISLES = {
  sweet: [['lamb', -24, 8, 5], ['bunny', 22, -18, 5]],
  linden: [['cat', -18, 22, 3], ['squirrel', 24, 4, 4], ['squirrel', -28, -20, 2]],
  moon: [['fox', -20, -14, 4], ['unicorn', 22, 20, 4]],
  coral: [['seal', 30, 30, 5], ['crab', -30, 26, 4]],
  fair: [['bunny', -24, 16, 5], ['peacock', 24, 14, 4]],
  fern: [['redpanda', 20, -14, 5], ['frog', -22, 10, 5]],
};
/** owls: [x, z, how many]. They sit on the lamps and in the tree tops near by */
const OWLS = [[14, 34, 2], [-134, 50, 3], [-8, -118, 1]], ISLE_OWLS = { moon: [[-6, 20, 3]] };
/** swans: a ring of water to glide round, how many grown-ups, and how many cygnets behind the first */
const ISLE_SWANS = ['linden'], ISLE_TURTLES = { coral: 4 };
const centre = (id) => ISLES.find((i) => i.id === id);
/** flocks: where each one is happy to land, in turn */
const PERCHES = [
  [[9, 21], [-10, 16], [10, -1], [-7, -15], [15, 34]],
  [[-6, 30], [20, 32], [34, -6], [-30, -14], [-40, 26]], [[6, 92], [36, 118], [10, 150], [44, 104], [-18, 112]], [[8, -92], [-22, -108], [26, -112], [4, -62], [40, -76]],
  [[-104, 48], [-120, 34], [-90, 30], [-128, 82], [-70, 40]], [[96, 30], [130, 52], [148, 34], [108, 60], [140, 70]], [[-88, -56], [-76, -78], [-60, -50], [-122, -46], [-84, -106]],
  [[131, -300], [112, -318], [152, -322], [128, -346], [150, -344]], // Fernwild
];

/** every tree a squirrel could climb, whoever planted it: {x, y, z, r, p} with r the width of its trunk */
export function climbable(world) {
  return world.props.flatMap((p) => { if (!/blossom|tree|linden|oak|willow|maple|birch/i.test(p.type) || /house|seed|stump/i.test(p.type)) return []; const q = PROPS[p.type]?.solids?.[0]; return q?.r >= 0.2 && q.r <= 1.3 && q.y1 >= 2.5 ? [{ x: p.x, y: p.y, z: p.z, r: q.r * p.s, p }] : []; });
}
/** a ring of water `r` wide near (cx, cz), between `from` and `to` metres out: somewhere to float */
export function waterRing(world, cx, cz, r, from, to) {
  for (let d = from; d < to; d += 2.5) for (let k = 0; k < 24; k++) {
    const x = cx + Math.cos(k * 2.4) * d, z = cz + Math.sin(k * 2.4) * d; let wet = true;
    for (let a = 0; a < 16 && wet; a++) for (const q of [r - 1.2, r, r + 1.2]) { const X = x + Math.cos(a / 16 * TAU) * q, Z = z + Math.sin(a / 16 * TAU) * q; if (world.height(X, Z) > -0.4 || world.solids.some((s) => s.y1 > -0.2 && s.y0 < 0.8 && Math.hypot(s.x - X, s.z - Z) < s.R + 0.4 && world.inside(s, X, Z, 0.4))) { wet = false; break; } }
    if (wet) return { x, z, r };
  }
  return null;
}
/** a stretch of beach: dry sand a few metres in, open water a few metres out, nothing in between. Turns round until it finds one */
export function beach(world, cx, cz, bearing, from = 0, to = 130) {
  for (let k = 0; k < 40; k++) {
    const a = bearing + (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.17, c = Math.cos(a), s = Math.sin(a);
    let d = from; while (d < to && world.height(cx + c * d, cz + s * d) > 0.15) d += 0.5;
    if (d >= to) continue;
    const dry = [cx + c * (d - 3.2), cz + s * (d - 3.2)], wet = [cx + c * (d + 4), cz + s * (d + 4)];
    let ok = world.height(...dry) > 0.35 && world.height(...wet) < -0.4;
    for (let t = 0; t <= 1.6 && ok; t += 0.05) { const X = dry[0] + (wet[0] - dry[0]) * t, Z = dry[1] + (wet[1] - dry[1]) * t; if (world.solids.some((q) => q.y1 > -0.2 && Math.hypot(q.x - X, q.z - Z) < q.R + 0.6 && world.inside(q, X, Z, 0.6))) ok = false; }
    if (ok) return { dry, wet };
  }
  return null;
}
/** up to `n` places an owl can sit near (x, z): the tops of lamps, then of blossom trees, then a quiet spot on the ground */
function perches(world, x, z, n) {
  const near = (type, reach) => world.props.filter((p) => p.type === type && Math.hypot(p.x - x, p.z - z) < reach).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  const list = near('lamp', 45).slice(0, n).map((p) => [p.x, p.y + 3.8 * p.s, p.z]);
  for (const p of near('blossom', 36)) { if (list.length >= n) break; const lx = (p.v * 7 % 1 - 0.5) * 1.1 + 0.6, c = Math.cos(p.ry), s = Math.sin(p.ry); list.push([p.x + (lx * c + 0.2 * s) * p.s, p.y + 6.6 * p.s, p.z + (-lx * s + 0.2 * c) * p.s]); }
  for (let k = list.length; k < n; k++) { const [X, Z] = openSpot(world, x + k * 3, z, 0.6); list.push([X, world.surface(X, Z, 99), Z]); }
  return list;
}

export function layoutLife(world) {
  const r = rng(4711), at = (x, z, q = 0.6, low) => openSpot(world, x, z, q, low), life = {};
  const wild = Object.entries(WILD_ISLES).flatMap(([id, list]) => { const i = centre(id); return list.map(([kind, x, z, n]) => [kind, i.x + x, i.z + z, n]); });
  const trees = life.trees = climbable(world), byTree = ([kind, x, z, n]) => { // squirrels move in beside the nearest tree there is
    if (kind !== 'squirrel') return [kind, x, z, n];
    const d = (t) => Math.hypot(t.x - x, t.z - z), t = trees.reduce((a, b) => (d(b) < (a ? d(a) : 42) ? b : a), null); return [kind, t ? t.x + 1.6 : x, t ? t.z + 1.2 : z, n];
  };
  life.herds = [...HERDS, ...ISLE_HERDS, ...wild].map(byTree).map(([kind, x, z, n]) => ({ kind, spots: Array.from({ length: n }, (_, k) => at(x + Math.cos(k * 2.4) * (1 + k * 0.9), z + Math.sin(k * 2.4) * (1 + k * 0.9), 0.5)) }));
  life.flocks = PERCHES.map((list) => list.map(([x, z]) => at(x, z, 2)));
  const spread = (n, list, reach) => Array.from({ length: n }, (_, k) => { const [x, z] = list[k % list.length], a = r() * TAU, d = 2 + r() * reach; return at(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.3, 0.9); });
  const mids = REGIONS.map((g) => [g.x, g.z]);
  life.butterflies = spread(56, [[0, 10], mids[4], mids[1], mids[5], [0, 10], [67, 145], [-60, 26], [50, -30]], 26);
  life.glowbugs = spread(84, [mids[5], mids[5], mids[4], [0, 10], mids[1], [-46, 147], [0, 10]], 17);
  life.pads = world.props.filter((p) => p.type === 'lily' && Math.hypot(p.x - LAKE.x, p.z - LAKE.z) < 27).map((p) => ({ x: p.x, z: p.z, y: Math.max(0.1, world.surface(p.x, p.z, 1)) }));
  life.lake = { x: LAKE.x, z: LAKE.z, r: DUCK_RING };
  life.pods = [seaRing(world, 0.12, 9), seaRing(world, 1.25, 9), seaRing(world, 2.7, 9)].filter(Boolean);
  life.fish = [...Array.from({ length: 5 }, (_, k) => ({ x: LAKE.x + Math.cos(k * 1.26 + 0.9) * 15, z: LAKE.z + Math.sin(k * 1.26 + 0.9) * 15, wander: 3 })), ...life.pods.map((p) => ({ x: p.x, z: p.z, wander: 6 }))];
  // owls, swans and sea turtles keep their own kind of home. None of this uses the dice either.
  life.owls = [...OWLS, ...Object.entries(ISLE_OWLS).flatMap(([id, list]) => list.map(([x, z, n]) => [centre(id).x + x, centre(id).z + z, n]))]
    .flatMap(([x, z, n]) => { const P = perches(world, x, z, n * 2); return Array.from({ length: n }, (_, k) => ({ perches: [P[k], P[k + n]] })); });
  life.swans = [{ x: LAKE.x, z: LAKE.z, r: 7.6, grown: 2, young: 4 }, // round the little islet in the middle of Mirror Lake
    ...ISLE_SWANS.flatMap((id) => { const i = centre(id), w = waterRing(world, i.x, i.z, 4.5, i.r - 6, i.r + 30); return w ? [{ ...w, grown: 1, young: 3 }] : []; })];
  life.turtles = [...Array.from({ length: 3 }, (_, k) => beach(world, 150 + (k - 1) * 2, 52 + (k - 1) * 9, 0.34, 0, 110)),
    ...Object.entries(ISLE_TURTLES).flatMap(([id, n]) => { const i = centre(id); return Array.from({ length: n }, (_, k) => beach(world, i.x, i.z, 1.9 + k * 0.16, i.r * 0.5, i.r + 30)); })].filter(Boolean);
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
