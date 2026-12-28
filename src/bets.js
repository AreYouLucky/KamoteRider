// A bet on the next ride with coins from the garage. Game coins only. The coins go in when the ride starts, a won bet pays back double. No drawing here.
export const STAKES = [25, 50, 100];
const KEY = 'kamote-rider-bets-1', at = (n) => (s) => `${Math.min(n, s.gates || 0)}/${n}`;
const before = (n, id, k) => ({ won: (s) => (s[id] || 0) >= k, lost: (s) => (s.gates || 0) >= n && (s[id] || 0) < k, now: (s) => `${Math.min(k, Math.floor(s[id] || 0))}/${k}` });
export const BETS = {
  dry: { text: 'No nitro until checkpoint 5', short: 'No nitro', won: (s) => s.gates >= 5, lost: (s) => s.gates < 5 && s.burn > 0, now: at(5) },
  kicks: { text: 'Kick 12 police before checkpoint 6', short: 'Kick police', ...before(6, 'kicked', 12) },
  clean: { text: 'Checkpoint 4 with 4 hits or less', short: 'Hits', won: (s) => s.gates >= 4 && !(s.hurts > 4), lost: (s) => s.hurts > 4, now: (s) => `${s.hurts || 0}/4` },
  parcel: { text: 'Deliver 3 packages before checkpoint 6', short: 'Deliver', ...before(6, 'delivered', 3) },
  far: { text: 'Reach checkpoint 7', short: 'Checkpoint', won: (s) => s.gates >= 7, lost: () => false, now: at(7) },
  hide: { text: 'Lose the police before checkpoint 5', short: 'Lose the police', ...before(5, 'escapes', 1) },
};
const IDS = Object.keys(BETS);

export class Bets {
  constructor(store) {
    this.store = store; this.round = 0; this.pick = null; this.live = null; this.last = null;
    try { this.round = Math.max(0, Math.min(1e6, JSON.parse(store?.getItem(KEY) || '0') | 0)); } catch { /* the first three */ }
  }
  get offers() { return [0, 1, 2].map((i) => IDS[(this.round + i * 2) % IDS.length]); } // three different ones, new ones after every bet
  choose(id, stake, coins) { // the same one again takes it back
    if (!this.offers.includes(id) || !STAKES.includes(stake) || stake > coins || (this.pick?.id === id && this.pick.stake === stake)) this.pick = null;
    else this.pick = { id, stake };
    return this.pick;
  }
  // Start of a ride: pays the coins in
  begin(garage) {
    this.live = this.last = null;
    const b = this.pick; this.pick = null;
    if (!b || b.stake > garage.coins) return;
    garage.earn(-b.stake); this.live = b; this.round++;
    try { this.store?.setItem(KEY, JSON.stringify(this.round)); } catch { /* this visit only */ }
  }
  // After every step. Says 'betwon' or 'betlost' once
  check(stats, garage, over = false) {
    const b = this.live, B = b && BETS[b.id]; if (!b) return null;
    const won = B.won(stats); if (!won && !over && !B.lost(stats)) return null;
    this.live = null; this.last = { ...b, won };
    if (won) garage.earn(b.stake * 2);
    return won ? 'betwon' : 'betlost';
  }
  line(stats) { return this.live ? `${BETS[this.live.id].short} ${BETS[this.live.id].now(stats)}` : ''; }
}
