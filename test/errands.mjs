// Packages: both kinds can be taken, damaged and delivered, and careful riding pays more.
import { Sim } from '../src/sim.js';
import { careful, bot } from './bot.mjs';
import { GOODS, SIGN_X } from '../src/errands.js';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const go = (seed, side, how) => {
  const s = new Sim(seed), n = { job: 0, delivered: 0, ruined: 0, coins: 0 };
  for (let i = 0; i < 60 * 300; i++) {
    if (i % 200 === 0) s.p.armor = 100; if (s.over) s.over = null; s.p.fuel = 1;
    const k = { ...how(s) }, at = s.signs.find((o) => o.x === side * SIGN_X);
    if (at && at.d - s.p.d < 90) k.x = Math.max(-1, Math.min(1, (at.x - s.p.x) * 2));
    s.step(1 / 60, k);
    ok(Number.isFinite(s.score) && !(s.job?.care > 1), 'numbers');
    for (const e of s.events.splice(0)) if (e.type in n) { n[e.type]++; if (e.coins) n.coins += e.coins; }
  }
  return n;
};
const sum = (side, how) => [1, 2, 3, 4, 5, 6].map((q) => go(q, side, how)).reduce((a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; }, {});
const rough = (s) => ({ ...bot(s, 0.5), y: 1, nitro: true });
const t = { 'safe, careful': sum(-1, careful), 'risky, careful': sum(1, careful), 'safe, rough': sum(-1, rough), 'risky, rough': sum(1, rough) };
for (const k in t) console.log(k.padEnd(15), JSON.stringify(t[k]));
ok(t['safe, careful'].delivered > t['safe, careful'].job * 0.6, 'a safe package should mostly arrive with a careful rider');
ok(t['risky, careful'].delivered > 0 && t['risky, careful'].coins > t['safe, careful'].coins, 'risky must pay for a careful rider');
ok(t['risky, rough'].coins < t['risky, careful'].coins * 0.6, 'rough riding must cost');
{ const s = new Sim(2); s.gate = { d: 900 }; s.take_job({ kind: 'cake', d: 300, pay: 100 }); s.jolt(100); ok(!s.job && s.events.some((e) => e.type === 'ruined'), 'ruined'); }
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('errands OK');
