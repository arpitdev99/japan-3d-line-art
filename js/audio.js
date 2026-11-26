/**
 * SEN (線) — Procedural Japanese Web Audio Soundscape
 * Pure Web Audio API synthesis: pentatonic Koto plucks, gentle wind/rain
 * harmonic shimmer, and crystalline temple chimes. Zero external assets.
 */

// Frequencies (Hz) for authentic Japanese pentatonic scales per chapter
const CHAPTER_SCALES = [
  // 0: Seijaku (In-sen / Miyako-bushi serene dawn)
  [293.66, 311.13, 392.0, 440.0, 523.25, 587.33, 622.25, 783.99],
  // 1: En (Hirajoshi twilight torii)
  [329.63, 349.23, 440.0, 493.88, 523.25, 659.25, 698.46, 880.0],
  // 2: Amaoto (Yo / Kumoi Kyoto rain)
  [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
  // 3: Tsuru (Sakura airy spring wind)
  [329.63, 349.23, 440.0, 493.88, 587.33, 659.25, 880.0, 987.77],
  // 4: Kintsugi (Ritsu luminous golden dawn)
  [261.63, 293.66, 392.0, 440.0, 523.25, 587.33, 783.99, 880.0],
];

export class SoundEngine {
  constructor() {
    this.enabled = false;
    this.chapterIndex = 0;
    this.ctx = null;
    this.masterGain = null;
    this.ambientGain = null;
    this.ambientFilter = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneGain = null;
    this.noiseSource = null;
    this._lastDrawNoteAt = 0;
    this._lastPluckAt = 0;
    this._pendingWelcome = false;
  }

  isEnabled() {
    return this.enabled;
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  _playWelcomeArpeggio() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(0.42, now + 0.45);
    this._tuneAmbienceForChapter(this.chapterIndex);
    // Gentle welcoming koto arpeggio
    const scale = this._scale();
    this._scheduleKotoNote(scale[0], now + 0.04, 0.24, 1.8);
    this._scheduleKotoNote(scale[2], now + 0.22, 0.2, 2.0);
    this._scheduleKotoNote(scale[4], now + 0.42, 0.16, 2.4);
  }

  unlock() {
    if (!this.enabled) return false;
    const ok = this._ensureContext();
    if (!ok || !this.ctx) return false;

    const finishUnlock = () => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      if (this._pendingWelcome) {
        this._pendingWelcome = false;
        try {
          this._playWelcomeArpeggio();
        } catch {
          // Ignore audio errors
        }
      }
    };

    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(finishUnlock).catch(() => {});
      } else {
        finishUnlock();
      }
      return true;
    } catch {
      return false;
    }
  }

  setEnabled(next, opts = {}) {
    const target = Boolean(next);
    if (target === this.enabled) return this.enabled;

    if (target) {
      if (opts && opts.deferContext && !this.ctx) {
        this.enabled = true;
        this._pendingWelcome = true;
        return true;
      }
      const ok = this._ensureContext();
      if (!ok) {
        this.enabled = false;
        this._pendingWelcome = false;
        return false;
      }
      this.enabled = true;
      try {
        if (this.ctx.state === 'suspended') {
          this._pendingWelcome = true;
          this.ctx
            .resume()
            .then(() => {
              if (this.enabled && this.ctx && this.ctx.state === 'running' && this._pendingWelcome) {
                this._pendingWelcome = false;
                this._playWelcomeArpeggio();
              }
            })
            .catch(() => {});
        } else {
          this._pendingWelcome = false;
          this._playWelcomeArpeggio();
        }
      } catch {
        this._pendingWelcome = true;
      }
    } else {
      this.enabled = false;
      this._pendingWelcome = false;
      if (this.ctx && this.masterGain) {
        try {
          const now = this.ctx.currentTime;
          this.masterGain.gain.cancelScheduledValues(now);
          this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
          this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        } catch {
          // Ignore
        }
      }
    }
    return this.enabled;
  }

  setChapter(index) {
    this.chapterIndex = ((index % CHAPTER_SCALES.length) + CHAPTER_SCALES.length) % CHAPTER_SCALES.length;
    if (!this.enabled || !this.ctx) return;

    try {
      this._tuneAmbienceForChapter(this.chapterIndex);
      const scale = this._scale();
      const now = this.ctx.currentTime;
      // Soft chapter transition chime + twin koto shimmer
      this._scheduleTempleChime(scale[4] * 2, now + 0.02, 0.11, 2.9);
      this._scheduleKotoNote(scale[1], now + 0.16, 0.18, 2.1);
      this._scheduleKotoNote(scale[3], now + 0.38, 0.16, 2.3);
    } catch {
      // Ignore audio errors
    }
  }

  playRipple(normalizedX = 0.5) {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this._lastPluckAt < 70) return;
    this._lastPluckAt = nowMs;

    try {
      const scale = this._scale();
      const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(normalizedX * scale.length)));
      const freq = scale[idx];
      const now = this.ctx.currentTime;
      this._scheduleKotoNote(freq, now, 0.24, 1.9);
      this._scheduleTempleChime(freq * 2, now + 0.03, 0.06, 1.5);
    } catch {
      // Ignore
    }
  }

  playPluck(normalizedX = 0.5, intensity = 0.7) {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this._lastPluckAt < 65) return;
    this._lastPluckAt = nowMs;

    try {
      const scale = this._scale();
      const idx = Math.max(0, Math.min(scale.length - 1, Math.floor(normalizedX * scale.length)));
      const freq = scale[idx];
      this._scheduleKotoNote(freq, this.ctx.currentTime, 0.22 * Math.max(0.2, Math.min(1, intensity)), 1.6);
    } catch {
      // Ignore
    }
  }

  playDrawNote(normalizedX = 0.5, normalizedY = 0.5) {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this._lastDrawNoteAt < 155) return;
    this._lastDrawNoteAt = nowMs;

    try {
      const scale = this._scale();
      const combined = Math.max(0, Math.min(0.999, (normalizedX * 0.65 + (1 - normalizedY) * 0.35)));
      const idx = Math.floor(combined * scale.length);
      const freq = scale[idx];
      this._scheduleKotoNote(freq, this.ctx.currentTime, 0.13, 1.25);
    } catch {
      // Ignore
    }
  }

  playStyleSwitch() {
    if (!this.enabled || !this.ctx) return;
    try {
      const scale = this._scale();
      const now = this.ctx.currentTime;
      this._scheduleTempleChime(scale[5], now, 0.1, 1.8);
    } catch {
      // Ignore
    }
  }

  destroy() {
    this.enabled = false;
    try {
      if (this.noiseSource) this.noiseSource.stop();
      if (this.droneOsc1) this.droneOsc1.stop();
      if (this.droneOsc2) this.droneOsc2.stop();
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close().catch(() => {});
      }
    } catch {
      // Ignore
    }
    this.ctx = null;
  }

  _scale() {
    return CHAPTER_SCALES[this.chapterIndex] || CHAPTER_SCALES[0];
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.connect(ctx.destination);

      // Soft filtered wind / Kyoto rain noise bed
      const bufferLen = ctx.sampleRate * 3;
      const noiseBuffer = ctx.createBuffer(1, bufferLen, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1;
        // Pink-ish soothing wind noise
        lastOut = (lastOut + 0.035 * white) / 1.035;
        data[i] = lastOut * 2.4;
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      const ambientFilter = ctx.createBiquadFilter();
      ambientFilter.type = 'bandpass';
      ambientFilter.frequency.setValueAtTime(620, ctx.currentTime);
      ambientFilter.Q.setValueAtTime(1.1, ctx.currentTime);

      const ambientGain = ctx.createGain();
      ambientGain.gain.setValueAtTime(0.08, ctx.currentTime);

      noiseSource.connect(ambientFilter);
      ambientFilter.connect(ambientGain);
      ambientGain.connect(master);
      noiseSource.start();

      // Ultra-soft harmonic sho / shakuhachi drone bed
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.032, ctx.currentTime);
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.setValueAtTime(420, ctx.currentTime);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(146.83, ctx.currentTime); // D3

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(220.0, ctx.currentTime); // A3

      osc1.connect(droneFilter);
      osc2.connect(droneFilter);
      droneFilter.connect(droneGain);
      droneGain.connect(master);
      osc1.start();
      osc2.start();

      this.ctx = ctx;
      this.masterGain = master;
      this.noiseSource = noiseSource;
      this.ambientFilter = ambientFilter;
      this.ambientGain = ambientGain;
      this.droneOsc1 = osc1;
      this.droneOsc2 = osc2;
      this.droneGain = droneGain;
      return true;
    } catch {
      return false;
    }
  }

  _tuneAmbienceForChapter(index) {
    if (!this.ctx || !this.ambientFilter || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    const scale = this._scale();
    const root = scale[0] * 0.5;
    const fifth = scale[3] * 0.5;

    if (this.droneOsc1 && this.droneOsc2) {
      this.droneOsc1.frequency.exponentialRampToValueAtTime(Math.max(60, root), now + 1.2);
      this.droneOsc2.frequency.exponentialRampToValueAtTime(Math.max(80, fifth), now + 1.2);
    }

    // Chapter 2 (amaoto) features slightly brighter rain shimmer; Chapter 3 (tsuru) airy breeze
    const filterFreqs = [520, 440, 1180, 760, 580];
    const bedLevels = [0.065, 0.055, 0.135, 0.09, 0.065];
    this.ambientFilter.frequency.exponentialRampToValueAtTime(filterFreqs[index] || 580, now + 1.0);
    this.ambientGain.gain.linearRampToValueAtTime(bedLevels[index] || 0.07, now + 1.0);
  }

  _scheduleKotoNote(freq, startTime, peakGain = 0.22, duration = 1.8) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const oscBody = ctx.createOscillator();
    const oscString = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    // Koto signature micro pitch-bend on pluck attack
    oscBody.type = 'triangle';
    oscBody.frequency.setValueAtTime(freq * 1.012, startTime);
    oscBody.frequency.exponentialRampToValueAtTime(freq, startTime + 0.055);

    oscString.type = 'sawtooth';
    oscString.frequency.setValueAtTime(freq * 2.004, startTime);
    oscString.frequency.exponentialRampToValueAtTime(freq * 2, startTime + 0.055);

    const stringMix = ctx.createGain();
    stringMix.gain.setValueAtTime(0.18, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 7.5), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.35), startTime + duration * 0.72);
    filter.Q.setValueAtTime(2.2, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    oscBody.connect(filter);
    oscString.connect(stringMix);
    stringMix.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    oscBody.start(startTime);
    oscString.start(startTime);
    oscBody.stop(startTime + duration + 0.05);
    oscString.stop(startTime + duration + 0.05);
  }

  _scheduleTempleChime(freq, startTime, peakGain = 0.1, duration = 2.4) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.type = 'sine';
    // Slight inharmonic metallic shimmer (rin bell overtone)
    osc2.frequency.setValueAtTime(freq * 2.756, startTime);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, startTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.45);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc1.connect(env);
    osc2.connect(overtoneGain);
    overtoneGain.connect(env);
    env.connect(this.masterGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration + 0.05);
    osc2.stop(startTime + duration + 0.05);
  }
}
