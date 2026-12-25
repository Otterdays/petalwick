// Starlace Castle: an old German mountain castle in Petalwick's own colours, on the hill straight ahead of the spawn.
// Local space: 0,0 is the middle of the hill top, +z looks back to the plaza. Four props (great hall and walls, gatehouse,
// great tower, courtyard) stand on one height, so each gets its own chunk, detail level and culling.
//   way up: gate, courtyard, steps, great hall, side stairs, gallery, door, 148 steps round the great tower, belvedere
import { TAU } from '../core/math.js';
import { hex, mix, C, PLAYERS } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';

const W = C.white, CREAM = C.cream, GOLD = C.gold, { PI } = Math;
const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);
const WALL = hex('#FFF3F4'), WALL_LOW = hex('#EFDDF0'), STONE = hex('#E6CFE6'), TRIM = hex('#FFFFFF'), BLUSHWALL = hex('#FFC9DA'), BLUSH_LOW = hex('#F3A9C4');
const SLATE = hex('#7584EC'), SLATE2 = hex('#6370DC'), SLATE_HI = hex('#A3AEFF'), ROSE = hex('#F4699F'), ROSE2 = hex('#E2548D'), ROSE_HI = hex('#FF9CC2');
const LIT = hex('#FFE3A0'), NIGHT = hex('#5B62C9'), CARPET = hex('#E8558F'), WOOD = hex('#B77A86');
const tones = (roof) => (roof === 'rose' ? [ROSE, ROSE2, ROSE_HI] : [SLATE, SLATE2, SLATE_HI]);

// ---------------------------------------------------------------- measures shared by shapes, solids, game and tests
export const HALL = { x0: -13, x1: 13, z0: -20, z1: -4, floor: 1.2, spring: 8.8, crown: 12.2, eave: 16, ridge: 28.5 };
export const GALLERY = 6.6;
export const TOWER = { x: 0, z: -30, r: 5.2, mid: 6.75, half: 1.42 };
const PER_TURN = 44, TURN = TAU / PER_TURN, UP = 0.28;
export const STEPS = 148, BELVEDERE = GALLERY + STEPS * UP;
export const stepAngle = (k) => (k + 0.5) * TURN;
const END = STEPS * TURN, GAP = 1.9;                 // the balcony leaves this much open over the last steps
export const THRONES = PLAYERS.length > 4 ? [-4.8, -2.4, 0, 2.4, 4.8] : [-3.6, -1.2, 1.2, 3.6];
export const THRONE_Z = -18.5, DAIS = HALL.floor + 0.35;
export const WALLTOP = 6;
const DOOR = 2.7, DOOR_H = 6.4;

// ---------------------------------------------------------------- solids
const box = (x, z, hx, hz, y0, y1, o = {}) => ({ x, z, hx, hz, ry: 0, y0, y1, ...o });
const disc = (x, z, r, y0, y1, o = {}) => ({ x, z, r, y0, y1, ...o });
/** a wall in short pieces: the camera looks straight past them and the keyhole opens a window */
const wallX = (x0, x1, z, t, y0, y1) => { const n = Math.ceil((x1 - x0) / 2.5), w = (x1 - x0) / n; return Array.from({ length: n }, (_, k) => box(x0 + (k + 0.5) * w, z, w / 2 + 0.02, t, y0, y1)); };
const wallZ = (z0, z1, x, t, y0, y1) => { const n = Math.ceil((z1 - z0) / 2.5), w = (z1 - z0) / n; return Array.from({ length: n }, (_, k) => box(x, z0 + (k + 0.5) * w, t, w / 2 + 0.02, y0, y1)); };
/** steps along one axis; each a slab from the ground (low ones) or a thin tread */
const flightOf = (n, at, y0, y1, low = -2) => Array.from({ length: n }, (_, k) => { const top = y0 + (y1 - y0) * (k + 1) / n; return { ...at((k + 0.5) / n, n), y0: top - y0 < 2.4 ? low : top - 0.5, y1: top, platform: 1 }; });

const HSTAIR = { n: 20, z0: -6.2, z1: -16.2, x: 11.2, w: 1.45 };
const hallStairs = [-1, 1].flatMap((s) => flightOf(HSTAIR.n, (q, n) => ({ x: s * HSTAIR.x, z: HSTAIR.z0 + (HSTAIR.z1 - HSTAIR.z0) * q, hx: HSTAIR.w, hz: (HSTAIR.z0 - HSTAIR.z1) / n / 2 + 0.05, ry: 0 }), HALL.floor, GALLERY));
const FRONT = [0.9, 0.6, 0.3].map((y, k) => ({ y, z: -3.4 + 0.55 * (k + 0.5) + 0.1, w: 4.4 + k * 0.7 })); // up to the hall
const RSTAIR = { n: 22, x0: 8.3, x1: 18.1, z: 5.95, w: 0.95 };
const wallStairs = [-1, 1].flatMap((s) => flightOf(RSTAIR.n, (q, n) => ({ x: s * (RSTAIR.x0 + (RSTAIR.x1 - RSTAIR.x0) * q), z: RSTAIR.z, hx: (RSTAIR.x1 - RSTAIR.x0) / n / 2 + 0.05, hz: RSTAIR.w, ry: 0 }), 0, WALLTOP));
const CORNERS = [{ x: 23.4, z: 9.6, r: 3.4, h: 17, roof: 12, col: 'rose' }, { x: 21.4, z: -19.6, r: 3.1, h: 22, roof: 12.5, col: 'slate' }];
const SQUARE = { x: -16.1, z: -9.4, half: 2.5, h: 31 }, CHAPEL = { x: 15.7, z: -11.5, hx: 2.4, hz: 4.2, h: 10, ridge: 15.5 };
const COLUMNS = [[-7.4, -7.6], [7.4, -7.6], [-7.4, -15.2], [7.4, -15.2]];
const roofSteps = (() => { const n = 16, out = []; for (let k = 0; k < n; k++) out.push(box(0, -12, 13.4, 8.9 * (1 - (k + 0.4) / n) + 0.2, HALL.eave + (HALL.ridge - HALL.eave) * k / n - (k ? 0 : 0.6), HALL.eave + (HALL.ridge - HALL.eave) * (k + 0.8) / n)); return out; })();

const HALL_SOLIDS = [
  box(0, -12, 13.4, 8.4, -2, HALL.floor, { platform: 1 }),
  ...FRONT.map((q) => box(0, q.z, q.w, 0.42, -2, q.y, { platform: 1 })),
  ...[-1, 1].flatMap((s) => (s < 0 ? wallX(-13.4, -DOOR, -4, 0.4, 0, HALL.eave) : wallX(DOOR, 13.4, -4, 0.4, 0, HALL.eave))), ...wallX(-DOOR, DOOR, -4, 0.4, HALL.floor + DOOR_H, HALL.eave),
  ...wallZ(-20.4, -3.6, -13, 0.4, 0, HALL.eave), ...wallZ(-20.4, -3.6, 13, 0.4, 0, HALL.eave),
  ...wallX(-13.4, -1.6, -20, 0.4, 0, HALL.eave), ...wallX(1.6, 13.4, -20, 0.4, 0, HALL.eave), box(0, -20, 1.2, 0.4, 0, GALLERY - 0.4), box(0, -20, 1.36, 0.4, GALLERY + 3.7, HALL.eave),
  ...hallStairs, ...[-1, 1].flatMap((s) => flightOf(HSTAIR.n, (q, n) => ({ x: s * (HSTAIR.x - HSTAIR.w - 0.1), z: HSTAIR.z0 + (HSTAIR.z1 - HSTAIR.z0) * q, hx: 0.1, hz: (HSTAIR.z0 - HSTAIR.z1) / n / 2 + 0.03, ry: 0 }), HALL.floor + 0.9, GALLERY + 0.9, HALL.floor).map((q) => ({ ...q, platform: 0 }))),
  box(0, -18.2, 12.6, 1.9, GALLERY - 0.35, GALLERY, { platform: 1 }), ...wallX(-9.6, 9.6, -16.35, 0.1, GALLERY - 0.35, GALLERY + 0.95),
  box(0, -17.9, 6.4, 1.7, 0, DAIS, { platform: 1 }), ...THRONES.map((x) => box(x, THRONE_Z - 0.45, 0.62, 0.3, DAIS, DAIS + 2.4)),
  ...COLUMNS.map(([x, z]) => disc(x, z, 0.5, 0, HALL.crown)),
  box(0, -12, 12.6, 7.6, HALL.crown + 0.3, HALL.eave), ...roofSteps, // attic: nobody falls in from the roof
  // ramparts
  ...[-1, 1].flatMap((s) => [
    box(s * 13.4, 8.2, 5.6, 1.2, -2, WALLTOP, { platform: 1 }), box(s * 13.6, 9.25, 5.4, 0.16, WALLTOP, WALLTOP + 1), box(s * 19.7, 6.2, 1.9, 1.9, -2, WALLTOP, { platform: 1 }),
    box(s * 22, -5.6, 1.2, 10.6, -2, WALLTOP, { platform: 1 }), box(s * 23.05, -5.6, 0.16, 9.8, WALLTOP, WALLTOP + 1), box(s * 16, -19.2, 2.8, 1, -2, WALLTOP),
    ...CORNERS.map((t) => disc(s * t.x, t.z, t.r, -2, t.h + 1)),
  ]),
  ...wallStairs,
  box(SQUARE.x, SQUARE.z, SQUARE.half, SQUARE.half, -2, SQUARE.h), box(CHAPEL.x, CHAPEL.z, CHAPEL.hx, CHAPEL.hz, -2, CHAPEL.h + 2.2),
];

const GATE = { x: 5.7, r: 2.7, h: 14, top: 10.5, pass: 3.0, high: 6.6 };
const GATE_SOLIDS = [...[-1, 1].map((s) => disc(s * GATE.x, 0, GATE.r, -2, GATE.h + 1)), ...wallX(-3.3, 3.3, 0, 2, GATE.high, GATE.top).map((q) => ({ ...q, platform: 1 }))];

const treads = Array.from({ length: STEPS }, (_, k) => { const a = stepAngle(k); return { a, x: Math.sin(a) * TOWER.mid, z: Math.cos(a) * TOWER.mid, ry: a + PI / 2, hx: TOWER.half, hz: 0.64, y1: GALLERY + (k + 1) * UP }; });
const RINGN = 18, ring = Array.from({ length: RINGN }, (_, k) => { const span = TAU - GAP, a = END + (k + 0.5) / RINGN * span; return { a, w: span / RINGN }; });
const LEAP = 0.42; // radians each side of due south without a rail: the leaping place
const south = (a) => Math.abs(((a + PI) % TAU + TAU) % TAU - PI) < LEAP;
const TOWER_SOLIDS = [
  disc(0, 0, TOWER.r, -4, BELVEDERE), disc(0, 0, 3.5, BELVEDERE, BELVEDERE + 11),
  box(0, 8.1, 1.7, 2.1, GALLERY - 0.45, GALLERY, { platform: 1 }), box(-1.72, 8.1, 0.12, 2.0, GALLERY - 0.4, GALLERY + 0.95),
  ...treads.map(({ a, ...q }) => ({ ...q, y0: q.y1 - 0.5, platform: 1 })),
  ...treads.filter((_, k) => k > 2 && k < STEPS - 2).map((q) => ({ x: Math.sin(q.a) * (TOWER.mid + TOWER.half + 0.1), z: Math.cos(q.a) * (TOWER.mid + TOWER.half + 0.1), ry: q.ry, hx: 0.12, hz: 0.62, y0: q.y1 - 0.5, y1: q.y1 + 0.95 })),
  ...ring.map((q) => ({ x: Math.sin(q.a) * 6.95, z: Math.cos(q.a) * 6.95, ry: q.a + PI / 2, hx: 1.8, hz: 8.7 * q.w / 2 + 0.1, y0: BELVEDERE - 0.5, y1: BELVEDERE, platform: 1 })),
  ...ring.filter((q) => !south(q.a)).map((q) => ({ x: Math.sin(q.a) * 8.7, z: Math.cos(q.a) * 8.7, ry: q.a + PI / 2, hx: 0.12, hz: 8.7 * q.w / 2 + 0.05, y0: BELVEDERE - 0.5, y1: BELVEDERE + 0.95 })),
];

