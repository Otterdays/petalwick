// DOM layer. One tile per child. Everything is diffed by hand: a node is only touched when its text or class changes.
import { PLAYERS, OUTFITS, HAIRSTYLES, EXTRAS, WINGS, FABRIC, SKIN, HAIR, EYES, css } from '../brand.js';
import { REGIONS, GT, HALF, SIZE } from '../world/terrain.js'; import { LAYOUT, SPARE } from '../game/camera.js'; import { randomLook } from '../actors/doll.js'; import { STARS_PER_GIFT } from '../game/game.js'; import { label } from '../core/input.js'; import { wordmark, STAR } from './wordmark.js';
const el = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const set = (e, k, v) => { if (e['_' + k] !== v) { e['_' + k] = v; if (k === 'html') e.innerHTML = v; else if (k === 'text') e.textContent = v; else if (k === 'cls') e.className = v; else e.style.setProperty(k, v); } };

const ROWS = [
  { key: 'skin', icon: '🧴', dots: SKIN.map(css) }, { key: 'hair', icon: '💇‍♀️', list: HAIRSTYLES }, { key: 'hairCol', icon: '🎨', dots: HAIR.map(css) }, { key: 'eye', icon: '👁️', dots: EYES },
  { key: 'outfit', icon: '👗', list: OUTFITS }, { key: 'fabric', icon: '🧵', dots: FABRIC.map((f) => css(f[0])) }, { key: 'extra', icon: '🎀', list: EXTRAS }, { key: 'wings', icon: '🦋', list: WINGS },
];

export class UI {
  constructor(root, game, hooks) {
    this.root = root; this.g = game; this.hooks = hooks; this.tiles = new Map(); this.titleEl = el('div', 'title', `<div class="mark">${wordmark()}<p style="font-size:2.7vh">Everywhere you go, something blooms.</p></div><div class="titlefoot"><div class="who">${PLAYERS.map((p) => `<b style="--c:${p.css}">${p.glyph}</b>`).join('')}</div><div class="start"><span class="key" style="--c:#17C3A2">A</span><span>Press to play</span></div></div>`); root.append(this.titleEl);
    this.v = el('div', 'bar v off'); this.h = el('div', 'bar h off'); this.stars = el('div', 'stars'); this.joinEl = el('div', 'joinhint'); this.spare = el('div', 'tile spare'); this.spareMap = this.makeMap(); this.spare.append(this.spareMap.box); root.append(this.v, this.h, this.stars, this.joinEl, this.spare); this.place(this.spare, SPARE); this.stars.hidden = this.joinEl.hidden = this.spare.hidden = true;
    this.baseMap(); this.mapT = 0;
  }
  place(e, [x, y, w, h]) { set(e, 'left', x * 100 + '%'); set(e, 'top', y * 100 + '%'); set(e, 'width', w * 100 + '%'); set(e, 'height', h * 100 + '%'); }
  tile(p) {
    let t = this.tiles.get(p.slot); if (t) return t; const box = el('div', 'tile'); box.style.setProperty('--c', p.brand.css);
    t = { box, hint: el('div', 'hint off'), place: el('div', 'place off'), meter: el('div', 'meter off', '<i></i>'), count: el('div', 'count'), panel: null, kind: null }; box.append(t.meter, t.place, t.hint, t.count); this.root.append(box); this.tiles.set(p.slot, t); return t;
  }

