// Controllers first. Every source (4 gamepads + 2 keyboard halves, one of them with the mouse) becomes the same simple Pad object.
// Bluetooth pads drop out and come back: a player keeps their doll and any returning or new pad picks it up again.
// Two kinds of button live on a Pad. PLAY buttons (jump, use, ...) can be changed in Settings > Controls.
// MENU buttons (ok, no, prev, ...) never change, so nobody can lock themselves out of a menu.
export const BTN = { jump: 0, back: 1, use: 2, dance: 3, find: 4, photo: 5, lt: 6, run: 7, map: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 };
const MENU = { ok: 0, no: 1, gear: 2, dice: 3, prev: 4, next: 5 };
const PLAY = Object.keys(BTN), MENUS = Object.keys(MENU), NAMES = [...PLAY, ...MENUS];
/** what each keyboard half does in play. up/right/left/down are the D-pad's jobs: wave, cheer, sit, hearts */
export const KEYS = {
  kb1: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', cl: 'KeyZ', cr: 'KeyX', jump: 'Space', use: 'KeyE', back: 'KeyQ', dance: 'KeyF', find: 'KeyR', photo: 'KeyT', run: 'ShiftLeft', map: 'Tab', up: 'Digit1', right: 'Digit2', left: 'Digit3', down: 'Digit4', menu: 'Escape' },
  kb2: { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', cl: 'Comma', cr: 'Period', jump: 'Slash', use: 'KeyL', back: 'KeyK', dance: 'KeyP', find: 'KeyO', photo: 'KeyI', run: 'ShiftRight', map: 'Backslash', up: 'Digit7', right: 'Digit8', left: 'Digit9', down: 'Digit0', menu: 'Backspace' },
};
/** what each keyboard half does in menus: fixed */
const MENU_KEYS = {
  kb1: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', ok: 'Space', no: 'KeyQ', gear: 'KeyE', dice: 'KeyF', prev: 'KeyR', next: 'KeyT' },
  kb2: { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', ok: 'Slash', no: 'KeyK', gear: 'KeyL', dice: 'KeyP', prev: 'KeyO', next: 'KeyI' },
};
/** mouse buttons, for whoever has the mouse: left, middle, right */
export const MOUSE = { Mouse0: 'use', Mouse1: 'dance', Mouse2: 'jump' };
const DEAD = 0.2, LOOK = 0.0024; // LOOK: radians the camera turns per pixel of mouse
const DRIFT = { most: 0.34, still: 0.02, after: 2.5 }; // a stick this far out that does not move for this long is worn, not pushed

export class Pad {
  constructor(id, kind) {
    Object.assign(this, { id, kind, x: 0, y: 0, cx: 0, cy: 0, mx: 0, my: 0, wheel: 0, nx: 0, ny: 0, on: {}, hit: {}, held: {}, alive: true, family: 'xbox', navT: 0, nav: null, seat: -1, conf: null, raws: [], mouse: false, viaMouse: false, rest: [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]] });
    for (const n of NAMES) { this.on[n] = false; this.hit[n] = false; this.held[n] = 0; }
  }
  press(n, v, dt) { this.hit[n] = v && !this.on[n]; this.on[n] = v; this.held[n] = v ? this.held[n] + dt : 0; }
  stick(ax, ay) { const m = Math.hypot(ax, ay); if (m < DEAD) return [0, 0]; const k = Math.min(1, (m - DEAD) / (0.95 - DEAD)), c = k * (0.35 + 0.65 * k) / m; return [ax * c, ay * c]; }
  /** learn where a worn stick rests, and measure from there. which: 0 left, 1 right */
  centre(which, ax, ay, dt) {
    const r = this.rest[which]; if (Math.abs(ax - r[2]) + Math.abs(ay - r[3]) > DRIFT.still) { r[2] = ax; r[3] = ay; r[4] = 0; } else r[4] += dt;
    if (r[4] > DRIFT.after && Math.hypot(ax, ay) < DRIFT.most) { r[0] = ax; r[1] = ay; }
    const k = 1 / (1 - Math.hypot(r[0], r[1])), x = (ax - r[0]) * k, y = (ay - r[1]) * k, m = Math.max(1, Math.hypot(x, y)); return [x / m, y / m];
  }
  /** menu direction with friendly auto-repeat: 'up' | 'down' | 'left' | 'right' | null. D-pad, stick, or the half's own move keys */
  navigate(dt) {
    let d = null; const { nx, ny } = this; if (ny || nx) d = ny ? (ny < 0 ? 'up' : 'down') : nx < 0 ? 'left' : 'right';
    else if (this.kind === 'pad' && Math.hypot(this.x, this.y) > 0.55) d = Math.abs(this.x) > Math.abs(this.y) ? (this.x > 0 ? 'right' : 'left') : (this.y > 0 ? 'down' : 'up');
    if (d !== this.nav) { this.nav = d; this.navT = 0.38; return d; } if (!d) return null;
    this.navT -= dt; if (this.navT <= 0) { this.navT = 0.14; return d; } return null;
  }
  swallow() { for (const n of NAMES) this.hit[n] = false; }
}

/** which button names to draw. Xbox first: "Xbox Wireless Controller" contains Sony's plain "Wireless Controller" */
export const family = (id) => (/045e|xbox|xinput/i.test(id) ? 'xbox' : /057e|nintendo|joy-con|pro controller/i.test(id) ? 'switch' : /054c|dualsense|dualshock|playstation|wireless controller/i.test(id) ? 'ps' : 'xbox');
const KNOWN = (id) => /045e|xbox|xinput|057e|nintendo|joy-con|pro controller|054c|dualsense|dualshock|playstation|wireless controller/i.test(id);

// ---------------------------------------------------------------- pads the browser does not know
// A browser that knows a pad reports it in the "standard" order. For the others we read the raw order those makers use.
// btn: where standard button k really is. look: axes of the right stick. trig: axes of the triggers [left, right].
const same = Array.from({ length: 17 }, (_, k) => k), order = (o) => same.map((k) => (k in o ? o[k] : k > 11 ? -1 : k));
const RAW = {
  ps: () => ({ btn: order({ 0: 1, 1: 2, 2: 0 }), look: [2, 5] }),
  switch: () => ({ btn: order({}), look: [2, 3] }),
  xbox: (g) => (g.buttons.length > 11 ? { btn: order({ 2: 3, 3: 4, 4: 6, 5: 7, 6: -1, 7: -1, 8: 10, 9: 11, 10: 13, 11: 14 }), look: [2, 5], trig: [3, 4] } : { btn: order({ 6: -1, 7: -1, 8: 6, 9: 7, 10: 8, 11: 9 }), look: [3, 4], trig: [2, 5] }),
  plain: (g) => ({ btn: g.buttons.length > 15 ? same : order(g.buttons.length <= 8 ? { 6: -1, 7: -1, 8: 6, 9: 7 } : {}), look: g.axes.length > 5 ? [2, 5] : [2, 3] }), // an 8-button pad keeps select and start last
};
const HAT = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]]; // a D-pad reported as one axis: -1 is up, then clockwise in steps of 2/7
const hat = (v) => { const k = (v + 1) * 3.5, n = Math.round(k); return Math.abs(k - n) < 0.2 && n >= 0 && n < 8 ? HAT[n] : [0, 0]; };
const axis = (g, k) => { const v = g.axes[k]; return Number.isFinite(v) ? v : 0; };

