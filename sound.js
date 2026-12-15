// Christmas sounds, all generated in the browser (no audio files): sleigh bells, "ho ho ho", short carols, spoken wishes.
// Browsers only allow sound after the visitor has clicked or typed something, so nothing plays before that.
const KEY = 'ssSound', root = document.documentElement;
let ctx = null, out = null, unlocked = false;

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
    ctx = new AC(); out = master(ctx);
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
  hoho(c, o, t) {
    // a buzzing "voice" through the resonances of an "oh" vowel, with a breath of noise for each h
    [[0, 0.27, 138], [0.38, 0.27, 128], [0.76, 0.5, 116]].forEach(([d, len, pitch]) => {
      const at = t + d, env = c.createGain();
      noise(c, o, at, 0.1, 0.22, 700, 1);
      env.gain.setValueAtTime(0, at + 0.03); env.gain.linearRampToValueAtTime(1, at + 0.09);
      env.gain.setValueAtTime(1, at + len * 0.55); env.gain.linearRampToValueAtTime(0.0001, at + len + 0.08);
      for (const [freq, q, v] of [[440, 5, 0.9], [800, 7, 0.5], [2350, 9, 0.09]]) {
        const f = c.createBiquadFilter(), g = c.createGain();
        f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = v;
        env.connect(f); f.connect(g); g.connect(o);
      }
      for (const cents of [-7, 6]) {
        const s = c.createOscillator(); s.type = 'sawtooth'; s.detune.value = cents;
        s.frequency.setValueAtTime(pitch * 1.12, at); s.frequency.exponentialRampToValueAtTime(pitch * 0.82, at + len + 0.08);
        s.connect(env); s.start(at); s.stop(at + len + 0.1);
      }
    });
    return 1.4;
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

// play('bells' | 'hoho' | 'tune', delay in seconds) -> length in seconds, or 0 if sound is off or not allowed yet
export function play(name, delay = 0) { return ready() ? synth[name](ctx, out, ctx.currentTime + 0.03 + delay) : 0; }

// Only voices that run on the visitor's own device are used, so no text is sent to a speech service.
function voice() {
  const v = (window.speechSynthesis?.getVoices() || []).filter(x => x.localService && /^en/i.test(x.lang));
  return v.find(x => /david|mark|george|james|daniel|arthur|fred|ravi|male/i.test(x.name) && !/female/i.test(x.name)) || v[0] || null;
}
window.speechSynthesis?.getVoices(); // starts loading the list

// speaks a line in a deep, jolly voice; returns false if it can't
export function say(text, onEnd) {
  const v = ready() && voice();
  if (!v) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.pitch = 0.55; u.rate = 0.92; u.volume = 0.9;
  u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.cancel(); speechSynthesis.speak(u);
  return true;
}
export const hush = () => window.speechSynthesis?.cancel();
