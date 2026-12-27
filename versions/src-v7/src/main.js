import '@fontsource/bungee/latin-400.css';
import '@fontsource/barlow-condensed/latin-600.css';
import './style.css';
import { Sim, STAGES } from './sim.js';
import { View } from './view.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { GUNS } from './arms.js';
import { Garage as Shop, PARTS, PAINTS, PAINT_COST } from './garage.js';

const $ = (id) => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const query = new URLSearchParams(location.search);
const startStage = Math.min(6, Math.max(0, +query.get('wave') || 0)); // ?wave=4 starts at the tanks

await document.fonts.load('400 40px Bungee').catch(() => {}); // the shop signs are painted with it
const view = new View($('game'), touch);
const sound = new Sound();
const input = new Input($('pads'), $('game'));
const best = {
  get() { try { return +localStorage.getItem('kamote-rider-best-5') || 0; } catch { return this.v || 0; } },
  set(v) { this.v = v; try { localStorage.setItem('kamote-rider-best-5', v); } catch { /* private window: keep it for this visit */ } },
};
const num = (n) => Math.floor(n).toLocaleString('en-US');

let store = null;
try { store = localStorage; } catch { /* storage is switched off */ }
const garage = new Shop(store);
let sim = new Sim(Date.now() & 0xffff, startStage, garage.up);
let mode = 'menu'; // menu | ride | pause | end
let endT = 0;
view.setRider(garage.look);
view.reset();

const GFX = ['auto', 'best', 'fast'];
let gfx = 'auto';
function graphics(mode) {
  gfx = mode;
  view.setGraphics(mode);
  $('gfx').lastElementChild.textContent = { auto: 'Auto', best: 'Best', fast: 'Fast' }[mode];
  try { localStorage.setItem('kamote-rider-graphics', mode); } catch { /* not remembered */ }
}
try { const old = localStorage.getItem('kamote-rider-graphics'); if (GFX.includes(old) && old !== 'auto') graphics(old); } catch { /* keep auto */ }
$('gfx').addEventListener('click', () => graphics(GFX[(GFX.indexOf(gfx) + 1) % 3]));

let eyes = false;
function setView(on) {
  eyes = view.eyes = on;
  document.body.classList.toggle('eyes', on);
  $('eyes').lastElementChild.textContent = on ? 'Rider' : 'Behind';
}
// Every visit starts behind the rider
$('eyes').addEventListener('click', () => setView(!eyes));
$('cam').addEventListener('click', () => setView(!eyes));

const ARMS = {
  smg: ['Machine gun', 'Hold F to shoot', 'Hold Fire to shoot'], bazooka: ['Bazooka', 'F fires. One hit, big hole.', 'Fire. One hit, big hole.'], rocket: ['Homing rockets', 'F fires. They find the target.', 'Fire. They find the target.'],
  grenade: ['Grenades', 'Throw with G', 'Throw with Bomb'], freeze: ['Time freeze', 'Press T when it gets hot', 'Tap Freeze when it gets hot'], nuke: ['Nuke', 'Press N. That is all.', 'Tap Nuke. That is all.'],
};
const ZONES = { highway: ['Province road', 'Open road. Go fast.'], sea: ['Seaside', 'Sand, sun and sirens.'], mountain: ['Mountain road', 'Tight curves. Mind the rock.'], base: ['Secret military base', 'You should not be here. Take everything.'], city: ['Back in the city', 'Red light ahead. You know what to do.'] };
const icons = [...$('waves').children];
function banner(title, text, kind = '') {
  const b = $('banner');
  b.className = '';
  void b.offsetWidth;
  b.className = `show ${kind}`;
  b.innerHTML = '';
  b.append(Object.assign(document.createElement('strong'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text }));
}
function note(text, x, y, big) {
  const n = Object.assign(document.createElement('div'), { className: big ? 'note big' : 'note', textContent: text });
  n.style.left = `${Math.min(innerWidth - 90, Math.max(90, x))}px`;
  n.style.top = `${Math.min(innerHeight * 0.8, Math.max(innerHeight * 0.28, y))}px`;
  $('notes').append(n);
  setTimeout(() => n.remove(), 900);
}

