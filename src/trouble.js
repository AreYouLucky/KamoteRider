// Everything that gets in the way: roadblocks, spike strips, a rival gang, an angry jeepney, riots, road works, lost cargo,
// chickens, oil and a twister. Also Kamote mode, the reward for riding well. Rules only, no drawing.
import { Weak } from './weak.js';
import { inCity, zoneAt } from './lands.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LANES = [-6, -2, 2, 6];

// Things that stand or lie on the road. dmg = what running into it costs, hp = shots it takes, stop = traffic waits behind it
export const THINGS = {
  copcar: { hw: 1.75, hl: 1, dmg: 24, hp: 5, stop: true, points: 400, label: 'ROADBLOCK OPENED' }, // a patrol car across the lane
  barrier: { hw: 1.3, hl: 0.3, dmg: 7, hp: 1, stop: true, points: 60, label: 'SMASHED' },
  box: { hw: 0.55, hl: 0.55, dmg: 9, hp: 1, points: 60, label: 'SMASHED' },
  cone: { hw: 0.22, hl: 0.22, dmg: 0, hp: 1, points: 20, label: 'STRIKE' },
  tyres: { hw: 1.1, hl: 0.7, dmg: 12, hp: 2, stop: true, points: 100, label: 'SMASHED' },
  chicken: { hw: 0.2, hl: 0.25, dmg: 0, hp: 1, points: 40, label: 'MANOK!' },
};
// One of these at a time, never while a boss is around. from = the wave it can start in
const EVENTS = { works: 1, rage: 2, roadblock: 3, gang: 2, riot: 3, mob: 3, twister: 2, swat: 4 };
export const MAD = 7; // seconds of Kamote mode

export class Trouble extends Weak {
  trouble() {
    this.things = [];
    this.twister = null;
    this.eventT = 14;
    this.bag = [];
    this.chickT = 9; this.oilT = 8; this.spillT = 10;
    this.rage = 0; // fills up while riding well
    this.p.mad = 0;
    this.bossFrom = Math.floor(this.rnd() * 5); // a different boss first on every ride
    Object.assign(this.stats, { blocks: 0, mad: 0, smashed: 0, rivals: 0 });
  }
  // ---------- Kamote mode ----------
  feed(n) { if (this.p.mad <= 0 && this.stage) this.rage = Math.min(1, this.rage + n * 0.036); }
  stepMad(dt) {
    const p = this.p;
    if (p.mad > 0) {
      if ((p.mad -= dt) <= 0) { p.mad = 0; p.inv = Math.max(p.inv, 1); this.emit('madover'); }
      return;
    }
    if (this.rage < 1) { this.rage = Math.max(0, this.rage - dt * 0.006); return; } // full: it waits for the right moment
    if (p.hop || this.ride.stolen) return;
    this.rage = 0; p.mad = MAD; p.armor = Math.min(100, p.armor + 25);
    this.stats.mad++;
    this.emit('mad');
  }

  put(kind, x, d, more) { const o = { id: this.nextId++, kind, x, d, v: 0, vx: 0, y: 0, ...THINGS[kind], ...more }; this.things.push(o); return o; }
  // Is there room for something this long at d?
  room(d, span, lanes = LANES) {
    return Math.abs(d - this.lightAt) > 60 && !this.road.tight(d) && !this.road.tight(d - 30) && !this.road.tight(d + span)
      && !this.things.some((o) => Math.abs(o.d - d) < 60) && !this.ramps.some((o) => o.d > d - 45 && o.d < d + span + 12) && !this.wires.some((o) => o.d > d - 30 && o.d < d + span + 12)
      && !this.tanks.some((o) => Math.abs(o.d - d) < 50) && !this.traffic.some((t) => t.d > d - t.hl - 5 && t.d < d + span + t.hl + 5 && lanes.some((x) => Math.abs(t.x - x) < 2.4));
  }

