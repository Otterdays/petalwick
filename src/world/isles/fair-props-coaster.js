// The Star Comet coaster as scenery: the track, cut into pieces so each is drawn with the ground it stands on,
// and the station where the children climb aboard. The train itself moves: game/isles/fair-coaster.js.
import { TAU, clamp } from '../../core/math.js';
import { mix } from '../../brand.js';
import { PROPS, rbox } from '../props.js';
import { track, frame } from './fair-track.js';
import { groundAt, PATHS, STATION } from './fair-plan.js';
import { W, CREAM, GOLD, ROSE, BUTTER, SKY, MINT, LILAC, PEACH, BERRY, DEEP, PLANK, BRIGHT, S, shade, tint, bulb, star3d, candy, strut, flag, garland, foot } from './fair-kit.js';

const PIECE = 13.5;                                  // metres of track in each prop
export const PIECES = Math.round(track().len / PIECE);
const span = () => track().len / PIECES;
export const pieceAt = (k) => { const f = frame((k + 0.5) * span(), {p:[], t:[], u:[], x:[]}); return [f.p[0], f.p[2]]; };
const F = () => ({ p: [0, 0, 0], t: [0, 0, 0], u: [0, 1, 0], x: [1, 0, 0] });

/** every post that holds the track up: { x, z, y (rail), g (ground), s, piece, loop } */
let posts = null;
export function supports() {
  if (posts) return posts;
  const K = track(); posts = [];
  const nearPath = (x, z) => PATHS.some((p) => p.some((a, i) => {
    const b = p[i + 1]; if (!b) return false; const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < 4;
  }));
  const under = (x, y, z, s) => { // is another stretch of track below, where the post would go?
    for (let k = 0; k < K.n; k += 2) { const d = Math.abs(k * K.step - s); if (Math.min(d, K.len - d) > 6 && K.P[k * 3 + 1] < y - 1 && Math.hypot(K.P[k * 3] - x, K.P[k * 3 + 2] - z) < 1.7) return true; }
    return false;
  };
  for (let s = 3; s < K.len - 2; s += 7.4) {
    const f = frame(s, F()), [x, y, z] = f.p; if (f.kind === 'l' || Math.abs(z - STATION.z) < 1 && x > STATION.x0 - 3 && x < STATION.x1 + 3) continue;
    const g = groundAt(x, z); if (y - g < 1.2 || nearPath(x, z) || under(x, y, z, s)) continue;
    posts.push({ x, z, y, g, s, piece: Math.min(PIECES - 1, Math.floor(s / span())), loop: 0 });
  }
  // the loop stands on two pairs of legs at its widest, set to the outside
  const loop = []; for (let k = 0; k < K.n; k++) if (K.kind[k] === 'l') loop.push(k);
  for (const q of [0.25, 0.75]) {
    const k = loop[Math.round(q * loop.length)], x = K.P[k * 3], y = K.P[k * 3 + 1], z = K.P[k * 3 + 2], s = k * K.step;
    posts.push({ x, z, y, g: groundAt(x + 3.4, z), s, piece: Math.min(PIECES - 1, Math.floor(s / span())), loop: 1 });
  }
  return posts;
}

/** a tube along the track frames, offset sideways (a) and upward (b) */
function sweep(m, frames, a, b, r, sides, col) {
  const base = m.count;
  frames.forEach((f, i) => {
    const c = typeof col === 'function' ? col(i) : col, cx = f.p[0] + f.x[0] * a + f.u[0] * b, cy = f.p[1] + f.x[1] * a + f.u[1] * b, cz = f.p[2] + f.x[2] * a + f.u[2] * b;
    for (let k = 0; k <= sides; k++) {
      const th = (k / sides) * TAU, co = Math.cos(th), sn = Math.sin(th), nx = f.x[0] * co + f.u[0] * sn, ny = f.x[1] * co + f.u[1] * sn, nz = f.x[2] * co + f.u[2] * sn;
      m.v(cx + nx * r - m.ox, cy + ny * r, cz + nz * r - m.oz, nx, ny, nz, 0, 0, c);
    }
  });
  for (let i = 0; i + 1 < frames.length; i++) for (let k = 0; k < sides; k++) {
    const q = base + i * (sides + 1) + k, up = q + sides + 1; m.tri(q, q + 1, up); m.tri(q + 1, up + 1, up);
  }
}
const spine = (s) => { // the backbone changes colour along the way, rose through lilac to sky and back
  const c = [ROSE, LILAC, SKY, MINT, BUTTER, PEACH], t = (s / track().len) * c.length, i = Math.floor(t);
  return mix(c[i % c.length], c[(i + 1) % c.length], clamp((t - i - 0.6) / 0.4, 0, 1));
};

