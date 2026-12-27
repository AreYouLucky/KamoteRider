import './style.css';
import './menu.css';
import { stage, fill, buzz } from './stage.js';
import { Sim, STAGES } from './sim.js';
import { View } from './view.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { GUNS } from './arms.js';
import { Missions } from './missions.js';
import { Replay } from './replay.js';
import { Voice } from './voice.js';
import { RIDES } from './extra.js';
import { Garage as Shop, BIKES, PARTS, PAINTS, PAINT_COST } from './garage.js';
import { shoot } from './shots.js';
import { Turns } from './turns.js';

const $ = (id) => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const query = new URLSearchParams(location.search);
const startStage = Math.min(6, Math.max(0, +query.get('wave') || 0)); // ?wave=4 starts at the tanks

await Promise.all(['italic 900 40px Archivo', '900 40px Archivo'].map((f) => document.fonts.load(f))).catch(() => {}); // the shop signs are painted with it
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
const missions = new Missions(store);
const voice = new Voice($('bubble'), sound);
const replay = new Replay(view, sound, $('film'));
const turns = new Turns($('turns'));
const idle = () => new Sim(Date.now() & 0xffff, startStage, garage.up, garage.ride);
let sim = idle();
let mode = 'menu'; // menu | ride | pause | end | replay
let paid = 0; // coins from missions in this ride
let endT = 0;
view.setRider(garage.look);
view.reset();
const shots = shoot(view.renderer, view.scene.environment, BIKES);
if (garage.refund) { $('news').hidden = false; $('news').textContent = `Every ride is a motorcycle now. The ${num(garage.refund)} coins you paid for your old rides are back.`; }
view.onKnock = (power) => { sound.handle({ type: 'bump', power }, sim); if (mode === 'ride') buzz.play(25 + power * 50, 2); };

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
const ZONES = {
  jungle: ['Coconut jungle', 'Fallen trees ahead. Jump or steer.'], desert: ['Desert', 'Deep sand slows you down.'], snow: ['Snow pass', 'Slippery. Turn early.'], canyon: ['Red canyon', 'Rocks fall on the red circles.'], mud: ['Muddy rice fields', 'Stay out of the deep mud.'],
  highway: ['Province road', 'Open road. Go fast.'], sea: ['Seaside', 'Sand, sun and sirens.'], mountain: ['Mountain road', 'Tight curves. Mind the rock.'], base: ['Secret military base', 'You should not be here. Take everything.'], city: ['Back in the city', 'Tight traffic. Squeeze through.'] };
const TROUBLE = {
  works: ['Road works', 'One lane is closed. There is a repair kit inside.'], roadblock: ['Roadblock', 'Find the open lane, or jump over it.'], gang: ['Rival gang', 'They want your road. Kick them off their bikes.'], riot: ['Street riot', 'Burning tyres. Take the open side.'],
  twister: ['Ipo-ipo', 'A twister. Ride into it if you dare.'], swat: ['SWAT van', 'It drops spikes on the road. Steer around them.'], rage: ['Galit si Manong', 'You scratched his jeepney. Do not let him ram you.'] };
const BOSS_TIP = { mecha: 'Stay out of the red circles. Shoot it.', bigtruck: 'Dodge the barrels. Shoot it.', bigjeep: 'Dodge the rolling tyres. Shoot it.', gunship: 'Slip through the gap in the bullets. Shoot it.', dozer: 'Mind the blade and the rocks. Shoot it.' };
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
  n.style.left = `${Math.min(stage.W - 90, Math.max(90, x))}px`;
  n.style.top = `${Math.min(stage.H * 0.8, Math.max(stage.H * 0.28, y))}px`;
  $('notes').append(n);
  setTimeout(() => n.remove(), 900);
}

function begin() {
  if (replay.playing) replay.stop();
  const args = [(Math.random() * 1e9) | 0, startStage, { ...garage.up }, garage.ride];
  sim = new Sim(...args);
  replay.begin(...args);
  missions.begin();
  paid = 0;
  voice.quiet();
  view.reset();
  input.clear();
  sound.wake();
  fill();
  mode = 'ride';
  menu.hidden = true;
  view.shop = false;
  back = 'home';
  $('hud').hidden = false;
  $('notes').replaceChildren();
  $('banner').className = '';
  icons.forEach((i) => (i.className = ''));
  document.body.classList.remove('frozen', 'mad');
  document.activeElement?.blur();
  banner('Red light ahead', 'You are a kamote. Do not stop.');
  voice.say('start', sim.p);
}

