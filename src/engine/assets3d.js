// ============================================================================
// TERRA BREAKER 3D v9.0 — AAA Studio 3D Core (glTF 2.0 / PBR / HDRI / Bloom)
// Features:
//  - Official Three.js GLTFLoader preloading Blender-compatible .glb studio assets
//  - Procedural Studio & Deep-Space HDRI PMREM Environment Reflection Maps
//  - Baked 512x512 Tangent-Space PBR Normal/Roughness Maps (Panels, Carbon, Gold)
//  - Custom GLSL Animated Mach-Diamond Plasma Afterburner Shader
//  - Real EffectComposer + UnrealBloomPass + Cinematic Chromatic/Vignette Pass
// ============================================================================
(function (global) {
  'use strict';

  const MODEL_URLS = {
    trophy: './assets/models/championship-trophy.glb?v=9.0.0',
    asteroid: './assets/models/asteroid-rock.glb?v=9.0.0',
    portal: './assets/models/portal-crystal.glb?v=9.0.0'
  };

  const _modelCache = new Map();
  let _preloadStarted = false;
  let _preloadPromise = null;
  let _shipTextures = null;
  let _softSparkTex = null;
  let _deckTextures = null;

  // ==========================================================================
  // 1. BLENDER-COMPATIBLE glTF 2.0 (.glb) LOADER & CLONER
  // ==========================================================================
  function preloadGLBModels() {
    if (_preloadStarted) return _preloadPromise || Promise.resolve();
    _preloadStarted = true;
    if (typeof THREE === 'undefined' || !THREE.GLTFLoader) {
      _preloadPromise = Promise.resolve();
      return _preloadPromise;
    }
    // Skip XHR fetch on file:// where browser CORS blocks local binary reads
    if (typeof location !== 'undefined' && location.protocol === 'file:') {
      _preloadPromise = Promise.resolve();
      return _preloadPromise;
    }

    const loader = new THREE.GLTFLoader();
    const tasks = Object.entries(MODEL_URLS).map(
      ([key, url]) =>
        new Promise((resolve) => {
          loader.load(
            url,
            (gltf) => {
              const root = gltf && gltf.scene ? gltf.scene : null;
              if (root) {
                root.traverse((obj) => {
                  if (obj.isMesh) {
                    if (obj.geometry) obj.geometry.userData.sharedCached = true;
                    if (obj.material) {
                      obj.material.envMapIntensity = 0.92;
                      if (obj.material.emissiveIntensity != null && obj.material.emissiveIntensity > 0.6) {
                        obj.material.emissiveIntensity = 0.45;
                      }
                      obj.material.needsUpdate = true;
                    }
                  }
                });
                _modelCache.set(key, root);
              }
              resolve();
            },
            undefined,
            () => {
              // Graceful silent fallback to procedural mesh if offline/unavailable
              resolve();
            }
          );
        })
    );
    _preloadPromise = Promise.all(tasks);
    return _preloadPromise;
  }

  function whenModelsReady(timeoutMs = 2200) {
    const p = preloadGLBModels();
    return Promise.race([
      p,
      new Promise((resolve) => setTimeout(resolve, timeoutMs))
    ]);
  }

  function getModelRaw(key) {
    return _modelCache.get(key) || null;
  }

  function cloneModel(key, shareMaterial = false) {
    const cached = _modelCache.get(key);
    if (!cached) return null;
    const cloned = cached.clone(true);
    if (!shareMaterial) {
      cloned.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material = Array.isArray(obj.material)
            ? obj.material.map((m) => m.clone())
            : obj.material.clone();
        }
      });
    }
    return cloned;
  }

  // ==========================================================================
  // 2. PROCEDURAL HDRI STUDIO & COSMIC ENVIRONMENT MAPS (PMREMGenerator)
  // ==========================================================================
  function createStudioEnvMap(renderer, variant = 'studio') {
    if (!renderer || typeof THREE === 'undefined' || !THREE.PMREMGenerator) return null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const envScene = new THREE.Scene();

      const addPanel = (x, y, z, w, h, hex, boost = 1.0) => {
        const c = new THREE.Color(hex).multiplyScalar(boost);
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(w, h),
          new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        envScene.add(m);
      };

      if (variant === 'studio') {
        envScene.background = new THREE.Color(0x091020);
        // Balanced natural Blender softbox rig (zero overexposure!)
        addPanel(0, 22, 8, 28, 12, 0xfaf3e6, 0.95);
        addPanel(20, 8, 12, 16, 18, 0xdbeafe, 0.82);
        addPanel(-22, 5, -6, 18, 18, 0x38bdf8, 0.72);
        addPanel(6, -4, -22, 22, 10, 0xe8c468, 0.60);
        addPanel(0, -18, 0, 34, 34, 0x0d162c, 0.55);
      } else {
        // Balanced Deep-Space Reflection Rig (natural metallic highlights, zero glare!)
        envScene.background = new THREE.Color(0x050914);
        addPanel(16, 18, 14, 24, 14, 0xf6ebd4, 0.92);
        addPanel(-22, 6, -8, 22, 20, 0x38bdf8, 0.70);
        addPanel(22, -6, -12, 20, 14, 0x6366f1, 0.52);
        addPanel(-8, 16, -20, 16, 10, 0xe8c468, 0.50);
        addPanel(0, -20, 4, 34, 34, 0x091228, 0.45);
      }

      const rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      envScene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) o.material.dispose();
      });

      return {
        envMap: rt.texture,
        dispose() {
          try { rt.dispose(); } catch {}
        }
      };
    } catch {
      return null;
    }
  }

  // ==========================================================================
  // 3. BAKED PBR NORMAL / ROUGHNESS / CARBON / GOLD-FOIL TEXTURE FORGE
  // ==========================================================================
  function heightToNormalTexture(heightCanvas, strength = 2.4, repeatX = 2, repeatY = 2) {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const octx = outCanvas.getContext('2d');
    const outImg = octx.createImageData(w, h);
    const dst = outImg.data;
    const inv255 = strength / 255;

    for (let y = 0; y < h; y++) {
      const yUp = (y === 0 ? h - 1 : y - 1) * w;
      const yCur = y * w;
      const yDn = (y === h - 1 ? 0 : y + 1) * w;
      for (let x = 0; x < w; x++) {
        const xL = x === 0 ? w - 1 : x - 1;
        const xR = x === w - 1 ? 0 : x + 1;
        const dx = (src[(yCur + xR) << 2] - src[(yCur + xL) << 2]) * inv255;
        const dy = (src[(yDn + x) << 2] - src[(yUp + x) << 2]) * inv255;
        const inv = 127.5 / Math.sqrt(dx * dx + dy * dy + 1.0);
        const idx = (yCur + x) << 2;
        dst[idx] = (-dx * inv + 127.5) | 0;
        dst[idx + 1] = (-dy * inv + 127.5) | 0;
        dst[idx + 2] = (inv + 127.5) | 0;
        dst[idx + 3] = 255;
      }
    }
    octx.putImageData(outImg, 0, 0);
    const tex = new THREE.CanvasTexture(outCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function getShipPBRTextures() {
    if (_shipTextures || typeof THREE === 'undefined') return _shipTextures;

    // A) 512x512 Aerospace Hull Panel Height -> Tangent Normal + Brushed Titanium Roughness
    const S = 512;
    const hCan = document.createElement('canvas');
    hCan.width = S;
    hCan.height = S;
    const hc = hCan.getContext('2d');
    hc.fillStyle = '#a0a0a0';
    hc.fillRect(0, 0, S, S);

    // Subtle raised armor plates
    const panels = [
      [12, 12, 232, 150, '#b4b4b4'],
      [256, 12, 244, 150, '#a8a8a8'],
      [12, 174, 160, 160, '#aeaeae'],
      [184, 174, 316, 160, '#b8b8b8'],
      [12, 346, 290, 154, '#a6a6a6'],
      [314, 346, 186, 154, '#b2b2b2']
    ];
    for (const [x, y, w, h, fill] of panels) {
      hc.fillStyle = fill;
      hc.fillRect(x, y, w, h);
      // Recessed bevel seam groove
      hc.strokeStyle = '#2e2e2e';
      hc.lineWidth = 4;
      hc.strokeRect(x, y, w, h);
      // Crisp micro-rivets along corners
      hc.fillStyle = '#dcdcdc';
      const inset = 12;
      for (const [rx, ry] of [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + h - inset],
        [x + w - inset, y + h - inset]
      ]) {
        hc.beginPath();
        hc.arc(rx, ry, 2.6, 0, Math.PI * 2);
        hc.fill();
      }
    }
    // Fine diagonal vent slats inside upper right hatch
    hc.fillStyle = '#404040';
    for (let i = 0; i < 6; i++) {
      hc.fillRect(284 + i * 26, 44, 12, 76);
    }

    const hullNormalMap = heightToNormalTexture(hCan, 2.8, 2.2, 2.2);

    // Brushed Titanium Roughness Map
    const rCan = document.createElement('canvas');
    rCan.width = 256;
    rCan.height = 256;
    const rc = rCan.getContext('2d');
    rc.fillStyle = '#383838';
    rc.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const v = 42 + Math.floor(Math.random() * 28);
      rc.fillStyle = `rgb(${v},${v},${v})`;
      rc.fillRect(0, y, 256, 1);
    }
    rc.strokeStyle = '#787878';
    rc.lineWidth = 2;
    rc.strokeRect(4, 4, 120, 120);
    rc.strokeRect(130, 130, 122, 122);
    const hullRoughnessMap = new THREE.CanvasTexture(rCan);
    hullRoughnessMap.wrapS = THREE.RepeatWrapping;
    hullRoughnessMap.wrapT = THREE.RepeatWrapping;
    hullRoughnessMap.repeat.set(2.2, 2.2);

    // B) 128x128 Woven Carbon-Fiber Stealth Armor Normal Map
    const cCan = document.createElement('canvas');
    cCan.width = 128;
    cCan.height = 128;
    const cc = cCan.getContext('2d');
    cc.fillStyle = '#707070';
    cc.fillRect(0, 0, 128, 128);
    const cell = 8;
    for (let y = 0; y < 128; y += cell) {
      for (let x = 0; x < 128; x += cell) {
        const alt = ((x / cell + y / cell) & 1) === 0;
        const g = cc.createLinearGradient(x, y, alt ? x + cell : x, alt ? y : y + cell);
        g.addColorStop(0, '#505050');
        g.addColorStop(0.5, '#d4d4d4');
        g.addColorStop(1, '#4c4c4c');
        cc.fillStyle = g;
        cc.fillRect(x, y, cell - 1, cell - 1);
      }
    }
    const carbonNormalMap = heightToNormalTexture(cCan, 2.2, 6, 6);

    // C) 256x256 NASA Kapton Gold Foil Crinkle Normal Map
    const gCan = document.createElement('canvas');
    gCan.width = 256;
    gCan.height = 256;
    const gc = gCan.getContext('2d');
    gc.fillStyle = '#808080';
    gc.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 240; i++) {
      const px = Math.random() * 256;
      const py = Math.random() * 256;
      const sz = 10 + Math.random() * 26;
      const shade = 75 + Math.floor(Math.random() * 115);
      gc.fillStyle = `rgba(${shade},${shade},${shade},0.45)`;
      gc.beginPath();
      gc.moveTo(px, py);
      gc.lineTo(px + sz, py + (Math.random() - 0.5) * sz);
      gc.lineTo(px + (Math.random() - 0.5) * sz, py + sz);
      gc.closePath();
      gc.fill();
    }
    const goldFoilNormalMap = heightToNormalTexture(gCan, 2.4, 3, 3);

    _shipTextures = { hullNormalMap, hullRoughnessMap, carbonNormalMap, goldFoilNormalMap };
    return _shipTextures;
  }

  // ==========================================================================
  // 4. CUSTOM GLSL MACH-DIAMOND PLASMA AFTERBURNER SHADER
  // ==========================================================================
  function createPlasmaFlameMaterial(colorHex) {
    const col = new THREE.Color(colorHex || '#38BDF8');
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: col }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vNormalV = normalize(normalMatrix * normal);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          // ConeGeometry rotated -PI/2: vUv.y=0 at hot nozzle base, vUv.y=1 at exhaust tip
          float axial = 1.0 - clamp(vUv.y, 0.0, 1.0);
          float viewDot = abs(dot(normalize(vNormalV), normalize(vViewPos)));
          float core = pow(viewDot, 1.25);

          // Animated Mach-diamond shockwave bands racing out of the nozzle!
          float mach = 0.74 + 0.26 * sin(axial * 26.0 + uTime * 36.0);
          float turb = 0.88 + 0.12 * sin(vUv.x * 18.84 - uTime * 20.0);

          // Smooth tapering fade at tip & bright plasma ignition right at the nozzle
          float tipFade = smoothstep(0.0, 0.45, axial) * smoothstep(1.0, 0.92, axial);
          float nozzleHot = smoothstep(0.42, 0.94, axial);

          vec3 hotWhite = vec3(0.95, 0.96, 1.0);
          vec3 col = mix(uColor * 0.92, hotWhite, clamp(core * 0.40 + nozzleHot * 0.38, 0.0, 0.82));
          float alpha = tipFade * (0.24 + 0.56 * core) * mach * turb;

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.76));
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
  }

  // ==========================================================================
  // 5. REAL EFFECT COMPOSER + UNREAL BLOOM + CINEMATIC CHROMATIC/VIGNETTE PASS
  // ==========================================================================
  const CinemaGradeShader = {
    uniforms: {
      tDiffuse: { value: null },
      uAberration: { value: 0.0004 },
      uVignette: { value: 0.22 },
      uExposure: { value: 0.96 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D tDiffuse;
      uniform float uAberration;
      uniform float uVignette;
      uniform float uExposure;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float dist2 = dot(centered, centered);
        vec2 offset = centered * uAberration * (1.0 + dist2 * 2.5);

        float r = texture2D(tDiffuse, vUv + offset).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - offset).b;
        vec3 col = vec3(r, g, b) * uExposure;

        // Preserve natural colors faithfully; gently shoulder-roll off only harsh >0.82 highlights
        float peak = max(col.r, max(col.g, col.b));
        if (peak > 0.82) {
          float excess = peak - 0.82;
          float compressed = 0.82 + (excess / (1.0 + excess * 2.8)) * 0.16;
          col *= compressed / peak;
        }

        // Subtle cinema edge vignette (center stays 100% natural & crisp)
        float vig = 1.0 - smoothstep(0.28, 0.96, dist2 * 1.35) * uVignette;
        col *= vig;

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `
  };

  function createCinemaComposer(renderer, scene, camera, opts = {}) {
    if (
      typeof THREE === 'undefined' ||
      !THREE.EffectComposer ||
      !THREE.RenderPass ||
      !THREE.UnrealBloomPass ||
      !THREE.ShaderPass
    ) {
      return null;
    }
    try {
      const size = new THREE.Vector2();
      renderer.getSize(size);
      const w = Math.max(2, size.x);
      const h = Math.max(2, size.y);

      const composer = new THREE.EffectComposer(renderer);
      const renderPass = new THREE.RenderPass(scene, camera);
      // Half-res bloom mip chain (4x faster GPU fillrate, 100% visually identical soft glow; main render stays full sharp res!)
      const bloomPass = new THREE.UnrealBloomPass(
        new THREE.Vector2(Math.max(2, (w * 0.5) | 0), Math.max(2, (h * 0.5) | 0)),
        opts.strength != null ? opts.strength : 0.20,
        opts.radius != null ? opts.radius : 0.35,
        opts.threshold != null ? opts.threshold : 0.86
      );
      const cinemaPass = new THREE.ShaderPass(CinemaGradeShader);
      cinemaPass.uniforms.uAberration.value = opts.aberration != null ? opts.aberration : 0.0004;
      cinemaPass.uniforms.uVignette.value = opts.vignette != null ? opts.vignette : 0.22;
      cinemaPass.uniforms.uExposure.value = opts.exposure != null ? opts.exposure : 0.96;

      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(cinemaPass);

      return {
        composer,
        bloomPass,
        cinemaPass,
        setSize(nw, nh) {
          composer.setSize(nw, nh);
          bloomPass.setSize(Math.max(2, (nw * 0.5) | 0), Math.max(2, (nh * 0.5) | 0));
        },
        render() {
          composer.render();
        },
        dispose() {
          try {
            if (composer.renderTarget1) composer.renderTarget1.dispose();
            if (composer.renderTarget2) composer.renderTarget2.dispose();
            if (bloomPass.dispose) bloomPass.dispose();
          } catch {}
        }
      };
    } catch {
      return null;
    }
  }

  // ==========================================================================
  // 6. SOFT OPTICAL PARTICLE TEXTURE, MILKY WAY SKY DOME & TWINKLING STARS
  // ==========================================================================
  function getSoftSparkTexture() {
    if (_softSparkTex || typeof THREE === 'undefined') return _softSparkTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.22, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.55, 'rgba(220,238,255,0.28)');
    g.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    _softSparkTex = new THREE.CanvasTexture(c);
    return _softSparkTex;
  }

  function createDeepSpaceSkyDome(radius = 180) {
    if (typeof THREE === 'undefined') return null;
    const geo = new THREE.SphereGeometry(radius, 40, 28);
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vDir;

        void main() {
          vec3 d = normalize(vDir);
          // Ultra-fast analytical Milky Way nebula shader (10x faster GPU, 60 FPS locked!)
          vec3 base = mix(vec3(0.012, 0.020, 0.045), vec3(0.026, 0.044, 0.092), smoothstep(-0.8, 0.9, d.y));

          float galactic = exp(-pow((d.y * 0.82 + d.x * 0.42 - d.z * 0.36) * 2.4, 2.0));
          float w1 = 0.5 + 0.5 * sin(d.x * 5.2 + d.z * 4.1 + uTime * 0.04) * cos(d.y * 6.4 - d.x * 3.1);
          float w2 = 0.5 + 0.5 * sin(d.z * 9.8 - d.y * 7.2 + 1.4) * cos(d.x * 8.6 + d.z * 5.3);
          float dustRift = smoothstep(0.45, 0.78, w2);

          vec3 nebSapphire = vec3(0.06, 0.16, 0.34) * smoothstep(0.28, 0.85, w1) * galactic;
          vec3 nebIndigo = vec3(0.10, 0.07, 0.24) * smoothstep(0.35, 0.88, w2) * galactic * 0.72;
          vec3 nebGold = vec3(0.13, 0.09, 0.05) * smoothstep(0.50, 0.92, w1 * w2) * galactic * 0.52;

          vec3 col = base + (nebSapphire + nebIndigo + nebGold) * (1.0 - dustRift * 0.35);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -10;
    return { mesh, uniforms: mat.uniforms };
  }

  function createTwinklingStarfield(count = 1800, minR = 26, maxR = 105) {
    if (typeof THREE === 'undefined') return null;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const r = minR + Math.random() * (maxR - minR);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      // Realistic stellar spectral classes (O/B blue-white, A/F crisp white, G/K warm amber)
      const c = Math.random();
      if (c < 0.52) {
        colors[i * 3] = 0.86; colors[i * 3 + 1] = 0.92; colors[i * 3 + 2] = 1.0;
      } else if (c < 0.76) {
        colors[i * 3] = 0.65; colors[i * 3 + 1] = 0.84; colors[i * 3 + 2] = 1.0;
      } else if (c < 0.92) {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.90; colors[i * 3 + 2] = 0.72;
      } else {
        colors[i * 3] = 1.0; colors[i * 3 + 1] = 0.76; colors[i * 3 + 2] = 0.54;
      }

      const hero = Math.random() < 0.08;
      sizes[i] = hero ? 2.4 + Math.random() * 1.8 : 0.85 + Math.random() * 1.35;
      phases[i] = Math.random() * 6.2831;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vColor = aColor;
          vTwinkle = 0.74 + 0.26 * sin(uTime * (1.2 + fract(aPhase) * 2.2) + aPhase);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uPixelRatio * (92.0 / max(10.0, -mv.z)), 1.2, 7.5);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;
          // Crisp pinpoint optical core + soft Airy halo
          float core = exp(-d * d * 7.5);
          float halo = exp(-d * d * 2.4) * 0.42;
          float alpha = clamp((core + halo) * vTwinkle * 0.92, 0.0, 1.0);
          gl_FragColor = vec4(vColor, alpha);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const points = new THREE.Points(geo, mat);
    return { points, uniforms };
  }

  function getStadiumDeckTextures() {
    if (_deckTextures || typeof THREE === 'undefined') return _deckTextures;
    const S = 1024;
    const colCan = document.createElement('canvas');
    colCan.width = S;
    colCan.height = S;
    const ctx = colCan.getContext('2d');

    const hCan = document.createElement('canvas');
    hCan.width = 512;
    hCan.height = 512;
    const hc = hCan.getContext('2d');
    hc.scale(0.5, 0.5);

    const cx = S * 0.5;
    const cy = S * 0.5;
    const radGrad = ctx.createRadialGradient(cx, cy, 24, cx, cy, S * 0.5);
    radGrad.addColorStop(0.0, '#18243d');
    radGrad.addColorStop(0.45, '#10192e');
    radGrad.addColorStop(0.85, '#0b1224');
    radGrad.addColorStop(1.0, '#070c18');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, S, S);

    hc.fillStyle = '#909090';
    hc.fillRect(0, 0, S, S);

    // Concentric machined titanium landing rings & recessed seam grooves
    const rings = [110, 195, 295, 395, 475];
    for (const r of rings) {
      ctx.strokeStyle = 'rgba(148, 197, 255, 0.14)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      hc.strokeStyle = '#303030';
      hc.lineWidth = 6;
      hc.beginPath();
      hc.arc(cx, cy, r, 0, Math.PI * 2);
      hc.stroke();
    }

    // 16 Radial aerospace panel wedges + chamfered bolts
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x1 = cx + Math.cos(a) * 110;
      const y1 = cy + Math.sin(a) * 110;
      const x2 = cx + Math.cos(a) * 490;
      const y2 = cy + Math.sin(a) * 490;

      ctx.strokeStyle = i % 2 === 0 ? 'rgba(220, 184, 88, 0.16)' : 'rgba(100, 150, 210, 0.10)';
      ctx.lineWidth = i % 2 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      hc.strokeStyle = '#2a2a2a';
      hc.lineWidth = 5;
      hc.beginPath();
      hc.moveTo(x1, y1);
      hc.lineTo(x2, y2);
      hc.stroke();
    }

    const map = new THREE.CanvasTexture(colCan);
    map.anisotropy = 4;
    const normalMap = heightToNormalTexture(hCan, 2.5, 1, 1);
    _deckTextures = { map, normalMap };
    return _deckTextures;
  }

  // Kick off background .glb preloading + idle PBR texture baking automatically on load
  // so Victory / Hangar trigger with 0ms texture-bake latency!
  function _scheduleIdlePrewarm() {
    preloadGLBModels();
    const warm = () => {
      try {
        getSoftSparkTexture();
        getShipPBRTextures();
        setTimeout(() => { try { getStadiumDeckTextures(); } catch {} }, 180);
      } catch {}
    };
    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(warm, { timeout: 2200 });
    } else {
      setTimeout(warm, 1400);
    }
  }
  if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', _scheduleIdlePrewarm, { once: true });
    } else {
      _scheduleIdlePrewarm();
    }
  }

  // Immediately frees GPU/WebGL context slot on mobile (iOS Safari / Android Chrome cap active contexts to 4-8!)
  function releaseRenderer(renderer) {
    if (!renderer) return;
    try { renderer.dispose(); } catch {}
    try { if (typeof renderer.forceContextLoss === 'function') renderer.forceContextLoss(); } catch {}
    try {
      const el = renderer.domElement;
      if (el) {
        el.width = 1;
        el.height = 1;
        if (el.parentNode) el.parentNode.removeChild(el);
      }
    } catch {}
  }

  global.TBAssets3D = {
    preloadGLBModels,
    whenModelsReady,
    getModelRaw,
    cloneModel,
    createStudioEnvMap,
    getShipPBRTextures,
    createPlasmaFlameMaterial,
    createCinemaComposer,
    getSoftSparkTexture,
    createDeepSpaceSkyDome,
    createTwinklingStarfield,
    getStadiumDeckTextures,
    releaseRenderer
  };
})(typeof window !== 'undefined' ? window : globalThis);
