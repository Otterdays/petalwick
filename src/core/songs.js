// The songs of each place. Every song uses the same tempo grid (104 BPM, eight steps a bar,
// four bars a tune), so beat() and every dance stay in time when the music cross-fades.
// Melodies are semitones from C4 (0); null is a rest. `scale` lists the pitch classes a melody may use.
// Each child's instrument plays along in every song (see Sound.play in audio.js); the song changes
// the chords, the rhythm, the melody and the colour of the bus it plays through.
export const BPM = 104, SPB = 60 / BPM;
export const B = (beats) => beats * SPB;                  // a length in beats

/** the airship lounge: children inside play its own tune (height 36 to 75 m, within 30 m of its middle) */
export const AIRSHIP = { x: 92, z: 90, y0: 36, y1: 75, r: 30 };
/** the far isles, in the same order as src/world/isles/land.js */
export const FAR = ['sweet', 'linden', 'moon', 'coral', 'fair', 'fern'];

const PENTA = [0, 2, 4, 7, 9];
const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 19]];
// the first island's own tune, as it was: degrees of the pentatonic scale, 5 to an octave
const TUNE_DEG = [4, 2, 3, null, 4, 5, 3, null, 2, 3, 1, null, 2, null, 0, null, 4, 2, 3, 5, 7, 5, 4, null, 3, 4, 2, 1, 2, null, null, null];

const DEF = {
  scale: PENTA, ch: CH, tune: TUNE_DEG.map((m) => (m === null ? null : PENTA[m % 5] + 12 * Math.floor(m / 5))),
  lp: 0,                                                    // a low-pass on the whole song, 0 for none
  harp: [0, 1, 2, 3, 2, 1, 2, 3],                           // which chord note the harp plucks on each step
  flute: true,                                              // the fifth child's flute
  lead: { type: 'sine', a: 0.005, len: 1.3, vol: 0.07, harm: true, breath: false },   // the music box / lead
  chord: { e: [0], n: 3, off: -12, len: B(4.2), type: 'triangle', a: 0.35, vol: 0.055 },
  bass: { e: [0, 4], len: B(1.6), type: 'sine', a: 0.02, vol: 0.13 },
  strings: { e: [0], idx: [1, 3], off: 12, len: B(4), type: 'sawtooth', a: 0.7, vol: 0.03 },
  pluck: { e: [0, 3, 6], type: 'sine', len: 0.35, vol: 0.14 },   // the marimba
  drum: { kind: 'none', e: [] },
};
const DEEP = ['lead', 'chord', 'bass', 'strings', 'pluck', 'drum'];
const mk = (o) => { const r = { ...DEF, ...o }; for (const k of DEEP) r[k] = { ...DEF[k], ...(o[k] || {}) }; return r; };

