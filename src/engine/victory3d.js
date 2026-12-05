// ============================================================================
// TERRA BREAKER 3D v10.0 — "SOLAR ECLIPSE CORONATION" (Built 100% From Zero!)
// A radical, timeless IMAX Victory Title Sequence (Dune x Interstellar x Worlds):
//  - REAL Natural Earth 50m Vector Globe rendered in Liquid Gold & Obsidian Night
//  - Custom GLSL Volumetric Total Solar Eclipse Corona & Streaming Diamond-Ring Rays
//  - Giant Sculpted Brushed-Gold Celestial Armillary Astrolabe (3 Interlocking Gimbals)
//  - Telephoto Cinema Lens (FOV 34° -> 40°), Zero-G Floating Crystal Shards & Stardust
//  - Act 1 (0.00s -> 3.40s): Horizon Awakening — Eclipse rises over Real Gold Earth
//  - Act 2 (3.40s -> 7.20s): Golden Ascension — Astrolabe locks in syzygy as Champion rises
//  - Act 3 (7.20s = DROP!) : Grand Coronation synced to exact Xenogenesis Drop #1 (15.35s):
//                            Eclipse Corona blooms, Astrolabe opens into Royal Halo,
//                            .glb Championship Trophy crowns #1, Wingmen glide into formation!
// ============================================================================
(function (global) {
  'use strict';

  const AUDIO_START_SEC = 8.15; // Starts epic-outro.mp3 on the 7.20s rising orchestral climb!
  const DROP_SEC = 7.20;        // 8.15 + 7.20 = 15.35s = Exact Xenogenesis Drop #1!
  const TRACK_END_FALLBACK = 153.0;

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // ==========================================================================
  // 1. REAL NATURAL EARTH 50m LUXURY OBSIDIAN & LIQUID-GOLD NIGHT TEXTURE
  // ==========================================================================
  function bakeGoldObsidianEarthTextures() {
    const W = 2048;
    const H = 1024;
    const mapCan = document.createElement('canvas');
    mapCan.width = W;
    mapCan.height = H;
    const ctx = mapCan.getContext('2d');

    const emCan = document.createElement('canvas');
    emCan.width = W;
    emCan.height = H;
    const ectx = emCan.getContext('2d');

    // Deep glossy midnight-sapphire ocean
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
    oceanGrad.addColorStop(0.0, '#040814');
    oceanGrad.addColorStop(0.32, '#08152e');
    oceanGrad.addColorStop(0.50, '#0b1c3d');
    oceanGrad.addColorStop(0.68, '#08152e');
    oceanGrad.addColorStop(1.0, '#040814');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, W, H);

    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, W, H);

    // Hairline celestial astrolabe graticule engraved on the oceans
    ctx.strokeStyle = 'rgba(224, 184, 96, 0.065)';
    ctx.lineWidth = 1;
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

    const worldMap = global.TerraBreaker && global.TerraBreaker.worldMap;
    if (worldMap && worldMap.size > 0) {
      const traceGeom = (c, geom) => {
        for (const rings of geom.polygons) {
          for (const ring of rings) {
            if (ring.length < 3) continue;
            let prevLon = ring[0][0];
            c.moveTo(((prevLon + 180) / 360) * W, ((90 - ring[0][1]) / 180) * H);
            for (let i = 1; i < ring.length; i++) {
              const lon = ring[i][0], lat = ring[i][1];
              const x = ((lon + 180) / 360) * W;
              const y = ((90 - lat) / 180) * H;
              if (Math.abs(lon - prevLon) > 180) c.moveTo(x, y);
              else c.lineTo(x, y);
              prevLon = lon;
            }
          }
        }
      };

      // Subtle sapphire coastal glow
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 10;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const geom of worldMap.values()) traceGeom(ctx, geom);
      ctx.stroke();
      ctx.restore();

      // Dark obsidian continents
      ctx.fillStyle = '#111b2f';
      for (const geom of worldMap.values()) {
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

      // Luminous liquid-gold shorelines & borders (both albedo + subtle night emissive!)
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 194, 100, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const geom of worldMap.values()) traceGeom(ctx, geom);
      ctx.stroke();
      ctx.restore();

      ectx.save();
      ectx.strokeStyle = 'rgba(224, 178, 78, 0.62)';
      ectx.lineWidth = 1.5;
      ectx.lineJoin = 'round';
      ectx.beginPath();
      for (const geom of worldMap.values()) traceGeom(ectx, geom);
      ectx.stroke();

      // Warm golden city-light clusters at real country capitals / hubs
      for (const geom of worldMap.values()) {
        if (geom.centroidLat == null || geom.centroidLon == null) continue;
        const cx = ((geom.centroidLon + 180) / 360) * W;
        const cy = ((90 - geom.centroidLat) / 180) * H;
        const g = ectx.createRadialGradient(cx, cy, 0.5, cx, cy, 7.5);
        g.addColorStop(0, 'rgba(255, 224, 145, 0.85)');
        g.addColorStop(0.45, 'rgba(232, 176, 72, 0.32)');
        g.addColorStop(1, 'rgba(232, 176, 72, 0)');
        ectx.fillStyle = g;
        ectx.beginPath();
        ectx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        ectx.fill();
      }
      ectx.restore();
    }

    const mapTex = new THREE.CanvasTexture(mapCan);
    mapTex.wrapS = THREE.RepeatWrapping;
    mapTex.anisotropy = 4;

    const emissiveTex = new THREE.CanvasTexture(emCan);
    emissiveTex.wrapS = THREE.RepeatWrapping;

    return { mapTex, emissiveTex };
  }

  function makeFloatingRankTexture(label, accentHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    ctx.font = 'italic 900 84px "Barlow Condensed", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = accentHex;
    ctx.shadowBlur = 14;
    ctx.fillStyle = accentHex;
    ctx.fillText(label, 128, 66);
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.strokeText(label, 128, 66);
    return new THREE.CanvasTexture(c);
  }

  // ==========================================================================
  // 2. CUSTOM GLSL VOLUMETRIC SOLAR ECLIPSE CORONA & DIAMOND-RING SHADER
  // ==========================================================================
  function createSolarEclipseBillboard() {
    const uniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.22 },
      uBurst: { value: 0.0 }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform float uBurst;
        varying vec2 vUv;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          // Organic streaming solar plasma corona rays
          float rays1 = 0.5 + 0.5 * sin(ang * 14.0 + uTime * 0.45 + sin(ang * 5.0 - uTime * 0.3) * 1.6);
          float rays2 = 0.5 + 0.5 * cos(ang * 23.0 - uTime * 0.35);
          float rays = mix(rays1, rays2, 0.45);

          // Soft cinema exponential falloff (warm golden corona + crisp diamond core)
          float core = exp(-r * r * 36.0);
          float innerGlow = exp(-r * 5.2);
          float outerCorona = exp(-r * 2.4) * (0.55 + 0.65 * rays) * (1.0 - smoothstep(0.68, 1.0, r));
          // Subtle horizontal anamorphic cinema lens streak!
          float anamorphic = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 2.6) * (0.45 + uBurst * 0.55);

          vec3 colGold = vec3(0.95, 0.72, 0.30);
          vec3 colAmber = vec3(0.88, 0.46, 0.16);
          vec3 colSky = vec3(0.32, 0.68, 0.98);
          vec3 colCore = vec3(1.0, 0.95, 0.84);

          vec3 col = colCore * core * 0.95
                   + colGold * innerGlow * 0.72
                   + mix(colAmber, colSky, smoothstep(0.18, 0.75, r)) * outerCorona * 0.52
                   + mix(colGold, colSky, 0.35) * anamorphic * 0.55;

          float alpha = clamp((core * 0.85 + innerGlow * 0.62 + outerCorona * 0.48 + anamorphic * 0.42) * uIntensity, 0.0, 0.90);
          // Smooth edge mask so billboard boundary is 100% invisible
          alpha *= (1.0 - smoothstep(0.76, 1.0, r));
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(54, 54), mat);
    return { mesh, uniforms };
  }

  // ==========================================================================
  // 3. SCULPTED CELESTIAL ARMILLARY ASTROLABE RING BUILDER
  // ==========================================================================
  function createAstrolabeRing(radius, tube, tickCount, goldMat, darkMat, accentHex) {
    const g = new THREE.Group();

    // Main beveled brushed-gold equatorial ring
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 16, 96), goldMat);
    g.add(mainRing);

    // Recessed carbon-titanium inner structural collar
    const innerCollar = new THREE.Mesh(new THREE.TorusGeometry(radius - tube * 1.35, tube * 0.55, 10, 96), darkMat);
    g.add(innerCollar);

    // Hairline luminous sapphire/gold energy meridian inlay
    const glowTrace = new THREE.Mesh(
      new THREE.TorusGeometry(radius + tube * 0.95, tube * 0.16, 8, 96),
      new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending
      })
    );
    g.add(glowTrace);

    // Engraved meridian degree ticks + 4 sculpted cardinal clasps
    const tickGeo = new THREE.BoxGeometry(tube * 0.45, tube * 2.2, tube * 0.9);
    const claspGeo = new THREE.BoxGeometry(tube * 2.4, tube * 3.6, tube * 2.2);
    for (let i = 0; i < tickCount; i++) {
      const a = (i / tickCount) * Math.PI * 2;
      const isCardinal = i % (tickCount / 4) === 0;
      const m = new THREE.Mesh(isCardinal ? claspGeo : tickGeo, isCardinal ? goldMat : darkMat);
      m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
      m.rotation.z = a + Math.PI / 2;
      g.add(m);
    }

    return { group: g, glowMat: glowTrace.material };
  }

  function buildGoldenTrophy3D() {
    const glbTrophy = global.TBAssets3D && global.TBAssets3D.cloneModel
      ? global.TBAssets3D.cloneModel('trophy')
      : null;
    if (glbTrophy) {
      glbTrophy.scale.setScalar(0.76);
      return glbTrophy;
    }
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb858, metalness: 0.92, roughness: 0.18 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.11, 14, 42), goldMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    return g;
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
      this.dropFired = false;
      this.elapsed = 0;
      this.dropAge = 99;
      this.audioStarted = false;
      this.audioClockActive = false;
      this.astrolabeRings = [];
      this.wingmen = [];
      this.zeroGShards = [];
      this.dustData = [];
      this._flashEl = document.getElementById('victory-flash');

      // Pre-buffer audio & wait for .glb Championship Trophy behind the silk curtain!
      const audioReadyPromise = this._preloadEpicOutroAudio();
      if (global.TBAssets3D && global.TBAssets3D.whenModelsReady) {
        await global.TBAssets3D.whenModelsReady(1800);
      }
      if (!this.running || this._sessionToken !== myToken) return false;

      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.scene.fog = new THREE.FogExp2(0x030612, 0.0020);

      // True Telephoto IMAX Cinema Lens (34° -> 40°, zero cheap fisheye distortion!)
      this.camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 480);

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

      // Deep-Space Milky Way Skybox Dome + 1,600 Optical Twinkling Stars
      this.skyDomeWrap =
        global.TBAssets3D && global.TBAssets3D.createDeepSpaceSkyDome
          ? global.TBAssets3D.createDeepSpaceSkyDome(320)
          : null;
      if (this.skyDomeWrap) this.scene.add(this.skyDomeWrap.mesh);

      this.twinkleStars =
        global.TBAssets3D && global.TBAssets3D.createTwinklingStarfield
          ? global.TBAssets3D.createTwinklingStarfield(1600, 70, 220)
          : null;
      if (this.twinkleStars) this.scene.add(this.twinkleStars.points);

      // Luxury Studio + Solar Rim HDRI Reflections (gleaming brushed gold & obsidian!)
      this.envWrap =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'studio')
          : null;
      if (this.envWrap) this.scene.environment = this.envWrap.envMap;

      // Subtle Cinema Halation Bloom + Soft Highlight Roll-off (NEVER flashbang!)
      this.composerWrap =
        global.TBAssets3D && global.TBAssets3D.createCinemaComposer
          ? global.TBAssets3D.createCinemaComposer(this.renderer, this.scene, this.camera, {
              strength: 0.20,
              radius: 0.36,
              threshold: 0.85,
              aberration: 0.00025,
              vignette: 0.24,
              exposure: 0.98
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
      this._buildRealGoldEarthAndEclipse();
      this._buildCelestialAstrolabe();
      this._buildCoronationShowcase();
      this._buildZeroGAtmosphere();

      // Pre-position Opening Frame (t = 0.00s) & pre-compile ALL shaders behind the opaque curtain!
      this.camera.position.set(-7.6, 0.35, 9.6);
      this.camera.fov = 34;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(0, 1.4, -2.0);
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

    _triggerSoftGlowPulse(opacity = 0.14, durSec = 0.55) {
      if (!this._flashEl || opacity <= 0) return;
      this._flashEl.style.transition = 'none';
      this._flashEl.style.opacity = String(Math.min(0.16, opacity));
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
              gain.gain.linearRampToValueAtTime(0.88, ctx.currentTime + 1.45);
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
              const p = Math.min(1, (performance.now() - t0) / 1450);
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
      if (!this.running || this.dropFired) return;
      if (this.audioEl && this.audioStarted) {
        try {
          this.audioEl.currentTime = Math.min(this.audioEl.duration || 160, AUDIO_START_SEC + DROP_SEC - 0.04);
          if (this.gainNode && this.audioCtx && !(this.sound && this.sound.muted)) {
            this.gainNode.gain.cancelScheduledValues(this.audioCtx.currentTime);
            this.gainNode.gain.setValueAtTime(0.88, this.audioCtx.currentTime);
          }
        } catch {}
      }
      this.elapsed = DROP_SEC;
      this._triggerCoronationDrop();
      if (this.heroGroup) this.heroGroup.position.set(0, 2.05, 0);
      if (this.astrolabeRoot) this.astrolabeRoot.scale.setScalar(1.14);
      if (this.trophy3D) {
        this.trophy3D.position.set(0, 4.18, -1.0);
        this.trophy3D.scale.setScalar(0.76);
      }
      if (this.camera) {
        this.camera.position.set(0, 2.45, 16.6);
        this.camera.fov = 40;
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(0, 2.05, -0.4);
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
      // Dramatic Interstellar / Dune chiaroscuro lighting — deep rich shadows + warm solar gold rim!
      this.scene.add(new THREE.AmbientLight(0x526b96, 0.52));

      // Warm Golden Eclipse Rim Key from directly behind the horizon!
      this.eclipseRimLight = new THREE.DirectionalLight(0xffd27a, 0.95);
      this.eclipseRimLight.position.set(0, 8, -28);
      this.scene.add(this.eclipseRimLight);

      // Soft Sculpting Front-Right Key Light for Hero Ship & Trophy
      this.heroKeyLight = new THREE.DirectionalLight(0xfff5e4, 1.35);
      this.heroKeyLight.position.set(11, 14, 18);
      this.scene.add(this.heroKeyLight);

      // Cool Planetary Sapphire Bounce from Earth below
      const earthBounce = new THREE.DirectionalLight(0x38bdf8, 0.72);
      earthBounce.position.set(-10, -14, 10);
      this.scene.add(earthBounce);

      // Hero Center Golden Point Light (blooms softly on Coronation Drop!)
      this.coronationLight = new THREE.PointLight(0xe8c468, 0.8, 32);
      this.coronationLight.position.set(0, 3.2, 3.5);
      this.scene.add(this.coronationLight);
    }

    _buildRealGoldEarthAndEclipse() {
      // 1. REAL NATURAL EARTH 50m IN LUXURY LIQUID GOLD & OBSIDIAN!
      const { mapTex, emissiveTex } = bakeGoldObsidianEarthTextures();
      const earthGroup = new THREE.Group();
      earthGroup.position.set(0, -39.2, -40);

      const earthMat = new THREE.MeshStandardMaterial({
        map: mapTex,
        emissiveMap: emissiveTex,
        emissive: new THREE.Color(0xf0c258),
        emissiveIntensity: 0.78,
        roughness: 0.42,
        metalness: 0.28
      });
      this.earthMesh = new THREE.Mesh(new THREE.SphereGeometry(40, 80, 56), earthMat);
      // Orient real Europe / Africa / Mediterranean proudly along the upper luminous curve!
      this.earthMesh.rotation.set(0.55, -1.75, 0.12);
      earthGroup.add(this.earthMesh);

      // Dual-tone Twilight Atmosphere Horizon Limb (Sapphire fading to Warm Eclipse Gold!)
      const atmoMesh = new THREE.Mesh(
        new THREE.SphereGeometry(42.6, 64, 48),
        new THREE.ShaderMaterial({
          vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec3 vLocalPos;
            void main() {
              vLocalPos = normalize(position);
              vNormal = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vViewDir = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }
          `,
          fragmentShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec3 vLocalPos;
            void main() {
              float rim = pow(clamp(0.75 - abs(dot(vNormal, vViewDir)), 0.0, 1.0), 3.0);
              float topSun = smoothstep(0.68, 0.99, vLocalPos.y);
              vec3 skyBlue = vec3(0.18, 0.56, 0.96);
              vec3 eclipseGold = vec3(0.98, 0.74, 0.32);
              vec3 col = mix(skyBlue, eclipseGold, topSun * 0.72);
              gl_FragColor = vec4(col, clamp(rim * 0.72, 0.0, 0.74));
            }
          `,
          transparent: true,
          blending: THREE.AdditiveBlending,
          side: THREE.BackSide,
          depthWrite: false
        })
      );
      earthGroup.add(atmoMesh);
      this.scene.add(earthGroup);

      // 2. TOTAL SOLAR ECLIPSE CORONA RISING RIGHT BEHIND EARTH'S CURVE!
      this.eclipseWrap = createSolarEclipseBillboard();
      this.eclipseWrap.mesh.position.set(0, 0.6, -46);
      this.scene.add(this.eclipseWrap.mesh);

      // 3. VERTICAL GOLDEN ASCENSION LIGHT PILLAR (rises softly during Act 2 -> fades after Drop!)
      this.pillarMat = new THREE.MeshBasicMaterial({
        color: 0xe8c468,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.ascensionPillar = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.2, 26, 32, 1, true), this.pillarMat);
      this.ascensionPillar.position.set(0, 2.5, -2.5);
      this.scene.add(this.ascensionPillar);

      // 4. EXPANDING GOLDEN ORBITAL ECLIPSE SHOCK-RIPPLE RING ON DROP!
      this.dropWaveMat = new THREE.MeshBasicMaterial({
        color: 0xe8c468,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dropWave = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.9, 84), this.dropWaveMat);
      this.dropWave.position.set(0, 2.0, -0.5);
      this.scene.add(this.dropWave);
    }

    _buildCelestialAstrolabe() {
      const pbrTex = global.TBAssets3D && global.TBAssets3D.getShipPBRTextures
        ? global.TBAssets3D.getShipPBRTextures()
        : null;
      const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

      const goldMat = new MatClass({
        color: 0xdcb858,
        metalness: 0.92,
        roughness: 0.20,
        clearcoat: 0.55,
        clearcoatRoughness: 0.14,
        envMapIntensity: 1.15
      });
      const darkMat = new MatClass({
        color: 0x161f33,
        metalness: 0.84,
        roughness: 0.30,
        clearcoat: 0.35,
        envMapIntensity: 0.95
      });
      if (pbrTex) {
        goldMat.normalMap = pbrTex.goldFoilNormalMap;
        goldMat.normalScale = new THREE.Vector2(0.18, 0.18);
        darkMat.normalMap = pbrTex.carbonNormalMap;
        darkMat.normalScale = new THREE.Vector2(0.28, 0.28);
      }

      this.astrolabeRoot = new THREE.Group();
      this.astrolabeRoot.position.set(0, 2.05, -0.4);

      const specs = [
        { r: 4.15, tube: 0.085, ticks: 24, accent: 0x38bdf8, startRot: [1.18, 0.65, 0.2], goalRot: [0.14, 0.08, 0], spin: [0.22, -0.35, 0.14] },
        { r: 5.15, tube: 0.105, ticks: 36, accent: 0xe8c468, startRot: [-0.92, -0.78, 0.45], goalRot: [-0.08, -0.05, 0], spin: [-0.16, 0.26, -0.10] },
        { r: 6.20, tube: 0.075, ticks: 48, accent: 0x7dd3fc, startRot: [0.64, 1.12, -0.52], goalRot: [0.04, 0.02, 0], spin: [0.10, -0.18, 0.08] }
      ];
      for (const sp of specs) {
        const ring = createAstrolabeRing(sp.r, sp.tube, sp.ticks, goldMat, darkMat, sp.accent);
        ring.group.rotation.set(sp.startRot[0], sp.startRot[1], sp.startRot[2]);
        this.astrolabeRoot.add(ring.group);
        this.astrolabeRings.push({ ...ring, ...sp });
      }
      this.scene.add(this.astrolabeRoot);
    }

    _buildCoronationShowcase() {
      // 1. CHAMPION #1 HERO SPACECRAFT + MINIMALIST FLOATING LIQUID-GOLD RANK MEDALLION!
      this.heroGroup = new THREE.Group();
      this.heroGroup.position.set(0, -1.6, 0); // Rises majestically out of Earth's horizon!

      this.winnerShip = global.TBShips
        ? global.TBShips.buildShipMesh(this.winner.avatar || 'crown', this.winner.color || '#38BDF8', 1.62)
        : new THREE.Group();
      this.heroGroup.add(this.winnerShip);

      // Minimalist Floating Gold Medallion Ring + #1 Emblem beneath the Winner (ZERO chunky pedestals!)
      const goldRing = new THREE.Mesh(
        new THREE.RingGeometry(1.55, 1.72, 64),
        new THREE.MeshBasicMaterial({
          color: 0xe8c468,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending
        })
      );
      goldRing.rotation.x = -Math.PI / 2;
      goldRing.position.y = -1.15;
      this.heroRankRingMat = goldRing.material;

      const badge1 = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 0.78),
        new THREE.MeshBasicMaterial({
          map: makeFloatingRankTexture('#1', '#E8C468'),
          transparent: true,
          opacity: 0.0,
          depthWrite: false
        })
      );
      badge1.position.set(0, -1.62, 0.35);
      this.heroBadgeMat = badge1.material;

      this.heroGroup.add(goldRing, badge1);
      this.scene.add(this.heroGroup);

      // 2. SCULPTED 8,864-TRIANGLE .glb CHAMPIONSHIP TROPHY hovering above/behind #1!
      this.trophy3D = buildGoldenTrophy3D();
      this.trophy3D.position.set(0, 6.8, -1.0);
      this.trophy3D.scale.multiplyScalar(0.01);
      this.trophy3D.visible = false;
      this.scene.add(this.trophy3D);

      // 3. FLANKING ORBITAL WINGMEN (#2 & #3 glide cleanly into symmetrical formation OUTSIDE the Astrolabe!)
      const wingSlots = [
        { idx: 0, startX: -14.0, goalX: -7.1, y: 1.55, z: 0.8, rotY: 0.42, rank: '#2', col: '#93C5FD', ringHex: 0x7cb8e8, scale: 1.18 },
        { idx: 1, startX: 14.0, goalX: 7.1, y: 1.45, z: 0.8, rotY: -0.42, rank: '#3', col: '#E89B3C', ringHex: 0xd98a2b, scale: 1.12 }
      ];
      for (const slot of wingSlots) {
        const p = this.runnersUp[slot.idx];
        if (!p || !global.TBShips) continue;
        const wg = new THREE.Group();
        wg.position.set(slot.startX, slot.y - 1.2, slot.z - 4.0);
        wg.visible = false;

        const ship = global.TBShips.buildShipMesh(p.avatar || 'valkyrie', p.color || slot.col, slot.scale);
        ship.rotation.y = slot.rotY;

        const rRing = new THREE.Mesh(
          new THREE.RingGeometry(1.15, 1.28, 48),
          new THREE.MeshBasicMaterial({
            color: slot.ringHex,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.45,
            blending: THREE.AdditiveBlending
          })
        );
        rRing.rotation.x = -Math.PI / 2;
        rRing.position.y = -0.92;

        const rBadge = new THREE.Mesh(
          new THREE.PlaneGeometry(1.25, 0.62),
          new THREE.MeshBasicMaterial({
            map: makeFloatingRankTexture(slot.rank, slot.col),
            transparent: true,
            opacity: 0.88,
            depthWrite: false
          })
        );
        rBadge.position.set(0, -1.32, 0.25);

        wg.add(ship, rRing, rBadge);
        this.scene.add(wg);
        this.wingmen.push({ group: wg, ship, slot, phase: slot.idx * 1.6 + 0.7 });
      }
    }

    _buildZeroGAtmosphere() {
      const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
        ? global.TBAssets3D.getSoftSparkTexture()
        : null;

      // 1. 720 Weightless Swirling Golden Stardust Motes spiraling around the Astrolabe!
      const dCount = 720;
      const dPos = new Float32Array(dCount * 3);
      const dCol = new Float32Array(dCount * 3);
      const cGold = new THREE.Color(0xe8c468);
      const cChampagne = new THREE.Color(0xf6e6be);
      const cSky = new THREE.Color(0x68bdf8);

      for (let i = 0; i < dCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 1.6 + Math.random() * 14.0;
        const y = -3.0 + Math.random() * 11.5;
        dPos[i * 3] = Math.cos(a) * r;
        dPos[i * 3 + 1] = y;
        dPos[i * 3 + 2] = Math.sin(a) * r * 0.75;
        this.dustData.push({
          a,
          r,
          y,
          angSpd: (0.14 + Math.random() * 0.28) * (i % 2 === 0 ? 1 : -0.6),
          riseSpd: 0.28 + Math.random() * 0.72
        });
        const cp = i % 5 === 0 ? cSky : i % 2 === 0 ? cGold : cChampagne;
        dCol[i * 3] = cp.r;
        dCol[i * 3 + 1] = cp.g;
        dCol[i * 3 + 2] = cp.b;
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
      dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
      this.dustMat = new THREE.PointsMaterial({
        size: 0.20,
        map: sparkTex || null,
        vertexColors: true,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      this.dustPoints = new THREE.Points(dGeo, this.dustMat);
      this.scene.add(this.dustPoints);

      // 2. 28 Floating Zero-G Faceted Gold & Obsidian Geometric Crystal Shards (true 3D parallax!)
      const shardGeo = new THREE.OctahedronGeometry(0.18, 0);
      const shardGold = new THREE.MeshStandardMaterial({ color: 0xdcb858, metalness: 0.94, roughness: 0.16 });
      const shardDark = new THREE.MeshStandardMaterial({ color: 0x1a2642, metalness: 0.85, roughness: 0.24 });

      for (let i = 0; i < 28; i++) {
        const m = new THREE.Mesh(shardGeo, i % 2 === 0 ? shardGold : shardDark);
        const a = (i / 28) * Math.PI * 2;
        const r = 4.2 + (i % 5) * 2.1;
        const sx = Math.cos(a) * r;
        const sy = -1.2 + ((i * 7) % 10) * 0.75;
        const sz = (i < 9 ? 3.5 + (i % 4) * 1.4 : -2.5 - (i % 6) * 2.2);
        m.position.set(sx, sy, sz);
        m.scale.set(0.55 + (i % 3) * 0.35, 1.2 + (i % 4) * 0.45, 0.55 + (i % 3) * 0.3);
        this.scene.add(m);
        this.zeroGShards.push({
          mesh: m,
          baseY: sy,
          phase: i * 0.7,
          rx: (Math.random() - 0.5) * 0.9,
          ry: (Math.random() - 0.5) * 1.1
        });
      }
    }

    _triggerCoronationDrop() {
      if (this.dropFired) return;
      this.dropFired = true;
      this.dropAge = 0;

      // Soft warm golden breath (0.14 max — zero flashbang!)
      this._triggerSoftGlowPulse(0.14, 0.55);

      if (this.trophy3D) {
        this.trophy3D.visible = true;
      }
      for (const w of this.wingmen) {
        w.group.visible = true;
      }

      // Reveal Top Victory Banner & Bottom Scoreboard Dock right after the Coronation Drop!
      setTimeout(() => {
        if (this.running && this.onLanded) this.onLanded();
      }, 220);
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

      // Rotate Real Liquid-Gold Earth & Optical Twinkling Stars serenely
      if (this.earthMesh) this.earthMesh.rotation.y += dt * 0.015;
      if (this.twinkleStars) {
        this.twinkleStars.points.rotation.y -= dt * 0.003;
        this.twinkleStars.uniforms.uTime.value = t;
      }

      // Drift Zero-G Faceted Crystal Shards & Swirling Golden Stardust
      for (const sh of this.zeroGShards) {
        sh.mesh.rotation.x += dt * sh.rx;
        sh.mesh.rotation.y += dt * sh.ry;
        sh.mesh.position.y = sh.baseY + Math.sin(t * 0.9 + sh.phase) * 0.28;
      }
      const dAttr = this.dustPoints.geometry.attributes.position;
      const swirlMult = t < DROP_SEC ? 1.0 + smoothstep(3.2, DROP_SEC, t) * 2.2 : 0.75 + bass * 0.45;
      for (let i = 0; i < this.dustData.length; i++) {
        const d = this.dustData[i];
        d.a += dt * d.angSpd * swirlMult;
        d.y += dt * d.riseSpd * (t < DROP_SEC ? 1.2 : 0.65);
        if (d.y > 8.5) d.y = -3.0;
        dAttr.array[i * 3] = Math.cos(d.a) * d.r;
        dAttr.array[i * 3 + 1] = d.y;
        dAttr.array[i * 3 + 2] = Math.sin(d.a) * d.r * 0.75;
      }
      dAttr.needsUpdate = true;

      if (t < DROP_SEC) {
        // =====================================================================
        // ACT 1 (0.00 -> 3.40s): ECLIPSE HORIZON AWAKENING
        // ACT 2 (3.40 -> 7.20s): GOLDEN ASCENSION & ASTROLABE SYZYGY LOCK!
        // =====================================================================
        const pAll = smoothstep(0, DROP_SEC, t);
        const pAsc = smoothstep(2.6, DROP_SEC, t);

        // Solar Eclipse Corona rises slowly from behind Earth's curve & intensifies!
        this.eclipseWrap.uniforms.uTime.value = t;
        this.eclipseWrap.uniforms.uIntensity.value = 0.24 + pAll * 0.46;
        this.eclipseWrap.uniforms.uBurst.value = pAsc * 0.45;
        this.eclipseWrap.mesh.position.y = 0.3 + pAll * 1.9;
        this.eclipseRimLight.intensity = 0.95 + pAll * 1.1;

        // Vertical Golden Ascension Beam ignites smoothly during Act 2
        this.pillarMat.opacity = Math.sin(pAsc * Math.PI) * 0.14;

        // 3 Giant Celestial Astrolabe Rings spin & converge into exact Cathedral Syzygy at 7.20s!
        const syzygy = smoothstep(3.0, DROP_SEC, t);
        for (const ring of this.astrolabeRings) {
          const rx = ring.startRot[0] * (1 - syzygy) + ring.goalRot[0] * syzygy;
          const ry = ring.startRot[1] * (1 - syzygy) + ring.goalRot[1] * syzygy;
          const rz = ring.startRot[2] * (1 - syzygy) + (t * ring.spin[2] * 3.0) * (1 - syzygy * 0.6);
          ring.group.rotation.set(rx, ry, rz);
          ring.glowMat.opacity = 0.25 + syzygy * 0.42;
        }

        // Champion Hero Ship rises majestically from the golden twilight into the Astrolabe heart!
        const heroY = -1.8 + smoothstep(0.6, 6.8, t) * 3.85;
        this.heroGroup.position.set(0, heroY, 0);
        this.winnerShip.rotation.set(
          (1 - pAsc) * -0.22,
          -0.9 + pAll * 1.15,
          Math.sin(pAll * Math.PI) * -0.14
        );
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t * 1.25);

        // Fade in minimalist floating gold #1 ring as Champion approaches coronation height
        const medalFade = smoothstep(5.4, DROP_SEC, t);
        this.heroRankRingMat.opacity = medalFade * 0.62;
        this.heroBadgeMat.opacity = medalFade * 0.92;
        this.coronationLight.intensity = 0.8 + pAsc * 1.4;

        // Telephoto IMAX Cinema Camera (Act 1 Low Horizon Dolly -> Act 2 Sweeping Arc!)
        let camGoal, lookGoal, targetFov;
        if (t < 3.4) {
          const p1 = smoothstep(0, 3.4, t);
          camGoal = new THREE.Vector3(-7.6 + p1 * 4.8, 0.35 + p1 * 1.45, 9.6 + p1 * 2.8);
          lookGoal = new THREE.Vector3(0, 1.25 + p1 * 0.7, -1.2);
          targetFov = 34 + p1 * 3;
        } else {
          const p2 = smoothstep(3.4, DROP_SEC, t);
          const ang = -0.22 + p2 * 0.72 * Math.sin(p2 * Math.PI * 0.78);
          const r = 12.6 + p2 * 2.2;
          camGoal = new THREE.Vector3(Math.sin(ang) * r, 1.8 + p2 * 0.75, Math.cos(ang) * r);
          lookGoal = new THREE.Vector3(0, 1.95 + p2 * 0.15, -0.4);
          targetFov = 37 + p2 * 4;
        }
        this.camera.position.lerp(camGoal, Math.min(1, dt * 3.8));
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4.0);
        this.camera.updateProjectionMatrix();
        this.camera.lookAt(lookGoal);
      } else {
        // =====================================================================
        // ACT 3 (7.20s+ = EXACT DROP #1!) — GRAND SOLAR ECLIPSE CORONATION!
        // =====================================================================
        if (!this.dropFired) this._triggerCoronationDrop();

        const postT = Math.max(0, t - DROP_SEC);
        this.dropAge += dt;

        // Solar Eclipse Corona blooms into warm golden radiance, gently breathing with bass!
        this.eclipseWrap.uniforms.uTime.value = t;
        this.eclipseWrap.uniforms.uIntensity.value = 0.82 + bass * 0.16;
        this.eclipseWrap.uniforms.uBurst.value = Math.max(0.35, 1.0 - this.dropAge * 0.35) + bass * 0.15;
        this.eclipseWrap.mesh.position.y = 2.25;
        this.eclipseRimLight.intensity = 1.9 + bass * 0.6;
        this.coronationLight.intensity = 2.0 + bass * 0.7;
        this.pillarMat.opacity = Math.max(0, 0.10 * (1 - this.dropAge * 0.8));

        // Expanding Golden Orbital Eclipse Shock-Ripple Ring!
        if (this.dropAge < 2.2) {
          const dp = this.dropAge / 2.2;
          const easeD = 1 - Math.pow(1 - dp, 3);
          this.dropWave.scale.setScalar(1 + easeD * 4.2);
          this.dropWaveMat.opacity = (1 - dp) * 0.55;
        } else {
          this.dropWaveMat.opacity = 0;
        }

        // 3 Celestial Astrolabe Rings expand into a wide Royal Framing Halo & orbit regally!
        const targetAstScale = 1.14;
        this.astrolabeRoot.scale.lerp(new THREE.Vector3(targetAstScale, targetAstScale, targetAstScale), Math.min(1, dt * 3.5));
        for (let i = 0; i < this.astrolabeRings.length; i++) {
          const ring = this.astrolabeRings[i];
          ring.group.rotation.z += dt * (i % 2 === 0 ? 0.24 : -0.18) * (1 + bass * 0.5);
          ring.group.rotation.x = ring.goalRot[0] + Math.sin(postT * 0.45 + i * 1.3) * 0.12;
          ring.group.rotation.y = ring.goalRot[1] + Math.cos(postT * 0.38 + i * 1.1) * 0.14;
          ring.glowMat.opacity = 0.48 + bass * 0.25;
        }

        // Champion Ship hovers weightlessly in the Astrolabe heart
        this.heroGroup.position.set(0, 2.05 + Math.sin(postT * 1.8) * 0.13, 0);
        this.winnerShip.rotation.set(Math.sin(postT * 0.9) * 0.04, 0.25 + Math.sin(postT * 0.48) * 0.36, 0);
        this.heroRankRingMat.opacity = 0.65;
        this.heroBadgeMat.opacity = 0.95;
        if (global.TBShips) global.TBShips.animateShip(this.winnerShip, t);

        // Sculpted High-Poly .glb Championship Trophy materializes smoothly & crowns #1!
        if (this.trophy3D) {
          const targetTrophyY = 4.18 + Math.sin(postT * 1.9 + 0.6) * 0.12;
          this.trophy3D.position.y += (targetTrophyY - this.trophy3D.position.y) * Math.min(1, dt * 3.0);
          const sGoal = 0.76;
          this.trophy3D.scale.lerp(new THREE.Vector3(sGoal, sGoal, sGoal), Math.min(1, dt * 3.8));
          this.trophy3D.rotation.y += dt * 0.72;
        }

        // Flanking Orbital Wingmen (#2 & #3) glide gracefully into symmetrical wingman formation!
        for (const w of this.wingmen) {
          const sl = w.slot;
          const targetPos = new THREE.Vector3(
            sl.goalX,
            sl.y + Math.sin(postT * 1.7 + w.phase) * 0.11,
            sl.z
          );
          w.group.position.lerp(targetPos, Math.min(1, dt * 2.6));
          w.ship.rotation.y = sl.rotY + Math.sin(postT * 0.5 + w.phase) * 0.12;
          if (global.TBShips) global.TBShips.animateShip(w.ship, t);
        }

        // Regal Zero-G Telephoto Cinema Slow Parallax Sway (IMAX Monument Framing!)
        this.camera.fov += (40 + bass * 0.9 - this.camera.fov) * Math.min(1, dt * 3.5);
        this.camera.updateProjectionMatrix();
        const swayAng = Math.sin(postT * 0.28) * 0.22;
        const camR = 16.6;
        const goalX = Math.sin(swayAng) * camR;
        const goalZ = Math.cos(swayAng) * camR;
        const goalY = 2.45 + Math.sin(postT * 0.42) * 0.35;
        this.camera.position.lerp(new THREE.Vector3(goalX, goalY, goalZ), Math.min(1, dt * 2.4));
        this.camera.lookAt(0, 2.05, -0.4);
      }

      if (this.skyDomeWrap) {
        this.skyDomeWrap.mesh.position.copy(this.camera.position);
        this.skyDomeWrap.uniforms.uTime.value = t;
      }
      // Keep Eclipse Corona cleanly facing the telephoto camera
      this.eclipseWrap.mesh.lookAt(this.camera.position);

      if (this.composerWrap) {
        this.composerWrap.render();
      } else {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  global.TBVictory3D = { VictoryCinematicEngine };
})(typeof window !== 'undefined' ? window : globalThis);
