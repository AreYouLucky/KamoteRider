// The loading screen: the bar, and a pause after each piece of work so that the screen can show it.
const $ = (id) => document.getElementById(id), bike = $('loadbike'), num = $('loadnum'), says = $('loadsays');
const TIPS = [['Superman', 'In the air, or during a wheelie, press Kick. Let go before you land.'], ['Checkpoints', 'Get there fast and without a hit: both pay extra.'], ['Close passes', 'The thinner the gap, the more it pays.'], ['Two-way traffic', 'The wrong side of the road counts double.'], ['Banking', 'Lean into a bend and your slipper fills the nitro.'], ['Pharaoh\'s staff', 'One bolt, three police.'], ['Bears', 'They have right of way.']];
let tip = Math.floor(Math.random() * TIPS.length), told = -9e9;
const tell = () => { if (!says || performance.now() - told < 2600) return; told = performance.now(); const [a, b] = TIPS[tip++ % TIPS.length]; says.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), b); };
tell();
let seen = performance.now();
// The bike rides from the left edge to the right while the numbers count up
export const at = (f) => { if (!bike) return; f = Math.min(1, f); const lane = bike.parentElement.clientWidth, w = bike.firstElementChild.getBoundingClientRect().width || 150; bike.style.transform = `translateX(${Math.max(0, lane - w * 0.85) * f}px)`; num.textContent = Math.round(f * 100); num.setAttribute('aria-valuenow', Math.round(f * 100)); tell(); };
export const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { seen = performance.now(); r(); }; c.port2.postMessage(0); });
// Lets the screen in only when the work has gone on for a while
export const pace = () => (performance.now() - seen > 24 ? breathe() : null);
export function finish() { const el = document.getElementById('load'); if (!el) return; at(1); el.classList.add('done'); setTimeout(() => el.remove(), 400); }
