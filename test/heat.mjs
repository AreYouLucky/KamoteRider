// Ways to lose the police: they come, they can be used, and they do what they promise.
import { Sim } from '../src/sim.js';
import { careful } from './bot.mjs';
import { HIDE } from '../src/company.js';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, n = { seen: 0 }, off = {}, got = {};
for (const k in HIDE) off[k] = got[k] = 0;
for (let seed = 1; seed <= 10; seed++) {
  const s = new Sim(seed), had = new Set();
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 200 === 0) s.p.armor = 100; if (s.over) s.over = null; s.p.fuel = 1;
    const k = { ...careful(s) }, at = s.signs.find((o) => o.use === 'hide');
    if (at) { if (!had.has(at.id)) { had.add(at.id); off[at.kind]++; } if (at.d - s.p.d < 100) k.x = Math.max(-1, Math.min(1, (at.x - s.p.x) * 2)); }
    s.step(1 / 60, k); ok(Number.isFinite(s.score + s.p.d), 'numbers');
    for (const e of s.events.splice(0)) { if (e.type === 'escape') { got[e.how]++; ok(s.heat < 3, 'the stars go'); } if (e.type === 'seen') n.seen++; }
  }
}
console.log(Object.keys(HIDE).map((k) => `${k} ${got[k]}/${off[k]}`).join(', '), 'seen', n.seen);
for (const k in HIDE) { ok(off[k] > 3, `${k} hardly ever comes`); ok(got[k] > 0, `${k} cannot be done`); }
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('heat OK');
