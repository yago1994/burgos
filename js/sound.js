// Every sound is synthesised here: no audio files to download in the street.
let ac, out, noise;
export const mute = { on: false };
export function wake() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.8; out.connect(g).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === 'suspended') ac.resume();
}
const ok = () => ac && ac.state === 'running' && !mute.on;
function tone(f, len, { type = 'sine', v = 0.2, at = 0, to, attack = 0.004 } = {}) {
  if (!ok()) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}
function hush(len, { f = 1000, q = 1, v = 0.2, at = 0, type = 'bandpass', to, attack = 0.005 } = {}) {
  if (!ok()) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.05);
}
const pl = (f, at, v = 0.16, len = 0.9) => { tone(f, len, { type: 'triangle', v, at }); tone(f * 2, len * 0.5, { v: v * 0.35, at }); tone(f * 3.01, len * 0.25, { v: v * 0.18, at }); };
const D = 146.83, dor = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19], note = (i) => D * 2 ** (dor[i] / 12) * 2;
// Short original phrases in the Dorian mode, [scale step, beats].
const TUNES = {
  title: [[4, 1], [4, .5], [5, .5], [4, 1], [2, 1], [3, 1], [2, .5], [1, .5], [0, 2], [2, 1], [3, .5], [4, .5], [6, 1], [5, 1], [4, 3]],
  arrive: [[0, .5], [4, .5], [7, .5], [8, .5], [7, 1.5]], build: [[0, .5], [2, .5], [4, .5], [2, .5], [3, .5], [5, .5], [7, 1], [6, .5], [4, .5], [5, .5], [3, .5], [4, 2]],
  girl: [[7, 1], [5, 1], [4, 1.5], [2, .5], [3, 1], [1, 1], [0, 2]], sea: [[0, .75], [4, .75], [5, .5], [7, 1], [5, 1], [4, .75], [3, .75], [2, .5], [4, 2]],
  ride: [[0, .5], [0, .25], [0, .25], [4, .5], [4, .25], [4, .25], [7, .5], [6, .25], [5, .25], [4, 1], [2, .5], [2, .25], [3, .25], [4, .5], [2, .5], [0, 1]], win: [[0, .5], [2, .5], [4, .5], [7, 1], [6, .5], [7, .5], [8, .5], [9, .5], [11, 1], [9, .5], [7, 2]],
};
export const S = {
  click: () => { tone(1700 + Math.random() * 900, 0.03, { type: 'square', v: 0.035 }); hush(0.03, { f: 3200, v: 0.06 }); },
  tap: () => tone(620, 0.07, { type: 'triangle', v: 0.1 }),
  clang: () => { for (const [f, v] of [[523, .12], [1377, .09], [2150, .06], [3410, .04]]) tone(f, 1.1, { v }); hush(0.05, { f: 4200, v: 0.18 }); },
  drum: () => { tone(110, 0.35, { v: 0.5, to: 48 }); hush(0.05, { f: 400, v: 0.12 }); },
  boom: (k = 1) => { tone(95, 1.7 * k + 0.2, { v: 0.9 * k, to: 26 }); hush(2.2 * k + 0.2, { type: 'lowpass', f: 1800, to: 90, v: 0.7 * k }); },
  bell: () => { for (const [f, v, l] of [[196, .3, 4], [392, .16, 3], [466, .14, 2.6], [588, .1, 2], [784, .08, 1.6], [1047, .05, 1]]) tone(f, l, { v }); },
  knock: (n = 3) => { for (let i = 0; i < n; i++) { tone(170, 0.12, { v: 0.5, to: 90, at: i * 0.2 }); hush(0.03, { f: 900, v: 0.25, at: i * 0.2 }); } },
  hiss: (l) => hush(l, { f: 5200, q: 0.7, v: 0.12, attack: 0.3 }),
  glass: () => { for (let i = 0; i < 16; i++) tone(2200 + Math.random() * 3600, 0.18, { v: 0.05, at: Math.random() * 0.8 }); },
  hoof: () => { tone(230, 0.06, { type: 'square', v: 0.09, to: 120 }); tone(190, 0.06, { type: 'square', v: 0.07, to: 100, at: 0.09 }); tone(250, 0.05, { type: 'square', v: 0.06, to: 130, at: 0.17 }); },
  squawk: () => { for (let i = 0; i < 4; i++) tone(1300, 0.16, { type: 'sawtooth', v: 0.05, to: 700 + i * 90, at: i * 0.28 }); },
  pluck: (i) => pl(note(i), 0, 0.2, 1.3),
  rumble: (l) => { hush(l, { type: 'lowpass', f: 260, to: 620, v: 0.35, attack: l * 0.4 }); hush(l, { f: 900, q: 0.4, v: 0.08, attack: l * 0.5 }); },
  plunge: (d) => { hush(0.9, { type: 'lowpass', f: d ? 1800 : 300, to: d ? 160 : 2200, v: 0.5 }); for (let i = 0; i < 8; i++) tone(300 + Math.random() * 300, 0.09, { v: 0.09, to: 900, at: 0.15 + i * 0.09 }); },
  good: () => { pl(note(4), 0); pl(note(7), 0.12); pl(note(9), 0.24); }, bad: () => { tone(180, 0.22, { type: 'triangle', v: 0.2, to: 130 }); },
  shutter: () => { hush(0.04, { f: 5000, v: 0.25 }); hush(0.05, { f: 2600, v: 0.2, at: 0.08 }); },
  tune: (n) => { let t = 0; const b = n === 'ride' ? 0.3 : 0.42; for (const [i, l] of TUNES[n] || []) { pl(note(i), t, 0.17, Math.max(0.5, l * b * 1.8)); t += l * b; } },
};
export function speak(text, lang) {
  if (!('speechSynthesis' in window)) return false;
  if (speechSynthesis.speaking) { speechSynthesis.cancel(); return false; }
  const u = new SpeechSynthesisUtterance(text.replace(/\n+/g, ' ')); u.lang = lang === 'es' ? 'es-ES' : 'en-GB'; u.rate = 0.96;
  const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-').startsWith(u.lang)); if (v) u.voice = v; speechSynthesis.speak(u); return u;
}
export const quiet = () => { try { speechSynthesis.cancel(); } catch {} };
