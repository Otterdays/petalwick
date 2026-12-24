import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js');
const { Game } = await import('../src/game/game.js'), { Pad } = await import('../src/core/input.js');
const { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { MeshBuilder } = await import('../src/gfx/meshbuilder.js');
const { house, boutique, homeKind, ROOF, FLOOR, MIRROR } = await import('../src/world/homes.js');
const world = new World(), DT = 1 / 60;
const houses = world.props.filter((p) => p.type === 'house'), shop = world.props.find((p) => p.type === 'boutique');
const homes = [...houses, shop], NAMES = ['mushroom', 'teacup', 'turret', 'flowerpot', 'cupcake'];
const of = (name) => houses.filter((h) => NAMES[homeKind(h.v)] === name);

const make = () => {
  const t = { v: 0 }, fx = [];
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const sound = { fx(n) { fx.push(n); }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound, input: { rumble() { } } }); g.dress = () => { };
  const pad = new Pad('h', 'pad'), p = g.join(pad); p.ui = null; g.heard = fx;
  g.tick = () => { t.v += DT; g.update(DT); g.events.length = 0; };
  return { g, p, pad };
};
// local space of a home <-> the world
const toWorld = (h, x, z) => { const c = Math.cos(h.ry), s = Math.sin(h.ry); return [h.x + x * c + z * s, h.z - x * s + z * c]; };
const toLocal = (h, p) => { const c = Math.cos(h.ry), s = Math.sin(h.ry), dx = p.x - h.x, dz = p.z - h.z; return [dx * c - dz * s, dx * s + dz * c]; };
const polar = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, Math.cos((deg * Math.PI) / 180) * r];
const put = (p, x, z, y = null) => {
  Object.assign(p, { x, z, y: y ?? Math.max(0, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, grounded: true });
  Object.assign(p.cam, { tx: x, ty: p.y, tz: z });
};
const stick = (g, pad, p, x, z) => {
  const a = Math.atan2(x - p.x, z - p.z) - g.views.controlYaw(g.players[0]); pad.x = -Math.sin(a); pad.y = -Math.cos(a);
};
/** steer to a local spot with the stick; if it is higher than the child, hop. True on arrival. */
function walk({ g, p, pad }, h, x, z, up = null, sec = 5) {
  const [wx, wz] = toWorld(h, x, z); let pressed = -1;
  for (let t = 0; t < sec; t += DT) {
    const d = Math.hypot(wx - p.x, wz - p.z), want = up === null ? null : h.y + up;
    if (d < 0.45 && p.grounded && (want === null || Math.abs(p.y - want) < 0.25)) { pad.x = pad.y = 0; return true; }
    stick(g, pad, p, wx, wz); if (d < 0.25) pad.x = pad.y = 0;
    const jump = want !== null && want > p.y + 0.5 && d < 3.2;
    if (jump && p.grounded && pressed < -0.1) pressed = 0.3; else pressed -= DT; // tap, let go, tap again
    pad.press('jump', pressed > 0, DT); g.tick();
  }
  pad.x = pad.y = 0; return false;
}
const where = (k, h) => { const [x, z] = toLocal(h, k.p); return `at ${x.toFixed(1)},${z.toFixed(1)} up ${(k.p.y - h.y).toFixed(2)}`; };
/** from a home's roof, hold jump and sail out of the front */
function leave(k, h) {
  const { g, p, pad } = k, [wx, wz] = toWorld(h, 0, 14);
  for (let t = 0; t < 6; t += DT) { stick(g, pad, p, wx, wz); pad.press('jump', t % 1.4 < 1.1, DT); g.tick(); }
  pad.x = pad.y = 0; pad.press('jump', false, DT); for (let t = 0; t < 2; t += DT) g.tick();
  const [x, z] = toLocal(h, p);
  assert.ok(Math.hypot(x, z) > 6.5 && p.y - h.y < 1, `could not leave the roof: ${where(k, h)}`);
}
const route = (k, h, list) => {
  for (const [x, z, up] of list) assert.ok(walk(k, h, x, z, up), `stuck before ${x.toFixed(1)},${z.toFixed(1)} up ${up}: ${where(k, h)}`);
};
const begin = (h, x, z, y = null) => { const k = make(); put(k.p, ...toWorld(h, x, z), y); return k; };

test('there is a home of every kind, and they differ', () => {
  for (const n of NAMES) assert.ok(of(n).length >= 1, n);
  assert.equal(houses.length, 7);
});
test('teacup: the sugar-cube stairs go up into the cup by walking alone', () => {
  for (const h of of('teacup')) {
    const k = begin(h, ...polar(25, 4.2)), jumps = () => k.g.heard.filter((n) => n === 'jump').length, before = jumps();
    for (let a = 52; a <= 300; a += 20) assert.ok(walk(k, h, ...polar(a, 3.45)), `stair at ${a}: ${where(k, h)}`);
    route(k, h, [[...polar(303, 1.6), 4]]); assert.equal(jumps(), before, 'no jumping needed');
    assert.ok(k.g.starTotal >= 0); leave(k, h);
  }
});
test('turret: stairs to the terrace, a cushion to the lookout, a glide home', () => {
  for (const h of of('turret')) {
    const k = begin(h, 3.05, 4.8); route(k, h, [[3.05, -1.7, 3.6], [1.7, -1.7, 3.6], [0.75, -1.05, 4.85], [-1.15, -1.05, 6.1]]);
    assert.ok(k.g.starTotal >= 1, 'a star on top'); leave(k, h);
  }
});
test('mushroom: two toadstool hops onto the cap, and a bouncy one', () => {
  for (const h of of('mushroom')) {
    const k = begin(h, ...polar(30, 6)); route(k, h, [[...polar(55, 4.3), 1.2], [...polar(100, 4.3), 2.4], [...polar(100, 2.6), 3.6]]);
    route(k, h, [[0, 0, 4.1]]); assert.ok(k.g.starTotal >= 1); leave(k, h);
    const b = begin(h, 0, 0); put(b.p, ...toWorld(h, ...polar(285, 4.3)), h.y + 3); let top = 0;
    for (let t = 0; t < 2; t += DT) { b.g.tick(); top = Math.max(top, b.p.y - h.y); }
    assert.ok(top > 8, `boing only reached ${top}`);
  }
});
test('flower pot: hop the two leaves onto the flower', () => {
  for (const h of of('flowerpot')) {
    const k = begin(h, ...polar(45, 6)); route(k, h, [[...polar(75, 4.2), 1.2], [...polar(122, 4.2), 2.4], [...polar(122, 2.4), 3.6]]);
    route(k, h, [[0, 0, 4.1]]); assert.ok(k.g.starTotal >= 1); leave(k, h);
  }
});
test('cupcake: candy steps up the frosting', () => {
  for (const h of of('cupcake')) {
    const k = begin(h, ...polar(55, 6)); route(k, h, [[...polar(78, 3.7), 1.2], [...polar(123, 3.8), 2.4], [...polar(123, 2.3), 3.6]]);
    route(k, h, [[0, -2.1, 3.6]]); assert.ok(k.g.starTotal >= 1); leave(k, h);
  }
});
test('boutique: stairs to the roof terrace and away', () => {
  const k = begin(shop, 5.55, 5.4); route(k, shop, [[5.55, -2.7, ROOF], [3, -2.7, ROOF], [0, 0, ROOF]]); leave(k, shop);
});
test('boutique: walk in, dress up at the mirror, walk out', () => {
  const k = begin(shop, 0, 7); route(k, shop, [[0, 2], [MIRROR.x, MIRROR.z + 0.4]]);
  assert.ok(Math.abs(k.p.y - shop.y - FLOOR) < 0.05, where(k, shop)); assert.ok(k.g.heard.includes('heart'), 'the shop bell');
  for (let t = 0; t < 1; t += DT) k.g.tick();
  assert.equal(k.p.prompt?.text, 'Dress up');
  k.pad.press('use', true, DT); k.g.tick(); k.pad.press('use', false, DT); assert.equal(k.p.ui, 'dress');
  k.p.ui = null; route(k, shop, [[0, 0], [0, 7]]);
  for (const x of [-3, 3]) { // through the side bays too
    const s = begin(shop, x, 7); route(s, shop, [[x, 0], [x, 7]]);
  }
});
test('boutique: the camera sees in, and a jump indoors stays indoors', () => {
  const k = begin(shop, 0, 7); route(k, shop, [[0, 1], [0, -0.5]]);
  for (let t = 0; t < 2; t += DT) k.g.tick();
  assert.ok(k.p.cam.clear > 0.9, `camera squeezed to ${k.p.cam.clear}`);
  assert.ok(k.p.cam.eye[1] < shop.y + ROOF, 'camera under the ceiling');
  for (let t = 0; t < 2; t += DT) { k.pad.press('jump', t % 0.5 < 0.35, DT); k.g.tick(); }
  const [x, z] = toLocal(shop, k.p); assert.ok(Math.abs(x) < 4.5 && Math.abs(z) < 3.6 && k.p.y < shop.y + ROOF, where(k, shop));
});
test('a knock is answered by a waving Puffkin', () => {
  for (const h of houses) {
    const k = begin(h, 0, house.frontFor(h.v) + 0.9, h.y); for (let t = 0; t < 0.5; t += DT) k.g.tick();
    assert.equal(k.p.prompt?.text, 'Knock knock', `${NAMES[homeKind(h.v)]} ${where(k, h)}`);
    k.pad.press('use', true, DT); k.g.tick(); k.pad.press('use', false, DT); k.g.tick();
    assert.ok(k.g.heard.includes('close')); const D = []; k.g.homes.draws(D, () => { });
    assert.equal(D.length, 1); assert.ok(k.g.gfx.bones.every(Number.isFinite));
    for (let t = 0; t < 6; t += DT) k.g.tick(); const after = []; k.g.homes.draws(after, () => { }); assert.equal(after.length, 0);
  }
});
test('homes keep to their own ground: spots, roads and neighbours are clear', () => {
  const spots = [...world.spawn, ...world.ponySpots, ...world.carSpots, ...world.npcSpots];
  for (const h of homes) {
    const limit = h.type === 'boutique' ? 8 : 5.5, solids = h.type === 'boutique' ? boutique.solids : house.solidsFor(h.v);
    for (const s of solids) {
      const corners = s.r ? [[Math.hypot(s.x, s.z) + s.r]] : [-1, 1].flatMap((a) => [-1, 1].map((b) => {
        const c = Math.cos(s.ry), q = Math.sin(s.ry), x = s.x + a * s.hx * c + b * s.hz * q, z = s.z - a * s.hx * q + b * s.hz * c;
        return [Math.hypot(x, z)];
      }));
      for (const [d] of corners) assert.ok(d <= limit, `${h.type} v${h.v.toFixed(2)} reaches ${d.toFixed(2)}`);
    }
    assert.ok(world.T.roadDist(h.x, h.z) > limit + 1, 'off the road');
    for (const [x, z] of spots) assert.ok(Math.hypot(x - h.x, z - h.z) > limit + 2, `spot ${x},${z}`);
  }
});
test('nobody is trapped: from anywhere in or on a home a child can get away', () => {
  let tried = 0;
  for (const h of homes) {
    const reach = h.type === 'boutique' ? 6 : 4.5, roof = h.type === 'boutique' ? ROOF : 3.6;
    for (let x = -reach; x <= reach; x += 1.5) for (let z = -reach; z <= reach; z += 1.5) for (const y of [0, roof]) {
      const k = make(), { g, p, pad } = k, [wx, wz] = toWorld(h, x, z); put(p, wx, wz, world.surface(wx, wz, h.y + y + 0.3)); tried++;
      let free = false;
      for (let turn = 0; turn < 8 && !free; turn++) { // like a small child: head off somewhere, hop, try again
        const out = Math.atan2(p.x - h.x, p.z - h.z) + [0, 0.9, -0.9, 1.8, -1.8, 2.6, -2.6, Math.PI][turn];
        for (let t = 0; t < 1.5 && !free; t += DT) {
          stick(g, pad, p, p.x + Math.sin(out) * 5, p.z + Math.cos(out) * 5); pad.press('jump', t % 0.7 < 0.5, DT); g.tick();
          free = Math.hypot(p.x - h.x, p.z - h.z) > reach + 3;
        }
      }
      assert.ok(free, `trapped in ${h.type} v${h.v.toFixed(2)} from ${x},${z},${y}: ${where(k, h)}`);
    }
  }
  console.log(`escaped from ${tried} places`);
});
test('cars and ponies bump into homes and drive away again', () => {
  for (const h of homes) for (const deg of [0, 60, 120, 180, 240, 300]) {
    for (const mode of ['car', 'pony']) {
      const { g, p, pad } = make(), o = mode === 'car' ? g.cars[0] : g.ponies[0], keep = { ...o };
      const [x, z] = toWorld(h, ...polar(deg, 11)); if (world.height(x, z) < 1) continue;
      put(p, x, z); Object.assign(o, { x, z, y: world.height(x, z), yaw: Math.atan2(h.x - x, h.z - z), speed: 0, stuck: 0, back: 0 });
      if (mode === 'car') { o.seats = [p, null, null, null]; o.driver = 0; p.seat = 0; } else o.rider = p;
      p.ride = o; p.mode = mode;
      for (let t = 0; t < 3; t += DT) { stick(g, pad, { x: o.x, z: o.z, cam: p.cam }, h.x, h.z); g.tick(); }
      assert.ok(Number.isFinite(o.x + o.y + o.z));
      let far = 0;
      for (let t = 0; t < 8; t += DT) { // steer away, as a child would; if something else is in the way there, back the way we came
        const [lx, lz] = toLocal(h, o), indoors = h === shop && Math.abs(lx) < 4.6 && Math.abs(lz) < 3.5;
        const [tx, tz] = indoors ? toWorld(h, 0, 12) : t > 4 && far < 8 ? [x * 2 - h.x, z * 2 - h.z] : [o.x * 2 - h.x, o.z * 2 - h.z]; // indoors: make for the door
        stick(g, pad, { x: o.x, z: o.z }, tx, tz); g.tick();
        far = Math.max(far, Math.hypot(o.x - h.x, o.z - h.z));
        if (h === shop && mode === 'car') {
          const [cx, cz] = toLocal(shop, o); assert.ok(Math.abs(cx) > 5.9 || Math.abs(cz) > 4.8, 'no cars indoors');
        }
      }
      assert.ok(far > 8, `${mode} stuck at ${h.type} v${h.v.toFixed(2)} from ${deg}: ${far.toFixed(1)}`);
      if (mode === 'car') o.seats = [null, null, null, null]; else o.rider = keep.rider;
    }
  }
});
test('homes: each level of detail is much cheaper, and the island stays on budget', () => {
  let total = 0;
  for (const h of homes) {
    const n = [0, 1, 2].map((d) => { const m = new MeshBuilder(); (h.type === 'house' ? house : boutique).build(m, d, h.v); assert.ok(m.p.every(Number.isFinite)); return m.count; });
    assert.ok(n[1] < n[0] * 0.65 && n[2] < n[1] * 0.45, `${h.type} v${h.v.toFixed(2)} ${n}`);
    total += n[0] + n[1] + n[2];
  }
  console.log(`home vertices, all levels: ${total}`); assert.ok(total < 31017 + 60000);
});
