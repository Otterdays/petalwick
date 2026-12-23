// Real frame pacing: the actual game loop, governor on, every virtual player running in circles, dancing or driving.
export async function pace(PW, LAB, seconds = 6) {
  const g = PW.game; PW.gov.locked = false; PW.stop = false; const t0 = performance.now(), d = []; let last = 0;
  const drive = () => { const t = (performance.now() - t0) / 1000; g.players.forEach((p, k) => { p.pad.x = Math.sin(t * 0.7 + k); p.pad.y = Math.cos(t * 0.7 + k) * 0.9 - 0.4; }); };
  const real = PW.input.poll; PW.input.poll = (dt) => { real.call(PW.input, dt); drive(); };
  await new Promise((ok) => { const f = (n) => { if (last && n - t0 > 1500) d.push(n - last); last = n; n - t0 > seconds * 1000 + 1500 ? ok() : requestAnimationFrame(f); }; requestAnimationFrame(f); });
  PW.input.poll = real; PW.stop = true; PW.gov.locked = true; d.sort((a, b) => a - b); const q = (k) => +d[Math.floor((d.length - 1) * k)].toFixed(1);
  return { views: PW.gov.key, fps: +(1000 * d.length / d.reduce((a, b) => a + b, 0)).toFixed(1), p50: q(0.5), p95: q(0.95), p99: q(0.99), worst: q(1), gpu: +PW.gfx.gpuMs.toFixed(1), scale: +PW.gfx.scale.toFixed(2), flowers: +PW.gfx.density.toFixed(2) };
}
