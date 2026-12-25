// The outside of the airship: the balloon, the golden-trimmed hull and its deck, and what stands on the ground below.
import { TAU, clamp, lerp } from '../core/math.js';
import { mix, C } from '../brand.js';
import { heartOutline, starOutline } from '../gfx/meshbuilder.js';
import { bowShape, puff, rbox } from './props.js';
import { vaultY } from './airship-rooms.js';
import { W, CREAM, GOLD, GLOW, WOOD, WOOD2, BARK, LEAF, RAINBOW, pale, deep, S, face, unit, surface, picture, circle, rug, ringFlat, cushion, pillow, planter, fairyString, bunting } from './airship-kit.js';
import { ENV, envPoint, envProfile, deckHalf, deckEdge, ROOMS, WALL, STERN, PROW, BEAM, LAMPS, LAMP_H, LIFT, LAUNCH, slidePath } from './airship-plan.js';

const ROSE = C.rose, BLUSH = pale(C.blush, 0.25), LILAC = pale(C.lilac, 0.28), MINT = pale(C.mint, 0.2), BUTTER = C.butter;

// ================================================================ the balloon
const envOut = (p) => [p[0], p[1] - ENV.y, (p[2] - ENV.z) * 0.22];
const UNDER = mix(C.butter, C.white, 0.45);
const PANELS = [UNDER, BLUSH, CREAM, LILAC, CREAM, MINT, MINT, CREAM, LILAC, CREAM, BLUSH, UNDER];
const along = (v) => -Math.cos(v * Math.PI); // closer rings toward the nose and tail

/** a ring-shaped strip round the balloon between t0 and t1 */
function band(m, t0, t1, col, e, lift, n) {
  m.color(col, e);
  surface(m, (u, v) => envPoint(lerp(t0, t1, v), u * TAU, lift), n, 1, envOut);
}
/** an outline (metres) laid on the balloon around (t, th), lifted a little off the cloth */
function decal(m, t, th, pts, lift, col, e, rings = 3) {
  const h = 1e-3, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const dt = len(envPoint(t + h, th), envPoint(t - h, th)) / (2 * h), dth = len(envPoint(t, th + h), envPoint(t, th - h)) / (2 * h);
  const up = Math.sin(th) >= 0 ? 1 : -1; // so a star points up on both sides
  const n = pts.length;
  m.color(col, e);
  surface(m, (u, v) => {
    const k = Math.min(n - 1e-6, u * n), i = Math.floor(k), f = k - i, a = pts[i % n], b = pts[(i + 1) % n];
    const x = lerp(a[0], b[0], f) * v, y = lerp(a[1], b[1], f) * v;
    return envPoint(clamp(t + x / dt, -0.995, 0.995), th + (y * up) / dth, lift);
  }, n, rings, envOut);
}
function emblem(m, th, d) {
  const n = S(d, 14, 8, 6), R = S(d, 2, 1, 1);
  const petal = (k, a, sx, sy, off) => {
    const c = Math.cos(a), s = Math.sin(a);
    return circle(1, n, 1, 1).map(([x, y]) => [c * off + x * sx * c - y * sy * s, s * off + x * sx * s + y * sy * c]);
  };
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + (k / 5) * TAU;
    if (d < 2) decal(m, 0.02, th, petal(k, a, 1.95, 1.42, 2.05), 0.16 + k * 0.012, GOLD, 0.4, R);
    decal(m, 0.02, th, petal(k, a, 1.72, 1.2, 2.05), 0.3 + k * 0.012, k & 1 ? ROSE : mix(ROSE, W, 0.18), 0.3, R);
  }
  decal(m, 0.02, th, circle(1.55, S(d, 20, 12, 8)), 0.42, BUTTER, 0.55, R);
  if (d < 2) decal(m, 0.02, th, heartOutline(0.95, S(d, 20, 12)), 0.52, ROSE, 0.4, R);
}
const STARS = [[-0.62, 1.35, 1.1], [-0.42, 2.25, 0.75], [-0.5, 0.9, 0.6], [-0.3, 1.9, 0.5], [0.34, 2.15, 0.9], [0.4, 1.0, 0.7],
  [0.68, 1.65, 1.15], [0.58, 2.5, 0.5], [-0.72, 2.2, 0.5], [0.24, 2.75, 0.55], [-0.14, 2.55, 0.65], [0.78, 1.0, 0.45]];

