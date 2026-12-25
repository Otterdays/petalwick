// Everything high above: places from about 60 m up to 1000 m. Props that float are cut into their own layers (see World.mesh),
// so they cost nothing to a child on the ground. A place in the sky needs y in its options and solids to stand on.
import { PROPS } from './props.js';

/** places with a name: { key, icon, name, x, z, r, y } in world coordinates */
export const SKY_SPOTS = [];

export function layoutSky(world, star) {
}
