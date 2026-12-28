// Tricks on the bike, the gates along the road, and going on from the last gate. Rules only, no drawing.
// pay = points for doing it once. Holding on pays more every second, but the rider has to be back on the seat before landing.
export const TRICKS = {
  superman: { name: 'SUPERMAN', pay: 500 }, nohands: { name: 'NO HANDS', pay: 300 }, handstand: { name: 'HANDSTAND', pay: 700 },
  stand: { name: 'STATUE OF KAMOTE', pay: 400 }, cancan: { name: 'CAN-CAN', pay: 350 },
};
const ROW = ['superman', 'nohands', 'handstand']; // without a direction: the next one each time
const HOLD_PAY = 900, OUT = 5, BACK = 7; // points a second, and how fast the rider gets out and back
const FIRST = 620, EVERY = 820; // metres to the first gate and from gate to gate

export class Stunts {
  stunts() {
    Object.assign(this.p, { trick: null, trickF: 0, trickT: 0, trickPay: 0, trickSide: 1 });
    this.tried = []; // tricks since the wheels last touched the road
    this.gate = null; this.gates = []; this.gateN = 0; this.gateT = 0; this.clean = true;
    this.saved = null; // the last gate passed: where to go on after a crash
    this.backs = 0;
    Object.assign(this.stats, { tricks: 0, gates: 0 });
  }

  // How hard it is now: 0 at the start, 1 from the ninth gate on. Everything that gets harder looks here.
  get hard() { return Math.max(0, Math.min(1, (this.gateN - 2) / 9)); }

  // The kick button does tricks in the air, and on the back wheel when nobody is near enough to kick
  get canTrick() {
    const p = this.p;
    if (this.over || p.hop || p.inv > 0) return false;
    if (p.air && p.y > 0.25) return true;
    const near = (o, r) => Math.abs(o.x - p.x) - (o.hw || 0) < 2.6 && Math.abs(o.d - p.d) - (o.hl || 0) < r;
    return p.wheel > 0.6 && !this.cops.some((c) => !c.dead && near(c, 3)) && !(this.boss && near(this.boss, 4));
  }
  stepTrick(dt, input) {
    const p = this.p, press = input.kick && !this.kickHeld;
    this.kickHeld = !!input.kick;
    if (!p.air && !p.trick && p.wheel < 0.1) this.tried = [];
    if (press && !p.trick && this.canTrick) {
      const row = ROW.filter((k) => !this.tried.includes(k));
      p.trick = Math.abs(input.x) > 0.45 ? 'cancan' : input.y < 0 ? 'stand' : row[0] || ROW[this.tried.length % ROW.length];
      p.trickSide = input.x < 0 ? -1 : 1; p.trickF = p.trickT = p.trickPay = 0;
      this.tried.push(p.trick);
      this.emit('trick', { kind: p.trick });
    }
    if (!p.trick) return false;
    p.trickT += dt; p.kickT = Math.max(p.kickT, 0.25);
    const out = (input.kick || p.trickT < 0.42) && (p.air || p.wheel > 0.6) && p.inv <= 0;
    p.trickF = Math.max(0, Math.min(1, p.trickF + (out ? OUT : -BACK) * dt));
    if (p.trickF > 0.75) p.trickPay += HOLD_PAY * dt;
    if (p.inv > 0) { p.trick = null; p.trickF = 0; return true; } // hit: nothing for it
    if (!out && !p.trickF) {
      const t = TRICKS[p.trick], again = this.tried.filter((k) => k === p.trick).length;
      this.stats.tricks++;
      this.addCombo(2);
      this.juice(0.12);
      this.award(Math.round((t.pay / again + p.trickPay) / 10) * 10, t.name, p.x, p.d + 6);
      p.trick = null;
    }
    return true;
  }
  // Still hanging off the bike when it comes down? stepJump asks this.
  get dangling() { return !!this.p.trick && this.p.trickF > 0.55; }

  // Gates: every one pays more than the last, fast and clean riding pays on top, and it patches up the bike
  stepGates(dt) {
    const p = this.p;
    this.gateT += dt;
    if (!this.gate) {
      const d = this.gateN ? this.gate0 + EVERY : FIRST, v = 27 + Math.min(6, this.stage) * 1.2 + this.hard * 6;
      this.gate = { id: this.nextId++, kind: 'gate', x: 0, d, n: this.gateN + 1, par: (d - p.d) / v }; this.gates.push(this.gate); this.offer(d);
      this.gateT = 0; this.clean = true;
    }
    if (p.d >= this.gate.d) {
      const g = this.gate, fast = this.gateT < g.par, clean = this.clean;
      this.gateN = g.n; this.gate0 = g.d; this.gate = null; this.stats.gates = g.n;
      this.addCombo(1 + (clean ? 2 : 0));
      this.award(Math.min(2500, 250 * g.n) + (fast ? 500 : 0) + (clean ? 500 : 0), fast && clean ? 'CHECKPOINT, FAST AND CLEAN' : fast ? 'CHECKPOINT, FAST' : clean ? 'CHECKPOINT, CLEAN' : 'CHECKPOINT', p.x, p.d + 8);
      p.armor = Math.min(100, p.armor + Math.round(14 - this.hard * 8));
      if (fast) p.nitro = Math.min(1, p.nitro + 0.15);
      this.saved = { d: g.d, n: g.n };
      this.passed(g.n);
      this.emit('gate', { at: g.d, n: g.n, fast, clean });
    }
    this.gates = this.gates.filter((g) => g.d > p.d - 20);
  }

  // After a crash: on from the last gate with a whole bike. The score stays.
  goBack() {
    if (!this.over || !this.saved) return;
    const p = this.p;
    this.over = null; this.backs++;
    this.reown();
    Object.assign(p, { d: this.saved.d + 3, x: 2, v: 24, vx: 0, armor: 100, inv: 3, bust: 0, calm: 0, y: 0, vy: 0, air: 0, flip: 0, tilt: 0, wheel: 0, wheelT: 0, wheelRest: 0, load: 0, slip: 0, tip: 0, bank: 0, drag: 0, grind: 0, flat: 0, slick: 0, bog: 0, mad: 0, hop: null, trick: null, trickF: 0, nitro: Math.max(0.2, p.nitro) });
    for (const k of ['cops', 'tanks', 'mines', 'strikes', 'shots', 'fuses', 'fires']) this[k] = [];
    this.traffic = this.traffic.filter((t) => Math.abs(t.d - p.d) > 70);
    this.things = this.things.filter((t) => Math.abs(t.d - p.d) > 60); this.wires = this.wires.filter((t) => Math.abs(t.d - p.d) > 60);
    this.chopper = this.boss = this.twister = this.wave = null; this.bossWait = Math.max(25, this.bossWait || 0);
    this.leg = this.goal = null; this.calm = 150; this.shield = this.has('shield'); this.things = this.things.filter((t) => !t.block);
    this.frozen = this.combo = this.slow = 0; this.blockAt = 0; this.copT = 4;
    this.nextKamote = p.d + 60; this.gateT = 0; this.clean = true;
    if (this.gate) this.gate.par = (this.gate.d - p.d) / 28;
    this.emit('goback');
  }
}
