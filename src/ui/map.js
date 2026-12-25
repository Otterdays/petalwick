// The map paints itself as you play. Pictures mark the seven lanterns and the places worth finding.
import { PLAYERS } from '../brand.js';
import { REGIONS, GT, HALF, SIZE } from '../world/terrain.js';
import { el, set } from './dom.js';
import { PLACE_SPOTS } from './logic.js';

const N = 512, M = SIZE / N, pct = (v) => ((v + HALF) / SIZE * 100).toFixed(2) + '%';

export class MapPainter {
  constructor(game, ground) {
    this.g = game; const s = GT / N, out = new Uint8ClampedArray(N * N * 4), W = game.world;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = (j * N + i) * 4, q = (Math.floor(j * s) * GT + Math.floor(i * s)) * 4, h = W.height((i + 0.5) * M - HALF, (j + 0.5) * M - HALF), k = 0.82 + 0.18 * ground[q + 3] / 255;
      if (h < -0.1) { const d = Math.min(1, -h / 5); out[o] = 158 - 60 * d; out[o + 1] = 232 - 40 * d; out[o + 2] = 236; } else for (let c = 0; c < 3; c++) out[o + c] = ground[q + c] * k;
      out[o + 3] = 255;
    }
    this.base = out; this.img = new ImageData(N, N); this.src = el('canvas'); this.src.width = this.src.height = N;
  }
  paint() {
    const o = this.img.data, b = this.base, p = this.g.paint.px;
    for (let k = 0; k < o.length; k += 4) {
      const a = Math.min(1, p[k + 3] / 130), l = b[k] * 0.3 + b[k + 1] * 0.55 + b[k + 2] * 0.15, sea = b[k + 2] === 236 && b[k + 1] > 190;
      for (let c = 0; c < 3; c++) { const s = sea ? b[k + c] : 62 + l * [0.70, 0.66, 0.76][c]; o[k + c] = sea ? b[k + c] : s + (b[k + c] * 0.62 + p[k + c] * 0.38 - s) * a; }
      o[k + 3] = 255;
    }
    this.src.getContext('2d').putImageData(this.img, 0, 0);
  }
  /** one map on screen. `owner` is the slot whose badge is drawn big, or null for the shared map */
  make(owner = null) {
    const box = el('div', 'map'), c = el('canvas'); c.width = c.height = 512; box.append(c);
    const mark = (cls, text, x, z) => { const i = el('i', cls, text); i.style.left = pct(x); i.style.top = pct(z); box.append(i); return i; };
    for (const s of PLACE_SPOTS) mark('spot', s.icon, s.x, s.z);
    const f = this.g.world.fountain; if (f) mark('spot', '⛲', f.x, f.z - 6);
    const icons = REGIONS.map((r) => mark('', r.icon, ...r.lantern));
    const who = PLAYERS.map((p) => { const b = el('b', '', p.glyph); b.style.setProperty('--c', p.css); b.hidden = true; box.append(b); return b; });
    return { box, c, icons, who, owner };
  }
  draw(m) {
    const x = m.c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(this.src, 0, 0, 512, 512);
    m.icons.forEach((i, k) => set(i, 'cls', this.g.awake[k] ? 'lit' : this.g.ready(k) ? 'lit ready' : ''));
    m.who.forEach((b, k) => {
      const p = this.g.players.find((q) => q.slot === k); set(b, 'hidden', !p); if (!p) return;
      set(b, 'cls', m.owner === k ? 'me' : ''); set(b, 'left', pct(p.x)); set(b, 'top', pct(p.z));
    });
  }
}