export function balloon(m, d) {
  const nu = S(d, 5, 3, 2), nv = S(d, 36, 22, 12);
  for (let k = 0; k < 12; k++) {
    const base = PANELS[k], under = k === 0 || k === 11;
    m.color(base, under ? 0.45 : 0.22);
    surface(m, (u, v) => envPoint(along(v), ((k + u) * Math.PI) / 6), nu, nv, envOut, (u, v) => {
      const th = ((k + u) * Math.PI) / 6, c = Math.cos(th), mid = Math.sin(u * Math.PI);
      let col = c > 0 ? mix(base, deep(base, 0.28), c * (under ? 0 : 0.45)) : mix(base, W, -c * 0.3);
      return d < 2 ? mix(deep(col, 0.08), col, Math.sqrt(mid)) : col;
    });
  }
  const rn = S(d, 48, 26, 14);
  for (const t of [-0.56, 0.56]) {
    band(m, t - 0.028, t + 0.028, ROSE, 0.3, 0.14, rn);
    if (d < 2) for (const s of [-1, 1]) band(m, t + s * 0.028, t + s * 0.043, GOLD, 0.4, 0.16, rn);
  }
  if (d < 2) { // golden ribs in the folds
    m.set({ gloss: 0.8 }).color(GOLD, 0.3);
    for (let k = 0; k < 12; k++) {
      const th = (k * Math.PI) / 6, n = S(d, 26, 11);
      m.tube(Array.from({ length: n + 1 }, (_, i) => envPoint(along(0.04 + (i / n) * 0.92), th, 0.05)), S(d, 0.14, 0.17), 3);
    }
    m.set({ gloss: 0 });
  }
  // the painted side stripe, with little scallops hanging from it
  for (const th of [Math.PI / 2, Math.PI * 1.5]) {
    const low = Math.sin(th) > 0 ? -1 : 1;
    m.color(ROSE, 0.35);
    surface(m, (u, v) => envPoint(lerp(-0.53, 0.53, u), th + low * (0.40 + v * 0.085), 0.18), S(d, 30, 14, 6), 1, envOut);
    if (d === 0) for (let k = 0; k <= 22; k++) {
      const p = envPoint(lerp(-0.52, 0.52, k / 22), th + low * 0.385, 0.2);
      m.color(k & 1 ? CREAM : BUTTER, 0.45).ball(p[0], p[1], p[2], 0.34, 0.34, 0.34, 6, 4);
    }
    emblem(m, th, d);
  }
  if (d < 2) for (const [t, th, R] of STARS) for (const side of [th, TAU - th]) {
    if (d === 1 && R < 0.7) continue;
    decal(m, t, side, starOutline(R, R * 0.48), 0.2, GOLD, 0.65, S(d, 2, 1));
    if (d === 0) decal(m, t, side, starOutline(R * 0.5, R * 0.24), 0.25, CREAM, 0.8, 1);
  } else for (const [t, th, R] of STARS) if (R > 0.8) for (const side of [th, TAU - th]) decal(m, t, side, starOutline(R * 1.2, R * 0.6), 0.25, GOLD, 0.65, 1);
  // nose and tail
  m.set({ gloss: 1 }).color(GOLD, 0.35);
  const nose = ENV.z + ENV.f, tail = ENV.z - ENV.b, g = S(d, 16, 9, 6);
  m.ball(0, ENV.y, nose - 0.1, 1.25, 1.25, 0.8, g, S(d, 10, 6, 4));
  m.ball(0, ENV.y, tail + 0.1, 0.9, 0.9, 0.7, g, S(d, 10, 6, 4));
  if (d < 2) {
    m.tube([[0, ENV.y, nose + 0.3], [0, ENV.y, nose + 2.6]], 0.22, S(d, 8, 5), 0.07);
    m.color(GOLD, 0.8).extrude(starOutline(1.0, 0.46), 0.3, 0, ENV.y, nose + 2.9);
  }
  m.set({ gloss: 0 });
  for (const [z, h] of [[-12, 3], [3, 3.6], [17, 3]]) { // flag poles along the spine
    const p = envPoint((z - ENV.z) / (z < ENV.z ? ENV.b : ENV.f), Math.PI);
    m.set({ gloss: 0.8 }).color(GOLD, 0.4).cyl(0, p[1] - 0.3, z, 0.11, h + 0.3, S(d, 8, 5, 3), 0.07).set({ gloss: 0 });
  }
  // tail fins
  for (const [th, H] of [[Math.PI / 2, 13.5], [Math.PI * 1.5, 13.5], [Math.PI, 14], [0, 10]]) fin(m, th, H, d);
  struts(m, d);
}

function fin(m, th, H, d) {
  const radial = [Math.sin(th), -Math.cos(th), 0], side = [Math.cos(th), Math.sin(th), 0];
  const at = (u, v, off) => { // u: 0 leading edge .. 1 trailing edge, v: 0 root .. 1 tip
    const zr = lerp(-17, -31.5, u), zt = lerp(-27.5, -36.5, u);
    const t = (zr - ENV.z) / ENV.b, root = ENV.rx * envProfile(t) * 0.82;
    const top = H - (u < 0.35 ? (0.35 - u) ** 2 * 9 : (u - 0.35) ** 2 * 4);
    const h = lerp(root, top, v), z = lerp(zr, zt, v) - Math.sin(v * Math.PI) * 0.9;
    return [radial[0] * h + side[0] * off, ENV.y + radial[1] * h + side[1] * off, z];
  };
  const nu = S(d, 10, 6, 3), nv = S(d, 7, 4, 2);
  for (const s of [-1, 1]) {
    m.color(ROSE, 0.28);
    surface(m, (u, v) => at(u, v, s * lerp(0.42, 0.1, v)), nu, nv, () => [side[0] * s, side[1] * s, 0],
      (u, v) => (v > 0.5 && v < 0.75 ? CREAM : v >= 0.75 ? mix(ROSE, W, 0.2) : mix(ROSE, C.plum, 0.1)));
    if (d === 0) { m.color(GOLD, 0.6); const c = at(0.48, 0.38, s * 0.33); picture(m, c, [0, 0, 1], [radial[0], radial[1], 0], [side[0] * s, side[1] * s, 0], starOutline(1.1, 0.52)); }
  }
  if (d < 2) {
    const edge = [];
    for (let k = 0; k <= 6; k++) edge.push(at(0, k / 6, 0));
    for (let k = 1; k <= 8; k++) edge.push(at(k / 8, 1, 0));
    for (let k = 5; k >= 0; k--) edge.push(at(1, k / 6, 0));
    m.set({ gloss: 0.8 }).color(GOLD, 0.35).tube(edge, 0.2, S(d, 6, 4)).set({ gloss: 0 });
  }
}

