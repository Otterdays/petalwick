// Everything the UI decides that needs no DOM, so tests/ui.test.mjs can walk it.
import { FARM_MID } from '../world/farm.js';
import { OUTFITS, HAIRSTYLES, EXTRAS, WINGS, FABRIC, SKIN, HAIR, EYES, PLACES, EYE_SHAPES, CHEEKS, SHOES, PRINTS, SPECS, AIDS, HEIGHTS, STREAKS, PAINTS, NECKS, STYLES, css } from '../brand.js';
import * as brand from '../brand.js';
import { SITES } from '../world/places.js';
import { ISLE_SPOTS } from '../world/isles/index.js';
import { SKY_SPOTS } from '../world/sky.js';
import { AIRSHIP_SPOTS } from '../world/airship.js';
import { RAIL_SPOTS } from '../world/rail/routes.js';

// ---------------------------------------------------------------- dress-up
// The flying friends belong to the motion code; this list stands in until brand.js has it.
const BUDDIES = brand.BUDDIES || [{ id: 'none', name: 'Just me' }, { id: 'fairy', name: 'Twinkle light' }, { id: 'butterflies', name: 'Butterfly pair' }, { id: 'cloud', name: 'Puff cloud' }, { id: 'kite', name: 'Ribbon kite' }, { id: 'star', name: 'Star sprite' }];
/** the most choices, and the most rows in a tab, that fit without paging or scrolling (tested) */
export const FIT = { list: 20, colors: 20, rail: 8 };
/** few choices: big pictures. Many: smaller, but every one of them in sight */
export const sizeOf = (n) => (n <= 6 ? 'big' : n <= 12 ? 'mid' : 'small');
const byLight = SKIN.map((c, k) => k).sort((a, b) => SKIN[b][0] * 0.3 + SKIN[b][1] * 0.6 + SKIN[b][2] * 0.1 - (SKIN[a][0] * 0.3 + SKIN[a][1] * 0.6 + SKIN[a][2] * 0.1));
// p.dressRow is an index into this list, plus one for "Go play". The doll counts on the first eight places, so add at the end.
// What a child sees, and in which order, is DRESS_TABS. view: where the mirror looks (face | feet | wide; otherwise all of her).
export const DRESS_ROWS = [
  { key: 'skin', icon: '🧴', name: 'Skin', colors: SKIN.map(css), order: byLight, view: 'face' },
  { key: 'hair', icon: '💇‍♀️', name: 'Hair', list: HAIRSTYLES, view: 'head' },
  { key: 'hairCol', icon: '🎨', name: 'Hair colour', colors: HAIR.map(css), view: 'head' },
  { key: 'eye', icon: '👁️', name: 'Eyes', colors: EYES, view: 'face' },
  { key: 'outfit', icon: '👗', name: 'Outfit', list: OUTFITS },
  { key: 'fabric', icon: '🧵', name: 'Colours', colors: FABRIC.map((f) => css(f[0])) },
  { key: 'extra', icon: '🎀', name: 'Extra', list: EXTRAS, view: 'head' },
  { key: 'wings', icon: '🦋', name: 'Wings', list: WINGS, view: 'wide' },
  { key: 'eyes', icon: '👀', name: 'Eye shape', list: EYE_SHAPES, view: 'face' },
  { key: 'cheeks', icon: '😊', name: 'Cheeks', list: CHEEKS, view: 'face' },
  { key: 'specs', icon: '👓', name: 'Glasses', list: SPECS, view: 'face' },
  { key: 'aid', icon: '🦻', name: 'Hearing aids', list: AIDS, view: 'face' },
  { key: 'shoes', icon: '👟', name: 'Shoes', list: SHOES, view: 'feet' },
  { key: 'print', icon: '🌸', name: 'Pattern', list: PRINTS },
  { key: 'height', icon: '📏', name: 'Height', list: HEIGHTS },
  { key: 'buddy', icon: '🧚', name: 'Flying friend', list: BUDDIES, view: 'wide' },
  { key: 'style', icon: '🌟', name: 'Looks', list: STYLES },
  { key: 'streak', icon: '🌈', name: 'Hair streaks', list: STREAKS, view: 'head' },
  { key: 'paint', icon: '🖌️', name: 'Face paint', list: PAINTS, view: 'face' },
  { key: 'neck', icon: '📿', name: 'Neck', list: NECKS, view: 'head' },
];
export const GO_ROW = DRESS_ROWS.length;
const at = (...keys) => keys.map((key) => DRESS_ROWS.findIndex((r) => r.key === key));
/** the big pictures along the top, and the rows behind each */
export const DRESS_TABS = [
  { id: 'looks', icon: '🌟', name: 'Looks', rows: at('style') },
  { id: 'me', icon: '😊', name: 'Me', rows: at('skin', 'eye', 'eyes', 'cheeks', 'paint', 'specs', 'aid', 'height') },
  { id: 'hair', icon: '💇‍♀️', name: 'Hair', rows: at('hair', 'hairCol', 'streak') },
  { id: 'clothes', icon: '👗', name: 'Clothes', rows: at('outfit', 'fabric', 'print', 'shoes') },
  { id: 'sparkle', icon: '✨', name: 'Sparkle', rows: at('extra', 'neck', 'wings', 'buddy') },
  { id: 'go', icon: '▶️', name: 'Go play', rows: [GO_ROW] },
];
export const LOOKS_ROW = DRESS_TABS[0].rows[0];
const WALK = DRESS_TABS.flatMap((t) => t.rows);
export const tabOf = (row) => Math.max(0, DRESS_TABS.findIndex((t) => t.rows.includes(row)));
/** up and down walk through every row of every tab, so one direction is always enough */
export const stepRow = (row, dir) => WALK[(Math.max(0, WALK.indexOf(row)) + dir + WALK.length) % WALK.length];
/** the shoulder buttons jump a whole tab */
export const stepTab = (row, dir) => DRESS_TABS[(tabOf(row) + dir + DRESS_TABS.length) % DRESS_TABS.length].rows[0];

