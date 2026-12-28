// Three jobs at a time, paid in coins. Done with all three: the next three come with the next ride. No drawing here.
// how: 'sum' adds up over all rides of the day, 'best' must be done in one ride
const JOBS = [
  { id: 'kicked', how: 'sum', goals: [5, 10, 15], text: (n) => `Kick ${n} police` },
  { id: 'takedowns', how: 'sum', goals: [15, 25, 40], text: (n) => `Take out ${n} police` },
  { id: 'flips', how: 'sum', goals: [2, 3, 5], text: (n) => `Do ${n} backflips` },
  { id: 'jump', how: 'best', goals: [60, 75, 90], text: (n) => `Jump ${n} m far` },
  { id: 'near', how: 'sum', goals: [15, 25, 40], text: (n) => `Pass ${n} cars closely` },
  { id: 'kamote', how: 'sum', goals: [25, 40, 60], text: (n) => `Collect ${n} kamote` },
  { id: 'wrecked', how: 'sum', goals: [10, 20, 30], text: (n) => `Blow up ${n} cars` },
  { id: 'bonks', how: 'sum', goals: [10, 20, 30], text: (n) => `Send ${n} people flying` },
  { id: 'stolen', how: 'sum', goals: [2, 4, 6], text: (n) => `Steal ${n} rides` },
  { id: 'bosses', how: 'sum', goals: [1, 1, 2], text: (n) => (n > 1 ? `Beat ${n} bosses` : 'Beat a boss') },
  { id: 'tanks', how: 'sum', goals: [1, 2, 3], text: (n) => (n > 1 ? `Destroy ${n} tanks` : 'Destroy a tank') },
  { id: 'stars', how: 'best', goals: [3, 4, 5], text: (n) => `Reach ${n} wanted stars` },
  { id: 'apex', how: 'sum', goals: [4, 8, 14], text: (n) => `Ride ${n} perfect lines` },
  { id: 'bank', how: 'best', goals: [2.5, 3, 3.5], text: (n) => `Drag your slipper for ${n} seconds` },
  { id: 'tricks', how: 'sum', goals: [4, 8, 14], text: (n) => `Do ${n} tricks` },
  { id: 'gates', how: 'best', goals: [3, 5, 8], text: (n) => `Pass ${n} checkpoints in one ride` },
  { id: 'slammed', how: 'sum', goals: [5, 10, 18], text: (n) => `Kick ${n} police into something` },
  { id: 'counters', how: 'sum', goals: [3, 6, 12], text: (n) => `Do ${n} counter kicks` },
  { id: 'hairs', how: 'sum', goals: [5, 10, 18], text: (n) => `Do ${n} hair-thin passes` },
  { id: 'reach', how: 'best', goals: [4, 6, 10], text: (n) => `Reach a x${n} combo` },
  { id: 'bare', how: 'best', goals: [1.5, 2.5, 4], text: (n) => `Ride ${n} km without a weapon` },
  { id: 'smashed', how: 'sum', goals: [5, 10, 18], text: (n) => `Smash ${n} things on the road` },
  { id: 'blocks', how: 'sum', goals: [1, 2, 4], text: (n) => (n > 1 ? `Get past ${n} roadblocks` : 'Get past a roadblock') },
  { id: 'goals', how: 'sum', goals: [3, 6, 10], text: (n) => `Reach ${n} goals` },
  { id: 'aces', how: 'sum', goals: [1, 2, 3], text: (n) => (n > 1 ? `Catch ${n} rivals` : 'Catch a rival') },
  { id: 'wheelie', how: 'best', goals: [3, 3.5, 4], text: (n) => `Hold a wheelie for ${n} seconds` },
];
const PAY = [60, 100, 150];
export const ALL_DONE = 150;
const KEY = 'kamote-rider-missions-1';
export const today = (t = new Date()) => t.getFullYear() * 10000 + (t.getMonth() + 1) * 100 + t.getDate();

export function jobsOf(day, set = 0) {
  let s = (day + set * 7919) * 2654435761 >>> 0;
  const rnd = () => { s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 >>> 0; return (s ^ (s >>> 13)) >>> 0; }, left = [...JOBS];
  return PAY.map((pay, lv) => { const j = left.splice(rnd() % left.length, 1)[0], goal = j.goals[lv]; return { id: j.id, how: j.how, goal, pay, text: j.text(goal) }; });
}

export class Missions {
  constructor(store, day = today) { this.store = store; this.day = day; this.load(); }
  load() {
    const d = this.day();
    this.date = d; this.set = 0;
    try { const old = JSON.parse(this.store?.getItem(KEY) || 'null'); if (old?.date === d) this.set = Math.max(0, Math.min(999, old.set | 0)); } catch { /* the first set */ }
    this.jobs = jobsOf(d, this.set).map((j) => ({ ...j, had: 0, now: 0, done: false }));
    this.allPaid = false;
    try {
      const old = JSON.parse(this.store?.getItem(KEY) || 'null');
      if (old?.date === d) { this.jobs.forEach((j, i) => { j.had = j.now = Math.max(0, +old.had?.[i] || 0); j.done = !!old.done?.[i]; }); this.allPaid = !!old.allPaid; }
    } catch { /* nothing saved, or a private window */ }
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ date: this.date, set: this.set, had: this.jobs.map((j) => j.had), done: this.jobs.map((j) => j.done), allPaid: this.allPaid })); } catch { /* this visit only */ } }
  // At the start of a ride: is it a new day?
  begin() { if (this.day() !== this.date) this.load();
    else if (this.allPaid) { this.set++; this.jobs = jobsOf(this.date, this.set).map((j) => ({ ...j, had: 0, now: 0, done: false })); this.allPaid = false; this.save(); } for (const j of this.jobs) j.now = j.had; }
  // While riding. Returns the jobs that were finished just now; pay = coins for them.
  check(stats) {
    const out = [];
    for (const j of this.jobs) {
      if (j.done) continue;
      const v = stats[j.id] || 0;
      j.now = j.how === 'sum' ? j.had + v : Math.max(j.had, v);
      if (j.now >= j.goal) { j.done = true; out.push(j); }
    }
    if (!out.length) return out;
    if (!this.allPaid && this.jobs.every((j) => j.done)) { this.allPaid = true; out.push({ text: 'All missions done', pay: ALL_DONE }); }
    this.save();
    return out;
  }
  end() { for (const j of this.jobs) j.had = Math.min(j.goal, j.now); this.save(); }
}
