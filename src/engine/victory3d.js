// ============================================================================
// TERRA BREAKER 3D v9.0.1 — Snappy 15.30s AAA Blender-Grade 3D Victory Cinema
// Restores the tight, punchy 15.30s Drop #1 Podium Touchdown pacing (v8.1/v8.2)
// with natural, balanced studio colors (ZERO flashbangs!) and next-gen 3D:
//  - 0.00s -> 4.50s : Shot 1 — Low-angle hero close-up + 1.85s audio fade-in
//  - 4.50s -> 8.50s : Shot 2 — Star Wars Hyperspace Warp + FOV 92° + overtake & roll
//  - 8.50s -> 12.00s: Shot 3 — 4 Fresnel Planets, high-poly .glb asteroids & laser blasts
//  - 12.00s-> 14.55s: Shot 4 — Front-tracking action cam + snare-roll detonations
//  - 14.55s-> 15.30s: Shot 5 — 0.75s Bullet-Time Slow-Mo hover over Golden #1 Pedestal
//  - 15.30s (DROP!) : Shot 6 — Clean Podium Touchdown, .glb Championship Trophy,
//                     subtle distant high-sky fireworks & heroic 360° orbit!
// ============================================================================
(function (global) {
  'use strict';

  const DROP_SEC = 15.30; // Exact Xenogenesis Drop #1 in epic-outro.mp3!
  const _planetCanvasCache = new Map();

  // 7 Bespoke AAA Mode Cinema Directors (synced to Drop #1 @ 15.30s!)
  const MODE_CINEMAS = {
    grand_tour: {
      id: 'grand_tour',
      bgHex: 0x030612, fogHex: 0x030612, fogDensity: 0.00175,
      rimHex: 0x38bdf8, keyHex: 0xe8c468, fillHex: 0x38bdf8,
      primaryHex: 0xdcb858, secondaryHex: 0x3898c8,
      fwA: '#E8C468', fwB: '#7DD3FC',
      starCols: [0xc8dff2, 0x52a8dc, 0x8892dc, 0xe6d490]
    },
    chasse: {
      id: 'chasse',
      bgHex: 0x0d0904, fogHex: 0x120c05, fogDensity: 0.00165,
      rimHex: 0xfacc15, keyHex: 0xf59e0b, fillHex: 0x10b981,
      primaryHex: 0xfacc15, secondaryHex: 0x10b981,
      fwA: '#FACC15', fwB: '#34D399',
      starCols: [0xfef08a, 0xf59e0b, 0x34d399, 0xfffbeb]
    },
    survival: {
      id: 'survival',
      bgHex: 0x12040a, fogHex: 0x18050e, fogDensity: 0.0019,
      rimHex: 0xf43f8e, keyHex: 0xf43f8e, fillHex: 0x34d399,
      primaryHex: 0xf43f8e, secondaryHex: 0x34d399,
      fwA: '#F43F8E', fwB: '#34D399',
      starCols: [0xfda4af, 0xf43f8e, 0xfb923c, 0x6ee7b7]
    },
    duel: {
      id: 'duel',
      bgHex: 0x030916, fogHex: 0x040b1a, fogDensity: 0.0017,
      rimHex: 0xccff00, keyHex: 0xccff00, fillHex: 0x38bdf8,
      primaryHex: 0xccff00, secondaryHex: 0x38bdf8,
      fwA: '#CCFF00', fwB: '#38BDF8',
      starCols: [0xccff00, 0x38bdf8, 0xe0f2fe, 0x818cf8]
    },
    geophoto: {
      id: 'geophoto',
      bgHex: 0x070a16, fogHex: 0x0b0e1e, fogDensity: 0.00155,
      rimHex: 0xff8a3d, keyHex: 0xfbbf24, fillHex: 0x60a5fa,
      primaryHex: 0xff8a3d, secondaryHex: 0xfbbf24,
      fwA: '#FF8A3D', fwB: '#FDE68A',
      starCols: [0xfef3c7, 0xff8a3d, 0x93c5fd, 0xfcd34d]
    },
    blitz: {
      id: 'blitz',
      bgHex: 0x140404, fogHex: 0x1a0605, fogDensity: 0.00185,
      rimHex: 0xff3b30, keyHex: 0xff6b1a, fillHex: 0xfacc15,
      primaryHex: 0xff3b30, secondaryHex: 0xfacc15,
      fwA: '#FF3B30', fwB: '#FACC15',
      starCols: [0xffedd5, 0xf97316, 0xff3b30, 0xfef08a]
    },
    missile: {
      id: 'missile',
      bgHex: 0x76c4f8, fogHex: 0xa7dcfe, fogDensity: 0.0012,
      rimHex: 0xff7a1a, keyHex: 0xfffbeb, fillHex: 0x38bdf8,
      primaryHex: 0xff7a1a, secondaryHex: 0xccff00,
      fwA: '#FF7A1A', fwB: '#FACC15',
      starCols: [0xffffff, 0xfef08a, 0xff7a1a, 0x38bdf8]
    }
  };

  function makePlanetTexture(style) {
    if (_planetCanvasCache.has(style)) {
      const tex = new THREE.CanvasTexture(_planetCanvasCache.get(style));
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    }
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.scale(0.5, 0.5);

    if (style === 'sapphire') {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#071530');
      grad.addColorStop(0.20, '#16388c');
      grad.addColorStop(0.38, '#2b95d6');
      grad.addColorStop(0.54, '#1b357d');
      grad.addColorStop(0.74, '#4f55c4');
      grad.addColorStop(1, '#071228');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 64; i++) {
        const y = (i * 512) / 64;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(186,230,253,0.14)' : i % 3 === 1 ? 'rgba(8,14,34,0.22)' : 'rgba(99,102,241,0.12)';
        ctx.fillRect(0, y, 1024, 3 + (i % 5) * 2.2);
      }
      const storm = ctx.createRadialGradient(380, 220, 8, 380, 220, 68);
      storm.addColorStop(0, 'rgba(210,236,252,0.52)');
      storm.addColorStop(0.5, 'rgba(56,189,248,0.24)');
      storm.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = storm;
      ctx.beginPath();
      ctx.ellipse(380, 220, 74, 36, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'molten') {
      ctx.fillStyle = '#181018';
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(34,22,30,0.65)' : 'rgba(14,10,16,0.55)';
        ctx.beginPath();
        ctx.arc((i * 97) % 1024, (i * 53) % 512, 16 + (i % 34), 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 72; i++) {
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(235,105,36,0.82)' : 'rgba(218,162,40,0.55)';
        ctx.lineWidth = 1.8 + (i % 3);
        ctx.beginPath();
        let x = (i * 89) % 1024;
        let y = (i * 59) % 512;
        ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += ((k * 53 + i * 19) % 110) - 55;
          y += ((k * 37 + i * 23) % 80) - 40;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (style === 'emerald') {
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0, '#042624');
      grad.addColorStop(0.30, '#0d8278');
      grad.addColorStop(0.54, '#24b3a2');
      grad.addColorStop(0.78, '#0f6a63');
      grad.addColorStop(1, '#042624');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(204,251,241,0.12)' : 'rgba(6,40,38,0.18)';
        ctx.fillRect(0, (i * 512) / 48, 1024, 4 + (i % 4) * 2);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, '#0c4364');
      grad.addColorStop(0.45, '#2b95c9');
      grad.addColorStop(1, '#b8dcf0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 56; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.arc((i * 131) % 1024, (i * 73) % 512, 10 + (i % 24), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    _planetCanvasCache.set(style, c);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makePlanetCloudTexture() {
    if (_planetCanvasCache.has('__clouds__')) {
      const tex = new THREE.CanvasTexture(_planetCanvasCache.get('__clouds__'));
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    }
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    for (let i = 0; i < 80; i++) {
      const x = (i * 79) % 512;
      const y = 24 + ((i * 43) % 208);
      const rx = 26 + (i % 54);
      const ry = 5 + (i % 12);
      const g = ctx.createRadialGradient(x, y, 2, x, y, rx);
      g.addColorStop(0, 'rgba(225,240,252,0.20)');
      g.addColorStop(0.55, 'rgba(200,228,248,0.07)');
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
    _planetCanvasCache.set('__clouds__', c);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    return tex;
  }

  function makeSaturnRingTexture(hexA = '#a8d5ee', hexB = '#3898c8') {
    const key = `__saturn_${hexA}_${hexB}`;
    if (_planetCanvasCache.has(key)) return new THREE.CanvasTexture(_planetCanvasCache.get(key));
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const cassini = u > 0.61 && u < 0.68 ? 0.08 : 1.0;
      const edgeFade = Math.sin(u * Math.PI);
      const bands = 0.55 + 0.45 * Math.sin(u * 68) * Math.cos(u * 23);
      const alpha = Math.max(0, Math.min(0.68, edgeFade * bands * cassini * 0.62));
      ctx.fillStyle = u < 0.5 ? hexA : hexB;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, 0, 1, 32);
    }
    ctx.globalAlpha = 1;
    _planetCanvasCache.set(key, c);
    return new THREE.CanvasTexture(c);
  }

  function makeFresnelAtmosphere(radius, colorHex, intensity = 0.52) {
    const col = new THREE.Color(colorHex);
    return new THREE.Mesh(
      new THREE.SphereGeometry(radius * 1.11, 40, 30),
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
            float rim = pow(clamp(0.74 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 2.8);
            gl_FragColor = vec4(uColor, clamp(rim * uIntensity, 0.0, 0.65));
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
    const key = `__neb_${rgbaInner}_${rgbaMid}`;
    if (_planetCanvasCache.has(key)) return new THREE.CanvasTexture(_planetCanvasCache.get(key));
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
    _planetCanvasCache.set(key, c);
    return new THREE.CanvasTexture(c);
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
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.strokeText(label, 128, 86);
    return new THREE.CanvasTexture(c);
  }

  function makeHyperspaceTunnelTexture() {
    if (_planetCanvasCache.has('__tunnel__')) {
      const tex = new THREE.CanvasTexture(_planetCanvasCache.get('__tunnel__'));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 120; i++) {
      const x = (i * 41) % 512;
      const y = (i * 89) % 512;
      const h = 44 + (i % 5) * 38;
      const grad = ctx.createLinearGradient(x, y, x, y + h);
      const col =
        i % 3 === 0
          ? 'rgba(186,230,253,0.65)'
          : i % 3 === 1
            ? 'rgba(56,189,248,0.58)'
            : 'rgba(129,140,248,0.48)';
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, col);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 1.8 + (i % 3) * 1.1, h);
    }
    _planetCanvasCache.set('__tunnel__', c);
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

  // Sleek 3D Volumetric Triangle-Strip Plasma Ribbon (ZERO-allocation ring buffer + pre-baked colors!)
  function createVolumetricRibbon(segments, maxWidth, colorHex) {
    const positions = new Float32Array(segments * 2 * 3);
    const colors = new Float32Array(segments * 2 * 3);
    const halfWidths = new Float32Array(segments);
    const col = new THREE.Color(colorHex);
    const indices = [];
    for (let i = 0; i < segments; i++) {
      const frac = 1 - i / (segments - 1);
      halfWidths[i] = maxWidth * frac * frac * 0.5;
      const bright = frac * frac * 0.72;
      const vIdx = i * 6;
      colors[vIdx] = col.r * bright;
      colors[vIdx + 1] = col.g * bright;
      colors[vIdx + 2] = col.b * bright;
      colors[vIdx + 3] = col.r * bright;
      colors[vIdx + 4] = col.g * bright;
      colors[vIdx + 5] = col.b * bright;
      if (i < segments - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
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
    return {
      mesh,
      mat,
      segments,
      halfWidths,
      histPos: new Float32Array(segments * 3),
      histSide: new Float32Array(segments * 3),
      histLen: 0
    };
  }

  function updateVolumetricRibbon(ribbon, worldPos, sideVec, opacityVal) {
    const n = ribbon.segments;
    const hp = ribbon.histPos;
    const hs = ribbon.histSide;
    // Shift flat typed array in-place (zero GC allocations!)
    hp.copyWithin(3, 0, (n - 1) * 3);
    hs.copyWithin(3, 0, (n - 1) * 3);
    hp[0] = worldPos.x; hp[1] = worldPos.y; hp[2] = worldPos.z;
    hs[0] = sideVec.x; hs[1] = sideVec.y; hs[2] = sideVec.z;
    if (ribbon.histLen < n) ribbon.histLen++;

    const posAttr = ribbon.mesh.geometry.attributes.position;
    const arr = posAttr.array;
    const hw = ribbon.halfWidths;
    const maxIdx = ribbon.histLen - 1;
    for (let i = 0; i < n; i++) {
      const si = (i < maxIdx ? i : maxIdx) * 3;
      const px = hp[si], py = hp[si + 1], pz = hp[si + 2];
      const sx = hs[si] * hw[i], sy = hs[si + 1] * hw[i], sz = hs[si + 2] * hw[i];
      const vIdx = i * 6;
      arr[vIdx] = px - sx;
      arr[vIdx + 1] = py - sy;
      arr[vIdx + 2] = pz - sz;
      arr[vIdx + 3] = px + sx;
      arr[vIdx + 4] = py + sy;
      arr[vIdx + 5] = pz + sz;
    }
    posAttr.needsUpdate = true;
    ribbon.mat.opacity = opacityVal;
  }

  function buildGoldenCrown3D() {
    // High-poly Blender-compatible championship-trophy.glb (8,864 tris!)
    const glbTrophy = global.TBAssets3D && global.TBAssets3D.cloneModel
      ? global.TBAssets3D.cloneModel('trophy')
      : null;
    if (glbTrophy) {
      glbTrophy.scale.setScalar(0.62);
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

    async prepareAsync({ modeId = 'grand_tour', summary = [], winnerIds = [], sound = null, onLanded = null, onMusicEnded = null } = {}) {
      this.stop();
      if (!this.container || typeof THREE === 'undefined') {
        if (onLanded) onLanded();
        return false;
      }

      this._sessionToken = (this._sessionToken || 0) + 1;
      const myToken = this._sessionToken;

      this.modeId = MODE_CINEMAS[modeId] ? modeId : 'grand_tour';
      this.modeCfg = MODE_CINEMAS[this.modeId];
      this.modeSetpieces = null;
      this.missileCinema = null;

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
      this.shakeMag = 0;
      this.explosions = [];
      this.laserBolts = [];
      this.boostGates = [];
      this.sonicRings = [];
      this.asteroids = [];
      this.fieldAsteroids = [];
      this.asteroidInstMeshes = [];
      this.flightPlanetGroups = [];
      this.podiumArena = null;
      this.planets = [];
      this.planetClouds = [];
      this.podiumShips = [];
      this.holoRings = [];
      this.stadiumPillars = [];
      this.triggeredEvents = new Set();
      this._lastShot = -1;
      this._nextFireworkAt = 0;
      this._flightCulled = false;
      this._shadowFrame = 0;
      this.stadiumBeacon = null;
      this._flashEl = document.getElementById('victory-flash');

      // Pre-allocated scratch vectors & transform dummy (ZERO per-frame GC allocations!)
      this._dummy = new THREE.Object3D();
      this._vShip = new THREE.Vector3();
      this._vLook = new THREE.Vector3();
      this._vFar = new THREE.Vector3();
      this._vDir1 = new THREE.Vector3();
      this._vDir2 = new THREE.Vector3();
      this._vCamGoal = new THREE.Vector3();
      this._vLookGoal = new THREE.Vector3();
      this._vTmp1 = new THREE.Vector3();
      this._vTmp2 = new THREE.Vector3();
      this._vRight = new THREE.Vector3();
      this._vScaleBoost = new THREE.Vector3(1.48, 1.48, 1.48);
      this._vRivalPos = new THREE.Vector3();
      this._vRivalAhead = new THREE.Vector3();

      // Shared reusable VFX geometries (ZERO mid-flight geometry creation or GPU buffer stalls!)
      const markShared = (g) => { g.userData.sharedCached = true; return g; };
      this._sharedGeos = {
        sonicRing: markShared(new THREE.RingGeometry(0.9, 1.35, 48)),
        boltOuter: markShared(new THREE.CylinderGeometry(0.11, 0.11, 3.4, 8)),
        boltCore: markShared(new THREE.CylinderGeometry(0.045, 0.045, 3.1, 6)),
        expCore: markShared(new THREE.SphereGeometry(0.58, 16, 12)),
        expOuter: markShared(new THREE.SphereGeometry(1.15, 16, 12)),
        expRing: markShared(new THREE.RingGeometry(0.85, 1.35, 36)),
        rockShard: markShared(new THREE.DodecahedronGeometry(0.28, 0))
      };

      // Start pre-buffering audio & awaiting .glb studio models in parallel while curtain covers screen!
      const audioReadyPromise = this._preloadEpicOutroAudio();
      if (global.TBAssets3D && global.TBAssets3D.whenModelsReady) {
        await global.TBAssets3D.whenModelsReady(2000);
      }
      if (!this.running || this._sessionToken !== myToken) return false;

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      const isMobVic = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      this.scene = new THREE.Scene();
      if (this.modeId === 'missile') {
        this.scene.background = new THREE.Color(this.modeCfg.bgHex);
        this.scene.fog = new THREE.Fog(this.modeCfg.fogHex, 190, 560);
      } else {
        this.scene.fog = new THREE.FogExp2(this.modeCfg.fogHex, this.modeCfg.fogDensity);
      }

      this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 680);

      this.renderer = new THREE.WebGLRenderer({
        antialias: !isMobVic,
        alpha: false,
        powerPreference: 'high-performance'
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobVic ? 1.25 : 1.5));
      this.renderer.setSize(w, h);
      this.renderer.setClearColor(this.modeCfg.bgHex, 1);
      this.renderer.shadowMap.enabled = !isMobVic;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      const rest = (ms = 65) => new Promise((r) => setTimeout(() => requestAnimationFrame(r), ms));

      // Deep-Space Milky Way Skybox Dome (Space modes only; Missile uses sunlit daylight sky!)
      this.skyDomeWrap =
        this.modeId !== 'missile' && global.TBAssets3D && global.TBAssets3D.createDeepSpaceSkyDome
          ? global.TBAssets3D.createDeepSpaceSkyDome(520)
          : null;
      if (this.skyDomeWrap) this.scene.add(this.skyDomeWrap.mesh);
      await rest(55);
      if (!this.running || this._sessionToken !== myToken) return false;

      // Balanced Studio Reflections
      this.envWrap =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, this.modeId === 'missile' ? 'studio' : 'space')
          : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;
      await rest(70);
      if (!this.running || this._sessionToken !== myToken) return false;

      // Subtle, Cinema-Calibrated Bloom + Soft Highlight Roll-off (ZERO flashbang!)
      this.composerWrap =
        !isMobVic && global.TBAssets3D && global.TBAssets3D.createCinemaComposer
          ? global.TBAssets3D.createCinemaComposer(this.renderer, this.scene, this.camera, {
              strength: this.modeId === 'missile' ? 0.12 : 0.18,
              radius: 0.32,
              threshold: 0.88,
              aberration: 0.0003,
              vignette: this.modeId === 'missile' ? 0.12 : 0.20,
              exposure: this.modeId === 'missile' ? 1.02 : 0.96
            })
          : null;
      await rest(55);
      if (!this.running || this._sessionToken !== myToken) return false;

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

      // SPECIAL DAYLIGHT OPEN-WORLD 3D VALLEY FINALE FOR FRAPPE MISSILE 3D!
      if (this.modeId === 'missile') {
        await this._prepareMissileFinaleScene(myToken, rest, audioReadyPromise);
        if (!this.running || this._sessionToken !== myToken) return false;
        this._prepared = true;
        return true;
      }

      // Gentle spaced-out background build so CPU/GPU stay calm while CSS curtain glides at 60 FPS!
      this._setupLights();
      this._buildNebulaClouds();
      this._buildHyperspaceStars();
      this._buildHyperspaceTunnel();
      this._buildFlightPaths();
      await rest(65);
      if (!this.running || this._sessionToken !== myToken) return false;

      this._buildPlanets();
      await rest(70);
      if (!this.running || this._sessionToken !== myToken) return false;

      this._buildAsteroids();
      this._buildBoostGates();
      await rest(65);
      if (!this.running || this._sessionToken !== myToken) return false;

      this._buildShips();
      await rest(65);
      if (!this.running || this._sessionToken !== myToken) return false;

      this._buildPodiumArena();
      this._buildModeSetpieces(this.modeId);
      await rest(70);
      if (!this.running || this._sessionToken !== myToken) return false;

      // Pre-position dynamic Shot 1A launch frame & pre-compile ALL GPU shaders!
      const startPos = this.flightCurve.getPoint(0);
      const startLook = this.flightCurve.getPoint(0.03);
      this.winnerShipPivot.position.copy(startPos);
      this.winnerShipPivot.lookAt(startLook);
      if (this.rivalShipPivot) {
        this.rivalShipPivot.position.copy(this.rivalCurve.getPoint(0.02));
        this.rivalShipPivot.lookAt(this.rivalCurve.getPoint(0.05));
      }
      this.camera.position.copy(startPos).add(new THREE.Vector3(2.4, 0.65, 4.4));
      this.camera.fov = 46;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(startPos.clone().add(new THREE.Vector3(0, 0.2, -10.0)));
      if (this.skyDomeWrap) this.skyDomeWrap.mesh.position.copy(this.camera.position);

      // Pre-warm ALL dynamic VFX shader programs (explosions, shrapnel, sparks, sonic rings, bolts)
      // behind the opaque curtain so ZERO shader compilation happens mid-flight!
      const warmGroup = new THREE.Group();
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;
      const wpGeo = new THREE.BufferGeometry();
      wpGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0]), 3));
      wpGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1]), 3));
      const warmPts = new THREE.Points(wpGeo, new THREE.PointsMaterial({
        size: 0.1, map: sparkTex || null, vertexColors: true, transparent: true, opacity: 0.01,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const warmShard = new THREE.Mesh(this._sharedGeos.rockShard, new THREE.MeshStandardMaterial({
        color: 0x4b5568, emissive: 0xe89b2d, emissiveIntensity: 0.35, roughness: 0.82,
        metalness: 0.25, flatShading: true, transparent: true, opacity: 0.01
      }));
      const warmRing = new THREE.Mesh(this._sharedGeos.sonicRing, new THREE.MeshBasicMaterial({
        color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.01,
        blending: THREE.AdditiveBlending, depthWrite: false
      }));
      warmGroup.position.copy(startPos).add(new THREE.Vector3(0, 0, -6));
      warmGroup.add(warmPts, warmShard, warmRing);
      this.scene.add(warmGroup);

      // Keep crown3D & podiumEmbers visible during GPU compile + warm-up so 216 KB .glb trophy
      // buffers & PBR/shadow shaders upload BEFORE playback (ZERO touchdown shader stall!)
      if (this.crown3D) this.crown3D.visible = true;
      if (this.podiumEmbers) {
        this.podiumEmbers.points.visible = true;
        this.podiumEmbers.mat.opacity = 0.001;
      }
      if (this.renderer && this.renderer.shadowMap) {
        this.renderer.shadowMap.needsUpdate = true;
      }

      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {}

      // Render 2 silent GPU warm-up frames behind the opaque curtain so textures & shaders upload cleanly!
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

      // Clean up temporary shader pre-warm proxies; keep podiumArena ALWAYS visible (ZERO mid-race pop-in!)
      this.scene.remove(warmGroup);
      wpGeo.dispose();
      warmPts.material.dispose();
      warmShard.material.dispose();
      warmRing.material.dispose();
      if (this.crown3D) this.crown3D.visible = false;
      if (this.winnerPilot3D) this.winnerPilot3D.visible = false;
      if (this.tunnelMesh) this.tunnelMesh.visible = false;
      if (this.dropWave) this.dropWave.visible = false;
      if (this.podiumEmbers) {
        this.podiumEmbers.mat.opacity = 0;
        this.podiumEmbers.points.visible = false;
      }

      await audioReadyPromise;
      // Pre-wire Web Audio graph during the curtain hold so beginPlayback() is < 0.5ms with ZERO audio hitch!
      this._prepareAudioGraph();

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

    _triggerFlash(opacity = 0.16, durSec = 0.45) {
      if (!this._flashEl || opacity <= 0) return;
      this._flashEl.style.transition = 'none';
      this._flashEl.style.opacity = String(Math.min(0.22, opacity));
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
          setTimeout(finish, 1600);
        } catch {
          resolve();
        }
      });
    }

    _prepareAudioGraph() {
      if (this.audioCtx || !this.audioEl) return;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (AC && location.protocol && location.protocol.startsWith('http')) {
        try {
          const ctx = new AC();
          const src = ctx.createMediaElementSource(this.audioEl);
          const gain = ctx.createGain();
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.78;
          gain.gain.setValueAtTime(0.001, ctx.currentTime);
          src.connect(analyser);
          analyser.connect(gain);
          gain.connect(ctx.destination);
          this.audioCtx = ctx;
          this.gainNode = gain;
          this.analyser = analyser;
          this.freqData = new Uint8Array(analyser.frequencyBinCount);
        } catch {}
      }
    }

    _getVictoryTargetVol() {
      const base = this.sound && typeof this.sound.musicVolume === 'number' ? this.sound.musicVolume : 0.30;
      return Math.max(0, Math.min(0.65, base * 0.72));
    }

    _startPreparedAudio() {
      const isMuted = this.sound && this.sound.muted;
      const targetVol = this._getVictoryTargetVol();
      try {
        const audio = this.audioEl || new Audio('./epic-outro.mp3?v=8.2.0');
        audio.preload = 'auto';
        if (location.protocol && location.protocol.startsWith('http')) {
          audio.crossOrigin = 'anonymous';
        }
        audio.volume = 1.0;
        audio.currentTime = 0;
        this.audioEl = audio;
        if (!this.audioCtx) this._prepareAudioGraph();

        if (this.audioCtx && this.gainNode) {
          try {
            const nowT = this.audioCtx.currentTime;
            this.gainNode.gain.cancelScheduledValues(nowT);
            if (!isMuted && targetVol > 0.001) {
              this.gainNode.gain.setValueAtTime(0.001, nowT);
              this.gainNode.gain.linearRampToValueAtTime(targetVol, nowT + 1.85);
            } else {
              this.gainNode.gain.setValueAtTime(0.0, nowT);
            }
            if (this.audioCtx.state === 'suspended') this.audioCtx.resume().catch(() => {});
          } catch {
            audio.volume = isMuted ? 0 : targetVol;
          }
        } else {
          audio.volume = isMuted ? 0 : 0.01;
          if (!isMuted && targetVol > 0.001) {
            const t0 = performance.now();
            const fadeStep = () => {
              if (!this.running || !this.audioEl) return;
              const p = Math.min(1, (performance.now() - t0) / 1850);
              const curTarget = this.sound && this.sound.muted ? 0 : this._getVictoryTargetVol();
              this.audioEl.volume = p * curTarget;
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

    _getPortraitFraming() {
      const aspect = this.camera ? this.camera.aspect : (window.innerWidth / Math.max(1, window.innerHeight));
      if (aspect >= 0.95) return { distMul: 1, fovAdd: 0, lookYOff: 0, camYOff: 0 };
      const t = Math.min(1, Math.max(0, (0.95 - aspect) / 0.50));
      return {
        distMul: 1 + t * 0.48,
        fovAdd: t * 10.5,
        lookYOff: -t * 0.45,
        camYOff: t * 1.15
      };
    }

    skipToPodium() {
      if (!this.running || this.landedFired) return;
      if (this.audioEl && this.audioStarted) {
        try {
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, DROP_SEC - 0.05);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(this._getVictoryTargetVol(), this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = DROP_SEC;
      if (this.modeId === 'missile') {
        this._triggerMissileDrop();
        return;
      }
      this._triggerDropTouchdown();
      if (this.crown3D) this.crown3D.position.set(0, 4.65, 0);
      if (this.camera && this.podiumCenter) {
        const pf = this._getPortraitFraming();
        this.camera.position.set(this.podiumCenter.x, 4.5 + pf.camYOff, this.podiumCenter.z + 14.4 * pf.distMul);
        this.camera.fov = 45 + pf.fovAdd;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(this.podiumCenter.x, 2.3 + pf.lookYOff, this.podiumCenter.z);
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
            if (Array.isArray(obj.material)) obj.material.forEach((m) => { if (!m.userData || !m.userData.sharedCached) m.dispose(); });
            else if (!obj.material.userData || !obj.material.userData.sharedCached) obj.material.dispose();
          }
        });
      }
      if (this._sharedGeos) {
        Object.values(this._sharedGeos).forEach((g) => { try { g.dispose(); } catch {} });
        this._sharedGeos = null;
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
      // Natural cinema studio lighting (rich contrast, zero overexposed whites!)
      this.scene.add(new THREE.AmbientLight(0x88a8d8, 0.65));

      const sun = new THREE.DirectionalLight(0xfff4df, 1.45);
      sun.position.set(34, 42, 26);
      this.scene.add(sun);

      const cfg = this.modeCfg || MODE_CINEMAS.grand_tour;
      const rim = new THREE.DirectionalLight(cfg.rimHex, 1.05);
      rim.position.set(-36, 14, -30);
      this.scene.add(rim);

      this.shipLight = new THREE.PointLight(new THREE.Color(this.winner.color || '#38BDF8'), 1.5, 28);
      this.scene.add(this.shipLight);

      this.podKey = new THREE.PointLight(cfg.keyHex, 1.95, 52);
      this.podKey.position.set(0, 14, -338);
      this.podFill = new THREE.PointLight(cfg.fillHex, 1.25, 44);
      this.podFill.position.set(0, 6, -326);
      this.scene.add(this.podKey, this.podFill);

      // Dedicated Podium Shadow-Casting Hero Spotlight (ALWAYS castShadow=true so ZERO mid-flight shader recompile!)
      const podShadowLight = new THREE.DirectionalLight(0xfff3dc, 1.15);
      podShadowLight.position.set(10, 18, -330);
      podShadowLight.target.position.set(0, 0, -344);
      podShadowLight.castShadow = true;
      podShadowLight.shadow.mapSize.width = 1024;
      podShadowLight.shadow.mapSize.height = 1024;
      podShadowLight.shadow.camera.near = 4;
      podShadowLight.shadow.camera.far = 48;
      podShadowLight.shadow.camera.left = -16;
      podShadowLight.shadow.camera.right = 16;
      podShadowLight.shadow.camera.top = 16;
      podShadowLight.shadow.camera.bottom = -16;
      podShadowLight.shadow.bias = -0.0012;
      this.podShadowLight = podShadowLight;
      this.scene.add(podShadowLight, podShadowLight.target);
    }

    _buildNebulaClouds() {
      // Subtle atmospheric deep-space nebula clouds (never blinding!)
      const nebStyles = [
        ['rgba(56,189,248,0.14)', 'rgba(99,102,241,0.06)'],
        ['rgba(148,90,224,0.12)', 'rgba(56,189,248,0.05)'],
        ['rgba(45,190,175,0.12)', 'rgba(37,99,235,0.05)']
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
        [34, 18, 48, 135, 2],
        [-58, 22, -70, 125, 0],
        [68, -16, -150, 140, 1],
        [-64, 18, -240, 150, 2],
        [56, 26, -310, 145, 0],
        [0, 32, -410, 185, 1]
      ];
      for (const [x, y, z, s, mIdx] of placements) {
        const sp = new THREE.Sprite(mats[mIdx]);
        sp.position.set(x, y, z);
        sp.scale.set(s, s, 1);
        this.scene.add(sp);
      }
    }

    _buildHyperspaceStars() {
      this.starCount = 1250;
      this.starX = new Float32Array(this.starCount);
      this.starY = new Float32Array(this.starCount);
      this.starZ = new Float32Array(this.starCount);
      this.starSpd = new Float32Array(this.starCount);
      const positions = new Float32Array(this.starCount * 6);
      const colors = new Float32Array(this.starCount * 6);

      const sc = (this.modeCfg && this.modeCfg.starCols) || [0xc8dff2, 0x52a8dc, 0x8892dc, 0xe6d490];
      const palette = sc.map((hex) => new THREE.Color(hex));

      for (let i = 0; i < this.starCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 6 + Math.random() * 68;
        this.starX[i] = Math.cos(angle) * rad;
        this.starY[i] = Math.sin(angle) * rad;
        this.starZ[i] = -Math.random() * 440;
        this.starSpd[i] = 0.7 + Math.random() * 0.95;
        const col = palette[i & 3];

        const base = i * 6;
        colors[base] = col.r; colors[base + 1] = col.g; colors[base + 2] = col.b;
        colors[base + 3] = col.r; colors[base + 4] = col.g; colors[base + 5] = col.b;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      this.starLines = new THREE.LineSegments(
        geo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.72,
          blending: THREE.AdditiveBlending
        })
      );
      this.starLines.frustumCulled = false;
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
      this.tunnelMesh = new THREE.Mesh(new THREE.CylinderGeometry(16.0, 16.0, 110, 32, 1, true), this.tunnelMat);
      this.tunnelMesh.rotation.x = Math.PI / 2;
      this.scene.add(this.tunnelMesh);
    }

    _buildFlightPaths() {
      // Exact snappy v8.1/v8.2 344-unit course ending cleanly on Drop #1 (15.30s)!
      this.podiumCenter = new THREE.Vector3(0, 0, -344);
      this.podiumLandPos = new THREE.Vector3(0, 2.75, -344);

      this.flightCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(4.2, 0.8, 4),          // u = 0.00 (Dynamic sweeping launch!)
          new THREE.Vector3(-3.6, 3.0, -36),       // u ~ 0.12 (Immediate banking curve!)
          new THREE.Vector3(-7.4, 4.0, -98),       // u ~ 0.29 (Hyperspace overtake)
          new THREE.Vector3(9.5, -1.2, -168),      // u ~ 0.49 (Planet & Canyon sweep)
          new THREE.Vector3(-8.0, 4.2, -236),      // u ~ 0.69 (Laser gauntlet)
          new THREE.Vector3(3.2, 4.8, -296),       // u ~ 0.86 (Final dive)
          new THREE.Vector3(0, 4.6, -328),         // u ~ 0.96 (Bullet-time hover)
          this.podiumLandPos.clone()               // u = 1.00 (Golden #1 Pedestal!)
        ],
        false,
        'catmullrom',
        0.5
      );

      this.rivalCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-4.2, 1.4, -3),
          new THREE.Vector3(-3.6, 1.8, -30),
          new THREE.Vector3(-1.8, 2.6, -98),
          new THREE.Vector3(4.2, 0.2, -172),
          new THREE.Vector3(-12.2, 2.0, -242),
          new THREE.Vector3(-7.4, 3.4, -308),
          new THREE.Vector3(-4.6, 2.15, -345.4)
        ],
        false,
        'catmullrom',
        0.5
      );
    }

    _buildPlanets() {
      const cloudTex = makePlanetCloudTexture();

      // 1. Saturn-Ringed Sapphire Gas Giant + Fresnel Atmosphere + Clouds + Cassini Rings
      const p1Group = new THREE.Group();
      const p1Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(20, 56, 40),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.62, metalness: 0.10 })
      );
      const p1Cloud = new THREE.Mesh(
        new THREE.SphereGeometry(20.32, 48, 32),
        new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.42, depthWrite: false })
      );
      const p1Atmo = makeFresnelAtmosphere(20, '#38BDF8', 0.58);
      const ringGeo1 = new THREE.RingGeometry(25, 43, 96, 1);
      const rPos1 = ringGeo1.attributes.position;
      const rUv1 = ringGeo1.attributes.uv;
      for (let i = 0; i < rPos1.count; i++) {
        const rad = Math.hypot(rPos1.getX(i), rPos1.getY(i));
        rUv1.setXY(i, (rad - 25) / 18, 0.5);
      }
      const ring1 = new THREE.Mesh(
        ringGeo1,
        new THREE.MeshBasicMaterial({
          map: makeSaturnRingTexture('#b8dced', '#3898c8'),
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.62,
          depthWrite: false
        })
      );
      ring1.rotation.x = Math.PI * 0.42;
      ring1.rotation.y = 0.26;
      p1Group.add(p1Mesh, p1Cloud, p1Atmo, ring1);
      p1Group.position.set(36, 7, -142);
      this.scene.add(p1Group);
      this.planets.push({ obj: p1Mesh, spin: 0.12 });
      this.planetClouds.push({ obj: p1Cloud, spin: 0.18 });

      // 2. Molten Volcanic Exoplanet (natural glowing lava veins + 3D surface relief!)
      const p2Group = new THREE.Group();
      const moltenTex = makePlanetTexture('molten');
      const p2 = new THREE.Mesh(
        new THREE.SphereGeometry(14, 48, 36),
        new THREE.MeshStandardMaterial({
          map: moltenTex,
          bumpMap: moltenTex,
          bumpScale: 0.42,
          emissiveMap: moltenTex,
          emissive: 0xc2481a,
          emissiveIntensity: 0.52,
          roughness: 0.78,
          metalness: 0.12
        })
      );
      p2Group.add(p2, makeFresnelAtmosphere(14, '#E05A2B', 0.48));
      p2Group.position.set(-34, -5, -214);
      this.scene.add(p2Group);
      this.planets.push({ obj: p2, spin: -0.18 });

      // 3. Aurora Ice Moon (cratered glacial relief!)
      const p3Group = new THREE.Group();
      const iceTex = makePlanetTexture('ice');
      const p3 = new THREE.Mesh(
        new THREE.SphereGeometry(9.5, 40, 30),
        new THREE.MeshStandardMaterial({
          map: iceTex,
          bumpMap: iceTex,
          bumpScale: 0.28,
          roughness: 0.46,
          metalness: 0.18
        })
      );
      p3Group.add(p3, makeFresnelAtmosphere(9.5, '#7DD3FC', 0.52));
      p3Group.position.set(30, 13, -276);
      this.scene.add(p3Group);
      this.planets.push({ obj: p3, spin: 0.24 });

      // 4. Subtle Distant Horizon Planet behind the Stadium
      const p4Group = new THREE.Group();
      const p4Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(32, 48, 36),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('emerald'), roughness: 0.58, metalness: 0.14 })
      );
      p4Group.add(p4Mesh, makeFresnelAtmosphere(32, '#2DD4BF', 0.45));
      p4Group.position.set(0, 14, -455);
      this.scene.add(p4Group);
      this.planets.push({ obj: p4Mesh, spin: -0.06 });

      // 5. Golden-Rim Departure Exoplanet behind launch sector (enriches reverse/chase depth!)
      const p5Group = new THREE.Group();
      const p5Mesh = new THREE.Mesh(
        new THREE.SphereGeometry(22, 40, 30),
        new THREE.MeshStandardMaterial({ map: makePlanetTexture('sapphire'), roughness: 0.60, metalness: 0.14 })
      );
      p5Group.add(p5Mesh, makeFresnelAtmosphere(22, '#E8C468', 0.50));
      p5Group.position.set(-28, 16, 68);
      this.scene.add(p5Group);
      this.planets.push({ obj: p5Mesh, spin: 0.08 });
      this.flightPlanetGroups = [p1Group, p2Group, p3Group, p5Group];
    }

    _makeStudioAsteroid(radius, seed, fallbackMat) {
      const glbRock = global.TBAssets3D && global.TBAssets3D.cloneModel
        ? global.TBAssets3D.cloneModel('asteroid', false)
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

    _buildAsteroids() {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x525f78, roughness: 0.84, metalness: 0.22, flatShading: true });

      // 5 Beat-Synced Laser Target Asteroids placed cleanly ahead on outer flanks (NEVER in Shot 4 camera path!)
      this.beatExplosions = [
        { sec: 9.20, u: 0.52, off: new THREE.Vector3(8.8, 2.0, -12), cA: '#E89B2D', cB: '#D94826', scale: 1.15 },
        { sec: 10.75, u: 0.65, off: new THREE.Vector3(-8.8, 2.2, -12), cA: '#38A6DC', cB: '#6C74D6', scale: 1.2 },
        { sec: 12.25, u: 0.77, off: new THREE.Vector3(9.2, 2.0, -12), cA: '#D99324', cB: '#E6C96A', scale: 1.1 },
        { sec: 13.10, u: 0.84, off: new THREE.Vector3(-9.2, 1.8, -12), cA: '#2BB5A4', cB: '#38A6DC', scale: 1.15 },
        { sec: 13.95, u: 0.91, off: new THREE.Vector3(8.8, 2.4, -12), cA: '#DF642A', cB: '#E8BC52', scale: 1.2 }
      ].map((cfg, i) => {
        const pt = this.flightCurve.getPoint(cfg.u).add(cfg.off);
        const mesh = this._makeStudioAsteroid(2.2, i * 13 + 5, rockMat);
        mesh.position.copy(pt);
        this.scene.add(mesh);
        this.asteroids.push({ mesh, rad: 2.2, isTarget: true, rx: 0.55, ry: 0.75, rz: 0.4 });
        return { ...cfg, pos: pt, mesh };
      });

      // Pre-sample flight curve to guarantee a HUGE camera-safe corridor (ZERO asteroid clipping!)
      const curveSamples = [];
      for (let s = 0; s <= 72; s++) curveSamples.push(this.flightCurve.getPoint(s / 72));

      // 44 High-Poly Cratered Field Asteroids batched into InstancedMesh (2 draw calls instead of 88, 100% visually identical!)
      const fieldSpecs = [];
      for (let i = 0; i < 44; i++) {
        const u = 0.14 + (i / 44) * 0.72;
        const base = this.flightCurve.getPoint(u);
        const side = i % 2 === 0 ? 1 : -1;
        const rad = 0.85 + ((i * 7) % 10) * 0.24;
        const spreadX = side * (17.5 + ((i * 19) % 18));
        const spreadY = ((i * 23) % 24) - 12;
        const pos = new THREE.Vector3(base.x + spreadX, base.y + spreadY, base.z + (((i * 11) % 10) - 5));

        const minClear = 16.8 + rad;
        for (const sp of curveSamples) {
          const dx = pos.x - sp.x;
          const dy = pos.y - sp.y;
          const dz = pos.z - sp.z;
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < minClear * minClear) {
            const d = Math.max(0.01, Math.sqrt(d2));
            const push = (minClear - d) + 2.0;
            pos.x += (dx / d) * push;
            pos.y += (dy / d) * push;
          }
        }
        if (pos.distanceTo(this.podiumCenter) < 30 + rad) continue;

        const seed = i * 6.1;
        fieldSpecs.push({
          x: pos.x,
          y: pos.y,
          z: pos.z,
          sx: rad * (0.86 + ((seed * 13) % 10) * 0.03),
          sy: rad * (0.82 + ((seed * 7) % 10) * 0.035),
          sz: rad * (0.88 + ((seed * 17) % 10) * 0.028),
          ax: 0,
          ay: 0,
          az: 0,
          rx: (Math.random() - 0.5) * 1.4,
          ry: (Math.random() - 0.5) * 1.4,
          rz: (Math.random() - 0.5) * 1.1,
          rad
        });
      }

      this.fieldAsteroids = fieldSpecs;
      const count = fieldSpecs.length;
      if (count > 0) {
        const rawGlb = global.TBAssets3D && global.TBAssets3D.getModelRaw
          ? global.TBAssets3D.getModelRaw('asteroid')
          : null;
        const subMeshes = [];
        if (rawGlb) {
          rawGlb.traverse((ch) => {
            if (ch.isMesh && ch.geometry && ch.material) {
              subMeshes.push({ geo: ch.geometry, mat: ch.material.clone() });
            }
          });
        }
        if (subMeshes.length === 0) {
          subMeshes.push({ geo: makeAsteroidGeometry(1.0, 2.3), mat: rockMat });
        }

        const dummy = this._dummy;
        for (const sm of subMeshes) {
          const inst = new THREE.InstancedMesh(sm.geo, sm.mat, count);
          inst.frustumCulled = false;
          for (let i = 0; i < count; i++) {
            const f = fieldSpecs[i];
            dummy.position.set(f.x, f.y, f.z);
            dummy.rotation.set(f.ax, f.ay, f.az);
            dummy.scale.set(f.sx, f.sy, f.sz);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          this.scene.add(inst);
          this.asteroidInstMeshes.push(inst);
        }
      }
    }

    _buildBoostGates() {
      // 5 Sleek Luminous Hexagonal Speed Boost Gates starting right in the dynamic opening!
      const gateUs = [0.10, 0.26, 0.46, 0.66, 0.84];
      gateUs.forEach((u, idx) => {
        const pos = this.flightCurve.getPoint(u);
        const tan = this.flightCurve.getTangent(u);
        const col = idx % 2 === 0 ? 0x3898c8 : 0xdcb858;
        const g = new THREE.Group();
        g.position.copy(pos);
        g.lookAt(pos.clone().add(tan));

        const mat = new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending
        });
        const outerHex = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.16, 10, 6), mat);
        const innerHex = new THREE.Mesh(
          new THREE.TorusGeometry(4.9, 0.06, 8, 6),
          new THREE.MeshBasicMaterial({
            color: 0xe2f0fc,
            transparent: true,
            opacity: 0.34,
            blending: THREE.AdditiveBlending
          })
        );
        g.add(outerHex, innerHex);
        this.scene.add(g);
        this.boostGates.push({ group: g, outerHex, innerHex, mat, u, triggered: false });
      });
    }

    _spawnSonicBoomRing(pos, dirVec, colorHex = '#38BDF8') {
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring = new THREE.Mesh(this._sharedGeos.sonicRing, mat);
      ring.position.copy(pos);
      ring.lookAt(this._vTmp1.copy(pos).add(dirVec));
      this.scene.add(ring);
      this.sonicRings.push({ mesh: ring, mat, age: 0, maxAge: 0.85 });
    }

    _buildShips() {
      this.winnerShipPivot = new THREE.Group();
      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.52, this.winner)
        : new THREE.Group();
      this.winnerShipPivot.add(this.winnerShip);
      this.scene.add(this.winnerShipPivot);

      // Sleek 3D Volumetric Wingtip Plasma Ribbons (natural balanced glow)
      this.winnerRibbons = [-0.50, 0.50].map((xOff, idx) => {
        const col = idx === 0 ? this.winner.color || '#38BDF8' : '#E8C96A';
        const ribbon = createVolumetricRibbon(44, 0.30, col);
        this.scene.add(ribbon.mesh);
        return { xOff, ribbon };
      });

      this.rivalShipPivot = null;
      if (this.runnersUp.length >= 1 && global.TBShips) {
        const r2 = this.runnersUp[0];
        this.rivalShipPivot = new THREE.Group();
        this.rivalShip = global.TBShips.buildShipMesh(r2.avatar || 'valkyrie', r2.color || '#F43F8E', 1.24, r2);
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
      const deckTex = global.TBAssets3D && global.TBAssets3D.getStadiumDeckTextures
        ? global.TBAssets3D.getStadiumDeckTextures()
        : null;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      // PBR Machined Radial Orbital Stadium Floor Deck (receives real soft 3D shadows!)
      const deckMat = new MatClass({
        color: 0x10192e,
        metalness: 0.76,
        roughness: 0.34,
        clearcoat: 0.38,
        clearcoatRoughness: 0.24,
        envMapIntensity: 0.85
      });
      if (deckTex) {
        deckMat.map = deckTex.map;
        deckMat.normalMap = deckTex.normalMap;
        deckMat.normalScale = new THREE.Vector2(0.32, 0.32);
      } else if (pbrTex) {
        deckMat.normalMap = pbrTex.hullNormalMap;
        deckMat.normalScale = new THREE.Vector2(0.28, 0.28);
      }
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(16.0, 17.8, 0.9, 48), deckMat);
      deck.position.y = -0.45;
      deck.receiveShadow = true;
      arena.add(deck);

      // Sculpted Beveled Metallic Arena Rim & 8 Structural Titanium Pylons!
      const rimMetalMat = new MatClass({
        color: 0x1a2640,
        metalness: 0.86,
        roughness: 0.26,
        clearcoat: 0.45,
        envMapIntensity: 0.95
      });
      const outerRim = new THREE.Mesh(new THREE.TorusGeometry(16.2, 0.36, 14, 64), rimMetalMat);
      outerRim.rotation.x = Math.PI / 2;
      outerRim.position.y = 0.02;
      outerRim.receiveShadow = true;
      arena.add(outerRim);

      const goldRimTrim = new THREE.Mesh(
        new THREE.TorusGeometry(15.75, 0.09, 10, 64),
        new THREE.MeshStandardMaterial({ color: 0xdcb858, metalness: 0.90, roughness: 0.22 })
      );
      goldRimTrim.rotation.x = Math.PI / 2;
      goldRimTrim.position.y = 0.16;
      arena.add(goldRimTrim);

      // 6 Amphitheater Titanium Pylons strictly in the BACK/SIDE arc (front camera view 100% open!)
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * (0.14 + (i / 5) * 0.72); // Strictly -Z semicircle behind podium!
        const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 1.3), rimMetalMat);
        pylon.position.set(Math.cos(a) * 16.4, 1.5, Math.sin(a) * 16.4);
        pylon.lookAt(0, 1.5, 0);
        pylon.rotateX(-0.22);
        pylon.castShadow = true;
        pylon.receiveShadow = true;
        arena.add(pylon);
      }

      // 3 Subtle Tilted Orbital Stadium Arches framing the amphitheater background
      const mPrim = (this.modeCfg && this.modeCfg.primaryHex) || 0xdcb858;
      const mSec = (this.modeCfg && this.modeCfg.secondaryHex) || 0x3898c8;
      for (let i = 0; i < 3; i++) {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(18.5 + i * 2.2, 0.14, 12, 84, Math.PI),
          new THREE.MeshBasicMaterial({
            color: i === 1 ? mPrim : mSec,
            transparent: true,
            opacity: 0.32,
            blending: THREE.AdditiveBlending
          })
        );
        arch.rotation.y = (i - 1) * 0.36;
        arch.position.set(0, 0.2, -3.5);
        arena.add(arch);
      }

      // Rotating Stadium Floor Rings (mode-signature accents!)
      const ringConfigs = [
        { r1: 9.8, r2: 10.1, col: mSec, op: 0.48, y: 0.03, speed: 0.34 },
        { r1: 13.0, r2: 13.28, col: mPrim, op: 0.44, y: 0.05, speed: -0.26 },
        { r1: 6.5, r2: 6.7, col: 0xa8d5ee, op: 0.36, y: 0.04, speed: 0.50 }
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

      // 8 Sweeping Esport Amphitheater Sky-Beams STRICTLY BEHIND THE PODIUM (NEVER in front of camera!)
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI * (0.12 + (i / 7) * 0.76); // pz <= -5.6 (100% behind all pedestals!)
        const px = Math.cos(a) * 15.6;
        const pz = Math.sin(a) * 15.6;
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
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.88, 28, 12, 1, true), mat);
        pillar.position.y = 14;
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
            opacity: 0.55,
            blending: THREE.AdditiveBlending
          })
        );
        holoHalo.rotation.x = -Math.PI / 2;
        holoHalo.position.y = h + 0.20;
        this.holoRings.push({ mesh: holoHalo, baseOp: 0.55, speed: 0.85 });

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
        const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 15, 24, 1, true), beamMat);
        beam.position.y = h + 7.2;
        this.stadiumPillars.push({ mesh: beam, mat: beamMat, isPedestalBeam: true, baseOp: beamOp });

        g.add(body, topCap, holoHalo, badge, beam);
        arena.add(g);
        return h;
      };

      // #1 Center Gold Pedestal
      makePedestal(0, 0, 1.85, 0xdcb858, 0.12, '#1', '#E8C468');

      // #2 Left Silver Pedestal
      if (this.runnersUp.length >= 1) {
        makePedestal(-4.6, -1.4, 1.25, 0x7cb8e8, 0.08, '#2', '#93C5FD');
      }

      // #3 Right Bronze Pedestal
      if (this.runnersUp.length >= 2) {
        const h3 = makePedestal(4.6, -1.4, 0.9, 0xd98a2b, 0.07, '#3', '#E89B3C');
        const p3 = this.runnersUp[1];
        if (global.TBShips) {
          const s3 = global.TBShips.buildShipMesh(p3.avatar || 'satellite', p3.color || '#F59E0B', 1.15, p3);
          s3.position.set(4.6, h3 + 0.9, -1.4);
          s3.rotation.y = -0.32;
          arena.add(s3);
          this.podiumShips.push({ mesh: s3, baseY: h3 + 0.9, phase: 2.4 });
        }
      }

      // Winner's Customized 3D Pilot celebrating with a Fortnite Victory Dance beside the #1 Pedestal!
      this.winnerPilot3D = null;
      if (global.TBPilots) {
        this.winnerPilot3D = global.TBPilots.buildPilotMesh(this.winner, { seated: false, scale: 1.05 });
        this.winnerPilot3D.position.set(1.65, 0.12, 2.35);
        this.winnerPilot3D.rotation.y = -0.28;
        this.winnerPilot3D.visible = true;
        global.TBPilots.triggerPilotEmote(this.winnerPilot3D, 'dance', 180);
        arena.add(this.winnerPilot3D);
      }

      // High-Poly Sculpted .glb Championship Trophy & Crown + Orbiting Stardust Halo above #1!
      this.crown3D = buildGoldenCrown3D();
      this.crown3D.traverse((ch) => {
        if (ch.isMesh) { ch.castShadow = true; ch.receiveShadow = true; }
      });
      const haloCount = 36;
      const haloPos = new Float32Array(haloCount * 3);
      for (let i = 0; i < haloCount; i++) {
        const a = (i / haloCount) * Math.PI * 2;
        const r = 1.45 + (i % 3) * 0.28;
        haloPos[i * 3] = Math.cos(a) * r;
        haloPos[i * 3 + 1] = 0.7 + Math.sin(a * 3) * 0.45;
        haloPos[i * 3 + 2] = Math.sin(a) * r;
      }
      const haloGeo = new THREE.BufferGeometry();
      haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;
      const trophyHalo = new THREE.Points(
        haloGeo,
        new THREE.PointsMaterial({
          color: 0xe8c468,
          size: 0.22,
          map: sparkTex || null,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      this.crown3D.add(trophyHalo);
      this.crown3D.position.set(0, 8.2, 0);
      this.crown3D.visible = false;
      arena.add(this.crown3D);

      // Subtle Golden Floor Shockwave Ring (clean non-blinding pulse on Drop!)
      this.dropWaveMat = new THREE.MeshBasicMaterial({
        color: 0xdcb858,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dropWave = new THREE.Mesh(new THREE.RingGeometry(1.2, 2.6, 72), this.dropWaveMat);
      this.dropWave.rotation.x = -Math.PI / 2;
      this.dropWave.position.y = 0.25;
      arena.add(this.dropWave);

      // Grand World-Finals Orbital Championship Halo + 6 Sculpted Golden Chevron Crests strictly behind the podium!
      const haloGroup = new THREE.Group();
      haloGroup.position.set(0, 5.6, -12.8);
      const goldHaloMat = new MatClass({
        color: 0xe8c468,
        emissive: 0xdcb858,
        emissiveIntensity: 0.34,
        metalness: 0.92,
        roughness: 0.18,
        clearcoat: 0.7
      });
      const outerGoldRing = new THREE.Mesh(
        new THREE.TorusGeometry(10.8, 0.16, 16, 84),
        goldHaloMat
      );
      const chevronGeo = new THREE.OctahedronGeometry(0.42, 0);
      for (let c = 0; c < 6; c++) {
        const ca = (c / 6) * Math.PI * 2;
        const crest = new THREE.Mesh(chevronGeo, goldHaloMat);
        crest.position.set(Math.cos(ca) * 10.8, Math.sin(ca) * 10.8, 0);
        crest.scale.set(0.65, 1.55, 0.55);
        crest.rotation.z = ca + Math.PI / 2;
        outerGoldRing.add(crest);
      }
      const innerCyanRing = new THREE.Mesh(
        new THREE.TorusGeometry(8.9, 0.08, 12, 72),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.42,
          blending: THREE.AdditiveBlending
        })
      );
      innerCyanRing.rotation.x = 0.24;
      haloGroup.add(outerGoldRing, innerCyanRing);
      arena.add(haloGroup);
      this.podiumGrandHalo = { group: haloGroup, outer: outerGoldRing, inner: innerCyanRing };

      // Subtle Distant Horizon Beacon Spine (lets players spot the legendary Stadium smoothly from afar, fades out on approach!)
      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xe8c468,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 3.8, 72, 16, 1, true), beaconMat);
      beacon.position.set(0, 36, 0);
      arena.add(beacon);
      this.stadiumBeacon = { mesh: beacon, mat: beaconMat };

      // Celebratory Rising Golden Embers around the stadium (activated on Drop #1!)
      const emberCount = 90;
      const emberPos = new Float32Array(emberCount * 3);
      const emberCol = new Float32Array(emberCount * 3);
      const emberData = [];
      const cGold = new THREE.Color('#F3DC96');
      const cSky = new THREE.Color('#7DD3FC');
      for (let i = 0; i < emberCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 2.6 + Math.random() * 11.5;
        const y = Math.random() * 12.0;
        emberPos[i * 3] = Math.cos(ang) * rad;
        emberPos[i * 3 + 1] = y;
        emberPos[i * 3 + 2] = Math.sin(ang) * rad - 1.5;
        const c = i % 3 === 0 ? cSky : cGold;
        emberCol[i * 3] = c.r;
        emberCol[i * 3 + 1] = c.g;
        emberCol[i * 3 + 2] = c.b;
        emberData.push({ spd: 1.1 + Math.random() * 1.8, phase: Math.random() * Math.PI * 2 });
      }
      const emberGeo = new THREE.BufferGeometry();
      emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
      emberGeo.setAttribute('color', new THREE.BufferAttribute(emberCol, 3));
      const emberMat = new THREE.PointsMaterial({
        size: 0.26,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const emberPoints = new THREE.Points(emberGeo, emberMat);
      arena.add(emberPoints);
      this.podiumEmbers = { points: emberPoints, mat: emberMat, data: emberData };

      this.podiumArena = arena;
      this.scene.add(arena);
    }

    _spawnLaserBolt(fromPos, targetPos, colorHex = '#38BDF8') {
      const dir = this._vTmp1.copy(targetPos).sub(fromPos);
      const dist = dir.length();
      const group = new THREE.Group();
      group.position.copy(fromPos);
      group.quaternion.setFromUnitVectors(this._vTmp2.set(0, 1, 0), dir.normalize());

      const outerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending
      });
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending
      });
      const outer = new THREE.Mesh(this._sharedGeos.boltOuter, outerMat);
      const core = new THREE.Mesh(this._sharedGeos.boltCore, coreMat);
      group.add(outer, core);
      this.scene.add(group);
      this.laserBolts.push({
        mesh: group,
        outer,
        core,
        outerMat,
        coreMat,
        start: fromPos.clone(),
        end: targetPos.clone(),
        age: 0,
        dur: Math.max(0.12, Math.min(0.22, dist / 145))
      });
    }

    _spawnExplosion(pos, colorA = '#E89B2D', colorB = '#D94826', scaleMult = 1.0, playSfx = true) {
      const group = new THREE.Group();
      group.position.copy(pos);

      // Tasteful warm explosion core (NO blinding white flashbang sphere!)
      const coreMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#FFE8B0'),
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.Mesh(this._sharedGeos.expCore, coreMat);
      core.scale.setScalar(scaleMult);

      const outerMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorA),
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const outer = new THREE.Mesh(this._sharedGeos.expOuter, outerMat);
      outer.scale.setScalar(scaleMult);

      const ringMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorB),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const ring1 = new THREE.Mesh(this._sharedGeos.expRing, ringMat);
      const ring2 = new THREE.Mesh(this._sharedGeos.expRing, ringMat.clone());
      ring1.scale.setScalar(scaleMult);
      ring2.scale.setScalar(scaleMult);
      ring2.rotation.x = Math.PI / 2;
      ring1.rotation.y = 0.5;

      const pCount = 120;
      const pPos = new Float32Array(pCount * 3);
      const pCol = new Float32Array(pCount * 3);
      const vels = [];
      const cA = new THREE.Color(colorA);
      const cB = new THREE.Color(colorB);
      const cWarm = new THREE.Color('#FDE68A');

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
        const cPick = i % 3 === 0 ? cWarm : i % 3 === 1 ? cA : cB;
        pCol[i * 3] = cPick.r;
        pCol[i * 3 + 1] = cPick.g;
        pCol[i * 3 + 2] = cPick.b;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;
      const pMat = new THREE.PointsMaterial({
        size: 0.44 * scaleMult,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0.86,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sparks = new THREE.Points(pGeo, pMat);

      // 10 Tumbling 3D Rocky Asteroid Shrapnel Chunks spinning out of the detonation (shared geo!)
      const debris = [];
      const rockShardGeo = this._sharedGeos.rockShard;
      const rockShardMat = new THREE.MeshStandardMaterial({
        color: 0x4b5568,
        emissive: new THREE.Color(colorA),
        emissiveIntensity: 0.35,
        roughness: 0.82,
        metalness: 0.25,
        flatShading: true,
        transparent: true,
        opacity: 1
      });
      for (let d = 0; d < 10; d++) {
        const shard = new THREE.Mesh(rockShardGeo, rockShardMat);
        shard.scale.set(
          (0.7 + Math.random() * 0.9) * scaleMult,
          (0.5 + Math.random() * 0.7) * scaleMult,
          (0.7 + Math.random() * 0.8) * scaleMult
        );
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (7 + Math.random() * 11) * scaleMult;
        group.add(shard);
        debris.push({
          mesh: shard,
          vel: new THREE.Vector3(Math.sin(phi) * Math.cos(theta) * spd, Math.cos(phi) * spd, Math.sin(phi) * Math.sin(theta) * spd),
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9
        });
      }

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
        scaleMult,
        sparks,
        pMat,
        vels,
        debris,
        debrisMat: rockShardMat,
        age: 0,
        maxAge: 1.8
      });

      this.shakeMag = Math.max(this.shakeMag, 0.36 * scaleMult);
      if (playSfx && this.sound && this.sound.playSpaceExplosion) {
        this.sound.playSpaceExplosion();
      }
    }

    _spawnPodiumFireworkBurst() {
      // Subtle, classy distant high-sky sparks far behind the stadium arches (flat Float32Array vels = ZERO Vector3 alloc!)
      const side = Math.random() < 0.5 ? -1 : 1;
      const group = new THREE.Group();
      const zSign = this.modeId === 'missile' ? 1 : -1;
      group.position.set(
        this.podiumCenter.x + side * (9.5 + Math.random() * 11.0),
        this.podiumCenter.y + 9.2 + Math.random() * 5.0,
        this.podiumCenter.z + zSign * (16.5 + Math.random() * 10.0)
      );
      const colA = Math.random() < 0.55 ? (this.modeCfg?.fwA || '#E8C468') : (this.winner.color || '#38BDF8');
      const colB = Math.random() < 0.5 ? (this.modeCfg?.fwB || '#7DD3FC') : '#F3DC96';

      const pCount = 52;
      const pPos = new Float32Array(pCount * 3);
      const pCol = new Float32Array(pCount * 3);
      const flatVels = new Float32Array(pCount * 3);
      const cA = new THREE.Color(colA);
      const cB = new THREE.Color(colB);

      for (let i = 0; i < pCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 4.0 + Math.random() * 5.0;
        const sp = Math.sin(phi) * spd;
        flatVels[i * 3] = sp * Math.cos(theta);
        flatVels[i * 3 + 1] = Math.cos(phi) * spd;
        flatVels[i * 3 + 2] = sp * Math.sin(theta);
        const cp = (i & 1) === 0 ? cA : cB;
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
        opacity: 0.68,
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
        flatVels,
        pCount,
        age: 0,
        maxAge: 2.0
      });
    }

    _triggerDropTouchdown() {
      if (this.landedFired) return;
      this.landedFired = true;
      this.dropAge = 0;

      // Gentle warm arrival pulse (0.16 max — NEVER a blinding flashbang!)
      this._triggerFlash(0.16, 0.42);

      this.winnerShipPivot.position.copy(this.podiumLandPos);
      this.winnerShipPivot.rotation.set(0, 0, 0);
      if (this.rivalShipPivot) {
        this.rivalShipPivot.position.set(this.podiumCenter.x - 4.6, 2.15, this.podiumCenter.z - 1.4);
        this.rivalShipPivot.rotation.set(0, 0.32, 0);
      }

      if (this.winnerPilot3D) {
        this.winnerPilot3D.visible = true;
        if (global.TBPilots) global.TBPilots.triggerPilotEmote(this.winnerPilot3D, 'dance', 180);
      }
      if (this.crown3D) {
        this.crown3D.visible = true;
        this.crown3D.position.set(0, 8.2, 0);
      }

      this.tunnelMat.opacity = 0;
      if (this.tunnelMesh) this.tunnelMesh.visible = false;
      if (this.podiumArena) this.podiumArena.visible = true;
      if (this.podiumEmbers) this.podiumEmbers.points.visible = true;
      for (const wr of this.winnerRibbons) wr.ribbon.mesh.visible = false;

      // Soft perimeter stadium beams
      for (const p of this.stadiumPillars) {
        if (!p.isPedestalBeam) p.mat.opacity = 0.11;
      }

      this._triggerModeDropClimax();

      // Synchronized 5-volley high-sky stadium firework fan behind the arches!
      [0, 260, 520, 860, 1240].forEach((ms) => {
        if (ms === 0) this._spawnPodiumFireworkBurst();
        else setTimeout(() => { if (this.running) this._spawnPodiumFireworkBurst(); }, ms);
      });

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

      // Live-sync Victory music volume with Mute toggle & Lobby music slider after fade-in
      if (t > 1.92) {
        const desiredVol = this.sound && this.sound.muted ? 0 : this._getVictoryTargetVol();
        if (this.gainNode && this.audioCtx) {
          if (Math.abs(this.gainNode.gain.value - desiredVol) > 0.008) {
            this.gainNode.gain.setTargetAtTime(desiredVol, this.audioCtx.currentTime, 0.06);
          }
        } else if (this.audioEl && Math.abs(this.audioEl.volume - desiredVol) > 0.008) {
          this.audioEl.volume = desiredVol;
        }
      }

      if (this.modeId === 'missile') {
        this._tickMissileFinale(t, dt, bass);
        return;
      }

      // Podium Arena stays ALWAYS visible from t=0 so it emerges organically out of the cosmic mist (ZERO pop-in!).
      // Refresh podium shadow map gently every 3rd frame once approaching/on podium (ZERO shader recompile, 67% less GPU cost!)
      if (this.renderer && this.renderer.shadowMap && t >= 14.55) {
        this._shadowFrame = (this._shadowFrame + 1) % 3;
        if (this._shadowFrame === 0) this.renderer.shadowMap.needsUpdate = true;
      }
      // Distant stadium beacon gently fades away as we approach the arena cleanly
      if (this.stadiumBeacon) {
        const bOp = t < 11.5 ? 0.14 : t < 14.2 ? 0.14 * (1 - (t - 11.5) / 2.7) : 0;
        const showB = bOp > 0.002;
        if (this.stadiumBeacon.mesh.visible !== showB) this.stadiumBeacon.mesh.visible = showB;
        if (showB) this.stadiumBeacon.mat.opacity = bOp;
      }

      if (!this._flightCulled && t >= DROP_SEC + 0.25) {
        this._flightCulled = true;
        for (const inst of this.asteroidInstMeshes) inst.visible = false;
        for (const g of this.boostGates) g.group.visible = false;
        for (const pg of this.flightPlanetGroups) pg.visible = false;
      }

      if (!this._flightCulled) {
        for (const p of this.planets) p.obj.rotation.y += dt * p.spin;
        for (const pc of this.planetClouds) pc.obj.rotation.y += dt * pc.spin;
        for (const a of this.asteroids) {
          if (!a.mesh.visible) continue;
          a.mesh.rotation.x += dt * a.rx;
          a.mesh.rotation.y += dt * a.ry;
          a.mesh.rotation.z += dt * a.rz;
        }
      } else if (this.planets.length >= 4) {
        // Keep horizon planet #4 behind stadium smoothly spinning!
        const hp = this.planets[3];
        hp.obj.rotation.y += dt * hp.spin;
      }

      if (t >= 8.0) {
        for (const hr of this.holoRings) {
          hr.mesh.rotation.z += dt * hr.speed * (1 + bass * 0.55);
          hr.mesh.material.opacity = Math.min(0.85, hr.baseOp * (0.88 + bass * 0.32));
        }
        for (const ps of this.podiumShips) {
          ps.mesh.position.y = ps.baseY + Math.sin(t * 2.2 + ps.phase) * 0.14;
          if (global.TBShips) global.TBShips.animateShip(ps.mesh, t);
        }
      }

      const warpIntensity =
        t < 4.5
          ? 0.34 + smoothstep(0.0, 4.5, t) * 0.28
          : t < 14.55
            ? 0.56 + 0.44 * smoothstep(4.5, 5.4, t)
            : t < DROP_SEC
              ? (1 - smoothstep(14.55, DROP_SEC, t)) * 0.22
              : 0;

      // Subtle, natural non-flashbang cinema Bloom & micro-aberration
      if (this.composerWrap) {
        if (t < DROP_SEC) {
          this.composerWrap.bloomPass.strength = 0.16 + warpIntensity * 0.08;
          this.composerWrap.bloomPass.threshold = 0.88;
          this.composerWrap.cinemaPass.uniforms.uAberration.value = 0.0002 + warpIntensity * 0.0010;
        } else {
          this.composerWrap.bloomPass.strength = 0.14 + bass * 0.04;
          this.composerWrap.bloomPass.threshold = 0.90;
          this.composerWrap.cinemaPass.uniforms.uAberration.value = 0.0002;
        }
      }

      if (t < DROP_SEC) {
        // Energetic opening curve (0 -> 0.14 in first 4.5s -> zero slow monotony!)
        let u = 0;
        if (t < 4.5) {
          u = 0.14 * (t / 4.5);
        } else if (t < 14.55) {
          u = 0.14 + 0.82 * ((t - 4.5) / 10.05);
        } else {
          const sp = (t - 14.55) / (DROP_SEC - 14.55);
          u = 0.96 + 0.04 * (1 - Math.pow(1 - sp, 2.2));
        }

        const shipPos = this.flightCurve.getPoint(Math.min(1, u), this._vShip);
        const lookAhead = this.flightCurve.getPoint(Math.min(1, u + 0.025), this._vLook);
        const lookFar = this.flightCurve.getPoint(Math.min(1, u + 0.055), this._vFar);

        this.winnerShipPivot.position.copy(shipPos);
        this.winnerShipPivot.lookAt(lookAhead);

        const dir1 = this._vDir1.copy(lookAhead).sub(shipPos).normalize();
        const dir2 = this._vDir2.copy(lookFar).sub(lookAhead).normalize();
        const turnX = dir2.x - dir1.x;
        let rollAngle = Math.max(-0.92, Math.min(0.92, -turnX * 5.8));
        if (this.modeId === 'blitz' && t > 5.0 && t < 11.4) {
          // Blitz Hyper-Overdrive: Double 720-degree blistering barrel roll!
          const rp = (t - 5.0) / 6.4;
          rollAngle += rp * Math.PI * 4;
        } else if (t > 6.1 && t < 7.55) {
          const rp = (t - 6.1) / 1.45;
          const easeRp = rp < 0.5 ? 2 * rp * rp : 1 - Math.pow(-2 * rp + 2, 2) / 2;
          rollAngle += easeRp * Math.PI * 2;
        }

        if (t >= 14.4) {
          const ap = smoothstep(14.4, DROP_SEC, t);
          this.winnerShipPivot.rotation.set(-0.22 * (1 - ap), (1 - ap) * Math.PI, rollAngle * (1 - ap));
        } else {
          this.winnerShipPivot.rotateZ(rollAngle);
        }

        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * (1 + warpIntensity * 1.5));
        this.shipLight.position.set(shipPos.x, shipPos.y + 0.6, shipPos.z + 2.0);
        this.shipLight.intensity = 1.4 + bass * 0.7;

        if (this.rivalShipPivot) {
          const uRival = Math.min(1, u * 0.94 + (t < 6.5 ? 0.03 : -0.02));
          const rPos = this.rivalCurve.getPoint(uRival, this._vRivalPos);
          const rAhead = this.rivalCurve.getPoint(Math.min(1, uRival + 0.025), this._vRivalAhead);
          this.rivalShipPivot.position.copy(rPos);
          if (t < 14.2) {
            this.rivalShipPivot.lookAt(rAhead);
          } else {
            this.rivalShipPivot.rotation.set(0, 0.32, 0);
          }
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Subtle Star Wars Hyperspace Tunnel (hidden when opacity=0 -> ZERO full-screen overdraw!)
        const tunnelOp =
          t > 4.4 && t < 8.7
            ? Math.sin(smoothstep(4.4, 8.7, t) * Math.PI) * 0.30
            : 0;
        const showTunnel = tunnelOp > 0.002;
        if (this.tunnelMesh.visible !== showTunnel) this.tunnelMesh.visible = showTunnel;
        if (showTunnel) {
          this.tunnelMat.opacity = tunnelOp;
          this.tunnelMesh.position.set(shipPos.x, shipPos.y, shipPos.z - 24);
          this.tunnelMesh.rotation.z += dt * 1.4;
          this.tunnelTex.offset.y -= dt * (4.5 + warpIntensity * 6.0);
        }

        // Mach Sonic-Boom Rings on Afterburner Ignition (1.45s), Hyperspace Entry (4.50s) & Overtake (6.35s)!
        if (!this.triggeredEvents.has('sonic_launch') && t >= 1.45) {
          this.triggeredEvents.add('sonic_launch');
          this._spawnSonicBoomRing(shipPos, dir1, '#E8C468');
          this.shakeMag = Math.max(this.shakeMag, 0.15);
        }
        if (!this.triggeredEvents.has('sonic_warp') && t >= 4.50) {
          this.triggeredEvents.add('sonic_warp');
          this._spawnSonicBoomRing(shipPos, dir1, this.winner.color || '#38BDF8');
          this.shakeMag = Math.max(this.shakeMag, 0.22);
        }
        if (!this.triggeredEvents.has('sonic_overtake') && t >= 6.35) {
          this.triggeredEvents.add('sonic_overtake');
          this._spawnSonicBoomRing(shipPos, dir1, '#E8C468');
          this._spawnSonicBoomRing(this._vTmp2.set(shipPos.x, shipPos.y, shipPos.z - 1.6), dir1, '#38BDF8');
          this.shakeMag = Math.max(this.shakeMag, 0.20);
        }

        // Sleek Hexagonal Speed Boost Gates pulse & expand as the Winner blasts through!
        for (const gate of this.boostGates) {
          gate.outerHex.rotation.z += dt * (gate.triggered ? 3.2 : 0.75);
          gate.innerHex.rotation.z -= dt * (gate.triggered ? 4.4 : 1.1);
          if (!gate.triggered && u >= gate.u) {
            gate.triggered = true;
            gate.mat.color.setHex(0xe8c468);
            gate.mat.opacity = 0.82;
            this.shakeMag = Math.max(this.shakeMag, 0.18);
            this._spawnSonicBoomRing(gate.group.position, dir1, '#38BDF8');
          }
          if (gate.triggered) {
            gate.group.scale.lerp(this._vScaleBoost, Math.min(1, dt * 5.5));
            gate.mat.opacity = Math.max(0.12, gate.mat.opacity - dt * 1.1);
          }
        }

        // Dual-Core Wingtip Plasma Laser Blasts fired from real world-space wingtip cannons!
        this.winnerShipPivot.updateMatrixWorld();
        for (let idx = 0; idx < this.beatExplosions.length; idx++) {
          const ev = this.beatExplosions[idx];
          const lKey = `laser_${idx}`;
          if (!this.triggeredEvents.has(lKey) && t >= ev.sec - 0.16) {
            this.triggeredEvents.add(lKey);
            const leftWing = this._vTmp1.set(-0.72, 0, 0.2).applyMatrix4(this.winnerShipPivot.matrixWorld).clone();
            const rightWing = this._vTmp2.set(0.72, 0, 0.2).applyMatrix4(this.winnerShipPivot.matrixWorld).clone();
            this._spawnLaserBolt(leftWing, ev.pos, this.winner.color || '#38BDF8');
            this._spawnLaserBolt(rightWing, ev.pos, '#E8C468');
          }
          const eKey = `exp_${idx}`;
          if (!this.triggeredEvents.has(eKey) && t >= ev.sec) {
            this.triggeredEvents.add(eKey);
            ev.mesh.visible = false;
            this._spawnExplosion(ev.pos, ev.cA, ev.cB, ev.scale, true);
          }
        }

        // Update Sleek 3D Volumetric Wingtip Ribbons (ZERO heap allocations!)
        const wRight = this._vRight.set(1, 0, 0).applyQuaternion(this.winnerShipPivot.quaternion).normalize();
        const wOp = t < 1.2 ? smoothstep(0.2, 1.2, t) * 0.56 : t > 14.3 ? (1 - smoothstep(14.3, DROP_SEC, t)) * 0.56 : 0.58;
        for (const wr of this.winnerRibbons) {
          const tip = this._vTmp1.set(wr.xOff, 0, -0.82).applyMatrix4(this.winnerShipPivot.matrixWorld);
          updateVolumetricRibbon(wr.ribbon, tip, wRight, wOp);
        }

        // Update Bespoke Mode-Specific 3D Setpieces during flight!
        this._tickModeSetpieces(t, dt, u, shipPos, dir1, bass);

        // =====================================================================
        // DYNAMIC 6-SHOT MULTI-CAMERA CUTS (BESPOKE PER GAME MODE!)
        // =====================================================================
        let shotId = 1;
        const camPosGoal = this._vCamGoal;
        const lookGoal = this._vLookGoal;
        let targetFov = 48;

        const modeCam = this._applyModeCamera(t, shipPos, bass, camPosGoal, lookGoal);
        if (modeCam) {
          shotId = modeCam.shotId;
          targetFov = modeCam.fov;
        } else if (t < 4.5) {
          // SHOT 1 (0.00 -> 4.50s): Continuous IMAX Low-to-High Sweeping Crane Launch!
          // Starts tight behind the glowing thrusters, arcs majestically UP & over the port wing
          // as the hero blasts through Boost Gate #1 alongside the rival, then dives seamlessly into Hyperspace!
          shotId = 1;
          const p = t / 4.5;
          const arc = Math.sin(p * Math.PI);
          const xOff = 2.4 * Math.cos(p * Math.PI * 1.85) - arc * 2.2;
          const yOff = 0.65 + arc * 2.15 + p * 0.70;
          const zOff = 4.4 + arc * 2.8 + p * 1.8;
          camPosGoal.set(shipPos.x + xOff, shipPos.y + yOff, shipPos.z + zOff);
          lookGoal.set(shipPos.x, shipPos.y + 0.20 + arc * 0.25, shipPos.z - 10.0 - p * 6.0);
          targetFov = 46 + arc * 10 + p * 8;
        } else if (t < 8.5) {
          // Seamless continuous carry from Launch Crane directly into Hyperspace Warp (ZERO jump cut!)
          shotId = 1;
          const p = (t - 4.5) / 4.0;
          camPosGoal.set(shipPos.x + 2.8 - p * 5.2, shipPos.y + 1.35 + Math.sin(p * Math.PI) * 0.8, shipPos.z + 6.2);
          lookGoal.set(shipPos.x, shipPos.y + 0.2, shipPos.z - 16);
          targetFov = 54 + Math.sin(Math.min(1, p * 1.3) * Math.PI * 0.5) * 38;
        } else if (t < 12.0) {
          shotId = 3;
          const p = (t - 8.5) / 3.5;
          const sideX = Math.cos(p * Math.PI * 1.5) * 7.2;
          camPosGoal.set(shipPos.x + sideX, shipPos.y + 2.4 - p * 1.2, shipPos.z + 7.6);
          lookGoal.set(shipPos.x, shipPos.y + 0.3, shipPos.z - 12);
          targetFov = 74 - p * 8;
        } else if (t < 14.55) {
          shotId = 4;
          const p = (t - 12.0) / 2.55;
          camPosGoal.set(shipPos.x - 2.6 + p * 4.8, shipPos.y + 0.8 + p * 0.8, shipPos.z - 8.4);
          lookGoal.set(shipPos.x, shipPos.y + 0.2, shipPos.z + 2.5);
          targetFov = 62 + bass * 6;
        } else {
          shotId = 5;
          const p = (t - 14.55) / (DROP_SEC - 14.55);
          camPosGoal.set(
            -5.5 + p * 5.5,
            3.2 + p * 1.4,
            this.podiumCenter.z + 10.5 + p * 4.2
          );
          lookGoal.copy(shipPos).lerp(this._vTmp1.set(0, 2.3, this.podiumCenter.z), p);
          targetFov = 48 - p * 3;
        }

        const pfFlight = this._getPortraitFraming();
        const effTargetFov = Math.min(96, targetFov + pfFlight.fovAdd * 0.65);
        if (shotId !== this._lastShot) {
          this._lastShot = shotId;
          this.camera.position.copy(camPosGoal);
          this.camera.fov = effTargetFov;
        } else {
          this.camera.position.lerp(camPosGoal, Math.min(1, dt * 7.0));
          this.camera.fov += (effTargetFov - this.camera.fov) * Math.min(1, dt * 6.0);
        }
        this.camera.updateProjectionMatrix();

        if (this.shakeMag > 0.004) {
          this.camera.position.x += (Math.random() - 0.5) * this.shakeMag;
          this.camera.position.y += (Math.random() - 0.5) * this.shakeMag;
          this.shakeMag *= Math.pow(0.06, dt);
        }
        this.camera.lookAt(lookGoal);

        // Bulletproof Live Camera Lens Anti-Clip Guard + 2-Draw-Call Instanced Field Asteroid Update!
        const camP = this.camera.position;
        for (const a of this.asteroids) {
          if (!a.mesh.visible) continue;
          const safeR = (a.rad || 1.8) + 5.2;
          const dx = a.mesh.position.x - camP.x;
          const dy = a.mesh.position.y - camP.y;
          const dz = a.mesh.position.z - camP.z;
          if (dx * dx + dy * dy + dz * dz < safeR * safeR) {
            a.mesh.visible = false;
          }
        }
        if (this.fieldAsteroids.length > 0 && this.asteroidInstMeshes.length > 0) {
          const dummy = this._dummy;
          const insts = this.asteroidInstMeshes;
          const instLen = insts.length;
          for (let i = 0; i < this.fieldAsteroids.length; i++) {
            const f = this.fieldAsteroids[i];
            f.ax += dt * f.rx;
            f.ay += dt * f.ry;
            f.az += dt * f.rz;
            const safeR = f.rad + 6.8;
            const dx = f.x - camP.x;
            const dy = f.y - camP.y;
            const dz = f.z - camP.z;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < safeR * safeR) {
              const dxy = Math.sqrt(dx * dx + dy * dy);
              const nx = dxy > 0.05 ? dx / dxy : (f.x >= camP.x ? 1 : -1);
              const ny = dxy > 0.05 ? dy / dxy : 0.35;
              const push = safeR - Math.sqrt(d2) + 1.5;
              f.x += nx * push;
              f.y += ny * push;
            }
            dummy.position.set(f.x, f.y, f.z);
            dummy.rotation.set(f.ax, f.ay, f.az);
            dummy.scale.set(f.sx, f.sy, f.sz);
            dummy.updateMatrix();
            for (let m = 0; m < instLen; m++) insts[m].setMatrixAt(i, dummy.matrix);
          }
          for (let m = 0; m < instLen; m++) insts[m].instanceMatrix.needsUpdate = true;
        }
      } else {
        // =====================================================================
        // SHOT 6 (15.30s+ — CLEAN 3D CHAMPIONSHIP PODIUM & HEROIC ORBIT!)
        // =====================================================================
        if (!this.landedFired) this._triggerDropTouchdown();

        const postT = Math.max(0, t - DROP_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        if (this.dropAge < 1.8) {
          if (!this.dropWave.visible) this.dropWave.visible = true;
          const dp = this.dropAge / 1.8;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.dropWave.scale.setScalar(1 + easeD * 14);
          this.dropWaveMat.opacity = (1 - dp) * 0.42;
        } else if (this.dropWave.visible) {
          this.dropWaveMat.opacity = 0;
          this.dropWave.visible = false;
        }

        // High-Poly .glb Championship Trophy descends smoothly & rotates above #1!
        if (this.crown3D) {
          const targetCrownY = 4.55 + Math.sin(postT * 2.2) * 0.14;
          this.crown3D.position.y += (targetCrownY - this.crown3D.position.y) * Math.min(1, dt * 3.2);
          this.crown3D.rotation.y += dt * 0.85;
        }

        for (const p of this.stadiumPillars) {
          if (p.isPedestalBeam) {
            p.mat.opacity = p.baseOp * (0.9 + bass * 0.55);
          } else {
            p.mat.opacity = 0.11 + bass * 0.14;
            // Dramatic Esport World Finals sweeping spotlight motion BEHIND the podium!
            if (p.pivot) {
              p.pivot.rotation.z = Math.sin(postT * 0.85 + p.phase) * 0.24;
              p.pivot.rotation.x = -0.14 + Math.cos(postT * 0.62 + p.phase) * 0.10;
            }
          }
        }
        this.podKey.intensity = 1.85 + bass * 0.9;

        this.winnerShipPivot.position.set(
          this.podiumLandPos.x,
          this.podiumLandPos.y + Math.sin(postT * 2.2) * 0.14,
          this.podiumLandPos.z
        );
        this.winnerShipPivot.rotation.set(Math.sin(postT * 1.2) * 0.05, Math.sin(postT * 0.55) * 0.44, 0);
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        if (this.winnerPilot3D && global.TBPilots) {
          global.TBPilots.animatePilot(this.winnerPilot3D, t);
        }
        if (this.rivalShipPivot) {
          this.rivalShipPivot.position.set(
            this.podiumCenter.x - 4.6,
            2.15 + Math.sin(postT * 2.0 + 1.1) * 0.12,
            this.podiumCenter.z - 1.4
          );
          this.rivalShipPivot.rotation.set(0, 0.32 + Math.sin(postT * 0.6) * 0.14, 0);
          if (global.TBShips) global.TBShips.animateShip(this.rivalShip, t);
        }

        // Bespoke Post-Drop Podium Camera & Atmosphere per Game Mode! (Portrait-adaptive on phone, PC untouched)
        const pf = this._getPortraitFraming();
        let baseFov = 45 + bass * 1.6;
        let orbitAngle = Math.sin(postT * 0.36) * (pf.distMul > 1.05 ? 0.38 : 0.56);
        let camR = 14.4 * pf.distMul;
        let goalY = 4.5 + pf.camYOff + Math.sin(postT * 0.5) * 0.55;
        let lookX = this.podiumCenter.x;
        let lookY = 2.3 + pf.lookYOff;

        if (this.modeId === 'chasse') {
          // Treasure Hunt: High compass-map swoop descending into emerald treasure aura
          const settle = Math.min(1, postT / 3.2);
          orbitAngle = Math.sin(postT * 0.45) * (pf.distMul > 1.05 ? 0.44 : 0.72);
          goalY = (8.8 - settle * 3.6) + pf.camYOff + Math.sin(postT * 0.7) * 0.45;
          camR = (15.6 - settle * 1.1) * pf.distMul;
          baseFov = 48 + bass * 2.0;
        } else if (this.modeId === 'survival') {
          // Survival: Heroic low-angle volcanic counter-plunge with bass punch
          orbitAngle = Math.sin(postT * 0.52) * (pf.distMul > 1.05 ? 0.36 : 0.62);
          goalY = 2.75 + pf.camYOff * 0.85 + Math.cos(postT * 0.85) * 0.38;
          camR = 13.6 * pf.distMul;
          lookY = 2.75 + pf.lookYOff;
          baseFov = 49 + bass * 3.2;
        } else if (this.modeId === 'duel') {
          // Duel 1v1: Dramatic esports face-off sweeping between winner & defeated rival
          const sweep = Math.sin(postT * 0.58);
          orbitAngle = sweep * (pf.distMul > 1.05 ? 0.42 : 0.74);
          lookX = this.podiumCenter.x - Math.max(0, -sweep) * (pf.distMul > 1.05 ? 1.1 : 1.9);
          goalY = 3.8 + pf.camYOff + Math.abs(sweep) * 0.9;
          camR = 14.8 * pf.distMul;
          baseFov = 44 + bass * 2.2;
        } else if (this.modeId === 'geophoto') {
          // GeoPhoto: Crisp editorial shutter-cut angles every 3.2s with subtle flash!
          const poseIdx = Math.floor(postT / 3.2) % 4;
          if (this._geoPoseIdx !== poseIdx && postT > 0.25) {
            this._geoPoseIdx = poseIdx;
            this._triggerFlash(0.10, 0.24);
          }
          const poses = [
            { ang: 0.0, r: 13.8, y: 4.1, fov: 43 },
            { ang: 0.42, r: 12.6, y: 3.2, fov: 40 },
            { ang: -0.44, r: 14.6, y: 5.5, fov: 47 },
            { ang: 0.18, r: 15.2, y: 2.9, fov: 45 }
          ];
          const ps = poses[poseIdx];
          orbitAngle = ps.ang * (pf.distMul > 1.05 ? 0.72 : 1.0) + Math.sin(postT * 0.4) * 0.06;
          camR = ps.r * pf.distMul;
          goalY = ps.y + pf.camYOff;
          baseFov = ps.fov + bass * 1.5;
        } else if (this.modeId === 'blitz') {
          // Blitz Turbo: Fast energetic high-voltage orbit with warp FOV kicks
          orbitAngle = Math.sin(postT * 0.95) * (pf.distMul > 1.05 ? 0.45 : 0.78);
          camR = (13.4 + Math.cos(postT * 1.1) * 1.1) * pf.distMul;
          goalY = 4.2 + pf.camYOff + Math.sin(postT * 1.4) * 0.85;
          baseFov = 51 + bass * 4.5;
        }

        this.camera.fov += (baseFov + pf.fovAdd - this.camera.fov) * Math.min(1, dt * 4.5);
        this.camera.updateProjectionMatrix();
        const goalX = this.podiumCenter.x + Math.sin(orbitAngle) * camR;
        const goalZ = this.podiumCenter.z + Math.cos(orbitAngle) * camR;
        this.camera.position.lerp(this._vCamGoal.set(goalX, goalY, goalZ), Math.min(1, dt * 3.4));
        this.camera.lookAt(lookX, lookY, this.podiumCenter.z);

        // Grand Orbital Championship Halo + Rising Golden Stadium Embers
        if (this.podiumGrandHalo) {
          this.podiumGrandHalo.outer.rotation.z += dt * (0.22 + bass * 0.25);
          this.podiumGrandHalo.inner.rotation.z -= dt * (0.38 + bass * 0.30);
          this.podiumGrandHalo.inner.rotation.y = Math.sin(postT * 0.55) * 0.28;
        }
        if (this.podiumEmbers) {
          this.podiumEmbers.mat.opacity = Math.min(0.76, postT * 0.55);
          const ep = this.podiumEmbers.points.geometry.attributes.position;
          const ed = this.podiumEmbers.data;
          for (let i = 0; i < ed.length; i++) {
            let y = ep.array[i * 3 + 1] + ed[i].spd * dt;
            if (y > 12.5) y = 0.2;
            ep.array[i * 3 + 1] = y;
            ep.array[i * 3] += Math.sin(postT * 1.4 + ed[i].phase) * dt * 0.25;
          }
          ep.needsUpdate = true;
        }

        // Calm distant sky fireworks every 3.2-4.6s (podium stays 100% crisp & readable!)
        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 3.2 + Math.random() * 1.4;
          this._spawnPodiumFireworkBurst();
        }

        // Continue animating mode-specific podium setpieces (shattered diamond shards, solar eclipse, camera iris, flame columns!)
        this._tickModeSetpieces(t, dt, 1.0, this.podiumLandPos, this._vDir1.set(0, 0, -1), bass);
      }

      // Update Expanding Mach Sonic-Boom Rings (shared geometry — ZERO mid-flight dispose/alloc!)
      for (let i = this.sonicRings.length - 1; i >= 0; i--) {
        const sr = this.sonicRings[i];
        sr.age += dt;
        const p = sr.age / sr.maxAge;
        if (p >= 1) {
          this.scene.remove(sr.mesh);
          sr.mat.dispose();
          this.sonicRings.splice(i, 1);
        } else {
          const ease = 1 - Math.pow(1 - p, 3);
          sr.mesh.scale.setScalar(1 + ease * 8.5);
          sr.mat.opacity = (1 - p) * 0.52;
        }
      }

      // Update Live Dual-Core 3D Plasma Laser Bolts (shared geometries!)
      for (let i = this.laserBolts.length - 1; i >= 0; i--) {
        const lb = this.laserBolts[i];
        lb.age += dt;
        const p = lb.age / lb.dur;
        if (p >= 1) {
          this.scene.remove(lb.mesh);
          lb.outerMat.dispose();
          lb.coreMat.dispose();
          this.laserBolts.splice(i, 1);
        } else {
          lb.mesh.position.lerpVectors(lb.start, lb.end, p);
        }
      }

      // Update Lightspeed Hyperspace Star-Streaks (flat Float32Arrays — cache-coherent, 3x faster!)
      const streakLen = 0.5 + warpIntensity * 26.0;
      const starAttr = this.starLines.geometry.attributes.position;
      const sArr = starAttr.array;
      const sX = this.starX;
      const sY = this.starY;
      const sZ = this.starZ;
      const sSpd = this.starSpd;
      const camZ = this.camera.position.z;
      const zRate = dt * (4 + warpIntensity * 200);
      const wrapLim = camZ + 28;
      const count = this.starCount;
      for (let i = 0; i < count; i++) {
        let z = sZ[i] + zRate * sSpd[i];
        if (z > wrapLim) z = camZ - 260 - Math.random() * 80;
        sZ[i] = z;
        const x = sX[i];
        const y = sY[i];
        const idx = i * 6;
        sArr[idx] = x;
        sArr[idx + 1] = y;
        sArr[idx + 2] = z;
        sArr[idx + 3] = x;
        sArr[idx + 4] = y;
        sArr[idx + 5] = z - streakLen;
      }
      starAttr.needsUpdate = true;

      if (this.skyDomeWrap) {
        this.skyDomeWrap.mesh.position.copy(this.camera.position);
        this.skyDomeWrap.uniforms.uTime.value = t;
      }

      // Update Explosions, 3D Asteroid Shrapnel & Distant Sky Fireworks (protects shared geometries!)
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = ex.age / ex.maxAge;
        if (p >= 1) {
          this.scene.remove(ex.group);
          ex.group.traverse((ch) => {
            if (ch.geometry && !(ch.geometry.userData && ch.geometry.userData.sharedCached)) {
              ch.geometry.dispose();
            }
            if (ch.material) ch.material.dispose();
          });
          this.explosions.splice(i, 1);
        } else {
          const easeOut = 1 - Math.pow(1 - p, 3);
          if (!ex.isFireworkOnly) {
            const sm = ex.scaleMult || 1.0;
            ex.core.scale.setScalar((1 + easeOut * 3.2) * sm);
            ex.coreMat.opacity = Math.max(0, (1 - p * 1.9) * 0.68);
            ex.outer.scale.setScalar((1 + easeOut * 4.6) * sm);
            ex.outerMat.opacity = Math.max(0, (1 - p) * 0.56);
            ex.ring1.scale.setScalar((1 + easeOut * 6.2) * sm);
            ex.ring2.scale.setScalar((1 + easeOut * 5.8) * sm);
            ex.ring1.material.opacity = (1 - p) * 0.62;
            ex.ring2.material.opacity = (1 - p) * 0.62;
            if (ex.debris) {
              ex.debrisMat.opacity = Math.max(0, 1 - p * 1.15);
              for (const db of ex.debris) {
                db.mesh.position.addScaledVector(db.vel, dt);
                db.vel.multiplyScalar(Math.pow(0.45, dt));
                db.mesh.rotation.x += db.rx * dt;
                db.mesh.rotation.y += db.ry * dt;
              }
            }
          }

          const pAttr = ex.sparks.geometry.attributes.position;
          const arr = pAttr.array;
          if (ex.flatVels) {
            const fv = ex.flatVels;
            const drag = Math.pow(0.42, dt);
            const gDt = 1.8 * dt;
            for (let k = 0; k < ex.pCount; k++) {
              const b = k * 3;
              fv[b + 1] -= gDt;
              arr[b] += fv[b] * dt;
              arr[b + 1] += fv[b + 1] * dt;
              arr[b + 2] += fv[b + 2] * dt;
              fv[b] *= drag;
              fv[b + 1] *= drag;
              fv[b + 2] *= drag;
            }
          } else if (ex.vels) {
            const drag = Math.pow(0.28, dt);
            for (let k = 0; k < ex.vels.length; k++) {
              const v = ex.vels[k];
              arr[k * 3] += v.x * dt;
              arr[k * 3 + 1] += v.y * dt;
              arr[k * 3 + 2] += v.z * dt;
              v.multiplyScalar(drag);
            }
          }
          pAttr.needsUpdate = true;
          ex.pMat.opacity = (ex.isFireworkOnly ? 0.62 : 0.82) * (1 - p);
        }
      }

      if (this.composerWrap) {
        this.composerWrap.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }

    // =========================================================================
    // BESPOKE 3D SETPIECES, CAMERAS & DROP CLIMAXES FOR ALL 7 GAME MODES!
    // =========================================================================
    _buildModeSetpieces(modeId) {
      if (!modeId || modeId === 'grand_tour' || modeId === 'missile') return;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
      const sp = {
        modeId,
        gates: [],
        monuments: [],
        shards: [],
        flames: [],
        eclipseGroup: null,
        stormRing: null,
        siphonShield: null,
        diamondVault: null,
        cameraIris: null
      };

      if (modeId === 'chasse') {
        // 🧭 CHASSE AU TRÉSOR: 7 Thermal Compass Astrolabe Gates (Blue -> Amber -> Emerald Gold)
        // + 12 Floating Crystal Gem Monoliths + Colossal Shattering Diamond Vault above #1!
        const thermalHex = [0x38bdf8, 0x38bdf8, 0xf59e0b, 0xf59e0b, 0xfacc15, 0x10b981, 0x34d399];
        const goldMat = new MatClass({ color: 0xfacc15, emissive: 0x92400e, emissiveIntensity: 0.28, metalness: 0.9, roughness: 0.2 });
        for (let i = 0; i < 7; i++) {
          const u = 0.08 + i * 0.13;
          const pos = this.flightCurve.getPoint(u);
          const next = this.flightCurve.getPoint(Math.min(1, u + 0.02));
          const g = new THREE.Group();
          g.position.copy(pos);
          g.lookAt(next);
          const outer = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.24, 12, 48), goldMat);
          const runeMat = new THREE.MeshBasicMaterial({ color: thermalHex[i], transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
          const inner = new THREE.Mesh(new THREE.TorusGeometry(4.9, 0.14, 10, 6), runeMat);
          const needle = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), runeMat);
          needle.position.set(0, 6.2, 0);
          g.add(outer, inner, needle);
          this.scene.add(g);
          sp.gates.push({ group: g, outer, inner, mat: runeMat, u, triggered: false, col: thermalHex[i] });
        }
        // Floating Emerald & Gold Crystal Monoliths flanking the treasure corridor
        for (let i = 0; i < 12; i++) {
          const u = 0.1 + (i / 12) * 0.82;
          const pt = this.flightCurve.getPoint(u);
          const side = i % 2 === 0 ? -1 : 1;
          const gem = new THREE.Mesh(
            new THREE.OctahedronGeometry(2.4 + (i % 3) * 1.1, 0),
            new MatClass({ color: i % 2 === 0 ? 0x10b981 : 0xfacc15, emissive: i % 2 === 0 ? 0x059669 : 0xb45309, emissiveIntensity: 0.42, metalness: 0.5, roughness: 0.15, flatShading: true })
          );
          gem.scale.set(0.7, 1.85, 0.7);
          gem.position.set(pt.x + side * (11 + (i % 4) * 3.5), pt.y + ((i % 3) - 1) * 4.2, pt.z);
          this.scene.add(gem);
          sp.monuments.push({ mesh: gem, spinY: 0.9 + (i % 3) * 0.35, spinX: 0.3 });
        }
        // Giant Faceted Diamond Vault above #1 Pedestal (SHATTERS on Drop #1!)
        const vault = new THREE.Mesh(
          new THREE.OctahedronGeometry(3.8, 0),
          new MatClass({ color: 0x6ee7b7, emissive: 0x10b981, emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.08, transparent: true, opacity: 0.78, flatShading: true })
        );
        vault.position.set(0, 5.2, 0);
        this.podiumArena.add(vault);
        sp.diamondVault = vault;
      } else if (modeId === 'survival') {
        // 💀 SURVIE BATTLE ROYALE: Colossal Solar Eclipse + Chasing Crimson Solar Storm Wall + Emerald Siphon Hex-Shield!
        const ecGroup = new THREE.Group();
        ecGroup.position.set(0, 14, -395);
        const blackCore = new THREE.Mesh(new THREE.SphereGeometry(22, 40, 28), new THREE.MeshBasicMaterial({ color: 0x050206 }));
        const corona = new THREE.Mesh(
          new THREE.TorusGeometry(23.5, 2.2, 16, 72),
          new THREE.MeshBasicMaterial({ color: 0xf43f8e, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
        );
        const coronaOuter = new THREE.Mesh(
          new THREE.TorusGeometry(28.5, 1.0, 12, 72),
          new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending })
        );
        ecGroup.add(blackCore, corona, coronaOuter);
        this.scene.add(ecGroup);
        sp.eclipseGroup = { group: ecGroup, corona, coronaOuter };

        const stormMat = new THREE.MeshBasicMaterial({ color: 0xf43f8e, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
        const stormRing = new THREE.Mesh(new THREE.TorusGeometry(19, 1.4, 14, 64), stormMat);
        this.scene.add(stormRing);
        sp.stormRing = { mesh: stormRing, mat: stormMat };

        const shieldMat = new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending });
        const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(2.15, 1), shieldMat);
        this.winnerShipPivot.add(shield);
        sp.siphonShield = { mesh: shield, mat: shieldMat };
      } else if (modeId === 'duel') {
        // ⚡ DUEL ESPORT: 12 Towering Neon Volt-Lime & Cyan Cyber-Stadium Arches + EMP Pylons!
        for (let i = 0; i < 12; i++) {
          const u = 0.06 + (i / 12) * 0.88;
          const pt = this.flightCurve.getPoint(u);
          const nxt = this.flightCurve.getPoint(Math.min(1, u + 0.02));
          const g = new THREE.Group();
          g.position.copy(pt);
          g.lookAt(nxt);
          const col = i % 2 === 0 ? 0xccff00 : 0x38bdf8;
          const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending });
          const arch = new THREE.Mesh(new THREE.TorusGeometry(9.2, 0.22, 10, 48), mat);
          const barL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 16, 0.35), mat); barL.position.set(-9.2, 0, 0);
          const barR = new THREE.Mesh(new THREE.BoxGeometry(0.35, 16, 0.35), mat); barR.position.set(9.2, 0, 0);
          g.add(arch, barL, barR);
          this.scene.add(g);
          sp.gates.push({ group: g, outer: arch, inner: barL, mat, u, triggered: false, col });
        }
      } else if (modeId === 'geophoto') {
        // 📸 EXPLORATEUR PHOTO: 7 Giant Golden Camera Viewfinder Frames [  ] + 3D Pyramid, Eiffel Spire & Colosseum!
        const frameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending });
        for (let i = 0; i < 7; i++) {
          const u = 0.08 + i * 0.13;
          const pt = this.flightCurve.getPoint(u);
          const nxt = this.flightCurve.getPoint(Math.min(1, u + 0.02));
          const g = new THREE.Group();
          g.position.copy(pt);
          g.lookAt(nxt);
          const m = frameMat.clone();
          const W = 11.5, H = 7.4;
          const corners = [
            [-W * 0.5, H * 0.5, 1, -1], [W * 0.5, H * 0.5, -1, -1],
            [-W * 0.5, -H * 0.5, 1, 1], [W * 0.5, -H * 0.5, -1, 1]
          ];
          for (const [cx, cy, sx, sy] of corners) {
            const hBar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.24), m);
            hBar.position.set(cx + sx * 1.2, cy, 0);
            const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.2, 0.24), m);
            vBar.position.set(cx, cy + sy * 1.0, 0);
            g.add(hBar, vBar);
          }
          this.scene.add(g);
          sp.gates.push({ group: g, outer: g, inner: null, mat: m, u, triggered: false, col: 0xff8a3d });
        }

        // Monument 1: Luminous Golden Great Pyramid (left of u=0.35)
        const goldStone = new MatClass({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.3, metalness: 0.55, roughness: 0.35, flatShading: true });
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(16, 22, 4), goldStone);
        pyr.position.set(-28, -2, -118); pyr.rotation.y = Math.PI / 4;
        this.scene.add(pyr);
        sp.monuments.push({ mesh: pyr, spinY: 0.18, spinX: 0 });

        // Monument 2: 3D Eiffel Lattice Spire (right of u=0.60)
        const eiffel = new THREE.Group();
        const ironMat = new MatClass({ color: 0xff8a3d, emissive: 0x9a3412, emissiveIntensity: 0.35, wireframe: true });
        const baseE = new THREE.Mesh(new THREE.ConeGeometry(9.5, 28, 4, 4), ironMat);
        baseE.position.y = 14; eiffel.add(baseE);
        const topE = new THREE.Mesh(new THREE.ConeGeometry(2.4, 14, 4, 2), ironMat);
        topE.position.y = 33; eiffel.add(topE);
        eiffel.position.set(27, -14, -208);
        this.scene.add(eiffel);
        sp.monuments.push({ mesh: eiffel, spinY: 0.24, spinX: 0 });

        // Monument 3: Glowing Colosseum Ring (left of u=0.80)
        const coloss = new THREE.Mesh(
          new THREE.CylinderGeometry(13, 13.5, 8.5, 24, 2, true),
          new MatClass({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 0.28, wireframe: true, side: THREE.DoubleSide })
        );
        coloss.position.set(-26, 2, -276); coloss.rotation.x = 0.25;
        this.scene.add(coloss);
        sp.monuments.push({ mesh: coloss, spinY: -0.22, spinX: 0 });

        // 3D Camera Aperture Iris framing Podium on Drop #1
        const irisGroup = new THREE.Group();
        irisGroup.position.set(0, 5.2, -9.5);
        const blades = [];
        for (let b = 0; b < 8; b++) {
          const ang = (b / 8) * Math.PI * 2;
          const bl = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 0.25), new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending }));
          bl.position.set(Math.cos(ang) * 7.5, Math.sin(ang) * 7.5, 0);
          bl.rotation.z = ang + Math.PI / 2 + 0.35;
          irisGroup.add(bl);
          blades.push({ mesh: bl, ang });
        }
        this.podiumArena.add(irisGroup);
        sp.cameraIris = { group: irisGroup, blades };
      } else if (modeId === 'blitz') {
        // 🔥 BLITZ SURCHARGE: 10 Blazing Nitro Overdrive Rings + 6 Erupting Podium Flame Columns!
        for (let i = 0; i < 10; i++) {
          const u = 0.06 + i * 0.092;
          const pt = this.flightCurve.getPoint(u);
          const nxt = this.flightCurve.getPoint(Math.min(1, u + 0.02));
          const g = new THREE.Group();
          g.position.copy(pt);
          g.lookAt(nxt);
          const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff3b30 : 0xfacc15, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
          const ring = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.26, 10, 36), mat);
          g.add(ring);
          this.scene.add(g);
          sp.gates.push({ group: g, outer: ring, inner: null, mat, u, triggered: false, col: 0xff3b30 });
        }
        // 6 Volcanic Overdrive Flame Pillars around the Podium!
        for (let f = 0; f < 6; f++) {
          const a = -Math.PI * (0.12 + (f / 5) * 0.76);
          const fm = new THREE.MeshBasicMaterial({ color: f % 2 === 0 ? 0xff3b30 : 0xf97316, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 14, 10, 1, true), fm);
          cone.position.set(Math.cos(a) * 11.5, 7, Math.sin(a) * 11.5);
          this.podiumArena.add(cone);
          sp.flames.push({ mesh: cone, mat: fm, phase: f * 1.1 });
        }
      }

      this.modeSetpieces = sp;
    }

    _tickModeSetpieces(t, dt, u, shipPos, dir1, bass) {
      const sp = this.modeSetpieces;
      if (!sp) return;

      for (const m of sp.monuments) {
        m.mesh.rotation.y += dt * m.spinY;
        if (m.spinX) m.mesh.rotation.x += dt * m.spinX;
      }

      for (const g of sp.gates) {
        if (g.outer && sp.modeId !== 'geophoto') g.outer.rotation.z += dt * (g.triggered ? 3.5 : 0.9);
        if (g.inner && sp.modeId === 'chasse') g.inner.rotation.z -= dt * 1.6;
        if (!g.triggered && u >= g.u && t < DROP_SEC) {
          g.triggered = true;
          this.shakeMag = Math.max(this.shakeMag, sp.modeId === 'blitz' ? 0.24 : 0.14);
          if (sp.modeId === 'geophoto') {
            this._triggerFlash(0.14, 0.18); // Crisp DSLR shutter-snap flash!
          } else {
            this._spawnSonicBoomRing(g.group.position, dir1, '#' + g.col.toString(16).padStart(6, '0'));
          }
        }
        if (g.triggered && t < DROP_SEC) {
          g.group.scale.lerp(this._vScaleBoost, Math.min(1, dt * 6));
          g.mat.opacity = Math.max(0.08, g.mat.opacity - dt * 1.1);
        }
      }

      if (sp.diamondVault && sp.diamondVault.visible) {
        sp.diamondVault.rotation.y += dt * 1.4;
        sp.diamondVault.position.y = 5.2 + Math.sin(t * 2.6) * 0.45;
      }

      for (let i = sp.shards.length - 1; i >= 0; i--) {
        const sh = sp.shards[i];
        sh.age += dt;
        sh.vel.y -= 6.5 * dt;
        sh.mesh.position.addScaledVector(sh.vel, dt);
        sh.mesh.rotation.x += dt * 4.5;
        sh.mesh.rotation.y += dt * 3.8;
        sh.mesh.material.opacity = Math.max(0, 1 - sh.age / 2.6);
        if (sh.age >= 2.6) { this.podiumArena.remove(sh.mesh); sp.shards.splice(i, 1); }
      }

      if (sp.eclipseGroup) {
        sp.eclipseGroup.corona.rotation.z += dt * 0.45;
        sp.eclipseGroup.coronaOuter.rotation.z -= dt * 0.3;
        sp.eclipseGroup.corona.scale.setScalar(1 + bass * 0.08);
      }

      if (sp.stormRing) {
        if (t < DROP_SEC) {
          sp.stormRing.mesh.position.set(shipPos.x, shipPos.y, shipPos.z + 18 - (t / DROP_SEC) * 8);
          sp.stormRing.mesh.rotation.z += dt * 1.2;
          const shrink = Math.max(0.45, 1.35 - (t / DROP_SEC) * 0.85);
          sp.stormRing.mesh.scale.setScalar(shrink);
        } else {
          sp.stormRing.mesh.scale.addScalar(dt * 12);
          sp.stormRing.mat.opacity = Math.max(0, sp.stormRing.mat.opacity - dt * 0.9);
        }
      }

      if (sp.siphonShield) {
        sp.siphonShield.mesh.rotation.y += dt * 1.5;
        sp.siphonShield.mesh.rotation.x += dt * 0.8;
        sp.siphonShield.mat.opacity = t < DROP_SEC ? 0.32 + Math.sin(t * 6) * 0.14 : Math.max(0, 0.55 - (t - DROP_SEC) * 0.6);
      }

      if (sp.cameraIris) {
        sp.cameraIris.group.rotation.z += dt * 0.35;
        const spread = t >= DROP_SEC ? 10.6 + bass * 1.2 : 6.4;
        for (const bl of sp.cameraIris.blades) {
          const cur = Math.hypot(bl.mesh.position.x, bl.mesh.position.y);
          const next = cur + (spread - cur) * Math.min(1, dt * 3.5);
          bl.mesh.position.set(Math.cos(bl.ang) * next, Math.sin(bl.ang) * next, 0);
        }
      }

      if (sp.flames.length && t >= DROP_SEC) {
        for (const fl of sp.flames) {
          fl.mat.opacity = 0.48 + Math.sin(t * 9 + fl.phase) * 0.18 + bass * 0.25;
          fl.mesh.scale.set(1 + bass * 0.25, 0.85 + Math.sin(t * 7 + fl.phase) * 0.35 + bass * 0.4, 1 + bass * 0.25);
        }
      }
    }

    _triggerModeDropClimax() {
      const sp = this.modeSetpieces;
      if (!sp) return;

      if (sp.modeId === 'chasse' && sp.diamondVault) {
        // SHATTER GIANT DIAMOND VAULT INTO 24 GLOWING EMERALD & GOLD CRYSTAL SHARDS!
        sp.diamondVault.visible = false;
        this._spawnExplosion(new THREE.Vector3(this.podiumCenter.x, 5.2, this.podiumCenter.z), '#FACC15', '#34D399', 1.4, true);
        const shardGeo = new THREE.OctahedronGeometry(0.55, 0);
        for (let i = 0; i < 24; i++) {
          const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x34d399 : 0xfacc15, transparent: true, opacity: 0.95 });
          const m = new THREE.Mesh(shardGeo, mat);
          m.position.set(0, 5.2, 0);
          this.podiumArena.add(m);
          const ang = (i / 24) * Math.PI * 2;
          const spd = 5 + Math.random() * 8;
          sp.shards.push({ mesh: m, vel: new THREE.Vector3(Math.cos(ang) * spd, 4 + Math.random() * 8, Math.sin(ang) * spd), age: 0 });
        }
      } else if (sp.modeId === 'survival') {
        this._spawnExplosion(new THREE.Vector3(this.podiumCenter.x, 4.0, this.podiumCenter.z), '#34D399', '#F43F8E', 1.5, true);
      } else if (sp.modeId === 'duel') {
        this._spawnSonicBoomRing(this.podiumLandPos, new THREE.Vector3(0, 1, 0), '#CCFF00');
        this._spawnSonicBoomRing(this.podiumLandPos, new THREE.Vector3(0, 1, 0), '#38BDF8');
      } else if (sp.modeId === 'blitz') {
        this._spawnExplosion(new THREE.Vector3(this.podiumCenter.x, 3.6, this.podiumCenter.z), '#FF3B30', '#FACC15', 1.6, true);
      }
    }

    _applyModeCamera(t, shipPos, bass, camPosGoal, lookGoal) {
      if (this.modeId === 'grand_tour') return null; // Keep exact original Grand Tour choreography!

      if (this.modeId === 'chasse') {
        if (t < 5.0) {
          const p = t / 5.0;
          const a = p * Math.PI * 2.2; // Golden corkscrew spiral around ship!
          camPosGoal.set(shipPos.x + Math.cos(a) * 6.5, shipPos.y + 2.2 + Math.sin(a) * 1.8, shipPos.z + 7.2);
          lookGoal.set(shipPos.x, shipPos.y, shipPos.z - 12);
          return { shotId: 10, fov: 50 + p * 16 };
        }
        if (t < 11.5) {
          const p = (t - 5.0) / 6.5;
          camPosGoal.set(shipPos.x - 5.5 + p * 11, shipPos.y - 1.2 + Math.sin(p * Math.PI) * 2.5, shipPos.z + 8.5);
          lookGoal.set(shipPos.x, shipPos.y + 0.6, shipPos.z - 16);
          return { shotId: 11, fov: 68 };
        }
        const p = (t - 11.5) / (DROP_SEC - 11.5);
        camPosGoal.set(Math.sin(p * Math.PI) * 7, 2.8 + p * 3.0, this.podiumCenter.z + 13.5);
        lookGoal.set(0, 4.2, this.podiumCenter.z);
        return { shotId: 12, fov: 50 - p * 5 };
      }

      if (this.modeId === 'survival') {
        if (t < 5.5) {
          // Dramatic low rear-chase looking past the chasing crimson Solar Storm!
          const p = t / 5.5;
          camPosGoal.set(shipPos.x + Math.sin(p * 4) * 2.2, shipPos.y + 0.9, shipPos.z + 10.5);
          lookGoal.set(shipPos.x, shipPos.y + 0.3, shipPos.z - 14);
          return { shotId: 20, fov: 64 + bass * 8 };
        }
        if (t < 12.2) {
          const p = (t - 5.5) / 6.7;
          camPosGoal.set(shipPos.x + 6.5 * Math.cos(p * Math.PI), shipPos.y + 3.2 - p * 2.0, shipPos.z - 6.8);
          lookGoal.set(shipPos.x, shipPos.y, shipPos.z + 6);
          return { shotId: 21, fov: 66 };
        }
        const p = (t - 12.2) / (DROP_SEC - 12.2);
        camPosGoal.set(shipPos.x * (1 - p), 2.4 + p * 2.5, shipPos.z - 8.5 + p * 23);
        lookGoal.set(0, 3.2, this.podiumCenter.z);
        return { shotId: 22, fov: 56 - p * 10 };
      }

      if (this.modeId === 'duel') {
        if (t < 6.0) {
          // Low-floor F1 Esport broadcast tracking right beside the neon stadium rails!
          const p = t / 6.0;
          camPosGoal.set(shipPos.x - 4.8 + p * 9.6, shipPos.y - 1.0, shipPos.z + 6.2);
          lookGoal.set(shipPos.x, shipPos.y + 0.5, shipPos.z - 18);
          return { shotId: 30, fov: 72 };
        }
        if (t < 12.6) {
          const p = (t - 6.0) / 6.6;
          camPosGoal.set(shipPos.x + Math.sin(p * Math.PI * 2) * 5.8, shipPos.y + 2.8, shipPos.z + 5.0);
          lookGoal.set(shipPos.x, shipPos.y, shipPos.z - 16);
          return { shotId: 31, fov: 78 + bass * 6 };
        }
        const p = (t - 12.6) / (DROP_SEC - 12.6);
        camPosGoal.set(6.5 * (1 - p), 4.0 + p * 1.2, this.podiumCenter.z + 12.0 + p * 2.8);
        lookGoal.set(0, 2.5, this.podiumCenter.z);
        return { shotId: 32, fov: 50 - p * 5 };
      }

      if (this.modeId === 'geophoto') {
        // Anamorphic gallery dolly-glide framing each golden viewfinder gate & floating monument!
        if (t < 7.5) {
          const p = t / 7.5;
          camPosGoal.set(shipPos.x + Math.sin(p * Math.PI) * 3.2, shipPos.y + 1.2, shipPos.z + 8.8);
          lookGoal.set(shipPos.x, shipPos.y + 0.2, shipPos.z - 22);
          return { shotId: 40, fov: 44 + p * 8 };
        }
        if (t < 13.0) {
          const p = (t - 7.5) / 5.5;
          camPosGoal.set(shipPos.x - 7.5 + p * 15, shipPos.y + 2.2, shipPos.z + 9.2);
          lookGoal.set(shipPos.x, shipPos.y + 0.4, shipPos.z - 14);
          return { shotId: 41, fov: 52 };
        }
        const p = (t - 13.0) / (DROP_SEC - 13.0);
        camPosGoal.set(0, 3.8 + p * 0.9, this.podiumCenter.z + 10.2 + p * 4.4);
        lookGoal.set(0, 2.4, this.podiumCenter.z);
        return { shotId: 42, fov: 46 };
      }

      if (this.modeId === 'blitz') {
        // Extreme Nitro Mach-10 100-deg FOV Overdrive + Whip-Pan!
        if (t < 4.8) {
          const p = t / 4.8;
          camPosGoal.set(shipPos.x + (1 - p) * 5.2, shipPos.y + 0.6 + p * 1.0, shipPos.z + 5.2);
          lookGoal.set(shipPos.x, shipPos.y, shipPos.z - 24);
          return { shotId: 50, fov: 58 + p * 38 };
        }
        if (t < 13.2) {
          const p = (t - 4.8) / 8.4;
          camPosGoal.set(shipPos.x + Math.cos(p * Math.PI * 3) * 3.8, shipPos.y + 1.5, shipPos.z + 6.4);
          lookGoal.set(shipPos.x, shipPos.y, shipPos.z - 26);
          return { shotId: 51, fov: 96 + bass * 8 };
        }
        const p = (t - 13.2) / (DROP_SEC - 13.2);
        camPosGoal.set(-5.8 * (1 - p), 2.8 + p * 1.8, this.podiumCenter.z + 11.0 + p * 3.6);
        lookGoal.set(0, 2.5, this.podiumCenter.z);
        return { shotId: 52, fov: 74 - p * 28 };
      }

      return null;
    }

    // =========================================================================
    // BESPOKE DAYLIGHT 3D OPEN-WORLD VALLEY & STUNT MISSILE FINALE (mode='missile')
    // 0->15.30s: Chunky Orange-Fin Missile pulls Appel/Contre-Appel Drift under the
    // Grand River Bridge -> Nose Dive into Enemy Red HQ -> DROP #1 VOXEL DETONATION
    // -> Sunlit Courtyard Podium with Dancing 3D Pilot + .glb Trophy + Missile!
    // =========================================================================
    async _prepareMissileFinaleScene(myToken, rest, audioReadyPromise) {
      const mc = {
        clouds: [],
        blades: [],
        trailCubes: [],
        debris: [],
        hqGroup: null,
        missileGroup: null,
        podiumGroup: null,
        fireball: null,
        fireRing: null,
        path: null,
        hqPos: new THREE.Vector3(0, 12, 225)
      };

      // Bright Sunlit Daylight Hemisphere + Sun Light + Glowing Sun Disc
      this.scene.add(new THREE.HemisphereLight(0xffffff, 0x3b6024, 0.96));
      const sun = new THREE.DirectionalLight(0xfffbeb, 1.38);
      sun.position.set(160, 260, 120);
      this.scene.add(sun);
      const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(22, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      sunOrb.position.set(220, 250, 320);
      this.scene.add(sunOrb);

      // Sculpted Vertex-Colored Sunlit Valley Terrain (640 x 760)
      const isMob = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      const segs = isMob ? 56 : 76;
      const geo = new THREE.PlaneGeometry(620, 740, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pa = geo.attributes.position;
      const cols = new Float32Array(pa.count * 3);
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), z = pa.getZ(i);
        const side = Math.max(0, Math.abs(x) - 62);
        let h = 4.2 + Math.sin(x * 0.022) * Math.cos(z * 0.02) * 3.8 + Math.pow(side / 76, 1.72) * 38;
        const rDist = Math.abs(z - Math.sin(x * 0.015) * 18);
        if (rDist < 28) { const rf = 1 - rDist / 28; h = h * (1 - rf * rf) + (-0.5) * (rf * rf); }
        const hqDist = Math.hypot(x, z - 225);
        if (hqDist < 70) { const bf = Math.min(1, (70 - hqDist) / 28); h = h * (1 - bf) + 6.0 * bf; }
        pa.setY(i, h);
        const c = h < 2.8 ? [0.78, 0.71, 0.50] : h > 28 ? [0.48, 0.51, 0.54] : h > 13 ? [0.27, 0.64, 0.25] : [0.20, 0.58, 0.24];
        cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2];
      }
      geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geo.computeVertexNormals();
      this.scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })));

      // Sparkling Blue River
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(620, 740),
        new THREE.MeshStandardMaterial({ color: 0x2284d4, roughness: 0.22, metalness: 0.35, transparent: true, opacity: 0.88 })
      );
      water.rotation.x = -Math.PI / 2; water.position.y = 2.0;
      this.scene.add(water);
      await rest(50);
      if (!this.running || this._sessionToken !== myToken) return;

      // Grand Stone & Steel Arch Bridge across z = 0 (Missile threads right underneath!)
      const brMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 });
      const stMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.4 });
      for (const [px, pz] of [[-18, -24], [18, -24], [-18, 24], [18, 24]]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(5.5, 25, 5.5), brMat);
        p.position.set(px, 12.5, pz); this.scene.add(p);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(44, 4.4, 72), stMat);
      deck.position.set(0, 25, 0); this.scene.add(deck);
      for (const ax of [-19, 19]) {
        const archP = new THREE.Mesh(new THREE.BoxGeometry(3.4, 24, 3.4), stMat);
        archP.position.set(ax, 38, 0); this.scene.add(archP);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(44, 3.0, 3.4), stMat);
      cross.position.set(0, 49, 0); this.scene.add(cross);

      // Sunlit Red-Roof Countryside Houses, Pine Trees & Spinning Windmills!
      const wallM = new THREE.MeshStandardMaterial({ color: 0xf1ebe0, roughness: 0.78 });
      const roofM = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
      const treeM = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.85, flatShading: true });
      for (const [hx, hz] of [[-46, -90], [48, -65], [-52, 72], [50, 96], [-48, 152], [52, 148]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 16), wallM); b.position.set(hx, 10, hz); this.scene.add(b);
        const r = new THREE.Mesh(new THREE.ConeGeometry(13, 8, 4), roofM); r.rotation.y = Math.PI / 4; r.position.set(hx, 20, hz); this.scene.add(r);
      }
      for (const [tx, tz] of [[-62, -145], [58, -135], [-66, -24], [64, 28], [-64, 118], [66, 132], [-72, 195], [70, 202]]) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(6.8, 19, 6), treeM); c.position.set(tx, 14, tz); this.scene.add(c);
      }
      for (const [wx, wz] of [[-78, 36], [78, -38]]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.8, 34, 8), wallM);
        tw.position.set(wx, 24, wz); this.scene.add(tw);
        const hub = new THREE.Group(); hub.position.set(wx, 40, wz + 2);
        const bMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
        hub.add(new THREE.Mesh(new THREE.BoxGeometry(32, 2, 0.9), bMat), new THREE.Mesh(new THREE.BoxGeometry(2, 32, 0.9), bMat));
        this.scene.add(hub);
        mc.blades.push(hub);
      }

      // Puffy Daylight Clouds
      const clMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
      for (let i = 0; i < 14; i++) {
        const cg = new THREE.Group();
        cg.add(new THREE.Mesh(new THREE.BoxGeometry(34 + (i % 3) * 12, 6.5, 18), clMat));
        cg.position.set((i - 7) * 58, 92 + (i % 4) * 14, -180 + i * 38);
        this.scene.add(cg);
        mc.clouds.push(cg);
      }

      // Enemy Red Tactical Radar Fortress & Reactor Citadel at z = +225 (obliterated on Drop #1!)
      const hqGroup = new THREE.Group();
      hqGroup.position.set(0, 6.0, 225);
      const steelM = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
      const darkSteelM = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.30 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55, roughness: 0.35 });
      const reactorGlowM = new THREE.MeshBasicMaterial({ color: 0xff4d4d });
      // Armored Octagonal Command Bunker
      const bunker = new THREE.Mesh(new THREE.CylinderGeometry(18, 22, 12, 8), steelM); bunker.position.y = 6; hqGroup.add(bunker);
      const armorRing = new THREE.Mesh(new THREE.TorusGeometry(19.2, 0.9, 8, 24), redMat); armorRing.rotation.x = Math.PI / 2; armorRing.position.y = 11.5; hqGroup.add(armorRing);
      // Side Missile Silo Bunkers
      for (const sx of [-24, 24]) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.8, 10, 12), darkSteelM); silo.position.set(sx, 5, 2); hqGroup.add(silo);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 1.2, 12), redMat); cap.position.set(sx, 10.4, 2); hqGroup.add(cap);
      }
      // Glowing Reactor Core Cylinder + Rotating Radar Dish on top
      const core = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 8.2, 11, 12), darkSteelM); core.position.y = 17.5; hqGroup.add(core);
      const coreRing = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 3.2, 16), reactorGlowM); coreRing.position.y = 18.0; hqGroup.add(coreRing);
      const radarPivot = new THREE.Group(); radarPivot.position.y = 25.5;
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 2.2, 2.8, 14, 1, true), steelM);
      dish.rotation.x = Math.PI * 0.32; radarPivot.add(dish);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 10), reactorGlowM); beacon.position.y = 4.2; radarPivot.add(beacon);
      hqGroup.add(radarPivot);
      mc.radarPivot = radarPivot;
      this.scene.add(hqGroup);
      mc.hqGroup = hqGroup;

      // Chunky Stylized Orange-Fin 3D Hero Missile!
      const missile = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.05, 6.0, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 }));
      body.rotation.x = Math.PI / 2; missile.add(body);
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0x84cc16 }));
      stripe.rotation.x = Math.PI / 2; stripe.position.z = 0.9; missile.add(stripe);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.5 }));
      nose.scale.set(1, 1, 1.75); nose.position.z = 3.0; missile.add(nose);
      const finMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff6b1a, emissiveIntensity: 0.32 });
      const fH = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.38, 2.0), finMat); fH.position.z = -2.1; missile.add(fH);
      const fV = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.4, 2.0), finMat); fV.position.z = -2.1; missile.add(fV);
      this.scene.add(missile);
      mc.missileGroup = missile;

      // Voxel Exhaust Fire Cubes Pool
      const cGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
      for (let i = 0; i < 34; i++) {
        const cm = new THREE.Mesh(cGeo, new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfef08a : i % 3 === 1 ? 0xf97316 : 0xef4444, transparent: true, opacity: 0.9 }));
        this.scene.add(cm);
        mc.trailCubes.push(cm);
      }

      // Colossal Drop #1 Fireball + Shockwave Ring
      mc.fireball = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 }));
      mc.fireball.position.set(0, 14, 225);
      mc.fireRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 3.8, 40), new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0, side: THREE.DoubleSide }));
      mc.fireRing.rotation.x = -Math.PI / 2; mc.fireRing.position.set(0, 7.2, 225);
      this.scene.add(mc.fireball, mc.fireRing);

      // Sunlit Victory Helipad Podium at z = +225 (unveiled on Drop #1 after Fortress detonates!)
      const pod = new THREE.Group();
      pod.position.set(0, 6.2, 225);
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 17, 1.0, 28), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 }));
      plaza.position.y = 0.5; pod.add(plaza);
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(15.6, 0.34, 10, 48), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 }));
      goldTrim.rotation.x = Math.PI / 2; goldTrim.position.y = 1.05; pod.add(goldTrim);
      const innerRing = new THREE.Mesh(new THREE.RingGeometry(8.5, 9.2, 36), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
      innerRing.rotation.x = -Math.PI / 2; innerRing.position.y = 1.04; pod.add(innerRing);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.6, 2.3, 12), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.78, roughness: 0.25 }));
      ped.position.y = 1.9; pod.add(ped);
      const pedRim = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.14, 8, 32), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      pedRim.rotation.x = Math.PI / 2; pedRim.position.y = 3.02; pod.add(pedRim);
      // Twin Hero Missiles displayed proudly on launch racks BEHIND Winner!
      for (const side of [-1, 1]) {
        const monu = missile.clone();
        monu.scale.setScalar(0.72);
        monu.rotation.set(-Math.PI * 0.36, 0, side * -0.18);
        monu.position.set(side * 6.2, 3.8, 3.6);
        pod.add(monu);
      }
      // Winner's Custom 3D Pilot Dancing FACING THE FRONT CAMERA (-Z)!
      this.winnerPilot3D = null;
      if (global.TBPilots) {
        this.winnerPilot3D = global.TBPilots.buildPilotMesh(this.winner, { seated: false, scale: 1.55 });
        this.winnerPilot3D.position.set(0, 3.1, 0);
        this.winnerPilot3D.rotation.y = Math.PI; // Faces -Z (directly toward the front victory camera!)
        global.TBPilots.triggerPilotEmote(this.winnerPilot3D, 'dance', 180);
        pod.add(this.winnerPilot3D);
      }
      // Golden Championship Trophy hovering above Winner!
      this.crown3D = buildGoldenCrown3D();
      this.crown3D.position.set(0, 8.6, 0);
      pod.add(this.crown3D);
      // 2 Aerobatic Flyby Wingman Missiles with sky ribbons looping over the Victory Helipad!
      mc.flybyMissiles = [];
      for (const side of [-1, 1]) {
        const fm = missile.clone();
        fm.scale.setScalar(0.68);
        pod.add(fm);
        mc.flybyMissiles.push({ mesh: fm, side });
      }
      pod.visible = false;
      this.scene.add(pod);
      mc.podiumGroup = pod;
      this.podiumCenter = new THREE.Vector3(0, 6.2, 225);

      // Dramatic Appel -> Contre-Appel Stunt Flight Path through the Valley & UNDER the Bridge!
      mc.path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 24, -220),
        new THREE.Vector3(-42, 21, -135), // Hard APPEL left!
        new THREE.Vector3(24, 15, -55),   // Sharp CONTRE-APPEL right!
        new THREE.Vector3(0, 12.5, 0),    // Thread right UNDER the river arch bridge!
        new THREE.Vector3(38, 22, 82),    // Wide bank around village cottages
        new THREE.Vector3(-18, 26, 154),  // Counter-steer climb & lock-on!
        new THREE.Vector3(0, 16, 216),    // Bullet-time 9m from HQ!
        new THREE.Vector3(0, 14, 224.5)   // DROP #1 DIRECT IMPACT!
      ]);

      this.missileCinema = mc;
      this.camera.position.set(0, 30, -242);
      this.camera.lookAt(0, 22, -180);
      await rest(60);
      try { this.renderer.compile(this.scene, this.camera); } catch {}
      await audioReadyPromise;
      this._prepareAudioGraph();
    }

    _triggerMissileDrop() {
      if (this.landedFired || !this.missileCinema) return;
      this.landedFired = true;
      this.dropAge = 0;
      const mc = this.missileCinema;
      this._triggerFlash(0.24, 0.48);
      if (mc.missileGroup) mc.missileGroup.visible = false;
      if (mc.hqGroup) mc.hqGroup.visible = false;
      mc.trailCubes.forEach((c) => { c.visible = false; });
      if (mc.podiumGroup) mc.podiumGroup.visible = true;
      if (this.winnerPilot3D && global.TBPilots) global.TBPilots.triggerPilotEmote(this.winnerPilot3D, 'dance', 180);
      if (this.sound && this.sound.playSpaceExplosion) this.sound.playSpaceExplosion();

      // Spawn 38 flying Voxel Explosion Debris cubes!
      const dGeo = new THREE.BoxGeometry(2.2, 2.2, 2.2);
      const dCols = [0xf97316, 0xfacc15, 0xef4444, 0xf1ebe0, 0x475569];
      for (let i = 0; i < 38; i++) {
        const dm = new THREE.Mesh(dGeo, new THREE.MeshBasicMaterial({ color: dCols[i % dCols.length] }));
        dm.position.set(0, 14, 225);
        this.scene.add(dm);
        mc.debris.push({
          mesh: dm,
          vel: new THREE.Vector3((Math.random() - 0.5) * 85, 22 + Math.random() * 52, (Math.random() - 0.5) * 85),
          age: 0
        });
      }

      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 220);
    }

    _tickMissileFinale(t, dt, bass) {
      const mc = this.missileCinema;
      if (!mc) return;

      for (const cl of mc.clouds) { cl.position.x += dt * 4.5; if (cl.position.x > 360) cl.position.x = -360; }
      for (const bl of mc.blades) bl.rotation.z += dt * 1.1;
      if (mc.radarPivot) mc.radarPivot.rotation.y += dt * 1.9;

      if (t < DROP_SEC) {
        let u;
        if (t < 14.45) u = 0.965 * (t / 14.45);
        else u = 0.965 + 0.035 * ((t - 14.45) / (DROP_SEC - 14.45)); // Dramatic 0.85s Bullet-Time freeze before impact!

        const pos = mc.path.getPointAt(Math.min(1, u));
        const ahead = mc.path.getPointAt(Math.min(1, u + 0.025));
        const ahead2 = mc.path.getPointAt(Math.min(1, u + 0.06));
        const dir = ahead.clone().sub(pos).normalize();
        const nextDir = ahead2.clone().sub(ahead).normalize();
        const turnCross = dir.x * nextDir.z - dir.z * nextDir.x;

        mc.missileGroup.visible = true;
        mc.missileGroup.position.copy(pos);
        mc.missileGroup.lookAt(ahead);
        mc.missileGroup.rotateY(turnCross * 1.55); // Visible lateral drift!
        mc.missileGroup.rotateZ(-turnCross * 4.2);

        for (let i = 0; i < mc.trailCubes.length; i++) {
          const tu = Math.max(0, u - (i + 1) * 0.0055);
          const tp = mc.path.getPointAt(tu);
          mc.trailCubes[i].visible = u > 0.015;
          mc.trailCubes[i].position.set(tp.x + Math.sin(i * 2.1 + t * 18) * 0.7, tp.y + Math.cos(i * 1.9 + t * 18) * 0.6, tp.z);
          mc.trailCubes[i].scale.setScalar(Math.max(0.3, 1.45 - i * 0.032));
        }

        // 5-Shot Daylight Stunt Missile Multi-Camera Cuts!
        let shotId = 1, fov = 64;
        const cg = this._vCamGoal;
        const lg = this._vLookGoal;
        if (t < 5.5) {
          // Shot 1: Low-altitude GTA chase cam showing massive Appel -> Contre-Appel drift!
          shotId = 1; fov = 66;
          cg.copy(pos).addScaledVector(dir, -18).add(new THREE.Vector3(0, 5.2, 0));
          lg.copy(ahead).addScaledVector(dir, 18);
        } else if (t < 9.8) {
          // Shot 2: Dramatic side-tracking Bridge Fly-Under Stunt Cam!
          shotId = 2; fov = 56;
          cg.set(pos.x + 22, pos.y + 4.5, pos.z + 6);
          lg.copy(pos).addScaledVector(dir, 8);
        } else if (t < 14.45) {
          // Shot 3: High-speed front-quarter dive lock-on straight toward Enemy Red HQ!
          shotId = 3; fov = 74 + bass * 6;
          cg.copy(pos).addScaledVector(dir, -14).add(new THREE.Vector3(Math.sin(t * 2) * 3.5, 4.5, 0));
          lg.copy(mc.hqPos);
        } else {
          // Shot 4: Bullet-time side close-up 6m from the Red HQ!
          shotId = 4; fov = 46;
          const p = (t - 14.45) / (DROP_SEC - 14.45);
          cg.set(-16 + p * 8, 17, 214 + p * 6);
          lg.set(0, 14, 225);
        }
        const pfMslPre = this._getPortraitFraming();
        const effMslFov = Math.min(92, fov + pfMslPre.fovAdd * 0.65);
        if (shotId !== this._lastShot) {
          this._lastShot = shotId;
          this.camera.position.copy(cg);
          this.camera.fov = effMslFov;
        } else {
          this.camera.position.lerp(cg, Math.min(1, dt * 7.5));
          this.camera.fov += (effMslFov - this.camera.fov) * Math.min(1, dt * 6);
        }
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(lg);
      } else {
        if (!this.landedFired) this._triggerMissileDrop();
        const postT = Math.max(0, t - DROP_SEC);
        this.dropAge = (this.dropAge || 0) + dt;

        // Expanding Colossal Fireball + Shockwave Ring (0 -> 1.8s after Drop #1)
        if (this.dropAge < 1.9) {
          const ep = this.dropAge / 1.9;
          const ease = 1 - Math.pow(1 - ep, 3);
          mc.fireball.scale.setScalar(2 + ease * 34);
          mc.fireball.material.opacity = Math.max(0, (1 - ep) * 0.92);
          mc.fireRing.scale.setScalar(1 + ease * 18);
          mc.fireRing.material.opacity = Math.max(0, (1 - ep) * 0.85);
        } else {
          mc.fireball.material.opacity = 0;
          mc.fireRing.material.opacity = 0;
        }

        // Flying Voxel Debris gravity + bounce!
        for (let i = mc.debris.length - 1; i >= 0; i--) {
          const d = mc.debris[i];
          d.age += dt;
          d.vel.y -= 54 * dt;
          d.mesh.position.addScaledVector(d.vel, dt);
          if (d.mesh.position.y < 7.2) { d.mesh.position.y = 7.2; d.vel.y *= -0.32; }
          d.mesh.rotation.x += dt * 5; d.mesh.rotation.y += dt * 4;
          if (d.age > 3.2) { this.scene.remove(d.mesh); mc.debris.splice(i, 1); }
        }

        if (this.winnerPilot3D && global.TBPilots) global.TBPilots.animatePilot(this.winnerPilot3D, t);
        if (this.crown3D) {
          this.crown3D.position.y = 8.4 + Math.sin(postT * 2.4) * 0.25;
          this.crown3D.rotation.y += dt * 0.9;
        }
        // Aerobatic Wingman Missiles circling proudly in the sunny sky behind the Champion!
        if (mc.flybyMissiles) {
          for (const fm of mc.flybyMissiles) {
            const a = postT * 1.15 + (fm.side > 0 ? 0 : Math.PI);
            const rx = Math.cos(a) * 26;
            const rz = Math.sin(a) * 18 + 10;
            const ry = 13.5 + Math.sin(a * 2) * 2.4;
            fm.mesh.position.set(rx, ry, rz);
            fm.mesh.lookAt(
              Math.cos(a + 0.12) * 26,
              13.5 + Math.sin((a + 0.12) * 2) * 2.4,
              Math.sin(a + 0.12) * 18 + 10
            );
          }
        }

        // Heroic Sunlit Helipad Front Orbit Camera (100% FACING Winner Pilot! Portrait-adaptive on phone, PC untouched)
        const pfMsl = this._getPortraitFraming();
        const ang = Math.sin(postT * 0.42) * (pfMsl.distMul > 1.05 ? 0.36 : 0.56);
        const mslR = 16.5 * pfMsl.distMul;
        const goalX = Math.sin(ang) * mslR;
        const goalZ = 225 - Math.cos(ang) * mslR;
        const goalY = 11.4 + pfMsl.camYOff * 1.2 + Math.sin(postT * 0.55) * 0.85;
        this.camera.fov += (46 + pfMsl.fovAdd + bass * 2 - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        this.camera.position.lerp(this._vCamGoal.set(goalX, goalY, goalZ), Math.min(1, dt * 3.2));
        this.camera.lookAt(0, 10.8 + pfMsl.lookYOff * 0.9, 225);

        if (postT >= this._nextFireworkAt) {
          this._nextFireworkAt = postT + 2.8 + Math.random() * 1.2;
          this._spawnPodiumFireworkBurst();
        }
      }

      // Tick celebratory sky fireworks cleanly in daylight Missile finale!
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        const ex = this.explosions[i];
        ex.age += dt;
        const p = ex.age / ex.maxAge;
        if (p >= 1) {
          this.scene.remove(ex.group);
          ex.group.traverse((ch) => {
            if (ch.geometry && !(ch.geometry.userData && ch.geometry.userData.sharedCached)) ch.geometry.dispose();
            if (ch.material) ch.material.dispose();
          });
          this.explosions.splice(i, 1);
        } else if (ex.flatVels) {
          const arr = ex.sparks.geometry.attributes.position.array;
          const fv = ex.flatVels;
          const drag = Math.pow(0.42, dt);
          const gDt = 2.2 * dt;
          for (let k = 0; k < ex.pCount; k++) {
            const b = k * 3;
            fv[b + 1] -= gDt;
            arr[b] += fv[b] * dt; arr[b + 1] += fv[b + 1] * dt; arr[b + 2] += fv[b + 2] * dt;
            fv[b] *= drag; fv[b + 1] *= drag; fv[b + 2] *= drag;
          }
          ex.sparks.geometry.attributes.position.needsUpdate = true;
          ex.pMat.opacity = 0.85 * (1 - p);
        }
      }

      if (this.composerWrap) this.composerWrap.render();
      else this.renderer.render(this.scene, this.camera);
    }
  }

  global.TBVictory3D = { MODE_CINEMAS, VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
