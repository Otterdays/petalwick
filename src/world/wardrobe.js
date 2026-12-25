// The Dressing Rose: an open-air dressing place ten steps from where every child starts. A rose-shaped stage with three
// golden mirrors, an open wardrobe full of dresses and a basket of fresh clothes. What it does is in src/game/wardrobe.js.
// Local space: +z is the open side, turned to the spawn.
import { TAU } from '../core/math.js';
import { hex, mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { PROPS, rbox, bowShape } from './props.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold, S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
export const ROSE = { x: 10, z: 14.5, ry: Math.atan2(-10, 4.5) }, STAGE = 0.32;
/** where a child stands: before the mirrors, by the wardrobe, by the basket (local) */
export const MAT = [0, 0.35], RACK = [-2.05, 0.75], BASKET = [2.05, 0.75];
const GLASS = hex('#CFEFFF'), LIT = hex('#FFE9AE'), WOOD = hex('#FFE3EE');

const arch = (w, h, n) => { const p = [[-w / 2, 0], [w / 2, 0]], r = w / 2; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI; p.push([Math.cos(a) * r, h - r + Math.sin(a) * r]); } return p; };
const face = (m, pts, z) => { const c = m.v(0, pts.reduce((s, p) => s + p[1], 0) / pts.length, z, 0, 0, 1), a = m.count; for (const [x, y] of pts) m.v(x, y, z, 0, 0, 1); for (let k = 0; k < pts.length; k++) m.tri(c, a + k, a + (k + 1) % pts.length); };
const lay = (m, pts, y, z = 0) => { const c = m.v(0, y, z, 0, 1, 0), a = m.count; for (const [x, q] of pts) m.v(x, y, z - q, 0, 1, 0); for (let k = 0; k < pts.length; k++) m.tri(c, a + k, a + (k + 1) % pts.length); };

