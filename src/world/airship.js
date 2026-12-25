// The Petal Cloud: one great pastel airship moored in the sky by the first island. It never travels (bobbing
// would break collision); its propellers, flags, lanterns and toys move instead (src/game/airship.js).
//
// Ship space: +z is the prow, x = across, y = 0 is the one floor level of the rooms and the promenade deck.
// Measurements are in airship-plan.js, shapes in airship-outer.js (outside) and airship-rooms.js (inside).
import { PROPS } from './props.js';
import { SUN } from './terrain.js';
import { SHIP, shipXZ, ENV, envProfile, envPoint, deckHalf, deckEdge, STERN, PROW, LAMPS, LAMP_H, LIFT, LAUNCH, SLIDE, slidePath, slideEnd } from './airship-plan.js';
import { balloon, hullBow, hullMid, hullStern, liftBed, launchFlower, slide } from './airship-outer.js';
import { bedroom, galley, hall, gameRoom, bridge, SOLIDS, BUNK } from './airship-rooms.js';
import { box, disc, run } from './airship-kit.js';

export { SHIP, shipXZ, GAMEROOM, ROOMS } from './airship-plan.js';

export const AIRSHIP_NAME = 'The Petal Cloud';
export const AIRSHIP_SPOTS = [{ key: 'airship', icon: '🎈', name: AIRSHIP_NAME, x: SHIP.x, z: SHIP.z, r: 40, y: SHIP.y }];

// ---------------------------------------------------------------- what is solid outside the cabins (ship space)
function deckSolids(za, zb) {
  const out = [];
  for (let z = za; z < zb - 1e-6; z += 2) {
    const z1 = Math.min(zb, z + 2), w = Math.max(deckHalf(z), deckHalf(z1), deckHalf((z + z1) / 2), 0.6);
    out.push(box(0, (z + z1) / 2, w, (z1 - z) / 2 + 0.01, -1, 0, { platform: 1 }));
  }
  return out;
}
function railSolids(za, zb) {
  const pts = deckEdge(1.7, 0.14), out = [];
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k + 1) % pts.length];
    if (a[1] >= za - 1e-6 && a[1] < zb - 1e-6) out.push(...run(a[0], a[1], b[0], b[1], 0.12, -0.3, 0.95, 2.6));
  }
  return out;
}
/** so that nothing flies through the hull */
function keelSolids(za, zb) {
  const out = [];
  for (let z = za; z < zb - 1e-6; z += 6) {
    const z1 = Math.min(zb, z + 6), w = Math.min(deckHalf(z + 1), deckHalf(z1 - 1)) * 0.72;
    if (w > 1.5) out.push(box(0, (z + z1) / 2, w, (z1 - z) / 2, -6, -1.05));
  }
  return out;
}
const furniture = (za, zb) => [
  ...LAMPS.map(([x, z]) => disc(x, z, 0.16, -0.2, LAMP_H)),
  ...[-23.2, -14.9, -7, 6.2, 18.4].flatMap((z) => [-1, 1].map((s) => disc(s * 8.85, z, 0.55, -0.2, 1.0))),
  ...[-19.5, -11, 12.3].flatMap((z) => [-1, 1].map((s) => box(s * 8.95, z, 0.34, 1.3, -0.2, 0.46, { platform: 1 }))),
  disc(-5.6, -25.8, 0.55, -0.2, 1.3), ...[-1, 1].map((s) => disc(s * 1.5, -28.7, 0.18, -0.2, 1.15)),
].filter((q) => q.z >= za && q.z < zb);
const hullSolids = (za, zb) => [...deckSolids(za, zb), ...railSolids(za, zb), ...keelSolids(za, zb), ...furniture(za, zb)];

/** the balloon: slabs that follow its shape, so a pony can rest on top and nobody flies through */
function balloonSolids() {
  const out = [];
  for (let z = ENV.z - 28; z < ENV.z + 27; z += 8) {
    const mid = z + 4, r = envProfile((mid - ENV.z) / (mid < ENV.z ? ENV.b : ENV.f));
    out.push(box(0, mid, ENV.rx * r * 0.82, 4, ENV.y - ENV.ry * r * 0.8, ENV.y + ENV.ry * r * 0.55, { platform: 1 }));
    out.push(box(0, mid, ENV.rx * r * 0.46, 4, ENV.y + ENV.ry * r * 0.5, ENV.y + ENV.ry * r * 0.96, { platform: 1 }));
  }
  return out;
}

