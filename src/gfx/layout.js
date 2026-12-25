// Bone texture layout, shared by the renderer (GPU side) and the rigs (CPU side, testable in node).
// One row per actor: texel 0 = tint rgb + glow, texel 1 = face frame + spare, then 3 texels per bone from BONE0.
export const ROWS = 144, ROW_W = 96, BONE0 = 4;
