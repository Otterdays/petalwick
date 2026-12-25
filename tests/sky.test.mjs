import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { PLAYERS } = await import('../src/brand.js');
const { MeshBuilder } = await import('../src/gfx/meshbuilder.js'), { PROPS } = await import('../src/world/props.js'), { EDGE, TOP } = await import('../src/world/terrain.js');
const S = await import('../src/world/sky-paths.js'), { SKY_SPOTS } = await import('../src/world/sky.js'), MODELS = await import('../src/game/sky-models.js');
const { TIERS, T, BLOSSOMS, SLIDES, LANES, SPOUTS, FOOT, DOCK, local, VOYAGE, WHALE_TRIP } = S, world = new World(), FAMILY = PLAYERS.length;
const make = (n = 1) => {
  const paint = new Paint((x, z) => world.height(x, z)), gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 }, sound = { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0, 0] }, input = { rumble() { } };
  const g = new Game({ world, paint, gfx, sound, input }); g.dress = () => { }; const pads = Array.from({ length: n }, (_, k) => new Pad('p' + k, 'pad')), P = pads.map((q) => { const p = g.join(q); p.ui = null; return p; });
  const tick = (sec, each) => { for (let k = 0, m = Math.round(sec * 30); k < m; k++) { t.v += 1 / 30; g.update(1 / 30); g.events.length = 0; for (const p of g.players) assert.ok([p.x, p.y, p.z, p.yaw, ...p.cam.eye].every(Number.isFinite), 'NaN'); if (each?.() === true) return true; } return false; };
  return { g, P, p: P[0], pads, pad: pads[0], tick };
};
const put = (p, x, y, z) => { Object.assign(p, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, skyRest: 0, skyDoor: null, skyOff: null }); Object.assign(p.cam, { tx: x, ty: y, tz: z }); };
const press = (pad, n) => { pad.press(n, false, 0.03); pad.press(n, true, 0.03); };
const onTier = (p, k) => p.grounded && Math.abs(p.y - TIERS[k].y) < 7 && Math.hypot(p.x - TIERS[k].x, p.z - TIERS[k].z) < TIERS[k].r + 2;

