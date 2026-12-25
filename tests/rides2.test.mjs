// getOn / getOff in src/game/rides.js, with a stand-in ride. The child is carried, opens the menu,
// flies to a friend, takes a photo, leaves the game, hops off. Never NaN, never stranded.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const { World } = await import('../src/world/world.js'), { Paint } = await import('../src/world/paint.js'), { Game } = await import('../src/game/game.js');
const { Pad } = await import('../src/core/input.js'), { getOn, getOff } = await import('../src/game/rides.js'), { ROWS, ROW_W } = await import('../src/gfx/layout.js');
const world = new World();
const CX = -260, CZ = 200; // out at sea, away from the ball game (see the note in the report on activities.js)
const make = () => {
  const gfx = { bones: new Float32Array(ROWS * ROW_W * 4), W: 1920, H: 1080, scale: 1, spawn() { }, setFixed() { }, addBlob() { }, setMesh() { } }, t = { v: 0 };
  const g = new Game({ world, paint: new Paint((x, z) => world.height(x, z)), gfx, sound: { fx() { }, update() { }, beat: () => t.v * 1.73, level: [0, 0, 0, 0] }, input: { rumble() { } } });
  g.dress = () => { }; g.clock = t; g.tick = (dt) => { t.v += dt; g.update(dt); g.events.length = 0; };
  g.acts.update = () => { }; // the ball game reads p.ride.y for a child on any ride: a crash, see the report. Off here, to test the rides themselves.
  return g;
};
const finite = (...a) => a.every(Number.isFinite);
// the stand-in: a ride that circles a point 30 m up, and counts its calls
const stand = (g) => {
  const h = { carried: 0, unrides: 0, t: 0 };
  h.carry = (p, dt) => { h.carried++; h.t += dt; p.x = CX + Math.cos(h.t * 0.5) * 12; p.z = CZ + Math.sin(h.t * 0.5) * 12; p.y = 30; p.yaw = h.t * 0.5 + Math.PI / 2; p.speed = 6; };
  h.unride = (p) => { h.unrides++; getOff(g, p); };
  return h;
};
const place = (g, p, x, z) => { Object.assign(p, { x, z, y: Math.max(0, world.surface(x, z, 99)), vx: 0, vy: 0, vz: 0, grounded: true, comet: null, mode: 'foot', host: null }); p.last = [p.x, p.y, p.z]; };
const rideFine = (p) => finite(p.x, p.y, p.z, p.yaw, ...p.cam.eye);

test('hop on, be carried, open the menu while riding, fly to a friend, take a photo, hop off', () => {
  const g = make(), pad = new Pad('r', 'pad'), p = g.join(pad), q = g.join(new Pad('q', 'pad')); p.ui = null; q.ui = null;
  place(g, p, CX, CZ - 12); place(g, q, CX + 50, CZ + 50);
  const h = stand(g);
  assert.equal(getOn(g, p, h), true, 'hop on');
  assert.equal(p.mode, 'ride'); assert.equal(p.host, h);
  assert.equal(getOn(g, p, h), false, 'cannot hop on twice');
  for (let k = 0; k < 60; k++) { g.tick(1 / 30); assert.ok(rideFine(p), `NaN while carried at ${k}`); }
  assert.ok(h.carried >= 50, 'the ride carried the child every frame'); assert.equal(p.mode, 'ride');
  assert.ok(Math.abs(p.y - 30) < 2, `up in the air with the ride: ${p.y}`);
  // open the menu while riding: the ride keeps going, the child keeps the ride
  p.ui = 'menu'; for (let k = 0; k < 30; k++) g.tick(1 / 30);
  assert.equal(p.mode, 'ride', 'still riding with the menu open'); assert.ok(rideFine(p));
  p.ui = null;
  // fly to a friend while riding: unride, then a comet to the friend
  g.find(p);
  assert.equal(p.host, null, 'the ride let go'); assert.equal(h.unrides, 1, 'unride called once');
  assert.ok(p.comet || p.mode === 'foot', 'flying to the friend, or already there');
  for (let k = 0; k < 150 && p.comet; k++) { g.tick(1 / 30); assert.ok(rideFine(p), 'NaN on the comet'); }
  assert.equal(p.comet, null, 'the comet landed'); assert.equal(p.mode, 'foot');
  assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 8, 'landed beside the friend');
  // ride again, take a photo while riding, hop off
  assert.equal(getOn(g, p, h), true); for (let k = 0; k < 30; k++) g.tick(1 / 30);
  g.takePhoto(p); assert.ok(g.photo, 'photo started'); for (let k = 0; k < 150 && g.photo; k++) { g.tick(1 / 30); assert.ok(rideFine(p), 'NaN during the photo'); }
  assert.equal(g.photo, null, 'photo finished');
  assert.ok(p.mode === 'ride' || p.mode === 'foot', 'still in a sane mode after the photo');
  if (p.mode === 'ride') { h.unride(p); assert.equal(p.mode, 'foot'); }
  assert.equal(p.host, null); assert.ok(p.vy > 0, 'a happy hop off');
  for (let k = 0; k < 60; k++) { g.tick(1 / 30); assert.ok(rideFine(p), 'NaN after hopping off'); }
  assert.equal(p.mode, 'foot'); assert.ok(p.grounded, 'standing again');
});

test('leaving the game while riding lets the ride go and removes the child cleanly', () => {
  const g = make(), p = g.join(new Pad('l', 'pad')), q = g.join(new Pad('m', 'pad')); p.ui = null; q.ui = null; place(g, p, CX, CZ - 12); place(g, q, CX + 20, CZ + 20);
  const h = stand(g); getOn(g, p, h); for (let k = 0; k < 20; k++) g.tick(1 / 30);
  g.leave(p);
  assert.equal(g.players.includes(p), false, 'the child left');
  assert.equal(h.unrides, 1, 'the ride was told'); assert.equal(p.host, null, 'no ride left behind');
  assert.equal(p.mode, 'foot');
  for (let k = 0; k < 30; k++) g.tick(1 / 30); assert.ok(finite(q.x, q.y, q.z), 'the friend is fine');
});

test('hopping off mid-air, from a ride above the sea, lands safely', () => {
  const g = make(), p = g.join(new Pad('s', 'pad')); p.ui = null;
  const h = { carry(pp) { pp.x = CX; pp.z = CZ; pp.y = 26; pp.yaw = 0; pp.speed = 0; }, unride(pp) { getOff(g, pp, CX, 26, CZ); } };
  place(g, p, CX, CZ); getOn(g, p, h); g.tick(1 / 30);
  h.unride(p); assert.equal(p.mode, 'foot'); assert.equal(p.host, null);
  for (let k = 0; k < 240; k++) { g.tick(1 / 30); assert.ok(rideFine(p) && p.y > -1, `NaN or under the sea at ${k}: ${p.y}`); if (p.grounded) break; }
  assert.ok(p.grounded, 'landed in the water or on it');
});

test('getOff with no host and odd numbers still gives a finite child', () => {
  const g = make(), p = g.join(new Pad('o', 'pad')); p.ui = null; place(g, p, 10, 10);
  getOff(g, p); assert.ok(finite(p.x, p.y, p.z, p.vy)); assert.equal(p.mode, 'foot'); assert.equal(p.host, null);
});
