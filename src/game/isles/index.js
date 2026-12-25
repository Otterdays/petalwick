// What happens on the far isles. An isle sleeps while nobody is near it.
import { ISLES } from '../../world/isles/land.js';
import { Sweet } from './sweet.js';
import { Linden } from './linden.js';
import { Moon } from './moon.js';
import { Coral } from './coral.js';
import { Fair } from './fair.js';
import { Fern } from './fern.js';
import { nobody } from '../../core/guard.js';

const MADE = { sweet: Sweet, linden: Linden, moon: Moon, coral: Coral, fair: Fair, fern: Fern }, NEAR = 130;

export class Isles {
  constructor(game) { this.g = game; this.all = ISLES.map((i) => { const s = game.guard.run(`isle ${i.id}`, () => new MADE[i.id](game)) || nobody(); s.isle = i; s.busy = false; return s; }); }
  each(f) { for (const s of this.all) this.g.guard.run(`isle ${s.isle.id}`, () => f(s)); } // an isle that breaks sleeps alone
  build(G) { this.each((s) => s.build(G)); }
  update(dt) { this.each((s) => { s.busy = this.g.players.some((p) => Math.hypot(p.x - s.isle.x, p.z - s.isle.z) < NEAR); s.update(dt, s.busy); }); }
  offer(p, put) { this.each((s) => { if (s.busy) s.offer(p, put); }); }
  draw(D, blob) { this.each((s) => { if (s.busy) s.draw(D, blob); }); }
}
