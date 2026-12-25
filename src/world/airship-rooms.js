// The five rooms of the airship, stern to prow: a starry bunk room, a cake galley, the grand hall with its
// sweeping staircase, the game room and the bridge. Shapes and solids; what you do in them is src/game/airship.js.
import { TAU, rng, lerp } from '../core/math.js';
import { mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { bowShape, scallops, rbox } from './props.js';
import { W, CREAM, GOLD, GLOW, WOOD, WOOD2, LEAF, RAINBOW, pale, deep, S, box, disc, run, face, flatQuad, picture, circle, rug, ringFlat, wall, cushion, pillow, fairyString, bunting, planter } from './airship-kit.js';
import { ROOMS, WALL, DOOR, SIDE_DOORS } from './airship-plan.js';

const E = WALL / 2, PIECE = 5; // wall solids longer than R 1.4 stop the camera, so it stays in the room with the child
const OUT = { bed: pale(C.lilac, 0.42), galley: pale(C.butter, 0.35), hall: pale(C.blush, 0.42), game: pale(C.mint, 0.3), bridge: pale(C.sky, 0.42) };
const flat = (c, e = 0.2) => () => [c, e];

// ---------------------------------------------------------------- how each room is painted inside
const IN = {
  bed: (y) => (y < 1.0 ? [mix(C.lilac, C.plum, 0.1), 0.22] : y < 1.2 ? [CREAM, 0.25] : [mix(C.lilac, W, 0.4), 0.22]),
  galley: (y) => (y < 1.1 ? [mix(C.mint, W, 0.3), 0.20] : y < 1.3 ? [CREAM, 0.25] : [mix(C.butter, W, 0.62), 0.21]),
  hall: (y) => (y < 1.1 ? [mix(C.rose, W, 0.4), 0.20] : y < 1.3 ? [GOLD, 0.28] : y < 5 ? [mix(C.peach, W, 0.68), 0.21] : [mix(C.blush, W, 0.55), 0.21]),
  game: (y) => (y < 1.2 ? [mix(C.lilac, C.rose, 0.3), 0.23] : y < 1.4 ? [GOLD, 0.33] : y < 3.4 ? [mix(C.lilac, W, 0.34), 0.25] : y < 5 ? [mix(C.blush, W, 0.34), 0.25] : [mix(C.peach, W, 0.42), 0.28]),
  bridge: (y) => (y < 1.0 ? [mix(C.sky, C.lilac, 0.5), 0.20] : y < 1.2 ? [GOLD, 0.28] : [mix(C.sky, W, 0.5), 0.21]),
};
const CUTS = { bed: [1.0, 1.2], galley: [1.1, 1.3], hall: [1.1, 1.3, 5], game: [1.2, 1.4, 3.4, 5], bridge: [1.0, 1.2] };
const inside = (id, above = 99, out = null) => (y) => (y > above ? [out, 0.2] : IN[id](y));
const warm = (m, d) => { m.ao = null; m.set({ glow: d === 2 ? 0.08 : 0.12, sway: 0, gloss: 0, sparkle: 0 }); };

const door = (u, kind) => ({ u, base: -1, ...DOOR[kind] });
const round = (u, y, r) => ({ u, y, r });

// ---------------------------------------------------------------- walls between the rooms and at both ends
function endAft(m, d) {
  const z = ROOMS.bed.z0 - E, L = 2 * 8.3;
  wall(m, d, { a: [-8.3, z], b: [8.3, z], y1: ROOMS.bed.h + 0.35, front: inside('bed'), back: skirt('bed'), cuts: CUTS.bed, cutsBack: [1.15, 1.35], holes: [door(L / 2, 'side'), round(L / 2 - 5.2, 2.8, 1.25), round(L / 2 + 5.2, 2.8, 1.25)] });
}
/** the wall at z between the room behind (a, stern side) and the room ahead (b) */
function cross(m, d, z, a, b) {
  const A = ROOMS[a], B = ROOMS[b], h = Math.max(A.h, B.h) + 0.35, half = Math.max(A.x, B.x) + 2 * E, narrow = Math.min(A.x, B.x) + 2 * E;
  const piece = (x0, x1, inA, inB, holes) => wall(m, d, { a: [x0, z], b: [x1, z], y1: h, front: inB, back: inA, cuts: [...CUTS[a], ...CUTS[b]], holes });
  if (half - narrow > 0.1) for (const [x0, x1] of [[-half, -narrow], [narrow, half]]) piece(x0, x1, inside(a, A.h, OUT[a]), flat(OUT[a]), []);
  piece(-narrow, narrow, inside(a, A.h, OUT[b]), inside(b, B.h, OUT[a]), [door(narrow, 'cross')]);
  if (d === 2) return;
  for (const s of [-1, 1]) { // a little picture over each doorway, on both sides
    const top = DOOR.cross.top + DOOR.cross.rise + 0.55, at = [0, top, z + s * (E + 0.04)];
    m.color(GOLD, 0.45); picture(m, at, [1, 0, 0], [0, 1, 0], [0, 0, s], s > 0 ? starOutline(0.42, 0.2) : heartOutline(0.42, S(d, 20, 12)));
  }
}
function endFore(m, d) {
  const z = ROOMS.bridge.z1 + E, L = 2 * 7.3;
  wall(m, d, { a: [7.3, z], b: [-7.3, z], y1: ROOMS.bridge.h + 0.35, front: inside('bridge'), back: skirt('bridge'), cuts: CUTS.bridge, cutsBack: [1.15, 1.35], holes: [{ u: L / 2, base: 1.0, w: 4.9, top: 3.3, rise: 1.8 }] });
  if (d === 2) return;
  m.set({ gloss: 0.7 }).color(CREAM, 0.3);
  for (const x of [-1.65, 1.65]) m.tube([[x, 1.0, z], [x, 3.3 + 1.8 * Math.sqrt(1 - (x / 4.9) ** 2), z]], 0.09, S(d, 6, 4));
  m.tube([[-4.9, 3.3, z], [4.9, 3.3, z]], 0.09, S(d, 6, 4));
  m.set({ gloss: 0 });
  m.color(CREAM, 0.3); rbox(m, 0, 0.82, z - 0.14, 10.2, 0.2, 0.55, { seg: S(d, 16, 8), bevel: 0.07 });
}

/** the outside of a room: a deeper skirt, a golden line, then its own pastel */
const skirt = (id) => (y) => (y < 1.15 ? [deep(OUT[id], 0.16), 0.24] : y < 1.35 ? [GOLD, 0.45] : [OUT[id], 0.24]);
const ROOF_RISE = { bed: 1.0, galley: 1.0, hall: 1.4, game: 1.2, bridge: 1.0 };
/** the height of a room's rounded roof, x across */
export const vaultY = (id, x) => { const r = ROOMS[id], X = r.x + WALL + 0.2; return r.h + 0.35 + ROOF_RISE[id] * Math.sqrt(Math.max(0, 1 - (x / X) ** 2)); };
/** a striped candy roof arched from eave to eave, closed at both ends */
function vault(m, d, id) {
  const r = ROOMS[id], X = r.x + WALL + 0.2, za = r.z0 - 2 * E - 0.1, zb = r.z1 + 2 * E + 0.1, y0 = r.h + 0.35, H = ROOF_RISE[id];
  const stripes = S(d, 9, 9, 5), seg = S(d, 3, 2, 1), col = [mix(OUT[id], C.rose, 0.26), mix(CREAM, C.blush, 0.12)];
  const P = (t) => [-X * Math.cos(t * Math.PI), y0 + H * Math.sin(t * Math.PI)];
  for (let k = 0; k < stripes; k++) {
    m.color(col[k & 1], 0.16);
    for (let i = 0; i < seg; i++) {
      const [ax, ay] = P((k + i / seg) / stripes), [bx, by] = P((k + (i + 1) / seg) / stripes);
      face(m, [ax, ay, za], [bx, by, za], [bx, by, zb], [ax, ay, zb], [-(by - ay), bx - ax, 0].map((v, _, n) => v / Math.hypot(n[0], n[1])));
    }
  }
  const n = S(d, 18, 10, 6), arc = Array.from({ length: n + 1 }, (_, k) => P(1 - k / n));
  for (const [z, s] of [[za, -1], [zb, 1]]) {
    m.color(mix(OUT[id], W, 0.25), 0.3); picture(m, [0, y0, z], [1, 0, 0], [0, 1, 0], [0, 0, s], arc.map(([x, y]) => [x, y - y0]));
    if (d === 2) continue;
    m.set({ gloss: 0.8 }).color(GOLD, 0.4).tube(arc.map(([x, y]) => [x, y, z]), S(d, 0.14, 0.16), S(d, 5, 3));
    m.ball(0, y0 + H + 0.14, z, 0.26, 0.3, 0.26, S(d, 8, 5), S(d, 6, 4)).set({ gloss: 0 });
    m.color(C.rose, 0.4); picture(m, [0, y0 + H * 0.42, z + s * 0.03], [1, 0, 0], [0, 1, 0], [0, 0, s], (id === 'galley' || id === 'bed' ? heartOutline(0.38, S(d, 16, 10)) : starOutline(0.42, 0.2)));
  }
  if (d < 2) { m.set({ gloss: 0.8 }).color(GOLD, 0.4); for (const s of [-1, 1]) m.tube([[s * X, y0, za], [s * X, y0, zb]], 0.15, S(d, 5, 3)); m.tube([[0, y0 + H + 0.02, za], [0, y0 + H + 0.02, zb]], 0.09, S(d, 5, 3)); m.set({ gloss: 0 }); }
}
function flowerBox(m, d, s, x, y, z, w) {
  m.color(C.peach, 0.3); m.box(x + s * 0.2, y - 0.3, z, 0.34, 0.28, w);
  if (d > 0) return;
  m.set({ gloss: 0.6 }).color(GOLD, 0.4).tube([[x + s * 0.38, y - 0.02, z - w / 2], [x + s * 0.38, y - 0.02, z + w / 2]], 0.04, 4).set({ gloss: 0 });
  const n = Math.round(w / 0.36);
  for (let k = 0; k < n; k++) {
    const q = z - w / 2 + (w * (k + 0.5)) / n;
    m.color(LEAF, 0.25).ball(x + s * 0.2, y + 0.02, q, 0.19, 0.13, 0.19, 6, 4);
    m.color(RAINBOW[(k * 2) % 6], 0.35).ball(x + s * 0.3, y + 0.14 + (k & 1) * 0.06, q, 0.12, 0.11, 0.12, 6, 4);
  }
}
function awning(m, d, s, x, y, z, w) {
  const n = 6, sw = w / n;
  for (let k = 0; k < n; k++) {
    const z0 = z - w / 2 + k * sw;
    m.color(k & 1 ? CREAM : C.rose, 0.35).quad([x, y + 0.55, z0], [x + s * 1.15, y, z0], [x + s * 1.15, y, z0 + sw], [x, y + 0.55, z0 + sw], true);
    if (d === 0) m.ball(x + s * 1.15, y, z0 + sw / 2, 0.07, 0.2, sw / 2, 6, 4);
  }
  if (d === 0) { m.set({ gloss: 0.8 }).color(GOLD, 0.4); for (const q of [-1, 1]) m.tube([[x, y - 0.5, z + q * w / 2], [x + s * 1.1, y - 0.02, z + q * w / 2]], 0.05, 4); m.set({ gloss: 0 }); }
}
/** both long side walls of a room, its ceiling, its roof and the icing round the outside.
 *  wins: round windows as [z, y, radius]; doorway: [z, kind] */
function shell(m, d, id, wins, ceil, doorway = null) {
  const r = ROOMS[id], x = r.x + E, za = r.z0 - 2 * E, zb = r.z1 + 2 * E, h = r.h;
  for (const s of [-1, 1]) {
    const a = s > 0 ? [x, za] : [-x, zb], b = s > 0 ? [x, zb] : [-x, za], uOf = (z) => (s > 0 ? z - za : zb - z);
    const holes = [...wins.map(([z, y, q]) => round(uOf(z), y, q)), ...(doorway ? [door(uOf(doorway[0]), doorway[1])] : [])];
    wall(m, d, { a, b, y1: h + 0.35, front: inside(id, h + 0.01, OUT[id]), back: skirt(id), cuts: CUTS[id], cutsBack: [1.15, 1.35], holes, glass: true });
    if (d === 2) continue;
    const out = s * (x + E);
    for (const [z, y, q] of wins) if (y < 4) flowerBox(m, d, s, out, y - q - 0.05, z, q * 1.7);
    if (doorway) { const k = DOOR[doorway[1]]; awning(m, d, s, out, k.top + k.rise + 0.25, doorway[0], k.w * 2 + 1); }
    for (let k = 0, z = r.z0 + 0.9; z < r.z1 - 0.5; z += 1.55, k++) { // little hearts and stars painted under the eaves
      if (wins.some(([wz, y, q]) => Math.abs(wz - z) < q + 0.35 && y + q > h - 1.5) || (doorway && Math.abs(doorway[0] - z) < 2.8)) continue;
      m.color(k & 1 ? C.butter : C.rose, 0.45); picture(m, [out + s * 0.012, h - 0.55, z], [0, 0, 1], [0, 1, 0], [s, 0, 0], k & 1 ? starOutline(0.24, 0.11) : heartOutline(0.22, S(d, 14, 9)));
    }
  }
  if (d < 2) { // ceiling, in squares small enough to shade softly
    const nx = S(d, 6, 3), nz = Math.max(2, Math.round((r.z1 - r.z0) / S(d, 2, 4)));
    m.color(ceil, 0.3);
    const lit = [-0.55, -0.25, 0.8]; // looks down, but is lit as if a window shone up at it
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x0 = -r.x + (2 * r.x * i) / nx, x1 = -r.x + (2 * r.x * (i + 1)) / nx, z0 = r.z0 + ((r.z1 - r.z0) * j) / nz, z1 = r.z0 + ((r.z1 - r.z0) * (j + 1)) / nz;
      face(m, [x0, h - 0.001, z0], [x1, h - 0.001, z0], [x1, h - 0.001, z1], [x0, h - 0.001, z1], lit);
    }
  }
  vault(m, d, id);
  // candy columns at the corners, and a scalloped eave
  for (const s of [-1, 1]) {
    if (d < 2) {
      const n = Math.round((r.z1 - r.z0) / S(d, 1.45, 2.8));
      for (let k = 0; k <= n; k++) m.color(k & 1 ? CREAM : mix(C.blush, W, 0.2), 0.3).ball(s * (x + E + 0.04), h + 0.14, r.z0 + ((r.z1 - r.z0) * k) / n, 0.14, 0.24, S(d, 0.5, 1), S(d, 6, 5), S(d, 4, 3));
    }
    for (const z of [r.z0 - E, r.z1 + E]) {
      m.color(CREAM, 0.3).lathe(s * (x + E), 0, z, [[0, 0.34], [0.3, 0.24], [h - 0.2, 0.2], [h + 0.1, 0.34], [h + 0.5, 0.3]], S(d, 10, 6, 4), { capB: false });
      m.set({ gloss: 1 }).color(GOLD, 0.45).ball(s * (x + E), h + 0.72, z, 0.26, 0.3, 0.26, S(d, 10, 6, 4), S(d, 7, 5, 3)).set({ gloss: 0 });
    }
  }
}

