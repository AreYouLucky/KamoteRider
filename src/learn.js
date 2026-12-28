// The first ride teaches one thing at a time, and new things open with the checkpoints a player has passed in all rides. No drawing here.
import { Trouble } from './trouble.js';

export const STEPS = ['steer', 'kick', 'nitro'];
// After how many checkpoints, counted over all rides
export const OPEN = { job: 3, hide: 8, mate: 15, bet: 25 };
const HOLD = 12; // the clock of the chase waits here until the lesson is over
const SKIP = { steer: 40, kick: 32, nitro: 16 }; // seconds: nobody gets stuck in a step

export class Learn extends Trouble {
  // plan = { base: checkpoints before this ride, lesson: the step to begin with, or -1 }. Without a plan everything is open.
  learn(plan) {
    this.plan = plan;
    this.lesson = plan && plan.lesson >= 0 && plan.lesson < STEPS.length ? { n: plan.lesson, step: STEPS[plan.lesson], t: 0, moved: 0, good: 0, on: false } : null;
  }
  open(kind) { return !this.plan || this.plan.base + (this.stats.gates || 0) >= OPEN[kind]; }
  passed(n) {
    super.passed(n);
    if (this.plan) for (const k of Object.keys(OPEN)) if (this.plan.base + n === OPEN[k]) this.emit('opened', { kind: k });
  }
  get teachKick() { return this.lesson?.step === 'kick' && this.lesson.on; }

  stepLearn(dt) {
    const L = this.lesson, p = this.p, s = this.stats;
    if (!L) return;
    this.chase = Math.min(this.chase, HOLD);
    p.fuel = Math.max(p.fuel, 0.6);
    if ((L.good -= dt) > 0) return; // a moment to enjoy it
    if (L.n >= STEPS.length) { this.lesson = null; this.emit('taught'); return; }
    if (!L.on) { // each step waits for its moment: police for the kick, a straight road for the nitro
      L.t += dt;
      if (L.step === 'kick' ? !this.cops.some((c) => !c.dead && !c.flung) : L.step === 'nitro' && this.road.next(p.d).from - p.d < 160 && L.t < 12) return;
      Object.assign(L, { on: true, t: 0, kicked: s.kicked, burn: s.burn || 0 });
    }
    L.t += dt;
    if (L.step === 'steer') L.moved += Math.abs(p.vx) * dt;
    if (L.step === 'nitro') p.nitro = Math.max(p.nitro, L.t < 6 ? 0.5 : 0.25);
    const done = L.step === 'steer' ? L.moved > 9 : L.step === 'kick' ? s.kicked > L.kicked : (s.burn || 0) - L.burn > 0.9;
    if (!done && L.t < SKIP[L.step]) return;
    this.emit('learned', { step: L.step, n: L.n + 1, done });
    Object.assign(L, { n: L.n + 1, step: STEPS[L.n + 1] || '', t: 0, on: false, good: done ? 1.4 : 0.1, well: done });
  }
}

// What the player has reached, kept between visits. old = somebody who played before this existed: they keep everything
const KEY = 'kamote-rider-progress-1';
export class Progress {
  constructor(store, old = false) {
    this.store = store; this.total = old ? 1000 : 0; this.step = old ? STEPS.length : 0; this.again = false;
    try { const v = JSON.parse(store?.getItem(KEY) || 'null'); if (v) { this.total = Math.max(0, Math.min(1e6, v.total | 0)); this.step = Math.max(0, Math.min(STEPS.length, v.step | 0)); } else this.save(); } catch { /* this visit only */ }
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ total: this.total, step: this.step })); } catch { /* this visit only */ } }
  plan() { const lesson = this.again ? 0 : this.step < STEPS.length ? this.step : -1; this.again = false; this.base = this.total; return { base: this.base, lesson }; }
  passed(n) { const total = this.base + n; if (total > this.total) { this.total = total; this.save(); } }
  learned(n) { if (n > this.step) { this.step = n; this.save(); } }
  open(kind) { return this.total >= OPEN[kind]; }
  // The next thing to open: { kind, left }
  get next() { const kind = Object.keys(OPEN).find((k) => !this.open(k)); return kind ? { kind, left: OPEN[kind] - this.total } : null; }
}
