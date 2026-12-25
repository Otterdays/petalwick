// The five things to do near spawn: each starts by itself, reacts, resets and never traps anyone.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'),
  { Game } = await import('../src/game/game.js'), { Pad, BTN } = await import('../src/core/input.js'),
  { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { rng } = await import('../src/core/math.js'),
  { ACT_ROW } = await import('../src/game/activities.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'),
  { PROPS } = await import('../src/world/props.js'),
  { CAROUSEL, PITCH, SLIDE, PIANO, POTS, keyX, potAt } = await import('../src/world/playground.js');
const world = new World();
const MINE = ['merrybase', 'heartgoal', 'ballring', 'rainbowslide', 'petalkey', 'notepost', 'peekpot'];

const make = () => {
  const paint = new Paint((x, z) => world.height(x, z)), t = { v: 0 }, notes = [], heard = [], rows = [];
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const sound = { fx: (n) => heard.push(n), update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0],
    ctx: { state: 'running', currentTime: 0 }, sfx: {}, tone: (f) => notes.push(f) };
  const g = new Game({ world, paint, gfx, sound, input: { rumble() { } } });
  g.dress = () => { }; Object.assign(g, { clock: t, notes, heard, rows }); return g;
};
const DT = 1 / 30;
const step = (g) => { g.clock.v += DT; g.update(DT); g.events.length = 0; return g.frame(16 / 9); };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { each?.(); step(g); } };
const tap = (g, pad, n) => { pad.press(n, false, DT); pad.press(n, true, DT); step(g); pad.press(n, false, DT); };
const place = (p, x, z) => {
  p.x = x; p.z = z; p.y = Math.max(-0.6, world.surface(x, z, p.y + 9)); p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true;
  Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const join = (g, x, z, name = 'p') => { const pad = new Pad(name, 'pad'), p = g.join(pad); p.ui = null; place(p, x, z); return { p, pad }; };
const solo = (x, z) => { const g = make(); return { g, ...join(g, x, z) }; };
/** push the stick toward a point until close, or give up */
const walk = (g, p, pad, x, z, sec = 6, each) => {
  for (let t = 0; t < sec && Math.hypot(x - p.x, z - p.z) > 0.5; t += DT) {
    const yaw = g.views.controlYaw(p), d = Math.hypot(x - p.x, z - p.z), dx = (x - p.x) / d, dz = (z - p.z) / d;
    pad.x = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; pad.y = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz);
    each?.(); step(g);
  }
  pad.x = pad.y = 0;
};
/** a child who wants to leave can: from here, at least one way out is open */
const canLeave = (g, p, pad) => {
  const from = [p.x, p.z];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    walk(g, p, pad, from[0] + Math.sin(a) * 7, from[1] + Math.cos(a) * 7, 2.5);
    if (Math.hypot(p.x - from[0], p.z - from[1]) > 3) return true;
  }
  return false;
};

test('all five are a few steps from spawn, clear of roads, spots and the fountain', () => {
  const mine = world.props.filter((q) => MINE.includes(q.type));
  assert.equal(mine.length, 1 + 1 + 2 + 1 + PIANO.keys + 2 + POTS.n);
  const reach = { carousel: [CAROUSEL.x, CAROUSEL.z], ball: [PITCH.balls[0].x, PITCH.balls[0].z],
    slide: [SLIDE.x, SLIDE.z + SLIDE.deck + SLIDE.ramp], piano: [PIANO.x, PIANO.z], pots: [POTS.x, POTS.z] };
  for (const [name, [x, z]] of Object.entries(reach)) {
    const walkSec = Math.hypot(x - world.spawn[0][0], z - world.spawn[0][1]) / 7;
    assert.ok(walkSec < 7, `${name} is ${walkSec.toFixed(1)} s from spawn`);
  }
  for (const q of mine) {
    assert.ok(world.T.roadDist(q.x, q.z) > 4.4, `${q.type} on a road at ${q.x},${q.z}`);
    assert.ok(Math.hypot(q.x, q.z - 10) > 15, `${q.type} inside the fountain ring`);
    assert.ok(Math.abs(world.height(q.x, q.z) - 5) < 0.2, `${q.type} not on flat ground`);
  }
  assert.ok(world.T.roadDist(CAROUSEL.x, CAROUSEL.z) > CAROUSEL.r + 3.4);
  for (const [x, z] of [...world.spawn, ...world.ponySpots, ...world.npcSpots, ...world.carSpots]) {
    for (const q of mine) assert.ok(Math.hypot(q.x - x, q.z - z) > 3, `${q.type} crowds the spot ${x},${z}`);
    assert.ok(Math.hypot(x - CAROUSEL.x, z - CAROUSEL.z) > CAROUSEL.r + 2);
  }
  // one of them is right there in the first picture: inside the view of a camera that starts facing -z
  const [sx, sz] = world.spawn[0], ahead = sz - CAROUSEL.z, side = Math.abs(CAROUSEL.x - sx);
  assert.ok(ahead > 0 && side / (ahead + 5) < 0.8, 'the carousel can be seen from spawn');
  assert.ok(world.lamps.length + world.stars.length < 1400);
});

