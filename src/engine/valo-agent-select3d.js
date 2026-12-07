// ============================================================================
// TERRA BREAKER 3D v13.0 — VALORANT AUTHENTIC 3D AGENT SELECT SHOWCASE STAGE
// Fullscreen live Three.js theatrical stage featuring 10 sculpted 3D Agents,
// 10 unique choreographed entrance animations + elemental VFX + camera sweeps
// + dramatic Lock-In finisher!
// ============================================================================
(function (global) {
  'use strict';

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }
  function easeOutCubic(t) { const x = 1 - clamp(t, 0, 1); return 1 - x * x * x; }
  function easeOutBack(t) {
    const x = clamp(t, 0, 1) - 1;
    const c1 = 1.70158;
    return 1 + (c1 + 1) * x * x * x + c1 * x * x;
  }

  class AgentSelectStage3D {
    constructor(containerEl) {
      this.container = containerEl;
      this.running = false;
      this._rafId = null;
      this._lastTime = 0;

      this.scene = null;
      this.camera = null;
      this.renderer = null;

      this.agentGroup = null;
      this.vfxGroup = null;
      this.currentAgentId = null;
      this.animTime = 0;
      this.standbyTime = 0;
      this.lockedIn = false;
      this.lockTime = 0;
      this.camShake = 0;
      this._impactTriggered = false;

      // Dynamic lights & chamber refs
      this.rimLight = null;
      this.floorLight = null;
      this.floorRing = null;
      this.floorReticle = null;
      this.spotCone = null;
      this.backBeams = [];
      this.ambientMotes = [];
      this.rig = null;
      this.vfxItems = [];
      this._onResize = null;
    }

    start(initialAgentId = null) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') return;

      this.running = true;
      this.standbyTime = 0;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x090f1c);
      this.scene.fog = new THREE.FogExp2(0x090f1c, 0.042);

      this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
      this.camera.position.set(0, 1.55, 5.4);
      this.camera.lookAt(0, 1.25, 0);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      this.renderer.setSize(w, h);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.22;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      this._buildChamber();

      this.agentGroup = new THREE.Group();
      this.vfxGroup = new THREE.Group();
      this.scene.add(this.agentGroup, this.vfxGroup);

      this._onResize = () => {
        if (!this.renderer || !this.camera || !this.container) return;
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);

      if (initialAgentId) {
        this.selectAgent(initialAgentId);
      } else {
        // Authentic Valorant Standby Stage: empty illuminated pedestal waiting for player click!
        this.currentAgentId = null;
        this.rig = null;
        const standbyCol = new THREE.Color(0xff4655);
        if (this.rimLight) this.rimLight.color.copy(standbyCol);
        if (this.floorLight) this.floorLight.color.setHex(0x38bdf8);
        if (this.floorRing) this.floorRing.material.color.copy(standbyCol);
      }
      this._lastTime = performance.now();
      this._tick();
    }

    stop() {
      this.running = false;
      if (this._rafId) { cancelAnimationFrame(this._rafId); this._rafId = null; }
      if (this._onResize) { window.removeEventListener('resize', this._onResize); this._onResize = null; }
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
      if (this.container) this.container.innerHTML = '';
      this.scene = null;
      this.camera = null;
      this.rig = null;
      this.vfxItems = [];
      this.ambientMotes = [];
      this.backBeams = [];
    }

    // ========================================================================
    // VALORANT TACTICAL STAGING CHAMBER (DARK SLATE, NEON RIM, WET FLOOR!)
    // ========================================================================
    _buildChamber() {
      // Lighting
      this.scene.add(new THREE.HemisphereLight(0x88b4e8, 0x101828, 0.72));
      const key = new THREE.DirectionalLight(0xfff5e8, 1.35);
      key.position.set(3.2, 5.8, 4.5);
      key.castShadow = true;
      key.shadow.mapSize.width = 1024;
      key.shadow.mapSize.height = 1024;
      this.scene.add(key);

      // Iconic intense agent-colored rim backlight!
      this.rimLight = new THREE.PointLight(0x38bdf8, 4.2, 16);
      this.rimLight.position.set(-2.2, 2.8, -2.6);
      this.scene.add(this.rimLight);

      const rimRight = new THREE.PointLight(0x38bdf8, 2.2, 14);
      rimRight.position.set(2.8, 1.9, -2.0);
      this.rimRight = rimRight;
      this.scene.add(rimRight);

      this.floorLight = new THREE.PointLight(0x38bdf8, 2.4, 9);
      this.floorLight.position.set(0, 0.45, 0.8);
      this.scene.add(this.floorLight);

      // Sleek Reflective Dark Slate Floor
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(18, 48),
        new THREE.MeshStandardMaterial({ color: 0x0e1726, roughness: 0.24, metalness: 0.65 })
      );
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Glowing Valorant Geometric Floor Pedestal Rings
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(1.18, 1.24, 48),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring1.rotation.x = -Math.PI / 2;
      ring1.position.y = 0.015;
      this.floorRing = ring1;
      this.scene.add(ring1);

      const ring2 = new THREE.Mesh(
        new THREE.RingGeometry(1.95, 1.98, 6),
        new THREE.MeshBasicMaterial({ color: 0x94a3b8, side: THREE.DoubleSide, transparent: true, opacity: 0.26 })
      );
      ring2.rotation.x = -Math.PI / 2;
      ring2.position.y = 0.012;
      this.floorHex = ring2;
      this.scene.add(ring2);

      // Rotating Inner Tactical Hologram Reticle
      const reticle = new THREE.Mesh(
        new THREE.RingGeometry(0.62, 0.72, 3),
        new THREE.MeshBasicMaterial({ color: 0xff4655, side: THREE.DoubleSide, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending })
      );
      reticle.rotation.x = -Math.PI / 2;
      reticle.position.y = 0.018;
      this.floorReticle = reticle;
      this.scene.add(reticle);

      // Volumetric Overhead Spotlight Cone
      const spotCone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 2.55, 6.8, 28, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      spotCone.position.set(0, 3.4, 0);
      this.spotCone = spotCone;
      this.scene.add(spotCone);

      // Slanted Architectural Concrete Valorant Backdrop Pillars
      const pillarMat = new THREE.MeshStandardMaterial({ color: 0x162135, roughness: 0.62, metalness: 0.3 });
      const pillarCoords = [[-4.8, -5.0, 0.14], [-2.4, -6.2, -0.06], [2.4, -6.2, 0.06], [4.8, -5.0, -0.14]];
      for (const [px, pz, rz] of pillarCoords) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.5, 0.9), pillarMat);
        p.position.set(px, 4.0, pz);
        p.rotation.z = rz;
        this.scene.add(p);
      }

      // Vertical Volumetric Accent Light Beams
      this.backBeams = [];
      for (let i = -1; i <= 1; i++) {
        const bm = new THREE.Mesh(
          new THREE.PlaneGeometry(0.18 + (i === 0 ? 0.45 : 0), 8.2),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: i === 0 ? 0.16 : 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
        );
        bm.position.set(i * 2.1, 4.1, -4.6);
        this.scene.add(bm);
        this.backBeams.push(bm);
      }

      // Floating Ambient Radianite Sparks
      this.ambientMotes = [];
      const moteGeo = new THREE.OctahedronGeometry(0.032, 0);
      for (let i = 0; i < 36; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending });
        const m = new THREE.Mesh(moteGeo, mat);
        m.position.set((Math.random() - 0.5) * 8, Math.random() * 4.5, -3 + Math.random() * 4.5);
        this.scene.add(m);
        this.ambientMotes.push({ mesh: m, mat, speed: 0.25 + Math.random() * 0.45, phase: Math.random() * 6.28 });
      }
    }

    // ========================================================================
    // SELECT AGENT & LAUNCH CHOREOGRAPHED 3D ENTRANCE ANIMATION!
    // ========================================================================
    selectAgent(agentId) {
      if (!this.running || !this.scene) return;
      this.currentAgentId = agentId || 'jett';
      this.animTime = 0;
      this.lockedIn = false;
      this.lockTime = 0;
      this._impactTriggered = false;
      this.camShake = agentId === 'raze' ? 0.24 : agentId === 'neon' ? 0.16 : agentId === 'phoenix' ? 0.14 : 0.09;

      // Clear previous rig & VFX
      while (this.agentGroup.children.length) this.agentGroup.remove(this.agentGroup.children[0]);
      while (this.vfxGroup.children.length) this.vfxGroup.remove(this.vfxGroup.children[0]);
      this.vfxItems = [];

      const ag = (global.TBValoData && global.TBValoData.AGENTS.find((a) => a.id === this.currentAgentId)) || { color: '#38BDF8', accent2: '#E0F2FE' };
      const colHex = new THREE.Color(ag.color);
      const col2Hex = new THREE.Color(ag.accent2 || ag.color);

      // Tint the entire Valorant chamber dynamically to the Agent's signature palette!
      if (this.rimLight) this.rimLight.color.copy(colHex);
      if (this.rimRight) this.rimRight.color.copy(col2Hex);
      if (this.floorLight) this.floorLight.color.copy(colHex);
      if (this.floorRing) this.floorRing.material.color.copy(colHex);
      if (this.floorReticle) this.floorReticle.material.color.copy(col2Hex);
      if (this.spotCone) {
        this.spotCone.material.color.copy(colHex);
        this.spotCone.material.opacity = 0.16;
      }
      for (const b of this.backBeams) b.material.color.copy(colHex);
      for (const am of this.ambientMotes) am.mat.color.copy(colHex);

      // Build sculpted 3D Agent Rig + signature elemental VFX props!
      this.rig = this._buildAgentRig(this.currentAgentId, colHex, col2Hex);
      this.agentGroup.add(this.rig.root);
      this._spawnEntranceVFX(this.currentAgentId, colHex, col2Hex);
    }

    triggerLockIn() {
      if (!this.running) return;
      this.lockedIn = true;
      this.lockTime = 0;
      this.camShake = 0.14;
      const ag = (global.TBValoData && global.TBValoData.AGENTS.find((a) => a.id === this.currentAgentId)) || { color: '#38BDF8' };
      const col = new THREE.Color(ag.color);

      // Dramatic Expanding Golden/Agent Lock-In Floor Shockwave Ring!
      const sw = new THREE.Mesh(
        new THREE.RingGeometry(0.4, 0.72, 36),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
      );
      sw.rotation.x = -Math.PI / 2;
      sw.position.y = 0.06;
      this.vfxGroup.add(sw);
      this.vfxItems.push({ kind: 'shockwave', mesh: sw, age: 0, maxAge: 0.9, maxScale: 6.5 });
    }

    // ========================================================================
    // 10 SCULPTED ARTICULATED 3D AGENT RIGS (DISTINCT SILHOUETTES & PROPS!)
    // ========================================================================
    _buildAgentRig(id, col1, col2) {
      const root = new THREE.Group();
      const bodyPivot = new THREE.Group();
      root.add(bodyPivot);

      const skinTone = {
        jett: 0xf4d2bc, raze: 0xb97a56, omen: 0x090b14, phoenix: 0x6b4226, sage: 0xf2d4be,
        reyna: 0xc68b67, sova: 0xf0ccb2, chamber: 0xedc8ad, cypher: 0x0b1120, neon: 0xc9926c
      }[id] || 0xf0ccb2;

      const jacketHex = {
        jett: 0xeaf4ff, raze: 0xf97316, omen: 0x1e2240, phoenix: 0xf1f5f9, sage: 0xf8fafc,
        reyna: 0x2a1438, sova: 0x1e3a6d, chamber: 0x172554, cypher: 0xe2e8f0, neon: 0x1d4ed8
      }[id] || 0x1e293b;

      const pantsHex = {
        jett: 0x1e293b, raze: 0x3f4e36, omen: 0x111322, phoenix: 0x1e2430, sage: 0x0f3d3e,
        reyna: 0x180c24, sova: 0x111c33, chamber: 0x0f172a, cypher: 0x1e293b, neon: 0x0f172a
      }[id] || 0x111827;

      const matSkin = new THREE.MeshStandardMaterial({ color: skinTone, roughness: 0.55 });
      const matJacket = new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.42, metalness: 0.18 });
      const matPants = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.55, metalness: 0.12 });
      const matAccent = new THREE.MeshStandardMaterial({ color: col1, emissive: col1, emissiveIntensity: 0.35, roughness: 0.3, metalness: 0.45 });
      const matGlow = new THREE.MeshBasicMaterial({ color: col1 });
      const matGlow2 = new THREE.MeshBasicMaterial({ color: col2 });
      const matDark = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.65 });
      const matGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.18 });

      // Legs
      const legL = new THREE.Group(); legL.position.set(-0.15, 0.88, 0);
      const legR = new THREE.Group(); legR.position.set(0.15, 0.88, 0);
      const legGeo = new THREE.CylinderGeometry(0.095, 0.08, 0.86, 10);
      const bootGeo = new THREE.BoxGeometry(0.16, 0.14, 0.28);
      const lMesh = new THREE.Mesh(legGeo, matPants); lMesh.position.y = -0.43; lMesh.castShadow = true;
      const lBoot = new THREE.Mesh(bootGeo, matDark); lBoot.position.set(0, -0.82, 0.04);
      legL.add(lMesh, lBoot);
      const rMesh = new THREE.Mesh(legGeo, matPants); rMesh.position.y = -0.43; rMesh.castShadow = true;
      const rBoot = new THREE.Mesh(bootGeo, matDark); rBoot.position.set(0, -0.82, 0.04);
      legR.add(rMesh, rBoot);
      bodyPivot.add(legL, legR);

      // Torso
      const torso = new THREE.Group();
      torso.position.set(0, 0.92, 0);
      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), matJacket);
      chest.position.y = 0.32; chest.castShadow = true;
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.29), matDark);
      belt.position.y = 0.04;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.10, 0.28), matAccent);
      trim.position.y = 0.52;
      torso.add(chest, belt, trim);

      // Flowing Trench Coat / Cape for Cypher, Sova, Sage, Omen!
      let cape = null;
      if (id === 'cypher' || id === 'sova' || id === 'sage' || id === 'omen') {
        const capeMat = id === 'cypher' ? matJacket : id === 'sage' ? new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.45 }) : matDark;
        cape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.85, 0.08), capeMat);
        cape.position.set(0, 0.06, -0.17);
        cape.rotation.x = 0.12;
        torso.add(cape);
      }

      // Head + Character Hair / Hat / Hood / Visor!
      const head = new THREE.Group();
      head.position.set(0, 0.78, 0);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), matSkin);
      skull.castShadow = true;
      head.add(skull);

      // Character-Specific Headgear & Facial Identity!
      if (id === 'jett') {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
        bun.position.set(0, 0.14, -0.15);
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 18), matAccent);
        scarf.rotation.x = Math.PI / 2; scarf.position.y = -0.13;
        head.add(hair, bun, scarf);
      } else if (id === 'raze') {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
        cap.position.y = 0.12;
        const gog = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.09), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6 }));
        gog.position.set(0, 0.10, 0.15);
        head.add(cap, gog);
      } else if (id === 'omen') {
        const hood = new THREE.Mesh(new THREE.ConeGeometry(0.27, 0.42, 12), matJacket);
        hood.position.set(0, 0.08, -0.02);
        // 3 Iconic Glowing Omen Visor Slits!
        for (let s = -1; s <= 1; s++) {
          const slit = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.04), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
          slit.position.set(s * 0.055, 0.01, 0.17);
          head.add(slit);
        }
        head.add(hood);
      } else if (id === 'phoenix') {
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x18181b }));
        top.position.y = 0.16;
        const crownGlow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 6, 14), matGlow);
        crownGlow.rotation.x = Math.PI / 2; crownGlow.position.y = 0.23;
        head.add(top, crownGlow);
      } else if (id === 'sage') {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), matDark);
        const pony = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.45, 8), matDark);
        pony.position.set(0, -0.04, -0.20); pony.rotation.x = 0.25;
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), matGlow);
        gem.position.set(0, 0.15, 0.14);
        head.add(hair, pony, gem);
      } else if (id === 'reyna') {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), new THREE.MeshStandardMaterial({ color: 0x3b0764 }));
        const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), matGlow); eyeL.position.set(-0.06, 0.03, 0.16);
        const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), matGlow); eyeR.position.set(0.06, 0.03, 0.16);
        head.add(hair, eyeL, eyeR);
      } else if (id === 'sova') {
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.195, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 }));
        const bEye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        bEye.position.set(0.06, 0.03, 0.16);
        head.add(hair, bEye);
      } else if (id === 'chamber') {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), new THREE.MeshStandardMaterial({ color: 0x3f2e21 }));
        hair.position.y = 0.14;
        const glasses = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.06), matGold);
        glasses.position.set(0, 0.03, 0.16);
        const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.30, 0.04), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
        tie.position.set(0, 0.36, 0.14);
        torso.add(tie);
        head.add(hair, glasses);
      } else if (id === 'cypher') {
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.35, 0.03, 20), matJacket);
        brim.position.y = 0.14;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.16, 16), matJacket);
        crown.position.y = 0.22;
        const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.04, 16), matDark);
        hatBand.position.y = 0.16;
        const maskVisor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.08), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        maskVisor.position.set(0, 0.03, 0.15);
        head.add(brim, crown, hatBand, maskVisor);
      } else if (id === 'neon') {
        const puffL = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), matGlow); puffL.position.set(-0.15, 0.18, -0.02);
        const puffR = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 10), matGlow); puffR.position.set(0.15, 0.18, -0.02);
        const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.05), matGlow2); cheek.position.set(0, -0.02, 0.16);
        head.add(puffL, puffR, cheek);
      }
      torso.add(head);

      // Articulated Left & Right Arms + Hand Prop Anchors!
      const armL = new THREE.Group(); armL.position.set(-0.31, 0.54, 0);
      const armR = new THREE.Group(); armR.position.set(0.31, 0.54, 0);
      const armGeo = new THREE.CylinderGeometry(0.068, 0.058, 0.58, 10);
      const aLMesh = new THREE.Mesh(armGeo, matJacket); aLMesh.position.y = -0.26; aLMesh.castShadow = true;
      const handL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), matDark); handL.position.y = -0.56;
      const propL = new THREE.Group(); propL.position.set(0, -0.56, 0.08);
      armL.add(aLMesh, handL, propL);

      const aRMesh = new THREE.Mesh(armGeo, matJacket); aRMesh.position.y = -0.26; aRMesh.castShadow = true;
      const handR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), matDark); handR.position.y = -0.56;
      const propR = new THREE.Group(); propR.position.set(0, -0.56, 0.08);
      armR.add(aRMesh, handR, propR);
      torso.add(armL, armR);
      bodyPivot.add(torso);

      // Signature 3D Agent Props!
      const heroProp = new THREE.Group();
      torso.add(heroProp);

      if (id === 'jett') {
        // 5 Orbiting Glowing Cyan Blade Storm Kunai!
        for (let i = 0; i < 5; i++) {
          const k = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.36, 4), matGlow);
          k.rotation.x = Math.PI / 2;
          const ang = ((i - 2) / 2.2) * 1.1;
          k.position.set(Math.sin(ang) * 0.78, 0.55 + Math.cos(ang) * 0.25, -0.1);
          heroProp.add(k);
        }
      } else if (id === 'raze') {
        // Showstopper Bazooka on Right Hand + Paint Grenade on Left Hand!
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.05, 12), new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6, roughness: 0.3 }));
        tube.rotation.x = Math.PI / 2;
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.20, 12), matDark);
        tip.rotation.x = Math.PI / 2; tip.position.z = 0.52;
        const glowTip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), matGlow2); glowTip.position.z = 0.58;
        propR.add(tube, tip, glowTip);
        const gren = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf97316, emissiveIntensity: 0.5 }));
        propL.add(gren);
      } else if (id === 'omen') {
        // Floating Dark Cover Shadow Sphere!
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x6366f1, emissiveIntensity: 0.85 }));
        const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.02, 8, 24), matGlow);
        heroProp.position.set(0, 0.42, 0.58);
        heroProp.add(orb, orbRing);
      } else if (id === 'phoenix') {
        // Blazing Solar Fireball hovering above Right Palm!
        const fb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        const halo = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending }));
        propR.add(fb, halo);
      } else if (id === 'sage') {
        // Radiant Floating Jade Radianite Orb + Orbiting Healing Ring!
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 1), new THREE.MeshPhysicalMaterial({ color: 0x5eead4, emissive: 0x14b8a6, emissiveIntensity: 0.75, clearcoat: 1 }));
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.018, 8, 24), matGlow);
        heroProp.position.set(0, 0.48, 0.52);
        heroProp.add(orb, halo);
      } else if (id === 'reyna') {
        // Floating Violet Eye of Leer!
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.20, 16, 12), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.24), matDark);
        const aura = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 24), matGlow);
        heroProp.position.set(-0.36, 0.82, 0.35);
        heroProp.add(eye, pupil, aura);
      } else if (id === 'sova') {
        // Sculpted Glowing Cyber-Bow + Blue Energy Arrow!
        const bow = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.032, 8, 24, Math.PI * 1.15), matDark);
        bow.rotation.z = -Math.PI * 0.57;
        const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.92, 6), matGlow);
        const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 6), matGlow);
        arrow.rotation.x = Math.PI / 2; arrow.position.z = 0.28;
        propL.add(bow, string, arrow);
      } else if (id === 'chamber') {
        // Solid-Gold Tour de Force Sniper Rifle!
        const rec = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.75), matGold);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.72, 10), matGold);
        barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.58;
        const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.30, 10), matDark);
        scope.rotation.x = Math.PI / 2; scope.position.set(0, 0.11, 0.05);
        propR.add(rec, barrel, scope);
        // Floating Golden TP Card in Left Hand!
        const card = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.20, 0.015), matGold);
        propL.add(card);
      } else if (id === 'cypher') {
        // Spinning Blue Cyber-Cage Hologram Ring in Left Hand!
        const cage = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 8, 20), matGlow2);
        cage.rotation.x = Math.PI / 2;
        propL.add(cage);
      } else if (id === 'neon') {
        // Crackling Electric Gauntlet Spheres on BOTH hands!
        const eL = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), matGlow);
        const eR = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), matGlow2);
        propL.add(eL);
        propR.add(eR);
      }

      return { root, bodyPivot, torso, head, armL, armR, legL, legR, propL, propR, heroProp, cape };
    }

    // ========================================================================
    // ELEMENTAL 3D ENTRANCE VFX FOR ALL 10 AGENTS!
    // ========================================================================
    _spawnEntranceVFX(id, col1, col2) {
      const addBurst = (count, hex, spread, speedY) => {
        const geo = new THREE.OctahedronGeometry(0.065, 0);
        for (let i = 0; i < count; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
          const m = new THREE.Mesh(geo, mat);
          const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
          const r = 0.25 + Math.random() * 0.5;
          m.position.set(Math.cos(ang) * r, 0.4 + Math.random() * 1.2, Math.sin(ang) * r);
          this.vfxGroup.add(m);
          this.vfxItems.push({
            kind: 'spark', mesh: m, mat,
            vx: Math.cos(ang) * spread * (0.6 + Math.random() * 0.7),
            vy: speedY * (0.4 + Math.random() * 0.9),
            vz: Math.sin(ang) * spread * (0.6 + Math.random() * 0.7),
            age: 0, maxAge: 1.4 + Math.random() * 0.8
          });
        }
      };

      if (id === 'jett') {
        // Spiraling Cyan Wind Ribbons!
        for (let i = 0; i < 4; i++) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.9 + i * 0.25, 0.025, 6, 32, Math.PI * 1.4),
            new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending })
          );
          ring.rotation.x = Math.PI / 2 + (i - 1.5) * 0.14;
          ring.position.y = 0.35 + i * 0.52;
          this.vfxGroup.add(ring);
          this.vfxItems.push({ kind: 'spinRing', mesh: ring, speed: 6.5 - i * 0.8, rise: 0.35, age: 0, maxAge: 2.2 });
        }
        addBurst(28, col1, 2.2, 1.8);
      } else if (id === 'raze') {
        // Fiery C4 Explosion Sphere + Paint Sparks!
        const blast = new THREE.Mesh(
          new THREE.SphereGeometry(0.35, 16, 12),
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
        );
        blast.position.set(0, 0.7, -0.3);
        this.vfxGroup.add(blast);
        this.vfxItems.push({ kind: 'shockwave', mesh: blast, age: 0, maxAge: 0.75, maxScale: 6.2 });
        addBurst(24, 0xf97316, 3.2, 2.8);
        addBurst(16, 0xfde047, 2.6, 2.2);
        addBurst(12, 0x2dd4bf, 2.8, 2.4);
      } else if (id === 'omen') {
        // Towering Swirling Shadow Tendrils!
        for (let i = 0; i < 7; i++) {
          const ang = (i / 7) * Math.PI * 2;
          const col = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.22, 3.4, 8),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x312e81 : 0x6366f1, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending })
          );
          col.position.set(Math.cos(ang) * 1.15, 1.7, Math.sin(ang) * 1.15);
          this.vfxGroup.add(col);
          this.vfxItems.push({ kind: 'orbitPillar', mesh: col, ang, rad: 1.15, age: 0, maxAge: 2.6 });
        }
        addBurst(26, 0x818cf8, 1.6, 1.9);
      } else if (id === 'phoenix') {
        // Ring of Rising Golden-Orange Fire Pillars!
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const flame = new THREE.Mesh(
            new THREE.ConeGeometry(0.32, 2.6, 7),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf97316 : 0xfacc15, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending })
          );
          flame.position.set(Math.cos(ang) * 1.35, 1.2, Math.sin(ang) * 1.35);
          this.vfxGroup.add(flame);
          this.vfxItems.push({ kind: 'flamePillar', mesh: flame, age: 0, maxAge: 2.1 });
        }
        addBurst(32, 0xfacc15, 2.2, 3.0);
      } else if (id === 'sage') {
        // 8 Bursting Translucent Jade Ice Crystal Spires!
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const shard = new THREE.Mesh(
            new THREE.ConeGeometry(0.20, 1.85, 5),
            new THREE.MeshPhysicalMaterial({ color: 0x5eead4, emissive: 0x0d9488, emissiveIntensity: 0.55, clearcoat: 1, transparent: true, opacity: 0.86 })
          );
          shard.position.set(Math.cos(ang) * 1.35, -0.6, Math.sin(ang) * 1.35);
          shard.rotation.z = -Math.cos(ang) * 0.25;
          shard.rotation.x = Math.sin(ang) * 0.25;
          this.vfxGroup.add(shard);
          this.vfxItems.push({ kind: 'iceShard', mesh: shard, age: 0, maxAge: 99 });
        }
        addBurst(24, 0x5eead4, 1.5, 2.1);
      } else if (id === 'reyna') {
        // Spiraling Magenta Soul Flames + Empress Crown Ring!
        for (let i = 0; i < 3; i++) {
          const r = new THREE.Mesh(
            new THREE.TorusGeometry(0.85 + i * 0.35, 0.03, 8, 28),
            new THREE.MeshBasicMaterial({ color: i === 1 ? 0xe879f9 : 0xa21caf, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
          );
          r.rotation.x = Math.PI / 2;
          r.position.y = 0.2 + i * 0.7;
          this.vfxGroup.add(r);
          this.vfxItems.push({ kind: 'spinRing', mesh: r, speed: (i % 2 === 0 ? 4.5 : -4.5), rise: 0.2, age: 0, maxAge: 2.4 });
        }
        addBurst(30, 0xe879f9, 2.0, 2.4);
      } else if (id === 'sova') {
        // Blazing Cyan Recon Sonar Pulse Waves!
        for (let i = 0; i < 2; i++) {
          const wave = new THREE.Mesh(
            new THREE.RingGeometry(0.45, 0.65, 36),
            new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
          );
          wave.rotation.x = -Math.PI / 2;
          wave.position.y = 0.08 + i * 0.12;
          this.vfxGroup.add(wave);
          this.vfxItems.push({ kind: 'shockwave', mesh: wave, age: -i * 0.35, maxAge: 1.5, maxScale: 9.0 });
        }
        addBurst(24, 0x60a5fa, 2.8, 1.4);
      } else if (id === 'chamber') {
        // Rotating Golden Geometric Teleport Portal Hex Rings!
        for (let i = 0; i < 3; i++) {
          const hex = new THREE.Mesh(
            new THREE.RingGeometry(1.1 + i * 0.22, 1.18 + i * 0.22, 6),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
          );
          hex.rotation.x = -Math.PI / 2;
          hex.position.y = 0.08 + i * 0.65;
          this.vfxGroup.add(hex);
          this.vfxItems.push({ kind: 'spinRing', mesh: hex, speed: (i % 2 === 0 ? 3.2 : -3.2), rise: 0.28, age: 0, maxAge: 2.2 });
        }
        addBurst(28, 0xfbbf24, 1.8, 2.0);
      } else if (id === 'cypher') {
        // Crisscrossing Holographic Laser Tripwire Beams + Blue Radar Grid!
        for (let i = 0; i < 5; i++) {
          const beam = new THREE.Mesh(
            new THREE.CylinderGeometry(0.012, 0.012, 5.2, 6),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x38bdf8 : 0xfacc15, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending })
          );
          beam.rotation.z = Math.PI / 2 + (i - 2) * 0.14;
          beam.position.set(0, 0.45 + i * 0.48, -0.4);
          this.vfxGroup.add(beam);
          this.vfxItems.push({ kind: 'laserScan', mesh: beam, baseY: 0.45 + i * 0.48, age: 0, maxAge: 2.4 });
        }
        addBurst(20, 0x38bdf8, 1.9, 1.2);
      } else if (id === 'neon') {
        // Blinding Zigzag Cyan-Yellow Lightning Bolts!
        for (let i = 0; i < 6; i++) {
          const bolt = new THREE.Mesh(
            new THREE.BoxGeometry(0.055, 2.4, 0.055),
            new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x22d3ee : 0xfacc15, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending })
          );
          bolt.position.set((Math.random() - 0.5) * 2.2, 1.2, (Math.random() - 0.5) * 1.4);
          bolt.rotation.z = (Math.random() - 0.5) * 0.9;
          this.vfxGroup.add(bolt);
          this.vfxItems.push({ kind: 'lightning', mesh: bolt, age: 0, maxAge: 1.5 });
        }
        addBurst(36, 0x22d3ee, 3.6, 2.0);
        addBurst(16, 0xfacc15, 3.0, 2.5);
      }
    }

    // ========================================================================
    // 60 FPS CHOREOGRAPHY LOOP (UNIQUE ANIMATION PER AGENT + CINEMATIC CAMERA!)
    // ========================================================================
    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - this._lastTime) / 1000));
      this._lastTime = now;
      this.animTime += dt;
      this.standbyTime += dt;
      if (this.lockedIn) this.lockTime += dt;
      if (this.camShake > 0) this.camShake = Math.max(0, this.camShake - dt * 0.42);

      const t = this.animTime;
      const e = easeOutCubic(t / 1.15);
      const id = this.currentAgentId;

      // Animate Chamber Floor, Reticle, Volumetric Cone & Ambient Sparks
      if (this.floorHex) this.floorHex.rotation.z = this.standbyTime * 0.28;
      if (this.floorReticle) {
        this.floorReticle.rotation.z = -this.standbyTime * (this.lockedIn ? 2.4 : 0.75);
        this.floorReticle.scale.setScalar(1 + Math.sin(this.standbyTime * 3.2) * 0.06 + (this.lockedIn ? 0.35 : 0));
      }
      if (this.spotCone) {
        const targetOp = this.lockedIn ? 0.28 : this.rig ? (t < 0.7 ? 0.22 : 0.12) : 0.09;
        this.spotCone.material.opacity += (targetOp - this.spotCone.material.opacity) * Math.min(1, dt * 6);
      }
      if (this.floorLight) this.floorLight.intensity = 2.4 + Math.sin(this.standbyTime * 3.5) * 0.55 + (this.lockedIn ? 2.8 : 0);
      for (const am of this.ambientMotes) {
        am.mesh.position.y += am.speed * dt;
        if (am.mesh.position.y > 4.6) am.mesh.position.y = 0.1;
        am.mesh.rotation.y += dt * 1.4;
      }

      // Mid-Entrance Signature Impact Beat (Shockwave + Elemental Spark Eruption + Camera Kick!)
      if (this.rig && !this._impactTriggered && t >= 0.46) {
        this._impactTriggered = true;
        this.camShake = Math.max(this.camShake, id === 'raze' ? 0.22 : id === 'neon' ? 0.16 : 0.11);
        const ag = (global.TBValoData && global.TBValoData.AGENTS.find((a) => a.id === id)) || { color: '#38BDF8', accent2: '#FFFFFF' };
        const c1 = new THREE.Color(ag.color);
        const c2 = new THREE.Color(ag.accent2 || '#ffffff');
        const wave = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.54, 48),
          new THREE.MeshBasicMaterial({ color: c1, side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
        );
        wave.rotation.x = -Math.PI / 2;
        wave.position.y = 0.03;
        this.vfxGroup.add(wave);
        this.vfxItems.push({ kind: 'shockwave', mesh: wave, maxScale: 6.2, age: 0, maxAge: 0.85 });

        const spGeo = new THREE.OctahedronGeometry(0.05, 0);
        for (let i = 0; i < 24; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? c1 : c2, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending });
          const m = new THREE.Mesh(spGeo, mat);
          const ang = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
          const spd = 2.0 + Math.random() * 3.4;
          m.position.set(Math.cos(ang) * 0.25, 0.2 + Math.random() * 1.1, Math.sin(ang) * 0.25);
          this.vfxGroup.add(m);
          this.vfxItems.push({ kind: 'spark', mesh: m, mat, vx: Math.cos(ang) * spd, vy: 1.5 + Math.random() * 2.8, vz: Math.sin(ang) * spd, age: 0, maxAge: 0.9 + Math.random() * 0.5 });
        }
      }

      // Animate 10 Unique Choreographed Agent Entrances + Heroic Idle Poses!
      if (this.rig) {
        const { root, bodyPivot, torso, head, armL, armR, legL, legR, heroProp, cape } = this.rig;
        const idleBreath = Math.sin(t * 2.4) * 0.025;
        root.position.set(0, 0, 0);
        root.rotation.set(0, 0, 0);
        bodyPivot.position.set(0, idleBreath, 0);
        bodyPivot.rotation.set(0, 0, 0);
        torso.rotation.set(0, 0, 0);
        head.rotation.set(0, Math.sin(t * 1.1) * 0.08, 0);
        legL.rotation.set(0, 0, 0);
        legR.rotation.set(0, 0, 0);
        if (cape) cape.rotation.x = 0.12 + Math.sin(t * 3.2) * 0.08;

        if (id === 'jett') {
          // Aerial Wind-Dash Spin -> Heroic Touchdown -> 5 Kunai Fan Out!
          const dashP = clamp(t / 0.85, 0, 1);
          root.position.x = lerp(3.4, 0, easeOutCubic(dashP));
          root.position.y = Math.sin(dashP * Math.PI) * 1.25;
          bodyPivot.rotation.y = (1 - easeOutCubic(dashP)) * Math.PI * 2.2 - 0.18;
          armL.rotation.set(-0.45, 0, 0.55 + Math.sin(t * 2.4) * 0.06);
          armR.rotation.set(-0.75, 0, -0.45);
          heroProp.rotation.z = Math.sin(t * 2.2) * 0.08;
          heroProp.scale.setScalar(easeOutBack(clamp((t - 0.45) / 0.55, 0, 1)));
        } else if (id === 'raze') {
          // Blast-Pack Sky Drop -> Bounce Landing -> Bazooka Shoulder Hoist!
          const dropP = clamp(t / 0.65, 0, 1);
          root.position.y = lerp(3.8, 0, easeOutCubic(dropP));
          root.position.z = lerp(-1.8, 0, easeOutCubic(dropP));
          const bounce = t > 0.65 && t < 1.0 ? -Math.sin(((t - 0.65) / 0.35) * Math.PI) * 0.18 : 0;
          bodyPivot.position.y += bounce;
          bodyPivot.rotation.y = 0.22;
          armR.rotation.set(-1.35 * easeOutBack(clamp((t - 0.35) / 0.55, 0, 1)), 0, -0.15);
          armL.rotation.set(-0.75 + Math.sin(t * 5) * 0.15, 0, 0.35);
        } else if (id === 'omen') {
          // Shadow Materialize Hover -> Descent -> Conjure Void Orb!
          const matP = clamp(t / 1.1, 0, 1);
          root.scale.setScalar(lerp(0.25, 1.0, easeOutCubic(matP)));
          bodyPivot.position.y = lerp(0.85, 0.08, easeOutCubic(matP)) + Math.sin(t * 2.0) * 0.05;
          armL.rotation.set(-0.95 * e, 0.35, 0.4);
          armR.rotation.set(-0.95 * e, -0.35, -0.4);
          heroProp.rotation.y = t * 2.4;
          heroProp.rotation.x = t * 1.3;
          heroProp.scale.setScalar(easeOutBack(clamp((t - 0.5) / 0.6, 0, 1)));
        } else if (id === 'phoenix') {
          // Confident Strut Through Fire Pillars -> Finger Snap Fireball!
          const walkP = clamp(t / 0.9, 0, 1);
          root.position.z = lerp(-2.6, 0, easeOutCubic(walkP));
          const stride = walkP < 1 ? Math.sin(t * 11) * 0.45 * (1 - walkP) : 0;
          legL.rotation.x = stride; legR.rotation.x = -stride;
          bodyPivot.rotation.y = -0.22;
          armR.rotation.set(-1.25 * easeOutBack(clamp((t - 0.45) / 0.5, 0, 1)), 0, -0.25);
          armL.rotation.set(-0.2, 0, 0.28);
          this.rig.propR.scale.setScalar(0.85 + Math.sin(t * 9) * 0.18);
        } else if (id === 'sage') {
          // Serene Glide Forward -> Martial Arts Lotus Arms -> Levitating Jade Orb!
          root.position.z = lerp(-2.0, 0, e);
          bodyPivot.rotation.y = 0.12;
          armL.rotation.set(-0.85 * e, 0.45 * e, 0.35);
          armR.rotation.set(-0.85 * e, -0.45 * e, -0.35);
          heroProp.position.y = 0.52 + Math.sin(t * 2.8) * 0.08;
          heroProp.rotation.y = t * 1.8;
          heroProp.scale.setScalar(easeOutBack(clamp((t - 0.35) / 0.65, 0, 1)));
        } else if (id === 'reyna') {
          // Menacing Step Out of Magenta Mist -> Empress Eye of Leer Rising!
          root.position.z = lerp(-2.4, 0, e);
          bodyPivot.rotation.y = 0.25;
          head.rotation.z = -0.08;
          armL.rotation.set(-1.35 * e, 0, 0.42);
          armR.rotation.set(-0.25, 0, -0.22);
          heroProp.position.y = 0.85 + Math.sin(t * 3.0) * 0.09;
          heroProp.rotation.y = Math.sin(t * 1.5) * 0.45;
          heroProp.scale.setScalar(easeOutBack(clamp((t - 0.3) / 0.6, 0, 1)));
        } else if (id === 'sova') {
          // Stride to Center -> Full Cyber-Bow Draw & Hold!
          root.position.x = lerp(-2.2, 0, e);
          bodyPivot.rotation.y = 0.52 * e;
          armL.rotation.set(-1.35 * e, -0.25, 0.35);
          armR.rotation.set(-1.25 * e, 0.65 * e, -0.15);
          head.rotation.y = -0.42 * e;
        } else if (id === 'chamber') {
          // Step Out of Golden Hex Portal -> Materialize Golden Sniper!
          const tpP = clamp(t / 0.75, 0, 1);
          root.scale.setScalar(lerp(0.15, 1.0, easeOutCubic(tpP)));
          bodyPivot.rotation.y = -0.24;
          armR.rotation.set(-0.92 * easeOutBack(clamp((t - 0.4) / 0.55, 0, 1)), 0.15, -0.18);
          armL.rotation.set(-0.68 * e, 0.25, 0.22);
          this.rig.propR.scale.setScalar(easeOutBack(clamp((t - 0.45) / 0.45, 0, 1)));
        } else if (id === 'cypher') {
          // Emerge Through Surveillance Grid -> Iconic Fedora Hat Tip!
          root.position.z = lerp(-1.8, 0, e);
          bodyPivot.rotation.y = -0.16;
          // Right hand smoothly tips his white fedora hat!
          const tip = Math.sin(clamp((t - 0.35) / 1.1, 0, 1) * Math.PI);
          armR.rotation.set(-1.85 * e - tip * 0.45, -0.35, -0.25);
          armL.rotation.set(-0.55 * e, 0, 0.25);
          this.rig.propL.rotation.y = t * 3.5;
        } else if (id === 'neon') {
          // Blinding Zigzag Lightning Dash -> Low Electric Power Slide -> Sprinter Ready!
          const zipP = clamp(t / 0.72, 0, 1);
          const zigzag = zipP < 0.75 ? Math.sin(zipP * Math.PI * 3.5) * 2.4 * (1 - zipP) : 0;
          root.position.x = zigzag;
          root.position.z = lerp(-3.6, 0, easeOutCubic(zipP));
          const slide = zipP > 0.55 && zipP < 0.95 ? -0.32 * Math.sin(((zipP - 0.55) / 0.4) * Math.PI) : 0;
          bodyPivot.position.y += slide;
          torso.rotation.x = slide < -0.05 ? -0.35 : 0.08;
          armL.rotation.set(-0.95, 0, 0.48 + Math.sin(t * 14) * 0.05);
          armR.rotation.set(-1.10, 0, -0.48 - Math.sin(t * 14) * 0.05);
        }

        // Dramatic Lock-In Hero Surge!
        if (this.lockedIn) {
          const lp = easeOutCubic(clamp(this.lockTime / 0.45, 0, 1));
          bodyPivot.rotation.y += lp * 0.14;
          root.position.z += lp * 0.28;
        }
      }

      // Animate Entrance VFX Particles & Elemental Props!
      for (let i = this.vfxItems.length - 1; i >= 0; i--) {
        const v = this.vfxItems[i];
        v.age += dt;
        if (v.age < 0) continue;
        if (v.age >= v.maxAge) {
          this.vfxGroup.remove(v.mesh);
          this.vfxItems.splice(i, 1);
          continue;
        }
        const p = v.age / v.maxAge;
        if (v.kind === 'spark') {
          v.mesh.position.x += v.vx * dt;
          v.mesh.position.y += v.vy * dt;
          v.mesh.position.z += v.vz * dt;
          v.vy -= 2.2 * dt;
          v.mesh.rotation.x += dt * 5;
          v.mat.opacity = (1 - p) * 0.95;
        } else if (v.kind === 'spinRing') {
          v.mesh.rotation.z += v.speed * dt;
          v.mesh.position.y += v.rise * dt;
          v.mesh.material.opacity = (1 - p) * 0.8;
        } else if (v.kind === 'shockwave') {
          v.mesh.scale.setScalar(1 + easeOutCubic(p) * v.maxScale);
          v.mesh.material.opacity = (1 - p) * 0.9;
        } else if (v.kind === 'orbitPillar') {
          const a = v.ang + v.age * 2.8;
          v.mesh.position.x = Math.cos(a) * v.rad * (1 - p * 0.3);
          v.mesh.position.z = Math.sin(a) * v.rad * (1 - p * 0.3);
          v.mesh.material.opacity = Math.sin(p * Math.PI) * 0.65;
        } else if (v.kind === 'flamePillar') {
          v.mesh.scale.y = 0.4 + Math.sin(p * Math.PI) * 1.15;
          v.mesh.material.opacity = Math.sin(p * Math.PI) * 0.78;
        } else if (v.kind === 'iceShard') {
          const rise = easeOutBack(clamp(v.age / 0.55, 0, 1));
          v.mesh.position.y = lerp(-0.9, 0.85, rise);
        } else if (v.kind === 'laserScan') {
          v.mesh.position.y = v.baseY + Math.sin(v.age * 4.5) * 0.25;
          v.mesh.material.opacity = (1 - p) * 0.75;
        } else if (v.kind === 'lightning') {
          v.mesh.visible = Math.floor(v.age * 24) % 2 === 0;
          v.mesh.material.opacity = (1 - p) * 0.95;
        }
      }

      // Dramatic Per-Agent Valorant Cinematic Camera Sweep + Dutch Tilt + Standby Orbit + Lock-In FOV Push!
      const sx = (Math.random() - 0.5) * this.camShake;
      const sy = (Math.random() - 0.5) * this.camShake;

      if (!this.rig) {
        // Empty Valorant Chamber Standby Orbit (before player clicks an Agent!)
        const orb = this.standbyTime * 0.22;
        this.camera.position.set(Math.sin(orb) * 1.45, 1.62 + Math.sin(this.standbyTime * 0.5) * 0.08, 5.65 + Math.cos(orb) * 0.35);
        this.camera.fov += (36 - this.camera.fov) * Math.min(1, dt * 6);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 1.15, 0);
      } else {
        const camIn = easeOutCubic(clamp(t / 1.05, 0, 1));
        const lockPush = this.lockedIn ? easeOutCubic(clamp(this.lockTime / 0.48, 0, 1)) * 0.92 : 0;

        // Per-Agent Custom Camera Staging (startX, startY, startZ, endX, endY, endZ, tilt)
        let stX = 0.9, stY = 1.0, stZ = 6.6, enX = 0, enY = 1.46, enZ = 4.45, tilt = 0;
        if (id === 'jett') { stX = -1.6; stY = 0.85; stZ = 6.3; enX = 0.18; enY = 1.52; enZ = 4.35; tilt = -0.045 * (1 - camIn); }
        else if (id === 'raze') { stX = 1.8; stY = 0.92; stZ = 6.7; enX = -0.15; enY = 1.44; enZ = 4.40; tilt = 0.065 * (1 - camIn); }
        else if (id === 'omen') { stX = -0.8; stY = 1.95; stZ = 6.8; enX = 0.05; enY = 1.50; enZ = 4.30; tilt = -0.05 * (1 - camIn); }
        else if (id === 'phoenix') { stX = 1.3; stY = 0.82; stZ = 6.2; enX = -0.12; enY = 1.48; enZ = 4.35; tilt = 0.04 * (1 - camIn); }
        else if (id === 'sage') { stX = 0.0; stY = 0.72; stZ = 6.4; enX = 0.0; enY = 1.56; enZ = 4.55; tilt = 0; }
        else if (id === 'reyna') { stX = -1.9; stY = 1.35; stZ = 6.1; enX = 0.22; enY = 1.48; enZ = 4.22; tilt = -0.035 * (1 - camIn); }
        else if (id === 'sova') { stX = 1.75; stY = 1.65; stZ = 6.5; enX = 0.10; enY = 1.48; enZ = 4.42; tilt = 0.03 * (1 - camIn); }
        else if (id === 'chamber') { stX = -1.2; stY = 1.25; stZ = 6.0; enX = -0.10; enY = 1.46; enZ = 4.25; tilt = 0; }
        else if (id === 'cypher') { stX = 1.45; stY = 1.85; stZ = 6.4; enX = 0.14; enY = 1.44; enZ = 4.38; tilt = 0.04 * (1 - camIn); }
        else if (id === 'neon') { stX = -2.2; stY = 0.90; stZ = 6.9; enX = 0.0; enY = 1.42; enZ = 4.30; tilt = -0.07 * (1 - camIn); }

        const targetFov = this.lockedIn ? 30 : lerp(41, 35, camIn);
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
        this.camera.updateProjectionMatrix();

        this.camera.position.set(
          lerp(stX, enX, camIn) + Math.sin(t * 0.48) * 0.24 + sx,
          lerp(stY, enY, camIn) + Math.cos(t * 0.58) * 0.045 + sy,
          lerp(stZ, enZ, camIn) - lockPush
        );
        this.camera.lookAt(0, 1.24, 0);
        if (Math.abs(tilt) > 0.001) this.camera.rotation.z += tilt;
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBValoSelect3D = { AgentSelectStage3D };
})(typeof window !== 'undefined' ? window : globalThis);
