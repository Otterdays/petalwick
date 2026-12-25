// The Starfall Express: a midnight-blue steam engine with gold trim, and carriages with starry roofs. Model space: +z is
// forward, y 0 is the top of the rail. Bones: 0 the body, 1-6 axles, 7 and 8 the side rods.
import { TAU } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { MeshBuilder, starOutline } from '../../gfx/meshbuilder.js';
import { Skeleton } from '../rig.js';

const NAVY = hex('#2F3F9E'), DEEP = hex('#24307C'), SKY = hex('#5C74E0'), GOLD = C.gold, LIT = hex('#FFE3A0'), RED = hex('#E8558F'), W = C.white, CLOTH = 0, GLOSS = 5, GLOW = 6;
export const WHEEL_R = 0.62, SMALL_R = 0.4, CAR_LEN = 8.2, GAP = 9.3;
const DRIVE = [1.5, 0, -1.5], ENGINE_AXLES = [[1.5, WHEEL_R], [0, WHEEL_R], [-1.5, WHEEL_R], [3.1, SMALL_R], [-3.1, SMALL_R], [-4.0, SMALL_R]], CAR_AXLES = [[2.9, SMALL_R], [1.9, SMALL_R], [-1.9, SMALL_R], [-2.9, SMALL_R], [0, 0.01], [0, 0.01]];
const bones = (ax) => new Skeleton([['body', -1, 0, 0, 0], ...ax.map(([z, r], k) => ['a' + k, 0, 0, r, z]), ['rodL', 0, 0, WHEEL_R, 0], ['rodR', 0, 0, WHEEL_R, 0]]);
export const ENGINE = bones(ENGINE_AXLES), CARRIAGE = bones(CAR_AXLES);
/** where children sit: the cab, then each carriage */
export const CAB_SEATS = [[0.55, 1.75, -2.6], [-0.55, 1.75, -2.6]], CAR_SEATS = [[0.72, 1.45, 2.2], [-0.72, 1.45, 2.2], [0.72, 1.45, -1.6], [-0.72, 1.45, -1.6]];

