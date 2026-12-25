import { World, joinMeshes } from './world/world.js'; import { buildTerrain, terrainData } from './world/terrain.js'; import { Crew, JOBS, gather } from './world/crew.js'; import { doJob } from './world/jobs.js'; import { Paint, PS } from './world/paint.js'; import { Renderer } from './gfx/renderer.js'; import { Input } from './core/input.js'; import { Sound } from './core/audio.js'; import { Governor } from './core/governor.js'; import { Game } from './game/game.js'; import { UI } from './ui/ui.js'; import { wordmark } from './ui/wordmark.js'; import { SaveBox } from './ui/save.js'; import { REGIONS } from './world/terrain.js'; import { PLAYERS } from './brand.js';
const NOTE = { unreadable: ['🧺', 'Your saved island could not be opened, so it will not be changed. Ask a grown-up to look in the saves folder.'], conflict: ['👯', 'Petalwick is open in another window, so this one will not save. Close this window and open Petalwick again.'] };
const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), fresh = Q.has('fresh') || Q.has('lab'), canvas = $('view'); $('mark').innerHTML = wordmark();
const prog = {}, bar = (k, v) => { prog[k] = v; $('bar').style.transform = `scaleX(${Math.max(0.03, (prog.land || 0) * 0.15 + (prog.mesh || 0) * 0.5 + (prog.make || 0) * 0.35)})`; };
/** the island as the GPU wants it, made by helpers. land: terrain numbers; world(): the World, for when the page has to help out itself */
const helpers = (world, onStep) => new Crew({ size: Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1)), make: () => new Worker(new URL('./world/worker.js', import.meta.url), { type: 'module' }), local: (job) => doJob(world, job), onStep });
const nextFrame = () => new Promise((r) => setTimeout(r, 0));

