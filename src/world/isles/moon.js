// Moonpetal Isle: what stands on it. Shapes are in moon-observatory.js and moon-props.js, the map in
// moon-sites.js, the turning and glowing things in moon-meshes.js, what happens in src/game/isles/moon.js.
import { TAU, rng } from '../../core/math.js';
import './moon-observatory.js';
import './moon-props.js';
import { OBS, RAMP, POOL, MOONS, CHOIR, choirAt, FLOWERS, WILLOW, CAVE, DOCK, ARCH } from './moon-sites.js';

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [['bunny', 19, 17, 5], ['bunny', -10, -51, 4], ['bunny', 34, 30, 3], ['deer', 47, -36, 4], ['deer', -54, -2, 3], ['hedgehog', -28, 47, 3], ['cat', -9, 15, 1]];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'moonobservatory', icon: '🔭', name: 'Moon Observatory', x: OBS.x, z: OBS.z, r: 19 },
  { key: 'moonflowers', icon: '🌷', name: 'Moonflower Garden', x: 10, z: 43, r: 17 },
  { key: 'mooncave', icon: '💎', name: 'Crystal Cave', x: CAVE.x, z: CAVE.z, r: 10 },
  { key: 'moonpool', icon: '🌊', name: 'Moon Pool', x: POOL.x, z: POOL.z, r: 15 },
];

