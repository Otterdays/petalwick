// Shapes for Coral Crown Lagoon: curved surfaces, shells, conch roofs, corals, ramps.
// Everything here only feeds a MeshBuilder, so it runs in node too.
import { TAU, rng } from '../../core/math.js';
import { hex, mix, C } from '../../brand.js';
import { windowPane } from '../props.js';

export const W = C.white, GOLD = C.gold;
export const CORAL = hex('#FF7F9D'), APRICOT = hex('#FFA77E'), TURQ = hex('#5FD6D0'), AQUA = hex('#A5EFE2'),
  PEARL = hex('#FFF1FA'), PINK = hex('#FFC4D8'), SAND = hex('#FFE3BC'), SAND2 = hex('#F2C597'), WOOD = hex('#E3B091'),
  WOOD2 = hex('#C98F80'), LAGOON = hex('#7BE3EE'), LEAF = hex('#5FD3A5'), LEAF2 = hex('#9BE89A'), INK = hex('#3A1F33');
export const RAINBOW = [C.rose, C.peach, C.butter, C.mint, C.sky, C.lilac];
export const REEF = [CORAL, C.lilac, TURQ, APRICOT, C.rose, C.butter];
export const S = (d, a, b, c) => (d === 0 ? a : d === 1 ? b : c);

/**
 * A smooth surface from a function. P(u, v) -> [x, y, z] with u, v in 0..1; its front is where u x v points.
 * col is a colour or (u, v) -> colour. flip turns it inside out. Both sides: call twice.
 */
export function grid(m, nu, nv, P, col, flip = false) {
  const base = m.count, e = 1e-3, clip = (t) => Math.min(1 - e, Math.max(e, t));
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = P(u, v), cv = clip(v);
    const a = P(u - e, cv), b = P(u + e, cv), c = P(u, cv - e), d = P(u, cv + e);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1, s = flip ? -1 : 1;
    m.v(p[0], p[1], p[2], s * nx / l, s * ny / l, s * nz / l, u, v, typeof col === 'function' ? col(u, v) : col);
  }
  const w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = base + j * w + i, b = a + 1, c = a + w + 1, d = a + w;
    if (flip) { m.tri(a, c, b); m.tri(a, d, c); } else { m.tri(a, b, c); m.tri(a, c, d); }
  }
}

/** a tube with open ends, for stems whose ends are buried or capped by a bud: a third cheaper than m.tube */
export const stem = (m, pts, r, seg, r2 = r) => m.loft(pts.map((p, k) => ({ p, rx: r + (r2 - r) * (k / (pts.length - 1)) })), seg, { capA: false, capB: false });

/** a scallop shell standing in the x-y plane, hinge at the origin, fanning up, ribbed, both sides */
export function shell(m, d, { R, half = 1.35, ribs = 9, depth = R * 0.22, col, col2 = W, back = null, rim = GOLD, xf = (p) => p, nv = null }) {
  const nu = S(d, ribs * 3, ribs * 2, ribs), n = nv ?? S(d, 6, 3, 2);
  const P = (u, v) => {
    const a = (u * 2 - 1) * half, wave = Math.abs(Math.sin(u * ribs * Math.PI)), r = R * v * (1 - 0.07 * (1 - wave));
    const z = depth * Math.sin(v * Math.PI * 0.55) - depth * 0.25 * v * (1 - wave) - depth * 0.5 * v * v * (u * 2 - 1) ** 2;
    return xf([Math.sin(a) * r, Math.cos(a) * r * 0.92 + R * 0.06 * v, -z]);
  };
  const tone = (base) => (u, v) => mix(mix(base, col2, Math.abs(Math.sin(u * ribs * Math.PI)) * 0.55 * v + (1 - v) * 0.2), C.plum, (1 - v) * 0.1);
  // the hollow side faces +z: the ribs curve backwards from the hinge
  grid(m, nu, n, P, tone(col));
  grid(m, nu, n, P, tone(back || mix(col, C.plum, 0.12)), true);
  if (rim && d < 2) {
    const pts = []; for (let k = 0; k <= nu; k++) pts.push(P(k / nu, 1));
    m.color(rim, 0.1).set({ gloss: 0.8 }); stem(m, pts, R * 0.028, S(d, 5, 3, 3)); m.set({ gloss: 0 });
    m.color(col).ball(...P(0.5, 0.02), R * 0.14, R * 0.1, R * 0.09, S(d, 8, 5, 4), S(d, 5, 4, 3));
  }
}

