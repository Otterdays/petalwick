// Settings: what can be chosen, how it is kept, and what every press in the panel does. No DOM, so tests can walk it.
// Kept in this browser on this PC only, never in the island's save, so nothing here can harm a child's island.
import { BTN, KEYS, MOUSE } from '../core/input.js';
import { PLAYERS } from '../brand.js';
import { Hold, gridMove } from './logic.js';

export const TABS = [{ id: 'visuals', icon: '🎨', text: 'Picture' }, { id: 'screen', icon: '📺', text: 'Screen' }, { id: 'audio', icon: '🔊', text: 'Audio' }, { id: 'game', icon: '🧸', text: 'Game' }, { id: 'controls', icon: '🎮', text: 'Controls' }];
// kind: level (min..max, drawn as steps) | switch | pick (one of a few words). own: each child has their own; the rest are shared by the whole screen.
const row = (tab, kind, icon, text, def, more = {}) => ({ tab, kind, icon, text, def, ...more });
export const SETTINGS = {
  picture: row('visuals', 'pick', '🖼️', 'Picture', 0, { min: 0, max: 3, words: ['Auto', 'Faster', 'Sharper', 'Finest'] }),
  edges: row('visuals', 'pick', '🫧', 'Smooth edges', 1, { min: 0, max: 2, words: ['Off', 'Smooth', 'Silky'] }),
  detail: row('visuals', 'level', '🏰', 'Detail far away', 3, { min: 1, max: 4 }),
  flowers: row('visuals', 'level', '🌼', 'Flowers', 3, { min: 1, max: 3 }),
  sparkles: row('visuals', 'level', '🎇', 'Sparkles', 3, { min: 1, max: 3 }),
  glow: row('visuals', 'level', '✨', 'Glow', 2, { min: 0, max: 3 }),
  full: row('screen', 'switch', '🖥️', 'Full screen', null, { live: true }), // the window knows; nothing to keep
  bright: row('screen', 'level', '🔆', 'Brightness', 3, { min: 1, max: 5 }),
  colour: row('screen', 'level', '🌈', 'Colours', 2, { min: 1, max: 3 }),
  big: row('screen', 'level', '🔠', 'Word size', 1, { min: 1, max: 3 }),
  pace: row('screen', 'pick', '🎞️', 'Movement', 0, { min: 0, max: 1, words: ['Smooth 60', 'Calm 30'] }),
  flash: row('screen', 'switch', '📸', 'Bright flashes', true),
  meter: row('screen', 'switch', '⏱️', 'Show speed', false),
  master: row('audio', 'level', '🔊', 'Everything', 2, { min: 0, max: 3 }),
  music: row('audio', 'level', '🎵', 'Music', 2, { min: 0, max: 3 }),
  sound: row('audio', 'level', '🔔', 'Sounds', 2, { min: 0, max: 3 }),
  nature: row('audio', 'level', '🐦', 'Birds and crickets', 2, { min: 0, max: 3 }),
  mute: row('audio', 'switch', '🤫', 'Quiet', false),
  speed: row('game', 'level', '👀', 'Look speed', 3, { min: 1, max: 5, own: true }),
  far: row('game', 'level', '🔭', 'Camera distance', 3, { min: 1, max: 5, own: true }),
  flip: row('game', 'switch', '🙃', 'Flip up and down', false, { own: true }),
  calm: row('game', 'switch', '🐢', 'Calm camera', false, { own: true }),
  rumble: row('game', 'level', '📳', 'Rumble', 2, { min: 0, max: 3, own: true, pad: true }),
  hints: row('game', 'switch', '💡', 'Button tips', true, { own: true }),
  sunny: row('game', 'switch', '☀️', 'Always sunny', false),
  swap: row('controls', 'switch', '🕹️', 'Swap sticks', false, { own: true, pad: true }),
};
export const LEVELS = [0, 0.45, 1, 1.35], GLOW = [0, 0.5, 1, 1.4], FLOWERS = [0, 0.4, 0.7, 1], BIG = [0, 1, 1.15, 1.3], RUMBLE = [0, 0.5, 1, 1.5], SPEED = [0, 0.5, 0.75, 1, 1.4, 1.9], FAR = [0, 0.75, 0.87, 1, 1.18, 1.4];
export const EDGES = [1, 2, 4], DETAIL = [0, 1.6, 1.25, 1, 0.75], SPARKLES = [0, 0.35, 0.7, 1], BRIGHT = [0, -0.06, -0.03, 0, 0.035, 0.07], COLOUR = [0, 0.98, 1.14, 1.28], PACE = [60, 30];
export const PICTURE = [{ lo: 0.5, hi: 1 }, { lo: 0.5, hi: 0.75 }, { lo: 0.85, hi: 1 }, { lo: 1, hi: 1 }]; // how far the governor may lower the resolution