test('eight tiers climb from 100 to 1000 metres, inside the world, clear of the castle and the airship', () => {
  assert.equal(TIERS.length, 8); assert.equal(SKY_SPOTS.length, 8); for (let k = 1; k < 8; k++) assert.ok(TIERS[k].y > TIERS[k - 1].y + 80); assert.ok(TIERS[7].y >= 985 && TIERS[7].y < TOP);
  const ways = [...BLOSSOMS, ...SLIDES, ...LANES].map((w) => w.path).concat(VOYAGE, WHALE_TRIP);
  for (const w of ways) for (const [x, y, z] of w.pts) { assert.ok(Math.hypot(x, z) < EDGE - 10); if (y < 130) assert.ok(Math.hypot(x, z + 140) > 45, `over the castle at ${x | 0},${y | 0},${z | 0}`); if (y < 90 && y > 25) assert.ok(Math.hypot(x - 92, z - 90) > 95, `by the airship at ${x | 0},${y | 0},${z | 0}`); }
  for (const p of world.props) if (/^(sky(?!ring|lift)|windring)/.test(p.type) && p.type !== 'windring') assert.ok(p.y > 60, `${p.type} at ${p.y}`);
});
test('solids carry a child: from anywhere on an isle you can walk to the way up and the way down', () => {
  for (const t of TIERS) {
    const doors = [...BLOSSOMS, ...SLIDES].filter((d) => TIERS[d.tier] === t); assert.ok(doors.length >= 1);
    const n = 57, step = 1, X = (i) => t.x - 28 + i * step, Z = (j) => t.z - 28 + j * step, key = (i, j, y) => `${i},${j},${Math.round((y - t.y) * 4)}`, seen = new Map(), back = [], nodes = [];
    const node = (i, j, y) => { const k = key(i, j, y); if (!seen.has(k)) { seen.set(k, nodes.length); nodes.push([i, j, y]); back.push([]); } return seen.get(k); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const y of [t.y + 60]) { if (Math.hypot(X(i) - t.x, Z(j) - t.z) > t.r) continue; const q = { x: X(i), z: Z(j), y: world.surface(X(i), Z(j), y) }; if (q.y > t.y - 2 && !world.push(q, 0.25)) node(i, j, q.y); }
    assert.ok(nodes.length > 900, `${t.id}: only ${nodes.length} places to stand`); const goal = [];
    for (let q = 0; q < nodes.length; q++) { const [i, j, y] = nodes[q]; if (doors.some((d) => Math.hypot(X(i) - d.x, Z(j) - d.z) < 1.6 && Math.abs(y - d.y) < 1)) goal.push(q); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) for (const up of [0, 1.7]) { if (a < 0 || b < 0 || a >= n || b >= n) continue; const c = { x: X(a), y: y + up, z: Z(b) }; if (world.push(c, 0.25)) continue; const s = world.surface(X(a), Z(b), y + up); if (s > t.y - 2) back[node(a, b, s)].push(q); } }
    const ok = new Uint8Array(nodes.length), Q = [...goal]; for (const q of Q) ok[q] = 1; while (Q.length) for (const q of back[Q.pop()]) if (!ok[q]) { ok[q] = 1; Q.push(q); }
    const bad = nodes.findIndex((_, k) => !ok[k]); assert.ok(goal.length && bad < 0, bad < 0 ? `${t.id}: no way out` : `${t.id}: stuck at ${local({ ...t, x: 0, z: 0, ry: -t.ry }, X(nodes[bad][0]) - t.x, Z(nodes[bad][1]) - t.z).map((v) => v.toFixed(1))} height ${(nodes[bad][2] - t.y).toFixed(1)}`);
  }
});
test('launch blossoms: walk in, and land on the next isle, all the way to the moon', () => {
  const { p, tick } = make(); for (const b of BLOSSOMS) { put(p, b.x, b.y, b.z); assert.ok(tick(16, () => p.mode === 'foot' && onTier(p, b.to)), `from ${b.tier}: at ${p.x | 0},${p.y | 0},${p.z | 0} ${p.mode}`); tick(1.5); assert.ok(onTier(p, b.to) && p.mode === 'foot', `stays there: ${b.to} ${p.mode} ${p.x - TIERS[b.to].x},${p.y},${p.z - TIERS[b.to].z}`); assert.equal(p.host, null); }
});
test('rainbow slides: from the moon down to Cotton Hollow, and never a second ride by accident', () => {
  const { p, tick } = make(); for (const s of [...SLIDES].reverse()) { put(p, s.x, s.y, s.z); assert.ok(tick(25, () => p.mode === 'foot' && onTier(p, s.to)), `from ${s.tier}: at ${p.x | 0},${p.y | 0},${p.z | 0}`); tick(2); assert.ok(onTier(p, s.to) && p.mode === 'foot', `${s.tier}: ${p.mode} at ${p.y}`); }
});
test('wind lanes: fly into the first ring and arrive, hands off, over land', () => {
  for (const l of LANES) { const { p, tick, g } = make(), q = l.rings[0], e = l.path.pts.at(-1); put(p, q[0], q[1] - 1, q[2]); p.grounded = false; tick(1, () => p.mode === 'ride'); assert.equal(p.mode, 'ride', l.name); let low = 1e9; assert.ok(tick(90, () => { low = Math.min(low, p.y - world.height(p.x, p.z)); return p.mode === 'foot'; }), l.name); assert.ok(low > 0.5, `${l.name} scraped the ground: ${low}`); assert.ok(Math.hypot(p.x - e[0], p.y - e[1], p.z - e[2]) < 6, l.name); tick(20); assert.ok(p.grounded && world.height(p.x, p.z) > -9, l.name); void g; }
});
test('hopping off works anywhere, and a fall ends softly on the ground', () => {
  const { p, pad, tick } = make(); put(p, BLOSSOMS[3].x, BLOSSOMS[3].y, BLOSSOMS[3].z); assert.ok(tick(3, () => p.mode === 'ride')); tick(2); press(pad, 'back'); tick(0.1); pad.press('back', false, 0.03); assert.equal(p.mode, 'foot'); assert.equal(p.host, null); assert.equal(p.road, null); tick(45); assert.ok(p.grounded && p.y > -1);
});
test('the balloon takes the whole family up from the plaza, sets everyone down, and fetches a child who waits', () => {
  const { g, P, pads, tick } = make(FAMILY), L = g.sky.lift; for (const [k, p] of P.entries()) { put(p, FOOT.x + Math.sin(k) * 1.6, L.low[1], FOOT.z + Math.cos(k) * 1.6); press(pads[k], 'use'); tick(0.1); pads[k].press('use', false, 0.03); }
  tick(0.3); assert.equal(L.riders.length, FAMILY); assert.equal(new Set(P.map((p) => p.skySeat)).size, FAMILY, 'a seat each'); assert.ok(tick(26, () => P.every((p) => p.mode === 'foot'))); tick(1.5); for (const p of P) assert.ok(onTier(p, 0), `at ${p.x | 0},${p.y},${p.z | 0}`);
  put(P[0], FOOT.x, L.low[1], FOOT.z + 5); assert.ok(tick(15, () => L.u === 0), 'comes down for a child'); put(P[1], DOCK[0], DOCK[1], DOCK[2]); P[0].x = 60; assert.ok(tick(15, () => L.u === 1), 'and up for another'); assert.ok(tick(26, () => P[1].host === L), 'standing still is enough'); assert.ok(tick(24, () => P[1].mode === 'foot')); assert.ok(P[1].y < 12, 'down again');
});
test('whale and Moonboat: everybody fits, the ride ends by itself, and comes home', () => {
  const { g, P, tick } = make(FAMILY), w = g.sky.whale, b = g.sky.boat;
  for (const p of P) { put(p, w.pier[0], T.whale.y + 0.3, w.pier[1]); w.board(p); } assert.equal(w.riders.length, FAMILY); let far = 0; assert.ok(tick(80, () => { far = Math.max(far, Math.hypot(w.x - w.home[0], w.z - w.home[2])); return P.every((p) => p.mode === 'foot'); }), 'the whale lets go'); assert.ok(far > 120); tick(2); for (const p of P) assert.ok(onTier(p, 3) || Math.abs(p.y - T.whale.y) < 1, `off the pier ${p.y}`);
  for (const p of P) { put(p, ...b.ends[0]); b.board(p); } assert.equal(b.riders.length, FAMILY); assert.ok(tick(150, () => P.every((p) => p.mode === 'foot')), 'the boat lands'); tick(2); for (const p of P) assert.ok(onTier(p, 7), `moon: ${p.x | 0},${p.y | 0},${p.z | 0}`);
  for (const p of P) put(p, ...b.ends[0]); assert.ok(tick(16, () => !b.moving && b.s === 0), 'the boat comes when called'); for (const p of P) { g.unride(p); put(p, 0, world.height(0, 24), 24); } put(P[0], ...b.ends[0]); b.board(P[0]); tick(8); g.unride(P[0]); assert.equal(P[0].host, null); assert.equal(b.riders.length, 0); g.leave(P[1]); tick(1);
});
test('updrafts and spouts lift you high; the longest reaches Cotton Hollow from the ground', () => {
  for (const u of SPOUTS) { const { p, pad, tick } = make(); put(p, u.x, u.y, u.z); let high = 0; press(pad, 'jump'); tick(9, () => { pad.press('jump', true, 1 / 30); high = Math.max(high, p.y); }); assert.ok(high > u.top - 6 && high < u.top + 4, `${high} of ${u.top}`); }
});
test('what each isle does: buds bloom, crystals sing, the swing swings, and all of it lets go', () => {
  const { g, p, tick } = make(); let parties = 0; const real = g.sky.party.bind(g.sky); g.sky.party = (...a) => { parties++; real(...a); };
  for (const b of g.sky.buds) { put(p, b.x, b.y, b.z); tick(0.2); assert.ok(b.open); } tick(2); assert.ok(g.sky.moonflower.open); assert.equal(parties, 1);
  for (const c of g.sky.chimes) { put(p, c.x + 0.9, T.falls.y, c.z); tick(0.1); } assert.equal(parties, 2, 'all six crystals');
  const s = g.sky.swing; put(p, s.x, T.moon.y, s.z); const offers = []; g.sky.offer(p, (x, y, z, r, o) => offers.push(o)); offers.find((o) => o.icon === '🌟').go(); tick(6); assert.equal(p.mode, 'ride'); assert.ok(p.y > T.moon.y && p.y < T.moon.y + 7); g.unride(p); tick(2); assert.ok(p.grounded && onTier(p, 7));
  for (const t of TIERS) { put(p, t.x, t.y + 0.5, t.z + 0.01); tick(0.3); g.frame(16 / 9); } assert.ok(g.gfx.bones.every(Number.isFinite));
});
test('models fit their bones and index sizes; the sky keeps its vertex budget', () => {
  for (const [k, f] of Object.entries({ balloon: MODELS.buildBalloon([[1, 1, 1]]), whale: MODELS.buildWhale, boat: MODELS.buildBoat, sails: MODELS.buildSails, orrery: MODELS.buildOrrery, buds: MODELS.buildBuds, lambs: MODELS.buildLambs, rabbit: MODELS.buildRabbit })) { const a = f(1), b = f(0.5); console.log(k, a.count, b.count); assert.ok(a.count < 65536 && b.count < a.count); for (let q = 0; q < a.count; q++) assert.ok(a.data[q * 28 + 20] < 30 && a.data[q * 28 + 21] < 30, k); }
  const sum = [0, 0, 0]; for (const p of world.props) if (/^(sky(?!ring)|windring)/.test(p.type)) for (const d of [0, 1, 2]) { const m = new MeshBuilder(); PROPS[p.type].build(m, d, p.v); sum[d] += m.count; } console.log('sky vertices per detail', sum, sum[0] + sum[1] + sum[2]); assert.ok(sum[0] + sum[1] + sum[2] < 340000);
});
test('a child on the ground pays next to nothing', () => { const { g, p, tick } = make(); put(p, 0, world.height(0, 20), 20); tick(1); const D = []; g.sky.draw(D, () => { }); assert.ok(D.length <= 6, `${D.length} draws`); const t = performance.now(); for (let k = 0; k < 3000; k++) g.sky.update(1 / 60); const ms = (performance.now() - t) / 3000; console.log('sky.update on the ground', ms.toFixed(4), 'ms'); assert.ok(ms < 0.25); });
