// Drawing the settings panel: four picture tabs, big rows, and the button chart. What it does is panelStep() in settings.js.
import { lookOf, keyName, mouseOf } from '../core/input.js';
import { keyHTML, mouseHTML } from './icons.js';
import { TABS, SETTINGS, ACTIONS, pageRows, valueOf } from './settings.js';
import { ringHTML, lightRing } from './title.js';
import { paint } from './dom.js';

const NOTES = { bound: ['👍', 'Got it'], swapped: ['🔁', 'Swapped'], same: ['👍', 'Already there'], reset: ['🌷', 'Back to normal'] };

function control(id, d, v) {
  if (d.kind === 'switch') return `<span class="switch${v ? ' on' : ''}"><u></u></span><span class="state">${v ? '✔️' : '✖️'}</span>`;
  if (d.kind === 'pick') return `<span class="picks">${d.words.map((w, k) => `<u class="${k === v ? 'on' : ''}" data-go="set:${id}:${k}">${w}</u>`).join('')}</span>`;
  const n = d.max - d.min + 1, from = d.min ? 0 : 1; // a level that can be nothing shows no steps lit
  return `<span class="pips">${Array.from({ length: n - from }, (_, k) => { const to = d.min + from + k; return `<u class="${to <= v ? 'on' : ''}" style="--h:${k}" data-go="set:${id}:${to}"></u>`; }).join('')}</span><span class="state">${v ? '' : d.tab === 'audio' ? '🔇' : '✖️'}</span>`;
}
/** t: { panel, sm, sig }, p: whoever's panel it is (slot, pad, brand), s: the settings, dev: as in settings.js, more: { full, many } */
export function drawPanel(t, p, s, dev, more) {
  const m = t.sm, pad = p.pad, tab = TABS[m.tab], rows = pageRows(tab.id, dev), value = (id) => (id === 'full' ? more.full : valueOf(s, id, p.slot));
  const sig = [m.tab, m.sel, m.note, m.listen?.act, lookOf(pad), s.rev, more.many, more.stuck, ...Object.keys(SETTINGS).filter((id) => SETTINGS[id].tab === tab.id).map(value)].join();
  if (t.sig !== sig) {
    t.sig = sig;
    const cell = (q) => { const on = q.id === m.sel ? ' on' : '', go = `data-go="sel:${q.id}"`;
      if (q.kind === 'bind') { const mb = mouseOf(pad, q.id); return `<div class="bind${on}" ${go}><span class="keys">${keyHTML({ ...pad, viaMouse: false }, q.id)}${mb ? mouseHTML(mb) : ''}</span><span class="what"><i>${q.icon}</i>${q.text}</span></div>`; }
      if (q.kind) return `<div class="crow${on}" ${go}><i>${q.icon}</i><span class="label">${q.text}${more.many && !q.own ? '<em>👯</em>' : ''}</span>${q.id === 'full' && more.stuck ? '<span class="cap">F11</span>' : ''}${control(q.id, q, value(q.id))}</div>`;
      return `<div class="foot${on}${q.hold ? ' hold' : ''}" ${go}><span class="pic">${q.hold ? ringHTML() : ''}<i>${q.icon}</i></span>${q.text}</div>`; };
    const body = rows.slice(1).map((r) => (r.length > 1 || r[0].kind === 'bind' ? `<div class="${r[0].kind === 'bind' ? 'binds' : 'feet'}">${r.map(cell).join('')}</div>` : cell(r[0]))).join('');
    const act = m.listen && ACTIONS.find((a) => a.id === m.listen.act), it = m.listen && (act || rows.flat().find((q) => q.id === m.listen.act)), note = NOTES[m.note];
    const over = it ? `<div class="listen"><i>${it.icon}</i><h3>${it.text}</h3><p>Press the new ${dev.pad ? 'button' : 'key'}</p><div><span class="cap">${dev.pad ? keyHTML(pad, 'menu').replace(/<[^>]+>/g, '') : keyName(dev.half === 'kb1' ? 'Escape' : 'Backspace')}</span><i>↩️</i></div></div>` : note ? `<div class="noted-ok"><i>${note[0]}</i>${note[1]}</div>` : '';
    const lock = tab.id === 'controls' ? `<span class="fixed">${keyHTML(pad, 'menu')}<i>🔒</i></span>` : ''; // the menu button never changes
    paint(t, `${tab.id}${m.listen ? 'l' : ''}`, `<header class="tabs${m.sel === 'tabs' ? ' on' : ''}"><b class="badge" style="--c:${p.brand.css}">${p.brand.glyph}</b><span data-go="btn:prev">${keyHTML(pad, 'prev')}</span>${TABS.map((q, k) => `<div class="tab${k === m.tab ? ' on' : ''}" data-go="tab:${k}"><i>${q.icon}</i><span>${q.text}</span></div>`).join('')}<span data-go="btn:next">${keyHTML(pad, 'next')}</span></header><div class="page ${tab.id}">${body}</div><div class="tips"><span>${keyHTML(pad, 'ok')}<i>${m.sel === 'reset' ? '✊' : '✔️'}</i></span><span data-go="btn:no">${keyHTML(pad, 'no')}<i>↩️</i></span>${lock}</div>${over}`);
    t.ring = t.panel.querySelector('.foot.on .ring');
  }
  if (t.ring) lightRing(t.ring, Math.min(1, m.hold.t / 0.8));
}