// ---------------------------------------------------------------- buttons that can be changed
export const ACTIONS = [
  { id: 'jump', icon: '🦋', text: 'Jump' }, { id: 'use', icon: '👆', text: 'Use' }, { id: 'back', icon: '🐾', text: 'Hop off' }, { id: 'dance', icon: '💃', text: 'Dance' },
  { id: 'run', icon: '🛼', text: 'Skate' }, { id: 'find', icon: '💫', text: 'Friend' }, { id: 'photo', icon: '📸', text: 'Photo' }, { id: 'map', icon: '🗺️', text: 'Map' },
  { id: 'up', icon: '👋', text: 'Wave' }, { id: 'right', icon: '🎉', text: 'Cheer' }, { id: 'left', icon: '🧘', text: 'Sit' }, { id: 'down', icon: '💗', text: 'Hearts' },
];
const WALK = [{ id: 'u', icon: '⬆️', text: 'Walk' }, { id: 'd', icon: '⬇️', text: 'Walk' }, { id: 'l', icon: '⬅️', text: 'Walk' }, { id: 'r', icon: '➡️', text: 'Walk' }, { id: 'cl', icon: '↪️', text: 'Look' }, { id: 'cr', icon: '↩️', text: 'Look' }];
const PAD_ACTS = ACTIONS.map((a) => a.id), KEY_ACTS = [...PAD_ACTS, ...WALK.map((a) => a.id)], COLS = 4;
const pick = (o, ids) => Object.fromEntries(ids.map((k) => [k, o[k]])), distinct = (list) => new Set(list).size === list.length;
export const defaultBind = () => pick(BTN, PAD_ACTS);
const defaultKeys = () => ({ kb1: pick(KEYS.kb1, KEY_ACTS), kb2: pick(KEYS.kb2, KEY_ACTS) });
/** keys that may be given a job. Escape and Backspace always open the menu; Ctrl, Alt, the Windows key and F-keys belong to Windows */
export const keyOK = (c) => /^(Key[A-Z]|Digit\d|Numpad\w+|Arrow(Up|Down|Left|Right)|Space|Enter|Tab|Shift(Left|Right)|Comma|Period|Slash|Semicolon|Quote|Bracket(Left|Right)|Backslash|Minus|Equal|Backquote|IntlBackslash|Insert|Delete|Home|End|PageUp|PageDown)$/.test(c);
const mouseOK = (c) => /^Mouse[0-4]$/.test(c), buttonOK = (k) => Number.isInteger(k) && k >= 0 && k <= 15 && k !== BTN.menu;

const findKey = (o, v) => Object.keys(o).find((k) => o[k] === v);
/** Every action always has a button: taking one that is in use swaps the two. These return 'same' | 'bound' | 'swapped' | 'taken' | 'no' */
export function bindButton(s, slot, act, k) {
  const m = s.pads[slot]; if (!buttonOK(k) || !(act in m)) return 'no'; if (m[act] === k) return 'same';
  const other = findKey(m, k); if (other) m[other] = m[act]; m[act] = k; s.rev++; return other ? 'swapped' : 'bound';
}
export function bindKey(s, half, act, code, otherPlaying = false) {
  if (mouseOK(code)) return bindMouse(s, act, code); const m = s.keys[half], far = s.keys[half === 'kb1' ? 'kb2' : 'kb1']; if (!keyOK(code) || !(act in m)) return 'no'; if (m[act] === code) return 'same';
  const theirs = findKey(far, code); if (theirs && otherPlaying) return 'taken'; // another child is using that key right now
  const other = findKey(m, code); if (other) m[other] = m[act]; else if (theirs) far[theirs] = m[act]; m[act] = code; s.rev++; return other || theirs ? 'swapped' : 'bound';
}
function bindMouse(s, act, code) {
  if (!PAD_ACTS.includes(act)) return 'no'; const m = s.mouse; if (m[code] === act) return 'same'; const other = m[code], old = findKey(m, act);
  if (old) { if (other) m[old] = other; else delete m[old]; } m[code] = act; s.rev++; return other ? 'swapped' : 'bound'; // whoever loses a mouse button still has their key
}

