// ============================================================================
// TERRA BREAKER 3D v8.4 — OUFISSIME 1v1 DUEL & STAGGERED PODIUM 3D CINEMATIC
// Upgraded AAA 3D Rendering:
//  - ACESFilmicToneMapping + Procedural PMREM PBR Metal Reflections (chrome/gold!)
//  - Real 3D Volumetric Triangle-Strip Plasma Ribbon Trails for BOTH ships
//  - Fresnel Atmospheric Rim Shaders on all Planets + Volumetric Nebula Clouds
//  - Live 3D-Projected Player Nameplates tracking BOTH ships during the 1v1 Duel!
//  - Holographic Checkered Finish Gate + Staggered Podium Arrival (#1 lands FIRST,
//    ignites Gold Throne & Crown, then #2 swoops in SECOND onto Silver Pedestal!)
//  - Locked to ./epic-outro.mp3 (145 BPM: Drop #1 @ 15.35s, Bar 5 @ 22.0s,
//    #1 Touchdown @ 25.0s, #2 Arrival @ 28.0s, Bar 9 Finale @ 28.62s, Drop #2 @ 41.86s)
// ============================================================================
(function (global) {
  'use strict';

  const DROP1_SEC = 15.35;       // Exact Xenogenesis Drop #1 (Portal Supernova + Breakaway!)
  const BAR5_SEC = 22.00;        // Exact Bar 5 (Grand Stadium Fly-Over -> #1 lands FIRST!)
  const P1_LAND_SEC = 25.05;     // Winner #1 touches down FIRST on Golden #1 Pedestal!
  const P2_LAND_SEC = 28.05;     // Rival #2 swoops in SECOND onto Silver #2 Pedestal!
  const FINALE_SEC = 28.62;      // Exact Bar 9 Anthem Climax (Full Podium Celebration + UI!)
  const DROP2_SEC = 41.86;       // Exact Drop #2 splice peak (Tasteful distant sky celebration!)

  function makePlanetTexture(style) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (style === 'sapphire') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#0a1d42');
      grad.addColorStop(0.22, '#1d4ed8');
      grad.addColorStop(0.40, '#38bdf8');
      grad.addColorStop(0.56, '#1e3a8a');
      grad.addColorStop(0.75, '#6366f1');
      grad.addColorStop(1, '#091533');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 44; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(186,230,253,0.18)' : 'rgba(10,16,38,0.22)';
        ctx.fillRect(0, (i * 256) / 44, 512, 2 + (i % 5) * 1.6);
      }
    } else if (style === 'molten') {
      ctx.fillStyle = '#180e16';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 62; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,115,40,0.95)' : 'rgba(251,191,36,0.65)';
        ctx.lineWidth = 1.5 + (i % 4);
        ctx.beginPath();
        let x = (i * 47) % 512;
        let y = (i * 29) % 256;
        ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += ((k * 37 + i * 13) % 70) - 35;
          y += ((k * 23 + i * 19) % 50) - 25;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (style === 'emerald') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#052e2b');
      grad.addColorStop(0.35, '#0d9488');
      grad.addColorStop(0.55, '#2dd4bf');
      grad.addColorStop(0.8, '#0f766e');
      grad.addColorStop(1, '#042f2e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = 'rgba(204,251,241,0.14)';
        ctx.fillRect(0, (i * 256) / 36, 512, 3);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(0.48, '#38bdf8');
      grad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 34; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc((i * 83) % 512, (i * 41) % 256, 6 + (i % 16), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeFresnelAtmosphere(radius, rgbArray, intensity = 0.78) {
    return new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.14, 36, 28),
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Vector3(...rgbArray) },
          uIntensity: { value: intensity }
        },
        vertexShader: `
          varying vec3 vNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uIntensity;
          varying vec3 vNormal;
          void main() {
            float rim = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.8);
            gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.92));
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false
      })
    );
  }

  function makeNebulaTexture(rgbaInner, rgbaMid) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0, rgbaInner);
    g.addColorStop(0.42, rgbaMid);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function makeRankBadgeTexture(label, colorHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 160);
    ctx.font = 'italic 900 108px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 24;
    ctx.fillStyle = colorHex;
    ctx.fillText(label, 128, 86);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeText(label, 128, 86);
    return new THREE.CanvasTexture(c);
  }

  function makeFinishBannerTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    const sq = 24;
    for (let y = 0; y < 96; y += sq) {
      for (let x = 0; x < 512; x += sq) {
        const even = ((x / sq) + (y / sq)) % 2 === 0;
        ctx.fillStyle = even ? 'rgba(255,255,255,0.88)' : 'rgba(56,189,248,0.22)';
        ctx.fillRect(x, y, sq, sq);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeHyperspaceTunnelTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 160; i++) {
      const x = (i * 37) % 512;
      const y = (i * 91) % 512;
      const h = 50 + (i % 5) * 44;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      const col =
        i % 4 === 0
          ? 'rgba(224,242,254,0.95)'
          : i % 4 === 1
            ? 'rgba(56,189,248,0.88)'
            : i % 4 === 2
              ? 'rgba(129,140,248,0.8)'
              : 'rgba(254,240,138,0.72)';
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 2 + (i % 3) * 1.4, h);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeAsteroidGeometry(radius, seed) {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const n =
        0.72 +
        0.24 * Math.sin(vx * 3.1 + seed) * Math.cos(vy * 2.7 - seed) +
        0.18 * Math.cos(vz * 3.7 + seed * 1.7);
      pos.setXYZ(i, vx * n, vy * n, vz * n);
    }
    geo.computeVertexNormals();
    return geo;
  }

  function buildGoldenCrown3D() {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: 0xb45309,
      emissiveIntensity: 0.45,
      metalness: 0.96,
      roughness: 0.12
    });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.11, 12, 36), goldMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.78, 5), goldMat);
      spike.position.set(Math.cos(a) * 0.88, 0.42, Math.sin(a) * 0.88);
      spike.rotation.z = -Math.cos(a) * 0.18;
      spike.rotation.x = Math.sin(a) * 0.18;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), gemMat);
      orb.position.set(Math.cos(a) * 0.96, 0.86, Math.sin(a) * 0.96);
      g.add(spike, orb);
    }
    return g;
  }

  /**
   * True 3D Volumetric Triangle-Strip Plasma Ribbon (thick, tapered, bright!)
   */
  function createVolumetricRibbon(scene, colorHex, segments = 40, baseHalfWidth = 0.24) {
    const vertCount = segments * 2;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < segments - 1; i++) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
    const baseCol = new THREE.Color(colorHex || '#38BDF8');
    const white = new THREE.Color(0xffffff);
    for (let i = 0; i < segments; i++) {
      const fade = Math.pow(1 - i / (segments - 1), 1.45);
      const col = baseCol.clone().lerp(white, Math.max(0, 1 - i * 0.22) * 0.55);
      for (let s = 0; s < 2; s++) {
        const idx = (i * 2 + s) * 3;
        colors[idx] = col.r * fade;
        colors[idx + 1] = col.g * fade;
        colors[idx + 2] = col.b * fade;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    return { mesh, geo, mat, segments, baseHalfWidth, history: [] };
  }

  function updateVolumetricRibbon(ribbon, worldPos, rightVec, opacity = 0.9) {
    ribbon.history.unshift({ pos: worldPos.clone(), right: rightVec.clone() });
    if (ribbon.history.length > ribbon.segments) ribbon.history.pop();
    const arr = ribbon.geo.attributes.position.array;
    const n = ribbon.history.length;
    for (let i = 0; i < ribbon.segments; i++) {
      const h = ribbon.history[Math.min(i, n - 1)] || { pos: worldPos, right: rightVec };
      const taper = (1 - i / (ribbon.segments - 1)) * ribbon.baseHalfWidth;
      const rx = h.right.x * taper;
      const ry = h.right.y * taper;
      const rz = h.right.z * taper;
      const idx = i * 6;
      arr[idx] = h.pos.x - rx;
      arr[idx + 1] = h.pos.y - ry;
      arr[idx + 2] = h.pos.z - rz;
      arr[idx + 3] = h.pos.x + rx;
      arr[idx + 4] = h.pos.y + ry;
      arr[idx + 5] = h.pos.z + rz;
    }
    ribbon.geo.attributes.position.needsUpdate = true;
    ribbon.mat.opacity = opacity;
    ribbon.mesh.visible = opacity > 0.02;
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
      this.scene = null;
      this.camera = null;
      this.audioEl = null;
      this.audioCtx = null;
      this.analyser = null;
      this.freqData = null;
      this.gainNode = null;
      this.envRT = null;
    }

    start({ summary = [], winnerIds = [], sound = null, onLanded = null, onMusicEnded = null }) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') {
        if (onLanded) onLanded();
        return;
      }

      this.running = true;
      this.sound = sound;
      this.onLanded = onLanded;
      this.onMusicEnded = onMusicEnded;
      this.musicEndedFired = false;
      this.landedFired = false;
      this.p1LandedFired = false;
      this.p2LandedFired = false;
      this.elapsed = 0;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.shakeMag = 0;
      this.explosions = [];
      this.laserBolts = [];
      this.boostGates = [];
      this.asteroids = [];
      this.planets = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.stadiumPillars = [];
      this.shipTags = [];
      this.triggeredEvents = new Set();
      this._lastShot = -1;
      this._nextFireworkAt = 0;
      this._flashEl = document.getElementById('victory-flash');

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030612, 0.0018);

      this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 860);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x030612, 1);
      // Cinema ACES Filmic Tone Mapping for rich specular highlights & zero washed-out glow!
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // HTML overlay for crisp 3D-projected player duel nameplates!
      this.tagLayerEl = document.createElement('div');
      this.tagLayerEl.className = 'vic-tag-layer';
      this.container.appendChild(this.tagLayerEl);

      this._buildStudioEnvReflections();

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

      this._setupLights();
      this._buildNebulaClouds();
      this._buildHyperspaceStars();
      this._buildHyperspaceTunnel();
      this._buildFlightPaths();
      this._buildPlanets();
      this._buildAsteroidsAndPortal();
      this._buildCosmicHighwayAndFinishGate();
      this._buildShips();
      this._buildPodiumArena();
      this._buildShipTags();
      this._startEpicOutroAudio();

      this._lastTime = performance.now();
      this._tick();
    }

    _buildStudioEnvReflections() {
      // Procedural HDR-like cosmic studio environment map so PBR metallic ship hulls & gold crown gleam!
      try {
        if (!THREE.PMREMGenerator) return;
        const pmrem = new THREE.PMREMGenerator(this.renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x050918);
        const addPanel = (x, y, z, w, h, hex) => {
          const m = new THREE.Mesh(
            new THREE.PlaneGeometry(w, h),
            new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide })
          );
          m.position.set(x, y, z);
          m.lookAt(0, 0, 0);
          envScene.add(m);
        };
        addPanel(0, 20, 10, 26, 12, 0xfff3d4);
        addPanel(-22, 6, -8, 18, 18, 0x38bdf8);
        addPanel(22, -4, -10, 18, 14, 0x818cf8);
        addPanel(0, -18, 0, 30, 30, 0x0b1530);
        this.envRT = pmrem.fromScene(envScene, 0.04);
        this.scene.environment = this.envRT.texture;
        pmrem.dispose();
      } catch {}
    }

    _triggerFlash(opacity = 0.72, durSec = 0.5) {
      if (!this._flashEl) return;
      this._flashEl.style.transition = 'none';
      this._flashEl.style.opacity = String(opacity);
      requestAnimationFrame(() => {
        if (this._flashEl) {
          this._flashEl.style.transition = `opacity ${durSec}s cubic-bezier(0.16, 1, 0.3, 1)`;
          this._flashEl.style.opacity = '0';
        }
      });
    }

    _startEpicOutroAudio() {
      const isMuted = this.sound && this.sound.muted;
      try {
        const audio = new Audio('./epic-outro.mp3?v=8.2.0');
        audio.preload = 'auto';
        if (location.protocol && location.protocol.startsWith('http')) {
          audio.crossOrigin = 'anonymous';
        }
        audio.volume = 1.0;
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
              gain.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 1.85);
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
              const p = Math.min(1, (performance.now() - t0) / 1850);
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
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, FINALE_SEC - 0.05);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.88, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = FINALE_SEC;
      this._onWinnerPedestalTouchdown();
      this._onRivalPedestalTouchdown();
      this._triggerFullPodiumFinale();
      if (this.crown3D) this.crown3D.position.set(0, 5.05, 0);
      if (this.camera && this.podiumCenter) {
        this.camera.position.set(this.podiumCenter.x, 4.9, this.podiumCenter.z + 16.0);
        this.camera.fov = 45;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.podiumCenter.x, 2.4, this.podiumCenter.z);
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

      if (this.envRT) {
        try { this.envRT.dispose(); } catch {}
        this.envRT = null;
      }

      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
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
      this.scene.add(new THREE.AmbientLight(0x8cb2f0, 0.85));

      const sun = new THREE.DirectionalLight(0xfff4d6, 2.35);
      sun.position.set(34, 42, 26);
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x38bdf8, 1.85);
      rim.position.set(-36, 14, -30);
      this.scene.add(rim);

      this.shipLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 4.2, 38);
      this.scene.add(this.shipLight);

      this.podKey = new THREE.PointLight(0xffd166, 3.6, 56);
      this.podKey.position.set(0, 15, -554);
      this.podFill = new THREE.PointLight(0x38bdf8, 2.6, 52);
      this.podFill.position.set(0, 6, -540);
      this.scene.add(this.podKey, this.podFill);
    }

    _buildNebulaClouds() {
      const nebStyles = [
        ['rgba(56,189,248,0.28)', 'rgba(99,102,241,0.12)'],
        ['rgba(168,85,247,0.26)', 'rgba(56,189,248,0.10)'],
        ['rgba(45,212,191,0.24)', 'rgba(37,99,235,0.10)'],
        ['rgba(251,191,36,0.22)', 'rgba(217,119,6,0.08)']
      ];
      const mats = nebStyles.map(
        ([c1, c2]) =>
          new THREE.SpriteMaterial({
            map: makeNebulaTexture(c1, c2),
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
      );
      const placements = [
        [-58, 26, -70, 145, 0],
        [68, -18, -140, 165, 1],
        [-72, -12, -230, 175, 2],
        [64, 34, -320, 170, 0],
        [-55, 28, -420, 185, 1],
        [58, -15, -490, 180, 3],
        [0, 38, -640, 260, 3],
        [-70, 14, -620, 210, 0],
        [72, 18, -620, 210, 2]
      ];
      for (const [x, y, z, s, mIdx] of placements) {
        const sp = new THREE.Sprite(mats[mIdx]);
        sp.position.set(x, y, z);
        sp.scale.set(s, s, 1);
        this.scene.add(sp);
      }
    }

    _buildHyperspaceStars() {
      this.starCount = 1500;
      this.starData = [];
      const positions = new Float32Array(this.starCount * 6);
      const colors = new Float32Array(this.starCount * 6);

      const palette = [
        new THREE.Color(0xe0f2fe),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0x818cf8),
        new THREE.Color(0xfef08a),
        new THREE.Color(0x2dd4bf)
      ];

      for (let i = 0; i < this.starCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 6 + Math.random() * 76;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        const z = -Math.random() * 640;
        const col = palette[i % palette.length];
        this.starData.push({ x, y, z, speed: 0.7 + Math.random() * 1.0 });

        for (let k = 0; k < 2; k++) {
          const idx = (i * 2 + k) * 3;
          colors[idx] = col.r;
          colors[idx + 1] = col.g;
          colors[idx + 2] = col.b;
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      this.starLines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending
        })
      );
      this.scene.add(this.starLines);
    }

    _buildHyperspaceTunnel() {
      this.tunnelTex = makeHyperspaceTunnelTexture();
      this.tunnelMat = new THREE.MeshBasicMaterial({
        map: this.tunnelTex,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.tunnelMesh = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 16.5, 125, 32, 1, true), this.tunnelMat);
      this.tunnelMesh.rotation.x = Math.PI / 2;
      this.scene.add(this.tunnelMesh);
    }

    _buildFlightPaths() {
      this.podiumCenter = new THREE.Vector3(0, 0, -560);
      this.podiumLandPos = new THREE.Vector3(0, 2.95, -560);
      this.rivalLandPos = new THREE.Vector3(-4.8, 2.25, -561.5);
      this.thirdLandPos = new THREE.Vector3(4.8, 1.88, -561.5);

      // Winner #1 Flight Path (right side start -> intense weave -> breaks away on Drop #1 -> lands FIRST on #1 Gold!)
      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(2.4, 2.0, 0),          // u = 0.00 (1v1 Face-off right)
          new THREE.Vector3(2.2, 2.1, -30),        // u ~ 0.05
          new THREE.Vector3(-5.2, 3.8, -110),      // u ~ 0.19 (Hyperspace draft)
          new THREE.Vector3(10.0, -1.2, -195),     // u ~ 0.34 (Canyon Laser Duel)
          new THREE.Vector3(-6.8, 4.2, -268),      // u ~ 0.47 (Snare Photo-Finish)
          new THREE.Vector3(0.0, 2.5, -318),       // u ~ 0.56 (DROP #1 PORTAL DEAD CENTER!)
          new THREE.Vector3(11.0, 6.0, -382),      // u ~ 0.68 (Cosmic Highway Right!)
          new THREE.Vector3(-10.5, 1.8, -446),     // u ~ 0.79 (Cosmic Highway Left!)
          new THREE.Vector3(0.0, 4.6, -496),       // u ~ 0.88 (FINISH LINE GATE!)
          new THREE.Vector3(4.2, 7.6, -530),       // u ~ 0.94 (Stadium Arch Swoop)
          new THREE.Vector3(0.8, 5.2, -550),       // u ~ 0.98 (Braking Flare)
          this.podiumLandPos.clone()               // u = 1.00 (Golden #1 Pedestal!)
        ],
        false,
        'catmullrom',
        0.5
      );

      // Rival #2 Flight Path (left side start -> leads early -> battles wing-to-wing -> veers wide at Portal -> arrives SECOND on Silver #2!)
      this.rivalCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-2.4, 2.0, -2),        // u = 0.00 (1v1 Face-off left, slight jump!)
          new THREE.Vector3(-2.6, 2.2, -36),
          new THREE.Vector3(-1.4, 3.2, -116),      // Leads during Hyperspace!
          new THREE.Vector3(5.2, 0.2, -200),       // Fires laser volley in canyon!
          new THREE.Vector3(-10.5, 3.8, -270),     // Wingtip-to-wingtip in snare clash!
          new THREE.Vector3(-4.6, 2.4, -320),      // Veers slightly left of Portal at Drop #1!
          new THREE.Vector3(6.2, 4.6, -386),       // Chases Winner on Cosmic Highway!
          new THREE.Vector3(-14.2, 1.4, -450),
          new THREE.Vector3(-3.8, 4.2, -498),      // Crosses Finish Line SECOND!
          new THREE.Vector3(-11.2, 6.8, -534),     // Sweeps around Left Stadium Arch!
          new THREE.Vector3(-7.4, 4.6, -554),      // Braking Flare into Silver #2!
          this.rivalLandPos.clone()                // Lands SECOND on Silver #2 Pedestal!
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPlanets() {
      // 1. Massive Saturn-Ringed Sapphire Gas Giant + Fresnel Atmosphere!
      const p1Group = new THREE.Group();
      const p1Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(22, 44, 34),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.56, metalness: 0.18 })
      );
      const p1Atmo = makeFresnelAtmosphere(22, [0.35, 0.78, 1.0], 0.85);
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(28, 46, 72),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );
      ring1.rotation.x = Math.PI * 0.42;
      ring1.rotation.y = 0.26;
      const ring1b = new THREE.Mesh(
        new THREE.RingGeometry(33, 35.5, 72),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.66 })
      );
      ring1b.rotation.copy(ring1.rotation);
      p1Group.add(p1Mesh, p1Atmo, ring1, ring1b);
      p1Group.position.set(42, 8, -162);
      this.scene.add(p1Group);
      this.planets.push({ obj: p1Mesh, spin: 0.14 });

      // 2. Molten Volcanic Exoplanet + Fiery Rim Glow!
      const p2Group = new THREE.Group();
      const p2 = new THREE.Mesh(
        new THREE.SphereGeometry(15, 38, 28),
        new THREE.MeshStandardMaterial({
          map: makePlanetTexture('molten'),
          emissive: 0x7c1d0a,
          emissiveIntensity: 0.72,
          roughness: 0.68
        })
      );
      p2Group.add(p2, makeFresnelAtmosphere(15, [1.0, 0.42, 0.16], 0.8));
      p2Group.position.set(-40, -6, -244);
      this.scene.add(p2Group);
      this.planets.push({ obj: p2, spin: -0.18 });

      // 3. Aurora Ice Moon
      const p3Group = new THREE.Group();
      const p3 = new THREE.Mesh(
        new THREE.SphereGeometry(10.5, 32, 24),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('ice'), roughness: 0.38, metalness: 0.24 })
      );
      p3Group.add(p3, makeFresnelAtmosphere(10.5, [0.55, 0.92, 1.0], 0.72));
      p3Group.position.set(36, 15, -365);
      this.scene.add(p3Group);
      this.planets.push({ obj: p3, spin: 0.24 });

      // 4. Emerald Ringed Planet + Aurora Rim!
      const p4Group = new THREE.Group();
      const p4Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(16, 38, 28),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('emerald'), roughness: 0.48, metalness: 0.22 })
      );
      const ring4 = new THREE.Mesh(
        new THREE.RingGeometry(21, 32, 64),
        new THREE.MeshBasicMaterial({ color: 0x5eead4, side: THREE.DoubleSide, transparent: true, opacity: 0.44 })
      );
      ring4.rotation.x = Math.PI * 0.46;
      ring4.rotation.z = -0.3;
      p4Group.add(p4Mesh, makeFresnelAtmosphere(16, [0.2, 0.92, 0.78], 0.8), ring4);
      p4Group.position.set(-46, 12, -445);
      this.scene.add(p4Group);
      this.planets.push({ obj: p4Mesh, spin: -0.15 });

      // 5. Giant Championship Binary Horizon Sun behind the Orbital Stadium
      const sunCore = new THREE.Mesh(
        new THREE.SphereGeometry(40, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.58 })
      );
      sunCore.position.set(0, 18, -680);
      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(42, 78, 72),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending
        })
      );
      sunHalo.position.set(0, 18, -677);
      this.scene.add(sunCore, sunHalo);
    }

    _buildAsteroidsAndPortal() {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x546380, roughness: 0.82, metalness: 0.28, flatShading: true });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x2d374c, roughness: 0.88, metalness: 0.32, flatShading: true });

      // 5 Beat-Synced Duel Laser Asteroids (Rival fires Shot 1, Winner counter-fires Shots 2-5!)
      this.beatExplosions = [
        { sec: 9.30, u: 0.30, shooter: 'rival', off: new THREE.Vector3(4.8, 1.5, -5), cA: '#F43F8E', cB: '#FFB800', scale: 1.35 },
        { sec: 10.90, u: 0.38, shooter: 'winner', off: new THREE.Vector3(-5.0, 1.8, -5), cA: '#38BDF8', cB: '#818CF8', scale: 1.4 },
        { sec: 12.40, u: 0.44, shooter: 'winner', off: new THREE.Vector3(4.8, 0.8, -4), cA: '#F59E0B', cB: '#FEF08A', scale: 1.3 },
        { sec: 13.20, u: 0.48, shooter: 'rival', off: new THREE.Vector3(-4.6, -0.5, -4), cA: '#2DD4BF', cB: '#38BDF8', scale: 1.35 },
        { sec: 14.00, u: 0.52, shooter: 'winner', off: new THREE.Vector3(4.0, 2.2, -4), cA: '#FF6B2B', cB: '#FFD166', scale: 1.45 }
      ].map((cfg, i) => {
        const pt = this.flightCurve.getPoint(cfg.u).add(cfg.off);
        const mesh = new THREE.Mesh(makeAsteroidGeometry(2.5, i * 13 + 5), rockMat);
        mesh.position.copy(pt);
        this.scene.add(mesh);
        this.asteroids.push({ mesh, rx: 0.55, ry: 0.75, rz: 0.4 });
        return { ...cfg, pos: pt, mesh };
      });

      // COLOSSAL CRYSTAL PORTAL ASTEROID dead-center on flight line at u=0.568 (DROP #1 at 15.35s!)
      const portalPos = this.flightCurve.getPoint(0.568);
      this.portalPos = portalPos;
      this.portalGroup = new THREE.Group();
      this.portalGroup.position.copy(portalPos);
      const crystalMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.78,
        metalness: 0.88,
        roughness: 0.16,
        flatShading: true
      });
      const portalRock = new THREE.Mesh(makeAsteroidGeometry(5.2, 99), crystalMat);
      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(8.8, 0.24, 12, 64),
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
      );
      this.portalGroup.add(portalRock, portalRing);
      this.scene.add(this.portalGroup);
      this.portalRing = portalRing;

      // 56 Sculpted tumbling field asteroids
      for (let i = 0; i < 56; i++) {
        const u = 0.12 + (i / 56) * 0.76;
        const base = this.flightCurve.getPoint(u);
        const side = i % 2 === 0 ? 1 : -1;
        const spreadX = side * (7.8 + ((i * 19) % 20));
        const spreadY = ((i * 23) % 22) - 11;
        const rad = 0.8 + ((i * 7) % 10) * 0.26;
        const mesh = new THREE.Mesh(makeAsteroidGeometry(rad, i * 6.1), i % 2 === 0 ? rockMat : darkMat);
        mesh.position.set(base.x + spreadX, base.y + spreadY, base.z + (((i * 11) % 10) - 5));
        this.scene.add(mesh);
        this.asteroids.push({
          mesh,
          rx: (Math.random() - 0.5) * 1.4,
          ry: (Math.random() - 0.5) * 1.4,
          rz: (Math.random() - 0.5) * 1.1
        });
      }
    }

    _buildCosmicHighwayAndFinishGate() {
      // MARIO KART COSMIC ENERGY HIGHWAY (u = 0.575 -> 0.88)
      const leftPts = [];
      const rightPts = [];
      for (let i = 0; i <= 48; i++) {
        const u = 0.575 + (i / 48) * 0.305;
        const pt = this.flightCurve.getPoint(u);
        const tan = this.flightCurve.getTangent(u);
        const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
        leftPts.push(pt.clone().addScaledVector(right, -6.2).add(new THREE.Vector3(0, -1.6, 0)));
        rightPts.push(pt.clone().addScaledVector(right, 6.2).add(new THREE.Vector3(0, -1.6, 0)));
      }
      this.scene.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 54, 0.22, 8, false),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
        ),
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 54, 0.22, 8, false),
          new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending })
        )
      );

      // 5 Luminous Hexagonal Speed Boost Gates
      [0.60, 0.65, 0.70, 0.75, 0.81].forEach((u, idx) => {
        const pos = this.flightCurve.getPoint(u);
        const tan = this.flightCurve.getTangent(u);
        const col = idx % 2 === 0 ? 0x38bdf8 : 0xffd166;
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending
        });
        const gate = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.24, 10, 6), mat);
        gate.position.copy(pos);
        gate.lookAt(pos.clone().add(tan));
        this.scene.add(gate);
        this.boostGates.push({ mesh: gate, mat, u, triggered: false });
      });

      // HOLOGRAPHIC CHECKERED FINISH LINE ARCH at u = 0.878!
      const finPos = this.flightCurve.getPoint(0.878);
      const finTan = this.flightCurve.getTangent(0.878);
      this.finishGroup = new THREE.Group();
      this.finishGroup.position.copy(finPos);
      this.finishGroup.lookAt(finPos.clone().add(finTan));

      this.finishArchMat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.88,
        blending: THREE.AdditiveBlending
      });
      const finArch = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.32, 12, 48), this.finishArchMat);
      this.finishBannerMat = new THREE.MeshBasicMaterial({
        map: makeFinishBannerTexture(),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const finBanner = new THREE.Mesh(new THREE.PlaneGeometry(15.5, 2.4), this.finishBannerMat);
      finBanner.position.y = 7.4;
      this.finishGroup.add(finArch, finBanner);
      this.scene.add(this.finishGroup);
      this.finishGateU = 0.878;
      this.finishTriggered = false;
    }

    _buildShips() {
      // Winner #1 Sculpted 3D Ship + Twin Volumetric Plasma Ribbons!
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.56)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      this.winnerRibbons = [
        { xOff: -0.52, ribbon: createVolumetricRibbon(this.scene, this.winner.color || '#38BDF8', 42, 0.24) },
        { xOff: 0.52, ribbon: createVolumetricRibbon(this.scene, '#FEF08A', 42, 0.22) }
      ];

      // Rival #2 Racing Ship + Twin Volumetric Plasma Ribbons!
      this.rivalShipPivot = null;
      this.rivalRibbons = [];
      if (this.runnersUp.length >= 1 && global.TBShips) {
        const r2 = this.runnersUp[0];
        this.rivalShipPivot = new THREE.Group();
        this.rivalShip = global.TBShips.buildShipMesh(r2.avatar || 'valkyrie', r2.color || '#F43F8E', 1.38);
        this.rivalShipPivot.add(this.rivalShip);
        this.scene.add(this.rivalShipPivot);

        this.rivalRibbons = [
          { xOff: -0.45, ribbon: createVolumetricRibbon(this.scene, r2.color || '#F43F8E', 38, 0.20) },
          { xOff: 0.45, ribbon: createVolumetricRibbon(this.scene, '#E0F2FE', 38, 0.16) }
        ];
      }
    }

    _buildPodiumArena() {
      const arena = new THREE.Group();
      arena.position.copy(this.podiumCenter);

      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(16.5, 18.2, 0.85, 12),
        new THREE.MeshStandardMaterial({ color: 0x0a1124, metalness: 0.92, roughness: 0.18 })
      );
      deck.position.y = -0.45;
      arena.add(deck);

      // 3 Giant Tilted Holographic Orbital Stadium Sky-Arches
      for (let i = 0; i < 3; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(19.5 + i * 2.4, 0.16, 10, 72, Math.PI),
          new THREE.MeshBasicMaterial({
            color: i === 1 ? 0xffd166 : 0x38bdf8,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending
          })
        );
        arch.rotation.y = (i - 1) * 0.48;
        arch.position.y = 0.2;
        arena.add(arch);
      }

      // Rotating Bass-Reactive Stadium Rings
      const ringConfigs = [
        { r1: 10.2, r2: 10.55, col: 0x38bdf8, op: 0.72, y: 0.03, speed: 0.36 },
        { r1: 13.6, r2: 13.9, col: 0xffd166, op: 0.62, y: 0.05, speed: -0.28 },
        { r1: 6.8, r2: 7.0, col: 0xe0f2fe, op: 0.52, y: 0.04, speed: 0.54 }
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

      // 12 Towering Perimeter Sky-Beams (start dim, ignite on Finale!)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
        const px = Math.cos(a) * 15.2;
        const pz = Math.sin(a) * 15.2;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffd166 : 0x38bdf8,
          transparent: true,
          opacity: 0.03,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.92, 26, 12, 1, true), mat);
        pillar.position.set(px, 13, pz);
        arena.add(pillar);
        this.stadiumPillars.push({ mesh: pillar, mat });
      }

      // Pedestal builder with individually ignitable spotlight beam (for staggered #1 -> #2 arrival!)
      const makePedestal = (x, z, h, rimHex, targetBeamOp, rankLabel, rankCss) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(2.0, 2.38, h, 8),
          new THREE.MeshStandardMaterial({ color: 0x131d36, metalness: 0.92, roughness: 0.18 })
        );
        body.position.y = h * 0.5;

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(2.12, 2.12, 0.16, 8),
          new THREE.MeshStandardMaterial({
            color: rimHex,
            emissive: rimHex,
            emissiveIntensity: 0.58,
            metalness: 0.96,
            roughness: 0.12
          })
        );
        topCap.position.y = h + 0.08;

        const holoHalo = new THREE.Mesh(
          new THREE.RingGeometry(2.22, 2.46, 48),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.28,
            blending: THREE.AdditiveBlending
          })
        );
        holoHalo.rotation.x = -Math.PI / 2;
        holoHalo.position.y = h + 0.22;
        this.holoRings.push({ mesh: holoHalo, baseOp: 0.85, speed: 0.95 });

        const badge = new THREE.Mesh(
          new THREE.PlaneGeometry(2.1, 1.3),
          new THREE.MeshBasicMaterial({
            map: makeRankBadgeTexture(rankLabel, rankCss),
            transparent: true,
            depthWrite: false
          })
        );
        badge.position.set(0, h * 0.52, 2.28);

        const beamMat = new THREE.MeshBasicMaterial({
          color: rimHex,
          transparent: true,
          opacity: 0.02, // Ignites when this ship actually lands!
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 16, 24, 1, true), beamMat);
        beam.position.y = h + 7.8;

        g.add(body, topCap, holoHalo, badge, beam);
        arena.add(g);
        return { h, beamMat, targetBeamOp };
      };

      // #1 Center Gold Pedestal
      this.ped1 = makePedestal(0, 0, 2.0, 0xffd166, 0.20, '#1', '#FFD166');

      // #2 Left Silver Pedestal
      this.ped2 = null;
      if (this.runnersUp.length >= 1) {
        this.ped2 = makePedestal(-4.8, -1.5, 1.35, 0x93c5fd, 0.12, '#2', '#93C5FD');
      }

      // #3 Right Bronze Pedestal (if 3+ players)
      this.ped3 = null;
      if (this.runnersUp.length >= 2) {
        this.ped3 = makePedestal(4.8, -1.5, 0.95, 0xf59e0b, 0.10, '#3', '#F59E0B');
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F59E0B', 1.18);
          s3.position.set(4.8, this.ped3.h + 0.92, -1.5);
          s3.rotation.y = -0.32;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: this.ped3.h + 0.92, phase: 2.4 });
        }
      }

      // Sculpted 3D Golden Championship Crown (descends onto #1 when Winner lands!)
      this.crown3D = buildGoldenCrown3D();
      this.crown3D.position.set(0, 9.5, 0);
      this.crown3D.visible = false;
      arena.add(this.crown3D);

      // Subtle Rising Golden Star-Ember Curtain
      const embCount = 210;
      const embPos = new Float32Array(embCount * 3);
      const embCol = new Float32Array(embCount * 3);
      this.emberData = [];
      const cGold = new THREE.Color(0xffd166);
      const cSky = new THREE.Color(0x38bdf8);
      const cW = new THREE.Color(0xffffff);
      for (let i = 0; i < embCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 2.4 + Math.random() * 13.5;
        const y = Math.random() * 16;
        embPos[i * 3] = Math.cos(a) * r;
        embPos[i * 3 + 1] = y;
        embPos[i * 3 + 2] = Math.sin(a) * r;
        this.emberData.push({ a, r, y, spd: 1.3 + Math.random() * 2.2, swirl: (Math.random() - 0.5) * 0.45 });
        const cp = i % 3 === 0 ? cGold : i % 3 === 1 ? cSky : cW;
        embCol[i * 3] = cp.r;
        embCol[i * 3 + 1] = cp.g;
        embCol[i * 3 + 2] = cp.b;
      }
      const embGeo = new THREE.BufferGeometry();
      embGeo.setAttribute('position', new THREE.BufferAttribute(embPos, 3));
      embGeo.setAttribute('color', new THREE.BufferAttribute(embCol, 3));
      this.emberMat = new THREE.PointsMaterial({
        size: 0.16,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.emberPoints = new THREE.Points(embGeo, this.emberMat);
      arena.add(this.emberPoints);

      // Expanding Golden Stadium Floor Supernova Ring
      this.dropWaveMat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dropWave = new THREE.Mesh(new THREE.RingGeometry(1.2, 3.0, 72), this.dropWaveMat);
      this.dropWave.rotation.x = -Math.PI / 2;
      this.dropWave.position.y = 0.28;
      arena.add(this.dropWave);

      this.scene.add(arena);
    }

    _buildShipTags() {
      if (!this.tagLayerEl) return;
      const makeTag = (pivot, name, color, rankTxt) => {
        const el = document.createElement('div');
        el.className = 'vic-ship-tag';
        el.style.setProperty('--tag-color', color || '#38BDF8');
        el.innerHTML = `<span class="vic-tag-rank"></span><span class="vic-tag-name"></span>`;
        el.querySelector('.vic-tag-name').textContent = name || 'PILOTE';
        const rankSpan = el.querySelector('.vic-tag-rank');
        rankSpan.textContent = rankTxt || '';
        this.tagLayerEl.appendChild(el);
        return { pivot, el, rankSpan };
      };

      this.winnerTag = makeTag(this.winnerShipPivot, this.winner.name, this.winner.color, '');
      this.shipTags.push(this.winnerTag);
      if (this.rivalShipPivot && this.runnersUp[0]) {
        this.rivalTag = makeTag(this.rivalShipPivot, this.runnersUp[0].name, this.runnersUp[0].color, '');
        this.shipTags.push(this.rivalTag);
      }
    }

    _spawnLaserBolt(fromPos, targetPos, colorHex = '#38BDF8') {
      const dir = targetPos.clone().sub(fromPos);
      const dist = dir.length();
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending
      });
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), mat);
      bolt.position.copy(fromPos);
      bolt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
      this.scene.add(bolt);
      this.laserBolts.push({
        mesh: bolt,
        mat,
        start: fromPos.clone(),
        end: targetPos.clone(),
        age: 0,
        dur: Math.max(0.12, Math.min(0.22, dist / 140))
      });
    }

    _spawnExplosion(pos, colorA = '#FFB800', colorB = '#FF462A', scaleMult = 1.0, playSfx = true, particleCount = 175) {
      const group = new THREE.Group();
      group.position.copy(pos);

      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.95 * scaleMult, 18, 14), coreMat);

      const outerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorA),
        transparent: true,
        opacity: 0.84,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const outer = new THREE.Mesh(new THREE.SphereGeometry(1.6 * scaleMult, 18, 14), outerMat);

      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorB),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring1 = new THREE.Mesh(new THREE.RingGeometry(1.0 * scaleMult, 1.65 * scaleMult, 36), ringMat);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.0 * scaleMult, 1.65 * scaleMult, 36), ringMat.clone());
      ring2.rotation.x = Math.PI / 2;
      ring1.rotation.y = 0.5;

      const pPos = new Float32Array(particleCount * 3);
      const pCol = new Float32Array(particleCount * 3);
      const vels = [];
      const cA = new THREE.Color(colorA);
      const cB = new THREE.Color(colorB);
      const cW = new THREE.Color(0xffffff);

      for (let i = 0; i < particleCount; i++) {
        pPos[i * 3] = 0;
        pPos[i * 3 + 1] = 0;
        pPos[i * 3 + 2] = 0;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (6 + Math.random() * 19) * scaleMult;
        vels.push(
          new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd,
            Math.sin(phi) * Math.sin(theta) * spd
          )
        );
        const cPick = i % 3 === 0 ? cW : i % 3 === 1 ? cA : cB;
        pCol[i * 3] = cPick.r;
        pCol[i * 3 + 1] = cPick.g;
        pCol[i * 3 + 2] = cPick.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const pMat = new THREE.PointsMaterial({
        size: 0.4 * scaleMult,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sparks = new THREE.Points(pGeo, pMat);

      group.add(core, outer, ring1, ring2, sparks);
      this.scene.add(group);

      this.explosions.push({
        group,
        core,
        coreMat,
        outer,
        outerMat,
        ring1,
        ring2,
        sparks,
        pMat,
        vels,
        age: 0,
        maxAge: 2.1
      });

      this.shakeMag = Math.max(this.shakeMag, 0.52 * scaleMult);
      if (playSfx && this.sound && this.sound.playSpaceExplosion) {
        this.sound.playSpaceExplosion();
      }
    }

    _spawnPodiumFireworkBurst() {
      // Subtle, classy distant sky firework — ALWAYS far behind & high above the stadium arches!
      const side = Math.random() < 0.5 ? -1 : 1;
      const origin = new THREE.Vector3(
        this.podiumCenter.x + side * (10.0 + Math.random() * 11.5),
        this.podiumCenter.y + 9.5 + Math.random() * 5.5,
        this.podiumCenter.z - 17.0 - Math.random() * 10.0
      );
      const colA = Math.random() < 0.55 ? '#FFD166' : this.winner.color || '#38BDF8';
      const colB = Math.random() < 0.5 ? '#7DD3FC' : '#FDE68A';

      const group = new THREE.Group();
      group.position.copy(origin);

      const pCount = 58;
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
        const spd = 4.2 + Math.random() * 5.5;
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
      const pMat = new THREE.PointsMaterial({
        size: 0.22,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sparks = new THREE.Points(pGeo, pMat);
      group.add(sparks);
      this.scene.add(group);

      this.explosions.push({
        group,
        isFireworkOnly: true,
        sparks,
        pMat,
        vels,
        age: 0,
        maxAge: 2.0
      });
    }

    _onWinnerPedestalTouchdown() {
      if (this.p1LandedFired) return;
      this.p1LandedFired = true;
      this.dropAge = 0;
      this._triggerFlash(0.32, 0.36);

      // Ignite Golden #1 Spotlight Beam + Deploy Sculpted 3D Golden Crown!
      if (this.ped1) this.ped1.beamMat.opacity = this.ped1.targetBeamOp;
      if (this.crown3D) {
        this.crown3D.visible = true;
        this.crown3D.position.set(0, 9.2, 0);
      }
      if (this.winnerTag) this.winnerTag.rankSpan.textContent = '👑 #1 ';
      for (const wr of this.winnerRibbons) wr.ribbon.mesh.visible = false;
      this._spawnPodiumFireworkBurst();
    }

    _onRivalPedestalTouchdown() {
      if (this.p2LandedFired) return;
      this.p2LandedFired = true;
      if (this.ped2) this.ped2.beamMat.opacity = this.ped2.targetBeamOp;
      if (this.ped3) this.ped3.beamMat.opacity = this.ped3.targetBeamOp;
      if (this.rivalTag) this.rivalTag.rankSpan.textContent = '#2 ';
      for (const rr of this.rivalRibbons) rr.ribbon.mesh.visible = false;
    }

    _triggerFullPodiumFinale() {
      if (this.landedFired) return;
      this.landedFired = true;
      this.dropAge = 0;
      this._triggerFlash(0.38, 0.42);

      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);
      if (this.rivalShipPivot) {
        this.rivalShipPivot.position.copy(this.rivalLandPos);
        this.rivalShipPivot.rotation.set(0, 0.34, 0);
      }

      this.tunnelMat.opacity = 0;
      for (const wr of this.winnerRibbons) wr.ribbon.mesh.visible = false;
      for (const rr of this.rivalRibbons) rr.ribbon.mesh.visible = false;

      // Ignite all 12 towering perimeter stadium beams gently
      for (const p of this.stadiumPillars) p.mat.opacity = 0.16;

      this._spawnPodiumFireworkBurst();
      setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 380);

      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 160);
    }

    _getLiveBassEnergy() {
      if (!this.analyser || !this.freqData) return 0;
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += this.freqData[i];
      return sum / (10 * 255);
    }

    _updateShipTags(t) {
      if (!this.tagLayerEl || this.shipTags.length === 0) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      const showTags = t > 0.6;

      for (const tag of this.shipTags) {
        if (!showTags || !tag.pivot) {
          tag.el.style.opacity = '0';
          continue;
        }
        const isWinnerLanded = tag === this.winnerTag && this.p1LandedFired;
        const yOff = isWinnerLanded ? 2.55 : 1.55;
        const worldPos = tag.pivot.position.clone().add(new THREE.Vector3(0, yOff, 0));
        const proj = worldPos.project(this.camera);
        if (proj.z > 1 || proj.z < -1) {
          tag.el.style.opacity = '0';
          continue;
        }
        const sx = (proj.x * 0.5 + 0.5) * w;
        const sy = (-proj.y * 0.5 + 0.5) * h;
        tag.el.style.opacity = '1';
        tag.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
      }
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;

      if (this.audioClockActive && this.audioEl && !this.audioEl.paused && !this.audioEl.ended) {
        this.elapsed = this.audioEl.currentTime;
      } else {
        this.elapsed += dt;
        if (!this.audioClockActive && !this.musicEndedFired && this.elapsed >= 161.2) {
          this.musicEndedFired = true;
          if (this.onMusicEnded) this.onMusicEnded();
          return;
        }
      }

      const t = this.elapsed;
      const bass = this._getLiveBassEnergy();

      // Rotate planets, asteroids, portal ring & bass-reactive stadium rings
      for (const p of this.planets) p.obj.rotation.y += dt * p.spin;
      for (const a of this.asteroids) {
        if (!a.mesh.visible) continue;
        a.mesh.rotation.x += dt * a.rx;
        a.mesh.rotation.y += dt * a.ry;
        a.mesh.rotation.z += dt * a.rz;
      }
      if (this.portalGroup && this.portalGroup.visible) {
        this.portalGroup.rotation.y += dt * 0.42;
        this.portalRing.rotation.z -= dt * 1.45;
      }
      for (const hr of this.holoRings) {
        hr.mesh.rotation.z += dt * hr.speed * (1 + bass * 0.8);
        hr.mesh.material.opacity = Math.min(1, hr.baseOp * (0.82 + bass * 0.45));
      }
      for (const ps of this.podiumShips) {
        ps.mesh.position.y = ps.baseY + Math.sin(t * 2.2 + ps.phase) * 0.16;
        if (global.TBShips) global.TBShips.animateShip(ps.mesh, t);
      }

      const warpIntensity =
        t < 4.5
          ? smoothstep(2.4, 4.5, t) * 0.25
          : t < 14.55
            ? 0.48 + 0.52 * smoothstep(4.5, 5.4, t)
            : t < DROP1_SEC
              ? 0.12
              : t < BAR5_SEC
                ? 1.0
                : t < P1_LAND_SEC
                  ? (1 - smoothstep(BAR5_SEC, P1_LAND_SEC, t)) * 0.65
                  : 0;

      // Helper to compute Winner #1 progress u1 (reaches 1.0 at P1_LAND_SEC = 25.05s!)
      let u1 = 1.0;
      if (t < 4.5) {
        u1 = 0.055 * smoothstep(0, 4.5, t);
      } else if (t < 14.55) {
        u1 = 0.055 + 0.485 * ((t - 4.5) / 10.05);
      } else if (t < DROP1_SEC) {
        u1 = 0.54 + 0.022 * ((t - 14.55) / (DROP1_SEC - 14.55));
      } else if (t < BAR5_SEC) {
        // Breaks away decisively on Drop #1 -> crosses Holographic Finish Gate FIRST at ~21.4s!
        u1 = 0.562 + 0.348 * ((t - DROP1_SEC) / (BAR5_SEC - DROP1_SEC));
      } else if (t < P1_LAND_SEC) {
        const sp = (t - BAR5_SEC) / (P1_LAND_SEC - BAR5_SEC);
        u1 = 0.91 + 0.09 * (1 - Math.pow(1 - sp, 2.1));
      } else {
        u1 = 1.0;
      }

      // Helper to compute Rival #2 progress u2 (leads slightly early -> battles neck-and-neck -> trails after Drop #1 -> lands SECOND at P2_LAND_SEC = 28.05s!)
      let u2 = 1.0;
      if (t < 4.5) {
        u2 = 0.068 * smoothstep(0, 4.5, t); // Rival jumps ahead slightly on launch!
      } else if (t < 9.5) {
        u2 = 0.068 + 0.252 * ((t - 4.5) / 5.0); // Rival holds narrow lead into Canyon!
      } else if (t < 14.55) {
        u2 = 0.32 + 0.22 * ((t - 9.5) / 5.05); // Dead even wingtip-to-wingtip!
      } else if (t < DROP1_SEC) {
        u2 = 0.54 + 0.018 * ((t - 14.55) / (DROP1_SEC - 14.55));
      } else if (t < BAR5_SEC) {
        u2 = 0.558 + 0.282 * ((t - DROP1_SEC) / (BAR5_SEC - DROP1_SEC)); // Trails behind Winner on Cosmic Highway!
      } else if (t < P2_LAND_SEC) {
        const sp = (t - BAR5_SEC) / (P2_LAND_SEC - BAR5_SEC);
        u2 = 0.84 + 0.16 * (1 - Math.pow(1 - sp, 1.9)); // Crosses finish line & swoops in SECOND onto Silver #2!
      } else {
        u2 = 1.0;
      }

      // =====================================================================
      // ANIMATE WINNER #1 SHIP (Flies until 25.05s -> Docks FIRST on Golden #1!)
      // =====================================================================
      const shipPos = this.flightCurve.getPoint(Math.min(1, u1));
      if (t < P1_LAND_SEC) {
        const lookAhead = this.flightCurve.getPoint(Math.min(1, u1 + 0.02));
        const lookFar = this.flightCurve.getPoint(Math.min(1, u1 + 0.045));
        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        const dir1 = lookAhead.clone().sub(shipPos).normalize();
        const dir2 = lookFar.clone().sub(lookAhead).normalize();
        let rollAngle = Math.max(-0.95, Math.min(0.95, -(dir2.x - dir1.x) * 6.0));
        if (t > 6.3 && t < 7.7) {
          const rp = (t - 6.3) / 1.4;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        } else if (t > 17.4 && t < 20.3) {
          const rp = (t - 17.4) / 2.9;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 4;
        }

        if (t >= 23.6) {
          const ap = smoothstep(23.6, P1_LAND_SEC, t);
          this.winnerShipPivot.rotation.set(-0.24 * (1 - ap), (1 - ap) * Math.PI, rollAngle * (1 - ap));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * (1 + warpIntensity * 1.8));

        // Update Winner's Twin Volumetric Plasma Ribbons!
        this.winnerShipPivot.updateMatrixWorld();
        const wRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.winnerShipPivot.quaternion).normalize();
        const wOp = t < 1.2 ? smoothstep(0.2, 1.2, t) * 0.9 : t > 23.8 ? (1 - smoothstep(23.8, P1_LAND_SEC, t)) * 0.9 : 0.92;
        for (const wr of this.winnerRibbons) {
          const tip = new THREE.Vector3(wr.xOff, 0, -0.84).applyMatrix4(this.winnerShipPivot.matrixWorld);
          updateVolumetricRibbon(wr.ribbon, tip, wRight, wOp);
        }
      } else {
        // Winner #1 has LANDED FIRST on the Golden #1 Pedestal!
        if (!this.p1LandedFired) this._onWinnerPedestalTouchdown();
        const p1T = t - P1_LAND_SEC;
        this.winnerShipPivot.position.set(
          this.podiumLandPos.x,
          this.podiumLandPos.y + Math.sin(p1T * 2.4) * 0.16,
          this.podiumLandPos.z
        );
        this.winnerShipPivot.rotation.set(Math.sin(p1T * 1.2) * 0.05, Math.sin(p1T * 0.55) * 0.42, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        // Descend & spin the 3D Golden Championship Crown proudly above #1!
        if (this.crown3D) {
          const targetCrownY = 5.05 + Math.sin(p1T * 2.4) * 0.16;
          this.crown3D.position.y += (targetCrownY - this.crown3D.position.y) * Math.min(1, dt * 3.2);
          this.crown3D.rotation.y += dt * 1.1;
        }
      }
      this.shipLight.position.copy(this.winnerShipPivot.position).add(new THREE.Vector3(0, 0.7, 2.2));
      this.shipLight.intensity = 3.5 + bass * 3.2;

      // =====================================================================
      // ANIMATE RIVAL #2 SHIP (Battles all race -> Arrives SECOND at 28.05s!)
      // =====================================================================
      let rivalPos = this.rivalLandPos.clone();
      if (this.rivalShipPivot) {
        rivalPos = this.rivalCurve.getPoint(Math.min(1, u2));
        if (t < P2_LAND_SEC) {
          const rAhead = this.rivalCurve.getPoint(Math.min(1, u2 + 0.02));
          const rFar = this.rivalCurve.getPoint(Math.min(1, u2 + 0.045));
          this.rivalShipPivot.position.copy(rivalPos);
          this.rivalShipPivot.lookAt(rAhead);
          const rd1 = rAhead.clone().sub(rivalPos).normalize();
          const rd2 = rFar.clone().sub(rAhead).normalize();
          const rRoll = Math.max(-0.88, Math.min(0.88, -(rd2.x - rd1.x) * 5.2));
          if (t >= 26.6) {
            const ap = smoothstep(26.6, P2_LAND_SEC, t);
            this.rivalShipPivot.rotation.set(-0.2 * (1 - ap), (1 - ap) * Math.PI + ap * 0.34, rRoll * (1 - ap));
          } else {
            this.rivalShipPivot.rotateZ(rRoll);
          }
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t * (1 + warpIntensity * 1.5));

          // Update Rival's Twin Volumetric Plasma Ribbons!
          this.rivalShipPivot.updateMatrixWorld();
          const rRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.rivalShipPivot.quaternion).normalize();
          const rOp = t < 1.2 ? smoothstep(0.2, 1.2, t) * 0.85 : t > 26.8 ? (1 - smoothstep(26.8, P2_LAND_SEC, t)) * 0.85 : 0.86;
          for (const rr of this.rivalRibbons) {
            const tip = new THREE.Vector3(rr.xOff, 0, -0.78).applyMatrix4(this.rivalShipPivot.matrixWorld);
            updateVolumetricRibbon(rr.ribbon, tip, rRight, rOp);
          }
        } else {
          // Rival #2 has ARRIVED SECOND on the Silver #2 Pedestal!
          if (!this.p2LandedFired) this._onRivalPedestalTouchdown();
          const p2T = t - P2_LAND_SEC;
          this.rivalShipPivot.position.set(
            this.rivalLandPos.x,
            this.rivalLandPos.y + Math.sin(p2T * 2.2 + 1.1) * 0.14,
            this.rivalLandPos.z
          );
          this.rivalShipPivot.rotation.set(0, 0.34 + Math.sin(p2T * 0.6) * 0.15, 0);
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }
      }

      // =====================================================================
      // DUEL COMBAT EVENTS, PORTAL DROP #1, BOOST GATES & FINISH LINE GATE!
      // =====================================================================
      if (t < FINALE_SEC) {
        const tunnelOp =
          t > 4.4 && t < 8.7
            ? Math.sin(smoothstep(4.4, 8.7, t) * Math.PI) * 0.56
            : t > DROP1_SEC && t < BAR5_SEC
              ? Math.sin(smoothstep(DROP1_SEC, BAR5_SEC, t) * Math.PI) * 0.20
              : 0;
        this.tunnelMat.opacity = tunnelOp;
        this.tunnelMesh.position.copy(shipPos).add(new THREE.Vector3(0, 0, -24));
        this.tunnelMesh.rotation.z += dt * 1.5;
        this.tunnelTex.offset.y -= dt * (5.0 + warpIntensity * 7.5);

        // Duel Laser Blasts (Rival fires first volley, Winner counters!)
        this.beatExplosions.forEach((ev, idx) => {
          const lKey = `laser_${idx}`;
          if (!this.triggeredEvents.has(lKey) && t >= ev.sec - 0.16) {
            this.triggeredEvents.add(lKey);
            const shooterPos = ev.shooter === 'rival' && this.rivalShipPivot ? rivalPos : shipPos;
            const boltCol = ev.shooter === 'rival' && this.runnersUp[0] ? this.runnersUp[0].color : this.winner.color;
            this._spawnLaserBolt(shooterPos.clone().add(new THREE.Vector3(-0.65, 0, -1)), ev.pos, boltCol || '#38BDF8');
            this._spawnLaserBolt(shooterPos.clone().add(new THREE.Vector3(0.65, 0, -1)), ev.pos, '#FFFFFF');
          }
          const eKey = `exp_${idx}`;
          if (!this.triggeredEvents.has(eKey) && t >= ev.sec) {
            this.triggeredEvents.add(eKey);
            ev.mesh.visible = false;
            this._spawnExplosion(ev.pos, ev.cA, ev.cB, ev.scale, true, 175);
          }
        });

        // DROP #1 (15.35s) — COLOSSAL PORTAL ASTEROID SUPERNOVA & WINNER BREAKAWAY!
        if (!this.triggeredEvents.has('drop1_breakout') && t >= DROP1_SEC) {
          this.triggeredEvents.add('drop1_breakout');
          if (this.portalGroup) this.portalGroup.visible = false;
          this._triggerFlash(0.82, 0.52);
          this._spawnExplosion(this.portalPos, '#FFD166', '#38BDF8', 2.4, true, 340);
          this._spawnExplosion(this.portalPos.clone().add(new THREE.Vector3(3, 1.5, -2)), '#FFFFFF', '#A855F7', 1.5, false, 150);
        }

        // Mario Kart Boost Gates Flash!
        for (const gate of this.boostGates) {
          gate.mesh.rotation.z += dt * (gate.triggered ? 3.5 : 0.7);
          if (!gate.triggered && u1 >= gate.u) {
            gate.triggered = true;
            gate.mat.color.setHex(0xffffff);
            gate.mat.opacity = 1.0;
            this.shakeMag = Math.max(this.shakeMag, 0.25);
            this._spawnExplosion(gate.mesh.position, '#FFD166', '#38BDF8', 0.68, false, 70);
          }
          if (gate.triggered) {
            gate.mesh.scale.lerp(new THREE.Vector3(1.5, 1.5, 1.5), Math.min(1, dt * 6));
            gate.mat.opacity = Math.max(0.16, gate.mat.opacity - dt * 1.4);
          }
        }

        // Holographic Checkered Finish Gate Burst when Winner #1 crosses FIRST!
        if (!this.finishTriggered && u1 >= this.finishGateU) {
          this.finishTriggered = true;
          this.finishArchMat.color.set(this.winner.color || '#FFD166');
          this._triggerFlash(0.32, 0.35);
          this._spawnExplosion(this.finishGroup.position, '#FFD166', this.winner.color || '#38BDF8', 1.1, false, 120);
        }
      }

      // =====================================================================
      // 8-SHOT IMAX DUEL & STAGGERED PODIUM MULTI-CAMERA DIRECTOR!
      // =====================================================================
      if (t < FINALE_SEC) {
        const midShips = this.rivalShipPivot ? shipPos.clone().lerp(rivalPos, 0.42) : shipPos.clone();
        let shotId = 1;
        let camPosGoal, lookGoal, targetFov = 46;

        if (t < 4.5) {
          // SHOT 1: 1v1 Side-by-Side Face-Off Close-Up!
          shotId = 1;
          const p = t / 4.5;
          const ang = -0.52 + p * 0.94;
          camPosGoal = midShips.clone().add(new THREE.Vector3(Math.sin(ang) * 7.8, -0.3 + p * 1.2, -Math.cos(ang) * 7.2));
          lookGoal = midShips.clone().add(new THREE.Vector3(0, 0.2, -1.5));
          targetFov = 44 + p * 8;
        } else if (t < 8.5) {
          // SHOT 2: Star Wars Hyperspace Pursuit Framing BOTH Ships!
          shotId = 2;
          const p = (t - 4.5) / 4.0;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(3.4 - p * 6.0, 1.65 + Math.sin(p * Math.PI) * 0.9, 8.2));
          lookGoal = midShips.clone().add(new THREE.Vector3(0, 0.2, -16));
          targetFov = 54 + Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 38;
        } else if (t < 12.0) {
          // SHOT 3: Asteroid Canyon Laser Duel Wide Side-Cam!
          shotId = 3;
          const p = (t - 8.5) / 3.5;
          const sideX = Math.cos(p * Math.PI * 1.5) * 9.2;
          camPosGoal = midShips.clone().add(new THREE.Vector3(sideX, 2.8 - p * 1.2, 9.2));
          lookGoal = midShips.clone().add(new THREE.Vector3(0, 0.3, -12));
          targetFov = 72 - p * 8;
        } else if (t < 14.55) {
          // SHOT 4: Intense Nose-On Photo-Finish Action Cam (BOTH ships screaming at lens!)
          shotId = 4;
          const p = (t - 12.0) / 2.55;
          camPosGoal = midShips.clone().add(new THREE.Vector3(-2.6 + p * 5.2, 0.9 + p * 0.8, -10.8));
          lookGoal = midShips.clone().add(new THREE.Vector3(0, 0.2, 3.0));
          targetFov = 62 + bass * 8;
        } else if (t < DROP1_SEC) {
          // SHOT 5: 0.80s Bullet-Time Slow-Motion Duel in front of the Colossal Portal Asteroid!
          shotId = 5;
          const p = (t - 14.55) / (DROP1_SEC - 14.55);
          camPosGoal = midShips.clone().add(new THREE.Vector3(6.8 - p * 2.2, 1.6 - p * 0.4, 6.2 - p * 1.2));
          lookGoal = this.portalPos.clone().lerp(midShips, 0.42);
          targetFov = 48 - p * 6;
        } else if (t < BAR5_SEC) {
          // SHOT 6 (DROP #1!): Breakaway down Mario Kart Cosmic Highway -> Finish Line Gate!
          shotId = 6;
          const p = (t - DROP1_SEC) / (BAR5_SEC - DROP1_SEC);
          const sway = Math.sin(p * Math.PI * 3.0) * 4.5;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(sway, 2.2 + Math.cos(p * Math.PI * 2.0) * 1.0, 9.0));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, -18));
          targetFov = 86 + bass * 8;
        } else if (t < P1_LAND_SEC + 0.45) {
          // SHOT 7A (22.00s -> 25.50s): WINNER #1 SWOOPS IN & LANDS FIRST ON GOLDEN #1 PEDESTAL!
          shotId = 7;
          const p = smoothstep(BAR5_SEC, P1_LAND_SEC, t);
          const flyOverPos = shipPos.clone().add(new THREE.Vector3(9.5, 4.8, 10.5));
          const goldHeroCam = new THREE.Vector3(2.8, 4.4, this.podiumCenter.z + 11.8);
          camPosGoal = flyOverPos.lerp(goldHeroCam, p);
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.9, this.podiumCenter.z), p);
          targetFov = 62 - p * 18;
        } else {
          // SHOT 7B (25.50s -> 28.62s): CAMERA PANS LEFT TO WATCH RIVAL #2 ARRIVE SECOND ON SILVER #2!
          shotId = 8;
          const p = smoothstep(P1_LAND_SEC + 0.45, FINALE_SEC, t);
          const fromGoldCam = new THREE.Vector3(2.8, 4.4, this.podiumCenter.z + 11.8);
          const widePodiumCam = new THREE.Vector3(-3.6 * (1 - p), 4.9, this.podiumCenter.z + 15.8);
          camPosGoal = fromGoldCam.lerp(widePodiumCam, p);
          const trackRival = this.rivalShipPivot ? rivalPos.clone().lerp(new THREE.Vector3(-1.5, 2.4, this.podiumCenter.z), p) : new THREE.Vector3(0, 2.4, this.podiumCenter.z);
          lookGoal = trackRival;
          targetFov = 46;
        }

        if (shotId !== this._lastShot && shotId <= 7) {
          this._lastShot = shotId;
          this.camera.position.copy(camPosGoal);
          this.camera.fov = targetFov;
        } else {
          this._lastShot = shotId;
          this.camera.position.lerp(camPosGoal, Math.min(1, dt * 6.5));
          this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5.5);
        }
        this.camera.updateProjectionMatrix();

        if (this.shakeMag > 0.004) {
          this.camera.position.x += (Math.random() - 0.5) * this.shakeMag;
          this.camera.position.y += (Math.random() - 0.5) * this.shakeMag;
          this.shakeMag *= Math.pow(0.06, dt);
        }
        this.camera.lookAt(lookGoal);
      } else {
        // =====================================================================
        // SHOT 8 (28.62s+ — FULL PODIUM CELEBRATION & HEROIC 360° ORBIT!)
        // =====================================================================
        if (!this.p1LandedFired) this._onWinnerPedestalTouchdown();
        if (!this.p2LandedFired) this._onRivalPedestalTouchdown();
        if (!this.landedFired) this._triggerFullPodiumFinale();

        const postT = Math.max(0, t - FINALE_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        // Bonus DROP #2 (41.86s) — subtle golden floor pulse + 2 distant sky fireworks!
        if (!this.triggeredEvents.has('drop2_salvo') && t >= DROP2_SEC) {
          this.triggeredEvents.add('drop2_salvo');
          this._triggerFlash(0.20, 0.45);
          this.dropAge = 0;
          this._spawnPodiumFireworkBurst();
          setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 450);
        }

        if (this.dropAge < 2.0) {
          const dp = this.dropAge / 2.0;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.dropWave.scale.setScalar(1 + easeD * 16);
          this.dropWaveMat.opacity = (1 - dp) * 0.65;
        } else {
          this.dropWaveMat.opacity = 0;
        }

        // Subtle Rising Golden Star-Ember Curtain
        this.emberMat.opacity = Math.min(0.48, this.emberMat.opacity + dt * 0.6);
        const eAttr = this.emberPoints.geometry.attributes.position;
        for (let i = 0; i < this.emberData.length; i++) {
          const em = this.emberData[i];
          em.y += dt * em.spd * (1 + bass * 0.7);
          em.a += dt * em.swirl;
          if (em.y > 16) em.y = 0;
          eAttr.array[i * 3] = Math.cos(em.a) * em.r;
          eAttr.array[i * 3 + 1] = em.y;
          eAttr.array[i * 3 + 2] = Math.sin(em.a) * em.r;
        }
        eAttr.needsUpdate = true;

        // Bass-Reactive Sky-Beams & Pedestal Spotlights
        for (const p of this.stadiumPillars) p.mat.opacity = 0.14 + bass * 0.24;
        if (this.ped1) this.ped1.beamMat.opacity = this.ped1.targetBeamOp * (0.9 + bass * 0.9);
        if (this.ped2) this.ped2.beamMat.opacity = this.ped2.targetBeamOp * (0.9 + bass * 0.8);
        this.podKey.intensity = 3.2 + bass * 3.0;

        // Wide IMAX Heroic Podium Orbit Camera
        this.camera.fov += (45 + bass * 2.4 - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        const orbitAngle = Math.sin(postT * 0.40) * 0.68;
        const camR = 16.0;
        const goalX = this.podiumCenter.x + Math.sin(orbitAngle) * camR;
        const goalZ = this.podiumCenter.z + Math.cos(orbitAngle) * camR;
        const goalY = 4.9 + Math.sin(postT * 0.52) * 0.65;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 3.0));
        this.camera.lookAt(this.podiumCenter.x, 2.4, this.podiumCenter.z);

        // Calm distant sky fireworks every 3.4-4.8s (podium & ships stay 100% crisp!)
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 3.4 + Math.random() * 1.4;
          this._spawnPodiumFireworkBurst();
        }
      }

      // Update Live 3D-Projected Player Duel Nameplates!
      this._updateShipTags(t);

      // Update Live 3D Plasma Laser Bolts
      for (let i = this.laserBolts.length - 1; i >= 0; i--) {
        const lb = this.laserBolts[i];
        lb.age += dt;
        const p = lb.age / lb.dur;
        if (p >= 1) {
          this.scene.remove(lb.mesh);
          lb.mesh.geometry.dispose();
          lb.mat.dispose();
          this.laserBolts.splice(i, 1);
        } else {
          lb.mesh.position.lerpVectors(lb.start, lb.end, p);
        }
      }

      // Update 1,500 Lightspeed Hyperspace Star-Streaks
      const streakLen = 0.5 + warpIntensity * 30.0;
      const starAttr = this.starLines.geometry.attributes.position;
      const camZ = this.camera.position.z;
      for (let i = 0; i < this.starCount; i++) {
        const s = this.starData[i];
        s.z += dt * (4 + warpIntensity * 220) * s.speed;
        if (s.z > camZ + 28) s.z = camZ - 290 - Math.random() * 90;
        const idx = i * 6;
        starAttr.array[idx] = s.x;
        starAttr.array[idx + 1] = s.y;
        starAttr.array[idx + 2] = s.z;
        starAttr.array[idx + 3] = s.x;
        starAttr.array[idx + 4] = s.y;
        starAttr.array[idx + 5] = s.z - streakLen;
      }
      starAttr.needsUpdate = true;

      // Update 3D Space Explosions & Distant Sky Fireworks
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = ex.age / ex.maxAge;
        if (p >= 1) {
          this.scene.remove(ex.group);
          ex.group.traverse((ch) => {
            if (ch.geometry) ch.geometry.dispose();
            if (ch.material) ch.material.dispose();
          });
          this.explosions.splice(i, 1);
        } else {
          const easeOut = 1 - Math.pow(1 - p, 3);
          if (!ex.isFireworkOnly) {
            ex.core.scale.setScalar(1 + easeOut * 4.5);
            ex.coreMat.opacity = Math.max(0, 1 - p * 1.65);
            ex.outer.scale.setScalar(1 + easeOut * 6.2);
            ex.outerMat.opacity = Math.max(0, (1 - p) * 0.8);
            ex.ring1.scale.setScalar(1 + easeOut * 8.2);
            ex.ring2.scale.setScalar(1 + easeOut * 7.8);
            ex.ring1.material.opacity = (1 - p) * 0.9;
            ex.ring2.material.opacity = (1 - p) * 0.9;
          }

          const pAttr = ex.sparks.geometry.attributes.position;
          for (let k = 0; k < ex.vels.length; k++) {
            const v = ex.vels[k];
            if (ex.isFireworkOnly) v.y -= 1.8 * dt;
            pAttr.array[k * 3] += v.x * dt;
            pAttr.array[k * 3 + 1] += v.y * dt;
            pAttr.array[k * 3 + 2] += v.z * dt;
            v.multiplyScalar(Math.pow(ex.isFireworkOnly ? 0.42 : 0.25, dt));
          }
          pAttr.needsUpdate = true;
          ex.pMat.opacity = (ex.isFireworkOnly ? 0.72 : 1.0) * (1 - p);
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
