// Headless Chrome guard for the views-and-menu spec (R6): counts visible controls per view and clicks every Menu item that stays on the page.
//   npm run build:hosted && node tools/ui-budget.mjs        (CHROME / CHROME_NO_SANDBOX as in hosted-check)
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const BUDGET = { door: 4, header: 5, arena: 18, logs: 18 };
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => p && existsSync(p));
if (!chrome) { console.error('Chrome not found (set CHROME)'); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sPort = 18600 + Math.floor(Math.random() * 300), cPort = 19800 + Math.floor(Math.random() * 300);
const server = spawn(process.execPath, [resolve(root, 'tools/serve-hosted.mjs'), String(sPort)], { stdio: 'ignore' });
const prof = mkdtempSync(join(tmpdir(), 'haunt-budget-'));
const proc = spawn(chrome, [...(process.env.CHROME_NO_SANDBOX ? ['--no-sandbox'] : []), '--headless=new', '--disable-gpu', '--no-first-run', `--remote-debugging-port=${cPort}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const cleanup = () => { try { proc.kill(); } catch {} try { server.kill(); } catch {} setTimeout(() => { try { rmSync(prof, { recursive: true, force: true }); } catch {} }, 500); };
let failed = false;
const fail = (m) => { failed = true; console.error('FAIL: ' + m); };
try {
  let tabs;
  for (let i = 0; i < 50; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${cPort}/json`)).json(); break; } catch { await sleep(200); } }
  const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0; const pend = {}; const errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend[d.id]) pend[d.id](d.result ?? d.error); if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails?.exception?.description ?? d.params.exceptionDetails?.text); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1600, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${sPort}/` });
  await sleep(3500);
  const count = (scope = 'document') => `(()=>{const vis=(e)=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>1&&r.height>1&&s.visibility!=='hidden'&&s.display!=='none'&&e.closest('.hidden')===null&&!e.closest('[aria-hidden=true]')};return [...(${scope}).querySelectorAll('button,a[href],input,select,textarea,[role=button]')].filter(vis).map(e=>(e.getAttribute('aria-label')||e.textContent||e.id||e.tagName).trim().slice(0,22))})()`;
  const results = {};
  results.door = await ev(count("document.querySelector('.splash')"));
  await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); await sleep(1000);
  results.arena = await ev(count());
  results.header = await ev(count("document.querySelector('.hdr')"));
  await ev(`document.querySelector('#logdock [data-tab=ledger]').click()`); await sleep(400);
  results.logs = await ev(count());
  for (const [k, list] of Object.entries(results)) { const n = list.length; console.log(`${k.padEnd(7)} ${String(n).padStart(3)} controls (budget ${BUDGET[k]})${process.env.LIST ? ': ' + list.join(' | ') : ''}`); if (n > BUDGET[k]) fail(`${k} shows ${n} controls, budget ${BUDGET[k]}`); }
  // Settings must open something you can see.
  await ev(`document.getElementById('menu-btn').click()`); await sleep(150);
  await ev(`document.querySelector('.menu-item[data-id="settings"]').click()`); await sleep(400);
  const gear = await ev(`(()=>{const g=document.querySelector('.gear-pop');if(!g)return 'none';const r=g.getBoundingClientRect();const s=getComputedStyle(g);return (!g.classList.contains('hidden')&&r.width>50&&r.height>50&&s.visibility==='visible'&&s.display!=='none')?'ok':'hidden'})()`);
  console.log('settings popup: ' + gear); if (gear !== 'ok') fail('Settings opens nothing visible (' + gear + ')');
  await ev(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
  // every Menu item that stays on the page
  await ev(`document.getElementById('menu-btn').click()`);
  await ev(`(()=>{const q=document.querySelector('.menu-q');q.value='';q.dispatchEvent(new Event('input'));})()`);
  const ids = await ev(`(()=>{document.getElementById('advanced')||0;return [...document.querySelectorAll('.menu-item')].map(b=>b.dataset.id)})()`);
  const SKIP = new Set(['chain', 'lab', 'report', 'tournament']);
  let clicked = 0;
  for (const mid of ids) {
    if (SKIP.has(mid) || mid === 'advanced') continue;
    await ev(`(()=>{const b=document.getElementById('menu-btn');if(document.getElementById('menu-pop').classList.contains('hidden'))b.click();document.querySelector('.menu-item[data-id="${mid}"]')?.click()})()`);
    await sleep(250); await ev(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`); clicked++;
  }
  console.log(`menu: ${ids.length} items, ${clicked} clicked`);
  if (ids.length < 10) fail(`menu has only ${ids.length} items`);
  if (errors.length) fail('page errors: ' + errors.slice(0, 3).join(' | '));
  console.log(failed ? 'ui budget FAILED' : 'ui budget ok');
} catch (e) { fail(String(e)); } finally { cleanup(); }
process.exit(failed ? 1 : 0);
