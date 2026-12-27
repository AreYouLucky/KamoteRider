import { inCity, zoneAt, GROUND } from './lands.js';
// Everything that shoots, kicks, burns or gets blown up. Sim extends this; no drawing here.
const ROAD = 8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// gap = seconds between shots, dmg = damage of one bullet (a motorcycle cop has 2, a patrol car 4, a tank 14)
export const GUNS = {
  pistol: { name: 'Pistol', gap: 0.3, dmg: 1, ammo: Infinity },
  smg: { name: 'Machine gun', gap: 0.085, dmg: 0.7, ammo: 90 },
  bazooka: { name: 'Bazooka', gap: 0.75, ammo: 6 },
  rocket: { name: 'Homing rockets', gap: 0.42, ammo: 8 },
};
const DROPS = { smg: 4, bazooka: 3, rocket: 3, grenade: 3, freeze: 2, nuke: 1 };
export const DROP_TEXT = { smg: 'MACHINE GUN', bazooka: 'BAZOOKA', rocket: 'HOMING ROCKETS', grenade: '+3 GRENADES', freeze: 'TIME FREEZE', nuke: 'NUKE' };
const HP = { sedan: 2, taxi: 2, tricycle: 1, jeepney: 3, truck: 4, bus: 5 };

const FLIP = Math.PI * 2;

// On the left the rider only shoots beside and ahead: nothing further back than this
const LEFT_BACK = 1.5;

export class Arms {
  arm() {
    Object.assign(this.p, { gun: 'pistol', ammo: Infinity, grenades: 3, freezes: 0, nukes: 0, fireT: 0, kickT: 0, throwT: 0, aim: null, shotAge: 9, kickAge: 9, kickSide: 1 });
    Object.assign(this.stats, { bonks: 0, wrecked: 0 });
    this.peds = [];
    this.shots = []; // the rider's own rockets and grenades
    this.fires = [];
    this.wires = [];
    this.fuses = []; // chain reactions waiting to go off
    this.frozen = 0;
    this.wave = null; // the nuke's front: { d, r }
    this.dropT = 3;
    this.pedT = 0;
    this.wireT = 6;
    this.chopperT = 0;
    this.ramps = [];
    this.rampT = 7;
    this.zone = 'city';
    this.patches = []; // sand, ice and puddles on the road
    this.patchT = 0; this.logT = 6; this.rockT = 3;
    this.cargoT = 0;
    Object.assign(this.p, { y: 0, vy: 0, air: 0, flip: 0, flips: 0, over: 0, slick: 0, bog: 0, slow: 1, grip: 1 });
    Object.assign(this.stats, { jump: 0, flips: 0 });
  }

  stepArms(dt, w, input) {
    const p = this.p;
    p.fireT -= dt; p.kickT -= dt; p.throwT -= dt; p.shotAge += dt; p.kickAge += dt;
    if (p.fireT <= 0 && (input.fire || (input.auto && GUNS[p.gun].dmg && ['cop', 'boss', 'thing'].includes(this.target(45)?.type)))) this.shoot();
    if (p.aim && p.aim.x < p.x) p.aim.d = Math.max(p.aim.d, p.d - LEFT_BACK); // the arm does not trail behind either
    if (input.kick && p.kickT <= 0) this.kick();
    if (input.grenade && p.throwT <= 0 && p.grenades > 0) this.throwGrenade();
    if (input.freeze && p.freezes > 0 && !this.frozen) { p.freezes--; this.frozen = 5; this.emit('freeze'); }
    if (input.nuke && p.nukes > 0 && !this.wave) this.nuke();
    if (this.frozen && (this.frozen = Math.max(0, this.frozen - dt)) === 0) this.emit('thaw');
    this.stepJump(dt, input);
    this.stepShots(dt);
    this.stepWave(dt);
    for (const f of this.fuses) if ((f.t -= dt) <= 0) { f.done = true; this.blast(f.x, f.d, f.r, f.dmg, f.label); }
    this.fuses = this.fuses.filter((f) => !f.done);
    this.stepPeds(w);
    this.stepFires(w);
    this.stepWires();
    this.stepSupplies(dt, w);
  }

