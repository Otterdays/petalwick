// Coral Crown Lagoon: what stands on it. Shapes go into PROPS, layout() places them.
import { TAU, rng } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { PROPS } from '../props.js';

/** animals that live here: [kind, local x, local z, how many]. Kinds are in src/actors/critters.js */
export const HERDS = [];
/** places with a name: { key, icon, name, x, z (local), r, y: null or a height } */
export const SPOTS = [];

/** put(type, x, z, options) and star(x, z, up, y) take local coordinates; world is the whole World */
export function layout(world, put, star) {
}
