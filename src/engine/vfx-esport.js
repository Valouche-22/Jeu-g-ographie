// ============================================================================
// TERRA BREAKER 3D v4 — 60fps AAA Esport Broadcast VFX Engine
// Full-viewport hardware-accelerated Canvas 2D engine:
//  - Multi-stage Valorantesque Broadcast Stingers (chrome doors, anamorphic lens
//    flares, volumetric light beams, rotating geometric crest & laser slice!)
//  - VERSUS Split-Screen Energy Plasma Rift, Sparks & Countdown Hex Rings
//  - Esport Finisher Emblems (BULLSEYE / KO / MANCHE REMPORTÉE winged crests!)
//  - Continuous Champion Podium Stadium Spotlights, 3D-spin Confetti & Fireworks
// ============================================================================
(function (global) {
  'use strict';

  function easeOutExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }
  function easeInOutQuart(t) {
    return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
  }
  function easeOutBack(t) {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  class EsportVFX {
    constructor(canvasEl) {
      this.canvas = canvasEl;
      this.ctx = canvasEl ? canvasEl.getContext('2d') : null;
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.sparks = [];
      this.rings = [];
      this.flares = [];
      this.confetti = [];
      this.fireworkShells = [];

      this.stinger = null;
      this.screenWipe = null;
      this.finisher = null;
      this.versusFx = null;
      this.victoryMode = false;
      this._victoryTimer = 0;

      if (this.canvas) {
        this._resize();
        window.addEventListener('resize', () => this._resize());
        this._last = performance.now();
        this._loop();
      }
    }

    _resize() {
      this.W = window.innerWidth;
      this.H = window.innerHeight;
      this.canvas.width = Math.floor(this.W * this.dpr);
      this.canvas.height = Math.floor(this.H * this.dpr);
      this.canvas.style.width = this.W + 'px';
      this.canvas.style.height = this.H + 'px';
      if (this.ctx) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    // =========================================================================
    // 1. MULTI-STAGE CHAMPIONSHIP TV STINGER (2.15s — LoL Worlds / LEC Grade!)
    // =========================================================================
    playStinger({ mainText, kickerText, isSpecial = false, accentColor }) {
      const accent = accentColor || (isSpecial ? '#FF2A3C' : '#E6C167');
      const sec = isSpecial ? '#E6C167' : '#00F0FF';
      this.stinger = {
        age: 0,
        duration: 2.15,
        mainText: String(mainText || 'MANCHE'),
        kickerText: String(kickerText || ''),
        accent,
        sec,
        isSpecial,
        burstFired: false,
        sliceFired: false
      };
    }

    // =========================================================================
    // 1B. TELEVISION SCREEN-CHANGE BROADCAST WIPE (1.05s — Menu/Lobby/Replay!)
    // =========================================================================
    playScreenTransition({ label = 'TERRA BREAKER', sub = 'DIRECT', color = '#E6C167', onMidpoint = null } = {}) {
      this.screenWipe = {
        age: 0,
        duration: 1.05,
        label: String(label).toUpperCase(),
        sub: String(sub).toUpperCase(),
        color,
        midFired: false,
        onMidpoint
      };
    }

    // =========================================================================
    // 1C. INSTANT TV REPLAY OPTICAL FLASH CUT (on Reveal!)
    // =========================================================================
    playReplayCut() {
      const cx = this.W * 0.5, cy = this.H * 0.5;
      this.spawnFlare(cx, cy, '#E6C167', 0.85);
      this.rings.push({ x: cx, y: cy, r: 30, maxR: Math.max(this.W, this.H) * 0.6, color: '#E6C167', age: 0, dur: 0.85, sides: 6 });
      this.spawnBurst(cx, cy, '#E6C167', 35, 1.05);
    }

    // =========================================================================
    // 2. VERSUS ENERGY RIFT & PULSING HEXAGON RINGS (4.1s)
    // =========================================================================
    playVersusFx(colors = ['#CCFF00', '#FF462A']) {
      this.versusFx = {
        age: 0,
        duration: 4.15,
        leftColor: colors[0] || '#CCFF00',
        rightColor: colors[1] || '#FF462A',
        slamFired: false,
        beatsFired: [false, false, false]
      };
    }

    // =========================================================================
    // 3. ESPORT FINISHER CREST (BULLSEYE / KO / MANCHE REMPORTÉE — 2.9s!)
    // =========================================================================
    playFinisher({ title, sub, color = '#CCFF00', style = 'bullseye' }) {
      this.finisher = {
        age: 0,
        duration: 2.9,
        title: String(title || 'BULLSEYE'),
        sub: String(sub || ''),
        color,
        style
      };
      const cx = this.W * 0.5;
      const cy = this.H * 0.25;
      this.spawnBurst(cx, cy, color, style === 'ko' ? 95 : 80, 1.3);
      this.spawnBurst(cx, cy, '#FFFFFF', 28, 0.9);
      this.spawnFlare(cx, cy, color, 1.4);
      this.rings.push({ x: cx, y: cy, r: 16, maxR: Math.min(this.W, this.H) * 0.45, color, age: 0, dur: 1.05, sides: style === 'ko' ? 4 : 6 });
      this.rings.push({ x: cx, y: cy, r: 10, maxR: Math.min(this.W, this.H) * 0.3, color: '#FFFFFF', age: -0.1, dur: 0.9, sides: 0 });
    }

    // =========================================================================
    // 4. CLICK ORBITAL STRIKE SCREEN SPARK + EMOTE BURST
    // =========================================================================
    spawnEmoteBurst(color) {
      const x = this.W - 90;
      const y = this.H - 110;
      this.spawnBurst(x, y, color || '#CCFF00', 36, 0.85);
      this.rings.push({ x, y, r: 10, maxR: 130, color: color || '#CCFF00', age: 0, dur: 0.7, sides: 6 });
    }

    spawnBurst(x, y, color, count = 45, power = 1.0) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = (90 + Math.random() * 440) * power;
        const isShard = Math.random() < 0.35;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: isShard ? 3 + Math.random() * 5 : 1.5 + Math.random() * 3.2,
          len: isShard ? 14 + Math.random() * 24 : 8 + Math.random() * 14,
          color: Math.random() < 0.2 ? '#FFFFFF' : color,
          age: 0,
          dur: 0.55 + Math.random() * 0.75,
          drag: 0.93 + Math.random() * 0.035,
          gravity: isShard ? 140 : 60,
          shard: isShard
        });
      }
    }

    spawnFlare(x, y, color, dur = 1.1) {
      this.flares.push({ x, y, color, age: 0, dur });
    }

    // =========================================================================
    // 5. CONTINUOUS CHAMPION PODIUM CELEBRATION (FIREWORKS + 3D CONFETTI)
    // =========================================================================
    setVictoryCelebration(active, primaryColor = '#CCFF00') {
      this.victoryMode = Boolean(active);
      this._victoryColor = primaryColor;
      if (active) {
        this._victoryTimer = 0;
        // Immediate celebratory salvo!
        this._launchFirework(this.W * 0.22, this.H * 0.24, primaryColor);
        this._launchFirework(this.W * 0.78, this.H * 0.22, '#FFB800');
        this._launchFirework(this.W * 0.5, this.H * 0.16, '#FF462A');
        for (let i = 0; i < 90; i++) this._spawnConfetti(true);
      } else {
        this.confetti = [];
        this.fireworkShells = [];
      }
    }

    _launchFirework(tx, ty, color) {
      this.fireworkShells.push({
        x: tx + (Math.random() - 0.5) * 80,
        y: this.H + 20,
        tx,
        ty,
        color,
        age: 0,
        dur: 0.65 + Math.random() * 0.35
      });
    }

    _spawnConfetti(randomY = false) {
      const palette = [this._victoryColor || '#CCFF00', '#FFB800', '#FF462A', '#38BDF8', '#FFFFFF'];
      this.confetti.push({
        x: Math.random() * this.W,
        y: randomY ? Math.random() * this.H * 0.8 : -20,
        vx: (Math.random() - 0.5) * 65,
        vy: 55 + Math.random() * 110,
        w: 6 + Math.random() * 7,
        h: 10 + Math.random() * 10,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 7,
        tilt: Math.random() * Math.PI * 2,
        tiltSpd: 3 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }

    // =========================================================================
    // MAIN 60FPS RENDER LOOP
    // =========================================================================
    _loop() {
      requestAnimationFrame(() => this._loop());
      const now = performance.now();
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;

      const ctx = this.ctx;
      if (!ctx) return;

      const hasWork =
        this.stinger ||
        this.screenWipe ||
        this.finisher ||
        this.versusFx ||
        this.victoryMode ||
        this.sparks.length > 0 ||
        this.rings.length > 0 ||
        this.flares.length > 0 ||
        this.confetti.length > 0 ||
        this.fireworkShells.length > 0;

      ctx.clearRect(0, 0, this.W, this.H);
      if (!hasWork) return;

      if (this.victoryMode) this._drawVictoryBackdrop(ctx, dt, now);
      if (this.versusFx) this._drawVersusFx(ctx, dt);
      if (this.stinger) this._drawStinger(ctx, dt);
      if (this.screenWipe) this._drawScreenWipe(ctx, dt);
      if (this.finisher) this._drawFinisher(ctx, dt);
      this._drawRings(ctx, dt);
      this._drawFlares(ctx, dt);
      this._drawSparks(ctx, dt);
      this._drawConfetti(ctx, dt);
      this._drawFireworkShells(ctx, dt);
    }

    _drawStinger(ctx, dt) {
      const s = this.stinger;
      s.age += dt;
      if (s.age >= s.duration) {
        this.stinger = null;
        return;
      }

      const W = this.W, H = this.H;
      const t = s.age;

      // Phase timeline:
      // 0.00 -> 0.52s : Dual diagonal armored doors slam inward + lock!
      // 0.52 -> 1.48s : Dramatic hold with rotating geometric HUD emblem, scanning light rays & metallic text sheen!
      // 1.48 -> 2.15s : Diagonal laser slice + smooth doors parting outward revealing the globe!
      let closeP = 0;
      let openP = 0;
      if (t < 0.52) {
        closeP = easeOutExpo(t / 0.52);
      } else if (t < 1.48) {
        closeP = 1;
      } else {
        closeP = 1;
        openP = easeInOutQuart((t - 1.48) / 0.67);
      }

      // Impact sparks + lens flare the instant doors lock at 0.48s!
      if (t >= 0.46 && !s.burstFired) {
        s.burstFired = true;
        this.spawnBurst(W * 0.5, H * 0.5, s.sec, 65, 1.35);
        this.spawnBurst(W * 0.5, H * 0.5, s.accent, 40, 1.1);
        this.spawnFlare(W * 0.5, H * 0.5, s.sec, 1.0);
        this.rings.push({ x: W * 0.5, y: H * 0.5, r: 24, maxR: Math.min(W, H) * 0.52, color: s.sec, age: 0, dur: 0.95, sides: 6 });
      }
      if (t >= 1.46 && !s.sliceFired) {
        s.sliceFired = true;
        this.spawnFlare(W * 0.5, H * 0.5, s.accent, 0.75);
      }

      const skew = H * 0.22;
      const halfW = W * 0.5 + skew * 0.5;
      const slideIn = (1 - closeP) * (halfW + 120);
      const slideOut = openP * (halfW + 140);
      const offset = slideIn + slideOut;

      ctx.save();

      // LEFT ARMORED BROADCAST WING
      ctx.beginPath();
      ctx.moveTo(-skew - offset, 0);
      ctx.lineTo(W * 0.5 + skew * 0.5 - offset, 0);
      ctx.lineTo(W * 0.5 - skew * 0.5 - offset, H);
      ctx.lineTo(-skew - offset, H);
      ctx.closePath();
      const gradL = ctx.createLinearGradient(0, 0, W * 0.55, H);
      gradL.addColorStop(0, '#070b14');
      gradL.addColorStop(0.72, '#111a2d');
      gradL.addColorStop(1, '#1a2740');
      ctx.fillStyle = gradL;
      ctx.fill();
      ctx.strokeStyle = s.accent;
      ctx.lineWidth = 4;
      ctx.stroke();

      // RIGHT ARMORED BROADCAST WING
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + skew * 0.5 + offset, 0);
      ctx.lineTo(W + skew + offset, 0);
      ctx.lineTo(W + skew + offset, H);
      ctx.lineTo(W * 0.5 - skew * 0.5 + offset, H);
      ctx.closePath();
      const gradR = ctx.createLinearGradient(W, 0, W * 0.45, H);
      gradR.addColorStop(0, '#070b14');
      gradR.addColorStop(0.72, '#111a2d');
      gradR.addColorStop(1, '#192439');
      ctx.fillStyle = gradR;
      ctx.fill();
      ctx.strokeStyle = s.sec;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Subtle architectural speed stripes inside doors while closed
      const holdAlpha = Math.max(0, Math.min(1, (t - 0.28) / 0.22)) * Math.max(0, 1 - openP * 2.2);
      if (holdAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = holdAlpha;

        // Rotating Geometric Esport Compass Crest behind typography!
        const cx = W * 0.5, cy = H * 0.5;
        const rot = t * 0.7;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = s.sec;
        ctx.globalAlpha = holdAlpha * 0.25;
        ctx.lineWidth = 2;
        this._tracePolygon(ctx, 0, 0, Math.min(W, H) * 0.24, 6);
        ctx.stroke();

        ctx.rotate(-rot * 2.2);
        ctx.strokeStyle = s.accent;
        ctx.globalAlpha = holdAlpha * 0.35;
        ctx.setLineDash([18, 12]);
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(W, H) * 0.19, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Volumetric diagonal spotlight beams
        const beamGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, W * 0.42);
        beamGrad.addColorStop(0, s.isSpecial ? 'rgba(255, 184, 0, 0.22)' : 'rgba(255, 70, 42, 0.18)');
        beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, 0, W, H);

        // Kicker text
        const scalePop = t < 0.7 ? 1.14 - 0.14 * easeOutExpo((t - 0.3) / 0.4) : 1;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scalePop, scalePop);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = s.sec;
        ctx.fillText(s.kickerText.toUpperCase().split('').join(' '), 0, -64);

        // Massive Kinetic Esport Headline with Metallic Light Sweep!
        const fontSize = Math.max(54, Math.min(126, W * 0.088));
        ctx.font = `italic 900 ${fontSize}px "Barlow Condensed", Impact, sans-serif`;

        // Subtle chromatic offset echo on impact
        if (t > 0.45 && t < 0.85) {
          const ch = (1 - (t - 0.45) / 0.4) * 6;
          ctx.globalAlpha = holdAlpha * 0.55;
          ctx.fillStyle = s.accent;
          ctx.fillText(s.mainText.toUpperCase(), -ch, 4);
          ctx.fillStyle = '#38BDF8';
          ctx.fillText(s.mainText.toUpperCase(), ch, 4);
          ctx.globalAlpha = holdAlpha;
        }

        // Sheen gradient sweeping across the letters
        const sheenX = ((t - 0.4) / 1.1) * W * 0.8 - W * 0.4;
        const textGrad = ctx.createLinearGradient(sheenX - 110, -40, sheenX + 110, 40);
        textGrad.addColorStop(0, '#F5F7FA');
        textGrad.addColorStop(0.5, '#FFFFFF');
        textGrad.addColorStop(0.55, s.sec);
        textGrad.addColorStop(1, '#E2E8F4');
        ctx.fillStyle = textGrad;
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 30;
        ctx.fillText(s.mainText.toUpperCase(), 0, 4);
        ctx.shadowBlur = 0;

        // Sharp laser underline expanding symmetrically
        const lineW = Math.min(340, W * 0.38) * easeOutExpo(Math.max(0, (t - 0.42) / 0.45));
        ctx.fillStyle = s.accent;
        ctx.fillRect(-lineW * 0.5, fontSize * 0.52, lineW, 4);
        ctx.restore();
        ctx.restore();
      }

      // Bright diagonal laser seam glow while opening/closing
      if (closeP > 0.82 && openP < 0.35) {
        const seamAlpha = (1 - openP / 0.35) * 0.9;
        ctx.save();
        ctx.globalAlpha = seamAlpha;
        ctx.strokeStyle = '#FFFFFF';
        ctx.shadowColor = s.sec;
        ctx.shadowBlur = 24;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 + skew * 0.5, 0);
        ctx.lineTo(W * 0.5 - skew * 0.5, H);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    _drawScreenWipe(ctx, dt) {
      const w = this.screenWipe;
      w.age += dt;
      if (w.age >= w.duration) {
        this.screenWipe = null;
        return;
      }

      const W = this.W, H = this.H;
      const p = w.age / w.duration;

      if (p >= 0.42 && !w.midFired) {
        w.midFired = true;
        if (w.onMidpoint) w.onMidpoint();
        this.spawnFlare(W * 0.5, H * 0.5, w.color, 0.72);
        this.spawnBurst(W * 0.5, H * 0.5, w.color, 38, 1.0);
      }

      const skew = H * 0.28;
      // 3-layer championship broadcast sweep across full viewport!
      const drawBlade = (delay, widthRatio, fillStyle, strokeStyle) => {
        const lp = Math.max(0, Math.min(1, (p - delay) / (1 - delay * 1.4)));
        const eased = easeInOutQuart(lp);
        const bladeW = W * widthRatio;
        const startX = -bladeW - skew - 80;
        const endX = W + skew + 80;
        const x = startX + (endX - startX) * eased;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x + skew, 0);
        ctx.lineTo(x + bladeW + skew, 0);
        ctx.lineTo(x + bladeW, H);
        ctx.lineTo(x, H);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();
        if (strokeStyle) {
          ctx.strokeStyle = strokeStyle;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      };

      drawBlade(0.0, 1.35, '#FF2A3C', null);
      drawBlade(0.05, 1.38, '#080C15', w.color);
      drawBlade(0.11, 0.14, w.color, '#FFFFFF');

      // Broadcast crest & title stamp at peak coverage
      const txtAlpha = p > 0.22 && p < 0.74 ? Math.sin(((p - 0.22) / 0.52) * Math.PI) : 0;
      if (txtAlpha > 0.02) {
        const cx = W * 0.5, cy = H * 0.5;
        ctx.save();
        ctx.globalAlpha = txtAlpha;
        ctx.translate(cx, cy);

        // Diamond championship emblem behind text
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 2;
        this._tracePolygon(ctx, 0, 0, 74, 6);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = w.color;
        ctx.fillText(w.sub.split('').join(' '), 0, -40);

        ctx.font = 'italic 900 72px "Barlow Condensed", Impact, sans-serif';
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 24;
        ctx.fillText(w.label, 0, 6);
        ctx.restore();
      }
    }

    _drawVersusFx(ctx, dt) {
      const v = this.versusFx;
      v.age += dt;
      if (v.age >= v.duration) {
        this.versusFx = null;
        return;
      }
      const W = this.W, H = this.H, t = v.age;
      const fade = t < 0.4 ? t / 0.4 : t > v.duration - 0.5 ? (v.duration - t) / 0.5 : 1;

      if (t >= 0.42 && !v.slamFired) {
        v.slamFired = true;
        this.spawnBurst(W * 0.5, H * 0.5, v.leftColor, 50, 1.2);
        this.spawnBurst(W * 0.5, H * 0.5, v.rightColor, 50, 1.2);
        this.spawnFlare(W * 0.5, H * 0.5, '#FFFFFF', 1.25);
        this.rings.push({ x: W * 0.5, y: H * 0.5, r: 20, maxR: Math.min(W, H) * 0.55, color: '#FF462A', age: 0, dur: 1.15, sides: 6 });
      }

      // Rhythmic hex shockwave pulses on 3 - 2 - 1 beats!
      const beatTimes = [1.8, 2.5, 3.2];
      beatTimes.forEach((bt, idx) => {
        if (t >= bt && !v.beatsFired[idx]) {
          v.beatsFired[idx] = true;
          this.rings.push({
            x: W * 0.5,
            y: H * 0.78,
            r: 18,
            maxR: idx === 2 ? 260 : 170,
            color: idx === 2 ? '#CCFF00' : '#FFFFFF',
            age: 0,
            dur: 0.65,
            sides: 6
          });
          if (idx === 2) this.spawnBurst(W * 0.5, H * 0.78, '#CCFF00', 42, 0.9);
        }
      });

      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);

      // Dual ambient team-color side stage spotlights!
      const gL = ctx.createRadialGradient(W * 0.16, H * 0.5, 10, W * 0.16, H * 0.5, W * 0.45);
      gL.addColorStop(0, this._hexToRgba(v.leftColor, 0.22));
      gL.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gL;
      ctx.fillRect(0, 0, W, H);

      const gR = ctx.createRadialGradient(W * 0.84, H * 0.5, 10, W * 0.84, H * 0.5, W * 0.45);
      gR.addColorStop(0, this._hexToRgba(v.rightColor, 0.22));
      gR.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gR;
      ctx.fillRect(0, 0, W, H);

      // Animated electric plasma rift down the center!
      ctx.save();
      ctx.strokeStyle = '#FF462A';
      ctx.shadowColor = '#FF462A';
      ctx.shadowBlur = 22;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const segs = 18;
      for (let i = 0; i <= segs; i++) {
        const py = (i / segs) * H;
        const jitter = i === 0 || i === segs ? 0 : Math.sin(t * 14 + i * 2.1) * 14 + Math.cos(t * 9 - i * 3.4) * 8;
        const px = W * 0.5 + (0.5 - i / segs) * (H * 0.16) + jitter;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      // Gentle rising glowing stage embers
      if (Math.random() < 0.55) {
        const side = Math.random() < 0.5;
        this.sparks.push({
          x: side ? Math.random() * W * 0.45 : W * 0.55 + Math.random() * W * 0.45,
          y: H + 8,
          vx: (Math.random() - 0.5) * 40,
          vy: -(90 + Math.random() * 160),
          size: 1.5 + Math.random() * 2.5,
          len: 6,
          color: side ? v.leftColor : v.rightColor,
          age: 0,
          dur: 1.5 + Math.random() * 1.1,
          drag: 0.99,
          gravity: -15,
          shard: false
        });
      }

      ctx.restore();
    }

    _drawFinisher(ctx, dt) {
      const f = this.finisher;
      f.age += dt;
      if (f.age >= f.duration) {
        this.finisher = null;
        return;
      }

      const W = this.W, H = this.H, t = f.age;
      const cx = W * 0.5, cy = H * 0.25;
      const inP = Math.min(1, t / 0.42);
      const outP = t > f.duration - 0.55 ? (t - (f.duration - 0.55)) / 0.55 : 0;
      const alpha = easeOutExpo(inP) * (1 - easeInOutQuart(outP));
      const wingSpread = easeOutExpo(inP) * Math.min(340, W * 0.34);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);

      // Symmetrical Esport Winged Crest Banner (VALORANT Finisher vibe!)
      ctx.save();
      ctx.translate(cx, cy);

      // Dark translucent beveled banner backplate
      ctx.beginPath();
      ctx.moveTo(-wingSpread - 36, 0);
      ctx.lineTo(-wingSpread + 12, -46);
      ctx.lineTo(wingSpread - 12, -46);
      ctx.lineTo(wingSpread + 36, 0);
      ctx.lineTo(wingSpread - 12, 46);
      ctx.lineTo(-wingSpread + 12, 46);
      ctx.closePath();
      const bg = ctx.createLinearGradient(-wingSpread, 0, wingSpread, 0);
      bg.addColorStop(0, 'rgba(8, 13, 22, 0.1)');
      bg.addColorStop(0.22, 'rgba(9, 14, 24, 0.92)');
      bg.addColorStop(0.78, 'rgba(9, 14, 24, 0.92)');
      bg.addColorStop(1, 'rgba(8, 13, 22, 0.1)');
      ctx.fillStyle = bg;
      ctx.fill();

      // Top & bottom glowing energy rails
      ctx.strokeStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-wingSpread + 8, -46);
      ctx.lineTo(wingSpread - 8, -46);
      ctx.moveTo(-wingSpread + 8, 46);
      ctx.lineTo(wingSpread - 8, 46);
      ctx.stroke();

      // Outer chevron blades on both sides
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(dir * (wingSpread + 12), -32);
        ctx.lineTo(dir * (wingSpread + 44), 0);
        ctx.lineTo(dir * (wingSpread + 12), 32);
        ctx.strokeStyle = f.color;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(dir * (wingSpread + 28), -20);
        ctx.lineTo(dir * (wingSpread + 56), 0);
        ctx.lineTo(dir * (wingSpread + 28), 20);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      // Rotating geometric crest diamond behind title
      ctx.save();
      ctx.rotate(t * 0.55);
      ctx.strokeStyle = f.color;
      ctx.globalAlpha = alpha * 0.25;
      ctx.lineWidth = 2;
      this._tracePolygon(ctx, 0, 0, 62, f.style === 'ko' ? 4 : 6);
      ctx.stroke();
      ctx.restore();

      // Bold Italic Esport Title + Metallic Sheen
      const pop = easeOutBack(Math.min(1, t / 0.38));
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'italic 900 54px "Barlow Condensed", Impact, sans-serif';
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 22;
      ctx.fillText(f.title.toUpperCase(), 0, -8);
      ctx.shadowBlur = 0;

      if (f.sub) {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.fillStyle = '#F5F7FA';
        ctx.fillText(f.sub.toUpperCase(), 0, 28);
      }

      ctx.restore();
      ctx.restore();
    }

    _drawVictoryBackdrop(ctx, dt, now) {
      this._victoryTimer += dt;
      // Launch periodic celebratory fireworks!
      if (this._victoryTimer > 1.05) {
        this._victoryTimer = 0;
        const colors = [this._victoryColor || '#CCFF00', '#FFB800', '#FF462A', '#38BDF8'];
        const c = colors[Math.floor(Math.random() * colors.length)];
        this._launchFirework(this.W * (0.12 + Math.random() * 0.76), this.H * (0.12 + Math.random() * 0.35), c);
      }
      if (this.confetti.length < 110 && Math.random() < 0.6) {
        this._spawnConfetti(false);
      }

      // Volumetric sweeping championship stadium spotlights from bottom corners!
      const t = now * 0.0007;
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const ox = this.W * (i === 0 ? 0.1 : i === 1 ? 0.5 : 0.9);
        const oy = this.H + 40;
        const ang = -Math.PI * 0.5 + Math.sin(t + i * 2.1) * 0.42;
        const len = Math.max(this.W, this.H) * 1.25;
        const spread = 0.14;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(ang - spread) * len, oy + Math.sin(ang - spread) * len);
        ctx.lineTo(ox + Math.cos(ang + spread) * len, oy + Math.sin(ang + spread) * len);
        ctx.closePath();
        const g = ctx.createLinearGradient(ox, oy, ox + Math.cos(ang) * len, oy + Math.sin(ang) * len);
        g.addColorStop(0, this._hexToRgba(i === 1 ? '#CCFF00' : '#FFB800', 0.14));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.restore();
    }

    _drawRings(ctx, dt) {
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.age += dt;
        if (r.age < 0) continue;
        const p = r.age / r.dur;
        if (p >= 1) {
          this.rings.splice(i, 1);
          continue;
        }
        const e = easeOutExpo(p);
        const rad = r.r + (r.maxR - r.r) * e;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.shadowColor = r.color;
        ctx.shadowBlur = 16;
        ctx.lineWidth = Math.max(1, (1 - p) * 5);
        if (r.sides >= 3) {
          ctx.translate(r.x, r.y);
          ctx.rotate(e * 0.45);
          this._tracePolygon(ctx, 0, 0, rad, r.sides);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawFlares(ctx, dt) {
      for (let i = this.flares.length - 1; i >= 0; i--) {
        const fl = this.flares[i];
        fl.age += dt;
        const p = fl.age / fl.dur;
        if (p >= 1) {
          this.flares.splice(i, 1);
          continue;
        }
        const a = Math.sin(p * Math.PI);
        const w = this.W * (0.55 + easeOutExpo(p) * 0.55);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.92;
        const grad = ctx.createLinearGradient(fl.x - w * 0.5, fl.y, fl.x + w * 0.5, fl.y);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.42, this._hexToRgba(fl.color, 0.55));
        grad.addColorStop(0.5, '#FFFFFF');
        grad.addColorStop(0.58, this._hexToRgba(fl.color, 0.55));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(fl.x - w * 0.5, fl.y - 3, w, 6);

        const core = ctx.createRadialGradient(fl.x, fl.y, 1, fl.x, fl.y, 120 * a + 20);
        core.addColorStop(0, '#FFFFFF');
        core.addColorStop(0.35, this._hexToRgba(fl.color, 0.6));
        core.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = core;
        ctx.beginPath();
        ctx.arc(fl.x, fl.y, 140, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    _drawSparks(ctx, dt) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.age += dt;
        const p = sp.age / sp.dur;
        if (p >= 1) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += sp.gravity * dt;
        sp.vx *= sp.drag;
        sp.vy *= sp.drag;

        const alpha = 1 - p * p;
        ctx.globalAlpha = alpha;
        const ang = Math.atan2(sp.vy, sp.vx);
        if (sp.shard) {
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(ang);
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.moveTo(sp.len * 0.5, 0);
          ctx.lineTo(0, sp.size * 0.5);
          ctx.lineTo(-sp.len * 0.5, 0);
          ctx.lineTo(0, -sp.size * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else {
          ctx.strokeStyle = sp.color;
          ctx.lineWidth = sp.size;
          ctx.beginPath();
          ctx.moveTo(sp.x, sp.y);
          ctx.lineTo(sp.x - Math.cos(ang) * sp.len, sp.y - Math.sin(ang) * sp.len);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawFireworkShells(ctx, dt) {
      for (let i = this.fireworkShells.length - 1; i >= 0; i--) {
        const sh = this.fireworkShells[i];
        sh.age += dt;
        const p = Math.min(1, sh.age / sh.dur);
        const e = easeOutExpo(p);
        const x = sh.x + (sh.tx - sh.x) * e;
        const y = sh.y + (sh.ty - sh.y) * e;
        ctx.save();
        ctx.fillStyle = '#FFFFFF';
        ctx.shadowColor = sh.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (p >= 1) {
          this.spawnBurst(sh.tx, sh.ty, sh.color, 55, 1.05);
          this.spawnFlare(sh.tx, sh.ty, sh.color, 0.55);
          this.fireworkShells.splice(i, 1);
        }
      }
    }

    _drawConfetti(ctx, dt) {
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const c = this.confetti[i];
        c.x += c.vx * dt + Math.sin(c.tilt) * 28 * dt;
        c.y += c.vy * dt;
        c.rot += c.rotSpd * dt;
        c.tilt += c.tiltSpd * dt;
        if (c.y > this.H + 30) {
          if (this.victoryMode) {
            c.y = -20;
            c.x = Math.random() * this.W;
          } else {
            this.confetti.splice(i, 1);
            continue;
          }
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.cos(c.tilt));
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }
    }

    _tracePolygon(ctx, cx, cy, r, sides) {
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }

    _hexToRgba(hex, alpha) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#CCFF00');
      if (!m) return `rgba(204,255,0,${alpha})`;
      return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${alpha})`;
    }
  }

  global.TBVFX = { EsportVFX };
})(typeof window !== 'undefined' ? window : globalThis);
