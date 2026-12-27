// Nothing the rider runs into may be passed through, not even right after another hit.
import { Sim } from '../src/sim.js';
const bad = [];
const ride = (name, set, watch, secs = 3, kind = 'moto') => {
  for (const x of [0, 0.3, 0.7, -0.6, 1.1]) for (const inv of [0, 9]) {
    const s = new Sim(3, 0, {}, kind); s.traffic = []; s.p.d = 300; s.p.v = 34; s.lightAt = 900;
    const o = set(s); s.p.x = o.x + x; let deep = 0, end = null;
    for (let i = 0; i < secs * 60 && !s.over; i++) {
      s.p.inv = inv || Math.min(s.p.inv, 1.7); s.p.armor = 100; s.p.y = 0;
      s.step(1 / 60, { x: 0, y: 0 }); s.traffic = s.traffic.filter((t) => t === o); s.events.length = 0;
      if (watch(s, o) === false) break;
      const ox = o.hw + s.ride.hw - Math.abs(o.x - s.p.x), od = o.hl + s.ride.hl - Math.abs(o.d - s.p.d);
      if (!o.wrecked && !o.dead) deep = Math.max(deep, Math.min(ox, od));
      end = s.p.d - o.d;
    }
    if (deep > 0.3) bad.push(`${name} x${x} inv${inv}: ${deep.toFixed(2)} m inside`);
    if (name.startsWith('tank') && end < 0) bad.push(`${name} x${x} inv${inv}: stuck behind it`);
  }
};
for (const kind of ['sedan', 'bus', 'tricycle', 'truck']) for (const dir of [1, -1]) ride(`${kind} ${dir}`, (s) => s.addTraffic(kind, dir * 2, 340, dir * 12, dir), () => {});
ride('tank', (s) => { s.addTank(); const k = s.tanks[0]; k.x = 4; k.d = 340; return k; }, (s, k) => { k.fireT = 9; s.strikes = []; return s.tanks.includes(k); }, 6);
ride('tank at the rail', (s) => { s.addTank(); const k = s.tanks[0]; k.x = 6; k.d = 340; return k; }, (s, k) => { k.fireT = 9; s.strikes = []; return s.tanks.includes(k); }, 6);
for (const b of ['bigtruck', 'mecha', 'bigjeep', 'dozer']) ride(b, (s) => { s.addBoss(b); s.boss.d = 340; s.boss.act = 'slam'; s.boss.t = 2; return s.boss; }, (s) => { s.strikes = []; s.mines = []; return !!s.boss; });
for (const c of ['moto', 'car', 'buggy', 'mob', 'swat', 'rage', 'rival']) ride(c, (s) => { s.addCop(c); const o = s.cops[0]; o.d = 312; o.v = 10; o.x = 1; return o; }, (s, o) => s.cops.includes(o));
for (const k of ['copcar', 'barrier', 'box', 'tyres']) ride(k, (s) => s.put(k, 1, 340), (s, o) => s.things.includes(o));
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('solid OK');
