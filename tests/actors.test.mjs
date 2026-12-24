import test from 'node:test'; import assert from 'node:assert/strict';
import { buildDoll, buildWings, DOLL, defaultLook, randomLook } from '../src/actors/doll.js';
import { buildPony, buildCar, buildPuffkin, buildLantern, buildWheel, PONY, CAR, PUFF, LANTERN, WHEEL } from '../src/actors/friends.js';
import { Rig } from '../src/actors/rig.js'; import { POSES, PONY_POSES } from '../src/actors/poses.js';
import { ROWS, ROW_W, BONE0 } from '../src/gfx/layout.js'; import { HAIRSTYLES, OUTFITS, EXTRAS, WINGS } from '../src/brand.js';
const check = (P, s, n) => { assert.ok(P.count < 65536, `${n} ${P.count} verts`); const u8 = P.data; for (let k = 0; k < P.count; k++) { assert.ok(u8[k * 28 + 20] < s.n && u8[k * 28 + 21] < s.n, `${n} bone`); } const f = new Float32Array(P.data.buffer); for (let k = 0; k < P.count; k++) assert.ok(Number.isFinite(f[k * 7]) && Math.abs(f[k * 7 + 1]) < 14, n); return P.index.length / 3; };
test('every wardrobe piece builds', () => {
  const t = {}; for (const h of HAIRSTYLES) t[h.id] = check(buildDoll({ ...defaultLook(0), hair: h.id }), DOLL, h.id);
  for (const o of OUTFITS) t[o.id] = check(buildDoll({ ...defaultLook(1), outfit: o.id }), DOLL, o.id); for (const e of EXTRAS) t[e.id] = check(buildDoll({ ...defaultLook(2), extra: e.id }), DOLL, e.id); for (const w of WINGS) t['w' + w.id] = check(buildWings(w.id), DOLL, w.id);
  console.log(JSON.stringify(t)); for (const v of Object.values(t)) assert.ok(v < 16000, 'too many triangles');
});
test('every newer choice builds, close and far', async () => {
  const W = await import('../src/brand.js'); let most = 0;
  const lists = { hair: W.HAIRSTYLES, outfit: W.OUTFITS, extra: W.EXTRAS, shoes: W.SHOES, print: W.PRINTS, specs: W.SPECS, aid: W.AIDS };
  for (const [key, list] of Object.entries(lists)) for (const { id } of list) for (const q of [1, 0.45]) most = Math.max(most, check(buildDoll({ ...defaultLook(0), [key]: id }, q), DOLL, `${key} ${id}`));
  for (const { id } of W.OUTFITS) check(buildDoll({ ...defaultLook(1), outfit: id, print: 'flowers', shoes: 'boots' }), DOLL, id);
  let a = 7; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 60; k++) most = Math.max(most, check(buildDoll(randomLook(r)), DOLL, 'random ' + k));
  console.log('most triangles', most); assert.ok(most < 24000, 'too many triangles');
});
test('a look saved before the newer choices is unchanged', () => {
  const old = { skin: 1, hair: 'waves', hairCol: 4, eye: 2, outfit: 'twirl', fabric: 0, extra: 'bow', wings: 'fairy' };
  assert.deepEqual(buildDoll(old).data, buildDoll(defaultLook(0)).data);
});
test('friends build', () => { console.log(check(buildPony(), PONY, 'pony'), check(buildCar(), CAR, 'car'), check(buildPuffkin(), PUFF, 'puff'), check(buildLantern(), LANTERN, 'lantern'), check(buildWheel(), WHEEL, 'wheel')); });
test('rig: rest pose is identity, all poses finite, rows fit', () => {
  for (const s of [DOLL, PONY, CAR, PUFF, LANTERN, WHEEL]) assert.ok(BONE0 + s.n * 3 <= ROW_W);
  const out = new Float32Array(ROW_W * ROWS * 4), r = new Rig(DOLL, 3); r.write(out, 0, 0, 0, 0); const o = (3 * ROW_W + BONE0) * 4;
  for (let b = 0; b < DOLL.n; b++) for (let k = 0; k < 12; k++) assert.ok(Math.abs(out[o + b * 12 + k] - [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0][k]) < 1e-5);
  for (const [n, f] of Object.entries(POSES)) for (let m = 0; m < 4; m++) { r.reset(); f(r, 1.3, { k: 0.7, phase: 2, stride: 1, beat: 3.3, move: m, seed: m, lean: 0.2 }); assert.ok(r.tx.every(Number.isFinite) && r.tz.every(Number.isFinite), n); }
  const p = new Rig(PONY, 1); for (const f of Object.values(PONY_POSES)) { p.reset(); f(p, 1, { k: 1, phase: 1, beat: 1 }); assert.ok(p.tx.every(Number.isFinite)); }
});
test('button names match the controller in your hand', async () => {
  const { family } = await import('../src/core/input.js'); for (const [id, f] of [['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox'], ['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'xbox'], ['Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)', 'ps'], ['DualSense Wireless Controller', 'ps'], ['Pro Controller (Vendor: 057e Product: 2009)', 'switch'], ['8BitDo Something', 'xbox']]) assert.equal(family(id), f, id);
});
