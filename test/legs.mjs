// The stretches between the gates: each one comes, can be done, and the powers do what they say
import { Sim } from '../src/sim.js';
import { LEGS, PERKS, PICK_X } from '../src/legs.js';
import { bot } from './bot.mjs';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, seen = {}, done = {};
for (let seed = 1; seed <= 12; seed++) {
  const s = new Sim(seed); let last = -9;
  for (let i = 0; i < 60 * 240; i++) {
    if (i % 200 === 0) s.p.armor = 100; if (s.over) s.over = null;
    const k = s.kickable, b = i % 9 ? last : (last = bot(s, 1.2)), ace = s.cops.find((c) => c.ace && !c.flung);
    const ramp = s.leg === 'ramps' && s.ramps.find((r) => r.d > s.p.d); if (ramp) b.x = Math.max(-1, Math.min(1, (ramp.x - s.p.x) * 2)); // somebody who wants the goal
    if (ace && ace.d - s.p.d < 9) b.x = Math.max(-1, Math.min(1, ace.x - s.p.x));
    s.step(1 / 60, { ...b, nitro: !!ace || s.leg === 'brakes', kick: !!k && i % 20 === 0, fire: s.p.gun !== 'none' });
    ok(Number.isFinite(s.p.d + s.p.x + s.score), 'NaN');
    for (const e of s.events.splice(0)) { if (e.type === 'leg') seen[e.kind] = (seen[e.kind] || 0) + 1; if (e.type === 'goal') done[e.kind] = (done[e.kind] || 0) + 1; }
  }
}
console.log(Object.keys(LEGS).map((k) => `${k} ${done[k] || 0}/${seen[k] || 0}`).join(', '));
for (const k of Object.keys(LEGS)) { ok(seen[k] > 2, `${k} hardly ever comes`); ok(done[k] > 0, `${k} cannot be done`); }
{ // riding through the left sign takes the left power, between two signs takes none
  for (const [x, i] of [[-5, 0], [0, 1], [5, 2]]) { const s = new Sim(3); s.step(1 / 60, { x: 0, y: 0 }); const want = s.picks[i].kind; ok(s.picks[i].x === PICK_X[i], 'order'); s.p.d = s.gate.d - 0.1; s.p.x = x; s.traffic = []; s.step(1 / 60, { x: 0, y: 0 }); ok(s.has(want) === 1 && s.stats.perks === 1 && !s.picks.length || s.picks.length === 3, `sign ${i}`); ok(s.has(want) === 1, `sign ${i}: nothing`); }
}
{ const s = new Sim(4); s.perks.shield = 1; s.shield = 1; ok(!s.hit(10, 'x') && s.p.armor === 100, 'the shield holds'); s.p.inv = 0; ok(s.hit(10, 'x') && s.p.armor < 100, 'but only once'); }
ok(PERKS.length === new Set(PERKS).size, 'twice the same');
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('legs OK');
