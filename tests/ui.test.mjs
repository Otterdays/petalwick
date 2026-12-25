// The UI's decisions, walked without a browser: menus, holds, celebrations, places, and pictures.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.addEventListener ??= () => { };
const L = await import('../src/ui/logic.js'), I = await import('../src/ui/icons.js'), B = await import('../src/brand.js'), { Pad } = await import('../src/core/input.js'), { rng } = await import('../src/core/math.js');

const DT = 1 / 30;
/** drive one child's pause menu: frame() is one tick with the given buttons */
function menu(opts = {}) {
  const m = L.newMenu(); let was = false;
  const frame = ({ nav = null, down = false, back = false, menu = false } = {}) => { const hit = down && !was; was = down; return L.menuStep(m, { dt: DT, nav, hit, down, back, menu }, opts); };
  const tap = (o) => { const a = frame(o); frame(); return a; };
  const hold = (sec) => { const out = []; for (let t = 0; t < sec; t += DT) { const a = frame({ down: true }); if (a) out.push(a); } frame(); return out; };
  return { m, frame, tap, hold, move: (...d) => d.forEach((nav) => tap({ nav })), press: () => tap({ down: true }) };
}
const ids = (rows) => rows.flat().map((q) => q.id);

test('pause menu: every tile is reachable by one direction alone, and up/down move by row', () => {
  for (const allAwake of [false, true]) {
    const rows = L.menuRows('main', { allAwake }); for (const dir of ['left', 'right']) { const seen = new Set(); let id = 'play'; for (let k = 0; k < ids(rows).length; k++) seen.add((id = L.gridMove(rows, id, dir))); assert.equal(seen.size, ids(rows).length); }
    assert.equal(L.gridMove(rows, 'play', 'down'), 'map'); assert.equal(L.gridMove(rows, 'map', 'up'), 'play'); assert.equal(L.gridMove(rows, 'dress', 'down'), 'leave'); assert.equal(L.gridMove(rows, 'settings', 'down'), 'quit');
    for (const page of ['main', 'quit', 'dream']) for (const q of L.menuRows(page, { allAwake }).flat()) assert.ok(q.icon && q.text, `${page} ${q.id} has a picture and a word`);
  }
});
test('pause menu: keep playing, back and the menu button all close; the other tiles say what to do', () => {
  assert.equal(menu().press(), 'close'); assert.equal(menu().tap({ back: true }), 'close'); assert.equal(menu().tap({ menu: true }), 'close');
  for (const [path, want] of [[['down', 'left'], 'dress'], [['down'], 'map'], [['down', 'right'], 'settings']]) { const t = menu(); t.move(...path); assert.equal(t.press(), want); }
});
test('pause menu: saying goodbye must be held', () => {
  const t = menu(); t.move('down', 'down'); assert.equal(t.m.sel, 'leave'); assert.equal(t.press(), null); assert.deepEqual(t.hold(0.8), []); assert.deepEqual(t.hold(1.5), ['leave']);
});
test('pause menu: closing the game is held twice, with Stay chosen in between', () => {
  const t = menu(); t.move('down', 'down', 'right'); assert.equal(t.m.sel, 'quit'); assert.deepEqual(t.hold(4), ['page'], 'one long hold only asks'); assert.equal(t.m.page, 'quit'); assert.equal(t.m.sel, 'stay');
  assert.equal(t.press(), 'page'); assert.equal(t.m.page, 'main'); assert.equal(t.m.sel, 'quit');
  t.hold(1.4); t.move('right'); assert.equal(t.m.sel, 'doquit'); assert.equal(t.press(), null); assert.deepEqual(t.hold(1.2), []); assert.deepEqual(t.hold(1.8), ['doquit']);
  const u = menu(); u.move('down', 'down', 'right'); u.hold(1.4); assert.equal(u.tap({ back: true }), 'page'); assert.equal(u.m.page, 'main');
});
test('pause menu: a button still held from before never counts', () => {
  const m = L.newMenu(); m.sel = 'leave'; for (let k = 0; k < 90; k++) assert.equal(L.menuStep(m, { dt: DT, down: true, hit: false }, {}), null);
});
test('pause menu: a child mashing can never leave, close or put the island to sleep', () => {
  for (const seed of [1, 2, 3, 4]) {
    const t = menu({ allAwake: true }), r = rng(seed); let down = false, bad = 0;
    for (let k = 0; k < 40000; k++) { if (r() < (down ? 0.2 : 0.15)) down = !down; const nav = r() < 0.05 ? ['up', 'down', 'left', 'right'][Math.floor(r() * 4)] : null, a = t.frame({ nav, down }); if (a === 'leave' || a === 'doquit' || a === 'dodream') bad++; if (a === 'close' || a === 'dress' || a === 'map') Object.assign(t.m, L.newMenu()); }
    assert.equal(bad, 0);
  }
});
test('title: closing takes two separate holds, and tapping never does it', () => {
  const q = new L.TitleQuit(); const run = (down, sec) => { let n = 0; for (let t = 0; t < sec; t += DT) n += q.step(DT, down); return n; };
  assert.equal(run(true, 10), 0, 'held since the title appeared'); run(false, 0.1);
  for (let k = 0; k < 40; k++) { assert.equal(run(true, 0.3), 0); run(false, 0.1); }
  assert.equal(run(true, 2), 0); assert.ok(q.sure > 0); run(false, 0.2); assert.equal(run(true, 2), 1);
  q.reset(); run(false, 0.1); run(true, 2); run(false, 9); assert.equal(q.sure, 0, 'the question goes away by itself');
});
test('celebrations take turns, and wait while every child has a panel open', () => {
  const t = new L.Toasts(1, 0.2); t.push('a'); t.push('b'); assert.equal(t.step(DT, true), null); assert.equal(t.step(DT), 'a'); const seen = ['a'];
  for (let k = 0; k < 120; k++) { const c = t.step(DT); if (c && c !== seen.at(-1)) seen.push(c); } assert.deepEqual(seen, ['a', 'b']); assert.equal(t.step(DT), null);
});
test('places: every named place can be found, and the Cloud Garden only from up there', () => {
  const keys = new Set(L.PLACE_SPOTS.map((s) => s.key)); assert.deepEqual(Object.keys(B.PLACES).filter((k) => !keys.has(k)), []);
  for (const s of L.PLACE_SPOTS) { assert.ok(L.placeAt(s.x, s.y ?? 3, s.z), s.key); assert.ok(s.name && s.icon); }
  const cloud = L.PLACE_SPOTS.find((s) => s.key === 'cloudgarden'); assert.equal(L.placeAt(cloud.x, 2, cloud.z), null); const tea = L.PLACE_SPOTS.find((s) => s.key === 'teaparty'); assert.equal(L.placeAt(tea.x + tea.r * 1.2, 3, tea.z), null); assert.equal(L.placeAt(tea.x + tea.r * 1.2, 3, tea.z, tea), tea, 'no flicker at the edge');
});
test('dress-up: locked things show as presents and are stepped over', () => {
  const locked = (kind, id) => !B.GIFTS.some((g) => g[0] === kind && g[1] === id), outfit = L.DRESS_ROWS.find((r) => r.key === 'outfit');
  assert.equal(L.dressOptions(outfit, locked).filter((o) => o.locked).length, 2); let v = 'twirl'; for (let k = 0; k < 12; k++) { v = L.stepOption(outfit, v, 1, locked); assert.ok(locked('outfit', v)); }
  assert.equal(L.stepOption(outfit, 'twirl', -1, locked), B.OUTFITS.filter((o) => locked('outfit', o.id)).at(-1).id, 'left from the first wraps to the last unwrapped one'); assert.equal(L.GO_ROW, L.DRESS_ROWS.length); assert.equal(L.DRESS_ROWS[7].key, 'wings', 'the camera and wings rely on this order'); assert.equal(L.DRESS_ROWS[4].key, 'outfit');
});
test('every wardrobe choice has a picture, and every button prompt shows the controller in hand', () => {
  for (const h of B.HAIRSTYLES) assert.match(I.hairIcon(h.id, '#000', '#fff'), /^<svg/);
  for (const o of B.OUTFITS) assert.match(I.outfitIcon(o.id, '#000', '#fff'), /^<svg/);
  for (const e of B.EXTRAS) assert.match(I.extraIcon(e.id), /^<svg/);
  for (const w of B.WINGS) assert.match(I.wingIcon(w.id), /^<svg/);
  const ring = 'stroke-dasharray="4 6"'; // the stand-in picture: nothing real should fall back to it
  for (const row of L.DRESS_ROWS.slice(8)) for (const o of row.list) if (o.id !== 'none' && row.key !== 'style') assert.ok(!I.choiceIcon(row.key, o.id, '#fff', '#000').includes(ring), `${row.key} ${o.id}`);
  for (const h of B.HAIRSTYLES) assert.ok(!I.hairIcon(h.id, '#000', '#fff').includes(ring), h.id); for (const o of B.OUTFITS) assert.ok(!I.outfitIcon(o.id, '#000', '#fff').includes(ring), o.id);
  for (const e of B.EXTRAS) assert.ok(e.id === 'none' || !I.extraIcon(e.id).includes(ring), e.id);
  assert.match(I.hairIcon('nope', '#000', '#fff'), /^<svg/); assert.match(I.extraIcon('nope'), /^<svg/); assert.match(I.choiceIcon('nope', 'x', '#fff', '#000'), /^<svg/);
  const pad = new Pad('pad0', 'pad'); for (const [family, letter] of [['xbox', 'A'], ['ps', '✕'], ['switch', 'B']]) { pad.family = family; const h = I.keyHTML(pad, 'jump'); assert.ok(h.includes('at-s') && h.includes(`<b>${letter}</b>`), family); }
  assert.ok(I.keyHTML(pad, 'back').includes('at-e')); assert.ok(I.keyHTML(pad, 'use').includes('at-w')); assert.ok(I.keyHTML(pad, 'dance').includes('at-n')); assert.ok(I.keyHTML(pad, 'find').includes('cap top'));
  assert.ok(I.keyHTML(new Pad('kb1', 'keys'), 'jump').includes('Space'));
});
test('dress-up: every row is in one tab, everything fits without scrolling, and one direction reaches it all', () => {
  assert.deepEqual(L.DRESS_TABS.flatMap((t) => t.rows).sort((a, b) => a - b), Array.from({ length: L.GO_ROW + 1 }, (_, k) => k));
  for (const t of L.DRESS_TABS) assert.ok(t.icon && t.rows.length <= L.FIT.rail, t.id);
  for (const r of L.DRESS_ROWS) assert.ok((r.list ?? r.colors).length <= (r.list ? L.FIT.list : L.FIT.colors), `${r.key} has more than fit: give it pages, or a second row`);
  for (const dir of [1, -1]) { let row = 4; const seen = new Set(); for (let k = 0; k <= L.GO_ROW; k++) seen.add((row = L.stepRow(row, dir))); assert.equal(seen.size, L.GO_ROW + 1); }
  let row = L.LOOKS_ROW; for (let k = 0; k < L.DRESS_TABS.length; k++) { assert.equal(L.tabOf(row), k); row = L.stepTab(row, 1); } assert.equal(row, L.LOOKS_ROW);
});
test('dress-up: ready-made looks change clothes only, use nothing still wrapped, and show as chosen', () => {
  const locked = (kind, id) => B.GIFTS.some((g) => g[0] === kind && g[1] === id), row = L.DRESS_ROWS[L.LOOKS_ROW], me = { skin: 3, hair: 'afro', hairCol: 2, eye: 1, outfit: 'twirl', fabric: 0, extra: 'bow', wings: 'petal', specs: 'round', aid: 'sky' };
  assert.equal(L.chosen(row, me), null); assert.equal(L.stepOption(row, null, 1, () => true), B.STYLES[0].id); assert.equal(L.stepOption(row, null, -1, () => true), B.STYLES.at(-1).id);
  const lists = { outfit: B.OUTFITS, extra: B.EXTRAS, shoes: B.SHOES, print: B.PRINTS, neck: B.NECKS };
  for (const s of B.STYLES) {
    for (const [k, v] of Object.entries(s.look)) { assert.ok(!locked(k, v), `${s.id}: ${k} ${v} is a gift`); assert.ok(k === 'fabric' ? B.FABRIC[v] : lists[k].some((q) => q.id === v), `${s.id}: ${k} ${v}`); }
    const q = L.dressed(me, 'style', s.id); assert.equal(L.chosen(row, q), s.id); for (const k of ['skin', 'hair', 'hairCol', 'eye', 'wings', 'specs', 'aid']) assert.equal(q[k], me[k]); assert.match(I.styleIcon(s.look, '#000', '#fff'), /^<svg/);
  }
});
test('dress-up: a surprise keeps who the child is, and never wears what is still wrapped', () => {
  let n = 0; const me = { skin: 7, height: 0.93, aid: 'rose', outfit: 'twirl' }, q = L.surprise(me, () => ({ skin: 1, height: 1, aid: 'none', outfit: n++ ? 'rain' : 'gown', fabric: 1, extra: 'bow', wings: 'fairy' }), (k, id) => id !== 'gown');
  assert.deepEqual([q.skin, q.height, q.aid, q.outfit], [7, 0.93, 'rose', 'rain']);
});
