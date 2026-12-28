// All game rules, free of drawing, so test/bot.mjs can play it without a screen.
// d = metres along the road, x = metres across it (right is +). Own lanes are x > 0, oncoming x < 0.

import { DROP_TEXT, ANIMALS } from './arms.js';
import { inCity, zoneAt, startIn, WORLDS } from './lands.js';
import { RIDES } from './extra.js';
import { Learn } from './learn.js';
import { Road, HOLD } from './road.js';

export const ROAD_HALF = 8;
export const LANES = [-6, -2, 2, 6];
export const FIRST_LIGHT = 180; // this must sit in the middle of 40 m street pieces

// Tuning: when each wave joins, in seconds after the first red light.
export const ASK = 28; // so long the police only want the rider to stop: they ride alongside with a stop sign and hurt nobody. Whoever kicks or shoots at them ends it sooner
export const STAGES = [
  { at: 0, name: 'Motorcycle cops', tip: 'They follow you. Do not slow down.', speed: 30, moto: 2, car: 0, buggy: 0 },
  { at: 62, name: 'Patrol cars', tip: 'Kick them when they flash', speed: 33, moto: 3, car: 1, buggy: 0 },
  { at: 105, name: 'Police chopper', tip: 'Get out of the red dots', speed: 35, moto: 3, car: 2, buggy: 0 },
  { at: 150, name: 'Tanks', tip: 'Leave the red circle before the shell lands', speed: 37, moto: 4, car: 2, buggy: 0 },
  { at: 195, name: 'Attack buggies', tip: 'They pass you and drop mines', speed: 39, moto: 4, car: 3, buggy: 1 },
  { at: 240, name: 'Missiles', tip: 'Swerve when the circle locks', speed: 41, moto: 5, car: 3, buggy: 1 },
];

const LATE = STAGES[5].at + 35; // from here on it gets harder without end

