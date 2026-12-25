// Bone texture layout, shared by the renderer (GPU side) and the rigs (CPU side, testable in node).
// One row per actor: texel 0 = tint rgb + glow, texel 1 = face frame + spare, then 3 texels per bone from BONE0.
export const ROWS = 160, ROW_W = 96, BONE0 = 4;
/** a player's own row. The first four are 0 to 3; the fifth came later, when 4 was already a pony's */
export const playerRow = (slot) => (slot < 4 ? slot : 140 + slot);