// Menus: one screen at a time
const menu = $('menu');
let back = 'home';
function show(screen) {
  const was = menu.dataset.screen;
  if (screen === 'back') screen = back;
  else if (['garage', 'how', 'settings', 'jobs'].includes(screen)) back = was;
  if ((screen === 'garage' || screen === 'home') && mode === 'end') { // away from the wreck, back to a whole bike
    sim = idle();
    view.reset();
    mode = 'menu';
    back = 'home';
  }
  menu.hidden = false;
  menu.dataset.screen = screen;
  $('banner').className = '';
  $('hud').hidden = true;
  $('bubble').className = '';
  view.shop = screen === 'garage';
  if (screen === 'garage') { picked = garage.ride; shelves(true); } else if (picked !== garage.ride) { picked = garage.ride; view.setRider(garage.look); }
  money();
  jobs();
  const first = menu.querySelector(`#${screen} .main`) || menu.querySelector(`#${screen} button`);
  first?.focus({ preventScroll: true });
}
function money() {
  for (const el of document.querySelectorAll('[data-coins]')) el.textContent = num(garage.coins);
  for (const el of document.querySelectorAll('[data-best]')) el.textContent = num(best.get());
  for (const el of document.querySelectorAll('.dot')) el.hidden = !garage.canBuy;
  const r = RIDES[garage.ride];
  for (const [k, v] of [['brand', r.brand], ['model', r.model], ['type', r.type]]) for (const el of document.querySelectorAll(`[data-${k}]`)) el.textContent = v;
  for (const el of document.querySelectorAll('[data-shot]')) if (el.src !== shots[garage.ride]) el.src = shots[garage.ride];
}
function jobs() {
  for (const el of document.querySelectorAll('[data-jobs]')) el.textContent = `${missions.jobs.filter((j) => j.done).length}/3`;
  for (const ul of document.querySelectorAll('.jobs')) ul.replaceChildren(...missions.jobs.map((j) => {
    const now = Math.min(j.goal, j.now), bar = make('i', { className: 'bar' }, make('i'));
    bar.firstChild.style.transform = `scaleX(${j.done ? 1 : now / j.goal})`;
    return make('li', { className: j.done ? 'done' : '' }, make('span', { textContent: j.text }), make('b', { textContent: j.done ? 'Done' : `${+now.toFixed(1)}/${j.goal}` }), bar, make('em', { className: 'coin', textContent: j.pay }));
  }));
}
const make = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids); return el; };
// ---------- Garage: the bike on show, a rack of cards below it, and one big button
let tab = 'bikes', picked = garage.ride;
const TOP = STAGES[5].speed * 1.18 * 3.6;
// name, value of a bike with the bought parts on it, how it reads, and what a full bar means
const SPEC = [
  ['Top speed', (r, u) => r.speed * (1 + u.engine * 0.04), (v) => `${Math.round(v * TOP)} km/h`, 0.75, 1.33],
  ['Pickup', (r, u) => r.accel * (1 + u.engine * 0.27), null, 0.3, 2.9],
  ['Handling', (r, u) => r.turn * (1 + u.tires * 0.08), null, 0.6, 1.42],
  ['Toughness', (r, u) => 1 / (r.hurt * (1 - u.head * 0.1)), null, 0.4, 2.05],
  ['Off-road', (r) => r.off, null, 0, 1],
  ['Nitro', (r, u) => r.nitro / (1 - u.nitro * 0.17), null, 0.3, 2.8],
];
function spec() {
  const r = RIDES[picked], mine = RIDES[garage.ride];
  $('brand').textContent = `${r.brand}  ${r.type}`; $('model').textContent = r.model; $('says').textContent = r.says;
  $('spec').replaceChildren(...SPEC.flatMap(([name, f, say, lo, hi]) => {
    const k = (b) => Math.min(1, (f(b, garage.up) - lo) / (hi - lo)), a = k(mine), b = k(r), bar = make('i', { className: 'bar' }, make('i'), make('i', { className: b >= a ? 'more' : 'less' }));
    bar.children[0].style.width = `${Math.min(a, b) * 100}%`; bar.children[1].style.width = `${Math.abs(a - b) * 100}%`;
    return [make('dt', { textContent: name }), make('dd', {}, bar, ...(say ? [make('span', { textContent: say(f(r, garage.up)) })] : []))];
  }));
  const own = garage.rides.includes(picked), d = $('deal'), short = r.price - garage.coins;
  d.disabled = !own && short > 0;
  d.className = `tile main${own ? '' : ' buy'}`;
  d.firstElementChild.className = own ? '' : 'coin';
  d.firstElementChild.textContent = own ? 'Ride' : num(r.price);
  d.dataset.sub = own ? '' : short > 0 ? `${num(short)} more to go` : 'Buy';
}
function shelves(jump) {
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-selected', b.dataset.tab === tab);
  const rack = $('rack'), at = rack.scrollLeft;
  if (tab === 'bikes') rack.replaceChildren(...BIKES.map((id) => {
    const r = RIDES[id], own = garage.rides.includes(id), on = garage.ride === id;
    const b = make('button', { className: `card bike${id === picked ? ' on' : ''}${own ? '' : ' shut'}` }, make('img', { src: shots[id], alt: '' }), make('strong', { textContent: r.model }), make('small', { className: own ? '' : 'coin', textContent: on ? 'Riding' : own ? 'Yours' : num(r.price) }));
    b.setAttribute('aria-label', `${r.name}, ${r.type}, ${on ? 'riding' : own ? 'yours' : `${r.price} coins`}`);
    b.onclick = () => pick(id);
    return b;
  }));
  else if (tab === 'parts') rack.replaceChildren(...PARTS.map((p, n) => {
    const lv = garage.up[p.id], c = garage.price(p.id);
    const b = make('button', { className: 'card part', disabled: c === null || c > garage.coins }, make('strong', { textContent: p.name }), make('span', { className: 'pips' }, ...[1, 2, 3].map((k) => make('i', { className: k <= lv ? 'got' : '' }))),
      make('span', { className: 'next', textContent: c === null ? p.levels[lv] : p.levels[lv + 1] }), make('em', { textContent: p.does }), make('small', { className: c === null ? '' : 'coin', textContent: c === null ? 'Best' : num(c) }));
    b.onclick = () => garage.buy(p.id) && bought(n);
    return b;
  }));
  else rack.replaceChildren(...PAINTS.map(([name, color], i) => {
    const own = garage.paints.includes(i), b = make('button', { className: `card paint${i === garage.paint ? ' on' : ''}`, disabled: !own && garage.coins < PAINT_COST }, make('i'), make('strong', { textContent: name }), make('small', { className: own ? '' : 'coin', textContent: i === garage.paint ? 'On' : own ? 'Yours' : PAINT_COST }));
    b.firstChild.style.background = color;
    b.onclick = () => garage.usePaint(i) && bought(i);
    return b;
  }));
  rack.scrollLeft = jump ? 0 : at;
  spec();
  const on = rack.querySelector('.on');
  if (on) rack.scrollLeft = on.offsetLeft - (rack.clientWidth - on.offsetWidth) / 2;
}
// Look at a bike. One that is already yours is the one to ride from then on.
function pick(id) {
  if (!BIKES.includes(id)) return;
  tab = 'bikes';
  picked = id;
  if (garage.rides.includes(id) && garage.ride !== id) { garage.useRide(id); if (mode === 'menu') sim = idle(); }
  view.setRider({ ...garage.look, bike: id });
  sound.wake();
  sound.handle({ type: 'click' }, sim);
  shelves(); money();
}
function deal() {
  if (garage.rides.includes(picked)) return begin();
  if (!garage.useRide(picked)) return;
  if (mode === 'menu') sim = idle();
  bought(-1);
}
function bought(n) {
  view.setRider({ ...garage.look, bike: picked });
  sound.wake();
  sound.handle({ type: 'arm' }, sim);
  money();
  shelves();
  (n < 0 ? $('deal') : $('rack').children[n]).focus({ preventScroll: true });
}

