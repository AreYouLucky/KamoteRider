// The countries: their weapons hit what they should, their dangers come, and a ride there is neither a walk nor a wall.
import { Sim } from '../src/sim.js';
import { GUNS, ANIMALS } from '../src/arms.js';
import { WORLDS, STARTS, zoneAt } from '../src/lands.js';
const bad = [], ok = (v, text) => { if (!v) bad.push(text); };
for (const [land, w] of Object.entries(WORLDS)) {
  const seen = new Set(), items = new Set(), kinds = new Set();
  for (const seed of [11, 12, 13]) { // three rides, so that chance does not decide
  const s = new Sim(seed, 0, {}, 'moto', land), p = s.p;
  ok(zoneAt(500) === land, `${land}: the ride does not start there`);
  p.d = 320;
  for (let i = 0; i < 60 * 22; i++) {
    p.armor = 100; p.v = Math.max(p.v, 30); s.over = null;
    s.step(1 / 60, { x: Math.sin(i / 40) * 0.5, y: 0 });
    for (const m of s.mines) if (m.stone) seen.add('roll');
    for (const q of s.strikes) seen.add(q.kind);
    for (const q of s.patches) seen.add(q.kind);
    if (s.twister) seen.add('twister');
    for (const q of s.pickups) if (q.item) items.add(q.item);
    for (const t of s.traffic) if (ANIMALS.has(t.kind)) kinds.add(t.kind);
    s.events.length = 0;
  }
  }
  const want = { usa: 'twister', russia: 'ice', china: 'cracker', egypt: 'roll', alien: 'goo', heaven: 'rock', hell: 'lava', rainbow: 'boost', ocean: 'weed' }[land];
  ok(seen.has(want) || land === 'usa', `${land}: no ${want}`);
  ok(items.has(w.gun), `${land}: its weapon never lies there`);
  ok(kinds.has(w.animal), `${land}: no ${w.animal}`);
  console.log(land, [...seen].join(' '), '|', [...items].join(' '), '|', [...kinds].join(' '));
}
// Each weapon against three police bikes: how many shots
for (const gun of ['pistol', 'smg', 'rocket', ...Object.values(WORLDS).map((w) => w.gun)]) {
  const s = new Sim(3, 1), p = s.p; s.traffic = []; p.d = 700; p.v = 30; Object.assign(p, { gun, ammo: GUNS[gun].ammo });
  s.cops = []; for (const [x, d] of [[2, 14], [5, 18], [-1, 22]]) { s.addCop('moto'); Object.assign(s.cops.at(-1), { x, d: p.d + d, v: 30 }); }
  const mine = [...s.cops]; let t = 0, left;
  while ((left = mine.filter((c) => !c.dead).length) && t < 6) { s.p.armor = 100; s.copT = 9; s.traffic = []; s.step(1 / 60, { x: 0, y: 0, fire: true }); t += 1 / 60; s.events.length = 0; }
  console.log(gun.padEnd(10), left ? `${left} left` : `all down in ${t.toFixed(1)} s`);
  ok(!left || gun === 'pistol', `${gun}: too weak`);
}
// On the left nothing behind the rider is hit, whatever the weapon
for (const gun of ['shotgun', 'staff', 'katyusha', 'raygun', 'halo', 'trident', 'candy', 'bangus']) {
  const s = new Sim(3, 1), p = s.p; s.traffic = []; s.peds = []; p.d = 700; p.x = 4; Object.assign(p, { gun, ammo: 9 });
  s.cops = []; s.addCop('moto'); const c = s.cops[0]; Object.assign(c, { x: 0, d: p.d - 6, v: 0 });
  p.fireT = 0; s.shoot(); ok((c.hp ?? 2) >= 2 && !c.dead && !s.shots.some((q) => q.target?.o === c), `${gun}: shoots behind on the left`);
}
ok(new Set(STARTS.map((l) => { new Sim(1, 0, {}, 'moto', l); return zoneAt(500); })).size === STARTS.length, 'two starts are the same');
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('worlds OK');
