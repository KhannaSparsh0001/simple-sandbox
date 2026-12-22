/**
 * Lightweight procedural WebAudio sound synthesizer (zero external assets).
 * Rate-limited so dense reactions never clip or degrade frame rate.
 */
export class SoundEngine {
  constructor() {
    this.enabled = false;
    this.ctx = null;
    this.lastPlayed = { switch: 0, spark: 0, sizzle: 0, pop: 0 };
  }

  toggle() {
    this.enabled = !this.enabled;
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (this.enabled && !this.ctx && typeof AudioCtx === 'function') {
      this.ctx = new AudioCtx();
    }
    if (this.enabled && this.ctx?.state === 'suspended') {
      this.ctx.resume?.();
    }
    return this.enabled;
  }

  _canPlay(kind, minIntervalMs) {
    if (!this.enabled || !this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume?.();
    }
    const now = performance.now();
    if (now - this.lastPlayed[kind] < minIntervalMs) return false;
    this.lastPlayed[kind] = now;
    return true;
  }

  playSwitch() {
    if (!this._canPlay('switch', 40)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(560, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.055);
    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  playSpark() {
    if (!this._canPlay('spark', 110)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(310, t + 0.065);
    gain.gain.setValueAtTime(0.1, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  playPop() {
    if (!this._canPlay('pop', 85)) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(50, t + 0.11);
    gain.gain.setValueAtTime(0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.115);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playSizzle() {
    if (!this._canPlay('sizzle', 130)) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.09);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    filter.type = 'highpass';
    filter.frequency.value = 1600;
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t);
  }
}
