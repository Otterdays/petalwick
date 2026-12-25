// "Together View". Each player owns a tile of the screen. When everyone is close, each tile glides from its own
// camera to its slice of ONE shared picture (off-axis frustums), the seams line up, and four views become one.
// It is also our biggest performance win: together = one render instead of four.
import { clamp, damp, dampAngle, wrapPi, lerp, ease } from '../core/math.js';

export const LAYOUT = { 1: [[0, 0, 1, 1]], 2: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]], 3: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5]], 4: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]],
  5: [[0, 0, 1 / 3, 0.5], [1 / 3, 0, 1 / 3, 0.5], [2 / 3, 0, 1 / 3, 0.5], [0, 0.5, 1 / 3, 0.5], [1 / 3, 0.5, 1 / 3, 0.5]] };
/** with 3 or 5 children the last tile is the live map */
export const SPARES = { 3: [0.5, 0.5, 0.5, 0.5], 5: [2 / 3, 0.5, 1 / 3, 0.5] };

const MIRROR = { all: [2.5, 0.98], face: [1.6, 1.24], head: [1.95, 1.16], feet: [1.55, 0.42], wide: [3.1, 0.98] }; // dress-up: how far back, how high. Which row wants which: DRESS_ROWS in src/ui/logic.js
const SPIN = 3.2, FACE_ME = 3;     // the look stick turns the doll round; this long after letting go she turns back
const KIND = { foot: [4.7, 1.25, -0.20], skate: [5.3, 1.2, -0.17], glide: [6.2, 1.1, -0.26], pony: [6.6, 1.9, -0.20], car: [8.2, 1.5, -0.22], wheel: [7.5, 1.0, -0.10], dress: [2.35, 0.98, -0.03], dance: [4.6, 1.05, -0.12], merry: [10, 1.7, -0.27] }; // distance, look height, pitch