/** golden stays from the cabin roofs up to the balloon, and pink swags along its belly */
function struts(m, d) {
  if (d === 2) { m.color(GOLD, 0.35); }
  const posts = [[-20.5, 'bed'], [-11, 'galley'], [0.5, 'hall'], [12, 'game'], [22, 'bridge']];
  for (const [z, id] of posts) for (const s of [-1, 1]) {
    const x = s * 6.2, h = vaultY(id, x) - 0.35, t = (z - ENV.z) / (z < ENV.z ? ENV.b : ENV.f), top = envPoint(t, s > 0 ? 0.55 : TAU - 0.55, -0.3);
    m.set({ gloss: 0.8 }).color(GOLD, 0.3).tube([[x, h + 0.35, z], [lerp(x, top[0], 0.45), lerp(h, top[1], 0.55), z], top], S(d, 0.17, 0.17, 0.2), S(d, 6, 4, 3)).set({ gloss: 0 });
    if (d === 0) { m.color(GOLD, 0.3).lathe(x, h + 0.3, z, [[0, 0.55], [0.18, 0.4], [0.5, 0.16]], 8); if (h > 7.5) bowShape(m, x * 1.02, h + 1.1, z + 0.15, 0.55, ROSE, 2); }
  }
  if (d === 2) return;
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { // swags
    const z0 = -24 + k * 8, th = s > 0 ? 0.95 : TAU - 0.95, n = S(d, 6, 3);
    const P = (u) => { const z = z0 + u * 8, t = (z - ENV.z) / (z < ENV.z ? ENV.b : ENV.f), p = envPoint(t, th, 0.22); return [p[0], p[1] - Math.sin(u * Math.PI) * 1.5, p[2]]; };
    m.color(k & 1 ? ROSE : LILAC, 0.35);
    for (let i = 0; i < n; i++) { const a = P(i / n), b = P((i + 1) / n); m.quad(a, b, [b[0], b[1] + 0.5, b[2]], [a[0], a[1] + 0.5, a[2]], true); }
    if (d === 0 && k % 2 === 0) { const p = P(0); m.color(GOLD, 0.5).ball(p[0] + s * 0.15, p[1] + 0.25, p[2], 0.3, 0.3, 0.3, 6, 4); }
  }
}

// ================================================================ the hull and the deck
const keel = (z) => 1.3 + 6.4 * Math.sqrt(deckHalf(z) / BEAM);
/** the side of the hull: u 0 at the deck edge .. 1 at the keel */
const skin = (z, u, s, lift = 0) => {
  const w = deckHalf(z), a = (u * Math.PI) / 2;
  return [s * (w + lift) * Math.max(0, Math.cos(a)) ** 0.6, -0.04 - (keel(z) + lift) * Math.max(0, Math.sin(a)) ** 1.25, z];
};
const BANDS = [[0, 0.13, CREAM, 0.24], [0.13, 0.3, ROSE, 0.26], [0.3, 0.64, BLUSH, 0.2], [0.64, 0.92, LILAC, 0.2], [0.92, 1, mix(C.butter, C.white, 0.45), 0.6]];

/** stations along z, closer together at the rounded ends */
function stations(za, zb, ds) {
  const out = [za];
  for (let z = za; z < zb - 1e-6;) {
    const near = Math.min(z - STERN, PROW - z), step = near < 3 ? ds * 0.35 : near < 8 ? ds * 0.6 : ds;
    z = Math.min(zb, z + step); out.push(z);
  }
  return out;
}
const hullOut = (s) => (p) => [s, -0.6, p[2] > 24 ? 0.6 : p[2] < -22 ? -0.6 : 0];

