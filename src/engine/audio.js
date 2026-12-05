// ============================================================================
// TERRA BREAKER 3D v3 — Broadcast-Grade Web Audio Synthesizer
// Deep cinematic swells, slow Esport stinger drops, countdown pulses & chimes.
// ============================================================================
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.5;
      this.musicVolume = 0.3; // 30% default
      this.bgmEl = null;
      this.bgmSuspended = false;
      this._bgmFadeRaf = null;
      this._bgmUnlockBound = false;
      try {
        if (localStorage.getItem('tb3d_muted') === '1') this.muted = true;
        const savedVol = localStorage.getItem('tb3d_music_vol_v2');
        if (savedVol !== null && !Number.isNaN(parseFloat(savedVol))) {
          this.musicVolume = Math.max(0, Math.min(1, parseFloat(savedVol)));
        }
      } catch {}
      this._initBgm();
    }

    _initBgm() {
      if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
      try {
        const audio = new Audio('./bgm-theme.mp3?v=9.4.0');
        audio.loop = true;
        audio.preload = 'auto';
        audio.autoplay = true;
        audio.volume = this.muted ? 0 : this.musicVolume;
        this.bgmEl = audio;
        audio.addEventListener('canplay', () => this._tryAutoplayBgm(), { once: true });
      } catch {}

      const tryUnlock = () => {
        if (!this.bgmEl || this.bgmSuspended || this.muted || this.musicVolume <= 0) return;
        this.bgmEl.muted = false;
        this.bgmEl.volume = this.musicVolume;
        if (this.bgmEl.paused) {
          const p = this.bgmEl.play();
          if (p && p.catch) p.catch(() => {});
        }
      };

      if (!this._bgmUnlockBound) {
        this._bgmUnlockBound = true;
        const onGesture = () => {
          tryUnlock();
          if (this.bgmEl && !this.bgmEl.paused && !this.bgmEl.muted) {
            window.removeEventListener('pointerdown', onGesture);
            window.removeEventListener('touchstart', onGesture);
            window.removeEventListener('keydown', onGesture);
            window.removeEventListener('wheel', onGesture);
          }
        };
        window.addEventListener('pointerdown', onGesture, { passive: true });
        window.addEventListener('touchstart', onGesture, { passive: true });
        window.addEventListener('keydown', onGesture, { passive: true });
        window.addEventListener('wheel', onGesture, { passive: true });
      }

      this._tryAutoplayBgm();
    }

    _tryAutoplayBgm() {
      if (!this.bgmEl || this.bgmSuspended || this.muted || this.musicVolume <= 0) return;
      this.bgmEl.muted = false;
      this.bgmEl.volume = this.musicVolume;
      const p = this.bgmEl.play();
      if (p && p.catch) {
        p.catch(() => {
          // If browser blocks unmuted autoplay before first gesture, pre-roll muted so unmute is instant
          if (!this.bgmEl || this.bgmSuspended) return;
          this.bgmEl.muted = true;
          const p2 = this.bgmEl.play();
          if (p2 && p2.catch) p2.catch(() => {});
        });
      }
    }

    _fadeBgmTo(targetVol, durMs = 500, pauseAfter = false) {
      if (!this.bgmEl) return;
      if (this._bgmFadeRaf) {
        cancelAnimationFrame(this._bgmFadeRaf);
        this._bgmFadeRaf = null;
      }
      const startVol = this.bgmEl.volume;
      const t0 = performance.now();
      const step = () => {
        if (!this.bgmEl) return;
        const p = Math.min(1, (performance.now() - t0) / Math.max(16, durMs));
        this.bgmEl.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * p));
        if (p < 1) {
          this._bgmFadeRaf = requestAnimationFrame(step);
        } else {
          this._bgmFadeRaf = null;
          if (pauseAfter) {
            try { this.bgmEl.pause(); } catch {}
          }
        }
      };
      this._bgmFadeRaf = requestAnimationFrame(step);
    }

    startBgm() {
      if (!this.bgmEl || this.bgmSuspended || this.muted || this.musicVolume <= 0) return;
      this.bgmEl.volume = this.musicVolume;
      if (this.bgmEl.paused) {
        const p = this.bgmEl.play();
        if (p && p.catch) p.catch(() => {});
      }
    }

    setMusicVolume(vol01) {
      const v = Math.max(0, Math.min(1, Number(vol01)));
      this.musicVolume = Number.isFinite(v) ? v : 0.3;
      try { localStorage.setItem('tb3d_music_vol_v2', String(this.musicVolume)); } catch {}
      if (!this.bgmEl) return;
      if (this._bgmFadeRaf) {
        cancelAnimationFrame(this._bgmFadeRaf);
        this._bgmFadeRaf = null;
      }
      if (this.muted || this.bgmSuspended || this.musicVolume <= 0) {
        this.bgmEl.volume = 0;
        if (this.musicVolume <= 0 && !this.bgmEl.paused) {
          try { this.bgmEl.pause(); } catch {}
        }
      } else {
        this.bgmEl.volume = this.musicVolume;
        if (this.bgmEl.paused) this.startBgm();
      }
    }

    suspendBgm(fadeMs = 450) {
      this.bgmSuspended = true;
      if (!this.bgmEl || this.bgmEl.paused) return;
      this._fadeBgmTo(0, fadeMs, true);
    }

    resumeBgm(fadeMs = 650) {
      this.bgmSuspended = false;
      if (!this.bgmEl || this.muted || this.musicVolume <= 0) return;
      this.bgmEl.volume = 0;
      const p = this.bgmEl.play();
      if (p && p.catch) p.catch(() => {});
      this._fadeBgmTo(this.musicVolume, fadeMs, false);
    }

    _ensure() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    setMuted(m) {
      this.muted = Boolean(m);
      try { localStorage.setItem('tb3d_muted', this.muted ? '1' : '0'); } catch {}
      if (this.bgmEl) {
        if (this.muted) {
          this._fadeBgmTo(0, 180, true);
        } else if (!this.bgmSuspended && this.musicVolume > 0) {
          this.resumeBgm(300);
        }
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    _tone(freq, dur, type = 'sine', gainVal = 0.2, delay = 0, slideTo = null, attack = 0.018) {
      const ctx = this._ensure();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal * this.volume, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.03);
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
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(freqStart, now);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainVal * this.volume, now + dur * 0.35);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + dur + 0.03);
    }

    playClick() {
      this._tone(640, 0.055, 'triangle', 0.12, 0, 860, 0.008);
    }

    playLockIn() {
      this._tone(145, 0.22, 'sine', 0.32, 0, 48, 0.008);
      this._tone(780, 0.11, 'triangle', 0.14, 0.02, 1180, 0.008);
    }

    playOpponentLock() {
      this._tone(520, 0.09, 'sine', 0.09, 0, 720, 0.01);
    }

    playTick(urgent = false) {
      this._tone(urgent ? 980 : 580, 0.065, urgent ? 'triangle' : 'sine', urgent ? 0.14 : 0.08, 0, null, 0.006);
    }

    playStinger(isSpecial = false) {
      // Slow, lush cinematic Esport broadcast curtain whoosh + deep impact drop!
      this._noise(0.85, 180, isSpecial ? 2600 : 1800, 0.2, 0);
      this._tone(isSpecial ? 105 : 120, 0.9, 'sine', 0.3, 0.18, 36, 0.04);
      if (isSpecial) {
        this._tone(220, 0.7, 'triangle', 0.16, 0.22, 165, 0.04);
        this._tone(330, 0.7, 'triangle', 0.13, 0.26, 247, 0.04);
      } else {
        this._tone(330, 0.5, 'triangle', 0.12, 0.24, 495, 0.04);
      }
    }

    playVersusIntro() {
      // Majestic multi-stage Esport broadcast opening + 3-2-1 countdown pulses
      this._noise(1.1, 140, 2200, 0.22, 0);
      this._tone(95, 1.3, 'sine', 0.32, 0.15, 38, 0.08);
      [220, 277.18, 329.63, 440].forEach((f, i) => {
        this._tone(f, 0.85, 'triangle', 0.13, 0.28 + i * 0.12, null, 0.06);
      });
      // Soft rhythmic 3-2-1 pulses aligned to visual countdown
      this._tone(440, 0.14, 'triangle', 0.12, 1.85);
      this._tone(440, 0.14, 'triangle', 0.13, 2.55);
      this._tone(660, 0.28, 'triangle', 0.18, 3.25);
    }

    playReveal(quality = 'good') {
      if (quality === 'bullseye') {
        this._tone(110, 0.55, 'sine', 0.3, 0, 52, 0.02);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this._tone(f, 0.65, 'triangle', 0.17, i * 0.075, null, 0.025);
        });
      } else if (quality === 'good') {
        [392, 493.88, 587.33].forEach((f, i) => {
          this._tone(f, 0.42, 'triangle', 0.14, i * 0.08, null, 0.025);
        });
      } else {
        this._tone(210, 0.4, 'triangle', 0.15, 0, 120, 0.02);
        this._tone(155, 0.45, 'sine', 0.14, 0.12, 92, 0.02);
      }
    }

    playPowerup(kind) {
      if (kind === 'radar') {
        this._tone(1100, 0.3, 'sine', 0.15, 0, 1650);
        this._tone(1650, 0.42, 'sine', 0.13, 0.2, 1100);
      } else if (kind === 'cryo') {
        [1320, 1100, 880, 660].forEach((f, i) => this._tone(f, 0.2, 'sine', 0.12, i * 0.06));
      } else if (kind === 'allin') {
        this._tone(330, 0.2, 'triangle', 0.16, 0, 660);
        this._tone(660, 0.35, 'triangle', 0.18, 0.14, 990);
      } else if (kind === 'emp') {
        this._noise(0.65, 3800, 140, 0.26, 0);
        this._tone(820, 0.48, 'sawtooth', 0.2, 0.03, 52);
      }
    }

    playEmote() {
      this._tone(587.3, 0.11, 'triangle', 0.12, 0, 880);
      this._tone(880, 0.16, 'sine', 0.1, 0.08, 1174.6);
    }

    playKO() {
      this._noise(0.6, 1500, 80, 0.28, 0);
      this._tone(115, 0.8, 'sawtooth', 0.26, 0, 32);
    }

    playVictory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5];
      const times = [0, 0.13, 0.26, 0.42, 0.62, 0.76, 0.94];
      notes.forEach((f, i) => this._tone(f, 0.62, 'triangle', 0.19, times[i], null, 0.025));
      this._tone(130.8, 1.2, 'sine', 0.26, 0.42, 65.4, 0.05);
    }

    playVictoryHyperspace() {
      // Deep rising starfighter warp turbine + sweeping lightspeed shimmer!
      this._noise(2.2, 120, 3200, 0.24, 0);
      this._tone(65, 2.0, 'sawtooth', 0.12, 0.05, 260, 0.35);
      this._tone(130.8, 2.4, 'sine', 0.24, 0.05, 392, 0.4);
      this._tone(261.6, 1.8, 'triangle', 0.11, 0.6, 523.25, 0.25);
    }

    playSpaceExplosion() {
      // Resonant deep-space sub-bass shockwave boom + crackling debris tail
      this._tone(96, 0.85, 'sine', 0.34, 0, 26, 0.01);
      this._noise(0.78, 1400, 75, 0.28, 0.01);
      this._tone(160, 0.42, 'triangle', 0.14, 0.02, 48, 0.01);
    }

    playVictoryFanfare() {
      // Heroic championship brass/synth chord + soaring melodic triumph!
      this._noise(0.65, 300, 2400, 0.16, 0);
      this._tone(130.81, 1.9, 'sine', 0.30, 0.02, 65.4, 0.04);
      const chord = [261.63, 329.63, 392.0, 523.25];
      chord.forEach((f) => this._tone(f, 1.5, 'triangle', 0.11, 0.04, null, 0.06));
      const melody = [
        [523.25, 0.06, 0.36],
        [659.25, 0.24, 0.36],
        [783.99, 0.42, 0.42],
        [1046.5, 0.64, 0.95],
        [987.77, 1.05, 0.30],
        [1046.5, 1.24, 1.15],
        [1318.5, 1.28, 1.25]
      ];
      melody.forEach(([f, t, d]) => this._tone(f, d, 'triangle', 0.16, t, null, 0.03));
    }
  }

  global.TBSound = { SoundEngine };
})(typeof window !== 'undefined' ? window : globalThis);
