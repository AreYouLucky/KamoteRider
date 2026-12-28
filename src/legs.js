// Every stretch between two gates is different and has a goal. At each gate the rider picks one of three powers by riding through it.
// Rules only, no drawing.
import { Stunts } from './stunts.js';
import { TRICK } from './tricks.js';

export const PERKS = ['fire', 'legs', 'thunder', 'nitro', 'combo', 'score', 'shield', 'fix', 'ammo', 'magnet', 'spring'];
export const PERK_TOP = 3; // the same power counts up to three times
export const PICK_X = [-5, 0, 5], PICK_W = 2.5;
const BOSS = 7; // the first boss waits after this gate, the next ones five gates apart
export const REST = 110; // metres after a gate without police
const RIVALS = ['Boy Bulok', 'Jun Tambutso', 'Kuya Banking', 'Bossing Dos', 'Totoy Preno'];
// from = the wave it can start in. text = the goal, n = how much of it, stat = what counts for it (none: get to the gate without a hit)
export const LEGS = {
  swarm: { from: 2, text: 'Kick police', n: 3, stat: 'kicked' },
  rush: { from: 1, text: 'Close passes', n: 5, stat: 'near' },
  ramps: { from: 1, text: 'Jump ramps', n: 2, stat: 'jumps' },
  rival: { from: 1, text: 'Catch and kick', n: 1, stat: 'aces' },
  brakes: { from: 1, text: 'Reach the gate', n: 1, time: true },
  blocks: { from: 3, text: 'Get past roadblocks', n: 2, stat: 'blocks' },
  chase: { from: 3, text: 'No hit from the chopper' },
  blitz: { from: 4, text: 'No hit from the shells' },
  boss: { from: 9, text: 'Beat the boss', n: 1, stat: 'bosses' },
};

export class Legs extends Stunts {
  stunts() {
    super.stunts();
    this.perks = {}; this.picks = []; this.shield = 0;
    this.leg = null; this.goal = null; this.legs = []; this.legT = 0; this.calm = 0;
    Object.assign(this.stats, { goals: 0, aces: 0, jumps: 0, perks: 0 });
  }
  has(k) { return this.perks[k] || 0; }

  // Three different powers across the gate
  offer(d) {
    if (this.gateN % 2) return; // only every other gate has powers
    const left = PERKS.filter((k) => this.has(k) < PERK_TOP || k === 'fix'), got = [];
    while (got.length < 3 && left.length) got.push(left.splice(Math.floor(this.rnd() * left.length), 1)[0]);
    this.picks = got.map((kind, i) => ({ id: this.nextId++, kind, x: PICK_X[i], d }));
  }
  choose() {
    const p = this.p, k = this.picks.find((q) => Math.abs(q.x - p.x) <= PICK_W);
    this.picks = [];
    if (k) {
      this.perks[k.kind] = Math.min(PERK_TOP, this.has(k.kind) + 1); this.stats.perks++;
      if (k.kind === 'fix') p.armor = 100;
      this.emit('perk', { kind: k.kind, level: this.perks[k.kind], x: k.x, d: k.d });
    }
    this.shield = this.has('shield');
  }

  passed(n) { // through a gate
    this.choose();
    if (this.goal && !this.goal.done && !(this.leg === 'boss' && this.boss)) {
      if ((!this.goal.stat && !this.goal.broken) || (this.goal.kind === 'blocks' && this.goal.now)) this.reached(); // got here without a hit, or in time
    }
    if (this.leg === 'boss' && this.boss) return; // that is not over yet
    this.leg = this.goal = null;
    if (this.asking) return; // they are still being nice
    // A moment to breathe
    this.calm = REST;
    for (const c of this.cops) if (!c.flung) { c.state = 'leave'; c.t = 9; }
    this.copT = Math.max(this.copT, 3.6); this.truce = Math.max(this.truce || 0, 3); this.eventT = Math.max(this.eventT, 6);
    this.tankT = Math.max(this.tankT, 4); this.missileT = Math.max(this.missileT, 4);
    if (this.chopper) this.chopper.fireT = Math.max(this.chopper.fireT, 4);
  }

