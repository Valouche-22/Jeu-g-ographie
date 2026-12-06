// ============================================================================
// TERRA BREAKER 3D v8.0 — Pure Liquid-Silk Broadcast Motion Engine (GSAP 3)
// Zero AI-clutter text, zero bulky center logos, zero harsh speed spikes.
// Pure iridescent 3-blade silk stinger sweeps + ultra-smooth GSAP curves.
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
    // 1. PURE LIQUID-SILK 3-BLADE BROADCAST STINGER SWEEP (Left -> Right)
    // Pure motion & typography — ZERO bulky logos, ZERO useless filler text!
    // ========================================================================
    playStingerSweep({
      title = '',
      kicker = '',
      variant = 'brand',
      holdSec = 0.28,
      onMidpoint = null,
      onComplete = null
    } = {}) {
      const root = document.getElementById('es-stinger-wipe');
      if (!root || !hasGSAP()) {
        if (onMidpoint) onMidpoint();
        if (onComplete) onComplete();
        return;
      }

      if (this._holdLoopTl) {
        this._holdLoopTl.kill();
        this._holdLoopTl = null;
      }
      this._loaderRunId = (this._loaderRunId || 0) + 1;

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
      const stamp = root.querySelector('.sw-stamp');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barWrap = root.querySelector('.sw-bar-wrap');
      const barEl = root.querySelector('.sw-bar');
      const barFlare = root.querySelector('.sw-bar-flare');

      const hasText = Boolean(title || kicker);
      root.dataset.variant = variant;
      if (titleEl) {
        titleEl.textContent = title;
        titleEl.parentElement?.classList.toggle('hidden', !title);
      }
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.parentElement?.classList.toggle('hidden', !kicker);
      }
      if (barWrap) barWrap.classList.toggle('hidden', !hasText);

      root.classList.remove('hidden');

      // Identical 150vw width + -16deg slant on all 3 blades -> mathematically seamless silk glide
      gsap.set([b1, b2, b3], { xPercent: -108, skewX: -16 });
      gsap.set(aura, { scale: 0.80, opacity: 0, skewX: 16 });
      gsap.set(sheen, { xPercent: -155 });
      gsap.set(stamp, { x: -24, opacity: 1 });
      gsap.set(kickerEl, { yPercent: 120, opacity: 0 });
      gsap.set(titleEl, { yPercent: 112, opacity: 0 });
      gsap.set(barEl, { scaleX: 0, opacity: 1 });
      gsap.set(barFlare, { xPercent: -140, opacity: 0 });

      streaks.forEach((st, i) => {
        gsap.set(st, { x: `${-55 - i * 12}vw`, opacity: 0 });
      });
      motes.forEach((m, i) => {
        const startVw = 10 + ((i * 19) % 58);
        gsap.set(m, {
          x: `${startVw}vw`,
          y: ((i % 3) - 1) * 14,
          scale: 0.45 + (i % 4) * 0.20,
          opacity: 0,
          rotation: 45
        });
      });

      let midFired = false;
      const fireMid = () => {
        if (midFired) return;
        midFired = true;
        this._pendingMidpoint = null;
        if (onMidpoint) onMidpoint();
      };
      this._pendingMidpoint = fireMid;

      // Ultra-smooth power2.inOut glides continuously with ZERO abrupt mid-screen jump!
      const exitStart = 0.94 + holdSec;

      const tl = gsap.timeline({
        onComplete: () => {
          fireMid();
          root.classList.add('hidden');
          this._sweepTl = null;
          if (onComplete) onComplete();
        }
      });

      // PHASE 1: Liquid-silk 3-blade iridescent glide IN (0.00 -> 1.00s, 115ms stagger!)
      tl.to(b1, { xPercent: 0, duration: 0.78, ease: 'power2.inOut' }, 0.0)
        .to(b2, { xPercent: 0, duration: 0.80, ease: 'power2.inOut' }, 0.115)
        .to(b3, { xPercent: 0, duration: 0.82, ease: 'power2.inOut' }, 0.23)
        // Soft volumetric aurora bloom
        .to(aura, { scale: 1.08, opacity: 1, duration: 0.95, ease: 'sine.out' }, 0.34)
        // Parallax light-streaks glide smoothly across
        .to(streaks, { x: '165vw', duration: 1.45, stagger: 0.09, ease: 'sine.inOut' }, 0.28)
        .to(streaks, { opacity: 0.52, duration: 0.40, stagger: 0.09, ease: 'sine.out' }, 0.28)
        .to(streaks, { opacity: 0, duration: 0.48, stagger: 0.09, ease: 'sine.in' }, 1.05 + holdSec * 0.4)
        // Wide specular glass reflection sweeps lazily
        .to(sheen, { xPercent: 285, duration: 1.35, ease: 'sine.inOut' }, 0.36);

      // Subtle floating diamond sparkles drifting across the velvet surface
      motes.forEach((m, i) => {
        const driftStart = 0.36 + (i % 5) * 0.07;
        const driftDur = 0.96 + holdSec + (i % 3) * 0.16;
        tl.to(m, { x: `+=${24 + (i % 4) * 8}vw`, y: `+=${(i % 2 === 0 ? -1 : 1) * 16}`, rotation: 135, duration: driftDur, ease: 'sine.inOut' }, driftStart)
          .to(m, { opacity: 0.72, duration: 0.40, ease: 'sine.out' }, driftStart)
          .to(m, { opacity: 0, duration: 0.42, ease: 'sine.in' }, exitStart - 0.16);
      });

      // Clean minimalist typography ONLY when relevant (Round / Reveal — ZERO text on screen wipes!)
      if (hasText) {
        if (kicker) {
          tl.to(kickerEl, { yPercent: 0, opacity: 1, duration: 0.58, ease: 'power3.out' }, 0.44);
        }
        if (title) {
          tl.to(titleEl, { yPercent: 0, opacity: 1, duration: 0.66, ease: 'power3.out' }, 0.48);
        }
        tl.to(barEl, { scaleX: 1, duration: 0.64, ease: 'power2.out' }, 0.54)
          .fromTo(barFlare, { xPercent: -140, opacity: 0.9 }, { xPercent: 420, opacity: 0, duration: 0.80, ease: 'sine.inOut' }, 0.68)
          .to(stamp, { x: 16, duration: 0.58 + holdSec, ease: 'none' }, 0.40);
      }

      // EXACT FULL-COVER CUT FRAME (0.76s — swaps screen / globe / reveal invisibly!)
      tl.call(fireMid, null, 0.76);

      // PHASE 2: Liquid-silk Left -> Right EXIT cascade
      if (hasText) {
        tl.to(kickerEl, { yPercent: -120, opacity: 0, duration: 0.36, ease: 'power2.in' }, exitStart - 0.14)
          .to(titleEl, { yPercent: -112, opacity: 0, duration: 0.38, ease: 'power2.in' }, exitStart - 0.12)
          .to(barEl, { scaleX: 0, opacity: 0, duration: 0.34, ease: 'power2.in' }, exitStart - 0.14)
          .to(stamp, { x: 52, duration: 0.44, ease: 'power2.in' }, exitStart - 0.14);
      }

      tl.to(aura, { opacity: 0, duration: 0.46, ease: 'sine.in' }, exitStart - 0.06)
        .to(b3, { xPercent: 108, duration: 0.78, ease: 'power2.inOut' }, exitStart)
        .to(b2, { xPercent: 108, duration: 0.78, ease: 'power2.inOut' }, exitStart + 0.115)
        .to(b1, { xPercent: 108, duration: 0.76, ease: 'power2.inOut' }, exitStart + 0.23);

      this._sweepTl = tl;
    }

    // 1. Pure Wordless Liquid-Silk Screen Wipe (~1.96s) — ZERO filler text, ZERO logo!
    playScreenWipe(onMidpoint) {
      this.playStingerSweep({
        title: '',
        kicker: '',
        variant: 'brand',
        holdSec: 0.06,
        onMidpoint
      });
    }

    // 2. Round Start Clean Silk Stinger (~2.26s) — ONLY Category + MANCHE XX
    playRoundStinger(mainText, kickerText, isSpecial = false, onMidpoint = null) {
      this.playStingerSweep({
        title: mainText,
        kicker: kickerText || '',
        variant: isSpecial ? 'special' : 'round',
        holdSec: 0.36,
        onMidpoint
      });
    }

    // 3. Aurora-Cyan Reveal Stinger (~2.04s) — ONLY "RÉVÉLATION", zero fluff!
    playReplayStinger(onMidpoint = null, onComplete = null) {
      this.playStingerSweep({
        title: 'RÉVÉLATION',
        kicker: '',
        variant: 'replay',
        holdSec: 0.14,
        onMidpoint,
        onComplete
      });
    }

    // 4. Async Hold-Until-Ready Championship Stinger (same silk blade speed, holds
    //    smoothly on "RÉSULTATS" while 3D shaders, .glb assets & audio finish loading,
    //    then glides cleanly out at locked 60 FPS with ZERO stutter!)
    playVictoryLoaderSweep({
      title = 'RÉSULTATS',
      kicker = 'FIN DE PARTIE',
      variant = 'special',
      minHoldSec = 0.85,
      maxWaitSec = 5.5,
      onCovered = null,
      onBeforeExit = null,
      onComplete = null
    } = {}) {
      const root = document.getElementById('es-stinger-wipe');
      if (!root || !hasGSAP()) {
        Promise.resolve(onCovered ? onCovered() : null).then(() => {
          if (onBeforeExit) onBeforeExit();
          if (onComplete) onComplete();
        });
        return;
      }

      if (this._holdLoopTl) {
        this._holdLoopTl.kill();
        this._holdLoopTl = null;
      }
      this._loaderRunId = (this._loaderRunId || 0) + 1;

      if (this._sweepTl) {
        if (this._pendingMidpoint) {
          const fn = this._pendingMidpoint;
          this._pendingMidpoint = null;
          fn();
        }
        this._sweepTl.kill();
        this._sweepTl = null;
      }
      const runId = this._loaderRunId;

      const gsap = global.gsap;
      const b1 = root.querySelector('.sw-blade-1');
      const b2 = root.querySelector('.sw-blade-2');
      const b3 = root.querySelector('.sw-blade-3');
      const aura = root.querySelector('.sw-aura');
      const streaks = root.querySelectorAll('.sw-streak');
      const motes = root.querySelectorAll('.sw-mote');
      const sheen = root.querySelector('.sw-sheen');
      const stamp = root.querySelector('.sw-stamp');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barWrap = root.querySelector('.sw-bar-wrap');
      const barEl = root.querySelector('.sw-bar');
      const barFlare = root.querySelector('.sw-bar-flare');

      const hasText = Boolean(title || kicker);
      root.dataset.variant = variant;
      if (titleEl) {
        titleEl.textContent = title;
        titleEl.parentElement?.classList.toggle('hidden', !title);
      }
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.parentElement?.classList.toggle('hidden', !kicker);
      }
      if (barWrap) barWrap.classList.toggle('hidden', !hasText);
      root.classList.remove('hidden');

      gsap.set([b1, b2, b3], { xPercent: -108, skewX: -16 });
      gsap.set(aura, { scale: 0.82, opacity: 0, skewX: 16 });
      gsap.set(sheen, { xPercent: -155 });
      gsap.set(stamp, { x: -20, opacity: 1 });
      gsap.set(kickerEl, { yPercent: 120, opacity: 0 });
      gsap.set(titleEl, { yPercent: 112, opacity: 0 });
      gsap.set(barEl, { scaleX: 0, opacity: 1 });
      gsap.set(barFlare, { xPercent: -140, opacity: 0 });
      streaks.forEach((st, i) => gsap.set(st, { x: `${-55 - i * 12}vw`, opacity: 0 }));
      motes.forEach((m, i) => {
        const startVw = 12 + ((i * 19) % 62);
        gsap.set(m, {
          x: `${startVw}vw`,
          y: ((i % 3) - 1) * 14,
          scale: 0.48 + (i % 4) * 0.18,
          opacity: 0,
          rotation: 45
        });
      });

      const runExitCascade = () => {
        if (this._loaderRunId !== runId) return;
        if (this._holdLoopTl) {
          this._holdLoopTl.kill();
          this._holdLoopTl = null;
        }
        // Start the already-prewarmed 3D victory loop right as the silk curtain glides open!
        if (onBeforeExit) onBeforeExit();

        const exitTl = gsap.timeline({
          onComplete: () => {
            if (this._loaderRunId !== runId) return;
            root.classList.add('hidden');
            this._sweepTl = null;
            if (onComplete) onComplete();
          }
        });
        if (hasText) {
          exitTl
            .to(kickerEl, { yPercent: -120, opacity: 0, duration: 0.34, ease: 'power2.in' }, 0.0)
            .to(titleEl, { yPercent: -112, opacity: 0, duration: 0.36, ease: 'power2.in' }, 0.02)
            .to(barEl, { scaleX: 0, opacity: 0, duration: 0.32, ease: 'power2.in' }, 0.0)
            .to(stamp, { x: 48, duration: 0.42, ease: 'power2.in' }, 0.0);
        }
        exitTl
          .to(motes, { opacity: 0, duration: 0.30, ease: 'sine.in' }, 0.0)
          .to(streaks, { opacity: 0, duration: 0.28, ease: 'sine.in' }, 0.0)
          .to(aura, { opacity: 0, duration: 0.42, ease: 'sine.in' }, 0.04)
          // Exact original silk exit speed (0.78s, 115ms stagger — ZERO stutter!)
          .to(b3, { xPercent: 108, duration: 0.78, ease: 'power2.inOut' }, 0.10)
          .to(b2, { xPercent: 108, duration: 0.78, ease: 'power2.inOut' }, 0.215)
          .to(b1, { xPercent: 108, duration: 0.76, ease: 'power2.inOut' }, 0.33);

        this._sweepTl = exitTl;
      };

      let exitScheduled = false;
      let introDone = false;
      let loadDone = false;
      const tryExit = () => {
        if (exitScheduled || !introDone || !loadDone || this._loaderRunId !== runId) return;
        exitScheduled = true;
        // Wait 3 clean idle RAF frames after non-blocking 3D warm-up so exit glides at locked 60 FPS!
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              runExitCascade();
            });
          });
        });
      };

      // Begin non-blocking 3D preparation the instant Blade 3 fully seals the screen (1.06s),
      // while the silk streaks, glass sheen & motes are STILL gliding smoothly across!
      const startBackgroundLoad = () => {
        if (this._loaderRunId !== runId) return;
        const minDelay = new Promise((r) => setTimeout(r, Math.max(0, minHoldSec * 1000)));
        const maxCeil = new Promise((r) => setTimeout(r, Math.max(1500, maxWaitSec * 1000)));
        const loadTask = Promise.resolve()
          .then(() => (onCovered ? onCovered() : null))
          .catch(() => {});

        Promise.race([Promise.all([loadTask, minDelay]), maxCeil]).then(() => {
          loadDone = true;
          tryExit();
        });
      };

      // Once entry sweeps finish (~1.38s), keep streaks/sheen/bar-flare/aura/motes flowing smoothly
      // at full speed (prolonged, NOT slowed down) until 3D + audio are 100% ready!
      const startContinuousFlow = () => {
        if (this._loaderRunId !== runId) return;
        introDone = true;
        if (loadDone) {
          tryExit();
          return;
        }
        const holdTl = gsap.timeline({ repeat: -1 });
        holdTl
          .fromTo(barFlare, { xPercent: -140, opacity: 0.95 }, { xPercent: 420, opacity: 0, duration: 1.02, ease: 'sine.inOut' }, 0)
          .fromTo(sheen, { xPercent: -155 }, { xPercent: 285, duration: 1.25, ease: 'sine.inOut' }, 0)
          .fromTo(streaks, { x: '-50vw', opacity: 0.48 }, { x: '165vw', opacity: 0, duration: 1.18, stagger: 0.12, ease: 'sine.inOut' }, 0.04)
          .to(stamp, { x: '+=10', duration: 0.65, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
          .to(aura, { scale: 1.15, duration: 0.65, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0)
          .to(motes, { y: '+=10', rotation: '+=24', duration: 0.65, stagger: 0.04, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 0);
        this._holdLoopTl = holdTl;
      };

      // PHASE 1: Liquid-silk 3-blade glide IN (0.00 -> 1.38s) with immediate covered load trigger at 1.06s
      const introTl = gsap.timeline({ onComplete: startContinuousFlow });
      introTl
        .to(b1, { xPercent: 0, duration: 0.78, ease: 'power2.inOut' }, 0.0)
        .to(b2, { xPercent: 0, duration: 0.80, ease: 'power2.inOut' }, 0.115)
        .to(b3, { xPercent: 0, duration: 0.82, ease: 'power2.inOut' }, 0.23)
        .call(startBackgroundLoad, null, 1.06)
        .to(aura, { scale: 1.06, opacity: 1, duration: 0.82, ease: 'sine.out' }, 0.34)
        .to(streaks, { x: '165vw', duration: 0.98, stagger: 0.05, ease: 'sine.inOut' }, 0.28)
        .to(streaks, { opacity: 0.48, duration: 0.30, stagger: 0.05, ease: 'sine.out' }, 0.28)
        .to(sheen, { xPercent: 285, duration: 0.98, ease: 'sine.inOut' }, 0.34);

      motes.forEach((m, i) => {
        const driftStart = 0.34 + (i % 5) * 0.05;
        introTl
          .to(m, { x: `+=${16 + (i % 4) * 5}vw`, y: `+=${(i % 2 === 0 ? -1 : 1) * 14}`, rotation: 115, duration: 0.85, ease: 'sine.inOut' }, driftStart)
          .to(m, { opacity: 0.72, duration: 0.35, ease: 'sine.out' }, driftStart);
      });

      if (hasText) {
        if (kicker) introTl.to(kickerEl, { yPercent: 0, opacity: 1, duration: 0.52, ease: 'power3.out' }, 0.44);
        if (title) introTl.to(titleEl, { yPercent: 0, opacity: 1, duration: 0.60, ease: 'power3.out' }, 0.48);
        introTl
          .to(barEl, { scaleX: 1, duration: 0.56, ease: 'power2.out' }, 0.54)
          .fromTo(barFlare, { xPercent: -140, opacity: 0.9 }, { xPercent: 420, opacity: 0, duration: 0.74, ease: 'sine.inOut' }, 0.66)
          .to(stamp, { x: 10, duration: 0.62, ease: 'sine.out' }, 0.40);
      }

      this._sweepTl = introTl;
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
      if (modeEl) modeEl.textContent = modeTitle || '';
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
      gsap.set(head, { y: -20, opacity: 0 });
      gsap.set(headRule, { scaleX: 0 });
      gsap.set(vsMarks, { scale: 1.45, opacity: 0 });
      gsap.set(vsDiamonds, { scale: 0.45, rotation: 0, opacity: 0 });
      gsap.set(vsPulses, { scale: 0.6, rotation: 45, opacity: 0 });
      gsap.set(cdEl, { scale: 1.4, opacity: 0 });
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

      tl.to(scrim, { opacity: 1, duration: 0.64, ease: 'sine.out' }, 0)
        .to(barTop, { yPercent: 0, duration: 0.68, ease: 'power3.out' }, 0)
        .to(barBot, { yPercent: 0, duration: 0.68, ease: 'power3.out' }, 0)
        .to(horizon, { scaleX: 1, duration: 0.88, ease: 'power2.out' }, 0.16)
        .to(horizon, { opacity: 0.25, duration: 0.6, ease: 'sine.out' }, 0.9)
        .to(head, { y: 0, opacity: 1, duration: 0.66, ease: 'power3.out' }, 0.20)
        .to(headRule, { scaleX: 1, duration: 0.70, ease: 'power2.out' }, 0.34)
        .to(plates, { x: 0, opacity: 1, duration: 0.80, stagger: 0.14, ease: 'power3.out' }, 0.28)
        .to(plateSheens, { xPercent: 340, duration: 1.0, stagger: 0.18, ease: 'sine.inOut' }, 0.68);

      if (vsMarks.length > 0) {
        tl.to(vsDiamonds, { scale: 1, rotation: 45, opacity: 1, duration: 0.70, ease: 'power3.out' }, 0.44)
          .to(vsMarks, { scale: 1, opacity: 1, duration: 0.62, ease: 'power3.out' }, 0.50)
          .fromTo(vsPulses, { scale: 0.8, opacity: 0.85 }, { scale: 2.3, opacity: 0, duration: 0.95, ease: 'power2.out' }, 0.58);
      }

      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(cdEl, { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.34, ease: 'power3.out' }, atSec)
          .fromTo(cdRing, { scale: 0.55, opacity: 0.82 }, { scale: 1.85, opacity: 0, duration: 0.74, ease: 'power2.out' }, atSec)
          .to(cdEl, { scale: 0.88, opacity: 0, duration: 0.30, ease: 'power2.in' }, atSec + 0.48);
      };
      addCount(3, 1.48);
      addCount(2, 2.33);
      addCount(1, 3.18);

      tl.to([head, plates, vsMarks, vsDiamonds], { opacity: 0, y: -14, duration: 0.40, ease: 'power2.in' }, 3.90)
        .to(horizon, { scaleX: 0, opacity: 0, duration: 0.40, ease: 'power2.in' }, 3.92)
        .to(barTop, { yPercent: -100, duration: 0.48, ease: 'power2.inOut' }, 3.94)
        .to(barBot, { yPercent: 100, duration: 0.48, ease: 'power2.inOut' }, 3.94)
        .to(scrim, { opacity: 0, duration: 0.48, ease: 'sine.in' }, 3.94);

      this._versusTl = tl;
    }

    // ========================================================================
    // 5. SLEEK TOP CALLOUT BAR (3.10s — Clean metallic silk, ZERO SVG clutter!)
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

      gsap.set(bar, { y: -22, opacity: 0, scale: 0.96 });
      gsap.set([topGlow, botGlow], { scaleX: 0, opacity: 0.9 });
      gsap.set(accent, { scaleY: 0 });
      gsap.set(sheen, { xPercent: -140, skewX: -18 });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._impactTl = null;
        }
      });

      tl.to(bar, { y: 0, opacity: 1, scale: 1, duration: 0.64, ease: 'power3.out' }, 0)
        .to(accent, { scaleY: 1, duration: 0.56, ease: 'power3.out' }, 0.08)
        .to([topGlow, botGlow], { scaleX: 1, duration: 0.68, ease: 'power2.out' }, 0.14)
        .to(sheen, { xPercent: 320, duration: 1.08, ease: 'sine.inOut' }, 0.28)
        .fromTo(sheen, { xPercent: -140 }, { xPercent: 320, duration: 1.04, ease: 'sine.inOut' }, 1.48)
        .to([topGlow, botGlow], { scaleX: 0, opacity: 0, duration: 0.44, ease: 'power2.in' }, 2.58)
        .to(bar, { y: -16, opacity: 0, scale: 0.96, duration: 0.50, ease: 'power2.in' }, 2.60);

      this._impactTl = tl;
    }

    // ========================================================================
    // 6. SILKY UI PANEL, REVEAL, PODIUM & SCORE ROLLUP ANIMATIONS
    // ========================================================================
    animatePanelIn(containerEl) {
      if (!containerEl || !hasGSAP()) return;
      const gsap = global.gsap;
      const beam = containerEl.querySelector('.go-top-beam');
      if (beam) {
        gsap.fromTo(beam, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.95, ease: 'power2.out' });
      }
      const items = containerEl.querySelectorAll('.anim-stagger');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.64, stagger: 0.085, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          containerEl,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.58, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateRevealCard(panelEl) {
      if (!panelEl || !hasGSAP()) return;
      const gsap = global.gsap;
      gsap.fromTo(
        panelEl,
        { y: 28, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.66, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
      const rows = panelEl.querySelectorAll('.reveal-row');
      if (rows.length > 0) {
        gsap.fromTo(
          rows,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.54, stagger: 0.11, delay: 0.16, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateModalIn(cardEl) {
      if (!cardEl || !hasGSAP()) return;
      global.gsap.fromTo(
        cardEl,
        { scale: 0.94, y: 16, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    }

    animateFloatingPop(el, fromX = 28) {
      if (!el || !hasGSAP()) return;
      global.gsap.fromTo(
        el,
        { x: fromX, opacity: 0, scale: 0.96 },
        { x: 0, opacity: 1, scale: 1, duration: 0.50, ease: 'power3.out', clearProps: 'transform' }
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
