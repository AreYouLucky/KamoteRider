// The build-up: first the police only ask, then they kick, and the heavy things come much later. And few things to pick up.
import { Sim, ASK, STAGES } from '../src/sim.js';
import { careful } from './bot.mjs';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, N = 12, first = {}, got = {}; let km = 0, signs = 0;
const ride = (seed, sec, kick) => {
  const s = new Sim(seed), at = {}, seen = new Set(); let from = null, d0 = 0;
  for (let i = 0; i < 60 * sec; i++) {
    if (i % 100 === 0) s.p.armor = 100; if (s.over) s.over = null; s.p.fuel = 1;
    const k = { ...careful(s), fire: false, kick: kick && !!s.kickable && i % 20 === 0 };
    s.step(1 / 60, k);
    if (s.stage && from === null) { from = s.time; d0 = s.p.d; }
    for (const c of s.cops) if (s.asking) ok(!['windup', 'ram', 'front', 'close'].includes(c.state), 'police attack while they still ask');
    for (const q of s.pickups) if (!seen.has(q.id)) { seen.add(q.id); const n = q.item ? 'weapon' : q.kind; got[n] = (got[n] || 0) + 1; }
    for (const e of s.events.splice(0)) {
      const n = e.type === 'stage' ? `wave ${e.stage}` : e.type; if (at[n] === undefined && from !== null) at[n] = s.time - from;
      if (e.type === 'signal') signs++;
      if (e.type === 'hit' && s.asking) ok(!['moto', 'car'].includes(e.source), 'hurt by the police while they still ask');
    }
  }
  km += (s.p.d - d0) / 1000; return at;
};
for (let seed = 1; seed <= N; seed++) { const at = ride(seed, 300); for (const k of ['signal', 'serious', 'windup', 'boxin', 'wave 2', 'wave 3', 'wave 4', 'wave 5', 'wave 6', 'boss']) if (at[k] !== undefined) (first[k] ||= []).push(at[k]); }
const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log('seconds after the red light:', Object.entries(first).map(([k, v]) => `${k} ${mid(v).toFixed(0)}`).join(', '));
console.log('per km:', Object.entries(got).map(([k, v]) => `${k} ${(v / km).toFixed(2)}`).join(', '), '| stop signs per ride', (signs / N).toFixed(1));
ok(first.signal?.length === N && Math.max(...first.signal) < 15, 'the police do not ask'); ok(first.serious.filter((t) => t > ASK - 0.1).length >= N - 2, 'too early'); // landing on an officer after a jump is an attack, that may happen
ok(first.windup.every((t, i) => t > first.serious[i] + 2), 'no time between the warning and the first kick');
ok(first['wave 6'].length === N && STAGES[5].at > 200, 'the last wave'); ok(got.weapon / km < 1.9 && got.kamote / km < 18, 'too many things to pick up');
{ let early = 0; for (let seed = 1; seed <= 8; seed++) if (ride(seed, 45, true).serious < ASK - 1) early++; console.log('attacked first, so they got angry early:', `${early}/8`); }
{ const s = new Sim(3); s.chase = 5; s.addCop('moto'); s.fling(s.cops[0], 1); ok(!s.asking && s.angered, 'a kick ends the asking'); }
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('pace OK');