PROPS.fairtrack = {
  shadows: [], solids: [],
  solidsFor(v) {
    const k = Math.round(v * PIECES), [ax, az] = pieceAt(k);
    return supports().filter((q) => q.piece === k).map((q) => ({ x: q.x + (q.loop ? 3.4 : 0) - ax, z: q.z - az, r: 0.3, y0: q.g - 2, y1: Math.min(q.y - 0.7, q.g + 2.6) }));
  },
  build(m, d, v) {
    const K = track(), k = clamp(Math.round(v * PIECES), 0, PIECES - 1), s0 = k * span(), s1 = s0 + span(), [ax, az] = pieceAt(k);
    m.ox = ax; m.oz = az;                              // the pieces are written round their own middle
    const bent = Array.from({ length: 8 }, (_, i) => frame(s0 + ((s1 - s0) * (i + 0.5)) / 8, F()).kind).includes('l');
    const n = Math.max(2, Math.ceil((s1 - s0) / (bent ? S(d, 0.9, 1.3, 2) : S(d, 1.15, 2.4, 3.6)))), fr = Array.from({ length: n + 1 }, (_, i) => frame(s0 + ((s1 - s0) * i) / n, F()));
    m.set({ gloss: S(d, 0.9, 0.5, 0) });
    m.color(GOLD, 0.3); for (const side of [-0.56, 0.56]) sweep(m, fr, side, 0, S(d, 0.085, 0.095, 0.12), S(d, 5, 3, 3), GOLD);
    m.color(W, 0.42); sweep(m, fr, 0, -0.46, S(d, 0.19, 0.2, 0.22), S(d, 6, 4, 3), (i) => spine(s0 + ((s1 - s0) * i) / n));
    m.set({ gloss: 0 }); m.color(CREAM);
    if (d < 2) { // ties: a little V from rail to backbone to rail
      const gap = S(d, 1.7, 6.8);
      for (let s = Math.ceil(s0 / gap) * gap; s < s1; s += gap) {
        const f = frame(s, F()), at = (a, b) => [f.p[0] + f.x[0] * a + f.u[0] * b - ax, f.p[1] + f.x[1] * a + f.u[1] * b, f.p[2] + f.x[2] * a + f.u[2] * b - az];
        const pts = [at(-0.56, 0), at(0, -0.4), at(0.56, 0)];
        strut(m, pts[0], pts[1], 0.065, CREAM); strut(m, pts[1], pts[2], 0.065, CREAM);
        if (d === 0 && f.kind === 'u') strut(m, at(0, -0.34), at(0, -0.1), 0.14, DEEP);   // the dogs of the lift chain
      }
    }
    const gap = S(d, 2.4, 5, 7);
    for (let s = Math.ceil(s0 / gap) * gap, i = Math.round(s / gap); s < s1; s += gap, i++) {
      const f = frame(s, F());
      for (const side of [-0.76, 0.76]) bulb(m, f.p[0] + f.x[0] * side - ax, f.p[1] + f.x[1] * side, f.p[2] + f.x[2] * side - az, S(d, 0.09, 0.16, 0.27), BRIGHT[(i + (side > 0 ? 3 : 0)) % 6], 1);
    }
    for (const q of supports()) {
      if (q.piece !== k) continue;
      const x = q.x - ax, z = q.z - az, top = q.y - 0.55, high = top - q.g;
      if (q.loop) { // an A-frame outside the loop, reaching in to the rails
        const fx = x + 3.4;
        for (const dz of [-1.7, 1.7]) {
          m.color(CREAM).tube([[fx, q.g - 0.6, z + dz], [x + 1.6, q.y - 1.3, z + dz * 0.3], [x + 0.45, q.y, z]], S(d, 0.2, 0.22, 0.28), S(d, 8, 5, 3), 0.13);
          foot(m, fx, q.g, z + dz, 0.5, 0.3, LILAC, d);
        }
        if (d < 2) { m.color(ROSE).tube([[fx - 0.5, q.g + high * 0.3, z - 1.25], [fx - 0.5, q.g + high * 0.3, z + 1.25]], 0.09, S(d, 6, 4)); star3d(m, x + 1.9, q.y - 1.3, z, 0.55, 0.14, BUTTER, 0.55); }
        continue;
      }
      candy(m, x, z, q.g - 0.8, top, high > 9 ? 0.27 : 0.19, ROSE, CREAM, d);
      if (d < 2) foot(m, x, q.g, z, 0.42, 0.22, LILAC, d);
      const f = frame(q.s, F()), at = (a, b) => [f.p[0] + f.x[0] * a + f.u[0] * b - ax, f.p[1] + f.x[1] * a + f.u[1] * b, f.p[2] + f.x[2] * a + f.u[2] * b - az];
      if (d < 2) for (const side of [-0.56, 0.56]) m.color(CREAM).tube([[x, top - 0.5, z], at(side, -0.1)], 0.08, S(d, 6, 4));
      m.set({ gloss: 1 }).color(GOLD, 0.2).ball(x, top, z, 0.3, 0.2, 0.3, S(d, 8, 5, 4), S(d, 5, 4, 3)).set({ gloss: 0 });
      if (high > 9) { // the tall ones get two bracing legs and a star
        const sx = f.x[0], sz = f.x[2];
        for (const side of [-1, 1]) m.color(CREAM).tube([[x + sx * side * 2.4, q.g - 0.6, z + sz * side * 2.4], [x + sx * side * 0.2, q.g + high * 0.72, z + sz * side * 0.2]], S(d, 0.13, 0.15, 0.2), S(d, 7, 4, 3), 0.09);
        if (d < 2) { star3d(m, x + f.t[0] * 0.34, q.g + high * 0.5, z + f.t[2] * 0.34, 0.5, 0.14, BUTTER, 0.55); star3d(m, x - f.t[0] * 0.34, q.g + high * 0.5, z - f.t[2] * 0.34, 0.5, 0.14, BUTTER, 0.55); }
      }
    }
    m.ox = m.oz = 0;
  },
};

