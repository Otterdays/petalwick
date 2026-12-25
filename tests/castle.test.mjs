// The castle and the Dressing Rose: a child can walk from the gate to the very top, nobody gets stuck, and clothes stay on.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js');
const { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PROPS } = await import('../src/world/props.js');
const T = await import('../src/world/castle.js'), R = await import('../src/world/wardrobe.js'), { freshLook } = await import('../src/game/wardrobe.js');
const world = new World(), DT = 1 / 60, Y = world.castleY;
const make = (n = 1) => {
  const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0] };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input: { rumble() { } } }); g.dress = () => { };
  const kids = Array.from({ length: n }, (_, k) => { const p = g.join(new Pad('c' + k, 'pad')); p.ui = null; return p; }); g.tick = () => { t.v += DT; g.update(DT); g.events.length = 0; }; return { g, kids, p: kids[0], pad: kids[0].pad };
};
const put = (p, x, z, y = 99) => { const s = world.surface(x, z, y); Object.assign(p, { x, z, y: s, vx: 0, vy: 0, vz: 0, grounded: true }); Object.assign(p.cam, { tx: x, ty: s, tz: z }); };
const at = (x, z) => [T.CASTLE.x + x, T.CASTLE.z + z];
const steer = (g, p, x, z) => { const a = Math.atan2(x - p.x, z - p.z) - g.views.controlYaw(p); p.pad.x = -Math.sin(a); p.pad.y = -Math.cos(a); };
const walk = ({ g, p }, x, z, up = null, sec = 7, near = 0.6) => { for (let t = 0; t < sec; t += DT) { if (Math.hypot(x - p.x, z - p.z) < near && (up === null || Math.abs(p.y - Y - up) < 0.35)) return true; steer(g, p, x, z); g.tick(); } return false; };
const tap = (g, p) => { p.pad.press('use', false, DT); g.tick(); p.pad.press('use', true, DT); g.tick(); p.pad.press('use', false, DT); };

