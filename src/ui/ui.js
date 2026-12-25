// DOM layer. One tile per child. Everything is diffed by hand: a node is only touched when its value changes.
// Screens live beside this file: title.js, menu.js, panel.js (settings), dress.js, map.js. Decisions that need no DOM are in logic.js and settings.js.
import { PLAYERS, OUTFITS, EXTRAS, WINGS, FABRIC, css } from '../brand.js';
import { REGIONS } from '../world/terrain.js';
import { LAYOUT, SPARES } from '../game/camera.js';
import { randomLook } from '../actors/doll.js';
import { STARS_PER_GIFT } from '../game/game.js';
import { el, set } from './dom.js';
import { STAR } from './wordmark.js';
import { keyHTML, mouseHTML, outfitIcon, extraIcon, wingIcon, swatch } from './icons.js';
import { DRESS_ROWS, DRESS_TABS, GO_ROW, LOOKS_ROW, stepOption, stepRow, stepTab, chosen, dressed, surprise, dressOptions, newMenu, menuStep, Toasts, placeAt } from './logic.js';
import { loadSettings, saveSettings, newPanel, panelStep, LEVELS, GLOW, FLOWERS, BIG, RUMBLE, SPEED, FAR, PICTURE, EDGES, DETAIL, SPARKLES, BRIGHT, COLOUR, PACE } from './settings.js';
import { lookOf } from '../core/input.js';
import { drawPanel } from './panel.js';
import { Title } from './title.js';
import { drawMenu } from './menu.js';
import { drawDress } from './dress.js';
import { MapPainter } from './map.js';

const badge = (p) => `<b class="badge" style="--c:${p.css}">${p.glyph}</b>`;
const LOOK_TIP = { btn: 'look', icon: '👀', text: 'Click to look around' };
const wholeScreen = () => !!document.fullscreenElement || innerHeight >= screen.height - 1;
const store = () => { try { return window.localStorage; } catch { return null; } };

