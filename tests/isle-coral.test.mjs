// Coral Crown Lagoon: every climb walked by a child with the game's own movement, every ride let go of,
// nobody stuck, the Heart Lantern reachable, and the models inside their budget.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game, WAKE } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { Player } = await import('../src/game/player.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PROPS } = await import('../src/world/props.js'), { REGIONS } = await import('../src/world/terrain.js');
const { default: LAND } = await import('../src/world/isles/coral-land.js'), P = await import('../src/world/isles/coral-plan.js');
const { CORAL_PROPS, HERDS, SPOTS } = await import('../src/world/isles/coral.js');
const { SPIRAL, spiralAngle, WALK_HALF } = await import('../src/world/isles/coral-park.js');
const { NEST, CUSHION, STERN } = await import('../src/world/isles/coral-shore.js');
const M = await import('../src/game/isles/coral-meshes.js');

const world = new World(), OX = LAND.x, OZ = LAND.z;
const W = ([x, z]) => [OX + x, OZ + z];
const mine = world.props.filter((p) => CORAL_PROPS.includes(p.type));
const stub = { world, fx() { }, rumble() { }, burst() { }, dust() { }, splash() { } };
const doll = ([x, z], y = world.surface(x, z, 99)) => ({ x, y, z, vx: 0, vy: 0, vz: 0, yaw: 0, moveYaw: 0, lean: 0, speed: 0, grounded: true, coyote: 0, buffer: 0, flutter: 1, air: 0, dance: -1, swim: y < -0.6, brand: { color: [1, 1, 1] }, pad: { on: { jump: false, run: false }, hit: { jump: false } } });
/** drive the game's own movement: head for (tx, tz) until there, or give up */
function go(p, [tx, tz], { sec = 14, near = 0.4 } = {}) {
  for (let t = 0; t < sec; t += 1 / 60) {
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    if (d < near && p.grounded) return true;
    const k = Math.min(1, d / 3) / (d || 1);
    Player.prototype.foot.call(p, stub, 1 / 60, dx * k, dz * k, Math.min(1, d / 3), true);
  }
  return false;
}
const walk = (p, pts, what) => { for (const q of pts) assert.ok(go(p, q), `${what}: stuck on the way to ${q.map((v) => (v - 0).toFixed(1))}, at ${p.x.toFixed(1)},${p.y.toFixed(2)},${p.z.toFixed(1)}`); };
const level = (p, y, what) => assert.ok(Math.abs(p.y - y) < 0.06, `${what}: height ${p.y.toFixed(2)}, wanted ${y.toFixed(2)}`);

test('the welcome arch, the pearl bridge, the palace floor and the throne dais can be walked, and back', () => {
  const pal = (x, z) => W(P.palaceAt(x, z));
  const p = doll(W(P.at(P.ENTRY, 55)));
  walk(p, [W(P.at(P.ENTRY, 45)), pal(0, 37), pal(0, 24), pal(0, 21.5)], 'up the bridge'); level(p, P.BRIDGE.crest, 'crest');
  walk(p, [pal(0, 12), pal(0, 9)], 'down to the palace'); level(p, P.DECK.y, 'palace floor');
  for (const s of [-1, 1]) {
    walk(p, [pal(s * 6, 6), pal(s * 9.2, 1.6), pal(s * 5.5, 1.5), pal(s * 2.2, 2)], 'up to the thrones'); level(p, P.DAIS.y, 'dais');
    walk(p, [pal(s * 5.5, 1.5), pal(s * 9.2, 1.6), pal(s * 6, 6), pal(0, 9)], 'down from the thrones'); level(p, P.DECK.y, 'palace floor again');
  }
  walk(p, [pal(0, 12), pal(0, 21.5), pal(0, 34), pal(0, 37), W(P.at(P.ENTRY, 46))], 'back to the shore');
});

test('swimmers can climb the palace steps, and walk out of the lagoon onto the sand', () => {
  for (const deg of [-100, 100]) {
    const a = (deg * Math.PI) / 180, at = (r) => W(P.palaceAt(Math.sin(a) * r, Math.cos(a) * r));
    const p = doll(at(17), -0.62);
    walk(p, [at(9.6)], `swim steps at ${deg}`); level(p, P.DECK.y, 'out of the water');
  }
  for (const deg of [20, 75, 130, 215, 300, 345]) {
    const p = doll(W(P.at(deg, 17)), -0.62);
    walk(p, [W(P.at(deg, 38))], `wading out at ${deg}`);
    assert.ok(p.y > 1.5, `still in the water at ${deg}: ${p.y}`);
  }
});

