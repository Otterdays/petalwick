// The lab: open /?lab to freeze the game loop and drive it by hand. Used by tools/lab.mjs for benchmarks and screenshots.
import { Pad } from '../core/input.js'; import { pace } from './pace.js';
export function lab(PW) {
  const { game: g, gfx: G, world: W } = PW, gl = G.gl; PW.gov.locked = true; PW.sound.beat = () => g.time * 1.73; /* the frozen loop must carry the music with it */
  const L = {
    pace: (s) => pace(PW, L, s),
    /** seat n virtual players. spots: [[x,z,yaw],...] */
    seat(spots) { while (g.players.length) g.leave(g.players[0]); for (const [x, z, yaw = 0] of spots) { const p = g.join(new Pad('kb2', 'keys')); p.pad.family = 'keys'; p.ui = null; L.at(p, x, z, yaw); } L.run(1); return g.players.length; },
    at(p, x, z, yaw = 0, y = null) { p.x = x; p.z = z; p.y = y ?? Math.max(-0.6, W.surface(x, z, 99)); p.vx = p.vy = p.vz = 0; p.yaw = p.moveYaw = yaw; Object.assign(p.cam, { yaw, tx: x, ty: p.y, tz: z }); p.last = [x, p.y, z]; },
    run(sec, dt = 1 / 30) { for (let t = 0; t < sec; t += dt) PW.step(dt); },
    bloom(x, z, r, slot = 0, both = false) { const c = g.players[slot]?.brand.color || [1, 0.4, 0.7]; for (let d = 0; d <= r; d += 4) for (let a = 0; a < 6.28; a += 4 / Math.max(4, d)) W && PW.paint.stamp(x + Math.cos(a) * d, z + Math.sin(a) * d, 6, c, slot, both ? 255 : 0); for (let k = 0; k < 60; k++) PW.paint.step(0.05); },
    /** Median GPU milliseconds from hardware timer queries. Never time with readPixels: it snaps to the display clock and lies. */
    async bench(n = 40) {
      const T = G.tq, qs = [], ms = []; if (!T) return NaN; const ch = new MessageChannel(), tick = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); });
      const reap = () => { while (qs.length && gl.getQueryParameter(qs[0], gl.QUERY_RESULT_AVAILABLE)) { const q = qs.shift(); if (!gl.getParameter(T.GPU_DISJOINT_EXT)) ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); } };
      const b = G.beginTimer, e = G.endTimer; G.beginTimer = () => { const q = gl.createQuery(); gl.beginQuery(T.TIME_ELAPSED_EXT, q); qs.push(q); }; G.endTimer = () => gl.endQuery(T.TIME_ELAPSED_EXT); const t0 = performance.now();
      while (ms.length < n && performance.now() - t0 < 4000) { if (qs.length < 3) { PW.game.time += 1 / 60; G.render(g.frame(G.W / G.H)); gl.flush(); } await tick(); reap(); }
      while (qs.length && performance.now() - t0 < 5000) { await tick(); reap(); } G.beginTimer = b; G.endTimer = e; ms.sort((x, y) => x - y); return +(ms[ms.length >> 1] ?? NaN).toFixed(2);
    },
    cpu(n = 60) { const t = performance.now(); for (let k = 0; k < n; k++) { g.update(1 / 60); g.frame(16 / 9); } return +((performance.now() - t) / n).toFixed(2); },
    msaa(n) { G.msaa = n; G.targets(); },
    /** measure with one layer's draw calls removed */
    async without(name, f) {
      const real = G.P[name].p, use = gl.useProgram; let on = false; gl.useProgram = function (p) { on = p === real; use.call(gl, p); }; const kept = {}; for (const k of ['drawElements', 'drawElementsInstanced', 'drawArraysInstanced', 'drawArrays']) { kept[k] = gl[k]; gl[k] = function (...a) { if (!on) kept[k].apply(gl, a); }; }
      const md = G.md; if (name === 'world') G.md = { multiDrawElementsWEBGL() { } }; await f(); G.md = md; delete gl.useProgram; for (const k in kept) delete gl[k];
    },
    far4: [[0, 30, 3.14], [0, -104, 3.14], [25, 112, 0], [-116, 48, -1.4]], near4: [[-3, 24, 3.14], [-1, 24, 3.14], [1, 24, 3.14], [3, 24, 3.14]],
  };
  return L;
}
