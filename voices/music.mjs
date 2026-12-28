// Turns the music in voices/music into src/music.js: even loudness, stereo AAC. Needs the dev server on 5199.
// node voices/music.mjs <scratch folder>
import { spawn } from 'node:child_process'; import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), TRACKS = { chase: 36, hot: 36, boss: 48 }; // length of one round in seconds; the files have 0.5 s more on both sides
const dir = mkdtempSync(join(process.argv[2], 'chrome-')), port = 9379, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const p = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--no-first-run', '--mute-audio', 'http://127.0.0.1:5199/voices/'], { stdio: 'ignore' }); let ws;
const work = async (round) => {
  const R = 44100, a = await new OfflineAudioContext(2, 1, R).decodeAudioData(Uint8Array.from(atob(window.s), (c) => c.charCodeAt(0)).buffer), N = a.length, x = [a.getChannelData(0), a.getChannelData(Math.min(1, a.numberOfChannels - 1))].map((c) => c.slice());
  let sum = 0, top = 0; for (const c of x) for (const v of c) { sum += v * v; top = Math.max(top, Math.abs(v)); }
  const rms = Math.sqrt(sum / N / 2), g = Math.min(0.16 / rms, 0.97 / top); for (const c of x) for (let i = 0; i < N; i++) c[i] *= g;
  // How well the end meets the start: the difference of one round, in relation to the music
  let d = 0, e = 0; const E = Math.round(0.25 * R), L = round * R; for (let i = E; i < E + R / 2; i++) { d += (x[0][i] - x[0][i + L]) ** 2; e += x[0][i] ** 2; }
  // The beat: loudness steps on a grid of 160 a minute
  const hop = 441, env = []; for (let i = 0; i + hop < N; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += x[0][i + j] ** 2; env.push(Math.log(s + 1e-4)); }
  const step = env.map((v, i) => Math.max(0, v - (env[i - 1] ?? v))), fit = (bpm) => { let best = [0, 0]; for (let o = 0; o < 6000 / bpm; o++) { let s = 0, n = 0; for (let t = o; t < step.length; t += 6000 / bpm) { s += step[Math.round(t)] || 0; n++; } if (s / n > best[0]) best = [s / n, o / 100]; } return best; };
  const bpm = Array.from({ length: 81 }, (_, i) => 140 + i * 0.5).map((b) => [b, ...fit(b)]).sort((q, r) => r[1] - q[1])[0];
  // Where the sound lies: share of the energy from 1 to 3 kHz
  const off = new OfflineAudioContext(1, N, R), src = off.createBufferSource(), h = off.createBiquadFilter(), l = off.createBiquadFilter(); src.buffer = a; h.type = 'highpass'; h.frequency.value = 1000; l.type = 'lowpass'; l.frequency.value = 3000; src.connect(h).connect(l).connect(off.destination); src.start(); const m = (await off.startRendering()).getChannelData(0); let mid = 0; for (const v of m) mid += v * v;
  const chunks = [], enc = new AudioEncoder({ output: (c) => { const u = new Uint8Array(c.byteLength); c.copyTo(u); chunks.push(u); }, error: (q) => { throw q; } });
  enc.configure({ codec: 'mp4a.40.2', sampleRate: R, numberOfChannels: 2, bitrate: 96000, aac: { format: 'adts' } });
  const data = new Float32Array(N * 2); data.set(x[0]); data.set(x[1], N); enc.encode(new AudioData({ format: 'f32-planar', sampleRate: R, numberOfFrames: N, numberOfChannels: 2, timestamp: 0, data })); await enc.flush();
  let t = ''; for (const c of chunks) for (let i = 0; i < c.length; i += 8192) t += String.fromCharCode(...c.subarray(i, i + 8192));
  const back = await new OfflineAudioContext(2, 1, R).decodeAudioData(Uint8Array.from(t, (c) => c.charCodeAt(0)).buffer), y = back.getChannelData(0);
  let lag = 0, most = -1; for (let k = -200; k < 4000; k++) { let s = 0; for (let i = 0; i < 6000; i += 2) s += x[0][R + i] * (y[R + i + k] || 0); if (s > most) { most = s; lag = k; } } // AAC starts a little late
  return JSON.stringify({ data: btoa(t), dur: N / R, rms, top, gain: g, join: Math.sqrt(d / e), bpm, mid: mid / (sum / 2), lag: lag / R, back: back.duration });
};
try {
  let t; for (let i = 0; i < 40 && !t; i++) { await wait(250); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((q) => q.type === 'page'); } catch { /* not up yet */ } }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const q = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); q.get(d.id)?.(d); };
  const run = (expression) => new Promise((r) => { q.set(++id, r); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })); });
  await wait(2500); const out = {};
  for (const [n, round] of Object.entries(TRACKS)) {
    const b = readFileSync(join(here, 'music', `${n}.mp3`)).toString('base64'); await run('window.s=""'); for (let i = 0; i < b.length; i += 2e5) await run(`window.s+='${b.slice(i, i + 2e5)}';0`);
    const r = await run(`(${work})(${round})`), v = r.result?.result?.value; if (typeof v !== 'string') throw new Error(JSON.stringify(r).slice(0, 500));
    const { data, ...say } = JSON.parse(v); out[n] = { round, from: +(0.5 + say.lag).toFixed(5), data }; console.log(n, (data.length / 1024) | 0, 'KB', JSON.stringify(say));
  }
  writeFileSync(join(here, '../src/music.js'), `// Made by voices/music.mjs from the ElevenLabs music: from = where the first beat is, round = length of the loop in seconds, data = AAC\nexport const MUSIC = {\n${Object.entries(out).map(([k, v]) => `  ${k}: { from: ${v.from}, round: ${v.round}, data: '${v.data}' },`).join('\n')}\n};\n`);
} finally { ws?.close(); p.kill(); }
