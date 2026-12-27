// Rules of the shop: prices, saving, and broken or edited saves
import assert from 'node:assert';
import { Garage, COST, PAINT_COST } from '../src/garage.js';
const box = (v) => ({ v, getItem() { return this.v ?? null; }, setItem(_, x) { this.v = x; } });
const s = box(), g = new Garage(s);
assert.equal(g.coins, 0); assert.equal(g.buy('engine'), false); assert.equal(g.usePaint(1), false);
g.earn(COST[0] + PAINT_COST);
assert(g.buy('engine')); assert(g.usePaint(1)); assert.equal(g.coins, 0); assert.equal(g.buy('engine'), false);
assert(g.usePaint(0) && g.usePaint(1), 'owned paint is free');
const again = new Garage(s);
assert.deepEqual([again.coins, again.up.engine, again.paint, again.paints], [0, 1, 1, [0, 1]]);
again.earn(1e5); while (again.buy('engine')); assert.equal(again.up.engine, 3); assert.equal(again.price('engine'), null);
for (const bad of ['nope', 'null', '[]', '{"coins":-5,"up":{"engine":99},"paint":44,"paints":"x"}']) { const b = new Garage(box(bad)); assert(b.coins >= 0 && b.up.engine <= 3 && b.look.paint, bad); }
assert.equal(new Garage(null).coins, 0);
console.log('garage OK');
