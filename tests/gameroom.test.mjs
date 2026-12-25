// The airship's game room: six games, no losing, anybody can drop in, everything comes home.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'),
  { Game } = await import('../src/game/game.js'), { Pad, BTN } = await import('../src/core/input.js'),
  { ROWS, ROW_W, BONE0 } = await import('../src/gfx/layout.js'), { rng } = await import('../src/core/math.js'),
  { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PROPS } = await import('../src/world/props.js'),
  { FRAME, spots, layoutGameroom, toWorld, toLocal, RUN } = await import('../src/world/gameroom.js'),
  { Gameroom } = await import('../src/game/gameroom.js'),
  { MESHES, BONES, ROWS_USED, maker, buildGameMesh } = await import('../src/actors/gamethings.js');

const world = new World();
world.put('gamefloor', FRAME.x, FRAME.z, { y: FRAME.y }); // the stand-in floor, until the airship has its room
layoutGameroom(world, FRAME);
const S = spots(FRAME), F = FRAME;
// the ship's walls, so that "never pushed out of the room" means something
for (const [a, b, hx, hz] of [[0, -S.hd - 0.3, S.hw + 0.6, 0.3], [0, S.hd + 0.3, S.hw + 0.6, 0.3], [-S.hw - 0.3, 0, 0.3, S.hd], [S.hw + 0.3, 0, 0.3, S.hd]]) {
  const [x, z] = toWorld(F, a, b); world.addSolid({ x, z, r: 0, hx, hz, ry: F.ry, y0: F.y - 1, y1: F.y + 6 });
}

const DT = 1 / 30;
const make = () => {
  const paint = new Paint((x, z) => world.height(x, z)), t = { v: 0 }, notes = [];
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn(x, y, z) { assert.ok(Number.isFinite(x + y + z)); }, setFixed() { }, addBlob() { }, setMesh() { } };
  const sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0],
    ctx: { state: 'running', currentTime: 0 }, sfx: {}, tone: (f, a, len, vol) => { assert.ok(f > 20 && vol < 0.4, `tone ${f} ${vol}`); notes.push(f); } };
  const g = new Game({ world, paint, gfx, sound, input: { rumble() { } } });
  g.dress = () => { }; Object.assign(g, { clock: t, notes });
  const room = new Gameroom(g, F); // wired in exactly as game.js will
  const { update, offer } = g.acts;
  g.acts.update = (dt) => { update.call(g.acts, dt); room.update(dt); };
  g.acts.offer = (p, put) => { offer.call(g.acts, p, put); room.offer(p, put); };
  g.room = room; return g;
};
const step = (g) => { g.clock.v += DT; g.update(DT); g.events.length = 0; };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { each?.(); step(g); } };
const tap = (g, pad, n = 'use') => { pad.press(n, false, DT); pad.press(n, true, DT); step(g); pad.press(n, false, DT); };
const place = (p, a, b) => {
  const [x, z] = toWorld(F, a, b);
  p.x = x; p.z = z; p.y = world.surface(x, z, F.y + 0.6); p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true;
  Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
let pads = 0;
const join = (g, a = 0, b = 3.5) => {
  const pad = new Pad('p' + pads++, 'pad'), p = g.join(pad);
  p.ui = null; place(p, a, b); return { p, pad };
};
const solo = (a, b) => { const g = make(); return { g, ...join(g, a, b) }; };
/** push the stick toward a point of the room until close, or give up */
const walk = (g, p, pad, a, b, sec = 5) => {
  const [x, z] = toWorld(F, a, b);
  for (let t = 0; t < sec && Math.hypot(x - p.x, z - p.z) > 0.25; t += DT) {
    const yaw = g.views.controlYaw(p), d = Math.hypot(x - p.x, z - p.z), dx = (x - p.x) / d, dz = (z - p.z) / d;
    pad.x = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; pad.y = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz);
    step(g);
  }
  pad.x = pad.y = 0;
};
const finite = (g, k) => {
  for (const p of g.players) assert.ok([p.x, p.y, p.z].every(Number.isFinite), `player NaN at ${k}`);
  const r = g.room;
  for (const q of [...r.bowl.balls, ...r.bowl.pins]) assert.ok([q.a, q.b, q.y].every(Number.isFinite), `bowling NaN at ${k}`);
  for (const q of r.marbles.marbles) assert.ok([q.u, q.y].every(Number.isFinite), `marble NaN at ${k}`);
  for (const row of Object.values(ROWS_USED)) for (let i = row * ROW_W * 4; i < (row + 1) * ROW_W * 4; i++) assert.ok(Number.isFinite(g.gfx.bones[i]), `bone NaN row ${row} at ${k}`);
};
const allHome = (g) => {
  const r = g.room;
  for (const q of r.bowl.balls) assert.equal(q.state, 'rack', 'a ball is not home');
  for (const o of r.bowl.pins) assert.ok(o.state === 'up' && Math.hypot(o.a - o.ha, o.b - o.hb) < 1e-6, 'a pin is not up');
  for (const q of r.frog.bags) assert.equal(q.state, 'home', 'a beanbag is not home');
  for (const q of r.marbles.marbles) assert.equal(q.state, 'wait', 'a marble is still out');
  for (const q of r.paint.blobs_) assert.ok(!q.on);
};

