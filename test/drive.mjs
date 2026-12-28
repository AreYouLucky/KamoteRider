// Fuel, and paying for careless riding: both can be seen coming and both can be avoided
import { Sim } from '../src/sim.js';
import { FUEL } from '../src/drive.js';
import { careful } from './bot.mjs';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const calm = (s) => { s.cops = []; s.traffic = []; s.things = []; s.strikes = []; s.tanks = []; s.mines = []; s.wires = []; s.fires = []; s.chopper = s.boss = s.twister = null; s.p.inv = 0; };
{ // never fetching a can: low, then empty, then the ride is over, and there were cans on the way in time
  const s = new Sim(3), t = {}; let cans = 0;
  for (let i = 0; i < 60 * 300 && !s.over; i++) { calm(s); s.p.armor = 100; for (const k of s.pickups) if (k.kind === 'fuel' && !k.seen) { k.seen = true; if (t.lowfuel) cans++; k.x = s.p.x > 0 ? -7 : 7; } s.step(1 / 60, { x: 0, y: 0 }); for (const e of s.events.splice(0)) t[e.type] ??= s.time; if (s.gate) s.gate.d = s.p.d + 500; }
  console.log(`never refuelled: low after ${t.lowfuel?.toFixed(0)} s, empty after ${t.dry?.toFixed(0)} s, over after ${s.time.toFixed(0)} s (${s.over}), ${cans} cans offered after the warning`);
  ok(['empty', 'busted'].includes(s.over), 'an empty tank ends the ride'); ok(t.dry - t.lowfuel > 12, 'the warning comes too late'); ok(cans >= 2, 'too few cans when it is low');
}
{ const s = new Sim(3); s.p.fuel = 0.1; s.pickups = [{ id: 9e6, kind: 'fuel', x: s.p.x, d: s.p.d + 5 }]; for (let i = 0; i < 30; i++) s.step(1 / 60, { x: 0, y: 0 }); ok(s.p.fuel > 0.1 + FUEL.can - 0.05, 'a can fills the tank'); }
{ // the same bends: flat out without leaning hurts, slowing down and leaning in does not
  const ride = (play) => { let falls = 0; for (let seed = 1; seed < 5; seed++) { const s = new Sim(seed, 1); for (let i = 0; i < 60 * 80; i++) { calm(s); s.p.armor = 100; s.p.fuel = 1; s.over = null; s.step(1 / 60, play(s)); for (const e of s.events.splice(0)) if (e.type === 'hit' && e.source === 'too fast in a bend') falls++; } } return falls; };
  const wild = ride((s) => ({ x: 0, y: 1, nitro: true })), good = ride((s) => careful(s)), lazy = ride(() => ({ x: 0, y: 0 }));
  console.log(`falls in bends in 5 minutes: flat out ${wild}, hands off ${lazy}, careful ${good}`);
  ok(wild > 6, 'flat out is free'); ok(good <= 1, 'careful riding falls too'); ok(lazy <= 2, 'the bike falls without gas');
}
{ // two officers never strike at the same moment
  let both = 0; for (let seed = 1; seed < 7; seed++) { const s = new Sim(seed, 4); for (let i = 0; i < 60 * 60; i++) { s.p.armor = 100; s.over = null; s.p.fuel = 1; s.step(1 / 60, { x: 0, y: 0 }); s.events.length = 0; if (s.cops.filter((c) => c.state === 'windup').length > 1) both++; } }
  ok(!both, `two at once: ${both}`);
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('drive OK');