export const SONGS = {
  // the first island: the home tune, unchanged
  home: mk({}),

  // Starlace Palace: a gentle grand fanfare-waltz, brass-like lead, timpani on the downbeats
  palace: mk({
    scale: [0, 2, 4, 5, 7, 9, 11], ch: [[0, 4, 7, 12], [5, 9, 12, 17], [-3, 0, 4, 9], [7, 11, 14, 19]], lp: 1400,
    tune: [12, 16, 19, 24, 19, 16, null, 19, 17, 21, 24, 21, 19, 16, 17, null, 14, 16, 19, null, 17, 21, null, 24, 21, 19, 16, 14, 12, null, null, null],
    lead: { type: 'sawtooth', a: 0.03, len: 1.1, vol: 0.045 }, harp: [0, 1, 2, 1, 3, 1, 2, 1],
    chord: { e: [2, 6], len: B(1.0), type: 'triangle', a: 0.05, vol: 0.05 }, bass: { e: [0, 4], len: B(1.2), vol: 0.12 },
    drum: { kind: 'timp', e: [0, 4] }, pluck: { e: [] },
  }),

  // Sweetcake Isle: a bouncy music box
  sweet: mk({
    scale: [0, 2, 4, 7, 9], ch: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]],
    tune: [12, 16, 19, 16, 14, null, 12, 16, 19, 21, 19, 16, 14, 12, null, null, 16, 19, 21, null, 19, 16, 14, 16, 12, null, 14, 12, 9, null, 12, null],
    lead: { type: 'sine', a: 0.004, len: 0.9, vol: 0.075, harm: true }, harp: [0, 2, 1, 2, 3, 2, 1, 2],
    chord: { e: [0, 4], len: B(1.2), type: 'triangle', vol: 0.04 }, bass: { e: [0, 3, 6], len: B(0.6), vol: 0.12 },
    pluck: { e: [1, 4, 6], type: 'triangle', len: 0.3, vol: 0.12 }, drum: { kind: 'soft', e: [2, 6] },
  }),

  // Linden Isle: a cosy waltz, accordion-like sawtooth through a soft filter, plucked strings
  linden: mk({
    scale: [0, 2, 3, 5, 7, 9, 10], ch: [[0, 3, 7, 12], [-4, 0, 3, 8], [-7, -3, 0, 5], [-5, -1, 2, 7]], lp: 1800,
    tune: [12, 15, 17, null, 19, 17, 15, 12, 14, 15, 17, null, 15, 14, 12, null, 10, 12, 14, 15, 17, 15, 14, 12, 10, null, 12, null, 7, null, 10, null],
    lead: { type: 'sawtooth', a: 0.05, len: 0.9, vol: 0.05 }, harp: [0, 1, 2, 1, 0, 1, 2, 3],
    chord: { e: [2, 4], len: B(0.5), type: 'sawtooth', a: 0.03, vol: 0.02 }, bass: { e: [0], len: B(1.4), vol: 0.12 },
    pluck: { e: [0, 3, 6], type: 'triangle', len: 0.3, vol: 0.12 },
  }),

  // Moon Isle: slow, glassy, dreamy; long soft tones that melt into the echo
  moon: mk({
    scale: [0, 2, 4, 6, 7, 9, 11], ch: [[0, 4, 9, 14], [-3, 2, 7, 11], [-5, 0, 4, 9], [-7, -2, 2, 7]], lp: 3200,
    tune: [14, null, null, 16, null, 19, null, null, 16, null, 14, null, null, null, 11, null, 12, null, 14, 16, null, null, null, null, 18, null, 16, null, 14, null, null, null],
    lead: { type: 'sine', a: 0.09, len: 2.2, vol: 0.06 }, harp: [0, 1, 2, 3, 2, 1, 2, 1],
    chord: { e: [0], len: B(6), type: 'triangle', a: 0.6, vol: 0.04 }, bass: { e: [0], len: B(2.5), vol: 0.09 },
    strings: { e: [0], len: B(4), type: 'sine', a: 0.5, vol: 0.02 }, pluck: { e: [] },
  }),

  // Coral Isle: marimba and ukulele-like plucks, a little strum on the beat
  coral: mk({
    scale: [0, 2, 4, 7, 9], ch: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 7, 11, 14], [7, 11, 14, 19]],
    tune: [16, null, 19, 21, 16, 14, null, 12, 14, 16, null, 19, 21, 19, 16, null, 12, null, 14, 16, 19, null, 21, null, 16, 14, 12, null, 9, null, null, 12],
    lead: { type: 'triangle', a: 0.003, len: 0.35, vol: 0.07 }, harp: [0, 2, 1, 3, 2, 1, 3, 2],
    chord: { e: [0, 4], len: B(0.6), type: 'triangle', a: 0.005, vol: 0.03 }, bass: { e: [0, 4], len: B(0.8), vol: 0.1 },
    pluck: { e: [0, 2, 4, 6], type: 'triangle', len: 0.2, vol: 0.13 },
  }),

  // Fair Isle: a fairground organ, square-wave pipes pulsing through a warm filter
  fair: mk({
    scale: [0, 2, 4, 5, 7, 9, 11], ch: [[0, 4, 7, 12], [0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19]], lp: 1700,
    tune: [12, 14, 16, 17, 16, 14, 12, null, 14, 16, 17, 19, 17, 16, 14, 12, 12, 14, 16, 17, 19, 17, 16, 14, 12, null, 14, 16, 12, null, null, null],
    lead: { type: 'square', a: 0.01, len: 0.3, vol: 0.035 }, harp: [0, 1, 2, 3, 2, 1, 2, 3],
    chord: { e: [0, 2, 4, 6], off: 12, len: B(0.5), type: 'square', a: 0.01, vol: 0.012 }, bass: { e: [0, 4], len: B(0.9), type: 'triangle', vol: 0.1 },
    pluck: { e: [] },
  }),

  // Fern Isle: soft wooden drums and pan pipes with a breath of air
  fern: mk({
    scale: [0, 2, 3, 5, 7, 9, 10], ch: [[-2, 2, 5, 9], [-7, -3, 0, 4], [-5, -1, 2, 7], [-2, 2, 5, 9]],
    tune: [9, 12, 14, 12, 10, null, 9, 7, 5, 7, 9, null, 10, 12, null, 9, 7, 5, null, 7, 9, 10, 12, null, 14, 12, 10, 9, 7, null, 5, null],
    lead: { type: 'sine', a: 0.03, len: 0.6, vol: 0.06, breath: true }, harp: [0, 1, 2, 1, 2, 3, 2, 1],
    chord: { e: [0], len: B(3), type: 'triangle', vol: 0.03 }, bass: { e: [0], len: B(1.6), vol: 0.12 },
    drum: { kind: 'wood', e: [0, 3, 4, 6] }, pluck: { e: [] },
  }),

  // high in the sky: airy, slow pads and a sparse lead with long echoes
  sky: mk({
    scale: [0, 2, 4, 7, 9], ch: [[0, 4, 7, 11], [2, 5, 9, 14], [-5, -1, 2, 7], [-3, 0, 4, 9]],
    tune: [12, null, null, 16, null, null, 19, null, 14, null, null, null, 12, null, 16, null, 9, null, null, 12, null, null, 14, null, 16, null, null, null, 12, null, null, null],
    lead: { type: 'sine', a: 0.2, len: 2.8, vol: 0.05 }, harp: [0, 2, 1, 3, 2, 1, 2, 3],
    chord: { e: [0], len: B(6), type: 'sine', a: 0.8, vol: 0.04 }, bass: { e: [0], len: B(3), type: 'sine', vol: 0.08 },
    strings: { e: [0], len: B(6), type: 'sine', a: 0.8, vol: 0.015 }, pluck: { e: [] },
  }),

  // the airship lounge: a soft, cosy tune, triangle keys and a low warm bass
  lounge: mk({
    scale: [0, 2, 4, 5, 7, 9, 11], ch: [[-2, 2, 5, 9], [-7, -3, 0, 4], [-4, 0, 3, 7], [-5, -1, 2, 7]], lp: 2200,
    tune: [9, 12, 14, 16, 14, 12, null, 9, 7, 9, null, 12, 14, null, 12, null, 16, 14, 12, 9, 7, null, 9, null, 12, 14, 16, null, 14, 12, 9, null],
    lead: { type: 'triangle', a: 0.02, len: 1.0, vol: 0.07 }, harp: [0, 2, 1, 2, 0, 1, 2, 1],
    chord: { e: [0, 4], len: B(1.0), type: 'triangle', a: 0.05, vol: 0.04 }, bass: { e: [0, 4], len: B(1.3), vol: 0.09 },
    pluck: { e: [2, 6], type: 'triangle', len: 0.3, vol: 0.07 },
  }),
};
