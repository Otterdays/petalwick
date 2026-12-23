// One child, one doll. Movement is generous: no falling damage, no losing, no getting stuck.
import { clamp, damp, dampAngle, wrapPi, TAU } from '../core/math.js';
import { Rig } from '../actors/rig.js'; import { B, DOLL, stride, defaultLook } from '../actors/doll.js'; import { POSES } from '../actors/poses.js'; import { SEATS, CABINS, WHEEL_R } from '../actors/friends.js';
import { PLAYERS } from '../brand.js'; import { Cam } from './camera.js';
const GRAV = 22, JUMP = 8.8;

export class Player {
  constructor(slot, pad, spawn, y, yaw = Math.PI) {
    Object.assign(this, { slot, pad, brand: PLAYERS[slot], look: defaultLook(slot), x: spawn[0], y, z: spawn[1], vx: 0, vy: 0, vz: 0, yaw, moveYaw: yaw, speed: 0, grounded: true, mode: 'foot', phase: 0, coyote: 0, buffer: 0, flutter: 1, lean: 0, dance: -1, danceT: 0, emote: null, emoteT: 0, ui: null, dressRow: 4, comet: null, air: 0, wing: 0, wingT: 0, blink: 2 + slot, face: 0, stampX: 1e9, stampZ: 0, region: -1, prompt: null, skating: false, idleT: 0, footY: y, headY: y + 1.95, tips: ['jump', 'dance'], rideT: 0 });
    this.rig = new Rig(DOLL, slot); this.cam = new Cam(this); this.hairV = [0, 0, 0, 0]; this.last = [this.x, this.y, this.z];
  }
  camKind() { return this.ui === 'dress' ? 'dress' : this.mode === 'pony' ? 'pony' : this.mode === 'car' ? 'car' : this.mode === 'wheel' ? 'wheel' : this.gliding ? 'glide' : this.dance >= 0 ? 'dance' : this.skating ? 'skate' : 'foot'; }

  update(g, dt) {
    const p = this, pad = p.pad, W = g.world, free = !p.ui && !p.comet, yawC = g.views.controlYaw(p);
    const ix = free ? pad.x : 0, iy = free ? pad.y : 0, m = Math.min(1, Math.hypot(ix, iy)), dirX = Math.sin(yawC) * -iy - Math.cos(yawC) * ix, dirZ = Math.cos(yawC) * -iy + Math.sin(yawC) * ix;
    if (m > 0.05 && p.dance >= 0 && p.danceT > 0.4) p.dance = -1; if (m > 0.05) p.emote = null; if (p.dance >= 0) p.danceT += dt; if (p.emote && (p.emoteT -= dt) < 0) p.emote = null;
    p.idleT = m > 0.05 || !p.grounded ? 0 : p.idleT + dt;
    if (p.comet) this.fly(g, dt);
    else if (p.mode === 'foot') this.foot(g, dt, dirX, dirZ, m, free);
    else if (p.mode === 'pony') { const o = p.ride; p.x = o.x; p.y = o.y + 1.06 + o.rig.off[1]; p.z = o.z; p.yaw = o.yaw; p.speed = o.speed; p.moveYaw = o.yaw; p.grounded = o.grounded; }
    else if (p.mode === 'car') { const o = p.ride, s = o.rig.point(0, [SEATS[p.seat][0], SEATS[p.seat][1] + 0.48, SEATS[p.seat][2]]); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = o.yaw; p.speed = o.speed; p.moveYaw = o.yaw; p.grounded = true; }
    else if (p.mode === 'wheel') { const s = g.wheelRig.point(p.cabin + 1, cabinSeat(p.cabin, p.cabinSide)); p.x = s[0]; p.y = s[1]; p.z = s[2]; p.yaw = g.world.wheel.ry; p.speed = 0; p.grounded = true; }
    const R = Math.hypot(p.x, p.z); if (R > 234) { p.x *= 234 / R; p.z *= 234 / R; }
    this.animate(g, dt); p.last[0] = p.x; p.last[1] = p.y; p.last[2] = p.z;
  }