const SKY = { from: 8, full: 34, back: 1.6, down: 0.07 }; // gliding high up, the camera eases back to show the way
const LEAD = 0.11;    // the camera looks this many seconds ahead of a moving child
const OVER = -0.3;    // extra downward tilt used to look over a wall instead of squeezing up to the doll
export class Cam {
  constructor(p) { this.yaw = p.yaw; this.pitch = -0.2; this.dist = 5; this.h = 1.2; this.tx = p.x; this.ty = p.y; this.tz = p.z; this.manual = 0; this.lift = 0; this.ax = 0; this.az = 0; this.tilt = 0; this.look = this.pitch; this.eye = [p.x, p.y + 2, p.z - 5]; this.clear = 1; }
  update(p, world, dt, aspect) {
    const pad = p.pad, kind = p.camKind(), K = kind === 'ride' ? p.rideCam : KIND[kind] || KIND.foot; let [d, h, pitch] = K; if (p.ui !== 'dress') d *= this.far || 1; if (aspect < 1 && p.camKind() !== 'dress') d *= 1.12;
    if (p.ui === 'dress') { if (Math.abs(pad.cx || 0) > 0.15) { this.turn = wrapPi((this.turn || 0) + pad.cx * SPIN * dt); this.turnT = FACE_ME; } else if ((this.turnT = (this.turnT || 0) - dt) < 0) this.turn = dampAngle(this.turn || 0, 0, 4, dt);
      this.yaw = dampAngle(this.yaw, p.yaw + Math.PI + (this.turn || 0), this.turn ? 14 : 7, dt); this.lift = damp(this.lift, 0, 6, dt); [d, h] = MIRROR[p.view] || MIRROR.all; if (aspect < 1) { d *= 1.32; if (d > 2.6) h = 0.86; } }
    else {
      const rx = p.ui ? 0 : pad.cx, ry = p.ui ? 0 : pad.cy; const mx = p.ui ? 0 : pad.mx || 0, my = p.ui ? 0 : pad.my || 0; if (Math.abs(rx) + Math.abs(ry) > 0.05 || mx || my) this.manual = 1.6; this.manual -= dt;
      this.yaw = wrapPi(this.yaw - rx * 2.7 * dt - mx); this.lift = clamp(this.lift - ry * 1.5 * dt - my, -0.55, 0.45);
      if (this.manual <= 0) { this.lift = damp(this.lift, 0, 1.2, dt); if (p.speed > 1.2) { const turn = wrapPi(p.moveYaw - this.yaw), k = Math.cos(turn * 0.5); this.yaw = dampAngle(this.yaw, p.moveYaw, (p.mode === 'car' ? 2.0 : p.mode === 'pony' ? 1.7 : 1.15) * (this.calm ? 0.35 : 1) * k * k * Math.min(1, p.speed / 5), dt); } }
    }
    if (p.gliding && p.ui !== 'dress') { const high = clamp((p.y - Math.max(0, world.height(p.x, p.z)) - SKY.from) / (SKY.full - SKY.from), 0, 1); d += SKY.back * high; pitch -= SKY.down * high; }
    this.pitch = damp(this.pitch, pitch + this.lift, 6, dt); this.dist = damp(this.dist, d, 4, dt); this.h = damp(this.h, h, 6, dt);
    const lag = p.ui === 'dress' ? 14 : 11, lead = p.ui || p.comet || p.mode === 'wheel' ? 0 : Math.min(p.speed, 14) * LEAD; this.ax = damp(this.ax, Math.sin(p.moveYaw) * lead, 2.5, dt); this.az = damp(this.az, Math.cos(p.moveYaw) * lead, 2.5, dt);
    const hop = p.mode === 'foot' && !p.grounded && !p.gliding && !p.comet && p.y > this.ty && p.y - this.ty < 2.6; // little jumps should not bob the whole world
    const ride = p.mode === 'merry' && p.ui !== 'dress'; // on the carousel: hold the whole ride in view while the child goes round
    this.tx = damp(this.tx, ride ? p.hub[0] : p.x + this.ax, ride ? 4 : lag + 6, dt); this.tz = damp(this.tz, ride ? p.hub[1] : p.z + this.az, ride ? 4 : lag + 6, dt); this.ty = damp(this.ty, p.y, hop ? 2.5 : p.grounded ? 7 : lag, dt);
    const y = this.ty + this.h; let ok = this.room(world, this.pitch, y), over = 0;
    if (p.ui !== 'dress') for (let k = 1; k <= 2 && ok < 1; k++) { const high = this.room(world, this.pitch + OVER * k, y); if (high > ok + 0.1) { ok = high; over = OVER * k; } } // steeper, then steeper still
    this.tilt = damp(this.tilt, over, over < this.tilt ? 7 : 1.6, dt); this.look = this.pitch + this.tilt;
    const cp = Math.cos(this.look), dx = -Math.sin(this.yaw) * cp, dy = -Math.sin(this.look), dz = -Math.cos(this.yaw) * cp;
    this.clear = damp(this.clear, ok, ok < this.clear ? 14 : 2.2, dt); const D = this.dist * this.clear;
    this.eye[0] = this.tx + dx * D; this.eye[1] = y + dy * D; this.eye[2] = this.tz + dz * D; const g = Math.max(world.height(this.eye[0], this.eye[2]), 0) + 0.35; if (this.eye[1] < g) this.eye[1] = g;
    if (p.ui === 'dress') { const side = aspect < 1 ? 0 : 0.40 * this.dist / 2.35; this.eye[0] += Math.cos(this.yaw) * side; this.eye[2] -= Math.sin(this.yaw) * side; }
    this.shift = damp(this.shift || 0, p.ui === 'dress' && aspect < 1 ? 0.50 : 0, 8, dt); // tall tiles: slide the picture up above the wardrobe panel
    if (this.shake > 0) { this.shake -= dt; this.eye[1] += Math.sin(this.shake * 60) * this.shake * 0.08; }
  }
  /** how much of the way back to the camera is open, 0.3..1, looking down at this pitch */
  room(world, pitch, y) {
    const cp = Math.cos(pitch), dx = -Math.sin(this.yaw) * cp, dy = -Math.sin(pitch), dz = -Math.cos(this.yaw) * cp;
    for (let k = 1; k <= 7; k++) { const q = k / 7 * this.dist; if (world.blocked(this.tx + dx * q, y + dy * q, this.tz + dz * q)) return Math.max(0.3, (k - 1) / 7); }
    return 1;
  }
}