  stepTrouble(dt, w) {
    this.stepMad(dt);
    this.stepThings(w);
    this.stepTwister(w);
    this.stepSmall(w);
    if (!this.stage || this.asking || this.boss || (!this.leg && this.calm > 0) || ['blocks', 'ramps', 'rival', 'swarm', 'blitz'].includes(this.leg) || (this.eventT -= w) > 0) return;
    if (!this.bag.length) {
      this.bag = Object.keys(EVENTS).filter((k) => EVENTS[k] <= this.stage && k !== this.lastEvent);
      if (!this.bag.length) this.bag = ['works']; // at first there is nothing else
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
    }
    const kind = this.bag[0];
    if (!this[`start_${kind}`]()) { this.eventT = 0.4; this.bag.push(this.bag.shift()); return; }
    this.bag.shift();
    this.lastEvent = kind;
    this.eventT = this.range(13, 19) / (1 + this.hard * 0.6 + Math.max(0, this.stars - 2) * 0.08);
    this.emit('trouble', { kind });
  }

  // ---------- The big events. Each returns false when there is no room for it now ----------
  // Police cars across the road. One lane is open, or there are only planks in it and a ramp in front of a car.
  start_roadblock() {
    const p = this.p, d = p.d + 235, gap = this.pick([1, 2, 2, 3]), jump = this.rnd() < 0.4;
    if (!this.room(d, 8, LANES.filter((_, i) => i !== gap))) return false;
    LANES.forEach((x, i) => { if (i !== gap) this.put('copcar', x, d + (i % 2) * 1.6, { block: true }); });
    if (jump) {
      this.put('barrier', LANES[gap], d + 0.5, { block: true });
      const at = clamp(gap + (gap > 1 ? -1 : 1), 0, 3);
      this.ramps.push({ id: this.nextId++, x: LANES[at], d: d - 17, hw: 1.25, hl: 3.4, h: 1.7 });
    }
    this.blockAt = d;
    return true;
  }
  // Tyres on fire, and people who had enough of you
  start_riot() {
    const p = this.p, d = p.d + 215, i = this.pick([0, 1, 2]), lanes = [LANES[i], LANES[i + 1]];
    if (!this.room(d, 8, lanes)) return false;
    for (const x of lanes) this.put('tyres', x, d, { burning: true });
    for (let k = 0; k < 7; k++) {
      this.addPed(lanes[k % 2] + this.range(-1.8, 1.8), d + this.range(2, 6), 0, 0);
      Object.assign(this.peds.at(-1), { angry: true, throwT: this.range(0.2, 2.2) });
    }
    return true;
  }
  start_works() {
    const p = this.p, d = p.d + 225, s = this.rnd() < 0.65 ? 1 : -1;
    if (!this.room(d, 44, [6 * s])) return false;
    this.put('barrier', 6 * s, d, { sign: true });
    for (let i = 0; i < 7; i++) this.put('cone', (4 + (i ? 0 : 0.6)) * s, d + 3 + i * 6);
    this.put('barrier', 6 * s, d + 42);
    this.patches.push({ id: this.nextId++, kind: 'puddle', x: 6 * s, d: d + 20, hw: 1.6, hl: 9 });
    this.pickups.push({ id: this.nextId++, kind: 'wrench', x: 6 * s, d: d + 34 }); // worth going in for
    return true;
  }
  start_mob() { if (this.cops.some((c) => c.kind === 'mob')) return false; this.addCop('mob'); this.emit('mob'); return true; }
  start_swat() { if (this.cops.some((c) => c.kind === 'swat')) return false; this.addCop('swat'); return true; }
  start_rage() { if (this.cops.some((c) => c.kind === 'rage')) return false; this.addCop('rage'); return true; }
  start_gang() {
    if (this.cops.some((c) => c.kind === 'rival')) return false;
    for (let i = 0; i < 3; i++) { this.addCop('rival'); const c = this.cops.at(-1); c.ride = ['naked', 'super', 'dirt'][i]; c.d -= i * 7; c.x = clamp((i - 1) * 3 + 2, -7, 7); c.t = 3 + i * 3; }
    return true;
  }
  start_twister() {
    const p = this.p, d = p.d + 170;
    if (inCity(d) || this.road.tight(d) || zoneAt(d) === 'base') return false;
    this.twister = { id: this.nextId++, x: this.range(-6, 6), d, v: p.v * 0.45, t: 0, at: this.rnd() * 6, r: 2.3 };
    return true;
  }

