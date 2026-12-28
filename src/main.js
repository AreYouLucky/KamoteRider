import './style.css';
import { pack } from './bytes.js';
import { at, breathe, pace, finish as loaded } from './load.js';
import './menu.css';
import { stage, full, buzz } from './stage.js';
import { Sim, STAGES } from './sim.js';
import { View } from './view.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { GUNS } from './arms.js';
import { TRICK } from './tricks.js';
import { Bets, BETS, STAKES } from './bets.js';
import { PERK, JOB, HIDEOUT, MATE } from './perks.js';
import { Online, WHY } from './online.js';
import { Missions } from './missions.js';
import { Replay } from './replay.js';
import { Voice } from './voice.js';
import { RIDES } from './extra.js';
import { Garage as Shop, BIKES, PARTS, PAINTS, PAINT_COST } from './garage.js';
import { shoot } from './shots.js';
import { Turns } from './turns.js';
import { Progress, STEPS, OPEN } from './learn.js';
import { WORLDS } from './lands.js';

const $ = (id) => document.getElementById(id);
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);
const query = new URLSearchParams(location.search);
const startStage = Math.min(6, Math.max(0, +query.get('wave') || 0)); // ?wave=4 starts at the tanks

await Promise.all(['italic 900 40px Archivo', '900 40px Archivo'].map((f) => document.fonts.load(f))).catch(() => {}); // the shop signs are painted with it
at(0.3); await breathe();
const view = new View($('game'), touch);
at(0.4); await breathe();
const sound = new Sound();
const input = new Input($('pads'), $('game'));
const best = {
  get() { try { return +localStorage.getItem('kamote-rider-best-5') || 0; } catch { return this.v || 0; } },
  set(v) { this.v = v; try { localStorage.setItem('kamote-rider-best-5', v); } catch { /* private window: keep it for this visit */ } },
};
const far = { get() { try { return +localStorage.getItem('kamote-rider-far') || 0; } catch { return this.v || 0; } }, set(v) { this.v = v; try { localStorage.setItem('kamote-rider-far', v); } catch { /* this visit only */ } } }; // metres of the longest ride
const num = (n) => Math.floor(n).toLocaleString('en-US');

let store = null;
try { store = localStorage; } catch { /* storage is switched off */ }
const garage = new Shop(store);
const missions = new Missions(store);
const wagers = new Bets(store);
const progress = new Progress(store, best.get() > 0 || far.get() > 0 || garage.coins > 0 || garage.rides.length > 1);
const voice = new Voice($('bubble'), sound);
const replay = new Replay(view, sound, $('film'));
const turns = new Turns($('turns'));
const idle = () => new Sim(Date.now() & 0xffff, startStage, garage.up, garage.ride, garage.land, garage.way);
let sim = idle();
let mode = 'menu'; // menu | ride | pause | end | replay
let given = 0; // coins already paid for this ride, when it goes on from a checkpoint
let hadJobs = [], opened = []; // what this ride has opened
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
  shotgun: ['Shotgun', 'F fires. Everybody in front feels it.', 'Fire. Everybody in front feels it.'], katyusha: ['Katyusha', 'F fires three rockets at once.', 'Fire three rockets at once.'], fireworks: ['Fireworks', 'F fires. Happy new year.', 'Fire. Happy new year.'], staff: ["Pharaoh's staff", 'F strikes. Lightning jumps from one to the next.', 'Fire. Lightning jumps from one to the next.'],
  raygun: ['Ray gun', 'F zaps. The beam finds a second one.', 'Fire. The beam finds a second one.'], halo: ['Halos', 'F throws four. They find sinners by themselves.', 'Fire throws four. They find sinners by themselves.'], trident: ['Trident', 'F throws hellfire.', 'Fire throws hellfire.'], bangus: ['Bangus bazooka', 'F fires. Fresh fish, big boom.', 'Fire. Fresh fish, big boom.'], candy: ['Candy cannon', 'F fires. Sweets for everybody in front.', 'Fire. Sweets for everybody in front.'],
};
const ZONES = {
  usa: ['USA', 'Mind the bison and the twister.'], russia: ['Russia', 'Ice on the road. Turn early.'], china: ['China', 'Firecrackers fall on the circles.'], egypt: ['Egypt', 'Stone balls roll at you. Steer around them.'],
  alien: ['Alien planet', 'Low gravity. Jump and hold your tricks longer.'], heaven: ['Heaven', 'You float here. Mind the falling harps.'], hell: ['Hell', 'Lava burns. Fire falls on the red circles.'], ocean: ['Open sea', 'Sharks jump at the red circles. Ships fire too.'], rainbow: ['Rainbow land', 'Ride over the arrows for a boost.'],
  jungle: ['Coconut jungle', 'Fallen trees ahead. Jump or steer.'], desert: ['Desert', 'Deep sand slows you down.'], snow: ['Snow pass', 'Slippery. Turn early.'], canyon: ['Red canyon', 'Rocks fall on the red circles.'], mud: ['Muddy rice fields', 'Stay out of the deep mud.'],
  highway: ['Province road', 'Open road. Go fast.'], sea: ['Seaside', 'Sand, sun and sirens.'], mountain: ['Mountain road', 'Tight curves. Mind the rock.'], base: ['Secret military base', 'You should not be here. Take everything.'], city: ['Back in the city', 'Tight traffic. Squeeze through.'] };
