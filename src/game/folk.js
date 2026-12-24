// More neighbours: strolling the roads, chatting, dancing at the stage, playing ring-a-roses, watching the water.
// They wave, trade high fives, step out of the way of cars and love a parade. Where they live is in src/world/life.js.
import { clamp, damp, dampAngle, rng, TAU } from '../core/math.js';
import { C } from '../brand.js';
import { Rig } from '../actors/rig.js';
import { DOLL, B, buildDoll, paintFace, randomLook, stride } from '../actors/doll.js';
import { POSES } from '../actors/poses.js';
import { layoutLife, strollAt } from '../world/life.js';

export const FOLK_ROW = 64;                 // bone rows 64..95, one each
const LOOKS = 14;                           // different neighbours; each look is worn by two, far apart
const PACE = 1.25;                          // strolling, metres a second
const AWAKE = 95;                           // nobody further than this from every child needs to move
const HELLO = 4, STOP = 2.6, SHY = 14;      // who they greet, how long they stop, and how long until they stop again
const DETAIL = 6;                           // nearer than this they are drawn with all their curls
const at3 = [0, 0, 0];

export class Folk {
  constructor(game) {
    this.g = game; const W = game.world; this.life = W.life ||= layoutLife(W);
    this.looks = Array.from({ length: LOOKS }, (_, k) => ({ look: { ...randomLook(rng(k * 137 + 41)), buddy: 'none' }, faceTex: null }));
    this.list = this.life.folk.map((f, k) => {
      const n = { ...f, look: this.looks[k % LOOKS].look, wears: k % LOOKS, about: f, rig: new Rig(DOLL, FOLK_ROW + k), seed: k * 1.9, lead: null, phase: k, u: f.at || 0, stop: 0, shy: 0, joy: 0, size: f.small ? 0.8 : 0.96 + (k % 4) * 0.035, d: 1e9 };
      if (f.does === 'stroll') { strollAt(W.T.roads[f.road], n.u, n.way, at3); [n.x, n.z, n.yaw] = at3; } n.hx = n.x; n.hz = n.z; n.yaw ??= 0; n.y = W.surface(n.x, n.z, 99); return n;
    });
  }
  *build(G) {
    for (const [k, l] of this.looks.entries()) { G.setMesh('folk' + k, buildDoll(l.look, 0.6)); G.setMesh(`folk${k}L`, buildDoll(l.look, 0.3)); l.faceTex = G.faceTexture(paintFace(l.look), null); yield; }
  }
  offer(p, put) {
    for (const n of this.list) if (n.d < 3 && n.joy <= 0 && Math.abs(p.x - n.x) < 2 && Math.abs(p.z - n.z) < 2) // reached for as if a little further off, so rides and doors win
      put(p.x + (n.x - p.x) * 1.6, n.y, p.z + (n.z - p.z) * 1.6, 2.4, { icon: '🖐️', text: 'High five', go: () => this.five(p, n) });
  }
  five(p, n) {
    n.joy = 2; n.stop = Math.max(n.stop, 2); p.emote = 'cheer'; p.emoteT = 1; p.dance = -1; const g = this.g;
    g.burst((p.x + n.x) / 2, p.y + 1.5, (p.z + n.z) / 2, p.brand.color, 14, 2.2, 4); g.hearts(p); g.rumble(p, 0.3, 0.6, 90);
  }
  /** where this neighbour would like to be right now: sets hx, hz and returns the way they would face */
  wish(n, dt) {
    if (n.does === 'stroll') {
      const road = this.g.world.T.roads[n.road], end = road.length - 1;
      if (n.stop <= 0 && !n.lead) { n.u += n.way * PACE * dt / 2; if (n.u <= 0 || n.u >= end) { n.u = clamp(n.u, 0, end); if (n.road === 6) n.u = n.u <= 0 ? end : 0; else n.way = -n.way; } } // the ring road has no end
      strollAt(road, n.u, n.way, at3); n.hx = at3[0]; n.hz = at3[1]; return at3[2];
    }
    if (n.does === 'ring') { const f = n.about; if (n.stop <= 0 && !n.lead) n.turn += dt * (n.pace ? n.pace / n.r : 0.7); n.hx = f.x + Math.sin(n.turn) * n.r; n.hz = f.z + Math.cos(n.turn) * n.r; return n.turn + TAU / 4; }
    return n.home ??= n.yaw;
  }

