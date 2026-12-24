// The little friends that fly along with a child. Geometry only: each moving part sits at the origin of its own bone,
// and src/game/companions.js places the bones. All four children share one bone row, BUDDY_BONES each.
import { TAU } from '../core/math.js';
import { MeshBuilder, starOutline, heartOutline } from '../gfx/meshbuilder.js';
import { C, PLAYERS, mix } from '../brand.js';

export const BUDDY_BONES = 6;
export const BUDDY_KINDS = ['fairy', 'butterflies', 'cloud', 'kite', 'star'];

const flat = (m, outline, s, col, y = 0, z = 0) => { // a two-sided shape standing in the x-y plane
  m.color(col, m.emissive);
  for (const f of [1, -1]) {
    const c = m.v(0, y, z + f * 0.004, 0, 0, f), a = m.count, n = outline.length;
    for (const [x, u] of outline) m.v(x * s, y + u * s, z + f * 0.004, 0, 0, f);
    for (let k = 0; k < n; k++) f > 0 ? m.tri(c, a + k, a + (k + 1) % n) : m.tri(c, a + (k + 1) % n, a + k);
  }
};

/** one mesh for one child: kind, their place among the four, and how fine (1 or 0.5) */
export function buildBuddy(kind, slot, q = 1) {
  const m = new MeshBuilder(), col = PLAYERS[slot].color, pale = mix(col, C.white, 0.55), seg = (n) => Math.max(5, Math.round(n * q)), base = slot * BUDDY_BONES;
  const on = (b, mat = 0) => { m.set({ mat, bone: base + b, bone2: base + b, weight: 0, tint: 0 }); m.emissive = 0; return m; };
  const ball = (x, y, z, r, c, e = 0, ry = r, rz = r) => m.color(c, e).ball(x, y, z, r, ry, rz, seg(12), seg(8));
  const face = (y, z, r) => { for (const s of [1, -1]) ball(s * r * 0.38, y + r * 0.08, z, r * 0.13, C.plum, 0, r * 0.19, r * 0.08);
  ball(0, y - r * 0.22, z, r * 0.16, C.rose, 0, r * 0.07, r * 0.05); };
  if (kind === 'fairy') { // a round little light with two see-through-looking wings
    on(0, 6); ball(0, 0, 0, 0.11, mix(C.butter, C.white, 0.35), 0.9); face(0, 0.108, 0.11);
    on(0, 3); ball(0, 0.135, 0, 0.035, col, 0.4); ball(0, -0.125, 0, 0.026, col, 0.4);
    for (const [b, s] of [[1, 1], [2, -1]]) { on(b, 3); ball(s * 0.12, 0.03, -0.02, 0.10, pale, 0.45, 0.062, 0.010); ball(s * 0.09, -0.06, -0.02, 0.06, C.white, 0.45, 0.038, 0.008); }
  } else if (kind === 'butterflies') {
    for (const [b, c] of [[0, col], [3, mix(col, C.butter, 0.6)]]) {
      on(b); ball(0, 0, 0, 0.022, C.plum, 0, 0.022, 0.085); ball(0, 0.012, 0.085, 0.028, C.plum);
      for (const s of [1, -1]) m.color(C.plum).tube([[s * 0.01, 0.03, 0.09], [s * 0.04, 0.085, 0.13]], 0.005, 4);
      for (const [w, s] of [[1, 1], [2, -1]]) { on(b + w); ball(s * 0.085, 0, 0.035, 0.085, c, 0.3, 0.008, 0.070);
      ball(s * 0.065, 0, -0.050, 0.062, mix(c, C.white, 0.4), 0.3, 0.008, 0.052); ball(s * 0.105, 0.009, 0.04, 0.025, C.white, 0.5, 0.004, 0.022); }
    }
  } else if (kind === 'cloud') { // a small puff that rains hearts
    on(0); ball(0, 0, 0, 0.15, C.white, 0.35, 0.12, 0.12); for (const [x, y, r] of [[0.14, -0.02, 0.10], [-0.14, -0.02, 0.10], [0.07, 0.07, 0.09], [-0.06, 0.065, 0.08]]) ball(x, y, 0, r, C.white, 0.35);
    face(-0.01, 0.135, 0.14);
    for (let k = 1; k <= 3; k++) { on(k, 3); flat(m, heartOutline(1, seg(16)), 0.05, k === 2 ? pale : col); }
  } else if (kind === 'kite') { // a diamond with a tail of bows that follows along
    on(0); flat(m, [[0, 0.30], [-0.20, 0.06], [0, -0.26], [0.20, 0.06]], 1, col); flat(m, [[0, 0.20], [-0.12, 0.05], [0, -0.14], [0.12, 0.05]], 1, C.butter, 0, 0.006);
    m.color(C.white).tube([[0, 0.29, 0.012], [0, -0.25, 0.012]], 0.008, 4); m.tube([[-0.19, 0.06, 0.012], [0.19, 0.06, 0.012]], 0.008, 4); face(0.06, 0.02, 0.12);
    for (let k = 1; k <= 5; k++) { on(k); const c = k & 1 ? C.butter : pale; for (const s of [1, -1]) ball(s * 0.045, 0, 0, 0.048, c, 0.2, 0.028, 0.014); ball(0, 0, 0, 0.018, col); }
  } else { // star sprite, with two sparks that circle it
    on(0, 3); m.color(C.gold, 0.55).extrude(starOutline(0.17, 0.085), 0.09, 0, 0, -0.045); face(0, 0.052, 0.13);
    for (const b of [1, 2]) { on(b, 6); m.color(b === 1 ? pale : C.white, 0.9).extrude(starOutline(0.05, 0.022), 0.018, 0, 0, -0.009); }
  }
  return m.packRigged();
}
