// Bets: coins in at the start, double back when won, never below zero, and every bet can be won and lost.
import { Sim } from '../src/sim.js';
import { Bets, BETS, STAKES } from '../src/bets.js';
import { careful } from './bot.mjs';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const purse = (n) => ({ coins: n, earn(k) { this.coins += k; } }), box = { m: {}, getItem(k) { return this.m[k] ?? null; }, setItem(k, v) { this.m[k] = v; } };
const b = new Bets(box), g = purse(60), id = b.offers[0];
ok(new Set(b.offers).size === 3, 'three different bets');
ok(b.choose(id, 100, g.coins) === null, 'cannot bet more than there is'); ok(b.choose(id, 50, g.coins)?.stake === 50, 'chosen'); ok(b.choose(id, 50, g.coins) === null, 'taken back');
b.begin(g); ok(g.coins === 60 && !b.live, 'no bet, no coins gone');
b.choose(id, 50, 60); b.begin(g); ok(g.coins === 10 && b.live, 'paid in'); ok(b.check({ gates: 0 }, g) === null, 'still open'); ok(b.check({ gates: 0 }, g, true) === 'betlost' && g.coins === 10, 'crash loses it'); ok(b.check({ gates: 9 }, g) === null, 'only once');
ok(b.offers[0] !== id && new Bets(box).round === 1, 'new bets next time');
b.pick = { id: 'far', stake: 50 }; g.coins = 50; b.begin(g); ok(b.check({ gates: 7 }, g) === 'betwon' && g.coins === 100, 'double back');
b.pick = { id: 'far', stake: 100 }; g.coins = 20; b.begin(g); ok(g.coins === 20 && !b.live, 'coins spent in between'); ok(STAKES.every((n) => n > 0), 'stakes');
ok(BETS.dry.lost({ gates: 1, burn: 0.1 }), 'nitro loses the dry bet');
const won = Object.fromEntries(Object.keys(BETS).map((k) => [k, 0])), N = 24;
for (let i = 0; i < N; i++) {
  const s = new Sim(500 + i, 0), open = new Set(Object.keys(BETS));
  while (!s.over && s.time < 400 && open.size) {
    const p = s.p, sign = s.signs?.find((q) => q.d > p.d && q.d < p.d + 120 && (q.use === 'job' || q.use === 'hide' || !q.use)), k = careful(s);
    if (sign) k.x = Math.max(-1, Math.min(1, (sign.x - p.x) * 2));
    s.step(1 / 60, k); s.events.length = 0;
    for (const q of open) if (BETS[q].won(s.stats)) { won[q]++; open.delete(q); } else if (BETS[q].lost(s.stats)) open.delete(q);
  }
}
console.log(`won of ${N}:`, JSON.stringify(won));
for (const k in won) ok(won[k] > 1 && (won[k] < N || k === 'dry'), // the test rider never touches the nitro
    `${k}: ${won[k]} of ${N} is not a bet`);
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('bets OK');
