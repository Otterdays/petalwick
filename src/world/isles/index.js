// Places everything on the far isles. Each isle has one file for its land, one for its props and one in src/game/isles.
import { ISLES } from './land.js';
import * as sweet from './sweet.js';
import * as linden from './linden.js';
import * as moon from './moon.js';
import * as coral from './coral.js';
import * as fair from './fair.js';
import * as fern from './fern.js';

const PARTS = { sweet, linden, moon, coral, fair, fern };
const here = (f) => ISLES.flatMap((i) => f(PARTS[i.id], i));
export const ISLE_HERDS = here((p, i) => p.HERDS.map(([kind, x, z, n]) => [kind, x + i.x, z + i.z, n]));
export const ISLE_SPOTS = here((p, i) => p.SPOTS.map((s) => ({ y: null, ...s, x: s.x + i.x, z: s.z + i.z, isle: i.id })));

export function layoutIsles(world, star) {
  for (const i of ISLES) PARTS[i.id].layout(world, (type, x, z, o) => world.put(type, i.x + x, i.z + z, o), (x, z, up, y) => star(i.x + x, i.z + z, up, y), i);
}
