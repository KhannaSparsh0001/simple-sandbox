/**
 * Engine-adaptive procedural WebAudio ambient music + optional local audio track player.
 * Zero external dependencies; safely no-ops in headless/Node environments.
 */

const SCALES = {
  earth: {
    drone: [130.81, 196.0], // C3, G3
    notes: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], // C major pentatonic
    wave: 'sine',
    intervalMs: 2200,
    cutoff: 900,
  },
  cosmos: {
    drone: [73.42, 110.0], // D2, A2
    notes: [220.0, 293.66, 329.63, 440.0, 587.33], // D/A cosmic fifths & ninths
    wave: 'triangle',
    intervalMs: 3100,
    cutoff: 620,
  },
  quantum: {
    drone: [110.0, 164.81], // A2, E3
    notes: [220.0, 261.63, 329.63, 392.0, 493.88, 659.25], // Am9 crystalline arp
    wave: 'triangle',
    intervalMs: 1150,
    cutoff: 1500,
  },
};

export function resolveMusicScene(engineId, sandboxMode = 'earth') {
  if (engineId === 'cosmos') return 'cosmos';
  if (engineId === 'quantum') return 'quantum';
  if (sandboxMode === 'space' || sandboxMode === 'cosmos') return 'cosmos';
  if (sandboxMode === 'em') return 'quantum';
  return 'earth';
}

export class MusicEngine {
  constructor() {
    this.enabled = false;
    this.paused = false;
    this.scene = 'earth';
    this.ctx = null;
    this.masterGain = null;
    this.filter = null;
    this.droneOscs = [];
    this.timerId = null;
    this.stepIdx = 0;

    // Optional local track override
    this.trackEl = null;
    this.trackUrl = '';
    this.trackName = '';
  }

  _ensureContext() {
    const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!this.ctx && typeof AudioCtx === 'function') {
      this.ctx = new AudioCtx();
    }
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume?.();
    }
    if (!this.masterGain && typeof this.ctx.createGain === 'function') {
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = SCALES[this.scene].cutoff;
      this.filter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    return true;
  }

  _targetGain() {
    if (!this.enabled || this.trackEl) return 0;
    return this.paused ? 0.05 : 0.14;
  }

  _syncGain() {
    if (this.trackEl) {
      this.trackEl.volume = this.paused ? 0.15 : 0.45;
      if (this.enabled && this.trackEl.paused) {
        this.trackEl.play?.().catch?.(() => {});
      } else if (!this.enabled && !this.trackEl.paused) {
        this.trackEl.pause?.();
      }
    }
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime ?? 0;
    if (typeof this.masterGain.gain.setTargetAtTime === 'function') {
      this.masterGain.gain.setTargetAtTime(this._targetGain(), t, 0.18);
    } else {
      this.masterGain.gain.value = this._targetGain();
    }
  }

  _startProcedural() {
    if (!this._ensureContext() || this.trackEl) return;
    this._stopProceduralNodes();

    const spec = SCALES[this.scene] || SCALES.earth;
    const t = this.ctx.currentTime ?? 0;
    if (this.filter) {
      this.filter.frequency.setValueAtTime?.(spec.cutoff, t);
    }

    for (let i = 0; i < spec.drone.length; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sine' : spec.wave;
      osc.frequency.setValueAtTime(spec.drone[i], t);
      osc.detune?.setValueAtTime?.(i === 0 ? -4 : 5, t);
      g.gain.setValueAtTime(i === 0 ? 0.32 : 0.18, t);
      osc.connect(g).connect(this.filter);
      osc.start(t);
      this.droneOscs.push({ osc, gain: g });
    }

    this._scheduleLoop();
    this._syncGain();
  }

  _scheduleLoop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.enabled || this.trackEl || !this.ctx) return;
    const spec = SCALES[this.scene] || SCALES.earth;
    this.timerId = setInterval(() => {
      this._playNote();
    }, spec.intervalMs);
  }

  _playNote() {
    if (!this.enabled || this.trackEl || !this.ctx || !this.filter) return;
    if (this.ctx.state === 'suspended') return;
    const spec = SCALES[this.scene] || SCALES.earth;
    const freq = spec.notes[this.stepIdx % spec.notes.length];
    this.stepIdx = (this.stepIdx + 1 + (this.scene === 'cosmos' ? 1 : 0)) % spec.notes.length;

    const t = this.ctx.currentTime ?? 0;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = spec.wave;
    osc.frequency.setValueAtTime(freq, t);
    const dur = this.scene === 'quantum' ? 0.65 : 1.9;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(this.scene === 'quantum' ? 0.14 : 0.18, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.filter);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _stopProceduralNodes() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    for (const item of this.droneOscs) {
      try {
        item.osc.stop?.();
        item.osc.disconnect?.();
        item.gain.disconnect?.();
      } catch {
        // Ignore already-stopped oscillator
      }
    }
    this.droneOscs = [];
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      if (!this.trackEl) this._startProcedural();
      else this._syncGain();
    } else {
      this._syncGain();
      this._stopProceduralNodes();
    }
    return this.enabled;
  }

  setScene(engineId, sandboxMode = 'earth', paused = this.paused) {
    const nextScene = resolveMusicScene(engineId, sandboxMode);
    const sceneChanged = nextScene !== this.scene;
    this.scene = nextScene;
    this.paused = Boolean(paused);
    if (this.enabled && !this.trackEl && sceneChanged) {
      this._startProcedural();
    } else {
      this._syncGain();
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this._syncGain();
  }

  loadTrack(url, name = 'Custom Track') {
    this.clearTrack({ resumeProcedural: false });
    if (!url || typeof Audio !== 'function') return false;
    const el = new Audio(url);
    el.loop = true;
    el.volume = this.paused ? 0.15 : 0.45;
    this.trackEl = el;
    this.trackUrl = url;
    this.trackName = name;
    this._stopProceduralNodes();
    this.enabled = true;
    this._syncGain();
    return true;
  }

  clearTrack({ resumeProcedural = true } = {}) {
    if (this.trackEl) {
      this.trackEl.pause?.();
      this.trackEl.src = '';
      this.trackEl = null;
    }
    if (this.trackUrl && typeof URL?.revokeObjectURL === 'function') {
      try {
        URL.revokeObjectURL(this.trackUrl);
      } catch {
        // Ignore non-object URLs
      }
    }
    this.trackUrl = '';
    this.trackName = '';
    if (resumeProcedural && this.enabled) {
      this._startProcedural();
    } else {
      this._syncGain();
    }
  }

  dispose() {
    this.enabled = false;
    this.clearTrack({ resumeProcedural: false });
    this._stopProceduralNodes();
  }
}
