// Bodies, companions and flying. All of it must behave the same at 20 and at 60 frames a second.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js');
const { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js');
const { ROWS, ROW_W, BONE0 } = await import('../src/gfx/layout.js');
const { Rig } = await import('../src/actors/rig.js'), { DOLL, B } = await import('../src/actors/doll.js');
const { buildBuddy, BUDDY_KINDS, BUDDY_BONES } = await import('../src/actors/companions.js');
const { BUDDY_ROW } = await import('../src/game/companions.js');
const { ROUTES, UPDRAFTS } = await import('../src/world/flight.js');
const { BUDDIES } = await import('../src/brand.js');
const world = new World();

const make = (dt = 1 / 60) => {
  const t = { v: 0 }, draws = [];
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input: { rumble() { } } }); g.dress = () => { };
  const pad = new Pad('h', 'pad'), p = g.join(pad); p.ui = null;
  g.tick = (sec = dt, each) => { for (let s = 0; s < sec - 1e-9; s += dt) { t.v += dt; g.update(dt); g.events.length = 0; each?.(); } };
  return { g, p, pad, draws };
};
const put = (p, x, z, y = null) => {
  Object.assign(p, { x, z, y: y ?? Math.max(0, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, grounded: y === null });
  p.last = [p.x, p.y, p.z]; Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const finite = (a) => a.every(Number.isFinite);
const boneOf = (g, p, b) => g.gfx.bones.slice((p.slot * ROW_W + BONE0 + b * 3) * 4, (p.slot * ROW_W + BONE0 + b * 3) * 4 + 12);

test('joint springs settle on the same pose at 20 and 60 fps without blowing up', () => {
  for (const dt of [1 / 60, 1 / 20, 0.1]) {
    const r = new Rig(DOLL, 0); r.set(B.armL, -1.2, 0, 2.4); r.toff[1] = 0.1; let peak = 0;
    for (let t = 0; t < 2; t += dt) { r.spring(30, dt); peak = Math.max(peak, Math.abs(r.rz[B.armL])); }
    assert.ok(Math.abs(r.rz[B.armL] - 2.4) < 0.02 && Math.abs(r.off[1] - 0.1) < 0.005, `dt ${dt}: ${r.rz[B.armL]}`);
    assert.ok(peak < 2.4 * 1.1, `dt ${dt}: overshoot ${peak}`);
  }
});

for (const fps of [20, 60]) test(`a child walking, stopping, jumping, gliding and dancing stays sane at ${fps} fps`, () => {
  const { g, p, pad } = make(1 / fps); put(p, -3, 24);
  const check = () => {
    assert.ok(finite(boneOf(g, p, B.shinL)) && finite(boneOf(g, p, B.hairB)) && finite(boneOf(g, p, B.skirt)), 'bones');
    for (const b of [B.hairA, B.hairB, B.skirt]) assert.ok(Math.abs(p.rig.rx[b]) < 2.2 && Math.abs(p.rig.rz[b]) < 1.5, `loose bone ${b}: ${p.rig.rx[b]}`);
    assert.ok(finite([p.x, p.y, p.z, p.headY, p.lookY]));
  };
  g.tick(0.5, check); pad.y = -1; g.tick(1.5, check); pad.y = 0; pad.x = 1; g.tick(0.7, check); pad.x = 0; g.tick(1, check);
  pad.press('jump', true, 1 / fps); g.tick(1 / fps, check); pad.press('jump', true, 1 / fps); g.tick(1.5, check); pad.press('jump', false, 1 / fps); g.tick(2, check);
  pad.press('dance', true, 1 / fps); g.tick(1 / fps); pad.press('dance', false, 1 / fps); g.tick(2, check); g.tick(14, check); // long enough to fidget
});

test('planted feet: walking, one foot stays about where it was put down while the other swings', () => {
  for (const [tilt, most] of [[0.35, 0.5], [1, 0.75]]) {
    const { g, p, pad } = make(); put(p, -3, 24); pad.y = -tilt; g.tick(2);
    let body = 0, foot = 0, prev = null;
    g.tick(3, () => {
      const L = p.rig.point(B.shinL, [0.069, 0.02, 0.02]), R = p.rig.point(B.shinR, [-0.069, 0.02, 0.02]), now = { L, R, x: p.x, z: p.z };
      assert.ok(Math.min(L[1], R[1]) - p.y < 0.16 && Math.min(L[1], R[1]) - p.y > -0.08, `feet at ${L[1] - p.y} ${R[1] - p.y}`);
      if (prev) { const v = (k) => Math.hypot(now[k][0] - prev[k][0], now[k][2] - prev[k][2]); foot += Math.min(v('L'), v('R')); body += Math.hypot(p.x - prev.x, p.z - prev.z); }
      prev = now;
    });
    assert.ok(body > 2, `did not walk: ${body}`);
    assert.ok(foot / body < most, `tilt ${tilt}: the planted foot slid ${(foot / body).toFixed(2)} m for every metre walked`);
  }
});

test('a head turns to a friend who stands beside you', () => {
  const { g, p } = make(); const pad2 = new Pad('i', 'pad'), q = g.join(pad2); q.ui = null; put(p, -3, 24); put(q, -0.8, 24.2); p.yaw = q.yaw = Math.PI; g.tick(1.5);
  assert.ok(Math.abs(p.lookY) > 0.5, `look ${p.lookY}`);
});

test('companions: every look is safe, old looks have none, all fit one bone row and the vertex budget', () => {
  assert.deepEqual(BUDDIES.map((b) => b.id), ['none', ...BUDDY_KINDS]);
  assert.ok(BONE0 + 4 * BUDDY_BONES * 3 <= ROW_W);
  const most = Math.max(...BUDDY_KINDS.map((kind) => [1, 0.5].reduce((n, q) => n + buildBuddy(kind, 0, q).count, 0)));
  console.log('companion vertices, four of the biggest, both levels:', most * 4); assert.ok(most * 4 <= 16000, `${most}`);
  const { g, p } = make(); put(p, -3, 24); g.tick(0.2);
  const D = []; g.buddies.draw(D); assert.equal(D.length, 0, 'a new doll has no companion');
  delete p.look.buddy; g.tick(0.2); g.buddies.draw(D); assert.equal(D.length, 0);
});

test('companions follow, keep up, survive a teleport and a slow frame', () => {
  for (const fps of [20, 60]) for (const kind of BUDDY_KINDS) {
    const { g, p, pad } = make(1 / fps); put(p, -3, 24); p.look.buddy = kind;
    const near = () => { const s = g.buddies.s[0]; assert.ok(finite([s.x, s.y, s.z]) && Math.hypot(s.x - p.x, s.y - p.headY, s.z - p.z) < 4.5, `${kind} at ${fps}: ${Math.hypot(s.x - p.x, s.y - p.headY, s.z - p.z)}`); };
    g.tick(1, near); pad.y = -1; g.tick(1.5, near); pad.y = 0; p.dance = 0; g.tick(1.5, near);
    put(p, 60, -30); g.tick(1); near(); g.buddies.star(p); g.tick(1.2, near);
    const D = []; g.buddies.draw(D); assert.equal(D.length, 1); assert.deepEqual(D[0].rows, [BUDDY_ROW]);
  }
});

test('warm air carries a glider up, holds them near the top and lets them land safely', () => {
  for (const u of UPDRAFTS) for (const fps of [20, 60]) {
    const { g, p, pad } = make(1 / fps); put(p, u.x, u.z); let high = -99;
    pad.press('jump', true, 1 / fps); g.tick(1 / fps); g.tick(14, () => { pad.press('jump', true, 1 / fps); high = Math.max(high, p.y); });
    assert.ok(high > u.top - 6 && high < u.top + 4, `updraft ${u.x},${u.z}: reached ${high.toFixed(1)} of ${u.top}`);
    pad.press('jump', false, 1 / fps); g.tick(12); assert.ok(p.grounded, `still in the air at ${p.y}`);
  }
});

test('sky rings: flying through lifts, lights and chains; a whole route is celebrated', () => {
  const { g, p } = make(); let fireworks = 0; g.firework = () => fireworks++;
  for (const [x, y, z] of ROUTES[1]) { put(p, x, z, y - 0.9); p.vy = -1.7; g.flight.through(p); assert.ok(p.vy >= 7, 'no lift'); p.ringAt = null; }
  assert.ok(fireworks >= 3, 'no celebration');
  const vy = p.vy; p.vy = 0; put(p, 0, 0, 90); p.vy = 0; g.flight.through(p); assert.equal(p.vy, 0, `lift away from any ring ${vy}`);
});

test('the rings are where a glide really goes: from the Petal Spire you fly through them to the Cloud Garden', () => {
  const { g, p, pad } = make(); const top = world.solids.find((s) => s.bounce && s.y0 > 30 && Math.hypot(s.x + 48, s.z + 5) < 4);
  put(p, top.x, top.z, top.y1 + 0.2); const hit = new Set(), real = g.flight.pass.bind(g.flight); g.flight.pass = (q, o) => { hit.add(o.r + ':' + o.k); real(q, o); };
  g.tick(1, () => { if (p.vy < 20) pad.press('jump', false, 1 / 60); });
  g.tick(9, () => {
    pad.press('jump', !p.grounded, 1 / 60); const [tx, , tz] = !hit.has('0:0') ? ROUTES[0][0] : !hit.has('0:1') ? ROUTES[0][1] : [-74, 0, 29];
    const a = Math.atan2(tx - p.x, tz - p.z) - g.views.controlYaw(p); pad.x = -Math.sin(a); pad.y = -Math.cos(a); if (p.grounded && p.y > 40) pad.x = pad.y = 0;
  });
  assert.ok(hit.has('0:0') && hit.has('0:1'), `rings flown: ${[...hit]}`);
});

test('a twirl in the air gives one hop only, and ends the right way up', () => {
  const { g, p, pad } = make(); put(p, -3, 24);
  pad.press('jump', true, 1 / 60); g.tick(0.3); pad.press('jump', false, 1 / 60); let high = p.y;
  for (let k = 0; k < 40; k++) { pad.press('dance', k % 2 === 0, 1 / 60); g.tick(1 / 60, () => { high = Math.max(high, p.y); }); }
  pad.press('dance', false, 1 / 60);
  assert.ok(high < world.height(-3, 24) + 4, `climbed to ${high}`); g.tick(3); assert.ok(p.grounded && p.trick === null);
});
