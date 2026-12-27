// All sound is made here with Web Audio, so there are no sound files to load.
// Each bike has its own voice: k = pitch, gears = how far the revs swing, g = loudness, wave of the two tones, f = brightness, lump = uneven beat
const loudness = (b) => { // of a recorded line, every 30 ms
  const x = b.getChannelData(0), n = Math.round(b.sampleRate * 0.03), now = [], said = []; let sum = 0, top = 0.001;
  for (let i = 0; i < x.length; i += n) { let q = 0; for (let j = i; j < Math.min(x.length, i + n); j += 4) q += x[j] * x[j]; q = Math.sqrt(q / (n / 4)); now.push(q); top = Math.max(top, q); }
  for (let i = 0; i < now.length; i++) { now[i] /= top; if (now[i] > 0.08) sum++; said.push(sum); }
  return { now, said: said.map((v) => v / (sum || 1)) };
};
const VOICE = {
  moto: { k: 1, gears: 34, g: 1 }, scooter: { k: 0.92, gears: 6, g: 0.75, f: 0.7 }, dirt: { k: 1.45, gears: 46, g: 1, f: 1.5 }, cafe: { k: 0.72, gears: 30, g: 1.1 },
  electric: { k: 5.2, gears: 0, g: 0.3, wave: 'sine', f: 6 }, cruiser: { k: 0.46, gears: 18, g: 1.5, f: 0.8, lump: 0.5 }, rally: { k: 0.66, gears: 26, g: 1.15, lump: 0.2 },
  naked: { k: 1.15, gears: 60, g: 1.2, f: 1.5 }, super: { k: 1.6, gears: 84, g: 1.05, f: 2 }, police: { k: 0.8, gears: 30, g: 1.1 },
};
export class Sound {
  constructor() { this.muted = false; }
  wake() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    const c = (this.ctx = new A());
    this.out = c.createDynamicsCompressor();
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.7;
    this.duck = c.createGain(); // turned down while somebody speaks
    this.out.connect(this.duck).connect(this.master).connect(c.destination);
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
    this.beat = 0;
    this.nextBeat = c.currentTime + 0.1;
  }
  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; g.connect(this.out); return g; }
  mute(on) { this.muted = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 0.7, this.ctx.currentTime, 0.02); }

  // The game's sound as a stream, for the crash video
  tap() { if (!this.ctx) return null; if (!this.stream) { this.stream = this.ctx.createMediaStreamDestination(); this.master.connect(this.stream); } return this.stream.stream; }
  // A recorded line. One at a time, and the rest of the noise steps back while it lasts.
  speak(name, data) {
    const c = this.ctx; if (!c) return;
    this.hush();
    const mine = (this.saying = { name }), lines = (this.lines ||= new Map());
    if (!lines.has(name)) lines.set(name, c.decodeAudioData(Uint8Array.from(atob(data), (q) => q.charCodeAt(0)).buffer).then((b) => Object.assign(b, { loud: loudness(b) })));
    lines.get(name).then((buffer) => {
      if (this.saying !== mine) return;
      const s = c.createBufferSource(), g = c.createGain(), duck = this.duck.gain, t = c.currentTime;
      s.buffer = buffer; g.gain.value = 1.5; s.connect(g).connect(this.master); s.start();
      mine.source = s; mine.from = t + (c.outputLatency || c.baseLatency || 0); mine.dur = buffer.duration; mine.loud = buffer.loud;
      duck.cancelScheduledValues(t); duck.setTargetAtTime(0.5, t, 0.05); duck.setTargetAtTime(1, t + buffer.duration, 0.2);
    }).catch(() => lines.delete(name));
  }
  // Where the line being spoken is by now: how much of it is said, 0 to 1, and how loud this very moment is. null: nothing (or not yet)
  spoken() {
    const s = this.saying; if (!s?.source) return null;
    const t = this.ctx.currentTime - s.from; if (t > s.dur) return null;
    const i = Math.max(0, Math.min(s.loud.now.length - 1, Math.floor(t / 0.03))); return { said: t < 0 ? 0 : s.loud.said[i], level: t < 0 ? 0 : s.loud.now[i], left: s.dur - t };
  }
  hush() { if (!this.saying) return; try { this.saying.source?.stop(); } catch { /* over already */ } if (this.saying.source) this.duck.gain.setTargetAtTime(1, this.ctx.currentTime, 0.1); this.saying = null; }
  // Somebody shouting, when the device has no voice for it
  mumble(pitch, n) { for (let i = 0; i < n; i++) { const f = 190 * pitch * (0.85 + Math.random() * 0.4); this.tone(f, f * (0.8 + Math.random() * 0.5), 0.09, 0.2, 'sawtooth', i * 0.105); this.tone(f * 3.1, f * 2.4, 0.07, 0.07, 'triangle', i * 0.105); } }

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

  handle(e, sim) {
    switch (e.type) {
      case 'boom': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 40); this.noise(1400, 60, 0.8 * e.size, 0.8 * k); this.tone(110, 28, 0.5, 0.7 * k, 'sine'); break; }
      case 'hit': this.noise(3200, 200, 0.28, 0.6); this.tone(180, 50, 0.22, 0.4, 'square'); break;
      case 'bump': this.noise(1500, 140, 0.2, 0.3 + e.power * 0.3); this.tone(130, 42, 0.16, 0.3 + e.power * 0.3, 'sine'); break;
      case 'crash': this.noise(2400, 300, 0.3, 0.35); break;
      case 'near': this.noise(700, 2600, 0.2, 0.28, 'bandpass'); this.tone(520 + Math.min(12, sim.combo) * 50, 780 + sim.combo * 50, 0.1, 0.1, 'triangle'); break;
      case 'kamote': this.tone(700, 1250, 0.09, 0.13, 'triangle'); break;
      case 'repair': [440, 554, 659, 880].forEach((f, i) => this.tone(f, f, 0.14, 0.14, 'triangle', i * 0.06)); break;
      case 'redlight': this.tone(2300, 2150, 0.5, 0.16, 'square'); this.tone(2380, 2230, 0.5, 0.12, 'square'); break;
      case 'stage': [220, 277, 330].forEach((f, i) => this.tone(f, f, 0.3, 0.16, 'sawtooth', i * 0.1)); break;
      case 'windup': this.tone(620, 880, 0.18, 0.14, 'square'); break;
      case 'fire': this.noise(900, 70, 0.5, 0.45); this.tone(90, 30, 0.35, 0.5, 'sine'); break;
      case 'strafe': for (let i = 0; i < 9; i++) this.noise(2600, 400, 0.07, 0.3, 'bandpass', 0.8 + i * 0.11); break;
      case 'missile': for (let i = 0; i < 5; i++) this.tone(1250, 1250, 0.07, 0.11, 'square', i * 0.24); break;
      case 'lock': this.tone(1700, 1700, 0.5, 0.14, 'square'); break;
      case 'shot': if (e.gun === 'smg') { this.noise(3400, 500, 0.07, 0.34, 'lowpass'); this.tone(240, 70, 0.05, 0.2, 'square'); } else { this.noise(4200, 300, 0.14, 0.42); this.tone(320, 60, 0.09, 0.28, 'square'); } break;
      case 'launch': this.noise(500, 2600, 0.5, 0.5, 'bandpass'); this.tone(140, 45, 0.3, 0.45, 'sine'); break;
      case 'throw': this.noise(900, 2200, 0.16, 0.25, 'bandpass'); break;
      case 'kick': this.noise(700, 1700, 0.1, 0.22, 'bandpass'); if (e.hit) { this.tone(150, 38, 0.2, 0.7, 'sine', 0.03); this.noise(1800, 200, 0.14, 0.5, 'lowpass', 0.03); } break;
      case 'bonk': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 30), f = 520 + Math.random() * 380; this.tone(190, 70, 0.12, 0.45 * k, 'sine'); this.tone(f, f * 1.7, 0.16, 0.13 * k, 'triangle', 0.03); this.tone(f * 1.7, f * 0.6, 0.5, 0.12 * k, 'triangle', 0.19); break; } // cartoon yelp
      case 'jump': this.noise(400, 2400, 0.6, 0.35, 'bandpass'); this.tone(180, 720, 0.45, 0.16, 'triangle'); break;
      case 'bank': (e.line ? [523, 784, 1047] : [440, 587]).forEach((f, i) => this.tone(f, f * 1.03, 0.11, 0.15, 'triangle', i * 0.06)); break;
      case 'wide': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 30); this.tone(1500, 900, 0.7, 0.12 * k, 'sawtooth'); this.noise(2600, 1500, 0.7, 0.3 * k, 'bandpass'); break; }
      case 'land': this.tone(120, 40, 0.2, 0.6, 'sine'); this.noise(e.bad ? 3000 : 1300, 200, 0.2, 0.4); break;
      case 'zone': [330, 494].forEach((f, i) => this.tone(f, f, 0.25, 0.12, 'triangle', i * 0.12)); break;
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
      case 'patch': this.noise(e.kind === 'ice' ? 5200 : 900, e.kind === 'ice' ? 2600 : 200, 0.3, 0.22); break;
      case 'rock': { const k = 1 / (1 + Math.abs(e.d - sim.p.d) / 40); this.noise(700, 60, 0.5, 0.7 * k); this.tone(90, 30, 0.35, 0.6 * k, 'sine'); break; }
      case 'click': this.tone(700, 520, 0.05, 0.12, 'triangle'); break;
      case 'steal': this.noise(500, 2600, 0.3, 0.3, 'bandpass'); [330, 440, 660].forEach((f, i) => this.tone(f, f * 1.1, 0.1, 0.16, 'square', 0.12 + i * 0.07)); if (e.kind === 'carabao') this.tone(170, 95, 0.9, 0.4, 'sawtooth', 0.3); if (e.kind === 'jeepney') [523, 659, 523, 784].forEach((f, i) => this.tone(f, f, 0.13, 0.15, 'sawtooth', 0.35 + i * 0.15)); break;
      case 'eject': this.tone(200, 900, 0.4, 0.25, 'triangle'); break;
      case 'boss': [110, 104, 98].forEach((f, i) => { this.tone(f, f * 0.97, 0.5, 0.35, 'sawtooth', i * 0.42); this.tone(f * 1.5, f * 1.45, 0.5, 0.2, 'square', i * 0.42); }); break;
      case 'bossact': this.tone(150, 230, 0.35, 0.25, 'sawtooth'); break;
      case 'bossdown': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.2, 0.18, 'square', 0.4 + i * 0.1)); break;
      case 'mission': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, 0.16, 0.16, 'triangle', i * 0.08)); break;
      case 'over': [330, 262, 196, 131].forEach((f, i) => this.tone(f, f * 0.97, 0.4, 0.2, 'sawtooth', 0.3 + i * 0.22)); break;
    }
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
    const near = sim.cops.reduce((m, c) => Math.min(m, Math.abs(c.d - p.d)), 60);
    set(this.sGain.gain, live && sim.stage ? 0.035 * (1 - near / 75) + 0.008 : 0);
    set(this.rGain.gain, live && sim.chopper ? 0.7 : 0);
    const load = Math.abs(p.load || 0);
    set(this.tGain.gain, live ? 0.16 * p.drag + 0.5 * p.grind : 0); set(this.tFilter.frequency, p.grind ? 3400 : 1500 + p.v * 14);
    set(this.qGain.gain, live && !p.y ? Math.min(0.07, p.slip * 0.2) : 0); set(this.squeal.frequency, 1150 + p.slip * 260 + Math.sin(t * 47) * 60);
    if (!live) { this.nextBeat = t + 0.05; return; }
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