/** any gamepad -> the 16 standard buttons and four stick axes */
function read(g, p) {
  const std = g.mapping === 'standard', fam = std || KNOWN(g.id) ? family(g.id) : 'plain', L = std ? null : RAW[fam](g), was = p.was || [], down = (k) => { const b = k >= 0 && g.buttons[k]; return !!b && (b.pressed || b.value > 0.4); };
  p.family = fam; const on = same.slice(0, 16).map((k) => down(L ? L.btn[k] : k));
  if (std) { for (const k of [6, 7]) { const b = g.buttons[k]; if (b && b.value > 0 && b.value < 1) on[k] = b.value > (was[k] ? 0.25 : 0.45); } return { on, ax: [0, 1, 2, 3].map((k) => axis(g, k)) }; } // a finger resting on a trigger is not a press
  if (L.trig && g.axes.length > 5) L.trig.forEach((a, k) => { const v = axis(g, a); p.woke = p.woke || {}; if (v < -0.5) p.woke[a] = true; if (p.woke[a] && v > (was[6 + k] ? -0.5 : -0.1)) on[6 + k] = true; }); // rests at -1, but reads 0 until first touched
  else if (L.trig && fam === 'xbox') { const v = axis(g, 2); if (v > 0.4) on[6] = true; if (v < -0.4) on[7] = true; } // both triggers share one axis
  const [hx, hy] = g.axes.length > 9 ? hat(axis(g, 9)) : g.axes.length > 7 ? [axis(g, 6), axis(g, 7)] : [0, 0]; // a D-pad as axes
  if (hy < -0.5) on[12] = true; if (hy > 0.5) on[13] = true; if (hx < -0.5) on[14] = true; if (hx > 0.5) on[15] = true;
  return { on, ax: [axis(g, 0), axis(g, 1), axis(g, L.look[0]), axis(g, L.look[1])] };
}

