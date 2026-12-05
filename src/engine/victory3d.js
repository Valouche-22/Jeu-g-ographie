// ============================================================================
// TERRA BREAKER 3D v8.0 — Epic 3D Hyperspace & Mario Kart Championship Podium
// Full Three.js real-time 3D victory sequence:
//  - Act 1 (0.0s - 2.2s): Lightspeed Hyperspace Warp launch + dynamic FOV surge + barrel roll
//  - Act 2 (2.2s - 5.6s): Slalom through sculpted 3D asteroids, 4 ringed planets & 3 explosions
//  - Act 3 (5.6s - 7.6s): Dramatic arrival & landing onto the 3-tier 3D Championship Podium
//  - Finale (7.6s+)     : Endless live 3D orbiting Podium with golden fireworks & ships!
// ============================================================================
(function (global) {
  'use strict';

  function makePlanetTexture(style) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    if (style === 'sapphire') {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, '#0f2952');
      grad.addColorStop(0.22, '#2563eb');
      grad.addColorStop(0.38, '#38bdf8');
      grad.addColorStop(0.55, '#1e3a8a');
      grad.addColorStop(0.72, '#6366f1');
      grad.addColorStop(1, '#0c1b3a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(186,230,253,0.16)' : 'rgba(15,23,42,0.18)';
        ctx.fillRect(0, (i * 256) / 36, 512, 2 + (i % 5) * 1.8);
      }
    } else if (style === 'molten') {
      ctx.fillStyle = '#1a1218';
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 45; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(255,107,43,0.85)' : 'rgba(245,158,11,0.55)';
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
      grad.addColorStop(0, '#0f4c5c');
      grad.addColorStop(0.5, '#2dd4bf');
      grad.addColorStop(1, '#bae6fd');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.beginPath();
        ctx.arc((i * 83) % 512, (i * 41) % 256, 6 + (i % 16), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeAsteroidGeometry(radius, seed) {
    const geo = new THREE.IcosahedronGeometry(radius, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const n =
        0.74 +
        0.22 * Math.sin(vx * 3.1 + seed) * Math.cos(vy * 2.7 - seed) +
        0.16 * Math.cos(vz * 3.7 + seed * 1.7);
      pos.setXYZ(i, vx * n, vy * n, vz * n);
    }
    geo.computeVertexNormals();
    return geo;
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
    }

    start({ summary = [], winnerIds = [], sound = null, onPhaseChange = null, onLanded = null }) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') {
        if (onLanded) onLanded();
        return;
      }

      this.running = true;
      this.sound = sound;
      this.onPhaseChange = onPhaseChange;
      this.onLanded = onLanded;
      this.landedFired = false;
      this.elapsed = 0;
      this.flightDuration = 7.6;
      this.shakeMag = 0;
      this.explosions = [];
      this.fountainParticles = [];
      this.asteroids = [];
      this.planets = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.triggeredExplosions = [false, false, false];
      this.lastPhaseTag = '';
      this._camInit = false;
      this._nextFireworkAt = 0;

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030612, 0.0038);

      this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 450);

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
      const others = summary.filter((s) => s.id !== winner.id).slice(0, 2);
      this.runnersUp = others;

      this._setupLights();
      this._buildHyperspaceStars();
      this._buildFlightPath();
      this._buildPlanets();
      this._buildAsteroids();
      this._buildWinnerShip();
      this._buildPodiumArena();

      if (this.sound && this.sound.playVictoryHyperspace) {
        this.sound.playVictoryHyperspace();
      } else if (this.sound && this.sound.playStinger) {
        this.sound.playStinger(true);
      }

      this._lastTime = performance.now();
      this._tick();
    }

    skipToPodium() {
      if (!this.running || this.landedFired) return;
      this.elapsed = this.flightDuration;
      this.triggeredExplosions = [true, true, true];
      if (this.camera && this.podiumCenter) {
        this.camera.fov = 44;
        this.camera.updateProjectionMatrix();
        this.camera.position.set(this.podiumCenter.x, 4.3, this.podiumCenter.z + 13.8);
        this.camera.lookAt(this.podiumCenter.x, 1.95, this.podiumCenter.z);
      }
      this._onTouchdown();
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
      this.scene.add(new THREE.AmbientLight(0x88a8e6, 0.95));

      const sun = new THREE.DirectionalLight(0xfff4d9, 2.0);
      sun.position.set(24, 30, 18);
      this.scene.add(sun);

      const rim = new THREE.DirectionalLight(0x38bdf8, 1.45);
      rim.position.set(-28, 10, -24);
      this.scene.add(rim);

      this.shipLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 3.2, 26);
      this.scene.add(this.shipLight);

      // Podium warm golden spotlight illumination
      const podKey = new THREE.PointLight(0xffd166, 3.0, 32);
      podKey.position.set(0, 11, -238);
      const podFill = new THREE.PointLight(0x38bdf8, 2.0, 34);
      podFill.position.set(0, 4, -228);
      this.scene.add(podKey, podFill);
    }

    _buildHyperspaceStars() {
      this.starCount = 620;
      this.starData = [];
      const positions = new Float32Array(this.starCount * 6);
      const colors = new Float32Array(this.starCount * 6);

      const palette = [
        new THREE.Color(0xe0f2fe),
        new THREE.Color(0x38bdf8),
        new THREE.Color(0x818cf8),
        new THREE.Color(0xfef08a)
      ];

      for (let i = 0; i < this.starCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 5 + Math.random() * 54;
        const x = Math.cos(angle) * rad;
        const y = Math.sin(angle) * rad;
        const z = -Math.random() * 290;
        const col = palette[i % palette.length];
        this.starData.push({ x, y, z, speed: 0.7 + Math.random() * 0.9 });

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
          opacity: 0.88,
          blending: THREE.AdditiveBlending
        })
      );
      this.scene.add(this.starLines);
    }

    _buildFlightPath() {
      this.podiumCenter = new THREE.Vector3(0, 0, -242);
      this.podiumLandPos = new THREE.Vector3(0, 2.55, -242);

      // Sweeping Mario-Kart-style 3D space slalom leading smoothly into the Championship Podium!
      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(0, 1.8, 0),
          new THREE.Vector3(-4.2, 3.0, -42),
          new THREE.Vector3(-7.4, 2.0, -82),
          new THREE.Vector3(6.8, -0.8, -124),
          new THREE.Vector3(-6.0, 3.4, -166),
          new THREE.Vector3(3.6, 2.6, -204),
          new THREE.Vector3(0, 4.4, -228),
          this.podiumLandPos.clone()
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPlanets() {
      // 1. Massive Ringed Sapphire Gas Giant
      const p1Group = new THREE.Group();
      const p1Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(15, 42, 32),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.65, metalness: 0.15 })
      );
      const ring1 = new THREE.Mesh(
        new THREE.RingGeometry(20, 32, 64),
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.42
        })
      );
      ring1.rotation.x = Math.PI * 0.43;
      ring1.rotation.y = 0.24;
      const ring1b = new THREE.Mesh(
        new THREE.RingGeometry(23.5, 25.5, 64),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.58
        })
      );
      ring1b.rotation.copy(ring1.rotation);
      p1Group.add(p1Mesh, ring1, ring1b);
      p1Group.position.set(27, 4, -86);
      this.scene.add(p1Group);
      this.planets.push({ obj: p1Mesh, spin: 0.12 });

      // 2. Molten Crimson Exoplanet
      const p2 = new THREE.Mesh(
        new THREE.SphereGeometry(11, 36, 28),
        new THREE.MeshStandardMaterial({
          map: makePlanetTexture('molten'),
          emissive: 0x5c1808,
          emissiveIntensity: 0.55,
          roughness: 0.72
        })
      );
      p2.position.set(-25, -4, -142);
      this.scene.add(p2);
      this.planets.push({ obj: p2, spin: -0.16 });

      // 3. Aurora Ice Moon
      const p3 = new THREE.Mesh(
        new THREE.SphereGeometry(7.2, 32, 24),
        new THREE.MeshStandardMaterial({
          map: makePlanetTexture('ice'),
          roughness: 0.45,
          metalness: 0.2
        })
      );
      p3.position.set(19, 9.5, -184);
      this.scene.add(p3);
      this.planets.push({ obj: p3, spin: 0.22 });

      // 4. Grand Championship Nebula Sun framing the Podium Horizon
      const sunCore = new THREE.Mesh(
        new THREE.SphereGeometry(24, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0x183063, transparent: true, opacity: 0.5 })
      );
      sunCore.position.set(0, 10, -312);
      const sunHalo = new THREE.Mesh(
        new THREE.RingGeometry(26, 46, 64),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.18,
          blending: THREE.AdditiveBlending
        })
      );
      sunHalo.position.set(0, 10, -310);
      this.scene.add(sunCore, sunHalo);
    }

    _buildAsteroids() {
      const rockMat = new THREE.MeshStandardMaterial({
        color: 0x4b556b,
        roughness: 0.86,
        metalness: 0.24,
        flatShading: true
      });
      const darkRockMat = new THREE.MeshStandardMaterial({
        color: 0x2c3445,
        roughness: 0.9,
        metalness: 0.3,
        flatShading: true
      });

      // 3 Hero "Explosion" asteroids flanking the slalom bends closely!
      this.heroExplosionTargets = [
        { t: 0.32, offset: new THREE.Vector3(3.6, 1.1, -2.5), colorA: '#FFB800', colorB: '#FF462A' },
        { t: 0.49, offset: new THREE.Vector3(-4.0, 1.4, -2.0), colorA: '#38BDF8', colorB: '#818CF8' },
        { t: 0.65, offset: new THREE.Vector3(3.8, -0.6, -2.2), colorA: '#F59E0B', colorB: '#FEF08A' }
      ].map((cfg, i) => {
        const pt = this.flightCurve.getPoint(cfg.t).add(cfg.offset);
        const mesh = new THREE.Mesh(makeAsteroidGeometry(2.1, i * 11 + 3), rockMat);
        mesh.position.copy(pt);
        this.scene.add(mesh);
        const item = { mesh, rx: 0.6, ry: 0.8, rz: 0.4 };
        this.asteroids.push(item);
        return { ...cfg, pos: pt, mesh };
      });

      // 38 Sculpted tumbling field asteroids safely flanking the flight corridor
      for (let i = 0; i < 38; i++) {
        const u = 0.08 + (i / 38) * 0.72;
        const base = this.flightCurve.getPoint(u);
        const side = i % 2 === 0 ? 1 : -1;
        const spreadX = side * (5.2 + ((i * 17) % 14));
        const spreadY = ((i * 23) % 16) - 8;
        const rad = 0.65 + ((i * 7) % 10) * 0.22;
        const mesh = new THREE.Mesh(makeAsteroidGeometry(rad, i * 5.3), i % 2 === 0 ? rockMat : darkRockMat);
        mesh.position.set(base.x + spreadX, base.y + spreadY, base.z + (((i * 11) % 8) - 4));
        this.scene.add(mesh);
        this.asteroids.push({
          mesh,
          rx: (Math.random() - 0.5) * 1.4,
          ry: (Math.random() - 0.5) * 1.4,
          rz: (Math.random() - 0.5) * 1.1
        });
      }
    }

    _buildWinnerShip() {
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.45)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      // Twin luminous 3D Plasma Engine/Wingtip Trails!
      this.trailLen = 42;
      this.trails = [-0.46, 0.46].map((xOff, idx) => {
        const arr = new Float32Array(this.trailLen * 3);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        const mat = new THREE.LineBasicMaterial({
          color: idx === 0 ? new THREE.Color(this.winner.color || '#38BDF8') : new THREE.Color(0xe0f2fe),
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        return { xOff, line, mat, history: [] };
      });
    }

    _buildPodiumArena() {
      const arena = new THREE.Group();
      arena.position.copy(this.podiumCenter);

      // Sleek octagonal orbital championship floor deck
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(11.5, 12.6, 0.6, 8),
        new THREE.MeshStandardMaterial({ color: 0x0d1426, metalness: 0.85, roughness: 0.25 })
      );
      deck.position.y = -0.35;
      arena.add(deck);

      // Glowing concentric rotating stadium rings
      const ringConfigs = [
        { r1: 8.6, r2: 8.85, col: 0x38bdf8, op: 0.65, y: 0.02, speed: 0.35 },
        { r1: 10.6, r2: 10.8, col: 0xffd166, op: 0.55, y: 0.04, speed: -0.24 },
        { r1: 6.2, r2: 6.32, col: 0xe0f2fe, op: 0.45, y: 0.03, speed: 0.5 }
      ];
      for (const rc of ringConfigs) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(rc.r1, rc.r2, 64),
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
        this.holoRings.push({ mesh: ring, speed: rc.speed });
      }

      // 3 Stepped Metallic Championship Pedestals (#1 Gold Center, #2 Silver Left, #3 Bronze Right)
      const makePedestal = (x, z, h, rimHex, beamOp) => {
        const g = new THREE.Group();
        g.position.set(x, 0, z);

        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(1.75, 2.05, h, 8),
          new THREE.MeshStandardMaterial({ color: 0x141d33, metalness: 0.88, roughness: 0.22 })
        );
        body.position.y = h * 0.5;

        const topCap = new THREE.Mesh(
          new THREE.CylinderGeometry(1.85, 1.85, 0.14, 8),
          new THREE.MeshStandardMaterial({
            color: rimHex,
            emissive: rimHex,
            emissiveIntensity: 0.45,
            metalness: 0.92,
            roughness: 0.16
          })
        );
        topCap.position.y = h + 0.06;

        const holoHalo = new THREE.Mesh(
          new THREE.RingGeometry(1.95, 2.15, 48),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending
          })
        );
        holoHalo.rotation.x = -Math.PI / 2;
        holoHalo.position.y = h + 0.18;
        this.holoRings.push({ mesh: holoHalo, speed: 0.9 });

        // Volumetric spotlight cone shining down on the pedestal!
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(2.8, 12, 24, 1, true),
          new THREE.MeshBasicMaterial({
            color: rimHex,
            transparent: true,
            opacity: beamOp,
            side: THREE.DoubleSide,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        beam.position.y = h + 5.8;

        g.add(body, topCap, holoHalo, beam);
        arena.add(g);
        return h;
      };

      // #1 Center Gold Pedestal (Winner lands here!)
      makePedestal(0, 0, 1.65, 0xffd166, 0.13);

      // #2 Left Silver Pedestal (if 2+ players)
      if (this.runnersUp.length >= 1) {
        const h2 = makePedestal(-4.4, -1.2, 1.15, 0x93c5fd, 0.08);
        const p2 = this.runnersUp[0];
        if (global.TBShips) {
          const s2 = global.TBShips.buildShipMesh(p2.avatar || 'interceptor', p2.color || '#38BDF8', 1.15);
          s2.position.set(-4.4, h2 + 0.85, -1.2);
          s2.rotation.y = 0.28;
          arena.add(s2);
          this.podiumShips.push({ mesh: s2, baseY: h2 + 0.85, phase: 1.2 });
        }
      }

      // #3 Right Bronze Pedestal (if 3+ players)
      if (this.runnersUp.length >= 2) {
        const h3 = makePedestal(4.4, -1.2, 0.82, 0xf59e0b, 0.07);
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F43F8E', 1.08);
          s3.position.set(4.4, h3 + 0.82, -1.2);
          s3.rotation.y = -0.28;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: h3 + 0.82, phase: 2.5 });
        }
      }

      this.scene.add(arena);
    }

    _spawnExplosion(pos, colorA = '#FFB800', colorB = '#FF462A', scaleMult = 1.0) {
      const group = new THREE.Group();
      group.position.copy(pos);

      // Glowing expanding plasma fireball
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.9 * scaleMult, 18, 14), coreMat);

      const outerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorA),
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const outer = new THREE.Mesh(new THREE.SphereGeometry(1.4 * scaleMult, 18, 14), outerMat);

      // Dual intersecting expanding 3D shockwave rings!
      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorB),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.9 * scaleMult, 1.35 * scaleMult, 36), ringMat);
      const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.9 * scaleMult, 1.35 * scaleMult, 36), ringMat.clone());
      ring2.rotation.x = Math.PI / 2;
      ring1.rotation.y = 0.5;

      // 130 Glowing 3D Debris & Plasma Sparks
      const pCount = 130;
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
        const spd = (5 + Math.random() * 14) * scaleMult;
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
        size: 0.34 * scaleMult,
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
        maxAge: 1.85
      });

      this.shakeMag = Math.max(this.shakeMag, 0.42 * scaleMult);
      if (this.sound && this.sound.playSpaceExplosion) {
        this.sound.playSpaceExplosion();
      }
    }

    _spawnPodiumFireworkBurst() {
      const angle = Math.random() * Math.PI * 2;
      const r = 4.2 + Math.random() * 5.2;
      const origin = new THREE.Vector3(
        this.podiumCenter.x + Math.cos(angle) * r,
        this.podiumCenter.y + 3.2 + Math.random() * 4.5,
        this.podiumCenter.z + Math.sin(angle) * r - 2.5
      );
      const colA = Math.random() < 0.5 ? '#FFD166' : this.winner.color || '#38BDF8';
      const colB = Math.random() < 0.5 ? '#38BDF8' : '#FFFFFF';
      this._spawnExplosion(origin, colA, colB, 0.72);
    }

    _onTouchdown() {
      if (this.landedFired) return;
      this.landedFired = true;

      // Place winner ship proudly facing camera on the #1 Golden Pedestal
      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);

      // Massive golden championship arrival bursts!
      this._spawnExplosion(
        new THREE.Vector3(this.podiumCenter.x, this.podiumCenter.y + 2.2, this.podiumCenter.z - 1.5),
        '#FFD166',
        this.winner.color || '#38BDF8',
        1.35
      );
      setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 450);
      setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, 950);

      if (this.sound && this.sound.playVictoryFanfare) {
        this.sound.playVictoryFanfare();
      } else if (this.sound && this.sound.playVictory) {
        this.sound.playVictory();
      }

      if (this.onLanded) this.onLanded();
    }

    _tick() {
      if (!this.running) return;
      this._rafId = requestAnimationFrame(() => this._tick());

      const now = performance.now();
      const dt = Math.min(0.05, (now - this._lastTime) / 1000);
      this._lastTime = now;
      this.elapsed += dt;

      const tRaw = Math.min(1, this.elapsed / this.flightDuration);
      // Smooth S-curve acceleration into lightspeed & graceful touchdown braking!
      const tFlight =
        tRaw < 0.14
          ? 0.14 * Math.pow(tRaw / 0.14, 1.45)
          : tRaw > 0.82
            ? 0.82 + 0.18 * (1 - Math.pow(1 - (tRaw - 0.82) / 0.18, 2.4))
            : tRaw;

      // Update planets & tumbling asteroids
      for (const p of this.planets) p.obj.rotation.y += dt * p.spin;
      for (const a of this.asteroids) {
        if (!a.mesh.visible) continue;
        a.mesh.rotation.x += dt * a.rx;
        a.mesh.rotation.y += dt * a.ry;
        a.mesh.rotation.z += dt * a.rz;
      }
      for (const hr of this.holoRings) hr.mesh.rotation.z += dt * hr.speed;

      // Update runner-up ships hovering on #2 and #3 pedestals
      for (const ps of this.podiumShips) {
        ps.mesh.position.y = ps.baseY + Math.sin(this.elapsed * 2.2 + ps.phase) * 0.14;
        if (global.TBShips) global.TBShips.animateShip(ps.mesh, this.elapsed);
      }

      // Compute hyperspace warp intensity (peaks during Act 1 & 2, calms at Podium!)
      const warpFactor = tRaw < 0.85 ? Math.sin(Math.min(1, tRaw / 0.85) * Math.PI) : 0;

      if (tRaw < 1) {
        // Trigger phase banner cue cleanly if callback provided
        const phaseTag = tRaw < 0.30 ? 'WARP' : tRaw < 0.76 ? 'SLALOM' : 'ARRIVAL';
        if (phaseTag !== this.lastPhaseTag) {
          this.lastPhaseTag = phaseTag;
          if (this.onPhaseChange) this.onPhaseChange(phaseTag);
        }

        // Move winner ship along spline + smooth Mario Kart banking & hero barrel roll!
        const shipPos = this.flightCurve.getPoint(tFlight);
        const lookAhead = this.flightCurve.getPoint(Math.min(1, tFlight + 0.025));
        const lookFar = this.flightCurve.getPoint(Math.min(1, tFlight + 0.055));

        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        // Calculate graceful banking roll from curve turn + full 360° barrel roll during warp!
        const dir1 = lookAhead.clone().sub(shipPos).normalize();
        const dir2 = lookFar.clone().sub(lookAhead).normalize();
        const turnX = dir2.x - dir1.x;
        let rollAngle = Math.max(-0.85, Math.min(0.85, -turnX * 5.2));
        if (tRaw > 0.15 && tRaw < 0.30) {
          const rp = (tRaw - 0.15) / 0.15;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        }
        // On final approach (tRaw > 0.84), smoothly swing ship nose from -Z (PI) to +Z (0, facing audience!)
        if (tRaw > 0.84) {
          const ap = (tRaw - 0.84) / 0.16;
          const easeAp = 1 - Math.pow(1 - ap, 3);
          this.winnerShipPivot.rotation.set(0, (1 - easeAp) * Math.PI, rollAngle * (1 - easeAp));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }

        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, this.elapsed * (1 + warpFactor * 1.4));
        this.shipLight.position.copy(shipPos).add(new THREE.Vector3(0, 0.5, 1.5));

        // Trigger the 3 choreographed asteroid explosions right as the ship rockets past!
        this.heroExplosionTargets.forEach((tgt, idx) => {
          if (!this.triggeredExplosions[idx] && tFlight >= tgt.t) {
            this.triggeredExplosions[idx] = true;
            tgt.mesh.visible = false;
            this._spawnExplosion(tgt.pos, tgt.colorA, tgt.colorB, 1.15);
          }
        });

        // Update twin glowing wingtip plasma trails
        for (const tr of this.trails) {
          const localPt = new THREE.Vector3(tr.xOff, 0, -0.75);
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
          tr.mat.opacity = tRaw > 0.82 ? Math.max(0, 1 - (tRaw - 0.82) / 0.16) * 0.9 : 0.9;
        }

        // Dynamic Mario Kart Replay Chase Camera + Dynamic Lightspeed FOV Surge!
        const targetFov = 48 + warpFactor * 36;
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 5);
        this.camera.updateProjectionMatrix();

        let camGoal;
        let lookGoal = shipPos.clone();

        if (tRaw < 0.78) {
          // Smooth sweeping chase-cam swinging gracefully around the ship like Mario Kart Replay!
          const swing = Math.sin(tRaw * Math.PI * 2.6) * 3.4;
          const elev = 1.65 + Math.cos(tRaw * Math.PI * 2.0) * 0.85;
          camGoal = shipPos.clone().add(new THREE.Vector3(swing, elev, 7.2));
          lookGoal = shipPos.clone().add(new THREE.Vector3(0, 0.25, -8.5));
        } else {
          // Graceful sweeping transition into the Grand Podium Front Hero Shot!
          const p = (tRaw - 0.78) / 0.22;
          const easeP = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const chaseEnd = shipPos.clone().add(new THREE.Vector3(2.2, 2.2, 7.6));
          const podiumFront = new THREE.Vector3(0, 4.4, this.podiumCenter.z + 13.5);
          camGoal = chaseEnd.lerp(podiumFront, easeP);
          lookGoal = shipPos.clone().lerp(new THREE.Vector3(0, 2.1, this.podiumCenter.z), easeP);
        }

        if (!this._camInit) {
          this.camera.position.copy(camGoal);
          this._camInit = true;
        } else {
          this.camera.position.lerp(camGoal, Math.min(1, dt * 6.5));
        }

        // Apply subtle camera shake during nearby explosions
        if (this.shakeMag > 0.004) {
          this.camera.position.x += (Math.random() - 0.5) * this.shakeMag;
          this.camera.position.y += (Math.random() - 0.5) * this.shakeMag;
          this.shakeMag *= Math.pow(0.08, dt);
        }
        this.camera.lookAt(lookGoal);
      } else {
        // ACT 4 : LIVE ORBITING 3D CHAMPIONSHIP PODIUM CEREMONY!
        if (!this.landedFired) this._onTouchdown();

        // Hide trails once docked
        for (const tr of this.trails) tr.line.visible = false;

        // Winner ship hovers proudly & gently rotates on the #1 Golden Pedestal!
        const postT = this.elapsed - this.flightDuration;
        this.winnerShipPivot.position.set(
          this.podiumLandPos.x,
          this.podiumLandPos.y + Math.sin(postT * 2.2) * 0.16,
          this.podiumLandPos.z
        );
        this.winnerShipPivot.rotation.set(Math.sin(postT * 1.1) * 0.06, Math.sin(postT * 0.55) * 0.45, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, this.elapsed);

        // Smooth heroic Mario Kart Podium camera orbit!
        this.camera.fov += (44 - this.camera.fov) * Math.min(1, dt * 3);
        this.camera.updateProjectionMatrix();
        const orbitAngle = Math.sin(postT * 0.38) * 0.58;
        const camR = 13.8;
        const goalX = this.podiumCenter.x + Math.sin(orbitAngle) * camR;
        const goalZ = this.podiumCenter.z + Math.cos(orbitAngle) * camR;
        const goalY = 4.3 + Math.sin(postT * 0.55) * 0.55;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 2.8));
        this.camera.lookAt(this.podiumCenter.x, 1.95, this.podiumCenter.z);

        // Periodic festive golden fireworks around the podium!
        if (!this._nextFireworkAt) this._nextFireworkAt = postT + 1.4;
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 1.35 + Math.random() * 1.1;
          this._spawnPodiumFireworkBurst();
        }
      }

      // Update Hyperspace Star-Lines stretching dynamically with warp speed!
      const streakLen = 0.45 + warpFactor * 18.0;
      const starAttr = this.starLines.geometry.attributes.position;
      const camZ = this.camera.position.z;
      for (let i = 0; i < this.starCount; i++) {
        const s = this.starData[i];
        s.z += dt * (4 + warpFactor * 140) * s.speed;
        if (s.z > camZ + 20) s.z = camZ - 210 - Math.random() * 60;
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
          ex.core.scale.setScalar(1 + easeOut * 3.8);
          ex.coreMat.opacity = Math.max(0, 1 - p * 1.65);
          ex.outer.scale.setScalar(1 + easeOut * 5.2);
          ex.outerMat.opacity = Math.max(0, (1 - p) * 0.72);
          ex.ring1.scale.setScalar(1 + easeOut * 6.8);
          ex.ring2.scale.setScalar(1 + easeOut * 6.4);
          ex.ring1.material.opacity = (1 - p) * 0.85;
          ex.ring2.material.opacity = (1 - p) * 0.85;

          const pAttr = ex.sparks.geometry.attributes.position;
          for (let k = 0; k < ex.vels.length; k++) {
            const v = ex.vels[k];
            pAttr.array[k * 3] += v.x * dt;
            pAttr.array[k * 3 + 1] += v.y * dt;
            pAttr.array[k * 3 + 2] += v.z * dt;
            v.multiplyScalar(Math.pow(0.28, dt));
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