/** a spiral sea-shell roof: ridges wind up to the point */
export function conch(m, d, { x = 0, y = 0, z = 0, r, h, turns = 1.6, ribs = 4, col, col2, tip = true }) {
  const seg = S(d, 24, 14, 8), rings = S(d, 14, 8, 4);
  const ridge = (u, v) => Math.cos(u * TAU * ribs - v * turns * TAU);
  grid(m, seg, rings, (u, v) => {
    const th = u * TAU, t = Math.min(1, Math.max(0, v)), R = r * Math.pow(1 - t, 0.85) * (1 + 0.13 * ridge(u, t) * (d === 2 ? 0.4 : 1)) + 0.012;
    return [x + Math.sin(th) * R, y + h * t, z + Math.cos(th) * R];
  }, (u, v) => mix(mix(col, col2, Math.max(0, ridge(u, v)) * 0.85), W, v * 0.22));
  if (tip && d < 2) { m.set({ gloss: 1, sparkle: 0.8 }).color(PEARL, 0.35).ball(x, y + h + r * 0.08, z, r * 0.13, r * 0.13, r * 0.13, S(d, 8, 5, 5), S(d, 5, 4, 4)); m.set({ gloss: 0, sparkle: 0 }); }
}

export const pearl = (m, d, x, y, z, r, col = PEARL, glow = 0.3) => {
  m.set({ gloss: 1, sparkle: 0.7 }).color(col, glow).ball(x, y, z, r, r, r, S(d, r > 0.6 ? 18 : r > 0.25 ? 8 : 6, r > 0.6 ? 10 : 5, 5), S(d, r > 0.6 ? 12 : r > 0.25 ? 6 : 4, r > 0.6 ? 7 : 3, 3), (cp) => mix(col, C.blush, Math.max(0, -cp) * 0.45));
  m.set({ gloss: 0, sparkle: 0 });
};

/** an arched window that glows at night, facing +z. Near: a frame and a pane; further off just the light */
export function window_(m, d, x, y, z, w, h) {
  if (d > 1) return;
  if (d === 0) { windowPane(m, x, y, z, w, h, 1); return; }
  m.color(hex('#FFE7A6'), 0.95).quad([x - w / 2, y - h / 2, z + 0.08], [x + w / 2, y - h / 2, z + 0.08], [x + w / 2, y + h * 0.4, z + 0.08], [x - w / 2, y + h * 0.4, z + 0.08]);
}

/** a soft branching coral, about h tall */
export function branch(m, d, x, y, z, h, col, seed = 1) {
  if (d > 1) { m.color(col).ball(x, y + h * 0.5, z, h * 0.26, h * 0.5, h * 0.26, 5, 3); return; }
  const r = rng(seed * 997 + 13), hi = mix(col, W, 0.45), g = S(d, 5, 3, 3);
  m.set({ gloss: 0.35 });
  m.color(mix(col, C.plum, 0.12)); stem(m, [[x, y - 0.2, z], [x, y + h * 0.28, z]], h * 0.13, g, h * 0.1);
  const n = S(d, 5, 3, 3), a0 = r() * TAU;
  for (let k = 0; k < n; k++) {
    const a = a0 + k * 2.4, out = h * (0.2 + r() * 0.2), top = h * (0.62 + r() * 0.38), bx = x + Math.cos(a) * out, bz = z + Math.sin(a) * out;
    const elbow = [x + Math.cos(a) * out * 0.75, y + top * 0.55, z + Math.sin(a) * out * 0.75];
    m.color(col); stem(m, [[x, y + h * 0.2, z], elbow, [bx, y + top, bz]], h * 0.085, g, h * 0.052);
    m.color(hi, 0.12).ball(bx, y + top, bz, h * 0.078, h * 0.078, h * 0.078, S(d, 5, 5, 4), S(d, 4, 3, 3));
    if (d === 0 && k % 2 === 0) {
      const tx = bx + Math.cos(a + 1.3) * h * 0.14, tz = bz + Math.sin(a + 1.3) * h * 0.14;
      m.color(col); stem(m, [elbow, [tx, y + top * 0.86, tz]], h * 0.05, 4, h * 0.035);
      m.color(hi, 0.12).ball(tx, y + top * 0.86, tz, h * 0.052, h * 0.052, h * 0.052, 5, 4);
    }
  }
  m.set({ gloss: 0 });
}