// ---------------------------------------------------------------- models
const winding = (m) => {
  let bad = 0, all = 0;
  for (let k = 0; k < m.i.length; k += 3) {
    const [a, b, c] = [m.i[k], m.i[k + 1], m.i[k + 2]], P = (q) => m.p.slice(q * 3, q * 3 + 3), n = (q) => m.n.slice(q * 3, q * 3 + 3);
    const A = P(a), u = P(b).map((v, i) => v - A[i]), v = P(c).map((w, i) => w - A[i]);
    const g = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = n(a).map((x, i) => x + n(b)[i] + n(c)[i]);
    if (Math.hypot(...g) < 1e-9) continue; all++;
    if (g[0] * N[0] + g[1] * N[1] + g[2] * N[2] < -1e-9) bad++;
  }
  return all ? bad / all : 0;
};

test('rigged meshes: four bone rows, no bone used twice, wound outward, small', () => {
  assert.deepEqual(Object.values(ROWS_USED), [140, 141, 142, 143]);
  const owner = new Map(); let total = 0;
  for (const [name, def] of Object.entries(MESHES)) {
    const { m, use } = maker(1); def.fn(m, use);
    assert.ok(m.p.every(Number.isFinite), name); assert.ok(m.count < 65536, `${name} ${m.count}`); assert.ok(winding(m) < 0.03, `${name} winding ${winding(m)}`);
    for (let k = 0; k < m.count; k++) {
      const bone = m.b[k * 5]; assert.ok(bone >= 0 && BONE0 + bone * 3 + 2 < ROW_W, `${name} bone ${bone}`);
      const key = `${def.row}:${bone}`; if (!owner.has(key)) owner.set(key, name); assert.equal(owner.get(key), name, `bone ${key} shared by ${owner.get(key)} and ${name}`);
    }
    const lo = buildGameMesh(name, 0.5); assert.ok(lo.count < m.count, `${name} far level is not cheaper`);
    total += m.count;
  }
  console.log(`rigged: ${total} vertices, ${owner.size} bones`);
  assert.ok(total < 65000, `${total}`);
});

test('props: three levels that get cheaper, wound outward, in the room, none hides another', () => {
  const mine = world.props.filter((q) => q.type.startsWith('game') && q.type !== 'gamefloor' && Math.hypot(q.x - F.x, q.z - F.z) < 12); // not the ones that stand in the airship
  let total = 0; const counts = {};
  for (const q of mine) {
    counts[q.type] = (counts[q.type] || 0) + 1;
    const c = [0, 1, 2].map((d) => { const m = new MeshBuilder(); PROPS[q.type].build(m, d, q.v); assert.ok(m.p.every(Number.isFinite), q.type); assert.ok(winding(m) < 0.1, `${q.type} lod${d} winding ${winding(m)}`); if (d === 0) total += m.count; return m.i.length; });
    assert.ok(c[0] >= c[1] && c[1] >= c[2], `${q.type} ${c}`);
    const [a, b] = toLocal(F, q.x, q.z); assert.ok(Math.abs(a) < S.hw && Math.abs(b) <= S.hd, `${q.type} outside the room at ${a},${b}`); assert.equal(q.y, F.y);
  }
  console.log(`static: ${total} vertices`, JSON.stringify(counts));
  assert.ok(total < 60000);
  // the door belongs in the middle of the front wall: keep the way in clear
  for (let a = -2.4; a <= 2; a += 0.3) { const [x, z] = toWorld(F, a, S.hd - 0.6), q = { x, y: F.y + 0.07, z }; assert.ok(!world.push(q, 0.35, 1.3, 0.6), `front blocked at ${a}`); }
});