  update(dt) {
    const g = this.g, P = g.players, n = P.length, V = g.views; for (const e of g.events.splice(0)) this.event(e);
    set(this.titleEl, 'cls', n ? 'title off' : 'title'); this.stars.hidden = !n; set(this.root, 'cls', V.merged ? 'merged' : ''); if (n) { const h = `${STAR}<span>${g.stars} / ${STARS_PER_GIFT}</span>`; if (this.stars._html !== h) { set(this.stars, 'html', h); this.stars.classList.remove('bump'); void this.stars.offsetWidth; this.stars.classList.add('bump'); } }
    set(this.stars, 'top', n > 2 && !V.merged ? '50%' : '1.6vh'); set(this.stars, 'translate', n > 2 && !V.merged ? '-50% -50%' : '-50% 0');
    set(this.v, 'cls', n > 1 && V.t < 0.92 ? 'bar v' : 'bar v off'); set(this.h, 'cls', n > 2 && V.t < 0.92 ? 'bar h' : 'bar h off'); const op = String(Math.round((1 - (V.e || 0)) * 10) / 10); set(this.v, 'opacity', V.t < 0.92 && n > 1 ? op : '0'); set(this.h, 'opacity', V.t < 0.92 && n > 2 ? op : '0');
    const waiting = g.input.all().filter((q) => q.kind === 'pad' && q.alive && !P.some((p) => p.pad === q)); this.joinEl.hidden = !(n && n < 4 && waiting.length); if (!this.joinEl.hidden) set(this.joinEl, 'html', `<span class="key">${label(waiting[0], 'jump')}</span> Join in!`);
    this.spare.hidden = n !== 3; if (n === 3) set(this.spare, 'opacity', V.t > 0.02 ? '0' : '1');
    for (const [slot, t] of this.tiles) if (!P.some((p) => p.slot === slot)) { t.box.remove(); this.tiles.delete(slot); }
    P.forEach((p, k) => {
      const t = this.tile(p), r = V.merged ? [k / n, 0, 1 / n, 1] : LAYOUT[n][k]; this.place(t.box, r); const tall = (r[2] * innerWidth) / (r[3] * innerHeight) < 1.15; set(t.box, 'cls', tall ? 'tile tall' : 'tile');
      const q = p.prompt; if (q && !p.ui) set(t.hint, 'html', `<span class="key">${label(p.pad, q.btn)}</span><em>${q.icon}</em><span>${q.text}</span>`); set(t.hint, 'cls', q && !p.ui ? 'hint' : 'hint off');
      if (p.region >= 0 && !p.ui) { const v = Math.round(g.progress(p.region) * 100); set(t.meter, '--p', String(v)); set(t.meter.firstChild, 'text', REGIONS[p.region].icon); set(t.meter, 'cls', v >= 100 ? 'meter full' : 'meter'); } else set(t.meter, 'cls', 'meter off');
      if (t.placeT > 0 && (t.placeT -= dt) <= 0) set(t.place, 'cls', 'place off');
      this.panel(p, t, dt); if (!p.pad.alive !== !!t.gone) { if (!p.pad.alive) { t.gone = el('div', 'gone', `<span style="font-size:2em">${p.brand.glyph}</span><span>Controller is napping</span><span>Press any button to wake it</span>`); t.box.append(t.gone); } else { t.gone.remove(); t.gone = null; } }
    });
    if ((this.mapT -= dt) < 0) { this.mapT = 0.5; const open = [...this.tiles.values()].filter((t) => t.map).map((t) => t.map); if (n === 3 && !V.merged) open.push(this.spareMap); if (open.length) { this.paintMap(); for (const m of open) this.drawMap(m); } }
  }

  event(e) {
    const g = this.g, toast = (html, col) => { const b = el('div', 'big', html); b.style.setProperty('--c', col || 'var(--rose)'); this.root.append(b); setTimeout(() => b.remove(), 4600); };
    if (e.type === 'region') { const t = this.tile(e.p); set(t.place, 'text', `${REGIONS[e.k].icon} ${REGIONS[e.k].name}`); set(t.place, 'cls', 'place'); t.placeT = 2.4; }
    if (e.type === 'awake') toast(`<h1>${REGIONS[e.k].icon} ${REGIONS[e.k].name} is awake!</h1><p>${e.all ? 'The whole island is blooming!' : 'New friends have come to play'}</p>`, css(REGIONS[e.k].color));
    if (e.type === 'gift') { const G = e.g, name = !G ? 'A shower of stars!' : G[0] === 'fabric' ? 'New dress colours' : [...OUTFITS, ...EXTRAS, ...WINGS].find((q) => q.id === G[1]).name + (G[0] === 'wings' ? ' Wings' : ''); toast(`<h1>🎁 ${name}</h1><p>${G ? 'Now in everyone’s wardrobe' : 'You found every gift'}</p>`, '#FFCB57'); }
    if (e.type === 'count') { const who = e.all ? [this.tiles.get(g.players[0].slot)] : [this.tiles.get(e.p.slot)]; for (const t of who) if (t) { t.count.textContent = e.n; t.count.classList.remove('pop'); void t.count.offsetWidth; t.count.classList.add('pop'); } }
  }
  polaroid(url, text) { const b = el('div', 'pola'), i = el('img'); i.src = url; i.alt = 'Your photo'; const p = el('p'); p.textContent = text; b.append(i, p); this.root.append(b); setTimeout(() => { b.remove(); URL.revokeObjectURL(url); }, 3600); }