export const TRAFFIC = {
  sedan: { hw: 0.95, hl: 2.2 }, taxi: { hw: 0.95, hl: 2.2 }, jeepney: { hw: 1.1, hl: 3.2 },
  tricycle: { hw: 0.95, hl: 1.3 }, carabao: { hw: 0.5, hl: 1.35 }, bison: { hw: 0.6, hl: 1.5 }, bear: { hw: 0.6, hl: 1.3 }, panda: { hw: 0.55, hl: 1.1 }, camel: { hw: 0.5, hl: 1.5 }, mooncow: { hw: 0.55, hl: 1.1 }, angelbull: { hw: 0.6, hl: 1.5 }, demonbull: { hw: 0.6, hl: 1.5 }, unicorn: { hw: 0.45, hl: 1.4 }, crab: { hw: 0.9, hl: 0.7 }, truck: { hw: 1.15, hl: 3.6 }, bus: { hw: 1.25, hl: 5 },
};
const TALL = { sedan: 1.35, taxi: 1.5, jeepney: 2.1, tricycle: 1.6, carabao: 1.4, bison: 1.8, bear: 1.5, panda: 1.3, camel: 2.2, mooncow: 1.3, angelbull: 1.8, demonbull: 1.8, unicorn: 1.9, crab: 1.1, truck: 2.7, bus: 3, moto: 1.2, car: 1.45, buggy: 1.5, mob: 1.9, swat: 2.3, rage: 2.1, rival: 1.2 };
const BIKERS = Object.keys(RIDES).filter((k) => k !== 'moto' && k !== 'police'); // people on their way to work, on bikes worth stealing
for (const k of BIKERS) TRAFFIC[k] = { hw: RIDES[k].hw, hl: RIDES[k].hl };
const TRAFFIC_BAG = ['sedan', 'sedan', 'taxi', 'jeepney', 'jeepney', 'tricycle', 'tricycle', 'truck', 'bus', 'bike', 'bike', 'bike'];
const COPS = {
  // bike: on two wheels, civil: not the police
  moto: { hw: 0.4, hl: 1.1, adv: 18, dmg: 17, skill: 0.72, points: 300, hp: 2, bike: true },
  car: { hw: 1, hl: 2.3, adv: 16, dmg: 25, skill: 0.5, points: 500, hp: 4 },
  buggy: { hw: 1.1, hl: 1.9, adv: 17, dmg: 20, skill: 0.75, points: 700, hp: 4 },
  mob: { hw: 1, hl: 2.4, adv: 16, dmg: 12, skill: 0.8, points: 800, hp: 5, civil: true }, // angry people on a cab, with molotovs
  swat: { hw: 1.1, hl: 2.7, adv: 17, dmg: 16, skill: 0.9, points: 1000, hp: 8 }, // drives ahead and rolls out spikes
  rival: { hw: 0.4, hl: 1.1, adv: 16, dmg: 6, skill: 0.8, points: 350, hp: 2, bike: true, civil: true }, // another gang: they kick
  rage: { hw: 1.1, hl: 3.2, adv: 13, dmg: 11, skill: 0.85, points: 900, hp: 7, civil: true }, // a jeepney driver who has had enough
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function seeded(n) {
  let s = n >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Nitro is rare: a full bottle takes a lot of good riding, a press needs a fifth of it, and it pushes less hard than it did.
// start = in the bottle at first, gain = of everything that fills it, least = needed for a press, push = m/s on top
export const NITRO = { start: 0.2, gain: 0.07, least: 0.2, push: 13 };
const CRUISE = 1.08; // the bike itself, without nitro

export class Sim extends Learn {
  constructor(seed = 1, startStage = 0, up = {}, ride = 'moto', land = 'jungle', way = 'two', plan = null) {
    super();
    this.oneway = way === 'one'; // all four lanes go the rider's way
    startIn(land);
    this.rnd = seeded(seed);
    this.road = new Road(seed);
    this.nextId = 1;
    this.time = 0;
    this.up = { engine: 0, nitro: 0, tires: 0, head: 0, feet: 0, stash: 0, ...up }; // garage levels, 0 to 3
    this.angered = false; // have the police stopped asking?
    this.chase = -1; // seconds since the first red light, -1 before it
    this.startStage = startStage;
    this.stage = 0; // 0 = not wanted yet, 1..6 = STAGES[stage-1]
    this.score = 0;
    this.combo = 0;
    this.comboT = 0;
    this.over = null; // 'wrecked' | 'busted'
    this.stats = { near: 0, takedowns: 0, lights: 0, kamote: 0, topSpeed: 0, bank: 0, apex: 0, wheelie: 0 };
    this.p = { x: 2, d: 70, v: 26, vx: 0, armor: 100, nitro: NITRO.start, boosting: false, inv: 0, bust: 0, calm: 0, wheel: 0, wheelT: 0, wheelRest: 0, load: 0, slip: 0, tip: 0, bank: 0, drag: 0, grind: 0, inner: 0, hot: 0 };
    this.traffic = [];
    this.cops = [];
    this.tanks = [];
    this.mines = [];
    this.strikes = [];
    this.pickups = [];
    this.chopper = null;
    this.events = [];
    this.lightAt = FIRST_LIGHT;
    this.laneT = [2.5, 1.5, 1, 2];
    this.copT = 1.2;
    this.tankT = 0;
    this.missileT = 0;
    this.wrenchT = 20;
    this.nextKamote = 60;
    this.slow = 0; // seconds of slow motion left
    this.cut = 1;
    this.arm();
    this.extras(ride);
    this.trouble();
    this.stunts();
    this.learn(plan);
    this.p.nitro += this.up.nitro * 0.08;
    this.p.grenades += this.up.stash * 2;
    if (this.up.stash > 1) this.p.freezes = 1;
    if (this.up.stash > 2) Object.assign(this.p, { gun: 'smg', ammo: 54 });
    // The quiet opening: cars waiting at the red light, with your lane open.
    this.addTraffic('jeepney', 6, FIRST_LIGHT - 13, 0, 1);
    this.addTraffic('sedan', 6, FIRST_LIGHT - 20.5, 0, 1);
    const w = this.oneway ? 1 : -1;
    this.addTraffic('tricycle', -2, FIRST_LIGHT - w * 12, 0, w);
    this.addTraffic('taxi', -6, FIRST_LIGHT - w * 13, 0, w);
  }

  get mult() { return Math.min(10, 1 + Math.floor(this.combo / 3)); }
  range(a, b) { return a + (b - a) * this.rnd(); }
  pick(list) { return list[Math.floor(this.rnd() * list.length)]; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }

  award(points, label, x, d) {
    const total = Math.round(points * this.mult * this.cut * (1 + this.stars * 0.3) * (1 + this.has('score') * 0.25) * (this.p.mad > 0 ? 2 : 1));
    this.score += total;
    this.emit('score', { points: total, label, x, d });
  }

  addTraffic(kind, x, d, v, dir) {
    const t = { id: this.nextId++, kind, x, d, v, cruise: v || 12, dir, vx: 0, wrecked: 0, passed: d < this.p.d, ...TRAFFIC[kind] };
    this.traffic.push(t);
    return t;
  }

  step(dt, input) {
    if (input.back) return this.goBack();
    if (this.over) return;
    if (this.slow > 0) { this.slow -= dt; dt *= 0.35; }
    this.time += dt;
    const w = this.frozen ? dt * 0.02 : dt; // time freeze: the rider moves on, the world hardly does
    this.stepGround(dt);
    this.stepPlayer(dt, input);
    this.stepRide(dt, w, input);
    this.stepStars(w);
    this.stepLights();
    this.stepDirector(dt, w);
    this.stepTraffic(w);
    this.stepCops(w);
    this.stepTanks(w);
    this.stepBoss(w);
    this.stepWeak(w);
    this.stepChopper(w);
    this.stepStrikes(w);
    this.stepArms(dt, w, input);
    this.stepTrouble(dt, w);
    this.stepPickups();
    this.stepErrands(dt);
    this.stepBust(w);
    this.stepLearn(dt);
  }

  stepPlayer(dt, input) {
    const p = this.p;
    this.flow = (this.flow || 0) + (Math.min(1, this.combo / 24) - (this.flow || 0)) * dt * 1.1; // a long combo makes the bike faster
    const up = this.up, cruise = (1 + this.flow * 0.17) * (this.stage ? STAGES[this.stage - 1].speed : 28) * CRUISE * (1 + up.engine * 0.04) * this.ride.speed * p.slow;
    let target = cruise * (input.y > 0 ? 1.18 : 1);
    if (input.y < 0) target = 12;
    if (p.dry) target = 0; // rolling out
    const free = p.mad > 0 || this.leg === 'brakes'; // costs nothing in Kamote mode and without brakes
    p.boosting = !!input.nitro && (free || p.nitro > (p.boosting ? 0.02 : NITRO.least)) && !p.dry;
    if (p.boosting) { target = cruise + NITRO.push; if (!free) this.stats.burn = (this.stats.burn || 0) + dt, p.nitro = Math.max(0, p.nitro - dt * 0.32 / (1 + this.has('nitro') * 0.6) * (1 - up.nitro * 0.17) / this.ride.nitro); }
    // Bends: without gas the bike slows down by itself, but only just enough for somebody who also steers
    const hold = this.hold, next = this.road.next(p.d);
    if (!(input.y > 0) && !p.boosting) target = Math.min(target, Math.sqrt((next.limit * 1.14) ** 2 * hold + 17 * Math.max(0, next.from + next.ease * 0.4 - p.d)));
    p.v += clamp(target - p.v, (input.y < 0 ? -26 : p.dry ? -4 : -10) * dt, (p.boosting ? 30 : 11 + up.engine * 3) * this.ride.accel * dt);
    p.vx += (clamp(input.x, -1, 1) * (8.5 + p.v * 0.09) * (1 + up.tires * 0.08) * this.ride.turn * (this.mate ? 0.88 : 1) - p.vx) * Math.min(1, dt * (9 + up.tires * 2) * p.grip);
    // Wheelie: hold faster at speed. It pays every second, but the bike turns less.
    // After 4 seconds the front wheel drops and needs a rest, so holding the key forever is no plan.
    p.wheelRest = Math.max(0, p.wheelRest - dt);
    if (p.wheelT > 4) p.wheelRest = 3;
    const rise = input.y > 0 && !p.dry && p.v > 22 && p.inv <= 0 && !p.wheelRest && !p.y && Math.abs(p.load) < 0.3; // not while banking
    p.wheel = clamp(p.wheel + (rise ? dt * 1.8 : -dt * (Math.abs(p.load) < 0.3 ? 3 : 6)), 0, 1);
    if (p.wheel > 0.6) {
      p.wheelT += dt;
      this.stats.wheelie = Math.max(this.stats.wheelie, p.wheelT);
      this.score += p.v * dt * this.mult;
    } else {
      if (p.wheelT > 1.5) this.award(Math.round(p.wheelT * 40), 'WHEELIE', p.x, p.d + 6);
      p.wheelT = 0;
    }
    // Bends: the bike keeps its place on the road by itself, only the player moves it. tip = how far the player leans it over.
    // Leaning into a bend is banking: it holds the speed. Too fast and not leaning in: the tyres squeal and the speed goes.
    const k = this.road.turn(p.d), pull = p.y ? 0 : Math.abs(k) * p.v * p.v / (HOLD * hold); // 1 = all the grip there is
    p.tip += (clamp(input.x, -1, 1) - p.tip) * Math.min(1, dt * 8);
    const into = clamp(p.tip * Math.sign(k) * 1.25, 0, 1), much = pull * into;
    p.load = Math.sign(k) * much;
    p.slip = Math.max(0, pull - 0.72 - 0.55 * into);
    if (p.slip) p.v = Math.max(9, p.v - Math.min(24, p.slip * 26) * dt);
    const side = p.vx * (1 - p.wheel * 0.4) * (1 - 0.62 * Math.min(1, much)); // most of a bank goes into the bend, so it can be held
    p.x += side * dt;
    p.grind = 0;
    if (Math.abs(p.x) > this.edge) {
      p.x = Math.sign(p.x) * this.edge;
      p.vx = 0;
      if (k * p.x < 0 && pull > 0.45 && input.x * p.x > 0.3) { p.grind = 1; p.v = Math.max(9, p.v - 13 * dt); } // steered into the outside rail
    }
    this.stepBank(dt, much);
    this.stepDrive(dt, input);
    p.d += p.v * dt / Math.max(0.65, 1 - k * p.x); // the inside line is shorter
    p.inv = Math.max(0, p.inv - dt);
    p.calm += dt; // the bike slowly recovers while nothing hits it
    if (p.calm > 3) p.armor = Math.min(100, p.armor + dt * (1 + this.has('fix') * 1.3));
    this.stats.topSpeed = Math.max(this.stats.topSpeed, p.v);
    this.oncoming = p.x < -0.4 && !this.oneway;
    this.score += p.v * dt * 0.5 * this.mult * (this.oncoming ? 2 : 1);
    if (this.combo > 0 && (this.comboT -= dt) <= 0) { // riding safe: the combo melts away, half at a time
      this.combo = this.combo > 3 ? this.combo >> 1 : 0;
      if (this.combo) this.comboT = 1.3; else this.emit('comboLost');
    }
  }

  // How much of the full grip this bike has here
  get hold() { return (0.5 + 0.5 * this.p.grip) * (1 + this.up.tires * 0.07) * this.ride.turn * this.heavy; }

  // Everything that fills the bottle comes through here
  juice(n) { this.p.nitro = Math.min(1, this.p.nitro + n * NITRO.gain); }

  // Banking: leaning hard through a bend, slipper on the road, fills the nitro. Close to the inside at its middle pays most.
  stepBank(dt, much) {
    const p = this.p, b = this.road.at(p.d);
    if (b && this.bend !== b) { this.bend = b; p.inner = -9; p.hot = 0; }
    if (b) p.hot = Math.max(p.hot, p.slip); // came in too fast: no perfect line
    if (b && Math.abs(p.d - b.apex) < 6) p.inner = Math.max(p.inner, p.x * b.side);
    const on = b && much > 0.6 && !p.y && !p.grind && p.x * b.side > -5.8 && p.inv <= 0;
    p.drag = clamp(p.drag + (on ? dt * 5 : -dt * 4), 0, 1);
    if (on) {
      p.bank += dt; p.bankT = 0.45;
      this.juice(dt * 0.13 * Math.min(1.3, much));
      this.score += p.v * dt * this.mult;
      this.stats.bank = Math.max(this.stats.bank || 0, p.bank);
    } else if (p.bank && (p.inv > 0 || p.grind || (p.bankT -= dt) <= 0)) {
      const good = p.inv <= 0 && !p.grind;
      if (good && p.bank > 0.6) {
        const line = p.inner > 3.4 && p.hot < 0.45;
        this.addCombo(line ? 2 : 1);
        if (line) { this.juice(0.12); this.stats.apex = (this.stats.apex || 0) + 1; p.armor = Math.min(100, p.armor + 4); }
        this.award(Math.round(p.bank * 12) * 10 + (line ? 300 : 0), line ? 'PERFECT BANKING' : 'BANKING', p.x, p.d + 6);
        this.emit('bank', { line });
      }
      p.bank = 0;
    }
  }

  addCombo(n = 1) { this.combo += n; this.comboT = (4.5 - this.hard * 1.2) * (1 + this.has('combo') * 0.3); this.stats.reach = Math.max(this.stats.reach || 0, this.mult); this.feed(n); }

  hit(damage, source, grace = 1.3) {
    const p = this.p;
    if (p.inv > 0 || this.over || this.wave || p.mad > 0) return false; // nothing hurts in Kamote mode
    p.inv = grace;
    p.calm = 0;
    if (this.shield > 0) { this.shield--; this.emit('shield', { left: this.shield }); return false; }
    this.clean = false; this.stats.hurts = (this.stats.hurts || 0) + 1; this.spoil(source); this.jolt(damage); this.scare();
    if (this.ride.stolen) { // whatever was stolen takes the blow
      this.ride.hp -= damage;
      this.emit('hit', { damage: damage * 0.5, source });
      return true;
    }
    p.armor = Math.max(0, p.armor - damage * (1.35 + this.hard * 0.45 + Math.max(0, this.chase - LATE) / 500) * (1 - this.up.head * 0.1) * this.ride.hurt * (this.stage < 2 ? 0.75 : 1) * (this.lesson ? 0.5 : 1)); // the first wave is for learning
    this.combo = this.has('combo') ? this.combo >> 1 : 0;
    p.nitro = Math.max(0, p.nitro - 0.12);
    this.emit('hit', { damage, source });
    if (p.armor <= 0) { this.over = 'wrecked'; this.emit('over', { why: 'wrecked' }); }
    return true;
  }

  // ---------- Solid things ----------
  bump(x, d, power) { // a knock without damage: noise, sparks, a shake
    if (this.time < (this.bumped || 0)) return;
    this.bumped = this.time + 0.35;
    this.emit('bump', { x, d, power }); this.jolt(power * 4);
  }
  // How the rider touches o: null, 'side' or 'front' (nose or tail)
  touch(o) {
    const p = this.p, r = this.ride, ox = o.hw + r.hw - Math.abs(o.x - p.x), od = o.hl + r.hl - Math.abs(o.d - p.d);
    if (ox <= 0 || od <= 0 || p.hop) return null;
    return ox < 0.38 || ox < od * 0.6 ? 'side' : 'front';
  }
  get edge() { return ROAD_HALF + 0.3 - this.wide * 0.8; }
  // Push the rider out sideways. What stands at the rail gives way instead.
  aside(o) {
    const p = this.p, s = p.x >= o.x ? 1 : -1, x = o.x + s * (o.hw + this.ride.hw);
    p.x = clamp(x, -this.edge, this.edge);
    o.x += p.x - x;
    if (p.vx * s < 2.5) p.vx = s * 2.5;
  }
  // Something too heavy to move: stop at it and slide off along it, whatever the state of the rider
  wall(o, dt) {
    const p = this.p, how = this.touch(o);
    if (!how) return;
    this.bump((o.x + p.x) / 2, (o.d + p.d) / 2, 1);
    if (how === 'side') return this.aside(o);
    const out = o.hw + this.ride.hw + 0.05;
    let s = p.x >= o.x ? 1 : -1;
    if (Math.abs(o.x + s * out) > this.edge) s = -s;
    if (o.d >= p.d) { p.d = o.d - o.hl - this.ride.hl; p.v = Math.min(p.v, Math.max(3, o.v)); }
    else { p.d = o.d + o.hl + this.ride.hl; p.v = Math.max(p.v, o.v); }
    p.x += s * 7 * dt;
    p.vx = s * 7;
  }
  // In the air over a roof: bounce off it instead of sinking in. True = the rider is over it.
  roof(o) {
    const p = this.p, h = TALL[o.kind] || 1.4;
    if (p.y <= 0.9 || !this.touch(o)) return false;
    if (p.air && p.y < h) {
      if (p.vy < 5) this.bump(p.x, p.d, 0.6);
      p.vy = Math.max(p.vy, 6);
      p.y += Math.min(0.35, h - p.y);
    }
    return true;
  }

  // One red light, at the start: running it wakes up the police. After it the road stays free.
  stepLights() {
    const p = this.p;
    if (p.d > this.lightAt) {
      this.stats.lights++;
      this.emit('redlight', { d: this.lightAt });
      this.award(500, 'RED LIGHT', p.x, p.d);
      this.addCombo();
      if (this.chase < 0) this.chase = this.startStage ? STAGES[this.startStage - 1].at : 0;
      this.lightAt = Infinity;
    }
  }

  // The polite beginning
  get asking() { return this.chase >= 0 && this.chase < ASK && !this.angered; }
  provoke() { if (this.asking && !this.lesson) this.angry(); } // the kick of the first lesson is free
  angry() {
    this.angered = true; this.truce = Math.max(this.truce || 0, 3); // time to hear it before the first kick
    for (const c of this.cops) if (c.state === 'signal') { c.state = 'retreat'; c.t = 1.5; }
    this.emit('serious');
  }

  newChopper() { this.chopper = { x: 14, d: this.p.d - 60, y: 16, fireT: 4.5, aimX: this.p.x }; }

  stepDirector(dt, w) {
    const p = this.p;
    if (this.chase >= 0) {
      const asked = this.asking;
      this.chase += w;
      if (asked && !this.asking) this.angry(); else if (!this.angered && this.chase >= ASK) this.angered = true;
      let s = 0;
      while (s < STAGES.length && this.chase >= STAGES[s].at) s++;
      if (s !== this.stage) {
        this.stage = s;
        if (s > 1) this.award(1000, 'SURVIVED THE WAVE', p.x, p.d);
        this.emit('stage', { stage: s });
        this.copT = s === 1 ? 2.5 : 1; // a quiet moment first
        if (s >= 3 && !this.chopper) this.newChopper();
        if (s === 4) this.tankT = 1;
        if (s === 6) this.missileT = 2.5;
      }
      const S = this.crowd || STAGES[s - 1], calm = this.calm > 0 && !this.leg;
      const late = Math.max(0, this.chase - LATE) / 90 + this.hard; // endless ramp after the last wave
      if (!calm && (this.copT -= w) <= 0) {
        const open = ['buggy', 'car', 'moto'].filter((k) => this.cops.filter((c) => c.kind === k).length < S[k] + (late > 1.5 ? 1 : 0));
        if (open.length) this.addCop(open[0]);
        this.copT = this.range(1.8, 3.4) / (1 + late * 0.3 + Math.max(0, this.stars - 2) * 0.12) * (this.boss ? 2 : 1) * (this.leg === 'swarm' ? 0.35 : 1);
      }
      if (s >= 4 && !this.boss && !this.blockAt && (this.tankT -= w) <= 0) {
        this.tankT = (s === 4 ? 10 : 17) / (1 + late * 0.3);
        this.addTank();
      }
      if (s >= 6 && !this.boss && (this.missileT -= w) <= 0) {
        this.strikes.push({ id: this.nextId++, kind: 'missile', x: p.x, d: p.d + p.v * 2.4, t: 2.4, T: 2.4, r: 3.2, locked: false });
        this.emit('missile');
        this.missileT = this.range(6, 9) / (1 + late * 0.35);
      }
    }
    // Everyday traffic
    const density = this.stage ? 1 + Math.min(this.stage, 4) * 0.06 + this.hard * 0.55 + (this.leg === 'rush' ? 0.9 : 0) : 0.6;
    for (let i = 0; i < 4; i++) {
      if ((this.laneT[i] -= dt) > 0) continue;
      const own = LANES[i] > 0 || this.oneway;
      const d = p.d + (own ? 230 : 270);
      let kind = i === 3 && !inCity(d) && this.rnd() < 0.3 ? WORLDS[zoneAt(d)]?.animal || 'carabao' : this.pick(TRAFFIC_BAG);
      if (kind === 'bike') kind = this.pick(BIKERS);
      const hl = TRAFFIC[kind].hl;
      const blocked = Math.abs(d - this.lightAt) < 16
        || this.traffic.some((t) => Math.abs(t.x - LANES[i]) < 2 && Math.abs(t.d - d) < t.hl + hl + 8)
        || this.tanks.some((t) => Math.abs(t.x - LANES[i]) < 3 && Math.abs(t.d - d) < 25);
      if (blocked) { this.laneT[i] = 0.3; continue; }
      const v = ANIMALS.has(kind) ? (kind === 'unicorn' ? 12 : kind === 'bear' || kind === 'bison' || kind === 'demonbull' ? 9 : 6) : RIDES[kind] ? this.range(13, 19) : this.range(9, 14) * (1 + (own ? 0 : this.hard * 0.45));
      this.addTraffic(kind, LANES[i] + this.range(-0.25, 0.25), d, own ? v : -v, own ? 1 : -1).cruise = v;
      this.laneT[i] = this.range(own ? 1.9 : 1.4, own ? 5 : 3.8) / density;
    }
    // Kamote (sweet potatoes) lie on the lane lines, where the lane-splitting is
    if (p.d + 180 > this.nextKamote) {
      const x = this.pick([-4, 0, 4, 4, 0]);
      for (let i = 0; i < 5; i++) this.pickups.push({ id: this.nextId++, kind: 'kamote', x, d: this.nextKamote + i * 7 });
      this.nextKamote += this.range(280, 440);
    }
    if ((this.wrenchT -= dt) <= 0) {
      this.wrenchT = this.range(26, 36);
      if (p.armor < 80) this.pickups.push({ id: this.nextId++, kind: 'wrench', x: this.pick([-4, 0, 4]), d: p.d + 170 });
    }
  }

  wreckTraffic(t, vx) {
    t.wrecked = 0.001;
    t.vx = vx;
    this.emit('crash', { x: t.x, d: t.d });
  }

  stepTraffic(dt) {
    const p = this.p;
    for (const t of this.traffic) {
      if (t.wrecked) {
        t.wrecked += dt;
        t.v *= 1 - Math.min(1, dt * 0.8);
        t.d += t.v * dt;
        t.x += t.vx * dt;
        continue;
      }
      // Stop at the red light, and behind whoever is in front.
      let gap = Infinity;
      if (t.dir > 0 && t.d + t.hl < this.lightAt - 8) gap = this.lightAt - 9 - t.d - t.hl;
      if (t.dir < 0 && t.d - t.hl > this.lightAt + 8) gap = t.d - t.hl - this.lightAt - 9;
      for (const o of this.things) if (o.stop && Math.abs(o.x - t.x) < o.hw + 0.6) { const ahead = (o.d - t.d) * t.dir; if (ahead > 0) gap = Math.min(gap, ahead - o.hl - t.hl - 2.5); }
      for (const o of this.traffic) {
        if (o === t || o.wrecked || Math.abs(o.x - t.x) > 1.6) continue;
        const ahead = (o.d - t.d) * t.dir;
        if (ahead > 0) gap = Math.min(gap, ahead - o.hl - t.hl - 1.8);
      }
      const want = Math.min(t.cruise, gap <= 0 ? 0 : Math.sqrt(12 * gap));
      const now = Math.abs(t.v);
      t.v = (now + clamp(want - now, -14 * dt, 5 * dt)) * t.dir;
      t.d += t.v * dt;
      // Contact with the rider
      const dx = t.x - p.x;
      const dd = t.d - p.d;
      const ox = t.hw + this.ride.hw - Math.abs(dx);
      const how = this.touch(t);
      if (this.roof(t)) {
        if (!t.jumped && p.air) { t.jumped = t.touched = true; p.over++; this.addCombo(); this.award(200, `JUMPED A ${(RIDES[t.kind]?.type || t.kind).toUpperCase()}`, p.x, p.d + 4); }
      } else if (how && p.mad > 0) { t.touched = true; this.blowTraffic(t, (dx >= 0 ? 1 : -1) * 9); t.v = p.v + 6; }
      else if (how) {
        // Always solid. Damage only when the last hit is long enough ago.
        t.touched = true;
        if (how === 'side') {
          this.aside(t);
          if (this.hit(8, 'scrape', 0.7)) { p.vx = -Math.sign(dx) * 5; p.v *= 0.86; } else this.bump((t.x + p.x) / 2, p.d, 0.4);
        } else {
          if (this.hit(RIDES[t.kind] ? 20 : 34, RIDES[t.kind] ? 'motorcycle' : t.kind, 1.7)) p.v *= this.ride.ram ? 0.7 : 0.45;
          else { p.v *= 0.75; this.bump(t.x, t.d, 1); }
          this.wreckTraffic(t, (dx >= 0 ? 1 : -1) * 6);
          t.v = p.v + 9;
          t.d = Math.max(t.d, p.d + this.ride.hl + t.hl); // thrown ahead, never through
        }
      }
      if (!t.passed && dd < -t.hl * 0.5) {
        t.passed = true;
        if (!t.touched && p.inv <= 0 && ox > -0.95 && ox <= 0) {
          this.stats.near++;
          this.addCombo();
          const hair = ox > -0.3;
          if (hair) this.stats.hairs = (this.stats.hairs || 0) + 1;
          this.juice((hair ? 0.2 : 0.1)); // danger is the fuel
          // Faster passes pay more: 50 at 60 km/h, 130 at 140, and double against the traffic
          // and up to double again when nothing but paint fits in between
          const points = Math.round(Math.max(50, p.v * 3.6 - 10) * (ox > -0.3 ? 2 : ox > -0.6 ? 1.4 : 1) / 10) * 10;
          this.award(points * (t.dir < 0 ? 2 : 1), t.dir < 0 ? 'WRONG-WAY PASS' : ox > -0.3 ? 'HAIR-THIN PASS' : 'CLOSE PASS', p.x, p.d + 6);
          this.emit('near', { side: Math.sign(dx) });
        }
      }
    }
    this.traffic = this.traffic.filter((t) => t.d - p.d > -45 && t.d - p.d < 330 && Math.abs(t.x) < 95 && t.wrecked < 2.5);
  }

  addCop(kind) {
    const p = this.p;
    const side = this.rnd() < 0.5 ? -1 : 1;
    this.cops.push({
      id: this.nextId++, kind, ...COPS[kind], x: clamp(p.x + side * 3, -7, 7), vx: 0, d: p.d + (kind === 'mob' ? 85 : -38), v: p.v + (kind === 'mob' ? -8 : 6), side, age: 0,
      state: kind === 'buggy' || kind === 'swat' ? 'lead' : kind === 'mob' ? 'throw' : 'chase', t: kind === 'rage' ? 1.5 : this.range(1.4, 3), mines: kind === 'mob' ? 4 : kind === 'swat' ? 3 : 2, dodge: new Map(),
    });
  }

  killCop(c, label) {
    if (c.dead) return;
    c.dead = true;
    this.stats.takedowns++;
    if (c.ace) { this.stats.aces++; this.award(2500, 'RIVAL DOWN', c.x, c.d); this.giveGun(this.p.d + 90); }
    if (c.civil) this.stats.rivals += c.kind === 'rival'; else this.anger(c.bike ? 0.25 : 0.4);
    this.addCombo(2);
    this.juice(0.15);
    this.emit('boom', { x: c.x, d: c.d, size: c.bike ? 0.7 : 1.1, v: c.v, kind: c.ride || c.kind, cop: c.kind, id: c.id });
    this.award(c.points, label, c.x, c.d);
    // The people on the roof go flying
    if (c.kind === 'mob') for (let i = 0; i < 3; i++) { this.addPed(c.x + (i - 1) * 0.5, c.d, 0, 0); const q = this.peds.at(-1); Object.assign(q, { dead: true, age: 0, y: 2, vx: (this.rnd() - 0.5) * 10, vd: c.v * 0.9 + 3, vy: 7 + this.rnd() * 6, spin: 9 }); }
  }

  // Police mostly follow. They hang back in line behind the rider, close in when the rider slows down or has just been hit,
  // and one after the other, later two at a time, they come alongside to ram. That is the moment to kick.
  stepCops(dt) {
    const p = this.p, slow = p.v < 17, turn = this.cops.filter((c) => !c.flung && ['signal', 'close', 'windup', 'ram'].includes(c.state)).length >= (this.stage > 2 || this.leg === 'swarm' ? 2 : 1), aiming = this.cops.some((c) => !c.dead && !c.flung && (c.state === 'windup' || c.state === 'ram')); // two come close, but only one at a time strikes
    this.truce = Math.max(0, (this.truce ?? 1.5) - dt * (1 + Math.max(0, this.stars - 2) * 0.15));
    let line = 0, busy = turn, pack = 0, struck = aiming;
    const boxed = this.cops.some((c) => c.state === 'front');
    for (const c of [...this.cops]) {
      if (c.dead) continue;
      if (c.flung) { this.stepFlung(c, dt); continue; }
      const rel = c.d - p.d;
      c.age += dt;
      let relT = c.bike ? 0.4 : 0;
      let xT = p.x + c.side * (c.hw + 2.7 + this.wide);
      let grip = 5;
      if (Math.abs(xT) > ROAD_HALF - 0.3 && c.state !== 'signal') { c.side *= -1; xT = p.x + c.side * (c.hw + 2.7 + this.wide); }

      if (c.state === 'flee') { // the rival to catch: fast, but not for ever
        relT = Math.max(1.6, 34 - c.age * 1.5 - (p.boosting ? 16 : 0) - this.flow * 8);
        xT = rel < 7 ? clamp(p.x + c.side * 2.3, -7, 7) : clamp(Math.sin(this.time * 0.8 + c.id) * 5, -6.5, 6.5); grip = 2.2;
        if (c.age > 42) c.state = 'leave';
      } else if (c.state === 'chase' && c.kind === 'rival') { // they race you: in front, weaving, showing off
        relT = 8 + pack * 5 + Math.sin(this.time * 0.6 + c.id) * 5; pack++;
        xT = clamp(Math.sin(this.time * 0.9 + c.id * 2) * 5.5, -7, 7);
        grip = 2.6;
        if (c.age > 34) c.state = 'leave';
        else if ((c.t -= dt) <= 0 && !busy && this.truce <= 2) { c.state = 'close'; c.t = 0.3; busy = true; }
      } else if (c.state === 'chase' && c.kind === 'rage') { // right behind you, all lights on, horn down
        relT = -8 - Math.sin(this.time * 1.3) * 2;
        xT = clamp(p.x, -6.5, 6.5);
        grip = 2.4;
        if (c.age > 30) c.state = 'leave';
        else if ((c.t -= dt) <= 0 && !busy && this.truce <= 3) { c.state = 'close'; c.t = 0.35; busy = true; }
      } else if (c.state === 'front') { // boxing in: one goes ahead and slows down, the others stay behind
        relT = c.t > 3.4 ? 13 : 8.5;
        xT = rel > 5 ? clamp(p.x, -7, 7) : clamp(p.x + c.side * 3.6, -7, 7);
        grip = rel > 5 ? 1.1 : 3; // slower than the rider: there is always a way round
        if (rel > 5 || c.t > 4.4) c.t -= dt * (rel > 5 ? 1 : 0.4);
        if (c.t <= 0) this.retreat(c);
      } else if (c.state === 'chase') {
        relT = slow ? -3.5 : p.calm < 2 ? -5 : -7 - line * 4 - Math.sin(this.time * 0.35 + c.id) * 3;
        line++;
        if (!slow) xT = clamp(p.x * 0.75 + c.side * (1.2 + line * 0.5), -7, 7);
        grip = 2.2;
        if ((c.t -= dt) <= 0 && !busy && this.truce <= 0 && rel > -30) {
          if (this.asking) { c.state = 'signal'; c.side = p.x > 0 ? -1 : 1; c.t = this.range(3.6, 4.8) * (this.teachKick ? 2 : 1); this.emit('signal'); } else if (c.kind === 'car' && !boxed && !this.boss && this.rnd() < 0.45) { c.state = 'front'; c.t = 5; this.truce = 1.5; this.emit('boxin'); } else { c.state = 'close'; c.t = 0.35; }
          busy = true;
        }
      } else if (c.state === 'signal') { // next to the rider, at a distance, with the stop sign up
        relT = 1.3; xT = clamp(p.x + c.side * (c.hw + (this.teachKick ? 1.7 : 3.3) + this.wide), -ROAD_HALF, ROAD_HALF); grip = 3;
        if (rel > -6 && (c.t -= dt) <= 0) { c.state = 'retreat'; c.t = 2; this.truce = 1.5; }
      } else if (c.state === 'close') {
        if (rel < -40) { c.state = 'chase'; c.t = 3; }
        else if (Math.abs(rel) < 2.4 && (c.t -= dt) <= 0 && !struck) { struck = true; c.state = 'windup'; c.t = 0.72 - Math.min(0.22, this.hard * 0.22); this.emit('windup', { kind: c.kind }); }
      } else if (c.state === 'windup') {
        if ((c.t -= dt) <= 0) { c.state = 'ram'; c.t = 0.75; c.ramDir = Math.sign(p.x - c.x) || 1; }
      } else if (c.state === 'ram') {
        xT = c.x + c.ramDir * 4;
        if ((c.t -= dt) <= 0) this.retreat(c);
      } else if (c.state === 'retreat') {
        relT = -16;
        if ((c.t -= dt) <= 0) { c.state = 'chase'; c.t = this.range(1.6, 3.4); c.side = this.rnd() < 0.5 ? -1 : 1; }
      } else if (c.state === 'lead') {
        relT = 21;
        // Overtake on the side, then cut in front.
        xT = rel > 5 ? p.x : clamp(p.x + c.side * 3.4, -7, 7);
        grip = 2.4;
        if (rel > 14 && (c.t -= dt) <= 0) {
          this.mines.push(c.kind === 'swat' ? { id: this.nextId++, x: c.x, d: c.d - 3.4, r: 0.35, hw: 1.9, spike: true } : { id: this.nextId++, x: c.x, d: c.d - 2.5, r: 0.9 });
          this.emit(c.kind === 'swat' ? 'spike' : 'mine');
          c.t = c.kind === 'swat' ? 2.6 : 2.2;
          if (--c.mines <= 0) this.retreat(c);
        }
      } else if (c.state === 'throw') {
        relT = 16;
        xT = rel > 6 ? clamp(p.x + c.side * 3.4, -6.5, 6.5) : clamp(p.x + c.side * 3.8, -7, 7);
        grip = 2.6;
        if (rel > 8 && rel < 34 && (c.t -= dt) <= 0) {
          const T = 1.2;
          this.strikes.push({ id: this.nextId++, kind: 'molotov', from: { x: c.x, d: c.d }, x: clamp(p.x + p.vx * 0.3, -7.5, 7.5), d: p.d + p.v * T, t: T, T, r: 1.8, locked: true });
          this.emit('molotov');
          c.t = this.range(1.3, 2.1);
          if (--c.mines <= 0) c.state = 'leave';
        }
      } else if (c.state === 'leave') relT = -120;

      // Now and then one of them is too fast for a sharp bend and goes straight on
      const b = this.road.at(c.d);
      if (b && c.bend !== b.id && c.d > b.from + b.ease * 0.5) {
        c.bend = b.id;
        if (!c.civil && c.kind !== 'swat' && b.r < 80 && c.v > b.limit * 0.98 && Math.abs(rel) < 40 && !c.wide && this.rnd() < (c.bike ? 0.16 : 0.24)) { c.wide = b.side; c.state = 'retreat'; c.t = 9; this.emit('wide', { x: c.x, d: c.d }); }
      }
      if (c.wide) { xT = -c.wide * 14; grip = 9; if (Math.abs(c.x) > ROAD_HALF) { this.killCop(c, 'MISSED THE TURN'); continue; } }

      // Steer round traffic, if this officer notices it in time.
      if (c.state !== 'ram' && !c.wide) {
        let near = 1.2 * c.v;
        for (const t of [...this.traffic, ...this.tanks, ...this.things]) {
          if (t.kind === 'chicken' || t.kind === 'cone') continue;
          const ahead = t.d - c.d;
          if (t.wrecked || ahead < -t.hl || ahead > near) continue;
          if (Math.abs(t.x - c.x) > t.hw + c.hw + 0.5 && Math.abs(t.x - xT) > t.hw + c.hw + 0.3) continue;
          if (!c.dodge.has(t.id)) c.dodge.set(t.id, this.rnd() < c.skill);
          if (!c.dodge.get(t.id)) continue;
          near = ahead;
          const s = c.x >= t.x ? 1 : -1;
          xT = t.x + s * (t.hw + c.hw + 0.7);
          grip = 8;
        }
      }

      const vT = Math.max(9, p.v + clamp((relT - rel) * 1.7, -12, c.adv));
      c.v += clamp(vT - c.v, -30 * dt, 26 * dt);
      const vxMax = c.state === 'ram' ? 11 : 8.5;
      const vxT = clamp((xT - c.x) * grip, -vxMax, vxMax);
      c.vx += (vxT - c.vx) * Math.min(1, dt * 10);
      c.x = clamp(c.x + c.vx * dt, -ROAD_HALF - 0.4, ROAD_HALF + 0.4);
      c.d += c.v * dt;

      // Contact with the rider
      const dx = c.x - p.x;
      const ox = c.hw + this.ride.hw - Math.abs(dx);
      const how = this.touch(c);
      if (how && !this.roof(c)) {
        const dir = Math.sign(dx) || 1;
        const shoving = p.vx * dir > 3.5;
        if (p.mad > 0) this.killCop(c, 'KAMOTE MODE');
        else if (this.ride.ram && c.bike) this.killCop(c, 'CRUSHED');
        else if (this.asking) { if (c.state === 'signal') { c.state = 'retreat'; c.t = 1.5; this.truce = 1.5; } } // a touch is no attack yet: they only fall back
        else if (c.bike && (p.boosting || (shoving && c.state !== 'ram'))) {
          this.killCop(c, 'TAKEDOWN');
        } else if (c.state === 'ram') {
          if (this.hit(c.dmg, c.kind, 0.9)) this.emit('rammed', { side: dir });
          p.vx = -dir * 11;
          p.v *= 0.9;
          this.retreat(c);
        }
        if (!c.dead) { // both are solid, so both give way
          if (how === 'side') {
            p.x = clamp(p.x - dir * ox * 0.5, -this.edge, this.edge);
            c.x = p.x + dir * (c.hw + this.ride.hw);
            if (Math.abs(p.vx - c.vx) > 3) this.bump((c.x + p.x) / 2, (c.d + p.d) / 2, 0.4);
          } else {
            const ahead = c.d >= p.d ? 1 : -1, v = (c.v + p.v) / 2;
            if (Math.abs(c.v - p.v) > 2.5) this.bump(c.x, (c.d + p.d) / 2, 0.6);
            c.d = p.d + ahead * (c.hl + this.ride.hl);
            c.v = v + ahead * 2.5;
            if (ahead > 0) p.v = Math.min(p.v, v);
          }
        }
      }

      // Crashing into everything else. Officers far behind are off screen, so they are spared.
      if (c.d - p.d > -14) {
        for (const t of this.traffic) {
          if (t.wrecked || Math.abs(t.x - c.x) > t.hw + c.hw - 0.12 || Math.abs(t.d - c.d) > t.hl + c.hl - 0.2) continue;
          this.wreckTraffic(t, Math.sign(t.x - c.x || 1) * 5);
          if (c.kind === 'mob' || c.kind === 'rage') continue; // they do not care
          this.killCop(c, 'CRASHED OUT');
          break;
        }
        if (!c.dead) for (const t of this.tanks) if (!t.dead && Math.abs(t.x - c.x) < t.hw + c.hw - 0.1 && Math.abs(t.d - c.d) < t.hl + c.hl) this.killCop(c, 'HIT THE TANK');
      }
    }
    for (let i = 0; i < this.cops.length; i++) for (let j = i + 1; j < this.cops.length; j++) {
      const a = this.cops[i], b = this.cops[j];
      const o = a.hw + b.hw + 0.2 - Math.abs(a.x - b.x);
      if (o > 0 && Math.abs(a.d - b.d) < a.hl + b.hl) {
        const s = a.x < b.x ? -1 : 1;
        a.x += s * o * 0.5; b.x -= s * o * 0.5;
      }
    }
    this.cops = this.cops.filter((c) => !c.dead && c.d - p.d > -80 && c.d - p.d < 260);
  }

  retreat(c) { if (c.kind === 'swat' || (c.kind === 'buggy' && c.mines <= 0)) { c.state = 'leave'; return; } if (c.state === 'ram' || c.state === 'windup') this.truce = Math.max(0.7, 3.8 - this.stage * 0.5 - this.hard); c.state = 'retreat'; c.t = this.range(0.9, 1.8); }

  addTank() {
    const d = this.p.d + 240;
    if (Math.abs(d - this.lightAt) < 14) return;
    if (this.road.tight(d) || this.road.tight(d - 30) || this.things.some((o) => Math.abs(o.d - d) < 50)) { this.tankT = 0.6; return; } // not behind a blind corner
    const x = this.pick([-4, 4, 0, 5]);
    this.tanks.push({ id: this.nextId++, x, d, v: -4, hw: 1.75, hl: 3.4, fireT: 0.8, aim: 0 });
    this.emit('tank');
  }

  stepTanks(dt) {
    const p = this.p;
    for (const k of this.tanks) {
      k.d += k.v * dt;
      const rel = k.d - p.d;
      if (!(k.y > 0) && rel > 50 && rel < 215 && (k.fireT -= dt) <= 0) {
        k.fireT = 2;
        const T = 1.35;
        this.strikes.push({ id: this.nextId++, kind: 'shell', from: { x: k.x, d: k.d }, x: p.x + p.vx * 0.25, d: p.d + p.v * T, t: T, T, r: 2.9, locked: true });
        this.emit('fire', { x: k.x, d: k.d });
      }
      for (const t of this.traffic) if (!t.wrecked && Math.abs(t.x - k.x) < t.hw + k.hw - 0.15 && Math.abs(t.d - k.d) < t.hl + k.hl) this.wreckTraffic(t, Math.sign(t.x - k.x || 1) * 7);
      if (k.y > 0) { // falling from the chopper
        k.vy -= 14 * dt; k.y += k.vy * dt;
        if (k.y <= 0) { k.y = 0; k.v = -4; this.emit('boom', { x: k.x, d: k.d, size: 0.8, v: 0, kind: 'landing' }); }
        continue;
      }
      if (p.y < 2.4 && this.touch(k)) { { if (this.touch(k) === 'side') this.hit(20, 'tank', 1.2); else if (this.hit(45, 'tank', 1.8)) p.v *= 0.35; this.wall(k, dt); } }
      if (!k.passed && rel < 0) {
        k.passed = true;
        if (p.inv <= 0) { this.addCombo(2); this.award(400, 'PASSED A TANK', p.x, p.d); }
      }
    }
    this.tanks = this.tanks.filter((k) => !k.dead && k.d - p.d > -40);
  }

  stepChopper(dt) {
    const c = this.chopper, p = this.p;
    if (!c) return;
    if (c.fall) {
      c.fall += dt;
      c.y -= (3 + c.fall * 16) * dt;
      c.d += p.v * dt * 0.8;
      if (c.y < 1) { this.chopper = null; this.chopperT = 22; this.emit('boom', { x: c.x, d: c.d, size: 2, v: 0, kind: 'chopper', id: c.id }); this.fuse(c.x, c.d, 6, 6); }
      return;
    }
    const sway = Math.sin(this.time * 0.5) * 7;
    c.x += (p.x * 0.4 + sway - c.x) * Math.min(1, dt * 1.2);
    const ahead = this.carry(dt);
    c.d += (p.d + ahead - c.d) * Math.min(1, dt * 1.5) + p.v * dt * 0.97;
    c.y = 14 + Math.sin(this.time * 1.3) * 0.8;
    c.aimX += (p.x - c.aimX) * Math.min(1, dt * 2.2);
    if (!c.cargo && (c.fireT -= dt) <= 0) {
      c.fireT = this.stage === 3 ? this.range(6.5, 8.5) : this.range(10, 14);
      if (this.stage > 3 && this.rnd() < 0.55) { // bazookas under the chopper: three in a row, to the left, on you, to the right
        for (let i = 0; i < 3; i++) { const T = 1.35 + i * 0.28; this.strikes.push({ id: this.nextId++, kind: 'shell', from: { x: c.x, d: c.d, y: c.y - 1 }, x: clamp(p.x + (i - 1) * 3.4, -7.4, 7.4), d: p.d + p.v * T, t: T, T, r: 2.3, locked: true }); }
        this.emit('salvo');
        return;
      }
      const drift = this.pick([-0.45, 0, 0.45]);
      for (let i = 0; i < 9; i++) {
        const T = 0.95 + i * 0.11;
        this.strikes.push({ id: this.nextId++, kind: 'bullet', x: p.x + drift * (i - 2), d: p.d + p.v * T, t: T, T, r: 0.95, locked: true });
      }
      this.emit('strafe');
    }
  }

  stepStrikes(dt) {
    const p = this.p;
    for (const s of this.strikes) {
      s.t -= dt;
      if (s.kind === 'missile' && !s.locked) {
        s.x += (p.x - s.x) * Math.min(1, dt * 5);
        s.d = p.d + p.v * Math.max(0, s.t);
        if (s.t < 0.65) { s.locked = true; this.emit('lock'); }
      }
      if (s.t > 0) continue;
      const inside = (o, extra) => Math.hypot(o.x - s.x, Math.max(0, Math.abs(o.d - s.d) - (o.hl || 0) * 0.6)) < s.r + extra;
      if (s.kind === 'bullet') {
        this.emit('bullet', { x: s.x, d: s.d });
        if (p.y < 2 && inside(p, 0.25)) this.hit(14, 'chopper', 0.9);
        continue;
      }
      if (s.kind === 'molotov') {
        this.fires.push({ id: this.nextId++, x: s.x, d: s.d, r: 1.8, t: 4 });
        this.emit('burst', { x: s.x, d: s.d });
        if (p.y < 1.5 && inside(p, 0.1)) this.hit(12, 'molotov', 1);
        continue;
      }
      if (s.kind === 'rock') {
        this.emit('rock', { x: s.x, d: s.d, look: s.look, side: Math.sign(s.from.x) });
        if (p.y < 2.5 && inside(p, 0.15)) { if (this.hit(20, { harp: 'a falling harp', meteor: 'a meteor', fireball: 'a fireball', shark: 'a shark' }[s.look] || 'a falling rock', 1.4)) p.v *= 0.7; }
        for (const c of this.cops) if (inside(c, 0.3)) this.killCop(c, { harp: 'HIT BY A HARP', meteor: 'HIT BY A METEOR', fireball: 'HIT BY FIRE', shark: 'EATEN BY A SHARK' }[s.look] || 'HIT BY A ROCK');
        for (const t of this.traffic) if (!t.wrecked && inside(t, 0.2)) this.wreckTraffic(t, Math.sign(t.x - s.x || 1) * 6);
        continue;
      }
      this.emit('boom', { x: s.x, d: s.d, size: 1.6, v: 0, kind: s.kind });
      this.toss(s.x, s.d, s.r + 1);
      if (p.y < 2.5 && inside(p, 0.2 + this.wide * 0.3)) { if (this.hit(s.kind === 'missile' ? 32 : s.kind === 'cracker' ? 15 : 24, s.kind === 'cracker' ? 'fireworks' : s.navy ? 'a battleship' : s.kind, 1.6)) p.v *= 0.6; }
      for (const c of this.cops) if (inside(c, 0.6)) this.killCop(c, 'FRIENDLY FIRE');
      for (const t of this.traffic) if (!t.wrecked && inside(t, 0.4)) this.wreckTraffic(t, Math.sign(t.x - s.x || 1) * 8);
      if (s.kind === 'missile') for (const k of this.tanks) if (!k.dead && inside(k, 0.8)) this.killTank(k);
    }
    this.strikes = this.strikes.filter((s) => s.t > 0);
    for (const m of this.mines) {
      if (m.v) { // a tyre rolling towards the rider
        m.d += m.v * dt; m.x += (m.vx || 0) * dt;
        if (Math.abs(m.x) > 7.2) { m.x = Math.sign(m.x) * 7.2; m.vx *= -1; }
      }
      if (m.spike) { // no explosion: the tyres go flat for a while
        const on = (o, hw) => Math.abs(m.d - o.d) < 1 && Math.abs(m.x - o.x) < m.hw + hw;
        if (p.y < 0.5 && !p.mad && on(p, this.ride.hw)) { m.dead = true; if (this.hit(8, 'spikes', 1)) { p.flat = 3.2; this.emit('flat', { x: p.x, d: p.d }); } }
        for (const c of this.cops) if (!m.dead && c.kind !== 'swat' && c.d < p.d + 12 && on(c, c.hw - 0.2)) { m.dead = true; this.killCop(c, 'RAN OVER SPIKES'); }
        if (m.d < p.d - 20) m.dead = true;
        continue;
      }
      const blow = () => { m.dead = true; if (m.stone) this.emit('rock', { x: m.x, d: m.d }); else this.emit('boom', { x: m.x, d: m.d, size: 0.9, v: 0, kind: 'mine' }); };
      if (p.y < 0.9 && Math.abs(m.d - p.d) < m.r + 0.6 && Math.abs(m.x - p.x) < m.r + 0.2 + this.wide * 0.8) { blow(); if (this.hit(m.stone ? 18 : 24, m.stone ? 'a stone ball' : 'mine', 1.4)) p.v *= 0.65; }
      for (const c of this.cops) if (!m.dead && c.kind !== 'buggy' && c.kind !== 'swat' && Math.abs(m.d - c.d) < c.hl + 0.4 && Math.abs(m.x - c.x) < c.hw + 0.5) { blow(); this.killCop(c, m.stone ? 'FLATTENED' : 'HIT A MINE'); }
      if (m.d < p.d - 20) m.dead = true;
    }
    this.mines = this.mines.filter((m) => !m.dead);
  }

  stepPickups() {
    const p = this.p;
    const pull = this.has('magnet');
    for (const k of this.pickups) {
      if (pull && k.d > p.d - 2 && k.d - p.d < 14 + pull * 10) k.x += (p.x - k.x) * 0.05 * (1 + pull);
      if (Math.abs(k.d - p.d) < 1.6 && Math.abs(k.x - p.x) < (k.item ? 1.8 : 1.25) + this.wide) {
        k.dead = true;
        if (k.item) {
          this.take(k.item);
          this.award(100, DROP_TEXT[k.item], p.x, p.d + 5);
          this.emit('arm', { item: k.item });
        } else if (k.kind === 'kamote') {
          this.stats.kamote++;
          this.juice(0.05);
          this.score += 50 * this.mult;
          this.emit('kamote', { x: k.x, d: k.d });
        } else if (k.kind === 'fuel') this.refuel(0.4, k.x, k.d);
        else {
          p.armor = Math.min(100, p.armor + 35);
          this.emit('repair');
        }
      } else if (k.d < p.d - 12) k.dead = true;
    }
    this.pickups = this.pickups.filter((k) => !k.dead);
  }

  stepBust(dt) {
    const p = this.p;
    const close = this.cops.some((c) => !c.civil && Math.abs(c.d - p.d) < 12);
    p.bust = clamp(p.bust + (close && p.v < 15 ? dt / 2.4 : -dt / 1.5), 0, 1);
    if (p.dry && p.v < 3) { this.over = 'empty'; this.emit('over', { why: 'empty' }); }
    else if (p.bust >= 1) { this.over = 'busted'; this.emit('over', { why: 'busted' }); }
  }
}
