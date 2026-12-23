// Small, allocation-free maths. Matrices are column-major Float32Array(16).

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** frame-rate independent damping: x = damp(x, target, rate, dt) */
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const wrapPi = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
export const dampAngle = (a, b, rate, dt) => a + wrapPi(b - a) * (1 - Math.exp(-rate * dt));
export const ease = (t) => t * t * (3 - 2 * t);

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash2 = (x, y) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; }
  return s / n;
}

export const mat4 = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };

/** Off-axis perspective from tangent-space bounds. Lets a split-screen tile be a window into a bigger picture. */
export function frustum(o, l, r, b, t, n, f) {
  o.fill(0);
  o[0] = 2 / (r - l); o[5] = 2 / (t - b);
  o[8] = (r + l) / (r - l); o[9] = (t + b) / (t - b);
  o[10] = -(f + n) / (f - n); o[11] = -1; o[14] = -2 * f * n / (f - n);
  return o;
}

export function mul(o, a, b) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
  }
  return o;
}

// ---- 3x4 row-major affine matrices, used for bones (3 texels each on the GPU) ----
// layout: [m00 m01 m02 tx, m10 m11 m12 ty, m20 m21 m22 tz]

/** o[oi..] = translate(x,y,z) * Ry * Rx * Rz * scale(s) */
export function aff(o, oi, x, y, z, rx, ry, rz, s = 1) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  o[oi] = (cy * cz + sy * sx * sz) * s; o[oi + 1] = (-cy * sz + sy * sx * cz) * s; o[oi + 2] = sy * cx * s; o[oi + 3] = x;
  o[oi + 4] = cx * sz * s; o[oi + 5] = cx * cz * s; o[oi + 6] = -sx * s; o[oi + 7] = y;
  o[oi + 8] = (-sy * cz + cy * sx * sz) * s; o[oi + 9] = (sy * sz + cy * sx * cz) * s; o[oi + 10] = cy * cx * s; o[oi + 11] = z;
}

/** o = a * b (affine 3x4). o may not alias a or b at the same offset. */
export function affMul(o, oi, a, ai, b, bi) {
  for (let r = 0; r < 3; r++) {
    const a0 = a[ai + r * 4], a1 = a[ai + r * 4 + 1], a2 = a[ai + r * 4 + 2], a3 = a[ai + r * 4 + 3];
    o[oi + r * 4] = a0 * b[bi] + a1 * b[bi + 4] + a2 * b[bi + 8];
    o[oi + r * 4 + 1] = a0 * b[bi + 1] + a1 * b[bi + 5] + a2 * b[bi + 9];
    o[oi + r * 4 + 2] = a0 * b[bi + 2] + a1 * b[bi + 6] + a2 * b[bi + 10];
    o[oi + r * 4 + 3] = a0 * b[bi + 3] + a1 * b[bi + 7] + a2 * b[bi + 11] + a3;
  }
}