const tools = (q) => { const m = new MeshBuilder(q); return { m, use: (mat, bone, col, em = 0) => m.set({ mat, bone, bone2: bone, weight: 0, tint: 0 }).color(col, em) }; };
/** a tube along z: [[z, radius, y], ...] */
const along = (m, x, list, seg) => m.loft(list.map(([z, r, y]) => ({ p: [x, y, z], rx: r })), seg);
function soft(m, x, y, z, w, h, l, b = 0.1) { // a block with rounded corners, seen from above
  const k = (t) => [1 / (Math.abs(Math.cos(t)) ** 7 + Math.abs(Math.sin(t)) ** 7) ** (1 / 7)];
  m.loft([[y, 1], [y + h - b, 1], [y + h - b * 0.3, 1 - b * 0.35 / Math.min(w, l)], [y + h, 1 - b * 1.6 / Math.min(w, l)]].map(([p, s]) => ({ p: [x, p, z], rx: w / 2 * s, rz: l / 2 * s })), 20, { flat: true, wave: (_, t) => k(t) });
}
function wheel(use, m, bone, z, r, fine) {
  for (const s of [-1, 1]) {
    use(GLOSS, bone, RED).torus(s * 0.86, r, z, r * 0.86, r * 0.14, 24, 6, 0, TAU, 'x'); use(GLOSS, bone, GOLD); m.tube([[s * 0.8, r, z], [s * 1.02, r, z]], r * 0.2, 12);
    if (fine) for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; m.tube([[s * 0.88, r, z], [s * 0.88, r + Math.sin(a) * r * 0.84, z + Math.cos(a) * r * 0.84]], 0.035, 5); }
  }
  use(CLOTH, bone, DEEP).tube([[-0.86, r, z], [0.86, r, z]], 0.08, 8);
}
export function buildEngine(q = 1) {
  const { m, use } = tools(q), fine = q > 0.7;
  use(CLOTH, 0, DEEP); soft(m, 0, 0.72, -0.6, 1.5, 0.36, 8.2); use(GLOSS, 0, GOLD); for (const s of [-1, 1]) m.tube([[s * 0.78, 1.0, -4.6], [s * 0.78, 1.0, 3.5]], 0.05, 6);
  // boiler, bands, smokebox and a kind round face with a star
  use(GLOSS, 0, NAVY); along(m, 0, [[-1.9, 0.92, 2.0], [2.5, 0.92, 2.0]], 32); use(GLOSS, 0, DEEP); along(m, 0, [[2.4, 0.99, 2.0], [3.35, 0.99, 2.0], [3.5, 0.9, 2.0], [3.56, 0.6, 2.0]], 32);
  use(GLOSS, 0, GOLD); for (const z of [-1.4, -0.3, 0.8, 1.9]) m.torus(0, 2.0, z, 0.93, 0.045, 36, 6); m.torus(0, 2.0, 3.5, 0.88, 0.06, 36, 7); if (fine) for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; m.ball(Math.cos(a) * 0.76, 2 + Math.sin(a) * 0.76, 3.55, 0.035, 0.035, 0.035, 6, 4); }
  use(GLOSS, 0, GOLD, 0.3).extrude(starOutline(0.4, 0.19), 0.12, 0, 2.0, 3.6);
  use(GLOSS, 0, GOLD).tube([[0, 2.9, 3.0], [0, 3.05, 3.3]], 0.22, 14); use(GLOW, 0, LIT, 1).ball(0, 3.1, 3.42, 0.27, 0.27, 0.16, 18, 12); // the great lamp
  use(GLOSS, 0, DEEP).lathe(0, 2.75, 2.7, [[0, 0.32], [0.2, 0.24], [0.8, 0.26], [1.0, 0.44], [1.2, 0.46], [1.22, 0.3]], 24); use(GLOSS, 0, GOLD).torus(0, 3.93, 2.7, 0.46, 0.05, 28, 6, 0, TAU, 'y');
  use(GLOSS, 0, GOLD).lathe(0, 2.8, 1.1, [[0, 0.4], [0.35, 0.38], [0.55, 0.26], [0.66, 0.04]], 24).lathe(0, 2.82, 0.0, [[0, 0.1], [0.3, 0.1], [0.34, 0.24], [0.5, 0.2], [0.66, 0.06]], 18); use(GLOSS, 0, GOLD).cyl(0.2, 2.85, -1.0, 0.05, 0.5, 8).ball(0.2, 3.42, -1.0, 0.1, 0.12, 0.1, 10, 7);
  // the cab: big arched openings, a starry roof, a warm glow inside
  use(GLOSS, 0, NAVY); soft(m, 0, 1.05, -2.75, 2.5, 0.95, 1.9); for (const x of [-1.15, 1.15]) for (const z of [-3.55, -1.95]) soft(m, x, 1.9, z, 0.18, 1.55, 0.18, 0.05); use(GLOW, 0, LIT, 1).ball(0, 3.2, -2.75, 0.14, 0.14, 0.14, 10, 7);
  roof(m, use, 0, 3.42, -2.75, 1.5, 2.6, fine); use(CLOTH, 0, RED).ball(0.55, 1.98, -2.6, 0.34, 0.1, 0.34, 14, 6).ball(-0.55, 1.98, -2.6, 0.34, 0.1, 0.34, 14, 6);
  use(GLOSS, 0, NAVY); soft(m, 0, 1.05, -4.3, 2.2, 1.15, 0.95); use(CLOTH, 0, hex('#5A4A7A')); for (let k = 0; k < (fine ? 9 : 4); k++) m.ball(((k * 0.618) % 1 - 0.5) * 1.7, 2.2, -4.3 + ((k * 0.37) % 1 - 0.5) * 0.6, 0.26, 0.2, 0.24, 8, 6);
  // running boards, soft bumper, buffers
  use(GLOSS, 0, RED); for (const s of [-1, 1]) { soft(m, s * 1.05, 1.42, 0.4, 0.5, 0.1, 4.6, 0.04); m.tube([[s * 0.8, 0.75, 3.6], [s * 0.8, 0.75, 4.05]], 0.16, 14, 0.24); } use(GLOSS, 0, GOLD); for (let k = -3; k <= 3; k++) m.tube([[k * 0.17, 0.85, 3.75], [k * 0.3, 0.2, 4.2]], 0.05, 6); m.tube([[-0.95, 0.2, 4.16], [0, 0.2, 4.3], [0.95, 0.2, 4.16]], 0.06, 7);
  ENGINE_AXLES.forEach(([z, r], k) => wheel(use, m, k + 1, z, r, fine)); for (const [k, s] of [[7, -1], [8, 1]]) { use(GLOSS, k, hex('#F3E9FF')); m.tube([[s * 1.08, WHEEL_R, DRIVE[0]], [s * 1.08, WHEEL_R, DRIVE[2]]], 0.075, 8); use(GLOSS, k, GOLD); for (const z of DRIVE) m.ball(s * 1.12, WHEEL_R, z, 0.13, 0.13, 0.13, 10, 7); use(GLOSS, 0, SKY); m.tube([[s * 1.05, 0.95, 2.1], [s * 1.05, 0.95, 3.1]], 0.27, 16); }
  return m.packRigged();
}
function roof(m, use, x, y, z, hw, l, fine) { // an arched roof, night blue above, with gold stars
  const n = fine ? 14 : 8, P = (k, r) => { const a = k / n * Math.PI; return [x + Math.cos(a) * hw * r, y + Math.sin(a) * 0.62 * r]; };
  for (let k = 0; k < n; k++) { const a = P(k, 1), b = P(k + 1, 1), c = P(k, 0.93), d = P(k + 1, 0.93); use(GLOSS, 0, mix(DEEP, SKY, Math.sin((k + 0.5) / n * Math.PI) * 0.35)); m.quad([a[0], a[1], z + l / 2], [a[0], a[1], z - l / 2], [b[0], b[1], z - l / 2], [b[0], b[1], z + l / 2]); use(CLOTH, 0, mix(NAVY, W, 0.55)); m.quad([d[0], d[1] - 0.03, z + l / 2], [d[0], d[1] - 0.03, z - l / 2], [c[0], c[1] - 0.03, z - l / 2], [c[0], c[1] - 0.03, z + l / 2]); }
  for (const s of [-1, 1]) { use(GLOSS, 0, GOLD); m.tube(Array.from({ length: n + 1 }, (_, k) => { const p = P(k, 0.98); return [p[0], p[1], z + s * l / 2]; }), 0.06, 6); }
  use(GLOSS, 0, GOLD, 0.4); const k = Math.round(l * 2.2); for (let i = 0; i < k; i++) { const a = 0.35 + (i * 0.618 % 1) * 2.4, X = x + Math.cos(a) * (hw + 0.01), Y = y + Math.sin(a) * 0.63, Z = z - l / 2 + 0.25 + (l - 0.5) * (i + 0.5) / k; m.ball(X, Y, Z, 0.075, 0.03, 0.075, 5, 4); }
}
export function buildCarriage(q = 1, hue = RED, last = false) {
  const { m, use } = tools(q), fine = q > 0.7, L = CAR_LEN;
  use(CLOTH, 0, DEEP); soft(m, 0, 0.75, 0, 2.3, 0.28, L); use(GLOSS, 0, NAVY); for (const s of [-1, 1]) soft(m, s * 1.2, 1.0, 0, 0.14, 0.85, L, 0.05); for (const s of [-1, 1]) soft(m, 0, 1.0, s * (L / 2 - 0.07), 2.4, 0.85, 0.14, 0.05);
  use(GLOSS, 0, GOLD); for (const s of [-1, 1]) for (const y of [1.08, 1.86]) m.tube([[s * 1.28, y, -L / 2], [s * 1.28, y, L / 2]], 0.04, 6); if (fine) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { m.push(s * 1.29, 1.47, -3 + k * 1.5, s * Math.PI / 2); m.extrude(starOutline(0.2, 0.09), 0.04); m.pop(); }
  use(GLOSS, 0, mix(NAVY, SKY, 0.4)); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) m.tube([[s * 1.2, 1.8, -L / 2 + 0.1 + k * (L - 0.2) / 4], [s * 1.2, 3.42, -L / 2 + 0.1 + k * (L - 0.2) / 4]], 0.07, 8);
  roof(m, use, 0, 3.4, 0, 1.42, L + 0.3, fine); use(CLOTH, 0, hue); soft(m, 0, 1.03, 0, 1.0, 0.03, L - 0.6, 0.01);
  for (const [x, , z] of CAR_SEATS) { use(CLOTH, 0, hue); soft(m, x, 1.03, z, 0.75, 0.42, 0.75, 0.12); use(CLOTH, 0, mix(hue, W, 0.25)); soft(m, x, 1.3, z - 0.42, 0.78, 0.85, 0.2, 0.1); }
  use(CLOTH, 0, mix(GOLD, W, 0.4)); soft(m, 0, 1.03, 0.3, 0.85, 0.6, 0.85, 0.08); use(GLOSS, 0, hue); if (fine) for (const [x, z] of [[-0.2, 0.15], [0.2, 0.45], [0.18, 0.05]]) { use(GLOSS, 0, W).cyl(x, 1.63, z, 0.09, 0.16, 12); use(CLOTH, 0, hex('#8A4B4B')).cyl(x, 1.78, z, 0.075, 0.015, 10); }
  for (const z of [-2.6, 0.3, 3.0]) { use(GLOSS, 0, GOLD).tube([[0, 3.95, z], [0, 3.55, z]], 0.025, 5); use(GLOW, 0, LIT, 1).ball(0, 3.42, z, 0.17, 0.2, 0.17, 12, 8); }
  for (const s of [-1, 1]) for (let k = 0; k < 9; k++) use(GLOW, 0, [LIT, C.blush, C.sky][k % 3], 1).ball(s * 1.36, 3.3 - Math.sin((k % 3) / 2 * Math.PI) * 0.12, -L / 2 + 0.4 + k * (L - 0.8) / 8, 0.07, 0.08, 0.07, 7, 5); // fairy lights
  if (last) { use(GLOW, 0, C.rose, 1); for (const s of [-1, 1]) m.ball(s * 0.8, 2.1, -L / 2 - 0.12, 0.13, 0.13, 0.08, 12, 8); }
  CAR_AXLES.slice(0, 4).forEach(([z, r], k) => wheel(use, m, k + 1, z, r, false)); use(GLOSS, 0, GOLD).tube([[0, 0.75, L / 2 - 0.1], [0, 0.75, L / 2 + 0.6]], 0.09, 8);
  return m.packRigged();
}
