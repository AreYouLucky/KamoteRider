// Every boss has one trick that beats it. Shooting works too, but it takes much longer. Rules only, no drawing.
import { Extra } from './extra.js';
import { TRICK } from './tricks.js';

const REACH = 15, WIDE = 2.4; // a barrel can be kicked from this far ahead and this far to the side
const EVERY = 5.5, AHEAD = 150, HALF = 2.1; // seconds between two traps, metres ahead, half their width

export class Weak extends Extra {
  extras(ride) { super.extras(ride); this.traps = []; this.flies = []; this.trapT = 3; }
  addBoss(kind) { super.addBoss(kind); this.traps = []; this.trapT = 3; }
  // The barrel in front of the foot
  get barrel() {
    const p = this.p; if (this.boss?.kind !== 'bigtruck' || p.air || p.hop) return null;
    return this.mines.filter((m) => m.barrel && !m.dead && m.d > p.d - 1.5 && m.d - p.d < REACH && Math.abs(m.x - p.x) < WIDE).sort((a, b) => a.d - b.d)[0] || null;
  }
  // Called by the kick: true = that was a barrel
  kickBack() {
    const m = this.barrel; if (!m) return false;
    m.dead = true; this.p.inv = Math.max(this.p.inv, 0.25); // the next one right behind it is not fair
    this.emit('kick', { side: Math.sign(m.x - this.p.x) || 1, hit: true, x: m.x, d: m.d });
    this.send('barrel', m.x, m.d, 0.3); return true;
  }
  // An officer kicked while the robot is there: off he goes
  volley(c) {
    if (this.boss?.kind !== 'mecha' || !c.bike) return false;
    c.dead = true; this.stats.takedowns++; this.stats.kicked++; this.earn(1);
    this.emit('fling', { x: c.x, d: c.d, side: Math.sign(c.x - this.p.x) || 1, counter: false, chain: 0 });
    this.send('moto', c.x, c.d, 0.8); return true;
  }
  send(kind, x, d, y) { this.flies.push({ id: this.nextId++, kind, x, y, d, x0: x, d0: d, y0: y, k: 0, T: 0.5 }); }
  wound() {
    const b = this.boss; if (!b) return;
    this.stats.tricked = (this.stats.tricked || 0) + 1;
    this.addCombo(3); this.award(1200, 'WEAK SPOT', b.x, b.d);
    this.emit('weak', { kind: b.kind, x: b.x, d: b.d }); this.emit('boom', { x: b.x, d: b.d, y: 2, size: 1.2, v: b.v, kind: 'mine' });
    this.hurt('boss', b, Math.ceil(b.max * TRICK[b.kind].part), '');
  }
  stepWeak(dt) {
    const p = this.p, b = this.boss, T = b && TRICK[b.kind];
    for (const f of this.flies) {
      f.k += dt / f.T; if (!b) { f.k = 2; continue; }
      const k = Math.min(1, f.k), up = (b.air ? b.y : 1.4);
      f.x = f.x0 + (b.x - f.x0) * k; f.d = f.d0 + p.v * f.k * f.T * (1 - k) + (b.d - f.d0) * k; f.y = f.y0 + (up - f.y0) * k + Math.sin(k * Math.PI) * 1.5;
      if (f.k >= 1 && !f.quiet) this.wound();
    }
    this.flies = this.flies.filter((f) => f.k < 1);
    if (T?.trap && b.act !== 'leave' && b.d - p.d < 60 && !this.traps.length && (this.trapT -= dt) <= 0) {
      const d = p.d + AHEAD;
      if (this.space(d) || this.trapT < -2) { this.trapT = EVERY; this.traps.push({ id: this.nextId++, kind: T.trap, x: T.trap === 'rockets' ? this.pick([-4, 0, 4]) : this.pick([-4, 4]), d }); }
    }
    for (const t of this.traps) {
      if (t.used) continue;
      if (t.kind === 'rockets') {
        if (b && !p.y && Math.abs(t.d - p.d) < 2 && Math.abs(t.x - p.x) < 1.7) { t.used = true; this.emit('launch3', { x: t.x, d: t.d }); for (let i = 0; i < 3; i++) { this.send('skyrocket', t.x + i - 1, t.d, 0.6); Object.assign(this.flies.at(-1), { T: 0.7 + i * 0.12, quiet: i < 2 }); } }
      } else if (b && b.d >= t.d && b.d - t.d < 8) {
        t.used = true;
        if (Math.abs(b.x - t.x) < HALF + 0.5) { t.broken = true; b.act = 'stuck'; b.t = 2.2; b.busy = 0; this.wound(); }
      }
    }
    this.traps = this.traps.filter((t) => t.d > p.d - 15 && !(t.kind === 'rockets' && t.used));
  }
}
