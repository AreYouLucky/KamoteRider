// The motorcycles, stealing one, bosses, and how angry the police are. Rules only, no drawing.
import { Arms } from './arms.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// All brands are made up. speed, accel, turn, nitro (how long it lasts), jump = compared with the first bike. hurt = how much
// of a hit comes through. ram 1 = knocks police bikes over. off = how little sand, mud and snow bother it, 0 to 1. hp, time = how long a stolen one lasts.
const bike = (brand, name, type, says, price, more = {}) => ({ brand, name: `${brand} ${name}`, model: name, type, says, price, hw: 0.32, hl: 1, speed: 1, accel: 1, turn: 1, hurt: 1, nitro: 1, jump: 1, ram: 0, off: 0.2, hp: 45, time: 20, points: 300, ...more });
export const RIDES = {
  moto: bike('Kalye', '110', 'Underbone', 'Old, loyal, and still not paid off.', 0, { off: 0.3 }),
  scooter: bike('Siklo', 'Swabe 150', 'Scooter', 'Slips through any gap. Room for groceries.', 400, { speed: 0.98, accel: 1.1, turn: 1.14, nitro: 1.1, off: 0.05 }),
  dirt: bike('Tarsier', 'Putik 250', 'Off-road', 'Sand, mud, snow, ramps: it loves them all.', 800, { accel: 1.15, turn: 1.1, jump: 1.3, off: 0.95 }),
  cafe: bike('Dekada', 'Lolo 400', 'Cafe racer', 'Your grandfather was cool once.', 1200, { speed: 1.05, accel: 1.05, turn: 1.08, off: 0.15 }),
  electric: bike('Boltera', 'Kidlat E', 'Electric', 'No gears, no noise, no waiting.', 1800, { speed: 1.04, accel: 1.6, turn: 1.04, nitro: 1.35, off: 0.25 }),
  cruiser: bike('Kapre', 'Hari 900', 'Cruiser', 'Heavy. Police bikes bounce off it.', 2400, { speed: 1.04, turn: 0.9, hurt: 0.82, nitro: 1.1, jump: 0.9, ram: 1, hw: 0.38, hl: 1.15, off: 0.15 }),
  rally: bike('Lakbay', 'Biyahe 800', 'Adventure', 'Goes anywhere, survives most of it.', 3200, { speed: 1.06, accel: 1.1, turn: 1.02, hurt: 0.82, nitro: 1.1, jump: 1.2, off: 0.85 }),
  naked: bike('Halimaw', 'Bangis 1000', 'Naked big bike', 'All engine and a bad temper.', 4500, { speed: 1.12, accel: 1.4, hurt: 0.95, nitro: 1.1, jump: 1.05, off: 0.1 }),
  super: bike('Bagyo', 'Signal 5', 'Superbike', 'The fastest thing on the road.', 7000, { speed: 1.18, accel: 1.3, turn: 1.04, hurt: 1.05, nitro: 1.25, off: 0 }),
  police: bike('Pulis', 'Patrol', 'Police bike', 'Theirs. Now yours.', null, { name: 'Police bike', speed: 1.1, accel: 1.25, hurt: 0.8, ram: 1, points: 800, hp: 60, off: 0.35 }),
};
export const BOSSES = {
  bigtruck: { name: 'Big Boy Patrol', hw: 1.7, hl: 5, hp: 26, y: 2.2, plan: ['barrels', 'shells', 'slam'] },
  mecha: { name: 'Mecha Sarge', hw: 1.6, hl: 1.5, hp: 34, y: 4, plan: ['fan', 'missiles', 'stomp'] },
  bigjeep: { name: 'Hari ng Kalsada', hw: 1.9, hl: 3.6, hp: 30, y: 2.6, plan: ['tires', 'shells', 'tires', 'slam'] }, // a jeepney on monster wheels
  gunship: { name: 'Lawin One', hw: 1.6, hl: 4, hp: 24, y: 6.5, air: true, plan: ['rake', 'missiles', 'rake', 'fan'] },
  dozer: { name: 'Boy Bulldoz', hw: 2.3, hl: 2.9, hp: 32, y: 2, plan: ['rubble', 'sweep', 'rubble', 'barrels'] },
};

export class Extra extends Arms {
  extras(ride) {
    this.own = RIDES[ride] ? ride : 'moto'; // what the rider set out on
    this.ride = { kind: this.own, ...RIDES[this.own], hp: Infinity, time: Infinity, stolen: false };
    this.prey = null; // what could be stolen right now
    this.stealT = 0;
    this.boss = null;
    this.bossWait = 45;
    this.bossN = 0;
    this.heat = 0;
    this.stars = 0;
    Object.assign(this.stats, { kicked: 0, stolen: 0, bosses: 0, stars: 0, tanks: 0 });
  }
  get wide() { return this.ride.hw - RIDES.moto.hw; } // how much wider than the bike

