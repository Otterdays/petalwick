// "Together View". Each player owns a tile of the screen. When everyone is close, each tile glides from its own
// camera to its slice of ONE shared picture (off-axis frustums), the seams line up, and four views become one.
// It is also our biggest performance win: together = one render instead of four.
import { clamp, damp, dampAngle, wrapPi, lerp, ease } from '../core/math.js';

export const LAYOUT = { 1: [[0, 0, 1, 1]], 2: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]], 3: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5]], 4: [[0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5], [0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]] };
export const SPARE = [0.5, 0.5, 0.5, 0.5]; // with 3 players the last tile is the live map

const KIND = { foot: [4.7, 1.25, -0.20], skate: [5.3, 1.2, -0.17], glide: [6.2, 1.1, -0.26], pony: [6.6, 1.9, -0.20], car: [8.2, 1.5, -0.22], wheel: [7.5, 1.0, -0.10], dress: [2.35, 0.98, -0.03], dance: [4.6, 1.05, -0.12] }; // distance, look height, pitch

export class Cam {
  constructor(p) { this.yaw = p.yaw; this.pitch = -0.2; this.dist = 5; this.h = 1.2; this.tx = p.x; this.ty = p.y; this.tz = p.z; this.manual = 0; this.lift = 0; this.eye = [p.x, p.y + 2, p.z - 5]; this.clear = 1; }
  update(p, world, dt, aspect) {
    const pad = p.pad, K = KIND[p.camKind()] || KIND.foot; let [d, h, pitch] = K; if (aspect < 1 && p.camKind() !== 'dress') d *= 1.12;
    if (p.ui === 'dress') { this.yaw = dampAngle(this.yaw, p.yaw + Math.PI + 0.0, 7, dt); this.lift = damp(this.lift, 0, 6, dt); h = p.dressRow <= 3 || p.dressRow === 6 ? 1.18 : 0.98; d = p.dressRow <= 3 || p.dressRow === 6 ? 1.75 : p.dressRow === 7 ? 3.1 : 2.5; if (aspect < 1) { d *= 1.32; if (d > 2.6) h = 0.86; } }
    else {
      const rx = p.ui ? 0 : pad.cx, ry = p.ui ? 0 : pad.cy; if (Math.abs(rx) + Math.abs(ry) > 0.05) this.manual = 1.6; this.manual -= dt;
      this.yaw = wrapPi(this.yaw - rx * 2.7 * dt); this.lift = clamp(this.lift - ry * 1.5 * dt, -0.55, 0.45);
      if (this.manual <= 0) { this.lift = damp(this.lift, 0, 1.2, dt); if (p.speed > 1.2) { const turn = wrapPi(p.moveYaw - this.yaw), k = Math.cos(turn * 0.5); this.yaw = dampAngle(this.yaw, p.moveYaw, (p.mode === 'car' ? 2.0 : p.mode === 'pony' ? 1.7 : 1.15) * k * k * Math.min(1, p.speed / 5), dt); } }
    }
    this.pitch = damp(this.pitch, pitch + this.lift, 6, dt); this.dist = damp(this.dist, d, 4, dt); this.h = damp(this.h, h, 6, dt);
    const lag = p.ui === 'dress' ? 14 : 11; this.tx = damp(this.tx, p.x, lag + 6, dt); this.tz = damp(this.tz, p.z, lag + 6, dt); this.ty = damp(this.ty, p.y, p.grounded ? 7 : lag, dt);
    const cp = Math.cos(this.pitch), dx = -Math.sin(this.yaw) * cp, dy = -Math.sin(this.pitch), dz = -Math.cos(this.yaw) * cp, y = this.ty + this.h; let ok = 1;
    for (let k = 1; k <= 7; k++) { const q = k / 7 * this.dist; if (world.blocked(this.tx + dx * q, y + dy * q, this.tz + dz * q)) { ok = Math.max(0.22, (k - 1) / 7); break; } }
    this.clear = damp(this.clear, ok, ok < this.clear ? 14 : 2.2, dt); const D = this.dist * this.clear;
    this.eye[0] = this.tx + dx * D; this.eye[1] = y + dy * D; this.eye[2] = this.tz + dz * D; const g = Math.max(world.height(this.eye[0], this.eye[2]), 0) + 0.35; if (this.eye[1] < g) this.eye[1] = g;
    if (p.ui === 'dress') { const side = aspect < 1 ? 0 : 0.34 * this.dist / 2.35; this.eye[0] += Math.cos(this.yaw) * side; this.eye[2] -= Math.sin(this.yaw) * side; }
    this.shift = damp(this.shift || 0, p.ui === 'dress' && aspect < 1 ? 0.50 : 0, 8, dt); // tall tiles: slide the picture up above the wardrobe panel
    if (this.shake > 0) { this.shake -= dt; this.eye[1] += Math.sin(this.shake * 60) * this.shake * 0.08; }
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
    let rx = 0, ry = 0, mx = 0, mz = 0, sp = 0; for (const p of players) { rx += p.pad.cx; ry += p.pad.cy; mx += Math.sin(p.moveYaw) * p.speed; mz += Math.cos(p.moveYaw) * p.speed; sp += p.speed / n; }
    this.manual = Math.abs(rx) > 0.05 ? 1.6 : (this.manual || 0) - dt; this.yaw -= clamp(rx, -1, 1) * 2.4 * dt; this.lift = clamp(this.lift - clamp(ry, -1, 1) * dt, -0.35, 0.3); const together = Math.hypot(mx, mz) / n;
    if (this.manual <= 0 && together > 3) { const a = Math.atan2(mx, mz), k = Math.cos(wrapPi(a - this.yaw) * 0.5); this.yaw = dampAngle(this.yaw, a, 0.9 * k * k * Math.min(1, together / 8), dt); }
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
      const eye = c.eye.map((v, q) => lerp(v, this.eye[q], e)), yaw = c.yaw + wrapPi(this.yaw - c.yaw) * e, pitch = lerp(c.pitch, this.pitch, e);
      return { x: r[0], y: r[1], w: r[2], h: r[3], eye, yaw, pitch, fr: own.map((v, q) => lerp(v, F[q], e)), focus: this.focus(eye, yaw, 17), meadow: n === 1 ? 88 : n === 2 ? 66 : 50, reach: n === 1 ? 32 : n === 2 ? 27 : 22, who: k, cut: [lerp(p.x, this.c[0], e), lerp(p.footY + 0.9, this.c[1] + 0.9, e), lerp(p.z, this.c[2], e), lerp(p.mode === 'car' ? 2.6 : p.mode === 'pony' ? 1.7 : 1.1, (this.r || 0) + 1.6, e)] };
    });
    if (n === 3 && e > 0) out.push({ x: SPARE[0], y: SPARE[1], w: 0.5, h: 0.5, eye: this.eye, yaw: this.yaw, pitch: this.pitch, fr: full(SPARE), focus: this.focus(this.eye, this.yaw, 17), meadow: 40, reach: 22, who: -1 });
    return out;
  }
  focus(eye, yaw, d) { return [eye[0] + Math.sin(yaw) * d, eye[2] + Math.cos(yaw) * d]; }
}