function begin() {
  sim = new Sim((Math.random() * 1e9) | 0, startStage, garage.up);
  view.reset();
  input.clear();
  sound.wake();
  mode = 'ride';
  menu.hidden = true;
  view.shop = false;
  back = 'home';
  $('hud').hidden = false;
  $('notes').replaceChildren();
  $('banner').className = '';
  icons.forEach((i) => (i.className = ''));
  document.body.classList.remove('frozen');
  document.activeElement?.blur();
  banner('Red light ahead', 'You are a kamote. Do not stop.');
}

// Menus: one screen at a time
const menu = $('menu');
let back = 'home';
function show(screen) {
  const was = menu.dataset.screen;
  if (screen === 'back') screen = back;
  else if (['garage', 'how', 'settings'].includes(screen)) back = was;
  if ((screen === 'garage' || screen === 'home') && mode === 'end') { // away from the wreck, back to a whole bike
    sim = new Sim(Date.now() & 0xffff, startStage, garage.up);
    view.reset();
    mode = 'menu';
    back = 'home';
  }
  menu.hidden = false;
  menu.dataset.screen = screen;
  view.shop = screen === 'garage';
  money();
  if (screen === 'garage') shelves();
  const first = menu.querySelector(`#${screen} .main`) || menu.querySelector(`#${screen} button`);
  first?.focus({ preventScroll: true });
}
function money() {
  for (const el of document.querySelectorAll('[data-coins]')) el.textContent = num(garage.coins);
  for (const el of document.querySelectorAll('[data-best]')) el.textContent = num(best.get());
  for (const el of document.querySelectorAll('.dot')) el.hidden = !garage.canBuy;
}
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
function shelves() {
  $('paints').replaceChildren(...PAINTS.map(([name, color], i) => {
    const mine = garage.paints.includes(i), b = make('button', { textContent: mine ? '' : PAINT_COST, className: i === garage.paint ? 'on' : '', disabled: !mine && garage.coins < PAINT_COST });
    b.style.background = color;
    b.setAttribute('aria-label', mine ? `Paint ${name}` : `Buy paint ${name}, ${PAINT_COST} coins`);
    b.onclick = () => garage.usePaint(i) && bought('paints', i);
    return b;
  }));
  $('parts').replaceChildren(...PARTS.map((p, n) => {
    const lv = garage.up[p.id], c = garage.price(p.id);
    const b = make('button', { className: c === null ? '' : 'coin', textContent: c === null ? 'Best' : num(c), disabled: c === null || c > garage.coins });
    if (c !== null) b.setAttribute('aria-label', `Buy ${p.levels[lv + 1]} for ${c} coins`);
    b.onclick = () => garage.buy(p.id) && bought('parts', n);
    return make('li', {}, make('h3', {}, p.name, ...[1, 2, 3].map((k) => make('i', { className: k <= lv ? 'got' : '' }))),
      make('p', { textContent: c === null ? p.levels[lv] : `${p.does}. Next: ${p.levels[lv + 1]}` }), b);
  }));
}
function bought(list, n) {
  view.setRider(garage.look);
  sound.wake();
  sound.handle({ type: 'arm' }, sim);
  money();
  shelves();
  const b = $(list).children[n];
  (b.matches('button') ? b : b.querySelector('button')).focus({ preventScroll: true });
}

function pause(on) {
  if (on && mode === 'ride') {
    mode = 'pause';
    show('paused');
  } else if (!on && mode === 'pause') {
    mode = 'ride';
    input.clear();
    menu.hidden = true;
    sound.wake();
  }
}

