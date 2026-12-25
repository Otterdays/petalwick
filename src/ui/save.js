// The save client. It reads the island once, when the game opens, and writes it back only when that is safe.
// It never writes over a save it could not open, and it reports "saved" only when the server said so.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class SaveBox {
  constructor({ fetch: get = (...a) => globalThis.fetch(...a), tries = 3, wait = 300 } = {}) {
    Object.assign(this, { get, tries, wait, base: null, writable: false, blocked: null, onBlock: () => { }, queue: Promise.resolve() });
  }
  /** The save as the server has it. ok:false when it cannot be reached or is damaged. data:null means there was never a save. */
  async read() {
    for (let k = 0; k < this.tries; k++) {
      try { const r = await this.get('/save'); if (r.ok) { const data = await r.json(); return { ok: true, data, base: data?.rev ?? null }; } } catch { }
      if (k + 1 < this.tries) await sleep(this.wait);
    }
    return { ok: false, data: null, base: null };
  }
  /** The game may write over the save it opened, or start a new one (base null). */
  allow(base) { this.writable = true; this.base = base ?? null; }
  /** Nothing is written from now on. The reason ('unreadable' | 'conflict') is shown to the family; null (?fresh) is silent. */
  block(reason = null) { this.writable = false; if (reason) { this.blocked = reason; this.onBlock(reason); } }
  /** makeSave runs when the write starts, so the newest state always goes. Resolves 'saved' | 'retry' | 'blocked'. Writes take turns. */
  save(makeSave) {
    const job = async () => {
      if (!this.writable) return 'blocked';
      let body; try { body = JSON.stringify(makeSave()); } catch (e) { console.error('the island could not be packed:', e); return 'retry'; } // nothing is sent, the save on disk stays
      let r; try { r = await this.get('/save', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Save-Base': this.base ?? 'none' }, body }); } catch { return 'retry'; }
      if (r.status === 409) { const why = await r.text().catch(() => ''); this.block(why === 'damaged' ? 'unreadable' : 'conflict'); return 'blocked'; }
      if (!r.ok) return 'retry'; // the server did not keep it: try again later, never count it as saved
      try { const { rev } = await r.json(); this.base = rev ?? null; return 'saved'; } catch { return 'retry'; }
    };
    const run = this.queue.then(job, job); this.queue = run.catch(() => { }); return run;
  }
}
