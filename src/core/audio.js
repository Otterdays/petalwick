// All music and sound is synthesised live: no files. Every player IS an instrument.
// The nearer friends are to each other, the fuller the song. Everything that dances reads beat().
const BPM = 104, SPB = 60 / BPM;
const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 19]]; // Cmaj7 Am7 Fmaj7 G
const PENTA = [0, 2, 4, 7, 9]; const hz = (n) => 261.63 * Math.pow(2, n / 12);
const TUNE = [4, 2, 3, null, 4, 5, 3, null, 2, 3, 1, null, 2, null, 0, null, 4, 2, 3, 5, 7, 5, 4, null, 3, 4, 2, 1, 2, null, null, null];

export class Sound {
  constructor() { this.t0 = performance.now() / 1000; this.level = [0, 0, 0, 0]; this.party = 0; this.night = 0; this.step = 0; this.musicOn = true; this.vol = { master: 1, music: 1, sound: 1, nature: 1 }; }
  /** loudness of each part, 1 is normal. Works before the sound has started, too */
  mix(v) {
    Object.assign(this.vol, v); this.musicOn = this.vol.music > 0 && this.vol.master > 0; const c = this.ctx, { master, music, sound, nature } = this.vol; if (!c) return;
    for (const [g, x] of [[this.master, 0.75 * master], [this.music, 0.42 * music], [this.sfx, 0.6 * sound], [this.wild, 0.6 * nature]]) g.gain.setTargetAtTime(x, c.currentTime, 0.03); // glides, so it never clicks
  }
  /** a taste of one part, played when its loudness is changed */
  sample(part) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime + 0.02;
    if (part === 'music') [0, 4, 7, 12].forEach((n, k) => this.tone(hz(n + 12), t + k * 0.12, 0.9, 0.09, { type: 'triangle' }));
    else if (part === 'nature') for (let k = 0; k < 3; k++) this.tone(k & 1 ? 2850 : 2400, t + k * 0.13, 0.1, 0.03, { to: this.wild, a: 0.015, slide: k & 1 ? 0.85 : 1.2 });
    else this.fx(part === 'master' ? 'heart' : 'star');
  }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const A = window.AudioContext; if (!A) return;
    const c = this.ctx = new A({ latencyHint: 'interactive' }); this.master = c.createGain(); this.master.gain.value = 0.75; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; this.master.connect(comp).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.42; this.sfx = c.createGain(); this.sfx.gain.value = 0.6; this.wild = c.createGain(); this.wild.gain.value = 0.6; for (const g of [this.music, this.sfx, this.wild]) g.connect(this.master);
    const d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain(); d.delayTime.value = SPB * 0.75; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2600; wet.gain.value = 0.34; this.echo = c.createGain(); this.echo.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(wet).connect(this.master); for (const g of [this.music, this.sfx, this.wild]) g.connect(this.echo); this.mix({});
    this.next = c.currentTime + 0.1; this.origin = this.next; c.resume(); const n = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), q = n.getChannelData(0); for (let k = 0; k < q.length; k++) q[k] = Math.random() * 2 - 1; this.noise = n;
  }
  beat() { return this.ctx && this.ctx.state === 'running' ? Math.max(0, (this.ctx.currentTime - this.origin) / SPB) : (performance.now() / 1000 - this.t0) / SPB; }
  tone(f, t, len, vol, { type = 'sine', to = this.music, a = 0.005, slide = 0, pan = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(to); } else g.connect(to); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t, len, vol, f = 6000, type = 'highpass', to = this.music) { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 0.2, len + 0.02); }
  /** call every frame; schedules a quarter second ahead */
  update() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - 0.5) { const skip = Math.ceil((c.currentTime - this.next) / (SPB / 2)); this.next += skip * SPB / 2; this.step += skip; }
    while (this.next < c.currentTime + 0.25) { if (this.musicOn) this.play(this.step, this.next); this.nature(this.step, this.next); this.next += SPB / 2; this.step++; }
  }
  play(s, t) {
    const bar = Math.floor(s / 8), ch = CH[bar % 4], e = s % 8, L = this.level, oct = this.night > 0.5 ? -12 : 0;
    if (e === 0) for (const n of ch.slice(0, 3)) this.tone(hz(n - 12), t, SPB * 4.2, 0.055, { type: 'triangle', a: 0.35 });
    if (e % 4 === 0) this.tone(hz(ch[0] - 24), t, SPB * 1.6, 0.13, { type: 'sine', a: 0.02 });
    if (L[0] > 0.02) this.tone(hz(ch[[0, 1, 2, 3, 2, 1, 2, 3][e]] + 12 + oct), t, 0.9, 0.075 * L[0], { type: 'triangle', pan: -0.35 });                               // Heart: harp
    const m = TUNE[s % 32]; if (L[1] > 0.02 && m !== null && bar % 8 < 6) { const n = hz(PENTA[m % 5] + 12 * Math.floor(m / 5) + 24); this.tone(n, t, 1.3, 0.07 * L[1], { pan: 0.3 }); this.tone(n * 3, t, 0.25, 0.016 * L[1], { pan: 0.3 }); } // Star: music box
    if (L[2] > 0.02 && e === 0) for (const n of [ch[1], ch[3]]) this.tone(hz(n + 12), t, SPB * 4, 0.030 * L[2], { type: 'sawtooth', a: 0.7, to: this.soft() });      // Moon: strings
    if (L[3] > 0.02 && [0, 3, 6].includes(e)) this.tone(hz(ch[(s >> 1) % 3]), t, 0.35, 0.14 * L[3], { type: 'sine', pan: 0.1 });                                      // Clover: marimba
    if (this.party > 0.05) { if (e % 2 === 0) this.tone(120, t, 0.2, 0.30 * this.party, { slide: 0.35 }); else this.hiss(t, 0.06, 0.07 * this.party); if (e % 4 === 2) this.hiss(t, 0.14, 0.09 * this.party, 1800, 'bandpass'); }
  }
  /** a small bird now and then by day, two sleepy crickets by night. Always far below the music. */
  nature(s, t) {
    const to = this.wild, pan = Math.random() * 1.4 - 0.7; if (!(this.vol.nature > 0)) return;
    if (this.night > 0.6) { if (s % 8 === 0 || s % 16 === 5) for (let k = 0; k < 3; k++) this.tone(s % 8 ? 3900 : 3500, t + k * 0.055, 0.045, 0.006, { to, pan: s % 8 ? 0.5 : -0.5 }); }
    else if (this.night < 0.3 && s % 6 === 0 && Math.random() < 0.3) { const f = 2100 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) this.tone(f * (k & 1 ? 1.19 : 1), t + k * 0.13, 0.1, 0.012, { to, pan, a: 0.015, slide: k & 1 ? 0.85 : 1.2 }); }
  }
  soft() { if (!this.lpf) { this.lpf = this.ctx.createBiquadFilter(); this.lpf.type = 'lowpass'; this.lpf.frequency.value = 1300; this.lpf.connect(this.music); } return this.lpf; }
  /** one-shot effects by name */
  fx(name, v = 1, who = 0) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, to = this.sfx, N = (n, d, len = 0.5, vol = 0.16, type = 'sine') => this.tone(hz(n), t + d, len, vol * v, { type, to });
    const own = [1, 1.122, 0.891, 1.26][who]; // every player hops in their own note
    const S = { jump: () => this.tone(330 * own, t, 0.16, 0.10 * v, { slide: 1.7, to }), step: () => this.hiss(t, 0.04, 0.028 * v, 700 * own, 'lowpass', to), swish: () => this.hiss(t, 0.22, 0.035 * v, 2400 * own, 'bandpass', to), mount: () => this.tone(440 * own, t, 0.18, 0.09 * v, { slide: 1.5, to }), march: () => { this.hiss(t, 0.07, 0.04 * v, 7000, 'highpass', to); N(who * 2 - 5, 0, 0.18, 0.05, 'triangle'); }, flutter: () => { this.tone(520, t, 0.22, 0.09 * v, { slide: 1.6, to }); this.hiss(t, 0.2, 0.05, 3000, 'bandpass', to); }, land: () => this.tone(170, t, 0.09, 0.10 * v, { slide: 0.6, to }), boing: () => { this.tone(180, t, 0.4, 0.24, { slide: 3.4, to }); N(12, 0.05, 0.4, 0.08); },
      star: () => { this.run = t - (this.runT || 0) < 2.5 ? Math.min(9, (this.run || 0) + 1) : 0; this.runT = t; const n = PENTA[this.run % 5] + 12 * Math.floor(this.run / 5) + 12; N(n, 0, 0.6, 0.15); N(n + 12, 0.06, 0.5, 0.07); }, pop: () => this.tone(680 + Math.random() * 200, t, 0.07, 0.07 * v, { slide: 1.4, to }), splash: () => this.hiss(t, 0.35, 0.16 * v, 1100, 'bandpass', to), whoosh: () => { this.hiss(t, 0.7, 0.13, 900, 'bandpass', to); this.tone(300, t, 0.7, 0.07, { slide: 3, to }); },
      click: () => this.tone(880, t, 0.05, 0.07, { to }), open: () => { N(7, 0, 0.2, 0.10); N(12, 0.06, 0.3, 0.10); }, close: () => { N(12, 0, 0.2, 0.09); N(7, 0.06, 0.25, 0.09); }, join: () => [0, 4, 7, 12, 16].forEach((n, k) => N(n + 12, k * 0.07, 0.5, 0.12, 'triangle')), shutter: () => { this.hiss(t, 0.05, 0.24, 2500, 'highpass', to); this.hiss(t + 0.09, 0.07, 0.18, 1500, 'highpass', to); }, count: () => N(12, 0, 0.18, 0.14, 'triangle'),
      gift: () => [0, 4, 7, 11, 14, 19, 24].forEach((n, k) => N(n + 7, k * 0.08, 0.7, 0.12, 'triangle')), heart: () => { N(16, 0, 0.3, 0.12); N(21, 0.09, 0.5, 0.12); }, neigh: () => { this.tone(620, t, 0.35, 0.07, { type: 'triangle', slide: 1.35, to }); this.tone(840, t + 0.28, 0.4, 0.07, { type: 'triangle', slide: 0.55, to }); }, honk: () => { N(4, 0, 0.18, 0.11, 'triangle'); N(7, 0, 0.18, 0.11, 'triangle'); N(4, 0.24, 0.3, 0.11, 'triangle'); N(9, 0.24, 0.3, 0.11, 'triangle'); },
      awake: () => { [0, 4, 7, 12, 16, 19, 24, 28].forEach((n, k) => N(n, k * 0.11, 1.8, 0.13, 'triangle')); [0, 7, 12, 16].forEach((n) => N(n, 0.95, 3, 0.12)); this.hiss(t + 0.9, 1.6, 0.10, 5000, 'highpass', to); }, firework: () => { this.hiss(t, 0.5, 0.11 * v, 700, 'lowpass', to); this.hiss(t + 0.1, 0.8, 0.04 * v, 6000, 'highpass', to); } };
    if (S[name]) S[name]();
  }
}
