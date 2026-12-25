// The close-up patterns, painted once by code while the game loads. Pure numbers: runs in a worker and in Node.
//  ground(): one tiling square, four patterns, one per channel, picked by the material weights of the ground (see ground.js):
//    r grass tufts · g rounded paving stones · b sand ripples (and wind on snow) · a rock
//  water(): r, g the slope of the waves · b caustic lace · a foam bubbles
// Every channel averages exactly one half. Far away the mipmaps melt to that half and the pattern is simply gone: nothing to shimmer.
import { rng, TAU, clamp } from '../core/math.js';

export const DETAIL = 512, TILE = 7;      // pixels, and metres one square covers
export const WATER = 256;

/** smooth noise that repeats every n cells; x, y in 0..1 */
function tiled(r, n) {
  const g = Float32Array.from({ length: n * n }, () => r());
  return (x, y) => {
    x = (x - Math.floor(x)) * n; y = (y - Math.floor(y)) * n; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), i1 = (i + 1) % n, j1 = (j + 1) % n;
    const p = g[j * n + i], q = g[j * n + i1], s = g[j1 * n + i], t = g[j1 * n + i1]; return p + (q - p) * a + (s - p) * b + (p - q - s + t) * a * b;
  };
}
/**
 * Rounded cells that repeat. For every pixel: how far the border of its cell is, which cell it is in, and where that cell's middle lies.
 * round: how strongly corners are rounded off (the borders melt together instead of taking the nearest one)
 */
function cells(r, S, n, loose, round, put) {
  const px = new Float32Array(n * n), py = new Float32Array(n * n), id = new Float32Array(n * n), M = 10;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i; px[k] = i + 0.25 + (j & 1 ? 0.5 : 0) + (r() - 0.5) * loose; py[k] = j + 0.5 + (r() - 0.5) * loose; id[k] = r(); }
  // the ten nearest neighbours of every cell, once, instead of looking for them again at every pixel
  const nx = new Float32Array(n * n * M), ny = new Float32Array(n * n * M);
  for (let k = 0; k < n * n; k++) { const l = []; for (let q = 0; q < n * n; q++) { if (q === k) continue; let dx = px[q] - px[k], dy = py[q] - py[k]; dx -= Math.round(dx / n) * n; dy -= Math.round(dy / n) * n; l.push([dx, dy, dx * dx + dy * dy]); } l.sort((a, b) => a[2] - b[2]); for (let q = 0; q < M; q++) { const L = Math.sqrt(l[q][2]); nx[k * M + q] = l[q][0] / L; ny[k * M + q] = l[q][1] / L; l[q] = L / 2; } mids.set(l.slice(0, M), k * M); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const X = (x + 0.5) / S * n, Y = (y + 0.5) / S * n, ci = Math.floor(X), cj = Math.floor(Y); let d1 = 1e9, bx = 0, by = 0, bk = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = ci + a, j = cj + b, wi = i < 0 ? i + n : i >= n ? i - n : i, wj = j < 0 ? j + n : j >= n ? j - n : j, k = wj * n + wi, qx = px[k] + i - wi - X, qy = py[k] + j - wj - Y, d = qx * qx + qy * qy; if (d < d1) { d1 = d; bx = qx; by = qy; bk = k; } }
    let e = 1e9, s = 0; for (let q = bk * M; q < bk * M + M; q++) { const d = mids[q] + bx * nx[q] + by * ny[q]; if (round) s += Math.exp(-round * d); else if (d < e) e = d; }
    put(y * S + x, round ? -Math.log(s) / round : e, id[bk], bx, by);
  }
}
const mids = new Float32Array(20 * 20 * 10);
/** shift so the average is one half, squeeze gently into 0..1 and write one channel */
function write(out, c, v, gain) {
  let m = 0; for (let k = 0; k < v.length; k++) m += v[k]; m /= v.length;
  for (let pass = 0, off = 0; pass < 3; pass++) { let s = 0; for (let k = 0; k < v.length; k++) { const q = clamp(0.5 + (v[k] - m) * gain + off, 0, 1); s += q; if (pass === 2) out[k * 4 + c] = Math.round(q * 255); } off += 0.5 - s / v.length; }
}