// ---------------------------------------------------------------- 1. the starry bunk room
export const BUNK = { x: 6.95, z: -19.75, low: 0.55, high: 2.35, hx: 0.85, hz: 1.6 };
export const PIT = { x: 0, z: -19.6, r: 2.6 };
export function bedroom(m, d) {
  warm(m, d); const R = ROOMS.bed;
  endAft(m, d);
  shell(m, d, 'bed', [[-22.7, 2.6, 0.95], [-16.6, 3.6, 0.95]], mix(C.lilac, C.plum, 0.35));
  if (d === 2) return;
  m.color(mix(C.lilac, W, 0.5), 0.2); floorGrid(m, d, R, 1.6);
  if (d === 1) { for (const s of [-1, 1]) for (const y of [BUNK.low, BUNK.high]) { m.color(s < 0 ? C.sky : C.peach, 0.25); m.box(s * BUNK.x, y - 0.3, BUNK.z, BUNK.hx * 2, 0.3, BUNK.hz * 2); } return; }
  m.color(mix(C.blush, W, 0.3), 0.2); rug(m, 0, 0.012, PIT.z, circle(3.7, S(d, 40, 20)));
  m.color(mix(C.lilac, C.plum, 0.12), 0.25); ringFlat(m, 0, 0.024, PIT.z, 3.25, 3.5, S(d, 40, 20));
  if (d === 0) for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; m.color(k & 1 ? C.butter : CREAM, 0.4); rug(m, Math.sin(a) * 3.0, 0.03, PIT.z + Math.cos(a) * 3.0, starOutline(0.2, 0.09)); }
  // the pillow bounce pit: a soft fat rim, and pillows to the knees
  m.color(mix(C.rose, W, 0.3), 0.2).torus(0, 0.18, PIT.z, PIT.r, 0.3, S(d, 44, 22), S(d, 8, 5), 0, TAU, 'y');
  const r = rng(77), cols = [C.butter, C.blush, C.mint, C.sky, C.lilac, C.peach, CREAM];
  for (let k = 0; k < 20; k++) {
    const a = k * 2.4, q = 0.52 * Math.sqrt(k + 0.4), x = Math.sin(a) * Math.min(2.05, q), z = PIT.z + Math.cos(a) * Math.min(2.05, q);
    pillow(m, x, 0.02 + r() * 0.1, z, 0.95, 0.34 + r() * 0.1, 0.72, cols[k % cols.length], r() * TAU, d);
  }
  // bunk beds on both sides, with a little stair up to the top
  for (const s of [-1, 1]) {
    const x = s * BUNK.x, col = s < 0 ? C.sky : C.peach;
    m.color(CREAM, 0.2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      m.cyl(x + a * (BUNK.hx - 0.06), 0, BUNK.z + b * (BUNK.hz - 0.06), 0.09, BUNK.high + 0.9, S(d, 8, 5));
      m.set({ gloss: 1 }).color(GOLD, 0.4).ball(x + a * (BUNK.hx - 0.06), BUNK.high + 1.0, BUNK.z + b * (BUNK.hz - 0.06), 0.14, 0.14, 0.14, S(d, 8, 5), 4).set({ gloss: 0 }).color(CREAM, 0.2);
    }
    for (const y of [BUNK.low, BUNK.high]) {
      m.color(mix(col, W, 0.15), 0.2); rbox(m, x, y - 0.32, BUNK.z, BUNK.hx * 2, 0.22, BUNK.hz * 2, { seg: S(d, 16, 10), bevel: 0.06 });
      m.color(CREAM, 0.25); rbox(m, x, y - 0.14, BUNK.z, BUNK.hx * 1.86, 0.17, BUNK.hz * 1.92, { seg: S(d, 16, 10), bevel: 0.07 });
      m.color(col, 0.25); rbox(m, x, y - 0.05, BUNK.z + 0.45, BUNK.hx * 1.9, 0.09, BUNK.hz * 1.15, { seg: S(d, 16, 10), bevel: 0.04 }); // quilt
      pillow(m, x, y - 0.04, BUNK.z - BUNK.hz + 0.45, 1.15, 0.26, 0.5, W, 0, d);
      if (d === 0) { m.color(GOLD, 0.5); for (let k = 0; k < 3; k++) rug(m, x - 0.45 + k * 0.45, y + 0.052, BUNK.z + 0.3 + (k & 1) * 0.6, starOutline(0.17, 0.08)); }
    }
    for (let k = 0; k < 7; k++) { // stairs
      const top = ((7 - k) * BUNK.high) / 7, z = BUNK.z + BUNK.hz + 0.14 + k * 0.28;
      m.color(k & 1 ? WOOD : mix(C.blush, W, 0.4), 0.18); m.box(s * 7.25, 0, z, 1.1, top, 0.28);
    }
    m.color(mix(col, C.plum, 0.1), 0.2).tube([[s * 6.12, BUNK.high + 0.45, BUNK.z - BUNK.hz], [s * 6.12, BUNK.high + 0.45, BUNK.z + BUNK.hz - 0.9]], 0.06, S(d, 6, 4));
    // curtains tied back at the headboard
    for (const b of [-1]) m.color(C.rose, 0.2).loft([{ p: [s * 6.15, BUNK.high + 0.85, BUNK.z + b * BUNK.hz], rx: 0.34, rz: 0.12 }, { p: [s * 6.15, BUNK.high + 0.15, BUNK.z + b * BUNK.hz], rx: 0.1, rz: 0.08 }, { p: [s * 6.15, 0.9, BUNK.z + b * BUNK.hz], rx: 0.22, rz: 0.1 }], S(d, 9, 6));
  }
  // night-light toadstools by the doors
  for (const [x, z] of [[-3.1, -23.3], [3.1, -23.3], [-5.0, -15.7], [5.0, -15.7]]) {
    m.color(CREAM, 0.3).cyl(x, 0, z, 0.14, 0.45, S(d, 8, 5), 0.1);
    m.color(C.butter, 0.85).lathe(x, 0.4, z, [[0, 0.42], [0.14, 0.38], [0.34, 0.2], [0.4, 0.02]], S(d, 14, 8), { capB: false });
  }
  // a star ceiling with a sleepy moon
  const s = rng(5);
  for (let k = 0; k < S(d, 70, 30); k++) {
    const x = (s() - 0.5) * 15, z = R.z0 + 0.4 + s() * (R.z1 - R.z0 - 0.8), q = 0.07 + s() * s() * 0.26;
    m.color(s() < 0.3 ? CREAM : C.butter, 0.95); picture(m, [x, R.h - 0.012, z], [1, 0, 0], [0, 0, 1], [0, -1, 0], starOutline(q, q * 0.45));
  }
  const moon = [];
  for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI; moon.push([-Math.cos(a) * 1.25, Math.sin(a) * 1.25]); }
  m.color(C.butter, 0.9);
  for (let k = 0; k < 12; k++) { // a crescent: strips between the outer and inner arcs
    const a = -Math.PI / 2 + (k / 12) * Math.PI, b = -Math.PI / 2 + ((k + 1) / 12) * Math.PI;
    const P = (t, f) => [3.2 - Math.cos(t) * 1.25 * f, R.h - 0.02, -17.6 + Math.sin(t) * 1.25];
    face(m, P(a, 1), P(b, 1), P(b, 0.45), P(a, 0.45), [0, -1, 0]);
  }
  for (const [x, z, y, q] of [[-3.5, -21.5, 4.2, 0.42], [2.6, -22.2, 4.6, 0.32], [-2.2, -16.8, 4.5, 0.36], [4.4, -18.6, 4.3, 0.28], [-4.6, -18.4, 4.7, 0.3]]) { // hanging mobiles
    m.color(CREAM, 0.4).tube([[x, y + q, z], [x, R.h, z]], 0.012, 3);
    m.set({ gloss: 0.7 }).color(C.butter, 0.8).extrude(starOutline(q, q * 0.48), 0.12, x, y, z).set({ gloss: 0 });
  }
  fairyString(m, [-7.9, 4.9, R.z0 + 0.1], [7.9, 4.9, R.z0 + 0.1], 0.35, 30, d, [GLOW, C.blush, C.sky]);
  bunting(m, [-7.9, 5.0, R.z1 - 0.1], [7.9, 5.0, R.z1 - 0.1], 0.3, 22, d);
}

