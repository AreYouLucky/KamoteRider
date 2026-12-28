import { RIDES } from '../src/extra.js';
// Plays the rules without a picture, to catch crashes and judge the difficulty.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Sim, STAGES } from '../src/sim.js';

export function bot(sim, skill) {
  const p = sim.p;
  let best = 0, bestCost = Infinity;
  for (let x = -7.6; x <= 7.7; x += 0.4) {
    let cost = Math.abs(x - p.x) * 0.25 + (x < 0 ? 1 : 0);
    const reach = Math.abs(x - p.x) / 10;
    for (const t of [...sim.traffic, ...sim.tanks]) {
      if (t.wrecked) continue;
      const eta = (t.d - p.d - t.hl) / Math.max(4, p.v - t.v);
      if (eta < -0.6 || eta > skill) continue;
      const tx = t.x;
      const m = t.hw + 0.6 - Math.abs(tx - x);
      if (m > 0) cost += 60 / (0.4 + Math.max(0, eta));
      if (eta < reach && (tx - p.x) * (tx - x) < 0) cost += 80;
    }
    const b = sim.boss;
    if (b && Math.abs(b.x - x) < b.hw + 0.8) cost += b.act === 'warn' || b.act === 'slam' ? 70 : 2;
    for (const s of sim.strikes) if (s.t < 1.2 && Math.abs(s.x - x) < s.r + 0.6) cost += 40;
    for (const f of [...sim.fires, ...sim.wires]) if (f.d > p.d && f.d - p.d < p.v * 1.3 && Math.abs(f.x - x) < (f.hw || f.r) + 0.5) cost += 45;
    for (const r of sim.ramps) if (r.d > p.d && r.d - p.d < p.v * 1.6 && Math.abs(r.x - x) < 1) cost -= 6; // go for the ramps
    for (const m of sim.mines) if (m.d > p.d && m.d - p.d < p.v && Math.abs(m.x + (m.vx || 0) * 0.4 - x) < (m.hw || 0.9) + 0.7) cost += 50;
    for (const o of sim.things) if (o.dmg && o.d > p.d && o.d - p.d < p.v * (skill + 0.4) && Math.abs(o.x - x) < o.hw + 0.7) cost += o.dmg > 9 ? 60 : 30;
    for (const c of sim.cops) if (Math.abs(c.d - p.d) < 4 && Math.abs(c.x - x) < c.hw + 1) cost += c.bike && c.state !== 'ram' ? -3 : 25;
    if (cost < bestCost) { bestCost = cost; best = x; }
  }
  return { x: Math.max(-1, Math.min(1, (best - p.x) * 2)), y: 0, nitro: false };
}
// The same rider with all weapons in use, and going for the drops
export function armed(sim, skill, only) {
  const p = sim.p, i = bot(sim, skill), near = sim.cops.some((c) => Math.abs(c.d - p.d) < 3 && Math.abs(c.x - p.x) < 3);
  const drop = sim.pickups.find((k) => k.item && k.d > p.d && k.d < p.d + 45);
  if (drop && !sim.traffic.some((t) => !t.wrecked && t.d > p.d && t.d < p.d + 40 && Math.abs(t.x - drop.x) < 1.7)) i.x = Math.max(-1, Math.min(1, (drop.x - p.x) * 2));
  return { ...i, fire: true, steal: !only, ...(only ? {} : { kick: near, grenade: sim.cops.length > 1, freeze: p.armor < 40, nuke: sim.cops.length > 2 || p.armor < 50 }) };
}

// Two people: one holds the gas and the nitro and hardly looks, the other brakes, leans into the bends, kicks in time and fetches fuel
function careless(sim) { const i = bot(sim, 0.7), b = sim.road.at(sim.p.d); return { ...i, x: b ? i.x * 0.5 : i.x, y: 1, nitro: sim.p.nitro > 0.3 || sim.p.boosting }; }
export function careful(sim) {
  const p = sim.p, i = bot(sim, 1.6), b = sim.road.next(p.d), gap = b.from - p.d, safe = b.limit * 1.1 * Math.sqrt(sim.hold), k = sim.kickable, clear = (x) => !sim.traffic.some((t) => !t.wrecked && t.d > p.d - 3 && t.d < p.d + 45 && Math.abs(t.x - x) < t.hw + 0.7);
  const can = sim.pickups.find((q) => (q.kind === 'fuel' && (p.fuel ?? 1) < 0.65 || q.kind === 'wrench') && q.d > p.d && q.d < p.d + 90);
  if (can && Math.abs(i.x) < 0.95 && clear(can.x)) i.x = Math.max(-1, Math.min(1, (can.x - p.x) * 2));
  else if (gap < 0 && Math.abs(p.x + b.side) < 6 && Math.abs(i.x) < 0.5) i.x = b.side * 0.8;
  const brake = p.v > safe && (p.v * p.v - safe * safe) / (2 * Math.max(1, gap + b.ease * 0.4)) > 8;
  return { ...i, y: brake ? -1 : 0, kick: !!k && (k.state === 'windup' || k.state === 'ram' || sim.time % 1 < 0.2), fire: p.gun !== 'none' };
}

