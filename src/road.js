// Where the road goes: straights, sweepers, chicanes and hairpins, laid out from the seed of the ride. No drawing here.
// The rules count d metres along the road and x metres across it. This file knows what that looks like from above.
import { START, landOf, inCity } from './lands.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (f) => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
export const STEP = 3; // metres from one stored point to the next
export const HOLD = 17; // how hard tyres hold sideways, in metres per second per second. Speed limit of a bend = sqrt(HOLD * radius)

// Kinds of bend: radius, how far it turns in degrees, how many in a row (left and right in turn)
const BENDS = {
  corner: { r: [27, 34], a: [78, 92], n: 1 }, hairpin: { r: [23, 28], a: [135, 165], n: 1 }, chicane: { r: [42, 55], a: [34, 48], n: 3 },
  esses: { r: [52, 72], a: [50, 75], n: 3 }, sweeper: { r: [95, 140], a: [40, 70], n: 1 }, fast: { r: [150, 210], a: [28, 45], n: 2 }, bend: { r: [58, 78], a: [55, 85], n: 1 },
};
// What each place has, and how long its straights are
const MAP = {
  city: [['corner', 'corner', 'chicane'], [45, 90]], jungle: [['esses', 'bend', 'sweeper', 'corner'], [40, 90]], desert: [['sweeper', 'fast', 'bend', 'corner'], [70, 150]],
  sea: [['sweeper', 'esses', 'bend'], [50, 110]], snow: [['bend', 'esses', 'sweeper'], [50, 100]], highway: [['fast', 'sweeper', 'chicane', 'bend'], [70, 150]],
  canyon: [['esses', 'corner', 'chicane', 'hairpin'], [35, 75]], base: [['corner', 'chicane', 'bend'], [50, 90]], mud: [['bend', 'corner', 'esses'], [45, 95]],
  usa: [['fast', 'sweeper', 'corner', 'chicane'], [70, 140]], russia: [['bend', 'sweeper', 'corner'], [55, 110]], china: [['esses', 'hairpin', 'bend', 'chicane'], [40, 85]], egypt: [['sweeper', 'corner', 'bend', 'fast'], [60, 120]],
  alien: [['sweeper', 'esses', 'corner', 'fast'], [60, 120]], heaven: [['sweeper', 'fast', 'esses'], [70, 130]], hell: [['corner', 'chicane', 'hairpin', 'esses'], [45, 95]], rainbow: [['esses', 'sweeper', 'bend', 'fast'], [55, 110]],
  ocean: [['sweeper', 'fast', 'sweeper', 'bend'], [70, 130]],
  mountain: [['hairpin', 'esses', 'hairpin', 'bend'], [40, 80]],
};
const MOST = 1.45; // the road never turns further than this from its first direction (83 degrees), so it cannot cross itself

export class Road {
  constructor(seed = 1) {
    let s = (seed ^ 0x51ab37) >>> 0;
    this.rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    this.bends = []; this.end = START + 70; this.dir = 0; this.last = '';
    this.pts = [{ x: 0, f: 0, a: 0, l: Infinity, r: Infinity }]; this.sure = 0;
  }
  range([a, b]) { return a + (b - a) * this.rnd(); }

