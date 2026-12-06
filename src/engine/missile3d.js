// ============================================================================
// TERRA BREAKER 3D v19.0 — FRAPPE MISSILE 3D (ARCHI-COMPLET 1V1 STUNT WARFARE)
// 4 Missile Classes (Croisière Stunt, Hypersonique Mach 6, MIRV x4 Ogives,
// Ogive Thermonucléaire), Stunt Boost Rings, Low-Altitude Ras-Mottes Combo,
// 360° Barrel Roll + Chaff Flares [E], MIRV Split / Dive Lock [F], Base Energy
// Shield Dome [B], Emergency Repair [R], Orbital Supply Crates, EMP Storms,
// Strategic 5-Building Bonuses, Live World Radar Minimap, Solo AI & 1v1 P2P!
// ============================================================================
(function (global) {
  'use strict';

  const PLANET_R = 42;
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  const THEATERS = {
    paris_tokyo: {
      id: 'paris_tokyo',
      label: '🇫🇷 Paris ↔ 🇯🇵 Tokyo',
      a: { name: 'BASE PARIS', lat: 48.85, lon: 2.35 },
      b: { name: 'BASE TOKYO', lat: 35.68, lon: 139.69 }
    },
    ny_sydney: {
      id: 'ny_sydney',
      label: '🇺🇸 New York ↔ 🇦🇺 Sydney',
      a: { name: 'BASE NEW YORK', lat: 40.71, lon: -74.01 },
      b: { name: 'BASE SYDNEY', lat: -33.87, lon: 151.21 }
    },
    cairo_rio: {
      id: 'cairo_rio',
      label: '🇪🇬 Le Caire ↔ 🇧🇷 Rio',
      a: { name: 'BASE LE CAIRE', lat: 30.04, lon: 31.24 },
      b: { name: 'BASE RIO', lat: -22.91, lon: -43.17 }
    },
    moscow_lima: {
      id: 'moscow_lima',
      label: '🇷🇺 Moscou ↔ 🇵🇪 Lima',
      a: { name: 'BASE MOSCOU', lat: 55.75, lon: 37.62 },
      b: { name: 'BASE LIMA', lat: -12.05, lon: -77.04 }
    }
  };

  const MISSILE_TYPES = {
    cruise: {
      id: 'cruise',
      keyNum: '1',
      icon: '🚀',
      name: 'Croisière Stunt',
      short: 'Stunt Agile',
      cost: 0,
      baseSpeed: 14.8,
      boostSpeed: 26.2,
      turnRate: 1.78,
      pitchRate: 1.55,
      fuelSec: 42,
      directDmg: 150,
      splashDmg: 105,
      splashR: 3.7,
      hp: 100,
      color: '#38BDF8',
      scale: 1.0,
      specialLabel: 'Piqué Verrouillé [F]'
    },
    hyper: {
      id: 'hyper',
      keyNum: '2',
      icon: '⚡',
      name: 'Hypersonique',
      short: 'Mach 6 Express',
      cost: 150,
      baseSpeed: 22.0,
      boostSpeed: 34.5,
      turnRate: 1.38,
      pitchRate: 1.3,
      fuelSec: 34,
      directDmg: 195,
      splashDmg: 120,
      splashR: 3.9,
      hp: 110,
      color: '#00F5D4',
      scale: 1.05,
      specialLabel: 'Piqué Mach 7 [F]'
    },
    mirv: {
      id: 'mirv',
      keyNum: '3',
      icon: '💣',
      name: 'MIRV ×4 Ogives',
      short: 'Split 4 Cibles',
      cost: 220,
      baseSpeed: 13.8,
      boostSpeed: 23.5,
      turnRate: 1.52,
      pitchRate: 1.4,
      fuelSec: 42,
      directDmg: 135,
      splashDmg: 95,
      splashR: 3.4,
      hp: 115,
      color: '#FACC15',
      scale: 1.15,
      specialLabel: 'Séparer ×4 Ogives [F]'
    },
    nuke: {
      id: 'nuke',
      keyNum: '4',
      icon: '☢️',
      name: 'Thermonucléaire',
      short: 'Méga-Explosion',
      cost: 360,
      baseSpeed: 11.8,
      boostSpeed: 19.8,
      turnRate: 1.24,
      pitchRate: 1.15,
      fuelSec: 46,
      directDmg: 260,
      splashDmg: 215,
      splashR: 6.8,
      hp: 150,
      color: '#FF4655',
      scale: 1.38,
      specialLabel: 'Piqué Nucléaire [F]'
    }
  };

  // Each building gives a real strategic passive while standing!
  const BUILDING_DEFS = [
    { key: 'radar', icon: '📡', name: 'Tour Radar', perk: 'Radar ennemi + SAM', maxHp: 110, offX: -2.25, offZ: -1.45, hitR: 1.6 },
    { key: 'reactor', icon: '⚡', name: 'Réacteur', perk: '+100% Énergie/s', maxHp: 140, offX: 2.35, offZ: -1.35, hitR: 1.8 },
    { key: 'hangar', icon: '🏭', name: 'Hangar Blindé', perk: 'Relance rapide', maxHp: 130, offX: -2.15, offZ: 1.85, hitR: 1.85 },
    { key: 'flak', icon: '🛡️', name: 'Tourelle DCA', perk: 'Défense Flak/SAM', maxHp: 115, offX: 2.25, offZ: 1.95, hitR: 1.6 },
    { key: 'hq', icon: '🏛️', name: 'QG Commandement', perk: 'Centre névralgique', maxHp: 180, offX: 0.0, offZ: 0.1, hitR: 2.1 }
  ];

  function latLonToVec3(lat, lon, r = PLANET_R) {
    const phi = (90 - lat) * DEG2RAD;
    const theta = (lon + 180) * DEG2RAD;
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta)
    );
  }

  function vec3ToLatLon(v) {
    const n = v.clone().normalize();
    const lat = Math.asin(Math.max(-1, Math.min(1, n.y))) * RAD2DEG;
    const theta = Math.atan2(n.z, -n.x);
    let lon = theta * RAD2DEG - 180;
    if (lon < -180) lon += 360;
    if (lon > 180) lon -= 360;
    return { lat, lon };
  }

  function surfaceFrame(normal) {
    const up = normal.clone().normalize();
    const ref = Math.abs(up.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const east = new THREE.Vector3().crossVectors(ref, up).normalize();
    const north = new THREE.Vector3().crossVectors(up, east).normalize();
    return { up, east, north };
  }

  function buildEarthCanvas(worldMap, W = 2048, H = 1024) {
    const cvs = document.createElement('canvas');
    cvs.width = W;
    cvs.height = H;
    const ctx = cvs.getContext('2d');

    const og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0, '#071528');
    og.addColorStop(0.24, '#0a2342');
    og.addColorStop(0.5, '#0c3059');
    og.addColorStop(0.76, '#0a2342');
    og.addColorStop(1, '#071324');
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, W, H);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = Math.max(0.6, W / 2048);
    for (let lon = -180; lon <= 180; lon += 15) {
      const x = ((lon + 180) / 360) * W;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = ((90 - lat) / 180) * H;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    if (worldMap && typeof worldMap.values === 'function') {
      ctx.lineJoin = 'round';
      for (const geom of worldMap.values()) {
        if (!geom || !geom.polygons) continue;
        for (const poly of geom.polygons) {
          const outer = poly[0];
          if (!outer || outer.length < 3) continue;
          ctx.beginPath();
          let prevX = null;
          for (let i = 0; i < outer.length; i++) {
            const lon = outer[i][0], lat = outer[i][1];
            const x = ((lon + 180) / 360) * W;
            const y = ((90 - lat) / 180) * H;
            if (i === 0 || (prevX !== null && Math.abs(x - prevX) > W * 0.45)) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            prevX = x;
          }
          ctx.closePath();
          ctx.fillStyle = '#194a46';
          ctx.fill();
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.48)';
          ctx.lineWidth = Math.max(0.7, W / 1800);
          ctx.stroke();
        }
      }
    }
    return cvs;
  }

  class MissileAudio {
    constructor(parentSound) {
      this.parentSound = parentSound;
      this.ctx = null;
      this.engineGain = null;
      this.engineOsc = null;
      this.engineFilter = null;
      this._started = false;
    }

    _ensureCtx() {
      if (this.parentSound && this.parentSound.muted) return null;
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    }

    startEngine() {
      const ctx = this._ensureCtx();
      if (!ctx || this._started) return;
      this._started = true;
      try {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 65;
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        gain.gain.value = 0.032;
        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        osc.start();
        this.engineOsc = osc; this.engineFilter = filter; this.engineGain = gain;
      } catch {}
    }

    updateEngine(speedRatio, boosting, flying) {
      if (!this.engineGain || !this.ctx) return;
      const muted = Boolean(this.parentSound && this.parentSound.muted);
      const t = this.ctx.currentTime;
      const targetGain = muted || !flying ? 0.0001 : boosting ? 0.072 : 0.032;
      const targetFreq = 56 + Math.max(0, speedRatio) * 62 + (boosting ? 46 : 0);
      const targetCut = boosting ? 860 : 280 + Math.max(0, speedRatio) * 260;
      this.engineGain.gain.setTargetAtTime(targetGain, t, 0.07);
      this.engineOsc.frequency.setTargetAtTime(targetFreq, t, 0.07);
      this.engineFilter.frequency.setTargetAtTime(targetCut, t, 0.07);
    }

    playTone(f1, f2, dur = 0.28, type = 'triangle', vol = 0.12) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f1, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.03);
    }

    playLaunch() { this.playTone(105, 440, 0.36, 'triangle', 0.14); }
    playFlare() { this.playTone(900, 320, 0.22, 'sawtooth', 0.10); }
    playShield() { this.playTone(220, 680, 0.45, 'sine', 0.14); }
    playRepair() { this.playTone(360, 820, 0.36, 'sine', 0.11); }
    playSplit() { this.playTone(620, 190, 0.32, 'square', 0.12); }

    playRingBoost(combo = 1) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const mult = 1 + Math.min(4, combo - 1) * 0.12;
      const t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * mult, t + idx * 0.042);
        g.gain.setValueAtTime(0.085, t + idx * 0.042);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.042 + 0.22);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + idx * 0.042); osc.stop(t + idx * 0.042 + 0.24);
      });
    }

    playExplosion(scale = 1) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const dur = scale >= 1.5 ? 1.4 : scale >= 1 ? 0.85 : 0.42;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(scale >= 1.5 ? 95 : 115, t);
      osc.frequency.exponentialRampToValueAtTime(18, t + dur);
      g.gain.setValueAtTime(Math.min(0.42, 0.22 * scale), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.05);

      const nDur = Math.min(1.1, dur * 0.85);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * nDur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.34));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(scale >= 1.5 ? 1600 : 1100, t);
      filt.frequency.exponentialRampToValueAtTime(95, t + nDur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.35, 0.2 * scale), t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + nDur);
      src.connect(filt); filt.connect(ng); ng.connect(ctx.destination);
      src.start(t);
    }

    stop() {
      try { this.engineOsc && this.engineOsc.stop(); } catch {}
      try { this.ctx && this.ctx.close(); } catch {}
      this.ctx = null; this.engineOsc = null; this.engineGain = null; this._started = false;
    }
  }

  class MissileDuelEngine {
    constructor(containerEl, worldMap, sound) {
      this.container = containerEl;
      this.worldMap = worldMap;
      this.sound = sound;
      this.running = false;

      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this.rafId = null;
      this.audio = null;

      this.opts = null;
      this.mySide = 'a';
      this.enemySide = 'b';
      this.isSoloAI = true;
      this.theater = THEATERS.paris_tokyo;

      this.bases = { a: null, b: null };
      this.stuntRings = [];
      this.supplyCrates = [];
      this.empStorms = [];
      this.explosions = [];
      this.flakBolts = [];
      this.samMissiles = [];
      this.flares = [];
      this.mirvWarheads = [];
      this.trailPoints = [];
      this.enemyTrailPoints = [];

      this.myMissile = null;
      this.enemyMissile = null;
      this.myMissileMesh = null;
      this.enemyMissileMesh = null;
      this.myTrailLine = null;
      this.enemyTrailLine = null;

      // Arsenal, Energy & Active Gadgets
      this.energy = 140;
      this.enemyEnergy = 140;
      this.selectedMissileType = 'cruise';
      this.flareCooldown = 0;
      this.shieldCooldown = 0;
      this.repairCooldown = 0;
      this.empScrambleTimer = 0;
      this.skimAccum = 0;
      this.stuntCombo = 0;
      this.stuntComboTimer = 0;

      // Minimap cache
      this.minimapBg = null;
      this.minimapCtx = null;

      this.keys = {};
      this.mouseSteerX = 0;
      this.mouseSteerY = 0;
      this.mouseDragging = false;
      this.camMode = 'chase';
      this.camPosSmooth = new THREE.Vector3();
      this.camUpSmooth = new THREE.Vector3(0, 1, 0);
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.impactCam = null;

      this.matchEnded = false;
      this.winnerSide = null;
      this.myLaunches = 0;
      this.myHits = 0;
      this.myRingsHit = 0;
      this.myCratesHit = 0;
      this.lastNetSendMs = 0;
      this.lastFrameMs = 0;

      this._onKeyDown = (e) => this._handleKey(e, true);
      this._onKeyUp = (e) => this._handleKey(e, false);
      this._onResize = () => this._handleResize();
      this._onMouseDown = (e) => {
        if (e.target !== this.renderer?.domElement) return;
        if (e.button === 0) this.mouseDragging = true;
        else if (e.button === 2) { e.preventDefault(); this._triggerSpecialAction(); }
      };
      this._onMouseUp = () => { this.mouseDragging = false; this.mouseSteerX = 0; this.mouseSteerY = 0; };
      this._onMouseMove = (e) => this._handleMouseMove(e);
      this._onContextMenu = (e) => { if (e.target === this.renderer?.domElement) e.preventDefault(); };
    }

    start(opts = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') return;

      this.opts = opts;
      this.running = true;
      this.matchEnded = false;
      this.winnerSide = null;
      this.keys = {};
      this.camMode = 'chase';
      this.energy = 140;
      this.enemyEnergy = 140;
      this.selectedMissileType = 'cruise';
      this.flareCooldown = 0;
      this.shieldCooldown = 0;
      this.repairCooldown = 0;
      this.empScrambleTimer = 0;
      this.stuntCombo = 0;
      this.stuntComboTimer = 0;
      this.skimAccum = 0;
      this.myLaunches = 0;
      this.myHits = 0;
      this.myRingsHit = 0;
      this.myCratesHit = 0;
      this.impactCam = null;
      this.explosions = [];
      this.flakBolts = [];
      this.samMissiles = [];
      this.flares = [];
      this.mirvWarheads = [];
      this.stuntRings = [];
      this.supplyCrates = [];
      this.empStorms = [];

      const players = Array.isArray(opts.players) ? opts.players : [];
      this.isSoloAI = players.length <= 1;
      const myIdx = Math.max(0, players.findIndex((p) => p.id === opts.myId));
      this.mySide = myIdx % 2 === 0 ? 'a' : 'b';
      this.enemySide = this.mySide === 'a' ? 'b' : 'a';

      const myP = players[myIdx] || { name: 'PILOTE', color: '#38BDF8' };
      const enemyP = players.find((p, i) => i !== myIdx) || { name: 'IA COMMANDANT', color: '#FF4655' };
      this.sideNames = { [this.mySide]: myP.name || 'VOUS', [this.enemySide]: enemyP.name || 'ENNEMI' };
      this.sideColors = { a: '#38BDF8', b: '#FF4655' };

      const thKey = opts.theaterId && THEATERS[opts.theaterId] ? opts.theaterId : 'paris_tokyo';
      this.theater = THEATERS[thKey];

      this._buildDOM();
      this._initThree();
      this._buildPlanetAndSky();
      this._buildBase('a', this.theater.a, this.sideColors.a);
      this._buildBase('b', this.theater.b, this.sideColors.b);
      this._buildStuntCourse();
      this._buildMissileMeshes();
      this._initMinimap();

      this.audio = new MissileAudio(this.sound);
      this.audio.startEngine();

      this._spawnMyMissile('cruise');
      this._spawnEnemyMissile('cruise');
      this._updateBuildingsHUD();
      this._syncArsenalUI();

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('resize', this._onResize);
      window.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('mouseup', this._onMouseUp);
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('contextmenu', this._onContextMenu);

      this.lastFrameMs = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(loop);
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameMs) / 1000));
        this.lastFrameMs = now;
        this._tick(dt, now);
        this.renderer.render(this.scene, this.camera);
      };
      this.rafId = requestAnimationFrame(loop);
    }

    stop() {
      this.running = false;
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('mousedown', this._onMouseDown);
      window.removeEventListener('mouseup', this._onMouseUp);
      window.removeEventListener('mousemove', this._onMouseMove);
      window.removeEventListener('contextmenu', this._onContextMenu);
      if (this.audio) { this.audio.stop(); this.audio = null; }
      if (this.renderer) { try { this.renderer.dispose(); } catch {} this.renderer = null; }
      this.scene = null;
      this.camera = null;
      if (this.container) this.container.innerHTML = '';
    }

    // =========================================================================
    // FULL TACTICAL + GTA STUNT HUD
    // =========================================================================
    _buildDOM() {
      const myBaseInfo = this.theater[this.mySide];
      const enBaseInfo = this.theater[this.enemySide];
      const arsenalBtns = Object.values(MISSILE_TYPES)
        .map(
          (mt) => `
          <button type="button" class="msl-ars-btn ${mt.id === 'cruise' ? 'active' : ''}" data-mtype="${mt.id}" title="${mt.name} — ${mt.short} (${mt.cost === 0 ? 'Gratuit' : mt.cost + ' ⚡'})">
            <span class="msl-ars-key">[${mt.keyNum}]</span>
            <span class="msl-ars-ico">${mt.icon}</span>
            <span class="msl-ars-name">${mt.short}</span>
            <span class="msl-ars-cost">${mt.cost === 0 ? 'LIBRE' : mt.cost + ' ⚡'}</span>
          </button>`
        )
        .join('');

      this.container.innerHTML = `
        <div id="msl-canvas-wrap" class="msl-canvas-wrap"></div>
        <div id="msl-tv-overlay" class="msl-tv-overlay hidden"></div>
        <div id="msl-emp-glitch" class="msl-emp-glitch hidden"><span>⚡ ORAGE EMP — CAPTEURS BROUILLÉS</span></div>

        <!-- TOP 1V1 BASE DESTRUCTION & STRATEGIC PERKS BAR -->
        <div class="msl-topbar">
          <div class="msl-base-card mine">
            <div class="msl-base-head">
              <span class="msl-base-name">🛡️ ${this.sideNames[this.mySide]} (${myBaseInfo.name})</span>
              <span id="msl-my-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-my-bldgs" class="msl-bldg-strip"></div>
          </div>

          <div class="msl-compass-box">
            <div class="msl-compass-label">CAP VERS BASE ENNEMIE</div>
            <div id="msl-compass-arrow" class="msl-compass-arrow">▲ DROIT DEVANT</div>
            <div class="msl-compass-meta">
              <span id="msl-dist-km" class="msl-dist-km">12 000 km</span>
              <span id="msl-energy-pill" class="msl-energy-pill">⚡ 140</span>
            </div>
          </div>

          <div class="msl-base-card enemy">
            <div class="msl-base-head">
              <span class="msl-base-name">🎯 ${this.sideNames[this.enemySide]} (${enBaseInfo.name})</span>
              <span id="msl-en-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-en-bldgs" class="msl-bldg-strip"></div>
          </div>
        </div>

        <!-- 3D PROJECTED TARGET DIAMOND -->
        <div id="msl-target-marker" class="msl-target-marker">
          <div class="msl-tm-diamond"></div>
          <div id="msl-tm-label" class="msl-tm-label">BASE ENNEMIE</div>
        </div>

        <!-- CENTER CROSSHAIR + SKIM / STUNT / WARNING CALLOUTS -->
        <div class="msl-reticle">
          <div class="msl-ret-ring"></div>
          <div class="msl-ret-dot"></div>
        </div>
        <div id="msl-skim-pill" class="msl-skim-pill hidden">🔥 RAS-MOTTES STUNT +⚡</div>
        <div id="msl-callout" class="msl-callout hidden"></div>
        <div id="msl-warning" class="msl-warning hidden">⚠️ MISSILE ENNEMI EN APPROCHE ! ACTIVEZ [B] BOUCLIER !</div>

        <!-- RIGHT LIVE WORLD RADAR MINIMAP -->
        <div class="msl-minimap-box">
          <div class="msl-mm-head"><span>RADAR PLANÉTAIRE</span><span id="msl-mm-status">ACTIF</span></div>
          <canvas id="msl-minimap-canvas" width="220" height="110"></canvas>
        </div>

        <!-- LEFT COMPACT FLIGHT TELEMETRY & ARSENAL SELECTOR -->
        <div class="msl-bottom-hud">
          <div class="msl-left-stack">
            <div class="msl-arsenal-bar">
              <div class="msl-ars-lbl">PROCHAIN MISSILE (1-4)</div>
              <div class="msl-ars-row">${arsenalBtns}</div>
            </div>

            <div class="msl-telem-box">
              <div class="msl-telem-item"><span>MISSILE</span><strong id="msl-cur-type">🚀 STUNT</strong></div>
              <div class="msl-telem-item"><span>VITESSE</span><strong id="msl-speed-val">MACH 2.4</strong></div>
              <div class="msl-telem-item"><span>ALTITUDE</span><strong id="msl-alt-val">4.5 km</strong></div>
              <div class="msl-telem-item"><span>BLINDAGE</span><div class="msl-bar"><div id="msl-hp-fill" class="msl-bar-fill hp"></div></div></div>
              <div class="msl-telem-item"><span>TURBO</span><div class="msl-bar"><div id="msl-boost-fill" class="msl-bar-fill boost"></div></div></div>
              <div class="msl-telem-item"><span>CARBURANT</span><div class="msl-bar"><div id="msl-fuel-fill" class="msl-bar-fill fuel"></div></div></div>
            </div>
          </div>

          <div class="msl-right-stack">
            <div class="msl-gadgets-row">
              <button type="button" id="msl-btn-flare" class="msl-gad-btn" title="Tonneau Stunt 360° + Leurres anti-DCA [E]">🌀 Tonneau/Leurres <span class="msl-gk">[E]</span></button>
              <button type="button" id="msl-btn-special" class="msl-gad-btn special" title="Action spéciale missile (Split MIRV ×4 ou Piqué) [F]">🎯 <span id="msl-spec-lbl">Piqué</span> <span class="msl-gk">[F]</span></button>
              <button type="button" id="msl-btn-shield" class="msl-gad-btn shield" title="Bouclier Dôme Base 6.5s (180 ⚡) [B]">🛡️ Bouclier 180⚡ <span class="msl-gk">[B]</span></button>
              <button type="button" id="msl-btn-repair" class="msl-gad-btn repair" title="Réparer tous vos bâtiments (+55 HP, 160 ⚡) [R]">🔧 Réparer 160⚡ <span class="msl-gk">[R]</span></button>
            </div>
            <div class="msl-quick-btns">
              <span class="msl-mini-help"><b>ZQSD/Flèches</b> Vol • <b>Espace</b> Turbo</span>
              <button type="button" id="msl-btn-cam" class="nav-pill btn-xs">📷 GTA [C]</button>
              <button type="button" id="msl-btn-respawn" class="nav-pill btn-xs">🚀 Relancer [X]</button>
              <button type="button" id="msl-btn-quit" class="nav-pill btn-xs danger">Quitter</button>
            </div>
          </div>
        </div>

        <!-- VICTORY / DEFEAT OVERLAY -->
        <div id="msl-end-overlay" class="msl-end-overlay hidden">
          <div class="msl-end-card">
            <div class="msl-end-kicker">FRAPPE MISSILE 3D • 1V1</div>
            <h2 id="msl-end-title" class="msl-end-title">VICTOIRE TOTALE !</h2>
            <p id="msl-end-sub" class="msl-end-sub">Tous les bâtiments ennemis ont été rasés.</p>
            <div id="msl-end-stats" class="msl-end-stats"></div>
            <div class="msl-end-actions">
              <button type="button" id="msl-btn-rematch" class="btn-primary">🚀 Revanche</button>
              <button type="button" id="msl-btn-lobby" class="btn-lime">Retourner au salon</button>
            </div>
          </div>
        </div>
      `;

      this.container.querySelectorAll('[data-mtype]').forEach((b) => {
        b.addEventListener('click', () => this._selectMissileType(b.dataset.mtype));
      });
      this.container.querySelector('#msl-btn-flare')?.addEventListener('click', () => this._triggerBarrelRollFlares());
      this.container.querySelector('#msl-btn-special')?.addEventListener('click', () => this._triggerSpecialAction());
      this.container.querySelector('#msl-btn-shield')?.addEventListener('click', () => this._activateMyShield());
      this.container.querySelector('#msl-btn-repair')?.addEventListener('click', () => this._activateMyRepair());
      this.container.querySelector('#msl-btn-cam')?.addEventListener('click', () => this._toggleCamera());
      this.container.querySelector('#msl-btn-respawn')?.addEventListener('click', () => this._selfDestructMyMissile('Relance tactique'));
      this.container.querySelector('#msl-btn-quit')?.addEventListener('click', () => {
        if (this.opts && this.opts.onQuit) this.opts.onQuit();
      });
      this.container.querySelector('#msl-btn-rematch')?.addEventListener('click', () => {
        if (this.opts && this.opts.onMatchEnd) this.opts.onMatchEnd(this._buildResult(), true);
      });
      this.container.querySelector('#msl-btn-lobby')?.addEventListener('click', () => {
        if (this.opts && this.opts.onMatchEnd) this.opts.onMatchEnd(this._buildResult(), false);
      });
    }

    _initThree() {
      const wrap = this.container.querySelector('#msl-canvas-wrap');
      const W = window.innerWidth, H = window.innerHeight;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x030712);
      this.camera = new THREE.PerspectiveCamera(66, W / H, 0.15, 650);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(W, H);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.AmbientLight(0x8bb6ea, 0.76));
      const sun = new THREE.DirectionalLight(0xfff5e4, 1.38);
      sun.position.set(120, 80, 95);
      this.scene.add(sun);
      const rim = new THREE.DirectionalLight(0x38bdf8, 0.55);
      rim.position.set(-100, -50, -90);
      this.scene.add(rim);
    }

    _buildPlanetAndSky() {
      const starGeo = new THREE.BufferGeometry();
      const sPos = new Float32Array(2400 * 3);
      for (let i = 0; i < 2400; i++) {
        const u = Math.random(), v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const rad = 230 + Math.random() * 120;
        sPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
        sPos[i * 3 + 1] = rad * Math.cos(phi);
        sPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      this.scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe2f0ff, size: 1.0, transparent: true, opacity: 0.85 })));

      const earthCvs = buildEarthCanvas(this.worldMap, 2048, 1024);
      const earthTex = new THREE.CanvasTexture(earthCvs);
      earthTex.anisotropy = 4;
      earthTex.needsUpdate = true;
      this.scene.add(new THREE.Mesh(
        new THREE.SphereGeometry(PLANET_R, 72, 48),
        new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.72, metalness: 0.12 })
      ));

      this.scene.add(new THREE.Mesh(
        new THREE.SphereGeometry(PLANET_R + 1.2, 48, 32),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.11, side: THREE.BackSide })
      ));
    }

    _initMinimap() {
      this.minimapBg = buildEarthCanvas(this.worldMap, 220, 110);
      const mmCvs = this.container.querySelector('#msl-minimap-canvas');
      if (mmCvs) this.minimapCtx = mmCvs.getContext('2d');
    }

    _buildBase(sideKey, loc, colorHex) {
      const center = latLonToVec3(loc.lat, loc.lon, PLANET_R);
      const { up, east, north } = surfaceFrame(center);
      const baseGroup = new THREE.Group();
      baseGroup.position.copy(center);
      baseGroup.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, up, north));
      this.scene.add(baseGroup);

      const accentCol = new THREE.Color(colorHex);

      // Military tarmac pad
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(4.6, 5.1, 0.32, 24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.25 })
      );
      pad.position.y = 0.08;
      baseGroup.add(pad);

      // Tactical glowing perimeter ring
      const perim = new THREE.Mesh(
        new THREE.RingGeometry(4.8, 5.4, 32),
        new THREE.MeshBasicMaterial({ color: accentCol, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
      );
      perim.rotation.x = -Math.PI / 2;
      perim.position.y = 0.28;
      baseGroup.add(perim);

      // Orbital beacon beam
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.65, 17, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      beam.position.y = 8.6;
      baseGroup.add(beam);

      // 3D Energy Shield Dome (hidden until [B] activated!)
      const shieldDome = new THREE.Mesh(
        new THREE.SphereGeometry(5.6, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.34, wireframe: false, side: THREE.DoubleSide })
      );
      const shieldWire = new THREE.Mesh(
        new THREE.SphereGeometry(5.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, wireframe: true, transparent: true, opacity: 0.65 })
      );
      shieldDome.add(shieldWire);
      shieldDome.visible = false;
      baseGroup.add(shieldDome);

      const buildings = [];
      for (const def of BUILDING_DEFS) {
        const bg = new THREE.Group();
        bg.position.set(def.offX, 0.24, def.offZ);
        const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.45 });
        const glowMat = new THREE.MeshBasicMaterial({ color: accentCol });

        if (def.key === 'radar') {
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 1.5, 10), bodyMat);
          tower.position.y = 0.75; bg.add(tower);
          const dish = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 0.16), glowMat);
          dish.position.y = 1.7; bg.add(dish);
          bg.userData.spinPart = dish;
        } else if (def.key === 'reactor') {
          const core = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 1.48, 14), bodyMat);
          core.position.y = 0.74; bg.add(core);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.11, 8, 16), glowMat);
          ring.rotation.x = Math.PI / 2; ring.position.y = 1.18; bg.add(ring);
        } else if (def.key === 'hangar') {
          const shed = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.96, 1.85), bodyMat);
          shed.position.y = 0.48; bg.add(shed);
          const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.14, 1.92), glowMat);
          roof.position.y = 1.02; bg.add(roof);
        } else if (def.key === 'flak') {
          const bunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.84, 0.72, 8), bodyMat);
          bunk.position.y = 0.36; bg.add(bunk);
          const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 1.35, 8), glowMat);
          gun.position.y = 1.06; gun.rotation.z = 0.35; bg.add(gun);
          bg.userData.spinPart = gun;
        } else {
          const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.45, 1.55), bodyMat);
          base.position.y = 0.72; bg.add(base);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.7, 6), glowMat);
          spire.position.y = 2.25; bg.add(spire);
        }

        const crater = new THREE.Mesh(
          new THREE.CylinderGeometry(0.88, 1.08, 0.12, 12),
          new THREE.MeshBasicMaterial({ color: 0x0f172a })
        );
        crater.position.y = 0.06; crater.visible = false; bg.add(crater);

        baseGroup.add(bg);
        baseGroup.updateMatrixWorld(true);
        const worldPos = new THREE.Vector3();
        bg.getWorldPosition(worldPos);

        buildings.push({ ...def, hp: def.maxHp, destroyed: false, group: bg, crater, worldPos });
      }

      this.bases[sideKey] = {
        side: sideKey, loc, center, up, east, north,
        group: baseGroup, beam, shieldDome, shieldTimer: 0,
        buildings, flakCooldown: 0, samCooldown: 1.5
      };
    }

    _buildStuntCourse() {
      const nA = this.bases.a.up.clone();
      const nB = this.bases.b.up.clone();
      const axis = new THREE.Vector3().crossVectors(nA, nB);
      if (axis.lengthSq() < 0.0001) axis.set(0, 1, 0);
      axis.normalize();
      const totalAngle = Math.acos(Math.max(-1, Math.min(1, nA.dot(nB))));

      // 1) 9 GTA Stunt Boost Rings (golden/cyan hoops curving across the planet)
      for (let i = 1; i <= 9; i++) {
        const t = i / 10;
        const dir = nA.clone().applyAxisAngle(axis, totalAngle * t).normalize();
        const lateral = axis.clone().multiplyScalar(Math.sin(i * 1.55) * 0.085);
        const surfNormal = dir.clone().add(lateral).normalize();
        const alt = 3.0 + (i % 3) * 2.0;
        const pos = surfNormal.clone().multiplyScalar(PLANET_R + alt);
        const tangent = new THREE.Vector3().crossVectors(axis, surfNormal).normalize();

        const ringMesh = new THREE.Mesh(
          new THREE.TorusGeometry(2.65, 0.22, 10, 28),
          new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.94 })
        );
        ringMesh.position.copy(pos);
        ringMesh.lookAt(pos.clone().add(tangent));
        ringMesh.add(new THREE.Mesh(
          new THREE.TorusGeometry(2.12, 0.08, 8, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
        ));
        this.scene.add(ringMesh);
        this.stuntRings.push({ id: i, pos, mesh: ringMesh, radius: 3.3, cooldown: 0 });
      }

      // 2) 4 Floating Orbital Supply Crates (+140 Energy!) on flanking stunt arcs
      [0.22, 0.42, 0.58, 0.78].forEach((t, idx) => {
        const dir = nA.clone().applyAxisAngle(axis, totalAngle * t).normalize();
        const sideSign = idx % 2 === 0 ? 1 : -1;
        const surfNormal = dir.clone().addScaledVector(axis, sideSign * 0.15).normalize();
        const pos = surfNormal.clone().multiplyScalar(PLANET_R + 4.4);
        const crate = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.15, 0),
          new THREE.MeshBasicMaterial({ color: 0xccff00, wireframe: false, transparent: true, opacity: 0.92 })
        );
        crate.add(new THREE.Mesh(
          new THREE.OctahedronGeometry(1.48, 0),
          new THREE.MeshBasicMaterial({ color: 0x00f5d4, wireframe: true, transparent: true, opacity: 0.75 })
        ));
        crate.position.copy(pos);
        this.scene.add(crate);
        this.supplyCrates.push({ id: idx, pos, mesh: crate, respawn: 0 });
      });

      // 3) 3 Pulsing EMP Orbital Storms (hazards to weave around or Barrel-Roll through!)
      [0.33, 0.5, 0.67].forEach((t, idx) => {
        const dir = nA.clone().applyAxisAngle(axis, totalAngle * t).normalize();
        const offset = idx === 1 ? -0.04 : (idx === 0 ? 0.1 : -0.1);
        const surfNormal = dir.clone().addScaledVector(axis, offset).normalize();
        const pos = surfNormal.clone().multiplyScalar(PLANET_R + 5.2);
        const storm = new THREE.Mesh(
          new THREE.IcosahedronGeometry(3.2, 1),
          new THREE.MeshBasicMaterial({ color: 0xa855f7, wireframe: true, transparent: true, opacity: 0.48 })
        );
        storm.add(new THREE.Mesh(
          new THREE.SphereGeometry(2.3, 14, 10),
          new THREE.MeshBasicMaterial({ color: 0x7c3aed, transparent: true, opacity: 0.22 })
        ));
        storm.position.copy(pos);
        this.scene.add(storm);
        this.empStorms.push({ pos, mesh: storm, radius: 3.5 });
      });
    }

    _createSculptedMissile(colorHex) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.68, roughness: 0.25 });
      const accentMat = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.55, metalness: 0.3, roughness: 0.32 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.25, 1.95, 12), bodyMat);
      body.rotation.x = Math.PI / 2; g.add(body);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.75, 12), accentMat);
      nose.rotation.x = Math.PI / 2; nose.position.z = 1.34; g.add(nose);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, 0.5), accentMat);
      wing.position.set(0, 0, -0.15); g.add(wing);
      const tailH = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.34), bodyMat);
      tailH.position.set(0, 0, -0.84); g.add(tailH);
      const tailV = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.58, 0.36), accentMat);
      tailV.position.set(0, 0.23, -0.84); g.add(tailV);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.23, 1.2, 10),
        new THREE.MeshBasicMaterial({ color: 0xccff00, transparent: true, opacity: 0.92 })
      );
      flame.rotation.x = -Math.PI / 2; flame.position.z = -1.52;
      g.add(flame);
      g.userData.flame = flame;
      g.userData.accentMat = accentMat;
      return g;
    }

    _buildMissileMeshes() {
      this.myMissileMesh = this._createSculptedMissile(this.sideColors[this.mySide]);
      this.scene.add(this.myMissileMesh);
      this.enemyMissileMesh = this._createSculptedMissile(this.sideColors[this.enemySide]);
      this.scene.add(this.enemyMissileMesh);

      const makeTrail = (hex) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(70 * 3), 3));
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.78 }));
        line.frustumCulled = false;
        this.scene.add(line);
        return line;
      };
      this.myTrailLine = makeTrail(this.sideColors[this.mySide]);
      this.enemyTrailLine = makeTrail(this.sideColors[this.enemySide]);
    }

    _selectMissileType(typeId) {
      if (!MISSILE_TYPES[typeId]) return;
      this.selectedMissileType = typeId;
      this._syncArsenalUI();
      const mt = MISSILE_TYPES[typeId];
      this._showCallout(`${mt.icon} ${mt.name.toUpperCase()}`, `Sélectionné pour le prochain lancement (${mt.cost === 0 ? 'Gratuit' : mt.cost + ' ⚡'})`, mt.color, 1200);
    }

    _syncArsenalUI() {
      this.container.querySelectorAll('[data-mtype]').forEach((b) => {
        const mt = MISSILE_TYPES[b.dataset.mtype];
        b.classList.toggle('active', b.dataset.mtype === this.selectedMissileType);
        b.classList.toggle('cant-afford', mt && this.energy < mt.cost);
      });
      const ep = this.container.querySelector('#msl-energy-pill');
      if (ep) ep.textContent = `⚡ ${Math.floor(this.energy)}`;

      const shBtn = this.container.querySelector('#msl-btn-shield');
      if (shBtn) shBtn.disabled = this.shieldCooldown > 0 || this.energy < 180;
      const rpBtn = this.container.querySelector('#msl-btn-repair');
      if (rpBtn) rpBtn.disabled = this.repairCooldown > 0 || this.energy < 160;
      const flBtn = this.container.querySelector('#msl-btn-flare');
      if (flBtn) flBtn.disabled = this.flareCooldown > 0 || !this.myMissile?.active;
    }

    _spawnMyMissile(forcedType = null) {
      let chosen = forcedType || this.selectedMissileType || 'cruise';
      let spec = MISSILE_TYPES[chosen] || MISSILE_TYPES.cruise;
      if (spec.cost > 0) {
        if (this.energy >= spec.cost) {
          this.energy -= spec.cost;
        } else {
          spec = MISSILE_TYPES.cruise;
          chosen = 'cruise';
        }
      }
      // Auto-reset selection back to free Cruise after firing a premium warhead (convenience!)
      if (chosen !== 'cruise') this.selectedMissileType = 'cruise';

      const home = this.bases[this.mySide];
      const target = this.bases[this.enemySide];
      const startPos = home.up.clone().multiplyScalar(PLANET_R + 3.2);
      const rawDir = target.center.clone().sub(startPos);
      const tangent = rawDir.sub(home.up.clone().multiplyScalar(rawDir.dot(home.up))).normalize();

      this.myMissile = {
        active: true,
        typeId: spec.id,
        spec,
        pos: startPos,
        forward: tangent.clone(),
        up: home.up.clone(),
        speed: spec.baseSpeed,
        hp: spec.hp,
        maxHp: spec.hp,
        bank: 0,
        barrelRollTimer: 0,
        diveLockTarget: null,
        boostFuel: 100,
        fuelSec: spec.fuelSec,
        surgeTimer: 0,
        respawnTimer: 0
      };
      this.myLaunches += 1;
      this.trailPoints = [];
      this.myMissileMesh.visible = true;
      this.myMissileMesh.scale.setScalar(spec.scale);
      if (this.myMissileMesh.userData.accentMat) {
        this.myMissileMesh.userData.accentMat.color.set(spec.color);
        this.myMissileMesh.userData.accentMat.emissive.set(spec.color);
      }
      this.myTrailLine.material.color.set(spec.color);

      const curLbl = this.container.querySelector('#msl-cur-type');
      if (curLbl) curLbl.textContent = `${spec.icon} ${spec.short.toUpperCase()}`;
      const specLbl = this.container.querySelector('#msl-spec-lbl');
      if (specLbl) specLbl.textContent = spec.id === 'mirv' ? 'Split ×4' : 'Piqué';

      this.camPosSmooth.copy(startPos.clone().addScaledVector(tangent, -7.2).addScaledVector(home.up, 2.8));
      this.camUpSmooth.copy(home.up);
      if (this.audio) this.audio.playLaunch();
      this._syncArsenalUI();
      this._showCallout(`${spec.icon} ${spec.name.toUpperCase()} #${this.myLaunches}`, 'CAP SUR LA BASE ENNEMIE', spec.color, 1600);
    }

    _spawnEnemyMissile(forcedType = null) {
      let typeId = forcedType || 'cruise';
      if (!forcedType && this.isSoloAI) {
        if (this.enemyEnergy >= 360 && Math.random() < 0.45) { typeId = 'nuke'; this.enemyEnergy -= 360; }
        else if (this.enemyEnergy >= 220 && Math.random() < 0.5) { typeId = 'mirv'; this.enemyEnergy -= 220; }
        else if (this.enemyEnergy >= 150 && Math.random() < 0.5) { typeId = 'hyper'; this.enemyEnergy -= 150; }
      }
      const spec = MISSILE_TYPES[typeId] || MISSILE_TYPES.cruise;
      const home = this.bases[this.enemySide];
      const target = this.bases[this.mySide];
      const startPos = home.up.clone().multiplyScalar(PLANET_R + 3.2);
      const rawDir = target.center.clone().sub(startPos);
      const tangent = rawDir.sub(home.up.clone().multiplyScalar(rawDir.dot(home.up))).normalize();

      this.enemyMissile = {
        active: true,
        typeId: spec.id,
        spec,
        pos: startPos,
        forward: tangent.clone(),
        up: home.up.clone(),
        speed: spec.baseSpeed * 0.78,
        respawnTimer: 0,
        targetBldgIdx: this._pickAliveBuildingIdx(this.mySide),
        wobblePhase: Math.random() * Math.PI * 2
      };
      this.enemyTrailPoints = [];
      this.enemyMissileMesh.visible = true;
      this.enemyMissileMesh.scale.setScalar(spec.scale);
    }

    _pickAliveBuildingIdx(sideKey) {
      const list = this.bases[sideKey].buildings;
      const alive = list.map((b, i) => ({ b, i })).filter((x) => !x.b.destroyed);
      if (!alive.length) return 0;
      return alive[Math.floor(Math.random() * alive.length)].i;
    }

    _isBuildingAlive(sideKey, bldgKey) {
      const b = this.bases[sideKey]?.buildings.find((x) => x.key === bldgKey);
      return Boolean(b && !b.destroyed);
    }

    // =========================================================================
    // ACTIVE IN-FLIGHT GADGETS: BARREL ROLL FLARES [E], MIRV/DIVE [F], SHIELD [B], REPAIR [R]
    // =========================================================================
    _triggerBarrelRollFlares() {
      const m = this.myMissile;
      if (!m || !m.active || this.flareCooldown > 0 || this.matchEnded) return;
      this.flareCooldown = 5.0;
      m.barrelRollTimer = 1.05;
      this.energy = Math.min(999, this.energy + 25);
      this._spawnFlares(m.pos, m.forward);
      if (this.audio) this.audio.playFlare();
      // Break all enemy SAM missile locks!
      for (const sam of this.samMissiles) {
        if (sam.targetMine) sam.decoyed = true;
      }
      this._showCallout('🌀 TONNEAU STUNT + LEURRES !', 'DCA & SAM DÉVIÉS • +25 ⚡', '#FACC15', 1300);
      if (!this.isSoloAI) this._sendNet({ t: 'FLARE', side: this.mySide, p: [m.pos.x, m.pos.y, m.pos.z] });
      this._syncArsenalUI();
    }

    _triggerSpecialAction() {
      const m = this.myMissile;
      if (!m || !m.active || this.matchEnded) return;
      const enBase = this.bases[this.enemySide];

      // 1) MIRV x4 WARHEAD SPLIT!
      if (m.typeId === 'mirv') {
        const dist = m.pos.distanceTo(enBase.center);
        if (dist > 34) {
          this._showCallout('💣 TROP LOIN POUR SPLIT MIRV', 'Approchez-vous de la base ennemie (< 5 000 km) !', '#FACC15', 1300);
          return;
        }
        this._executeMirvSplit();
        return;
      }

      // 2) TERMINAL DIVE-BOMB LOCK!
      const alive = enBase.buildings.filter((b) => !b.destroyed);
      if (!alive.length) return;
      const dist = m.pos.distanceTo(enBase.center);
      if (dist > 26) {
        this._showCallout('🎯 PIQUÉ VERROUILLÉ', 'Approchez-vous à moins de 3 800 km de la base ennemie !', '#38BDF8', 1200);
        return;
      }
      // Lock onto closest standing enemy building!
      alive.sort((a, b) => a.worldPos.distanceTo(m.pos) - b.worldPos.distanceTo(m.pos));
      m.diveLockTarget = alive[0];
      m.surgeTimer = Math.max(m.surgeTimer, 2.5);
      if (this.audio) this.audio.playLaunch();
      this._showCallout(`🎯 PIQUÉ FINAL : ${alive[0].name.toUpperCase()} !`, 'VITESSE SUPERSONIQUE VERROUILLÉE', '#CCFF00', 1400);
    }

    _executeMirvSplit() {
      const m = this.myMissile;
      if (!m || !m.active) return;
      m.active = false;
      m.respawnTimer = 2.6;
      this.myMissileMesh.visible = false;

      const enBase = this.bases[this.enemySide];
      const aliveIndices = enBase.buildings.map((b, idx) => ({ b, idx })).filter((x) => !x.b.destroyed);
      const count = Math.min(4, Math.max(1, aliveIndices.length));

      for (let i = 0; i < count; i++) {
        const pick = aliveIndices[i % aliveIndices.length];
        const mesh = this._createSculptedMissile('#FACC15');
        mesh.scale.setScalar(0.62);
        const spread = new THREE.Vector3((Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4);
        const startPos = m.pos.clone().add(spread);
        mesh.position.copy(startPos);
        this.scene.add(mesh);
        this.mirvWarheads.push({
          ownerMine: true,
          targetSide: this.enemySide,
          bldgIdx: pick.idx,
          pos: startPos,
          vel: m.forward.clone().multiplyScalar(22).addScaledVector(spread, 3),
          mesh,
          life: 4.5
        });
      }
      if (this.audio) this.audio.playSplit();
      this.impactCam = { center: enBase.center.clone(), timer: 2.5, angle: Math.random() * 6.28 };
      this._showCallout(`💣 SPLIT MIRV ×${count} OGIVES !`, 'PLUIE DE FEU SUR LA BASE ENNEMIE !', '#FACC15', 2200);
      if (!this.isSoloAI) this._sendNet({ t: 'MIRV', side: this.mySide, p: [m.pos.x, m.pos.y, m.pos.z] });
    }

    _activateMyShield() {
      if (this.matchEnded || this.shieldCooldown > 0 || this.energy < 180) return;
      this.energy -= 180;
      this.shieldCooldown = 22.0;
      this.bases[this.mySide].shieldTimer = 6.5;
      this.bases[this.mySide].shieldDome.visible = true;
      if (this.audio) this.audio.playShield();
      this._showCallout('🛡️ BOUCLIER DÔME ACTIVÉ !', 'Base protégée (-75% dégâts) pendant 6.5s', '#00F5D4', 1700);
      if (!this.isSoloAI) this._sendNet({ t: 'SHIELD', side: this.mySide });
      this._syncArsenalUI();
    }

    _activateMyRepair() {
      if (this.matchEnded || this.repairCooldown > 0 || this.energy < 160) return;
      const myBldgs = this.bases[this.mySide].buildings;
      const damaged = myBldgs.filter((b) => !b.destroyed && b.hp < b.maxHp);
      if (!damaged.length) {
        this._showCallout('🔧 BASE INTACTE', 'Aucun bâtiment endommagé à réparer.', '#94A3B8', 1100);
        return;
      }
      this.energy -= 160;
      this.repairCooldown = 20.0;
      for (const b of damaged) {
        b.hp = Math.min(b.maxHp, b.hp + 55);
      }
      if (this.audio) this.audio.playRepair();
      this._showCallout('🔧 RÉPARATION ORBITALE !', '+55 HP sur vos bâtiments endommagés', '#34D399', 1600);
      if (!this.isSoloAI) {
        this._sendNet({ t: 'REPAIR', side: this.mySide, hps: myBldgs.map((b) => b.hp) });
      }
      this._updateBuildingsHUD();
      this._syncArsenalUI();
    }

    _spawnFlares(pos, fwd) {
      for (let i = 0; i < 12; i++) {
        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 6, 6),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xffffff })
        );
        mesh.position.copy(pos);
        const vel = fwd.clone().multiplyScalar(-6).add(
          new THREE.Vector3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9)
        );
        this.scene.add(mesh);
        this.flares.push({ mesh, vel, life: 1.1 + Math.random() * 0.4 });
      }
    }

    // =========================================================================
    // INPUT & CONTROLS
    // =========================================================================
    _handleKey(e, down) {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys[k] = down;
      if (down) {
        if (k === 'c') this._toggleCamera();
        else if (k === 'e') this._triggerBarrelRollFlares();
        else if (k === 'f') this._triggerSpecialAction();
        else if (k === 'b') this._activateMyShield();
        else if (k === 'r') this._activateMyRepair();
        else if (k === '1') this._selectMissileType('cruise');
        else if (k === '2') this._selectMissileType('hyper');
        else if (k === '3') this._selectMissileType('mirv');
        else if (k === '4') this._selectMissileType('nuke');
        else if (k === 'x' || k === 'backspace') this._selfDestructMyMissile('Relance tactique');
      }
    }

    _handleMouseMove(e) {
      if (!this.mouseDragging) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.mouseSteerX = Math.max(-1, Math.min(1, nx * 1.45));
      this.mouseSteerY = Math.max(-1, Math.min(1, ny * 1.45));
    }

    _toggleCamera() {
      this.camMode = this.camMode === 'chase' ? 'nose' : 'chase';
      const btn = this.container.querySelector('#msl-btn-cam');
      const tv = this.container.querySelector('#msl-tv-overlay');
      if (btn) btn.textContent = this.camMode === 'chase' ? '📷 GTA [C]' : '🎯 TV-Missile [C]';
      if (tv) tv.classList.toggle('hidden', this.camMode !== 'nose');
    }

    _handleResize() {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    // =========================================================================
    // MAIN 60FPS PHYSICS, WORLD HAZARDS & COMBAT LOOP
    // =========================================================================
    _tick(dt, now) {
      // Passive Energy generation (doubled while Reactor is standing!)
      if (!this.matchEnded) {
        const myIncome = this._isBuildingAlive(this.mySide, 'reactor') ? 16 : 8;
        this.energy = Math.min(999, this.energy + myIncome * dt);
        if (this.isSoloAI) {
          const enIncome = this._isBuildingAlive(this.enemySide, 'reactor') ? 14 : 7;
          this.enemyEnergy = Math.min(999, this.enemyEnergy + enIncome * dt);
        }
      }

      if (this.flareCooldown > 0) this.flareCooldown = Math.max(0, this.flareCooldown - dt);
      if (this.shieldCooldown > 0) this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);
      if (this.repairCooldown > 0) this.repairCooldown = Math.max(0, this.repairCooldown - dt);
      if (this.empScrambleTimer > 0) this.empScrambleTimer = Math.max(0, this.empScrambleTimer - dt);
      if (this.stuntComboTimer > 0) {
        this.stuntComboTimer = Math.max(0, this.stuntComboTimer - dt);
        if (this.stuntComboTimer <= 0) this.stuntCombo = 0;
      }

      // Update Base Shields & spinning turrets/dishes
      for (const side of ['a', 'b']) {
        const base = this.bases[side];
        if (base.shieldTimer > 0) {
          base.shieldTimer = Math.max(0, base.shieldTimer - dt);
          base.shieldDome.rotation.y += dt * 0.9;
          base.shieldDome.visible = base.shieldTimer > 0;
        }
        for (const b of base.buildings) {
          if (!b.destroyed && b.group.userData.spinPart) b.group.userData.spinPart.rotation.y += dt * 1.9;
        }
      }

      // Spin stunt rings, supply crates & EMP storms
      for (const r of this.stuntRings) {
        r.mesh.rotation.z += dt * 1.5;
        if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
      }
      for (const c of this.supplyCrates) {
        c.mesh.rotation.y += dt * 2.1;
        c.mesh.rotation.x += dt * 1.1;
        if (c.respawn > 0) {
          c.respawn = Math.max(0, c.respawn - dt);
          c.mesh.visible = c.respawn <= 0;
        }
      }
      for (const st of this.empStorms) {
        st.mesh.rotation.y += dt * 0.9;
        st.mesh.rotation.z -= dt * 0.6;
      }

      if (!this.matchEnded) {
        this._tickMyMissile(dt, now);
        if (this.isSoloAI) this._tickEnemyAIMissile(dt);
        else this._tickRemoteEnemyMissile(dt);
        this._tickMirvWarheads(dt);
        this._tickDefenses(dt);
        this._checkMidAirInterception();
      }

      this._tickFlares(dt);
      this._tickExplosions(dt);
      this._updateCamera(dt);
      this._updateHUD();
      this._renderMinimap();
    }

    _tickMyMissile(dt, now) {
      const m = this.myMissile;
      if (!m) return;
      if (!m.active) {
        m.respawnTimer -= dt;
        if (this.audio) this.audio.updateEngine(0, false, false);
        if (m.respawnTimer <= 0 && !this.matchEnded) {
          this.impactCam = null;
          this._spawnMyMissile();
        }
        return;
      }

      const spec = m.spec;
      let steer = 0;
      if (this.keys['q'] || this.keys['a'] || this.keys['arrowleft']) steer += 1;
      if (this.keys['d'] || this.keys['arrowright']) steer -= 1;
      if (this.mouseDragging && Math.abs(this.mouseSteerX) > 0.08) steer -= this.mouseSteerX;

      let pitchIn = 0;
      if (this.keys['z'] || this.keys['w'] || this.keys['arrowup']) pitchIn -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) pitchIn += 1;
      if (this.mouseDragging && Math.abs(this.mouseSteerY) > 0.08) pitchIn += this.mouseSteerY;

      // Cancel dive lock if player actively steers away
      if (m.diveLockTarget && (Math.abs(steer) > 0.2 || Math.abs(pitchIn) > 0.2)) {
        m.diveLockTarget = null;
      }

      const wantsBoost = Boolean(this.keys[' '] || this.keys['shift']);
      const boosting = wantsBoost && m.boostFuel > 2;
      if (boosting) m.boostFuel = Math.max(0, m.boostFuel - 34 * dt);
      else m.boostFuel = Math.min(100, m.boostFuel + 16 * dt);
      if (m.surgeTimer > 0) m.surgeTimer = Math.max(0, m.surgeTimer - dt);
      if (m.barrelRollTimer > 0) m.barrelRollTimer = Math.max(0, m.barrelRollTimer - dt);

      const empSlow = this.empScrambleTimer > 0 ? 0.72 : 1.0;
      const targetSpeed = (boosting ? spec.boostSpeed : spec.baseSpeed) * (m.surgeTimer > 0 ? 1.38 : 1.0) * empSlow;
      m.speed += (targetSpeed - m.speed) * Math.min(1, dt * 6);
      m.fuelSec = Math.max(0, m.fuelSec - dt);

      const surfUp = m.pos.clone().normalize();
      if (m.diveLockTarget && !m.diveLockTarget.destroyed) {
        const toB = m.diveLockTarget.worldPos.clone().sub(m.pos).normalize();
        m.forward.lerp(toB, Math.min(1, dt * 4.5)).normalize();
      } else {
        m.up.lerp(surfUp, Math.min(1, dt * 5.0)).normalize();
        const turnAngle = steer * spec.turnRate * dt;
        if (Math.abs(turnAngle) > 0.0001) m.forward.applyAxisAngle(surfUp, turnAngle).normalize();

        const rightNow = new THREE.Vector3().crossVectors(m.forward, surfUp).normalize();
        const curClimb = m.forward.dot(surfUp);
        const pitchDelta = pitchIn * spec.pitchRate * dt;
        if (Math.abs(pitchDelta) > 0.0001) {
          const nextFwd = m.forward.clone().applyAxisAngle(rightNow, pitchDelta).normalize();
          const nextClimb = nextFwd.dot(surfUp);
          if (nextClimb > -0.86 && nextClimb < 0.72) m.forward.copy(nextFwd);
        } else {
          const alt = m.pos.length() - PLANET_R;
          const desiredClimb = alt > 9.5 ? -0.18 : alt < 1.1 ? 0.04 : 0;
          m.forward.addScaledVector(surfUp, (desiredClimb - curClimb) * Math.min(1, dt * 1.35)).normalize();
        }
      }

      m.pos.addScaledVector(m.forward, m.speed * dt);
      if (m.pos.length() > PLANET_R + 12.8) m.pos.setLength(PLANET_R + 12.8);

      // Low-Altitude GTA Stunt Skimming Bonus ("RAS-MOTTES")!
      const altUnits = m.pos.length() - PLANET_R;
      const isSkimming = altUnits > 0.42 && altUnits < 1.35 && m.pos.distanceTo(this.bases[this.mySide].center) > 7;
      const skimEl = this.container.querySelector('#msl-skim-pill');
      if (skimEl) skimEl.classList.toggle('hidden', !isSkimming);
      if (isSkimming) {
        this.energy = Math.min(999, this.energy + 28 * dt);
        m.boostFuel = Math.min(100, m.boostFuel + 12 * dt);
      }

      // Visual stunt bank + 360° Barrel Roll spin!
      const targetBank = -steer * 0.9;
      m.bank += (targetBank - m.bank) * Math.min(1, dt * 8);
      const rollSpin = m.barrelRollTimer > 0 ? (1 - m.barrelRollTimer / 1.05) * Math.PI * 2 : 0;

      const visUp = m.pos.clone().normalize();
      const visRight = new THREE.Vector3().crossVectors(m.forward, visUp).normalize();
      const orthoUp = new THREE.Vector3().crossVectors(visRight, m.forward).normalize();
      this.myMissileMesh.position.copy(m.pos);
      this.myMissileMesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(visRight, orthoUp, m.forward));
      this.myMissileMesh.rotateZ(m.bank + rollSpin);

      const flame = this.myMissileMesh.userData.flame;
      if (flame) {
        const sc = boosting || m.surgeTimer > 0 ? 1.65 + Math.random() * 0.45 : 0.85 + Math.random() * 0.2;
        flame.scale.set(1, sc, 1);
        flame.material.color.setHex(m.surgeTimer > 0 ? 0xfacc15 : boosting ? 0x38bdf8 : 0xccff00);
      }

      this._pushTrail(this.trailPoints, this.myTrailLine, m.pos);
      if (this.audio) this.audio.updateEngine((m.speed - 11) / 22, boosting || m.surgeTimer > 0, true);

      // 1) Stunt Boost Rings!
      for (const ring of this.stuntRings) {
        if (ring.cooldown <= 0 && m.pos.distanceTo(ring.pos) < ring.radius) {
          ring.cooldown = 4.5;
          this.stuntCombo = Math.min(5, this.stuntCombo + 1);
          this.stuntComboTimer = 9.0;
          const eGain = 55 + this.stuntCombo * 15;
          this.energy = Math.min(999, this.energy + eGain);
          m.boostFuel = 100;
          m.fuelSec = Math.min(spec.fuelSec + 6, m.fuelSec + 6);
          m.surgeTimer = 3.2;
          this.myRingsHit += 1;
          if (this.audio) this.audio.playRingBoost(this.stuntCombo);
          this._showCallout(`⚡ ANNEAU STUNT ×${this.stuntCombo} !`, `+${eGain} ⚡ • +100% TURBO • VITESSE ×1.4`, '#FACC15', 1450);
        }
      }

      // 2) Orbital Supply Crates (+140 Energy!)
      for (const crate of this.supplyCrates) {
        if (crate.respawn <= 0 && m.pos.distanceTo(crate.pos) < 2.5) {
          crate.respawn = 16.0;
          crate.mesh.visible = false;
          this.energy = Math.min(999, this.energy + 140);
          m.hp = m.maxHp;
          this.myCratesHit += 1;
          if (this.audio) this.audio.playRingBoost(3);
          this._showCallout('📦 CAISSE ORBITALE !', '+140 ⚡ ÉNERGIE • BLINDAGE 100%', '#CCFF00', 1600);
        }
      }

      // 3) EMP Storms!
      if (m.barrelRollTimer <= 0) {
        for (const st of this.empStorms) {
          if (m.pos.distanceTo(st.pos) < st.radius) {
            this.empScrambleTimer = 2.4;
            this.shakeTime = 0.25;
            this.shakeMag = 0.35;
          }
        }
      }
      const empEl = this.container.querySelector('#msl-emp-glitch');
      if (empEl) empEl.classList.toggle('hidden', this.empScrambleTimer <= 0);

      // 4) Network sync (1v1 P2P)
      if (!this.isSoloAI && now - this.lastNetSendMs > 55) {
        this.lastNetSendMs = now;
        this._sendNet({
          t: 'MPOS',
          side: this.mySide,
          mt: m.typeId,
          p: [Number(m.pos.x.toFixed(2)), Number(m.pos.y.toFixed(2)), Number(m.pos.z.toFixed(2))],
          f: [Number(m.forward.x.toFixed(3)), Number(m.forward.y.toFixed(3)), Number(m.forward.z.toFixed(3))]
        });
      }

      // 5) Check Enemy Base Impact (Buildings or Shield Dome!)
      const enBase = this.bases[this.enemySide];
      if (enBase.shieldTimer > 0 && m.pos.distanceTo(enBase.center) <= 5.7) {
        this._detonateMyMissile(m.pos.clone(), -1, true);
        return;
      }
      for (let i = 0; i < enBase.buildings.length; i++) {
        const b = enBase.buildings[i];
        if (!b.destroyed && m.pos.distanceTo(b.worldPos) <= b.hitR) {
          this._detonateMyMissile(m.pos.clone(), i, false);
          return;
        }
      }

      // 6) Surface crash or fuel out
      if (m.pos.length() <= PLANET_R + 0.35) {
        this._detonateMyMissile(m.pos.clone().setLength(PLANET_R + 0.35), -1, false);
        return;
      }
      if (m.fuelSec <= 0) this._selfDestructMyMissile('Carburant épuisé !');
    }

    _detonateMyMissile(impactPos, directBldgIdx, hitShield = false) {
      const m = this.myMissile;
      if (!m || !m.active) return;
      const spec = m.spec;
      m.active = false;
      const hangarAlive = this._isBuildingAlive(this.mySide, 'hangar');
      m.respawnTimer = hangarAlive ? 1.9 : 3.8;
      this.myMissileMesh.visible = false;

      const enBase = this.bases[this.enemySide];
      const shieldMult = (hitShield || enBase.shieldTimer > 0) ? 0.25 : 1.0;
      const damaged = [];
      const destroyedNow = [];

      for (let i = 0; i < enBase.buildings.length; i++) {
        const b = enBase.buildings[i];
        if (b.destroyed) continue;
        const dist = impactPos.distanceTo(b.worldPos);
        if (i === directBldgIdx || dist <= spec.splashR) {
          const rawDmg = i === directBldgIdx ? spec.directDmg : Math.round(spec.splashDmg * Math.max(0.28, 1 - dist / (spec.splashR + 0.3)));
          const dmg = Math.max(10, Math.round(rawDmg * shieldMult));
          b.hp = Math.max(0, b.hp - dmg);
          damaged.push({ idx: i, hp: b.hp });
          if (b.hp <= 0) {
            this._markBuildingDestroyed(this.enemySide, i);
            destroyedNow.push(b.name);
          }
        }
      }

      const hitBase = damaged.length > 0;
      if (hitBase) {
        this.myHits += 1;
        this.energy = Math.min(999, this.energy + 85 + destroyedNow.length * 100);
      }

      const isNuke = spec.id === 'nuke';
      const expR = isNuke ? 7.8 : hitBase ? 4.5 : 2.3;
      this._spawnExplosion(impactPos, expR, isNuke ? 0xfacc15 : hitShield ? 0x00f5d4 : hitBase ? 0xff6b2b : 0x38bdf8, isNuke);
      if (this.audio) this.audio.playExplosion(isNuke ? 1.8 : hitBase ? 1.1 : 0.65);
      this.shakeTime = isNuke ? 1.0 : hitBase ? 0.65 : 0.3;
      this.shakeMag = isNuke ? 1.3 : hitBase ? 0.85 : 0.35;
      this.impactCam = { center: impactPos.clone(), timer: isNuke ? 2.4 : 1.85, angle: Math.random() * 6.28 };

      if (!this.isSoloAI) {
        this._sendNet({
          t: 'IMP',
          side: this.mySide,
          p: [impactPos.x, impactPos.y, impactPos.z],
          nuke: isNuke,
          big: hitBase,
          targetSide: this.enemySide,
          damaged
        });
      }

      if (hitShield && destroyedNow.length === 0) {
        this._showCallout('🛡️ IMPACT ABSORBÉ PAR LE BOUCLIER !', 'Dégâts réduits de 75% par le dôme ennemi !', '#00F5D4', 1900);
      } else if (destroyedNow.length > 0) {
        this._showCallout(
          `${isNuke ? '☢️' : '💥'} ${destroyedNow.join(' & ').toUpperCase()} DÉTRUIT !`,
          `+${85 + destroyedNow.length * 100} ⚡ ÉNERGIE`,
          isNuke ? '#FACC15' : '#CCFF00',
          2200
        );
      } else if (hitBase) {
        this._showCallout('🔥 BASE ENNEMIE TOUCHÉE !', '+85 ⚡ ÉNERGIE — Continuez l\'assaut !', '#FFB800', 1700);
      } else {
        const kmOff = Math.round((impactPos.distanceTo(enBase.center) / PLANET_R) * 6371);
        this._showCallout('💦 IMPACT MANQUÉ', `${kmOff.toLocaleString('fr-FR')} km de la base ennemie`, '#94A3B8', 1500);
      }

      this._updateBuildingsHUD();
      this._syncArsenalUI();
      this._checkVictory();
    }

    _tickMirvWarheads(dt) {
      for (let i = this.mirvWarheads.length - 1; i >= 0; i--) {
        const wh = this.mirvWarheads[i];
        wh.life -= dt;
        const base = this.bases[wh.targetSide];
        const b = base?.buildings[wh.bldgIdx];
        const tgtPos = b && !b.destroyed ? b.worldPos : base.center;
        const desired = tgtPos.clone().sub(wh.pos).normalize().multiplyScalar(25);
        wh.vel.lerp(desired, Math.min(1, dt * 6));
        wh.pos.addScaledVector(wh.vel, dt);
        wh.mesh.position.copy(wh.pos);
        wh.mesh.lookAt(wh.pos.clone().add(wh.vel));

        if (wh.life <= 0 || wh.pos.distanceTo(tgtPos) <= 1.7 || wh.pos.length() <= PLANET_R + 0.35) {
          this.scene.remove(wh.mesh);
          this.mirvWarheads.splice(i, 1);
          this._spawnExplosion(wh.pos.clone(), 3.2, 0xfacc15, false);
          if (this.audio) this.audio.playExplosion(0.9);
          if (wh.ownerMine && b && !b.destroyed) {
            const mult = base.shieldTimer > 0 ? 0.25 : 1.0;
            b.hp = Math.max(0, b.hp - Math.round(125 * mult));
            const damaged = [{ idx: wh.bldgIdx, hp: b.hp }];
            if (b.hp <= 0) {
              this._markBuildingDestroyed(wh.targetSide, wh.bldgIdx);
              this.energy = Math.min(999, this.energy + 95);
            }
            if (!this.isSoloAI) {
              this._sendNet({ t: 'IMP', side: this.mySide, p: [wh.pos.x, wh.pos.y, wh.pos.z], big: true, targetSide: wh.targetSide, damaged });
            }
            this._updateBuildingsHUD();
            this._checkVictory();
          }
        }
      }
    }

    _selfDestructMyMissile(reason) {
      const m = this.myMissile;
      if (!m || !m.active || this.matchEnded) return;
      m.active = false;
      m.respawnTimer = 1.25;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(m.pos.clone(), 1.8, 0x38bdf8, false);
      if (this.audio) this.audio.playExplosion(0.5);
      this._showCallout('🔄 RELANCE MISSILE', reason || 'Nouveau lancement…', '#7DD3FC', 1200);
    }

    // =========================================================================
    // SMART AI COMMANDER & STRATEGIC BASE DEFENSES (FLAK + HOMING SAM!)
    // =========================================================================
    _tickEnemyAIMissile(dt) {
      const em = this.enemyMissile;
      if (!em) return;
      if (!em.active) {
        em.respawnTimer -= dt;
        if (em.respawnTimer <= 0 && !this.matchEnded) this._spawnEnemyMissile();
        return;
      }

      // Smart AI pops Shield if our missile dives close and AI has energy!
      const enBase = this.bases[this.enemySide];
      if (this.myMissile?.active && enBase.shieldTimer <= 0 && this.enemyEnergy >= 210 && this.myMissile.pos.distanceTo(enBase.center) < 11) {
        this.enemyEnergy -= 180;
        enBase.shieldTimer = 5.5;
        enBase.shieldDome.visible = true;
        this._showCallout('🛡️ BOUCLIER ENNEMI ACTIVÉ !', 'Attendez ou percez le dôme !', '#FF4655', 1400);
      }

      const myBase = this.bases[this.mySide];
      const tgtBldg = myBase.buildings[em.targetBldgIdx] || myBase.buildings[0];
      const tgtPos = tgtBldg.destroyed ? myBase.center : tgtBldg.worldPos;
      const distToBase = em.pos.distanceTo(myBase.center);
      const surfUp = em.pos.clone().normalize();
      const desiredAlt = distToBase < 12 ? 0.5 : 4.6 + Math.sin(em.wobblePhase) * 1.1;
      em.wobblePhase += dt * 1.8;

      const aimPoint = distToBase < 10 ? tgtPos.clone() : tgtPos.clone().normalize().multiplyScalar(PLANET_R + desiredAlt);
      const toAim = aimPoint.sub(em.pos);
      if (distToBase >= 10) {
        const altErr = desiredAlt - (em.pos.length() - PLANET_R);
        toAim.sub(surfUp.clone().multiplyScalar(toAim.dot(surfUp))).normalize();
        toAim.addScaledVector(surfUp, Math.max(-0.45, Math.min(0.45, altErr * 0.25))).normalize();
      } else {
        toAim.normalize();
      }

      em.forward.lerp(toAim, Math.min(1, dt * 2.2)).normalize();
      em.pos.addScaledVector(em.forward, em.speed * dt);
      if (em.pos.length() < PLANET_R + 0.35 && distToBase > 6) em.pos.setLength(PLANET_R + 1.0);

      const visUp = em.pos.clone().normalize();
      const visRight = new THREE.Vector3().crossVectors(em.forward, visUp).normalize();
      const orthoUp = new THREE.Vector3().crossVectors(visRight, em.forward).normalize();
      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(visRight, orthoUp, em.forward));
      this._pushTrail(this.enemyTrailPoints, this.enemyTrailLine, em.pos);

      const radarAlive = this._isBuildingAlive(this.mySide, 'radar');
      const warnEl = this.container.querySelector('#msl-warning');
      if (warnEl) warnEl.classList.toggle('hidden', distToBase > (radarAlive ? 22 : 10));

      if (em.pos.distanceTo(tgtPos) <= 1.8 || (distToBase < 5.2 && em.pos.length() <= PLANET_R + 0.6)) {
        em.active = false;
        const enHangarAlive = this._isBuildingAlive(this.enemySide, 'hangar');
        em.respawnTimer = enHangarAlive ? 4.4 : 6.8;
        this.enemyMissileMesh.visible = false;
        if (warnEl) warnEl.classList.add('hidden');

        const shielded = myBase.shieldTimer > 0;
        const mult = shielded ? 0.25 : 1.0;
        let hitName = null;
        if (!tgtBldg.destroyed && Math.random() < 0.82) {
          const rawD = em.typeId === 'nuke' ? 160 : em.typeId === 'hyper' ? 130 : 105;
          tgtBldg.hp = Math.max(0, tgtBldg.hp - Math.round(rawD * mult));
          if (tgtBldg.hp <= 0) {
            this._markBuildingDestroyed(this.mySide, em.targetBldgIdx);
            hitName = tgtBldg.name;
          }
        }
        this._spawnExplosion(em.pos.clone(), em.typeId === 'nuke' ? 6.0 : 3.8, shielded ? 0x00f5d4 : 0xff4655, em.typeId === 'nuke');
        if (shielded) {
          if (this.audio) this.audio.playShield();
          this._showCallout('🛡️ FRAPPE ENNEMIE BLOQUÉE !', 'Votre Bouclier Dôme a sauvé la base !', '#00F5D4', 1900);
        } else if (hitName) {
          if (this.audio) this.audio.playExplosion(1.1);
          this._showCallout(`⚠️ ${hitName.toUpperCase()} DÉTRUIT !`, 'L\'ennemi a frappé votre base !', '#FF4655', 2000);
        }
        this._updateBuildingsHUD();
        this._checkVictory();
      }
    }

    _tickRemoteEnemyMissile(dt) {
      const em = this.enemyMissile;
      if (!em || !em.active) return;
      em.pos.addScaledVector(em.forward, em.speed * dt * 0.45);
      const visUp = em.pos.clone().normalize();
      const visRight = new THREE.Vector3().crossVectors(em.forward, visUp).normalize();
      const orthoUp = new THREE.Vector3().crossVectors(visRight, em.forward).normalize();
      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(visRight, orthoUp, em.forward));
      this._pushTrail(this.enemyTrailPoints, this.enemyTrailLine, em.pos);

      const radarAlive = this._isBuildingAlive(this.mySide, 'radar');
      const warnEl = this.container.querySelector('#msl-warning');
      if (warnEl) warnEl.classList.toggle('hidden', em.pos.distanceTo(this.bases[this.mySide].center) > (radarAlive ? 22 : 10));
    }

    _tickDefenses(dt) {
      const enBase = this.bases[this.enemySide];
      const flakBldg = enBase.buildings.find((b) => b.key === 'flak' && !b.destroyed);
      const radarAlive = this._isBuildingAlive(this.enemySide, 'radar');

      if (flakBldg && this.myMissile && this.myMissile.active) {
        const dist = this.myMissile.pos.distanceTo(flakBldg.worldPos);
        enBase.flakCooldown -= dt;
        enBase.samCooldown -= dt;

        // 1) Rapid AA Flak tracers
        if (dist < 18 && enBase.flakCooldown <= 0) {
          enBase.flakCooldown = 0.52;
          const bolt = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff4655 }));
          bolt.position.copy(flakBldg.worldPos);
          const aim = this.myMissile.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 3.8));
          this.scene.add(bolt);
          this.flakBolts.push({ mesh: bolt, vel: aim.sub(flakBldg.worldPos).normalize().multiplyScalar(36), life: 0.72 });
        }

        // 2) Homing Anti-Missile SAM (only when enemy Radar + Flak are BOTH alive!)
        if (radarAlive && dist < 21 && dist > 6 && enBase.samCooldown <= 0) {
          enBase.samCooldown = 4.6;
          const samMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xff4655 }));
          samMesh.position.copy(flakBldg.worldPos);
          this.scene.add(samMesh);
          this.samMissiles.push({
            mesh: samMesh,
            pos: flakBldg.worldPos.clone(),
            vel: enBase.up.clone().multiplyScalar(18),
            targetMine: true,
            decoyed: false,
            life: 2.8
          });
        }
      }

      // Tick flak bolts
      for (let i = this.flakBolts.length - 1; i >= 0; i--) {
        const fb = this.flakBolts[i];
        fb.life -= dt;
        fb.mesh.position.addScaledVector(fb.vel, dt);
        if (this.myMissile?.active && this.myMissile.barrelRollTimer <= 0 && fb.mesh.position.distanceTo(this.myMissile.pos) < 1.15) {
          this.myMissile.hp = Math.max(0, this.myMissile.hp - 18);
          this.shakeTime = 0.25; this.shakeMag = 0.45;
          fb.life = 0;
          if (this.myMissile.hp <= 0) this._selfDestructMyMissile('Abattu par la DCA ennemie !');
        }
        if (fb.life <= 0) { this.scene.remove(fb.mesh); this.flakBolts.splice(i, 1); }
      }

      // Tick homing SAM missiles
      for (let i = this.samMissiles.length - 1; i >= 0; i--) {
        const s = this.samMissiles[i];
        s.life -= dt;
        if (!s.decoyed && this.myMissile?.active) {
          const toM = this.myMissile.pos.clone().sub(s.pos).normalize().multiplyScalar(23);
          s.vel.lerp(toM, Math.min(1, dt * 4.2));
        }
        s.pos.addScaledVector(s.vel, dt);
        s.mesh.position.copy(s.pos);
        s.mesh.lookAt(s.pos.clone().add(s.vel));
        if (!s.decoyed && this.myMissile?.active && this.myMissile.barrelRollTimer <= 0 && s.pos.distanceTo(this.myMissile.pos) < 1.3) {
          this.myMissile.hp = Math.max(0, this.myMissile.hp - 48);
          this._spawnExplosion(s.pos.clone(), 2.0, 0xff4655, false);
          this.shakeTime = 0.4; this.shakeMag = 0.65;
          s.life = 0;
          if (this.myMissile.hp <= 0) this._selfDestructMyMissile('Intercepté par un missile SAM ! (Utilisez [E] Leurres)');
        }
        if (s.life <= 0) { this.scene.remove(s.mesh); this.samMissiles.splice(i, 1); }
      }
    }

    _tickFlares(dt) {
      for (let i = this.flares.length - 1; i >= 0; i--) {
        const f = this.flares[i];
        f.life -= dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        f.mesh.scale.setScalar(Math.max(0.05, f.life));
        if (f.life <= 0) { this.scene.remove(f.mesh); this.flares.splice(i, 1); }
      }
    }

    _checkMidAirInterception() {
      if (!this.myMissile?.active || !this.enemyMissile?.active) return;
      if (this.myMissile.pos.distanceTo(this.enemyMissile.pos) < 1.95) {
        const mid = this.myMissile.pos.clone().lerp(this.enemyMissile.pos, 0.5);
        this.myMissile.active = false;
        this.myMissile.respawnTimer = 1.5;
        this.myMissileMesh.visible = false;
        this.enemyMissile.active = false;
        this.enemyMissile.respawnTimer = 3.0;
        this.enemyMissileMesh.visible = false;
        this.energy = Math.min(999, this.energy + 150);
        this._spawnExplosion(mid, 4.0, 0xfacc15, false);
        if (this.audio) this.audio.playExplosion(1.3);
        this._showCallout('💥 INTERCEPTION AÉRIENNE !', 'Missile ennemi détruit en vol • +150 ⚡', '#FACC15', 2000);
      }
    }

    _markBuildingDestroyed(sideKey, idx) {
      const b = this.bases[sideKey]?.buildings[idx];
      if (!b || b.destroyed) return;
      b.destroyed = true;
      b.hp = 0;
      for (const ch of b.group.children) ch.visible = ch === b.crater;
      b.crater.visible = true;
    }

    _spawnExplosion(pos, maxR, colorHex, isNuke = false) {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 16, 12),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.96 })
      );
      core.position.copy(pos);
      this.scene.add(core);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.95, 28),
        new THREE.MeshBasicMaterial({ color: isNuke ? 0xffffff : 0xfef08a, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      ring.position.copy(pos);
      ring.lookAt(pos.clone().multiplyScalar(2));
      this.scene.add(ring);

      let stem = null;
      if (isNuke) {
        stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.9, 5.5, 12),
          new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.85 })
        );
        const up = pos.clone().normalize();
        stem.position.copy(pos).addScaledVector(up, 2.5);
        stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
        this.scene.add(stem);
      }

      this.explosions.push({ core, ring, stem, age: 0, dur: isNuke ? 2.1 : 1.15, maxR });
    }

    _tickExplosions(dt) {
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = Math.min(1, ex.age / ex.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        ex.core.scale.setScalar(1 + ease * ex.maxR * 2.0);
        ex.core.material.opacity = Math.max(0, (1 - p) * 0.92);
        ex.ring.scale.setScalar(1 + ease * ex.maxR * 3.8);
        ex.ring.material.opacity = Math.max(0, (1 - p) * 0.88);
        if (ex.stem) {
          ex.stem.scale.set(1 + ease * 1.4, 1 + ease * 1.6, 1 + ease * 1.4);
          ex.stem.material.opacity = Math.max(0, (1 - p) * 0.82);
        }
        if (p >= 1) {
          this.scene.remove(ex.core);
          this.scene.remove(ex.ring);
          if (ex.stem) this.scene.remove(ex.stem);
          this.explosions.splice(i, 1);
        }
      }
    }

    _pushTrail(arr, line, pos) {
      arr.push(pos.clone());
      if (arr.length > 70) arr.shift();
      const attr = line.geometry.attributes.position;
      for (let i = 0; i < 70; i++) {
        const pt = arr[Math.min(i, arr.length - 1)] || pos;
        attr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      attr.needsUpdate = true;
    }

    _updateCamera(dt) {
      if (this.impactCam && this.impactCam.timer > 0) {
        this.impactCam.timer -= dt;
        this.impactCam.angle += dt * 1.15;
        const up = this.impactCam.center.clone().normalize();
        const { east, north } = surfaceFrame(up);
        const camOffset = east.clone().multiplyScalar(Math.cos(this.impactCam.angle) * 9.5)
          .addScaledVector(north, Math.sin(this.impactCam.angle) * 9.5)
          .addScaledVector(up, 5.8);
        this.camera.position.copy(this.impactCam.center).add(camOffset);
        this.camera.up.copy(up);
        this.camera.lookAt(this.impactCam.center);
        return;
      }

      const m = this.myMissile;
      if (!m || !m.active) return;

      const surfUp = m.pos.clone().normalize();
      if (this.camMode === 'nose') {
        const nosePos = m.pos.clone().addScaledVector(m.forward, 1.45);
        this.camera.position.copy(nosePos);
        this.camera.up.copy(surfUp);
        this.camera.lookAt(nosePos.clone().addScaledVector(m.forward, 18));
        this.camera.fov += ((m.speed > 20 ? 84 : 68) - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
        return;
      }

      const backDist = m.speed > 20 ? 7.8 : 6.3;
      const desiredCam = m.pos.clone().addScaledVector(m.forward, -backDist).addScaledVector(surfUp, 2.4);
      this.camPosSmooth.lerp(desiredCam, Math.min(1, dt * 10));
      this.camUpSmooth.lerp(surfUp, Math.min(1, dt * 6)).normalize();

      const camFinal = this.camPosSmooth.clone();
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        camFinal.x += (Math.random() - 0.5) * this.shakeMag;
        camFinal.y += (Math.random() - 0.5) * this.shakeMag;
        camFinal.z += (Math.random() - 0.5) * this.shakeMag;
      }

      this.camera.position.copy(camFinal);
      this.camera.up.copy(this.camUpSmooth);
      this.camera.lookAt(m.pos.clone().addScaledVector(m.forward, 11));

      const targetFov = m.speed > 20 ? 84 : 66;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    // =========================================================================
    // LIVE HUD + 2D EQUIRRECTANGULAR PLANETARY RADAR MINIMAP
    // =========================================================================
    _renderMinimap() {
      const ctx = this.minimapCtx;
      if (!ctx || !this.minimapBg) return;
      const W = 220, H = 110;
      ctx.drawImage(this.minimapBg, 0, 0, W, H);

      const toXY = (vec) => {
        const { lat, lon } = vec3ToLatLon(vec);
        return { x: ((lon + 180) / 360) * W, y: ((90 - lat) / 180) * H };
      };

      // Stunt rings (tiny gold dots)
      ctx.fillStyle = 'rgba(250, 204, 21, 0.75)';
      for (const r of this.stuntRings) {
        const p = toXY(r.pos);
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
      }

      // EMP storms (purple halos)
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.8)';
      ctx.lineWidth = 1.2;
      for (const st of this.empStorms) {
        const p = toXY(st.pos);
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.stroke();
      }

      // Bases
      const myP = toXY(this.bases[this.mySide].center);
      const enP = toXY(this.bases[this.enemySide].center);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(myP.x, myP.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FF4655';
      ctx.beginPath(); ctx.arc(enP.x, enP.y, 4.2, 0, Math.PI * 2); ctx.fill();

      // My Missile blip (lime)
      if (this.myMissile?.active) {
        const mp = toXY(this.myMissile.pos);
        ctx.fillStyle = '#CCFF00';
        ctx.beginPath(); ctx.arc(mp.x, mp.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }

      // Enemy Missile blip (only visible on minimap if YOUR Tour Radar is still standing!)
      const radarAlive = this._isBuildingAlive(this.mySide, 'radar');
      const mmSt = this.container.querySelector('#msl-mm-status');
      if (mmSt) {
        mmSt.textContent = radarAlive ? 'ACTIF' : 'RADAR HS';
        mmSt.style.color = radarAlive ? '#CCFF00' : '#FF4655';
      }
      if (radarAlive && this.enemyMissile?.active) {
        const ep = toXY(this.enemyMissile.pos);
        ctx.fillStyle = '#FF4655';
        ctx.beginPath(); ctx.arc(ep.x, ep.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    _updateHUD() {
      this._syncArsenalUI();
      const m = this.myMissile;
      if (!m) return;
      const enBase = this.bases[this.enemySide];

      const ang = Math.acos(Math.max(-1, Math.min(1, m.pos.clone().normalize().dot(enBase.up))));
      const distKm = Math.round(ang * 6371);
      const distEl = this.container.querySelector('#msl-dist-km');
      if (distEl) distEl.textContent = distKm < 650 ? `🎯 ${distKm} km — EN VUE !` : `${distKm.toLocaleString('fr-FR')} km`;

      const surfUp = m.pos.clone().normalize();
      const toEnemy = enBase.center.clone().sub(m.pos);
      const toEnemyTan = toEnemy.sub(surfUp.clone().multiplyScalar(toEnemy.dot(surfUp))).normalize();
      const fwdTan = m.forward.clone().sub(surfUp.clone().multiplyScalar(m.forward.dot(surfUp))).normalize();
      const rightTan = new THREE.Vector3().crossVectors(fwdTan, surfUp).normalize();
      const dotF = fwdTan.dot(toEnemyTan);
      const dotR = rightTan.dot(toEnemyTan);

      const arrowEl = this.container.querySelector('#msl-compass-arrow');
      if (arrowEl) {
        if (dotF > 0.92) { arrowEl.textContent = '▲ DROIT DEVANT'; arrowEl.style.color = '#CCFF00'; }
        else if (dotF < -0.55) { arrowEl.textContent = '↺ DEMI-TOUR (DERRIÈRE)'; arrowEl.style.color = '#FF4655'; }
        else if (dotR > 0) { arrowEl.textContent = dotF > 0.35 ? '↗ SERREZ À DROITE' : '▶ TOURNEZ À DROITE'; arrowEl.style.color = '#38BDF8'; }
        else { arrowEl.textContent = dotF > 0.35 ? '↖ SERREZ À GAUCHE' : '◀ TOURNEZ À GAUCHE'; arrowEl.style.color = '#38BDF8'; }
      }

      const marker = this.container.querySelector('#msl-target-marker');
      const tmLbl = this.container.querySelector('#msl-tm-label');
      if (marker && this.camera) {
        const proj = enBase.center.clone().addScaledVector(enBase.up, 2.6).project(this.camera);
        const W = window.innerWidth, H = window.innerHeight;
        let sx = (proj.x * 0.5 + 0.5) * W;
        let sy = (-proj.y * 0.5 + 0.5) * H;
        if (proj.z >= 1) { sx = W - sx; sy = H - 85; }
        sx = Math.max(48, Math.min(W - 48, sx));
        sy = Math.max(104, Math.min(H - 130, sy));
        marker.style.transform = `translate(${sx}px, ${sy}px)`;
        marker.classList.toggle('is-close', distKm < 1400);
        if (tmLbl) tmLbl.textContent = `${enBase.loc.name} • ${distKm.toLocaleString('fr-FR')} km`;
      }

      const spEl = this.container.querySelector('#msl-speed-val');
      const altEl = this.container.querySelector('#msl-alt-val');
      const hpFill = this.container.querySelector('#msl-hp-fill');
      const bFill = this.container.querySelector('#msl-boost-fill');
      const fFill = this.container.querySelector('#msl-fuel-fill');
      if (spEl) spEl.textContent = `MACH ${(m.speed / 5.4).toFixed(1)}`;
      if (altEl) altEl.textContent = `${Math.max(0, (m.pos.length() - PLANET_R) * 1.2).toFixed(1)} km`;
      if (hpFill) hpFill.style.width = `${Math.round((m.hp / m.maxHp) * 100)}%`;
      if (bFill) bFill.style.width = `${Math.round(m.boostFuel)}%`;
      if (fFill) fFill.style.width = `${Math.round((m.fuelSec / m.spec.fuelSec) * 100)}%`;
    }

    _updateBuildingsHUD() {
      const renderStrip = (sideKey, stripId, cntId) => {
        const bldgs = this.bases[sideKey].buildings;
        const alive = bldgs.filter((b) => !b.destroyed).length;
        const cntEl = this.container.querySelector(cntId);
        if (cntEl) cntEl.textContent = `${alive}/${bldgs.length}`;
        const strip = this.container.querySelector(stripId);
        if (strip) {
          strip.innerHTML = bldgs
            .map((b) => {
              const pct = Math.round((b.hp / b.maxHp) * 100);
              return `
                <span class="msl-bldg-pip ${b.destroyed ? 'dead' : ''}" title="${b.name} (${b.hp}/${b.maxHp} HP) — ${b.perk}">
                  <span>${b.destroyed ? '💥' : b.icon}</span>
                  ${!b.destroyed ? `<i class="msl-pip-hp" style="width:${pct}%"></i>` : ''}
                </span>`;
            })
            .join('');
        }
      };
      renderStrip(this.mySide, '#msl-my-bldgs', '#msl-my-count');
      renderStrip(this.enemySide, '#msl-en-bldgs', '#msl-en-count');
    }

    _showCallout(title, sub, colorHex, ms = 1600) {
      const el = this.container.querySelector('#msl-callout');
      if (!el) return;
      el.innerHTML = `<div class="msl-co-title" style="color:${colorHex}">${title}</div><div class="msl-co-sub">${sub}</div>`;
      el.classList.remove('hidden');
      clearTimeout(this._coTimer);
      this._coTimer = setTimeout(() => el.classList.add('hidden'), ms);
    }

    _checkVictory() {
      if (this.matchEnded) return;
      const myAlive = this.bases[this.mySide].buildings.filter((b) => !b.destroyed).length;
      const enAlive = this.bases[this.enemySide].buildings.filter((b) => !b.destroyed).length;
      if (enAlive === 0 || myAlive === 0) {
        this.matchEnded = true;
        this.winnerSide = enAlive === 0 ? this.mySide : this.enemySide;
        const playerWon = this.winnerSide === this.mySide;
        if (this.audio) this.audio.updateEngine(0, false, false);
        if (this.sound && this.sound.playVictory && playerWon) this.sound.playVictory();

        const ov = this.container.querySelector('#msl-end-overlay');
        const titleEl = this.container.querySelector('#msl-end-title');
        const subEl = this.container.querySelector('#msl-end-sub');
        const statsEl = this.container.querySelector('#msl-end-stats');
        if (titleEl) {
          titleEl.textContent = playerWon ? '🏆 BASE ENNEMIE ANÉANTIE !' : '💥 VOTRE BASE EST DÉTRUITE';
          titleEl.style.color = playerWon ? '#CCFF00' : '#FF4655';
        }
        if (subEl) {
          subEl.textContent = playerWon
            ? `Victoire de ${this.sideNames[this.mySide]} — 5/5 bâtiments rasés !`
            : `${this.sideNames[this.enemySide]} a détruit tous vos bâtiments en premier.`;
        }
        if (statsEl) {
          statsEl.innerHTML = `
            <div class="msl-es-box"><span>Missiles lancés</span><strong>${this.myLaunches}</strong></div>
            <div class="msl-es-box"><span>Impacts base</span><strong>${this.myHits}</strong></div>
            <div class="msl-es-box"><span>Anneaux Stunt ⚡</span><strong>${this.myRingsHit}</strong></div>
            <div class="msl-es-box"><span>Caisses orbitales 📦</span><strong>${this.myCratesHit}</strong></div>`;
        }
        ov?.classList.remove('hidden');
      }
    }

    _buildResult() {
      const enDestroyed = this.bases[this.enemySide].buildings.filter((b) => b.destroyed).length;
      return {
        playerWon: this.winnerSide === this.mySide,
        destroyedCount: enDestroyed,
        launches: this.myLaunches,
        ringsHit: this.myRingsHit
      };
    }

    // =========================================================================
    // 1V1 MULTIPLAYER NETWORK SYNC (PeerJS / BroadcastChannel)
    // =========================================================================
    _sendNet(payload) {
      if (this.opts && this.opts.onNetOut) this.opts.onNetOut(payload);
    }

    handleNetIn(payload) {
      if (!this.running || !payload || payload.side === this.mySide) return;

      if (payload.t === 'MPOS' && Array.isArray(payload.p) && Array.isArray(payload.f)) {
        if (!this.enemyMissile) this._spawnEnemyMissile(payload.mt || 'cruise');
        this.enemyMissile.active = true;
        this.enemyMissile.pos.set(payload.p[0], payload.p[1], payload.p[2]);
        this.enemyMissile.forward.set(payload.f[0], payload.f[1], payload.f[2]).normalize();
        this.enemyMissileMesh.visible = true;
        return;
      }

      if (payload.t === 'SHIELD') {
        const eb = this.bases[this.enemySide];
        eb.shieldTimer = 6.5;
        eb.shieldDome.visible = true;
        this._showCallout('🛡️ BOUCLIER ENNEMI ACTIVÉ !', `${this.sideNames[this.enemySide]} a levé son dôme !`, '#00F5D4', 1600);
        return;
      }

      if (payload.t === 'REPAIR' && Array.isArray(payload.hps)) {
        const eb = this.bases[this.enemySide];
        payload.hps.forEach((hp, idx) => {
          if (eb.buildings[idx] && !eb.buildings[idx].destroyed) eb.buildings[idx].hp = hp;
        });
        this._updateBuildingsHUD();
        return;
      }

      if (payload.t === 'FLARE' && Array.isArray(payload.p)) {
        this._spawnFlares(new THREE.Vector3(payload.p[0], payload.p[1], payload.p[2]), new THREE.Vector3(0, 1, 0));
        return;
      }

      if (payload.t === 'IMP' && Array.isArray(payload.p)) {
        const pos = new THREE.Vector3(payload.p[0], payload.p[1], payload.p[2]);
        if (this.enemyMissile) this.enemyMissile.active = false;
        this.enemyMissileMesh.visible = false;
        this._spawnExplosion(pos, payload.nuke ? 7.5 : payload.big ? 4.4 : 2.1, payload.nuke ? 0xfacc15 : 0xff4655, Boolean(payload.nuke));
        if (payload.big && this.audio) this.audio.playExplosion(payload.nuke ? 1.8 : 1.1);
        if (Array.isArray(payload.damaged) && payload.targetSide === this.mySide) {
          for (const d of payload.damaged) {
            const b = this.bases[this.mySide].buildings[d.idx];
            if (b) {
              b.hp = d.hp;
              if (b.hp <= 0 && !b.destroyed) {
                this._markBuildingDestroyed(this.mySide, d.idx);
                this._showCallout(`⚠️ ${b.name.toUpperCase()} DÉTRUIT !`, `${this.sideNames[this.enemySide]} a frappé votre base !`, '#FF4655', 2100);
              }
            }
          }
          this._updateBuildingsHUD();
          this._checkVictory();
        }
      }
    }
  }

  global.TBMissile3D = {
    THEATERS,
    MISSILE_TYPES,
    MissileDuelEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
