// The title screen, over the live island: who is ready, which button plays, and the one grown-up thing.
// Any jump or menu button joins at once (src/main.js), so nothing here may stand in a child's way.
import { PLAYERS } from '../brand.js';
import { el, set } from './dom.js';
import { keyHTML } from './icons.js';
import { TitleQuit } from './logic.js';
import { wordmark } from './wordmark.js';

export const PETALS = 10;
export const ringHTML = () => `<span class="ring">${Array.from({ length: PETALS }, (_, k) => `<i style="--a:${k * 360 / PETALS}deg"></i>`).join('')}</span>`;
export const lightRing = (ring, t) => { const n = Math.floor(t * PETALS + 0.001); if (ring._n === n) return; ring._n = n; for (let k = 0; k < PETALS; k++) set(ring.children[k], 'cls', k < n ? 'lit' : ''); };

export class Title {
  constructor(root, hooks) {
    this.hooks = hooks; this.quit = new TitleQuit(); this.gone = false;
    const seat = (p) => `<div class="seat" style="--c:${p.css}"><b>${p.glyph}</b><s>🎮</s></div>`;
    this.el = el('div', 'title', `<div class="mark">${wordmark()}<p>Everywhere you go, something blooms.</p></div>
      <div class="titlefoot"><div class="who">${PLAYERS.map(seat).join('')}</div>
      <div class="start hot" data-title="play"><span class="keys"></span><i>▶️</i><span>Press to play</span></div></div>
      <div class="gear hot" data-title="gear"><span class="keys"></span><i>⚙️</i><span>Settings</span></div>
      <div class="grown hot" data-title="quit"><span class="keys"></span><span class="house">${ringHTML()}<i>🏠</i></span><span class="words">Hold to close</span></div>`);
    root.append(this.el);
    const q = (s) => this.el.querySelector(s);
    this.seats = [...this.el.querySelectorAll('.seat')]; this.play = q('.start .keys'); this.grown = q('.grown'); this.grownKey = q('.grown .keys'); this.gearKey = q('.gear .keys'); this.pressed = null; this.mouseQuit = false;
    this.el.addEventListener('pointerdown', (e) => { const h = e.target.closest('.hot'); if (!h || e.button) return; if (h.dataset.title === 'quit') this.mouseQuit = true; else this.pressed = h.dataset.title; });
    for (const ev of ['pointerup', 'blur']) addEventListener(ev, () => { this.mouseQuit = false; }); this.words = q('.grown .words'); this.ring = q('.ring');
  }
  /** busy: somebody has the settings open on top, so nothing here listens */
  update(dt, g, show, busy = false) {
    set(this.el, 'cls', show ? 'title' : 'title off'); if (!show) { this.quit.reset(); this.pressed = null; return; }
    const all = g.input.all(), pads = all.filter((q) => q.kind === 'pad' && q.alive);
    this.seats.forEach((s, k) => set(s, 'cls', k < pads.length ? 'seat ready' : 'seat'));
    const hands = pads.length ? pads : [g.input.kb1], seen = new Set(), shown = hands.filter((q) => !seen.has(q.family) && seen.add(q.family)).slice(0, 2); // the buttons this family's own controllers have
    set(this.play, 'html', shown.map((q) => keyHTML(q, 'ok')).join('')); set(this.grownKey, 'html', keyHTML(hands[0], 'no')); set(this.gearKey, 'html', keyHTML(hands[0], 'gear'));
    if (this.quit.step(dt, !busy && (this.mouseQuit || all.some((q) => q.on.no))) && !this.gone) { this.gone = true; this.hooks.quit(); }
    set(this.grown, 'cls', this.quit.sure > 0 ? 'grown hot asking' : this.quit.progress > 0 ? 'grown hot holding' : 'grown hot');
    set(this.words, 'text', this.quit.sure > 0 ? 'Hold again to close' : 'Hold to close'); lightRing(this.ring, this.quit.progress);
  }
}
