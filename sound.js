// Christmas sounds: Santa's laugh, sleigh bells, short carols, cartoon effects and spoken wishes.
// The laugh is a real recording (hoho.wav): "ho, ho, ho" by Vealhurl, Lingua Libre / Wikimedia Commons, CC BY-SA 4.0,
// https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Vealhurl-ho,_ho,_ho.wav - trimmed here, and slowed down and rearranged below.
// Everything else is generated in the browser.
// Browsers only allow sound after the visitor has clicked or typed something, so nothing plays before that.
const KEY = 'ssSound', root = document.documentElement;
let ctx = null, out = null, unlocked = false, laugh = null;
const laughFile = fetch('./hoho.wav').then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
export const loadLaugh = async c => { const b = await laughFile; if (b && !laugh) laugh = await c.decodeAudioData(b.slice(0)); return laugh; };

export const soundOn = () => root.dataset.sound !== 'off';

export function setSound(on) {
  root.dataset.sound = on ? 'on' : 'off'; // the garland's chimes read this too
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
  if (!on) {
    window.speechSynthesis?.cancel();
    if (ctx) { ctx.close(); ctx = out = null; } // also cuts off anything already playing
  } else unlock();
}
try { root.dataset.sound = localStorage.getItem(KEY) === 'off' ? 'off' : 'on'; } catch { root.dataset.sound = 'on'; }

function unlock() {
  if (!soundOn()) return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); out = master(ctx); loadLaugh(ctx).catch(() => {});
  }
  if (ctx.state === 'suspended') ctx.resume();
  if (!unlocked && window.speechSynthesis) { // phones want the first utterance to come from a tap
    const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
  }
  unlocked = true;
}
addEventListener('pointerup', unlock);
addEventListener('keydown', unlock);

const ready = () => soundOn() && ctx && ctx.state === 'running';

export function master(c) {
  const comp = c.createDynamicsCompressor(), g = c.createGain();
  comp.threshold.value = -16; comp.ratio.value = 5; g.gain.value = 0.7;
  g.connect(comp); comp.connect(c.destination);
  return g;
}

function tone(c, o, f, t, dur, vol, type = 'sine') {
  const osc = c.createOscillator(), g = c.createGain();
  osc.type = type; osc.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o); osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(c, o, t, dur, vol, freq, q) {
  const n = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(o); s.start(t);
}

const HOS = [[0.035, 0.25], [0.295, 0.24], [0.54, 0.275]]; // where each "ho" starts in hoho.wav, and how long it lasts
function laughing(c, o, t, pattern) {
  if (!laugh) return 0;
  // a little extra belly and a small wooden room around the voice
  const belly = c.createBiquadFilter(), room = c.createConvolver(), wet = c.createGain(), n = Math.round(c.sampleRate * 0.4), ir = c.createBuffer(1, n, c.sampleRate), d = ir.getChannelData(0);
  belly.type = 'lowshelf'; belly.frequency.value = 230; belly.gain.value = 5;
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.07));
  room.buffer = ir; wet.gain.value = 0.22;
  belly.connect(o); belly.connect(room); room.connect(wet); wet.connect(o);
  let at = t;
  for (const [i, speed, pause] of pattern) {
    const s = c.createBufferSource(), g = c.createGain(), r = speed * (0.98 + Math.random() * 0.04), len = HOS[i][1] / r;
    s.buffer = laugh; s.playbackRate.setValueAtTime(r * 1.04, at); s.playbackRate.linearRampToValueAtTime(r * 0.96, at + len); // each ho sags a touch
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(i === 2 ? 1.05 : 0.85, at + 0.012); g.gain.setValueAtTime(i === 2 ? 1.05 : 0.85, at + len - 0.03); g.gain.linearRampToValueAtTime(0, at + len);
    s.connect(g); g.connect(belly); s.start(at, HOS[i][0], HOS[i][1]);
    at += len + pause;
  }
  return at - t;
}