  foot(g, dt, dx, dz, m, free) {
    const p = this, W = g.world, pad = p.pad, n = Math.max(1, Math.ceil(dt / 0.012));
    p.skating = p.grounded && !p.swim && free && pad.on.run && m > 0.2; const top = p.swim ? 4.4 : p.gliding ? 10.5 : p.skating ? 12 : 7, acc = p.grounded ? (p.skating ? 3.2 : 9) : 3.4;
    p.vx = damp(p.vx, dx * top, acc, dt); p.vz = damp(p.vz, dz * top, acc, dt); p.speed = Math.hypot(p.vx, p.vz); const old = p.yaw;
    if (p.speed > 0.5 && m > 0.05) { p.moveYaw = Math.atan2(p.vx, p.vz); p.yaw = dampAngle(p.yaw, p.moveYaw, 12, dt); } p.lean = damp(p.lean, clamp(wrapPi(p.yaw - old) / Math.max(dt, 1e-3) * 0.16, -0.5, 0.5), 7, dt);
    p.coyote = p.grounded ? 0.13 : p.coyote - dt; p.buffer = free && pad.hit.jump ? 0.13 : p.buffer - dt;
    if (p.buffer > 0 && p.coyote > 0) { p.vy = JUMP * (p.swim ? 0.8 : 1); p.grounded = false; p.coyote = 0; p.buffer = 0; p.air = 0; p.flutter = 1; p.dance = -1; p.emote = null; g.fx('jump', p); }
    else if (free && pad.hit.jump && !p.grounded && p.flutter > 0) { p.flutter = 0; p.vy = Math.max(p.vy, 8.2); p.gliding = true; p.buffer = 0; g.fx('flutter', p); g.burst(p.x, p.y + 0.6, p.z, p.brand.color, 8, 1.8); }
    const was = p.gliding; p.gliding = !p.grounded && !p.swim && free && pad.on.jump && (p.vy < 0.6 || was); if (!p.grounded) p.air += dt;
    const h = dt / n; for (let k = 0; k < n; k++) {
      p.vy -= GRAV * (p.gliding && p.vy < 0 ? 0.34 : 1) * h; if (p.gliding && p.vy < -1.7) p.vy = -1.7; if (p.vy < -26) p.vy = -26;
      p.x += p.vx * h; p.z += p.vz * h; const py = p.y; p.y += p.vy * h; if (W.push(p, 0.32)) { /* slide */ }
      let s = W.surface(p.x, p.z, Math.max(p.y, py)); const solid = W.hit; const wet = s < -0.62; if (wet) s = -0.62;
      if (p.y <= s || (p.grounded && p.vy <= 0 && p.y - s < 0.55)) {
        if (solid && solid.bounce && p.vy < -1) { p.y = s; p.vy = 23.5; p.grounded = false; p.flutter = 1; p.air = 0; g.fx('boing', p); g.rumble(p, 0.6, 0.8, 160); g.burst(p.x, p.y, p.z, p.brand.color, 14, 3.2); continue; }
        if (!p.grounded && p.vy < -4) { g.fx(wet ? 'splash' : 'land', p); if (wet) g.splash(p.x, p.z); if (p.vy < -9) g.rumble(p, 0.2, 0.4, 80); }
        p.y = s; p.vy = 0; p.grounded = true; p.gliding = false; p.swim = wet; p.flutter = 1;
      } else { p.grounded = false; if (p.y > -0.3) p.swim = false; }
    }
  }
  /** become a comet and land beside a friend */
  fly(g, dt) { const c = this.comet; c.t += dt / c.len; const k = clamp(c.t, 0, 1), e = k * k * (3 - 2 * k), [tx, ty, tz] = c.to(); this.x = c.from[0] + (tx - c.from[0]) * e; this.z = c.from[2] + (tz - c.from[2]) * e; this.y = c.from[1] + (ty - c.from[1]) * e + Math.sin(k * Math.PI) * c.up; this.yaw += dt * 9; g.trail(this); if (k >= 1) { this.comet = null; this.vx = this.vy = this.vz = 0; this.y = Math.max(-0.62, g.world.surface(this.x, this.z, this.y + 1)); this.grounded = true; g.world.push(this, 0.32); g.burst(this.x, this.y + 0.8, this.z, this.brand.color, 26, 4); g.fx('heart', this); } }

