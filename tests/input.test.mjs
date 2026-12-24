// Controllers and keyboards. Input runs in Node with a fake navigator.getGamepads and a fake window event list.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Pad, Input, label, BTN, KEYS, MOUSE, family } from '../src/core/input.js';
const listeners = {}; globalThis.addEventListener = (type, f) => { (listeners[type] ||= []).push(f); };
const fire = (type, e) => { for (const f of listeners[type] || []) f({ preventDefault() { }, altKey: false, ctrlKey: false, metaKey: false, repeat: false, ...e }); };
let pads = []; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true, writable: true });
const btns = (n = 16, down = []) => Array.from({ length: n }, (_, k) => ({ pressed: down.includes(k), value: down.includes(k) ? 1 : 0 }));
const pad = (index, { down = [], axes = [0, 0, 0, 0], mapping = 'standard', id = 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', connected = true, n = 16 } = {}) => ({ index, connected, id, mapping, buttons: btns(n, down), axes });

test('sticks: a dead zone, then a smooth ramp that keeps the direction', () => {
  const p = new Pad('x', 'pad');
  assert.deepEqual(p.stick(0.1, 0.1), [0, 0], 'drift near the centre is ignored');
  assert.deepEqual(p.stick(0.19, 0), [0, 0]);
  const a = p.stick(0.5, 0)[0], b = p.stick(0.9, 0)[0], c = p.stick(1, 0)[0];
  assert.ok(a > 0 && a < b && b < c, 'more push, more movement'); assert.ok(Math.abs(c - 1) < 1e-9, 'full push is full speed');
  const [x, y] = p.stick(0.6, 0.8); assert.ok(Math.abs(y / x - 0.8 / 0.6) < 1e-9, 'direction is kept');
  const [dx, dy] = p.stick(1, 1); assert.ok(Math.abs(Math.hypot(dx, dy) - 1) < 1e-9, 'a corner is not faster than a side');
});
test('buttons: a press is seen once, not every frame it is held', () => {
  const p = new Pad('x', 'pad');
  p.press('jump', true, 1 / 60); assert.equal(p.hit.jump, true); p.press('jump', true, 1 / 60); assert.equal(p.hit.jump, false, 'held, not new');
  p.press('jump', false, 1 / 60); assert.equal(p.on.jump, false); assert.equal(p.held.jump, 0);
});
test('a controller that drops out gives up its buttons and sticks, and the same one comes back as the same pad', () => {
  const inp = new Input(); pads = [pad(0, { down: [BTN.jump], axes: [1, 0, 0, 0] })]; inp.poll(1 / 60);
  const p = inp.pads.get('pad0'); assert.equal(p.alive, true); assert.equal(p.on.jump, true); assert.ok(p.x > 0.9);
  pads = []; inp.poll(1 / 60); // battery or Bluetooth drop
  assert.equal(p.alive, false, 'napping'); assert.equal(p.on.jump, false, 'the held button is released, so nothing carries on'); assert.equal(p.x, 0);
  pads = [pad(0)]; inp.poll(1 / 60); assert.equal(inp.pads.get('pad0'), p, 'same object: the player keeps their link'); assert.equal(p.alive, true);
  pads = [pad(0, { down: [BTN.use] })]; inp.poll(1 / 60); assert.equal(p.hit.use, true, 'a press after coming back is felt');
});
test('a controller that comes back under a new number is a new pad, and the old one stays napping', () => {
  const inp = new Input(); pads = [pad(0), pad(1)]; inp.poll(1 / 60);
  pads = [pad(0)]; inp.poll(1 / 60); assert.equal(inp.pads.get('pad1').alive, false);
  pads = [pad(0), pad(2, { down: [BTN.jump] })]; inp.poll(1 / 60);
  const fresh = inp.pads.get('pad2'); assert.ok(fresh && fresh.alive, 'the new number has its own pad'); assert.equal(fresh.hit.jump, true);
  assert.equal(inp.pads.get('pad1').alive, false, 'the old record is napping; main.js gives its player to the next pad that presses');
  assert.equal(inp.all().filter((q) => q.kind === 'pad' && q.alive).length, 2);
});
test('only real game controllers count: not disconnected, not tiny, not missing', () => {
  const inp = new Input(); pads = [null, pad(1, { connected: false }), pad(2, { n: 2 }), pad(3)]; inp.poll(1 / 60);
  assert.deepEqual([...inp.pads.keys()], ['pad3']);
});
test('sticks and triggers: the standard layout, and a pad that reports only two axes', () => {
  const inp = new Input(); pads = [pad(0, { axes: [-0.9, 0.9, 0.7, -0.7], down: [BTN.run] })]; inp.poll(1 / 60); const p = inp.pads.get('pad0');
  assert.ok(p.x < -0.5 && p.y > 0.5, 'left stick'); assert.ok(p.cx > 0.4 && p.cy < -0.4, 'right stick'); assert.equal(p.on.run, true, 'the right trigger runs');
  pads = [{ index: 4, connected: true, id: 'Generic', mapping: '', buttons: btns(8, [0]), axes: [0.5, 0] }]; inp.poll(1 / 60);
  assert.ok(inp.pads.get('pad4').x > 0, 'two-axis pads still steer');
});
test('keyboards: the two halves each get their own keys, taps are never lost, and a lost window releases everything', () => {
  const inp = new Input();
  fire('keydown', { code: 'KeyD' }); inp.poll(1 / 60); assert.equal(inp.kb1.x, 1, 'kb1 right'); assert.equal(inp.kb2.x, 0);
  fire('keyup', { code: 'KeyD' }); inp.poll(1 / 60); assert.equal(inp.kb1.x, 0);
  fire('keydown', { code: 'Space' }); fire('keyup', { code: 'Space' }); inp.poll(1 / 60); assert.equal(inp.kb1.hit.jump, true, 'a tap between two frames still counts');
  inp.poll(1 / 60); assert.equal(inp.kb1.hit.jump, false);
  fire('keydown', { code: 'ArrowLeft' }); inp.poll(1 / 60); assert.equal(inp.kb2.x, -1, 'kb2 uses the arrows'); assert.equal(inp.kb1.x, 0);
  fire('keyup', { code: 'ArrowLeft' }); fire('keydown', { code: 'KeyW' }); inp.poll(1 / 60); assert.equal(inp.kb1.y, -1, 'held W walks up');
  fire('blur', {}); inp.poll(1 / 60); assert.equal(inp.kb1.y, 0, 'leaving the window lets go of every key (no key-up event ever arrives for it)');
  fire('keydown', { code: 'KeyA', ctrlKey: true }); inp.poll(1 / 60); assert.equal(inp.kb1.x, 0, 'a shortcut such as Ctrl+A does not walk');
  fire('keydown', { code: 'KeyE' }); inp.poll(1 / 60); assert.equal(inp.kb1.hit.use, true, 'the first press');
  fire('keydown', { code: 'KeyE', repeat: true }); inp.poll(1 / 60); assert.equal(inp.kb1.hit.use, false, 'a held key repeating is not a second press');
});
test('every prompt button has a label for every controller family and both keyboards', () => {
  const used = ['jump', 'back', 'use', 'dance', 'find', 'photo', 'run', 'menu'];
  for (const family of ['xbox', 'ps', 'switch']) for (const n of used) assert.ok(label({ kind: 'pad', family }, n), `${family} ${n}`);
  for (const kb of ['kb1', 'kb2']) for (const n of used) assert.ok(label({ kind: 'keys', id: kb }, n), `${kb} ${n}`);
  assert.equal(label({ kind: 'pad', family: 'ps' }, 'jump'), '✕'); assert.equal(label({ kind: 'pad', family: 'switch' }, 'jump'), 'B'); assert.equal(label({ kind: 'pad', family: 'xbox' }, 'jump'), 'A');
  assert.equal(label({ kind: 'keys', id: 'kb1' }, 'jump'), 'Space');
});
// ---------------------------------------------------------------- every kind of pad, simulated
const raw = (index, id, { n = 14, down = [], axes = [0, 0, 0, 0, 0, 0, 0, 0, 0, 3.28] } = {}) => ({ index, connected: true, id, mapping: '', buttons: btns(n, down), axes });
const one = (g, before = []) => { const inp = new Input(); for (const b of before) { pads = [b]; inp.poll(1 / 60); } pads = [g]; inp.poll(1 / 60); return inp.pads.get('pad' + g.index); };
test('every standard button does its own job on every family, with its own picture', () => {
  for (const [id, fam, a] of [['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'xbox', 'A'], ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', 'xbox', 'A'], ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'ps', '✕'], ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'switch', 'B'], ['8BitDo (STANDARD GAMEPAD Vendor: 2dc8 Product: 1234)', 'xbox', 'A']]) {
    for (const [n, k] of Object.entries(BTN)) { const p = one(pad(0, { id, n: 17, down: [k] })); assert.equal(p.on[n], true, `${id} ${n}`); assert.ok(label(p, n)); assert.equal(Object.keys(BTN).filter((q) => p.on[q]).length, 1); assert.deepEqual(p.raws, [k]); }
    const p = one(pad(0, { id, down: [0] })); assert.equal(p.family, fam); assert.equal(label(p, 'ok'), a); assert.equal(p.hit.ok, true);
  }
});
test('pads the browser does not know: PlayStation, Switch, Xbox and unknown ones in their raw order', () => {
  const sony = 'Wireless Controller (Vendor: 054c Product: 09cc)', nin = 'Pro Controller (Vendor: 057e Product: 2009)', ms = 'Xbox Wireless Controller (Vendor: 045e Product: 02fd)', old = 'Controller (Xbox One For Windows) (Vendor: 045e)', any = 'USB Gamepad (Vendor: 0079 Product: 0006)';
  for (const [n, k] of [['jump', 1], ['back', 2], ['use', 0], ['dance', 3], ['find', 4], ['run', 7], ['menu', 9]]) assert.equal(one(raw(0, sony, { down: [k] })).on[n], true, 'ps ' + n);
  for (const [n, k] of [['jump', 0], ['use', 2], ['run', 7], ['map', 8], ['menu', 9]]) assert.equal(one(raw(0, nin, { down: [k] })).on[n], true, 'switch ' + n);
  for (const [n, k] of [['jump', 0], ['use', 3], ['dance', 4], ['find', 6], ['photo', 7], ['map', 10], ['menu', 11]]) assert.equal(one(raw(0, ms, { n: 15, down: [k] })).on[n], true, 'xbox bluetooth ' + n);
  for (const [n, k] of [['use', 2], ['find', 4], ['map', 6], ['menu', 7]]) assert.equal(one(raw(0, old, { n: 10, down: [k], axes: [0, 0, 0, 0, 0] })).on[n], true, 'xbox usb ' + n);
  const p = one(raw(0, any, { n: 8, down: [7], axes: [0, 0] })); assert.equal(p.on.menu, true, 'an 8-button pad: the last one is start'); assert.equal(p.family, 'plain'); assert.equal(label(p, 'jump'), '1', 'numbers, not letters we would be guessing');
  assert.ok(one(raw(0, sony, { axes: [0, 0, 1, -1, -1, 0, 0, 0, 0, 3.28] })).cx > 0.9, 'right stick beside the triggers');
});
test('a D-pad reported as an axis, in all eight directions and at rest', () => {
  const seen = []; for (let k = 0; k < 8; k++) { const p = one(raw(0, 'Generic', { axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, -1 + k * 2 / 7] })); seen.push([p.nx, p.ny]); } assert.deepEqual(seen, [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]);
  for (const rest of [0, 1.2857, 3.28, -1.2857]) { const p = one(raw(0, 'Generic', { axes: [0, 0, 0, 0, 0, 0, 0, 0, 0, rest] })); assert.equal(p.nx, 0); assert.equal(p.ny, 0, String(rest)); }
  const q = one(raw(0, 'Generic', { axes: [0, 0, 0, 0, 0, 0, 0, -1] })); assert.equal(q.navigate(0.1), 'up'); assert.equal(q.hit.up, true);
});
test('triggers: a resting finger is not a press, and triggers that are axes start asleep', () => {
  const soft = pad(0); soft.buttons[7] = { pressed: true, value: 0.2 }; assert.equal(one(soft).on.run, false); soft.buttons[7] = { pressed: true, value: 0.6 }; assert.equal(one(soft).on.run, true);
  const id = 'Xbox Wireless Controller', ax = (v) => raw(0, id, { n: 15, axes: [0, 0, 0, -1, v, 0, 0, 0, 0, 3.28] }); assert.equal(one(ax(0)).on.run, false, 'reads 0 before it is first touched'); assert.equal(one(ax(-1)).on.run, false); assert.equal(one(ax(0.8), [ax(-1)]).on.run, true);
  const usb = (v) => raw(0, id, { n: 10, axes: [0, 0, v, 0, 0] }); assert.equal(one(usb(-0.9)).on.run, true); assert.equal(one(usb(0.9)).on.run, false);
});
test('a worn stick that rests off centre stops walking by itself, and still reaches full speed', () => {
  const inp = new Input(); const at = (x, sec) => { for (let t = 0; t < sec; t += 1 / 60) { pads = [pad(0, { axes: [x + Math.sin(t * 90) * 0.004, 0, 0, 0] })]; inp.poll(1 / 60); } return inp.pads.get('pad0').x; };
  assert.ok(at(0.3, 0.5) > 0); assert.equal(at(0.3, 4), 0, 'worn, not pushed'); assert.ok(Math.abs(at(1, 0.2) - 1) < 1e-6); assert.ok(at(-1, 0.2) < -0.99); assert.ok(at(0.6, 6) > 0.1, 'a real push held still is never mistaken for it');
});
test('four pads at once stay four children, and any of them can drop out', () => {
  const inp = new Input(), ids = ['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'DualSense Wireless Controller', 'Pro Controller (Vendor: 057e)', 'USB Gamepad'], four = (skip = -1) => ids.map((id, k) => (k === skip ? null : pad(k, { id, axes: [k % 2 ? 1 : -1, 0, 0, 0], down: k === 2 ? [0] : [] })));
  pads = four(); inp.poll(1 / 60); assert.equal(inp.pads.size, 4); assert.deepEqual([...inp.pads.values()].map((p) => Math.sign(p.x)), [-1, 1, -1, 1]); assert.deepEqual([...inp.pads.values()].map((p) => p.on.jump), [false, false, true, false]);
  pads = four(1); inp.poll(1 / 60); assert.deepEqual([...inp.pads.values()].map((p) => p.alive), [true, false, true, true]);
});
test('changed buttons: play follows them, menus never do, sticks can swap, and the camera can be faster or upside down', () => {
  const inp = new Input(); pads = [pad(0, { down: [3], axes: [0.9, 0, 0, 0.9] })]; inp.poll(1 / 60); const p = inp.pads.get('pad0'); const slow = p.cy; p.conf = { bind: { ...BTN, jump: 3, dance: 0 }, speed: 2, flip: true }; pads = [pad(0, { axes: [0.9, 0, 0, 0.9] })]; inp.poll(1 / 60); assert.ok(Math.abs(p.cy + slow * 2) < 1e-9);
  pads = [pad(0, { down: [3] })]; inp.poll(1 / 60); assert.equal(p.hit.jump, true); assert.equal(p.hit.dance, false); assert.equal(p.hit.ok, false); assert.equal(label(p, 'jump'), 'Y'); assert.equal(label(p, 'ok'), 'A'); p.conf.swap = true; pads = [pad(0, { axes: [0, 0, 1, 0] })]; inp.poll(1 / 60); assert.equal(p.x, 1); assert.equal(p.cx, 0);
});
test('rumble: whatever a pad can or cannot do, nothing breaks', async () => {
  const inp = new Input(), calls = [], go = (raw) => inp.rumble({ kind: 'pad', alive: true, raw }, 2, 0.5, 100); go({ vibrationActuator: { playEffect: (t, o) => { calls.push(o); return Promise.reject(new Error('no')); } } }); assert.equal(calls[0].strongMagnitude, 1, 'never above full'); go({ vibrationActuator: { playEffect() { throw new Error('no'); } } }); go({ vibrationActuator: null }); go({ hapticActuators: [{ pulse: (v) => { calls.push(v); } }] }); assert.equal(calls[1], 1); inp.rumble(inp.kb1); inp.rumble(null); inp.rumble({ kind: 'pad', alive: false, raw: {} }); await null;
});
test('keyboard: everything a controller can do has a key on both halves, and no key does two things', () => {
  const all = [...Object.values(KEYS.kb1), ...Object.values(KEYS.kb2)]; assert.equal(new Set(all).size, all.length); for (const n of Object.keys(BTN)) if (n !== 'lt') { assert.ok(KEYS.kb1[n] && KEYS.kb2[n], n); }
  for (const id of ['kb1', 'kb2']) for (const [n, code] of Object.entries(KEYS[id])) if (n in BTN) { const inp = new Input(); fire('keydown', { code }); inp.poll(1 / 60); assert.equal(inp[id].hit[n], true, `${id} ${n}`); assert.ok(label(inp[id], n)); fire('keyup', { code }); }
});
test('one person at the keyboard: arrows and Enter also work in menus, until a second child sits down', () => {
  const inp = new Input(), tap = (code) => { fire('keydown', { code }); fire('keyup', { code }); inp.poll(1 / 60); }; inp.kb1.seat = 0; tap('ArrowDown'); assert.equal(inp.kb1.ny, 1); assert.equal(inp.kb1.y, 0, 'but they do not walk for player one'); tap('Enter'); assert.equal(inp.kb1.hit.ok, true);
  inp.kb2.seat = 1; tap('ArrowDown'); assert.equal(inp.kb1.ny, 0); assert.equal(inp.kb2.ny, 1); tap('Enter'); assert.equal(inp.kb1.hit.ok, false); assert.equal(inp.kb2.hit.ok, true); inp.kb1.seat = -1; inp.poll(1 / 60); tap('Escape'); assert.equal(inp.kb2.hit.menu, true, 'Escape works for whoever is there');
});
test('mouse: only the first keyboard player has it, buttons act in play and not in menus, moving looks around', () => {
  const inp = new Input(), M = (type, o) => fire(type, { button: 0, buttons: 0, ...o }); inp.kb1.seat = 0; inp.kb2.seat = 1; inp.wantFree = false; inp.locked = true; M('mousedown', { button: 2 }); inp.poll(1 / 60); assert.equal(inp.kb1.on.jump, true); assert.equal(inp.kb1.viaMouse, true); assert.equal(inp.kb2.on.jump, false); inp.poll(1 / 60); assert.equal(inp.kb1.on.jump, true, 'held: glide');
  M('mouseup', { button: 2 }); M('mousemove', { movementX: 100, movementY: -20 }); fire('wheel', { deltaY: 120 }); inp.poll(1 / 60); assert.equal(inp.kb1.on.jump, false); assert.ok(inp.kb1.mx > 0 && inp.kb1.my < 0 && inp.kb1.wheel === 1); assert.equal(inp.kb2.mx, 0); inp.poll(1 / 60); assert.equal(inp.kb1.mx, 0, 'no drifting on'); fire('keydown', { code: 'KeyE' }); inp.poll(1 / 60); assert.equal(inp.kb1.viaMouse, false, 'pictures follow what was used last'); fire('keyup', { code: 'KeyE' });
  M('mousemove', { movementX: 5000 }); inp.poll(1 / 60); assert.ok(inp.kb1.mx < 0.5, 'a wild jump of the mouse is tamed'); inp.wantFree = true; M('mousedown', { button: 0 }); inp.poll(1 / 60); assert.equal(inp.kb1.on.use, false, 'a panel is open: the arrow clicks the panel'); M('mouseup'); inp.kb1.seat = -1; inp.wantFree = false; M('mousedown', { button: 0 }); inp.poll(1 / 60); assert.equal(inp.kb2.on.use, true, 'player two has the mouse when alone'); fire('blur', {}); inp.poll(1 / 60); assert.equal(inp.kb2.on.use, false, 'let go when the window is left');
  assert.deepEqual(Object.keys(MOUSE).sort(), ['Mouse0', 'Mouse1', 'Mouse2']); assert.equal(family('Xbox Wireless Controller'), 'xbox');
});
test('both Shift keys: Windows forgets one key-up, we do not', () => { const inp = new Input(); fire('keydown', { code: 'ShiftLeft' }); fire('keydown', { code: 'ShiftRight' }); fire('keyup', { code: 'ShiftRight', shiftKey: false }); inp.poll(1 / 60); inp.poll(1 / 60); assert.equal(inp.kb1.on.run, false); assert.equal(inp.kb2.on.run, false); });

test('a PC that will not catch the mouse: the very first drag looks around, and letting go stops it', () => {
  const inp = new Input(); inp.lock = () => { }; inp.kb1.seat = 0; inp.wantFree = false; const M = (type, o) => fire(type, { button: 0, ...o });
  M('mousemove', { movementX: 40 }); inp.poll(1 / 60); assert.equal(inp.kb1.mx, 0, 'just moving the arrow does nothing');
  M('mousedown'); M('mousemove', { movementX: 40 }); inp.poll(1 / 60); assert.ok(inp.kb1.mx > 0); assert.equal(inp.kb1.on.use, false, 'looking is not using');
  M('mouseup'); M('mousemove', { movementX: 40 }); inp.poll(1 / 60); assert.equal(inp.kb1.mx, 0);
  M('mousedown'); fire('blur', {}); M('mousemove', { movementX: 40 }); inp.poll(1 / 60); assert.equal(inp.kb1.mx, 0, 'let go when the window is left');
});