// ---------------------------------------------------------------- 2. the cake galley
export const TABLE = { x: 0, z: -10.85, r: 1.35, y: 0.82 };
export const OVEN = { x: -7.35, z: -12.4 }, BOWL = { x: 7.05, z: -10.6, y: 1.05 };
export const STOOLS = [36, 108, 180, 252, 324].map((a) => [Math.sin((a * Math.PI) / 180) * 2.35, TABLE.z + Math.cos((a * Math.PI) / 180) * 2.35]);
export function galley(m, d) {
  warm(m, d); const R = ROOMS.galley;
  cross(m, d, -14.85, 'bed', 'galley');
  shell(m, d, 'galley', [[-10.85, 2.95, 1.2]], mix(C.butter, W, 0.45));
  if (d === 2) return;
  if (d === 1) {
    m.color(CREAM, 0.2); floorGrid(m, d, R, 2);
    for (const s of [-1, 1]) { m.color(mix(C.mint, W, 0.15), 0.2); m.box(s * 7.4, 0, -10.73, 1.2, 1.04, 5.9); }
    m.color(mix(C.blush, W, 0.45), 0.25).cyl(0, 0, TABLE.z, TABLE.r, TABLE.y, 10);
    return;
  }
  const nx = S(d, 16, 6), nz = S(d, 8, 3); // checked tiles
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    m.color((i + j) & 1 ? mix(C.mint, W, 0.35) : CREAM, 0.2);
    flatQuad(m, -8.15 + (16.3 * i) / nx, R.z0 - E + ((R.z1 - R.z0 + WALL) * j) / nz, -8.15 + (16.3 * (i + 1)) / nx, R.z0 - E + ((R.z1 - R.z0 + WALL) * (j + 1)) / nz, 0);
  }
  // counters with little round-knobbed cupboards
  for (const s of [-1, 1]) {
    const x = s * 7.4;
    for (let k = 0; k < 4; k++) {
      const z = -13.0 + k * 1.45 + 0.1;
      m.color(k & 1 ? mix(C.mint, W, 0.15) : mix(C.blush, W, 0.2), 0.2); rbox(m, x, 0, z, 1.15, 0.92, 1.42, { seg: S(d, 16, 8), bevel: 0.06 });
      if (d === 0) { m.set({ gloss: 1 }).color(GOLD, 0.35); m.ball(x - s * 0.6, 0.55, z, 0.07, 0.07, 0.07, 8, 5); m.set({ gloss: 0 }); m.color(CREAM, 0.25); picture(m, [x - s * 0.585, 0.35, z], [0, 0, 1], [0, 1, 0], [-s, 0, 0], heartOutline(0.16, 14)); }
    }
    m.set({ gloss: 0.6 }).color(CREAM, 0.25); rbox(m, x, 0.9, -10.73, 1.28, 0.14, 5.95, { seg: S(d, 20, 10), bevel: 0.05 }); m.set({ gloss: 0 });
    for (const z of [-13.0, -8.4]) { // shelves of jars
      for (const y of [2.1, 3.1]) {
        m.color(WOOD, 0.2); m.box(s * 7.72, y, z, 0.55, 0.09, 1.5);
        for (let k = 0; k < 3; k++) {
          const q = z - 0.48 + k * 0.48;
          m.set({ gloss: 0.8 }).color(RAINBOW[(k * 2 + (y > 3 ? 1 : 0)) % 6], 0.3).lathe(s * 7.72, y + 0.09, q, [[0, 0.12], [0.06, 0.17], [0.34, 0.16], [0.4, 0.1]], S(d, 10, 6), { capB: false });
          m.color(CREAM, 0.25).cyl(s * 7.72, y + 0.48, q, 0.11, 0.07, S(d, 10, 6)); m.set({ gloss: 0 });
        }
      }
    }
  }
  // the oven, with its warm window (the glow inside is the game's)
  m.color(mix(C.rose, W, 0.2), 0.2); rbox(m, OVEN.x - 0.02, 0, OVEN.z, 1.24, 1.02, 1.5, { seg: S(d, 16, 8), bevel: 0.08 });
  m.color(mix(C.plum, C.rose, 0.3), 0.3); picture(m, [OVEN.x + 0.62, 0.5, OVEN.z], [0, 0, 1], [0, 1, 0], [1, 0, 0], circle(1, S(d, 18, 10), 0.5, 0.3));
  m.set({ gloss: 1 }).color(GOLD, 0.4).tube([[OVEN.x + 0.66, 0.88, OVEN.z - 0.5], [OVEN.x + 0.66, 0.88, OVEN.z + 0.5]], 0.05, S(d, 6, 4));
  if (d === 0) for (const q of [-0.45, 0, 0.45]) m.ball(OVEN.x + 0.63, 1.0, OVEN.z + q, 0.07, 0.07, 0.07, 7, 4);
  m.set({ gloss: 0 });
  for (const q of [-0.35, 0.35]) m.color(mix(C.plum, W, 0.3), 0.2).torus(OVEN.x, 1.06, OVEN.z + q, 0.24, 0.045, S(d, 16, 8), 4, 0, TAU, 'y');
  m.color(C.sky, 0.3).ball(OVEN.x, 1.27, OVEN.z - 0.35, 0.3, 0.24, 0.3, S(d, 14, 8), S(d, 9, 5)); // a kettle
  m.tube([[OVEN.x + 0.24, 1.25, OVEN.z - 0.35], [OVEN.x + 0.46, 1.42, OVEN.z - 0.35]], 0.06, 5);
  m.torus(OVEN.x, 1.45, OVEN.z - 0.35, 0.19, 0.04, 10, 4, 0, Math.PI, 'z');
  // a sink with a swan-necked tap
  m.set({ gloss: 1 }).color(pale(C.sky, 0.4), 0.3).lathe(-7.4, 0.98, -9.3, [[0.02, 0.45], [0.09, 0.42], [0.07, 0.05]], S(d, 18, 10), { capB: false });
  m.color(GOLD, 0.4).tube([[-7.75, 1.02, -9.3], [-7.75, 1.5, -9.3], [-7.55, 1.62, -9.3], [-7.4, 1.45, -9.3]], 0.05, S(d, 7, 4)); m.set({ gloss: 0 });
  // the mixing bowl (the spoon in it is the game's)
  m.set({ gloss: 0.8 }).color(mix(C.mint, C.sky, 0.3), 0.3).lathe(BOWL.x, BOWL.y - 0.02, BOWL.z, [[0, 0.22], [0.05, 0.3], [0.3, 0.45], [0.36, 0.46], [0.35, 0.4], [0.24, 0.35]], S(d, 20, 10), { capB: false, open: true });
  m.set({ gloss: 0 }).color(C.butter, 0.35).lathe(BOWL.x, BOWL.y, BOWL.z, [[0.2, 0.34], [0.24, 0.02]], S(d, 18, 10), { capA: false });
  m.color(CREAM, 0.3); picture(m, [BOWL.x - 0.45, BOWL.y + 0.16, BOWL.z], [0, 0, 1], [0, 1, 0], [-1, 0, 0], heartOutline(0.11, 12));
  // fruit, cupcakes and a tall cold cupboard on the other side
  m.color(mix(C.sky, W, 0.35), 0.2); rbox(m, 7.4, 0, -13.85, 1.15, 2.6, 0.95, { seg: S(d, 16, 8), bevel: 0.2 });
  m.set({ gloss: 1 }).color(GOLD, 0.35).tube([[6.8, 1.1, -13.5], [6.8, 1.9, -13.5]], 0.05, 5); m.set({ gloss: 0 });
  m.color(C.rose, 0.3); picture(m, [6.81, 2.15, -13.85], [0, 0, 1], [0, 1, 0], [-1, 0, 0], heartOutline(0.22, 14));
  m.color(CREAM, 0.3).lathe(7.4, 1.04, -8.6, [[0, 0.22], [0.2, 0.1], [0.26, 0.46], [0.29, 0.44]], S(d, 16, 9), { capB: false });
  if (d === 0) for (let k = 0; k < 7; k++) { const a = k * 2.4, q = k ? 0.22 : 0; m.color([C.rose, C.butter, C.peach, LEAF][k % 4], 0.25).ball(7.4 + Math.sin(a) * q, 1.42 + (k ? 0 : 0.13), -8.6 + Math.cos(a) * q, 0.14, 0.14, 0.14, 9, 6); }
  for (let k = 0; k < 3; k++) { const z = -9.6 + k * 0.42; m.color(C.peach, 0.2).cyl(7.55, 1.04, z, 0.1, 0.14, S(d, 8, 5), 0.14); m.color(RAINBOW[k * 2], 0.3).ball(7.55, 1.24, z, 0.16, 0.13, 0.16, S(d, 9, 6), 5); }
  // the round table with a scalloped cloth, and five stools
  m.color(WOOD2, 0.2).lathe(0, 0, TABLE.z, [[0, 0.7], [0.1, 0.55], [0.2, 0.2], [TABLE.y - 0.1, 0.18]], S(d, 16, 9), { capB: false });
  m.color(mix(C.blush, W, 0.45), 0.25).lathe(0, TABLE.y - 0.3, TABLE.z, [[0, TABLE.r + 0.06], [0.27, TABLE.r], [0.3, TABLE.r - 0.06], [0.305, 0.02]], S(d, 36, 20), { capB: false, open: true });
  if (d === 0) scallops(m, 0, 0, 0, 0, W, W, d);
  for (let k = 0; k < S(d, 26, 12); k++) { const a = (k / S(d, 26, 12)) * TAU; m.color(k & 1 ? CREAM : C.blush, 0.25).ball(Math.sin(a) * (TABLE.r + 0.04), TABLE.y - 0.3, TABLE.z + Math.cos(a) * (TABLE.r + 0.04), S(d, 0.15, 0.3), 0.1, S(d, 0.15, 0.3), 7, 4); }
  STOOLS.forEach(([x, z], k) => {
    m.color(CREAM, 0.2).cyl(x, 0, z, 0.1, 0.32, S(d, 8, 5), 0.08);
    cushion(m, x, 0.3, z, 0.38, 0.18, RAINBOW[k], d);
  });
  // lamp over the table and copper-bright pans on a rail
  m.color(GOLD, 0.3).tube([[0, R.h, TABLE.z], [0, 4.55, TABLE.z]], 0.025, 4);
  m.color(C.rose, 0.3).lathe(0, 4.1, TABLE.z, [[0, 0.95], [0.12, 0.8], [0.42, 0.35], [0.5, 0.05]], S(d, 24, 12), { capB: false, open: true });
  m.color(GLOW, 1).ball(0, 4.14, TABLE.z, 0.34, 0.2, 0.34, S(d, 12, 8), 6);
  if (d === 0) for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; m.color(CREAM, 0.6).ball(Math.sin(a) * 0.93, 4.09, TABLE.z + Math.cos(a) * 0.93, 0.08, 0.08, 0.08, 6, 4); }
  m.set({ gloss: 0.8 }).color(GOLD, 0.3).tube([[-7.6, 4.55, -13.6], [-7.6, 4.55, -12.2]], 0.04, 4);
  for (let k = 0; k < 3; k++) { const z = -13.4 + k * 0.55; m.color([C.peach, C.rose, C.gold][k], 0.3); picture(m, [-7.55, 3.95 - k * 0.04, z], [0, 0, 1], [0, 1, 0], [1, 0, 0], circle(0.3 - k * 0.03, S(d, 14, 8))); m.tube([[-7.57, 4.2, z], [-7.57, 4.55, z]], 0.03, 3); }
  m.set({ gloss: 0 });
  bunting(m, [-7.9, 4.95, -14.6], [7.9, 4.95, -14.6], 0.35, 24, d);
  bunting(m, [-7.9, 4.95, -7.1], [7.9, 4.95, -7.1], 0.35, 24, d);
}

