// The Petal Cloud: one great pastel airship moored in the sky by the first island. It never travels (bobbing
// would break collision); its propellers, flags, lanterns and toys move instead (src/game/airship.js).
//
// Ship space: +z is the prow, x = across, y = 0 is the one floor level of the rooms and the promenade deck.

/** where the ship hangs. ry turns it so the plaza sees its side and the cloud whale passes clear */
export const SHIP = { x: 96, y: 36, z: 96, ry: -Math.PI / 4 };
/** ship space to world */
export const shipXZ = (a, b) => [SHIP.x + a * Math.cos(SHIP.ry) + b * Math.sin(SHIP.ry), SHIP.z - a * Math.sin(SHIP.ry) + b * Math.cos(SHIP.ry)];

/** the game room's clear floor, for whoever puts games in it: centre of the floor, size, turn (local +x is w, +z is d) */
const GAME_MID = 12.3;
export const GAMEROOM = { x: shipXZ(0, GAME_MID)[0], y: SHIP.y, z: shipXZ(0, GAME_MID)[1], ry: SHIP.ry, w: 14, d: 10.4 };

export function layoutAirship(world, star) { }
