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

  function buildAvatarMesh(type, colorHex) {
    const group = new THREE.Group();
    const primaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.2
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x161c28,
      metalness: 0.85,
      roughness: 0.25
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.92
    });

    if (type === 'satellite') {
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), darkMat);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.008, 0.05), primaryMat);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.028, 12), primaryMat);
      dish.position.y = -0.044;
      group.add(body, wings, dish);
    } else if (type === 'prism') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), primaryMat);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.007, 8, 28), glowMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.005, 8, 24), darkMat);
      ring2.rotation.x = Math.PI / 2;
      group.add(core, ring1, ring2);
    } else if (type === 'valkyrie') {
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.15, 4), darkMat);
      hull.rotation.x = Math.PI / 2;
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.01, 0.048), primaryMat);
      wingL.position.set(0, 0, -0.015);
      const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.095, 8), primaryMat);
      podL.rotation.x = Math.PI / 2;
      podL.position.set(-0.062, 0, -0.015);
      const podR = podL.clone();
      podR.position.x = 0.062;
      group.add(hull, wingL, podL, podR);
    } else if (type === 'crown') {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.13, 6), primaryMat);
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.011, 8, 24), glowMat);
      base.rotation.x = Math.PI / 2;
      base.position.y = -0.02;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 12), darkMat);
      orb.position.y = -0.02;
      group.add(spire, base, orb);
    } else {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.155, 5), primaryMat);
      nose.rotation.x = Math.PI / 2;
      const delta = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.009, 0.068), darkMat);
      delta.position.z = -0.025;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.048, 0.052), primaryMat);
      fin.position.set(0, 0.022, -0.035);
      const thruster = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), glowMat);
      thruster.position.z = -0.075;
      group.add(nose, delta, fin, thruster);
    }

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.09, 0.104, 28),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45
      })
    );
    halo.rotation.x = Math.PI / 2;
    group.add(halo);
    return group;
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

      this.camLat = 26;
      this.camLon = 10;
      this.camDist = 5.15;
      this.targetCamLat = 26;
      this.targetCamLon = 10;
      this.targetCamDist = 5.15;
      this.camEaseSpeed = 6.0;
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
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      this.pinLayerEl = document.createElement('div');
      this.pinLayerEl.className = 'globe-pin-layer';
      this.container.appendChild(this.pinLayerEl);

      this.ambientLight = new THREE.AmbientLight(0xf6f8fc, 1.55);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.DirectionalLight(0xfff9ee, 0.9);
      this.sunLight.position.set(6, 5, 8);
      this.scene.add(this.sunLight);

      this.fillLight = new THREE.DirectionalLight(0x88c0ff, 0.42);
      this.fillLight.position.set(-7, -3, -6);
      this.scene.add(this.fillLight);

      this.scene.add(this.revealGroup);
      this.scene.add(this.radarGroup);
      this.scene.add(this.hoverGroup);
      this.scene.add(this.previewGroup);

      this._onResize = () => {
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);
    }

    _initSpaceEnvironment() {
      // 2-layer parallax starfield (colored giant stars + deep dust stars)
      const starCount = 1500;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const r = 24 + Math.random() * 75;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        const c = Math.random();
        if (c < 0.7) { colors[i * 3] = 0.88; colors[i * 3 + 1] = 0.93; colors[i * 3 + 2] = 1.0; }
        else if (c < 0.86) { colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.82; colors[i * 3 + 2] = 0.56; }
        else { colors[i * 3] = 0.72; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 0.65; }
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      this.starfield = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({
          size: 0.16,
          vertexColors: true,
          transparent: true,
          opacity: 0.68,
          sizeAttenuation: true
        })
      );
      this.scene.add(this.starfield);

      // Dual counter-rotating Esport Holographic Telemetry Gyro Rings!
      this.outerGyro = new THREE.Group();
      this.innerGyro = new THREE.Group();

      const segMat1 = new THREE.MeshBasicMaterial({ color: 0x9ec5ff, side: THREE.DoubleSide, transparent: true, opacity: 0.14 });
      const segMat2 = new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.18 });
      for (let i = 0; i < 4; i++) {
        const arc1 = new THREE.Mesh(
          new THREE.RingGeometry(GLOBE_RADIUS * 1.32, GLOBE_RADIUS * 1.326, 36, 1, i * Math.PI * 0.5 + 0.15, Math.PI * 0.32),
          segMat1
        );
        arc1.rotation.x = Math.PI / 2;
        this.outerGyro.add(arc1);
      }
      for (let i = 0; i < 3; i++) {
        const arc2 = new THREE.Mesh(
          new THREE.RingGeometry(GLOBE_RADIUS * 1.24, GLOBE_RADIUS * 1.245, 28, 1, i * (Math.PI * 2 / 3), Math.PI * 0.25),
          segMat2
        );
        arc2.rotation.x = Math.PI / 2.25;
        arc2.rotation.z = 0.35;
        this.innerGyro.add(arc2);
      }
      this.scene.add(this.outerGyro, this.innerGyro);
    }

    _bakeWorldTextures(themeKey) {
      const t = THEMES[themeKey] || THEMES.tactical;
      const W = 4096;
      const H = 2048;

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

      const specCanvas = document.createElement('canvas');
      specCanvas.width = 1024;
      specCanvas.height = 512;
      const sctx = specCanvas.getContext('2d');
      sctx.fillStyle = '#4c4c4c';
      sctx.fillRect(0, 0, 1024, 512);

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

      // Pass 0: Coastal bathymetry outer luminous shelf halo!
      ctx.save();
      ctx.strokeStyle = t.shelfGlow;
      ctx.lineWidth = 14;
      ctx.lineJoin = 'round';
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

      sctx.fillStyle = '#060606';
      for (const geom of this.worldMap.values()) {
        for (const rings of geom.polygons) {
          sctx.beginPath();
          traceCountry(sctx, 1024, 512, { polygons: [rings] });
          sctx.fill();
        }
      }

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
      mapTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      mapTex.needsUpdate = true;

      const specTex = new THREE.CanvasTexture(specCanvas);
      specTex.needsUpdate = true;
      return { mapTex, specTex };
    }

    _bakeCloudTexture() {
      const W = 1024, H = 512;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d');
      for (let i = 0; i < 140; i++) {
        const x = Math.random() * W;
        const y = 40 + Math.random() * (H - 80);
        const rx = 28 + Math.random() * 88;
        const ry = 7 + Math.random() * 20;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
        grad.addColorStop(0, 'rgba(244, 248, 255, 0.12)');
        grad.addColorStop(0.55, 'rgba(244, 248, 255, 0.04)');
        grad.addColorStop(1, 'rgba(244, 248, 255, 0)');
        ctx.save();
        ctx.translate(x, y);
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
      const { mapTex, specTex } = this._bakeWorldTextures(this.themeKey);
      const t = THEMES[this.themeKey];

      this.earthMat = new THREE.MeshPhongMaterial({
        map: mapTex,
        specularMap: specTex,
        specular: new THREE.Color(t.specularHex),
        shininess: 16
      });
      this.earthMesh = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64), this.earthMat);
      this.scene.add(this.earthMesh);

      this.highlightTexture = new THREE.CanvasTexture(this.highlightCanvas);
      this.highlightTexture.anisotropy = 4;
      this.highlightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.0028, 96, 64),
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

      // Rich Fresnel Atmosphere Halo Shader
      this.atmoUniforms = {
        uColor: { value: new THREE.Vector3(...t.atmoColor) },
        uIntensity: { value: t.atmoIntensity }
      };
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
      const dom = this.renderer.domElement;
      const updateNDC = (clientX, clientY) => {
        const rect = dom.getBoundingClientRect();
        this.mouseNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        this.mouseNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      dom.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        this.isDragging = true;
        this.autoSpin = false;
        this.camEaseSpeed = 9.0;
        this.lastPointerPos = { x: e.clientX, y: e.clientY };
        this.dragDistAccum = 0;
        updateNDC(e.clientX, e.clientY);
        dom.setPointerCapture(e.pointerId);
      });

      dom.addEventListener('pointermove', (e) => {
        updateNDC(e.clientX, e.clientY);
        if (this.isDragging) {
          const dx = e.clientX - this.lastPointerPos.x;
          const dy = e.clientY - this.lastPointerPos.y;
          this.lastPointerPos = { x: e.clientX, y: e.clientY };
          this.dragDistAccum += Math.hypot(dx, dy);

          const zoomScale = Math.max(0.12, (this.camDist - GLOBE_RADIUS) / 3.6);
          const dLon = -dx * 0.24 * zoomScale;
          const dLat = dy * 0.22 * zoomScale;
          this.targetCamLon += dLon;
          this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + dLat));
          this.velLon = dLon * 0.42;
          this.velLat = dLat * 0.42;
        }
        this._updateHoverRaycast();
      });

      dom.addEventListener('pointerup', (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        try { dom.releasePointerCapture(e.pointerId); } catch {}
        updateNDC(e.clientX, e.clientY);
        if (this.dragDistAccum < 7 && this.interactive) {
          const hit = this._raycastGlobe();
          if (hit && this.callbacks.onGlobeClick) {
            this.callbacks.onGlobeClick(hit.lat, hit.lon);
          }
        }
      });

      dom.addEventListener('pointerleave', () => {
        this.reticleGroup.visible = false;
        this._clearHoverHighlight();
      });

      dom.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          this.camEaseSpeed = 7.5;
          const delta = Math.sign(e.deltaY) * 0.36;
          this.targetCamDist = Math.max(2.38, Math.min(7.6, this.targetCamDist + delta));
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
     * 3D Multi-Tier Raised Hologram Country Levitation + Vertical Energy Curtain!
     */
    _addCountryHologram(geom, colorHex) {
      const c = new THREE.Color(colorHex);
      const tiers = [
        { r: GLOBE_RADIUS * 1.006, op: 1.0 },
        { r: GLOBE_RADIUS * 1.02, op: 0.62 },
        { r: GLOBE_RADIUS * 1.036, op: 0.34 }
      ];
      for (const tier of tiers) {
        const mat = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: tier.op });
        this._addCountryLinesToGroup(geom, this.revealGroup, tier.r, mat);
        this.holoPulseMeshes.push({ mat, baseOp: tier.op });
      }

      // Vertical holographic light-curtain pillars sampled around the country perimeter
      const pillarPts = [];
      for (const rings of geom.polygons) {
        const outer = rings[0];
        if (!outer || outer.length < 4) continue;
        const step = Math.max(1, Math.floor(outer.length / 26));
        for (let i = 0; i < outer.length; i += step) {
          const pLow = global.TBGeo.latLonToVec3(outer[i][1], outer[i][0], GLOBE_RADIUS * 1.004);
          const pHigh = global.TBGeo.latLonToVec3(outer[i][1], outer[i][0], GLOBE_RADIUS * 1.044);
          pillarPts.push(new THREE.Vector3(pLow.x, pLow.y, pLow.z), new THREE.Vector3(pHigh.x, pHigh.y, pHigh.z));
        }
      }
      if (pillarPts.length > 0) {
        const pMat = new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.42 });
        const segs = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pillarPts), pMat);
        this.revealGroup.add(segs);
        this.holoPulseMeshes.push({ mat: pMat, baseOp: 0.42 });
      }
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
      const { mapTex, specTex } = this._bakeWorldTextures(themeKey);
      if (this.earthMat.map) this.earthMat.map.dispose();
      if (this.earthMat.specularMap) this.earthMat.specularMap.dispose();
      this.earthMat.map = mapTex;
      this.earthMat.specularMap = specTex;
      this.earthMat.specular.setHex(t.specularHex);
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
      this.targetCamDist = 5.1;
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

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.018, 0.26, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#CCFF00') })
      );
      pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.13));
      pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.038, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      head.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.27));

      this.previewGroup.add(pillar, head);
      this._spawnOrbitalBeam(lat, lon, colorHex || '#CCFF00', 0.72);
      this._spawnSurfaceShockwave(lat, lon, colorHex || '#CCFF00', 1.15, 4.2);
      this._spawnSurfaceShockwave(lat, lon, '#FFFFFF', 0.85, 2.5);
      this.triggerShake(0.028, 0.28);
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
      this._spawnOrbitalBeam(centerLat, centerLon, '#CCFF00', 0.8);
      this.focusLatLon(centerLat, centerLon, 4.3, true);
    }

    clearRadarZone() {
      this._clearGroup(this.radarGroup);
    }

    clearRoundVisuals() {
      this._clearGroup(this.revealGroup);
      this.clearPreviewPin();
      this.clearRadarZone();
      this.animatedArcs = [];
      this.holoPulseMeshes = [];
      this.highlightCtx.clearRect(0, 0, this.highlightCanvas.width, this.highlightCanvas.height);
      this.highlightTexture.needsUpdate = true;
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';
      for (const av of this.avatars.values()) av.diveTarget = null;
    }

    renderReveal({ question, results }) {
      this.clearPreviewPin();
      this.clearRadarZone();
      this._clearGroup(this.revealGroup);
      this.animatedArcs = [];
      this.holoPulseMeshes = [];
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';

      let focusLat = 0, focusLon = 0, focusDist = 3.6;

      // 1. 3D Multi-tier Levitating Country Hologram!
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
        focusDist = 3.3;
        this._addTargetBeacon(question.lat, question.lon, question.answerTitle);
      } else if (countryGeom) {
        const cInfo = global.TBCountries.BY_ID.get(question.countryId);
        focusLat = cInfo && cInfo.capLat != null ? cInfo.capLat : countryGeom.center.lat;
        focusLon = cInfo && cInfo.capLon != null ? cInfo.capLon : countryGeom.center.lon;
        focusDist = countryGeom.totalArea > 80 ? 4.35 : countryGeom.totalArea > 15 ? 3.75 : 3.2;
        this._spawnOrbitalBeam(focusLat, focusLon, '#CCFF00', 1.15);
        this._spawnSurfaceShockwave(focusLat, focusLon, '#CCFF00', 1.8, 6.2);
      }

      // 2. Player Beacons + Ship Dives + Dual-Core Plasma Arcs + Flying Photon Orbs!
      let anyBullseye = false;
      results.forEach((r, idx) => {
        if (r.timedOut || r.clickLat == null || r.clickLon == null) return;
        const pColor = r.color || '#FF462A';

        const av = this.avatars.get(r.playerId);
        if (av) {
          const vDive = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, GLOBE_RADIUS + 0.42);
          av.diveTarget = new THREE.Vector3(vDive.x, vDive.y, vDive.z);
        }

        const v = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, 1);
        const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

        const pillarH = r.bullseye ? 0.36 : 0.25;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.009, 0.02, pillarH, 12),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor) })
        );
        pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH * 0.5));
        pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const cap = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.038, 0),
          new THREE.MeshBasicMaterial({ color: r.bullseye ? 0xccff00 : 0xffffff })
        );
        cap.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH));

        const halo = new THREE.Mesh(
          new THREE.RingGeometry(0.042, 0.058, 28),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor), side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
        );
        halo.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.009));
        halo.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

        this.revealGroup.add(pillar, cap, halo);
        this._spawnOrbitalBeam(r.clickLat, r.clickLon, pColor, 0.9);
        this._spawnSurfaceShockwave(r.clickLat, r.clickLon, pColor, 1.45, 3.9);

        if (r.distKm > 1 && r.nearestLat != null && r.nearestLon != null) {
          const arcPts = global.TBGeo.sampleGeodesicArc(
            r.clickLat, r.clickLon, r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.01, 56
          );
          const curve = new THREE.CatmullRomCurve3(arcPts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z)));

          // Outer glowing plasma sheath + inner white core!
          const outerGeo = new THREE.TubeGeometry(curve, 56, 0.018, 8, false);
          const innerGeo = new THREE.TubeGeometry(curve, 56, 0.006, 6, false);
          const outerTotal = outerGeo.index ? outerGeo.index.count : outerGeo.attributes.position.count;
          const innerTotal = innerGeo.index ? innerGeo.index.count : innerGeo.attributes.position.count;
          outerGeo.setDrawRange(0, 0);
          innerGeo.setDrawRange(0, 0);

          const outerMesh = new THREE.Mesh(
            outerGeo,
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(pColor),
              transparent: true,
              opacity: 0.55,
              blending: THREE.AdditiveBlending,
              depthWrite: false
            })
          );
          const innerMesh = new THREE.Mesh(
            innerGeo,
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
          );

          // Blazing 3D Photon Pulse Orb flying along the curve!
          const orb = new THREE.Mesh(
            new THREE.SphereGeometry(0.038, 12, 12),
            new THREE.MeshBasicMaterial({ color: 0xffffff })
          );
          const orbHalo = new THREE.Mesh(
            new THREE.SphereGeometry(0.068, 12, 12),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(pColor),
              transparent: true,
              opacity: 0.5,
              blending: THREE.AdditiveBlending,
              depthWrite: false
            })
          );
          orb.add(orbHalo);
          orb.visible = false;

          this.revealGroup.add(outerMesh, innerMesh, orb);
          this.animatedArcs.push({
            curve,
            outerGeo,
            innerGeo,
            outerTotal,
            innerTotal,
            orb,
            age: -idx * 0.22 - 0.15,
            duration: 1.08,
            hitLat: r.nearestLat,
            hitLon: r.nearestLon,
            hitColor: pColor,
            impactSpawned: false
          });

          const nb = global.TBGeo.latLonToVec3(r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.014);
          const nbDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.026, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xccff00 })
          );
          nbDot.position.set(nb.x, nb.y, nb.z);
          this.revealGroup.add(nbDot);
        } else {
          anyBullseye = true;
          this._spawnFireworks(r.clickLat, r.clickLon, pColor);
        }

        const distTxt = r.bullseye ? 'BULLSEYE' : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
        this._addScreenPin(r.clickLat, r.clickLon, GLOBE_RADIUS + pillarH + 0.09, {
          name: r.name,
          sub: `${distTxt} • +${r.points}`,
          color: pColor,
          bullseye: r.bullseye
        });
      });

      if (anyBullseye) {
        this._spawnFireworks(focusLat, focusLon, '#CCFF00');
        this.triggerShake(0.055, 0.5);
      } else {
        this.triggerShake(0.025, 0.3);
      }
      this.focusLatLon(focusLat, focusLon, focusDist, true);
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

      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.007, 0.026, 0.56, 12),
        new THREE.MeshBasicMaterial({ color: 0xccff00, transparent: true, opacity: 0.96 })
      );
      spire.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.28));
      spire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.06, 0),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      diamond.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.58));

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.036, 0.078, 36),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide })
      );
      baseRing.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.008));
      baseRing.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

      this.revealGroup.add(spire, diamond, baseRing);
      this._spawnOrbitalBeam(lat, lon, '#CCFF00', 1.25);
      this._spawnSurfaceShockwave(lat, lon, '#CCFF00', 1.85, 6.8);
      this._spawnSurfaceShockwave(lat, lon, '#FFFFFF', 1.2, 4.0);
      this._addScreenPin(lat, lon, GLOBE_RADIUS + 0.64, {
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

    _animate() {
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
      if (this.starfield) this.starfield.rotation.y -= dt * 0.003;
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
          this._spawnSurfaceShockwave(arc.hitLat, arc.hitLon, arc.hitColor, 1.25, 3.8);
          this._spawnSurfaceShockwave(arc.hitLat, arc.hitLon, '#FFFFFF', 0.85, 2.2);
          this._spawnFireworks(arc.hitLat, arc.hitLon, arc.hitColor);
          this.triggerShake(0.026, 0.24);
        }
      }

      // Animate 3D Player Spacecraft + Glowing Engine Plasma Ribbon Trails + Emote Barrel-Rolls!
      for (const av of this.avatars.values()) {
        if (av.diveTarget) {
          av.mesh.position.lerp(av.diveTarget, Math.min(1, dt * 2.8));
          av.mesh.lookAt(0, 0, 0);
        } else {
          av.orbitAngle += dt * av.orbitSpeed * (av.locked ? 1.65 : 1.0);
          const r = av.orbitRadius + (av.locked ? 0.14 : 0);
          const x0 = Math.cos(av.orbitAngle) * r;
          const z0 = Math.sin(av.orbitAngle) * r;
          const y = Math.sin(av.orbitAngle) * Math.sin(av.orbitIncl) * r;
          const z = z0 * Math.cos(av.orbitIncl);
          const nextPos = new THREE.Vector3(x0, y, z);
          const prevPos = av.mesh.position.clone();
          av.mesh.position.lerp(nextPos, Math.min(1, dt * 4.5));
          if (prevPos.lengthSq() > 0.01) av.mesh.lookAt(nextPos.clone().add(nextPos.clone().sub(prevPos)));
        }

        if (av.barrelRoll > 0) {
          const step = Math.min(av.barrelRoll, dt * 11);
          av.barrelRoll -= step;
          av.mesh.rotateZ(step);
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
    AVATAR_MODELS,
    PLAYER_COLORS,
    GlobeEngine,
    buildAvatarMesh
  };
})(typeof window !== 'undefined' ? window : globalThis);
