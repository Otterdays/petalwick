// The island is made by helpers: a few workers that share out the work, so the loading picture stays short and lively.
// If a helper falls ill (it cannot start, throws, or says nothing for too long) the others do its share, and when nobody
// is left the page does the rest itself. Slower, but the game always opens.
export const JOBS = [ // the long ones first, so nobody waits for a straggler at the end
  { kind: 'ground' }, // the close-up patterns
  ...[[0, 512], [512, 1024], [1024, 1536], [1536, 2048]].map(([v0, v1]) => ({ kind: 'bake', v0, v1 })),
  ...[[0, 9], [9, 12], [12, 15], [15, 17], [17, 19], [19, 22], [22, 32]].map(([c0, c1]) => ({ kind: 'mesh', c0, c1 })),
  { kind: 'water' },
];

/** put the pieces together: { mesh, px, mask, patterns } */
export function gather(jobs, parts, joinMeshes) {
  const of = (kind) => parts.filter((_, k) => jobs[k].kind === kind), whole = (list, Kind) => { let n = 0; for (const p of list) n += p.length; const o = new Kind(n); n = 0; for (const p of list) { o.set(p, n); n += p.length; } return o; }, B = of('bake');
  return { mesh: joinMeshes(of('mesh')), px: whole(B.map((b) => b.px), Uint8Array), mask: whole(B.map((b) => b.mask), Float32Array), patterns: { ground: of('ground')[0], water: of('water')[0] } };
}

export class Crew {
  /**
   * make() -> a Worker. local(job) -> the same answer, made here. patience: ms a helper may be silent over one job.
   * onStep(share done 0..1) after every job.
   */
  constructor({ make, local, size = 3, patience = 25000, onStep = () => { }, log = console.warn }) {
    Object.assign(this, { local, patience, onStep, log, hands: [], sick: 0 });
    for (let k = 0; k < size; k++) { try { this.hands.push(this.hire(make())); } catch (e) { this.sick++; log('a helper could not start:', e.message); } }
  }
  hire(w) {
    const hand = { w, job: null, timer: 0, gone: false }, drop = (why) => { if (hand.gone) return; hand.gone = true; clearTimeout(hand.timer); try { w.terminate(); } catch { } this.sick++; this.log('a helper stopped:', why); const job = hand.job; hand.job = null; this.hands = this.hands.filter((h) => h !== hand); if (job) job.back(); this.next?.(); };
    w.onmessage = ({ data }) => { const job = hand.job; if (!job || data.id !== job.id) return; if (data.error) return drop(data.error); clearTimeout(hand.timer); hand.job = null; job.done(data.done); this.next?.(); };
    w.onerror = (e) => { e.preventDefault?.(); drop(e.message || 'error'); }; w.onmessageerror = () => drop('unreadable answer'); hand.drop = drop; return hand;
  }
  /** what every helper must know before the first job */
  teach(lesson) { for (const h of [...this.hands]) { try { h.w.postMessage({ lesson }); } catch (e) { h.drop(e.message); } } }
  /** do all the jobs; answers come back in the same order */
  all(jobs) {
    const out = new Array(jobs.length), todo = jobs.map((_, k) => k); let left = jobs.length;
    return new Promise((ok, no) => {
      let here = false; if (!left) return ok(out);
      const got = (k, v) => { out[k] = v; this.onStep(1 - --left / jobs.length); if (!left) { this.dismiss(); ok(out); } };
      this.next = () => {
        for (const h of [...this.hands]) {
          if (h.job || !todo.length || h.gone) continue; const k = todo.shift(); h.job = { id: k, done: (v) => got(k, v), back: () => todo.unshift(k) };
          h.timer = setTimeout(() => h.drop('no answer'), this.patience); try { h.w.postMessage({ id: k, job: jobs[k] }); } catch (e) { h.drop(e.message); }
        }
        if (!this.hands.length && todo.length && !here) { here = true; const one = () => { if (!todo.length) return; const k = todo.shift(); try { got(k, this.local(jobs[k])); } catch (e) { return no(e); } setTimeout(one, 0); }; setTimeout(one, 0); }
      };
      this.next();
    });
  }
  dismiss() { this.next = null; for (const h of this.hands) { h.gone = true; clearTimeout(h.timer); try { h.w.terminate(); } catch { } } this.hands = []; }
}
