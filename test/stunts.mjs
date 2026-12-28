// Tricks, gates, one-way traffic and going on after a crash
import { Sim } from '../src/sim.js';
const bad = [], ok = (v, t) => { if (!v) bad.push(t); };
const fly = (hold, x = 0, y = 0) => { // off a ramp with the kick button held for so long
  const s = new Sim(3), p = s.p, got = []; s.traffic = []; Object.assign(p, { d: 900, v: 36, x: 4 }); s.gate = null; s.gateN = 1; s.gate0 = 900;
  s.ramps = [{ id: 1, x: 4, d: 915, hw: 1.25, hl: 3.4, h: 1.7 }]; let air = 0, landed = false;
  for (let i = 0; i < 240 && !landed; i++) { s.cops = []; s.traffic = []; if (p.air) air += 1 / 60; s.step(1 / 60, { x: p.air ? x : 0, y: p.air ? y : 0, kick: air > 0.1 && air < 0.1 + hold }); for (const e of s.events.splice(0)) { got.push(e.label || e.type); if (e.type === 'land') landed = e; } }
  return { s, got, air, bad: landed.bad };
};
let f = fly(0.1); ok(f.got.includes('SUPERMAN') && !f.bad, `short press: ${f.got}`); console.log('air time', f.air.toFixed(2));
f = fly(0.8); ok(f.got.includes('SUPERMAN') && !f.bad, 'held for a while'); ok(f.s.stats.tricks === 1, 'counted once');
f = fly(9); ok(f.bad, 'held into the ground must hurt');
ok(fly(0.3, 1).got.includes('CAN-CAN'), 'can-can'); ok(fly(0.3, 0, -1).got.includes('STATUE OF KAMOTE'), 'statue');
{ // on the back wheel
  const s = new Sim(3), p = s.p, got = []; Object.assign(p, { d: 900, v: 40 }); s.road.turn = () => 0;
  for (let i = 0; i < 200; i++) { s.cops = []; s.traffic = []; p.v = 40; s.step(1 / 60, { x: 0, y: 1, kick: i > 60 && i < 90 }); for (const e of s.events.splice(0)) if (e.label) got.push(e.label); }
  ok(got.includes('SUPERMAN'), `wheelie trick: ${got}`);
}
{ // one way: nobody comes the other way
  for (const way of ['one', 'two']) { const s = new Sim(4, 0, {}, 'moto', 'usa', way); let against = 0; for (let i = 0; i < 1800; i++) { s.p.armor = 100; s.over = null; s.step(1 / 60, { x: 0, y: 0 }); against += s.traffic.filter((t) => t.dir < 0).length; } ok((way === 'one') === !against, `${way}: ${against}`); }
}
{ // gates and going on
  const s = new Sim(5), n = []; for (let i = 0; i < 60 * 80; i++) { s.p.armor = 100; if (s.over) s.over = null; s.step(1 / 60, { x: 0, y: 0 }); for (const e of s.events.splice(0)) if (e.type === 'gate') n.push(e.n); }
  console.log('gates', n.join(' ')); ok(n.length >= 2, 'no gates');
  const d = s.saved.d, score = s.score; s.over = 'wrecked'; s.step(0, { x: 0, y: 0, back: true }); ok(!s.over && s.p.d === d + 3 && s.p.armor === 100 && s.score === score, 'going back');
  for (let i = 0; i < 1800 && !s.over; i++) { s.step(1 / 60, { x: 0, y: 0 }); if (!Number.isFinite(s.p.d)) ok(false, 'NaN'); } ok(s.p.d > d + 100, 'rides on');
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('stunts OK');
