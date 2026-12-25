// Drive the real game in real Edge, headless, at 1920x1080. No dependencies: talks to Edge over its own debugging socket.
//   node tools/lab.mjs bench                 performance table for this PC
//   node tools/lab.mjs shot out.png "js"     run js in the page (LAB, PW available), then save a screenshot
//   node tools/lab.mjs shots outdir script.js   many pictures in one go: "//# name" lines in the script cut it into parts, one picture after each
// Only one lab runs at a time on this PC, whichever folder it was started from: the others wait their turn.
import { spawn, spawnSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { serve } from '../server.mjs'; import { edgePath } from './launch.mjs';
const LOCK = path.join(os.tmpdir(), 'petalwick-lab.lock'), nap = (ms) => new Promise((r) => setTimeout(r, ms));
for (let told = false; ;) {
  try { fs.writeFileSync(LOCK, String(process.pid), { flag: 'wx' }); break; } catch { }
  let old = false; try { const pid = +fs.readFileSync(LOCK, 'utf8'), age = Date.now() - fs.statSync(LOCK).mtimeMs; try { process.kill(pid, 0); } catch { old = age > 1500; } if (age > 300000) old = true; } catch { }
  if (old) { try { fs.unlinkSync(LOCK); } catch { } continue; } if (!told) { told = true; console.log('another lab is running: waiting for my turn'); } await nap(700 + Math.random() * 600);
}
process.on('exit', () => { try { if (fs.readFileSync(LOCK, 'utf8') === String(process.pid)) fs.unlinkSync(LOCK); } catch { } });
const [, , mode = 'bench', out, code] = process.argv, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'petalwick-lab-')), srv = await serve(0, { quiet: true, saveFile: path.join(dir, 'save.json'), photoDir: path.join(dir, 'photos') }), port = srv.address().port, SIZE = (process.env.SIZE || '1920x1080').split('x').map(Number);
const edge = spawn(edgePath(), ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `--window-size=${SIZE}`, '--no-first-run', '--hide-scrollbars', '--force-device-scale-factor=1', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let ws, id = 0; const pend = new Map(), logs = [];
const send = (method, params = {}, limit = 60000) => new Promise((ok, no) => { const k = ++id, t = setTimeout(() => { pend.delete(k); no(new Error(`${method} did not answer in ${limit / 1000} s`)); }, limit); pend.set(k, [(v) => { clearTimeout(t); ok(v); }, (e) => { clearTimeout(t); no(e); }]); ws.send(JSON.stringify({ id: k, method, params })); });
const snap = async () => { for (let k = 0; ; k++) { try { return Buffer.from((await send('Page.captureScreenshot', { format: 'png' }, 12000)).data, 'base64'); } catch (e) { if (k > 1) throw e; console.log('the picture did not come, trying again'); await send('Page.bringToFront').catch(() => { }); await run('await new Promise((r) => setTimeout(r, 200))').catch(() => { }); } } };
const run = async (js) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${js}})()`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const done = async (c) => { // Edge re-parents itself on Windows, so edge.kill() leaves it running. Ask it to close, then make sure.
  await Promise.race([send('Browser.close').catch(() => { }), wait(1500)]); await wait(300);
  if (process.platform === 'win32') spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='msedge.exe' or Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*${path.basename(dir)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`]); else edge.kill();
  srv.close(); await wait(200); try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } process.exit(c); };
setTimeout(() => { console.error('lab timed out'); done(1); }, mode === 'shots' ? 240000 : 110000).unref();
try {
  const pf = path.join(dir, 'DevToolsActivePort'); for (let k = 0; k < 100 && !fs.existsSync(pf); k++) await wait(100); await wait(200); const dp = fs.readFileSync(pf, 'utf8').split('\n')[0], tab = (await (await fetch(`http://127.0.0.1:${dp}/json/list`)).json()).find((t) => t.type === 'page');
  ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) { const [ok, no] = pend.get(d.id); pend.delete(d.id); d.error ? no(new Error(d.error.message)) : ok(d.result); } else if (d.method === 'Runtime.consoleAPICalled') logs.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); else if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: SIZE[0], height: SIZE[1], deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: `http://localhost:${port}/?lab` }); for (let k = 0; k < 300; k++) { if (await run('return !!window.LAB').catch(() => false)) break; await wait(100); } await wait(300);
  if (mode === 'bench') {
    console.log(await run(`const G=PW.gfx,gl=G.gl,e=gl.getExtension('WEBGL_debug_renderer_info');return gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)+' '+G.W+'x'+G.H`));
    const rows = await run(`const G=PW.gfx,o=[];LAB.seat(LAB.far4);for(let k=0;k<3;k++)await LAB.bench(40);/* warm the GPU clock */const row=async(n)=>{o.push({scene:n,gpu_ms:await LAB.bench(),tris:Math.round(G.stats.tris/1000)+'k',draws:G.stats.calls,scale:G.scale.toFixed(2),msaa:G.msaa})};
      ${out === 'layers' ? `LAB.seat(LAB.far4);for(const q of LAB.far4)LAB.bloom(q[0],q[1],30);G.scale=1;await row('4 apart, all layers');for(const n of ['world','meadow','actor','sky','sea','cloud','sprite','fx'])await LAB.without(n,()=>row('  without '+n));G.scale=.5;await row('half resolution');G.scale=1;LAB.msaa(1);await row('no antialiasing');LAB.msaa(2);await row('msaa 2');` : `
      for(const a of [4,2]){LAB.msaa(a);LAB.seat([LAB.far4[0]]);LAB.bloom(0,20,40);G.scale=1;await row('1 player');LAB.seat(LAB.far4.slice(0,2));await row('2 apart');LAB.seat(LAB.far4);for(const q of LAB.far4)LAB.bloom(q[0],q[1],30);await row('4 apart');G.scale=.75;await row('4 apart');G.scale=1;LAB.seat(LAB.near4);LAB.run(2);await row('4 together (merged '+PW.game.views.merged+')')}`} return o`);
    console.table(rows); console.log('cpu ms per frame (simulation + scene list), 4 players:', await run('LAB.seat(LAB.far4);return LAB.cpu()'));
  } else if (mode === 'shots') {
    fs.mkdirSync(out, { recursive: true }); const parts = fs.readFileSync(code, 'utf8').split(/^\/\/# *(.+?) *\r?$/m); if (parts[0].trim()) await run(parts[0]);
    for (let k = 1; k < parts.length; k += 2) { try { const v = await run(parts[k + 1]); if (v !== undefined) console.log(parts[k] + ':', typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) { console.log(parts[k], 'failed:', e.message); continue; } try { await run('LAB.show()'); const f = path.join(out, parts[k] + '.png'); fs.writeFileSync(f, await snap()); console.log('saved', f); } catch (e) { console.log(parts[k], 'no picture:', e.message); } }
  } else { if (code) { const v = await run(code); if (v !== undefined) console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1)); } fs.writeFileSync(out, await snap()); console.log('saved', out); }
  const bad = logs.filter((l) => !/^ready in/.test(l)); if (bad.length) console.log('page log:', bad.slice(0, 12).join('\n')); await done(0);
} catch (e) { console.error(e.message, '\n', logs.join('\n')); await done(1); }
