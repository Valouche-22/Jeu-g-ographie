// ============================================================================
// TERRA BREAKER 3D v12.1 — VALORANT VÉLOCITÉ FULL 3D FIRST-PERSON SHOOTER
// Authoritative Host Sync, Deterministic Teams/Spawns, Real Hitboxes & Damage,
// Full 3D Held & Planted Spike + 3D HUD Waypoints, Dynamic Crosshair & Sparks,
// 2 Sunlit Ascent-Style Mediterranean Maps (VENEZIA & SOLARIS), 16 Weapons,
// 5 Playable Agents (20 3D Abilities), & 1v1 to 5v5 Multiplayer + Tactical AI!
// ============================================================================
(function (global) {
  'use strict';

  const EYE_H = 1.66;
  const CROUCH_H = 1.12;
  const PLAYER_R = 0.44;
  const GRAVITY = 24.0;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function dist2D(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  class ValorantEngine {
    constructor(containerEl, soundManager) {
      this.container = containerEl;
      this.sound = soundManager;
      this.sfx = global.TBValoAudio ? new global.TBValoAudio.ValoAudio(soundManager) : null;
      this.voice = global.TBValoAudio && global.TBValoAudio.ValoVoice ? new global.TBValoAudio.ValoVoice(soundManager) : null;
      this.agentStage3d = null;
      this.running = false;
      this._rafId = null;
      this._lastTime = 0;

      // Callbacks wired by app-ui / game.js
      this.onNetOut = null;
      this.onMatchEnd = null;
      this.onQuit = null;

      // Match & authoritative sync state
      this.isHost = true;
      this.hostId = 'local';
      this.myId = 'local';
      this.mapDef = null;
      this.teamSize = 3;
      this.botDiff = 'normal';
      this.phase = 'AGENT_SELECT'; // AGENT_SELECT | BUY | LIVE | ROUND_END | MATCH_END
      this.phaseTimer = 0;
      this.roundNum = 0;
      this.atkScore = 0;
      this.defScore = 0;
      this.swapped = false;
      this.mySide = 'ATK';
      this.lockedHumans = new Set();
      this.humanIds = [];
      this._lastMatchResult = null;

      // Actors, world geometry & VFX
      this.actors = new Map();
      this.solidBoxes = [];
      this.ramps = [];
      this.buyBarrierMeshes = [];
      this.iceWalls = [];
      this.smokes = [];
      this.zones = [];
      this.projectiles = [];
      this.tracers = [];
      this.explosions = [];
      this.sparks = [];
      this.teleporters = [];
      this.pings = [];
      this.sonarDomes = [];
      this.combatLog = new Map();

      // Spike state
      this.spike = {
        state: 'CARRIED', // CARRIED | DROPPED | PLANTED | DEFUSED | DETONATED
        carrierId: null,
        x: 0, y: 0, z: 0,
        siteId: null,
        timer: 45,
        beepAccum: 0,
        defuseProgress: 0,
        halfDefused: false,
        mesh: null,
        core: null,
        ring: null,
        beam: null,
        light: null
      };

      // Local FPS controls & feel
      this.keys = new Set();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.isMobileTouch = false;
      this.pointerLocked = false;
      this.mouseDown = false;
      this.adsActive = false;
      this.shopOpen = false;
      this.menuOpen = false;
      this.scoreboardOpen = false;
      this.sensitivity = 0.0021;
      this.crosshairColor = '#00FF9C';
      this.recoilPitch = 0;
      this.recoilYaw = 0;
      this.fireCooldown = 0;
      this.reloadTimer = 0;
      this._reloadDur = 1.6;
      this._reloadMidDone = false;
      this.equipAnim = 0;
      this.inspectAnim = 0;
      this.knifeSlashAnim = 0;
      this.knifeSlashDir = 1;
      this.castAnim = 0;
      this.stepAccum = 0;
      this.blindAlpha = 0;
      this.damageAlpha = 0;
      this.smokeAlpha = 0;
      this.hitmarkerTimer = 0;
      this.hitmarkerHS = false;
      this.plantHold = 0;
      this.defuseHold = 0;
      this._plantTickAccum = 0;
      this.activeSatchel = null;
      this.phoenixAnchor = null;
      this.phoenixUltTimer = 0;
      this.chamberAnchor = null;
      this.empressTimer = 0;
      this.neonSprintTimer = 0;
      this.revealTimer = 0;
      this.jettKnivesActive = false;
      this.jettKnivesCount = 0;
      this.tpCooldown = 0;
      this._netSendAccum = 0;
      this._hostSyncAccum = 0;
      this._hudAccum = 0;
      this._multiKill = 0;
      this._lastViewWeapon = null;
      this._spectatedId = null;
      this._spectateIdx = 0;

      this._ray = null;
      this._projVec = null;
    }

    // ========================================================================
    // LAUNCH & CLEAN SHUTDOWN
    // ========================================================================
    start({
      mapId = 'venezia',
      teamSize = 3,
      botDiff = 'normal',
      players = [],
      hostId = null,
      myId = 'local',
      isHost = true,
      onNetOut = null,
      onMatchEnd = null,
      onQuit = null
    } = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined' || !global.TBValoData) return;

      this.running = true;
      this.isHost = Boolean(isHost);
      this.myId = myId;
      this.hostId = hostId || (isHost ? myId : null);
      this.teamSize = clamp(parseInt(teamSize, 10) || 3, 1, 5);
      this.botDiff = botDiff || 'normal';
      this.onNetOut = onNetOut;
      this.onMatchEnd = onMatchEnd;
      this.onQuit = onQuit;
      this.mapDef = global.TBValoData.MAPS[mapId] || global.TBValoData.MAPS.venezia;

      this.roundNum = 0;
      this.atkScore = 0;
      this.defScore = 0;
      this.swapped = false;
      this.phase = 'AGENT_SELECT';
      this.phaseTimer = 15.0;
      this.lockedHumans.clear();
      this._lastMatchResult = null;
      this._lastViewWeapon = null;

      this._ray = new THREE.Raycaster();
      this._ray.layers.enable(0);
      this._ray.layers.enable(2); // Layer 2 = invisible-to-self local hitbox!
      this._projVec = new THREE.Vector3();

      this._mountDOM();
      this._initThree();
      this._buildMap();
      this._buildViewmodel();
      this._setupActors(players);
      this._bindInputs();
      this._showAgentSelect();

      this._lastTime = performance.now();
      this._tick();
    }

    stop() {
      this.running = false;
      if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
      clearTimeout(this._bannerTimeout);
      clearTimeout(this._killBannerTimeout);
      clearTimeout(this._dmgPopTimeout);
      clearTimeout(this._lockStartTimeout);
      if (this.agentStage3d) { this.agentStage3d.stop(); this.agentStage3d = null; }
      if (this.voice) this.voice.stop();
      this._unbindInputs();
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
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
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch {}
      if (this.container) this.container.innerHTML = '';
      this.actors.clear();
      this.solidBoxes = [];
      this.ramps = [];
      this.buyBarrierMeshes = [];
      this.iceWalls = [];
      this.smokes = [];
      this.zones = [];
      this.projectiles = [];
      this.tracers = [];
      this.explosions = [];
      this.sparks = [];
      this.teleporters = [];
      this.pings = [];
      this.sonarDomes = [];
      this.combatLog = new Map();
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.isMobileTouch = Boolean(
        (global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice()) ||
        (typeof window !== 'undefined' && window.innerWidth <= 900)
      );
      this.shopOpen = false;
      this.menuOpen = false;
      this.scoreboardOpen = false;
      // Request landscape orientation automatically on mobile phones for pro FPS ergonomics!
      try {
        if (this.isMobileTouch && screen.orientation && screen.orientation.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } catch {}
      this.pointerLocked = false;
      this.mouseDown = false;
      this.adsActive = false;
    }

    // ========================================================================
    // DOM SHELL: FULL VALORANT TACTICAL HUD, 3D MARKERS, SHOP, AGENT & END UI
    // ========================================================================
    _mountDOM() {
      this.container.innerHTML = `
        <div id="valo-canvas-wrap" class="valo-canvas-wrap"></div>

        <!-- 3D-Projected World Markers (Site A, Site B, Dropped/Planted Spike, Tactical Ping!) -->
        <div id="valo-world-markers" class="valo-world-markers">
          <div id="vm-site-a" class="valo-wmark site hidden"><span class="vwm-badge">A</span><span class="vwm-dist"></span></div>
          <div id="vm-site-b" class="valo-wmark site hidden"><span class="vwm-badge">B</span><span class="vwm-dist"></span></div>
          <div id="vm-spike" class="valo-wmark spike hidden"><span class="vwm-badge">⚡ SPIKE</span><span class="vwm-dist"></span></div>
          <div id="vm-ping" class="valo-wmark ping hidden"><span class="vwm-badge">📍 PING</span><span class="vwm-dist"></span></div>
        </div>

        <!-- Flashbang, Damage, Inside-Smoke Fog, Agent Aura & Sniper Scope -->
        <div id="valo-smoke-fx" class="valo-fx-layer valo-smoke-fx"></div>
        <div id="valo-aura-fx" class="valo-fx-layer valo-aura-fx"></div>
        <div id="valo-blind-fx" class="valo-fx-layer"></div>
        <div id="valo-dmg-fx" class="valo-fx-layer valo-dmg-fx"></div>
        <div id="valo-combat-report" class="valo-combat-report hidden"></div>
        <div id="valo-scope-fx" class="valo-scope hidden">
          <div class="valo-scope-h"></div>
          <div class="valo-scope-v"></div>
          <div class="valo-scope-dot"></div>
        </div>

        <!-- Center Dynamic Crosshair + Hitmarker + Damage Popup -->
        <div id="valo-crosshair" class="valo-crosshair">
          <span class="vc-l"></span><span class="vc-r"></span>
          <span class="vc-t"></span><span class="vc-b"></span>
          <span class="vc-dot"></span>
          <div id="valo-hitmarker" class="valo-hitmarker"></div>
          <div id="valo-dmg-pop" class="valo-dmg-pop hidden"></div>
        </div>

        <!-- Spike Action Prompt, Progress Bar, Spectator & Kill Banner -->
        <div id="valo-action-prompt" class="valo-action-prompt hidden"></div>
        <div id="valo-progress-wrap" class="valo-progress-wrap hidden">
          <div id="valo-progress-lbl" class="valo-progress-lbl">POSE DU SPIKE...</div>
          <div class="valo-progress-track">
            <div class="valo-progress-half"></div>
            <div id="valo-progress-fill" class="valo-progress-fill"></div>
          </div>
        </div>
        <div id="valo-kill-banner" class="valo-kill-banner hidden">
          <div class="vkb-skull">☠</div>
          <div id="valo-kill-title" class="vkb-title">ÉLIMINATION</div>
          <div id="valo-kill-sub" class="vkb-sub"></div>
        </div>
        <div id="valo-spec-banner" class="valo-spec-banner hidden"></div>

        <!-- Top Tactical Scoreboard & Timer -->
        <div id="valo-top-hud" class="valo-top-hud">
          <div class="valo-team-box atk">
            <span class="valo-team-lbl">ATK</span>
            <span id="valo-score-atk" class="valo-score-num">0</span>
            <div id="valo-pips-atk" class="valo-alive-pips"></div>
          </div>
          <div class="valo-clock-box">
            <div id="valo-phase-lbl" class="valo-phase-lbl">PRÉPARATION</div>
            <div id="valo-timer-val" class="valo-timer-val">--:--</div>
          </div>
          <div class="valo-team-box def">
            <div id="valo-pips-def" class="valo-alive-pips"></div>
            <span id="valo-score-def" class="valo-score-num">0</span>
            <span class="valo-team-lbl">DEF</span>
          </div>
        </div>

        <!-- Top-Left Live Tactical Minimap -->
        <div class="valo-minimap-box">
          <canvas id="valo-minimap" width="168" height="168"></canvas>
          <div id="valo-map-name" class="valo-map-tag">${esc(this.mapDef.name)} • VÉLOCITÉ</div>
        </div>

        <!-- Top-Right Kill Feed -->
        <div id="valo-killfeed" class="valo-killfeed"></div>

        <!-- Round Announcement Banner -->
        <div id="valo-banner" class="valo-banner hidden">
          <div id="valo-banner-sub" class="valo-banner-sub">MANCHE 1</div>
          <div id="valo-banner-main" class="valo-banner-main">PHASE D'ACHAT</div>
        </div>

        <!-- Bottom Tactical HUD (HP/Shield | Abilities C A(Q) E X | Weapon/Ammo/Spike) -->
        <div class="valo-bottom-hud">
          <div class="valo-vitals">
            <div class="valo-vitals-top">
              <span id="valo-agent-badge" class="valo-agent-badge">💨 JETT</span>
              <span id="valo-spike-status" class="valo-spike-pill hidden">⚡ SPIKE</span>
            </div>
            <div class="valo-hp-row">
              <span class="valo-shield-box">🛡️ <strong id="valo-ap-val">0</strong></span>
              <span class="valo-hp-box" id="valo-hp-box">❤️ <strong id="valo-hp-val">100</strong></span>
            </div>
            <div class="valo-creds-row">¤ <strong id="valo-creds-val">800</strong> • <span id="valo-buy-hint" class="valo-key-hint">[B] Boutique</span></div>
          </div>

          <div id="valo-abilities-bar" class="valo-abilities-bar"></div>

          <div class="valo-weapon-box">
            <div id="valo-weapon-name" class="valo-weapon-name">CLASSIC</div>
            <div class="valo-ammo-row">
              <span id="valo-ammo-mag" class="valo-ammo-mag">12</span>
              <span class="valo-ammo-sep">/</span>
              <span id="valo-ammo-res" class="valo-ammo-res">36</span>
            </div>
            <div class="valo-slots-row">
              <span id="valo-slot-1" class="valo-slot">[1] —</span>
              <span id="valo-slot-2" class="valo-slot active">[2] Classic</span>
              <span id="valo-slot-3" class="valo-slot">[3] Couteau</span>
              <span id="valo-slot-4" class="valo-slot valo-slot-spike hidden">[4] ⚡ SPIKE</span>
            </div>
          </div>
        </div>

        <!-- Click-to-Lock Hint -->
        <div id="valo-lock-hint" class="valo-lock-hint hidden">
          Cliquez pour viser • <strong>ZQSD</strong> Bouger • <strong>[B]</strong> Boutique • <strong>[Y]</strong> Inspecter • <strong>[Z]</strong> Ping • <strong>[C/A/E/X]</strong> Sorts • <strong>[ECHAP]</strong> Menu
        </div>

        <!-- Authentic Fullscreen Valorant 3D Agent Select Overlay -->
        <div id="valo-agent-overlay" class="valo-as-screen">
          <div id="valo-as-stage" class="valo-as-stage"></div>
          <div id="valo-as-watermark" class="valo-as-watermark">JETT</div>
          <div class="valo-as-vignette"></div>

          <!-- Top Tactical Header & Countdown -->
          <header class="valo-as-top">
            <div class="valo-as-map-box">
              <div class="valo-as-map-kicker">MODE VÉLOCITÉ • 1ER À 5</div>
              <div class="valo-as-map-name">${esc(this.mapDef.name)}</div>
            </div>
            <div class="valo-as-clock-wrap">
              <div id="valo-side-pill" class="valo-side-pill atk">⚔️ ATTAQUE</div>
              <div id="valo-as-timer" class="valo-as-timer">PRÊT</div>
            </div>
            <button type="button" id="btn-valo-abort-select" class="nav-pill danger">← Salon</button>
          </header>

          <!-- Left Valorant Team Squad Column -->
          <aside class="valo-as-left">
            <div class="valo-as-sec-lbl">VOTRE ÉQUIPE</div>
            <div id="valo-as-squad" class="valo-as-squad"></div>
            <div id="valo-teams-preview" class="valo-as-enemy-strip"></div>
          </aside>

          <!-- Right Valorant Agent Dossier & 4 Skills -->
          <aside id="valo-agent-preview" class="valo-as-right"></aside>

          <!-- Center-Bottom French Voiceline Subtitle, LOCK IN Button & 10-Agent Portrait Grid -->
          <footer class="valo-as-bottom">
            <div id="valo-as-quote" class="valo-as-quote">« Regardez bien… c'est moi qui mène la danse ! »</div>
            <div class="valo-as-lock-row">
              <button type="button" id="btn-valo-lock-agent" class="valo-lock-btn">
                <span>VERROUILLER</span>
              </button>
              <button type="button" id="btn-valo-replay-anim" class="valo-replay-btn" title="Rejouer l'animation 3D et la voix">🔊</button>
            </div>
            <div id="valo-agent-grid" class="valo-as-grid"></div>
          </footer>
        </div>

        <!-- Valorant Tactical Buy Menu [B] -->
        <div id="valo-shop-overlay" class="valo-modal-overlay hidden">
          <div class="valo-shop-card">
            <div class="valo-shop-head">
              <div>
                <div class="valo-modal-kicker">BOUTIQUE TACTIQUE [B] • VÉLOCITÉ</div>
                <h3 class="valo-shop-title">ARSENAL &amp; COMPÉTENCES</h3>
              </div>
              <div class="valo-shop-creds">¤ <span id="valo-shop-creds-val">800</span></div>
              <button type="button" id="btn-valo-close-shop" class="nav-pill">Fermer [B]</button>
            </div>
            <div id="valo-shop-grid" class="valo-shop-grid"></div>
          </div>
        </div>

        <!-- Pause / Crosshair / Sensitivity Menu [ESC] -->
        <div id="valo-menu-overlay" class="valo-modal-overlay hidden">
          <div class="valo-pause-card">
            <h3 class="valo-shop-title" style="margin-bottom:12px">MENU TACTIQUE</h3>
            <div class="valo-pause-group">
              <label>Sensibilité souris : <span id="valo-sens-lbl">1.0</span></label>
              <input id="valo-sens-slider" type="range" min="0.3" max="2.5" step="0.1" value="1.0" class="music-slider" />
            </div>
            <div class="valo-pause-group">
              <label>Couleur du Crosshair</label>
              <div class="valo-ch-colors">
                <button type="button" data-ch="#00FF9C" style="background:#00FF9C"></button>
                <button type="button" data-ch="#FFFFFF" style="background:#FFFFFF"></button>
                <button type="button" data-ch="#38BDF8" style="background:#38BDF8"></button>
                <button type="button" data-ch="#FACC15" style="background:#FACC15"></button>
                <button type="button" data-ch="#FF3B30" style="background:#FF3B30"></button>
              </div>
            </div>
            <div class="valo-controls-legend">
              <strong>ZQSD / WASD</strong> Déplacer • <strong>SHIFT</strong> Marcher • <strong>CTRL</strong> S'accroupir • <strong>ESPACE</strong> Sauter<br/>
              <strong>Clic G</strong> Tirer • <strong>Clic D</strong> Viser/Zoom • <strong>[R]</strong> Recharger • <strong>[Y]</strong> Inspecter l'arme • <strong>[Z]</strong> Ping 3D<br/>
              <strong>[B]</strong> Boutique • <strong>[F]</strong> Prêt (Solo) • <strong>[C / A(Q) / E / X]</strong> Sorts • <strong>[4 / E]</strong> Spike
            </div>
            <div style="display:flex;gap:10px;margin-top:16px">
              <button type="button" id="btn-valo-resume" class="btn-lime" style="flex:1">Reprendre la partie</button>
              <button type="button" id="btn-valo-quit" class="nav-pill danger">Quitter au salon</button>
            </div>
          </div>
        </div>

        <!-- Match End Valorant Scoreboard Overlay -->
        <div id="valo-end-overlay" class="valo-modal-overlay hidden">
          <div class="valo-end-card">
            <div id="valo-end-kicker" class="valo-modal-kicker">MATCH TERMINÉ • VÉLOCITÉ</div>
            <h2 id="valo-end-title" class="valo-end-title">VICTOIRE</h2>
            <div id="valo-end-score" class="valo-end-score">5 — 2</div>
            <div id="valo-end-table" class="valo-end-table"></div>
            <div class="valo-agent-footer" style="margin-top:18px">
              <button type="button" id="btn-valo-rematch" class="btn-lime hidden">Rejouer une partie ▶</button>
              <button type="button" id="btn-valo-end-lobby" class="nav-pill" style="flex:1;justify-content:center">Retourner au salon</button>
            </div>
          </div>
        </div>

        <!-- Tab Scoreboard -->
        <div id="valo-tab-board" class="valo-tab-board hidden"></div>

        <!-- MOBILE PORTRAIT -> LANDSCAPE ROTATE PROMPT (Hidden in landscape & on PC!) -->
        <div id="valo-rotate-overlay" class="valo-rotate-overlay" aria-live="polite">
          <div class="valo-rotate-card">
            <div class="valo-rotate-ico">📱↻</div>
            <div class="valo-rotate-title">MODE PAYSAGE REQUIS</div>
            <p class="valo-rotate-sub">Tourne ton téléphone à l'horizontale pour jouer à Valorant 3D avec les commandes FPS complètes.</p>
            <button type="button" id="btn-valo-rotate-dismiss" class="nav-pill" style="margin-top:8px">Continuer quand même</button>
          </div>
        </div>

        <!-- DEDICATED MOBILE FPS TOUCH CONTROLS (Strictly hidden on PC desktop!) -->
        <div id="valo-touch-controls" class="valo-touch-controls" aria-label="Commandes tactiles FPS">
          <!-- Full Left-Half Brawl Stars Floating Move Zone + Right-Half Aim/Tap-to-Fire Zone -->
          <div id="valo-touch-move-zone" class="valo-touch-move-zone"></div>
          <div id="valo-touch-look" class="valo-touch-look"></div>
          <!-- Dynamic Floating Brawl-Stars Joystick (appears wherever left thumb touches!) -->
          <div id="valo-touch-stick" class="valo-touch-stick is-floating">
            <div class="valo-t-ring"></div>
            <div id="valo-touch-knob" class="valo-t-knob"></div>
          </div>
          <!-- Clean Compact Top-Left Mobile Vitals Pill (replaces bulky desktop bottom HUD!) -->
          <div id="valo-mob-vitals" class="valo-mob-vitals">
            <span>❤️ <strong id="valo-mob-hp">100</strong></span>
            <span>🛡️ <strong id="valo-mob-ap">0</strong></span>
            <span>🔫 <strong id="valo-mob-ammo">12/36</strong></span>
            <span class="vm-cr">¤ <strong id="valo-mob-creds">800</strong></span>
          </div>
          <div class="valo-touch-top-utils">
            <button type="button" id="valo-touch-shop" class="valo-t-mini" title="Boutique">🛒</button>
            <button type="button" id="valo-touch-tab" class="valo-t-mini" title="Scores">📊</button>
            <button type="button" id="valo-touch-menu" class="valo-t-mini danger" title="Menu / Quitter">⚙</button>
          </div>
          <!-- Left auxiliary cluster: Left Fire + Crouch -->
          <div class="valo-touch-left-wrap">
            <div class="valo-t-left-row">
              <button type="button" id="valo-touch-fire-l" class="valo-t-btn fire-l">🔫<span>TIR</span></button>
              <button type="button" id="valo-touch-crouch" class="valo-t-btn">⬇️<span>BAISSER</span></button>
            </div>
          </div>
          <!-- Center-bottom Abilities & Weapons Strip -->
          <div class="valo-touch-center-strip">
            <div class="valo-t-ab-row">
              <button type="button" class="valo-t-chip" data-valo-key="KeyC">C</button>
              <button type="button" class="valo-t-chip" data-valo-key="KeyQ">Q</button>
              <button type="button" class="valo-t-chip" data-valo-key="KeyE">E</button>
              <button type="button" class="valo-t-chip ult" data-valo-key="KeyX">X★</button>
            </div>
            <div class="valo-t-wp-row">
              <button type="button" class="valo-t-chip wp" data-valo-key="Digit1">1</button>
              <button type="button" class="valo-t-chip wp" data-valo-key="Digit2">2</button>
              <button type="button" class="valo-t-chip wp" data-valo-key="Digit3">🔪</button>
              <button type="button" class="valo-t-chip wp" data-valo-key="Digit4">⚡</button>
            </div>
          </div>
          <!-- Right thumb cluster: Spike / Reload / ADS / Jump / Primary Fire -->
          <div class="valo-touch-actions">
            <div class="valo-t-row">
              <button type="button" id="valo-touch-use" class="valo-t-btn">⚡<span>SPIKE</span></button>
              <button type="button" id="valo-touch-reload" class="valo-t-btn">🔄<span>RECH</span></button>
              <button type="button" id="valo-touch-ads" class="valo-t-btn">🎯<span>VISER</span></button>
            </div>
            <div class="valo-t-row">
              <button type="button" id="valo-touch-jump" class="valo-t-btn jump">⬆️<span>SAUT</span></button>
              <button type="button" id="valo-touch-fire" class="valo-t-btn fire">🔫<span>TIRER</span></button>
            </div>
          </div>
        </div>
      `;

      this._bindMobileTouchFPS();

      // Bind modal UI buttons
      document.getElementById('btn-valo-close-shop')?.addEventListener('click', () => this._toggleShop(false));
      document.getElementById('btn-valo-resume')?.addEventListener('click', () => {
        this._toggleMenu(false);
        this._requestPointerLock();
      });
      document.getElementById('btn-valo-quit')?.addEventListener('click', () => {
        if (this.onQuit) this.onQuit();
      });
      document.getElementById('btn-valo-abort-select')?.addEventListener('click', () => {
        if (this.onQuit) this.onQuit();
      });
      document.getElementById('btn-valo-end-lobby')?.addEventListener('click', () => {
        if (this.onMatchEnd && this._lastMatchResult) this.onMatchEnd(this._lastMatchResult, false);
        else if (this.onQuit) this.onQuit();
      });
      document.getElementById('btn-valo-rematch')?.addEventListener('click', () => {
        if (this.onMatchEnd && this._lastMatchResult) this.onMatchEnd(this._lastMatchResult, true);
      });
      document.getElementById('valo-sens-slider')?.addEventListener('input', (e) => {
        const mult = parseFloat(e.target.value) || 1.0;
        this.sensitivity = 0.0021 * mult;
        const lbl = document.getElementById('valo-sens-lbl');
        if (lbl) lbl.textContent = mult.toFixed(1);
      });
      this.container.querySelectorAll('[data-ch]').forEach((b) => {
        b.addEventListener('click', () => {
          this.crosshairColor = b.dataset.ch;
          this._applyCrosshairStyle();
        });
      });
      this._applyCrosshairStyle();
    }

    _applyCrosshairStyle() {
      const ch = document.getElementById('valo-crosshair');
      if (ch) ch.style.setProperty('--vc-col', this.crosshairColor);
    }

    // ========================================================================
    // THREE.JS RENDERER, SUNLIT MEDITERRANEAN SKY & ARCHITECTURAL MAP BUILDER
    // ========================================================================
    _initThree() {
      const wrap = document.getElementById('valo-canvas-wrap');
      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(this.mapDef.fogHex, this.mapDef.fogDensity);

      this.camera = new THREE.PerspectiveCamera(78, w / h, 0.08, 300);
      this.camera.layers.set(0); // Only render layer 0 (hides local layer-2 hitbox!)
      this.scene.add(this.camera);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      wrap.innerHTML = '';
      wrap.appendChild(this.renderer.domElement);

      this.renderer.domElement.addEventListener('mousedown', (e) => {
        if (this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END' || this.shopOpen || this.menuOpen) return;
        if (!this.pointerLocked) {
          this._requestPointerLock();
          return;
        }
        if (e.button === 0) {
          this.mouseDown = true;
          const me = this.actors.get(this.myId);
          if (me && !me.alive) {
            this._spectateIdx += 1;
            return;
          }
          // Holding left click while Spike is equipped plants instead of shooting!
          if (!(me && this._getActiveWeaponId(me) === 'spike')) {
            this._tryFire(false);
          }
        } else if (e.button === 2) {
          this._handleRightClick(true);
        }
      });
      this.renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

      // Warm Golden-Hour Mediterranean Sky Dome
      const skyGeo = new THREE.SphereGeometry(240, 32, 20);
      const skyMat = new THREE.ShaderMaterial({
        uniforms: {
          uTop: { value: new THREE.Color(this.mapDef.skyTop) },
          uMid: { value: new THREE.Color(this.mapDef.skyMid) },
          uHor: { value: new THREE.Color(this.mapDef.skyHorizon) },
          uSunDir: { value: new THREE.Vector3(...this.mapDef.sunPos).normalize() },
          uTime: { value: 0 }
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHor;
          uniform vec3 uSunDir;
          uniform float uTime;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y, 0.0, 1.0);
            vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, h));
            col = mix(col, uTop, smoothstep(0.24, 0.85, h));
            float c1 = sin(d.x * 7.5 + d.z * 4.5 + uTime * 0.06) * cos(d.z * 6.5 - d.x * 3.8 + uTime * 0.04);
            float cloud = smoothstep(0.30, 0.82, c1) * smoothstep(0.05, 0.28, h) * smoothstep(0.75, 0.22, h);
            col = mix(col, vec3(1.0, 0.96, 0.90), cloud * 0.40);
            float sunDot = max(0.0, dot(d, uSunDir));
            col += vec3(1.0, 0.88, 0.65) * (pow(sunDot, 12.0) * 0.36 + pow(sunDot, 220.0) * 1.15);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
        side: THREE.BackSide,
        depthWrite: false
      });
      this.skyMat = skyMat;
      this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
      this.scene.add(this.skyMesh);

      // Warm Mediterranean Sunlight + Bounce Hemisphere Light
      this.scene.add(new THREE.HemisphereLight(0xc2e5ff, 0xa8825b, 0.88));
      const sun = new THREE.DirectionalLight(this.mapDef.sunColor, 1.42);
      sun.position.set(...this.mapDef.sunPos);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 185;
      sun.shadow.camera.left = -54;
      sun.shadow.camera.right = 54;
      sun.shadow.camera.top = 54;
      sun.shadow.camera.bottom = -54;
      sun.shadow.bias = -0.0008;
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

    _buildMap() {
      const texs = global.TBValoData.getValoTextures();
      const mats = {};
      for (const [k, t] of Object.entries(texs)) {
        mats[k] = new THREE.MeshStandardMaterial({
          map: t,
          roughness: k === 'woodCrate' ? 0.78 : k === 'roofTile' ? 0.70 : 0.84,
          metalness: 0.04
        });
      }

      // Main Sunlit Cobblestone / Courtyard Floor
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(96, 96), mats[this.mapDef.floorMat] || mats.cobble);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Distant Sunlit Mediterranean Coastal Hills & Roofline Ring (Horizon Depth!)
      const hillMat = new THREE.MeshBasicMaterial({ color: this.mapDef.id === 'solaris' ? 0xd9b382 : 0x7c9eb2, transparent: true, opacity: 0.42 });
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const dist = 110 + (i % 3) * 18;
        const hMesh = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 4) * 8, 22 + (i % 5) * 7, 5), hillMat);
        hMesh.position.set(Math.cos(ang) * dist, 7, Math.sin(ang) * dist);
        this.scene.add(hMesh);
      }

      // Painted Tactical Plant Sites (Site A & Site B ground decals + elevated wall banners!)
      for (const site of this.mapDef.sites) {
        const sitePlate = new THREE.Mesh(new THREE.PlaneGeometry(site.r * 2, site.r * 2), mats.siteTile);
        sitePlate.rotation.x = -Math.PI / 2;
        sitePlate.position.set(site.x, 0.02, site.z);
        sitePlate.receiveShadow = true;
        this.scene.add(sitePlate);

        // Bold glowing golden-terracotta square border marking exact plant boundary!
        const borderGeo = new THREE.RingGeometry(site.r * 1.38 - 0.28, site.r * 1.38, 4);
        const border = new THREE.Mesh(
          borderGeo,
          new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
        );
        border.rotation.x = -Math.PI / 2;
        border.rotation.z = Math.PI / 4;
        border.position.set(site.x, 0.04, site.z);
        this.scene.add(border);

        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.fillRect(8, 8, 112, 112);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.95)';
        ctx.lineWidth = 8;
        ctx.strokeRect(10, 10, 108, 108);
        ctx.fillStyle = '#fffbeb';
        ctx.font = 'bold 82px "Barlow Condensed", Impact, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(site.id, 64, 68);
        const siteTex = new THREE.CanvasTexture(c);
        const decal = new THREE.Mesh(
          new THREE.PlaneGeometry(3.8, 3.8),
          new THREE.MeshBasicMaterial({ map: siteTex, transparent: true, depthWrite: false })
        );
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(site.x, 0.05, site.z);
        this.scene.add(decal);

        // Tall painted Venetian hanging Site Banner high over site!
        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 2.6),
          new THREE.MeshBasicMaterial({ map: siteTex, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
        );
        banner.position.set(site.x, 6.2, site.z);
        this.scene.add(banner);
      }

      // Build Architectural Solids + Terracotta Pitched Roofs, Stone Cornices & Venetian Windows!
      const corniceMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb6, roughness: 0.78 });
      const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.18, metalness: 0.35 });
      const shutterMat = new THREE.MeshStandardMaterial({ color: 0x2f5a44, roughness: 0.78 });
      const sillMat = new THREE.MeshStandardMaterial({ color: 0xede2cf, roughness: 0.72 });

      for (const s of this.mapDef.solids) {
        const [cx, cy, cz, w, h, d, matKey, hasRoof] = s;
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[matKey] || mats.plasterWarm);
        m.position.set(cx, cy, cz);
        m.castShadow = true;
        m.receiveShadow = true;
        m.userData.isWorldSolid = true;
        this.scene.add(m);

        this.solidBoxes.push({
          minX: cx - w / 2, maxX: cx + w / 2,
          minY: cy - h / 2, maxY: cy + h / 2,
          minZ: cz - d / 2, maxZ: cz + d / 2,
          mesh: m
        });

        if (hasRoof) {
          const cor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.35, d + 0.5), corniceMat);
          cor.position.set(cx, cy + h / 2 + 0.15, cz);
          this.scene.add(cor);

          const roofH = Math.min(2.6, Math.min(w, d) * 0.28 + 0.8);
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, roofH, 4), mats.roofTile);
          roof.position.set(cx, cy + h / 2 + 0.3 + roofH * 0.5, cz);
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
          roof.castShadow = true;
          this.scene.add(roof);

          if (h >= 6.5 && w <= 22 && d <= 22) {
            const wy = cy + h * 0.14;
            const addWin = (wx, wz, rotY) => {
              const wg = new THREE.Group();
              wg.position.set(wx, wy, wz);
              wg.rotation.y = rotY;
              const pane = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.65, 0.12), winGlassMat);
              const shL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.65, 0.14), shutterMat);
              shL.position.x = -0.82;
              const shR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.65, 0.14), shutterMat);
              shR.position.x = 0.82;
              const sill = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.26), sillMat);
              sill.position.y = -0.9;
              wg.add(pane, shL, shR, sill);
              this.scene.add(wg);
            };
            if (w >= 5.0) {
              addWin(cx, cz + d / 2 + 0.05, 0);
              addWin(cx, cz - d / 2 - 0.05, Math.PI);
            }
            if (d >= 5.0) {
              addWin(cx + w / 2 + 0.05, cz, Math.PI / 2);
              addWin(cx - w / 2 - 0.05, cz, -Math.PI / 2);
            }
          }
        }
      }

      // Festive Overhead Mediterranean Pennant Festoons across Mid Courtyard!
      const festColors = [0xc94234, 0xf4e8d4, 0x22689a, 0xe6a838];
      const addFestoon = (x1, z1, x2, z2, yTop) => {
        const segs = 10;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const sag = Math.sin(t * Math.PI) * 1.1;
          const px = x1 + (x2 - x1) * t;
          const pz = z1 + (z2 - z1) * t;
          const flag = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 0.65, 3),
            new THREE.MeshStandardMaterial({ color: festColors[i % festColors.length], roughness: 0.7 })
          );
          flag.rotation.x = Math.PI;
          flag.position.set(px, yTop - sag, pz);
          this.scene.add(flag);
        }
      };
      addFestoon(-12, 12, 12, 12, 6.4);
      addFestoon(-12, -4, 12, -4, 6.4);
      addFestoon(-10, 22, 10, 22, 6.4);

      // Walkable Stone Staircase Ramps
      for (const r of this.mapDef.ramps) {
        this.ramps.push(r);
        const steps = 10;
        for (let i = 0; i < steps; i++) {
          const frac = (i + 1) / steps;
          const sh = r.yLow + (r.yHigh - r.yLow) * frac;
          const stepGeo =
            r.dir === 'N' || r.dir === 'S'
              ? new THREE.BoxGeometry(r.w, sh, r.d / steps + 0.04)
              : new THREE.BoxGeometry(r.w / steps + 0.04, sh, r.d);
          const sm = new THREE.Mesh(stepGeo, mats.stoneWall);
          let sx = r.x, sz = r.z;
          if (r.dir === 'S') sz = r.z - r.d / 2 + (i + 0.5) * (r.d / steps);
          else if (r.dir === 'N') sz = r.z + r.d / 2 - (i + 0.5) * (r.d / steps);
          else if (r.dir === 'E') sx = r.x - r.w / 2 + (i + 0.5) * (r.w / steps);
          else sx = r.x + r.w / 2 - (i + 0.5) * (r.w / steps);
          sm.position.set(sx, sh / 2, sz);
          sm.castShadow = true;
          sm.receiveShadow = true;
          this.scene.add(sm);
        }
      }

      // Buy-Phase Impenetrable Holographic Energy Barriers (Real Valorant style!)
      const makeBarrierTex = (hexStr) => {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        ctx.fillStyle = hexStr;
        ctx.fillRect(0, 0, 128, 128);
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 3;
        for (let y = 0; y < 128; y += 32) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
        }
        for (let x = -128; x < 256; x += 32) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 128, 128); ctx.stroke();
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(22, 4);
        return tex;
      };
      const atkBarTex = makeBarrierTex('rgba(56, 189, 248, 0.26)');
      const defBarTex = makeBarrierTex('rgba(244, 63, 94, 0.26)');
      this.buyBarrierMeshes = this.mapDef.buyBarriers.map((b) => {
        const mat = new THREE.MeshBasicMaterial({
          map: b.team === 'ATK' ? atkBarTex : defBarTex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
        mesh.position.set(b.x, b.y, b.z);
        this.scene.add(mesh);
        return { ...b, mesh, minX: b.x - b.w / 2, maxX: b.x + b.w / 2, minZ: b.z - b.d / 2, maxZ: b.z + b.d / 2 };
      });

      // Ancient One-Way Teleporters (SOLARIS)
      this.teleporters = (this.mapDef.teleporters || []).map((tp) => {
        const g = new THREE.Group();
        g.position.set(tp.x, 0, tp.z);
        const frame = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.24, 12, 24, Math.PI), mats.stoneWall);
        frame.position.y = 1.6;
        const swirl = new THREE.Mesh(
          new THREE.CircleGeometry(1.55, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.48, side: THREE.DoubleSide })
        );
        swirl.position.y = 1.65;
        g.add(frame, swirl);
        this.scene.add(g);
        return { ...tp, mesh: g, swirl };
      });

      // Mediterranean Landmarks & Props
      const cypressMat = new THREE.MeshStandardMaterial({ color: 0x2f5a38, roughness: 0.85 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3f28, roughness: 0.9 });
      const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x1d8fa8, roughness: 0.12, metalness: 0.1, clearcoat: 0.9, transparent: true, opacity: 0.86 });
      const domeMat = new THREE.MeshStandardMaterial({ color: 0x1e5aa8, roughness: 0.35, metalness: 0.25 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.85, roughness: 0.25 });

      for (const d of this.mapDef.decor || []) {
        if (d.type === 'cypress') {
          const g = new THREE.Group();
          g.position.set(d.x, 0, d.z);
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.0, 8), trunkMat);
          trunk.position.y = 1.0;
          const foliage1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 10), cypressMat);
          foliage1.position.y = 4.6; foliage1.castShadow = true;
          const foliage2 = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.4, 10), cypressMat);
          foliage2.position.y = 6.4;
          g.add(trunk, foliage1, foliage2);
          this.scene.add(g);
        } else if (d.type === 'fountain') {
          const g = new THREE.Group();
          g.position.set(d.x, 0, d.z);
          const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.72, 16), mats.stoneWall);
          basin.position.y = 0.36; basin.castShadow = true; basin.receiveShadow = true;
          const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.12, 16), waterMat);
          pool.position.y = 0.68;
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 2.2, 12), mats.stoneWall);
          spire.position.y = 1.4;
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.4, 0.32, 14), mats.stoneWall);
          bowl.position.y = 2.4;
          g.add(basin, pool, spire, bowl);
          this.scene.add(g);
        } else if (d.type === 'awning') {
          const aw = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 2.4), mats[d.mat] || mats.awningRed);
          aw.position.set(d.x, d.y, d.z);
          aw.rotation.y = d.rotY || 0;
          aw.rotation.x = 0.34;
          aw.castShadow = true;
          this.scene.add(aw);
        } else if (d.type === 'clock') {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 10, 24), goldMat);
          ring.position.set(d.x, d.y, d.z);
          const face = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshBasicMaterial({ color: 0xfef7e6 }));
          face.position.set(d.x, d.y, d.z + 0.04);
          const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.06), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
          h1.position.set(d.x, d.y + 0.35, d.z + 0.08);
          const h2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.10, 0.06), new THREE.MeshBasicMaterial({ color: 0x1e293b }));
          h2.position.set(d.x + 0.32, d.y, d.z + 0.08);
          this.scene.add(ring, face, h1, h2);
        } else if (d.type === 'dome') {
          const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
          dome.position.set(d.x, d.y, d.z);
          const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 10), goldMat);
          finial.position.set(d.x, d.y + 5.9, d.z);
          this.scene.add(dome, finial);
        } else if (d.type === 'canal') {
          const canal = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.d), waterMat);
          canal.rotation.x = -Math.PI / 2;
          canal.position.set(d.x, 0.03, d.z);
          this.scene.add(canal);
        } else if (d.type === 'arch') {
          const arch = new THREE.Mesh(new THREE.BoxGeometry(d.w, 1.3, 1.8), mats.stoneWall);
          arch.position.set(d.x, d.h, d.z);
          arch.castShadow = true;
          this.scene.add(arch);
        }
      }

      // Detailed, Unmissable 3D Valorant Spike World Model (Planted & Dropped!)
      const spGroup = new THREE.Group();
      const spMetal = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.85, roughness: 0.22 });
      const spTrim = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.3 });
      const spBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.22, 6), spMetal);
      spBase.position.y = 0.11;
      const spBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.78, 6), spMetal);
      spBody.position.y = 0.56;
      spGroup.add(spBase, spBody);
      // 3 Splayed Radianite Prong Fins
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.74, 0.20), spTrim);
        fin.position.set(Math.cos(ang) * 0.22, 0.52, Math.sin(ang) * 0.22);
        fin.rotation.y = -ang;
        fin.rotation.z = 0.16;
        spGroup.add(fin);
      }
      const spCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      spCore.position.y = 1.08;
      const spRing = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 28),
        new THREE.MeshBasicMaterial({ color: 0xff4655, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      spRing.rotation.x = -Math.PI / 2;
      spRing.position.y = 0.08;
      // Tall vertical glowing radianite energy beacon so planted Spike is unmistakable!
      const spBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.24, 7.5, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xff4655, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      spBeam.position.y = 3.8;
      const spLight = new THREE.PointLight(0xff4655, 2.2, 11);
      spLight.position.y = 1.4;

      spGroup.add(spCore, spRing, spBeam, spLight);
      spGroup.visible = false;
      this.scene.add(spGroup);
      this.spike.mesh = spGroup;
      this.spike.core = spCore;
      this.spike.ring = spRing;
      this.spike.beam = spBeam;
      this.spike.light = spLight;
    }

    // ========================================================================
    // FIRST-PERSON 3D VIEWMODEL (ALL 16 WEAPONS + KNIFE + 3D SPIKE [4]!)
    // ========================================================================
    _buildViewmodel() {
      this.vmPivot = new THREE.Group();
      this.vmPivot.position.set(0.24, -0.22, -0.44);
      this.camera.add(this.vmPivot);

      this.vmWeaponHolder = new THREE.Group();
      this.vmPivot.add(this.vmWeaponHolder);

      this.muzzleFlash = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe89e, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      this.muzzleFlash.position.set(0, 0.04, -0.52);
      this.vmPivot.add(this.muzzleFlash);
      this._muzzleTimer = 0;

      this._refreshViewmodel('classic');
    }

    _refreshViewmodel(weaponId) {
      if (!this.vmWeaponHolder) return;
      this._lastViewWeapon = weaponId;
      this.vmMagMesh = null;
      while (this.vmWeaponHolder.children.length) this.vmWeaponHolder.remove(this.vmWeaponHolder.children[0]);

      const me = this.actors.get(this.myId);
      const ag = me ? (global.TBValoData.AGENTS.find((a) => a.id === me.agentId) || global.TBValoData.AGENTS[0]) : global.TBValoData.AGENTS[0];
      const agCol = new THREE.Color(ag.color || '#38bdf8');
      const gloveMat = new THREE.MeshStandardMaterial({ color: 0x161f2e, roughness: 0.55, metalness: 0.15 });
      const sleeveMat = new THREE.MeshStandardMaterial({ color: agCol, roughness: 0.45, metalness: 0.25 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.30 });
      const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.22 });

      // 3D HELD VALORANT SPIKE VIEWMODEL ([4] KEY!)
      if (weaponId === 'spike') {
        const spMetal = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.88, roughness: 0.20 });
        const cyanGlow = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.34, 6), spMetal);
        body.position.set(-0.08, -0.02, -0.14);
        body.rotation.x = 0.22;
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), cyanGlow);
        core.position.set(-0.08, 0.14, -0.17);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 8, 18), cyanGlow);
        band.position.set(-0.08, 0.02, -0.15);
        band.rotation.x = Math.PI / 2 + 0.22;
        const handL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.15), gloveMat);
        handL.position.set(-0.18, -0.10, -0.06);
        const cuffL = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 0.12), sleeveMat);
        cuffL.position.set(-0.20, -0.13, 0.06);
        const handR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.15), gloveMat);
        handR.position.set(0.03, -0.10, -0.06);
        const cuffR = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.082, 0.12), sleeveMat);
        cuffR.position.set(0.05, -0.13, 0.06);
        this.vmWeaponHolder.add(body, core, band, handL, cuffL, handR, cuffR);
        return;
      }

      const w = global.TBValoData.WEAPONS[weaponId] || global.TBValoData.WEAPONS.classic;
      const bodyMat = new THREE.MeshStandardMaterial({ color: w.color || 0x263146, metalness: 0.78, roughness: 0.24 });
      const accMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.88, roughness: 0.18 });
      const glowTrim = new THREE.MeshBasicMaterial({ color: agCol });

      // Right Trigger Hand + Agent-Colored Tactical Sleeve!
      const handR = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.078, 0.13), gloveMat);
      handR.position.set(0.01, -0.088, 0.03);
      const sleeveR = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.086, 0.18), sleeveMat);
      sleeveR.position.set(0.03, -0.12, 0.16);
      sleeveR.rotation.x = 0.15;
      this.vmWeaponHolder.add(handR, sleeveR);

      if (this.jettKnivesActive) {
        const bladeMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.85, metalness: 0.92, roughness: 0.08 });
        for (let i = 0; i < Math.min(5, this.jettKnivesCount); i++) {
          const kn = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.26, 4), bladeMat);
          kn.rotation.x = -Math.PI / 2;
          kn.position.set((i - 2) * 0.058, 0.035 + Math.abs(i - 2) * -0.016, -0.19);
          this.vmWeaponHolder.add(kn);
        }
        return;
      }

      if (weaponId === 'knife') {
        // Sculpted Valorant Tactical Karambit/Blade with glowing edge!
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.020, 0.13, 8), darkMat);
        handle.rotation.x = 0.45;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.03), accMat);
        guard.position.set(0, 0.01, -0.055);
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.010, 0.044, 0.30),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.96, roughness: 0.10 })
        );
        blade.position.set(0, 0.032, -0.18);
        blade.rotation.x = -0.16;
        const edge = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.009, 0.29), glowTrim);
        edge.position.set(0, 0.014, -0.18);
        edge.rotation.x = -0.16;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 6, 14), accMat);
        ring.position.set(0, -0.042, 0.042);
        this.vmWeaponHolder.add(handle, guard, blade, edge, ring);
        return;
      }

      const isSidearm = w.cat === 'sidearm';
      const isSniper = w.cat === 'sniper';
      const isHeavy = w.cat === 'heavy';
      const len = isSniper ? 0.76 : isHeavy ? 0.64 : isSidearm ? 0.27 : 0.52;
      const bodyW = isHeavy ? 0.088 : isSidearm ? 0.044 : 0.064;
      const bodyH = isHeavy ? 0.108 : isSidearm ? 0.058 : 0.084;

      // Sculpted Receiver, Top Rail, Barrel, Grip & Agent Energy Accent
      const rec = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, len * 0.68), bodyMat);
      rec.position.set(0, 0.02, -len * 0.18);
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.62, 0.018, len * 0.54), steelMat);
      topRail.position.set(0, 0.065, -len * 0.18);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.017, len * 0.58, 10), darkMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.034, -len * 0.56);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.005, 0.013, len * 0.44), accMat);
      trim.position.set(0, 0.046, -len * 0.18);
      const sight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.024), glowTrim);
      sight.position.set(0, 0.078, -len * 0.02);
      this.vmWeaponHolder.add(rec, topRail, barrel, trim, sight);

      // Left Support Hand gripping the Forend for Rifles/SMGs/Snipers!
      if (!isSidearm) {
        const handL = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.068, 0.11), gloveMat);
        handL.position.set(-0.048, -0.035, -len * 0.34);
        handL.rotation.z = 0.28;
        const sleeveL = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.078, 0.18), sleeveMat);
        sleeveL.position.set(-0.12, -0.10, -len * 0.20);
        sleeveL.rotation.set(0.35, -0.35, 0.35);
        this.vmWeaponHolder.add(handL, sleeveL);

        const mag = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.145, 0.066), darkMat);
        mag.position.set(0, -0.078, -0.16);
        mag.rotation.x = 0.24;
        this.vmMagMesh = mag;
        this.vmWeaponHolder.add(mag);
      } else {
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.052), darkMat);
        grip.position.set(0, -0.048, -0.01);
        grip.rotation.x = -0.22;
        this.vmMagMesh = grip;
        this.vmWeaponHolder.add(grip);
      }
      if (w.silenced) {
        const sup = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.20, 10), darkMat);
        sup.rotation.x = Math.PI / 2;
        sup.position.set(0, 0.034, -len * 0.86);
        this.vmWeaponHolder.add(sup);
      }
      if (isSniper) {
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.26, 12), darkMat);
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.094, -0.16);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        lens.position.set(0, 0.094, -0.028);
        this.vmWeaponHolder.add(scope, lens);
      }
    }

    // ========================================================================
    // 10 SCULPTED ARTICULATED 3D IN-GAME AGENT CHARACTERS + HITBOXES!
    // ========================================================================
    _buildActorMesh(actor) {
      const g = new THREE.Group();
      const ag = global.TBValoData.AGENTS.find((a) => a.id === actor.agentId) || global.TBValoData.AGENTS[0];
      const isEnemy = actor.side !== this.mySide;
      const outlineHex = isEnemy ? 0xff4655 : 0x38bdf8;
      const id = ag.id || 'jett';

      const col1 = new THREE.Color(ag.color || '#38bdf8');
      const col2 = new THREE.Color(ag.accent2 || '#e2e8f0');
      const armorMat = new THREE.MeshStandardMaterial({ color: col1, roughness: 0.40, metalness: 0.28 });
      const acc2Mat = new THREE.MeshStandardMaterial({ color: col2, roughness: 0.35, metalness: 0.32 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x161f30, roughness: 0.52, metalness: 0.20 });
      const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 });
      const skinTone = id === 'phoenix' ? 0x6b4226 : id === 'reyna' ? 0xc58c68 : id === 'neon' ? 0xd49b72 : id === 'omen' ? 0x0b1020 : 0xf1c7a0;
      const skinMat = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.5 });
      const outlineMat = new THREE.MeshBasicMaterial({ color: outlineHex });
      const tagHit = (mesh, part) => { mesh.userData = { actorId: actor.id, part }; return mesh; };

      // Articulated Body Root (tilts smoothly on death fall & crouch!)
      const bodyGroup = new THREE.Group();
      g.add(bodyGroup);

      // Articulated Legs (Hip Pivots at y = 0.78!)
      const leftLegPivot = new THREE.Group();
      leftLegPivot.position.set(-0.15, 0.78, 0);
      const lThigh = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.24), darkMat), 'leg');
      lThigh.position.set(0, -0.26, 0);
      const lBoot = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.26, 0.29), bootMat), 'leg');
      lBoot.position.set(0, -0.64, -0.02);
      leftLegPivot.add(lThigh, lBoot);

      const rightLegPivot = new THREE.Group();
      rightLegPivot.position.set(0.15, 0.78, 0);
      const rThigh = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.24), darkMat), 'leg');
      rThigh.position.set(0, -0.26, 0);
      const rBoot = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.26, 0.29), bootMat), 'leg');
      rBoot.position.set(0, -0.64, -0.02);
      rightLegPivot.add(rThigh, rBoot);
      bodyGroup.add(leftLegPivot, rightLegPivot);

      // Sculpted Torso + Tactical Vest + Team Glow Collar
      const torsoPivot = new THREE.Group();
      torsoPivot.position.set(0, 0.78, 0);
      const torso = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.66, 0.34), armorMat), 'body');
      torso.position.set(0, 0.34, 0);
      torso.castShadow = true;
      const vest = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.59, 0.34, 0.37), darkMat), 'body');
      vest.position.set(0, 0.38, 0);
      const belt = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.09, 0.36), bootMat), 'body');
      belt.position.set(0, 0.06, 0);
      const collar = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.39), outlineMat), 'body');
      collar.position.set(0, 0.64, 0);
      torsoPivot.add(torso, vest, belt, collar);
      bodyGroup.add(torsoPivot);

      // Articulated Arms + Sculpted 3D Rifle in Right Arm!
      const leftArmPivot = new THREE.Group();
      leftArmPivot.position.set(-0.37, 0.60, 0);
      const lArm = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.17), armorMat), 'body');
      lArm.position.set(0, -0.24, -0.06);
      lArm.rotation.x = 0.55;
      leftArmPivot.add(lArm);

      const rightArmPivot = new THREE.Group();
      rightArmPivot.position.set(0.37, 0.60, 0);
      const rArm = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.17), armorMat), 'body');
      rArm.position.set(0, -0.22, -0.10);
      rArm.rotation.x = 1.05;
      const gun = new THREE.Group();
      const gRec = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.68), darkMat);
      const gTrim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.38), outlineMat);
      gTrim.position.y = 0.03;
      const gMuzzle = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.09, 0),
        new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0, blending: THREE.AdditiveBlending })
      );
      gMuzzle.position.set(0, 0.01, -0.42);
      gun.add(gRec, gTrim, gMuzzle);
      gun.position.set(-0.06, -0.18, -0.42);
      rightArmPivot.add(rArm, gun);
      torsoPivot.add(leftArmPivot, rightArmPivot);

      // Sculpted Head + Agent-Specific Iconic Silhouettes & Accessories!
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.86, 0);
      const head = tagHit(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat), 'head');
      head.castShadow = true;
      const visor = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.075, 0.15), outlineMat), 'head');
      visor.position.set(0, 0.02, -0.15);
      headPivot.add(head, visor);

      // Unique Per-Agent Iconic Visual Signatures!
      if (id === 'jett') {
        const hair = tagHit(new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), acc2Mat), 'head');
        hair.position.set(0, 0.05, 0.04);
        const pony = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 6), acc2Mat);
        pony.position.set(0, 0.02, 0.26);
        pony.rotation.x = 0.85;
        headPivot.add(hair, pony);
      } else if (id === 'raze') {
        const beanie = tagHit(new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), armorMat), 'head');
        beanie.position.set(0, 0.09, 0.02);
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.22), acc2Mat);
        pack.position.set(0, 0.42, 0.25);
        headPivot.add(beanie);
        torsoPivot.add(pack);
      } else if (id === 'omen') {
        const hood = tagHit(new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.46, 8), darkMat), 'head');
        hood.position.set(0, 0.12, 0.02);
        const slitMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
        for (let s = -1; s <= 1; s++) {
          const sl = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 0.04), slitMat);
          sl.position.set(s * 0.07, 0.01, -0.22);
          headPivot.add(sl);
        }
        const cape = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.06), darkMat);
        cape.position.set(0, 0.30, 0.22);
        cape.rotation.x = 0.14;
        headPivot.add(hood);
        torsoPivot.add(cape);
      } else if (id === 'phoenix') {
        const hair = tagHit(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.30), darkMat), 'head');
        hair.position.set(0, 0.18, 0.0);
        const flameCol = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.40), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
        flameCol.position.set(0, 0.66, 0.02);
        headPivot.add(hair);
        torsoPivot.add(flameCol);
      } else if (id === 'sage') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 14), acc2Mat);
        band.rotation.x = Math.PI / 2;
        band.position.y = 0.09;
        const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.48, 8), darkMat);
        pony.position.set(0, -0.08, 0.24);
        pony.rotation.x = 0.35;
        headPivot.add(band, pony);
      } else if (id === 'reyna') {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.22), armorMat);
        hair.position.set(0, -0.04, 0.15);
        const eyeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        eyeGlow.position.set(0, 0.03, -0.22);
        headPivot.add(hair, eyeGlow);
      } else if (id === 'sova') {
        const hair = tagHit(new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 })), 'head');
        hair.position.set(0, 0.07, 0.03);
        const cape = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.06), armorMat);
        cape.position.set(0, 0.28, 0.22);
        cape.rotation.x = 0.16;
        headPivot.add(hair);
        torsoPivot.add(cape);
      } else if (id === 'chamber') {
        const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.065, 0.05), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
        glasses.position.set(0, 0.03, -0.22);
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.04), acc2Mat);
        tie.position.set(0, 0.42, -0.19);
        headPivot.add(glasses);
        torsoPivot.add(tie);
      } else if (id === 'cypher') {
        // Iconic White Fedora Hat!
        const brim = tagHit(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.035, 16), acc2Mat), 'head');
        brim.position.set(0, 0.18, 0);
        const crown = tagHit(new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.18, 14), acc2Mat), 'head');
        crown.position.set(0, 0.27, 0);
        const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.232, 0.045, 14), darkMat);
        hatBand.position.set(0, 0.21, 0);
        headPivot.add(brim, crown, hatBand);
      } else if (id === 'neon') {
        const pigL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        pigL.position.set(-0.22, 0.10, 0.12); pigL.rotation.z = 0.65;
        const pigR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.36, 6), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        pigR.position.set(0.22, 0.10, 0.12); pigR.rotation.z = -0.65;
        headPivot.add(pigL, pigR);
      }
      torsoPivot.add(headPivot);

      // Sova / Cypher Wallhack Sonar Glow Ring (visible when revealed!)
      const sonarHalo = new THREE.Mesh(
        new THREE.RingGeometry(0.42, 0.56, 20),
        new THREE.MeshBasicMaterial({ color: 0xff3b30, side: THREE.DoubleSide, transparent: true, opacity: 0, depthTest: false })
      );
      sonarHalo.rotation.x = -Math.PI / 2;
      sonarHalo.position.y = 0.06;
      g.add(sonarHalo);

      g.userData = {
        bodyGroup,
        leftLeg: leftLegPivot,
        rightLeg: rightLegPivot,
        torso: torsoPivot,
        leftArm: leftArmPivot,
        rightArm: rightArmPivot,
        head: headPivot,
        gun,
        muzzle: gMuzzle,
        sonarHalo,
        muzzleTimer: 0
      };

      // CRITICAL FIX: Keep local player's hitbox ACTIVE & RAYCASTABLE on Layer 2
      // (camera only renders Layer 0, raycaster checks Layer 0 + Layer 2!)
      if (actor.id === this.myId) {
        g.traverse((o) => { if (o.layers) o.layers.set(2); });
      }
      g.visible = actor.alive !== false;
      this.scene.add(g);
      return g;
    }

    _setupActors(humanPlayers) {
      this.actors.clear();
      const agents = global.TBValoData.AGENTS;
      const botNames = ['CYPHER', 'SOVA', 'REYNA', 'BREACH', 'VIPER', 'CHAMBER', 'KILLJOY', 'SKYE', 'GEKKO', 'CLOVE'];
      let bIdx = 0;

      // 100% DETERMINISTIC SORT (Identical on Host and ALL Guests — NEVER sort by this.myId!)
      const humans = humanPlayers && humanPlayers.length
        ? [...humanPlayers]
        : [{ id: this.myId, name: 'PILOTE', isHost: true, color: '#38BDF8' }];
      humans.sort((a, b) => {
        const ah = (a.isHost || a.id === this.hostId) ? 0 : 1;
        const bh = (b.isHost || b.id === this.hostId) ? 0 : 1;
        if (ah !== bh) return ah - bh;
        return String(a.id).localeCompare(String(b.id));
      });
      this.humanIds = humans.map((h) => h.id);

      const atkList = [];
      const defList = [];
      humans.forEach((h, i) => {
        if (i % 2 === 0 && atkList.length < this.teamSize) atkList.push(h);
        else if (defList.length < this.teamSize) defList.push(h);
        else atkList.push(h);
      });

      const addActor = (id, name, side, isBot, agentId) => {
        const act = {
          id, name, side, isBot,
          agentId: agentId || agents[0].id,
          x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
          yaw: side === 'ATK' ? 0 : Math.PI, pitch: 0,
          onGround: true, crouching: false,
          hp: 100, ap: 0, alive: true,
          creds: 800, kills: 0, deaths: 0, ultPts: 0,
          primary: null, sidearm: 'classic', activeSlot: 2,
          ammo: { classic: 12 }, reserve: { classic: 36 },
          charges: { c: 0, q: 0, e: 1 },
          slowTimer: 0, blindTimer: 0,
          lane: 'MID',
          wpIdx: 0,
          botFireCd: 0,
          botBurstCount: 0,
          botBurstPause: 0,
          botStrafeDir: 1,
          botStrafeTimer: 0,
          botPlantTimer: 0,
          botLastX: 0,
          botLastZ: 0,
          botStuckTimer: 0,
          botAvoidAngle: 0,
          botAvoidTimer: 0,
          botAbilityCd: 4 + Math.random() * 5,
          botScanPhase: Math.random() * 6.28,
          alertTargetId: null,
          alertTimer: 0,
          lastKnownX: 0,
          lastKnownZ: 0,
          defHoldPt: null,
          mesh: null
        };
        this.actors.set(id, act);
      };

      atkList.forEach((h, i) => addActor(h.id, h.name, 'ATK', false, agents[i % agents.length].id));
      defList.forEach((h, i) => addActor(h.id, h.name, 'DEF', false, agents[(i + 2) % agents.length].id));

      while (atkList.length < this.teamSize) {
        const id = `bot_atk_${bIdx}`;
        const nm = `BOT ${botNames[bIdx % botNames.length]}`;
        atkList.push({ id });
        addActor(id, nm, 'ATK', true, agents[bIdx % agents.length].id);
        bIdx++;
      }
      while (defList.length < this.teamSize) {
        const id = `bot_def_${bIdx}`;
        const nm = `BOT ${botNames[bIdx % botNames.length]}`;
        defList.push({ id });
        addActor(id, nm, 'DEF', true, agents[(bIdx + 1) % agents.length].id);
        bIdx++;
      }

      const me = this.actors.get(this.myId);
      this.mySide = me ? me.side : 'ATK';

      // Position actors cleanly on their respective spawns immediately so the background behind Agent Select looks alive!
      let ai = 0, di = 0;
      for (const act of this.actors.values()) {
        const spList = act.side === 'ATK' ? this.mapDef.atkSpawns : this.mapDef.defSpawns;
        const sp = spList[(act.side === 'ATK' ? ai++ : di++) % spList.length];
        act.x = sp[0]; act.y = sp[1]; act.z = sp[2];
        act.yaw = act.side === 'ATK' ? 0 : Math.PI;
        act.mesh = this._buildActorMesh(act);
        act.mesh.position.set(act.x, act.y, act.z);
        act.mesh.rotation.y = act.yaw;
        act.mesh.updateMatrixWorld(true);
      }
    }

    // ========================================================================
    // AUTHENTIC REAL-VALORANT 3D AGENT SELECT + 10 ANIMATIONS + FRENCH VOICES!
    // ========================================================================
    _renderAgentSelectSquad() {
      const squadEl = document.getElementById('valo-as-squad');
      const enemyEl = document.getElementById('valo-teams-preview');
      const agents = global.TBValoData.AGENTS;
      if (squadEl) {
        const myTeam = Array.from(this.actors.values()).filter((a) => a.side === this.mySide);
        squadEl.innerHTML = myTeam.map((a) => {
          const ag = agents.find((x) => x.id === a.agentId) || agents[0];
          const isLocked = a.isBot || this.lockedHumans.has(a.id);
          return `<div class="vas-member ${a.id === this.myId ? 'is-me' : ''} ${isLocked ? 'locked' : ''}" style="--ag-col:${ag.color}">
            <div class="vas-m-ico">${ag.icon}</div>
            <div class="vas-m-info">
              <div class="vas-m-name">${esc(a.name)}${a.id === this.myId ? ' (VOUS)' : ''}</div>
              <div class="vas-m-ag">${ag.name} • <span>${isLocked ? 'VERROUILLÉ ✓' : 'SÉLECTION…'}</span></div>
            </div>
          </div>`;
        }).join('');
      }
      if (enemyEl) {
        const enemies = Array.from(this.actors.values()).filter((a) => a.side !== this.mySide);
        enemyEl.innerHTML = `<div class="valo-as-sec-lbl" style="margin-top:10px">ADVERSAIRES (${enemies.length})</div>` +
          `<div class="vas-enemy-names">${enemies.map((e) => esc(e.name)).join(' • ')}</div>`;
      }
    }

    _showAgentSelect() {
      this.phase = 'AGENT_SELECT';
      this.phaseTimer = 25.0;
      const ov = document.getElementById('valo-agent-overlay');
      const grid = document.getElementById('valo-agent-grid');
      const prev = document.getElementById('valo-agent-preview');
      const sidePill = document.getElementById('valo-side-pill');
      const wmEl = document.getElementById('valo-as-watermark');
      const quoteEl = document.getElementById('valo-as-quote');
      if (!ov || !grid) return;

      if (sidePill) {
        sidePill.className = `valo-side-pill ${this.mySide === 'ATK' ? 'atk' : 'def'}`;
        sidePill.textContent = this.mySide === 'ATK' ? '⚔️ ATTAQUE (ATK)' : '🛡️ DÉFENSE (DEF)';
      }

      // Mount Dedicated Fullscreen 3D Valorant Agent Showcase Stage in EMPTY Standby Mode!
      // Waits for the player to click an Agent before launching animation + French TTS voiceline!
      const stageEl = document.getElementById('valo-as-stage');
      if (global.TBValoSelect3D && global.TBValoSelect3D.AgentSelectStage3D && stageEl) {
        this.agentStage3d = new global.TBValoSelect3D.AgentSelectStage3D(stageEl);
        this.agentStage3d.start(null);
      }

      let chosen = null;
      let isLockedLocal = false;
      const lockBtn = document.getElementById('btn-valo-lock-agent');
      const replayBtn = document.getElementById('btn-valo-replay-anim');

      // Standby UI before first click (Authentic Valorant!)
      ov.style.setProperty('--ag-accent', '#ff4655');
      if (wmEl) wmEl.textContent = 'VALORANT';
      if (quoteEl) quoteEl.textContent = 'Cliquez sur un Agent ci-dessous pour lancer son entrée 3D et sa voix';
      if (prev) {
        prev.innerHTML = `
          <div class="vas-role-row" style="color:#ff4655">
            <span>⚡ PROTOCOLE VALORANT</span>
            <span class="vas-origin">10 AGENTS</span>
          </div>
          <h2 class="vas-big-name">SÉLECTION</h2>
          <p class="vas-bio">Choisissez votre Agent dans la grille en bas pour déclencher son animation cinématique 3D, sa voix française et découvrir ses 4 compétences tactiques.</p>
          <div class="vas-standby-roles">
            <div class="vas-sr-item"><span>⚔️</span><strong>Duellistes</strong><small>Jett • Raze • Phoenix • Reyna • Neon</small></div>
            <div class="vas-sr-item"><span>🏹</span><strong>Initiateur</strong><small>Sova</small></div>
            <div class="vas-sr-item"><span>💨</span><strong>Contrôleur</strong><small>Omen</small></div>
            <div class="vas-sr-item"><span>🛡️</span><strong>Sentinelles</strong><small>Sage • Chamber • Cypher</small></div>
          </div>
        `;
      }
      if (lockBtn) {
        lockBtn.disabled = true;
        lockBtn.classList.remove('locked');
        lockBtn.innerHTML = '<span>CHOISISSEZ UN AGENT</span>';
      }
      if (replayBtn) replayBtn.disabled = true;

      const showcaseAgent = (agentId, speakNow = true) => {
        if (!agentId) return;
        chosen = agentId;
        const ag = global.TBValoData.AGENTS.find((a) => a.id === chosen) || global.TBValoData.AGENTS[0];
        const me = this.actors.get(this.myId);
        if (me) me.agentId = chosen;

        ov.style.setProperty('--ag-accent', ag.color);
        if (wmEl) {
          wmEl.textContent = ag.name;
          wmEl.classList.remove('pop');
          void wmEl.offsetWidth;
          wmEl.classList.add('pop');
        }
        if (quoteEl && ag.voice) {
          quoteEl.textContent = `« ${ag.voice.selectLine} »`;
        }
        if (lockBtn && !isLockedLocal) {
          lockBtn.disabled = false;
          lockBtn.innerHTML = `<span>VERROUILLER ${ag.name}</span>`;
        }
        if (replayBtn) replayBtn.disabled = false;

        grid.querySelectorAll('.valo-as-tile').forEach((t) => t.classList.toggle('active', t.dataset.ag === chosen));
        this._renderAgentSelectSquad();

        if (prev) {
          prev.innerHTML = `
            <div class="vas-role-row" style="color:${ag.color}">
              <span>${ag.roleIcon || '⚡'} ${ag.role}</span>
              <span class="vas-origin">${esc(ag.origin || '')}</span>
            </div>
            <h2 class="vas-big-name">${ag.name}</h2>
            <p class="vas-bio">${esc(ag.desc)}</p>
            <div class="vas-skills-list">
              ${['c', 'q', 'e', 'x'].map((k) => {
                const sk = ag.skills[k];
                const keyLbl = k === 'q' ? 'A/Q' : k.toUpperCase();
                return `<div class="vas-skill-row ${k === 'x' ? 'ult' : ''}">
                  <div class="vas-sk-badge">${keyLbl}</div>
                  <div class="vas-sk-ico">${sk.icon}</div>
                  <div class="vas-sk-body">
                    <div class="vas-sk-title">${esc(sk.name)}</div>
                    <div class="vas-sk-desc">${esc(sk.desc)}</div>
                  </div>
                </div>`;
              }).join('')}
            </div>
          `;
        }

        // Launch Choreographed 3D Entrance Animation + Procedural Sound Sting + French TTS Voiceline!
        if (this.agentStage3d) this.agentStage3d.selectAgent(chosen);
        if (speakNow) {
          if (this.sfx) this.sfx.playAgentEntrance(chosen);
          if (this.voice && ag.voice) this.voice.speak(ag.voice.selectLine, ag.voice);
        }
        this._emitNet({ kind: 'AGENT_HOVER', agentId: chosen });
      };

      grid.innerHTML = global.TBValoData.AGENTS.map(
        (ag) => `<button type="button" class="valo-as-tile" data-ag="${ag.id}" style="--ag-col:${ag.color}">
          <span class="vat-role">${ag.roleIcon || '⚡'}</span>
          <span class="vat-ico">${ag.icon}</span>
          <span class="vat-name">${ag.name}</span>
        </button>`
      ).join('');

      grid.querySelectorAll('.valo-as-tile').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isLockedLocal) return;
          showcaseAgent(btn.dataset.ag, true);
        });
      });

      replayBtn?.addEventListener('click', () => {
        if (!chosen) return;
        showcaseAgent(chosen, true);
      });

      this._renderAgentSelectSquad();

      if (lockBtn) {
        lockBtn.addEventListener('click', () => {
          if (isLockedLocal || !chosen) return;
          isLockedLocal = true;
          const ag = global.TBValoData.AGENTS.find((a) => a.id === chosen) || global.TBValoData.AGENTS[0];
          const me = this.actors.get(this.myId);
          if (me) me.agentId = chosen;
          this.lockedHumans.add(this.myId);
          this._renderAgentSelectSquad();
          grid.classList.add('is-locked');

          // Dramatic Lock-In 3D Surge + Chime + Second French Lock-In Voiceline!
          if (this.agentStage3d) this.agentStage3d.triggerLockIn();
          if (this.sfx) this.sfx.playAgentLock();
          if (ag.voice) {
            if (quoteEl) quoteEl.textContent = `« ${ag.voice.lockLine} »`;
            if (this.voice) this.voice.speak(ag.voice.lockLine, ag.voice);
          }

          this._emitNet({ kind: 'AGENT_LOCK', agentId: chosen });
          lockBtn.disabled = true;
          lockBtn.classList.add('locked');

          if (this.humanIds.length <= 1) {
            lockBtn.innerHTML = `<span>✓ ${ag.name} VERROUILLÉ — DÉPLOIEMENT…</span>`;
            this._lockStartTimeout = setTimeout(() => {
              if (!this.running || this.phase !== 'AGENT_SELECT') return;
              ov.classList.add('hidden');
              this._startRound(1);
              this._requestPointerLock();
            }, 1350);
          } else if (this.isHost) {
            if (this.lockedHumans.size >= this.humanIds.length) {
              lockBtn.innerHTML = `<span>✓ TOUS PRÊTS — DÉPLOIEMENT…</span>`;
              this._lockStartTimeout = setTimeout(() => {
                if (!this.running || this.phase !== 'AGENT_SELECT') return;
                ov.classList.add('hidden');
                this._startRound(1);
                this._requestPointerLock();
              }, 1350);
            } else {
              lockBtn.innerHTML = `<span>✓ VERROUILLÉ — EN ATTENTE (${this.lockedHumans.size}/${this.humanIds.length})…</span>`;
            }
          } else {
            lockBtn.innerHTML = `<span>✓ ${ag.name} VERROUILLÉ — SYNCHRO…</span>`;
          }
        });
      }
      this._updateHUD(true);
    }

    // ========================================================================
    // ROUND LIFECYCLE (AUTHORITATIVE HOST + SYNCED CLIENTS!)
    // ========================================================================
    _startRound(num, remoteRoster = null, remoteSpikeCarrier = null) {
      if (this.agentStage3d) { this.agentStage3d.stop(); this.agentStage3d = null; }
      document.getElementById('valo-agent-overlay')?.classList.add('hidden');
      document.getElementById('valo-end-overlay')?.classList.add('hidden');
      this.roundNum = num;
      this.phase = 'BUY';
      this.phaseTimer = global.TBValoData.SWIFTPLAY_RULES.buyPhaseSec;
      this._multiKill = 0;
      this.activeSatchel = null;
      this.phoenixAnchor = null;
      this.phoenixUltTimer = 0;
      this.chamberAnchor = null;
      this.empressTimer = 0;
      this.neonSprintTimer = 0;
      this.revealTimer = 0;
      this.jettKnivesActive = false;
      this.jettKnivesCount = 0;
      this.adsActive = false;
      this.plantHold = 0;
      this.defuseHold = 0;
      this.reloadTimer = 0;
      this.fireCooldown = 0;
      this.equipAnim = 0.25;
      this.inspectAnim = 0;
      this.knifeSlashAnim = 0;
      this.castAnim = 0;
      this.blindAlpha = 0;
      this.damageAlpha = 0;
      this.smokeAlpha = 0;
      this.combatLog = new Map();
      document.getElementById('valo-combat-report')?.classList.add('hidden');
      for (const act of this.actors.values()) {
        act._deathAnim = 0;
        if (act._builtAgentId !== act.agentId && this.scene) {
          if (act.mesh) this.scene.remove(act.mesh);
          act.mesh = this._buildActorMesh(act);
          act._builtAgentId = act.agentId;
        } else if (act.mesh && act.mesh.userData && act.mesh.userData.bodyGroup) {
          act.mesh.userData.bodyGroup.rotation.set(0, 0, 0);
          act.mesh.userData.bodyGroup.position.set(0, 0, 0);
        }
      }

      // Halftime Side Swap after Round 4!
      const rules = global.TBValoData.SWIFTPLAY_RULES;
      if (num === rules.halftimeAfter + 1 && !this.swapped) {
        this.swapped = true;
        const tmp = this.atkScore;
        this.atkScore = this.defScore;
        this.defScore = tmp;
        for (const act of this.actors.values()) {
          act.side = act.side === 'ATK' ? 'DEF' : 'ATK';
          act.primary = null;
          act.sidearm = 'classic';
          act.activeSlot = 2;
          act.ap = 0;
        }
        const me = this.actors.get(this.myId);
        this.mySide = me ? me.side : 'DEF';
        for (const act of this.actors.values()) {
          if (act.mesh) this.scene.remove(act.mesh);
          act.mesh = this._buildActorMesh(act);
        }
      }

      this._clearDynamicWorld();
      for (const b of this.buyBarrierMeshes) b.mesh.visible = true;

      const halfIdx = this.swapped ? num - rules.halftimeAfter - 1 : num - 1;
      const baseCreds = rules.baseCredsByHalfRound[Math.min(Math.max(0, halfIdx), rules.baseCredsByHalfRound.length - 1)] || 4250;

      let atkIdx = 0, defIdx = 0;
      const lanes = ['A', 'MID', 'B'];
      let spikeHolder = remoteSpikeCarrier || null;

      // Apply deterministic spawns OR exact host roster!
      const rosterMap = remoteRoster ? new Map(remoteRoster.map((r) => [r.id, r])) : null;
      for (const act of this.actors.values()) {
        const rr = rosterMap ? rosterMap.get(act.id) : null;
        if (rr) {
          act.side = rr.side;
          act.x = rr.x; act.y = rr.y; act.z = rr.z;
          act.yaw = rr.yaw;
          act.agentId = rr.agentId || act.agentId;
          act.creds = rr.creds;
          act.primary = rr.primary;
          act.sidearm = rr.sidearm || 'classic';
          act.ap = rr.ap || 0;
        } else {
          const spList = act.side === 'ATK' ? this.mapDef.atkSpawns : this.mapDef.defSpawns;
          const idx = act.side === 'ATK' ? atkIdx++ : defIdx++;
          const sp = spList[idx % spList.length];
          act.x = sp[0]; act.y = sp[1]; act.z = sp[2];
          act.yaw = act.side === 'ATK' ? 0 : Math.PI;
          act.creds = Math.min(rules.maxCreds, halfIdx === 0 ? 800 : Math.max(baseCreds, act.creds + baseCreds * 0.45));
          act.creds = Math.round(act.creds / 50) * 50;
          if (act.isBot) {
            act.lane = lanes[idx % lanes.length];
            act.wpIdx = 0;
            act.botPlantTimer = 0;
            act.botLastX = act.x;
            act.botLastZ = act.z;
            act.botStuckTimer = 0;
            act.botAvoidTimer = 0;
            act.botBurstCount = 0;
            act.botBurstPause = 0;
            act.botAbilityCd = 4 + Math.random() * 5;
            act.alertTargetId = null;
            act.alertTimer = 0;
            // Smart DEF site-anchor positions overlooking Site A, Mid & Site B!
            const sA = this.mapDef.sites[0];
            const sB = this.mapDef.sites[1];
            const defAnchors = [
              { x: sA.x + 2, z: sA.z - 4, lookYaw: Math.PI },
              { x: 0, z: -12, lookYaw: Math.PI },
              { x: sB.x - 2, z: sB.z - 4, lookYaw: Math.PI },
              { x: sA.x - 3, z: sA.z - 2, lookYaw: Math.PI },
              { x: sB.x + 3, z: sB.z - 2, lookYaw: Math.PI }
            ];
            act.defHoldPt = defAnchors[idx % defAnchors.length];
            this._botAutoBuy(act);
          }
        }
        act.vx = 0; act.vy = 0; act.vz = 0;
        act.pitch = 0;
        act.hp = 100;
        act.alive = true;
        act.crouching = false;
        act.slowTimer = 0;
        act.blindTimer = 0;

        const ag = global.TBValoData.AGENTS.find((a) => a.id === act.agentId) || global.TBValoData.AGENTS[0];
        act.charges = {
          c: Math.max(act.charges.c || 0, ag.skills.c.start || 1),
          q: Math.max(act.charges.q || 0, ag.skills.q.start || 1),
          e: ag.skills.e.max || 1
        };

        const wSide = global.TBValoData.WEAPONS[act.sidearm || 'classic'];
        act.ammo[act.sidearm || 'classic'] = wSide.mag;
        act.reserve[act.sidearm || 'classic'] = wSide.reserve;
        if (act.primary) {
          const wPrim = global.TBValoData.WEAPONS[act.primary];
          act.ammo[act.primary] = wPrim.mag;
          act.reserve[act.primary] = wPrim.reserve;
          act.activeSlot = 1;
        } else {
          act.activeSlot = 2;
        }

        // Deterministically give the Spike to the FIRST human ATK player (never two players!)
        if (!remoteSpikeCarrier && act.side === 'ATK') {
          if (!spikeHolder) spikeHolder = act.id;
          else if (!act.isBot && this.actors.get(spikeHolder)?.isBot) spikeHolder = act.id;
        }

        if (act.mesh) {
          act.mesh.visible = true;
          act.mesh.scale.set(1, 1, 1);
          act.mesh.position.set(act.x, act.y, act.z);
          act.mesh.rotation.y = act.yaw;
          act.mesh.updateMatrixWorld(true);
          this._setActorCameraHidden(act, act.id === this.myId);
        }
      }
      this._spectatedId = null;

      const me = this.actors.get(this.myId);
      if (me) {
        this.mySide = me.side;
        this._refreshViewmodel(this._getActiveWeaponId(me));
      }

      // Reset Spike
      this.spike.state = 'CARRIED';
      this.spike.carrierId = spikeHolder;
      this.spike.siteId = null;
      this.spike.timer = rules.spikeTimerSec;
      this.spike.defuseProgress = 0;
      this.spike.halfDefused = false;
      this.spike.beepAccum = 0;
      if (this.spike.mesh) this.spike.mesh.visible = false;

      const sideLabel = this.mySide === 'ATK'
        ? (spikeHolder === this.myId ? 'ATTAQUANTS — VOUS PORTEZ LE SPIKE [4] !' : 'ATTAQUANTS — POSEZ LE SPIKE SUR A OU B')
        : 'DÉFENSEURS — PROTÉGEZ LES SITES A & B';
      const title = num === rules.halftimeAfter + 1 ? 'CHANGEMENT DE CÔTÉ !' : `MANCHE ${num} — PHASE D'ACHAT`;
      this._showBanner(sideLabel, title, 2.8);
      if (this.sfx) this.sfx.playRoundStart();

      if (this.isHost) {
        const roster = Array.from(this.actors.values()).map((a) => ({
          id: a.id, side: a.side, x: a.x, y: a.y, z: a.z, yaw: a.yaw,
          agentId: a.agentId, creds: a.creds, primary: a.primary, sidearm: a.sidearm, ap: a.ap
        }));
        this._emitNet({
          kind: 'ROUND_START',
          num,
          atkScore: this.atkScore,
          defScore: this.defScore,
          swapped: this.swapped,
          spikeCarrierId: spikeHolder,
          roster
        });
      }
      this._updateHUD(true);
    }

    _botAutoBuy(bot) {
      if (bot.creds >= 3900) {
        bot.primary = Math.random() < 0.55 ? 'vandal' : 'phantom';
        bot.ap = 50;
        bot.creds -= 3900;
      } else if (bot.creds >= 2600) {
        bot.primary = 'spectre';
        bot.ap = 50;
        bot.creds -= 2600;
      } else if (bot.creds >= 1200) {
        bot.primary = 'stinger';
        bot.ap = 25;
        bot.creds -= 1500;
      } else if (bot.creds >= 500) {
        bot.sidearm = 'ghost';
        bot.ap = 25;
        bot.creds = Math.max(0, bot.creds - 800);
      }
      if (bot.primary) {
        const wp = global.TBValoData.WEAPONS[bot.primary];
        bot.ammo[bot.primary] = wp.mag;
        bot.reserve[bot.primary] = wp.reserve;
        bot.activeSlot = 1;
      }
    }

    _clearDynamicWorld() {
      for (const iw of this.iceWalls) this.scene.remove(iw.mesh);
      for (const sm of this.smokes) this.scene.remove(sm.mesh);
      for (const zn of this.zones) this.scene.remove(zn.mesh);
      for (const pr of this.projectiles) this.scene.remove(pr.mesh);
      for (const tr of this.tracers) this.scene.remove(tr.mesh);
      for (const ex of this.explosions) this.scene.remove(ex.mesh);
      for (const sp of this.sparks) this.scene.remove(sp.mesh);
      for (const pg of this.pings) this.scene.remove(pg.mesh);
      for (const sd of this.sonarDomes) this.scene.remove(sd.mesh);
      this.iceWalls = [];
      this.smokes = [];
      this.zones = [];
      this.projectiles = [];
      this.tracers = [];
      this.explosions = [];
      this.sparks = [];
      this.pings = [];
      this.sonarDomes = [];
    }

    _endRound(winnerSide, reason, skipNet = false) {
      if (this.phase === 'ROUND_END' || this.phase === 'MATCH_END') return;
      this.phase = 'ROUND_END';
      this.phaseTimer = global.TBValoData.SWIFTPLAY_RULES.roundEndSec;

      if (winnerSide === 'ATK') this.atkScore += 1;
      else this.defScore += 1;

      for (const act of this.actors.values()) {
        if (act.side === winnerSide) {
          act.creds = Math.min(global.TBValoData.SWIFTPLAY_RULES.maxCreds, act.creds + global.TBValoData.SWIFTPLAY_RULES.winBonus);
        }
        act.ultPts = Math.min(6, act.ultPts + 1);
      }

      const iWon = winnerSide === this.mySide;
      // Authentic Valorant Round Accolades: FLAWLESS / CLUTCH / ACE!
      const winTeam = Array.from(this.actors.values()).filter((a) => a.side === winnerSide);
      const winAlive = winTeam.filter((a) => a.alive).length;
      let accolade = reason;
      if (this._multiKill >= 5 && iWon) accolade = `🔥 ACE ! • ${reason}`;
      else if (winTeam.length > 1 && winAlive === winTeam.length) accolade = `✨ SANS FAUTE (FLAWLESS) • ${reason}`;
      else if (winTeam.length > 1 && winAlive === 1) accolade = `💎 CLUTCH ! • ${reason}`;
      this._showBanner(accolade, iWon ? 'MANCHE REMPORTÉE !' : 'MANCHE PERDUE', 3.8);
      this._renderCombatReport(true);
      if (this.sfx) this.sfx.playKill(iWon ? 4 : 1);
      if (this.isHost && !skipNet) {
        this._emitNet({
          kind: 'ROUND_END',
          winnerSide,
          reason,
          atkScore: this.atkScore,
          defScore: this.defScore
        });
      }
      this._updateHUD(true);

      const need = global.TBValoData.SWIFTPLAY_RULES.roundsToWin;
      if (this.atkScore >= need || this.defScore >= need) {
        this.phase = 'MATCH_END';
        this.phaseTimer = 0;
        const matchWinSide = this.atkScore >= need ? 'ATK' : 'DEF';
        const playerWon = matchWinSide === this.mySide;
        const summary = Array.from(this.actors.values())
          .map((a) => ({
            id: a.id,
            name: a.name,
            side: a.side,
            agentId: a.agentId,
            kills: a.kills,
            deaths: a.deaths,
            won: a.side === matchWinSide,
            score: a.kills * 650 + (a.side === matchWinSide ? 2500 : 800)
          }))
          .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);

        this._lastMatchResult = {
          winnerSide: matchWinSide,
          atkScore: this.atkScore,
          defScore: this.defScore,
          playerWon,
          summary
        };

        this._showBanner(
          `SCORE FINAL ${this.atkScore} — ${this.defScore}`,
          playerWon ? 'VICTOIRE !' : 'DÉFAITE',
          2.6
        );
        setTimeout(() => {
          if (!this.running) return;
          this._showMatchEndModal(this._lastMatchResult);
        }, 2400);
      }
    }

    _showMatchEndModal(res) {
      try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
      this.shopOpen = false;
      this.menuOpen = false;
      document.getElementById('valo-shop-overlay')?.classList.add('hidden');
      document.getElementById('valo-menu-overlay')?.classList.add('hidden');

      const ov = document.getElementById('valo-end-overlay');
      const title = document.getElementById('valo-end-title');
      const score = document.getElementById('valo-end-score');
      const tbl = document.getElementById('valo-end-table');
      const remBtn = document.getElementById('btn-valo-rematch');
      if (!ov) return;

      if (title) {
        title.textContent = res.playerWon ? '🏆 VICTOIRE !' : 'DÉFAITE';
        title.className = `valo-end-title ${res.playerWon ? 'win' : 'lose'}`;
      }
      if (score) score.textContent = `ATK ${res.atkScore} — ${res.defScore} DEF`;
      if (tbl) {
        tbl.innerHTML = `<div class="vtb-head"><span>CÔTÉ</span><span>JOUEUR</span><span>AGENT</span><span>K / D</span><span>STATUT</span></div>` +
          res.summary.map((r, i) => `
            <div class="vtb-row ${r.side === 'ATK' ? 'atk' : 'def'}">
              <span>${r.side}</span>
              <strong>${i === 0 ? '👑 ' : ''}${esc(r.name)}${r.id === this.myId ? ' (Vous)' : ''}</strong>
              <span>${esc((r.agentId || 'jett').toUpperCase())}</span>
              <span>${r.kills} / ${r.deaths}</span>
              <span style="color:${r.won ? '#2dd4bf' : '#ff6b78'}">${r.won ? 'VICTOIRE' : 'DÉFAITE'}</span>
            </div>`).join('');
      }
      if (remBtn) remBtn.classList.toggle('hidden', !this.isHost);
      ov.classList.remove('hidden');
    }

    // ========================================================================
    // INPUTS (AZERTY ZQSD + QWERTY WASD + MOUSE + SHOP + ABILITIES + SPIKE)
    // ========================================================================
    _bindInputs() {
      this._onKeyDown = (e) => {
        if (!this.running || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END') return;
        this.keys.add(e.code);

        if (e.code === 'KeyB') {
          e.preventDefault();
          this._toggleShop(!this.shopOpen);
          return;
        }
        if (e.code === 'KeyF' && this.phase === 'BUY' && this.isHost && this.humanIds.length <= 1 && !this.shopOpen && !this.menuOpen) {
          // Instant buy-phase skip in Solo!
          this.phaseTimer = 0.05;
          return;
        }
        if (e.code === 'Tab') {
          e.preventDefault();
          this.scoreboardOpen = true;
          this._renderTabBoard();
          return;
        }
        if (e.code === 'Escape') {
          if (this.shopOpen) { this._toggleShop(false); return; }
          this._toggleMenu(!this.menuOpen);
          return;
        }
        if (this.shopOpen || this.menuOpen) return;

        const me = this.actors.get(this.myId);
        if (!me || !me.alive) return;

        if (e.code === 'Digit1' && me.primary) this._switchSlot(1);
        else if (e.code === 'Digit2') this._switchSlot(2);
        else if (e.code === 'Digit3') this._switchSlot(3);
        else if (e.code === 'Digit4' && this.spike.state === 'CARRIED' && this.spike.carrierId === this.myId) {
          this._switchSlot(4);
        } else if (e.code === 'KeyR') this._startReload();
        else if (e.code === 'KeyY') {
          const wId = this._getActiveWeaponId(me);
          if (this.reloadTimer <= 0 && wId !== 'spike') {
            this.inspectAnim = 1.65;
            if (this.sfx) this.sfx.playInspect(wId === 'knife');
          }
        } else if (e.code === 'KeyZ') {
          this._placePing();
        } else if (e.code === 'KeyC') this._castAbility('c');
        else if (e.code === 'KeyQ') this._castAbility('q');
        else if (e.code === 'KeyE') {
          if (!this._canPlantOrDefuse(me)) this._castAbility('e');
        } else if (e.code === 'KeyX') this._castAbility('x');
      };

      this._onKeyUp = (e) => {
        this.keys.delete(e.code);
        if (e.code === 'Tab') {
          this.scoreboardOpen = false;
          document.getElementById('valo-tab-board')?.classList.add('hidden');
        }
      };

      this._onMouseMove = (e) => {
        if (!this.running || !this.pointerLocked || this.shopOpen || this.menuOpen) return;
        const me = this.actors.get(this.myId);
        if (!me || !me.alive) return;
        const zoomMult = this.adsActive ? 0.55 : 1.0;
        me.yaw -= e.movementX * this.sensitivity * zoomMult;
        me.pitch = clamp(me.pitch - e.movementY * this.sensitivity * zoomMult, -1.42, 1.42);
      };

      this._onMouseUp = (e) => {
        if (e.button === 0) this.mouseDown = false;
        if (e.button === 2) this._handleRightClick(false);
      };

      this._onWheel = (e) => {
        if (!this.running || !this.pointerLocked) return;
        const me = this.actors.get(this.myId);
        if (!me || !me.alive) return;
        const hasSpike = this.spike.state === 'CARRIED' && this.spike.carrierId === this.myId;
        const slots = [me.primary ? 1 : null, 2, 3, hasSpike ? 4 : null].filter(Boolean);
        const cur = slots.indexOf(me.activeSlot);
        const next = slots[(cur + (e.deltaY > 0 ? 1 : -1) + slots.length) % slots.length];
        this._switchSlot(next);
      };

      this._onPointerLockChange = () => {
        this.pointerLocked = Boolean(document.pointerLockElement && this.renderer && document.pointerLockElement === this.renderer.domElement);
        document.getElementById('valo-lock-hint')?.classList.toggle(
          'hidden',
          this.pointerLocked || this.shopOpen || this.menuOpen || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END'
        );
        if (!this.pointerLocked) {
          this.mouseDown = false;
          this.adsActive = false;
        }
      };

      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('mousemove', this._onMouseMove);
      window.addEventListener('mouseup', this._onMouseUp);
      window.addEventListener('wheel', this._onWheel, { passive: true });
      document.addEventListener('pointerlockchange', this._onPointerLockChange);
    }

    _unbindInputs() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('mousemove', this._onMouseMove);
      window.removeEventListener('mouseup', this._onMouseUp);
      window.removeEventListener('wheel', this._onWheel);
      window.removeEventListener('resize', this._onResize);
      document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    }

    _bindMobileTouchFPS() {
      // Brawl Stars-style Floating Joystick: spawns right where the left thumb touches anywhere on the left half!
      const moveZone = document.getElementById('valo-touch-move-zone');
      const stick = document.getElementById('valo-touch-stick');
      const knob = document.getElementById('valo-touch-knob');
      if (moveZone && stick && knob) {
        let sPtr = null, ox = 0, oy = 0;
        const maxR = 40;
        const positionStick = (cx, cy) => {
          stick.style.left = `${cx}px`;
          stick.style.top = `${cy}px`;
        };
        const update = (cx, cy) => {
          let dx = cx - ox, dy = cy - oy;
          const d = Math.hypot(dx, dy);
          // Smooth Brawl Stars leash: if thumb drags beyond maxR, base follows gently!
          if (d > maxR && d > 0.001) {
            const pull = d - maxR;
            ox += (dx / d) * pull * 0.55;
            oy += (dy / d) * pull * 0.55;
            positionStick(ox, oy);
            dx = (dx / d) * maxR;
            dy = (dy / d) * maxR;
          }
          this.touchMoveX = dx / maxR;
          this.touchMoveY = -dy / maxR;
          knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
        };
        const reset = () => {
          sPtr = null;
          this.touchMoveX = 0;
          this.touchMoveY = 0;
          knob.style.transform = 'translate(0px, 0px)';
          stick.classList.remove('active');
        };
        moveZone.addEventListener('pointerdown', (e) => {
          if (this.shopOpen || this.menuOpen || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END') return;
          e.preventDefault();
          this.isMobileTouch = true;
          ox = e.clientX;
          oy = e.clientY;
          sPtr = e.pointerId;
          positionStick(ox, oy);
          stick.classList.add('active');
          try { moveZone.setPointerCapture(e.pointerId); } catch {}
          update(e.clientX, e.clientY);
        });
        moveZone.addEventListener('pointermove', (e) => {
          if (e.pointerId === sPtr) { e.preventDefault(); update(e.clientX, e.clientY); }
        });
        const end = (e) => {
          if (e.pointerId === sPtr) { try { moveZone.releasePointerCapture(e.pointerId); } catch {} reset(); }
        };
        moveZone.addEventListener('pointerup', end);
        moveZone.addEventListener('pointercancel', end);
      }

      // Right-half screen: drag to aim 360° OR quick tap anywhere on empty space to fire immediately!
      const lookZone = document.getElementById('valo-touch-look');
      if (lookZone) {
        let lPtr = null, lx = 0, ly = 0, startX = 0, startY = 0, downAt = 0, movedDist = 0;
        lookZone.addEventListener('pointerdown', (e) => {
          if (this.shopOpen || this.menuOpen || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END') return;
          e.preventDefault();
          this.isMobileTouch = true;
          lPtr = e.pointerId;
          lx = startX = e.clientX;
          ly = startY = e.clientY;
          downAt = performance.now();
          movedDist = 0;
          try { lookZone.setPointerCapture(e.pointerId); } catch {}
        });
        lookZone.addEventListener('pointermove', (e) => {
          if (e.pointerId !== lPtr) return;
          e.preventDefault();
          const dx = e.clientX - lx;
          const dy = e.clientY - ly;
          movedDist += Math.hypot(dx, dy);
          const me = this.actors.get(this.myId);
          if (me && me.alive && !this.shopOpen && !this.menuOpen) {
            const sens = (this.sensitivity || 0.0021) * 2.15 * (this.adsActive ? 0.62 : 1.0);
            me.yaw -= dx * sens;
            me.pitch = Math.max(-1.42, Math.min(1.42, me.pitch - dy * sens));
          }
          lx = e.clientX; ly = e.clientY;
        });
        const lEnd = (e) => {
          if (e.pointerId !== lPtr) return;
          lPtr = null;
          try { lookZone.releasePointerCapture(e.pointerId); } catch {}
          // Quick tap on empty screen -> fire immediately!
          const elapsed = performance.now() - downAt;
          if (movedDist < 14 && elapsed < 280) {
            const me = this.actors.get(this.myId);
            if (me && me.alive && !this.shopOpen && !this.menuOpen && this.phase !== 'AGENT_SELECT' && this.phase !== 'MATCH_END') {
              const wId = this._getActiveWeaponId(me);
              if (wId !== 'spike' && this.fireCooldown <= 0) this._tryFire(false);
            }
          }
        };
        lookZone.addEventListener('pointerup', lEnd);
        lookZone.addEventListener('pointercancel', lEnd);
      }

      // Fire buttons (Right + Left secondary fire): fire immediately on tap (semi-auto/pistol/knife) + hold for full-auto!
      const bindFireBtn = (id) => {
        const btn = document.getElementById(id);
        if (!btn) return;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          this.isMobileTouch = true;
          this.mouseDown = true;
          btn.classList.add('pressed');
          try { btn.setPointerCapture(e.pointerId); } catch {}
          const me = this.actors.get(this.myId);
          if (me && me.alive && !this.shopOpen && !this.menuOpen && this.phase !== 'AGENT_SELECT' && this.phase !== 'MATCH_END') {
            const wId = this._getActiveWeaponId(me);
            if (wId !== 'spike' && this.fireCooldown <= 0) {
              this._tryFire(false);
            }
          }
        });
        const upFire = (e) => {
          this.mouseDown = false;
          btn.classList.remove('pressed');
          try { btn.releasePointerCapture(e.pointerId); } catch {}
        };
        btn.addEventListener('pointerup', upFire);
        btn.addEventListener('pointercancel', upFire);
      };
      bindFireBtn('valo-touch-fire');
      bindFireBtn('valo-touch-fire-l');

      // Hold keys helper (Jump / Spike Use)
      const bindHoldKey = (id, code) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('pointerdown', (e) => {
          e.preventDefault(); e.stopPropagation();
          this.keys.add(code);
          el.classList.add('pressed');
          try { el.setPointerCapture(e.pointerId); } catch {}
        });
        const up = (e) => {
          this.keys.delete(code);
          el.classList.remove('pressed');
          try { el.releasePointerCapture(e.pointerId); } catch {}
        };
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
      };
      bindHoldKey('valo-touch-jump', 'Space');
      bindHoldKey('valo-touch-use', 'KeyE');

      // Crouch toggle button
      document.getElementById('valo-touch-crouch')?.addEventListener('click', (e) => {
        e.stopPropagation();
        const isC = this.keys.has('ControlLeft');
        if (isC) this.keys.delete('ControlLeft');
        else this.keys.add('ControlLeft');
        e.currentTarget.classList.toggle('active', !isC);
      });

      // Ability & Weapon direct tap chips
      document.querySelectorAll('[data-valo-key]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const code = btn.dataset.valoKey;
          if (code && this._onKeyDown) this._onKeyDown({ code, preventDefault() {} });
        });
      });

      // Dismiss portrait rotate prompt if user insists
      document.getElementById('btn-valo-rotate-dismiss')?.addEventListener('click', () => {
        document.getElementById('valo-rotate-overlay')?.classList.add('dismissed');
      });

      // Tap buttons (ADS / Alt-Fire, Reload, Shop, Scoreboard, Menu)
      document.getElementById('valo-touch-ads')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.isMobileTouch = true;
        const me = this.actors.get(this.myId);
        if (!me || !me.alive) return;
        const wId = this._getActiveWeaponId(me);
        const w = wId !== 'spike' ? global.TBValoData.WEAPONS[wId] : null;
        if (w && w.burstAlt) {
          this._handleAltFire(true);
        } else {
          this._handleAltFire(!this.adsActive);
        }
        e.currentTarget.classList.toggle('active', Boolean(this.adsActive));
      });
      document.getElementById('valo-touch-reload')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this._startReload) this._startReload();
      });
      document.getElementById('valo-touch-shop')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleShop(!this.shopOpen);
      });
      document.getElementById('valo-touch-tab')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.scoreboardOpen = !this.scoreboardOpen;
        document.getElementById('valo-tab-board')?.classList.toggle('hidden', !this.scoreboardOpen);
        if (this.scoreboardOpen && this._renderScoreboard) this._renderScoreboard();
      });
      document.getElementById('valo-touch-menu')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleMenu(!this.menuOpen);
      });
    }

    _requestPointerLock() {
      const isMob = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      if (isMob) return; // Mobile uses native touch FPS controls instead of PointerLock!
      try {
        if (this.renderer && this.renderer.domElement && this.renderer.domElement.requestPointerLock) {
          this.renderer.domElement.requestPointerLock();
        }
      } catch {}
    }

    _toggleShop(open) {
      if (open && this.phase !== 'BUY') {
        this._showBanner('BOUTIQUE FERMÉE', 'ACHATS UNIQUEMENT EN PHASE D\'ACHAT', 1.4);
        return;
      }
      this.shopOpen = Boolean(open);
      document.getElementById('valo-shop-overlay')?.classList.toggle('hidden', !this.shopOpen);
      if (this.shopOpen) {
        this.menuOpen = false;
        document.getElementById('valo-menu-overlay')?.classList.add('hidden');
        try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
        this._renderShop();
      } else {
        this._requestPointerLock();
      }
    }

    _toggleMenu(open) {
      this.menuOpen = Boolean(open);
      document.getElementById('valo-menu-overlay')?.classList.toggle('hidden', !this.menuOpen);
      if (this.menuOpen) {
        this.shopOpen = false;
        document.getElementById('valo-shop-overlay')?.classList.add('hidden');
        try { if (document.pointerLockElement) document.exitPointerLock(); } catch {}
      }
    }

    // ========================================================================
    // VALORANT BUY MENU [B]
    // ========================================================================
    _renderShop() {
      const me = this.actors.get(this.myId);
      const grid = document.getElementById('valo-shop-grid');
      const crEl = document.getElementById('valo-shop-creds-val');
      if (!me || !grid) return;
      if (crEl) crEl.textContent = String(me.creds);

      const W = global.TBValoData.WEAPONS;
      const ag = global.TBValoData.AGENTS.find((a) => a.id === me.agentId) || global.TBValoData.AGENTS[0];
      const makeWepBtn = (id) => {
        const w = W[id];
        const owned = me.primary === id || me.sidearm === id;
        const canAfford = me.creds >= w.cost;
        return `<button type="button" class="valo-shop-item ${owned ? 'owned' : ''} ${!canAfford && !owned ? 'poor' : ''}" data-buy-wep="${id}">
          <div class="vsi-top"><strong>${w.name}</strong><span>${w.cost === 0 ? 'GRATUIT' : `¤ ${w.cost}`}</span></div>
          <div class="vsi-stats">Tête ${w.dmgHead} • Corps ${w.dmgBody} • ${w.mag} balles</div>
        </button>`;
      };

      grid.innerHTML = `
        <div class="valo-shop-col">
          <div class="valo-shop-cat">ARMES DE POING</div>
          ${['classic', 'ghost', 'sheriff'].map(makeWepBtn).join('')}
          <div class="valo-shop-cat" style="margin-top:10px">PM &amp; FUSILS À POMPE</div>
          ${['stinger', 'spectre', 'bucky', 'judge'].map(makeWepBtn).join('')}
        </div>
        <div class="valo-shop-col">
          <div class="valo-shop-cat">FUSILS D'ASSAUT</div>
          ${['bulldog', 'guardian', 'phantom', 'vandal'].map(makeWepBtn).join('')}
          <div class="valo-shop-cat" style="margin-top:10px">SNIPERS &amp; LOURDES</div>
          ${['marshal', 'operator', 'ares', 'odin'].map(makeWepBtn).join('')}
        </div>
        <div class="valo-shop-col">
          <div class="valo-shop-cat">BOUCLIERS</div>
          ${global.TBValoData.SHIELDS.map((sh) => {
            const owned = me.ap >= sh.ap;
            const can = me.creds >= sh.cost && !owned;
            return `<button type="button" class="valo-shop-item ${owned ? 'owned' : ''} ${!can && !owned ? 'poor' : ''}" data-buy-shield="${sh.id}">
              <div class="vsi-top"><strong>🛡️ ${sh.name} (+${sh.ap} AP)</strong><span>¤ ${sh.cost}</span></div>
              <div class="vsi-stats">Absorbe 66% des dégâts subis</div>
            </button>`;
          }).join('')}
          <div class="valo-shop-cat" style="margin-top:10px">COMPÉTENCES (${ag.name})</div>
          ${['c', 'q'].map((k) => {
            const sk = ag.skills[k];
            const keyLbl = k === 'q' ? 'A/Q' : k.toUpperCase();
            const cur = me.charges[k] || 0;
            const full = cur >= sk.max;
            const can = !full && me.creds >= sk.cost;
            return `<button type="button" class="valo-shop-item ${full ? 'owned' : ''} ${!can && !full ? 'poor' : ''}" data-buy-skill="${k}">
              <div class="vsi-top"><strong>${sk.icon} ${sk.name} [${keyLbl}] (${cur}/${sk.max})</strong><span>¤ ${sk.cost}</span></div>
              <div class="vsi-stats">${sk.desc}</div>
            </button>`;
          }).join('')}
        </div>
      `;

      grid.querySelectorAll('[data-buy-wep]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.dataset.buyWep;
          const w = W[id];
          if (!w || me.creds < w.cost || me.primary === id || me.sidearm === id) return;
          me.creds -= w.cost;
          if (w.slot === 1) { me.primary = id; me.activeSlot = 1; }
          else { me.sidearm = id; me.activeSlot = 2; }
          me.ammo[id] = w.mag;
          me.reserve[id] = w.reserve;
          this.jettKnivesActive = false;
          this._refreshViewmodel(id);
          if (this.sound) this.sound.playClick();
          this._renderShop();
          this._updateHUD(true);
        });
      });

      grid.querySelectorAll('[data-buy-shield]').forEach((b) => {
        b.addEventListener('click', () => {
          const sh = global.TBValoData.SHIELDS.find((x) => x.id === b.dataset.buyShield);
          if (!sh || me.creds < sh.cost || me.ap >= sh.ap) return;
          me.creds -= sh.cost;
          me.ap = sh.ap;
          this._emitNet({ kind: 'SHIELD', ap: me.ap });
          if (this.sound) this.sound.playClick();
          this._renderShop();
          this._updateHUD(true);
        });
      });

      grid.querySelectorAll('[data-buy-skill]').forEach((b) => {
        b.addEventListener('click', () => {
          const k = b.dataset.buySkill;
          const sk = ag.skills[k];
          if (!sk || (me.charges[k] || 0) >= sk.max || me.creds < sk.cost) return;
          me.creds -= sk.cost;
          me.charges[k] = (me.charges[k] || 0) + 1;
          if (this.sound) this.sound.playClick();
          this._renderShop();
          this._updateHUD(true);
        });
      });
    }

    // ========================================================================
    // WEAPONS, SHOOTING, REAL HITBOXES, SPARKS & AUTHORITATIVE DAMAGE
    // ========================================================================
    _getActiveWeaponId(actor) {
      if (actor.activeSlot === 4 && this.spike.state === 'CARRIED' && this.spike.carrierId === actor.id) {
        return 'spike';
      }
      if (actor.activeSlot === 1 && actor.primary) return actor.primary;
      if (actor.activeSlot === 3) return 'knife';
      return actor.sidearm || 'classic';
    }

    _switchSlot(slot) {
      const me = this.actors.get(this.myId);
      if (!me) return;
      this.jettKnivesActive = false;
      this.reloadTimer = 0;
      this.adsActive = false;
      this.inspectAnim = 0;
      this.equipAnim = 0.28;
      me.activeSlot = slot;
      this._refreshViewmodel(this._getActiveWeaponId(me));
      if (this.sfx) this.sfx.playEquip(slot === 3);
      this._updateHUD(true);
    }

    _handleRightClick(down) {
      const me = this.actors.get(this.myId);
      if (!me || !me.alive) return;
      const wId = this._getActiveWeaponId(me);
      if (wId === 'spike') { this.adsActive = false; return; }
      const w = global.TBValoData.WEAPONS[wId];
      if (down && w && w.burstAlt) {
        this._tryFire(true);
        return;
      }
      this.adsActive = Boolean(w && w.zoom > 1.0 && down);
    }

    _startReload() {
      const me = this.actors.get(this.myId);
      if (!me || !me.alive || this.reloadTimer > 0 || this.jettKnivesActive) return;
      const wId = this._getActiveWeaponId(me);
      if (wId === 'spike') return;
      const w = global.TBValoData.WEAPONS[wId];
      if (!w || w.reloadSec <= 0) return;
      if ((me.ammo[wId] || 0) >= w.mag || (me.reserve[wId] || 0) <= 0) return;
      this.reloadTimer = w.reloadSec;
      this._reloadDur = w.reloadSec;
      this._reloadMidDone = false;
      this.inspectAnim = 0;
      this.adsActive = false;
      if (this.sfx) this.sfx.playReload('out');
    }

    _tryFire(isBurstAlt = false) {
      if (this.fireCooldown > 0 || this.reloadTimer > 0) return;
      const me = this.actors.get(this.myId);
      if (!me || !me.alive) return;

      const wId = this._getActiveWeaponId(me);
      if (wId === 'spike') return;

      // Jett Blade Storm Knives!
      if (this.jettKnivesActive && this.jettKnivesCount > 0) {
        this.jettKnivesCount -= 1;
        this.fireCooldown = 0.22;
        this._fireHitscan(me, {
          id: 'knife', name: 'Tempête de lames', dmgHead: 48, dmgBody: 26, dmgLeg: 24, range: 140, spread: 0.0005, pellets: 1
        }, 0x38bdf8);
        if (this.sfx) this.sfx.playAbility('dash');
        if (this.jettKnivesCount <= 0) {
          this.jettKnivesActive = false;
          this._refreshViewmodel(this._getActiveWeaponId(me));
        } else {
          this._refreshViewmodel('knife');
        }
        return;
      }

      const w = global.TBValoData.WEAPONS[wId];
      if (!w) return;

      if (w.id !== 'knife') {
        const mag = me.ammo[wId] || 0;
        if (mag <= 0) { this._startReload(); return; }
        const take = isBurstAlt ? Math.min(3, mag) : 1;
        me.ammo[wId] = mag - take;
        if (me.ammo[wId] <= 0 && (me.reserve[wId] || 0) > 0) this._startReload();

        this.fireCooldown = (isBurstAlt ? 0.38 : 60 / w.rpm) * (this.empressTimer > 0 ? 0.72 : 1.0);
        const speed = Math.hypot(me.vx, me.vz);
        const moveSpread = speed > 3.2 ? 0.036 : speed > 1.2 ? 0.011 : 0;
        const jumpSpread = !me.onGround ? 0.072 : 0;
        const adsMult = this.adsActive ? 0.55 : 1.0;

        const shots = isBurstAlt ? take : w.pellets;
        for (let s = 0; s < shots; s++) {
          const sp = (w.spread * adsMult) + moveSpread + jumpSpread + (isBurstAlt ? 0.022 : 0) + this.recoilPitch * 0.22;
          this._fireHitscan(me, { ...w, spread: sp }, 0xffe49e);
        }

        this.recoilPitch = Math.min(0.18, this.recoilPitch + w.recoil * (this.adsActive ? 0.72 : 1.0));
        this.recoilYaw += (Math.random() - 0.5) * w.recoil * 0.45;
        this.inspectAnim = 0;
        this._muzzleTimer = 0.055;
        if (this.sfx) this.sfx.playGunshot(wId, 0);
        this._emitNet({
          kind: 'FIRE_FX', weaponId: wId,
          x: me.x, y: me.y + (me.crouching ? CROUCH_H : EYE_H), z: me.z,
          yaw: me.yaw, pitch: me.pitch
        });
      } else {
        this.fireCooldown = 0.44;
        this.inspectAnim = 0;
        this.knifeSlashAnim = 0.28;
        this.knifeSlashDir *= -1;
        this._fireHitscan(me, w, 0x7dd3fc);
        if (this.sfx) this.sfx.playGunshot('knife', 0);
      }
      this._updateHUD(true);
    }

    _fireHitscan(shooter, w, tracerHex = 0xffe49e) {
      if (shooter && shooter.mesh && shooter.mesh.userData) {
        shooter.mesh.userData.muzzleTimer = 0.075;
      }
      const origin = new THREE.Vector3(shooter.x, shooter.y + (shooter.crouching ? CROUCH_H : EYE_H), shooter.z);
      const dir = new THREE.Vector3(0, 0, -1);
      const eul = new THREE.Euler(
        shooter.pitch + (shooter.id === this.myId ? this.recoilPitch : 0),
        shooter.yaw + (shooter.id === this.myId ? this.recoilYaw : 0),
        0,
        'YXZ'
      );
      dir.applyEuler(eul);
      if (w.spread > 0) {
        dir.x += (Math.random() - 0.5) * w.spread * 2;
        dir.y += (Math.random() - 0.5) * w.spread * 2;
        dir.z += (Math.random() - 0.5) * w.spread * 2;
        dir.normalize();
      }

      this._ray.set(origin, dir);
      this._ray.far = w.range || 140;

      // Refresh live world matrices for ALL alive enemies right before raycast (ZERO ghost hitboxes!)
      const targets = [];
      for (const sb of this.solidBoxes) targets.push(sb.mesh);
      for (const iw of this.iceWalls) if (iw.hp > 0) targets.push(iw.mesh);
      if (this.phase === 'BUY') {
        for (const bb of this.buyBarrierMeshes) targets.push(bb.mesh);
      }
      for (const act of this.actors.values()) {
        if (!act.alive || act.id === shooter.id || act.side === shooter.side || !act.mesh) continue;
        act.mesh.position.set(act.x, act.y, act.z);
        act.mesh.rotation.y = act.yaw;
        act.mesh.scale.y = act.crouching ? 0.72 : 1.0;
        act.mesh.updateMatrixWorld(true);
        targets.push(act.mesh);
      }

      const hits = this._ray.intersectObjects(targets, true);
      let endPt = origin.clone().addScaledVector(dir, Math.min(w.range || 100, 90));
      let hitWallDist = w.range || 140;
      let hitActorDirectly = false;

      if (hits.length > 0) {
        const hit = hits[0];
        endPt = hit.point;
        hitWallDist = hit.distance;
        const ud = hit.object.userData || {};

        if (ud.iceWall) {
          this._spawnImpactSpark(endPt, 0x5eead4);
          ud.iceWall.hp -= w.dmgBody || 35;
          if (ud.iceWall.hp <= 0) {
            this.scene.remove(ud.iceWall.mesh);
            if (this.sfx) this.sfx.playAbility('ice');
          }
        } else if (ud.actorId) {
          hitActorDirectly = true;
          const victim = this.actors.get(ud.actorId);
          if (victim && victim.alive) {
            const isHS = ud.part === 'head';
            const dmg = isHS ? w.dmgHead : ud.part === 'leg' ? w.dmgLeg : w.dmgBody;
            this._spawnImpactSpark(endPt, isHS ? 0xff4655 : 0xfacc15);
            this._reportHit(shooter, victim, dmg, isHS, w.name || w.id);
          }
        } else {
          this._spawnImpactSpark(endPt, 0xffd27d);
        }
      }

      // Wide heavy beam proximity hit detection (Operator wide shot!)
      if (!hitActorDirectly && w.wideShot > 0) {
        let bestVictim = null;
        let bestDist = hitWallDist;
        let bestIsHS = false;
        let bestPt = null;
        for (const act of this.actors.values()) {
          if (!act.alive || act.id === shooter.id || act.side === shooter.side) continue;
          const bodyY = act.y + (act.crouching ? 0.8 : 1.15);
          const headY = act.y + (act.crouching ? 1.15 : 1.67);
          const toBody = new THREE.Vector3(act.x - origin.x, bodyY - origin.y, act.z - origin.z);
          const proj = toBody.dot(dir);
          if (proj <= 0.4 || proj >= bestDist) continue;
          const closestPt = origin.clone().addScaledVector(dir, proj);
          const perpBody = Math.hypot(closestPt.x - act.x, (closestPt.y - bodyY) * 0.72, closestPt.z - act.z);
          const perpHead = Math.hypot(closestPt.x - act.x, closestPt.y - headY, closestPt.z - act.z);
          if (perpHead <= w.wideShot + 0.16) {
            bestDist = proj; bestVictim = act; bestIsHS = true; bestPt = closestPt;
          } else if (perpBody <= w.wideShot + 0.28) {
            bestDist = proj; bestVictim = act; bestIsHS = false; bestPt = closestPt;
          }
        }
        if (bestVictim) {
          endPt = bestPt;
          const dmg = bestIsHS ? w.dmgHead : w.dmgBody;
          this._spawnImpactSpark(endPt, bestIsHS ? 0xff4655 : 0xfacc15);
          this._reportHit(shooter, bestVictim, dmg, bestIsHS, w.name || w.id);
        }
      }

      if (w.id !== 'knife') {
        this._spawnTracer(origin.clone().addScaledVector(dir, 0.55), endPt, tracerHex, Boolean(w.wideShot));
      }
    }

    // Unified shooter-verified hit reporting (Host applies & broadcasts; Guest requests Host!)
    _reportHit(attacker, victim, rawDmg, isHS, weaponName) {
      if (!victim || !victim.alive || this.phase !== 'LIVE') return;
      if (this.isHost) {
        this._applyDamageAuthoritative(attacker, victim, rawDmg, isHS, weaponName);
      } else if (attacker && attacker.id === this.myId) {
        // Immediate local tactile feedback for zero-latency gunplay feel!
        this.hitmarkerTimer = 0.17;
        this.hitmarkerHS = isHS;
        if (this.sfx) this.sfx.playHit(isHS);
        this._showDmgPopup(rawDmg, isHS);
        this._emitNet({
          kind: 'HIT_REQ',
          attackerId: attacker.id,
          victimId: victim.id,
          dmg: rawDmg,
          isHS,
          weaponName
        });
      }
    }

    _applyDamageAuthoritative(attacker, victim, rawDmg, isHS, weaponName) {
      if (!victim || !victim.alive || this.phase !== 'LIVE') return;

      const hadShield = victim.ap > 0;
      let hpDmg = rawDmg;
      if (victim.ap > 0) {
        const absorb = Math.min(victim.ap, Math.round(rawDmg * 0.66));
        victim.ap -= absorb;
        hpDmg = Math.max(1, rawDmg - absorb);
      }
      victim.hp = Math.max(0, victim.hp - hpDmg);

      // Tactical Bot Alert & Team Callout when hit (immediately turn toward attacker!)
      if (attacker && victim.alive && victim.hp > 0) {
        if (victim.isBot) {
          victim.alertTargetId = attacker.id;
          victim.alertTimer = 4.5;
          victim.lastKnownX = attacker.x;
          victim.lastKnownZ = attacker.z;
        }
        for (const ally of this.actors.values()) {
          if (ally.isBot && ally.alive && ally.side === victim.side && ally.id !== victim.id) {
            if (dist2D(ally.x, ally.z, victim.x, victim.z) < 22) {
              ally.alertTargetId = attacker.id;
              ally.alertTimer = 3.5;
              ally.lastKnownX = attacker.x;
              ally.lastKnownZ = attacker.z;
            }
          }
        }
      }

      let phoenixRebirthed = false;
      if (victim.hp <= 0) {
        if (victim.id === this.myId && this.phoenixAnchor && this.phoenixUltTimer > 0) {
          victim.hp = 100;
          victim.x = this.phoenixAnchor.x;
          victim.y = this.phoenixAnchor.y;
          victim.z = this.phoenixAnchor.z;
          this.phoenixAnchor = null;
          this.phoenixUltTimer = 0;
          phoenixRebirthed = true;
          this._showBanner('PHOENIX ULTIME', 'REVENU À LA VIE !', 1.8);
          if (this.sfx) this.sfx.playAbility('heal');
        } else {
          victim.alive = false;
          victim.deaths += 1;
          if (victim.mesh) victim.mesh.visible = false;

          if (this.spike.state === 'CARRIED' && this.spike.carrierId === victim.id) {
            this.spike.state = 'DROPPED';
            this.spike.carrierId = null;
            this.spike.x = victim.x; this.spike.y = victim.y; this.spike.z = victim.z;
            this._syncSpikeMesh();
          }

          if (attacker) {
            attacker.kills += 1;
            attacker.creds = Math.min(global.TBValoData.SWIFTPLAY_RULES.maxCreds, attacker.creds + global.TBValoData.SWIFTPLAY_RULES.killBonus);
            attacker.ultPts = Math.min(6, attacker.ultPts + 1);
          }
        }
      }

      // Broadcast authoritative DMG result to all clients!
      this._emitNet({
        kind: 'DMG',
        attackerId: attacker ? attacker.id : null,
        victimId: victim.id,
        rawDmg,
        hadShield,
        isHS,
        weaponName,
        newHp: victim.hp,
        newAp: victim.ap,
        alive: victim.alive,
        kills: attacker ? attacker.kills : 0,
        deaths: victim.deaths,
        phoenixRebirthed,
        spike: { state: this.spike.state, carrierId: this.spike.carrierId, x: this.spike.x, y: this.spike.y, z: this.spike.z }
      });

      this._onDamageVisuals(attacker, victim, rawDmg, hadShield, isHS, weaponName, !victim.alive && !phoenixRebirthed);
      if (!victim.alive && !phoenixRebirthed) {
        this._checkRoundWinByElimination();
      }
      this._updateHUD(true);
    }

    _onDamageVisuals(attacker, victim, rawDmg, hadShield, isHS, weaponName, killed) {
      if (attacker && attacker.id === this.myId) {
        this.hitmarkerTimer = 0.18;
        this.hitmarkerHS = isHS;
        if (this.sfx) this.sfx.playHit(isHS);
        this._showDmgPopup(rawDmg, isHS);
        if (killed) {
          this._multiKill += 1;
          if (this.sfx) this.sfx.playKill(this._multiKill);
          this._showKillBanner(victim.name, this._multiKill, isHS);
          if (this.jettKnivesActive) {
            this.jettKnivesCount = 5;
            this._refreshViewmodel('knife');
          }
          if (this.empressTimer > 0 && attacker) {
            attacker.hp = Math.min(125, attacker.hp + 50);
            if (this.sfx) this.sfx.playAbility('heal');
          }
        }
      }
      if (attacker && attacker.id === this.myId && victim && victim.id !== this.myId) {
        this._recordCombat(victim, rawDmg, isHS, true);
      }
      if (victim && victim.id === this.myId) {
        if (attacker && attacker.id !== this.myId) this._recordCombat(attacker, rawDmg, isHS, false);
        this.damageAlpha = Math.min(0.88, this.damageAlpha + 0.56);
        this.recoilPitch = Math.min(0.16, this.recoilPitch + 0.025);
        if (this.sfx) this.sfx.playDamageTaken(hadShield);
        const hpBox = document.getElementById('valo-hp-box');
        if (hpBox) {
          hpBox.classList.add('dmg-flash');
          setTimeout(() => hpBox.classList.remove('dmg-flash'), 260);
        }
        if (killed) this._renderCombatReport(true);
      }
      if (killed) {
        if (victim) victim._deathAnim = 0.001;
        this._pushKillFeed(
          attacker ? attacker.name : 'ZONE',
          victim ? victim.name : 'JOUEUR',
          weaponName,
          isHS,
          attacker && attacker.side === this.mySide
        );
      }
    }

    _recordCombat(otherActor, dmg, isHS, isDealt) {
      if (!otherActor) return;
      let entry = this.combatLog.get(otherActor.id);
      if (!entry) {
        entry = { name: otherActor.name, agentId: otherActor.agentId || 'jett', dealt: 0, dealtH: 0, dealtB: 0, taken: 0, takenH: 0, takenB: 0 };
        this.combatLog.set(otherActor.id, entry);
      }
      if (isDealt) {
        entry.dealt += Math.round(dmg);
        if (isHS) entry.dealtH += 1; else entry.dealtB += 1;
      } else {
        entry.taken += Math.round(dmg);
        if (isHS) entry.takenH += 1; else entry.takenB += 1;
      }
    }

    _renderCombatReport(show = true) {
      const el = document.getElementById('valo-combat-report');
      if (!el) return;
      if (!show || this.combatLog.size === 0) {
        el.classList.add('hidden');
        return;
      }
      const rows = Array.from(this.combatLog.values()).slice(0, 5);
      el.innerHTML = `<div class="vcr-head">RAPPORT DE COMBAT</div>` + rows.map((r) => `
        <div class="vcr-row">
          <div class="vcr-name">${esc(r.name)} <span>${esc((r.agentId || '').toUpperCase())}</span></div>
          <div class="vcr-stats">
            <span class="vcr-dealt">▲ ${r.dealt} <small>(${r.dealtH}🎯 ${r.dealtB}●)</small></span>
            <span class="vcr-taken">▼ ${r.taken} <small>(${r.takenH}🎯 ${r.takenB}●)</small></span>
          </div>
        </div>
      `).join('');
      el.classList.remove('hidden');
    }

    _placePing(remotePos = null, remoteName = null) {
      let pt = remotePos;
      const me = this.actors.get(this.myId);
      if (!pt) {
        if (!me || !me.alive) return;
        const origin = new THREE.Vector3(me.x, me.y + (me.crouching ? CROUCH_H : EYE_H), me.z);
        const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(me.pitch, me.yaw, 0, 'YXZ'));
        pt = this._raycastWallPoint(origin, dir, 75);
        this._emitNet({ kind: 'PING', x: pt.x, y: pt.y, z: pt.z, senderName: me.name });
      }
      // Keep only latest ping clean & visible
      while (this.pings.length >= 2) {
        const old = this.pings.shift();
        this.scene.remove(old.mesh);
      }
      const g = new THREE.Group();
      const col = 0x38bdf8;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.05, 6.5, 8),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
      );
      beam.position.y = 3.25;
      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      diamond.position.y = 1.4;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.45, 20),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.06;
      g.add(beam, diamond, ring);
      g.position.set(pt.x, Math.max(0, pt.y), pt.z);
      this.scene.add(g);
      this.pings.push({ mesh: g, diamond, x: pt.x, y: Math.max(0, pt.y), z: pt.z, label: remoteName || (me ? me.name : 'PING'), age: 0, maxAge: 6.5 });
      if (this.sfx) this.sfx.playPing();
    }

    _spawnSonarDome(x, y, z, hex = 0x38bdf8, maxRad = 36) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 20, 14),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.34, wireframe: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      m.position.set(x, y, z);
      this.scene.add(m);
      this.sonarDomes.push({ mesh: m, age: 0, maxAge: 1.35, maxRad });
      if (this.sfx) this.sfx.playSonarPulse();
    }

    _showDmgPopup(dmg, isHS) {
      const el = document.getElementById('valo-dmg-pop');
      if (!el) return;
      el.textContent = `-${dmg}${isHS ? ' ◎' : ''}`;
      el.classList.toggle('hs', Boolean(isHS));
      el.classList.remove('hidden');
      clearTimeout(this._dmgPopTimeout);
      this._dmgPopTimeout = setTimeout(() => el.classList.add('hidden'), 420);
    }

    _showKillBanner(victimName, multi, isHS) {
      const el = document.getElementById('valo-kill-banner');
      const t = document.getElementById('valo-kill-title');
      const s = document.getElementById('valo-kill-sub');
      if (!el) return;
      const titles = ['ÉLIMINATION', 'DOUBLE KILL !', 'TRIPLE KILL !', 'QUADRA KILL !!', 'ACE !!!'];
      if (t) t.textContent = titles[Math.min(titles.length - 1, Math.max(0, multi - 1))];
      if (s) s.textContent = `${victimName}${isHS ? ' • TIR EN TÊTE' : ''}`;
      el.classList.remove('hidden');
      clearTimeout(this._killBannerTimeout);
      this._killBannerTimeout = setTimeout(() => el.classList.add('hidden'), 1900);
    }

    _checkRoundWinByElimination() {
      if (this.phase !== 'LIVE' || !this.isHost) return;
      let atkAlive = 0, defAlive = 0;
      for (const a of this.actors.values()) {
        if (!a.alive) continue;
        if (a.side === 'ATK') atkAlive++;
        else defAlive++;
      }
      if (defAlive === 0) {
        this._endRound('ATK', 'DÉFENSEURS ÉLIMINÉS');
      } else if (atkAlive === 0 && this.spike.state !== 'PLANTED') {
        this._endRound('DEF', 'ATTAQUANTS ÉLIMINÉS');
      }
    }

    // ========================================================================
    // 20 FULL 3D TACTICAL ABILITIES (SYNCED OVER P2P!)
    // ========================================================================
    _castAbility(slot) {
      const me = this.actors.get(this.myId);
      if (!me || !me.alive || this.phase === 'AGENT_SELECT') return;
      const ag = global.TBValoData.AGENTS.find((a) => a.id === me.agentId) || global.TBValoData.AGENTS[0];
      const sk = ag.skills[slot];
      if (!sk) return;

      if (sk.id === 'satchel' && this.activeSatchel) {
        this._detonateSatchel();
        return;
      }
      if (sk.id === 'rendezvous' && this.chamberAnchor) {
        if (this.phase === 'BUY') return;
        me.x = this.chamberAnchor.x; me.y = this.chamberAnchor.y; me.z = this.chamberAnchor.z;
        this.chamberAnchor = null;
        this._showBanner('CHAMBER', 'TÉLÉPORTATION RENDEZ-VOUS !', 1.3);
        if (this.sfx) this.sfx.playAbility('tp');
        this._updateHUD(true);
        return;
      }

      if (slot === 'x') {
        if (me.ultPts < (sk.ultPts || 6)) {
          this._showBanner('ULTIME NON PRÊT', `${me.ultPts}/${sk.ultPts || 6} POINTS`, 1.2);
          return;
        }
        me.ultPts = 0;
      } else {
        this.castAnim = 0.30;
        this.inspectAnim = 0;
        if ((me.charges[slot] || 0) <= 0) return;
        me.charges[slot] -= 1;
      }

      const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(me.pitch, me.yaw, 0, 'YXZ')).normalize();
      const flatFwd = new THREE.Vector3(-Math.sin(me.yaw), 0, -Math.cos(me.yaw)).normalize();
      const eye = new THREE.Vector3(me.x, me.y + EYE_H, me.z);

      if (sk.id === 'dash') {
        const dir = this._getMoveInputDir(me);
        const dVec = dir.lengthSq() > 0.01 ? dir : flatFwd;
        me.vx = dVec.x * 26;
        me.vz = dVec.z * 26;
        me.vy = Math.max(me.vy, 2.2);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'updraft') {
        me.vy = 11.2;
        me.onGround = false;
        if (this.sfx) this.sfx.playAbility('updraft');
      } else if (sk.id === 'cloudburst' || sk.id === 'smoke') {
        const dist = sk.id === 'smoke' ? 14.0 : 9.0;
        const pt = this._raycastWallPoint(eye, fwd, dist);
        const r = sk.id === 'smoke' ? 3.8 : 2.9;
        const dur = sk.id === 'smoke' ? 15 : 7;
        const hex = sk.id === 'smoke' ? 0x312e81 : 0xcbd5e1;
        this._spawnSmoke(pt.x, Math.max(1.8, pt.y), pt.z, r, dur, hex);
        this._emitNet({ kind: 'ABILITY', ab: 'smoke', x: pt.x, y: Math.max(1.8, pt.y), z: pt.z, r, dur, hex });
        if (this.sfx) this.sfx.playAbility('smoke');
      } else if (sk.id === 'knives') {
        this.jettKnivesActive = true;
        this.jettKnivesCount = 5;
        this._refreshViewmodel('knife');
        this._showBanner('JETT ULTIME', 'TEMPÊTE DE LAMES ACTIVÉE !', 1.6);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'grenade') {
        this._spawnProjectile('raze_cluster', me, eye.clone().addScaledVector(fwd, 0.7), fwd.clone().multiplyScalar(17).add(new THREE.Vector3(0, 4.2, 0)), 0xf97316, 1.35);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'satchel') {
        const pr = this._spawnProjectile('satchel', me, eye.clone().addScaledVector(fwd, 0.6), fwd.clone().multiplyScalar(12).add(new THREE.Vector3(0, 3.0, 0)), 0xf59e0b, 4.0);
        this.activeSatchel = pr;
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'boombot') {
        this._spawnProjectile('boombot', me, new THREE.Vector3(me.x + flatFwd.x * 1.1, me.y + 0.35, me.z + flatFwd.z * 1.1), flatFwd.clone().multiplyScalar(8.5), 0xf97316, 6.0);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'rocket') {
        this._spawnProjectile('rocket', me, eye.clone().addScaledVector(fwd, 0.8), fwd.clone().multiplyScalar(28), 0xef4444, 3.0);
        this._showBanner('RAZE ULTIME', 'BOUQUET FINAL !', 1.4);
        if (this.sfx) this.sfx.playExplosion(0);
      } else if (sk.id === 'tp') {
        if (this.phase === 'BUY') return;
        const pt = this._raycastWallPoint(eye, fwd, 18.0);
        me.x = clamp(pt.x - flatFwd.x * 0.8, this.mapDef.bounds.minX + 1, this.mapDef.bounds.maxX - 1);
        me.z = clamp(pt.z - flatFwd.z * 0.8, this.mapDef.bounds.minZ + 1, this.mapDef.bounds.maxZ - 1);
        me.y = Math.max(0, Math.min(3.1, pt.y - 0.8));
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (sk.id === 'ult_tp') {
        if (this.phase === 'BUY') return;
        const s0 = this.mapDef.sites[0];
        const s1 = this.mapDef.sites[1];
        const d0 = dist2D(me.x, me.z, s0.x, s0.z);
        const dest = d0 < 18 ? s1 : s0;
        me.x = dest.x; me.y = 0.1; me.z = dest.z;
        this._showBanner('OMEN ULTIME', `TÉLÉPORTÉ SUR ${dest.label} !`, 1.8);
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (sk.id === 'paranoia' || sk.id === 'flash') {
        this._triggerFlashCone(me, sk.id === 'paranoia' ? 22 : 16, sk.id === 'paranoia' ? 0x6366f1 : 0xfef08a);
        this._emitNet({ kind: 'ABILITY', ab: 'flash', x: me.x, y: me.y, z: me.z, yaw: me.yaw, range: sk.id === 'paranoia' ? 22 : 16 });
        if (this.sfx) this.sfx.playAbility('flash');
      } else if (sk.id === 'firewall') {
        for (let i = 1; i <= 5; i++) {
          const fx = me.x + flatFwd.x * (i * 2.2), fz = me.z + flatFwd.z * (i * 2.2);
          this._spawnZone('fire', me, fx, fz, 1.5, 3.2, 8.0, 0xf97316);
          this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'fire', x: fx, z: fz, r: 1.5, h: 3.2, dur: 8.0, hex: 0xf97316 });
        }
        if (this.sfx) this.sfx.playAbility('smoke');
      } else if (sk.id === 'molly') {
        const pt = this._raycastWallPoint(eye, fwd, 12.0);
        this._spawnZone('fire', me, pt.x, pt.z, 3.4, 0.45, 7.0, 0xf97316);
        this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'fire', x: pt.x, z: pt.z, r: 3.4, h: 0.45, dur: 7.0, hex: 0xf97316 });
        if (this.sfx) this.sfx.playAbility('smoke');
      } else if (sk.id === 'rebirth') {
        this.phoenixAnchor = { x: me.x, y: me.y, z: me.z };
        this.phoenixUltTimer = 10.0;
        this._showBanner('PHOENIX ULTIME', 'REVANCHE ACTIVE (10s) !', 1.6);
        if (this.sfx) this.sfx.playAbility('heal');
      } else if (sk.id === 'icewall') {
        const center = this._raycastWallPoint(eye, fwd, 6.0);
        const right = new THREE.Vector3(Math.cos(me.yaw), 0, -Math.sin(me.yaw));
        for (let i = -1.5; i <= 1.5; i += 1.0) {
          const ix = center.x + right.x * i * 1.45, iz = center.z + right.z * i * 1.45;
          this._spawnIceSegment(ix, iz, me.yaw);
          this._emitNet({ kind: 'ABILITY', ab: 'ice', x: ix, z: iz, yaw: me.yaw });
        }
        if (this.sfx) this.sfx.playAbility('ice');
      } else if (sk.id === 'sloworb') {
        const pt = this._raycastWallPoint(eye, fwd, 12.0);
        this._spawnZone('slow', me, pt.x, pt.z, 3.8, 0.16, 8.5, 0x2dd4bf);
        this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'slow', x: pt.x, z: pt.z, r: 3.8, h: 0.16, dur: 8.5, hex: 0x2dd4bf });
        if (this.sfx) this.sfx.playAbility('ice');
      } else if (sk.id === 'heal') {
        me.hp = 100;
        this._emitNet({ kind: 'HEAL', hp: 100 });
        this._showBanner('SAGE SOIN', '100 HP RESTAURÉS', 1.2);
        if (this.sfx) this.sfx.playAbility('heal');
      } else if (sk.id === 'res') {
        const deadAlly = Array.from(this.actors.values()).find((a) => !a.alive && a.side === me.side && a.id !== me.id);
        if (deadAlly) {
          deadAlly.alive = true; deadAlly.hp = 100; deadAlly.ap = 25;
          deadAlly.x = me.x + flatFwd.x * 2.2; deadAlly.y = me.y; deadAlly.z = me.z + flatFwd.z * 2.2;
          if (deadAlly.mesh) deadAlly.mesh.visible = true;
          this._showBanner('SAGE ULTIME', `${deadAlly.name} RANIMÉ !`, 2.0);
        } else {
          me.hp = 100; me.ap = 50;
          this._emitNet({ kind: 'HEAL', hp: 100, ap: 50 });
          this._showBanner('SAGE ULTIME', '100 HP + 50 BOUCLIER !', 1.6);
        }
        if (this.sfx) this.sfx.playAbility('heal');
      } else if (sk.id === 'leer') {
        this._triggerFlashCone(me, 22, 0xe879f9);
        this._emitNet({ kind: 'ABILITY', ab: 'flash', x: me.x, y: me.y, z: me.z, yaw: me.yaw, range: 22 });
        if (this.sfx) this.sfx.playAbility('flash');
      } else if (sk.id === 'devour') {
        me.hp = Math.min(125, me.hp + 55);
        this._emitNet({ kind: 'HEAL', hp: me.hp });
        this._showBanner('REYNA DÉVORATION', `${Math.ceil(me.hp)} HP !`, 1.2);
        if (this.sfx) this.sfx.playAbility('heal');
      } else if (sk.id === 'dismiss') {
        const dir = this._getMoveInputDir(me);
        const dVec = dir.lengthSq() > 0.01 ? dir : flatFwd;
        me.vx = dVec.x * 24; me.vz = dVec.z * 24;
        this.neonSprintTimer = Math.max(this.neonSprintTimer, 2.0);
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (sk.id === 'empress') {
        this.empressTimer = 12.0;
        me.hp = Math.min(125, me.hp + 40);
        this._showBanner('REYNA ULTIME', 'IMPÉRATRICE ACTIVE (12s) !', 1.8);
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (sk.id === 'shockbolt') {
        this._spawnProjectile('raze_sub', me, eye.clone().addScaledVector(fwd, 0.7), fwd.clone().multiplyScalar(22), 0x60a5fa, 1.1);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'recon' || sk.id === 'owlpulse' || sk.id === 'spycam' || sk.id === 'neuraltheft') {
        const dur = sk.id === 'neuraltheft' ? 6.5 : sk.id === 'recon' ? 6.0 : 4.5;
        this.revealTimer = Math.max(this.revealTimer, dur);
        this._spawnSonarDome(me.x, me.y + 1.2, me.z, sk.id === 'neuraltheft' ? 0xfacc15 : 0x38bdf8, 38);
        this._showBanner(sk.name.toUpperCase(), `SONAR ACTIF — ENNEMIS RÉVÉLÉS (${dur.toFixed(0)}s) !`, 2.0);
      } else if (sk.id === 'hunterfury') {
        const endPt = eye.clone().addScaledVector(fwd, 75);
        this._spawnTracer(eye.clone().addScaledVector(fwd, 0.8), endPt, 0x38bdf8, true);
        for (const act of this.actors.values()) {
          if (!act.alive || act.side === me.side) continue;
          const toA = new THREE.Vector3(act.x - eye.x, (act.y + 1.1) - eye.y, act.z - eye.z);
          const proj = toA.dot(fwd);
          if (proj > 0 && proj < 75) {
            const perp = toA.clone().addScaledVector(fwd, -proj).length();
            if (perp < 1.8) this._reportHit(me, act, 95, false, 'Fureur du chasseur');
          }
        }
        this._showBanner('SOVA ULTIME', 'FUREUR DU CHASSEUR !', 1.5);
        if (this.sfx) this.sfx.playExplosion(0);
      } else if (sk.id === 'trademark' || sk.id === 'tripwire' || sk.id === 'relaybolt') {
        const pt = this._raycastWallPoint(eye, fwd, 12.0);
        const hex = sk.id === 'trademark' ? 0xfbbf24 : 0x38bdf8;
        this._spawnZone('slow', me, pt.x, pt.z, 3.8, 0.20, 9.0, hex);
        this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'slow', x: pt.x, z: pt.z, r: 3.8, h: 0.20, dur: 9.0, hex });
        if (this.sfx) this.sfx.playAbility('ice');
      } else if (sk.id === 'headhunter') {
        this._fireHitscan(me, {
          id: 'headhunter', name: 'Chasseur de têtes', dmgHead: 88, dmgBody: 52, dmgLeg: 40, range: 180, spread: 0.0005, pellets: 1, wideShot: 0.22
        }, 0xfbbf24);
        if (this.sfx) this.sfx.playGunshot('sheriff', 0);
      } else if (sk.id === 'rendezvous') {
        this.chamberAnchor = { x: me.x, y: me.y, z: me.z };
        me.charges[slot] = 1;
        this._spawnZone('slow', me, me.x, me.z, 1.4, 0.12, 16.0, 0xfbbf24);
        this._showBanner('CHAMBER ANCRE', 'RÉAPPUYEZ SUR [E] POUR VOUS TÉLÉPORTER !', 1.8);
        if (this.sfx) this.sfx.playAbility('tp');
      } else if (sk.id === 'tourdeforce') {
        me.primary = 'operator';
        me.activeSlot = 1;
        me.ammo.operator = 5;
        me.reserve.operator = 10;
        this._refreshViewmodel('operator');
        this._showBanner('CHAMBER ULTIME', 'SNIPER DORÉ TOUR DE FORCE ÉQUIPÉ !', 2.0);
        if (this.sfx) this.sfx.playAgentLock();
      } else if (sk.id === 'cybercage') {
        const pt = this._raycastWallPoint(eye, fwd, 11.0);
        this._spawnSmoke(pt.x, 1.9, pt.z, 3.2, 9.0, 0x0ea5e9);
        this._spawnZone('slow', me, pt.x, pt.z, 3.2, 0.2, 9.0, 0x38bdf8);
        this._emitNet({ kind: 'ABILITY', ab: 'smoke', x: pt.x, y: 1.9, z: pt.z, r: 3.2, dur: 9.0, hex: 0x0ea5e9 });
        if (this.sfx) this.sfx.playAbility('smoke');
      } else if (sk.id === 'fastlane') {
        const right = new THREE.Vector3(Math.cos(me.yaw), 0, -Math.sin(me.yaw));
        for (let i = 1; i <= 4; i++) {
          const bx = me.x + flatFwd.x * (i * 2.8), bz = me.z + flatFwd.z * (i * 2.8);
          this._spawnSmoke(bx + right.x * 2.1, 1.8, bz + right.z * 2.1, 1.6, 7.5, 0x06b6d4);
          this._spawnSmoke(bx - right.x * 2.1, 1.8, bz - right.z * 2.1, 1.6, 7.5, 0x06b6d4);
        }
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'highgear') {
        this.neonSprintTimer = 4.5;
        const dir = this._getMoveInputDir(me);
        const dVec = dir.lengthSq() > 0.01 ? dir : flatFwd;
        me.vx = dVec.x * 22; me.vz = dVec.z * 22;
        this._showBanner('NEON VITESSE SUPÉRIEURE', 'HYPER-SPRINT (+55%) !', 1.4);
        if (this.sfx) this.sfx.playAbility('dash');
      } else if (sk.id === 'overdrive') {
        this.neonSprintTimer = Math.max(this.neonSprintTimer, 5.0);
        this._fireHitscan(me, {
          id: 'overdrive', name: 'Surcharge Neon', dmgHead: 95, dmgBody: 65, dmgLeg: 50, range: 130, spread: 0.001, pellets: 1, wideShot: 0.35
        }, 0x22d3ee);
        this._showBanner('NEON ULTIME', 'SURCHARGE ÉLECTRIQUE !', 1.4);
        if (this.sfx) this.sfx.playAgentEntrance('neon');
      }

      this._updateHUD(true);
    }

    _raycastWallPoint(origin, dir, maxDist) {
      this._ray.set(origin, dir);
      this._ray.far = maxDist;
      const hits = this._ray.intersectObjects(this.solidBoxes.map((s) => s.mesh), false);
      if (hits.length > 0) return hits[0].point.clone();
      return origin.clone().addScaledVector(dir, maxDist);
    }

    _spawnSmoke(x, y, z, radius, dur, hex) {
      const mat = new THREE.MeshStandardMaterial({
        color: hex, roughness: 0.92, transparent: true, opacity: 0.95, side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 14), mat);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.smokes.push({ x, y, z, radius, age: 0, maxAge: dur, mesh });
    }

    _spawnIceSegment(x, z, yaw) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: 0x5eead4, emissive: 0x0d9488, emissiveIntensity: 0.25, roughness: 0.22, clearcoat: 0.85
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.42, 3.2, 0.72), mat);
      mesh.position.set(x, 1.6, z);
      mesh.rotation.y = yaw;
      mesh.castShadow = true;
      const seg = { x, z, r: 0.95, hp: 380, age: 0, maxAge: 28, mesh };
      mesh.userData.iceWall = seg;
      this.scene.add(mesh);
      this.iceWalls.push(seg);
    }

    _spawnZone(kind, owner, x, z, radius, height, dur, hex) {
      const mat = new THREE.MeshBasicMaterial({
        color: hex, transparent: true, opacity: kind === 'fire' ? 0.56 : 0.44, side: THREE.DoubleSide, depthWrite: false
      });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 20), mat);
      mesh.position.set(x, height / 2 + 0.05, z);
      this.scene.add(mesh);
      this.zones.push({ kind, owner, x, z, radius, age: 0, maxAge: dur, tickAccum: 0, mesh });
    }

    _spawnProjectile(kind, owner, pos, vel, hex, fuse) {
      const geo = kind === 'boombot' ? new THREE.BoxGeometry(0.45, 0.32, 0.52) : new THREE.SphereGeometry(0.18, 10, 8);
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.6 }));
      mesh.position.copy(pos);
      this.scene.add(mesh);
      const pr = { kind, owner, pos: pos.clone(), vel: vel.clone(), age: 0, fuse, mesh };
      this.projectiles.push(pr);
      return pr;
    }

    _detonateSatchel() {
      const pr = this.activeSatchel;
      if (!pr) return;
      this.activeSatchel = null;
      pr.age = pr.fuse + 1;
      const me = this.actors.get(this.myId);
      if (me && me.alive) {
        const dx = me.x - pr.pos.x, dy = (me.y + 0.8) - pr.pos.y, dz = me.z - pr.pos.z;
        const d = Math.hypot(dx, dy, dz);
        if (d < 5.5) {
          const force = (1 - d / 5.5) * 18.5;
          me.vx += (dx / Math.max(0.2, d)) * force;
          me.vz += (dz / Math.max(0.2, d)) * force;
          me.vy = Math.max(me.vy, 9.8);
          me.onGround = false;
        }
      }
      this._explodeAt(pr.pos, pr.owner, 4.5, 60, 'Pack Explosif', 0xf59e0b);
    }

    _explodeAt(pos, owner, radius, maxDmg, name, hex = 0xf97316) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.5, 16, 12),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending })
      );
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.explosions.push({ mesh, maxR: radius, age: 0, maxAge: 0.45 });

      const me = this.actors.get(this.myId);
      const distToMe = me ? Math.hypot(me.x - pos.x, me.z - pos.z) : 0;
      if (this.sfx) this.sfx.playExplosion(distToMe);

      for (const act of this.actors.values()) {
        if (!act.alive || (owner && act.side === owner.side && act.id !== owner.id)) continue;
        if (owner && act.id === owner.id && name === 'Pack Explosif') continue;
        const d = Math.hypot(act.x - pos.x, (act.y + 0.9) - pos.y, act.z - pos.z);
        if (d < radius) {
          const dmg = Math.round(maxDmg * (1 - (d / radius) * 0.65));
          this._reportHit(owner, act, dmg, false, name);
        }
      }
    }

    _triggerFlashCone(caster, range, hex) {
      const fwd = new THREE.Vector3(-Math.sin(caster.yaw), 0, -Math.cos(caster.yaw));
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 12, 10),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
      );
      mesh.position.set(caster.x + fwd.x * 4.5, caster.y + EYE_H, caster.z + fwd.z * 4.5);
      this.scene.add(mesh);
      this.explosions.push({ mesh, maxR: 3.2, age: 0, maxAge: 0.35 });

      for (const act of this.actors.values()) {
        if (!act.alive || act.side === caster.side) continue;
        const dx = act.x - caster.x, dz = act.z - caster.z;
        const d = Math.hypot(dx, dz);
        if (d < range && (dx * fwd.x + dz * fwd.z) / Math.max(0.1, d) > 0.35) {
          act.blindTimer = 2.6;
          if (act.id === this.myId) this.blindAlpha = 1.0;
        }
      }
    }

    _spawnTracer(start, end, hex, thick = false) {
      if (thick) {
        const diff = end.clone().sub(start);
        const len = Math.max(0.2, diff.length());
        const geo = new THREE.CylinderGeometry(0.068, 0.068, len, 8, 1, true);
        const mat = new THREE.MeshBasicMaterial({
          color: 0xffd26a,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const beam = new THREE.Mesh(geo, mat);
        beam.position.copy(start).addScaledVector(diff, 0.5);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().divideScalar(len));
        this.scene.add(beam);
        this.tracers.push({ mesh: beam, mat, age: 0, maxAge: 0.28 });
        return;
      }
      const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
      const mat = new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: 0.88 });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      this.tracers.push({ mesh: line, mat, age: 0, maxAge: 0.095 });
    }

    _spawnImpactSpark(pt, hex) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
      );
      mesh.position.copy(pt);
      this.scene.add(mesh);
      this.sparks.push({ mesh, age: 0, maxAge: 0.22 });
    }

    // ========================================================================
    // MOVEMENT, COLLISION, RAMPS & TELEPORTERS
    // ========================================================================
    _getMoveInputDir(actor) {
      let f = this.touchMoveY || 0, r = this.touchMoveX || 0;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) f += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) f -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) r += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) r -= 1;
      const v = new THREE.Vector3();
      if (Math.abs(f) < 0.04 && Math.abs(r) < 0.04) return v;
      const sin = Math.sin(actor.yaw), cos = Math.cos(actor.yaw);
      v.set(-sin * f + cos * r, 0, -cos * f - sin * r).normalize();
      return v;
    }

    _getFloorHeightAt(x, z, curY) {
      let h = 0;
      for (const r of this.ramps) {
        if (x >= r.x - r.w / 2 && x <= r.x + r.w / 2 && z >= r.z - r.d / 2 && z <= r.z + r.d / 2) {
          let frac = 0;
          if (r.dir === 'S') frac = (z - (r.z - r.d / 2)) / r.d;
          else if (r.dir === 'N') frac = ((r.z + r.d / 2) - z) / r.d;
          else if (r.dir === 'E') frac = (x - (r.x - r.w / 2)) / r.w;
          else frac = ((r.x + r.w / 2) - x) / r.w;
          const ry = r.yLow + clamp(frac, 0, 1) * (r.yHigh - r.yLow);
          if (ry <= curY + 0.72) h = Math.max(h, ry);
        }
      }
      for (const sb of this.solidBoxes) {
        if (x + PLAYER_R > sb.minX && x - PLAYER_R < sb.maxX && z + PLAYER_R > sb.minZ && z - PLAYER_R < sb.maxZ) {
          if (sb.maxY <= curY + 0.62) h = Math.max(h, sb.maxY);
        }
      }
      return h;
    }

    _resolveCollisions(actor, nx, nz) {
      // Swept sub-stepping prevents tunneling through walls, ice walls or barriers during Jett Dash!
      const totalD = dist2D(actor.x, actor.z, nx, nz);
      const steps = Math.max(1, Math.min(8, Math.ceil(totalD / 0.28)));
      let x = actor.x;
      let z = actor.z;
      const stepX = (nx - actor.x) / steps;
      const stepZ = (nz - actor.z) / steps;

      const pushBox = (minX, maxX, minZ, maxZ, minY, maxY) => {
        if (actor.y + 1.6 < minY || actor.y + 0.58 >= maxY) return;
        const cx = clamp(x, minX, maxX);
        const cz = clamp(z, minZ, maxZ);
        const dx = x - cx, dz = z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < PLAYER_R * PLAYER_R) {
          if (d2 > 0.00001) {
            const d = Math.sqrt(d2);
            const push = PLAYER_R - d;
            x += (dx / d) * push;
            z += (dz / d) * push;
          } else {
            const dl = Math.abs(x - minX), dr = Math.abs(maxX - x), dn = Math.abs(z - minZ), ds = Math.abs(maxZ - z);
            const m = Math.min(dl, dr, dn, ds);
            if (m === dl) x = minX - PLAYER_R;
            else if (m === dr) x = maxX + PLAYER_R;
            else if (m === dn) z = minZ - PLAYER_R;
            else z = maxZ + PLAYER_R;
          }
        }
      };

      const atkLine = (this.mapDef.buyLineAtkZ != null ? this.mapDef.buyLineAtkZ : 17) + 0.72;
      const defLine = (this.mapDef.buyLineDefZ != null ? this.mapDef.buyLineDefZ : -17) - 0.72;

      for (let s = 0; s < steps; s++) {
        x = clamp(x + stepX, this.mapDef.bounds.minX + 0.6, this.mapDef.bounds.maxX - 0.6);
        z = clamp(z + stepZ, this.mapDef.bounds.minZ + 0.6, this.mapDef.bounds.maxZ - 0.6);

        // HARD IMPENETRABLE BUY-PHASE BARRIER CLAMP (impossible to walk, jump, dash or clip past!)
        if (this.phase === 'BUY') {
          if (actor.side === 'ATK' && z < atkLine) z = atkLine;
          if (actor.side === 'DEF' && z > defLine) z = defLine;
        }

        for (const sb of this.solidBoxes) pushBox(sb.minX, sb.maxX, sb.minZ, sb.maxZ, sb.minY, sb.maxY);
        if (this.phase === 'BUY') {
          for (const bb of this.buyBarrierMeshes) pushBox(bb.minX, bb.maxX, bb.minZ, bb.maxZ, 0, 14);
        }
        for (const iw of this.iceWalls) {
          if (iw.hp <= 0) continue;
          pushBox(iw.x - 0.78, iw.x + 0.78, iw.z - 0.78, iw.z + 0.78, 0, 3.4);
        }
      }
      actor.x = x;
      actor.z = z;
    }

    // ========================================================================
    // SPIKE PLANT, DEFUSE, 3D MODEL ANIMATION & WORLD SYNC
    // ========================================================================
    _getSiteAt(x, z) {
      for (const s of this.mapDef.sites) {
        if (Math.abs(x - s.x) <= s.r && Math.abs(z - s.z) <= s.r) return s;
      }
      return null;
    }

    _canPlantOrDefuse(me) {
      if (this.phase !== 'LIVE') return false;
      if (me.side === 'ATK' && this.spike.state === 'CARRIED' && this.spike.carrierId === me.id && this._getSiteAt(me.x, me.z)) return true;
      if (me.side === 'DEF' && this.spike.state === 'PLANTED' && dist2D(me.x, me.z, this.spike.x, this.spike.z) < 3.2) return true;
      return false;
    }

    _syncSpikeMesh() {
      if (!this.spike.mesh) return;
      const showWorld = this.spike.state === 'PLANTED' || this.spike.state === 'DROPPED';
      this.spike.mesh.visible = showWorld;
      if (showWorld) {
        this.spike.mesh.position.set(this.spike.x, this.spike.y, this.spike.z);
        const isPlanted = this.spike.state === 'PLANTED';
        if (this.spike.beam) {
          this.spike.beam.visible = true;
          this.spike.beam.material.color.setHex(isPlanted ? 0xff4655 : 0xfacc15);
          this.spike.beam.material.opacity = isPlanted ? 0.30 : 0.22;
        }
        if (this.spike.ring) {
          this.spike.ring.material.color.setHex(isPlanted ? 0xff4655 : 0xfacc15);
        }
        if (this.spike.core) {
          this.spike.core.material.color.setHex(isPlanted ? 0xff4655 : 0x38bdf8);
        }
        if (this.spike.light) {
          this.spike.light.color.setHex(isPlanted ? 0xff4655 : 0xfacc15);
        }
      }
    }

    _updateSpikeAndPrompt(dt) {
      const me = this.actors.get(this.myId);
      const promptEl = document.getElementById('valo-action-prompt');
      const progWrap = document.getElementById('valo-progress-wrap');
      const progLbl = document.getElementById('valo-progress-lbl');
      const progFill = document.getElementById('valo-progress-fill');

      // Pick up dropped Spike (Host authoritative)
      if (this.isHost && this.spike.state === 'DROPPED') {
        for (const a of this.actors.values()) {
          if (a.alive && a.side === 'ATK' && dist2D(a.x, a.z, this.spike.x, this.spike.z) < 2.0) {
            this.spike.state = 'CARRIED';
            this.spike.carrierId = a.id;
            this._syncSpikeMesh();
            break;
          }
        }
      }

      // Animate Planted / Dropped 3D Spike & Escalating Countdown!
      if (this.spike.mesh && this.spike.mesh.visible) {
        const now = performance.now() * 0.004;
        if (this.spike.core) this.spike.core.rotation.y = now * 1.4;
        if (this.spike.ring) {
          const pulse = 1 + ((now * 0.7) % 1.0) * 1.4;
          this.spike.ring.scale.setScalar(pulse);
          this.spike.ring.material.opacity = Math.max(0.08, 0.85 * (1 - ((now * 0.7) % 1.0)));
        }
      }

      if (this.spike.state === 'PLANTED' && this.phase === 'LIVE') {
        this.spike.timer = Math.max(0, this.spike.timer - dt);
        const urgency = clamp(1 - this.spike.timer / 45, 0, 1);
        const interval = this.spike.timer < 5 ? 0.14 : this.spike.timer < 10 ? 0.26 : this.spike.timer < 20 ? 0.50 : 1.0;
        this.spike.beepAccum += dt;
        if (this.spike.beepAccum >= interval) {
          this.spike.beepAccum = 0;
          if (this.sfx) this.sfx.playSpikeBeep(urgency);
          if (this.spike.core) this.spike.core.scale.setScalar(1.55);
        } else if (this.spike.core) {
          this.spike.core.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 10);
        }
        if (this.isHost && this.spike.timer <= 0) {
          this.spike.state = 'DETONATED';
          this._explodeAt(new THREE.Vector3(this.spike.x, this.spike.y + 1, this.spike.z), null, 24, 999, 'SPIKE', 0x38bdf8);
          this._endRound('ATK', 'LE SPIKE A EXPLOSÉ !');
        }
      }

      // Local player Plant / Defuse hold
      let promptTxt = '';
      let showProg = false;
      if (me && me.alive && this.phase === 'LIVE' && !this.shopOpen && !this.menuOpen) {
        const site = this._getSiteAt(me.x, me.z);
        const holdingSpike = this._getActiveWeaponId(me) === 'spike';
        const holdingPlant = this.keys.has('KeyE') || this.keys.has('Digit4') || (holdingSpike && this.mouseDown);
        const holdingDefuse = this.keys.has('KeyE') || this.keys.has('Digit4');

        if (me.side === 'ATK' && this.spike.state === 'CARRIED' && this.spike.carrierId === me.id && site) {
          promptTxt = `Maintenez [E] ou [4] (ou Clic G avec le Spike) pour poser sur ${site.label}`;
          if (holdingPlant) {
            this.plantHold += dt;
            this._plantTickAccum += dt;
            if (this._plantTickAccum >= 0.55) {
              this._plantTickAccum = 0;
              if (this.sfx) this.sfx.playPlantTick(false);
            }
            showProg = true;
            if (progLbl) progLbl.textContent = `POSE DU SPIKE (${site.label})... ${(4.0 - this.plantHold).toFixed(1)}s`;
            if (progFill) progFill.style.width = `${clamp((this.plantHold / 4.0) * 100, 0, 100)}%`;
            if (this.plantHold >= 4.0) {
              this._completeSpikePlant(me, site);
            }
          } else {
            this.plantHold = 0;
            this._plantTickAccum = 0;
          }
        } else if (me.side === 'DEF' && this.spike.state === 'PLANTED' && dist2D(me.x, me.z, this.spike.x, this.spike.z) < 3.2) {
          promptTxt = 'Maintenez [E] pour désamorcer le Spike (palier 50% sauvegardé)';
          if (holdingDefuse) {
            this.defuseHold = Math.max(this.defuseHold, this.spike.halfDefused ? 3.5 : 0) + dt;
            this._plantTickAccum += dt;
            if (this._plantTickAccum >= 0.55) {
              this._plantTickAccum = 0;
              if (this.sfx) this.sfx.playPlantTick(true);
            }
            if (this.defuseHold >= 3.5 && !this.spike.halfDefused) {
              this.spike.halfDefused = true;
              this._emitNet({ kind: 'HALF_DEFUSE' });
            }
            showProg = true;
            if (progLbl) progLbl.textContent = this.spike.halfDefused ? `DÉSAMORÇAGE (50% ✓) ${(7.0 - this.defuseHold).toFixed(1)}s` : `DÉSAMORÇAGE... ${(7.0 - this.defuseHold).toFixed(1)}s`;
            if (progFill) progFill.style.width = `${clamp((this.defuseHold / 7.0) * 100, 0, 100)}%`;
            if (this.defuseHold >= 7.0) {
              this.spike.state = 'DEFUSED';
              this.defuseHold = 0;
              this._emitNet({ kind: 'DEFUSE_DONE', defuserName: me.name });
              if (this.isHost) this._endRound('DEF', 'SPIKE DÉSAMORCÉ !');
            }
          } else {
            this.defuseHold = this.spike.halfDefused ? 3.5 : 0;
            this._plantTickAccum = 0;
          }
        } else {
          this.plantHold = 0;
          this.defuseHold = this.spike.halfDefused ? 3.5 : 0;
        }
      }

      if (promptEl) {
        promptEl.textContent = promptTxt;
        promptEl.classList.toggle('hidden', !promptTxt || showProg);
      }
      if (progWrap) progWrap.classList.toggle('hidden', !showProg);
    }

    _completeSpikePlant(planter, site, skipNet = false) {
      if (this.spike.state === 'PLANTED') return;
      this.plantHold = 0;
      this.spike.state = 'PLANTED';
      this.spike.carrierId = null;
      this.spike.x = planter.x;
      this.spike.y = planter.y;
      this.spike.z = planter.z;
      this.spike.siteId = site.id;
      this.spike.timer = global.TBValoData.SWIFTPLAY_RULES.spikeTimerSec;
      this.spike.halfDefused = false;
      this._syncSpikeMesh();

      // Switch local player back from Slot 4 to primary/sidearm!
      if (planter.id === this.myId && planter.activeSlot === 4) {
        planter.activeSlot = planter.primary ? 1 : 2;
        this._refreshViewmodel(this._getActiveWeaponId(planter));
      }

      planter.creds = Math.min(9000, planter.creds + 300);
      planter.ultPts = Math.min(6, planter.ultPts + 1);
      this._showBanner(`ALERTE ${site.label}`, 'SPIKE POSÉ ! (45s)', 2.4);
      if (this.sfx) this.sfx.playSpikeBeep(0.6);
      if (!skipNet) {
        this._emitNet({ kind: 'PLANT', planterId: planter.id, x: this.spike.x, y: this.spike.y, z: this.spike.z, siteId: site.id });
      }
      this._updateHUD(true);
    }

    // ========================================================================
    // SMART TACTICAL AI BOTS (HOST-AUTHORITATIVE ONLY — ZERO DESYNC!)
    // ========================================================================
    _hasClearLOS(ax, ay, az, bx, by, bz) {
      const a = new THREE.Vector3(ax, ay, az);
      const b = new THREE.Vector3(bx, by, bz);
      const dir = b.clone().sub(a);
      const dist = dir.length();
      if (dist < 0.2) return true;
      dir.divideScalar(dist);

      for (const sm of this.smokes) {
        const toC = new THREE.Vector3(sm.x - ax, sm.y - ay, sm.z - az);
        const proj = toC.dot(dir);
        if (proj > 0 && proj < dist) {
          const perp2 = toC.lengthSq() - proj * proj;
          if (perp2 < sm.radius * sm.radius * 0.85) return false;
        }
      }

      this._ray.set(a, dir);
      this._ray.far = dist - 0.35;
      const blockers = this.solidBoxes.map((s) => s.mesh);
      for (const iw of this.iceWalls) if (iw.hp > 0) blockers.push(iw.mesh);
      return this._ray.intersectObjects(blockers, false).length === 0;
    }

    // ========================================================================
    // SMART TACTICAL AI BOTS (OBSTACLE STEERING, ROLES, CALLOUTS & ABILITIES!)
    // ========================================================================
    _isPointBlocked(x, z, y = 0) {
      if (x < this.mapDef.bounds.minX + 0.8 || x > this.mapDef.bounds.maxX - 0.8 || z < this.mapDef.bounds.minZ + 0.8 || z > this.mapDef.bounds.maxZ - 0.8) {
        return true;
      }
      const pad = PLAYER_R + 0.22;
      for (const sb of this.solidBoxes) {
        if (y + 1.5 < sb.minY || y + 0.62 >= sb.maxY) continue;
        if (x > sb.minX - pad && x < sb.maxX + pad && z > sb.minZ - pad && z < sb.maxZ + pad) return true;
      }
      for (const iw of this.iceWalls) {
        if (iw.hp <= 0) continue;
        if (Math.abs(x - iw.x) < 1.15 && Math.abs(z - iw.z) < 1.15) return true;
      }
      return false;
    }

    _turnToward(curYaw, targetYaw, maxStep) {
      let diff = targetYaw - curYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return curYaw + clamp(diff, -maxStep, maxStep);
    }

    _steerBot(bot, goalX, goalZ, spd, dt) {
      const dx = goalX - bot.x, dz = goalZ - bot.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.35) return;

      let desiredAng = Math.atan2(dz, dx);

      // Anti-stuck detection: check real displacement over 0.42s
      bot.botStuckTimer += dt;
      if (bot.botStuckTimer >= 0.42) {
        const moved = dist2D(bot.x, bot.z, bot.botLastX, bot.botLastZ);
        bot.botLastX = bot.x;
        bot.botLastZ = bot.z;
        bot.botStuckTimer = 0;
        if (moved < 0.38) {
          // Pick cleanest unobstructed sidestep tangent around the crate/corner!
          const sideSign = Math.random() < 0.5 ? 1 : -1;
          const tests = [sideSign * 1.1, -sideSign * 1.1, sideSign * 1.75, -sideSign * 1.75, Math.PI * 0.85];
          for (const off of tests) {
            const tx = bot.x + Math.cos(desiredAng + off) * 1.8;
            const tz = bot.z + Math.sin(desiredAng + off) * 1.8;
            if (!this._isPointBlocked(tx, tz, bot.y)) {
              bot.botAvoidAngle = desiredAng + off;
              bot.botAvoidTimer = 0.75;
              break;
            }
          }
        }
      }

      let moveAng = desiredAng;
      if (bot.botAvoidTimer > 0) {
        bot.botAvoidTimer -= dt;
        moveAng = bot.botAvoidAngle;
      } else {
        // Proactive 3-whisker obstacle avoidance BEFORE hitting a crate or wall!
        const probe = 1.45;
        if (this._isPointBlocked(bot.x + Math.cos(desiredAng) * probe, bot.z + Math.sin(desiredAng) * probe, bot.y)) {
          const offsets = [0.62, -0.62, 1.15, -1.15, 1.65, -1.65];
          for (const off of offsets) {
            const ang = desiredAng + off;
            if (!this._isPointBlocked(bot.x + Math.cos(ang) * probe, bot.z + Math.sin(ang) * probe, bot.y)) {
              moveAng = ang;
              break;
            }
          }
        }
      }

      const vx = Math.cos(moveAng) * spd;
      const vz = Math.sin(moveAng) * spd;
      const targetYaw = Math.atan2(-vx, -vz);
      bot.yaw = this._turnToward(bot.yaw, targetYaw, dt * 8.5);
      bot.pitch *= Math.pow(0.05, dt);
      this._resolveCollisions(bot, bot.x + vx * dt, bot.z + vz * dt);
    }

    _botTryAbility(bot, enemy, dist) {
      if (bot.botAbilityCd > 0) return;
      if (bot.agentId === 'sage' && bot.hp < 58) {
        bot.hp = Math.min(100, bot.hp + 38);
        bot.botAbilityCd = 14;
        if (this.sfx) this.sfx.playAbility('heal');
        return;
      }
      if (!enemy) return;
      if ((bot.agentId === 'omen' || bot.agentId === 'jett') && bot.hp < 72 && dist > 6) {
        const mx = (bot.x + enemy.x) * 0.5;
        const mz = (bot.z + enemy.z) * 0.5;
        const hex = bot.agentId === 'omen' ? 0x312e81 : 0xcbd5e1;
        this._spawnSmoke(mx, 2.0, mz, 3.2, 8.5, hex);
        this._emitNet({ kind: 'ABILITY', ab: 'smoke', x: mx, y: 2.0, z: mz, r: 3.2, dur: 8.5, hex });
        bot.botAbilityCd = 13;
        return;
      }
      if (bot.agentId === 'raze' && dist > 7 && dist < 24) {
        const start = new THREE.Vector3(bot.x, bot.y + 1.5, bot.z);
        const dir = new THREE.Vector3(enemy.x - bot.x, 2.5, enemy.z - bot.z).normalize();
        this._spawnProjectile('raze_cluster', bot, start, dir.multiplyScalar(14), 0xf97316, 1.35);
        bot.botAbilityCd = 14;
        return;
      }
      if (bot.agentId === 'phoenix' && dist < 18) {
        this._spawnZone('fire', bot, enemy.x, enemy.z, 3.0, 0.45, 5.5, 0xf97316);
        this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'fire', x: enemy.x, z: enemy.z, r: 3.0, h: 0.45, dur: 5.5, hex: 0xf97316 });
        bot.botAbilityCd = 14;
        return;
      }
      if (bot.agentId === 'sage' && dist < 20) {
        this._spawnZone('slow', bot, enemy.x, enemy.z, 3.5, 0.16, 6.5, 0x2dd4bf);
        this._emitNet({ kind: 'ABILITY', ab: 'zone', zKind: 'slow', x: enemy.x, z: enemy.z, r: 3.5, h: 0.16, dur: 6.5, hex: 0x2dd4bf });
        bot.botAbilityCd = 13;
      }
    }

    _updateBots(dt) {
      if (this.phase !== 'LIVE' || !this.isHost) return;
      // Fair, fun, human-like bot tuning (gives real tactical duels instead of instant aimbot laser beams!)
      const mobMercy = this.isMobileTouch ? 1.28 : 1.0;
      const accScale = (this.botDiff === 'radiant' ? 1.05 : this.botDiff === 'pro' ? 1.65 : 2.65) * mobMercy;
      const burstFireDelay = (this.botDiff === 'radiant' ? 0.21 : this.botDiff === 'pro' ? 0.32 : 0.46) * (this.isMobileTouch ? 1.18 : 1.0);
      const turnRate = this.botDiff === 'radiant' ? 7.4 : this.botDiff === 'pro' ? 5.0 : 3.2;

      // Determine which single ATK bot should recover a dropped Spike & which single DEF bot should defuse
      let droppedPickerId = null;
      if (this.spike.state === 'DROPPED') {
        let bestD = Infinity;
        for (const a of this.actors.values()) {
          if (a.isBot && a.alive && a.side === 'ATK') {
            const d = dist2D(a.x, a.z, this.spike.x, this.spike.z);
            if (d < bestD) { bestD = d; droppedPickerId = a.id; }
          }
        }
      }
      let defuserBotId = null;
      if (this.spike.state === 'PLANTED') {
        let bestD = Infinity;
        for (const a of this.actors.values()) {
          if (a.isBot && a.alive && a.side === 'DEF') {
            const d = dist2D(a.x, a.z, this.spike.x, this.spike.z);
            if (d < bestD) { bestD = d; defuserBotId = a.id; }
          }
        }
      }

      for (const bot of this.actors.values()) {
        if (!bot.isBot || !bot.alive) continue;
        if (bot.slowTimer > 0) bot.slowTimer -= dt;
        if (bot.blindTimer > 0) bot.blindTimer -= dt;
        if (bot.botFireCd > 0) bot.botFireCd -= dt;
        if (bot.botBurstPause > 0) bot.botBurstPause -= dt;
        if (bot.botAbilityCd > 0) bot.botAbilityCd -= dt;
        if (bot.alertTimer > 0) bot.alertTimer -= dt;

        // 1. Scan for visible enemies (preferring closest threat!)
        let bestEnemy = null, bestDist = 56;
        if (bot.blindTimer <= 0) {
          for (const other of this.actors.values()) {
            if (!other.alive || other.side === bot.side) continue;
            const d = dist2D(bot.x, bot.z, other.x, other.z);
            if (d < bestDist && this._hasClearLOS(bot.x, bot.y + 1.5, bot.z, other.x, other.y + 1.35, other.z)) {
              bestDist = d;
              bestEnemy = other;
            }
          }
        }

        // Self-heal Sage if low HP even out of combat
        if (bot.agentId === 'sage' && bot.hp < 55) this._botTryAbility(bot, bestEnemy, bestDist);

        // 2. Engage spotted enemy with realistic burst fire, counter-strafing & abilities!
        if (bestEnemy) {
          bot.botPlantTimer = 0;
          bot.lastKnownX = bestEnemy.x;
          bot.lastKnownZ = bestEnemy.z;
          bot.alertTimer = 3.5;

          const dx = bestEnemy.x - bot.x, dz = bestEnemy.z - bot.z;
          const targetYaw = Math.atan2(-dx, -dz);
          const targetPitch = Math.atan2((bestEnemy.y + (bestEnemy.crouching ? 0.9 : 1.26)) - (bot.y + 1.5), Math.max(0.5, bestDist));
          bot.yaw = this._turnToward(bot.yaw, targetYaw, dt * turnRate);
          bot.pitch += (targetPitch - bot.pitch) * Math.min(1, dt * 8);

          // Try tactical agent ability!
          this._botTryAbility(bot, bestEnemy, bestDist);

          // Tactical counter-strafing (pause to shoot accurately during bursts, strafe between bursts!)
          bot.botStrafeTimer -= dt;
          if (bot.botStrafeTimer <= 0) {
            bot.botStrafeTimer = 0.55 + Math.random() * 0.75;
            bot.botStrafeDir *= -1;
          }
          const strafeSpd = (bot.slowTimer > 0 ? 1.2 : bot.botBurstPause > 0 ? 3.5 : 1.45);
          const nx = bot.x + Math.cos(bot.yaw) * bot.botStrafeDir * strafeSpd * dt;
          const nz = bot.z - Math.sin(bot.yaw) * bot.botStrafeDir * strafeSpd * dt;
          if (!this._isPointBlocked(nx, nz, bot.y)) {
            this._resolveCollisions(bot, nx, nz);
          } else {
            bot.botStrafeDir *= -1;
          }

          // Check aim alignment before firing so bots don't shoot sideways while turning
          let yawErr = targetYaw - bot.yaw;
          while (yawErr > Math.PI) yawErr -= Math.PI * 2;
          while (yawErr < -Math.PI) yawErr += Math.PI * 2;

          if (Math.abs(yawErr) < 0.32 && bot.botFireCd <= 0 && bot.botBurstPause <= 0) {
            bot.botFireCd = burstFireDelay + Math.random() * 0.12;
            bot.botBurstCount += 1;
            if (bot.botBurstCount >= 3) {
              bot.botBurstCount = 0;
              bot.botBurstPause = this.botDiff === 'radiant' ? 0.42 : this.botDiff === 'pro' ? 0.72 : 1.08;
            }
            // Share spotted enemy location with all allied bots (real team comms!)
            for (const ally of this.actors.values()) {
              if (ally.isBot && ally.alive && ally.side === bot.side && ally.id !== bot.id && ally.alertTimer < 1.5) {
                ally.alertTimer = 3.0;
                ally.lastKnownX = bestEnemy.x;
                ally.lastKnownZ = bestEnemy.z;
              }
            }
            const wId = this._getActiveWeaponId(bot);
            const w = global.TBValoData.WEAPONS[wId] || global.TBValoData.WEAPONS.classic;
            this._fireHitscan(bot, { ...w, spread: (w.spread + 0.036) * accScale }, 0xffb48a);
            const me = this.actors.get(this.myId);
            if (this.sfx && me) this.sfx.playGunshot(wId, dist2D(bot.x, bot.z, me.x, me.z));
          }
        } else {
          // 3. Smart Role-Driven Objective Navigation!
          const moveSpd = bot.slowTimer > 0 ? 2.4 : 5.1;

          if (bot.side === 'DEF' && this.spike.state === 'PLANTED') {
            // ALL DEF bots rotate to the planted Spike; closest defuses, others cover!
            const dSp = dist2D(bot.x, bot.z, this.spike.x, this.spike.z);
            if (bot.id === defuserBotId && dSp < 2.6) {
              bot.yaw = Math.atan2(-(this.spike.x - bot.x), -(this.spike.z - bot.z));
              this.spike.defuseProgress += dt;
              if (this.spike.defuseProgress >= 3.5) this.spike.halfDefused = true;
              if (this.spike.defuseProgress >= 7.0) {
                this.spike.state = 'DEFUSED';
                this._endRound('DEF', `${bot.name} A DÉSAMORCÉ LE SPIKE !`);
              }
            } else if (dSp > (bot.id === defuserBotId ? 2.1 : 6.0)) {
              this._steerBot(bot, this.spike.x, this.spike.z, moveSpd, dt);
            } else {
              // Cover the defuser by scanning angles!
              bot.botScanPhase += dt * 1.4;
              bot.yaw += Math.sin(bot.botScanPhase) * dt * 1.1;
            }
          } else if (bot.side === 'ATK' && bot.id === droppedPickerId) {
            // Nearest ATK bot sprints to recover the dropped Spike!
            this._steerBot(bot, this.spike.x, this.spike.z, moveSpd * 1.05, dt);
          } else if (bot.side === 'ATK' && this.spike.state === 'CARRIED' && this.spike.carrierId === bot.id) {
            // Spike carrier pushes lane smoothly to Site A or Site B and plants!
            const targetSite = bot.lane === 'B' ? this.mapDef.sites[1] : this.mapDef.sites[0];
            const wps = this.mapDef.waypoints[bot.lane === 'B' ? 'B' : 'A'] || this.mapDef.waypoints.A;
            if (dist2D(bot.x, bot.z, targetSite.x, targetSite.z) < 4.8) {
              bot.botPlantTimer += dt;
              if (bot.botPlantTimer >= 3.2) {
                bot.botPlantTimer = 0;
                this._completeSpikePlant(bot, targetSite);
              }
            } else {
              const wp = wps[Math.min(bot.wpIdx, wps.length - 2)];
              if (dist2D(bot.x, bot.z, wp[0], wp[1]) < 3.2 && bot.wpIdx < wps.length - 2) {
                bot.wpIdx += 1;
              }
              const nextGoal = bot.wpIdx >= wps.length - 2 ? [targetSite.x, targetSite.z] : wps[bot.wpIdx];
              this._steerBot(bot, nextGoal[0], nextGoal[1], moveSpd, dt);
            }
          } else if (bot.side === 'ATK' && this.spike.state === 'PLANTED') {
            // Post-plant: ALL ATK bots hold cover around the planted Spike!
            const dSp = dist2D(bot.x, bot.z, this.spike.x, this.spike.z);
            if (dSp > 9.5) {
              this._steerBot(bot, this.spike.x, this.spike.z, moveSpd, dt);
            } else {
              bot.botScanPhase += dt * 1.2;
              const faceOut = Math.atan2(bot.x - this.spike.x, bot.z - this.spike.z);
              bot.yaw = this._turnToward(bot.yaw, faceOut + Math.sin(bot.botScanPhase) * 0.7, dt * 3.5);
            }
          } else if (bot.alertTimer > 0) {
            // React to gunfire / teammate callout: investigate last known enemy location!
            const dAl = dist2D(bot.x, bot.z, bot.lastKnownX, bot.lastKnownZ);
            if (dAl > 5.0) {
              this._steerBot(bot, bot.lastKnownX, bot.lastKnownZ, moveSpd * 0.95, dt);
            } else {
              const lookYaw = Math.atan2(-(bot.lastKnownX - bot.x), -(bot.lastKnownZ - bot.z));
              bot.yaw = this._turnToward(bot.yaw, lookYaw, dt * turnRate);
            }
          } else if (bot.side === 'DEF' && bot.defHoldPt) {
            // DEF Site Anchor: move to tactical defense spot & hold site entrance cleanly!
            const dHold = dist2D(bot.x, bot.z, bot.defHoldPt.x, bot.defHoldPt.z);
            if (dHold > 2.4) {
              this._steerBot(bot, bot.defHoldPt.x, bot.defHoldPt.z, moveSpd, dt);
            } else {
              // Subtle realistic site-holding scan & micro-peek
              bot.botScanPhase += dt * 1.1;
              const scanYaw = bot.defHoldPt.lookYaw + Math.sin(bot.botScanPhase) * 0.65;
              bot.yaw = this._turnToward(bot.yaw, scanYaw, dt * 3.2);
            }
          } else {
            // ATK Escort: push lane to target site and clear defenders (never loop back to spawn!)
            const wps = this.mapDef.waypoints[bot.lane] || this.mapDef.waypoints.MID;
            const wp = wps[Math.min(bot.wpIdx, wps.length - 1)];
            if (dist2D(bot.x, bot.z, wp[0], wp[1]) < 3.2) {
              if (bot.wpIdx < wps.length - 1) bot.wpIdx += 1;
              else {
                // Reached far end of lane -> rotate toward active site or sweep Mid!
                bot.lane = bot.lane === 'A' ? 'B' : bot.lane === 'B' ? 'A' : 'A';
                bot.wpIdx = 2;
              }
            }
            this._steerBot(bot, wp[0], wp[1], moveSpd, dt);
          }
        }

        bot.y = this._getFloorHeightAt(bot.x, bot.z, bot.y);
        if (bot.mesh) {
          bot.mesh.position.set(bot.x, bot.y, bot.z);
          bot.mesh.rotation.y = bot.yaw;
          bot.mesh.updateMatrixWorld(true);
          const movedNow = dist2D(bot.x, bot.z, bot._animX || bot.x, bot._animZ || bot.z);
          bot._animX = bot.x; bot._animZ = bot.z;
          const t = performance.now() * 0.009;
          const swing = movedNow > 0.005 ? 0.52 : 0;
          bot.mesh.userData.leftLeg.rotation.x = Math.sin(t) * swing;
          bot.mesh.userData.rightLeg.rotation.x = -Math.sin(t) * swing;
          if (bot.mesh.userData.leftArm) bot.mesh.userData.leftArm.rotation.x = -Math.sin(t) * swing * 0.45;
          if (bot.mesh.userData.rightArm) bot.mesh.userData.rightArm.rotation.x = Math.sin(t) * swing * 0.25;
        }
      }
    }

    // ========================================================================
    // MAIN 60 FPS GAME LOOP
    // ========================================================================
    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;

      if (this.skyMat) this.skyMat.uniforms.uTime.value = now * 0.001;

      // Authoritative Phase Timers
      if (this.phase === 'AGENT_SELECT') {
        if (this.isHost && this.humanIds.length > 1) {
          this.phaseTimer = Math.max(0, this.phaseTimer - dt);
          if (this.phaseTimer <= 0) {
            this._startRound(1);
          }
        }
      } else if (this.phase === 'BUY') {
        this.phaseTimer = Math.max(0, this.phaseTimer - dt);
        if (this.isHost && this.phaseTimer <= 0) {
          this._enterLivePhase();
        }
      } else if (this.phase === 'LIVE') {
        if (this.spike.state !== 'PLANTED') {
          this.phaseTimer = Math.max(0, this.phaseTimer - dt);
          if (this.isHost && this.phaseTimer <= 0) {
            this._endRound('DEF', 'TEMPS ÉCOULÉ !');
          }
        }
      } else if (this.phase === 'ROUND_END') {
        this.phaseTimer = Math.max(0, this.phaseTimer - dt);
        if (this.isHost && this.phaseTimer <= 0) {
          this._startRound(this.roundNum + 1);
        }
      }

      this._updateLocalPlayer(dt);
      this._updateBots(dt);
      this._updateSpikeAndPrompt(dt);
      this._updateAbilitiesAndVFX(dt);
      this._updateWorldMarkers();

      // Periodic HUD + Minimap refresh
      this._hudAccum += dt;
      if (this._hudAccum >= 0.075) {
        this._hudAccum = 0;
        this._updateHUD(false);
        this._renderMinimap();
      }

      // Smooth Multiplayer Position Sync (NEVER overwrites HP/alive!)
      this._netSendAccum += dt;
      if (this._netSendAccum >= 0.05 && this.humanIds.length > 1) {
        this._netSendAccum = 0;
        const me = this.actors.get(this.myId);
        if (me) {
          this._emitNet({
            kind: 'POS',
            x: me.x, y: me.y, z: me.z,
            yaw: me.yaw, pitch: me.pitch,
            crouching: me.crouching
          });
        }
      }

      // Host Authoritative State Sync (Clock + Spike + All Bots!)
      if (this.isHost && this.humanIds.length > 1) {
        this._hostSyncAccum += dt;
        if (this._hostSyncAccum >= 0.12) {
          this._hostSyncAccum = 0;
          const bots = [];
          for (const a of this.actors.values()) {
            if (a.isBot) {
              bots.push({
                id: a.id, x: a.x, y: a.y, z: a.z, yaw: a.yaw,
                hp: a.hp, ap: a.ap, alive: a.alive, kills: a.kills, deaths: a.deaths
              });
            }
          }
          this._emitNet({
            kind: 'SYNC',
            phase: this.phase,
            phaseTimer: this.phaseTimer,
            roundNum: this.roundNum,
            atkScore: this.atkScore,
            defScore: this.defScore,
            swapped: this.swapped,
            spike: {
              state: this.spike.state,
              carrierId: this.spike.carrierId,
              x: this.spike.x, y: this.spike.y, z: this.spike.z,
              siteId: this.spike.siteId,
              timer: this.spike.timer,
              halfDefused: this.spike.halfDefused
            },
            bots
          });
        }
      }

      if (this.skyMesh) this.skyMesh.position.copy(this.camera.position);
      this.renderer.render(this.scene, this.camera);
    }

    _enterLivePhase(skipNet = false) {
      if (this.phase === 'LIVE') return;
      this.phase = 'LIVE';
      this.phaseTimer = global.TBValoData.SWIFTPLAY_RULES.roundSec;
      for (const b of this.buyBarrierMeshes) b.mesh.visible = false;
      if (this.shopOpen) this._toggleShop(false);
      this._showBanner(`MANCHE ${this.roundNum}`, 'COMBAT !', 1.4);
      if (this.sfx) this.sfx.playRoundStart();
      if (this.isHost && !skipNet) {
        this._emitNet({ kind: 'PHASE_LIVE', roundNum: this.roundNum });
      }
      this._updateHUD(true);
    }

    _updateLocalPlayer(dt) {
      const me = this.actors.get(this.myId);
      if (!me) return;

      if (this.fireCooldown > 0) this.fireCooldown -= dt;
      if (this.tpCooldown > 0) this.tpCooldown -= dt;
      if (this.phoenixUltTimer > 0) this.phoenixUltTimer -= dt;
      if (this.empressTimer > 0) this.empressTimer -= dt;
      if (this.neonSprintTimer > 0) this.neonSprintTimer -= dt;
      if (this.revealTimer > 0) this.revealTimer -= dt;
      if (me.slowTimer > 0) me.slowTimer -= dt;
      if (me.blindTimer > 0) me.blindTimer -= dt;

      this.recoilPitch *= Math.pow(0.002, dt);
      this.recoilYaw *= Math.pow(0.002, dt);

      if (this.reloadTimer > 0) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          const wId = this._getActiveWeaponId(me);
          const w = global.TBValoData.WEAPONS[wId];
          if (w) {
            const need = w.mag - (me.ammo[wId] || 0);
            const take = Math.min(need, me.reserve[wId] || 0);
            me.ammo[wId] = (me.ammo[wId] || 0) + take;
            me.reserve[wId] = (me.reserve[wId] || 0) - take;
            this._updateHUD(true);
          }
        }
      }

      // Hide mobile touch overlay whenever ANY modal/menu/agent-select/shop/scoreboard is open -> ZERO click interception!
      const tcEl = document.getElementById('valo-touch-controls');
      if (tcEl) {
        const hideTouch =
          this.phase === 'AGENT_SELECT' ||
          this.phase === 'MATCH_END' ||
          this.shopOpen ||
          this.menuOpen ||
          this.scoreboardOpen;
        tcEl.classList.toggle('is-hidden', hideTouch);
        const shopBtn = document.getElementById('valo-touch-shop');
        if (shopBtn) shopBtn.classList.toggle('buy-pulse', this.phase === 'BUY');
        // Sync compact top-left mobile vitals pill
        if (me) {
          const mHp = document.getElementById('valo-mob-hp');
          const mAp = document.getElementById('valo-mob-ap');
          const mAm = document.getElementById('valo-mob-ammo');
          const mCr = document.getElementById('valo-mob-creds');
          if (mHp) mHp.textContent = String(Math.max(0, Math.ceil(me.hp || 0)));
          if (mAp) mAp.textContent = String(Math.max(0, Math.ceil(me.armor || 0)));
          if (mCr) mCr.textContent = String(me.creds || 0);
          if (mAm) {
            const wId = this._getActiveWeaponId(me);
            const st = me.ammo && me.ammo[wId];
            mAm.textContent = st ? `${st.mag}/${st.res}` : '∞';
          }
        }
      }

      if (this.mouseDown && (this.pointerLocked || this.isMobileTouch) && me.alive && !this.shopOpen && !this.menuOpen && this.phase !== 'AGENT_SELECT' && this.phase !== 'MATCH_END') {
        const wId = this._getActiveWeaponId(me);
        const w = wId !== 'spike' ? global.TBValoData.WEAPONS[wId] : null;
        if (w && w.auto && this.fireCooldown <= 0) this._tryFire(false);
      }

      if (me.alive && !this.shopOpen && !this.menuOpen && this.phase !== 'AGENT_SELECT' && this.phase !== 'MATCH_END') {
        const wId = this._getActiveWeaponId(me);
        const w = wId !== 'spike' ? global.TBValoData.WEAPONS[wId] : { moveMult: 1.08 };
        const walking = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
        me.crouching = this.keys.has('ControlLeft') || this.keys.has('ControlRight');

        const baseSpd = (me.crouching ? 3.2 : walking ? 3.6 : 6.15) * (w.moveMult || 1.0) * (me.slowTimer > 0 ? 0.45 : 1.0) * (this.neonSprintTimer > 0 ? 1.55 : 1.0);
        const inp = this._getMoveInputDir(me);

        const damp = Math.pow(0.0004, dt);
        me.vx = me.vx * damp + inp.x * baseSpd * (1 - damp);
        me.vz = me.vz * damp + inp.z * baseSpd * (1 - damp);

        if (this.keys.has('Space') && me.onGround) {
          me.vy = 8.4;
          me.onGround = false;
        }
        me.vy -= GRAVITY * dt;

        this._resolveCollisions(me, me.x + me.vx * dt, me.z + me.vz * dt);
        const floorY = this._getFloorHeightAt(me.x, me.z, me.y);
        me.y += me.vy * dt;
        if (me.y <= floorY) {
          me.y = floorY;
          me.vy = 0;
          me.onGround = true;
        } else {
          me.onGround = false;
        }

        // Bind-Style Ancient Teleporters (SOLARIS)
        if (this.tpCooldown <= 0 && this.teleporters.length > 0) {
          for (const tp of this.teleporters) {
            if (dist2D(me.x, me.z, tp.x, tp.z) < tp.r) {
              me.x = tp.toX; me.z = tp.toZ; me.y = 0.1;
              this.tpCooldown = 2.0;
              this._showBanner('PORTAIL ANCIEN', tp.label, 1.4);
              if (this.sfx) this.sfx.playAbility('tp');
              break;
            }
          }
        }

        const hSpd = Math.hypot(me.vx, me.vz);
        if (me.onGround && !walking && !me.crouching && hSpd > 3.5) {
          this.stepAccum += dt * hSpd;
          if (this.stepAccum >= 2.2) {
            this.stepAccum = 0;
            if (this.sfx) this.sfx.playFootstep();
          }
        }
      }

      // CRITICAL FIX: ALWAYS keep local player's hitbox mesh synced with live position!
      if (me.mesh) {
        me.mesh.visible = me.alive;
        me.mesh.position.set(me.x, me.y, me.z);
        me.mesh.rotation.y = me.yaw;
        me.mesh.scale.y = me.crouching ? 0.72 : 1.0;
        me.mesh.updateMatrixWorld(true);
      }

      // Camera positioning (First-Person OR Clean Spectator POV — hides spectated ally's head/visor on Layer 2!)
      const camActor = this._getCamActor();
      const specEl = document.getElementById('valo-spec-banner');
      if (!me.alive && camActor && camActor.id !== this.myId) {
        if (this._spectatedId !== camActor.id) {
          if (this._spectatedId) {
            const prev = this.actors.get(this._spectatedId);
            if (prev) this._setActorCameraHidden(prev, false);
          }
          this._spectatedId = camActor.id;
          this._setActorCameraHidden(camActor, true);
        }
        if (specEl) {
          specEl.textContent = `👁 SPECTATEUR — ${camActor.name} (${Math.ceil(camActor.hp)} HP) • [Clic G] Suivant`;
          specEl.classList.remove('hidden');
        }
      } else {
        if (this._spectatedId) {
          const prev = this.actors.get(this._spectatedId);
          if (prev) this._setActorCameraHidden(prev, prev.id === this.myId);
          this._spectatedId = null;
        }
        if (specEl) {
          if (!me.alive) {
            specEl.textContent = 'ÉLIMINÉ — MANCHE EN COURS…';
            specEl.classList.remove('hidden');
          } else {
            specEl.classList.add('hidden');
          }
        }
      }

      const eyeH = camActor.crouching ? CROUCH_H : EYE_H;
      this.camera.position.set(camActor.x, camActor.y + eyeH, camActor.z);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.y = camActor.yaw + (camActor.id === this.myId ? this.recoilYaw : 0);
      this.camera.rotation.x = clamp(camActor.pitch + (camActor.id === this.myId ? this.recoilPitch : 0), -1.48, 1.48);

      // ADS & Sniper Scope FOV Zoom + Clean Spectator Weapon Viewmodel!
      const curWId = this._getActiveWeaponId(camActor);
      if (curWId !== this._lastViewWeapon && !(camActor.id === this.myId && this.jettKnivesActive)) {
        this._refreshViewmodel(curWId);
      }
      const curW = curWId !== 'spike' ? global.TBValoData.WEAPONS[curWId] : null;
      const targetFov = me.alive && this.adsActive && curW && curW.zoom > 1 ? 78 / curW.zoom : 78;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
      this.camera.updateProjectionMatrix();

      const showScope = Boolean(this.adsActive && curW && curW.sniperScope && me.alive);
      document.getElementById('valo-scope-fx')?.classList.toggle('hidden', !showScope);
      if (this.vmPivot) {
        this.vmPivot.visible = camActor.alive && !showScope && this.phase !== 'AGENT_SELECT';
        const t = performance.now() * 0.008;
        const bob = camActor.id === this.myId && me.onGround ? Math.min(1, Math.hypot(me.vx, me.vz) / 6) * 0.012 : 0;

        // Tick First-Person Procedural Animations (Equip Pull-Out, 360° Inspect [Y], Knife Slash, Ability Cast, Reload Mag!)
        if (this.equipAnim > 0) this.equipAnim = Math.max(0, this.equipAnim - dt);
        if (this.inspectAnim > 0) this.inspectAnim = Math.max(0, this.inspectAnim - dt);
        if (this.knifeSlashAnim > 0) this.knifeSlashAnim = Math.max(0, this.knifeSlashAnim - dt);
        if (this.castAnim > 0) this.castAnim = Math.max(0, this.castAnim - dt);

        // Reload mid-point magazine slam sound & magazine drop animation!
        let reloadDip = 0, reloadTiltZ = 0, reloadTiltX = 0;
        if (me.alive && this.reloadTimer > 0) {
          const rp = 1 - clamp(this.reloadTimer / Math.max(0.2, this._reloadDur), 0, 1);
          if (rp > 0.55 && !this._reloadMidDone) {
            this._reloadMidDone = true;
            if (this.sfx) this.sfx.playReload('in');
          }
          reloadDip = Math.sin(rp * Math.PI) * 0.14;
          reloadTiltZ = Math.sin(rp * Math.PI) * 0.42;
          reloadTiltX = -Math.sin(rp * Math.PI) * 0.38;
          if (this.vmMagMesh) {
            const magDrop = rp < 0.5 ? (rp / 0.5) * 0.16 : ((1 - rp) / 0.5) * 0.16;
            this.vmMagMesh.position.y = -0.078 - magDrop;
          }
        } else if (this.vmMagMesh) {
          this.vmMagMesh.position.y = -0.078;
        }

        // Equip pull-out & Ability cast offsets
        const eqP = clamp(this.equipAnim / 0.28, 0, 1);
        const eqDip = eqP * eqP * 0.22;
        const castP = Math.sin(clamp(this.castAnim / 0.30, 0, 1) * Math.PI);

        // Iconic Valorant 360° Weapon / Karambit Inspect Animation ([Y])!
        let insX = 0, insY = 0, insRotX = 0, insRotY = 0, insRotZ = 0;
        if (me.alive && this.inspectAnim > 0) {
          const ip = 1 - clamp(this.inspectAnim / 1.65, 0, 1);
          const env = Math.sin(ip * Math.PI);
          if (curWId === 'knife') {
            insX = -0.06 * env;
            insY = 0.05 * env;
            insRotZ = ip * Math.PI * 4;
            insRotX = 0.35 * env;
          } else {
            insX = -0.08 * env;
            insY = 0.04 * env;
            insRotY = Math.sin(ip * Math.PI * 2) * 0.72;
            insRotZ = env * 0.52;
            insRotX = 0.18 * env;
          }
        }

        // Alternating Diagonal Knife Slash Combo!
        let slashX = 0, slashZ = 0, slashRotY = 0, slashRotZ = 0;
        if (me.alive && this.knifeSlashAnim > 0) {
          const sp = 1 - clamp(this.knifeSlashAnim / 0.28, 0, 1);
          const arc = Math.sin(sp * Math.PI);
          slashX = -0.22 * arc * this.knifeSlashDir;
          slashZ = -0.18 * arc;
          slashRotY = 1.15 * arc * this.knifeSlashDir;
          slashRotZ = -0.85 * arc * this.knifeSlashDir;
        }

        this.vmPivot.position.set(
          (me.alive && this.adsActive ? 0.08 : 0.24) + Math.cos(t) * bob + insX + slashX,
          (me.alive && this.adsActive ? -0.17 : -0.22) - reloadDip - eqDip - castP * 0.12 + Math.abs(Math.sin(t)) * bob + insY,
          -0.44 + (me.alive ? this.recoilPitch * 0.55 : 0) + slashZ
        );
        this.vmPivot.rotation.set(
          me.alive ? (this.recoilPitch * 2.2 + reloadTiltX - eqP * 0.55 + insRotX) : 0,
          me.alive ? (insRotY + slashRotY) : 0,
          me.alive ? (reloadTiltZ + insRotZ + slashRotZ) : 0
        );
      }

      // Inside-Smoke Volumetric Screen Fog + Neon Electric Speedlines / Empress Aura!
      let insideSmoke = false;
      for (const sm of this.smokes) {
        if (dist2D(camActor.x, camActor.z, sm.x, sm.z) < sm.r * 0.92 && Math.abs((camActor.y + 1.2) - sm.y) < sm.r) {
          insideSmoke = true;
          break;
        }
      }
      this.smokeAlpha += ((insideSmoke ? 0.86 : 0) - this.smokeAlpha) * Math.min(1, dt * 8);
      const smFx = document.getElementById('valo-smoke-fx');
      if (smFx) smFx.style.opacity = String(this.smokeAlpha.toFixed(3));
      const auFx = document.getElementById('valo-aura-fx');
      if (auFx) {
        const isNeon = me.alive && this.neonSprintTimer > 0;
        const isEmpress = me.alive && this.empressTimer > 0;
        auFx.classList.toggle('neon', isNeon);
        auFx.classList.toggle('empress', !isNeon && isEmpress);
        auFx.style.opacity = isNeon || isEmpress ? '1' : '0';
      }

      // Dynamic Crosshair Bloom (tight when standing/crouched, opens on run/recoil!)
      const ch = document.getElementById('valo-crosshair');
      if (ch) {
        const moveGap = Math.min(14, Math.hypot(me.vx, me.vz) * 1.4);
        const recGap = this.recoilPitch * 90;
        const gap = Math.round(4 + (me.crouching ? -1 : 0) + moveGap + recGap);
        ch.style.setProperty('--vc-gap', `${clamp(gap, 3, 22)}px`);
        ch.classList.toggle('hidden', showScope || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END');
      }

      // Muzzle flash & screen FX fade
      if (this._muzzleTimer > 0) {
        this._muzzleTimer -= dt;
        this.muzzleFlash.material.opacity = 0.92;
        this.muzzleFlash.rotation.z += dt * 40;
      } else if (this.muzzleFlash) {
        this.muzzleFlash.material.opacity = 0;
      }
      this.blindAlpha = Math.max(0, this.blindAlpha - dt * 0.45);
      this.damageAlpha = Math.max(0, this.damageAlpha - dt * 1.55);
      const bFx = document.getElementById('valo-blind-fx');
      const dFx = document.getElementById('valo-dmg-fx');
      if (bFx) bFx.style.opacity = String(this.blindAlpha);
      if (dFx) dFx.style.opacity = String(this.damageAlpha);

      const hm = document.getElementById('valo-hitmarker');
      if (hm) {
        if (this.hitmarkerTimer > 0) {
          this.hitmarkerTimer -= dt;
          hm.classList.add('show');
          hm.classList.toggle('hs', this.hitmarkerHS);
        } else {
          hm.classList.remove('show');
        }
      }
    }

    _setActorCameraHidden(actor, hidden) {
      if (!actor || !actor.mesh) return;
      const layer = hidden ? 2 : 0;
      actor.mesh.traverse((o) => { if (o.layers) o.layers.set(layer); });
    }

    _getCamActor() {
      const me = this.actors.get(this.myId);
      if (!me) return null;
      if (me.alive) return me;
      const allies = Array.from(this.actors.values()).filter((a) => a.alive && a.side === me.side);
      if (allies.length === 0) return me;
      return allies[this._spectateIdx % allies.length];
    }

    // Project Site A, Site B & Planted/Dropped Spike cleanly onto the 2D HUD!
    _updateWorldMarkers() {
      const wrap = document.getElementById('valo-canvas-wrap');
      if (!wrap || !this.camera || this.phase === 'AGENT_SELECT' || this.phase === 'MATCH_END') return;
      const W = wrap.clientWidth || window.innerWidth;
      const H = wrap.clientHeight || window.innerHeight;
      const viewActor = this._getCamActor();
      if (!viewActor) return;

      const projectEl = (elId, wx, wy, wz, show, labelOverride = null) => {
        const el = document.getElementById(elId);
        if (!el) return;
        if (!show) { el.classList.add('hidden'); return; }
        this._projVec.set(wx, wy, wz).project(this.camera);
        if (this._projVec.z > 1.0) { el.classList.add('hidden'); return; }
        const sx = (this._projVec.x * 0.5 + 0.5) * W;
        const sy = (-this._projVec.y * 0.5 + 0.5) * H;
        if (sx < -40 || sx > W + 40 || sy < -40 || sy > H + 40) { el.classList.add('hidden'); return; }
        el.classList.remove('hidden');
        el.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, -50%)`;
        const d = Math.round(dist2D(viewActor.x, viewActor.z, wx, wz));
        const dEl = el.querySelector('.vwm-dist');
        if (dEl) dEl.textContent = `${d}m`;
        if (labelOverride) {
          const bEl = el.querySelector('.vwm-badge');
          if (bEl) bEl.textContent = labelOverride;
        }
      };

      const sA = this.mapDef.sites[0];
      const sB = this.mapDef.sites[1];
      projectEl('vm-site-a', sA.x, 3.8, sA.z, true);
      projectEl('vm-site-b', sB.x, 3.8, sB.z, true);

      const showPlanted = this.spike.state === 'PLANTED';
      const showDropped = this.spike.state === 'DROPPED' && this.mySide === 'ATK';
      const spEl = document.getElementById('vm-spike');
      if (spEl) {
        spEl.classList.toggle('planted', showPlanted);
        spEl.classList.toggle('dropped', showDropped);
      }
      projectEl(
        'vm-spike',
        this.spike.x,
        this.spike.y + 1.8,
        this.spike.z,
        showPlanted || showDropped,
        showPlanted ? `⚠️ SPIKE (${this.spike.siteId})` : '⚡ SPIKE AU SOL'
      );

      // Project latest 3D Tactical Ping ([Z]) onto the HUD!
      const lastPing = this.pings.length ? this.pings[this.pings.length - 1] : null;
      projectEl(
        'vm-ping',
        lastPing ? lastPing.x : 0,
        lastPing ? lastPing.y + 2.0 : 0,
        lastPing ? lastPing.z : 0,
        Boolean(lastPing),
        lastPing ? `📍 ${lastPing.label}` : '📍 PING'
      );
    }

    _updateAbilitiesAndVFX(dt) {
      // Animate 3D Tactical Pings!
      for (let i = this.pings.length - 1; i >= 0; i--) {
        const pg = this.pings[i];
        pg.age += dt;
        if (pg.diamond) pg.diamond.rotation.y += dt * 4.5;
        if (pg.age >= pg.maxAge) {
          this.scene.remove(pg.mesh);
          this.pings.splice(i, 1);
        }
      }

      // Animate Expanding 3D Sonar Domes (Sova Recon / Cypher Neural Theft)!
      for (let i = this.sonarDomes.length - 1; i >= 0; i--) {
        const sd = this.sonarDomes[i];
        sd.age += dt;
        const p = clamp(sd.age / sd.maxAge, 0, 1);
        sd.mesh.scale.setScalar(1 + p * sd.maxRad);
        sd.mesh.material.opacity = (1 - p) * 0.36;
        if (sd.age >= sd.maxAge) {
          this.scene.remove(sd.mesh);
          this.sonarDomes.splice(i, 1);
        }
      }

      // Animate 3rd-Person Procedural Actor Rigs (Death Collapse, Muzzle Flash, Sonar Wallhack Glow)!
      const nowPulse = performance.now() * 0.008;
      for (const act of this.actors.values()) {
        if (!act.mesh || !act.mesh.userData) continue;
        const ud = act.mesh.userData;
        if (ud.muzzle) {
          if (ud.muzzleTimer > 0) {
            ud.muzzleTimer = Math.max(0, ud.muzzleTimer - dt);
            ud.muzzle.material.opacity = 0.92;
            ud.muzzle.rotation.z += dt * 36;
          } else {
            ud.muzzle.material.opacity = 0;
          }
        }
        if (ud.sonarHalo) {
          const revealed = this.revealTimer > 0 && act.alive && act.side !== this.mySide;
          ud.sonarHalo.material.opacity = revealed ? (0.45 + Math.sin(nowPulse * 2.5) * 0.35) : 0;
          if (revealed) ud.sonarHalo.scale.setScalar(1 + Math.sin(nowPulse * 2.5) * 0.18);
        }
        // Smooth 3D Death Fall onto the ground instead of disappearing!
        if (!act.alive && ud.bodyGroup && act.id !== this.myId) {
          act.mesh.visible = true;
          act._deathAnim = Math.min(1, (act._deathAnim || 0) + dt * 2.6);
          const ease = 1 - Math.pow(1 - act._deathAnim, 3);
          ud.bodyGroup.rotation.x = -1.48 * ease;
          ud.bodyGroup.position.y = 0.14 * ease;
        } else if (act.alive && ud.bodyGroup) {
          ud.bodyGroup.rotation.x = 0;
          ud.bodyGroup.position.y = 0;
        }
      }
      for (let i = this.smokes.length - 1; i >= 0; i--) {
        const s = this.smokes[i];
        s.age += dt;
        if (s.age >= s.maxAge) {
          this.scene.remove(s.mesh);
          this.smokes.splice(i, 1);
        } else if (s.age > s.maxAge - 1.2) {
          s.mesh.material.opacity = Math.max(0, (s.maxAge - s.age) / 1.2) * 0.95;
        }
      }

      for (let i = this.iceWalls.length - 1; i >= 0; i--) {
        const iw = this.iceWalls[i];
        iw.age += dt;
        if (iw.age >= iw.maxAge || iw.hp <= 0) {
          if (iw.hp <= 0 && this.sfx) this.sfx.playIceShatter();
          this.scene.remove(iw.mesh);
          this.iceWalls.splice(i, 1);
        }
      }

      for (let i = this.zones.length - 1; i >= 0; i--) {
        const z = this.zones[i];
        z.age += dt;
        if (z.age >= z.maxAge) {
          this.scene.remove(z.mesh);
          this.zones.splice(i, 1);
          continue;
        }
        z.tickAccum += dt;
        if (z.tickAccum >= 0.35) {
          z.tickAccum = 0;
          for (const act of this.actors.values()) {
            if (!act.alive) continue;
            if (dist2D(act.x, act.z, z.x, z.z) <= z.radius) {
              if (z.kind === 'slow') {
                act.slowTimer = 0.55;
              } else if (z.kind === 'fire') {
                if (z.owner && act.id === z.owner.id && act.agentId === 'phoenix') {
                  act.hp = Math.min(100, act.hp + 6);
                } else {
                  this._reportHit(z.owner, act, 14, false, 'Flammes');
                }
              }
            }
          }
        }
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        if (pr.kind === 'boombot') {
          let target = null, best = 24;
          for (const a of this.actors.values()) {
            if (!a.alive || (pr.owner && a.side === pr.owner.side)) continue;
            const d = dist2D(pr.pos.x, pr.pos.z, a.x, a.z);
            if (d < best) { best = d; target = a; }
          }
          if (target) {
            const dx = target.x - pr.pos.x, dz = target.z - pr.pos.z;
            pr.vel.set((dx / Math.max(0.2, best)) * 10.5, 0, (dz / Math.max(0.2, best)) * 10.5);
            if (best < 1.8) pr.age = pr.fuse;
          }
          pr.pos.addScaledVector(pr.vel, dt);
          pr.pos.y = 0.35;
        } else if (pr.kind === 'rocket') {
          pr.pos.addScaledVector(pr.vel, dt);
          for (const sb of this.solidBoxes) {
            if (pr.pos.x > sb.minX && pr.pos.x < sb.maxX && pr.pos.y > sb.minY && pr.pos.y < sb.maxY && pr.pos.z > sb.minZ && pr.pos.z < sb.maxZ) {
              pr.age = pr.fuse; break;
            }
          }
          for (const a of this.actors.values()) {
            if (a.alive && pr.owner && a.side !== pr.owner.side && dist2D(pr.pos.x, pr.pos.z, a.x, a.z) < 1.5) {
              pr.age = pr.fuse; break;
            }
          }
        } else {
          pr.vel.y -= GRAVITY * 0.72 * dt;
          pr.pos.addScaledVector(pr.vel, dt);
          if (pr.pos.y < 0.22) {
            pr.pos.y = 0.22;
            pr.vel.y *= -0.38;
            pr.vel.x *= 0.68;
            pr.vel.z *= 0.68;
          }
        }
        pr.mesh.position.copy(pr.pos);

        if (pr.age >= pr.fuse) {
          this.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
          if (pr === this.activeSatchel) this.activeSatchel = null;

          if (pr.kind === 'raze_cluster') {
            this._explodeAt(pr.pos, pr.owner, 4.6, 46, 'Grenade Raze', 0xf97316);
            for (let k = 0; k < 4; k++) {
              const ang = (k / 4) * Math.PI * 2 + Math.random() * 0.4;
              this._spawnProjectile('raze_sub', pr.owner, pr.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), new THREE.Vector3(Math.cos(ang) * 5.2, 5.0, Math.sin(ang) * 5.2), 0xfacc15, 0.68);
            }
          } else if (pr.kind === 'raze_sub') {
            this._explodeAt(pr.pos, pr.owner, 3.4, 28, 'Grenade Raze', 0xfacc15);
          } else if (pr.kind === 'rocket') {
            this._explodeAt(pr.pos, pr.owner, 6.8, 85, 'Bouquet Final', 0xef4444);
          } else if (pr.kind === 'boombot') {
            this._explodeAt(pr.pos, pr.owner, 4.4, 50, 'Boum Bot', 0xf97316);
          } else if (pr.kind === 'satchel') {
            this._explodeAt(pr.pos, pr.owner, 4.2, 30, 'Pack Explosif', 0xf59e0b);
          }
        }
      }

      for (let i = this.tracers.length - 1; i >= 0; i--) {
        const tr = this.tracers[i];
        tr.age += dt;
        if (tr.age >= tr.maxAge) {
          this.scene.remove(tr.mesh);
          tr.mesh.geometry.dispose();
          tr.mat.dispose();
          this.tracers.splice(i, 1);
        } else {
          tr.mat.opacity = (1 - tr.age / tr.maxAge) * 0.88;
        }
      }
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = ex.age / ex.maxAge;
        if (p >= 1) {
          this.scene.remove(ex.mesh);
          ex.mesh.geometry.dispose();
          ex.mesh.material.dispose();
          this.explosions.splice(i, 1);
        } else {
          ex.mesh.scale.setScalar(1 + p * ex.maxR * 2);
          ex.mesh.material.opacity = (1 - p) * 0.78;
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.age += dt;
        const p = sp.age / sp.maxAge;
        if (p >= 1) {
          this.scene.remove(sp.mesh);
          sp.mesh.geometry.dispose();
          sp.mesh.material.dispose();
          this.sparks.splice(i, 1);
        } else {
          sp.mesh.scale.setScalar(1 + p * 2.2);
          sp.mesh.material.opacity = 1 - p;
        }
      }
    }

    // ========================================================================
    // HUD, MINIMAP, KILL FEED & TAB SCOREBOARD
    // ========================================================================
    _showBanner(sub, main, sec = 2.0) {
      const b = document.getElementById('valo-banner');
      const sEl = document.getElementById('valo-banner-sub');
      const mEl = document.getElementById('valo-banner-main');
      if (!b) return;
      if (sEl) sEl.textContent = sub;
      if (mEl) mEl.textContent = main;
      b.classList.remove('hidden');
      clearTimeout(this._bannerTimeout);
      this._bannerTimeout = setTimeout(() => b.classList.add('hidden'), sec * 1000);
    }

    _pushKillFeed(killer, victim, weapon, isHS, isAllyKill) {
      const kf = document.getElementById('valo-killfeed');
      if (!kf) return;
      const row = document.createElement('div');
      row.className = `valo-kf-row ${isAllyKill ? 'ally' : 'enemy'}`;
      row.innerHTML = `<strong>${esc(killer)}</strong> <span class="vkf-wep">[${esc(weapon)}${isHS ? ' ◎' : ''}]</span> <span>${esc(victim)}</span>`;
      kf.appendChild(row);
      setTimeout(() => row.remove(), 4600);
    }

    _updateHUD(force = false) {
      const me = this.actors.get(this.myId);
      if (!me) return;

      const sAtk = document.getElementById('valo-score-atk');
      const sDef = document.getElementById('valo-score-def');
      if (sAtk) sAtk.textContent = String(this.atkScore);
      if (sDef) sDef.textContent = String(this.defScore);

      const phLbl = document.getElementById('valo-phase-lbl');
      const tmVal = document.getElementById('valo-timer-val');
      if (phLbl) {
        if (this.phase === 'AGENT_SELECT') phLbl.textContent = 'CHOIX AGENT';
        else if (this.phase === 'MATCH_END') phLbl.textContent = 'FIN DU MATCH';
        else if (this.spike.state === 'PLANTED') phLbl.textContent = `⚠️ SPIKE (${this.spike.siteId})`;
        else if (this.phase === 'BUY') phLbl.textContent = 'ACHAT [B]';
        else if (this.phase === 'ROUND_END') phLbl.textContent = 'FIN MANCHE';
        else phLbl.textContent = `MANCHE ${this.roundNum}`;
      }
      if (tmVal) {
        if (this.phase === 'AGENT_SELECT') {
          const tStr = this.humanIds.length > 1 ? String(Math.ceil(this.phaseTimer)) : 'PRÊT';
          tmVal.textContent = tStr;
          tmVal.classList.remove('urgent');
          const asTm = document.getElementById('valo-as-timer');
          if (asTm) asTm.textContent = this.humanIds.length > 1 ? `${tStr}s` : 'CHOISISSEZ';
        } else if (this.phase === 'MATCH_END') {
          tmVal.textContent = 'FIN';
          tmVal.classList.remove('urgent');
        } else {
          const rawSec = Math.max(0, this.spike.state === 'PLANTED' ? this.spike.timer : this.phaseTimer);
          if (rawSec < 10 && (this.phase === 'LIVE' || this.spike.state === 'PLANTED')) {
            tmVal.textContent = rawSec.toFixed(1);
          } else {
            const sec = Math.ceil(rawSec);
            const m = Math.floor(sec / 60), s = sec % 60;
            tmVal.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
          }
          tmVal.classList.toggle('urgent', this.spike.state === 'PLANTED' || (this.phase === 'LIVE' && rawSec <= 10));
        }
      }

      // Alive pips
      const pAtk = document.getElementById('valo-pips-atk');
      const pDef = document.getElementById('valo-pips-def');
      if (pAtk && pDef) {
        const atk = [], def = [];
        for (const a of this.actors.values()) {
          const pip = `<span class="valo-pip ${a.alive ? 'alive' : 'dead'}"></span>`;
          if (a.side === 'ATK') atk.push(pip);
          else def.push(pip);
        }
        pAtk.innerHTML = atk.join('');
        pDef.innerHTML = def.join('');
      }

      // Vitals & Spike Status Badge (displays spectated teammate's vitals/weapon cleanly when dead!)
      const viewActor = this._getCamActor() || me;
      const hpEl = document.getElementById('valo-hp-val');
      const apEl = document.getElementById('valo-ap-val');
      const crEl = document.getElementById('valo-creds-val');
      if (hpEl) hpEl.textContent = String(Math.ceil(viewActor.hp));
      if (apEl) apEl.textContent = String(Math.ceil(viewActor.ap));
      if (crEl) crEl.textContent = String(me.creds);

      const buyHint = document.getElementById('valo-buy-hint');
      if (buyHint) {
        buyHint.textContent = this.phase === 'BUY'
          ? (this.humanIds.length <= 1 ? '[B] Boutique • [F] Prêt' : '[B] Boutique')
          : '[TAB] Scores';
      }

      const spBadge = document.getElementById('valo-spike-status');
      if (spBadge) {
        if (this.spike.state === 'PLANTED') {
          spBadge.textContent = `🔴 SPIKE POSÉ (${this.spike.siteId})`;
          spBadge.className = 'valo-spike-pill planted';
        } else if (this.spike.state === 'CARRIED' && this.spike.carrierId === this.myId) {
          spBadge.textContent = '⚡ VOUS AVEZ LE SPIKE [4]';
          spBadge.className = 'valo-spike-pill carrier';
        } else if (this.spike.state === 'DROPPED' && this.mySide === 'ATK') {
          spBadge.textContent = '⚠️ SPIKE AU SOL';
          spBadge.className = 'valo-spike-pill dropped';
        } else if (this.spike.state === 'CARRIED' && this.mySide === 'ATK') {
          const holder = this.actors.get(this.spike.carrierId);
          spBadge.textContent = `⚡ SPIKE : ${holder ? holder.name : 'ALLIÉ'}`;
          spBadge.className = 'valo-spike-pill';
        } else {
          spBadge.className = 'valo-spike-pill hidden';
        }
      }

      const ag = global.TBValoData.AGENTS.find((a) => a.id === viewActor.agentId) || global.TBValoData.AGENTS[0];
      const agBadge = document.getElementById('valo-agent-badge');
      if (agBadge) agBadge.textContent = `${ag.icon} ${ag.name} (${viewActor.side})`;

      const wId = this._getActiveWeaponId(viewActor);
      const w = wId !== 'spike' ? (global.TBValoData.WEAPONS[wId] || global.TBValoData.WEAPONS.classic) : null;
      const wnEl = document.getElementById('valo-weapon-name');
      const magEl = document.getElementById('valo-ammo-mag');
      const resEl = document.getElementById('valo-ammo-res');
      if (wnEl) {
        wnEl.textContent = viewActor.id === this.myId && this.jettKnivesActive
          ? 'TEMPÊTE DE LAMES'
          : wId === 'spike'
            ? '⚡ SPIKE (SITE A/B)'
            : viewActor.id === this.myId && this.reloadTimer > 0
              ? 'RECHARGEMENT...'
              : w.name.toUpperCase();
      }
      if (magEl) magEl.textContent = viewActor.id === this.myId && this.jettKnivesActive ? String(this.jettKnivesCount) : (wId === 'spike' ? '⚡' : w.id === 'knife' ? '∞' : String(viewActor.ammo[wId] || 0));
      if (resEl) resEl.textContent = (viewActor.id === this.myId && this.jettKnivesActive) || wId === 'spike' || w.id === 'knife' ? '—' : String(viewActor.reserve[wId] || 0);

      // Weapon Slots
      const s1 = document.getElementById('valo-slot-1');
      const s2 = document.getElementById('valo-slot-2');
      const s3 = document.getElementById('valo-slot-3');
      const s4 = document.getElementById('valo-slot-4');
      if (s1) {
        s1.textContent = me.primary ? `[1] ${global.TBValoData.WEAPONS[me.primary].name}` : '[1] —';
        s1.classList.toggle('active', me.activeSlot === 1 && !this.jettKnivesActive);
      }
      if (s2) {
        s2.textContent = `[2] ${global.TBValoData.WEAPONS[me.sidearm || 'classic'].name}`;
        s2.classList.toggle('active', me.activeSlot === 2 && !this.jettKnivesActive);
      }
      if (s3) s3.classList.toggle('active', me.activeSlot === 3 && !this.jettKnivesActive);
      const hasSpike = this.spike.state === 'CARRIED' && this.spike.carrierId === this.myId;
      if (s4) {
        s4.classList.toggle('hidden', !hasSpike);
        s4.classList.toggle('active', me.activeSlot === 4 && hasSpike && !this.jettKnivesActive);
      }

      // Abilities Bar
      const abBar = document.getElementById('valo-abilities-bar');
      if (abBar && (force || !abBar.innerHTML)) {
        abBar.innerHTML = ['c', 'q', 'e', 'x'].map((k) => {
          const sk = ag.skills[k];
          const isUlt = k === 'x';
          const keyLbl = k === 'q' ? 'A/Q' : k.toUpperCase();
          const cnt = isUlt ? `${me.ultPts}/${sk.ultPts || 6}` : `${me.charges[k] || 0}`;
          const ready = isUlt ? me.ultPts >= (sk.ultPts || 6) : (me.charges[k] || 0) > 0;
          return `<div class="valo-ab-slot ${ready ? 'ready' : 'empty'} ${isUlt ? 'ult' : ''}" title="${sk.name} — ${sk.desc}">
            <span class="vas-key">${keyLbl}</span>
            <span class="vas-ico">${sk.icon}</span>
            <span class="vas-cnt">${cnt}</span>
          </div>`;
        }).join('');
      }
    }

    _renderMinimap() {
      const c = document.getElementById('valo-minimap');
      if (!c) return;
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height;
      ctx.fillStyle = '#0d1526';
      ctx.fillRect(0, 0, W, H);

      const toX = (wx) => ((wx + 43) / 86) * W;
      const toY = (wz) => ((wz + 44) / 88) * H;

      ctx.fillStyle = '#3c4c6b';
      for (const sb of this.solidBoxes) {
        ctx.fillRect(toX(sb.minX), toY(sb.minZ), Math.max(2, toX(sb.maxX) - toX(sb.minX)), Math.max(2, toY(sb.maxZ) - toY(sb.minZ)));
      }
      for (const s of this.mapDef.sites) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(toX(s.x - s.r), toY(s.z - s.r), (s.r * 2 / 86) * W, (s.r * 2 / 88) * H);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(s.id, toX(s.x) - 4, toY(s.z) + 4);
      }
      ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
      for (const sm of this.smokes) {
        ctx.beginPath();
        ctx.arc(toX(sm.x), toY(sm.z), (sm.radius / 86) * W, 0, Math.PI * 2);
        ctx.fill();
      }
      if (this.spike.state === 'PLANTED' || this.spike.state === 'DROPPED') {
        ctx.fillStyle = this.spike.state === 'PLANTED' ? '#ff3b30' : '#facc15';
        ctx.beginPath();
        ctx.arc(toX(this.spike.x), toY(this.spike.z), 5.0, 0, Math.PI * 2);
        ctx.fill();
      }

      const me = this.actors.get(this.myId);
      for (const a of this.actors.values()) {
        if (!a.alive) continue;
        const isMe = a.id === this.myId;
        const isAlly = a.side === this.mySide;
        if (!isAlly && this.revealTimer <= 0 && me && !this._hasClearLOS(me.x, me.y + 1.5, me.z, a.x, a.y + 1.4, a.z)) continue;
        const px = toX(a.x), py = toY(a.z);
        if (isMe) {
          ctx.strokeStyle = 'rgba(204, 255, 0, 0.65)';
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - Math.sin(a.yaw) * 16, py - Math.cos(a.yaw) * 16);
          ctx.stroke();
        }
        ctx.fillStyle = isMe ? '#ccff00' : isAlly ? '#38bdf8' : '#ff4655';
        ctx.beginPath();
        ctx.arc(px, py, isMe ? 4.4 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _renderTabBoard() {
      const tb = document.getElementById('valo-tab-board');
      if (!tb) return;
      tb.classList.remove('hidden');
      const rows = Array.from(this.actors.values())
        .sort((a, b) => (a.side === b.side ? b.kills - a.kills : a.side === 'ATK' ? -1 : 1))
        .map((a) => `
          <div class="vtb-row ${a.side === 'ATK' ? 'atk' : 'def'} ${!a.alive ? 'dead' : ''}">
            <span>${a.side}</span>
            <strong>${esc(a.name)}${a.id === this.myId ? ' (Vous)' : ''}</strong>
            <span>${esc(a.agentId.toUpperCase())}</span>
            <span>${a.kills} / ${a.deaths}</span>
            <span>¤ ${a.creds}</span>
          </div>`)
        .join('');
      tb.innerHTML = `<div class="vtb-head"><span>CÔTÉ</span><span>JOUEUR</span><span>AGENT</span><span>K / D</span><span>CRÉDITS</span></div>${rows}`;
    }

    // ========================================================================
    // AUTHORITATIVE MULTIPLAYER P2P SYNC BRIDGE (1v1 -> 5v5)
    // ========================================================================
    _emitNet(payload) {
      if (this.onNetOut) this.onNetOut({ ...payload, fromId: this.myId });
    }

    handleNetIn(msg) {
      if (!this.running || !msg || msg.fromId === this.myId) return;
      const act = this.actors.get(msg.fromId);

      if (msg.kind === 'POS' && act) {
        // NEVER overwrite hp/ap/alive from POS!
        act.x = msg.x; act.y = msg.y; act.z = msg.z;
        act.yaw = msg.yaw; act.pitch = msg.pitch;
        act.crouching = Boolean(msg.crouching);
        if (act.mesh) {
          act.mesh.visible = act.alive;
          act.mesh.position.set(act.x, act.y, act.z);
          act.mesh.rotation.y = act.yaw;
          act.mesh.scale.y = act.crouching ? 0.72 : 1.0;
          act.mesh.updateMatrixWorld(true);
        }
        return;
      }

      if (msg.kind === 'PING') {
        this._placePing(new THREE.Vector3(msg.x, msg.y, msg.z), msg.senderName || 'ALLIÉ');
        return;
      }

      if (msg.kind === 'AGENT_HOVER' && act) {
        act.agentId = msg.agentId;
        if (this.phase === 'AGENT_SELECT') this._renderAgentSelectSquad();
        return;
      }

      if (msg.kind === 'AGENT_LOCK' && act) {
        act.agentId = msg.agentId;
        if (act.mesh) this.scene.remove(act.mesh);
        act.mesh = this._buildActorMesh(act);
        act.mesh.position.set(act.x, act.y, act.z);
        this.lockedHumans.add(msg.fromId);
        if (this.phase === 'AGENT_SELECT') this._renderAgentSelectSquad();
        if (this.isHost && this.phase === 'AGENT_SELECT' && this.lockedHumans.size >= this.humanIds.length) {
          this._startRound(1);
        }
        return;
      }

      if (msg.kind === 'SHIELD' && act) {
        act.ap = msg.ap || 0;
        return;
      }

      if (msg.kind === 'HEAL' && act) {
        act.hp = msg.hp || 100;
        if (msg.ap != null) act.ap = msg.ap;
        return;
      }

      if (msg.kind === 'FIRE_FX' && act) {
        const me = this.actors.get(this.myId);
        if (this.sfx && me) this.sfx.playGunshot(msg.weaponId, dist2D(msg.x, msg.z, me.x, me.z));
        // Visual tracer only (damage is authoritative via HIT_REQ / DMG!)
        const start = new THREE.Vector3(msg.x, msg.y, msg.z);
        const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(msg.pitch || 0, msg.yaw || 0, 0, 'YXZ')).normalize();
        this._spawnTracer(start.clone().addScaledVector(dir, 0.5), start.clone().addScaledVector(dir, 55), 0xff9966, msg.weaponId === 'operator');
        return;
      }

      if (msg.kind === 'HIT_REQ' && this.isHost) {
        const attacker = this.actors.get(msg.attackerId);
        const victim = this.actors.get(msg.victimId);
        if (attacker && victim && victim.alive && attacker.side !== victim.side) {
          this._applyDamageAuthoritative(attacker, victim, msg.dmg, Boolean(msg.isHS), msg.weaponName || 'Tir');
        }
        return;
      }

      if (msg.kind === 'DMG' && !this.isHost) {
        const attacker = msg.attackerId ? this.actors.get(msg.attackerId) : null;
        const victim = this.actors.get(msg.victimId);
        if (!victim) return;
        const wasAlive = victim.alive;
        victim.hp = msg.newHp;
        victim.ap = msg.newAp;
        victim.alive = msg.alive;
        victim.deaths = msg.deaths;
        if (victim.mesh) victim.mesh.visible = victim.alive;
        if (attacker) attacker.kills = msg.kills;
        if (msg.spike) {
          this.spike.state = msg.spike.state;
          this.spike.carrierId = msg.spike.carrierId;
          this.spike.x = msg.spike.x; this.spike.y = msg.spike.y; this.spike.z = msg.spike.z;
          this._syncSpikeMesh();
        }
        const killedNow = wasAlive && !victim.alive && !msg.phoenixRebirthed;
        // Avoid double-playing local attacker hitmarker (already played immediately on HIT_REQ)
        if (!attacker || attacker.id !== this.myId || killedNow) {
          this._onDamageVisuals(
            attacker && attacker.id === this.myId && !killedNow ? null : attacker,
            victim,
            msg.rawDmg,
            msg.hadShield,
            msg.isHS,
            msg.weaponName,
            killedNow
          );
        }
        this._updateHUD(true);
        return;
      }

      if (msg.kind === 'ABILITY') {
        if (msg.ab === 'smoke') this._spawnSmoke(msg.x, msg.y, msg.z, msg.r, msg.dur, msg.hex);
        else if (msg.ab === 'ice') this._spawnIceSegment(msg.x, msg.z, msg.yaw);
        else if (msg.ab === 'zone') this._spawnZone(msg.zKind, act, msg.x, msg.z, msg.r, msg.h, msg.dur, msg.hex);
        else if (msg.ab === 'flash' && act) this._triggerFlashCone(act, msg.range || 18, 0xfef08a);
        return;
      }

      if (msg.kind === 'PLANT') {
        const planter = this.actors.get(msg.planterId) || act;
        const site = this.mapDef.sites.find((s) => s.id === msg.siteId) || this.mapDef.sites[0];
        if (planter) {
          planter.x = msg.x; planter.y = msg.y; planter.z = msg.z;
          this._completeSpikePlant(planter, site, true);
        }
        return;
      }

      if (msg.kind === 'HALF_DEFUSE') {
        this.spike.halfDefused = true;
        return;
      }

      if (msg.kind === 'DEFUSE_DONE' && this.isHost) {
        this.spike.state = 'DEFUSED';
        this._endRound('DEF', `${msg.defuserName || 'DÉFENSEUR'} A DÉSAMORCÉ LE SPIKE !`);
        return;
      }

      if (msg.kind === 'ROUND_START' && !this.isHost) {
        this.atkScore = msg.atkScore || 0;
        this.defScore = msg.defScore || 0;
        this.swapped = Boolean(msg.swapped);
        this._startRound(msg.num, msg.roster || null, msg.spikeCarrierId || null);
        return;
      }

      if (msg.kind === 'PHASE_LIVE' && !this.isHost) {
        this._enterLivePhase(true);
        return;
      }

      if (msg.kind === 'ROUND_END' && !this.isHost) {
        this.atkScore = msg.atkScore != null ? msg.atkScore : this.atkScore;
        this.defScore = msg.defScore != null ? msg.defScore : this.defScore;
        // Adjust back by 1 before _endRound increments it cleanly
        if (msg.winnerSide === 'ATK') this.atkScore = Math.max(0, this.atkScore - 1);
        else this.defScore = Math.max(0, this.defScore - 1);
        this._endRound(msg.winnerSide, msg.reason || 'FIN DE MANCHE', true);
        return;
      }

      if (msg.kind === 'SYNC' && !this.isHost) {
        this.atkScore = msg.atkScore;
        this.defScore = msg.defScore;
        if (Math.abs(this.phaseTimer - msg.phaseTimer) > 0.35 || this.phase !== msg.phase) {
          this.phaseTimer = msg.phaseTimer;
        }
        if (msg.phase === 'LIVE' && this.phase === 'BUY') {
          this._enterLivePhase(true);
        }
        if (msg.spike) {
          const prevSt = this.spike.state;
          this.spike.state = msg.spike.state;
          this.spike.carrierId = msg.spike.carrierId;
          this.spike.x = msg.spike.x; this.spike.y = msg.spike.y; this.spike.z = msg.spike.z;
          this.spike.siteId = msg.spike.siteId;
          if (Math.abs(this.spike.timer - msg.spike.timer) > 0.4) this.spike.timer = msg.spike.timer;
          this.spike.halfDefused = msg.spike.halfDefused;
          if (prevSt !== this.spike.state) this._syncSpikeMesh();
        }
        if (Array.isArray(msg.bots)) {
          for (const b of msg.bots) {
            const ba = this.actors.get(b.id);
            if (!ba) continue;
            ba.x = b.x; ba.y = b.y; ba.z = b.z; ba.yaw = b.yaw;
            ba.hp = b.hp; ba.ap = b.ap; ba.alive = b.alive;
            ba.kills = b.kills; ba.deaths = b.deaths;
            if (ba.mesh) {
              ba.mesh.visible = ba.alive;
              ba.mesh.position.set(ba.x, ba.y, ba.z);
              ba.mesh.rotation.y = ba.yaw;
              ba.mesh.updateMatrixWorld(true);
            }
          }
        }
      }
    }
  }

  global.TBValorant3D = { ValorantEngine };
})(typeof window !== 'undefined' ? window : globalThis);
