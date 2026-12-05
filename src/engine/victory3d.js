// ============================================================================
// TERRA BREAKER 3D v9.5 — Classic Grand Finals 3D Championship Podium (5.60s)
// Short, prestigious, ultra-clean Esport Victory Ceremony:
//  - Curved glowing 3D Earth in high orbit + Deep-Space Milky Way & Twinkling Stars
//  - Machined Titanium Orbital Stadium with real PCF Soft Shadows & Sweeping Rear Spotlights
//  - 0.00s -> 2.65s : Shot 1 — Regal Orbital Fly-In above curved 3D Earth
//  - 2.65s -> 5.60s : Shot 2 — Triumphant 360° Victory Roll & Smooth Hero Approach
//  - 5.60s (DROP!)  : Shot 3 — Exact sync to Xenogenesis Drop #1 (audio @ 9.75s -> 15.35s):
//                     Touchdown on #1 Gold Pedestal, .glb Championship Trophy descends,
//                     golden shockwave, subtle rising embers, calm distant fireworks & orbit!
// ============================================================================
(function (global) {
  'use strict';

  const AUDIO_START_SEC = 9.75; // Starts epic-outro.mp3 right on the 5.60s climax buildup!
  const LAND_SEC = 5.60;        // 9.75 + 5.60 = 15.35s = Exact Xenogenesis Drop #1!
  const TRACK_END_FALLBACK = 151.4;

  function makeOrbitEarthTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Rich deep-ocean satellite gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#0a1f44');
    grad.addColorStop(0.25, '#0d3168');
    grad.addColorStop(0.50, '#0a2654');
    grad.addColorStop(0.75, '#0d3168');
    grad.addColorStop(1.0, '#081838');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle stylized continents bathed in orbital twilight + coastal turquoise shelf
    const continents = [
      [190, 175, 115, 62, -0.2],
      [255, 315, 68, 92, 0.25],
      [515, 165, 92, 54, 0.1],
      [535, 290, 74, 86, -0.1],
      [690, 185, 145, 70, 0.12],
      [815, 345, 76, 48, -0.18]
    ];
    for (const [cx, cy, rx, ry, rot] of continents) {
      // Soft coastal shelf halo
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const shelf = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.4, 0, 0, Math.max(rx, ry) * 1.18);
      shelf.addColorStop(0, 'rgba(56, 189, 248, 0.24)');
      shelf.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = shelf;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2);
      ctx.fill();

      // Landmass silhouette
      ctx.fillStyle = '#253d5e';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle warm golden city-light clusters along edges
      ctx.fillStyle = 'rgba(245, 206, 112, 0.42)';
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const px = Math.cos(a) * rx * (0.45 + (k % 3) * 0.16);
        const py = Math.sin(a) * ry * (0.45 + (k % 2) * 0.18);
        ctx.beginPath();
        ctx.arc(px, py, 2.2 + (k % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeOrbitCloudTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 160; i++) {
      const x = (i * 137) % 1024;
      const y = 36 + ((i * 73) % 440);
      const rx = 38 + (i % 82);
      const ry = 7 + (i % 18);
      const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
      g.addColorStop(0, 'rgba(225, 242, 255, 0.22)');
      g.addColorStop(0.55, 'rgba(200, 228, 252, 0.08)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((((i * 29) % 36) - 18) * 0.015);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeRankBadgeTexture(label, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 160);
    ctx.font = 'italic 900 104px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 14;
    ctx.fillStyle = colorHex;
    ctx.fillText(label, 128, 86);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeText(label, 128, 86);
    return new THREE.CanvasTexture(c);
  }

  function createVolumetricRibbon(segments, maxWidth, colorHex) {
    const positions = new Float32Array(segments * 2 * 3);
    const colors = new Float32Array(segments * 2 * 3);
    const indices = [];
    for (let i = 0; i < segments - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    return { mesh, mat, segments, maxWidth, color: new THREE.Color(colorHex), history: [] };
  }

  function updateVolumetricRibbon(ribbon, worldPos, sideVec, opacityVal) {
    ribbon.history.unshift({ pos: worldPos.clone(), side: sideVec.clone() });
    if (ribbon.history.length > ribbon.segments) ribbon.history.pop();
    const posAttr = ribbon.mesh.geometry.attributes.position;
    const colAttr = ribbon.mesh.geometry.attributes.color;
    const n = ribbon.segments;
    const col = ribbon.color;
    for (let i = 0; i < n; i++) {
      const sample = ribbon.history[Math.min(i, ribbon.history.length - 1)] || { pos: worldPos, side: sideVec };
      const frac = 1 - i / (n - 1);
      const halfW = ribbon.maxWidth * frac * frac * 0.5;
      const bright = frac * frac * 0.72;
      const vIdx = i * 6;
      posAttr.array[vIdx] = sample.pos.x - sample.side.x * halfW;
      posAttr.array[vIdx + 1] = sample.pos.y - sample.side.y * halfW;
      posAttr.array[vIdx + 2] = sample.pos.z - sample.side.z * halfW;
      posAttr.array[vIdx + 3] = sample.pos.x + sample.side.x * halfW;
      posAttr.array[vIdx + 4] = sample.pos.y + sample.side.y * halfW;
      posAttr.array[vIdx + 5] = sample.pos.z + sample.side.z * halfW;

      colAttr.array[vIdx] = col.r * bright;
      colAttr.array[vIdx + 1] = col.g * bright;
      colAttr.array[vIdx + 2] = col.b * bright;
      colAttr.array[vIdx + 3] = col.r * bright;
      colAttr.array[vIdx + 4] = col.g * bright;
      colAttr.array[vIdx + 5] = col.b * bright;
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    ribbon.mat.opacity = opacityVal;
  }

  function buildGoldenTrophy3D() {
    const glbTrophy = global.TBAssets3D && global.TBAssets3D.cloneModel
      ? global.TBAssets3D.cloneModel('trophy')
      : null;
    if (glbTrophy) {
      glbTrophy.scale.setScalar(0.64);
      return glbTrophy;
    }

    const g = new THREE.Group();
    const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const goldMat = new MatClass({
      color: 0xdcb858,
      emissive: 0x6b4208,
      emissiveIntensity: 0.20,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.45
    });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0x5bb8e8 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.10, 14, 42), goldMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.72, 5), goldMat);
      spike.position.set(Math.cos(a) * 0.84, 0.40, Math.sin(a) * 0.84);
      spike.rotation.z = -Math.cos(a) * 0.18;
      spike.rotation.x = Math.sin(a) * 0.18;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.10, 0), gemMat);
      orb.position.set(Math.cos(a) * 0.92, 0.80, Math.sin(a) * 0.92);
      g.add(spike, orb);
    }
    return g;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  class VictoryCinematicEngine {
    constructor(containerEl) {
      this.container = containerEl;
      this.running = false;
      this._rafId = null;
      this._onResize = null;
      this.renderer = null;
      this.composerWrap = null;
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
      this.landedFired = false;
      this.elapsed = 0;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.fireworks = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.stadiumPillars = [];
      this.emberData = [];
      this._nextFireworkAt = 0;
      this._flashEl = document.getElementById('victory-flash');

      // Pre-buffer audio & wait for .glb Championship Trophy in parallel behind the silk curtain!
      const audioReadyPromise = this._preloadEpicOutroAudio();
      if (global.TBAssets3D && global.TBAssets3D.whenModelsReady) {
        await global.TBAssets3D.whenModelsReady(1800);
      }
      if (!this.running || this._sessionToken !== myToken) return false;

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030714, 0.0024);

      this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 560);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x030714, 1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // Deep-Space Milky Way Skybox Dome + Optical Twinkling Stars!
      this.skyDomeWrap =
        global.TBAssets3D && global.TBAssets3D.createDeepSpaceSkyDome
          ? global.TBAssets3D.createDeepSpaceSkyDome(360)
          : null;
      if (this.skyDomeWrap) this.scene.add(this.skyDomeWrap.mesh);

      this.twinkleStars =
        global.TBAssets3D && global.TBAssets3D.createTwinklingStarfield
          ? global.TBAssets3D.createTwinklingStarfield(1400, 85, 260)
          : null;
      if (this.twinkleStars) this.scene.add(this.twinkleStars.points);

      // Balanced Cosmic Studio Reflections (natural metallic sheen, zero glare!)
      this.envWrap =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'space')
          : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;

      // Subtle Cinema Bloom + Soft Highlight Roll-off (ZERO flashbang!)
      this.composerWrap =
        global.TBAssets3D && global.TBAssets3D.createCinemaComposer
          ? global.TBAssets3D.createCinemaComposer(this.renderer, this.scene, this.camera, {
              strength: 0.16,
              radius: 0.32,
              threshold: 0.88,
              aberration: 0.0002,
              vignette: 0.20,
              exposure: 0.96
            })
          : null;

      this._onResize = () => {
        if (!this.renderer || !this.camera) return;
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
        if (this.composerWrap) this.composerWrap.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);

      const winner =
        summary.find((s) => winnerIds.includes(s.id)) ||
        summary[0] || { name: 'CHAMPION', avatar: 'crown', color: '#38BDF8' };
      this.winner = winner;
      this.runnersUp = summary.filter((s) => s.id !== winner.id).slice(0, 2);

      this._setupLights();
      this._buildOrbitalEarthBackdrop();
      this._buildFlightPath();
      this._buildPodiumArena();
      this._buildWinnerShip();

      // Pre-position Shot 1 launch frame & pre-compile ALL GPU shaders + shadow maps!
      const p0 = this.flightCurve.getPoint(0);
      const look0 = this.flightCurve.getPoint(0.04);
      this.winnerShipPivot.position.copy(p0);
      this.winnerShipPivot.lookAt(look0);
      this.camera.position.copy(p0).add(new THREE.Vector3(6.2, -1.2, 7.6));
      this.camera.fov = 44;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(p0.clone().lerp(new THREE.Vector3(0, 3.0, 0), 0.25));
      if (this.skyDomeWrap) this.skyDomeWrap.mesh.position.copy(this.camera.position);

      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {}

      const renderWarmFrame = () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => {
            if (this.running && this._sessionToken === myToken && this.renderer && this.scene && this.camera) {
              if (this.composerWrap) this.composerWrap.render();
              else this.renderer.render(this.scene, this.camera);
            }
            resolve();
          });
        });

      await renderWarmFrame();
      await renderWarmFrame();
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

    _triggerFlash(opacity = 0.14, durSec = 0.45) {
      if (!this._flashEl || opacity <= 0) return;
      this._flashEl.style.transition = 'none';
      this._flashEl.style.opacity = String(Math.min(0.18, opacity));
      requestAnimationFrame(() => {
        if (this._flashEl) {
          this._flashEl.style.transition = `opacity ${durSec}s cubic-bezier(0.16, 1, 0.3, 1)`;
          this._flashEl.style.opacity = '0';
        }
      });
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
          setTimeout(finish, 1500);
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
              gain.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 1.20);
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
              const p = Math.min(1, (performance.now() - t0) / 1200);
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
      if (!this.running || this.landedFired) return;
      if (this.audioEl && this.audioStarted) {
        try {
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, AUDIO_START_SEC + LAND_SEC - 0.04);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.88, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = LAND_SEC;
      this._triggerDropTouchdown();
      if (this.crown3D) this.crown3D.position.set(0, 4.70, 0);
      if (this.camera) {
        this.camera.position.set(0, 4.5, 14.2);
        this.camera.fov = 44;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 2.35, 0);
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

      if (this.composerWrap) {
        this.composerWrap.dispose();
        this.composerWrap = null;
      }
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

    _setupLights() {
      this.scene.add(new THREE.AmbientLight(0x88a8d8, 0.68));

      // Warm Golden Hero Key Light casting soft 1024x1024 PCF shadows onto the Championship Podium!
      const sun = new THREE.DirectionalLight(0xfff4df, 1.48);
      sun.position.set(12, 20, 14);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 4;
      sun.shadow.camera.far = 52;
      sun.shadow.camera.left = -16;
      sun.shadow.camera.right = 16;
      sun.shadow.camera.top = 16;
      sun.shadow.camera.bottom = -16;
      sun.shadow.bias = -0.0012;
      this.scene.add(sun);

      // Cool Planetary Sapphire Rim Bounce from Earth's horizon
      const rim = new THREE.DirectionalLight(0x38bdf8, 0.92);
      rim.position.set(-16, 8, -22);
      this.scene.add(rim);

      this.podKey = new THREE.PointLight(0xe8c468, 1.75, 42);
      this.podKey.position.set(0, 12, 6);
      this.podFill = new THREE.PointLight(0x38bdf8, 1.05, 38);
      this.podFill.position.set(0, 5, 14);
      this.scene.add(this.podKey, this.podFill);
    }

    _buildOrbitalEarthBackdrop() {
      // Majestic Curved 3D Earth horizon sweeping serenely behind the Orbital Championship Podium!
      const earthGroup = new THREE.Group();
      earthGroup.position.set(0, -56, -86);

      const earthMesh = new THREE.Mesh(
        new THREE.SphereGeometry(58, 72, 48),
        new THREE.MeshStandardMaterial({
          map: makeOrbitEarthTexture(),
          roughness: 0.66,
          metalness: 0.12
        })
      );
      earthMesh.rotation.y = 0.6;
      this.orbitEarthMesh = earthMesh;

      const cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(58.55, 64, 42),
        new THREE.MeshBasicMaterial({
          map: makeOrbitCloudTexture(),
          transparent: true,
          opacity: 0.45,
          depthWrite: false
        })
      );
      this.orbitCloudMesh = cloudMesh;

      // Crisp Blue Rayleigh Atmospheric Limb Halo
      const atmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(62.2, 64, 42),
        new THREE.ShaderMaterial({
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vViewDir = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
              float rim = pow(clamp(0.76 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 2.8);
              vec3 sky = mix(vec3(0.18, 0.55, 0.96), vec3(0.55, 0.85, 1.0), rim);
              gl_FragColor = vec4(sky, clamp(rim * 0.68, 0.0, 0.72));
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          depthWrite: false
        })
      );

      earthGroup.add(earthMesh, cloudMesh, atmoMesh);
      this.scene.add(earthGroup);
    }

    _buildFlightPath() {
      this.podiumCenter = new THREE.Vector3(0, 0, 0);
      this.podiumLandPos = new THREE.Vector3(0, 2.85, 0);

      // Graceful, regal 5.60s Orbital Fly-In curve swooping above Earth onto the Golden #1 Pedestal!
      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-24, 15.5, -42),  // High orbit entry above Earth's horizon
          new THREE.Vector3(-12, 10.2, -25),  // Sweeping S-bank left
          new THREE.Vector3(8.5, 6.8, -13),   // Majestic curve right
          new THREE.Vector3(3.6, 4.9, -4.5),  // Triumphant alignment dive
          this.podiumLandPos.clone()          // Clean Golden #1 Pedestal touchdown!
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPodiumArena() {
      const arena = new THREE.Group();
      arena.position.copy(this.podiumCenter);

      const pbrTex = global.TBAssets3D && global.TBAssets3D.getShipPBRTextures
        ? global.TBAssets3D.getShipPBRTextures()
        : null;
      const deckTex = global.TBAssets3D && global.TBAssets3D.getStadiumDeckTextures
        ? global.TBAssets3D.getStadiumDeckTextures()
        : null;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      // Machined Radial Brushed-Titanium Championship Floor Deck (receives real soft 3D shadows!)
      const deckMat = new MatClass({
        color: 0x10192e,
        metalness: 0.76,
        roughness: 0.34,
        clearcoat: 0.38,
        clearcoatRoughness: 0.24,
        envMapIntensity: 0.86
      });
      if (deckTex) {
        deckMat.map = deckTex.map;
        deckMat.normalMap = deckTex.normalMap;
        deckMat.normalScale = new THREE.Vector2(0.32, 0.32);
      } else if (pbrTex) {
        deckMat.normalMap = pbrTex.hullNormalMap;
        deckMat.normalScale = new THREE.Vector2(0.28, 0.28);
      }
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 16.8, 0.9, 56), deckMat);
      deck.position.y = -0.45;
      deck.receiveShadow = true;
      arena.add(deck);

      // Sculpted Beveled Metallic Arena Rim & Gold Trim
      const rimMetalMat = new MatClass({
        color: 0x1a2640,
        metalness: 0.86,
        roughness: 0.26,
        clearcoat: 0.45,
        envMapIntensity: 0.95
      });
      const outerRim = new THREE.Mesh(new THREE.TorusGeometry(15.4, 0.34, 14, 64), rimMetalMat);
      outerRim.rotation.x = Math.PI / 2;
      outerRim.position.y = 0.02;
      outerRim.receiveShadow = true;
      arena.add(outerRim);

      const goldRimTrim = new THREE.Mesh(
        new THREE.TorusGeometry(14.95, 0.09, 10, 64),
        new THREE.MeshStandardMaterial({ color: 0xdcb858, metalness: 0.90, roughness: 0.22 })
      );
      goldRimTrim.rotation.x = Math.PI / 2;
      goldRimTrim.position.y = 0.16;
      arena.add(goldRimTrim);

      // 6 Amphitheater Titanium Pylons STRICTLY in the BACK semicircle (front view 100% open!)
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.14 + (i / 5) * 0.72);
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.88, 3.6, 1.25), rimMetalMat);
        pylon.position.set(Math.cos(a) * 15.6, 1.45, Math.sin(a) * 15.6);
        pylon.lookAt(0, 1.45, 0);
        pylon.rotateX(-0.22);
        pylon.castShadow = true;
        pylon.receiveShadow = true;
        arena.add(pylon);
      }

      // 2 Sleek Subtle Orbital Stadium Arches framing the amphitheater background
      for (let i = 0; i < 2; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(18.2 + i * 2.4, 0.13, 12, 84, Math.PI),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? 0xdcb858 : 0x3898c8,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending
          })
        );
        arch.rotation.y = (i === 0 ? -0.22 : 0.22);
        arch.position.set(0, 0.2, -3.8);
        arena.add(arch);
      }

      // Clean Rotating Floor Accent Rings
      const ringConfigs = [
        { r1: 9.4, r2: 9.68, col: 0x3898c8, op: 0.44, y: 0.03, speed: 0.30 },
        { r1: 12.6, r2: 12.86, col: 0xdcb858, op: 0.38, y: 0.05, speed: -0.24 }
      ];
      for (const rc of ringConfigs) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rc.r1, rc.r2, 72),
          new THREE.MeshBasicMaterial({
            color: rc.col,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: rc.op,
            blending: THREE.AdditiveBlending
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = rc.y;
        arena.add(ring);
        this.holoRings.push({ mesh: ring, baseOp: rc.op, speed: rc.speed });
      }

      // 8 Sweeping Esport World Finals Spotlights STRICTLY BEHIND THE PODIUM (NEVER in front of camera!)
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI * (0.12 + (i / 7) * 0.76);
        const px = Math.cos(a) * 14.8;
        const pz = Math.sin(a) * 14.8;
        const pivot = new THREE.Group();
        pivot.position.set(px, 0.2, pz);
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xdcb858 : 0x3898c8,
          transparent: true,
          opacity: 0.02,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 26, 12, 1, true), mat);
        pillar.position.y = 13;
        pivot.add(pillar);
        arena.add(pivot);
        this.stadiumPillars.push({ mesh: pillar, pivot, mat, phase: i * 0.82 });
      }

      const pedBodyMat = new MatClass({
        color: 0x141e34,
        metalness: 0.80,
        roughness: 0.28,
        clearcoat: 0.38,
        clearcoatRoughness: 0.22,
        envMapIntensity: 0.92
      });
      if (pbrTex) {
        pedBodyMat.normalMap = pbrTex.carbonNormalMap;
        pedBodyMat.normalScale = new THREE.Vector2(0.24, 0.24);
      }

      const makePedestal = (x, z, h, rimHex, beamOp, rankLabel, rankCss) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.30, h, 8), pedBodyMat);
        body.position.y = h * 0.5;
        body.castShadow = true;
        body.receiveShadow = true;

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(2.05, 2.05, 0.16, 8),
          new MatClass({
            color: rimHex,
            emissive: rimHex,
            emissiveIntensity: 0.26,
            metalness: 0.86,
            roughness: 0.20,
            clearcoat: 0.55,
            envMapIntensity: 1.05
          })
        );
        topCap.position.y = h + 0.08;
        topCap.castShadow = true;
        topCap.receiveShadow = true;

        const holoHalo = new THREE.Mesh(
          new THREE.RingGeometry(2.14, 2.34, 48),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.52,
            blending: THREE.AdditiveBlending
          })
        );
        holoHalo.rotation.x = -Math.PI / 2;
        holoHalo.position.y = h + 0.20;
        this.holoRings.push({ mesh: holoHalo, baseOp: 0.52, speed: 0.85 });

        const badge = new THREE.Mesh(
          new THREE.PlaneGeometry(1.95, 1.2),
          new THREE.MeshBasicMaterial({
            map: makeRankBadgeTexture(rankLabel, rankCss),
            transparent: true,
            depthWrite: false
          })
        );
        badge.position.set(0, h * 0.52, 2.22);

        const beamMat = new THREE.MeshBasicMaterial({
          color: rimHex,
          transparent: true,
          opacity: beamOp,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(3.1, 14, 24, 1, true), beamMat);
        beam.position.y = h + 6.8;
        this.stadiumPillars.push({ mesh: beam, mat: beamMat, isPedestalBeam: true, baseOp: beamOp });

        g.add(body, topCap, holoHalo, badge, beam);
        arena.add(g);
        return h;
      };

      // #1 Center Gold Pedestal
      makePedestal(0, 0, 1.95, 0xdcb858, 0.12, '#1', '#E8C468');

      // #2 Left Silver Pedestal (Runner-up ship already idling proudly on podium!)
      if (this.runnersUp.length >= 1) {
        const h2 = makePedestal(-4.6, -1.35, 1.30, 0x7cb8e8, 0.08, '#2', '#93C5FD');
        const p2 = this.runnersUp[0];
        if (global.TBShips) {
          const s2 = global.TBShips.buildShipMesh(p2.avatar || 'valkyrie', p2.color || '#F43F8E', 1.24);
          s2.position.set(-4.6, h2 + 0.92, -1.35);
          s2.rotation.y = 0.34;
          arena.add(s2);
          this.podiumShips.push({ mesh: s2, baseY: h2 + 0.92, phase: 1.1 });
        }
      }

      // #3 Right Bronze Pedestal (if 3+ players)
      if (this.runnersUp.length >= 2) {
        const h3 = makePedestal(4.6, -1.35, 0.92, 0xd98a2b, 0.07, '#3', '#E89B3C');
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F59E0B', 1.15);
          s3.position.set(4.6, h3 + 0.88, -1.35);
          s3.rotation.y = -0.34;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: h3 + 0.88, phase: 2.4 });
        }
      }

      // High-Poly Sculpted .glb Championship Trophy & Crown + Orbiting Golden Stardust Halo!
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;

      this.crown3D = buildGoldenTrophy3D();
      this.crown3D.traverse((ch) => {
        if (ch.isMesh) { ch.castShadow = true; ch.receiveShadow = true; }
      });
      const haloCount = 34;
      const haloPos = new Float32Array(haloCount * 3);
      for (let i = 0; i < haloCount; i++) {
        const a = (i / haloCount) * Math.PI * 2;
        const r = 1.45 + (i % 3) * 0.25;
        haloPos[i * 3] = Math.cos(a) * r;
        haloPos[i * 3 + 1] = 0.7 + Math.sin(a * 3) * 0.42;
        haloPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const haloGeo = new THREE.BufferGeometry();
      haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
      const trophyHalo = new THREE.Points(
        haloGeo,
        new THREE.PointsMaterial({
          color: 0xe8c468,
          size: 0.22,
          map: sparkTex || null,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      this.crown3D.add(trophyHalo);
      this.crown3D.position.set(0, 8.6, 0);
      this.crown3D.visible = false;
      arena.add(this.crown3D);

      // Subtle Rising Golden Victory Embers Curtain (silky round sparks!)
      const embCount = 140;
      const embPos = new Float32Array(embCount * 3);
      const embCol = new Float32Array(embCount * 3);
      const cGold = new THREE.Color(0xe8c468);
      const cSky = new THREE.Color(0x7dd3fc);
      for (let i = 0; i < embCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 2.6 + Math.random() * 11.5;
        const y = Math.random() * 14;
        embPos[i * 3] = Math.cos(a) * r;
        embPos[i * 3 + 1] = y;
        embPos[i * 3 + 2] = Math.sin(a) * r;
        this.emberData.push({ a, r, y, spd: 1.1 + Math.random() * 1.8, swirl: (Math.random() - 0.5) * 0.38 });
        const cp = i % 3 === 0 ? cSky : cGold;
        embCol[i * 3] = cp.r;
        embCol[i * 3 + 1] = cp.g;
        embCol[i * 3 + 2] = cp.b;
      }
      const embGeo = new THREE.BufferGeometry();
      embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
      embGeo.setAttribute('color', new THREE.BufferAttribute(embCol, 3));
      this.emberMat = new THREE.PointsMaterial({
        size: 0.22,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.emberPoints = new THREE.Points(embGeo, this.emberMat);
      arena.add(this.emberPoints);

      // Expanding Golden Stadium Floor Shockwave Ring on Touchdown!
      this.dropWaveMat = new THREE.MeshBasicMaterial({
        color: 0xdcb858,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dropWave = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.5, 72), this.dropWaveMat);
      this.dropWave.rotation.x = -Math.PI / 2;
      this.dropWave.position.y = 0.24;
      arena.add(this.dropWave);

      this.scene.add(arena);
    }

    _buildWinnerShip() {
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.54)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      this.winnerRibbons = [-0.50, 0.50].map((xOff, idx) => {
        const col = idx === 0 ? this.winner.color || '#38BDF8' : '#E8C96A';
        const ribbon = createVolumetricRibbon(38, 0.28, col);
        this.scene.add(ribbon.mesh);
        return { xOff, ribbon };
      });
    }

    _spawnPodiumFireworkBurst() {
      // Calm, classy distant sky firework strictly behind & high above the stadium arches!
      const side = Math.random() < 0.5 ? -1 : 1;
      const origin = new THREE.Vector3(
        side * (9.5 + Math.random() * 11.0),
        9.4 + Math.random() * 4.8,
        -17.5 - Math.random() * 10.0
      );
      const colA = Math.random() < 0.58 ? '#E8C468' : this.winner.color || '#38BDF8';
      const colB = Math.random() < 0.5 ? '#7DD3FC' : '#F3DC96';

      const group = new THREE.Group();
      group.position.copy(origin);

      const pCount = 52;
      const pPos = new Float32Array(pCount * 3);
      const pCol = new Float32Array(pCount * 3);
      const vels = [];
      const cA = new THREE.Color(colA);
      const cB = new THREE.Color(colB);

      for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = 0;
        pPos[i * 3 + 1] = 0;
        pPos[i * 3 + 2] = 0;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 4.0 + Math.random() * 5.0;
        vels.push(
          new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd,
            Math.sin(phi) * Math.sin(theta) * spd
          )
        );
        const cp = i % 2 === 0 ? cA : cB;
        pCol[i * 3] = cp.r;
        pCol[i * 3 + 1] = cp.g;
        pCol[i * 3 + 2] = cp.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;
      const pMat = new THREE.PointsMaterial({
        size: 0.34,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0.66,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sparks = new THREE.Points(pGeo, pMat);
      group.add(sparks);
      this.scene.add(group);

      this.fireworks.push({ group, sparks, pMat, vels, age: 0, maxAge: 2.0 });
    }

    _triggerDropTouchdown() {
      if (this.landedFired) return;
      this.landedFired = true;
      this.dropAge = 0;

      // Soft warm golden arrival pulse (0.14 max — ZERO flashbang!)
      this._triggerFlash(0.14, 0.44);

      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);

      if (this.crown3D) {
        this.crown3D.visible = true;
        this.crown3D.position.set(0, 8.6, 0);
      }
      for (const wr of this.winnerRibbons) wr.ribbon.mesh.visible = false;

      // Ignite sweeping amphitheater spotlights behind the podium!
      for (const p of this.stadiumPillars) {
        if (!p.isPedestalBeam) p.mat.opacity = 0.12;
      }

      // Two classy high-sky background fireworks behind the stadium arches
      this._spawnPodiumFireworkBurst();
      setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 420);

      // Reveal Top Victory Banner & Bottom Scoreboard Dock 180ms after Touchdown!
      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 180);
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

      // Rotate background 3D Earth, clouds, twinkling stars & podium ships smoothly
      if (this.orbitEarthMesh) this.orbitEarthMesh.rotation.y += dt * 0.018;
      if (this.orbitCloudMesh) this.orbitCloudMesh.rotation.y += dt * 0.026;
      if (this.twinkleStars) {
        this.twinkleStars.points.rotation.y -= dt * 0.004;
        this.twinkleStars.uniforms.uTime.value = t;
      }
      for (const hr of this.holoRings) {
        hr.mesh.rotation.z += dt * hr.speed * (1 + bass * 0.45);
        hr.mesh.material.opacity = Math.min(0.80, hr.baseOp * (0.88 + bass * 0.28));
      }
      for (const ps of this.podiumShips) {
        ps.mesh.position.y = ps.baseY + Math.sin(t * 2.1 + ps.phase) * 0.13;
        if (global.TBShips) global.TBShips.animateShip(ps.mesh, t);
      }

      if (t < LAND_SEC) {
        // =====================================================================
        // REGAL 5.60s CLASSIC ORBITAL FLY-IN -> HERO ROLL -> #1 TOUCHDOWN!
        // =====================================================================
        const rawP = Math.min(1, t / LAND_SEC);
        // Smooth ease-out deceleration settling naturally onto the Golden #1 Pedestal
        const u = 1 - Math.pow(1 - rawP, 1.65);

        const shipPos = this.flightCurve.getPoint(u);
        const lookAhead = this.flightCurve.getPoint(Math.min(1, u + 0.035));
        const lookFar = this.flightCurve.getPoint(Math.min(1, u + 0.075));

        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        const dir1 = lookAhead.clone().sub(shipPos).normalize();
        const dir2 = lookFar.clone().sub(lookAhead).normalize();
        let rollAngle = Math.max(-0.78, Math.min(0.78, -(dir2.x - dir1.x) * 4.2));

        // One crisp triumphant 360° Victory Roll as the Winner dives toward the Stadium!
        if (t > 2.65 && t < 3.95) {
          const rp = (t - 2.65) / 1.30;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        }

        // Graceful nose-up flare & turn to face the audience cleanly before landing
        if (t >= 4.25) {
          const ap = smoothstep(4.25, LAND_SEC, t);
          this.winnerShipPivot.rotation.set(-0.20 * (1 - ap), (1 - ap) * Math.PI, rollAngle * (1 - ap));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * 1.4);

        // Sleek wingtip plasma ribbons during orbital fly-in
        this.winnerShipPivot.updateMatrixWorld();
        const wRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.winnerShipPivot.quaternion).normalize();
        const wOp = t < 0.7 ? smoothstep(0.05, 0.7, t) * 0.54 : t > 4.4 ? (1 - smoothstep(4.4, LAND_SEC, t)) * 0.54 : 0.54;
        for (const wr of this.winnerRibbons) {
          const tip = new THREE.Vector3(wr.xOff, 0, -0.82).applyMatrix4(this.winnerShipPivot.matrixWorld);
          updateVolumetricRibbon(wr.ribbon, tip, wRight, wOp);
        }

        // Single-take Silky Crane Camera: Orbit Track -> Classic Hero Podium Reveal!
        let camPosGoal, lookGoal, targetFov;
        if (t < 2.65) {
          const p = smoothstep(0, 2.65, t);
          camPosGoal = shipPos.clone().add(new THREE.Vector3(6.2 - p * 3.0, -1.2 + p * 2.6, 7.6 + p * 2.2));
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.8, 0), 0.22 + p * 0.25);
          targetFov = 44 + p * 4;
        } else {
          const p = smoothstep(2.65, LAND_SEC, t);
          const midCam = new THREE.Vector3(7.4, 5.2, 11.2);
          const heroFront = new THREE.Vector3(0, 4.5, 14.2);
          camPosGoal = midCam.lerp(heroFront, p);
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.35, 0), 0.35 + p * 0.65);
          targetFov = 48 - p * 4;
        }

        this.camera.position.lerp(camPosGoal, Math.min(1, dt * 4.2));
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4.5);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(lookGoal);
      } else {
        // =====================================================================
        // SHOT 3 (5.60s+ — CLASSIC GRAND CHAMPIONSHIP PODIUM SHOWCASE!)
        // =====================================================================
        if (!this.landedFired) this._triggerDropTouchdown();

        const postT = Math.max(0, t - LAND_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        // Expanding Golden Deck Shockwave
        if (this.dropAge < 1.8) {
          const dp = this.dropAge / 1.8;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.dropWave.scale.setScalar(1 + easeD * 13);
          this.dropWaveMat.opacity = (1 - dp) * 0.42;
        } else {
          this.dropWaveMat.opacity = 0;
        }

        // Sculpted High-Poly .glb Championship Trophy descends & rotates proudly above #1!
        if (this.crown3D) {
          const targetCrownY = 4.68 + Math.sin(postT * 2.2) * 0.14;
          this.crown3D.position.y += (targetCrownY - this.crown3D.position.y) * Math.min(1, dt * 3.2);
          this.crown3D.rotation.y += dt * 0.82;
        }

        // Subtle Rising Golden Victory Embers
        this.emberMat.opacity = Math.min(0.46, this.emberMat.opacity + dt * 0.55);
        const eAttr = this.emberPoints.geometry.attributes.position;
        for (let i = 0; i < this.emberData.length; i++) {
          const em = this.emberData[i];
          em.y += dt * em.spd * (1 + bass * 0.45);
          em.a += dt * em.swirl;
          if (em.y > 14) em.y = 0;
          eAttr.array[i * 3] = Math.cos(em.a) * em.r;
          eAttr.array[i * 3 + 1] = em.y;
          eAttr.array[i * 3 + 2] = Math.sin(em.a) * em.r;
        }
        eAttr.needsUpdate = true;

        // Sweeping Rear Amphitheater Spotlights (strictly behind podium!)
        for (const p of this.stadiumPillars) {
          if (p.isPedestalBeam) {
            p.mat.opacity = p.baseOp * (0.9 + bass * 0.50);
          } else {
            p.mat.opacity = 0.11 + bass * 0.12;
            if (p.pivot) {
              p.pivot.rotation.z = Math.sin(postT * 0.82 + p.phase) * 0.24;
              p.pivot.rotation.x = -0.14 + Math.cos(postT * 0.58 + p.phase) * 0.08;
            }
          }
        }
        this.podKey.intensity = 1.75 + bass * 0.75;

        // Winner #1 Ship hovers regally on Golden Pedestal
        this.winnerShipPivot.position.set(0, this.podiumLandPos.y + Math.sin(postT * 2.1) * 0.13, 0);
        this.winnerShipPivot.rotation.set(Math.sin(postT * 1.1) * 0.04, Math.sin(postT * 0.52) * 0.42, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        // Classic Regal Front Slow-Orbit Camera (100% open front arc — zero obstacles!)
        this.camera.fov += (44 + bass * 1.2 - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        const orbitAngle = Math.sin(postT * 0.34) * 0.48;
        const camR = 14.2;
        const goalX = Math.sin(orbitAngle) * camR;
        const goalZ = Math.cos(orbitAngle) * camR;
        const goalY = 4.5 + Math.sin(postT * 0.48) * 0.45;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 2.8));
        this.camera.lookAt(0, 2.35, 0);

        // Calm distant sky fireworks every 3.8-5.2s behind the horizon
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 3.8 + Math.random() * 1.4;
          this._spawnPodiumFireworkBurst();
        }
      }

      if (this.skyDomeWrap) {
        this.skyDomeWrap.mesh.position.copy(this.camera.position);
        this.skyDomeWrap.uniforms.uTime.value = t;
      }

      // Update Calm Distant Sky Fireworks
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const fw = this.fireworks[i];
        fw.age += dt;
        const p = fw.age / fw.maxAge;
        if (p >= 1) {
          this.scene.remove(fw.group);
          fw.sparks.geometry.dispose();
          fw.pMat.dispose();
          this.fireworks.splice(i, 1);
        } else {
          const pAttr = fw.sparks.geometry.attributes.position;
          for (let k = 0; k < fw.vels.length; k++) {
            const v = fw.vels[k];
            v.y -= 1.8 * dt;
            pAttr.array[k * 3] += v.x * dt;
            pAttr.array[k * 3 + 1] += v.y * dt;
            pAttr.array[k * 3 + 2] += v.z * dt;
            v.multiplyScalar(Math.pow(0.42, dt));
          }
          pAttr.needsUpdate = true;
          fw.pMat.opacity = 0.66 * (1 - p);
        }
      }

      if (this.composerWrap) {
        this.composerWrap.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