// ---------------------------------------------------------------- shapes
/** a wall face with shared vertices, cut into a grid: the keyhole works per vertex, so a plain big quad would never open. col may be (u, v) => colour */
function sheet(m, d, o, u, v, nx, ny, col = null) {
  const a = S(d, nx, Math.max(1, Math.ceil(nx / 3)), 1), b = S(d, ny, Math.max(1, Math.ceil(ny / 3)), 1), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c), base = m.count; if (col) m.emissive = 0;
  for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const p = i / a, q = j / b; m.v(o[0] + u[0] * p + v[0] * q, o[1] + u[1] * p + v[1] * q, o[2] + u[2] * p + v[2] * q, c[0] / l, c[1] / l, c[2] / l, 0, 0, col ? col(p, q) : m.col); }
  for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = base + j * (a + 1) + i; m.quadI(q, q + 1, q + a + 2, q + a + 1); }
}
const shade = (lo, hi) => (_, q) => mix(lo, hi, Math.min(1, q * 2.2));
/** a flat shape facing +z */
const face = (m, pts, z) => { const c = m.v(0, pts.reduce((s, p) => s + p[1], 0) / pts.length, z, 0, 0, 1), a = m.count; for (const [x, y] of pts) m.v(x, y, z, 0, 0, 1); for (let k = 0; k < pts.length; k++) m.tri(c, a + k, a + (k + 1) % pts.length); };
/** a pointed arch, feet at y 0 */
const gothic = (w, h, n) => { const r = w / 2, s = h - w * 0.95, p = [[-r, 0], [r, 0]]; for (let k = 0; k <= n; k++) { const t = k / n; p.push([r * Math.cos(t * PI / 2) ** 0.8, s + w * 0.95 * Math.sin(t * PI / 2)]); } for (let k = n - 1; k >= 0; k--) { const t = k / n; p.push([-r * Math.cos(t * PI / 2) ** 0.8, s + w * 0.95 * Math.sin(t * PI / 2)]); } return p; };
/** a raised plate facing +z with sides, but no back: it sits on a wall */
function frame(m, pts, t) { face(m, pts, t); for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; m.quad([p[0], p[1], -0.06], [q[0], q[1], -0.06], [q[0], q[1], t], [p[0], p[1], t]); } }
/** a tall lit window on a face at z, with a stone frame, sill and two lights */
function window_(m, d, x, y, z, w, h, { glass = LIT, sill = true } = {}) {
  m.push(x, y, z); const n = S(d, 4, 2, 1);
  if (d < 2) { m.color(TRIM); frame(m, gothic(w * 1.34, h * 1.14, n).map(([a, b]) => [a, b - h * 0.05]), 0.1); if (sill) m.color(STONE).box(0, -h * 0.05 - 0.12, 0.1, w * 1.55, 0.16, 0.36); }
  m.color(glass, 0.9); face(m, gothic(w, h, n), d < 2 ? 0.12 : 0.06);
  if (d === 0) { m.color(TRIM).quad([-w * 0.04, 0, 0.15], [w * 0.04, 0, 0.15], [w * 0.04, h * 0.95, 0.15], [-w * 0.04, h * 0.95, 0.15]); m.quad([-w * 0.48, h * 0.42, 0.15], [w * 0.48, h * 0.42, 0.15], [w * 0.48, h * 0.47, 0.15], [-w * 0.48, h * 0.47, 0.15]); }
  m.pop();
}
/** a steep, softly flared cone laid with rows of slates. Two rings per row make the lip that catches the light */
function spire(m, d, x, y, z, r, h, roof, { ball = 0.3, flag = null } = {}) {
  const [a, b, hi] = tones(roof), rows = S(d, Math.min(11, Math.max(6, Math.round(h * 0.75))), 5, 3), seg = S(d, 24, 14, 9), R = (t) => r * ((1 - t) * 0.8 + 0.2 * (1 - t) ** 5) + 0.02, prof = [[-0.3, r * 0.72, mix(b, C.plum, 0.25)], [0, r, b]];
  for (let k = 0; k < rows; k++) { const t0 = k / rows, t1 = (k + 1) / rows, c = mix(k & 1 ? a : b, hi, t0 * 0.6); prof.push([t0 * h + 0.02, R(t0), c], [t1 * h, R(t1) + (d === 0 ? Math.min(0.09, R(t1) * 0.12) : 0), c]); }
  m.emissive = 0; m.lathe(x, y, z, prof, seg, { capB: false });
  m.set({ gloss: 0.8 }).color(GOLD, 0.35); if (d < 2) { m.cyl(x, y + h - 0.25, z, 0.07, ball * 4.4, 6, 0.03); m.ball(x, y + h + ball * 0.6, z, ball, ball, ball, S(d, 12, 8), S(d, 8, 5)); } m.set({ gloss: 0 });
  if (flag && d < 2) pennant(m, d, x, y + h + ball * 4, z, flag);
}
function pennant(m, d, x, y, z, col, l = 2.6, h = 1.0) {
  m.color(GOLD, 0.2).cyl(x, y - 0.6, z, 0.05, 1.9, 5); const n = S(d, 6, 2, 1), base = m.count;
  for (const side of [1, -1]) for (let k = 0; k <= n; k++) { const t = k / n; m.sway = t * 1.0; const wob = Math.sin(t * 5) * 0.14; for (const e of [1, -1]) m.v(x + t * l, y + 0.75 + e * h / 2 * (1 - t * 0.86), z + wob, 0, 0, side, 0, 0, mix(col, W, t * 0.3)); }
  m.sway = 0; for (let k = 0; k < n; k++) { const q = base + k * 2, p = base + (n + 1) * 2 + k * 2; m.quadI(q, q + 1, q + 3, q + 2); m.quadI(p, p + 2, p + 3, p + 1); }
}
/** little arches under a parapet, then the notched wall top itself */
function crown(m, d, x, y, z, r, { n = 16, col = WALL, low = STONE } = {}) {
  const seg = S(d, 32, 18, 10); m.color(low).lathe(x, y - 1.15, z, [[0, r], [0.55, r + 0.12], [0.95, r + 0.5], [1.1, r + 0.55]], seg, { capB: false });
  m.color(col).lathe(x, y - 0.05, z, [[0, r + 0.55], [0.55, r + 0.55], [0.55, r + 0.22]], seg, { capB: false }); m.color(low).lathe(x, y + 0.5, z, [[0, r + 0.24], [0.001, 0.02]], seg, { capB: false });
  if (d === 0) for (let k = 0; k < Math.round(n * 1.5); k++) { const a = k / n / 1.5 * TAU; m.push(x, 0, z, a); m.color(W).ball(0, y - 0.55, r + 0.34, 0.17, 0.3, 0.17, 7, 5); m.pop(); }
  if (d < 2) for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * TAU, w = TAU * r / n * 0.62; m.push(x, 0, z, a); block(m, d, 0, y + 0.45, r + 0.4, w, 0.95, 0.42, col); m.pop(); }
}
/** a stone with softened top edges */
function block(m, d, x, y, z, w, h, l, col) {
  m.color(col); if (d > 0) { m.box(x, y, z, w, h, l); return; } // (without the edge it is 20 vertices, with it 36)
  const e = Math.min(0.09, w * 0.2, l * 0.2), t = y + h;
  const P = (a, b, k) => [[x - a, k, z + b], [x + a, k, z + b], [x + a, k, z - b], [x - a, k, z - b]], A = P(w / 2, l / 2, y), B = P(w / 2, l / 2, t - e), T = P(w / 2 - e, l / 2 - e, t);
  for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; m.quad(A[k], A[n], B[n], B[k]); m.color(mix(col, W, 0.5)); m.quad(B[k], B[n], T[n], T[k]); m.color(col); } m.quad(T[0], T[1], T[2], T[3]);
}
/** round tower: battered foot, bands, windows that climb, crown and spire */
function round(m, d, x, z, { r, h, roof, col = 'slate', wall = WALL, low = WALL_LOW, windows = 3, turn = 0, flag = null, from = -2.5 }) {
  const seg = S(d, 32, 18, 10), at = (y) => r * (1 - 0.03 * y / h);
  const rows = S(d, 4, 2, 1), prof = [[from, r * 1.2, low], [1.0, r * 1.08, low], [1.5, r * 1.02, mix(low, wall, 0.5)]]; for (let k = 1; k <= rows; k++) { const y = 1.5 + (h - 2.6) * k / rows; prof.push([y, at(y), wall]); }
  m.emissive = 0; m.lathe(x, 0, z, prof, seg, { capB: false });
  if (d < 2) for (const y of [1.25, h * 0.36, h * 0.68]) { m.color(TRIM).lathe(x, y, z, [[-0.16, at(y)], [-0.1, at(y) + 0.14], [0.1, at(y) + 0.14], [0.16, at(y)]], seg, { capB: false }); }
  for (let k = 0; k < windows; k++) for (let q = 0; q < (d === 2 ? 2 : 4); q++) { const y = 2.6 + (h - 6) * k / Math.max(1, windows - 0.3), a = turn + (q + (k & 1) * 0.5) * PI / 2 * (d === 2 ? 2 : 1); m.push(x, 0, z, a); window_(m, d, 0, y, at(y + 1) - 0.02, r * 0.28, 1.9); m.pop(); }
  if (d === 0) for (let k = 0; k < 15; k++) { const a = k * 2.399, y = 1.8 + (k * 0.618 % 1) * (h - 4.4); m.push(x, 0, z, a); m.color(mix(wall, k & 1 ? low : W, 0.3)); block(m, 1, 0, y, at(y) - 0.02, 0.62, 0.3, 0.09, m.col); m.pop(); } // a stone here and there
  crown(m, d, x, h, z, r * 0.97, { n: Math.round(r * 4.4), col: wall, low });
  m.color(wall).lathe(x, h + 0.4, z, [[0, r * 0.8], [1.5, r * 0.8]], seg, { capB: false }); spire(m, d, x, h + 1.8, z, r * 1.12, roof, col, { ball: 0.12 + r * 0.06, flag });
}
/** a slim turret that grows out of a wall corner */
function turret(m, d, x, y, z, r, h, roof, col = 'slate') {
  const seg = S(d, 20, 12, 7); m.emissive = 0; m.lathe(x, y, z, [[-2.6, 0.1, STONE], [-1.9, r * 0.45, STONE], [-0.9, r * 0.86, WALL_LOW], [0, r, WALL], [h, r, WALL], [h + 0.25, r * 1.16, TRIM], [h + 0.5, r * 1.16, TRIM]], seg, { capB: false });
  if (d < 2) { m.color(GOLD, 0.2).lathe(x, y, z, [[-0.1, r], [-0.04, r + 0.09], [0.08, r + 0.09], [0.14, r]], seg, { capB: false }); for (let q = 0; q < 4; q++) { m.push(x, 0, z, q * PI / 2 + PI / 4); window_(m, d, 0, y + h * 0.35, r - 0.03, r * 0.42, h * 0.42, { sill: false }); m.pop(); } }
  spire(m, d, x, y + h + 0.45, z, r * 1.32, roof, col, { ball: 0.2 });
}
/** a steep roof whose ridge runs along x: slates in rows, flared eaves, gable ends */
function gable(m, d, x, y, z, hx, hz, h, roof, { over = 0.75, wall = WALL, rose = true } = {}) {
  const [a, b, hi] = tones(roof), rows = S(d, 14, 6, 3), nx = S(d, 14, 6, 1), Z = (t) => (hz + over) * ((1 - t) * 0.9 + 0.1 * (1 - t) ** 4), X = hx + over * 0.6;
  for (const s of [1, -1]) for (let k = 0; k < rows; k++) { const t0 = k / rows, t1 = (k + 1) / rows, c = mix(k & 1 ? a : b, hi, t0 * 0.55), lip = d === 0 ? 0.1 : 0; m.color(c);
    sheet(m, d === 0 ? 0 : 1, [x - s * X, y + t0 * h - 0.15 - lip * 1.6, z + s * (Z(t0) + lip)], [s * X * 2, 0, 0], [0, t1 * h - t0 * h + lip * 1.6, s * (Z(t1) - Z(t0) - lip)], d === 0 ? nx : nx * 3, 1); }
  m.color(mix(b, C.plum, 0.3)); for (const s of [1, -1]) m.quad([x - s * X, y - 0.17, z + s * hz * 0.9], [x + s * X, y - 0.17, z + s * hz * 0.9], [x + s * X, y - 0.16, z + s * (hz + over)], [x - s * X, y - 0.16, z + s * (hz + over)], true); // under the eaves
  for (const s of [1, -1]) { m.push(x + s * hx, y, z, s * PI / 2); m.color(wall); const n = S(d, 8, 4, 2), pts = []; for (let k = 0; k <= n; k++) pts.push([Z(k / n) * 0.96, h * k / n * 0.985]); for (let k = n - 1; k >= 0; k--) pts.push([-Z(k / n) * 0.96, h * k / n * 0.985]); face(m, pts, 0);
    if (d < 2) for (const e of [1, -1]) { m.color(TRIM).tube(pts.slice(0, n + 1).map(([p, q]) => [e * p * 1.03, q - 0.1, over * 0.45]), 0.17, S(d, 8, 5)); }
    if (rose) roseWindow(m, d, 0, h * 0.34, 0.05, Math.min(hz * 0.28, h * 0.2)); m.pop(); }
  if (d < 2) { const n = Math.round(hx * 1.1); m.color(GOLD, 0.25).tube([[x - X, y + h - 0.02, z], [x + X, y + h - 0.02, z]], 0.13, S(d, 8, 5)); if (d === 0) for (let k = 0; k <= n; k++) m.ball(x - X + 2 * X * k / n, y + h + 0.26, z, 0.12, 0.2, 0.12, 7, 5); }
}
function roseWindow(m, d, x, y, z, r) {
  if (d < 2) { m.color(TRIM).torus(x, y, z, r * 1.06, r * 0.13, S(d, 28, 14), S(d, 7, 5)); } const n = S(d, 24, 12, 8), cols = [C.rose, C.butter, C.sky, C.lilac, C.mint, C.peach];
  if (d > 0) { m.push(x, y, z); m.color(LIT, 0.9); face(m, Array.from({ length: n }, (_, k) => [Math.cos(k / n * TAU) * r, Math.sin(k / n * TAU) * r]), 0.05); m.pop(); return; }
  m.push(x, y, z); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, b = (k + 1) / 12 * TAU; m.color(cols[k % 6], 0.75); m.quad([Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, 0.05], [Math.cos(a) * r, Math.sin(a) * r, 0.05], [Math.cos(b) * r, Math.sin(b) * r, 0.05], [Math.cos(b) * r * 0.36, Math.sin(b) * r * 0.36, 0.05]); }
  m.color(GOLD, 0.7).extrude(starOutline(r * 0.36, r * 0.18, 6), 0.1, 0, 0, 0.08); m.pop();
}
function dormer(m, d, x, y, z, s, roof) { // looks along +z
  m.push(x, y, z); m.color(WALL).box(0, 0, -0.8 * s, 1.5 * s, 1.9 * s, 1.7 * s); window_(m, d, 0, 0.35 * s, 0.05 * s, 0.75 * s, 1.35 * s, { sill: false });
  const [a, , hi] = tones(roof); for (const e of [1, -1]) { m.color(e > 0 ? a : mix(a, hi, 0.4)); m.quad(...(e > 0 ? [[0, 3.3 * s, 0.35 * s], [1.05 * s, 1.75 * s, 0.35 * s], [1.05 * s, 1.75 * s, -2.4 * s], [0, 3.3 * s, -2.4 * s]] : [[-1.05 * s, 1.75 * s, 0.35 * s], [0, 3.3 * s, 0.35 * s], [0, 3.3 * s, -2.4 * s], [-1.05 * s, 1.75 * s, -2.4 * s]]), true); }
  m.color(WALL).tri3([-0.8 * s, 1.88 * s, 0.05 * s], [0.8 * s, 1.88 * s, 0.05 * s], [0, 3.05 * s, 0.05 * s]); if (d === 0) m.color(GOLD, 0.3).ball(0, 3.45 * s, 0.3 * s, 0.13, 0.2, 0.13, 8, 6); m.pop();
}
/** a long banner on a wall facing +z */
function banner(m, d, x, y, z, w, l, col, k = 0) {
  if (d > 1) { m.color(col).quad([x - w / 2, y - l, z], [x + w / 2, y - l, z], [x + w / 2, y, z], [x - w / 2, y, z]); return; }
  m.color(GOLD, 0.2).tube([[x - w * 0.62, y, z + 0.06], [x + w * 0.62, y, z + 0.06]], 0.07, 6); const n = S(d, 6, 2), b = m.count;
  for (let j = 0; j <= n; j++) { const t = j / n; m.sway = t * 0.35; for (const e of [-1, 0, 1]) m.v(x + e * w / 2, y - l * t * (e || j < n ? 1 : 0.86) , z + 0.06 + Math.sin(t * 6 + x) * 0.05 * t, 0, 0, 1, 0, 0, mix(col, C.plum, t * 0.12)); } m.sway = 0;
  for (let j = 0; j < n; j++) for (let e = 0; e < 2; e++) { const q = b + j * 3 + e; m.quadI(q + 3, q + 4, q + 1, q); }
  if (d === 0) { m.push(x, y - l * 0.42, z + 0.16); m.set({ sway: 0.12 }).color(GOLD, 0.3); face(m, k & 1 ? heartOutline(w * 0.3, 20) : starOutline(w * 0.32, w * 0.15), 0); m.set({ sway: 0 }); m.pop(); }
}

