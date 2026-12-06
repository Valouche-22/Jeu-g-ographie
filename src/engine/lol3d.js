// ============================================================================
// TERRA BREAKER 3D v15.0 — LEAGUE OF LEGENDS 3D MOBA ENGINE
// Complete 3D Summoner's Rift Mid-Lane ARAM/MOBA: 6 Champions, 24 3D Skills,
// Flash/Heal, Minion Waves, Turrets with Lasers, Nexus, Item Shop, Smart AI,
// Isometric Camera, Right-Click Move + ZQSD, French TTS Champion Select!
// ============================================================================
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist2D(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function esc(s) { return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

  const LANE_HALF_W = 14.5;
  const MAP_HALF_L = 60;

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
      this.mySide = 'BLUE'; // BLUE (South +Z) vs RED (North -Z)
      this.teamSize = 3;
      this.phase = 'CHAMP_SELECT'; // CHAMP_SELECT | LIVE | MATCH_END
      this.matchTime = 0;
      this.waveTimer = 4.0;
      this.blueKills = 0;
      this.redKills = 0;
      this.firstBloodDone = false;

      this.champions = new Map();
      this.minions = [];
      this.turrets = [];
      this.nexuses = {};
      this.projectiles = [];
      this.vfx = [];

      this.keys = new Set();
      this.mouseNdc = { x: 0, y: 0 };
      this.cursorWorld = { x: 0, z: 0 };
      this.camZoom = 22;
      this.shopOpen = false;
      this._hudAccum = 0;
      this._bannerTimeout = null;
      this._lastMatchResult = null;
      this.onQuit = null;
      this.onMatchEnd = null;
    }

    start({ players = [], myId = 'local', teamSize = 3, onQuit = null, onMatchEnd = null } = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined' || !global.TBLolData) return;

      this.running = true;
      this.myId = myId;
      this.teamSize = clamp(parseInt(teamSize, 10) || 3, 1, 5);
      this.onQuit = onQuit;
      this.onMatchEnd = onMatchEnd;
      this.mySide = 'BLUE';
      this.phase = 'CHAMP_SELECT';
      this.matchTime = 0;
      this.waveTimer = 3.0;
      this.blueKills = 0;
      this.redKills = 0;
      this.firstBloodDone = false;
      this.shopOpen = false;

      this._mountDOM();
      this._initThree();
      this._buildRiftMap();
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
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
            else o.material.dispose();
          }
        });
      }
      if (this.renderer) {
        try { this.renderer.dispose(); } catch {}
        this.renderer = null;
      }
      if (this.container) this.container.innerHTML = '';
      this.champions.clear();
      this.minions = [];
      this.turrets = [];
      this.nexuses = {};
      this.projectiles = [];
      this.vfx = [];
      this.keys.clear();
    }

    // ========================================================================
    // HEX-TECH LEAGUE OF LEGENDS DOM & HUD
    // ========================================================================
    _mountDOM() {
      this.container.innerHTML = `
        <div id="lol-canvas-wrap" class="lol-canvas-wrap"></div>
        <div id="lol-hp-layer" class="lol-hp-layer"></div>

        <!-- Top Tactical Match Scoreboard -->
        <header id="lol-top-hud" class="lol-top-hud hidden">
          <div class="lol-score-pill">
            <span class="lol-sc-blue" id="lol-blue-kills">0</span>
            <span class="lol-sc-sep">VS</span>
            <span class="lol-sc-red" id="lol-red-kills">0</span>
          </div>
          <div class="lol-stat-pill" id="lol-kda-pill">0 / 0 • 0 CS</div>
          <div class="lol-stat-pill" id="lol-clock-pill">00:00</div>
          <button type="button" id="btn-lol-quit" class="nav-pill danger">← Salon</button>
        </header>

        <!-- Center Event Announcer (FIRST BLOOD, DOUBLE KILL, TURRET DESTROYED) -->
        <div id="lol-banner" class="lol-banner hidden">
          <div id="lol-banner-sub" class="lol-banner-sub">FAILLE DE L'INVOCATEUR</div>
          <div id="lol-banner-main" class="lol-banner-main">BIENVENUE</div>
        </div>

        <!-- Bottom-Center Hextech Ability & Vitals Bar -->
        <footer id="lol-bottom-hud" class="lol-bottom-hud hidden">
          <div class="lol-champ-card">
            <div class="lol-champ-ico" id="lol-hud-ico">🌪️</div>
            <div class="lol-lv-badge" id="lol-hud-lv">1</div>
          </div>

          <div class="lol-center-panel">
            <div class="lol-skills-row" id="lol-skills-row"></div>
            <div class="lol-bars-wrap">
              <div class="lol-bar hp"><div id="lol-hp-fill" class="lol-bar-fill"></div><span id="lol-hp-txt">620 / 620</span></div>
              <div class="lol-bar mana"><div id="lol-mp-fill" class="lol-bar-fill"></div><span id="lol-mp-txt">100 / 100</span></div>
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

        <!-- Bottom-Right Live Minimap -->
        <div id="lol-minimap-box" class="lol-minimap-box hidden">
          <canvas id="lol-minimap" width="156" height="156"></canvas>
          <div class="lol-minimap-hint">Clic D: Bouger/Attaquer • A/Z/E/R: Sorts • D: Flash • F: Soin • B: Rappel</div>
        </div>

        <!-- Champion Select Overlay (Wait-for-Click + French TTS Voiceline!) -->
        <div id="lol-champ-overlay" class="lol-cs-screen">
          <div class="lol-cs-card">
            <div class="lol-cs-head">
              <div>
                <div class="lol-cs-kicker">LEAGUE OF LEGENDS 3D • FAILLE MID-LANE</div>
                <h2 class="lol-cs-title">CHOISISSEZ VOTRE CHAMPION</h2>
              </div>
              <button type="button" id="btn-lol-abort" class="nav-pill danger">← Salon</button>
            </div>
            <div class="lol-cs-body">
              <div id="lol-cs-grid" class="lol-cs-grid"></div>
              <div id="lol-cs-preview" class="lol-cs-preview">
                <div class="lol-cs-empty">Cliquez sur un Champion à gauche pour écouter sa voix française et voir ses 4 compétences.</div>
              </div>
            </div>
            <div class="lol-cs-footer">
              <div id="lol-cs-quote" class="lol-cs-quote">En attente de votre sélection…</div>
              <button type="button" id="btn-lol-lock" class="lol-lock-btn" disabled>CHOISISSEZ UN CHAMPION</button>
            </div>
          </div>
        </div>

        <!-- Hextech Item Shop Modal [P] -->
        <div id="lol-shop-overlay" class="valo-modal-overlay hidden">
          <div class="lol-shop-card">
            <div class="lol-cs-head">
              <div>
                <div class="lol-cs-kicker">BOUTIQUE HEXTECH [P]</div>
                <h3 class="lol-cs-title">OBJETS LÉGENDAIRES</h3>
              </div>
              <div class="lol-shop-gold">🪙 <span id="lol-shop-gold-val">500</span></div>
              <button type="button" id="btn-lol-close-shop" class="nav-pill">Fermer [P]</button>
            </div>
            <div id="lol-shop-grid" class="lol-shop-grid"></div>
          </div>
        </div>

        <!-- Match End Modal -->
        <div id="lol-end-overlay" class="valo-modal-overlay hidden">
          <div class="valo-end-card">
            <div class="valo-modal-kicker">LEAGUE OF LEGENDS • FIN DE PARTIE</div>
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
    // THREE.JS ISOMETRIC MOBA SCENE & SUMMONER'S RIFT ARENA
    // ========================================================================
    _initThree() {
      const wrap = document.getElementById('lol-canvas-wrap');
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x0c1926);
      this.scene.fog = new THREE.FogExp2(0x0c1926, 0.0085);

      this.camera = new THREE.PerspectiveCamera(44, w / h, 0.5, 220);
      this.camera.position.set(0, 22, 66);
      this.camera.lookAt(0, 0, 48);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      wrap.appendChild(this.renderer.domElement);

      this._raycaster = new THREE.Raycaster();
      this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      this._projVec = new THREE.Vector3();

      this.scene.add(new THREE.HemisphereLight(0xbfe3ff, 0x1d3528, 0.95));
      const sun = new THREE.DirectionalLight(0xfff4d6, 1.35);
      sun.position.set(28, 52, 24);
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

    _buildRiftMap() {
      // Lush Summoner's Rift Meadow Ground
      const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 150),
        new THREE.MeshStandardMaterial({ color: 0x1f4b33, roughness: 0.88 })
      );
      grass.rotation.x = -Math.PI / 2;
      grass.receiveShadow = true;
      this.scene.add(grass);

      // Carved Stone Mid-Lane Path
      const lane = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 118),
        new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.78 })
      );
      lane.rotation.x = -Math.PI / 2;
      lane.position.y = 0.03;
      lane.receiveShadow = true;
      this.scene.add(lane);

      // Glowing Center River Crossing
      const river = new THREE.Mesh(
        new THREE.PlaneGeometry(66, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.35 })
      );
      river.rotation.x = -Math.PI / 2;
      river.position.y = 0.02;
      this.scene.add(river);

      // Stone Lane Trim & Fantasy Pine Trees along Sides
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
      const treeMat = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 });
      for (let z = -52; z <= 52; z += 10) {
        if (Math.abs(z) < 7) continue;
        for (const side of [-1, 1]) {
          const x = side * (LANE_HALF_W + 3.2);
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.6), wallMat);
          pillar.position.set(x - side * 2.2, 1.1, z);
          this.scene.add(pillar);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 2.2, 6), trunkMat);
          trunk.position.set(x + side * 2.5, 1.1, z);
          const crown = new THREE.Mesh(new THREE.ConeGeometry(2.1, 5.2, 7), treeMat);
          crown.position.set(x + side * 2.5, 4.2, z);
          this.scene.add(trunk, crown);
        }
      }

      // Blue Fountain (+56) & Red Fountain (-56)
      for (const side of ['BLUE', 'RED']) {
        const z = side === 'BLUE' ? 56 : -56;
        const hex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
        const pad = new THREE.Mesh(
          new THREE.CircleGeometry(6.2, 24),
          new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
        );
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(0, 0.06, z);
        this.scene.add(pad);
      }

      // Build Both Nexus Crystals (Blue +48, Red -48)
      this.nexuses = {};
      for (const side of ['BLUE', 'RED']) {
        const z = side === 'BLUE' ? 47 : -47;
        const hex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
        const g = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(3.2, 3.8, 1.1, 8),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
        );
        base.position.y = 0.55;
        const crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(2.1, 0),
          new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.75, metalness: 0.3, roughness: 0.15 })
        );
        crystal.position.y = 3.2;
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(2.8, 0.14, 8, 24),
          new THREE.MeshBasicMaterial({ color: hex })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 2.6;
        g.add(base, crystal, ring);
        g.position.set(0, 0, z);
        this.scene.add(g);
        this.nexuses[side] = { id: 'nexus_' + side, side, x: 0, z, hp: 2200, maxHp: 2200, alive: true, radius: 3.4, mesh: g, crystal, ring };
      }

      // Build 4 Turrets (2 Blue at +18, +35 | 2 Red at -18, -35)
      this.turrets = [];
      const turretDefs = [
        { side: 'BLUE', z: 18, tier: 1 },
        { side: 'BLUE', z: 35, tier: 2 },
        { side: 'RED', z: -18, tier: 1 },
        { side: 'RED', z: -35, tier: 2 }
      ];
      for (const td of turretDefs) {
        const hex = td.side === 'BLUE' ? 0x38bdf8 : 0xff4655;
        const g = new THREE.Group();
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.65, 5.4, 8),
          new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
        );
        tower.position.y = 2.7;
        tower.castShadow = true;
        const orb = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.95, 0),
          new THREE.MeshBasicMaterial({ color: hex })
        );
        orb.position.y = 6.2;
        const rangeRing = new THREE.Mesh(
          new THREE.RingGeometry(11.6, 11.9, 36),
          new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
        );
        rangeRing.rotation.x = -Math.PI / 2;
        rangeRing.position.y = 0.06;
        g.add(tower, orb, rangeRing);
        g.position.set(0, 0, td.z);
        this.scene.add(g);
        this.turrets.push({
          id: `turret_${td.side}_${td.tier}`,
          side: td.side,
          x: 0, z: td.z,
          hp: 1200, maxHp: 1200,
          alive: true, radius: 1.8, range: 11.8,
          atkCd: 0, mesh: g, orb
        });
      }
    }

    // ========================================================================
    // CHAMPION SELECT (WAIT-FOR-CLICK + FRENCH TTS VOICELINE!)
    // ========================================================================
    _setupTeams(players) {
      this.champions.clear();
      const champs = global.TBLolData.CHAMPIONS;
      const myInfo = players.find((p) => p.id === this.myId) || { id: this.myId, name: 'INVOCATEUR' };
      this._createChampion({ id: this.myId, name: myInfo.name || 'INVOCATEUR', side: 'BLUE', champId: 'yasuo', isBot: false, idx: 0 });

      let bIdx = 1, rIdx = 0;
      const botNames = ['FAKER BOT', 'CAPS BOT', 'REKKLES BOT', 'HANS SAMA BOT', 'SHOWMAKER BOT', 'CHOVY BOT', 'KERIA BOT', 'GUMYUSI BOT'];
      let bNameIdx = 0;
      while (bIdx < this.teamSize) {
        const c = champs[bIdx % champs.length];
        this._createChampion({ id: `bot_b_${bIdx}`, name: botNames[bNameIdx++ % botNames.length], side: 'BLUE', champId: c.id, isBot: true, idx: bIdx });
        bIdx++;
      }
      while (rIdx < this.teamSize) {
        const c = champs[(rIdx + 1) % champs.length];
        this._createChampion({ id: `bot_r_${rIdx}`, name: botNames[bNameIdx++ % botNames.length], side: 'RED', champId: c.id, isBot: true, idx: rIdx });
        rIdx++;
      }
    }

    _createChampion({ id, name, side, champId, isBot, idx }) {
      const def = global.TBLolData.CHAMPIONS.find((c) => c.id === champId) || global.TBLolData.CHAMPIONS[0];
      const spawnZ = side === 'BLUE' ? 54 : -54;
      const spawnX = (idx - 1) * 3.0;
      const ch = {
        id, name, side, champId: def.id, def, isBot,
        x: spawnX, z: spawnZ, yaw: side === 'BLUE' ? Math.PI : 0,
        moveTarget: null, atkTarget: null,
        level: 1, xp: 0, xpNeed: 120,
        hp: def.hp, maxHp: def.hp,
        mana: def.mana, maxMana: def.mana,
        shield: 0, ad: def.ad, ap: def.ap, speed: def.speed, range: def.range,
        gold: 500, kills: 0, deaths: 0, cs: 0, items: [],
        alive: true, respawnTimer: 0,
        stunTimer: 0, slowTimer: 0, hasteTimer: 0,
        atkCd: 0, cds: { q: 0, w: 0, e: 0, r: 0, d: 0, f: 0 },
        mesh: null
      };
      ch.mesh = this._buildChampionMesh(ch);
      this.champions.set(id, ch);
      return ch;
    }

    _buildChampionMesh(ch) {
      const g = new THREE.Group();
      const col = new THREE.Color(ch.def.color);
      const col2 = new THREE.Color(ch.def.accent2 || '#ffffff');
      const teamHex = ch.side === 'BLUE' ? 0x38bdf8 : 0xff4655;

      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.55, 1.35, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.25 })
      );
      body.position.y = 0.72;
      body.castShadow = true;

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf1c7a0, roughness: 0.5 })
      );
      head.position.y = 1.65;

      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.36, 0.48, 6),
        new THREE.MeshStandardMaterial({ color: col2, roughness: 0.35 })
      );
      crown.position.y = 2.02;

      const weapon = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.16, 1.35),
        new THREE.MeshStandardMaterial({ color: col2, emissive: col, emissiveIntensity: 0.45, metalness: 0.8, roughness: 0.2 })
      );
      weapon.position.set(0.55, 1.0, 0.45);

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.95, 24),
        new THREE.MeshBasicMaterial({ color: teamHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      baseRing.rotation.x = -Math.PI / 2;
      baseRing.position.y = 0.08;

      g.add(body, head, crown, weapon, baseRing);
      g.position.set(ch.x, 0, ch.z);
      this.scene.add(g);
      return g;
    }

    _showChampSelect() {
      const ov = document.getElementById('lol-champ-overlay');
      const grid = document.getElementById('lol-cs-grid');
      const prev = document.getElementById('lol-cs-preview');
      const quoteEl = document.getElementById('lol-cs-quote');
      const lockBtn = document.getElementById('btn-lol-lock');
      if (!ov || !grid) return;

      let chosen = null;
      grid.innerHTML = global.TBLolData.CHAMPIONS.map((c) => `
        <button type="button" class="lol-cs-tile" data-cid="${c.id}" style="--c-col:${c.color}">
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
            lockBtn.textContent = `VERROUILLER ${c.name}`;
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
          if (this.sfx) this.sfx.playAgentEntrance('jett');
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
            me.hp = me.maxHp = c.hp;
            me.mana = me.maxMana = c.mana;
            me.ad = c.ad; me.ap = c.ap; me.speed = c.speed; me.range = c.range;
            me.mesh = this._buildChampionMesh(me);
          }
          if (this.sfx) this.sfx.playAgentLock();
          if (this.voice && c && c.voice) this.voice.speak(c.voice.lockLine, c.voice);
          ov.classList.add('hidden');
          document.getElementById('lol-top-hud')?.classList.remove('hidden');
          document.getElementById('lol-bottom-hud')?.classList.remove('hidden');
          document.getElementById('lol-minimap-box')?.classList.remove('hidden');
          this.phase = 'LIVE';
          this._showBanner('FAILLE DE L\'INVOCATEUR', 'LES SBIRES ARRIVENT !', 2.4);
          this._renderHUD();
        });
      }
    }

    // ========================================================================
    // INPUTS: RIGHT-CLICK MOVE/ATTACK + ZQSD + A/Z/E/R + D(FLASH) + F(HEAL) + P(SHOP)
    // ========================================================================
    _bindInputs() {
      this._onKeyDown = (e) => {
        if (!this.running || this.phase !== 'LIVE') return;
        this.keys.add(e.code);
        if (e.code === 'KeyP') { e.preventDefault(); this._toggleShop(!this.shopOpen); return; }
        if (e.code === 'Escape' && this.shopOpen) { this._toggleShop(false); return; }
        if (this.shopOpen) return;

        if (e.code === 'KeyQ') this._castSkill(this.champions.get(this.myId), 'q', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyW') this._castSkill(this.champions.get(this.myId), 'w', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyE') this._castSkill(this.champions.get(this.myId), 'e', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyR') this._castSkill(this.champions.get(this.myId), 'r', this.cursorWorld.x, this.cursorWorld.z);
        else if (e.code === 'KeyD') this._castSummoner('d');
        else if (e.code === 'KeyF') this._castSummoner('f');
        else if (e.code === 'KeyB') this._recallLocal();
      };
      this._onKeyUp = (e) => this.keys.delete(e.code);

      this._onMouseMove = (e) => {
        if (!this.renderer || !this.camera) return;
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this._raycaster.setFromCamera(this.mouseNdc, this.camera);
        const hit = new THREE.Vector3();
        if (this._raycaster.ray.intersectPlane(this._groundPlane, hit)) {
          this.cursorWorld.x = clamp(hit.x, -LANE_HALF_W, LANE_HALF_W);
          this.cursorWorld.z = clamp(hit.z, -MAP_HALF_L, MAP_HALF_L);
        }
      };

      this._onMouseDown = (e) => {
        if (!this.running || this.phase !== 'LIVE' || this.shopOpen) return;
        if (e.target !== this.renderer.domElement) return;
        this._onMouseMove(e);
        const me = this.champions.get(this.myId);
        if (!me || !me.alive) return;

        // Check if clicking an enemy champion, minion, turret or nexus!
        const target = this._findEnemyNear(this.cursorWorld.x, this.cursorWorld.z, me.side, 2.4);
        if (target) {
          me.atkTarget = target;
          me.moveTarget = null;
          this._spawnRipple(target.x, target.z, 0xff4655);
        } else if (e.button === 2 || e.button === 0) {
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
        this.camZoom = clamp(this.camZoom + Math.sign(e.deltaY) * 1.8, 14, 34);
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
    // ABILITIES (A/Z/E/R), SUMMONER SPELLS (D/F), RECALL (B) & ITEM SHOP (P)
    // ========================================================================
    _castSummoner(key) {
      const me = this.champions.get(this.myId);
      if (!me || !me.alive || me.cds[key] > 0) return;
      if (key === 'd') {
        // FLASH!
        const dx = this.cursorWorld.x - me.x;
        const dz = this.cursorWorld.z - me.z;
        const d = Math.hypot(dx, dz) || 1;
        const dist = Math.min(8.5, d);
        this._spawnBurst(me.x, 1.0, me.z, 0xfacc15, 2.2);
        me.x = clamp(me.x + (dx / d) * dist, -LANE_HALF_W, LANE_HALF_W);
        me.z = clamp(me.z + (dz / d) * dist, -MAP_HALF_L, MAP_HALF_L);
        this._spawnBurst(me.x, 1.0, me.z, 0xfacc15, 2.6);
        me.cds.d = 30;
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (key === 'f') {
        // HEAL!
        me.hp = Math.min(me.maxHp, me.hp + 240);
        me.hasteTimer = 2.0;
        me.cds.f = 28;
        this._spawnBurst(me.x, 1.0, me.z, 0x22c55e, 2.8);
        if (this.sfx) this.sfx.playAbility('heal');
      }
      this._renderHUD();
    }

    _recallLocal() {
      const me = this.champions.get(this.myId);
      if (!me || !me.alive) return;
      me.x = 0; me.z = me.side === 'BLUE' ? 54 : -54;
      me.moveTarget = null; me.atkTarget = null;
      this._spawnBurst(me.x, 1.0, me.z, 0x38bdf8, 3.2);
      if (this.sfx) this.sfx.playAbility('tp');
      this._showBanner('RAPPEL', 'RETOUR À LA FONTAINE', 1.3);
    }

    _castSkill(caster, slot, tx, tz) {
      if (!caster || !caster.alive || caster.stunTimer > 0) return;
      const sk = caster.def.skills[slot];
      if (!sk || caster.cds[slot] > 0) return;
      if (caster.maxMana > 0 && caster.mana < sk.mana) return;

      caster.cds[slot] = sk.cd;
      if (caster.maxMana > 0) caster.mana = Math.max(0, caster.mana - sk.mana);

      const dx = tx - caster.x;
      const dz = tz - caster.z;
      const len = Math.hypot(dx, dz) || 1;
      const dirX = dx / len;
      const dirZ = dz / len;
      caster.yaw = Math.atan2(dirX, dirZ);

      const dmg = Math.round(sk.dmg + caster.ad * 0.45 + caster.ap * 0.75 + (caster.level - 1) * 14);
      const colHex = new THREE.Color(caster.def.color).getHex();

      // Shield / Self-Buff skills
      if (sk.id === 'wind_wall' || sk.id === 'prismatic_barrier' || sk.id === 'courage') {
        caster.shield = Math.max(caster.shield, 180 + caster.level * 22);
        this._spawnBurst(caster.x, 1.1, caster.z, colHex, 3.0);
        if (this.sfx) this.sfx.playAbility('heal');
        return;
      }
      // Dash / Blink skills
      if (sk.id === 'sweeping_blade' || sk.id === 'living_shadow' || sk.id === 'spirit_rush' || sk.id === 'death_mark') {
        const dashD = Math.min(sk.range * 0.85, len);
        caster.x = clamp(caster.x + dirX * dashD, -LANE_HALF_W, LANE_HALF_W);
        caster.z = clamp(caster.z + dirZ * dashD, -MAP_HALF_L, MAP_HALF_L);
        this._spawnBurst(caster.x, 1.0, caster.z, colHex, sk.id === 'death_mark' ? 4.8 : 3.2);
        this._damageAoE(caster, caster.x, caster.z, sk.id === 'death_mark' ? 5.2 : 3.8, dmg, sk.name, 0);
        if (this.sfx) this.sfx.playAbility('dash');
        return;
      }
      // Instant AoE / Spin / Sky-Sword / Tornado Ult
      if (sk.id === 'judgment' || sk.id === 'shadow_slash' || sk.id === 'fox_fire' || sk.id === 'decisive_strike' || sk.id === 'last_breath' || sk.id === 'demacian_justice') {
        const cx = (sk.id === 'last_breath' || sk.id === 'demacian_justice') ? clamp(tx, -LANE_HALF_W, LANE_HALF_W) : caster.x;
        const cz = (sk.id === 'last_breath' || sk.id === 'demacian_justice') ? clamp(tz, -MAP_HALF_L, MAP_HALF_L) : caster.z;
        if (sk.id === 'decisive_strike' || sk.id === 'fox_fire') caster.hasteTimer = 2.4;
        const rad = slot === 'r' ? 5.5 : 4.4;
        this._spawnBurst(cx, 1.2, cz, colHex, rad);
        this._damageAoE(caster, cx, cz, rad, dmg, sk.name, sk.id === 'last_breath' ? 1.2 : 0);
        if (this.sfx) this.sfx.playExplosion(slot === 'r' ? 0 : 12);
        return;
      }
      // Giant Lux Final Spark Laser!
      if (sk.id === 'final_spark') {
        const beamLen = sk.range;
        const beam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, beamLen, 10),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
        );
        beam.rotation.x = Math.PI / 2;
        beam.rotation.z = -Math.atan2(dirX, dirZ);
        beam.position.set(caster.x + dirX * (beamLen / 2), 1.2, caster.z + dirZ * (beamLen / 2));
        this.scene.add(beam);
        this.vfx.push({ mesh: beam, age: 0, maxAge: 0.55, kind: 'fade' });
        for (const e of this._getAllEnemies(caster.side)) {
          const rx = e.x - caster.x; const rz = e.z - caster.z;
          const proj = rx * dirX + rz * dirZ;
          if (proj > 0 && proj < beamLen && Math.abs(rx * dirZ - rz * dirX) < 2.2) {
            this._applyDamage(caster, e, dmg, sk.name);
          }
        }
        if (this.sfx) this.sfx.playExplosion(0);
        return;
      }

      // Skillshot Projectile (Yasuo Q, Lux Q/E, Jinx Q/W/E/R, Ahri Q/E, Zed Q)
      const isUlt = slot === 'r';
      const isCC = sk.id === 'light_binding' || sk.id === 'charm' || sk.id === 'chomp';
      const isAoE = sk.id === 'lucent_singularity' || sk.id === 'fishbones' || sk.id === 'super_mega_rocket' || sk.id === 'chomp';
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(isUlt ? 0.85 : 0.42, 10, 8),
        new THREE.MeshBasicMaterial({ color: colHex })
      );
      mesh.position.set(caster.x, 1.15, caster.z);
      this.scene.add(mesh);
      this.projectiles.push({
        owner: caster, side: caster.side,
        x: caster.x, z: caster.z,
        vx: dirX * (isUlt ? 28 : 22), vz: dirZ * (isUlt ? 28 : 22),
        dmg, stun: isCC ? 1.4 : 0, aoe: isAoE ? (isUlt ? 5.6 : 3.6) : 0,
        hex: colHex, name: sk.name, age: 0, maxAge: (sk.range || 14) / 22, mesh
      });
      if (this.sfx) this.sfx.playAbility(isUlt ? 'tp' : 'dash');
    }

    _toggleShop(open) {
      this.shopOpen = Boolean(open);
      const ov = document.getElementById('lol-shop-overlay');
      if (ov) ov.classList.toggle('hidden', !this.shopOpen);
      if (this.shopOpen) this._renderShop();
    }

    _renderShop() {
      const me = this.champions.get(this.myId);
      const grid = document.getElementById('lol-shop-grid');
      const gEl = document.getElementById('lol-shop-gold-val');
      if (!me || !grid) return;
      if (gEl) gEl.textContent = Math.floor(me.gold);
      grid.innerHTML = global.TBLolData.SHOP_ITEMS.map((it) => {
        const canBuy = me.gold >= it.cost && me.items.length < 6;
        return `<button type="button" class="lol-shop-item ${canBuy ? '' : 'disabled'}" data-it="${it.id}">
          <span class="lsi-ico">${it.icon}</span>
          <div class="lsi-info"><strong>${esc(it.name)}</strong><small>${esc(it.desc)}</small></div>
          <span class="lsi-cost">🪙 ${it.cost}</span>
        </button>`;
      }).join('');
      grid.querySelectorAll('.lol-shop-item').forEach((b) => {
        b.addEventListener('click', () => {
          const it = global.TBLolData.SHOP_ITEMS.find((x) => x.id === b.dataset.it);
          if (!it || me.gold < it.cost || me.items.length >= 6) return;
          me.gold -= it.cost;
          me.items.push(it);
          if (it.ad) me.ad += it.ad;
          if (it.ap) me.ap += it.ap;
          if (it.hp) { me.maxHp += it.hp; me.hp += it.hp; }
          if (it.speed) me.speed += it.speed;
          if (this.sound) this.sound.playClick();
          this._renderShop();
          this._renderHUD();
        });
      });
    }

    // ========================================================================
    // COMBAT, MINION WAVES, TURRETS, AI CHAMPIONS & MAIN 60 FPS LOOP
    // ========================================================================
    _spawnMinionWave() {
      for (const side of ['BLUE', 'RED']) {
        const startZ = side === 'BLUE' ? 42 : -42;
        const hex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
        for (let i = 0; i < 3; i++) {
          const g = new THREE.Mesh(
            new THREE.BoxGeometry(0.75, 0.95, 0.75),
            new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5 })
          );
          const x = (i - 1) * 1.8;
          g.position.set(x, 0.48, startZ);
          this.scene.add(g);
          this.minions.push({
            id: `min_${side}_${Date.now()}_${i}`,
            isMinion: true, side, x, z: startZ,
            hp: 195 + Math.floor(this.matchTime * 0.4), maxHp: 195 + Math.floor(this.matchTime * 0.4),
            ad: 16, range: i === 2 ? 6.5 : 2.2, speed: 4.3, atkCd: 0, alive: true, mesh: g
          });
        }
      }
    }

    _getAllEnemies(mySide) {
      const list = [];
      for (const c of this.champions.values()) if (c.alive && c.side !== mySide) list.push(c);
      for (const m of this.minions) if (m.alive && m.side !== mySide) list.push(m);
      for (const t of this.turrets) if (t.alive && t.side !== mySide) list.push(t);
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

    _damageAoE(caster, x, z, radius, dmg, name, stun = 0) {
      for (const e of this._getAllEnemies(caster.side)) {
        if (dist2D(x, z, e.x, e.z) <= radius) {
          if (stun > 0 && e.stunTimer !== undefined) e.stunTimer = Math.max(e.stunTimer, stun);
          this._applyDamage(caster, e, dmg, name);
        }
      }
    }

    _applyDamage(attacker, victim, rawDmg, srcName = '') {
      if (!victim || !victim.alive) return;
      let dmg = Math.max(1, Math.round(rawDmg));
      if (victim.shield > 0) {
        const absorb = Math.min(victim.shield, dmg);
        victim.shield -= absorb;
        dmg -= absorb;
      }
      victim.hp = Math.max(0, victim.hp - dmg);
      if (victim.hp > 0) return;

      victim.alive = false;
      if (victim.isMinion) {
        this.scene.remove(victim.mesh);
        if (attacker && attacker.gold !== undefined) {
          attacker.gold += 35;
          attacker.cs += 1;
          this._grantXP(attacker, 48);
        }
      } else if (victim.id && victim.id.startsWith('turret_')) {
        this._spawnBurst(victim.x, 3.0, victim.z, 0xf97316, 6.5);
        this.scene.remove(victim.mesh);
        if (attacker && attacker.gold !== undefined) attacker.gold += 300;
        this._showBanner('OBJECTIF', 'TOURELLE DÉTRUITE !', 2.4);
        if (this.sfx) this.sfx.playExplosion(0);
      } else if (victim.id && victim.id.startsWith('nexus_')) {
        this._spawnBurst(victim.x, 3.0, victim.z, 0x38bdf8, 9.0);
        this._finishMatch(victim.side === 'RED' ? 'BLUE' : 'RED');
      } else if (victim.def) {
        // Champion eliminated!
        victim.deaths += 1;
        victim.respawnTimer = 8 + victim.level * 1.2;
        if (victim.mesh) victim.mesh.visible = false;
        this._spawnBurst(victim.x, 1.2, victim.z, 0xff4655, 4.0);
        if (victim.side === 'RED') this.blueKills += 1; else this.redKills += 1;
        if (attacker && attacker.gold !== undefined) {
          attacker.kills += 1;
          attacker.gold += 300;
          this._grantXP(attacker, 150);
          if (!this.firstBloodDone) {
            this.firstBloodDone = true;
            this._showBanner(attacker.name, 'PREMIER SANG !', 2.6);
          } else if (attacker.id === this.myId) {
            this._showBanner(victim.name, 'CHAMPION ÉLIMINÉ !', 2.0);
          }
          if (attacker.id === this.myId && this.sfx) this.sfx.playKill(2);
        }
      }
    }

    _grantXP(ch, amount) {
      if (!ch || !ch.def || ch.level >= 18) return;
      ch.xp += amount;
      while (ch.xp >= ch.xpNeed && ch.level < 18) {
        ch.xp -= ch.xpNeed;
        ch.level += 1;
        ch.xpNeed = Math.round(ch.xpNeed * 1.25);
        ch.maxHp += ch.def.hpPerLv;
        ch.hp += ch.def.hpPerLv;
        ch.ad += ch.def.adPerLv;
        this._spawnBurst(ch.x, 1.4, ch.z, 0xfacc15, 3.2);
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
      }));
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

    _spawnRipple(x, z, hex) {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.25, 0.42, 18),
        new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.09, z);
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.42, kind: 'ring' });
    }

    _spawnBurst(x, y, z, hex, maxScale = 3.0) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 12, 10),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
      );
      m.position.set(x, y, z);
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.42, kind: 'burst', maxScale });
    }

    _spawnLaser(ax, ay, az, bx, by, bz, hex) {
      const dist = Math.hypot(bx - ax, by - ay, bz - az) || 0.1;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.10, dist, 6),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
      );
      m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(bx - ax, by - ay, bz - az).normalize());
      this.scene.add(m);
      this.vfx.push({ mesh: m, age: 0, maxAge: 0.16, kind: 'fade' });
    }

    _showBanner(sub, main, sec = 2.0) {
      const el = document.getElementById('lol-banner');
      if (!el) return;
      document.getElementById('lol-banner-sub').textContent = sub;
      document.getElementById('lol-banner-main').textContent = main;
      el.classList.remove('hidden');
      clearTimeout(this._bannerTimeout);
      this._bannerTimeout = setTimeout(() => el.classList.add('hidden'), sec * 1000);
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      // Rotate Nexus Crystals
      for (const side of ['BLUE', 'RED']) {
        const n = this.nexuses[side];
        if (n && n.crystal) {
          n.crystal.rotation.y += dt * 1.4;
          n.ring.rotation.z -= dt * 1.2;
        }
      }

      if (this.phase === 'LIVE') {
        this.matchTime += dt;
        this.waveTimer -= dt;
        if (this.waveTimer <= 0) {
          this.waveTimer = 20.0;
          this._spawnMinionWave();
        }

        // Update Champions (Local + Smart AI Bots)
        for (const ch of this.champions.values()) {
          ch.gold += dt * 3.5; // Passive LoL Gold!
          if (ch.maxMana > 0) ch.mana = Math.min(ch.maxMana, ch.mana + dt * 9);
          for (const k of Object.keys(ch.cds)) if (ch.cds[k] > 0) ch.cds[k] = Math.max(0, ch.cds[k] - dt);
          if (ch.atkCd > 0) ch.atkCd -= dt;
          if (ch.stunTimer > 0) ch.stunTimer -= dt;
          if (ch.hasteTimer > 0) ch.hasteTimer -= dt;

          if (!ch.alive) {
            ch.respawnTimer -= dt;
            if (ch.respawnTimer <= 0) {
              ch.alive = true;
              ch.hp = ch.maxHp;
              ch.mana = ch.maxMana;
              ch.x = 0; ch.z = ch.side === 'BLUE' ? 54 : -54;
              if (ch.mesh) ch.mesh.visible = true;
            }
            continue;
          }

          // Fountain rapid heal!
          const fZ = ch.side === 'BLUE' ? 56 : -56;
          if (dist2D(ch.x, ch.z, 0, fZ) < 6.5) {
            ch.hp = Math.min(ch.maxHp, ch.hp + ch.maxHp * 0.25 * dt);
            if (ch.maxMana > 0) ch.mana = Math.min(ch.maxMana, ch.mana + ch.maxMana * 0.3 * dt);
          }

          const spd = ch.speed * (ch.hasteTimer > 0 ? 1.38 : 1.0);
          if (ch.stunTimer <= 0) {
            if (!ch.isBot) {
              // Optional ZQSD / WASD direct movement
              let mx = 0, mz = 0;
              if (this.keys.has('ArrowUp')) mz -= 1;
              if (this.keys.has('ArrowDown')) mz += 1;
              if (this.keys.has('ArrowLeft')) mx -= 1;
              if (this.keys.has('ArrowRight')) mx += 1;
              if (mx || mz) {
                const l = Math.hypot(mx, mz);
                ch.x = clamp(ch.x + (mx / l) * spd * dt, -LANE_HALF_W, LANE_HALF_W);
                ch.z = clamp(ch.z + (mz / l) * spd * dt, -MAP_HALF_L, MAP_HALF_L);
                ch.yaw = Math.atan2(mx, mz);
                ch.moveTarget = null;
              } else if (ch.atkTarget && ch.atkTarget.alive) {
                const d = dist2D(ch.x, ch.z, ch.atkTarget.x, ch.atkTarget.z);
                if (d > ch.range) {
                  const dx = ch.atkTarget.x - ch.x, dz = ch.atkTarget.z - ch.z;
                  ch.x = clamp(ch.x + (dx / d) * spd * dt, -LANE_HALF_W, LANE_HALF_W);
                  ch.z = clamp(ch.z + (dz / d) * spd * dt, -MAP_HALF_L, MAP_HALF_L);
                  ch.yaw = Math.atan2(dx, dz);
                } else if (ch.atkCd <= 0) {
                  ch.atkCd = 1 / ch.def.atkSpeed;
                  this._spawnLaser(ch.x, 1.2, ch.z, ch.atkTarget.x, 1.1, ch.atkTarget.z, new THREE.Color(ch.def.color).getHex());
                  this._applyDamage(ch, ch.atkTarget, ch.ad, 'Attaque');
                }
              } else if (ch.moveTarget) {
                const dx = ch.moveTarget.x - ch.x, dz = ch.moveTarget.z - ch.z;
                const d = Math.hypot(dx, dz);
                if (d < 0.35) ch.moveTarget = null;
                else {
                  ch.x = clamp(ch.x + (dx / d) * spd * dt, -LANE_HALF_W, LANE_HALF_W);
                  ch.z = clamp(ch.z + (dz / d) * spd * dt, -MAP_HALF_L, MAP_HALF_L);
                  ch.yaw = Math.atan2(dx, dz);
                }
              }
            } else {
              // Smart AI Champion Logic (retreat if low HP, else farm/fight/push!)
              if (ch.hp < ch.maxHp * 0.25) {
                const dir = ch.side === 'BLUE' ? 1 : -1;
                ch.z = clamp(ch.z + dir * spd * dt, -MAP_HALF_L, MAP_HALF_L);
              } else {
                const tgt = this._findEnemyNear(ch.x, ch.z, ch.side, 16);
                if (tgt) {
                  const d = dist2D(ch.x, ch.z, tgt.x, tgt.z);
                  if (d > ch.range) {
                    ch.x = clamp(ch.x + ((tgt.x - ch.x) / d) * spd * dt, -LANE_HALF_W, LANE_HALF_W);
                    ch.z = clamp(ch.z + ((tgt.z - ch.z) / d) * spd * dt, -MAP_HALF_L, MAP_HALF_L);
                  } else if (ch.atkCd <= 0) {
                    ch.atkCd = 1 / ch.def.atkSpeed;
                    this._spawnLaser(ch.x, 1.2, ch.z, tgt.x, 1.1, tgt.z, new THREE.Color(ch.def.color).getHex());
                    this._applyDamage(ch, tgt, ch.ad, 'Attaque');
                  }
                  if (d < 12 && ch.cds.q <= 0 && Math.random() < dt * 1.2) this._castSkill(ch, 'q', tgt.x, tgt.z);
                  else if (d < 11 && ch.cds.r <= 0 && !tgt.isMinion && Math.random() < dt * 0.6) this._castSkill(ch, 'r', tgt.x, tgt.z);
                } else {
                  const dir = ch.side === 'BLUE' ? -1 : 1;
                  ch.z = clamp(ch.z + dir * spd * 0.72 * dt, -MAP_HALF_L, MAP_HALF_L);
                }
              }
            }
          }
          if (ch.mesh) {
            ch.mesh.position.set(ch.x, 0, ch.z);
            ch.mesh.rotation.y = ch.yaw;
          }
        }

        // Update Minions
        for (let i = this.minions.length - 1; i >= 0; i--) {
          const m = this.minions[i];
          if (!m.alive) { this.minions.splice(i, 1); continue; }
          if (m.atkCd > 0) m.atkCd -= dt;
          const tgt = this._findEnemyNear(m.x, m.z, m.side, 9.5);
          if (tgt) {
            const d = dist2D(m.x, m.z, tgt.x, tgt.z);
            if (d > m.range) {
              m.x += ((tgt.x - m.x) / d) * m.speed * dt;
              m.z += ((tgt.z - m.z) / d) * m.speed * dt;
            } else if (m.atkCd <= 0) {
              m.atkCd = 1.15;
              this._spawnLaser(m.x, 0.7, m.z, tgt.x, 0.9, tgt.z, m.side === 'BLUE' ? 0x38bdf8 : 0xff4655);
              this._applyDamage(m, tgt, m.ad, 'Sbire');
            }
          } else {
            m.z += (m.side === 'BLUE' ? -1 : 1) * m.speed * dt;
          }
          m.mesh.position.set(m.x, 0.48, m.z);
        }

        // Update Turrets (Minions first, then Champions!)
        for (const t of this.turrets) {
          if (!t.alive) continue;
          if (t.orb) t.orb.rotation.y += dt * 2.2;
          if (t.atkCd > 0) { t.atkCd -= dt; continue; }
          let tgt = this.minions.find((m) => m.alive && m.side !== t.side && dist2D(t.x, t.z, m.x, m.z) <= t.range);
          if (!tgt) {
            for (const c of this.champions.values()) {
              if (c.alive && c.side !== t.side && dist2D(t.x, t.z, c.x, c.z) <= t.range) { tgt = c; break; }
            }
          }
          if (tgt) {
            t.atkCd = 1.15;
            this._spawnLaser(t.x, 6.0, t.z, tgt.x, 1.2, tgt.z, t.side === 'BLUE' ? 0x38bdf8 : 0xff4655);
            this._applyDamage(t, tgt, tgt.isMinion ? 85 : 105, 'Tourelle');
          }
        }

        // Update Skillshot Projectiles
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
          const p = this.projectiles[i];
          p.age += dt;
          p.x += p.vx * dt;
          p.z += p.vz * dt;
          p.mesh.position.set(p.x, 1.15, p.z);
          const hit = this._findEnemyNear(p.x, p.z, p.side, 1.6);
          if (hit || p.age >= p.maxAge) {
            if (hit) {
              if (p.aoe > 0) {
                this._spawnBurst(p.x, 1.1, p.z, p.hex, p.aoe);
                this._damageAoE(p.owner, p.x, p.z, p.aoe, p.dmg, p.name, p.stun);
              } else {
                if (p.stun > 0 && hit.stunTimer !== undefined) hit.stunTimer = Math.max(hit.stunTimer, p.stun);
                this._applyDamage(p.owner, hit, p.dmg, p.name);
                this._spawnBurst(p.x, 1.1, p.z, p.hex, 2.0);
              }
            }
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
          }
        }

        // Smooth Isometric Follow Camera on Player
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
        else if (v.kind === 'burst') { v.mesh.scale.setScalar(1 + p * v.maxScale); v.mesh.material.opacity = (1 - p) * 0.75; }
        else if (v.kind === 'fade') { v.mesh.material.opacity = (1 - p) * 0.9; }
        if (v.age >= v.maxAge) {
          this.scene.remove(v.mesh);
          this.vfx.splice(i, 1);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    _renderHUD() {
      const me = this.champions.get(this.myId);
      if (!me) return;
      const bEl = document.getElementById('lol-blue-kills');
      const rEl = document.getElementById('lol-red-kills');
      const kda = document.getElementById('lol-kda-pill');
      const clk = document.getElementById('lol-clock-pill');
      if (bEl) bEl.textContent = String(this.blueKills);
      if (rEl) rEl.textContent = String(this.redKills);
      if (kda) kda.textContent = `${me.kills} / ${me.deaths} • ${me.cs} CS`;
      if (clk) {
        const m = Math.floor(this.matchTime / 60);
        const s = Math.floor(this.matchTime % 60);
        clk.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      }
      const ico = document.getElementById('lol-hud-ico');
      const lv = document.getElementById('lol-hud-lv');
      if (ico) ico.textContent = me.def.icon;
      if (lv) lv.textContent = String(me.level);

      const hpFill = document.getElementById('lol-hp-fill');
      const hpTxt = document.getElementById('lol-hp-txt');
      if (hpFill) hpFill.style.width = `${clamp((me.hp / me.maxHp) * 100, 0, 100)}%`;
      if (hpTxt) hpTxt.textContent = me.alive ? `${Math.ceil(me.hp)} / ${Math.ceil(me.maxHp)}` : `RÉAPPARITION ${Math.ceil(me.respawnTimer)}s`;

      const mpFill = document.getElementById('lol-mp-fill');
      const mpTxt = document.getElementById('lol-mp-txt');
      if (mpFill) mpFill.style.width = me.maxMana > 0 ? `${clamp((me.mana / me.maxMana) * 100, 0, 100)}%` : '100%';
      if (mpTxt) mpTxt.textContent = me.maxMana > 0 ? `${Math.floor(me.mana)} / ${me.maxMana}` : 'SANS MANA';

      const xpFill = document.getElementById('lol-xp-fill');
      if (xpFill) xpFill.style.width = `${clamp((me.xp / me.xpNeed) * 100, 0, 100)}%`;

      const gEl = document.getElementById('lol-gold-val');
      if (gEl) gEl.textContent = String(Math.floor(me.gold));

      const skRow = document.getElementById('lol-skills-row');
      if (skRow) {
        const sks = ['q', 'w', 'e', 'r'].map((k) => {
          const s = me.def.skills[k];
          const cd = me.cds[k] || 0;
          return `<div class="lol-sk-btn ${cd > 0 ? 'on-cd' : ''} ${k === 'r' ? 'ult' : ''}">
            <span class="lsk-key">${s.key}</span><span class="lsk-ico">${s.icon}</span>
            ${cd > 0 ? `<span class="lsk-cd">${Math.ceil(cd)}</span>` : ''}
          </div>`;
        }).join('');
        const sumD = `<div class="lol-sk-btn sum ${me.cds.d > 0 ? 'on-cd' : ''}"><span class="lsk-key">D</span><span class="lsk-ico">⚡</span>${me.cds.d > 0 ? `<span class="lsk-cd">${Math.ceil(me.cds.d)}</span>` : ''}</div>`;
        const sumF = `<div class="lol-sk-btn sum ${me.cds.f > 0 ? 'on-cd' : ''}"><span class="lsk-key">F</span><span class="lsk-ico">💚</span>${me.cds.f > 0 ? `<span class="lsk-cd">${Math.ceil(me.cds.f)}</span>` : ''}</div>`;
        skRow.innerHTML = sks + sumD + sumF;
      }

      const itGrid = document.getElementById('lol-items-grid');
      if (itGrid) {
        itGrid.innerHTML = Array.from({ length: 6 }, (_, i) => {
          const it = me.items[i];
          return `<div class="lol-item-slot">${it ? it.icon : ''}</div>`;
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
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) return;
        const pct = clamp((hp / maxHp) * 100, 0, 100);
        bars.push(`<div class="lol-fhp ${cls}" style="left:${Math.round(sx)}px;top:${Math.round(sy)}px">${label ? `<div class="lfhp-lbl">${esc(label)}</div>` : ''}<div class="lfhp-tr"><div class="lfhp-fl" style="width:${pct}%"></div></div></div>`);
      };
      for (const c of this.champions.values()) {
        if (!c.alive) continue;
        addBar(c.x, 2.7, c.z, c.hp, c.maxHp, `${c.def.name} (N.${c.level})`, c.side === 'BLUE' ? 'ally' : 'enemy');
      }
      for (const t of this.turrets) if (t.alive) addBar(t.x, 7.2, t.z, t.hp, t.maxHp, 'TOURELLE', t.side === 'BLUE' ? 'ally' : 'enemy');
      for (const side of ['BLUE', 'RED']) {
        const n = this.nexuses[side];
        if (n && n.alive) addBar(n.x, 5.4, n.z, n.hp, n.maxHp, 'NEXUS', side === 'BLUE' ? 'ally' : 'enemy');
      }
      layer.innerHTML = bars.join('');
    }

    _renderMinimap() {
      const cv = document.getElementById('lol-minimap');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      ctx.fillStyle = '#0c1d18';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155';
      ctx.fillRect(W * 0.38, 6, W * 0.24, H - 12);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, H * 0.46, W, H * 0.08);

      const toM = (x, z) => ({ mx: W / 2 + (x / LANE_HALF_W) * (W * 0.22), my: ((z + MAP_HALF_L) / (MAP_HALF_L * 2)) * (H - 12) + 6 });
      for (const t of this.turrets) {
        if (!t.alive) continue;
        const p = toM(t.x, t.z);
        ctx.fillStyle = t.side === 'BLUE' ? '#38bdf8' : '#ff4655';
        ctx.fillRect(p.mx - 3, p.my - 3, 6, 6);
      }
      for (const m of this.minions) {
        if (!m.alive) continue;
        const p = toM(m.x, m.z);
        ctx.fillStyle = m.side === 'BLUE' ? '#7dd3fc' : '#fca5a5';
        ctx.fillRect(p.mx - 1.5, p.my - 1.5, 3, 3);
      }
      for (const c of this.champions.values()) {
        if (!c.alive) continue;
        const p = toM(c.x, c.z);
        ctx.beginPath();
        ctx.arc(p.mx, p.my, c.id === this.myId ? 5 : 3.8, 0, Math.PI * 2);
        ctx.fillStyle = c.id === this.myId ? '#facc15' : c.side === 'BLUE' ? '#38bdf8' : '#ff4655';
        ctx.fill();
      }
    }
  }

  global.TBLol3D = { LolEngine };
})(typeof window !== 'undefined' ? window : globalThis);
