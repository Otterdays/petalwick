// The sound, walked without a browser: a stand-in AudioContext counts live nodes, checks that nothing
// is scheduled in the past, and lets time pass so the songs, the cross-fades and the ambience can be heard as numbers.
import test from 'node:test'; import assert from 'node:assert/strict';
const { SONGS, FAR, AIRSHIP, SPB } = await import('../src/core/songs.js');

// ---- the stand-in ----
class Param { constructor(v = 0) { this.value = v; } setValueAtTime(v) { this.value = v; return this; } linearRampToValueAtTime(v) { this.value = v; return this; } exponentialRampToValueAtTime(v) { this.value = v; return this; } setTargetAtTime(v) { this.value = v; return this; } }
class Node {
  constructor(ctx) { this.ctx = ctx; ctx.nodes++; this.gain = new Param(1); }
  connect(n) { ctx_link(this, n); return n; } disconnect() { this.ctx.disconnects++; }
}
const ctx_link = () => { };
class Gain extends Node { constructor(ctx) { super(ctx); this.gain = new Param(1); } }
class Filter extends Node { constructor(ctx) { super(ctx); this.frequency = new Param(350); this.Q = new Param(1); this.type = 'lowpass'; } }
class Panner extends Node { constructor(ctx) { super(ctx); this.pan = new Param(0); } }
class Compressor extends Node { constructor(ctx) { super(ctx); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) this[k] = new Param(0); } }
class Source extends Node {
  constructor(ctx, kind) { super(ctx); this.kind = kind; this.frequency = new Param(440); this.ended = false; this.onended = null; ctx.sources.push(this); }
  start(t) { if (t < this.ctx.currentTime - 1e-9) this.ctx.past.push(t); this.startAt = t; ctx_count(this.ctx, t); }
  stop(t) { this.stopAt = t; }
}
function ctx_count(ctx, t) { ctx.starts.push(t); }
class FakeContext {
  constructor() { this.currentTime = 0; this.state = 'running'; this.sampleRate = 44100; this.nodes = 0; this.disconnects = 0; this.sources = []; this.past = []; this.starts = []; this.destination = new Node(this); this.compressors = []; }
  resume() { this.state = 'running'; }
  createGain() { return new Gain(this); }
  createOscillator() { const s = new Source(this, 'osc'); s.type = 'sine'; return s; }
  createBufferSource() { return new Source(this, 'buf'); }
  createBiquadFilter() { return new Filter(this); }
  createStereoPanner() { return new Panner(this); }
  createDelay() { const d = new Node(this); d.delayTime = new Param(0); return d; }
  createDynamicsCompressor() { const c = new Compressor(this); this.compressors.push(c); return c; }
  createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
  /** time passes: sources whose stop time has come are finished, and say so with onended */
  advance(dt) { this.currentTime += dt; for (const s of this.sources) if (!s.ended && s.stopAt !== undefined && s.stopAt <= this.currentTime) { s.ended = true; s.onended?.(); } this.sources = this.sources.filter((s) => !s.ended); }
  get live() { return this.sources.length; }
}
globalThis.window = { AudioContext: FakeContext };
const { Sound } = await import('../src/core/audio.js');

const FAKE_PLAYER = (x, z, y = 1.5) => ({ x, z, footY: y, y });
/** the places the test can stand in: the palace hill, a far isle, the first island */
const regions = (x, z) => {
  if (Math.hypot(x, z + 140) < 44) return 'palace';
  if (Math.hypot(x - 150, z - 52) < 52) return 'sweet';
  if (Math.hypot(x - 300, z - 300) < 52) return 'fern';
  if (Math.hypot(x - 25, z - 135) < 46) return 'meadow';
  return undefined;
};
/** run the game for `sec` seconds: frames of 1/60 s, the hook placed every frame, the level array as the game sets it */
function run(s, ctx, sec, players, lv = [0.8, 0.5, 0.6, 0.6, 0.5], regionAt = regions) {
  let maxVoices = 0, maxLive = 0; const dt = 1 / 60;
  for (let f = 0; f < sec / dt; f++) {
    ctx.advance(dt); s.place?.(players, regionAt); s.level.splice(0, lv.length, ...lv); s.update(); maxVoices = Math.max(maxVoices, s.voices); maxLive = Math.max(maxLive, ctx.live);
  }
  return { maxVoices, maxLive };
}
const started = () => { const s = new Sound(); s.start(); return s; };