  // ---------- The plan ----------
  plan(to) {
    while (this.end < to) {
      const land = inCity(this.end + 40) ? 'city' : landOf(this.end + 40), [kinds, gap] = MAP[land];
      let kind = kinds[Math.floor(this.rnd() * kinds.length)];
      if (kind === this.last && this.rnd() < 0.7) kind = kinds[Math.floor(this.rnd() * kinds.length)];
      this.last = kind;
      const B = BENDS[kind], n = B.n;
      let from = this.end + this.range(gap), side = this.dir > 0.35 ? -1 : this.dir < -0.35 ? 1 : this.rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        const r = this.range(B.r), room = MOST - this.dir * side, a = Math.min(this.range(B.a) * Math.PI / 180, room);
        if (a > 0.3) {
          const ease = Math.min(clamp(r * 0.42, 14, 34), a * r * 0.9), len = a * r + ease; // the bend tightens and opens over `ease` metres
          this.bends.push({ id: this.bends.length, from, to: from + len, ease, side, r, k: side / r, angle: a, kind, land, apex: from + len / 2, limit: Math.sqrt(HOLD * r) });
          this.dir += side * a; from += len + (n > 1 ? 6 : 0);
        }
        side = -side;
      }
      this.end = from;
    }
  }
  // How much the road turns here, in radians per metre, right is +
  turn(d) {
    this.plan(d + 60);
    const b = this.at(d);
    return b ? b.k * soft(Math.min(d - b.from, b.to - d) / b.ease) : 0;
  }
  // The bend at d, or null
  at(d) { const b = this.next(d); return b && b.from <= d ? b : null; }
  // The bend at d or the first one after it
  next(d) {
    this.plan(d + 400);
    let i = this.i || 0;
    if (i > 0 && this.bends[i - 1].to > d) i = 0;
    while (this.bends[i].to <= d) i++;
    this.i = i;
    return this.bends[i];
  }
  // Sharp enough that nothing should lie in wait there
  tight(d) { const b = this.at(d); return !!b && b.r < 60; }

  // ---------- Seen from above ----------
  rise(d) { const k = soft((d - 260) / 220); return -k * (40 * Math.sin(d / 210 + 2) + 1.8 * Math.sin(d / 47)); }
  // Points every STEP metres: x to the right, f forward, a = direction. l and r = how much room there is beside it
  // before the land belongs to another part of the road.
  trace(n) {
    const P = this.pts;
    while (P.length <= n + 90) {
      const i = P.length - 1, q = P[i], k = (this.turn(i * STEP + STEP * 0.25) + this.turn(i * STEP + STEP * 0.75)) / 2, a = q.a + k * STEP, m = (q.a + a) / 2;
      P.push({ x: q.x + Math.sin(m) * STEP, f: q.f + Math.cos(m) * STEP, a, l: Infinity, r: Infinity });
    }
    for (; this.sure <= n; this.sure++) {
      const i = this.sure, p = P[i], c = Math.cos(p.a), s = Math.sin(p.a);
      let l = 3000, r = 3000;
      for (let j = Math.max(0, i - 90); j <= i + 90; j++) {
        if (j === i) continue;
        const dx = P[j].x - p.x, df = P[j].f - p.f, side = dx * c - df * s;
        if (Math.abs(side) < 1e-3) continue;
        const room = (dx * dx + df * df) / (2 * Math.abs(side));
        if (side > 0) r = Math.min(r, room); else l = Math.min(l, room);
      }
      p.l = Math.max(15, l * 0.93); p.r = Math.max(15, r * 0.93);
    }
  }
  heading(d) { const i = Math.max(0, d) / STEP, n = Math.floor(i), f = i - n; this.trace(n + 1); return this.pts[n].a + (this.pts[n + 1].a - this.pts[n].a) * f; }

  // The road around the rider as numbers for the graphics chip: the rider at d is the middle and looks straight ahead.
  // out = COUNT times x, forward, direction, height; then COUNT times room on the left, room on the right.
  look(d, out, count) {
    const back = 12, i0 = Math.floor(Math.max(0, d) / STEP) - back, at = Math.max(0, d) / STEP, n = Math.floor(at), f = at - n;
    this.trace(i0 + count);
    const P = this.pts, a = P[n], b = P[n + 1], dir = a.a + (b.a - a.a) * f, turn = (b.a - a.a) * STEP * 0.5 * f * (1 - f);
    const cx = a.x + (b.x - a.x) * f - turn * Math.cos(dir), cf = a.f + (b.f - a.f) * f + turn * Math.sin(dir), c = Math.cos(dir), s = Math.sin(dir), h = this.rise(d), up = this.rise(d + 0.5) - this.rise(d - 0.5);
    for (let k = 0; k < count; k++) {
      const i = i0 + k, p = P[Math.max(0, i)], under = Math.min(0, i) * STEP, dx = p.x - cx, df = p.f + under - cf, away = i * STEP - d;
      out[k * 4] = dx * c - df * s; out[k * 4 + 1] = dx * s + df * c; out[k * 4 + 2] = p.a - dir; out[k * 4 + 3] = this.rise(i * STEP) - h - up * away;
      out[(count + k) * 4] = p.l; out[(count + k) * 4 + 1] = p.r;
    }
    return { first: i0 * STEP, dir };
  }
}
// Land beside the road is pressed together where two parts of the road come close
export function press(x, room) {
  const w = Math.abs(x), k = Math.min(11, room * 0.6);
  if (w <= k) return 1;
  const m = room - k, t = w - k;
  return (k + t / Math.cbrt(1 + (t / m) ** 3)) / w;
}