test('the meshes are small, the rows are free ones, and three levels of detail get cheaper', async () => {
  const { buildCarousel, buildBalls, buildFriends } = await import('../src/actors/playthings.js');
  let added = 0;
  for (const f of [buildCarousel, buildBalls, buildFriends]) {
    const hi = f(1), lo = f(0.5); assert.ok(hi.count < 65535 && lo.count < hi.count); added += hi.count + lo.count;
  }
  for (const q of world.props.filter((w) => MINE.includes(w.type))) for (let d = 0; d < 3; d++) {
    const m = new MeshBuilder(); PROPS[q.type].build(m, d, q.v); added += m.count;
  }
  console.log(`activities add ${added} vertices`); assert.ok(added < 60000, `${added}`);
  const rows = Object.values(ACT_ROW); assert.ok(rows.every((r) => r >= 54 && r < ROWS)); assert.equal(new Set(rows).size, rows.length);
});

test('carousel: stand still to ride, push the stick to get off', () => {
  const { g, p, pad } = solo(CAROUSEL.x + 2, CAROUSEL.z);
  run(g, 1.5); assert.equal(p.mode, 'merry', 'stood still, so a swan');
  const from = [p.x, p.z]; run(g, 4); assert.ok(Math.hypot(p.x - from[0], p.z - from[1]) > 2, 'and it goes round');
  assert.ok(Math.abs(Math.hypot(p.x - CAROUSEL.x, p.z - CAROUSEL.z) - CAROUSEL.seatR) < 0.01);
  assert.ok(g.notes.length > 5, 'with a tune'); assert.ok(g.gfx.bones.every(Number.isFinite));
  pad.x = 1; step(g); assert.equal(p.mode, 'foot'); pad.x = 0;
  run(g, 3); assert.equal(p.mode, 'foot', 'no being pulled straight back on'); assert.ok(p.grounded);
  assert.ok(canLeave(g, p, pad));
});

test('carousel: the Use prompt, the Back button, dancing, four riders and leaving mid-ride', () => {
  const g = make(), all = [0, 1, 2, 3].map((k) => join(g, CAROUSEL.x + Math.sin(k * 1.57) * 2.2, CAROUSEL.z + Math.cos(k * 1.57) * 2.2, 'c' + k));
  step(g); assert.equal(all[0].p.prompt?.icon, '🦢');
  tap(g, all[0].pad, 'use'); assert.equal(all[0].p.mode, 'merry');
  run(g, 1.5); const riders = g.players.filter((q) => q.mode === 'merry');
  assert.equal(riders.length, 4); assert.equal(new Set(riders.map((q) => q.swan)).size, 4, 'one swan each');
  const gone = riders[1].swan; g.leave(riders[1]); step(g); assert.ok(!g.acts.carousel.taken(gone), 'the swan is free again');
  tap(g, all[0].pad, 'back'); assert.equal(all[0].p.mode, 'foot');
  for (const q of g.players) if (q.mode === 'merry') { tap(g, q.pad, 'back'); assert.equal(q.mode, 'foot'); }
  run(g, 1);
  const d = all[0]; place(d.p, CAROUSEL.x + 1.4, CAROUSEL.z + 0.3); run(g, 0.2); tap(g, d.pad, 'dance');
  const a = Math.atan2(d.p.x - CAROUSEL.x, d.p.z - CAROUSEL.z); run(g, 3);
  assert.ok(d.p.dance >= 0 && d.p.mode === 'foot', 'dancers stay on their feet');
  assert.ok(g.acts.carousel.speed > 0.6, 'dancing spins it faster');
  assert.notEqual(Math.atan2(d.p.x - CAROUSEL.x, d.p.z - CAROUSEL.z).toFixed(1), a.toFixed(1), 'carried round');
});