export class Input {
  constructor() {
    this.pads = new Map(); this.keys = new Set(); this.kb1 = new Pad('kb1', 'keys'); this.kb2 = new Pad('kb2', 'keys'); this.kb1.family = this.kb2.family = 'keys'; this.taps = new Set();
    this.move = [0, 0]; this.wheel = 0; this.locked = false; this.wantFree = true; this.noLock = false;
    const release = () => { this.drag = false; this.keys.clear(); this.move = [0, 0]; };
    addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return; if (!/^F\d/.test(e.code)) e.preventDefault(); // F-keys still belong to the browser
      if (!e.repeat) this.taps.add(e.code); this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (e.shiftKey === false) { this.keys.delete('ShiftLeft'); this.keys.delete('ShiftRight'); } }); // Windows forgets one key-up when both Shifts are down
    addEventListener('blur', release);
    // ---- the mouse. A click on the game catches it for looking around; Escape or opening a panel lets it go
    addEventListener('mousedown', (e) => {
      if (e.target?.closest?.('.card,.hot')) return; if (e.button) e.preventDefault(); // no scroll wheel mode, no page back
      if (this.owner() && !this.locked && !this.noLock && !this.wantFree && e.button === 0) { this.drag = true; this.lock(); return; } // drag: if the PC will not catch the mouse, this very press already looks around
      this.keys.add('Mouse' + e.button); this.taps.add('Mouse' + e.button);
    });
    addEventListener('mouseup', (e) => { if (e.button === 0) this.drag = false; this.keys.delete('Mouse' + e.button); if (e.button > 2) e.preventDefault(); });
    addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('mousemove', (e) => { if (!this.locked && !this.drag && ![0, 1, 2].some((b) => this.keys.has('Mouse' + b))) return; const c = (v) => Math.max(-150, Math.min(150, v || 0)); this.move[0] += c(e.movementX); this.move[1] += c(e.movementY); });
    addEventListener('wheel', (e) => { if (!e.target?.closest?.('.card')) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    const D = globalThis.document; if (!D?.addEventListener) return;
    D.addEventListener('visibilitychange', release);
    D.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = !!D.pointerLockElement; if (was && !this.locked && !this.wantFree) { release(); if (D.hasFocus()) this.taps.add('Escape'); } }); // the browser keeps Escape for itself: pass it on, so it opens the menu
    globalThis.navigator?.keyboard?.getLayoutMap?.().then((m) => { this.kb1.layout = this.kb2.layout = m; }).catch(() => { }); // what is printed on this keyboard
  }
  /** who has the mouse: the first keyboard player */
  owner() { return this.kb1.seat >= 0 ? this.kb1 : this.kb2.seat >= 0 ? this.kb2 : null; }
  /** no lock on this PC (or three clicks refused): holding a button and dragging still looks around */
  lock(again = false) { const no = (e) => { if (again) return; this.fails = (this.fails || 0) + 1; if (this.fails > 2 || /WrongDocument|NotSupported/.test(e?.name)) this.noLock = true; }; this.caught = true; try { Promise.resolve(document.getElementById('view').requestPointerLock()).then(() => { this.fails = 0; }, no); } catch (e) { no(e); } }
  /** called every frame: does the mouse's owner need the arrow (a panel is open, or nobody has the mouse)? */
  free(yes) {
    if (yes === this.wantFree) return; this.wantFree = yes; this.drag = false; this.keys.delete('Mouse0'); this.keys.delete('Mouse1'); this.keys.delete('Mouse2');
    if (yes) { if (this.locked) document.exitPointerLock(); } else if (this.caught && !this.locked && !this.noLock) this.lock(true);
  }
  poll(dt) {
    const list = navigator.getGamepads ? navigator.getGamepads() : [], seen = new Set();
    for (const g of list) {
      if (!g || !g.connected || g.buttons.length < 4) continue; const id = 'pad' + g.index; seen.add(id); let p = this.pads.get(id); if (!p) this.pads.set(id, (p = new Pad(id, 'pad')));
      if (p.hw !== g.id || !p.alive) p.rest = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; p.alive = true; p.raw = g; p.hw = g.id;
      const { on, ax } = read(g, p), C = p.conf || {}, was = p.was || []; p.raws = []; on.forEach((v, k) => { if (v && !was[k]) p.raws.push(k); }); p.was = on;
      for (const n of PLAY) p.press(n, on[C.bind?.[n] ?? BTN[n]], dt); for (const n of MENUS) p.press(n, on[MENU[n]], dt);
      p.nx = on[15] - on[14]; p.ny = on[13] - on[12];
      const a = p.stick(...p.centre(0, ax[0], ax[1], dt)), b = p.stick(...p.centre(1, ax[2], ax[3], dt)), [m, c] = C.swap ? [b, a] : [a, b], v = C.speed || 1;
      [p.x, p.y] = m; p.cx = c[0] * v; p.cy = c[1] * v * (C.flip ? -1 : 1);
    }
    for (const [id, p] of this.pads) if (!seen.has(id) && p.alive) { p.alive = false; p.x = p.y = p.cx = p.cy = p.nx = p.ny = 0; p.was = p.raws = []; for (const n of NAMES) p.press(n, false, dt); }
    const own = this.owner(), alone = this.kb2.seat < 0, k = (c) => this.keys.has(c) || this.taps.has(c);
    for (const id of ['kb1', 'kb2']) {
      const p = this[id], C = p.conf || {}, m = C.keys || KEYS[id], q = MENU_KEYS[id], big = MENU_KEYS.kb2, one = id === 'kb1', M = C.mouse || MOUSE; p.mouse = p === own; let byMouse = false;
      let x = k(m.r) - k(m.l), y = k(m.d) - k(m.u); const l = Math.hypot(x, y) || 1; p.x = x / l; p.y = y / l;
      const v = C.speed || 1, f = C.flip ? -1 : 1; p.cx = (k(m.cr) - k(m.cl)) * v; p.cy = 0; p.mx = p.my = p.wheel = 0;
      if (p.mouse) { p.mx = this.move[0] * LOOK * v; p.my = this.move[1] * LOOK * v * f; p.wheel = this.wheel; }
      for (const n of PLAY) {
        if (!m[n]) continue; let on = k(m[n]); if (p.mouse && !this.wantFree) for (const c in M) if (M[c] === n && k(c)) on = byMouse = true;
        if (n === 'menu' && !one && this.kb1.seat < 0 && p.seat >= 0) on ||= k('Escape'); p.press(n, on, dt); // Escape works for whoever is alone at the keyboard
      }
      const extra = one && alone; // one person at the keyboard may use the arrows and Enter in menus too
      for (const n of MENUS) p.press(n, k(q[n]) || (n === 'ok' && (one ? alone : p.seat >= 0) && (k('Enter') || k('NumpadEnter'))), dt);
      const go = (n) => k(q[n]) || (extra && k(big[n])); p.nx = go('r') - go('l'); p.ny = go('d') - go('u');
      p.raws = [...this.taps].filter((c) => p.mouse || !c.startsWith('Mouse')); if (byMouse) p.viaMouse = true; else if (Object.values(m).some((c) => this.taps.has(c))) p.viaMouse = false;
    }
    this.taps.clear(); this.move = [0, 0]; this.wheel = 0;
  }
  all() { return [...this.pads.values(), this.kb1, this.kb2]; }
  /** not every pad can rumble, and older ones do it another way. None of them may ever stop the game */
  rumble(p, strong = 0.4, weak = 0.6, ms = 120) {
    const g = p && p.kind === 'pad' && p.alive && p.raw, a = g && g.vibrationActuator, c = (v) => Math.max(0, Math.min(1, v)); if (!g) return;
    try {
      if (a && a.playEffect) Promise.resolve(a.playEffect('dual-rumble', { duration: ms, strongMagnitude: c(strong), weakMagnitude: c(weak) })).catch(() => { });
      else { const h = (g.hapticActuators && g.hapticActuators[0]) || a; if (h && h.pulse) Promise.resolve(h.pulse(c(Math.max(strong, weak)), ms)).catch(() => { }); }
    } catch { /* this pad cannot */ }
  }
}