// ---------------------------------------------------------------- 3. the grand hall
export const BALCONY = { y: 4.2, z0: -6.7, z1: -3.9 };
export const STAIR = { cx: 2.6, cz: -3.9, r: 3.9, w: 1.8, n: 15 };
export const MOSAIC = { x: 0, z: 1.2, r: 3.7 };
/** seven tiles of the map: the home island in the middle and the six far isles round it, in ship space */
export const TILES = [[0, 0, 0], ...[0, 1, 2, 3, 4, 5].map((k) => [k + 1, Math.sin((k * TAU) / 6) * 2.45, Math.cos((k * TAU) / 6) * 2.45])].map(([k, x, z]) => ({ k, x: MOSAIC.x + x, z: MOSAIC.z + z, r: k ? 0.78 : 1.05 }));
export const TILE_COL = [LEAF, C.rose, C.mint, C.lilac, C.sky, C.butter, C.peach];
const stairAt = (s, k, radius) => { const a = ((k + 0.5) / STAIR.n) * (Math.PI / 2); return [s * (STAIR.cx + radius * Math.sin(a)), STAIR.cz + radius * Math.cos(a), a]; };
const stairEdge = (s, q, radius, y) => { const a = q * (Math.PI / 2); return [s * (STAIR.cx + radius * Math.sin(a)), y, STAIR.cz + radius * Math.cos(a)]; };
export const SOFAS = [
  { x: -6.25, z: -6.05, face: 1, col: C.sky }, { x: 6.25, z: -6.05, face: 1, col: C.lilac },
  { x: -5.6, z: 5.2, face: -1, col: C.peach }, { x: 5.6, z: 5.2, face: -1, col: C.mint },
];
function sofa(m, d, s) {
  const back = s.z - s.face * 0.38, c = s.col;
  m.color(mix(c, C.plum, 0.08), 0.2); rbox(m, s.x, 0.08, s.z, 2.6, 0.36, 1.0, { seg: S(d, 20, 10), bevel: 0.1 });
  for (const q of [-1, 1]) { cushion(m, s.x + q * 0.58, 0.4, s.z + s.face * 0.04, 0.54, 0.22, mix(c, W, 0.18), d, false); }
  m.color(c, 0.2).loft([{ p: [s.x - 1.2, 0.85, back], rx: 0.2, rz: 0.46 }, { p: [s.x, 0.95, back], rx: 0.22, rz: 0.56 }, { p: [s.x + 1.2, 0.85, back], rx: 0.2, rz: 0.46 }], S(d, 14, 8));
  for (const q of [-1, 1]) m.color(mix(c, W, 0.1), 0.2).tube([[s.x + q * 1.38, 0.62, s.z - 0.48], [s.x + q * 1.38, 0.62, s.z + 0.48]], 0.25, S(d, 12, 7));
  pillow(m, s.x - 0.75, 0.6, back + s.face * 0.24, 0.55, 0.5, 0.2, C.butter, 0.25, d);
  pillow(m, s.x + 0.75, 0.6, back + s.face * 0.24, 0.55, 0.5, 0.2, C.blush, -0.25, d);
  m.set({ gloss: 0.8 }).color(GOLD, 0.35); for (const a of [-1, 1]) for (const b of [-1, 1]) m.ball(s.x + a * 1.15, 0.08, s.z + b * 0.38, 0.1, 0.1, 0.1, 6, 4); m.set({ gloss: 0 });
}
export function hall(m, d) {
  warm(m, d); const R = ROOMS.hall;
  cross(m, d, -6.85, 'galley', 'hall');
  shell(m, d, 'hall', [[-5.2, 2.2, 1.05], [-1.2, 6.0, 1.2], [SIDE_DOORS.hall, 6.35, 1.1]], mix(C.blush, W, 0.55), [SIDE_DOORS.hall, 'side']);
  if (d === 2) return;
  m.color(mix(CREAM, C.peach, 0.16), 0.2); floorGrid(m, d, R, 2);
  if (d === 1) { // through a window from far off: the gallery, the map and the sofas are enough
    m.color(mix(C.rose, W, 0.5), 0.3); m.box(0, BALCONY.y - 0.3, (BALCONY.z0 + BALCONY.z1) / 2, 16, 0.3, BALCONY.z1 - BALCONY.z0);
    m.color(C.sky, 0.3); rug(m, MOSAIC.x, 0.02, MOSAIC.z, circle(MOSAIC.r, 10));
    for (const q of SOFAS) { m.color(q.col, 0.3); m.box(q.x, 0, q.z, 2.6, 0.9, 0.9); }
    return;
  }
  m.color(mix(C.rose, W, 0.45), 0.2); ringFlat(m, MOSAIC.x, 0.012, MOSAIC.z, MOSAIC.r + 0.35, MOSAIC.r + 0.9, S(d, 56, 28));
  if (d === 0) for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; m.color(k & 1 ? GOLD : CREAM, 0.4); rug(m, MOSAIC.x + Math.sin(a) * (MOSAIC.r + 0.62), 0.024, MOSAIC.z + Math.cos(a) * (MOSAIC.r + 0.62), k & 1 ? starOutline(0.17, 0.08) : heartOutline(0.15, 12)); }
  // the map mosaic: a blue sea, golden causeways and seven isles
  m.set({ gloss: 0.4 }).color(mix(C.sky, W, 0.15), 0.25); rug(m, MOSAIC.x, 0.02, MOSAIC.z, circle(MOSAIC.r, S(d, 48, 24)));
  m.color(GOLD, 0.45).torus(MOSAIC.x, 0.02, MOSAIC.z, MOSAIC.r + 0.06, 0.07, S(d, 56, 28), 4, 0, TAU, 'y');
  if (d === 0) for (let k = 0; k < 16; k++) { const a = k * 2.4, q = 1.5 + (k % 4) * 0.55; m.color(W, 0.35); rug(m, MOSAIC.x + Math.sin(a) * q, 0.028, MOSAIC.z + Math.cos(a) * q, [[-0.22, 0], [0, -0.04], [0.22, 0], [0, 0.04]]); }
  for (const t of TILES) {
    if (t.k) { const dx = t.x - MOSAIC.x, dz = t.z - MOSAIC.z, l = Math.hypot(dx, dz); m.color(GOLD, 0.45); face(m, [MOSAIC.x - dz / l * 0.09, 0.033, MOSAIC.z + dx / l * 0.09], [t.x - dz / l * 0.09, 0.033, t.z + dx / l * 0.09], [t.x + dz / l * 0.09, 0.033, t.z - dx / l * 0.09], [MOSAIC.x + dz / l * 0.09, 0.033, MOSAIC.z - dx / l * 0.09], [0, 1, 0]); }
    m.color(CREAM, 0.35); rug(m, t.x, 0.044, t.z, circle(t.r, S(d, 30, 16)));
    m.color(TILE_COL[t.k], 0.35); rug(m, t.x, 0.056, t.z, circle(t.r * 0.82, S(d, 30, 16)));
  }
  const at = (k) => [TILES[k].x, TILES[k].z], icon = (k, col, pts, y = 0.07) => { const [x, z] = at(k); m.color(col, 0.45); rug(m, x, y, z, pts); };
  // home: a little fountain flower and four trees; then a cupcake, a leaf, a moon, a shell, a wheel and a fern
  icon(0, C.blush, starOutline(0.55, 0.36, 8)); icon(0, C.butter, circle(0.22, 12), 0.082);
  if (d === 0) for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.5, [x, z] = at(0); m.color(k & 1 ? C.rose : C.lilac, 0.35); rug(m, x + Math.sin(a) * 0.66, 0.083, z + Math.cos(a) * 0.66, circle(0.11, 9)); }
  icon(1, CREAM, heartOutline(0.42, 16)); icon(2, CREAM, circle(1, 14, 0.24, 0.48)); icon(3, CREAM, circle(0.42, 18)); icon(3, TILE_COL[3], circle(0.34, 18, 1, 1, 0.19, 0.12), 0.082);
  icon(4, CREAM, starOutline(0.46, 0.3, 7)); icon(5, CREAM, starOutline(0.5, 0.12, 8)); icon(6, CREAM, starOutline(0.46, 0.2, 3));
  m.set({ gloss: 0 });
  // the balcony: a slab on candy columns, reached by two sweeping stairs
  const bz = (BALCONY.z0 + BALCONY.z1) / 2;
  m.color(mix(C.rose, W, 0.5), 0.2); m.box(0, BALCONY.y - 0.3, bz - 0.02, 16, 0.3, BALCONY.z1 - BALCONY.z0 - 0.04);
  m.color(CREAM, 0.25); face(m, [-8, BALCONY.y - 0.31, BALCONY.z0], [8, BALCONY.y - 0.31, BALCONY.z0], [8, BALCONY.y - 0.31, BALCONY.z1], [-8, BALCONY.y - 0.31, BALCONY.z1], [0, -1, 0]);
  m.color(mix(C.lilac, W, 0.35), 0.25); flatQuad(m, -7.9, BALCONY.z0 + 0.5, 7.9, BALCONY.z1 - 0.45, BALCONY.y + 0.012);
  m.set({ gloss: 0.8 }).color(GOLD, 0.4).tube([[-8, BALCONY.y - 0.04, BALCONY.z1], [8, BALCONY.y - 0.04, BALCONY.z1]], 0.1, S(d, 7, 4)); m.set({ gloss: 0 });
  const nsc = S(d, 30, 14);
  for (let k = 0; k < nsc; k++) { const x = -7.8 + (15.6 * (k + 0.5)) / nsc; m.color(k & 1 ? CREAM : C.blush, 0.3); picture(m, [x, BALCONY.y - 0.3, BALCONY.z1 + 0.012], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[-7.8 / nsc, 0], [-5 / nsc, -0.25], [0, -0.34], [5 / nsc, -0.25], [7.8 / nsc, 0]]); }
  for (const x of [-2.45, 2.45]) {
    m.color(CREAM, 0.25).lathe(x, 0, BALCONY.z1 - 0.15, [[0, 0.3], [0.2, 0.2], [BALCONY.y - 0.7, 0.16], [BALCONY.y - 0.45, 0.3], [BALCONY.y - 0.3, 0.3]], S(d, 14, 8), { capB: false });
    if (d === 0) for (let k = 0; k < 9; k++) m.color(C.rose, 0.3).ball(x + Math.sin(k * 1.7) * 0.18, 0.5 + k * 0.36, BALCONY.z1 - 0.15 + Math.cos(k * 1.7) * 0.18, 0.07, 0.07, 0.07, 6, 4);
  }
  const rail = (ax, az, bx, bz2, y) => {
    const L = Math.hypot(bx - ax, bz2 - az), n = Math.max(1, Math.round(L / S(d, 1.0, 1.8)));
    for (let k = 0; k <= n; k++) { const x = lerp(ax, bx, k / n), z = lerp(az, bz2, k / n); m.color(CREAM, 0.25).lathe(x, y, z, [[0, 0.07], [0.2, 0.11], [0.45, 0.05], [0.78, 0.08]], S(d, 8, 5), { capB: false }); }
    m.set({ gloss: 0.9 }).color(GOLD, 0.35).tube([[ax, y + 0.85, az], [bx, y + 0.85, bz2]], 0.085, S(d, 7, 4)); m.set({ gloss: 0 });
  };
  rail(-5.55, BALCONY.z1 - 0.1, 5.55, BALCONY.z1 - 0.1, BALCONY.y);
  for (const s of [-1, 1]) rail(s * 7.45, BALCONY.z1 - 0.1, s * 7.95, BALCONY.z1 - 0.1, BALCONY.y);
  for (const s of [-1, 1]) {
    const ri = STAIR.r - STAIR.w / 2, ro = STAIR.r + STAIR.w / 2, rise = BALCONY.y / STAIR.n;
    for (let k = 0; k < STAIR.n; k++) {
      const y = (k + 1) * rise, q0 = k / STAIR.n, q1 = (k + 1) / STAIR.n;
      const a = stairEdge(s, q0, ri, y), b = stairEdge(s, q0, ro, y), c = stairEdge(s, q1, ro, y), e = stairEdge(s, q1, ri, y);
      m.color(k & 1 ? mix(C.blush, W, 0.55) : CREAM, 0.22); face(m, a, b, c, e, [0, 1, 0]);
      const mid = (q0 + q1) / 2 * (Math.PI / 2), back = [-s * Math.cos(mid), 0, Math.sin(mid)];
      m.color(mix(C.rose, W, 0.5), 0.2); face(m, [a[0], y - rise, a[2]], [b[0], y - rise, b[2]], b, a, back);
      for (const [p, q, sign] of [[a, e, -1], [b, c, 1]]) { // the two sides, filled to the floor
        m.color(mix(C.lilac, W, 0.45), 0.2);
        face(m, [p[0], 0, p[2]], [q[0], 0, q[2]], q, p, [sign * s * Math.sin(mid), 0, sign * Math.cos(mid)]);
      }
      // a rose carpet up the middle
      const c0 = stairEdge(s, q0, STAIR.r - 0.45, y + 0.012), c1 = stairEdge(s, q0, STAIR.r + 0.45, y + 0.012), c2 = stairEdge(s, q1, STAIR.r + 0.45, y + 0.012), c3 = stairEdge(s, q1, STAIR.r - 0.45, y + 0.012);
      m.color(C.rose, 0.25); face(m, c0, c1, c2, c3, [0, 1, 0]);
    }
    for (const radius of [ri - 0.02, ro + 0.02]) {
      const line = [];
      for (let k = 2; k <= STAIR.n; k += S(d, 1, 2)) {
        const y = k * rise, p = stairEdge(s, (k - 0.5) / STAIR.n, radius, y);
        line.push([p[0], y + 0.85, p[2]]);
        m.color(CREAM, 0.25).lathe(p[0], y - 0.02, p[2], [[0, 0.06], [0.25, 0.1], [0.5, 0.045], [0.85, 0.06]], S(d, 7, 4), { capB: false });
      }
      const top = stairEdge(s, 1, radius, BALCONY.y); line.push([top[0], BALCONY.y + 0.85, top[2]]);
      m.set({ gloss: 0.9 }).color(GOLD, 0.35).tube(line, 0.09, S(d, 7, 4));
      m.ball(line[0][0], line[0][1] + 0.08, line[0][2], 0.18, 0.18, 0.18, S(d, 10, 6), S(d, 7, 4)); m.set({ gloss: 0 });
    }
  }
  SOFAS.forEach((q) => sofa(m, d, q));
  for (const [x, z, c] of [[-7.35, -5.9, C.mint], [7.35, -5.9, C.butter], [-7.4, 5.4, C.sky], [7.4, 5.4, C.peach]]) planter(m, x, 0, z, 0.95, c, d);
  // banners with the four friends' signs hang from the balcony
  [[heartOutline(0.3, 16), C.rose], [starOutline(0.36, 0.17), C.gold], [circle(0.3, 18), C.lilac], [starOutline(0.36, 0.24, 4), C.mint]].forEach(([pts, col], k) => {
    const x = [-4.6, -3.45, 3.45, 4.6][k], y = BALCONY.y - 0.38, z = BALCONY.z1 + 0.05;
    m.color(col, 0.3); picture(m, [x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], [[-0.45, 0], [-0.45, -1.35], [0, -1.05], [0.45, -1.35], [0.45, 0]]);
    m.color(CREAM, 0.45); picture(m, [x, y - 0.55, z + 0.014], [1, 0, 0], [0, 1, 0], [0, 0, 1], pts);
  });
  // a great clock of flowers and two portraits of the sky on the balcony wall
  for (const [x, c] of [[-4.4, C.sky], [4.4, C.peach]]) {
    const z = BALCONY.z0 + 0.04;
    m.set({ gloss: 0.8 }).color(GOLD, 0.35).torus(x, 6.2, z, 0.95, 0.12, S(d, 30, 16), S(d, 7, 4)); m.set({ gloss: 0 });
    m.color(c, 0.35); picture(m, [x, 6.2, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], circle(0.92, S(d, 30, 16)));
    m.color(CREAM, 0.5); picture(m, [x - 0.2, 6.05, z + 0.012], [1, 0, 0], [0, 1, 0], [0, 0, 1], circle(1, 14, 0.42, 0.18));
    picture(m, [x + 0.12, 6.16, z + 0.016], [1, 0, 0], [0, 1, 0], [0, 0, 1], circle(0.24, 14));
    m.color(C.butter, 0.7); picture(m, [x + 0.42, 6.55, z + 0.02], [1, 0, 0], [0, 1, 0], [0, 0, 1], starOutline(0.18, 0.08));
  }
  // the chandelier's chain (the chandelier itself turns: the game draws it)
  m.set({ gloss: 1 }).color(GOLD, 0.4);
  m.lathe(0, R.h - 0.25, MOSAIC.z, [[0, 0.2], [0.14, 0.6], [0.24, 0.65]], S(d, 16, 9), { capB: false });
  m.tube([[0, R.h - 0.2, MOSAIC.z], [0, R.h - 1.5, MOSAIC.z]], 0.045, 5); m.set({ gloss: 0 });
  fairyString(m, [-7.9, 7.6, -6.55], [0, 7.95, MOSAIC.z], 0.6, 18, d, [GLOW, C.blush]);
  fairyString(m, [7.9, 7.6, -6.55], [0, 7.95, MOSAIC.z], 0.6, 18, d, [GLOW, C.blush]);
  fairyString(m, [-7.9, 7.6, 5.85], [0, 7.95, MOSAIC.z], 0.6, 16, d, [GLOW, C.sky]);
  fairyString(m, [7.9, 7.6, 5.85], [0, 7.95, MOSAIC.z], 0.6, 16, d, [GLOW, C.sky]);
}