function skinBands(m, d, za, zb) {
  const zs = stations(za, zb, S(d, 1.8, 3.6, 7)), nu = zs.length - 1;
  const Z = (u) => { const k = Math.min(nu - 1e-9, u * nu), i = Math.floor(k); return lerp(zs[i], zs[i + 1], k - i); };
  for (const s of [-1, 1]) {
    for (const [a, b, col, e] of BANDS) {
      m.color(col, e);
      surface(m, (u, v) => skin(Z(u), lerp(a, b, v), s), nu, S(d, a === 0.92 ? 1 : 3, 2, 1), hullOut(s), d < 2 ? (u, v) => mix(col, deep(col, 0.2), (a + (b - a) * v) * 0.6) : null);
    }
    if (d < 2) {
      m.set({ gloss: 0.8 }).color(GOLD, 0.35);
      for (const [u, r] of [[0.13, 0.13], [0.3, 0.1], [0.64, 0.13]]) m.tube(zs.map((z) => skin(z, u, s, 0.05)), r, S(d, 5, 3));
      m.set({ gloss: 0 });
      for (let z = Math.ceil((za - 1) / 4.6) * 4.6 + 1.5; z < zb; z += 4.6) { // round portholes
        if (z > PROW - 7 || z < STERN + 4) continue;
        const p = skin(z, 0.45, s, 0.02), q = skin(z, 0.53, s, 0.02), r = skin(z + 0.5, 0.45, s, 0.02);
        const down = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), fwd = unit([r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
        let n = unit([down[1] * fwd[2] - down[2] * fwd[1], down[2] * fwd[0] - down[0] * fwd[2], down[0] * fwd[1] - down[1] * fwd[0]]);
        if (n[0] * s < 0) n = [-n[0], -n[1], -n[2]];
        const off = (k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k], up = [-down[0], -down[1], -down[2]];
        m.color(GOLD, 0.45); picture(m, off(0.14), fwd, up, n, circle(0.72, S(d, 16, 9)));
        m.color(GLOW, 0.95); picture(m, off(0.19), fwd, up, n, circle(0.52, S(d, 16, 9)));
        if (d === 0) { m.color(CREAM, 0.3); picture(m, off(0.22), fwd, up, n, [[-0.52, -0.05], [0.52, -0.05], [0.52, 0.05], [-0.52, 0.05]]); picture(m, off(0.23), fwd, up, n, [[-0.05, -0.52], [0.05, -0.52], [0.05, 0.52], [-0.05, 0.52]]); }
      }
    } else {
      for (let z = Math.ceil((za - 1) / 9) * 9 + 1; z < zb; z += 9) {
        if (z > PROW - 7 || z < STERN + 4) continue;
        const p = skin(z, 0.45, s, 0.18);
        m.color(GLOW, 0.95); picture(m, p, [0, 0, 1], [0, 1, 0], [s, -0.3, 0], circle(0.8, 6));
      }
    }
  }
}

/** how far out the cabins reach at z: the planks stop there */
const cabinHalf = (z) => {
  for (const [id, r] of Object.entries(ROOMS)) if (z > r.z0 - WALL && z < r.z1 + WALL) return r.x + (id === 'bridge' ? WALL : WALL);
  return 0;
};
function planks(m, d, za, zb) {
  const zs = [za];
  for (const r of Object.values(ROOMS)) for (const z of [r.z0 - WALL / 2, r.z1 + WALL / 2]) if (z > za && z < zb) zs.push(z);
  for (let z = za + S(d, 1.5, 3, 7); z < zb; z += S(d, 1.5, 3, 7)) zs.push(z);
  zs.push(zb); zs.sort((a, b) => a - b);
  for (let j = 0; j + 1 < zs.length; j++) {
    const z0 = zs[j], z1 = zs[j + 1]; if (z1 - z0 < 0.04) continue;
    const rh = cabinHalf((z0 + z1) / 2), w0 = deckHalf(z0), w1 = deckHalf(z1), PL = S(d, 1.15, 2.3, 24);
    for (let k = Math.floor(-BEAM / PL); k < Math.ceil(BEAM / PL); k++) {
      for (const [lo, hi] of rh ? [[-99, -rh], [rh, 99]] : [[-99, 99]]) {
        const a = Math.max(k * PL, lo), b = Math.min((k + 1) * PL, hi); if (b - a < 1e-3) continue;
        const x = (v, w) => clamp(v, -w, w), a0 = x(a, w0), b0 = x(b, w0), a1 = x(a, w1), b1 = x(b, w1);
        if (b0 - a0 < 1e-3 && b1 - a1 < 1e-3) continue;
        const cx = (a0 + b0) / 2, cz = (z0 + z1) / 2, near = LAMPS.reduce((q, [x, z]) => Math.min(q, Math.hypot(x - cx, z - cz)), 9);
        m.glow = Math.max(0, 1 - near / 5) * 0.55;
        m.color(d === 2 ? mix(WOOD, WOOD2, 0.4) : k & 1 ? WOOD : mix(WOOD, WOOD2, 0.55), 0.12);
        face(m, [a0, 0, z0], [b0, 0, z0], [b1, 0, z1], [a1, 0, z1], [0, 1, 0]);
      }
    }
  }
  if (d === 0) for (const r of Object.values(ROOMS)) for (const s of [-1, 1]) { // a ribbon inlay beside the walls
    const z0 = Math.max(za, r.z0), z1 = Math.min(zb, r.z1); if (z1 <= z0) continue;
    m.color(BLUSH, 0.2); face(m, [s * (r.x + 0.55), 0.012, z0], [s * (r.x + 0.8), 0.012, z0], [s * (r.x + 0.8), 0.012, z1], [s * (r.x + 0.55), 0.012, z1], [0, 1, 0]);
  }
}

/** the parts of the deck's edge that lie between za and zb, each an unbroken line of points */
function edgeRuns(pts, za, zb) {
  const n = pts.length, inside = (k) => pts[k % n][1] >= za - 1e-6 && pts[k % n][1] < zb - 1e-6, runs = [];
  let first = 0; while (first < n && inside(first)) first++;
  for (let i = 0; i < n; i++) {
    const k = (first + i) % n; if (!inside(k)) continue;
    const last = runs[runs.length - 1];
    if (last && last.next === k) { last.p.push(pts[(k + 1) % n]); last.next = (k + 1) % n; }
    else runs.push({ p: [pts[k], pts[(k + 1) % n]], next: (k + 1) % n });
  }
  return runs.map((r) => r.p);
}
function railing(m, d, za, zb) {
  if (d < 2) for (const line of edgeRuns(deckEdge(S(d, 1.7, 3.4), 0.14), za, zb)) {
    for (let k = 0; k + 1 < line.length; k++) {
      const [x, z] = line[k];
      m.color(CREAM, 0.2).lathe(x, 0, z, [[0, 0.13], [0.14, 0.075], [0.45, 0.115], [0.9, 0.07]], S(d, 5, 4), { capB: false });
      if (d === 0 && k % 3 === 0) m.set({ gloss: 0.9 }).color(GOLD, 0.3).ball(x, 1.09, z, 0.13, 0.13, 0.13, 6, 4).set({ gloss: 0 });
    }
    m.set({ gloss: 0.9 }).color(GOLD, 0.3).tube(line.map(([x, z]) => [x, 0.95, z]), 0.085, S(d, 5, 3)).set({ gloss: 0 });
    if (d === 0) {
      const wave = line.flatMap(([x, z], k) => (k + 1 < line.length ? [[x, 0.56, z], [(x + line[k + 1][0]) / 2, 0.4, (z + line[k + 1][1]) / 2]] : [[x, 0.56, z]]));
      m.color(BLUSH, 0.25).tube(wave, 0.038, 3);
    }
  }
  // the golden edge of the deck
  m.set({ gloss: 0.8 }).color(GOLD, 0.4);
  for (const line of edgeRuns(deckEdge(S(d, 1.7, 3.4, 7), 0), za, zb)) m.tube(line.map(([x, z]) => [x, d === 2 ? 0.35 : -0.02, z]), S(d, 0.2, 0.22, 0.3), S(d, 5, 3, 3));
  m.set({ gloss: 0 });
}

function lampPosts(m, d, za, zb) {
  if (d === 2) return;
  for (const [x, z] of LAMPS) {
    if (z < za || z >= zb) continue;
    m.color(deep(C.lilac, 0.15), 0.25).lathe(x, 0, z, [[0, 0.3], [0.15, 0.24], [0.3, 0.09], [LAMP_H - 0.1, 0.065], [LAMP_H, 0.16]], S(d, 9, 5), { capB: false });
    if (d === 0) { m.set({ gloss: 0.8 }).color(GOLD, 0.3).torus(x, 0.95, z, 0.12, 0.04, 8, 4, 0, TAU, 'y'); m.set({ gloss: 0 }); }
    m.color(GOLD, 0.35).lathe(x, LAMP_H + 0.56, z, [[0, 0.36], [0.1, 0.24], [0.3, 0.04]], S(d, 10, 6), { capB: false });
  }
}

/** things to stand beside on the promenade, hugging the cabin walls so the walk stays wide */
function deckThings(m, d, za, zb) {
  if (d === 2) return;
  const here = (z) => z >= za && z < zb;
  for (const [z, col] of [[-23.2, C.peach], [-14.9, C.lilac], [-7, C.sky], [6.2, C.mint], [18.4, C.butter]]) for (const s of [-1, 1]) if (here(z)) planter(m, s * 8.85, 0, z, 1.05, col, d);
  for (const z of [-19.5, -11, 12.3]) for (const s of [-1, 1]) if (here(z)) bench(m, d, s, z);
}
/** a garden bench with its back to the cabin wall: rounded seat, curled arms, a heart in the back */
function bench(m, d, s, z) {
  const c = s * 9.0, back = s * 8.52, mint = mix(C.mint, C.white, 0.15);
  m.color(mint, 0.28); rbox(m, c, 0.34, z, 0.86, 0.17, 2.5, { seg: S(d, 16, 10), bevel: 0.07 });
  m.color(CREAM, 0.28);
  for (const q of [-1.05, 1.05]) for (const x of [c - 0.3, c + 0.3]) m.lathe(x, 0, z + q, [[0, 0.11], [0.1, 0.06], [0.36, 0.08]], S(d, 8, 5), { capB: false });
  const n = S(d, 12, 6), top = (t) => 1.05 + Math.sin(t * Math.PI) * 0.32;
  m.color(mint, 0.28).tube(Array.from({ length: n + 1 }, (_, k) => [back, top(k / n), z - 1.18 + (2.36 * k) / n]), 0.09, S(d, 6, 4));
  for (const q of [-0.95, -0.55, 0.55, 0.95]) m.color(CREAM, 0.3).cyl(back, 0.48, z + q, 0.05, top((q + 1.18) / 2.36) - 0.5, S(d, 6, 4));
  m.color(C.rose, 0.4); picture(m, [back + s * 0.02, 0.92, z], [0, 0, 1], [0, 1, 0], [s, 0, 0], heartOutline(0.3, S(d, 18, 10)));
  picture(m, [back - s * 0.02, 0.92, z], [0, 0, 1], [0, 1, 0], [-s, 0, 0], heartOutline(0.3, S(d, 18, 10)));
  for (const q of [-1.22, 1.22]) {
    m.set({ gloss: 0.8 }).color(GOLD, 0.35).tube([[back, 1.05, z + q], [c, 0.82, z + q], [c + s * 0.34, 0.78, z + q], [c + s * 0.34, 0.5, z + q]], 0.055, S(d, 5, 3));
    if (d === 0) m.ball(c + s * 0.34, 0.8, z + q, 0.1, 0.1, 0.1, 6, 4);
    m.set({ gloss: 0 });
  }
  if (d === 0) pillow(m, c - s * 0.1, 0.5, z - 0.75, 0.55, 0.45, 0.22, C.butter, Math.PI / 2, d);
}

export function hullBow(m, d) {
  skinBands(m, d, 12, PROW); planks(m, d, 12, PROW); railing(m, d, 12, PROW + 1); lampPosts(m, d, 12, PROW); deckThings(m, d, 12, PROW); pylon(m, d, 17);
  if (d < 2) m.color(CREAM, 0.3).cyl(0, 1.6, PROW + 4.6, 0.06, 1.75, 5);
  // the prow: a heart to stand on and wave, a bowsprit and a golden swan
  m.color(GOLD, 0.45); rug(m, 0, 0.014, 32.4, heartOutline(1.75, S(d, 30, 16, 10)));
  m.color(ROSE, 0.35); rug(m, 0, 0.028, 32.4, heartOutline(1.45, S(d, 30, 16, 10)));
  if (d === 0) { m.color(CREAM, 0.3); rug(m, 0, 0.042, 32.4, starOutline(0.55, 0.26)); }
  m.set({ gloss: 0.6 }).color(CREAM, 0.25).tube([[0, -0.7, PROW - 1.4], [0, 0.1, PROW + 1.5], [0, 1.5, PROW + 4.6]], S(d, 0.34, 0.36, 0.4), S(d, 8, 5, 4), 0.1);
  m.set({ gloss: 1 }).color(GOLD, 0.45).ball(0, 1.62, PROW + 4.75, 0.34, 0.34, 0.34, S(d, 12, 8, 5), S(d, 8, 5, 4));
  const g = S(d, 16, 9, 6), r = S(d, 11, 6, 4);
  m.ball(0, -2.3, PROW + 0.5, 0.95, 0.85, 1.5, g, r);
  m.tube([[0, -2.1, PROW + 1.5], [0, -1.6, PROW + 2.3], [0, -0.75, PROW + 2.35], [0, -0.3, PROW + 2.0]], 0.36, S(d, 9, 6, 4), 0.22);
  m.ball(0, -0.2, PROW + 2.2, 0.4, 0.38, 0.52, g, r);
  if (d < 2) {
    m.color(C.peach, 0.3).ball(0, -0.3, PROW + 2.75, 0.14, 0.11, 0.3, 8, 5);
    m.color(C.plum); for (const s of [-1, 1]) m.ball(s * 0.33, -0.1, PROW + 2.35, 0.07, 0.09, 0.07, 6, 4);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { // wings swept back along the bows
      m.color(k === 1 ? CREAM : mix(GOLD, W, 0.25), 0.4).loft([
        { p: [s * 0.7, -2.0 - k * 0.45, PROW + 0.3], rx: 0.3, rz: 0.12 }, { p: [s * (2.0 + k * 0.1), -1.3 - k * 0.6, PROW - 1.6], rx: 0.42, rz: 0.1 },
        { p: [s * (3.2 - k * 0.2), -0.7 - k * 0.75, PROW - 3.6 + k * 0.5], rx: 0.04, rz: 0.03 },
      ], S(d, 8, 5));
    }
  }
  m.set({ gloss: 0 });
}
/** a golden arm from the side of the hull out to where a propeller turns */
function pylon(m, d, z) {
  if (d === 2) { m.color(GOLD, 0.35); for (const s of [-1, 1]) m.tube([[s * 10.4, -2.3, z - 0.8], [s * 13.7, -2.3, z - 0.8]], 0.45, 3); return; }
  for (const s of [-1, 1]) {
    m.set({ gloss: 0.8 }).color(GOLD, 0.35).tube([[s * 9.8, -2.9, z - 1.1], [s * 12.0, -2.5, z - 1.0], [s * 13.6, -2.3, z - 0.9]], 0.34, S(d, 7, 4), 0.26);
    m.color(C.rose, 0.3).loft([{ p: [s * 13.7, -2.3, z - 2.4], rx: 0.06 }, { p: [s * 13.7, -2.3, z - 1.7], rx: 0.48 }, { p: [s * 13.7, -2.3, z - 0.9], rx: 0.55 }, { p: [s * 13.7, -2.3, z - 0.35], rx: 0.3 }], S(d, 12, 7));
    m.set({ gloss: 0 });
    if (d === 0) m.color(CREAM, 0.3).torus(s * 13.7, -2.3, z - 1.25, 0.55, 0.06, 16, 4);
  }
}
export function hullMid(m, d) {
  skinBands(m, d, -12, 12); planks(m, d, -12, 12); railing(m, d, -12, 12); lampPosts(m, d, -12, 12); deckThings(m, d, -12, 12);
}
export function hullStern(m, d) {
  skinBands(m, d, STERN, -12); planks(m, d, STERN, -12); railing(m, d, STERN - 1, -12); lampPosts(m, d, STERN, -12); deckThings(m, d, STERN, -12); pylon(m, d, -16);
  if (d < 2) for (const s of [-1, 1]) m.color(CREAM, 0.3).cyl(s * 6.6, LAMP_H + 0.8, -28, 0.06, 1.7, 5);
  // the great stern lantern under the tail, and the arch where the slide begins
  m.set({ gloss: 0.8 }).color(GOLD, 0.35).tube([[0, -1, STERN + 1.2], [0, -1.6, STERN - 0.4], [0, -2.8, STERN - 0.6]], 0.2, S(d, 6, 4, 3));
  m.color(GLOW, 1).ball(0, -3.7, STERN - 0.6, 0.85, 1.0, 0.85, S(d, 16, 9, 6), S(d, 10, 6, 4));
  m.color(GOLD, 0.35); for (const y of [-2.75, -4.7]) m.lathe(0, y, STERN - 0.6, [[0, 0.5], [0.2, 0.2]], S(d, 12, 7, 5));
  if (d < 2) {
    m.color(ROSE, 0.3).tube(Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI; return [-Math.cos(a) * 1.5, 1.1 + Math.sin(a) * 2.1, -28.7]; }), 0.17, S(d, 7, 4));
    for (const s of [-1, 1]) m.color(CREAM, 0.3).cyl(s * 1.5, 0, -28.7, 0.14, 1.15, S(d, 8, 5));
    m.color(GOLD, 0.7).extrude(starOutline(0.5, 0.24), 0.18, 0, 3.55, -28.7);
    m.color(CREAM, 0.3); // a telescope on three legs, peeping over the side
    for (const a of [0, 2.1, 4.2]) m.tube([[-5.6 + Math.sin(a) * 0.55, 0, -25.8 + Math.cos(a) * 0.55], [-5.6, 1.15, -25.8]], 0.055, 4);
    m.set({ gloss: 1 }).color(GOLD, 0.35).tube([[-5.2, 1.12, -25.55], [-6.3, 1.5, -26.3]], 0.14, S(d, 10, 6), 0.21);
    cushion(m, 5.6, 0, -26, 0.85, 0.42, C.lilac, d); cushion(m, 4.2, 0, -27.3, 0.65, 0.36, C.butter, d);
  }
  m.set({ gloss: 0 });
}

