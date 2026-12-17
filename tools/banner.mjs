// Saves every frame of the banners as PNG files: node tools/banner.mjs <out folder> [birthday,anniversary,feedback]  (needs BROWSER_BIN = a Chromium headless shell)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
const out = process.argv[2], N = 72, port = 9800 + Math.floor(Math.random() * 150), prof = `${out}/prof`;
mkdirSync(prof, { recursive: true });
const b = spawn(process.env.BROWSER_BIN, [`--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, new URL('banner.html', import.meta.url).href], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms)); let t;
for (let i = 0; i < 60 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(x => x.type === 'page'); } catch {} if (!t) await sleep(200); }
const ws = new WebSocket(t.webSocketDebuggerUrl), wait = new Map(); let id = 0; await new Promise(r => { ws.onopen = r; });
ws.onmessage = m => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); };
const ev = expression => new Promise((ok, no) => { wait.set(++id, d => d.result?.exceptionDetails ? no(new Error(JSON.stringify(d.result.exceptionDetails).slice(0, 400))) : ok(d.result.result.value)); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
try {
  for (let i = 0; i < 40 && !(await ev('!!window.ready')); i++) await sleep(150);
  console.log('loop seconds', await ev('window.ready'), '| font', await ev(`document.fonts.check('800 80px "Plus Jakarta Sans"')`));
  for (const kind of process.argv[3]?.split(',') ?? ['birthday', 'anniversary', 'feedback']) { mkdirSync(`${out}/${kind}`, { recursive: true });
    for (let i = 0; i < N; i++) writeFileSync(`${out}/${kind}/${String(i).padStart(3, '0')}.png`, Buffer.from((await ev(`frame('${kind}', ${i / N})`)).split(',')[1], 'base64')); console.log(kind, N, 'frames'); }
} finally { ws.close(); b.kill(); await sleep(300); rmSync(prof, { recursive: true, force: true }); }
