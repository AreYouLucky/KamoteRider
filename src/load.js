// The loading screen: the bar, and a pause after each piece of work so that the screen can show it.
const $ = (id) => document.getElementById(id), bar = $('loadbar'), num = $('loadnum'), says = $('loadsays'), now = $('loadnow');
const STEPS = [[0.3, 'Fetching the bikes'], [0.75, 'Calling the police'], [0.86, 'Building the road'], [2, 'Warming up the engine']];
const TIPS = [['Superman', 'In the air, or during a wheelie, press Kick. Let go before you land.'], ['Checkpoints', 'Get there fast and without a hit: both pay extra.'], ['Close passes', 'The thinner the gap, the more it pays.'], ['Two-way traffic', 'The wrong side of the road counts double.'], ['Banking', 'Lean into a bend and your slipper fills the nitro.'], ['Pharaoh\'s staff', 'One bolt, three police.'], ['Bears', 'They have right of way.']];
let tip = Math.floor(Math.random() * TIPS.length), told = -9e9;
const tell = () => { if (!says || performance.now() - told < 2600) return; told = performance.now(); const [a, b] = TIPS[tip++ % TIPS.length]; says.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), b); };
tell();
// While the big files are on their way the bar creeps on
let crept = 0; const creep = setInterval(() => { crept += (0.36 - crept) * 0.035; move(crept); }, 200);
let seen = performance.now();
// The red bar fills while the numbers count up. It only slides, which stays smooth even while the game is being prepared.
export const at = (f) => { clearInterval(creep); move(Math.max(crept, f)); };
function move(f) {
  if (!bar) return;
  f = Math.min(1, f); const n = Math.round(f * 100);
  bar.style.transform = `translateX(${n - 100}%)`; num.textContent = n; num.setAttribute('aria-valuenow', n);
  const say = STEPS.find(([to]) => f < to)[1]; if (now.textContent !== say) now.textContent = say;
  tell();
}
export const breathe = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { seen = performance.now(); r(); }; c.port2.postMessage(0); });
// Lets the screen in only when the work has gone on for a while
export const pace = () => (performance.now() - seen > 24 ? breathe() : null);
export function finish() { const el = document.getElementById('load'); if (!el) return; at(1); el.classList.add('done'); setTimeout(() => el.remove(), 400); }