  // ------------------------------------------------------------ panels
  panel(p, t, dt) {
    if (t.kind !== p.ui) { if (t.panel) t.panel.remove(); t.panel = null; t.map = null; t.kind = p.ui; t.sig = ''; if (p.ui) { t.panel = el('div', `card ${p.ui === 'dress' ? 'dress' : p.ui === 'map' ? 'mapcard' : 'menu'}`); t.box.append(t.panel); } if (p.ui === 'map') { t.map = this.makeMap(); t.panel.append(t.map.box); this.mapT = 0; } p.sel = 0; }
    const pad = p.pad, h = pad.hit, g = this.g;
    if (!p.ui) { if (!p.comet && h.menu) { p.ui = 'menu'; g.fx('open'); h.menu = false; } else if (h.map && !p.comet) { p.ui = 'map'; g.fx('open'); h.map = false; } return; }
    const nav = pad.navigate(dt), close = () => { p.ui = null; g.fx('close'); pad.swallow(); g.dirtySave = true; };
    if (p.ui === 'map') { if (h.back || h.jump || h.menu || h.map) close(); return; }
    if (p.ui === 'dress') {
      if (nav === 'up' || nav === 'down') { p.dressRow = (p.dressRow + (nav === 'down' ? 1 : -1) + ROWS.length + 1) % (ROWS.length + 1); g.fx('click'); }
      if ((nav === 'left' || nav === 'right') && p.dressRow < ROWS.length) { this.change(p, ROWS[p.dressRow], nav === 'right' ? 1 : -1); }
      if (h.dance) { let q; do { q = randomLook(Math.random); } while (!g.unlocked('outfit', q.outfit) || !g.unlocked('fabric', q.fabric) || !g.unlocked('extra', q.extra) || !g.unlocked('wings', q.wings)); q.skin = p.look.skin; p.look = q; g.dress('doll' + p.slot, p); g.fx('gift'); g.burst(p.x, p.y + 1, p.z, p.brand.color, 20, 3); }
      if (h.jump) { if (p.dressRow === ROWS.length) { p.dressRow = 4; close(); p.emote = 'cheer'; p.emoteT = 1.2; } else { p.dressRow++; g.fx('click'); } } else if (h.back || h.menu) close();
      const sig = JSON.stringify(p.look) + p.dressRow + g.gifts; if (p.ui && t.sig !== sig) { t.sig = sig; t.panel.innerHTML = ROWS.map((r, k) => { const on = k === p.dressRow, v = p.look[r.key]; return `<div class="row${on ? ' on' : ''}"><i>${r.icon}</i>${r.dots ? `<div class="dots">${r.dots.map((c, q) => (r.key !== 'fabric' || g.unlocked('fabric', q) ? `<b class="${q === v ? 'on' : ''}" style="--k:${c}"></b>` : '')).join('')}</div>` : `<div class="pick"><u>◀</u><span>${r.list.find((q) => q.id === v).name}</span><u>▶</u></div>`}</div>`; }).join('') + `<div class="go${p.dressRow === ROWS.length ? ' on' : ''}">Go play! ✨</div><div class="tips"><span><span class="key">${label(pad, 'dance')}</span> Surprise me</span><span><span class="key">${label(pad, 'back')}</span> Done</span></div>`; }
      return;
    }
    const items = [['▶️', 'Keep playing', close], ['👗', 'Dress up', () => { if (p.mode !== 'foot') g.unride(p); p.dance = -1; p.ui = 'dress'; p.dressRow = 4; g.fx('open'); pad.swallow(); }], ['🗺️', 'Map', () => { p.ui = 'map'; pad.swallow(); }], [g.sound.musicOn ? '🎵' : '🔇', g.sound.musicOn ? 'Music is on' : 'Music is off', () => { g.sound.musicOn = !g.sound.musicOn; }]];
    if (g.awake.every(Boolean)) items.push(['🌙', 'Hold: a new dream', () => { g.newDream(); close(); }, true]); items.push(['👋', 'Hold: stop playing', () => { g.leave(p); }, true], ['🏠', 'Hold: close Petalwick', () => this.hooks.quit(), true]);
    if (nav === 'up' || nav === 'down') { p.sel = (p.sel + (nav === 'down' ? 1 : -1) + items.length) % items.length; p.holdT = 0; g.fx('click'); }
    if (h.back || h.menu) { close(); return; } const it = items[p.sel]; if (it[3]) { p.holdT = pad.on.jump && p.armed ? (p.holdT || 0) + dt : 0; if (!pad.on.jump) p.armed = true; } else p.armed = false;
    const sig = p.sel + items.map((i) => i[0] + i[1]).join(); if (t.sig !== sig) { t.sig = sig; t.panel.innerHTML = `<h2 style="color:var(--c)">${p.brand.glyph}</h2>` + items.map((i, k) => `<div class="row${k === p.sel ? ' on' : ''}"><s></s><i>${i[0]}</i><span>${i[1]}</span></div>`).join(''); }
    if (it[3]) { const s = t.panel.querySelector('.row.on s'); if (s) s.style.transform = `scaleX(${Math.min(1, p.holdT / 1.2)})`; if (p.holdT > 1.2) { p.holdT = 0; p.armed = false; it[2](); } } else if (h.jump) { pad.hit.jump = false; it[2](); }
  }
  change(p, r, d) {
    const g = this.g, v = p.look[r.key], kind = r.key; let list = r.list ? r.list.map((q) => q.id) : r.dots.map((_, k) => k); list = list.filter((id) => g.unlocked(kind, id)); const k = (list.indexOf(v) + d + list.length) % list.length; p.look = { ...p.look, [r.key]: list[k] };
    g.dress('doll' + p.slot, p); g.fx('pop'); g.dirtySave = true; if (kind === 'outfit' || kind === 'fabric') { p.hairV[2] += 3; g.burst(p.x, p.y + 0.7, p.z, p.brand.color, 8, 1.8); }
  }