test('ball: walking into it kicks it in, everybody celebrates, and it comes home', () => {
  const b0 = PITCH.balls[0], { g, p, pad } = solo(b0.x, b0.z - 2), b = g.acts.ball.balls[0];
  g.join(new Pad('friend', 'pad')).ui = null; const friend = g.players[1]; place(friend, 6, 33);
  walk(g, p, pad, PITCH.goal.x, PITCH.goal.z - 1, 5, () => {
    if (b.state === 'play' && g.acts.ball.goals === 0 && Math.abs(p.x - b.x) > 0.25 && p.z < b.z - 0.6) p.x += (b.x - p.x) * 0.2;
  });
  assert.ok(g.acts.ball.goals >= 1, `no goal: ball at ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
  assert.ok(g.fireworks.length + g.notes.length > 0);
  run(g, 4); assert.equal(b.state, 'play'); assert.ok(Math.hypot(b.x - b.hx, b.z - b.hz) < 0.5, 'home again');
});

test('ball: one that strays, or is left somewhere, floats back by itself', () => {
  const g = make(), [a, b] = g.acts.ball.balls;
  a.x = a.hx + 30; a.z = a.hz; step(g); assert.equal(a.state, 'home'); run(g, 2); assert.ok(Math.hypot(a.x - a.hx, a.z - a.hz) < 0.5);
  b.x = b.hx + 6; run(g, 3); assert.equal(b.state, 'play', 'not snatched away at once'); run(g, 7);
  assert.ok(Math.hypot(b.x - b.hx, b.z - b.hz) < 0.5);
  for (const q of g.acts.ball.balls) {
    assert.ok([...q.R].every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(q.R[0], q.R[1], q.R[2]) - 1) < 1e-4, 'still round');
  }
});

test('slide: walk up the steps, whee down the chute, and control comes back', () => {
  const foot = SLIDE.z + SLIDE.deck + SLIDE.ramp, gy = world.height(SLIDE.x, SLIDE.z);
  const { g, p, pad } = solo(SLIDE.x, foot + 1);
  walk(g, p, pad, SLIDE.x, SLIDE.z, 4);
  assert.ok(Math.abs(p.y - gy - SLIDE.top) < 0.1, `did not climb: ${p.y - gy}`);
  let slid = false, fastest = 0;
  walk(g, p, pad, SLIDE.x, SLIDE.z - SLIDE.deck - 1, 1, () => { slid ||= !!p.slide; });
  run(g, 3, () => { slid ||= !!p.slide; fastest = Math.max(fastest, p.speed); });
  assert.ok(slid, 'sat and slid'); assert.ok(fastest > 6, `${fastest}`); assert.ok(!p.slide, 'and finished');
  assert.ok(p.z < SLIDE.z - SLIDE.deck - SLIDE.chute + 0.8 && p.grounded && Math.abs(p.y - gy) < 0.5, `at ${p.z.toFixed(1)}`);
  assert.ok(canLeave(g, p, pad));
});

test('slide: pushing the other way does not stop or strand anyone, nor does leaving mid-slide', () => {
  const g = make(), a = join(g, SLIDE.x, SLIDE.z, 'a'), b = join(g, SLIDE.x + 6, SLIDE.z + 6, 'b');
  a.p.y = 99; place(a.p, SLIDE.x, SLIDE.z - SLIDE.deck - 0.6);
  run(g, 0.3, () => { a.pad.y = 1; a.pad.x = 1; }); assert.ok(a.p.slide > 0);
  run(g, 4, () => { a.pad.y = 1; a.pad.x = 0; }); assert.ok(!a.p.slide || a.p.slide <= 4.1);
  a.pad.y = 0; run(g, 1); assert.ok(canLeave(g, a.p, a.pad));
  a.p.y = 99; place(a.p, SLIDE.x, SLIDE.z - SLIDE.deck - 0.6); run(g, 0.2); g.leave(a.p); run(g, 0.5); assert.equal(g.players[0], b.p);
});

test('piano: stepping and dancing play notes, and the whole rainbow is a party', () => {
  const { g, p, pad } = solo(keyX(0), PIANO.z + 3);
  step(g); const quiet = g.notes.length;
  walk(g, p, pad, keyX(0), PIANO.z); assert.ok(g.notes.length > quiet, 'first key sings'); assert.equal(p.pkey, 0);
  let n = g.notes.length; run(g, 1); assert.equal(g.notes.length, n, 'standing still is quiet');
  tap(g, pad, 'dance'); run(g, 2); assert.ok(g.notes.length > n + 3, 'dancing plays along');
  p.dance = -1; const fire = () => g.fireworks.length;
  const before = fire(); let most = 0;
  walk(g, p, pad, keyX(PIANO.keys - 1) + 0.2, PIANO.z, 6, () => { most = Math.max(most, fire()); });
  assert.ok(Math.max(most, fire()) > before, 'all eight keys: fireworks');
  assert.ok(canLeave(g, p, pad));
});

test('peekaboo: friends pop up close by, all five make a party, then they swap pots', () => {
  const { g, p, pad } = solo(POTS.x, POTS.z), pk = g.acts.peekaboo;
  run(g, 1); assert.equal(pk.friends.filter((f) => f.found).length, 0);
  const [x0, z0] = potAt(0); walk(g, p, pad, x0 + 1.2 * Math.sign(POTS.x - x0), z0 + 1.2 * Math.sign(POTS.z - z0), 4);
  run(g, 0.5); assert.ok(pk.friends.some((f) => f.found && f.s > 0.8), 'somebody popped up');
  const was = pk.friends.map((f) => f.pot);
  for (let k = 0; k < POTS.n; k++) { const [x, z] = potAt(k); place(p, x + (POTS.x - x) * 0.35, z + (POTS.z - z) * 0.35); run(g, 0.4); }
  assert.equal(pk.parties, 1); run(g, 7); assert.equal(pk.party, 0);
  assert.notDeepEqual(pk.friends.map((f) => f.pot), was); assert.equal(new Set(pk.friends.map((f) => f.pot)).size, POTS.n);
  place(p, POTS.x, POTS.z); run(g, 3); assert.ok(pk.friends.every((f) => f.s < 0.6), 'and hide again');
  assert.ok(canLeave(g, p, pad));
});

test('mashing, joining, leaving and riding about among them never breaks or traps anything', () => {
  const g = make(), r = rng(11), names = Object.keys(BTN).filter((n) => n !== 'menu' && n !== 'map');
  const spots = [[CAROUSEL.x + 2, CAROUSEL.z], [CAROUSEL.x, CAROUSEL.z + 2.5], [PITCH.balls[0].x, PITCH.balls[0].z - 1.5],
    [PITCH.goal.x, PITCH.goal.z - 1], [SLIDE.x, SLIDE.z], [SLIDE.x, SLIDE.z + 8], [SLIDE.x, SLIDE.z - 3],
    [PIANO.x, PIANO.z], [POTS.x, POTS.z], [-14, 24], [12, 25]]; // the last two are a pony and a car
  const pads = [];
  const add = () => { const pad = new Pad('m' + pads.length, 'pad'), q = g.join(pad); if (q) { q.ui = null; pads.push(pad); } };
  for (let k = 0; k < 4; k++) add();
  const seen = new Set();
  for (let k = 0; k < 4 * 60 * 20; k++) {
    for (const q of g.players) {
      const pad = q.pad;
      if (r() < 0.04) { const a = r() * 6.28, m = r() < 0.4 ? 0 : r(); pad.x = Math.cos(a) * m; pad.y = Math.sin(a) * m; }
      for (const n of names) pad.press(n, r() < (pad.on[n] ? 0.8 : 0.015), 0.05);
      if (r() < 0.006) { const [x, z] = spots[Math.floor(r() * spots.length)]; g.unride(q); q.comet = null; q.slide = 0; place(q, x + r() - 0.5, z + r() - 0.5); }
    }
    if (r() < 0.002 && g.players.length > 1) g.leave(g.players[Math.floor(r() * g.players.length)]);
    if (r() < 0.004 && g.players.length < 4) add();
    g.clock.v += 0.05; g.update(0.05); g.events.length = 0; if (k % 20 === 0) g.frame(16 / 9);
    for (const q of g.players) {
      seen.add(q.mode); if (q.slide) seen.add('slide');
      assert.ok([q.x, q.y, q.z].every(Number.isFinite), `NaN at ${k}`); assert.ok((q.slide || 0) < 4.2);
    }
    for (const b of g.acts.ball.balls) {
      assert.ok([b.x, b.y, b.z].every(Number.isFinite)); assert.ok(Math.hypot(b.x - b.hx, b.z - b.hz) < 20, 'ball lost');
    }
    if (k % 200 === 0) assert.ok(g.gfx.bones.every(Number.isFinite));
  }
  assert.ok(seen.has('merry') && seen.has('slide'), [...seen].join());
  // put everything down: each child can get off and walk away from wherever they ended up
  for (const q of g.players) { for (const n of names) q.pad.press(n, false, DT); q.pad.x = q.pad.y = 0; g.together.stop(q); }
  run(g, 3);
  for (const q of g.players) { g.unride(q); q.comet = null; q.dance = -1; q.emote = null; run(g, 1); assert.ok(canLeave(g, q, q.pad), `stuck at ${q.x.toFixed(1)},${q.z.toFixed(1)}`); }
});