function pause(on) {
  if (on && mode === 'ride') {
    mode = 'pause';
    show('paused');
  } else if (!on && mode === 'pause') {
    mode = 'ride';
    input.clear();
    menu.hidden = true;
    $('hud').hidden = false;
    sound.wake();
  }
}

function finish() {
  mode = 'end';
  missions.end();
  voice.quiet();
  const score = Math.floor(sim.score), old = best.get(), s = sim.stats, coins = Shop.earned(sim), record = score > old && !startStage;
  if (!startStage) { garage.earn(coins); if (record) best.set(score); } // practice rides (?wave=) do not count
  $('hud').hidden = true;
  $('title').textContent = sim.over === 'busted' ? 'Busted' : sim.over ? 'Wrecked' : 'Ride over';
  $('text').textContent = record && old ? 'New best score!' : sim.over === 'busted' ? 'Too slow with police behind you.' : sim.over ? 'The bike is finished. The police are not.' : 'You went home early.';
  $('text').className = record && old ? 'good' : '';
  $('fscore').textContent = num(score);
  $('fcoins').textContent = `+${num(startStage ? 0 : coins + paid)}`;
  $('again').hidden = !sim.over || !replay.log.length;
  const rows = [['Best', num(Math.max(old, startStage ? 0 : score))], ['Distance', `${(sim.p.d / 1000).toFixed(1)} km`], ['Police taken out', s.takedowns], ['Cars blown up', s.wrecked], ['Bikes stolen', s.stolen], ['Bosses beaten', s.bosses], ['Longest jump', `${Math.round(s.jump)} m`], ['Backflips', s.flips]];
  $('rows').replaceChildren(...rows.flatMap(([k, v]) => [make('dt', { textContent: k }), make('dd', { textContent: v })]));
  show('result');
}