// ---------------------------------------------------------------- 4. the game room
export function gameRoom(m, d) {
  warm(m, d); const R = ROOMS.game, mz = (R.z0 + R.z1) / 2;
  cross(m, d, 6.15, 'hall', 'game');
  shell(m, d, 'game', [[mz, 3.45, 2.05], [8.25, 2.9, 0.8], [16.35, 2.9, 0.8]], mix(C.lilac, C.plum, 0.2));
  if (d === 2) return;
  // the floor: rings and a great star, all flat, so it is clear for play
  m.color(mix(C.lilac, W, 0.18), 0.22); floorGrid(m, d, R, 2);
  const n = S(d, 64, 32);
  m.color(mix(C.blush, W, 0.3), 0.25); ringFlat(m, 0, 0.012, mz, 4.55, 5.0, n);
  m.color(GOLD, 0.45); ringFlat(m, 0, 0.024, mz, 4.45, 4.55, n); ringFlat(m, 0, 0.024, mz, 5.0, 5.1, n);
  m.color(mix(C.sky, W, 0.3), 0.28); rug(m, 0, 0.016, mz, starOutline(4.4, 2.3, 8));
  m.color(mix(C.rose, W, 0.35), 0.28); rug(m, 0, 0.03, mz, starOutline(3.0, 1.55, 8).map(([x, y]) => [x * Math.cos(Math.PI / 8) - y * Math.sin(Math.PI / 8), x * Math.sin(Math.PI / 8) + y * Math.cos(Math.PI / 8)]));
  m.color(CREAM, 0.35); rug(m, 0, 0.044, mz, circle(1.45, n >> 1));
  m.color(GOLD, 0.55); rug(m, 0, 0.056, mz, starOutline(1.15, 0.55));
  if (d === 0) for (const [x, z] of [[-5.9, mz - 4.2], [5.9, mz - 4.2], [-5.9, mz + 4.2], [5.9, mz + 4.2], [-6.2, mz], [6.2, mz]]) { m.color(C.butter, 0.5); rug(m, x, 0.018, z, starOutline(0.55, 0.26)); m.color(CREAM, 0.4); rug(m, x + 0.62, 0.02, z + 0.45, starOutline(0.2, 0.09)); }
  if (d === 1) { for (const s of [-1, 1]) { m.color(s < 0 ? C.rose : C.sky, 0.25); m.box(s * 7.55, 0, mz, 0.8, 0.5, 11.2); } return; }
  // plump floor cushions all along the side walls, with taller back cushions behind
  for (const s of [-1, 1]) {
    const col = [C.rose, C.butter, C.mint, C.sky, C.lilac, C.peach];
    for (let k = 0; k < 10; k++) {
      const z = R.z0 + 0.85 + k * 1.15;
      cushion(m, s * 7.47, 0, z, 0.46, 0.34, col[(k + (s > 0 ? 3 : 0)) % 6], d);
      pillow(m, s * 7.82, 0.28, z, 0.92, 0.72, 0.3, pale(col[(k + (s > 0 ? 5 : 2)) % 6], 0.2), Math.PI / 2, d);
    }
  }
  for (const [a, z] of [[1, R.z0 + 0.45], [1, R.z1 - 0.45]]) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cushion(m, s * (4.9 + k * 1.0), 0, z, 0.42 * a, 0.3, RAINBOW[(k * 2 + (s > 0 ? 1 : 0)) % 6], d);
  // balloon bouquets in the four corners
  for (const [x, z] of [[-7.4, R.z0 + 0.55], [7.4, R.z0 + 0.55], [-7.4, R.z1 - 0.55], [7.4, R.z1 - 0.55]]) {
    m.set({ gloss: 1 }).color(GOLD, 0.35).lathe(x, 0, z, [[0, 0.34], [0.16, 0.26], [0.2, 0.05]], S(d, 12, 7));
    for (let k = 0; k < 4; k++) {
      const a = k * 2.4, q = k ? 0.34 : 0, bx = x + Math.sin(a) * q, bz = z + Math.cos(a) * q, by = 3.3 + (k ? (k % 3) * 0.3 : 0.95);
      if (d === 0) m.color(CREAM, 0.3).tube([[x, 0.2, z], [bx, by - 0.45, bz]], 0.014, 3);
      m.color(RAINBOW[(k + (x > 0 ? 2 : 0) + (z > mz ? 1 : 0)) % 6], 0.3).ball(bx, by, bz, 0.36, 0.44, 0.36, S(d, 10, 7), S(d, 7, 5));
    }
    m.set({ gloss: 0 });
  }
  // gold frames round the great windows, with a bow on top
  for (const s of [-1, 1]) {
    const x = s * (R.x - 0.04);
    m.set({ gloss: 0.9 }).color(GOLD, 0.4).torus(x, 3.45, mz, 2.32, 0.13, S(d, 44, 22), S(d, 8, 4), 0, TAU, 'x'); m.set({ gloss: 0 });
    for (let k = 0; k < S(d, 16, 8); k++) { const a = (k / S(d, 16, 8)) * TAU; m.color(k & 1 ? C.blush : C.butter, 0.6).ball(x, 3.45 + Math.sin(a) * 2.32, mz + Math.cos(a) * 2.32, 0.17, 0.17, 0.17, S(d, 8, 5), 4); }
    m.push(x, 5.92, mz, s > 0 ? -Math.PI / 2 : Math.PI / 2); bowShape(m, 0, 0, 0, 0.75, C.rose, d); m.pop();
    // a picture story on the wall: hearts and stars either side of the window
    for (const [dz, dy, q, c, h] of [[-4.0, 4.7, 0.55, C.gold, 0], [-3.3, 5.6, 0.3, CREAM, 0], [4.0, 4.7, 0.5, C.rose, 1], [3.3, 5.65, 0.3, C.butter, 0], [-5.0, 5.9, 0.22, C.butter, 0], [5.0, 5.9, 0.24, CREAM, 1]]) {
      m.color(c, 0.55); picture(m, [s * (R.x - 0.012), dy, mz + dz], [0, 0, 1], [0, 1, 0], [-s, 0, 0], h ? heartOutline(q, S(d, 18, 10)) : starOutline(q, q * 0.47));
    }
  }
  // velvet curtains tied back beside the great windows, under a scalloped pelmet
  for (const s of [-1, 1]) {
    const x = s * (R.x - 0.3);
    for (const q of [-1, 1]) {
      const z = mz + q * 2.75;
      m.color(C.rose, 0.4).loft([
        { p: [x, 0.15, z + q * 0.25], rx: 0.2, rz: 0.55 }, { p: [x, 1.7, z + q * 0.3], rx: 0.14, rz: 0.2 },
        { p: [x, 3.2, z], rx: 0.2, rz: 0.55 }, { p: [x, 5.7, z - q * 0.2], rx: 0.2, rz: 0.75 },
      ], S(d, 16, 8), { wave: (_, th) => [1 + 0.16 * Math.cos(th * 7)] });
      m.set({ gloss: 1 }).color(GOLD, 0.55).torus(x, 1.7, z + q * 0.3, 0.25, 0.08, S(d, 14, 8), 4, 0, TAU, 'y');
      if (d === 0) m.ball(x - s * 0.22, 1.45, z + q * 0.3, 0.1, 0.18, 0.1, 6, 5);
      m.set({ gloss: 0 });
    }
    for (let k = 0; k < 7; k++) { // the pelmet
      const z = mz - 3 + k;
      m.color(k & 1 ? C.butter : C.rose, 0.45); picture(m, [s * (R.x - 0.52), 5.85, z], [0, 0, 1], [0, 1, 0], [-s, 0, 0], [[-0.5, 0.25], [-0.42, -0.2], [0, -0.42], [0.42, -0.2], [0.5, 0.25]]);
    }
    m.set({ gloss: 0.9 }).color(GOLD, 0.5).tube([[s * (R.x - 0.5), 6.12, mz - 3.6], [s * (R.x - 0.5), 6.12, mz + 3.6]], 0.11, S(d, 7, 4));
    for (const q of [-3.6, 3.6]) m.ball(s * (R.x - 0.5), 6.12, mz + q, 0.22, 0.22, 0.22, S(d, 10, 6), S(d, 7, 4));
    m.set({ gloss: 0 });
    // gilded half columns divide the walls
    for (const z of [mz - 5.0, mz + 5.0]) {
      m.color(CREAM, 0.45).lathe(s * (R.x - 0.06), 0, z, [[0, 0.34], [0.25, 0.3], [0.4, 0.19], [5.6, 0.16], [5.85, 0.3], [6.05, 0.34]], S(d, 12, 7), { capB: false });
      m.set({ gloss: 1 }).color(GOLD, 0.55);
      for (const y of [0.4, 5.6]) m.torus(s * (R.x - 0.06), y, z, 0.2, 0.05, S(d, 14, 8), 4, 0, TAU, 'y');
      m.set({ gloss: 0 });
    }
  }
  // a great golden star hangs in the middle of the ceiling, with little ones round it
  m.color(CREAM, 0.5).tube([[0, R.h - 0.05, mz], [0, 6.35, mz]], 0.025, 4);
  for (const ry of [0, Math.PI / 2]) { m.push(0, 5.75, mz, ry); m.set({ gloss: 1 }).color(C.butter, 0.85).extrude(starOutline(0.75, 0.34), 0.14, 0, 0, 0).set({ gloss: 0 }); m.pop(); }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU, x = Math.sin(a) * 1.9, z = mz + Math.cos(a) * 1.9, y = 6.15 + (k & 1) * 0.3;
    if (d === 0) m.color(CREAM, 0.5).tube([[x, R.h, z], [x, y + 0.2, z]], 0.01, 3);
    m.push(x, y, z, a); m.color(RAINBOW[k], 0.85).extrude(starOutline(0.28, 0.13), 0.08, 0, 0, 0); m.pop();
  }
  // marquee arches of little bulbs round both doorways
  for (const [z, s] of [[R.z0 + 0.03, 1], [R.z1 - 0.03, -1]]) {
    const w = DOOR.cross.w + 0.42, top = DOOR.cross.top, rise = DOOR.cross.rise + 0.42, c = S(d, 24, 14);
    for (let k = 0; k <= c; k++) {
      const u = k / c; let x, y;
      if (u < 0.3) { x = -w; y = 0.3 + (u / 0.3) * (top - 0.3); } else if (u > 0.7) { x = w; y = 0.3 + ((1 - u) / 0.3) * (top - 0.3); } else { const a = Math.PI - ((u - 0.3) / 0.4) * Math.PI; x = Math.cos(a) * w; y = top + Math.sin(a) * rise; }
      m.color([GLOW, C.blush, C.sky, C.mint][k % 4], 1).ball(x, y, z + s * 0.04, 0.12, 0.12, 0.1, 5, 3);
    }
    m.color(GOLD, 0.7).extrude(starOutline(0.62, 0.3), 0.14, 0, 5.6, z + s * 0.09);
    for (const q of [-1, 1]) m.color(C.butter, 0.7).extrude(starOutline(0.32, 0.15), 0.1, q * 1.1, 5.35, z + s * 0.07);
  }
  // the painted sky overhead: rings of sunset colour, a golden sun and paper lanterns
  const rings = [[5.6, 6.6, mix(C.lilac, C.plum, 0.15)], [4.3, 5.6, C.lilac], [3.0, 4.3, mix(C.blush, C.lilac, 0.35)], [1.7, 3.0, mix(C.peach, C.blush, 0.4)], [0, 1.7, C.butter]];
  for (const [r0, r1, col] of rings) { m.color(col, 0.4); r0 ? ringFlat(m, 0, R.h - 0.012 - (6.6 - r1) * 0.002, mz, r0, r1 > 6 ? 5.95 : r1, n, -1) : rug(m, 0, R.h - 0.03, mz, circle(r1, n >> 1), -1); }
  m.color(CREAM, 0.8); rug(m, 0, R.h - 0.045, mz, starOutline(1.45, 0.75, 8), -1);
  const s = rng(12);
  for (let k = 0; k < S(d, 36, 16); k++) {
    const x = (s() - 0.5) * 15.4, z = R.z0 + 0.3 + s() * (R.z1 - R.z0 - 0.6); if (Math.hypot(x, z - mz) < 5.9) continue;
    m.color(C.butter, 0.95); picture(m, [x, R.h - 0.012, z], [1, 0, 0], [0, 0, 1], [0, -1, 0], starOutline(0.13 + s() * 0.14, 0.08));
  }
  for (const [x, z, y, c] of [[-4.8, mz - 3.6, 5.5, C.rose], [4.8, mz - 3.6, 5.5, C.sky], [-4.8, mz + 3.6, 5.5, C.mint], [4.8, mz + 3.6, 5.5, C.butter], [-2.2, mz - 4.6, 5.9, C.lilac], [2.2, mz + 4.6, 5.9, C.peach]]) {
    m.color(CREAM, 0.4).tube([[x, y + 0.5, z], [x, R.h, z]], 0.012, 3);
    m.color(c, 0.8).ball(x, y, z, 0.48, 0.55, 0.48, S(d, 16, 8), S(d, 11, 6));
    m.color(GOLD, 0.4); for (const q of [-0.52, 0.52]) m.lathe(x, y + q - 0.05, z, [[0, 0.16], [0.1, 0.16]], S(d, 10, 6));
    if (d === 0) { m.color(CREAM, 0.6); m.torus(x, y, z, 0.48, 0.025, 16, 3, 0, TAU, 'y'); m.color(c, 0.6).tube([[x, y - 0.55, z], [x, y - 1.0, z]], 0.02, 3); m.ball(x, y - 1.05, z, 0.07, 0.1, 0.07, 6, 4); }
  }
  for (const [a, b] of [[[-7.9, R.z0 + 0.1], [7.9, R.z1 - 0.1]], [[7.9, R.z0 + 0.1], [-7.9, R.z1 - 0.1]]]) fairyString(m, [a[0], 6.45, a[1]], [b[0], 6.45, b[1]], 0.75, 26, d, [GLOW, C.blush, C.sky, C.butter]);
  for (const x of [-7.88, 7.88]) bunting(m, [x, 6.2, R.z0 + 0.2], [x, 6.2, R.z1 - 0.2], 0.55, 22, d, 0.45);
}

