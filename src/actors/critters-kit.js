// The little modelling kit every critter file shares. Seven joints (0 body, 1 and 2 wings or claws, 3 head, 4 tail,
// 5 and 6 legs), turned by the critter shader. White parts marked "tint" take the animal's own colour.
// +z is forward, feet stand at y = 0.
import { MeshBuilder } from '../gfx/meshbuilder.js';
import { skin, ball, limb, patch } from '../gfx/skin.js';
import { C, CRITTER as K } from '../brand.js';

export { skin, ball, limb, patch, C, K };
export const W = C.white, FUR = 1, GLOSS = 5, GLOW = 6, SMOOTH = 0;
export const O = [0, 0, 0], T = { tint: 1 };
export const both = (f) => [1, -1].flatMap((s) => f(s)); // the same thing left and right

/** a small modelling kit: on(joint, colour, tint, material) for single pieces, coat() for one seamless body */
export const kit = (q) => {
  const m = new MeshBuilder(q), fine = q >= 1;
  const on = (bone, col, tint = 0, mat = FUR) => { m.set({ bone, bone2: bone, weight: 0, tint, mat }); m.color(col); return m; };
  const coat = (shapes, o, mat = FUR) => { on(0, W, 1, mat); return skin(m, shapes, o); };
  /** big shining eyes: a dark drop, a coloured glow low down, two lights */
  const eyes = (bone, x, y, z, r, col = K.iris, out = 0.35) => { for (const s of [1, -1]) {
    on(bone, K.ink, 0, GLOSS).ball(s * x, y, z, r * 0.78, r, r * 0.55, 10, 7); if (!fine) continue;
    on(bone, col, 0, GLOW).ball(s * (x + r * out * 0.25), y - r * 0.42, z + r * 0.34, r * 0.42, r * 0.34, r * 0.2, 6, 4);
    on(bone, W, 0, GLOW).ball(s * x + r * 0.22, y + r * 0.4, z + r * 0.42, r * 0.3, r * 0.32, r * 0.18, 6, 4); on(bone, W, 0, GLOW).ball(s * x - r * 0.26, y - r * 0.12, z + r * 0.5, r * 0.13, r * 0.13, r * 0.1, 5, 4);
  } };
  const smile = (bone, y, z, w) => { if (fine) { on(bone, K.ink); m.tube([[-w, y + w * 0.45, z - w * 0.25], [-w * 0.5, y - w * 0.15, z], [0, y + w * 0.3, z + w * 0.05], [w * 0.5, y - w * 0.15, z], [w, y + w * 0.45, z - w * 0.25]], w * 0.13, 4); } };
  /** a flat, two-sided shape lying in the x-z plane, for wings */
  const sheet = (outline, y = 0) => { for (const f of [1, -1]) { const c = m.v(...outline.mid.slice(0, 1), y + f * 0.002, outline.mid[1], 0, f, 0), a = m.count, n = outline.pts.length; for (const [x, z] of outline.pts) m.v(x, y + f * 0.002, z, 0, f, 0); for (let k = 0; k < n; k++) { const u = a + k, v = a + (k + 1) % n; (f > 0) === outline.ccw ? m.tri(c, u, v) : m.tri(c, v, u); } } };
  /** a flat shape standing in the x-y plane, seen from both sides: the peacock's feathers. pts go anticlockwise seen from +z */
  const card = (cx, cy, pts, z = 0) => { for (const f of [1, -1]) { const c = m.v(cx, cy, z * f, 0, 0, f), a = m.count, n = pts.length; for (const [x, y] of pts) m.v(x, y, z * f, 0, 0, f); for (let k = 0; k < n; k++) { const u = a + k, v = a + (k + 1) % n; f > 0 ? m.tri(c, u, v) : m.tri(c, v, u); } } };
  return { m, on, coat, eyes, smile, sheet, card, fine };
};
