// Work on the road: packages to carry. Rules only, no drawing.
import { Drive } from './drive.js';

// Signs to ride through, like the powers in a gate, but after it. Riding between them takes none.
export const SIGN_X = 5, SIGN_W = 2.4, SIGN_AT = 200; // metres after the gate
// soft = how much a knock hurts it, melt = seconds until it is gone by itself, gates = how far it goes, pay = coins when it arrives whole
export const GOODS = {
  pandesal: { soft: 0.7, pay: 60, gates: 1 },
  pares: { soft: 1.1, pay: 80, gates: 1 },
  eggs: { soft: 1.5, pay: 180, gates: 1, risky: true },
  halo: { soft: 0.9, pay: 190, gates: 1, melt: 44, risky: true },
  cake: { soft: 1.35, pay: 280, gates: 2, risky: true },
};
const kinds = (risky) => Object.keys(GOODS).filter((k) => !!GOODS[k].risky === risky);

export class Errands extends Drive {
  stunts() {
    super.stunts();
    this.signs = []; this.job = null; this.lastJob = null;
    Object.assign(this.stats, { delivered: 0, tips: 0 });
  }
  passed(n) {
    super.passed(n);
    if (this.job && --this.job.gates <= 0) this.deliver();
    if (!this.job && n % 2 && this.open('job')) this.offerJobs();
  }
  // Left the safe one, right the risky one with the big pay
  offerJobs() {
    const d = this.gate0 + SIGN_AT, set = this.nextId++;
    for (const [risky, x] of [[false, -SIGN_X], [true, SIGN_X]]) {
      const kind = this.pick(kinds(risky).filter((k) => k !== this.lastJob));
      this.signs.push({ id: this.nextId++, set, use: 'job', kind, x, d, pay: GOODS[kind].pay });
    }
  }
  stepErrands(dt) {
    const p = this.p;
    for (const s of this.signs) {
      if (s.done || p.d < s.d) continue;
      if (Math.abs(p.x - s.x) <= SIGN_W && p.d - s.d < 6 && !p.hop) { for (const o of this.signs) if (o.set === s.set) o.done = true; this[`take_${s.use}`](s); }
    }
    if (this.signs.length) this.signs = this.signs.filter((s) => (s.kind === 'market' ? s.d > p.d - 40 : !s.done && s.d > p.d - 12)); // the roof stays over the rider
    const j = this.job;
    if (!j) return;
    j.t += dt;
    if (p.slip > 0.12 && !p.y) this.jolt(p.slip * 16 * dt);
    if (this.job && GOODS[j.kind].melt) { j.care -= dt / GOODS[j.kind].melt; if (j.care <= 0) this.ruined(); }
  }
  take_job(s) {
    const G = GOODS[s.kind];
    this.job = { kind: s.kind, care: 1, gates: G.gates, pay: s.pay, t: 0, par: (this.gate.d - s.d + (G.gates - 1) * 820) / (29 + this.hard * 5) };
    this.lastJob = s.kind;
    this.emit('job', { kind: s.kind, risky: !!G.risky });
  }
  // Every knock reaches the package: hits, scrapes, landings, sliding tyres
  jolt(n) {
    const j = this.job;
    if (!j || this.p.mad > 0) return;
    j.care -= n * GOODS[j.kind].soft / 90;
    if (j.care <= 0) this.ruined();
  }
  ruined() { const { kind } = this.job; this.job = null; this.emit('ruined', { kind, x: this.p.x, d: this.p.d }); }
  deliver() {
    const p = this.p, j = this.job, fast = j.t < j.par, coins = Math.round(j.pay * (0.3 + 0.7 * j.care) * (fast ? 1.4 : 1));
    this.job = null;
    this.stats.delivered++; this.stats.tips += coins;
    p.armor = Math.min(100, p.armor + 8);
    this.award(coins * 12, fast && j.care > 0.9 ? 'PERFECT DELIVERY' : fast ? 'FAST DELIVERY' : 'DELIVERED', p.x, p.d + 14);
    this.emit('delivered', { kind: j.kind, coins, fast, care: j.care });
  }
  goBack() { const was = this.over; super.goBack(); if (was && !this.over) { this.job = null; this.signs = []; } }
}
