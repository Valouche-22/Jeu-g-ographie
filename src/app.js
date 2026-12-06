// ============================================================================
// TERRA BREAKER 3D v17.0 — Application Bootstrapper & Simple Maintenance Watcher
// ============================================================================
(function (global) {
  'use strict';

  const APP_VERSION = '17.1.0';
  const STATUS_URL = './status.json';

  function startLiveMaintenanceWatcher() {
    if (!location.hostname || !location.hostname.includes('github.io')) return;
    let inMaint = false;
    let localStartMs = 0;
    let localDurMs = 90000;
    let maintProgTimer = null;
    const overlay = document.getElementById('live-maintenance-overlay');
    const pctEl = document.getElementById('live-maint-pct');
    const fillEl = document.getElementById('live-maint-fill');
    const stageEl = document.getElementById('live-maint-stage');

    const updateMaintProgress = (forceComplete = false) => {
      const pct = forceComplete ? 100 : Math.min(99, Math.max(0, Math.floor(((Date.now() - localStartMs) / Math.max(1000, localDurMs)) * 100)));
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (stageEl && forceComplete) {
        stageEl.textContent = 'Maintenance terminée. Reconnexion en cours…';
      }
    };

    const checkStatus = async () => {
      try {
        const res = await fetch(`${STATUS_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;

        if (data.maintenance === true) {
          if (!inMaint && overlay) {
            inMaint = true;
            localStartMs = Date.now();
            localDurMs = Math.max(15, Number(data.estimatedSec) || 90) * 1000;
            overlay.classList.remove('hidden');
            updateMaintProgress(false);
            clearInterval(maintProgTimer);
            maintProgTimer = setInterval(() => updateMaintProgress(false), 300);
          } else {
            updateMaintProgress(false);
          }
        } else if (data.maintenance === false) {
          clearInterval(maintProgTimer);
          maintProgTimer = null;
          if (inMaint) updateMaintProgress(true);
          const needsVersionReload = Boolean(data.version && data.version !== APP_VERSION);
          if (inMaint || needsVersionReload) {
            const targetVer = String(data.version || Date.now());
            const reloadKey = 'tb3d_reloaded_' + targetVer;
            let alreadyReloaded = false;
            try { alreadyReloaded = sessionStorage.getItem(reloadKey) === '1'; } catch {}
            if (!alreadyReloaded) {
              try { sessionStorage.setItem(reloadKey, '1'); } catch {}
              setTimeout(() => {
                location.replace(location.pathname + '?v=' + encodeURIComponent(targetVer));
              }, inMaint ? 350 : 0);
              return;
            }
            if (inMaint && overlay) {
              inMaint = false;
              overlay.classList.add('hidden');
            }
          }
        }
      } catch {}
    };

    checkStatus();
    setInterval(checkStatus, 4000);
  }

  function bootTerraBreaker() {
    const loader = document.getElementById('boot-loader');
    try {
      if (typeof THREE === 'undefined') {
        throw new Error('Three.js n\'a pas pu charger (vérifiez votre connexion Internet).');
      }
      if (!global.TB_WORLD_TOPO) {
        throw new Error('Données cartographiques introuvables.');
      }

      const worldMap = global.TBGeo.decodeTopoJSON(global.TB_WORLD_TOPO);
      const deck = new global.TBDeck.QuestionDeck(worldMap);
      const sound = new global.TBSound.SoundEngine();
      const ui = new global.TBUI.AppUI();

      let game = null;
      const globe = new global.TBGlobe.GlobeEngine(
        document.getElementById('globe-stage'),
        worldMap,
        {
          onGlobeClick: (lat, lon) => game && game.handleGlobeClick(lat, lon),
          onHoverCoords: (lat, lon) => ui.updateHoverCoords(lat, lon)
        }
      );

      game = new global.TBGame.GameController({
        worldMap,
        deck,
        globe,
        sound,
        ui
      });

      ui.bind({
        game,
        globe,
        sound,
        totalChallenges: deck.getTotalCount()
      });

      game.start();
      startLiveMaintenanceWatcher();

      global.TerraBreaker = { game, globe, deck, sound, ui, worldMap, version: APP_VERSION };

      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => loader.remove(), 450);
      }
    } catch (err) {
      console.error('Boot error:', err);
      if (loader) {
        loader.innerHTML = `<div style="max-width:440px;padding:24px;border:2px solid #FF462A;background:#101725;text-align:center">
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:32px;font-weight:900;color:#FF462A">ERREUR D'INITIALISATION</div>
          <p style="margin-top:8px;font-size:13px;color:#F5F7FA">${err.message}</p>
        </div>`;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootTerraBreaker);
  } else {
    bootTerraBreaker();
  }
})(typeof window !== 'undefined' ? window : globalThis);
