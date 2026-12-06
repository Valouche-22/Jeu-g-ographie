// ============================================================================
// TERRA BREAKER 3D v20.0 — CINEMATIC MODE BRIEFING & LIVE 60FPS ANIMATED DEMOS
// Automatically shown ONLY on the first 2 launches of each game mode!
// Bespoke 60fps Canvas demos for ALL 7 modes — with extra showcase production
// on GRAND TOUR MONDIAL (parallel question showcase + 3D globe routes) and
// FRAPPE MISSILE 3D (3-Act GTA Stunt + MIRV x4 + Shield + Nuke choreography)!
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_KEY = 'tb3d_mode_briefing_v1';
  const MAX_AUTO_SHOWS = 2;

  function loadCounts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveCounts(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch {}
  }

  function getSeenCount(modeId) {
    const map = loadCounts();
    return Number(map[modeId]) || 0;
  }

  function shouldShow(modeId) {
    if (!modeId || !BRIEFINGS[modeId]) return false;
    return getSeenCount(modeId) < MAX_AUTO_SHOWS;
  }

  function recordShown(modeId) {
    if (!modeId) return 0;
    const map = loadCounts();
    map[modeId] = (Number(map[modeId]) || 0) + 1;
    saveCounts(map);
    return map[modeId];
  }

  // ===========================================================================
  // BRIEFING DEFINITIONS — CRISP, SCANNABLE, ZERO FLUFF, PURE DA
  // ===========================================================================
  const BRIEFINGS = {
    grand_tour: {
      id: 'grand_tour',
      icon: '✈️',
      title: 'GRAND TOUR MONDIAL',
      kicker: 'MODE PRINCIPAL • EXPÉDITION 3D',
      accent: '#38BDF8',
      accent2: '#FACC15',
      durationMs: 8600,
      goal: 'Localisez chaque destination sur le globe 3D vierge. Plus vous êtes précis et rapide, plus vous marquez.',
      steps: [
        { num: '01', title: 'CLIQUEZ LE GLOBE', text: 'Repérez la cible sans aucun nom affiché avant la fin du chrono.' },
        { num: '02', title: 'BULLSEYE & SÉRIES', text: 'Touchez le pays exact pour un impact parfait et rechargez vos pouvoirs.' },
        { num: '03', title: 'ROUTE 3D & PASSEPORT', text: 'Chaque étape relie votre tour du monde doré et tamponne votre Atlas.' }
      ],
      parallelTitle: 'TYPES DE DÉFIS EN PARALLÈLE',
      parallelItems: [
        { ico: '🌍', name: 'Pays & Capitales', desc: 'Trouvez le territoire ou la ville exacte' },
        { ico: '🏳️', name: 'Drapeaux HD', desc: 'Identifiez le pays au drapeau' },
        { ico: '📸', name: 'Monuments & Photos', desc: 'Reconnaissez un lieu célèbre à l\'œil nu' },
        { ico: '📡', name: 'Silhouettes Radar', desc: 'Devinez le pays par sa forme seule' },
        { ico: '✈️', name: 'Plan de Vol 3D', desc: 'Suivez le cap & la distance depuis la balise' },
        { ico: '🧩', name: 'Énigmes & Voisins', desc: 'Déduisez par indices ou frontières' }
      ]
    },
    missile: {
      id: 'missile',
      icon: '🚀',
      title: 'FRAPPE MISSILE 3D',
      kicker: 'DUEL 1V1 • STUNT & VRAIS OBSTACLES 3D',
      accent: '#FF7A1A',
      accent2: '#FACC15',
      durationMs: 9200,
      goal: 'Pilotez votre missile à travers maisons, ponts et éoliennes pour exploser les 5 cibles de la base ennemie en premier !',
      steps: [
        { num: '01', title: 'PILOTEZ & SLALOMEZ', text: 'ZQSD / Flèches (ou souris) + Espace (Turbo). Traversez maisons ouvertes, arches & anneaux dorés !' },
        { num: '02', title: '4 MISSILES [1–4]', text: 'Stunt Agile (libre) • Mach 6 (140⚡) • MIRV ×4 [F] (210⚡) • Nuke géante (340⚡).' },
        { num: '03', title: 'BOUCLIER & VICTOIRE', text: '[B] Bouclier Dôme (-75%) • [E] Tonneau Stunt • [C] Caméra Nez • 1er à raser les 5 cibles gagne !' }
      ],
      parallelTitle: 'ARSENAL & PARCOURS 1V1',
      parallelItems: [
        { ico: '🚀', name: '[1] Stunt Agile', desc: 'Gratuit • Ultra-maniable' },
        { ico: '⚡', name: '[2] Mach 6', desc: '140 ⚡ • Frappe éclair' },
        { ico: '💣', name: '[3] MIRV ×4 [F]', desc: '210 ⚡ • Split 4 ogives' },
        { ico: '☢️', name: '[4] Nuke', desc: '340 ⚡ • Explosion massive' },
        { ico: '🏘️', name: 'Vrais Obstacles 3D', desc: 'Maisons traversables, ponts, pales' },
        { ico: '🪖', name: '5 Cibles à Raser', desc: 'Char, Radar, Hangar, Centrale, QG' }
      ]
    },
    chasse: {
      id: 'chasse',
      icon: '🧭',
      title: 'CHASSE AU TRÉSOR 3D',
      kicker: 'TRAQUE THERMIQUE • 5 SONDES',
      accent: '#FACC15',
      accent2: '#FF6B2B',
      durationMs: 6800,
      goal: 'Localisez le lieu secret grâce à 5 sondes radar Chaud / Froid et une boussole 3D en direct.',
      steps: [
        { num: '01', title: 'POSEZ VOS SONDES', text: 'Vous disposez de 5 clics (24 s) pour quadriller la planète.' },
        { num: '02', title: 'CHAUD / FROID + CAP', text: 'Chaque sonde indique température (🧊→🔥→🌋), km et direction.' },
        { num: '03', title: 'BONUS RAPIDITÉ', text: 'Trouvez le trésor en 1 ou 2 sondes pour un énorme bonus !' }
      ]
    },
    survival: {
      id: 'survival',
      icon: '💀',
      title: 'SURVIE BATTLE ROYALE',
      kicker: '6 000 HP • ZONE SOLAIRE',
      accent: '#F43F8E',
      accent2: '#34D399',
      durationMs: 6800,
      goal: 'Protégez vos 6 000 HP face à une Zone Solaire de plus en plus mortelle.',
      steps: [
        { num: '01', title: 'CHAQUE KM COÛTE CHER', text: 'L\'écart avec la cible (ou le leader) vous inflige des dégâts.' },
        { num: '02', title: 'ZONE ×1.0 → ×2.8', text: 'Les dégâts s\'amplifient manche après manche jusqu\'au K.O.' },
        { num: '03', title: 'SIPHON +400 HP', text: 'Un Bullseye parfait vous soigne instantanément de +400 HP !' }
      ]
    },
    duel: {
      id: 'duel',
      icon: '⚡',
      title: 'DUEL ESPORT',
      kicker: 'TOURNOI • MANCHES GAGNANTES',
      accent: '#CCFF00',
      accent2: '#38BDF8',
      durationMs: 6800,
      goal: 'Remportez les manches en étant le plus précis et le plus rapide. Premier à 5 gagne !',
      steps: [
        { num: '01', title: '1 MANCHE = 1 POINT', text: 'Seul le meilleur tir remporte le round (alerte Balle de Match).' },
        { num: '02', title: '5 POUVOIRS [Q/W/E/R/T]', text: 'Radar, All-In ×2, Cryo +5s, EMP adverse & Compas Orbital 3D.' },
        { num: '03', title: 'RECHARGE EN SÉRIE', text: 'Enchaînez 3 bons tirs pour gagner une charge de pouvoir gratuite.' }
      ]
    },
    geophoto: {
      id: 'geophoto',
      icon: '📸',
      title: 'EXPLORATEUR PHOTO',
      kicker: '100 % VISUEL • ZÉRO NOM',
      accent: '#FF8A3D',
      accent2: '#FACC15',
      durationMs: 6800,
      goal: 'Aucun texte : fiez-vous uniquement à vos yeux sur les photos, drapeaux HD et silhouettes.',
      steps: [
        { num: '01', title: 'OBSERVEZ LES INDICES', text: 'Monuments, paysages, merveilles, drapeaux HD et silhouettes radar.' },
        { num: '02', title: 'ZOOM PLEIN ÉCRAN', text: 'Cliquez sur n\'importe quelle photo pour l\'examiner en détail.' },
        { num: '03', title: 'ŒIL DE LYNX (+500)', text: 'Pointez à moins de 150 km pour décrocher le bonus visuel !' }
      ]
    },
    blitz: {
      id: 'blitz',
      icon: '🔥',
      title: 'BLITZ SURCHARGE',
      kicker: '8 SECONDES • OVERDRIVE ×2.5',
      accent: '#FF3B30',
      accent2: '#FACC15',
      durationMs: 6800,
      goal: 'Réflexes purs : 8 secondes chrono, séries Overdrive explosives et temps bonus sur Bullseye.',
      steps: [
        { num: '01', title: 'CHRONO 8 SEC', text: 'Décision instantanée sur des cibles mondiales rythmées.' },
        { num: '02', title: 'SURCHARGE ×2.5', text: 'Chaque bonne réponse augmente votre multiplicateur de série.' },
        { num: '03', title: '+2s PAR BULLSEYE', text: 'Un impact parfait ajoute +2 s de répit à la manche suivante !' }
      ]
    }
  };

  // ===========================================================================
  // BESPOKE 60FPS CANVAS DEMO RENDERERS (ONE PER MODE!)
  // ===========================================================================
  function drawGridBg(ctx, W, H, accent) {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#050b18');
    bg.addColorStop(1, '#0b162d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(148, 210, 255, 0.06)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let x = 0; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.52, 10, W * 0.5, H * 0.52, W * 0.55);
    glow.addColorStop(0, accent + '26');
    glow.addColorStop(1, 'rgba(5,11,24,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  function drawBadge(ctx, x, y, text, color, bg = 'rgba(6,12,24,0.88)') {
    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 16, ph = 22;
    ctx.fillStyle = bg;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - pw / 2, y - ph / 2, pw, ph, 99);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  // 1) GRAND TOUR MONDIAL — 3D Rotating Holographic Earth + Golden Flight Arcs + Live Pin Hits!
  function renderGrandTourDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#38BDF8');
    const cx = W * 0.5, cy = H * 0.52, R = Math.min(W * 0.34, H * 0.41);

    // Outer luminous atmosphere halo
    const halo = ctx.createRadialGradient(cx, cy, R * 0.85, cx, cy, R * 1.32);
    halo.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2); ctx.fill();

    // Globe sphere base
    const sg = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    sg.addColorStop(0, '#102d54');
    sg.addColorStop(0.7, '#091a36');
    sg.addColorStop(1, '#040b18');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Rotating 3D dot-lattice meridians/parallels
    const rot = tSec * 0.42;
    const cosY = Math.cos(rot), sinY = Math.sin(rot);
    for (let lat = -60; lat <= 60; lat += 20) {
      for (let lon = 0; lon < 360; lon += 18) {
        const phi = ((90 - lat) * Math.PI) / 180;
        const th = (lon * Math.PI) / 180;
        const x = Math.sin(phi) * Math.cos(th);
        const y = Math.cos(phi);
        const z = Math.sin(phi) * Math.sin(th);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        if (z1 < -0.1) continue;
        const al = 0.16 + 0.44 * ((z1 + 1) * 0.5);
        ctx.fillStyle = `rgba(110, 231, 183, ${al})`;
        ctx.beginPath();
        ctx.arc(cx + x1 * R * 0.94, cy + y * R * 0.94, 1.3 + z1 * 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4 Iconic Tour Cities projected cleanly on the globe face
    const stops = [
      { label: 'PARIS', x: cx - R * 0.48, y: cy - R * 0.32 },
      { label: 'LE CAIRE', x: cx + R * 0.08, y: cy - R * 0.04 },
      { label: 'TOKYO', x: cx + R * 0.62, y: cy - R * 0.24 },
      { label: 'RIO', x: cx - R * 0.28, y: cy + R * 0.42 }
    ];

    const legDur = 2.0;
    const cycleT = tSec % (legDur * stops.length);
    const activeLeg = Math.floor(cycleT / legDur);
    const legP = (cycleT % legDur) / legDur;

    // Draw completed + active golden 3D flight arcs!
    for (let i = 0; i < stops.length; i++) {
      const a = stops[i];
      const b = stops[(i + 1) % stops.length];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5 - 38;

      if (i < activeLeg) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      } else if (i === activeLeg) {
        // Animated drawing arc + glowing plane head!
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        const segs = 28;
        const maxS = Math.max(1, Math.floor(segs * legP));
        for (let s = 0; s <= maxS; s++) {
          const u = (s / segs) * legP;
          const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
          const py = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
          if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        const u = legP;
        const jx = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
        const jy = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(jx, jy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(jx, jy, 8 + Math.sin(tSec * 12) * 2, 0, Math.PI * 2); ctx.stroke();

        // Impact shockwave when reaching destination!
        if (legP > 0.78) {
          const sp = (legP - 0.78) / 0.22;
          ctx.strokeStyle = `rgba(204, 255, 0, ${1 - sp})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(b.x, b.y, 6 + sp * 28, 0, Math.PI * 2); ctx.stroke();
          drawBadge(ctx, b.x, b.y - 24, '🎯 BULLSEYE +2 200', '#CCFF00');
        }
      }
    }

    // Draw glowing city pins
    stops.forEach((st, idx) => {
      const hit = idx <= activeLeg;
      ctx.fillStyle = hit ? '#facc15' : '#38bdf8';
      ctx.beginPath(); ctx.arc(st.x, st.y, hit ? 5.2 : 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#e2e8f0';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, st.x, st.y + 15);
    });

    drawBadge(ctx, W * 0.5, 22, '✈️ ROUTE AÉRIENNE 3D PERSISTANTE', '#FACC15');
  }

  // 2) FRAPPE MISSILE 3D — SUNLIT DAYLIGHT VALLEY + REAL OBSTACLES + FIRE-CUBE MISSILE!
  function renderMissileDemo(ctx, W, H, tSec) {
    // Bright sunlit daylight blue sky gradient!
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#5fb6f2');
    sky.addColorStop(0.68, '#9cd8fb');
    sky.addColorStop(1, '#256d2c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Puffy white daylight clouds
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 190 + tSec * 12) % (W + 100)) - 50;
      const cy = 30 + (i % 2) * 20;
      ctx.fillRect(cx, cy, 56, 12);
    }

    // Lush green flat valley ground + paved gray central road!
    const groundY = H * 0.78;
    ctx.fillStyle = '#2d7a36';
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(0, groundY + 4, W, 8);

    const baseAx = W * 0.10, baseBx = W * 0.90;
    const cycle = tSec % 9.0;
    const act = cycle < 3.0 ? 1 : cycle < 6.0 ? 2 : 3;
    const p = (cycle % 3.0) / 3.0;

    // REAL 3D-style obstacles across the valley (Bridge Arch, Fly-through House, Spinning Wind Turbine!)
    // 1) Highway Bridge Arch
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(W * 0.30 - 5, groundY - 46, 10, 46);
    ctx.fillRect(W * 0.30 + 28, groundY - 46, 10, 46);
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(W * 0.30 - 9, groundY - 54, 52, 10);

    // 2) Fly-Through Village House (gray walls + open center + pitched roof!)
    const hx = W * 0.50;
    ctx.fillStyle = '#9ca3af';
    ctx.fillRect(hx - 24, groundY - 38, 12, 38);
    ctx.fillRect(hx + 12, groundY - 38, 12, 38);
    ctx.fillStyle = '#1f2937';
    ctx.fillRect(hx - 12, groundY - 30, 24, 30); // open fly-through corridor!
    ctx.fillStyle = '#4b5563';
    ctx.beginPath(); ctx.moveTo(hx - 28, groundY - 38); ctx.lineTo(hx, groundY - 58); ctx.lineTo(hx + 28, groundY - 38); ctx.closePath(); ctx.fill();

    // 3) Spinning Wind Turbine!
    const wx = W * 0.69, wy = groundY - 46;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(wx - 2.5, wy, 5, 46);
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(tSec * 2.2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-24, -2.5, 48, 5);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-2.5, -24, 5, 48);
    ctx.restore();

    // Golden Stunt Boost Ring right inside the arch!
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(W * 0.30 + 14, groundY - 24, 6, 16, 0, 0, Math.PI * 2); ctx.stroke();

    // Base Alpha (Left — Blue) & Base Omega (Right — Red 5 Targets incl. Tank!)
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(baseAx - 24, groundY - 4, 48, 6);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i === 0 ? '#4d5d42' : '#0284c7';
      ctx.fillRect(baseAx - 20 + i * 9, groundY - 14 - (i === 2 ? 7 : 0), 7, 12 + (i === 2 ? 7 : 0));
    }

    const aliveEnemy = act === 1 ? 5 : act === 2 ? (p > 0.68 ? 1 : 5) : (p > 0.72 ? 0 : 1);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(baseBx - 24, groundY - 4, 48, 6);
    for (let i = 0; i < 5; i++) {
      const dead = (act === 2 && p > 0.68 && i !== 2) || (act === 3 && (i !== 2 || p > 0.72));
      ctx.fillStyle = dead ? 'rgba(30,41,59,0.5)' : i === 0 ? '#4d5d42' : '#ef4444';
      const bh = dead ? 3 : 12 + (i === 2 ? 8 : 0);
      ctx.fillRect(baseBx - 20 + i * 9, groundY - bh - 4, 7, bh);
    }
    ctx.font = '800 10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('TA BASE (5/5)', baseAx, groundY + 19);
    ctx.fillText(`ENNEMI (${aliveEnemy}/5)`, baseBx, groundY + 19);

    // Helper: chunky missile with billowing orange voxel fire cubes!
    const drawVoxelMissile = (mx, my, col = '#f97316') => {
      for (let f = 1; f <= 7; f++) {
        const sz = 4 + (f % 3) * 2;
        ctx.fillStyle = f < 3 ? '#facc15' : f < 6 ? '#f97316' : '#ef4444';
        ctx.fillRect(mx - f * 7 - sz * 0.5, my + Math.sin(f * 2 + tSec * 18) * 3 - sz * 0.5, sz, sz);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(mx - 6, my - 3.5, 13, 7);
      ctx.fillStyle = col;
      ctx.fillRect(mx - 8, my - 6, 4, 12);
    };

    if (act === 1) {
      drawBadge(ctx, W * 0.5, 22, 'PHASE 1 • SLALOM MAISONS, PONT & TURBO ⚡', '#FACC15');
      const mx = baseAx + (baseBx - baseAx) * p;
      const my = groundY - 22 - Math.sin(p * Math.PI * 2) * 22;
      drawVoxelMissile(mx, my);
      drawBadge(ctx, mx, my - 24, p < 0.45 ? '⚡ ANNEAU STUNT +70⚡' : '🏘️ TRAVERSÉE STUNT !', '#CCFF00');
    } else if (act === 2) {
      drawBadge(ctx, W * 0.5, 22, 'PHASE 2 • SPLIT MIRV ×4 OGIVES [F]', '#FACC15');
      const splitX = W * 0.60, splitY = groundY - 76;
      if (p < 0.42) {
        const u = p / 0.42;
        drawVoxelMissile(baseAx + (splitX - baseAx) * u, groundY - 22 - u * 54, '#facc15');
      } else if (p < 0.72) {
        const u = (p - 0.42) / 0.30;
        [-18, -8, 8, 18].forEach((dx) => {
          const wx2 = splitX + (baseBx + dx - splitX) * u;
          const wy2 = splitY + (groundY - 10 - splitY) * (u * u);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(wx2 - 3, wy2 - 3, 6, 6);
          ctx.fillStyle = '#f97316';
          ctx.fillRect(wx2 - 7, wy2 - 6, 5, 5);
        });
        drawBadge(ctx, splitX, splitY - 18, '💣 SPLIT ×4 !', '#FACC15');
      } else {
        const ep = (p - 0.72) / 0.28;
        [-16, -6, 8, 18].forEach((dx) => {
          ctx.fillStyle = `rgba(249, 115, 22, ${1 - ep})`;
          ctx.fillRect(baseBx + dx - 10 * ep - 5, groundY - 24 - 16 * ep, 10 + 20 * ep, 10 + 20 * ep);
        });
        drawBadge(ctx, baseBx - 28, groundY - 56, '💥 4 CIBLES EXPLOSÉES !', '#CCFF00');
      }
    } else {
      drawBadge(ctx, W * 0.5, 22, 'PHASE 3 • BOUCLIER [B] & FINITION NUKE ☢️', '#00F5D4');
      ctx.fillStyle = 'rgba(0, 245, 212, 0.24)';
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(baseAx, groundY, 36, Math.PI, 0); ctx.fill(); ctx.stroke();
      drawBadge(ctx, baseAx + 20, groundY - 48, '🛡️ BOUCLIER [B]', '#00F5D4');

      if (p < 0.72) {
        const u = p / 0.72;
        drawVoxelMissile(baseAx + (baseBx - baseAx) * u, groundY - 24 - Math.sin(u * Math.PI) * 76, '#ef4444');
      } else {
        const ep = (p - 0.72) / 0.28;
        ctx.fillStyle = `rgba(250, 204, 21, ${0.95 - ep * 0.7})`;
        ctx.beginPath(); ctx.arc(baseBx, groundY - 28, 12 + ep * 36, 0, Math.PI * 2); ctx.fill();
        drawBadge(ctx, baseBx - 24, groundY - 72, '☢️ VICTOIRE 5/5 !', '#CCFF00');
      }
    }
  }

  // 3) CHASSE AU TRÉSOR 3D — 3-Probe Hot/Cold Compass Triangulation Demo!
  function renderChasseDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#FACC15');
    const tx = W * 0.66, ty = H * 0.48;
    const cycle = tSec % 6.0;

    // Radar sweep rings
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.lineWidth = 1.2;
    [35, 75, 120].forEach((r) => {
      ctx.beginPath(); ctx.arc(tx, ty, r, 0, Math.PI * 2); ctx.stroke();
    });

    const probes = [
      { at: 0.4, x: W * 0.24, y: H * 0.66, col: '#38BDF8', txt: '🧊 #1 • 4 200 km ↗' },
      { at: 2.0, x: W * 0.48, y: H * 0.56, col: '#FF8A3D', txt: '🔥 #2 • 680 km ↗' },
      { at: 3.6, x: tx, y: ty, col: '#CCFF00', txt: '💎 #3 • TRÉSOR ! +700' }
    ];

    probes.forEach((pr, idx) => {
      if (cycle < pr.at) return;
      const age = cycle - pr.at;
      if (idx > 0) {
        const prev = probes[idx - 1];
        ctx.strokeStyle = 'rgba(255,255,255,0.25)';
        ctx.setLineDash([5, 5]);
        ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(pr.x, pr.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = pr.col;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 7 + Math.min(1, age) * 14, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pr.col;
      ctx.beginPath(); ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2); ctx.fill();
      drawBadge(ctx, pr.x, pr.y - 24, pr.txt, pr.col);
    });
  }

  // 4) SURVIE BATTLE ROYALE — Escalating Solar Zone + Bullseye +400 HP Siphon!
  function renderSurvivalDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#F43F8E');
    const cx = W * 0.5, cy = H * 0.48;
    const cycle = tSec % 6.0;
    const isHeal = cycle > 3.2;

    const ringR = 76 - (cycle % 3.2) * 12;
    ctx.strokeStyle = isHeal ? '#34D399' : '#F43F8E';
    ctx.lineWidth = 4;
    ctx.shadowColor = isHeal ? '#34D399' : '#F43F8E';
    ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(26, ringR), 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;

    // Live HP Bar inside stage
    const barW = W * 0.56, barX = cx - barW / 2, barY = H * 0.78;
    const hpRatio = isHeal ? Math.min(0.95, 0.58 + (cycle - 3.2) * 0.2) : Math.max(0.55, 0.92 - cycle * 0.14);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(barX, barY, barW, 14);
    ctx.fillStyle = isHeal ? '#34D399' : '#F43F8E';
    ctx.fillRect(barX, barY, barW * hpRatio, 14);

    if (isHeal) {
      drawBadge(ctx, cx, cy, '🎯 BULLSEYE • SIPHON +400 HP', '#34D399');
    } else {
      drawBadge(ctx, cx, cy, '☀️ ZONE SOLAIRE ×2.2 • -850 HP', '#F43F8E');
    }
  }

  // 5) DUEL ESPORT — 5 Tactical Powerups + Orbital Compass Beam!
  function renderDuelDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#CCFF00');
    const cx = W * 0.5, cy = H * 0.52;
    const ang = tSec * 1.4;

    // Radar sweep + Compass beam
    ctx.strokeStyle = 'rgba(204, 255, 0, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#00F5D4';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 76, cy + Math.sin(ang) * 76); ctx.stroke();

    drawBadge(ctx, W * 0.25, H * 0.30, '📡 RADAR [Q]', '#38BDF8');
    drawBadge(ctx, W * 0.75, H * 0.30, '🧭 COMPAS 3D [T]', '#00F5D4');
    drawBadge(ctx, W * 0.25, H * 0.74, '⚡ ALL-IN ×2 [W]', '#FACC15');
    drawBadge(ctx, W * 0.75, H * 0.74, '👾 FRAPPE EMP [R]', '#FF4655');
    drawBadge(ctx, cx, 22, '🏆 PREMIER À 5 MANCHES', '#CCFF00');
  }

  // 6) EXPLORATEUR PHOTO — Optical Viewfinder Focus + Eagle Eye!
  function renderPhotoDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#FF8A3D');
    const cx = W * 0.5, cy = H * 0.50;
    const scan = Math.sin(tSec * 2.5) * 24;

    // Camera focus brackets
    const bw = 180, bh = 104, br = 18;
    ctx.strokeStyle = '#FF8A3D';
    ctx.lineWidth = 3;
    const corners = [
      [cx - bw / 2, cy - bh / 2, 1, 1],
      [cx + bw / 2, cy - bh / 2, -1, 1],
      [cx - bw / 2, cy + bh / 2, 1, -1],
      [cx + bw / 2, cy + bh / 2, -1, -1]
    ];
    corners.forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * br, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * br);
      ctx.stroke();
    });

    // Scanning lens laser line
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - bw / 2 + 8, cy + scan); ctx.lineTo(cx + bw / 2 - 8, cy + scan); ctx.stroke();

    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const glyphs = ['🗼', '🏔️', '🏳️', '🗺️'];
    ctx.fillText(glyphs[Math.floor(tSec / 1.4) % glyphs.length], cx, cy);

    drawBadge(ctx, cx, H * 0.84, '🦅 ŒIL DE LYNX (< 150 km) • +500 PTS', '#FACC15');
  }

  // 7) BLITZ SURCHARGE — 8s Arc Chrono + Overdrive ×2.5 + +2s Bullseye!
  function renderBlitzDemo(ctx, W, H, tSec) {
    drawGridBg(ctx, W, H, '#FF3B30');
    const cx = W * 0.5, cy = H * 0.52, R = 56;
    const rem = 8 - ((tSec * 1.4) % 8);
    const pct = rem / 8;

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = pct < 0.35 ? '#FF3B30' : '#FACC15';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();

    ctx.font = '900 italic 30px "Barlow Condensed", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${rem.toFixed(1)}s`, cx, cy);

    const mult = (1 + (Math.floor(tSec) % 4) * 0.5).toFixed(1);
    drawBadge(ctx, W * 0.24, cy, `🔥 OVERDRIVE ×${mult}`, '#FACC15');
    drawBadge(ctx, W * 0.76, cy, '⏱️ +2s BULLSEYE', '#CCFF00');
  }

  const DEMO_RENDERERS = {
    grand_tour: renderGrandTourDemo,
    missile: renderMissileDemo,
    chasse: renderChasseDemo,
    survival: renderSurvivalDemo,
    duel: renderDuelDemo,
    geophoto: renderPhotoDemo,
    blitz: renderBlitzDemo
  };

  // ===========================================================================
  // MAIN BRIEFING OVERLAY CONTROLLER
  // ===========================================================================
  class ModeBriefingEngine {
    constructor() {
      this.active = false;
      this.rafId = null;
      this.finishTimer = null;
      this.onComplete = null;
      this.startMs = 0;
      this.durationMs = 7000;
      this.currentModeId = null;
      this._onKey = (e) => {
        if (!this.active) return;
        if (e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          this.skip();
        }
      };
    }

    show({ modeId, isPreview = false, canSkip = true, onDone }) {
      const cfg = BRIEFINGS[modeId];
      const ov = document.getElementById('mode-briefing-overlay');
      if (!cfg || !ov) {
        if (onDone) onDone();
        return;
      }

      this.stop(false);
      this.active = true;
      this.currentModeId = modeId;
      this.onComplete = onDone || null;
      this.durationMs = cfg.durationMs || 7000;
      this.startMs = performance.now();

      const launchNum = isPreview ? null : recordShown(modeId);

      // Populate clean DA card
      ov.style.setProperty('--mb-accent', cfg.accent);
      ov.style.setProperty('--mb-accent2', cfg.accent2 || cfg.accent);
      ov.classList.remove('hidden');

      const badgeEl = document.getElementById('mb-count-badge');
      if (badgeEl) {
        badgeEl.textContent = isPreview ? 'APERÇU DU MODE' : `BRIEFING ${Math.min(launchNum, MAX_AUTO_SHOWS)}/${MAX_AUTO_SHOWS}`;
      }
      const kickEl = document.getElementById('mb-kicker');
      if (kickEl) kickEl.textContent = cfg.kicker;
      const titleEl = document.getElementById('mb-title');
      if (titleEl) titleEl.textContent = `${cfg.icon} ${cfg.title}`;
      const goalEl = document.getElementById('mb-goal');
      if (goalEl) goalEl.textContent = cfg.goal;

      const stepsEl = document.getElementById('mb-steps');
      if (stepsEl) {
        stepsEl.innerHTML = (cfg.steps || [])
          .map(
            (st) => `
            <div class="mb-step">
              <div class="mb-step-num">${st.num}</div>
              <div>
                <div class="mb-step-title">${st.title}</div>
                <div class="mb-step-text">${st.text}</div>
              </div>
            </div>`
          )
          .join('');
      }

      // Parallel Showcase (featured on Grand Tour & Missile 3D!)
      const parWrap = document.getElementById('mb-parallel-wrap');
      const parTitle = document.getElementById('mb-parallel-title');
      const parGrid = document.getElementById('mb-parallel-grid');
      if (parWrap && parGrid && Array.isArray(cfg.parallelItems) && cfg.parallelItems.length > 0) {
        parWrap.classList.remove('hidden');
        if (parTitle) parTitle.textContent = cfg.parallelTitle || '';
        parGrid.innerHTML = cfg.parallelItems
          .map(
            (it, idx) => `
            <div class="mb-par-item" data-par-idx="${idx}">
              <span class="mb-par-ico">${it.ico}</span>
              <div>
                <div class="mb-par-name">${it.name}</div>
                <div class="mb-par-desc">${it.desc}</div>
              </div>
            </div>`
          )
          .join('');
      } else if (parWrap) {
        parWrap.classList.add('hidden');
      }

      const skipBtn = document.getElementById('btn-mb-skip');
      if (skipBtn) {
        skipBtn.classList.toggle('hidden', !canSkip);
        skipBtn.textContent = isPreview ? 'Fermer ✕' : 'Lancer maintenant ▶';
        skipBtn.onclick = () => this.skip();
      }

      // Silky GSAP 3 Staggered Entrance!
      const card = document.getElementById('mb-card');
      if (global.gsap && card) {
        global.gsap.killTweensOf(card);
        global.gsap.fromTo(card, { opacity: 0, y: 24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: 'power3.out' });
        const kids = card.querySelectorAll('.mb-step, .mb-par-item');
        if (kids.length) {
          global.gsap.fromTo(kids, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.055, delay: 0.12, ease: 'power2.out' });
        }
      }

      // Start 60FPS live animated canvas demo!
      const cvs = document.getElementById('mb-demo-canvas');
      const ctx = cvs ? cvs.getContext('2d') : null;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const drawFn = DEMO_RENDERERS[modeId] || renderGrandTourDemo;
      const barFill = document.getElementById('mb-auto-fill');
      const autoLbl = document.getElementById('mb-auto-lbl');

      const tick = (now) => {
        if (!this.active) return;
        this.rafId = requestAnimationFrame(tick);
        const elapsedMs = now - this.startMs;
        const tSec = elapsedMs / 1000;

        if (cvs && ctx) {
          const rect = cvs.getBoundingClientRect();
          const W = Math.max(320, Math.round(rect.width || 620));
          const H = Math.max(180, Math.round(rect.height || 230));
          if (cvs.width !== Math.round(W * dpr) || cvs.height !== Math.round(H * dpr)) {
            cvs.width = Math.round(W * dpr);
            cvs.height = Math.round(H * dpr);
          }
          ctx.save();
          ctx.scale(dpr, dpr);
          drawFn(ctx, W, H, tSec);
          ctx.restore();
        }

        // Sync cycling parallel item spotlight!
        if (parGrid && cfg.parallelItems && cfg.parallelItems.length) {
          const hiIdx = Math.floor(tSec / 1.35) % cfg.parallelItems.length;
          parGrid.querySelectorAll('.mb-par-item').forEach((el, idx) => {
            el.classList.toggle('is-highlight', idx === hiIdx);
          });
        }

        // Auto-launch progress bar & countdown!
        const frac = Math.min(1, elapsedMs / this.durationMs);
        if (barFill) barFill.style.width = `${(frac * 100).toFixed(1)}%`;
        const remSec = Math.max(0, Math.ceil((this.durationMs - elapsedMs) / 1000));
        if (autoLbl) {
          autoLbl.textContent = isPreview
            ? `FERMETURE AUTOMATIQUE DANS ${remSec}s`
            : `LANCEMENT AUTOMATIQUE DANS ${remSec}s…`;
        }

        if (elapsedMs >= this.durationMs) {
          this.stop(true);
        }
      };
      this.rafId = requestAnimationFrame(tick);
      window.addEventListener('keydown', this._onKey);
    }

    skip() {
      if (!this.active) return;
      this.stop(true);
    }

    stop(fireCallback = false) {
      this.active = false;
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      window.removeEventListener('keydown', this._onKey);
      const ov = document.getElementById('mode-briefing-overlay');
      if (ov) ov.classList.add('hidden');
      const cb = this.onComplete;
      this.onComplete = null;
      if (fireCallback && cb) cb();
    }
  }

  global.TBBriefing = {
    BRIEFINGS,
    MAX_AUTO_SHOWS,
    getSeenCount,
    shouldShow,
    recordShown,
    ModeBriefingEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