const HIDE_WORD = { market: 'Hidden in the market', jacket: 'New jacket', trucks: 'Slipped away' }, MATE_WORD = { friend: 'Throws slippers at the police.', mechanic: 'Repairs the bike on the way.', titaback: 'Shouts at police who want to hit you.', lola: 'Has a bottle of fuel for you.' };
const NEW = { job: ['Deliveries', 'Ride through a sign after a checkpoint.'], hide: ['Hiding places', 'Lose the police half way between checkpoints.'], mate: ['Passengers', 'Pick one up after a checkpoint.'], bet: ['Bets', 'Double your coins before a ride.'] };
const LEG = { swarm: 'Police swarm', rush: 'Rush hour', ramps: 'Ramp run', rival: 'A rival', brakes: 'No brakes', blocks: 'Roadblocks', chase: 'Chopper chase', blitz: 'Shell rain' };
const TROUBLE = {
  works: ['Road works', 'One lane is closed. There is a repair kit inside.'], roadblock: ['Roadblock', 'Find the open lane, or jump over it.'], gang: ['Rival gang', 'They want your road. Kick them off their bikes.'], riot: ['Street riot', 'Burning tyres. Take the open side.'],
  twister: ['Ipo-ipo', 'A twister. Ride into it if you dare.'], swat: ['SWAT van', 'It drops spikes on the road. Steer around them.'], rage: ['Galit si Manong', 'You scratched his jeepney. Do not let him ram you.'] };
// News: one quiet line at the top. On a phone only a finished mission is worth it; the rest is heard and seen on the road.
function banner(title, text, kind = '', must) {
  if ((touch || sim.lesson) && !must) return; // nothing beside the lesson
  const b = $('banner');
  b.className = '';
  void b.offsetWidth;
  b.className = `show ${kind}`;
  b.innerHTML = '';
  b.append(Object.assign(document.createElement('strong'), { textContent: title }), Object.assign(document.createElement('span'), { textContent: text }));
}
function note(text, x, y, big) {
  if (touch && (!big || $('notes').childElementCount)) return;
  const n = Object.assign(document.createElement('div'), { className: big ? 'note big' : 'note', textContent: text });
  n.style.left = `${Math.min(stage.W - 90, Math.max(90, x))}px`;
  n.style.top = `${Math.min(stage.H * 0.8, Math.max(stage.H * 0.28, y))}px`;
  $('notes').append(n);
  setTimeout(() => n.remove(), 900);
}

function begin() {
  if (replay.playing) replay.stop();
  const args = [(Math.random() * 1e9) | 0, startStage, { ...garage.up }, garage.ride, garage.land, garage.way, startStage ? null : progress.plan()];
  sim = new Sim(...args); opened = [];
  replay.begin(...args);
  missions.begin();
  if (startStage) wagers.pick = null; wagers.begin(garage); betting();
  paid = given = 0; view.farthest = far.get();
  voice.quiet();
  view.reset(); view.city.prepare(sim.p.d);
  input.clear();
  sound.wake();
  full.fill();
  mode = 'ride';
  menu.hidden = true;
  view.shop = false;
  back = 'home';
  $('hud').hidden = false; $('quick').hidden = true; powers();
  $('notes').replaceChildren();
  $('banner').className = '';
  document.body.classList.remove('frozen', 'mad');
  document.activeElement?.blur();
  banner('Red light ahead', touch ? 'Do not stop.' : 'Do not stop. The police will want you to.');
  voice.helmet = garage.up.head > 1; voice.begin();
}

