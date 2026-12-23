// Controllers first. Every source (4 gamepads + 2 keyboard halves) becomes the same simple Pad object.
// Bluetooth pads drop out and come back: a player keeps their doll and any returning or new pad picks it up again.
export const BTN = { jump: 0, back: 1, use: 2, dance: 3, find: 4, photo: 5, lt: 6, run: 7, map: 8, menu: 9, up: 12, down: 13, left: 14, right: 15 };
const NAMES = Object.keys(BTN);
const KEYS = {
  kb1: { l: 'KeyA', r: 'KeyD', u: 'KeyW', d: 'KeyS', cl: 'KeyZ', cr: 'KeyX', jump: 'Space', use: 'KeyE', back: 'KeyQ', dance: 'KeyF', find: 'KeyR', photo: 'KeyT', run: 'ShiftLeft', menu: 'Escape', map: 'Tab' },
  kb2: { l: 'ArrowLeft', r: 'ArrowRight', u: 'ArrowUp', d: 'ArrowDown', cl: 'Comma', cr: 'Period', jump: 'Slash', use: 'KeyL', back: 'KeyK', dance: 'KeyP', find: 'KeyO', photo: 'KeyI', run: 'ShiftRight', menu: 'Backspace', map: 'Backslash' },
};
const DEAD = 0.2;

export class Pad {
  constructor(id, kind) { this.id = id; this.kind = kind; this.x = 0; this.y = 0; this.cx = 0; this.cy = 0; this.on = {}; this.hit = {}; this.held = {}; this.alive = true; this.family = 'xbox'; this.navT = 0; this.nav = null; for (const n of NAMES) { this.on[n] = false; this.hit[n] = false; this.held[n] = 0; } }
  press(n, v, dt) { this.hit[n] = v && !this.on[n]; this.on[n] = v; this.held[n] = v ? this.held[n] + dt : 0; }
  stick(ax, ay) { const m = Math.hypot(ax, ay); if (m < DEAD) return [0, 0]; const k = Math.min(1, (m - DEAD) / (0.95 - DEAD)), c = k * (0.35 + 0.65 * k) / m; return [ax * c, ay * c]; }
  /** menu direction with friendly auto-repeat: 'up' | 'down' | 'left' | 'right' | null */
  navigate(dt) {
    let d = null; if (this.on.up) d = 'up'; else if (this.on.down) d = 'down'; else if (this.on.left) d = 'left'; else if (this.on.right) d = 'right';
    else if (Math.hypot(this.x, this.y) > 0.55) d = Math.abs(this.x) > Math.abs(this.y) ? (this.x > 0 ? 'right' : 'left') : (this.y > 0 ? 'down' : 'up');
    if (d !== this.nav) { this.nav = d; this.navT = 0.38; return d; } if (!d) return null;
    this.navT -= dt; if (this.navT <= 0) { this.navT = 0.14; return d; } return null;
  }
  swallow() { for (const n of NAMES) this.hit[n] = false; }
}

/** which button names to draw. Xbox first: "Xbox Wireless Controller" contains Sony's plain "Wireless Controller" */
export const family = (id) => (/045e|xbox|xinput/i.test(id) ? 'xbox' : /057e|nintendo|joy-con|pro controller/i.test(id) ? 'switch' : /054c|dualsense|dualshock|playstation|wireless controller/i.test(id) ? 'ps' : 'xbox');

export class Input {
  constructor() {
    this.pads = new Map(); this.keys = new Set(); this.kb1 = new Pad('kb1', 'keys'); this.kb2 = new Pad('kb2', 'keys'); this.kb1.family = this.kb2.family = 'keys'; this.taps = new Set();
    addEventListener('keydown', (e) => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space|Tab|Slash|Backspace|Quote)/.test(e.code)) e.preventDefault(); if (!e.repeat) this.taps.add(e.code); this.keys.add(e.code); });
    addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
  }
  poll(dt) {
    const list = navigator.getGamepads ? navigator.getGamepads() : [], seen = new Set();
    for (const g of list) {
      if (!g || !g.connected || g.buttons.length < 4) continue; const id = 'pad' + g.index; seen.add(id); let p = this.pads.get(id); if (!p) this.pads.set(id, (p = new Pad(id, 'pad')));
      p.alive = true; p.raw = g; p.hw = g.id; p.family = family(g.id);
      const b = (k) => !!g.buttons[k] && (g.buttons[k].pressed || g.buttons[k].value > 0.4); for (const n of NAMES) p.press(n, b(BTN[n]), dt);
      const std = g.mapping === 'standard' || g.axes.length <= 4;[p.x, p.y] = p.stick(g.axes[0] || 0, g.axes[1] || 0);[p.cx, p.cy] = p.stick(g.axes[std ? 2 : 2] || 0, g.axes[std ? 3 : 5] || 0);
    }
    for (const [id, p] of this.pads) if (!seen.has(id) && p.alive) { p.alive = false; p.x = p.y = p.cx = p.cy = 0; for (const n of NAMES) p.press(n, false, dt); }
    for (const id of ['kb1', 'kb2']) { const m = KEYS[id], p = this[id], k = (c) => this.keys.has(c) || this.taps.has(c); let x = k(m.r) - k(m.l), y = k(m.d) - k(m.u); const l = Math.hypot(x, y) || 1; p.x = x / l; p.y = y / l; p.cx = k(m.cr) - k(m.cl); p.cy = 0; for (const n of NAMES) if (m[n]) p.press(n, k(m[n]), dt); }
    this.taps.clear();
  }
  all() { return [...this.pads.values(), this.kb1, this.kb2]; }
  rumble(p, strong = 0.4, weak = 0.6, ms = 120) { const a = p && p.raw && p.raw.vibrationActuator; if (a && a.playEffect) a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); }
}
const LABEL = { xbox: { jump: 'A', back: 'B', use: 'X', dance: 'Y', find: 'LB', photo: 'RB', run: 'RT', menu: '☰' }, ps: { jump: '✕', back: '○', use: '□', dance: '△', find: 'L1', photo: 'R1', run: 'R2', menu: '☰' }, switch: { jump: 'B', back: 'A', use: 'Y', dance: 'X', find: 'L', photo: 'R', run: 'ZR', menu: '+' } };
const KL = { kb1: { jump: 'Space', back: 'Q', use: 'E', dance: 'F', find: 'R', photo: 'T', run: 'Shift', menu: 'Esc' }, kb2: { jump: '/', back: 'K', use: 'L', dance: 'P', find: 'O', photo: 'I', run: 'Shift', menu: '⌫' } };
export const label = (p, n) => (p.kind === 'keys' ? KL[p.id][n] : LABEL[p.family][n]);
