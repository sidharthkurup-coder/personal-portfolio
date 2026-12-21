/**
 * 10/10 Pure Native Web Audio API Executive Micro-Acoustics Engine
 * Zero external files. Zero background music or looping soundtracks.
 *
 * Acoustic Architecture:
 * - Synthesized stereo studio room Impulse Response (ConvolverNode) so every
 *   tactile event breathes inside a dark, velvet architectural space (never dry beeps).
 * - Cohesive D-add9 acoustic harmonic center (D, E, F#, A, B) across all pitched resonances.
 * - Physical-modeled ceramic/titanium detents (Apple Digital Crown / Leica M11 feel)
 *   + velvet sub-harmonic cinema scene handoffs + subtle stereo spatialization.
 */
class AcousticsEngine {
  constructor() {
    this.ctx = null;
    this.dryBus = null;
    this.wetBus = null;
    this.convolver = null;
    this.compressor = null;
    this.master = null;
    this.enabled = false;

    this.lastTickTime = 0;
    this.lastHoverTime = 0;
    this.lastWordTime = 0;
    this.lastChapterTime = 0;
    this.tickSide = 1;

    this.impulseNoise = null;
    this.pinkNoise = null;

    // Pure consonant D-add9 cinema pentatonic scale (Hz)
    this.manifestoScale = [
      293.66, // D4
      329.63, // E4
      369.99, // F#4
      440.0,  // A4
      493.88, // B4
      587.33, // D5
      659.25, // E5
      739.99, // F#5
    ];
  }

  _ensureContext() {
    if (typeof window === "undefined") return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Soft mastering limiter/compressor for smooth, rich dynamics across all speakers
      this.compressor = ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-18, ctx.currentTime);
      this.compressor.knee.setValueAtTime(24, ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4.5, ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, ctx.currentTime);

      // Gentle master warm-tilt filter (removes brittle harshness above 8.5kHz)
      const masterTilt = ctx.createBiquadFilter();
      masterTilt.type = "lowpass";
      masterTilt.frequency.setValueAtTime(8600, ctx.currentTime);
      masterTilt.Q.setValueAtTime(0.5, ctx.currentTime);

      this.master = ctx.createGain();
      this.master.gain.setValueAtTime(0.78, ctx.currentTime);

      this.dryBus = ctx.createGain();
      this.dryBus.gain.setValueAtTime(1.0, ctx.currentTime);

      // Synthesized Velvet Studio Hall Impulse Response (0.95s, warmly damped stereo)
      this.convolver = ctx.createConvolver();
      this.convolver.buffer = this._createVelvetRoomIR(ctx, 0.95, 3.2);

      this.wetBus = ctx.createGain();
      this.wetBus.gain.setValueAtTime(0.32, ctx.currentTime);

      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.setValueAtTime(2600, ctx.currentTime);

      this.dryBus.connect(this.compressor);
      this.wetBus.connect(this.convolver);
      this.convolver.connect(wetFilter);
      wetFilter.connect(this.compressor);

      this.compressor.connect(masterTilt);
      masterTilt.connect(this.master);
      this.master.connect(ctx.destination);