test('the great slide tower: up the spiral to the top and across to the mouth; the twin tower up its ramp', () => {
  const t = ([x, z]) => W([P.TOWER[0] + x, P.TOWER[1] + z]);
  const ring = (k, r = 6) => t([Math.sin(spiralAngle(k)) * r, Math.cos(spiralAngle(k)) * r]);
  const p = doll(ring(-3));
  walk(p, [ring(-1), ...Array.from({ length: 14 }, (_, k) => ring(k * 3 + 1))], 'spiral'); level(p, P.TOWER_TOP, 'tower top');
  const [mx, my, mz] = P.LONG_SLIDE[0];
  walk(p, [ring(39, 3.8), W([mx, mz])], 'to the mouth'); level(p, my, 'mouth');
  const q = doll(W(P.twinAt(17, 0)));
  walk(q, [W(P.twinAt(3, 0))], 'twin ramp'); level(q, P.TWIN_TOP, 'twin deck');
  for (const lane of P.TWIN_LANES) walk(q, [W([lane[0][0], lane[0][2]])], 'twin mouth');
  walk(q, [W(P.twinAt(3, 0)), W(P.twinAt(17, 0))], 'twin ramp down');
  assert.ok(q.y < P.GROUND + 0.5);
});

test('the treasure ship: plank, deck, stern stairs, porthole, and a bounce up to the crow\'s nest', () => {
  const s = (x, z) => W(P.shipAt(x, z));
  const p = doll(s(1.8, 12));
  walk(p, [s(1.8, 10), s(1.8, 2)], 'plank'); level(p, P.SHIP_DECK, 'deck');
  walk(p, [s(-0.5, 0.6), s(-2, 0), s(-5.8, 0)], 'stern stairs'); level(p, STERN.y, 'stern');
  walk(p, [s(-1.5, 0), s(-2.5, 1.5), s(-4, 2.8)], 'to the porthole'); level(p, P.SHIP_DECK, 'porthole');
  const q = doll(s(CUSHION.x, CUSHION.z), P.SHIP_DECK + 2); q.grounded = false;
  for (let t = 0; t < 3 && q.vy < 20; t += 1 / 60) Player.prototype.foot.call(q, stub, 1 / 60, 0, 0, 0, true);
  assert.ok(q.vy > 20, 'no bounce');
  assert.ok(go(q, s(NEST.x + 0.5, 0.8), { near: 0.8 }), `missed the crow's nest: ${q.y.toFixed(1)}`); level(q, NEST.y, 'crow\'s nest');
});

test('the stilt huts: up a ramp, over both rope bridges, down the other ramp', () => {
  const h = (k, x, z) => W(P.hutAt(k, x, z));
  const span = (k) => { // the two ends of rope bridge k, a little way in
    const [a, b] = [P.HUTS[k], P.HUTS[k + 1]], mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
    return [W([mx - ux * WALK_HALF, mz - uz * WALK_HALF]), W([mx + ux * WALK_HALF, mz + uz * WALK_HALF])];
  };
  const [a0, b0] = span(0), [a1, b1] = span(1);
  const p = doll(h(0, 2.4, 12.5));
  walk(p, [h(0, 2.4, 10.8), h(0, 2.4, 2.6)], 'first ramp'); level(p, P.HUT_DECK, 'first hut');
  walk(p, [a0, b0, h(1, 0, 2.6), a1, b1, h(2, 0, 2.6)], 'rope bridges'); level(p, P.HUT_DECK, 'third hut');
  walk(p, [h(2, 2.4, 3), h(2, 2.4, 12)], 'last ramp');
  assert.ok(p.y < P.GROUND + 0.5);
});

test('the jetty: down to the water\'s edge and back up', () => {
  const dock = P.at(P.JETTY.bearing, P.JETTY.from), ry = P.inward(dock), j = (z) => W(P.turned(dock[0], dock[1], ry, 0, z));
  const p = doll(j(-3));
  walk(p, [j(3), j(9.3)], 'onto the jetty'); level(p, P.JETTY.y, 'jetty end');
  walk(p, [j(3), j(-3)], 'back up');
});

