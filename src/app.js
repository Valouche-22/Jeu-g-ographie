// ============================================================================
// TERRA BREAKER 3D v18.0 — Application Bootstrapper & Live Orbital Maintenance
// ============================================================================
(function (global) {
  'use strict';

  const APP_VERSION = '27.3.0';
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

    const stars = Array.from({ length: 210 }, () => ({
      x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2.0, a: Math.random() * 6.28, sp: 1 + Math.random() * 2
    }));
    const motes = Array.from({ length: 38 }, () => ({
      x: Math.random(), y: Math.random(), vy: 0.00025 + Math.random() * 0.00055, r: 1.4 + Math.random() * 2.6, col: Math.random() < 0.5 ? 'rgba(56,189,248,' : 'rgba(204,255,0,'
    }));
    const meteors = [];
    let lastMeteor = 0;

    // 3D Holographic Earth Globe Lattice
    const pts = [];
    for (let lat = -72; lat <= 72; lat += 12) {
      for (let lon = 0; lon < 360; lon += 12) {
        const p = ((90 - lat) * Math.PI) / 180;
        const t = (lon * Math.PI) / 180;
        pts.push({ x: Math.sin(p) * Math.cos(t), y: Math.cos(p), z: Math.sin(p) * Math.sin(t) });
      }
    }

    const frame = (now) => {
      if (!canvas._running) return;
      requestAnimationFrame(frame);
      const t = now * 0.00048;

      // Deep Cosmic Backdrop + Volumetric Drifting Aurora Nebulae
      ctx.fillStyle = '#040711';
      ctx.fillRect(0, 0, W, H);

      const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.40;
      const aur1 = ctx.createRadialGradient(
        cx + Math.cos(t * 0.9) * W * 0.22, cy + Math.sin(t * 0.7) * H * 0.16, R * 0.1,
        cx, cy, R * 2.1
      );
      aur1.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
      aur1.addColorStop(0.45, 'rgba(45, 212, 191, 0.10)');
      aur1.addColorStop(1, 'rgba(4, 7, 17, 0)');
      ctx.fillStyle = aur1;
      ctx.fillRect(0, 0, W, H);

      const aur2 = ctx.createRadialGradient(
        cx - Math.sin(t * 0.8) * W * 0.24, cy - Math.cos(t * 0.6) * H * 0.18, R * 0.1,
        cx, cy, R * 1.9
      );
      aur2.addColorStop(0, 'rgba(255, 70, 85, 0.16)');
      aur2.addColorStop(0.5, 'rgba(204, 255, 0, 0.06)');
      aur2.addColorStop(1, 'rgba(4, 7, 17, 0)');
      ctx.fillStyle = aur2;
      ctx.fillRect(0, 0, W, H);

      // Twinkling Starfield
      for (const s of stars) {
        const al = 0.22 + 0.58 * (0.5 + 0.5 * Math.sin(t * 2.4 * s.sp + s.a));
        ctx.fillStyle = 'rgba(226, 240, 255,' + al + ')';
        ctx.fillRect(s.x * W, s.y * H, s.r, s.r);
      }

      // Shooting Stars
      if (now - lastMeteor > 2600 + Math.random() * 2200) {
        lastMeteor = now;
        meteors.push({ x: Math.random() * W * 0.9, y: Math.random() * H * 0.35, vx: 9 + Math.random() * 5, vy: 4 + Math.random() * 3, life: 1 });
      }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx; m.y += m.vy; m.life -= 0.025;
        if (m.life <= 0) { meteors.splice(i, 1); continue; }
        const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 11, m.y - m.vy * 11);
        g.addColorStop(0, 'rgba(255, 255, 255,' + m.life + ')');
        g.addColorStop(0.4, 'rgba(56, 189, 248,' + m.life * 0.65 + ')');
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 11, m.y - m.vy * 11); ctx.stroke();
      }

      // 3D Rotating Holographic Globe Lattice
      const cosY = Math.cos(t), sinY = Math.sin(t);
      const cosX = Math.cos(0.30), sinX = Math.sin(0.30);
      for (const p of pts) {
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.x * sinY + p.z * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        if (z2 < -0.22) continue;
        const depth = (z2 + 1) * 0.5;
        ctx.fillStyle = z2 > 0.52 ? 'rgba(204,255,0,' + (depth * 0.72) + ')' : 'rgba(56,189,248,' + (depth * 0.48) + ')';
        ctx.beginPath();
        ctx.arc(cx + x1 * R, cy + y2 * R, 1.0 + depth * 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Triple Orbital Satellite Rings + Orbiting Glowing Beacons
      const ringSpecs = [
        { tilt: -0.32 + Math.sin(t) * 0.05, rMult: 1.24, speed: 1.6, col: 'rgba(204,255,0,0.48)', dot: '#ccff00' },
        { tilt: 0.38 - Math.cos(t * 0.9) * 0.05, rMult: 1.40, speed: -1.25, col: 'rgba(56,189,248,0.46)', dot: '#38bdf8' },
        { tilt: 0.08 + Math.sin(t * 1.3) * 0.04, rMult: 1.56, speed: 0.9, col: 'rgba(255,70,85,0.40)', dot: '#ff4655' }
      ];
      for (const rs of ringSpecs) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rs.tilt);
        ctx.scale(1, 0.30);
        const rad = R * rs.rMult;
        const a0 = t * rs.speed;
        ctx.strokeStyle = rs.col;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, rad, a0, a0 + Math.PI * 1.38);
        ctx.stroke();
        const bx = Math.cos(a0 + Math.PI * 1.38) * rad;
        const by = Math.sin(a0 + Math.PI * 1.38) * rad;
        ctx.fillStyle = rs.dot;
        ctx.beginPath();
        ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Gently Rising Luminous Ambience Motes
      for (const m of motes) {
        m.y -= m.vy;
        if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
        const al = 0.16 + 0.24 * Math.sin(t * 4 + m.x * 10);
        ctx.fillStyle = m.col + al + ')';
        ctx.beginPath();
        ctx.arc(m.x * W, m.y * H, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    requestAnimationFrame(frame);
  }

  function startLiveMaintenanceWatcher() {
    if (!location.hostname || !location.hostname.includes('github.io')) return;
    let inMaint = false;
    let maintStartMs = 0;
    let maintEndMs = 0;
    let activeMaintKey = '';
    let lastShownPct = 0;
    let maintProgTimer = null;
    const overlay = document.getElementById('live-maintenance-overlay');
    const canvas = document.getElementById('live-maint-canvas');
    const metaEl = document.getElementById('live-maint-prog-meta');
    const pctEl = document.getElementById('live-maint-pct');
    const barEl = document.getElementById('live-maint-bar');
    const fillEl = document.getElementById('live-maint-fill');
    const stageEl = document.getElementById('live-maint-stage');

    const resolveMaintWindow = (data) => {
      const now = Date.now();
      const verKey = `tb3d_maint_start_${data.version || 'active'}`;
      const estMs = Math.max(15, Number(data.estimatedSec) || 90) * 1000;
      let startMs = 0;

      if (data.startedAt && Number.isFinite(Number(data.startedAt)) && Number(data.startedAt) > 1700000000000) {
        startMs = Number(data.startedAt);
      } else {
        try {
          const saved = Number(localStorage.getItem(verKey));
          if (Number.isFinite(saved) && saved > 1700000000000 && now - saved < 3600000) {
            startMs = saved;
          } else {
            startMs = now;
            localStorage.setItem(verKey, String(startMs));
          }
        } catch {
          startMs = maintStartMs || now;
        }
      }

      const endMs =
        data.expectedEndAt && Number.isFinite(Number(data.expectedEndAt)) && Number(data.expectedEndAt) > startMs + 5000
          ? Number(data.expectedEndAt)
          : startMs + estMs;

      activeMaintKey = verKey;
      maintStartMs = startMs;
      maintEndMs = endMs;
    };

    const updateMaintProgress = (forceComplete = false) => {
      if (forceComplete) {
        if (barEl) barEl.classList.remove('indeterminate');
        if (metaEl) metaEl.classList.remove('hidden');
        if (pctEl) pctEl.textContent = '100%';
        if (fillEl) fillEl.style.width = '100%';
        if (stageEl) stageEl.textContent = 'Mise à jour prête ! Reconnexion en cours…';
        return;
      }
      const now = Date.now();
      const totalMs = Math.max(10000, maintEndMs - maintStartMs);
      const elapsedMs = Math.max(0, now - maintStartMs);
      const ratio = elapsedMs / totalMs;

      let pct;
      if (ratio <= 0.94) {
        pct = Math.floor(ratio * 100);
      } else {
        // Gentle realistic asymptote 94% -> 99% while waiting for CDN publish (never resets or hides!)
        const overSec = Math.max(0, (elapsedMs - totalMs * 0.94) / 1000);
        pct = Math.min(99, Math.floor(94 + 5 * (1 - Math.exp(-overSec / 28))));
      }
      // Monotonic guard within the same maintenance session so % never jumps backwards
      pct = Math.max(lastShownPct, Math.min(99, Math.max(1, pct)));
      lastShownPct = pct;

      if (barEl) barEl.classList.remove('indeterminate');
      if (metaEl) metaEl.classList.remove('hidden');
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (stageEl) {
        stageEl.textContent =
          pct < 25 ? 'Initialisation du déploiement orbital…' :
          pct < 55 ? 'Synchronisation des cartes & modèles 3D…' :
          pct < 82 ? 'Optimisation du moteur & de l\'audio…' :
          pct < 95 ? 'Finalisation et vérification des serveurs…' :
          'Finalisation imminente, reconnexion automatique…';
      }
    };

    const checkStatus = async () => {
      try {
        const res = await fetch(`${STATUS_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;

        if (data.maintenance === true) {
          resolveMaintWindow(data);
          if (!inMaint && overlay) {
            inMaint = true;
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
          if (activeMaintKey) {
            try { localStorage.removeItem(activeMaintKey); } catch {}
          }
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
              }, inMaint ? 320 : 0);
              return;
            }
            if (inMaint && overlay) {
              inMaint = false;
              overlay.classList.add('hidden');
              if (canvas) canvas._running = false;
            }
          }
        }
      } catch {}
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
        worldMap,
        totalChallenges: deck.getTotalCount()
      });

      game.start();
      if (global.TBMobileApp && global.TBMobileApp.init) global.TBMobileApp.init();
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