  stepLegs(dt, w) {
    const p = this.p;
    if (this.boss && this.leg !== 'boss') this.setLeg('boss');
    if (this.leg === 'boss' && !this.boss) { this.track(); this.leg = null; if (!this.goal?.done) this.goal = null; this.calm = REST; }
    if (!this.leg && this.stage && !this.asking && !this.boss && (this.calm -= p.v * dt) <= 0 && this.gate && this.gate.d - p.d > 330) this.nextLeg();
    this.track();
    if (this.leg) this[`run_${this.leg}`]?.(dt, w);
  }
  nextLeg() {
    if (this.gateN >= BOSS && (this.gateN - BOSS) % 5 === 0 && this.bossAtGate !== this.gateN) { this.bossAtGate = this.gateN; this.nextBoss(); return this.setLeg('boss'); }
    if (!this.legs.length) {
      this.legs = Object.keys(LEGS).filter((k) => LEGS[k].from < 9 && k !== this.lastLeg);
      for (let i = this.legs.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [this.legs[i], this.legs[j]] = [this.legs[j], this.legs[i]]; }
    }
    const at = Math.max(0, this.legs.findIndex((k) => LEGS[k].from <= this.stage));
    this.setLeg(LEGS[this.legs[at]].from <= this.stage ? this.legs.splice(at, 1)[0] : this.pick(['rush', 'ramps', 'rival'])); // the wild ones wait until the army is there
  }
  setLeg(kind) {
    const L = LEGS[kind], p = this.p, more = Math.floor(this.gateN / 4);
    this.leg = this.lastLeg = kind; this.legT = 0;
    const n = L.stat && !['bosses', 'aces', 'blocks', 'jumps'].includes(L.stat) ? L.n + more : L.n;
    this.goal = { kind, text: L.text, n: L.stat ? n : 0, stat: L.stat, base: L.stat ? this.stats[L.stat] || 0 : 0, now: 0, done: false, broken: false };
    if (L.time) this.goal.left = (this.gate.d - p.d) / (41 + this.hard * 6);
    if (kind === 'boss' && this.boss) this.goal.text = TRICK[this.boss.kind].text;
    this[`begin_${kind}`]?.();
    this.emit('leg', { kind });
  }
  track() {
    const g = this.goal;
    if (!g || g.done) return;
    if (g.stat) { g.now = Math.min(g.n, (this.stats[g.stat] || 0) - g.base); if (g.now >= g.n) this.reached(); }
  }
  reached() {
    const p = this.p;
    this.goal.done = true; this.stats.goals++;
    p.nitro = Math.min(1, p.nitro + 0.2); p.armor = Math.min(100, p.armor + 6);
    this.addCombo(3);
    this.award(1000 + 250 * this.gateN, 'GOAL', p.x, p.d + 8);
    this.emit('goal', { kind: this.goal.kind });
  }
  spoil(by) { const g = this.goal; if (g && !g.stat && g.left === undefined && !g.done && ['shell', 'bullet'].includes(by)) g.broken = true; }

  // More police than usual for this stretch
  get crowd() { return this.leg === 'swarm' ? { moto: 4 + Math.floor(this.hard * 2), car: 1, buggy: 0 } : this.leg === 'boss' || this.leg === 'chase' ? { moto: this.boss?.kind === 'mecha' ? 3 : 1, car: 0, buggy: 0 } : null; }

  begin_swarm() { this.copT = 0; }
  run_brakes(dt) { // the nitro does not run out, and the clock runs
    const g = this.goal; if (g && !g.done && (g.left = Math.max(0, g.left - dt)) === 0) g.broken = true;
  }
  run_ramps(dt, w) {
    if ((this.legT -= w) > 0) return;
    const p = this.p, d = p.d + 190;
    if (d > this.gate.d - 40 || !this.space(d)) { this.legT = 0.3; return; }
    this.legT = 2.4;
    const x = this.pick([-4, 0, 4]);
    this.ramps.push({ id: this.nextId++, x, d, hw: 1.6, hl: 3.4, h: 1.7 });
    for (let i = 0; i < 2; i++) this.addTraffic(this.pick(['bus', 'truck', 'jeepney']), x, d + 17 + i * 13, 0, 1).cruise = 0; // something to fly over
  }
  space(d) { return Math.abs(d - this.lightAt) > 18 && !this.road.tight(d) && !this.road.tight(d - 25) && !this.road.tight(d + 40) && !this.things.some((o) => o.kind !== 'chicken' && Math.abs(o.d - d) < 45) && !this.ramps.some((o) => Math.abs(o.d - d) < 60) && !this.wires.some((o) => Math.abs(o.d - d) < 45); }
  run_blocks(dt, w) {
    if ((this.legT -= w) > 0) return;
    this.legT = this.p.d + 235 < this.gate.d - 5 && this.start_roadblock() ? 3 : 0.25;
  }
  begin_chase() { if (!this.chopper) this.newChopper(); this.chopper.fireT = 1.5; }
  run_chase() { const c = this.chopper; if (c && !c.fall) c.fireT = Math.min(c.fireT, 3.2 - this.hard); }
  run_blitz(dt, w) { // the whole road except one lane, again and again
    if ((this.legT -= w) > 0) return;
    this.legT = 1.75 - this.hard * 0.45;
    const p = this.p, T = 1.6, lanes = [-6, -2, 2, 6], at = lanes.reduce((s, x, i) => (Math.abs(x - p.x) < Math.abs(lanes[s] - p.x) ? i : s), 0), safe = Math.max(0, Math.min(3, at + this.pick([-1, 0, 1])));
    lanes.forEach((x, i) => { if (i !== safe) this.strikes.push({ id: this.nextId++, kind: 'shell', from: { x: x * 2.4, d: p.d + 130, y: 26 }, x, d: p.d + p.v * T, t: T, T, r: 1.8, locked: true }); });
    this.emit('salvo');
  }
  run_rival() { const g = this.goal; if (g && !g.done && !this.cops.some((c) => c.ace)) g.broken = true; } // got away
  begin_rival() {
    this.addCop('rival');
    const c = this.cops.at(-1), p = this.p;
    Object.assign(c, { ace: this.pick(RIVALS), ride: this.pick(['super', 'naked', 'dirt']), state: 'flee', d: p.d + 100, x: this.pick([-2, 2, 4]), v: p.v + 4, skill: 1, adv: 24 });
    this.goal.text = `Catch and kick ${c.ace}`;
  }
}