  // ---------- Small surprises ----------
  stepSmall(w) {
    const p = this.p;
    if ((this.chickT -= w) <= 0) {
      const d = p.d + 135, zone = zoneAt(d);
      if (['desert', 'snow', 'base'].includes(zone) || this.things.some((o) => Math.abs(o.d - d) < 25)) this.chickT = 3;
      else {
        this.chickT = this.range(13, 22);
        const s = this.rnd() < 0.5 ? -1 : 1, n = 5 + Math.floor(this.rnd() * 4);
        for (let i = 0; i < n; i++) this.put('chicken', s * this.range(6.5, 9.5), d + this.range(-3, 3), { vx: -s * this.range(1.2, 2.4), walk: this.rnd() * 6 });
      }
    }
    if ((this.oilT -= w) <= 0) {
      const d = p.d + 200, zone = zoneAt(d);
      this.oilT = this.range(9, 15);
      if (this.stage && ['city', 'highway', 'sea', 'mountain', 'base'].includes(zone)) this.patches.push({ id: this.nextId++, kind: 'oil', x: this.pick(LANES) + this.range(-0.8, 0.8), d, hw: this.range(1, 1.5), hl: this.range(1.6, 2.8) });
    }
    // A truck ahead loses its load
    if ((this.spillT -= w) <= 0) {
      const t = this.traffic.find((q) => q.kind === 'truck' && q.dir > 0 && !q.wrecked && q.d - p.d > 28 && q.d - p.d < 75);
      if (!t || !this.stage) this.spillT = 0.5;
      else { this.spillT = this.range(14, 22); t.spill = 5; t.spillT = 0.5; this.emit('spill', { x: t.x, d: t.d }); }
    }
    for (const t of this.traffic) if (t.spill && !t.wrecked && (t.spillT -= w) <= 0) {
      t.spill--; t.spillT = 0.3;
      this.put('box', t.x + this.range(-0.5, 0.5), t.d - t.hl - 0.8, { v: t.v * 0.75, vx: this.range(-3, 3), y: 1.5, vy: 2 });
    }
  }

  // Broken by the rider, a shot or a blast
  smash(o, label = o.label, quiet) {
    if (o.dead) return;
    o.dead = true;
    if (o.kind === 'copcar') { this.stats.takedowns++; this.anger(0.4); this.emit('boom', { x: o.x, d: o.d, size: 1.1, v: 0, kind: 'copcar', id: o.id }); this.fuse(o.x, o.d, 4, 3); }
    else this.emit('smash', { kind: o.kind, x: o.x, d: o.d, id: o.id });
    if (quiet) return;
    this.stats.smashed++;
    this.award(o.points, label, o.x, o.d);
  }

