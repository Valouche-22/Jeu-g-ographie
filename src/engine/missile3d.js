// ============================================================================
// TERRA BREAKER 3D v22.0 — FRAPPE MISSILE 3D (SUNLIT OPEN WORLD + MINI-VILLAGES)
//  - Vast 1550m sunlit open world (rolling hills, golden wheat fields, winding
//    river, country roads, grand arch bridge, hamlets, hilltop towers, windmills)
//  - Each base is a sprawling sunlit MINI-VILLAGE (~210m x 145m) with 5 LARGE,
//    widely-spaced iconic destructible landmarks (Mairie, Clocher, Grande Grange,
//    Château d'Eau, Dépôt & Garage) + persistent smoking ruins!
//  - True heavy inertia / aerodynamic drift (Appel / Contre-Appel) physics!
//  - Native multi-touch virtual joystick + Turbo/Frein controls on mobile
//    (hidden on PC — desktop remains 100% keyboard clean!).
// ============================================================================
(function (global) {
  'use strict';

  const BASE_Z = 375; // 750m scenic valley between South Village (-375) & North Village (+375)
  const WORLD_SIZE = 1550;
  const WATER_Y = 2.0;

  const THEATERS = {
    vallee: {
      id: 'vallee',
      label: '🌿 Vallée Ensoleillée (Mini-Villages & Rivière)',
      skyHex: 0x76c4f8,
      fogHex: 0xa7dcfe,
      sunHex: 0xfffbeb,
      waterHex: 0x2284d4,
      lowGrass: [0.20, 0.58, 0.24],
      highGrass: [0.28, 0.65, 0.26],
      field: [0.78, 0.69, 0.28],
      road: [0.58, 0.52, 0.41],
      sand: [0.78, 0.71, 0.50],
      rock: [0.47, 0.50, 0.53],
      snow: [0.93, 0.96, 0.99],
      treeCol: 0x1b5e20,
      oakCol: 0x2e7d32
    },
    canyon: {
      id: 'canyon',
      label: '🏜️ Canyon Rouge (Villages Mesa & Pont)',
      skyHex: 0x89c4f4,
      fogHex: 0xf4cfa0,
      sunHex: 0xffedd5,
      waterHex: 0x0e7490,
      lowGrass: [0.78, 0.54, 0.31],
      highGrass: [0.72, 0.43, 0.24],
      field: [0.84, 0.64, 0.34],
      road: [0.64, 0.48, 0.35],
      sand: [0.85, 0.68, 0.45],
      rock: [0.58, 0.30, 0.21],
      snow: [0.88, 0.76, 0.62],
      treeCol: 0x4d7c3f,
      oakCol: 0x65a30d
    },
    alpes: {
      id: 'alpes',
      label: '❄️ Vallée Alpine (Villages Neige & Sapins)',
      skyHex: 0x9cd6fa,
      fogHex: 0xd9eeff,
      sunHex: 0xffffff,
      waterHex: 0x0284c7,
      lowGrass: [0.82, 0.90, 0.96],
      highGrass: [0.89, 0.94, 0.99],
      field: [0.75, 0.85, 0.92],
      road: [0.56, 0.62, 0.68],
      sand: [0.64, 0.74, 0.82],
      rock: [0.42, 0.48, 0.56],
      snow: [0.97, 0.99, 1.0],
      treeCol: 0x164e3f,
      oakCol: 0x1e604b
    }
  };

  // 5 BIG, widely-spaced Mini-Village landmark buildings (60m–150m apart!)
  const BUILDING_DEFS = [
    { key: 'mairie',  icon: '🏛️', name: 'Mairie',       maxHp: 160, offX:   0, offZ:  -2, hitR: 16.5, aimY: 13.0 },
    { key: 'clocher', icon: '⛪', name: 'Clocher',      maxHp: 115, offX: -76, offZ: -34, hitR: 15.0, aimY: 16.5 },
    { key: 'grange',  icon: '🏭', name: 'Grande Grange', maxHp: 140, offX:  78, offZ: -28, hitR: 18.0, aimY: 10.5 },
    { key: 'chateau', icon: '🗼', name: 'Château d\'eau', maxHp: 120, offX: -62, offZ:  52, hitR: 15.5, aimY: 15.0 },
    { key: 'depot',   icon: '⛽', name: 'Dépôt',        maxHp: 120, offX:  68, offZ:  48, hitR: 17.0, aimY: 9.5 }
  ];

  // Continuous organic open-world heightfield (wide sunlit valley + winding river + spacious village terraces!)
  function riverCenterZ(x) {
    return Math.sin(x * 0.0082) * 48 + Math.cos(x * 0.0038) * 22;
  }

  function roadCenterX(z) {
    // Scenic country road winding gently from South Village -> Central Arch Bridge -> North Village
    return Math.sin(z * 0.0115) * 32 * Math.min(1, Math.abs(z) / 90);
  }

  function terrainHeight(x, z) {
    // 1) Base gentle rolling meadow waves
    let h = 5.6
      + Math.sin(x * 0.0105) * Math.cos(z * 0.0105) * 7.8
      + Math.sin(x * 0.024 + 1.2) * Math.sin(z * 0.019) * 3.1;

    // 2) Scenic flanking hills & mountain ridges left & right (|x| > 148)
    const side = Math.max(0, Math.abs(x) - 148);
    h += Math.pow(side / 155, 1.75) * 52 * (0.65 + 0.35 * Math.sin(z * 0.016 + x * 0.009));

    // 3) Distant mountain backdrop behind both villages (|z| > 475)
    const endDist = Math.max(0, Math.abs(z) - 475);
    h += Math.pow(endDist / 125, 1.65) * 62;

    // 4) Carve scenic winding river through the middle of the valley!
    const rz = riverCenterZ(x);
    const distRiver = Math.abs(z - rz);
    if (distRiver < 44) {
      const rf = 1 - distRiver / 44;
      const smooth = rf * rf * (3 - 2 * rf);
      h = h * (1 - smooth) + (-0.9) * smooth;
    }

    // 5) Wide spacious flat terraces for South & North Mini-Villages (~220m x 150m clearing!)
    for (const bz of [-BASE_Z, BASE_Z]) {
      const ed = Math.hypot(x / 138, (z - bz) / 98);
      if (ed < 1.32) {
        const bf = Math.min(1, Math.max(0, (1.32 - ed) / 0.44));
        const sm = bf * bf * (3 - 2 * bf);
        h = h * (1 - sm) + 6.5 * sm;
      }
    }

    // 6) Gentle flat terraces for mid-valley countryside hamlets
    for (const [vx, vz] of [[-78, -125], [82, 128]]) {
      const d = Math.hypot(x - vx, z - vz);
      if (d < 62) {
        const vf = Math.min(1, Math.max(0, (62 - d) / 28));
        const sm = vf * vf * (3 - 2 * vf);
        h = h * (1 - sm) + 6.4 * sm;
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
      const dur = big ? 0.95 : 0.45;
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
      this.smokeParticles = [];
      this.debrisChunks = [];
      this.explosions = [];
      this.bldgMarkers = []; // individual enemy village target HUD pins!

      this.myMissile = null;
      this.enemyMissile = null;
      this.myMissileMesh = null;
      this.enemyMissileMesh = null;
      this._cubeGeo = null;
      this._fireAccum = 0;
      this._enFireAccum = 0;
      this._ruinSmokeAccum = 0;

      this.keys = {};
      // Analog multi-touch controls for mobile phones!
      this.touch = {
        stickPointerId: null,
        yaw: 0,
        pitch: 0,
        boost: false,
        brake: false
      };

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
      this.touch = { stickPointerId: null, yaw: 0, pitch: 0, boost: false, brake: false };
      this.camMode = 'chase';
      this.myLaunches = 0;
      this.myHits = 0;
      this.impactCam = null;
      this.solidBoxes = [];
      this.spinBlades = [];
      this.clouds = [];
      this.fireParticles = [];
      this.smokeParticles = [];
      this.debrisChunks = [];
      this.explosions = [];
      this.bldgMarkers = [];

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
      if (global.TBMissile3D) global.TBMissile3D.lastTheaterId = thKey;
      this._cubeGeo = new THREE.BoxGeometry(1, 1, 1);

      this._buildDOM();
      this._initThree();
      this._buildOpenWorld();
      this._buildMiniVillageBase('a', -BASE_Z, this.sideColors.a);
      this._buildMiniVillageBase('b', BASE_Z, this.sideColors.b);
      this._buildBuildingMarkers();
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
      clearTimeout(this._victoryCinemaTimer);
      clearTimeout(this._coTimer);
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('resize', this._onResize);
      if (this.audio) { this.audio.stop(); this.audio = null; }
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry) { try { obj.geometry.dispose(); } catch {} }
          if (obj.material) {
            const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
            ms.forEach((m) => { try { m && m.dispose(); } catch {} });
          }
        });
      }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      this.scene = null;
      this.camera = null;
      if (this.container) this.container.innerHTML = '';
    }

    // =========================================================================
    // ZERO-CLUTTER PURE HUD + MOBILE TOUCH FLIGHT CONTROLS (HIDDEN ON PC!)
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
            <span id="msl-dist-km" class="msl-pure-dist">750 m</span>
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

        <!-- PER-BUILDING TARGET PINS LAYER (helps spot spaced-out mini-village buildings!) -->
        <div id="msl-bldg-pins" class="msl-bldg-pins"></div>

        <!-- CRISP FAR-RANGE VILLAGE DIRECTION DIAMOND -->
        <div id="msl-target-marker" class="msl-target-marker">
          <div class="msl-tm-diamond"></div>
          <div id="msl-tm-label" class="msl-tm-label">VILLAGE</div>
        </div>

        <!-- DUAL DRIFT RETICLE: ✕ = NOSE DIRECTION, ○ = REAL VELOCITY DRIFT VECTOR! -->
        <div class="msl-reticle msl-reticle-x" aria-hidden="true">✕</div>
        <div id="msl-drift-dot" class="msl-drift-dot" aria-hidden="true">○</div>

        <div id="msl-callout" class="msl-callout hidden"></div>

        <!-- DESKTOP TINY BOTTOM-RIGHT CONTROLS STRIP (UNCHANGED ON PC!) -->
        <div class="msl-pure-footer">
          <span class="msl-pure-keys"><b>ZQSD / Flèches</b> Pilotage (Inertie) • <b>Espace</b> Turbo • <b>Shift</b> Frein</span>
          <button type="button" id="msl-btn-cam" class="nav-pill btn-xs">📷 [C]</button>
          <button type="button" id="msl-btn-respawn" class="nav-pill btn-xs">↺ [X]</button>
          <button type="button" id="msl-btn-quit" class="nav-pill btn-xs danger">Quitter</button>
        </div>

        <!-- DEDICATED MOBILE TOUCH FLIGHT CONTROLS (CSS displays ONLY on mobile/touch!) -->
        <div id="msl-touch-controls" class="msl-touch-controls" aria-label="Commandes tactiles missile">
          <div id="msl-touch-stick" class="msl-touch-stick">
            <div class="msl-stick-ring">
              <span class="msl-stick-arrow up">▲</span>
              <span class="msl-stick-arrow dn">▼</span>
              <span class="msl-stick-arrow lt">◀</span>
              <span class="msl-stick-arrow rt">▶</span>
            </div>
            <div id="msl-stick-knob" class="msl-stick-knob"></div>
          </div>

          <div class="msl-touch-right">
            <div class="msl-touch-util-row">
              <button type="button" id="msl-touch-mute" class="msl-touch-mini" aria-label="Son">${this.sound && this.sound.muted ? '🔇' : '🔊'}</button>
              <button type="button" id="msl-touch-cam" class="msl-touch-mini">📷</button>
              <button type="button" id="msl-touch-rel" class="msl-touch-mini">↺</button>
              <button type="button" id="msl-touch-quit" class="msl-touch-mini danger">✕</button>
            </div>
            <div class="msl-touch-thr-row">
              <button type="button" id="msl-touch-brake" class="msl-touch-act brake"><span>🛑</span><small>FREIN</small></button>
              <button type="button" id="msl-touch-turbo" class="msl-touch-act turbo"><span>🔥</span><small>TURBO</small></button>
            </div>
          </div>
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

      this._bindTouchControls();
    }

    _bindTouchControls() {
      const stick = this.container.querySelector('#msl-touch-stick');
      const knob = this.container.querySelector('#msl-stick-knob');
      if (stick && knob) {
        let originX = 0;
        let originY = 0;
        const updateStick = (clientX, clientY) => {
          const maxR = 38; // Compact 38px throw so thumb NEVER slides near phone bottom gesture bar!
          let dx = clientX - originX;
          let dy = clientY - originY;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR && dist > 0.001) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
          }
          const nx = dx / maxR; // +right, -left
          const ny = dy / maxR; // +down, -up
          // Smooth deadzone for crisp appel / contre-appel feel on mobile!
          const dz = (v) => (Math.abs(v) < 0.07 ? 0 : Math.sign(v) * ((Math.abs(v) - 0.07) / 0.93));
          this.touch.yaw = -dz(nx);    // Left = +yaw, Right = -yaw (matches Q/D!)
          this.touch.pitch = dz(ny);   // Up = -pitch (nose down / Z), Down = +pitch (pull up / S)
          knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        };

        const resetStick = () => {
          this.touch.stickPointerId = null;
          this.touch.yaw = 0;
          this.touch.pitch = 0;
          knob.style.transform = 'translate(0px, 0px)';
          stick.classList.remove('active');
        };

        stick.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (this.audio) this.audio.startEngine();
          const rect = stick.getBoundingClientRect();
          // Anchor near thumb contact point (clamped inside inner ring) so downward pull stays high & ergonomic!
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          originX = cx + Math.max(-16, Math.min(16, e.clientX - cx));
          originY = cy + Math.max(-16, Math.min(16, e.clientY - cy));
          this.touch.stickPointerId = e.pointerId;
          stick.classList.add('active');
          try { stick.setPointerCapture(e.pointerId); } catch {}
          updateStick(e.clientX, e.clientY);
        });
        stick.addEventListener('pointermove', (e) => {
          if (e.pointerId !== this.touch.stickPointerId) return;
          e.preventDefault();
          updateStick(e.clientX, e.clientY);
        });
        const onEnd = (e) => {
          if (e.pointerId !== this.touch.stickPointerId) return;
          try { stick.releasePointerCapture(e.pointerId); } catch {}
          resetStick();
        };
        stick.addEventListener('pointerup', onEnd);
        stick.addEventListener('pointercancel', onEnd);
      }

      const bindHold = (sel, prop) => {
        const btn = this.container.querySelector(sel);
        if (!btn) return;
        const down = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (this.audio) this.audio.startEngine();
          this.touch[prop] = true;
          btn.classList.add('pressed');
          try { btn.setPointerCapture(e.pointerId); } catch {}
        };
        const up = (e) => {
          this.touch[prop] = false;
          btn.classList.remove('pressed');
          try { btn.releasePointerCapture(e.pointerId); } catch {}
        };
        btn.addEventListener('pointerdown', down);
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
      };
      bindHold('#msl-touch-turbo', 'boost');
      bindHold('#msl-touch-brake', 'brake');

      const muteBtn = this.container.querySelector('#msl-touch-mute');
      muteBtn?.addEventListener('click', () => {
        if (!this.sound || !this.sound.toggleMute) return;
        const muted = this.sound.toggleMute();
        muteBtn.textContent = muted ? '🔇' : '🔊';
        const globalMuteBtn = document.getElementById('btn-toggle-mute');
        if (globalMuteBtn) globalMuteBtn.textContent = muted ? '🔇 Muet' : '🔊 Activé';
      });
      this.container.querySelector('#msl-touch-cam')?.addEventListener('click', () => this._toggleCamera());
      this.container.querySelector('#msl-touch-rel')?.addEventListener('click', () => this._selfDestructMyMissile('Relance'));
      this.container.querySelector('#msl-touch-quit')?.addEventListener('click', () => {
        if (this.opts && this.opts.onQuit) this.opts.onQuit();
      });
    }

    _buildBuildingMarkers() {
      const layer = this.container.querySelector('#msl-bldg-pins');
      if (!layer) return;
      layer.innerHTML = '';
      this.bldgMarkers = [];
      const enBldgs = this.bases[this.enemySide].buildings;
      for (let i = 0; i < enBldgs.length; i++) {
        const b = enBldgs[i];
        const el = document.createElement('div');
        el.className = 'msl-bldg-pin';
        el.innerHTML = `<span class="mbp-ico">${b.icon}</span><span class="mbp-lbl">${b.name}</span>`;
        layer.appendChild(el);
        this.bldgMarkers.push({ el, bldg: b });
      }
    }

    _initThree() {
      const wrap = this.container.querySelector('#msl-canvas-wrap');
      const W = window.innerWidth, H = window.innerHeight;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(this.theater.skyHex);
      this.scene.fog = new THREE.Fog(this.theater.fogHex, 400, 1220);

      this.camera = new THREE.PerspectiveCamera(68, W / H, 0.35, 1450);
      const isMob = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(W, H);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.75 : 2));
      wrap.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3b6024, 0.94));
      const sun = new THREE.DirectionalLight(this.theater.sunHex, 1.3);
      sun.position.set(260, 390, 160);
      this.scene.add(sun);

      // Visible glowing sun disc in sky
      const sunOrb = new THREE.Mesh(
        new THREE.SphereGeometry(30, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff8dc })
      );
      sunOrb.position.set(460, 490, 340);
      this.scene.add(sunOrb);
    }

    // =========================================================================
    // SCENIC NATURAL OPEN WORLD: FIELDS, COUNTRY ROADS, RIVER, BRIDGE, HAMLETS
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
        // Open barn/house with wide fly-through center doorway!
        const pw = Math.max(4.5, w * 0.24);
        this._addSolidBlock(x - (w * 0.5 - pw * 0.5), gy + h * 0.5, z, pw, h, d, wallMat, 'Grange');
        this._addSolidBlock(x + (w * 0.5 - pw * 0.5), gy + h * 0.5, z, pw, h, d, wallMat, 'Grange');
        this._addSolidBlock(x, gy + h + 2.2, z, w + 2, 4.4, d + 2, roofMat, 'Toit');
      } else {
        this._addSolidBlock(x, gy + h * 0.5, z, w, h, d, wallMat, 'Maison');
        const winMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.44, h * 0.28, d + 0.35), winMat);
        win.position.set(x, gy + h * 0.56, z);
        this.scene.add(win);
      }
      const roofH = Math.min(12, h * 0.65);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.74, roofH, 4), roofMat);
      roof.position.set(x, gy + h + roofH * 0.5 + (hollow ? 3.5 : 0), z);
      roof.rotation.y = Math.PI / 4;
      this.scene.add(roof);
    }

    _addTree(x, z, scale = 1, isOak = false) {
      const gy = terrainHeight(x, z);
      if (gy < WATER_Y + 1.1) return;
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95 * scale, 1.45 * scale, 7.8 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
      );
      trunk.position.set(x, gy + 3.9 * scale, z);
      this.scene.add(trunk);

      if (isOak) {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(6.4 * scale, 0),
          new THREE.MeshStandardMaterial({ color: this.theater.oakCol, roughness: 0.85, flatShading: true })
        );
        crown.position.set(x, gy + 10.8 * scale, z);
        this.scene.add(crown);
      } else {
        const fMat = new THREE.MeshStandardMaterial({ color: this.theater.treeCol, roughness: 0.85, flatShading: true });
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(6.3 * scale, 14.5 * scale, 6), fMat);
        c1.position.set(x, gy + 11.8 * scale, z);
        this.scene.add(c1);
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(4.5 * scale, 10.5 * scale, 6), fMat);
        c2.position.set(x, gy + 18.8 * scale, z);
        this.scene.add(c2);
      }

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
        new THREE.CylinderGeometry(1.7, 3.2, 36, 8),
        new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.5 })
      );
      tower.position.set(x, gy + 18, z);
      this.scene.add(tower);
      this.solidBoxes.push({ minX: x - 2.8, maxX: x + 2.8, minY: gy, maxY: gy + 36, minZ: z - 2.8, maxZ: z + 2.8, label: 'Éolienne' });

      const hub = new THREE.Group();
      hub.position.set(x, gy + 35, z + 2.3);
      const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(38, 2.3, 1.0), bMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 38, 1.0), bMat);
      hub.add(b1); hub.add(b2);
      this.scene.add(hub);
      this.spinBlades.push({ group: hub, cx: x, cy: gy + 35, cz: z + 2.3, halfLen: 19, angle: Math.random() * 6.28, speed: 0.85 });
    }

    _addHilltopTower(x, z, isLighthouse = false) {
      const gy = terrainHeight(x, z);
      const stoneMat = new THREE.MeshStandardMaterial({ color: isLighthouse ? 0xf8fafc : 0x78716c, roughness: 0.78 });
      const capMat = new THREE.MeshStandardMaterial({ color: isLighthouse ? 0xdc2626 : 0x44403c, roughness: 0.65 });
      const h = isLighthouse ? 46 : 36;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(isLighthouse ? 3.8 : 5.2, isLighthouse ? 6.2 : 6.8, h, 10), stoneMat);
      body.position.set(x, gy + h * 0.5, z);
      this.scene.add(body);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(isLighthouse ? 5.2 : 6.6, 10, 8), capMat);
      cap.position.set(x, gy + h + 5, z);
      this.scene.add(cap);
      if (isLighthouse) {
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.1, 10, 10), capMat);
        stripe.position.set(x, gy + h * 0.56, z);
        this.scene.add(stripe);
      }
      this.solidBoxes.push({
        minX: x - 5.5, maxX: x + 5.5,
        minY: gy, maxY: gy + h + 8,
        minZ: z - 5.5, maxZ: z + 5.5,
        label: isLighthouse ? 'Phare' : 'Tour de guet'
      });
    }

    _buildOpenWorld() {
      // 1) Sculpted Vertex-Colored Low-Poly Open-World Terrain with Country Roads & Wheat Fields!
      const isMobT = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      const segs = isMobT ? 84 : 124;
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
        const onMainRoad = Math.abs(vz) < BASE_Z + 55 && Math.abs(vx - roadCenterX(vz)) < 9.5 && y > WATER_Y + 1.5;
        const onVillageCross =
          (Math.abs(vz + BASE_Z) < 10 && Math.abs(vx) < 96) ||
          (Math.abs(vz - BASE_Z) < 10 && Math.abs(vx) < 96);
        const inWheatField =
          y > 4.5 && y < 13 &&
          ((vx > 24 && vx < 126 && vz > -240 && vz < -125) ||
           (vx < -24 && vx > -126 && vz > 125 && vz < 240));

        if (y < WATER_Y + 1.45) rgb = th.sand;
        else if (onMainRoad || onVillageCross) rgb = th.road;
        else if (inWheatField) rgb = th.field;
        else if (y > 56) rgb = th.snow;
        else if (y > 30) rgb = th.rock;
        else if (y > 12.5) rgb = th.highGrass;

        const jitter = (Math.sin(vx * 0.08) * Math.cos(vz * 0.08)) * 0.036;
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

      // 2) Sparkling Blue River Plane + Scenic Riverbank Boulders
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
        new THREE.MeshStandardMaterial({ color: th.waterHex, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.88 })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = WATER_Y;
      this.scene.add(water);

      const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, flatShading: true });
      for (const rx of [-140, -88, -42, 46, 95, 148]) {
        const rz = riverCenterZ(rx) + (rx > 0 ? 18 : -18);
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + (Math.abs(rx) % 4), 0), rockMat);
        b.position.set(rx, WATER_Y + 1.2, rz);
        b.scale.set(1.4, 0.75, 1.1);
        this.scene.add(b);
      }

      // 3) Grand Stone & Steel Arch Bridge crossing the central river! (Wide stunt clearance under & over!)
      const brZ = riverCenterZ(0);
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.4 });
      this._addSolidBlock(-20, 12.5, brZ - 38, 6.5, 27, 6.5, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(20, 12.5, brZ - 38, 6.5, 27, 6.5, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(-20, 12.5, brZ + 38, 6.5, 27, 6.5, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(20, 12.5, brZ + 38, 6.5, 27, 6.5, bridgeMat, 'Pilier du pont');
      this._addSolidBlock(0, 26, brZ, 46, 4.8, 96, steelMat, 'Tablier du pont');
      // Suspension arch towers above bridge!
      this._addSolidBlock(-21, 40, brZ, 3.8, 28, 3.8, steelMat, 'Arche du pont');
      this._addSolidBlock(21, 40, brZ, 3.8, 28, 3.8, steelMat, 'Arche du pont');
      this._addSolidBlock(0, 53, brZ, 46, 3.4, 3.8, steelMat, 'Traverse du pont');

      // 4) Two Scenic Mid-Valley Countryside Hamlets (with big fly-through barns + hay bales!)
      this._addHouse(-78, -125, 36, 19, 38, 0xd6d3d1, 0xb91c1c, true);
      this._addHouse(-115, -104, 20, 15, 20, 0xe7e5e4, 0x9a3412, false);
      this._addHouse(-44, -152, 18, 13, 18, 0xf1f5f9, 0x475569, false);
      this._addHouse(-96, -158, 22, 16, 20, 0xd6d3d1, 0x7c2d12, false);

      this._addHouse(82, 128, 36, 19, 38, 0xd6d3d1, 0xb91c1c, true);
      this._addHouse(118, 106, 20, 15, 20, 0xe7e5e4, 0x9a3412, false);
      this._addHouse(46, 154, 18, 13, 18, 0xf1f5f9, 0x475569, false);
      this._addHouse(98, 160, 22, 16, 20, 0xd6d3d1, 0x7c2d12, false);

      // Golden hay bales scattered in the wheat fields!
      const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.9 });
      for (const [hx, hz] of [[52, -182], [78, -165], [96, -205], [64, -218], [-55, 178], [-82, 162], [-102, 204], [-68, 215]]) {
        const hy = terrainHeight(hx, hz);
        const bale = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.2, 10), hayMat);
        bale.rotation.z = Math.PI / 2;
        bale.position.set(hx, hy + 2.5, hz);
        this.scene.add(bale);
      }

      // Scenic Hilltop Watchtower & Lighthouse landmarks on the valley ridges!
      this._addHilltopTower(-168, 38, false);
      this._addHilltopTower(168, -42, true);

      // 5) Spinning Windmills along the rolling valley ridges
      this._addWindmill(-142, -32);
      this._addWindmill(144, 28);
      this._addWindmill(126, -212);
      this._addWindmill(-128, 212);

      // 6) Lush Natural Forests (105 trees placed strictly outside village clearings, roads & river!)
      let seed = 4219;
      const rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
      for (let i = 0; i < 110; i++) {
        const tx = (rng() - 0.5) * 580;
        const tz = (rng() - 0.5) * 840;
        // Keep both wide mini-villages clear!
        if (Math.hypot(tx / 138, (tz + BASE_Z) / 102) < 1.05) continue;
        if (Math.hypot(tx / 138, (tz - BASE_Z) / 102) < 1.05) continue;
        // Keep central bridge lane, country road & hamlets clear
        if (Math.abs(tx) < 30 && Math.abs(tz - brZ) < 68) continue;
        if (Math.abs(tx - roadCenterX(tz)) < 16) continue;
        if (Math.hypot(tx + 78, tz + 125) < 48 || Math.hypot(tx - 82, tz - 128) < 48) continue;
        this._addTree(tx, tz, 0.9 + rng() * 0.85, rng() < 0.38);
      }

      // 7) Soft Puffy Daylight Clouds drifting gently across the sky
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 });
      for (let i = 0; i < 20; i++) {
        const cg = new THREE.Group();
        const b1 = new THREE.Mesh(new THREE.BoxGeometry(40 + (i % 3) * 16, 7.5, 22), cloudMat);
        const b2 = new THREE.Mesh(new THREE.BoxGeometry(24, 6.5, 17), cloudMat);
        b2.position.set(11, 5.5, 2);
        cg.add(b1); cg.add(b2);
        cg.position.set((rng() - 0.5) * 1050, 138 + rng() * 52, (rng() - 0.5) * 1120);
        this.scene.add(cg);
        this.clouds.push({ group: cg, speed: 2.4 + rng() * 2.4 });
      }
    }

    // =========================================================================
    // SPRAWLING MINI-VILLAGE BASES (5 BIG, SPACED-OUT ICONIC LANDMARKS!)
    // =========================================================================
    _buildMiniVillageBase(sideKey, zPos, colorHex) {
      const baseY = terrainHeight(0, zPos);
      const baseGroup = new THREE.Group();
      baseGroup.position.set(0, baseY, zPos);
      this.scene.add(baseGroup);

      const accentCol = new THREE.Color(colorHex);
      const stoneRoadMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
      const plazaMat = new THREE.MeshStandardMaterial({ color: 0xb5afa4, roughness: 0.88 });
      const fenceMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

      // Village Town Square Plaza + Cobblestone Streets linking the 5 spaced-out buildings!
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(28, 30, 0.5, 16), plazaMat);
      plaza.position.set(0, 0.25, 0);
      baseGroup.add(plaza);

      const streetEW = new THREE.Mesh(new THREE.BoxGeometry(178, 0.35, 11), stoneRoadMat);
      streetEW.position.set(0, 0.18, 8);
      baseGroup.add(streetEW);

      const streetW = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 108), stoneRoadMat);
      streetW.position.set(-68, 0.18, 10);
      baseGroup.add(streetW);

      const streetE = new THREE.Mesh(new THREE.BoxGeometry(10, 0.35, 108), stoneRoadMat);
      streetE.position.set(72, 0.18, 10);
      baseGroup.add(streetE);

      // Decorative village perimeter wooden fence segments & corner trees (scenic, keeps flight lanes wide open!)
      for (const fx of [-98, -50, 50, 98]) {
        const fz = zPos < 0 ? -74 : 74;
        const post = new THREE.Mesh(new THREE.BoxGeometry(28, 3.2, 1.2), fenceMat);
        post.position.set(fx, 1.6, fz);
        baseGroup.add(post);
      }
      for (const [tx, tz] of [[-106, -54], [108, -52], [-104, 62], [106, 60], [0, zPos < 0 ? -66 : 66]]) {
        this._addTree(tx, zPos + tz, 1.05, true);
      }

      const buildings = [];
      for (const def of BUILDING_DEFS) {
        const bg = new THREE.Group();
        bg.position.set(def.offX, 0.3, def.offZ);

        const wallCream = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.78 });
        const wallStone = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.8 });
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.68 });
        const steelDark = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
        const winMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        const teamRoof = new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.24, roughness: 0.55 });
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.85 });

        if (def.key === 'mairie') {
          // 🏛️ GRAND VILLAGE TOWN HALL (22m wide x 32m tall with clock spire & windows!)
          const hall = new THREE.Mesh(new THREE.BoxGeometry(23, 15, 20), wallCream);
          hall.position.y = 7.5; bg.add(hall);
          const wingL = new THREE.Mesh(new THREE.BoxGeometry(8, 11, 16), wallStone);
          wingL.position.set(-14, 5.5, 0); bg.add(wingL);
          const wingR = new THREE.Mesh(new THREE.BoxGeometry(8, 11, 16), wallStone);
          wingR.position.set(14, 5.5, 0); bg.add(wingR);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(17.5, 9.5, 4), teamRoof);
          roof.rotation.y = Math.PI / 4; roof.position.y = 19.6; bg.add(roof);
          // Central Clock Tower Spire
          const clockShaft = new THREE.Mesh(new THREE.BoxGeometry(7.2, 14, 7.2), wallCream);
          clockShaft.position.y = 24; bg.add(clockShaft);
          const clockFace = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 7.6, 12), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          clockFace.rotation.x = Math.PI / 2; clockFace.position.y = 26.5; bg.add(clockFace);
          const spire = new THREE.Mesh(new THREE.ConeGeometry(5.6, 9, 4), teamRoof);
          spire.rotation.y = Math.PI / 4; spire.position.y = 35.5; bg.add(spire);
          // Rows of crisp windows
          const w1 = new THREE.Mesh(new THREE.BoxGeometry(17, 3.2, 20.4), winMat);
          w1.position.y = 10.5; bg.add(w1);
          const w2 = new THREE.Mesh(new THREE.BoxGeometry(17, 3.2, 20.4), winMat);
          w2.position.y = 5.0; bg.add(w2);
        } else if (def.key === 'clocher') {
          // ⛪ ICONIC TALL VILLAGE BELL TOWER & CHAPEL (35m tall landmark!)
          const nave = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 22), wallStone);
          nave.position.set(0, 6, 4); bg.add(nave);
          const naveRoof = new THREE.Mesh(new THREE.ConeGeometry(15.5, 8.5, 4), teamRoof);
          naveRoof.rotation.y = Math.PI / 4; naveRoof.position.set(0, 16, 4); bg.add(naveRoof);
          const tower = new THREE.Mesh(new THREE.BoxGeometry(11, 26, 11), wallCream);
          tower.position.set(0, 13, -7); bg.add(tower);
          const belfry = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.5, 11.6), winMat);
          belfry.position.set(0, 22, -7); bg.add(belfry);
          const steeple = new THREE.Mesh(new THREE.ConeGeometry(8.5, 13, 4), teamRoof);
          steeple.rotation.y = Math.PI / 4; steeple.position.set(0, 32.5, -7); bg.add(steeple);
          // Rotating radar/weather vane on steeple
          const vane = new THREE.Mesh(new THREE.BoxGeometry(10, 1.4, 1.2), teamRoof);
          vane.position.set(0, 39.2, -7); bg.add(vane);
          bg.userData.spinPart = vane;
        } else if (def.key === 'grange') {
          // 🏭 MASSIVE COUNTRYSIDE BARN / HANGAR (32m wide x 23m deep!)
          const body = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 22), woodMat);
          body.position.y = 7; bg.add(body);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(30.6, 2.2, 22.6), wallCream);
          trim.position.y = 13.5; bg.add(trim);
          const roof = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 16.5, 31.5, 4), teamRoof);
          roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 4;
          roof.position.y = 18.2; bg.add(roof);
          const door = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 22.5), steelDark);
          door.position.y = 5; bg.add(door);
          // Side grain silo attached to barn
          const silo = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 21, 12), wallStone);
          silo.position.set(17.5, 10.5, 0); bg.add(silo);
          const sCap = new THREE.Mesh(new THREE.SphereGeometry(5.0, 12, 8), teamRoof);
          sCap.position.set(17.5, 21, 0); bg.add(sCap);
        } else if (def.key === 'chateau') {
          // 🗼 TOWERING VILLAGE WATER TOWER & TWIN SILOS (31m tall!)
          for (const [lx, lz] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 19, 8), concreteMat);
            leg.position.set(lx, 9.5, lz); bg.add(leg);
          }
          const core = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.8, 19, 10), wallStone);
          core.position.y = 9.5; bg.add(core);
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 9.5, 11, 16), wallCream);
          tank.position.y = 22.5; bg.add(tank);
          const band = new THREE.Mesh(new THREE.CylinderGeometry(10.8, 10.8, 3.6, 16), teamRoof);
          band.position.y = 22.5; bg.add(band);
          const dome = new THREE.Mesh(new THREE.ConeGeometry(11.4, 6.5, 16), teamRoof);
          dome.position.y = 31; bg.add(dome);
        } else {
          // ⛽ SPRAWLING FUEL DEPOT + ARMORED GARAGE + PARKED TANK!
          const garage = new THREE.Mesh(new THREE.BoxGeometry(24, 11.5, 18), concreteMat);
          garage.position.set(-4, 5.75, 0); bg.add(garage);
          const gRoof = new THREE.Mesh(new THREE.BoxGeometry(25.5, 2.2, 19.5), teamRoof);
          gRoof.position.set(-4, 12.2, 0); bg.add(gRoof);
          // 2 Huge Fuel Tanks beside garage
          for (const tz of [-5.5, 5.5]) {
            const ft = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 15, 14), wallCream);
            ft.rotation.z = Math.PI / 2;
            ft.position.set(14.5, 5.2, tz);
            bg.add(ft);
            const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.75, 8, 14), teamRoof);
            ring.rotation.y = Math.PI / 2;
            ring.position.set(14.5, 5.2, tz);
            bg.add(ring);
          }
          // Armored tank parked right in front of depot!
          const tankHull = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.2, 13.5), new THREE.MeshStandardMaterial({ color: 0x4d5d42, roughness: 0.75 }));
          tankHull.position.set(-4, 2.1, zPos < 0 ? 15.5 : -15.5); bg.add(tankHull);
          const turret = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 7.6), teamRoof);
          turret.position.set(-4, 5.8, zPos < 0 ? 15.5 : -15.5); bg.add(turret);
          bg.userData.spinPart = turret;
        }

        // Subtle tall vertical sky beacon above each live building so players can spot spaced-out targets from afar!
        const beacon = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 1.3, 95, 8, 1, true),
          new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: sideKey === this.enemySide ? 0.22 : 0.08, side: THREE.DoubleSide })
        );
        beacon.position.y = 56;
        bg.add(beacon);

        // Large Scorched Rubble Crater + Embers (revealed when destroyed!)
        const crater = new THREE.Group();
        const pit = new THREE.Mesh(
          new THREE.CylinderGeometry(12.5, 15.5, 1.4, 14),
          new THREE.MeshBasicMaterial({ color: 0x1e293b })
        );
        pit.position.y = 0.7; crater.add(pit);
        const ember = new THREE.Mesh(
          new THREE.CylinderGeometry(6.5, 8.5, 1.8, 10),
          new THREE.MeshBasicMaterial({ color: 0xea580c })
        );
        ember.position.y = 0.9; crater.add(ember);
        crater.visible = false;
        bg.add(crater);

        baseGroup.add(bg);
        const worldPos = new THREE.Vector3(def.offX, baseY + def.aimY, zPos + def.offZ);
        buildings.push({ ...def, hp: def.maxHp, destroyed: false, group: bg, crater, worldPos });
      }

      this.bases[sideKey] = {
        side: sideKey,
        center: new THREE.Vector3(0, baseY + 14, zPos),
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

    _spawnRuinSmoke(pos) {
      const mesh = new THREE.Mesh(
        this._cubeGeo,
        new THREE.MeshBasicMaterial({ color: Math.random() < 0.2 ? 0xf97316 : 0x334155, transparent: true, opacity: 0.62 })
      );
      const sz = 3.2 + Math.random() * 3.0;
      mesh.scale.setScalar(sz);
      mesh.position.set(pos.x + (Math.random() - 0.5) * 8, pos.y - 4, pos.z + (Math.random() - 0.5) * 8);
      this.scene.add(mesh);
      this.smokeParticles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 4, 12 + Math.random() * 8, (Math.random() - 0.5) * 4),
        age: 0, dur: 2.8 + Math.random() * 1.2, initScale: sz
      });
      if (this.smokeParticles.length > 55) {
        const old = this.smokeParticles.shift();
        this.scene.remove(old.mesh);
      }
    }

    _spawnVoxelDebris(pos, count = 22, big = false) {
      const cols = [0xf97316, 0xfacc15, 0xef4444, 0x475569, 0x1e293b];
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(this._cubeGeo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length] }));
        mesh.scale.setScalar((big ? 2.4 : 1.4) + Math.random() * 2.1);
        mesh.position.copy(pos);
        this.scene.add(mesh);
        this.debrisChunks.push({
          mesh,
          vel: new THREE.Vector3((Math.random() - 0.5) * (big ? 80 : 46), 18 + Math.random() * (big ? 52 : 28), (Math.random() - 0.5) * (big ? 80 : 46)),
          age: 0, dur: 1.55 + Math.random() * 0.8
        });
      }
    }

    _spawnMyMissile() {
      const home = this.bases[this.mySide];
      const dirZ = this.mySide === 'a' ? 1 : -1;
      const startPos = new THREE.Vector3(0, home.baseY + 26, home.zPos + dirZ * 34);
      const yaw = dirZ > 0 ? 0 : Math.PI;
      const initFwd = new THREE.Vector3(0, 0, dirZ);

      // TRUE HEAVY INERTIA / DRIFT / APPEL–CONTRE-APPEL STATE!
      this.myMissile = {
        active: true,
        pos: startPos,
        vel: initFwd.clone().multiplyScalar(60),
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
      this.camLookSmooth.copy(startPos).addScaledVector(initFwd, 38);
      if (this.audio) this.audio.playLaunch();
    }

    _spawnEnemyMissile() {
      const home = this.bases[this.enemySide];
      const dirZ = this.enemySide === 'a' ? 1 : -1;
      const laneX = [-95, -42, 42, 95][Math.floor(Math.random() * 4)];
      const laneY = 30 + Math.random() * 20;
      const targetIdx = this._pickAliveBuildingIdx(this.mySide);
      this.enemyMissile = {
        active: true,
        pos: new THREE.Vector3(laneX * 0.25, home.baseY + 26, home.zPos + dirZ * 34),
        forward: new THREE.Vector3(0, 0.08, dirZ).normalize(),
        speed: 66 + Math.random() * 8,
        laneX,
        laneY,
        swayPhase: Math.random() * Math.PI * 2,
        age: 0,
        warnedClose: false,
        targetBldgIdx: targetIdx,
        respawnTimer: 0
      };
      this.enemyMissileMesh.visible = true;
    }

    _pickAliveBuildingIdx(sideKey) {
      const list = this.bases[sideKey].buildings;
      const alive = list.map((b, i) => ({ b, i })).filter((x) => !x.b.destroyed);
      if (!alive.length) return 0;
      // Prioritize already damaged buildings to finish them off, otherwise pick a random live target!
      const damaged = alive.find((x) => x.b.hp < x.b.maxHp);
      if (damaged) return damaged.i;
      return alive[Math.floor(Math.random() * alive.length)].i;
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
        if (cl.group.position.x > 540) cl.group.position.x = -540;
      }
      for (const sb of this.spinBlades) {
        sb.angle += sb.speed * dt;
        sb.group.rotation.z = sb.angle;
      }

      // Persistent smoke plumes rising from destroyed village ruins!
      this._ruinSmokeAccum += dt;
      const emitSmoke = this._ruinSmokeAccum >= 0.28;
      if (emitSmoke) this._ruinSmokeAccum = 0;

      for (const side of ['a', 'b']) {
        for (const b of this.bases[side].buildings) {
          if (!b.destroyed && b.group.userData.spinPart) b.group.userData.spinPart.rotation.y += dt * 1.4;
          if (emitSmoke && (b.destroyed || b.hp < b.maxHp * 0.65)) {
            this._spawnRuinSmoke(b.worldPos);
          }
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

      // 1) Read Keyboard + Mobile Analog Touch Stick Inputs
      let yawIn = 0;
      if (this.keys['q'] || this.keys['a'] || this.keys['arrowleft']) yawIn += 1;
      if (this.keys['d'] || this.keys['arrowright']) yawIn -= 1;
      if (yawIn === 0 && this.touch.yaw !== 0) yawIn = this.touch.yaw;

      let pitchIn = 0;
      if (this.keys['z'] || this.keys['w'] || this.keys['arrowup']) pitchIn -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) pitchIn += 1;
      if (pitchIn === 0 && this.touch.pitch !== 0) pitchIn = this.touch.pitch;

      const boosting = Boolean(this.keys[' '] || this.touch.boost);
      const braking = Boolean((this.keys['shift'] || this.touch.brake) && !boosting);

      // 2) HEAVY ROTATIONAL INERTIA (Real Appel / Contre-Appel!!)
      const yawTorque = 3.5;
      const pitchTorque = 3.2;
      m.yawVel += yawIn * yawTorque * dt;
      m.pitchVel += pitchIn * pitchTorque * dt;

      const yawDamp = Math.exp(-0.92 * dt);
      const pitchDamp = Math.exp(-1.18 * dt);
      m.yawVel *= yawDamp;
      m.pitchVel *= pitchDamp;
      m.yawVel = Math.max(-2.3, Math.min(2.3, m.yawVel));
      m.pitchVel = Math.max(-1.8, Math.min(1.8, m.pitchVel));

      m.yaw += m.yawVel * dt;
      m.pitch = Math.max(-1.15, Math.min(0.95, m.pitch + m.pitchVel * dt));

      const targetRoll = Math.max(-1.28, Math.min(1.28, -m.yawVel * 0.72));
      m.rollVel += (targetRoll - m.roll) * 14 * dt;
      m.rollVel *= Math.exp(-4.2 * dt);
      m.roll += m.rollVel * dt;

      const cp = Math.cos(m.pitch);
      m.noseDir.set(Math.sin(m.yaw) * cp, Math.sin(m.pitch), Math.cos(m.yaw) * cp).normalize();

      // 3) REAL AERODYNAMIC DRIFT VELOCITY & GRAVITY!
      const thrustAccel = boosting ? 102 : braking ? 18 : 60;
      const dragCoeff = braking ? 0.95 : 0.78;
      m.vel.addScaledVector(m.noseDir, thrustAccel * dt);

      const bankLiftLoss = 1 - Math.cos(m.roll) * 0.65;
      m.vel.y -= (9.2 + bankLiftLoss * 8.5) * dt;

      const speed = m.vel.length();
      const desiredVel = m.noseDir.clone().multiplyScalar(speed);
      const finGrip = boosting ? 1.25 : 1.58;
      m.vel.lerp(desiredVel, Math.min(1, finGrip * dt));

      const maxSpd = boosting ? 116 : braking ? 42 : 73;
      const curSpd = m.vel.length();
      if (curSpd > maxSpd) {
        m.vel.multiplyScalar(Math.max(maxSpd / curSpd, Math.exp(-dragCoeff * dt)));
      } else if (curSpd < 28) {
        m.vel.setLength(28);
      }

      m.pos.addScaledVector(m.vel, dt);

      if (m.pos.y > 180) { m.pos.y = 180; if (m.vel.y > 0) m.vel.y *= 0.4; }
      if (Math.abs(m.pos.x) > 640 || Math.abs(m.pos.z) > 660) {
        this._selfDestructMyMissile('Hors zone !');
        return;
      }

      this.myMissileMesh.position.copy(m.pos);
      this.myMissileMesh.lookAt(m.pos.clone().add(m.noseDir));
      this.myMissileMesh.rotateZ(m.roll);

      this._fireAccum += dt;
      if (this._fireAccum >= (boosting ? 0.015 : 0.026)) {
        this._fireAccum = 0;
        this._spawnFireCube(m.pos, m.noseDir, boosting);
      }

      if (this.audio) this.audio.updateEngine((curSpd - 30) / 85, boosting, braking, true);

      // Sync 1v1 P2P / WSS Relay (20Hz)
      if (!this.isSoloAI && now - this.lastNetSendMs > 55) {
        this.lastNetSendMs = now;
        this._sendNet({
          t: 'MPOS',
          side: this.mySide,
          p: [Number(m.pos.x.toFixed(1)), Number(m.pos.y.toFixed(1)), Number(m.pos.z.toFixed(1))],
          f: [Number(m.noseDir.x.toFixed(3)), Number(m.noseDir.y.toFixed(3)), Number(m.noseDir.z.toFixed(3))]
        });
      }

      // Check Enemy Mini-Village Building Direct Hits! (Generous realistic hitboxes for big village landmarks!)
      const enBase = this.bases[this.enemySide];
      for (let i = 0; i < enBase.buildings.length; i++) {
        const b = enBase.buildings[i];
        if (!b.destroyed && m.pos.distanceTo(b.worldPos) <= b.hitR) {
          this._detonateMyMissile(m.pos.clone(), i);
          return;
        }
      }

      // Check Solid Obstacle Hit (bridge, mid-valley houses, trees, windmills, hilltop towers)
      const hitObs = this._checkSolidObstacleHit(m.pos);
      if (hitObs) {
        this._crashOnTerrainOrObstacle(m.pos.clone(), hitObs);
        return;
      }

      // Check Open-World Terrain or River Splash!
      const gY = Math.max(WATER_Y, terrainHeight(m.pos.x, m.pos.z));
      if (m.pos.y <= gY + 1.1) {
        // Check if impact is close to any alive enemy village building (splash hit!)
        let nearAnyBldg = false;
        for (const b of enBase.buildings) {
          if (!b.destroyed && m.pos.distanceTo(b.worldPos) < 30) { nearAnyBldg = true; break; }
        }
        if (nearAnyBldg) {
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
      m.respawnTimer = 1.3;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(pos, 12, label === 'Rivière' ? 0x38bdf8 : 0xf97316);
      this._spawnVoxelDebris(pos, 16, false);
      if (this.audio) this.audio.playExplosion(false);
      this.shakeTime = 0.4; this.shakeMag = 1.7;
      this.impactCam = { center: pos.clone(), timer: 1.2, angle: Math.random() * 6.28 };
      this._showCallout(`💥 CRASH (${label})`, 'Relance…', '#FF4655', 1100);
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
        if (i === directBldgIdx || dist <= 29) {
          const dmg = i === directBldgIdx ? 185 : Math.round(125 * Math.max(0.28, 1 - dist / 32));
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

      this._spawnExplosion(impactPos, hitBase ? 26 : 12, 0xf97316);
      this._spawnVoxelDebris(impactPos, hitBase ? 32 : 14, hitBase);
      if (this.audio) this.audio.playExplosion(hitBase);
      this.shakeTime = hitBase ? 0.68 : 0.35; this.shakeMag = hitBase ? 2.4 : 1.2;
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
        this._showCallout('🔥 BÂTIMENT TOUCHÉ !', 'Finissez-le !', '#FACC15', 1300);
      }

      this._updateBuildingsHUD();
      this._checkVictory();
    }

    _selfDestructMyMissile(reason) {
      const m = this.myMissile;
      if (!m || !m.active || this.matchEnded) return;
      m.active = false;
      m.respawnTimer = 0.85;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(m.pos.clone(), 9, 0xf97316);
      if (this.audio) this.audio.playExplosion(false);
      this._showCallout('↺ RELANCE', reason || '', '#E2E8F0', 850);
    }

    _tickEnemyAIMissile(dt) {
      const em = this.enemyMissile;
      if (!em) return;
      if (!em.active) {
        em.respawnTimer -= dt;
        if (em.respawnTimer <= 0 && !this.matchEnded) this._spawnEnemyMissile();
        return;
      }

      em.age = (em.age || 0) + dt;
      const myBase = this.bases[this.mySide];
      let tgtBldg = myBase.buildings[em.targetBldgIdx];
      if (!tgtBldg || tgtBldg.destroyed) {
        em.targetBldgIdx = this._pickAliveBuildingIdx(this.mySide);
        tgtBldg = myBase.buildings[em.targetBldgIdx] || myBase.buildings[0];
      }
      const tgtPos = tgtBldg.destroyed ? myBase.center : tgtBldg.worldPos;
      const distToTgt = em.pos.distanceTo(tgtPos);

      // Alert player once when incoming enemy missile is closing in on their village!
      if (!em.warnedClose && distToTgt < 165 && !this.matchEnded) {
        em.warnedClose = true;
        this._showCallout('🚨 MISSILE ENNEMI EN APPROCHE !', `Cible : ${tgtBldg.name}`, '#F97316', 1350);
      }

      // Dynamic waypoint: sleek S-curve cruise across valley -> sharp terminal dive lock-on!
      let aimPt;
      const isTerminal = distToTgt < 210;
      if (isTerminal) {
        aimPt = tgtPos.clone();
      } else {
        const sway = Math.sin(em.age * 1.45 + (em.swayPhase || 0)) * 28;
        const midZ = em.pos.z + (tgtPos.z > em.pos.z ? 140 : -140);
        const groundAhead = terrainHeight(em.laneX + sway, midZ);
        aimPt = new THREE.Vector3(em.laneX + sway, Math.max(em.laneY, groundAhead + 18), midZ);
      }

      const desiredDir = aimPt.sub(em.pos).normalize();

      // Predictive Obstacle Avoidance (checks 26m ahead against bridges, trees, houses & windmills!)
      const probePos = em.pos.clone().addScaledVector(em.forward, 26);
      for (let i = 0; i < this.solidBoxes.length; i++) {
        const b = this.solidBoxes[i];
        if (
          probePos.x >= b.minX - 6 && probePos.x <= b.maxX + 6 &&
          probePos.y >= b.minY - 5 && probePos.y <= b.maxY + 6 &&
          probePos.z >= b.minZ - 6 && probePos.z <= b.maxZ + 6
        ) {
          const boxCx = (b.minX + b.maxX) * 0.5;
          desiredDir.x += (em.pos.x >= boxCx ? 0.85 : -0.85);
          desiredDir.y += 0.55;
          desiredDir.normalize();
          break;
        }
      }

      // Subtle evasive jink if player's missile approaches head-on!
      if (this.myMissile && this.myMissile.active) {
        const dPlayer = em.pos.distanceTo(this.myMissile.pos);
        if (dPlayer < 85 && dPlayer > 14 && !isTerminal) {
          desiredDir.x += (em.pos.x >= this.myMissile.pos.x ? 0.45 : -0.45);
          desiredDir.normalize();
        }
      }

      const turnRate = isTerminal ? 5.2 : 3.1;
      em.forward.lerp(desiredDir, Math.min(1, dt * turnRate)).normalize();

      // Turbo boost on final dive & open valley cruise!
      const curSpeed = isTerminal ? Math.min(88, em.speed * 1.24) : em.speed;
      em.pos.addScaledVector(em.forward, curSpeed * dt);

      const minY = terrainHeight(em.pos.x, em.pos.z) + (isTerminal ? 3.5 : 13);
      if (em.pos.y < minY && distToTgt > 32) {
        em.pos.y = minY;
        if (em.forward.y < 0.05) { em.forward.y = 0.14; em.forward.normalize(); }
      }

      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.lookAt(em.pos.clone().add(em.forward));
      this._enFireAccum += dt;
      if (this._enFireAccum >= 0.035) {
        this._enFireAccum = 0;
        this._spawnFireCube(em.pos, em.forward, isTerminal);
      }

      // Safety timeout so AI can NEVER get stuck orbiting indefinitely
      if (em.age > 17) {
        em.active = false;
        em.respawnTimer = 1.6;
        this.enemyMissileMesh.visible = false;
        this._spawnExplosion(em.pos.clone(), 12, 0xf97316);
        return;
      }

      const hitRadius = (tgtBldg.hitR || 16) + 2.5;
      if (distToTgt <= hitRadius || (distToTgt < 28 && em.pos.y <= myBase.baseY + 6)) {
        em.active = false;
        em.respawnTimer = 1.9;
        this.enemyMissileMesh.visible = false;

        let destroyedName = null;
        let damagedName = null;
        if (!tgtBldg.destroyed) {
          const dmg = 165; // Clean decisive direct hit just like a skilled human player!
          tgtBldg.hp = Math.max(0, tgtBldg.hp - dmg);
          if (tgtBldg.hp <= 0) {
            this._markBuildingDestroyed(this.mySide, em.targetBldgIdx);
            destroyedName = tgtBldg.name;
          } else {
            damagedName = tgtBldg.name;
          }
        }
        this._spawnExplosion(em.pos.clone(), 24, 0xf97316);
        this._spawnVoxelDebris(em.pos.clone(), 24, true);
        if (this.audio) this.audio.playExplosion(Boolean(destroyedName));
        if (destroyedName) {
          this._showCallout(`⚠️ ${destroyedName.toUpperCase()} DÉTRUIT !`, 'L\'IA ennemie a rasé un bâtiment', '#FF4655', 1650);
        } else if (damagedName) {
          this._showCallout(`💥 ${damagedName.toUpperCase()} TOUCHÉ !`, 'Ton village est sous le feu ennemi', '#F97316', 1200);
        }
        this._updateBuildingsHUD();
        this._checkVictory();
      }
    }

    _tickRemoteEnemyMissile(dt) {
      const em = this.enemyMissile;
      if (!em || !em.active) return;
      if (em.netTargetPos) {
        em.pos.lerp(em.netTargetPos, Math.min(1, dt * 14));
      } else {
        em.pos.addScaledVector(em.forward, em.speed * dt * 0.45);
      }
      if (em.netTargetFwd) {
        em.forward.lerp(em.netTargetFwd, Math.min(1, dt * 14)).normalize();
      }
      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.lookAt(em.pos.clone().add(em.forward));
      this._enFireAccum += dt;
      if (this._enFireAccum >= 0.045) {
        this._enFireAccum = 0;
        this._spawnFireCube(em.pos, em.forward, false);
      }
    }

    _checkMidAirInterception() {
      if (!this.myMissile?.active || !this.enemyMissile?.active) return;
      if (this.myMissile.pos.distanceTo(this.enemyMissile.pos) < 9.5) {
        const mid = this.myMissile.pos.clone().lerp(this.enemyMissile.pos, 0.5);
        this.myMissile.active = false; this.myMissile.respawnTimer = 1.4; this.myMissileMesh.visible = false;
        this.enemyMissile.active = false; this.enemyMissile.respawnTimer = 2.8; this.enemyMissileMesh.visible = false;
        this._spawnExplosion(mid, 21, 0xfacc15);
        this._spawnVoxelDebris(mid, 22, true);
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
        new THREE.RingGeometry(0.8, 2.2, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.position.set(pos.x, Math.max(WATER_Y + 0.5, pos.y), pos.z);
      ring.rotation.x = -Math.PI / 2;
      this.scene.add(ring);
      this.explosions.push({ core, ring, age: 0, dur: 1.1, maxR });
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
      for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
        const sp = this.smokeParticles[i];
        sp.age += dt;
        const p = sp.age / sp.dur;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.mesh.scale.setScalar(sp.initScale * (1 + p * 1.6));
        sp.mesh.material.opacity = Math.max(0, (1 - p) * 0.55);
        if (p >= 1) { this.scene.remove(sp.mesh); this.smokeParticles.splice(i, 1); }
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
        ex.ring.scale.setScalar(1 + ease * ex.maxR * 1.45);
        ex.ring.material.opacity = Math.max(0, (1 - p) * 0.85);
        if (p >= 1) { this.scene.remove(ex.core); this.scene.remove(ex.ring); this.explosions.splice(i, 1); }
      }
    }

    _updateCamera(dt) {
      if (this.impactCam && this.impactCam.timer > 0) {
        this.impactCam.timer -= dt;
        this.impactCam.angle += dt * 1.05;
        this.camera.position.set(
          this.impactCam.center.x + Math.cos(this.impactCam.angle) * 48,
          Math.max(24, this.impactCam.center.y + 26),
          this.impactCam.center.z + Math.sin(this.impactCam.angle) * 48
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

      const velDir = m.vel.clone().normalize();
      const followDir = velDir.clone().lerp(m.noseDir, 0.45).normalize();
      const speed = m.vel.length();
      const backDist = speed > 84 ? 21.5 : 17.0;
      const desiredCam = m.pos.clone().addScaledVector(followDir, -backDist);
      desiredCam.y = Math.max(terrainHeight(desiredCam.x, desiredCam.z) + 3.4, desiredCam.y + 5.4);

      this.camPosSmooth.lerp(desiredCam, Math.min(1, dt * 8.5));
      const lookTarget = m.pos.clone().addScaledVector(m.noseDir, 38);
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

      const targetFov = speed > 84 ? 82 : 68;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    _updateHUD() {
      const m = this.myMissile;
      if (!m) return;
      const enBase = this.bases[this.enemySide];

      // Measure distance to NEAREST alive enemy village building!
      let nearest = enBase.center;
      let distM = Math.round(m.pos.distanceTo(enBase.center));
      for (const b of enBase.buildings) {
        if (b.destroyed) continue;
        const d = Math.round(m.pos.distanceTo(b.worldPos));
        if (d < distM) { distM = d; nearest = b.worldPos; }
      }
      const kmh = Math.round(m.vel.length() * 4.2);

      const distEl = this.container.querySelector('#msl-dist-km');
      if (distEl) distEl.textContent = `${distM} m`;
      const spEl = this.container.querySelector('#msl-speed-val');
      if (spEl) spEl.textContent = `${kmh} km/h`;

      const W = window.innerWidth, H = window.innerHeight;
      // 1) Main Village Guidance Diamond (guides you cleanly when far or facing away)
      const marker = this.container.querySelector('#msl-target-marker');
      const tmLbl = this.container.querySelector('#msl-tm-label');
      if (marker && this.camera) {
        const proj = nearest.clone().add(new THREE.Vector3(0, 18, 0)).project(this.camera);
        let sx = (proj.x * 0.5 + 0.5) * W;
        let sy = (-proj.y * 0.5 + 0.5) * H;
        const behind = proj.z >= 1;
        if (behind) { sx = W - sx; sy = H - 70; }
        sx = Math.max(44, Math.min(W - 44, sx));
        sy = Math.max(88, Math.min(H - 70, sy));
        marker.style.transform = `translate(${sx}px, ${sy}px)`;
        marker.style.opacity = (!behind && distM < 340) ? '0' : '1';
        marker.classList.toggle('is-close', distM < 180);
        if (tmLbl) tmLbl.textContent = `${distM} m`;
      }

      // 2) Individual Spaced-Out Village Building Target Pins when approaching (< 520m)!
      if (this.camera && this.bldgMarkers.length) {
        for (const item of this.bldgMarkers) {
          const b = item.bldg;
          if (b.destroyed) {
            item.el.style.display = 'none';
            continue;
          }
          const d = Math.round(m.pos.distanceTo(b.worldPos));
          const p = b.worldPos.clone().add(new THREE.Vector3(0, 14, 0)).project(this.camera);
          if (p.z >= 1 || d > 540 || p.x < -1.05 || p.x > 1.05 || p.y < -1.05 || p.y > 1.05) {
            item.el.style.display = 'none';
            continue;
          }
          const bx = (p.x * 0.5 + 0.5) * W;
          const by = (-p.y * 0.5 + 0.5) * H;
          item.el.style.display = 'flex';
          item.el.style.transform = `translate(${bx.toFixed(0)}px, ${by.toFixed(0)}px)`;
          const lbl = item.el.querySelector('.mbp-lbl');
          if (lbl) lbl.textContent = d < 220 ? `${b.name} ${d}m` : `${d}m`;
        }
      }

      // 3) Project REAL Velocity Drift Marker ○ (makes appel / contre-appel super intuitive!)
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

        this._showCallout(
          playerWon ? '🏆 VILLAGE ENNEMI RASÉ !' : '💥 TON VILLAGE EST DÉTRUIT',
          playerWon ? `${this.sideNames[this.mySide]} remporte le 1v1 !` : `${this.sideNames[this.enemySide]} remporte le 1v1`,
          playerWon ? '#CCFF00' : '#FF4655',
          1650
        );

        // Transition smoothly into the bespoke Daylight 3D Valley & Stunt Missile Victory Cinema!
        if (this.opts && this.opts.onMatchEnd) {
          const resultSnap = this._buildResult();
          clearTimeout(this._victoryCinemaTimer);
          this._victoryCinemaTimer = setTimeout(() => {
            if (this.running && this.opts && this.opts.onMatchEnd) {
              this.opts.onMatchEnd(resultSnap, false, true);
            }
          }, 1550);
          return;
        }

        const ov = this.container.querySelector('#msl-end-overlay');
        const titleEl = this.container.querySelector('#msl-end-title');
        const subEl = this.container.querySelector('#msl-end-sub');
        const statsEl = this.container.querySelector('#msl-end-stats');
        if (titleEl) {
          titleEl.textContent = playerWon ? '🏆 VILLAGE ENNEMI RASÉ !' : '💥 TON VILLAGE EST DÉTRUIT';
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
      const myDestroyed = this.bases[this.mySide].buildings.filter((b) => b.destroyed).length;
      return {
        playerWon: this.winnerSide === this.mySide,
        destroyedCount: enDestroyed,
        enemyDestroyedCount: myDestroyed,
        hits: this.myHits,
        launches: this.myLaunches,
        ringsHit: 0
      };
    }

    _sendNet(payload) {
      if (this.opts && this.opts.onNetOut) this.opts.onNetOut(payload);
    }

    handleNetIn(payload) {
      if (!this.running || !payload || payload.side === this.mySide) return;
      if (payload.t === 'MPOS' && Array.isArray(payload.p) && Array.isArray(payload.f)) {
        if (!this.enemyMissile) this._spawnEnemyMissile();
        const wasInactive = !this.enemyMissile.active;
        this.enemyMissile.active = true;
        if (!this.enemyMissile.netTargetPos) this.enemyMissile.netTargetPos = new THREE.Vector3();
        if (!this.enemyMissile.netTargetFwd) this.enemyMissile.netTargetFwd = new THREE.Vector3(0, 0, 1);
        this.enemyMissile.netTargetPos.set(payload.p[0], payload.p[1], payload.p[2]);
        this.enemyMissile.netTargetFwd.set(payload.f[0], payload.f[1], payload.f[2]).normalize();
        if (wasInactive || this.enemyMissile.pos.distanceTo(this.enemyMissile.netTargetPos) > 95) {
          this.enemyMissile.pos.copy(this.enemyMissile.netTargetPos);
          this.enemyMissile.forward.copy(this.enemyMissile.netTargetFwd);
        }
        this.enemyMissileMesh.visible = true;
        return;
      }
      if (payload.t === 'IMP' && Array.isArray(payload.p)) {
        const pos = new THREE.Vector3(payload.p[0], payload.p[1], payload.p[2]);
        if (this.enemyMissile) this.enemyMissile.active = false;
        this.enemyMissileMesh.visible = false;
        this._spawnExplosion(pos, payload.big ? 24 : 12, 0xf97316);
        this._spawnVoxelDebris(pos, 22, Boolean(payload.big));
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

  function buildScenicWorldForScene(scene, theaterId) {
    const th = THEATERS[theaterId] || THEATERS.vallee;
    scene.background = new THREE.Color(th.skyHex);
    scene.fog = new THREE.Fog(th.fogHex, 400, 1220);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x3b6024, 0.94));
    const sun = new THREE.DirectionalLight(th.sunHex, 1.3);
    sun.position.set(260, 390, 160);
    scene.add(sun);

    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(30, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff8dc })
    );
    sunOrb.position.set(460, 490, 340);
    scene.add(sunOrb);

    const proxy = Object.create(MissileDuelEngine.prototype);
    proxy.scene = scene;
    proxy.theater = th;
    proxy.bases = {};
    proxy.enemySide = 'red';
    proxy.mySide = 'blue';
    proxy.solidBoxes = [];
    proxy.spinBlades = [];
    proxy.clouds = [];
    proxy._buildOpenWorld();
    proxy._buildMiniVillageBase('blue', -BASE_Z, '#38BDF8');

    // Scenic cobblestone plaza, streets & perimeter trees at North Village (+BASE_Z) where the Victory Target & Podium sit!
    const northY = terrainHeight(0, BASE_Z);
    const northGroup = new THREE.Group();
    northGroup.position.set(0, northY, BASE_Z);
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0xb5afa4, roughness: 0.88 });
    const stoneRoadMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9 });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(32, 34, 0.5, 20), plazaMat);
    plaza.position.set(0, 0.25, 0);
    northGroup.add(plaza);
    const streetEW = new THREE.Mesh(new THREE.BoxGeometry(178, 0.35, 11), stoneRoadMat);
    streetEW.position.set(0, 0.18, 8);
    northGroup.add(streetEW);
    scene.add(northGroup);
    for (const [tx, tz] of [[-106, -54], [108, -52], [-104, 62], [106, 60], [0, 68]]) {
      proxy._addTree(tx, BASE_Z + tz, 1.05, true);
    }

    return {
      theater: th,
      baseZ: BASE_Z,
      northY,
      bridgeZ: riverCenterZ(0),
      clouds: proxy.clouds,
      blades: proxy.spinBlades.map((b) => b.group)
    };
  }

  global.TBMissile3D = {
    THEATERS,
    BUILDING_DEFS,
    BASE_Z,
    lastTheaterId: 'vallee',
    terrainHeight,
    riverCenterZ,
    buildScenicWorldForScene,
    MissileDuelEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
