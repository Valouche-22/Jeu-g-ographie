// ============================================================================
// TERRA BREAKER 3D — Three.js 3D Globe, GLSL Shaders, Procedural Cartography,
// 3D Country Illumination, Geodesic Laser Arcs, Radar & 3D Player Avatars
// ============================================================================
(function (global) {
  'use strict';

  const GLOBE_RADIUS = 2.0;

  const THEMES = {
    obsidian: {
      name: 'OBSIDIENNE',
      oceanTop: '#0B0E14',
      oceanMid: '#07090D',
      gridColor: 'rgba(242, 238, 229, 0.055)',
      equatorColor: 'rgba(255, 59, 29, 0.26)',
      landFill: '#1B1F27',
      landGlow: 'rgba(242, 238, 229, 0.14)',
      borderStroke: 'rgba(242, 238, 229, 0.30)',
      coastStroke: 'rgba(242, 238, 229, 0.56)',
      atmoColor: [0.95, 0.92, 0.85],
      atmoIntensity: 0.52,
      bgHex: 0x07080b,
      specularHex: 0x1a2230
    },
    ivory: {
      name: 'ATLAS IVOIRE',
      oceanTop: '#161C26',
      oceanMid: '#10151D',
      gridColor: 'rgba(242, 238, 229, 0.08)',
      equatorColor: 'rgba(255, 59, 29, 0.35)',
      landFill: '#D4CCC0',
      landGlow: 'rgba(255, 250, 240, 0.25)',
      borderStroke: 'rgba(20, 22, 28, 0.55)',
      coastStroke: 'rgba(15, 18, 24, 0.85)',
      atmoColor: [0.98, 0.94, 0.84],
      atmoIntensity: 0.45,
      bgHex: 0x0b0e14,
      specularHex: 0x263244
    },
    nocturne: {
      name: 'RADAR NOCTURNE',
      oceanTop: '#040B14',
      oceanMid: '#02060C',
      gridColor: 'rgba(120, 255, 214, 0.065)',
      equatorColor: 'rgba(204, 255, 0, 0.28)',
      landFill: '#0E202B',
      landGlow: 'rgba(0, 229, 160, 0.20)',
      borderStroke: 'rgba(120, 255, 214, 0.28)',
      coastStroke: 'rgba(150, 255, 220, 0.58)',
      atmoColor: [0.22, 0.95, 0.72],
      atmoIntensity: 0.58,
      bgHex: 0x03060a,
      specularHex: 0x0c2c38
    }
  };

  const AVATAR_MODELS = [
    { id: 'interceptor', name: 'INTERCEPTOR', desc: 'Chasseur delta orbital' },
    { id: 'satellite', name: 'SATELLITE', desc: 'Sonde tactique à panneaux' },
    { id: 'prism', name: 'PRISME', desc: 'Noyau cristallin rotatif' },
    { id: 'valkyrie', name: 'VALKYRIE', desc: 'Croiseur double-nacelle' },
    { id: 'crown', name: 'TITAN', desc: 'Flèche de champion dorée' }
  ];

  const PLAYER_COLORS = [
    { id: 'volt', hex: '#CCFF00', name: 'Volt' },
    { id: 'vermilion', hex: '#FF3B1D', name: 'Vermillon' },
    { id: 'cobalt', hex: '#3B82FF', name: 'Cobalt' },
    { id: 'amber', hex: '#FFB800', name: 'Solaire' },
    { id: 'magenta', hex: '#FF2A85', name: 'Magenta' }
  ];

  function buildAvatarMesh(type, colorHex) {
    const group = new THREE.Group();
    const primaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      emissive: new THREE.Color(colorHex),
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.25
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x161920,
      metalness: 0.8,
      roughness: 0.3
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex),
      transparent: true,
      opacity: 0.88
    });

    if (type === 'satellite') {
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), darkMat);
      const wingGeo = new THREE.BoxGeometry(0.18, 0.008, 0.048);
      const wings = new THREE.Mesh(wingGeo, primaryMat);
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
      // interceptor (default)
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

    // Subtle beacon halo around each drone
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.085, 0.098, 24),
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
      this.themeKey = 'obsidian';
      this.cloudsEnabled = true;
      this.isBossMode = false;
      this.interactive = true;

      // Camera spherical coordinates (relative to globe center)
      this.camLat = 26;
      this.camLon = 12;
      this.camDist = 5.4;
      this.targetCamLat = 26;
      this.targetCamLon = 12;
      this.targetCamDist = 5.4;
      this.velLat = 0;
      this.velLon = 0;
      this.autoSpin = true;

      // Pointer drag state
      this.isDragging = false;
      this.pointerDownPos = { x: 0, y: 0 };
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
      this.avatars = new Map(); // playerId -> { mesh, trail, color, modelType, orbitAngle, orbitIncl, orbitSpeed, diveTarget, state }
      this.screenPins = []; // { lat, lon, altitude, el }
      this.pinLayerEl = null;

      // Reveal canvas overlay for illuminating exact country interiors on the sphere!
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
      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 200);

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

      // HTML floating 3D-projected pin overlay
      this.pinLayerEl = document.createElement('div');
      this.pinLayerEl.className = 'globe-pin-layer';
      this.container.appendChild(this.pinLayerEl);

      // Crisp studio + orbital lighting
      this.ambientLight = new THREE.AmbientLight(0xf2eee5, 1.35);
      this.scene.add(this.ambientLight);

      this.sunLight = new THREE.DirectionalLight(0xfff6e5, 1.05);
      this.sunLight.position.set(7, 5, 8);
      this.scene.add(this.sunLight);

      this.rimLight = new THREE.DirectionalLight(0xff5233, 0.45);
      this.rimLight.position.set(-7, -3, -6);
      this.scene.add(this.rimLight);

      // Root globe group (never rotates itself so lat/lon math stays pure!)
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
      // Multi-depth crisp starfield
      const starCount = 1600;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      for (let i = 0; i < starCount; i++) {
        const r = 24 + Math.random() * 65;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

        const tint = Math.random();
        if (tint < 0.72) {
          colors[i * 3] = 0.94; colors[i * 3 + 1] = 0.92; colors[i * 3 + 2] = 0.88;
        } else if (tint < 0.88) {
          colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.65; colors[i * 3 + 2] = 0.45;
        } else {
          colors[i * 3] = 0.82; colors[i * 3 + 1] = 1.0; colors[i * 3 + 2] = 0.55;
        }
      }
      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const starMat = new THREE.PointsMaterial({
        size: 0.16,
        vertexColors: true,
        transparent: true,
        opacity: 0.75,
        sizeAttenuation: true
      });
      this.starfield = new THREE.Points(starGeo, starMat);
      this.scene.add(this.starfield);

      // Tactical Swiss Cartographic Orbital Telemetry Rings (unique DA signature!)
      this.orbitalRingGroup = new THREE.Group();
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(GLOBE_RADIUS * 1.24, GLOBE_RADIUS * 1.244, 128),
        new THREE.MeshBasicMaterial({
          color: 0xf2eee5,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.11
        })
      );
      ring1.rotation.x = Math.PI / 2;

      const ring2 = new THREE.Mesh(
        new THREE.RingGeometry(GLOBE_RADIUS * 1.34, GLOBE_RADIUS * 1.343, 128),
        new THREE.MeshBasicMaterial({
          color: 0xff3b1d,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.14
        })
      );
      ring2.rotation.x = Math.PI / 2.35;
      ring2.rotation.y = 0.45;

      // Dashed tick marks on equatorial telemetry ring
      const tickPts = [];
      for (let deg = 0; deg < 360; deg += 10) {
        const rad = (deg * Math.PI) / 180;
        const rIn = GLOBE_RADIUS * 1.215;
        const rOut = deg % 30 === 0 ? GLOBE_RADIUS * 1.265 : GLOBE_RADIUS * 1.24;
        tickPts.push(
          new THREE.Vector3(Math.cos(rad) * rIn, 0, Math.sin(rad) * rIn),
          new THREE.Vector3(Math.cos(rad) * rOut, 0, Math.sin(rad) * rOut)
        );
      }
      const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPts);
      const tickMat = new THREE.LineBasicMaterial({
        color: 0xf2eee5,
        transparent: true,
        opacity: 0.18
      });
      this.eqTicks = new THREE.LineSegments(tickGeo, tickMat);

      this.orbitalRingGroup.add(ring1, ring2, this.eqTicks);
      this.scene.add(this.orbitalRingGroup);
    }

    _bakeWorldTextures(themeKey) {
      const t = THEMES[themeKey] || THEMES.obsidian;
      const W = 4096;
      const H = 2048;

      const mapCanvas = document.createElement('canvas');
      mapCanvas.width = W;
      mapCanvas.height = H;
      const ctx = mapCanvas.getContext('2d');

      // Subtle ocean vertical gradient
      const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
      oceanGrad.addColorStop(0, t.oceanTop);
      oceanGrad.addColorStop(0.5, t.oceanMid);
      oceanGrad.addColorStop(1, t.oceanTop);
      ctx.fillStyle = oceanGrad;
      ctx.fillRect(0, 0, W, H);

      // Technical lat/lon graticule grid (every 15 deg)
      ctx.strokeStyle = t.gridColor;
      ctx.lineWidth = 1.4;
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

      // Subtle Equator & Tropics lines
      ctx.strokeStyle = t.equatorColor;
      ctx.lineWidth = 2.0;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.5);
      ctx.lineTo(W, H * 0.5);
      ctx.stroke();
      ctx.setLineDash([]);

      // Also build specular mask (oceans slightly reflective, land matte)
      const specCanvas = document.createElement('canvas');
      specCanvas.width = 1024;
      specCanvas.height = 512;
      const sctx = specCanvas.getContext('2d');
      sctx.fillStyle = '#555555';
      sctx.fillRect(0, 0, 1024, 512);

      // Helper to trace a country's rings safely without antimeridian horizontal streaks
      const traceCountry = (c, scaleX, scaleY, geom) => {
        for (const rings of geom.polygons) {
          for (const ring of rings) {
            if (ring.length < 3) continue;
            // Draw ring with antimeridian split handling
            let prevLon = ring[0][0];
            c.moveTo(((prevLon + 180) / 360) * scaleX, ((90 - ring[0][1]) / 180) * scaleY);
            for (let i = 1; i < ring.length; i++) {
              const lon = ring[i][0];
              const lat = ring[i][1];
              const x = ((lon + 180) / 360) * scaleX;
              const y = ((90 - lat) / 180) * scaleY;
              if (Math.abs(lon - prevLon) > 180) {
                c.moveTo(x, y);
              } else {
                c.lineTo(x, y);
              }
              prevLon = lon;
            }
          }
        }
      };

      // Pass 1: Subtle coastal outer halo + land fill
      ctx.save();
      ctx.fillStyle = t.landFill;
      ctx.strokeStyle = t.landGlow;
      ctx.lineWidth = 5;
      ctx.lineJoin = 'round';
      for (const geom of this.worldMap.values()) {
        // Fill polygons per ring with evenodd for holes (Lesotho, etc.)
        for (const rings of geom.polygons) {
          ctx.beginPath();
          for (const ring of rings) {
            if (ring.length < 3) continue;
            // Unwrap ring around first point, then draw shifted copies if crossing ±180
            let prevLon = ring[0][0];
            let shift = 0;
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
      ctx.restore();

      // Specular land mask (matte black on land)
      sctx.fillStyle = '#080808';
      for (const geom of this.worldMap.values()) {
        for (const rings of geom.polygons) {
          sctx.beginPath();
          traceCountry(sctx, 1024, 512, { polygons: [rings] });
          sctx.fill();
        }
      }

      // Pass 2: Crisp vector country borders (ZERO labels!)
      ctx.save();
      ctx.strokeStyle = t.borderStroke;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const geom of this.worldMap.values()) {
        traceCountry(ctx, W, H, geom);
      }
      ctx.stroke();
      ctx.restore();

      // Subtle coastline sheen pass
      ctx.save();
      ctx.strokeStyle = t.coastStroke;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (const geom of this.worldMap.values()) {
        traceCountry(ctx, W, H, geom);
      }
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
      ctx.clearRect(0, 0, W, H);
      // Soft procedural wispy atmospheric cloud bands
      for (let i = 0; i < 190; i++) {
        const x = Math.random() * W;
        const y = 40 + Math.random() * (H - 80);
        const rx = 28 + Math.random() * 95;
        const ry = 8 + Math.random() * 24;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, rx);
        grad.addColorStop(0, 'rgba(242, 238, 229, 0.11)');
        grad.addColorStop(0.55, 'rgba(242, 238, 229, 0.04)');
        grad.addColorStop(1, 'rgba(242, 238, 229, 0)');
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

      const sphereGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64);
      this.earthMat = new THREE.MeshPhongMaterial({
        map: mapTex,
        specularMap: specTex,
        specular: new THREE.Color(t.specularHex),
        shininess: 18
      });
      this.earthMesh = new THREE.Mesh(sphereGeo, this.earthMat);
      this.scene.add(this.earthMesh);

      // Country interior highlight overlay sphere (for full-country glowing fill on reveal!)
      this.highlightTexture = new THREE.CanvasTexture(this.highlightCanvas);
      this.highlightTexture.anisotropy = 4;
      this.highlightMat = new THREE.MeshBasicMaterial({
        map: this.highlightTexture,
        transparent: true,
        opacity: 0.92,
        depthWrite: false
      });
      this.highlightMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.0025, 96, 64),
        this.highlightMat
      );
      this.scene.add(this.highlightMesh);

      // Procedural atmospheric cloud layer
      this.cloudMesh = new THREE.Mesh(
        new THREE.SphereGeometry(GLOBE_RADIUS * 1.012, 64, 48),
        new THREE.MeshBasicMaterial({
          map: this._bakeCloudTexture(),
          transparent: true,
          opacity: 0.45,
          depthWrite: false
        })
      );
      this.scene.add(this.cloudMesh);

      // Custom GLSL Fresnel Atmosphere Rim Shader!
      const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.13, 64, 48);
      this.atmoUniforms = {
        uColor: { value: new THREE.Vector3(...t.atmoColor) },
        uIntensity: { value: t.atmoIntensity },
        uTime: { value: 0 }
      };
      this.atmoMat = new THREE.ShaderMaterial({
        uniforms: this.atmoUniforms,
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vPositionNormal;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vPositionNormal = normalize((modelViewMatrix * vec4(position, 1.0)).xyz);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uIntensity;
          varying vec3 vNormal;
          varying vec3 vPositionNormal;
          void main() {
            float rim = pow(0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.2);
            gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.95));
          }
        `,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false
      });
      this.atmoMesh = new THREE.Mesh(atmoGeo, this.atmoMat);
      this.scene.add(this.atmoMesh);
    }

    _initReticle() {
      // 3D Tactical Laser Reticle sitting flush on the curved globe surface
      this.reticleGroup = new THREE.Group();
      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.048, 0.056, 32),
        new THREE.MeshBasicMaterial({ color: 0xff3b1d, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
      );
      const innerDot = new THREE.Mesh(
        new THREE.CircleGeometry(0.012, 16),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide })
      );
      // 4 crisp tactical crosshair ticks
      const crossPts = [
        new THREE.Vector3(-0.085, 0, 0), new THREE.Vector3(-0.058, 0, 0),
        new THREE.Vector3(0.058, 0, 0), new THREE.Vector3(0.085, 0, 0),
        new THREE.Vector3(0, -0.085, 0), new THREE.Vector3(0, -0.058, 0),
        new THREE.Vector3(0, 0.058, 0), new THREE.Vector3(0, 0.085, 0)
      ];
      const cross = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(crossPts),
        new THREE.LineBasicMaterial({ color: 0xf2eee5, transparent: true, opacity: 0.85 })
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
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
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

          // Scale rotation speed smoothly by zoom distance so zoomed-in precision feels effortless!
          const zoomScale = Math.max(0.14, (this.camDist - GLOBE_RADIUS) / 3.8);
          const dLon = -dx * 0.24 * zoomScale;
          const dLat = dy * 0.22 * zoomScale;
          this.targetCamLon += dLon;
          this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + dLat));
          this.velLon = dLon * 0.45;
          this.velLat = dLat * 0.45;
        }
        this._updateHoverRaycast();
      });

      dom.addEventListener('pointerup', (e) => {
        if (!this.isDragging) return;
        this.isDragging = false;
        try { dom.releasePointerCapture(e.pointerId); } catch {}
        updateNDC(e.clientX, e.clientY);

        // Clean click (< 7px movement) -> submit coordinate!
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
          const delta = Math.sign(e.deltaY) * 0.34;
          this.targetCamDist = Math.max(2.42, Math.min(7.8, this.targetCamDist + delta));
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

      if (this.callbacks.onHoverCoords) {
        this.callbacks.onHoverCoords(hit.lat, hit.lon);
      }

      if (this.interactive) {
        const surfacePos = hit.point.clone().normalize().multiplyScalar(GLOBE_RADIUS * 1.006);
        this.reticleGroup.position.copy(surfacePos);
        this.reticleGroup.lookAt(surfacePos.clone().multiplyScalar(2));
        // Scale reticle slightly with zoom distance so it stays crisp
        const s = Math.max(0.32, (this.camDist - GLOBE_RADIUS) / 3.4);
        this.reticleGroup.scale.setScalar(s);
        this.reticleGroup.visible = true;

        // Throttled tactile country border highlight on hover (NO NAME EVER!)
        const now = performance.now();
        if (!this.isDragging && now - this.lastHoverCheck > 85) {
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
      const mat = new THREE.LineBasicMaterial({
        color: 0xf2eee5,
        transparent: true,
        opacity: 0.65
      });
      this._addCountryLinesToGroup(geom, this.hoverGroup, GLOBE_RADIUS * 1.005, mat);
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

    /**
     * Switch visual globe theme cleanly on the fly!
     */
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
      this.cloudsEnabled = enabled;
      if (this.cloudMesh) this.cloudMesh.visible = enabled;
    }

    setBossVisuals(active) {
      this.isBossMode = active;
      const t = THEMES[this.themeKey];
      if (active) {
        this.atmoUniforms.uColor.value.set(1.0, 0.23, 0.11);
        this.atmoUniforms.uIntensity.value = 0.85;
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
     * Smoothly swoop camera toward (lat, lon) with shortest longitudinal wrap!
     */
    focusLatLon(lat, lon, dist = 3.85) {
      this.autoSpin = false;
      this.velLat = 0;
      this.velLon = 0;
      this.targetCamLat = Math.max(-78, Math.min(78, lat));
      // Shortest angular path for longitude
      let diff = ((lon - this.targetCamLon + 540) % 360) - 180;
      this.targetCamLon += diff;
      if (dist) this.targetCamDist = dist;
    }

    resetOverview() {
      this.targetCamDist = 5.2;
      this.targetCamLat = 24;
    }

    /**
     * Synchronize orbiting 3D player avatars around the globe!
     */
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
          orbitIncl: 0.35 + (idx % 3) * 0.38 * (idx % 2 === 0 ? 1 : -1),
          orbitRadius: GLOBE_RADIUS + 0.42 + (idx % 3) * 0.14,
          orbitSpeed: 0.38 + (idx % 3) * 0.11,
          locked: Boolean(p.hasGuessed),
          diveTarget: null
        });
      });
    }

    /**
     * Emit an orbital pulse wave from a player's 3D ship (used when locking in or sending an emote!).
     */
    pulseAvatar(playerId, colorHex) {
      const av = this.avatars.get(playerId);
      if (!av) return;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.085, 24),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex || av.color),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95
        })
      );
      ring.position.copy(av.mesh.position);
      ring.lookAt(this.camera.position);
      this.scene.add(ring);
      this.shockwaves.push({ mesh: ring, age: 0, maxAge: 0.9, maxScale: 4.5, faceCam: true });
    }

    /**
     * Place local player's own temporary locked pin immediately (only shown to THEM while waiting!).
     */
    showOwnLockedPin(lat, lon, colorHex) {
      this.clearPreviewPin();
      const v = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS * 1.005);
      const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.016, 0.24, 10),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex || '#CCFF00') })
      );
      pillar.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.12));
      pillar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const head = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.036, 0),
        new THREE.MeshBasicMaterial({ color: 0xf2eee5 })
      );
      head.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.25));

      this.previewGroup.add(pillar, head);
      this._spawnSurfaceShockwave(lat, lon, colorHex || '#CCFF00', 0.85, 3.8);
    }

    clearPreviewPin() {
      this._clearGroup(this.previewGroup);
    }

    /**
     * Show 3D Orbital Radar Zone around target (offset slightly so it's a tactical clue, not a spoiler!).
     */
    showRadarZone(centerLat, centerLon, radiusKm = 1350) {
      this.clearRadarZone();
      const angularRad = radiusKm / global.TBGeo.EARTH_RADIUS_KM;
      const ringR = GLOBE_RADIUS * Math.sin(angularRad);
      const liftR = GLOBE_RADIUS * Math.cos(angularRad) + 0.012;

      const normal = global.TBGeo.latLonToVec3(centerLat, centerLon, 1);
      const nVec = new THREE.Vector3(normal.x, normal.y, normal.z).normalize();

      const outer = new THREE.Mesh(
        new THREE.RingGeometry(ringR * 0.96, ringR, 64),
        new THREE.MeshBasicMaterial({
          color: 0xccff00,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.92
        })
      );
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(ringR, 64),
        new THREE.MeshBasicMaterial({
          color: 0xccff00,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.14,
          depthWrite: false
        })
      );
      const mid = new THREE.Mesh(
        new THREE.RingGeometry(ringR * 0.48, ringR * 0.5, 48),
        new THREE.MeshBasicMaterial({
          color: 0xccff00,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.45
        })
      );

      const holder = new THREE.Group();
      holder.add(fill, outer, mid);
      holder.position.copy(nVec.clone().multiplyScalar(liftR));
      holder.lookAt(nVec.clone().multiplyScalar(liftR * 2));
      this.radarGroup.add(holder);

      this.focusLatLon(centerLat, centerLon, 4.4);
    }

    clearRadarZone() {
      this._clearGroup(this.radarGroup);
    }

    /**
     * Clear all reveal markers, arcs, country glow, and floating labels for a fresh round!
     */
    clearRoundVisuals() {
      this._clearGroup(this.revealGroup);
      this.clearPreviewPin();
      this.clearRadarZone();
      this.highlightCtx.clearRect(0, 0, this.highlightCanvas.width, this.highlightCanvas.height);
      this.highlightTexture.needsUpdate = true;
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';
      for (const av of this.avatars.values()) {
        av.diveTarget = null;
      }
    }

    /**
     * FULL SYNCHRONIZED REVEAL RENDER:
     * Illuminates the exact country polygon (or target monument beacon), dives 3D player ships,
     * drops colored beacons, draws 3D geodesic laser arcs to nearest border points,
     * spawns shockwaves + fireworks on Bullseye, and focuses camera smoothly!
     */
    renderReveal({ question, results }) {
      this.clearPreviewPin();
      this.clearRadarZone();
      this._clearGroup(this.revealGroup);
      this.screenPins = [];
      if (this.pinLayerEl) this.pinLayerEl.innerHTML = '';

      let focusLat = 0;
      let focusLon = 0;
      let focusDist = 3.55;

      // 1. Illuminate target country polygon OR target monument/capital point
      const countryGeom = question.countryId ? this.worldMap.get(question.countryId) : null;
      if (countryGeom) {
        this._paintCountryHighlight(countryGeom, question.targetType === 'country' ? '#CCFF00' : 'rgba(204,255,0,0.28)');
        const borderMat = new THREE.LineBasicMaterial({
          color: question.targetType === 'country' ? 0xccff00 : 0xf5a623,
          transparent: true,
          opacity: 0.98
        });
        this._addCountryLinesToGroup(countryGeom, this.revealGroup, GLOBE_RADIUS * 1.007, borderMat);
      }

      if (question.targetType === 'point' && question.lat != null && question.lon != null) {
        focusLat = question.lat;
        focusLon = question.lon;
        focusDist = 3.25;
        this._addTargetBeacon(question.lat, question.lon, question.answerTitle);
      } else if (countryGeom) {
        // Prefer mainland center if mainBox exists
        const cInfo = global.TBCountries.BY_ID.get(question.countryId);
        if (cInfo && cInfo.capLat != null) {
          focusLat = cInfo.capLat;
          focusLon = cInfo.capLon;
        } else {
          focusLat = countryGeom.center.lat;
          focusLon = countryGeom.center.lon;
        }
        focusDist = countryGeom.totalArea > 80 ? 4.35 : countryGeom.totalArea > 15 ? 3.7 : 3.2;
        this._spawnSurfaceShockwave(focusLat, focusLon, '#CCFF00', 1.4, 5.5);
      }

      // 2. Render EVERY player's guess beacon + 3D geodesic laser arc + avatar dive!
      let anyBullseye = false;
      for (const r of results) {
        if (r.timedOut || r.clickLat == null || r.clickLon == null) continue;
        const pColor = r.color || '#FF3B1D';

        // Dive player's 3D orbital ship toward their click!
        const av = this.avatars.get(r.playerId);
        if (av) {
          const vDive = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, GLOBE_RADIUS + 0.34);
          av.diveTarget = new THREE.Vector3(vDive.x, vDive.y, vDive.z);
        }

        // Beacon pillar at click location
        const v = global.TBGeo.latLonToVec3(r.clickLat, r.clickLon, 1);
        const normal = new THREE.Vector3(v.x, v.y, v.z).normalize();

        const pillarH = r.bullseye ? 0.32 : 0.22;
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
        this._spawnSurfaceShockwave(r.clickLat, r.clickLon, pColor, 1.1, 3.6);

        // 3D Geodesic Laser Arc to exact nearest point on country border (or exact monument/capital!)
        if (r.distKm > 1 && r.nearestLat != null && r.nearestLon != null) {
          const arcPts = global.TBGeo.sampleGeodesicArc(
            r.clickLat,
            r.clickLon,
            r.nearestLat,
            r.nearestLon,
            GLOBE_RADIUS * 1.008,
            44
          );
          const vecs = arcPts.map((pt) => new THREE.Vector3(pt.x, pt.y, pt.z));
          const curve = new THREE.CatmullRomCurve3(vecs);
          const tubeGeo = new THREE.TubeGeometry(curve, 40, 0.009, 6, false);
          const tubeMat = new THREE.MeshBasicMaterial({
            color: new THREE.Color(pColor),
            transparent: true,
            opacity: 0.92
          });
          this.revealGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

          // Dot at nearest border contact point
          const nb = global.TBGeo.latLonToVec3(r.nearestLat, r.nearestLon, GLOBE_RADIUS * 1.012);
          const nbDot = new THREE.Mesh(
            new THREE.SphereGeometry(0.022, 10, 10),
            new THREE.MeshBasicMaterial({ color: 0xccff00 })
          );
          nbDot.position.set(nb.x, nb.y, nb.z);
          this.revealGroup.add(nbDot);
        } else {
          anyBullseye = true;
          this._spawnFireworks(r.clickLat, r.clickLon, pColor);
        }

        // Screen-projected floating tag
        const distTxt = r.bullseye ? 'BULLSEYE!' : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
        this._addScreenPin(r.clickLat, r.clickLon, GLOBE_RADIUS + pillarH + 0.08, {
          name: r.name,
          sub: `${distTxt} • +${r.points}`,
          color: pColor,
          bullseye: r.bullseye
        });
      }

      if (anyBullseye) {
        this._spawnFireworks(focusLat, focusLon, '#CCFF00');
      }

      this.focusLatLon(focusLat, focusLon, focusDist);
    }

    _paintCountryHighlight(geom, fillStyle) {
      const ctx = this.highlightCtx;
      const W = this.highlightCanvas.width;
      const H = this.highlightCanvas.height;
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.fillStyle = fillStyle;
      ctx.globalAlpha = 0.42;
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

      // Tall luminous orbital target spire
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.022, 0.48, 12),
        new THREE.MeshBasicMaterial({ color: 0xccff00, transparent: true, opacity: 0.92 })
      );
      spire.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.24));
      spire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);

      const diamond = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.052, 0),
        new THREE.MeshBasicMaterial({ color: 0xccff00 })
      );
      diamond.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.50));

      const baseRing = new THREE.Mesh(
        new THREE.RingGeometry(0.03, 0.065, 32),
        new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide })
      );
      baseRing.position.copy(normal.clone().multiplyScalar(GLOBE_RADIUS * 1.008));
      baseRing.lookAt(normal.clone().multiplyScalar(GLOBE_RADIUS * 2));

      this.revealGroup.add(spire, diamond, baseRing);
      this._spawnSurfaceShockwave(lat, lon, '#CCFF00', 1.5, 6.0);
      this._addScreenPin(lat, lon, GLOBE_RADIUS + 0.56, {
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

    _spawnSurfaceShockwave(lat, lon, colorHex, maxAge = 1.2, maxScale = 4.2) {
      const v = global.TBGeo.latLonToVec3(lat, lon, GLOBE_RADIUS * 1.01);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.032, 0.048, 32),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(colorHex),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.95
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
      const count = 48;
      const positions = new Float32Array(count * 3);
      const velocities = [];
      for (let i = 0; i < count; i++) {
        positions[i * 3] = origin.x;
        positions[i * 3 + 1] = origin.y;
        positions[i * 3 + 2] = origin.z;
        const rand = new THREE.Vector3(
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 1.6,
          (Math.random() - 0.5) * 1.6
        );
        const vel = normal.clone().multiplyScalar(0.75 + Math.random() * 0.95).add(rand).multiplyScalar(0.8);
        velocities.push(vel);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: new THREE.Color(colorHex),
        size: 0.055,
        transparent: true,
        opacity: 1
      });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this.particles.push({ mesh: pts, velocities, age: 0, maxAge: 1.45 });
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

      // Auto gentle orbital pan in lobby / attract mode
      if (this.autoSpin) {
        this.targetCamLon += dt * 7.5;
      } else if (!this.isDragging) {
        this.targetCamLon += this.velLon;
        this.targetCamLat = Math.max(-83, Math.min(83, this.targetCamLat + this.velLat));
        this.velLon *= 0.90;
        this.velLat *= 0.90;
      }

      // Smooth damped camera interpolation
      const lerpFactor = 1 - Math.pow(0.0008, dt);
      this.camLat += (this.targetCamLat - this.camLat) * lerpFactor;
      this.camLon += (this.targetCamLon - this.camLon) * lerpFactor;
      this.camDist += (this.targetCamDist - this.camDist) * lerpFactor;

      const camPos = global.TBGeo.latLonToVec3(this.camLat, this.camLon, this.camDist);
      this.camera.position.set(camPos.x, camPos.y, camPos.z);
      this.camera.lookAt(0, 0, 0);

      // Gentle ambient motion
      if (this.cloudMesh && this.cloudsEnabled) {
        this.cloudMesh.rotation.y += dt * 0.012;
      }
      if (this.orbitalRingGroup) {
        this.orbitalRingGroup.rotation.y += dt * 0.04;
      }
      if (this.starfield) {
        this.starfield.rotation.y -= dt * 0.004;
      }
      if (this.reticleGroup && this.reticleGroup.visible) {
        this.reticleGroup.children[0].rotation.z += dt * 1.4;
      }
      if (this.atmoUniforms) {
        this.atmoUniforms.uTime.value += dt;
      }

      // Animate orbiting 3D player avatars!
      for (const av of this.avatars.values()) {
        if (av.diveTarget) {
          av.mesh.position.lerp(av.diveTarget, Math.min(1, dt * 4.5));
          av.mesh.lookAt(0, 0, 0);
        } else {
          av.orbitAngle += dt * av.orbitSpeed * (av.locked ? 1.8 : 1.0);
          const r = av.orbitRadius + (av.locked ? 0.14 : 0);
          const x0 = Math.cos(av.orbitAngle) * r;
          const z0 = Math.sin(av.orbitAngle) * r;
          const y = Math.sin(av.orbitAngle) * Math.sin(av.orbitIncl) * r;
          const z = z0 * Math.cos(av.orbitIncl);
          const nextPos = new THREE.Vector3(x0, y, z);
          const prevPos = av.mesh.position.clone();
          av.mesh.position.lerp(nextPos, Math.min(1, dt * 6.0));
          if (prevPos.lengthSq() > 0.01) {
            av.mesh.lookAt(nextPos.clone().add(nextPos.clone().sub(prevPos)));
          }
        }
      }

      // Update expanding shockwaves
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
          sw.mesh.material.opacity = (1 - p) * 0.9;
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
            v.multiplyScalar(0.95);
          }
          attr.needsUpdate = true;
          fw.mesh.material.opacity = 1 - p;
        }
      }

      // Project 3D floating pins onto screen coordinates
      if (this.screenPins.length > 0) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        const camDir = this.camera.position.clone().normalize();
        for (const pin of this.screenPins) {
          const visible = pin.normal.dot(camDir) > 0.12;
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

    /**
     * Render a crisp 2D radar silhouette of any country onto a canvas element!
     */
    renderCountrySilhouette(canvasEl, countryId, rotDeg = 0) {
      const ctx = canvasEl.getContext('2d');
      const W = canvasEl.width;
      const H = canvasEl.height;
      ctx.clearRect(0, 0, W, H);

      // Subtle tactical grid backdrop
      ctx.strokeStyle = 'rgba(242, 238, 229, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 24; x < W; x += 24) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 24; y < H; y += 24) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      const geom = this.worldMap.get(countryId);
      const cInfo = global.TBCountries.BY_ID.get(countryId);
      if (!geom) return;

      const selected = global.TBGeo.getSilhouettePolygons(geom, cInfo ? cInfo.mainBox : null);
      if (selected.length === 0) return;

      // Compute combined bounding box corrected for cos(midLat) aspect ratio!
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let sumLat = 0, cnt = 0;
      for (const s of selected) {
        sumLat += s.meta.centerLat;
        cnt++;
      }
      const midLat = cnt ? sumLat / cnt : 0;
      const lonScale = Math.max(0.25, Math.cos((midLat * Math.PI) / 180));

      const projectedPolys = selected.map((s) => {
        const rings = s.rings.map((ring) => {
          // Use unwrapped longitudes from meta for outer ring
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
        });
        return rings;
      });

      const bw = Math.max(0.01, maxX - minX);
      const bh = Math.max(0.01, maxY - minY);
      const pad = 26;
      const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;

      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      if (rotDeg) ctx.rotate((rotDeg * Math.PI) / 180);

      ctx.fillStyle = 'rgba(204, 255, 0, 0.18)';
      ctx.strokeStyle = '#CCFF00';
      ctx.lineWidth = 2.2;
      ctx.shadowColor = 'rgba(204, 255, 0, 0.55)';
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
