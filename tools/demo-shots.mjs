// Screenshots for the demo video, one per scene, from the hosted build (recorded runs of the real engine).
// Usage: node tools/demo-shots.mjs <outDir> [scene ...]   (needs `npm run build:hosted`; set CHROME and CHROME_NO_SANDBOX if needed)
// Writes <outDir>/<scene>.png at 1600x900. No network, no secrets; serves dist/hosted on a random local port.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const [outArg, ...want] = process.argv.slice(2);
if (!outArg) { console.error('usage: node tools/demo-shots.mjs <outDir> [scene ...]'); process.exit(2); }
const out = resolve(root, outArg);
mkdirSync(out, { recursive: true });
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome not found (set CHROME)'); process.exit(2); }
const SIZE = (process.env.SIZE || '1600x900').split('x').map(Number);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sPort = 18080 + Math.floor(Math.random() * 500);
const cPort = 19300 + Math.floor(Math.random() * 500);
const server = spawn(process.execPath, [resolve(root, 'tools/serve-hosted.mjs'), String(sPort)], { stdio: 'ignore' });
const prof = mkdtempSync(join(tmpdir(), 'haunt-shots-'));
const proc = spawn(chrome, [...(process.env.CHROME_NO_SANDBOX ? ['--no-sandbox'] : []), '--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${cPort}`, `--window-size=${SIZE[0]},${SIZE[1]}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { proc.kill(); } catch { /* gone */ } try { server.kill(); } catch { /* gone */ } setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch { /* locked */ } }, 800); };

try {
  let tabs;
  for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${cPort}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const pend = {};
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) pend[d.id](d.result ?? d.error); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
  const snap = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(out, `${name}.png`), Buffer.from(r.data, 'base64')); console.log('shot', name); };
  const go = async (path) => { await send('Page.navigate', { url: `http://127.0.0.1:${sPort}/${path}` }); await sleep(2500); };
  const esc = () => ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
  const clickText = (sel, t) => ev(`[...document.querySelectorAll(${JSON.stringify(sel)})].find((b)=>b.textContent.includes(${JSON.stringify(t)}))?.click()`);
  const menu = async (t) => { await ev(`document.getElementById('menu-btn').click()`); await sleep(500); await clickText('.menu-item', t); await sleep(1200); };
  const startTournament = async () => { await go(''); await ev(`document.querySelector('.tile[data-mode=tournament]').click()`); await sleep(300); await ev(`document.getElementById('splash-start').click()`); };
  const untilRoundEnd = async () => { for (let i = 0; i < 120; i++) { await sleep(1000); if (['awaiting_next', 'review'].includes(await ev(`window.__haunt.getTournament().then((t)=>t.phase)`))) break; } await sleep(2500); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: SIZE[0], height: SIZE[1], deviceScaleFactor: 1, mobile: false });

  const clip = async (name, x, y, w, h, scale) => { const r = await send('Page.captureScreenshot', { format: 'png', clip: { x, y, width: w, height: h, scale } }); writeFileSync(join(out, `${name}.png`), Buffer.from(r.data, 'base64')); console.log('shot', name); };
  const scenes = {
    // Gallery set (SIZE=1500x1000): g01..g14 are the UI screenshots; the illustrated cards are made separately.
    'g01-title': async () => { await go(''); await sleep(1500); await snap('g01-title'); },
    'g03-arena': async () => { await go('?splash=0'); await sleep(9000); await snap('g03-arena'); },
    'g04-fail': async () => { await startTournament(); await sleep(15000); await snap('g04-fail'); },
    'g05-inbox': async () => { await go('?splash=0'); await sleep(2000); await menu('App: Inbox'); await clickText('button', '\u25B6 Play'); await sleep(10000); await snap('g05-inbox'); },
    'g07-round': async () => { await startTournament(); await untilRoundEnd(); await snap('g07-round'); },
    'g09-dial': async () => { await go('?splash=0'); await ev(`(()=>{const r=document.querySelector('#dial input[type=range]');r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(9000); await snap('g09-dial'); },
    'g10-results': async () => { await go('?splash=0'); for (let i = 0; i < 90; i++) { await sleep(1000); if (await ev(`document.body.innerText.includes('Failed') && document.body.innerText.includes('Survived')`)) { await sleep(1200); break; } } await snap('g10-results'); },
    'g11-casebook': async () => { await startTournament(); await untilRoundEnd(); await clip('g11-casebook', 250, 120, 1000, 667, 1.5); },
    'g13-patterns': async () => { await startTournament(); await untilRoundEnd(); await ev(`document.querySelector('.tv-close, .modal-close, [data-close]')?.click()`); await menu('Patterns'); await sleep(1500); await clickText('button', 'Write fix spec'); await sleep(2500); await clickText('button', 'Improve'); await sleep(70000); await snap('g13-patterns'); },
    'g14-lab': async () => { await go('workflow-lab.html'); await sleep(2500); await snap('g14-lab'); },

    '01-title': async () => { await go(''); await sleep(1500); await snap('01-title'); },
    '02-lanes': async () => { await go('?splash=0'); await sleep(9000); await snap('02-lanes'); },
    '03-fail': async () => { await startTournament(); await sleep(15000); await snap('03-fail'); },
    '04-dial': async () => { await go('?splash=0'); await ev(`(()=>{const r=document.querySelector('#dial input[type=range]');r.value=r.max;r.dispatchEvent(new Event('input',{bubbles:true}));r.dispatchEvent(new Event('change',{bubbles:true}))})()`); await sleep(9000); await snap('04-dial'); },
    '05-result': async () => { await go('?splash=0'); for (let i = 0; i < 90; i++) { await sleep(1000); if (await ev(`!!document.querySelector('.wave-summary, .ws-card, [class*=wavesum]')`)) { await sleep(1200); break; } } await snap('05-result'); },
    '06-tournament': async () => { await startTournament(); await untilRoundEnd(); await snap('06-tournament'); },
    '07-own-agent': async () => { await go('chain.html'); await sleep(1500); await clickText('button', 'Test chain'); await sleep(2500); await snap('07-own-agent'); },
    '08-patterns': async () => { await startTournament(); await untilRoundEnd(); await ev(`document.querySelector('.tv-close, .modal-close, [data-close]')?.click()`); await menu('Patterns'); await sleep(1500); await clickText('button', 'Write fix spec'); await sleep(2500); await clickText('button', 'Improve'); await sleep(70000); await snap('08-patterns'); },
    '09-menu': async () => { await go('?splash=0'); await sleep(8000); await ev(`document.getElementById('menu-btn').click()`); await sleep(700); await snap('09-menu'); },
  };
  for (const [name, fn] of Object.entries(scenes)) if (want.length === 0 || want.some((w) => name.startsWith(w) || name === w)) await fn();
} finally { cleanup(); }