test('nobody gets stuck anywhere on the ground of the isle', () => {
  let tried = 0; const bad = [];
  for (let x = -70; x <= 70; x += 3.1) for (let z = -70; z <= 70; z += 3.1) {
    const [X, Z] = W([x, z]), h = world.height(X, Z); if (Math.hypot(x, z) > 72 || h < -0.5) continue;
    const y = world.surface(X, Z, h + 0.4), probe = { x: X, y, z: Z }; if (world.push(probe, 0.32)) continue; // inside a wall: a child cannot be there
    tried++; let out = 0;
    for (let k = 0; k < 8 && out < 3; k++) { const q = doll([X, Z], y), a = (k / 8) * Math.PI * 2; go(q, [X + Math.sin(a) * 4, Z + Math.cos(a) * 4], { sec: 1.2, near: 0.3 }); if (Math.hypot(q.x - X, q.z - Z) > 2.5) out++; }
    if (out < 3) bad.push(`${x.toFixed(0)},${z.toFixed(0)}`);
  }
  assert.ok(tried > 800, `${tried}`); assert.deepEqual(bad, [], 'places with no way out');
});

test('the causeway arrives open, the lantern stands clear on dry land, and its isle can bloom', () => {
  const k = REGIONS.findIndex((r) => r.id === 'coral'), [lx, lz] = REGIONS[k].lantern;
  assert.ok(world.height(lx, lz) > 1.5, 'lantern dry');
  for (const s of world.solids) assert.ok(Math.hypot(s.x - lx, s.z - lz) - s.R > 4.9, `something within 5 m of the lantern at ${s.x.toFixed(0)},${s.z.toFixed(0)}`);
  const p = doll([-136, 248]);
  walk(p, [W(P.at(P.ENTRY, 55)), W(P.at(P.ENTRY, 44))], 'off the causeway');
  walk(p, [W(P.at(170, 46)), [lx, lz + 3]], 'to the lantern');
  const paint = new Paint((x, z) => world.height(x, z));
  for (let a = 0; a < 360; a += 3) for (const r of [38, 45]) { const [x, z] = W(P.at(a, r)); paint.stamp(x, z, 3.3, [1, 0.5, 0.7], 0); }
  assert.ok(paint.progress(k) > WAKE, `two laps of the ring only wake ${(paint.progress(k) * 100).toFixed(0)}%`);
});

