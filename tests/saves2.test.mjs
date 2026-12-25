// Save format 1 (the 512 m island, 256x256 cells, centred) must load into the 1 km world at the same
// place, and be written back as format 2. Damaged or half-written version 2 data must refuse, never throw.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint, PS } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { ROWS, ROW_W } = await import('../src/gfx/layout.js'), { REGIONS, HALF, CELL } = await import('../src/world/terrain.js');
const { defaultLook } = await import('../src/actors/doll.js');
const world = new World();
const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => 0, level: [0, 0, 0, 0] }, input: { rumble() { } } });
  g.dress = () => { }; return g;
};
const b64 = (u) => Buffer.from(u).toString('base64');
const V1 = 256;
// a hand-written version 1 save: a blooming patch round the plaza, a palace bloom, the far corner sea
const v1Save = () => {
  const px = new Uint8Array(V1 * V1 * 4), who = new Uint8Array(V1 * V1);
  for (let j = 0; j < V1; j++) for (let i = 0; i < V1; i++) {
    const x = (i + 0.5) * 2 - 256, z = (j + 0.5) * 2 - 256, q = (j * V1 + i) * 4;
    if (Math.hypot(x, z - 10) < 22) { px[q] = 255; px[q + 1] = 120; px[q + 2] = 180; px[q + 3] = 200; who[j * V1 + i] = 1; }
    else if (Math.hypot(x, z + 140) < 14) { px[q] = 190; px[q + 1] = 160; px[q + 2] = 255; px[q + 3] = 120; who[j * V1 + i] = 2; }
    else if (Math.hypot(x - 122, z + 98) < 6) { px[q] = 150; px[q + 1] = 220; px[q + 2] = 255; px[q + 3] = 60; who[j * V1 + i] = 1; }
  }
  return { v: 1, paint: { px: b64(px), who: b64(who) }, awake: [true, false, false, false, false, false, false], stars: 7, starTotal: 12, gifts: 2, looks: [defaultLook(1)], day: 0.3, puffs: [] };
};
const amounts = (g, pts) => pts.map(([x, z]) => g.paint.amount(x, z));
const progress = (g) => REGIONS.map((_, k) => g.paint.progress(k));
const samplePts = () => { const out = []; for (let k = 0; k < 400; k++) { const a = k * 2.39996, d = Math.sqrt(k / 400) * 200; out.push([Math.cos(a) * d, Math.sin(a) * d]); } return out; };

test('a version 1 save loads at the same world coordinates, with the same blooms, progress, stars, gifts, looks and lanterns', () => {
  const s = v1Save(), g = make();
  assert.ok(g.load(s), 'version 1 loads');
  // same place: a cell of the old map appears at the same world coordinates in the new one
  const px = Buffer.from(s.paint.px, 'base64');
  for (let j = 0; j < V1; j += 7) for (let i = 0; i < V1; i += 5) {
    const x = (i + 0.5) * CELL - 256, z = (j + 0.5) * CELL - 256;
    assert.equal(g.paint.amount(x, z), px[(j * V1 + i) * 4 + 3], `alpha at ${x},${z}`);
  }
  assert.ok(g.paint.amount(0, 10) >= 178, 'the plaza bloom is where it was');
  assert.equal(g.paint.amount(500, 500), 0, 'the new sea is empty');
  assert.equal(g.stars, 7); assert.equal(g.starTotal, 12); assert.equal(g.gifts, 2);
  assert.deepEqual(g.awake.slice(0, 7), [true, false, false, false, false, false, false], 'lanterns');
  assert.equal(g.awake.length, REGIONS.length, 'far lanterns are present, asleep');
  assert.ok(Math.abs(g.paint.progress(0) - (22 * 22) / (46 * 46)) < 0.06, `plaza progress ${g.paint.progress(0)}`); // a 22 m bloom inside a 46 m region
  assert.ok(g.paint.progress(1) > 0 && g.paint.progress(1) < 1, 'palace partly blooming');
  assert.equal(g.savedLooks[0].hair, defaultLook(1).hair, "looks come back");
  // progress per region is counted from the cells, not copied
  const before = progress(g); g.paint.recount(); assert.deepEqual(progress(g), before);
});

