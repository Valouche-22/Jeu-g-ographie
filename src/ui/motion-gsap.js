// ============================================================================
// TERRA BREAKER 3D v7.1 — Classic Broadcast 2D Esport Motion Engine (GSAP 3)
// Inspired by real-world broadcast packages (GeoGuessr World Cup, VALORANT,
// LEC & F1): crisp, restrained, silky 60fps GPU-only motion that NEVER hides
// the live 3D Earth during gameplay!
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

    cancelMatchOverlays() {
      if (this._stingerTl) { this._stingerTl.kill(); this._stingerTl = null; }
      if (this._versusTl) { this._versusTl.kill(); this._versusTl = null; }
      if (this._impactTl) { this._impactTl.kill(); this._impactTl = null; }
      while (this._fallbackTimers.length) clearTimeout(this._fallbackTimers.pop());
      document.getElementById('es-stinger')?.classList.add('hidden');
      document.getElementById('es-versus')?.classList.add('hidden');
      document.getElementById('es-impact')?.classList.add('hidden');
    }

    // ========================================================================
    // 1. CLASSIC DIAGONAL BROADCAST WIPE (0.58s total — fast, unified, crisp)
    // Used ONLY when switching major screens (Home <-> Join <-> Lobby <-> End)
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
      const band = root.querySelector('.esw-band');
      const mark = root.querySelector('.esw-mark');

      root.classList.remove('hidden');
      gsap.set(band, { xPercent: -105, skewX: -12 });
      gsap.set(mark, { opacity: 0, x: -18, skewX: 12 });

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

      tl.to(band, { xPercent: 0, duration: 0.27, ease: 'power3.inOut' }, 0)
        .to(mark, { opacity: 0.92, x: 0, duration: 0.16, ease: 'power2.out' }, 0.12)
        .call(fireMid, null, 0.28)
        .to(mark, { opacity: 0, x: 18, duration: 0.14, ease: 'power2.in' }, 0.31)
        .to(band, { xPercent: 105, duration: 0.28, ease: 'power3.inOut' }, 0.30);

      this._wipeTl = tl;
    }

    // ========================================================================
    // 2. CLASSIC HORIZONTAL ROUND RIBBON (1.06s — 100% transparent around it!)
    // Inspired by VALORANT / CS2 / Rocket League: live 3D Earth stays visible!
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
        this._fallbackTimers.push(setTimeout(() => root.classList.add('hidden'), 1000));
        return;
      }

      const gsap = global.gsap;
      const ribbon = root.querySelector('.est-ribbon');
      const lineTop = root.querySelector('.est-line-top');
      const lineBot = root.querySelector('.est-line-bot');
      const glint = root.querySelector('.est-glint');

      root.classList.remove('hidden');
      gsap.set(ribbon, { opacity: 0, scaleY: 0.86 });
      gsap.set([lineTop, lineBot], { scaleX: 0, opacity: 1 });
      gsap.set(kickerEl, { y: 8, opacity: 0 });
      gsap.set(titleEl, { y: 12, opacity: 0 });
      gsap.set(glint, { xPercent: -130, skewX: -18, opacity: 0.9 });

      const tl = gsap.timeline({
        onComplete: () => {
          root.classList.add('hidden');
          this._stingerTl = null;
        }
      });

      // Clean horizontal broadcast unfurl (0.00 -> 0.28s)
      tl.to(ribbon, { opacity: 1, scaleY: 1, duration: 0.24, ease: 'power3.out' }, 0)
        .to([lineTop, lineBot], { scaleX: 1, duration: 0.30, ease: 'power3.out' }, 0.02)
        .to(kickerEl, { y: 0, opacity: 1, duration: 0.24, ease: 'power3.out' }, 0.07)
        .to(titleEl, { y: 0, opacity: 1, duration: 0.28, ease: 'power3.out' }, 0.10)
        .to(glint, { xPercent: 240, duration: 0.54, ease: 'power2.inOut' }, 0.16);

      // Calm readable hold (0.28 -> 0.78s), then crisp fade out (0.78 -> 1.06s)
      tl.to([kickerEl, titleEl], { y: -8, opacity: 0, duration: 0.20, ease: 'power2.in' }, 0.78)
        .to([lineTop, lineBot], { scaleX: 0, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0.80)
        .to(ribbon, { opacity: 0, scaleY: 0.88, duration: 0.24, ease: 'power2.in' }, 0.82);

      this._stingerTl = tl;
    }

    // ========================================================================
    // 3. CLASSIC TRANSPARENT MATCHUP INTRO (2.95s — Live 3D Earth visible!)
    // Inspired by LoL Worlds & GeoGuessr World Cup live arena overlays.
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

      // Subtle cinema bars + transparent matchup glide over live spinning 3D Earth
      tl.to(scrim, { opacity: 1, duration: 0.32, ease: 'power2.out' }, 0)
        .to(barTop, { yPercent: 0, duration: 0.34, ease: 'power3.out' }, 0)
        .to(barBot, { yPercent: 0, duration: 0.34, ease: 'power3.out' }, 0)
        .to(head, { y: 0, opacity: 1, duration: 0.32, ease: 'power3.out' }, 0.12)
        .to(plates, { x: 0, opacity: 1, duration: 0.42, stagger: 0.08, ease: 'power3.out' }, 0.16)
        .to(vsMarks, { scale: 1, opacity: 1, duration: 0.32, ease: 'power3.out' }, 0.28);

      // Clean broadcast 3 - 2 - 1 countdown (0.95s, 1.55s, 2.15s)
      const addCount = (num, atSec) => {
        tl.call(() => { if (cdEl) cdEl.textContent = String(num); }, null, atSec)
          .fromTo(cdEl, { scale: 1.35, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.18, ease: 'power3.out' }, atSec)
          .to(cdEl, { scale: 0.9, opacity: 0, duration: 0.18, ease: 'power2.in' }, atSec + 0.38);
      };
      addCount(3, 0.95);
      addCount(2, 1.55);
      addCount(1, 2.15);

      // Smooth fade & cinema bar lift (2.64 -> 2.95s)
      tl.to([head, plates, vsMarks], { opacity: 0, y: -10, duration: 0.22, ease: 'power2.in' }, 2.64)
        .to(barTop, { yPercent: -100, duration: 0.28, ease: 'power3.inOut' }, 2.66)
        .to(barBot, { yPercent: 100, duration: 0.28, ease: 'power3.inOut' }, 2.66)
        .to(scrim, { opacity: 0, duration: 0.28, ease: 'power2.in' }, 2.66);

      this._versusTl = tl;
    }

    // ========================================================================
    // 4. CLASSIC TOP CALLOUT BAR (1.9s — F1 / LEC / VALORANT style, non-blocking)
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
    // 5. SUBTLE CLEAN UI ENTRANCES & SCORE ROLLUP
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
