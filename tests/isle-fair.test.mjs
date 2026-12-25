// Starspin Fair: the coaster goes round without a jump, anybody may hop off anywhere and walk away,
// every ride takes all five children and lets them go, and the models face outward within budget.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad, BTN } = await import('../src/core/input.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { PLAYERS } = await import('../src/brand.js');
const { PROPS } = await import('../src/world/props.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js');
const { track, frame } = await import('../src/world/isles/fair-track.js'), { ISLE, TENT, RINK, BUTTON, BALLOONS, SWINGS, G, groundAt } = await import('../src/world/isles/fair-plan.js');
const { ROWS: MINE } = await import('../src/game/isles/fair.js'), M = await import('../src/game/isles/fair-models.js');

const world = new World();
const DT = 1 / 30, X = (a) => ISLE.x + a, Z = (b) => ISLE.z + b, finite = (...a) => a.every(Number.isFinite);
const FIVE = PLAYERS.length;

const make = () => {
  const spawned = { n: 0 }, fireworks = [], meshes = {};
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { spawned.n++; }, setFixed() { }, addBlob() { }, setMesh(n, m) { meshes[n] = m; } };
  const t = { v: 0 };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [] }, input: { rumble() { } } });
  g.dress = () => { }; const real = g.firework.bind(g); g.firework = (...a) => { fireworks.push(a); real(...a); };
  g.tick = () => { t.v += DT; g.update(DT); g.events.length = 0; return g.frame(16 / 9); };
  Object.assign(g, { spawned, fireworks, meshes, fair: g.isles.all.find((s) => s.isle.id === 'fair') });
  return g;
};
const place = (g, p, x, z, y = null) => {
  Object.assign(p, { x, z, y: y ?? Math.max(-0.6, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, comet: null, mode: 'foot', host: null });
  p.last = [p.x, p.y, p.z]; Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const family = (g, n, x, z) => Array.from({ length: n }, (_, k) => {
  const pad = new Pad('p' + k, 'pad'), p = g.join(pad); p.ui = null; place(g, p, X(x) + (k - 2) * 0.9, Z(z)); return p;
});
const tap = (g, p, b) => { p.pad.press(b, false, DT); p.pad.press(b, true, DT); g.tick(); p.pad.press(b, false, DT); };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { g.tick(); each?.(t); } };
/** push the stick toward a point */
const walk = (g, p, x, z, sec = 8, near = 0.6) => {
  for (let t = 0; t < sec; t += DT) {
    const d = Math.hypot(x - p.x, z - p.z); if (d < near && p.grounded) break;
    const yaw = g.views.controlYaw(p), dx = (x - p.x) / (d || 1), dz = (z - p.z) / (d || 1);
    p.pad.x = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; p.pad.y = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz);
    g.tick();
  }
  p.pad.x = p.pad.y = 0;
};
/** from here a child can get away: at least one direction is open for a few metres */
const canLeave = (g, p) => {
  const from = [p.x, p.z];
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; walk(g, p, from[0] + Math.sin(a) * 6, from[1] + Math.cos(a) * 6, 1.6); if (Math.hypot(p.x - from[0], p.z - from[1]) > 3) return true; }
  return false;
};

test('the track: one closed, smooth line, clear of the ground, the tent and itself', () => {
  const K = track();
  assert.ok(K.len > 250 && K.len < 450, `length ${K.len}`);
  for (const a of [K.P, K.T, K.U, K.v, K.yaw]) assert.ok(a.every(Number.isFinite));
  let top = 0, seaward = 0;
  for (let k = 0; k < K.n; k++) {
    const q = ((k + 1) % K.n) * 3, i = k * 3, x = K.P[i], y = K.P[i + 1], z = K.P[i + 2];
    assert.ok(Math.hypot(K.P[q] - x, K.P[q + 1] - y, K.P[q + 2] - z) < K.step * 1.1, `gap at ${k}`);
    assert.ok(K.T[i] * K.T[q] + K.T[i + 1] * K.T[q + 1] + K.T[i + 2] * K.T[q + 2] > 0.9, `kink at ${k}`);
    assert.ok(Math.abs(K.U[i] * K.T[i] + K.U[i + 1] * K.T[i + 1] + K.U[i + 2] * K.T[i + 2]) < 0.05, 'up is square to the track');
    assert.ok(Math.hypot(K.U[q] - K.U[i], K.U[q + 1] - K.U[i + 1], K.U[q + 2] - K.U[i + 2]) < 0.3, `the car would flip at ${k}`);
    assert.ok(y - Math.max(-0.62, groundAt(x, z)) > 0.25, `track in the ground at ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`);
    assert.ok(y - world.height(X(x), Z(z)) > 0.25, `track in the real terrain at ${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`);
    assert.ok(Math.hypot(x - TENT.x, z - TENT.z) > TENT.r + 1, 'through the big top');
    assert.ok(K.v[k] > 3 && K.v[k] < 14, `speed ${K.v[k]}`);
    top = Math.max(top, y); seaward = Math.max(seaward, Math.hypot(x, z));
  }
  assert.ok(top > 18, 'a proper hill'); assert.ok(seaward > ISLE.r - 6, 'it swoops out over the sea');
  assert.ok(K.kind.filter((q) => q === 'l').length > 40, 'a loop');
});

