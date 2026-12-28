// Web Audio API Sound Effects + Dark Industrial Arcade Synth Music Engine
// Zero external audio files required; supports mute/music toggles and optional announcer voice.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicEnabled = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  _ensureCtx() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
    else if (this.musicEnabled) this.startMusic();
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (!enabled) this.stopMusic();
    else if (!this.muted) this.startMusic();
  }

  startMusic() {
    if (this.muted || !this.musicEnabled || this.musicTimer) return;
    // Driving 132 BPM dark MK-style industrial bassline + percussion loop
    const bassNotes = [73.42, 73.42, 87.31, 73.42, 98.0, 73.42, 110.0, 98.0, 73.42, 73.42, 87.31, 73.42, 65.41, 65.41, 82.41, 98.0];
    const leadNotes = [293.66, 0, 349.23, 0, 392.0, 349.23, 329.63, 0, 293.66, 0, 440.0, 0, 392.0, 0, 349.23, 329.63];
    const stepMs = 114;

    this.musicTimer = setInterval(() => {
      if (this.muted || !this.musicEnabled) return;
      const ctx = this._ensureCtx();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const idx = this.musicStep % bassNotes.length;
      this.musicStep++;

      // Bass synth
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(bassNotes[idx], now);
      bGain.gain.setValueAtTime(0.045, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.105);

      // Industrial kick on beats 0, 4, 8, 12
      if (idx % 4 === 0) {
        const kOsc = ctx.createOscillator();
        const kGain = ctx.createGain();
        kOsc.type = 'sine';
        kOsc.frequency.setValueAtTime(120, now);
        kOsc.frequency.exponentialRampToValueAtTime(36, now + 0.09);
        kGain.gain.setValueAtTime(0.09, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
        kOsc.connect(kGain);
        kGain.connect(ctx.destination);
        kOsc.start(now);
        kOsc.stop(now + 0.105);
      }

      // Snare/hi-hat tick on offbeats
      if (idx % 4 === 2) {
        this._noiseBurst(ctx, now, 0.05, 0.035);
      }

      // Dark arcade lead riff
      const lead = leadNotes[idx];
      if (lead > 0 && this.musicStep > 16) {
        const lOsc = ctx.createOscillator();
        const lGain = ctx.createGain();
        lOsc.type = 'square';
        lOsc.frequency.setValueAtTime(lead, now);
        lGain.gain.setValueAtTime(0.018, now);
        lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
        lOsc.connect(lGain);
        lGain.connect(ctx.destination);
        lOsc.start(now);
        lOsc.stop(now + 0.105);
      }
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  _noiseBurst(ctx, now, dur, gainVal) {
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  play(name) {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (type, fStart, fEnd, dur, gainVal = 0.2) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), now + dur);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur);
    };

    switch (name) {
      case 'ui_move':
        tone('triangle', 520, 620, 0.05, 0.08);
        break;
      case 'ui_confirm':
        tone('square', 380, 760, 0.12, 0.12);
        break;
      case 'whoosh':
        tone('triangle', 320, 110, 0.10, 0.12);
        break;
      case 'hit':
        tone('sawtooth', 190, 45, 0.14, 0.25);
        this._noiseBurst(ctx, now, 0.07, 0.12);
        break;
      case 'heavy_hit':
        tone('sawtooth', 150, 30, 0.28, 0.35);
        tone('square', 90, 28, 0.24, 0.22);
        this._noiseBurst(ctx, now, 0.14, 0.22);
        break;
      case 'block':
        tone('square', 520, 280, 0.10, 0.18);
        break;
      case 'fireball':
        tone('sawtooth', 260, 80, 0.32, 0.22);
        break;
      case 'freeze':
        tone('sine', 950, 1600, 0.28, 0.18);
        break;
      case 'lightning':
        tone('sawtooth', 800, 55, 0.38, 0.28);
        this._noiseBurst(ctx, now, 0.18, 0.15);
        break;
      case 'teleport':
        tone('sine', 220, 880, 0.20, 0.18);
        break;
      case 'slash':
        tone('triangle', 740, 180, 0.16, 0.22);
        break;
      case 'quake':
        tone('sawtooth', 100, 28, 0.42, 0.32);
        this._noiseBurst(ctx, now, 0.26, 0.18);
        break;
      case 'spear':
        tone('square', 460, 140, 0.22, 0.20);
        break;
      case 'fatality':
      case 'announcer_fatality':
        tone('sawtooth', 130, 26, 0.85, 0.36);
        tone('triangle', 260, 58, 0.72, 0.24);
        this._noiseBurst(ctx, now, 0.35, 0.22);
        break;
      case 'announcer_round':
        tone('sawtooth', 180, 120, 0.28, 0.22);
        break;
      case 'announcer_fight':
        tone('sawtooth', 260, 140, 0.35, 0.28);
        tone('square', 390, 220, 0.25, 0.16);
        break;
      case 'announcer_finish':
        tone('sawtooth', 170, 55, 0.55, 0.30);
        tone('triangle', 255, 82, 0.50, 0.18);
        break;
      case 'announcer_win':
        tone('triangle', 330, 660, 0.42, 0.20);
        break;
      default:
        tone('triangle', 300, 150, 0.12, 0.12);
    }
  }
}
