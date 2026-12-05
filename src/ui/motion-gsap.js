// ============================================================================
// TERRA BREAKER 3D v7.3 — Luxury Broadcast Esport Stinger Engine (GSAP 3)
// Inspired by LoL Worlds, VALORANT Champions & BLAST Premier broadcast reels:
//  - Silky weighted power4.inOut / expo.out pacing (never rushed, pure cinema)
//  - Iridescent sapphire/aurora/championship-gold 3-blade cascade + parallax streaks
//  - Real-time SVG Orbital Globe & Wing Crest stroke drawing + specular sheen
//  - Locked 60-144fps pure GPU transforms, zero blur lag, zero stuck overlays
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
    // MASTER LUXURY BROADCAST DIAGONAL STINGER SWEEP (Left -> Right Silk Cascade)
    // variant: 'brand' (Sapphire/Indigo) | 'round' (Sapphire/Cyan)
    //        | 'replay' (Aurora Teal/Cyan) | 'special' (Worlds Liquid Gold)
    // ========================================================================
    playStingerSweep({
      title = 'TERRA BREAKER',
      kicker = '',
      variant = 'brand',
      holdSec = 0.24,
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
      const sheen = root.querySelector('.sw-sheen');
      const stamp = root.querySelector('.sw-stamp');
      const crestWrap = root.querySelector('.sw-crest-wrap');
      const drawPaths = root.querySelectorAll('.sw-draw');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barEl = root.querySelector('.sw-bar');

      root.dataset.variant = variant;
      if (titleEl) titleEl.textContent = title;
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.parentElement?.classList.toggle('hidden', !kicker);
      }

      root.classList.remove('hidden');

      // Identical 150vw width + -16deg slant across all 3 blades -> mathematically locked silk ribbon
      gsap.set([b1, b2, b3], { xPercent: -108, skewX: -16 });
      gsap.set(aura, { scale: 0.85, opacity: 0, skewX: 16 });
      gsap.set(sheen, { xPercent: -145 });
      gsap.set(stamp, { x: -24, opacity: 1, scale: 1 });
      gsap.set(crestWrap, { scale: 0.82, opacity: 0, y: 10 });
      gsap.set(kickerEl, { yPercent: 120, opacity: 0 });
      gsap.set(titleEl, { yPercent: 112, opacity: 0 });
      gsap.set(barEl, { scaleX: 0, opacity: 1 });

      streaks.forEach((st, i) => {
        gsap.set(st, { x: `${-55 - i * 10}vw`, opacity: 0 });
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

      const exitStart = 0.68 + holdSec;

      const tl = gsap.timeline({
        onComplete: () => {
          fireMid();
          root.classList.add('hidden');
          this._sweepTl = null;
          if (onComplete) onComplete();
        }
      });

      // PHASE 1: Silky weighted Left -> Right iridescent 3-blade unfurl (0.00 -> 0.70s)
      tl.to(b1, { xPercent: 0, duration: 0.52, ease: 'power4.inOut' }, 0.0)
        .to(b2, { xPercent: 0, duration: 0.54, ease: 'power4.inOut' }, 0.075)
        .to(b3, { xPercent: 0, duration: 0.56, ease: 'power4.inOut' }, 0.15)
        // Soft volumetric radial aura breathes in
        .to(aura, { scale: 1.04, opacity: 1, duration: 0.68, ease: 'power2.out' }, 0.24)
        // Parallax kinetic light-streaks glide smoothly edge-to-edge across the dark velvet body
        .to(
          streaks,
          {
            x: '165vw',
            duration: 1.05,
            stagger: 0.08,
            ease: 'power2.inOut'
          },
          0.20
        )
        .to(streaks, { opacity: 0.58, duration: 0.30, stagger: 0.08, ease: 'power1.out' }, 0.20)
        .to(streaks, { opacity: 0, duration: 0.36, stagger: 0.08, ease: 'power1.in' }, 0.85)
        // Specular diagonal glass sheen sweeps gracefully across
        .to(sheen, { xPercent: 280, duration: 0.92, ease: 'power2.inOut' }, 0.28);

      // Center Luxury Crest SVG draws itself live + masked typography glides like silk
      tl.to(crestWrap, { scale: 1, opacity: 1, y: 0, duration: 0.54, ease: 'expo.out' }, 0.26)
        .to(drawPaths, { strokeDashoffset: 0, duration: 0.60, stagger: 0.032, ease: 'power2.out' }, 0.26)
        .to(kickerEl, { yPercent: 0, opacity: 1, duration: 0.46, ease: 'expo.out' }, 0.30)
        .to(titleEl, { yPercent: 0, opacity: 1, duration: 0.54, ease: 'expo.out' }, 0.34)
        .to(barEl, { scaleX: 1, duration: 0.52, ease: 'power3.out' }, 0.38)
        // Subtle luxurious forward cinema drift during hold
        .to(stamp, { x: 14, duration: 0.46 + holdSec, ease: 'none' }, 0.28);

      // EXACT FULL-COVER CUT FRAME (0.56s — switches screen / globe / reveal seamlessly!)
      tl.call(fireMid, null, 0.56);

      // PHASE 2: Graceful silky Left -> Right mirrored exit cascade
      tl.to(crestWrap, { scale: 1.08, opacity: 0, y: -8, duration: 0.32, ease: 'power3.in' }, exitStart - 0.10)
        .to(kickerEl, { yPercent: -120, opacity: 0, duration: 0.28, ease: 'power3.in' }, exitStart - 0.10)
        .to(titleEl, { yPercent: -112, opacity: 0, duration: 0.30, ease: 'power3.in' }, exitStart - 0.08)
        .to(barEl, { scaleX: 0, opacity: 0, duration: 0.28, ease: 'power2.in' }, exitStart - 0.10)
        .to(stamp, { x: 46, duration: 0.34, ease: 'power2.in' }, exitStart - 0.10)
        .to(aura, { opacity: 0, duration: 0.36, ease: 'power2.in' }, exitStart - 0.04)
        .to(b3, { xPercent: 108, duration: 0.54, ease: 'power4.inOut' }, exitStart)
        .to(b2, { xPercent: 108, duration: 0.54, ease: 'power4.inOut' }, exitStart + 0.075)
        .to(b1, { xPercent: 108, duration: 0.52, ease: 'power4.inOut' }, exitStart + 0.15);

      this._sweepTl = tl;
    }

    // 1. Silky Broadcast Screen Transition Wipe (~1.42s)
    playScreenWipe(onMidpoint, label = 'TERRA BREAKER') {
      this.playStingerSweep({
        title: label,
        kicker: 'ARÈNE MONDIALE 3D',
        variant: 'brand',
        holdSec: 0.12,
        onMidpoint
      });
    }

    // 2. Round Start Luxury Stinger Sweep (~1.66s — synced cleanly with clock start!)
    playRoundStinger(mainText, kickerText, isSpecial = false, onMidpoint = null) {
      this.playStingerSweep({
        title: mainText,
        kicker: kickerText || '',
        variant: isSpecial ? 'special' : 'round',
        holdSec: 0.32,
        onMidpoint
      });
    }

    // 3. Twitch Replay / Reveal Cut Stinger (~1.46s — aurora teal-cyan unveils glowing country!)
    playReplayStinger(onMidpoint = null, onComplete = null) {
      this.playStingerSweep({
        title: 'RÉVÉLATION',
        kicker: 'ANALYSE D\'IMPACT',
        variant: 'replay',
        holdSec: 0.14,
        onMidpoint,
        onComplete
      });
    }

    // ========================================================================
    // 4. LUXURY TRANSPARENT MATCHUP INTRO (3.1s — Live 3D Earth stays visible!)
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
          }, 3000)
        );
        return;
      }

      const gsap = global.gsap;
      const scrim = root.querySelector('.esv-scrim');
      const barTop = root.querySelector('.esv-letterbox-top');
      const barBot = root.querySelector('.esv-letterbox-bot');
      const head = root.querySelector('.esv-head');
      const plates = root.querySelectorAll('.esv-plate');
      const vsMarks = root.querySelectorAll('.esv-vs');

      gsap.set(scrim, { opacity: 0 });
      gsap.set(barTop, { yPercent: -100 });
      gsap.set(barBot, { yPercent: 100 });
      gsap.set(head, { y: -18, opacity: 0 });
      gsap.set(vsMarks, { scale: 1.4, opacity: 0 });
      gsap.set(cdEl, { scale: 1.35, opacity: 0 });

      plates.forEach((p, idx) => {
        gsap.set(p, { x: idx % 2 === 0 ? -52 : 52, opacity: 0 });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._versusTl = null;
          if (onDone) onDone();
        }
      });

      tl.to(scrim, { opacity: 1, duration: 0.44, ease: 'power2.out' }, 0)
        .to(barTop, { yPercent: 0, duration: 0.48, ease: 'expo.out' }, 0)
        .to(barBot, { yPercent: 0, duration: 0.48, ease: 'expo.out' }, 0)
        .to(head, { y: 0, opacity: 1, duration: 0.44, ease: 'expo.out' }, 0.16)
        .to(plates, { x: 0, opacity: 1, duration: 0.56, stagger: 0.1, ease: 'expo.out' }, 0.20)
        .to(vsMarks, { scale: 1, opacity: 1, duration: 0.44, ease: 'expo.out' }, 0.34);

      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(cdEl, { scale: 1.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.24, ease: 'expo.out' }, atSec)
          .to(cdEl, { scale: 0.9, opacity: 0, duration: 0.22, ease: 'power2.in' }, atSec + 0.36);
      };
      addCount(3, 1.0);
      addCount(2, 1.6);
      addCount(1, 2.2);

      tl.to([head, plates, vsMarks], { opacity: 0, y: -12, duration: 0.28, ease: 'power2.in' }, 2.68)
        .to(barTop, { yPercent: -100, duration: 0.36, ease: 'power3.inOut' }, 2.70)
        .to(barBot, { yPercent: 100, duration: 0.36, ease: 'power3.inOut' }, 2.70)
        .to(scrim, { opacity: 0, duration: 0.36, ease: 'power2.in' }, 2.70);

      this._versusTl = tl;
    }

    // ========================================================================
    // 5. LUXURY TOP CALLOUT BAR (2.45s — silky metallic silk, non-blocking!)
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
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 2200));
        return;
      }

      const gsap = global.gsap;
      const bar = root.querySelector('.esi-bar');
      const accent = root.querySelector('.esi-accent');
      const sheen = root.querySelector('.esi-sheen');

      gsap.set(bar, { y: -20, opacity: 0, scale: 0.96 });
      gsap.set(accent, { scaleY: 0 });
      gsap.set(sheen, { xPercent: -140, skewX: -18 });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._impactTl = null;
        }
      });

      tl.to(bar, { y: 0, opacity: 1, scale: 1, duration: 0.46, ease: 'expo.out' }, 0)
        .to(accent, { scaleY: 1, duration: 0.42, ease: 'expo.out' }, 0.08)
        .to(sheen, { xPercent: 280, duration: 0.82, ease: 'power2.inOut' }, 0.22)
        .to(bar, { y: -14, opacity: 0, duration: 0.36, ease: 'power2.in' }, 2.08);

      this._impactTl = tl;
    }

    // ========================================================================
    // 6. SILKY UI ENTRANCES & SCORE ROLLUP
    // ========================================================================
    animatePanelIn(containerEl) {
      if (!containerEl || !hasGSAP()) return;
      const gsap = global.gsap;
      const items = containerEl.querySelectorAll('.anim-stagger');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.44, stagger: 0.055, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          containerEl,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateModalIn(cardEl) {
      if (!cardEl || !hasGSAP()) return;
      global.gsap.fromTo(
        cardEl,
        { scale: 0.95, y: 12, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.34, ease: 'power3.out', clearProps: 'transform,opacity' }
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
        duration: 0.85,
        ease: 'power3.out',
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(obj.v).toLocaleString('fr-FR')}`;
        }
      });
    }
  }

  global.TBMotion = { EsportMotion };
})(typeof window !== 'undefined' ? window : globalThis);
