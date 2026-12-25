import { test, assert, World, Paint, Game, Pad, ROWS, ROW_W, MeshBuilder, house, boutique, homeKind, ROOF, FLOOR, MIRROR, world, DT, houses, shop, homes, NAMES, of, make, toWorld, toLocal, polar, put, stick, walk, where, leave, route, begin } from './homes.kit.mjs';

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
test('homes: each level of detail is much cheaper, and the island stays on budget', () => {
  let total = 0;
  for (const h of homes) {
    const n = [0, 1, 2].map((d) => { const m = new MeshBuilder(); (h.type === 'house' ? house : boutique).build(m, d, h.v); assert.ok(m.p.every(Number.isFinite)); return m.count; });
    assert.ok(n[1] < n[0] * 0.65 && n[2] < n[1] * 0.45, `${h.type} v${h.v.toFixed(2)} ${n}`);
    total += n[0] + n[1] + n[2];
  }
  console.log(`home vertices, all levels: ${total}`); assert.ok(total < 31017 + 60000);
});