export function ground(S = DETAIL) {
  const out = new Uint8Array(S * S * 4), r = rng(4242), v = new Float32Array(S * S);
  // --- grass: thousands of small curved strokes, painted from dark to light, all leaning a little the same way
  { const soft = tiled(r, 6); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) v[y * S + x] = 0.25 + 0.25 * soft(x / S, y / S);
    const N = Math.round(5200 * (S / 512) ** 2);
    for (let q = 0; q < N; q++) {
      const tone = 0.18 + 0.62 * (q / N) + (r() - 0.5) * 0.34, len = 15 + r() * 17, w = 2.2 + r() * 1.7, bend = (r() - 0.5) * 1.5; let x = r() * S, y = r() * S, a = -Math.PI / 2 + (r() - 0.5) * 2.5;
      for (let t = 0; t <= 1; t += 1 / len) {
        const half = w * Math.sin(Math.min(1, 0.25 + t * 0.9) * Math.PI) * (1 - t * 0.35), k = tone * (0.62 + 0.5 * t); // plump in the middle, dark at the foot
        for (let j = Math.floor(-half); j <= half; j++) for (let i = Math.floor(-half); i <= half; i++) if (i * i + j * j <= half * half) v[(((y + j) | 0) % S + S) % S * S + (((x + i) | 0) % S + S) % S] = k * (1 - 0.16 * (i / (half + 0.5)));
        x += Math.cos(a); y += Math.sin(a); a += bend / len;
      }
    } write(out, 0, v, 0.95); }
  // --- paving: soft pillow stones with a warm joint between them, each stone its own shade
  { const wear = tiled(r, 24); cells(r, S, 14, 0.46, 11, (k, e, id, bx, by) => {
      const j = clamp((e + 0.01) / 0.06, 0, 1), dome = 1 - Math.exp(-Math.max(0, e) * 7), x = k % S, y = (k / S) | 0;
      v[k] = j * (0.40 + 0.34 * dome + (id - 0.5) * 0.30 + (by - bx) * 0.10 + (wear(x / S, y / S) - 0.5) * 0.07); }); write(out, 1, v, 0.98); }
  // --- sand: wandering ripples and a few pale grains
  { const a = tiled(r, 4), b = tiled(r, 9), g = tiled(r, 128); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const X = x / S, Y = y / S, wob = a(X, Y) * 1.5 + b(X, Y) * 0.45, t = (Y * 13 + X * 3 + wob) % 1, s = t < 0.68 ? t / 0.68 : (1 - t) / 0.32; // a gentle side and a steep side, like real ripples
      v[y * S + x] = 0.5 + (s * s * (3 - 2 * s) - 0.5) * 0.62 * (0.45 + 0.75 * a(Y + 0.3, X)) + (g(X, Y) - 0.5) * 0.14; } write(out, 2, v, 0.8); }
  // --- rock: big soft facets with a few cracks
  { const a = tiled(r, 7), b = tiled(r, 30); cells(r, S, 6, 0.95, 9, (k, e, id, bx, by) => {
      const x = (k % S) / S, y = ((k / S) | 0) / S; v[k] = 0.46 + (id - 0.5) * 0.24 + (bx * 0.10 + by * 0.16) + (a(x, y) - 0.5) * 0.3 + (b(x, y) - 0.5) * 0.12 - 0.30 * Math.exp(-Math.max(0, e + 0.03) * 16); }); write(out, 3, v, 0.9); }
  return out;
}

export function water(S = WATER) {
  const out = new Uint8Array(S * S * 4), r = rng(99), h = new Float32Array(S * S), v = new Float32Array(S * S);
  const W = []; for (let q = 0; q < 26; q++) { const a = r() * TAU, f = 1.2 + 9 * r() * r(), i = Math.round(Math.cos(a) * f), j = Math.round(Math.sin(a) * f), l = Math.hypot(i, j); if (l > 0) W.push([i, j, r() * TAU, 1 / l ** 1.15]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (const [i, j, p, k] of W) s += Math.sin((x * i + y * j) / S * TAU + p) * k; h[y * S + x] = s; }
  let top = 0; const dx = new Float32Array(S * S), dy = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const k = y * S + x; dx[k] = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S]; dy[k] = h[(y + 1) % S * S + x] - h[(y + S - 1) % S * S + x]; top = Math.max(top, Math.abs(dx[k]), Math.abs(dy[k])); }
  write(out, 0, dx, 0.5 / top); write(out, 1, dy, 0.5 / top);
  { const a = tiled(r, 5), b = tiled(r, 5); const e2 = new Float32Array(S * S); cells(r, S, 7, 0.9, 0, (k, e) => { e2[k] = e; }); // lace: the borders of the cells, pulled about
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = (x + (a(x / S, y / S) - 0.5) * 22 + S) % S | 0, Y = (y + (b(x / S, y / S) - 0.5) * 22 + S) % S | 0; v[y * S + x] = Math.exp(-e2[Y * S + X] * 11); } write(out, 2, v, 0.8); }
  { const a = tiled(r, 6), b = tiled(r, 13), e2 = new Float32Array(S * S); cells(r, S, 18, 0.95, 0, (k, e, id) => { e2[k] = Math.min(1, e * 3.4) * (0.6 + 0.4 * id); });
    for (let k = 0; k < S * S; k++) { const x = (k % S) / S, y = ((k / S) | 0) / S; v[k] = a(x, y) * 0.55 + b(x, y) * 0.3 + (1 - e2[k]) * 0.35; } write(out, 3, v, 0.95); }
  return out;
}