  // Ramps, flying and somersaults. In the air, faster (or Wheelie) spins the bike backwards.
  stepJump(dt, input) {
    const p = this.p;
    if (!p.air) {
      const r = this.ramps.find((q) => Math.abs(q.x - p.x) < q.hw + 0.35 && p.d > q.d - q.hl && p.d < q.d + q.hl + 1);
      if (r) {
        const f = (p.d - r.d + r.hl) / (r.hl * 2);
        if (f < 1) { p.y = r.h * f; p.tilt = 0.32; return; }
        Object.assign(p, { air: 0.001, y: r.h, vy: (6.5 + p.v * 0.13) * this.ride.jump, flip: 0, over: 0, from: p.d });
        p.v += 5;
        this.emit('jump');
      } else { p.y = 0; p.tilt = 0; }
      return;
    }
    p.air += dt;
    p.vy -= 13 * dt;
    p.y += p.vy * dt;
    p.tilt = clamp(p.vy * 0.035, -0.3, 0.35);
    const turning = p.flip % FLIP;
    if (input.y > 0) p.flip += dt * 7.2;
    else if (turning > 0.05) { // let go: finish the last bit, or fall back
      const k = dt * 5;
      p.flip = turning > Math.PI * 1.35 ? Math.min(p.flip - turning + FLIP, p.flip + k) : Math.max(p.flip - turning, p.flip - k);
    }
    if (p.y > 0) return;
    const off = p.flip % FLIP, bad = Math.min(off, FLIP - off) > 1.15, n = Math.floor((p.flip + 1.15) / FLIP), far = p.d - p.from;
    this.stats.jump = Math.max(this.stats.jump, far);
    this.stats.flips += bad ? 0 : n;
    this.emit('land', { bad });
    if (bad) { this.hit(20, 'bad landing', 1.5); p.v *= 0.6; }
    else {
      this.addCombo(1 + n * 2);
      this.award(Math.round(far) * 5 + n * 600, n > 1 ? `${n} BACKFLIPS` : n ? 'BACKFLIP' : `${Math.round(far)} M JUMP`, p.x, p.d + 6);
      p.nitro = Math.min(1, p.nitro + 0.2 + n * 0.2);
    }
    Object.assign(p, { y: 0, vy: 0, air: 0, flip: 0, tilt: 0 });
  }

  // The nearest thing worth shooting. Police and mobs first, then tanks and the chopper, then whoever is in the way.
  target(range = 75) {
    const p = this.p;
    let best = null, low = Infinity;
    const offer = (type, o, cost, y = 0.9) => { if (cost < low && !(o.x < p.x && o.d < p.d - LEFT_BACK)) { low = cost; best = { type, o, y }; } };
    for (const c of this.cops) {
      const rel = c.d - p.d;
      if (!c.dead && rel > -15 && rel < range) offer('cop', c, Math.abs(rel) * (rel < 0 ? 1.5 : 1) + Math.abs(c.x - p.x) - (c.state === 'ram' || c.state === 'windup' ? 14 : 0));
    }
    for (const k of this.tanks) { const rel = k.d - p.d; if (!k.dead && rel > 2 && rel < 130) offer('tank', k, rel * 0.4 + 12, 1.6); }
    if (this.chopper && !this.chopper.fall) offer('chopper', this.chopper, 34, this.chopper.y);
    if (this.boss) offer('boss', this.boss, Math.abs(this.boss.d - p.d) * 0.4 + 4, this.boss.y);
    for (const o of this.things) { const rel = o.d - p.d; if (!o.dead && o.kind !== 'cone' && o.kind !== 'chicken' && rel > 3 && rel < range && Math.abs(o.x - p.x) < o.hw + 0.9) offer('thing', o, rel * 0.7 + 14, 0.8); }
    for (const t of this.traffic) { const rel = t.d - p.d; if (!t.wrecked && t.kind !== 'carabao' && rel > 3 && rel < range && Math.abs(t.x - p.x) < t.hw + 1.3) offer('traffic', t, rel + 26); }
    for (const q of this.peds) { const rel = q.d - p.d; if (!q.dead && rel > 2 && rel < (q.angry ? 70 : 45) && Math.abs(q.x - p.x) < 3) offer('ped', q, rel * (q.angry ? 0.6 : 1) + (q.angry ? 12 : 30)); }
    return best;
  }

