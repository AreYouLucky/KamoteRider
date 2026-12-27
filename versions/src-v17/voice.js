// What people shout: a line of text at the bottom, and the voice of a Filipino speaker (made with ElevenLabs).
import { CLIPS } from './clips.js';
// Lines with a recording in clips.js are played. The others are read by the device.
const LINES = {
  start: ['me', 'Bahala na si Batman!', 'Late na ako sa trabaho!'],
  redlight: ['me', 'Pula ba \'yon? Akala ko mangga!', 'Hindi ko nakita, promise!'],
  near: ['me', 'Muntik na \'yon!', 'Makikiraan po!'],
  kick: ['me', 'Sipa ka diyan!', 'Tsinelas attack!'],
  jump: ['me', 'Lumilipad ako, Ma!'],
  steal: ['me', 'Pahiram lang, boss!', 'Test drive lang, promise!'],
  eject: ['me', 'Aray ko po!'],
  nuke: ['me', 'Ay, napalakas!'],
  boss: ['me', 'Hala, ang laki naman niyan!'],
  bossdown: ['me', 'Tumba! Sino pa?'],
  over: ['me', 'Nay, sorry po...', 'Hindi ko po kasalanan!'],
  stage: ['police', 'Hoy! Itabi mo \'yan!', 'Lisensya at rehistro!', 'Tigil! Isa kang kamote!'],
  windup: ['police', 'Huli ka ngayon!'],
  star: ['police', 'Nasaan ang helmet mo?!', 'Tumawag kayo ng backup!'],
  busted: ['police', 'Boss, lisensya nga.'],
  bossact: ['police', 'Akin ang kalsadang ito!'],
  bonk: ['tita', 'Ay, susmaryosep!', 'Aray! Ang likod ko!'],
  pass: ['tita', 'Dahan-dahan ka, anak!', 'Isusumbong kita sa nanay mo!', 'Kamote ka talaga!', 'Kumain ka na ba?', 'Kaya ka walang girlfriend!'],
};
const ALWAYS = new Set(['start', 'steal', 'boss', 'bossdown', 'over', 'busted']); // the others only now and then
const WHO = { me: ['Kamote', 1.05, 1.15], police: ['Pulis', 0.55, 1.1], tita: ['Tita', 1.75, 1.2] };

export class Voice {
  constructor(root, sound) {
    this.root = root; this.sound = sound; this.on = true;
    this.bag = {}; this.rest = 0; this.left = 0; this.level = 0; this.who = '';
    this.find = () => {
      const all = window.speechSynthesis?.getVoices() || [], by = (l) => all.find((v) => v.lang.toLowerCase().startsWith(l));
      this.best = by('fil') || by('tl') || by('id') || by('ms') || by('es'); // the last ones read Filipino letter by letter, close enough
    };
    this.find();
    window.speechSynthesis?.addEventListener?.('voiceschanged', this.find);
  }
  // Never the same line twice in a row: all of them come round first
  line(key) {
    const all = LINES[key].slice(1), bag = (this.bag[key] ||= []);
    if (!bag.length) { bag.push(...all.sort(() => Math.random() - 0.5)); if (bag.length > 1 && bag[0] === this.said) bag.push(bag.shift()); }
    return (this.said = bag.shift());
  }
  say(key, at) {
    const must = ALWAYS.has(key);
    if (!this.on || (!must && (this.rest > 0 || Math.random() < 0.45))) return;
    const who = LINES[key][0], [name, pitch, rate] = WHO[who], text = this.line(key);
    this.at = at; this.left = 1.5 + text.length * 0.035; this.rest = this.left + 4 + Math.random() * 3;
    // Each word lights up as it is spoken: long words take longer
    const words = text.split(' '), all = words.reduce((a, w) => a + w.length + 1, 0); let sum = 0;
    this.words = words.map((w) => { const el = Object.assign(document.createElement('b'), { textContent: w }), at = sum / all; sum += w.length + 1; return { el, at }; });
    this.root.className = `on ${who}`; this.who = who; this.synced = false;
    this.root.replaceChildren(Object.assign(document.createElement('small'), { textContent: name }), ...this.words.flatMap(({ el }, i) => (i ? [' ', el] : [el])));
    this.light(1);
    if (this.sound.muted) return;
    const S = window.speechSynthesis;
    if (CLIPS[text]) { S?.cancel(); this.sound.speak(text, CLIPS[text]); this.synced = !!this.sound.saying && this.sound.ctx.state === 'running'; if (this.synced) this.light(0); return; }
    if (this.best && S) {
      S.cancel();
      const u = new SpeechSynthesisUtterance(text);
      Object.assign(u, { voice: this.best, lang: this.best.lang, pitch, rate, volume: 1 });
      S.speak(u);
    } else this.sound.mumble(pitch, Math.min(9, Math.ceil(text.length / 4)));
  }
  light(said) { for (const { el, at } of this.words) el.className = said > at ? 'said' : ''; }
  hear(e, sim) {
    const p = sim.p, cop = () => sim.cops.reduce((a, c) => (c.d > p.d - 3 && (!a || c.d < a.d) ? c : a), null);
    if (e.type === 'kick' && !e.hit) return;
    if (e.type === 'steal') this.say(LINES[e.kind] ? e.kind : 'steal', p);
    else if (e.type === 'over') this.say(e.why === 'busted' ? 'busted' : 'over', p);
    else if (e.type === 'bonk') this.say('bonk', { x: e.x, d: e.d });
    else if (e.type === 'bossact') this.say('bossact', sim.boss);
    else if (LINES[e.type] && e.type !== 'start' && e.type !== 'pass') this.say(e.type, LINES[e.type][0] === 'police' ? cop() : p);
  }
  update(dt, sim, view, playing) {
    if (playing) this.rest -= dt;
    if (playing && this.rest <= 0 && sim.stage) { // titas on the pavement
      const t = sim.peds.find((o) => !o.dead && o.d > sim.p.d + 8 && o.d < sim.p.d + 24);
      if (t) { this.say('pass', t); this.rest = Math.max(this.rest, 1.5); }
    }
    if (this.left <= 0) { this.level = 0; return; }
    const now = this.synced && this.sound.spoken(); // the text stays exactly as long as the voice
    this.level = now ? now.level : 0;
    if (now) { this.light(now.said + 0.02); this.heard = true; this.left = now.left + 0.45; } else if (this.synced && this.heard) { this.light(1); this.heard = this.synced = false; this.left = Math.min(this.left, 0.45); }
    if ((this.left -= dt) <= 0) { this.root.className = ''; return; }
  }
  quiet() { this.left = 0; this.level = 0; this.heard = false; this.root.className = ''; window.speechSynthesis?.cancel(); this.sound.hush(); }
}