// ---------------------------------------------------------------- 5. the bridge
export const HELM = { x: 0, z: 23.9, y: 1.55 };
export const BELLS = [-5.4, -4.6, -3.8].map((x, k) => ({ x, z: 24.6, y: 2.25 - k * 0.14, s: 1 - k * 0.14 }));
export const LEVERS = [{ x: 3.7, z: 24.3 }, { x: 4.45, z: 24.3 }];
export const BUTTON = { x: 5.5, z: 24.2 }, HORN = { x: 6.1, z: 20.0 };
export function bridge(m, d) {
  warm(m, d); const R = ROOMS.bridge;
  cross(m, d, 18.45, 'game', 'bridge');
  endFore(m, d);
  shell(m, d, 'bridge', [[24.9, 3.0, 0.8]], mix(C.sky, W, 0.25), [SIDE_DOORS.bridge, 'wing']);
  if (d === 2) return;
  const planks = S(d, 14, 6);
  for (let k = 0; k < planks; k++) { m.color(k & 1 ? WOOD : mix(WOOD, WOOD2, 0.6), 0.2); flatQuad(m, -7.15 + (14.3 * k) / planks, R.z0 - E, -7.15 + (14.3 * (k + 1)) / planks, R.z1 + E, 0); }
  if (d === 1) { m.color(mix(C.rose, W, 0.25), 0.2); m.box(4.55, 0, 24.45, 3, 1.08, 1); m.color(deep(C.lilac, 0.08), 0.2).cyl(HELM.x, 0, HELM.z + 0.25, 0.4, 1.6, 6); return; }
  // a compass rose to stand on
  const cz = 21.4, n = S(d, 40, 22);
  m.color(CREAM, 0.3); rug(m, 0, 0.012, cz, circle(2.2, n));
  m.color(GOLD, 0.45); ringFlat(m, 0, 0.024, cz, 2.0, 2.16, n);
  m.color(C.sky, 0.3); rug(m, 0, 0.026, cz, starOutline(1.9, 0.45, 4).map(([x, y]) => [(x - y) * 0.707, (x + y) * 0.707]));
  m.color(C.rose, 0.3); rug(m, 0, 0.038, cz, starOutline(2.0, 0.5, 4));
  m.color(GOLD, 0.5); rug(m, 0, 0.05, cz, circle(0.36, 18));
  // the wheel's pedestal
  m.color(deep(C.lilac, 0.08), 0.2).lathe(HELM.x, 0, HELM.z + 0.25, [[0, 0.75], [0.14, 0.6], [0.25, 0.28], [1.3, 0.2], [1.55, 0.3], [1.68, 0.02]], S(d, 18, 10), { capB: false });
  m.set({ gloss: 0.9 }).color(GOLD, 0.35).torus(HELM.x, 0.2, HELM.z + 0.25, 0.64, 0.05, S(d, 24, 12), 4, 0, TAU, 'y'); m.set({ gloss: 0 });
  // the bell frame
  m.set({ gloss: 0.8 }).color(GOLD, 0.35);
  for (const x of [-6.0, -3.2]) m.cyl(x, 0, 24.6, 0.09, 3.0, S(d, 8, 5));
  m.tube([[-6.0, 2.95, 24.6], [-4.6, 3.3, 24.6], [-3.2, 2.95, 24.6]], 0.09, S(d, 8, 5));
  m.set({ gloss: 0 });
  m.push(-4.6, 3.45, 24.6, Math.PI); bowShape(m, 0, 0, 0, 0.55, C.rose, d); m.pop();
  for (const x of [-6.0, -3.2]) { m.color(CREAM, 0.25).lathe(x, 0, 24.6, [[0, 0.34], [0.12, 0.26], [0.2, 0.1]], S(d, 12, 7)); }
  // the lever desk: two levers, a great round button and buttons like sweets
  m.color(mix(C.rose, W, 0.25), 0.2); rbox(m, 4.55, 0, 24.45, 3.0, 1.0, 1.0, { seg: S(d, 20, 10), bevel: 0.2, taper: 0.94 });
  m.color(CREAM, 0.3); rbox(m, 4.55, 0.98, 24.45, 2.9, 0.1, 0.95, { seg: S(d, 20, 10), bevel: 0.04 });
  m.set({ gloss: 1 }).color(GOLD, 0.4).torus(BUTTON.x, 1.1, BUTTON.z, 0.34, 0.07, S(d, 18, 10), 4, 0, TAU, 'y');
  m.color(C.rose, 0.55).ball(BUTTON.x, 1.08, BUTTON.z, 0.3, 0.24, 0.3, S(d, 16, 9), S(d, 10, 6));
  if (d === 0) for (let k = 0; k < 6; k++) m.color(RAINBOW[k], 0.7).ball(3.35 + k * 0.33, 1.1, 24.82, 0.1, 0.07, 0.1, 8, 5);
  m.set({ gloss: 0 });
  m.color(C.butter, 0.6); picture(m, [4.55, 0.55, 23.93], [-1, 0, 0], [0, 1, 0], [0, 0, -1], starOutline(0.28, 0.13));
  // the brass horn that puffs hearts
  m.set({ gloss: 1 }).color(GOLD, 0.45);
  m.lathe(HORN.x, 0, HORN.z, [[0, 0.45], [0.12, 0.3], [0.25, 0.1], [1.2, 0.08]], S(d, 14, 8), { capB: false });
  m.tube([[HORN.x, 1.2, HORN.z], [HORN.x + 0.25, 1.45, HORN.z], [HORN.x + 0.1, 1.72, HORN.z], [HORN.x - 0.25, 1.65, HORN.z]], 0.09, S(d, 8, 5), 0.1);
  m.loft([{ p: [HORN.x - 0.22, 1.66, HORN.z], rx: 0.1 }, { p: [HORN.x - 0.55, 1.7, HORN.z], rx: 0.18 }, { p: [HORN.x - 0.8, 1.76, HORN.z], rx: 0.45 }], S(d, 16, 9), { capA: false, capB: false, open: true });
  m.set({ gloss: 0 });
  // a globe and a chart table
  m.color(WOOD2, 0.2).lathe(-5.8, 0, 19.9, [[0, 0.5], [0.1, 0.36], [0.2, 0.08], [0.85, 0.07]], S(d, 14, 8), { capB: false });
  m.set({ gloss: 0.8 }).color(C.sky, 0.3).ball(-5.8, 1.35, 19.9, 0.52, 0.52, 0.52, S(d, 20, 10), S(d, 14, 8));
  for (let k = 0; k < S(d, 7, 4); k++) { const a = k * 2.4; m.color(LEAF, 0.3).ball(-5.8 + Math.sin(a) * 0.4, 1.35 + (k % 3 - 1) * 0.24, 19.9 + Math.cos(a) * 0.4, 0.17, 0.14, 0.17, 7, 5); }
  m.color(GOLD, 0.4).torus(-5.8, 1.35, 19.9, 0.6, 0.035, S(d, 24, 12), 4, -1.5, 1.9, 'z'); m.set({ gloss: 0 });
  cushion(m, -5.9, 0, 22.0 + 1.9, 0.6, 0.4, C.lilac, d);
  for (const s of [-1, 1]) m.color(CREAM, 0.3).cyl(s * 7.15, R.h + 0.7, R.z1 + E, 0.07, 2.3, S(d, 6, 4)); // flag poles on the roof
  // clouds painted on the ceiling
  for (const [x, z, s] of [[-4, 20.3, 1], [3.6, 23, 0.85], [-1.5, 24.5, 0.6]]) {
    m.color(W, 0.6); rug(m, x, R.h - 0.012, z, circle(1, S(d, 20, 12), 1.2 * s, 0.6 * s), -1);
    rug(m, x - 0.6 * s, R.h - 0.018, z + 0.3 * s, circle(0.62 * s, S(d, 16, 10)), -1); rug(m, x + 0.55 * s, R.h - 0.024, z + 0.2 * s, circle(0.5 * s, S(d, 16, 10)), -1);
  }
  for (const s of [-1, 1]) fairyString(m, [s * 6.9, 5.4, R.z0 + 0.2], [s * 6.9, 5.4, R.z1 - 0.2], 0.4, 16, d, [GLOW, C.sky]);
  bunting(m, [-6.9, 5.6, R.z0 + 0.15], [6.9, 5.6, R.z0 + 0.15], 0.35, 20, d);
}