// ---------------------------------------------------------------- the props
/** a piece of the ship: written in ship space, its own origin at (0, yo, zc) so that it is culled by itself */
const local = (solids, yo, zc) => solids.map((q) => ({ ...q, z: q.z - zc, y0: q.y0 - yo, y1: q.y1 - yo }));
const PARTS = [
  // id, origin height, origin z, builder, solids
  ['airBalloon', ENV.y, ENV.z, balloon, balloonSolids()],
  ['airBow', -8, 24, hullBow, hullSolids(12, PROW + 1)],
  ['airMid', -8, 0, hullMid, hullSolids(-12, 12)],
  ['airStern', -8, -21, hullStern, hullSolids(STERN, -12)],
  ['airBunks', -2, -19.5, bedroom, SOLIDS.bed],
  ['airGalley', -2, -10.85, galley, SOLIDS.galley],
  ['airHall', -2, -0.35, hall, SOLIDS.hall],
  ['airGameRoom', -2, 12.3, gameRoom, SOLIDS.game],
  ['airBridge', -2, 22.3, bridge, SOLIDS.bridge],
];
for (const [id, yo, zc, build, solids] of PARTS) {
  PROPS[id] = {
    shadows: [], solids: local(solids, yo, zc),
    build(m, d) { m.ao = null; m.push(0, -yo, -zc); build(m, d); m.pop(); },
  };
}
// a faint soft shade on the meadow where the sun would put it, never a hard blot
{
  const kx = -SUN[0] / SUN[1], kz = -SUN[2] / SUN[1], high = 30, dx = kx * high, dz = kz * high, c = Math.cos(SHIP.ry), s = Math.sin(SHIP.ry);
  const a = dx * c - dz * s, b = dx * s + dz * c;
  PROPS.airMid.shadows = [-18, -1, 16].map((z) => ({ x: a, z: b + z, r: 12, h: 0.1, k: 0.13 }));
}

/** how far the ground lies under the deck, where the slide ends and under its pole (set when the island is laid out) */
export const GROUND = { end: -32.6, pole: -32.8, lift: -32.5, launch: -33.5 };
PROPS.airLiftBed = { shadows: [], solids: [{ x: -3.6, z: 0, r: 0.3, y0: -1, y1: 3.4 }], build(m, d) { m.ao = null; liftBed(m, d); } };
PROPS.airLaunch = { shadows: [{ x: 0, z: 0, r: 3, h: 1, k: 0.3 }], solids: [{ x: 0, z: 0, r: 1.4, y0: -1, y1: 0.55, platform: 1 }], build(m, d) { m.ao = null; launchFlower(m, d); } };
PROPS.airSlide = {
  shadows: [{ x: 0, z: 0, r: 2.4, h: 8, k: 0.4 }],
  solids: [{ x: 0, z: 0, r: 0.8, y0: -1, y1: 37 }, { x: 0, z: 0, r: 1.9, y0: -1, y1: 0.8 }],
  build(m, d) { m.ao = null; slide(m, d, GROUND.end, -GROUND.pole); },
};

// ---------------------------------------------------------------- layout
/** wish stars, in ship space: [x, z, height above the floor] */
export const STARS = [
  [0, -6, ENV.y + ENV.ry + 1.1], [0, 8, ENV.y + ENV.ry + 1.1], [0, 34.3, 1.3], [-3.4, -26.8, 1.3], [3.2, -27.4, 1.3],
  [-BUNK.x, BUNK.z, BUNK.high + 1.2], [BUNK.x, BUNK.z, BUNK.high + 1.2], [0, -5.3, 5.4], [-5, -5.3, 5.4], [5, -5.3, 5.4],
  [0, -13.3, 1.3], [0, 21.4, 1.3], [-9.9, 30, 1.3], [9.9, 30, 1.3], [0, 0, 8.55 + 1.3], [9.9, -2, 1.3],
];

export function layoutAirship(world, star) {
  const { ry } = SHIP;
  for (const [id, yo, zc] of PARTS) { const [x, z] = shipXZ(0, zc); world.put(id, x, z, { y: SHIP.y + yo, ry }); }
  const ground = (a, b) => world.height(...shipXZ(a, b)), put = (id, a, b) => { const [x, z] = shipXZ(a, b); return world.put(id, x, z, { ry }); };
  GROUND.end = ground(...slideEnd()) - SHIP.y; GROUND.pole = ground(SLIDE.x, SLIDE.z) - SHIP.y;
  GROUND.lift = ground(LIFT.x, LIFT.z) - SHIP.y; GROUND.launch = ground(LAUNCH.x, LAUNCH.z) - SHIP.y;
  put('airLiftBed', LIFT.x, LIFT.z); put('airLaunch', LAUNCH.x, LAUNCH.z); put('airSlide', SLIDE.x, SLIDE.z);
  for (const [x, z] of LAMPS) { const [wx, wz] = shipXZ(x, z); world.lamps.push([wx, SHIP.y + LAMP_H + 0.28, wz]); }

  const at = (a, b, h) => { const [x, z] = shipXZ(a, b); star(x, z, h, SHIP.y); };
  for (const [x, z, h] of STARS) at(x, z, h);
  // stars to catch on the way: down the slide, up in the lift and at the top of the launch
  const path = slidePath(GROUND.end);
  for (const q of [0.2, 0.42, 0.64, 0.86]) { const p = path[Math.round(q * (path.length - 1))]; at(p[0], p[2], p[1] + 0.9); }
  at(LIFT.x, LIFT.z - LIFT.ring, GROUND.lift / 2);
  at((LAUNCH.x + LAUNCH.land(2)[0]) / 2, (LAUNCH.z + LAUNCH.land(2)[1]) / 2, 9);
}
