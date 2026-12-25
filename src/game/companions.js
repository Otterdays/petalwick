// How the little friends fly: each hovers on a soft spring by its child's shoulder, races alongside a glide,
// circles a dance, loops when a star is caught and twirls with a friend's companion. All four share one bone row.
import { TAU, aff, clamp, dampAngle } from '../core/math.js';
import { ROW_W, BONE0 } from '../gfx/layout.js';
import { C, mix } from '../brand.js';
import { buildBuddy, BUDDY_BONES, BUDDY_KINDS } from '../actors/companions.js';

export const BUDDY_ROW = 59;
const STIFF = 6.5, DAMP = 0.75;                 // the spring that carries a friend along
const SNAP = 14;                                // further than this and it simply pops back beside you
const MEET = 3.6;                               // friends this close let their companions play together
const LOOP = 0.9;                               // seconds of joy after a star
const PEEK = 6;                                 // standing this long, it comes round to say hello
const TAIL = 5, LINK = 0.17;                    // kite tail bows and the string between them
const SIZE = 1.25;                              // drawn a little large, so it reads from across the plaza

export class Companions {
  constructor(game) { this.g = game; this.t = 0; this.s = [null, null, null, null]; this.made = new Set(); }

  /** meshes are made the first time somebody picks that friend: only four can ever be out at once */
  mesh(kind, slot) {
    const name = `buddy_${kind}${slot}`;
    if (!this.made.has(name)) { this.made.add(name); this.g.gfx.setMesh(name, buildBuddy(kind, slot, 1)); this.g.gfx.setMesh(name + 'L', buildBuddy(kind, slot, 0.5)); }
    return name;
  }

  kind(p) { return BUDDY_KINDS.includes(p.look.buddy) ? p.look.buddy : null; }
  /** where a child's companion is, for heads to turn to */
  at(p) { const s = this.s[p.slot]; return s && s.kind ? s : null; }
  star(p) { const s = this.s[p.slot]; if (s) s.loop = LOOP; }

  update(dt) {
    this.t += dt; const P = this.g.players;
    for (let k = 0; k < this.s.length; k++) if (this.s[k] && !P.some((p) => p.slot === k)) this.s[k] = null;
    for (const p of P) {
      const kind = this.kind(p); if (!kind) { this.s[p.slot] = null; continue; }
      let s = this.s[p.slot];
      if (!s || s.kind !== kind) s = this.s[p.slot] = { kind, x: p.x - 0.6, y: p.headY, z: p.z, vx: 0, vy: 0, vz: 0, yaw: p.yaw, loop: 0, flap: p.slot, up: 0, tail: Array.from({ length: TAIL }, (_, i) => [p.x - 0.6, p.headY - 0.3 - i * LINK, p.z]) };
      this.fly(p, s, dt); this.write(p, s, dt);
    }
  }