/** a plain floor in squares of about `cell` metres, wall to wall */
function floorGrid(m, d, R, cell) {
  const nx = Math.ceil((2 * R.x) / (d ? cell * 2.5 : cell)), nz = Math.ceil((R.z1 - R.z0) / (d ? cell * 2.5 : cell));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) flatQuad(m, -R.x - E + ((2 * R.x + WALL) * i) / nx, R.z0 - E + ((R.z1 - R.z0 + WALL) * j) / nz, -R.x - E + ((2 * R.x + WALL) * (i + 1)) / nx, R.z0 - E + ((R.z1 - R.z0 + WALL) * (j + 1)) / nz, 0);
}

// ================================================================ solids
const Y0 = -0.2;
/** wall solids along z = const, skipping the middle doorway, with the stone over it */
function crossSolids(z, half, h, kind = 'cross') {
  const k = DOOR[kind], out = [];
  for (const s of [-1, 1]) out.push(...run(s * k.w, z, s * half, z, E, Y0, h, PIECE));
  out.push(box(0, z, k.w, E, k.top + k.rise - 0.05, h));
  return out;
}
function sideSolids(id, doorZ, kind) {
  const r = ROOMS[id], x = r.x + E, out = [], k = kind && DOOR[kind];
  for (const s of [-1, 1]) {
    if (doorZ === undefined) { out.push(...run(s * x, r.z0 - E, s * x, r.z1 + E, E, Y0, r.h, PIECE)); continue; }
    out.push(...run(s * x, r.z0 - E, s * x, doorZ - k.w, E, Y0, r.h, PIECE), ...run(s * x, doorZ + k.w, s * x, r.z1 + E, E, Y0, r.h, PIECE));
    out.push(box(s * x, doorZ, E, k.w, k.top + k.rise - 0.05, r.h));
  }
  return out;
}
const roofSolid = (id) => { const r = ROOMS[id]; return box(0, (r.z0 + r.z1) / 2, r.x + WALL, (r.z1 - r.z0) / 2 + WALL, r.h, r.h + 0.95, { platform: 1 }); };
const low = (x, z, hx, hz, y1) => box(x, z, hx, hz, Y0, y1, { platform: 1 });

