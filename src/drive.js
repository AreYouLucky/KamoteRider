// Fuel, and what careless riding costs. Rules only, no drawing.
import { Legs } from './legs.js';

export const FUEL = { tank: 72, low: 0.25, can: 0.4, gate: 0.12, every: 520, soon: 210 }; // seconds of normal riding in a full tank, what a can and a gate give, metres between cans (soon = when it runs low)
const SKID = { from: 0.42, much: 1.7, heal: 1.2, dmg: 18 }; // how much slip is still fine, how fast it adds up to a fall

export class Drive extends Legs {
  stunts() {
    super.stunts();
    Object.assign(this.p, { fuel: 1, dry: false, skid: 0 });
    this.canAt = 900; this.canX = 0; this.lowSaid = false;
    this.stats.cans = 0;
  }

  // Everything in here is the rider's own doing, so it always comes with a warning first
  stepDrive(dt, input) {
    const p = this.p;
    this.stepFuel(dt, input);
    // Flat out into a bend: the tyres squeal, the map says brake, and then the bike goes down. Leaning in or letting go of the gas saves it.
    const over = p.y || p.inv > 0 ? 0 : p.slip - SKID.from;
    p.skid = Math.max(0, Math.min(1, p.skid + (over > 0 ? over * SKID.much : -SKID.heal) * dt));
    if (p.skid >= 1) { p.skid = 0; if (this.hit(SKID.dmg, 'too fast in a bend', 1.4)) p.v *= 0.55; }
    if (p.grind && p.v > 20 && this.hit(9, 'the rail', 1)) p.v *= 0.85;
  }

  stepFuel(dt, input) {
    const p = this.p;
    if (this.stage && !this.ride.stolen && !(p.mad > 0)) { // a stolen bike burns somebody else's fuel
      p.fuel = Math.max(0, p.fuel - dt / FUEL.tank * (0.55 + 0.45 * Math.min(1.6, p.v / 34)) * (p.boosting ? 1.7 : 1) * (input.y > 0 ? 1.15 : 1));
    }
    const low = p.fuel < FUEL.low && !this.ride.stolen;
    if (low && !this.lowSaid) { this.lowSaid = true; this.emit('lowfuel'); this.canAt = Math.min(this.canAt, p.d + 190); }
    if (p.fuel > FUEL.low + 0.05) this.lowSaid = false;
    const dry = !p.fuel && !this.ride.stolen && !(p.mad > 0);
    if (dry && !p.dry) this.emit('dry');
    p.dry = dry;
    if (this.stage && p.d + 185 > this.canAt) { // on the lane lines, where no car drives
      const at = this.canAt, clear = !this.things.some((o) => o.dmg && Math.abs(o.d - at) < 16) && !this.wires.some((o) => Math.abs(o.d - at) < 16);
      if (!clear) this.canAt += 20;
      else {
        this.canX = this.pick([-4, 0, 4].filter((x) => x !== this.canX));
        this.pickups.push({ id: this.nextId++, kind: 'fuel', x: this.canX, d: at });
        this.canAt = at + (low ? FUEL.soon : FUEL.every);
      }
    }
  }
  refuel(n, x, d) { const p = this.p; p.fuel = Math.min(1, p.fuel + n); if (x !== undefined) { this.stats.cans++; this.emit('fuel', { x, d }); } }
  passed(n) { this.refuel(FUEL.gate); super.passed(n); }
  goBack() {
    const was = this.over; super.goBack();
    if (was && !this.over) { Object.assign(this.p, { fuel: Math.max(0.6, this.p.fuel), dry: false, skid: 0 }); this.canAt = this.p.d + 300; this.lowSaid = false; }
  }
}
