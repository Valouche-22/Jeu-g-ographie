// ============================================================================
// TERRA BREAKER 3D v7 — Studio 60fps Pure GPU 2D Esport Motion Engine (GSAP 3)
// Inspired by VALORANT Champions, LEC & BLAST Premier broadcast packages.
// Rules enforced for locked 60-144fps:
//  - ONLY GPU-composited transforms (x, y, xPercent, yPercent, scale, rotation),
//    opacity, and lightweight SVG strokeDashoffset.
//  - ZERO layout-thrashing animations (no width, left, letter-spacing, or blur).
//  - Clean timeline cancellation + offline fallback if GSAP CDN is unavailable.
// ============================================================================
(function (global) {
  'use strict';

  function hasGSAP() {
    return typeof global.gsap !== 'undefined' && typeof global.gsap.timeline === 'function';
  }

  class EsportMotion {
    constructor() {
      this._wipeTl = null;
      this._stingerTl = null;
      this._versusTl = null;
      this._impactTl = null;
      this._fallbackTimers = [];

      if (hasGSAP()) {
        global.gsap.config({ force3D: true, nullTargetWarn: false });
      }
    }

    _clearFallbackTimers() {
      while (this._fallbackTimers.length) clearTimeout(this._fallbackTimers.pop());
    }

    // ========================================================================
    // 1. BROADCAST SCREEN WIPE (~0.86s) — Razor-Sharp Diagonal Stinger Cut
    // ========================================================================
    playScreenWipe(onMidpoint) {
      const root = document.getElementById('es-wipe');
      if (!root || !hasGSAP()) {
        if (onMidpoint) onMidpoint();
        return;
      }

      if (this._wipeTl) {
        this._wipeTl.kill();
        this._wipeTl = null;
      }

      const gsap = global.gsap;
      const bAccent = root.querySelector('.esw-blade-accent');
      const bDark = root.querySelector('.esw-blade-dark');
      const bLime = root.querySelector('.esw-blade-lime');
      const crest = root.querySelector('.esw-crest');
      const crestPath = root.querySelector('.esw-crest-stroke');

      root.classList.remove('hidden');
      gsap.set([bAccent, bDark, bLime], { xPercent: -120 });
      gsap.set(crest, { scale: 0.72, opacity: 0, x: -24 });
      if (crestPath) {
        const len = crestPath.getTotalLength ? crestPath.getTotalLength() : 260;
        gsap.set(crestPath, { strokeDasharray: len, strokeDashoffset: len });
      }

      let midFired = false;
      const fireMid = () => {
        if (midFired) return;
        midFired = true;
        if (onMidpoint) onMidpoint();
      };

      const tl = gsap.timeline({
        onComplete: () => {
          fireMid();
          root.classList.add('hidden');
          this._wipeTl = null;
        }
      });

      // Sweep IN from left (covers 100% of screen cleanly)
      tl.to(bAccent, { xPercent: 0, duration: 0.34, ease: 'expo.inOut' }, 0)
        .to(bDark, { xPercent: 0, duration: 0.36, ease: 'expo.inOut' }, 0.045)
        .to(bLime, { xPercent: 0, duration: 0.34, ease: 'expo.inOut' }, 0.09)
        .to(crest, { scale: 1, opacity: 1, x: 0, duration: 0.24, ease: 'power3.out' }, 0.19);

      if (crestPath) {
        tl.to(crestPath, { strokeDashoffset: 0, duration: 0.28, ease: 'power2.out' }, 0.18);
      }

      // Exact full-cover midpoint cut
      tl.call(fireMid, null, 0.39);

      // Sweep OUT to right
      tl.to(crest, { scale: 1.08, opacity: 0, x: 36, duration: 0.18, ease: 'power2.in' }, 0.44)
        .to(bLime, { xPercent: 120, duration: 0.34, ease: 'expo.inOut' }, 0.45)
        .to(bDark, { xPercent: 120, duration: 0.38, ease: 'expo.inOut' }, 0.49)
        .to(bAccent, { xPercent: 120, duration: 0.36, ease: 'expo.inOut' }, 0.53);

      this._wipeTl = tl;
    }

    // ========================================================================
    // 2. BROADCAST ROUND STINGER (~1.58s) — Opposing Split Doors + SVG Crest
    // ========================================================================
    playRoundStinger(mainText, kickerText, isSpecial = false) {
      const root = document.getElementById('es-stinger');
      if (!root) return;

      if (this._stingerTl) {
        this._stingerTl.kill();
        this._stingerTl = null;
      }

      const titleEl = document.getElementById('est-title');
      const kickerEl = document.getElementById('est-kicker');
      if (titleEl) titleEl.textContent = mainText || '';
      if (kickerEl) kickerEl.textContent = kickerText || '';
      root.classList.toggle('is-special', Boolean(isSpecial));

      if (!hasGSAP()) {
        root.classList.remove('hidden');
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 1350));
        return;
      }

      const gsap = global.gsap;
      const doorL = root.querySelector('.est-door-l');
      const doorR = root.querySelector('.est-door-r');
      const stripL = root.querySelector('.est-strip-l');
      const stripR = root.querySelector('.est-strip-r');
      const crest = root.querySelector('.est-crest');
      const crestStrokes = root.querySelectorAll('.est-crest-path');
      const stage = root.querySelector('.est-stage');
      const rule = root.querySelector('.est-rule');
      const glint = root.querySelector('.est-glint');

      root.classList.remove('hidden');
      gsap.set(doorL, { xPercent: -108 });
      gsap.set(doorR, { xPercent: 108 });
      gsap.set(stripL, { xPercent: -120 });
      gsap.set(stripR, { xPercent: 120 });
      gsap.set(stage, { scale: 0.96, opacity: 1 });
      gsap.set(kickerEl, { yPercent: 120, opacity: 0 });
      gsap.set(titleEl, { yPercent: 110, opacity: 0, scale: 0.95 });
      gsap.set(rule, { scaleX: 0, opacity: 1 });
      gsap.set(glint, { xPercent: -160, opacity: 0.85 });
      gsap.set(crest, { scale: 0.82, rotation: -18, opacity: 0 });

      crestStrokes.forEach((p) => {
        const len = p.getTotalLength ? p.getTotalLength() : 420;
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
      });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._stingerTl = null;
        }
      });

      // Phase 1: Opposing diagonal studio doors slam shut (0.00 -> 0.36s)
      tl.to(stripL, { xPercent: 0, duration: 0.30, ease: 'power4.out' }, 0)
        .to(stripR, { xPercent: 0, duration: 0.30, ease: 'power4.out' }, 0)
        .to(doorL, { xPercent: 0, duration: 0.34, ease: 'power4.out' }, 0.03)
        .to(doorR, { xPercent: 0, duration: 0.34, ease: 'power4.out' }, 0.03);

      // Phase 2: Vector crest draws + Masked Typography glides cleanly in (0.14 -> 0.62s)
      tl.to(crest, { scale: 1, rotation: 0, opacity: 1, duration: 0.52, ease: 'power3.out' }, 0.14)
        .to(crestStrokes, { strokeDashoffset: 0, duration: 0.52, stagger: 0.05, ease: 'power2.out' }, 0.14)
        .to(kickerEl, { yPercent: 0, opacity: 1, duration: 0.36, ease: 'power4.out' }, 0.18)
        .to(titleEl, { yPercent: 0, opacity: 1, scale: 1, duration: 0.44, ease: 'expo.out' }, 0.22)
        .to(rule, { scaleX: 1, duration: 0.38, ease: 'power3.out' }, 0.28)
        .to(glint, { xPercent: 220, duration: 0.52, ease: 'power2.inOut' }, 0.30);

      // Phase 3: Subtle weighted studio hold (0.62 -> 1.12s)
      tl.to(stage, { scale: 1.03, duration: 0.56, ease: 'none' }, 0.56);

      // Phase 4: Crisp mirrored split exit (1.12 -> 1.56s)
      tl.to(kickerEl, { yPercent: -120, opacity: 0, duration: 0.24, ease: 'power3.in' }, 1.10)
        .to(titleEl, { yPercent: -110, opacity: 0, duration: 0.26, ease: 'power3.in' }, 1.12)
        .to(rule, { scaleX: 0, opacity: 0, duration: 0.22, ease: 'power2.in' }, 1.10)
        .to(crest, { scale: 1.16, opacity: 0, duration: 0.26, ease: 'power2.in' }, 1.10)
        .to(doorL, { xPercent: -110, duration: 0.38, ease: 'power4.inOut' }, 1.16)
        .to(doorR, { xPercent: 110, duration: 0.38, ease: 'power4.inOut' }, 1.16)
        .to(stripL, { xPercent: -125, duration: 0.38, ease: 'power4.inOut' }, 1.20)
        .to(stripR, { xPercent: 125, duration: 0.38, ease: 'power4.inOut' }, 1.20);

      this._stingerTl = tl;
    }

    // ========================================================================
    // 3. BROADCAST VERSUS MATCHUP INTRO (~3.95s) — Split Panels + VS Slam + 3-2-1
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

      root.style.setProperty('--vs-left', players[0]?.color || '#CCFF00');
      root.style.setProperty('--vs-right', players[1]?.color || '#FF3B30');
      root.classList.remove('hidden');

      if (!hasGSAP()) {
        this._fallbackTimers.push(setTimeout(() => {
          root.classList.add('hidden');
          if (onDone) onDone();
        }, 3900));
        return;
      }

      const gsap = global.gsap;
      const halfL = root.querySelector('.esv-half-l');
      const halfR = root.querySelector('.esv-half-r');
      const slash = root.querySelector('.esv-slash');
      const head = root.querySelector('.esv-head');
      const cards = root.querySelectorAll('.esv-card');
      const vsBadges = root.querySelectorAll('.esv-vs');
      const vsRings = root.querySelectorAll('.esv-vs-ring');

      gsap.set(halfL, { xPercent: -105 });
      gsap.set(halfR, { xPercent: 105 });
      gsap.set(slash, { scaleY: 0, opacity: 1 });
      gsap.set(head, { y: -24, opacity: 0 });
      gsap.set(cdEl, { scale: 1.6, opacity: 0 });

      cards.forEach((c, idx) => {
        const dir = idx % 2 === 0 ? -70 : 70;
        gsap.set(c, { x: dir, opacity: 0, scale: 0.94 });
      });
      gsap.set(vsBadges, { scale: 2.1, opacity: 0 });
      gsap.set(vsRings, { scale: 0.6, opacity: 0 });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._versusTl = null;
          if (onDone) onDone();
        }
      });

      // Split panels slam in
      tl.to(halfL, { xPercent: 0, duration: 0.46, ease: 'expo.out' }, 0)
        .to(halfR, { xPercent: 0, duration: 0.46, ease: 'expo.out' }, 0)
        .to(slash, { scaleY: 1, duration: 0.44, ease: 'power4.out' }, 0.10)
        .to(head, { y: 0, opacity: 1, duration: 0.40, ease: 'power3.out' }, 0.20)
        .to(cards, { x: 0, opacity: 1, scale: 1, duration: 0.56, stagger: 0.10, ease: 'expo.out' }, 0.26);

      // VS Emblem punch + shock ring
      if (vsBadges.length > 0) {
        tl.to(vsBadges, { scale: 1, opacity: 1, duration: 0.44, ease: 'back.out(1.6)' }, 0.42)
          .fromTo(vsRings, { scale: 0.6, opacity: 0.95 }, { scale: 2.0, opacity: 0, duration: 0.72, ease: 'power2.out' }, 0.46);
      }

      // Broadcast 3 - 2 - 1 countdown pops synced with 4.1s round launch
      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(
            cdEl,
            { scale: 1.75, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.22, ease: 'back.out(1.7)' },
            atSec
          )
          .to(cdEl, { scale: 0.85, opacity: 0, duration: 0.24, ease: 'power2.in' }, atSec + 0.40);
      };
      addCount(3, 1.65);
      addCount(2, 2.30);
      addCount(1, 2.95);

      // Clean diagonal curtain split exit (3.55 -> 3.96s)
      tl.to([head, cards, vsBadges], { opacity: 0, scale: 0.94, duration: 0.24, ease: 'power2.in' }, 3.52)
        .to(slash, { scaleY: 0, opacity: 0, duration: 0.26, ease: 'power3.in' }, 3.54)
        .to(halfL, { xPercent: -108, duration: 0.40, ease: 'power4.inOut' }, 3.58)
        .to(halfR, { xPercent: 108, duration: 0.40, ease: 'power4.inOut' }, 3.58);

      this._versusTl = tl;
    }

    // ========================================================================
    // 4. UPPER BROADCAST IMPACT RIBBON (~2.15s) — NEVER blocks center globe!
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
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 2000));
        return;
      }

      const gsap = global.gsap;
      const ribbon = root.querySelector('.esi-ribbon');
      const brkL = root.querySelector('.esi-brk-l');
      const brkR = root.querySelector('.esi-brk-r');
      const iconPath = root.querySelector('.esi-icon-stroke');
      const textWrap = root.querySelector('.esi-text');
      const sheen = root.querySelector('.esi-sheen');

      gsap.set(ribbon, { scaleX: 0, opacity: 1 });
      gsap.set(brkL, { x: 24, opacity: 0 });
      gsap.set(brkR, { x: -24, opacity: 0 });
      gsap.set(textWrap, { y: 12, opacity: 0 });
      gsap.set(sheen, { xPercent: -140 });
      if (iconPath) {
        const len = iconPath.getTotalLength ? iconPath.getTotalLength() : 160;
        gsap.set(iconPath, { strokeDasharray: len, strokeDashoffset: len });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._impactTl = null;
        }
      });

      tl.to(ribbon, { scaleX: 1, duration: 0.34, ease: 'expo.out' }, 0)
        .to([brkL, brkR], { x: 0, opacity: 1, duration: 0.36, ease: 'power3.out' }, 0.08)
        .to(textWrap, { y: 0, opacity: 1, duration: 0.30, ease: 'power3.out' }, 0.12)
        .to(sheen, { xPercent: 260, duration: 0.55, ease: 'power2.inOut' }, 0.18);

      if (iconPath) {
        tl.to(iconPath, { strokeDashoffset: 0, duration: 0.38, ease: 'power2.out' }, 0.12);
      }

      // Clean exit
      tl.to(textWrap, { y: -10, opacity: 0, duration: 0.22, ease: 'power2.in' }, 1.82)
        .to([brkL, brkR], { opacity: 0, duration: 0.22 }, 1.84)
        .to(ribbon, { scaleX: 0, opacity: 0, duration: 0.30, ease: 'expo.in' }, 1.88);

      this._impactTl = tl;
    }

    // ========================================================================
    // 5. SILKY UI PANEL & CARD ENTRANCES + SCORE ROLLUP
    // ========================================================================
    animatePanelIn(containerEl) {
      if (!containerEl || !hasGSAP()) return;
      const gsap = global.gsap;
      const items = containerEl.querySelectorAll('.anim-stagger');
      if (items.length > 0) {
        gsap.fromTo(
          items,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.42, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      } else {
        gsap.fromTo(
          containerEl,
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }

    animateModalIn(cardEl) {
      if (!cardEl || !hasGSAP()) return;
      global.gsap.fromTo(
        cardEl,
        { scale: 0.94, y: 14, opacity: 0 },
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
