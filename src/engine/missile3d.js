// ============================================================================
// TERRA BREAKER 3D v21.0 — FRAPPE MISSILE 3D (SUNLIT OPEN WORLD + HEAVY DRIFT)
// Wide-open natural sunlit 3D valley (rolling green hills, sparkling river,
// village houses, bridges, pine forests, rocky peaks) + TRUE HEAVY AERODYNAMIC
// INERTIA / DRIFT / APPEL-CONTRE-APPEL MISSILE PHYSICS + ULTRA-CLEAN HUD!
// ============================================================================
(function (global) {
  'use strict';

  const BASE_Z = 330; // 660m open valley between South Base (-330) & North Base (+330)
  const WORLD_SIZE = 1350;
  const WATER_Y = 2.0;

  const THEATERS = {
    vallee: {
      id: 'vallee',
      label: '🌿 Vallée Ensoleillée (Rivière & Village)',
      skyHex: 0x7ec8f8,
      fogHex: 0xa6dafc,
      sunHex: 0xfffbeb,
      waterHex: 0x2589d8,
      lowGrass: [0.19, 0.56, 0.23],
      highGrass: [0.27, 0.64, 0.25],
      sand: [0.76, 0.69, 0.48],
      rock: [0.46, 0.49, 0.52],
      snow: [0.92, 0.96, 0.99],
      treeCol: 0x1b5e20,
      oakCol: 0x2e7d32
    },
    canyon: {
      id: 'canyon',
      label: '🏜️ Canyon Rouge (Mesas & Pont)',
      skyHex: 0x89c4f4,
      fogHex: 0xf4cfa0,
      sunHex: 0xffedd5,
      waterHex: 0x0e7490,
      lowGrass: [0.78, 0.54, 0.31],
      highGrass: [0.72, 0.43, 0.24],
      sand: [0.85, 0.68, 0.45],
      rock: [0.58, 0.30, 0.21],
      snow: [0.88, 0.76, 0.62],
      treeCol: 0x4d7c3f,
      oakCol: 0x65a30d
    },
    alpes: {
      id: 'alpes',
      label: '❄️ Vallée Alpine (Neige & Sapins)',
      skyHex: 0x9cd6fa,
      fogHex: 0xd9eeff,
      sunHex: 0xffffff,
      waterHex: 0x0284c7,
      lowGrass: [0.80, 0.89, 0.95],
      highGrass: [0.88, 0.94, 0.99],
      sand: [0.64, 0.74, 0.82],
      rock: [0.42, 0.48, 0.56],
      snow: [0.97, 0.99, 1.0],
      treeCol: 0x164e3f,
      oakCol: 0x1e604b
    }
  };

  const BUILDING_DEFS = [
    { key: 'tank', icon: '🪖', name: 'Char', maxHp: 110, offX: -26, offZ: -10, hitR: 9.0 },
    { key: 'radar', icon: '📡', name: 'Radar', maxHp: 100, offX: 26, offZ: -10, hitR: 8.5 },
    { key: 'hangar', icon: '🏭', name: 'Hangar', maxHp: 130, offX: -24, offZ: 14, hitR: 9.8 },
    { key: 'fuel', icon: '⛽', name: 'Dépôt', maxHp: 100, offX: 24, offZ: 14, hitR: 8.8 },
    { key: 'hq', icon: '🏛️', name: 'QG', maxHp: 155, offX: 0, offZ: 2, hitR: 10.5 }
  ];

  // Continuous organic open-world heightfield (smooth valley + winding river + flanking hills/mountains!)
  function riverCenterZ(x) {
    return Math.sin(x * 0.009) * 44 + Math.cos(x * 0.004) * 22;
  }

  function terrainHeight(x, z) {
    // 1) Base gentle rolling meadow waves
    let h = 5.5
      + Math.sin(x * 0.011) * Math.cos(z * 0.011) * 7.5
      + Math.sin(x * 0.026 + 1.2) * Math.sin(z * 0.021) * 3.2;

    // 2) Scenic flanking hills & mountain ridges far left & right (|x| > 110)
    const side = Math.max(0, Math.abs(x) - 105);
    h += Math.pow(side / 150, 1.75) * 48 * (0.65 + 0.35 * Math.sin(z * 0.018 + x * 0.01));

    // 3) Distant mountain backdrop behind both bases (|z| > 400)
    const endDist = Math.max(0, Math.abs(z) - 395);
    h += Math.pow(endDist / 120, 1.65) * 58;

    // 4) Carve scenic winding river through the middle of the valley!
    const rz = riverCenterZ(x);
    const distRiver = Math.abs(z - rz);
    if (distRiver < 42) {
      const rf = 1 - distRiver / 42;
      const smooth = rf * rf * (3 - 2 * rf);
      h = h * (1 - smooth) + (-0.8) * smooth;
    }

    // 5) Flatten clean elevated military plateaus around Base A (0, -BASE_Z) & Base B (0, +BASE_Z)
    for (const bz of [-BASE_Z, BASE_Z]) {
      const d = Math.hypot(x, z - bz);
      if (d < 92) {
        const bf = Math.min(1, Math.max(0, (92 - d) / 40));
        const sm = bf * bf * (3 - 2 * bf);
        h = h * (1 - sm) + 6.5 * sm;
      }
    }

    // 6) Gentle flat village terrace around (-58, -90) and (58, 95)
    for (const [vx, vz] of [[-58, -95], [58, 95]]) {
      const d = Math.hypot(x - vx, z - vz);
      if (d < 56) {
        const vf = Math.min(1, Math.max(0, (56 - d) / 26));
        const sm = vf * vf * (3 - 2 * vf);
        h = h * (1 - sm) + 6.2 * sm;
      }
    }

    return h;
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
        osc.frequency.value = 64;
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        gain.gain.value = 0.026;
        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        osc.start();
        this.engineOsc = osc; this.engineFilter = filter; this.engineGain = gain;
      } catch {}
    }

    updateEngine(speedRatio, boosting, braking, flying) {
      if (!this.engineGain || !this.ctx) return;
      const muted = Boolean(this.parentSound && this.parentSound.muted);
      const t = this.ctx.currentTime;
      const targetGain = muted || !flying ? 0.0001 : boosting ? 0.068 : braking ? 0.015 : 0.03;
      const targetFreq = 52 + Math.max(0, speedRatio) * 62 + (boosting ? 42 : braking ? -14 : 0);
      const targetCut = boosting ? 900 : braking ? 180 : 280 + Math.max(0, speedRatio) * 240;
      this.engineGain.gain.setTargetAtTime(targetGain, t, 0.07);
      this.engineOsc.frequency.setTargetAtTime(Math.max(30, targetFreq), t, 0.07);
      this.engineFilter.frequency.setTargetAtTime(targetCut, t, 0.07);
    }

    playLaunch() {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(105, t);
      osc.frequency.exponentialRampToValueAtTime(440, t + 0.32);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + 0.38);
    }

    playExplosion(big = true) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const dur = big ? 0.9 : 0.45;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(big ? 112 : 88, t);
      osc.frequency.exponentialRampToValueAtTime(18, t + dur);
      g.gain.setValueAtTime(big ? 0.32 : 0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.05);

      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur * 0.8), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.32));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(big ? 1200 : 750, t);
      filt.frequency.exponentialRampToValueAtTime(95, t + dur * 0.8);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(big ? 0.24 : 0.12, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.8);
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
      this.theater = THEATERS.vallee;

      this.bases = { a: null, b: null };
      this.solidBoxes = [];
      this.spinBlades = [];
      this.clouds = [];
      this.fireParticles = [];
      this.debrisChunks = [];
      this.explosions = [];

      this.myMissile = null;
      this.enemyMissile = null;
      this.myMissileMesh = null;
      this.enemyMissileMesh = null;
      this._cubeGeo = null;
      this._fireAccum = 0;
      this._enFireAccum = 0;

      this.keys = {};
      this.camMode = 'chase';
      this.camPosSmooth = new THREE.Vector3();
      this.camLookSmooth = new THREE.Vector3();
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.impactCam = null;

      this.matchEnded = false;
      this.winnerSide = null;
      this.myLaunches = 0;
      this.myHits = 0;
      this.lastNetSendMs = 0;
      this.lastFrameMs = 0;

      this._onKeyDown = (e) => this._handleKey(e, true);
      this._onKeyUp = (e) => this._handleKey(e, false);
      this._onResize = () => this._handleResize();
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
      this.myLaunches = 0;
      this.myHits = 0;
      this.impactCam = null;
      this.solidBoxes = [];
      this.spinBlades = [];
      this.clouds = [];
      this.fireParticles = [];
      this.debrisChunks = [];
      this.explosions = [];

      const players = Array.isArray(opts.players) ? opts.players : [];
      this.isSoloAI = players.length <= 1;
      const myIdx = Math.max(0, players.findIndex((p) => p.id === opts.myId));
      this.mySide = myIdx % 2 === 0 ? 'a' : 'b';
      this.enemySide = this.mySide === 'a' ? 'b' : 'a';

      const myP = players[myIdx] || { name: 'VOUS', color: '#0284C7' };
      const enemyP = players.find((p, i) => i !== myIdx) || { name: 'IA', color: '#EF4444' };
      this.sideNames = { [this.mySide]: myP.name || 'VOUS', [this.enemySide]: enemyP.name || 'ENNEMI' };
      this.sideColors = { a: '#0284C7', b: '#EF4444' };

      const thKey = opts.theaterId && THEATERS[opts.theaterId] ? opts.theaterId : 'vallee';
      this.theater = THEATERS[thKey];
      this._cubeGeo = new THREE.BoxGeometry(1, 1, 1);

      this._buildDOM();
      this._initThree();
      this._buildOpenWorld();
      this._buildBase('a', -BASE_Z, this.sideColors.a);
      this._buildBase('b', BASE_Z, this.sideColors.b);
      this._buildMissileMeshes();

      this.audio = new MissileAudio(this.sound);
      this.audio.startEngine();

      this._spawnMyMissile();
      this._spawnEnemyMissile();
      this._updateBuildingsHUD();

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('resize', this._onResize);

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
      if (this.audio) { this.audio.stop(); this.audio = null; }
      if (this.renderer) { try { this.renderer.dispose(); } catch {} this.renderer = null; }
      this.scene = null;
      this.camera = null;
      if (this.container) this.container.innerHTML = '';
    }

    // =========================================================================
    // ZERO-CLUTTER PURE HUD (95% PURE OPEN WORLD!)
    // =========================================================================
    _buildDOM() {
      this.container.innerHTML = `
        <div id="msl-canvas-wrap" class="msl-canvas-wrap"></div>
        <div id="msl-tv-overlay" class="msl-tv-overlay hidden"></div>

        <!-- MINIMAL TOP BAR ONLY -->
        <div class="msl-topbar msl-topbar-pure">
          <div class="msl-base-card mine">
            <div class="msl-base-head">
              <span class="msl-base-name">🛡️ ${this.sideNames[this.mySide]}</span>
              <span id="msl-my-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-my-bldgs" class="msl-bldg-strip"></div>
          </div>

          <div class="msl-pure-center">
            <span id="msl-dist-km" class="msl-pure-dist">660 m</span>
            <span id="msl-speed-val" class="msl-pure-spd">230 km/h</span>
          </div>

          <div class="msl-base-card enemy">
            <div class="msl-base-head">
              <span class="msl-base-name">🎯 ${this.sideNames[this.enemySide]}</span>
              <span id="msl-en-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-en-bldgs" class="msl-bldg-strip"></div>
          </div>
        </div>

        <!-- CRISP TARGET MARKER ON ENEMY BASE -->
        <div id="msl-target-marker" class="msl-target-marker">
          <div class="msl-tm-diamond"></div>
          <div id="msl-tm-label" class="msl-tm-label">BASE</div>
        </div>

        <!-- DUAL DRIFT RETICLE: ✕ = NOSE DIRECTION, ○ = REAL VELOCITY DRIFT VECTOR! -->
        <div class="msl-reticle msl-reticle-x" aria-hidden="true">✕</div>
        <div id="msl-drift-dot" class="msl-drift-dot" aria-hidden="true">○</div>

        <div id="msl-callout" class="msl-callout hidden"></div>

        <!-- TINY BOTTOM-RIGHT CONTROLS STRIP (ZERO CLUTTER!) -->
        <div class="msl-pure-footer">
          <span class="msl-pure-keys"><b>ZQSD / Flèches</b> Pilotage (Inertie) • <b>Espace</b> Turbo • <b>Shift</b> Frein</span>
          <button type="button" id="msl-btn-cam" class="nav-pill btn-xs">📷 [C]</button>
          <button type="button" id="msl-btn-respawn" class="nav-pill btn-xs">↺ [X]</button>
          <button type="button" id="msl-btn-quit" class="nav-pill btn-xs danger">Quitter</button>
        </div>

        <!-- CLEAN END SCREEN -->
        <div id="msl-end-overlay" class="msl-end-overlay hidden">
          <div class="msl-end-card">
            <div class="msl-end-kicker">FRAPPE MISSILE 3D • 1V1</div>
            <h2 id="msl-end-title" class="msl-end-title">VICTOIRE !</h2>
            <p id="msl-end-sub" class="msl-end-sub"></p>
            <div id="msl-end-stats" class="msl-end-stats"></div>
            <div class="msl-end-actions">
              <button type="button" id="msl-btn-rematch" class="btn-primary">🚀 Revanche</button>
              <button type="button" id="msl-btn-lobby" class="btn-lime">Salon</button>
            </div>
          </div>
        </div>
      `;

      this.container.querySelector('#msl-btn-cam')?.addEventListener('click', () => this._toggleCamera());
      this.container.querySelector('#msl-btn-respawn')?.addEventListener('click', () => this._selfDestructMyMissile('Relance'));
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
      this.scene.background = new THREE.Color(this.theater.skyHex);
      this.scene.fog = new THREE.Fog(this.theater.fogHex, 340, 1050);

      this.camera = new THREE.PerspectiveCamera(68, W / H, 0.35, 1300);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(W, H);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3b6024, 0.92));
      const sun = new THREE.DirectionalLight(this.theater.sunHex, 1.28);
      sun.position.set(240, 360, 140);
      this.scene.add(sun);

      // Visible glowing sun disc in sky
      const sunOrb = new THREE.Mesh(
        new THREE.SphereGeometry(28, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff8dc })
      );
      sunOrb.position.set(420, 460, 320);
      this.scene.add(sunOrb);
    }

    // =========================================================================
    // BEAUTIFUL NATURAL OPEN WORLD TERRAIN, RIVER, VILLAGE, BRIDGES & FORESTS
    // =========================================================================
    _addSolidBlock(cx, cy, cz, sx, sy, sz, mat, label = 'Obstacle') {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      mesh.position.set(cx, cy, cz);
      this.scene.add(mesh);
      this.solidBoxes.push({
        minX: cx - sx * 0.5, maxX: cx + sx * 0.5,
        minY: cy - sy * 0.5, maxY: cy + sy * 0.5,
        minZ: cz - sz * 0.5, maxZ: cz + sz * 0.5,
        label
      });
    }

    _addHouse(x, z, w, h, d, wallHex, roofHex, hollow = false) {
      const gy = terrainHeight(x, z);
      const wallMat = new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.78 });
      const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.68 });
      if (hollow) {
        // Open barn/house with fly-through center doorway!
        const pw = Math.max(4, w * 0.24);
        this._addSolidBlock(x - (w * 0.5 - pw * 0.5), gy + h * 0.5, z, pw, h, d, wallMat, 'Grange');
        this._addSolidBlock(x + (w * 0.5 - pw * 0.5), gy + h * 0.5, z, pw, h, d, wallMat, 'Grange');
        this._addSolidBlock(x, gy + h + 2, z, w + 2, 4, d + 2, roofMat, 'Toit');
      } else {
        this._addSolidBlock(x, gy + h * 0.5, z, w, h, d, wallMat, 'Maison');
        // Dark window panes for crisp architectural realism
        const winMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, h * 0.28, d + 0.3), winMat);
        win.position.set(x, gy + h * 0.55, z);
        this.scene.add(win);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, Math.min(11, h * 0.65), 4), roofMat);
      roof.position.set(x, gy + h + Math.min(11, h * 0.65) * 0.5 + (hollow ? 3 : 0), z);
      roof.rotation.y = Math.PI / 4;
      this.scene.add(roof);
    }

    _addTree(x, z, scale = 1, isOak = false) {
      const gy = terrainHeight(x, z);
      if (gy < WATER_Y + 1.1) return; // Never place trees inside the river!
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9 * scale, 1.4 * scale, 7.5 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
      );
      trunk.position.set(x, gy + 3.7 * scale, z);
      this.scene.add(trunk);

      if (isOak) {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(6.2 * scale, 0),
          new THREE.MeshStandardMaterial({ color: this.theater.oakCol, roughness: 0.85, flatShading: true })
        );
        crown.position.set(x, gy + 10.5 * scale, z);
        this.scene.add(crown);
      } else {
        const fMat = new THREE.MeshStandardMaterial({ color: this.theater.treeCol, roughness: 0.85, flatShading: true });
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(6.2 * scale, 14 * scale, 6), fMat);
        c1.position.set(x, gy + 11.5 * scale, z);
        this.scene.add(c1);
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(4.4 * scale, 10 * scale, 6), fMat);
        c2.position.set(x, gy + 18.5 * scale, z);
        this.scene.add(c2);
      }

      // Real solid tree collision!
      this.solidBoxes.push({
        minX: x - 3.6 * scale, maxX: x + 3.6 * scale,
        minY: gy, maxY: gy + (isOak ? 15 : 21) * scale,
        minZ: z - 3.6 * scale, maxZ: z + 3.6 * scale,
        label: 'Arbre'
      });
    }

    _addWindmill(x, z) {
      const gy = terrainHeight(x, z);
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.6, 3.0, 34, 8),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 })
      );
      tower.position.set(x, gy + 17, z);
      this.scene.add(tower);
      this.solidBoxes.push({ minX: x - 2.6, maxX: x + 2.6, minY: gy, maxY: gy + 34, minZ: z - 2.6, maxZ: z + 2.6, label: 'Éolienne' });

      const hub = new THREE.Group();
      hub.position.set(x, gy + 33, z + 2.2);
      const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(36, 2.2, 1.0), bMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 36, 1.0), bMat);
      hub.add(b1); hub.add(b2);
      this.scene.add(hub);
      this.spinBlades.push({ group: hub, cx: x, cy: gy + 33, cz: z + 2.2, halfLen: 18, angle: Math.random() * 6.28, speed: 0.85 });
    }

    _buildOpenWorld() {
      // 1) Sculpted Vertex-Colored Low-Poly Open-World Terrain Mesh!
      const segs = 112;
      const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.attributes.position;
      const colors = new Float32Array(posAttr.count * 3);
      const th = this.theater;

      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const y = terrainHeight(vx, vz);
        posAttr.setY(i, y);

        let rgb = th.lowGrass;
        if (y < WATER_Y + 1.4) rgb = th.sand;
        else if (y > 54) rgb = th.snow;
        else if (y > 29) rgb = th.rock;
        else if (y > 12) rgb = th.highGrass;
        // Organic sunlit micro-variation
        const jitter = (Math.sin(vx * 0.08) * Math.cos(vz * 0.08)) * 0.04;
        colors[i * 3] = Math.min(1, Math.max(0, rgb[0] + jitter));
        colors[i * 3 + 1] = Math.min(1, Math.max(0, rgb[1] + jitter));
        colors[i * 3 + 2] = Math.min(1, Math.max(0, rgb[2] + jitter));
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const terrain = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.04, flatShading: true })
      );
      this.scene.add(terrain);

      // 2) Sparkling Blue River Plane
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
        new THREE.MeshStandardMaterial({ color: th.waterHex, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.88 })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = WATER_Y;
      this.scene.add(water);

      // 3) Grand Stone & Steel Arch Bridge crossing the central river!
      const brZ = riverCenterZ(0);
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.4 });
      // Bridge piers in river + long elevated roadway (fly under or over!)
      this._addSolidBlock(-16, 11, brZ - 34, 6, 24, 6, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(16, 11, brZ - 34, 6, 24, 6, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(-16, 11, brZ + 34, 6, 24, 6, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(16, 11, brZ + 34, 6, 24, 6, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(0, 23, brZ, 38, 4.5, 86, steelMat, 'Tablier du pont');
      // Suspension arch towers above bridge!
      this._addSolidBlock(-17, 36, brZ, 3.5, 24, 3.5, steelMat, 'Arche du pont');
      this._addSolidBlock(17, 36, brZ, 3.5, 24, 3.5, steelMat, 'Arche du pont');
      this._addSolidBlock(0, 47, brZ, 38, 3, 3.5, steelMat, 'Traverse du pont');

      // 4) Two Scenic Open-World Villages (South-West & North-East!) — including fly-through barns!
      this._addHouse(-58, -95, 32, 17, 34, 0xd6d3d1, 0xb91c1c, true); // Fly-through red-roof barn!
      this._addHouse(-92, -78, 18, 14, 18, 0xe7e5e4, 0x9a3412, false);
      this._addHouse(-32, -118, 16, 12, 16, 0xf1f5f9, 0x475569, false);
      this._addHouse(-76, -126, 20, 16, 18, 0xd6d3d1, 0x7c2d12, false);

      this._addHouse(58, 95, 32, 17, 34, 0xd6d3d1, 0xb91c1c, true); // Fly-through red-roof barn!
      this._addHouse(92, 78, 18, 14, 18, 0xe7e5e4, 0x9a3412, false);
      this._addHouse(32, 118, 16, 12, 16, 0xf1f5f9, 0x475569, false);
      this._addHouse(76, 126, 20, 16, 18, 0xd6d3d1, 0x7c2d12, false);

      // Scenic Radio Tower & Water Tower
      const rtY = terrainHeight(74, -135);
      this._addSolidBlock(74, rtY + 26, -135, 5, 52, 5, steelMat, 'Tour radio');
      const wtY = terrainHeight(-74, 135);
      this._addSolidBlock(-74, wtY + 20, 135, 10, 40, 10, bridgeMat, 'Château d\'eau');

      // 5) Scenic Windmills spinning gently on the rolling valley hills!
      this._addWindmill(-118, -10);
      this._addWindmill(118, 15);
      this._addWindmill(95, -185);
      this._addWindmill(-95, 185);

      // 6) Natural Organic Forests (76 trees placed strictly on land!)
      let seed = 4219;
      const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < 82; i++) {
        const tx = (rng() - 0.5) * 460;
        const tz = (rng() - 0.5) * 680;
        // Keep bases, bridge lane & village clear
        if (Math.hypot(tx, tz + BASE_Z) < 72 || Math.hypot(tx, tz - BASE_Z) < 72) continue;
        if (Math.abs(tx) < 26 && Math.abs(tz - brZ) < 60) continue;
        if (Math.hypot(tx + 58, tz + 95) < 42 || Math.hypot(tx - 58, tz - 95) < 42) continue;
        this._addTree(tx, tz, 0.85 + rng() * 0.75, rng() < 0.35);
      }

      // 7) Soft Puffy Daylight Clouds drifting gently across the sky
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
      for (let i = 0; i < 18; i++) {
        const cg = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(36 + (i % 3) * 14, 7, 20), cloudMat);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(22, 6, 16), cloudMat);
        b2.position.set(10, 5, 2);
        cg.add(b1); cg.add(b2);
        cg.position.set((rng() - 0.5) * 900, 125 + rng() * 48, (rng() - 0.5) * 950);
        this.scene.add(cg);
        this.clouds.push({ group: cg, speed: 2.5 + rng() * 2.5 });
      }
    }

    _buildBase(sideKey, zPos, colorHex) {
      const baseY = terrainHeight(0, zPos);
      const baseGroup = new THREE.Group();
      baseGroup.position.set(0, baseY, zPos);
      this.scene.add(baseGroup);

      const accentCol = new THREE.Color(colorHex);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(78, 1.0, 50),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
      );
      pad.position.y = 0.5;
      baseGroup.add(pad);

      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 2.0, 110, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      beam.position.y = 55;
      baseGroup.add(beam);

      const buildings = [];
      for (const def of BUILDING_DEFS) {
        const bg = new THREE.Group();
        bg.position.set(def.offX, 1.0, def.offZ);
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.68 });
        const armorMat = new THREE.MeshStandardMaterial({ color: 0x4d5d42, roughness: 0.72 });
        const teamMat = new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.22 });

        if (def.key === 'tank') {
          const hull = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 14), armorMat);
          hull.position.y = 2.1; bg.add(hull);
          const turret = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 8.0), teamMat);
          turret.position.y = 5.8; bg.add(turret);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.8, 10, 8), concreteMat);
          barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 6.0, zPos < 0 ? 7.5 : -7.5);
          bg.add(barrel);
          bg.userData.spinPart = turret;
        } else if (def.key === 'radar') {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 11, 10), concreteMat);
          t.position.y = 5.5; bg.add(t);
          const d = new THREE.Mesh(new THREE.BoxGeometry(8.5, 3.6, 1.1), teamMat);
          d.position.y = 12.2; bg.add(d);
          bg.userData.spinPart = d;
        } else if (def.key === 'hangar') {
          const s = new THREE.Mesh(new THREE.BoxGeometry(12, 8.2, 14), concreteMat);
          s.position.y = 4.1; bg.add(s);
          const rf = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.4, 14.6), teamMat);
          rf.position.y = 8.6; bg.add(rf);
        } else if (def.key === 'fuel') {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 10.5, 14), concreteMat);
          c.position.y = 5.25; bg.add(c);
          const r = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.8, 8, 16), teamMat);
          r.rotation.x = Math.PI / 2; r.position.y = 8.2; bg.add(r);
        } else {
          const b = new THREE.Mesh(new THREE.BoxGeometry(13, 11, 13), concreteMat);
          b.position.y = 5.5; bg.add(b);
          const sp = new THREE.Mesh(new THREE.ConeGeometry(6.2, 10, 4), teamMat);
          sp.rotation.y = Math.PI / 4; sp.position.y = 16; bg.add(sp);
        }

        const crater = new THREE.Mesh(
          new THREE.CylinderGeometry(6.2, 7.6, 0.9, 12),
          new THREE.MeshBasicMaterial({ color: 0x1e293b })
        );
        crater.position.y = 0.45; crater.visible = false; bg.add(crater);

        baseGroup.add(bg);
        const worldPos = new THREE.Vector3(def.offX, baseY + 6.0, zPos + def.offZ);
        buildings.push({ ...def, hp: def.maxHp, destroyed: false, group: bg, crater, worldPos });
      }

      this.bases[sideKey] = {
        side: sideKey,
        center: new THREE.Vector3(0, baseY + 8, zPos),
        zPos,
        baseY,
        group: baseGroup,
        buildings
      };
    }

    _createChunkyMissile(bodyHex, finHex) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.28 });
      const noseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.5 });
      const finMat = new THREE.MeshStandardMaterial({ color: finHex, emissive: finHex, emissiveIntensity: 0.24, roughness: 0.4 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 5.6, 12), bodyMat);
      body.rotation.x = Math.PI / 2; g.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.35, 12), stripeMat);
      band.rotation.x = Math.PI / 2; band.position.z = 0.85; g.add(band);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), noseMat);
      nose.scale.set(1, 1, 1.78); nose.position.z = 2.85; g.add(nose);

      const finH = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.36, 1.9), finMat);
      finH.position.set(0, 0, -2.05); g.add(finH);
      const finV = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.0, 1.9), finMat);
      finV.position.set(0, 0, -2.05); g.add(finV);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.88, 0.8, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      nozzle.rotation.x = Math.PI / 2; nozzle.position.z = -3.0; g.add(nozzle);
      return g;
    }

    _buildMissileMeshes() {
      this.myMissileMesh = this._createChunkyMissile(0xd9e0e8, 0xff6b1a);
      this.scene.add(this.myMissileMesh);
      this.enemyMissileMesh = this._createChunkyMissile(0xfecaca, 0xef4444);
      this.scene.add(this.enemyMissileMesh);
    }

    _spawnFireCube(pos, fwd, boost = false) {
      const cols = boost ? [0xfef08a, 0x38bdf8, 0xf97316] : [0xfacc15, 0xf97316, 0xea580c, 0xef4444];
      const mesh = new THREE.Mesh(
        this._cubeGeo,
        new THREE.MeshBasicMaterial({ color: cols[Math.floor(Math.random() * cols.length)], transparent: true, opacity: 0.92 })
      );
      const sz = 1.15 + Math.random() * 0.95;
      mesh.scale.setScalar(sz);
      mesh.position.copy(pos).addScaledVector(fwd, -3.5).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7)
      );
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.scene.add(mesh);
      this.fireParticles.push({
        mesh,
        vel: fwd.clone().multiplyScalar(-9).add(new THREE.Vector3((Math.random() - 0.5) * 3, 1.8 + Math.random() * 2.5, (Math.random() - 0.5) * 3)),
        age: 0, dur: 0.58 + Math.random() * 0.25, initScale: sz
      });
      if (this.fireParticles.length > 115) {
        const old = this.fireParticles.shift();
        this.scene.remove(old.mesh);
      }
    }

    _spawnVoxelDebris(pos, count = 22, big = false) {
      const cols = [0xf97316, 0xfacc15, 0xef4444, 0x475569, 0x1e293b];
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(this._cubeGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
        mesh.scale.setScalar((big ? 2.1 : 1.3) + Math.random() * 1.8);
        mesh.position.copy(pos);
        this.scene.add(mesh);
        this.debrisChunks.push({
          mesh,
          vel: new THREE.Vector3((Math.random() - 0.5) * (big ? 72 : 44), 16 + Math.random() * (big ? 45 : 26), (Math.random() - 0.5) * (big ? 72 : 44)),
          age: 0, dur: 1.45 + Math.random() * 0.7
        });
      }
    }

    _spawnMyMissile() {
      const home = this.bases[this.mySide];
      const dirZ = this.mySide === 'a' ? 1 : -1;
      const startPos = new THREE.Vector3(0, home.baseY + 18, home.zPos + dirZ * 20);
      const yaw = dirZ > 0 ? 0 : Math.PI;
      const initFwd = new THREE.Vector3(0, 0, dirZ);

      // TRUE HEAVY INERTIA / DRIFT / APPEL–CONTRE-APPEL STATE!
      this.myMissile = {
        active: true,
        pos: startPos,
        vel: initFwd.clone().multiplyScalar(58),
        noseDir: initFwd.clone(),
        yaw,
        pitch: 0.04,
        roll: 0,
        yawVel: 0,
        pitchVel: 0,
        rollVel: 0,
        respawnTimer: 0
      };
      this.myLaunches += 1;
      this.myMissileMesh.visible = true;
      this.camPosSmooth.set(startPos.x, startPos.y + 6, startPos.z - dirZ * 18);
      this.camLookSmooth.copy(startPos).addScaledVector(initFwd, 36);
      if (this.audio) this.audio.playLaunch();
    }

    _spawnEnemyMissile() {
      const home = this.bases[this.enemySide];
      const dirZ = this.enemySide === 'a' ? 1 : -1;
      const laneX = [-75, -18, 18, 75][Math.floor(Math.random() * 4)];
      const laneY = 26 + Math.random() * 20;
      this.enemyMissile = {
        active: true,
        pos: new THREE.Vector3(laneX * 0.35, home.baseY + 20, home.zPos + dirZ * 20),
        forward: new THREE.Vector3(0, 0, dirZ),
        speed: 44,
        laneX,
        laneY,
        targetBldgIdx: this._pickAliveBuildingIdx(this.mySide),
        respawnTimer: 0
      };
      this.enemyMissileMesh.visible = true;
    }

    _pickAliveBuildingIdx(sideKey) {
      const list = this.bases[sideKey].buildings;
      const alive = list.map((b, i) => ({ b, i })).filter((x) => !x.b.destroyed);
      return alive.length ? alive[Math.floor(Math.random() * alive.length)].i : 0;
    }

    _handleKey(e, down) {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys[k] = down;
      if (down) {
        if (k === 'c') this._toggleCamera();
        else if (k === 'x' || k === 'backspace') this._selfDestructMyMissile('Relance');
      }
    }

    _toggleCamera() {
      this.camMode = this.camMode === 'chase' ? 'nose' : 'chase';
      const btn = this.container.querySelector('#msl-btn-cam');
      const tv = this.container.querySelector('#msl-tv-overlay');
      if (btn) btn.textContent = this.camMode === 'chase' ? '📷 [C]' : '🎯 [C]';
      if (tv) tv.classList.toggle('hidden', this.camMode !== 'nose');
    }

    _handleResize() {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    _checkSolidObstacleHit(pos) {
      const r = 1.5;
      for (const box of this.solidBoxes) {
        if (
          pos.x + r > box.minX && pos.x - r < box.maxX &&
          pos.y + r > box.minY && pos.y - r < box.maxY &&
          pos.z + r > box.minZ && pos.z - r < box.maxZ
        ) {
          return box.label;
        }
      }
      for (const sb of this.spinBlades) {
        if (Math.abs(pos.z - sb.cz) < 3.0) {
          const dx = pos.x - sb.cx, dy = pos.y - sb.cy;
          if (Math.hypot(dx, dy) < sb.halfLen + 1.2) {
            const c = Math.cos(-sb.angle), s = Math.sin(-sb.angle);
            const lx = dx * c - dy * s, ly = dx * s + dy * c;
            if ((Math.abs(lx) < sb.halfLen && Math.abs(ly) < 2.2) || (Math.abs(ly) < sb.halfLen && Math.abs(lx) < 2.2)) {
              return 'Éolienne';
            }
          }
        }
      }
      return null;
    }

    // =========================================================================
    // MAIN 60FPS LOOP — HEAVY AERODYNAMIC DRIFT & APPEL / CONTRE-APPEL PHYSICS!
    // =========================================================================
    _tick(dt, now) {
      for (const cl of this.clouds) {
        cl.group.position.x += cl.speed * dt;
        if (cl.group.position.x > 480) cl.group.position.x = -480;
      }
      for (const sb of this.spinBlades) {
        sb.angle += sb.speed * dt;
        sb.group.rotation.z = sb.angle;
      }
      for (const side of ['a', 'b']) {
        for (const b of this.bases[side].buildings) {
          if (!b.destroyed && b.group.userData.spinPart) b.group.userData.spinPart.rotation.y += dt * 1.5;
        }
      }

      if (!this.matchEnded) {
        this._tickMyMissile(dt, now);
        if (this.isSoloAI) this._tickEnemyAIMissile(dt);
        else this._tickRemoteEnemyMissile(dt);
        this._checkMidAirInterception();
      }

      this._tickParticlesAndExplosions(dt);
      this._updateCamera(dt);
      this._updateHUD();
    }

    _tickMyMissile(dt, now) {
      const m = this.myMissile;
      if (!m) return;
      if (!m.active) {
        m.respawnTimer -= dt;
        if (this.audio) this.audio.updateEngine(0, false, false, false);
        if (m.respawnTimer <= 0 && !this.matchEnded) {
          this.impactCam = null;
          this._spawnMyMissile();
        }
        return;
      }

      // 1) Read Raw Steering Torque Inputs
      let yawIn = 0;
      if (this.keys['q'] || this.keys['a'] || this.keys['arrowleft']) yawIn += 1;
      if (this.keys['d'] || this.keys['arrowright']) yawIn -= 1;

      let pitchIn = 0;
      if (this.keys['z'] || this.keys['w'] || this.keys['arrowup']) pitchIn -= 1; // Nose down
      if (this.keys['s'] || this.keys['arrowdown']) pitchIn += 1; // Pull up

      const boosting = Boolean(this.keys[' ']);
      const braking = Boolean(this.keys['shift']) && !boosting;

      // 2) HEAVY ROTATIONAL INERTIA (Real Appel / Contre-Appel!!)
      // Low natural damping means releasing Q/D does NOT stop your turn — you MUST counter-steer!
      const yawTorque = 3.5;
      const pitchTorque = 3.2;
      m.yawVel += yawIn * yawTorque * dt;
      m.pitchVel += pitchIn * pitchTorque * dt;

      // Subtle aerodynamic rotational resistance (light enough that counter-steering is genuinely needed!)
      const yawDamp = Math.exp(-0.92 * dt);
      const pitchDamp = Math.exp(-1.18 * dt);
      m.yawVel *= yawDamp;
      m.pitchVel *= pitchDamp;
      m.yawVel = Math.max(-2.3, Math.min(2.3, m.yawVel));
      m.pitchVel = Math.max(-1.8, Math.min(1.8, m.pitchVel));

      m.yaw += m.yawVel * dt;
      m.pitch = Math.max(-1.15, Math.min(0.95, m.pitch + m.pitchVel * dt));

      // Steep banking roll driven by angular velocity (visceral GTA stunt tilt!)
      const targetRoll = Math.max(-1.28, Math.min(1.28, -m.yawVel * 0.72));
      m.rollVel += (targetRoll - m.roll) * 14 * dt;
      m.rollVel *= Math.exp(-4.2 * dt);
      m.roll += m.rollVel * dt;

      // Compute nose unit direction vector
      const cp = Math.cos(m.pitch);
      m.noseDir.set(Math.sin(m.yaw) * cp, Math.sin(m.pitch), Math.cos(m.yaw) * cp).normalize();

      // 3) REAL AERODYNAMIC DRIFT VELOCITY & GRAVITY!
      // Thrust pushes along noseDir, aerodynamic fins gradually align vel toward noseDir (real lateral slip!)
      const thrustAccel = boosting ? 98 : braking ? 18 : 58;
      const dragCoeff = braking ? 0.95 : 0.78;
      m.vel.addScaledVector(m.noseDir, thrustAccel * dt);

      // Gravity pulls missile slightly downward (stronger drop when steeply banked!)
      const bankLiftLoss = 1 - Math.cos(m.roll) * 0.65;
      m.vel.y -= (9.2 + bankLiftLoss * 8.5) * dt;

      // Aerodynamic lift/fin alignment (LOW grip = big dramatic drift sideways in sharp turns!)
      const speed = m.vel.length();
      const desiredVel = m.noseDir.clone().multiplyScalar(speed);
      const finGrip = boosting ? 1.25 : 1.58; // Faster = wider drift!
      m.vel.lerp(desiredVel, Math.min(1, finGrip * dt));

      // Speed drag cap
      const maxSpd = boosting ? 112 : braking ? 42 : 70;
      const curSpd = m.vel.length();
      if (curSpd > maxSpd) {
        m.vel.multiplyScalar(Math.max(maxSpd / curSpd, Math.exp(-dragCoeff * dt)));
      } else if (curSpd < 28) {
        m.vel.setLength(28);
      }

      // Advance position!
      m.pos.addScaledVector(m.vel, dt);

      // Soft world boundary wrap-back or respawn
      if (m.pos.y > 165) { m.pos.y = 165; if (m.vel.y > 0) m.vel.y *= 0.4; }
      if (Math.abs(m.pos.x) > 540 || Math.abs(m.pos.z) > 560) {
        this._selfDestructMyMissile('Hors zone !');
        return;
      }

      // Orient 3D chunky missile along its NOSE (so you visually see the missile drifting sideways against its exhaust!)
      this.myMissileMesh.position.copy(m.pos);
      this.myMissileMesh.lookAt(m.pos.clone().add(m.noseDir));
      this.myMissileMesh.rotateZ(m.roll);

      // Iconic billowing voxel fire cubes pouring from tail!
      this._fireAccum += dt;
      if (this._fireAccum >= (boosting ? 0.015 : 0.026)) {
        this._fireAccum = 0;
        this._spawnFireCube(m.pos, m.noseDir, boosting);
      }

      if (this.audio) this.audio.updateEngine((curSpd - 30) / 80, boosting, braking, true);

      // Sync 1v1 P2P
      if (!this.isSoloAI && now - this.lastNetSendMs > 50) {
        this.lastNetSendMs = now;
        this._sendNet({
          t: 'MPOS',
          side: this.mySide,
          p: [Number(m.pos.x.toFixed(1)), Number(m.pos.y.toFixed(1)), Number(m.pos.z.toFixed(1))],
          f: [Number(m.noseDir.x.toFixed(3)), Number(m.noseDir.y.toFixed(3)), Number(m.noseDir.z.toFixed(3))]
        });
      }

      // Check Enemy Base Building Hits!
      const enBase = this.bases[this.enemySide];
      for (let i = 0; i < enBase.buildings.length; i++) {
        const b = enBase.buildings[i];
        if (!b.destroyed && m.pos.distanceTo(b.worldPos) <= b.hitR) {
          this._detonateMyMissile(m.pos.clone(), i);
          return;
        }
      }

      // Check Solid Obstacle Hit (houses, bridge, trees, windmills)
      const hitObs = this._checkSolidObstacleHit(m.pos);
      if (hitObs) {
        this._crashOnTerrainOrObstacle(m.pos.clone(), hitObs);
        return;
      }

      // Check Open-World Terrain or River Splash!
      const gY = Math.max(WATER_Y, terrainHeight(m.pos.x, m.pos.z));
      if (m.pos.y <= gY + 1.1) {
        const nearEnemy = m.pos.distanceTo(enBase.center) < 52;
        if (nearEnemy) {
          this._detonateMyMissile(new THREE.Vector3(m.pos.x, gY + 1.1, m.pos.z), -1);
        } else {
          this._crashOnTerrainOrObstacle(new THREE.Vector3(m.pos.x, gY + 1.1, m.pos.z), gY <= WATER_Y + 0.1 ? 'Rivière' : 'Relief');
        }
      }
    }

    _crashOnTerrainOrObstacle(pos, label) {
      const m = this.myMissile;
      if (!m || !m.active) return;
      m.active = false;
      m.respawnTimer = 1.35;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(pos, 11, label === 'Rivière' ? 0x38bdf8 : 0xf97316);
      this._spawnVoxelDebris(pos, 15, false);
      if (this.audio) this.audio.playExplosion(false);
      this.shakeTime = 0.4; this.shakeMag = 1.7;
      this.impactCam = { center: pos.clone(), timer: 1.25, angle: Math.random() * 6.28 };
      this._showCallout(`💥 CRASH (${label})`, 'Relance…', '#FF4655', 1150);
    }

    _detonateMyMissile(impactPos, directBldgIdx) {
      const m = this.myMissile;
      if (!m || !m.active) return;
      m.active = false;
      m.respawnTimer = 1.75;
      this.myMissileMesh.visible = false;

      const enBase = this.bases[this.enemySide];
      const damaged = [];
      const destroyedNow = [];
      for (let i = 0; i < enBase.buildings.length; i++) {
        const b = enBase.buildings[i];
        if (b.destroyed) continue;
        const dist = impactPos.distanceTo(b.worldPos);
        if (i === directBldgIdx || dist <= 20) {
          const dmg = i === directBldgIdx ? 160 : Math.round(115 * Math.max(0.25, 1 - dist / 22));
          b.hp = Math.max(0, b.hp - dmg);
          damaged.push({ idx: i, hp: b.hp });
          if (b.hp <= 0) {
            this._markBuildingDestroyed(this.enemySide, i);
            destroyedNow.push(b.name);
          }
        }
      }

      const hitBase = damaged.length > 0;
      if (hitBase) this.myHits += 1;

      this._spawnExplosion(impactPos, hitBase ? 21 : 11, 0xf97316);
      this._spawnVoxelDebris(impactPos, hitBase ? 26 : 14, hitBase);
      if (this.audio) this.audio.playExplosion(hitBase);
      this.shakeTime = hitBase ? 0.65 : 0.35; this.shakeMag = hitBase ? 2.2 : 1.2;
      this.impactCam = { center: impactPos.clone(), timer: 1.65, angle: Math.random() * 6.28 };

      if (!this.isSoloAI) {
        this._sendNet({
          t: 'IMP',
          side: this.mySide,
          p: [impactPos.x, impactPos.y, impactPos.z],
          big: hitBase,
          targetSide: this.enemySide,
          damaged
        });
      }

      if (destroyedNow.length > 0) {
        this._showCallout(`💥 ${destroyedNow.join(' & ').toUpperCase()} DÉTRUIT !`, 'IMPACT DIRECT', '#CCFF00', 1750);
      } else if (hitBase) {
        this._showCallout('🔥 TOUCHÉ !', 'Continuez sur la cible !', '#FACC15', 1300);
      }

      this._updateBuildingsHUD();
      this._checkVictory();
    }

    _selfDestructMyMissile(reason) {
      const m = this.myMissile;
      if (!m || !m.active || this.matchEnded) return;
      m.active = false;
      m.respawnTimer = 0.9;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(m.pos.clone(), 9, 0xf97316);
      if (this.audio) this.audio.playExplosion(false);
      this._showCallout('↺ RELANCE', reason || '', '#E2E8F0', 900);
    }

    _tickEnemyAIMissile(dt) {
      const em = this.enemyMissile;
      if (!em) return;
      if (!em.active) {
        em.respawnTimer -= dt;
        if (em.respawnTimer <= 0 && !this.matchEnded) this._spawnEnemyMissile();
        return;
      }

      const myBase = this.bases[this.mySide];
      const tgtBldg = myBase.buildings[em.targetBldgIdx] || myBase.buildings[0];
      const tgtPos = tgtBldg.destroyed ? myBase.center : tgtBldg.worldPos;
      const distToBase = em.pos.distanceTo(myBase.center);

      const aimPt = distToBase < 120 ? tgtPos.clone() : new THREE.Vector3(em.laneX, em.laneY, tgtPos.z);
      em.forward.lerp(aimPt.sub(em.pos).normalize(), Math.min(1, dt * 2.1)).normalize();
      em.pos.addScaledVector(em.forward, em.speed * dt);
      const minY = terrainHeight(em.pos.x, em.pos.z) + 9;
      if (em.pos.y < minY && distToBase > 55) em.pos.y = minY;

      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.lookAt(em.pos.clone().add(em.forward));
      this._enFireAccum += dt;
      if (this._enFireAccum >= 0.04) {
        this._enFireAccum = 0;
        this._spawnFireCube(em.pos, em.forward, false);
      }

      if (em.pos.distanceTo(tgtPos) <= 10 || (distToBase < 38 && em.pos.y <= myBase.baseY + 4)) {
        em.active = false;
        em.respawnTimer = 4.6;
        this.enemyMissileMesh.visible = false;

        let hitName = null;
        if (!tgtBldg.destroyed && Math.random() < 0.72) {
          tgtBldg.hp = Math.max(0, tgtBldg.hp - 110);
          if (tgtBldg.hp <= 0) {
            this._markBuildingDestroyed(this.mySide, em.targetBldgIdx);
            hitName = tgtBldg.name;
          }
        }
        this._spawnExplosion(em.pos.clone(), 18, 0xf97316);
        this._spawnVoxelDebris(em.pos.clone(), 18, true);
        if (hitName) {
          if (this.audio) this.audio.playExplosion(true);
          this._showCallout(`⚠️ ${hitName.toUpperCase()} DÉTRUIT !`, 'L\'ennemi a touché ta base', '#FF4655', 1650);
        }
        this._updateBuildingsHUD();
        this._checkVictory();
      }
    }

    _tickRemoteEnemyMissile(dt) {
      const em = this.enemyMissile;
      if (!em || !em.active) return;
      em.pos.addScaledVector(em.forward, em.speed * dt * 0.45);
      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.lookAt(em.pos.clone().add(em.forward));
      this._enFireAccum += dt;
      if (this._enFireAccum >= 0.04) {
        this._enFireAccum = 0;
        this._spawnFireCube(em.pos, em.forward, false);
      }
    }

    _checkMidAirInterception() {
      if (!this.myMissile?.active || !this.enemyMissile?.active) return;
      if (this.myMissile.pos.distanceTo(this.enemyMissile.pos) < 9.0) {
        const mid = this.myMissile.pos.clone().lerp(this.enemyMissile.pos, 0.5);
        this.myMissile.active = false; this.myMissile.respawnTimer = 1.4; this.myMissileMesh.visible = false;
        this.enemyMissile.active = false; this.enemyMissile.respawnTimer = 2.8; this.enemyMissileMesh.visible = false;
        this._spawnExplosion(mid, 19, 0xfacc15);
        this._spawnVoxelDebris(mid, 20, true);
        if (this.audio) this.audio.playExplosion(true);
        this._showCallout('💥 COLLISION EN VOL !', 'Les 2 missiles explosent !', '#FACC15', 1500);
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

    _spawnExplosion(pos, maxR, colorHex) {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(1.0, 14, 10),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.96 })
      );
      core.position.copy(pos);
      this.scene.add(core);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 2.0, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.position.set(pos.x, Math.max(WATER_Y + 0.5, pos.y), pos.z);
      ring.rotation.x = -Math.PI / 2;
      this.scene.add(ring);
      this.explosions.push({ core, ring, age: 0, dur: 1.05, maxR });
    }

    _tickParticlesAndExplosions(dt) {
      for (let i = this.fireParticles.length - 1; i >= 0; i--) {
        const fp = this.fireParticles[i];
        fp.age += dt;
        const p = fp.age / fp.dur;
        fp.mesh.position.addScaledVector(fp.vel, dt);
        fp.mesh.scale.setScalar(fp.initScale * (1 + p * 0.9));
        fp.mesh.material.opacity = Math.max(0, (1 - p) * 0.9);
        if (p >= 1) { this.scene.remove(fp.mesh); this.fireParticles.splice(i, 1); }
      }
      for (let i = this.debrisChunks.length - 1; i >= 0; i--) {
        const dc = this.debrisChunks[i];
        dc.age += dt;
        dc.vel.y -= 48 * dt;
        dc.mesh.position.addScaledVector(dc.vel, dt);
        const gy = terrainHeight(dc.mesh.position.x, dc.mesh.position.z);
        if (dc.mesh.position.y < gy + 0.8) { dc.mesh.position.y = gy + 0.8; dc.vel.y *= -0.35; }
        dc.mesh.rotation.x += dt * 5; dc.mesh.rotation.y += dt * 4;
        if (dc.age >= dc.dur) { this.scene.remove(dc.mesh); this.debrisChunks.splice(i, 1); }
      }
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = Math.min(1, ex.age / ex.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        ex.core.scale.setScalar(1 + ease * ex.maxR);
        ex.core.material.opacity = Math.max(0, (1 - p) * 0.92);
        ex.ring.scale.setScalar(1 + ease * ex.maxR * 1.4);
        ex.ring.material.opacity = Math.max(0, (1 - p) * 0.85);
        if (p >= 1) { this.scene.remove(ex.core); this.scene.remove(ex.ring); this.explosions.splice(i, 1); }
      }
    }

    _updateCamera(dt) {
      if (this.impactCam && this.impactCam.timer > 0) {
        this.impactCam.timer -= dt;
        this.impactCam.angle += dt * 1.1;
        this.camera.position.set(
          this.impactCam.center.x + Math.cos(this.impactCam.angle) * 42,
          Math.max(22, this.impactCam.center.y + 24),
          this.impactCam.center.z + Math.sin(this.impactCam.angle) * 42
        );
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(this.impactCam.center);
        return;
      }

      const m = this.myMissile;
      if (!m || !m.active) return;

      if (this.camMode === 'nose') {
        const nosePos = m.pos.clone().addScaledVector(m.noseDir, 4.6);
        this.camera.position.copy(nosePos);
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(nosePos.clone().addScaledVector(m.noseDir, 50));
        return;
      }

      // Close dynamic chase cam lagging slightly behind velocity vector so you FEEL the drift!
      const velDir = m.vel.clone().normalize();
      const followDir = velDir.clone().lerp(m.noseDir, 0.45).normalize();
      const speed = m.vel.length();
      const backDist = speed > 82 ? 21 : 16.5;
      const desiredCam = m.pos.clone().addScaledVector(followDir, -backDist);
      desiredCam.y = Math.max(terrainHeight(desiredCam.x, desiredCam.z) + 3.2, desiredCam.y + 5.2);

      this.camPosSmooth.lerp(desiredCam, Math.min(1, dt * 8.5));
      const lookTarget = m.pos.clone().addScaledVector(m.noseDir, 36);
      this.camLookSmooth.lerp(lookTarget, Math.min(1, dt * 10));

      const camFinal = this.camPosSmooth.clone();
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        camFinal.x += (Math.random() - 0.5) * this.shakeMag;
        camFinal.y += (Math.random() - 0.5) * this.shakeMag;
      }
      this.camera.position.copy(camFinal);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(this.camLookSmooth);

      const targetFov = speed > 82 ? 82 : 68;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    _updateHUD() {
      const m = this.myMissile;
      if (!m) return;
      const enBase = this.bases[this.enemySide];
      const distM = Math.round(m.pos.distanceTo(enBase.center));
      const kmh = Math.round(m.vel.length() * 4.2);

      const distEl = this.container.querySelector('#msl-dist-km');
      if (distEl) distEl.textContent = `${distM} m`;
      const spEl = this.container.querySelector('#msl-speed-val');
      if (spEl) spEl.textContent = `${kmh} km/h`;

      const W = window.innerWidth, H = window.innerHeight;
      // 1) Project Enemy Base Target Diamond
      const marker = this.container.querySelector('#msl-target-marker');
      const tmLbl = this.container.querySelector('#msl-tm-label');
      if (marker && this.camera) {
        const proj = enBase.center.clone().add(new THREE.Vector3(0, 16, 0)).project(this.camera);
        let sx = (proj.x * 0.5 + 0.5) * W;
        let sy = (-proj.y * 0.5 + 0.5) * H;
        if (proj.z >= 1) { sx = W - sx; sy = H - 65; }
        sx = Math.max(44, Math.min(W - 44, sx));
        sy = Math.max(88, Math.min(H - 65, sy));
        marker.style.transform = `translate(${sx}px, ${sy}px)`;
        marker.classList.toggle('is-close', distM < 150);
        if (tmLbl) tmLbl.textContent = `${distM} m`;
      }

      // 2) Project REAL Velocity Drift Marker ○ (makes appel / contre-appel super intuitive!)
      const driftDot = this.container.querySelector('#msl-drift-dot');
      if (driftDot && this.camera && m.active) {
        const velPt = m.pos.clone().addScaledVector(m.vel.clone().normalize(), 60).project(this.camera);
        const dx = Math.max(24, Math.min(W - 24, (velPt.x * 0.5 + 0.5) * W));
        const dy = Math.max(24, Math.min(H - 24, (-velPt.y * 0.5 + 0.5) * H));
        driftDot.style.transform = `translate(${dx}px, ${dy}px)`;
      }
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
              return `<span class="msl-bldg-pip ${b.destroyed ? 'dead' : ''}" title="${b.name}"><span>${b.destroyed ? '💥' : b.icon}</span>${!b.destroyed ? `<i class="msl-pip-hp" style="width:${pct}%"></i>` : ''}</span>`;
            })
            .join('');
        }
      };
      renderStrip(this.mySide, '#msl-my-bldgs', '#msl-my-count');
      renderStrip(this.enemySide, '#msl-en-bldgs', '#msl-en-count');
    }

    _showCallout(title, sub, colorHex, ms = 1350) {
      const el = this.container.querySelector('#msl-callout');
      if (!el) return;
      el.innerHTML = `<div class="msl-co-title" style="color:${colorHex}">${title}</div>${sub ? `<div class="msl-co-sub">${sub}</div>` : ''}`;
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
        if (this.audio) this.audio.updateEngine(0, false, false, false);
        if (this.sound && this.sound.playVictory && playerWon) this.sound.playVictory();

        const ov = this.container.querySelector('#msl-end-overlay');
        const titleEl = this.container.querySelector('#msl-end-title');
        const subEl = this.container.querySelector('#msl-end-sub');
        const statsEl = this.container.querySelector('#msl-end-stats');
        if (titleEl) {
          titleEl.textContent = playerWon ? '🏆 BASE ENNEMIE RASÉE !' : '💥 TA BASE EST DÉTRUITE';
          titleEl.style.color = playerWon ? '#CCFF00' : '#FF4655';
        }
        if (subEl) subEl.textContent = playerWon ? `${this.sideNames[this.mySide]} remporte le 1v1 !` : `${this.sideNames[this.enemySide]} a gagné le 1v1.`;
        if (statsEl) {
          statsEl.innerHTML = `
            <div class="msl-es-box"><span>Missiles</span><strong>${this.myLaunches}</strong></div>
            <div class="msl-es-box"><span>Impacts</span><strong>${this.myHits}</strong></div>`;
        }
        ov?.classList.remove('hidden');
      }
    }

    _buildResult() {
      const enDestroyed = this.bases[this.enemySide].buildings.filter((b) => b.destroyed).length;
      return { playerWon: this.winnerSide === this.mySide, destroyedCount: enDestroyed, launches: this.myLaunches, ringsHit: 0 };
    }

    _sendNet(payload) {
      if (this.opts && this.opts.onNetOut) this.opts.onNetOut(payload);
    }

    handleNetIn(payload) {
      if (!this.running || !payload || payload.side === this.mySide) return;
      if (payload.t === 'MPOS' && Array.isArray(payload.p) && Array.isArray(payload.f)) {
        if (!this.enemyMissile) this._spawnEnemyMissile();
        this.enemyMissile.active = true;
        this.enemyMissile.pos.set(payload.p[0], payload.p[1], payload.p[2]);
        this.enemyMissile.forward.set(payload.f[0], payload.f[1], payload.f[2]).normalize();
        this.enemyMissileMesh.visible = true;
        return;
      }
      if (payload.t === 'IMP' && Array.isArray(payload.p)) {
        const pos = new THREE.Vector3(payload.p[0], payload.p[1], payload.p[2]);
        if (this.enemyMissile) this.enemyMissile.active = false;
        this.enemyMissileMesh.visible = false;
        this._spawnExplosion(pos, payload.big ? 19 : 11, 0xf97316);
        this._spawnVoxelDebris(pos, 18, Boolean(payload.big));
        if (payload.big && this.audio) this.audio.playExplosion(true);
        if (Array.isArray(payload.damaged) && payload.targetSide === this.mySide) {
          for (const d of payload.damaged) {
            const b = this.bases[this.mySide].buildings[d.idx];
            if (b) {
              b.hp = d.hp;
              if (b.hp <= 0 && !b.destroyed) {
                this._markBuildingDestroyed(this.mySide, d.idx);
                this._showCallout(`⚠️ ${b.name.toUpperCase()} DÉTRUIT !`, '', '#FF4655', 1600);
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
    terrainHeight,
    MissileDuelEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
