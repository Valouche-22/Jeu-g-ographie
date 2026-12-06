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
      if (this._waapiAnims && this._waapiAnims.length) {
        for (const a of this._waapiAnims) {
          try { a.cancel(); } catch {}
        }
        this._waapiAnims = [];
      }
      if (this._sweepTimers && this._sweepTimers.length) {
        for (const id of this._sweepTimers) clearTimeout(id);
        this._sweepTimers = [];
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

    // 4. CONTINUOUS SINGLE-SWEEP GPU-COMPOSITOR VICTORY CURTAIN (v10.6.0)
    //    One unbroken liquid-silk motion (swift glide IN -> continuous slow-motion
    //    drift while 3D & audio finish peacefully off-thread -> seamless acceleration OUT).
    //    Uses native Web Animations API (Element.animate) on transform/opacity so Chrome
    //    runs 100% of the sweep on the dedicated GPU compositor thread: ZERO freeze,
    //    ZERO static pause, ZERO snap, ZERO stutter!
    playVictoryLoaderSweep({
      title = 'RÉSULTATS',
      kicker = 'FIN DE PARTIE',
      variant = 'special',
      minHoldSec = 2.8,
      maxWaitSec = 12.0,
      onCovered = null,
      onBeforeExit = null,
      onComplete = null
    } = {}) {
      const root = document.getElementById('es-stinger-wipe');
      if (!root || !root.animate || this.reduced) {
        Promise.resolve()
          .then(() => (onCovered ? onCovered() : null))
          .catch(() => {})
          .finally(() => {
            if (onBeforeExit) onBeforeExit();
            if (onComplete) onComplete();
          });
        return;
      }

      if (this._holdLoopTl) {
        this._holdLoopTl.kill();
        this._holdLoopTl = null;
      }
      if (this._waapiAnims && this._waapiAnims.length) {
        for (const a of this._waapiAnims) {
          try { a.cancel(); } catch {}
        }
        this._waapiAnims = [];
      }
      if (this._sweepTimers && this._sweepTimers.length) {
        for (const id of this._sweepTimers) clearTimeout(id);
        this._sweepTimers = [];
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
      const anims = [];
      const timers = [];
      this._waapiAnims = anims;
      this._sweepTimers = timers;

      const track = (el, keyframes, opts) => {
        if (!el || !el.animate) return null;
        const a = el.animate(keyframes, opts);
        anims.push(a);
        return a;
      };
      const later = (fn, ms) => {
        const id = setTimeout(() => {
          if (this._loaderRunId === runId) fn();
        }, ms);
        timers.push(id);
        return id;
      };

      const b1 = root.querySelector('.sw-blade-1');
      const b2 = root.querySelector('.sw-blade-2');
      const b3 = root.querySelector('.sw-blade-3');
      const aura = root.querySelector('.sw-aura');
      const streaks = Array.from(root.querySelectorAll('.sw-streak'));
      const motes = Array.from(root.querySelectorAll('.sw-mote'));
      const sheen = root.querySelector('.sw-sheen');
      const stamp = root.querySelector('.sw-stamp');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barWrap = root.querySelector('.sw-bar-wrap');
      const barEl = root.querySelector('.sw-bar');
      const barFlare = root.querySelector('.sw-bar-flare');

      const hasText = Boolean(title || kicker);
      root.dataset.variant = variant;
      root.classList.remove('sw-holding');
      if (titleEl) {
        titleEl.textContent = title;
        titleEl.parentElement?.classList.toggle('hidden', !title);
      }
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.parentElement?.classList.toggle('hidden', !kicker);
      }
      if (barWrap) barWrap.classList.toggle('hidden', !hasText);

      // Clear any leftover inline GSAP transforms/opacities before pure GPU WAAPI takes over
      const allEls = [b1, b2, b3, aura, sheen, stamp, titleEl, kickerEl, barEl, barFlare, ...streaks, ...motes];
      for (const el of allEls) {
        if (el) {
          el.style.transform = '';
          el.style.opacity = '';
        }
      }
      root.classList.remove('hidden');

      // ----------------------------------------------------------------------
      // PHASE 1 + 2 COMBINED ON GPU COMPOSITOR:
      // Single unbroken curve: swift entry (-112% -> -6.5%) decelerating
      // seamlessly into a continuous slow-motion rightward glide (-6.5% -> +6.5%)
      // so the sweep NEVER stops dead, NEVER looks static, and NEVER snaps!
      // ----------------------------------------------------------------------
      const targetRevealMs = Math.max(2800, Math.round(minHoldSec * 1000) + 250);
      const bladeDurMs = targetRevealMs + 1600; // Overshoots exit time so blades NEVER reach end & NEVER pause!
      const entrySplit = 860 / bladeDurMs; // First ~860ms swift entry, then continuous slow-mo glide (-6.5% -> +9.5%)
      const bladeStaggers = [0, 95, 190];
      const bladeEls = [b1, b2, b3];
      const bladeAnims = bladeEls.map((el, i) =>
        track(
          el,
          [
            { transform: 'translate3d(-112%, 0, 0) skewX(-16deg)', offset: 0, easing: 'cubic-bezier(0.18, 0.86, 0.38, 1)' },
            { transform: 'translate3d(-6.5%, 0, 0) skewX(-16deg)', offset: entrySplit, easing: 'linear' },
            { transform: 'translate3d(9.5%, 0, 0) skewX(-16deg)', offset: 1 }
          ],
          { duration: bladeDurMs, delay: bladeStaggers[i], fill: 'both' }
        )
      );

      // Continuous living atmospheric layers inside Blade 3 (100% GPU compositor, overflow:hidden carries them out cleanly!)
      track(
        aura,
        [
          { transform: 'skewX(16deg) scale(0.90)', opacity: 0, offset: 0, easing: 'ease-out' },
          { transform: 'skewX(16deg) scale(1.06)', opacity: 0.92, offset: 0.28, easing: 'ease-in-out' },
          { transform: 'skewX(16deg) scale(1.16)', opacity: 1, offset: 0.64, easing: 'ease-in-out' },
          { transform: 'skewX(16deg) scale(1.06)', opacity: 0.92, offset: 1 }
        ],
        { duration: 3600, delay: 320, iterations: Infinity, fill: 'both' }
      );

      track(
        sheen,
        [
          { transform: 'translate3d(-155%, 0, 0)' },
          { transform: 'translate3d(290%, 0, 0)' }
        ],
        { duration: 1750, delay: 380, iterations: Infinity, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' }
      );

      streaks.forEach((st, i) => {
        track(
          st,
          [
            { transform: `translate3d(${-52 - i * 8}vw, 0, 0)`, opacity: 0, offset: 0 },
            { transform: 'translate3d(18vw, 0, 0)', opacity: 0.50, offset: 0.26 },
            { transform: 'translate3d(165vw, 0, 0)', opacity: 0, offset: 1 }
          ],
          { duration: 1550 + i * 140, delay: 300 + i * 240, iterations: Infinity, easing: 'cubic-bezier(0.35, 0, 0.25, 1)', fill: 'both' }
        );
      });

      motes.forEach((m, i) => {
        const startVw = 6 + ((i * 17) % 58);
        const yOff = ((i % 3) - 1) * 16;
        const sc = 0.52 + (i % 4) * 0.18;
        track(
          m,
          [
            { transform: `translate3d(${startVw}vw, ${yOff}px, 0) rotate(45deg) scale(${sc})`, opacity: 0, offset: 0 },
            { transform: `translate3d(${startVw + 10}vw, ${yOff - 8}px, 0) rotate(80deg) scale(${sc * 1.12})`, opacity: 0.78, offset: 0.22 },
            { transform: `translate3d(${startVw + 34}vw, ${yOff + 10}px, 0) rotate(150deg) scale(${sc})`, opacity: 0.72, offset: 0.78 },
            { transform: `translate3d(${startVw + 46}vw, ${yOff - 4}px, 0) rotate(185deg) scale(${sc * 0.85})`, opacity: 0, offset: 1 }
          ],
          { duration: 2450 + (i % 4) * 320, delay: 280 + (i % 5) * 180, iterations: Infinity, easing: 'linear', fill: 'both' }
        );
      });

      // Typography rides inside the SAME continuous rightward slow-motion drift (NEVER static!)
      const stampSplit = 680 / bladeDurMs;
      const stampAnim = track(
        stamp,
        [
          { transform: 'translate3d(-44px, 0, 0)', opacity: 0, offset: 0, easing: 'cubic-bezier(0.16, 0.88, 0.36, 1)' },
          { transform: 'translate3d(-14px, 0, 0)', opacity: 1, offset: stampSplit, easing: 'linear' },
          { transform: 'translate3d(34px, 0, 0)', opacity: 1, offset: 1 }
        ],
        { duration: bladeDurMs, delay: 420, fill: 'both' }
      );

      if (hasText) {
        if (kicker && kickerEl) {
          track(
            kickerEl,
            [
              { transform: 'translate3d(0, 120%, 0)', opacity: 0 },
              { transform: 'translate3d(0, 0, 0)', opacity: 1 }
            ],
            { duration: 540, delay: 460, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
          );
        }
        if (title && titleEl) {
          track(
            titleEl,
            [
              { transform: 'translate3d(0, 114%, 0) scale(0.97)', opacity: 0, offset: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
              { transform: 'translate3d(0, 0, 0) scale(1.0)', opacity: 1, offset: stampSplit, easing: 'linear' },
              { transform: 'translate3d(0, 0, 0) scale(1.05)', opacity: 1, offset: 1 }
            ],
            { duration: bladeDurMs, delay: 500, fill: 'both' }
          );
        }
        track(
          barEl,
          [
            { transform: 'scaleX(0)', opacity: 0.35, offset: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            { transform: 'scaleX(0.92)', opacity: 1, offset: stampSplit, easing: 'linear' },
            { transform: 'scaleX(1.10)', opacity: 1, offset: 1 }
          ],
          { duration: bladeDurMs, delay: 540, fill: 'both' }
        );
        track(
          barFlare,
          [
            { transform: 'translate3d(-140%, 0, 0)', opacity: 0.95 },
            { transform: 'translate3d(420%, 0, 0)', opacity: 0 }
          ],
          { duration: 1180, delay: 680, iterations: Infinity, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'both' }
        );
      }

      // Compute exact live X% of a blade in the linear slow-mo cruise (ZERO snap!)
      const getBladeLiveX = (anim) => {
        if (!anim || !anim.effect) return 5.5;
        const p = anim.effect.getComputedTiming().progress;
        if (p == null || p >= 1) return 9.5;
        if (p <= entrySplit) return -6.5;
        return -6.5 + 16.0 * ((p - entrySplit) / (1 - entrySplit));
      };

      const getStampLiveX = () => {
        if (!stampAnim || !stampAnim.effect) return 18;
        const p = stampAnim.effect.getComputedTiming().progress;
        if (p == null || p >= 1) return 34;
        if (p <= stampSplit) return -14;
        return -14 + 48 * ((p - stampSplit) / (1 - stampSplit));
      };

      // ----------------------------------------------------------------------
      // PHASE 3 — SEAMLESS CONTINUOUS EXIT ACCELERATION (ZERO SNAP, ZERO PAUSE!)
      // Each blade transitions directly at its own stagger from its EXACT live
      // moving X% -> +114% so NOT A SINGLE BLADE EVER STOPS MOVING!
      // ----------------------------------------------------------------------
      let exitStarted = false;
      const runSeamlessExit = () => {
        if (exitStarted || this._loaderRunId !== runId) return;
        exitStarted = true;

        // Start already-prewarmed 3D victory loop cleanly underneath Blade 3 right before exit opens!
        if (onBeforeExit) onBeforeExit();

        later(() => {
          const curStampX = getStampLiveX();
          if (stampAnim) stampAnim.cancel();
          track(
            stamp,
            [
              { transform: `translate3d(${curStampX.toFixed(2)}px, 0, 0)`, opacity: 1 },
              { transform: `translate3d(${(curStampX + 115).toFixed(2)}px, 0, 0)`, opacity: 0 }
            ],
            { duration: 420, easing: 'cubic-bezier(0.46, 0.04, 0.90, 0.44)', fill: 'forwards' }
          );

          const exitOrder = [
            { el: b3, anim: bladeAnims[2], delay: 30, dur: 760, isLast: false },
            { el: b2, anim: bladeAnims[1], delay: 135, dur: 760, isLast: false },
            { el: b1, anim: bladeAnims[0], delay: 240, dur: 740, isLast: true }
          ];

          for (const item of exitOrder) {
            later(() => {
              const curX = getBladeLiveX(item.anim);
              if (item.anim) item.anim.cancel();
              const exAnim = track(
                item.el,
                [
                  { transform: `translate3d(${curX.toFixed(3)}%, 0, 0) skewX(-16deg)` },
                  { transform: 'translate3d(114%, 0, 0) skewX(-16deg)' }
                ],
                { duration: item.dur, easing: 'cubic-bezier(0.48, 0.06, 0.88, 0.36)', fill: 'forwards' }
              );
              if (item.isLast && exAnim && exAnim.finished) {
                exAnim.finished
                  .then(() => {
                    if (this._loaderRunId !== runId) return;
                    root.classList.add('hidden');
                    for (const a of anims) {
                      try { a.cancel(); } catch {}
                    }
                    this._waapiAnims = [];
                    if (onComplete) onComplete();
                  })
                  .catch(() => {});
              }
            }, item.delay);
          }
        }, 45);
      };

      // Begin non-blocking 3D loading ONLY AFTER Blade 3 fully seals the screen (1040ms),
      // while the GPU compositor glides the blades, text, streaks, sheen & motes at locked 60/120 FPS!
      let loadFinished = false;
      later(() => {
        const minReady = new Promise((r) => later(r, Math.max(1500, targetRevealMs - 1220)));
        const maxCeil = new Promise((r) => later(r, Math.max(4000, maxWaitSec * 1000)));
        const loadTask = Promise.resolve()
          .then(() => (onCovered ? onCovered() : null))
          .catch(() => {})
          .finally(() => { loadFinished = true; });

        // If a slow device is still loading past targetRevealMs, gently ease cruise rate to 0.25x
        // so the sweep stays smoothly moving (never hitting a wall) until 3D finishes!
        later(() => {
          if (!loadFinished && !exitStarted && this._loaderRunId === runId) {
            for (const ba of bladeAnims) {
              if (ba) ba.playbackRate = 0.25;
            }
            if (stampAnim) stampAnim.playbackRate = 0.25;
          }
        }, Math.max(1400, targetRevealMs - 900));

        Promise.race([Promise.all([loadTask, minReady]), maxCeil]).then(() => {
          if (this._loaderRunId !== runId) return;
          // 180ms calm settle after GPU warm-up completes before accelerating exit open!
          later(() => runSeamlessExit(), 180);
        });
      }, 1040);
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
