import { track, frame } from './src/world/isles/fair-track.js';
import { groundAt, TENT } from './src/world/isles/fair-plan.js';
const K = track();
console.log('len', K.len.toFixed(1), 'n', K.n);
let minR = 1e9, maxdv = 0, lap = 0;
for (let k = 0; k < K.n; k += 4) {
  const s = k * K.step, f = frame(s), g = groundAt(f.p[0], f.p[2]);
  if (k % 12 === 0) console.log(s.toFixed(0).padStart(4), f.p.map((v) => v.toFixed(1).padStart(6)).join(' '), 'clr', (f.p[1] - g).toFixed(1), 'v', f.v.toFixed(1), 'bank', (K.bank[k]).toFixed(2), 'up.y', f.u[1].toFixed(2), 'yaw', f.yaw.toFixed(2), K.kind[k]);
  const a = frame(s, { p: [], t: [], u: [], x: [] }), b = frame(s + 2, { p: [], t: [], u: [], x: [] });
  const dy = Math.abs(Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)));
  maxdv = Math.max(maxdv, dy);
  if (K.kind[k] !== 'l') { const c = Math.acos(Math.min(1, a.t[0] * b.t[0] + a.t[1] * b.t[1] + a.t[2] * b.t[2])); const R = 2 / c; if (R < minR) { minR = R; lap = s; } }
}
let time = 0; for (let k = 0; k < K.n; k++) time += K.step / K.v[k];
console.log('minR', minR.toFixed(1), 'at', lap.toFixed(0), 'max yaw turn per 2m', maxdv.toFixed(2), 'lap s', time.toFixed(0));
// self-crossings
for (let i = 0; i < K.n; i += 2) for (let j = i + 24; j < K.n; j += 2) { if (K.n - j + i < 24) continue; const d = Math.hypot(K.P[i*3]-K.P[j*3], K.P[i*3+1]-K.P[j*3+1], K.P[i*3+2]-K.P[j*3+2]); if (d < 2.2) { console.log('close', (i*K.step).toFixed(0), (j*K.step).toFixed(0), d.toFixed(1), K.P[i*3].toFixed(1), K.P[i*3+1].toFixed(1), K.P[i*3+2].toFixed(1)); j += 40; } }
let tent = 1e9; for (let k = 0; k < K.n; k++) tent = Math.min(tent, Math.hypot(K.P[k*3]-TENT.x, K.P[k*3+2]-TENT.z)); console.log('tent dist', tent.toFixed(1));