  // ------------------------------------------------------------ the map paints itself as you play
  baseMap() { const n = 256, s = GT / n, src = this.hooks.ground, out = new Uint8ClampedArray(n * n * 4), W = this.g.world; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, q = (Math.floor(j * s) * GT + Math.floor(i * s)) * 4, h = W.height((i + 0.5) * 2 - HALF, (j + 0.5) * 2 - HALF), k = 0.82 + 0.18 * src[q + 3] / 255; if (h < -0.1) { const d = Math.min(1, -h / 5); out[o] = 158 - 60 * d; out[o + 1] = 232 - 40 * d; out[o + 2] = 236; } else for (let c = 0; c < 3; c++) out[o + c] = src[q + c] * k; out[o + 3] = 255; } this.base = out; this.mapImg = new ImageData(n, n); this.mapSrc = el('canvas'); this.mapSrc.width = this.mapSrc.height = n; }
  paintMap() { const o = this.mapImg.data, b = this.base, p = this.g.paint.px; for (let k = 0; k < o.length; k += 4) { const a = Math.min(1, p[k + 3] / 130), l = (b[k] * 0.3 + b[k + 1] * 0.55 + b[k + 2] * 0.15), sea = b[k + 2] === 236 && b[k + 1] > 190; for (let c = 0; c < 3; c++) { const s = sea ? b[k + c] : 62 + l * [0.70, 0.66, 0.76][c]; o[k + c] = sea ? b[k + c] : s + (b[k + c] * 0.62 + p[k + c] * 0.38 - s) * a; } o[k + 3] = 255; } this.mapSrc.getContext('2d').putImageData(this.mapImg, 0, 0); }
  makeMap() { const box = el('div', 'map'), c = el('canvas'); c.width = c.height = 512; box.append(c); const at = (x, z) => `left:${(x + HALF) / SIZE * 100}%;top:${(z + HALF) / SIZE * 100}%`; const icons = REGIONS.map((r) => { const i = el('i', '', r.icon); i.style.cssText = at(...r.lantern); box.append(i); return i; }), who = PLAYERS.map((p) => { const b = el('b', '', p.glyph); b.style.setProperty('--c', p.css); b.hidden = true; box.append(b); return b; }); return { box, c, icons, who }; }
  drawMap(m) { const x = m.c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(this.mapSrc, 0, 0, 512, 512); m.icons.forEach((i, k) => set(i, 'cls', this.g.awake[k] || this.g.ready(k) ? 'lit' : '')); m.who.forEach((b, k) => { const p = this.g.players.find((q) => q.slot === k); b.style.display = p ? '' : 'none'; b.hidden = !p; if (p) { b.style.left = (p.x + HALF) / SIZE * 100 + '%'; b.style.top = (p.z + HALF) / SIZE * 100 + '%'; } }); }
}
