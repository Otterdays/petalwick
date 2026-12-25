// Coral Crown Lagoon: what stands on it. Shapes go into PROPS, layout() places them.
// The shapes themselves: coral-palace.js, coral-park.js, coral-shore.js (tools in coral-kit.js, positions in coral-plan.js).
import { PROPS } from '../props.js';
import { PALACE_PROPS, BRIDGE_PROPS } from './coral-palace.js';
import { PARK_PROPS, SPOUT } from './coral-park.js';
import { SHORE_PROPS } from './coral-shore.js';
import * as P from './coral-plan.js';

const { at, GROUND } = P;
Object.assign(PROPS, PALACE_PROPS, BRIDGE_PROPS, PARK_PROPS, SHORE_PROPS);
export const CORAL_PROPS = Object.keys({ ...PALACE_PROPS, ...BRIDGE_PROPS, ...PARK_PROPS, ...SHORE_PROPS });

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [
  ['crab', ...at(75, 33), 5], ['crab', ...at(328, 33.5), 5], ['crab', ...at(174, 62), 4],
  ['penguin', ...at(296, 40), 5], ['penguin', ...at(14, 38), 4],
  ['bunny', ...at(133, 54), 4], ['cat', ...at(250, 49), 2],
];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [
  { key: 'coralpalace', icon: '👑', name: 'Coral Crown Palace', x: 0, z: 0, r: 17, y: null },
  { key: 'coralslides', icon: '🛝', name: 'Splash Slides', x: P.TOWER[0] - 4, z: (P.TOWER[1] + P.TWIN[1]) / 2 - 6, r: 17, y: null },
  { key: 'coralship', icon: '⛵', name: 'Treasure Ship', x: P.SHIP[0], z: P.SHIP[1], r: 13, y: null },
  { key: 'coralhuts', icon: '🛖', name: 'Beach Huts', x: P.HUTS[1][0], z: P.HUTS[1][1], r: 21, y: null },
];

