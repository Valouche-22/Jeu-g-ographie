// ============================================================================
// TERRA BREAKER 3D v4 — Application Bootstrapper & Live Auto-Maintenance Watcher
// ============================================================================
(function (global) {
  'use strict';

  const APP_VERSION = '10.7.0';
  const STATUS_URL = './status.json';

  function startMaintenanceCanvas(canvas) {
    if (!canvas || canvas._running) return;
    canvas._running = true;
    const ctx = canvas.getContext('2d');
    let W = window.innerWidth, H = window.innerHeight;
    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const stars = Array.from({ length: 160 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, a: Math.random() * 6.28
    }));
    const pts = [];
    for (let lat = -70; lat <= 70; lat += 14) {
      for (let lon = 0; lon < 360; lon += 14) {
        const p = ((90 - lat) * Math.PI) / 180;
        const t = (lon * Math.PI) / 180;
        pts.push({ x: Math.sin(p) * Math.cos(t), y: Math.cos(p), z: Math.sin(p) * Math.sin(t) });
      }
    }

    const frame = (now) => {
      if (!canvas._running) return;
      requestAnimationFrame(frame);
      const t = now * 0.00055;
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, W, H);

      const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.36;
      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.65);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
      halo.addColorStop(0.55, 'rgba(255, 70, 42, 0.08)');
      halo.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      for (const s of stars) {
        const al = 0.25 + 0.5 * Math.sin(t * 2 + s.a);
        ctx.fillStyle = 'rgba(220,235,255,' + al + ')';
        ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
      }

      const cosY = Math.cos(t), sinY = Math.sin(t);
      const cosX = Math.cos(0.32), sinX = Math.sin(0.32);
      for (const p of pts) {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        if (z2 < -0.25) continue;
        const depth = (z2 + 1) * 0.5;
        ctx.fillStyle = z2 > 0.45 ? 'rgba(204,255,0,' + depth * 0.75 + ')' : 'rgba(56,189,248,' + depth * 0.45 + ')';
        ctx.beginPath();
        ctx.arc(cx + x1 * R, cy + y2 * R, 1.1 + depth * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(i === 0 ? -0.28 + Math.sin(t) * 0.04 : 0.35 - Math.cos(t) * 0.04);
        ctx.scale(1, 0.32);
        ctx.strokeStyle = i === 0 ? 'rgba(204,255,0,0.44)' : 'rgba(255,70,42,0.46)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, R * (1.28 + i * 0.14), t * (i === 0 ? 1.8 : -1.4), t * (i === 0 ? 1.8 : -1.4) + Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    };
    requestAnimationFrame(frame);
  }

  function startLiveMaintenanceWatcher() {
    if (!location.hostname || !location.hostname.includes('github.io')) return;
    let inMaint = false;
    let localStartMs = 0;
    let localDurMs = 80000;
    let maintProgTimer = null;
    const overlay = document.getElementById('live-maintenance-overlay');
    const canvas = document.getElementById('live-maint-canvas');
    const metaEl = document.getElementById('live-maint-prog-meta');
    const pctEl = document.getElementById('live-maint-pct');
    const barEl = document.getElementById('live-maint-bar');
    const fillEl = document.getElementById('live-maint-fill');

    const updateMaintProgress = (forceComplete = false) => {
      if (forceComplete) {
        if (barEl) barEl.classList.remove('indeterminate');
        if (metaEl) metaEl.classList.remove('hidden');
        if (pctEl) pctEl.textContent = '100%';
        if (fillEl) fillEl.style.width = '100%';
        return;
      }
      const elapsedMs = Math.max(0, Date.now() - localStartMs);
      const rawPct = Math.floor((elapsedMs / Math.max(1000, localDurMs)) * 100);
      if (rawPct < 100) {
        const pct = Math.max(0, rawPct);
        if (barEl) barEl.classList.remove('indeterminate');
        if (metaEl) metaEl.classList.remove('hidden');
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;
      } else {
        // Reached 100% while still finishing: switch seamlessly to classic indeterminate bar (no %)
        if (metaEl) metaEl.classList.add('hidden');
        if (barEl) barEl.classList.add('indeterminate');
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
            // Always start smoothly at 0% the instant the maintenance screen appears,
            // calibrated to the AI's exact predicted finish timestamp (expectedEndAt / estimatedSec)!
            localStartMs = Date.now();
            const estMs = Math.max(15, Number(data.estimatedSec) || 80) * 1000;
            if (data.expectedEndAt && Number.isFinite(Number(data.expectedEndAt))) {
              localDurMs = Math.max(15000, Number(data.expectedEndAt) - localStartMs);
            } else if (data.startedAt && Number.isFinite(Number(data.startedAt))) {
              localDurMs = Math.max(15000, Number(data.startedAt) + estMs - localStartMs);
            } else {
              localDurMs = estMs;
            }
            overlay.classList.remove('hidden');
            startMaintenanceCanvas(canvas);
            updateMaintProgress(false);
            clearInterval(maintProgTimer);
            maintProgTimer = setInterval(() => updateMaintProgress(false), 250);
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
            try { alreadyReloaded = sessionStorage.getItem(reloadKey) === '1'; } catch { }
            if (!alreadyReloaded) {
              try { sessionStorage.setItem(reloadKey, '1'); } catch { }
              setTimeout(() => {
                location.replace(location.pathname + '?v=' + encodeURIComponent(targetVer));
              }, inMaint ? 320 : 0);
              return;
            }
            if (inMaint && overlay) {
              inMaint = false;
              maintStartedAt = 0;
              overlay.classList.add('hidden');
              if (canvas) canvas._running = false;
            }
          }
        }
      } catch { }
    };

    checkStatus();
    setInterval(checkStatus, 4500);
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
