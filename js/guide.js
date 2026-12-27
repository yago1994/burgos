import { beds } from './beds.js';
import { recordings } from './recordings.js';
// One transport owns the current reading. Media is requested only after a tap.
export class Guide {
  constructor(button, toggle, report) {
    this.button = button;
    this.toggle = toggle;
    this.report = report;
    this.levels = {};
    this.tracks = new Map();
    this.session = 0;
    this.fading = new Set();
    this.i = 0;
    this.active = false;
    this.labels = ['Listen', 'Pause', 'Continue'];
    this.toggle.onclick = () => this.sound(!this.enabled);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stopBed();
      else if (this.active) this.startBed();
    });
    window.addEventListener('pagehide', () => this.close());
  }

  prepare(lang, spans, enabled, save, id) {
    this.id = id;
    this.layers = window.sampleOnly && id !== 'santamaria' ? {} : beds[id];
    this.synthetic = !recordings[lang]?.[id] || !!(window.sampleOnly && id !== 'santamaria');
    this.lang = lang;
    this.spans = spans;
    this.enabled = enabled;
    this.save = save;
    this.labels = lang === 'es' ? ['Escuchar', 'Pausa', 'Continuar'] : ['Listen', 'Pause', 'Continue'];
    this.update();
  }

  update() {
    this.button.textContent = this.labels[this.active ? 1 : this.i || this.voice?.currentTime || this.paused ? 2 : 0];
    this.toggle.setAttribute('aria-pressed', String(this.enabled));
    const music = this.layers?.organ, ambience = this.layers?.river;
    this.toggle.hidden = !music && !ambience;
    this.toggle.textContent = this.lang === 'es'
      ? (music && ambience ? 'Música y ambiente' : music ? 'Música' : 'Ambiente')
      : (music && ambience ? 'Music & ambience' : music ? 'Music' : 'Ambience');
  }

  mark(i) {
    if (i === this.i && this.spans[i]?.classList.contains('on')) return;
    this.spans[this.i]?.classList.remove('on');
    this.i = i;
    const span = this.spans[i];
    if (!span) return;
    span.classList.add('on');
    const rect = span.getBoundingClientRect();
    if (rect.top < 110 || rect.bottom > innerHeight - 130) {
      span.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' });
    }
  }

  sound(value) {
    this.enabled = value;
    this.save(value);
    this.update();
    if (value && this.active) this.startBed();
    else this.stopBed(1.2);
  }

  level(track, value, seconds) {
    const gain = track.gain.gain;
    const now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(value, now + seconds);
  }

  setLevel(id, value) {
    this.levels[id] = value;
    this.mix(.08);
  }

  mix(seconds = 1.2) {
    // Drop both backgrounds by 12.4 dB while the guide speaks. The
    // opening and closing ramps are timed from the narration, as in mix.py.
    const t = this.voice?.currentTime || 0;
    const left = this.voice?.duration - t;
    const clip = n => Math.max(0, Math.min(1, n));
    let factor = .24;
    if (!this.synthetic) {
      factor += .4 * clip((1.85 - t) / 1.3);
      if (Number.isFinite(left)) {
        factor += .4 * clip((3.2 - left) / 1.2);
        factor *= clip(left / 2);
      }
    }
    for (const [id, track] of this.tracks) {
      this.level(track, this.levels[id] * factor, seconds);
    }
  }

  syncBed() {
    const t = this.voice.currentTime;
    for (const { el } of this.tracks.values()) {
      if (el.readyState < 1) continue;
      // Tracks loop when the story outlasts them, so compare positions around the loop.
      const length = el.duration || Infinity, want = Number.isFinite(length) ? t % length : t;
      const gap = Math.abs(el.currentTime - want);
      if (Math.min(gap, length - gap) > .14) el.currentTime = want;
    }
    if (t <= 2.2 || this.voice.duration - t < 3.2) this.mix(.24);
  }

  startBed() {
    if (!this.enabled || document.hidden || this.tracks.size || !Object.keys(this.layers).length) return;
    this.stopBed();
    try {
      this.ctx ||= new (window.AudioContext || window.webkitAudioContext)();
      this.ctx.resume().catch(() => this.stopBed());
      for (const [id, file] of Object.entries(this.layers)) {
        const el = new Audio(`audio/${file}.m4a`);
        el.loop = true;
        el.currentTime = this.voice?.currentTime || 0;
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        const node = this.ctx.createMediaElementSource(el);
        node.connect(gain).connect(this.ctx.destination);
        const track = { el, gain, node };
        this.tracks.set(id, track);
        el.play().catch(() => {
          if (this.tracks.get(id) !== track) return;
          this.tracks.delete(id);
          node.disconnect(); gain.disconnect();
          this.report(this.lang === 'es' ? 'No se ha podido reproducir una pista de fondo.' : 'A background track is unavailable.');
        });
      }
      this.mix(this.voice?.currentTime ? 1.2 : .1);
    } catch {
      this.stopBed();
      this.report(this.lang === 'es' ? 'Este navegador no admite la mezcla.' : 'Audio mixing is unavailable.');
    }
  }

  stopBed(fade = 0) {
    for (const stop of this.fading) stop();
    for (const track of this.tracks.values()) {
      const stop = () => {
        clearTimeout(track.timer);
        this.fading.delete(stop);
        track.el.pause(); track.node.disconnect(); track.gain.disconnect();
      };
      if (fade) { this.level(track, 0, fade); this.fading.add(stop); track.timer = setTimeout(stop, fade * 1000); }
      else stop();
    }
    this.tracks.clear();
  }

  toggleVoice() { return this.active ? this.pause() : this.play(); }

  async play() {
    const session = ++this.session;
    this.active = true;
    this.update();
    this.startBed();
    if (this.synthetic) return this.speak(session);
    const path = `audio/${this.lang}/${this.id}`;
    const el = this.voice ||= new Audio(path + '.m4a');
    const sync = () => {
      if (!this.active || session !== this.session) return;
      this.syncBed();
      if (!this.times) return;
      const i = this.times.filter(t => t <= el.currentTime).length - 1;
      if (i >= 0) this.mark(i);
    };
    el.ontimeupdate = sync;
    el.onended = () => { if (session === this.session) this.finish(); };
    el.onpause = () => { if (el.paused && !el.error && !el.ended && session === this.session && this.active) this.pause(); };
    try {
      // play() must run in the tap handler, before awaiting the cue sheet on iOS.
      const playback = el.play();
      const cues = this.times || window.previewCues?.[path + '.json'] || fetch(path + '.json')
        .then(r => r.json()).catch(() => null);
      const [, times] = await Promise.all([playback, cues]);
      if (session !== this.session) return;
      // A missing cue sheet should only disable highlighting.
      if (Array.isArray(times) && times.length === this.spans.length) this.times = times;
      sync();
    } catch {
      if (session !== this.session) return;
      el.onpause = null;
      el.pause();
      this.voice = null;
      this.synthetic = true;
      this.mix(.25);
      this.report(this.lang === 'es' ? 'Grabación no disponible. Lectura del dispositivo.' : 'Recording unavailable. Using the device voice.');
      this.speak(session);
    }
  }

  speak(session) {
    if (session !== this.session || !this.active) return;
    if (this.i >= this.spans.length) return this.finish();
    if (!window.speechSynthesis) {
      this.finish();
      return this.report(this.lang === 'es' ? 'Lectura no disponible.' : 'Reading aloud is unavailable.');
    }
    this.mark(this.i);
    const line = new SpeechSynthesisUtterance(this.spans[this.i].textContent);
    line.lang = this.lang === 'es' ? 'es-ES' : 'en-GB';
    line.rate = 0.95;
    line.onend = () => {
      if (session !== this.session) return;
      this.spans[this.i].classList.remove('on');
      this.i++;
      this.speak(session);
    };
    line.onerror = () => { if (session === this.session) this.pause(); };
    this.utterance = line;
    speechSynthesis.speak(line);
  }

  pause() {
    this.paused = true;
    this.session++;
    this.active = false;
    this.voice?.pause();
    if (this.synthetic && this.utterance) { window.speechSynthesis?.cancel(); this.utterance = null; }
    this.stopBed();
    this.update();
  }

  finish() {
    this.paused = false;
    this.active = false;
    this.spans?.[this.i]?.classList.remove('on');
    this.i = 0;
    if (this.voice) this.voice.currentTime = 0;
    this.stopBed(1.3);
    this.update();
  }

  close() {
    this.pause();
    this.spans?.[this.i]?.classList.remove('on');
    this.voice = this.times = null;
    this.i = 0;
    this.paused = false;
    this.synthetic = !recordings[this.lang]?.[this.id] || !!(window.sampleOnly && this.id !== 'santamaria');
    this.update();
  }
}
