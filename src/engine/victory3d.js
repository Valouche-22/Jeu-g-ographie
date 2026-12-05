// ============================================================================
// TERRA BREAKER 3D v10.1 — Minimalist Luxury Studio Victory Showcase (3.80s)
// Ultra-clean Valorant / Apple Keynote showroom aesthetic:
//  - Seamless dark satin obsidian studio floor with real soft PCF shadows
//  - Native MSAA + ACESFilmic + Blender Studio Softbox HDRI reflections
//  - Zero primitive clutter, zero cones/toruses/flashbangs
//  - 0.00s -> 3.80s: One unbroken dramatic backlit-to-hero studio camera sweep
//  - 3.80s (DROP!) : Exact sync to Xenogenesis Drop #1 (audio 11.55s -> 15.35s):
//                    Showroom lighting illuminates, sleek floor pulse ring,
//                    subtle golden motes, flanking #2/#3 ships & clean UI reveal!
// ============================================================================
(function (global) {
  'use strict';

  const AUDIO_START_SEC = 11.55; // 3.80s crisp buildup right into Xenogenesis Drop #1!
  const DROP_SEC = 3.80;         // 11.55 + 3.80 = 15.35s = Exact Drop #1!
  const TRACK_END_FALLBACK = 149.6;

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  function makeFloorPoolTexture(rgbaCenter, rgbaMid) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
    g.addColorStop(0.0, rgbaCenter);
    g.addColorStop(0.45, rgbaMid);
    g.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  class VictoryCinematicEngine {
    constructor(containerEl) {
      this.container = containerEl;
      this.running = false;
      this._rafId = null;
      this._onResize = null;
      this.renderer = null;
      this.envWrap = null;
      this.scene = null;
      this.camera = null;
      this.audioEl = null;
      this.audioCtx = null;
      this.analyser = null;
      this.freqData = null;
      this.gainNode = null;
    }

    start(opts = {}) {
      this.prepareAsync(opts).then((ok) => {
        if (ok) this.beginPlayback();
      });
    }

    async prepareAsync({ summary = [], winnerIds = [], sound = null, onLanded = null, onMusicEnded = null } = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') {
        if (onLanded) onLanded();
        return false;
      }

      this._sessionToken = (this._sessionToken || 0) + 1;
      const myToken = this._sessionToken;

      this.running = true;
      this._prepared = false;
      this._playbackStarted = false;
      this.sound = sound;
      this.onLanded = onLanded;
      this.onMusicEnded = onMusicEnded;
      this.musicEndedFired = false;
      this.dropFired = false;
      this.elapsed = 0;
      this.dropAge = 99;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.flankShips = [];
      this.moteData = [];
      this._flashEl = document.getElementById('victory-flash');

      const audioReadyPromise = this._preloadEpicOutroAudio();

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x060912);
      this.scene.fog = new THREE.FogExp2(0x060912, 0.038);

      // Clean Cinema Studio Portrait Lens (34° -> 38°, crisp zero distortion!)
      this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 120);

      // Native MSAA Antialiased WebGL + ACESFilmic (razor-sharp, zero bloom washout!)
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x060912, 1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;
      }
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // Blender-Style Studio Softbox HDRI Reflections
      this.envWrap =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'studio')
          : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;

      this._onResize = () => {
        if (!this.renderer || !this.camera) return;
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);

      const winner =
        summary.find((s) => winnerIds.includes(s.id)) ||
        summary[0] || { name: 'CHAMPION', avatar: 'crown', color: '#38BDF8' };
      this.winner = winner;
      this.runnersUp = summary.filter((s) => s.id !== winner.id).slice(0, 2);

      this._setupStudioLights();
      this._buildStudioStage();
      this._buildShips();
      this._buildSubtleBackdropMotes();

      // Opening frame: dramatic low-angle studio silhouette
      this.camera.position.set(-4.2, 1.15, 5.2);
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 1.35, 0);

      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {}

      const warmFrame = () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => {
            if (this.running && this._sessionToken === myToken && this.renderer && this.scene && this.camera) {
              this.renderer.render(this.scene, this.camera);
            }
            resolve();
          });
        });

      await warmFrame();
      await warmFrame();
      await audioReadyPromise;

      if (!this.running || this._sessionToken !== myToken) return false;
      this._prepared = true;
      return true;
    }

    beginPlayback() {
      if (!this.running || !this._prepared || this._playbackStarted) return;
      this._playbackStarted = true;
      this.elapsed = 0;
      this._startPreparedAudio();
      this._lastTime = performance.now();
      this._tick();
    }

    _preloadEpicOutroAudio() {
      return new Promise((resolve) => {
        try {
          const audio = new Audio('./epic-outro.mp3?v=8.2.0');
          audio.preload = 'auto';
          if (location.protocol && location.protocol.startsWith('http')) {
            audio.crossOrigin = 'anonymous';
          }
          audio.volume = 1.0;
          this.audioEl = audio;

          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            try {
              if (audio.duration && audio.duration > AUDIO_START_SEC + 5) {
                audio.currentTime = AUDIO_START_SEC;
              }
            } catch {}
            resolve();
          };
          if (audio.readyState >= 3) {
            finish();
            return;
          }
          audio.addEventListener('canplay', finish, { once: true });
          audio.addEventListener('canplaythrough', finish, { once: true });
          audio.addEventListener('error', finish, { once: true });
          try { audio.load(); } catch {}
          setTimeout(finish, 1400);
        } catch {
          resolve();
        }
      });
    }

    _startPreparedAudio() {
      const isMuted = this.sound && this.sound.muted;
      try {
        const audio = this.audioEl || new Audio('./epic-outro.mp3?v=8.2.0');
        audio.preload = 'auto';
        if (location.protocol && location.protocol.startsWith('http')) {
          audio.crossOrigin = 'anonymous';
        }
        audio.volume = 1.0;
        try { audio.currentTime = AUDIO_START_SEC; } catch {}
        this.audioEl = audio;

        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC && location.protocol && location.protocol.startsWith('http')) {
          try {
            const ctx = new AC();
            const src = ctx.createMediaElementSource(audio);
            const gain = ctx.createGain();
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 128;
            analyser.smoothingTimeConstant = 0.78;

            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            if (!isMuted) {
              gain.gain.linearRampToValueAtTime(0.86, ctx.currentTime + 0.90);
            } else {
              gain.gain.setValueAtTime(0.0, ctx.currentTime);
            }

            src.connect(analyser);
            analyser.connect(gain);
            gain.connect(ctx.destination);

            this.audioCtx = ctx;
            this.gainNode = gain;
            this.analyser = analyser;
            this.freqData = new Uint8Array(analyser.frequencyBinCount);
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
          } catch {
            audio.volume = isMuted ? 0 : 0.85;
          }
        } else {
          audio.volume = isMuted ? 0 : 0.01;
          if (!isMuted) {
            const t0 = performance.now();
            const fadeStep = () => {
              if (!this.running || !this.audioEl) return;
              const p = Math.min(1, (performance.now() - t0) / 900);
              this.audioEl.volume = p * 0.85;
              if (p < 1) requestAnimationFrame(fadeStep);
            };
            requestAnimationFrame(fadeStep);
          }
        }

        const p = audio.play();
        audio.addEventListener('ended', () => {
          if (!this.running || this.musicEndedFired) return;
          this.musicEndedFired = true;
          if (this.onMusicEnded) this.onMusicEnded();
        });
        if (p && p.then) {
          p.then(() => {
            this.audioStarted = true;
            this.audioClockActive = true;
          }).catch(() => {
            this.audioClockActive = false;
          });
        }
      } catch {
        this.audioClockActive = false;
      }
    }

    skipToPodium() {
      if (!this.running || this.dropFired) return;
      if (this.audioEl && this.audioStarted) {
        try {
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, AUDIO_START_SEC + DROP_SEC - 0.04);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.86, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = DROP_SEC;
      this._triggerShowroomReveal();
      if (this.camera) {
        this.camera.position.set(0, 2.35, 8.8);
        this.camera.fov = 38;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 1.35, 0);
      }
    }

    stop() {
      this.running = false;
      if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
      if (this._onResize) {
        window.removeEventListener('resize', this._onResize);
        this._onResize = null;
      }
      if (this.audioEl) {
        try {
          this.audioEl.pause();
          this.audioEl.currentTime = 0;
        } catch {}
        this.audioEl = null;
      }
      if (this.audioCtx) {
        try { this.audioCtx.close(); } catch {}
        this.audioCtx = null;
      }
      this.analyser = null;
      this.gainNode = null;
      this.freqData = null;

      if (this._flashEl) this._flashEl.style.opacity = '0';

      if (this.envWrap) {
        this.envWrap.dispose();
        this.envWrap = null;
      }

      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.sharedCached)) {
            obj.geometry.dispose();
          }
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
      if (this.renderer) {
        try { this.renderer.dispose(); } catch {}
        this.renderer = null;
      }
      if (this.container) this.container.innerHTML = '';
      this.scene = null;
      this.camera = null;
    }

    _setupStudioLights() {
      this.ambientLight = new THREE.AmbientLight(0xb8ccf0, 0.25);
      this.scene.add(this.ambientLight);

      // Overhead Studio Softbox Key Light casting clean soft shadow onto obsidian floor
      this.keyLight = new THREE.DirectionalLight(0xfff6e8, 0.35);
      this.keyLight.position.set(5, 11, 7);
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.width = 1024;
      this.keyLight.shadow.mapSize.height = 1024;
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 28;
      this.keyLight.shadow.camera.left = -9;
      this.keyLight.shadow.camera.right = 9;
      this.keyLight.shadow.camera.top = 9;
      this.keyLight.shadow.camera.bottom = -9;
      this.keyLight.shadow.bias = -0.001;
      this.scene.add(this.keyLight);

      // Crisp Back-Right Golden Rim Light (creates dramatic studio silhouette during 0 -> 3.8s!)
      this.rimGold = new THREE.DirectionalLight(0xf0c86e, 1.55);
      this.rimGold.position.set(6, 4.5, -7);
      this.scene.add(this.rimGold);

      // Cool Studio Edge Fill Left
      this.rimBlue = new THREE.DirectionalLight(0x52b6f0, 0.95);
      this.rimBlue.position.set(-7, 3.5, -4);
      this.scene.add(this.rimBlue);

      // Winner Team Color Under-Glow Reflection on Floor
      this.accentLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 0.6, 12);
      this.accentLight.position.set(0, 0.6, 1.5);
      this.scene.add(this.accentLight);
    }

    _buildStudioStage() {
      // Seamless Infinite Dark Satin Obsidian Showroom Floor (ZERO ugly edges!)
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const floorMat = new MatClass({
        color: 0x0a0f1d,
        metalness: 0.65,
        roughness: 0.32,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
        envMapIntensity: 0.85
      });
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0;
      floor.receiveShadow = true;
      this.scene.add(floor);

      // Soft Radial Golden Spotlight Pool directly beneath #1 Winner Ship
      const goldPool = new THREE.Mesh(
        new THREE.PlaneGeometry(8.5, 8.5),
        new THREE.MeshBasicMaterial({
          map: makeFloorPoolTexture('rgba(232, 196, 104, 0.34)', 'rgba(232, 196, 104, 0.10)'),
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      goldPool.rotation.x = -Math.PI / 2;
      goldPool.position.set(0, 0.01, 0);
      this.goldPoolMat = goldPool.material;
      this.scene.add(goldPool);

      // One Ultra-Clean Hairline Brushed-Gold Floor Ring beneath #1
      this.floorRingMat = new THREE.MeshBasicMaterial({
        color: 0xe8c468,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const floorRing = new THREE.Mesh(new THREE.RingGeometry(2.38, 2.45, 96), this.floorRingMat);
      floorRing.rotation.x = -Math.PI / 2;
      floorRing.position.set(0, 0.015, 0);
      this.scene.add(floorRing);

      // Single Sleek Expanding Pulse Ring on Drop #1!
      this.pulseRingMat = new THREE.MeshBasicMaterial({
        color: 0xe8c468,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.pulseRing = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.52, 96), this.pulseRingMat);
      this.pulseRing.rotation.x = -Math.PI / 2;
      this.pulseRing.position.set(0, 0.02, 0);
      this.scene.add(this.pulseRing);
    }

    _buildShips() {
      // Hero Winner #1 Spacecraft (large, razor-sharp, photographic studio centerpiece!)
      this.winnerPivot = new THREE.Group();
      this.winnerPivot.position.set(0, 1.48, 0);
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 2.05)
        : new THREE.Group();
      this.winnerPivot.add(this.winnerShip);
      this.scene.add(this.winnerPivot);

      // Subtle Flanking Runner-Up Ships (#2 left, #3 right — clean light pool, zero pedestals!)
      const flankConfigs = [
        { idx: 0, x: -4.4, z: -2.2, rotY: 0.42, rgbaA: 'rgba(147,197,253,0.22)', rgbaB: 'rgba(147,197,253,0.06)', scale: 1.38 },
        { idx: 1, x: 4.4, z: -2.2, rotY: -0.42, rgbaA: 'rgba(232,155,60,0.20)', rgbaB: 'rgba(232,155,60,0.05)', scale: 1.32 }
      ];
      for (const cfg of flankConfigs) {
        const p = this.runnersUp[cfg.idx];
        if (!p || !global.TBShips) continue;

        const g = new THREE.Group();
        g.position.set(cfg.x, 1.12, cfg.z - 2.0);
        g.visible = false;

        const ship = global.TBShips.buildShipMesh(p.avatar || 'valkyrie', p.color || '#93C5FD', cfg.scale);
        ship.rotation.y = cfg.rotY;
        g.add(ship);

        const pool = new THREE.Mesh(
          new THREE.PlaneGeometry(5.2, 5.2),
          new THREE.MeshBasicMaterial({
            map: makeFloorPoolTexture(cfg.rgbaA, cfg.rgbaB),
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(cfg.x, 0.01, cfg.z);
        pool.visible = false;

        this.scene.add(g, pool);
        this.flankShips.push({ group: g, ship, pool, cfg, phase: cfg.idx * 1.8 + 0.6 });
      }
    }

    _buildSubtleBackdropMotes() {
      // Sparse, calm floating golden dust motes in the dark studio background
      const count = 90;
      const pos = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const cGold = new THREE.Color(0xe8c468);
      const cSoft = new THREE.Color(0xc8dff4);

      for (let i = 0; i < count; i++) {
        const x = (Math.random() - 0.5) * 22;
        const y = 0.2 + Math.random() * 8.0;
        const z = -14 + Math.random() * 16;
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
        this.moteData.push({ x, y, z, spd: 0.18 + Math.random() * 0.34, drift: Math.random() * 6.28 });
        const cp = i % 3 === 0 ? cSoft : cGold;
        col[i * 3] = cp.r;
        col[i * 3 + 1] = cp.g;
        col[i * 3 + 2] = cp.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;
      this.moteMat = new THREE.PointsMaterial({
        size: 0.14,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.motePoints = new THREE.Points(geo, this.moteMat);
      this.scene.add(this.motePoints);
    }

    _triggerShowroomReveal() {
      if (this.dropFired) return;
      this.dropFired = true;
      this.dropAge = 0;

      for (const f of this.flankShips) {
        f.group.visible = true;
        f.pool.visible = true;
      }

      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 110);
    }

    _getLiveBassEnergy() {
      if (!this.analyser || !this.freqData) return 0;
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += this.freqData[i];
      return sum / (10 * 255);
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;

      if (this.audioClockActive && this.audioEl && !this.audioEl.paused && !this.audioEl.ended) {
        this.elapsed = Math.max(0, this.audioEl.currentTime - AUDIO_START_SEC);
      } else {
        this.elapsed += dt;
        if (!this.audioClockActive && !this.musicEndedFired && this.elapsed >= TRACK_END_FALLBACK) {
          this.musicEndedFired = true;
          if (this.onMusicEnded) this.onMusicEnded();
          return;
        }
      }

      const t = this.elapsed;
      const bass = this._getLiveBassEnergy();

      // Gentle weightless drift of backdrop golden motes
      const mAttr = this.motePoints.geometry.attributes.position;
      for (let i = 0; i < this.moteData.length; i++) {
        const m = this.moteData[i];
        m.y += dt * m.spd;
        if (m.y > 8.2) m.y = 0.2;
        mAttr.array[i * 3] = m.x + Math.sin(t * 0.4 + m.drift) * 0.22;
        mAttr.array[i * 3 + 1] = m.y;
        mAttr.array[i * 3 + 2] = m.z;
      }
      mAttr.needsUpdate = true;

      if (t < DROP_SEC) {
        // =====================================================================
        // 0.00s -> 3.80s: SILKY SINGLE-TAKE STUDIO REVEAL (Backlit -> Hero!)
        // =====================================================================
        const p = smoothstep(0, DROP_SEC, t);

        // Studio lights smoothly awaken from dramatic backlit silhouette to crisp showroom key!
        this.ambientLight.intensity = 0.25 + p * 0.48;
        this.keyLight.intensity = 0.35 + p * 1.15;
        this.goldPoolMat.opacity = 0.30 + p * 0.45;
        this.floorRingMat.opacity = 0.28 + p * 0.32;
        this.accentLight.intensity = 0.6 + p * 0.7;
        this.moteMat.opacity = p * 0.35;

        // Winner ship slowly reveals its profile with silky hover
        this.winnerPivot.position.y = 1.48 + Math.sin(t * 1.8) * 0.07;
        this.winnerPivot.rotation.y = -0.75 + p * 1.05;
        this.winnerPivot.rotation.x = 0.06 * (1 - p);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        // One unbroken silky turntable push-out from low silhouette to hero studio framing
        const camX = -4.2 * (1 - p);
        const camY = 1.15 + p * 1.20;
        const camZ = 5.2 + p * 3.6;
        this.camera.position.set(camX, camY, camZ);
        this.camera.fov = 34 + p * 4;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 1.38, 0);
      } else {
        // =====================================================================
        // 3.80s+ (EXACT DROP #1!) — CLEAN LUXURY STUDIO SHOWCASE!
        // =====================================================================
        if (!this.dropFired) this._triggerShowroomReveal();

        const postT = Math.max(0, t - DROP_SEC);
        this.dropAge += dt;

        // Crisp full showroom lighting gently breathing with music bass
        this.ambientLight.intensity = 0.74;
        this.keyLight.intensity = 1.55 + bass * 0.25;
        this.goldPoolMat.opacity = 0.76 + bass * 0.14;
        this.floorRingMat.opacity = 0.58 + bass * 0.18;
        this.accentLight.intensity = 1.25 + bass * 0.45;
        this.moteMat.opacity = Math.min(0.55, this.moteMat.opacity + dt * 0.5);

        // Single clean golden floor pulse ring radiating smoothly on the Drop
        if (this.dropAge < 1.8) {
          const dp = this.dropAge / 1.8;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.pulseRing.scale.setScalar(1 + easeD * 4.5);
          this.pulseRingMat.opacity = (1 - dp) * 0.55;
        } else {
          this.pulseRingMat.opacity = 0;
        }

        // Winner ship glides in regal slow 360° showroom rotation
        this.winnerPivot.position.y = 1.48 + Math.sin(postT * 1.7) * 0.08;
        this.winnerPivot.rotation.y += dt * 0.36;
        this.winnerPivot.rotation.x = Math.sin(postT * 0.9) * 0.03;
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        // Flanking #2 & #3 ships glide cleanly forward into subtle background formation
        for (const f of this.flankShips) {
          const target = new THREE.Vector3(f.cfg.x, 1.12 + Math.sin(postT * 1.6 + f.phase) * 0.07, f.cfg.z);
          f.group.position.lerp(target, Math.min(1, dt * 3.0));
          f.ship.rotation.y = f.cfg.rotY + Math.sin(postT * 0.45 + f.phase) * 0.12;
          if (global.TBShips) global.TBShips.animateShip(f.ship, t);
        }

        // Calm, subtle luxury studio camera sway
        const sway = Math.sin(postT * 0.30) * 0.18;
        const camR = 8.8;
        const gx = Math.sin(sway) * camR;
        const gz = Math.cos(sway) * camR;
        const gy = 2.35 + Math.sin(postT * 0.45) * 0.18;
        this.camera.position.lerp(new THREE.Vector3(gx, gy, gz), Math.min(1, dt * 2.5));
        this.camera.fov += (38 - this.camera.fov) * Math.min(1, dt * 3);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 1.38, 0);
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