export class Views {
  constructor() { this.t = 0; this.want = false; this.hold = 0; this.yaw = 0; this.pitch = -0.42; this.dist = 10; this.c = [0, 0, 0]; this.eye = [0, 0, 0]; this.lift = 0; }
  update(players, world, dt, screenAspect) {
    const n = players.length; this.n = n; if (!n) return;
    let cx = 0, cy = 0, cz = 0, r = 0; for (const p of players) { cx += p.x / n; cy += p.y / n; cz += p.z / n; } for (const p of players) r = Math.max(r, Math.hypot(p.x - cx, (p.y - cy) * 1.4, p.z - cz));
    this.r = r; const busy = players.some((p) => p.ui || p.comet), near = n > 1 && !busy && r < (this.want ? 13 : 8.5); this.hold = near === this.want ? 0 : this.hold + dt; if (this.hold > (near ? 0.5 : 0.18)) { this.want = near; this.hold = 0; }
    if (this.t === 0) { let s = 0, c = 0; for (const p of players) { s += Math.sin(p.cam.yaw); c += Math.cos(p.cam.yaw); } this.yaw = Math.atan2(s, c); this.c = [cx, cy, cz]; this.dist = 8 + r * 1.35; this.lift = 0; }
    this.t = n > 1 ? clamp(this.t + (this.want ? dt : -dt) / 0.95, 0, 1) : 0; this.e = ease(this.t); if (this.t === 0) return;
    let rx = 0, ry = 0, turn = 0, tip = 0, mx = 0, mz = 0, sp = 0; for (const p of players) { rx += p.pad.cx; ry += p.pad.cy; turn += p.pad.mx || 0; tip += p.pad.my || 0; mx += Math.sin(p.moveYaw) * p.speed; mz += Math.cos(p.moveYaw) * p.speed; sp += p.speed / n; }
    this.manual = Math.abs(rx) > 0.05 || turn ? 1.6 : (this.manual || 0) - dt; this.yaw -= clamp(rx, -2, 2) * 2.4 * dt + turn; this.lift = clamp(this.lift - clamp(ry, -2, 2) * dt - tip, -0.35, 0.3); const together = Math.hypot(mx, mz) / n;
    if (this.manual <= 0 && together > 3) { const a = Math.atan2(mx, mz), k = Math.cos(wrapPi(a - this.yaw) * 0.5); this.yaw = dampAngle(this.yaw, a, 0.9 * (players.some((p) => p.cam.calm) ? 0.35 : 1) * k * k * Math.min(1, together / 8), dt); }
    this.dist = damp(this.dist, 7.2 + r * 1.45 + (players.some((p) => p.mode === 'car') ? 2.2 : 0), 3, dt); this.pitch = damp(this.pitch, -0.30 - Math.min(r, 12) * 0.018 + this.lift, 4, dt);
    for (const [k, v] of [[0, cx], [1, cy], [2, cz]]) this.c[k] = damp(this.c[k], v, 9, dt);
    const cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dy = -Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp; let D = this.dist;
    this.eye = [this.c[0] + dx * D, this.c[1] + 1.1 + dy * D, this.c[2] + dz * D]; const g = Math.max(world.height(this.eye[0], this.eye[2]), 0) + 1; if (this.eye[1] < g) this.eye[1] = g;
    // once merged, personal cameras quietly follow the shared one so the un-merge is seamless too
    if (this.t === 1) for (const p of players) { p.cam.yaw = dampAngle(p.cam.yaw, this.yaw, 3, dt); p.cam.manual = 0; }
  }
  get merged() { return this.t === 1; }
  controlYaw(p) { return this.t > 0.5 ? this.yaw : p.cam.yaw; }

  build(players, screenAspect) {
    const n = players.length, T = 0.46, full = (r) => { const w = T * screenAspect; return [-w + 2 * w * r[0], -w + 2 * w * (r[0] + r[2]), T - 2 * T * (r[1] + r[3]), T - 2 * T * r[1]]; };
    if (this.t === 1) return [{ x: 0, y: 0, w: 1, h: 1, eye: this.eye, yaw: this.yaw, pitch: this.pitch, fr: full([0, 0, 1, 1]), focus: this.focus(this.eye, this.yaw, 15), meadow: 92, reach: 34, shared: true, who: -1, cut: [this.c[0], this.c[1] + 0.9, this.c[2], this.r + 1.6] }];
    const e = this.e || 0, out = players.map((p, k) => {
      const r = LAYOUT[n][k], a = r[2] / r[3] * screenAspect, t = a < 1.1 ? 0.60 : 0.47, s = t * (p.cam.shift || 0), own = [-t * a, t * a, -t - s, t - s], F = full(r), c = p.cam;
      const eye = c.eye.map((v, q) => lerp(v, this.eye[q], e)), yaw = c.yaw + wrapPi(this.yaw - c.yaw) * e, pitch = lerp(c.look, this.pitch, e);
      return { x: r[0], y: r[1], w: r[2], h: r[3], eye, yaw, pitch, fr: own.map((v, q) => lerp(v, F[q], e)), focus: this.focus(eye, yaw, 17), meadow: n === 1 ? 88 : n === 2 ? 66 : 50, reach: n === 1 ? 32 : n === 2 ? 27 : 22, who: k, cut: [lerp(p.x, this.c[0], e), lerp(p.footY + 0.9, this.c[1] + 0.9, e), lerp(p.z, this.c[2], e), lerp(p.mode === 'car' ? 2.6 : p.mode === 'pony' ? 1.7 : 1.1, (this.r || 0) + 1.6, e)] };
    });
    const spare = SPARES[n]; if (spare && e > 0) out.push({ x: spare[0], y: spare[1], w: spare[2], h: spare[3], eye: this.eye, yaw: this.yaw, pitch: this.pitch, fr: full(spare), focus: this.focus(this.eye, this.yaw, 17), meadow: 40, reach: 22, who: -1 });
    return out;
  }
  focus(eye, yaw, d) { return [eye[0] + Math.sin(yaw) * d, eye[2] + Math.cos(yaw) * d]; }
}
