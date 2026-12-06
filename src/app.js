// ============================================================================
// TERRA BREAKER 3D v16.0 — Application Bootstrapper & Quantum Forge Maintenance
// ============================================================================
(function (global) {
  'use strict';

  const APP_VERSION = '16.0.0';
  const STATUS_URL = './status.json';

  // Brand-new Maintenance Canvas from ZERO:
  // 3D Perspective Hex-Warp Tunnel + Cursor Ripples + Click-to-Shatter Energy Orbs Mini-Game!
  function startMaintenanceCanvas(canvas) {
    if (!canvas || canvas._running) return;
    canvas._running = true;
    const ctx = canvas.getContext('2d');
    let W = window.innerWidth, H = window.innerHeight;
    const resize = () => { W = canvas.width = window.innerWidth; H = canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);

    let orbScore = 0;
    const scoreEl = document.getElementById('qf-orb-score');
    const palette = ['#f59e0b', '#ec4899', '#38bdf8', '#a855f7'];
    const orbs = Array.from({ length: 14 }, (_, i) => ({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - 0.5) * 1.4, vy: (Math.random() - 0.5) * 1.4,
      r: 14 + Math.random() * 14, col: palette[i % palette.length], ph: Math.random() * 6.28
    }));
    const bursts = [];
    const ripples = [];

    const onClick = (e) => {
      if (!canvas._running) return;
      const mx = e.clientX, my = e.clientY;
      ripples.push({ x: mx, y: my, r: 8, a: 0.85 });
      for (const o of orbs) {
        if (Math.hypot(o.x - mx, o.y - my) <= o.r + 16) {
          orbScore += 10;
          if (scoreEl) scoreEl.textContent = String(orbScore);
          for (let k = 0; k < 14; k++) {
            const ang = (k / 14) * Math.PI * 2 + Math.random() * 0.3;
            const sp = 2.5 + Math.random() * 4.5;
            bursts.push({ x: o.x, y: o.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 3 + Math.random() * 3, col: o.col, life: 1 });
          }
          // Respawn orb at edge
          o.x = Math.random() < 0.5 ? 24 : W - 24;
          o.y = Math.random() * H;
          break;
        }
      }
    };
    window.addEventListener('pointerdown', onClick);

    const drawHex = (cx, cy, rad, rot, stroke, lw) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    };

    const frame = (now) => {
      if (!canvas._running) { window.removeEventListener('pointerdown', onClick); return; }
      requestAnimationFrame(frame);
      const t = now * 0.001;
      const cx = W * 0.5, cy = H * 0.5;

      // Deep Obsidian-Violet Forge Gradient
      const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(W, H) * 0.78);
      bg.addColorStop(0, '#1a1030');
      bg.addColorStop(0.5, '#0b0a1a');
      bg.addColorStop(1, '#04050c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Infinite 3D Perspective Hexagonal Warp Tunnel
      const layers = 14;
      for (let i = 0; i < layers; i++) {
        const z = ((i / layers) + (t * 0.24)) % 1;
        const rad = 36 + Math.pow(z, 2.1) * Math.max(W, H) * 0.78;
        const al = Math.sin(z * Math.PI) * 0.34;
        const col = i % 3 === 0 ? `rgba(245,158,11,${al})` : i % 3 === 1 ? `rgba(236,72,153,${al})` : `rgba(56,189,248,${al})`;
        drawHex(cx, cy, rad, t * 0.22 + z * 0.8, col, 1.2 + z * 1.8);
      }

      // Click Ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.r += 5.5; rp.a -= 0.032;
        if (rp.a <= 0) { ripples.splice(i, 1); continue; }
        ctx.strokeStyle = `rgba(245,158,11,${rp.a})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2); ctx.stroke();
      }

      // Interactive Floating Energy Orbs (Click to Shatter!)
      for (const o of orbs) {
        o.x += o.vx; o.y += o.vy;
        if (o.x < 16 || o.x > W - 16) o.vx *= -1;
        if (o.y < 16 || o.y > H - 16) o.vy *= -1;
        const pulse = o.r + Math.sin(t * 4 + o.ph) * 2.5;
        const gr = ctx.createRadialGradient(o.x, o.y, 2, o.x, o.y, pulse * 1.9);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(0.35, o.col);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(o.x, o.y, pulse * 1.9, 0, Math.PI * 2); ctx.fill();
      }

      // Shatter Particles
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx; b.y += b.vy; b.vx *= 0.96; b.vy *= 0.96; b.life -= 0.03;
        if (b.life <= 0) { bursts.splice(i, 1); continue; }
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.col;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    };
    requestAnimationFrame(frame);
  }

  function startLiveMaintenanceWatcher() {
    if (!location.hostname || !location.hostname.includes('github.io')) return;
    let inMaint = false;
    let localStartMs = 0;
    let localDurMs = 90000;
    let maintProgTimer = null;
    const overlay = document.getElementById('live-maintenance-overlay');
    const canvas = document.getElementById('live-maint-canvas');
    const pctEl = document.getElementById('live-maint-pct');
    const etaEl = document.getElementById('qf-eta-lbl');
    const verEl = document.getElementById('qf-ver-tag');
    const ringEl = document.getElementById('qf-ring-arc');
    const fillEl = document.getElementById('live-maint-fill');
    const stageEl = document.getElementById('live-maint-stage');
    const stepEls = Array.from(document.querySelectorAll('#qf-steps .qf-step'));
    const CIRC = 2 * Math.PI * 58;

    const setStep = (idx) => {
      stepEls.forEach((el, i) => {
        el.classList.toggle('done', i < idx);
        el.classList.toggle('active', i === idx);
      });
    };

    const updateMaintProgress = (forceComplete = false, customMsg = '') => {
      const pct = forceComplete ? 100 : Math.min(99, Math.max(0, Math.floor(((Date.now() - localStartMs) / Math.max(1000, localDurMs)) * 100)));
      if (pctEl) pctEl.textContent = `${pct}%`;
      if (fillEl) fillEl.style.width = `${pct}%`;
      if (ringEl) {
        ringEl.style.strokeDasharray = String(CIRC);
        ringEl.style.strokeDashoffset = String(CIRC * (1 - pct / 100));
      }
      if (etaEl) {
        if (forceComplete) etaEl.textContent = 'PRÊT ✓';
        else {
          const rem = Math.max(0, Math.ceil((localDurMs - (Date.now() - localStartMs)) / 1000));
          const m = Math.floor(rem / 60), s = rem % 60;
          etaEl.textContent = rem > 0 ? `~${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : 'FINALISATION';
        }
      }
      setStep(forceComplete ? 4 : pct < 25 ? 0 : pct < 55 ? 1 : pct < 85 ? 2 : 3);
      if (stageEl) {
        if (forceComplete) stageEl.textContent = 'Mise à jour prête ! Reconnexion automatique…';
        else if (customMsg) stageEl.textContent = customMsg;
      }
    };

    const checkStatus = async () => {
      try {
        const res = await fetch(`${STATUS_URL}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (!data) return;

        if (data.maintenance === true) {
          if (verEl && data.version) verEl.textContent = `MISE À JOUR v${data.version}`;
          if (!inMaint && overlay) {
            inMaint = true;
            localStartMs = Date.now();
            localDurMs = Math.max(15, Number(data.estimatedSec) || 90) * 1000;
            overlay.classList.remove('hidden');
            startMaintenanceCanvas(canvas);
            updateMaintProgress(false, data.message || '');
            clearInterval(maintProgTimer);
            maintProgTimer = setInterval(() => updateMaintProgress(false, data.message || ''), 250);
          } else {
            updateMaintProgress(false, data.message || '');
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
              if (canvas) canvas._running = false;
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
