// The figurine: a rigged model with every detail smaller than `cell` melted together. Drawn when somebody is so far
// off that most of their triangles are smaller than a pixel, which is the one thing small GPUs are slowest at.
// Vertex clustering: points in the same little cube that move with the same bone and share a material become one.
const STRIDE = 28;
/** P and the result are {data, index, count} as MeshBuilder.packRigged() makes them */
export function thin(P, cell = 0.05) {
  const n = P.count, B = P.data.buffer, o0 = P.data.byteOffset, f = new Float32Array(B, o0, n * 7), i8 = new Int8Array(B, o0, n * STRIDE), u8 = P.data;
  const group = new Map(), of = new Int32Array(n), sum = [];
  for (let k = 0; k < n; k++) {
    const b = k * STRIDE, x = Math.floor(f[k * 7] / cell), y = Math.floor(f[k * 7 + 1] / cell), z = Math.floor(f[k * 7 + 2] / cell);
    // bones, blend and material in one number, the cube in the other, and which way it faces so thin cloth keeps two sides
    const key = `${x},${y},${z},${u8[b + 20]},${u8[b + 21]},${u8[b + 22] >> 5},${u8[b + 23]},${i8[b + 12] + i8[b + 13] * 0.7 + i8[b + 14] * 1.3 > 0 ? 1 : 0}`;
    let g = group.get(key); if (g === undefined) { g = sum.length; group.set(key, g); sum.push({ first: k, n: 0, p: [0, 0, 0], q: [0, 0, 0], c: [0, 0, 0, 0] }); }
    const s = sum[g]; of[k] = g; s.n++; for (let a = 0; a < 3; a++) { s.p[a] += f[k * 7 + a]; s.q[a] += i8[b + 12 + a]; } for (let a = 0; a < 4; a++) s.c[a] += u8[b + 16 + a];
  }
  const m = sum.length, data = new Uint8Array(m * STRIDE), F = new Float32Array(data.buffer), I = new Int8Array(data.buffer);
  sum.forEach((s, k) => {
    const b = k * STRIDE; data.set(u8.subarray(s.first * STRIDE, s.first * STRIDE + STRIDE), b); const l = Math.hypot(...s.q) || 1;
    for (let a = 0; a < 3; a++) { F[k * 7 + a] = s.p[a] / s.n; I[b + 12 + a] = s.q[a] / l * 127; } for (let a = 0; a < 4; a++) data[b + 16 + a] = s.c[a] / s.n;
  });
  const index = [], seen = new Set();
  for (let t = 0; t < P.index.length; t += 3) {
    let a = of[P.index[t]], b = of[P.index[t + 1]], c = of[P.index[t + 2]]; if (a === b || b === c || a === c) continue;
    while (a > b || a > c) [a, b, c] = [b, c, a]; const key = (a * m + b) * m + c; if (seen.has(key)) continue; seen.add(key); index.push(a, b, c); // the same triangle twice is a waste
  }
  return { data, index: m > 65535 ? new Uint32Array(index) : new Uint16Array(index), count: m };
}
