// ============================================================================
// TERRA BREAKER 3D v7.4 — Cinema Broadcast Esport Motion Engine (GSAP 3)
// Unhurried, liquid-smooth 60-144fps broadcast choreography inspired by
// LoL Worlds, VALORANT Champions & BLAST Premier:
//  - Silky power3.inOut / expo.out curves (zero rushed snaps!)
//  - 3-blade iridescent Sapphire/Aurora/Liquid-Gold sweep + 10 floating motes
//  - Counter-rotating SVG orbital telemetry rings + crest stroke draw + pulse halo
//  - Cinema 4.4s VERSUS matchup + 3.1s drawn-star callout + silky UI & Podium
// ============================================================================
(function (global) {
  'use strict';

  function hasGSAP() {
    return typeof global.gsap !== 'undefined' && typeof global.gsap.timeline === 'function';
  }

  class EsportMotion {
    constructor() {
      this._sweepTl = null;
      this._pendingMidpoint = null;
      this._versusTl = null;
      this._impactTl = null;
      this._fallbackTimers = [];

      if (hasGSAP()) {
        global.gsap.config({ force3D: true, nullTargetWarn: false });
      }
    }

    cancelMatchOverlays() {
      if (this._versusTl) { this._versusTl.kill(); this._versusTl = null; }
      if (this._impactTl) { this._impactTl.kill(); this._impactTl = null; }
      while (this._fallbackTimers.length) clearTimeout(this._fallbackTimers.pop());
      document.getElementById('es-versus')?.classList.add('hidden');
      document.getElementById('es-impact')?.classList.add('hidden');
    }

    // ========================================================================
    // 1. MASTER CINEMA BROADCAST DIAGONAL STINGER SWEEP (Left -> Right Silk!)
    // ========================================================================
    playStingerSweep({
      title = 'TERRA BREAKER',
      kicker = '',
      variant = 'brand',
      holdSec = 0.34,
      onMidpoint = null,
      onComplete = null
    } = {}) {
      const root = document.getElementById('es-stinger-wipe');
      if (!root || !hasGSAP()) {
        if (onMidpoint) onMidpoint();
        if (onComplete) onComplete();
        return;
      }

      if (this._sweepTl) {
        if (this._pendingMidpoint) {
          const fn = this._pendingMidpoint;
          this._pendingMidpoint = null;
          fn();
        }
        this._sweepTl.kill();
        this._sweepTl = null;
      }

      const gsap = global.gsap;
      const b1 = root.querySelector('.sw-blade-1');
      const b2 = root.querySelector('.sw-blade-2');
      const b3 = root.querySelector('.sw-blade-3');
      const aura = root.querySelector('.sw-aura');
      const streaks = root.querySelectorAll('.sw-streak');
      const motes = root.querySelectorAll('.sw-mote');
      const sheen = root.querySelector('.sw-sheen');
      const frame = root.querySelector('.sw-frame');
      const stamp = root.querySelector('.sw-stamp');
      const ghost = document.getElementById('sw-ghost');
      const rings = root.querySelector('.sw-rings');
      const ringOuter = root.querySelector('.sw-ring-outer');
      const ringInner = root.querySelector('.sw-ring-inner');
      const pulseRing = root.querySelector('.sw-pulse-ring');
      const crestWrap = root.querySelector('.sw-crest-wrap');
      const drawPaths = root.querySelectorAll('.sw-draw');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barEl = root.querySelector('.sw-bar');
      const barFlare = root.querySelector('.sw-bar-flare');

      root.dataset.variant = variant;
      if (titleEl) titleEl.textContent = title;
      if (ghost) ghost.textContent = title;
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.parentElement?.classList.toggle('hidden', !kicker);
      }

      root.classList.remove('hidden');

      // Initial states — identical 150vw width + -16deg slant on all 3 blades
      gsap.set([b1, b2, b3], { xPercent: -108, skewX: -16 });
      gsap.set(aura, { scale: 0.78, opacity: 0, skewX: 16 });
      gsap.set(sheen, { xPercent: -155 });
      gsap.set(frame, { scale: 0.94, opacity: 0 });
      gsap.set(stamp, { x: -26, opacity: 1, scale: 1 });
      gsap.set(ghost, { xPercent: -50, yPercent: -50, x: -42, opacity: 0 });
      gsap.set(rings, { scale: 0.72, opacity: 0 });
      gsap.set(ringOuter, { rotation: -26 });
      gsap.set(ringInner, { rotation: 34 });
      gsap.set(pulseRing, { scale: 0.45, opacity: 0 });
      gsap.set(crestWrap, { scale: 0.80, opacity: 0, y: 12 });
      gsap.set(kickerEl, { yPercent: 120, opacity: 0 });
      gsap.set(titleEl, { yPercent: 112, opacity: 0 });
      gsap.set(barEl, { scaleX: 0, opacity: 1 });
      gsap.set(barFlare, { xPercent: -140, opacity: 0 });

      streaks.forEach((st, i) => {
        gsap.set(st, { x: `${-55 - i * 12}vw`, opacity: 0 });
      });
      motes.forEach((m, i) => {
        const startVw = 8 + ((i * 19) % 58);
        gsap.set(m, { x: `${startVw}vw`, y: ((i % 3) - 1) * 14, scale: 0.45 + (i % 4) * 0.22, opacity: 0, rotation: 45 });
      });
      drawPaths.forEach((p) => {
        const len = p.getTotalLength ? p.getTotalLength() : 200;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      let midFired = false;
      const fireMid = () => {
        if (midFired) return;
        midFired = true;
        this._pendingMidpoint = null;
        if (onMidpoint) onMidpoint();
      };
      this._pendingMidpoint = fireMid;

      // Graceful silky timing geometry (power3.inOut glides smoothly across center!)
      const exitStart = 0.92 + holdSec;

      const tl = gsap.timeline({
        onComplete: () => {
          fireMid();
          root.classList.add('hidden');
          this._sweepTl = null;
          if (onComplete) onComplete();
        }
      });

      // PHASE 1: Majestic silky 3-blade iridescent unfurl (0.00 -> 0.94s, 105ms stagger!)
      tl.to(b1, { xPercent: 0, duration: 0.74, ease: 'power3.inOut' }, 0.0)
        .to(b2, { xPercent: 0, duration: 0.76, ease: 'power3.inOut' }, 0.105)
        .to(b3, { xPercent: 0, duration: 0.78, ease: 'power3.inOut' }, 0.21)
        // Soft volumetric radial aura blooms inside velvet body
        .to(aura, { scale: 1.08, opacity: 1, duration: 0.92, ease: 'power2.out' }, 0.34)
        // Viewfinder corner frame breathes into place
        .to(frame, { scale: 1, opacity: 1, duration: 0.64, ease: 'power2.out' }, 0.42)
        // 4 Parallax light-streaks sweep edge-to-edge smoothly
        .to(streaks, { x: '165vw', duration: 1.38, stagger: 0.09, ease: 'power2.inOut' }, 0.30)
        .to(streaks, { opacity: 0.56, duration: 0.36, stagger: 0.09, ease: 'power1.out' }, 0.30)
        .to(streaks, { opacity: 0, duration: 0.44, stagger: 0.09, ease: 'power1.in' }, 1.05 + holdSec * 0.4)
        // Wide diagonal specular glass reflection glides lazily across blade 3
        .to(sheen, { xPercent: 285, duration: 1.28, ease: 'power2.inOut' }, 0.38);

      // 10 Luminous Diamond Light-Motes drift & twinkle gently across the velvet canvas!
      motes.forEach((m, i) => {
        const driftStart = 0.36 + (i % 5) * 0.07;
        const driftDur = 0.92 + holdSec + (i % 3) * 0.16;
        tl.to(m, { x: `+=${24 + (i % 4) * 9}vw`, y: `+=${(i % 2 === 0 ? -1 : 1) * 18}`, rotation: 135, duration: driftDur, ease: 'sine.inOut' }, driftStart)
          .to(m, { opacity: 0.78, duration: 0.38, ease: 'power1.out' }, driftStart)
          .to(m, { opacity: 0, duration: 0.42, ease: 'power1.in' }, exitStart - 0.18);
      });

      // Counter-rotating Dual SVG Orbital Telemetry Rings + Ghost Watermark Parallax
      tl.to(rings, { scale: 1, opacity: 1, duration: 0.76, ease: 'expo.out' }, 0.38)
        .to(ringOuter, { rotation: 24, duration: 0.96 + holdSec, ease: 'none' }, 0.38)
        .to(ringInner, { rotation: -26, duration: 0.96 + holdSec, ease: 'none' }, 0.38)
        .to(ghost, { x: 38, opacity: 0.065, duration: 0.92 + holdSec, ease: 'power1.out' }, 0.42);

      // Center Luxury Orbital Globe Crest draws live + Radial Ignition Shock-Ring + Silk Typography!
      tl.to(crestWrap, { scale: 1, opacity: 1, y: 0, duration: 0.68, ease: 'expo.out' }, 0.38)
        .to(drawPaths, { strokeDashoffset: 0, duration: 0.76, stagger: 0.04, ease: 'power2.out' }, 0.38)
        // Delicate luminous shock-ring blooms outward right as crest finishes drawing!
        .fromTo(
          pulseRing,
          { scale: 0.48, opacity: 0.82 },
          { scale: 2.55, opacity: 0, duration: 0.88, ease: 'power2.out' },
          0.66
        )
        .to(kickerEl, { yPercent: 0, opacity: 1, duration: 0.58, ease: 'expo.out' }, 0.44)
        .to(titleEl, { yPercent: 0, opacity: 1, duration: 0.66, ease: 'expo.out' }, 0.49)
        .to(barEl, { scaleX: 1, duration: 0.64, ease: 'power3.out' }, 0.54)
        .fromTo(barFlare, { xPercent: -140, opacity: 0.95 }, { xPercent: 420, opacity: 0, duration: 0.78, ease: 'power2.inOut' }, 0.68)
        // Subtle luxurious forward cinema drift during showcase hold
        .to(stamp, { x: 16, duration: 0.58 + holdSec, ease: 'none' }, 0.40);

      // EXACT FULL-COVER CUT FRAME (0.72s — seamlessly switches screen / globe / reveal!)
      tl.call(fireMid, null, 0.72);

      // PHASE 2: Silky graceful mirrored Left -> Right exit cascade!
      tl.to(crestWrap, { scale: 1.08, opacity: 0, y: -10, duration: 0.38, ease: 'power2.in' }, exitStart - 0.14)
        .to(rings, { scale: 1.18, opacity: 0, duration: 0.42, ease: 'power2.in' }, exitStart - 0.14)
        .to(ghost, { opacity: 0, duration: 0.34, ease: 'power2.in' }, exitStart - 0.16)
        .to(frame, { scale: 1.04, opacity: 0, duration: 0.34, ease: 'power2.in' }, exitStart - 0.12)
        .to(kickerEl, { yPercent: -120, opacity: 0, duration: 0.34, ease: 'power2.in' }, exitStart - 0.14)
        .to(titleEl, { yPercent: -112, opacity: 0, duration: 0.36, ease: 'power2.in' }, exitStart - 0.12)
        .to(barEl, { scaleX: 0, opacity: 0, duration: 0.34, ease: 'power2.in' }, exitStart - 0.14)
        .to(stamp, { x: 52, duration: 0.42, ease: 'power2.in' }, exitStart - 0.14)
        .to(aura, { opacity: 0, duration: 0.44, ease: 'power2.in' }, exitStart - 0.06)
        .to(b3, { xPercent: 108, duration: 0.74, ease: 'power3.inOut' }, exitStart)
        .to(b2, { xPercent: 108, duration: 0.74, ease: 'power3.inOut' }, exitStart + 0.105)
        .to(b1, { xPercent: 108, duration: 0.72, ease: 'power3.inOut' }, exitStart + 0.21);

      this._sweepTl = tl;
    }

    // 1. Silky Broadcast Screen Transition Wipe (~1.92s)
    playScreenWipe(onMidpoint, label = 'TERRA BREAKER') {
      this.playStingerSweep({
        title: label,
        kicker: 'ARÈNE MONDIALE 3D',
        variant: 'brand',
        holdSec: 0.18,
        onMidpoint
      });
    }

    // 2. Round Start Cinema Stinger Sweep (~2.28s — synced with full round clock!)
    playRoundStinger(mainText, kickerText, isSpecial = false, onMidpoint = null) {
      this.playStingerSweep({
        title: mainText,
        kicker: kickerText || '',
        variant: isSpecial ? 'special' : 'round',
        holdSec: 0.48,
        onMidpoint
      });
    }

    // 3. Twitch Replay / Reveal Cut Stinger (~2.02s — aurora teal-cyan unveils glowing country!)
    playReplayStinger(onMidpoint = null, onComplete = null) {
      this.playStingerSweep({
        title: 'RÉVÉLATION',
        kicker: 'REDIFFUSION • ANALYSE D\'IMPACT',
        variant: 'replay',
        holdSec: 0.24,
        onMidpoint,
        onComplete
      });
    }

    // ========================================================================
    // 4. CINEMA TRANSPARENT MATCHUP INTRO (4.40s — Live 3D Earth stays visible!)
    // ========================================================================
    playVersusIntro({ players, modeTitle, onDone }) {
      const root = document.getElementById('es-versus');
      if (!root) {
        if (onDone) onDone();
        return;
      }

      if (this._versusTl) {
        this._versusTl.kill();
        this._versusTl = null;
      }

      const modeEl = document.getElementById('esv-mode');
      const cdEl = document.getElementById('esv-cd');
      if (modeEl) modeEl.textContent = modeTitle || 'ARÈNE MONDIALE';
      if (cdEl) cdEl.textContent = '';

      root.classList.remove('hidden');

      if (!hasGSAP()) {
        this._fallbackTimers.push(
          setTimeout(() => {
            root.classList.add('hidden');
            if (onDone) onDone();
          }, 4200)
        );
        return;
      }

      const gsap = global.gsap;
      const scrim = root.querySelector('.esv-scrim');
      const horizon = root.querySelector('.esv-horizon');
      const barTop = root.querySelector('.esv-letterbox-top');
      const barBot = root.querySelector('.esv-letterbox-bot');
      const head = root.querySelector('.esv-head');
      const headRule = root.querySelector('.esv-head-rule');
      const plates = root.querySelectorAll('.esv-plate');
      const plateSheens = root.querySelectorAll('.esv-plate-sheen');
      const vsMarks = root.querySelectorAll('.esv-vs');
      const vsDiamonds = root.querySelectorAll('.esv-vs-diamond');
      const vsPulses = root.querySelectorAll('.esv-vs-pulse');
      const cdRing = root.querySelector('.esv-cd-ring');

      gsap.set(scrim, { opacity: 0 });
      gsap.set(horizon, { scaleX: 0, opacity: 0.8 });
      gsap.set(barTop, { yPercent: -100 });
      gsap.set(barBot, { yPercent: 100 });
      gsap.set(head, { y: -22, opacity: 0 });
      gsap.set(headRule, { scaleX: 0 });
      gsap.set(vsMarks, { scale: 1.5, opacity: 0 });
      gsap.set(vsDiamonds, { scale: 0.4, rotation: 0, opacity: 0 });
      gsap.set(vsPulses, { scale: 0.6, rotation: 45, opacity: 0 });
      gsap.set(cdEl, { scale: 1.45, opacity: 0 });
      gsap.set(cdRing, { scale: 0.5, opacity: 0 });
      gsap.set(plateSheens, { xPercent: -150, skewX: -18 });

      plates.forEach((p, idx) => {
        gsap.set(p, { x: idx % 2 === 0 ? -64 : 64, opacity: 0 });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._versusTl = null;
          if (onDone) onDone();
        }
      });

      // Unhurried cinema reveal over the live spinning 3D Earth
      tl.to(scrim, { opacity: 1, duration: 0.62, ease: 'power2.out' }, 0)
        .to(barTop, { yPercent: 0, duration: 0.66, ease: 'expo.out' }, 0)
        .to(barBot, { yPercent: 0, duration: 0.66, ease: 'expo.out' }, 0)
        .to(horizon, { scaleX: 1, duration: 0.85, ease: 'power3.out' }, 0.16)
        .to(horizon, { opacity: 0.25, duration: 0.6, ease: 'power1.out' }, 0.9)
        .to(head, { y: 0, opacity: 1, duration: 0.64, ease: 'expo.out' }, 0.20)
        .to(headRule, { scaleX: 1, duration: 0.68, ease: 'power3.out' }, 0.34)
        .to(plates, { x: 0, opacity: 1, duration: 0.78, stagger: 0.14, ease: 'expo.out' }, 0.28)
        .to(plateSheens, { xPercent: 340, duration: 0.95, stagger: 0.18, ease: 'power2.inOut' }, 0.68);

      if (vsMarks.length > 0) {
        tl.to(vsDiamonds, { scale: 1, rotation: 45, opacity: 1, duration: 0.68, ease: 'expo.out' }, 0.44)
          .to(vsMarks, { scale: 1, opacity: 1, duration: 0.60, ease: 'expo.out' }, 0.50)
          .fromTo(vsPulses, { scale: 0.8, opacity: 0.88 }, { scale: 2.3, opacity: 0, duration: 0.95, ease: 'power2.out' }, 0.58);
      }

      // Dramatic, unhurried 0.85s-per-beat 3 - 2 - 1 countdown with circular pulse ring!
      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(cdEl, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.32, ease: 'expo.out' }, atSec)
          .fromTo(cdRing, { scale: 0.55, opacity: 0.85 }, { scale: 1.85, opacity: 0, duration: 0.72, ease: 'power2.out' }, atSec)
          .to(cdEl, { scale: 0.88, opacity: 0, duration: 0.28, ease: 'power2.in' }, atSec + 0.50);
      };
      addCount(3, 1.48);
      addCount(2, 2.33);
      addCount(1, 3.18);

      // Graceful silky exit (3.92 -> 4.42s)
      tl.to([head, plates, vsMarks, vsDiamonds], { opacity: 0, y: -14, duration: 0.38, ease: 'power2.in' }, 3.90)
        .to(horizon, { scaleX: 0, opacity: 0, duration: 0.38, ease: 'power2.in' }, 3.92)
        .to(barTop, { yPercent: -100, duration: 0.48, ease: 'power3.inOut' }, 3.94)
        .to(barBot, { yPercent: 100, duration: 0.48, ease: 'power3.inOut' }, 3.94)
        .to(scrim, { opacity: 0, duration: 0.48, ease: 'power2.in' }, 3.94);

      this._versusTl = tl;
    }

    // ========================================================================
    // 5. CINEMA TOP CALLOUT BAR (3.10s — drawn SVG star + dual shimmer!)
    // ========================================================================
    playImpactBanner(title, sub, colorHex = '#38BDF8') {
      const root = document.getElementById('es-impact');
      if (!root) return;

      if (this._impactTl) {
        this._impactTl.kill();
        this._impactTl = null;
      }

      const tEl = document.getElementById('esi-title');
      const sEl = document.getElementById('esi-sub');
      if (tEl) tEl.textContent = title || '';
      if (sEl) sEl.textContent = sub || '';
      root.style.setProperty('--imp-color', colorHex || '#38BDF8');
      root.classList.remove('hidden');

      if (!hasGSAP()) {
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 2800));
        return;
      }

      const gsap = global.gsap;
      const bar = root.querySelector('.esi-bar');
      const topGlow = root.querySelector('.esi-top-glow');
      const botGlow = root.querySelector('.esi-bottom-glow');
      const accent = root.querySelector('.esi-accent');
      const sheen = root.querySelector('.esi-sheen');
      const star = root.querySelector('.esi-star');
      const starPaths = root.querySelectorAll('.esi-star-draw');

      gsap.set(bar, { y: -24, opacity: 0, scale: 0.94 });
      gsap.set([topGlow, botGlow], { scaleX: 0, opacity: 0.9 });
      gsap.set(accent, { scaleY: 0 });
      gsap.set(sheen, { xPercent: -140, skewX: -18 });
      gsap.set(star, { scale: 0.7, rotation: -35, opacity: 0 });
      starPaths.forEach((p) => {
        const len = p.getTotalLength ? p.getTotalLength() : 120;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._impactTl = null;
        }
      });

      tl.to(bar, { y: 0, opacity: 1, scale: 1, duration: 0.62, ease: 'expo.out' }, 0)
        .to(accent, { scaleY: 1, duration: 0.56, ease: 'expo.out' }, 0.08)
        .to([topGlow, botGlow], { scaleX: 1, duration: 0.68, ease: 'power3.out' }, 0.14)
        .to(star, { scale: 1, rotation: 0, opacity: 1, duration: 0.62, ease: 'expo.out' }, 0.12)
        .to(starPaths, { strokeDashoffset: 0, duration: 0.64, stagger: 0.08, ease: 'power2.out' }, 0.14)
        .to(sheen, { xPercent: 320, duration: 1.05, ease: 'power2.inOut' }, 0.28)
        .fromTo(sheen, { xPercent: -140 }, { xPercent: 320, duration: 1.0, ease: 'power2.inOut' }, 1.48)
        .to([topGlow, botGlow], { scaleX: 0, opacity: 0, duration: 0.42, ease: 'power2.in' }, 2.58)
        .to(bar, { y: -16, opacity: 0, scale: 0.96, duration: 0.48, ease: 'power2.in' }, 2.62);

      this._impactTl = tl;
    }

    // ========================================================================
    // 6. SILKY UI PANEL, REVEAL, PODIUM, TOAST & SCORE ROLLUP ANIMATIONS
    // ========================================================================
    animatePanelIn(containerEl) {
      if (!containerEl || !hasGSAP()) return;
      const gsap = global.gsap;
      const beam = containerEl.querySelector('.go-top-beam');
      if (beam) {
        gsap.fromTo(beam, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.9, ease: 'power3.out' });
      }
      const items = containerEl.querySelectorAll('.anim-stagger');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.62, stagger: 0.085, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          containerEl,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.56, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateRevealCard(panelEl) {
      if (!panelEl || !hasGSAP()) return;
      const gsap = global.gsap;
      gsap.fromTo(
        panelEl,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.64, ease: 'expo.out', clearProps: 'transform,opacity' }
      );
      const rows = panelEl.querySelectorAll('.reveal-row');
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.52, stagger: 0.11, delay: 0.16, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateModalIn(cardEl) {
      if (!cardEl || !hasGSAP()) return;
      global.gsap.fromTo(
        cardEl,
        { scale: 0.94, y: 16, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.46, ease: 'expo.out', clearProps: 'transform,opacity' }
      );
    }

    animateFloatingPop(el, fromX = 28) {
      if (!el || !hasGSAP()) return;
      global.gsap.fromTo(
        el,
        { x: fromX, opacity: 0, scale: 0.96 },
        { x: 0, opacity: 1, scale: 1, duration: 0.48, ease: 'expo.out', clearProps: 'transform' }
      );
    }

    animateNumberRoll(el, targetVal, prefix = '+') {
      if (!el) return;
      if (!targetVal || targetVal <= 0) {
        el.textContent = `${prefix}0`;
        return;
      }
      if (!hasGSAP()) {
        el.textContent = `${prefix}${Math.round(targetVal).toLocaleString('fr-FR')}`;
        return;
      }
      const obj = { v: 0 };
      global.gsap.to(obj, {
        v: targetVal,
        duration: 1.25,
        delay: 0.22,
        ease: 'power2.out',
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(obj.v).toLocaleString('fr-FR')}`;
        }
      });
    }
  }

  global.TBMotion = { EsportMotion };
})(typeof window !== 'undefined' ? window : globalThis);