  shoot() {
    const p = this.p, gun = p.gun, g = GUNS[gun], t = this.target(gun === 'pistol' ? 60 : 85);
    p.fireT = g.gap;
    p.shotAge = 0;
    p.aim = t ? { x: t.o.x, d: t.o.d, y: t.y } : { x: p.x, d: p.d + 60, y: 1 };
    p.aimAt = t ? t.o : null;
    this.panic(p.x, p.d, 45);
    if (g.dmg) {
      this.emit('shot', { gun, ...p.aim, hit: !!t });
      if (t) this.hurt(t.type, t.o, g.dmg, 'SHOT DOWN');
    } else {
      const back = p.aim.d < p.d ? -1 : 1, vd = p.v + 78 * back, eta = Math.max(0.05, Math.abs(p.aim.d - p.d) / 78);
      const lead = t && t.o.vx ? t.o.vx * eta : 0;
      this.shots.push({ id: this.nextId++, kind: gun, x: p.x, d: p.d + back * 1.5, y: gun === p.gun ? 1.2 + p.y : 2, vx: clamp((p.aim.x + lead - p.x) / eta, -40, 40), vd, vy: 0, t: 1.9, target: gun === 'rocket' || t?.type === 'chopper' || t?.type === 'boss' ? t : null });
      this.emit('launch', { gun });
    }
    if (gun === p.gun && (p.ammo -= 1) <= 0) { p.gun = 'pistol'; p.ammo = Infinity; this.emit('empty'); }
  }

  throwGrenade() {
    const p = this.p, t = this.target(42), T = 0.8;
    p.grenades--;
    p.throwT = 0.45;
    p.shotAge = 0;
    const o = t && t.type !== 'chopper' && t.o.d - p.d < 42 ? t.o : null;
    const to = o ? { x: o.x, d: o.d + (o.v || 0) * (this.frozen ? 0 : T) } : { x: p.x, d: p.d + p.v * T + 24 };
    p.aim = { ...to, y: 1 };
    p.aimAt = null;
    this.shots.push({ id: this.nextId++, kind: 'grenade', from: { x: p.x, d: p.d }, to, x: p.x, d: p.d, y: 1.3, t: T, T });
    this.emit('throw');
  }

  kick() {
    const p = this.p;
    p.kickT = 0.42 - this.up.feet * 0.04;
    p.kickAge = 0;
    let best = null, low = 9, type = '';
    const look = (kind, o, hw, hl, bias) => {
      const dx = Math.abs(o.x - p.x) - hw - this.wide, dd = Math.abs(o.d - p.d) - hl;
      if (dx < 1.9 + this.up.feet * 0.55 && dd < 1.5 + this.up.feet * 0.3 && Math.max(0, dx) + Math.max(0, dd) + bias < low) { low = Math.max(0, dx) + Math.max(0, dd) + bias; best = o; type = kind; }
    };
    for (const c of this.cops) if (!c.dead) look('cop', c, c.hw, c.hl, 0);
    if (this.boss) look('boss', this.boss, this.boss.hw, this.boss.hl, 1);
    for (const t of this.traffic) if (!t.wrecked) look('traffic', t, t.hw, t.hl, 2);
    for (const o of this.things) if (!o.dead) look('thing', o, o.hw, o.hl, 3);
    for (const q of this.peds) if (!q.dead) look('ped', q, 0.3, 0.6, 4);
    const side = (p.kickSide = best ? Math.sign(best.x - p.x) || 1 : p.vx < -1 ? -1 : 1);
    this.emit('kick', { side, hit: !!best, x: best?.x, d: best?.d });
    if (type === 'boss') { this.award(200, 'KICKED THE BOSS', best.x, best.d); this.hurt('boss', best, 4, 'KICKED OUT'); }
    else if (type === 'cop') {
      this.stats.kicked++;
      if (best.bike) this.killCop(best, 'KICKED OUT');
      else {
        best.vx = side * 15;
        best.x += side * 0.6;
        this.retreat(best);
        this.addCombo();
        this.award(150, 'BIG KICK', best.x, best.d);
        this.hurt('cop', best, 2, 'KICKED OUT');
      }
    } else if (type === 'traffic') {
      this.wreckTraffic(best, side * 10);
      this.award(120, `KICKED A ${best.kind.toUpperCase()}`, best.x, best.d);
      this.addCombo();
    } else if (type === 'thing') { if (best.kind === 'copcar') this.hurt('thing', best, 3, best.label); else this.smash(best); this.addCombo(); }
    else if (type === 'ped') this.launchPed(best, side * 9, p.v + 4, 7, 'KICK');
  }

