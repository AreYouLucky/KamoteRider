// Engine, tyres and guns are made here with Web Audio. The music is in tune.js; the drums at the end only play without it. Voices, screams, horns, sirens and blasts are recordings from clips.js.
let CLIPS = {}, LOOPS = {}; // clips.js comes in the background, once the menu is there
import { Tune } from './tune.js';
import { bytes, pack, rest } from './bytes.js';
// Each bike has its own voice: k = pitch, gears = how far the revs swing, g = loudness, wave of the two tones, f = brightness, lump = uneven beat
const loudness = (b) => { // of a recorded line, every 30 ms
  const x = b.getChannelData(0), n = Math.round(b.sampleRate * 0.03), now = [], said = []; let sum = 0, top = 0.001;
  for (let i = 0; i < x.length; i += n) { let q = 0; for (let j = i; j < Math.min(x.length, i + n); j += 4) q += x[j] * x[j]; q = Math.sqrt(q / (n / 4)); now.push(q); top = Math.max(top, q); }
  for (let i = 0; i < now.length; i++) { now[i] /= top; if (now[i] > 0.08) sum++; said.push(sum); }
  return { now, said: said.map((v) => v / (sum || 1)) };
};
const any = (list) => list[Math.floor(Math.random() * list.length)];
const nearest = (list, p, far) => { let best = null; for (const o of list) { const d = Math.abs(o.d - p.d); if (d < far && !o.wrecked && !o.dead) { far = d; best = o; } } return best; };
const VOICE = {
  moto: { k: 1, gears: 34, g: 1 }, scooter: { k: 0.92, gears: 6, g: 0.75, f: 0.7 }, dirt: { k: 1.45, gears: 46, g: 1, f: 1.5 }, cafe: { k: 0.72, gears: 30, g: 1.1 },
  electric: { k: 5.2, gears: 0, g: 0.3, wave: 'sine', f: 6 }, cruiser: { k: 0.46, gears: 18, g: 1.5, f: 0.8, lump: 0.5 }, rally: { k: 0.66, gears: 26, g: 1.15, lump: 0.2 },
  naked: { k: 1.15, gears: 60, g: 1.2, f: 1.5 }, super: { k: 1.6, gears: 84, g: 1.05, f: 2 }, police: { k: 0.8, gears: 30, g: 1.1 },
};
const RADIO = 0.44; // the overdrive makes it loud already
export class Sound {
  constructor() { this.muted = false; this.tune = new Tune(); this.lines = new Map(); this.clips = new Map(); }
  // Unpack all recordings on the loading screen. This works before the player has touched anything.
  async unpack() {
    ({ CLIPS, LOOPS } = await import('./clips.js'));
    const A = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!A) return;
    const c = new A(1, 1, 44100), decode = async (k) => {
      try { const b = await c.decodeAudioData(bytes(CLIPS[k]).buffer); this.clips.set(k.replace('#', ''), b); if (k[0] !== '#') this.lines.set(k, Promise.resolve(Object.assign(b, { loud: loudness(b) }))); } catch { /* this one stays silent */ }
    };
    // The noises of the road first, then the lines, a few at a time so that the menu stays smooth
    const all = Object.keys(CLIPS).sort((a, b) => (b[0] === '#') - (a[0] === '#'));
    for (let i = 0; i < all.length;) { const n = pack.riding && all[i][0] !== '#' ? 1 : 3; await Promise.all(all.slice(i, i + n).map(decode)); i += n; await rest(300); if (this.ctx && Object.keys(LOOPS).every((k) => this.clips.has(k)) && !Object.keys(this.loops).length) this.record(); }
  }
  wake() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.ctx = new A());
    this.out = c.createDynamicsCompressor();
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.duck = c.createGain(); // turned down while somebody speaks
    const cap = (this.cap = c.createDynamicsCompressor()); // blasts and voices together never crackle
    cap.threshold.value = -9; cap.knee.value = 3; cap.ratio.value = 20; cap.attack.value = 0.001; cap.release.value = 0.12;
    this.out.connect(this.duck).connect(this.master).connect(cap).connect(c.destination);
    const len = c.sampleRate;
    this.noiseBuf = c.createBuffer(1, len, len);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    // Engine: two detuned saws through a low-pass
    this.eGain = this.gain(0);
    const lp = (this.eFilter = c.createBiquadFilter());
    lp.type = 'lowpass'; lp.frequency.value = 500;
    lp.connect(this.eGain);
    this.eng = [['sawtooth', 1], ['square', 0.502]].map(([type, k]) => { const o = c.createOscillator(); o.type = type; o.connect(lp); o.start(); return { o, k }; });
    // Siren: a tone swept by a slow wave
    this.sGain = this.gain(0);
    const siren = c.createOscillator(), lfo = c.createOscillator(), depth = c.createGain();
    siren.type = 'triangle'; siren.frequency.value = 980; lfo.type = 'sine'; lfo.frequency.value = 0.55; depth.gain.value = 360;
    lfo.connect(depth).connect(siren.frequency); siren.connect(this.sGain); siren.start(); lfo.start();
    // Rotor: chopped noise
    this.rGain = this.gain(0);
    const n = c.createBufferSource(), f = c.createBiquadFilter(), chop = c.createGain(), chopLfo = c.createOscillator(), cd = c.createGain();
    n.buffer = this.noiseBuf; n.loop = true; f.type = 'lowpass'; f.frequency.value = 260;
    chop.gain.value = 0.5; chopLfo.type = 'sawtooth'; chopLfo.frequency.value = 12; cd.gain.value = 0.5;
    chopLfo.connect(cd).connect(chop.gain); n.connect(f).connect(chop).connect(this.rGain); n.start(); chopLfo.start();
    // Tyres and slipper on the road: scraping noise, and a squeal near the limit
    this.tGain = this.gain(0);
    const scrape = c.createBufferSource(), band = (this.tFilter = c.createBiquadFilter());
    scrape.buffer = this.noiseBuf; scrape.loop = true; band.type = 'bandpass'; band.Q.value = 2.5; band.frequency.value = 1800;
    scrape.connect(band).connect(this.tGain); scrape.start();
    this.qGain = this.gain(0); this.squeal = c.createOscillator(); this.squeal.type = 'triangle'; this.squeal.frequency.value = 1250; this.squeal.connect(this.qGain); this.squeal.start();
    this.loops = {}; this.last = {};
    if (Object.keys(LOOPS).length && Object.keys(LOOPS).every((k) => this.clips.has(k))) this.record();
    this.tune.wire(c, this.duck);
    this.beat = 0;
    this.nextBeat = c.currentTime + 0.1;
  }
  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.out); return g; }
  mute(on) { this.muted = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 0.7, this.ctx.currentTime, 0.02); }

  // The game's sound as a stream, for the crash video
  tap() { if (!this.ctx) return null; if (!this.stream) { this.stream = this.ctx.createMediaStreamDestination(); this.cap.connect(this.stream); } return this.stream.stream; }
  // ---------- Recordings ----------
  // The loops run silently until they are needed
  record() {
    const c = this.ctx; this.loops = {}; this.last = {};
    for (const name of Object.keys(LOOPS)) {
      const b = this.clips.get(name); if (!b) continue;
      const s = c.createBufferSource(), g = this.gain(0), pan = c.createStereoPanner?.();
      s.buffer = b; s.loop = true; s.loopStart = 0.12; s.loopEnd = 0.12 + LOOPS[name];
      if (pan) { g.disconnect(); g.connect(pan).connect(this.out); }
      s.connect(g); s.start(0, 0.12 + Math.random() * LOOPS[name]);
      this.loops[name] = { g: g.gain, pan: pan?.pan, s };
    }
  }
  // One recorded sound. pan -1 to 1, rate = faster and higher, phone = as heard from a telephone. gap = at least this long after the last one
  play(name, vol, { pan = 0, rate = 1, at = 0, phone, gap = 0 } = {}) {
    const c = this.ctx, b = this.clips?.get(name); if (!b) return null;
    const t = c.currentTime; if (t + at < (this.last[name] ?? -9) + gap) return null;
    this.last[name] = t + at;
    const s = c.createBufferSource(), g = this.gain(vol); let end = s;
    s.buffer = b; s.playbackRate.value = rate;
    if (phone) end = end.connect(this.phoneLine());
    if (pan && c.createStereoPanner) { const q = c.createStereoPanner(); q.pan.value = Math.max(-1, Math.min(1, pan)); end = end.connect(q); }
    end.connect(g); s.start(t + at); s.onended = () => g.disconnect();
    return s;
  }
  // Is somebody speaking a line right now (or about to: the recording is still being unpacked)?
  talking() { const s = this.saying; return !!s && (!s.source || this.ctx.currentTime < s.from + s.dur); }
  // The rider or a policeman in pain: no text, never two at once, and never over a line that is being spoken. The blow itself is always heard
  shout(name, vol = 1, at = 0) {
    const t = this.ctx?.currentTime ?? 0; if (t < (this.quietTill || 0) || this.talking()) return;
    this.cry = this.play(name, vol * 1.25, { at, rate: 0.97 + Math.random() * 0.06 });
    if (this.cry) this.quietTill = t + at + this.clips.get(name).duration * 0.8;
  }
  // A police radio: a narrow band, driven too hard
  radio() {
    const c = this.ctx, hi = c.createBiquadFilter(), hi2 = c.createBiquadFilter(), mid = c.createBiquadFilter(), hot = c.createWaveShaper(), lo = c.createBiquadFilter();
    hi.type = hi2.type = 'highpass'; hi.frequency.value = hi2.frequency.value = 480; mid.type = 'peaking'; mid.frequency.value = 1700; mid.gain.value = 7; mid.Q.value = 0.9; lo.type = 'lowpass'; lo.frequency.value = 2900; lo.Q.value = 1.1;
    hot.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 5)); hot.oversample = '2x';
    hi.connect(hi2).connect(mid).connect(hot).connect(lo);
    return Object.assign(hi, { connect: (n) => lo.connect(n) });
  }
  // The button of the radio: a crackle before, hiss under the voice, a crackle and a short beep after
  squelch(t, dur) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.22, t); g.gain.setValueAtTime(0.035, t + 0.06); g.gain.setValueAtTime(0.24, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.16);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.18); s.onended = () => g.disconnect(); this.hiss = s;
    this.tone(1320, 1320, 0.07, 0.1, 'sine', dur + 0.12);
  }
  // Only the middle of the voice gets through a telephone
  phoneLine() { const c = this.ctx, hi = c.createBiquadFilter(), lo = c.createBiquadFilter(); hi.type = 'highpass'; hi.frequency.value = 420; hi.Q.value = 0.9; lo.type = 'lowpass'; lo.frequency.value = 3000; lo.Q.value = 1.2; hi.connect(lo); return Object.assign(hi, { connect: (n) => lo.connect(n) }); }

  // A recorded line. One at a time, and the rest of the noise steps back while it lasts.
  has(name) { return this.lines.has(name); }
  speak(name, who) {
    const phone = who === 'tita', far = who === 'police';
    const c = this.ctx; if (!c) return;
    this.hush();
    try { this.cry?.stop(); } catch { /* over already */ } this.cry = null; // a line begins: the shout before it makes room
    const mine = (this.saying = { name, who }), lines = this.lines;
    if (!lines.has(name)) { this.saying = null; return; }
    lines.get(name).then((buffer) => {
      if (this.saying !== mine) return;
      const s = c.createBufferSource(), g = c.createGain(), duck = this.duck.gain, t = c.currentTime;
      s.buffer = buffer; g.gain.value = phone ? 2.6 : far ? RADIO : 1.7; (phone ? s.connect(this.phoneLine()) : far ? s.connect(this.radio()) : s).connect(g); g.connect(this.master); if (far) this.squelch(t, buffer.duration); s.start();
      mine.source = s; mine.from = t + (c.outputLatency || c.baseLatency || 0); mine.dur = buffer.duration; mine.loud = buffer.loud;
      duck.cancelScheduledValues(t); duck.setTargetAtTime(0.34, t, 0.05); duck.setTargetAtTime(1, t + buffer.duration, 0.2);
    }).catch(() => lines.delete(name));
  }
  // Where the line being spoken is by now: how much of it is said, 0 to 1, and how loud this very moment is. null: nothing (or not yet)
  spoken() {
    const s = this.saying; if (!s?.source) return null;
    const t = this.ctx.currentTime - s.from; if (t > s.dur) return null;
    const i = Math.max(0, Math.min(s.loud.now.length - 1, Math.floor(t / 0.03))); return { said: t < 0 ? 0 : s.loud.said[i], level: t < 0 ? 0 : s.loud.now[i], left: s.dur - t };
  }
  hush() { if (!this.saying) return; try { this.saying.source?.stop(); if (this.saying.who === 'police') this.hiss?.stop(); } catch { /* over already */ } if (this.saying.source) this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, 0.1); this.saying = null; }

  tone(freq, to, len, vol, type = 'square', at = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.gain(0);
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); o.start(t); o.stop(t + len);
    o.onended = () => g.disconnect();
  }
  noise(freq, to, len, vol, type = 'lowpass', at = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + at, s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.gain(0);
    s.buffer = this.noiseBuf; f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g); s.start(t, Math.random() * 0.4, len); s.onended = () => g.disconnect();
  }

  // How a recording at (x, d) reaches the rider: quieter with the distance, from the left or right
  from(e, p, reach = 30) { return { k: 1 / (1 + (Math.hypot(e.x - p.x, e.d - p.d) / reach) ** 1.5), pan: Math.max(-0.8, Math.min(0.8, (e.x - p.x) / 9)) }; }
  scream(e, p) { const { k, pan } = this.from(e, p, 24); this.play(`scream-${any(['woman-1', 'woman-2', 'man-1', 'man-2'])}`, 0.75 * k, { pan, rate: 0.92 + Math.random() * 0.2, gap: 0.25 }); }
  horn(o, p, vol) { const { k, pan } = this.from(o, p, 18); this.play(`horn-${o.kind === 'jeepney' || o.kind === 'rage' ? 'jeepney' : o.kind === 'truck' || o.kind === 'bus' ? 'truck' : 'car'}`, vol * k, { pan, rate: 0.94 + Math.random() * 0.12, gap: 0.5 }); }

  handle(e, sim) {
    const p = sim.p;
    switch (e.type) {
      case 'boom': {
        const { k, pan } = this.from(e, p, 40), rate = 1.25 - Math.min(0.45, e.size * 0.25) + Math.random() * 0.1;
        this.play('explosion', Math.min(1, 0.45 + e.size * 0.35) * k, { pan, rate, gap: 0.05 }); this.play('crash', 0.5 * k, { pan, rate: 0.9 + Math.random() * 0.25, gap: 0.12 });
        if (!this.clips?.has('explosion')) this.noise(1400, 60, 0.8 * e.size, 0.8 * k); this.tone(110, 28, 0.5, 0.55 * k, 'sine');
        if (e.cop && k > 0.35) this.shout(any(['Aaagh!', 'Aaagh!', 'Aray ko, Mommy!']), 0.75 * k, 0.12);
        break;
      }
      case 'hit': this.play('thud', 0.9); this.play('crash', Math.min(0.7, e.damage / 40), { rate: 1.1 }); this.noise(3200, 200, 0.2, 0.3); this.shout(any(e.damage < 10 ? ['Ughhh!'] : e.damage < 20 ? ['Arrrgh!', 'Ughhh!'] : ['Arrrgh!', 'Aray! Aray! Aray!']), 1.05, 0.06); break;
      case 'smash': {
        const { k, pan } = this.from(e, p);
        if (e.kind === 'chicken') { for (let i = 0; i < 3; i++) this.tone(900 + Math.random() * 300, 1500, 0.07, 0.14 * k, 'sawtooth', i * 0.1); this.tone(1200, 700, 0.3, 0.16 * k, 'sawtooth', 0.32); }
        else { this.play('thud', 0.6 * k, { pan, rate: e.kind === 'cone' ? 1.7 : 1.15 }); if (e.kind !== 'cone') this.noise(2600, 500, 0.18, 0.35 * k, 'bandpass'); }
        break;
      }
      case 'mad': [110, 165, 220, 330].forEach((f, i) => this.tone(f, f * 2, 0.7, 0.2, 'sawtooth', i * 0.05)); this.play('explosion', 0.5, { rate: 1.3 }); this.shout('Wooohooo!', 1.1, 0.15); break;
      case 'madover': this.tone(660, 110, 0.6, 0.2, 'sawtooth'); break;
      case 'trouble': [494, 370, 494, 370].forEach((f, i) => this.tone(f, f, 0.14, 0.12, 'square', i * 0.15)); if (e.kind === 'rage') { const c = sim.cops.find((q) => q.kind === 'rage'); if (c) this.play('horn-jeepney', 0.7); } break;
      case 'swirl': this.noise(300, 2600, 1.2, 0.5, 'bandpass'); this.shout('Wooohooo!', 1.1); break;
      case 'spill': this.noise(900, 300, 0.4, 0.25, 'bandpass'); break;
      case 'spike': for (let i = 0; i < 4; i++) this.tone(2100 - i * 200, 1500, 0.05, 0.1, 'triangle', i * 0.06); break;
      case 'flat': this.noise(5200, 900, 0.9, 0.45, 'bandpass'); this.tone(170, 60, 0.12, 0.5, 'sine'); break;
      case 'bump': this.play('thud', 0.4 + e.power * 0.5, { rate: 0.95 + Math.random() * 0.15 }); if (e.power > 0.55) this.shout('Ughhh!', 0.8, 0.05); this.tone(130, 42, 0.16, 0.3 + e.power * 0.3, 'sine'); break;
      case 'crash': { const { k, pan } = this.from(e, p); this.play('crash', 0.7 * k, { pan, rate: 0.9 + Math.random() * 0.2, gap: 0.1 }); break; }
      case 'near': this.noise(700, 2600, 0.2, 0.28, 'bandpass'); this.tone(520 + Math.min(12, sim.combo) * 50, 780 + sim.combo * 50, 0.1, 0.1, 'triangle'); { const o = nearest(sim.traffic, p, 14); if (o && Math.random() < 0.6) this.horn(o, p, 0.6); } break;
      case 'kamote': this.tone(700, 1250, 0.09, 0.13, 'triangle'); break;
      case 'fuel': [330, 440, 660].forEach((f, i) => this.tone(f, f * 1.05, 0.12, 0.15, 'triangle', i * 0.07)); this.noise(900, 2600, 0.35, 0.1); break;
      case 'lowfuel': for (const t of [0, 0.22, 0.44]) this.tone(988, 988, 0.12, 0.13, 'square', t); break;
      case 'escape': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, 0.13, 'triangle', i * 0.08)); this.noise(500, 3000, 0.5, 0.2, 'bandpass'); break;
      case 'weak': this.play('crash', 0.9, { rate: 0.7 }); [392, 523, 784].forEach((f, i) => this.tone(f, f, 0.14, 0.15, 'square', 0.1 + i * 0.07)); break;
      case 'launch3': for (const t of [0, 0.12, 0.24]) this.tone(500, 2400, 0.5, 0.12, 'sawtooth', t); this.noise(800, 4000, 0.7, 0.3, 'bandpass'); break;
      case 'seen': [300, 220].forEach((f, i) => this.tone(f, f * 0.9, 0.18, 0.16, 'square', i * 0.16)); break;
      case 'job': case 'ride_on': [523, 784].forEach((f, i) => this.tone(f, f, 0.12, 0.13, 'triangle', i * 0.09)); break;
      case 'delivered': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, f, 0.14, 0.14, 'triangle', i * 0.07)); break;
      case 'ride_off': if (!e.scared) [784, 1047].forEach((f, i) => this.tone(f, f, 0.14, 0.13, 'triangle', i * 0.09)); break;
      case 'ruined': this.play('thud', 0.7, { rate: 0.7 }); this.tone(320, 90, 0.6, 0.18, 'sawtooth'); break;
      case 'ride_do': if (e.kind === 'friend') { this.play('thud', 0.6, { rate: 1.6 }); this.noise(3000, 900, 0.12, 0.3, 'bandpass'); } else if (e.kind === 'mechanic') for (const t of [0, 0.12, 0.24]) this.tone(1800, 1500, 0.05, 0.1, 'square', t); else if (e.kind === 'lola') this.noise(900, 2600, 0.35, 0.12); break;
      case 'dry': this.tone(170, 45, 1.1, 0.2, 'sawtooth'); break;
      case 'repair': [440, 554, 659, 880].forEach((f, i) => this.tone(f, f, 0.14, 0.14, 'triangle', i * 0.06)); break;
      case 'redlight': this.tone(2300, 2150, 0.5, 0.16, 'square'); this.tone(2380, 2230, 0.5, 0.12, 'square'); break;
      case 'stage': [220, 277, 330].forEach((f, i) => this.tone(f, f, 0.3, 0.16, 'sawtooth', i * 0.1)); break;
      case 'perk': [392, 523, 659, 1047].forEach((f, i) => this.tone(f, f, 0.2, 0.15, 'square', 0.25 + i * 0.06)); break;
      case 'goal': [659, 784, 988, 1319].forEach((f, i) => this.tone(f, f, 0.24, 0.17, 'triangle', i * 0.08)); break;
      case 'leg': [330, 330, 494].forEach((f, i) => this.tone(f, f, 0.12, 0.13, 'sawtooth', i * 0.11)); break;
      case 'shield': this.tone(1200, 300, 0.3, 0.2, 'triangle'); this.noise(3000, 800, 0.2, 0.2, 'bandpass'); break;
      case 'shock': this.noise(260, 50, 0.5, 0.5, 'lowpass'); this.tone(80, 30, 0.4, 0.5, 'sine'); break;
      case 'fling': this.noise(300, 2400, 0.28, 0.3, 'bandpass', 0.04); this.tone(e.counter ? 110 : 160, 34, 0.26, 0.6, 'sine'); if (e.counter) [660, 990].forEach((f, i) => this.tone(f, f, 0.16, 0.13, 'square', i * 0.07)); break;
      case 'slam': { const f = 392 * 1.06 ** Math.min(24, sim.combo); this.tone(f, f, 0.12, 0.13, 'triangle', 0.06); this.tone(f * 1.5, f * 1.5, 0.18, 0.12, 'triangle', 0.13); this.play('crash', 0.7); break; }
      case 'earned': [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.12, 0.13, 'triangle', i * 0.07)); break;
      case 'comboLost': this.tone(330, 150, 0.25, 0.08, 'triangle'); break;
      case 'windup': this.tone(620, 880, 0.18, 0.14, 'square'); break;
      case 'fire': this.noise(900, 70, 0.5, 0.45); this.tone(90, 30, 0.35, 0.5, 'sine'); break;
      case 'strafe': for (let i = 0; i < 9; i++) this.noise(2600, 400, 0.07, 0.3, 'bandpass', 0.8 + i * 0.11); break;
      case 'missile': for (let i = 0; i < 5; i++) this.tone(1250, 1250, 0.07, 0.11, 'square', i * 0.24); break;
      case 'lock': this.tone(1700, 1700, 0.5, 0.14, 'square'); break;
      case 'shot': if (e.gun === 'raygun') { this.tone(2400, 300, 0.24, 0.2, 'sawtooth'); this.tone(1200, 150, 0.26, 0.2, 'square'); } else if (e.gun === 'candy') { this.tone(300, 900, 0.12, 0.3, 'triangle'); this.noise(1400, 300, 0.18, 0.4); [880, 1109, 1319].forEach((f, i) => this.tone(f, f, 0.12, 0.1, 'triangle', 0.05 + i * 0.05)); } else if (e.gun === 'shotgun') { this.noise(2600, 90, 0.34, 0.62); this.tone(150, 36, 0.24, 0.5, 'square'); this.noise(2400, 1500, 0.05, 0.2, 'bandpass', 0.3); this.noise(1500, 2600, 0.05, 0.2, 'bandpass', 0.4); } else if (e.gun === 'staff') { this.noise(5200, 900, 0.3, 0.4, 'bandpass'); this.tone(1800, 90, 0.28, 0.24, 'sawtooth'); this.tone(70, 40, 0.3, 0.4, 'sine'); } else if (e.gun === 'smg') { this.noise(3400, 500, 0.07, 0.34, 'lowpass'); this.tone(240, 70, 0.05, 0.2, 'square'); } else { this.noise(4200, 300, 0.14, 0.42); this.tone(320, 60, 0.09, 0.28, 'square'); } break;
      case 'launch': if (e.gun === 'katyusha') { [0.14, 0.28].forEach((t) => this.noise(500, 3000, 0.6, 0.36, 'bandpass', t)); } if (e.gun === 'halo') [1319, 1568, 2093].forEach((f, i) => this.tone(f, f, 0.5, 0.1, 'sine', i * 0.06)); if (e.gun === 'bangus') { this.tone(260, 90, 0.16, 0.4, 'triangle'); this.noise(1800, 500, 0.25, 0.4, 'bandpass'); } if (e.gun === 'trident') this.tone(90, 45, 0.5, 0.4, 'sawtooth'); if (e.gun === 'fireworks') this.tone(700, 2600, 0.45, 0.12, 'sine'); this.noise(500, 2600, 0.5, 0.5, 'bandpass'); this.tone(140, 45, 0.3, 0.45, 'sine'); break;
      case 'throw': this.noise(900, 2200, 0.16, 0.25, 'bandpass'); break;
      case 'kick': this.noise(700, 1700, 0.1, 0.22, 'bandpass'); if (e.hit) { this.tone(150, 38, 0.2, 0.5, 'sine', 0.03); this.play('thud', 0.9, { at: 0.03 }); } if (this.ctx?.currentTime > (this.kiai || 0) && (e.hit || Math.random() < 0.4)) { this.shout('Hiyaaa!', 0.8); this.kiai = this.ctx.currentTime + 2.5; } break;
      case 'bonk': this.play('thud', 0.6 * this.from(e, p).k, { gap: 0.08 }); this.scream(e, p); break;
      case 'jump': if (Math.random() < 0.7) this.shout('Wooohooo!', 1, 0.15); this.noise(400, 2400, 0.6, 0.35, 'bandpass'); this.tone(180, 720, 0.45, 0.16, 'triangle'); break;
      case 'bank': (e.line ? [523, 784, 1047] : [440, 587]).forEach((f, i) => this.tone(f, f * 1.03, 0.11, 0.15, 'triangle', i * 0.06)); break;
      case 'wide': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 30); this.tone(1500, 900, 0.7, 0.12 * k, 'sawtooth'); this.noise(2600, 1500, 0.7, 0.3 * k, 'bandpass'); break; }
      case 'land': this.play('thud', 0.8, { rate: 0.8 }); if (e.bad) this.shout('Ughhh!'); this.tone(120, 40, 0.2, 0.6, 'sine'); this.noise(e.bad ? 3000 : 1300, 200, 0.2, 0.4); break;
      case 'gate': [523, 659, 784, 1047].forEach((f, i) => { this.tone(f, f, 0.22, 0.17, 'triangle', i * 0.07); this.tone(f * 2, f * 2, 0.12, 0.05, 'sine', i * 0.07); }); if (e.fast) this.tone(1568, 1568, 0.4, 0.12, 'triangle', 0.3); break;
      case 'trick': this.noise(400, 2200, 0.3, 0.22, 'bandpass'); this.tone(440, 880, 0.18, 0.08, 'triangle'); break;
      case 'goback': [392, 523, 784].forEach((f, i) => this.tone(f, f, 0.2, 0.15, 'triangle', i * 0.09)); break;
      case 'zone': { // each country has a few notes of its own
        const [notes, gap, wave] = { usa: [[392, 494, 587, 659, 587], 0.11, 'sawtooth'], russia: [[330, 392, 494, 466, 330], 0.16, 'triangle'], china: [[587, 659, 784, 880, 1175], 0.12, 'sine'], egypt: [[330, 349, 415, 440, 415, 349], 0.13, 'triangle'], alien: [[330, 466, 415, 622, 554], 0.15, 'sine'], heaven: [[523, 659, 784, 1047, 1319], 0.15, 'sine'], hell: [[147, 139, 131, 104], 0.2, 'sawtooth'], rainbow: [[523, 659, 587, 784, 698, 1047], 0.1, 'triangle'], ocean: [[392, 440, 523, 587, 523, 440], 0.12, 'sine'] }[e.zone] || [[330, 494], 0.12, 'triangle'];
        notes.forEach((f, i) => this.tone(f, f, gap * 2, wave === 'sawtooth' ? 0.07 : 0.14, wave, i * gap)); break;
      }
      case 'cargo': for (let i = 0; i < 3; i++) this.tone(740, 740, 0.12, 0.14, 'sawtooth', i * 0.2); break;
      case 'salvo': for (let i = 0; i < 3; i++) this.noise(500, 2200, 0.35, 0.3, 'bandpass', i * 0.16); break;
      case 'arm': [392, 523, 659, 784].forEach((f, i) => this.tone(f, f, 0.12, 0.16, 'square', i * 0.05)); break;
      case 'empty': this.tone(900, 500, 0.06, 0.16, 'square'); break;
      case 'molotov': this.noise(700, 1800, 0.25, 0.18, 'bandpass'); break;
      case 'burst': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 30); this.noise(6000, 2500, 0.18, 0.35 * k, 'highpass'); this.noise(700, 200, 0.7, 0.4 * k); break; }
      case 'freeze': this.tone(1400, 90, 0.8, 0.3, 'sine'); this.tone(2100, 140, 0.8, 0.12, 'triangle'); break;
      case 'thaw': this.tone(120, 1300, 0.4, 0.25, 'sine'); break;
      case 'nuke': this.tone(60, 22, 3.2, 1, 'sine'); this.noise(2600, 40, 3.4, 1); this.noise(300, 30, 4, 0.9, 'lowpass', 0.25); break;
      case 'mine': this.tone(300, 160, 0.12, 0.16, 'square'); break;
      case 'star': this.tone(880, 880, 0.09, 0.14, 'square'); this.tone(1175, 1175, 0.16, 0.14, 'square', 0.09); break;
      case 'patch': if (e.kind === 'boost') { [523, 784, 1047].forEach((f, i) => this.tone(f, f * 1.05, 0.14, 0.14, 'triangle', i * 0.05)); break; } this.noise(e.kind === 'ice' ? 5200 : 900, e.kind === 'ice' ? 2600 : 200, 0.3, 0.22); break;
      case 'broadside': [0, 0.1, 0.22].forEach((t) => { this.noise(420, 40, 0.8, 0.5, 'lowpass', t); this.tone(70, 28, 0.6, 0.45, 'sine', t); }); break;
      case 'rock': if (e.look === 'shark') { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 40); this.noise(2600, 500, 0.5, 0.5 * k); this.tone(190, 70, 0.16, 0.5 * k, 'square'); break; } else { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 40); this.noise(700, 60, 0.5, 0.7 * k); this.tone(90, 30, 0.35, 0.6 * k, 'sine'); break; }
      case 'click': this.tone(700, 520, 0.05, 0.12, 'triangle'); break;
      case 'steal': this.noise(500, 2600, 0.3, 0.3, 'bandpass'); [330, 440, 660].forEach((f, i) => this.tone(f, f * 1.1, 0.1, 0.16, 'square', 0.12 + i * 0.07)); if (e.kind === 'carabao') this.tone(170, 95, 0.9, 0.4, 'sawtooth', 0.3); if (e.kind === 'jeepney') [523, 659, 523, 784].forEach((f, i) => this.tone(f, f, 0.13, 0.15, 'sawtooth', 0.35 + i * 0.15)); break;
      case 'eject': this.shout('Aray! Aray! Aray!', 1.1, 0.1); this.tone(200, 900, 0.4, 0.25, 'triangle'); break;
      case 'boss': [110, 104, 98].forEach((f, i) => { this.tone(f, f * 0.97, 0.5, 0.35, 'sawtooth', i * 0.42); this.tone(f * 1.5, f * 1.45, 0.5, 0.2, 'square', i * 0.42); }); break;
      case 'bossact': this.tone(150, 230, 0.35, 0.25, 'sawtooth'); break;
      case 'bossdown': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.2, 0.18, 'square', 0.4 + i * 0.1)); break;
      case 'mission': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, 0.16, 'triangle', i * 0.08)); break;
      case 'over': if (e.why === 'wrecked') { this.quietTill = 0; this.shout('Aaaaaahhhh!', 1.2, 0.05); this.play('crash', 0.9); this.play('thud', 0.9, { at: 0.9 }); } [330, 262, 196, 131].forEach((f, i) => this.tone(f, f * 0.97, 0.4, 0.2, 'sawtooth', 0.3 + i * 0.22)); break;
    }
  }

  // What is going on around the rider, as loud as it is near
  surround(sim, live, set) {
    const L = this.loops; if (!L) return;
    const p = sim.p, on = (name, v, x = p.x) => { const l = L[name]; if (!l) return; set(l.g, live ? v : 0); if (l.pan) set(l.pan, Math.max(-0.7, Math.min(0.7, (x - p.x) / 10))); }, soft = (d, r) => 1 / (1 + (d / r) ** 2), slow = sim.frozen ? 0.25 : 1;
    const cop = nearest(sim.cops.filter((c) => !c.civil && c.kind !== 'mob'), p, 90), blocks = sim.things.some((o) => o.block && o.d - p.d < 90);
    on('siren', sim.stage ? (cop ? 0.05 + 0.24 * soft(Math.abs(cop.d - p.d), 14) : blocks ? 0.12 : 0.03) * slow : 0, cop?.x);
    const air = sim.chopper || (sim.boss?.air && sim.boss);
    on('chopper', air ? 0.62 * soft(Math.hypot(air.x - p.x, (air.d ?? p.d + 20) - p.d), 45) * slow : 0, air?.x);
    let cars = 0, afraid = 0, ax = 0;
    for (const o of sim.traffic) if (!o.wrecked) cars += soft(Math.abs(o.d - p.d), 28);
    on('traffic', Math.min(0.34, ({ city: 0.13, highway: 0.06, base: 0.02 }[sim.zone] ?? 0.03) + cars * 0.05) * slow);
    let angry = 0, mx = p.x;
    for (const q of sim.peds) { if (q.dead) continue; const k = soft(Math.hypot(q.x - p.x, q.d - p.d), 20); if (q.angry) { angry = Math.max(angry, k); mx = q.x; } else if (q.run) { afraid += k; ax += k * q.x; } }
    for (const c of sim.cops) if (c.kind === 'mob') { angry = Math.max(angry, soft(Math.abs(c.d - p.d), 26)); mx = c.x; }
    on('panic', Math.min(0.55, afraid * 0.22) * slow, afraid ? ax / afraid : p.x);
    on('mob', 0.6 * angry * slow, mx);
    // Whoever comes the other way leans on the horn
    if (live && sim.oncoming && this.ctx.currentTime > (this.hornAt || 0)) { const o = sim.traffic.find((q) => q.dir < 0 && !q.wrecked && q.d > p.d + 12 && q.d < p.d + 48 && Math.abs(q.x - p.x) < 2.2); if (o) { this.horn({ x: o.x, d: p.d + 10, kind: o.kind }, p, 0.75); this.hornAt = this.ctx.currentTime + 0.9 + Math.random(); } }
    const m = live && sim.cops.find((c) => c.kind === 'rage'); if (m && this.ctx.currentTime > (this.rageAt || 0)) { this.horn(m, p, 0.7); this.rageAt = this.ctx.currentTime + (m.state === 'chase' ? 2.2 : 0.9) + Math.random(); }
  }

  update(sim, playing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, p = sim.p, set = (a, v) => a.setTargetAtTime(v, t, 0.06);
    const live = playing && !sim.over;
    const gear = (p.v % 13) / 13;
    const E = VOICE[sim.ride.kind] || VOICE.moto;
    if (this.voiced !== E) { this.voiced = E; this.eng[0].o.type = E.wave || 'sawtooth'; this.eng[1].o.type = E.wave || 'square'; }
    const f = (52 + p.v * 1.3 + gear * E.gears + (p.boosting ? 40 : 0)) * E.k * (E.lump ? 1 + Math.sin(t * 38) * 0.06 * E.lump : 1);
    for (const { o, k } of this.eng) set(o.frequency, f * k);
    set(this.eFilter.frequency, (320 + p.v * 16 + (p.boosting ? 900 : 0)) * (E.f || 1));
    set(this.eGain.gain, live ? 0.12 * E.g : 0);
    const near = sim.cops.reduce((m, c) => (c.civil ? m : Math.min(m, Math.abs(c.d - p.d))), 60);
    this.surround(sim, live, set);
    const L = this.loops || {};
    set(this.sGain.gain, !L.siren && live && sim.stage ? 0.035 * (1 - near / 75) + 0.008 : 0);
    set(this.rGain.gain, !L.chopper && live && sim.chopper ? 0.7 : 0);
    const load = Math.abs(p.load || 0);
    set(this.tGain.gain, live ? 0.16 * p.drag + 0.5 * p.grind : 0); set(this.tFilter.frequency, p.grind ? 3400 : 1500 + p.v * 14);
    set(this.qGain.gain, live && !p.y ? Math.min(0.07, p.slip * 0.2) : 0); set(this.squeal.frequency, 1150 + p.slip * 260 + Math.sin(t * 47) * 60);
    const tune = this.tune.update(sim, live, !!this.saying, !!sim.over);
    if (!live || tune) { this.nextBeat = t + 0.05; return; }
    // Drums and bass; each wave adds a layer
    const st = sim.stage, sixteenth = 60 / (128 + st * 5) / 4;
    while (this.nextBeat < t + 0.12) {
      const b = this.beat++ % 32, at = Math.max(0, this.nextBeat - t);
      this.nextBeat += sixteenth;
      if (!st) { if (b % 8 === 0) this.tone(95, 40, 0.12, 0.2, 'sine', at); continue; }
      if (b % 4 === 0) this.tone(130, 38, 0.14, 0.42, 'sine', at);
      if (b % 8 === 4 && st > 1) this.noise(2400, 900, 0.1, 0.16, 'highpass', at);
      if (b % 4 === 2 || (st > 3 && b % 2)) this.noise(8000, 7000, 0.03, 0.07, 'highpass', at);
      const note = [0, 0, 12, 0, 3, 0, 12, 10][(b >> 1) % 8] + (b >= 24 ? -4 : b >= 16 ? 3 : 0);
      if (b % 2 === 0) { const n = 55 * 2 ** (note / 12); this.tone(n, n, sixteenth * 1.7, 0.13, 'sawtooth', at); }
      if (st > 4 && b % 3 === 0) { const n = 440 * 2 ** ([0, 3, 7, 10][b % 4] / 12); this.tone(n, n, 0.09, 0.035, 'square', at); }
    }
  }
}