const run = (name, play, up = {}, rounds = 30, ride = 'moto') => {
  const rows = [];
  const by = {};
  for (let i = 0; i < rounds; i++) {
    const sim = new Sim(i + 1, 0, up, ride);
    let input = { x: 0, y: 0, nitro: false };
    let n = 0;
    while (!sim.over && sim.time < 600) {
      if (n++ % 9 === 0) input = play(sim); // about human reaction pace
      sim.step(1 / 60, input);
      for (const e of sim.events) if (e.type === 'hit') by[e.source] = (by[e.source] || 0) + e.damage;
      sim.events.length = 0;
      for (const v of [sim.p.x, sim.p.d, sim.p.v, sim.score]) if (!Number.isFinite(v)) throw new Error('bad number');
    }
    rows.push({ time: sim.time, stage: sim.stage, score: sim.score, why: sim.over || 'alive', t: sim.stats.takedowns, bonks: sim.stats.bonks, jump: sim.stats.jump, km: sim.p.d / 1000, boom: sim.stats.wrecked, near: sim.stats.near, bosses: sim.stats.bosses, mad: sim.stats.mad, blocks: sim.stats.blocks, stolen: sim.stats.stolen, stars: sim.stats.stars });
  }
  rows.sort((a, b) => a.time - b.time);
  const mid = rows[rows.length >> 1];
  const stages = STAGES.map((_, i) => rows.filter((r) => r.stage === i + 1).length);
  console.log(`${name}: median ${mid.time.toFixed(0)}s, score ${Math.round(mid.score)}, takedowns ${mid.t}, people ${mid.bonks}, longest jump ${mid.jump.toFixed(0)} m, ${mid.km.toFixed(1)} km, cars blown up ${mid.boom}, near ${mid.near}, bosses ${rows.reduce((a, r) => a + r.bosses, 0)}, stolen ${mid.stolen}, stars ${mid.stars}; ended in wave 1..6: ${stages}; ${JSON.stringify(rows.reduce((o, r) => (o[r.why] = (o[r.why] || 0) + 1, o), {}))}`);
  console.log('  damage per round:', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / rounds).toFixed(0)}`).join(', '));
  return rows;
};

const profiles = {
  idle() {
    const rows = run('no hands', () => ({ x: 0, y: 0, nitro: false }));
    if (rows[15].time > 90) throw new Error('doing nothing survives too long');
  },
  careless() { run('careless: full gas and nitro, no braking', careless); },
  careful() { run('careful: brakes, leans, kicks, fetches fuel', careful); },
  brake() { run('brake only', () => ({ x: 0, y: -1, nitro: false })); },
  wheelie() { run('good bot, always wheelie', (s) => ({ ...bot(s, 1.5), y: 1 })); },
  gunner() { run('late bot, all weapons', (s) => armed(s, 0.8)); },
  trigger() { run('good bot, only holds fire', (s) => armed(s, 1.6, true)); },
  army() {
    const rows = run('good bot, all weapons', (s) => armed(s, 1.6));
    if (!rows.some((r) => r.stage === 6)) throw new Error('nobody reaches the missiles');
  },
  rich() {
    const all = (n) => Object.fromEntries(['engine', 'nitro', 'tires', 'head', 'feet', 'stash'].map((k) => [k, n])), t = (r) => r[15].time;
    const poor = t(run('late bot, bare bike', (s) => bot(s, 0.8))), rich = t(run('late bot, everything upgraded', (s) => bot(s, 0.8), all(3)));
    if (rich < poor) throw new Error('upgrades make it worse');
  },
  rides() { for (const r of Object.keys(RIDES).filter((k) => k !== 'moto' && (!process.argv[3] || process.argv[3].split(',').includes(k)))) run(`late bot, ${r}`, (s) => bot(s, 0.8), {}, 20, r); },
  // The crash replay plays the same ride again from its notes: it has to end the same way
  replay() {
    const a = new Sim(5, 0, {}), log = [];
    while (!a.over && a.time < 300) { const i = armed(a, 1), dt = 1 / 60 - (log.length % 3) * 0.002; log.push([dt, i]); a.step(dt, i); a.events.length = 0; }
    const b = new Sim(5, 0, {}), t = Date.now();
    for (const [dt, i] of log) { b.step(dt, i); b.events.length = 0; }
    if (a.score !== b.score || a.p.d !== b.p.d || a.over !== b.over) throw new Error('a replay goes differently');
    console.log(`replay of ${a.time.toFixed(0)} s is the same ride, worked out in ${Date.now() - t} ms`);
  },
  kicker() { run('late bot, feet only', (s) => ({ ...bot(s, 0.8), kick: !!s.kickable && s.rndBot !== s.kickable.id && !!(s.rndBot = s.kickable.id) })); },
  late() { run('late bot', (s) => bot(s, 0.8)); },
  good() {
    run('good bot without weapons', (s) => bot(s, 1.6));
  },
};

// With a name: play that one. Without: play all of them side by side.
if (!process.argv[1]?.endsWith("bot.mjs")) {} else if (process.argv[2]) profiles[process.argv[2]]();
else {
  const codes = await Promise.all(Object.keys(profiles).map((name) => new Promise((done) => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), name], { stdio: 'inherit' }).on('exit', done);
  })));
  if (codes.some(Boolean)) process.exit(1);
  console.log('OK');
}