  hurt(type, o, dmg, label) {
    if (o.dead || o.wrecked || o.fall) return;
    if (type === 'thing') { if ((o.hp -= dmg) <= 0) { this.smash(o); this.addCombo(); } return; }
    if (type === 'ped') { this.launchPed(o, Math.sign(o.x - this.p.x) * 3, 9, 5, 'HIT'); return; }
    o.hp = (o.hp ?? { cop: 4, tank: 14, chopper: 13, traffic: HP[o.kind] || 1 }[type]) - dmg;
    if (o.hp > 0) return;
    if (type === 'cop') this.killCop(o, label);
    else if (type === 'boss') this.killBoss();
    else if (type === 'tank') this.killTank(o);
    else if (type === 'chopper') this.dropChopper();
    else this.blowTraffic(o, Math.sign(o.x - this.p.x || 1) * 4);
  }

  killTank(k) {
    if (k.dead) return;
    k.dead = true;
    this.stats.takedowns++;
    this.stats.tanks++;
    this.anger(0.8);
    this.addCombo(3);
    this.emit('boom', { x: k.x, d: k.d, size: 2, v: 0, kind: 'tank', id: k.id });
    this.award(2000, 'TANK DESTROYED', k.x, k.d);
    this.fuse(k.x, k.d, 6, 4);
  }

  // Every now and then the chopper flies ahead with a tank on its cable and lets go
  carry(dt) {
    const c = this.chopper, p = this.p;
    if (!c.cargo) {
      if (this.stage > 3 && (this.cargoT -= dt) <= 0) { c.cargo = 0.001; this.cargoT = this.range(18, 26); this.emit('cargo'); }
      return 30;
    }
    c.cargo += dt;
    if (c.cargo > 4.2 && c.d - p.d > 84) {
      c.cargo = 0;
      this.tanks.push({ id: this.nextId++, x: clamp(c.x, -4, 4), d: c.d, y: c.y - 5.5, vy: 0, v: 14, hw: 1.75, hl: 3.4, fireT: 1.4, aim: 0 });
    }
    return 100;
  }

  dropChopper() {
    this.chopper.fall = 0.001;
    this.anger(0.8);
    this.stats.takedowns++;
    this.addCombo(4);
    this.emit('boom', { x: this.chopper.x, d: this.chopper.d, y: this.chopper.y, size: 1.2, v: this.p.v, kind: 'chopper' });
    this.award(3000, 'CHOPPER DOWN', this.chopper.x, this.chopper.d);
  }

  blowTraffic(t, vx) {
    if (t.wrecked) return;
    this.wreckTraffic(t, vx);
    if (t.kind === 'carabao') { t.v += 8; return; } // too tough to blow up: it only flies
    this.anger(0.1);
    t.fly = 3 + this.rnd() * 3;
    t.burn = true;
    this.stats.wrecked++;
    this.emit('boom', { x: t.x, d: t.d, size: 1.1, v: t.v, kind: 'traffic' });
    this.award(150, 'BOOM', t.x, t.d);
    this.fuse(t.x, t.d, 4.5, 2);
  }

  fuse(x, d, r, dmg) { if (this.fuses.length < 20) this.fuses.push({ x, d, r, dmg, t: 0.13, label: 'CHAIN REACTION' }); }

  // An explosion of the rider's making. It never hurts the rider.
  blast(x, d, r, dmg, label) {
    const reach = (o, extra = 0) => Math.hypot(o.x - x, Math.max(0, Math.abs(o.d - d) - (o.hl || 0))) < r + extra;
    for (const c of this.cops) if (!c.dead && reach(c, 0.4)) { c.vx += Math.sign(c.x - x || 1) * 9; this.hurt('cop', c, dmg, label); }
    for (const t of this.traffic) if (!t.wrecked && reach(t, 0.4)) this.hurt('traffic', t, dmg, label);
    for (const k of this.tanks) if (!k.dead && reach(k, 0.5)) this.hurt('tank', k, dmg, label);
    if (this.boss && reach(this.boss, 0.8)) this.hurt('boss', this.boss, Math.min(dmg, 9), label);
    for (const o of this.things) if (!o.dead && reach(o)) this.hurt('thing', o, dmg, label);
    for (const m of this.mines) if (reach(m)) { m.dead = true; this.emit('boom', { x: m.x, d: m.d, size: 0.7, v: 0, kind: 'mine' }); }
    for (const k of this.wires) if (!k.dead && Math.abs(k.d - d) < r + 1 && Math.abs(k.x - x) < r + k.hw) { k.dead = true; this.award(100, 'WIRE CUT', k.x, k.d); }
    this.toss(x, d, r + 1);
  }