  /** the spot a companion would like to be */
  want(p, s, out) {
    const t = this.t + p.slot * 1.9, beat = this.g.sound.beat(), c = Math.cos(p.yaw), sn = Math.sin(p.yaw), kite = s.kind === 'kite';
    let side = -0.62, ahead = -0.35, up = -0.25 + 0.09 * Math.sin(t * 2.3); // local to the child: +side is their left, +ahead forward
    if (kite) { side = -0.8; ahead = -1.3; up = 0.4 + 0.18 * Math.sin(t * 1.7); }
    if (p.ui === 'dress') { side = -0.55; ahead = 0.1; up = -0.35 + 0.05 * Math.sin(t * 2); }
    else if (p.dance >= 0) { const a = beat * 1.4 + p.slot * 1.6, r = kite ? 1.7 : 1.05; side = Math.sin(a) * r; ahead = Math.cos(a) * r; up = -0.3 + Math.abs(Math.sin(beat * Math.PI)) * 0.35; }
    else if (p.gliding || p.comet) { side = -1.15 + Math.sin(t * 2.6) * 0.3; ahead = kite ? -1.6 : 0.35 + Math.sin(t * 1.9) * 0.5; up = -0.5 + Math.sin(t * 3.1) * 0.3 + (kite ? 0.9 : 0); }
    else if (p.idleT > PEEK && !kite) { side = -0.38 + Math.sin(t * 0.9) * 0.12; ahead = 0.62; up = -0.45 + 0.08 * Math.sin(t * 3); }
    out[0] = p.x + c * side + sn * ahead; out[1] = p.headY + up; out[2] = p.z - sn * side + c * ahead;
    // two companions close together swirl round each other
    for (const q of this.g.players) {
      const o = q !== p && this.s[q.slot]; if (!o || Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) > MEET) continue;
      const a = this.t * 2.6 + (p.slot > q.slot ? Math.PI : 0);
      out[0] = (p.x + q.x) / 2 + Math.cos(a) * 0.55; out[1] = (p.headY + q.headY) / 2 + 0.15 + Math.sin(a * 2) * 0.12; out[2] = (p.z + q.z) / 2 + Math.sin(a) * 0.55; break;
    }
  }

  fly(p, s, dt) {
    const w = this.w || (this.w = [0, 0, 0]); this.want(p, s, w);
    if (Math.hypot(w[0] - s.x, w[1] - s.y, w[2] - s.z) > SNAP) { s.x = w[0]; s.y = w[1]; s.z = w[2]; s.vx = s.vy = s.vz = 0; for (const q of s.tail) { q[0] = s.x; q[1] = s.y; q[2] = s.z; } }
    const n = Math.max(1, Math.ceil(dt * 60 - 0.01)), h = dt / n, a = h * STIFF * STIFF, d = 1 / (1 + 2 * DAMP * STIFF * h + h * a);
    // ride along with the child's own speed, so a friend keeps up with a car as easily as with a walk
    const px = p.x - (p.last?.[0] ?? p.x), py = p.y - (p.last?.[1] ?? p.y), pz = p.z - (p.last?.[2] ?? p.z), carry = Math.hypot(px, py, pz) < 2 ? 0.8 : 0;
    s.x += px * carry; s.y += py * carry; s.z += pz * carry;
    for (let i = 0; i < n; i++) {
      s.vx = (s.vx + a * (w[0] - s.x)) * d; s.x += s.vx * h; s.vy = (s.vy + a * (w[1] - s.y)) * d; s.y += s.vy * h; s.vz = (s.vz + a * (w[2] - s.z)) * d; s.z += s.vz * h;
    }
    const face = p.ui === 'dress' || (p.idleT > PEEK && p.dance < 0) ? Math.atan2(p.x - s.x, p.z - s.z) + (p.ui === 'dress' ? Math.PI : 0) : p.yaw;
    s.yaw = dampAngle(s.yaw, face, 6, dt); s.flap += dt; if (s.loop > 0) s.loop -= dt;
    const floor = this.g.world.height(s.x, s.z) + 0.25; if (s.y < floor) { s.y = floor; s.vy = 0; }
  }

  write(p, s, dt) {
    const out = this.g.gfx.bones, base = p.slot * BUDDY_BONES, f = s.flap, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const bone = (b, x, y, z, yaw, roll = 0, pitch = 0, size = 1) => aff(out, BUDDY_ROW * ROW_W * 4 + (BONE0 + (base + b) * 3) * 4, x, y, z, pitch, yaw, roll, size * SIZE);
    const loop = s.loop > 0 ? (1 - s.loop / LOOP) * TAU : 0, lx = Math.sin(loop) * 0.45, ly = (1 - Math.cos(loop)) * 0.35; // a loop for joy
    const x = s.x + sn * lx, y = s.y + ly, z = s.z + c * lx, bank = clamp(-(s.vx * c - s.vz * sn) * 0.12, -0.5, 0.5), lean = clamp((s.vx * sn + s.vz * c) * 0.05, -0.35, 0.45);
    if (s.kind === 'fairy') {
      const beat = Math.sin(f * 26) * 0.55; bone(0, x, y, z, s.yaw, bank, lean); bone(1, x, y, z, s.yaw + beat, bank + 0.25, lean); bone(2, x, y, z, s.yaw - beat, bank - 0.25, lean);
      if (Math.random() < dt * 6) this.spark(x, y - 0.08, z, mix(p.brand.color, C.butter, 0.5), 0.14);
    } else if (s.kind === 'butterflies') {
      for (let i = 0; i < 2; i++) {
        const a = f * 2.4 + i * Math.PI, bx = x + Math.cos(a) * 0.26, by = y + Math.sin(a * 1.7) * 0.16, bz = z + Math.sin(a) * 0.26, w = Math.sin(f * 17 + i * 2) * 0.95, yaw = s.yaw + Math.cos(a) * 0.4;
        bone(i * 3, bx, by, bz, yaw, bank, -0.25); bone(i * 3 + 1, bx, by, bz, yaw, bank + w, -0.25); bone(i * 3 + 2, bx, by, bz, yaw, bank - w, -0.25);
      }
    } else if (s.kind === 'cloud') {
      bone(0, x, y, z, s.yaw, bank * 0.5, lean * 0.4, 1 + 0.04 * Math.sin(f * 3));
      for (let k = 1; k <= 3; k++) { const u = (f * 0.8 + k / 3) % 1; bone(k, x + c * (k - 2) * 0.12, y - 0.14 - u * 0.5, z - sn * (k - 2) * 0.12, s.yaw + u * 3, 0, 0, Math.sin(u * Math.PI) + 0.001);
      }
    } else if (s.kind === 'kite') {
      bone(0, x, y, z, s.yaw + Math.sin(f * 0.9) * 0.9, bank + Math.sin(f * 2.1) * 0.18, 0.25);
      let ax = x, ay = y - 0.26, az = z;
      for (let k = 0; k < TAIL; k++) { // each bow stays where it was, sags, then is drawn back to the one ahead
        const q = s.tail[k]; let dx = q[0] - ax - sn * dt * 0.8, dy = q[1] - ay - dt * 0.9, dz = q[2] - az - c * dt * 0.8; const l = Math.hypot(dx, dy, dz) || 1;
        q[0] = ax + dx / l * LINK; q[1] = ay + dy / l * LINK; q[2] = az + dz / l * LINK;
        const wig = Math.sin(f * 6 - k * 1.1) * 0.035 * (k + 1) / TAIL; bone(k + 1, q[0] + c * wig, q[1], q[2] - sn * wig, s.yaw, Math.sin(f * 4 - k) * 0.4);
        ax = q[0]; ay = q[1]; az = q[2];
      }
    } else {
      bone(0, x, y, z, s.yaw + f * 1.7, bank + Math.sin(f * 2) * 0.22, lean, 1 + 0.05 * Math.sin(f * 5));
      for (let i = 0; i < 2; i++) { const a = f * 3.2 + i * Math.PI; bone(i + 1, x + Math.cos(a) * 0.3, y + Math.sin(a * 0.5) * 0.12, z + Math.sin(a) * 0.3, s.yaw + a, a); }
      if (Math.random() < dt * 5) this.spark(x, y, z, C.gold, 0.16);
    }
  }
  spark(x, y, z, col, size) { this.g.gfx.spawn(x, y, z, 0, -0.25, 0, { size, col, life: 0.8, shape: 4, add: 0.9, spin: 2 }); }

  draw(D) {
    const out = this.g.gfx.bones, o = BUDDY_ROW * ROW_W * 4; out[o] = out[o + 1] = out[o + 2] = 1; out[o + 3] = 0.35; out[o + 4] = 0;
    for (const p of this.g.players) {
      const s = this.s[p.slot]; if (!s) continue;
      const mesh = this.mesh(s.kind, p.slot); D.push({ mesh, low: mesh + 'L', rows: [BUDDY_ROW], slot: p.slot, spots: [[s.x, s.y, s.z]], r: s.kind === 'kite' ? 1.6 : 0.8, near: 12, far: 90 });
    }
  }
}