test('a full lap with every child aboard: no jumps, no NaN, nothing under the ground, and it stops where it started', () => {
  const g = make(), kids = family(g, FIVE, 1, -38.4), c = g.fair.coaster;
  g.tick();
  for (const p of kids) {
    const near = g.nearest(p); assert.ok(near && near.text === 'Ride the comet', `offer for child ${p.slot}: ${near?.text}`); near.go();
    assert.equal(p.mode, 'ride'); assert.equal(p.host, c);
  }
  assert.equal(c.riders(), FIVE); assert.ok(c.who.length >= 5, 'five seats or more');
  assert.equal(new Set(kids.map((p) => p.fairSeat)).size, FIVE, 'a seat each');
  const last = kids.map((p) => [p.x, p.y, p.z]), start = [...c.cars[0].p]; let t = 0, high = 0, moved = false;
  run(g, 1); // let the hop into the seat finish
  kids.forEach((p, k) => { last[k] = [p.x, p.y, p.z]; });
  for (; t < 90 && !(moved && c.state === 'wait'); t += DT) {
    const f = g.tick(); moved ||= c.state === 'run';
    kids.forEach((p, k) => {
      assert.ok(finite(p.x, p.y, p.z, p.yaw, p.headY, ...p.cam.eye), `NaN at ${t.toFixed(1)} s`);
      const step = Math.hypot(p.x - last[k][0], p.y - last[k][1], p.z - last[k][2]);
      assert.ok(step < 14 * DT * 1.35, `child ${k} jumped ${step.toFixed(2)} m at ${t.toFixed(1)} s`);
      assert.ok(p.y - world.height(p.x, p.z) > 0.6 && p.y > 0.6, `child ${k} in the ground at ${p.x | 0},${p.y.toFixed(1)},${p.z | 0}`);
      assert.ok(p.cam.eye[1] >= Math.max(0, world.height(p.cam.eye[0], p.cam.eye[2])), 'camera under the ground');
      last[k] = [p.x, p.y, p.z]; high = Math.max(high, p.y);
    });
    assert.ok(f.views.every((v) => finite(...v.eye, v.yaw, v.pitch)));
    for (const k of MINE) for (let i = k * ROW_W * 4; i < (k + 1) * ROW_W * 4; i++) assert.ok(Number.isFinite(g.gfx.bones[i]), 'NaN bone');
    for (const p of kids) for (let i = 0; i < 12; i++) assert.ok(Number.isFinite(g.gfx.bones[p.rig.row * ROW_W * 4 + 16 + i]), 'NaN doll bone');
  }
  assert.ok(moved, 'the train set off by itself'); assert.equal(c.state, 'wait', 'and came back'); assert.ok(t > 25 && t < 75, `lap of ${t.toFixed(0)} s`);
  assert.ok(high > 18, 'right over the hill'); assert.ok(Math.hypot(...c.cars[0].p.map((v, i) => v - start[i])) < 0.6, 'stopped at the station');
  for (const p of kids) assert.equal(p.mode, 'ride', 'still aboard, free to go round again');
  run(g, 9); assert.equal(c.state, 'run', 'round again after a rest');
});

