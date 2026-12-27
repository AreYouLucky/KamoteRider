// Stealing things to ride, bosses, and how angry the police are. Rules only, no drawing.
import { Arms } from './arms.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// hw, hl = half width and length. speed, turn = compared with the bike. hurt = how much of a hit comes through.
// ram: 1 = crushes police bikes, 2 = also shoves cars away, 3 = crushes everything. hp, time = how long a stolen one lasts.
export const RIDES = {
  moto: { name: 'Bike', hw: 0.32, hl: 1, speed: 1, turn: 1, hurt: 1, ram: 0 },
  tricycle: { name: 'Tricycle', hw: 0.95, hl: 1.3, speed: 0.95, turn: 0.88, hurt: 0.7, ram: 1, hp: 40, time: 20, points: 300 },
  carabao: { name: 'Carabao', hw: 0.5, hl: 1.35, speed: 0.93, turn: 1.15, hurt: 0.8, ram: 1, hp: 45, time: 20, points: 500 },
  jeepney: { name: 'Jeepney', hw: 1.1, hl: 3.1, speed: 0.97, turn: 0.8, hurt: 0.5, ram: 2, hp: 70, time: 18, points: 400 },
  tank: { name: 'Tank', hw: 1.6, hl: 3.2, speed: 0.88, turn: 0.75, hurt: 0.3, ram: 3, hp: 130, time: 15, points: 1000 },
};
export const BOSSES = {
  bigtruck: { name: 'Big Boy Patrol', hw: 1.7, hl: 5, hp: 26, y: 2.2, plan: ['barrels', 'shells', 'slam'] },
  mecha: { name: 'Mecha Sarge', hw: 1.6, hl: 1.5, hp: 34, y: 4, plan: ['fan', 'missiles', 'stomp'] },
};

export class Extra extends Arms {
  extras(ride) {
    this.own = RIDES[ride] ? ride : 'moto'; // what the rider set out on
    this.ride = { kind: this.own, ...RIDES[this.own], hp: Infinity, time: Infinity, stolen: false };
    this.prey = null; // what could be stolen right now
    this.stealT = 0;
    this.boss = null;
    this.bossWait = 30;
    this.bossN = 0;
    this.heat = 0;
    this.stars = 0;
    Object.assign(this.stats, { kicked: 0, stolen: 0, bosses: 0, stars: 0, tanks: 0 });
  }
  get wide() { return this.ride.hw - RIDES.moto.hw; } // how much wider than the bike

  // ---------- Wanted stars ----------
  anger(n) { if (this.stage) this.heat = Math.min(5.4, this.heat + n * this.cut); }
  stepStars(dt) {
    const least = this.stage ? 1 + (this.stage - 1) * 0.35 : 0;
    this.heat = Math.max(least, this.heat - dt * 0.05);
    const n = Math.min(5, Math.floor(this.heat));
    if (n > this.stars) this.emit('star', { stars: n });
    this.stars = n;
    this.stats.stars = Math.max(this.stats.stars, n);
  }