// ---------------------------------------------------------------- what is printed on the buttons
const ARROWS = { 12: '↑', 13: '↓', 14: '←', 15: '→' };
const PRINT = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', '⧉', '☰', 'LS', 'RS'], ps: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', '⧉', '☰', 'L3', 'R3'],
  switch: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+', 'LS', 'RS'], plain: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], // unknown pads: their buttons are usually numbered
};
const KEYCAP = { Space: 'Space', Escape: 'Esc', Backspace: '⌫', Tab: 'Tab', Enter: '⏎', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Semicolon: ';', Quote: '’', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`', IntlBackslash: '\\', Insert: 'Ins', Delete: 'Del', Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: '+', NumpadSubtract: '-', NumpadMultiply: '*', NumpadDivide: '/', NumpadDecimal: '.' };
/** the name on a key, on this keyboard if the browser can tell us */
export const keyName = (code, layout) => { const t = /^(Key|Digit|Semicolon|Quote|Bracket|Comma|Period|Slash|Minus|Equal|Backslash)/.test(code) && layout?.get?.(code); return t ? t.toUpperCase() : KEYCAP[code] || code.replace(/^(Key|Digit|Numpad)/, ''); };
/** the standard button number behind an action on this pad */
export const buttonOf = (p, n) => MENU[n] ?? p.conf?.bind?.[n] ?? BTN[n];
export const keyOf = (p, n) => (n in MENU ? MENU_KEYS[p.id][n] : (p.conf?.keys || KEYS[p.id])[n]);
/** the mouse button for an action, for whoever has the mouse, or null */
export const mouseOf = (p, n) => { if (!p.mouse) return null; const M = p.conf?.mouse || MOUSE; return Object.keys(M).find((c) => M[c] === n) || null; };
export const buttonName = (p, k) => (k > 11 ? ARROWS[k] : PRINT[p.family]?.[k]) || String(k + 1);
export const label = (p, n) => (p.kind === 'keys' ? keyName(keyOf(p, n), p.layout) : buttonName(p, buttonOf(p, n)));
/** changes whenever the pictures of this pad's buttons would change */
export const lookOf = (p) => `${p.id}${p.family}${p.viaMouse ? 'm' : ''}${p.mouse ? 'M' : ''}${p.conf?.rev || 0}${p.layout ? 'l' : ''}`;
