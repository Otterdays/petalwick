// The Bloom Map: a 512x512 picture of where the children have been, and in whose colour.
// It is the heart of the game. The GPU reads it to wake up land, houses and flowers.
// rgb = blended player colour, a = how awake (solo tops out at 0.70, two friends together reach 1.0).
import { clamp } from '../core/math.js';
import { REGIONS, HALF } from './terrain.js';

export const PS = 512, CELL = 2, SOLO = 178, BOTH = 255;
const TILE = 32, V1 = 256; // saves: cells along a square; how wide the map was in version 1

export class Paint {
  constructor(height) {
    this.px = new Uint8Array(PS * PS * 4); this.goal = new Uint8Array(PS * PS); this.who = new Uint8Array(PS * PS);
    for (let k = 0; k < PS * PS; k++) { this.px[k * 4] = 255; this.px[k * 4 + 1] = 190; this.px[k * 4 + 2] = 220; }
    this.live = new Int32Array(PS * PS); this.isLive = new Uint8Array(PS * PS); this.n = 0; this.dirty = [PS, PS, -1, -1];
    // which region owns each land cell
    this.reg = new Uint8Array(PS * PS).fill(255); this.total = REGIONS.map(() => 0); this.done = REGIONS.map(() => 0);
    for (let j = 0; j < PS; j++) for (let i = 0; i < PS; i++) {
      const x = (i + 0.5) * CELL - HALF, z = (j + 0.5) * CELL - HALF; if (height(x, z) < 0.2) continue;
      REGIONS.forEach((r, k) => { if ((x - r.x) ** 2 + (z - r.z) ** 2 < r.r * r.r) { this.reg[j * PS + i] = k; this.total[k]++; } });
    }
  }
  /** a brand-new island already has one small garden awake around the fountain, as an invitation */
  invite(cols) { for (let k = 0; k < 40; k++) { const a = k * 2.39996, d = Math.sqrt(k / 40) * 15; this.stamp(Math.cos(a) * d, 10 + Math.sin(a) * d, 5, cols[Math.floor((a / 6.2832 % 1) * 4) % 4], k % 4, 200); } }
  at(x, z) { return clamp(Math.floor((z + HALF) / CELL), 0, PS - 1) * PS + clamp(Math.floor((x + HALF) / CELL), 0, PS - 1); }
  amount(x, z) { return this.px[this.at(x, z) * 4 + 3]; }
  progress(k) { return this.done[k] / this.total[k]; }