  update(dt) {
    const g = this.g, W = g.world, beat = g.sound.beat();
    for (const [k, n] of this.list.entries()) {
      let near = null; n.d = g.players.length ? 1e9 : Math.hypot(n.x, n.z - 10); for (const p of g.players) { const d = Math.hypot(p.x - n.x, p.z - n.z); if (d < n.d) { n.d = d; near = p; } }
      n.stop -= dt; n.shy -= dt; n.joy -= dt; if (n.d > AWAKE && !n.lead) { n.off = true; continue; } n.off = false;
      if (near && n.d < HELLO && Math.abs(near.y - n.y) < 3 && n.shy <= 0 && !n.lead) { n.stop = STOP; n.shy = SHY; }
      const face = this.wish(n, dt), away = Math.hypot(n.hx - n.x, n.hz - n.z), party = g.nearDance(n, 13), ox = n.x, oz = n.z; let walking = false;
      if (n.lead || away > 1.6) walking = g.together.walk(n, dt);
      else {
        n.away = 0; n.x = damp(n.x, n.hx, 5, dt); n.z = damp(n.z, n.hz, 5, dt); W.push(n, 0.3); n.y = Math.max(-0.6, W.surface(n.x, n.z, n.y + 0.3)); const v = Math.hypot(n.x - ox, n.z - oz); walking = v > dt * 0.35; n.phase += v * 2.4;
        n.yaw = dampAngle(n.yaw, near && (n.stop > 0 || n.joy > 0) ? Math.atan2(near.x - n.x, near.z - n.z) : face, 6, dt);
      }
      for (const c of g.cars) if (Math.abs(c.speed) > 1.5) { const dx = n.x - c.x, dz = n.z - c.z, d = Math.hypot(dx, dz); if (d < 3.6 && d > 0.01) { n.x += dx / d * dt * 9; n.z += dz / d * dt * 9; n.joy = Math.max(n.joy, 0.8); n.stop = Math.max(n.stop, 0.8); } } // everybody skips aside, cheering
      this.pose(n, k, walking, party, near, beat, dt); if (n.d < 26) this.chatter(n, dt);
    }
  }
  pose(n, k, walking, party, near, beat, dt) {
    const g = this.g, r = n.rig, t = g.time + n.seed, hello = near && n.stop > 0 && n.stop < STOP; let soft = 10, down = false; r.reset();
    if (n.joy > 0) { POSES.cheer(r, t); soft = 16; } else if (n.lead && walking) POSES.march(r, t, { k: 0.4, phase: n.phase, stride: stride(n.look), beat: beat + k });
    else if (hello) POSES.wave(r, t); else if (n.does === 'ring' && !n.pace && walking) { POSES.run(r, t, { k: 0.45, phase: n.phase, stride: stride(n.look) }); r.set(B.armL, 0, 0, 1.5); r.set(B.armR, 0, 0, -1.5); } // arms out to their friends
    else if (walking) POSES.run(r, t, { k: 0.32, phase: n.phase, stride: stride(n.look) }); else if (party || n.does === 'dance') { POSES.dance(r, t, { beat, move: Math.floor(beat / 8 + (n.does === 'dance' ? 0 : k)) % 4 }); soft = 20; }
    else if (n.does === 'sit') { POSES.sit(r, t, { seed: n.seed }); r.toff[1] = -0.66; down = true; } else { POSES.idle(r, t); if (n.does === 'chat') this.talk(n, r, t); }
    r.ease(soft, dt); r.rx[B.skirt] = down ? -0.62 : 0; r.sc[B.wingL] = r.sc[B.wingR] = 0.001; r.rx[B.hairA] = 0.05 * Math.sin(t * 1.5) + (walking ? 0.12 : 0); r.rx[B.hairB] = 0.08 * Math.sin(t * 1.5 - 0.6) + (walking ? 0.16 : 0);
    r.par[0] = n.joy > 0 || hello || party || n.does === 'dance' ? 2 : (t % 4.3) < 0.12 ? 1 : 0; r.write(g.gfx.bones, n.x, n.y, n.z, n.yaw, 0, 0, n.size);
  }
  turnOf(n) { return (Math.floor(this.g.time / 3.4) & 1) === (n.first ? 1 : 0); }
  talk(n, r, t) { if (this.turnOf(n)) { r.set(B.armL, -0.7 + 0.3 * Math.sin(t * 3.1), 0, 0.5); r.set(B.foreL, -0.9 + 0.3 * Math.sin(t * 4.3)); r.set(B.armR, -0.5 + 0.35 * Math.sin(t * 2.6 + 1), 0, -0.5); r.set(B.foreR, -1.0); r.set(B.head, 0.06 * Math.sin(t * 5), 0, 0.08 * Math.sin(t * 2)); } else r.set(B.head, 0.10 * Math.max(0, Math.sin(t * 4)), 0, 0.1); }
  chatter(n, dt) { // hearts and notes drift up from a good chat or a dance
    if (n.does !== 'chat' && n.does !== 'dance' && (n.does !== 'ring' || n.pace) || n.lead || Math.random() > dt * (n.does === 'chat' ? this.turnOf(n) ? 0.8 : 0 : 0.35)) return;
    this.g.gfx.spawn(n.x, n.y + 1.75, n.z, (Math.random() - 0.5) * 0.4, 0.7, (Math.random() - 0.5) * 0.4, { size: 0.26, col: [C.rose, C.lilac, C.butter, C.sky][Math.floor(Math.random() * 4)], life: 1.7, shape: n.does === 'chat' && Math.random() < 0.6 ? 2 : 6, add: 0.15 });
  }
  draw(D, blob) {
    for (let k = 0; k < LOOKS; k++) { const L = this.list.filter((n) => n.wears === k && !n.off); if (L.length) D.push({ mesh: 'folk' + k, low: `folk${k}L`, rows: L.map((n) => n.rig.row), spots: L.map((n) => [n.x, n.y + 0.8, n.z]), r: 1.4, face: this.looks[k].faceTex, near: DETAIL, far: 85 }); }
    for (const n of this.list) if (n.d < 30) blob(n.x, n.y, n.z, 0.5, 0.5);
  }
}