test('the set follows its frame: turned and moved, every place turns with it', () => {
  const f = { x: 40, y: 200, z: -60, ry: 1.3, w: 15, d: 11 };
  for (const [a, b] of [[0, 0], [3, -2], [-7, 5]]) { const [x, z] = toWorld(f, a, b), l = toLocal(f, x, z); assert.ok(Math.hypot(l[0] - a, l[1] - b) < 1e-9); }
  const w2 = { props: [], put(type, x, z, o) { this.props.push({ type, x, z, ...o }); return this; } };
  layoutGameroom(w2, f);
  for (const p of w2.props) { const [a, b] = toLocal(f, p.x, p.z); assert.ok(Math.abs(a) < f.w / 2 && Math.abs(b) <= f.d / 2 + 1e-6, p.type); assert.equal(p.y, f.y); }
});

test('asleep when nobody is within 40 m, and draws nothing', () => {
  const g = make(), D = [];
  run(g, 0.5); g.room.draw(D, () => { }); assert.equal(D.length, 0); assert.equal(g.room.awake, false);
  const { p } = join(g, 0, 3); run(g, 0.2); g.room.draw(D, () => { }); assert.ok(g.room.awake && D.length === 8);
  for (const d of D) assert.ok(d.rows.every((r) => r >= 140 && r <= 143));
  p.x += 80; step(g); assert.equal(g.room.awake, false);
});

// ---------------------------------------------------------------- each game, again and again
test('the room wakes into colour round the first child through the door', () => {
  const g = make(), [x, z] = toWorld(F, 0, 0);
  run(g, 0.5); assert.equal(g.paint.goal[g.paint.at(x, z)], 0, 'nobody there: still porcelain');
  join(g, 2, 3); run(g, 4);
  for (const [a, b] of [[0, 0], [-S.hw, -S.hd], [S.hw, S.hd], [-S.hw, S.hd], [S.hw, -S.hd]]) {
    const [u, v] = toWorld(F, a, b); assert.ok(g.paint.amount(u, v) > 120, `asleep at ${a},${b}: ${g.paint.amount(u, v)}`);
  }
  assert.equal(g.room.wave, null, 'and the ring has finished');
});

test('dance floor: a tile lights under your feet, dancing makes a flower, the whole floor is a party', () => {
  const [ca, cb] = S.floor.cells[0], { g, p, pad } = solo(ca, cb), d = g.room.dance;
  run(g, 0.2); const lit = () => d.lights.filter((L) => L.cell >= 0);
  assert.ok(lit().some((L) => L.cell === 0 && L.colour === p.slot), 'own colour under own feet');
  run(g, 5); assert.ok(lit().some((L) => L.cell === 0), 'stays lit while you stand');
  place(p, ...S.floor.cells[7]); step(g); assert.equal(p.prompt?.icon, '💃');
  tap(g, pad); assert.ok(p.dance >= 0, 'the prompt starts a dance');
  let most = 0; run(g, 3, () => { most = Math.max(most, lit().filter((L) => L.colour === p.slot).length); });
  assert.ok(most >= 4, `dancing lit ${most}`);
  for (let round = 0; round < 3; round++) {
    const before = g.room.parties; p.dance = -1;
    for (const c of S.floor.cells) { place(p, ...c); step(g); step(g); }
    assert.ok(g.room.parties > before, 'whole floor: party'); run(g, 1);
  }
});