// ================================================================ what stands on the ground below
/** the petal lift's landing bed (the petals themselves float: src/game/airship-parts.js) */
export function liftBed(m, d) {
  const n = S(d, 40, 22, 12);
  m.color(mix(LEAF, C.mint, 0.5)).lathe(0, 0, 0, [[-0.2, 3.7], [0.05, 3.6], [0.09, 0.05]], n);
  m.color(CREAM, 0.15); ringFlat(m, 0, 0.11, 0, 2.95, 3.3, n);
  for (let k = 0; k < S(d, 16, 10, 6); k++) {
    const a = (k / S(d, 16, 10, 6)) * TAU, x = Math.sin(a) * 3.55, z = Math.cos(a) * 3.55;
    m.color(RAINBOW[k % 6], 0.25).ball(x, 0.16, z, 0.3, 0.2, 0.3, S(d, 9, 6, 4), S(d, 6, 4, 3));
  }
  m.color(BUTTER, 0.4); rug(m, 0, 0.12, 0, starOutline(1.0, 0.48));
  // a tall signpost: a golden arrow up to a star
  const h = 3.4;
  m.color(CREAM).lathe(-3.6, -0.3, 0, [[0, 0.3], [0.45, 0.14], [h, 0.1]], S(d, 10, 6, 5), { capB: false });
  if (d < 2) for (let k = 0; k < 6; k++) m.color(ROSE).torus(-3.6, 0.5 + k * 0.45, 0, 0.12, 0.04, 8, 4, 0, TAU, 'y');
  m.set({ gloss: 1 }).color(GOLD, 0.5).extrude([[0, 1.0], [-0.75, 0.15], [-0.3, 0.15], [-0.3, -0.55], [0.3, -0.55], [0.3, 0.15], [0.75, 0.15]], 0.25, -3.6, h + 0.55, 0);
  m.color(GOLD, 0.8).extrude(starOutline(0.45, 0.22), 0.2, -3.6, h + 2.1, 0).set({ gloss: 0 });
}
/** the launch flower: a great springy bloom that flings you up to the deck */
export function launchFlower(m, d) {
  const n = S(d, 30, 18, 8);
  m.color(mix(LEAF, C.mint, 0.3)).lathe(0, 0, 0, [[-0.2, 3.1], [0.06, 3.0], [0.1, 0.05]], n);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * TAU, P = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    m.color(k & 1 ? ROSE : C.blush, 0.3).loft([
      { p: P(0.5, 0.2), rx: 0.5, rz: 0.18 }, { p: P(1.8, 0.45), rx: 1.05, rz: 0.17 }, { p: P(2.75, 0.95), rx: 0.75, rz: 0.13 }, { p: P(3.25, 1.7), rx: 0.08, rz: 0.04 },
    ], S(d, 10, 7, 4));
    if (d < 2) m.color(LEAF).loft([{ p: P(0.8, 0.12), rx: 0.4, rz: 0.08 }, { p: P(2.6, 0.22), rx: 0.55, rz: 0.07 }, { p: P(3.7, 0.12), rx: 0.04, rz: 0.03 }], S(d, 8, 5));
  }
  m.set({ gloss: 0.5 }).color(BUTTER, 0.4).lathe(0, 0, 0, [[0.2, 1.45], [0.45, 1.4], [0.62, 1.0], [0.66, 0.05]], n);
  m.color(GOLD, 0.45).torus(0, 0.5, 0, 1.42, 0.14, S(d, 30, 16, 8), S(d, 7, 5, 4), 0, TAU, 'y');
  m.set({ gloss: 0 });
  if (d === 0) for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 0.2 * Math.sqrt(k + 0.5); m.color(C.peach, 0.3).ball(Math.sin(a) * r, 0.68, Math.cos(a) * r, 0.1, 0.08, 0.1, 6, 4); }
  if (d < 2) for (let k = 0; k < 3; k++) { // arrows of light curling upward
    m.color(W, 0.9).extrude([[0, 0.4], [-0.4, -0.05], [0, 0.08], [0.4, -0.05]], 0.08, 0, 2.1 + k * 0.7, 0);
  }
}
/** the helter-skelter: a rainbow chute wound down a candy pole. Local space: the pole stands at the origin */
export function slide(m, d, low, floor) {
  // `low` = the ground at the end, ship space; `floor` = the deck's height above this prop's own ground
  const pts = slidePath(low, S(d, 64, 36, 13)).map(([x, y, z]) => [x, y + floor, z + 41]);
  const n = pts.length, frame = pts.map((p, k) => {
    const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return { p, r: [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l] };
  });
  const prof = [[-1.45, 0.75], [-1.15, 0.12], [-0.55, -0.05], [0.55, -0.05], [1.15, 0.12], [1.45, 0.75]];
  const at = (f, [side, up]) => [f.p[0] + f.r[0] * side, f.p[1] + up, f.p[2] + f.r[2] * side];
  const per = S(d, 2, 1, 1);
  for (let k = 0; k + 1 < n; k++) {
    const col = RAINBOW[Math.floor(k / per) % 6];
    m.set({ gloss: 0.6 });
    for (let i = 0; i + 1 < prof.length; i++) {
      const a = at(frame[k], prof[i]), b = at(frame[k], prof[i + 1]), c = at(frame[k + 1], prof[i + 1]), e = at(frame[k + 1], prof[i]);
      m.color(i === 2 ? pale(col, 0.35) : i === 0 || i === 4 ? col : pale(col, 0.18), 0.28);
      m.quad(a, b, c, e, true);
    }
    m.set({ gloss: 0 });
  }
  if (d < 2) for (const side of [-1.45, 1.45]) { m.set({ gloss: 0.9 }).color(GOLD, 0.35).tube(frame.map((f) => at(f, [side, 0.77])), 0.1, S(d, 5, 3)).set({ gloss: 0 }); }
  // the pole, striped like a stick of candy, with a star on top and arms out to the chute
  const top = floor + 4.5, g = S(d, 16, 10, 7);
  m.color(CREAM, 0.15).lathe(0, -0.6, 0, [[0, 2.2], [0.8, 1.7], [1.3, 0.85], [top, 0.6]], g, { capB: false });
  const stripes = S(d, 48, 28, 9), turns = top / 3.6;
  for (let j = 0; j < S(d, 2, 1, 1); j++) m.color(ROSE, 0.3).tube(Array.from({ length: stripes + 1 }, (_, k) => {
    const u = k / stripes, a = u * turns * TAU + j * Math.PI, r = lerp(0.88, 0.63, u);
    return [Math.sin(a) * r, 0.8 + u * (top - 1.4), Math.cos(a) * r];
  }), 0.2, S(d, 5, 3, 3));
  if (d < 2) for (let k = 6; k < n - 8; k += S(d, 14, 8)) {
    const q = pts[k];
    if (q[1] < 3) continue;
    m.color(GOLD, 0.25).tube([[0, q[1] - 2.4, 0], [q[0] * 0.55, q[1] - 0.8, q[2] * 0.55], [q[0], q[1] - 0.1, q[2]]], 0.11, S(d, 5, 3));
  }
  m.set({ gloss: 1 }).color(GOLD, 0.6).ball(0, top + 0.3, 0, 0.75, 0.75, 0.75, S(d, 14, 8, 6), S(d, 9, 6, 4));
  m.color(GOLD, 0.85).extrude(starOutline(1.5, 0.7), 0.4, 0, top + 2.2, 0).set({ gloss: 0 });
}
