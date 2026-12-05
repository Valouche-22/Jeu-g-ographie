// ============================================================================
// TERRA BREAKER 3D v7.2 — Twitch / Broadcast Esport Stinger Sweep Engine (GSAP 3)
// Authentic multi-layer diagonal Left-to-Right Esport stinger wipes inspired by
// LEC, VALORANT VCT, RLCS & BLAST Premier Twitch broadcasts:
//  - Unified 3-blade parallel diagonal sweep (Accent -> Secondary -> Dark Matte)
//  - Exact midpoint cut so screens, rounds & replays uncover seamlessly
//  - Fast (0.74s - 0.98s), 100% GPU-composited 60fps, NEVER freezes over play!
// ============================================================================
(function (global) {
  'use strict';

  function hasGSAP() {
    return typeof global.gsap !== 'undefined' && typeof global.gsap.timeline === 'function';
  }

  class EsportMotion {
    constructor() {
      this._sweepTl = null;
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
    // MASTER TWITCH ESPORT DIAGONAL STINGER SWEEP (Left -> Right 3-Blade Cascade)
    // variant: 'brand' (screen cuts) | 'round' (new round) | 'special' (Boss/MatchPt) | 'replay' (Reveal!)
    // ========================================================================
    playStingerSweep({
      title = 'TERRA BREAKER',
      kicker = '',
      variant = 'brand',
      holdSec = 0.08,
      onMidpoint = null,
      onComplete = null
    } = {}) {
      const root = document.getElementById('es-stinger-wipe');
      if (!root || !hasGSAP()) {
        if (onMidpoint) onMidpoint();
        if (onComplete) onComplete();
        return;
      }

      // If another sweep was mid-flight, finish its midpoint cleanly before starting the new one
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
      const sheen = root.querySelector('.sw-sheen');
      const stamp = root.querySelector('.sw-stamp');
      const titleEl = document.getElementById('sw-title');
      const kickerEl = document.getElementById('sw-kicker');
      const barEl = root.querySelector('.sw-bar');

      root.dataset.variant = variant;
      if (titleEl) titleEl.textContent = title;
      if (kickerEl) {
        kickerEl.textContent = kicker;
        kickerEl.classList.toggle('hidden', !kicker);
      }

      root.classList.remove('hidden');

      // All 3 blades share identical 150vw width & -16deg slant -> mathematically locked cascade!
      gsap.set([b1, b2, b3], { xPercent: -108, skewX: -16 });
      gsap.set(sheen, { xPercent: -140 });
      gsap.set(stamp, { x: -48, opacity: 0, scale: 0.94 });
      gsap.set(barEl, { scaleX: 0 });

      let midFired = false;
      const fireMid = () => {
        if (midFired) return;
        midFired = true;
        this._pendingMidpoint = null;
        if (onMidpoint) onMidpoint();
      };
      this._pendingMidpoint = fireMid;

      const exitStart = 0.35 + holdSec;

      const tl = gsap.timeline({
        onComplete: () => {
          fireMid();
          root.classList.add('hidden');
          this._sweepTl = null;
          if (onComplete) onComplete();
        }
      });

      // PHASE 1: Razor-sharp Left -> Right 3-blade stinger ENTRY (0.00 -> 0.35s)
      // Blade 1 (Lime/Gold/Cyan) -> Blade 2 (Crimson) -> Blade 3 (Matte Obsidian Body)
      tl.to(b1, { xPercent: 0, duration: 0.27, ease: 'power3.inOut' }, 0.0)
        .to(b2, { xPercent: 0, duration: 0.27, ease: 'power3.inOut' }, 0.045)
        .to(b3, { xPercent: 0, duration: 0.28, ease: 'power3.inOut' }, 0.09)
        // Center Esport emblem + typography punch cleanly into view
        .to(stamp, { x: 0, opacity: 1, scale: 1, duration: 0.22, ease: 'power3.out' }, 0.16)
        .to(barEl, { scaleX: 1, duration: 0.24, ease: 'power3.out' }, 0.19)
        .to(sheen, { xPercent: 260, duration: 0.42, ease: 'power2.inOut' }, 0.16);

      // EXACT FULL-COVER CUT FRAME (0.33s — screen / round / reveal switches invisibly!)
      tl.call(fireMid, null, 0.33);

      // Gentle momentum drift during brief beat
      if (holdSec > 0.08) {
        tl.to(stamp, { x: 14, duration: holdSec, ease: 'none' }, 0.36);
      }

      // PHASE 2: Continuing Left -> Right 3-blade stinger EXIT!
      // Dark Body exits first -> reveals Crimson stripe -> reveals Lime/Gold/Cyan stripe -> UNCOVERS LIVE GAME!
      tl.to(stamp, { x: 64, opacity: 0, scale: 1.03, duration: 0.18, ease: 'power2.in' }, exitStart - 0.04)
        .to(barEl, { scaleX: 0, duration: 0.16, ease: 'power2.in' }, exitStart - 0.04)
        .to(b3, { xPercent: 108, duration: 0.28, ease: 'power3.inOut' }, exitStart)
        .to(b2, { xPercent: 108, duration: 0.27, ease: 'power3.inOut' }, exitStart + 0.048)
        .to(b1, { xPercent: 108, duration: 0.27, ease: 'power3.inOut' }, exitStart + 0.096);

      this._sweepTl = tl;
    }

    // 1. Fast Broadcast Screen Transition Wipe (~0.78s)
    playScreenWipe(onMidpoint, label = 'TERRA BREAKER') {
      this.playStingerSweep({
        title: label,
        kicker: '',
        variant: 'brand',
        holdSec: 0.06,
        onMidpoint
      });
    }

    // 2. Round Start Twitch Stinger Sweep (~0.98s — completely gone before clicks start!)
    playRoundStinger(mainText, kickerText, isSpecial = false, onMidpoint = null) {
      this.playStingerSweep({
        title: mainText,
        kicker: kickerText || '',
        variant: isSpecial ? 'special' : 'round',
        holdSec: 0.24,
        onMidpoint
      });
    }

    // 3. Twitch Replay / Reveal Cut Stinger (~0.76s — uncovers the glowing country & laser arc!)
    playReplayStinger(onMidpoint = null, onComplete = null) {
      this.playStingerSweep({
        title: 'RÉVÉLATION',
        kicker: 'ANALYSE D\'IMPACT',
        variant: 'replay',
        holdSec: 0.05,
        onMidpoint,
        onComplete
      });
    }

    // ========================================================================
    // 4. CLASSIC TRANSPARENT MATCHUP INTRO (2.95s — Live 3D Earth stays visible!)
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
          }, 2900)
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
      gsap.set(head, { y: -14, opacity: 0 });
      gsap.set(vsMarks, { scale: 1.45, opacity: 0 });
      gsap.set(cdEl, { scale: 1.35, opacity: 0 });

      plates.forEach((p, idx) => {
        gsap.set(p, { x: idx % 2 === 0 ? -42 : 42, opacity: 0 });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._versusTl = null;
          if (onDone) onDone();
        }
      });

      tl.to(scrim, { opacity: 1, duration: 0.30, ease: 'power2.out' }, 0)
        .to(barTop, { yPercent: 0, duration: 0.32, ease: 'power3.out' }, 0)
        .to(barBot, { yPercent: 0, duration: 0.32, ease: 'power3.out' }, 0)
        .to(head, { y: 0, opacity: 1, duration: 0.30, ease: 'power3.out' }, 0.12)
        .to(plates, { x: 0, opacity: 1, duration: 0.40, stagger: 0.08, ease: 'power3.out' }, 0.16)
        .to(vsMarks, { scale: 1, opacity: 1, duration: 0.30, ease: 'power3.out' }, 0.28);

      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(cdEl, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: 'power3.out' }, atSec)
          .to(cdEl, { scale: 0.9, opacity: 0, duration: 0.18, ease: 'power2.in' }, atSec + 0.38);
      };
      addCount(3, 0.95);
      addCount(2, 1.55);
      addCount(1, 2.15);

      tl.to([head, plates, vsMarks], { opacity: 0, y: -10, duration: 0.22, ease: 'power2.in' }, 2.64)
        .to(barTop, { yPercent: -100, duration: 0.28, ease: 'power3.inOut' }, 2.66)
        .to(barBot, { yPercent: 100, duration: 0.28, ease: 'power3.inOut' }, 2.66)
        .to(scrim, { opacity: 0, duration: 0.28, ease: 'power2.in' }, 2.66);

      this._versusTl = tl;
    }

    // ========================================================================
    // 5. CLASSIC TOP CALLOUT BAR (1.9s — F1 / LEC / VALORANT style, non-blocking)
    // ========================================================================
    playImpactBanner(title, sub, colorHex = '#CCFF00') {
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
      root.style.setProperty('--imp-color', colorHex || '#CCFF00');
      root.classList.remove('hidden');

      if (!hasGSAP()) {
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 1800));
        return;
      }

      const gsap = global.gsap;
      const bar = root.querySelector('.esi-bar');
      const accent = root.querySelector('.esi-accent');
      const sheen = root.querySelector('.esi-sheen');

      gsap.set(bar, { y: -16, opacity: 0 });
      gsap.set(accent, { scaleY: 0 });
      gsap.set(sheen, { xPercent: -140, skewX: -18 });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._impactTl = null;
        }
      });

      tl.to(bar, { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, 0)
        .to(accent, { scaleY: 1, duration: 0.26, ease: 'power3.out' }, 0.06)
        .to(sheen, { xPercent: 260, duration: 0.56, ease: 'power2.inOut' }, 0.16)
        .to(bar, { y: -12, opacity: 0, duration: 0.26, ease: 'power2.in' }, 1.62);

      this._impactTl = tl;
    }

    // ========================================================================
    // 6. SUBTLE CLEAN UI ENTRANCES & SCORE ROLLUP
    // ========================================================================
    animatePanelIn(containerEl) {
      if (!containerEl || !hasGSAP()) return;
      const gsap = global.gsap;
      const items = containerEl.querySelectorAll('.anim-stagger');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          containerEl,
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.30, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateModalIn(cardEl) {
      if (!cardEl || !hasGSAP()) return;
      global.gsap.fromTo(
        cardEl,
        { scale: 0.96, y: 10, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.26, ease: 'power2.out', clearProps: 'transform,opacity' }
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
        duration: 0.75,
        ease: 'power3.out',
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(obj.v).toLocaleString('fr-FR')}`;
        }
      });
    }
  }

  global.TBMotion = { EsportMotion };
})(typeof window !== 'undefined' ? window : globalThis);
