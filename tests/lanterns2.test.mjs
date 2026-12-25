// The far isles have Heart Lanterns of their own. They wake, and show their glow, but the festival and
// the new dream only ever ask the first seven (CORE).
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game, WAKE } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { REGIONS, CORE } = await import('../src/world/terrain.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const world = new World();
const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input: { rumble() { } } });
  g.dress = () => { }; g.clock = t; g.tick = (dt) => { t.v += dt; g.update(dt); g.events.length = 0; };
  return g;
};

test('there are six far lanterns after the seven, each with its own bone row, and the seven keep theirs', () => {
  const g = make(); assert.equal(REGIONS.length, CORE + 6, 'seven first-island regions and six far isles');
  assert.equal(CORE, 7);
  const rows = g.lanterns.map((l) => l.rig.row);
  assert.deepEqual(rows.slice(0, CORE), [22, 23, 24, 25, 26, 27, 28], 'the first seven kept their places');
  assert.deepEqual(rows.slice(CORE), [96, 97, 98, 99, 100, 101], 'far lanterns use rows 96-101');
  for (const [k, l] of g.lanterns.entries()) assert.ok(Math.hypot(l.x - REGIONS[k].lantern[0], l.z - REGIONS[k].lantern[1]) < 1e-9, `lantern ${k} stands at its spot`);
});

test('a far lantern wakes when its isle is ready, lights up and makes no festival', () => {
  const g = make(), p = g.join(new Pad('l', 'pad')); p.ui = null;
  for (let k = CORE; k < REGIONS.length; k++) {
    const R = REGIONS[k];
    g.paint.stamp(R.x, R.z, R.r, p.brand.color, 0, 200); // bloom the whole isle
    assert.ok(g.paint.progress(k) >= WAKE, `${R.id} can bloom to ${WAKE}`);
    assert.ok(g.ready(k), `${R.id} is ready`);
    g.wake(k, p); assert.equal(g.awake[k], true, `${R.id} is awake`);
    for (let t = 0; t < 2; t += 1 / 30) g.tick(1 / 30);
    assert.ok(g.lanterns[k].glow > 0.3, `${R.id} lantern glows (${g.lanterns[k].glow.toFixed(2)})`);
    assert.ok(!g.festivalT, 'a far isle never starts the festival');
    assert.ok(!g.festival);
  }
  assert.equal(g.allAwake(), false, 'the first seven are still asleep');
  assert.ok(g.awake.slice(CORE).every(Boolean));
});

test('the festival and the new dream depend only on the first seven', () => {
  const g = make(), p = g.join(new Pad('f', 'pad')); p.ui = null;
  for (let k = CORE; k < REGIONS.length; k++) { g.awake[k] = true; }
  assert.equal(g.allAwake(), false, 'far isles awake is not all awake');
  for (let k = 0; k < CORE - 1; k++) g.awake[k] = true;
  assert.equal(g.allAwake(), false, 'six of the first seven');
  g.wake(CORE - 1, p); // the seventh: now every first-island lantern is awake
  assert.equal(g.allAwake(), true, 'the first seven together');
  assert.equal(g.festivalT, 90, 'the festival starts');
  for (let t = 0; t < 1; t += 1 / 30) g.tick(1 / 30);
  assert.equal(g.festival > 0 || g.festivalT > 0, true, 'the festival runs');
  // the new dream clears everything, far isles included
  g.newDream();
  assert.ok(g.awake.every((a) => a === false), 'all lanterns asleep after a new dream');
  assert.equal(g.festivalT, 0); assert.equal(g.festival, 0);
});

test('far lanterns with no bloom stay asleep and do not crash the frame', () => {
  const g = make(); g.join(new Pad('n', 'pad')).ui = null;
  for (let k = 0; k < 120; k++) g.tick(1 / 30);
  for (const k of [7, 8, 9, 10, 11, 12]) assert.equal(g.awake[k], false, `far ${k} sleeps until it blooms`);
  const f = g.frame(16 / 9); assert.ok(f.views.every((v) => v.fr.every(Number.isFinite)), 'view frames are finite');
});