/** a flat sea fan facing +z: a scalloped web with veins fanning across it */
export function fan(m, d, x, y, z, h, col, seed = 1) {
  if (d > 1) { m.color(col).ball(x, y + h * 0.55, z, h * 0.45, h * 0.45, h * 0.08, 6, 3); return; }
  const lean = (rng(seed * 631 + 7)() - 0.5) * 0.25, veins = S(d, 7, 5, 4);
  m.color(mix(col, C.plum, 0.12)); stem(m, [[x, y - 0.2, z], [x, y + h * 0.24, z]], h * 0.075, S(d, 5, 3, 3), h * 0.05);
  const P = (u, v) => {
    const a = (u * 2 - 1) * 1.28 + lean * v, wave = Math.abs(Math.sin(u * veins * Math.PI)), L = h * (0.66 + 0.22 * Math.cos(a * 1.1)) * (0.9 + 0.1 * wave);
    return [x + Math.sin(a) * L * v * 1.08, y + h * 0.18 + Math.cos(a) * L * v * 0.95, z + Math.sin(u * 9 + seed) * h * 0.05 * v];
  };
  const tone = (u, v) => mix(mix(col, C.plum, 0.16 * (1 - v)), W, Math.max(0, v - 0.55) * 0.9 + (Math.floor(v * 4.99) & 1) * 0.14);
  const nu = S(d, veins * 3, veins * 2, veins), nv = S(d, 4, 2, 2);
  m.set({ sway: 0.08 });
  grid(m, nu, nv, P, tone, true); grid(m, nu, nv, (u, v) => { const [a, b, c] = P(u, v); return [a, b, c - h * 0.012]; }, tone);
  if (d === 0) for (let k = 0; k < veins; k++) {
    const u = (k + 0.5) / veins, up = (v) => { const [a, b, c] = P(u, v); return [a, b, c + h * 0.022]; };
    m.color(mix(col, W, 0.5), 0.1); stem(m, [up(0.05), up(0.5), up(0.97)], h * 0.024, 3, h * 0.012);
    m.ball(...up(0.99), h * 0.035, h * 0.035, h * 0.035, 4, 3);
  }
  m.set({ sway: 0 });
}

export function anemone(m, d, x, y, z, s, col, seed = 1) {
  if (d > 1) { m.color(col).ball(x, y + s * 0.6, z, s * 0.6, s * 0.7, s * 0.6, 5, 3); return; }
  const r = rng(seed * 389 + 5), hi = mix(col, W, 0.55);
  m.color(mix(col, C.plum, 0.18)).lathe(x, y - 0.15, z, [[0, s * 0.5], [s * 0.45, s * 0.42], [s * 0.6, s * 0.5]], S(d, 10, 7, 5));
  const n = S(d, 10, 6, 5);
  for (let k = 0; k < n; k++) {
    const a = k * 2.4, q = Math.sqrt((k + 0.5) / n), L = s * (0.55 + r() * 0.35);
    const bx = x + Math.cos(a) * q * s * 0.4, bz = z + Math.sin(a) * q * s * 0.4, tx = bx + Math.cos(a) * q * L * 0.8, tz = bz + Math.sin(a) * q * L * 0.8, ty = y + s * 0.45 + L * (1.05 - q * 0.6);
    m.set({ sway: 0.25 }).color(k & 1 ? col : mix(col, W, 0.2)); stem(m, [[bx, y + s * 0.35, bz], [(bx + tx) / 2, (y + s * 0.4 + ty) / 2 + L * 0.18, (bz + tz) / 2], [tx, ty, tz]], s * 0.09, S(d, 4, 3, 3), s * 0.06);
    m.color(hi, 0.3).ball(tx, ty, tz, s * 0.088, s * 0.088, s * 0.088, S(d, 5, 4, 4), S(d, 4, 3, 3));
    m.set({ sway: 0 });
  }
}

export function starfish(m, d, x, y, z, s, col, turn = 0) {
  if (d > 1) return;
  for (let k = 0; k < 5; k++) {
    const a = turn + (k / 5) * TAU;
    m.color(col).tube([[x, y + s * 0.12, z], [x + Math.sin(a) * s * 0.55, y + s * 0.09, z + Math.cos(a) * s * 0.55], [x + Math.sin(a) * s, y + s * 0.05, z + Math.cos(a) * s]], s * 0.24, S(d, 5, 4, 3), s * 0.07);
  }
  m.color(mix(col, W, 0.25)).ball(x, y + s * 0.14, z, s * 0.28, s * 0.18, s * 0.28, S(d, 6, 5, 4), S(d, 4, 4, 3));
}

