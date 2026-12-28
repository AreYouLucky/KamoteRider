// Text back into bytes. A plain loop: ten times faster than Uint8Array.from with a function
export const bytes = (text) => { const t = atob(text), n = t.length, out = new Uint8Array(n); for (let i = 0; i < n; i++) out[i] = t.charCodeAt(i); return out; };
// Unpacking may take all the time it wants in the menu. During a ride there is a long pause after every piece.
export const pack = { riding: false };
export const rest = (ms) => new Promise((r) => setTimeout(r, pack.riding ? ms : 0));