test('dance floor: five children, five colours, patterns when they dance together', () => {
  const g = make(), kids = [0, 6, 12, 18, 9].map((c) => join(g, ...S.floor.cells[c])), d = g.room.dance;
  assert.equal(new Set(kids.map((k) => k.p.slot)).size, 5);
  run(g, 0.3);
  for (const { p } of kids) assert.ok(d.lights.some((L) => L.cell >= 0 && L.colour === p.slot), `child ${p.slot} has no light`);
  for (const { p } of kids) p.dance = 0;
  let white = 0; run(g, 4, () => { white = Math.max(white, d.lights.filter((L) => L.cell >= 0 && L.colour === 5).length); });
  assert.ok(white >= 1, 'comets when dancing together'); assert.equal(d.dancers, 5);
  const cells = d.lights.filter((L) => L.cell >= 0).map((L) => L.cell); assert.equal(new Set(cells).size, cells.length, 'one light to a tile');
});

test('bowling: roll, pins giggle and tumble, hop back up, balls come home, over and over', () => {
  const { g, p, pad } = solo(S.lane.a, S.lane.bowl - 0.1), bowl = g.room.bowl;
  step(g); assert.equal(p.prompt?.icon, '🎳');
  let downs = 0;
  for (let round = 0; round < 8; round++) {
    place(p, S.lane.a + (round % 3 - 1) * 0.4, S.lane.bowl - 0.1); step(g); tap(g, pad);
    assert.equal(bowl.balls.filter((q) => q.state !== 'rack').length >= 1, true);
    let fell = 0; run(g, 3, () => { fell = Math.max(fell, bowl.pins.filter((o) => o.state !== 'up').length); });
    downs += fell; assert.ok(fell >= 1, `round ${round}: the ball missed everybody`);
    run(g, 9); finite(g, round); allHome(g);
  }
  assert.ok(downs >= 14, `only ${downs} pins in eight rolls`);
});

test('bowling: all six down is a party for everyone, and three balls can roll at once', () => {
  const { g, p, pad } = solo(S.lane.a, S.lane.bowl - 0.1), bowl = g.room.bowl;
  for (let round = 1; round <= 2; round++) {
    step(g); const before = g.room.parties;
    for (const o of bowl.pins) bowl.knock(o, (o.a - S.lane.a) * 2, -2);
    assert.equal(bowl.strikes, round); assert.equal(g.room.parties, before + 1);
    run(g, 8); allHome(g);
  }
  for (let k = 0; k < 3; k++) tap(g, pad);
  assert.equal(bowl.balls.filter((q) => q.state === 'roll').length, 3); tap(g, pad); run(g, 12); allHome(g);
});

test('paint wall: throw your own shape, five each, then show it off and start a new one', () => {
  const g = make(), kids = [-1.8, -0.9, 0, 0.9, 1.8].map((u) => join(g, S.wall.a + u, S.wall.b + 2)), paint = g.room.paint;
  step(g); for (const k of kids) assert.equal(k.p.prompt?.icon, '🎨');
  for (let round = 0; round < 2; round++) {
    for (let k = 0; k < 7; k++) { for (const c of kids) tap(g, c.pad); run(g, 0.7); }
    assert.equal(paint.count, 25, 'the canvas holds five splats each');
    for (const c of [0, 1, 2, 3, 4]) assert.equal(paint.splats.filter((q) => q.on && q.c === c).length, 5);
    for (const q of paint.splats) assert.ok(Math.abs(q.u) <= S.wall.hw && q.v > S.wall.y0 && q.v < S.wall.y1, `splat off the canvas ${q.u},${q.v}`);
    place(kids[0].p, S.buttons[0].a, S.buttons[0].b + 0.45); step(g);
    assert.equal(kids[0].p.prompt?.icon, '🖼️'); tap(g, kids[0].pad); assert.equal(paint.state, 'show');
    run(g, 7); assert.equal(paint.state, 'paint'); assert.equal(paint.count, 0, 'a clean canvas'); assert.equal(paint.shows, round + 1);
    place(kids[0].p, S.wall.a - 1.8, S.wall.b + 2);
  }
});