test('hop off anywhere on the track: float down softly, land or swim, and walk away', () => {
  const K = track();
  const g = make(), [p] = family(g, 1, 3, -38.4), c = g.fair.coaster; g.tick();
  for (let q = 0; q < 22; q++) {
    const s = (q / 22) * K.len + 2;
    place(g, p, X(3), Z(-38.4));
    assert.ok(c.board(p, q % 6), `board ${q}`);
    c.state = 'run'; c.s = s; c.place(); for (let k = 0; k < 10; k++) g.tick();
    const high = p.y;
    tap(g, p, BTN.back);
    if (p.mode !== 'foot') g.unride(p); // whichever button hops off
    assert.equal(p.mode, 'foot', `let go at ${s | 0} m`); assert.equal(p.host, null); assert.equal(c.riders(), 0);
    let worst = 0, k = 0;
    for (; k < 30 * 30 && !p.grounded; k++) {
      g.tick(); assert.ok(finite(p.x, p.y, p.z, p.vy)); worst = Math.min(worst, p.vy);
      assert.ok(p.y > world.height(p.x, p.z) - 0.75, `inside the hill at ${s | 0} m`);
    }
    assert.ok(p.grounded, `never landed from ${s | 0} m (${high.toFixed(1)} m up)`);
    assert.ok(worst > -5.5, `fell too fast from ${s | 0} m: ${worst.toFixed(1)}`);
    assert.ok(canLeave(g, p), `stuck after hopping off at ${s | 0} m: ${(p.x - ISLE.x).toFixed(1)},${p.y.toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`);
    c.state = 'wait'; c.s = 0;
  }
});

test('every other ride takes all five, moves them, and lets go by hop-off, fly-to-friend and leaving', () => {
  const g = make(), kids = family(g, FIVE, 0, 4), F = g.fair; g.tick();
  for (const [ride, away] of [[F.swings, 9], [F.cups, 4], [F.boat, 6], [F.clouds, 6]]) {
    const name = ride.constructor.name;
    assert.ok(ride.who.length >= 5, `${name}: seats`);
    const [sx, , sz] = ride.spot();
    for (const [k, p] of kids.entries()) place(g, p, sx + (k - 2) * 0.8, sz + 1.5);
    for (const [k, p] of kids.entries()) assert.ok(ride.board(p, k), `${name}: board ${k}`);
    const moved = kids.map(() => 0); let last = kids.map((p) => [p.x, p.y, p.z]);
    run(g, 1); last = kids.map((p) => [p.x, p.y, p.z]);
    run(g, 14, () => {
      if (name === 'Clouds') for (const [k, p] of kids.entries()) { p.pad.x = Math.sin(g.time * 0.9 + k * 1.3); p.pad.y = Math.cos(g.time * 1.3 + k * 2.1); }
      if (name === 'Cups' || name === 'Boat') for (const p of kids) { if (Math.random() < 0.03) { p.pad.press(BTN.jump, false, DT); p.pad.press(BTN.jump, true, DT); } else p.pad.press(BTN.jump, false, DT); }
      kids.forEach((p, k) => {
        assert.ok(finite(p.x, p.y, p.z, p.yaw, p.headY, ...p.cam.eye), `${name}: NaN`);
        const step = Math.hypot(p.x - last[k][0], p.y - last[k][1], p.z - last[k][2]);
        assert.ok(step < 0.6, `${name}: child ${k} jumped ${step.toFixed(2)} m`);
        assert.ok(p.y > world.height(p.x, p.z) + 0.4, `${name}: child in the ground`);
        moved[k] += step; last[k] = [p.x, p.y, p.z];
      });
    });
    for (const p of kids) { p.pad.x = p.pad.y = 0; p.pad.press(BTN.jump, false, DT); assert.equal(p.mode, 'ride', `${name}: still riding`); }
    assert.ok(Math.max(...moved) > 2, `${name}: went nowhere (${Math.max(...moved).toFixed(1)} m)`);
    if (name === 'Clouds') for (const c of ride.all) assert.ok(Math.hypot(c.x - ride.x, c.z - ride.z) < 7.6, 'a cloud left the ring');
    // three different doors out
    g.unride(kids[0]); g.unride(kids[1]); g.unride(kids[2]);
    g.find(kids[3]); if (kids[3].mode === 'ride') g.unride(kids[3]); // beside a friend already, so it only sends hearts
    const left = kids[4]; g.leave(left);
    assert.equal(left.host, null, `${name}: leaving lets go`);
    run(g, 0.2);
    assert.equal(ride.riders(), 0, `${name}: nobody left behind`);
    kids[4] = g.join(left.pad); kids[4].ui = null; place(g, kids[4], sx + away, sz + away);
    run(g, 6);
    for (const p of kids.slice(0, 3)) { assert.equal(p.mode, 'foot'); assert.ok(p.grounded || p.swim, `${name}: child ${p.slot} never landed, ${p.y}`); assert.ok(canLeave(g, p), `${name}: stuck at ${(p.x - ISLE.x).toFixed(1)},${(p.z - ISLE.z).toFixed(1)}`); }
    run(g, 20); // the ride comes to rest by itself and can be boarded again
    place(g, kids[0], sx, sz); assert.ok(ride.board(kids[0], 0) || ride.board(kids[0], 1), `${name}: ride again`); g.unride(kids[0]); run(g, 4);
  }
});

