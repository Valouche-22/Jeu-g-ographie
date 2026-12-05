// ============================================================================
// TERRA BREAKER 3D v3 — High-Contrast 3D Globe, Smooth Cinematic Camera,
// Progressive Geodesic Laser Arcs, Country Highlighting & 3D Player Avatars
// ============================================================================
(function (global) {
  'use strict';

  const GLOBE_RADIUS = 2.0;

  const THEMES = {
    tactical: {
      name: 'CARTOGRAPHIE PRO',
      oceanTop: '#0E223D',
      oceanMid: '#0A182D',
      gridColor: 'rgba(180, 215, 255, 0.055)',
      equatorColor: 'rgba(255, 78, 48, 0.24)',
      landFill: '#33455E',
      landInnerShade: '#2A3A50',
      landGlow: 'rgba(180, 220, 255, 0.22)',
      borderStroke: 'rgba(218, 232, 248, 0.48)',
      coastStroke: 'rgba(240, 246, 255, 0.85)',
      atmoColor: [0.42, 0.72, 1.0],
      atmoIntensity: 0.48,
      bgHex: 0x070c14,
      specularHex: 0x1b3759
    },
    daylight: {
      name: 'ATLAS CLAIR',
      oceanTop: '#1A4E82',
      oceanMid: '#133C66',
      gridColor: 'rgba(255, 255, 255, 0.075)',
      equatorColor: 'rgba(255, 195, 70, 0.34)',
      landFill: '#E6DFCE',
      landInnerShade: '#D7CEBA',
      landGlow: 'rgba(255, 252, 242, 0.3)',
      borderStroke: 'rgba(32, 42, 54, 0.56)',
      coastStroke: 'rgba(20, 28, 38, 0.88)',
      atmoColor: [0.65, 0.86, 1.0],
      atmoIntensity: 0.46,
      bgHex: 0x0a1524,
      specularHex: 0x2b6296
    },
    obsidian: {
      name: 'NUIT OBSIDIENNE',
      oceanTop: '#0D1119',
      oceanMid: '#080B10',
      gridColor: 'rgba(242, 238, 229, 0.045)',
      equatorColor: 'rgba(255, 59, 29, 0.24)',
      landFill: '#28303E',
      landInnerShade: '#202733',
      landGlow: 'rgba(242, 238, 229, 0.16)',
      borderStroke: 'rgba(242, 238, 229, 0.42)',
      coastStroke: 'rgba(242, 238, 229, 0.78)',
      atmoColor: [0.95, 0.92, 0.85],
      atmoIntensity: 0.42,
      bgHex: 0x06080c,
      specularHex: 0x1b2434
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
      emissiveIntensity: 0.42,
      metalness: 0.65,
      roughness: 0.22
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x181c26,
      metalness: 0.82,
      roughness: 0.28
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.88
    });

    if (type === 'satellite') {
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), darkMat);
      const wings = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.048), primaryMat);
      const dish = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.025, 10), primaryMat);
      dish.position.y = -0.042;
      group.add(body, wings, dish);
    } else if (type === 'prism') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), primaryMat);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.007, 8, 28), glowMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.005, 8, 24), darkMat);
      ring2.rotation.x = Math.PI / 2;
      group.add(core, ring1, ring2);
    } else if (type === 'valkyrie') {
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 4), darkMat);
      hull.rotation.x = Math.PI / 2;
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.01, 0.045), primaryMat);
      wingL.position.set(0, 0, -0.015);
      const podL = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.09, 8), primaryMat);
      podL.rotation.x = Math.PI / 2;
      podL.position.set(-0.058, 0, -0.015);
      const podR = podL.clone();
      podR.position.x = 0.058;
      group.add(hull, wingL, podL, podR);
    } else if (type === 'crown') {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), primaryMat);
      const base = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.01, 8, 24), glowMat);
      base.rotation.x = Math.PI / 2;
      base.position.y = -0.02;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), darkMat);
      orb.position.y = -0.02;
      group.add(spire, base, orb);
    } else {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.145, 5), primaryMat);
      nose.rotation.x = Math.PI / 2;
      const delta = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.009, 0.065), darkMat);
      delta.position.z = -0.025;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.045, 0.05), primaryMat);
      fin.position.set(0, 0.02, -0.035);
      const thruster = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), glowMat);
      thruster.position.z = -0.07;
      group.add(nose, delta, fin, thruster);
    }

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.085, 0.098, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42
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
      this.cloudsEnabled = false; // OFF by default for 10/10 geographic clarity!
      this.isBossMode = false;
      this.interactive = true;

      // Smooth cinematic camera spherical coordinates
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

      // Pointer drag state
      this.isDragging = false;
      this.lastPointerPos = { x: 0, y: 0 };
      this.dragDistAccum = 0;
      this.raycaster = new THREE.Raycaster();
      this.mouseNDC = new THREE.Vector2(-99, -99);
      this.hoveredCountryId = null;
      this.lastHoverCheck = 0;

      // Dynamic 3D scene elements
      this.revealGroup = new THREE.Group();
      this.radarGroup = new THREE.Group();
      this.hoverGroup = new THREE.Group();
      this.previewGroup = new THREE.Group();
      this.particles = [];
      this.shockwaves = [];
      this.animatedArcs = []; // progressive draw-in geodesic laser tubes!
      this.avatars = new Map();
      this.screenPins = [];
      this.pinLayerEl = null;

      // Reveal canvas overlay for illuminating exact country interiors
      this.highlightCanvas = document.createElement('canvas');
      this.highlightCanvas.width = 2048;
      this.highlightCanvas.height = 1024;
      this.highlightCtx = this.highlightCanvas.getContext('2d');
      this.highlightTexture = null;

      this._initThree();
      this._initStarfieldAndRings();
      this._initGlobe();
      this._initReticle();
      this._initInput();
      this._animate();
    }

    _initThree() {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);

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

      // Clean high-clarity studio lighting (even illumination so dark hemisphere is still readable!)
      this.ambientLight = new THREE.AmbientLight(0xf6f8fc, 1.55);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.DirectionalLight(0xfff9ee, 0.85);
      this.sunLight.position.set(6, 5, 8);
      this.scene.add(this.sunLight);

      this.fillLight = new THREE.DirectionalLight(0x9ec5ff, 0.35);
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

    _initStarfieldAndRings() {
      const starCount = 1100;
      const positions = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const r = 28 + Math.random() * 65;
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
        new THREE.PointsMaterial({
          color: 0xe2e8f4,
          size: 0.14,
          transparent: true,
          opacity: 0.55,
          sizeAttenuation: true
        })
      );
      this.scene.add(this.starfield);

      // Subtle, tasteful orbital compass ring far enough to frame the planet without distraction
      this.orbitalRingGroup = new THREE.Group();
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(GLOBE_RADIUS * 1.28, GLOBE_RADIUS * 1.283, 128),
        new THREE.MeshBasicMaterial({
          color: 0xf2eee5,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.08
        })
      );
      ring1.rotation.x = Math.PI / 2;
      this.orbitalRingGroup.add(ring1);
      this.scene.add(this.orbitalRingGroup);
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

      // Clean subtle graticule grid
      ctx.strokeStyle = t.gridColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 15) {
        const x = ((lon + 180) / 360) * W;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let lat = -75; lat <= 75; lat += 15) {
        const y = ((90 - lat) / 180) * H;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();

      // Subtle Equator line
      ctx.strokeStyle = t.equatorColor;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.5);
      ctx.lineTo(W, H * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      const specCanvas = document.createElement('canvas');
      specCanvas.width = 1024;
      specCanvas.height = 512;
      const sctx = specCanvas.getContext('2d');
      sctx.fillStyle = '#484848';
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

      // Pass 1: High-contrast landmasses + gentle subtle alternating tone so neighboring countries stand out!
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

      // Specular land mask
      sctx.fillStyle = '#060606';
      for (const geom of this.worldMap.values()) {
        for (const rings of geom.polygons) {
          sctx.beginPath();
          traceCountry(sctx, 1024, 512, { polygons: [rings] });
          sctx.fill();
        }
      }

      // Pass 2: Ultra-crisp country borders & coastlines (ZERO text labels!)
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
        shininess: 14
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

      // Smooth Fresnel Atmosphere Halo
      this.atmoUniforms = {
        uColor: { value: new THREE.Vector3(...t.atmoColor) },
        uIntensity: { value: t.atmoIntensity }
      };
      this.atmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.125, 64, 48),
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
              float rim = pow(0.67 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
              gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.92));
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
        new THREE.RingGeometry(0.044, 0.054, 32),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
      );
      const innerDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.011, 16),
        new THREE.MeshBasicMaterial({ color: 0xff462a, side: THREE.DoubleSide })
      );
      const crossPts = [
        new THREE.Vector3(-0.082, 0, 0), new THREE.Vector3(-0.056, 0, 0),
        new THREE.Vector3(0.056, 0, 0), new THREE.Vector3(0.082, 0, 0),
        new THREE.Vector3(0, -0.082, 0), new THREE.Vector3(0, -0.056, 0),
        new THREE.Vector3(0, 0.056, 0), new THREE.Vector3(0, 0.082, 0)
      ];
      const cross = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(crossPts),
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
      );
      this.reticleGroup.add(outerRing, innerDot, cross);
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
      // Crisp bright gold-ivory outline when hovering over a country (zero name revealed!)
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 0.92
      });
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
          const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
          group.add(new THREE.LineLoop(lineGeo, material));
        }
      }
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
        this.atmoUniforms.uIntensity.value = 0.82;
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

    /**
     * Smooth, deliberate cinematic swoop toward (lat, lon)!
     */
    focusLatLon(lat, lon, dist = 3.75, slowCinematic = true) {
      this.autoSpin = false;
      this.velLat = 0;
      this.velLon = 0;
      this.camEaseSpeed = slowCinematic ? 2.6 : 6.5;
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
      this.camEaseSpeed = 3.6;
      this.targetCamDist = 5.1;
      this.targetCamLat = 24;
    }

    syncPlayers(players) {
      const activeIds = new Set(players.map((p) => p.id));
      for (const [id, av] of this.avatars.entries()) {
        if (!activeIds.has(id)) {
          this.scene.remove(av.mesh);
          this.avatars.delete(id);
        }
      }
      players.forEach((p, idx) => {
        const existing = this.avatars.get(p.id);
        if (existing && existing.modelType === p.avatar && existing.color === p.color) {
          existing.locked = Boolean(p.hasGuessed);
          return;
        }
        if (existing) this.scene.remove(existing.mesh);
        const mesh = buildAvatarMesh(p.avatar || 'interceptor', p.color || '#CCFF00');
        this.scene.add(mesh);
        this.avatars.set(p.id, {
          id: p.id,
          name: p.name,
          mesh,
          modelType: p.avatar || 'interceptor',
          color: p.color || '#CCFF00',
          orbitAngle: (idx * Math.PI * 2) / Math.max(1, players.length) + 0.5,
          orbitIncl: 0.32 + (idx % 3) * 0.34 * (idx % 2 === 0 ? 1 : -1),
          orbitRadius: GLOBE_RADIUS + 0.52 + (idx % 3) * 0.14,
          orbitSpeed: 0.26 + (idx % 3) * 0.08,
          locked: Boolean(p.hasGuessed),
          diveTarget: null
        });
      });
    }

    pulseAvatar(playerId, colorHex) {
      const av = this.avatars.get(playerId);
      if (!av) return;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.085, 24),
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
      this.shockwaves.push({ mesh: ring, age: 0, maxAge: 1.15, maxScale: 4.5, faceCam: true });
    }

    showOwnLockedPin(lat, lon, colorHex) {
      this.clearPreviewPin();
      const v = global.TBGeo.latLonToVec3(lat, lon, 1);
      const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.017, 0.24, 12),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#CCFF00') })
      );
      pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.12));
      pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        new THREE.MeshBasicMaterial({ color: 0xf6f8fc })
      );
      head.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.25));

      this.previewGroup.add(pillar, head);
      this._spawnSurfaceShockwave(lat, lon, colorHex || '#CCFF00', 1.1, 3.8);
    }

    clearPreviewPin() {
      this._clearGroup(this.previewGroup);
    }

    showRadarZone(centerLat, centerLon, radiusKm = 1350) {
      this.clearRadarZone();
      const angularRad = radiusKm / global.TBGeo.EARTH_RADIUS_KM;
      const ringR = GLOBE_RADIUS * Math.sin(angularRad);
      const liftR = GLOBE_RADIUS * Math.cos(angularRad) + 0.014;
      const normal = global.TBGeo.latLonToVec3(centerLat, centerLon, 1);
      const nVec = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(ringR * 0.96, ringR, 64),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
      );
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(ringR, 64),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true, opacity: 0.14, depthWrite: false })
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
      this.focusLatLon(centerLat, centerLon, 4.35, true);
    }

    clearRadarZone() {
      this._clearGroup(this.radarGroup);
    }

    clearRoundVisuals() {
      this._clearGroup(this.revealGroup);
      this.clearPreviewPin();
      this.clearRadarZone();
      this.animatedArcs = [];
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
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';

      let focusLat = 0, focusLon = 0, focusDist = 3.65;

      const countryGeom = question.countryId ? this.worldMap.get(question.countryId) : null;
      if (countryGeom) {
        this._paintCountryHighlight(
          countryGeom,
          question.targetType === 'country' ? '#CCFF00' : 'rgba(204,255,0,0.34)'
        );
        const borderMat = new THREE.LineBasicMaterial({
          color: question.targetType === 'country' ? 0xccff00 : 0xffb800,
          transparent: true,
          opacity: 0.98
        });
        this._addCountryLinesToGroup(countryGeom, this.revealGroup, GLOBE_RADIUS * 1.008, borderMat);
      }

      if (question.targetType === 'point' && question.lat != null && question.lon != null) {
        focusLat = question.lat;
        focusLon = question.lon;
        focusDist = 3.35;
        this._addTargetBeacon(question.lat, question.lon, question.answerTitle);
      } else if (countryGeom) {
        const cInfo = global.TBCountries.BY_ID.get(question.countryId);
        focusLat = cInfo && cInfo.capLat != null ? cInfo.capLat : countryGeom.center.lat;
        focusLon = cInfo && cInfo.capLon != null ? cInfo.capLon : countryGeom.center.lon;
        focusDist = countryGeom.totalArea > 80 ? 4.4 : countryGeom.totalArea > 15 ? 3.8 : 3.25;
        this._spawnSurfaceShockwave(focusLat, focusLon, '#CCFF00', 1.7, 5.6);
      }

      let anyBullseye = false;
      results.forEach((r, idx) => {
        if (r.timedOut || r.clickLat == null || r.clickLon == null) return;
        const pColor = r.color || '#FF462A';

        const av = this.avatars.get(r.playerId);
        if (av) {
          const vDive = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, GLOBE_RADIUS + 0.36);
          av.diveTarget = new THREE.Vector3(vDive.x, vDive.y, vDive.z);
        }

        const v = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, 1);
        const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

        const pillarH = r.bullseye ? 0.34 : 0.23;
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.009, 0.018, pillarH, 10),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor) })
        );
        pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH * 0.5));
        pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.032, 12, 12),
          new THREE.MeshBasicMaterial({ color: r.bullseye ? 0xccff00 : new THREE.Color(pColor) })
        );
        cap.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + pillarH));
        this.revealGroup.add(pillar, cap);
        this._spawnSurfaceShockwave(r.clickLat, r.clickLon, pColor, 1.35, 3.6);

        // Progressive animated 3D geodesic laser beam from click -> nearest border!
        if (r.distKm > 1 && r.nearestLat != null && r.nearestLon != null) {
          const arcPts = global.TBGeo.sampleGeodesicArc(
            r.clickLat, r.clickLon, r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.008, 48
          );
          const curve = new THREE.CatmullRomCurve3(arcPts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z)));
          const tubeGeo = new THREE.TubeGeometry(curve, 48, 0.01, 6, false);
          const totalIndices = tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count;
          tubeGeo.setDrawRange(0, 0);
          const tubeMesh = new THREE.Mesh(
            tubeGeo,
            new THREE.MeshBasicMaterial({ color: new THREE.Color(pColor), transparent: true, opacity: 0.94 })
          );
          this.revealGroup.add(tubeMesh);
          this.animatedArcs.push({
            geo: tubeGeo,
            totalIndices,
            age: -idx * 0.14,
            duration: 0.95,
            hitLat: r.nearestLat,
            hitLon: r.nearestLon,
            hitColor: pColor,
            impactSpawned: false
          });

          const nb = global.TBGeo.latLonToVec3(r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.012);
          const nbDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.023, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xccff00 })
          );
          nbDot.position.set(nb.x, nb.y, nb.z);
          this.revealGroup.add(nbDot);
        } else {
          anyBullseye = true;
          this._spawnFireworks(r.clickLat, r.clickLon, pColor);
        }

        const distTxt = r.bullseye ? 'BULLSEYE' : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
        this._addScreenPin(r.clickLat, r.clickLon, GLOBE_RADIUS + pillarH + 0.08, {
          name: r.name,
          sub: `${distTxt} • +${r.points}`,
          color: pColor,
          bullseye: r.bullseye
        });
      });

      if (anyBullseye) this._spawnFireworks(focusLat, focusLon, '#CCFF00');
      this.focusLatLon(focusLat, focusLon, focusDist, true);
    }

    _paintCountryHighlight(geom, fillStyle) {
      const ctx = this.highlightCtx;
      const W = this.highlightCanvas.width;
      const H = this.highlightCanvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.fillStyle = fillStyle;
      ctx.globalAlpha = 0.48;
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
        new THREE.CylinderGeometry(0.007, 0.022, 0.5, 12),
        new THREE.MeshBasicMaterial({ color: 0xccff00, transparent: true, opacity: 0.95 })
      );
      spire.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.25));
      spire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.054, 0),
        new THREE.MeshBasicMaterial({ color: 0xccff00 })
      );
      diamond.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.52));

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.032, 0.068, 32),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide })
      );
      baseRing.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.008));
      baseRing.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

      this.revealGroup.add(spire, diamond, baseRing);
      this._spawnSurfaceShockwave(lat, lon, '#CCFF00', 1.75, 6.2);
      this._addScreenPin(lat, lon, GLOBE_RADIUS + 0.58, {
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

    _spawnSurfaceShockwave(lat, lon, colorHex, maxAge = 1.4, maxScale = 4.4) {
      const v = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS * 1.01);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.03, 0.048, 32),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92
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
      const count = 56;
      const positions = new Float32Array(count * 3);
      const velocities = [];
      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;
        const rand = new THREE.Vector3(
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5,
          (Math.random() - 0.5) * 1.5
        );
        velocities.push(normal.clone().multiplyScalar(0.75 + Math.random() * 0.95).add(rand).multiplyScalar(0.72));
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pts = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ color: new THREE.Color(colorHex), size: 0.055, transparent: true, opacity: 1 })
      );
      this.scene.add(pts);
      this.particles.push({ mesh: pts, velocities, age: 0, maxAge: 1.85 });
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
        this.targetCamLon += dt * 5.2;
      } else if (!this.isDragging) {
        this.targetCamLon += this.velLon;
        this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + this.velLat));
        this.velLon *= 0.91;
        this.velLat *= 0.91;
      }

      // Smooth exponential camera damping (slower & cinematic during reveals!)
      const alpha = 1 - Math.exp(-this.camEaseSpeed * dt);
      this.camLat += (this.targetCamLat - this.camLat) * alpha;
      this.camLon += (this.targetCamLon - this.camLon) * alpha;
      this.camDist += (this.targetCamDist - this.camDist) * alpha;

      const camPos = global.TBGeo.latLonToVec3(this.camLat, this.camLon, this.camDist);
      this.camera.position.set(camPos.x, camPos.y, camPos.z);
      this.camera.lookAt(0, 0, 0);

      if (this.cloudMesh && this.cloudsEnabled) this.cloudMesh.rotation.y += dt * 0.01;
      if (this.orbitalRingGroup) this.orbitalRingGroup.rotation.y += dt * 0.025;
      if (this.starfield) this.starfield.rotation.y -= dt * 0.0025;
      if (this.reticleGroup && this.reticleGroup.visible) this.reticleGroup.children[0].rotation.z += dt * 1.1;

      // Progressive geodesic laser arc tracing animation!
      for (const arc of this.animatedArcs) {
        if (arc.age >= arc.duration) continue;
        arc.age += dt;
        const p = Math.max(0, Math.min(1, arc.age / arc.duration));
        const eased = 1 - Math.pow(1 - p, 3);
        const count = Math.floor(eased * arc.totalIndices);
        arc.geo.setDrawRange(0, count);
        if (p >= 1 && !arc.impactSpawned) {
          arc.impactSpawned = true;
          this._spawnSurfaceShockwave(arc.hitLat, arc.hitLon, arc.hitColor, 1.0, 2.8);
        }
      }

      // Smooth 3D orbital player ships
      for (const av of this.avatars.values()) {
        if (av.diveTarget) {
          av.mesh.position.lerp(av.diveTarget, Math.min(1, dt * 2.8));
          av.mesh.lookAt(0, 0, 0);
        } else {
          av.orbitAngle += dt * av.orbitSpeed * (av.locked ? 1.55 : 1.0);
          const r = av.orbitRadius + (av.locked ? 0.12 : 0);
          const x0 = Math.cos(av.orbitAngle) * r;
          const z0 = Math.sin(av.orbitAngle) * r;
          const y = Math.sin(av.orbitAngle) * Math.sin(av.orbitIncl) * r;
          const z = z0 * Math.cos(av.orbitIncl);
          const nextPos = new THREE.Vector3(x0, y, z);
          const prevPos = av.mesh.position.clone();
          av.mesh.position.lerp(nextPos, Math.min(1, dt * 4.5));
          if (prevPos.lengthSq() > 0.01) av.mesh.lookAt(nextPos.clone().add(nextPos.clone().sub(prevPos)));
        }
      }

      // Update shockwaves
      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.age += dt;
        const p = sw.age / sw.maxAge;
        if (p >= 1) {
          this.scene.remove(sw.mesh);
          sw.mesh.geometry.dispose();
          sw.mesh.material.dispose();
          this.shockwaves.splice(i, 1);
        } else {
          const ease = 1 - Math.pow(1 - p, 3);
          sw.mesh.scale.setScalar(1 + ease * sw.maxScale);
          sw.mesh.material.opacity = (1 - p) * 0.85;
          if (sw.faceCam) sw.mesh.lookAt(this.camera.position);
        }
      }

      // Update fireworks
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
      for (let x = 28; x < W; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 28; y < H; y += 28) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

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

      ctx.fillStyle = 'rgba(204, 255, 0, 0.22)';
      ctx.strokeStyle = '#CCFF00';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(204, 255, 0, 0.45)';
      ctx.shadowBlur = 10;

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