const at = (cx, cz, a, r) => [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

/** lamps beside the paths: [x, z] */
export const LAMPS = [[27, 21.2], [31.8, 12.8], [14.1, 13.7], [18.9, 5.3], [-7, -10], [-12.5, -1], [9, -4], [-5.8, 9], [-21, 10.5], [-27, 24.5], [-9, 25], [10, 18.5], [-6.5, -20], [15, 0.5]];
const BENCHES = [[13.5, 22.5, 0, 12], [-9.5, -24.5, CHOIR.x, CHOIR.z], [9.5, -30, POOL.x, POOL.z], [-21, 36, WILLOW.x, WILLOW.z], [-51, -6, OBS.x, OBS.z]];
/** hand-placed groups that frame the views: [prop, x, z, size, variant] */
const GROUPS = [
  ['mooncrystal', 49, 33, 1.5, 0.05], ['moonbloom', 46.5, 35.5, 1.3, 0.3], ['moonbloom', 39, 17.5, 1.1, 0.5], ['mooncrystal', 38, 16, 1, 0.3],   // beside the gate
  ['moonbell', 51, 20, 1.15, 0.1], ['moonbell', 37, 37, 1.15, 0.4],
  ['moonbell', -8, 2, 1, 0.3], ['moonbloom', 9, 15, 0.9, 0.7], ['moonbloom', -7, 13.5, 0.85, 0.1],                                       // the plaza
  ['mooncrystal', -48, 36, 1.5, 0.3], ['mooncrystal', -34, 36.5, 1.1, 0.05], ['moonbell', -32, 17, 1, 0.7], ['mooncrystal', -49, 18, 1.2, 0.8], // round the cave
  ['moonbell', 0, 40, 1.2, 0.9], ['moonbell', 27, 41, 1.1, 0.3], ['moonbell', -8, 46, 1.3, 0.1],                                         // the garden's edge
  ['moonbell', 40, -34, 1.1, 0.6], ['moonbell', 13, -47, 1.25, 0.2], ['mooncrystal', 34, -47, 1.3, 0.5],                                  // behind the pool
];

export function layout(world, put, star, isle = { x: -317, z: -148 }) {
  const h = (x, z) => world.height(isle.x + x, isle.z + z);
  const lamp = (x, y, z) => world.lamps.push([isle.x + x, y, isle.z + z]);
  const hill = h(OBS.x, OBS.z), floor = hill + OBS.floor;

  // --- the observatory and its orrery
  put('moonobservatory', OBS.x, OBS.z, { ry: OBS.ry, y: hill });
  put('moonorrery', OBS.x, OBS.z, { ry: OBS.ry, y: floor });
  for (let k = 0; k < 5; k++) lamp(...((q) => [q[0], floor + 5.6, q[1]])(at(OBS.x, OBS.z, OBS.ry + ((k * 2) / OBS.pillars) * TAU + 0.31, 9.7)));
  for (const s of [-1, 1]) { const [x, z] = at(OBS.x, OBS.z, OBS.ry + s * 0.3, 14.8); put('moonlamp', x, z); }

  // --- the moonflower garden
  for (const [k, [x, z, height]] of FLOWERS.entries()) { put('moonflower', x, z, { v: k / (FLOWERS.length - 1) }); lamp(x, h(x, z) + height + 0.9, z); }

  // --- the lantern tree, the cave, the gate and the landing
  put('moonwillow', WILLOW.x, WILLOW.z); lamp(WILLOW.x, h(WILLOW.x, WILLOW.z) + 4.2, WILLOW.z);
  put('mooncave', CAVE.x, CAVE.z, { ry: CAVE.ry }); lamp(CAVE.x, h(CAVE.x, CAVE.z) + 2.6, CAVE.z);
  put('moonarch', ARCH.x, ARCH.z, { ry: ARCH.ry });
  put('moondock', DOCK.x, DOCK.z, { ry: face(DOCK.x, DOCK.z, 0, 0) }); lamp(DOCK.x, h(DOCK.x, DOCK.z) + 2.7, DOCK.z);

  // --- the pool's stepping moons and the crystals' seats
  for (const [dx, dz, top] of MOONS) put('moonstep', POOL.x + dx, POOL.z + dz, { y: top, v: top / 2 });
  for (let k = 0; k < CHOIR.n; k++) put('moonchime', ...choirAt(k), { v: k / (CHOIR.n - 1), ry: face(...choirAt(k), CHOIR.x, CHOIR.z) });

  for (const [x, z] of LAMPS) put('moonlamp', x, z);
  for (const [x, z, tx, tz] of BENCHES) put('moonbench', x, z, { ry: face(x, z, tx, tz) });

  // --- what grows: the groups first, then a scatter that keeps clear of everything children use
  const taken = [[0, 4, 13], [OBS.x, OBS.z, 18.5], [POOL.x, POOL.z, 13.5], [CHOIR.x, CHOIR.z, 10], [WILLOW.x, WILLOW.z, 6], [CAVE.x, CAVE.z, 9.5], [DOCK.x, DOCK.z, 7], [ARCH.x, ARCH.z, 8],
    ...FLOWERS.map(([x, z]) => [x, z, 5]), ...LAMPS.map(([x, z]) => [x, z, 1.5]), ...BENCHES.map(([x, z]) => [x, z, 2.6]), ...HERDS.map(([, x, z]) => [x, z, 3])];
  for (const [type, x, z, s, v] of GROUPS) { put(type, x, z, { s, v, ry: v * 9 }); taken.push([x, z, 1.8]); }
  const r = rng(20261227), clear = (x, z, room) => world.T.pathDist(isle.x + x, isle.z + z) > 5 && taken.every(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 > (q + room) ** 2) && h(x, z) > 1.9;
  const scatter = (type, count, near, far, room, size) => {
    let made = 0;
    for (let k = 0; k < 900 && made < count; k++) {
      const a = r() * TAU, d = near + Math.sqrt(r()) * (far - near), [x, z] = at(0, 0, a, d);
      const s = size * (0.8 + r() * 0.45), v = r(), ry = r() * TAU;
      if (!clear(x, z, room)) continue;
      taken.push([x, z, room]); put(type, x, z, { s, v, ry }); made++;
    }
  };
  scatter('mooncrystal', 12, 30, 68, 3, 1.1);
  scatter('moonbell', 4, 22, 66, 2.6, 1);
  scatter('moonbloom', 17, 12, 66, 1.7, 1.08);
  // a ring of crystals and flowers round the pool's lip, and on the observatory's lower terrace
  for (let k = 0; k < 14; k++) {
    const [x, z] = at(POOL.x, POOL.z, (k / 14) * TAU + 0.1, POOL.rim + 1.9 + (k % 3) * 0.5);
    if (world.T.pathDist(isle.x + x, isle.z + z) > 5 && h(x, z) > 1.6 && Math.hypot(x - DOCK.x, z - DOCK.z) > 7 && Math.hypot(x - CHOIR.x, z - CHOIR.z) > 11)
      put(k % 4 === 0 ? 'mooncrystal' : 'moonbloom', x, z, { s: k % 4 === 0 ? 0.75 : 0.85, v: (k * 0.29) % 1, ry: k });
  }
  for (let k = 0; k < 14; k++) {
    const a = OBS.ry + (k / 14) * TAU + 0.21, [x, z] = at(OBS.x, OBS.z, a, 22 + (k % 2) * 4.2);
    if (world.T.pathDist(isle.x + x, isle.z + z) > 5 && Math.hypot(x, z) < 68 && taken.slice(2).every(([a2, b, q]) => (a2 - x) ** 2 + (b - z) ** 2 > (q + 1) ** 2))
      put(['mooncrystal', 'moonbloom', 'moonbell'][k % 3], x, z, { s: 0.9 + (k % 4) * 0.12, v: (k * 0.37) % 1, ry: k * 2 });
  }

  // --- nineteen wish stars, each somewhere worth going
  for (const [x, z, height] of FLOWERS) star(x, z, 1.3, h(x, z) + height);
  for (const turn of [1, 2.7, 4.4]) star(...at(OBS.x, OBS.z, OBS.ry + RAMP.a1 + turn, 8.6), 1.3, hill + OBS.balcony);
  star(...at(CAVE.x, CAVE.z, CAVE.ry + Math.PI, 3.6), 1.3, h(CAVE.x, CAVE.z));
  star(...at(CAVE.x, CAVE.z, CAVE.ry + 1.9, 3.8), 1.3, h(CAVE.x, CAVE.z));
  for (const k of [1, 3, 8]) { const [dx, dz, top] = MOONS[k]; star(POOL.x + dx, POOL.z + dz, 2.8, top); }
  star(CHOIR.x, CHOIR.z, 1.3, h(CHOIR.x, CHOIR.z));
  star(WILLOW.x + 1.7, WILLOW.z - 0.9, 1.4, h(WILLOW.x, WILLOW.z));
  star(ARCH.x, ARCH.z, 1.3);
  star(...at(OBS.x, OBS.z, OBS.ry + Math.PI + 0.5, 15.2), 1.3);
  star(...at(OBS.x, OBS.z, OBS.ry - 1.4, 15.4), 1.3);
  star(DOCK.x + 1, DOCK.z + 1, 1.3, h(DOCK.x, DOCK.z) + DOCK.deck);
}