// ---------------------------------------------------------------- ramps and rails
/** a straight ramp from [x, z, height] up to [x, z, height], as walkable slabs no more than 0.28 m apart */
export function ramp(a, b, w) {
  const [ax, az, ah] = a, [bx, bz, bh] = b, dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
  const n = Math.max(1, Math.ceil((bh - ah) / 0.28 - 1e-6)), ry = Math.atan2(dx, dz);
  return Array.from({ length: n }, (_, k) => {
    const q = (k + 0.5) / n;
    return { x: ax + dx * q, z: az + dz * q, ry, hx: w / 2, hz: L / n / 2 + 0.06, top: ah + ((bh - ah) * (k + 1)) / n };
  });
}
/** solids of a ramp. base: where the filled part starts; over water or air, steps are thin */
export const stepSolids = (steps, base = null) => steps.map((q) => ({ x: q.x, z: q.z, ry: q.ry, hx: q.hx, hz: q.hz, y0: base ?? q.top - 0.45, y1: q.top, platform: 1 }));
export const railSolids = (steps, sides = [-1, 1], high = 0.85) => steps.flatMap((q) => sides.map((side) => {
  const off = side * (q.hx + 0.12);
  return { x: q.x + Math.cos(q.ry) * off, z: q.z - Math.sin(q.ry) * off, ry: q.ry, hx: 0.12, hz: q.hz, y0: q.top - 0.45, y1: q.top + high };
}));

/** draw a ramp of slabs; base fills it in down to that height */
export function drawSteps(m, d, steps, { base = null, cols = [WOOD, SAND], thick = 0.3 } = {}) {
  const stride = S(d, 1, 3, 6);
  for (let k = 0; k < steps.length; k += stride) {
    const g = steps.slice(k, k + stride), top = d === 0 ? g[0].top : (g[0].top + g[g.length - 1].top) / 2;
    const cx = (g[0].x + g[g.length - 1].x) / 2, cz = (g[0].z + g[g.length - 1].z) / 2;
    const lo = base ?? top - thick - (g.length - 1) * 0.14, hz = g[0].hz * g.length;
    m.color(cols[(k / stride) & 1]).push(cx, 0, cz, g[0].ry);
    m.box(0, lo, 0, g[0].hx * 2, top - lo, hz * 2);
    if (base === null) m.quad([-g[0].hx, lo, -hz], [g[0].hx, lo, -hz], [g[0].hx, lo, hz], [-g[0].hx, lo, hz]);
    m.pop();
  }
}
/** posts and a rope or ribbon along both edges */
export function drawRails(m, d, steps, { sides = [-1, 1], every = 3, high = 0.9, post = W, rope = GOLD, knob = null } = {}) {
  if (d > 1 || !steps.length) return;
  if (d === 1) every *= 2;
  for (const side of sides) {
    const at = (q) => { const off = side * (q.hx + 0.08); return [q.x + Math.cos(q.ry) * off, q.top + high, q.z - Math.sin(q.ry) * off]; };
    const line = steps.filter((_, k) => k % every === 0 || k === steps.length - 1);
    if (line.length > 1) { m.color(rope, 0.1); stem(m, line.map(at), 0.075, S(d, 5, 3)); }
    for (const [k, q] of line.entries()) {
      const [x, y, z] = at(q);
      m.color(post); stem(m, [[x, q.top - 0.25, z], [x, y, z]], 0.09, S(d, 5, 3));
      if (d === 0) m.color(knob || RAINBOW[k % 6], 0.2).ball(x, y + 0.08, z, 0.15, 0.15, 0.15, 5, 4);
    }
  }
}

/** a smooth line through 3D points [x, y, z], sampled about every `step` metres */
export function curve(pts, step = 0.8) {
  const P = (k) => pts[Math.min(pts.length - 1, Math.max(0, k))], out = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b, c, e] = [P(k - 1), P(k), P(k + 1), P(k + 2)], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * t2 + (-a[q] + 3 * b[q] - 3 * c[q] + e[q]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
