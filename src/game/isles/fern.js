// Fernwild Isle: what happens on it. The animals are in fern-beasts.js, the things to do in fern-play.js.
// Up to five children: everything loops over whoever is here, by p.slot and p.brand.
import { hex } from '../../brand.js';
import { buildBig, buildTrike, buildStego, TRIKE_BONES } from '../../actors/dinos.js';
import { buildChicks, buildFlyer, buildEggs, buildBabies, FLY_BONES, EGGS, EGG_BONES } from '../../actors/fern-little.js';
import { rowHead } from '../../actors/fern-rig.js';
import { LongNeck, Trike, Stego, Chicks, Flyer } from './fern-beasts.js';
import { Nest, Drums, MudSlide, Hill } from './fern-play.js';

export const ROWS = [122, 123, 124, 125]; // bone rows of this isle
const SHINE = 0.9;                        // how brightly eyes and jewels shine
/** mesh name -> how to make it at detail q. Bone numbers follow the rows' sharing: see fern-beasts.js */
export const MESHES = {
  fernBig: (q) => buildBig(q), fernTrike: (q) => buildTrike(q, 0), fernStego: (q) => buildStego(q, TRIKE_BONES.length),
  fernChicks: (q) => buildChicks(q), fernFlyer: (q) => buildFlyer(q, 0), fernEggs: (q) => buildEggs(q, FLY_BONES.length), fernBabies: (q) => buildBabies(q, FLY_BONES.length + EGGS * EGG_BONES.length),
};

export class Fern {
  constructor(game) {
    this.g = game; this.rows = ROWS; this.t = 0; this.party = 0; this.awake = false;
    this.isle = null; this.x = 131; this.z = -325;
    this.LEAFY = hex('#7FDB8C'); this.MUDDY = hex('#C9897F'); this.WATER = hex('#9BE4F6');
  }
  /** the isle is handed to us after the constructor, so the animals are made when it is known */
  wake() {
    this.x = this.isle.x; this.z = this.isle.z;
    this.big = new LongNeck(this); this.trike = new Trike(this); this.stego = new Stego(this); this.chicks = new Chicks(this); this.flyer = new Flyer(this);
    this.nest = new Nest(this); this.drums = new Drums(this); this.slide = new MudSlide(this); this.hill = new Hill(this);
    this.parts = [this.drums, this.big, this.trike, this.stego, this.chicks, this.flyer, this.nest, this.slide, this.hill];
  }
  /** make rigged meshes: G.setMesh(name, packRigged()) */
  build(G) {
    if (!this.parts) this.wake();
    for (const [name, make] of Object.entries(MESHES)) { G.setMesh(name, make(1)); G.setMesh(name + 'L', make(0.5)); }
    this.update(0, true); this.awake = false;
  }

  // ------------------------------------------------------------ shared by all of them
  anyNear(x, z, r) { for (const p of this.g.players) if (Math.hypot(p.x - x, p.z - z) < r) return p; return null; }
  tone(f, len, vol, type = 'sine', delay = 0, slide = 0) {
    const s = this.g.sound;
    if (s.ctx && s.ctx.state === 'running') s.tone(f, s.ctx.currentTime + delay, len, vol, { type, to: s.sfx, slide });
  }
  jingle(semis, gap = 0.09, vol = 0.1) { semis.forEach((n, k) => this.tone(523.25 * Math.pow(2, n / 12), 0.55, vol, 'triangle', k * gap)); }
  bit(x, y, z, col, shape, vx = 0, vy = 1, vz = 0, size = 0.24, life = 1, g = 0) { this.g.gfx.spawn(x, y, z, vx, vy, vz, { size, col, life, shape, g, add: 0.15, spin: 3 }); }
  puffs(x, y, z, col, n = 8, v = 1.6, size = 0.24, shape = 0) {
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + Math.random(); this.g.gfx.spawn(x, y, z, Math.cos(a) * v, 0.5 + Math.random() * v, Math.sin(a) * v, { size, col, life: 0.7, shape, g: 2.5, add: 0.1 }); }
  }
  hearts(x, y, z, col, n = 6) { for (let k = 0; k < n; k++) this.g.gfx.spawn(x + (Math.random() - 0.5) * 0.7, y, z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, 1 + Math.random(), (Math.random() - 0.5) * 0.7, { size: 0.3, col, life: 1.5, shape: 2, add: 0.1, delay: k * 0.08 }); }
  /** dancing: a bounce on the beat, a sway and a nod. body, head and tail are bone numbers */
  boogie(r, body, head, tail, k) {
    const beat = this.g.sound.beat(), up = Math.abs(Math.sin(beat * Math.PI)), side = Math.sin(beat * Math.PI);
    r.oy[body] += up * 0.3 * k; r.rz[body] += side * 0.13 * k; r.rx[body] += up * 0.05 * k;
    r.ry[head] += side * 0.4 * k; r.rx[head] += Math.max(0, Math.cos(beat * Math.PI * 2)) * 0.22 * k; r.rz[head] -= side * 0.2 * k;
    r.ry[tail] += side * 0.7 * k;
  }

  // ------------------------------------------------------------ every frame
  /** busy: a child is within 130 m. Do nothing dear when nobody is */
  update(dt, busy) {
    if (!this.parts) this.wake();
    if (!busy) { this.awake = false; return; }
    this.awake = true; this.t += dt;
    this.big.dance = Math.max(0, Math.min(1, (this.big.dance || 0) + (this.party > 0 && !this.big.riders.length ? dt : -dt)));
    for (const row of ROWS) rowHead(this.g.gfx.bones, row, SHINE);
    for (const part of this.parts) part.update(dt);
  }
  /** put(x, y, z, reach, { icon, text, go }) in world coordinates */
  offer(p, put) { if (this.parts) for (const part of this.parts) part.offer?.(p, put); }
  draw(D, blob) { if (this.parts && this.awake) for (const part of this.parts) part.draw?.(D, blob); }
}
