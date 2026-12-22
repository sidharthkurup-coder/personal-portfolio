/**
 * Studio-Mastered Procedural Cinema Score & Multi-Layered Micro-Acoustics Engine
 * Pure native Web Audio API. Zero external files.
 *
 * Bus Architecture:
 * - ambientBus (0.22) -> ambientHPF (55Hz) -> ambientLPF (chapter/LFO/scroll modulated) -> masterCompressor
 * - sfxBus (0.72) -> masterCompressor
 * - reverbBus (0.34) -> ConvolverNode (1.85s Velvet Concert Hall stereo IR) -> wetLPF (2800Hz) -> masterCompressor
 * - delayBus (0.16) -> stereo ping-pong delay (360ms L / 480ms R, 0.24 feedback, 1500Hz filter) -> masterCompressor
 * - masterCompressor -> masterTilt (9200Hz LPF) -> masterGain -> ctx.destination
 */

const CHORD_PROGRESSION = [
  { name: "Dadd9", freqs: [73.42, 146.83, 220.0, 329.63, 369.99] },   // D2, D3, A3, E4, F#4
  { name: "Bm9", freqs: [123.47, 185.0, 277.18, 293.66, 369.99] },   // B2, F#3, C#4, D4, F#4
  { name: "Gmaj9", freqs: [98.0, 146.83, 220.0, 246.94, 369.99] },   // G2, D3, A3, B3, F#4
  { name: "Aadd9", freqs: [110.0, 164.81, 246.94, 293.66, 329.63] }, // A2, E3, B3, D4, E4
];

const CHAPTER_CUTOFFS = [
  420, // 01 Hero
  640, // 02 Manifesto
  540, // 03 Academic
  720, // 04 Honours Vault
  680, // 05 Domains
  500, // 06 Autonomous & Venture
  760, // 07 Discipline & Finale
];

const D_ADD9_SCALE = [
  293.66, // D4
  329.63, // E4
  369.99, // F#4
  440.0,  // A4
  493.88, // B4
  587.33, // D5
  659.25, // E5
  739.99, // F#5
];

const HOVER_OVERTONES = [587.33, 659.25, 739.99, 880.0]; // D5, E5, F#5, A5

const CHAPTER_PINGS = [
  293.66, // D4
  329.63, // E4
  369.99, // F#4
  440.0,  // A4
  493.88, // B4
  369.99, // F#4 (autonomous radar)
  587.33, // D5 (finale)
];

class AcousticsEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this.freqData = null;
    this.masterTilt = null;
    this.compressor = null;
    this.ambientBus = null;
    this.ambientHPF = null;
    this.ambientLPF = null;
    this.sfxBus = null;
    this.reverbBus = null;
    this.convolver = null;
    this.delayBus = null;
    this.lfoOsc = null;
    this.lfoGain = null;

    this.enabled = false;
    this.chapter = 0;
    this.scrollEnergy = 0;
    this.chordIndex = 0;
    this.hoverCycle = 0;
    this.tickSide = 1;

    // Cooldown timestamps (ms)
    this.lastTickTime = 0;
    this.lastHoverTime = 0;
    this.lastSkillHoverTime = 0;
    this.lastWordTime = 0;
    this.lastChapterTime = 0;
    this.lastManifestoClimaxTime = 0;
    this.lastVaultUnlockTime = 0;
    this.lastDomainSlideTime = 0;
    this.lastRadarLockTime = 0;
    this.lastChessHoverTime = 0;
    this.lastFinaleResolveTime = 0;
    this.lastLensSweepTime = 0;
    this.lastSparkBurstTime = 0;
    this.lastRewindTime = 0;

    // Buffers
    this.impulseNoise = null;
    this.pinkNoise = null;

    // Active ambient state & timers
    this.chordTimer = null;
    this.moteTimer = null;
    this.pulseTimer = null;
    this.padVoices = [];
    this.ambientActive = false;

    this._onVisibilityChange = this._handleVisibilityChange.bind(this);
    this._visibilityBound = false;
  }

  _bindVisibility() {
    if (typeof document !== "undefined" && !this._visibilityBound) {
      document.addEventListener("visibilitychange", this._onVisibilityChange);
      this._visibilityBound = true;
    }
  }

  _handleVisibilityChange() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    if (document.hidden) {
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.08);
    } else if (this.enabled) {
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.85, now, 0.25);
    }
  }

  _ensureContext() {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Master dynamics & tone chain
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, ctx.currentTime);
      this.compressor.knee.setValueAtTime(20, ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, ctx.currentTime);

      this.masterTilt = ctx.createBiquadFilter();
      this.masterTilt.type = "lowpass";
      this.masterTilt.frequency.setValueAtTime(9200, ctx.currentTime);
      this.masterTilt.Q.setValueAtTime(0.55, ctx.currentTime);

      this.master = ctx.createGain();
      this.master.gain.setValueAtTime(0.0001, ctx.currentTime);

      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.85;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.compressor.connect(this.masterTilt);
      this.masterTilt.connect(this.master);
      this.master.connect(this.analyser);
      this.analyser.connect(ctx.destination);

      // Ambient bus: HPF (55Hz) -> LPF (460Hz base, modulated) -> Compressor
      this.ambientBus = ctx.createGain();
      this.ambientBus.gain.setValueAtTime(0.22, ctx.currentTime);

      this.ambientHPF = ctx.createBiquadFilter();
      this.ambientHPF.type = "highpass";
      this.ambientHPF.frequency.setValueAtTime(55, ctx.currentTime);
      this.ambientHPF.Q.setValueAtTime(0.7, ctx.currentTime);

      this.ambientLPF = ctx.createBiquadFilter();
      this.ambientLPF.type = "lowpass";
      this.ambientLPF.frequency.setValueAtTime(460, ctx.currentTime);
      this.ambientLPF.Q.setValueAtTime(0.95, ctx.currentTime);

      // Slow breathing filter LFO (0.065Hz, ±120Hz)
      this.lfoOsc = ctx.createOscillator();
      this.lfoOsc.type = "sine";
      this.lfoOsc.frequency.setValueAtTime(0.065, ctx.currentTime);
      this.lfoGain = ctx.createGain();
      this.lfoGain.gain.setValueAtTime(120, ctx.currentTime);
      this.lfoOsc.connect(this.lfoGain);
      this.lfoGain.connect(this.ambientLPF.frequency);
      this.lfoOsc.start(ctx.currentTime);

      this.ambientBus.connect(this.ambientHPF);
      this.ambientHPF.connect(this.ambientLPF);
      this.ambientLPF.connect(this.compressor);

      // SFX bus
      this.sfxBus = ctx.createGain();
      this.sfxBus.gain.setValueAtTime(0.72, ctx.currentTime);
      this.sfxBus.connect(this.compressor);

      // Velvet Concert Hall Reverb bus (1.85s damped stereo IR)
      this.reverbBus = ctx.createGain();
      this.reverbBus.gain.setValueAtTime(0.34, ctx.currentTime);

      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this._createVelvetHallIR(ctx, 1.85, 2.85);

      const wetLPF = ctx.createBiquadFilter();
      wetLPF.type = "lowpass";
      wetLPF.frequency.setValueAtTime(2800, ctx.currentTime);
      wetLPF.Q.setValueAtTime(0.5, ctx.currentTime);

      this.reverbBus.connect(this.convolver);
      this.convolver.connect(wetLPF);
      wetLPF.connect(this.compressor);

      // Stereo Ping-Pong Delay bus (360ms L / 480ms R, feedback 0.24, filtered 1500Hz)
      this.delayBus = ctx.createGain();
      this.delayBus.gain.setValueAtTime(0.16, ctx.currentTime);

      const delayL = ctx.createDelay(1.0);
      delayL.delayTime.setValueAtTime(0.36, ctx.currentTime);
      const delayR = ctx.createDelay(1.0);
      delayR.delayTime.setValueAtTime(0.48, ctx.currentTime);

      const delayFilterL = ctx.createBiquadFilter();
      delayFilterL.type = "lowpass";
      delayFilterL.frequency.setValueAtTime(1500, ctx.currentTime);

      const delayFilterR = ctx.createBiquadFilter();
      delayFilterR.type = "lowpass";
      delayFilterR.frequency.setValueAtTime(1500, ctx.currentTime);

      const fbL = ctx.createGain();
      fbL.gain.setValueAtTime(0.24, ctx.currentTime);
      const fbR = ctx.createGain();
      fbR.gain.setValueAtTime(0.24, ctx.currentTime);

      const merger = ctx.createChannelMerger(2);

      // Feed input into left delay, ping-pong across channels
      this.delayBus.connect(delayL);
      delayL.connect(delayFilterL);
      delayFilterL.connect(fbL);
      fbL.connect(delayR);

      delayR.connect(delayFilterR);
      delayFilterR.connect(fbR);
      fbR.connect(delayL);

      delayFilterL.connect(merger, 0, 0);
      delayFilterR.connect(merger, 0, 1);
      merger.connect(this.compressor);

      // Pre-build clean noise buffers
      this.impulseNoise = this._createNoiseBuffer(ctx, 0.08, false);
      this.pinkNoise = this._createNoiseBuffer(ctx, 0.9, true);
    }

    this._bindVisibility();

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  _createVelvetHallIR(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const preDelay = Math.floor(rate * (ch === 0 ? 0.014 : 0.019));
        if (i < preDelay) {
          data[i] = 0;
          continue;
        }
        const adj = (i - preDelay) / Math.max(1, length - preDelay);
        const attack = Math.min(1, (i - preDelay) / (rate * 0.022));
        const env = attack * Math.pow(1 - adj, decay);
        const white = Math.random() * 2 - 1;
        // Progressive dark velvet damping toward tail
        const coeff = 0.24 * (1 - t * 0.78);
        lp += coeff * (white - lp);
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  _createNoiseBuffer(ctx, duration, pink = false) {
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (!pink) {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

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
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  _connectSpatial(ctx, node, { pan = 0, sfxSend = 1.0, reverbSend = 0.28, delaySend = 0, toAmbient = false } = {}) {
    let out = node;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      node.connect(panner);
      out = panner;
    }

    if (toAmbient && this.ambientBus) {
      out.connect(this.ambientBus);
    } else if (sfxSend > 0 && this.sfxBus) {
      if (sfxSend === 1.0) {
        out.connect(this.sfxBus);
      } else {
        const g = ctx.createGain();
        g.gain.setValueAtTime(sfxSend, ctx.currentTime);
        out.connect(g);
        g.connect(this.sfxBus);
      }
    }

    if (reverbSend > 0 && this.reverbBus) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(reverbSend, ctx.currentTime);
      out.connect(send);
      send.connect(this.reverbBus);
    }

    if (delaySend > 0 && this.delayBus) {
      const dSend = ctx.createGain();
      dSend.gain.setValueAtTime(delaySend, ctx.currentTime);
      out.connect(dSend);
      dSend.connect(this.delayBus);
    }
  }

  _updateAmbientFilter() {
    if (!this.ctx || !this.ambientLPF) return;
    const base = CHAPTER_CUTOFFS[this.chapter] ?? 460;
    const energyBoost = Math.min(280, Math.abs(this.scrollEnergy) * 28);
    const target = Math.max(240, Math.min(1800, base + energyBoost));
    this.ambientLPF.frequency.setTargetAtTime(target, this.ctx.currentTime, 0.6);
  }

  setChapter(chapterIndex) {
    const clamped = Math.max(0, Math.min(CHAPTER_CUTOFFS.length - 1, Number(chapterIndex) || 0));
    if (clamped === this.chapter) return;
    this.chapter = clamped;
    this._updateAmbientFilter();

    if (this.enabled && this.ambientActive) {
      this._scheduleAutonomousPulse();
    }
  }

  setScrollEnergy(velocity = 0) {
    this.scrollEnergy = Math.min(10, Math.abs(velocity || 0));
    this._updateAmbientFilter();
  }

  isEnabled() {
    return this.enabled;
  }

  getState() {
    return {
      enabled: this.enabled,
      chapter: this.chapter,
      chord: CHORD_PROGRESSION[this.chordIndex]?.name ?? "Dadd9",
      contextState: this.ctx?.state ?? "uninitialized",
    };
  }

  toggle() {
    if (!this.enabled) {
      this.enabled = true;
      const ctx = this._ensureContext();
      if (ctx) {
        const now = ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.exponentialRampToValueAtTime(0.85, now + 0.12);
      }
      this.playPowerOn();
      this._startAmbientScore();
    } else {
      this._stopAmbientScore();
      this.playPowerOff();
      this.enabled = false;
      if (this.ctx && this.master) {
        const now = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(now);
        this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
        this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      }
    }
    return this.enabled;
  }

  // =========================================================================
  // GENERATIVE AMBIENT CINEMA SCORE — "VELVET OBSIDIAN HORIZON"
  // =========================================================================

  _startAmbientScore() {
    const ctx = this._ensureContext();
    if (!ctx || this.ambientActive) return;
    this.ambientActive = true;
    this.chordIndex = 0;
    this._updateAmbientFilter();
    this._playPadChord(this.chordIndex, true);
    this._scheduleNextChord();
    this._scheduleNextMote(1600);
    this._scheduleAutonomousPulse();
  }

  _stopAmbientScore() {
    this.ambientActive = false;
    if (this.chordTimer) {
      clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.moteTimer) {
      clearTimeout(this.moteTimer);
      this.moteTimer = null;
    }
    if (this.pulseTimer) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }

    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.padVoices.forEach((voice) => {
        try {
          voice.gain.gain.cancelScheduledValues(now);
          voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
          voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
          voice.oscs.forEach((osc) => osc.stop(now + 0.5));
        } catch {
          // Ignore already stopped oscillators
        }
      });
    }
    this.padVoices = [];
  }

  _scheduleNextChord() {
    if (!this.ambientActive) return;
    this.chordTimer = setTimeout(() => {
      if (!this.ambientActive || !this.enabled) return;
      this.chordIndex = (this.chordIndex + 1) % CHORD_PROGRESSION.length;
      if (typeof document === "undefined" || !document.hidden) {
        this._playPadChord(this.chordIndex, false);
      }
      this._scheduleNextChord();
    }, 13000);
  }

  _playPadChord(idx, isInitial = false) {
    const ctx = this.ctx;
    if (!ctx || !this.ambientBus) return;
    const chord = CHORD_PROGRESSION[idx];
    const now = ctx.currentTime;
    const fadeIn = isInitial ? 1.8 : 3.2;
    const holdDur = 15.8;

    // Gracefully release previous chord voices for seamless crossfade
    const prevVoices = this.padVoices;
    this.padVoices = [];
    prevVoices.forEach((voice) => {
      try {
        voice.gain.gain.cancelScheduledValues(now);
        voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
        voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
        voice.oscs.forEach((osc) => osc.stop(now + 3.6));
      } catch {
        // Ignore already released nodes
      }
    });

    // Warm Analog Felt-Pad: 4–5 voices × 2 detuned oscillators (triangle + sine ±4 cents)
    const freqs = chord.freqs;
    freqs.forEach((freq, i) => {
      const voiceGain = ctx.createGain();
      const targetLevel = i === 0 ? 0.14 : i === 1 ? 0.11 : 0.068;

      voiceGain.gain.setValueAtTime(0.0001, now);
      voiceGain.gain.exponentialRampToValueAtTime(targetLevel, now + fadeIn);
      voiceGain.gain.setValueAtTime(targetLevel, now + holdDur - 3.0);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, now + holdDur);

      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const mixA = ctx.createGain();
      const mixB = ctx.createGain();

      oscA.type = "triangle";
      oscB.type = "sine";

      oscA.frequency.setValueAtTime(freq, now);
      oscB.frequency.setValueAtTime(freq, now);
      oscA.detune.setValueAtTime(-4, now);
      oscB.detune.setValueAtTime(4, now);

      mixA.gain.setValueAtTime(0.38, now);
      mixB.gain.setValueAtTime(0.68, now);

      oscA.connect(mixA);
      oscB.connect(mixB);
      mixA.connect(voiceGain);
      mixB.connect(voiceGain);

      const pan = freqs.length > 1 ? ((i / (freqs.length - 1)) - 0.5) * 0.65 : 0;
      this._connectSpatial(ctx, voiceGain, { pan, toAmbient: true, reverbSend: 0.42 });

      oscA.start(now);
      oscB.start(now);
      oscA.stop(now + holdDur + 0.15);
      oscB.stop(now + holdDur + 0.15);

      this.padVoices.push({ gain: voiceGain, oscs: [oscA, oscB] });
    });
  }

  _scheduleNextMote(initialDelay = null) {
    if (!this.ambientActive) return;
    const delay = initialDelay ?? 3000 + Math.random() * 2200;
    this.moteTimer = setTimeout(() => {
      if (!this.ambientActive || !this.enabled) return;
      if (typeof document === "undefined" || !document.hidden) {
        this._playHarpMote();
      }
      this._scheduleNextMote();
    }, delay);
  }

  _playHarpMote() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;

    const noteIdx = Math.floor(Math.random() * D_ADD9_SCALE.length);
    const freq = D_ADD9_SCALE[noteIdx];
    const pan = (Math.random() - 0.5) * 0.9;
    const dur = 1.6 + Math.random() * 0.8;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, now);
    overGain.gain.setValueAtTime(0.11, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);

    this._connectSpatial(ctx, gain, {
      pan,
      sfxSend: 0.28,
      reverbSend: 0.65,
      delaySend: 0.52,
    });

    osc.start(now);
    overtone.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur + 0.05);
  }

  _scheduleAutonomousPulse() {
    if (this.pulseTimer) {
      clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    if (!this.ambientActive || this.chapter !== 5) return;

    this.pulseTimer = setInterval(() => {
      if (!this.enabled || !this.ambientActive || this.chapter !== 5) return;
      if (typeof document !== "undefined" && document.hidden) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(98.0, now);
      osc.frequency.exponentialRampToValueAtTime(73.42, now + 0.28);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

      osc.connect(gain);
      this._connectSpatial(ctx, gain, { pan: 0, toAmbient: true, reverbSend: 0.25 });
      osc.start(now);
      osc.stop(now + 0.46);
    }, 1850);
  }

  // =========================================================================
  // MULTI-LAYERED SFX PALETTE (D-ADD9 HARMONIC COHESION)
  // =========================================================================

  playPowerOn() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Machined anodized switch tactile click
    this._playCeramicDetent(ctx, now, 860, 0.22, 0, 0.2);

    // 2. Sweeping low-to-high velvet bloom
    const bloom = ctx.createOscillator();
    const bloomFilter = ctx.createBiquadFilter();
    const bloomGain = ctx.createGain();
    bloom.type = "triangle";
    bloom.frequency.setValueAtTime(146.83, now + 0.02);
    bloomFilter.type = "lowpass";
    bloomFilter.frequency.setValueAtTime(220, now + 0.02);
    bloomFilter.frequency.exponentialRampToValueAtTime(1250, now + 0.45);
    bloomFilter.frequency.exponentialRampToValueAtTime(420, now + 1.05);

    bloomGain.gain.setValueAtTime(0.0001, now + 0.02);
    bloomGain.gain.linearRampToValueAtTime(0.11, now + 0.14);
    bloomGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);

    bloom.connect(bloomFilter);
    bloomFilter.connect(bloomGain);
    this._connectSpatial(ctx, bloomGain, { pan: 0, sfxSend: 0.65, reverbSend: 0.65 });
    bloom.start(now + 0.02);
    bloom.stop(now + 1.14);

    // 3. Cascading 5-note D-add9 crystal harp flourish (D4-F#4-A4-B4-E5)
    const flourish = [
      { freq: 293.66, pan: -0.35, delay: 0.04, dur: 0.85, gain: 0.085 },
      { freq: 369.99, pan: -0.18, delay: 0.11, dur: 0.82, gain: 0.075 },
      { freq: 440.0, pan: 0.0, delay: 0.18, dur: 0.78, gain: 0.07 },
      { freq: 493.88, pan: 0.18, delay: 0.25, dur: 0.76, gain: 0.062 },
      { freq: 659.25, pan: 0.36, delay: 0.33, dur: 0.92, gain: 0.056 },
    ];

    flourish.forEach((n) => {
      const start = now + n.delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(640, start + n.dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(n.gain, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: n.pan,
        sfxSend: 0.55,
        reverbSend: 0.62,
        delaySend: 0.42,
      });
      osc.start(start);
      osc.stop(start + n.dur + 0.04);
    });
  }

  playPowerOff() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;

    this._playCeramicDetent(ctx, now, 520, 0.14, 0, 0.14);

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(293.66, now + 0.01);
    osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.32);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, now + 0.01);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.34);

    gain.gain.setValueAtTime(0.0001, now + 0.01);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    this._connectSpatial(ctx, gain, { pan: 0, sfxSend: 0.7, reverbSend: 0.35 });
    osc.start(now + 0.01);
    osc.stop(now + 0.38);
  }

  playScrollTick(velocity = 1) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 150) return;
    this.lastTickTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const clampedV = Math.min(Math.max(Math.abs(velocity), 0.3), 3.0);
    const freq = 790 + clampedV * 130;
    this.tickSide = -this.tickSide;

    // Dual ceramic + subtle aperture micro-detent
    this._playCeramicDetent(ctx, now, freq, 0.095 + clampedV * 0.014, this.tickSide * 0.11, 0.15);
    this._playCeramicDetent(ctx, now + 0.009, freq * 1.48, 0.036, -this.tickSide * 0.08, 0.12);
  }

  playChapterTransition(chapterIndex = this.chapter) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChapterTime < 680) return;
    this.lastChapterTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Warm sub + octave cinema cut punch (73.42Hz + 146.83Hz + 220Hz)
    [
      { freq: 73.42, endFreq: 68.0, gain: 0.18, dur: 0.56 },
      { freq: 146.83, endFreq: 142.0, gain: 0.11, dur: 0.48 },
      { freq: 220.0, endFreq: 218.0, gain: 0.055, dur: 0.44 },
    ].forEach((layer) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(layer.freq, now);
      osc.frequency.exponentialRampToValueAtTime(layer.endFreq, now + layer.dur);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(layer.gain, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + layer.dur);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, { pan: 0, sfxSend: 0.8, reverbSend: 0.42 });
      osc.start(now);
      osc.stop(now + layer.dur + 0.03);
    });

    // 2. Stereo-sweeping silky pink-noise air swell
    if (this.pinkNoise) {
      const air = ctx.createBufferSource();
      air.buffer = this.pinkNoise;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(460, now);
      bp.frequency.exponentialRampToValueAtTime(980, now + 0.18);
      bp.frequency.exponentialRampToValueAtTime(240, now + 0.52);
      bp.Q.setValueAtTime(1.15, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);

      const panner = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
      air.connect(bp);
      bp.connect(gain);
      if (panner) {
        panner.pan.setValueAtTime(-0.45, now);
        panner.pan.linearRampToValueAtTime(0.45, now + 0.5);
        gain.connect(panner);
        panner.connect(this.sfxBus);
        panner.connect(this.reverbBus);
      } else {
        this._connectSpatial(ctx, gain, { sfxSend: 0.75, reverbSend: 0.45 });
      }
      air.start(now);
      air.stop(now + 0.56);
    }

    // 3. Delicate chapter-specific harmonic fifth ping
    const baseFreq = CHAPTER_PINGS[chapterIndex % CHAPTER_PINGS.length] ?? 369.99;
    [baseFreq, baseFreq * 1.5].forEach((f, idx) => {
      const start = now + 0.06 + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.048 : 0.028, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.65);

      osc.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: idx === 0 ? -0.18 : 0.22,
        sfxSend: 0.45,
        reverbSend: 0.6,
        delaySend: 0.35,
      });
      osc.start(start);
      osc.stop(start + 0.68);
    });
  }

  playWordIlluminate(progress = 0.5) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWordTime < 135) return;
    this.lastWordTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const idx = Math.min(
      D_ADD9_SCALE.length - 1,
      Math.floor(Math.max(0, progress) * D_ADD9_SCALE.length)
    );
    const freq = D_ADD9_SCALE[idx];
    const pan = (progress - 0.5) * 0.48;

    const osc = ctx.createOscillator();
    const celesta = ctx.createOscillator();
    const celGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    celesta.type = "triangle";
    celesta.frequency.setValueAtTime(freq * 2, now);
    celGain.gain.setValueAtTime(0.14, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 0.36);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.068, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    osc.connect(filter);
    celesta.connect(celGain);
    celGain.connect(filter);
    filter.connect(gain);

    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.65, reverbSend: 0.58, delaySend: 0.28 });
    osc.start(now);
    celesta.start(now);
    osc.stop(now + 0.4);
    celesta.stop(now + 0.4);
  }

  playManifestoClimax() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastManifestoClimaxTime < 2500) return;
    this.lastManifestoClimaxTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Resonant warm cinema chord lock: D3 + A3 + F#4 + D5 + subtle sub impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(110.0, now);
    sub.frequency.exponentialRampToValueAtTime(73.42, now + 0.42);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.22, now + 0.025);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    sub.connect(subGain);
    this._connectSpatial(ctx, subGain, { pan: 0, sfxSend: 0.85, reverbSend: 0.38 });
    sub.start(now);
    sub.stop(now + 0.75);

    [
      { freq: 146.83, pan: -0.22, gain: 0.11 },
      { freq: 220.0, pan: 0.18, gain: 0.095 },
      { freq: 369.99, pan: -0.1, gain: 0.075 },
      { freq: 587.33, pan: 0.28, gain: 0.055 },
    ].forEach((n, i) => {
      const start = now + i * 0.02;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1850, start);
      filter.frequency.exponentialRampToValueAtTime(480, start + 1.4);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(n.gain, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: n.pan,
        sfxSend: 0.6,
        reverbSend: 0.68,
        delaySend: 0.32,
      });
      osc.start(start);
      osc.stop(start + 1.5);
    });
  }

  playHover(pan = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 80) return;
    this.lastHoverTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playCeramicDetent(ctx, now, 1120, 0.068, pan, 0.14);

    // Whisper-soft rotating glass harmonic overtone (D5, E5, F#5, A5)
    const f = HOVER_OVERTONES[this.hoverCycle % HOVER_OVERTONES.length];
    this.hoverCycle += 1;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.45, reverbSend: 0.32 });
    osc.start(now);
    osc.stop(now + 0.16);
  }

  playSkillHover(index = 0, pan = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSkillHoverTime < 65) return;
    this.lastSkillHoverTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const freq = D_ADD9_SCALE[Math.abs(index) % D_ADD9_SCALE.length];
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 1.0, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(750, now + 0.24);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(filter);
    filter.connect(gain);
    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.55, reverbSend: 0.45, delaySend: 0.34 });
    osc.start(now);
    osc.stop(now + 0.28);
  }

  playClick() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two-stage Leica M11 shutter mechanical snap + tonal confirmation
    this._playCeramicDetent(ctx, now, 740, 0.22, -0.04, 0.22);
    this._playCeramicDetent(ctx, now + 0.018, 1380, 0.12, 0.04, 0.24);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now + 0.012);
    gain.gain.setValueAtTime(0.0001, now + 0.012);
    gain.gain.linearRampToValueAtTime(0.026, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    this._connectSpatial(ctx, gain, { pan: 0, sfxSend: 0.5, reverbSend: 0.24 });
    osc.start(now + 0.012);
    osc.stop(now + 0.12);
  }

  playVaultUnlock() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastVaultUnlockTime < 2500) return;
    this.lastVaultUnlockTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Precision mechanical latch
    this._playCeramicDetent(ctx, now, 420, 0.22, -0.1, 0.28);
    this._playCeramicDetent(ctx, now + 0.085, 980, 0.16, 0.1, 0.32);

    // 2. Deep velvet low-mid vault resonance
    const body = ctx.createOscillator();
    const bGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(110.0, now + 0.04);
    body.frequency.exponentialRampToValueAtTime(73.42, now + 0.65);
    bGain.gain.setValueAtTime(0.0001, now + 0.04);
    bGain.gain.linearRampToValueAtTime(0.18, now + 0.1);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    body.connect(bGain);
    this._connectSpatial(ctx, bGain, { pan: 0, sfxSend: 0.85, reverbSend: 0.45 });
    body.start(now + 0.04);
    body.stop(now + 0.76);

    // 3. Silver glass shimmer
    [587.33, 880.0, 1174.66].forEach((f, idx) => {
      const start = now + 0.11 + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.036 - idx * 0.008, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      osc.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: (idx - 1) * 0.28,
        sfxSend: 0.45,
        reverbSend: 0.68,
        delaySend: 0.44,
      });
      osc.start(start);
      osc.stop(start + 0.94);
    });
  }

  playDomainSlide(index = 1) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastDomainSlideTime < 180) return;
    this.lastDomainSlideTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const clampedIdx = Math.max(0, Math.min(D_ADD9_SCALE.length - 1, index - 1));
    const freq = D_ADD9_SCALE[clampedIdx];
    const pan = (clampedIdx / 5 - 0.5) * 0.5;

    this._playCeramicDetent(ctx, now, 820 + clampedIdx * 65, 0.12, pan, 0.2);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + 0.01);
    gain.gain.setValueAtTime(0.0001, now + 0.01);
    gain.gain.linearRampToValueAtTime(0.044, now + 0.024);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(gain);
    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.55, reverbSend: 0.46, delaySend: 0.25 });
    osc.start(now + 0.01);
    osc.stop(now + 0.36);
  }

  playRadarLock(index = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRadarLockTime < 220) return;
    this.lastRadarLockTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const pan = (index % 2 === 0 ? -0.25 : 0.25);
    const freq = 587.33 + (index % 4) * 74;

    this._playCeramicDetent(ctx, now, 1320, 0.085, pan, 0.16);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + 0.015);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.075);

    gain.gain.setValueAtTime(0.0001, now + 0.015);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain);
    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.55, reverbSend: 0.45, delaySend: 0.35 });
    osc.start(now + 0.015);
    osc.stop(now + 0.26);
  }

  playChessHover(squareIdx = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChessHoverTime < 70) return;
    this.lastChessHoverTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const col = squareIdx % 8;
    const row = Math.floor(squareIdx / 8);
    const pan = ((col / 7) - 0.5) * 0.6;
    const woodFreq = 320 + row * 28 + (col % 2) * 18;

    // Carved ebony-on-slate woody tap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(woodFreq, now);
    osc.frequency.exponentialRampToValueAtTime(woodFreq * 0.52, now + 0.024);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.0025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    this._connectSpatial(ctx, gain, { pan, sfxSend: 0.72, reverbSend: 0.24 });
    osc.start(now);
    osc.stop(now + 0.036);
  }

  playCopySuccess() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Crisp double-chime A4 -> D5 with velvet hall tail
    [
      { freq: 440.0, delay: 0, pan: -0.1, dur: 0.48 },
      { freq: 587.33, delay: 0.085, pan: 0.14, dur: 0.68 },
    ].forEach((n) => {
      const start = now + n.delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.08, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
      osc.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: n.pan,
        sfxSend: 0.7,
        reverbSend: 0.6,
        delaySend: 0.36,
      });
      osc.start(start);
      osc.stop(start + n.dur + 0.03);
    });
  }

  playFinaleResolve() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastFinaleResolveTime < 3000) return;
    this.lastFinaleResolveTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Expansive warm Dmaj9 cinema horizon swell
    const chord = [
      { freq: 73.42, pan: 0, gain: 0.14, delay: 0 },
      { freq: 146.83, pan: -0.25, gain: 0.1, delay: 0.04 },
      { freq: 220.0, pan: 0.22, gain: 0.08, delay: 0.09 },
      { freq: 277.18, pan: -0.18, gain: 0.06, delay: 0.14 },
      { freq: 329.63, pan: 0.32, gain: 0.055, delay: 0.19 },
      { freq: 369.99, pan: -0.05, gain: 0.052, delay: 0.24 },
    ];

    chord.forEach((n) => {
      const start = now + n.delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n.freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(340, start);
      filter.frequency.exponentialRampToValueAtTime(1600, start + 0.75);
      filter.frequency.exponentialRampToValueAtTime(420, start + 2.4);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(n.gain, start + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 2.5);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: n.pan,
        sfxSend: 0.55,
        reverbSend: 0.72,
        delaySend: 0.32,
      });
      osc.start(start);
      osc.stop(start + 2.55);
    });
  }

  getEnergy() {
    if (!this.enabled || !this.analyser || !this.freqData || !this.ctx) return 0;
    if (this.ctx.state !== "running") return 0;
    if (typeof document !== "undefined" && document.hidden) return 0;
    this.analyser.getByteFrequencyData(this.freqData);
    // Focus on warm musical low-mid band for silky visual breathing
    let sum = 0;
    const bins = 40;
    for (let i = 0; i < bins; i++) {
      sum += this.freqData[i];
    }
    return Math.min(1, sum / (bins * 180));
  }

  playLensSweep(pan = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLensSweepTime < 1400) return;
    this.lastLensSweepTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.pinkNoise) {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoise;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(220, now);
      bp.frequency.exponentialRampToValueAtTime(1650, now + 0.34);
      bp.frequency.exponentialRampToValueAtTime(280, now + 0.88);
      bp.Q.setValueAtTime(1.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.88);

      src.connect(bp);
      bp.connect(gain);
      this._connectSpatial(ctx, gain, { pan, sfxSend: 0.72, reverbSend: 0.56, delaySend: 0.28 });
      src.start(now);
      src.stop(now + 0.9);
    }

    // Gentle D3/A3 anamorphic harmonic swell
    [146.83, 220.0].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(360, now);
      filter.frequency.exponentialRampToValueAtTime(1180, now + 0.32);
      filter.frequency.exponentialRampToValueAtTime(380, now + 0.95);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.08 : 0.05, now + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.98);
      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: i === 0 ? -0.18 + pan * 0.4 : 0.18 + pan * 0.4,
        sfxSend: 0.5,
        reverbSend: 0.62,
      });
      osc.start(now);
      osc.stop(now + 1.02);
    });
  }

  playSparkBurst() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSparkBurstTime < 180) return;
    this.lastSparkBurstTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Delicate 4-note crystalline micro-arpeggio (A4 -> B4 -> D5 -> F#5)
    const notes = [440.0, 493.88, 587.33, 739.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.042;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, start);
      filter.frequency.exponentialRampToValueAtTime(900, start + 0.42);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.44);
      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: (idx - 1.5) * 0.22,
        sfxSend: 0.58,
        reverbSend: 0.55,
        delaySend: 0.42,
      });
      osc.start(start);
      osc.stop(start + 0.46);
    });
  }

  playRewind() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastRewindTime < 900) return;
    this.lastRewindTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Smooth ascending velvet cinema harp sweep (D3 -> A3 -> D4 -> F#4 -> A4 -> D5)
    const arp = [146.83, 220.0, 293.66, 369.99, 440.0, 587.33];
    arp.forEach((freq, idx) => {
      const start = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(620, start + 0.85);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.056 - idx * 0.004, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9);
      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, {
        pan: ((idx / (arp.length - 1)) - 0.5) * 0.72,
        sfxSend: 0.55,
        reverbSend: 0.68,
        delaySend: 0.4,
      });
      osc.start(start);
      osc.stop(start + 0.94);
    });
  }

  _playCeramicDetent(ctx, time, freq, level, pan = 0, wetSend = 0.16) {
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(Math.max(150, freq * 0.28), time);
    body.frequency.exponentialRampToValueAtTime(92, time + 0.015);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(level * 0.72, time + 0.0018);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.018);

    body.connect(bodyGain);
    this._connectSpatial(ctx, bodyGain, { pan, sfxSend: 1.0, reverbSend: wetSend * 0.6 });
    body.start(time);
    body.stop(time + 0.02);

    if (this.impulseNoise) {
      const src = ctx.createBufferSource();
      src.buffer = this.impulseNoise;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(freq, time);
      bp.Q.setValueAtTime(4.8, time);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(level * 0.9, time + 0.0012);
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.012);

      src.connect(bp);
      bp.connect(env);
      this._connectSpatial(ctx, env, { pan, sfxSend: 1.0, reverbSend: wetSend });

      src.start(time);
      src.stop(time + 0.015);
    }
  }

  destroy() {
    this._stopAmbientScore();
    this.enabled = false;
    this.analyser = null;
    this.freqData = null;
    if (typeof document !== "undefined" && this._visibilityBound) {
      document.removeEventListener("visibilitychange", this._onVisibilityChange);
      this._visibilityBound = false;
    }
    if (this.lfoOsc) {
      try {
        this.lfoOsc.stop();
      } catch {
        // Ignore already stopped LFO
      }
      this.lfoOsc = null;
    }
    if (this.ctx) {
      const oldCtx = this.ctx;
      this.ctx = null;
      oldCtx.close().catch(() => {});
    }
  }
}

export const acoustics = new AcousticsEngine();