  reown() { this.ride = { kind: this.own, ...RIDES[this.own], hp: Infinity, time: Infinity, stolen: false }; }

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
      if (rel > o.hl + ahead || rel < -o.hl - 3 || side > 2.7 || Math.abs(rel) + side > low) return;
      low = Math.abs(rel) + side; this.prey = { kind, o };
    };
    for (const t of this.traffic) if (RIDES[t.kind] && !t.wrecked) look(t.kind, t, 10);
    for (const c of this.cops) if (c.bike && !c.dead) look(c.ride || 'police', c, 10);
    this.stealT = input.steal ? 0.4 : Math.max(0, this.stealT - dt); // pressing a moment too early still counts
    if (this.prey && this.stealT > 0) this.steal();
  }
  steal() {
    const p = this.p, { kind, o } = this.prey;
    this.stealT = 0; this.prey = null;
    o.dead = true;
    this.traffic = this.traffic.filter((t) => t !== o);
    this.cops = this.cops.filter((c) => c !== o);
    this.ride = { kind, ...RIDES[kind], stolen: true, id: o.id };
    p.hop = { x: o.x - p.x, d: Math.max(0, o.d - p.d), t: 0, T: 0.34 };
    p.inv = Math.max(p.inv, 0.5);
    p.vx = 0;
    this.stats.stolen++;
    this.anger(0.5);
    this.addCombo(2);
    this.award(RIDES[kind].points, `STOLEN: ${RIDES[kind].name.toUpperCase()}`, o.x, o.d);
    this.emit('steal', { kind });
  }
  // Back to the own bike, through the air. What was stolen blows up.
  eject() {
    const p = this.p, kind = this.ride.kind;
    this.ride = { kind: this.own, ...RIDES[this.own], hp: Infinity, time: Infinity, stolen: false };
    this.emit('eject', { kind, x: p.x, d: p.d, v: p.v });
    Object.assign(p, { y: Math.max(p.y, 2), vy: 8, air: 0.001, flip: 0, over: 0, from: p.d, tilt: 0, hop: null });
    p.inv = Math.max(p.inv, 0.6);
    this.emit('boom', { x: p.x, d: p.d - 2, size: 1.3, v: p.v * 0.6, kind: 'ride' });
    this.blast(p.x, p.d, 6, 5, 'CHAIN REACTION');
  }
  // ---------- Bosses ----------
  nextBoss() { const all = Object.keys(BOSSES); this.addBoss(all[(this.bossFrom + this.bossN) % all.length]); }
  addBoss(kind) {
    const B = BOSSES[kind], hp = Math.round(B.hp * (1 + this.bossN * 0.35));
    this.boss = { id: this.nextId++, kind, ...B, hp, max: hp, x: 0, vx: 0, d: this.p.d + 130, v: this.p.v, act: 'idle', t: 2.6, n: 0, age: 0 };
    this.bossN++;
    this.emit('boss', { kind, name: B.name });
    this.giveGun(this.p.d + 80); this.gunT2 = 9;
  }
  stepBoss(w) {
    const p = this.p, b = this.boss;
    if (!b) { this.bossWait -= w; return; }
    b.age += w;
    if (this.p.gun === 'none' && (this.gunT2 -= w) <= 0) { this.gunT2 = 9; this.giveGun(this.p.d + 90); } // nobody has to kick a gunship
    const lured = this.traps.some((t) => !t.used && !b.air), sway = Math.sin(b.age * 0.7); // with a trap ahead it comes after the rider
    let rel = b.air ? 30 : 24, to = clamp(lured ? p.x * 0.9 + sway * 0.8 : p.x * 0.6 + sway * 3.4, -5.5, 5.5), grip = lured ? 2.4 : 1.6;
    b.t -= w;
    if (b.act === 'idle') {
      if (b.age > 42) b.act = 'leave';
      else if (b.t <= 0 && b.d - p.d < 45 && !lured) this.bossAct(b);
    } else if (b.act === 'barrels') {
      if (b.t <= 0) {
        this.mines.push({ id: this.nextId++, x: b.x + this.range(-1, 1), d: b.d - b.hl - 1.5, r: 0.9, barrel: true });
        this.emit('mine');
        b.t = 0.42;
        if (--b.left <= 0) this.rest(b);
      }
    } else if (b.act === 'tires') { // they come rolling back at you, bouncing from rail to rail
      if (b.t <= 0) {
        this.mines.push({ id: this.nextId++, x: clamp(b.x + this.range(-1.5, 1.5), -7, 7), d: b.d - b.hl - 1, r: 0.75, tyre: true, v: p.v * 0.42, vx: this.range(2, 4.5) * (this.rnd() < 0.5 ? -1 : 1) });
        this.emit('mine');
        b.t = 0.55;
        if (--b.left <= 0) this.rest(b);
      }
    } else if (b.act === 'sweep') { // the blade goes from side to side, close in front of you
      rel = 11; to = b.dir * 5.7; grip = 5;
      if (b.d - p.d > 15) b.t = Math.max(b.t, 1);
      else if (Math.abs(b.x - to) < 0.7 && b.t <= 0) { b.dir *= -1; b.t = 0.7; if (--b.left <= 0) this.rest(b); }
    } else if (b.act === 'stuck') { to = b.x; rel = 11; if (b.t <= 0) this.rest(b); }
    else if (b.act === 'warn') { to = b.x; if (b.t <= 0) { b.act = 'slam'; b.t = 1; } }
    else if (b.act === 'slam') { to = b.x; rel = -1; if (b.t <= 0) this.rest(b); }
    else if (b.act === 'missiles') {
      if (b.t <= 0) {
        this.strikes.push({ id: this.nextId++, kind: 'missile', from: { x: b.x, d: b.d, y: 6 }, x: p.x, d: p.d + p.v * 2, t: 2, T: 2, r: 2.6, locked: false });
        this.emit('missile');
        b.t = 0.75;
        if (--b.left <= 0) this.rest(b);
      }
    } else if (b.act === 'leave') { rel = 400; if (b.d - p.d > 170) { this.boss = null; this.bossWait = 40; this.emit('bossgone'); return; } }
    if (b.act === 'tires' || b.act === 'sweep' || b.act === 'barrels') b.busy = (b.busy || 0) + w; else b.busy = 0;
    if (b.busy > 9) { b.busy = 0; this.rest(b); }
    b.vx += (clamp((to - b.x) * grip, -6, 6) - b.vx) * Math.min(1, w * 4);
    b.x += b.vx * w;
    const gap = b.d - p.d, fast = b.act === 'slam' ? 34 : 13;
    b.v += clamp(p.v + clamp((rel - gap) * 1.6, -fast, fast) - b.v, -70 * w, 60 * w);
    b.d += b.v * w;
    // Nothing stops it
    if (b.air) return;
    for (const o of this.things) if (!o.dead && Math.abs(o.x - b.x) < o.hw + b.hw && Math.abs(o.d - b.d) < o.hl + b.hl) this.smash(o, '', true);
    for (const t of this.traffic) if (!t.wrecked && Math.abs(t.x - b.x) < t.hw + b.hw && Math.abs(t.d - b.d) < t.hl + b.hl) this.wreckTraffic(t, Math.sign(t.x - b.x || 1) * 9);
    if (p.y < (b.kind === 'mecha' ? 6 : 4) && this.touch(b)) {
      if (b.act !== 'stuck' && this.hit(30, 'boss', 1.7)) { p.v *= 0.7; p.vx = -Math.sign(b.x - p.x || 1) * 10; if (b.act === 'slam') this.rest(b); }
      this.wall(b, w);
    }
  }
  rest(b) { b.act = 'idle'; b.t = this.range(2.2, 3.4); }
  bossAct(b) {
    const p = this.p, act = b.plan[b.n++ % b.plan.length];
    const drop = (x, T, r, y) => this.strikes.push({ id: this.nextId++, kind: 'shell', from: { x: b.x, d: b.d, y }, x: clamp(x, -7.4, 7.4), d: p.d + p.v * T, t: T, T, r, locked: true });
    this.emit('bossact', { act });
    if (act === 'barrels') { b.act = act; b.left = 5; b.t = 0.3; }
    else if (act === 'tires') { b.act = act; b.left = 5; b.t = 0.3; }
    else if (act === 'sweep') { b.act = act; b.left = 3; b.t = 0.7; b.dir = p.x > 0 ? -1 : 1; }
    else if (act === 'missiles') { b.act = act; b.left = 2; b.t = 0.2; }
    else if (act === 'slam') { b.act = 'warn'; b.t = 0.95; }
    else {
      if (act === 'shells') for (let i = 0; i < 3; i++) drop(p.x + (i - 1) * 3.4, 1.4 + i * 0.3, 2.2, 3.4);
      else if (act === 'rubble') for (let i = 0; i < 5; i++) { const T = 1.4 + i * 0.22; this.strikes.push({ id: this.nextId++, kind: 'rock', from: { x: b.x, d: b.d, y: 3 }, x: clamp(i % 2 ? p.x : this.range(-7, 7), -7, 7), d: p.d + p.v * T, t: T, T, r: 1.7, locked: true }); }
      else if (act === 'rake') { // one long burst across the road, with a hole to slip through
        const s = this.rnd() < 0.5 ? -1 : 1, hole = clamp(p.x + this.pick([-2.6, 0, 2.6]), -6, 6);
        for (let i = 0; i < 12; i++) { const x = s * (-7.4 + i * 1.35), T = 1.15 + i * 0.07; if (Math.abs(x - hole) > 1.75) this.strikes.push({ id: this.nextId++, kind: 'bullet', x, d: p.d + p.v * T, t: T, T, r: 0.9, locked: true }); }
        this.emit('strafe');
      }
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
    this.bossWait = 55;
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
