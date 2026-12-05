// ============================================================================
// TERRA BREAKER 3D v8.1 — IMAX Star Wars × Mario Kart 3D Victory Masterpiece
// Synchronized to the exact millisecond of ./epic-outro.mp3 (18.704s):
//  - 0.00s -> 4.50s : Shot 1 — Low-angle hero close-up + 1.8s smooth audio fade-in
//  - 4.50s -> 8.50s : Shot 2 — Star Wars Hyperspace Warp Tunnel + FOV 92° + rival overtake & barrel roll
//  - 8.50s -> 12.0s : Shot 3 — Dynamic fly-by through 4 ringed planets, 45 asteroids & beat explosions
//  - 12.0s -> 14.55s: Shot 4 — Front-tracking action cam + rapid snare-roll asteroid detonations
//  - 14.55s-> 15.30s: Shot 5 — 0.75s Bullet-Time Slow-Motion hover over the Golden #1 Pedestal
//  - 15.30s (DROP!) : Shot 6 — MASSIVE BEAT DROP: Cinema flash, touchdown, supernova shockwave,
//                     8 volumetric spotlights, bass-reactive stadium rings & endless 3D Podium orbit!
// ============================================================================
(function (global) {
  'use strict';

  const DROP_SEC = 15.30; // Exact Xenogenesis drop pinpointed in epic-outro.mp3!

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
      for (let i = 0; i < 42; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(186,230,253,0.18)' : 'rgba(10,16,38,0.22)';
        ctx.fillRect(0, (i * 256) / 42, 512, 2 + (i % 5) * 1.6);
      }
    } else if (style === 'molten') {
      ctx.fillStyle = '#180f16';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 55; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,115,40,0.92)' : 'rgba(251,191,36,0.62)';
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
    } else {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, '#0c4a6e');
      grad.addColorStop(0.48, '#2dd4bf');
      grad.addColorStop(1, '#e0f2fe');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 32; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.arc((i * 83) % 512, (i * 41) % 256, 6 + (i % 16), 0, Math.PI * 2);
        ctx.fill();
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
    for (let i = 0; i < 140; i++) {
      const x = (i * 37) % 512;
      const y = (i * 91) % 512;
      const h = 45 + (i % 5) * 42;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      const col = i % 3 === 0 ? 'rgba(186,230,253,0.95)' : i % 3 === 1 ? 'rgba(56,189,248,0.85)' : 'rgba(129,140,248,0.75)';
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
      this.elapsed = 0;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.shakeMag = 0;
      this.explosions = [];
      this.asteroids = [];
      this.planets = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.stadiumPillars = [];
      this.triggeredEvents = new Set();
      this._lastShot = -1;
      this._nextFireworkAt = 0;
      this._flashEl = document.getElementById('victory-flash');

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030612, 0.0026);

      this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 650);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(0x030612, 1);
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      this._onResize = () => {
        if (!this.renderer || !this.camera) return;
        const nw = this.container.clientWidth || window.innerWidth;
        const nh = this.container.clientHeight || window.innerHeight;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      };
      window.addEventListener('resize', this._onResize);

      // Winner + Runners-up
      const winner =
        summary.find((s) => winnerIds.includes(s.id)) ||
        summary[0] || { name: 'CHAMPION', avatar: 'crown', color: '#38BDF8' };
      this.winner = winner;
      this.runnersUp = summary.filter((s) => s.id !== winner.id).slice(0, 2);

      this._setupLights();
      this._buildHyperspaceStars();
      this._buildHyperspaceTunnel();
      this._buildFlightPaths();
      this._buildPlanets();
      this._buildAsteroids();
      this._buildShips();
      this._buildPodiumArena();
      this._startEpicOutroAudio();

      this._lastTime = performance.now();
      this._tick();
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

        // Smooth Web Audio fade-in (1.85s) + live FFT Analyser for bass-reactive lighting!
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
      // Jump audio right to the iconic 15.25s drop so you STILL feel the Drop on skip!
      if (this.audioEl && this.audioStarted) {
        try {
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 18, DROP_SEC - 0.05);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.88, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = DROP_SEC;
      this._triggerDropTouchdown();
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

      if (this._flashEl) {
        this._flashEl.style.opacity = '0';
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
      this.scene.add(new THREE.AmbientLight(0x88aae8, 0.95));

      const sun = new THREE.DirectionalLight(0xfff4d6, 2.2);
      sun.position.set(28, 36, 20);
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x38bdf8, 1.65);
      rim.position.set(-32, 12, -26);
      this.scene.add(rim);

      this.shipLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 3.6, 32);
      this.scene.add(this.shipLight);

      this.podKey = new THREE.PointLight(0xffd166, 3.6, 44);
      this.podKey.position.set(0, 13, -376);
      this.podFill = new THREE.PointLight(0x38bdf8, 2.4, 42);
      this.podFill.position.set(0, 5, -364);
      this.scene.add(this.podKey, this.podFill);
    }

    _buildHyperspaceStars() {
      this.starCount = 1100;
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
        const rad = 5.5 + Math.random() * 68;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        const z = -Math.random() * 440;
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
          opacity: 0.9,
          blending: THREE.AdditiveBlending
        })
      );
      this.scene.add(this.starLines);
    }

    _buildHyperspaceTunnel() {
      // Actual 3D swirling Star Wars Hyperspace Vortex Cylinder around the ship during Warp!
      this.tunnelTex = makeHyperspaceTunnelTexture();
      this.tunnelMat = new THREE.MeshBasicMaterial({
        map: this.tunnelTex,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.tunnelMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(16, 16, 110, 32, 1, true),
        this.tunnelMat
      );
      this.tunnelMesh.rotation.x = Math.PI / 2;
      this.scene.add(this.tunnelMesh);
    }

    _buildFlightPaths() {
      this.podiumCenter = new THREE.Vector3(0, 0, -380);
      this.podiumLandPos = new THREE.Vector3(0, 2.75, -380);

      // Sweeping 380-unit Star Wars × Mario Kart 3D Space Course!
      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, 2.2, 0),
          new THREE.Vector3(0, 2.2, -32),
          new THREE.Vector3(-6.5, 3.8, -105),
          new THREE.Vector3(9.5, -1.2, -182),
          new THREE.Vector3(-8.2, 4.2, -252),
          new THREE.Vector3(5.8, 1.5, -312),
          new THREE.Vector3(0, 5.8, -358),
          this.podiumLandPos.clone()
        ],
        false,
        'catmullrom',
        0.5
      );

      // Rival #2 flight path (races beside Winner in Act 1-3, then banks left onto #2 Silver Pedestal!)
      this.rivalCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.2, 1.4, -3),
          new THREE.Vector3(-3.8, 1.8, -36),
          new THREE.Vector3(-1.5, 2.8, -108),
          new THREE.Vector3(4.2, 0.2, -185),
          new THREE.Vector3(-12.5, 2.5, -256),
          new THREE.Vector3(-7.0, 2.2, -324),
          new THREE.Vector3(-4.6, 2.05, -381.4)
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPlanets() {
      // 1. Massive Saturn-Ringed Sapphire Gas Giant
      const p1Group = new THREE.Group();
      const p1Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(20, 44, 34),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.62, metalness: 0.16 })
      );
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(26, 42, 72),
        new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.44 })
      );
      ring1.rotation.x = Math.PI * 0.42;
      ring1.rotation.y = 0.26;
      const ring1b = new THREE.Mesh(
        new THREE.RingGeometry(30, 32.5, 72),
        new THREE.MeshBasicMaterial({ color: 0xe0f2fe, side: THREE.DoubleSide, transparent: true, opacity: 0.64 })
      );
      ring1b.rotation.copy(ring1.rotation);
      p1Group.add(p1Mesh, ring1, ring1b);
      p1Group.position.set(36, 7, -152);
      this.scene.add(p1Group);
      this.planets.push({ obj: p1Mesh, spin: 0.14 });

      // 2. Molten Volcanic Exoplanet
      const p2 = new THREE.Mesh(
        new THREE.SphereGeometry(14, 38, 28),
        new THREE.MeshStandardMaterial({
          map: makePlanetTexture('molten'),
          emissive: 0x7c1d0a,
          emissiveIntensity: 0.65,
          roughness: 0.7
        })
      );
      p2.position.set(-34, -5, -234);
      this.scene.add(p2);
      this.planets.push({ obj: p2, spin: -0.18 });

      // 3. Aurora Ice Moon
      const p3 = new THREE.Mesh(
        new THREE.SphereGeometry(9.5, 32, 24),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('ice'), roughness: 0.42, metalness: 0.22 })
      );
      p3.position.set(27, 13, -296);
      this.scene.add(p3);
      this.planets.push({ obj: p3, spin: 0.24 });

      // 4. Grand Championship Binary Horizon Sun behind the Podium
      const sunCore = new THREE.Mesh(
        new THREE.SphereGeometry(32, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0x1e3a8a, transparent: true, opacity: 0.55 })
      );
      sunCore.position.set(0, 14, -465);
      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(34, 62, 72),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.22,
          blending: THREE.AdditiveBlending
        })
      );
      sunHalo.position.set(0, 14, -462);
      this.scene.add(sunCore, sunHalo);
    }

    _buildAsteroids() {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x525f7a, roughness: 0.84, metalness: 0.26, flatShading: true });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x2d364a, roughness: 0.9, metalness: 0.3, flatShading: true });

      // 5 Beat-Synced Hero Explosion Asteroids!
      this.beatExplosions = [
        { sec: 9.30, u: 0.46, off: new THREE.Vector3(4.5, 1.4, -3), cA: '#FFB800', cB: '#FF462A', scale: 1.3 },
        { sec: 10.90, u: 0.58, off: new THREE.Vector3(-4.8, 1.8, -3), cA: '#38BDF8', cB: '#818CF8', scale: 1.35 },
        { sec: 12.40, u: 0.70, off: new THREE.Vector3(4.6, 0.8, -2), cA: '#F59E0B', cB: '#FEF08A', scale: 1.25 },
        { sec: 13.20, u: 0.76, off: new THREE.Vector3(-4.4, -0.6, -2), cA: '#2DD4BF', cB: '#38BDF8', scale: 1.3 },
        { sec: 14.00, u: 0.83, off: new THREE.Vector3(3.8, 2.2, -2), cA: '#FF6B2B', cB: '#FFD166', scale: 1.45 }
      ].map((cfg, i) => {
        const pt = this.flightCurve.getPoint(cfg.u).add(cfg.off);
        const mesh = new THREE.Mesh(makeAsteroidGeometry(2.4, i * 13 + 5), rockMat);
        mesh.position.copy(pt);
        this.scene.add(mesh);
        this.asteroids.push({ mesh, rx: 0.55, ry: 0.75, rz: 0.4 });
        return { ...cfg, pos: pt, mesh };
      });

      // 46 Sculpted tumbling corridor asteroids
      for (let i = 0; i < 46; i++) {
        const u = 0.14 + (i / 46) * 0.74;
        const base = this.flightCurve.getPoint(u);
        const side = i % 2 === 0 ? 1 : -1;
        const spreadX = side * (6.2 + ((i * 19) % 18));
        const spreadY = ((i * 23) % 20) - 10;
        const rad = 0.75 + ((i * 7) % 10) * 0.26;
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

    _buildShips() {
      // Winner Sculpted 3D Ship
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.52)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      // Twin luminous 3D Plasma Ribbon Trails
      this.trailLen = 48;
      this.trails = [-0.48, 0.48].map((xOff, idx) => {
        const arr = new Float32Array(this.trailLen * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        const mat = new THREE.LineBasicMaterial({
          color: idx === 0 ? new THREE.Color(this.winner.color || '#38BDF8') : new THREE.Color(0xe0f2fe),
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        return { xOff, line, mat, history: [] };
      });

      // Rival #2 Racing Ship (flies in formation & gets overtaken during Hyperspace!)
      this.rivalShipPivot = null;
      if (this.runnersUp.length >= 1 && global.TBShips) {
        const r2 = this.runnersUp[0];
        this.rivalShipPivot = new THREE.Group();
        this.rivalShip = global.TBShips.buildShipMesh(r2.avatar || 'valkyrie', r2.color || '#F43F8E', 1.24);
        this.rivalShipPivot.add(this.rivalShip);
        this.scene.add(this.rivalShipPivot);
      }
    }

    _buildPodiumArena() {
      const arena = new THREE.Group();
      arena.position.copy(this.podiumCenter);

      // Grand Futuristic Orbital Championship Floor
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(14.5, 16.0, 0.7, 12),
        new THREE.MeshStandardMaterial({ color: 0x0b1224, metalness: 0.88, roughness: 0.22 })
      );
      deck.position.y = -0.38;
      arena.add(deck);

      // Glowing bass-reactive rotating stadium rings
      const ringConfigs = [
        { r1: 9.2, r2: 9.5, col: 0x38bdf8, op: 0.72, y: 0.03, speed: 0.35 },
        { r1: 12.0, r2: 12.25, col: 0xffd166, op: 0.62, y: 0.05, speed: -0.26 },
        { r1: 6.4, r2: 6.55, col: 0xe0f2fe, op: 0.5, y: 0.04, speed: 0.52 }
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

      // 8 Volumetric Perimeter Stadium Light Pillars (ignite on the 15.30s Drop!)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const px = Math.cos(a) * 13.2;
        const pz = Math.sin(a) * 13.2;
        const mat = new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0xffd166 : 0x38bdf8,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.85, 22, 12, 1, true), mat);
        pillar.position.set(px, 11, pz);
        arena.add(pillar);
        this.stadiumPillars.push({ mesh: pillar, mat });
      }

      // 3 Stepped Metallic Championship Pedestals
      const makePedestal = (x, z, h, rimHex, beamOp) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(1.9, 2.25, h, 8),
          new THREE.MeshStandardMaterial({ color: 0x131d36, metalness: 0.9, roughness: 0.2 })
        );
        body.position.y = h * 0.5;

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(2.02, 2.02, 0.16, 8),
          new THREE.MeshStandardMaterial({
            color: rimHex,
            emissive: rimHex,
            emissiveIntensity: 0.55,
            metalness: 0.94,
            roughness: 0.14
          })
        );
        topCap.position.y = h + 0.08;

        const holoHalo = new THREE.Mesh(
          new THREE.RingGeometry(2.12, 2.34, 48),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.84,
            blending: THREE.AdditiveBlending
          })
        );
        holoHalo.rotation.x = -Math.PI / 2;
        holoHalo.position.y = h + 0.22;
        this.holoRings.push({ mesh: holoHalo, baseOp: 0.84, speed: 0.95 });

        const beamMat = new THREE.MeshBasicMaterial({
          color: rimHex,
          transparent: true,
          opacity: beamOp,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 24, 1, true), beamMat);
        beam.position.y = h + 7.2;
        this.stadiumPillars.push({ mesh: beam, mat: beamMat, isPedestalBeam: true, baseOp: beamOp });

        g.add(body, topCap, holoHalo, beam);
        arena.add(g);
        return h;
      };

      // #1 Center Gold Pedestal
      makePedestal(0, 0, 1.85, 0xffd166, 0.18);

      // #2 Left Silver Pedestal (rivalShipPivot lands here!)
      if (this.runnersUp.length >= 1) {
        makePedestal(-4.6, -1.4, 1.25, 0x93c5fd, 0.10);
      }

      // #3 Right Bronze Pedestal (if 3+ players)
      if (this.runnersUp.length >= 2) {
        const h3 = makePedestal(4.6, -1.4, 0.9, 0xf59e0b, 0.09);
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F59E0B', 1.15);
          s3.position.set(4.6, h3 + 0.9, -1.4);
          s3.rotation.y = -0.32;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: h3 + 0.9, phase: 2.4 });
        }
      }

      // Giant Golden Supernova Shockwave Ring (blasts outward at 15.30s Drop!)
      this.dropWaveMat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dropWave = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.8, 72), this.dropWaveMat);
      this.dropWave.rotation.x = -Math.PI / 2;
      this.dropWave.position.y = 0.25;
      arena.add(this.dropWave);

      this.scene.add(arena);
    }

    _spawnExplosion(pos, colorA = '#FFB800', colorB = '#FF462A', scaleMult = 1.0, playSfx = true) {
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
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const outer = new THREE.Mesh(new THREE.SphereGeometry(1.55 * scaleMult, 18, 14), outerMat);

      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorB),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring1 = new THREE.Mesh(new THREE.RingGeometry(1.0 * scaleMult, 1.55 * scaleMult, 36), ringMat);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(1.0 * scaleMult, 1.55 * scaleMult, 36), ringMat.clone());
      ring2.rotation.x = Math.PI / 2;
      ring1.rotation.y = 0.5;

      const pCount = 160;
      const pPos = new Float32Array(pCount * 3);
      const pCol = new Float32Array(pCount * 3);
      const vels = [];
      const cA = new THREE.Color(colorA);
      const cB = new THREE.Color(colorB);
      const cW = new THREE.Color(0xffffff);

      for (let i = 0; i < pCount; i++) {
        pPos[i * 3] = 0;
        pPos[i * 3 + 1] = 0;
        pPos[i * 3 + 2] = 0;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (6 + Math.random() * 17) * scaleMult;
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
        size: 0.38 * scaleMult,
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
        maxAge: 2.0
      });

      this.shakeMag = Math.max(this.shakeMag, 0.5 * scaleMult);
      if (playSfx && this.sound && this.sound.playSpaceExplosion) {
        this.sound.playSpaceExplosion();
      }
    }

    _spawnPodiumFireworkBurst(playSfx = false) {
      const angle = Math.random() * Math.PI * 2;
      const r = 5.0 + Math.random() * 6.5;
      const origin = new THREE.Vector3(
        this.podiumCenter.x + Math.cos(angle) * r,
        this.podiumCenter.y + 4.0 + Math.random() * 5.2,
        this.podiumCenter.z + Math.sin(angle) * r - 3.5
      );
      const colA = Math.random() < 0.55 ? '#FFD166' : this.winner.color || '#38BDF8';
      const colB = Math.random() < 0.5 ? '#38BDF8' : '#FFFFFF';
      this._spawnExplosion(origin, colA, colB, 0.85, playSfx);
    }

    _triggerDropTouchdown() {
      if (this.landedFired) return;
      this.landedFired = true;
      this.dropAge = 0;

      // Blinding white-gold cinema Drop Flash!
      if (this._flashEl) {
        this._flashEl.style.transition = 'none';
        this._flashEl.style.opacity = '0.92';
        requestAnimationFrame(() => {
          if (this._flashEl) {
            this._flashEl.style.transition = 'opacity 0.65s cubic-bezier(0.16, 1, 0.3, 1)';
            this._flashEl.style.opacity = '0';
          }
        });
      }

      // Snap Winner & Rival ships cleanly onto their illuminated Podium pedestals
      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);
      if (this.rivalShipPivot) {
        this.rivalShipPivot.position.set(this.podiumCenter.x - 4.6, 2.15, this.podiumCenter.z - 1.4);
        this.rivalShipPivot.rotation.set(0, 0.32, 0);
      }

      // Hide warp tunnel & plasma trails
      this.tunnelMat.opacity = 0;
      for (const tr of this.trails) tr.line.visible = false;

      // Ignite all 8 volumetric perimeter stadium pillars!
      for (const p of this.stadiumPillars) {
        if (!p.isPedestalBeam) p.mat.opacity = 0.24;
      }

      // 3 Simultaneous Massive Drop Fireworks + Center Golden Supernova!
      this._spawnExplosion(
        new THREE.Vector3(this.podiumCenter.x, 3.0, this.podiumCenter.z - 2.0),
        '#FFD166',
        this.winner.color || '#38BDF8',
        1.55,
        true
      );
      this._spawnExplosion(
        new THREE.Vector3(this.podiumCenter.x - 6.5, 6.2, this.podiumCenter.z - 5.0),
        '#38BDF8',
        '#FFFFFF',
        1.1,
        false
      );
      this._spawnExplosion(
        new THREE.Vector3(this.podiumCenter.x + 6.5, 6.2, this.podiumCenter.z - 5.0),
        '#FFD166',
        '#F43F8E',
        1.1,
        false
      );

      // Reveal Top Victory Banner & Bottom Results/Rematch Dock 160ms after the Drop Flash!
      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 160);
    }

    _getLiveBassEnergy() {
      if (!this.analyser || !this.freqData) return 0;
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      for (let i = 0; i < 10; i++) sum += this.freqData[i];
      return sum / (10 * 255); // 0.0 -> 1.0
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;

      // Sync master clock directly to epic-outro.mp3 currentTime while playing!
      if (this.audioClockActive && this.audioEl && !this.audioEl.paused && !this.audioEl.ended) {
        this.elapsed = this.audioEl.currentTime;
      } else {
        this.elapsed += dt;
        // Fallback auto-return to menu if audio couldn't autoplay (matches exact 160.96s edited track)
        if (!this.audioClockActive && !this.musicEndedFired && this.elapsed >= 161.2) {
          this.musicEndedFired = true;
          if (this.onMusicEnded) this.onMusicEnded();
          return;
        }
      }

      const t = this.elapsed;
      const bass = this._getLiveBassEnergy();

      // Rotate planets, asteroids & bass-reactive stadium rings
      for (const p of this.planets) p.obj.rotation.y += dt * p.spin;
      for (const a of this.asteroids) {
        if (!a.mesh.visible) continue;
        a.mesh.rotation.x += dt * a.rx;
        a.mesh.rotation.y += dt * a.ry;
        a.mesh.rotation.z += dt * a.rz;
      }
      for (const hr of this.holoRings) {
        hr.mesh.rotation.z += dt * hr.speed * (1 + bass * 0.8);
        hr.mesh.material.opacity = Math.min(1, hr.baseOp * (0.85 + bass * 0.55));
      }
      for (const ps of this.podiumShips) {
        ps.mesh.position.y = ps.baseY + Math.sin(t * 2.2 + ps.phase) * 0.16;
        if (global.TBShips) global.TBShips.animateShip(ps.mesh, t);
      }

      // Compute dynamic warp intensity across the 6 musical shots
      const warpIntensity =
        t < 4.5
          ? smoothstep(2.6, 4.5, t) * 0.25
          : t < 14.55
            ? 0.45 + 0.55 * smoothstep(4.5, 5.4, t)
            : t < DROP_SEC
              ? (1 - smoothstep(14.55, DROP_SEC, t)) * 0.25
              : 0;

      if (t < DROP_SEC) {
        // Map musical time (0 -> 15.30s) to spline progress (0 -> 1.0) with slow-motion bullet-time at 14.55 -> 15.30s!
        let u = 0;
        if (t < 4.5) {
          u = 0.08 * smoothstep(0, 4.5, t);
        } else if (t < 14.55) {
          u = 0.08 + 0.88 * ((t - 4.5) / 10.05);
        } else {
          // 0.75s Bullet-Time Slow-Motion hover settling gracefully above the #1 Golden Pedestal!
          const sp = (t - 14.55) / (DROP_SEC - 14.55);
          u = 0.96 + 0.04 * (1 - Math.pow(1 - sp, 2.2));
        }

        const shipPos = this.flightCurve.getPoint(Math.min(1, u));
        const lookAhead = this.flightCurve.getPoint(Math.min(1, u + 0.025));
        const lookFar = this.flightCurve.getPoint(Math.min(1, u + 0.055));

        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        // Banking + Heroic Barrel Roll during Hyperspace Overtake (6.2s -> 7.6s)!
        const dir1 = lookAhead.clone().sub(shipPos).normalize();
        const dir2 = lookFar.clone().sub(lookAhead).normalize();
        const turnX = dir2.x - dir1.x;
        let rollAngle = Math.max(-0.92, Math.min(0.92, -turnX * 5.8));
        if (t > 6.1 && t < 7.55) {
          const rp = (t - 6.1) / 1.45;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        }

        // During Slow-Motion Pre-Drop (14.55 -> 15.30s), pitch nose-up & swing gracefully to face the audience!
        if (t >= 14.4) {
          const ap = smoothstep(14.4, DROP_SEC, t);
          this.winnerShipPivot.rotation.set(-0.22 * (1 - ap), (1 - ap) * Math.PI, rollAngle * (1 - ap));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }

        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * (1 + warpIntensity * 1.6));
        this.shipLight.position.copy(shipPos).add(new THREE.Vector3(0, 0.6, 2.0));
        this.shipLight.intensity = 3.2 + bass * 3.0;

        // Rival #2 ship races slightly ahead at first, then gets dramatically overtaken at 6.4s!
        if (this.rivalShipPivot) {
          const uRival = Math.min(1, u * 0.94 + (t < 6.5 ? 0.03 : -0.02));
          const rPos = this.rivalCurve.getPoint(uRival);
          const rAhead = this.rivalCurve.getPoint(Math.min(1, uRival + 0.025));
          this.rivalShipPivot.position.copy(rPos);
          if (t < 14.2) {
            this.rivalShipPivot.lookAt(rAhead);
          } else {
            this.rivalShipPivot.rotation.set(0, 0.32, 0);
          }
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Star Wars Swirling Hyperspace Tunnel visibility (peaks cleanly during Shot 2: 4.5s -> 8.5s!)
        const tunnelOp =
          t > 4.4 && t < 8.7
            ? Math.sin(smoothstep(4.4, 8.7, t) * Math.PI) * 0.55
            : 0;
        this.tunnelMat.opacity = tunnelOp;
        this.tunnelMesh.position.copy(shipPos).add(new THREE.Vector3(0, 0, -24));
        this.tunnelMesh.rotation.z += dt * 1.4;
        this.tunnelTex.offset.y -= dt * (4.5 + warpIntensity * 6.0);

        // Trigger the 5 Beat-Synced Asteroid Explosions!
        this.beatExplosions.forEach((ev, idx) => {
          const key = `exp_${idx}`;
          if (!this.triggeredEvents.has(key) && t >= ev.sec) {
            this.triggeredEvents.add(key);
            ev.mesh.visible = false;
            this._spawnExplosion(ev.pos, ev.cA, ev.cB, ev.scale, true);
          }
        });

        // Update twin wingtip plasma trails
        for (const tr of this.trails) {
          const localPt = new THREE.Vector3(tr.xOff, 0, -0.82);
          localPt.applyMatrix4(this.winnerShipPivot.matrixWorld);
          tr.history.unshift(localPt);
          if (tr.history.length > this.trailLen) tr.history.pop();
          const attr = tr.line.geometry.attributes.position;
          for (let k = 0; k < this.trailLen; k++) {
            const pt = tr.history[Math.min(k, tr.history.length - 1)] || localPt;
            attr.array[k * 3] = pt.x;
            attr.array[k * 3 + 1] = pt.y;
            attr.array[k * 3 + 2] = pt.z;
          }
          attr.needsUpdate = true;
          tr.mat.opacity = t < 1.2 ? smoothstep(0.2, 1.2, t) * 0.9 : t > 14.3 ? (1 - smoothstep(14.3, DROP_SEC, t)) * 0.9 : 0.92;
        }

        // =====================================================================
        // 5 DISTINCT STAR WARS / IMAX MULTI-CAMERA CUTS SYNCED TO THE MUSIC!
        // =====================================================================
        let shotId = 1;
        let camPosGoal, lookGoal, targetFov = 46;

        if (t < 4.5) {
          // SHOT 1 (0.0 -> 4.5s): Dramatic Low-Angle Front-Quarter Hero Close-Up!
          shotId = 1;
          const p = t / 4.5;
          const ang = -0.55 + p * 0.95;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(Math.sin(ang) * 5.6, -0.5 + p * 1.1, -Math.cos(ang) * 5.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.1, -1.0));
          targetFov = 42 + p * 8;
        } else if (t < 8.5) {
          // SHOT 2 (4.5 -> 8.5s): Star Wars Hyperspace Wingtip Chase + FOV 92° Surge!
          shotId = 2;
          const p = (t - 4.5) / 4.0;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(2.8 - p * 5.2, 1.35 + Math.sin(p * Math.PI) * 0.8, 6.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, -16));
          targetFov = 54 + Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 38;
        } else if (t < 12.0) {
          // SHOT 3 (8.5 -> 12.0s): Sweeping Mario Kart Canyon Side-Track + Ringed Planets!
          shotId = 3;
          const p = (t - 8.5) / 3.5;
          const sideX = Math.cos(p * Math.PI * 1.5) * 7.2;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(sideX, 2.4 - p * 1.2, 7.6));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.3, -12));
          targetFov = 74 - p * 8;
        } else if (t < 14.55) {
          // SHOT 4 (12.0 -> 14.55s): Intense Front-Tracking Star Wars Nose-On Action Cam!
          shotId = 4;
          const p = (t - 12.0) / 2.55;
          camPosGoal = shipPos.clone().add(new THREE.Vector3(-2.6 + p * 4.8, 0.8 + p * 0.8, -8.4));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.2, 2.5));
          targetFov = 62 + bass * 8;
        } else {
          // SHOT 5 (14.55 -> 15.30s): 0.75s Bullet-Time Slow-Motion Hero Approach Over Golden Podium!
          shotId = 5;
          const p = (t - 14.55) / (DROP_SEC - 14.55);
          camPosGoal = new THREE.Vector3(
            -5.5 + p * 5.5,
            3.2 + p * 1.4,
            this.podiumCenter.z + 10.5 + p * 4.0
          );
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.2, this.podiumCenter.z), p);
          targetFov = 48 - p * 4;
        }

        // Snap cleanly on cinematic camera cuts (Shots 1->2->3->4->5), glide smoothly within each shot!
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
        // SHOT 6 (15.30s+ — THE MASSIVE DROP & LIVE 3D CHAMPIONSHIP PODIUM!)
        // =====================================================================
        if (!this.landedFired) this._triggerDropTouchdown();

        const postT = Math.max(0, t - DROP_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        // Expanding Golden Drop Supernova Ring across the stadium floor!
        if (this.dropAge < 1.8) {
          const dp = this.dropAge / 1.8;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.dropWave.scale.setScalar(1 + easeD * 14);
          this.dropWaveMat.opacity = (1 - dp) * 0.92;
        } else {
          this.dropWaveMat.opacity = 0;
        }

        // Bass-reactive stadium spotlights!
        for (const p of this.stadiumPillars) {
          if (p.isPedestalBeam) {
            p.mat.opacity = p.baseOp * (0.9 + bass * 1.1);
          } else {
            p.mat.opacity = 0.16 + bass * 0.28;
          }
        }
        this.podKey.intensity = 3.2 + bass * 3.2;

        // Winner & Rival ships hover majestically on their glowing pedestals
        this.winnerShipPivot.position.set(
          this.podiumLandPos.x,
          this.podiumLandPos.y + Math.sin(postT * 2.4) * 0.18,
          this.podiumLandPos.z
        );
        this.winnerShipPivot.rotation.set(Math.sin(postT * 1.2) * 0.06, Math.sin(postT * 0.55) * 0.48, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        if (this.rivalShipPivot) {
          this.rivalShipPivot.position.set(
            this.podiumCenter.x - 4.6,
            2.15 + Math.sin(postT * 2.2 + 1.1) * 0.14,
            this.podiumCenter.z - 1.4
          );
          this.rivalShipPivot.rotation.set(0, 0.32 + Math.sin(postT * 0.6) * 0.15, 0);
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Wide IMAX Heroic Podium Orbit Camera (bass-reactive micro punch!)
        this.camera.fov += (44 + bass * 2.5 - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        const orbitAngle = Math.sin(postT * 0.42) * 0.62;
        const camR = 14.8;
        const goalX = this.podiumCenter.x + Math.sin(orbitAngle) * camR;
        const goalZ = this.podiumCenter.z + Math.cos(orbitAngle) * camR;
        const goalY = 4.6 + Math.sin(postT * 0.55) * 0.6;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 3.2));
        this.camera.lookAt(this.podiumCenter.x, 2.1, this.podiumCenter.z);

        // Continuous rhythmic celebratory golden fireworks behind the Podium!
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + (postT < 3.4 ? 0.65 : 1.45 + Math.random() * 0.9);
          this._spawnPodiumFireworkBurst(false);
        }
      }

      // Update 1,100 Hyperspace Star-Streaks!
      const streakLen = 0.45 + warpIntensity * 26.0;
      const starAttr = this.starLines.geometry.attributes.position;
      const camZ = this.camera.position.z;
      for (let i = 0; i < this.starCount; i++) {
        const s = this.starData[i];
        s.z += dt * (4 + warpIntensity * 190) * s.speed;
        if (s.z > camZ + 25) s.z = camZ - 260 - Math.random() * 80;
        const idx = i * 6;
        starAttr.array[idx] = s.x;
        starAttr.array[idx + 1] = s.y;
        starAttr.array[idx + 2] = s.z;
        starAttr.array[idx + 3] = s.x;
        starAttr.array[idx + 4] = s.y;
        starAttr.array[idx + 5] = s.z - streakLen;
      }
      starAttr.needsUpdate = true;

      // Update 3D Space Explosions & Fireworks!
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
          ex.core.scale.setScalar(1 + easeOut * 4.2);
          ex.coreMat.opacity = Math.max(0, 1 - p * 1.65);
          ex.outer.scale.setScalar(1 + easeOut * 5.8);
          ex.outerMat.opacity = Math.max(0, (1 - p) * 0.78);
          ex.ring1.scale.setScalar(1 + easeOut * 7.6);
          ex.ring2.scale.setScalar(1 + easeOut * 7.2);
          ex.ring1.material.opacity = (1 - p) * 0.88;
          ex.ring2.material.opacity = (1 - p) * 0.88;

          const pAttr = ex.sparks.geometry.attributes.position;
          for (let k = 0; k < ex.vels.length; k++) {
            const v = ex.vels[k];
            pAttr.array[k * 3] += v.x * dt;
            pAttr.array[k * 3 + 1] += v.y * dt;
            pAttr.array[k * 3 + 2] += v.z * dt;
            v.multiplyScalar(Math.pow(0.26, dt));
          }
          pAttr.needsUpdate = true;
          ex.pMat.opacity = 1 - p;
        }
      }

      this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
