// Drawing the pause menu. What the buttons do is menuStep() in logic.js. data-go says what a mouse click on it does (ui.js).
import { PLAYERS } from '../brand.js';
import { lookOf } from '../core/input.js';
import { keyHTML } from './icons.js';
import { paint } from './dom.js';
import { menuRows } from './logic.js';
import { ringHTML, lightRing } from './title.js';

const badge = (p) => `<b class="badge" style="--c:${p.css}">${p.glyph}</b>`;
const foot = (pad, holding, home) => `<div class="tips"><span>${keyHTML(pad, 'ok')}<i>${holding ? '✊' : '✔️'}</i></span><span data-go="btn:no">${keyHTML(pad, 'no')}<i>${home ? '▶️' : '↩️'}</i></span></div>`;

export function drawMenu(t, p, g) {
  const m = t.menu, pad = p.pad, rows = menuRows(m.page, { allAwake: g.allAwake() }), sel = rows.flat().find((q) => q.id === m.sel);
  const sig = [m.page, m.sel, rows.flat().length, lookOf(pad), g.players.length].join();
  if (t.sig !== sig) {
    t.sig = sig;
    const sure = m.page === 'quit' ? `<div class="sure"><i>🏠</i>${g.players.length > 1 ? `<div>${g.players.map((q) => badge(PLAYERS[q.slot])).join('')}</div>` : ''}<h3>Stop for everyone?</h3></div>` : m.page === 'dream' ? `<div class="sure"><i>🌙</i><h3>Put the island to sleep?</h3></div>` : '';
    const body = sure + rows.map((row, r) => `<div class="mrow">${row.map((q) => `<div class="mtile${m.page === 'main' && r === 0 ? ' wide' : ''}${q.hold ? ' hold' : ''}${q.id === m.sel ? ' on' : ''}" data-go="sel:${q.id}"><span class="pic">${q.hold ? ringHTML() : ''}<i>${q.icon}</i></span><span>${q.text}</span></div>`).join('')}</div>`).join('');
    paint(t, m.page, `<header>${badge(p.brand)}</header>${body}${foot(pad, !!sel?.hold, m.page === 'main')}`);
    t.ring = t.panel.querySelector('.mtile.on .ring');
  }
  if (t.ring) lightRing(t.ring, sel?.hold ? Math.min(1, m.hold.t / sel.hold) : 0);
}
