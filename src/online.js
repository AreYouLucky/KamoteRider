// The leaderboard in Supabase (supabase/leaderboard.sql). Address and publishable key come from the environment (.env, or the settings in Vercel).
// Vite writes them into the finished game, where anyone can read them: only the publishable key, never a secret one.
// Nothing is sent before the player has chosen a name.
const URL_ = (import.meta.env?.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, ''), KEY = (import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();
const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* only for this visit */ } };
export const cleanName = (s) => s.replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim();

export class Online {
  constructor() { this.name = read('kamote-rider-name'); this.id = read('kamote-rider-id'); }
  get joined() { return this.name.length >= 2; }
  join(name) {
    const n = cleanName(name);
    if (n.length < 2) return false;
    this.name = n; write('kamote-rider-name', n);
    if (!this.id) { this.id = crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)); write('kamote-rider-id', this.id); }
    return true;
  }
  async call(fn, body) {
    if (!URL_ || !KEY) throw new Error('unset');
    let r;
    try { r = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout?.(9000) }); } catch { throw new Error('offline'); }
    if (!r.ok) throw new Error(r.status === 404 ? 'missing' : 'refused');
    return r.json();
  }
  send(ride) { return this.call('kamote_submit', { p_player: this.id, p_name: this.name, p_score: ride.score, p_metres: ride.metres, p_secs: ride.secs, p_ride: ride.ride }); }
  top(today) { return this.call('kamote_top', { p_player: this.id || null, p_today: today }); }
}
export const WHY = {
  unset: 'The leaderboard is not connected. Its Supabase settings are missing on this website.',
  offline: 'The leaderboard cannot be reached from here. It works on the game’s own website, with internet.',
  missing: 'The leaderboard is not set up yet.',
  refused: 'The leaderboard did not answer. Try again later.',
};