function onEvent(e) {
  view.handle(e, sim);
  sound.handle(e, sim);
  voice.hear(e, sim);
  buzz.feel(e, sim);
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
  else if (e.type === 'boss') banner(e.name, BOSS_TIP[e.kind], 'alert boss');
  else if (e.type === 'trouble') { if (TROUBLE[e.kind]) banner(...TROUBLE[e.kind], 'alert'); }
  else if (e.type === 'mad') { document.body.classList.add('mad'); banner('Kamote mode', 'Nothing can hurt you. Smash everything.', 'gift'); }
  else if (e.type === 'madover') document.body.classList.remove('mad');
  else if (e.type === 'boxin') banner('They box you in', 'A police car cuts in front. Go around it.', 'alert');
  else if (e.type === 'flat') banner('Flat tyre', 'Hold on, it is hard to steer for a moment.', 'alert');
  else if (e.type === 'bossdown') banner('Boss destroyed', 'It dropped the good stuff.', 'gift');
  else if (e.type === 'steal') banner(`Stolen: ${RIDES[e.kind].name}`, RIDES[e.kind].says, 'gift');
  else if (e.type === 'cargo') banner('Tank delivery', 'The chopper is bringing one. Shoot it down first.', 'alert');
  else if (e.type === 'jump' && jumps++ < 3) banner('Airborne', touch ? 'Hold Wheelie for a backflip' : 'Hold W for a backflip');
  else if (e.type === 'bank' && banks++ < 2) banner(e.line ? 'Perfect line' : 'Banking', 'Slipper on the road fills your nitro.', 'gift');
  else if (e.type === 'mob') banner('Angry mob', 'They throw molotovs. Shoot their cab.', 'alert');
  else if (e.type === 'freeze' || e.type === 'thaw') { document.body.classList.toggle('frozen', e.type === 'freeze'); $('banner').className = ''; }
  else if (e.type === 'nuke') { $('white').className = ''; void $('white').offsetWidth; $('white').className = 'on'; }
  else if (e.type === 'over') {
    document.body.classList.remove('frozen', 'mad');
    mode = 'end';
    endT = 1.9;
  }
}