async function boot() {
  const T0 = performance.now(), box = new SaveBox(), reading = box.read(); let world; const crew = helpers(() => world, (k) => bar('mesh', k)); // the helpers read their code while the land is worked out here
  const T = buildTerrain(); crew.teach(terrainData(T)); world = new World(T); const making = crew.all(JOBS); making.catch(() => { }); bar('land', 1); await nextFrame();
  const size = () => { const k = Math.min(devicePixelRatio || 1, 1920 / innerWidth, 1080 / innerHeight); return [Math.max(320, Math.round(innerWidth * k)), Math.max(180, Math.round(innerHeight * k))]; };
  [canvas.width, canvas.height] = size(); const gfx = new Renderer(canvas); if (Q.has('msaa')) { gfx.msaa = +Q.get('msaa'); gfx.targets(); } await nextFrame();
  const paint = new Paint((x, z) => world.height(x, z)), sound = new Sound(), input = new Input(), game = new Game({ world, paint, gfx, sound, input }); await nextFrame();
  let k = 0; for (const _ of game.build()) { bar('make', Math.min(0.95, ++k / 46)); await nextFrame(); }
  const ground = gather(JOBS, await making, joinMeshes), read = await reading, verts = ground.mesh.verts; await nextFrame(); gfx.setWorld(ground.mesh, ground.px, ground.mask, world.T, ground.patterns); ground.mesh = null; // the GPU has it now
  // A save we cannot open is never written over: the game plays a fresh island, shows why, and saves nothing.
  let opened = false; if (fresh) box.block(null); // ?fresh and ?lab never touch the save
  else if (!read.ok) box.block('unreadable');
  else if (read.data === null) box.allow(null); // no save yet: the first one starts it
  else { try { opened = game.load(read.data); } catch { opened = false; } if (opened) box.allow(read.base); else box.block('unreadable'); }
  if (!opened) paint.invite(PLAYERS.map((p) => p.color)); gfx.setPaint(paint.px, PS); paint.dirty = [PS, PS, -1, -1];
  const saveNow = async () => { game.dirtySave = false; let r = 'retry'; try { r = await box.save(() => game.save()); } catch (e) { console.error(e); } if (r === 'retry') game.dirtySave = true; };
  const alive = new EventSource('/alive'); // tells the launcher the game is open; when it drops, the launcher tidies up
  const quit = async () => { await saveNow(); window.PWclosing = true; document.body.insertAdjacentHTML('beforeend', '<div id="cover"><div class="mark">' + wordmark() + '</div><p>Everything is saved. Bye bye! 👋</p></div>'); await new Promise((r) => setTimeout(r, 900)); await fetch('/quit', { method: 'POST' }).catch(() => { }); alive.close(); window.close(); };
  let perf = null; const gov = new Governor(gfx), ui = new UI($('ui'), game, { ground: ground.px, quit, gov, meter: (on) => { if (on === !!perf || Q.has('perf')) return; if (on) { perf = document.createElement('div'); perf.className = 'perf'; $('ui').append(perf); } else { perf.remove(); perf = null; } } }); ground.px = null; addEventListener('resize', () => gfx.resize(...size()));
  box.onBlock = (why) => ui.notice(...NOTE[why]); if (box.blocked) box.onBlock(box.blocked); // a block found at boot is shown now
  for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => sound.start()); sound.start(); let mt; addEventListener('mousemove', () => { document.body.classList.add('mouse'); clearTimeout(mt); mt = setTimeout(() => document.body.classList.remove('mouse'), 1500); });
  // controllers do not count as "activity" for Windows, so ask it not to dim the screen
  const awake = () => navigator.wakeLock && document.visibilityState === 'visible' && navigator.wakeLock.request('screen').catch(() => { }); awake(); document.addEventListener('visibilitychange', () => { awake(); if (document.hidden) saveNow(); });
  // The graphics can vanish (a driver update, waking from sleep). They come back by themselves; if they do not, the page opens itself again.
  let gone = 0; const veil = (on) => { if (on && !$('veil')) document.body.insertAdjacentHTML('beforeend', `<div id="veil"><div class="mark">${wordmark()}</div><p>One moment, the colours are coming back…</p></div>`); if (!on) $('veil')?.remove(); };
  const again = async () => { const k = 'petalwick.again', now = Date.now(); if (now - (+sessionStorage.getItem(k) || 0) < 60000) return; /* never round and round */ sessionStorage.setItem(k, now); await Promise.race([saveNow(), new Promise((r) => setTimeout(r, 3000))]); location.reload(); };
  gfx.onLost = () => { console.warn('the graphics were lost'); veil(true); clearTimeout(gone); gone = setTimeout(again, 12000); saveNow(); };
  gfx.onRestore = async () => { clearTimeout(gone); gone = setTimeout(again, 40000); const crew = helpers(() => world, () => { }); crew.teach(terrainData(T)); const g = gather(JOBS, await crew.all(JOBS), joinMeshes); gfx.setWorld(g.mesh, g.px, g.mask, T, g.patterns); gfx.setPaint(paint.px, PS); game.starsDirty = true; };
  gfx.onFound = () => { clearTimeout(gone); veil(false); console.log('the graphics are back'); }; gfx.onBroken = (e) => { console.error(e); again(); };
  let last = performance.now(), saveT = 15, cpu = 0; if (Q.has('perf')) { perf = document.createElement('div'); perf.className = 'perf'; $('ui').append(perf); }

  const step = (dt) => {
    const c0 = performance.now(); input.poll(dt);
    for (const p of input.all()) {
      const mine = game.players.find((q) => q.pad === p); p.seat = mine ? mine.slot : -1; if (mine || ui.holds(p) || !Object.values(p.hit).some(Boolean)) continue; sound.start();
      const naps = game.players.filter((q) => !q.pad.alive), lost = (p.kind === 'pad' || game.players.length === PLAYERS.length) && (naps.find((q) => q.pad.hw === p.hw) || naps[0]); // the same controller first; with everybody playing, a keyboard may take over too
      if (lost) { lost.pad = p; p.seat = lost.slot; p.swallow(); sound.fx('join'); } else if (p.hit.ok || p.hit.jump || (p.hit.menu && p.kind === 'pad')) { if (game.join(p)) p.seat = game.players.find((q) => q.pad === p).slot; }
    }
    game.update(dt); game.guard.keep('menus', () => ui.update(dt)); paint.tidy(); paint.flush(gfx); const f = game.frame(canvas.width / canvas.height); gfx.render(f); if (game.wantShot) game.guard.keep('photo', () => shoot(f));
    const key = `${f.views.length}${game.views.merged ? 'm' : ''}`; gov.update(dt, key); cpu += (performance.now() - c0 - cpu) * 0.05;
    if ((saveT -= dt) < 0) { saveT = 15; if (game.dirtySave && game.players.length) saveNow(); }
    if (perf && Math.random() < 0.1) perf.textContent = `${(1000 / gov.frame).toFixed(0)} fps  cpu ${cpu.toFixed(1)}  gpu ${gfx.gpuMs.toFixed(1)} ms\nviews ${key}  scale ${gfx.scale.toFixed(2)}  flowers ${gfx.density.toFixed(2)}\n${(gfx.stats.tris / 1000).toFixed(0)}k tris  ${gfx.stats.calls} draws  ${gfx.stats.chunks} chunks\n${game.guard.list().join('  ')}`;
  };
  const shoot = ({ views }) => { // must run in the same task as the render, while the picture is still in the canvas
    const { p, all } = game.wantShot; game.wantShot = null; const v = all ? { x: 0, y: 0, w: 1, h: 1 } : views.find((q) => q.who === game.players.indexOf(p)); if (!v) return; const w = Math.round(canvas.width * v.w), h = Math.round(canvas.height * v.h), m = Math.round(h * 0.035), foot = Math.round(h * 0.11), c = document.createElement('canvas'); c.width = w + m * 2; c.height = h + m + foot; const x = c.getContext('2d'); x.fillStyle = '#FFFBF6'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, v.x * canvas.width, v.y * canvas.height, w, h, m, m, w, h);
    x.fillStyle = '#FF4F9A'; x.font = `800 ${Math.round(foot * 0.46)}px "Segoe UI Variable Display","Segoe UI",sans-serif`; x.textBaseline = 'middle'; x.fillText('Petalwick', m * 1.5, h + m + foot / 2); x.textAlign = 'right'; x.fillStyle = '#4A2355'; x.font = `600 ${Math.round(foot * 0.34)}px "Segoe UI Variable Display","Segoe UI",sans-serif`; const place = p.region >= 0 ? REGIONS[p.region].name : 'Petalwick Isle'; x.fillText(`${place}  ·  ${new Date().toLocaleDateString()}`, c.width - m * 1.5, h + m + foot / 2);
    game.flash = 0.5; sound.fx('shutter'); c.toBlob((b) => { ui.polaroid(URL.createObjectURL(b), place); fetch('/photo', { method: 'POST', body: b }).catch(() => { }); }, 'image/png');
  };
  if (Q.has('lab')) { window.PW = { game, gfx, gov, input, ui, world, paint, sound, step, stop: true }; const { lab } = await import('./dev/lab.js'); window.LAB = lab(window.PW); }
  let bad = 0; const loop = (now) => { // the next frame is asked for first, so that one bad frame can never be the last
    requestAnimationFrame(loop); if (gov.pace < 60 && now - last < 1000 / gov.pace - 5) return; const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now; if (window.PW && window.PW.stop) return;
    try { step(dt); bad = Math.max(0, bad - 1); } catch (e) { bad += 2; if (bad < 12) console.error('a frame failed:', e); if (bad > 400) { bad = -1e9; again(); } }
  }; requestAnimationFrame(loop); bar('make', 1); $('cover').classList.add('off'); setTimeout(() => $('cover').remove(), 1000); window.PWready = Math.round(performance.now() - T0); console.log(`ready in ${window.PWready} ms, ${verts} vertices`);
}
boot().catch((e) => { console.error(e); $('tag').className = 'err'; $('tag').textContent = `Petalwick could not start.\n${e.message}`; });
