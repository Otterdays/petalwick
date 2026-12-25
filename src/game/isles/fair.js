// Starspin Fair: what happens on it. A comet coaster, sky swings, teacups, a swan boat, bumper clouds,
// a skating ring, a big top, balloons, treats and fireworks. Nothing is lost, nothing is timed, nobody can fail.
import { ISLE } from '../../world/isles/fair-plan.js';
import { Coaster } from './fair-coaster.js';
import { Swings, Cups, Boat, Clouds } from './fair-rides.js';
import { Play } from './fair-play.js';
import { buildCars, buildSwings, buildRides, buildBits } from './fair-models.js';
import { FLOAT, rowTint, sparkle } from './fair-ride.js';

export const ROWS = [118, 119, 120, 121]; // bone rows of this isle
const [TRAIN, SWING, TURN, SMALL] = ROWS;

export class Fair {
  constructor(game) {
    this.g = game; this.t = 0;
    this.coaster = new Coaster(this, TRAIN); this.swings = new Swings(this, SWING);
    this.cups = new Cups(this, TURN); this.boat = new Boat(this, TURN, 4); this.clouds = new Clouds(this, SMALL);
    this.rides = [this.coaster, this.swings, this.cups, this.boat, this.clouds];
    this.play = new Play(this);
  }
  /** make rigged meshes: G.setMesh(name, packRigged()) */
  build(G) {
    for (const [name, make] of [['faircars', buildCars], ['fairswings', buildSwings], ['fairrides', buildRides], ['fairbits', buildBits]]) { G.setMesh(name, make(1)); G.setMesh(name + 'L', make(0.5)); }
  }
  /** busy: a child is within 130 m. Do nothing dear when nobody is */
  update(dt, busy) {
    this.t += dt;
    if (!busy && !this.rides.some((r) => r.riders())) return;
    rowTint(this.g.gfx.bones, SMALL, 0.3 + (this.g.env?.night || 0) * 0.6);
    for (const r of this.rides) r.update(dt, busy);
    this.play.update(dt, busy, SMALL);
    for (const p of this.g.players) { // just hopped off: down as softly as a feather
      if (!p.fairFloat) continue;
      if (p.mode !== 'foot' || p.grounded || p.comet) { p.fairFloat = false; continue; }
      if (p.vy < -FLOAT) p.vy = -FLOAT;
      if (Math.random() < dt * 9) sparkle(this.g, p.x, p.y + 0.4, p.z, p.brand.color, 1, 0.9);
    }
  }
  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) {
    for (const r of this.rides) r.offer(p, put);
    this.play.offer(p, put);
  }
  draw(D) {
    const c = this.coaster.spot(), s = this.swings.spot(), a = this.cups.spot(), mid = [ISLE.x + 16, a[1] + 1, ISLE.z + 18];
    D.push(
      { mesh: 'faircars', low: 'faircarsL', rows: [TRAIN], spots: [c], r: 6, near: 45, far: 420 },
      { mesh: 'fairswings', low: 'fairswingsL', rows: [SWING], spots: [[s[0], s[1] - 2, s[2]]], r: 9, near: 45, far: 320 },
      { mesh: 'fairrides', low: 'fairridesL', rows: [TURN], spots: [mid], r: 30, near: 50, far: 260 },
      { mesh: 'fairbits', low: 'fairbitsL', rows: [SMALL], spots: [[ISLE.x, 6, ISLE.z]], r: 110, near: 70, far: 230 },
    );
  }
}