test('every ride and plaything offers itself with a button, a picture and a few words', () => {
  const g = make(), [p] = family(g, 1, 0, 4), F = g.fair; g.tick();
  const offers = (x, z, y = null) => { place(g, p, X(x), Z(z), y); g.tick(); const seen = []; F.offer(p, (ox, oy, oz, r, o) => { if (Math.hypot(p.x - ox, (p.y - oy) * 0.7, p.z - oz) < r) seen.push(o); }); return seen; };
  for (const [x, z, text] of [[1, -38.4, 'Ride the comet'], [SWINGS.x + 3.4, SWINGS.z, 'Ride the swings'], [19, -5, 'Ride the teacup'], [13, 42, 'Ride the swan'], [29, 24.2, 'Ride a cloud'], [BALLOONS.x + 1.8, BALLOONS.z, 'Take a balloon'], [-29, 30, 'Popcorn'], [-18.5, 23.5, 'Candy floss'], [BUTTON.x, BUTTON.z, 'Fireworks']]) {
    const o = offers(x, z).find((q) => q.text === text);
    assert.ok(o, `no "${text}" at ${x},${z}: ${offers(x, z).map((q) => q.text)}`); assert.ok(o.icon && o.text.length < 20);
  }
});

test('balloons in the child\'s own colour follow along, treats are eaten, friends make the fireworks bigger', () => {
  const g = make(), kids = family(g, FIVE, BALLOONS.x + 2, BALLOONS.z), P = g.fair.play; g.fair.build(g.gfx); g.tick();
  for (const p of kids) P.give(p);
  run(g, 1);
  for (const p of kids) { const b = P.balloons.get(p); assert.ok(b && Math.hypot(b.x - p.x, b.z - p.z) < 1.5 && b.y > p.y + 1.5, 'balloon over the child'); }
  walk(g, kids[0], X(RINK.x), Z(RINK.z), 12); run(g, 2);
  { const b = P.balloons.get(kids[0]); assert.ok(Math.hypot(b.x - kids[0].x, b.z - kids[0].z) < 1.5, 'it came along'); }
  P.release(kids[0]); run(g, 12); assert.equal(P.balloons.has(kids[0]), false, 'and flew off when asked');
  P.treat(kids[1], 'corn'); P.treat(kids[2], 'floss'); run(g, 14); assert.equal(P.treats.size, 0, 'all eaten');
  for (const p of kids) place(g, p, X(BUTTON.x + 30), Z(BUTTON.z));
  place(g, kids[0], X(BUTTON.x), Z(BUTTON.z)); g.fireworks.length = 0; P.fireworks(kids[0]); const solo = g.fireworks.length;
  run(g, 4); for (const [k, p] of kids.entries()) place(g, p, X(BUTTON.x) + Math.sin(k) * 1.8, Z(BUTTON.z) + Math.cos(k) * 1.8);
  g.fireworks.length = 0; P.fireworks(kids[0]); assert.ok(solo >= 5 && g.fireworks.length > solo * 2, `solo ${solo}, together ${g.fireworks.length}`);
});

test('skating leaves trails, the spotlights follow a dancer, and teacups spin faster when pressed together', () => {
  const g = make(), kids = family(g, 2, RINK.x - 4, RINK.z), [a, b] = kids, F = g.fair; g.tick();
  const before = g.spawned.n; a.pad.press(BTN.run, true, DT); walk(g, a, X(RINK.x + 4), Z(RINK.z), 3); assert.ok(g.spawned.n - before > 20, 'trails');
  const at = F.play.tent(2, 2); place(g, a, at[0], at[1]); place(g, b, at[0] + 1, at[1] + 1); a.dance = 0; a.danceT = 1; run(g, 3);
  assert.ok(F.play.lamps.every((l) => Math.hypot(l.aim[0] - a.x, l.aim[2] - a.z) < 0.6), 'lamps on the dancer');
  F.cups.board(a, 0); F.cups.board(b, 2); run(g, 1);
  F.cups.press(a); run(g, 2); const alone = F.cups.e; F.cups.e = 0; F.cups.press(a); F.cups.press(b); assert.ok(F.cups.e > alone && F.cups.e >= 1.5, 'together is faster');
});

test('nothing is busy when nobody is near', () => {
  const g = make(), [p] = family(g, 1, 0, 4); place(g, p, 0, 20); g.tick();
  const b = Float32Array.from(g.gfx.bones.subarray(MINE[0] * ROW_W * 4, (MINE[3] + 1) * ROW_W * 4)); run(g, 2);
  assert.deepEqual(g.gfx.bones.subarray(MINE[0] * ROW_W * 4, (MINE[3] + 1) * ROW_W * 4), b);
});