test('from the gate, through the hall, up the stairs and all round the great tower, without a single jump', () => {
  const k = make(), { p } = k, go = (x, z, up, sec) => assert.ok(walk(k, ...at(x, z), up, sec), `stuck before ${x},${z}: at ${(p.x - T.CASTLE.x).toFixed(1)},${(p.z - T.CASTLE.z).toFixed(1)} up ${(p.y - Y).toFixed(2)}`);
  put(p, ...at(0, 22)); go(0, 8, 0); go(0, 1, 0); go(0, -6, T.HALL.floor); go(8.6, -6.2, T.HALL.floor); go(11.2, -5.6, T.HALL.floor); go(11.2, -17.6, T.GALLERY); go(0, -17.6, T.GALLERY); go(0, -22.6, T.GALLERY);
  for (let s = 0; s < T.STEPS; s += 3) { const a = T.stepAngle(s); go(T.TOWER.x + Math.sin(a) * T.TOWER.mid, T.TOWER.z + Math.cos(a) * T.TOWER.mid, T.GALLERY + (s + 1) * 0.28, 4); }
  const e = T.stepAngle(T.STEPS + 3); go(Math.sin(e) * 6.6, T.TOWER.z + Math.cos(e) * 6.6, T.BELVEDERE); for (let a = T.stepAngle(T.STEPS + 3); a < Math.PI * 2 * Math.ceil(e / 6.2832); a += 0.4) go(Math.sin(a) * 6.8, T.TOWER.z + Math.cos(a) * 6.8, T.BELVEDERE, 4);
  k.pad.x = k.pad.y = 0; for (let t = 0; t < 1; t += DT) k.g.tick(); assert.ok(p.y - Y > T.BELVEDERE - 0.1, 'safe at the top');
  for (let t = 0; t < 9; t += DT) { steer(k.g, p, ...at(0, 60)); p.pad.press('jump', t > 0.6 && t % 2 > 0.12, DT); k.g.tick(); } assert.ok(p.z > T.CASTLE.z + 5 && Number.isFinite(p.y), 'and away over the roofs');
});
test('the ramparts: up the steps from the yard and along the walls', () => {
  for (const s of [-1, 1]) { const k = make(), go = (x, z, up) => assert.ok(walk(k, ...at(s * x, z), up), `stuck before ${s * x},${z} at ${(k.p.x - T.CASTLE.x).toFixed(1)},${(k.p.z - T.CASTLE.z).toFixed(1)} up ${(k.p.y - Y).toFixed(2)}`); put(k.p, ...at(s * 3, 3), Y + 1); go(7.2, 5.4, 0); go(19, 6, T.WALLTOP); go(22, 3, T.WALLTOP); go(22, -14, T.WALLTOP); go(22, 3, T.WALLTOP); go(19, 7.6, T.WALLTOP); go(10, 8.1, T.WALLTOP); }
});
test('nobody is trapped in the castle: from every place in and on it a child gets away', () => {
  let tried = 0; const k = make(), { g, p } = k;
  for (let x = -24; x <= 24; x += 3) for (let z = -38; z <= 12; z += 3.1) for (const y of [2, 8, 60]) {
    p.comet = null; p.host = null; p.mode = 'foot'; p.gliding = false; put(p, ...at(x, z), Y + y); const q = { x: p.x, z: p.z, y: p.y }; world.push(q, 0.32); Object.assign(p, q); tried++; let free = false;
    for (let turn = 0; turn < 14 && !free; turn++) { const out = Math.atan2(p.x - T.CASTLE.x, p.z - T.CASTLE.z) + [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, Math.PI][turn % 8], x0 = p.x, z0 = p.z; // heads off, hops, tries another way
      for (let t = 0; t < 1.4 && !free; t += DT * 2) { steer(g, p, p.x + Math.sin(out) * 5, p.z + Math.cos(out) * 5); p.pad.press('jump', t % 0.7 < 0.5, DT); p.update(g, DT * 2); p.pad.hit.jump = false; free = Math.hypot(p.x - x0, p.z - z0) > 2.5 || Math.hypot(p.x - T.CASTLE.x, p.z - T.CASTLE.z) > 42; } }
    assert.ok(free, `trapped from ${x},${z} up ${y}: at ${(p.x - T.CASTLE.x).toFixed(1)},${(p.z - T.CASTLE.z).toFixed(1)} up ${(p.y - Y).toFixed(1)}`);
  }
  console.log(`got away from ${tried} places`);
});
test('thrones, the flight to the top, the bells and the waltz', () => {
  const { g, kids } = make(5); kids.forEach((p, k) => put(p, ...at(T.THRONES[k], T.THRONE_Z + 1), Y + 3)); g.tick();
  for (const p of kids) { tap(g, p); assert.equal(p.mode, 'ride', `player ${p.slot} sits`); } assert.equal(new Set(kids.map((p) => p.host)).size, 5, 'a throne each');
  kids[0].pad.press('back', true, DT); g.tick(); kids[0].pad.press('back', false, DT); assert.equal(kids[0].mode, 'foot'); g.leave(kids[1]); g.tick(); assert.equal(g.castle.seats.filter((s) => s.who).length, 3);
  kids[2].pad.x = 1; for (let t = 0; t < 1.2; t += DT) g.tick(); kids[2].pad.x = 0; assert.equal(kids[2].mode, 'foot', 'walking off works too');
  const p = kids[0]; put(p, ...at(0, -10.6), Y + 2); g.tick(); tap(g, p); assert.ok(p.comet); for (let t = 0; t < 3; t += DT) g.tick(); assert.ok(p.y - Y > T.BELVEDERE - 0.5, `landed at ${(p.y - Y).toFixed(1)}`); tap(g, p); assert.ok(g.castle.bells > 0);
  for (let t = 0; t < 4; t += DT) g.tick(); const D = []; g.castle.draw(D, () => { }); assert.equal(D.length, 4); assert.ok(g.gfx.bones.every(Number.isFinite));
});
test('the Dressing Rose: dress up, a surprise, and fresh clothes that keep who you are', () => {
  const { g, p } = make(), go = (q) => { put(p, ...R.roseAt(q)); g.tick(); return p.prompt?.text; };
  assert.ok(Math.hypot(R.ROSE.x - world.spawn[0][0], R.ROSE.z - world.spawn[0][1]) < 16, 'beside the spawn');
  p.look = { ...p.look, skin: 7, hair: 'afro', hairCol: 3, eye: 2, aid: 'pink', height: 1.05, outfit: 'space', extra: 'cap', paint: 'cat', neck: 'beads' }; const was = p.look;
  assert.equal(go(R.BASKET), 'Fresh clothes'); tap(g, p); assert.equal(p.look.outfit, 'twirl'); assert.equal(p.look.paint, 'none'); for (const k of ['skin', 'hair', 'hairCol', 'eye', 'aid', 'height']) assert.equal(p.look[k], was[k], k); assert.equal(p.past.at(-1), was, 'undo brings it back');
  for (let t = 0; t < 1.5; t += DT) g.tick(); assert.equal(go(R.RACK), 'Surprise outfit'); tap(g, p); assert.equal(p.look.skin, 7); assert.ok(p.look.outfit); assert.equal(go(R.MAT), 'Dress up'); tap(g, p); assert.equal(p.ui, 'dress');
  for (let k = 0; k < 5; k++) assert.ok(freshLook({}, k).outfit, 'always dressed');
});
test('faces look outward and detail gets much cheaper', () => {
  for (const n of ['palace', 'castlegate', 'castletower', 'castleyard', 'dressingrose']) {
    const v = [0, 1, 2].map((d) => { const m = new MeshBuilder(); PROPS[n].build(m, d, 0.5); assert.ok(m.p.every(Number.isFinite), n); return m.count; }); console.log(n, v.join(' / ')); assert.ok(v[1] < v[0] * 0.5 && v[2] < v[1] * 0.45, `${n}: ${v}`);
  }
});
