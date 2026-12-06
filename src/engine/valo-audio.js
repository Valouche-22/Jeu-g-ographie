// ============================================================================
// TERRA BREAKER 3D v12.0 — Procedural Tactical FPS Audio Engine (Valorant SFX)
// Crisp synthesized gunshots per weapon class, metallic headshot DINK, multi-kill
// escalating Valorant chimes, Spike beep, abilities, footsteps & teleporter!
// ============================================================================
(function (global) {
  'use strict';

  class ValoAudio {
    constructor(soundManager) {
      this.sound = soundManager;
      this.ctx = null;
      this._noiseBuf = null;
    }

    _ctx() {
      if (this.sound && this.sound.muted) return null;
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    _noise(ctx) {
      if (this._noiseBuf) return this._noiseBuf;
      const len = Math.floor(ctx.sampleRate * 0.45);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
      return buf;
    }

    playGunshot(weaponId = 'vandal', dist = 0) {
      const ctx = this._ctx();
      if (!ctx) return;
      const att = Math.max(0.08, 1 - dist / 65);
      const now = ctx.currentTime;
      const w = global.TBValoData && global.TBValoData.WEAPONS[weaponId];
      const silenced = w && w.silenced;
      const isSniper = w && w.cat === 'sniper';
      const isShotgun = w && w.cat === 'shotgun';
      const isKnife = weaponId === 'knife';

      if (isKnife) {
        const src = ctx.createBufferSource();
        src.buffer = this._noise(ctx);
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass'; f.frequency.setValueAtTime(2400, now); f.frequency.exponentialRampToValueAtTime(800, now + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.18 * att, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        src.connect(f); f.connect(g); g.connect(ctx.destination);
        src.start(now); src.stop(now + 0.14);
        return;
      }

      // Punchy body thump oscillator
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = isSniper || isShotgun ? 'sawtooth' : 'triangle';
      const f0 = isSniper ? 145 : isShotgun ? 120 : silenced ? 210 : weaponId === 'sheriff' ? 195 : 175;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + (isSniper ? 0.24 : 0.11));
      og.gain.setValueAtTime((silenced ? 0.14 : isSniper ? 0.34 : 0.24) * att, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + (isSniper ? 0.26 : 0.12));
      osc.connect(og); og.connect(ctx.destination);
      osc.start(now); osc.stop(now + (isSniper ? 0.28 : 0.13));

      // Crisp muzzle crack noise burst
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = silenced ? 'bandpass' : 'lowpass';
      flt.frequency.setValueAtTime(silenced ? 1850 : isSniper ? 4200 : 3200, now);
      flt.frequency.exponentialRampToValueAtTime(silenced ? 650 : 420, now + (isSniper ? 0.28 : 0.12));
      const ng = ctx.createGain();
      ng.gain.setValueAtTime((silenced ? 0.13 : isSniper ? 0.36 : isShotgun ? 0.32 : 0.22) * att, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isSniper ? 0.30 : 0.13));
      n.connect(flt); flt.connect(ng); ng.connect(ctx.destination);
      n.start(now); n.stop(now + (isSniper ? 0.32 : 0.15));
    }

    playHit(headshot = false) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = headshot ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(headshot ? 1680 : 620, now);
      o.frequency.exponentialRampToValueAtTime(headshot ? 920 : 280, now + (headshot ? 0.14 : 0.06));
      g.gain.setValueAtTime(headshot ? 0.30 : 0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (headshot ? 0.16 : 0.07));
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.17);
      if (headshot) {
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(2860, now);
        g2.gain.setValueAtTime(0.18, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        o2.connect(g2); g2.connect(ctx.destination);
        o2.start(now); o2.stop(now + 0.12);
      }
    }

    // Iconic Valorant escalating multi-kill chime (1K -> 2K -> 3K -> 4K -> 5K ACE!)
    playKill(multi = 1) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = [330, 392, 440, 523.25, 659.25];
      const base = notes[Math.min(notes.length - 1, Math.max(0, multi - 1))];
      [base, base * 1.5].forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.055);
        g.gain.setValueAtTime(0.22, now + idx * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.42);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + idx * 0.055); o.stop(now + idx * 0.055 + 0.45);
      });
    }

    playSpikeBeep(urgency = 0) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(980 + urgency * 360, now);
      g.gain.setValueAtTime(0.13 + urgency * 0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.1);
    }

    playExplosion(dist = 0) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const att = Math.max(0.12, 1 - dist / 55);
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx);
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.setValueAtTime(620, now); f.frequency.exponentialRampToValueAtTime(70, now + 0.44);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.42 * att, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      n.connect(f); f.connect(g); g.connect(ctx.destination);
      n.start(now); n.stop(now + 0.46);
    }

    playAbility(kind = 'dash') {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      if (kind === 'dash' || kind === 'updraft') {
        o.type = 'sine'; o.frequency.setValueAtTime(280, now); o.frequency.exponentialRampToValueAtTime(840, now + 0.18);
        g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      } else if (kind === 'tp') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(520, now + 0.28);
        g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
      } else if (kind === 'ice') {
        o.type = 'triangle'; o.frequency.setValueAtTime(1180, now); o.frequency.exponentialRampToValueAtTime(340, now + 0.26);
        g.gain.setValueAtTime(0.20, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      } else if (kind === 'heal') {
        o.type = 'sine'; o.frequency.setValueAtTime(440, now); o.frequency.linearRampToValueAtTime(880, now + 0.32);
        g.gain.setValueAtTime(0.15, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      } else if (kind === 'flash') {
        o.type = 'sine'; o.frequency.setValueAtTime(2200, now); o.frequency.exponentialRampToValueAtTime(1200, now + 0.25);
        g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      } else {
        o.type = 'triangle'; o.frequency.setValueAtTime(320, now); o.frequency.exponentialRampToValueAtTime(140, now + 0.22);
        g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      }
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.36);
    }

    playFootstep() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.setValueAtTime(420 + Math.random() * 140, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.045, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      n.connect(f); f.connect(g); g.connect(ctx.destination);
      n.start(now); n.stop(now + 0.06);
    }

    playRoundStart() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [220, 330, 440].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + i * 0.08);
        g.gain.setValueAtTime(0.16, now + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.45);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.08); o.stop(now + i * 0.08 + 0.48);
      });
    }

    playDamageTaken(shieldHit = false) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = shieldHit ? 'sawtooth' : 'sine';
      o.frequency.setValueAtTime(shieldHit ? 310 : 145, now);
      o.frequency.exponentialRampToValueAtTime(48, now + 0.14);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.18);
    }

    playPlantTick(isDefuse = false) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(isDefuse ? 740 : 520, now);
      o.frequency.exponentialRampToValueAtTime(isDefuse ? 1120 : 860, now + 0.09);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.10);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.11);
    }

    // Iconic Valorant Agent Select entrance sound stings per character!
    playAgentEntrance(agentId = 'jett') {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      if (agentId === 'raze') {
        this.playExplosion(12);
      } else if (agentId === 'omen' || agentId === 'reyna') {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(agentId === 'omen' ? 88 : 132, now);
        o.frequency.exponentialRampToValueAtTime(agentId === 'omen' ? 42 : 210, now + 0.55);
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
        o.connect(g); g.connect(ctx.destination);
        o.start(now); o.stop(now + 0.6);
      } else if (agentId === 'neon' || agentId === 'sova') {
        [640, 960, 1480].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(f, now + i * 0.045);
          o.frequency.exponentialRampToValueAtTime(f * 1.4, now + i * 0.045 + 0.14);
          g.gain.setValueAtTime(0.10, now + i * 0.045);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.16);
          o.connect(g); g.connect(ctx.destination);
          o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.18);
        });
      } else if (agentId === 'sage' || agentId === 'chamber' || agentId === 'cypher') {
        const notes = agentId === 'chamber' ? [523, 659, 784, 1046] : agentId === 'sage' ? [587, 880, 1174] : [440, 554, 659];
        notes.forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(f, now + i * 0.065);
          g.gain.setValueAtTime(0.14, now + i * 0.065);
          g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.38);
          o.connect(g); g.connect(ctx.destination);
          o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.40);
        });
      } else {
        // Jett / Phoenix energetic whoosh + rising shimmer
        const n = ctx.createBufferSource();
        n.buffer = this._noise(ctx);
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(agentId === 'phoenix' ? 420 : 900, now);
        f.frequency.exponentialRampToValueAtTime(agentId === 'phoenix' ? 1800 : 2800, now + 0.28);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        n.connect(f); f.connect(g); g.connect(ctx.destination);
        n.start(now); n.stop(now + 0.36);
      }
    }

    playAgentLock() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [261.6, 392.0, 523.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + i * 0.045);
        g.gain.setValueAtTime(0.20, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.52);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.045); o.stop(now + i * 0.045 + 0.55);
      });
    }

    playPing() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [1174.6, 1760].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.05);
        g.gain.setValueAtTime(0.14, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.22);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.05); o.stop(now + i * 0.05 + 0.24);
      });
    }

    playInspect(isKnife = false) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const notes = isKnife ? [1420, 1980, 1240] : [620, 940];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = isKnife ? 'triangle' : 'square';
        o.frequency.setValueAtTime(f, now + i * 0.065);
        o.frequency.exponentialRampToValueAtTime(f * 1.18, now + i * 0.065 + 0.06);
        g.gain.setValueAtTime(0.075, now + i * 0.065);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.09);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.065); o.stop(now + i * 0.065 + 0.10);
      });
    }

    playEquip(isKnife = false) {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const n = ctx.createBufferSource();
      n.buffer = this._noise(ctx);
      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(isKnife ? 1900 : 880, now);
      flt.frequency.exponentialRampToValueAtTime(isKnife ? 3400 : 1650, now + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.10, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      n.connect(flt); flt.connect(g); g.connect(ctx.destination);
      n.start(now); n.stop(now + 0.12);
    }

    playReload(stage = 'out') {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      const f0 = stage === 'in' ? 520 : 340;
      const f1 = stage === 'in' ? 980 : 190;
      o.frequency.setValueAtTime(f0, now);
      o.frequency.exponentialRampToValueAtTime(f1, now + 0.07);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.10);
    }

    playIceShatter() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [1840, 2420, 1320, 2960].forEach((f, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + i * 0.025);
        o.frequency.exponentialRampToValueAtTime(f * 0.55, now + i * 0.025 + 0.14);
        g.gain.setValueAtTime(0.11, now + i * 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.025 + 0.16);
        o.connect(g); g.connect(ctx.destination);
        o.start(now + i * 0.025); o.stop(now + i * 0.025 + 0.17);
      });
    }

    playSonarPulse() {
      const ctx = this._ctx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(1280, now + 0.36);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      o.connect(g); g.connect(ctx.destination);
      o.start(now); o.stop(now + 0.44);
    }
  }

  // ==========================================================================
  // FRENCH SPEECH SYNTHESIS ENGINE (VALO VOICELINES ON AGENT SELECT & LOCK!)
  // Automatically selects natural French neural voices (Denise / Henri / Google
  // français / Amélie / Thomas) and tunes pitch & speed per Agent persona!
  // ==========================================================================
  class ValoVoice {
    constructor(soundManager) {
      this.sound = soundManager;
      this._voices = [];
      this._loadVoices();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.addEventListener('voiceschanged', () => this._loadVoices());
        } catch {}
      }
    }

    _loadVoices() {
      if (typeof window === 'undefined' || !window.speechSynthesis) return;
      try {
        const list = window.speechSynthesis.getVoices() || [];
        if (list.length) this._voices = list;
      } catch {}
    }

    _pickFrenchVoice(gender = 'f') {
      this._loadVoices();
      const fr = this._voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('fr'));
      if (!fr.length) return null;

      const femaleHints = ['denise', 'vivienne', 'brigitte', 'celeste', 'coralie', 'eloise', 'josephine', 'hortense', 'julie', 'amelie', 'amélie', 'marie', 'audrey', 'celine', 'céline', 'google français', 'female'];
      const maleHints = ['henri', 'remy', 'rémy', 'alain', 'claude', 'jerome', 'jérôme', 'maurice', 'yves', 'paul', 'thomas', 'nicolas', 'daniel', 'male'];
      const hints = gender === 'm' ? maleHints : femaleHints;

      // Prefer natural / online neural voices matching the agent's gender first!
      const score = (v) => {
        const nm = (v.name || '').toLowerCase();
        let s = 0;
        if (nm.includes('natural') || nm.includes('online') || nm.includes('neural') || nm.includes('google')) s += 20;
        if (v.lang.toLowerCase() === 'fr-fr') s += 8;
        if (hints.some((h) => nm.includes(h))) s += 15;
        return s;
      };
      return [...fr].sort((a, b) => score(b) - score(a))[0];
    }

    speak(text, voiceCfg = {}) {
      if (!text || (this.sound && this.sound.muted)) return;
      if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
      try {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(text);
        utt.lang = 'fr-FR';
        utt.pitch = voiceCfg.pitch != null ? voiceCfg.pitch : 1.0;
        utt.rate = voiceCfg.rate != null ? voiceCfg.rate : 1.0;
        utt.volume = 1.0;
        const chosen = this._pickFrenchVoice(voiceCfg.gender || 'f');
        if (chosen) utt.voice = chosen;
        window.speechSynthesis.speak(utt);
      } catch {}
    }

    stop() {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    }
  }

  global.TBValoAudio = { ValoAudio, ValoVoice };
})(typeof window !== 'undefined' ? window : globalThis);
