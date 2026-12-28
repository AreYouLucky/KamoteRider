// Losing the police, and somebody on the back seat. Rules only, no drawing.
import { Errands, SIGN_X } from './errands.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Ways out while wanted. near = no officer may be closer than this, or they see it. Between two trucks nobody can follow, so there it does not matter.
export const HIDE = { market: { near: 14, x: 6.7 }, jacket: { near: 9 }, trucks: { near: 0, x: 4 } };
const QUIET = 9; // seconds without new police
export const MARKET = 26; // metres of roof
// every = seconds between two times they do what they are good at
export const PEOPLE = {
  friend: { every: 5 }, mechanic: { every: 5 }, titaback: { every: 6 }, lola: { every: 10 },
};
const RIDES_ALONG = 3; // gates
const FARE = 60, NERVE = 4; // coins, and how many hits they stand

export class Company extends Errands {
  stunts() {
    super.stunts();
    this.hideAt = 0; this.jacket = 0; this.mate = null; this.lastMate = null;
    Object.assign(this.stats, { escapes: 0, fares: 0 });
  }
  passed(n) {
    super.passed(n);
    if (this.mate && --this.mate.gates <= 0) this.getOff();
    if (!this.mate && n % 2 === 0 && this.open('mate')) this.offerMates();
    if (this.open('hide')) this.hideAt = this.gate0 + 470; // half way to the next gate
  }

  // ---------- Hide ----------
  // One way out on every stretch, but only for somebody who is really wanted. Staying wanted pays more for everything.
  stepHide() {
    const p = this.p;
    if (!this.hideAt || p.d + 210 < this.hideAt) return;
    const d = this.hideAt;
    if (this.stars < 2 || this.boss || ['boss', 'rival', 'swarm'].includes(this.leg)) { this.hideAt = 0; return; }
    if (!this.space(d) || (this.gate && Math.abs(this.gate.d - d) < 60)) { this.hideAt += 25; return; }
    this.hideAt = 0;
    const kind = this.pick(Object.keys(HIDE).filter((k) => k !== this.lastHide)); this.lastHide = kind;
    const x = HIDE[kind].x ?? this.pick([-SIGN_X, SIGN_X]), s = { id: this.nextId++, set: this.nextId++, use: 'hide', kind, x, d };
    if (kind === 'trucks') { // side by side, with just enough room between them
      s.v = 11; this.traffic = this.traffic.filter((t) => t.x < 0.5 || Math.abs(t.d - d) > 45);
      s.pair = [2, 6].map((q) => { const t = this.addTraffic('truck', q, d, s.v, 1); t.cruise = s.v; return t; });
    }
    this.signs.push(s);
  }
  take_hide(s) {
    const p = this.p, near = HIDE[s.kind].near;
    if (s.pair && !s.pair.every((t) => !t.wrecked)) return;
    if (near && this.cops.some((c) => !c.dead && !c.flung && Math.abs(c.d - p.d) < near)) { this.emit('seen', { kind: s.kind }); return; }
    if (s.kind === 'jacket') this.jacket++;
    this.heat = 0; this.stats.escapes++;
    for (const c of this.cops) if (!c.flung && !c.ace) { c.state = 'leave'; c.t = 9; }
    this.copT = Math.max(this.copT, QUIET); this.truce = Math.max(this.truce || 0, 4); this.tankT = Math.max(this.tankT, QUIET); this.missileT = Math.max(this.missileT, QUIET);
    if (this.chopper) this.chopper.fireT = Math.max(this.chopper.fireT, QUIET);
    p.armor = Math.min(100, p.armor + 25); p.bust = 0;
    this.award(700, 'ESCAPED', p.x, p.d + 10);
    this.emit('escape', { how: s.kind });
  }

  // ---------- Back seat ----------
  offerMates() {
    const d = this.gate0 + 200, set = this.nextId++, all = Object.keys(PEOPLE).filter((k) => k !== this.lastMate);
    for (const x of [-SIGN_X, SIGN_X]) this.signs.push({ id: this.nextId++, set, use: 'mate', kind: all.splice(Math.floor(this.rnd() * all.length), 1)[0], x, d });
  }
  take_mate(s) { this.mate = { kind: s.kind, gates: RIDES_ALONG, t: 3, nerve: NERVE }; this.lastMate = s.kind; this.emit('ride_on', { kind: s.kind }); }
  getOff() {
    const { kind } = this.mate; this.mate = null; this.stats.fares++; this.stats.tips += FARE;
    this.award(FARE * 12, 'THANKS FOR THE RIDE', this.p.x, this.p.d + 14); this.emit('ride_off', { kind, coins: FARE });
  }
  scare() { const m = this.mate; if (!m || --m.nerve > 0) return; this.mate = null; this.emit('ride_off', { kind: m.kind, scared: true, x: this.p.x, d: this.p.d }); }
  // Two people are heavier in the bends
  get heavy() { return this.mate ? 0.93 : 1; }
  stepMate(dt) {
    const m = this.mate, p = this.p;
    if (!m || (m.t -= dt) > 0) return;
    if (this[`do_${m.kind}`]()) m.t = PEOPLE[m.kind].every; else m.t = 0.3; // nothing to do yet
  }
  do_friend() { // a slipper for the nearest one, before or behind
    const p = this.p, near = this.cops.filter((c) => !c.dead && !c.flung && !c.ace && Math.abs(c.d - p.d) < 17).sort((a, b) => Math.abs(a.d - p.d) - Math.abs(b.d - p.d))[0];
    if (!near) return false;
    this.emit('ride_do', { kind: 'friend', x: near.x, d: near.d });
    this.hurt('cop', near, 2, 'SLIPPER');
    return true;
  }
  do_mechanic() { const p = this.p; if (p.armor > 96 || this.ride.stolen) return false; p.armor = Math.min(100, p.armor + 6); this.emit('ride_do', { kind: 'mechanic', x: p.x, d: p.d }); return true; }
  do_titaback() { // nobody strikes while she shouts
    const p = this.p, all = this.cops.filter((c) => !c.dead && !c.flung && !c.civil && Math.abs(c.d - p.d) < 9);
    if (!all.some((c) => c.state === 'windup' || c.state === 'ram' || c.state === 'close')) return false;
    for (const c of all) { c.vx = clamp(Math.sign(c.x - p.x || 1) * 9, -9, 9); this.retreat(c); }
    this.truce = Math.max(this.truce || 0, 2.5); this.emit('ride_do', { kind: 'titaback', x: p.x, d: p.d }); return true;
  }
  do_lola() { const p = this.p; if (p.fuel > 0.8 || this.ride.stolen) return false; this.refuel(0.09); this.emit('ride_do', { kind: 'lola', x: p.x, d: p.d }); return true; }

  stepErrands(dt) {
    for (const s of this.signs) if (s.v) { if (s.pair) { const [a, b] = s.pair; if (a.wrecked || b.wrecked) s.done = true; b.d = a.d; b.v = a.v; s.d = a.d; } }
    this.stepHide(); this.stepMate(dt);
    super.stepErrands(dt);
  }
  goBack() { const was = this.over; super.goBack(); if (was && !this.over) { this.mate = null; this.hideAt = 0; } }
}