// ---------------------------------------------------------------- the station
const ST = { x: (STATION.x0 + STATION.x1) / 2, z: -38.6 };    // where the prop is put
const L = STATION.x0 - ST.x, R = STATION.x1 - ST.x, Z0 = STATION.z0 - ST.z, Z1 = STATION.z1 - ST.z, TOP = STATION.top;
const POSTS = [L + 0.5, L + 6.8, R - 6.8, R - 0.5], NORTH = -5.1, SOUTH = Z1 - 0.3, ROOF = 4.6;
export const STATION_AT = ST;
PROPS.fairstation = {
  shadows: [...POSTS.flatMap((x) => [{ x, z: SOUTH, r: 0.3, h: 4, k: 0.35 }]), { x: -4, z: -2, r: 5, h: 5, k: 0.25 }, { x: 4, z: -2, r: 5, h: 5, k: 0.25 }],
  solids: [{ x: 0, z: (Z0 + Z1) / 2, hx: (R - L) / 2, hz: (Z1 - Z0) / 2, y0: -1.5, y1: TOP, platform: 1 },
    ...POSTS.flatMap((x) => [{ x, z: SOUTH, r: 0.2, y0: 0, y1: ROOF }, { x, z: NORTH, r: 0.2, y0: 0, y1: ROOF }])],
  lamp: 4,
  build(m, d) {
    const w = R - L, mid = (Z0 + Z1) / 2, dz = Z1 - Z0;
    // the deck: a striped plank floor on a candy skirt, and a low step up to it
    m.color(mix(BERRY, W, 0.25)); rbox(m, 0, -0.5, mid, w, 0.5 + TOP - 0.1, dz, { seg: S(d, 32, 20, 12), bevel: 0.08, pow: 14 });
    const boards = S(d, 20, 10, 4);
    for (let k = 0; k < boards; k++) { m.color(k & 1 ? PLANK : tint(PEACH, 0.45)); m.box(L + 0.15 + ((k + 0.5) * (w - 0.3)) / boards, TOP - 0.14, mid, (w - 0.3) / boards, 0.14, dz - 0.3); }
    if (d < 2) {
      m.color(mix(BUTTER, W, 0.3)); rbox(m, 0, -0.2, Z1 + 0.3, 17, 0.46, 0.7, { seg: S(d, 28, 16), bevel: 0.1, pow: 14 });
      for (let x = L + 0.5; x < R; x += S(d, 0.9, 2.7)) bulb(m, x, TOP + 0.02, Z0 + 0.14, S(d, 0.07, 0.1), BUTTER, 0.6); // little lights along the edge of the platform
    }
    // the columns and the barrel roof over platform and track
    for (const x of POSTS) for (const z of [SOUTH, NORTH]) {
      const y = z === SOUTH ? TOP : 0;
      candy(m, x, z, y - 0.3, ROOF, 0.15, ROSE, CREAM, d, 0.7);
      if (d < 2) { foot(m, x, y, z, 0.28, 0.2, LILAC, d); m.set({ gloss: 1 }).color(GOLD, 0.2).ball(x, ROOF, z, 0.26, 0.2, 0.26, S(d, 8, 5), S(d, 5, 4)).set({ gloss: 0 }); }
    }
    const bays = S(d, 14, 8, 4), arc = S(d, 10, 6, 3), zc = (SOUTH + NORTH) / 2, half = (SOUTH - NORTH) / 2 + 0.6, x0 = L - 0.4, x1 = R + 0.4;
    const P = (x, t) => [x, ROOF + Math.sin(t * Math.PI) * 1.9 + 0.05, zc + Math.cos(t * Math.PI) * half];
    const N = (t) => { const ny = half * Math.sin(t * Math.PI), nz = 1.9 * Math.cos(t * Math.PI) * 1, l = Math.hypot(ny, nz); return [0, ny / l, nz / l]; };
    for (let j = 0; j < bays; j++) {
      const a = x0 + (j / bays) * (x1 - x0), b = x0 + ((j + 1) / bays) * (x1 - x0), col = j & 1 ? CREAM : ROSE, under = j & 1 ? tint(BUTTER, 0.4) : tint(LILAC, 0.2);
      for (let i = 0; i < arc; i++) {
        const t = i / arc, u = (i + 1) / arc, p = P(a, t), q = P(b, t), r = P(b, u), s = P(a, u), n0 = N(t), n1 = N(u);
        const V = (pt, n, c, f) => m.v(pt[0], pt[1] - (f < 0 ? 0.06 : 0), pt[2], n[0], n[1] * f, n[2] * f, 0, 0, c);
        m.quadI(V(p, n0, col, 1), V(q, n0, col, 1), V(r, n1, col, 1), V(s, n1, col, 1));
        if (d < 2) m.quadI(V(s, n1, under, -1), V(r, n1, under, -1), V(q, n0, under, -1), V(p, n0, under, -1));
      }
      // scallops under both eaves
      if (d < 2) for (const t of [0, 1]) { // a half-round tongue hanging from each stripe
        const p = P(a, t), w2 = (b - a) / 2, n2 = S(d, 7, 4), q = (i) => { const th = Math.PI * (i / n2); return [a + w2 - Math.cos(th) * w2, p[1] - 0.12 - Math.sin(th) * 0.42, p[2]]; };
        m.color(j & 1 ? BUTTER : SKY); m.quad([a, p[1] - 0.12, p[2]], [b, p[1] - 0.12, p[2]], [b, p[1] + 0.03, p[2]], [a, p[1] + 0.03, p[2]], true);
        for (let i = 0; i < n2; i++) m.tri3([a + w2, p[1] - 0.12, p[2]], q(i), q(i + 1), true);
        bulb(m, a, p[1] - 0.2, p[2] + (t ? -0.08 : 0.08), 0.09, CREAM, 1);
      }
    }
    for (const x of [x0, x1]) { // the two end arches, piped in gold
      m.set({ gloss: 1 }).color(GOLD, 0.15).tube(Array.from({ length: arc + 1 }, (_, i) => P(x, i / arc)), 0.13, S(d, 8, 5, 3)); m.set({ gloss: 0 });
      garland(m, [x, ROOF - 0.05, SOUTH], [x, ROOF - 0.05, NORTH], 0.5, 0.75, d, 0.09);
    }
    for (const t of [0, 1]) garland(m, [x0, ROOF - 0.35, P(0, t)[2]], [0, ROOF - 0.35, P(0, t)[2]], 0.28, 0.8, d, 0.09, t), garland(m, [0, ROOF - 0.35, P(0, t)[2]], [x1, ROOF - 0.35, P(0, t)[2]], 0.28, 0.8, d, 0.09, t + 2);
    // the sign: a comet star with a three-ribbon tail, on the roof ridge facing the fair
    const sy = ROOF + 3.05, sz = zc + 0.4;
    m.color(LILAC); if (d < 2) m.tube([[-0.6, ROOF + 1.8, sz], [-0.6, sy - 0.8, sz]], 0.1, 6), m.tube([[0.9, ROOF + 1.8, sz], [0.9, sy - 0.5, sz]], 0.1, 6);
    for (const [dy, col, len] of [[0.5, ROSE, 3.9], [0, BUTTER, 4.6], [-0.5, SKY, 3.6]]) {
      m.color(col, 0.3).tube(Array.from({ length: S(d, 10, 6, 3) }, (_, i, a = S(d, 10, 6, 3) - 1) => { const t = i / a; return [0.2 - t * len, sy + dy * (0.4 + t) - Math.sin(t * Math.PI) * 0.35, sz - 0.05]; }), 0.3, S(d, 8, 5, 3), 0.04);
    }
    star3d(m, 0.7, sy, sz, 1.45, 0.42, GOLD, 0.45); star3d(m, 0.7, sy, sz + 0.32, 0.6, 0.18, CREAM, 0.7);
    if (d === 0) for (let k = 0; k < 10; k++) { const a = Math.PI / 2 + (k / 10) * TAU, r = k & 1 ? 0.78 : 1.6; bulb(m, 0.7 + Math.cos(a) * r, sy + Math.sin(a) * r, sz + 0.14, 0.09, CREAM, 1); }
    for (const x of [x0 + 0.3, x1 - 0.3]) flag(m, x, ROOF + 1.95, zc, 1.8, x < 0 ? SKY : MINT, d, x < 0 ? -1.3 : 1.3);
    if (d === 0) for (const x of [L + 3.6, R - 3.6]) { // two benches to wait on
      m.color(MINT); rbox(m, x, TOP + 0.3, Z1 - 0.55, 1.9, 0.14, 0.6, { seg: 16, bevel: 0.05 }); rbox(m, x, TOP + 0.5, Z1 - 0.2, 1.9, 0.5, 0.12, { seg: 16, bevel: 0.05 });
      m.color(CREAM); for (const s of [-0.75, 0.75]) m.cyl(x + s, TOP, Z1 - 0.55, 0.07, 0.32, 6);
    }
  },
};
