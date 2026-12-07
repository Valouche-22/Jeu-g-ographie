// ============================================================================
// TERRA BREAKER 3D v26.0 — DEDICATED MULTI-PAGE NATIVE MOBILE APP CONTROLLER
// Strictly mobile-only (<= 900px). PC desktop (> 900px) is 100% untouched!
// ============================================================================
(function (global) {
  'use strict';

  function init() {
    const shell = document.getElementById('mob-app-shell');
    if (!shell || shell._tbBound) return;
    shell._tbBound = true;

    let activePage = 'home'; // 'home' | 'play' | 'profile' | 'atlas'

    const pages = {
      home: document.getElementById('mob-page-home'),
      play: document.getElementById('mob-page-play'),
      profile: document.getElementById('mob-page-profile'),
      atlas: document.getElementById('mob-page-atlas')
    };

    const setPage = (name) => {
      if (!pages[name]) return;
      activePage = name;
      Object.entries(pages).forEach(([k, el]) => {
        if (!el) return;
        el.classList.toggle('is-active', k === name);
      });
      // Highlight matching bottom tab (play stays under home)
      const tabTarget = name === 'play' ? 'home' : name;
      shell.querySelectorAll('[data-mob-tab]').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.mobTab === tabTarget);
      });
      // Let Globe 3D breathe fully on Home, softly dimmed on sub-pages
      shell.classList.toggle('is-subpage', name !== 'home');
      syncData();
    };

    // Sync live data from the canonical hidden desktop menu nodes into mobile pages
    const syncData = () => {
      const srcName = document.getElementById('home-name-input');
      const mobName = document.getElementById('mob-name-input');
      if (srcName && mobName && document.activeElement !== mobName && mobName.value !== srcName.value) {
        mobName.value = srcName.value;
      }

      const copyText = (fromId, toId) => {
        const a = document.getElementById(fromId);
        const b = document.getElementById(toId);
        if (a && b && b.textContent !== a.textContent) b.textContent = a.textContent;
      };
      copyText('home-xp-lvl', 'mob-xp-lvl');
      copyText('home-ship-name', 'mob-ship-name');
      copyText('home-passport-count', 'mob-passport-count');
      copyText('daily-date-lbl', 'mob-daily-date');
      copyText('daily-best-badge', 'mob-daily-sub');
      copyText('daily-best-badge', 'mob-play-daily-sub');

      const srcXpFill = document.getElementById('home-xp-fill');
      const mobXpFill = document.getElementById('mob-xp-fill');
      if (srcXpFill && mobXpFill) mobXpFill.style.width = srcXpFill.style.width || '0%';

      const srcPpFill = document.getElementById('home-passport-fill');
      const mobPpFill = document.getElementById('mob-passport-fill');
      if (srcPpFill && mobPpFill) mobPpFill.style.width = srcPpFill.style.width || '0%';

      const srcRoomsBadge = document.getElementById('home-rooms-badge');
      const mobRoomsBadge = document.getElementById('mob-rooms-badge');
      if (srcRoomsBadge && mobRoomsBadge) {
        mobRoomsBadge.textContent = srcRoomsBadge.textContent;
        mobRoomsBadge.classList.toggle('hidden', srcRoomsBadge.classList.contains('hidden'));
      }

      const srcSocBadge = document.getElementById('nav-social-badge');
      const mobSocBadge = document.getElementById('mob-tab-social-badge');
      if (srcSocBadge && mobSocBadge) {
        mobSocBadge.textContent = srcSocBadge.textContent;
        mobSocBadge.classList.toggle('hidden', srcSocBadge.classList.contains('hidden'));
      }
    };

    // Show #mob-app-shell ONLY when #screen-menu is active (never in Join, Lobby, Match, Missile, GameOver!)
    const syncShellVisibility = () => {
      const menuEl = document.getElementById('screen-menu');
      const isMenuVisible = Boolean(menuEl && !menuEl.classList.contains('hidden'));
      shell.classList.toggle('hidden', !isMenuVisible);
      if (isMenuVisible) syncData();
    };

    // Navigation bindings
    document.getElementById('btn-mob-go-play')?.addEventListener('click', () => {
      global.TerraBreaker?.sound?.playClick?.();
      setPage('play');
    });
    document.getElementById('btn-mob-back-home')?.addEventListener('click', () => {
      global.TerraBreaker?.sound?.playClick?.();
      setPage('home');
    });

    shell.querySelectorAll('[data-mob-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        global.TerraBreaker?.sound?.playClick?.();
        const t = btn.dataset.mobTab;
        if (t === 'social') {
          document.getElementById('btn-open-social-top')?.click();
          return;
        }
        setPage(t);
      });
    });

    // Play Page -> delegate cleanly to canonical buttons
    document.getElementById('btn-mob-solo')?.addEventListener('click', () => {
      setPage('home');
      document.getElementById('btn-solo-arena')?.click();
    });
    document.getElementById('btn-mob-create')?.addEventListener('click', () => {
      setPage('home');
      document.getElementById('btn-create-room')?.click();
    });
    document.getElementById('btn-mob-join')?.addEventListener('click', () => {
      document.getElementById('btn-open-join')?.click();
    });
    document.getElementById('btn-mob-daily')?.addEventListener('click', () => {
      document.getElementById('btn-daily-challenge')?.click();
    });
    document.getElementById('btn-mob-atlas-daily')?.addEventListener('click', () => {
      document.getElementById('btn-daily-challenge')?.click();
    });
    document.getElementById('btn-mob-open-passport')?.addEventListener('click', () => {
      document.getElementById('btn-open-passport')?.click();
    });
    document.getElementById('btn-mob-open-hangar')?.addEventListener('click', () => {
      document.getElementById('btn-open-hangar-home')?.click();
    });

    // Two-way pseudo input sync on Mobile Profile page
    const mobNameInput = document.getElementById('mob-name-input');
    mobNameInput?.addEventListener('input', () => {
      const src = document.getElementById('home-name-input');
      if (src) {
        src.value = mobNameInput.value;
        src.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });

    // Mobile Lobby: Collapsible Emote Pill so emotes never clutter the 3D Squad Stage!
    const emoteToggleBtn = document.getElementById('btn-mob-lobby-emotes');
    const emoteBar = document.getElementById('lobby-emote-bar');
    emoteToggleBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      global.TerraBreaker?.sound?.playClick?.();
      emoteBar?.classList.toggle('is-open');
      emoteToggleBtn.classList.toggle('active', Boolean(emoteBar?.classList.contains('is-open')));
    });
    emoteBar?.querySelectorAll('[data-lobby-emote]').forEach((b) => {
      b.addEventListener('click', () => {
        emoteBar.classList.remove('is-open');
        emoteToggleBtn?.classList.remove('active');
      });
    });

    // Mobile Lobby: Tap the Room Code directly to copy it!
    document.getElementById('lobby-room-code')?.addEventListener('click', () => {
      if (window.innerWidth <= 900) {
        document.getElementById('btn-copy-code')?.click();
      }
    });

    // Watch #screen-menu visibility changes automatically
    const menuEl = document.getElementById('screen-menu');
    if (menuEl && typeof MutationObserver !== 'undefined') {
      const obs = new MutationObserver(syncShellVisibility);
      obs.observe(menuEl, { attributes: true, attributeFilter: ['class'] });
    }
    setInterval(() => {
      if (!shell.classList.contains('hidden')) syncData();
    }, 900);

    setPage('home');
    syncShellVisibility();
  }

  global.TBMobileApp = { init };
})(typeof window !== 'undefined' ? window : globalThis);
