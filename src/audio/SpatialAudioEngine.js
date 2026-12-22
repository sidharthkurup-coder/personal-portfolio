import { sampleWaypoint } from "../config/motionConfig";

const PENTATONIC_SCALE = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const MASTER_LEVEL = 0.55;
const SAFE_FLOOR = 0.0001;

/**
 * Zero-asset procedural spatial Web Audio engine.
 * Strictly opt-in (starts OFF) and initialized only after an explicit user gesture.
 * Features a sub-harmonic obsidian drone, Paul Kellet pink-noise atmospheric wind bed,
 * real-time Lenis scroll modulation, click-free tab auto-ducking, and tactile micro-SFX.
 */
class SpatialAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.initialized = false;
    this.masterGain = null;
    this.compressor = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.sources = [];
    this.energy = 0;
    this.lastHoverAt = 0;
    this.lastClickAt = 0;
    this.lastProgress = 0;
    this.boundVisibility = this._handleVisibilityChange.bind(this);
  }

  _initContext() {
    if (this.initialized || typeof window === "undefined") return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master chain: masterGain -> DynamicsCompressor -> destination
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(SAFE_FLOOR, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(12, ctx.currentTime);
    compressor.ratio.setValueAtTime(4, ctx.currentTime);
    compressor.attack.setValueAtTime(0.005, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    this.masterGain = masterGain;
    this.compressor = compressor;

    // 1. Sub-harmonic obsidian drone (55 Hz sine, 82.41 Hz sine, 110.2 Hz triangle)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.setValueAtTime(220, ctx.currentTime);
    droneFilter.Q.setValueAtTime(2.8, ctx.currentTime);

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.14, ctx.currentTime);
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);

    const oscSpecs = [
      { type: "sine", freq: 55.0, gain: 0.42 },
      { type: "sine", freq: 82.41, gain: 0.24 },
      { type: "triangle", freq: 110.2, gain: 0.16 },
      { type: "sine", freq: 164.81, gain: 0.055 },
      { type: "sine", freq: 220.4, gain: 0.032 },
    ];
    for (const spec of oscSpecs) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(spec.freq, ctx.currentTime);
      g.gain.setValueAtTime(spec.gain, ctx.currentTime);
      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
      this.sources.push(osc);
    }

    // Subtle 0.18 Hz organic breathing LFO modulating drone filter warmth
    const lfo = ctx.createOscillator();
    const lfoDepth = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(0.18, ctx.currentTime);
    lfoDepth.gain.setValueAtTime(28, ctx.currentTime);
    lfo.connect(lfoDepth);
    lfoDepth.connect(droneFilter.frequency);
    lfo.start();
    this.sources.push(lfo);

    // 2. 4-second procedural Paul Kellet pink-noise atmospheric wind bed
    const length = Math.max(1, Math.floor(ctx.sampleRate * 4));
    const noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuffer;
    noiseSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.setValueAtTime(340, ctx.currentTime);
    windFilter.Q.setValueAtTime(1.4, ctx.currentTime);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.032, ctx.currentTime);

    noiseSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);
    noiseSrc.start();
    this.sources.push(noiseSrc);

    this.droneFilter = droneFilter;
    this.droneGain = droneGain;
    this.windFilter = windFilter;
    this.windGain = windGain;
    this.initialized = true;

    document.addEventListener("visibilitychange", this.boundVisibility);
  }

  _handleVisibilityChange() {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    if (document.hidden) {
      this.masterGain.gain.setTargetAtTime(SAFE_FLOOR, now, 0.12);
    } else {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this.masterGain.gain.setTargetAtTime(MASTER_LEVEL, now, 0.25);
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this._initContext();
      if (this.ctx && this.masterGain) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(
          document.hidden ? SAFE_FLOOR : MASTER_LEVEL,
          now,
          0.18
        );
        this.updateScroll(this.lastProgress, 0);
        this.playClickSnap();
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(SAFE_FLOOR, now, 0.12);
    }
    return this.enabled;
  }

  updateScroll(progress, velocity) {
    this.lastProgress = progress;
    const speed = Math.abs(Number.isFinite(velocity) ? velocity : 0);
    const targetEnergy = Math.min(1, speed / 26);
    this.energy += (targetEnergy - this.energy) * 0.18;

    if (!this.enabled || !this.ctx || !this.droneFilter || !this.windFilter || !this.windGain) {
      return;
    }
    if (document.hidden) return;

    const now = this.ctx.currentTime;
    const wp = sampleWaypoint(progress);
    const droneCutoff = Math.min(1600, wp.audioFreq + Math.min(speed * 14, 520));
    const windCutoff = Math.min(2400, 260 + wp.audioFreq * 0.8 + Math.min(speed * 28, 1200));
    const windTargetGain = 0.032 + Math.min(speed * 0.004, 0.11);

    this.droneFilter.frequency.setTargetAtTime(droneCutoff, now, 0.14);
    this.windFilter.frequency.setTargetAtTime(windCutoff, now, 0.14);
    this.windGain.gain.setTargetAtTime(windTargetGain, now, 0.16);
  }

  playHoverTick() {
    if (!this.enabled || !this.ctx || !this.masterGain || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 45) return;
    this.lastHoverAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.022);

    env.gain.setValueAtTime(SAFE_FLOOR, now);
    env.gain.linearRampToValueAtTime(0.045, now + 0.003);
    env.gain.exponentialRampToValueAtTime(SAFE_FLOOR, now + 0.024);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  playClickSnap() {
    if (!this.enabled || !this.ctx || !this.masterGain || document.hidden) return;
    const nowMs = performance.now();
    if (nowMs - this.lastClickAt < 50) return;
    this.lastClickAt = nowMs;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.045);

    env.gain.setValueAtTime(SAFE_FLOOR, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.004);
    env.gain.exponentialRampToValueAtTime(SAFE_FLOOR, now + 0.048);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playChapterChime(chapterIdx = 0) {
    if (!this.enabled || !this.ctx || !this.masterGain || document.hidden) return;
    const now = this.ctx.currentTime;
    const rootFreq =
      PENTATONIC_SCALE[Math.abs(Math.round(chapterIdx)) % PENTATONIC_SCALE.length];

    const tones = [
      { freq: rootFreq, gain: 0.06, dur: 0.65 },
      { freq: rootFreq * 1.498, gain: 0.022, dur: 0.58 }, // soft fifth overtone
    ];

    for (const tone of tones) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(tone.freq, now);

      env.gain.setValueAtTime(SAFE_FLOOR, now);
      env.gain.linearRampToValueAtTime(tone.gain, now + 0.035);
      env.gain.exponentialRampToValueAtTime(SAFE_FLOOR, now + tone.dur);

      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + tone.dur + 0.03);
    }
  }

  getEnergy() {
    if (!this.enabled) return 0;
    return this.energy;
  }

  destroy() {
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.boundVisibility);
    }
    for (const src of this.sources) {
      try {
        src.stop();
      } catch {
        // Source may already be stopped.
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnect errors on teardown.
      }
    }
    this.sources = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.compressor = null;
    this.droneFilter = null;
    this.droneGain = null;
    this.windFilter = null;
    this.windGain = null;
    this.initialized = false;
    this.enabled = false;
    this.energy = 0;
  }
}

export const audioEngine = new SpatialAudioEngine();