function finish() {
  mode = 'end';
  const score = Math.floor(sim.score), old = best.get(), s = sim.stats, coins = Shop.earned(sim), record = score > old && !startStage;
  if (!startStage) { garage.earn(coins); if (record) best.set(score); } // practice rides (?wave=) do not count
  $('hud').hidden = true;
  $('title').textContent = sim.over === 'busted' ? 'Busted' : sim.over ? 'Wrecked' : 'Ride over';
  $('text').textContent = record && old ? 'New best score!' : sim.over === 'busted' ? 'Too slow with police beside you.' : sim.over ? 'The bike is finished. The police are not.' : 'You went home early.';
  $('text').className = record && old ? 'good' : '';
  $('fscore').textContent = num(score);
  $('fcoins').textContent = `+${num(startStage ? 0 : coins)}`;
  const rows = [['Best', num(Math.max(old, startStage ? 0 : score))], ['Distance', `${(sim.p.d / 1000).toFixed(1)} km`], ['Police taken out', s.takedowns], ['Cars blown up', s.wrecked], ['People sent flying', s.bonks], ['Longest jump', `${Math.round(s.jump)} m`], ['Backflips', s.flips]];
  $('rows').replaceChildren(...rows.flatMap(([k, v]) => [make('dt', { textContent: k }), make('dd', { textContent: v })]));
  show('result');
}

function onEvent(e) {
  view.handle(e, sim);
  sound.handle(e, sim);
  if (e.type === 'stage') {
    const S = STAGES[e.stage - 1];
    banner(S.name, S.tip, 'alert');
    icons.forEach((el, i) => (el.className = i < e.stage - 1 ? 'past' : i === e.stage - 1 ? 'now' : ''));
  } else if (e.type === 'score') {
    const at = view.toScreen(e.x, e.d);
    if (at.ok) note(`${e.label} +${num(e.points)}`, at.x, at.y, e.points >= 500);
  } else if (e.type === 'hit') {
    $('flash').className = '';
    void $('flash').offsetWidth;
    $('flash').className = 'on';
  } else if (e.type === 'arm') banner(ARMS[e.item][0], touch ? ARMS[e.item][2] : ARMS[e.item][1], 'gift');
  else if (e.type === 'zone') banner(...ZONES[e.zone], e.zone === 'base' ? 'alert' : '');
  else if (e.type === 'cargo') banner('Tank delivery', 'The chopper is bringing one. Shoot it down first.', 'alert');
  else if (e.type === 'jump' && jumps++ < 3) banner('Airborne', touch ? 'Hold Wheelie for a backflip' : 'Hold W for a backflip');
  else if (e.type === 'mob') banner('Angry mob', 'They throw molotovs. Shoot their cab.', 'alert');
  else if (e.type === 'freeze' || e.type === 'thaw') { document.body.classList.toggle('frozen', e.type === 'freeze'); $('banner').className = ''; }
  else if (e.type === 'nuke') { $('white').className = ''; void $('white').offsetWidth; $('white').className = 'on'; }
  else if (e.type === 'over') {
    document.body.classList.remove('frozen');
    mode = 'end';
    endT = 1.9;
  }
}

