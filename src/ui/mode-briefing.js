// ============================================================================
// TERRA BREAKER 3D v21.0 — FULLSCREEN 3D THREE.JS MODE TUTOS (ZERO CLUTTER!)
// Real-time 3D WebGL animations filling the entire screen — ALMOST ZERO TEXT!
// Automatically shown ONLY on the first 2 launches of each game mode, then
// auto-launches the match smoothly. Extra showcase 3D cinematics for
// GRAND TOUR MONDIAL (3D Earth + golden routes) & FRAPPE MISSILE 3D
// (sunlit 3D valley + real appel/contre-appel drift + bridge + explosion!).
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_KEY = 'tb3d_mode_briefing_v2';
  const MAX_AUTO_SHOWS = 2;

  function loadCounts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveCounts(map) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch {}
  }

  function getSeenCount(modeId) {
    return Number(loadCounts()[modeId]) || 0;
  }

  function shouldShow(modeId) {
    if (!modeId || !BRIEFINGS[modeId]) return false;
    return getSeenCount(modeId) < MAX_AUTO_SHOWS;
  }

  function recordShown(modeId) {
    if (!modeId) return 0;
    const map = loadCounts();
    map[modeId] = (Number(map[modeId]) || 0) + 1;
    saveCounts(map);
    return map[modeId];
  }

  // Ultra-concise visual beats (3-5 words max — let the 3D animation speak!)
  const BRIEFINGS = {
    grand_tour: {
      id: 'grand_tour',
      icon: '✈️',
      title: 'GRAND TOUR MONDIAL',
      accent: '#38BDF8',
      durationMs: 7400,
      keys: ['CLIC GLOBE', 'Q W E R T POUVOIRS'],
      beats: [
        { at: 0.0, text: 'CLIQUEZ LA CIBLE SUR LE GLOBE 3D', color: '#38BDF8' },
        { at: 0.34, text: '🌍 PAYS • 🏳️ DRAPEAUX • 📸 PHOTOS • ✈️ VOLS', color: '#FACC15' },
        { at: 0.68, text: '🎯 BULLSEYE • ROUTE DORÉE 3D', color: '#CCFF00' }
      ]
    },
    missile: {
      id: 'missile',
      icon: '🚀',
      title: 'FRAPPE MISSILE 3D',
      accent: '#FF7A1A',
      durationMs: 7800,
      keys: ['ZQSD / FLÈCHES', 'ESPACE TURBO', 'SHIFT FREIN', 'C CAMÉRA'],
      mobileKeys: ['JOYSTICK GAUCHE', '🔥 TURBO', '🛑 FREIN', '📷 CAM'],
      beats: [
        { at: 0.0, text: '◀ APPEL • CONTRE-APPEL ▶ (INERTIE)', color: '#FACC15' },
        { at: 0.36, text: 'SLALOMEZ COLLINES, PONT & HAMEAUX', color: '#38BDF8' },
        { at: 0.68, text: '💥 RASEZ LES 5 BÂTIMENTS DU VILLAGE', color: '#CCFF00' }
      ]
    },
    chasse: {
      id: 'chasse',
      icon: '🧭',
      title: 'CHASSE AU TRÉSOR 3D',
      accent: '#FACC15',
      durationMs: 6200,
      keys: ['5 SONDES', '🧊 → 🔥 → 💎'],
      beats: [
        { at: 0.0, text: '🧊 SONDE #1 • FROID + CAP', color: '#38BDF8' },
        { at: 0.36, text: '🔥 SONDE #2 • PLUS CHAUD !', color: '#FF8A3D' },
        { at: 0.68, text: '💎 TRÉSOR TROUVÉ • GROS BONUS', color: '#CCFF00' }
      ]
    },
    survival: {
      id: 'survival',
      icon: '💀',
      title: 'SURVIE BATTLE ROYALE',
      accent: '#F43F8E',
      durationMs: 6200,
      keys: ['6 000 HP', '☀️ ZONE ×2.8', '💚 +400 HP'],
      beats: [
        { at: 0.0, text: '☀️ LA ZONE SOLAIRE SE RESSERRE', color: '#F43F8E' },
        { at: 0.50, text: '🎯 BULLSEYE = +400 HP SIPHON', color: '#34D399' }
      ]
    },
    duel: {
      id: 'duel',
      icon: '⚡',
      title: 'DUEL ESPORT',
      accent: '#CCFF00',
      durationMs: 6200,
      keys: ['🏆 1ER À 5', 'Q W E R T'],
      beats: [
        { at: 0.0, text: '📡 RADAR • 🧭 COMPAS 3D • 👾 EMP', color: '#38BDF8' },
        { at: 0.50, text: '🏆 LE PLUS PRÉCIS GAGNE LA MANCHE', color: '#CCFF00' }
      ]
    },
    geophoto: {
      id: 'geophoto',
      icon: '📸',
      title: 'EXPLORATEUR PHOTO',
      accent: '#FF8A3D',
      durationMs: 6000,
      keys: ['👁️ 100% VISUEL', 'CLIC = ZOOM'],
      beats: [
        { at: 0.0, text: '📸 PHOTOS • 🏳️ DRAPEAUX • 📡 SILHOUETTES', color: '#FF8A3D' },
        { at: 0.50, text: '🦅 < 150 KM = +500 PTS ŒIL DE LYNX', color: '#FACC15' }
      ]
    },
    blitz: {
      id: 'blitz',
      icon: '🔥',
      title: 'BLITZ SURCHARGE',
      accent: '#FF3B30',
      durationMs: 6000,
      keys: ['⏱️ 8 SEC', '🔥 ×2.5', '+2s BULLSEYE'],
      beats: [
        { at: 0.0, text: '⚡ 8 SECONDES • SÉRIES ×2.5', color: '#FF3B30' },
        { at: 0.50, text: '🎯 BULLSEYE = +2s MANCHE SUIVANTE', color: '#CCFF00' }
      ]
    }
  };

  function makeGlobeTexture(worldMap) {
    const W = 1024, H = 512;
    const cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = H;
    const ctx = cvs.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#071429'); g.addColorStop(0.5, '#0b294d'); g.addColorStop(1, '#071429');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (worldMap && typeof worldMap.values === 'function') {
      for (const geom of worldMap.values()) {
        if (!geom || !geom.polygons) continue;
        for (const poly of geom.polygons) {
          const outer = poly[0];
          if (!outer || outer.length < 3) continue;
          ctx.beginPath();
          let px = null;
          for (let i = 0; i < outer.length; i++) {
            const x = ((outer[i][0] + 180) / 360) * W;
            const y = ((90 - outer[i][1]) / 180) * H;
            if (i === 0 || (px !== null && Math.abs(x - px) > W * 0.45)) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
            px = x;
          }
          ctx.closePath();
          ctx.fillStyle = '#1b4f4a'; ctx.fill();
          ctx.strokeStyle = 'rgba(110, 231, 183, 0.55)'; ctx.lineWidth = 0.9; ctx.stroke();
        }
      }
    }
    const tex = new THREE.CanvasTexture(cvs);
    tex.needsUpdate = true;
    return tex;
  }

  function llToV3(lat, lon, r) {
    const phi = (90 - lat) * Math.PI / 180;
    const th = (lon + 180) * Math.PI / 180;
    return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
  }

  function makeArcTube(pA, pB, r, colorHex) {
    const mid = pA.clone().add(pB).multiplyScalar(0.5).normalize().multiplyScalar(r * 1.28);
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    const geo = new THREE.TubeGeometry(curve, 32, 0.045, 8, false);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
    return { mesh: new THREE.Mesh(geo, mat), curve };
  }

  // ===========================================================================
  // FULLSCREEN 3D SCENE BUILDERS (MISSILE OPEN-WORLD vs 3D EARTH MODES!)
  // ===========================================================================
  function buildMissile3DScene(scene, camera) {
    scene.background = new THREE.Color(0x7ec8f8);
    scene.fog = new THREE.Fog(0xa6dafc, 160, 560);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x3b6024, 0.95));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.3);
    sun.position.set(160, 240, 100);
    scene.add(sun);

    // Sculpted rolling sunlit valley ground!
    const geo = new THREE.PlaneGeometry(520, 580, 48, 48);
    geo.rotateX(-Math.PI / 2);
    const pa = geo.attributes.position;
    const cols = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i), z = pa.getZ(i);
      const side = Math.max(0, Math.abs(x) - 52);
      const h = 2 + Math.sin(x * 0.03) * Math.cos(z * 0.03) * 3.5 + Math.pow(side / 70, 1.7) * 28;
      pa.setY(i, h);
      const isHill = h > 16;
      cols[i * 3] = isHill ? 0.38 : 0.22;
      cols[i * 3 + 1] = isHill ? 0.56 : 0.62;
      cols[i * 3 + 2] = isHill ? 0.34 : 0.24;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true })));

    // Sparkling blue river across z = 0
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 38),
      new THREE.MeshStandardMaterial({ color: 0x2589d8, roughness: 0.25, metalness: 0.3 })
    );
    river.rotation.x = -Math.PI / 2; river.position.y = 3.0;
    scene.add(river);

    // Stone & Steel Bridge right at z = 0!
    const brMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
    [-16, 16].forEach((bx) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(5, 22, 16), brMat);
      p.position.set(bx, 11, 0); scene.add(p);
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(44, 4, 22), brMat);
    deck.position.set(0, 22, 0); scene.add(deck);

    // Sunlit red-roof village houses & pine trees!
    const wMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 });
    const rMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 });
    const tMat = new THREE.MeshStandardMaterial({ color: 0x1b5e20, roughness: 0.85, flatShading: true });
    [[-34, -48], [32, -26], [-36, 48], [34, 62]].forEach(([hx, hz]) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 16), wMat); b.position.set(hx, 8, hz); scene.add(b);
      const rf = new THREE.Mesh(new THREE.ConeGeometry(13, 8, 4), rMat); rf.position.set(hx, 18, hz); rf.rotation.y = Math.PI / 4; scene.add(rf);
    });
    [[-48, -95], [44, -85], [-46, -8], [48, 22], [-52, 95], [46, 108]].forEach(([tx, tz]) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(6.5, 18, 6), tMat); c.position.set(tx, 11, tz); scene.add(c);
    });

    // Red Enemy Base at z = +150 with 5 targets!
    const baseGroup = new THREE.Group();
    baseGroup.position.set(0, 4, 150);
    scene.add(baseGroup);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(62, 1.2, 40), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    baseGroup.add(pad);
    const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.25 });
    const hq = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 14), redMat); hq.position.set(0, 7, 0); baseGroup.add(hq);
    [[-20, -8], [20, -8], [-18, 10], [18, 10]].forEach(([bx, bz]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 9), redMat); m.position.set(bx, 4.5, bz); baseGroup.add(m);
    });

    // Chunky orange-fin 3D Missile!
    const missile = new THREE.Group();
    const mBody = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 5.6, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
    mBody.rotation.x = Math.PI / 2; missile.add(mBody);
    const mNose = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    mNose.scale.set(1, 1, 1.7); mNose.position.z = 2.8; missile.add(mNose);
    const finMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff6b1a, emissiveIntensity: 0.3 });
    const fH = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.36, 1.9), finMat); fH.position.z = -2; missile.add(fH);
    const fV = new THREE.Mesh(new THREE.BoxGeometry(0.36, 4.0, 1.9), finMat); fV.position.z = -2; missile.add(fV);
    scene.add(missile);

    // Explosion fireball + voxel cubes pool
    const expBall = new THREE.Mesh(
      new THREE.SphereGeometry(1, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0 })
    );
    expBall.position.set(0, 11, 150);
    scene.add(expBall);

    const cubeGeo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
    const trailCubes = [];
    for (let i = 0; i < 24; i++) {
      const cm = new THREE.Mesh(cubeGeo, new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfacc15 : 0xf97316, transparent: true, opacity: 0.85 }));
      scene.add(cm);
      trailCubes.push(cm);
    }

    // Spline path showing dramatic Appel -> Contre-Appel drift under the bridge into the red HQ!
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 18, -145),
      new THREE.Vector3(-28, 17, -85), // Hard APPEL left!
      new THREE.Vector3(14, 12, -32),  // Sharp CONTRE-APPEL right!
      new THREE.Vector3(0, 11, 0),     // Thread right UNDER the river bridge!
      new THREE.Vector3(24, 18, 62),   // Drift wide right around village
      new THREE.Vector3(0, 15, 115),   // Counter-steer dead onto HQ!
      new THREE.Vector3(0, 10, 149)    // DIRECT HIT!
    ]);

    // Start chase camera directly behind the missile on frame 1 (portrait-aware!)
    const initBack = camera.aspect < 0.95 ? 23 : 17;
    const initUp = camera.aspect < 0.95 ? 7.2 : 5.5;
    camera.position.set(0, 18 + initUp, -145 - initBack);
    camera.lookAt(0, 17, -110);

    return (tFrac) => {
      const isPort = camera.aspect < 0.95;
      const backD = isPort ? 23 : 17;
      const upD = isPort ? 7.2 : 5.5;
      const hitAt = 0.78;
      if (tFrac < hitAt) {
        const u = tFrac / hitAt;
        const pos = path.getPointAt(u);
        const ahead = path.getPointAt(Math.min(1, u + 0.03));
        const ahead2 = path.getPointAt(Math.min(1, u + 0.07));
        const dir = ahead.clone().sub(pos).normalize();
        const nextDir = ahead2.clone().sub(ahead).normalize();
        const turnCross = dir.x * nextDir.z - dir.z * nextDir.x;

        missile.visible = true;
        hq.visible = true;
        expBall.material.opacity = 0;
        missile.position.copy(pos);
        missile.lookAt(ahead);
        // Dramatic visible drift yaw + steep bank!
        missile.rotateY(turnCross * 1.4);
        missile.rotateZ(-turnCross * 3.8);

        // Update fiery orange voxel exhaust cubes!
        for (let i = 0; i < trailCubes.length; i++) {
          const tu = Math.max(0, u - (i + 1) * 0.009);
          const tp = path.getPointAt(tu);
          trailCubes[i].visible = u > 0.02;
          trailCubes[i].position.set(tp.x + Math.sin(i * 2.1 + u * 40) * 0.6, tp.y + Math.cos(i * 1.7 + u * 40) * 0.5, tp.z);
          trailCubes[i].scale.setScalar(1.3 - i * 0.04);
        }

        // Dynamic close GTA chase camera right behind the missile (auto-framed for portrait mobile!)
        const camPos = pos.clone().addScaledVector(dir, -backD).add(new THREE.Vector3(0, upD, 0));
        camera.position.lerp(camPos, 0.25);
        camera.lookAt(ahead.clone().addScaledVector(dir, 14));
      } else {
        // HUGE VOXEL FIREBALL IMPACT ON RED HQ!
        const ep = (tFrac - hitAt) / (1 - hitAt);
        missile.visible = false;
        hq.visible = false;
        trailCubes.forEach((c) => { c.visible = false; });
        expBall.scale.setScalar(2 + Math.sin(Math.min(1, ep * 1.4) * Math.PI * 0.5) * 26);
        expBall.material.opacity = Math.max(0, 1 - ep * 0.9);
        const ang = ep * 2.1;
        const orbR = isPort ? 58 : 44;
        camera.position.set(Math.cos(ang) * orbR, isPort ? 34 : 28, 150 - Math.sin(ang) * orbR);
        camera.lookAt(0, 10, 150);
      }
    };
  }

  function buildEarth3DScene(scene, camera, modeId, worldMap) {
    scene.background = new THREE.Color(0x040814);
    scene.add(new THREE.AmbientLight(0x88b8f0, 0.85));
    const sun = new THREE.DirectionalLight(0xffffff, 1.3);
    sun.position.set(14, 10, 16);
    scene.add(sun);

    // Starfield
    const sGeo = new THREE.BufferGeometry();
    const sArr = new Float32Array(1200 * 3);
    for (let i = 0; i < 1200; i++) {
      const r = 35 + Math.random() * 45, th = Math.random() * 6.28, ph = Math.acos(2 * Math.random() - 1);
      sArr[i * 3] = r * Math.sin(ph) * Math.cos(th);
      sArr[i * 3 + 1] = r * Math.cos(ph);
      sArr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sArr, 3));
    scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xe2f0ff, size: 0.28 })));

    const R = 3.2;
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(R, 48, 36),
      new THREE.MeshStandardMaterial({ map: makeGlobeTexture(worldMap), roughness: 0.68, metalness: 0.14 })
    );
    globeGroup.add(earth);

    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(R * 1.07, 36, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.BackSide })
    );
    globeGroup.add(atmo);

    const getEarthDistScale = () => (camera.aspect < 0.95 ? Math.min(1.88, 1.0 + (0.95 / Math.max(0.44, camera.aspect) - 1.0) * 0.72) : 1.0);
    camera.position.set(0, 1.8 * getEarthDistScale(), 8.2 * getEarthDistScale());
    camera.lookAt(0, 0, 0);

    // Mode-specific 3D VFX around the real 3D Earth!
    const fxGroup = new THREE.Group();
    globeGroup.add(fxGroup);

    if (modeId === 'grand_tour') {
      const pts = [llToV3(48.8, 2.3, R), llToV3(30.0, 31.2, R), llToV3(35.7, 139.7, R), llToV3(-22.9, -43.2, R)];
      const arcs = [makeArcTube(pts[0], pts[1], R, 0xfacc15), makeArcTube(pts[1], pts[2], R, 0x38bdf8), makeArcTube(pts[2], pts[3], R, 0xccff00)];
      arcs.forEach((a) => fxGroup.add(a.mesh));
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.48, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      fxGroup.add(jet);
      const shock = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.26, 24), new THREE.MeshBasicMaterial({ color: 0xccff00, side: THREE.DoubleSide, transparent: true }));
      shock.position.copy(pts[0]).multiplyScalar(1.02); shock.lookAt(pts[0].clone().multiplyScalar(2));
      fxGroup.add(shock);

      return (tFrac, tSec) => {
        globeGroup.rotation.y = -0.7 + tFrac * 1.9;
        globeGroup.rotation.x = 0.28;
        const seg = Math.min(2, Math.floor(tFrac * 3));
        const u = (tFrac * 3) % 1;
        arcs.forEach((a, i) => { a.mesh.visible = i <= seg; });
        const pt = arcs[seg].curve.getPointAt(u);
        const nxt = arcs[seg].curve.getPointAt(Math.min(1, u + 0.04));
        jet.position.copy(pt); jet.lookAt(nxt); jet.rotateX(Math.PI / 2);
        shock.scale.setScalar(1 + Math.sin(tSec * 7) * 0.5);
        const ds = getEarthDistScale();
        camera.position.set(Math.sin(tFrac * 0.6) * 1.2, 1.5 * ds, (7.8 - tFrac * 0.8) * ds);
        camera.lookAt(0, 0, 0);
      };
    }

    if (modeId === 'chasse') {
      const pins = [
        { p: llToV3(10, -25, R), col: 0x38bdf8, at: 0.08 },
        { p: llToV3(32, 0, R), col: 0xff8a3d, at: 0.38 },
        { p: llToV3(46, 12, R), col: 0xccff00, at: 0.68 }
      ].map((spec) => {
        const m = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 10), new THREE.MeshBasicMaterial({ color: spec.col }));
        m.position.copy(spec.p).multiplyScalar(1.08);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), spec.p.clone().normalize());
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.34, 24), new THREE.MeshBasicMaterial({ color: spec.col, side: THREE.DoubleSide, transparent: true }));
        ring.position.copy(spec.p).multiplyScalar(1.02); ring.lookAt(spec.p.clone().multiplyScalar(2));
        fxGroup.add(m); fxGroup.add(ring);
        return { m, ring, at: spec.at };
      });
      return (tFrac, tSec) => {
        globeGroup.rotation.y = -1.4 + tFrac * 0.55;
        globeGroup.rotation.x = 0.42;
        pins.forEach((pk) => {
          const vis = tFrac >= pk.at;
          pk.m.visible = vis; pk.ring.visible = vis;
          if (vis) pk.ring.scale.setScalar(1 + ((tSec * 2) % 1.4));
        });
      };
    }

    if (modeId === 'survival') {
      const solarRing = new THREE.Mesh(
        new THREE.TorusGeometry(R * 1.28, 0.09, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0xf43f8e })
      );
      scene.add(solarRing);
      const healShield = new THREE.Mesh(
        new THREE.SphereGeometry(R * 1.15, 24, 16),
        new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0 })
      );
      scene.add(healShield);
      return (tFrac) => {
        globeGroup.rotation.y = tFrac * 1.4;
        solarRing.rotation.x = Math.PI * 0.35 + tFrac * 0.5;
        solarRing.scale.setScalar(1.22 - tFrac * 0.25);
        healShield.material.opacity = tFrac > 0.5 ? Math.sin((tFrac - 0.5) * Math.PI * 2) * 0.5 : 0;
      };
    }

    // Duel / Geophoto / Blitz — sleek rotating 3D tactical orbital rings around the 3D Earth!
    const accentHex = modeId === 'duel' ? 0xccff00 : modeId === 'geophoto' ? 0xff8a3d : 0xff3b30;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.22, 0.06, 10, 48), new THREE.MeshBasicMaterial({ color: accentHex }));
    const r2 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.38, 0.04, 10, 48), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    scene.add(r1); scene.add(r2);
    return (tFrac, tSec) => {
      const spinMult = modeId === 'blitz' ? 3.2 : 1.2;
      globeGroup.rotation.y = tSec * 0.7 * spinMult;
      r1.rotation.set(0.6 + tSec * 0.9, tSec * 1.1, 0);
      r2.rotation.set(-0.7, tSec * -1.4, 0.4);
    };
  }

  // ===========================================================================
  // FULLSCREEN 3D MODE BRIEFING CONTROLLER
  // ===========================================================================
  class ModeBriefingEngine {
    constructor(worldMap = null) {
      this.worldMap = worldMap;
      this.active = false;
      this.canSkip = true;
      this.rafId = null;
      this.renderer = null;
      this.scene = null;
      this.camera = null;
      this.onComplete = null;
      this.startMs = 0;
      this.durationMs = 6800;
      this._onResize = () => {
        if (!this.renderer || !this.camera) return;
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      };
      this._onKey = (e) => {
        if (!this.active || !this.canSkip) return;
        if (e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          this.skip();
        }
      };
    }

    show({ modeId, isPreview = false, canSkip = true, onDone }) {
      const cfg = BRIEFINGS[modeId];
      const ov = document.getElementById('mode-briefing-overlay');
      const stage = document.getElementById('mb-3d-stage');
      if (!cfg || !ov || !stage || typeof THREE === 'undefined') {
        if (onDone) onDone();
        return;
      }

      this.stop(false);
      this.active = true;
      this.canSkip = canSkip;
      this.onComplete = onDone || null;
      this.durationMs = cfg.durationMs || 6800;
      this.startMs = performance.now();

      const launchNum = isPreview ? null : recordShown(modeId);

      ov.style.setProperty('--mb-accent', cfg.accent);
      ov.classList.remove('hidden');

      const badgeEl = document.getElementById('mb-count-badge');
      if (badgeEl) badgeEl.textContent = isPreview ? 'APERÇU 3D' : `INTRO ${Math.min(launchNum, MAX_AUTO_SHOWS)}/${MAX_AUTO_SHOWS}`;
      const titleEl = document.getElementById('mb-title');
      if (titleEl) titleEl.textContent = `${cfg.icon} ${cfg.title}`;

      const keysEl = document.getElementById('mb-keys');
      if (keysEl) {
        const isMob = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
        const useKeys = isMob && cfg.mobileKeys ? cfg.mobileKeys : (cfg.keys || []);
        keysEl.innerHTML = useKeys.map((k) => `<span class="mb-key-chip">${k}</span>`).join('');
      }

      const skipBtn = document.getElementById('btn-mb-skip');
      if (skipBtn) {
        skipBtn.classList.toggle('hidden', !canSkip);
        skipBtn.textContent = isPreview ? 'Fermer ✕' : 'Passer ▶';
        skipBtn.onclick = () => this.skip();
      }

      // Boot live Fullscreen 3D Three.js Scene!
      stage.innerHTML = '';
      this.scene = new THREE.Scene();
      const initAspect = window.innerWidth / Math.max(1, window.innerHeight);
      const initFov = initAspect < 0.95 ? (modeId === 'missile' ? 72 : 64) : 62;
      this.camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.1, 900);
      const isMobB = Boolean(global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice());
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobB ? 1.75 : 2));
      stage.appendChild(this.renderer.domElement);

      const update3D = modeId === 'missile'
        ? buildMissile3DScene(this.scene, this.camera)
        : buildEarth3DScene(this.scene, this.camera, modeId, this.worldMap);

      const beatEl = document.getElementById('mb-beat-text');
      const fillEl = document.getElementById('mb-auto-fill');
      const lblEl = document.getElementById('mb-auto-lbl');
      let lastBeatIdx = -1;

      const tick = (now) => {
        if (!this.active) return;
        this.rafId = requestAnimationFrame(tick);
        const elapsedMs = now - this.startMs;
        const frac = Math.min(1, elapsedMs / this.durationMs);
        const tSec = elapsedMs / 1000;

        update3D(frac, tSec);
        this.renderer.render(this.scene, this.camera);

        // Update crisp single-line floating beat label (zero clutter!)
        let bi = 0;
        for (let i = 0; i < cfg.beats.length; i++) {
          if (frac >= cfg.beats[i].at) bi = i;
        }
        if (bi !== lastBeatIdx && beatEl) {
          lastBeatIdx = bi;
          beatEl.textContent = cfg.beats[bi].text;
          beatEl.style.color = cfg.beats[bi].color || '#ffffff';
          if (global.gsap) {
            global.gsap.fromTo(beatEl, { opacity: 0, xPercent: -50, y: 12, scale: 0.94 }, { opacity: 1, xPercent: -50, y: 0, scale: 1, duration: 0.32, ease: 'power2.out' });
          }
        }

        if (fillEl) fillEl.style.width = `${(frac * 100).toFixed(1)}%`;
        const rem = Math.max(0, Math.ceil((this.durationMs - elapsedMs) / 1000));
        if (lblEl) lblEl.textContent = isPreview ? `${rem}s` : `LANCEMENT ${rem}s`;

        if (elapsedMs >= this.durationMs) this.stop(true);
      };
      this.rafId = requestAnimationFrame(tick);
      window.addEventListener('resize', this._onResize);
      window.addEventListener('keydown', this._onKey);
    }

    skip() {
      if (!this.active) return;
      this.stop(true);
    }

    stop(fireCallback = false) {
      this.active = false;
      if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
      window.removeEventListener('resize', this._onResize);
      window.removeEventListener('keydown', this._onKey);
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry) { try { obj.geometry.dispose(); } catch {} }
          if (obj.material) {
            const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
            ms.forEach((m) => { try { m && m.dispose(); } catch {} });
          }
        });
      }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      this.scene = null; this.camera = null;
      const stage = document.getElementById('mb-3d-stage');
      if (stage) stage.innerHTML = '';
      const ov = document.getElementById('mode-briefing-overlay');
      if (ov) ov.classList.add('hidden');
      const cb = this.onComplete;
      this.onComplete = null;
      if (fireCallback && cb) cb();
    }
  }

  global.TBBriefing = {
    BRIEFINGS,
    MAX_AUTO_SHOWS,
    getSeenCount,
    shouldShow,
    recordShown,
    ModeBriefingEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
