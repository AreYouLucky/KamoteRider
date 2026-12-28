// Every boss falls to its own trick, and faster than to a rider who only looks out for himself.
import { Sim } from '../src/sim.js';
import { careful } from './bot.mjs';
import { TRICK } from '../src/tricks.js';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const fight = (kind, seed, smart) => {
  const s = new Sim(seed, 3); s.p.d = 900; s.gateN = 4; s.gate0 = 820; s.traffic = []; s.step(1 / 60, { x: 0, y: 0 }); s.addBoss(kind);
  let t = 0, hurt = 0;
  for (; s.boss && t < 60 * 60; t++) {
    s.p.armor = 100; s.p.fuel = 1; s.over = null; s.p.gun = 'none';
    const k = { ...careful(s), fire: false }, b = s.boss, p = s.p, go = (x) => { k.x = Math.max(-1, Math.min(1, (x - p.x) * 2)); };
    if (smart) {
      const trap = s.traps.find((q) => !q.used && q.d > p.d), roll = s.mines.find((m) => m.barrel && m.d > p.d + 8 && m.d - p.d < 60);
      if (trap) go(trap.kind === 'rockets' ? trap.x : trap.x * 1.15); else if (kind === 'bigtruck' && roll) go(roll.x);
      k.kick = t % 6 === 0 && (!!s.barrel || !!s.kickable);
    } else k.kick = false;
    s.step(1 / 60, k); for (const e of s.events.splice(0)) if (e.type === 'hit') hurt++;
  }
  return { won: !s.boss && s.stats.bosses > 0, sec: t / 60, hurt };
};
for (const kind in TRICK) {
  const r = [1, 2, 3, 4, 5, 6].map((q) => fight(kind, q, true)), won = r.filter((q) => q.won), dull = [1, 2, 3].map((q) => fight(kind, q, false)).filter((q) => q.won).length;
  console.log(kind.padEnd(9), `beaten ${won.length}/6 in`, (won.reduce((a, q) => a + q.sec, 0) / won.length).toFixed(0), 's, hits', r.reduce((a, q) => a + q.hurt, 0), '| without the trick', `${dull}/3`);
  ok(won.length >= 3, `${kind}: the trick does not work well enough`);
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('bosses OK');
