// The settings panel, walked without a browser: tabs, rows, changing buttons, keeping them, and never locking anybody out.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const T = await import('../src/ui/settings.js'), { rng } = await import('../src/core/math.js'), { Governor } = await import('../src/core/governor.js'), { BTN, KEYS } = await import('../src/core/input.js'), { Sound } = await import('../src/core/audio.js');
const DT = 1 / 30, PAD = { pad: true }, KB1 = { half: 'kb1', mouse: true }, KB2 = { half: 'kb2' };
const box = (o = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
function panel(dev = PAD, slot = 1, s = T.defaultSettings()) {
  const m = T.newPanel(); let was = false;
  const frame = (o = {}) => { const down = !!o.ok, r = T.panelStep(m, { dt: DT, down, ...o, ok: down && !was }, s, slot, dev); was = down; return r; };
  const tap = (o) => { const r = frame(o); frame(); return r; };
  return { m, s, frame, tap, move: (...d) => d.forEach((nav) => tap({ nav })), press: () => tap({ ok: true }), hold: (sec) => { const out = []; for (let t = 0; t < sec; t += DT) { const r = frame({ ok: true }); if (r) out.push(r); } frame(); return out; }, to(tab, id) { m.tab = T.TABS.findIndex((q) => q.id === tab); m.sel = id; } };
}
const unique = (o) => new Set(Object.values(o)).size === Object.values(o).length;
/** nobody is locked out: every action has exactly one button, none is the menu's, and the two halves share nothing */
const sound = (s) => { for (const b of s.pads) { assert.deepEqual(Object.keys(b).sort(), Object.keys(T.defaultBind()).sort()); assert.ok(unique(b)); assert.ok(!Object.values(b).includes(BTN.menu)); } const all = [...Object.values(s.keys.kb1), ...Object.values(s.keys.kb2)]; assert.equal(new Set(all).size, all.length); assert.ok(all.every((c) => c && c !== 'Escape' && c !== 'Backspace')); };

test('every page: a picture and a word for everything, and every row can be reached with one stick', () => {
  for (const dev of [PAD, KB1, KB2]) for (const [k, tab] of T.TABS.entries()) {
    assert.ok(tab.icon && tab.text); const ids = T.pageRows(tab.id, dev).flat(); for (const q of ids) if (q.id !== 'tabs') assert.ok(q.icon && q.text, `${tab.id} ${q.id}`);
    const t = panel(dev), seen = new Set(['tabs']), todo = ['tabs']; while (todo.length) { const from = todo.pop(); for (const nav of ['up', 'down', 'left', 'right']) { t.m.tab = k; t.m.sel = from; t.tap({ nav }); if (t.m.tab === k && !seen.has(t.m.sel)) { seen.add(t.m.sel); todo.push(t.m.sel); } } }
    assert.deepEqual([...seen].sort(), ids.map((q) => q.id).sort(), tab.id);
  }
});
test('tabs: LB and RB from anywhere, or left and right on the tab row', () => {
  const t = panel(); assert.equal(t.tap({ next: true }), 'tab'); assert.equal(t.m.tab, 1); t.move('down'); t.tap({ next: true }); assert.equal(t.m.tab, 2); assert.equal(t.m.sel, 'tabs'); t.tap({ prev: true }); t.move('left', 'left'); assert.equal(t.m.tab, T.TABS.length - 1, 'round and round');
  assert.equal(t.tap({ no: true }), 'back'); assert.equal(t.tap({ menu: true }), 'close'); t.to('game', 'done'); assert.equal(t.press(), 'back');
});
test('levels step and stop, a press goes round, switches flip, the mouse picks a step', () => {
  const t = panel(); t.to('audio', 'music'); assert.deepEqual(t.tap({ nav: 'left' }), { id: 'music' }); t.move('left', 'left', 'left'); assert.equal(t.s.music, 0); t.press(); assert.equal(t.s.music, 1); for (let k = 0; k < 3; k++) t.press(); assert.equal(t.s.music, 0, 'and round');
  t.to('audio', 'mute'); t.press(); assert.equal(t.s.mute, true); assert.deepEqual(t.tap({ set: { id: 'nature', to: 3 } }), { id: 'nature' }); assert.equal(t.s.nature, 3); assert.equal(t.tap({ set: { id: 'nature', to: 9 } }), null);
  t.to('visuals', 'picture'); t.move('left'); assert.equal(t.s.picture, 3); t.move('right'); assert.equal(t.s.picture, 0); t.to('screen', 'full'); assert.equal(t.press(), 'full');
});
test('own things belong to that child, shared things to everyone', () => {
  const t = panel(PAD, 2); for (const id of ['calm', 'flip', 'hints', 'rumble', 'speed', 'far', 'swap']) { t.to(T.SETTINGS[id].tab, id); const was = [...t.s[id]]; t.press(); assert.notEqual(t.s[id][2], was[2], id); for (const k of [0, 1, 3]) assert.equal(t.s[id][k], was[k], id); }
  assert.ok(!T.pageRows('game', KB1).flat().some((q) => q.id === 'rumble'), 'a keyboard cannot rumble'); assert.ok(!T.pageRows('controls', KB1).flat().some((q) => q.id === 'swap'));
});
test('changing a controller button: press the new one, and the two trade places', () => {
  const t = panel(); t.to('controls', 'jump'); assert.equal(t.press(), 'listen'); assert.equal(t.frame({ no: true, menu: false, nav: 'down', raws: [] }), null, 'nothing else happens while listening');
  assert.equal(t.frame({ raws: [BTN.dance], ok: false }), 'swapped'); assert.equal(t.s.pads[1].jump, 3); assert.equal(t.s.pads[1].dance, 0); assert.equal(t.s.pads[0].jump, 0, 'only this child');
  t.press(); assert.equal(t.frame({ raws: [BTN.menu] }), 'cancel', 'the menu button cancels and is never given away'); t.press(); assert.equal(t.frame({ raws: [6] }), 'bound'); t.press(); assert.equal(t.frame({ raws: [6] }), 'same'); t.press(); assert.equal(t.frame({ raws: [16] }), null, 'the Xbox button is not ours');
  let out = null; for (let k = 0; k < 400 && !out; k++) out = t.frame(); assert.equal(out, 'cancel', 'it stops waiting by itself'); sound(t.s);
});
test('changing keys: swaps within a half and into an empty half, but never takes a key from a child who is playing', () => {
  const s = T.defaultSettings(); assert.equal(T.bindKey(s, 'kb1', 'jump', 'KeyE'), 'swapped'); assert.equal(s.keys.kb1.use, 'Space'); assert.equal(T.bindKey(s, 'kb1', 'jump', 'KeyL', true), 'taken'); assert.equal(s.keys.kb1.jump, 'KeyE');
  assert.equal(T.bindKey(s, 'kb1', 'jump', 'KeyL'), 'swapped'); assert.equal(s.keys.kb2.use, 'KeyE'); assert.equal(T.bindKey(s, 'kb1', 'run', 'KeyG'), 'bound'); for (const c of ['Escape', 'Backspace', 'F5', 'ControlLeft', 'AltLeft', 'MetaLeft', 'CapsLock', '']) assert.equal(T.bindKey(s, 'kb1', 'jump', c), 'no', c); sound(s);
  T.resetTab(s, 'controls', 0, KB1); assert.deepEqual(s.keys, T.defaultSettings().keys, 'swapped halves go back together');
  const t = panel({ ...KB1, otherPlaying: true }); t.to('controls', 'jump'); t.press(); assert.equal(t.frame({ raws: ['KeyL', 'ArrowUp'] }), null, 'the other child just playing'); assert.equal(t.frame({ raws: ['KeyG'] }), 'bound');
});
test('mouse buttons: an action keeps its key as well, and only things to do can go on the mouse', () => {
  const s = T.defaultSettings(); assert.equal(T.bindKey(s, 'kb1', 'photo', 'Mouse0'), 'swapped'); assert.equal(s.mouse.Mouse0, 'photo'); assert.equal(s.keys.kb1.photo, 'KeyT'); assert.equal(T.bindKey(s, 'kb1', 'use', 'Mouse2'), 'swapped'); assert.equal(T.bindKey(s, 'kb1', 'u', 'Mouse1'), 'no'); assert.equal(T.bindKey(s, 'kb1', 'use', 'Mouse3'), 'bound'); assert.ok(unique(s.mouse));
});
test('back to normal must be held, and only touches this page and this child', () => {
  const t = panel(PAD, 1); t.s.calm = [true, true, true, true]; t.s.music = 0; t.s.sunny = true; T.bindButton(t.s, 1, 'jump', 3); T.bindButton(t.s, 0, 'jump', 3); t.to('game', 'reset'); assert.equal(t.press(), null); assert.deepEqual(t.hold(1.2), ['reset']);
  assert.deepEqual(t.s.calm, [true, false, true, true]); assert.equal(t.s.sunny, false); assert.equal(t.s.music, 0); assert.equal(t.s.pads[1].jump, 3); t.to('controls', 'reset'); t.hold(1.2); assert.deepEqual(t.s.pads[1], T.defaultBind()); assert.equal(t.s.pads[0].jump, 3);
});
test('children mashing every button for a long time can never lose an action or the menu', () => {
  for (const seed of [1, 2, 3]) for (const dev of [PAD, KB1, { ...KB2, otherPlaying: true }]) {
    const t = panel(dev, 3), r = rng(seed), codes = [...Object.values(KEYS.kb1), ...Object.values(KEYS.kb2), 'KeyG', 'Enter', 'F5', 'Mouse0', 'Mouse2', 'Mouse4']; let down = false;
    for (let k = 0; k < 15000; k++) { if (r() < 0.2) down = !down; t.frame({ ok: down, nav: r() < 0.1 ? ['up', 'down', 'left', 'right'][Math.floor(r() * 4)] : null, next: r() < 0.01, raws: r() < 0.1 ? [dev.pad ? Math.floor(r() * 17) : codes[Math.floor(r() * codes.length)]] : [] }); }
    sound(t.s); assert.deepEqual(T.clean(JSON.parse(JSON.stringify(t.s))), { ...t.s, rev: 0 }, 'and it is all kept');
  }
});
test('settings survive a restart, take over the old comfort page, and shrug off nonsense', () => {
  const st = box(), s = T.defaultSettings(); s.music = 0; s.far[3] = 5; s.flash = false; T.bindKey(s, 'kb1', 'jump', 'KeyG'); T.bindButton(s, 2, 'jump', 5); T.saveSettings(st, s); assert.deepEqual(T.loadSettings(st), { ...s, rev: 0 });
  const old = T.loadSettings(box({ 'petalwick.comfort': '{"music":1,"sound":3,"rumble":[true,false,true,true],"calm":[false,true,false,false]}' })); assert.equal(old.music, 1); assert.equal(old.sound, 3); assert.deepEqual(old.rumble, [2, 0, 2, 2, 2]); assert.deepEqual(old.calm, [false, true, false, false, false]);
  const same = [...Object.values(KEYS.kb1)][0]; for (const bad of ['{', 'null', '7', '[]', '{"music":99,"rumble":"no","pads":[{"jump":9}],"keys":{"kb1":{"jump":"F5"}},"mouse":{"Mouse0":"fly"},"calm":[1,2]}', JSON.stringify({ pads: [Object.fromEntries(Object.keys(T.defaultBind()).map((k) => [k, 0]))], keys: { kb1: Object.fromEntries(Object.keys(T.defaultSettings().keys.kb1).map((k) => [k, same])) } })]) assert.deepEqual(T.loadSettings(box({ [T.SETTINGS_KEY]: bad })), T.defaultSettings(), bad.slice(0, 40));
  assert.deepEqual(T.loadSettings(null), T.defaultSettings()); T.saveSettings(null, s); assert.equal(T.clean({ music: 0, sound: 'x' }).music, 0, 'one bad piece does not lose the rest');
});
test('picture choices work with the governor: automatic is untouched, faster stays low, sharper stays high, both still react', () => {
  const run = (limits, ms, sec = 60) => { const g = { gpuMs: 0, scale: 1, density: 1, lodBias: 1 }, v = new Governor(g); v.limits(limits); let lo = 9, hi = 0; for (let t = 0; t < sec; t += 1 / 60) { v.update(1 / 60, '4'); g.gpuMs = typeof ms === 'function' ? ms(g) : ms; if (t > 1) { lo = Math.min(lo, g.scale); hi = Math.max(hi, g.scale); } } return { g, lo, hi }; };
  const auto = { ...T.PICTURE[0], flowers: 1 }; assert.equal(run(auto, 8).g.scale, 1); assert.equal(run(auto, 30).g.scale, 0.5); assert.ok(run(auto, 30).g.density < 0.5);
  assert.ok(run({ ...T.PICTURE[1], flowers: 1 }, 8).hi <= 0.75); assert.ok(run({ ...T.PICTURE[2], flowers: 1 }, 30).lo >= 0.85); assert.ok(run({ ...T.PICTURE[2], flowers: 1 }, 30).g.density < 0.5, 'sharper gives up flowers first'); assert.ok(run({ ...auto, flowers: 0.4 }, 8).g.density <= 0.4);
  const cost = (g) => 18 * g.scale * g.scale * (0.8 + 0.2 * g.density); assert.ok(cost(run(auto, cost).g) < 14.6, 'automatic settles under the 60 fps line');
});
test('loudness: every part is separate, quiet is silent, and it is remembered until the sound starts', () => {
  const s = new Sound(); s.mix({ master: 0, music: 1, sound: 1, nature: 0 }); assert.equal(s.musicOn, false); s.sample('music'); s.mix({ master: 1 }); assert.equal(s.musicOn, true); assert.equal(s.vol.nature, 0);
});
test('every picture choice leads to a real value, and calm 30 gives the governor twice the time', () => {
  for (const [id, list] of Object.entries({ edges: T.EDGES, detail: T.DETAIL, sparkles: T.SPARKLES, bright: T.BRIGHT, colour: T.COLOUR, pace: T.PACE, picture: T.PICTURE, flowers: T.FLOWERS, glow: T.GLOW })) for (let v = T.SETTINGS[id].min; v <= T.SETTINGS[id].max; v++) assert.notEqual(list[v], undefined, `${id} ${v}`);
  assert.equal(T.BRIGHT[T.SETTINGS.bright.def], 0, 'the normal picture is untouched'); assert.equal(T.DETAIL[T.SETTINGS.detail.def], 1);
  const settle = (pace, ms) => { const g = { gpuMs: 0, scale: 1, density: 1, lodBias: 1 }, v = new Governor(g); v.limits({ pace }); for (let t = 0; t < 30; t += 1 / pace) { v.update(1 / pace, '5'); g.gpuMs = ms * g.scale * g.scale; } return g.scale; };
  assert.ok(settle(60, 26) < 0.8); assert.ok(settle(30, 26) > 0.93, 'the same work fits at nearly full sharpness'); const g = { gpuMs: 0, scale: 1, density: 1, lodBias: 1 }, v = new Governor(g); v.limits({ detail: 1.6 }); v.update(0.016, '1'); assert.equal(g.lodBias, 1.6);
});