  animate(g, dt) {
    const p = this, r = p.rig, t = g.time + p.slot * 1.7, beat = g.sound.beat(); r.reset(); p.phase += p.speed * dt * (p.skating ? 0.9 : 1.55); let rate = 16, spin = 0;
    const o = { k: clamp(p.speed / 7, 0, 1), phase: p.phase, stride: stride(p.look), lean: p.lean, beat, move: p.dance, seed: p.slot };
    if (p.comet) POSES.glide(r, t, o); else if (p.mode === 'pony') { if (p.emoteT > 0 && p.emote === 'cheer') POSES.cheer(r, t); POSES.ride(r, t, { ...o, phase: p.ride.phase }); } else if (p.mode === 'car') { POSES.sit(r, t, { hold: p.seat === p.ride.driver, steer: p.ride.steer, seed: p.slot }); if (p.emote) { r.set(B.armL, -0.1, 0, 2.5); r.set(B.armR, -0.1, 0, -2.5); } } else if (p.mode === 'wheel') { POSES.sit(r, t, o); if (p.emote) { r.set(B.armR, 0, 0, -2.4); r.set(B.foreR, 0, 0, 0.4 * Math.sin(t * 9)); } }
    else if (p.swim) POSES.swim(r, t, o); else if (p.gliding) POSES.glide(r, t, o); else if (!p.grounded) (p.vy > 0 ? POSES.jump : POSES.fall)(r, t);
    else if (p.posing > 0) { POSES.pose(r, t, o); } else if (p.dance >= 0) { POSES.dance(r, t, o); rate = 22; if (p.dance % 4 === 2) spin = beat * Math.PI; } else if (p.emote === 'wave') POSES.wave(r, t); else if (p.emote === 'cheer') POSES.cheer(r, t); else if (p.emote === 'sit') { POSES.sit(r, t, o); r.toff[1] = -0.66; }
    else if (p.speed > 0.35) { p.skating ? POSES.skate(r, t, o) : POSES.run(r, t, o); rate = 24; } else POSES.idle(r, t);
    if (p.posing > 0) p.posing -= dt; r.ease(rate, dt); this.springs(dt, spin);
    p.wingT = p.gliding || p.comet || (p.ui === 'dress' && p.dressRow === 7) ? 1 : 0; p.wing = damp(p.wing, p.wingT, p.wingT ? 13 : 7, dt); const w = Math.max(0.001, p.wing), flap = Math.sin(t * (p.gliding ? 9 : 5)) * 0.38; r.sc[B.wingL] = r.sc[B.wingR] = w * 1.25; r.ry[B.wingL] = 0.30 + flap; r.ry[B.wingR] = -0.30 - flap;
    // faces: blink often, laugh when it is fun
    p.blink -= dt; if (p.blink < -0.12) p.blink = 1.6 + Math.random() * 3.4; const joy = p.dance >= 0 || p.emote || p.posing > 0 || (p.mode !== 'foot' && p.speed > 7), wow = p.comet || (!p.grounded && p.mode === 'foot' && Math.abs(p.vy) > 7); r.par[0] = wow ? 3 : joy ? 2 : p.blink < 0 ? 1 : 0;
    r.tint[0] = p.brand.color[0] * 0.55 + 0.45; r.tint[1] = p.brand.color[1] * 0.55 + 0.45; r.tint[2] = p.brand.color[2] * 0.55 + 0.45; r.tint[3] = 1;
    let pitch = 0, roll = 0, y = p.y; if (p.mode === 'car') { pitch = p.ride.pitch; roll = p.ride.roll; y -= 0.78; } else if (p.mode === 'pony' || p.mode === 'wheel') y -= 0.78; r.write(g.gfx.bones, p.x, y, p.z, p.yaw + spin, pitch, roll);
    p.headY = y + 1.95; p.footY = y;
  }
  /** hair and skirt lag behind movement: two damped springs in the doll's own space */
  springs(dt, spin) {
    const p = this, r = p.rig, vx = (p.x - p.last[0]) / Math.max(dt, 1e-3), vy = (p.y - p.last[1]) / Math.max(dt, 1e-3), vz = (p.z - p.last[2]) / Math.max(dt, 1e-3), c = Math.cos(p.yaw), s = Math.sin(p.yaw), f = clamp(vx * s + vz * c, -14, 14), l = clamp(vx * c - vz * s, -14, 14), H = p.hairV;
    const goalF = clamp(f * 0.055 - Math.min(0, vy) * -0.03, -0.5, 0.85) + (spin ? 0.45 : 0), goalL = clamp(-l * 0.05 - p.lean * 0.6, -0.6, 0.6), up = clamp(-vy * 0.05, -0.3, 0.9); const st = Math.min(dt, 0.033);
    H[2] += ((goalF - H[0]) * 95 - H[2] * 9) * st; H[0] += H[2] * st; H[3] += ((goalL - H[1]) * 95 - H[3] * 9) * st; H[1] += H[3] * st;
    const lean = r.rx[B.hips] + r.rx[B.spine] + r.rx[B.chest] + r.rx[B.head]; r.rx[B.hairA] = H[0] * 0.55 + up * 0.7 - lean * 0.45; r.rz[B.hairA] = H[1] * 0.6; r.rx[B.hairB] = H[0] * 0.75 + up * 0.6 - lean * 0.25; r.rz[B.hairB] = H[1] * 0.8;
    r.rx[B.skirt] = clamp(H[0] * 0.40 - r.rx[B.hips] * 0.55, -0.6, 0.6); r.rz[B.skirt] = H[1] * 0.35; r.sc[B.skirt] = 1 + clamp(up * 0.22, 0, 0.2) + (spin ? 0.12 : 0) + (p.mode !== 'foot' ? 0.06 : 0);
    if (p.mode !== 'foot' || p.emote === 'sit') r.rx[B.skirt] = -0.62;
  }
}
export const cabinSeat = (k, side) => { const a = k / CABINS * TAU; return [Math.cos(a) * WHEEL_R + side * 0.33, Math.sin(a) * WHEEL_R - 1.33, 0.05]; };