// ---------------------------------------------------------------- the rides
const make = (n = 5) => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0] }, input: { rumble() { } } });
  g.dress = () => { };
  const pads = Array.from({ length: n }, (_, k) => { const pad = new Pad('c' + k, 'pad'); g.join(pad).ui = null; return pad; });
  g.run = (sec, each) => { for (let s = 0; s < sec; s += 1 / 30) { t.v += 1 / 30; g.update(1 / 30); g.events.length = 0; const f = g.frame(16 / 9); if (each?.() === false) return true; assert.ok(f.views.every((v) => v.eye.every(Number.isFinite))); } return false; };
  const coral = g.isles.all.find((s) => s.isle.id === 'coral');
  return { g, pads, coral, players: g.players };
};
const place = (p, [x, z], y = null) => { Object.assign(p, { x, z, y: y ?? Math.max(-0.62, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, comet: null }); p.last = [p.x, p.y, p.z]; Object.assign(p.cam, { tx: x, ty: p.y, tz: z }); };
const press = (pad, name) => { pad.press(name, false, 0.03); pad.press(name, true, 0.03); };
const release = (pad, name) => pad.press(name, false, 0.03);
const fine = (p, what) => {
  assert.equal(p.mode, 'foot', `${what}: still riding`); assert.ok(!p.host, `${what}: still held`); assert.ok(!p.ride, `${what}: a ride left behind`);
  assert.ok([p.x, p.y, p.z, p.yaw].every(Number.isFinite), `${what}: not a number`);
  assert.ok(p.grounded || p.swim, `${what}: neither standing nor swimming at ${p.y}`);
  const q = { x: p.x, y: p.y, z: p.z }; assert.ok(!world.push(q, 0.3) || Math.hypot(q.x - p.x, q.z - p.z) < 0.1, `${what}: inside a wall`);
};
const jetty = (k) => W(P.at(P.JETTY.bearing, P.JETTY.to + 0.7 + k * 0.6));

test('the Great Turtle takes five round the lagoon and puts them back on her jetty', () => {
  const { g, pads, coral, players } = make(5), T = coral.turtle;
  players.forEach((p, k) => place(p, jetty(k), P.JETTY.y));
  g.run(0.2); assert.equal(players[0].prompt?.icon, '🐢', 'no prompt on the jetty');
  press(pads[0], 'use'); g.run(0.05); release(pads[0], 'use'); assert.equal(players[0].mode, 'ride');
  for (const p of players.slice(1)) assert.ok(T.board(p), 'five seats');
  assert.equal(T.riders, 5);
  let far = 0, moved = false;
  g.run(0.5);
  g.run(60, () => { const d = Math.hypot(T.x - (OX - P.TURTLE.r), T.z - OZ); far = Math.max(far, d); if (T.swimming) moved = true; for (const p of players) assert.ok(Math.hypot(p.x - T.x, p.z - T.z) < 3 && p.y > 0.5 && p.y < 2.5, 'fell off'); return !(moved && !T.swimming); });
  assert.ok(moved && far > 35 && !T.swimming, `she did not go round (${far.toFixed(0)} m)`);
  for (const pad of pads) press(pad, 'jump'); g.run(0.05); for (const pad of pads) release(pad, 'jump'); g.run(2);
  for (const p of players) { fine(p, 'turtle'); level(p, P.JETTY.y, 'back on the jetty'); }
  assert.equal(T.riders, 0);
});

test('hopping off the turtle out in the lagoon, flying to a friend from her back, and leaving the game on it', () => {
  const { g, pads, coral, players } = make(3), T = coral.turtle;
  players.forEach((p, k) => place(p, jetty(k), P.JETTY.y)); g.run(0.1);
  for (const p of players) assert.ok(T.board(p));
  g.run(8); assert.ok(T.swimming);
  press(pads[0], 'back'); g.run(0.05); release(pads[0], 'back'); g.run(2); fine(players[0], 'hop off at sea'); assert.ok(players[0].swim, 'should be swimming');
  { const q = players[0], a = Math.atan2(q.x - OX, q.z - OZ) * 180 / Math.PI, s = doll([q.x, q.z], q.y); assert.ok(go(s, W(P.at(a, 40)), { sec: 20 }), 'the swimmer can get ashore'); }
  const [a, b] = [players[0], players[1]];
  g.leave(players[2]); assert.equal(T.riders, 1);
  place(a, W(P.at(270, 40))); g.find(b); g.run(3); fine(b, 'fly to a friend from the turtle'); assert.equal(T.riders, 0);
  g.run(40); assert.ok(!T.swimming, 'she swims home by herself');
});

test('every slide: walk into the mouth, come out at the bottom, side by side', () => {
  const { g, coral, players } = make(5);
  for (const slide of coral.slides) {
    const [x, y, z] = slide.line[0];
    let most = 0;
    for (const p of players) { place(p, [x, z], y); g.run(0.3, () => { most = Math.max(most, slide.riders.size); }); assert.equal(p.mode, 'ride', `${slide.def.id}: did not set off`); assert.equal(p.host, slide); }
    assert.ok(most >= 2, `${slide.def.id}: they cannot slide together`);
    let low = 1e9;
    g.run(25, () => { for (const p of players) if (p.mode === 'ride') low = Math.min(low, p.y); return players.some((p) => p.mode === 'ride'); });
    g.run(2);
    for (const p of players) {
      fine(p, slide.def.id);
      if (slide.def.splash) { assert.ok(p.swim, `${slide.def.id}: should splash into the lagoon, at ${p.y.toFixed(1)}`); const a = Math.atan2(p.x - OX, p.z - OZ) * 180 / Math.PI; const q = doll([p.x, p.z], p.y); assert.ok(go(q, W(P.at(a, 40)), { sec: 20 }) || Math.hypot(q.x - OX, q.z - OZ) > 30, `${slide.def.id}: cannot get out of the water`); }
      else assert.ok(p.y < P.GROUND + 0.6, `${slide.def.id}: not down, at ${p.y}`);
    }
    assert.equal(slide.riders.size, 0);
  }
});

test('a slide, a throne and a hammock all let go when asked, or when a child leaves', () => {
  const { g, pads, coral, players } = make(5), [p] = players, pad = pads[0];
  const [x, y, z] = coral.slides[0].line[0]; place(p, [x, z], y); g.run(2.5); assert.equal(p.mode, 'ride');
  press(pad, 'back'); g.run(0.05); release(pad, 'back'); g.run(4); fine(p, 'hop off half way down');
  place(p, [x, z], y); g.run(1); g.leave(p); assert.equal(coral.slides[0].riders.size, 0);
  const rest = players.slice(0, 4);
  rest.forEach((q, k) => { const [a, b, c] = coral.throne.at[k]; place(q, [a, c + 0], P.DAIS.y); assert.ok(coral.throne.board(q, k)); });
  assert.equal(coral.throne.parties, 1, 'everybody seated is a party');
  g.run(2); for (const q of rest) { assert.equal(q.mode, 'ride'); assert.ok(q.y > P.DAIS.y); }
  for (const s of pads.slice(1)) s.x = 1; g.run(0.1); for (const s of pads.slice(1)) s.x = 0; g.run(1.5);
  for (const q of rest) fine(q, 'throne'); assert.ok(coral.throne.seats.every((s) => !s || s.host !== coral.throne));
  rest.forEach((q, k) => { const b = coral.hammocks.beds[k]; place(q, [b.x, b.z], b.y); assert.ok(coral.hammocks.board(q, b), 'board'); assert.ok(!coral.hammocks.board(players[(k + 1) % 4], b), 'one child to a hammock'); });
  let swing = 0; g.run(3, () => { swing = Math.max(swing, Math.abs(coral.hammocks.beds[0].a)); }); assert.ok(swing > 0.15, 'no swinging');
  for (const s of pads.slice(1)) press(s, 'jump'); g.run(0.05); for (const s of pads.slice(1)) release(s, 'jump'); g.run(2);
  for (const q of rest) fine(q, 'hammock'); assert.ok(coral.hammocks.beds.every((b) => !b.who || b.who.host !== coral.hammocks));
});

test('clams open for whoever comes near; all five make a pearl party', () => {
  const { g, coral, players } = make(1), [p] = players, c = coral.clams;
  for (const q of c.list) { const [x, z] = [q.x + Math.sin(q.ry) * 2.6, q.z + Math.cos(q.ry) * 2.6]; place(p, [x, z]); g.run(1.5); assert.ok(q.open > 0.7, `clam ${q.k} stayed shut: ${q.open}`); }
  assert.equal(c.parties, 1);
  place(p, W([0, -52])); g.run(3); assert.ok(c.list.every((q) => q.open < 0.1), 'they close again');
});

test('one child can raise the rainbow by hopping between starfish; so can friends standing together', () => {
  let { g, coral, players } = make(1); const f = coral.fountain;
  for (const k of [0, 1, 2]) { place(players[0], [f.pads[k].x, f.pads[k].z], f.gy); g.run(1); }
  g.run(1); assert.ok(f.bow > 0.9, `no rainbow: ${f.bow}`); assert.equal(f.parties, 1);
  g.run(12); assert.ok(f.bow < 0.1 || f.lit >= 1);
  ({ g, coral, players } = make(2)); players.forEach((p, k) => place(p, [coral.fountain.pads[k + 2].x, coral.fountain.pads[k + 2].z], coral.fountain.gy)); g.run(1.5);
  assert.ok(coral.fountain.bow > 0.9, 'two friends together');
});

test('the sandcastle grows a tower a press, is finished together, and is never knocked down while anyone is about', () => {
  const { g, pads, coral, players } = make(2), s = coral.castle;
  players.forEach((p, k) => place(p, [s.x - 1 + k * 2, s.z - 7])); g.run(0.2);
  assert.equal(players[0].prompt?.text, 'Build a tower');
  for (let n = 0; n < 13; n++) { const pad = pads[n % 2]; press(pad, 'use'); g.run(0.05); release(pad, 'use'); g.run(0.6); }
  assert.equal(s.n, 12); assert.ok(s.done, 'the keep'); g.run(3); assert.equal(players[0].prompt?.text, 'Wave the flags');
  players.forEach((p) => place(p, W([0, -40]))); g.run(5); assert.ok(s.done, 'still there');
  players.forEach((p) => place(p, [0, 0])); g.run(60); assert.equal(s.n, 0, 'fresh sand for another day');
});

// ---------------------------------------------------------------- the models
const facing = (pos, nrm, index) => {
  let bad = 0, all = 0;
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [index[k], index[k + 1], index[k + 2]], A = pos(a), B = pos(b), C = pos(c), u = B.map((v, i) => v - A[i]), v = C.map((w, i) => w - A[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...n) < 1e-9) continue; all++;
    const s = [0, 1, 2].map((i) => nrm(a)[i] + nrm(b)[i] + nrm(c)[i]); if (n[0] * s[0] + n[1] * s[1] + n[2] * s[2] < 0) bad++;
  }
  return bad / (all || 1);
};
const RIGS = ['buildTurtle', 'buildClams', 'buildCastle', 'buildBow', 'buildSwings'];