const same = (look, s) => Object.entries(s.look).every(([k, v]) => (look[k] ?? DRESS_ROWS.find((r) => r.key === k).list?.[0].id) === v);
/** what a row shows as chosen. A ready-made look is chosen while every piece of it is worn; null when none is */
export const chosen = (row, look) => (row.key === 'style' ? STYLES.find((s) => same(look, s))?.id ?? null : look[row.key] ?? (row.list ? row.list[0].id : 0));
/** the look after choosing id in this row */
export const dressed = (look, key, id) => (key === 'style' ? { ...look, ...STYLES.find((s) => s.id === id).look } : { ...look, [key]: id });
/** a surprise: new clothes, hair and sparkle, but skin, height and hearing aids are who a child is, so those stay */
export function surprise(look, random, unlocked) {
  let q; do q = random(); while (!['outfit', 'fabric', 'extra', 'wings'].every((k) => unlocked(k, q[k])));
  return { ...q, skin: look.skin, height: look.height ?? 1, aid: look.aid ?? 'none' };
}

/** every choice in a row, wrapped or not. unlocked(kind, id) is the game's own rule */
export function dressOptions(row, unlocked) {
  const ids = row.list ? row.list.map((q) => q.id) : row.order ?? row.colors.map((_, k) => k);
  return ids.map((id, k) => ({ id, name: row.list ? row.list[k].name : '', color: row.colors ? row.colors[id] : null, locked: !unlocked(row.key, id) }));
}
/** left or right: the next choice that is unwrapped */
export function stepOption(row, current, dir, unlocked) {
  const open = dressOptions(row, unlocked).filter((o) => !o.locked).map((o) => o.id);
  if (current === null) return dir > 0 ? open[0] : open.at(-1); // nothing chosen yet
  const at = Math.max(0, open.indexOf(current ?? open[0])); // a look without this field shows the first choice
  return open[(at + dir + open.length) % open.length];
}

// ---------------------------------------------------------------- pause menu
const item = (id, icon, text, hold = 0) => ({ id, icon, text, hold });
export const HOLD = 1.2, HOLD_SURE = 1.6;
/** the pages of the pause menu, as rows of tiles */
export function menuRows(page, { allAwake = false } = {}) {
  if (page === 'quit') return [[item('stay', '▶️', 'Stay'), item('doquit', '🏠', 'Close', HOLD_SURE)]];
  if (page === 'dream') return [[item('stay', '▶️', 'Stay'), item('dodream', '🌙', 'New dream', HOLD_SURE)]];
  const last = [item('leave', '👋', 'Bye bye', HOLD)];
  if (allAwake) last.push(item('dream', '🌙', 'New dream', HOLD));
  last.push(item('quit', '🏠', 'Close game', HOLD));
  return [[item('play', '▶️', 'Keep playing')], [item('dress', '👗', 'Dress up'), item('map', '🗺️', 'Map'), item('settings', '⚙️', 'Settings')], last];
}
/** left/right walk through every tile in order; up/down change row and keep the column. Any direction moves. */
export function gridMove(rows, id, dir) {
  const flat = rows.flat(), at = Math.max(0, flat.findIndex((q) => q.id === id));
  if (dir === 'left' || dir === 'right') return flat[(at + (dir === 'right' ? 1 : -1) + flat.length) % flat.length].id;
  let r = rows.findIndex((row) => row.some((q) => q.id === flat[at].id)); const col = rows[r].findIndex((q) => q.id === flat[at].id), width = rows[r].length;
  r = (r + (dir === 'down' ? 1 : -1) + rows.length) % rows.length;
  const to = width === 1 ? ((rows[r].length - 1) >> 1) : // going down lands on the gentler tile, never on Close
    Math.ceil(col * (rows[r].length - 1) / (width - 1) - 0.5);
  return rows[r][to].id;
}

