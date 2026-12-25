// Bone texture layout, shared by the renderer (GPU side) and the rigs (CPU side, testable in node).
// One row per actor: texel 0 = tint rgb + glow, texel 1 = face frame + spare, then 3 texels per bone from BONE0.
export const ROWS = 144, ROW_W = 96, BONE0 = 4;
export const PLAYERS_MAX = 5;                 // how many children the shaders know (uWho), and
export const VIEWS_MAX = 8;                   // how many pictures one frame may hold: five tiles, a spare one, and room
export const ATLAS_X = 4, ATLAS_Y = 5;        // pictures in the sprite atlas, across and down
export const badge = (slot) => (slot < 4 ? 8 + slot : 12 + slot); // where a player's badge is: 8 9 10 11, then 16
