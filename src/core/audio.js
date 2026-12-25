// All music and sound is synthesised live: no files. Every player IS an instrument.
// Songs live in songs.js and share one tempo grid, so beat() keeps every dance in time.
// The nearer friends are to each other, the fuller the song. Everything that dances reads beat().
import { SPB, SONGS, FAR, AIRSHIP } from './songs.js';

const MAXV = 40;                                            // most sounds alive at once; extras are dropped quietly
const hz = (n) => 261.63 * Math.pow(2, n / 12);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export class Sound {
  constructor() {
    this.t0 = performance.now() / 1000; this.level = [0, 0, 0, 0, 0]; this.party = 0; this.night = 0; this.step = 0; this.musicOn = true; this.vol = { master: 1, music: 1, sound: 1, nature: 1 };
    this.song = 'home'; this.prev = null; this.prevUntil = 0; this.buses = {}; this.voices = 0; this.pans = new Map(); this.candidate = null; this.since = 0;
    this.env = { wind: 0, shore: 0, water: 0, leaves: 0 }; this.amb = null;
  }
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
    const c = this.ctx = new A({ latencyHint: 'interactive' }); this.master = c.createGain(); this.master.gain.value = 0.75;
    // the limiter: four children pressing at once turn up the volume, never past the top
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.knee.value = 4; lim.ratio.value = 20; lim.attack.value = 0.004; lim.release.value = 0.2; this.master.connect(lim).connect(c.destination);
    this.music = c.createGain(); this.music.gain.value = 0.42; this.sfx = c.createGain(); this.sfx.gain.value = 0.6; this.wild = c.createGain(); this.wild.gain.value = 0.6; for (const g of [this.music, this.sfx, this.wild]) g.connect(this.master);
    const d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain(); d.delayTime.value = SPB * 0.75; fb.gain.value = 0.36; lp.type = 'lowpass'; lp.frequency.value = 2600; wet.gain.value = 0.34; this.echo = c.createGain(); this.echo.connect(d); d.connect(lp).connect(fb).connect(d); lp.connect(wet).connect(this.master); for (const g of [this.music, this.sfx, this.wild]) g.connect(this.echo); this.mix({});
    const n = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate), q = n.getChannelData(0); for (let k = 0; k < q.length; k++) q[k] = Math.random() * 2 - 1; this.noise = n;
    this.bus(this.song).g.gain.value = 1; this.ambient();
    this.next = c.currentTime + 0.1; this.origin = this.next; c.resume();
  }
  now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000 - this.t0; }
  beat() { return this.ctx && this.ctx.state === 'running' ? Math.max(0, (this.ctx.currentTime - this.origin) / SPB) : (performance.now() / 1000 - this.t0) / SPB; }
  /** one bus per song: a gain (for the cross-fade) and an optional filter in front of it */
  bus(id) {
    if (this.buses[id]) return this.buses[id]; const c = this.ctx, S = SONGS[id] || SONGS.home, g = c.createGain(); g.gain.value = 0; g.connect(this.music);
    const b = this.buses[id] = { g, in: g, soft: null };
    if (S.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = S.lp; f.connect(g); b.in = f; }
    return b;
  }
  /** a soft low-pass for the strings of a song, made once per song */
  softOf(b) { if (!b.soft) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1300; f.connect(b.g); b.soft = f; } return b.soft; }
  soft() { return this.softOf(this.bus(this.song)); }
  /** a stereo panner per bus and position, shared by every note that uses it (positions in tenths) */
  panner(to, pan) {
    const k = Math.round(pan * 10) / 10; let m = this.pans.get(to); if (!m) this.pans.set(to, m = new Map());
    let p = m.get(k); if (!p) { p = this.ctx.createStereoPanner(); p.pan.value = k; p.connect(to); m.set(k, p); } return p;
  }
  tone(f, t, len, vol, { type = 'sine', to = this.music, a = 0.005, slide = 0, pan = 0 } = {}) {
    const c = this.ctx; if (this.voices >= MAXV) return;
    const o = c.createOscillator(), g = c.createGain(); this.voices++; o.onended = () => { this.voices--; };
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(pan ? this.panner(to, pan) : to); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t, len, vol, f = 6000, type = 'highpass', to = this.music) {
    const c = this.ctx; if (this.voices >= MAXV) return; this.voices++;
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.onended = () => { this.voices--; };
    s.buffer = this.noise; s.loop = len > 0.4; b.type = type; b.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(to); s.start(t, Math.random() * 0.2, len + 0.02); s.stop(t + len + 0.02);
  }
  /** the sea, the wind, a murmur of water: looping noise, quiet, levels set by place() */
  ambient() {
    const c = this.ctx, loop = (type, f, q, sweep = 0, swell = false) => {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
      s.connect(b); let last = b;
      if (swell) { const sw = c.createGain(), lfo = c.createOscillator(), a = c.createGain(); sw.gain.value = 1; lfo.frequency.value = 0.09; a.gain.value = 0.35; lfo.connect(a).connect(sw.gain); lfo.start(); b.connect(sw); last = sw; }
      if (sweep) { const lfo = c.createOscillator(), a = c.createGain(); lfo.frequency.value = 0.05; a.gain.value = sweep; lfo.connect(a).connect(b.frequency); lfo.start(); }
      last.connect(g).connect(this.wild); s.start(); return { g };
    };
    this.amb = { sea: loop('lowpass', 700, 0.7, 0, true), wind: loop('bandpass', 520, 0.9, 200), water: loop('bandpass', 1500, 0.6) };
  }
  /** a song's chords, melody and rhythm, on its own bus. Every child's instrument plays along. */
  play(s, t, id = this.song) {
    const S = SONGS[id] || SONGS.home, bus = this.bus(id), to = bus.in;
    const bar = Math.floor(s / 8), ch = S.ch[bar % 4], e = s % 8, L = this.level, lv = (k) => L[k] || 0;
    const night = clamp(this.night), oct = this.night > 0.5 ? -12 : 0, soft = 1 - 0.4 * night, sparse = this.night > 0.5;
    const m = S.tune[s % 32], C = S.chord, Bs = S.bass, LD = S.lead, T = S.strings, P = S.pluck, D = S.drum;
    if (C.e.includes(e)) for (const n of ch.slice(0, C.n)) this.tone(hz(n + C.off), t, C.len, C.vol * soft, { type: C.type, a: C.a, to });
    if (Bs.e.includes(e)) this.tone(hz(ch[0] - 24), t, Bs.len, Bs.vol * soft, { type: Bs.type, a: Bs.a, to });
    if (lv(0) > 0.02) this.tone(hz(ch[S.harp[e]] + 12 + oct), t, 0.9, 0.075 * lv(0) * soft, { type: 'triangle', pan: -0.35, to });               // Heart: harp
    if (lv(1) > 0.02 && m !== null && !(sparse && bar % 2)) {                                                                                 // Star: music box, lead
      const n = hz(m + 24), v = lv(1) * soft; this.tone(n, t, LD.len, LD.vol * v, { type: LD.type, a: LD.a, pan: 0.3, to });
      if (LD.harm) this.tone(n * 3, t, 0.25, 0.016 * v, { pan: 0.3, to });
      if (LD.breath) this.hiss(t, 0.25, 0.012 * v, 3000, 'bandpass', to);
    }
    if (lv(2) > 0.02 && T.e.includes(e)) for (const k of T.idx) this.tone(hz(ch[k] + T.off), t, T.len, T.vol * lv(2) * soft, { type: T.type, a: T.a, to: this.softOf(bus) }); // Moon: strings
    if (lv(3) > 0.02 && P.e.includes(e) && !(sparse && e % 4)) this.tone(hz(ch[(s >> 1) % 3]), t, P.len, P.vol * lv(3) * soft, { type: P.type, pan: 0.1, to }); // Clover: marimba
    if (S.flute && lv(4) > 0.02 && (e === 0 || e === 4)) {                                                                                    // the fifth child: a flute answering the tune
      const f = S.tune[(s + 16) % 32]; if (f !== null) { const v = lv(4) * soft; this.tone(hz(f + 36), t, 0.5, 0.05 * v, { type: 'sine', a: 0.08, pan: -0.25, to }); this.hiss(t, 0.3, 0.004 * v, 3800, 'bandpass', to); }
    }
    if (D.e.includes(e)) {                                                                                                                    // drums: wood knocks, timpani, a soft brush
      if (D.kind === 'wood') { this.tone(190, t, 0.12, 0.09 * soft, { slide: 0.55, to }); this.hiss(t, 0.05, 0.05 * soft, 1100, 'bandpass', to); }
      else if (D.kind === 'timp') this.tone(hz(-19), t, 0.6, 0.12 * soft, { slide: 0.8, to });
      else if (D.kind === 'soft') this.hiss(t, 0.1, 0.03 * soft, 400, 'lowpass', to);
    }
  }
  /** the party beat for dancing children: a thump, a clap of hiss. Played once, whatever song is on. */
  dance(s, t) {
    const e = s % 8;
    if (e % 2 === 0) this.tone(120, t, 0.2, 0.30 * this.party, { slide: 0.35 }); else this.hiss(t, 0.06, 0.07 * this.party);
    if (e % 4 === 2) this.hiss(t, 0.14, 0.09 * this.party, 1800, 'bandpass');
  }
  /** a small bird now and then by day, two sleepy crickets by night. Always far below the music. */
  nature(s, t) {
    const to = this.wild, pan = Math.random() * 1.4 - 0.7; if (!(this.vol.nature > 0)) return;
    if (this.night > 0.6) { if (s % 8 === 0 || s % 16 === 5) for (let k = 0; k < 3; k++) this.tone(s % 8 ? 3900 : 3500, t + k * 0.055, 0.045, 0.006, { to, pan: s % 8 ? 0.5 : -0.5 }); }
    else if (this.night < 0.3 && s % 6 === 0 && Math.random() < 0.3) { const f = 2100 + Math.random() * 900, n = 2 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) this.tone(f * (k & 1 ? 1.19 : 1), t + k * 0.13, 0.1, 0.012, { to, pan, a: 0.015, slide: k & 1 ? 0.85 : 1.2 }); }
  }
  /** which song a child hears: the airship lounge, the sky above 60 m, the castle hill, a far isle, else home */
  songOf(p, regionAt) {
    const y = p.footY ?? p.y ?? 0, x = p.x, z = p.z;
    if (y >= AIRSHIP.y0 && y <= AIRSHIP.y1 && Math.hypot(x - AIRSHIP.x, z - AIRSHIP.z) < AIRSHIP.r) return 'lounge';
    if (y > 60) return 'sky';
    const r = regionAt ? regionAt(x, z) : null;
    if (r === 'palace' || FAR.includes(r)) return r;
    return 'home';
  }
  /** where the children are: most of them decide the song (a tie keeps the present one). Call every frame.
   *  regionAt(x, z) gives a region id or nothing. env (optional) sets the ambience: shore, water, leaves, 0 to 1. */
  place(players, regionAt, env) {
    if (!players || !players.length) return;
    const counts = new Map(); let top = 0;
    for (const p of players) { const k = this.songOf(p, regionAt), n = (counts.get(k) || 0) + 1; counts.set(k, n); top = Math.max(top, p.footY ?? p.y ?? 0); }
    const most = Math.max(...counts.values()), tied = [...counts].filter(([, n]) => n === most).map(([k]) => k), now = this.now();
    if (tied.length === 1 && tied[0] !== this.song) {
      if (this.candidate !== tied[0]) { this.candidate = tied[0]; this.since = now; } else if (now - this.since >= 1) this.switchTo(tied[0], now);
    } else this.candidate = null;
    this.env = { wind: clamp((top - 30) / 40), shore: clamp(env?.shore ?? 0), water: clamp(env?.water ?? 0), leaves: clamp(env?.leaves ?? 0) };
    if (this.amb && this.ctx) { const t = this.ctx.currentTime, A = this.amb; A.sea.g.gain.setTargetAtTime(0.06 * this.env.shore, t, 1.5); A.water.g.gain.setTargetAtTime(0.035 * this.env.water, t, 1.5); A.wind.g.gain.setTargetAtTime(0.05 * this.env.wind, t, 1.5); }
  }
  /** a soft cross-fade of about three seconds; the old song plays on under it for six */
  switchTo(id, now) {
    this.candidate = null; if (id === this.song) return;
    const old = this.song; this.prev = old; this.prevUntil = now + 6; this.song = id; const c = this.ctx; if (!c) return;
    this.bus(id).g.gain.setTargetAtTime(1, c.currentTime, 1.0); this.bus(old).g.gain.setTargetAtTime(0, c.currentTime, 1.0);
  }
  /** call every frame; schedules a quarter second ahead, never in the past */
  update() {
    const c = this.ctx; if (!c || c.state !== 'running') return; if (this.prev && c.currentTime > this.prevUntil) this.prev = null;
    if (this.next < c.currentTime) { const skip = Math.ceil((c.currentTime - this.next) / (SPB / 2)); this.next += skip * SPB / 2; this.step += skip; }
    while (this.next < c.currentTime + 0.25) {
      if (this.musicOn) { this.play(this.step, this.next, this.song); if (this.prev) this.play(this.step, this.next, this.prev); if (this.party > 0.05) this.dance(this.step, this.next); }
      this.nature(this.step, this.next);
      if (this.env.leaves > 0 && Math.random() < 0.03 * this.env.leaves) this.hiss(this.next, 0.05, 0.010 * this.env.leaves, 3600 + Math.random() * 1400, 'bandpass', this.wild);
      this.next += SPB / 2; this.step++;
    }
  }
  /** one-shot effects by name */
  fx(name, v = 1, who = 0) {
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, to = this.sfx, N = (n, d, len = 0.5, vol = 0.16, type = 'sine') => this.tone(hz(n), t + d, len, vol * v, { type, to });
    const own = [1, 1.122, 0.891, 1.26][who]; // every player hops in their own note
    const S = { jump: () => this.tone(330 * own, t, 0.16, 0.10 * v, { slide: 1.7, to }), step: () => this.hiss(t, 0.04, 0.028 * v, 700 * own, 'lowpass', to), swish: () => this.hiss(t, 0.22, 0.035 * v, 2400 * own, 'bandpass', to), mount: () => this.tone(440 * own, t, 0.18, 0.09 * v, { slide: 1.5, to }), march: () => { this.hiss(t, 0.07, 0.04 * v, 7000, 'highpass', to); N(who * 2 - 5, 0, 0.18, 0.05, 'triangle'); }, flutter: () => { this.tone(520, t, 0.22, 0.09 * v, { slide: 1.6, to }); this.hiss(t, 0.2, 0.05, 3000, 'bandpass', to); }, land: () => this.tone(170, t, 0.09, 0.10 * v, { slide: 0.6, to }), boing: () => { this.tone(180, t, 0.4, 0.24, { slide: 3.4, to }); N(12, 0.05, 0.4, 0.08); },
      star: () => { this.run = t - (this.runT || 0) < 2.5 ? Math.min(9, (this.run || 0) + 1) : 0; this.runT = t; const n = [0, 2, 4, 7, 9][this.run % 5] + 12 * Math.floor(this.run / 5) + 12; N(n, 0, 0.6, 0.15); N(n + 12, 0.06, 0.5, 0.07); }, pop: () => this.tone(680 + Math.random() * 200, t, 0.07, 0.07 * v, { slide: 1.4, to }), splash: () => this.hiss(t, 0.35, 0.16 * v, 1100, 'bandpass', to), whoosh: () => { this.hiss(t, 0.7, 0.13, 900, 'bandpass', to); this.tone(300, t, 0.7, 0.07, { slide: 3, to }); },
      click: () => this.tone(880, t, 0.05, 0.07, { to }), open: () => { N(7, 0, 0.2, 0.10); N(12, 0.06, 0.3, 0.10); }, close: () => { N(12, 0, 0.2, 0.09); N(7, 0.06, 0.25, 0.09); }, join: () => [0, 4, 7, 12, 16].forEach((n, k) => N(n + 12, k * 0.07, 0.5, 0.12, 'triangle')), shutter: () => { this.hiss(t, 0.05, 0.24, 2500, 'highpass', to); this.hiss(t + 0.09, 0.07, 0.18, 1500, 'highpass', to); }, count: () => N(12, 0, 0.18, 0.14, 'triangle'),
      gift: () => [0, 4, 7, 11, 14, 19, 24].forEach((n, k) => N(n + 7, k * 0.08, 0.7, 0.12, 'triangle')), heart: () => { N(16, 0, 0.3, 0.12); N(21, 0.09, 0.5, 0.12); }, neigh: () => { this.tone(620, t, 0.35, 0.07, { type: 'triangle', slide: 1.35, to }); this.tone(840, t + 0.28, 0.4, 0.07, { type: 'triangle', slide: 0.55, to }); }, honk: () => { N(4, 0, 0.18, 0.11, 'triangle'); N(7, 0, 0.18, 0.11, 'triangle'); N(4, 0.24, 0.3, 0.11, 'triangle'); N(9, 0.24, 0.3, 0.11, 'triangle'); },
      awake: () => { [0, 4, 7, 12, 16, 19, 24, 28].forEach((n, k) => N(n, k * 0.11, 1.8, 0.13, 'triangle')); [0, 7, 12, 16].forEach((n) => N(n, 0.95, 3, 0.12)); this.hiss(t + 0.9, 1.6, 0.10, 5000, 'highpass', to); }, firework: () => { this.hiss(t, 0.5, 0.11 * v, 700, 'lowpass', to); this.hiss(t + 0.1, 0.8, 0.04 * v, 6000, 'highpass', to); },
      // new: a little more to play with. Short, soft, friendly.
      bell: () => { N(24, 0, 1.8, 0.12); N(31, 0, 0.9, 0.035); }, chime: () => [12, 16, 19].forEach((n, k) => N(n + 12, k * 0.09, 0.7, 0.10, 'triangle')),
      drum: () => { this.tone(170, t, 0.2, 0.2 * v, { slide: 0.5, to }); this.hiss(t, 0.06, 0.05 * v, 900, 'lowpass', to); },
      splashbig: () => { this.hiss(t, 0.7, 0.2 * v, 900, 'bandpass', to); this.hiss(t + 0.05, 1.0, 0.07 * v, 400, 'lowpass', to); },
      bubble: () => { for (let k = 0; k < 4; k++) this.tone(260 + k * 110 + Math.random() * 40, t + k * 0.09, 0.09, 0.06 * v, { slide: 1.8, to }); },
      whistle: () => this.tone(900 * own, t, 0.35, 0.07 * v, { type: 'sine', a: 0.04, slide: 1.3, to }),
      cheer: () => { this.hiss(t, 0.9, 0.06 * v, 1500, 'bandpass', to); [12, 16, 19, 24].forEach((n, k) => N(n, 0.1 * k, 0.45, 0.06, 'triangle')); },
      clap: () => { for (let k = 0; k < 3; k++) this.hiss(t + k * 0.013, 0.03, 0.14 * v, 2200, 'bandpass', to); this.hiss(t + 0.045, 0.12, 0.07 * v, 1400, 'bandpass', to); },
      magic: () => { this.tone(500, t, 0.6, 0.05 * v, { type: 'sine', slide: 4, to }); N(24, 0.1, 0.5, 0.05, 'triangle'); N(31, 0.2, 0.45, 0.04, 'triangle'); },
      creak: () => { this.tone(120, t, 0.5, 0.05 * v, { type: 'sawtooth', slide: 1.25, a: 0.05, to }); this.hiss(t, 0.4, 0.025 * v, 600, 'bandpass', to); },
      train: () => { this.tone(90, t, 0.9, 0.06 * v, { slide: 1.1, to }); for (let k = 0; k < 4; k++) this.hiss(t + k * 0.24, 0.12, 0.09 * v, 350, 'lowpass', to); },
      horn: () => { N(-5, 0, 0.9, 0.08 * v, 'triangle'); N(0, 0, 0.9, 0.05 * v, 'triangle'); } };
    if (S[name]) S[name]();
  }
}
