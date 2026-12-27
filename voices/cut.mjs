// Cuts the long recordings in this folder into single lines, evens out their loudness and writes src/clips.js.
// node voices/cut.mjs <scratch folder>   (uses the installed Chrome, no sound is played)
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), from = join(here, 'set2');
// line-timings.txt: a file name, then "start-end text" for each line spoken in it
const SAID = {}; let file; for (const l of readFileSync(join(from, 'line-timings.txt'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([\d.]+)-([\d.]+) (.+)$/); if (/\.mp3$/.test(l)) SAID[(file = l.trim())] = []; else if (m && file) SAID[file].push([+m[1], +m[2], m[3]]); }
const dir = mkdtempSync(join(process.argv[2], 'chrome-')), port = 9378, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', 'http://127.0.0.1:5199/voices/'], { stdio: 'ignore' }); let ws;
const work = async (want) => {
  const b = Uint8Array.from(atob(window.s), (c) => c.charCodeAt(0)), a = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(b.buffer), x = a.getChannelData(0), R = 44100, n = 882, e = [];
  for (let i = 0; i + n < x.length; i += n) { let s = 0; for (let j = 0; j < n; j++) s += x[i + j] ** 2; e.push(Math.sqrt(s / n)); }
  const T = [...e].sort((p, q) => q - p)[(e.length * 0.05) | 0] * 0.05;
  const parts = want.map(([s, z], i) => { // the edges by ear: around the given times, up to half way to the neighbours
    const lo = Math.max(0, s - 0.4, i ? (want[i - 1][1] + s) / 2 : 0), hi = Math.min(x.length / R, z + 0.6, i + 1 < want.length ? (want[i + 1][0] + z) / 2 : 1e9);
    let p = Math.ceil(lo * 50), q = Math.floor(hi * 50) - 1; while (p < q && e[p] < T) p++; while (q > p && e[q] < T) q--; return [p, q + 1];
  });
  const out = [], heard = []; let on = -1, still = 0; // every stretch of speech in the recording, to see that nothing was left out
  e.forEach((v, i) => { if (v > T) { if (on < 0) on = i; still = 0; } else if (on >= 0 && ++still > 8) { heard.push([on, i - still + 1]); on = -1; } }); if (on >= 0) heard.push([on, e.length]);
  const lost = heard.map(([s, z]) => [s, z, [...Array(z - s)].filter((_, k) => !parts.some(([a, b]) => s + k >= a && s + k < b)).length]).filter((h) => h[2] > 3).map(([s, z, k]) => `${(s / 50).toFixed(2)}-${(z / 50).toFixed(2)} (${(k / 50).toFixed(2)} s)`);
  for (const [s, z] of parts) {
    const from = Math.max(0, s * n - 1300), to = Math.min(x.length, z * n + 3500), y = x.slice(from, to); let sum = 0, k = 0, top = 0;
    for (const v of y) { if (Math.abs(v) > 0.02) { sum += v * v; k++; } top = Math.max(top, Math.abs(v)); }
    const g = Math.min(0.2 / Math.sqrt(sum / k), 0.95 / top); for (let i = 0; i < y.length; i++) y[i] *= g * Math.min(1, i / 300, (y.length - i) / 2500);
    const chunks = [], enc = new AudioEncoder({ output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); chunks.push(u); }, error: (q) => { throw q; } });
    enc.configure({ codec: 'mp4a.40.2', sampleRate: R, numberOfChannels: 1, bitrate: 96000, aac: { format: 'adts' } });
    enc.encode(new AudioData({ format: 'f32', sampleRate: R, numberOfFrames: y.length, numberOfChannels: 1, timestamp: 0, data: y })); await enc.flush();
    let t = ''; for (const c of chunks) for (const v of c) t += String.fromCharCode(v);
    const back = await new OfflineAudioContext(1, 1, R).decodeAudioData(Uint8Array.from(t, (c) => c.charCodeAt(0)).buffer);
    out.push([btoa(t), +back.duration.toFixed(2)]);
  }
  return JSON.stringify({ out, lost, parts: parts.map((p) => p.map((v) => +(v / 50).toFixed(2))) });
};
try {
  let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((q) => q.type === 'page'); } catch { /* not up yet */ } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const q = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); q.get(d.id)?.(d); };
  const run = (expression) => new Promise((r) => { q.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
  await wait(2500); const all = {};
  for (const [f, lines] of Object.entries(SAID)) {
    if (!existsSync(join(from, f))) { console.log(f, 'missing'); continue; }
    const b = readFileSync(join(from, f)).toString('base64'); await run('window.s=""'); for (let i = 0; i < b.length; i += 1e5) await run(`window.s+='${b.slice(i, i + 1e5)}';0`);
    const r = await run(`(${work})(${JSON.stringify(lines)})`), v = r.result?.result?.value, got = typeof v === 'string' ? JSON.parse(v) : r.result?.exceptionDetails || r;
    if (!got.out) { console.log(f, JSON.stringify(got).slice(0, 500)); continue; }
    console.log(f, 'speech left out:', got.lost.join(', ') || 'none', '| cuts', got.parts.map((p) => p.join('-')).join(' ')); got.out.forEach(([data, dur], i) => { all[lines[i][2]] = data; console.log(dur, 's', lines[i][2], `(given ${(lines[i][1] - lines[i][0]).toFixed(2)})`); });
  }
  writeFileSync(join(here, '../src/clips.js'), `// Made by voices/cut.mjs from the ElevenLabs recordings: what is said -> the sound (AAC)\nexport const CLIPS = {\n${Object.entries(all).map(([k, v]) => `  ${JSON.stringify(k)}: '${v}',`).join('\n')}\n};\n`);
  console.log(Object.keys(all).length, 'lines,', (Object.values(all).join('').length / 1024) | 0, 'KB');
} finally { ws?.close(); p.kill(); }
