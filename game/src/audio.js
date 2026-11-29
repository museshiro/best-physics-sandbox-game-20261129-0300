// TUMBLEWORKS sound board: every sound is synthesized live with WebAudio.
// No audio files, no network — just oscillators and filtered noise.

const SoundBoard = {
  ctx: null,
  enabled: true,
  lastThud: 0,

  /** Turn sound on/off (wired to the Sound FX checkbox). */
  setEnabled(v) { this.enabled = !!v; },

  /** Create (or resume) the audio context on first user gesture. */
  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },

  /** A short tone: frequency slide, gain envelope, waveform. */
  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  },

  /** A burst of filtered noise, for impacts and explosions. */
  noise(dur, vol, lowFreq) {
    if (!this.enabled) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  },

  click() { this.tone(660, 0.06, 'square', 0.08); },
  place() { this.tone(180, 0.12, 'triangle', 0.22, 90); this.noise(0.06, 0.12, 900); },
  weld() { this.tone(440, 0.08, 'square', 0.1, 880); },
  rotate() { this.tone(520, 0.05, 'square', 0.07); },
  remove() { this.tone(300, 0.1, 'sawtooth', 0.1, 120); },

  /** Impact thud, scaled by hit strength and throttled so chaos stays audible. */
  thud(strength) {
    const now = performance.now();
    if (now - this.lastThud < 70) return;
    this.lastThud = now;
    const v = Math.min(0.35, 0.05 + strength * 0.02);
    this.tone(90, 0.14, 'sine', v, 45);
    this.noise(0.08, v * 0.7, 500);
  },

  pop() { this.tone(500, 0.09, 'sine', 0.2, 1200); this.noise(0.05, 0.15, 2500); },

  explosion() {
    this.noise(0.7, 0.5, 700);
    this.tone(120, 0.6, 'sine', 0.4, 30);
    this.tone(60, 0.5, 'sawtooth', 0.15, 25);
  },

  /** Little rising arpeggio when a challenge is cleared. */
  fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.22, 'triangle', 0.2), i * 110);
    });
  },

  fail() { this.tone(220, 0.3, 'sawtooth', 0.12, 110); },
};