let shown = {}, jumps = 0, banks = 0;
function text(id, v) { if (shown[id] !== v) $(id).textContent = shown[id] = v; }
function hud() {
  const p = sim.p;
  text('score', num(sim.score));
  text('mult', `x${sim.mult}`);
  $('mult').classList.toggle('hot', sim.mult > 1);
  $('combo').style.transform = `scaleX(${sim.combo ? sim.comboT / 4.5 : 0})`;
  $('rage').style.transform = `scaleX(${p.mad > 0 ? p.mad / 7 : sim.rage})`;
  text('speed', String(Math.round(p.v * 3.6)));
  text('lane', p.bank > 0.25 ? `Banking ${p.bank.toFixed(1)} s` : p.wheel > 0.6 ? `Wheelie ${p.wheelT.toFixed(1)} s` : sim.oncoming ? 'Wrong side: x2' : '');
  const r = sim.ride, boss = sim.boss, prey = sim.prey;
  if (shown.stars !== sim.stars) { shown.stars = sim.stars; [...$('stars').children].forEach((el, i) => el.classList.toggle('on', i < sim.stars)); $('stars').setAttribute('aria-label', `Wanted level ${sim.stars} of 5`); }
  $('stolen').hidden = !r.stolen;
  text('ridename', r.stolen ? 'Stolen' : 'Bike');
  if (r.stolen) $('ridetime').style.transform = `scaleX(${Math.max(0, r.time / RIDES[r.kind].time)})`;
  $('boss').hidden = !boss;
  if (boss) { text('bossname', boss.name); $('bosshp').style.transform = `scaleX(${Math.max(0, boss.hp / boss.max)})`; }
  $('steal').hidden = $('stealpad').hidden = !prey;
  if (prey) {
    text('stealname', `Steal the ${RIDES[prey.kind].type.toLowerCase()}`);
    const at = view.toScreen(prey.o.x, prey.o.d, 2.6);
    $('steal').style.transform = `translate(${Math.min(stage.W - 120, Math.max(120, at.ok ? at.x : stage.W / 2)) | 0}px, ${Math.min(stage.H * 0.7, Math.max(stage.H * 0.3, at.ok ? at.y : stage.H)) | 0}px) translate(-50%, -100%)`;
  }
  text('gun', GUNS[p.gun].name);
  text('ammo', p.ammo === Infinity ? '' : String(p.ammo));
  for (const [id, n] of [['grenade', p.grenades], ['freeze', p.freezes], ['nuke', p.nukes]]) for (const el of document.querySelectorAll(`[data-n=${id}]`)) {
    if (el.dataset.v === String(n)) continue;
    el.dataset.v = n;
    el.querySelector('b').textContent = n;
    el.classList.toggle('none', !n);
  }
  const health = r.stolen ? Math.max(0, r.hp / RIDES[r.kind].hp) : p.armor / 100;
  $('ice').style.transform = `scaleX(${sim.frozen / 5})`;
  $('armor').style.transform = `scaleX(${health})`;
  $('armor').classList.toggle('low', health < 0.35);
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
  // How far away the nearest police are
  const near = sim.cops.reduce((m, c) => (c.civil || c.kind === 'mob' ? m : Math.min(m, Math.abs(c.d - p.d))), 99);
  $('tail').hidden = near > 60 || p.bust >= 0.02;
  text('tailm', `Police ${Math.max(1, Math.round(near / 2) * 2)} m`);
  $('tail').classList.toggle('hot', near < 9);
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
    i.auto = autoFire; // the gun fires by itself at police
    while (bank > 0 && mode === 'ride') {
      const dt = Math.min(bank, STEP); // the last slice is shorter, which keeps fast screens smooth
      replay.add(dt, i);
      sim.step(dt, i);
      bank -= dt;
      for (const e of sim.events.splice(0)) onEvent(e);
    }
    bank = 0;
    if (!startStage) for (const j of missions.check(sim.stats)) {
      garage.earn(j.pay); paid += j.pay;
      banner(j.goal ? 'Mission done' : j.text, `${j.goal ? `${j.text}: ` : ''}+${j.pay} coins`, 'gift');
      sound.handle({ type: 'mission' }, sim);
    }
    hud();
    turns.update(sim, real);
    view.watchSpeed(real);
  } else if (mode === 'replay') { replay.frame(real); return; }
  else if (mode === 'end') { if (endT > 0) { if ((endT -= real) <= 0) finish(); } else if (menu.dataset.screen === 'result') replay.work(4); }
  view.render(sim, mode === 'pause' ? 0 : real, mode === 'ride' || mode === 'pause' || mode === 'end');
  voice.update(mode === 'pause' ? 0 : real, sim, view, mode === 'ride');
  sound.update(sim, mode === 'ride');
}

