// ============================================================================
// TERRA BREAKER 3D v20.0 — FRAPPE MISSILE 3D (SUNLIT 1V1 GUIDED MISSILE STUNT)
// Inspired by daylight 3D guided-missile gameplay: bright sky, lush green
// valley, pine trees, hollow houses & hangars with fly-through windows/doors,
// bridges, tanks & bunkers, chunky 3D missiles with fiery orange voxel-cube
// exhaust trails, flying debris explosions, 4 missile classes, Solo AI & 1v1!
// ============================================================================
(function (global) {
  'use strict';

  const ARENA_HALF_Z = 245;
  const ARENA_HALF_X = 138;
  const MAX_ALT = 72;

  const THEATERS = {
    vallee: {
      id: 'vallee',
      label: '🌿 Vallée Verte (Maisons & Pont)',
      skyHex: 0x86c7f3,
      fogHex: 0x9ed3f5,
      grassA: '#2d7a36',
      grassB: '#266b2e',
      roadCol: '#4b5563',
      hillCol: 0x256d2c,
      treeCol: 0x1a5321,
      wallCol: 0x9ca3af,
      roofCol: 0x6b7280,
      accentCol: 0xf59e0b
    },
    desert: {
      id: 'desert',
      label: '🏜️ Canyon Désert (Arches & Silos)',
      skyHex: 0x93c5fd,
      fogHex: 0xfde68a,
      grassA: '#c99b5b',
      grassB: '#bd8d4d',
      roadCol: '#6b5c4d',
      hillCol: 0xb07d44,
      treeCol: 0x4d7c3f,
      wallCol: 0xb49675,
      roofCol: 0x785d44,
      accentCol: 0xea580c
    },
    neige: {
      id: 'neige',
      label: '❄️ Vallée Polaire (Sapins & Murs)',
      skyHex: 0xbae6fd,
      fogHex: 0xdbeafe,
      grassA: '#dbeafe',
      grassB: '#cbd5e1',
      roadCol: '#64748b',
      hillCol: 0xcbd5e1,
      treeCol: 0x1e4d3b,
      wallCol: 0x94a3b8,
      roofCol: 0x475569,
      accentCol: 0x0284c7
    }
  };

  const MISSILE_TYPES = {
    cruise: {
      id: 'cruise',
      keyNum: '1',
      icon: '🚀',
      name: 'Stunt Agile',
      cost: 0,
      baseSpeed: 50,
      boostSpeed: 88,
      turnRate: 2.05,
      pitchRate: 1.85,
      directDmg: 145,
      splashDmg: 100,
      splashR: 18,
      bodyHex: 0xd9e0e8,
      finHex: 0xff6b1a,
      color: '#FF7A1A',
      scale: 1.0
    },
    hyper: {
      id: 'hyper',
      keyNum: '2',
      icon: '⚡',
      name: 'Mach 6',
      cost: 140,
      baseSpeed: 78,
      boostSpeed: 122,
      turnRate: 1.5,
      pitchRate: 1.45,
      directDmg: 195,
      splashDmg: 115,
      splashR: 19,
      bodyHex: 0xe0f2fe,
      finHex: 0x0ea5e9,
      color: '#38BDF8',
      scale: 1.08
    },
    mirv: {
      id: 'mirv',
      keyNum: '3',
      icon: '💣',
      name: 'MIRV ×4',
      cost: 210,
      baseSpeed: 48,
      boostSpeed: 82,
      turnRate: 1.72,
      pitchRate: 1.55,
      directDmg: 135,
      splashDmg: 95,
      splashR: 16,
      bodyHex: 0xfef3c7,
      finHex: 0xf59e0b,
      color: '#FACC15',
      scale: 1.15
    },
    nuke: {
      id: 'nuke',
      keyNum: '4',
      icon: '☢️',
      name: 'Nuke',
      cost: 340,
      baseSpeed: 42,
      boostSpeed: 70,
      turnRate: 1.38,
      pitchRate: 1.3,
      directDmg: 260,
      splashDmg: 210,
      splashR: 35,
      bodyHex: 0x334155,
      finHex: 0xef4444,
      color: '#FF4655',
      scale: 1.38
    }
  };

  const BUILDING_DEFS = [
    { key: 'tank', icon: '🪖', name: 'Char Blindé', maxHp: 115, offX: -24, offZ: -11, hitR: 8.5 },
    { key: 'radar', icon: '📡', name: 'Tour Radar', maxHp: 110, offX: 24, offZ: -11, hitR: 8.5 },
    { key: 'hangar', icon: '🏭', name: 'Hangar Ouvert', maxHp: 135, offX: -22, offZ: 14, hitR: 9.5 },
    { key: 'reactor', icon: '⚡', name: 'Centrale', maxHp: 130, offX: 22, offZ: 14, hitR: 8.5 },
    { key: 'hq', icon: '🏛️', name: 'Bunker QG', maxHp: 170, offX: 0, offZ: 2, hitR: 10.5 }
  ];

  function makeValleyGroundTexture(theme) {
    const cvs = document.createElement('canvas');
    cvs.width = 512;
    cvs.height = 512;
    const ctx = cvs.getContext('2d');
    // Subtle voxel grass checkerboard (exact crisp daylight Roblox/Brick Rigs style!)
    const tile = 32;
    for (let y = 0; y < 512; y += tile) {
      for (let x = 0; x < 512; x += tile) {
        ctx.fillStyle = ((x / tile + y / tile) % 2 === 0) ? theme.grassA : theme.grassB;
        ctx.fillRect(x, y, tile, tile);
      }
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 26);
    tex.anisotropy = 4;
    return tex;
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
        osc.frequency.value = 68;
        filter.type = 'lowpass';
        filter.frequency.value = 260;
        gain.gain.value = 0.028;
        osc.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
        osc.start();
        this.engineOsc = osc; this.engineFilter = filter; this.engineGain = gain;
      } catch {}
    }

    updateEngine(speedRatio, boosting, flying) {
      if (!this.engineGain || !this.ctx) return;
      const muted = Boolean(this.parentSound && this.parentSound.muted);
      const t = this.ctx.currentTime;
      const targetGain = muted || !flying ? 0.0001 : boosting ? 0.065 : 0.028;
      const targetFreq = 60 + Math.max(0, speedRatio) * 58 + (boosting ? 44 : 0);
      const targetCut = boosting ? 860 : 280 + Math.max(0, speedRatio) * 250;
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

    playLaunch() { this.playTone(115, 460, 0.34, 'triangle', 0.14); }
    playRoll() { this.playTone(620, 280, 0.2, 'sine', 0.09); }
    playShield() { this.playTone(220, 680, 0.42, 'sine', 0.14); }
    playSplit() { this.playTone(620, 190, 0.3, 'square', 0.12); }

    playRingBoost() {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      [523, 659, 880].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + idx * 0.045);
        g.gain.setValueAtTime(0.085, t + idx * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.2);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t + idx * 0.045); osc.stop(t + idx * 0.045 + 0.22);
      });
    }

    playExplosion(scale = 1) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime;
      const dur = scale >= 1.5 ? 1.3 : scale >= 1 ? 0.8 : 0.42;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(scale >= 1.5 ? 95 : 115, t);
      osc.frequency.exponentialRampToValueAtTime(18, t + dur);
      g.gain.setValueAtTime(Math.min(0.4, 0.22 * scale), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.05);

      const nDur = Math.min(1.0, dur * 0.8);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * nDur), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.34));
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(scale >= 1.5 ? 1500 : 1050, t);
      filt.frequency.exponentialRampToValueAtTime(100, t + nDur);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(Math.min(0.32, 0.18 * scale), t);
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
      this.theater = THEATERS.vallee;

      this.bases = { a: null, b: null };
      this.solidBoxes = [];
      this.spinBlades = [];
      this.stuntRings = [];
      this.fireParticles = []; // Iconic bright orange/yellow voxel fire-cube exhaust trail!
      this.debrisChunks = []; // Flying 3D debris cubes on building explosion!
      this.explosions = [];
      this.mirvWarheads = [];

      this.myMissile = null;
      this.enemyMissile = null;
      this.myMissileMesh = null;
      this.enemyMissileMesh = null;

      this.energy = 120;
      this.enemyEnergy = 120;
      this.selectedMissileType = 'cruise';
      this.rollCooldown = 0;
      this.shieldCooldown = 0;
      this._fireSpawnAccum = 0;
      this._enFireAccum = 0;

      this.keys = {};
      this.mouseSteerX = 0;
      this.mouseSteerY = 0;
      this.mouseDragging = false;
      this.camMode = 'chase';
      this.camPosSmooth = new THREE.Vector3();
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.impactCam = null;

      this.matchEnded = false;
      this.winnerSide = null;
      this.myLaunches = 0;
      this.myHits = 0;
      this.myRingsHit = 0;
      this.lastNetSendMs = 0;
      this.lastFrameMs = 0;

      // Shared particle geometries for ultra-fast 60fps
      this._cubeGeo = null;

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
      this.energy = 120;
      this.enemyEnergy = 120;
      this.selectedMissileType = 'cruise';
      this.rollCooldown = 0;
      this.shieldCooldown = 0;
      this.myLaunches = 0;
      this.myHits = 0;
      this.myRingsHit = 0;
      this.impactCam = null;
      this.solidBoxes = [];
      this.spinBlades = [];
      this.stuntRings = [];
      this.fireParticles = [];
      this.debrisChunks = [];
      this.explosions = [];
      this.mirvWarheads = [];

      const players = Array.isArray(opts.players) ? opts.players : [];
      this.isSoloAI = players.length <= 1;
      const myIdx = Math.max(0, players.findIndex((p) => p.id === opts.myId));
      this.mySide = myIdx % 2 === 0 ? 'a' : 'b';
      this.enemySide = this.mySide === 'a' ? 'b' : 'a';

      const myP = players[myIdx] || { name: 'VOUS', color: '#38BDF8' };
      const enemyP = players.find((p, i) => i !== myIdx) || { name: 'IA STUNT', color: '#FF4655' };
      this.sideNames = { [this.mySide]: myP.name || 'VOUS', [this.enemySide]: enemyP.name || 'ENNEMI' };
      this.sideColors = { a: '#0284C7', b: '#EF4444' };

      const thKey = opts.theaterId && THEATERS[opts.theaterId] ? opts.theaterId : 'vallee';
      this.theater = THEATERS[thKey];
      this._cubeGeo = new THREE.BoxGeometry(1, 1, 1);

      this._buildDOM();
      this._initThree();
      this._buildSunlitValleyAndObstacles();
      this._buildBase('a', -ARENA_HALF_Z, this.sideColors.a);
      this._buildBase('b', ARENA_HALF_Z, this.sideColors.b);
      this._buildMissileMeshes();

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
    // CRISP, ULTRA-CLEAN MINIMAL HUD (ZERO CLUTTER!)
    // =========================================================================
    _buildDOM() {
      const arsenalBtns = Object.values(MISSILE_TYPES)
        .map(
          (mt) => `
          <button type="button" class="msl-ars-btn ${mt.id === 'cruise' ? 'active' : ''}" data-mtype="${mt.id}">
            <span class="msl-ars-key">[${mt.keyNum}]</span>
            <span class="msl-ars-ico">${mt.icon}</span>
            <span class="msl-ars-name">${mt.name}</span>
            <span class="msl-ars-cost">${mt.cost === 0 ? 'LIBRE' : mt.cost + ' ⚡'}</span>
          </button>`
        )
        .join('');

      this.container.innerHTML = `
        <div id="msl-canvas-wrap" class="msl-canvas-wrap"></div>
        <div id="msl-tv-overlay" class="msl-tv-overlay hidden"></div>

        <!-- CLEAN TOP 1V1 SCOREBAR -->
        <div class="msl-topbar">
          <div class="msl-base-card mine">
            <div class="msl-base-head">
              <span class="msl-base-name">🛡️ ${this.sideNames[this.mySide]}</span>
              <span id="msl-my-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-my-bldgs" class="msl-bldg-strip"></div>
          </div>

          <div class="msl-compass-box msl-compass-clean">
            <div id="msl-dist-km" class="msl-compass-arrow">490 m</div>
            <div class="msl-compass-meta">
              <span id="msl-energy-pill" class="msl-energy-pill">⚡ 120</span>
              <span id="msl-speed-val" class="msl-dist-km">MACH 2.1</span>
            </div>
          </div>

          <div class="msl-base-card enemy">
            <div class="msl-base-head">
              <span class="msl-base-name">🎯 ${this.sideNames[this.enemySide]}</span>
              <span id="msl-en-count" class="msl-base-cnt">5/5</span>
            </div>
            <div id="msl-en-bldgs" class="msl-bldg-strip"></div>
          </div>
        </div>

        <div id="msl-target-marker" class="msl-target-marker">
          <div class="msl-tm-diamond"></div>
          <div id="msl-tm-label" class="msl-tm-label">CIBLE</div>
        </div>

        <!-- CLEAN X CROSSHAIR LIKE THE VIDEO! -->
        <div class="msl-reticle msl-reticle-x" aria-hidden="true">✕</div>
        <div id="msl-callout" class="msl-callout hidden"></div>
        <div id="msl-warning" class="msl-warning hidden">⚠️ MISSILE ENNEMI EN APPROCHE ! [B] BOUCLIER</div>

        <!-- SINGLE CLEAN BOTTOM BAR -->
        <div class="msl-bottom-hud msl-bottom-clean">
          <div class="msl-ars-row">${arsenalBtns}</div>

          <div class="msl-boost-wrap">
            <span class="msl-boost-lbl">TURBO [ESPACE]</span>
            <div class="msl-bar"><div id="msl-boost-fill" class="msl-bar-fill boost"></div></div>
          </div>

          <div class="msl-quick-btns">
            <button type="button" id="msl-btn-special" class="msl-gad-btn special" title="Split MIRV ×4 ou Piqué [F]">🎯 <span id="msl-spec-lbl">Piqué</span> [F]</button>
            <button type="button" id="msl-btn-shield" class="msl-gad-btn shield" title="Bouclier Dôme sur ta base (180 ⚡) [B]">🛡️ Bouclier [B]</button>
            <button type="button" id="msl-btn-cam" class="nav-pill btn-xs">📷 GTA [C]</button>
            <button type="button" id="msl-btn-respawn" class="nav-pill btn-xs">↺ [X]</button>
            <button type="button" id="msl-btn-quit" class="nav-pill btn-xs danger">Quitter</button>
          </div>
        </div>

        <!-- VICTORY / DEFEAT OVERLAY -->
        <div id="msl-end-overlay" class="msl-end-overlay hidden">
          <div class="msl-end-card">
            <div class="msl-end-kicker">FRAPPE MISSILE 3D • 1V1 STUNT</div>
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
      this.container.querySelector('#msl-btn-special')?.addEventListener('click', () => this._triggerSpecialAction());
      this.container.querySelector('#msl-btn-shield')?.addEventListener('click', () => this._activateMyShield());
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
      this.scene.fog = new THREE.Fog(this.theater.fogHex, 260, 760);

      this.camera = new THREE.PerspectiveCamera(68, W / H, 0.3, 980);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(W, H);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      wrap.appendChild(this.renderer.domElement);

      // Crisp Sunny Daylight Lighting!
      this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3f6212, 0.92));
      const sun = new THREE.DirectionalLight(0xfffbeb, 1.25);
      sun.position.set(160, 260, 110);
      this.scene.add(sun);
    }

    // =========================================================================
    // DAYLIGHT VALLEY + REAL SOLID ARCHITECTURAL OBSTACLES (FLY-THROUGH HOUSES!)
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

    // Hollow 3D House / Barn with WIDE OPEN FRONT & BACK WINDOWS/DOORS you can fly straight through!
    _addFlyThroughHouse(cx, cz, widthX, heightY, depthZ, wallMat, roofMat) {
      const pillarW = Math.max(5, widthX * 0.24);
      const sideX = widthX * 0.5 - pillarW * 0.5;
      // Left wall
      this._addSolidBlock(cx - sideX, heightY * 0.5, cz, pillarW, heightY, depthZ, wallMat, 'Mur de maison');
      // Right wall
      this._addSolidBlock(cx + sideX, heightY * 0.5, cz, pillarW, heightY, depthZ, wallMat, 'Mur de maison');
      // Solid roof deck + pitched cap (open middle corridor straight along Z!)
      this._addSolidBlock(cx, heightY + 2.5, cz, widthX + 2, 5, depthZ + 2, roofMat, 'Toit de maison');
      const gable = new THREE.Mesh(
        new THREE.ConeGeometry(Math.max(widthX, depthZ) * 0.62, 10, 4),
        roofMat
      );
      gable.position.set(cx, heightY + 10, cz);
      gable.rotation.y = Math.PI / 4;
      this.scene.add(gable);
    }

    _addStuntArch(cx, cz, spanX, heightY, thick, wallMat, stripeMat) {
      const pW = 7;
      this._addSolidBlock(cx - spanX * 0.5, heightY * 0.5, cz, pW, heightY, thick, wallMat, 'Pilier du pont');
      this._addSolidBlock(cx + spanX * 0.5, heightY * 0.5, cz, pW, heightY, thick, wallMat, 'Pilier du pont');
      this._addSolidBlock(cx, heightY + 3, cz, spanX + pW + 6, 6, thick + 3, wallMat, 'Tablier du pont');
      const trim = new THREE.Mesh(new THREE.BoxGeometry(spanX + pW + 6.4, 1.2, thick + 3.4), stripeMat);
      trim.position.set(cx, heightY + 5.8, cz);
      this.scene.add(trim);
    }

    _addSpinningBlade(cx, cy, cz, bladeLen, speed) {
      const hub = new THREE.Group();
      hub.position.set(cx, cy, cz);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, cy, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }));
      mast.position.set(cx, cy * 0.5, cz - 3);
      this.scene.add(mast);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.5, 12), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      core.rotation.x = Math.PI / 2;
      hub.add(core);

      const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
      const tipMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(bladeLen * 2, 3.8, 2.0), bladeMat);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(3.8, bladeLen * 2, 2.0), tipMat);
      hub.add(b1); hub.add(b2);
      this.scene.add(hub);
      this.spinBlades.push({ group: hub, cx, cy, cz, halfLen: bladeLen, angle: Math.random() * 6.28, speed });
    }

    _addPineTree(x, z, scale = 1) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1 * scale, 1.5 * scale, 7 * scale, 6),
        new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 })
      );
      trunk.position.set(x, 3.5 * scale, z);
      this.scene.add(trunk);

      const foliageMat = new THREE.MeshStandardMaterial({ color: this.theater.treeCol, roughness: 0.85 });
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(6.5 * scale, 14 * scale, 7), foliageMat);
      c1.position.set(x, 12 * scale, z);
      this.scene.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(4.8 * scale, 11 * scale, 7), foliageMat);
      c2.position.set(x, 19 * scale, z);
      this.scene.add(c2);
    }

    _addStuntRing(x, y, z, radius = 8.5) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.72, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.94 })
      );
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.stuntRings.push({ pos: new THREE.Vector3(x, y, z), mesh, radius: radius + 1.8, cooldown: 0 });
    }

    _buildSunlitValleyAndObstacles() {
      // 1) Bright Lush Flat Ground + Paved Central Road
      const groundTex = makeValleyGroundTexture(this.theater);
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(760, 860),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92 })
      );
      ground.rotation.x = -Math.PI / 2;
      this.scene.add(ground);

      const road = new THREE.Mesh(
        new THREE.PlaneGeometry(24, ARENA_HALF_Z * 2 + 20),
        new THREE.MeshStandardMaterial({ color: this.theater.roadCol, roughness: 0.95 })
      );
      road.rotation.x = -Math.PI / 2;
      road.position.y = 0.08;
      this.scene.add(road);

      // Rolling Scenic Hills framing left & right valley borders (exact silhouette from the Short!)
      const hillMat = new THREE.MeshStandardMaterial({ color: this.theater.hillCol, roughness: 0.92 });
      for (let z = -260; z <= 260; z += 75) {
        [-195, 195].forEach((hx, idx) => {
          const h = new THREE.Mesh(new THREE.ConeGeometry(78, 52 + ((Math.abs(z) + idx * 17) % 24), 7), hillMat);
          h.position.set(hx, 22, z);
          this.scene.add(h);
        });
      }

      // Soft White Daylight Clouds high in the sky
      const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 14; i++) {
        const cx = ((i * 79) % 340) - 170;
        const cz = ((i * 113) % 520) - 260;
        const cl = new THREE.Mesh(new THREE.BoxGeometry(28 + (i % 3) * 12, 6, 16), cloudMat);
        cl.position.set(cx, 95 + (i % 4) * 10, cz);
        this.scene.add(cl);
      }

      // Stylized Pine Trees dotted along valley edges
      const treeCoords = [
        [-115, -180], [-102, -95], [-118, -20], [-106, 75], [-112, 165],
        [115, -175], [104, -85], [118, 15], [108, 95], [114, 175],
        [-72, -165], [74, 165], [-78, 150], [78, -150]
      ];
      treeCoords.forEach(([tx, tz], i) => this._addPineTree(tx, tz, 0.95 + (i % 3) * 0.25));

      const wallMat = new THREE.MeshStandardMaterial({ color: this.theater.wallCol, roughness: 0.72 });
      const roofMat = new THREE.MeshStandardMaterial({ color: this.theater.roofCol, roughness: 0.65 });
      const stripeMat = new THREE.MeshBasicMaterial({ color: this.theater.accentCol });

      if (this.theater.id === 'desert') {
        // 🏜️ CANYON DÉSERT — Huge Sandstone Arches, Armored Silos & Concrete Walls!
        this._addStuntArch(0, -110, 58, 28, 16, wallMat, stripeMat);
        this._addStuntArch(0, 0, 44, 24, 22, roofMat, stripeMat);
        this._addStuntArch(0, 110, 58, 28, 16, wallMat, stripeMat);
        this._addSolidBlock(-62, 24, -55, 34, 48, 16, wallMat, 'Rocher Canyon');
        this._addSolidBlock(62, 24, 55, 34, 48, 16, wallMat, 'Rocher Canyon');
        this._addSolidBlock(60, 22, -115, 24, 44, 24, roofMat, 'Silo');
        this._addSolidBlock(-60, 22, 115, 24, 44, 24, roofMat, 'Silo');
        this._addSpinningBlade(-56, 26, 0, 22, 0.75);
        this._addSpinningBlade(56, 26, 0, 22, -0.75);
        this._addStuntRing(0, 13, 0, 8.5);
        this._addStuntRing(0, 15, -110, 8.5);
        this._addStuntRing(0, 15, 110, 8.5);
      } else if (this.theater.id === 'neige') {
        // ❄️ VALLÉE POLAIRE — Giant Concrete Blast Walls + Spinning Turbines + Central Hangar!
        this._addSolidBlock(-42, 22, -125, 72, 44, 10, wallMat, 'Mur polaire');
        this._addSolidBlock(42, 22, 125, 72, 44, 10, wallMat, 'Mur polaire');
        this._addSolidBlock(46, 20, -60, 66, 40, 10, roofMat, 'Chicane');
        this._addSolidBlock(-46, 20, 60, 66, 40, 10, roofMat, 'Chicane');
        this._addFlyThroughHouse(0, 0, 44, 22, 48, wallMat, roofMat);
        this._addSpinningBlade(-62, 25, 0, 22, 0.85);
        this._addSpinningBlade(62, 25, 0, 22, -0.85);
        this._addStuntRing(0, 11, 0, 8.5);
        this._addStuntRing(50, 16, -125, 8.5);
        this._addStuntRing(-50, 16, 125, 8.5);
      } else {
        // 🌿 VALLÉE VERTE (Signature Daylight Map Inspired by the Video!)
        // Fly-through houses & barn right along the valley + concrete highway bridge + towers + wind turbines!
        this._addFlyThroughHouse(0, 0, 46, 24, 52, wallMat, roofMat); // Central giant fly-through hangar/house!
        this._addStuntRing(0, 12, 0, 8.6);

        // Twin Highway Viaduct Bridges spanning the central road
        this._addStuntArch(0, -118, 56, 26, 14, wallMat, stripeMat);
        this._addStuntArch(0, 118, 56, 26, 14, wallMat, stripeMat);
        this._addStuntRing(0, 14, -118, 8.5);
        this._addStuntRing(0, 14, 118, 8.5);

        // Flanking Fly-Through Village Houses (exact gray walls + dark roof vibe from the Short!)
        this._addFlyThroughHouse(-56, -64, 38, 20, 32, wallMat, roofMat);
        this._addFlyThroughHouse(56, 64, 38, 20, 32, wallMat, roofMat);
        this._addSolidBlock(58, 19, -64, 32, 38, 18, wallMat, 'Immeuble');
        this._addSolidBlock(-58, 19, 64, 32, 38, 18, wallMat, 'Immeuble');

        // Tall Concrete Radio Pillars & Slalom Walls
        this._addSolidBlock(-26, 17, -168, 14, 34, 14, roofMat, 'Tour Nord');
        this._addSolidBlock(26, 17, -168, 14, 34, 14, roofMat, 'Tour Nord');
        this._addSolidBlock(-26, 17, 168, 14, 34, 14, roofMat, 'Tour Sud');
        this._addSolidBlock(26, 17, 168, 14, 34, 14, roofMat, 'Tour Sud');

        // Giant White/Red Wind Turbines spinning on both flanks!
        this._addSpinningBlade(-74, 28, 0, 22, 0.72);
        this._addSpinningBlade(74, 28, 0, 22, -0.72);
        this._addStuntRing(-56, 10, -64, 8.2);
        this._addStuntRing(56, 10, 64, 8.2);
      }
    }

    _buildBase(sideKey, zPos, colorHex) {
      const baseGroup = new THREE.Group();
      baseGroup.position.set(0, 0, zPos);
      this.scene.add(baseGroup);

      const accentCol = new THREE.Color(colorHex);
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(76, 0.9, 48),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })
      );
      pad.position.y = 0.45;
      baseGroup.add(pad);

      // Colored team curb strips on pad
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(78, 1.1, 50),
        new THREE.MeshBasicMaterial({ color: accentCol, wireframe: true })
      );
      trim.position.y = 0.7;
      baseGroup.add(trim);

      // Subtle vertical beacon beam so enemy base is unmistakably clear across the valley
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.0, 2.2, 85, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: accentCol, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
      );
      beam.position.y = 43;
      baseGroup.add(beam);

      // 3D Energy Shield Dome ([B])
      const shieldDome = new THREE.Mesh(
        new THREE.SphereGeometry(43, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshBasicMaterial({ color: 0x00f5d4, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      shieldDome.add(new THREE.Mesh(
        new THREE.SphereGeometry(43.4, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.65 })
      ));
      shieldDome.visible = false;
      baseGroup.add(shieldDome);

      const buildings = [];
      for (const def of BUILDING_DEFS) {
        const bg = new THREE.Group();
        bg.position.set(def.offX, 0.9, def.offZ);
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
        const armorMat = new THREE.MeshStandardMaterial({ color: 0x4d5d42, roughness: 0.7 }); // Olive military tank green!
        const teamMat = new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.25 });

        if (def.key === 'tank') {
          // Iconic Blocky Armored Tank (straight out of the Short!)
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
          const rf = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.3, 14.6), teamMat);
          rf.position.y = 8.6; bg.add(rf);
        } else if (def.key === 'reactor') {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.8, 10.5, 14), concreteMat);
          c.position.y = 5.25; bg.add(c);
          const r = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.75, 8, 16), teamMat);
          r.rotation.x = Math.PI / 2; r.position.y = 8.4; bg.add(r);
        } else {
          // Central Command Bunker QG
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
        const worldPos = new THREE.Vector3(def.offX, 5.5, zPos + def.offZ);
        buildings.push({ ...def, hp: def.maxHp, destroyed: false, group: bg, crater, worldPos });
      }

      this.bases[sideKey] = {
        side: sideKey,
        center: new THREE.Vector3(0, 6, zPos),
        zPos,
        group: baseGroup,
        shieldDome,
        shieldTimer: 0,
        buildings
      };
    }

    // Chunky, readable missile with 4 bright orange cruciform tail fins (exact Short look!)
    _createSculptedMissile(bodyHex, finHex) {
      const g = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.28 });
      const noseMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.5 });
      const finMat = new THREE.MeshStandardMaterial({ color: finHex, emissive: finHex, emissiveIntensity: 0.22, roughness: 0.4 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.96, 5.4, 12), bodyMat);
      body.rotation.x = Math.PI / 2; g.add(body);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.3, 12), stripeMat);
      band.rotation.x = Math.PI / 2; band.position.z = 0.8; g.add(band);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.92, 12, 10), noseMat);
      nose.scale.set(1, 1, 1.75); nose.position.z = 2.75; g.add(nose);

      // 4 Iconic Chunky Orange Cruciform Tail Fins!
      const finH = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 1.8), finMat);
      finH.position.set(0, 0, -2.0); g.add(finH);
      const finV = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.8, 1.8), finMat);
      finV.position.set(0, 0, -2.0); g.add(finV);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 0.8, 10), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      nozzle.rotation.x = Math.PI / 2; nozzle.position.z = -2.95; g.add(nozzle);

      g.userData.bodyMat = bodyMat;
      g.userData.finMat = finMat;
      return g;
    }

    _buildMissileMeshes() {
      this.myMissileMesh = this._createSculptedMissile(0xd9e0e8, 0xff6b1a);
      this.scene.add(this.myMissileMesh);
      this.enemyMissileMesh = this._createSculptedMissile(0xfecaca, 0xef4444);
      this.scene.add(this.enemyMissileMesh);
    }

    // Spawn glowing bright orange/yellow/red VOXEL FIRE CUBES pouring from the thruster (just like the video!)
    _spawnFireCube(pos, fwd, scale = 1, boost = false) {
      const cols = boost ? [0xfef08a, 0x38bdf8, 0xf97316] : [0xfacc15, 0xf97316, 0xea580c, 0xef4444];
      const col = cols[Math.floor(Math.random() * cols.length)];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 });
      const mesh = new THREE.Mesh(this._cubeGeo, mat);
      const sz = (1.1 + Math.random() * 0.95) * scale;
      mesh.scale.setScalar(sz);
      mesh.position.copy(pos).addScaledVector(fwd, -3.4 * scale).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7)
      );
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      this.scene.add(mesh);
      this.fireParticles.push({
        mesh,
        vel: fwd.clone().multiplyScalar(-10).add(new THREE.Vector3((Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3)),
        age: 0,
        dur: 0.55 + Math.random() * 0.25,
        initScale: sz
      });
      // Cap particles strictly for silky 60fps
      if (this.fireParticles.length > 110) {
        const old = this.fireParticles.shift();
        this.scene.remove(old.mesh);
      }
    }

    _spawnVoxelDebris(pos, count = 20, big = false) {
      const cols = [0xf97316, 0xfacc15, 0xef4444, 0x475569, 0x1e293b];
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: cols[i % cols.length] });
        const mesh = new THREE.Mesh(this._cubeGeo, mat);
        const sz = (big ? 2.2 : 1.3) + Math.random() * 1.8;
        mesh.scale.setScalar(sz);
        mesh.position.copy(pos);
        this.scene.add(mesh);
        this.debrisChunks.push({
          mesh,
          vel: new THREE.Vector3((Math.random() - 0.5) * (big ? 70 : 44), 16 + Math.random() * (big ? 45 : 26), (Math.random() - 0.5) * (big ? 70 : 44)),
          age: 0,
          dur: 1.4 + Math.random() * 0.8
        });
      }
    }

    _selectMissileType(typeId) {
      if (!MISSILE_TYPES[typeId]) return;
      this.selectedMissileType = typeId;
      this._syncArsenalUI();
      const mt = MISSILE_TYPES[typeId];
      this._showCallout(`${mt.icon} ${mt.name.toUpperCase()}`, `Prêt pour le prochain tir (${mt.cost === 0 ? 'Gratuit' : mt.cost + ' ⚡'})`, mt.color, 1000);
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
    }

    _spawnMyMissile(forcedType = null) {
      let chosen = forcedType || this.selectedMissileType || 'cruise';
      let spec = MISSILE_TYPES[chosen] || MISSILE_TYPES.cruise;
      if (spec.cost > 0) {
        if (this.energy >= spec.cost) this.energy -= spec.cost;
        else { spec = MISSILE_TYPES.cruise; chosen = 'cruise'; }
      }
      if (chosen !== 'cruise') this.selectedMissileType = 'cruise';

      const homeZ = this.bases[this.mySide].zPos;
      const dirZ = this.mySide === 'a' ? 1 : -1;
      const startPos = new THREE.Vector3(0, 17, homeZ + dirZ * 18);
      const yaw = dirZ > 0 ? 0 : Math.PI;

      this.myMissile = {
        active: true,
        typeId: spec.id,
        spec,
        pos: startPos,
        yaw,
        pitch: 0,
        bank: 0,
        forward: new THREE.Vector3(0, 0, dirZ),
        speed: spec.baseSpeed,
        barrelRollTimer: 0,
        diveLockTarget: null,
        boostFuel: 100,
        surgeTimer: 0,
        respawnTimer: 0
      };
      this.myLaunches += 1;
      this.myMissileMesh.visible = true;
      this.myMissileMesh.scale.setScalar(spec.scale);
      if (this.myMissileMesh.userData.bodyMat) this.myMissileMesh.userData.bodyMat.color.setHex(spec.bodyHex);
      if (this.myMissileMesh.userData.finMat) {
        this.myMissileMesh.userData.finMat.color.setHex(spec.finHex);
        this.myMissileMesh.userData.finMat.emissive.setHex(spec.finHex);
      }

      const specLbl = this.container.querySelector('#msl-spec-lbl');
      if (specLbl) specLbl.textContent = spec.id === 'mirv' ? 'Split ×4' : 'Piqué';

      this.camPosSmooth.set(startPos.x, startPos.y + 6.5, startPos.z - dirZ * 17);
      if (this.audio) this.audio.playLaunch();
      this._syncArsenalUI();
      this._showCallout(`${spec.icon} ${spec.name.toUpperCase()} #${this.myLaunches}`, 'PASSEZ LES OBSTACLES • DÉTRUISEZ LA BASE EN FACE !', spec.color, 1300);
    }

    _spawnEnemyMissile(forcedType = null) {
      let typeId = forcedType || 'cruise';
      if (!forcedType && this.isSoloAI) {
        if (this.enemyEnergy >= 340 && Math.random() < 0.35) { typeId = 'nuke'; this.enemyEnergy -= 340; }
        else if (this.enemyEnergy >= 140 && Math.random() < 0.45) { typeId = 'hyper'; this.enemyEnergy -= 140; }
      }
      const spec = MISSILE_TYPES[typeId] || MISSILE_TYPES.cruise;
      const homeZ = this.bases[this.enemySide].zPos;
      const dirZ = this.enemySide === 'a' ? 1 : -1;
      const laneX = [-36, 0, 36][Math.floor(Math.random() * 3)];
      const laneY = laneX === 0 ? 12 : 34;

      this.enemyMissile = {
        active: true,
        typeId: spec.id,
        spec,
        pos: new THREE.Vector3(laneX * 0.4, 19, homeZ + dirZ * 18),
        forward: new THREE.Vector3(0, 0, dirZ),
        speed: spec.baseSpeed * 0.72,
        laneX,
        laneY,
        targetBldgIdx: this._pickAliveBuildingIdx(this.mySide),
        respawnTimer: 0
      };
      this.enemyMissileMesh.visible = true;
      this.enemyMissileMesh.scale.setScalar(spec.scale);
    }

    _pickAliveBuildingIdx(sideKey) {
      const list = this.bases[sideKey].buildings;
      const alive = list.map((b, i) => ({ b, i })).filter((x) => !x.b.destroyed);
      if (!alive.length) return 0;
      return alive[Math.floor(Math.random() * alive.length)].i;
    }

    _triggerBarrelRoll() {
      const m = this.myMissile;
      if (!m || !m.active || this.rollCooldown > 0 || this.matchEnded) return;
      this.rollCooldown = 3.2;
      m.barrelRollTimer = 0.85;
      m.surgeTimer = Math.max(m.surgeTimer, 1.0);
      if (this.audio) this.audio.playRoll();
    }

    _triggerSpecialAction() {
      const m = this.myMissile;
      if (!m || !m.active || this.matchEnded) return;
      const enBase = this.bases[this.enemySide];
      const dist = m.pos.distanceTo(enBase.center);

      if (m.typeId === 'mirv') {
        if (dist > 235) {
          this._showCallout('💣 APPROCHEZ-VOUS !', 'Split MIRV à < 235 m de la base ennemie', '#FACC15', 1100);
          return;
        }
        this._executeMirvSplit();
        return;
      }

      const alive = enBase.buildings.filter((b) => !b.destroyed);
      if (!alive.length || dist > 180) {
        this._showCallout('🎯 PIQUÉ FINAL', 'Approchez-vous à < 180 m de la base ennemie !', '#38BDF8', 1100);
        return;
      }
      alive.sort((a, b) => a.worldPos.distanceTo(m.pos) - b.worldPos.distanceTo(m.pos));
      m.diveLockTarget = alive[0];
      m.surgeTimer = Math.max(m.surgeTimer, 2.0);
      if (this.audio) this.audio.playLaunch();
      this._showCallout(`🎯 PIQUÉ : ${alive[0].name.toUpperCase()} !`, 'VERROUILLAGE FINAL', '#CCFF00', 1100);
    }

    _executeMirvSplit() {
      const m = this.myMissile;
      if (!m || !m.active) return;
      m.active = false;
      m.respawnTimer = 2.3;
      this.myMissileMesh.visible = false;

      const enBase = this.bases[this.enemySide];
      const alive = enBase.buildings.map((b, idx) => ({ b, idx })).filter((x) => !x.b.destroyed);
      const count = Math.min(4, Math.max(1, alive.length));

      for (let i = 0; i < count; i++) {
        const pick = alive[i % alive.length];
        const mesh = this._createSculptedMissile(0xfef3c7, 0xf59e0b);
        mesh.scale.setScalar(0.62);
        const startPos = m.pos.clone().add(new THREE.Vector3((i - 1.5) * 3.5, 2, 0));
        mesh.position.copy(startPos);
        this.scene.add(mesh);
        this.mirvWarheads.push({
          ownerMine: true,
          targetSide: this.enemySide,
          bldgIdx: pick.idx,
          pos: startPos,
          vel: m.forward.clone().multiplyScalar(86),
          mesh,
          life: 4.5
        });
      }
      if (this.audio) this.audio.playSplit();
      this.impactCam = { center: enBase.center.clone(), timer: 2.2, angle: Math.random() * 6.28 };
      this._showCallout(`💣 SPLIT MIRV ×${count} OGIVES !`, 'PLUIE SUR LA BASE ENNEMIE !', '#FACC15', 1800);
    }

    _activateMyShield() {
      if (this.matchEnded || this.shieldCooldown > 0 || this.energy < 180) return;
      this.energy -= 180;
      this.shieldCooldown = 20.0;
      this.bases[this.mySide].shieldTimer = 6.5;
      this.bases[this.mySide].shieldDome.visible = true;
      if (this.audio) this.audio.playShield();
      this._showCallout('🛡️ BOUCLIER ACTIVÉ !', 'Base protégée (-75% dégâts) 6.5s', '#00F5D4', 1400);
      if (!this.isSoloAI) this._sendNet({ t: 'SHIELD', side: this.mySide });
      this._syncArsenalUI();
    }

    _handleKey(e, down) {
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys[k] = down;
      if (down) {
        if (k === 'c') this._toggleCamera();
        else if (k === 'e') this._triggerBarrelRoll();
        else if (k === 'f') this._triggerSpecialAction();
        else if (k === 'b') this._activateMyShield();
        else if (k === '1') this._selectMissileType('cruise');
        else if (k === '2') this._selectMissileType('hyper');
        else if (k === '3') this._selectMissileType('mirv');
        else if (k === '4') this._selectMissileType('nuke');
        else if (k === 'x' || k === 'backspace') this._selfDestructMyMissile('Relance');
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
      if (btn) btn.textContent = this.camMode === 'chase' ? '📷 GTA [C]' : '🎯 Nez [C]';
      if (tv) tv.classList.toggle('hidden', this.camMode !== 'nose');
    }

    _handleResize() {
      if (!this.renderer || !this.camera) return;
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    _checkSolidObstacleHit(pos) {
      const r = 1.45;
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
            if ((Math.abs(lx) < sb.halfLen && Math.abs(ly) < 2.8) || (Math.abs(ly) < sb.halfLen && Math.abs(lx) < 2.8)) {
              return 'Pale d\'éolienne';
            }
          }
        }
      }
      return null;
    }

    _tick(dt, now) {
      if (!this.matchEnded) {
        this.energy = Math.min(999, this.energy + 18 * dt);
        if (this.isSoloAI) this.enemyEnergy = Math.min(999, this.enemyEnergy + 14 * dt);
      }
      if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
      if (this.shieldCooldown > 0) this.shieldCooldown = Math.max(0, this.shieldCooldown - dt);

      for (const side of ['a', 'b']) {
        const base = this.bases[side];
        if (base.shieldTimer > 0) {
          base.shieldTimer = Math.max(0, base.shieldTimer - dt);
          base.shieldDome.rotation.y += dt * 0.9;
          base.shieldDome.visible = base.shieldTimer > 0;
        }
        for (const b of base.buildings) {
          if (!b.destroyed && b.group.userData.spinPart) b.group.userData.spinPart.rotation.y += dt * 1.6;
        }
      }

      for (const sb of this.spinBlades) {
        sb.angle += sb.speed * dt;
        sb.group.rotation.z = sb.angle;
      }
      for (const r of this.stuntRings) {
        r.mesh.rotation.z += dt * 1.5;
        if (r.cooldown > 0) r.cooldown = Math.max(0, r.cooldown - dt);
      }

      if (!this.matchEnded) {
        this._tickMyMissile(dt, now);
        if (this.isSoloAI) this._tickEnemyAIMissile(dt);
        else this._tickRemoteEnemyMissile(dt);
        this._tickMirvWarheads(dt);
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

      if (m.diveLockTarget && (Math.abs(steer) > 0.2 || Math.abs(pitchIn) > 0.2)) m.diveLockTarget = null;

      const wantsBoost = Boolean(this.keys[' '] || this.keys['shift']);
      const boosting = wantsBoost && m.boostFuel > 2;
      if (boosting) m.boostFuel = Math.max(0, m.boostFuel - 34 * dt);
      else m.boostFuel = Math.min(100, m.boostFuel + 18 * dt);
      if (m.surgeTimer > 0) m.surgeTimer = Math.max(0, m.surgeTimer - dt);
      if (m.barrelRollTimer > 0) m.barrelRollTimer = Math.max(0, m.barrelRollTimer - dt);

      const targetSpeed = (boosting ? spec.boostSpeed : spec.baseSpeed) * (m.surgeTimer > 0 ? 1.35 : 1.0);
      m.speed += (targetSpeed - m.speed) * Math.min(1, dt * 6);

      if (m.diveLockTarget && !m.diveLockTarget.destroyed) {
        const toB = m.diveLockTarget.worldPos.clone().sub(m.pos).normalize();
        m.forward.lerp(toB, Math.min(1, dt * 5.0)).normalize();
      } else {
        m.yaw += steer * spec.turnRate * dt;
        m.pitch = Math.max(-1.05, Math.min(0.85, m.pitch + pitchIn * spec.pitchRate * dt));
        if (Math.abs(pitchIn) < 0.05) m.pitch *= Math.max(0, 1 - dt * 1.4);
        const cp = Math.cos(m.pitch);
        m.forward.set(Math.sin(m.yaw) * cp, Math.sin(m.pitch), Math.cos(m.yaw) * cp).normalize();
      }

      m.pos.addScaledVector(m.forward, m.speed * dt);
      if (m.pos.y > MAX_ALT) { m.pos.y = MAX_ALT; if (m.pitch > 0) m.pitch *= 0.4; }
      if (Math.abs(m.pos.x) > ARENA_HALF_X + 18) m.pos.x = Math.sign(m.pos.x) * (ARENA_HALF_X + 18);
      if (Math.abs(m.pos.z) > ARENA_HALF_Z + 85) { this._selfDestructMyMissile('Hors zone !'); return; }

      const targetBank = -steer * 0.92;
      m.bank += (targetBank - m.bank) * Math.min(1, dt * 9);
      const rollSpin = m.barrelRollTimer > 0 ? (1 - m.barrelRollTimer / 0.85) * Math.PI * 2 : 0;

      this.myMissileMesh.position.copy(m.pos);
      this.myMissileMesh.lookAt(m.pos.clone().add(m.forward));
      this.myMissileMesh.rotateZ(m.bank + rollSpin);

      // Iconic billowing voxel orange fire-cube exhaust trail!
      this._fireSpawnAccum += dt;
      const fireStep = boosting ? 0.016 : 0.028;
      if (this._fireSpawnAccum >= fireStep) {
        this._fireSpawnAccum = 0;
        this._spawnFireCube(m.pos, m.forward, spec.scale, boosting || m.surgeTimer > 0);
      }

      if (this.audio) this.audio.updateEngine((m.speed - 40) / 85, boosting || m.surgeTimer > 0, true);

      for (const ring of this.stuntRings) {
        if (ring.cooldown <= 0 && m.pos.distanceTo(ring.pos) < ring.radius) {
          ring.cooldown = 4.0;
          m.boostFuel = 100;
          m.surgeTimer = 2.6;
          this.energy = Math.min(999, this.energy + 70);
          this.myRingsHit += 1;
          if (this.audio) this.audio.playRingBoost();
          this._showCallout('⚡ ANNEAU STUNT !', '+70 ⚡ • TURBO MAX', '#FACC15', 1100);
        }
      }

      if (!this.isSoloAI && now - this.lastNetSendMs > 50) {
        this.lastNetSendMs = now;
        this._sendNet({
          t: 'MPOS',
          side: this.mySide,
          mt: m.typeId,
          p: [Number(m.pos.x.toFixed(1)), Number(m.pos.y.toFixed(1)), Number(m.pos.z.toFixed(1))],
          f: [Number(m.forward.x.toFixed(3)), Number(m.forward.y.toFixed(3)), Number(m.forward.z.toFixed(3))]
        });
      }

      const hitObs = this._checkSolidObstacleHit(m.pos);
      if (hitObs) {
        this._crashOnObstacle(m.pos.clone(), hitObs);
        return;
      }

      const enBase = this.bases[this.enemySide];
      if (enBase.shieldTimer > 0 && m.pos.distanceTo(enBase.center) <= 43) {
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

      if (m.pos.y <= 1.2) {
        this._detonateMyMissile(new THREE.Vector3(m.pos.x, 1.2, m.pos.z), -1, false);
      }
    }

    _crashOnObstacle(pos, obstacleName) {
      const m = this.myMissile;
      if (!m || !m.active) return;
      m.active = false;
      m.respawnTimer = 1.4;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(pos, 11, 0xf97316, false);
      this._spawnVoxelDebris(pos, 16, false);
      if (this.audio) this.audio.playExplosion(0.85);
      this.shakeTime = 0.42; this.shakeMag = 1.8;
      this.impactCam = { center: pos.clone(), timer: 1.3, angle: Math.random() * 6.28 };
      this._showCallout(`💥 CRASH : ${obstacleName.toUpperCase()} !`, 'Relance rapide…', '#FF4655', 1300);
    }

    _detonateMyMissile(impactPos, directBldgIdx, hitShield = false) {
      const m = this.myMissile;
      if (!m || !m.active) return;
      const spec = m.spec;
      m.active = false;
      m.respawnTimer = 1.75;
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
          const rawDmg = i === directBldgIdx ? spec.directDmg : Math.round(spec.splashDmg * Math.max(0.28, 1 - dist / (spec.splashR + 2)));
          const dmg = Math.max(12, Math.round(rawDmg * shieldMult));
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
        this.energy = Math.min(999, this.energy + 80 + destroyedNow.length * 90);
      }

      const isNuke = spec.id === 'nuke';
      this._spawnExplosion(impactPos, isNuke ? 34 : hitBase ? 19 : 11, isNuke ? 0xfacc15 : hitShield ? 0x00f5d4 : 0xf97316, isNuke);
      this._spawnVoxelDebris(impactPos, isNuke ? 34 : hitBase ? 24 : 12, isNuke || hitBase);
      if (this.audio) this.audio.playExplosion(isNuke ? 1.8 : hitBase ? 1.15 : 0.7);
      this.shakeTime = isNuke ? 0.9 : 0.55;
      this.shakeMag = isNuke ? 3.2 : 1.9;
      this.impactCam = { center: impactPos.clone(), timer: isNuke ? 2.2 : 1.65, angle: Math.random() * 6.28 };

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
        this._showCallout('🛡️ BLOQUÉ PAR LE BOUCLIER !', 'Dégâts réduits de 75%', '#00F5D4', 1500);
      } else if (destroyedNow.length > 0) {
        this._showCallout(`${isNuke ? '☢️' : '💥'} ${destroyedNow.join(' & ').toUpperCase()} DÉTRUIT !`, `+${80 + destroyedNow.length * 90} ⚡`, '#CCFF00', 1800);
      } else if (hitBase) {
        this._showCallout('🔥 BASE ENNEMIE TOUCHÉE !', '+80 ⚡ ÉNERGIE', '#FFB800', 1350);
      } else {
        this._showCallout('💥 IMPACT AU SOL', 'Visez les cibles rouges !', '#E2E8F0', 1150);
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
        const desired = tgtPos.clone().sub(wh.pos).normalize().multiplyScalar(92);
        wh.vel.lerp(desired, Math.min(1, dt * 6));
        wh.pos.addScaledVector(wh.vel, dt);
        wh.mesh.position.copy(wh.pos);
        wh.mesh.lookAt(wh.pos.clone().add(wh.vel));
        if (Math.random() < 0.45) this._spawnFireCube(wh.pos, wh.vel.clone().normalize(), 0.55, false);

        if (wh.life <= 0 || wh.pos.distanceTo(tgtPos) <= 8.5 || wh.pos.y <= 1.2) {
          this.scene.remove(wh.mesh);
          this.mirvWarheads.splice(i, 1);
          this._spawnExplosion(wh.pos.clone(), 15, 0xfacc15, false);
          this._spawnVoxelDebris(wh.pos.clone(), 16, true);
          if (this.audio) this.audio.playExplosion(0.95);
          if (wh.ownerMine && b && !b.destroyed) {
            const mult = base.shieldTimer > 0 ? 0.25 : 1.0;
            b.hp = Math.max(0, b.hp - Math.round(125 * mult));
            const damaged = [{ idx: wh.bldgIdx, hp: b.hp }];
            if (b.hp <= 0) {
              this._markBuildingDestroyed(wh.targetSide, wh.bldgIdx);
              this.energy = Math.min(999, this.energy + 90);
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
      m.respawnTimer = 1.0;
      this.myMissileMesh.visible = false;
      this._spawnExplosion(m.pos.clone(), 9, 0xf97316, false);
      if (this.audio) this.audio.playExplosion(0.5);
      this._showCallout('🔄 RELANCE', reason || 'Nouveau missile…', '#7DD3FC', 1000);
    }

    _tickEnemyAIMissile(dt) {
      const em = this.enemyMissile;
      if (!em) return;
      if (!em.active) {
        em.respawnTimer -= dt;
        if (em.respawnTimer <= 0 && !this.matchEnded) this._spawnEnemyMissile();
        return;
      }

      const enBase = this.bases[this.enemySide];
      if (this.myMissile?.active && enBase.shieldTimer <= 0 && this.enemyEnergy >= 200 && this.myMissile.pos.distanceTo(enBase.center) < 62) {
        this.enemyEnergy -= 180;
        enBase.shieldTimer = 5.5;
        enBase.shieldDome.visible = true;
        this._showCallout('🛡️ BOUCLIER ENNEMI !', 'Dôme activé sur la base adverse', '#FF4655', 1300);
      }

      const myBase = this.bases[this.mySide];
      const tgtBldg = myBase.buildings[em.targetBldgIdx] || myBase.buildings[0];
      const tgtPos = tgtBldg.destroyed ? myBase.center : tgtBldg.worldPos;
      const distToBase = em.pos.distanceTo(myBase.center);

      const aimPt = distToBase < 95 ? tgtPos.clone() : new THREE.Vector3(em.laneX, em.laneY, tgtPos.z);
      const toAim = aimPt.sub(em.pos).normalize();
      em.forward.lerp(toAim, Math.min(1, dt * 2.6)).normalize();
      em.pos.addScaledVector(em.forward, em.speed * dt);
      if (em.pos.y < 6 && distToBase > 45) em.pos.y = 6;

      this.enemyMissileMesh.position.copy(em.pos);
      this.enemyMissileMesh.lookAt(em.pos.clone().add(em.forward));
      this._enFireAccum += dt;
      if (this._enFireAccum >= 0.04) {
        this._enFireAccum = 0;
        this._spawnFireCube(em.pos, em.forward, 0.9, false);
      }

      const warnEl = this.container.querySelector('#msl-warning');
      if (warnEl) warnEl.classList.toggle('hidden', distToBase > 140);

      if (em.pos.distanceTo(tgtPos) <= 9.5 || (distToBase < 38 && em.pos.y <= 3)) {
        em.active = false;
        em.respawnTimer = 4.0;
        this.enemyMissileMesh.visible = false;
        if (warnEl) warnEl.classList.add('hidden');

        const shielded = myBase.shieldTimer > 0;
        const mult = shielded ? 0.25 : 1.0;
        let hitName = null;
        if (!tgtBldg.destroyed && Math.random() < 0.78) {
          const rawD = em.typeId === 'nuke' ? 160 : 105;
          tgtBldg.hp = Math.max(0, tgtBldg.hp - Math.round(rawD * mult));
          if (tgtBldg.hp <= 0) {
            this._markBuildingDestroyed(this.mySide, em.targetBldgIdx);
            hitName = tgtBldg.name;
          }
        }
        this._spawnExplosion(em.pos.clone(), em.typeId === 'nuke' ? 28 : 17, shielded ? 0x00f5d4 : 0xf97316, em.typeId === 'nuke');
        this._spawnVoxelDebris(em.pos.clone(), 18, true);
        if (shielded) {
          if (this.audio) this.audio.playShield();
          this._showCallout('🛡️ FRAPPE BLOQUÉE !', 'Ton Bouclier Dôme a tenu !', '#00F5D4', 1600);
        } else if (hitName) {
          if (this.audio) this.audio.playExplosion(1.1);
          this._showCallout(`⚠️ ${hitName.toUpperCase()} DÉTRUIT !`, 'L\'ennemi a touché ta base !', '#FF4655', 1800);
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
        this._spawnFireCube(em.pos, em.forward, 0.9, false);
      }
      const warnEl = this.container.querySelector('#msl-warning');
      if (warnEl) warnEl.classList.toggle('hidden', em.pos.distanceTo(this.bases[this.mySide].center) > 140);
    }

    _checkMidAirInterception() {
      if (!this.myMissile?.active || !this.enemyMissile?.active) return;
      if (this.myMissile.pos.distanceTo(this.enemyMissile.pos) < 8.5) {
        const mid = this.myMissile.pos.clone().lerp(this.enemyMissile.pos, 0.5);
        this.myMissile.active = false; this.myMissile.respawnTimer = 1.4; this.myMissileMesh.visible = false;
        this.enemyMissile.active = false; this.enemyMissile.respawnTimer = 2.8; this.enemyMissileMesh.visible = false;
        this.energy = Math.min(999, this.energy + 150);
        this._spawnExplosion(mid, 18, 0xfacc15, false);
        this._spawnVoxelDebris(mid, 20, true);
        if (this.audio) this.audio.playExplosion(1.25);
        this._showCallout('💥 INTERCEPTION EN VOL !', '+150 ⚡ ÉNERGIE', '#FACC15', 1700);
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
        new THREE.SphereGeometry(1.0, 16, 12),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.96 })
      );
      core.position.copy(pos);
      this.scene.add(core);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.8, 2.0, 28),
        new THREE.MeshBasicMaterial({ color: isNuke ? 0xffffff : 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
      );
      ring.position.set(pos.x, Math.max(1.2, pos.y), pos.z);
      ring.rotation.x = -Math.PI / 2;
      this.scene.add(ring);

      let stem = null;
      if (isNuke) {
        stem = new THREE.Mesh(
          new THREE.CylinderGeometry(2.5, 5.2, 26, 12),
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
        );
        stem.position.set(pos.x, pos.y + 13, pos.z);
        this.scene.add(stem);
      }
      this.explosions.push({ core, ring, stem, age: 0, dur: isNuke ? 2.0 : 1.05, maxR });
    }

    _tickParticlesAndExplosions(dt) {
      // Voxel fire exhaust trail cubes
      for (let i = this.fireParticles.length - 1; i >= 0; i--) {
        const fp = this.fireParticles[i];
        fp.age += dt;
        const p = fp.age / fp.dur;
        fp.mesh.position.addScaledVector(fp.vel, dt);
        fp.mesh.scale.setScalar(fp.initScale * (1 + p * 0.9));
        fp.mesh.material.opacity = Math.max(0, (1 - p) * 0.9);
        if (p >= 1) {
          this.scene.remove(fp.mesh);
          this.fireParticles.splice(i, 1);
        }
      }
      // Flying 3D debris chunks with gravity
      for (let i = this.debrisChunks.length - 1; i >= 0; i--) {
        const dc = this.debrisChunks[i];
        dc.age += dt;
        dc.vel.y -= 48 * dt;
        dc.mesh.position.addScaledVector(dc.vel, dt);
        if (dc.mesh.position.y < 0.8) { dc.mesh.position.y = 0.8; dc.vel.y *= -0.35; }
        dc.mesh.rotation.x += dt * 5;
        dc.mesh.rotation.y += dt * 4;
        if (dc.age >= dc.dur) {
          this.scene.remove(dc.mesh);
          this.debrisChunks.splice(i, 1);
        }
      }
      // Explosion fireballs
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = Math.min(1, ex.age / ex.dur);
        const ease = 1 - Math.pow(1 - p, 3);
        ex.core.scale.setScalar(1 + ease * ex.maxR);
        ex.core.material.opacity = Math.max(0, (1 - p) * 0.92);
        ex.ring.scale.setScalar(1 + ease * ex.maxR * 1.4);
        ex.ring.material.opacity = Math.max(0, (1 - p) * 0.85);
        if (ex.stem) {
          ex.stem.scale.set(1 + ease * 1.3, 1 + ease * 1.4, 1 + ease * 1.3);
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

    _updateCamera(dt) {
      if (this.impactCam && this.impactCam.timer > 0) {
        this.impactCam.timer -= dt;
        this.impactCam.angle += dt * 1.1;
        this.camera.position.set(
          this.impactCam.center.x + Math.cos(this.impactCam.angle) * 40,
          Math.max(18, this.impactCam.center.y + 22),
          this.impactCam.center.z + Math.sin(this.impactCam.angle) * 40
        );
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(this.impactCam.center);
        return;
      }

      const m = this.myMissile;
      if (!m || !m.active) return;

      if (this.camMode === 'nose') {
        const nosePos = m.pos.clone().addScaledVector(m.forward, 4.5);
        this.camera.position.copy(nosePos);
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(nosePos.clone().addScaledVector(m.forward, 45));
        this.camera.fov += ((m.speed > 74 ? 84 : 70) - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
        return;
      }

      // Close, punchy chase camera right behind the chunky missile (exact feel of the Short!)
      const backDist = m.speed > 74 ? 22 : 16.5;
      const desiredCam = m.pos.clone().addScaledVector(m.forward, -backDist);
      desiredCam.y = Math.max(3.2, desiredCam.y + 5.6);
      this.camPosSmooth.lerp(desiredCam, Math.min(1, dt * 11));

      const camFinal = this.camPosSmooth.clone();
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        camFinal.x += (Math.random() - 0.5) * this.shakeMag;
        camFinal.y += (Math.random() - 0.5) * this.shakeMag;
      }

      this.camera.position.copy(camFinal);
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(m.pos.clone().addScaledVector(m.forward, 32));

      const targetFov = m.speed > 74 ? 84 : 68;
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
      }
    }

    _updateHUD() {
      this._syncArsenalUI();
      const m = this.myMissile;
      if (!m) return;
      const enBase = this.bases[this.enemySide];
      const distM = Math.round(m.pos.distanceTo(enBase.center));

      const distEl = this.container.querySelector('#msl-dist-km');
      if (distEl) distEl.textContent = `${distM} m`;
      const spEl = this.container.querySelector('#msl-speed-val');
      if (spEl) spEl.textContent = `MACH ${(m.speed / 24).toFixed(1)}`;
      const bFill = this.container.querySelector('#msl-boost-fill');
      if (bFill) bFill.style.width = `${Math.round(m.boostFuel)}%`;

      const marker = this.container.querySelector('#msl-target-marker');
      const tmLbl = this.container.querySelector('#msl-tm-label');
      if (marker && this.camera) {
        const proj = enBase.center.clone().add(new THREE.Vector3(0, 16, 0)).project(this.camera);
        const W = window.innerWidth, H = window.innerHeight;
        let sx = (proj.x * 0.5 + 0.5) * W;
        let sy = (-proj.y * 0.5 + 0.5) * H;
        if (proj.z >= 1) { sx = W - sx; sy = H - 85; }
        sx = Math.max(48, Math.min(W - 48, sx));
        sy = Math.max(96, Math.min(H - 115, sy));
        marker.style.transform = `translate(${sx}px, ${sy}px)`;
        marker.classList.toggle('is-close', distM < 130);
        if (tmLbl) tmLbl.textContent = `CIBLE • ${distM} m`;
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
              return `
                <span class="msl-bldg-pip ${b.destroyed ? 'dead' : ''}" title="${b.name} (${b.hp}/${b.maxHp} HP)">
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

    _showCallout(title, sub, colorHex, ms = 1400) {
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
          titleEl.textContent = playerWon ? '🏆 BASE ENNEMIE RASÉE !' : '💥 TA BASE EST DÉTRUITE';
          titleEl.style.color = playerWon ? '#CCFF00' : '#FF4655';
        }
        if (subEl) {
          subEl.textContent = playerWon
            ? `Victoire de ${this.sideNames[this.mySide]} — 5/5 cibles détruites !`
            : `${this.sideNames[this.enemySide]} a détruit ta base en premier.`;
        }
        if (statsEl) {
          statsEl.innerHTML = `
            <div class="msl-es-box"><span>Missiles lancés</span><strong>${this.myLaunches}</strong></div>
            <div class="msl-es-box"><span>Impacts base</span><strong>${this.myHits}</strong></div>
            <div class="msl-es-box"><span>Anneaux Stunt ⚡</span><strong>${this.myRingsHit}</strong></div>
            <div class="msl-es-box"><span>Ta base</span><strong>${myAlive}/5</strong></div>`;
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
        this._showCallout('🛡️ BOUCLIER ENNEMI !', `${this.sideNames[this.enemySide]} protège sa base`, '#00F5D4', 1400);
        return;
      }

      if (payload.t === 'IMP' && Array.isArray(payload.p)) {
        const pos = new THREE.Vector3(payload.p[0], payload.p[1], payload.p[2]);
        if (this.enemyMissile) this.enemyMissile.active = false;
        this.enemyMissileMesh.visible = false;
        this._spawnExplosion(pos, payload.nuke ? 32 : payload.big ? 18 : 10, payload.nuke ? 0xfacc15 : 0xf97316, Boolean(payload.nuke));
        this._spawnVoxelDebris(pos, 18, Boolean(payload.big));
        if (payload.big && this.audio) this.audio.playExplosion(payload.nuke ? 1.8 : 1.1);
        if (Array.isArray(payload.damaged) && payload.targetSide === this.mySide) {
          for (const d of payload.damaged) {
            const b = this.bases[this.mySide].buildings[d.idx];
            if (b) {
              b.hp = d.hp;
              if (b.hp <= 0 && !b.destroyed) {
                this._markBuildingDestroyed(this.mySide, d.idx);
                this._showCallout(`⚠️ ${b.name.toUpperCase()} DÉTRUIT !`, `${this.sideNames[this.enemySide]} a touché ta base !`, '#FF4655', 1900);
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
