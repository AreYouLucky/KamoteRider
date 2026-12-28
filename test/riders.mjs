// Passengers: everybody can be picked up, does what the sign says, and pays or runs away.
import { Sim } from '../src/sim.js';
import { careful } from './bot.mjs';
import { PEOPLE } from '../src/company.js';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, n = {};
for (const k in PEOPLE) n[k] = { on: 0, does: 0, paid: 0, ran: 0 };
for (let seed = 1; seed <= 10; seed++) {
  const s = new Sim(seed);
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 400 === 0) s.p.armor = Math.max(s.p.armor, 70); if (s.over) s.over = null; if (!s.p.fuel) s.p.fuel = 0.3;
    const k = { ...careful(s) }, at = s.signs.find((o) => o.use === 'mate' && (o.id + seed) % 2);
    if (at && at.d - s.p.d < 100) k.x = Math.max(-1, Math.min(1, (at.x - s.p.x) * 2));
    s.step(1 / 60, k); ok(Number.isFinite(s.score + s.p.d), 'numbers');
    for (const e of s.events.splice(0)) { if (e.type === 'ride_on') n[e.kind].on++; if (e.type === 'ride_do') n[e.kind].does++; if (e.type === 'ride_off') n[e.kind][e.scared ? 'ran' : 'paid']++; }
  }
}
for (const k in n) { console.log(k.padEnd(9), JSON.stringify(n[k])); ok(n[k].on && n[k].does >= n[k].on && n[k].paid, `${k} is no use`); }
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('riders OK');