// each sound takes (context, output, start time), so it can be rendered offline for checking
export const synth = {
  bells(c, o, t) {
    for (let i = 0; i < 6; i++) {
      const at = t + i * 0.15, v = i % 2 ? 0.55 : 1;
      for (const f of [4150, 5230, 6380, 7710]) tone(c, o, f * (0.985 + Math.random() * 0.03), at + Math.random() * 0.012, 0.16 + Math.random() * 0.1, 0.045 * v);
      noise(c, o, at, 0.07, 0.16 * v, 7200, 1.2);
    }
    return 1.1;
  },
  // Santa's laugh. The recording holds three separate "ho"s; each pattern strings them together differently.
  // [which ho, speed (lower = deeper and bigger), pause before the next one]
  hoho(c, o, t, which = Math.floor(Math.random() * 3)) {
    return laughing(c, o, t, [
      [[0, 0.74, 0.02], [1, 0.72, 0.03], [2, 0.68, 0]],                                  // the classic
      [[2, 0.8, 0.22], [0, 0.78, 0], [1, 0.76, 0.01], [2, 0.66, 0]],                     // a "ho..." and then it gets him
      [[0, 0.7, 0.05], [1, 0.76, 0], [0, 0.8, 0], [2, 0.67, 0]],
    ][which]);
  },
  // a helpless belly laugh that speeds up, runs out of breath, and finishes with one big "hooo"
  giggle(c, o, t) {
    return laughing(c, o, t, [[0, 0.8, 0], [1, 0.82, 0], [0, 0.86, -0.02], [1, 0.9, -0.03], [0, 0.95, -0.04], [1, 1.0, -0.04], [0, 1.06, -0.03], [1, 1.1, 0.2], [2, 0.6, 0]]);
  },
  // slide whistle: up when he pops in, down when he ducks away
  slide(c, o, t, up = 1) {
    const s = c.createOscillator(), g = c.createGain(), vib = c.createOscillator(), vg = c.createGain(), [a, b] = up ? [480, 1250] : [1150, 380];
    s.type = 'sine'; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + 0.4);
    vib.frequency.value = 9; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(28, t + 0.4); vib.connect(vg); vg.connect(s.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 0.04); g.gain.setValueAtTime(0.13, t + 0.36); g.gain.linearRampToValueAtTime(0.0001, t + 0.5);
    s.connect(g); g.connect(o); noise(c, g, t, 0.45, 0.25, 2200, 2);
    for (const n of [s, vib]) { n.start(t); n.stop(t + 0.55); }
    return 0.5;
  },
  boing(c, o, t) { // a springy ruler
    const s = c.createOscillator(), g = c.createGain(), w = c.createOscillator(), wg = c.createGain();
    s.type = 'triangle'; s.frequency.setValueAtTime(210, t); s.frequency.exponentialRampToValueAtTime(120, t + 0.6);
    w.frequency.setValueAtTime(15, t); w.frequency.linearRampToValueAtTime(26, t + 0.6); wg.gain.setValueAtTime(75, t); wg.gain.exponentialRampToValueAtTime(3, t + 0.6);
    w.connect(wg); wg.connect(s.frequency); g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.62); s.connect(g); g.connect(o);
    for (const n of [s, w]) { n.start(t); n.stop(t + 0.65); }
    return 0.6;
  },
  pop(c, o, t) {
    const s = c.createOscillator(), g = c.createGain(); s.frequency.setValueAtTime(320, t); s.frequency.exponentialRampToValueAtTime(950, t + 0.06);
    g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09); s.connect(g); g.connect(o); s.start(t); s.stop(t + 0.1);
    return 0.1;
  },
  honk(c, o, t) { // clown horn: "honk-honk!"
    for (const [d, len, f0] of [[0, 0.13, 310], [0.19, 0.24, 345]]) {
      const f = c.createBiquadFilter(), g = c.createGain(), at = t + d; f.type = 'bandpass'; f.frequency.setValueAtTime(700, at); f.frequency.linearRampToValueAtTime(1250, at + 0.05); f.Q.value = 1.6;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.4, at + 0.015); g.gain.setValueAtTime(0.4, at + len - 0.04); g.gain.linearRampToValueAtTime(0.0001, at + len);
      for (const k of [1, 1.012]) { const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f0 * k * 0.9, at); s.frequency.linearRampToValueAtTime(f0 * k, at + 0.04); s.connect(f); s.start(at); s.stop(at + len + 0.02); }
      f.connect(g); g.connect(o);
    }
    return 0.45;
  },
  // opening bars of traditional carols: [note in semitones from C5, beats]
  tune(c, o, t, which = Math.floor(Math.random() * 3)) {
    const [beat, notes] = [
      [0.25, [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 3]]], // Jingle Bells
      [0.3, [[-5, 1], [0, 1], [0, 0.5], [2, 0.5], [0, 0.5], [-1, 0.5], [-3, 1], [-3, 1], [-3, 1], [2, 1], [2, 0.5], [4, 0.5], [2, 0.5], [0, 0.5], [-1, 1], [-5, 2]]], // We Wish You a Merry Christmas
      [0.3, [[7, 1.5], [5, 0.5], [4, 1], [2, 1], [0, 1], [2, 1], [4, 1], [0, 1], [2, 0.5], [4, 0.5], [5, 0.5], [2, 0.5], [4, 1.5], [2, 0.5], [0, 1], [-1, 1], [0, 2]]], // Deck the Halls
    ][which];
    let at = t;
    for (const [n, b] of notes) {
      const f = 523.25 * 2 ** (n / 12);
      tone(c, o, f, at, 1.1, 0.16); tone(c, o, f * 2, at, 0.7, 0.05); tone(c, o, f * 5.4, at, 0.16, 0.02); // music box
      at += b * beat;
    }
    return at - t + 0.8;
  },
};

// play(name of a sound above, delay in seconds) -> length in seconds, or 0 if sound is off or not allowed yet
export function play(name, delay = 0, ...opts) { return ready() ? synth[name](ctx, out, ctx.currentTime + 0.03 + delay, ...opts) : 0; }

// Picks the most human-sounding English male voice the browser offers. The best ones (Edge's "Natural" and Chrome's "Google"
// voices) run on Microsoft's or Google's servers, which receive the text. So lines marked private, such as those with a
// person's name, only ever use a voice on the visitor's own device.
function voice(priv) {
  const score = v => {
    const n = v.name.toLowerCase(), male = /\b(guy|davis|christopher|ryan|thomas|eric|roger|brian|andrew|steffan|william|liam|connor|prabhat|male|daniel|arthur|george|mark|david|james|fred|alex|ravi|rishi)\b/.test(n);
    return (male ? 10 : 0) + (/natural|premium|enhanced/.test(n) ? 6 : /google/.test(n) ? 4 : 0) + (/\b(ryan|thomas|george|daniel|arthur)\b|uk english male/.test(n) ? 2 : 0);
  };
  const all = (window.speechSynthesis?.getVoices() || []).filter(v => /^en/i.test(v.lang) && (v.localService || !priv));
  return all.sort((a, b) => score(b) - score(a))[0] || null;
}
window.speechSynthesis?.getVoices(); // starts loading the list

// speaks a line in a deep, jolly voice; returns false if it can't
export function say(text, onEnd, priv = false) {
  const v = ready() && voice(priv);
  if (!v) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.pitch = 0.72 + Math.random() * 0.08; u.rate = 0.97 + Math.random() * 0.06; u.volume = 1; // lower than this starts to sound robotic
  u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  return true;
}
export const hush = () => window.speechSynthesis?.cancel();
