// The crash replay, with its real code and an empty picture: it has to show exactly the crash that happened
import { Sim } from '../src/sim.js';
import { Replay } from '../src/replay.js';
import { FUEL } from '../src/drive.js';
import { armed, careful } from './bot.mjs';
const careless = (s) => ({ ...armed(s, 1), y: 1, nitro: true });
const ctx = new Proxy({}, { get: () => () => {}, set: () => true }), canvas = { getContext: () => ctx, width: 1, height: 1 };
const noise = { handle() {}, update() {}, tap() {} };
globalThis.window = globalThis;
const LANDS = ['jungle', 'usa', 'sea', 'russia', 'alien', 'desert', 'hell'], RIDES = ['scooter', 'moto', 'dirt', 'super', 'electric', 'cruiser'];
let bad = 0, rides = 0, ends = {};
for (let seed = 1; seed <= +(process.argv[2] || 40); seed++) {
  const view = { light: true, reset() {}, resize() {}, render() {}, handle() {}, renderer: {} }, r = new Replay(view, noise, canvas);
  const dry = seed % 4 === 2, bend = seed % 4 === 0; let last = '';
  FUEL.tank = dry ? 9 : 72; // a very small tank, so that some rides end without fuel
  const args = [seed * 7919, seed % 5 ? 0 : 3, { armor: seed % 4, nitro: seed % 3 }, RIDES[seed % 6], LANDS[seed % 7], seed % 2 ? 'one' : 'two', seed % 3 ? null : { base: seed % 9, lesson: 0 }];
  const s = new Sim(...args); r.begin(...args); let backs = 0;
  const bot = [armed, careless, careful, () => ({ x: 0, y: 0 })][seed % 4];
  for (let n = 0; n < 60 * 200; n++) {
    const wild = n > 60 * (40 + seed) || (s.backs && seed % 2), i = wild ? bend ? { x: 0, y: 1, nitro: true } : dry ? { x: 0, y: 0 } : { x: 0, y: -1 } : { ...bot(s, 0.5), auto: true }, dt = 1 / 60 - (n % 3) * 0.002;
    r.add(dt, i); s.step(dt, i);
    for (const e of s.events) if (e.type === 'hit') last = e.source;
    s.events.length = 0;
    if (s.over && s.saved && backs < seed % 3) { backs++; const b = { x: 0, y: 0, back: true }; r.add(0, b); s.step(0, b); s.events.length = 0; r.sim = null; r.used = false; }
    if (s.over) break;
  }
  if (!s.over) { ends.alive = (ends.alive || 0) + 1; continue; }
  rides++; const how = s.over === 'wrecked' ? last : s.over; ends[how] = (ends[how] || 0) + 1;
  new Sim(4, 0, {}, 'moto', 'snow', 'one'); // the menu has made another road in the meantime
  { // closed after two seconds, before the crash: the ride has to be over all the same
    r.play(['a', 'b']); for (let n = 0; n < 94; n++) r.frame(1 / 47); r.finish(); const q = r.sim; r.stop();
    if (q.over !== s.over || q.score !== s.score || q.backs !== s.backs) { bad++; console.log('closed early', seed, q.over, s.over); }
  }
  for (const again of [0, 1]) {
    let err = ''; r.play(['a', 'b']);
    try { for (let n = 0; n < 3000 && !r.done; n++) r.frame(1 / 47); } catch (e) { err = e.stack.split('\n').slice(0, 3).join(' '); }
    const q = r.sim; r.stop();
    if (err || !r.done || q.over !== s.over || q.score !== s.score || q.p.d !== s.p.d || q.backs !== s.backs) { bad++; if (bad < 14) console.log(`seed ${seed} ${args.slice(3)} backs ${s.backs} ${again ? 'second' : 'first'} time: ${s.over}/${q?.over} score ${s.score | 0}/${q?.score | 0} at ${s.p.d.toFixed(1)}/${q?.p.d.toFixed(1)} ${err}`); }
  }
}
console.log(`${rides} rides (${JSON.stringify(ends)}), ${bad} wrong replays`);
if (!ends.empty || !ends['too fast in a bend']) { console.log('no ride ended without fuel or in a bend: change the riders'); process.exit(1); }
if (bad) process.exit(1);
console.log('replay OK');
