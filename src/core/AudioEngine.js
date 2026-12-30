// AudioEngine — fully procedural Web Audio (no audio assets to license or
// stream). Rain, wind, thunder, footsteps, servos, sparks, sparse pad music
// and a danger pulse. Silence is used deliberately; music never plays
// continuously through action (design doc, Phase 7).
//
// Layout note: the design doc asked for spatial audio architecture. Enemy
// cues are panned + attenuated by distance (StereoPanner + gain), which is
// the honest browser equivalent for this side-view stage.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.volume = 0.8;
    this.zone = 'interior';
    this.danger = 0;
    this._started = false;
    this._padTimer = 0;
    this._padIdx = 0;
    this._thunderT = 6;
    this._nodes = {};
  }

  /** Must be called from a user gesture (menu click / keypress). */
  init() {
    if (this._started) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    this.master.connect(this.ctx.destination);
    this._started = true;
    this._buildAmbient();
    this._buildMusic();
  }

  _noiseBuffer(seconds = 2) {
    const len = this.ctx.sampleRate * seconds;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  _buildAmbient() {
    const ctx = this.ctx;
    this._noise = this._noiseBuffer(2.5);
    // Rain: looped noise through a band-pass — gain driven by zone.
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = this._noise; rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass'; rainFilter.frequency.value = 1600; rainFilter.Q.value = 0.4;
    const rainGain = ctx.createGain(); rainGain.gain.value = this.zone === 'interior' ? 0.015 : 0.11;
    rainSrc.connect(rainFilter).connect(rainGain).connect(this.master);
    rainSrc.start();
    // Wind: lowpassed noise with slow LFO on gain.
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this._noise; windSrc.loop = true; windSrc.playbackRate.value = 0.4;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass'; windFilter.frequency.value = 320;
    const windGain = ctx.createGain(); windGain.gain.value = 0.02;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(windGain.gain);
    windSrc.connect(windFilter).connect(windGain).connect(this.master);
    windSrc.start(); lfo.start();
    // Danger pulse: sub sine whose gain tracks enemy detection.
    const pulse = ctx.createOscillator(); pulse.type = 'sine'; pulse.frequency.value = 48;
    const pulseGain = ctx.createGain(); pulseGain.gain.value = 0;
    pulse.connect(pulseGain).connect(this.master);
    pulse.start();
    // Interior room tone: very low hum.
    const hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 55;
    const humGain = ctx.createGain(); humGain.gain.value = this.zone === 'interior' ? 0.012 : 0;
    hum.connect(humGain).connect(this.master); hum.start();
    this._nodes = { rainGain, windGain, pulseGain, humGain };
  }

  _buildMusic() {
    // Sparse pads: minor chords, slow attack, long gaps. Per-zone colour.
    this._chords = {
      interior: [[110, 164.8, 220], [98, 146.8, 196], [87.3, 130.8, 174.6]],
      street: [[82.4, 123.5, 164.8], [73.4, 110, 146.8], [98, 146.8, 220]],
      alley: [[65.4, 98, 130.8], [61.7, 92.5, 123.5], [82.4, 123.5, 196]],
      tunnel: [[55, 82.4, 110], [49, 73.4, 98], [65.4, 98, 146.8]],
    };
    this._padTimer = 1.2;
  }

  _pad(chord, dur = 7) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.045, t + dur * 0.35);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 900;
    gain.connect(filter).connect(this.master);
    for (const f of chord) {
      for (const det of [-4, 4]) {
        const o = ctx.createOscillator();
        o.type = 'sine'; o.frequency.value = f; o.detune.value = det;
        o.connect(gain);
        o.start(t); o.stop(t + dur + 0.1);
      }
    }
  }

  setZone(zone) {
    if (zone === this.zone) return;
    this.zone = zone;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const rain = this._nodes.rainGain, hum = this._nodes.humGain;
    if (rain) rain.gain.linearRampToValueAtTime(zone === 'interior' ? 0.015 : 0.11, t + 1.2);
    if (hum) hum.gain.linearRampToValueAtTime(zone === 'interior' ? 0.012 : 0, t + 1.2);
    this._padTimer = Math.min(this._padTimer, 0.8);
  }

  setDanger(v) { this.danger = Math.max(0, Math.min(1, v)); }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.08);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master && !this.muted) this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  _burst({ type = 'noise', freq = 800, dur = 0.08, gain = 0.1, when = 0, pan = 0, sweepTo = null }) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const out = ctx.createGain();
    out.gain.setValueAtTime(gain, t);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node;
    if (type === 'noise') {
      node = ctx.createBufferSource(); node.buffer = this._noise;
      node.playbackRate.value = 0.7 + Math.random() * 0.6;
    } else {
      node = ctx.createOscillator(); node.type = type; node.frequency.setValueAtTime(freq, t);
      if (sweepTo) node.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    }
    node.connect(out);
    if (pan !== 0 && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
      out.connect(p).connect(this.master);
    } else out.connect(this.master);
    node.start(t); node.stop(t + dur + 0.05);
  }

  footstep(running) {
    this._burst({ freq: 300, dur: running ? 0.09 : 0.07, gain: running ? 0.055 : 0.035 });
    if (this.zone !== 'interior') this._burst({ freq: 2400, dur: 0.05, gain: running ? 0.03 : 0.016, when: 0.012 });
  }

  jump() { this._burst({ type: 'sine', freq: 240, sweepTo: 420, dur: 0.14, gain: 0.03 }); }
  land() { this._burst({ freq: 200, dur: 0.1, gain: 0.06 }); }
  uiClick() { this._burst({ type: 'sine', freq: 620, dur: 0.07, gain: 0.04 }); }
  page() { this._burst({ freq: 3200, dur: 0.16, gain: 0.05 }); this._burst({ type: 'sine', freq: 880, dur: 0.3, gain: 0.025, when: 0.08 }); }
  key() { this._burst({ type: 'square', freq: 1900, dur: 0.05, gain: 0.03 }); this._burst({ type: 'square', freq: 2600, dur: 0.06, gain: 0.025, when: 0.07 }); }
  clunk() { this._burst({ type: 'sine', freq: 140, sweepTo: 60, dur: 0.22, gain: 0.12 }); this._burst({ freq: 700, dur: 0.08, gain: 0.05 }); }
  locked() { this._burst({ type: 'sine', freq: 180, sweepTo: 120, dur: 0.12, gain: 0.07 }); this._burst({ type: 'sine', freq: 180, sweepTo: 120, dur: 0.12, gain: 0.07, when: 0.16 }); }
  valve() { for (let i = 0; i < 5; i++) this._burst({ type: 'square', freq: 320 + i * 40, dur: 0.05, gain: 0.03, when: i * 0.09 }); }
  spark() { this._burst({ freq: 4200, dur: 0.28, gain: 0.1 }); this._burst({ type: 'square', freq: 2400, sweepTo: 300, dur: 0.2, gain: 0.05 }); }
  breaker() { this.clunk(); this._burst({ type: 'sawtooth', freq: 90, sweepTo: 55, dur: 0.7, gain: 0.06, when: 0.06 }); }
  gate() {
    this._burst({ type: 'sawtooth', freq: 70, sweepTo: 110, dur: 1.8, gain: 0.07 });
    this._burst({ freq: 500, dur: 1.4, gain: 0.025, when: 0.2 });
    this._burst({ type: 'sine', freq: 120, sweepTo: 50, dur: 0.5, gain: 0.1, when: 1.6 });
  }
  dogBark(dist = 5) {
    const pan = Math.max(-1, Math.min(1, (Math.random() - 0.5) * 1.2));
    const g = Math.max(0.012, 0.1 - dist * 0.011);
    this._burst({ type: 'sawtooth', freq: 220, sweepTo: 90, dur: 0.16, gain: g, pan });
    this._burst({ type: 'sawtooth', freq: 190, sweepTo: 80, dur: 0.18, gain: g * 0.8, pan, when: 0.2 });
  }
  robotAlert() {
    this._burst({ type: 'square', freq: 980, dur: 0.09, gain: 0.05 });
    this._burst({ type: 'square', freq: 980, dur: 0.09, gain: 0.05, when: 0.13 });
    this._burst({ type: 'sawtooth', freq: 140, sweepTo: 300, dur: 0.4, gain: 0.04, when: 0.05 });
  }
  servoDir() { this._burst({ type: 'sine', freq: 320, sweepTo: 480, dur: 0.12, gain: 0.02 }); }
  caught() {
    this._burst({ type: 'sawtooth', freq: 400, sweepTo: 60, dur: 0.7, gain: 0.12 });
    this._burst({ freq: 900, dur: 0.5, gain: 0.1 });
  }
  thunder() {
    this._burst({ freq: 90, dur: 2.6, gain: 0.16 });
    this._burst({ type: 'sine', freq: 55, sweepTo: 34, dur: 2.2, gain: 0.14 });
  }

  update(dt) {
    if (!this.ctx || !this._started) return;
    const t = this.ctx.currentTime;
    if (this._nodes.pulseGain) {
      const target = this.danger * this.danger * 0.16;
      this._nodes.pulseGain.gain.setTargetAtTime(target, t, 0.12);
    }
    // Sparse pad scheduling — longer silences while being hunted.
    this._padTimer -= dt;
    if (this._padTimer <= 0) {
      const chords = this._chords[this.zone] || this._chords.street;
      this._pad(chords[this._padIdx % chords.length], 7.5);
      this._padIdx++;
      this._padTimer = this.danger > 0.4 ? 11 + Math.random() * 5 : 6.5 + Math.random() * 4;
    }
    // Distant thunder outdoors.
    if (this.zone !== 'interior') {
      this._thunderT -= dt;
      if (this._thunderT <= 0) { this.thunder(); this._thunderT = 14 + Math.random() * 26; }
    }
  }

  get ready() { return this._started; }
}
