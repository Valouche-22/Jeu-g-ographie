// ============================================================================
// TERRA BREAKER 3D v9.0 — AAA Blender-Grade 3D Victory Cinema
// Exact beloved v8.3.1 8-Shot Star Wars x Mario Kart Choreography, supercharged
// with Next-Gen 3D Rendering:
//  - Real EffectComposer + UnrealBloomPass + Cinematic Chromatic/Vignette Pass
//  - ACESFilmicToneMapping + sRGB + HDRI PMREM Cosmic Reflections
//  - Blender-compatible glTF 2.0 (.glb) high-poly models via THREE.GLTFLoader:
//      * championship-trophy.glb (8,864 tris sculpted gold & sapphire trophy)
//      * asteroid-rock.glb       (1,330 tris cratered basalt + molten veins)
//      * portal-crystal.glb      (4,184 tris faceted sapphire portal monolith)
//  - True 3D Volumetric Triangle-Strip Plasma Wingtip Ribbons (HDR Bloom)
//  - Custom GLSL Fresnel Planet Atmospheres + Cloud Decks + Cassini Rings
//  - Custom GLSL Animated Scrolling Plasma Highway Floor Shader
//  - Exact 145 BPM sync to ./epic-outro.mp3 (Drop1=15.35, Bar5=22.00, Land=28.62)
// ============================================================================
(function (global) {
  'use strict';

  const DROP1_SEC = 15.35;   // Exact Xenogenesis Drop #1 (supernova breakout + Cosmic Highway!)
  const BAR5_SEC = 22.00;    // Exact Bar 5 phrase peak (Grand Stadium Fly-Over!)
  const LAND_SEC = 28.62;    // Exact Bar 9 anthem climax (Grand Podium Touchdown!)
  const DROP2_SEC = 41.86;   // Exact Drop #2 splice peak (Bonus distant sky fireworks!)

  function makePlanetTexture(style) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    if (style === 'sapphire') {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#071530');
      grad.addColorStop(0.18, '#173e9e');
      grad.addColorStop(0.36, '#38bdf8');
      grad.addColorStop(0.52, '#1e3a8a');
      grad.addColorStop(0.72, '#6366f1');
      grad.addColorStop(0.88, '#1e40af');
      grad.addColorStop(1, '#071228');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      // Swirling Jovian storm bands & Great Sapphire Vortex
      for (let i = 0; i < 64; i++) {
        const y = (i * 512) / 64;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(186,230,253,0.16)' : i % 3 === 1 ? 'rgba(8,14,34,0.22)' : 'rgba(99,102,241,0.14)';
        ctx.fillRect(0, y, 1024, 3 + (i % 5) * 2.2);
      }
      const storm = ctx.createRadialGradient(380, 220, 8, 380, 220, 68);
      storm.addColorStop(0, 'rgba(224,242,254,0.68)');
      storm.addColorStop(0.5, 'rgba(56,189,248,0.34)');
      storm.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = storm;
      ctx.beginPath();
      ctx.ellipse(380, 220, 74, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'molten') {
      ctx.fillStyle = '#140c14';
      ctx.fillRect(0, 0, 1024, 512);
      // Dark volcanic crust blotches
      for (let i = 0; i < 120; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(34,20,28,0.65)' : 'rgba(12,8,14,0.55)';
        ctx.beginPath();
        ctx.arc((i * 97) % 1024, (i * 53) % 512, 16 + (i % 34), 0, Math.PI * 2);
        ctx.fill();
      }
      // Glowing branching magma tectonic rifts
      for (let i = 0; i < 88; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,118,38,0.95)' : 'rgba(251,191,36,0.72)';
        ctx.lineWidth = 2 + (i % 4);
        ctx.beginPath();
        let x = (i * 89) % 1024;
        let y = (i * 59) % 512;
        ctx.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += ((k * 53 + i * 19) % 110) - 55;
          y += ((k * 37 + i * 23) % 80) - 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (style === 'emerald') {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#042624');
      grad.addColorStop(0.30, '#0d9488');
      grad.addColorStop(0.54, '#2dd4bf');
      grad.addColorStop(0.78, '#0f766e');
      grad.addColorStop(1, '#042624');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 52; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(204,251,241,0.14)' : 'rgba(6,40,38,0.18)';
        ctx.fillRect(0, (i * 512) / 52, 1024, 4 + (i % 4) * 2);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(0.45, '#38bdf8');
      grad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 64; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.beginPath();
        ctx.arc((i * 131) % 1024, (i * 73) % 512, 10 + (i % 24), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function makePlanetCloudTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 85; i++) {
      const x = (i * 79) % 512;
      const y = 24 + ((i * 43) % 208);
      const rx = 26 + (i % 54);
      const ry = 5 + (i % 12);
      const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
      g.addColorStop(0, 'rgba(240,249,255,0.24)');
      g.addColorStop(0.55, 'rgba(224,242,254,0.08)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.save();
      ctx.translate(x, y);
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

  function makeSaturnRingTexture(hexA = '#bae6fd', hexB = '#38bdf8') {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      // Realistic Cassini division gap around u = 0.62..0.68
      const cassini = u > 0.61 && u < 0.68 ? 0.08 : 1.0;
      const edgeFade = Math.sin(u * Math.PI);
      const bands = 0.55 + 0.45 * Math.sin(u * 68) * Math.cos(u * 23);
      const alpha = Math.max(0, Math.min(0.85, edgeFade * bands * cassini * 0.78));
      ctx.fillStyle = u < 0.5 ? hexA : hexB;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, 0, 1, 32);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeFresnelAtmosphere(radius, colorHex, intensity = 0.85) {
    const col = new THREE.Color(colorHex);
    return new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.12, 42, 32),
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: col },
          uIntensity: { value: intensity }
        },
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
          uniform vec3 uColor;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float rim = pow(clamp(0.76 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 2.5);
            gl_FragColor = vec4(uColor * 1.3, clamp(rim * uIntensity, 0.0, 0.92));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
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
    const geo = new THREE.IcosahedronGeometry(radius, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const n =
        0.74 +
        0.22 * Math.sin(vx * 2.8 + seed) * Math.cos(vy * 2.5 - seed) +
        0.16 * Math.cos(vz * 3.4 + seed * 1.7);
      pos.setXYZ(i, vx * n, vy * n, vz * n);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // True 3D Volumetric Triangle-Strip Plasma Ribbon (HDR Bloom-ready!)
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
      opacity: 0.92,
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
      const bright = frac * frac * 1.25;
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
      colAttr.array[vIdx + 3] = Math.min(1.2, col.r * bright + 0.16 * frac);
      colAttr.array[vIdx + 4] = Math.min(1.2, col.g * bright + 0.16 * frac);
      colAttr.array[vIdx + 5] = Math.min(1.2, col.b * bright + 0.16 * frac);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    ribbon.mat.opacity = opacityVal;
  }

  function buildGoldenCrown3D() {
    // Prefer our high-poly Blender-compatible championship-trophy.glb (8,864 tris!)
    const glbTrophy = global.TBAssets3D && global.TBAssets3D.cloneModel
      ? global.TBAssets3D.cloneModel('trophy')
      : null;
    if (glbTrophy) {
      glbTrophy.scale.setScalar(0.68);
      return glbTrophy;
    }

    // Seamless offline procedural fallback
    const g = new THREE.Group();
    const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
    const goldMat = new MatClass({
      color: 0xffd166,
      emissive: 0xb45309,
      emissiveIntensity: 0.42,
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08
    });
    const gemMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.11, 14, 42), goldMat);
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

    start({ summary = [], winnerIds = [], sound = null, onLanded = null, onMusicEnded = null }) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') {
        if (onLanded) onLanded();
        return;
      }

      if (global.TBAssets3D && global.TBAssets3D.preloadGLBModels) {
        global.TBAssets3D.preloadGLBModels();
      }

      this.running = true;
      this.sound = sound;
      this.onLanded = onLanded;
      this.onMusicEnded = onMusicEnded;
      this.musicEndedFired = false;
      this.landedFired = false;
      this.elapsed = 0;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.shakeMag = 0;
      this.explosions = [];
      this.laserBolts = [];
      this.boostGates = [];
      this.asteroids = [];
      this.planets = [];
      this.planetClouds = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.stadiumPillars = [];
      this.highwayUniforms = null;
      this.triggeredEvents = new Set();
      this._lastShot = -1;
      this._nextFireworkAt = 0;
      this._flashEl = document.getElementById('victory-flash');

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030612, 0.0018);

      this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 840);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x030612, 1);
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.15;
      }
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // HDRI Cosmic Studio Reflections (makes PBR ships, gold trophy & podium gleam!)
      this.envWrap =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'space')
          : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;

      // Real Three.js EffectComposer + UnrealBloomPass + Cinema Grade Pass!
      this.composerWrap =
        global.TBAssets3D && global.TBAssets3D.createCinemaComposer
          ? global.TBAssets3D.createCinemaComposer(this.renderer, this.scene, this.camera, {
              strength: 0.62,
              radius: 0.52,
              threshold: 0.62,
              aberration: 0.0006,
              vignette: 0.24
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
      this._buildNebulaClouds();
      this._buildHyperspaceStars();
      this._buildHyperspaceTunnel();
      this._buildFlightPaths();
      this._buildPlanets();
      this._buildAsteroidsAndPortal();
      this._buildCosmicHighwayAndGates();
      this._buildShips();
      this._buildPodiumArena();
      this._startEpicOutroAudio();

      this._lastTime = performance.now();
      this._tick();
    }

    _triggerFlash(opacity = 0.88, durSec = 0.62) {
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
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, LAND_SEC - 0.05);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.88, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = LAND_SEC;
      this._triggerPodiumTouchdown();
      if (this.crown3D) this.crown3D.position.set(0, 4.75, 0);
      if (this.camera && this.podiumCenter) {
        this.camera.position.set(this.podiumCenter.x, 4.8, this.podiumCenter.z + 16.0);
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
      this.scene.add(new THREE.AmbientLight(0x8cb2f0, 0.85));

      const sun = new THREE.DirectionalLight(0xfff4d6, 2.45);
      sun.position.set(34, 42, 26);
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x38bdf8, 1.85);
      rim.position.set(-36, 14, -30);
      this.scene.add(rim);

      this.shipLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 4.2, 38);
      this.scene.add(this.shipLight);

      this.podKey = new THREE.PointLight(0xffd166, 3.8, 58);
      this.podKey.position.set(0, 15, -554);
      this.podFill = new THREE.PointLight(0x38bdf8, 2.8, 54);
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
        [-58, 26, -70, 140, 0],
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
      this.podiumLandPos = new THREE.Vector3(0, 2.9, -560);

      // Exact v8.3.1 560-unit Grand Space Opera Course
      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, 2.2, 0),            // u ~ 0.00 (Launch)
          new THREE.Vector3(0, 2.2, -32),          // u ~ 0.06
          new THREE.Vector3(-7.0, 4.0, -110),      // u ~ 0.19 (Hyperspace)
          new THREE.Vector3(10.5, -1.5, -195),     // u ~ 0.34 (Canyon & Laser Battle)
          new THREE.Vector3(-8.5, 4.5, -268),      // u ~ 0.47 (Snare Gauntlet)
          new THREE.Vector3(0, 2.5, -318),         // u ~ 0.56 (DROP #1 PORTAL CRYSTAL!)
          new THREE.Vector3(11.0, 6.2, -382),      // u ~ 0.68 (Cosmic Highway Sweep Right!)
          new THREE.Vector3(-11.0, 1.8, -446),     // u ~ 0.79 (Cosmic Highway Sweep Left!)
          new THREE.Vector3(8.5, 8.2, -506),       // u ~ 0.89 (Grand Stadium Fly-Over!)
          new THREE.Vector3(0, 6.4, -540),         // u ~ 0.96 (Final Descent)
          this.podiumLandPos.clone()               // u = 1.00 (Golden #1 Pedestal!)
        ],
        false,
        'catmullrom',
        0.5
      );

      this.rivalCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.4, 1.4, -3),
          new THREE.Vector3(-3.8, 1.8, -38),
          new THREE.Vector3(-1.8, 2.8, -115),
          new THREE.Vector3(4.5, 0.2, -200),
          new THREE.Vector3(-13.0, 2.2, -275),
          new THREE.Vector3(-5.0, 1.6, -325),
          new THREE.Vector3(6.0, 4.5, -390),
          new THREE.Vector3(-14.5, 1.0, -455),
          new THREE.Vector3(-8.2, 4.4, -522),
          new THREE.Vector3(-4.8, 2.25, -561.5)
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPlanets() {
      const cloudTex = makePlanetCloudTexture();

      // 1. Massive Saturn-Ringed Sapphire Gas Giant + Fresnel Atmosphere + Cloud Deck + Cassini Rings!
      const p1Group = new THREE.Group();
      const p1Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(22, 56, 40),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.52, metalness: 0.14 })
      );
      const p1Cloud = new THREE.Mesh(
        new THREE.SphereGeometry(22.35, 48, 32),
        new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.52, depthWrite: false })
      );
      const p1Atmo = makeFresnelAtmosphere(22, '#38BDF8', 0.95);
      const ringGeo1 = new THREE.RingGeometry(27, 47, 96, 1);
      // Map radial UVs cleanly for Cassini ring texture
      const rPos1 = ringGeo1.attributes.position;
      const rUv1 = ringGeo1.attributes.uv;
      for (let i = 0; i < rPos1.count; i++) {
        const rad = Math.hypot(rPos1.getX(i), rPos1.getY(i));
        rUv1.setXY(i, (rad - 27) / 20, 0.5);
      }
      const ring1 = new THREE.Mesh(
        ringGeo1,
        new THREE.MeshBasicMaterial({
          map: makeSaturnRingTexture('#e0f2fe', '#38bdf8'),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
          depthWrite: false
        })
      );
      ring1.rotation.x = Math.PI * 0.42;
      ring1.rotation.y = 0.26;
      p1Group.add(p1Mesh, p1Cloud, p1Atmo, ring1);
      p1Group.position.set(40, 8, -162);
      this.scene.add(p1Group);
      this.planets.push({ obj: p1Mesh, spin: 0.12 });
      this.planetClouds.push({ obj: p1Cloud, spin: 0.19 });

      // 2. Molten Volcanic Exoplanet + Fiery Fresnel Atmosphere!
      const p2Group = new THREE.Group();
      const moltenTex = makePlanetTexture('molten');
      const p2 = new THREE.Mesh(
        new THREE.SphereGeometry(15, 48, 36),
        new THREE.MeshStandardMaterial({
          map: moltenTex,
          emissiveMap: moltenTex,
          emissive: 0xff6b2b,
          emissiveIntensity: 1.05,
          roughness: 0.72,
          metalness: 0.16
        })
      );
      p2Group.add(p2, makeFresnelAtmosphere(15, '#FF6B2B', 0.88));
      p2Group.position.set(-38, -6, -244);
      this.scene.add(p2Group);
      this.planets.push({ obj: p2, spin: -0.18 });

      // 3. Aurora Ice Moon + Frost Fresnel Atmosphere!
      const p3Group = new THREE.Group();
      const p3 = new THREE.Mesh(
        new THREE.SphereGeometry(10.5, 40, 30),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('ice'), roughness: 0.34, metalness: 0.26 })
      );
      p3Group.add(p3, makeFresnelAtmosphere(10.5, '#BAE6FD', 0.9));
      p3Group.position.set(34, 15, -365);
      this.scene.add(p3Group);
      this.planets.push({ obj: p3, spin: 0.24 });

      // 4. Emerald Ringed Planet + Cloud Deck + Fresnel Atmosphere!
      const p4Group = new THREE.Group();
      const p4Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(16, 48, 36),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('emerald'), roughness: 0.46, metalness: 0.18 })
      );
      const p4Cloud = new THREE.Mesh(
        new THREE.SphereGeometry(16.28, 40, 28),
        new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.42, depthWrite: false })
      );
      const ringGeo4 = new THREE.RingGeometry(21, 33, 84, 1);
      const rPos4 = ringGeo4.attributes.position;
      const rUv4 = ringGeo4.attributes.uv;
      for (let i = 0; i < rPos4.count; i++) {
        const rad = Math.hypot(rPos4.getX(i), rPos4.getY(i));
        rUv4.setXY(i, (rad - 21) / 12, 0.5);
      }
      const ring4 = new THREE.Mesh(
        ringGeo4,
        new THREE.MeshBasicMaterial({
          map: makeSaturnRingTexture('#ccfbf1', '#2dd4bf'),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          depthWrite: false
        })
      );
      ring4.rotation.x = Math.PI * 0.46;
      ring4.rotation.z = -0.3;
      p4Group.add(p4Mesh, p4Cloud, makeFresnelAtmosphere(16, '#2DD4BF', 0.9), ring4);
      p4Group.position.set(-44, 12, -445);
      this.scene.add(p4Group);
      this.planets.push({ obj: p4Mesh, spin: -0.14 });
      this.planetClouds.push({ obj: p4Cloud, spin: -0.22 });

      // 5. Giant Championship Binary Horizon Sun behind the Orbital Stadium
      const sunCore = new THREE.Mesh(
        new THREE.SphereGeometry(38, 36, 28),
        new THREE.MeshBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.6 })
      );
      sunCore.position.set(0, 18, -675);
      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(40, 74, 72),
        new THREE.MeshBasicMaterial({
          color: 0xffd166,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending
        })
      );
      sunHalo.position.set(0, 18, -672);
      this.scene.add(sunCore, sunHalo);
    }

    _makeStudioAsteroid(radius, seed, fallbackMat) {
      const glbRock = global.TBAssets3D && global.TBAssets3D.cloneModel
        ? global.TBAssets3D.cloneModel('asteroid')
        : null;
      if (glbRock) {
        glbRock.scale.set(
          radius * (0.86 + ((seed * 13) % 10) * 0.03),
          radius * (0.82 + ((seed * 7) % 10) * 0.035),
          radius * (0.88 + ((seed * 17) % 10) * 0.028)
        );
        return glbRock;
      }
      return new THREE.Mesh(makeAsteroidGeometry(radius, seed), fallbackMat);
    }

    _buildAsteroidsAndPortal() {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x546380, roughness: 0.82, metalness: 0.26, flatShading: true });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x2d374c, roughness: 0.88, metalness: 0.30, flatShading: true });

      // 5 Beat-Synced Laser Target Asteroids (using high-poly cratered asteroid-rock.glb!)
      this.beatExplosions = [
        { sec: 9.30, u: 0.30, off: new THREE.Vector3(4.8, 1.5, -5), cA: '#FFB800', cB: '#FF462A', scale: 1.35 },
        { sec: 10.90, u: 0.38, off: new THREE.Vector3(-5.0, 1.8, -5), cA: '#38BDF8', cB: '#818CF8', scale: 1.4 },
        { sec: 12.40, u: 0.44, off: new THREE.Vector3(4.8, 0.8, -4), cA: '#F59E0B', cB: '#FEF08A', scale: 1.3 },
        { sec: 13.20, u: 0.48, off: new THREE.Vector3(-4.6, -0.5, -4), cA: '#2DD4BF', cB: '#38BDF8', scale: 1.35 },
        { sec: 14.00, u: 0.52, off: new THREE.Vector3(4.0, 2.2, -4), cA: '#FF6B2B', cB: '#FFD166', scale: 1.45 }
      ].map((cfg, i) => {
        const pt = this.flightCurve.getPoint(cfg.u).add(cfg.off);
        const mesh = this._makeStudioAsteroid(2.6, i * 13 + 5, rockMat);
        mesh.position.copy(pt);
        this.scene.add(mesh);
        this.asteroids.push({ mesh, rx: 0.55, ry: 0.75, rz: 0.4 });
        return { ...cfg, pos: pt, mesh };
      });

      // COLOSSAL CRYSTAL PORTAL MONOLITH right on flight line at u=0.568 (using portal-crystal.glb!)
      const portalPos = this.flightCurve.getPoint(0.568);
      this.portalPos = portalPos;
      this.portalGroup = new THREE.Group();
      this.portalGroup.position.copy(portalPos);

      const glbPortal = global.TBAssets3D && global.TBAssets3D.cloneModel
        ? global.TBAssets3D.cloneModel('portal')
        : null;
      if (glbPortal) {
        glbPortal.scale.setScalar(2.45);
        this.portalGroup.add(glbPortal);
      } else {
        const crystalMat = new THREE.MeshStandardMaterial({
          color: 0x1e3a8a,
          emissive: 0x38bdf8,
          emissiveIntensity: 0.85,
          metalness: 0.88,
          roughness: 0.14,
          flatShading: true
        });
        this.portalGroup.add(new THREE.Mesh(makeAsteroidGeometry(5.2, 99), crystalMat));
      }

      const portalRing = new THREE.Mesh(
        new THREE.TorusGeometry(8.8, 0.24, 14, 72),
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
      );
      this.portalGroup.add(portalRing);
      this.scene.add(this.portalGroup);
      this.portalRing = portalRing;

      // 54 High-Poly Cratered Field Asteroids flanking the canyon corridor
      for (let i = 0; i < 54; i++) {
        const u = 0.12 + (i / 54) * 0.76;
        const base = this.flightCurve.getPoint(u);
        const side = i % 2 === 0 ? 1 : -1;
        const spreadX = side * (7.2 + ((i * 19) % 20));
        const spreadY = ((i * 23) % 22) - 11;
        const rad = 0.85 + ((i * 7) % 10) * 0.26;
        const mesh = this._makeStudioAsteroid(rad, i * 6.1, i % 2 === 0 ? rockMat : darkMat);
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

    _buildCosmicHighwayAndGates() {
      // MARIO KART RAINBOW-SAPPHIRE COSMIC ENERGY HIGHWAY (u = 0.575 -> 0.875)
      const leftPts = [];
      const rightPts = [];
      const segs = 56;
      const roadPos = new Float32Array((segs + 1) * 2 * 3);
      const roadUv = new Float32Array((segs + 1) * 2 * 2);
      const roadIdx = [];

      for (let i = 0; i <= segs; i++) {
        const frac = i / segs;
        const u = 0.575 + frac * 0.30;
        const pt = this.flightCurve.getPoint(u);
        const tan = this.flightCurve.getTangent(u);
        const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
        const lp = pt.clone().addScaledVector(right, -5.8).add(new THREE.Vector3(0, -1.6, 0));
        const rp = pt.clone().addScaledVector(right, 5.8).add(new THREE.Vector3(0, -1.6, 0));
        leftPts.push(lp);
        rightPts.push(rp);

        const vOff = i * 6;
        roadPos[vOff] = lp.x;
        roadPos[vOff + 1] = lp.y;
        roadPos[vOff + 2] = lp.z;
        roadPos[vOff + 3] = rp.x;
        roadPos[vOff + 4] = rp.y;
        roadPos[vOff + 5] = rp.z;

        const uOff = i * 4;
        roadUv[uOff] = 0;
        roadUv[uOff + 1] = frac * 14.0;
        roadUv[uOff + 2] = 1;
        roadUv[uOff + 3] = frac * 14.0;

        if (i < segs) {
          const a = i * 2;
          roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }

      // Custom GLSL Animated Scrolling Plasma Energy Road Surface!
      const roadGeo = new THREE.BufferGeometry();
      roadGeo.setAttribute('position', new THREE.BufferAttribute(roadPos, 3));
      roadGeo.setAttribute('uv', new THREE.BufferAttribute(roadUv, 2));
      roadGeo.setIndex(roadIdx);
      this.highwayUniforms = { uTime: { value: 0 } };
      const roadMat = new THREE.ShaderMaterial({
        uniforms: this.highwayUniforms,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          varying vec2 vUv;
          void main() {
            float edge = abs(vUv.x - 0.5) * 2.0;
            float border = smoothstep(0.78, 0.98, edge);
            // Scrolling glowing Mario-Kart speed chevrons!
            float chev = sin((vUv.y - edge * 0.85 - uTime * 3.8) * 6.2831);
            float chevLine = smoothstep(0.68, 0.96, chev) * (1.0 - edge * 0.45);
            float centerGrid = smoothstep(0.94, 1.0, sin(vUv.x * 31.4159));

            vec3 cyan = vec3(0.22, 0.74, 0.98);
            vec3 gold = vec3(1.0, 0.82, 0.40);
            vec3 col = mix(cyan, gold, border * 0.7 + chevLine * 0.35);
            float alpha = (0.10 + border * 0.36 + chevLine * 0.34 + centerGrid * 0.14) * smoothstep(0.0, 0.12, vUv.y / 14.0);
            gl_FragColor = vec4(col * 1.15, clamp(alpha, 0.0, 0.68));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.scene.add(new THREE.Mesh(roadGeo, roadMat));

      const railMatL = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      });
      const railMatR = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending
      });
      this.scene.add(
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 54, 0.24, 8, false), railMatL),
        new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 54, 0.24, 8, false), railMatR)
      );

      // 6 Giant Luminous Hexagonal Speed Boost Gates along the Cosmic Highway!
      const gateUs = [0.60, 0.65, 0.70, 0.75, 0.80, 0.85];
      gateUs.forEach((u, idx) => {
        const pos = this.flightCurve.getPoint(u);
        const tan = this.flightCurve.getTangent(u);
        const col = idx % 2 === 0 ? 0x38bdf8 : 0xffd166;
        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.78,
          blending: THREE.AdditiveBlending
        });
        const gate = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.26, 12, 6), mat);
        gate.position.copy(pos);
        gate.lookAt(pos.clone().add(tan));
        this.scene.add(gate);
        this.boostGates.push({ mesh: gate, mat, u, triggered: false, baseColor: col });
      });
    }

    _buildShips() {
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.56)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      // True 3D Volumetric Triangle-Strip Plasma Wingtip Ribbons!
      this.winnerRibbons = [-0.52, 0.52].map((xOff, idx) => {
        const col = idx === 0 ? this.winner.color || '#38BDF8' : '#FEF08A';
        const ribbon = createVolumetricRibbon(48, 0.44, col);
        this.scene.add(ribbon.mesh);
        return { xOff, ribbon };
      });

      this.rivalShipPivot = null;
      if (this.runnersUp.length >= 1 && global.TBShips) {
        const r2 = this.runnersUp[0];
        this.rivalShipPivot = new THREE.Group();
        this.rivalShip = global.TBShips.buildShipMesh(r2.avatar || 'valkyrie', r2.color || '#F43F8E', 1.26);
        this.rivalShipPivot.add(this.rivalShip);
        this.scene.add(this.rivalShipPivot);
      }
    }

    _buildPodiumArena() {
      const arena = new THREE.Group();
      arena.position.copy(this.podiumCenter);

      const pbrTex = global.TBAssets3D && global.TBAssets3D.getShipPBRTextures
        ? global.TBAssets3D.getShipPBRTextures()
        : null;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      // Colossal Futuristic PBR Metallic Orbital Championship Floor Deck
      const deckMat = new MatClass({
        color: 0x0b1328,
        metalness: 0.90,
        roughness: 0.22,
        clearcoat: 0.72,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.45
      });
      if (pbrTex) {
        deckMat.normalMap = pbrTex.hullNormalMap;
        deckMat.normalScale = new THREE.Vector2(0.32, 0.32);
      }
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(16.5, 18.2, 0.85, 24), deckMat);
      deck.position.y = -0.45;
      arena.add(deck);

      // 3 Giant Tilted Holographic Orbital Stadium Sky-Arches soaring overhead!
      for (let i = 0; i < 3; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(19.5 + i * 2.4, 0.18, 12, 84, Math.PI),
          new THREE.MeshBasicMaterial({
            color: i === 1 ? 0xffd166 : 0x38bdf8,
            transparent: true,
            opacity: 0.48,
            blending: THREE.AdditiveBlending
          })
        );
        arch.rotation.y = (i - 1) * 0.48;
        arch.position.y = 0.2;
        arena.add(arch);
      }

      // Glowing bass-reactive rotating stadium rings
      const ringConfigs = [
        { r1: 10.2, r2: 10.55, col: 0x38bdf8, op: 0.76, y: 0.03, speed: 0.36 },
        { r1: 13.6, r2: 13.9, col: 0xffd166, op: 0.66, y: 0.05, speed: -0.28 },
        { r1: 6.8, r2: 7.0, col: 0xe0f2fe, op: 0.56, y: 0.04, speed: 0.54 }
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

      // 12 Towering Volumetric Perimeter Sky-Beams (ignite gently on Landing!)
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
        const px = Math.cos(a) * 15.2;
        const pz = Math.sin(a) * 15.2;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffd166 : 0x38bdf8,
          transparent: true,
          opacity: 0.05,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.92, 26, 12, 1, true), mat);
        pillar.position.set(px, 13, pz);
        arena.add(pillar);
        this.stadiumPillars.push({ mesh: pillar, mat });
      }

      // 3 Stepped PBR Metallic Championship Pedestals + Floating Holographic #1 / #2 / #3 Rank Badges!
      const pedBodyMat = new MatClass({
        color: 0x131d36,
        metalness: 0.92,
        roughness: 0.18,
        clearcoat: 0.68,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.5
      });
      if (pbrTex) {
        pedBodyMat.normalMap = pbrTex.carbonNormalMap;
        pedBodyMat.normalScale = new THREE.Vector2(0.26, 0.26);
      }

      const makePedestal = (x, z, h, rimHex, beamOp, rankLabel, rankCss) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);

        const body = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.38, h, 8), pedBodyMat);
        body.position.y = h * 0.5;

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(2.12, 2.12, 0.16, 8),
          new MatClass({
            color: rimHex,
            emissive: rimHex,
            emissiveIntensity: 0.55,
            metalness: 0.96,
            roughness: 0.12,
            clearcoat: 0.9,
            envMapIntensity: 1.65
          })
        );
        topCap.position.y = h + 0.08;

        const holoHalo = new THREE.Mesh(
          new THREE.RingGeometry(2.22, 2.46, 48),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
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
          opacity: beamOp,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 16, 24, 1, true), beamMat);
        beam.position.y = h + 7.8;
        this.stadiumPillars.push({ mesh: beam, mat: beamMat, isPedestalBeam: true, baseOp: beamOp });

        g.add(body, topCap, holoHalo, badge, beam);
        arena.add(g);
        return h;
      };

      // #1 Center Gold Pedestal
      makePedestal(0, 0, 2.0, 0xffd166, 0.18, '#1', '#FFD166');

      // #2 Left Silver Pedestal
      if (this.runnersUp.length >= 1) {
        makePedestal(-4.8, -1.5, 1.35, 0x93c5fd, 0.10, '#2', '#93C5FD');
      }

      // #3 Right Bronze Pedestal
      if (this.runnersUp.length >= 2) {
        const h3 = makePedestal(4.8, -1.5, 0.95, 0xf59e0b, 0.09, '#3', '#F59E0B');
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F59E0B', 1.18);
          s3.position.set(4.8, h3 + 0.92, -1.5);
          s3.rotation.y = -0.32;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: h3 + 0.92, phase: 2.4 });
        }
      }

      // Sculpted High-Poly 3D Golden Championship Trophy & Crown (.glb loaded via GLTFLoader!)
      this.crown3D = buildGoldenCrown3D();
      this.crown3D.position.set(0, 8.8, 0);
      this.crown3D.visible = false;
      arena.add(this.crown3D);

      // Subtle Rising Golden Star-Ember Confetti Curtain
      const embCount = 220;
      const embPos = new Float32Array(embCount * 3);
      const embCol = new Float32Array(embCount * 3);
      this.emberData = [];
      const cGold = new THREE.Color(0xffd166);
      const cSky = new THREE.Color(0x38bdf8);
      const cW = new THREE.Color(0xffffff);
      for (let i = 0; i < embCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 2.2 + Math.random() * 13.5;
        const y = Math.random() * 16;
        embPos[i * 3] = Math.cos(a) * r;
        embPos[i * 3 + 1] = y;
        embPos[i * 3 + 2] = Math.sin(a) * r;
        this.emberData.push({ a, r, y, spd: 1.4 + Math.random() * 2.4, swirl: (Math.random() - 0.5) * 0.48 });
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

      // Golden Stadium Floor Shockwave Ring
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
      // Dedicated subtle, classy distant sky firework — ALWAYS far behind & high above the stadium!
      const side = Math.random() < 0.5 ? -1 : 1;
      const origin = new THREE.Vector3(
        this.podiumCenter.x + side * (9.5 + Math.random() * 11.5),
        this.podiumCenter.y + 9.2 + Math.random() * 5.5,
        this.podiumCenter.z - 16.5 - Math.random() * 10.0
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
        opacity: 0.70,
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

    _triggerPodiumTouchdown() {
      if (this.landedFired) return;
      this.landedFired = true;
      this.dropAge = 0;

      // Soft tasteful arrival shimmer (never blinding!)
      this._triggerFlash(0.40, 0.42);

      // Snap Winner & Rival ships cleanly onto their illuminated Podium pedestals
      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);
      if (this.rivalShipPivot) {
        this.rivalShipPivot.position.set(this.podiumCenter.x - 4.8, 2.25, this.podiumCenter.z - 1.5);
        this.rivalShipPivot.rotation.set(0, 0.34, 0);
      }

      if (this.crown3D) {
        this.crown3D.visible = true;
        this.crown3D.position.set(0, 8.8, 0);
      }

      this.tunnelMat.opacity = 0;
      for (const wr of this.winnerRibbons) wr.ribbon.mesh.visible = false;

      // Ignite all 12 towering volumetric sky-beams gently
      for (const p of this.stadiumPillars) {
        if (!p.isPedestalBeam) p.mat.opacity = 0.16;
      }

      // Two classy high-sky background fireworks behind the stadium (podium stays 100% clear!)
      this._spawnPodiumFireworkBurst();
      setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 350);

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

      if (this.highwayUniforms) this.highwayUniforms.uTime.value = t;

      // Rotate planets, clouds, asteroids, portal ring & bass-reactive stadium rings
      for (const p of this.planets) p.obj.rotation.y += dt * p.spin;
      for (const pc of this.planetClouds) pc.obj.rotation.y += dt * pc.spin;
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
        hr.mesh.rotation.z += dt * hr.speed * (1 + bass * 0.85);
        hr.mesh.material.opacity = Math.min(1, hr.baseOp * (0.85 + bass * 0.55));
      }
      for (const ps of this.podiumShips) {
        ps.mesh.position.y = ps.baseY + Math.sin(t * 2.2 + ps.phase) * 0.16;
        if (global.TBShips) global.TBShips.animateShip(ps.mesh, t);
      }

      // Compute dynamic lightspeed warp intensity across all 8 shots
      const warpIntensity =
        t < 4.5
          ? smoothstep(2.4, 4.5, t) * 0.25
          : t < 14.55
            ? 0.45 + 0.55 * smoothstep(4.5, 5.4, t)
            : t < DROP1_SEC
              ? 0.12
              : t < BAR5_SEC
                ? 1.0
                : t < LAND_SEC
                  ? (1 - smoothstep(BAR5_SEC, LAND_SEC, t)) * 0.65
                  : 0;

      // Dynamic HDR UnrealBloom & Warp Chromatic Aberration!
      if (this.composerWrap) {
        if (t < LAND_SEC) {
          this.composerWrap.bloomPass.strength = 0.58 + warpIntensity * 0.24 + bass * 0.12;
          this.composerWrap.bloomPass.threshold = 0.58;
          this.composerWrap.cinemaPass.uniforms.uAberration.value = 0.0005 + warpIntensity * 0.0022;
        } else {
          // Crisp Blender/Unreal showcase bloom on podium (never washes out ships!)
          this.composerWrap.bloomPass.strength = 0.44 + bass * 0.10;
          this.composerWrap.bloomPass.threshold = 0.68;
          this.composerWrap.cinemaPass.uniforms.uAberration.value = 0.0004;
        }
      }

      if (t < LAND_SEC) {
        // Exact v8.3.1 piecewise musical spline mapping (0 -> 28.62s)
        let u = 0;
        if (t < 4.5) {
          u = 0.06 * smoothstep(0, 4.5, t);
        } else if (t < 14.55) {
          u = 0.06 + 0.48 * ((t - 4.5) / 10.05);
        } else if (t < DROP1_SEC) {
          u = 0.54 + 0.022 * ((t - 14.55) / (DROP1_SEC - 14.55));
        } else if (t < BAR5_SEC) {
          u = 0.562 + 0.303 * ((t - DROP1_SEC) / (BAR5_SEC - DROP1_SEC));
        } else {
          const sp = (t - BAR5_SEC) / (LAND_SEC - BAR5_SEC);
          const easeSp = 1 - Math.pow(1 - sp, 1.85);
          u = 0.865 + 0.135 * easeSp;
        }

        const shipPos = this.flightCurve.getPoint(Math.min(1, u));
        const lookAhead = this.flightCurve.getPoint(Math.min(1, u + 0.02));
        const lookFar = this.flightCurve.getPoint(Math.min(1, u + 0.045));

        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        const dir1 = lookAhead.clone().sub(shipPos).normalize();
        const dir2 = lookFar.clone().sub(lookAhead).normalize();
        const turnX = dir2.x - dir1.x;
        let rollAngle = Math.max(-0.95, Math.min(0.95, -turnX * 6.0));

        if (t > 6.1 && t < 7.55) {
          const rp = (t - 6.1) / 1.45;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        } else if (t > 17.5 && t < 20.4) {
          const rp = (t - 17.5) / 2.9;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 4;
        }

        if (t >= 26.8) {
          const ap = smoothstep(26.8, LAND_SEC, t);
          this.winnerShipPivot.rotation.set(-0.24 * (1 - ap), (1 - ap) * Math.PI, rollAngle * (1 - ap));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }

        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * (1 + warpIntensity * 1.8));
        this.shipLight.position.copy(shipPos).add(new THREE.Vector3(0, 0.7, 2.2));
        this.shipLight.intensity = 3.5 + bass * 3.5;

        // Rival #2 Racing Ship
        if (this.rivalShipPivot) {
          const uRival = Math.min(1, u * 0.96 + (t < 6.4 ? 0.025 : t > 22 ? 0.03 : -0.02));
          const rPos = this.rivalCurve.getPoint(uRival);
          const rAhead = this.rivalCurve.getPoint(Math.min(1, uRival + 0.02));
          this.rivalShipPivot.position.copy(rPos);
          if (t < 26.5) {
            this.rivalShipPivot.lookAt(rAhead);
          } else {
            this.rivalShipPivot.rotation.set(0, 0.34, 0);
          }
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Swirling Star Wars Hyperspace Tunnel
        const tunnelOp =
          t > 4.4 && t < 8.7
            ? Math.sin(smoothstep(4.4, 8.7, t) * Math.PI) * 0.56
            : t > DROP1_SEC && t < BAR5_SEC
              ? Math.sin(smoothstep(DROP1_SEC, BAR5_SEC, t) * Math.PI) * 0.22
              : 0;
        this.tunnelMat.opacity = tunnelOp;
        this.tunnelMesh.position.copy(shipPos).add(new THREE.Vector3(0, 0, -24));
        this.tunnelMesh.rotation.z += dt * 1.5;
        this.tunnelTex.offset.y -= dt * (5.0 + warpIntensity * 7.5);

        // Live Wingtip Plasma Laser Blasts (0.16s before each asteroid detonation!)
        this.beatExplosions.forEach((ev, idx) => {
          const lKey = `laser_${idx}`;
          if (!this.triggeredEvents.has(lKey) && t >= ev.sec - 0.16) {
            this.triggeredEvents.add(lKey);
            const leftWing = shipPos.clone().add(new THREE.Vector3(-0.7, 0, -1.0));
            const rightWing = shipPos.clone().add(new THREE.Vector3(0.7, 0, -1.0));
            this._spawnLaserBolt(leftWing, ev.pos, this.winner.color || '#38BDF8');
            this._spawnLaserBolt(rightWing, ev.pos, '#FFFFFF');
          }
          const eKey = `exp_${idx}`;
          if (!this.triggeredEvents.has(eKey) && t >= ev.sec) {
            this.triggeredEvents.add(eKey);
            ev.mesh.visible = false;
            this._spawnExplosion(ev.pos, ev.cA, ev.cB, ev.scale, true, 175);
          }
        });

        // DROP #1 (15.35s) — COLOSSAL PORTAL CRYSTAL SUPERNOVA SHATTER!!
        if (!this.triggeredEvents.has('drop1_breakout') && t >= DROP1_SEC) {
          this.triggeredEvents.add('drop1_breakout');
          if (this.portalGroup) this.portalGroup.visible = false;
          this._triggerFlash(0.84, 0.54);
          this._spawnExplosion(this.portalPos, '#FFD166', '#38BDF8', 2.45, true, 360);
          this._spawnExplosion(this.portalPos.clone().add(new THREE.Vector3(3, 1.5, -2)), '#FFFFFF', '#A855F7', 1.6, false, 160);
        }

        // Mario Kart Boost Gates flash & pulse when Winner blasts through them!
        for (const gate of this.boostGates) {
          gate.mesh.rotation.z += dt * (gate.triggered ? 3.5 : 0.7);
          if (!gate.triggered && u >= gate.u) {
            gate.triggered = true;
            gate.mat.color.setHex(0xffffff);
            gate.mat.opacity = 1.0;
            this.shakeMag = Math.max(this.shakeMag, 0.28);
            this._spawnExplosion(gate.mesh.position, '#FFD166', '#38BDF8', 0.72, false, 80);
          }
          if (gate.triggered) {
            gate.mesh.scale.lerp(new THREE.Vector3(1.55, 1.55, 1.55), Math.min(1, dt * 6));
            gate.mat.opacity = Math.max(0.18, gate.mat.opacity - dt * 1.4);
          }
        }

        // Update True 3D Volumetric Wingtip Plasma Ribbons!
        this.winnerShipPivot.updateMatrixWorld();
        const wRight = new THREE.Vector3(1, 0, 0).applyQuaternion(this.winnerShipPivot.quaternion).normalize();
        const wOp = t < 1.2 ? smoothstep(0.2, 1.2, t) * 0.92 : t > 26.8 ? (1 - smoothstep(26.8, LAND_SEC, t)) * 0.92 : 0.94;
        for (const wr of this.winnerRibbons) {
          const tip = new THREE.Vector3(wr.xOff, 0, -0.84).applyMatrix4(this.winnerShipPivot.matrixWorld);
          updateVolumetricRibbon(wr.ribbon, tip, wRight, wOp);
        }

        // =====================================================================
        // EXACT v8.3.1 7 DRAMATIC STAR WARS x MARIO KART MULTI-CAMERA CUTS!
        // =====================================================================
        let shotId = 1;
        let camPosGoal, lookGoal, targetFov = 46;

        if (t < 4.5) {
          shotId = 1;
          const p = t / 4.5;
          const ang = -0.58 + p * 0.98;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(Math.sin(ang) * 5.6, -0.5 + p * 1.15, -Math.cos(ang) * 5.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.1, -1.0));
          targetFov = 42 + p * 8;
        } else if (t < 8.5) {
          shotId = 2;
          const p = (t - 4.5) / 4.0;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(2.9 - p * 5.5, 1.35 + Math.sin(p * Math.PI) * 0.85, 6.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, -16));
          targetFov = 54 + Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 40;
        } else if (t < 12.0) {
          shotId = 3;
          const p = (t - 8.5) / 3.5;
          const sideX = Math.cos(p * Math.PI * 1.5) * 7.6;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(sideX, 2.5 - p * 1.3, 7.8));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.3, -14));
          targetFov = 74 - p * 8;
        } else if (t < 14.55) {
          shotId = 4;
          const p = (t - 12.0) / 2.55;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(-2.8 + p * 5.2, 0.8 + p * 0.9, -8.6));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, 2.5));
          targetFov = 62 + bass * 10;
        } else if (t < DROP1_SEC) {
          shotId = 5;
          const p = (t - 14.55) / (DROP1_SEC - 14.55);
          camPosGoal = shipPos.clone().add(new THREE.Vector3(4.6 - p * 2.2, 1.4 - p * 0.4, 5.2 - p * 1.0));
          lookGoal = this.portalPos.clone().lerp(shipPos, 0.35);
          targetFov = 46 - p * 6;
        } else if (t < BAR5_SEC) {
          shotId = 6;
          const p = (t - DROP1_SEC) / (BAR5_SEC - DROP1_SEC);
          const sway = Math.sin(p * Math.PI * 3.0) * 4.4;
          const height = 2.0 + Math.cos(p * Math.PI * 2.0) * 1.1;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(sway, height, 8.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, -18));
          targetFov = 86 + bass * 8;
        } else {
          shotId = 7;
          const p = (t - BAR5_SEC) / (LAND_SEC - BAR5_SEC);
          const easeP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const flyOverPos = shipPos.clone().add(new THREE.Vector3(-10.5, 5.5, 10.5));
          const podiumFront = new THREE.Vector3(0, 5.0, this.podiumCenter.z + 15.8);
          camPosGoal = flyOverPos.lerp(podiumFront, easeP);
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.4, this.podiumCenter.z), easeP);
          targetFov = 68 - easeP * 22;
        }

        if (shotId !== this._lastShot) {
          this._lastShot = shotId;
          this.camera.position.copy(camPosGoal);
          this.camera.fov = targetFov;
        } else {
          this.camera.position.lerp(camPosGoal, Math.min(1, dt * 7.0));
          this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 6.0);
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
        // SHOT 8 (28.62s+ — GRAND CHAMPIONSHIP PODIUM CEREMONY & DROP #2 SALVO!)
        // =====================================================================
        if (!this.landedFired) this._triggerPodiumTouchdown();

        const postT = Math.max(0, t - LAND_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        // Bonus DROP #2 (41.86s) — subtle golden stadium pulse + 2 distant sky fireworks!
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

        // High-Poly 3D Golden Championship Trophy & Crown hovers proudly above #1!
        if (this.crown3D) {
          const targetCrownY = 4.65 + Math.sin(postT * 2.4) * 0.16;
          this.crown3D.position.y += (targetCrownY - this.crown3D.position.y) * Math.min(1, dt * 3.5);
          this.crown3D.rotation.y += dt * 0.95;
        }

        // Subtle Rising Golden Star-Ember Curtain
        this.emberMat.opacity = Math.min(0.46, this.emberMat.opacity + dt * 0.6);
        const eAttr = this.emberPoints.geometry.attributes.position;
        for (let i = 0; i < this.emberData.length; i++) {
          const em = this.emberData[i];
          em.y += dt * em.spd * (1 + bass * 0.75);
          em.a += dt * em.swirl;
          if (em.y > 16) em.y = 0;
          eAttr.array[i * 3] = Math.cos(em.a) * em.r;
          eAttr.array[i * 3 + 1] = em.y;
          eAttr.array[i * 3 + 2] = Math.sin(em.a) * em.r;
        }
        eAttr.needsUpdate = true;

        // 12 Bass-Reactive Volumetric Sky-Beams
        for (const p of this.stadiumPillars) {
          if (p.isPedestalBeam) {
            p.mat.opacity = p.baseOp * (0.9 + bass * 1.1);
          } else {
            p.mat.opacity = 0.15 + bass * 0.28;
          }
        }
        this.podKey.intensity = 3.4 + bass * 3.2;

        this.winnerShipPivot.position.set(
          this.podiumLandPos.x,
          this.podiumLandPos.y + Math.sin(postT * 2.4) * 0.16,
          this.podiumLandPos.z
        );
        this.winnerShipPivot.rotation.set(Math.sin(postT * 1.2) * 0.05, Math.sin(postT * 0.55) * 0.46, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        if (this.rivalShipPivot) {
          this.rivalShipPivot.position.set(
            this.podiumCenter.x - 4.8,
            2.25 + Math.sin(postT * 2.2 + 1.1) * 0.14,
            this.podiumCenter.z - 1.5
          );
          this.rivalShipPivot.rotation.set(0, 0.34 + Math.sin(postT * 0.6) * 0.15, 0);
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Wide IMAX Heroic Podium Orbit Camera
        this.camera.fov += (45 + bass * 2.4 - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        const orbitAngle = Math.sin(postT * 0.40) * 0.68;
        const camR = 16.0;
        const goalX = this.podiumCenter.x + Math.sin(orbitAngle) * camR;
        const goalZ = this.podiumCenter.z + Math.cos(orbitAngle) * camR;
        const goalY = 4.8 + Math.sin(postT * 0.52) * 0.7;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 3.0));
        this.camera.lookAt(this.podiumCenter.x, 2.4, this.podiumCenter.z);

        // Calm, classy distant sky fireworks every 3.4-4.8s (podium stays 100% readable!)
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 3.4 + Math.random() * 1.4;
          this._spawnPodiumFireworkBurst();
        }
      }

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
          ex.pMat.opacity = (ex.isFireworkOnly ? 0.70 : 1.0) * (1 - p);
        }
      }

      // Render through Real UnrealBloom + Cinema Grade EffectComposer (or raw fallback)!
      if (this.composerWrap) {
        this.composerWrap.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