const winding = (p, n, idx) => {
  let bad = 0, all = 0;
  for (let k = 0; k < idx.length; k += 3) {
    const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]], A = p(a), B = p(b), C = p(c), u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const gn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = [0, 1, 2].map((i) => n(a)[i] + n(b)[i] + n(c)[i]);
    if (Math.hypot(...gn) < 1e-7) continue; all++; if (gn[0] * N[0] + gn[1] * N[1] + gn[2] * N[2] < 0) bad++;
  }
  return bad / all;
};
const mine = world.props.filter((q) => Math.hypot(q.x - ISLE.x, q.z - ISLE.z) < ISLE.r + 20);

test('props face outward, get cheaper with distance and keep to the isle budget', () => {
  const names = new Set(mine.map((q) => q.type).filter((n) => n.startsWith('fair')));
  assert.ok(names.size >= 14, `${names.size} fair props`);
  const total = [0, 0, 0];
  for (const q of mine) {
    const counts = [0, 1, 2].map((d) => {
      const m = new MeshBuilder(); PROPS[q.type].build(m, d, q.v); assert.ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite), q.type);
      if (q.type.startsWith('fair')) { const bad = winding((i) => m.p.slice(i * 3, i * 3 + 3), (i) => m.n.slice(i * 3, i * 3 + 3), m.i); assert.ok(bad < 0.03, `${q.type} lod${d} winding ${bad.toFixed(3)}`); }
      total[d] += m.count; return m.i.length / 3;
    });
    assert.ok(counts[0] >= counts[1] && counts[1] >= counts[2], `${q.type} ${counts}`);
  }
  console.log('fair isle vertices', total, total[0] + total[1] + total[2]);
  assert.ok(total[0] + total[1] + total[2] < 180000, `budget: ${total}`);
});

test('moving models face outward, use only their own bones and are cheaper from afar', () => {
  for (const [name, make_, bones] of [['cars', M.buildCars, M.CARS], ['swings', M.buildSwings, SWINGS.seats + 1], ['rides', M.buildRides, 5], ['bits', M.buildBits, M.BITS.lamp + 4]]) {
    const [hi, lo] = [1, 0.5].map((q) => make_(q));
    for (const P of [hi, lo]) {
      assert.ok(P.count < 65536, `${name}: 16-bit indices`);
      const f = new Float32Array(P.data.buffer), i8 = new Int8Array(P.data.buffer);
      for (let k = 0; k < P.count; k++) assert.ok(P.data[k * 28 + 20] < bones && finite(f[k * 7], f[k * 7 + 1], f[k * 7 + 2]), `${name}: bone`);
      const bad = winding((i) => [f[i * 7], f[i * 7 + 1], f[i * 7 + 2]], (i) => [i8[i * 28 + 12], i8[i * 28 + 13], i8[i * 28 + 14]], P.index);
      assert.ok(bad < 0.03, `${name} winding ${bad.toFixed(3)}`);
    }
    assert.ok(lo.count < hi.count * 0.7, `${name}: ${hi.count} then ${lo.count}`);
  }
  assert.ok(M.BITS.lamp + 4 <= 30, 'one bone row holds thirty');
});

test('stars, animals and names: everything can be reached on the isle', async () => {
  const { HERDS, SPOTS } = await import('../src/world/isles/fair.js');
  const stars = world.stars.filter(([x, , z]) => Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r + 20);
  assert.ok(stars.length >= 15 && stars.length <= 22, `${stars.length} stars`);
  for (const [x, y, z] of stars) for (const s of world.solids) assert.ok(!(y - 0.1 > s.y0 && y + 0.1 < s.y1 && world.inside(s, x, z)), `a star inside something at ${x - ISLE.x},${y},${z - ISLE.z}`);
  assert.ok(SPOTS.length >= 2 && SPOTS.length <= 4); for (const [, x, z, n] of HERDS) assert.ok(n >= 2 && world.height(X(x), Z(z)) > 0.8, 'herds on land');
  assert.ok(Math.hypot(...[0, 1].map((i) => [BUTTON.x, BUTTON.z - 12][i])) > 5);
  for (const q of mine) if (q.type !== 'fairtrack' && q.type !== 'fairlights') assert.ok(Math.hypot(q.x - X(0), q.z - Z(12)) > 5, `${q.type} by the lantern`);
});
