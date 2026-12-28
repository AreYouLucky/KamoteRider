// The first ride: one thing at a time, no police attack during it, nobody gets stuck. And new things open with the checkpoints.
import { Sim } from '../src/sim.js';
import { Progress, OPEN, STEPS } from '../src/learn.js';
import { careful } from './bot.mjs';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const ride = (seed, how, plan, sec = 150) => {
  const s = new Sim(seed, 0, {}, 'moto', 'jungle', seed % 2 ? 'two' : 'one', plan), got = { learned: [] };
  for (let i = 0; i < 60 * sec; i++) {
    const L = s.lesson, k = { ...careful(s), fire: false, kick: false, nitro: false };
    if (how === 'good' && L?.on) { if (L.step === 'steer') k.x = Math.sin(s.time * 3); if (L.step === 'kick') k.kick = !!s.kickable && i % 20 === 0; if (L.step === 'nitro') k.nitro = true; }
    if (how === 'none') Object.assign(k, { x: 0, y: 0 });
    if (how === 'none' || !L) { s.p.armor = Math.max(s.p.armor, 60); s.p.fuel = 1; if (s.over) s.over = null; }
    s.step(1 / 60, k);
    if (L) { ok(s.asking || s.chase < 0, 'police angry in the lesson'); for (const c of s.cops) ok(!['windup', 'ram', 'front', 'close'].includes(c.state), 'attack in the lesson'); if (how === 'good') ok(!s.over, 'crashed in the lesson'); }
    for (const q of s.signs) ok(s.open(q.use), `${q.use} is there too early`), (got[q.use] ??= s.stats.gates);
    for (const e of s.events.splice(0)) { if (e.type === 'learned') got.learned.push(`${e.step} ${e.done ? 'done' : 'skipped'} ${s.time.toFixed(0)}`); if (e.type === 'taught') got.taught = s.time; if (e.type === 'serious') got.serious ??= s.time; if (e.type === 'opened') (got.opened ||= []).push(e.kind); }
    if (s.over) break;
  }
  return got;
};
const ends = [];
for (let seed = 1; seed <= 10; seed++) { const g = ride(seed, 'good', { base: 0, lesson: 0 }); ok(g.learned.length === 3 && g.learned.every((t) => t.includes('done')), `seed ${seed}: ${g.learned}`); ok(g.serious === undefined || g.serious > g.taught + 5, 'no quiet time after the lesson'); ends.push(Math.round(g.taught)); if (seed === 1) console.log(g); }
console.log('lesson over after', ends.join(' '), 'seconds');
for (let seed = 1; seed <= 4; seed++) { const g = ride(seed, 'none', { base: 0, lesson: 0 }); ok(g.taught < 125, `stuck: ${g.learned}`); if (seed === 1) console.log('does nothing:', g.learned.join(', '), '| over', g.taught?.toFixed(0)); }
{ const g = ride(3, 'good', { base: OPEN.hide - 1, lesson: -1 }, 200); ok(!g.learned.length && g.opened?.[0] === 'hide' && g.job !== undefined, 'opening'); console.log('one before the hiding places:', g); }
ok(new Sim(1).open('mate') && !new Sim(1).lesson, 'without a plan all is open');
{ const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, a = new Progress(st); ok(a.plan().lesson === 0 && a.next.kind === 'job', 'a new player'); a.learned(1); a.passed(OPEN.job); const b = new Progress(st, true); ok(b.plan().lesson === 1 && b.total === OPEN.job && b.open('job') && !b.open('hide'), 'kept between visits'); b.passed(2); ok(b.total === OPEN.job + 2, 'adds up');
  const old = new Progress(null, true); ok(old.plan().lesson === -1 && Object.keys(OPEN).every((k) => old.open(k)) && !old.next, 'an old player keeps all'); old.again = true; ok(old.plan().lesson === 0 && old.plan().lesson === -1, 'the lesson again, once'); }
if (bad.length) { console.log([...new Set(bad)].join('\n')); process.exit(1); }
console.log('learn OK');