// ---------------------------------------------------------------- the great hall, the ramparts and what grows out of them
function buildHall(m, d) {
  const H = HALL, f = H.floor, top = H.eave;
  // plinth and steps
  m.color(STONE); for (const [z, s] of [[-3.6, 1], [-20.4, -1]]) sheet(m, d, [-s * 13.6, -2.5, z], [s * 27.2, 0, 0], [0, 2.5 + f - 0.01, 0], 18, 3); for (const s of [-1, 1]) sheet(m, d, [s * 13.6, -2.5, -12 + s * 8.4], [0, 0, -s * 16.8], [0, 2.5 + f - 0.01, 0], 12, 3);
  for (const [k, q] of FRONT.entries()) { m.color(k & 1 ? hex('#FFE3EC') : CREAM); stepSlab(m, d, q.z, q.w, q.y); }
  // outer walls, front with the great door cut out
  const hi = WALL, out = shade(WALL_LOW, hi), y0 = f - 0.02;
  for (const s of [-1, 1]) sheet(m, d, [s < 0 ? -13.4 : DOOR, y0, -3.6], [13.4 - DOOR, 0, 0], [0, top - y0, 0], 9, 12, out);
  sheet(m, d, [-DOOR, f + DOOR_H, -3.6], [DOOR * 2, 0, 0], [0, top - f - DOOR_H, 0], 5, 7);
  for (const s of [-1, 1]) sheet(m, d, [s * 13.4, y0, -12 + s * 8.4], [0, 0, -s * 16.8], [0, top - y0, 0], 14, 12, out);
  for (const s of [-1, 1]) sheet(m, d, [s < 0 ? -1.6 : 13.4, y0, -20.4], [-11.8, 0, 0], [0, top - y0, 0], 9, 12, out);
  m.color(WALL); sheet(m, d, [1.6, y0, -20.4], [-3.2, 0, 0], [0, GALLERY - y0, 0], 3, 4); sheet(m, d, [1.6, GALLERY + 3.7, -20.4], [-3.2, 0, 0], [0, top - GALLERY - 3.7, 0], 3, 4);
  // the door's deep reveal and pointed arch
  for (const s of [-1, 1]) { m.color(STONE); sheet(m, d, [s * DOOR, f, -4 + s * 0.4], [0, 0, -s * 0.8], [0, DOOR_H, 0], 1, 6); sheet(m, d, [s * 1.6, GALLERY, -20 + s * 0.4], [0, 0, -s * 0.8], [0, 3.7, 0], 1, 4); }
  if (d < 2) {
    for (const [r, c, z] of [[1.14, TRIM, -3.55], [1.02, GOLD, -3.48]]) { const p = gothic(DOOR * 2 * r, DOOR_H * (r + 0.02), S(d, 9, 5)); m.color(c, c === GOLD ? 0.15 : 0).tube([...p.slice(1), p[0]].map(([a, b]) => [a, f + b, z]), c === GOLD ? 0.09 : 0.26, S(d, 8, 5)); }
    m.color(WALL); const arch = gothic(DOOR * 2, DOOR_H, S(d, 9, 5)).slice(2); for (let k = 0; k < arch.length - 1; k++) { const [a, b] = [arch[k], arch[k + 1]], X = a[0] + b[0] > 0 ? DOOR : -DOOR; m.tri3([X, f + DOOR_H, -3.58], X > 0 ? [b[0], f + b[1], -3.58] : [a[0], f + a[1], -3.58], X > 0 ? [a[0], f + a[1], -3.58] : [b[0], f + b[1], -3.58], true); }
    m.set({ gloss: 0.8 }).color(GOLD, 0.4).extrude(heartOutline(0.7, 24), 0.26, 0, f + DOOR_H + 1.35, -3.4).set({ gloss: 0 });
    for (const s of [-1, 1]) { m.push(s * (DOOR + 0.35), f, -3.3, -s * 0.16); m.color(WOOD); const poly = [[0, 0], [s * DOOR * 0.94, 0], [s * DOOR * 0.94, DOOR_H * 0.62], [s * DOOR * 0.5, DOOR_H * 0.88], [0, DOOR_H * 0.95]]; m.extrude(s > 0 ? poly : poly.reverse(), 0.18); m.color(GOLD, 0.15); for (const y of [1.1, 3.3]) m.box(s * DOOR * 0.47, y, 0, DOOR * 0.9, 0.2, 0.26); m.pop(); }
  }
  // two floors of windows; the lower ones are stained glass
  const cols = [C.rose, C.sky, C.butter, C.lilac, C.mint];
  for (const [k, x] of [-10.6, -7.6, -4.7, 4.7, 7.6, 10.6].entries()) { if (Math.abs(x) > 5) window_(m, d, x, f + 2.2, -3.58, 1.35, 4.2, { glass: mix(cols[k % 5], LIT, 0.5) }); window_(m, d, x, 10.6, -3.58, 1.15, 3.0); }
  for (const x of [-1.7, 0, 1.7]) window_(m, d, x, 11.2, -3.58, 0.95, 2.8);
  for (const s of [-1, 1]) { m.push(0, 0, -12, s * PI / 2); for (const [k, x] of [-6, -2, 2, 6].entries()) { if (d < 2 || k & 1) { window_(m, d, x, 11, 13.42, 1.15, 3.0); if (!(s < 0 && Math.abs(x - 2.6) < 3) && !(s > 0 && Math.abs(x) < 5)) window_(m, d, x, f + 2.2, 13.42, 1.3, 4.0, { glass: mix(cols[k], LIT, 0.5) }); } } m.pop(); }
  m.push(0, 0, -24, PI); for (const x of [-10, -6.4, 6.4, 10]) window_(m, d, x, 10.4, -3.58, 1.15, 3.0); m.pop();
  if (d < 2) { // bands, buttresses, a frieze of little arches below the eaves
    for (const [y, t] of [[f + 0.1, 0.16], [9.4, 0.12], [top - 0.25, 0.2]]) { m.color(TRIM); for (const [x, z, w, l] of [[0, -3.5, 27.1, 0.24], [0, -20.5, 27.1, 0.24], [-13.5, -12, 0.24, 17.1], [13.5, -12, 0.24, 17.1]]) if (!(y < 2 && z === -3.5)) m.box(x, y, z, w, t * 1.6, l); else for (const s of [-1, 1]) m.box(s * 8.2, y, z, 10.6, t * 1.6, l); }
    for (const x of [-13.2, -9.1, 9.1, 13.2]) { m.color(WALL_LOW).box(x, -0.5, -3.3, 0.8, 9.2, 0.75); m.color(TRIM); m.quad([x - 0.45, 8.7, -2.86], [x + 0.45, 8.7, -2.86], [x + 0.45, 9.9, -3.55], [x - 0.45, 9.9, -3.55]); m.tri3([x + 0.4, 8.7, -2.92], [x + 0.4, 8.7, -3.6], [x + 0.4, 9.9, -3.6]); m.tri3([x - 0.4, 8.7, -3.6], [x - 0.4, 8.7, -2.92], [x - 0.4, 9.9, -3.6]); if (d === 0) { m.color(GOLD, 0.3).ball(x, 10.05, -3.4, 0.17, 0.24, 0.17, 8, 6); } }
    if (d === 0) for (let k = 0; k < 40; k++) { m.color(W).ball(-13 + k * 26 / 39, top - 0.75, -3.45, 0.26, 0.36, 0.2, 7, 5); }
  }
  // roof, dormers, corner turrets, chimney-flowers
  gable(m, d, 0, top, -12, 13.4, 8.4, H.ridge - top, 'slate');
  for (const s of [1, -1]) { m.push(0, 0, -12, s > 0 ? 0 : PI); for (const x of [-9, -4.5, 0, 4.5, 9]) if (d < 2 || x % 9 === 0) dormer(m, d, x, top + 1.7, 7.3, 1, 'slate'); if (d < 2) for (const x of [-6.8, 0, 6.8]) dormer(m, d, x, top + 6.1, 4.25, 0.62, 'slate'); m.pop(); }
  for (const x of [-13.4, 13.4]) for (const z of [-3.6, -20.4]) turret(m, d, x, 11.4, z, 1.55, 7.6, 8.5, z > -10 ? 'rose' : 'slate');
  // the square tower to the west, with a balcony under its roof
  squareTower(m, d); chapel(m, d);
  // ramparts
  for (const s of [-1, 1]) {
    rampart(m, d, s * 13.4, 8.2, 11.2, 2.4, 0, 1); rampart(m, d, s * 22, -5.6, 21.2, 2.4, s * PI / 2, 1); rampart(m, d, s * 16, -19.2, 5.6, 2, PI, 1);
    m.color(STONE); sheet(m, d, [s * 19.7 - 1.9, -2, 8.1], [3.8, 0, 0], [0, 0.1, 0], 1, 1); m.color(WALL_LOW); sheet(m, d, [s * 19.7 + 1.9, -2, 4.3], [-3.8, 0, 0], [0, 8, 0], 3, 5); sheet(m, d, [s > 0 ? 17.8 : -17.8, -2, s > 0 ? 4.3 : 8.1], [0, 0, s > 0 ? 3.8 : -3.8], [0, 8, 0], 3, 5); m.color(CREAM); sheet(m, d, [s * 19.7 - 1.9, WALLTOP + 0.005, 8.1], [3.8, 0, 0], [0, 0, -3.8], 3, 3);
    for (const [k, t] of CORNERS.entries()) round(m, d, s * t.x, t.z, { ...t, wall: k ? WALL : BLUSHWALL, low: k ? WALL_LOW : BLUSH_LOW, turn: s * 0.5, flag: k ? C.sky : C.rose });
  }
  stairs(m, d, wallStairs, STONE, CREAM); for (const s of [-1, 1]) rail(m, d, [[s * RSTAIR.x0, 1.0, RSTAIR.z - 0.9], [s * RSTAIR.x1, WALLTOP + 0.95, RSTAIR.z - 0.9]], 9, 0.95);
  interior(m, d);
}
/** a flat band along points with outward directions: [[point, normal], ...] */
function ribbon(m, pts, w, col) { m.color(col, 0.15); const b = m.count; for (const [p, n] of pts) for (const e of [-0.5, 0.5]) m.v(p[0], p[1] + e * w, p[2], ...n); for (let k = 0; k < pts.length - 1; k++) { const q = b + k * 2; m.quadI(q, q + 2, q + 3, q + 1); } }
function stepSlab(m, d, z, w, y) { const n = S(d, 14, 8, 1); m.quad([-w, y, z + 0.42], [w, y, z + 0.42], [w, y, z - 0.42], [-w, y, z - 0.42]); m.quad([-w, -0.6, z + 0.42], [w, -0.6, z + 0.42], [w, y, z + 0.42], [-w, y, z + 0.42]); for (const s of [-1, 1]) m.quad([s * w, -0.6, z + s * 0.42], [s * w, -0.6, z - s * 0.42], [s * w, y, z - s * 0.42], [s * w, y, z + s * 0.42]); if (d === 0) m.color(GOLD, 0.1).tube(Array.from({ length: n }, (_, k) => [-w + 2 * w * k / (n - 1), y - 0.03, z + 0.42]), 0.035, 5); }
function squareTower(m, d) {
  const { x, z, half: q, h } = SQUARE; m.push(x, 0, z);
  for (let s = 0; s < 4; s++) { m.push(0, 0, 0, s * PI / 2); sheet(m, d, [-q, -2.5, q], [q * 2, 0, 0], [0, h + 2.5, 0], 4, 22, (_, v) => mix(WALL_LOW, WALL, Math.min(1, v * 4)));
    for (const y of S(d, [3, 8, 13.5, 19, 24.5], [3, 8, 13.5, 19, 24.5], [8, 19])) window_(m, d, 0, y, q + 0.02, 1.0, 2.5); if (d < 2) { m.color(TRIM); for (const y of [1.6, 11.4, 22.2]) m.box(0, y, q + 0.03, q * 2 + 0.3, 0.26, 0.24); if (s === 0) banner(m, d, 0, 21.6, q + 0.2, 1.9, 7, C.lilac, 1); }
    if (d === 0) for (const e of [-1, 1]) for (let k = 0; k < 14; k++) block(m, 1, e * (q - 0.3), 0.2 + k * 2.2, q - 0.04, k & 1 ? 0.9 : 0.6, 1.0, 0.16, STONE); m.pop(); }
  m.color(STONE); const w = q + 0.95; for (let s = 0; s < 4; s++) { m.push(0, 0, 0, s * PI / 2); m.quad([-q, h - 1.3, q], [q, h - 1.3, q], [w, h, w], [-w, h, w]); m.color(WALL).quad([-w, h, w], [w, h, w], [w, h + 0.5, w], [-w, h + 0.5, w]); if (d < 2) for (let k = 0; k < 5; k++) block(m, d, -w + 0.45 + k * (2 * w - 0.9) / 4, h + 0.5, w - 0.2, 0.8, 0.9, 0.4, WALL); m.color(STONE); m.pop(); }
  m.color(CREAM).quad([-w, h + 0.45, w], [w, h + 0.45, w], [w, h + 0.45, -w], [-w, h + 0.45, -w]);
  const [a, b, hi] = tones('slate'), rows = S(d, 12, 6, 2), e = q * 1.12, rh = 11; for (let s = 0; s < 4; s++) { m.push(0, 0, 0, s * PI / 2); m.color(WALL).quad([-q * 0.85, h + 0.4, q * 0.85], [q * 0.85, h + 0.4, q * 0.85], [q * 0.85, h + 2.2, q * 0.85], [-q * 0.85, h + 2.2, q * 0.85]); if (d < 2) window_(m, d, 0, h + 0.7, q * 0.86, 0.7, 1.35, { sill: false });
    for (let k = 0; k < rows; k++) { const R = (t) => e * ((1 - t) * 0.82 + 0.18 * (1 - t) ** 4), t0 = k / rows, t1 = (k + 1) / rows, r0 = R(t0) + (d === 0 ? 0.07 : 0), r1 = R(t1); m.color(mix(k & 1 ? a : b, hi, t0 * 0.6)); if (k === rows - 1) m.tri3([-r0, h + 2.1 + t0 * rh, r0], [r0, h + 2.1 + t0 * rh, r0], [0, h + 2.1 + rh, 0]); else m.quad([-r0, h + 2.1 + t0 * rh, r0], [r0, h + 2.1 + t0 * rh, r0], [r1, h + 2.1 + t1 * rh, r1], [-r1, h + 2.1 + t1 * rh, r1]); } m.pop(); }
  if (d < 2) { m.set({ gloss: 0.8 }).color(GOLD, 0.35).ball(0, h + 2.1 + rh, 0, 0.3, 0.3, 0.3, 12, 8).set({ gloss: 0 }); pennant(m, d, 0, h + 3.4 + rh, 0, C.lilac, 3, 1.2); }
  m.pop();
}
function chapel(m, d) {
  const { x, z, hx, hz, h, ridge } = CHAPEL; m.push(x, 0, z, PI / 2); // its ridge runs along world z
  for (let s = 0; s < 4; s++) { const a = s & 1 ? hz : hx, w = s & 1 ? hx : hz; m.push(0, 0, 0, s * PI / 2); sheet(m, d, [-w, -2.5, a], [w * 2, 0, 0], [0, h + 2.5, 0], 6, 8, (_, v) => mix(BLUSH_LOW, BLUSHWALL, Math.min(1, v * 2.4))); if (s === 0) for (const e of [-2.4, 0, 2.4]) window_(m, d, e, 2.4, a + 0.02, 1.0, 4.4, { glass: mix(e ? C.sky : C.rose, LIT, 0.45) }); m.pop(); }
  gable(m, d, 0, h, 0, hz, hx, ridge - h, 'rose', { wall: BLUSHWALL, over: 0.5 }); m.pop();
  turret(m, d, x, h + 1.6, z + hz, 0.85, 4.2, 5.5, 'rose');
}
/** a stretch of wall, its outside facing +z: walkway, notched parapet, arrow slits like little hearts */
function rampart(m, d, x, z, w, t, ry) {
  m.push(x, 0, z, ry); const h = WALLTOP, col = (_, v) => mix(WALL_LOW, WALL, Math.min(1, v * 1.7));
  sheet(m, d, [-w / 2, -2.5, t / 2], [w, 0, 0], [0, h + 2.5, 0], Math.round(w * 0.7), 6, col); sheet(m, d, [w / 2, -2.5, -t / 2], [-w, 0, 0], [0, h + 2.5, 0], Math.round(w * 0.7), 6, col);
  m.color(CREAM); sheet(m, d, [-w / 2, h, t / 2], [w, 0, 0], [0, 0, -t], Math.round(w / 2), 2);
  m.color(STONE); m.quad([-w / 2, h - 0.9, t / 2], [w / 2, h - 0.9, t / 2], [w / 2, h - 0.3, t / 2 + 0.3], [-w / 2, h - 0.3, t / 2 + 0.3]); m.color(WALL); m.quad([-w / 2, h - 0.3, t / 2 + 0.3], [w / 2, h - 0.3, t / 2 + 0.3], [w / 2, h + 0.5, t / 2 + 0.3], [-w / 2, h + 0.5, t / 2 + 0.3]); m.quad([w / 2, h, t / 2 - 0.12], [-w / 2, h, t / 2 - 0.12], [-w / 2, h + 0.5, t / 2 - 0.12], [w / 2, h + 0.5, t / 2 - 0.12]); m.color(TRIM); m.quad([-w / 2, h + 0.5, t / 2 + 0.3], [w / 2, h + 0.5, t / 2 + 0.3], [w / 2, h + 0.5, t / 2 - 0.12], [-w / 2, h + 0.5, t / 2 - 0.12]);
  if (d < 2) { const n = Math.max(2, Math.round(w / 1.5)); for (let k = 0; k < n; k++) block(m, d, -w / 2 + (k + 0.5) * w / n, h + 0.48, t / 2 + 0.09, w / n * 0.58, 0.62, 0.42, WALL);
    if (d === 0) for (let k = 0; k < Math.round(w * 1.6); k++) { const a = k * 0.618 % 1, b = k * 0.387 % 1; block(m, 1, (a - 0.5) * (w - 1), 0.4 + b * 4.3, t / 2 - 0.02, 0.7, 0.32, 0.1, mix(WALL, k & 1 ? STONE : W, 0.5)); } }
  m.pop();
}
function stairs(m, d, list, side, tread) { const by = S(d, 1, 2, 6); for (let k = 0; k < list.length; k += by) { const q = list[k], e = list[Math.min(list.length - 1, k + by - 1)], lo = q.y1 - 0.3 < 2.4 ? -1 : q.y1 - 0.8; m.push((q.x + e.x) / 2, 0, (q.z + e.z) / 2, q.ry); const along = Math.abs(e.x - q.x) > Math.abs(e.z - q.z), hx = q.hx + (along ? Math.abs(e.x - q.x) / 2 : 0), hz = q.hz + (along ? 0 : Math.abs(e.z - q.z) / 2), y = d === 0 ? q.y1 : (q.y1 + e.y1) / 2; m.color(k & 1 ? tread : mix(tread, C.blush, 0.25)); m.quad([-hx, y, hz], [hx, y, hz], [hx, y, -hz], [-hx, y, -hz]); m.color(side); m.quad([-hx, lo, hz], [hx, lo, hz], [hx, y, hz], [-hx, y, hz]); m.quad([hx, lo, -hz], [-hx, lo, -hz], [-hx, y, -hz], [hx, y, -hz]); m.quad([hx, lo, hz], [hx, lo, -hz], [hx, y, -hz], [hx, y, hz]); m.quad([-hx, lo, -hz], [-hx, lo, hz], [-hx, y, hz], [-hx, y, -hz]); m.pop(); } }
/** a hand rail through points, on turned posts of height h */
function rail(m, d, pts, posts, h, col = GOLD) {
  if (d > 1) return; m.color(col, 0.15).tube(pts, 0.085, S(d, 8, 5)); const total = pts.length - 1;
  for (let k = 0; k < posts; k += S(d, 1, 2)) { const t = k / Math.max(1, posts - 1) * total, i = Math.min(total - 1, Math.floor(t)), u = t - i, p = [0, 1, 2].map((c) => pts[i][c] + (pts[i + 1][c] - pts[i][c]) * u); if (d) m.color(W).cyl(p[0], p[1] - h, p[2], 0.07, h, 4); else m.color(W).lathe(p[0], p[1] - h, p[2], [[0, 0.11], [0.08, 0.11], [0.14, 0.055], [h * 0.45, 0.1], [h * 0.75, 0.05], [h, 0.07]], 7, { capB: false }); }
}

