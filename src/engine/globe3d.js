// ============================================================================
// TERRA BREAKER 3D v4 — AAA 3D Globe Spectacle Engine
// Features:
//  - High-contrast 4K cartographic globe with coastal shelf bathymetry glow
//  - 3D raised multi-tier Country Hologram levitation + energy light curtains
//  - Orbital Strike drop beams + camera recoil shake + seismic rings
//  - Dual-core glowing 3D geodesic plasma arcs with flying Photon Pulse orbs
//  - Live 3D Player Spacecraft with glowing orbital engine trails & barrel-rolls
//  - Cinematic warp-entry camera + dual segmented holographic orbital rings
// ============================================================================
(function (global) {
  'use strict';

  const GLOBE_RADIUS = 2.0;

  const THEMES = {
    tactical: {
      name: 'CARTOGRAPHIE PRO',
      oceanTop: '#0E2442',
      oceanMid: '#09182D',
      gridColor: 'rgba(175, 215, 255, 0.055)',
      equatorColor: 'rgba(255, 78, 48, 0.25)',
      shelfGlow: 'rgba(56, 189, 248, 0.22)',
      landFill: '#354863',
      landInnerShade: '#2B3C54',
      borderStroke: 'rgba(222, 236, 252, 0.50)',
      coastStroke: 'rgba(244, 249, 255, 0.90)',
      atmoColor: [0.35, 0.72, 1.0],
      atmoIntensity: 0.54,
      bgHex: 0x060b14,
      specularHex: 0x1d3f66
    },
    daylight: {
      name: 'ATLAS CLAIR',
      oceanTop: '#1A528A',
      oceanMid: '#123D69',
      gridColor: 'rgba(255, 255, 255, 0.07)',
      equatorColor: 'rgba(255, 195, 70, 0.34)',
      shelfGlow: 'rgba(125, 211, 252, 0.28)',
      landFill: '#E8E1D0',
      landInnerShade: '#D9D0BC',
      borderStroke: 'rgba(28, 38, 50, 0.58)',
      coastStroke: 'rgba(18, 25, 36, 0.90)',
      atmoColor: [0.62, 0.86, 1.0],
      atmoIntensity: 0.50,
      bgHex: 0x091423,
      specularHex: 0x2d68a1
    },
    obsidian: {
      name: 'NUIT OBSIDIENNE',
      oceanTop: '#0D121B',
      oceanMid: '#070A10',
      gridColor: 'rgba(242, 238, 229, 0.045)',
      equatorColor: 'rgba(255, 70, 42, 0.26)',
      shelfGlow: 'rgba(204, 255, 0, 0.12)',
      landFill: '#293242',
      landInnerShade: '#212836',
      borderStroke: 'rgba(242, 238, 229, 0.44)',
      coastStroke: 'rgba(242, 238, 229, 0.82)',
      atmoColor: [0.95, 0.92, 0.85],
      atmoIntensity: 0.45,
      bgHex: 0x05070c,
      specularHex: 0x1d2738
    },
    cyber: {
      name: 'HOLO NÉON',
      oceanTop: '#0B1026',
      oceanMid: '#050716',
      gridColor: 'rgba(56, 189, 248, 0.14)',
      equatorColor: 'rgba(244, 63, 142, 0.42)',
      shelfGlow: 'rgba(56, 189, 248, 0.35)',
      landFill: '#1A2444',
      landInnerShade: '#121933',
      borderStroke: 'rgba(56, 189, 248, 0.65)',
      coastStroke: 'rgba(204, 255, 0, 0.88)',
      atmoColor: [0.22, 0.78, 1.0],
      atmoIntensity: 0.68,
      bgHex: 0x040611,
      specularHex: 0x1e3a8a
    }
  };

  const AVATAR_MODELS = [
    { id: 'interceptor', name: 'INTERCEPTOR', desc: 'Chasseur delta orbital' },
    { id: 'satellite', name: 'SATELLITE', desc: 'Sonde tactique à panneaux' },
    { id: 'prism', name: 'PRISME', desc: 'Noyau cristallin rotatif' },
    { id: 'valkyrie', name: 'VALKYRIE', desc: 'Croiseur double-nacelle' },
    { id: 'crown', name: 'TITAN', desc: 'Flèche de champion' }
  ];

  const PLAYER_COLORS = [
    { id: 'volt', hex: '#CCFF00', name: 'Volt' },
    { id: 'vermilion', hex: '#FF462A', name: 'Vermillon' },
    { id: 'sky', hex: '#38BDF8', name: 'Cyan Pro' },
    { id: 'amber', hex: '#FFB800', name: 'Or Solaire' },
    { id: 'magenta', hex: '#F43F8E', name: 'Magenta' }
  ];

  function buildAvatarMesh(type, colorHex, scale = 0.28) {
    if (global.TBShips && global.TBShips.buildShipMesh) {
      return global.TBShips.buildShipMesh(type, colorHex, scale);
    }
    return new THREE.Group();
  }

  class GlobeEngine {
    constructor(containerEl, worldMap, callbacks = {}) {
      this.container = containerEl;
      this.worldMap = worldMap;
      this.callbacks = callbacks;
      this.themeKey = 'tactical';
      this.cloudsEnabled = false;
      this.isBossMode = false;
      this.interactive = true;
      this.paused = false;

      this.camLat = 24;
      this.camLon = 14;
      this.camDist = 7.45;
      this.targetCamLat = 24;
      this.targetCamLon = 14;
      this.targetCamDist = 7.45;
      this.camEaseSpeed = 5.5;
      this.viewShiftX = 0;
      this.targetViewShiftX = 0;
      this.isRevealMode = false;
      this.velLat = 0;
      this.velLon = 0;
      this.autoSpin = true;

      // 3D Camera Shake state
      this.shakeMag = 0;
      this.shakeAge = 0;
      this.shakeDur = 0.35;

      // Pointer drag state
      this.isDragging = false;
      this.lastPointerPos = { x: 0, y: 0 };
      this.dragDistAccum = 0;
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2(-99, -99);
      this.hoveredCountryId = null;
      this.lastHoverCheck = 0;

      // Dynamic 3D scene groups & VFX pools
      this.revealGroup = new THREE.Group();
      this.radarGroup = new THREE.Group();
      this.hoverGroup = new THREE.Group();
      this.previewGroup = new THREE.Group();
      this.tourGroup = new THREE.Group();
      this.huntGroup = new THREE.Group();
      this.particles = [];
      this.shockwaves = [];
      this.orbitalBeams = []; // fading laser strike beams from space!
      this.animatedArcs = []; // dual-core plasma tubes + flying photon orbs!
      this.holoPulseMeshes = [];
      this.avatars = new Map();
      this.screenPins = [];
      this.pinLayerEl = null;

      this.highlightCanvas = document.createElement('canvas');
      this.highlightCanvas.width = 2048;
      this.highlightCanvas.height = 1024;
      this.highlightCtx = this.highlightCanvas.getContext('2d');
      this.highlightTexture = null;
      this._contextLost = false;

      this._initThree();
      this._initSpaceEnvironment();
      this._initGlobe();
      this._initReticle();
      this._initInput();
      this._animate();
    }

    _initThree() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 220);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(THEMES[this.themeKey].bgHex, 1);
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.04;
      }
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);
      this._attachContextGuards();

      // Cosmic HDRI Environment Reflections (gleaming orbital ships & ocean sheen!)
      this._spaceEnv =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'space')
          : null;
      if (this._spaceEnv) this.scene.environment = this._spaceEnv.envMap;

      this.pinLayerEl = document.createElement('div');
      this.pinLayerEl.className = 'globe-pin-layer';
      this.container.appendChild(this.pinLayerEl);

      this.ambientLight = new THREE.AmbientLight(0xeef4ff, 0.92);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.DirectionalLight(0xfff8ea, 1.12);
      this.sunLight.position.set(7, 5, 8);
      this.scene.add(this.sunLight);

      this.fillLight = new THREE.DirectionalLight(0x7cc4ff, 0.42);
      this.fillLight.position.set(-7, -3, -6);
      this.scene.add(this.fillLight);

      this.rimLight = new THREE.DirectionalLight(0xffd699, 0.22);
      this.rimLight.position.set(-3, 7, -8);
      this.scene.add(this.rimLight);

      this.scene.add(this.revealGroup);
      this.scene.add(this.radarGroup);
      this.scene.add(this.hoverGroup);
      this.scene.add(this.previewGroup);
      this.scene.add(this.tourGroup);
      this.scene.add(this.huntGroup);

      this._onResize = () => {
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.renderer.setSize(nw, nh);
        this._applyCameraViewOffset(nw, nh);
      };
      window.addEventListener('resize', this._onResize);
    }

    _attachContextGuards() {
      if (!this.renderer || !this.renderer.domElement) return;
      const canvas = this.renderer.domElement;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this._contextLost = true;
      }, false);
      canvas.addEventListener('webglcontextrestored', () => {
        this._contextLost = false;
        this._markAllTexturesDirty();
        if (!this.paused) this._animate();
      }, false);
    }

    _markAllTexturesDirty() {
      if (!this.scene) return;
      this.scene.traverse((obj) => {
        if (!obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          ['map', 'roughnessMap', 'bumpMap', 'normalMap', 'emissiveMap', 'alphaMap'].forEach((k) => {
            if (m[k]) m[k].needsUpdate = true;
          });
          m.needsUpdate = true;
        }
      });
    }

    ensureContextAlive() {
      if (!this.container || !this.scene || !this.camera) return;
      let lost = this._contextLost || !this.renderer;
      if (!lost && this.renderer) {
        try {
          const gl = this.renderer.getContext();
          if (!gl || gl.isContextLost()) lost = true;
          if (!this.renderer.domElement || !this.renderer.domElement.parentNode) lost = true;
        } catch {
          lost = true;
        }
      }
      if (!lost) return;
      this._rebuildRenderer();
    }

    _rebuildRenderer() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      if (this._spaceEnv) { try { this._spaceEnv.dispose(); } catch {} this._spaceEnv = null; }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(THEMES[this.themeKey].bgHex, 1);
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.04;
      }
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      this._contextLost = false;
      this.container.insertBefore(this.renderer.domElement, this.pinLayerEl || this.container.firstChild);
      this._attachContextGuards();

      this._spaceEnv =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'space')
          : null;
      if (this._spaceEnv) this.scene.environment = this._spaceEnv.envMap;

      this.camera.aspect = w / h;
      this._applyCameraViewOffset(w, h);
      this._markAllTexturesDirty();
      try { this.renderer.render(this.scene, this.camera); } catch {}
    }

    _applyCameraViewOffset(w, h) {
      const nw = w || this.container.clientWidth || window.innerWidth;
      const nh = h || this.container.clientHeight || window.innerHeight;
      if (Math.abs(this.viewShiftX) > 0.0005 && nw >= 960) {
        this.camera.setViewOffset(nw, nh, -nw * this.viewShiftX, 0, nw, nh);
      } else {
        this.camera.clearViewOffset();
      }
      this.camera.updateProjectionMatrix();
    }

    setViewShift(shiftRatioX = 0, distOverride = null) {
      this.targetViewShiftX = shiftRatioX;
      if (distOverride != null) {
        this.camEaseSpeed = 3.6;
        this.targetCamDist = distOverride;
      }
    }

    _initSpaceEnvironment() {
      // 1. Procedural GLSL Deep-Space Milky Way & Cosmic Dust Skybox Dome!
      this.skyDomeWrap =
        global.TBAssets3D && global.TBAssets3D.createDeepSpaceSkyDome
          ? global.TBAssets3D.createDeepSpaceSkyDome(165)
          : null;
      if (this.skyDomeWrap) this.scene.add(this.skyDomeWrap.mesh);

      // 2. Optical GLSL Circular Twinkling Multi-Size Starfield (zero square pixels!)
      const tw =
        global.TBAssets3D && global.TBAssets3D.createTwinklingStarfield
          ? global.TBAssets3D.createTwinklingStarfield(2200, 26, 115)
          : null;
      if (tw) {
        this.starfield = tw.points;
        this.starUniforms = tw.uniforms;
        this.scene.add(this.starfield);
      } else {
        const starCount = 1500;
        const positions = new Float32Array(starCount * 3);
        for (let i = 0; i < starCount; i++) {
          const r = 24 + Math.random() * 75;
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
          positions[i * 3 + 1] = r * Math.cos(phi);
          positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        }
        const starGeo = new THREE.BufferGeometry();
        starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.starfield = new THREE.Points(
          starGeo,
          new THREE.PointsMaterial({ size: 0.16, color: 0xdceeff, transparent: true, opacity: 0.72 })
        );
        this.scene.add(this.starfield);
      }

      this.outerGyro = null;
      this.innerGyro = null;
    }

    _bakeWorldTextures(themeKey) {
      const t = THEMES[themeKey] || THEMES.tactical;
      const maxTex = (this.renderer && this.renderer.capabilities && this.renderer.capabilities.maxTextureSize) || 4096;
      const W = maxTex >= 4096 ? 4096 : 2048;
      const H = maxTex >= 4096 ? 2048 : 1024;

      const mapCanvas = document.createElement('canvas');
      mapCanvas.width = W;
      mapCanvas.height = H;
      const ctx = mapCanvas.getContext('2d');

      const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
      oceanGrad.addColorStop(0, t.oceanTop);
      oceanGrad.addColorStop(0.5, t.oceanMid);
      oceanGrad.addColorStop(1, t.oceanTop);
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle latitude/longitude graticule
      ctx.strokeStyle = t.gridColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 15) {
        const x = ((lon + 180) / 360) * W;
        ctx.moveTo(x, 0); ctx.lineTo(x, H);
      }
      for (let lat = -75; lat <= 75; lat += 15) {
        const y = ((90 - lat) / 180) * H;
        ctx.moveTo(0, y); ctx.lineTo(W, y);
      }
      ctx.stroke();

      ctx.strokeStyle = t.equatorColor;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      // PBR Roughness Map (oceans smooth & reflective, landmasses matte tactile)
      const roughCanvas = document.createElement('canvas');
      roughCanvas.width = 1024;
      roughCanvas.height = 512;
      const rctx = roughCanvas.getContext('2d');
      rctx.fillStyle = '#484848';
      rctx.fillRect(0, 0, 1024, 512);

      // PBR Continental Elevation Bump Map (crisp 3D landmass micro-relief!)
      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = 1024;
      bumpCanvas.height = 512;
      const bctx = bumpCanvas.getContext('2d');
      bctx.fillStyle = '#181818';
      bctx.fillRect(0, 0, 1024, 512);

      const traceCountry = (c, scaleX, scaleY, geom) => {
        for (const rings of geom.polygons) {
          for (const ring of rings) {
            if (ring.length < 3) continue;
            let prevLon = ring[0][0];
            c.moveTo(((prevLon + 180) / 360) * scaleX, ((90 - ring[0][1]) / 180) * scaleY);
            for (let i = 1; i < ring.length; i++) {
              const lon = ring[i][0], lat = ring[i][1];
              const x = ((lon + 180) / 360) * scaleX;
              const y = ((90 - lat) / 180) * scaleY;
              if (Math.abs(lon - prevLon) > 180) c.moveTo(x, y);
              else c.lineTo(x, y);
              prevLon = lon;
            }
          }
        }
      };

      // Pass 0: Multi-tier Ocean Bathymetry Shelf Halo (wide deep shelf + crisp shallow coastal contour!)
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = t.shelfGlow;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 34;
      ctx.beginPath();
      for (const geom of this.worldMap.values()) traceCountry(ctx, W, H, geom);
      ctx.stroke();

      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 12;
      ctx.beginPath();
      for (const geom of this.worldMap.values()) traceCountry(ctx, W, H, geom);
      ctx.stroke();
      ctx.restore();

      // Pass 1: High-contrast alternating landmasses
      let idx = 0;
      for (const geom of this.worldMap.values()) {
        ctx.fillStyle = idx % 2 === 0 ? t.landFill : t.landInnerShade;
        idx++;
        for (const rings of geom.polygons) {
          ctx.beginPath();
          for (const ring of rings) {
            if (ring.length < 3) continue;
            let prevLon = ring[0][0], shift = 0;
            let minU = prevLon, maxU = prevLon;
            const uPts = new Array(ring.length);
            for (let i = 0; i < ring.length; i++) {
              const lon = ring[i][0], lat = ring[i][1];
              const d = lon + shift - prevLon;
              if (d > 180) shift -= 360;
              else if (d < -180) shift += 360;
              const u = lon + shift;
              prevLon = u;
              uPts[i] = [u, lat];
              if (u < minU) minU = u;
              if (u > maxU) maxU = u;
            }
            const shifts = [0];
            if (maxU > 180) shifts.push(-360);
            if (minU < -180) shifts.push(360);
            for (const sh of shifts) {
              ctx.moveTo(((uPts[0][0] + sh + 180) / 360) * W, ((90 - uPts[0][1]) / 180) * H);
              for (let i = 1; i < uPts.length; i++) {
                ctx.lineTo(((uPts[i][0] + sh + 180) / 360) * W, ((90 - uPts[i][1]) / 180) * H);
              }
              ctx.closePath();
            }
          }
          ctx.fill('evenodd');
        }
      }

      rctx.fillStyle = '#d4d4d4';
      bctx.fillStyle = '#a8a8a8';
      for (const geom of this.worldMap.values()) {
        for (const rings of geom.polygons) {
          rctx.beginPath();
          traceCountry(rctx, 1024, 512, { polygons: [rings] });
          rctx.fill();

          bctx.beginPath();
          traceCountry(bctx, 1024, 512, { polygons: [rings] });
          bctx.fill();
        }
      }

      // Sculpt subtle continental mountain/ridge micro-topography inside landmass bump mask!
      bctx.save();
      bctx.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 420; i++) {
        const mx = (i * 173 + 31) % 1024;
        const my = 45 + ((i * 97 + 19) % 422);
        const rx = 8 + (i % 24);
        const ry = 4 + (i % 12);
        const g = bctx.createRadialGradient(mx, my, 1, mx, my, rx);
        g.addColorStop(0, i % 3 === 0 ? 'rgba(255,255,255,0.42)' : 'rgba(225,225,225,0.26)');
        g.addColorStop(1, 'rgba(168,168,168,0)');
        bctx.save();
        bctx.translate(mx, my);
        bctx.rotate(((i * 37) % 314) / 100);
        bctx.scale(1, ry / rx);
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(0, 0, rx, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }
      bctx.restore();

      // Pass 2: Ultra-crisp borders & coastlines
      ctx.save();
      ctx.strokeStyle = t.borderStroke;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const geom of this.worldMap.values()) traceCountry(ctx, W, H, geom);
      ctx.stroke();

      ctx.strokeStyle = t.coastStroke;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      for (const geom of this.worldMap.values()) traceCountry(ctx, W, H, geom);
      ctx.stroke();
      ctx.restore();

      const mapTex = new THREE.CanvasTexture(mapCanvas);
      mapTex.anisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
      if (THREE.sRGBEncoding) mapTex.encoding = THREE.sRGBEncoding;
      mapTex.needsUpdate = true;

      const roughTex = new THREE.CanvasTexture(roughCanvas);
      roughTex.needsUpdate = true;

      const bumpTex = new THREE.CanvasTexture(bumpCanvas);
      bumpTex.needsUpdate = true;
      return { mapTex, roughTex, bumpTex };
    }

    _bakeCloudTexture() {
      const W = 2048, H = 1024;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      // Realistic jet-stream wisps + swirling subtropical storm bands
      for (let i = 0; i < 320; i++) {
        const x = (i * 211 + 47) % W;
        const y = 70 + ((i * 137) % (H - 140));
        const rx = 45 + (i % 130);
        const ry = 8 + (i % 26);
        const grad = ctx.createRadialGradient(x, y, 3, x, y, rx);
        grad.addColorStop(0, 'rgba(242, 248, 255, 0.14)');
        grad.addColorStop(0.5, 'rgba(232, 242, 255, 0.055)');
        grad.addColorStop(1, 'rgba(242, 248, 255, 0)');
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((((i * 29) % 40) - 20) * 0.014);
        ctx.scale(1, ry / rx);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    }

    _initGlobe() {
      const { mapTex, roughTex, bumpTex } = this._bakeWorldTextures(this.themeKey);
      const t = THEMES[this.themeKey];
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      this.earthMat = new MatClass({
        map: mapTex,
        roughnessMap: roughTex,
        bumpMap: bumpTex,
        bumpScale: 0.020,
        metalness: 0.05,
        roughness: 0.90,
        clearcoat: 0.16,
        clearcoatRoughness: 0.38,
        envMapIntensity: 0.56
      });
      this.earthMesh = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64), this.earthMat);
      this.scene.add(this.earthMesh);

      this.highlightTexture = new THREE.CanvasTexture(this.highlightCanvas);
      this.highlightTexture.anisotropy = 4;
      this.highlightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.0032, 96, 64),
        new THREE.MeshBasicMaterial({
          map: this.highlightTexture,
          transparent: true,
          opacity: 0.94,
          depthWrite: false
        })
      );
      this.scene.add(this.highlightMesh);

      this.cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 64, 48),
        new THREE.MeshBasicMaterial({
          map: this._bakeCloudTexture(),
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        })
      );
      this.cloudMesh.visible = this.cloudsEnabled;
      this.scene.add(this.cloudMesh);

      // Dual-Layer Rayleigh + Mie Fresnel Atmospheric Scattering!
      this.atmoUniforms = {
        uColor: { value: new THREE.Vector3(...t.atmoColor) },
        uIntensity: { value: t.atmoIntensity }
      };
      // Layer 1: Inner Rayleigh horizon limb scatter (hugs Earth's edge like NASA ISS!)
      this.innerAtmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.0075, 64, 48),
        new THREE.ShaderMaterial({
          uniforms: this.atmoUniforms,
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
              float fresnel = pow(1.0 - max(0.0, dot(vNormal, vViewDir)), 3.6);
              gl_FragColor = vec4(uColor * 1.25, clamp(fresnel * uIntensity * 0.72, 0.0, 0.65));
            }
          `,
          blending: THREE.AdditiveBlending,
          side: THREE.FrontSide,
          transparent: true,
          depthWrite: false
        })
      );
      this.scene.add(this.innerAtmoMesh);

      // Layer 2: Outer atmospheric corona glow
      this.atmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.135, 64, 48),
        new THREE.ShaderMaterial({
          uniforms: this.atmoUniforms,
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
              float rim = pow(0.69 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
              gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.95));
            }
          `,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          transparent: true,
          depthWrite: false
        })
      );
      this.scene.add(this.atmoMesh);
    }

    _initReticle() {
      this.reticleGroup = new THREE.Group();
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.046, 0.056, 36),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.96 })
      );
      const innerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.022, 0.026, 24),
        new THREE.MeshBasicMaterial({ color: 0xff462a, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
      );
      const innerDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.009, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
      );
      const crossPts = [
        new THREE.Vector3(-0.088, 0, 0), new THREE.Vector3(-0.058, 0, 0),
        new THREE.Vector3(0.058, 0, 0), new THREE.Vector3(0.088, 0, 0),
        new THREE.Vector3(0, -0.088, 0), new THREE.Vector3(0, -0.058, 0),
        new THREE.Vector3(0, 0.058, 0), new THREE.Vector3(0, 0.088, 0)
      ];
      const cross = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(crossPts),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
      );
      this.reticleGroup.add(outerRing, innerRing, innerDot, cross);
      this.reticleGroup.visible = false;
      this.scene.add(this.reticleGroup);
    }

    _initInput() {
      const dom = this.container;
      dom.style.touchAction = 'none';
      const activePointers = new Map(); // pointerId -> { x, y, type }
      let lastPinchDist = 0;
      let hadMultiTouch = false;

      const updateNDC = (clientX, clientY) => {
        const rect = dom.getBoundingClientRect();
        this.mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const getPinchDist = () => {
        const pts = Array.from(activePointers.values());
        if (pts.length < 2) return 0;
        return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      };

      dom.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        this.autoSpin = false;
        this.camEaseSpeed = 9.0;
        try { dom.setPointerCapture(e.pointerId); } catch {}

        if (activePointers.size === 1) {
          this.isDragging = true;
          hadMultiTouch = false;
          this.lastPointerPos = { x: e.clientX, y: e.clientY };
          this.dragDistAccum = 0;
          updateNDC(e.clientX, e.clientY);
        } else if (activePointers.size === 2) {
          // Enter smooth 2-finger pinch-to-zoom on mobile!
          hadMultiTouch = true;
          this.isDragging = false;
          this.velLat = 0;
          this.velLon = 0;
          lastPinchDist = getPinchDist();
        }
      });

      dom.addEventListener('pointermove', (e) => {
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
        }

        if (activePointers.size >= 2) {
          const curDist = getPinchDist();
          if (lastPinchDist > 8 && curDist > 8) {
            const deltaRatio = lastPinchDist - curDist;
            this.camEaseSpeed = 9.5;
            this.targetCamDist = Math.max(2.38, Math.min(9.4, this.targetCamDist + deltaRatio * 0.012));
          }
          lastPinchDist = curDist;
          return;
        }

        updateNDC(e.clientX, e.clientY);
        if (this.isDragging) {
          const dx = e.clientX - this.lastPointerPos.x;
          const dy = e.clientY - this.lastPointerPos.y;
          this.lastPointerPos = { x: e.clientX, y: e.clientY };
          this.dragDistAccum += Math.hypot(dx, dy);

          const zoomScale = Math.max(0.12, (this.camDist - GLOBE_RADIUS) / 3.6);
          const touchBoost = e.pointerType === 'touch' ? 1.18 : 1.0;
          const dLon = -dx * 0.24 * zoomScale * touchBoost;
          const dLat = dy * 0.22 * zoomScale * touchBoost;
          this.targetCamLon += dLon;
          this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + dLat));
          this.velLon = dLon * 0.42;
          this.velLat = dLat * 0.42;
        }
        if (e.pointerType !== 'touch') {
          this._updateHoverRaycast();
        }
      });

      const handlePointerEnd = (e, cancelled = false) => {
        activePointers.delete(e.pointerId);
        try { dom.releasePointerCapture(e.pointerId); } catch {}

        if (activePointers.size === 1) {
          const rem = Array.from(activePointers.values())[0];
          this.lastPointerPos = { x: rem.x, y: rem.y };
          lastPinchDist = 0;
          return;
        }

        const wasDragging = this.isDragging;
        this.isDragging = false;
        lastPinchDist = 0;

        if (!cancelled && wasDragging && !hadMultiTouch && this.interactive) {
          const tapTol = e.pointerType === 'touch' ? 12 : 7;
          updateNDC(e.clientX, e.clientY);
          if (this.dragDistAccum < tapTol) {
            const hit = this._raycastGlobe();
            if (hit && this.callbacks.onGlobeClick) {
              this.callbacks.onGlobeClick(hit.lat, hit.lon);
            }
          }
        }
        if (activePointers.size === 0) hadMultiTouch = false;
      };

      dom.addEventListener('pointerup', (e) => handlePointerEnd(e, false));
      dom.addEventListener('pointercancel', (e) => handlePointerEnd(e, true));

      dom.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'mouse') {
          this.reticleGroup.visible = false;
          this._clearHoverHighlight();
        }
      });

      dom.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          this.camEaseSpeed = 7.5;
          const delta = Math.sign(e.deltaY) * 0.40;
          this.targetCamDist = Math.max(2.38, Math.min(9.4, this.targetCamDist + delta));
        },
        { passive: false }
      );
    }

    _raycastGlobe() {
      this.raycaster.setFromCamera(this.mouseNDC, this.camera);
      const hits = this.raycaster.intersectObject(this.earthMesh, false);
      if (hits.length === 0) return null;
      const p = hits[0].point;
      const ll = global.TBGeo.vec3ToLatLon(p.x, p.y, p.z);
      return { point: p, lat: ll.lat, lon: ll.lon };
    }

    _updateHoverRaycast() {
      const hit = this._raycastGlobe();
      if (!hit) {
        this.reticleGroup.visible = false;
        this._clearHoverHighlight();
        return;
      }

      if (this.callbacks.onHoverCoords) this.callbacks.onHoverCoords(hit.lat, hit.lon);

      if (this.interactive) {
        const surfacePos = hit.point.clone().normalize().multiplyScalar(GLOBE_RADIUS * 1.006);
        this.reticleGroup.position.copy(surfacePos);
        this.reticleGroup.lookAt(surfacePos.clone().multiplyScalar(2));
        const s = Math.max(0.28, (this.camDist - GLOBE_RADIUS) / 3.4);
        this.reticleGroup.scale.setScalar(s);
        this.reticleGroup.visible = true;

        const now = performance.now();
        if (!this.isDragging && now - this.lastHoverCheck > 75) {
          this.lastHoverCheck = now;
          const cid = global.TBGeo.findCountryAt(hit.lat, hit.lon, this.worldMap);
          if (cid !== this.hoveredCountryId) {
            this.hoveredCountryId = cid;
            this._renderHoverCountry(cid);
          }
        }
      } else {
        this.reticleGroup.visible = false;
        this._clearHoverHighlight();
      }
    }

    _clearHoverHighlight() {
      this.hoveredCountryId = null;
      while (this.hoverGroup.children.length > 0) {
        const obj = this.hoverGroup.children.pop();
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      }
    }

    _renderHoverCountry(countryId) {
      this._clearHoverHighlight();
      if (!countryId) return;
      const geom = this.worldMap.get(countryId);
      if (!geom) return;
      const mat = new THREE.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.95 });
      this._addCountryLinesToGroup(geom, this.hoverGroup, GLOBE_RADIUS * 1.006, mat);
    }

    _addCountryLinesToGroup(geom, group, radius, material) {
      for (const rings of geom.polygons) {
        for (const ring of rings) {
          if (ring.length < 3) continue;
          const pts = new Array(ring.length);
          for (let i = 0; i < ring.length; i++) {
            const v = global.TBGeo.latLonToVec3(ring[i][1], ring[i][0], radius);
            pts[i] = new THREE.Vector3(v.x, v.y, v.z);
          }
          group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), material));
        }
      }
    }

    /**
     * Clean, razor-sharp luminous country outline (zero cluttered vertical bars!)
     */
    _addCountryHologram(geom, colorHex) {
      const c = new THREE.Color(colorHex);
      const primaryMat = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 1.0 });
      this._addCountryLinesToGroup(geom, this.revealGroup, GLOBE_RADIUS * 1.0045, primaryMat);
      this.holoPulseMeshes.push({ mat: primaryMat, baseOp: 1.0 });

      const outerMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 });
      this._addCountryLinesToGroup(geom, this.revealGroup, GLOBE_RADIUS * 1.009, outerMat);
      this.holoPulseMeshes.push({ mat: outerMat, baseOp: 0.42 });
    }

    /**
     * Spawn an Orbital Strike Laser Beam shooting from high orbit down to (lat, lon)!
     */
    _spawnOrbitalBeam(lat, lon, colorHex, dur = 0.85) {
      const v = global.TBGeo.latLonToVec3(lat, lon, 1);
      const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();
      const beamH = 2.6;

      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
      const glowMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });

      const group = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, beamH, 10), coreMat);
      const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, beamH, 12), glowMat);
      group.add(core, glow);
      group.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + beamH * 0.5));
      group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
      this.scene.add(group);
      this.orbitalBeams.push({ group, coreMat, glowMat, age: 0, dur });
    }

    triggerShake(magnitude = 0.04, duration = 0.38) {
      this.shakeMag = Math.max(this.shakeMag, magnitude);
      this.shakeAge = 0;
      this.shakeDur = duration;
    }

    playWarpEntry() {
      this.camDist = 9.4;
      this.targetCamDist = 5.1;
      this.camEaseSpeed = 1.65;
    }

    setTheme(themeKey) {
      if (!THEMES[themeKey]) return;
      this.themeKey = themeKey;
      const t = THEMES[themeKey];
      const { mapTex, roughTex, bumpTex } = this._bakeWorldTextures(themeKey);
      if (this.earthMat.map) this.earthMat.map.dispose();
      if (this.earthMat.roughnessMap) this.earthMat.roughnessMap.dispose();
      if (this.earthMat.bumpMap) this.earthMat.bumpMap.dispose();
      this.earthMat.map = mapTex;
      this.earthMat.roughnessMap = roughTex;
      this.earthMat.bumpMap = bumpTex;
      this.earthMat.needsUpdate = true;
      this.renderer.setClearColor(t.bgHex, 1);
      if (!this.isBossMode) {
        this.atmoUniforms.uColor.value.set(...t.atmoColor);
        this.atmoUniforms.uIntensity.value = t.atmoIntensity;
      }
    }

    setClouds(enabled) {
      this.cloudsEnabled = Boolean(enabled);
      if (this.cloudMesh) this.cloudMesh.visible = this.cloudsEnabled;
    }

    setBossVisuals(active) {
      this.isBossMode = active;
      const t = THEMES[this.themeKey];
      if (active) {
        this.atmoUniforms.uColor.value.set(1.0, 0.25, 0.14);
        this.atmoUniforms.uIntensity.value = 0.88;
      } else {
        this.atmoUniforms.uColor.value.set(...t.atmoColor);
        this.atmoUniforms.uIntensity.value = t.atmoIntensity;
      }
    }

    setInteractive(val) {
      this.interactive = val;
      if (!val) {
        this.reticleGroup.visible = false;
        this._clearHoverHighlight();
      }
    }

    setAutoSpin(val) {
      this.autoSpin = val;
    }

    focusLatLon(lat, lon, dist = 3.7, slowCinematic = true) {
      this.autoSpin = false;
      this.velLat = 0;
      this.velLon = 0;
      this.camEaseSpeed = slowCinematic ? 2.4 : 6.5;
      this.targetCamLat = Math.max(-78, Math.min(78, lat));
      let diff = ((lon - this.targetCamLon + 540) % 360) - 180;
      this.targetCamLon += diff;
      if (dist) this.targetCamDist = dist;
    }

    focusRegion(region) {
      const presets = {
        Europe: [49, 13, 3.3],
        Afrique: [2, 20, 4.35],
        Asie: [31, 98, 4.4],
        'Amérique du Nord': [39, -98, 4.4],
        'Amérique du Sud': [-18, -60, 4.35],
        'Moyen-Orient': [29, 44, 3.6],
        Océanie: [-22, 145, 4.4]
      };
      const p = presets[region];
      if (p) this.focusLatLon(p[0], p[1], p[2], true);
      else this.resetOverview();
    }

    resetOverview() {
      this.camEaseSpeed = 3.4;
      this.targetCamDist = 6.75;
      this.targetCamLat = 24;
    }

    syncPlayers(players) {
      const activeIds = new Set(players.map((p) => p.id));
      for (const [id, av] of this.avatars.entries()) {
        if (!activeIds.has(id)) {
          this.scene.remove(av.mesh);
          if (av.trailLine) this.scene.remove(av.trailLine);
          this.avatars.delete(id);
        }
      }
      players.forEach((p, idx) => {
        const existing = this.avatars.get(p.id);
        if (existing && existing.modelType === p.avatar && existing.color === p.color) {
          existing.locked = Boolean(p.hasGuessed);
          return;
        }
        if (existing) {
          this.scene.remove(existing.mesh);
          if (existing.trailLine) this.scene.remove(existing.trailLine);
        }
        const mesh = buildAvatarMesh(p.avatar || 'interceptor', p.color || '#CCFF00');
        this.scene.add(mesh);

        // Luminous 3D engine ribbon trail!
        const trailLen = 28;
        const trailPositions = new Float32Array(trailLen * 3);
        const trailGeo = new THREE.BufferGeometry();
        trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
        const trailLine = new THREE.Line(
          trailGeo,
          new THREE.LineBasicMaterial({
            color: new THREE.Color(p.color || '#CCFF00'),
            transparent: true,
            opacity: 0.62
          })
        );
        this.scene.add(trailLine);

        this.avatars.set(p.id, {
          id: p.id,
          name: p.name,
          mesh,
          trailLine,
          trailHistory: [],
          trailLen,
          modelType: p.avatar || 'interceptor',
          color: p.color || '#CCFF00',
          orbitAngle: (idx * Math.PI * 2) / Math.max(1, players.length) + 0.5,
          orbitIncl: 0.34 + (idx % 3) * 0.34 * (idx % 2 === 0 ? 1 : -1),
          orbitRadius: GLOBE_RADIUS + 0.52 + (idx % 3) * 0.14,
          orbitSpeed: 0.28 + (idx % 3) * 0.08,
          locked: Boolean(p.hasGuessed),
          diveTarget: null,
          barrelRoll: 0
        });
      });
    }

    pulseAvatar(playerId, colorHex, doRoll = false) {
      const av = this.avatars.get(playerId);
      if (!av) return;
      if (doRoll) av.barrelRoll = Math.PI * 4;
      for (let k = 0; k < (doRoll ? 3 : 1); k++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.05, 0.085, 28),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(colorHex || av.color),
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.92
          })
        );
        ring.position.copy(av.mesh.position);
        ring.lookAt(this.camera.position);
        this.scene.add(ring);
        this.shockwaves.push({ mesh: ring, age: -k * 0.14, maxAge: 1.25, maxScale: 5.0 + k * 1.4, faceCam: true });
      }
    }

    showOwnLockedPin(lat, lon, colorHex) {
      this.clearPreviewPin();
      const v = global.TBGeo.latLonToVec3(lat, lon, 1);
      const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

      const pillarH = 0.13;
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.004, 0.008, pillarH, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#CCFF00') })
      );
      pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH * 0.5));
      pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.024, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      head.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH + 0.01));

      const base = new THREE.Mesh(
        new THREE.RingGeometry(0.022, 0.032, 24),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#CCFF00'), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      base.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.007));
      base.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

      this.previewGroup.add(pillar, head, base);
      this._spawnSurfaceShockwave(lat, lon, colorHex || '#CCFF00', 0.85, 2.8);
    }

    clearPreviewPin() {
      this._clearGroup(this.previewGroup);
    }

    showRadarZone(centerLat, centerLon, radiusKm = 1350) {
      this.clearRadarZone();
      const angularRad = radiusKm / global.TBGeo.EARTH_RADIUS_KM;
      const ringR = GLOBE_RADIUS * Math.sin(angularRad);
      const liftR = GLOBE_RADIUS * Math.cos(angularRad) + 0.015;
      const normal = global.TBGeo.latLonToVec3(centerLat, centerLon, 1);
      const nVec = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(ringR * 0.955, ringR, 64),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
      );
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(ringR, 64),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.15, depthWrite: false })
      );
      const mid = new THREE.Mesh(
        new THREE.RingGeometry(ringR * 0.48, ringR * 0.5, 48),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
      );

      const holder = new THREE.Group();
      holder.add(fill, outer, mid);
      holder.position.copy(nVec.clone().multiplyScalar(liftR));
      holder.lookAt(nVec.clone().multiplyScalar(liftR * 2));
      this.radarGroup.add(holder);
      this._spawnSurfaceShockwave(centerLat, centerLon, '#CCFF00', 1.15, 4.2);
      this.focusLatLon(centerLat, centerLon, 4.5, true);
    }

    clearRadarZone() {
      this._clearGroup(this.radarGroup);
    }

    // GRAND TOUR MONDIAL: Persistent 3D Golden Flight Path Arcs across the Globe!
    addTourArc(fromLat, fromLon, toLat, toLon) {
      if (fromLat == null || toLat == null) return;
      const pts = global.TBGeo.sampleGeodesicArc(fromLat, fromLon, toLat, toLon, 44, GLOBE_RADIUS, 0.24);
      const vecs = pts.map((p) => new THREE.Vector3(p.x, p.y, p.z));
      const curve = new THREE.CatmullRomCurve3(vecs);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.011, 6, false),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.86 })
      );
      const dst = global.TBGeo.latLonToVec3(toLat, toLon, GLOBE_RADIUS + 0.025);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      dot.position.set(dst.x, dst.y, dst.z);
      this.tourGroup.add(tube, dot);
    }

    clearTourArcs() {
      this._clearGroup(this.tourGroup);
    }

    // CHASSE AU TRÉSOR 3D: Thermal Hot/Cold Probe Beacon + Shockwave + Screen Tag!
    addHuntProbe(lat, lon, colorHex, label, sub) {
      const col = new THREE.Color(colorHex || '#38BDF8');
      const surf = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS + 0.012);
      const tip = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS + 0.15);
      const sVec = new THREE.Vector3(surf.x, surf.y, surf.z);
      const tVec = new THREE.Vector3(tip.x, tip.y, tip.z);

      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.016, 0.14, 8),
        new THREE.MeshBasicMaterial({ color: col })
      );
      stem.position.copy(sVec).lerp(tVec, 0.5);
      stem.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tVec.clone().sub(sVec).normalize());

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.038, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      head.position.copy(tVec);

      this.huntGroup.add(stem, head);
      this._spawnSurfaceShockwave(lat, lon, colorHex || '#38BDF8', 0.95, 3.2);
      this._addScreenPin(lat, lon, GLOBE_RADIUS + 0.17, { name: label, sub, color: colorHex, bullseye: false, isTarget: false });
    }

    clearHuntProbes() {
      this._clearGroup(this.huntGroup);
    }

    // ORBITAL COMPASS POWERUP: Glowing 3D Directional Arc sweeping toward the Target Hemisphere!
    showCompassHint(targetLat, targetLon) {
      const camDir = this.camera.position.clone().normalize();
      const camLL = global.TBGeo.vec3ToLatLon(camDir.x, camDir.y, camDir.z);
      const pts = global.TBGeo.sampleGeodesicArc(camLL.lat, camLL.lon, targetLat, targetLon, 28, GLOBE_RADIUS, 0.22);
      // Only show the first 55% of the arc so it points direction without revealing exact spot!
      const partial = pts.slice(0, 16).map((p) => new THREE.Vector3(p.x, p.y, p.z));
      if (partial.length < 3) return;
      const curve = new THREE.CatmullRomCurve3(partial);
      const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.014, 8, false),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
      );
      const endPt = partial[partial.length - 1];
      const prevPt = partial[partial.length - 2];
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.11, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      cone.position.copy(endPt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endPt.clone().sub(prevPt).normalize());
      this.radarGroup.add(tube, cone);
    }

    clearRoundVisuals() {
      this.isRevealMode = false;
      this._clearGroup(this.revealGroup);
      this.clearPreviewPin();
      this.clearRadarZone();
      this.clearHuntProbes();
      this.animatedArcs = [];
      this.holoPulseMeshes = [];
      this.highlightCtx.clearRect(0, 0, this.highlightCanvas.width, this.highlightCanvas.height);
      this.highlightTexture.needsUpdate = true;
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';
      for (const av of this.avatars.values()) {
        av.diveTarget = null;
        av.mesh.visible = true;
        if (av.trailLine) av.trailLine.visible = true;
      }
    }

    renderReveal({ question, results }) {
      this.clearPreviewPin();
      this.clearRadarZone();
      this._clearGroup(this.revealGroup);
      this.isRevealMode = true;
      this.animatedArcs = [];
      this.holoPulseMeshes = [];
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';

      let focusLat = 0, focusLon = 0, focusDist = 3.9;

      // 1. Crystal-Clear Country Surface Highlight + Crisp Single Outline (ZERO clutter!)
      const countryGeom = question.countryId ? this.worldMap.get(question.countryId) : null;
      if (countryGeom) {
        this._paintCountryHighlight(
          countryGeom,
          question.targetType === 'country' ? '#CCFF00' : 'rgba(204,255,0,0.34)'
        );
        this._addCountryHologram(countryGeom, question.targetType === 'country' ? '#CCFF00' : '#FFB800');
      }

      if (question.targetType === 'point' && question.lat != null && question.lon != null) {
        focusLat = question.lat;
        focusLon = question.lon;
        focusDist = 4.75;
        this._addTargetBeacon(question.lat, question.lon, question.answerTitle);
      } else if (countryGeom) {
        const cInfo = global.TBCountries.BY_ID.get(question.countryId);
        focusLat = cInfo && cInfo.capLat != null ? cInfo.capLat : countryGeom.center.lat;
        focusLon = cInfo && cInfo.capLon != null ? cInfo.capLon : countryGeom.center.lon;
        focusDist = countryGeom.totalArea > 80 ? 5.75 : countryGeom.totalArea > 15 ? 5.25 : 4.75;
        this._spawnSurfaceShockwave(focusLat, focusLon, '#CCFF00', 1.35, 3.8);
      }

      // 2. Clean Low-Profile Player Pins + Sleek Geodesic Line (ZERO ships diving over country!)
      results.forEach((r, idx) => {
        if (r.timedOut || r.clickLat == null || r.clickLon == null) return;
        const pColor = r.color || '#FF462A';

        // Keep spacecraft in outer orbit — NEVER block the revealed country or pin!
        const av = this.avatars.get(r.playerId);
        if (av) av.diveTarget = null;

        const v = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, 1);
        const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

        const pillarH = r.bullseye ? 0.16 : 0.12;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0045, 0.009, pillarH, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor) })
        );
        pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH * 0.5));
        pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const cap = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.024, 0),
          new THREE.MeshBasicMaterial({ color: r.bullseye ? 0xccff00 : 0xffffff })
        );
        cap.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH + 0.008));

        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.024, 0.036, 28),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor), side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
        );
        halo.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.007));
        halo.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

        this.revealGroup.add(pillar, cap, halo);
        this._spawnSurfaceShockwave(r.clickLat, r.clickLon, pColor, 1.1, 2.8);

        if (r.distKm > 1 && r.nearestLat != null && r.nearestLon != null) {
          const arcPts = global.TBGeo.sampleGeodesicArc(
            r.clickLat, r.clickLon, r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.008, 48
          );
          const curve = new THREE.CatmullRomCurve3(arcPts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z)));

          const outerGeo = new THREE.TubeGeometry(curve, 48, 0.008, 8, false);
          const innerGeo = new THREE.TubeGeometry(curve, 48, 0.003, 6, false);
          const outerTotal = outerGeo.index ? outerGeo.index.count : outerGeo.attributes.position.count;
          const innerTotal = innerGeo.index ? innerGeo.index.count : innerGeo.attributes.position.count;
          outerGeo.setDrawRange(0, 0);
          innerGeo.setDrawRange(0, 0);

          const outerMesh = new THREE.Mesh(
            outerGeo,
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(pColor),
              transparent: true,
              opacity: 0.85
            })
          );
          const innerMesh = new THREE.Mesh(
            innerGeo,
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
          );

          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          orb.visible = false;

          this.revealGroup.add(outerMesh, innerMesh, orb);
          this.animatedArcs.push({
            curve,
            outerGeo,
            innerGeo,
            outerTotal,
            innerTotal,
            orb,
            age: -idx * 0.22 - 0.52,
            duration: 1.32,
            hitLat: r.nearestLat,
            hitLon: r.nearestLon,
            hitColor: pColor,
            impactSpawned: false
          });

          const nb = global.TBGeo.latLonToVec3(r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.01);
          const nbDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.018, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xccff00 })
          );
          nbDot.position.set(nb.x, nb.y, nb.z);
          this.revealGroup.add(nbDot);
        } else {
          // Clean precision double concentric surface ripple for Bullseye (zero smoke/explosions!)
          this._spawnSurfaceShockwave(r.clickLat, r.clickLon, '#CCFF00', 1.25, 3.8);
          this._spawnSurfaceShockwave(r.clickLat, r.clickLon, '#FFFFFF', 0.9, 2.2);
        }

        const distTxt = r.bullseye ? 'BULLSEYE' : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
        this._addScreenPin(r.clickLat, r.clickLon, GLOBE_RADIUS + pillarH + 0.06, {
          name: r.name,
          sub: `${distTxt} • +${r.points}`,
          color: pColor,
          bullseye: r.bullseye
        });
      });

      // Pull reveal camera out comfortably so texture stays razor-sharp & opponent pins stay clearly visible!
      const hasMultiPlayers = Array.isArray(results) && results.filter((r) => !r.timedOut && r.clickLat != null).length > 1;
      const isMobileReveal = Boolean(
        (global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice()) ||
        (this.camera && this.camera.aspect < 0.95)
      );
      const baseFocusDist = focusDist + (hasMultiPlayers ? 0.30 : 0);
      const finalFocusDist = isMobileReveal
        ? Math.min(6.85, Math.max(5.85, baseFocusDist * 1.16))
        : Math.min(6.35, baseFocusDist);

      this.focusLatLon(focusLat, focusLon, finalFocusDist, true);
    }

    _paintCountryHighlight(geom, fillStyle) {
      const ctx = this.highlightCtx;
      const W = this.highlightCanvas.width;
      const H = this.highlightCanvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.fillStyle = fillStyle;
      ctx.globalAlpha = 0.52;
      for (const rings of geom.polygons) {
        ctx.beginPath();
        for (const ring of rings) {
          if (ring.length < 3) continue;
          let prevLon = ring[0][0], shift = 0;
          let minU = prevLon, maxU = prevLon;
          const uPts = new Array(ring.length);
          for (let i = 0; i < ring.length; i++) {
            const lon = ring[i][0], lat = ring[i][1];
            const d = lon + shift - prevLon;
            if (d > 180) shift -= 360;
            else if (d < -180) shift += 360;
            const u = lon + shift;
            prevLon = u;
            uPts[i] = [u, lat];
            if (u < minU) minU = u;
            if (u > maxU) maxU = u;
          }
          const shifts = [0];
          if (maxU > 180) shifts.push(-360);
          if (minU < -180) shifts.push(360);
          for (const sh of shifts) {
            ctx.moveTo(((uPts[0][0] + sh + 180) / 360) * W, ((90 - uPts[0][1]) / 180) * H);
            for (let i = 1; i < uPts.length; i++) {
              ctx.lineTo(((uPts[i][0] + sh + 180) / 360) * W, ((90 - uPts[i][1]) / 180) * H);
            }
            ctx.closePath();
          }
        }
        ctx.fill('evenodd');
      }
      ctx.restore();
      this.highlightTexture.needsUpdate = true;
    }

    _addTargetBeacon(lat, lon, label) {
      const v = global.TBGeo.latLonToVec3(lat, lon, 1);
      const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

      const spireH = 0.24;
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.012, spireH, 10),
        new THREE.MeshBasicMaterial({ color: 0xccff00, transparent: true, opacity: 0.96 })
      );
      spire.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + spireH * 0.5));
      spire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      diamond.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + spireH + 0.014));

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.024, 0.044, 32),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide })
      );
      baseRing.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.007));
      baseRing.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

      this.revealGroup.add(spire, diamond, baseRing);
      this._spawnSurfaceShockwave(lat, lon, '#CCFF00', 1.35, 3.8);
      this._addScreenPin(lat, lon, GLOBE_RADIUS + spireH + 0.08, {
        name: label,
        sub: 'CIBLE EXACTE',
        color: '#CCFF00',
        isTarget: true
      });
    }

    _addScreenPin(lat, lon, radius, { name, sub, color, bullseye, isTarget }) {
      if (!this.pinLayerEl) return;
      const el = document.createElement('div');
      el.className = `globe-pin ${isTarget ? 'is-target' : ''} ${bullseye ? 'is-bullseye' : ''}`;
      el.style.setProperty('--pin-color', color);
      el.innerHTML = `<span class="globe-pin-name"></span><span class="globe-pin-sub"></span>`;
      el.querySelector('.globe-pin-name').textContent = name;
      el.querySelector('.globe-pin-sub').textContent = sub;
      this.pinLayerEl.appendChild(el);

      const p = global.TBGeo.latLonToVec3(lat, lon, radius);
      this.screenPins.push({
        pos3: new THREE.Vector3(p.x, p.y, p.z),
        normal: new THREE.Vector3(p.x, p.y, p.z).normalize(),
        el
      });
    }

    _spawnSurfaceShockwave(lat, lon, colorHex, maxAge = 1.45, maxScale = 4.6) {
      const v = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS * 1.012);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.032, 0.052, 36),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.94
        })
      );
      ring.position.set(v.x, v.y, v.z);
      ring.lookAt(v.x * 2, v.y * 2, v.z * 2);
      this.scene.add(ring);
      this.shockwaves.push({ mesh: ring, age: 0, maxAge, maxScale, faceCam: false });
    }

    _spawnFireworks(lat, lon, colorHex) {
      const origin = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS * 1.02);
      const normal = new THREE.Vector3(origin.x, origin.y, origin.z).normalize();
      const count = 80;
      const positions = new Float32Array(count * 3);
      const velocities = [];
      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;
        const rand = new THREE.Vector3(
          (Math.random() - 0.5) * 1.65,
          (Math.random() - 0.5) * 1.65,
          (Math.random() - 0.5) * 1.65
        );
        velocities.push(normal.clone().multiplyScalar(0.85 + Math.random() * 1.1).add(rand).multiplyScalar(0.78));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ color: new THREE.Color(colorHex), size: 0.065, transparent: true, opacity: 1 })
      );
      this.scene.add(pts);
      this.particles.push({ mesh: pts, velocities, age: 0, maxAge: 2.1 });
    }

    _clearGroup(group) {
      while (group.children.length > 0) {
        const obj = group.children.pop();
        obj.traverse?.((child) => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
            else child.material.dispose();
          }
        });
      }
    }

    setPaused(paused) {
      const next = Boolean(paused);
      if (this.paused === next) {
        if (!next) this.ensureContextAlive();
        return;
      }
      this.paused = next;
      if (!this.paused) {
        this.ensureContextAlive();
        this._lastTime = performance.now();
        this._animate();
      } else if (this._rafId) {
        cancelAnimationFrame(this._rafId);
        this._rafId = null;
      }
    }

    _animate() {
      if (this.paused) return;
      this._rafId = requestAnimationFrame(() => this._animate());
      const now = performance.now();
      const dt = Math.min(0.05, (now - (this._lastTime || now)) / 1000);
      this._lastTime = now;

      if (this.autoSpin) {
        this.targetCamLon += dt * 5.0;
      } else if (!this.isDragging) {
        this.targetCamLon += this.velLon;
        this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + this.velLat));
        this.velLon *= 0.91;
        this.velLat *= 0.91;
      }

      const alpha = 1 - Math.exp(-this.camEaseSpeed * dt);
      this.camLat += (this.targetCamLat - this.camLat) * alpha;
      this.camLon += (this.targetCamLon - this.camLon) * alpha;
      this.camDist += (this.targetCamDist - this.camDist) * alpha;

      if (Math.abs(this.targetViewShiftX - this.viewShiftX) > 0.0004) {
        this.viewShiftX += (this.targetViewShiftX - this.viewShiftX) * Math.min(1, dt * 6.5);
        this._applyCameraViewOffset();
      } else if (this.viewShiftX !== this.targetViewShiftX) {
        this.viewShiftX = this.targetViewShiftX;
        this._applyCameraViewOffset();
      }

      const camPos = global.TBGeo.latLonToVec3(this.camLat, this.camLon, this.camDist);
      let sx = 0, sy = 0, sz = 0;
      if (this.shakeMag > 0.001) {
        this.shakeAge += dt;
        const p = Math.min(1, this.shakeAge / this.shakeDur);
        const cur = this.shakeMag * (1 - p) * (1 - p);
        sx = (Math.random() - 0.5) * cur * 2;
        sy = (Math.random() - 0.5) * cur * 2;
        sz = (Math.random() - 0.5) * cur * 2;
        if (p >= 1) this.shakeMag = 0;
      }
      this.camera.position.set(camPos.x + sx, camPos.y + sy, camPos.z + sz);
      this.camera.lookAt(0, 0, 0);

      if (this.cloudMesh && this.cloudsEnabled) this.cloudMesh.rotation.y += dt * 0.01;
      if (this.outerGyro) this.outerGyro.rotation.y += dt * 0.06;
      if (this.innerGyro) this.innerGyro.rotation.y -= dt * 0.095;
      if (this.starfield) this.starfield.rotation.y -= dt * 0.0025;
      if (this.starUniforms) this.starUniforms.uTime.value = now * 0.001;
      if (this.skyDomeWrap && this.skyDomeWrap.uniforms) {
        this.skyDomeWrap.uniforms.uTime.value = now * 0.001;
      }
      if (this.reticleGroup && this.reticleGroup.visible) {
        this.reticleGroup.children[0].rotation.z += dt * 1.2;
        this.reticleGroup.children[1].rotation.z -= dt * 1.8;
      }

      // Gentle holographic country contour pulse
      if (this.holoPulseMeshes.length > 0) {
        const pulse = 0.78 + Math.sin(now * 0.0055) * 0.22;
        for (const hm of this.holoPulseMeshes) hm.mat.opacity = hm.baseOp * pulse;
      }

      // Fading Orbital Strike drop beams!
      for (let i = this.orbitalBeams.length - 1; i >= 0; i--) {
        const b = this.orbitalBeams[i];
        b.age += dt;
        const p = b.age / b.dur;
        if (p >= 1) {
          this.scene.remove(b.group);
          b.coreMat.dispose();
          b.glowMat.dispose();
          this.orbitalBeams.splice(i, 1);
        } else {
          const inv = 1 - p;
          b.coreMat.opacity = inv * inv;
          b.glowMat.opacity = inv * 0.55;
          b.group.scale.set(1 + p * 1.4, 1, 1 + p * 1.4);
        }
      }

      // Progressive Dual-Core Plasma Arcs + Flying Photon Pulse Orbs!
      for (const arc of this.animatedArcs) {
        if (arc.age >= arc.duration) continue;
        arc.age += dt;
        if (arc.age < 0) continue;
        const p = Math.min(1, arc.age / arc.duration);
        const eased = 1 - Math.pow(1 - p, 3);
        arc.outerGeo.setDrawRange(0, Math.floor(eased * arc.outerTotal));
        arc.innerGeo.setDrawRange(0, Math.floor(eased * arc.innerTotal));

        const pt = arc.curve.getPoint(eased);
        arc.orb.position.copy(pt);
        arc.orb.visible = p < 0.99;

        if (p >= 1 && !arc.impactSpawned) {
          arc.impactSpawned = true;
          arc.orb.visible = false;
          this._spawnSurfaceShockwave(arc.hitLat, arc.hitLon, arc.hitColor, 1.0, 2.8);
        }
      }

      // Animate 3D Player Spacecraft in Peripheral Orbit (NEVER crossing in front of Reveal country!)
      const camDirNorm = this.camera.position.clone().normalize();
      for (const av of this.avatars.values()) {
        av.orbitAngle += dt * av.orbitSpeed * (av.locked ? 1.55 : 1.0);
        const r = av.orbitRadius + (this.isRevealMode ? 0.32 : av.locked ? 0.14 : 0);
        const x0 = Math.cos(av.orbitAngle) * r;
        const z0 = Math.sin(av.orbitAngle) * r;
        const y = Math.sin(av.orbitAngle) * Math.sin(av.orbitIncl) * r;
        const z = z0 * Math.cos(av.orbitIncl);
        const nextPos = new THREE.Vector3(x0, y, z);
        const prevPos = av.mesh.position.clone();
        av.mesh.position.lerp(nextPos, Math.min(1, dt * 4.5));
        if (prevPos.lengthSq() > 0.01) av.mesh.lookAt(nextPos.clone().add(nextPos.clone().sub(prevPos)));

        // During Reveal, cleanly hide any ship passing directly in front of the central country!
        const shipDir = av.mesh.position.clone().normalize();
        const blocksCenter = this.isRevealMode && shipDir.dot(camDirNorm) > 0.62;
        av.mesh.visible = !blocksCenter;
        if (av.trailLine) av.trailLine.visible = !blocksCenter;

        if (av.barrelRoll > 0) {
          const step = Math.min(av.barrelRoll, dt * 11);
          av.barrelRoll -= step;
          av.mesh.rotateZ(step);
        }
        if (global.TBShips && global.TBShips.animateShip) {
          global.TBShips.animateShip(av.mesh, now * 0.001);
        }

        // Update luminous engine ribbon trail
        if (av.trailLine) {
          av.trailHistory.unshift(av.mesh.position.clone());
          if (av.trailHistory.length > av.trailLen) av.trailHistory.pop();
          const attr = av.trailLine.geometry.attributes.position;
          for (let k = 0; k < av.trailLen; k++) {
            const pt = av.trailHistory[Math.min(k, av.trailHistory.length - 1)] || av.mesh.position;
            attr.array[k * 3] = pt.x;
            attr.array[k * 3 + 1] = pt.y;
            attr.array[k * 3 + 2] = pt.z;
          }
          attr.needsUpdate = true;
        }
      }

      // Update shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.age += dt;
        if (sw.age < 0) continue;
        const p = sw.age / sw.maxAge;
        if (p >= 1) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mesh.material.dispose();
          this.shockwaves.splice(i, 1);
        } else {
          const ease = 1 - Math.pow(1 - p, 3);
          sw.mesh.scale.setScalar(1 + ease * sw.maxScale);
          sw.mesh.material.opacity = (1 - p) * 0.88;
          if (sw.faceCam) sw.mesh.lookAt(this.camera.position);
        }
      }

      // Update 3D fireworks particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const fw = this.particles[i];
        fw.age += dt;
        const p = fw.age / fw.maxAge;
        if (p >= 1) {
          this.scene.remove(fw.mesh);
          fw.mesh.geometry.dispose();
          fw.mesh.material.dispose();
          this.particles.splice(i, 1);
        } else {
          const attr = fw.mesh.geometry.attributes.position;
          for (let k = 0; k < fw.velocities.length; k++) {
            const v = fw.velocities[k];
            attr.array[k * 3] += v.x * dt;
            attr.array[k * 3 + 1] += v.y * dt;
            attr.array[k * 3 + 2] += v.z * dt;
            v.multiplyScalar(0.96);
          }
          attr.needsUpdate = true;
          fw.mesh.material.opacity = 1 - p;
        }
      }

      // Screen-projected 3D floating pins
      if (this.screenPins.length > 0) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        const camDir = this.camera.position.clone().normalize();
        for (const pin of this.screenPins) {
          const visible = pin.normal.dot(camDir) > 0.14;
          if (!visible) {
            pin.el.style.opacity = '0';
            continue;
          }
          const proj = pin.pos3.clone().project(this.camera);
          const sx = (proj.x * 0.5 + 0.5) * w;
          const sy = (-proj.y * 0.5 + 0.5) * h;
          pin.el.style.opacity = '1';
          pin.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -115%)`;
        }
      }

      this.renderer.render(this.scene, this.camera);
    }

    renderCountrySilhouette(canvasEl, countryId, rotDeg = 0) {
      const ctx = canvasEl.getContext('2d');
      const W = canvasEl.width;
      const H = canvasEl.height;
      ctx.clearRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(220, 234, 250, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 28; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 28; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      const geom = this.worldMap.get(countryId);
      const cInfo = global.TBCountries.BY_ID.get(countryId);
      if (!geom) return;
      const selected = global.TBGeo.getSilhouettePolygons(geom, cInfo ? cInfo.mainBox : null);
      if (selected.length === 0) return;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let sumLat = 0, cnt = 0;
      for (const s of selected) { sumLat += s.meta.centerLat; cnt++; }
      const midLat = cnt ? sumLat / cnt : 0;
      const lonScale = Math.max(0.25, Math.cos((midLat * Math.PI) / 180));

      const projectedPolys = selected.map((s) =>
        s.rings.map((ring) => {
          let prevLon = ring[0][0], shift = 0;
          return ring.map((pt) => {
            const d = pt[0] + shift - prevLon;
            if (d > 180) shift -= 360;
            else if (d < -180) shift += 360;
            const uLon = pt[0] + shift;
            prevLon = uLon;
            const x = uLon * lonScale;
            const y = -pt[1];
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            return [x, y];
          });
        })
      );

      const bw = Math.max(0.01, maxX - minX);
      const bh = Math.max(0.01, maxY - minY);
      const pad = 22;
      const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;

      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);

      ctx.fillStyle = 'rgba(204, 255, 0, 0.24)';
      ctx.strokeStyle = '#CCFF00';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(204, 255, 0, 0.5)';
      ctx.shadowBlur = 12;

      for (const rings of projectedPolys) {
        ctx.beginPath();
        for (const ring of rings) {
          for (let i = 0; i < ring.length; i++) {
            const px = (ring[i][0] - cx) * scale;
            const py = (ring[i][1] - cy) * scale;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
        ctx.fill('evenodd');
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  global.TBGlobe = {
    GLOBE_RADIUS,
    THEMES,
    AVATAR_MODELS: (global.TBShips && global.TBShips.AVATAR_MODELS) || AVATAR_MODELS,
    PLAYER_COLORS,
    GlobeEngine,
    buildAvatarMesh
  };
})(typeof window !== 'undefined' ? window : globalThis);
