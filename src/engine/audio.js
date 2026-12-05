// ============================================================================
// TERRA BREAKER 3D — Zero-Dependency Esport Broadcast Web Audio Synthesizer
// Crisp stinger whooshes, impact sub-drops, radar pings, bullseye chords, EMP zaps!
// ============================================================================
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.55;
      try {
        const savedMute = localStorage.getItem('tb3d_muted');
        if (savedMute === '1') this.muted = true;
      } catch {}
    }

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      try { localStorage.setItem('tb3d_muted', this.muted ? '1' : '0'); } catch {}
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _tone(freq, dur, type = 'sine', gainVal = 0.2, delay = 0, slideTo = null) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal * this.volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    _noise(dur, freqStart, freqEnd, gainVal = 0.16, delay = 0) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const sampleCount = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(freqStart, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal * this.volume, now + dur * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.02);
    }

    playClick() {
      this._tone(680, 0.055, 'triangle', 0.14, 0, 920);
    }

    playLockIn() {
      // Tactical sniper bolt / lock impact
      this._tone(160, 0.16, 'sine', 0.34, 0, 52);
      this._tone(880, 0.09, 'triangle', 0.16, 0.02, 1320);
    }

    playOpponentLock() {
      this._tone(520, 0.07, 'sine', 0.1, 0, 740);
    }

    playTick(urgent = false) {
      this._tone(urgent ? 1040 : 620, 0.06, urgent ? 'square' : 'triangle', urgent ? 0.13 : 0.08);
    }

    playStinger(isBoss = false) {
      // Broadcast diagonal ribbon sweep + sub impact!
      this._noise(0.42, 240, isBoss ? 3200 : 2100, 0.22, 0);
      this._tone(isBoss ? 92 : 115, 0.45, 'sawtooth', 0.22, 0.06, 38);
      if (isBoss) {
        this._tone(220, 0.35, 'sawtooth', 0.18, 0.12, 165);
        this._tone(330, 0.35, 'sawtooth', 0.14, 0.18, 247);
      } else {
        this._tone(440, 0.2, 'triangle', 0.14, 0.12, 660);
      }
    }

    playVersusIntro() {
      this._noise(0.6, 180, 2800, 0.24, 0);
      this._tone(80, 0.65, 'sawtooth', 0.26, 0.08, 36);
      [261.6, 329.6, 392.0, 523.3].forEach((f, i) => {
        this._tone(f, 0.32, 'triangle', 0.16, 0.18 + i * 0.07);
      });
    }

    playReveal(quality = 'good') {
      if (quality === 'bullseye') {
        // Euphoric rising Esport chord!
        this._tone(110, 0.35, 'sine', 0.3, 0, 55);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone(f, 0.38, 'triangle', 0.2, i * 0.055);
        });
      } else if (quality === 'good') {
        [440, 554.37, 659.25].forEach((f, i) => {
          this._tone(f, 0.24, 'triangle', 0.16, i * 0.06);
        });
      } else {
        this._tone(220, 0.28, 'sawtooth', 0.15, 0, 125);
        this._tone(165, 0.32, 'triangle', 0.14, 0.1, 95);
      }
    }

    playPowerup(kind) {
      if (kind === 'radar') {
        this._tone(1200, 0.22, 'sine', 0.18, 0, 1760);
        this._tone(1760, 0.32, 'sine', 0.15, 0.16, 1200);
      } else if (kind === 'cryo') {
        [1400, 1180, 960, 740].forEach((f, i) => this._tone(f, 0.14, 'sine', 0.14, i * 0.045));
      } else if (kind === 'allin') {
        this._tone(330, 0.14, 'sawtooth', 0.18, 0, 660);
        this._tone(660, 0.24, 'sawtooth', 0.2, 0.1, 990);
      } else if (kind === 'emp') {
        this._noise(0.55, 4200, 160, 0.28, 0);
        this._tone(900, 0.4, 'sawtooth', 0.24, 0.03, 55);
      }
    }

    playEmote() {
      this._tone(587.3, 0.09, 'triangle', 0.14, 0, 880);
      this._tone(880, 0.12, 'sine', 0.12, 0.07, 1174.6);
    }

    playKO() {
      this._noise(0.5, 1600, 90, 0.3, 0);
      this._tone(120, 0.65, 'sawtooth', 0.3, 0, 32);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0, 0.1, 0.2, 0.32, 0.48, 0.58, 0.72];
      notes.forEach((f, i) => {
        this._tone(f, 0.42, 'triangle', 0.22, times[i]);
      });
      this._tone(130.8, 0.9, 'sine', 0.28, 0.32, 65.4);
    }
  }

  global.TBSound = { SoundEngine };
})(typeof window !== 'undefined' ? window : globalThis);
