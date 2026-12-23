import { World } from './world/world.js'; import { Paint, PS } from './world/paint.js'; import { Renderer } from './gfx/renderer.js'; import { Input } from './core/input.js'; import { Sound } from './core/audio.js'; import { Governor } from './core/governor.js'; import { Game } from './game/game.js'; import { UI } from './ui/ui.js'; import { wordmark } from './ui/wordmark.js'; import { REGIONS } from './world/terrain.js'; import { PLAYERS } from './brand.js';
const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), fresh = Q.has('fresh') || Q.has('lab'), canvas = $('view'); $('mark').innerHTML = wordmark();
const prog = {}, bar = (k, v) => { prog[k] = v; $('bar').style.transform = `scaleX(${Math.max(0.03, (prog.mesh || 0) * 0.55 + (prog.bake || 0) * 0.15 + (prog.make || 0) * 0.3)})`; };
const work = (job) => new Promise((ok, no) => { const w = new Worker(new URL('./world/worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { if (data.done) { bar(job, 1); ok(data.done); w.terminate(); } else bar(job, data.p); }; w.onerror = (e) => no(new Error(`${job}: ${e.message}`)); w.postMessage(job); });
const nextFrame = () => new Promise((r) => setTimeout(r, 0));

async function boot() {
  const T0 = performance.now(), jobs = Promise.all([work('mesh'), work('bake'), fetch('/save').then((r) => r.json()).catch(() => null)]); await nextFrame();
  const size = () => { const k = Math.min(devicePixelRatio || 1, 1920 / innerWidth, 1080 / innerHeight); return [Math.max(320, Math.round(innerWidth * k)), Math.max(180, Math.round(innerHeight * k))]; };
  [canvas.width, canvas.height] = size(); const gfx = new Renderer(canvas); if (Q.has('msaa')) { gfx.msaa = +Q.get('msaa'); gfx.targets(); } await nextFrame();
  const world = new World(), paint = new Paint((x, z) => world.height(x, z)), sound = new Sound(), input = new Input(), game = new Game({ world, paint, gfx, sound, input }); await nextFrame();
  let k = 0; for (const _ of game.build()) { bar('make', Math.min(0.95, ++k / 15)); await nextFrame(); }
  const [mesh, ground, save] = await jobs; gfx.setWorld(mesh, ground.px, ground.mask, world.T.H); if (fresh || !game.load(save)) paint.invite(PLAYERS.map((p) => p.color)); gfx.setPaint(paint.px, PS); paint.dirty = [PS, PS, -1, -1];
  const saveNow = async () => { if (fresh) return; game.dirtySave = false; try { await fetch('/save', { method: 'POST', body: JSON.stringify(game.save()) }); } catch { game.dirtySave = true; } };
  const alive = new EventSource('/alive'); // tells the launcher the game is open; when it drops, the launcher tidies up
  const quit = async () => { await saveNow(); window.PWclosing = true; document.body.insertAdjacentHTML('beforeend', '<div id="cover"><div class="mark">' + wordmark() + '</div><p>Everything is saved. Bye bye! 👋</p></div>'); await new Promise((r) => setTimeout(r, 900)); await fetch('/quit', { method: 'POST' }).catch(() => { }); alive.close(); window.close(); };
  const ui = new UI($('ui'), game, { ground: ground.px, quit }), gov = new Governor(gfx); addEventListener('resize', () => gfx.resize(...size()));
  for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => sound.start()); sound.start(); let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 1500); });
  // controllers do not count as "activity" for Windows, so ask it not to dim the screen
  const awake = () => navigator.wakeLock && document.visibilityState === 'visible' && navigator.wakeLock.request('screen').catch(() => { }); awake(); document.addEventListener('visibilitychange', () => { awake(); if (document.hidden) saveNow(); });
  let last = performance.now(), saveT = 15, perf = null, cpu = 0; if (Q.has('perf')) { perf = document.createElement('div'); perf.className = 'perf'; $('ui').append(perf); }

  const step = (dt) => {
    const c0 = performance.now(); input.poll(dt);
    for (const p of input.all()) {
      const mine = game.players.find((q) => q.pad === p); if (mine) continue; if (!Object.values(p.hit).some(Boolean)) continue; sound.start();
      const lost = game.players.find((q) => !q.pad.alive && p.kind === 'pad'); if (lost) { lost.pad = p; p.swallow(); sound.fx('join'); } else if (p.hit.jump || p.hit.menu) game.join(p);
    }
    game.update(dt); ui.update(dt); paint.flush(gfx); const f = game.frame(canvas.width / canvas.height); gfx.render(f); if (game.wantShot) shoot(f);
    const key = `${f.views.length}${game.views.merged ? 'm' : ''}`; gov.update(dt, key); cpu += (performance.now() - c0 - cpu) * 0.05;
    if ((saveT -= dt) < 0) { saveT = 15; if (game.dirtySave && game.players.length) saveNow(); }
    if (perf && Math.random() < 0.1) perf.textContent = `${(1000 / gov.frame).toFixed(0)} fps  cpu ${cpu.toFixed(1)}  gpu ${gfx.gpuMs.toFixed(1)} ms\nviews ${key}  scale ${gfx.scale.toFixed(2)}  flowers ${gfx.density.toFixed(2)}\n${(gfx.stats.tris / 1000).toFixed(0)}k tris  ${gfx.stats.calls} draws  ${gfx.stats.chunks} chunks`;
  };
  const shoot = ({ views }) => { // must run in the same task as the render, while the picture is still in the canvas
    const { p, all } = game.wantShot; game.wantShot = null; const v = all ? { x: 0, y: 0, w: 1, h: 1 } : views.find((q) => q.who === game.players.indexOf(p)); if (!v) return; const w = Math.round(canvas.width * v.w), h = Math.round(canvas.height * v.h), m = Math.round(h * 0.035), foot = Math.round(h * 0.11), c = document.createElement('canvas'); c.width = w + m * 2; c.height = h + m + foot; const x = c.getContext('2d'); x.fillStyle = '#FFFBF6'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, v.x * canvas.width, v.y * canvas.height, w, h, m, m, w, h);
    x.fillStyle = '#FF4F9A'; x.font = `800 ${Math.round(foot * 0.46)}px "Segoe UI Variable Display","Segoe UI",sans-serif`; x.textBaseline = 'middle'; x.fillText('Petalwick', m * 1.5, h + m + foot / 2); x.textAlign = 'right'; x.fillStyle = '#4A2355'; x.font = `600 ${Math.round(foot * 0.34)}px "Segoe UI Variable Display","Segoe UI",sans-serif`; const place = p.region >= 0 ? REGIONS[p.region].name : 'Petalwick Isle'; x.fillText(`${place}  ·  ${new Date().toLocaleDateString()}`, c.width - m * 1.5, h + m + foot / 2);
    game.flash = 0.5; sound.fx('shutter'); c.toBlob((b) => { ui.polaroid(URL.createObjectURL(b), place); fetch('/photo', { method: 'POST', body: b }).catch(() => { }); }, 'image/png');
  };
  if (Q.has('lab')) { window.PW = { game, gfx, gov, input, ui, world, paint, sound, step, stop: true }; const { lab } = await import('./dev/lab.js'); window.LAB = lab(window.PW); }
  const loop = (now) => { const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; if (!(window.PW && window.PW.stop)) step(dt); requestAnimationFrame(loop); }; requestAnimationFrame(loop); bar('make', 1); $('cover').classList.add('off'); setTimeout(() => $('cover').remove(), 1000); console.log(`ready in ${Math.round(performance.now() - T0)} ms, ${mesh.verts} vertices`);
}
boot().catch((e) => { console.error(e); $('tag').className = 'err'; $('tag').textContent = `Petalwick could not start.\n${e.message}`; });
