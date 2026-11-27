/**
 * Procedural Spatial Soundscape & SFX for Cucina / Astro Wok
 * - Quiet midnight wind ambiance outside
 * - Cozy warm wok sizzle & kitchen hearth hum inside (smoothly crossfaded by camera position)
 * - Crisp subtle chimes for dishes, stars, wok toss, and recipe timers
 */

class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = false; // Starts silent until user clicks audio button (respects autoplay policy)
    this.ambientReady = false;
    this.windGain = null;
    this.kitchenGain = null;
    this.targetInside = 0; // 0 = outside in the night, 1 = inside the kitchen
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _initAmbience(ctx) {
    if (this.ambientReady) return;
    this.ambientReady = true;

    // 4-second looping pink-ish noise buffer shared by wind & gentle sizzle
    const dur = 4;
    const len = ctx.sampleRate * dur;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.05) * 0.5;
    }

    // 1. Outside night wind (low gentle resonant filter)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 320;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.04;
    windSrc.connect(windFilter).connect(this.windGain).connect(ctx.destination);
    windSrc.start();

    // 2. Inside kitchen soft sizzle & warm range hum
    const kitSrc = ctx.createBufferSource();
    kitSrc.buffer = buf;
    kitSrc.loop = true;
    const kitFilter = ctx.createBiquadFilter();
    kitFilter.type = 'bandpass';
    kitFilter.frequency.value = 2600;
    kitFilter.Q.value = 0.7;
    this.kitchenGain = ctx.createGain();
    this.kitchenGain.gain.value = 0.0;
    kitSrc.connect(kitFilter).connect(this.kitchenGain).connect(ctx.destination);
    kitSrc.start();
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      const ctx = this._ensureCtx();
      if (ctx) {
        this._initAmbience(ctx);
        this.setInsideBlend(this.targetInside);
        this.playClick();
      }
    } else if (this.ctx && this.windGain && this.kitchenGain) {
      const now = this.ctx.currentTime;
      this.windGain.gain.setTargetAtTime(0, now, 0.15);
      this.kitchenGain.gain.setTargetAtTime(0, now, 0.15);
    }
    return this.enabled;
  }

  /**
   * Smoothly crossfade between night wind (0) and cozy kitchen sizzle (1).
   */
  setInsideBlend(insideFactor) {
    this.targetInside = Math.max(0, Math.min(1, insideFactor));
    if (!this.enabled || !this.ctx || !this.windGain || !this.kitchenGain) return;
    const now = this.ctx.currentTime;
    const windVol = 0.048 * (1 - this.targetInside * 0.72);
    const kitVol = 0.038 * this.targetInside;
    this.windGain.gain.setTargetAtTime(windVol, now, 0.35);
    this.kitchenGain.gain.setTargetAtTime(kitVol, now, 0.35);
  }

  playClick() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.05);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playWokToss() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.48;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.42));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(850, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.14);
    filter.frequency.exponentialRampToValueAtTime(550, now + dur);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  playStarChime() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.035, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + idx * 0.07 + 0.55);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.58);
    });
  }

  playTimerDone() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880, 1174.66].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);
      gain.gain.setValueAtTime(0.08, now + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.42);
    });
  }
}

export const soundFX = new SoundFX();