  // ---------- Stealing ----------
  stepRide(dt, w, input) {
    const p = this.p, r = this.ride;
    if (p.hop) { // the leap across
      const h = p.hop, was = h.t;
      h.t = Math.min(h.T, h.t + dt);
      const f = (h.t - was) / h.T;
      p.x += h.x * f; p.d += h.d * f;
      if (h.t >= h.T) p.hop = null;
    }
    if (r.stolen && ((r.time -= dt) <= 0 || r.hp <= 0) && !p.hop) this.eject();
    this.prey = null;
    if (this.ride.stolen || p.air || p.hop) { this.stealT = 0; return; }
    let low = 99;
    const look = (kind, o, ahead) => {
      const rel = o.d - p.d, side = Math.abs(o.x - p.x) - o.hw - this.ride.hw;
      if (kind === this.own || rel > o.hl + ahead || rel < -o.hl - 3 || side > 2.7 || Math.abs(rel) + side > low) return;
      low = Math.abs(rel) + side; this.prey = { kind, o };
    };
    for (const t of this.traffic) if (RIDES[t.kind] && !t.cross && !t.wrecked) look(t.kind, t, 10);
    for (const k of this.tanks) if (!k.dead && !(k.y > 0)) look('tank', k, 15);
    this.stealT = input.steal ? 0.4 : Math.max(0, this.stealT - dt); // pressing a moment too early still counts
    if (this.prey && this.stealT > 0) this.steal();
  }
  steal() {
    const p = this.p, { kind, o } = this.prey;
    this.stealT = 0; this.prey = null;
    o.dead = true;
    this.traffic = this.traffic.filter((t) => t !== o);
    this.tanks = this.tanks.filter((t) => t !== o);
    this.ride = { kind, ...RIDES[kind], stolen: true, id: o.id };
    p.hop = { x: o.x - p.x, d: Math.max(0, o.d - p.d), t: 0, T: 0.34 };
    p.inv = Math.max(p.inv, 0.5);
    p.vx = 0;
    this.stats.stolen++;
    this.anger(0.5);
    this.addCombo(2);
    this.award(RIDES[kind].points, `STOLE A ${kind.toUpperCase()}`, o.x, o.d);
    this.emit('steal', { kind });
  }
  // Back to the own bike, through the air. What was stolen blows up, but a carabao just goes home.
  eject() {
    const p = this.p, kind = this.ride.kind;
    this.ride = { kind: this.own, ...RIDES[this.own], hp: Infinity, time: Infinity, stolen: false };
    this.emit('eject', { kind, x: p.x, d: p.d, v: p.v });
    Object.assign(p, { y: Math.max(p.y, 2), vy: 8, air: 0.001, flip: 0, over: 0, from: p.d, tilt: 0, hop: null });
    p.inv = Math.max(p.inv, 0.6);
    if (kind !== 'carabao') { this.emit('boom', { x: p.x, d: p.d - 2, size: 1.3, v: p.v * 0.6, kind: 'ride' }); this.blast(p.x, p.d, 6, 5, 'CHAIN REACTION'); }
  }
  // Something is in the way of a heavy ride. True = it was shoved aside.
  shove(t, dx) {
    const r = this.ride, p = this.p;
    if (r.ram < 2 && !(r.kind === 'carabao' && p.boosting)) return false;
    t.touched = true;
    this.wreckTraffic(t, (dx >= 0 ? 1 : -1) * 9);
    t.v = p.v + 6;
    this.stats.wrecked++;
    this.addCombo();
    this.anger(0.08);
    this.award(100, r.kind === 'carabao' ? 'HEADBUTT' : 'RAMMED', t.x, t.d);
    if (r.kind === 'jeepney') { this.hit(6, 'ramming', 0.2); p.v *= 0.93; }
    return true;
  }