  /** bloom a soft circle. Returns how many cells newly woke up. */
  stamp(x, z, r, col, player, force = 0) {
    if (!(x * 0 === 0 && z * 0 === 0 && r > 0)) return 0; // a place that is not a number wakes nothing
    const i0 = Math.max(0, Math.floor((x - r + HALF) / CELL)), i1 = Math.min(PS - 1, Math.floor((x + r + HALF) / CELL));
    const j0 = Math.max(0, Math.floor((z - r + HALF) / CELL)), j1 = Math.min(PS - 1, Math.floor((z + r + HALF) / CELL)); let woke = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const dx = (i + 0.5) * CELL - HALF - x, dz = (j + 0.5) * CELL - HALF - z, d = Math.sqrt(dx * dx + dz * dz) / r; if (d >= 1) continue;
      const q = j * PS + i, w = 1 - d * d; if (w > 0.35) this.who[q] |= 1 << player;
      const m = this.who[q], shared = (m & (m - 1)) !== 0, top = force || (shared ? BOTH : SOLO), g = Math.min(top, Math.round(top * Math.min(1, w * 1.8)));
      if (g > this.goal[q]) { if (this.goal[q] < 100 && g >= 100) { woke++; const R = this.reg[q]; if (R < 255) this.done[R]++; } this.goal[q] = g; }
      const o = q * 4, a = this.px[o + 3], k = a < 24 ? 1 : 0.10 * w; // fresh ground takes your colour, bloomed ground blends
      for (let c = 0; c < 3; c++) { const v = col[c] * 255, now = this.px[o + c]; this.px[o + c] = now + Math.sign(v - now) * Math.ceil(Math.abs(v - now) * k * 0.999); }
      this.touch(i, j); if (a < this.goal[q] && !this.isLive[q]) { this.isLive[q] = 1; this.live[this.n++] = q; }
    }
    return woke;
  }
  touch(i, j) { const d = this.dirty; if (i < d[0]) d[0] = i; if (j < d[1]) d[1] = j; if (i > d[2]) d[2] = i; if (j > d[3]) d[3] = j; }
  /** flowers keep opening behind you */
  step(dt) {
    this.acc = (this.acc || 0) + dt * 300; const inc = this.acc | 0; if (!inc) return; this.acc -= inc; let w = 0;
    for (let k = 0; k < this.n; k++) {
      const q = this.live[k], o = q * 4 + 3, v = Math.min(this.goal[q], this.px[o] + inc); this.px[o] = v; this.touch(q % PS, (q / PS) | 0);
      if (v < this.goal[q]) this.live[w++] = q; else this.isLive[q] = 0;
    } this.n = w;
  }
  flush(renderer) { const d = this.dirty; if (d[2] < 0) return; renderer.updatePaint(this.px, d[0], d[1], d[2], d[3]); this.dirty = [PS, PS, -1, -1]; }
  recount() { this.done.fill(0); for (let q = 0; q < PS * PS; q++) if (this.goal[q] >= 100 && this.reg[q] < 255) this.done[this.reg[q]]++; }
  /** a number that changes whenever anything in square tj, ti does. All 256 squares take about a millisecond, turning one into text takes ten times as long as looking at it */
  mark(tj, ti) {
    const w = this.words ??= new Uint32Array(this.px.buffer, this.px.byteOffset, PS * PS), who = this.who; let h = 17, any = 0;
    for (let j = 0; j < TILE; j++) for (let q = (tj * TILE + j) * PS + ti * TILE, e = q + TILE; q < e; q++) { const v = w[q], m = who[q]; any |= (v >>> 24) | m; h = Math.imul(h ^ v, 0x9E3779B1); h = Math.imul((h ^ (h >>> 15)) + m, 0x85EBCA77); }
    return any ? (h >>> 0) + 1 : 0;
  }
  /** the text of square n, or null where nobody has been. A square that has not changed keeps its text */
  square(n) {
    const W = PS / TILE, tj = Math.floor(n / W), ti = n % W, kept = this.kept ??= new Map(), mark = this.mark(tj, ti), old = kept.get(n); if (!mark) { kept.delete(n); return null; } if (old && old.mark === mark) return old.text;
    const t = new Uint8Array(TILE * TILE * 5); for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const q = (tj * TILE + j) * PS + ti * TILE + i, o = (j * TILE + i) * 5; if (this.px[q * 4 + 3] || this.who[q]) { for (let c = 0; c < 4; c++) t[o + c] = this.px[q * 4 + c]; t[o + 4] = this.who[q]; } }
    const text = b64(t); kept.set(n, { mark, text }); return text;
  }
  /** one square a frame is made ready ahead of time, so that saving never holds up the game */
  tidy() { this.square(this.turn = ((this.turn ?? -1) + 1) % (PS / TILE) ** 2); }
  /** only the squares somebody has been to: a new island saves as nearly nothing, and a full one stays small */
  save() { const tiles = {}; for (let n = 0; n < (PS / TILE) ** 2; n++) { const t = this.square(n); if (t) tiles[n] = t; } return { size: PS, tiles }; }
  load(s) {
    if (!s) return false; const put = (q, src, o, who) => { if (!src[o + 3] && !who) return; for (let c = 0; c < 4; c++) this.px[q * 4 + c] = src[o + c]; this.who[q] = who; };
    if (s.tiles) { // v2
      if (s.size !== PS) return false; const all = []; try { for (const [k, v] of Object.entries(s.tiles)) { const t = unb64(v); if (t.length !== TILE * TILE * 5 || !(k >= 0 && k < (PS / TILE) ** 2)) return false; all.push([+k, t]); } } catch { return false; }
      for (const [k, t] of all) { const ti = k % (PS / TILE), tj = Math.floor(k / (PS / TILE)); for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { const o = (j * TILE + i) * 5; put((tj * TILE + j) * PS + ti * TILE + i, t, o, t[o + 4]); } }
    } else { // v1: the 512 m island, which now lies in the middle of a bigger sea
      let p, w; try { p = unb64(s.px); w = unb64(s.who); } catch { return false; } if (p.length !== V1 * V1 * 4 || w.length !== V1 * V1) return false;
      const d = (PS - V1) / 2; for (let j = 0; j < V1; j++) for (let i = 0; i < V1; i++) { const o = j * V1 + i; put((j + d) * PS + i + d, p, o * 4, w[o]); }
    }
    for (let q = 0; q < PS * PS; q++) this.goal[q] = this.px[q * 4 + 3]; this.recount(); return true;
  }
}
const b64 = (u) => { let s = ''; for (let k = 0; k < u.length; k += 8192) s += String.fromCharCode(...u.subarray(k, k + 8192)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