export class UI {
  constructor(root, game, hooks) {
    this.root = root; this.g = game; this.hooks = hooks; this.tiles = new Map(); this.toasts = new Toasts(); this.set = loadSettings(store()); this.time = 0; this.desk = null;
    this.title = new Title(root, hooks); this.maps = new MapPainter(game, hooks.ground);
    this.v = el('div', 'bar v off'); this.h = el('div', 'bar h off');
    this.stars = el('div', 'stars', `${'<i></i>'.repeat(STARS_PER_GIFT)}<b>🎁</b>`); this.pips = [...this.stars.querySelectorAll('i')]; for (const i of this.pips) i.innerHTML = STAR; this.starN = -1; this.starT = 0; this.bump = false;
    this.joinEl = el('div', 'joinhint'); this.joinT = 0; this.spare = el('div', 'tile spare'); this.spareMap = this.maps.make(); this.spare.append(this.spareMap.box);
    this.toastEl = this.makeToast('toast screen off');
    this.topEl = el('div', 'topbar'); this.topEl.append(this.stars, this.joinEl); // side by side, so neither can cover the other
    root.append(this.v, this.h, this.spare, this.topEl, this.toastEl); this.place(this.spare, SPARES[3]); this.topEl.hidden = this.joinEl.hidden = this.spare.hidden = true;
    this.mapT = 0; this.size(); addEventListener('resize', () => this.size());
    // how strong is a child's own choice, so it is honoured here, where the choice lives
    const input = game.input, buzz = input.rumble;
    if (buzz) input.rumble = (pad, strong = 0.4, weak = 0.6, ms) => { const p = game.players.find((q) => q.pad === pad), k = p ? RUMBLE[this.set.rumble[p.slot]] : 1; if (k) buzz.call(input, pad, strong * k, weak * k, ms); };
    this.mouse();
  }
  /** Clicks on a panel. Everything clickable carries data-go="what:which"; go() below turns it into the same press a controller makes.
   *  Any open panel may be clicked, so a grown-up can help a child with the mouse. */
  mouse() {
    const find = (e) => { const card = e.target.closest?.('.card'), t = card && [...this.tiles.values(), this.desk].find((q) => q && q.panel === card); return t ? [t, e.target.closest('[data-go]')?.dataset.go || ''] : [null, '']; };
    this.root.addEventListener('pointerdown', (e) => { const [t, go] = find(e); if (!t) return; e.preventDefault(); if (t.sm?.listen) { t.raw = 'Mouse' + e.button; return; } if (!e.button && go) { t.go = go; t.press = go; } });
    this.root.addEventListener('pointermove', (e) => { if (!e.movementX && !e.movementY) return; const [t, go] = find(e); if (t) t.over = go; });
    this.root.addEventListener('wheel', (e) => { const [t] = find(e); if (t && e.deltaY) { const d = e.deltaY > 0; t.go = t.kind === 'dress' && !e.target.closest('.rail') ? (d ? 'nav:right' : 'nav:left') : d ? 'nav:down' : 'nav:up'; } }, { passive: true });
    for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { for (const t of [...this.tiles.values(), this.desk]) if (t) t.press = null; });
  }
  /** the mouse's part in this frame: { nav, ok, down, no, ..., sel, set, tab, row, opt } */
  clicks(t) {
    const out = {}, [what, a, b] = (t.go || '').split(':'), [how, id] = (t.over || '').split(':');
    if (how === 'sel') out.over = id; if (what === 'nav') out.nav = a; else if (what === 'btn') out[a] = true; else if (what === 'sel') { out.sel = a; out.ok = true; } else if (what === 'set') out.set = { id: a, to: +b }; else if (what) out[what] = +a;
    if (t.press?.startsWith('sel:')) out.down = true; t.go = t.over = null; return out;
  }
  size() { this.W = innerWidth; this.H = innerHeight; }
  place(e, [x, y, w, h]) { set(e, 'left', x * 100 + '%'); set(e, 'top', y * 100 + '%'); set(e, 'width', w * 100 + '%'); set(e, 'height', h * 100 + '%'); }
  makeToast(cls) { const e = el('div', cls); e.setAttribute('role', 'status'); return e; }
  tile(p) {
    let t = this.tiles.get(p.slot); if (t) return t;
    const box = el('div', 'tile'); box.style.setProperty('--c', p.brand.css);
    t = { box, meter: el('div', 'meter off', '<i></i>'), place: el('div', 'place off'), toast: this.makeToast('toast off'), hint: el('div', 'hint off'), count: el('div', 'count', '<b></b><i>📸</i>'), panel: null, kind: null, placeT: 0, spot: null, seen: {}, meterV: -1, meterT: 0, pop: false };
    box.append(t.meter, t.place, t.toast, t.hint, t.count); this.root.append(box); this.tiles.set(p.slot, t); return t;
  }

  update(dt) {
    this.front(dt, this.g.players.length); // first: it may bring a child in
    const g = this.g, P = g.players, n = P.length, V = g.views; this.time += dt;
    for (const e of g.events.splice(0)) this.event(e);
    this.apply();
    this.title.update(dt, g, !n, !!this.desk);
    set(this.root, 'cls', (V.merged ? 'merged' : '') + (this.noteEl ? ' noted' : '') + (P.some((p) => p.ui) ? ' busy' : ''));
    this.jar(dt, n, V);
    const split = V.t < 0.92; set(this.v, 'cls', `bar v${n > 4 ? ' two' : ''}${n > 1 && split ? '' : ' off'}`); set(this.h, 'cls', n > 2 && split ? 'bar h' : 'bar h off'); const op = String(Math.round((1 - (V.e || 0)) * 10) / 10); set(this.v, 'opacity', split && n > 1 ? op : '0'); set(this.h, 'opacity', split && n > 2 ? op : '0');
    this.joinHint(dt, n);
    set(this.spare, 'hidden', !SPARES[n]); if (SPARES[n]) this.place(this.spare, SPARES[n]), set(this.spare, 'opacity', V.t > 0.02 ? '0' : '1');
    for (const [slot, t] of this.tiles) if (!P.some((p) => p.slot === slot)) { t.box.remove(); this.tiles.delete(slot); }

    // one celebration at a time: shared across the screen when the views are one, else in each child's own tile
    const toast = this.toasts.step(dt, n > 0 && P.every((p) => p.ui)), shared = V.merged && n > 1;
    this.showToast(this.toastEl, shared ? toast : null, 'toast screen');

    for (const [k, p] of [...P].entries()) { // a copy: a child can say goodbye from their own menu, halfway through
      const t = this.tile(p), r = V.merged ? [k / n, 0, 1 / n, 1] : LAYOUT[n][k]; this.place(t.box, r);
      set(t.box, 'cls', `tile${(r[2] * this.W) / (r[3] * this.H) < 1.15 ? ' tall' : ''}${r[0] > 0 && !V.merged ? ' seam' : ''}`);
      this.showToast(t.toast, !shared && !p.ui ? toast : null, 'toast');
      const lead = !V.merged || k === 0; // one shared view shows the region once
      this.hint(t, p); this.meter(t, p, dt, lead); this.arrive(t, p);
      if (t.placeT > 0) t.placeT -= dt; set(t.place, 'cls', t.placeT > 0 && lead && !p.ui && !toast ? 'place' : 'place off');
      this.panel(p, t, dt); this.napping(t, p);
    }
    if ((this.mapT -= dt) < 0) {
      this.mapT = 0.5; const open = []; for (const t of this.tiles.values()) if (t.map) open.push(t.map); if (SPARES[n] && !V.merged) open.push(this.spareMap);
      if (open.length) { this.maps.paint(); for (const m of open) this.maps.draw(m); }
    }
  }

  // ------------------------------------------------------------ the quiet things
  jar(dt, n, V) {
    const g = this.g; set(this.topEl, 'hidden', !n); if (!n) return;
    if (g.stars !== this.starN) { if (this.starN >= 0) this.bump = !this.bump; this.starN = g.stars; this.starT = 6; this.pips.forEach((i, k) => set(i, 'cls', k < g.stars ? 'on' : '')); }
    const mid = n > 2 && !V.merged, away = mid && g.players.some((p) => p.ui); // the middle of four tiles is where panels reach
    this.starT -= dt; set(this.stars, 'cls', `stars${this.starT > 0 ? '' : ' idle'}${this.bump ? ' bump-a' : ''}`); set(this.topEl, 'cls', away ? 'topbar away' : 'topbar');
    set(this.topEl, 'top', mid ? '50%' : '1.6vh'); set(this.topEl, 'translate', mid ? '-50% -50%' : '-50% 0');
  }
  joinHint(dt, n) {
    const g = this.g; let waiting = null;
    if (n && n < PLAYERS.length) for (const q of g.input.all()) if (q.kind === 'pad' && q.alive && !g.players.some((p) => p.pad === q)) { waiting = q; break; }
    set(this.joinEl, 'hidden', !waiting); if (!waiting) { this.joinT = 0; return; }
    const slot = PLAYERS.map((q) => q.id).find((k) => !g.players.some((p) => p.slot === k)), key = waiting.id + waiting.family + slot;
    if (this.joinK !== key) { this.joinK = key; this.joinT = 0; set(this.joinEl, 'html', `${keyHTML(waiting, 'ok')}<i>➕</i>${badge(PLAYERS[slot])}`); }
    this.joinT += dt; set(this.joinEl, 'cls', this.joinT > 12 ? 'joinhint idle' : 'joinhint');
  }
  hint(t, p) {
    let q = p.prompt; if (q && q.btn !== 'use' && !this.set.hints[p.slot]) q = null; // tips off: only what is right here to use
    const I = this.g.input, stray = p.pad.mouse && !I.locked && !I.noLock && !p.ui && document.body.classList.contains('mouse'); // moving the arrow about: show how to look around with it
    if (stray && !(q && q.btn === 'use')) q = LOOK_TIP; const show = q && !p.ui;
    if (show) { const k = q.btn + q.icon + q.text + lookOf(p.pad); if (t.hintK !== k) { t.hintK = k; set(t.hint, 'html', `${q === LOOK_TIP ? mouseHTML('Mouse0') : keyHTML(p.pad, q.btn)}<em>${q.icon}</em><span>${q.text}</span>`); } }
    set(t.hint, 'cls', show ? 'hint' : 'hint off');
  }
  meter(t, p, dt, lead) {
    const g = this.g, k = p.region; if (k < 0 || p.ui || !lead) { set(t.meter, 'cls', 'meter off'); return; }
    const done = g.awake[k], ready = g.ready(k), v = Math.round(g.progress(k) * 100);
    if (v !== t.meterV || k !== t.meterK) { t.meterV = v; t.meterK = k; t.meterT = 5; set(t.meter, '--p', String(v)); } else t.meterT -= dt;
    set(t.meter.firstChild, 'text', ready ? '💖' : REGIONS[k].icon);
    set(t.meter, 'cls', done ? 'meter done' : ready ? 'meter ready' : t.meterT > 0 ? 'meter' : 'meter idle');
  }
  banner(t, icon, name, secs = 2.6) { set(t.place, 'html', `<i>${icon}</i><span>${name}</span>`); t.placeT = secs; }
  arrive(t, p) {
    if ((t.placeCheck = (t.placeCheck || 0) + 1) % 8) return;
    const s = p.comet ? null : placeAt(p.x, p.y, p.z, t.spot);
    if (s && s !== t.spot && this.g.time - (t.seen[s.key] ?? -1e9) > 45) this.banner(t, s.icon, s.name, 3);
    if (s) t.seen[s.key] = this.g.time; t.spot = s;
  }
  showToast(e, toast, cls) {
    if (toast && e._toast !== toast) { e._toast = toast; e.style.setProperty('--c', toast.color); set(e, 'html', toast.html); }
    set(e, 'cls', toast ? cls : cls + ' off');
  }
  napping(t, p) {
    if (!p.pad.alive === !!t.gone) return;
    if (!p.pad.alive) { t.gone = el('div', 'gone', `${badge(p.brand)}<i>🎮💤</i><div>${keyHTML(p.pad, 'ok')}<i>👆</i></div><span>Press any button</span>`); t.box.append(t.gone); } else { t.gone.remove(); t.gone = null; }
  }

  event(e) {
    const g = this.g, toast = (icon, title, sub, color) => this.toasts.push({ color, html: `<i>${icon}</i><div><h1>${title}</h1><p>${sub}</p></div>` });
    if (e.type === 'region') this.banner(this.tile(e.p), REGIONS[e.k].icon, REGIONS[e.k].name);
    if (e.type === 'awake') toast(REGIONS[e.k].icon, `${REGIONS[e.k].name} is awake!`, e.all ? '🌈 The whole island is blooming!' : '🐾 New friends have come to play', css(REGIONS[e.k].color));
    if (e.type === 'gift') {
      const G = e.g, item = G && G[0] !== 'fabric' ? [...OUTFITS, ...EXTRAS, ...WINGS].find((q) => q.id === G[1]) : null;
      const picture = !G ? '🌟' : G[0] === 'fabric' ? swatch(css(FABRIC[G[1]][0])) : G[0] === 'wings' ? wingIcon(G[1]) : G[0] === 'outfit' ? outfitIcon(G[1], css(FABRIC[0][0]), css(FABRIC[0][1])) : extraIcon(G[1]);
      toast(`🎁${picture}`, !G ? 'A shower of stars!' : G[0] === 'fabric' ? 'New dress colours' : item.name + (G[0] === 'wings' ? ' Wings' : ''), G ? 'Now in everyone’s wardrobe' : 'You found every gift', '#FFCB57');
    }
    if (e.type === 'count') {
      const who = e.all ? [this.tiles.get(g.players[0].slot)] : [this.tiles.get(e.p.slot)];
      for (const t of who) if (t) { t.count.firstChild.textContent = e.n; t.pop = !t.pop; set(t.count, 'cls', t.pop ? 'count pop-a' : 'count pop-b'); }
    }
  }
  polaroid(url, text) { const b = el('div', 'pola'), i = el('img'); i.src = url; i.alt = 'Your photo'; const p = el('p'); p.textContent = text; b.append(i, p); this.root.append(b); setTimeout(() => { b.remove(); URL.revokeObjectURL(url); }, 3600); }
  /** A line at the bottom of the screen with a picture: used when something needs a grown-up. Stays until the page is reloaded. */
  notice(icon, text) { if (this.noteEl) return; this.noteEl = el('div', 'notice'); const i = el('i'), s = el('span'); i.textContent = icon; s.textContent = text; this.noteEl.append(i, s); this.root.append(this.noteEl); }

  /** hand the settings to whoever acts on them. Cheap, so it simply runs every frame */
  apply() {
    const s = this.set, g = this.g, { gfx, input, sound } = g, loud = (k) => LEVELS[s[k]], mix = [s.mute ? 0 : loud('master'), loud('music'), loud('sound'), loud('nature')], key = mix.join();
    if (this.mixed !== key) { this.mixed = key; const [master, music, effects, nature] = mix; sound.mix({ master, music, sound: effects, nature }); }
    gfx.glow = GLOW[s.glow]; gfx.bright = BRIGHT[s.bright]; gfx.rich = COLOUR[s.colour]; gfx.sparkle = SPARKLES[s.sparkles]; if (gfx.msaa !== EDGES[s.edges] && this.edges !== s.edges) { gfx.msaa = EDGES[s.edges]; gfx.targets?.(); } this.edges = s.edges; g.softFlash = !s.flash; g.sunny = s.sunny; this.hooks.gov?.limits({ ...PICTURE[s.picture], flowers: FLOWERS[s.flowers], detail: DETAIL[s.detail], pace: PACE[s.pace] }); if (this.hooks.meter) this.hooks.meter(s.meter); set(this.root, '--big', String(BIG[s.big]));
    const conf = (slot, half) => { const k = slot + half, c = (this.confs ??= {})[k]; if (c && c.rev === s.rev && c.at === s.speed[slot] && c.flip === s.flip[slot]) return c; return (this.confs[k] = { rev: s.rev, at: s.speed[slot], speed: SPEED[s.speed[slot]], flip: s.flip[slot], ...(half ? { keys: { ...s.keys[half], menu: half === 'kb1' ? 'Escape' : 'Backspace' }, mouse: s.mouse } : { bind: s.pads[slot], swap: s.swap[slot] }) }); };
    for (const q of input.all?.() || []) { const p = g.players.find((o) => o.pad === q); q.conf = q.kind === 'keys' ? conf(p ? p.slot : 0, q.id) : p ? conf(p.slot, '') : null; }
    for (const p of g.players) { const c = p.cam; c.calm = s.calm[p.slot]; if (c.calm) c.shake = 0; c.far = FAR[s.far[p.slot]]; const turn = p.ui ? 0 : Math.sign(p.pad.wheel); if (turn) { p.pad.wheel = 0; this.changed({ id: 'far', quiet: true }, p, Math.max(1, Math.min(5, s.far[p.slot] + turn))); } }
    const own = input.owner?.(), who = own && g.players.find((p) => p.pad === own); if (input.free) input.free(!who || !!who.ui);
  }
  /** a setting was changed: keep it, and let the child hear or feel it */
  changed({ id, quiet }, p, to) {
    if (to !== undefined) this.set[id][p.slot] = to; saveSettings(store(), this.set); this.apply(); if (quiet) return;
    if (['master', 'music', 'sound', 'nature'].includes(id)) this.g.sound.sample(id); else { this.g.fx('click'); if (id === 'rumble') this.g.input.rumble(p.pad, 0.4, 0.7, 220); }
  }
  async wholeScreen() { // Windows and the browser may say no (the game may already have been opened that way): then the panel shows F11
    try { if (document.fullscreenElement) await document.exitFullscreen(); else if (wholeScreen()) this.stuck = true; else { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); navigator.keyboard?.lock?.(['Escape']).catch(() => { }); } } catch { this.stuck = true; }
  }

  // ------------------------------------------------------------ settings, from the pause menu or the title
  /** p: a player, or the title's stand-in. Returns 'back' or 'close' when it is time to go */
  settings(t, p, dt) {
    const g = this.g, pad = p.pad, h = pad.hit, m = t.sm, c = this.clicks(t), I = g.input, far = pad.id === 'kb1' ? I.kb2 : I.kb1;
    const dev = pad.kind === 'pad' ? { pad: true } : { half: pad.id, mouse: pad.mouse || !I.owner?.(), otherPlaying: g.players.some((q) => q.pad === far) };
    let raws = pad.raws; if (t.raw) { if (dev.pad) m.listen.t = 0; else raws = [t.raw]; t.raw = null; }
    if (!m.listen) { if (c.over && c.over !== m.sel) { m.sel = c.over; m.hold.reset(); } if (c.sel) { m.sel = c.sel; m.hold.reset(); m.hold.armed = true; } if (c.tab !== undefined) { m.tab = c.tab; m.sel = 'tabs'; m.note = null; g.fx('click'); } }
    const did = panelStep(m, { dt, nav: pad.navigate(dt) || c.nav, ok: h.ok || c.ok, down: pad.on.ok || c.down, no: h.no || c.no, menu: h.menu, prev: h.prev || c.prev, next: h.next || c.next, raws, set: c.set }, this.set, p.slot, dev);
    if (did === 'full') { this.wholeScreen(); g.fx('click'); } else if (did && did.id) this.changed(did, p);
    else if (['bound', 'swapped', 'same', 'reset'].includes(did)) { this.changed({ id: 'keys', quiet: true }, p); pad.swallow(); g.fx('pop'); } else if (did === 'move' || did === 'tab' || did === 'cancel') this.tick(p); else if (did === 'listen') g.fx('open');
    if (did === 'back' || did === 'close') return did;
    drawPanel(t, p, this.set, dev, { full: wholeScreen(), many: g.players.length > 1, stuck: this.stuck }); return null;
  }
  /** the title's own panel: whoever opened it is not in the game yet, so it speaks for the first seat */
  front(dt, n) {
    const g = this.g, all = g.input.all?.() || [], T = this.title;
    if (n) { if (this.desk) { this.desk.box.remove(); this.desk = null; } return; }
    if (!this.desk) {
      if (T.pressed === 'play') { T.pressed = null; const p = g.join(g.input.kb1); if (p) g.input.kb1.seat = p.slot; return; }
      const pad = T.pressed === 'gear' ? g.input.kb1 : all.find((q) => q.hit.gear); T.pressed = null; if (!pad) return;
      const box = el('div', 'tile front'); box.style.setProperty('--c', PLAYERS[0].css); const panel = el('div', 'card settings'); box.append(panel); this.root.append(box); pad.swallow();
      this.desk = { box, panel, sm: newPanel(), sig: '', p: { slot: 0, pad, brand: PLAYERS[0] } }; g.fx('open');
    }
    const t = this.desk; T.pressed = null; if (!t.p.pad.alive || this.settings(t, t.p, dt)) { t.p.pad.swallow(); t.box.remove(); this.desk = null; g.fx('close'); }
  }
  /** is this pad busy with the title's settings? Then its buttons do not join the game */
  holds(pad) { return this.desk?.p.pad === pad; }

  /** one step in a menu: a click you hear and just feel */
  tick(p) { this.g.fx('click'); this.g.input.rumble?.(p.pad, 0, 0.16 * RUMBLE[this.set.rumble[p.slot]], 28); }

  // ------------------------------------------------------------ panels
  panel(p, t, dt) {
    if (t.kind !== p.ui) {
      if (t.panel) t.panel.remove(); const from = t.kind; t.panel = null; t.map = null; t.ring = null; t.kind = p.ui; t.sig = ''; t.go = t.over = t.press = t.raw = null; t.menu = p.ui === 'menu' ? newMenu(from === 'settings' ? 'settings' : 'play') : null; t.sm = p.ui === 'settings' ? newPanel() : null; if (p.ui === 'dress') { p.past = []; if (p.fresh && !this.g.savedLooks[p.slot]) p.dressRow = LOOKS_ROW; p.fresh = false; } // a brand new doll starts with the ready-made looks
      if (p.ui) { t.panel = el('div', `card ${{ dress: 'dress', map: 'mapcard', settings: 'settings' }[p.ui] || 'menu'}`); t.box.append(t.panel); }
      if (p.ui === 'map') { t.map = this.maps.make(p.slot); t.panel.append(t.map.box, el('div', 'tips', `<span data-go="btn:no">${keyHTML(p.pad, 'no')}<i>✔️</i></span>`)); this.mapT = 0; }
    }
    const pad = p.pad, h = pad.hit, g = this.g;
    if (!p.ui) { if (!p.comet && h.menu) { p.ui = 'menu'; g.fx('open'); h.menu = false; } else if (h.map && !p.comet) { p.ui = 'map'; g.fx('open'); h.map = false; } return; }
    const close = () => { p.ui = null; g.fx('close'); pad.swallow(); g.dirtySave = true; };
    if (p.ui === 'settings') { const did = this.settings(t, p, dt); if (did === 'close') close(); else if (did) { p.ui = 'menu'; g.fx('close'); pad.swallow(); } return; }
    const c = this.clicks(t), nav = pad.navigate(dt) || c.nav;
    if (p.ui === 'map') { if (h.no || h.ok || h.menu || h.map || c.no) close(); return; }
    if (p.ui === 'dress') { this.dressInput(p, nav, close, c); if (p.ui === 'dress') drawDress(t, p, g); return; }

    if (c.over && c.over !== t.menu.sel) { t.menu.sel = c.over; t.menu.hold.reset(); } if (c.sel) { t.menu.sel = c.sel; t.menu.hold.reset(); t.menu.hold.armed = true; } // a fresh click may hold at once
    const did = menuStep(t.menu, { dt, nav, hit: h.ok || c.ok, down: pad.on.ok || c.down, back: h.no || c.no, menu: h.menu }, { allAwake: g.allAwake() });
    if (did === 'move') this.tick(p);
    else if (did === 'page') { g.fx('open'); pad.hit.ok = false; }
    else if (did === 'close') { close(); return; }
    else if (did === 'dress') { if (p.mode !== 'foot') g.unride(p); p.dance = -1; p.ui = 'dress'; p.dressRow = 4; g.fx('open'); pad.swallow(); return; }
    else if (did === 'map' || did === 'settings') { p.ui = did; g.fx('open'); pad.swallow(); return; }
    else if (did === 'leave') { pad.swallow(); g.fx('close'); g.leave(p); return; }
    else if (did === 'dodream') { g.newDream(); close(); return; }
    else if (did === 'doquit') { pad.swallow(); this.hooks.quit(); }
    drawMenu(t, p, g);
  }
  dressInput(p, nav, close, c = {}) {
    const g = this.g, h = p.pad.hit, unlocked = (k, id) => g.unlocked(k, id), go = (row) => { p.dressRow = row; this.tick(p); };
    if (c.row !== undefined) go(c.row); if (c.tab !== undefined) go(DRESS_TABS[c.tab].rows[0]); if (h.prev) go(stepTab(p.dressRow, -1)); if (h.next) go(stepTab(p.dressRow, 1));
    if (c.opt !== undefined && p.dressRow < GO_ROW) { const row = DRESS_ROWS[p.dressRow], o = dressOptions(row, unlocked)[c.opt]; if (o && !o.locked) this.wear(p, row.key, o.id); }
    if (nav === 'up' || nav === 'down') go(stepRow(p.dressRow, nav === 'down' ? 1 : -1));
    if ((nav === 'left' || nav === 'right') && p.dressRow < GO_ROW) this.change(p, DRESS_ROWS[p.dressRow], nav === 'right' ? 1 : -1);
    if (h.dice || c.dice) { this.keep(p); p.look = surprise(p.look, () => randomLook(Math.random), unlocked); g.dress('doll' + p.slot, p); g.fx('gift'); g.burst(p.x, p.y + 1, p.z, p.brand.color, 20, 3); g.dirtySave = true; }
    if ((h.gear || c.undo) && p.past?.length) { p.look = p.past.pop(); g.dress('doll' + p.slot, p); g.fx('whoosh'); g.dirtySave = true; } // nothing a child tries is ever lost
    if (h.ok || c.ok) { if (p.dressRow === GO_ROW) { p.dressRow = 4; close(); p.emote = 'cheer'; p.emoteT = 1.2; } else go(stepRow(p.dressRow, 1)); } else if (h.no || h.menu || c.no) close();
    p.view = p.ui === 'dress' ? DRESS_ROWS[p.dressRow]?.view || 'all' : null; // where the mirror looks
  }
  keep(p) { (p.past ||= []).push(p.look); if (p.past.length > 40) p.past.shift(); }
  change(p, row, d) { this.wear(p, row.key, stepOption(row, chosen(row, p.look), d, (k, id) => this.g.unlocked(k, id))); }
  wear(p, kind, id) {
    const g = this.g; if (chosen(DRESS_ROWS.find((r) => r.key === kind), p.look) === id) return; this.keep(p); p.look = dressed(p.look, kind, id);
    g.dress('doll' + p.slot, p); g.fx('pop'); g.dirtySave = true; if (kind === 'outfit' || kind === 'fabric' || kind === 'style') { p.hairV[2] += 3; g.burst(p.x, p.y + 0.7, p.z, p.brand.color, 8, 1.8); }
  }
}