// The crash once more, and the video of it
let files = window.claude ? null : { save: async ({ filename, data }) => { const a = make('a', { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } };
window.claude?.use?.('downloads').then((d) => { files = d; }).catch(() => {});
function rerun() {
  if (!sim.over) return;
  sound.wake();
  sound.tap();
  mode = 'replay';
  view.eyes = false;
  $('save').hidden = true;
  $('saved').textContent = 'Recording';
  show('replay');
  replay.play([sim.over === 'busted' ? 'Busted' : 'Wrecked', `Score ${num(sim.score)}`]);
}
replay.onvideo = () => { const ok = files && replay.video; $('save').hidden = !ok; $('saved').textContent = ok ? 'Your video is ready' : ''; if (ok) $('save').focus({ preventScroll: true }); };
function unplay() {
  if (replay.started) sim = replay.sim; // the wreck that is on the road now
  replay.stop();
  view.eyes = eyes;
  mode = 'end';
  endT = 0;
  show('result');
}
async function saveVideo() {
  const v = replay.video;
  if (!v || !files) return;
  try { await files.save({ filename: `kamoterider-crash.${v.type.includes('mp4') ? 'mp4' : 'webm'}`, data: v }); $('saved').textContent = 'Saved. Now show it off.'; } catch (e) {
    $('saved').textContent = e?.code === 'declined' ? 'Not saved' : e?.code === 'host_unavailable' ? 'This app cannot save videos. Open the game in a browser.' : 'Could not save it. Try again in a moment.';
  }
}

const DO = { replay: rerun, unplay, save: saveVideo, ride: begin, resume: () => pause(false), quit: finish, home: () => show('home') };
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.tab) { tab = b.dataset.tab; shelves(true); }
  else if (b?.dataset.step) pick(BIKES[(BIKES.indexOf(picked) + +b.dataset.step + BIKES.length) % BIKES.length]);
  else if (b?.id === 'deal') deal();
  else if (b?.dataset.go) show(b.dataset.go);
  else if (b?.dataset.do) DO[b.dataset.do]();
});
$('pause').addEventListener('click', () => pause(true));
const toggleMute = () => { sound.mute(!sound.muted); $('mute').setAttribute('aria-pressed', !sound.muted); $('mute').lastElementChild.textContent = sound.muted ? 'Off' : 'On'; };
$('mute').addEventListener('click', toggleMute);
function talk(on) {
  voice.on = on;
  if (!on) voice.quiet();
  $('talk').setAttribute('aria-pressed', on); $('talk').lastElementChild.textContent = on ? 'On' : 'Off';
  try { localStorage.setItem('kamote-rider-voices', on ? 'on' : 'off'); } catch { /* not remembered */ }
}
try { if (localStorage.getItem('kamote-rider-voices') === 'off') talk(false); } catch { /* on */ }
$('talk').addEventListener('click', () => talk(!voice.on));
// Auto fire: on by itself on phones, off with a keyboard. The choice is remembered.
let autoFire = touch;
function setAuto(on) {
  autoFire = on;
  $('auto').setAttribute('aria-pressed', on); $('auto').lastElementChild.textContent = on ? 'On' : 'Off';
}
setAuto(touch);
try { const old = localStorage.getItem('kamote-rider-auto'); if (old) setAuto(old === 'on'); } catch { /* as it is */ }
$('auto').addEventListener('click', () => { setAuto(!autoFire); try { localStorage.setItem('kamote-rider-auto', autoFire ? 'on' : 'off'); } catch { /* not remembered */ } });
const STEERING = { stick: 'Push sideways to steer, up for a wheelie, down to brake.', arrows: 'Hold an arrow to turn. A short tap moves you a little.', slider: 'Slide your thumb. A small slide turns gently.' };
function setSteering(kind) {
  input.setSteering(kind);
  document.body.dataset.steer = kind;
  for (const b of $('steering').children) b.setAttribute('aria-checked', b.dataset.steering === kind);
  $('steersays').textContent = STEERING[kind];
}
setSteering('slider');
try { const old = localStorage.getItem('kamote-rider-steering'); if (STEERING[old]) setSteering(old); } catch { /* the slider */ }
$('steering').addEventListener('click', (e) => { const k = e.target.closest('button')?.dataset.steering; if (!k) return; setSteering(k); try { localStorage.setItem('kamote-rider-steering', k); } catch { /* not remembered */ } });
function shaky(on) {
  buzz.on = on;
  $('buzz').setAttribute('aria-pressed', on); $('buzz').lastElementChild.textContent = on ? 'On' : 'Off';
  try { localStorage.setItem('kamote-rider-buzz', on ? 'on' : 'off'); } catch { /* not remembered */ }
}
$('buzz').hidden = !buzz.can;
try { if (localStorage.getItem('kamote-rider-buzz') === 'off') shaky(false); } catch { /* on */ }
$('buzz').addEventListener('click', () => { shaky(!buzz.on); buzz.play(80, 3); });
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'replay') unplay(); else if (!menu.hidden && ['garage', 'how', 'settings', 'jobs'].includes(menu.dataset.screen)) show('back'); else pause(mode === 'ride'); }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyC') setView(!eyes);
  if ((e.code === 'Enter' || e.code === 'Space') && mode !== 'ride' && !menu.hidden && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); menu.querySelector(`#${menu.dataset.screen} .main`)?.click(); }
});
addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => document.hidden && pause(true));

if (import.meta.env.DEV) window.game = { garage, missions, replay, voice, rerun, show, get sim() { return sim; }, view, begin, finish, onEvent, get mode() { return mode; }, set mode(v) { mode = v; }, hud };
show('home');
requestAnimationFrame(frame);