test('triangles face outward and detail levels get cheaper', () => {
  assert.ok(CORAL_PROPS.length >= 8 && CORAL_PROPS.length <= 14, `${CORAL_PROPS.length} new props`);
  for (const k of CORAL_PROPS) {
    assert.ok(k.startsWith('coral'), k); assert.ok(mine.some((p) => p.type === k), `${k} is never placed`);
    for (const v of new Set(mine.filter((p) => p.type === k).map((p) => p.v))) {
      const n = [0, 1, 2].map((d) => { const m = new MeshBuilder(); PROPS[k].build(m, d, v); assert.ok(m.p.every(Number.isFinite), k); const w = facing((i) => m.p.slice(i * 3, i * 3 + 3), (i) => m.n.slice(i * 3, i * 3 + 3), m.i); assert.ok(w < 0.08, `${k} lod${d}: ${(w * 100).toFixed(1)}% inside out`); return m.i.length / 3; });
      assert.ok(n[0] >= n[1] && n[1] >= n[2], `${k} ${n}`);
    }
  }
  for (const k of RIGS) {
    const counts = [1, 0.5].map((q) => { const m = M[k](q), f = new Float32Array(m.data.buffer), i8 = new Int8Array(m.data.buffer); assert.ok(m.count < 65536, k); const w = facing((i) => [f[i * 7], f[i * 7 + 1], f[i * 7 + 2]], (i) => [i8[i * 28 + 12], i8[i * 28 + 13], i8[i * 28 + 14]], m.index); assert.ok(w < 0.08, `${k} q${q}: ${(w * 100).toFixed(1)}% inside out`); return m.index.length; });
    assert.ok(counts[0] > counts[1] * 1.5, `${k} ${counts}`);
  }
});