  // People near a blast fly, people further away run
  toss(x, d, r) {
    for (const q of this.peds) {
      if (q.dead) continue;
      const dx = q.x - x, dd = q.d - d, far = Math.hypot(dx, dd);
      if (far < r) this.launchPed(q, dx / (far + 0.3) * 8, dd / (far + 0.3) * 8, 9 + this.rnd() * 4, 'BLASTED');
    }
    this.panic(x, d, 40);
  }

  panic(x, d, r) { for (const q of this.peds) if (!q.dead && !q.run && Math.abs(q.d - d) < r) { q.run = true; q.vx = Math.sign(q.x || 1) * (1 + this.rnd()); q.v = (this.rnd() < 0.5 ? -1 : 1) * (3 + this.rnd() * 2); } }

  nuke() {
    const p = this.p;
    p.nukes--;
    this.wave = { d: p.d + 90, r: 0 };
    this.slow = 1;
    this.strikes = [];
    this.fires = [];
    this.emit('nuke', { x: 0, d: p.d + 90 });
  }

  stepWave(dt) {
    const w = this.wave;
    if (!w) return;
    w.r += dt * 120;
    const in_ = (o) => Math.abs(o.d - w.d) < w.r;
    this.cut = 0.4; // many targets at once, so each one pays less
    for (const c of this.cops) if (in_(c)) this.killCop(c, 'NUKED');
    for (const k of this.tanks) if (in_(k)) this.killTank(k);
    if (this.chopper && !this.chopper.fall && in_(this.chopper)) this.dropChopper();
    if (this.boss && !w.boss && in_(this.boss)) { w.boss = true; this.hurt('boss', this.boss, 16, 'NUKED'); }
    for (const t of this.traffic) if (!t.wrecked && in_(t)) this.blowTraffic(t, Math.sign(t.x || 1) * (6 + this.rnd() * 8));
    for (const q of this.peds) if (!q.dead && in_(q)) this.launchPed(q, Math.sign(q.x) * 8, 12, 12, 'NUKED');
    for (const k of this.wires) if (in_(k)) k.dead = true;
    for (const o of this.things) if (!o.dead && in_(o)) this.smash(o);
    this.mines = this.mines.filter((m) => !in_(m));
    this.cut = 1;
    if (w.r > 260) this.wave = null;
  }

  stepShots(dt) {
    const p = this.p;
    for (const s of this.shots) {
      s.t -= dt;
      if (s.kind === 'grenade') {
        const f = 1 - Math.max(0, s.t) / s.T;
        s.x = s.from.x + (s.to.x - s.from.x) * f;
        s.d = s.from.d + (s.to.d - s.from.d) * f;
        s.y = 1.3 * (1 - f) + 0.2 + Math.sin(f * Math.PI) * 3.4;
        if (s.t <= 0) this.goOff(s, 5, 9, 'GRENADED');
        continue;
      }
      let o = s.target?.o;
      if (s.kind === 'rocket' && (!o || o.dead || o.wrecked || o.fall)) { s.target = this.target(110); o = s.target?.o; }
      if (o && !o.dead && !o.wrecked && !o.fall) {
        // Homing: bend towards the target, harder the longer it flies
        const dx = o.x - s.x, dd = o.d - s.d, dy = s.target.y - s.y, far = Math.hypot(dx, dd, dy) || 1, k = Math.min(1, dt * 9), speed = 82;
        const base = this.frozen ? 0 : (o.v ?? p.v);
        s.vx += (dx / far * speed - s.vx) * k;
        s.vd += (dd / far * speed + base - s.vd) * k;
        s.vy += (dy / far * speed - s.vy) * k;
        if (far < 2.6) { this.goOff(s, 4, 8, 'ROCKET HIT'); continue; }
      }
      s.x += s.vx * dt; s.d += s.vd * dt; s.y = Math.max(0.4, s.y + s.vy * dt);
      const near = (q, e = 0) => !q.dead && !q.wrecked && Math.abs(q.x - s.x) < (q.hw || 0.3) + 0.5 && Math.abs(q.d - s.d) < (q.hl || 0.4) + 1 + e;
      const big = s.kind === 'bazooka';
      if (s.t <= 0 || Math.abs(s.x) > 13 || (this.boss && near(this.boss) && s.y < 7) || (s.y < 4 && (this.cops.some((q) => near(q)) || this.traffic.some((q) => near(q)) || this.tanks.some((q) => near(q)) || this.things.some((q) => q.kind !== 'cone' && q.kind !== 'chicken' && near(q)) || this.wires.some((q) => near(q)))))
        this.goOff(s, big ? 6 : 4, big ? 15 : 8, big ? 'BAZOOKA' : 'ROCKET HIT');
    }
    this.shots = this.shots.filter((s) => !s.done);
  }

