// One double-click: start the local server, open Petalwick full screen in Edge, tidy up when it closes.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { serve } from '../server.mjs';
export const edgePath = () => { const P = process.env, c = [P['ProgramFiles(x86)'], P.ProgramFiles, P.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Microsoft/Edge/Application/msedge.exe'), path.join(d, 'Google/Chrome/Application/chrome.exe')]).find((f) => fs.existsSync(f)); if (!c) throw new Error('Microsoft Edge or Google Chrome is needed to play.'); return c; };
export async function play() {
  const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), PORT = Number(process.env.PETALWICK_PORT) || 5317, url = `http://localhost:${PORT}/` + (process.argv.includes('--perf') ? '?perf' : ''), profile = process.env.PETALWICK_PROFILE || path.join(ROOT, '.browser');
  const srv = await serve(PORT, process.env.PETALWICK_SAVE ? { saveFile: process.env.PETALWICK_SAVE } : {}).catch((e) => { if (e.code === 'EADDRINUSE') return null; throw e; });
  spawn(edgePath(), [`--app=${url}`, '--start-fullscreen', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-mode', '--autoplay-policy=no-user-gesture-required', '--use-angle=d3d11', ...(process.env.PETALWICK_ARGS || '').split(' ').filter(Boolean)], { stdio: 'ignore', detached: true }).unref();
  if (!srv) { console.log('Petalwick is already running, so I opened it again.'); return; }
  console.log('Have fun! This window closes by itself when the game is closed.\nTo leave the game: press Menu on a controller and hold "close Petalwick", or press Alt+F4.');
  let timer = setTimeout(() => { console.log(`The game window has not opened. Try visiting ${url}`); }, 45000);
  srv.on('petalwick-open', (n) => { clearTimeout(timer); if (!n) timer = setTimeout(() => process.exit(0), 4000); }); // 4 s of grace covers a page refresh
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) play();