// ---------------------------------------------------------------- keeping them
export const SETTINGS_KEY = 'petalwick.settings', OLD_KEY = 'petalwick.comfort'; // 0.2 and 0.3.0 kept music, sound, rumble and calm there
export function defaultSettings() {
  const s = { v: 1, rev: 0, pads: PLAYERS.map(defaultBind), keys: defaultKeys(), mouse: { ...MOUSE } };
  for (const [id, d] of Object.entries(SETTINGS)) if (!d.live) s[id] = d.own ? PLAYERS.map(() => d.def) : d.def; return s;
}
const fits = (d, v) => (d.kind === 'switch' ? typeof v === 'boolean' : Number.isInteger(v) && v >= d.min && v <= d.max);
/** anything at all -> settings that work. What cannot be understood falls back to normal, one piece at a time */
export function clean(o) {
  const s = defaultSettings(), isObj = (q) => !!q && typeof q === 'object'; if (!isObj(o)) return s;
  for (const [id, d] of Object.entries(SETTINGS)) { if (d.live) continue; const v = o[id]; if (d.own) { if (Array.isArray(v)) s[id] = s[id].map((n, k) => (fits(d, v[k]) ? v[k] : n)); } else if (fits(d, v)) s[id] = v; }
  const take = (from, ids, ok) => (isObj(from) && ids.every((k) => ok(from[k])) && distinct(ids.map((k) => from[k])) ? pick(from, ids) : null);
  if (Array.isArray(o.pads)) s.pads = s.pads.map((n, k) => take(o.pads[k], PAD_ACTS, buttonOK) || n);
  if (isObj(o.keys)) { const a = take(o.keys.kb1, KEY_ACTS, keyOK), b = take(o.keys.kb2, KEY_ACTS, keyOK); if (a && b && distinct([...Object.values(a), ...Object.values(b)])) s.keys = { kb1: a, kb2: b }; }
  if (isObj(o.mouse)) { const e = Object.entries(o.mouse); if (e.every(([c, a]) => mouseOK(c) && PAD_ACTS.includes(a)) && distinct(e.map((q) => q[1]))) s.mouse = Object.fromEntries(e); }
  return s;
}
const fromOld = (o) => ({ music: o?.music, sound: o?.sound, calm: o?.calm, rumble: Array.isArray(o?.rumble) ? o.rumble.map((v) => (v === false ? 0 : v === true ? 2 : v)) : undefined });
export function loadSettings(store) {
  const get = (k) => { try { return JSON.parse(store.getItem(k)); } catch { return null; } };
  return clean(get(SETTINGS_KEY) ?? fromOld(get(OLD_KEY)));
}
export function saveSettings(store, s) { try { store.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch { /* private window */ } }

export const valueOf = (s, id, slot) => (SETTINGS[id].own ? s[id][slot] : s[id]);
/** dir -1, 1, or 0 for a press, which goes round and round. True when something changed */
export function change(s, id, slot, dir) {
  const d = SETTINGS[id], was = valueOf(s, id, slot); let v;
  if (d.kind === 'switch') v = dir ? dir > 0 : !was; else v = dir && d.kind === 'level' ? Math.max(d.min, Math.min(d.max, was + dir)) : d.min + (was - d.min + (dir || 1) + d.max - d.min + 1) % (d.max - d.min + 1);
  return put(s, id, slot, v);
}
export function put(s, id, slot, v) { const d = SETTINGS[id]; if (d.live || !fits(d, v) || v === valueOf(s, id, slot)) return false; if (d.own) s[id][slot] = v; else s[id] = v; if (id === 'swap') s.rev++; return true; }
/** put one page back to normal: the shared things on it, and this child's own things. Nobody else's */
export function resetTab(s, tab, slot, dev) {
  const n = defaultSettings(); for (const [id, d] of Object.entries(SETTINGS)) if (d.tab === tab && !d.live && (dev.pad || !d.pad)) { if (d.own) s[id][slot] = n[id][slot]; else s[id] = n[id]; }
  if (tab !== 'controls') return; s.rev++;
  if (dev.pad) { s.pads[slot] = defaultBind(); return; }
  const half = dev.half, far = half === 'kb1' ? 'kb2' : 'kb1', used = Object.values(s.keys[far]); s.keys[half] = n.keys[half]; if (dev.mouse) s.mouse = { ...MOUSE };
  if (Object.values(n.keys[half]).some((c) => used.includes(c))) s.keys[far] = n.keys[far]; // keys were swapped across the two halves: both go back together
}

// ---------------------------------------------------------------- the panel, one frame at a time
export const HOLD_RESET = 0.8, LISTEN = 7; // seconds
const TAB_ROW = [{ id: 'tabs' }], FOOT = [{ id: 'reset', icon: '🪄', text: 'Back to normal', hold: HOLD_RESET }, { id: 'done', icon: '✅', text: 'Done' }];
/** the rows of a page. dev: { pad: true } or { half: 'kb1' | 'kb2', mouse, otherPlaying } */
export function pageRows(tab, dev) {
  const out = [TAB_ROW];
  if (tab === 'controls') { const list = dev.pad ? ACTIONS : [...ACTIONS, ...WALK]; for (let k = 0; k < list.length; k += COLS) out.push(list.slice(k, k + COLS).map((a) => ({ ...a, kind: 'bind' }))); }
  for (const [id, d] of Object.entries(SETTINGS)) if (d.tab === tab && (dev.pad || !d.pad)) out.push([{ id, ...d }]);
  out.push(FOOT); return out;
}
export const newPanel = (tab = 0) => ({ tab, sel: 'tabs', hold: new Hold(), listen: null, note: null, noteT: 0 });
const say = (m, note) => { m.note = note; m.noteT = 2.2; return note; };
/** inp: { dt, nav, ok, down, no, menu, prev, next, raws, set }. raws: the buttons or keys newly pressed. set: { id, to } from the mouse.
 *  Returns null, or: move | tab | listen | same | bound | swapped | cancel | reset | back | close | full | { id } for a changed setting */
export function panelStep(m, inp, s, slot, dev) {
  if (m.noteT > 0 && (m.noteT -= inp.dt) <= 0) m.note = null;
  if (m.listen) { // waiting for the new button: everything else is off
    if ((m.listen.t -= inp.dt) <= 0) { m.listen = null; return 'cancel'; }
    for (const c of inp.raws || []) {
      if (dev.pad ? c === BTN.menu : c === 'Escape' || c === 'Backspace') { m.listen = null; return 'cancel'; }
      const did = dev.pad ? bindButton(s, slot, m.listen.act, c) : bindKey(s, dev.half, m.listen.act, c, dev.otherPlaying); if (did === 'no' || did === 'taken') continue; // a key nobody may use, or another child just playing
      m.listen = null; m.hold.reset(); return say(m, did);
    }
    return null;
  }
  if (inp.menu) return 'close'; if (inp.no) return 'back';
  const turn = (d) => { m.tab = (m.tab + d + TABS.length) % TABS.length; m.hold.reset(); m.note = null; return 'tab'; };
  if (inp.prev || inp.next) { m.sel = 'tabs'; return turn(inp.next ? 1 : -1); }
  const rows = pageRows(TABS[m.tab].id, dev), flat = rows.flat(); if (!flat.some((q) => q.id === m.sel)) m.sel = 'tabs'; const it = flat.find((q) => q.id === m.sel);
  if (inp.set && inp.set.id in SETTINGS) { m.sel = inp.set.id; if (SETTINGS[m.sel].live) return 'full'; return put(s, m.sel, slot, inp.set.to) ? { id: m.sel } : null; }
  if (inp.nav) {
    const side = inp.nav === 'left' ? -1 : inp.nav === 'right' ? 1 : 0;
    if (side && m.sel === 'tabs') return turn(side);
    if (side && it.kind && it.kind !== 'bind') return it.live ? 'full' : change(s, m.sel, slot, side) ? { id: m.sel } : null;
    m.sel = m.sel === 'tabs' ? (inp.nav === 'down' ? rows[1][0].id : 'done') : gridMove(rows, m.sel, inp.nav); m.hold.reset(); return 'move';
  }
  if (it.hold) { if (!m.hold.step(inp.dt, inp.down, it.hold)) return null; resetTab(s, TABS[m.tab].id, slot, dev); return say(m, 'reset'); }
  m.hold.reset(); if (!inp.ok) return null;
  if (it.id === 'tabs') { m.sel = rows[1][0].id; return 'move'; } if (it.id === 'done') return 'back';
  if (it.kind === 'bind') { m.listen = { act: it.id, t: LISTEN }; m.note = null; return 'listen'; }
  return it.live ? 'full' : change(s, m.sel, slot, 0) ? { id: m.sel } : null;
}