test('the version 1 save is written back as version 2 and reads the same again', () => {
  const g = make(); assert.ok(g.load(v1Save()));
  const pts = samplePts(), a0 = amounts(g, pts), p0 = progress(g);
  const out = JSON.parse(JSON.stringify(g.save()));
  assert.equal(out.v, 2); assert.ok(out.paint.tiles && out.paint.size === PS, 'version 2 layout');
  const h = make(); assert.equal(h.load(out), true, 'version 2 reads back');
  assert.deepEqual(amounts(h, pts), a0, 'same blooms'); assert.deepEqual(progress(h), p0, 'same progress');
  assert.equal(h.stars, 7); assert.equal(h.gifts, 2); assert.deepEqual(h.awake.slice(0, 7), g.awake.slice(0, 7));
  // and once more: a second round trip changes nothing
  const again = make(); again.load(JSON.parse(JSON.stringify(h.save()))); assert.deepEqual(amounts(again, pts), a0);
});

test('damaged and half-written version 2 data refuses cleanly: false, never a throw', () => {
  const g = make(); g.load(v1Save()); const good = JSON.parse(JSON.stringify(g.save())), key = Object.keys(good.paint.tiles)[0];
  const bad = {
    'not base64': { ...good, paint: { ...good.paint, tiles: { [key]: '!!!not base64!!!' } } },
    'half a tile': { ...good, paint: { ...good.paint, tiles: { [key]: good.paint.tiles[key].slice(0, -9) } } },
    'tile of the wrong size': { ...good, paint: { ...good.paint, tiles: { [key]: b64(new Uint8Array(10)) } } },
    'tile outside the map': { ...good, paint: { ...good.paint, tiles: { 99999: good.paint.tiles[key] } } },
    'tile not a string': { ...good, paint: { ...good.paint, tiles: { [key]: 12345 } } },
    'wrong map size': { ...good, paint: { ...good.paint, size: 256 } },
    'no paint': { v: 2, stars: 1 },
    'paint is a string': { ...good, paint: 'oops' },
    'tiles missing': { ...good, paint: { size: PS } },
    'tiles null': { ...good, paint: { size: PS, tiles: null } },
    'nothing': null, 'a number': 5, 'an empty object': {}, 'unknown version': { ...good, v: 9 },
  };
  for (const [name, s] of Object.entries(bad)) {
    const h = make(); let r;
    assert.doesNotThrow(() => { r = h.load(s); }, name);
    assert.equal(r, false, `${name} must be refused`);
  }
  // odd but harmless extras must not throw either
  for (const [name, s] of Object.entries({ 'puffs with junk': { ...good, puffs: [null, 3, { x: 'a' }] }, 'looks with junk': { ...good, looks: 'x' } })) {
    const h = make(); assert.doesNotThrow(() => h.load(s), name);
  }
});

test('a full island saves in a reasonable size (the server takes at most 12 MB)', () => {
  const g = make(); g.paint.px.fill(200); for (let k = 3; k < g.paint.px.length; k += 4) g.paint.px[k] = 255; g.paint.who.fill(3);
  for (let k = 0; k < PS * PS; k++) g.paint.goal[k] = 255;
  const text = JSON.stringify(g.save()), mb = text.length / 1e6;
  console.log(`full island save: ${mb.toFixed(2)} MB`);
  assert.ok(text.length < 12e6 / 2, `${mb.toFixed(2)} MB is too big for a full island`);
  const h = make(); assert.equal(h.load(JSON.parse(text)), true); assert.equal(h.paint.amount(0, 10), 255);
});
