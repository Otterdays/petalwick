// One part of the game that breaks must not stop the others. Every system runs inside a guard: when it throws, the
// error is written to the console, the system takes a nap, and the children play on. It gets two more chances, after a
// short nap and a long one; a system that still throws sleeps until the game is opened again.
// Outside a browser (the tests) nothing is hidden: there an error is an error.
const NAPS = [2, 15, Infinity]; // seconds

export class Guard {
  constructor({ strict = typeof document === 'undefined', log = (...a) => console.error(...a) } = {}) { this.strict = strict; this.log = log; this.now = 0; this.ill = new Map(); this.hurt = new Map(); this.onNap = null; }
  tick(dt) { this.now += dt; }
  /** does this system rest at the moment? */
  asleep(name) { const s = this.ill.get(name); return !!s && this.now < s.until; }
  /** run one step of a system. Returns what f returned, or undefined when the system rests or has just failed */
  run(name, f) {
    if (this.ill.size && this.asleep(name)) return undefined;
    try { return f(); } catch (e) { if (this.strict) throw e; this.fail(name, e); return undefined; }
  }
  /** the same for what the game cannot do without (moving, buttons): it never naps, it just tries again next time */
  keep(name, f) {
    try { return f(); } catch (e) { if (this.strict) throw e; const n = this.hurt.get(name) || 0; this.hurt.set(name, n + 1); if (n < 5) this.log(`${name} failed:`, e); return undefined; }
  }
  fail(name, e) {
    const s = this.ill.get(name) || { times: 0, until: 0, error: null }; s.until = this.now + NAPS[Math.min(s.times, NAPS.length - 1)]; s.times++; s.error = String(e?.stack || e); this.ill.set(name, s);
    this.log(`${name} stopped (${s.times}), ${s.until === Infinity ? 'and sleeps until the next start' : `rests ${NAPS[s.times - 1]} s`}:`, e); this.onNap?.(name, s);
  }
  /** what went wrong so far, for the ?perf line */
  list() { return [...[...this.ill].map(([n, s]) => `${n} ×${s.times}`), ...[...this.hurt].map(([n, k]) => `${n} ×${k}`)]; }
}
/** something that answers every call with nothing: stands in for a part that could not even be made */
export const nobody = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : typeof k === 'symbol' || k === 'then' ? undefined : () => undefined), set: (t, k, v) => { t[k] = v; return true; } });