test('the whole isle stays inside 160k vertices', () => {
  let fixed = 0; const by = {};
  for (const p of mine) for (const d of [0, 1, 2]) { const m = new MeshBuilder(); PROPS[p.type].build(m, d, p.v); fixed += m.count; by[p.type] = (by[p.type] || 0) + m.count; }
  const moving = RIGS.reduce((s, k) => s + M[k](1).count + M[k](0.5).count, 0);
  console.log(`coral: ${fixed} standing + ${moving} moving = ${fixed + moving} vertices`, Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k.slice(5)} ${n}`).join(', '));
  assert.ok(fixed + moving <= 160000, `${fixed + moving}`);
});

test('stars, animals and names', () => {
  const near = world.stars.filter(([x, , z]) => Math.hypot(x - OX, z - OZ) < 80);
  assert.ok(near.length >= 15 && near.length <= 22, `${near.length} stars`);
  for (const [x, y, z] of near) assert.ok(!world.solids.some((s) => y > s.y0 + 0.2 && y < s.y1 - 0.2 && world.inside(s, x, z)), `star buried at ${(x - OX).toFixed(0)},${y.toFixed(1)},${(z - OZ).toFixed(0)}`);
  assert.ok(SPOTS.length >= 2 && SPOTS.length <= 4); assert.ok(HERDS.every(([, , , n]) => n >= 2), 'herds, not loners');
  for (const [kind, x, z] of HERDS) assert.ok(world.height(OX + x, OZ + z) > 0.6, `${kind} in the water`);
});