      // Pre-build short clean noise buffers
      this.impulseNoise = this._createNoiseBuffer(ctx, 0.08, false);
      this.pinkNoise = this._createNoiseBuffer(ctx, 0.65, true);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  _createVelvetRoomIR(ctx, duration, decay) {
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const buffer = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        // Exponential envelope with smooth 12ms pre-delay bloom
        const attack = Math.min(1, i / (rate * 0.012));
        const env = attack * Math.pow(1 - t, decay);
        const white = Math.random() * 2 - 1;
        // Progressive low-pass damping so tail feels like dark velvet acoustics
        const coeff = 0.25 * (1 - t * 0.72);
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

    // Paul Kellet refined pink noise approximation for silky cinema air transitions
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  _connectSpatial(ctx, node, pan = 0, wetSend = 0.28) {
    let out = node;
    if (typeof ctx.createStereoPanner === "function") {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.6, Math.min(0.6, pan)), ctx.currentTime);
      node.connect(panner);
      out = panner;
    }
    out.connect(this.dryBus);
    if (wetSend > 0 && this.wetBus) {
      const send = ctx.createGain();
      send.gain.setValueAtTime(wetSend, ctx.currentTime);
      out.connect(send);
      send.connect(this.wetBus);
    }
  }

  toggle() {
    if (!this.enabled) {
      this.enabled = true;
      this._ensureContext();
      this.playPowerOn();
    } else {
      this.playPowerOff();
      this.enabled = false;
    }
    return this.enabled;
  }

  /**
   * Luxury hardware engagement: tactile ceramic detent + velvet obsidian D-add9 glass bloom.
   */
  playPowerOn() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Machined anodized switch tactile thock
    this._playCeramicDetent(ctx, now, 840, 0.2, 0, 0.18);

    // 2. Lush warm harmonic glass bloom (D3, A3, E4, F#4) gently low-passed into room reverb
    const chord = [
      { freq: 146.83, gain: 0.14, pan: -0.18, delay: 0.015, dur: 0.62 },
      { freq: 220.0,  gain: 0.11, pan: 0.16,  delay: 0.032, dur: 0.58 },
      { freq: 329.63, gain: 0.075, pan: -0.1, delay: 0.052, dur: 0.54 },
      { freq: 369.99, gain: 0.045, pan: 0.22, delay: 0.074, dur: 0.5 },
    ];

    chord.forEach((n) => {
      const start = now + n.delay;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, start);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2200, start);
      filter.frequency.exponentialRampToValueAtTime(520, start + n.dur);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(n.gain, start + 0.028);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);

      osc.connect(filter);
      filter.connect(gain);
      this._connectSpatial(ctx, gain, n.pan, 0.52);

      osc.start(start);
      osc.stop(start + n.dur + 0.02);
    });
  }

  /**
   * Soft downward ceramic release when muting AUDIO // OFF.
   */
  playPowerOff() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;

    this._playCeramicDetent(ctx, now, 540, 0.14, 0, 0.12);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220.0, now + 0.01);
    osc.frequency.exponentialRampToValueAtTime(146.83, now + 0.15);

    gain.gain.setValueAtTime(0.0001, now + 0.01);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    this._connectSpatial(ctx, gain, 0, 0.28);
    osc.start(now + 0.01);
    osc.stop(now + 0.18);
  }

  /**
   * Cinema scene-handoff: velvety D2/D3 sub-bloom + silky pink-noise air swell in stereo hall.
   * Zero arcade laser sweeps; feels like an authoritative dark cinema scene cut.
   */
  playChapterTransition() {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastChapterTime < 520) return;
    this.lastChapterTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep warm fundamental swell (D2 -> subtle pitch settle)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(82.41, now);
    sub.frequency.exponentialRampToValueAtTime(73.42, now + 0.42);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.24, now + 0.055);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    sub.connect(subGain);
    this._connectSpatial(ctx, subGain, 0, 0.35);
    sub.start(now);
    sub.stop(now + 0.48);

    // 2. Speaker-audible warm velvet octave body (D3 = 146.83Hz)
    const body = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(146.83, now);
    body.frequency.exponentialRampToValueAtTime(144.0, now + 0.36);

    bodyFilter.type = "lowpass";
    bodyFilter.frequency.setValueAtTime(420, now);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.14, now + 0.045);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);

    body.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    this._connectSpatial(ctx, bodyGain, 0, 0.42);
    body.start(now);
    body.stop(now + 0.4);

    // 3. Soft silky pink-noise acoustic air breath
    if (this.pinkNoise) {
      const air = ctx.createBufferSource();
      air.buffer = this.pinkNoise;

      const airFilter = ctx.createBiquadFilter();
      airFilter.type = "bandpass";
      airFilter.frequency.setValueAtTime(520, now);
      airFilter.frequency.exponentialRampToValueAtTime(210, now + 0.34);
      airFilter.Q.setValueAtTime(1.1, now);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.0001, now);
      airGain.gain.linearRampToValueAtTime(0.11, now + 0.06);
      airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

      air.connect(airFilter);
      airFilter.connect(airGain);
      this._connectSpatial(ctx, airGain, 0.06, 0.48);

      air.start(now);
      air.stop(now + 0.38);
    }
  }

  /**
   * Silk-weighted rotary crown / Swiss watch precision scroll detent.
   * Warm ceramic low-mid resonance (never harsh static), micro-alternating stereo image.
   */
  playScrollTick(velocity = 1) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickTime < 175) return;
    this.lastTickTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const clampedV = Math.min(Math.max(Math.abs(velocity), 0.3), 2.5);
    const centerFreq = 760 + clampedV * 135;
    this.tickSide = -this.tickSide;

    this._playCeramicDetent(
      ctx,
      now,
      centerFreq,
      0.11 + clampedV * 0.018,
      this.tickSide * 0.09,
      0.16
    );
  }

  /**
   * Manifesto illumination: whisper-soft muted felt-glass harmonic locked strictly
   * to a pure D-add9 pentatonic scale, floating gracefully inside the studio hall.
   */
  playWordIlluminate(progress = 0.5) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastWordTime < 165) return;
    this.lastWordTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const idx = Math.min(
      this.manifestoScale.length - 1,
      Math.floor(Math.max(0, progress) * this.manifestoScale.length)
    );
    const freq = this.manifestoScale[idx];
    const pan = (progress - 0.5) * 0.42;

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.16, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1450, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 0.28);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.068, now + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    osc.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(gain);

    this._connectSpatial(ctx, gain, pan, 0.55);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 0.32);
    overtone.stop(now + 0.32);
  }

  /**
   * Feather-light magnetic ceramic hover focus detent.
   */
  playHover(pan = 0) {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverTime < 95) return;
    this.lastHoverTime = nowMs;

    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    this._playCeramicDetent(ctx, now, 1080, 0.075, pan, 0.14);
  }

  /**
   * Authentic Leica-shutter two-stage precision mechanical click (press + 18ms micro-release).
   */
  playClick() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Stage 1: Weighted mechanical press
    this._playCeramicDetent(ctx, now, 720, 0.22, -0.04, 0.22);
    // Stage 2: Crisp 18ms return leaf micro-snap
    this._playCeramicDetent(ctx, now + 0.018, 1340, 0.11, 0.04, 0.24);
  }

  /**
   * Physical-modeled machined ceramic/wood tactile micro-impulse.
   * Combines a warm 6ms sub-body thump + resonant peak-filtered transient.
   */
  _playCeramicDetent(ctx, time, freq, level, pan = 0, wetSend = 0.16) {
    // 1. Warm sub-body wood/titanium thock (prevents thin plastic sound)
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = "sine";
    body.frequency.setValueAtTime(Math.max(150, freq * 0.28), time);
    body.frequency.exponentialRampToValueAtTime(92, time + 0.014);

    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.linearRampToValueAtTime(level * 0.72, time + 0.0018);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.016);

    body.connect(bodyGain);
    this._connectSpatial(ctx, bodyGain, pan, wetSend * 0.6);
    body.start(time);
    body.stop(time + 0.018);

    // 2. Tightly shaped resonant ceramic impulse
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
      env.gain.exponentialRampToValueAtTime(0.0001, time + 0.011);

      src.connect(bp);
      bp.connect(env);
      this._connectSpatial(ctx, env, pan, wetSend);

      src.start(time);
      src.stop(time + 0.014);
    }
  }
}

export const acoustics = new AcousticsEngine();
