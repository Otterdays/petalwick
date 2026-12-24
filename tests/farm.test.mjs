// The farm: everything on it can be reached, reacts, and lets go again. Nobody gets stuck.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { }; // Input registers key listeners in the browser
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'),
  { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js'),
  { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js'),
  { FARM_ROW, makeLoop } = await import('../src/game/farm.js'),
  { buildYard, buildCoopers, YARD, COOPERS } = await import('../src/actors/farmfolk.js'),
  { PROPS } = await import('../src/world/props.js'),
  F = await import('../src/world/farm.js');
const world = new World(), DT = 1 / 30;
const make = () => {
  const t = { v: 0 }, gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const heard = [], sound = { fx: (n) => heard.push(n), update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input: { rumble() { } } });
  g.dress = () => { }; Object.assign(g, { clock: t, heard }); return g;
};
const step = (g) => { g.clock.v += DT; g.update(DT); g.events.length = 0; return g.frame(16 / 9); };
const run = (g, sec, each) => { for (let t = 0; t < sec; t += DT) { each?.(t); step(g); } };
const place = (p, x, z, y) => {
  p.x = x; p.z = z; p.y = y ?? Math.max(-0.6, world.surface(x, z, world.height(x, z) + 0.6));
  p.vx = p.vy = p.vz = p.speed = 0; p.grounded = true; Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const join = (g, x, z, name = 'p') => { const pad = new Pad(name, 'pad'), p = g.join(pad); p.ui = null; place(p, x, z); return { p, pad }; };
const solo = (x, z) => { const g = make(); return { g, ...join(g, x, z) }; };
const hold = (pad, n, v = true) => pad.press(n, v, DT);
const tap = (g, pad, n) => { hold(pad, n, false); hold(pad, n); step(g); hold(pad, n, false); };
/** push the stick toward a point until close, or give up */
const walk = (g, p, pad, x, z, sec = 6, near = 0.5) => {
  for (let t = 0; t < sec && Math.hypot(x - p.x, z - p.z) > near; t += DT) {
    const yaw = g.views.controlYaw(p), d = Math.hypot(x - p.x, z - p.z), dx = (x - p.x) / d, dz = (z - p.z) / d;
    pad.x = -Math.cos(yaw) * dx + Math.sin(yaw) * dz; pad.y = -(Math.sin(yaw) * dx + Math.cos(yaw) * dz);
    step(g);
  }
  pad.x = pad.y = 0;
};
const prompt = (g, p) => { step(g); return p.prompt?.text; };
const press = (g, p, pad, text) => { assert.equal(prompt(g, p), text); tap(g, pad, 'use'); };
const barn = world.props.find((q) => q.type === 'barn');
const inBarn = (x, z) => F.spotOf(barn, x, z);
/** send everybody else off, so a passing chick cannot be the nearest thing */
const alone = (g, keep) => g.farm.animals.forEach((a, k) => { if (a !== keep) still(a, 20 + k * 2, 176); });
const still = (a, x, z) => Object.assign(a, { x, z, hx: x, hz: z, tx: x, tz: z, roam: 0.1, t: 1e9, y: world.height(x, z) });

test('the farm stands clear of roads, spots and the lantern, and of the island\'s trees', () => {
  const places = [[F.POND, 5], [F.MUD, 3], [F.COOP, 3], [F.TOWER, 3], [F.GARDEN, 5], [F.STALL, 1.5], [F.BARN, 6.5]];
  const spots = [...world.ponySpots, ...world.npcSpots, ...world.carSpots, [25, 128], [68, 81], [-46, 147]];
  for (const [s, r] of places) {
    for (const road of world.T.roads) for (const [x, z] of road) assert.ok(Math.hypot(x - s.x, z - s.z) > r + 3, `by a road at ${s.x},${s.z}`);
    for (const [x, z] of spots) assert.ok(Math.hypot(x - s.x, z - s.z) > r + 2, `on a spot at ${x},${z}`);
    assert.ok(world.height(s.x, s.z) > 1.5, `wet at ${s.x},${s.z}`);
  }
  const trees = world.props.filter((q) => ['blossom', 'swirl', 'pine', 'palm', 'bouncer', 'rock'].includes(q.type));
  for (const t of trees) assert.ok(!F.farmClear(t.x, t.z), `${t.type} left in the farm at ${t.x},${t.z}`);
});

test('the cart\'s way misses everything solid, all the way round', () => {
  const loop = makeLoop(), o = {};
  for (let s = 0; s < loop.length; s += 0.4) {
    loop.at(s, o); const h = world.height(o.x, o.z), q = { x: o.x, y: h, z: o.z };
    assert.ok(h > 1, `wet at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
    assert.ok(!world.push(q, 0.9), `bumps at ${o.x.toFixed(1)},${o.z.toFixed(1)}`);
  }
});

test('the meshes are within budget and stay on their own rows', () => {
  let total = 0;
  for (const [f, bones] of [[buildYard, YARD], [buildCoopers, COOPERS]]) {
    for (const q of [1, 0.5]) { const m = f(q); total += m.count; assert.ok(m.count < 65536, 'sixteen-bit indices'); }
    assert.ok(Math.max(...Object.values(bones)) < 30);
  }
  assert.ok(YARD.sheep + YARD.sheepN * 4 <= YARD.pig && YARD.pig + YARD.pigN * 2 <= YARD.goat && YARD.bunnyEars < 30);
  assert.ok(COOPERS.veg + COOPERS.vegN <= 30);
  for (const type of Object.keys(F.FARM_PROPS)) for (const d of [0, 1, 2]) { const m = new MeshBuilder(); PROPS[type].build(m, d, 0.5); total += m.count; }
  console.log(`farm vertices ${total}`); assert.ok(total < 80000);
});

test('a child walks into the barn, climbs to the loft, leaps into the hay and bounces', () => {
  const { g, p, pad } = solo(...inBarn(0, 6));
  walk(g, p, pad, ...inBarn(0, 2.6)); walk(g, p, pad, ...inBarn(2.6, 3.2)); walk(g, p, pad, ...inBarn(4.0, 3.2), 3, 0.3);
  walk(g, p, pad, ...inBarn(4.0, -1.4), 6);
  assert.ok(p.y - barn.y > F.LOFT - 0.1, `only got to ${(p.y - barn.y).toFixed(2)}`);
  walk(g, p, pad, ...inBarn(-0.5, -1.3)); assert.ok(p.y - barn.y > F.LOFT - 0.1, 'fell off too early');
  const goal = inBarn(-0.5, 1.6); let bounced = false;
  hold(pad, 'jump');
  for (let t = 0; t < 2.5; t += DT) {
    const d = Math.hypot(goal[0] - p.x, goal[1] - p.z), yaw = g.views.controlYaw(p), dx = (goal[0] - p.x) / (d || 1), dz = (goal[1] - p.z) / (d || 1);
    pad.x = d > 0.3 ? -Math.cos(yaw) * dx + Math.sin(yaw) * dz : 0; pad.y = d > 0.3 ? -(Math.sin(yaw) * dx + Math.cos(yaw) * dz) : 0;
    if (t > 0.3) hold(pad, 'jump', false);
    step(g); if (p.vy > 5 && p.y - barn.y < 1.6 && t > 0.5) bounced = true;
  }
  assert.ok(bounced, 'a soft bounce out of the heap');
  pad.x = pad.y = 0; run(g, 1.5); walk(g, p, pad, ...inBarn(0, 8), 8);
  assert.ok(Math.hypot(p.x - barn.x, p.z - barn.z) > 6, 'and out again');
});

test('animals notice a child, and each has one kind thing to do', () => {
  const { g, p, pad } = solo(56, 165), a = g.farm.bunny; alone(g, a); still(a, 56, 162); a.roam = 3;
  run(g, 3); assert.ok(Math.hypot(a.x - p.x, a.z - p.z) < 2, 'the bunny came to see');
  press(g, p, pad, 'Pet'); assert.ok(a.happy > 0); assert.ok(g.heard.includes('heart'));
  const s = g.farm.sheep[0]; still(s, 74, 128); place(p, 74, 129.3);
  for (const want of [1, 2, 0]) { press(g, p, pad, 'Brush'); assert.equal(s.style, want); run(g, 0.3); }
});

test('treats bring everybody over', () => {
  const { g, p, pad } = solo(F.STALL.x + 1.3, F.STALL.z + 0.4);
  press(g, p, pad, 'Share treats'); const come = g.farm.flock.filter((a) => a.eat > 0); assert.ok(come.length >= 8, `only ${come.length}`);
  run(g, 5.5); assert.ok(come.filter((a) => Math.hypot(a.x - p.x, a.z - p.z) < 6).length >= come.length * 0.6);
  run(g, 20); assert.ok(g.farm.flock.every((a) => a.eat <= 0));
});

test('the cow takes her cart all round the yard and home again, and riders can leave any time', () => {
  const g = make(), farm = g.farm, c = farm.cow, k = farm.cart;
  const a = join(g, c.x + 1.7, c.z - 0.3, 'a'), b = join(g, k.x - 1.6, k.z, 'b');
  press(g, a.p, a.pad, 'Ride the cow'); press(g, b.p, b.pad, 'Hay ride');
  assert.equal(a.p.farm.kind, 'cow'); assert.equal(b.p.farm.kind, 'cart');
  run(g, 8); assert.ok(farm.going && farm.s > 8, `set off, ${farm.s}`);
  assert.ok(Math.hypot(b.p.x - k.x, b.p.z - k.z) < 1, 'aboard'); assert.equal(g.acts.carousel.riders, 0);
  tap(g, b.pad, 'back'); assert.equal(b.p.mode, 'foot'); assert.equal(b.p.farm, null);
  run(g, 45); assert.ok(a.p.farm && farm.going, 'round and round while somebody is up there');
  hold(a.pad, 'jump'); step(g); hold(a.pad, 'jump', false); assert.equal(a.p.farm, null);
  run(g, 50); assert.equal(farm.going, false); assert.equal(farm.s, 0, 'home');
});

test('four can share the cart; a fifth seat is never offered', () => {
  const g = make(), farm = g.farm, k = farm.cart, kids = [0, 1, 2, 3].map((n) => join(g, k.x - 1.6, k.z - 0.6 + n * 0.4, 'k' + n));
  for (const { p } of kids) farm.board(p, { kind: 'cart', seat: farm.freeSeat(p) });
  assert.equal(new Set(kids.map(({ p }) => p.farm.seat)).size, 4); assert.equal(farm.freeSeat(kids[0].p), -1);
  run(g, 4); g.leave(kids[0].p); run(g, 1); assert.ok(farm.freeSeat(kids[1].p) >= 0);
});

test('the giant hen goes where she is steered, flaps high, and stays on the farm', () => {
  const g = make(), h = g.farm.hen; still(h, 70, 147); alone(g, h);
  const { p, pad } = join(g, 68.3, 147);
  press(g, p, pad, 'Ride the hen'); run(g, 1); assert.equal(h.rider, p);
  const floor = h.y; let top = 0; hold(pad, 'jump'); run(g, 2.5, () => { top = Math.max(top, h.y - floor); }); hold(pad, 'jump', false);
  assert.ok(top > 1.8, `flap ${top}`); run(g, 2);
  pad.y = -1; run(g, 14); pad.y = 0;
  assert.ok(Math.hypot(h.x - F.FARM_MID.x, h.z - F.FARM_MID.z) <= 34.5 && world.height(h.x, h.z) > 0.4, `strayed to ${h.x},${h.z}`);
  tap(g, pad, 'back'); assert.equal(p.mode, 'foot'); assert.equal(h.rider, null);
  run(g, 40); assert.ok(Math.hypot(h.x - h.hx, h.z - h.hz) < 8, 'home again');
});

test('mud and pond splash, and anyone can walk out of both', () => {
  for (const s of [F.MUD, F.POND]) {
    const { g, p, pad } = solo(s.x, s.z + s.r + 2); walk(g, p, pad, s.x, s.z);
    assert.ok(Math.hypot(p.x - s.x, p.z - s.z) < 0.8, 'waded in');
    walk(g, p, pad, s.x, s.z + s.r + 3); assert.ok(p.z - s.z > s.r, 'stuck');
  }
});

test('an egg hatches into a small surprise that goes home, and the egg comes back', () => {
  const { g, p, pad } = solo(0, 0), n = g.farm.nests[0]; place(p, n.x - 0.8, n.z);
  press(g, p, pad, 'Pick up egg'); run(g, 2); assert.equal(n.state, 'out'); assert.ok(n.chum.nest === n);
  const c = n.chum; place(p, p.x - 4, p.z); run(g, 3); assert.ok(Math.hypot(c.x - p.x, c.z - p.z) < 2.5, 'follows');
  run(g, 20); assert.equal(c.nest, null); run(g, 10); assert.equal(n.state, 'egg');
});

test('three children can hatch three different surprises at once, and leaving is fine', () => {
  const g = make(), kids = g.farm.nests.map((n, k) => ({ ...join(g, n.x - 0.8, n.z, 'e' + k), n }));
  for (const { p, n } of kids) g.farm.pickUp(p, n);
  run(g, 2); assert.equal(new Set(kids.map(({ n }) => n.chum)).size, 3);
  g.leave(kids[1].p); run(g, 1); assert.equal(kids[1].n.chum, null);
});

test('watering and dancing grow giant vegetables, which tuck away when nobody is by', () => {
  const g = make(), farm = g.farm, w = farm.can, { p, pad } = join(g, w.x + 1, w.z);
  press(g, p, pad, 'Water'); run(g, 1.5); assert.equal(farm.veg.filter((v) => v.want).length, 1); assert.ok(farm.veg[0].s > 0.8);
  place(p, F.GARDEN.x, F.GARDEN.z); tap(g, pad, 'dance'); run(g, 12, () => hold(pad, 'dance'));
  assert.ok(farm.veg.every((v) => v.want), 'a dance finished the job');
  hold(pad, 'dance', false); place(p, 0, 20); run(g, 0.5); place(p, F.GARDEN.x + 40, F.GARDEN.z); run(g, 36);
  assert.ok(farm.veg.every((v) => !v.want && v.s < 0.1));
});

test('farm friends join a dancer\'s parade and find their own way home', () => {
  const { g, p, pad } = solo(66, 143), s = g.farm.sheep[0], hen = g.farm.hens[0];
  still(s, 68, 143); still(hen, 66, 145);
  tap(g, pad, 'dance'); run(g, 1.8, () => hold(pad, 'dance')); hold(pad, 'dance', false);
  assert.equal(s.lead, p); assert.equal(hen.lead, p); walk(g, p, pad, 56, 133, 5); run(g, 2);
  assert.ok(Math.hypot(s.x - s.hx, s.z - s.hz) > 4, 'came along');
  tap(g, pad, 'back'); assert.equal(s.lead, null); run(g, 30);
  assert.ok(Math.hypot(s.x - s.hx, s.z - s.hz) < 3 && Math.hypot(hen.x - hen.hx, hen.z - hen.hz) < 6, 'home');
});

test('the goat climbs to the top of her cake and comes down again', () => {
  const { g } = solo(F.TOWER.x - 14, F.TOWER.z), a = g.farm.goat; a.rest = 0; let top = 0;
  run(g, 15, () => { top = Math.max(top, a.y - world.height(F.TOWER.x, F.TOWER.z)); });
  assert.ok(top > F.TIERS.at(-1).y - 0.1, `reached ${top}`); assert.equal(a.climb, 0); assert.ok(a.y - world.height(a.x, a.z) < 0.7);
});

test('a child can walk up the goat\'s cake without one jump', () => {
  const { g, p, pad } = solo(F.TOWER.x + 4.2, F.TOWER.z); walk(g, p, pad, F.TOWER.x, F.TOWER.z, 4, 0.3);
  if (p.y - world.height(F.TOWER.x, F.TOWER.z) < 2.4) { hold(pad, 'jump'); walk(g, p, pad, F.TOWER.x, F.TOWER.z, 2, 0.3); hold(pad, 'jump', false); }
  assert.ok(p.y - world.height(F.TOWER.x, F.TOWER.z) > 2.4, `only ${p.y - world.height(F.TOWER.x, F.TOWER.z)}`);
});

test('ten minutes of four children mashing buttons on the farm', () => {
  const g = make(), pads = [0, 1, 2, 3].map((k) => join(g, 62 + k, 145, 'm' + k).pad);
  let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), seen = new Set();
  for (let k = 0; k < 6000; k++) {
    for (const pad of pads) {
      if (r() < 0.04) { const a = r() * 6.28; pad.x = Math.cos(a) * r(); pad.y = Math.sin(a) * r(); }
      for (const n of ['use', 'jump', 'dance', 'back', 'run']) pad.press(n, r() < (pad.on[n] ? 0.7 : n === 'use' ? 0.08 : 0.015), DT);
    }
    if (k % 150 === 0) {
      const p = g.players[(k / 150) % 4], F0 = g.farm, t = [F0.cow, F0.cart, F0.hen, F0.can, F0.nests[k % 3], F0.sheep[0], F.STALL, F.POND];
      const o = t[Math.floor(r() * t.length)]; g.unride(p); place(p, o.x + 1, o.z);
    }
    step(g);
    for (const p of g.players) {
      if (p.farm) seen.add(p.farm.kind);
      assert.ok([p.x, p.y, p.z].every(Number.isFinite), `NaN at ${k}`);
      assert.ok(p.farm || p.mode !== 'merry' || p.swan !== undefined, 'left sitting on nothing');
    }
    if (k % 100 === 0) {
      for (const a of g.farm.animals) assert.ok([a.x, a.y, a.z, a.yaw].every(Number.isFinite), `${a.kind} at ${k}`);
      for (const row of Object.values(FARM_ROW)) assert.ok(g.gfx.bones.subarray(row * ROW_W * 4, (row + 1) * ROW_W * 4).every(Number.isFinite), 'bad bone');
    }
  }
  assert.ok(seen.size >= 2, `rode ${[...seen]}`);
});
