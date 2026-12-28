import { RIDES } from './extra.js';
import { STARTS } from './lands.js';
// What coins buy, and what the player owns. No drawing here.
export const COST = [150, 450, 1000];
// levels[0] is what every kamote starts with
export const PARTS = [
  { id: 'engine', name: 'Engine', does: 'Faster', levels: ['Stock 110', 'Loud pipe', 'Big bore 150', 'Twin race pipes'] },
  { id: 'nitro', name: 'Nitro', does: 'Burns longer', levels: ['Small can', 'Blue bottle', 'Two bottles', 'Rocket fuel'] },
  { id: 'tires', name: 'Tires', does: 'Turns quicker', levels: ['Thin and bald', 'Yellow rims', 'Sticky tires', 'Gold racing rims'] },
  { id: 'head', name: 'Head', does: 'Less damage', levels: ['Just hair', 'Rice pot', 'Half helmet', 'Full helmet'] },
  { id: 'feet', name: 'Feet', does: 'Kicks farther', levels: ['Slippers', 'Sneakers', 'Work boots', 'Steel boots'] },
  { id: 'stash', name: 'Stash', does: 'Start with more weapons', levels: ['Only your feet', '2 grenades', '4 grenades, a time freeze', '6 grenades, a freeze, a machine gun'] },
];
export const PAINTS = [['Red', '#d8340f'], ['Blue', '#1f63d0'], ['Green', '#1f9a4c'], ['Yellow', '#f0b414'], ['Pink', '#e0479a'], ['Black', '#1b1c22']];
export const PAINT_COST = 80;
// The bikes for sale, cheapest first
export const BIKES = Object.keys(RIDES).filter((id) => RIDES[id].price !== null);
// Rides from before the game was all motorcycles: whoever bought one gets the coins back
const GONE = { tricycle: 500, carabao: 800, jeepney: 1200 };

const KEY = 'kamote-rider-garage-1';
const fresh = () => ({ coins: 0, paint: 0, paints: [0], ride: 'moto', rides: ['moto'], land: 'jungle', way: 'two', up: Object.fromEntries(PARTS.map((p) => [p.id, 0])) });
const whole = (v, max) => Math.min(max, Math.max(0, Math.floor(+v || 0)));

export class Garage {
  constructor(store) {
    this.store = store;
    Object.assign(this, fresh());
    try {
      const old = JSON.parse(store?.getItem(KEY) || '{}');
      this.coins = whole(old.coins, 1e9);
      for (const p of PARTS) this.up[p.id] = whole(old.up?.[p.id], COST.length);
      this.paints = [...new Set([0, ...(Array.isArray(old.paints) ? old.paints : []).filter((i) => PAINTS[i])])];
      this.paint = this.paints.includes(old.paint) ? old.paint : 0;
      const had = Array.isArray(old.rides) ? old.rides : [];
      this.rides = BIKES.filter((id) => id === 'moto' || had.includes(id));
      this.ride = this.rides.includes(old.ride) ? old.ride : 'moto';
      this.land = STARTS.includes(old.land) ? old.land : 'jungle';
      this.way = old.way === 'one' ? 'one' : 'two';
      this.refund = Object.keys(GONE).reduce((n, id) => n + (had.includes(id) ? GONE[id] : 0), 0);
      if (this.refund) this.earn(this.refund); // saves too, so it is paid once
    } catch { /* nothing saved yet, or a private window */ }
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ coins: this.coins, paint: this.paint, paints: this.paints, ride: this.ride, rides: this.rides, land: this.land, way: this.way, up: this.up })); } catch { /* kept for this visit only */ } }
  // Coins of one ride: the better the score, the more, without making early rides worthless
  static earned(sim) { return Math.round(Math.sqrt(Math.max(0, sim.score))) + sim.stats.kamote * 2 + sim.stats.goals * 20 + (sim.stats.tips || 0); }
  // The country the next ride starts in: each tap goes to the next one
  nextLand() { this.land = STARTS[(STARTS.indexOf(this.land) + 1) % STARTS.length]; this.save(); }
  nextWay() { this.way = this.way === 'two' ? 'one' : 'two'; this.save(); }
  earn(n) { this.coins += n; this.save(); }
  price(id) { return COST[this.up[id]] ?? null; }
  buy(id) {
    const c = this.price(id);
    if (c === null || c > this.coins) return false;
    this.coins -= c;
    this.up[id]++;
    this.save();
    return true;
  }
  usePaint(i) {
    if (!this.paints.includes(i)) {
      if (this.coins < PAINT_COST) return false;
      this.coins -= PAINT_COST;
      this.paints.push(i);
    }
    this.paint = i;
    this.save();
    return true;
  }
  useRide(id) {
    if (!BIKES.includes(id)) return false;
    if (!this.rides.includes(id)) {
      if (this.coins < RIDES[id].price) return false;
      this.coins -= RIDES[id].price;
      this.rides.push(id);
    }
    this.ride = id;
    this.save();
    return true;
  }
  get look() { return { ...this.up, paint: PAINTS[this.paint][1], bike: this.ride }; }
  get canBuy() { return PARTS.some((p) => this.price(p.id) !== null && this.price(p.id) <= this.coins); }
}