  goOff(s, r, dmg, label) {
    s.done = true;
    this.emit('boom', { x: s.x, d: s.d, y: s.y, size: r / 3.4, v: 0, kind: s.kind });
    if (s.target?.type === 'chopper' && this.chopper && Math.hypot(this.chopper.x - s.x, this.chopper.d - s.d) < 6) this.hurt('chopper', this.chopper, dmg, label);
    this.blast(s.x, s.d, r, dmg, label);
  }

  launchPed(q, vx, vd, vy, label) {
    if (q.dead) return;
    Object.assign(q, { dead: true, age: 0, y: q.y || 0.2, vx, vd, vy, spin: (this.rnd() < 0.5 ? -1 : 1) * (5 + this.rnd() * 6) });
    this.stats.bonks++;
    this.anger(0.07);
    this.addCombo();
    this.emit('bonk', { x: q.x, d: q.d });
    this.award(60, label, q.x, q.d);
  }

  stepPeds(dt) {
    const p = this.p;
    for (const q of this.peds) {
      if (q.dead) {
        q.age += dt;
        q.vy -= 17 * dt;
        q.x += q.vx * dt; q.d += q.vd * dt; q.y += q.vy * dt;
        if (q.y < 0.25 && q.vy < 0) { q.y = 0.25; q.vy *= -0.35; q.vx *= 0.6; q.vd *= 0.5; q.spin *= 0.4; }
        continue;
      }
      q.walk += Math.hypot(q.v, q.vx) * dt;
      q.d += q.v * dt;
      q.x += q.vx * dt;
      if (Math.abs(q.x) > 12.2) { q.x = Math.sign(q.x) * 12.2; q.vx = 0; }
      if (p.y < 1.1 && Math.abs(q.d - p.d) < 0.5 + this.ride.hl && Math.abs(q.x - p.x) < 0.48 + this.ride.hw) { this.launchPed(q, p.vx * 0.6 + (this.rnd() - 0.5) * 5, p.v * 1.12 + 3, 8 + this.rnd() * 4, 'BONK'); p.v *= 0.96; continue; }
      if (Math.abs(q.x) > ROAD + 0.4) continue;
      for (const c of [...this.cops, ...this.traffic]) if (!c.dead && !c.wrecked && Math.abs(c.x - q.x) < c.hw + 0.3 && Math.abs(c.d - q.d) < c.hl + 0.3) { q.dead = true; Object.assign(q, { age: 0, y: 0.3, vx: (this.rnd() - 0.5) * 6, vd: (c.v || 0) * 1.1, vy: 9, spin: 8 }); this.emit('bonk', { x: q.x, d: q.d }); break; }
    }
    this.peds = this.peds.filter((q) => q.d - p.d > -12 && q.d - p.d < 190 && !(q.dead && q.age > 4));
  }

  addPed(x, d, vx, v) { this.peds.push({ id: this.nextId++, x, d, y: Math.abs(x) > ROAD ? 0.22 : 0, vx, v, walk: this.rnd() * 6, look: Math.floor(this.rnd() * 6) }); }

  // Burning petrol on the road
  stepFires(dt) {
    const p = this.p;
    for (const f of this.fires) {
      f.t -= dt;
      const on = (o, e) => Math.hypot(o.x - f.x, Math.max(0, Math.abs(o.d - f.d) - (o.hl || 0) * 0.5)) < f.r + e;
      if (p.y < 1 && on(p, 0)) this.hit(9, 'fire', 0.8);
      for (const c of this.cops) if (c.bike && !c.dead && on(c, 0)) this.killCop(c, 'COOKED');
      for (const q of this.peds) if (!q.dead && !q.run && !q.angry && on(q, 3)) this.panic(q.x, q.d, 4);
    }
    this.fires = this.fires.filter((f) => f.t > 0 && f.d > p.d - 25);
  }

