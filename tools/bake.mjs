// node tools/bake.mjs [names, by comma]: needs the dev server on port 5199. Writes src/pack.js.
import { spawn } from 'node:child_process'; import { mkdtempSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
const port = 9377, only = process.argv[2]?.split(','), out = process.argv[3] || 'src/pack.js', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'bake-'))}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' }); let ws;
try { let t; for (let i = 0; i < 40 && !t; i++) { await wait(200); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch {} }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const q = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.consoleAPICalled' && !/vite/.test(d.params.args[0]?.value)) console.log(...d.params.args.map((a) => a.value ?? a.description)); if (d.method === 'Runtime.exceptionThrown') console.log(d.params.exceptionDetails.exception?.description); q.get(d.id)?.(d); };
  const send = (method, params = {}) => new Promise((r) => { q.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Runtime.enable'); await send('Page.enable'); await send('Page.navigate', { url: 'http://127.0.0.1:5199/tools/bake.html' });
  for (let i = 0; i < 60; i++) { await wait(200); if ((await send('Runtime.evaluate', { expression: 'document.title', returnByValue: true })).result?.result?.value === 'ready') break; }
  const r = (await send('Runtime.evaluate', { expression: `bake(${JSON.stringify(only)})`, awaitPromise: true, returnByValue: true })).result;
  if (typeof r.result.value !== 'string') throw new Error(r.exceptionDetails?.exception?.description || JSON.stringify(r).slice(0, 400));
  writeFileSync(out, `// Made by tools/bake.mjs from the models in assets-src/. Motorcycles: mint.gg (CC0). People: Microsoft Rocketbox (MIT, Copyright (c) 2020 Microsoft).\nexport default '${r.result.value}';\n`);
} finally { ws?.close(); p.kill(); }