test('frog: every beanbag finds the mouth and comes back, the fifth is a party', () => {
  const { g, p, pad } = solo(S.toss.a, S.toss.b), frog = g.room.frog;
  step(g); assert.equal(p.prompt?.icon, '🐸');
  for (let k = 0; k < 15; k++) {
    const before = g.room.parties; tap(g, pad); let wide = 0; run(g, 1.6, () => { wide = Math.max(wide, frog.open); });
    assert.equal(frog.fed, k + 1); assert.ok(wide > 0.5, 'mouth opened');
    run(g, 0.3); if (frog.fed % 5 === 0) assert.ok(g.room.parties > before, `no party at ${frog.fed}`);
  }
  tap(g, pad); tap(g, pad); tap(g, pad); run(g, 4); allHome(g); finite(g, 'frog');
});

test('flower song: copy the tune; a wrong step only giggles; tunes grow', () => {
  const { g, p, pad } = solo(S.song.a, S.song.b + 0.5), song = g.room.song;
  step(g); assert.equal(p.prompt?.icon, '🎵');
  const stepOn = (k) => { place(p, S.song.a, S.song.b); step(g); place(p, ...S.petals[k]); step(g); run(g, 0.1); };
  const lengths = [];
  for (let round = 0; round < 5; round++) {
    place(p, S.song.a, S.song.b + 0.5); step(g); tap(g, pad); assert.equal(song.state, 'sing'); run(g, 6); assert.equal(song.state, 'listen');
    lengths.push(song.tune.length);
    if (round === 1) {
      stepOn(song.tune[0]); const at = song.at;
      stepOn((song.tune[1] + 2) % 5 === song.tune[1] ? 0 : (song.tune[1] + 2) % 5); assert.equal(song.at, at, 'nothing is lost'); assert.equal(song.misses, 1);
      run(g, 6); assert.equal(song.state, 'listen');
      for (const k of song.tune.slice(at)) stepOn(k);
    } else for (const k of song.tune) stepOn(k);
    assert.equal(song.songs, round + 1, 'song finished'); run(g, 4); assert.equal(song.state, 'idle');
  }
  assert.deepEqual(lengths, [2, 3, 4, 5, 3]);
  place(p, S.song.a, S.song.b + 0.5); step(g); tap(g, pad); run(g, 5); place(p, 4, 3); run(g, 30); assert.equal(song.state, 'idle', 'walking away is fine');
});

test('flower song: five children share one tune', () => {
  const g = make(), kids = S.petals.map(([a, b]) => join(g, a + 1.5, b - 0.2)), song = g.room.song;
  step(g); song.start(); run(g, 6); assert.equal(song.state, 'listen');
  for (const k of song.tune) { const c = kids[k]; place(c.p, ...S.petals[k]); step(g); run(g, 0.2); place(c.p, S.petals[k][0] + 1.5, S.petals[k][1] - 0.2); step(g); }
  assert.equal(song.songs, 1);
});

test('marble run: every way down works, the gates can be switched mid-roll, marbles come back', () => {
  const b = S.buttons[1], { g, p, pad } = solo(b.a, b.b + 0.55), run_ = g.room.marbles;
  step(g); assert.equal(p.prompt?.icon, '🔮');
  const seen = new Set();
  for (let k = 0; k < 8; k++) {
    run_.gates[0] = k & 1; run_.gates[1] = (k >> 1) & 1; const before = run_.landed;
    place(p, b.a, b.b + 0.55); step(g); tap(g, pad);
    run(g, 9, () => { for (const q of run_.marbles) if (q.state === 'roll') { seen.add(q.name); assert.ok(Math.abs(q.u) <= RUN.wide - 0.1 && q.y > 0.4 && q.y < 3.6); } });
    assert.equal(run_.landed, before + 1); run(g, 3);
  }
  assert.deepEqual([...seen].sort(), ['in', 'lowL', 'lowR', 'upL', 'upR']);
  const s = S.buttons[2]; place(p, s.a, s.b + 0.5); step(g); assert.equal(p.prompt?.icon, '🔀');
  const was = run_.gates[0]; tap(g, pad); assert.notEqual(run_.gates[0], was);
  place(p, b.a, b.b + 0.55); step(g); tap(g, pad); tap(g, pad); tap(g, pad); assert.equal(run_.marbles.filter((q) => q.state === 'roll').length, 2, 'two marbles each');
  run(g, 14); allHome(g);
});