  stepWires() {
    const p = this.p;
    for (const k of this.wires) {
      const on = (o, hw, hl) => Math.abs(o.x - k.x) < k.hw + hw && Math.abs(o.d - k.d) < hl + 0.35;
      if (p.y < 1.1 && on(p, 0.15 + this.wide, 0.9)) { if (this.hit(18, k.log ? 'a fallen tree' : 'barbed wire', 1.5)) p.v *= 0.45; else { p.v *= 0.8; this.bump(k.x, k.d, 0.6); } k.dead = true; }
      for (const c of this.cops) if (!c.dead && on(c, c.hw - 0.3, c.hl)) { this.killCop(c, k.log ? 'HIT A TREE' : 'TANGLED IN WIRE'); k.dead = true; }
      for (const t of this.traffic) if (!t.wrecked && on(t, t.hw - 0.3, t.hl)) this.wreckTraffic(t, Math.sign(t.x - k.x || 1) * 5);
    }
    this.wires = this.wires.filter((k) => !k.dead && k.d > p.d - 15);
  }

  // The ground under the wheels. Off-road bikes hardly notice it.
  stepGround(dt) {
    const p = this.p, g = GROUND[this.zone] || {}, soft = 1 - this.ride.off;
    p.slick = Math.max(0, p.slick - dt); p.bog = Math.max(0, p.bog - dt); p.flat = Math.max(0, (p.flat || 0) - dt);
    for (const k of this.patches) {
      const on = (o, hw) => Math.abs(o.x - k.x) < k.hw + hw && Math.abs(o.d - k.d) < k.hl + 0.4;
      if (p.y < 0.3 && on(p, 0)) {
        if (!k.felt) { k.felt = true; this.emit('patch', { kind: k.kind, x: p.x, d: p.d }); }
        if (k.kind === 'ice' || k.kind === 'oil') p.slick = 0.7; else p.bog = 0.18;
      }
      if (k.kind === 'ice' || k.kind === 'oil') for (const c of this.cops) if (!c.dead && c.iced !== k.id && on(c, 0)) { c.iced = k.id; if (this.rnd() < 0.3) this.killCop(c, k.kind === 'oil' ? 'SLIPPED ON OIL' : 'SLIPPED ON ICE'); }
    }
    this.patches = this.patches.filter((k) => k.d > p.d - 15);
    p.slow = (1 - (1 - (g.slow ?? 1)) * soft) * (p.bog ? 1 - 0.3 * soft : 1) * (p.flat ? 0.78 : 1);
    p.grip = (1 - (1 - (g.grip ?? 1)) * soft) * (p.slick ? 1 - 0.75 * soft : 1) * (p.flat ? 0.75 : 1);
  }
  stepHazards(w) {
    const p = this.p, d = p.d + 200, g = GROUND[zoneAt(d)];
    if (g?.patch && (this.patchT -= w) <= 0) {
      this.patchT = this.range(...g.every);
      this.patches.push({ id: this.nextId++, kind: g.patch, x: this.pick([-6, -2, 2, 2, 6, 6]) + this.range(-0.6, 0.6), d, hw: this.range(1, 1.7), hl: this.range(2.2, 4) });
    }
    if (g?.log && (this.logT -= w) <= 0) {
      if (this.road.tight(d) || this.road.tight(d - 25) || this.ramps.some((q) => Math.abs(q.d - d) < 30) || this.things.some((q) => Math.abs(q.d - d) < 45) || this.wires.some((q) => Math.abs(q.d - d) < 40)) this.logT = 0.4;
      else { this.logT = this.range(6, 10); this.wires.push({ id: this.nextId++, log: true, x: this.pick([-5.4, 5.4, 5.4]), d, hw: 2.7, hl: 0.5 }); }
    }
    if (GROUND[this.zone]?.fall && (this.rockT -= w) <= 0) { // from the top of the wall, onto where the rider will be
      this.rockT = this.range(3.2, 5.4) * (this.stage > 3 ? 0.8 : 1);
      const T = 1.55, x = clamp(p.x + this.range(-2, 2), -7, 7);
      this.strikes.push({ id: this.nextId++, kind: 'rock', from: { x: (x < 0 ? -1 : 1) * 13, d: p.d + p.v * T + 6, y: 15 }, x, d: p.d + p.v * T, t: T, T, r: 1.9, locked: true });
      this.emit('rockfall');
    }
  }

