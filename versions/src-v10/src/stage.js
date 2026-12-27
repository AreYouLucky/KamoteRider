// The game's own screen. On a phone held upright it is turned a quarter, so the game always plays sideways,
// also where screen rotation is locked or the page may not turn the screen itself.
const phone = () => matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) <= 600;
export const stage = {
  W: 1, H: 1, turned: false,
  // From a point on the glass to a point in the game
  at(x, y) { return this.turned ? [y, innerWidth - x] : [x, y]; },
};
function measure() {
  stage.turned = phone() && innerHeight > innerWidth;
  [stage.W, stage.H] = stage.turned ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
  document.body.classList.toggle('turned', stage.turned);
  document.body.style.setProperty('--w', `${stage.W}px`);
  document.body.style.setProperty('--h', `${stage.H}px`);
}
measure();
addEventListener('resize', measure);

// Once per visit: the whole screen, sideways. Where the browser does not allow it, the turned stage does the job.
let asked = false;
export function fill() {
  if (asked || !phone()) return;
  asked = true;
  try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); } catch { /* stays as it is */ }
}

// Vibration. iPhones do not offer it to web pages; there the shake and the flash have to do.
export const buzz = {
  can: matchMedia('(pointer: coarse)').matches && typeof navigator.vibrate === 'function',
  on: true, until: 0,
  play(ms, weight = 1) { // a light tick never cuts off a heavy blow
    const now = performance.now();
    if (!this.can || !this.on || (now < this.until && weight < this.weight)) return;
    this.weight = weight;
    this.until = now + (Array.isArray(ms) ? ms.reduce((a, b) => a + b, 0) : ms);
    try { navigator.vibrate(ms); } catch { /* not allowed here */ }
  },
  feel(e, sim) {
    if (e.type === 'hit') this.play(Math.min(220, 45 + e.damage * 4), 3);
    else if (e.type === 'over') this.play([220, 60, 120, 60, 320], 5);
    else if (e.type === 'bump') this.play(25 + e.power * 45, 2);
    else if (e.type === 'eject' || (e.type === 'land' && e.bad)) this.play(120, 3);
    else if (e.type === 'land' || (e.type === 'kick' && e.hit)) this.play(35, 1);
    else if (e.type === 'nuke') this.play([400, 50, 250], 4);
    else if (e.type === 'boom' && Math.abs(e.d - sim.p.d) < 22) this.play(40 + e.size * 40, 2);
  },
};