  // ---------- Bosses ----------
  addBoss(kind) {
    const B = BOSSES[kind], hp = Math.round(B.hp * (1 + this.bossN * 0.35));
    this.boss = { id: this.nextId++, kind, ...B, hp, max: hp, x: 0, vx: 0, d: this.p.d + 130, v: this.p.v, act: 'idle', t: 2.6, n: 0, age: 0 };
    this.bossN++;
    this.emit('boss', { kind, name: B.name });
  }
  stepBoss(w) {
    const p = this.p, b = this.boss;
    if (!b) { this.bossWait -= w; return; }
    b.age += w;
    let rel = b.kind === 'mecha' ? 25 : 24, to = clamp(p.x * 0.6 + Math.sin(b.age * 0.7) * 3.4, -5.5, 5.5), grip = 1.6;
    b.t -= w;
    if (b.act === 'idle') {
      if (b.age > 42) b.act = 'leave';
      else if (b.t <= 0 && b.d - p.d < 45) this.bossAct(b);
    } else if (b.act === 'barrels') {
      if (b.t <= 0) {
        this.mines.push({ id: this.nextId++, x: b.x + this.range(-1, 1), d: b.d - b.hl - 1.5, r: 0.9, barrel: true });
        this.emit('mine');
        b.t = 0.42;
        if (--b.left <= 0) this.rest(b);
      }
    } else if (b.act === 'warn') { to = b.x; if (b.t <= 0) { b.act = 'slam'; b.t = 1; } }
    else if (b.act === 'slam') { to = b.x; rel = -1; if (b.t <= 0) this.rest(b); }
    else if (b.act === 'missiles') {
      if (b.t <= 0) {
        this.strikes.push({ id: this.nextId++, kind: 'missile', from: { x: b.x, d: b.d, y: 6 }, x: p.x, d: p.d + p.v * 2, t: 2, T: 2, r: 2.6, locked: false });
        this.emit('missile');
        b.t = 0.75;
        if (--b.left <= 0) this.rest(b);
      }
    } else if (b.act === 'leave') { rel = 400; if (b.d - p.d > 170) { this.boss = null; this.bossWait = 25; this.emit('bossgone'); return; } }
    b.vx += (clamp((to - b.x) * grip, -6, 6) - b.vx) * Math.min(1, w * 4);
    b.x += b.vx * w;
    const gap = b.d - p.d, fast = b.act === 'slam' ? 34 : 13;
    b.v += clamp(p.v + clamp((rel - gap) * 1.6, -fast, fast) - b.v, -70 * w, 60 * w);
    b.d += b.v * w;
    // Nothing stops it
    for (const t of this.traffic) if (!t.wrecked && Math.abs(t.x - b.x) < t.hw + b.hw && Math.abs(t.d - b.d) < t.hl + b.hl) this.wreckTraffic(t, Math.sign(t.x - b.x || 1) * 9);
    if (p.y < 3 && !p.hop && Math.abs(b.x - p.x) < b.hw + this.ride.hw && Math.abs(b.d - p.d) < b.hl + this.ride.hl) {
      if (this.ride.ram > 1 && p.inv <= 0) this.hurt('boss', b, 5, 'RAMMED THE BOSS');
      if (this.boss && this.hit(30, 'boss', 1.7)) { p.v *= 0.7; p.vx = -Math.sign(b.x - p.x || 1) * 10; if (b.act === 'slam') this.rest(b); }
    }
  }
  rest(b) { b.act = 'idle'; b.t = this.range(1.5, 2.4); }
  bossAct(b) {
    const p = this.p, act = b.plan[b.n++ % b.plan.length];
    const drop = (x, T, r, y) => this.strikes.push({ id: this.nextId++, kind: 'shell', from: { x: b.x, d: b.d, y }, x: clamp(x, -7.4, 7.4), d: p.d + p.v * T, t: T, T, r, locked: true });
    this.emit('bossact', { act });
    if (act === 'barrels') { b.act = act; b.left = 5; b.t = 0.3; }
    else if (act === 'missiles') { b.act = act; b.left = 2; b.t = 0.2; }
    else if (act === 'slam') { b.act = 'warn'; b.t = 0.95; }
    else {
      if (act === 'shells') for (let i = 0; i < 3; i++) drop(p.x + (i - 1) * 3.4, 1.4 + i * 0.3, 2.2, 3.4);
      else if (act === 'stomp') drop(p.x + p.vx * 0.2, 1.45, 3.7, 5);
      else { // the whole road, except one lane next to the rider
        const lanes = [-6, -2, 2, 6], at = lanes.reduce((s, x, i) => (Math.abs(x - p.x) < Math.abs(lanes[s] - p.x) ? i : s), 0);
        const safe = clamp(at + this.pick([-1, 0, 1]), 0, 3);
        lanes.forEach((x, i) => i !== safe && drop(x, 1.7, 1.9, 5));
      }
      this.rest(b);
      b.t += 1;
    }
  }
  killBoss() {
    const b = this.boss;
    if (!b) return;
    this.boss = null;
    b.dead = true;
    this.bossWait = 34;
    this.stats.bosses++;
    this.stats.takedowns++;
    this.addCombo(6);
    this.anger(1);
    this.strikes = [];
    this.emit('bossdown', { kind: b.kind });
    this.emit('boom', { x: b.x, d: b.d, y: 2, size: 2.6, v: b.v * 0.6, kind: b.kind, id: b.id });
    this.award(5000, 'BOSS DESTROYED', b.x, b.d);
    this.fuse(b.x, b.d, 7, 6);
    ['nuke', 'bazooka', 'freeze'].forEach((item, i) => this.pickups.push({ id: this.nextId++, kind: 'crate', item, x: [0, 4, -4][i], d: b.d + 25 + i * 18 }));
    this.pickups.push({ id: this.nextId++, kind: 'wrench', x: 0, d: b.d + 85 });
  }
}