  stepThings(w) {
    const p = this.p;
    if (this.blockAt && p.d > this.blockAt + 4) {
      this.blockAt = 0; this.stats.blocks++;
      if (p.inv <= 0) { this.addCombo(3); this.award(600, p.air ? 'JUMPED THE ROADBLOCK' : 'ROADBLOCK BEATEN', p.x, p.d + 6); }
    }
    for (const o of this.things) {
      if (o.dead) continue;
      if (o.kind === 'box') {
        o.vy = (o.vy || 0) - 13 * w; o.y += o.vy * w;
        if (o.y < 0) { o.y = 0; o.vy = o.vy < -3 ? -o.vy * 0.35 : 0; o.v *= 0.7; o.vx *= 0.6; }
        o.v *= 1 - Math.min(1, w * 0.9); o.d += o.v * w; o.x = clamp(o.x + o.vx * w, -7.6, 7.6);
      } else if (o.kind === 'chicken') {
        const scared = Math.abs(o.d - p.d) < 22;
        if (scared && !o.fled) { o.fled = true; o.vx = (Math.sign(o.x - p.x) || 1) * 3.6; }
        o.x += o.vx * w; o.d += Math.sin(this.time * 2 + o.walk) * 0.5 * w;
        o.y = scared ? Math.abs(Math.sin(this.time * 9 + o.walk)) * 0.5 : 0;
        if (Math.abs(o.x) > 11) o.vx = 0;
      }
      if (p.y < 0.9 + (o.kind === 'copcar' ? 0.4 : 0) && !p.hop && this.touch(o)) {
        if (o.kind === 'copcar') {
          if (p.mad > 0) { this.smash(o, 'KAMOTE MODE'); continue; }
          if (this.touch(o) === 'side') { this.aside(o); if (this.hit(6, 'roadblock', 0.8)) p.v *= 0.85; else this.bump(o.x, p.d, 0.4); }
          else { if (this.hit(o.dmg, 'roadblock', 1.7)) p.v *= 0.45; else p.v *= 0.7; this.smash(o, '', true); }
          continue;
        }
        if (o.dmg && p.mad <= 0) { if (this.hit(o.dmg, o.kind === 'box' ? 'lost cargo' : 'a barrier', 0.9)) p.v *= 0.82; else p.v *= 0.94; }
        this.smash(o, o.label, !!o.dmg && p.mad <= 0);
        continue;
      }
      // The police run into it as well
      if (o.kind !== 'chicken' && o.kind !== 'cone') for (const c of this.cops) {
        if (c.dead || c.d - p.d < -14 || Math.abs(c.x - o.x) > c.hw + o.hw - 0.2 || Math.abs(c.d - o.d) > c.hl + o.hl) continue;
        if (o.kind === 'box' || o.kind === 'barrier') { this.smash(o, '', true); if (c.bike) this.killCop(c, 'CRASHED OUT'); } else if (!c.civil || c.bike) this.killCop(c, 'CRASHED OUT');
        break;
      }
    }
    // The angry people throw what they have
    for (const q of this.peds) if (q.angry && !q.dead && !q.run) {
      const rel = q.d - p.d;
      if (rel < 95 && rel > 32 && (q.throwT -= w) <= 0 && this.strikes.filter((s) => s.kind === 'molotov').length < 2) {
        q.throwT = 3; q.threw = this.time;
        const T = Math.min(1.5, rel / Math.max(18, p.v) * 0.8);
        this.strikes.push({ id: this.nextId++, kind: 'molotov', from: { x: q.x, d: q.d }, x: clamp(p.x + this.range(-2.5, 2.5), -7.5, 7.5), d: p.d + p.v * T, t: T, T, r: 1.6, locked: true });
        this.emit('molotov');
      }
    }
    this.things = this.things.filter((o) => !o.dead && o.d > p.d - 25);
  }

  // It wanders over the road, pulls at the rider and throws whatever it touches into the sky. The rider too: that is the fun of it.
  stepTwister(w) {
    const t = this.twister, p = this.p;
    if (!t) return;
    t.t += w;
    t.d += t.v * w;
    t.x = Math.sin(t.t * 0.7 + t.at) * 6;
    const dx = t.x - p.x, dd = t.d - p.d, far = Math.hypot(dx, dd);
    if (dd < -25) { this.twister = null; return; }
    if (far < 24 && !p.hop) p.x = clamp(p.x + Math.sign(dx) * (1 - far / 24) * 4.2 * w, -this.edge, this.edge);
    if (far < t.r + 0.6 && !p.air && !p.hop && !t.used) {
      t.used = true;
      Object.assign(p, { air: 0.001, y: Math.max(p.y, 0.1), vy: 13, flip: 0, over: 0, from: p.d });
      p.v += 6;
      this.emit('jump'); this.emit('swirl');
      this.award(500, 'RODE THE TWISTER', p.x, p.d + 6); this.addCombo(2);
    }
    for (const c of this.cops) if (!c.dead && Math.hypot(c.x - t.x, c.d - t.d) < t.r + 1) this.killCop(c, 'BLOWN AWAY');
    for (const q of this.traffic) if (!q.wrecked && Math.hypot(q.x - t.x, Math.max(0, Math.abs(q.d - t.d) - q.hl * 0.6)) < t.r + 0.6) { this.wreckTraffic(q, Math.sign(q.x - t.x || 1) * 7); q.lift = 12; }
    for (const q of this.peds) if (!q.dead && Math.hypot(q.x - t.x, q.d - t.d) < t.r + 1.5) this.launchPed(q, (this.rnd() - 0.5) * 12, 6, 13, 'BLOWN AWAY');
    for (const o of this.things) if (!o.dead && Math.hypot(o.x - t.x, o.d - t.d) < t.r) this.smash(o, '', true);
  }
}