function mirror(m, d, w, h) {
  const n = S(d, 16, 9, 5), out = arch(w + 0.34, h + 0.17, n), glass = arch(w, h, n);
  m.set({ gloss: 0.7 }).color(GOLD, 0.15).extrude(out, 0.2, 0, 0, 0); // frame, and a back that is nice too
  if (d < 2) m.tube([...glass.slice(1), glass[0]].map(([x, y]) => [x, y + 0.02, 0.12]), 0.055, S(d, 7, 4));
  m.set({ gloss: 1, sparkle: 0.35 }).color(GLASS, 0.25); face(m, glass.map(([x, y]) => [x, y + 0.03]), 0.115); m.set({ sparkle: 0 });
  if (d < 2) { m.color(W, 0.35); for (const [x, t] of [[-0.18, 0.13], [0.06, 0.06]]) m.quad([x * w - t, 0.35, 0.122], [x * w + t, 0.35, 0.122], [x * w + t + 0.35, h * 0.86, 0.122], [x * w - t + 0.35, h * 0.86, 0.122]); } // a glint
  m.set({ gloss: 0 }); if (d < 2) for (let k = 0; k < 9; k += S(d, 1, 2)) { const a = k / 8 * Math.PI, r = w / 2 + 0.1; m.color(LIT, 1).ball(Math.cos(a) * r, h - w / 2 + Math.sin(a) * r, 0.17, 0.085, 0.085, 0.085, S(d, 8, 5), S(d, 6, 4)); }
}
function dress(m, d, x, y, z, s, col) {
  const n = S(d, 14, 7), hi = mix(col, W, 0.35); m.color(GOLD, 0.2).tube([[x, y + 0.98 * s, z], [x, y + 1.12 * s, z]], 0.018, 4);
  m.loft([[0, 0.3, 0.2, col], [0.04, 0.31, 0.21, hi], [0.4, 0.17, 0.12, col], [0.56, 0.1, 0.08, mix(col, C.plum, 0.12)], [0.86, 0.16, 0.09, col], [0.96, 0.06, 0.05, hi]].map(([h, rx, rz, c]) => ({ p: [x, y + h * s, z], rx: rx * s, rz: rz * s, col: c })), n, { flat: true, capA: false, wave: (r, th) => [r < 2 && d === 0 ? 1 + 0.12 * Math.cos(th * 7) : 1] });
  if (d === 0) for (const e of [-1, 1]) m.color(hi).ball(x + e * 0.17 * s, y + 0.86 * s, z, 0.075 * s, 0.07 * s, 0.075 * s, 7, 5);
}
PROPS.dressingrose = {
  shadows: [{ x: 0, z: 0, r: 3.2, h: 0.5 }, { x: 0, z: -2, r: 1.8, h: 3 }],
  solids: [
    { x: 0, z: 0, r: 3.05, y0: -2, y1: STAGE, platform: 1 },
    { x: 0, z: -2.05, hx: 0.85, hz: 0.18, ry: 0, y0: 0, y1: 3.4 }, { x: -1.62, z: -1.62, hx: 0.68, hz: 0.18, ry: 0.62, y0: 0, y1: 2.9 }, { x: 1.62, z: -1.62, hx: 0.68, hz: 0.18, ry: -0.62, y0: 0, y1: 2.9 },
    { x: -2.6, z: -0.35, hx: 0.36, hz: 0.72, ry: 0, y0: 0, y1: 2.5 }, { x: 2.5, z: -0.35, r: 0.5, y0: 0, y1: 1.0 },
  ],
  build(m, d) {
    m.ao = null; const seg = S(d, 48, 24, 12), petals = 8;
    // the stage: a rose seen from above, two rows of petals and a smooth floor
    m.color(mix(C.rose, W, 0.12)).loft([[-0.5, 3.0], [0.1, 3.12], [0.22, 3.12], [0.27, 3.02]].map(([y, r]) => ({ p: [0, y, 0], rx: r })), seg, { flat: true, capA: false, capB: true, wave: (_, t) => [1 + 0.055 * Math.abs(Math.sin(t * petals / 2))] });
    m.color(mix(C.blush, W, 0.35)).lathe(0, 0, 0, [[0.1, 2.72], [STAGE - 0.05, 2.72], [STAGE, 2.66]], seg); m.set({ gloss: 0.5 }).color(GOLD, 0.2).lathe(0, 0, 0, [[STAGE - 0.02, 2.36], [STAGE + 0.012, 2.34]], seg, {}).set({ gloss: 0 }); m.color(CREAM, 0.08).lathe(0, 0, 0, [[STAGE, 2.24], [STAGE + 0.02, 2.22]], seg, {});
    m.color(mix(C.rose, W, 0.2), 0.12); lay(m, heartOutline(0.95, S(d, 32, 18, 10)), STAGE + 0.03, MAT[1]); if (d < 2) { m.color(mix(C.rose, W, 0.75), 0.12); lay(m, heartOutline(0.68, S(d, 32, 18)), STAGE + 0.04, MAT[1]); }
    // three mirrors: you see yourself from every side
    m.push(0, STAGE, -2.05); mirror(m, d, 1.36, 2.9); m.pop(); for (const s of [-1, 1]) { m.push(s * 1.62, STAGE, -1.62, -s * 0.62); mirror(m, d, 1.02, 2.4); m.pop(); }
    if (d < 2) bowShape(m, 0, STAGE + 3.2, -1.95, 0.85, C.rose, d); else m.color(C.rose).ball(0, STAGE + 3.2, -1.95, 0.8, 0.4, 0.25, 8, 5);
    // the wardrobe: a little open house of dresses
    m.push(-2.6, STAGE, -0.35, Math.PI / 2 - 0.25); m.color(WOOD); rbox(m, 0, 0, 0, 1.5, 0.22, 0.78, { seg: S(d, 20, 12, 8), bevel: 0.07, pow: 7 }); rbox(m, 0, 0.2, -0.33, 1.44, 2.05, 0.1, { seg: S(d, 16, 10, 8), bevel: 0.04, pow: 9 }); for (const s of [-1, 1]) rbox(m, s * 0.69, 0.2, 0, 0.1, 2.05, 0.72, { seg: S(d, 16, 10, 8), bevel: 0.04, pow: 8 });
    m.color(mix(C.rose, W, 0.25)); rbox(m, 0, 2.22, 0, 1.66, 0.2, 0.92, { seg: S(d, 22, 12, 8), bevel: 0.09, pow: 6 }); m.color(mix(C.blush, W, 0.3)).extrude(arch(1.5, 0.75, S(d, 14, 8, 4)).map(([x, y]) => [x, y * 0.72]), 0.12, 0, 2.4, 0.28); m.set({ gloss: 0.7 }).color(GOLD, 0.25).extrude(heartOutline(0.2, S(d, 20, 12, 8)), 0.1, 0, 2.66, 0.38).set({ gloss: 0 });
    if (d < 2) { m.color(GOLD, 0.2).tube([[-0.66, 2.0, 0.02], [0.66, 2.0, 0.02]], 0.035, 6); [C.rose, C.butter, C.mint, C.sky, C.lilac].forEach((c, k) => dress(m, d, -0.5 + k * 0.25, 0.86, 0.04, 0.95, c)); for (const s of [-1, 1]) { m.push(s * 0.74, 0.2, 0.36, s * 1.9); m.color(mix(C.blush, W, 0.45)); rbox(m, 0.34 * -s * -1, 0, 0, 0.66, 2.0, 0.07, { seg: 12, bevel: 0.03, pow: 9 }); m.color(GOLD, 0.2).ball(s * 0.6, 1.0, 0.07, 0.05, 0.05, 0.05, 7, 5); m.pop(); } }
    m.pop();
    // the basket of fresh clothes, and a hat stand beside it
    m.push(2.5, STAGE, -0.35); m.color(hex('#F2C79A')).loft([[0, 0.36], [0.1, 0.42], [0.55, 0.5], [0.62, 0.55], [0.68, 0.5]].map(([y, r]) => ({ p: [0, y, 0], rx: r })), S(d, 28, 14, 8), { flat: true, capA: false, capB: false, wave: (r, t) => [d === 0 ? 1 + 0.025 * Math.sin(t * 14 + r * 1.6) : 1] });
    if (d < 2) { m.color(C.mint).torus(0, 0.36, 0, 0.49, 0.05, S(d, 26, 14), 5, 0, TAU, 'y'); bowShape(m, 0, 0.4, 0.52, 0.2, C.mint, d); }
    [[C.sky, -0.18, 0.72, 0.1], [C.butter, 0.2, 0.76, 0.02], [W, -0.02, 0.88, -0.16], [C.blush, 0.02, 0.8, 0.24]].forEach(([c, x, y, z]) => { m.color(mix(c, W, 0.15)); rbox(m, x, y - 0.12, z, 0.44, 0.2, 0.36, { seg: S(d, 14, 9, 6), bevel: 0.08, pow: 4 }); if (d === 0) { m.color(mix(c, C.plum, 0.12)); rbox(m, x, y - 0.045, z + 0.01, 0.45, 0.03, 0.37, { seg: 14, bevel: 0.01, pow: 4 }); } });
    m.set({ gloss: 0.6 }).color(GOLD, 0.2).lathe(0.12, 0, -0.95, [[0, 0.24], [0.06, 0.22], [0.12, 0.05], [1.5, 0.04], [1.62, 0.09], [1.66, 0.02]], S(d, 14, 8, 5)).set({ gloss: 0 }); m.color(C.lilac).lathe(0.12, 1.55, -0.95, [[0, 0.34], [0.03, 0.35], [0.05, 0.19], [0.22, 0.17], [0.27, 0.1]], S(d, 24, 12, 7)); if (d < 2) { m.color(C.rose).torus(0.12, 1.63, -0.95, 0.19, 0.03, S(d, 20, 12), 5, 0, TAU, 'y'); m.color(C.butter).ball(0.3, 1.66, -0.85, 0.06, 0.06, 0.06, 7, 5); }
    m.pop();
    // two rose lamps mark the way in
    for (const s of [-1, 1]) { const x = s * 2.2, z = 1.75; m.color(hex('#6CCB9F')).tube([[x, 0.1, z], [x + s * 0.08, 0.9, z + 0.04], [x, 1.7, z]], 0.055, S(d, 8, 5, 4)); if (d < 2) for (const [y, e] of [[0.65, 1], [1.1, -1]]) m.ball(x + e * 0.2, y, z, 0.2, 0.05, 0.1, S(d, 10, 6), 4); m.color(LIT, 1).ball(x, 1.86, z, 0.15, 0.17, 0.15, S(d, 12, 8, 5), S(d, 8, 5, 4)); for (let k = 0; k < S(d, 6, 5, 4); k++) { const a = k / S(d, 6, 5, 4) * TAU; m.color(k & 1 ? C.rose : mix(C.rose, W, 0.25), 0.25).ball(x + Math.cos(a) * 0.17, 1.8, z + Math.sin(a) * 0.17, 0.13, 0.19, 0.13, S(d, 10, 6, 4), S(d, 7, 5, 3)); } }
    if (d === 0) for (let k = 0; k < 5; k++) { const a = Math.PI * (0.18 + k * 0.16); m.push(Math.cos(a) * 2.5, STAGE + 0.02, Math.sin(a) * 2.5, k); m.color([C.butter, C.sky, W, C.mint, C.blush][k], 0.1); lay(m, starOutline(0.13, 0.06), 0); m.pop(); }
  },
};
/** a local point in the world */
export const roseAt = ([x, z]) => { const c = Math.cos(ROSE.ry), s = Math.sin(ROSE.ry); return [ROSE.x + x * c + z * s, ROSE.z - x * s + z * c]; };
export function layoutWardrobe(world) { world.put('dressingrose', ROSE.x, ROSE.z, { ry: ROSE.ry }); }