// ---------------------------------------------------------------- inside the great hall
function interior(m, d) {
  if (d > 1) return; const first = m.count; furnish(m, d);
  for (let k = first; k < m.count; k++) { const n = m.n, q = k * 3; if (n[q + 1] < -0.4) { m.c[k * 4 + 3] = Math.max(m.c[k * 4 + 3], 0.55); continue; } const x = n[q] * 0.5, y = n[q + 1] * 0.5 + 0.4, z = n[q + 2] * 0.5, l = Math.hypot(x, y, z); n[q] = x / l; n[q + 1] = y / l; n[q + 2] = z / l; }
}
function furnish(m, d) {
  const H = HALL, f = H.floor, x = 12.6, z0 = -19.6, z1 = -4.4, up = H.spring - f, e = 0.16;
  const paper = (u, v) => mix(hex('#F9C9DC'), hex('#FBE3E6'), v), low = hex('#E9AFCB');
  // floor: cream and blush, with a great star in the middle to dance on
  { const nx = S(d, 18, 9), nz = S(d, 11, 5), w = 25.2 / nx, l = 15.2 / nz; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = -12.6 + i * w, b = z0 + j * l; m.color((i + j) & 1 ? hex('#FFD9E6') : hex('#FFF7EF'), 0.12); m.quad([a, f + 0.01, b + l], [a + w, f + 0.01, b + l], [a + w, f + 0.01, b], [a, f + 0.01, b]); } }
  m.set({ gloss: 0.5 }); for (const [r, c, y] of [[4.3, GOLD, 0.02], [4.1, hex('#CFC2FF'), 0.03], [3.0, GOLD, 0.04], [2.85, hex('#FFF7EF'), 0.05]]) m.color(c, 0.14).lathe(0, f + y, -10.6, [[0, r], [0.004, 0.02]], S(d, 40, 20), { capB: false });
  for (const [r, q, c, y] of [[4.0, 1.5, hex('#8C9BFF'), 0.062], [2.6, 1.1, C.rose, 0.072], [1.1, 0.5, GOLD, 0.082]]) { m.push(0, f + y, -10.6); m.color(c, 0.16); const o = starOutline(r, q, 8), c0 = m.v(0, 0, 0, 0, 1, 0), a = m.count; for (const [p, s] of o) m.v(p, 0, -s, 0, 1, 0); for (let k = 0; k < o.length; k++) m.tri(c0, a + k, a + (k + 1) % o.length); m.pop(); } m.set({ gloss: 0 });
  // carpet from the door to the thrones (it steps round the star)
  for (const [a, b] of [[-4.4, -6.2], [-15, -16.2]]) { m.color(GOLD, 0.15).quad([-1.55, f + 0.03, a], [1.55, f + 0.03, a], [1.55, f + 0.03, b], [-1.55, f + 0.03, b]); m.color(CARPET, 0.1).quad([-1.3, f + 0.045, a], [1.3, f + 0.045, a], [1.3, f + 0.045, b], [-1.3, f + 0.045, b]); }
  // walls: panelling below, paper above
  for (const s of [-1, 1]) { sheet(m, d, [s * x, f, -12 - s * 7.6], [0, 0, s * 15.2].map((q) => q), [0, up, 0], 12, 7, paper); m.color(low, e); sheet(m, d, [s * (x - 0.06), f, -12 - s * 7.6], [0, 0, s * 15.2], [0, 1.5, 0], 12, 2); m.color(GOLD, 0.2).box(s * (x - 0.06), f + 1.5, -12, 0.14, 0.12, 15.2); }
  for (const s of [-1, 1]) { sheet(m, d, [s < 0 ? -DOOR : x, f, z1], [-(x - DOOR), 0, 0], [0, up, 0], 8, 7, paper); m.color(low, e); sheet(m, d, [s < 0 ? -DOOR - 0.1 : x, f, z1 - 0.06], [-(x - DOOR - 0.1), 0, 0], [0, 1.5, 0], 8, 2); }
  sheet(m, d, [DOOR, f + DOOR_H, z1], [-DOOR * 2, 0, 0], [0, up - DOOR_H, 0], 4, 1, paper);
  for (const s of [-1, 1]) sheet(m, d, [s < 0 ? -x : 1.6, f, z0], [x - 1.6, 0, 0], [0, up, 0], 8, 7, paper); m.color(hex('#FFE6EE'), e); sheet(m, d, [-1.6, f, z0], [3.2, 0, 0], [0, GALLERY - f, 0], 3, 4);
  // the painted sky: a barrel vault with ribs and stars
  { const n = S(d, 14, 7), nx = S(d, 18, 8), base = m.count, P = (j) => { const a = j / n * PI; return [H.spring + Math.sin(a) * (H.crown - H.spring), -12 + Math.cos(a) * 7.6, a]; };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= nx; i++) { const [y, z, a] = P(j), c = mix(hex('#FFC4DD'), NIGHT, Math.sin(a) ** 0.8); m.emissive = 0.22; m.v(-x + 2 * x * i / nx, y, z, 0, -Math.sin(a) * 0.9, -Math.cos(a) * 0.45, 0, 0, c); } m.emissive = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < nx; i++) { const q = base + j * (nx + 1) + i; m.quadI(q, q + nx + 1, q + nx + 2, q + 1); }
    for (const s of [-1, 1]) { m.push(s * x, 0, -12, -s * PI / 2); m.color(hex('#FFD3E4'), e); const pts = [[-7.6, H.spring], [7.6, H.spring]]; for (let k = 1; k < n; k++) { const a = k / n * PI; pts.push([Math.cos(a) * 7.6, H.spring + Math.sin(a) * (H.crown - H.spring)]); } face(m, pts, 0); roseWindow(m, 1, 0, H.spring + 0.95, 0.06, 0.9); m.pop(); }
    for (const X of [-12.4, -7.4, -2.5, 2.5, 7.4, 12.4]) { const l = S(d, 18, 9), at = (k, w, g) => { const a = k / l * PI; return [X + w, H.spring + Math.sin(a) * (H.crown - H.spring - g), -12 + Math.cos(a) * (7.6 - g)]; }; m.color(GOLD, 0.35); for (let k = 0; k < l; k++) { m.quad(at(k, -0.16, 0.22), at(k + 1, -0.16, 0.22), at(k + 1, 0.16, 0.22), at(k, 0.16, 0.22)); for (const e of [-1, 1]) m.quad(...(e > 0 ? [at(k, 0.16, 0.22), at(k + 1, 0.16, 0.22), at(k + 1, 0.16, 0), at(k, 0.16, 0)] : [at(k, -0.16, 0), at(k + 1, -0.16, 0), at(k + 1, -0.16, 0.22), at(k, -0.16, 0.22)])); } }
    if (d === 0) for (let k = 0; k < 60; k++) { const a = 0.5 + (k * 0.618 % 1) * 2.14, X = -11.8 + (k * 0.387 % 1) * 23.6, y = H.spring + Math.sin(a) * (H.crown - H.spring - 0.08), z = -12 + Math.cos(a) * 7.45, r = 0.2 + (k % 4) * 0.1; m.emissive = 1; const c = m.v(X, y, z, 0, -1, 0, 0, 0, C.butter); m.emissive = 1; m.color(C.butter, 1); const o = starOutline(r, r * 0.45), b = m.count; for (const [p, q] of o) m.v(X + p, y, z + q, 0, -1, 0); for (let i = 0; i < o.length; i++) m.tri(c, b + i, b + (i + 1) % o.length); m.emissive = 0; } }
  // windows as seen from inside
  const cols = [C.rose, C.sky, C.butter, C.lilac, C.mint]; m.push(0, 0, -8.8, PI); for (const [k, X] of [-10.6, -7.6, 7.6, 10.6].entries()) window_(m, d, X, f + 2.2, -4.42, 1.35, 4.2, { glass: mix(cols[[0, 4, 1, 0][k]], LIT, 0.45), sill: false }); m.pop();
  // columns with gold capitals
  for (const [X, Z] of COLUMNS) { const t = H.spring + Math.sqrt(1 - ((Z + 12) / 7.6) ** 2) * (H.crown - H.spring); m.color(WALL, 0.12).lathe(X, f, Z, [[0, 0.72], [0.25, 0.72], [0.32, 0.52], [0.5, 0.46], [t - f - 1.3, 0.4], [t - f - 1.2, 0.5]], S(d, 20, 10), { capB: false }); m.set({ gloss: 0.6 }).color(GOLD, 0.3).lathe(X, f, Z, [[t - f - 1.3, 0.4], [t - f - 1.2, 0.56], [t - f - 1.05, 0.46], [t - f - 0.4, 0.72], [t - f, 1.0]], S(d, 20, 10), { capB: false }).set({ gloss: 0 }); { const n = S(d, 40, 14); ribbon(m, Array.from({ length: n + 1 }, (_, k) => { const u = k / n, a = u * TAU * 2.5, q = 0.475 - u * 0.06; return [[X + Math.sin(a) * q, f + 0.75 + u * (t - f - 2.3), Z + Math.cos(a) * q], [Math.sin(a), 0, Math.cos(a)]]; }), 0.2, C.blush); } }
  // stairs to the gallery, the gallery itself
  stairs(m, d, hallStairs, hex('#F6D3E2'), CREAM); for (const s of [-1, 1]) { rail(m, d, [[s * (HSTAIR.x - HSTAIR.w - 0.1), f + 1.1, HSTAIR.z0], [s * (HSTAIR.x - HSTAIR.w - 0.1), GALLERY + 0.95, HSTAIR.z1]], 15, 0.95); m.color(CARPET, 0.1); if (d === 0) for (const q of hallStairs.filter((q) => Math.sign(q.x) === s)) m.quad([q.x - 0.75, q.y1 + 0.02, q.z + q.hz], [q.x + 0.75, q.y1 + 0.02, q.z + q.hz], [q.x + 0.75, q.y1 + 0.02, q.z - q.hz], [q.x - 0.75, q.y1 + 0.02, q.z - q.hz]); }
  m.color(CREAM, 0.1); sheet(m, d, [-12.6, GALLERY, -16.3], [25.2, 0, 0], [0, 0, -3.3], 14, 2); m.color(hex('#F9CFE0'), 0.14); sheet(m, d, [-12.6, GALLERY - 0.35, -19.6], [25.2, 0, 0], [0, 0, 3.3], 14, 2); m.color(TRIM, 0.1); sheet(m, d, [-12.6, GALLERY - 0.4, -16.28], [25.2, 0, 0], [0, 0.42, 0], 14, 1); m.color(CARPET, 0.1).quad([-9.6, GALLERY + 0.02, -17.3], [9.6, GALLERY + 0.02, -17.3], [9.6, GALLERY + 0.02, -18.7], [-9.6, GALLERY + 0.02, -18.7]);
  rail(m, d, [[-9.6, GALLERY + 0.95, -16.4], [9.6, GALLERY + 0.95, -16.4]], 27, 0.95);
  // the dais and one throne for every child
  m.color(hex('#D9CBFF'), 0.12); sheet(m, d, [-6.4, DAIS, -16.2], [12.8, 0, 0], [0, 0, -3.4], 8, 2); m.color(GOLD, 0.2); sheet(m, d, [-6.4, f, -16.2], [12.8, 0, 0], [0, DAIS - f, 0], 8, 1); for (const s of [-1, 1]) m.quad([s * 6.4, f, s > 0 ? -16.2 : -19.6], [s * 6.4, f, s > 0 ? -19.6 : -16.2], [s * 6.4, DAIS, s > 0 ? -19.6 : -16.2], [s * 6.4, DAIS, s > 0 ? -16.2 : -19.6]);
  for (let k = 0; k <= THRONES.length; k++) { const X = (THRONES[Math.min(k, THRONES.length - 1)] ?? 0) + (k === THRONES.length ? 1.2 : -1.2), n = S(d, 12, 5), b = m.count; m.emissive = 0.14; for (const y of [DAIS, DAIS + 2.2, GALLERY - 0.5]) for (let q = 0; q <= n; q++) { const u = q / n - 0.5, pinch = y === DAIS + 2.2 ? 0.55 : 1, fold = Math.sin(q * 2.6); m.v(X + u * 1.25 * pinch, y, -19.42 + fold * 0.07, fold * 0.45, 0, 0.9, 0, 0, mix(CARPET, C.plum, 0.12 - fold * 0.12)); } m.emissive = 0; for (let j = 0; j < 2; j++) for (let q = 0; q < n; q++) { const o = b + j * (n + 1) + q; m.quadI(o, o + 1, o + n + 2, o + n + 1); } m.color(GOLD, 0.25).box(X, DAIS + 2.1, -19.34, 0.8, 0.2, 0.2); }
  for (const X of THRONES) window_(m, d, X, DAIS + 0.5, -19.52, 1.0, 4.1, { glass: mix(C.sky, W, 0.55), sill: false }); m.color(GOLD, 0.2).box(0, GALLERY - 0.62, -19.4, Math.abs(THRONES[0]) * 2 + 3.7, 0.24, 0.3);
  for (const [k, X] of [-9.6, -5.6, 5.6, 9.6].entries()) { m.push(X, GALLERY + 0.9, -19.5); m.color(GOLD, 0.2).box(0, 0, 0, 2.5, 1.9, 0.12); m.color([C.sky, C.blush, C.mint, C.lilac][k], 0.3).box(0, 0.16, 0.04, 2.16, 1.58, 0.12); m.color(W, 0.4); face(m, (k & 1 ? heartOutline(0.55, 20) : starOutline(0.6, 0.28)).map(([a, c]) => [a, c + 0.95]), 0.12); m.pop(); }
  THRONES.forEach((X, k) => throne(m, d, X, DAIS, THRONE_Z, PLAYERS[k]));
  for (const X of [-6.5, 0, 6.5]) chandelier(m, d, X, 8.6, -10.6, X ? 0.8 : 1.15);
  // garlands and banners between the windows; roses by the door
  for (const s of [-1, 1]) for (const [k, z] of [-17.6, -13.8, -10, -6.2].entries()) { m.push(s * (x - 0.1), 0, z, -s * PI / 2); banner(m, d, 0, 8.3, 0, 1.4, 3.6, PLAYERS[k % PLAYERS.length].color, k); m.pop(); }
  for (const s of [-1, 1]) { m.color(GOLD, 0.15).lathe(s * 3.7, f, -5.2, [[0, 0.32], [0.1, 0.36], [0.5, 0.24], [0.9, 0.42], [0.95, 0.02]], S(d, 14, 8), { capB: false }); for (let k = 0; k < S(d, 13, 5); k++) { const a = k * 2.4, r = 0.36 * Math.sqrt(k / 13); m.color(k % 3 ? C.rose : C.butter, 0.1).ball(s * 3.7 + Math.cos(a) * r, f + 1.25 - r * 0.6, -5.2 + Math.sin(a) * r, 0.17, 0.16, 0.17, S(d, 8, 5), S(d, 6, 4)); } }
}
function throne(m, d, x, y, z, p) {
  const c = p.color, dk = mix(c, C.plum, 0.2), n = S(d, 8, 4); m.push(x, y, z);
  m.set({ gloss: 0.6 }).color(GOLD, 0.2); for (const s of [-1, 1]) { m.lathe(s * 0.6, 0, 0.38, [[0, 0.13], [0.08, 0.13], [0.14, 0.07], [0.62, 0.09], [0.95, 0.07], [1.0, 0.14], [1.12, 0.12], [1.18, 0.02]], S(d, 12, 6), { capB: false }); m.tube([[s * 0.6, 1.02, 0.38], [s * 0.64, 1.06, 0], [s * 0.6, 1.1, -0.4]], 0.075, S(d, 8, 5)); }
  m.color(GOLD, 0.2).extrude(gothic(1.5, 2.75, n), 0.2, 0, 0, -0.52).set({ gloss: 0 }); m.color(c, 0.12).extrude(gothic(1.14, 2.35, n).map(([a, b]) => [a, b + 0.12]), 0.14, 0, 0, -0.4);
  m.color(dk, 0.1).box(0, 0, -0.05, 1.1, 0.4, 0.85); m.color(c, 0.12).ball(0, 0.46, 0, 0.62, 0.17, 0.5, S(d, 16, 9), S(d, 8, 5));
  m.set({ gloss: 0.8 }).color(GOLD, 0.45); const o = p.emblem === 'heart' ? heartOutline(0.34, 20) : p.emblem === 'star' ? starOutline(0.36, 0.17) : p.emblem === 'diamond' ? [[0, -0.4], [0.3, 0], [0, 0.4], [-0.3, 0]] : p.emblem === 'clover' ? Array.from({ length: 32 }, (_, k) => { const a = k / 32 * TAU, q = 0.2 + 0.15 * Math.abs(Math.sin(a * 2)); return [Math.cos(a) * q, Math.sin(a) * q]; }) : [...Array.from({ length: 14 }, (_, k) => { const a = 0.75 + k / 13 * 4.78; return [Math.cos(a) * 0.33, Math.sin(a) * 0.33]; }), ...Array.from({ length: 9 }, (_, k) => { const a = 5.0 - k / 8 * 3.7; return [0.13 + Math.cos(a) * 0.23, Math.sin(a) * 0.23]; })]; m.extrude(o, 0.16, 0, 3.0, -0.5); m.set({ gloss: 0 });
  if (d === 0) for (const [a, b] of [[-0.25, 1.1], [0.25, 1.1], [0, 1.45], [-0.25, 1.8], [0.25, 1.8]]) m.color(GOLD, 0.3).ball(a, b, -0.32, 0.05, 0.05, 0.04, 6, 4); m.pop();
}
function chandelier(m, d, x, y, z, s) {
  m.set({ gloss: 0.7 }).color(GOLD, 0.3); m.cyl(x, y, z, 0.05, HALL.crown - y, 6); m.lathe(x, y - 0.9 * s, z, [[0, 0.03], [0.12 * s, 0.16 * s], [0.5 * s, 0.1 * s], [0.8 * s, 0.24 * s], [1.0 * s, 0.05]], S(d, 14, 8), { capB: false });
  for (const [r, h, n] of [[1.75, -0.55, 12], [1.05, 0.25, 8]]) { m.color(GOLD, 0.3).torus(x, y + h * s, z, r * s, 0.07 * s, S(d, 28, 16), S(d, 5, 4), 0, TAU, 'y'); for (let k = 0; k < n; k += S(d, 1, 2)) { const a = k / n * TAU, X = x + Math.cos(a) * r * s, Z = z + Math.sin(a) * r * s, Y = y + h * s; m.color(CREAM, 0.4).cyl(X, Y + 0.04, Z, 0.055, 0.26, 5); m.color(LIT, 1).ball(X, Y + 0.42, Z, 0.075, 0.13, 0.075, 6, 4); if (d === 0) { m.set({ sparkle: 0.8 }).color(hex('#DDF1FF'), 0.5).ball(X, Y - 0.24, Z, 0.07, 0.15, 0.07, 5, 4).set({ sparkle: 0 }); m.color(GOLD, 0.3).tube([[x, y - 0.35 * s, z], [x + Math.cos(a) * r * s * 0.55, Y - 0.1, z + Math.sin(a) * r * s * 0.55], [X, Y, Z]], 0.035, 5); } } } m.set({ gloss: 0 });
}