export const SOLIDS = {
  bed: [
    ...crossSolids(ROOMS.bed.z0 - E, 8.3, ROOMS.bed.h, 'side'), ...sideSolids('bed'), roofSolid('bed'),
    ...[-1, 1].flatMap((s) => [
      low(s * BUNK.x, BUNK.z, BUNK.hx, BUNK.hz, BUNK.low),
      box(s * BUNK.x, BUNK.z, BUNK.hx, BUNK.hz, BUNK.high - 0.3, BUNK.high, { platform: 1 }),
      ...Array.from({ length: 7 }, (_, k) => low(s * 7.25, BUNK.z + BUNK.hz + 0.14 + k * 0.28, 0.55, 0.15, ((7 - k) * BUNK.high) / 7)),
    ]),
  ],
  galley: [
    ...crossSolids(-14.85, 8.3, ROOMS.galley.h), ...sideSolids('galley'), roofSolid('galley'),
    ...[-1, 1].flatMap((s) => run(s * 7.4, -13.7, s * 7.4, -7.75, 0.6, Y0, 1.04, 2.4)),
    box(7.4, -13.85, 0.6, 0.5, Y0, 2.6),
    disc(TABLE.x, TABLE.z, TABLE.r, Y0, TABLE.y, { platform: 1 }),
    ...STOOLS.map(([x, z]) => disc(x, z, 0.36, Y0, 0.46, { platform: 1 })),
  ],
  hall: [
    ...crossSolids(-6.85, 8.3, ROOMS.hall.h), ...sideSolids('hall', SIDE_DOORS.hall, 'side'), roofSolid('hall'),
    box(0, (BALCONY.z0 + BALCONY.z1) / 2, 8, (BALCONY.z1 - BALCONY.z0) / 2, BALCONY.y - 0.3, BALCONY.y, { platform: 1 }),
    ...[-2.45, 2.45].map((x) => disc(x, BALCONY.z1 - 0.15, 0.2, Y0, BALCONY.y - 0.3)),
    ...run(-5.55, BALCONY.z1 - 0.1, 5.55, BALCONY.z1 - 0.1, 0.1, BALCONY.y, BALCONY.y + 0.85, 2.4),
    ...[-1, 1].flatMap((s) => run(s * 7.45, BALCONY.z1 - 0.1, s * 7.95, BALCONY.z1 - 0.1, 0.1, BALCONY.y, BALCONY.y + 0.85)),
    ...[-1, 1].flatMap((s) => Array.from({ length: STAIR.n }, (_, k) => {
      const [x, z, a] = stairAt(s, k, STAIR.r), y1 = ((k + 1) * BALCONY.y) / STAIR.n;
      const tread = box(x, z, STAIR.w / 2, ((STAIR.r + STAIR.w / 2) * Math.PI) / 4 / STAIR.n + 0.02, Y0, y1, { ry: Math.atan2(-Math.cos(a), s * Math.sin(a)), platform: 1 });
      if (k < 1) return [tread];
      return [tread, ...[STAIR.r - STAIR.w / 2 - 0.06, STAIR.r + STAIR.w / 2 + 0.06].map((radius) => {
        const [rx, rz, ra] = stairAt(s, k, radius);
        return box(rx, rz, 0.08, (radius * Math.PI) / 4 / STAIR.n + 0.02, y1 - 0.3, y1 + 0.85, { ry: Math.atan2(-Math.cos(ra), s * Math.sin(ra)) });
      })];
    }).flat()),
    ...SOFAS.flatMap((q) => [low(q.x, q.z, 1.45, 0.5, 0.56), box(q.x, q.z - q.face * 0.42, 1.45, 0.14, Y0, 1.35)]),
  ],
  game: [
    ...crossSolids(6.15, 8.3, ROOMS.game.h), ...sideSolids('game'), roofSolid('game'),
    ...[-1, 1].map((s) => low(s * 7.5, 12.3, 0.45, 5.9, 0.3)),
  ],
  bridge: [
    ...crossSolids(18.45, 8.3, ROOMS.game.h), ...sideSolids('bridge', SIDE_DOORS.bridge, 'wing'), roofSolid('bridge'),
    ...run(-7.3, ROOMS.bridge.z1 + E, 7.3, ROOMS.bridge.z1 + E, E, Y0, ROOMS.bridge.h, 2.6), // short: the camera looks in through the window
    disc(HELM.x, HELM.z + 0.25, 0.55, Y0, 1.2),
    box(4.55, 24.45, 1.5, 0.52, Y0, 1.08),
    ...[-6.0, -3.2].map((x) => disc(x, 24.6, 0.3, Y0, 3.0)),
    disc(HORN.x, HORN.z, 0.4, Y0, 1.2), disc(-5.8, 19.9, 0.5, Y0, 1.8),
  ],
};
