// ============================================================================
// TERRA BREAKER 3D v16.0 — LEAGUE OF LEGENDS PARTIE RAPIDE (QUICKPLAY) 3D MOBA
// Full 3-Lane Summoner's Rift (TOP / MID / BOT) + River + Dragon & Baron Bosses,
// 7 Sculpted 3D Champions (ZIGGS, Yasuo, Lux, Jinx, Ahri, Garen, Zed),
// 28 Authentic MOBA Abilities (A/Z/E/R + Ziggs Turret Execute & Mines!),
// 22 Rebuilt Hextech Shop Items, Smart 5v5 AI, Recall, Scoreboard & French TTS!
// ============================================================================
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist2D(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

  const MAP_LIM = 86;
  const BLUE_BASE = { x: -72, z: 72 };
  const RED_BASE = { x: 72, z: -72 };

  // Waypoints from BLUE Base -> RED Base for each of the 3 Classic Lanes!
  const LANE_PATHS = {
    TOP: [
      { x: -72, z: 72 }, { x: -74, z: 32 }, { x: -74, z: -18 },
      { x: -72, z: -72 }, { x: -20, z: -74 }, { x: 32, z: -74 }, { x: 72, z: -72 }
    ],
    MID: [
      { x: -72, z: 72 }, { x: -46, z: 46 }, { x: -22, z: 22 },
      { x: 0, z: 0 }, { x: 22, z: -22 }, { x: 46, z: -46 }, { x: 72, z: -72 }
    ],
    BOT: [
      { x: -72, z: 72 }, { x: -20, z: 74 }, { x: 32, z: 74 },
      { x: 72, z: 72 }, { x: 74, z: 18 }, { x: 74, z: -32 }, { x: 72, z: -72 }
    ]
  };

  class LolEngine {
    constructor(containerEl, soundManager) {
      this.container = containerEl;
      this.sound = soundManager;
      this.sfx = global.TBValoAudio ? new global.TBValoAudio.ValoAudio(soundManager) : null;
      this.voice = (global.TBValoAudio && global.TBValoAudio.ValoVoice) ? new global.TBValoAudio.ValoVoice(soundManager) : null;

      this.running = false;
      this._rafId = null;
      this._lastTime = 0;

      this.scene = null;
      this.camera = null;
      this.renderer = null;
      this._raycaster = null;
      this._groundPlane = null;
      this._projVec = null;

      this.myId = 'local';
      this.mySide = 'BLUE';
      this.myLane = 'MID';
      this.teamSize = 5;
      this.phase = 'CHAMP_SELECT'; // CHAMP_SELECT | LIVE | MATCH_END
      this.matchTime = 0;
      this.waveTimer = 4.0;
      this.blueKills = 0;
      this.redKills = 0;
      this.blueDragons = 0;
      this.redDragons = 0;
      this.blueBaronTimer = 0;
      this.redBaronTimer = 0;
      this.firstBloodDone = false;

      this.champions = new Map();
      this.minions = [];
      this.turrets = [];
      this.inhibitors = [];
      this.nexuses = {};
      this.bosses = [];
      this.bushes = [];
      this.projectiles = [];
      this.delayedAoEs = [];
      this.mines = [];
      this.vfx = [];
      this.floatTexts = [];
      this.waterTex = null;
      this.aimRing = null;

      this.keys = new Set();
      this.mouseNdc = { x: 0, y: 0 };
      this.cursorWorld = { x: 0, z: 0 };
      this.camZoom = 26;
      this.camLock = true;
      this.shopOpen = false;
      this.shopCat = 'Tous';
      this.tabOpen = false;
      this._hudAccum = 0;
      this._bannerTimeout = null;
      this._lastMatchResult = null;
      this.onQuit = null;
      this.onMatchEnd = null;
    }

    start({ players = [], myId = 'local', teamSize = 5, onQuit = null, onMatchEnd = null } = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined' || !global.TBLolData) return;

      this.running = true;
      this.myId = myId;
      this.teamSize = clamp(parseInt(teamSize, 10) || 5, 1, 5);
      this.onQuit = onQuit;
      this.onMatchEnd = onMatchEnd;
      this.mySide = 'BLUE';
      this.myLane = 'MID';
      this.phase = 'CHAMP_SELECT';
      this.matchTime = 0;
      this.waveTimer = 3.5;
      this.blueKills = 0;
      this.redKills = 0;
      this.blueDragons = 0;
      this.redDragons = 0;
      this.blueBaronTimer = 0;
      this.redBaronTimer = 0;
      this.firstBloodDone = false;
      this.shopOpen = false;
      this.shopCat = 'Tous';
      this.tabOpen = false;
      this.camLock = true;

      // Guarantee container is interactive (never blocked by .screen-layer pointer-events:none!)
      this.container.style.pointerEvents = 'auto';

      this._mountDOM();
      this._initThree();
      this._buildSummonersRift();
      this._setupTeams(players);
      this._bindInputs();
      this._showChampSelect();

      this._lastTime = performance.now();
      this._tick();
    }

    stop() {
      this.running = false;
      if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
      clearTimeout(this._bannerTimeout);
      if (this.voice) this.voice.stop();
      this._unbindInputs();
      if (this.scene) {
        this.scene.traverse((o) => {
          if (o.geometry && o.geometry.dispose) o.geometry.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m && m.dispose && m.dispose());
            else if (o.material.dispose) o.material.dispose();
          }
        });
      }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      if (this.container) this.container.innerHTML = '';
      this.champions.clear();
      this.minions = [];
      this.turrets = [];
      this.inhibitors = [];
      this.nexuses = {};
      this.bosses = [];
      this.bushes = [];
      this.projectiles = [];
      this.delayedAoEs = [];
      this.mines = [];
      this.vfx = [];
      this.floatTexts = [];
      this.waterTex = null;
      this.aimRing = null;
      this.keys.clear();
    }

    // ========================================================================
    // HEX-TECH QUICKPLAY LEAGUE OF LEGENDS DOM & HUD
    // ========================================================================
    _mountDOM() {
      this.container.innerHTML = `
        <div id="lol-canvas-wrap" class="lol-canvas-wrap"></div>
        <div id="lol-hp-layer" class="lol-hp-layer"></div>
        <div id="lol-dmg-layer" class="lol-dmg-layer"></div>
        <div id="lol-stealth-pill" class="lol-stealth-pill hidden">🌿 BUISSON (FURTIF)</div>

        <!-- Top Tactical Quickplay Scoreboard -->
        <header id="lol-top-hud" class="lol-top-hud hidden">
          <div class="lol-score-pill">
            <span class="lol-sc-blue" id="lol-blue-kills">0</span>
            <span class="lol-sc-sep">VS</span>
            <span class="lol-sc-red" id="lol-red-kills">0</span>
          </div>
          <div class="lol-stat-pill" id="lol-obj-pill">🐉 0 • 🏰 7/7</div>
          <div class="lol-stat-pill" id="lol-kda-pill">0 / 0 • 0 CS</div>
          <div class="lol-stat-pill" id="lol-clock-pill">00:00</div>
          <button type="button" id="btn-lol-quit" class="nav-pill danger">← Salon</button>
        </header>

        <!-- Center Event Announcer -->
        <div id="lol-banner" class="lol-banner hidden">
          <div id="lol-banner-sub" class="lol-banner-sub">FAILLE DE L'INVOCATEUR</div>
          <div id="lol-banner-main" class="lol-banner-main">BIENVENUE</div>
        </div>

        <!-- Recall Channel Progress Bar -->
        <div id="lol-recall-bar" class="lol-recall-bar hidden">
          <div class="lol-rb-lbl">🔵 RAPPEL VERS LA FONTAINE…</div>
          <div class="lol-rb-tr"><div id="lol-recall-fill" class="lol-rb-fl"></div></div>
        </div>

        <!-- Bottom-Center Hextech Ability, Stats & Inventory Bar -->
        <footer id="lol-bottom-hud" class="lol-bottom-hud hidden">
          <div class="lol-champ-card">
            <div class="lol-champ-ico" id="lol-hud-ico">💣</div>
            <div class="lol-lv-badge" id="lol-hud-lv">1</div>
          </div>

          <div class="lol-stats-mini" id="lol-stats-mini">
            <span>⚔️ <strong id="lol-st-ad">55</strong></span>
            <span>✨ <strong id="lol-st-ap">0</strong></span>
            <span>🛡️ <strong id="lol-st-ar">22</strong></span>
            <span>👟 <strong id="lol-st-ms">315</strong></span>
          </div>

          <div class="lol-center-panel">
            <div class="lol-skills-row" id="lol-skills-row"></div>
            <div class="lol-bars-wrap">
              <div class="lol-bar hp"><div id="lol-hp-fill" class="lol-bar-fill"></div><span id="lol-hp-txt">575 / 575</span></div>
              <div class="lol-bar mana"><div id="lol-mp-fill" class="lol-bar-fill"></div><span id="lol-mp-txt">480 / 480</span></div>
              <div class="lol-bar xp"><div id="lol-xp-fill" class="lol-bar-fill"></div></div>
            </div>
          </div>

          <div class="lol-items-panel">
            <div class="lol-items-grid" id="lol-items-grid"></div>
            <div class="lol-gold-row">
              <span class="lol-gold-val">🪙 <strong id="lol-gold-val">500</strong></span>
              <button type="button" id="btn-lol-shop" class="lol-shop-btn">Boutique [P]</button>
            </div>
          </div>
        </footer>

        <!-- Bottom-Right Live 3-Lane Summoner's Rift Minimap -->
        <div id="lol-minimap-box" class="lol-minimap-box hidden">
          <canvas id="lol-minimap" width="176" height="176"></canvas>
          <div class="lol-minimap-hint">Clic D/G: Bouger/Attaquer • A/Z/E/R: Sorts • D: Flash • F: Soin • 1: Potion • B: Rappel • TAB: Scores</div>
        </div>

        <!-- TAB Scoreboard Overlay -->
        <div id="lol-tab-board" class="valo-tab-board hidden"></div>

        <!-- Champion & Lane Select Overlay (PARTIE RAPIDE — 100% Clickable!) -->
        <div id="lol-champ-overlay" class="lol-cs-screen">
          <div class="lol-cs-card">
            <div class="lol-cs-head">
              <div>
                <div class="lol-cs-kicker">LEAGUE OF LEGENDS 3D • PARTIE RAPIDE (3 VOIES + DRAGON + BARON)</div>
                <h2 class="lol-cs-title">CHOISISSEZ VOTRE CHAMPION &amp; VOTRE VOIE</h2>
              </div>
              <button type="button" id="btn-lol-abort" class="nav-pill danger">← Salon</button>
            </div>

            <div class="lol-lane-bar" id="lol-lane-bar">
              <span class="lol-lane-lbl">VOTRE VOIE :</span>
              <button type="button" class="lol-lane-btn" data-lane="TOP">🛡️ TOP</button>
              <button type="button" class="lol-lane-btn active" data-lane="MID">⚡ MID</button>
              <button type="button" class="lol-lane-btn" data-lane="BOT">🎯 BOT</button>
            </div>

            <div class="lol-cs-body">
              <div id="lol-cs-grid" class="lol-cs-grid"></div>
              <div id="lol-cs-preview" class="lol-cs-preview">
                <div class="lol-cs-empty">Cliquez sur un Champion (ex. <strong>💣 ZIGGS</strong>) pour écouter sa voix française et voir ses 4 compétences !</div>
              </div>
            </div>

            <div class="lol-cs-footer">
              <div id="lol-cs-quote" class="lol-cs-quote">Cliquez sur un Champion ci-dessus pour lancer sa sélection…</div>
              <button type="button" id="btn-lol-lock" class="lol-lock-btn" disabled>CHOISISSEZ UN CHAMPION</button>
            </div>
          </div>
        </div>

        <!-- Complete Rebuilt Hextech Item Shop Modal [P] -->
        <div id="lol-shop-overlay" class="valo-modal-overlay hidden">
          <div class="lol-shop-card">
            <div class="lol-cs-head" style="margin-bottom:10px">
              <div>
                <div class="lol-cs-kicker">BOUTIQUE HEXTECH [P] • 22 OBJETS REFAITS</div>
                <h3 class="lol-cs-title">ARSENAL DE LA FAILLE</h3>
              </div>
              <div class="lol-shop-gold">🪙 <span id="lol-shop-gold-val">500</span></div>
              <button type="button" id="btn-lol-close-shop" class="nav-pill">Fermer [P]</button>
            </div>
            <div id="lol-shop-cats" class="lol-shop-cats"></div>
            <div id="lol-shop-grid" class="lol-shop-grid"></div>
          </div>
        </div>

        <!-- Match End Modal -->
        <div id="lol-end-overlay" class="valo-modal-overlay hidden">
          <div class="valo-end-card">
            <div class="valo-modal-kicker">LEAGUE OF LEGENDS • PARTIE RAPIDE TERMINÉE</div>
            <h2 id="lol-end-title" class="valo-end-title win">VICTOIRE</h2>
            <div id="lol-end-score" class="valo-end-score">NEXUS ENNEMI DÉTRUIT</div>
            <div id="lol-end-table" class="valo-end-table"></div>
            <div class="valo-agent-footer" style="margin-top:18px">
              <button type="button" id="btn-lol-end-lobby" class="btn-lime" style="flex:1">Retourner au salon</button>
            </div>
          </div>
        </div>
      `;

      document.getElementById('btn-lol-abort')?.addEventListener('click', () => this.onQuit && this.onQuit());
      document.getElementById('btn-lol-quit')?.addEventListener('click', () => this.onQuit && this.onQuit());
      document.getElementById('btn-lol-shop')?.addEventListener('click', () => this._toggleShop(!this.shopOpen));
      document.getElementById('btn-lol-close-shop')?.addEventListener('click', () => this._toggleShop(false));
      document.getElementById('btn-lol-end-lobby')?.addEventListener('click', () => {
        if (this.onMatchEnd && this._lastMatchResult) this.onMatchEnd(this._lastMatchResult, false);
        else if (this.onQuit) this.onQuit();
      });
    }

    // ========================================================================
    // THREE.JS ISOMETRIC SUMMONER'S RIFT (3 LANES + RIVER + DRAGON + BARON!)
    // ========================================================================
    _initThree() {
      const wrap = document.getElementById('lol-canvas-wrap');
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0b1924);
      this.scene.fog = new THREE.FogExp2(0x0b1924, 0.0052);

      this.camera = new THREE.PerspectiveCamera(45, w / h, 0.5, 280);
      this.camera.position.set(BLUE_BASE.x, 26, BLUE_BASE.z + 20);
      this.camera.lookAt(BLUE_BASE.x, 0, BLUE_BASE.z);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      wrap.appendChild(this.renderer.domElement);

      this._raycaster = new THREE.Raycaster();
      this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this._projVec = new THREE.Vector3();

      this.scene.add(new THREE.HemisphereLight(0xcce8ff, 0x1c3a27, 1.0));
      const sun = new THREE.DirectionalLight(0xfff4d4, 1.38);
      sun.position.set(45, 75, 35);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      this.scene.add(sun);

      this._onResize = () => {
        if (!this.renderer || !this.camera) return;
        const nw = wrap.clientWidth || window.innerWidth;
        const nh = wrap.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);
    }

    _buildSummonersRift() {
      const tex = global.TBLolModels3D ? global.TBLolModels3D.createRiftTextures() : {};
      this.waterTex = tex.waterTex || null;

      // Lush Painterly Summoner's Rift Forest Floor (200 x 200)
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(200, 200),
        new THREE.MeshStandardMaterial({ color: tex.grassTex ? 0xffffff : 0x1d4a31, map: tex.grassTex || null, roughness: 0.9 })
      );
      grass.rotation.x = -Math.PI / 2;
      grass.receiveShadow = true;
      this.scene.add(grass);

      const stoneMat = new THREE.MeshStandardMaterial({ color: tex.laneTex ? 0xffffff : 0x565f6b, map: tex.laneTex || null, roughness: 0.8 });
      const addRoad = (w, l, x, z, rotY = 0) => {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), stoneMat);
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = rotY;
        m.position.set(x, 0.04, z);
        m.receiveShadow = true;
        this.scene.add(m);
      };

      // 3 CLASSIC SUMMONER'S RIFT LANES (TOP, MID, BOT) + BASES!
      addRoad(14, 152, -74, 0, 0);          // TOP West vertical
      addRoad(152, 14, 0, -74, 0);          // TOP North horizontal
      addRoad(152, 14, 0, 74, 0);           // BOT South horizontal
      addRoad(14, 152, 74, 0, 0);           // BOT East vertical
      addRoad(14, 212, 0, 0, Math.PI / 4);  // MID Diagonal SW -> NE!

      // Diagonal Shimmering Animated River (NW -> SE)
      const river = new THREE.Mesh(
        new THREE.PlaneGeometry(13, 198),
        new THREE.MeshStandardMaterial({
          color: tex.waterTex ? 0xe0f2fe : 0x0ea5e9,
          map: tex.waterTex || null,
          emissive: 0x0369a1, emissiveIntensity: 0.38, roughness: 0.18, metalness: 0.35
        })
      );
      river.rotation.x = -Math.PI / 2;
      river.rotation.z = -Math.PI / 4;
      river.position.set(0, 0.025, 0);
      this.scene.add(river);

      // Decorative Two-Tier Fantasy Pine Trees in the 4 Jungle Quadrants
      const treeCoords = [
        [-45, 18], [-36, 12], [-50, 5], [-44, -22], [-35, -45], [-16, -48],
        [45, -18], [36, -12], [50, -5], [44, 22], [35, 45], [16, 48],
        [-14, 46], [-48, -42], [14, -46], [48, 42], [-54, 34], [54, -34]
      ];
      for (const [tx, tz] of treeCoords) {
        const tree = global.TBLolModels3D.buildFantasyTree();
        tree.position.set(tx, 0, tz);
        tree.rotation.y = (tx + tz) * 0.3;
        this.scene.add(tree);
      }

      // 10 Tactical Stealth Bushes along River & Lane Bends!
      this.bushes = [];
      const bushCoords = [
        [-14, 14], [14, -14], [-34, 4], [34, -4], [-58, -14],
        [58, 14], [-14, -58], [14, 58], [-64, 18], [64, -18]
      ];
      for (const [bx, bz] of bushCoords) {
        const bm = global.TBLolModels3D.buildBushMesh();
        bm.position.set(bx, 0, bz);
        this.scene.add(bm);
        this.bushes.push({ x: bx, z: bz, r: 3.4, mesh: bm });
      }

      // Ground Aiming / Cursor Reticle Ring
      this.aimRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.65, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      this.aimRing.rotation.x = -Math.PI / 2;
      this.aimRing.position.set(0, 0.14, 0);
      this.scene.add(this.aimRing);

      // Blue Base Platform (-72, +72) & Red Base Platform (+72, -72) + Fountains & Sculpted Nexus!
      this.nexuses = {};
      for (const side of ['BLUE', 'RED']) {
        const b = side === 'BLUE' ? BLUE_BASE : RED_BASE;
        const hex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
        const basePad = new THREE.Mesh(
          new THREE.CircleGeometry(22, 32),
          new THREE.MeshStandardMaterial({ color: tex.baseTex ? 0xffffff : 0x263244, map: tex.baseTex || null, roughness: 0.7 })
        );
        basePad.rotation.x = -Math.PI / 2;
        basePad.position.set(b.x, 0.05, b.z);
        this.scene.add(basePad);

        // Fountain Heal Pad at outer corner
        const fX = side === 'BLUE' ? -80 : 80;
        const fZ = side === 'BLUE' ? 80 : -80;
        const fPad = new THREE.Mesh(
          new THREE.CircleGeometry(7.2, 24),
          new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.30, side: THREE.DoubleSide })
        );
        fPad.rotation.x = -Math.PI / 2;
        fPad.position.set(fX, 0.08, fZ);
        this.scene.add(fPad);

        // Sculpted Crystal Nexus
        const nX = side === 'BLUE' ? -68 : 68;
        const nZ = side === 'BLUE' ? 68 : -68;
        const g = global.TBLolModels3D.buildNexusMesh(side);
        g.position.set(nX, 0, nZ);
        this.scene.add(g);

        this.nexuses[side] = {
          id: 'nexus_' + side, side, x: nX, z: nZ,
          fountainX: fX, fountainZ: fZ,
          hp: 2600, maxHp: 2600, alive: true, radius: 4.0,
          mesh: g, crystal: g.userData.crystal, ring: g.userData.ring, ring2: g.userData.ring2
        };
      }

      // 6 CLASSIC INHIBITORS (TOP / MID / BOT per team — respawn after 120s, spawn super-minions when destroyed!)
      this.inhibitors = [];
      const inhibDefs = [
        { side: 'BLUE', lane: 'TOP', x: -72, z: 46 },
        { side: 'BLUE', lane: 'MID', x: -54, z: 54 },
        { side: 'BLUE', lane: 'BOT', x: -46, z: 72 },
        { side: 'RED', lane: 'TOP', x: 46, z: -72 },
        { side: 'RED', lane: 'MID', x: 54, z: -54 },
        { side: 'RED', lane: 'BOT', x: 72, z: -46 }
      ];
      for (const inh of inhibDefs) {
        const g = global.TBLolModels3D.buildInhibitorMesh(inh.side);
        g.position.set(inh.x, 0, inh.z);
        this.scene.add(g);
        this.inhibitors.push({
          id: `inhib_${inh.side}_${inh.lane}`,
          isInhib: true, side: inh.side, lane: inh.lane,
          x: inh.x, z: inh.z,
          hp: 1800, maxHp: 1800, armor: 20, mr: 20,
          alive: true, respawnTimer: 0, respawnSec: 120, radius: 2.3,
          mesh: g, dome: g.userData.dome
        });
      }

      // 14 CLASSIC SUMMONER'S RIFT GOTHIC TURRETS (TOP x2, MID x2, BOT x2 + NEXUS TURRET)
      this.turrets = [];
      const turretList = [
        { side: 'BLUE', lane: 'TOP', x: -74, z: -6 },
        { side: 'BLUE', lane: 'TOP', x: -74, z: 34 },
        { side: 'BLUE', lane: 'MID', x: -24, z: 24 },
        { side: 'BLUE', lane: 'MID', x: -46, z: 46 },
        { side: 'BLUE', lane: 'BOT', x: 6, z: 74 },
        { side: 'BLUE', lane: 'BOT', x: -34, z: 74 },
        { side: 'BLUE', lane: 'BASE', x: -60, z: 60 },
        { side: 'RED', lane: 'TOP', x: -6, z: -74 },
        { side: 'RED', lane: 'TOP', x: 34, z: -74 },
        { side: 'RED', lane: 'MID', x: 24, z: -24 },
        { side: 'RED', lane: 'MID', x: 46, z: -46 },
        { side: 'RED', lane: 'BOT', x: 74, z: 6 },
        { side: 'RED', lane: 'BOT', x: 74, z: -34 },
        { side: 'RED', lane: 'BASE', x: 60, z: -60 }
      ];
      for (let i = 0; i < turretList.length; i++) {
        const td = turretList[i];
        const g = global.TBLolModels3D.buildTurretMesh(td.side);
        g.position.set(td.x, 0, td.z);
        this.scene.add(g);
        this.turrets.push({
          id: `turret_${td.side}_${td.lane}_${i}`,
          isTurret: true, side: td.side, lane: td.lane,
          x: td.x, z: td.z,
          hp: 1500, maxHp: 1500, armor: 35, mr: 35,
          alive: true, radius: 2.2, range: 12.5, atkCd: 0,
          mesh: g, orb: g.userData.orb, ring1: g.userData.ring1, ring2: g.userData.ring2
        });
      }

      // 4 SCULPTED EPIC & JUNGLE BOSSES: DRAGON, BARON NASHOR, BLUE SENTINEL & RED BRAMBLEBACK!
      this.bosses = [];
      const bossDefs = [
        { id: 'dragon', name: '🐉 DRAGON', x: 26, z: 26, hp: 2200, ad: 75, hex: 0xf97316, respawnSec: 95, build: () => global.TBLolModels3D.buildDragonMesh() },
        { id: 'baron', name: '👾 BARON NASHOR', x: -26, z: -26, hp: 3600, ad: 115, hex: 0xa855f7, respawnSec: 120, build: () => global.TBLolModels3D.buildBaronMesh() },
        { id: 'blue_buff', name: '🔵 SENTINELLE BLEUE', x: -32, z: 16, hp: 1350, ad: 48, hex: 0x38bdf8, respawnSec: 75, build: () => global.TBLolModels3D.buildGolemMesh('blue_buff') },
        { id: 'red_buff', name: '🔴 RÔDEUR ROUGE', x: 32, z: -16, hp: 1350, ad: 48, hex: 0xff4655, respawnSec: 75, build: () => global.TBLolModels3D.buildGolemMesh('red_buff') }
      ];
      for (const bd of bossDefs) {
        const pit = new THREE.Mesh(
          new THREE.RingGeometry(4.8, 5.5, 24),
          new THREE.MeshBasicMaterial({ color: bd.hex, side: THREE.DoubleSide, transparent: true, opacity: 0.30 })
        );
        pit.rotation.x = -Math.PI / 2;
        pit.position.set(bd.x, 0.07, bd.z);
        this.scene.add(pit);

        const g = bd.build();
        g.position.set(bd.x, 0, bd.z);
        this.scene.add(g);

        this.bosses.push({
          id: bd.id, name: bd.name, isBoss: true, side: 'NEUTRAL',
          x: bd.x, z: bd.z, hp: bd.hp, maxHp: bd.hp, ad: bd.ad, armor: 28, mr: 28,
          alive: true, respawnTimer: 0, respawnSec: bd.respawnSec, atkCd: 0, mesh: g
        });
      }
    }

    // ========================================================================
    // SCULPTED 3D CHAMPIONS (ZIGGS + 6 ICONIC CHAMPIONS!)
    // ========================================================================
    _setupTeams(players) {
      this.champions.clear();
      const champs = global.TBLolData.CHAMPIONS;
      const myInfo = players.find((p) => p.id === this.myId) || { id: this.myId, name: 'INVOCATEUR' };
      this._createChampion({ id: this.myId, name: myInfo.name || 'INVOCATEUR', side: 'BLUE', lane: 'MID', champId: 'ziggs', isBot: false, idx: 0 });

      const lanes = ['TOP', 'MID', 'BOT', 'BOT', 'TOP'];
      const botNames = ['FAKER', 'CAPS', 'SHOWMAKER', 'CHOVY', 'KERIA', 'HANS SAMA', 'REKKLES', 'GUMYUSI', 'DEFT', 'ZEUS'];
      let nameIdx = 0;
      for (let i = 1; i < this.teamSize; i++) {
        const c = champs[i % champs.length];
        this._createChampion({ id: `bot_b_${i}`, name: botNames[nameIdx++ % botNames.length], side: 'BLUE', lane: lanes[i % lanes.length], champId: c.id, isBot: true, idx: i });
      }
      for (let i = 0; i < this.teamSize; i++) {
        const c = champs[(i + 1) % champs.length];
        this._createChampion({ id: `bot_r_${i}`, name: botNames[nameIdx++ % botNames.length], side: 'RED', lane: lanes[i % lanes.length], champId: c.id, isBot: true, idx: i });
      }
    }

    _createChampion({ id, name, side, lane, champId, isBot, idx }) {
      const def = global.TBLolData.CHAMPIONS.find((c) => c.id === champId) || global.TBLolData.CHAMPIONS[0];
      const base = side === 'BLUE' ? BLUE_BASE : RED_BASE;
      const sx = base.x + (idx - 2) * 2.2;
      const sz = base.z + (idx - 2) * 1.4;
      const ch = {
        id, name, side, lane, champId: def.id, def, isBot,
        x: sx, z: sz, yaw: side === 'BLUE' ? Math.PI * 0.75 : -Math.PI * 0.25,
        moveTarget: null, atkTarget: null,
        level: 1, xp: 0, xpNeed: 110,
        hp: def.stats.hp, maxHp: def.stats.hp,
        mana: def.stats.mana, maxMana: def.stats.mana,
        shield: 0, shieldTimer: 0,
        ad: def.stats.ad, ap: 0, armor: def.stats.armor, mr: def.stats.mr,
        as: def.stats.as, ms: def.stats.ms, range: def.stats.range,
        haste: 0, ls: 0,
        gold: 500, kills: 0, deaths: 0, cs: 0, items: [], potions: 0,
        alive: true, respawnTimer: 0, multiKill: 0, multiTimer: 0,
        stunTimer: 0, slowTimer: 0, slowAmt: 0, hasteTimer: 0, asBuffTimer: 0, asBuffAmt: 0,
        empowerTimer: 0, empowerSk: null,
        blueBuffTimer: 0, redBuffTimer: 0, inBush: false,
        recallTimer: 0,
        atkCd: 0, cds: { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0 },
        wpIdx: 1,
        mesh: null
      };
      this._recalcStats(ch, true);
      ch.mesh = this._buildChampionMesh(ch);
      this.champions.set(id, ch);
      return ch;
    }

    _recalcStats(ch, fullHeal = false) {
      const st = ch.def.stats;
      const lv = ch.level - 1;
      const prevMax = ch.maxHp || st.hp;
      let bonusHp = 0, bonusMana = 0, bonusAd = 0, bonusAp = 0, bonusAr = 0, bonusMr = 0, bonusAs = 0, bonusMs = 0, bonusHaste = 0, bonusLs = 0;
      for (const it of ch.items) {
        if (it.hp) bonusHp += it.hp;
        if (it.mana) bonusMana += it.mana;
        if (it.ad) bonusAd += it.ad;
        if (it.ap) bonusAp += it.ap;
        if (it.armor) bonusAr += it.armor;
        if (it.mr) bonusMr += it.mr;
        if (it.as) bonusAs += it.as;
        if (it.ms) bonusMs += it.ms;
        if (it.haste) bonusHaste += it.haste;
        if (it.ls) bonusLs += it.ls;
      }
      const dragBuff = (ch.side === 'BLUE' ? this.blueDragons : this.redDragons) * 0.12;
      const baronBonus = (ch.side === 'BLUE' ? this.blueBaronTimer : this.redBaronTimer) > 0 ? 35 : 0;
      const redBonus = (ch.redBuffTimer || 0) > 0 ? 25 : 0;
      const blueHaste = (ch.blueBuffTimer || 0) > 0 ? 25 : 0;

      ch.maxHp = Math.round(st.hp + lv * st.hpL + bonusHp);
      ch.maxMana = Math.round(st.mana + lv * st.manaL + bonusMana);
      ch.ad = Math.round((st.ad + lv * st.adL + bonusAd + baronBonus + redBonus) * (1 + dragBuff));
      ch.ap = Math.round((bonusAp + baronBonus + redBonus) * (1 + dragBuff));
      ch.armor = Math.round(st.armor + lv * st.armorL + bonusAr);
      ch.mr = Math.round(st.mr + lv * st.mrL + bonusMr);
      ch.as = st.as * (1 + (lv * st.asL + bonusAs) / 100);
      ch.ms = st.ms + bonusMs + dragBuff * 1.2;
      ch.haste = bonusHaste + blueHaste;
      ch.ls = bonusLs;
      if (fullHeal) {
        ch.hp = ch.maxHp;
        ch.mana = ch.maxMana;
      } else if (ch.maxHp > prevMax) {
        ch.hp = Math.min(ch.maxHp, ch.hp + (ch.maxHp - prevMax));
      }
    }

    _buildChampionMesh(ch) {
      const g = global.TBLolModels3D.buildChampionMesh(ch.def, ch.side);
      g.position.set(ch.x, 0, ch.z);
      this.scene.add(g);
      return g;
    }

    // ========================================================================
    // CHAMPION & LANE SELECT (100% CLICKABLE + WAIT-FOR-CLICK + FRENCH TTS!)
    // ========================================================================
    _showChampSelect() {
      const ov = document.getElementById('lol-champ-overlay');
      const grid = document.getElementById('lol-cs-grid');
      const prev = document.getElementById('lol-cs-preview');
      const quoteEl = document.getElementById('lol-cs-quote');
      const lockBtn = document.getElementById('btn-lol-lock');
      const laneBar = document.getElementById('lol-lane-bar');
      if (!ov || !grid) return;

      let chosen = null;

      laneBar?.querySelectorAll('.lol-lane-btn').forEach((b) => {
        b.addEventListener('click', () => {
          this.myLane = b.dataset.lane || 'MID';
          laneBar.querySelectorAll('.lol-lane-btn').forEach((x) => x.classList.toggle('active', x.dataset.lane === this.myLane));
          if (this.sound) this.sound.playClick();
        });
      });

      grid.innerHTML = global.TBLolData.CHAMPIONS.map((c) => `
        <button type="button" class="lol-cs-tile ${c.id === 'ziggs' ? 'featured' : ''}" data-cid="${c.id}" style="--c-col:${c.color}">
          ${c.id === 'ziggs' ? '<span class="lct-new">NOUVEAU</span>' : ''}
          <span class="lct-ico">${c.icon}</span>
          <span class="lct-name">${c.name}</span>
          <span class="lct-role">${c.roleIcon} ${c.role}</span>
        </button>
      `).join('');

      grid.querySelectorAll('.lol-cs-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          chosen = btn.dataset.cid;
          const c = global.TBLolData.CHAMPIONS.find((x) => x.id === chosen);
          if (!c) return;
          grid.querySelectorAll('.lol-cs-tile').forEach((t) => t.classList.toggle('active', t.dataset.cid === chosen));
          if (quoteEl && c.voice) quoteEl.textContent = `« ${c.voice.selectLine} »`;
          if (lockBtn) {
            lockBtn.disabled = false;
            lockBtn.textContent = `VERROUILLER ${c.name} (${this.myLane})`;
          }
          if (prev) {
            prev.innerHTML = `
              <div class="lcp-head" style="color:${c.color}">${c.roleIcon} ${c.role} • ${c.region}</div>
              <h3 class="lcp-name">${c.icon} ${c.name} <span>— ${c.title}</span></h3>
              <p class="lcp-desc">${esc(c.desc)}</p>
              <div class="lcp-skills">
                ${['q', 'w', 'e', 'r'].map((k) => {
                  const sk = c.skills[k];
                  return `<div class="lcp-sk ${k === 'r' ? 'ult' : ''}">
                    <span class="lcp-key">${sk.key}</span>
                    <span class="lcp-ico">${sk.icon}</span>
                    <div><strong>${esc(sk.name)}</strong><small>${esc(sk.desc)}</small></div>
                  </div>`;
                }).join('')}
              </div>
            `;
          }
          if (this.sfx) this.sfx.playAgentEntrance(c.id === 'ziggs' ? 'raze' : 'jett');
          if (this.voice && c.voice) this.voice.speak(c.voice.selectLine, c.voice);
        });
      });

      if (lockBtn) {
        lockBtn.addEventListener('click', () => {
          if (!chosen) return;
          const c = global.TBLolData.CHAMPIONS.find((x) => x.id === chosen);
          const me = this.champions.get(this.myId);
          if (me && c) {
            if (me.mesh) this.scene.remove(me.mesh);
            me.champId = c.id;
            me.def = c;
            me.lane = this.myLane;
            me.range = c.stats.range;
            this._recalcStats(me, true);
            me.mesh = this._buildChampionMesh(me);
          }
          if (this.sfx) this.sfx.playAgentLock();
          if (this.voice && c && c.voice) this.voice.speak(c.voice.lockLine, c.voice);
          ov.classList.add('hidden');
          document.getElementById('lol-top-hud')?.classList.remove('hidden');
          document.getElementById('lol-bottom-hud')?.classList.remove('hidden');
          document.getElementById('lol-minimap-box')?.classList.remove('hidden');
          this.phase = 'LIVE';
          this._showBanner(`PARTIE RAPIDE • VOIE ${this.myLane}`, 'BIENVENUE DANS LA FAILLE !', 2.6);
          this._renderHUD();
        });
      }
    }

    // ========================================================================
    // INPUTS: RIGHT/LEFT CLICK MOVE & ATTACK + A/Z/E/R + D/F + 1(POTION) + B(RECALL) + P(SHOP) + TAB
    // ========================================================================
    _bindInputs() {
      this._onKeyDown = (e) => {
        if (!this.running || this.phase !== 'LIVE') return;
        this.keys.add(e.code);
        if (e.code === 'Tab') { e.preventDefault(); this.tabOpen = true; this._renderTabBoard(); return; }
        if (e.code === 'KeyP') { e.preventDefault(); this._toggleShop(!this.shopOpen); return; }
        if (e.code === 'Escape' && this.shopOpen) { this._toggleShop(false); return; }
        if (e.code === 'KeyY') { this.camLock = !this.camLock; return; }
        if (this.shopOpen) return;

        const me = this.champions.get(this.myId);
        if (!me || !me.alive) return;

        // AZERTY (A/Z/E/R) & QWERTY (Q/W/E/R) both work via e.code KeyQ / KeyW / KeyE / KeyR!
        if (e.code === 'KeyQ') this._castSkill(me, 'q', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyW') this._castSkill(me, 'w', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyE') this._castSkill(me, 'e', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyR') this._castSkill(me, 'r', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyD') this._castSummoner('d');
        else if (e.code === 'KeyF') this._castSummoner('f');
        else if (e.code === 'Digit1') this._usePotion(me);
        else if (e.code === 'KeyB') {
          if (me.recallTimer <= 0) {
            me.recallTimer = 3.2;
            me.moveTarget = null;
            me.atkTarget = null;
            if (this.sfx) this.sfx.playAbility('tp');
          }
        }
      };

      this._onKeyUp = (e) => {
        this.keys.delete(e.code);
        if (e.code === 'Tab') {
          this.tabOpen = false;
          document.getElementById('lol-tab-board')?.classList.add('hidden');
        }
      };

      this._onMouseMove = (e) => {
        if (!this.renderer || !this.camera) return;
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this._raycaster.setFromCamera(this.mouseNdc, this.camera);
        const hit = new THREE.Vector3();
        if (this._raycaster.ray.intersectPlane(this._groundPlane, hit)) {
          this.cursorWorld.x = clamp(hit.x, -MAP_LIM, MAP_LIM);
          this.cursorWorld.z = clamp(hit.z, -MAP_LIM, MAP_LIM);
        }
      };

      this._onMouseDown = (e) => {
        if (!this.running || this.phase !== 'LIVE' || this.shopOpen) return;
        if (e.target !== this.renderer.domElement) return;
        this._onMouseMove(e);
        const me = this.champions.get(this.myId);
        if (!me || !me.alive) return;

        me.recallTimer = 0; // moving/attacking cancels recall
        const target = this._findEnemyNear(this.cursorWorld.x, this.cursorWorld.z, me.side, 3.0);
        if (target) {
          me.atkTarget = target;
          me.moveTarget = null;
          this._spawnRipple(target.x, target.z, 0xff4655);
        } else {
          me.atkTarget = null;
          me.moveTarget = { x: this.cursorWorld.x, z: this.cursorWorld.z };
          this._spawnRipple(this.cursorWorld.x, this.cursorWorld.z, 0x22c55e);
        }
      };

      this._onContextMenu = (e) => {
        if (this.running && e.target === this.renderer?.domElement) e.preventDefault();
      };

      this._onWheel = (e) => {
        if (!this.running || this.phase !== 'LIVE') return;
        this.camZoom = clamp(this.camZoom + Math.sign(e.deltaY) * 2.0, 16, 40);
      };

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('mousedown', this._onMouseDown);
      window.addEventListener('contextmenu', this._onContextMenu);
      window.addEventListener('wheel', this._onWheel, { passive: true });
    }

    _unbindInputs() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('mousemove', this._onMouseMove);
      window.removeEventListener('mousedown', this._onMouseDown);
      window.removeEventListener('contextmenu', this._onContextMenu);
      window.removeEventListener('wheel', this._onWheel);
      if (this._onResize) window.removeEventListener('resize', this._onResize);
    }

    // ========================================================================
    // 28 AUTHENTIC ABILITIES (INCL. ZIGGS MINES, SATCHEL TURRET EXECUTE & MEGA BOMB!)
    // ========================================================================
    _usePotion(ch) {
      if (!ch || !ch.alive || ch.potions <= 0 || ch.hp >= ch.maxHp) return;
      ch.potions -= 1;
      ch.hp = Math.min(ch.maxHp, ch.hp + 180);
      this._spawnBurst(ch.x, 1.1, ch.z, 0x22c55e, 2.2);
      this._spawnFloatText(ch.x, 2.4, ch.z, '+180 PV', 'heal');
      if (this.sfx) this.sfx.playAbility('heal');
      this._renderHUD();
    }

    _castSummoner(key) {
      const me = this.champions.get(this.myId);
      if (!me || !me.alive || me.cds[key] > 0) return;
      me.recallTimer = 0;
      if (key === 'd') {
        const dx = this.cursorWorld.x - me.x;
        const dz = this.cursorWorld.z - me.z;
        const d = Math.hypot(dx, dz) || 1;
        const dist = Math.min(10.5, d);
        this._spawnBurst(me.x, 1.0, me.z, 0xfacc15, 2.4);
        me.x = clamp(me.x + (dx / d) * dist, -MAP_LIM, MAP_LIM);
        me.z = clamp(me.z + (dz / d) * dist, -MAP_LIM, MAP_LIM);
        this._spawnBurst(me.x, 1.0, me.z, 0xfacc15, 2.8);
        me.cds.d = 35;
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (key === 'f') {
        const healAmt = 260 + me.level * 15;
        me.hp = Math.min(me.maxHp, me.hp + healAmt);
        me.hasteTimer = 2.2;
        me.cds.f = 32;
        this._spawnBurst(me.x, 1.0, me.z, 0x22c55e, 3.0);
        this._spawnFloatText(me.x, 2.5, me.z, `+${healAmt} PV`, 'heal');
        if (this.sfx) this.sfx.playAbility('heal');
      }
      this._renderHUD();
    }

    _castSkill(caster, slot, tx, tz) {
      if (!caster || !caster.alive || caster.stunTimer > 0) return;
      const sk = caster.def.skills[slot];
      if (!sk || caster.cds[slot] > 0) return;
      if (caster.maxMana > 0 && caster.mana < (sk.mana || 0)) return;

      caster.recallTimer = 0;
      const cdMult = 100 / (100 + (caster.haste || 0));
      caster.cds[slot] = sk.cd * cdMult;
      if (caster.maxMana > 0) caster.mana = Math.max(0, caster.mana - (sk.mana || 0));

      const dx = tx - caster.x;
      const dz = tz - caster.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirX = dx / len;
      const dirZ = dz / len;
      caster.yaw = Math.atan2(dirX, dirZ);

      const rankBonus = (sk.per || 0) * Math.min(4, Math.floor((caster.level - 1) / 3));
      const rawDmg = Math.round((sk.base || 0) + rankBonus + (sk.adR || 0) * caster.ad + (sk.apR || 0) * caster.ap);
      const colHex = new THREE.Color(caster.def.color).getHex();

      // 1) Shield / Self-Buff / Empower
      if (sk.type === 'shield') {
        const sh = Math.round((sk.base || 100) + rankBonus + (sk.apR || 0) * caster.ap + (sk.adR || 0) * caster.ad + (sk.hpR || 0) * caster.maxHp);
        caster.shield = Math.max(caster.shield, sh);
        caster.shieldTimer = sk.dur || 3.2;
        this._spawnBurst(caster.x, 1.2, caster.z, colHex, 3.2);
        if (sk.allies) {
          for (const a of this.champions.values()) {
            if (a.alive && a.side === caster.side && a.id !== caster.id && dist2D(a.x, a.z, caster.x, caster.z) <= (sk.radius || 10)) {
              a.shield = Math.max(a.shield, sh);
              a.shieldTimer = sk.dur || 3.2;
              this._spawnBurst(a.x, 1.2, a.z, colHex, 2.5);
            }
          }
        }
        if (this.sfx) this.sfx.playAbility('heal');
        return;
      }
      if (sk.type === 'buff') {
        caster.asBuffTimer = sk.dur || 4.5;
        caster.asBuffAmt = (sk.asBuff || 0.45);
        this._spawnBurst(caster.x, 1.2, caster.z, colHex, 2.5);
        if (this.sfx) this.sfx.playAbility('dash');
        return;
      }
      if (sk.type === 'empower') {
        caster.hasteTimer = sk.dur || 2.5;
        caster.empowerTimer = 4.0;
        caster.empowerSk = { dmg: rawDmg, cc: sk.cc };
        this._spawnBurst(caster.x, 1.2, caster.z, colHex, 2.6);
        if (this.sfx) this.sfx.playAbility('dash');
        return;
      }

      // 2) Ziggs Hexplosive Minefield (8 real 3D mines on the ground!)
      if (sk.type === 'mines') {
        const d = Math.min(sk.range, len);
        const cx = clamp(caster.x + dirX * d, -MAP_LIM, MAP_LIM);
        const cz = clamp(caster.z + dirZ * d, -MAP_LIM, MAP_LIM);
        const cnt = sk.count || 8;
        for (let i = 0; i < cnt; i++) {
          const ang = (i / cnt) * Math.PI * 2;
          const r = i === 0 ? 0.4 : (sk.radius * 0.68);
          const mx = clamp(cx + Math.cos(ang) * r, -MAP_LIM, MAP_LIM);
          const mz = clamp(cz + Math.sin(ang) * r, -MAP_LIM, MAP_LIM);
          const mesh = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.42, 0),
            new THREE.MeshBasicMaterial({ color: 0xf97316 })
          );
          mesh.position.set(mx, 0.35, mz);
          this.scene.add(mesh);
          this.mines.push({ owner: caster, side: caster.side, x: mx, z: mz, dmg: rawDmg, cc: sk.cc, age: 0, maxAge: 10.0, mesh });
        }
        if (this.sfx) this.sfx.playAbility('dash');
        return;
      }

      // 3) Delayed Ground AoE & Ziggs Satchel Charge (Ziggs Q, W, R + Lux E + Jinx E!)
      if (sk.type === 'aoe' || sk.type === 'satchel') {
        const d = Math.min(sk.range, len);
        const cx = clamp(caster.x + dirX * d, -MAP_LIM, MAP_LIM);
        const cz = clamp(caster.z + dirZ * d, -MAP_LIM, MAP_LIM);
        const rad = sk.radius || 4.2;
        const delay = sk.delay || 0.48;

        const warn = new THREE.Mesh(
          new THREE.RingGeometry(rad * 0.86, rad, 32),
          new THREE.MeshBasicMaterial({ color: slot === 'r' ? 0xff4655 : colHex, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
        );
        warn.rotation.x = -Math.PI / 2;
        warn.position.set(cx, 0.12, cz);
        this.scene.add(warn);

        // Arcing 3D Bomb Mesh flying through the sky!
        const bomb = new THREE.Mesh(
          new THREE.SphereGeometry(slot === 'r' ? 1.45 : 0.52, 12, 10),
          new THREE.MeshBasicMaterial({ color: slot === 'r' ? 0xf97316 : colHex })
        );
        bomb.position.set(caster.x, 1.4, caster.z);
        this.scene.add(bomb);

        this.delayedAoEs.push({
          owner: caster, side: caster.side,
          sx: caster.x, sz: caster.z, cx, cz, rad,
          dmg: rawDmg, dmgType: sk.dmgType || 'magic', cc: sk.cc,
          isSatchel: sk.type === 'satchel', turretExec: sk.turretExec || 0,
          isUlt: slot === 'r', hex: colHex, name: sk.name,
          age: 0, delay, warn, bomb
        });
        if (this.sfx) this.sfx.playAbility(slot === 'r' ? 'tp' : 'dash');
        return;
      }

      // 4) Dash / Blink
      if (sk.type === 'dash' || sk.type === 'blink') {
        const d = Math.min(sk.range, len);
        this._spawnBurst(caster.x, 1.0, caster.z, colHex, 2.2);
        caster.x = clamp(caster.x + dirX * d, -MAP_LIM, MAP_LIM);
        caster.z = clamp(caster.z + dirZ * d, -MAP_LIM, MAP_LIM);
        this._spawnBurst(caster.x, 1.0, caster.z, colHex, sk.radius || 3.2);
        if (rawDmg > 0) this._damageAoE(caster, caster.x, caster.z, sk.radius || 3.5, rawDmg, sk.dmgType, sk.cc, sk.name);
        if (this.sfx) this.sfx.playAbility('dash');
        return;
      }

      // 5) Self AoE (Yasuo R Cyclone, Garen E Spin, Ahri W Foxfire, Zed E Slash)
      if (sk.type === 'self_aoe') {
        if (sk.msBuff) caster.hasteTimer = sk.dur || 2.2;
        this._spawnBurst(caster.x, 1.2, caster.z, colHex, sk.radius || 5.0);
        this._damageAoE(caster, caster.x, caster.z, sk.radius || 5.0, rawDmg, sk.dmgType, sk.cc, sk.name);
        if (this.sfx) this.sfx.playExplosion(slot === 'r' ? 0 : 12);
        return;
      }

      // 6) Execute Ult (Garen R Demacian Justice Sky-Sword / Zed R Death Mark)
      if (sk.type === 'execute') {
        const tgt = this._findEnemyChampNear(tx, tz, caster.side, sk.range + 4) || this._findEnemyNear(caster.x, caster.z, caster.side, sk.range);
        if (tgt) {
          if (sk.blink) {
            caster.x = clamp(tgt.x - dirX * 1.6, -MAP_LIM, MAP_LIM);
            caster.z = clamp(tgt.z - dirZ * 1.6, -MAP_LIM, MAP_LIM);
          }
          const missing = Math.max(0, tgt.maxHp - tgt.hp);
          const total = rawDmg + Math.round(missing * (sk.missingR || 0));
          // Sky-sword visual beam!
          const sword = new THREE.Mesh(
            new THREE.CylinderGeometry(0.45, 0.85, 14, 8),
            new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
          );
          sword.position.set(tgt.x, 7.0, tgt.z);
          this.scene.add(sword);
          this.vfx.push({ mesh: sword, age: 0, maxAge: 0.55, kind: 'fade' });
          this._spawnBurst(tgt.x, 1.4, tgt.z, colHex, 4.5);
          this._applyDamage(caster, tgt, total, sk.dmgType || 'true', sk.name);
          if (this.sfx) this.sfx.playExplosion(0);
        }
        return;
      }

      // 7) Line Laser / Thrust (Lux R Final Spark, Yasuo Q Steel Tempest)
      if (sk.type === 'line') {
        const beamLen = sk.range || 10;
        const w = sk.width || 2.4;
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(w * 0.25, w * 0.25, beamLen, 10),
          new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
        );
        beam.rotation.x = Math.PI / 2;
        beam.rotation.z = -Math.atan2(dirX, dirZ);
        beam.position.set(caster.x + dirX * (beamLen / 2), 1.25, caster.z + dirZ * (beamLen / 2));
        this.scene.add(beam);
        this.vfx.push({ mesh: beam, age: 0, maxAge: slot === 'r' ? 0.65 : 0.25, kind: 'fade' });
        for (const e of this._getAllEnemies(caster.side)) {
          const rx = e.x - caster.x; const rz = e.z - caster.z;
          const proj = rx * dirX + rz * dirZ;
          if (proj > 0 && proj < beamLen && Math.abs(rx * dirZ - rz * dirX) < w) {
            this._applyDamage(caster, e, rawDmg, sk.dmgType || 'magic', sk.name);
          }
        }
        if (this.sfx) this.sfx.playExplosion(slot === 'r' ? 0 : 14);
        return;
      }

      // 8) Skillshot Projectile (Lux Q, Jinx W/R, Ahri Q/E, Zed Q)
      const isUlt = slot === 'r';
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(isUlt ? 0.95 : 0.44, 10, 8),
        new THREE.MeshBasicMaterial({ color: colHex })
      );
      mesh.position.set(caster.x, 1.2, caster.z);
      this.scene.add(mesh);
      this.projectiles.push({
        owner: caster, side: caster.side,
        x: caster.x, z: caster.z,
        vx: dirX * (sk.speed || 32), vz: dirZ * (sk.speed || 32),
        dmg: rawDmg, dmgType: sk.dmgType || 'magic', cc: sk.cc,
        pierce: Boolean(sk.pierce), explode: sk.explode || 0, champOnly: Boolean(sk.champOnly),
        hitIds: new Set(), hex: colHex, name: sk.name,
        age: 0, maxAge: (sk.range || 20) / (sk.speed || 32), mesh
      });
      if (this.sfx) this.sfx.playAbility(isUlt ? 'tp' : 'dash');
    }

    // ========================================================================
    // COMPLETE REBUILT HEXTECH ITEM SHOP [P] (22 ITEMS + CATEGORIES + SELL!)
    // ========================================================================
    _toggleShop(open) {
      this.shopOpen = Boolean(open);
      const ov = document.getElementById('lol-shop-overlay');
      if (ov) ov.classList.toggle('hidden', !this.shopOpen);
      if (this.shopOpen) this._renderShop();
    }

    _renderShop() {
      const me = this.champions.get(this.myId);
      const catsEl = document.getElementById('lol-shop-cats');
      const grid = document.getElementById('lol-shop-grid');
      const gEl = document.getElementById('lol-shop-gold-val');
      if (!me || !grid) return;
      if (gEl) gEl.textContent = Math.floor(me.gold);

      if (catsEl) {
        catsEl.innerHTML = global.TBLolData.ITEM_CATS.map((cat) =>
          `<button type="button" class="lol-cat-btn ${this.shopCat === cat ? 'active' : ''}" data-cat="${cat}">${cat}</button>`
        ).join('');
        catsEl.querySelectorAll('.lol-cat-btn').forEach((b) => {
          b.addEventListener('click', () => { this.shopCat = b.dataset.cat; this._renderShop(); });
        });
      }

      const items = global.TBLolData.ITEMS.filter((it) => this.shopCat === 'Tous' || it.cat === this.shopCat);
      const recSet = new Set(me.def.build || []);
      grid.innerHTML = items.map((it) => {
        const isRec = recSet.has(it.id);
        const canBuy = it.consumable ? (me.gold >= it.cost && me.potions < 5) : (me.gold >= it.cost && me.items.length < 6);
        return `<button type="button" class="lol-shop-item ${canBuy ? '' : 'disabled'} ${isRec ? 'rec' : ''}" data-it="${it.id}">
          <span class="lsi-ico">${it.icon}</span>
          <div class="lsi-info">
            <strong>${esc(it.name)} ${isRec ? '<em class="lsi-rec">★</em>' : ''}</strong>
            <small>${esc(it.desc)}</small>
          </div>
          <span class="lsi-cost">🪙 ${it.cost}</span>
        </button>`;
      }).join('');

      grid.querySelectorAll('.lol-shop-item').forEach((b) => {
        b.addEventListener('click', () => {
          const it = global.TBLolData.ITEMS.find((x) => x.id === b.dataset.it);
          if (!it || me.gold < it.cost) return;
          if (it.consumable) {
            if (me.potions >= 5) return;
            me.gold -= it.cost;
            me.potions += 1;
          } else {
            if (me.items.length >= 6) return;
            me.gold -= it.cost;
            me.items.push(it);
            this._recalcStats(me, false);
          }
          if (this.sound) this.sound.playClick();
          this._renderShop();
          this._renderHUD();
        });
      });
    }

    // ========================================================================
    // 3-LANE MINION WAVES, COMBAT, OBJECTIVES & 60 FPS SIMULATION LOOP
    // ========================================================================
    _spawnMinionWaves() {
      for (const side of ['BLUE', 'RED']) {
        const enemySide = side === 'BLUE' ? 'RED' : 'BLUE';
        const hasBaron = (side === 'BLUE' ? this.blueBaronTimer : this.redBaronTimer) > 0;
        for (const lane of ['TOP', 'MID', 'BOT']) {
          const path = LANE_PATHS[lane];
          const startPt = side === 'BLUE' ? path[0] : path[path.length - 1];
          const enemyInhib = this.inhibitors.find((ih) => ih.side === enemySide && ih.lane === lane);
          const superLane = Boolean(enemyInhib && !enemyInhib.alive);
          for (let i = 0; i < 3; i++) {
            const isCannon = superLane || (i === 2 && Math.floor(this.matchTime / 24) % 2 === 1);
            const kind = isCannon ? 'cannon' : i === 2 ? 'caster' : 'melee';
            const g = global.TBLolModels3D.buildMinionMesh(side, kind, hasBaron || superLane);
            const x = startPt.x + (i - 1) * 1.6;
            const z = startPt.z + (i - 1) * 1.2;
            g.position.set(x, 0, z);
            this.scene.add(g);
            const baseHp = isCannon ? (superLane ? 680 : 420) : 220;
            const hp = Math.round((baseHp + this.matchTime * 0.55) * (hasBaron ? 1.4 : 1));
            this.minions.push({
              id: `min_${side}_${lane}_${Date.now()}_${i}`,
              isMinion: true, side, lane, x, z,
              wpIdx: side === 'BLUE' ? 1 : path.length - 2,
              hp, maxHp: hp, ad: Math.round((isCannon ? (superLane ? 42 : 28) : 16) * (hasBaron ? 1.35 : 1)),
              armor: 10, mr: 10, range: i === 2 && !superLane ? 7.5 : 2.5, speed: 5.2,
              goldVal: isCannon ? 65 : 28, atkCd: 0, alive: true, mesh: g
            });
          }
        }
      }
    }

    _getAllEnemies(mySide) {
      const list = [];
      for (const c of this.champions.values()) if (c.alive && c.side !== mySide) list.push(c);
      for (const m of this.minions) if (m.alive && m.side !== mySide) list.push(m);
      for (const t of this.turrets) if (t.alive && t.side !== mySide) list.push(t);
      for (const ih of this.inhibitors) if (ih.alive && ih.side !== mySide) list.push(ih);
      for (const b of this.bosses) if (b.alive) list.push(b);
      const enN = this.nexuses[mySide === 'BLUE' ? 'RED' : 'BLUE'];
      if (enN && enN.alive) list.push(enN);
      return list;
    }

    _findEnemyNear(x, z, mySide, maxDist) {
      let best = null, bestD = maxDist;
      for (const e of this._getAllEnemies(mySide)) {
        const d = dist2D(x, z, e.x, e.z);
        if (d < bestD) { bestD = d; best = e; }
      }
      return best;
    }

    _findEnemyChampNear(x, z, mySide, maxDist) {
      let best = null, bestD = maxDist;
      for (const c of this.champions.values()) {
        if (!c.alive || c.side === mySide) continue;
        const d = dist2D(x, z, c.x, c.z);
        if (d < bestD) { bestD = d; best = c; }
      }
      return best;
    }

    _applyCC(victim, cc, originX, originZ) {
      if (!cc || !victim || victim.isTurret || victim.isBoss) return;
      if (cc.stun && victim.stunTimer !== undefined) victim.stunTimer = Math.max(victim.stunTimer, cc.stun);
      if (cc.slow && victim.slowTimer !== undefined) {
        victim.slowTimer = Math.max(victim.slowTimer, cc.dur || 1.5);
        victim.slowAmt = Math.max(victim.slowAmt || 0, cc.slow);
      }
      if (cc.knockback && victim.x !== undefined) {
        const dx = victim.x - originX; const dz = victim.z - originZ;
        const l = Math.hypot(dx, dz) || 1;
        victim.x = clamp(victim.x + (dx / l) * cc.knockback, -MAP_LIM, MAP_LIM);
        victim.z = clamp(victim.z + (dz / l) * cc.knockback, -MAP_LIM, MAP_LIM);
      }
    }

    _damageAoE(caster, x, z, radius, dmg, dmgType, cc, name) {
      for (const e of this._getAllEnemies(caster.side)) {
        if (dist2D(x, z, e.x, e.z) <= radius + (e.radius || 0.5)) {
          this._applyCC(e, cc, x, z);
          this._applyDamage(caster, e, dmg, dmgType, name);
        }
      }
    }

    _applyDamage(attacker, victim, rawDmg, dmgType = 'phys', srcName = '') {
      if (!victim || !victim.alive) return;
      const def = dmgType === 'true' ? 0 : dmgType === 'magic' ? (victim.mr || 0) : (victim.armor || 0);
      let dmg = Math.max(1, Math.round(rawDmg * (100 / (100 + Math.max(0, def)))));

      // Lifesteal for attacker
      if (attacker && attacker.ls > 0 && attacker.alive && !victim.isTurret) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + dmg * (attacker.ls / 100));
      }

      if (victim.shield > 0) {
        const abs = Math.min(victim.shield, dmg);
        victim.shield -= abs;
        dmg -= abs;
      }
      victim.hp = Math.max(0, victim.hp - dmg);
      if (dmg >= 12 && (!attacker || attacker.id === this.myId || victim.id === this.myId)) {
        this._spawnFloatText(victim.x, 2.2, victim.z, `-${dmg}`, dmgType);
      }
      if (victim.hp > 0) return;

      victim.alive = false;
      if (victim.isMinion) {
        this.scene.remove(victim.mesh);
        if (attacker && attacker.gold !== undefined) {
          const gVal = victim.goldVal || 28;
          attacker.gold += gVal;
          attacker.cs += 1;
          this._grantXP(attacker, 46);
          if (attacker.id === this.myId) this._spawnFloatText(victim.x, 2.5, victim.z, `+${gVal} 🪙`, 'gold');
        }
      } else if (victim.isTurret) {
        this._spawnBurst(victim.x, 3.2, victim.z, 0xf97316, 7.5);
        this.scene.remove(victim.mesh);
        for (const c of this.champions.values()) {
          if (attacker && c.side === attacker.side) c.gold += 250;
        }
        this._showBanner(attacker ? attacker.name : 'OBJECTIF', `TOURELLE ${victim.lane} DÉTRUITE !`, 2.6);
        if (this.sfx) this.sfx.playExplosion(0);
      } else if (victim.isInhib) {
        victim.respawnTimer = victim.respawnSec;
        victim.mesh.visible = false;
        this._spawnBurst(victim.x, 2.0, victim.z, 0x38bdf8, 5.5);
        for (const c of this.champions.values()) {
          if (attacker && c.side === attacker.side) c.gold += 150;
        }
        this._showBanner(attacker ? attacker.name : 'OBJECTIF', `INHIBITEUR ${victim.lane} DÉTRUIT ! (SUPER-SBIRES)`, 2.8);
        if (this.sfx) this.sfx.playExplosion(0);
      } else if (victim.isBoss) {
        victim.respawnTimer = victim.respawnSec;
        victim.mesh.visible = false;
        this._spawnBurst(victim.x, 2.5, victim.z, 0xfacc15, 8.5);
        const winSide = attacker ? attacker.side : 'BLUE';
        if (victim.id === 'dragon') {
          if (winSide === 'BLUE') this.blueDragons += 1; else this.redDragons += 1;
          this._showBanner(`ÉQUIPE ${winSide === 'BLUE' ? 'BLEUE' : 'ROUGE'}`, '🐉 DRAGON ÉLÉMENTAIRE TUÉ ! (+12% AD/AP)', 3.0);
        } else if (victim.id === 'baron') {
          if (winSide === 'BLUE') this.blueBaronTimer = 90; else this.redBaronTimer = 90;
          this._showBanner(`ÉQUIPE ${winSide === 'BLUE' ? 'BLEUE' : 'ROUGE'}`, '👾 BARON NASHOR TUÉ ! (MAIN DU BARON)', 3.2);
        } else if (victim.id === 'blue_buff') {
          if (attacker && attacker.def) { attacker.blueBuffTimer = 90; this._recalcStats(attacker, false); }
          this._showBanner(attacker ? attacker.name : 'JUNGLE', '🔵 BUFF BLEU OBTENU ! (+25 Accél. & Mana)', 2.4);
        } else if (victim.id === 'red_buff') {
          if (attacker && attacker.def) { attacker.redBuffTimer = 90; this._recalcStats(attacker, false); }
          this._showBanner(attacker ? attacker.name : 'JUNGLE', '🔴 BUFF ROUGE OBTENU ! (+25 AD/AP)', 2.4);
        }
        const gReward = (victim.id === 'dragon' || victim.id === 'baron') ? 350 : 150;
        for (const c of this.champions.values()) {
          if (victim.id === 'dragon' || victim.id === 'baron') {
            if (c.side === winSide) { c.gold += gReward; this._recalcStats(c, false); }
          }
        }
        if (victim.id !== 'dragon' && victim.id !== 'baron' && attacker && attacker.gold !== undefined) attacker.gold += gReward;
        if (this.sfx) this.sfx.playKill(4);
      } else if (victim.id && victim.id.startsWith('nexus_')) {
        this._spawnBurst(victim.x, 3.2, victim.z, 0x38bdf8, 11.0);
        this._finishMatch(victim.side === 'RED' ? 'BLUE' : 'RED');
      } else if (victim.def) {
        victim.deaths += 1;
        victim.respawnTimer = 7 + victim.level * 1.1;
        victim.recallTimer = 0;
        if (victim.mesh) victim.mesh.visible = false;
        this._spawnBurst(victim.x, 1.3, victim.z, 0xff4655, 4.2);
        if (victim.side === 'RED') this.blueKills += 1; else this.redKills += 1;
        if (attacker && attacker.gold !== undefined) {
          attacker.kills += 1;
          attacker.gold += 320;
          this._grantXP(attacker, 165);
          attacker.multiKill = attacker.multiTimer > 0 ? attacker.multiKill + 1 : 1;
          attacker.multiTimer = 10.0;
          const mTitles = ['CHAMPION ÉLIMINÉ !', 'DOUBLÉ !', 'TRIPLÉ !!', 'QUADRUPLÉ !!', '🔥 PENTAKILL !!!'];
          if (!this.firstBloodDone) {
            this.firstBloodDone = true;
            this._showBanner(attacker.name, '🩸 PREMIER SANG !', 2.6);
          } else if (attacker.multiKill >= 2 || attacker.id === this.myId) {
            this._showBanner(`${attacker.name} → ${victim.name}`, mTitles[Math.min(4, attacker.multiKill - 1)], 2.2);
          }
          if (attacker.id === this.myId && this.sfx) this.sfx.playKill(Math.min(5, attacker.multiKill + 1));
        }
      }
    }

    _grantXP(ch, amount) {
      if (!ch || !ch.def || ch.level >= 18) return;
      ch.xp += amount;
      while (ch.xp >= ch.xpNeed && ch.level < 18) {
        ch.xp -= ch.xpNeed;
        ch.level += 1;
        ch.xpNeed = Math.round(ch.xpNeed * 1.24);
        this._recalcStats(ch, false);
        this._spawnBurst(ch.x, 1.5, ch.z, 0xfacc15, 3.2);
      }
    }

    _finishMatch(winnerSide) {
      if (this.phase === 'MATCH_END') return;
      this.phase = 'MATCH_END';
      const won = winnerSide === this.mySide;
      const summary = Array.from(this.champions.values()).map((c) => ({
        id: c.id, name: c.name, side: c.side, champ: c.def.name,
        kills: c.kills, deaths: c.deaths, cs: c.cs, won: c.side === winnerSide,
        score: c.kills * 700 + c.cs * 25 + (c.side === winnerSide ? 2500 : 800)
      })).sort((a, b) => b.kills - a.kills || b.cs - a.cs);
      this._lastMatchResult = { winnerSide, playerWon: won, summary };

      const ov = document.getElementById('lol-end-overlay');
      const t = document.getElementById('lol-end-title');
      const sc = document.getElementById('lol-end-score');
      const tbl = document.getElementById('lol-end-table');
      if (t) { t.textContent = won ? '🏆 VICTOIRE !' : 'DÉFAITE'; t.className = `valo-end-title ${won ? 'win' : 'lose'}`; }
      if (sc) sc.textContent = `BLEU ${this.blueKills} — ${this.redKills} ROUGE • NEXUS DÉTRUIT`;
      if (tbl) {
        tbl.innerHTML = `<div class="vtb-head"><span>ÉQUIPE</span><span>JOUEUR</span><span>CHAMPION</span><span>K / D</span><span>CS</span></div>` +
          summary.map((r) => `<div class="vtb-row ${r.side === 'BLUE' ? 'def' : 'atk'}">
            <span>${r.side}</span><strong>${esc(r.name)}</strong><span>${r.champ}</span><span>${r.kills} / ${r.deaths}</span><span>${r.cs}</span>
          </div>`).join('');
      }
      if (ov) ov.classList.remove('hidden');
      if (this.sfx) this.sfx.playKill(won ? 5 : 1);
    }

    _spawnFloatText(x, y, z, text, cls = 'phys') {
      if (this.floatTexts.length >= 24) this.floatTexts.shift();
      this.floatTexts.push({ x: x + (Math.random() - 0.5) * 0.8, y, z, text, cls, age: 0, maxAge: 0.95 });
    }

    _spawnRipple(x, z, hex) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.3, 0.5, 18),
        new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.1, z);
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.42, kind: 'ring' });
    }

    _spawnBurst(x, y, z, hex, maxScale = 3.0) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 12, 10),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.80, blending: THREE.AdditiveBlending })
      );
      m.position.set(x, y, z);
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.45, kind: 'burst', maxScale });
    }

    _spawnLaser(ax, ay, az, bx, by, bz, hex) {
      const dist = Math.hypot(bx - ax, by - ay, bz - az) || 0.1;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, dist, 6),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(bx - ax, by - ay, bz - az).normalize());
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.16, kind: 'fade' });
    }

    _showBanner(sub, main, sec = 2.2) {
      const el = document.getElementById('lol-banner');
      if (!el) return;
      document.getElementById('lol-banner-sub').textContent = sub;
      document.getElementById('lol-banner-main').textContent = main;
      el.classList.remove('hidden');
      clearTimeout(this._bannerTimeout);
      this._bannerTimeout = setTimeout(() => el.classList.add('hidden'), sec * 1000);
    }

    _botAutoShop(ch) {
      if (!ch.isBot || ch.items.length >= 6) return;
      const build = ch.def.build || [];
      for (const id of build) {
        const it = global.TBLolData.ITEMS.find((x) => x.id === id);
        if (!it || it.consumable || ch.items.some((o) => o.id === id)) continue;
        if (ch.gold >= it.cost) {
          ch.gold -= it.cost;
          ch.items.push(it);
          this._recalcStats(ch, false);
        }
        break;
      }
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      if (this.waterTex) this.waterTex.offset.y += dt * 0.14;
      if (this.aimRing) this.aimRing.position.set(this.cursorWorld.x, 0.14, this.cursorWorld.z);

      for (const side of ['BLUE', 'RED']) {
        const n = this.nexuses[side];
        if (n && n.crystal) {
          n.crystal.rotation.y += dt * 1.4;
          n.ring.rotation.z -= dt * 1.2;
          if (n.ring2) n.ring2.rotation.y += dt * 1.6;
        }
      }
      for (const inh of this.inhibitors) {
        if (inh.alive && inh.dome) inh.dome.rotation.y += dt * 1.1;
        else if (!inh.alive) {
          inh.respawnTimer -= dt;
          if (inh.respawnTimer <= 0) { inh.alive = true; inh.hp = inh.maxHp; inh.mesh.visible = true; }
        }
      }

      if (this.phase === 'LIVE') {
        this.matchTime += dt;
        if (this.blueBaronTimer > 0) this.blueBaronTimer = Math.max(0, this.blueBaronTimer - dt);
        if (this.redBaronTimer > 0) this.redBaronTimer = Math.max(0, this.redBaronTimer - dt);

        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          this.waveTimer = 24.0;
          this._spawnMinionWaves();
        }

        // Update Champions (Local + Smart 5v5 Quickplay Bots)
        const walkT = now * 0.011;
        for (const ch of this.champions.values()) {
          ch.gold += dt * 5.2; // Quickplay Gold!
          if (ch.maxMana > 0) ch.mana = Math.min(ch.maxMana, ch.mana + (ch.def.stats.mpRegen || 7) * dt);
          for (const k of Object.keys(ch.cds)) if (ch.cds[k] > 0) ch.cds[k] = Math.max(0, ch.cds[k] - dt);
          if (ch.atkCd > 0) ch.atkCd -= dt;
          if (ch.stunTimer > 0) ch.stunTimer -= dt;
          if (ch.slowTimer > 0) ch.slowTimer -= dt;
          if (ch.hasteTimer > 0) ch.hasteTimer -= dt;
          if (ch.asBuffTimer > 0) ch.asBuffTimer -= dt;
          if (ch.empowerTimer > 0) ch.empowerTimer -= dt;
          if (ch.multiTimer > 0) ch.multiTimer -= dt;
          if (ch.blueBuffTimer > 0) { ch.blueBuffTimer = Math.max(0, ch.blueBuffTimer - dt); ch.mana = Math.min(ch.maxMana, ch.mana + 12 * dt); }
          if (ch.redBuffTimer > 0) { ch.redBuffTimer = Math.max(0, ch.redBuffTimer - dt); }
          if (ch.shieldTimer > 0) { ch.shieldTimer -= dt; if (ch.shieldTimer <= 0) ch.shield = 0; }
          ch.inBush = this.bushes.some((b) => dist2D(ch.x, ch.z, b.x, b.z) <= b.r);

          if (!ch.alive) {
            ch.respawnTimer -= dt;
            if (ch.respawnTimer <= 0) {
              ch.alive = true;
              const n = this.nexuses[ch.side];
              ch.x = n.fountainX; ch.z = n.fountainZ;
              ch.wpIdx = ch.side === 'BLUE' ? 1 : LANE_PATHS[ch.lane].length - 2;
              this._recalcStats(ch, true);
              if (ch.mesh) ch.mesh.visible = true;
            }
            continue;
          }

          // Fountain rapid heal + Bot auto-buy!
          const myN = this.nexuses[ch.side];
          if (dist2D(ch.x, ch.z, myN.fountainX, myN.fountainZ) < 10) {
            ch.hp = Math.min(ch.maxHp, ch.hp + ch.maxHp * 0.30 * dt);
            if (ch.maxMana > 0) ch.mana = Math.min(ch.maxMana, ch.mana + ch.maxMana * 0.35 * dt);
            if (ch.isBot) this._botAutoShop(ch);
          }

          // Recall Channeling ([B])
          if (ch.recallTimer > 0) {
            ch.recallTimer -= dt;
            if (ch.recallTimer <= 0) {
              ch.x = myN.fountainX; ch.z = myN.fountainZ;
              this._spawnBurst(ch.x, 1.2, ch.z, 0x38bdf8, 3.6);
              if (this.sfx) this.sfx.playAbility('tp');
            }
          }

          const effMs = ch.ms * (ch.hasteTimer > 0 ? 1.35 : 1.0) * (ch.slowTimer > 0 ? (1 - (ch.slowAmt || 0.35)) : 1.0);
          const effAs = ch.as * (ch.asBuffTimer > 0 ? (1 + ch.asBuffAmt) : 1.0);
          let moved = false;

          if (ch.stunTimer <= 0 && ch.recallTimer <= 0) {
            if (!ch.isBot) {
              let mx = 0, mz = 0;
              if (this.keys.has('ArrowUp')) mz -= 1;
              if (this.keys.has('ArrowDown')) mz += 1;
              if (this.keys.has('ArrowLeft')) mx -= 1;
              if (this.keys.has('ArrowRight')) mx += 1;
              if (mx || mz) {
                const l = Math.hypot(mx, mz);
                ch.x = clamp(ch.x + (mx / l) * effMs * dt, -MAP_LIM, MAP_LIM);
                ch.z = clamp(ch.z + (mz / l) * effMs * dt, -MAP_LIM, MAP_LIM);
                ch.yaw = Math.atan2(mx, mz);
                ch.moveTarget = null;
                moved = true;
              } else if (ch.atkTarget && ch.atkTarget.alive) {
                const d = dist2D(ch.x, ch.z, ch.atkTarget.x, ch.atkTarget.z);
                if (d > ch.range + (ch.atkTarget.radius || 0.5)) {
                  const dx = ch.atkTarget.x - ch.x, dz = ch.atkTarget.z - ch.z;
                  ch.x = clamp(ch.x + (dx / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                  ch.z = clamp(ch.z + (dz / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                  ch.yaw = Math.atan2(dx, dz);
                  moved = true;
                } else if (ch.atkCd <= 0) {
                  ch.atkCd = 1 / Math.max(0.4, effAs);
                  let dmg = ch.ad;
                  if (ch.empowerTimer > 0 && ch.empowerSk) {
                    dmg += ch.empowerSk.dmg;
                    this._applyCC(ch.atkTarget, ch.empowerSk.cc, ch.x, ch.z);
                    ch.empowerTimer = 0;
                  }
                  this._spawnLaser(ch.x, 1.3, ch.z, ch.atkTarget.x, 1.1, ch.atkTarget.z, new THREE.Color(ch.def.projCol || ch.def.color).getHex());
                  this._applyDamage(ch, ch.atkTarget, dmg, 'phys', 'Attaque');
                }
              } else if (ch.moveTarget) {
                const dx = ch.moveTarget.x - ch.x, dz = ch.moveTarget.z - ch.z;
                const d = Math.hypot(dx, dz);
                if (d < 0.45) ch.moveTarget = null;
                else {
                  ch.x = clamp(ch.x + (dx / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                  ch.z = clamp(ch.z + (dz / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                  ch.yaw = Math.atan2(dx, dz);
                  moved = true;
                }
              }
            } else {
              // Smart 3-Lane Quickplay Bot AI!
              if (ch.hp < ch.maxHp * 0.24) {
                const dx = myN.fountainX - ch.x, dz = myN.fountainZ - ch.z;
                const d = Math.hypot(dx, dz) || 1;
                ch.x = clamp(ch.x + (dx / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                ch.z = clamp(ch.z + (dz / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                ch.yaw = Math.atan2(dx, dz);
                moved = true;
              } else {
                const tgt = this._findEnemyNear(ch.x, ch.z, ch.side, 17);
                if (tgt && !tgt.isBoss) {
                  const d = dist2D(ch.x, ch.z, tgt.x, tgt.z);
                  if (d > ch.range + (tgt.radius || 0.5)) {
                    ch.x = clamp(ch.x + ((tgt.x - ch.x) / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                    ch.z = clamp(ch.z + ((tgt.z - ch.z) / d) * effMs * dt, -MAP_LIM, MAP_LIM);
                    ch.yaw = Math.atan2(tgt.x - ch.x, tgt.z - ch.z);
                    moved = true;
                  } else if (ch.atkCd <= 0) {
                    ch.atkCd = 1 / Math.max(0.4, effAs);
                    this._spawnLaser(ch.x, 1.3, ch.z, tgt.x, 1.1, tgt.z, new THREE.Color(ch.def.projCol || ch.def.color).getHex());
                    this._applyDamage(ch, tgt, ch.ad, 'phys', 'Attaque');
                  }
                  if (d < 15 && ch.cds.q <= 0 && Math.random() < dt * 1.1) this._castSkill(ch, 'q', tgt.x, tgt.z);
                  else if (d < 13 && ch.cds.e <= 0 && !tgt.isMinion && Math.random() < dt * 0.65) this._castSkill(ch, 'e', tgt.x, tgt.z);
                  else if (d < 14 && ch.cds.r <= 0 && tgt.def && tgt.hp < tgt.maxHp * 0.65 && Math.random() < dt * 0.55) this._castSkill(ch, 'r', tgt.x, tgt.z);
                } else {
                  // March along assigned lane waypoints (TOP / MID / BOT)!
                  const path = LANE_PATHS[ch.lane] || LANE_PATHS.MID;
                  const wp = path[clamp(ch.wpIdx, 0, path.length - 1)];
                  const dx = wp.x - ch.x, dz = wp.z - ch.z;
                  const d = Math.hypot(dx, dz);
                  if (d < 4.5) {
                    ch.wpIdx = ch.side === 'BLUE' ? Math.min(path.length - 1, ch.wpIdx + 1) : Math.max(0, ch.wpIdx - 1);
                  } else {
                    ch.x = clamp(ch.x + (dx / d) * effMs * 0.82 * dt, -MAP_LIM, MAP_LIM);
                    ch.z = clamp(ch.z + (dz / d) * effMs * 0.82 * dt, -MAP_LIM, MAP_LIM);
                    ch.yaw = Math.atan2(dx, dz);
                    moved = true;
                  }
                }
              }
            }
          }

          if (ch.mesh) {
            ch.mesh.position.set(ch.x, 0, ch.z);
            ch.mesh.rotation.y = ch.yaw;
            const ud = ch.mesh.userData;
            if (ud && ud.legL) {
              const sw = moved ? Math.sin(walkT) * 0.55 : 0;
              ud.legL.rotation.x = sw;
              ud.legR.rotation.x = -sw;
              if (ud.armL) ud.armL.rotation.x = -sw * 0.5;
            }
            if (ud && ud.tails) ud.tails.rotation.y = Math.sin(walkT * 0.65) * 0.22;
            if (ud && ud.bodyWrap) {
              const s = ch.def.id === 'ziggs' ? 0.84 : 1.0;
              ud.bodyWrap.scale.setScalar(ch.inBush ? s * 0.94 : s);
            }
          }
          if (ch.id === this.myId) {
            document.getElementById('lol-stealth-pill')?.classList.toggle('hidden', !ch.inBush);
          }
        }

        // Update 3-Lane Minions
        for (let i = this.minions.length - 1; i >= 0; i--) {
          const m = this.minions[i];
          if (!m.alive) { this.minions.splice(i, 1); continue; }
          if (m.atkCd > 0) m.atkCd -= dt;
          const tgt = this._findEnemyNear(m.x, m.z, m.side, 10.5);
          if (tgt && !tgt.isBoss) {
            const d = dist2D(m.x, m.z, tgt.x, tgt.z);
            if (d > m.range + (tgt.radius || 0.4)) {
              m.x += ((tgt.x - m.x) / d) * m.speed * dt;
              m.z += ((tgt.z - m.z) / d) * m.speed * dt;
            } else if (m.atkCd <= 0) {
              m.atkCd = 1.15;
              this._spawnLaser(m.x, 0.75, m.z, tgt.x, 0.9, tgt.z, m.side === 'BLUE' ? 0x38bdf8 : 0xff4655);
              this._applyDamage(m, tgt, m.ad, 'phys', 'Sbire');
            }
          } else {
            const path = LANE_PATHS[m.lane] || LANE_PATHS.MID;
            const wp = path[clamp(m.wpIdx, 0, path.length - 1)];
            const dx = wp.x - m.x, dz = wp.z - m.z;
            const d = Math.hypot(dx, dz);
            if (d < 4.0) m.wpIdx = m.side === 'BLUE' ? Math.min(path.length - 1, m.wpIdx + 1) : Math.max(0, m.wpIdx - 1);
            else { m.x += (dx / d) * m.speed * dt; m.z += (dz / d) * m.speed * dt; }
          }
          m.mesh.position.set(m.x, 0.5, m.z);
        }

        // Update 14 Turrets (Minions first, then Champions!)
        for (const t of this.turrets) {
          if (!t.alive) continue;
          if (t.orb) t.orb.rotation.y += dt * 2.2;
          if (t.ring1) t.ring1.rotation.z += dt * 1.4;
          if (t.ring2) t.ring2.rotation.x -= dt * 1.1;
          if (t.atkCd > 0) { t.atkCd -= dt; continue; }
          let tgt = this.minions.find((m) => m.alive && m.side !== t.side && dist2D(t.x, t.z, m.x, m.z) <= t.range);
          if (!tgt) {
            for (const c of this.champions.values()) {
              if (c.alive && c.side !== t.side && dist2D(t.x, t.z, c.x, c.z) <= t.range) { tgt = c; break; }
            }
          }
          if (tgt) {
            t.atkCd = 1.1;
            this._spawnLaser(t.x, 6.2, t.z, tgt.x, 1.3, tgt.z, t.side === 'BLUE' ? 0x38bdf8 : 0xff4655);
            this._applyDamage(t, tgt, tgt.isMinion ? 95 : 125, 'phys', 'Tourelle');
          }
        }

        // Update Dragon & Baron Bosses
        for (const b of this.bosses) {
          if (!b.alive) {
            b.respawnTimer -= dt;
            if (b.respawnTimer <= 0) { b.alive = true; b.hp = b.maxHp; b.mesh.visible = true; }
            continue;
          }
          b.mesh.rotation.y += dt * 0.7;
          if (b.id === 'dragon' && b.mesh.userData && b.mesh.userData.wingL) {
            const flap = Math.sin(now * 0.0065) * 0.36;
            b.mesh.userData.wingL.rotation.z = flap;
            b.mesh.userData.wingR.rotation.z = -flap;
          }
          if (b.atkCd > 0) b.atkCd -= dt;
          if (b.hp < b.maxHp && b.atkCd <= 0) {
            const aggro = this._findEnemyChampNear(b.x, b.z, 'NEUTRAL', 9.0);
            if (aggro) {
              b.atkCd = 1.35;
              this._spawnLaser(b.x, 2.4, b.z, aggro.x, 1.2, aggro.z, 0xf97316);
              this._applyDamage(b, aggro, b.ad, 'magic', b.name);
            }
          }
        }

        // Update Delayed Arcing AoE Bombs (Ziggs Q/W/R, Lux E, Jinx E!)
        for (let i = this.delayedAoEs.length - 1; i >= 0; i--) {
          const a = this.delayedAoEs[i];
          a.age += dt;
          const p = clamp(a.age / a.delay, 0, 1);
          const arcH = a.isUlt ? 18 : 6.5;
          a.bomb.position.set(
            a.sx + (a.cx - a.sx) * p,
            1.2 + Math.sin(p * Math.PI) * arcH,
            a.sz + (a.cz - a.sz) * p
          );
          if (p >= 1) {
            this._spawnBurst(a.cx, 1.2, a.cz, a.hex, a.rad);
            this._damageAoE(a.owner, a.cx, a.cz, a.rad, a.dmg, a.dmgType, a.cc, a.name);
            // ZIGGS SIGNATURE MECHANIC: Satchel Charge rocket-jumps Ziggs & executes turrets < 30% HP!
            if (a.isSatchel) {
              if (a.owner.alive && dist2D(a.owner.x, a.owner.z, a.cx, a.cz) <= a.rad) {
                this._applyCC(a.owner, { knockback: 9.5 }, a.cx, a.cz);
              }
              for (const t of this.turrets) {
                if (t.alive && t.side !== a.side && dist2D(t.x, t.z, a.cx, a.cz) <= a.rad + 2.5 && (t.hp / t.maxHp) <= a.turretExec) {
                  this._applyDamage(a.owner, t, 9999, 'true', 'Démolition Ziggs');
                }
              }
            }
            if (this.sfx) this.sfx.playExplosion(a.isUlt ? 0 : 10);
            this.scene.remove(a.warn);
            this.scene.remove(a.bomb);
            this.delayedAoEs.splice(i, 1);
          }
        }

        // Update Ziggs Hexplosive Mines!
        for (let i = this.mines.length - 1; i >= 0; i--) {
          const mn = this.mines[i];
          mn.age += dt;
          mn.mesh.rotation.y += dt * 4;
          const victim = this._findEnemyNear(mn.x, mn.z, mn.side, 1.55);
          if (victim || mn.age >= mn.maxAge) {
            if (victim) {
              this._applyCC(victim, mn.cc, mn.x, mn.z);
              this._applyDamage(mn.owner, victim, mn.dmg, 'magic', 'Mine Hexplosive');
              this._spawnBurst(mn.x, 0.8, mn.z, 0xf97316, 2.6);
              if (this.sfx) this.sfx.playExplosion(16);
            }
            this.scene.remove(mn.mesh);
            this.mines.splice(i, 1);
          }
        }

        // Update Skillshot Projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const p = this.projectiles[i];
          p.age += dt;
          p.x += p.vx * dt;
          p.z += p.vz * dt;
          p.mesh.position.set(p.x, 1.2, p.z);
          const hit = p.champOnly
            ? this._findEnemyChampNear(p.x, p.z, p.side, 2.0)
            : this._findEnemyNear(p.x, p.z, p.side, 1.75);
          if (hit && !p.hitIds.has(hit.id)) {
            p.hitIds.add(hit.id);
            if (p.explode > 0) {
              this._spawnBurst(p.x, 1.2, p.z, p.hex, p.explode);
              this._damageAoE(p.owner, p.x, p.z, p.explode, p.dmg, p.dmgType, p.cc, p.name);
              if (this.sfx) this.sfx.playExplosion(0);
              this.scene.remove(p.mesh);
              this.projectiles.splice(i, 1);
              continue;
            } else {
              this._applyCC(hit, p.cc, p.x, p.z);
              this._applyDamage(p.owner, hit, p.dmg, p.dmgType, p.name);
              this._spawnBurst(p.x, 1.2, p.z, p.hex, 2.0);
              if (!p.pierce) {
                this.scene.remove(p.mesh);
                this.projectiles.splice(i, 1);
                continue;
              }
            }
          }
          if (p.age >= p.maxAge) {
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
          }
        }

        // Smooth Isometric Follow Camera
        const me = this.champions.get(this.myId);
        if (me) {
          const tx = me.x;
          const tz = me.z + this.camZoom * 0.72;
          this.camera.position.x += (tx - this.camera.position.x) * Math.min(1, dt * 8);
          this.camera.position.y += (this.camZoom - this.camera.position.y) * Math.min(1, dt * 8);
          this.camera.position.z += (tz - this.camera.position.z) * Math.min(1, dt * 8);
          this.camera.lookAt(this.camera.position.x, 0, this.camera.position.z - this.camZoom * 0.72);
        }

        this._hudAccum += dt;
        if (this._hudAccum >= 0.08) {
          this._hudAccum = 0;
          this._renderHUD();
          this._renderMinimap();
          this._renderFloatingHP();
        }
      }

      // Animate VFX
      for (let i = this.vfx.length - 1; i >= 0; i--) {
        const v = this.vfx[i];
        v.age += dt;
        const p = clamp(v.age / v.maxAge, 0, 1);
        if (v.kind === 'ring') { v.mesh.scale.setScalar(1 + p * 2.5); v.mesh.material.opacity = (1 - p) * 0.9; }
        else if (v.kind === 'burst') { v.mesh.scale.setScalar(1 + p * v.maxScale); v.mesh.material.opacity = (1 - p) * 0.78; }
        else if (v.kind === 'fade') { v.mesh.material.opacity = (1 - p) * 0.9; }
        if (v.age >= v.maxAge) {
          this.scene.remove(v.mesh);
          this.vfx.splice(i, 1);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    _renderTabBoard() {
      const tb = document.getElementById('lol-tab-board');
      if (!tb) return;
      tb.classList.remove('hidden');
      const rows = Array.from(this.champions.values())
        .sort((a, b) => (a.side === b.side ? b.kills - a.kills : a.side === 'BLUE' ? -1 : 1))
        .map((c) => `
          <div class="vtb-row ${c.side === 'BLUE' ? 'def' : 'atk'} ${!c.alive ? 'dead' : ''}">
            <span>${c.side}</span>
            <strong>${esc(c.name)}${c.id === this.myId ? ' (Vous)' : ''}</strong>
            <span>${c.def.icon} ${c.def.name} (N.${c.level})</span>
            <span>${c.kills} / ${c.deaths}</span>
            <span>${c.cs} CS • ${c.items.map((x) => x.icon).join('')}</span>
          </div>`).join('');
      tb.innerHTML = `<div class="vtb-head"><span>ÉQUIPE</span><span>JOUEUR</span><span>CHAMPION</span><span>K / D</span><span>CS &amp; OBJETS</span></div>${rows}`;
    }

    _renderHUD() {
      const me = this.champions.get(this.myId);
      if (!me) return;
      const bEl = document.getElementById('lol-blue-kills');
      const rEl = document.getElementById('lol-red-kills');
      const objEl = document.getElementById('lol-obj-pill');
      const kda = document.getElementById('lol-kda-pill');
      const clk = document.getElementById('lol-clock-pill');
      if (bEl) bEl.textContent = String(this.blueKills);
      if (rEl) rEl.textContent = String(this.redKills);
      const redT = this.turrets.filter((t) => t.side === 'RED' && !t.alive).length;
      if (objEl) objEl.textContent = `🐉 ${this.blueDragons} • 🏰 ${redT}/7`;
      if (kda) kda.textContent = `${me.kills} / ${me.deaths} • ${me.cs} CS`;
      if (clk) {
        const m = Math.floor(this.matchTime / 60);
        const s = Math.floor(this.matchTime % 60);
        clk.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }

      // Recall bar
      const rb = document.getElementById('lol-recall-bar');
      const rf = document.getElementById('lol-recall-fill');
      if (rb) rb.classList.toggle('hidden', me.recallTimer <= 0);
      if (rf && me.recallTimer > 0) rf.style.width = `${clamp((1 - me.recallTimer / 3.2) * 100, 0, 100)}%`;

      document.getElementById('lol-hud-ico').textContent = me.def.icon;
      document.getElementById('lol-hud-lv').textContent = String(me.level);
      document.getElementById('lol-st-ad').textContent = String(me.ad);
      document.getElementById('lol-st-ap').textContent = String(me.ap);
      document.getElementById('lol-st-ar').textContent = String(me.armor);
      document.getElementById('lol-st-ms').textContent = String(Math.round(me.ms * 40));

      document.getElementById('lol-hp-fill').style.width = `${clamp((me.hp / me.maxHp) * 100, 0, 100)}%`;
      document.getElementById('lol-hp-txt').textContent = me.alive ? `${Math.ceil(me.hp)} / ${Math.ceil(me.maxHp)}${me.shield > 0 ? ` (+${Math.round(me.shield)})` : ''}` : `RÉAPPARITION ${Math.ceil(me.respawnTimer)}s`;
      document.getElementById('lol-mp-fill').style.width = me.maxMana > 0 ? `${clamp((me.mana / me.maxMana) * 100, 0, 100)}%` : '100%';
      document.getElementById('lol-mp-txt').textContent = me.maxMana > 0 ? `${Math.floor(me.mana)} / ${me.maxMana}` : 'SANS MANA';
      document.getElementById('lol-xp-fill').style.width = `${clamp((me.xp / me.xpNeed) * 100, 0, 100)}%`;
      document.getElementById('lol-gold-val').textContent = String(Math.floor(me.gold));

      const skRow = document.getElementById('lol-skills-row');
      if (skRow) {
        const sks = ['q', 'w', 'e', 'r'].map((k) => {
          const s = me.def.skills[k];
          const cd = me.cds[k] || 0;
          return `<div class="lol-sk-btn ${cd > 0 ? 'on-cd' : ''} ${k === 'r' ? 'ult' : ''}" title="${esc(s.name)}">
            <span class="lsk-key">${s.key}</span><span class="lsk-ico">${s.icon}</span>
            ${cd > 0 ? `<span class="lsk-cd">${Math.ceil(cd)}</span>` : ''}
          </div>`;
        }).join('');
        const sumD = `<div class="lol-sk-btn sum ${me.cds.d > 0 ? 'on-cd' : ''}" title="Saut éclair [D]"><span class="lsk-key">D</span><span class="lsk-ico">⚡</span>${me.cds.d > 0 ? `<span class="lsk-cd">${Math.ceil(me.cds.d)}</span>` : ''}</div>`;
        const sumF = `<div class="lol-sk-btn sum ${me.cds.f > 0 ? 'on-cd' : ''}" title="Soin [F]"><span class="lsk-key">F</span><span class="lsk-ico">💚</span>${me.cds.f > 0 ? `<span class="lsk-cd">${Math.ceil(me.cds.f)}</span>` : ''}</div>`;
        const pot = `<div class="lol-sk-btn sum ${me.potions <= 0 ? 'on-cd' : ''}" title="Potion [1]"><span class="lsk-key">1</span><span class="lsk-ico">🧪</span>${me.potions > 0 ? `<span class="lsk-cnt">${me.potions}</span>` : ''}</div>`;
        skRow.innerHTML = sks + sumD + sumF + pot;
      }

      const itGrid = document.getElementById('lol-items-grid');
      if (itGrid) {
        itGrid.innerHTML = Array.from({ length: 6 }, (_, i) => {
          const it = me.items[i];
          return `<div class="lol-item-slot" title="${it ? esc(it.name + ' — ' + it.desc) : 'Vide'}">${it ? it.icon : ''}</div>`;
        }).join('');
      }
    }

    _renderFloatingHP() {
      const layer = document.getElementById('lol-hp-layer');
      const wrap = document.getElementById('lol-canvas-wrap');
      if (!layer || !wrap || !this.camera) return;
      const W = wrap.clientWidth || window.innerWidth;
      const H = wrap.clientHeight || window.innerHeight;
      const bars = [];
      const addBar = (x, y, z, hp, maxHp, label, cls) => {
        this._projVec.set(x, y, z).project(this.camera);
        if (this._projVec.z > 1) return;
        const sx = (this._projVec.x * 0.5 + 0.5) * W;
        const sy = (-this._projVec.y * 0.5 + 0.5) * H;
        if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) return;
        const pct = clamp((hp / maxHp) * 100, 0, 100);
        bars.push(`<div class="lol-fhp ${cls}" style="left:${Math.round(sx)}px;top:${Math.round(sy)}px">${label ? `<div class="lfhp-lbl">${esc(label)}</div>` : ''}<div class="lfhp-tr"><div class="lfhp-fl" style="width:${pct}%"></div></div></div>`);
      };
      for (const c of this.champions.values()) {
        if (!c.alive) continue;
        addBar(c.x, 2.8, c.z, c.hp, c.maxHp, `${c.def.name} (N.${c.level})`, c.side === 'BLUE' ? 'ally' : 'enemy');
      }
      for (const t of this.turrets) if (t.alive) addBar(t.x, 7.4, t.z, t.hp, t.maxHp, `TOURELLE ${t.lane}`, t.side === 'BLUE' ? 'ally' : 'enemy');
      for (const b of this.bosses) if (b.alive) addBar(b.x, 5.2, b.z, b.hp, b.maxHp, b.name, 'boss');
        for (const ih of this.inhibitors) if (ih.alive) addBar(ih.x, 3.6, ih.z, ih.hp, ih.maxHp, 'INHIB.', ih.side === 'BLUE' ? 'ally' : 'enemy');
        for (const side of ['BLUE', 'RED']) {
          const n = this.nexuses[side];
          if (n && n.alive) addBar(n.x, 6.2, n.z, n.hp, n.maxHp, 'NEXUS', side === 'BLUE' ? 'ally' : 'enemy');
        }
        layer.innerHTML = bars.join('');

        // Project 3D Floating Damage, Heal & Gold Popups!
        const dmgLayer = document.getElementById('lol-dmg-layer');
        if (dmgLayer) {
          const pops = [];
          for (let i = this.floatTexts.length - 1; i >= 0; i--) {
            const ft = this.floatTexts[i];
            ft.age += 0.08;
            if (ft.age >= ft.maxAge) { this.floatTexts.splice(i, 1); continue; }
            this._projVec.set(ft.x, ft.y + ft.age * 1.8, ft.z).project(this.camera);
            if (this._projVec.z > 1) continue;
            const sx = (this._projVec.x * 0.5 + 0.5) * W;
            const sy = (-this._projVec.y * 0.5 + 0.5) * H;
            const op = Math.max(0, 1 - ft.age / ft.maxAge);
            pops.push(`<div class="lol-fpop ${ft.cls}" style="left:${Math.round(sx)}px;top:${Math.round(sy)}px;opacity:${op.toFixed(2)}">${esc(ft.text)}</div>`);
          }
          dmgLayer.innerHTML = pops.join('');
        }
      }

    _renderMinimap() {
      const cv = document.getElementById('lol-minimap');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      const toM = (x, z) => ({ mx: ((x + MAP_LIM) / (MAP_LIM * 2)) * (W - 12) + 6, my: ((z + MAP_LIM) / (MAP_LIM * 2)) * (H - 12) + 6 });

      ctx.fillStyle = '#0d2219';
      ctx.fillRect(0, 0, W, H);
      // 3 Lanes & River
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 7;
      ctx.strokeRect(12, 12, W - 24, H - 24);
      ctx.beginPath(); ctx.moveTo(12, H - 12); ctx.lineTo(W - 12, 12); ctx.stroke();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(14, 14); ctx.lineTo(W - 14, H - 14); ctx.stroke();

      for (const b of this.bosses) {
        if (!b.alive) continue;
        const p = toM(b.x, b.z);
        ctx.fillStyle = b.id === 'dragon' ? '#f97316' : b.id === 'baron' ? '#a855f7' : b.id === 'blue_buff' ? '#38bdf8' : '#ef4444';
        ctx.beginPath(); ctx.arc(p.mx, p.my, (b.id === 'dragon' || b.id === 'baron') ? 4.5 : 3.2, 0, Math.PI * 2); ctx.fill();
      }
      for (const ih of this.inhibitors) {
        if (!ih.alive) continue;
        const p = toM(ih.x, ih.z);
        ctx.fillStyle = ih.side === 'BLUE' ? '#7dd3fc' : '#fca5a5';
        ctx.fillRect(p.mx - 2, p.my - 2, 4, 4);
      }
      for (const t of this.turrets) {
        if (!t.alive) continue;
        const p = toM(t.x, t.z);
        ctx.fillStyle = t.side === 'BLUE' ? '#38bdf8' : '#ff4655';
        ctx.fillRect(p.mx - 2.5, p.my - 2.5, 5, 5);
      }
      for (const m of this.minions) {
        if (!m.alive) continue;
        const p = toM(m.x, m.z);
        ctx.fillStyle = m.side === 'BLUE' ? '#7dd3fc' : '#fca5a5';
        ctx.fillRect(p.mx - 1.2, p.my - 1.2, 2.4, 2.4);
      }
      for (const c of this.champions.values()) {
        if (!c.alive) continue;
        const p = toM(c.x, c.z);
        ctx.beginPath();
        ctx.arc(p.mx, p.my, c.id === this.myId ? 5.2 : 3.6, 0, Math.PI * 2);
        ctx.fillStyle = c.id === this.myId ? '#facc15' : c.side === 'BLUE' ? '#38bdf8' : '#ff4655';
        ctx.fill();
      }
    }
  }

  global.TBLol3D = { LolEngine };
})(typeof window !== 'undefined' ? window : globalThis);
