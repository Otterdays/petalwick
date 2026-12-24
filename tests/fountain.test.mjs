import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { TIERS, PADS } = await import('../src/world/fountain.js');
const world = new World(), o = world.fountain, DT = 1 / 60;
const make = (n = 1) => {
  const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input: { rumble() { } } }); g.dress = () => { };
  for (let k = 0; k < n; k++) g.join(new Pad('f' + k, 'pad')).ui = null;
  g.run = (s, f) => { for (let q = 0; q < s; q += DT) { f?.(q); t.v += DT; g.update(DT); g.events.length = 0; } }; return g;
};
const put = (p, x, y, z) => Object.assign(p, { x: o.x + x, y: o.y + y, z: o.z + z, vx: 0, vy: 0, vz: 0, grounded: true });
const toward = (g, p, x, z) => { const a = Math.atan2(o.x + x - p.x, o.z + z - p.z) - g.views.controlYaw(p); p.pad.x = -Math.sin(a); p.pad.y = -Math.cos(a); };

test('fountain: a child can walk in over the rim, and out again', () => {
  const g = make(), p = g.players[0]; put(p, 0, 0, 8); g.run(1.2, () => toward(g, p, 0, 3.4));
  assert.ok(Math.hypot(p.x - o.x, p.z - o.z) < 4.6 && p.y - o.y < 0.3, `not in the water: ${p.x - o.x} ${p.y - o.y} ${p.z - o.z}`);
  g.run(2, () => toward(g, p, 0, 12)); assert.ok(p.z - o.z > 7, 'stuck in the pool');
});
test('fountain: every pad pops you above the top tier', () => {
  for (const q of PADS) { const g = make(), p = g.players[0]; put(p, q.x, q.y, q.z); let top = 0; g.run(1.2, () => { top = Math.max(top, p.y - o.y); }); assert.ok(top > TIERS[2].y + 0.5, `pad ${q.who} only ${top}`); }
});
test('fountain: tiers can be climbed by jumping, and the top grants a wish', () => {
  for (const [k, t] of TIERS.entries()) assert.ok(t.y - (k ? TIERS[k - 1].y : 0) < 1.55, 'one ordinary jump');
  const g = make(), p = g.players[0]; let wishes = 0; const f = g.firework.bind(g); g.firework = (...a) => { wishes++; f(...a); };
  put(p, 0, 0, 3.4); // hold towards the middle and tap jump, like a small child would
  g.run(8, (s) => { const top = p.y - o.y > TIERS[2].y - 0.1; toward(g, p, 0, 0); if (top) p.pad.x = p.pad.y = 0; p.pad.press('jump', !top && s % 0.9 < 0.15, DT); });
  assert.ok(p.y - o.y > TIERS[2].y - 0.1, `reached only ${p.y - o.y}`); assert.ok(wishes >= 1 && wishes < 3, `wishes ${wishes}`);
  assert.ok(g.paint.amount(o.x, o.z) > 0); g.run(3, () => { p.pad.press('jump', false, DT); toward(g, p, 0, 14); }); assert.ok(p.y - o.y < 0.7 || p.z - o.z > 6, 'can always come down');
});