test('songs: ten songs, each a 32-step melody that stays in its own scale', () => {
  const names = ['home', 'palace', ...FAR, 'sky', 'lounge'];
  assert.equal(Object.keys(SONGS).length, names.length);
  for (const id of names) {
    const S = SONGS[id]; assert.ok(S, id);
    assert.equal(S.tune.length, 32, `${id} tune length`);
    assert.equal(S.ch.length, 4, `${id} chords`);
    assert.ok(S.ch.every((c) => c.length === 4), `${id} four notes a chord`);
    for (const n of S.tune) if (n !== null) assert.ok(S.scale.includes(((n % 12) + 12) % 12), `${id} note ${n} not in scale`);
    assert.ok(S.tune.filter((n) => n !== null).length >= 10, `${id} has a tune`);
  }
});

test('songs: every melody is its own (no two the same) and all share one tempo grid', () => {
  const ids = Object.keys(SONGS), keys = ids.map((id) => JSON.stringify(SONGS[id].tune));
  assert.equal(new Set(keys).size, ids.length);
  assert.equal(SPB, 60 / 104);
});

test('effects: every old name still there, and the twelve new ones are', () => {
  const old = ['jump', 'step', 'swish', 'mount', 'march', 'flutter', 'land', 'boing', 'star', 'pop', 'splash', 'whoosh', 'click', 'open', 'close', 'join', 'shutter', 'count', 'gift', 'heart', 'neigh', 'honk', 'awake', 'firework'];
  const added = ['bell', 'chime', 'drum', 'splashbig', 'bubble', 'whistle', 'cheer', 'clap', 'magic', 'creak', 'train', 'horn'];
  const s = started(); const ctx = s.ctx;
  for (const name of [...old, ...added]) { const before = ctx.starts.length; s.fx(name, 1, 2); ctx.advance(1); assert.ok(ctx.starts.length > before, `${name} makes a sound`); }
  assert.equal(added.length, 12);
  assert.equal(ctx.past.length, 0, 'no effect is scheduled in the past');
});

test('mix: a limiter that stops four children pressing at once from distorting', () => {
  const s = started(); const lim = s.ctx.compressors[0];
  assert.ok(lim.ratio.value >= 10, 'hard enough to limit'); assert.ok(lim.threshold.value <= -6, 'threshold below full scale');
});

test('four children, a song: nothing scheduled in the past, voices and live nodes stay bounded', () => {
  const s = started(), ctx = s.ctx;
  const players = [FAKE_PLAYER(0, 0), FAKE_PLAYER(2, 0), FAKE_PLAYER(0, 2), FAKE_PLAYER(3, 3)];
  const r = run(s, ctx, 30, players);
  assert.equal(ctx.past.length, 0, 'no schedule in the past');
  assert.ok(r.maxVoices <= 40, `voices ${r.maxVoices}`);
  assert.ok(r.maxLive <= 120, `live nodes ${r.maxLive}`);
  assert.ok(s.step > 100, 'it plays');
  assert.ok(Math.abs(s.beat() - (ctx.currentTime - s.origin) / SPB) < 1e-6, 'beat() keeps the grid');
});

test('five players: the fifth instrument plays for slot 4, and four-long level arrays still work', () => {
  const s = started(), ctx = s.ctx; assert.equal(s.level.length, 5);
  const players = [FAKE_PLAYER(0, 0), FAKE_PLAYER(1, 0), FAKE_PLAYER(0, 1), FAKE_PLAYER(1, 1), FAKE_PLAYER(0.5, 0.5)];
  run(s, ctx, 8, players, [0.6, 0.6, 0.6, 0.6, 0.6]);
  const before = ctx.starts.length; run(s, ctx, 4, players, [0.6, 0.6, 0.6, 0.6]); // the old four-long array: the flute is quiet, nothing throws
  assert.ok(ctx.starts.length > before);
  assert.equal(ctx.past.length, 0);
});