/** a button that must be held. It only counts after being seen released, so a held button never carries over */
export class Hold {
  constructor() { this.t = 0; this.armed = false; }
  reset() { this.t = 0; this.armed = false; }
  /** true once, when held for `need` seconds */
  step(dt, down, need) {
    if (!down) { this.t = 0; this.armed = true; return false; }
    if (!this.armed) return false;
    this.t += dt; if (this.t < need) return false;
    this.reset(); return true;
  }
}

/** closing the game from the title screen: hold, then hold again. A child pressing play cancels by joining. */
export class TitleQuit {
  constructor() { this.hold = new Hold(); this.sure = 0; }
  reset() { this.hold.reset(); this.sure = 0; }
  step(dt, down) {
    if (this.sure > 0 && !down) this.sure = Math.max(0, this.sure - dt);
    if (!this.hold.step(dt, down, HOLD_SURE)) return false;
    if (this.sure > 0) return true;
    this.sure = 8; return false;
  }
  get progress() { return Math.min(1, this.hold.t / HOLD_SURE); }
}

// ---------------------------------------------------------------- celebrations: one at a time
export class Toasts {
  constructor(show = 4.2, gap = 0.4) { this.q = []; this.cur = null; this.t = 0; this.show = show; this.gap = gap; }
  push(x) { if (this.q.length >= 4) this.q.shift(); this.q.push(x); }
  /** what should be on screen now, or null. While paused (every tile has a panel open) nothing is used up */
  step(dt, paused = false) {
    if (paused) return this.cur;
    this.t -= dt;
    if (this.cur && this.t <= 0) { this.cur = null; this.t = this.gap; }
    else if (!this.cur && this.t <= 0 && this.q.length) { this.cur = this.q.shift(); this.t = this.show; }
    return this.cur;
  }
}

// ---------------------------------------------------------------- places off the beaten path
const spot = (key, icon, site, r, y = null) => ({ key, icon, name: PLACES[key], x: SITES[site].x, z: SITES[site].z, r, y });
export const PLACE_SPOTS = [
  { key: 'farm', icon: '🐑', name: PLACES.farm, x: FARM_MID.x, z: FARM_MID.z, r: 16, y: null },
  spot('petalspire', '🌷', 'petalspire', 15), spot('cloudgarden', '☁️', 'cloudgarden', 14, SITES.cloudgarden.y), spot('treehouses', '🏡', 'treehouses', 26),
  spot('fairyspire', '🧚', 'spireNE', 13), spot('fairyspire', '🧚', 'spireE', 13), spot('fairyring', '✨', 'spireSW', 13),
  spot('falls', '🌈', 'falls', 20), spot('turtle', '🐢', 'turtle', 18), spot('teaparty', '🫖', 'teaparty', 9), spot('wishwell', '🪙', 'wishwell', 9), spot('balloons', '🎈', 'balloons', 10),
  ...ISLE_SPOTS, ...SKY_SPOTS, ...AIRSHIP_SPOTS,
  ...ISLE_SPOTS, ...SKY_SPOTS, ...RAIL_SPOTS,
];
/** the place this child is at, or null. A place they are already at (`was`) holds on a little further out */
export function placeAt(x, y, z, was = null) {
  for (const s of PLACE_SPOTS) {
    if (s.y !== null && y < s.y - 8) continue;
    if (Math.hypot(x - s.x, z - s.z) < s.r * (s === was ? 1.5 : 1)) return s;
  }
  return null;
}

// ---------------------------------------------------------------- the pause menu, one frame at a time
export const newMenu = (sel = 'play') => ({ page: 'main', sel, hold: new Hold() });
const goto = (m, page, sel) => { m.page = page; m.sel = sel; m.hold.reset(); return 'page'; };
const homeFrom = { quit: 'quit', dream: 'dream' };
/** inp: { dt, nav, hit, down, back, menu }. Returns what the caller should do, or null:
 *  close | dress | map | settings | leave | doquit | dodream, or move | page (the menu only needs redrawing) */
export function menuStep(m, inp, opts) {
  if (inp.menu) return 'close';
  if (inp.back) return m.page === 'main' ? 'close' : goto(m, 'main', homeFrom[m.page]);
  const rows = menuRows(m.page, opts), flat = rows.flat();
  if (!flat.some((q) => q.id === m.sel)) m.sel = flat[0].id;
  if (inp.nav) { m.sel = gridMove(rows, m.sel, inp.nav); m.hold.reset(); return 'move'; }
  const it = flat.find((q) => q.id === m.sel);
  if (it.hold) { if (!m.hold.step(inp.dt, inp.down, it.hold)) return null; } else { m.hold.reset(); if (!inp.hit) return null; }
  switch (it.id) {
    case 'play': return 'close';
    case 'quit': return goto(m, 'quit', 'stay');
    case 'dream': return goto(m, 'dream', 'stay');
    case 'stay': return goto(m, 'main', homeFrom[m.page]);
    default: return it.id;
  }
}
