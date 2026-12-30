/**
 * Procedural Web Audio API Sound Engine
 * Synthesizes a BMW-inspired V8 growl, exhaust crackle, dual-tone horn,
 * tire screech on drift, and indicator relay click with zero external assets.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.muted = false;

    // Engine nodes
    this.masterGain = null;
    this.oscPrimary = null;
    this.oscSub = null;
    this.oscHarmonic = null;
    this.engineFilter = null;
    this.engineGain = null;

    // Tire screech nodes
    this.screechGain = null;
    this.screechFilter = null;

    // Horn nodes
    this.hornGain = null;
    this.hornActive = false;

    this.lastGear = '1';
    this.lastRpm = 850;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return true;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.42;
    this.masterGain.connect(this.ctx.destination);

    // Waveshaper for warm V8 exhaust saturation
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this._makeDistortionCurve(18);
    shaper.oversample = '2x';

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 260;
    this.engineFilter.Q.value = 2.4;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.14;

    // V8 firing frequency oscillators (4 firing pulses per revolution)
    this.oscPrimary = this.ctx.createOscillator();
    this.oscPrimary.type = 'sawtooth';
    this.oscPrimary.frequency.value = 56;

    this.oscSub = this.ctx.createOscillator();
    this.oscSub.type = 'triangle';
    this.oscSub.frequency.value = 28;

    this.oscHarmonic = this.ctx.createOscillator();
    this.oscHarmonic.type = 'sawtooth';
    this.oscHarmonic.frequency.value = 84;

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.65;
    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    this.oscPrimary.connect(shaper);
    this.oscSub.connect(subGain);
    subGain.connect(shaper);
    this.oscHarmonic.connect(harmGain);
    harmGain.connect(shaper);

    shaper.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.oscPrimary.start();
    this.oscSub.start();
    this.oscHarmonic.start();

    // Tire screech noise generator
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    this.screechFilter = this.ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1180;
    this.screechFilter.Q.value = 6.5;

    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0.0;

    noiseSource.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    noiseSource.start();

    // Dual-tone BMW Horn (400Hz + 500Hz)
    const hornOsc1 = this.ctx.createOscillator();
    const hornOsc2 = this.ctx.createOscillator();
    hornOsc1.type = 'sawtooth';
    hornOsc2.type = 'sawtooth';
    hornOsc1.frequency.value = 400;
    hornOsc2.frequency.value = 500;

    const hornFilter = this.ctx.createBiquadFilter();
    hornFilter.type = 'lowpass';
    hornFilter.frequency.value = 1600;

    this.hornGain = this.ctx.createGain();
    this.hornGain.gain.value = 0;

    hornOsc1.connect(hornFilter);
    hornOsc2.connect(hornFilter);
    hornFilter.connect(this.hornGain);
    this.hornGain.connect(this.masterGain);

    hornOsc1.start();
    hornOsc2.start();

    this.initialized = true;
    return true;
  }

  _makeDistortionCurve(amount) {
    const n = 256;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  update(rpm, throttle, driftIntensity, hornPressed, gear) {
    if (!this.initialized || !this.ctx || this.muted) return;

    const now = this.ctx.currentTime;
    // V8 firing cadence: (RPM / 60) * 4 cylinders firing per rev / 2? 4-stroke V8 = 4 firings/rev
    const baseFreq = Math.max(24, (rpm / 60) * 2.15);

    this.oscPrimary.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.03);
    this.oscHarmonic.frequency.setTargetAtTime(baseFreq * 1.5, now, 0.03);

    const filterCutoff = 190 + (rpm / 7600) * 1450 + throttle * 450;
    this.engineFilter.frequency.setTargetAtTime(filterCutoff, now, 0.04);

    const vol = 0.11 + (rpm / 7600) * 0.18 + throttle * 0.12;
    this.engineGain.gain.setTargetAtTime(vol, now, 0.04);

    // Exhaust pop on upshift or sudden throttle lift at high RPM
    if (gear !== this.lastGear && Number(gear) > Number(this.lastGear)) {
      this._triggerExhaustPop(0.18);
    } else if (throttle === 0 && this.lastRpm - rpm > 180 && rpm > 3600 && Math.random() < 0.18) {
      this._triggerExhaustPop(0.08);
    }
    this.lastGear = gear;
    this.lastRpm = rpm;

    // Tire screech
    const screechVol = Math.min(0.28, driftIntensity * 0.28);
    this.screechGain.gain.setTargetAtTime(screechVol, now, 0.03);
    this.screechFilter.frequency.setTargetAtTime(1050 + driftIntensity * 420, now, 0.05);

    // Horn
    if (hornPressed !== this.hornActive) {
      this.hornActive = hornPressed;
      this.hornGain.gain.setTargetAtTime(hornPressed ? 0.22 : 0.0, now, 0.015);
    }
  }

  _triggerExhaustPop(level = 0.14) {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.075);
    g.gain.setValueAtTime(level, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playIndicatorClick(isOn) {
    if (!this.ctx || !this.initialized || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(isOn ? 1400 : 1050, now);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.025);
  }
}

export const soundEngine = new SoundEngine();