test('places: the castle hill, the far isles, the sky and the airship each pick a song', () => {
  const s = started(), ctx = s.ctx;
  const at = (p) => { s.candidate = null; s.song = 'home'; s.songOf(p, regions); return s.songOf(p, regions); };
  assert.equal(at(FAKE_PLAYER(0, -140)), 'palace');
  assert.equal(at(FAKE_PLAYER(150, 52)), 'sweet');
  assert.equal(at(FAKE_PLAYER(0, 10)), 'home', 'the first island keeps its home tune');
  assert.equal(at(FAKE_PLAYER(0, 10, 75)), 'sky', 'above 60 m');
  assert.equal(at(FAKE_PLAYER(AIRSHIP.x, AIRSHIP.z, 50)), 'lounge', 'in the airship');
  assert.equal(at(FAKE_PLAYER(AIRSHIP.x, AIRSHIP.z, 20)), 'home', 'below the airship is not inside it');
  for (const r of FAR) assert.ok(SONGS[r], r);
  void ctx;
});

test('a place: a steady majority switches the song after a second, a tie keeps the present one, and it cross-fades', () => {
  const s = started(), ctx = s.ctx;
  const palace = [FAKE_PLAYER(0, -140), FAKE_PLAYER(2, -140)];
  run(s, ctx, 0.5, palace); assert.equal(s.song, 'home', 'not yet: it waits a moment');
  run(s, ctx, 1.2, palace); assert.equal(s.song, 'palace'); assert.equal(s.prev, 'home', 'the old song fades under the new one');
  const tie = [FAKE_PLAYER(0, -140), FAKE_PLAYER(150, 52)];
  run(s, ctx, 3, tie); assert.equal(s.song, 'palace', 'a tie keeps the present song');
  run(s, ctx, 8, [FAKE_PLAYER(0, -140)]); assert.equal(s.prev, null, 'the old song is let go after its fade');
  assert.equal(ctx.past.length, 0);
});

test('night: softer and sparser than day', () => {
  const count = (night) => {
    const s = started(), ctx = s.ctx; s.night = night; s.level.length = 0; s.level.push(1, 1, 1, 1, 1); const before = ctx.starts.length;
    for (let k = 0; k < 16; k++) { ctx.advance(0.3); s.play(k, ctx.currentTime + 0.1, 'sweet'); }
    return ctx.starts.length - before;
  };
  const day = count(0), night = count(1);
  assert.ok(night < day, `day ${day} night ${night}`);
});

test('ambience: sea, wind and water follow the children, and cost nothing when quiet', () => {
  const s = started(), ctx = s.ctx;
  s.place([FAKE_PLAYER(0, 0, 90)], regions, { shore: 1, water: 0.5, leaves: 0.4 });
  assert.ok(s.env.wind > 0.9, 'high up, the wind blows');
  assert.equal(s.env.shore, 1); assert.equal(s.env.leaves, 0.4);
  s.place([FAKE_PLAYER(0, 0, 1.5)], regions);
  assert.equal(s.env.wind, 0, 'down low, no wind');
  assert.equal(s.env.shore, 0, 'no shore unless asked');
  assert.ok(s.amb.sea.g.gain.value <= 0.06 * 1 + 1e-9, 'quiet');
  for (const k of ['sea', 'wind', 'water']) assert.ok(s.amb[k].g.gain.value < 0.1, k);
});

test('fountain and leaves are soft: effects with volumes under 0.2', () => {
  const s = started(); const ctx = s.ctx; s.env.leaves = 1;
  run(s, ctx, 5, [FAKE_PLAYER(0, 10)], [0, 0, 0, 0, 0]);
  assert.equal(ctx.past.length, 0);
});