// ---------------------------------------------------------------- gatehouse, great tower, courtyard
function buildGate(m, d) {
  const G = GATE, w = 3.3;
  for (const s of [-1, 1]) round(m, d, s * G.x, 0, { r: G.r, h: G.h, roof: 10, col: 'slate', wall: BLUSHWALL, low: BLUSH_LOW, windows: 2, turn: 0, flag: s < 0 ? C.butter : C.mint });
  for (const s of [1, -1]) { m.push(0, 0, 0, s > 0 ? 0 : PI); m.color(BLUSHWALL); sheet(m, d, [-w, G.high, 2], [w * 2, 0, 0], [0, G.top - G.high, 0], 6, 4);
    if (d < 2) { const n = S(d, 9, 5), a = gothic(G.pass * 2, G.high, n).slice(2); for (let k = 0; k < a.length - 1; k++) { const p = a[k], q = a[k + 1], X = p[0] + q[0] > 0 ? w : -w; m.color(BLUSHWALL); m.tri3([X, G.high, 2], X > 0 ? [q[0], q[1], 2] : [p[0], p[1], 2], X > 0 ? [p[0], p[1], 2] : [q[0], q[1], 2], true); }
      const o = gothic(G.pass * 2, G.high, n).slice(2); m.color(TRIM).tube(o.map(([x, y]) => [x, y, 2.1]), 0.3, S(d, 10, 6)); for (const e of [-1, 1]) { m.color(BLUSH_LOW).box(e * 3.05, -1, 2.0, 0.62, o[0][1] + 0.75, 0.62); m.color(TRIM).box(e * 3.05, o[0][1] - 0.25, 2.02, 0.84, 0.34, 0.84); } m.set({ gloss: 0.7 }).color(GOLD, 0.35).extrude(heartOutline(0.75, 24), 0.28, 0, G.high + 1.7, 2.12); for (const e of [-1, 1]) m.extrude(starOutline(0.4, 0.19), 0.2, e * 1.75, G.high + 1.55, 2.08); m.set({ gloss: 0 });
      m.color(TRIM).box(0, G.high + 0.35, 2.02, w * 2, 0.2, 0.22); }
    m.color(STONE).quad([-w, G.top - 0.7, 2], [w, G.top - 0.7, 2], [w, G.top - 0.1, 2.35], [-w, G.top - 0.1, 2.35]); m.color(BLUSHWALL).quad([-w, G.top - 0.1, 2.35], [w, G.top - 0.1, 2.35], [w, G.top + 0.4, 2.35], [-w, G.top + 0.4, 2.35]); if (d < 2) for (let k = 0; k < 5; k++) block(m, d, -w + 0.66 + k * 1.32, G.top + 0.38, 2.12, 0.85, 0.85, 0.44, BLUSHWALL); m.pop(); }
  m.color(BLUSH_LOW, 0.05); { const n = S(d, 10, 6, 3), a = gothic(G.pass * 2, G.high, n).slice(1, -1); for (let k = 0; k < a.length - 1; k++) m.quad([a[k][0], a[k][1], 2], [a[k][0], a[k][1], -2], [a[k + 1][0], a[k + 1][1], -2], [a[k + 1][0], a[k + 1][1], 2]); const l = gothic(G.pass * 2, G.high, n), z = l[l.length - 1]; m.quad([z[0], z[1], 2], [z[0], z[1], -2], [l[0][0], 0, -2], [l[0][0], 0, 2]); }
  m.color(CREAM); sheet(m, d, [-w, G.top, 2.3], [w * 2, 0, 0], [0, 0, -4.6], 4, 3);
  if (d < 2) { for (const s of [-1, 1]) { m.push(s * G.x, 0, 0); banner(m, d, 0, 10.4, G.r + 0.12, 1.7, 5.4, s < 0 ? C.rose : C.sky, s < 0 ? 0 : 1); m.pop(); } // a raised golden gate, and lanterns
    m.color(GOLD, 0.15); for (let k = -4; k <= 4; k++) m.cyl(k * 0.62, G.high - 1.5 + Math.abs(k) * -0.12, 0.4, 0.07, 1.5, 5); for (const y of [0.35, 1.0]) m.tube([[-2.6, G.high - 1.4 + y - 0.2, 0.4], [0, G.high - 1.4 + y, 0.4], [2.6, G.high - 1.4 + y - 0.2, 0.4]], 0.07, 5);
    for (const s of [-1, 1]) { m.color(GOLD, 0.2).tube([[s * 3.1, 4.4, 2.2], [s * 3.1, 4.7, 2.9]], 0.06, 5); m.color(LIT, 1).ball(s * 3.1, 4.25, 2.95, 0.26, 0.34, 0.26, S(d, 12, 7), S(d, 8, 5)); m.color(GOLD, 0.2).cone(s * 3.1, 4.5, 2.95, 0.32, 0.4, S(d, 10, 6)); } }
}
function buildTower(m, d) {
  const { r } = TOWER, B = BELVEDERE, seg = S(d, 36, 22, 12), rows = S(d, 16, 6, 2), wall = (y) => r * (1 - 0.02 * y / B);
  m.emissive = 0; m.lathe(0, 0, 0, [[-5, r * 1.32, STONE], [-1, r * 1.22, STONE], [2.4, r * 1.06, WALL_LOW], [4, r * 1.01, WALL_LOW], ...Array.from({ length: rows }, (_, k) => { const y = 4 + (B - 4.6) * (k + 1) / rows; return [y, wall(y), WALL]; })], seg, { capB: false });
  for (let y = 9.8, k = 0; y < B - 5; y += 6.15, k++) for (let q = 0; q < (d === 2 ? 2 : 3); q++) { const a = stepAngle((y - GALLERY) / UP) + PI + (q - 1) * 1.05; m.push(0, 0, 0, a); window_(m, d, 0, y + 1, wall(y) - 0.02, 1.15, 3.1); m.pop(); }
  if (d < 2) for (const y of [4.2, 17, 29.3, 41.6]) m.color(TRIM).lathe(0, y, 0, [[-0.2, wall(y)], [-0.1, wall(y) + 0.18], [0.12, wall(y) + 0.18], [0.2, wall(y)]], seg, { capB: false });
  // the stair winding up outside, on brackets, with a rail of little columns
  const by = S(d, 1, 3, 9), at = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], ri = r * 0.96, ro = TOWER.mid + TOWER.half;
  m.color(CREAM).box(0, GALLERY - 0.45, 8.1, 3.4, 0.45, 4.2); m.quad([-1.7, GALLERY - 0.45, 6], [1.7, GALLERY - 0.45, 6], [1.7, GALLERY - 0.45, 10.2], [-1.7, GALLERY - 0.45, 10.2]); rail(m, d, [[-1.7, GALLERY + 0.95, 10], [-1.7, GALLERY + 0.95, 6.4]], 6, 0.95);
  for (let k = 0; k < STEPS; k += by) { const n = Math.min(by, STEPS - k), a0 = k * TURN - 0.01, a1 = (k + n) * TURN + 0.01, y = GALLERY + (k + (d === 0 ? 1 : n / 2 + 0.5)) * UP, y2 = d === 0 ? y : y + (n - 1) * UP * 0.5, y1 = d === 0 ? y : y - (n - 1) * UP * 0.5, D = 0.55;
    m.color((k / by) & 1 ? CREAM : hex('#FFE2EC')); m.quad(at(a0, ri, y1), at(a0, ro, y1), at(a1, ro, y2), at(a1, ri, y2)); m.color(STONE); m.quad(at(a0, ro, y1 - D), at(a1, ro, y2 - D), at(a1, ro, y2), at(a0, ro, y1)); m.color(mix(STONE, C.lilac, 0.2)); m.quad(at(a0, ro, y1 - D), at(a0, ri, y1 - D), at(a1, ri, y2 - D), at(a1, ro, y2 - D)); if (d === 0) { m.color(hex('#F2D2E2')); m.quad(at(a0, ri, y - UP - 0.02), at(a0, ro, y - UP - 0.02), at(a0, ro, y), at(a0, ri, y)); } }
  if (d < 2) { const pts = []; for (let k = 3; k <= STEPS - 2; k += S(d, 2, 4)) pts.push(at(stepAngle(k), ro - 0.02, GALLERY + (k + 1) * UP + 0.95)); rail(m, d, pts, S(d, 74, 37), 0.95); if (d === 0) for (let k = 4; k < STEPS; k += 6) { const a = stepAngle(k), y = GALLERY + (k + 1) * UP - 0.5; m.color(WALL).tube([at(a, r * 0.98, y - 1.7), at(a, r + 0.7, y - 0.7), at(a, ro - 0.35, y)], 0.17, 6, 0.12); } }
  // the belvedere: corbels, floor, rail with an open leaping place to the south
  m.color(STONE); { const n = S(d, 30, 16, 8), span = TAU - GAP; for (let k = 0; k < n; k++) { const a0 = END + span * k / n, a1 = END + span * (k + 1) / n; m.color(WALL_LOW).quad(at(a0, r * 0.97, B - 2.6), at(a1, r * 0.97, B - 2.6), at(a1, 8.7, B - 0.5), at(a0, 8.7, B - 0.5)); m.color(TRIM).quad(at(a0, 8.7, B - 0.5), at(a1, 8.7, B - 0.5), at(a1, 8.7, B), at(a0, 8.7, B)); m.color(k & 1 ? CREAM : hex('#FFDCE8')).quad(at(a0, 3.3, B), at(a0, 8.7, B), at(a1, 8.7, B), at(a1, 3.3, B)); }
    for (const [a, s] of [[END, 1], [END + span, -1]]) { const p = [at(a, r * 0.97, B - 2.6), at(a, 8.7, B - 0.5), at(a, 8.7, B), at(a, r * 0.97, B)]; m.color(WALL_LOW).quad(...(s < 0 ? p.reverse() : p), true); } }
  { const n = S(d, 14, 8, 4); for (let k = 0; k < n; k++) { const a0 = END - GAP + GAP * k / n, a1 = END - GAP + GAP * (k + 1) / n; m.color(CREAM).quad(at(a0, 3.3, B), at(a0, r, B), at(a1, r, B), at(a1, 3.3, B)); } } // the inner ring goes all the way round
  if (d < 2) { const run = (a, b) => { const n = Math.max(3, Math.round((b - a) * 3)); rail(m, d, Array.from({ length: n + 1 }, (_, k) => at(a + (b - a) * k / n, 8.62, B + 0.95)), Math.max(3, Math.round((b - a) * 5)), 0.95); }, c = Math.round(END / TAU + 0.5) * TAU; run(END + 0.1, c - LEAP); run(c + LEAP, END + TAU - GAP);
    for (let k = 0; k < 24; k++) { const a = END + (TAU - GAP) * (k + 0.5) / 24; if (d === 0) m.color(W).tube([at(a, r * 0.98, B - 3.4), at(a, r + 1.6, B - 2.0), at(a, 8.3, B - 0.6)], 0.2, 7, 0.14); }
    for (const s of [-1, 1]) { const p = at(s * (LEAP + 0.05), 8.55, B); m.set({ gloss: 0.6 }).color(GOLD, 0.35).cyl(p[0], B, p[2], 0.11, 2.2, 8).ball(p[0], B + 2.35, p[2], 0.3, 0.3, 0.3, S(d, 12, 7), S(d, 8, 5)).set({ gloss: 0 }); } m.color(C.rose, 0.3).push(0, B + 0.03, 7.6); { const o = heartOutline(0.7, 22), c0 = m.v(0, 0, 0, 0, 1, 0), a = m.count; for (const [x, y] of o) m.v(x, 0, -y, 0, 1, 0); for (let k = 0; k < o.length; k++) m.tri(c0, a + k, a + (k + 1) % o.length); } m.pop(); }
  // the lantern storey, a skirt of small turrets, and the great spire
  m.emissive = 0; m.lathe(0, B, 0, [[0, 3.75, WALL_LOW], [0.5, 3.5, WALL], [8.6, 3.4, WALL], [9.4, 4.1, STONE], [10.1, 4.35, TRIM], [10.5, 4.35, TRIM]], seg, { capB: false });
  for (let q = 0; q < S(d, 8, 8, 4); q++) { m.push(0, 0, 0, q * TAU / S(d, 8, 8, 4)); window_(m, d, 0, B + 1.9, 3.46, 1.25, 5.2); m.pop(); }
  if (d < 2) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; m.push(0, 0, 0, a); m.color(W).ball(0, B + 9.3, 3.95, 0.3, 0.5, 0.26, S(d, 8, 5), S(d, 6, 4)); m.pop(); }
  spire(m, d, 0, B + 10.4, 0, 4.9, 17.5, 'slate', { ball: 0.5 }); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; turret(m, d, Math.sin(a) * 4.0, B + 8.6, Math.cos(a) * 4.0, 0.85, 4.4, 5.4, 'rose'); }
  if (d < 2) for (let k = 0; k < 4; k++) { m.push(0, 0, 0, k * PI / 2); dormer(m, d, 0, B + 12.6, 3.7, 0.72, 'slate'); m.pop(); }
  m.set({ gloss: 1, sparkle: 0.5 }).color(GOLD, 0.7).extrude(starOutline(d < 2 ? 1.3 : 1.7, 0.62), 0.42, 0, B + 30.6, 0).set({ gloss: 0, sparkle: 0 });
}
/** flower beds, clipped trees, lanterns on posts and two fountains' worth of roses between the gate and the steps */
function buildYard(m, d) {
  for (const s of [-1, 1]) {
    for (const [x, z, w, l] of [[s * 8.2, 0.4, 5.6, 2.2], [s * 16.6, 1.8, 3.4, 2.6]]) { bed(m, d, x, z, w, l); }
    for (const z of [-1.4, -16.2]) { const x = s * 19.4 * (z > -10 ? 1 : 0.985); m.color(WOOD).cyl(x, 0, z, 0.13, 1.2, 6); for (const [y, r] of [[1.6, 0.85], [2.75, 0.62], [3.6, 0.4]]) m.color(mix(hex('#5FBF9C'), W, (y - 1.6) * 0.12)).ball(x, y, z, r, r * 0.86, r, S(d, 16, 9, 6), S(d, 10, 6, 4)); if (d === 0) for (let k = 0; k < 16; k++) { const a = k * 2.4, y = 1.6 + (k % 3) * 1.05, r = [0.82, 0.6, 0.38][k % 3]; m.color(k & 1 ? C.rose : W).ball(x + Math.cos(a) * r, y + 0.12, z + Math.sin(a) * r, 0.1, 0.1, 0.1, 6, 4); } }
    for (const [x, z] of [[s * 4.6, 3.6], [s * 4.6, -1.0]]) { m.set({ gloss: 0.4 }).color(GOLD, 0.15).lathe(x, 0, z, [[0, 0.3], [0.2, 0.3], [0.3, 0.1], [2.5, 0.08], [2.6, 0.24], [2.7, 0.24]], S(d, 12, 7, 5)); m.color(LIT, 1).ball(x, 3.05, z, 0.28, 0.36, 0.28, S(d, 12, 8, 5), S(d, 8, 5, 4)); m.color(GOLD, 0.2).cone(x, 3.36, z, 0.36, 0.5, S(d, 12, 7, 5)).set({ gloss: 0 }); }
  }
}
function bed(m, d, x, z, w, l) {
  m.push(x, 0, z); const n = S(d, 24, 12, 8); m.color(STONE); const pow = (t) => 1 / (Math.abs(Math.cos(t)) ** 4 + Math.abs(Math.sin(t)) ** 4) ** 0.25;
  m.loft([[-0.3, 1], [0.32, 1], [0.42, 0.95], [0.42, 0.86], [0.3, 0.84]].map(([y, k]) => ({ p: [0, y, 0], rx: w / 2 * k, rz: l / 2 * k })), n, { flat: true, wave: (_, t) => [pow(t)], capA: false, capB: false });
  const N = S(d, 34, 16, 6), R = d === 2 ? 0.5 : 0.24; for (let k = 0; k < N; k++) { const a = (k * 0.618 % 1 - 0.5) * w * 0.74, b = (k * 0.382 % 1 - 0.5) * l * 0.68; if (d < 2 || k % 2 === 0) m.color(mix(hex('#6CCB9F'), W, (k % 4) * 0.06)).ball(a, 0.42, b, R * 1.15, R * 0.8, R * 1.15, S(d, 8, 5, 4), S(d, 5, 4, 3)); m.set({ sway: 0.12 }).color([C.rose, C.butter, W, C.lilac, C.blush][k % 5]).ball(a + 0.08, 0.7 + (k % 3) * 0.07, b, R * 0.72, R * 0.6, R * 0.72, S(d, 9, 6, 4), S(d, 6, 4, 3)).set({ sway: 0 }); }
  m.pop();
}

