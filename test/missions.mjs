import assert from 'node:assert';
import { Missions, jobsOf } from '../src/missions.js';
const box = () => ({ v: null, getItem() { return this.v; }, setItem(_, x) { this.v = x; } });
let d = 20270101; const s = box(), m = new Missions(s, () => d);
const stats = (f) => Object.fromEntries(m.jobs.map((j) => [j.id, j.goal * f]));
assert.equal(new Set(m.jobs.map((j) => j.id)).size, 3);
m.begin(); assert.equal(m.check(stats(0.4)).length, 0); m.end();
const again = new Missions(s, () => d); assert(again.jobs.every((j) => Math.abs(j.had - j.goal * 0.4) < 1e-9), 'progress is kept');
m.begin(); const out = m.check(stats(1)); assert.equal(out.length, 4, 'three jobs and the bonus'); assert.equal(m.check(stats(2)).length, 0, 'paid once'); m.end();
assert(new Missions(s, () => d).jobs.every((j) => j.done));
{ const n = new Missions(s, () => d); n.begin(); assert(n.set === 1 && n.jobs.every((j) => !j.done && !j.now), 'the next three'); assert.equal(new Missions(s, () => d).set, 1, 'and they are kept'); }
d++; m.begin(); assert(m.jobs.every((j) => !j.done && !j.had), 'a new day');
const seen = new Set(); for (let i = 0; i < 400; i++) for (const j of jobsOf(20270101 + i)) { assert(j.text && j.goal && j.pay); seen.add(j.id); }
assert.equal(seen.size, 26, 'every job comes up');
s.v = '{"date":"x"}'; new Missions(s, () => d); s.v = 'nope'; new Missions(s, () => d); new Missions(null);
console.log('missions OK');