// ---------------------------------------------------------------- all at once
test('five children mash everything for two minutes, joining and leaving: nothing breaks, nobody is stuck', () => {
  const g = make(), r = rng(7), names = Object.keys(BTN).filter((n) => n !== 'menu' && n !== 'map' && n !== 'photo' && n !== 'find');
  const places = [...S.floor.cells.filter((_, k) => k % 3 === 0), [S.lane.a, S.lane.bowl - 0.2], [S.lane.a, S.lane.back + 2], [S.wall.a, S.wall.b + 1.5],
    [S.toss.a, S.toss.b], ...S.petals, ...S.buttons.map((q) => [q.a, q.b + 0.5]), [S.rack.a - 0.6, S.rack.b], [0, S.hd - 0.8]];
  const kids = [];
  const add = () => { const s = places[Math.floor(r() * places.length)]; kids.push(join(g, ...s)); };
  for (let k = 0; k < 5; k++) add();
  const goal = new Map(); let uses = 0;
  for (let k = 0; k < 120 * 20; k++) {
    for (const c of kids) {
      const { p, pad } = c;
      if (!goal.has(c) || r() < 0.02) goal.set(c, places[Math.floor(r() * places.length)]);
      const [x, z] = toWorld(F, ...goal.get(c)), d = Math.hypot(x - p.x, z - p.z), yaw = g.views.controlYaw(p), dx = d > 0.3 ? (x - p.x) / d : 0, dz = d > 0.3 ? (z - p.z) / d : 0;
      pad.x = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; pad.y = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz);
      for (const n of names) pad.press(n, r() < (n === 'use' ? (pad.on[n] ? 0.3 : 0.12) : pad.on[n] ? 0.6 : 0.012), 0.05);
      if (pad.hit.use && p.prompt) uses++;
    }
    if (r() < 0.004 && kids.length > 1) { const c = kids.splice(Math.floor(r() * kids.length), 1)[0]; g.leave(c.p); goal.delete(c); }
    if (r() < 0.008 && kids.length < 5) add();
    g.clock.v += 0.05; g.update(0.05); g.events.length = 0;
    if (k % 40 === 0) { finite(g, k); g.frame(16 / 9); }
    for (const { p } of kids) {
      const [a, b] = toLocal(F, p.x, p.z);
      assert.ok(Math.abs(a) < S.hw + 0.05 && Math.abs(b) < S.hd + 0.05 && p.y > F.y - 0.5, `pushed out of the room at ${a.toFixed(2)},${b.toFixed(2)},${(p.y - F.y).toFixed(2)}`);
    }
  }
  const t = g.room;
  console.log(`mash: ${uses} presses on a prompt; ${t.bowl.rolled} balls, ${t.paint.thrown} paint, ${t.frog.fed} beanbags, ${t.marbles.dropped} marbles, ${t.song.songs} songs, ${t.parties} parties`);
  assert.ok(uses > 100 && t.bowl.rolled > 3 && t.paint.thrown > 5 && t.frog.fed > 3 && t.marbles.dropped > 3);
  // everybody lets go: everything comes home, and everyone can walk away from wherever they are
  for (const { pad } of kids) { for (const n of names) pad.press(n, false, DT); pad.x = pad.y = 0; }
  for (const { p } of kids) { g.unride(p); p.dance = -1; p.emote = null; g.together.stop(p); }
  run(g, 20); allHome(g);
  for (const { p, pad } of kids) {
    const from = [p.x, p.z]; let out = false;
    for (const [a, b] of [[0, 3.6], [0, -0.5], [-2, 3.5], [3.5, 2.5], [2, -2.5], [-3.5, -2.5]]) { walk(g, p, pad, a, b, 2); if (Math.hypot(p.x - from[0], p.z - from[1]) > 2) { out = true; break; } }
    const [a, b] = toLocal(F, ...from); assert.ok(out, `stuck at ${a.toFixed(1)},${b.toFixed(1)}`);
  }
});