const sun = (x, z, r, h) => ({ x, z, r, h, solid: 1 });
export const CASTLE_PROPS = {
  palace: { shadows: [sun(-7, -12, 9.5, 16), sun(7, -12, 9.5, 16), ...[-1, 1].flatMap((s) => [sun(s * 23.4, 9.6, 3.8, 16), sun(s * 21.4, -19.6, 3.5, 16), sun(s * 13.4, 8.2, 2.4, 5), sun(s * 22, -3, 2.4, 5), sun(s * 22, -10, 2.4, 5)]), sun(-16, -9.4, 3.4, 16), sun(15.7, -11.5, 3.6, 10)], solids: HALL_SOLIDS, build: buildHall },
  castlegate: { shadows: [sun(-5.7, 0, 3, 14), sun(5.7, 0, 3, 14)], solids: GATE_SOLIDS, build: buildGate },
  castletower: { shadows: [sun(0, 0, 7.5, 16)], solids: TOWER_SOLIDS, build: buildTower },
  castleyard: { shadows: [-1, 1].flatMap((s) => [{ x: s * 8.2, z: 0.4, r: 2.2, h: 0.6 }, { x: s * 16.6, z: 1.8, r: 1.9, h: 0.6 }, { x: s * 19.4, z: -1.4, r: 0.8, h: 3.5 }]), solids: [-1, 1].flatMap((s) => [box(s * 8.2, 0.4, 2.7, 1.0, 0, 0.55), box(s * 16.6, 1.8, 1.6, 1.2, 0, 0.55), disc(s * 19.4, -1.4, 0.6, 0, 3), disc(s * 4.6, 3.6, 0.25, 0, 2.7), disc(s * 4.6, -1.0, 0.25, 0, 2.7)]), build: buildYard },
};
export const CASTLE = { x: 0, z: -140 };
/** the parts beside the palace itself, which World.layout places where the old palace stood */
export function layoutCastle(world, star) {
  const y = world.castleY = world.height(CASTLE.x, CASTLE.z), at = (x, z) => [CASTLE.x + x, CASTLE.z + z];
  world.put('castlegate', ...at(0, 8.2), { y }); world.put('castletower', ...at(TOWER.x, TOWER.z), { y }); world.put('castleyard', ...at(0, 0), { y });
  for (const k of [24, 60, 96, 132]) { const a = stepAngle(k); star(...at(TOWER.x + Math.sin(a) * TOWER.mid, TOWER.z + Math.cos(a) * TOWER.mid), 1.3, y + GALLERY + (k + 1) * UP); }
  for (const a of [0, PI, -PI / 2 - 0.5]) star(...at(TOWER.x + Math.sin(a) * 7, TOWER.z + Math.cos(a) * 7), 1.3, y + BELVEDERE);
  for (const s of [-1, 1]) { star(...at(s * 14, 8.1), 1.3, y + WALLTOP); star(...at(s * 22, -8), 1.3, y + WALLTOP); star(...at(s * 5, -17.8), 1.3, y + GALLERY); } star(...at(0, -10.6), 1.6, y + HALL.floor);
}