let shown = {}, jumps = 0;
function text(id, v) { if (shown[id] !== v) $(id).textContent = shown[id] = v; }
function hud() {
  const p = sim.p;
  text('score', num(sim.score));
  text('mult', `x${sim.mult}`);
  $('mult').classList.toggle('hot', sim.mult > 1);
  $('combo').style.transform = `scaleX(${sim.combo ? sim.comboT / 4.5 : 0})`;
  text('speed', String(Math.round(p.v * 3.6)));
  text('lane', p.wheel > 0.6 ? `Wheelie ${p.wheelT.toFixed(1)} s` : sim.oncoming ? 'Wrong side: score x2' : '');
  text('gun', GUNS[p.gun].name);
  text('ammo', p.ammo === Infinity ? '' : String(p.ammo));
  for (const [id, n] of [['grenade', p.grenades], ['freeze', p.freezes], ['nuke', p.nukes]]) for (const el of document.querySelectorAll(`[data-n=${id}]`)) {
    if (el.dataset.v === String(n)) continue;
    el.dataset.v = n;
    el.querySelector('b').textContent = n;
    el.classList.toggle('none', !n);
  }
  $('ice').style.transform = `scaleX(${sim.frozen / 5})`;
  $('armor').style.transform = `scaleX(${p.armor / 100})`;
  $('armor').classList.toggle('low', p.armor < 35);
  $('nitro').style.transform = `scaleX(${p.nitro})`;
  $('bust').hidden = p.bust < 0.02;
  $('bustbar').style.transform = `scaleX(${p.bust})`;
  // Police right beside you, outside the rider's view
  let left = 0, right = 0;
  if (eyes) for (const c of sim.cops) {
    const rel = c.d - p.d, level = c.state === 'windup' || c.state === 'ram' ? 2 : 1;
    if (rel > 4.5 || rel < -7) continue;
    if (c.x < p.x) left = Math.max(left, level); else right = Math.max(right, level);
  }
  $('left').className = left > 1 ? 'on ram' : left ? 'on' : '';
  $('right').className = right > 1 ? 'on ram' : right ? 'on' : '';
  // Arrows along the bottom for police behind the camera
  const spots = $('behind').children;
  let n = 0;
  for (const c of sim.cops) {
    const rel = c.d - p.d;
    if (rel > -7 || rel < -45 || n >= spots.length) continue;
    const el = spots[n++];
    el.style.opacity = 1 + rel / 60;
    el.style.left = `${50 + (c.x - p.x) * 4.5}%`;
  }
  for (; n < spots.length; n++) spots[n].style.opacity = 0;
}

const STEP = 1 / 60;
let last = performance.now(), bank = 0, tick = 0, seen = last, skip = 1, hz = 60;
const gaps = [];
function frame(now) {
  requestAnimationFrame(frame);
  // On a 120 or 144 Hz screen, draw every second picture: 60 to 72 even frames beat a struggling 90
  gaps.push(now - seen);
  seen = now;
  if (gaps.length === 40) {
    // The middle gap, so that a few hurried frames do not look like a fast screen
    hz = Math.min(240, 1000 / gaps.sort((a, b) => a - b)[20]);
    skip = hz > 114 ? Math.floor(hz / 57) : 1;
    gaps.length = 0;
  }
  if (++tick % skip) return;
  const real = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (mode === 'ride') {
    bank += real;
    const i = input.read();
    i.auto = touch; // on phones the gun fires by itself at police
    while (bank > 0 && mode === 'ride') {
      const dt = Math.min(bank, STEP); // the last slice is shorter, which keeps fast screens smooth
      sim.step(dt, i);
      bank -= dt;
      for (const e of sim.events.splice(0)) onEvent(e);
    }
    bank = 0;
    hud();
    view.watchSpeed(real);
  } else if (mode === 'end' && endT > 0 && (endT -= real) <= 0) finish();
  view.render(sim, mode === 'pause' ? 0 : real, mode === 'ride' || mode === 'pause' || mode === 'end');
  sound.update(sim, mode === 'ride');
}

const DO = { ride: begin, resume: () => pause(false), quit: finish, home: () => show('home') };
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.go) show(b.dataset.go);
  else if (b?.dataset.do) DO[b.dataset.do]();
});
$('pause').addEventListener('click', () => pause(true));
const toggleMute = () => { sound.mute(!sound.muted); $('mute').setAttribute('aria-pressed', sound.muted); $('mute').lastElementChild.textContent = sound.muted ? 'Off' : 'On'; };
$('mute').addEventListener('click', toggleMute);
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (!menu.hidden && ['garage', 'how', 'settings'].includes(menu.dataset.screen)) show('back'); else pause(mode === 'ride'); }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyC') setView(!eyes);
  if ((e.code === 'Enter' || e.code === 'Space') && mode !== 'ride' && !menu.hidden && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); menu.querySelector(`#${menu.dataset.screen} .main`)?.click(); }
});
addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => document.hidden && pause(true));

if (import.meta.env.DEV) window.game = { garage, show, get sim() { return sim; }, view, begin, finish, onEvent, get mode() { return mode; }, set mode(v) { mode = v; }, hud };
show('home');
requestAnimationFrame(frame);
