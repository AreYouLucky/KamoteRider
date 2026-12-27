import assert from 'node:assert';
const { Sim } = await import(process.argv[2] || '../src/sim.js');
const cop = (x, d) => ({ x, d, state: 'chase', dead: false });
const s = new Sim(3), p = s.p;
s.peds = []; s.traffic = []; s.tanks = []; s.chopper = null; p.x = 0; p.d = 100;
const at = (x, d) => { s.cops = [cop(x, p.d + d)]; return !!s.target(); };
assert(!at(-3, -5) && !at(-0.5, -4) && !at(-6, -2), 'nothing behind on the left');
assert(at(-3, 0) && at(-3, -1) && at(-3, 20), 'beside and ahead on the left');
assert(at(3, -5) && at(3, 0) && at(3, 20), 'the right side is unchanged');
s.cops = [cop(-3, p.d)]; s.shoot(); assert(p.aim.x === -3);
s.cops = []; for (let i = 0; i < 40; i++) { s.step(1 / 60, {}); if (p.aim.x < p.x) assert(p.aim.d >= p.d - 2.5, 'the arm stays at the side'); }
console.log('aim OK');