// Menus: one screen at a time
const menu = $('menu');
let back = 'home';
function show(screen) {
  const was = menu.dataset.screen;
  if (screen === 'back') screen = back;
  else if (['garage', 'how', 'settings', 'jobs', 'board', 'betting', 'details'].includes(screen)) back = was;
  if ((screen === 'garage' || screen === 'home') && mode === 'end') { // away from the wreck, back to a whole bike
    sim = idle();
    view.reset();
    mode = 'menu';
    back = 'home';
  }
  menu.hidden = false; news(); if (screen === 'home' || screen === 'betting') betting();
  menu.dataset.screen = screen;
  $('banner').className = '';
  $('hud').hidden = true;
  $('bubble').className = '';
  view.shop = screen === 'garage';
  if (screen === 'garage') { picked = garage.ride; shelves(true); } else if (picked !== garage.ride) { picked = garage.ride; view.setRider(garage.look); }
  money();
  jobs();
  if (screen === 'board') board();
  const first = menu.querySelector(`#${screen} .main`) || menu.querySelector(`#${screen} button`);
  first?.focus({ preventScroll: true });
}
// The leaderboard: read when its screen opens, written after a ride
const online = new Online();
let list = 'today', asked = 0, due = null; // due: a ride that is not handed in yet
async function board() {
  const mine = ++asked, now = () => mine === asked;
  $('nick').value = online.name;
  $('joined').textContent = online.joined ? 'Your best rides are sent under this name.' : 'Save a name to join. Until then nothing is sent.';
  for (const b of document.querySelectorAll('[data-board]')) b.setAttribute('aria-selected', b.dataset.board === list);
  $('ranks').replaceChildren(); $('boardsays').textContent = 'Loading…';
  try {
    if (due && online.joined) await handIn();
    const rows = await online.top(list === 'today');
    if (!now()) return;
    $('boardsays').textContent = rows.length ? '' : list === 'today' ? 'Nobody has ridden today. Be the first.' : 'Nobody is here yet. Be the first.';
    $('ranks').replaceChildren(...rows.map((r) => make('li', { className: r.me ? 'me' : '' }, make('i', { textContent: r.place }), make('span', { textContent: r.name }), make('small', { textContent: `${(r.metres / 1000).toFixed(1)} km` }), make('b', { textContent: num(r.score) }))));
  } catch (e) { if (now()) $('boardsays').textContent = WHY[e.message] || WHY.refused; }
}
async function handIn() { const ride = due; due = null; try { return await online.send(ride); } catch (e) { due ||= ride; throw e; } }
async function placed() { // the line on the result
  const el = $('place'), ride = due;
  el.textContent = online.joined ? 'Leaderboard' : 'Join the leaderboard';
  if (!online.joined || !ride) return;
  try { const p = await handIn(); if (mode === 'end' && (!due || due === ride)) el.textContent = `Number ${num(p.today)} today, ${num(p.ever)} of all time`; } catch { /* the button still leads to the board, which says why */ }
}
$('join').addEventListener('submit', (e) => { e.preventDefault(); if (online.join($('nick').value)) { $('nick').blur(); board(); } else $('joined').textContent = 'Use 2 to 16 letters or numbers.'; });
for (const k of ['keydown', 'keyup']) $('nick').addEventListener(k, (e) => e.stopPropagation()); // letters are not game keys here
function money() {
  for (const el of document.querySelectorAll('[data-coins]')) el.textContent = num(garage.coins);
  for (const el of document.querySelectorAll('[data-best]')) el.textContent = num(best.get());
  for (const el of document.querySelectorAll('.dot')) el.hidden = !garage.canBuy;
  const r = RIDES[garage.ride];
  $('way').textContent = garage.way === 'one' ? 'One-way' : 'Two-way';
  betting();
  $('land').textContent = WORLDS[garage.land]?.name || 'Philippines';
  for (const [k, v] of [['brand', r.brand], ['model', r.model], ['type', r.type]]) for (const el of document.querySelectorAll(`[data-${k}]`)) el.textContent = v;
  for (const el of document.querySelectorAll('[data-shot]')) if (el.src !== shots[garage.ride]) el.src = shots[garage.ride];
}
function betting() {
  const p = wagers.pick, poor = garage.coins < STAKES[0], shut = !progress.open('bet');
  $('bet').textContent = shut ? 'Locked' : p ? `${p.stake} coins` : 'None';
  $('betsays').textContent = poor ? `You need ${STAKES[0]} coins for a bet. Ride first to earn some.` : 'Win and you get double back. Lose, crash or go home first and the coins are gone.';
  if (shut) $('betsays').textContent = `Bets open after ${OPEN.bet} checkpoints. You have passed ${progress.total}.`;
  $('bets').replaceChildren(...(shut ? [] : wagers.offers).map((id) => make('li', {}, make('strong', { textContent: BETS[id].text }), make('div', { className: 'seg' }, ...STAKES.map((n) => {
    const on = p?.id === id && p.stake === n, b = make('button', { disabled: n > garage.coins }, make('b', { textContent: n }), make('small', { textContent: `win ${n * 2}` }));
    b.dataset.stake = n; b.dataset.bet = id; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `Bet ${n} coins: ${BETS[id].text}`); return b;
  })))));
}
function wager(result) { // the bet is decided
  if (!result) return;
  const b = wagers.last; onEvent({ type: result });
  banner(b.won ? 'Bet won' : 'Bet lost', b.won ? `+${b.stake * 2} coins` : `${b.stake} coins gone`, b.won ? 'gift' : 'alert');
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

// After a crash: once for free, then for coins, twice as much each time
const goPrice = () => (sim.backs ? 100 * 2 ** (sim.backs - 1) : 0);
function goOn() {
  const price = goPrice();
  if (!sim.over || !sim.saved || price > garage.coins) return;
  if (price) garage.earn(-price);
  if (replay.playing) replay.stop();
  replay.add(0, { x: 0, y: 0, back: true });
  sim.step(0, { x: 0, y: 0, back: true }); sim.events.length = 0;
  replay.sim = null; replay.used = false;
  if (!startStage) missions.jobs.forEach((j, i) => { if (!j.done) j.had = hadJobs[i]; });
  view.reset(); input.clear(); sound.wake(); full.fill();
  mode = 'ride'; menu.hidden = true; view.shop = false; back = 'home';
  $('hud').hidden = false; $('notes').replaceChildren(); $('banner').className = '';
  sound.handle({ type: 'goback' }, sim); voice.hear({ type: 'goback' }); document.activeElement?.blur();
}

function finish() {
  mode = 'end'; $('quick').hidden = true;
  wager(wagers.check(sim.stats, garage, true));
  hadJobs = missions.jobs.map((j) => j.had);
  missions.end();
  if (wagers.last?.won !== false) voice.quiet();
  const score = Math.floor(sim.score), old = best.get(), s = sim.stats, coins = Shop.earned(sim), record = score > old && !startStage;
  if (!startStage) { garage.earn(coins - given); given = coins; if (record) best.set(score); if (sim.p.d > far.get()) far.set(Math.floor(sim.p.d)); } // practice rides (?wave=) do not count
  $('hud').hidden = true;
  $('title').textContent = sim.over === 'busted' ? 'Busted' : sim.over === 'empty' ? 'Out of fuel' : sim.over ? 'Wrecked' : 'Ride over';
  $('text').textContent = record && old ? 'New best score!' : sim.over === 'busted' ? 'Too slow with police behind you.' : sim.over === 'empty' ? 'Look for the orange cans on the lane lines.' : sim.over ? 'The bike is finished. The police are not.' : 'You went home early.';
  const soon = progress.next, fresh = opened[opened.length - 1];
  if (fresh) $('text').textContent = `New: ${NEW[fresh][0]}. ${NEW[fresh][1]}`;
  else if (soon && !(record && old) && sim.over !== 'empty') $('text').textContent = coming(soon);
  $('text').className = fresh || (record && old) ? 'good' : '';
  $('fscore').textContent = num(score);
  $('fcoins').textContent = `+${num(startStage ? 0 : coins + paid)}`;
  const price = goPrice(), go = $('goon');
  go.hidden = !sim.over || !sim.saved; go.disabled = price > garage.coins;
  if (sim.saved) go.textContent = `Go on from checkpoint ${sim.saved.n}${price ? ` (${price} coins)` : ''}`;
  $('again').hidden = !sim.over || !replay.log.length;
  const rows = [['Best', num(Math.max(old, startStage ? 0 : score))], ['Distance', `${(sim.p.d / 1000).toFixed(1)} km`], ['Checkpoints', s.gates], ['Goals', s.goals], ['Tricks', s.tricks], ['Police taken out', s.takedowns], ['Cars blown up', s.wrecked], ['Bikes stolen', s.stolen], ['Bosses beaten', s.bosses], ['Longest jump', `${Math.round(s.jump)} m`], ['Backflips', s.flips]];
  if (wagers.last) rows.unshift(['Bet', wagers.last.won ? `Won ${wagers.last.stake * 2}` : `Lost ${wagers.last.stake}`]);
  due = !startStage && score > 0 ? { score, metres: Math.floor(sim.p.d), secs: Math.max(1, Math.ceil(sim.time)), ride: garage.ride } : null;
  placed();
  $('rows').replaceChildren(...rows.flatMap(([k, v]) => [make('dt', { textContent: k }), make('dd', { textContent: v })]));
  show('result');
}

const coming = (q) => `Next: ${NEW[q.kind][0].toLowerCase()}, after ${q.left} more checkpoint${q.left > 1 ? 's' : ''}.`;
function onEvent(e) {
  view.handle(e, sim);
  sound.handle(e, sim);
  voice.hear(e);
  buzz.feel(e, sim);
  if (e.type === 'gate' && sim.plan) progress.passed(e.n);
  else if (e.type === 'learned') { progress.learned(e.n); if (e.done) sound.handle({ type: 'mission' }, sim); }
  else if (e.type === 'opened') { opened.push(e.kind); banner(`New: ${NEW[e.kind][0]}`, NEW[e.kind][1], 'gift'); }
  if (e.type === 'score') {
    const at = view.toScreen(e.x, e.d);
    if (at.ok) note(`${e.label} +${num(e.points)}`, at.x, at.y, e.points >= 500);
  } else if (e.type === 'hit') {
    $('flash').className = '';
    void $('flash').offsetWidth;
    $('flash').className = 'on';
  } else if (e.type === 'arm') banner(ARMS[e.item][0], touch ? ARMS[e.item][2] : ARMS[e.item][1], 'gift');
  else if (e.type === 'zone') banner(...ZONES[e.zone], e.zone === 'base' ? 'alert' : '');
  else if (e.type === 'leg') { if (LEG[e.kind]) banner(LEG[e.kind], sim.goal.text, 'alert'); }
  else if (e.type === 'goal') banner('Goal reached', 'Some nitro and 20 coins.', 'gift');
  else if (e.type === 'perk') { banner(PERK[e.kind][0], PERK[e.kind][1], 'gift'); powers(); }
  else if (e.type === 'boss') banner(e.name, `${TRICK[e.kind].text}. That hurts it most.`, 'alert boss');
  else if (e.type === 'weak') banner('Weak spot', 'That hurt. Again!', 'gift');
  else if (e.type === 'trouble') { if (TROUBLE[e.kind]) banner(...TROUBLE[e.kind], 'alert'); }
  else if (e.type === 'mad') { document.body.classList.add('mad'); banner('Kamote mode', 'Nothing can hurt you. Smash everything.', 'gift'); }
  else if (e.type === 'madover') document.body.classList.remove('mad');
  else if (e.type === 'stage' && e.stage === 1 && sim.asking) banner('Police: pull over', 'They only want you to stop. Keep riding.', 'alert');
  else if (e.type === 'serious') banner('They lost their patience', 'Now they kick. Kick back with E when both lights flash.', 'alert');
  else if (e.type === 'boxin') banner('They box you in', 'A police car cuts in front. Go around it.', 'alert');
  else if (e.type === 'flat') banner('Flat tyre', 'Hold on, it is hard to steer for a moment.', 'alert');
  else if (e.type === 'earned') banner('Weapon ahead', 'You kicked for it.', 'gift');
  else if (e.type === 'bossdown') banner('Boss destroyed', 'It dropped the good stuff.', 'gift');
  else if (e.type === 'steal') banner(`Stolen: ${RIDES[e.kind].name}`, RIDES[e.kind].says, 'gift');
  else if (e.type === 'job') banner(`Deliver: ${JOB[e.kind][0]}`, e.risky ? 'It breaks easily. Big pay if it survives.' : 'Ride clean to the checkpoint.', 'gift');
  else if (e.type === 'ruined') banner(`${JOB[e.kind][0]} ruined`, 'No pay for that one.', 'alert');
  else if (e.type === 'delivered') banner('Delivered', `${e.coins} coins${e.fast ? ', fast' : ''}${e.care > 0.9 ? ', not a scratch' : ''}`, 'gift');
  else if (e.type === 'seen') banner('They saw you', 'Shake the police off first, then hide.', 'alert');
  else if (e.type === 'escape') banner(HIDE_WORD[e.how], 'The police lost you. The bike is patched up.', 'gift');
  else if (e.type === 'ride_on') banner(`${MATE[e.kind][0]} rides along`, MATE_WORD[e.kind], 'gift');
  else if (e.type === 'ride_off') banner(e.scared ? `${MATE[e.kind][0]} got off` : 'Thanks for the ride', e.scared ? 'Too many hits. No fare.' : `${e.coins} coins`, e.scared ? 'alert' : 'gift');
  else if (e.type === 'cargo') banner('Tank delivery', 'The chopper is bringing one. Shoot it down first.', 'alert');
  else if (e.type === 'jump' && jumps++ < 3) banner('Airborne', touch ? 'Trick button for Superman, Wheelie for a backflip' : 'E for Superman, W for a backflip');
  else if (e.type === 'bank' && banks++ < 2) banner(e.line ? 'Perfect line' : 'Banking', 'Slipper on the road fills your nitro.', 'gift');
  else if (e.type === 'mob') banner('Angry mob', 'They throw molotovs. Shoot their cab.', 'alert');
  else if (e.type === 'freeze' || e.type === 'thaw') { document.body.classList.toggle('frozen', e.type === 'freeze'); $('banner').className = ''; }
  else if (e.type === 'nuke') { $('white').className = ''; void $('white').offsetWidth; $('white').className = 'on'; }
  else if (e.type === 'over') {
    document.body.classList.remove('frozen', 'mad');
    mode = 'end';
    endT = 2.2;
    clearTimeout(quickT); quickT = setTimeout(() => { if (mode === 'end' && endT > 0) $('quick').hidden = false; }, 600); // not under a thumb that is still kicking
  }
}

// The powers of this ride, as small signs
let quickT = 0;
function powers() {
  $('perks').replaceChildren(...Object.entries(sim.perks).map(([k, n]) => { const el = make('i', { innerHTML: `<svg viewBox="0 0 24 24"><path d="${PERK[k][3]}"/></svg>`, title: PERK[k][0] }); el.style.color = PERK[k][2]; if (n > 1) el.append(make('b', { textContent: n })); return el; }));
}
// Crashed: straight into the next ride, without waiting for the result
function quick() { if (mode !== 'end' || !(endT > 0)) return; endT = 0; finish(); begin(); }
// Always something to go for: the goal of this stretch, then the own record, then the next gate
const HOW = {
  steer: () => (touch ? { stick: 'Push to steer', arrows: 'Hold an arrow to steer', slider: 'Slide to steer' }[input.kind] : 'Steer with A and D'),
  kick: () => (sim.kickable ? (touch ? 'Tap Kick' : 'Press E to kick') : 'Wait for the officer'),
  nitro: () => (touch ? 'Hold Nitro' : 'Hold Space for nitro'),
};
function aim() {
  const L = sim.lesson;
  if (L && L.good > 0 && L.well) return ['Good', `${L.n}/${STEPS.length}`];
  if (L?.on) return [HOW[L.step](), `${L.n + 1}/${STEPS.length}`];
  const g = sim.goal, p = sim.p, rec = view.farthest - p.d;
  if (g && !g.done && !g.broken) return [g.text, g.left !== undefined ? `${g.left.toFixed(1)} s` : g.kind === 'rival' ? `${Math.max(0, Math.round((sim.cops.find((c) => c.ace)?.d ?? p.d) - p.d))} m` : g.n > 1 ? `${g.now}/${g.n}` : ''];
  if (rec > 0 && rec < 600) return ['To beat your best', `${Math.ceil(rec / 10) * 10} m`];
  if (sim.stage && sim.gate) return [g?.done ? 'Goal reached. Checkpoint' : 'Checkpoint', `${Math.max(0, Math.ceil((sim.gate.d - p.d) / 10) * 10)} m`];
  return ['Run the red light', ''];
}
let shown = {}, jumps = 0, banks = 0;
const kickPad = $('pads').querySelector('[data-act=kick]');
const firePad = $('pads').querySelector('[data-act=fire]');
const nitroPad = $('pads').querySelector('[data-act=nitro]');
function text(id, v) { if (shown[id] !== v) $(id).textContent = shown[id] = v; }
function hud() {
  const p = sim.p;
  text('score', num(sim.score));
  text('mult', `x${sim.mult}`);
  $('mult').classList.toggle('hot', sim.mult > 1);
  $('combo').style.transform = `scaleX(${sim.combo ? sim.comboT / 4.5 : 0})`;
  $('rage').style.transform = `scaleX(${p.mad > 0 ? p.mad / 7 : sim.rage})`;
  text('speed', String(Math.round(p.v * 3.6)));
  text('lane', p.bank > 0.25 ? `Banking ${p.bank.toFixed(1)} s` : p.wheel > 0.6 ? `Wheelie ${p.wheelT.toFixed(1)} s` : sim.oncoming ? 'Wrong side: x2' : touch || !wagers.live ? '' : wagers.line(sim.stats));
  if (touch) { text('bettext', wagers.line(sim.stats)); $('bettext').hidden = !wagers.live || !!sim.boss; }
  const r = sim.ride, boss = sim.boss, prey = sim.prey;
  if (shown.stars !== sim.stars) { shown.stars = sim.stars; [...$('stars').children].forEach((el, i) => el.classList.toggle('on', i < sim.stars)); $('stars').setAttribute('aria-label', `Wanted level ${sim.stars} of 5`); }
  $('stolen').hidden = !r.stolen;
  text('ridename', r.stolen ? 'Stolen' : 'Bike');
  if (r.stolen) $('ridetime').style.transform = `scaleX(${Math.max(0, r.time / RIDES[r.kind].time)})`;
  $('boss').hidden = !boss;
  if (boss) { text('bossname', sim.goal?.kind === 'boss' ? boss.name : `${boss.name}: ${TRICK[boss.kind].text}`); $('bosshp').style.transform = `scaleX(${Math.max(0, boss.hp / boss.max)})`; }
  $('steal').hidden = $('stealpad').hidden = !prey;
  if (prey) {
    text('stealname', `Steal the ${RIDES[prey.kind].type.toLowerCase()}`);
    const at = view.toScreen(prey.o.x, prey.o.d, 2.6);
    $('steal').style.transform = `translate(${Math.min(stage.W - 120, Math.max(120, at.ok ? at.x : stage.W / 2)) | 0}px, ${Math.min(stage.H * 0.7, Math.max(stage.H * 0.3, at.ok ? at.y : stage.H)) | 0}px) translate(-50%, -100%)`;
  }
  const bare = p.gun === 'none', prize = sim.barrel || ((!sim.asking || sim.teachKick) && sim.kickable), now = !!sim.barrel || !!prize && (prize.state === 'windup' || prize.state === 'ram');
  text('gun', bare ? `Weapon in ${sim.need - sim.earned} kick${sim.need - sim.earned > 1 ? 's' : ''}` : GUNS[p.gun].name);
  if (shown.bare !== bare) { shown.bare = bare; firePad.classList.toggle('none', bare); $('gun').parentElement.classList.toggle('none', bare); }
  const cue = prize ? (now ? 'now' : 'ready') : ''; if (shown.cue !== cue) { shown.cue = cue; for (const el of [kickPad, $('kickrow')]) { el.classList.toggle('ready', cue === 'ready'); el.classList.toggle('now', cue === 'now'); } }
  const [say, count] = aim(); text('aimtext', say); text('aimnow', count); const L = sim.lesson, praise = !!L && L.good > 0 && L.well; $('aim').classList.toggle('done', praise || !!sim.goal?.done); $('aim').classList.toggle('teach', !!L && (praise || L.on));
  const at = L ? L.step || 'nitro' : ''; if (shown.learn !== at) document.body.dataset.learn = shown.learn = at; // only the buttons learned so far are there
  const press = L?.on ? L.step : ''; if (shown.press !== press) document.body.dataset.press = shown.press = press;
  const tier = Math.min(4, Math.floor(sim.mult / 2.4)); if (shown.tier !== tier) $('scorebox').dataset.tier = shown.tier = tier;
  text('ammo', p.ammo === Infinity ? '' : String(p.ammo)); text('ammopad', p.ammo === Infinity ? '' : String(p.ammo)); $('ammopad').hidden = p.ammo === Infinity;
  const fill = p.nitro.toFixed(2); if (shown.fill !== fill) nitroPad.style.setProperty('--fill', (shown.fill = fill));
  $('ragerow').classList.toggle('none', !(p.mad > 0) && sim.rage < 0.03);
  for (const [id, n] of [['grenade', p.grenades], ['freeze', p.freezes], ['nuke', p.nukes]]) for (const el of document.querySelectorAll(`[data-n=${id}]`)) {
    if (el.dataset.v === String(n)) continue;
    el.dataset.v = n;
    el.querySelector('b').textContent = n;
    el.classList.toggle('none', !n);
  }
  text('kickword', sim.canTrick || p.trick ? 'Trick' : 'Kick'); if (shown.trick !== !!p.trick) kickPad.classList.toggle('trick', (shown.trick = !!p.trick));
  const health = r.stolen ? Math.max(0, r.hp / RIDES[r.kind].hp) : p.armor / 100;
  $('ice').style.transform = `scaleX(${sim.frozen / 5})`;
  $('armor').style.transform = `scaleX(${health})`;
  $('armor').classList.toggle('low', health < 0.35);
  $('fuel').style.transform = `scaleX(${r.stolen ? 1 : p.fuel})`;
  if (shown.low !== (p.fuel < 0.25 && !r.stolen)) $('fuel').classList.toggle('low', (shown.low = p.fuel < 0.25 && !r.stolen));
  { const can = shown.low && sim.pickups.find((k) => k.kind === 'fuel' && k.d > p.d), side = can ? can.x - p.x : 0; // where to go, for as long as it is low
    text('lowfuel', !shown.low ? '' : p.dry ? 'Out of fuel' : !can ? 'Low fuel' : side < -1.2 ? '\u25C0 Fuel' : side > 1.2 ? 'Fuel \u25B6' : 'Fuel ahead'); $('lowfuel').hidden = !shown.low; }
  $('nitro').style.transform = `scaleX(${p.nitro})`;
  const job = sim.job; if (shown.job !== !!job) { $('jobrow').hidden = !(shown.job = !!job); $('hud').classList.toggle('loaded', !!job); }
  if (job) { text('jobname', JOB[job.kind][2] || JOB[job.kind][0]); const care = Math.max(0, job.care); $('jobcare').style.transform = `scaleX(${care.toFixed(2)})`; $('jobcare').classList.toggle('low', care < 0.35); }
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

// The bike on the menu and in the garage turns with the finger or the mouse
{
  let from = null; // the empty space around the bike belongs to the menu, so the menu listens
  menu.addEventListener('pointerdown', (e) => {
    if (!['home', 'garage'].includes(menu.dataset.screen) || e.target.closest('button, header, .tiles, .shelf')) return;
    from = { id: e.pointerId, x: stage.at(e.clientX, e.clientY)[0], t: performance.now() }; view.held = true; view.spinV = 0;
  });
  addEventListener('pointermove', (e) => {
    if (from?.id !== e.pointerId) return;
    const x = stage.at(e.clientX, e.clientY)[0], now = performance.now(), a = -(x - from.x) * 0.0105, dt = Math.max(0.008, (now - from.t) / 1000);
    view.spin = (view.spin || 0) + a; view.spinV = (view.spinV || 0) * 0.6 + Math.max(-9, Math.min(9, a / dt)) * 0.4; view.rest = 0; from.x = x; from.t = now;
  });
  const off = (e) => { if (from?.id !== e.pointerId) return; if (performance.now() - from.t > 90) view.spinV = 0; from = null; view.held = false; };
  addEventListener('pointerup', off); addEventListener('pointercancel', off);
}

const STEP = 1 / 60;
// A mistake in a sound, a message or one step must never stop the picture
const safely = (f, ...a) => { try { f(...a); } catch (e) { if (safely.said !== e.message) console.error(safely.said = e.message, e.stack); } };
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
  const gap = (now - last) / 1000, real = Math.min(0.1, gap);
  last = now;
  pack.riding = mode === 'ride' || mode === 'replay';
  if (mode === 'ride') {
    bank += real;
    const i = input.read();
    i.auto = autoFire; // the gun fires by itself at police
    while (bank > 0 && mode === 'ride') {
      const dt = Math.min(bank, STEP); // the last slice is shorter, which keeps fast screens smooth
      replay.add(dt, i);
      safely(() => sim.step(dt, i));
      bank -= dt;
      for (const e of sim.events.splice(0)) safely(onEvent, e);
    }
    bank = 0;
    if (!startStage) for (const j of missions.check(sim.stats)) {
      garage.earn(j.pay); paid += j.pay;
      banner(j.goal ? 'Mission done' : j.text, `${j.goal ? `${j.text}: ` : ''}+${j.pay} coins`, 'gift', true);
      sound.handle({ type: 'mission' }, sim);
    }
    if (wagers.live) wager(wagers.check(sim.stats, garage));
    safely(hud);
    turns.update(sim, real);
    view.watchSpeed(gap, !!sim.boss);
  } else if (mode === 'replay') { safely(() => replay.frame(real)); return; }
  else if (mode === 'end') { if (endT > 0) { if ((endT -= real) <= 0) finish(); } else if (menu.dataset.screen === 'result') replay.work(4); }
  safely(() => view.render(sim, mode === 'pause' ? 0 : real, mode === 'ride' || mode === 'pause' || mode === 'end'));
  safely(() => { voice.update(mode === 'pause' ? 0 : real, sim, view, mode === 'ride'); sound.update(sim, mode === 'ride'); });
}

// The crash once more, and the video of it
let files = window.claude ? null : { save: async ({ filename, data }) => { const a = make('a', { href: URL.createObjectURL(data), download: filename }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } };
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
  replay.play([sim.over === 'busted' ? 'Busted' : sim.over === 'empty' ? 'Out of fuel' : 'Wrecked', `Score ${num(sim.score)}`]);
}
replay.onvideo = () => { const ok = files && replay.video; $('save').hidden = !ok; $('saved').textContent = ok ? 'Your video is ready' : ''; if (ok) $('save').focus({ preventScroll: true }); };
function unplay() {
  if (replay.started) { replay.finish(); if (replay.sim.over) sim = replay.sim; } // the wreck that is on the road now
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

// The line in the menu that says what opens next
function news() { const q = progress.next; if (garage.refund) return; $('news').hidden = !q || !progress.total; if (q) $('news').textContent = coming(q); }
const DO = { teach: () => { progress.again = true; begin(); }, goon: goOn, way: () => { garage.nextWay(); sim = idle(); money(); }, land: () => { garage.nextLand(); sim = idle(); money(); }, replay: rerun, unplay, save: saveVideo, ride: begin, resume: () => pause(false), quit: finish, home: () => show('home') };
menu.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.stake) { wagers.choose(b.dataset.bet, +b.dataset.stake, garage.coins); sound.wake(); sound.handle({ type: 'click' }, sim); betting(); menu.querySelector(`[data-bet="${b.dataset.bet}"][data-stake="${b.dataset.stake}"]`)?.focus({ preventScroll: true }); }
  else if (b?.dataset.board) { list = b.dataset.board; board(); }
  else if (b?.dataset.tab) { tab = b.dataset.tab; shelves(true); }
  else if (b?.dataset.step) pick(BIKES[(BIKES.indexOf(picked) + +b.dataset.step + BIKES.length) % BIKES.length]);
  else if (b?.id === 'deal') deal();
  else if (b?.dataset.go) show(b.dataset.go);
  else if (b?.dataset.do) DO[b.dataset.do]();
});
$('pause').addEventListener('click', () => pause(true));
$('quick').addEventListener('click', quick);
const toggleMute = () => { sound.mute(!sound.muted); document.body.classList.toggle('silent', sound.muted); $('mute').setAttribute('aria-pressed', !sound.muted); $('mute').lastElementChild.textContent = sound.muted ? 'Off' : 'On'; };
$('mute').addEventListener('click', toggleMute);
function talk(on) {
  voice.on = on;
  if (!on) voice.quiet();
  $('talk').setAttribute('aria-pressed', on); $('talk').lastElementChild.textContent = on ? 'On' : 'Off';
  try { localStorage.setItem('kamote-rider-voices', on ? 'on' : 'off'); } catch { /* not remembered */ }
}
try { if (localStorage.getItem('kamote-rider-voices') === 'off') talk(false); } catch { /* on */ }
$('talk').addEventListener('click', () => talk(!voice.on));
function music(on) {
  sound.tune.on = on;
  $('music').setAttribute('aria-pressed', on); $('music').lastElementChild.textContent = on ? 'On' : 'Off';
  try { localStorage.setItem('kamote-rider-music', on ? 'on' : 'off'); } catch { /* not remembered */ }
}
try { if (localStorage.getItem('kamote-rider-music') === 'off') music(false); } catch { /* on */ }
$('music').addEventListener('click', () => music(!sound.tune.on));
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
// Fullscreen: a button in the menu, one beside the pause button, a row in the settings, and the V key
const FULL = [...document.querySelectorAll('[data-full]')];
function wide(on) { for (const b of FULL) { b.classList.toggle('out', on); b.setAttribute('aria-label', on ? 'Leave fullscreen' : 'Fullscreen'); } $('fullset').setAttribute('aria-pressed', on); $('fullset').lastElementChild.textContent = on ? 'On' : 'Off'; }
for (const b of FULL) { b.hidden = !full.can; b.addEventListener('click', () => full.toggle()); }
$('fullset').hidden = !full.can; $('fullset').addEventListener('click', () => full.toggle());
$('fullsays').hidden = full.can || full.installed;
$('fullsays').textContent = /iPhone|iPod/.test(navigator.userAgent) ? 'Fullscreen on iPhone: open the game in Safari, tap Share, then Add to Home Screen.' : 'Fullscreen is not allowed here. Open the game in its own browser tab.';
full.watch((on, byButton) => { wide(on); if (!on && !byButton) pause(true); });
wide(full.on);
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
  if (e.code === 'KeyP' || e.code === 'Escape') { if (mode === 'replay') unplay(); else if (!menu.hidden && ['garage', 'how', 'settings', 'jobs', 'board', 'betting', 'details'].includes(menu.dataset.screen)) show('back'); else pause(mode === 'ride'); }
  if (e.code === 'KeyM') toggleMute();
  if ((e.code === 'Enter' || e.code === 'KeyR') && mode === 'end' && endT > 0) { e.preventDefault(); quick(); return; }
  if (e.code === 'KeyC') setView(!eyes);
  if (e.code === 'KeyV' && full.can && !(e.target instanceof HTMLInputElement)) full.toggle();
  if ((e.code === 'Enter' || e.code === 'Space') && mode !== 'ride' && !menu.hidden && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); menu.querySelector(`#${menu.dataset.screen} .main`)?.click(); }
});
addEventListener('blur', () => pause(true));
document.addEventListener('visibilitychange', () => document.hidden && pause(true));
// A phone short of memory can take the picture away. The ride waits, and everything painted once is painted again when it is back.
const canvas3 = view.renderer.domElement, waits = $('paused').querySelector('p'), usual = waits.textContent;
canvas3.addEventListener('webglcontextlost', () => { if (mode === 'replay') unplay(); pause(true); waits.textContent = 'Your device took the picture away for a moment. Getting it back.'; });
canvas3.addEventListener('webglcontextrestored', () => { view.repaint(); waits.textContent = usual; });

if (import.meta.env.DEV) window.game = { input, sound, garage, missions, replay, voice, rerun, show, get sim() { return sim; }, view, begin, finish, onEvent, goOn, get mode() { return mode; }, set mode(v) { mode = v; }, hud };
show('home');
// Everything a ride needs is built, sent to the graphics chip and unpacked now, behind the loading screen
const models = [...view.warm()];
for (const [i, make] of models.entries()) { make(); at(0.4 + 0.35 * i / models.length); await pace(); }
await breathe();
await view.ready(sim, (f) => at(0.85 + 0.14 * f));
requestAnimationFrame(frame);
requestAnimationFrame(() => requestAnimationFrame(loaded));
// Voices, noises and music follow while the menu is already there: a third of the whole game
setTimeout(async () => { for (const part of [sound.tune, sound]) for (let i = 0; i < 2; i++) try { await part.unpack(); break; } catch { await new Promise((r) => setTimeout(r, 3000)); } /* no connection: once more, then without */ }, 300);
