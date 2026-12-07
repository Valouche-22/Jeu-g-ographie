// ============================================================================
// TERRA BREAKER 3D v11.0 — Fortnite-Style 3D Squad Lobby Stage
// Fullscreen interactive 3D Orbital Squad Bay:
//  - 5 V-Formation Holographic Pads (Center Hero = YOU, Flanks = Squadmates!)
//  - Real-time 3D Pilots with all custom Hats, Glasses & Backpacks/Wings
//  - Each player's custom 3D Spaceship hovering heroically behind their pad!
//  - Drag-to-spin 360° on your center pilot + Live Lobby Emotes (Dance/Wave/Cheer)
//  - Automatically pauses outside LOBBY so 0% GPU is wasted during gameplay!
// ============================================================================
(function (global) {
  'use strict';

  const SLOT_COORDS = [
    { x: 0.0, z: 0.95, rotY: 0.0, shipX: 2.35, shipY: 2.15, shipZ: -2.0, shipRotY: -0.55, isHero: true },
    { x: -2.35, z: -0.55, rotY: 0.24, shipX: -3.5, shipY: 2.55, shipZ: -3.4, shipRotY: 0.42 },
    { x: 2.35, z: -0.55, rotY: -0.24, shipX: 3.7, shipY: 2.65, shipZ: -3.5, shipRotY: -0.42 },
    { x: -4.25, z: -2.15, rotY: 0.36, shipX: -5.3, shipY: 2.95, shipZ: -4.8, shipRotY: 0.48 },
    { x: 4.25, z: -2.15, rotY: -0.36, shipX: 5.3, shipY: 2.95, shipZ: -4.8, shipRotY: -0.48 }
  ];

  function makeNameplateSprite(name, colorHex, isHost) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 112;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 112);

    // Glass pill backdrop
    const w = 440, h = 76, x = 36, y = 18, r = 38;
    ctx.fillStyle = 'rgba(7, 12, 24, 0.80)';
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = colorHex || '#38BDF8';
    ctx.stroke();

    const label = `${isHost ? '★ ' : ''}${(name || 'PILOTE').toUpperCase().slice(0, 15)}`;
    ctx.font = 'italic 900 36px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 256, 58);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.35, 0.52, 1);
    return sp;
  }

  class LobbyStage3D {
    constructor(container) {
      this.container = container;
      this.paused = true;
      this.initialized = false;
      this.disposed = false;
      this._rafId = null;
      this._lastSig = '';
      this.slots = [];
      this.heroRotY = 0;
      this.isDragging = false;
      this.lastX = 0;
      this.camPreset = 'squad'; // 'squad' | 'pilot' | 'ship'
      this.activePlayerCount = 1;
      this._camLookCur = null;
      this._pendingPlayers = null;
      this._pendingMyId = null;
    }

    _ensureInit() {
      if (this.initialized || !this.container || typeof THREE === 'undefined') return;
      this.initialized = true;

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x060b19, 0.028);

      this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 240);
      this.camera.position.set(0.0, 2.38, 7.25);
      this._camLookCur = new THREE.Vector3(0, 1.22, -0.4);
      this.camera.lookAt(this._camLookCur);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x060b19, 1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.10;
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // Studio HDRI reflections
      this.envWrap = global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
        ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'studio')
        : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;

      // Sky Dome & Twinkling Stars
      this.skyDome = global.TBAssets3D && global.TBAssets3D.createDeepSpaceSkyDome
        ? global.TBAssets3D.createDeepSpaceSkyDome(140)
        : null;
      if (this.skyDome) this.scene.add(this.skyDome.mesh);

      this.stars = global.TBAssets3D && global.TBAssets3D.createTwinklingStarfield
        ? global.TBAssets3D.createTwinklingStarfield(950, 22, 95)
        : null;
      if (this.stars) this.scene.add(this.stars.points);

      // Studio 3-Point + Hero Rim Lighting
      this.scene.add(new THREE.AmbientLight(0xa5c0e8, 0.72));
      const key = new THREE.DirectionalLight(0xfff6e5, 1.55);
      key.position.set(6, 12, 8);
      key.castShadow = true;
      key.shadow.mapSize.width = 1024;
      key.shadow.mapSize.height = 1024;
      key.shadow.camera.near = 2;
      key.shadow.camera.far = 32;
      key.shadow.camera.left = -8;
      key.shadow.camera.right = 8;
      key.shadow.camera.top = 8;
      key.shadow.camera.bottom = -8;
      key.shadow.bias = -0.0012;
      this.scene.add(key);

      const cyanRim = new THREE.DirectionalLight(0x38bdf8, 1.15);
      cyanRim.position.set(-9, 6, -6);
      this.scene.add(cyanRim);

      const goldRim = new THREE.DirectionalLight(0xf5c84c, 0.85);
      goldRim.position.set(9, 5, -7);
      this.scene.add(goldRim);

      // ---- FORTNITE-STYLE ORBITAL SQUAD PLATFORM ----
      const deckTex = global.TBAssets3D && global.TBAssets3D.getStadiumDeckTextures
        ? global.TBAssets3D.getStadiumDeckTextures()
        : null;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const floorMat = new MatClass({
        color: 0x101c36,
        metalness: 0.72,
        roughness: 0.34,
        clearcoat: 0.4,
        envMapIntensity: 0.85
      });
      if (deckTex) {
        floorMat.map = deckTex.map;
        floorMat.normalMap = deckTex.normalMap;
        floorMat.normalScale = new THREE.Vector2(0.28, 0.28);
      }
      const mainDeck = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 9.4, 0.45, 48), floorMat);
      mainDeck.position.set(0, -0.225, -1.0);
      mainDeck.receiveShadow = true;
      this.scene.add(mainDeck);

      // Glowing Orbital Backdrop Portal Ring behind the Squad!
      this.backdropRing = new THREE.Group();
      this.backdropRing.position.set(0, 3.2, -7.8);
      const outerArc = new THREE.Mesh(
        new THREE.TorusGeometry(6.8, 0.12, 14, 72),
        new MatClass({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.65, metalness: 0.8, roughness: 0.2 })
      );
      const innerArc = new THREE.Mesh(
        new THREE.TorusGeometry(5.9, 0.055, 10, 64),
        new THREE.MeshBasicMaterial({ color: 0xf5c84c, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
      );
      this.backdropRing.add(outerArc, innerArc);
      this.scene.add(this.backdropRing);

      // 5 V-Formation Glowing Hexagonal Pads
      this.slots = SLOT_COORDS.map((cfg) => {
        const padGroup = new THREE.Group();
        padGroup.position.set(cfg.x, 0, cfg.z);

        const padBase = new THREE.Mesh(
          new THREE.CylinderGeometry(cfg.isHero ? 0.96 : 0.78, cfg.isHero ? 1.08 : 0.88, 0.12, 6),
          new THREE.MeshStandardMaterial({ color: 0x16223d, metalness: 0.82, roughness: 0.25 })
        );
        padBase.position.y = 0.06;
        padBase.receiveShadow = true;

        const ringMat = new THREE.MeshBasicMaterial({
          color: cfg.isHero ? 0xccff00 : 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: cfg.isHero ? 0.72 : 0.22,
          blending: THREE.AdditiveBlending
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(cfg.isHero ? 0.88 : 0.72, cfg.isHero ? 1.0 : 0.82, 6), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.13;

        const pilotHolder = new THREE.Group();
        pilotHolder.position.y = 0.12;
        pilotHolder.rotation.y = cfg.rotY;

        padGroup.add(padBase, ring, pilotHolder);
        this.scene.add(padGroup);

        const shipHolder = new THREE.Group();
        shipHolder.position.set(cfg.shipX, cfg.shipY, cfg.shipZ);
        shipHolder.rotation.y = cfg.shipRotY;
        this.scene.add(shipHolder);

        return { cfg, padGroup, ringMat, pilotHolder, shipHolder, pilotMesh: null, shipMesh: null, nameSprite: null };
      });

      // Drag-to-rotate 360° on the canvas for your center Hero Pilot!
      const el = this.renderer.domElement;
      el.style.cursor = 'grab';
      const onDown = (e) => {
        this.isDragging = true;
        this.lastX = e.touches ? e.touches[0].clientX : e.clientX;
        el.style.cursor = 'grabbing';
      };
      const onMove = (e) => {
        if (!this.isDragging) return;
        const cx = e.touches ? e.touches[0].clientX : e.clientX;
        this.heroRotY += (cx - this.lastX) * 0.011;
        this.lastX = cx;
      };
      const onUp = () => {
        this.isDragging = false;
        el.style.cursor = 'grab';
      };
      el.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      el.addEventListener('touchstart', onDown, { passive: true });
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onUp);
      this._dragCleanup = () => {
        el.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        el.removeEventListener('touchstart', onDown);
        window.removeEventListener('touchmove', onMove);
        window.removeEventListener('touchend', onUp);
      };

      this._onResize = () => {
        if (!this.renderer || !this.camera || !this.container) return;
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
        this._applyResponsiveSlotLayout();
      };
      window.addEventListener('resize', this._onResize);

      if (this._pendingPlayers) {
        this.syncSquad(this._pendingPlayers, this._pendingMyId);
      }
      this._applyResponsiveSlotLayout();
    }

    _applyResponsiveSlotLayout() {
      if (!this.slots || !this.slots.length || !this.camera) return;
      const isPortrait = this.camera.aspect < 0.95;
      // Tighter V-formation X spread on vertical portrait phones so ALL 2–5 players stay visible!
      const portraitCoords = [
        { x: 0.0,   z: 0.95,  shipX: 1.45,  shipY: 2.35, shipZ: -1.8 },
        { x: -1.48, z: -0.45, shipX: -2.05, shipY: 2.65, shipZ: -3.0 },
        { x: 1.48,  z: -0.45, shipX: 2.05,  shipY: 2.65, shipZ: -3.0 },
        { x: -2.45, z: -1.85, shipX: -2.95, shipY: 3.05, shipZ: -4.2 },
        { x: 2.45,  z: -1.85, shipX: 2.95,  shipY: 3.05, shipZ: -4.2 }
      ];
      this.slots.forEach((slot, idx) => {
        const base = slot.cfg;
        const p = portraitCoords[idx] || base;
        if (slot.padGroup) {
          slot.padGroup.position.set(isPortrait ? p.x : base.x, 0, isPortrait ? p.z : base.z);
        }
        if (slot.shipHolder) {
          slot.shipHolder.position.set(isPortrait ? p.shipX : base.shipX, isPortrait ? p.shipY : base.shipY, isPortrait ? p.shipZ : base.shipZ);
        }
      });
    }

    syncSquad(players = [], myId = null) {
      this._pendingPlayers = players;
      this._pendingMyId = myId;
      if (!this.initialized) return;

      // Put local player in Center Hero Slot 0, others on flanks!
      const me = players.find((p) => p.id === myId) || players[0];
      const others = players.filter((p) => !me || p.id !== me.id).slice(0, 4);
      const ordered = me ? [me, ...others] : [];
      this.activePlayerCount = Math.max(1, ordered.length);
      this._applyResponsiveSlotLayout();

      const sig = ordered
        .map((p) => `${p.id}|${p.name}|${p.color}|${p.avatar}|${p.pilot || 'astronaut'}|${p.hat || 'none'}|${p.glasses || 'none'}|${p.back || 'none'}|${p.isHost ? 1 : 0}|${p.lobbyReady ? 1 : 0}|${p.inLobby === false ? 0 : 1}`)
        .join('||');
      if (sig === this._lastSig) return;
      this._lastSig = sig;

      this.slots.forEach((slot, idx) => {
        const p = ordered[idx] || null;
        slot.playerId = p ? p.id : null;
        // Clear previous meshes cleanly
        while (slot.pilotHolder.children.length) slot.pilotHolder.remove(slot.pilotHolder.children[0]);
        while (slot.shipHolder.children.length) slot.shipHolder.remove(slot.shipHolder.children[0]);
        if (slot.nameSprite) {
          slot.padGroup.remove(slot.nameSprite);
          if (slot.nameSprite.material.map) slot.nameSprite.material.map.dispose();
          slot.nameSprite.material.dispose();
          slot.nameSprite = null;
        }
        slot.pilotMesh = null;
        slot.shipMesh = null;

        if (!p) {
          slot.ringMat.color.setHex(0x38bdf8);
          slot.ringMat.opacity = 0.16;
          return;
        }

        slot.ringMat.color.set(p.lobbyReady ? '#CCFF00' : (p.color || '#38BDF8'));
        slot.ringMat.opacity = p.lobbyReady ? 0.96 : (slot.cfg.isHero ? 0.85 : 0.58);

        const pilotCfg = {
          pilot: p.pilot || 'astronaut',
          hat: p.hat || 'none',
          glasses: p.glasses || 'none',
          back: p.back || 'none',
          color: p.color || '#38BDF8'
        };

        if (global.TBPilots) {
          const pm = global.TBPilots.buildPilotMesh(pilotCfg, {
            seated: false,
            scale: slot.cfg.isHero ? 1.12 : 0.94
          });
          slot.pilotHolder.add(pm);
          slot.pilotMesh = pm;
        }

        if (global.TBShips) {
          const sm = global.TBShips.buildShipMesh(
            p.avatar || 'interceptor',
            p.color || '#38BDF8',
            slot.cfg.isHero ? 1.45 : 1.05,
            pilotCfg
          );
          slot.shipHolder.add(sm);
          slot.shipMesh = sm;
        }

        const sp = makeNameplateSprite(p.name, p.color, p.isHost);
        sp.position.set(0, slot.cfg.isHero ? 2.48 : 2.15, 0);
        slot.padGroup.add(sp);
        slot.nameSprite = sp;
      });
    }

    setCameraPreset(preset = 'squad') {
      this.camPreset = preset;
    }

    triggerPlayerEmote(playerId, emote = 'dance') {
      const slot = this.slots.find((s) => s.playerId === playerId) || this.slots[0];
      if (slot && slot.pilotMesh && global.TBPilots) {
        global.TBPilots.triggerPilotEmote(slot.pilotMesh, emote, 3.6);
      }
    }

    triggerMyEmote(emote = 'dance') {
      const heroSlot = this.slots[0];
      if (heroSlot && heroSlot.pilotMesh && global.TBPilots) {
        global.TBPilots.triggerPilotEmote(heroSlot.pilotMesh, emote, 3.6);
      }
    }

    async prepareAsync(players = [], myId = null) {
      const rest = (ms = 55) => new Promise((r) => setTimeout(() => requestAnimationFrame(r), ms));
      this._ensureInit();
      await rest(60);
      if (this._onResize) this._onResize();
      this.syncSquad(players, myId);
      await rest(65);
      if (this.renderer && this.scene && this.camera) {
        try { this.renderer.compile(this.scene, this.camera); } catch {}
        await rest(50);
        // 2 silent GPU warm-up frames behind the opaque silk sweep curtain (ZERO reveal stutter!)
        await new Promise((r) => requestAnimationFrame(() => {
          if (this.renderer && this.scene && this.camera) this.renderer.render(this.scene, this.camera);
          r();
        }));
        await new Promise((r) => requestAnimationFrame(() => {
          if (this.renderer && this.scene && this.camera) this.renderer.render(this.scene, this.camera);
          r();
        }));
      }
    }

    setPaused(paused) {
      const next = Boolean(paused);
      if (!next) {
        this._ensureInit();
        if (this._onResize) this._onResize();
      }
      if (this.paused === next) return;
      this.paused = next;
      if (!this.paused && !this.disposed && this.initialized) {
        this._tick();
      } else if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    releaseContext() {
      this.paused = true;
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      if (this._dragCleanup) { try { this._dragCleanup(); } catch {} this._dragCleanup = null; }
      if (this._onResize) { window.removeEventListener('resize', this._onResize); this._onResize = null; }
      if (this.envWrap) { try { this.envWrap.dispose(); } catch {} this.envWrap = null; }
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.sharedCached)) {
            try { obj.geometry.dispose(); } catch {}
          }
          if (obj.material) {
            const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
            ms.forEach((m) => { if (m && (!m.userData || !m.userData.sharedCached)) { try { m.dispose(); } catch {} } });
          }
        });
      }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      if (this.container) this.container.innerHTML = '';
      this.scene = null;
      this.camera = null;
      this.slots = [];
      this.skyDome = null;
      this.stars = null;
      this.backdropRing = null;
      this._lastSig = '';
      this.initialized = false;
    }

    _tick() {
      if (this.paused || this.disposed) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const t = performance.now() * 0.001;

      if (this.skyDome) this.skyDome.uniforms.uTime.value = t;
      if (this.stars) this.stars.uniforms.uTime.value = t;
      if (this.backdropRing) {
        this.backdropRing.children[0].rotation.z = t * 0.14;
        this.backdropRing.children[1].rotation.z = -t * 0.26;
      }

      // Smooth cinematic camera presets ('squad' | 'pilot' | 'ship') — portrait-aware on mobile!
      const isPortrait = this.camera.aspect < 0.95;
      const nP = this.activePlayerCount || 1;
      let targetFov = 40;
      let gx = Math.sin(t * 0.32) * 0.22, gy = 2.38 + Math.sin(t * 0.45) * 0.07, gz = 7.25;
      let lx = 0, ly = 1.22, lz = -0.4;

      if (this.camPreset === 'pilot') {
        gx = Math.sin(t * 0.35) * 0.14; gy = 1.62 + Math.sin(t * 0.5) * 0.04; gz = isPortrait ? 5.2 : 4.15;
        lx = 0; ly = 1.25; lz = 0.95;
        targetFov = isPortrait ? 46 : 40;
      } else if (this.camPreset === 'ship') {
        gx = (isPortrait ? 2.2 : 3.45) + Math.sin(t * 0.35) * 0.22; gy = 2.65 + Math.sin(t * 0.5) * 0.06; gz = isPortrait ? 3.8 : 2.15;
        lx = isPortrait ? 1.45 : 2.35; ly = 2.25; lz = -1.9;
        targetFov = isPortrait ? 48 : 40;
      } else if (isPortrait) {
        // Pull camera back & widen FOV gracefully based on squad size so ALL 2-5 players fit cleanly in portrait!
        targetFov = nP >= 4 ? 56 : nP >= 2 ? 52 : 46;
        gz = nP >= 4 ? 11.8 : nP >= 2 ? 10.0 : 8.4;
        gy = nP >= 4 ? 2.95 : nP >= 2 ? 2.7 : 2.45;
        ly = 1.12;
        lz = nP >= 4 ? -0.8 : -0.4;
      }

      if (Math.abs(this.camera.fov - targetFov) > 0.08) {
        this.camera.fov += (targetFov - this.camera.fov) * 0.08;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.x += (gx - this.camera.position.x) * 0.08;
      this.camera.position.y += (gy - this.camera.position.y) * 0.08;
      this.camera.position.z += (gz - this.camera.position.z) * 0.08;
      if (this._camLookCur) {
        this._camLookCur.x += (lx - this._camLookCur.x) * 0.08;
        this._camLookCur.y += (ly - this._camLookCur.y) * 0.08;
        this._camLookCur.z += (lz - this._camLookCur.z) * 0.08;
        this.camera.lookAt(this._camLookCur);
      }

      this.slots.forEach((slot, idx) => {
        if (slot.pilotMesh) {
          if (slot.cfg.isHero) {
            slot.pilotHolder.rotation.y += (this.heroRotY - slot.pilotHolder.rotation.y) * 0.14;
          }
          if (global.TBPilots) global.TBPilots.animatePilot(slot.pilotMesh, t, idx * 1.3);
        }
        if (slot.shipMesh) {
          slot.shipHolder.position.y = slot.cfg.shipY + Math.sin(t * 1.9 + idx) * 0.12;
          slot.shipHolder.rotation.z = Math.sin(t * 1.1 + idx) * 0.05;
          if (global.TBShips) global.TBShips.animateShip(slot.shipMesh, t + idx * 0.7);
        }
      });

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBLobby3D = { LobbyStage3D };
})(typeof window !== 'undefined' ? window : globalThis);