  // Where new people, weapons, wire and mobs come from
  stepSupplies(dt, w) {
    this.stepHazards(w);
    const p = this.p, clear = (d) => Math.abs(d - this.lightAt) > 18 && !this.things.some((o) => o.kind !== 'chicken' && Math.abs(o.d - d) < 45) && !this.road.tight(d) && !this.road.tight(d - 25) && !this.road.tight(d + 40);
    if ((this.pedT -= dt) <= 0 && this.peds.length < 26) {
      const d = p.d + 150 + this.rnd() * 25, city = inCity(d);
      this.pedT = city ? this.range(0.25, 0.7) : this.range(1.6, 3.2);
      const side = this.rnd() < 0.5 ? -1 : 1, group = city ? 1 + Math.floor(this.rnd() * 3) : 1;
      if (this.rnd() < 0.3) this.addPed(side * 9.2, d - 55, -side * this.range(1.5, 2.6), 0); // crossing the road without looking
      else for (let i = 0; i < group; i++) this.addPed(side * this.range(9.1, 11.4), d + i * 1.4, 0, (this.rnd() < 0.5 ? -1 : 1) * this.range(0.8, 1.5));
    }
    if ((this.dropT -= dt) <= 0) {
      this.dropT = this.range(6.5, 9.5);
      const list = Object.entries(DROPS).filter(([k]) => k !== 'nuke' || this.stage > 2);
      let n = this.rnd() * list.reduce((s, [, v]) => s + v, 0), item = list[0][0];
      for (const [k, v] of list) if ((n -= v) < 0) { item = k; break; }
      this.pickups.push({ id: this.nextId++, kind: 'crate', item, x: this.pick([-4, 0, 4, 2, 6]), d: p.d + 150 });
    }
    // A new land begins
    const zone = zoneAt(p.d);
    if (zone !== this.zone) {
      // At the end of a map its boss may be waiting
      if (this.zone !== 'city' && this.stage > 1 && !this.boss && this.bossWait <= 0) this.nextBoss();
      this.zone = zone;
      this.emit('zone', { zone });
      if (zone === 'base') { // the army's secrets lie around, and the army is at home
        ['bazooka', 'freeze', 'nuke', 'rocket', 'smg'].forEach((item, i) => this.pickups.push({ id: this.nextId++, kind: 'crate', item, x: [-4, 4, 0, 4, -4][i], d: p.d + 70 + i * 55 }));
        this.baseT = 2;
      }
    }
    if (zone === 'base' && this.stage && (this.baseT -= w) <= 0) { this.baseT = 5; if (this.tanks.length < 2) this.addTank(); }
    if ((this.rampT -= dt) <= 0) {
      const d = p.d + 220;
      if (!clear(d) || this.wires.some((k) => Math.abs(k.d - d) < 45)) this.rampT = 0.4;
      else { this.rampT = this.range(9, 15); this.ramps.push({ id: this.nextId++, x: this.pick([-4, 4, 4, 0]), d, hw: 1.25, hl: 3.4, h: 1.7 }); }
    }
    this.ramps = this.ramps.filter((q) => q.d > p.d - 15);
    if (this.stage > 2 && (this.wireT -= w) <= 0) {
      const d = p.d + 210;
      if (!clear(d)) this.wireT = 0.5;
      else { this.wireT = this.range(8, 14); this.wires.push({ id: this.nextId++, x: this.pick([-5.4, 0, 5.4, 3.4]), d, hw: 2.4, hl: 0.4 }); }
    }
    if (!this.chopper && this.chopperT > 0 && (this.chopperT -= w) <= 0) this.newChopper();
  }

  take(item) {
    const p = this.p;
    if (GUNS[item]) { p.ammo = (p.gun === item ? p.ammo : 0) + GUNS[item].ammo; p.gun = item; }
    else if (item === 'grenade') p.grenades += 3;
    else if (item === 'freeze') p.freezes++;
    else p.nukes++;
  }
}