/** bent palms: [bearing, distance, v] */
export const PALMS = [[20, 65, 0.2], [43, 68, 0.7], [81, 66, 0.45], [126, 61, 0.9], [138, 67, 0.3], [170, 65, 0.6], [277, 64, 0.15], [291, 67, 0.8], [331, 64, 0.35], [344, 69, 0.95], [236, 69, 0.55]];
/** the reef garden: on the sand by the welcome side, and standing in the shallows all round */
export const REEF_LAND = [[111, 38, 0.02], [117, 34, 0.3], [123, 38.5, 0.77], [130, 34.5, 0.53], [137, 38, 0.11], [119, 52, 0.83], [127, 54, 0.36], [142, 33.5, 0.62]];
export const REEF_WET = [[22, 27.5, 0.05], [52, 28.5, 0.8], [88, 27.5, 0.31], [132, 27.5, 0.58], [176, 28, 0.86], [252, 27.5, 0.09], [296, 28, 0.56], [334, 28.5, 0.81]];

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star, isle) {
  const flat = (type, [x, z], o = {}) => put(type, x, z, { y: 0, ...o });
  const lamp = (x, z, y) => world.lamps.push([isle.x + x, y, isle.z + z]);

  // the palace in the lagoon and the bridge to it
  flat('coralpalace', [0, 0], { ry: P.PALACE_RY });
  flat('coralbridge', [0, 0], { ry: P.PALACE_RY });
  lamp(...P.palaceAt(0, -3.8), 29.7);
  for (const [x, z] of [[-6, 7], [6, 7], [-9, -3], [9, -3]]) lamp(...P.palaceAt(x, z), P.DECK.y + 1.2);
  for (const x of [-2.55, 2.55]) lamp(...P.palaceAt(x, P.BRIDGE.foot + 0.2), GROUND + 3);
  put('coralgate', ...P.at(P.ENTRY, 50), { ry: (P.ENTRY * Math.PI) / 180 });
  lamp(...P.at(P.ENTRY, 50), GROUND + 7.5);

  // the water park
  flat('coralslide', P.TOWER);
  flat('coraltwin', P.TWIN, { ry: P.TWIN_RY });

  // the treasure ship
  flat('coralship', P.SHIP, { ry: P.SHIP_RY });
  for (const z of [-1.9, 1.9]) lamp(...P.shipAt(-8.6, z), P.SHIP_DECK + 3.2);

  // stilt huts and their rope bridges
  P.HUTS.forEach((h, k) => {
    flat('coralhut', h, { ry: P.inward(h), v: [0.1, 0.5, 0.9][k] });
    for (const x of [-4.3, 4.3]) lamp(...P.hutAt(k, x, 3.8), P.HUT_DECK + 1.65);
  });
  for (let k = 0; k < 2; k++) {
    const [a, b] = [P.HUTS[k], P.HUTS[k + 1]];
    flat('coralwalk', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { ry: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });
  }

  // fountains, sandcastle, jetty, clams
  flat('coralsplash', P.FOUNT);
  lamp(...P.FOUNT, GROUND + SPOUT);
  flat('coralsandpit', P.PIT);
  const dock = P.at(P.JETTY.bearing, P.JETTY.from);
  flat('coraljetty', dock, { ry: P.inward(dock) });
  lamp(...P.at(P.JETTY.bearing, P.JETTY.to), 2);
  for (const [k, c] of P.CLAMS.entries()) put('coralclam', ...c.p, { ry: c.ry, v: (k + 0.5) / 5 });

  // things that grow
  for (const [a, r, v] of PALMS) put('coralpalm', ...at(a, r), { v, ry: a * 0.11 });
  const [hx, hz] = P.PALM_HAMMOCK, ry = P.inward(P.PALM_HAMMOCK);
  for (const s of [-1, 1]) put('coralpalm', ...P.turned(hx, hz, ry, s * 2.35, 0), { v: 0.04 + 0.02 * s, ry: ry + (s > 0 ? 0 : Math.PI) }); // the pair that holds a hammock: they lean apart
  for (const [a, r, v] of [...REEF_LAND, ...REEF_WET]) put('coralreef', ...at(a, r), { v, ry: a * 0.07 });

  // wish stars, where going there is its own fun
  const s = (p, up, y) => star(p[0], p[1], up, y);
  for (const [x, z] of [[-8.6, 5.4], [8.6, 5.4], [0, -10.4]]) s(P.palaceAt(x, z), 1.3, P.DECK.y);
  s(P.palaceAt(0, 2.6), 1.3, P.DAIS.y);
  s(P.palaceAt(0, 21.5), 1.3, P.BRIDGE.crest);
  s([P.TOWER[0] + P.TOWER_DIR[1] * 2.6, P.TOWER[1] - P.TOWER_DIR[0] * 2.6], 1.3, P.TOWER_TOP);
  for (const k of [3, 5, 7, 9]) { const [x, y, z] = P.LONG_SLIDE[k]; star(x, z, 0.7, y); } // caught on the way down
  s(P.shipAt(1.9, 0.6), 1.3, P.SHIP_DECK + 6.5);
  s(P.shipAt(-7.4, -1.9), 1.3, P.SHIP_DECK + 1.82);
  s(P.hutAt(0, 0.2, 2.6), 1.2, P.HUT_DECK); s(P.hutAt(2, 0.2, 2.6), 1.2, P.HUT_DECK);
  s([(P.HUTS[0][0] + P.HUTS[1][0]) / 2, (P.HUTS[0][1] + P.HUTS[1][1]) / 2], 1.2, P.HUT_DECK);
  s(P.at(P.JETTY.bearing, P.JETTY.to + 0.6), 1.2, P.JETTY.y);
  for (const a of [0, 110]) s(P.at(a, P.TURTLE.r), 1.9, 0); // only the turtle's riders pass these
  s(P.PIT, 1.2, GROUND);
}
