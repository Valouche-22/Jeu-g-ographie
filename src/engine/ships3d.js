// ============================================================================
// TERRA BREAKER 3D v5 PRIME — High-Detail Procedural 3D Spacecraft Forge
// Sculpted ExtrudeGeometry + LatheGeometry hulls, brushed titanium/carbon/gold
// PBR materials, glass canopies, animated plasma afterburners & moving parts!
// ============================================================================
(function (global) {
  'use strict';

  const AVATAR_MODELS = [
    { id: 'interceptor', name: 'VALKYRIE X-9', desc: 'Chasseur furtif à ailes inversées & double postcombustion' },
    { id: 'satellite', name: 'AEGIS ORBITAL', desc: 'Satellite tactique doré avec parabole radar rotative' },
    { id: 'prism', name: 'SERAPHIM PRISM', desc: 'Relique orbitale à pétales flottants & anneaux gyro' },
    { id: 'valkyrie', name: 'CORSAIR MK-IV', desc: 'Croiseur lourd bimoteur blindé à 4 réacteurs ioniques' },
    { id: 'crown', name: 'SOVEREIGN TITAN', desc: 'Vaisseau amiral doré des finales mondiales' }
  ];

  function createMaterials(colorHex) {
    const col = new THREE.Color(colorHex || '#CCFF00');
    const pbrTex = global.TBAssets3D && global.TBAssets3D.getShipPBRTextures
      ? global.TBAssets3D.getShipPBRTextures()
      : null;
    const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;

    const hull = new MatClass({
      color: 0xd5deec,
      metalness: 0.72,
      roughness: 0.32,
      clearcoat: 0.35,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.92
    });
    const armor = new MatClass({
      color: 0x1a2232,
      metalness: 0.74,
      roughness: 0.36,
      clearcoat: 0.28,
      clearcoatRoughness: 0.24,
      envMapIntensity: 0.88
    });
    const gold = new MatClass({
      color: 0xdcb858,
      metalness: 0.88,
      roughness: 0.22,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.05
    });
    const glass = new MatClass({
      color: 0x071526,
      emissive: col,
      emissiveIntensity: 0.14,
      metalness: 0.25,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      envMapIntensity: 1.25
    });

    if (pbrTex) {
      hull.normalMap = pbrTex.hullNormalMap;
      hull.normalScale = new THREE.Vector2(0.42, 0.42);
      hull.roughnessMap = pbrTex.hullRoughnessMap;
      armor.normalMap = pbrTex.carbonNormalMap;
      armor.normalScale = new THREE.Vector2(0.32, 0.32);
      gold.normalMap = pbrTex.goldFoilNormalMap;
      gold.normalScale = new THREE.Vector2(0.24, 0.24);
    }

    const flameShader =
      global.TBAssets3D && global.TBAssets3D.createPlasmaFlameMaterial
        ? global.TBAssets3D.createPlasmaFlameMaterial(colorHex)
        : null;

    return {
      hull,
      armor,
      gold,
      glass,
      accent: new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.72,
        metalness: 0.30,
        roughness: 0.22
      }),
      flameShader,
      flameOuter: flameShader || new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }),
      flameCore: new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    };
  }

  function extrudeShape(points, depth, bevel = 0.008) {
    const shape = new THREE.Shape();
    points.forEach((pt, i) => {
      if (i === 0) shape.moveTo(pt[0], pt[1]);
      else shape.lineTo(pt[0], pt[1]);
    });
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel * 0.85,
      bevelSegments: 2
    });
    geo.translate(0, 0, -depth * 0.5);
    return geo;
  }

  function addThruster(parent, x, y, z, radius, flameLen, mats, animFlames) {
    // Sculpted chamfered LatheGeometry aerospace thruster bell nozzle (pointing -Z)
    const bellPts = [
      new THREE.Vector2(radius * 0.72, radius * 0.85),
      new THREE.Vector2(radius * 0.94, radius * 0.38),
      new THREE.Vector2(radius * 0.82, -radius * 0.10),
      new THREE.Vector2(radius * 1.16, -radius * 0.82),
      new THREE.Vector2(radius * 1.04, -radius * 0.86)
    ];
    const nozzle = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 20), mats.armor);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(x, y, z);

    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, radius * 0.15, 10, 24),
      mats.accent
    );
    glowRing.position.set(x, y, z - radius * 0.78);

    // Animated GLSL Mach-diamond volumetric plasma plume + hot inner core!
    const flameGroup = new THREE.Group();
    flameGroup.position.set(x, y, z - radius * 0.80);

    const outerCone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.96, flameLen * 1.18, 18, 1, true),
      mats.flameOuter
    );
    outerCone.rotation.x = -Math.PI / 2;
    outerCone.position.z = -flameLen * 0.59;

    const innerCone = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.42, flameLen * 0.62, 12),
      mats.flameCore
    );
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.z = -flameLen * 0.31;

    flameGroup.add(outerCone, innerCone);
    parent.add(nozzle, glowRing, flameGroup);
    animFlames.push({ group: flameGroup, phase: Math.random() * 6.28, shader: mats.flameShader });
  }

  // ==========================================================================
  // 1. VALKYRIE X-9 — Sleek Stealth Forward-Swept Starfighter
  // ==========================================================================
  function buildValkyrieX9(mats, anim) {
    const g = new THREE.Group();

    // Sculpted sharp arrowhead main fuselage (oriented +Z forward)
    const bodyGeo = extrudeShape(
      [
        [0, 0.52],
        [0.11, 0.14],
        [0.14, -0.26],
        [0.09, -0.40],
        [-0.09, -0.40],
        [-0.14, -0.26],
        [-0.11, 0.14]
      ],
      0.068,
      0.014
    );
    bodyGeo.rotateX(Math.PI / 2);
    const body = new THREE.Mesh(bodyGeo, mats.hull);
    g.add(body);

    // Dark dorsal stealth armor spine
    const spineGeo = extrudeShape(
      [
        [0, 0.44],
        [0.055, 0.15],
        [0.065, -0.34],
        [-0.065, -0.34],
        [-0.055, 0.15]
      ],
      0.036,
      0.008
    );
    spineGeo.rotateX(Math.PI / 2);
    const spine = new THREE.Mesh(spineGeo, mats.armor);
    spine.position.y = 0.036;
    g.add(spine);

    // Tinted reflective cockpit canopy + sculpted armored canopy frame rib
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.066, 22, 16), mats.glass);
    canopy.scale.set(0.82, 0.66, 2.38);
    canopy.position.set(0, 0.058, 0.11);
    const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0065, 8, 18, Math.PI), mats.armor);
    canopyArch.position.set(0, 0.054, 0.14);
    const noseNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.008, 0.11, 8), mats.gold);
    noseNeedle.rotation.x = Math.PI / 2;
    noseNeedle.position.set(0, 0.0, 0.56);
    g.add(canopy, canopyArch, noseNeedle);

    // Sculpted swept delta wings + glowing energy leading edges
    for (const side of [-1, 1]) {
      const wingGeo = extrudeShape(
        [
          [0, 0.12],
          [side * 0.44, -0.14],
          [side * 0.48, -0.28],
          [side * 0.24, -0.32],
          [0, -0.24]
        ],
        0.02,
        0.005
      );
      wingGeo.rotateX(Math.PI / 2);
      const wing = new THREE.Mesh(wingGeo, mats.armor);
      wing.position.set(side * 0.08, -0.006, 0);
      g.add(wing);

      // Luminous wing trim vein
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.012, 0.018), mats.accent);
      vein.position.set(side * 0.28, 0.006, -0.08);
      vein.rotation.y = side * 0.48;
      g.add(vein);

      // Wingtip laser cannon + aviation navigation strobe (port red / starboard emerald)
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 10), mats.hull);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(side * 0.52, -0.006, -0.18);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.10, 8), mats.armor);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(side * 0.52, -0.006, -0.02);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.014, 10, 10),
        new THREE.MeshBasicMaterial({ color: side < 0 ? 0xff4b4b : 0x34d399 })
      );
      tip.position.set(side * 0.52, 0.008, -0.22);
      g.add(pod, barrel, tip);

      // Canted twin vertical tail stabilizers!
      const finGeo = extrudeShape(
        [
          [0, 0],
          [0.03, 0.16],
          [-0.08, 0.14],
          [-0.14, 0]
        ],
        0.014,
        0.003
      );
      finGeo.rotateY(Math.PI / 2);
      const fin = new THREE.Mesh(finGeo, mats.hull);
      fin.position.set(side * 0.12, 0.035, -0.22);
      fin.rotation.z = -side * 0.38;
      g.add(fin);
    }

    // Dual plasma afterburners
    addThruster(g, -0.068, 0, -0.39, 0.044, 0.34, mats, anim.flames);
    addThruster(g, 0.068, 0, -0.39, 0.044, 0.34, mats, anim.flames);
    return g;
  }

  // ==========================================================================
  // 2. AEGIS ORBITAL — Gold-Trimmed Recon Satellite + Rotating Radar Dish
  // ==========================================================================
  function buildAegisSatellite(mats, anim) {
    const g = new THREE.Group();

    // Octagonal gold-foil armored satellite core
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 8), mats.gold);
    bus.rotation.x = Math.PI / 2;
    g.add(bus);

    const capF = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.135, 0.07, 8), mats.armor);
    capF.rotation.x = Math.PI / 2;
    capF.position.z = 0.16;
    const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.085, 0.07, 8), mats.armor);
    capB.rotation.x = Math.PI / 2;
    capB.position.z = -0.16;
    const coreBand = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.014, 8, 24), mats.accent);
    g.add(capF, capB, coreBand);

    // Sculpted LatheGeometry parabolic radar dish (rotates continuously!)
    const dishPts = [];
    for (let i = 0; i <= 8; i++) {
      const r = (i / 8) * 0.15;
      dishPts.push(new THREE.Vector2(r, r * r * 2.4));
    }
    const dishGroup = new THREE.Group();
    dishGroup.position.set(0, 0.16, 0.02);
    const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 24), mats.hull);
    const dishRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 24), mats.gold);
    dishRim.rotation.x = Math.PI / 2;
    dishRim.position.y = 0.055;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.12, 8), mats.armor);
    needle.position.y = 0.06;
    const tipOrb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), mats.accent);
    tipOrb.position.y = 0.125;
    dishGroup.add(dish, dishRim, needle, tipOrb);
    dishGroup.rotation.x = 0.45;
    g.add(dishGroup);
    anim.spinY.push({ obj: dishGroup, speed: 1.4 });

    // Dual-tier articulated solar panel wings with metallic frame ribs
    for (const side of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 8), mats.hull);
      boom.rotation.z = Math.PI / 2;
      boom.position.x = side * 0.34;
      g.add(boom);

      for (const seg of [0.25, 0.50]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.012, 0.18), mats.glass);
        panel.position.set(side * seg, 0, 0);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.19), mats.armor);
        frame.position.set(side * seg, -0.004, 0);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.014, 0.015), mats.accent);
        strip.position.set(side * seg, 0.002, 0);
        g.add(frame, panel, strip);
      }
    }

    // Ventral optical scanner lens
    const sensor = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.08, 12), mats.armor);
    sensor.position.set(0, -0.15, 0.04);
    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 12), mats.accent);
    lens.position.set(0, -0.185, 0.04);
    g.add(sensor, lens);

    addThruster(g, 0, 0, -0.21, 0.048, 0.28, mats, anim.flames);
    return g;
  }

  // ==========================================================================
  // 3. SERAPHIM PRISM — Floating Sacred-Geometry Championship Relic
  // ==========================================================================
  function buildSeraphimPrism(mats, anim) {
    const g = new THREE.Group();

    // Glowing faceted central energy crystal
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.145, 0), mats.accent);
    crystal.scale.set(0.85, 1.45, 0.85);
    g.add(crystal);
    anim.spinY.push({ obj: crystal, speed: 1.2 });

    // Counter-rotating gilded & armored gyroscope rings with energy nodes
    const gyro1 = new THREE.Group();
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.016, 10, 36), mats.gold);
    gyro1.add(ring1);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const node = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.accent);
      node.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0);
      gyro1.add(node);
    }
    g.add(gyro1);
    anim.spinX.push({ obj: gyro1, speed: 1.1 });

    const gyro2 = new THREE.Group();
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.014, 10, 40), mats.hull);
    ring2.rotation.x = Math.PI / 2;
    gyro2.add(ring2);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.065), mats.armor);
      fin.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
      fin.rotation.y = -a;
      gyro2.add(fin);
    }
    g.add(gyro2);
    anim.spinY.push({ obj: gyro2, speed: -0.95 });

    // 4 Floating detached armored petals hovering symmetrically around the core!
    const petalGeo = extrudeShape(
      [
        [0, 0.22],
        [0.055, 0.05],
        [0.035, -0.18],
        [-0.035, -0.18],
        [-0.055, 0.05]
      ],
      0.022,
      0.005
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const pWrap = new THREE.Group();
      const petal = new THREE.Mesh(petalGeo, mats.armor);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.3, 0.028), mats.accent);
      pWrap.add(petal, trim);
      pWrap.position.set(Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23);
      pWrap.lookAt(0, 0, 0);
      pWrap.rotateX(0.28);
      g.add(pWrap);
      anim.floaters.push({ obj: pWrap, baseY: 0, phase: i * 1.57, amp: 0.035 });
    }
    return g;
  }

  // ==========================================================================
  // 4. CORSAIR MK-IV — Heavy Twin-Boom Armored Assault Cruiser
  // ==========================================================================
  function buildCorsairCruiser(mats, anim) {
    const g = new THREE.Group();

    // Central armored command bridge
    const bridgeGeo = extrudeShape(
      [
        [0, 0.34],
        [0.16, 0.14],
        [0.18, -0.22],
        [0.12, -0.34],
        [-0.12, -0.34],
        [-0.18, -0.22],
        [-0.16, 0.14]
      ],
      0.095,
      0.015
    );
    bridgeGeo.rotateX(Math.PI / 2);
    const bridge = new THREE.Mesh(bridgeGeo, mats.armor);
    g.add(bridge);

    // Armored titanium top deck + illuminated panoramic visor
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.36), mats.hull);
    deck.position.set(0, 0.055, -0.02);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.08), mats.glass);
    visor.position.set(0, 0.062, 0.16);
    const visorGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.02), mats.accent);
    visorGlow.position.set(0, 0.062, 0.205);
    g.add(deck, visor, visorGlow);

    // Heavy twin forward-projecting engine nacelles + beveled cross-wing
    const spar = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.036, 0.17), mats.hull);
    spar.position.set(0, 0, -0.06);
    g.add(spar);

    for (const side of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.62, 12), mats.armor);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(side * 0.34, 0, 0.04);

      const cowling = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.072, 0.26, 12), mats.hull);
      cowling.rotation.x = Math.PI / 2;
      cowling.position.set(side * 0.34, 0, 0.14);

      const intake = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 20), mats.accent);
      intake.position.set(side * 0.34, 0, 0.35);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.46), mats.accent);
      rail.position.set(side * 0.415, 0, 0.05);

      g.add(nac, cowling, intake, rail);

      // Quad ion thrusters (2 on nacelles + 2 central)
      addThruster(g, side * 0.34, 0, -0.28, 0.058, 0.38, mats, anim.flames);
      addThruster(g, side * 0.075, -0.01, -0.35, 0.038, 0.26, mats, anim.flames);
    }

    // Dorsal rotating comms radar bar
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.09, 8), mats.gold);
    mast.position.set(0, 0.10, -0.10);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.02), mats.gold);
    bar.position.set(0, 0.145, -0.10);
    g.add(mast, bar);
    anim.spinY.push({ obj: bar, speed: 2.0 });

    return g;
  }

  // ==========================================================================
  // 5. SOVEREIGN TITAN — Grand Finals Gold-Trimmed Flagship Dreadnought
  // ==========================================================================
  function buildSovereignTitan(mats, anim) {
    const g = new THREE.Group();

    // Sculpted layered cathedral dreadnought prow
    const lowerHull = extrudeShape(
      [
        [0, 0.58],
        [0.15, 0.16],
        [0.24, -0.26],
        [0.14, -0.44],
        [-0.14, -0.44],
        [-0.24, -0.26],
        [-0.15, 0.16]
      ],
      0.085,
      0.016
    );
    lowerHull.rotateX(Math.PI / 2);
    g.add(new THREE.Mesh(lowerHull, mats.armor));

    const upperDeck = extrudeShape(
      [
        [0, 0.46],
        [0.10, 0.12],
        [0.16, -0.28],
        [-0.16, -0.28],
        [-0.10, 0.12]
      ],
      0.052,
      0.01
    );
    upperDeck.rotateX(Math.PI / 2);
    const upperMesh = new THREE.Mesh(upperDeck, mats.hull);
    upperMesh.position.y = 0.052;
    g.add(upperMesh);

    // Regal championship gold crown-wings flaring majestically aft!
    for (const side of [-1, 1]) {
      const crownWing = extrudeShape(
        [
          [0, 0.18],
          [side * 0.42, -0.06],
          [side * 0.50, -0.34],
          [side * 0.34, -0.28],
          [side * 0.20, -0.36],
          [0, -0.22]
        ],
        0.022,
        0.006
      );
      crownWing.rotateX(Math.PI / 2);
      const cw = new THREE.Mesh(crownWing, mats.gold);
      cw.position.set(side * 0.08, 0.015, 0);
      g.add(cw);

      // Luminous energy edge inlay
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.016, 0.022), mats.accent);
      edge.position.set(side * 0.28, 0.032, -0.10);
      edge.rotation.y = side * 0.44;
      g.add(edge);
    }

    // Elevated dorsal throne spire + floating beacon crystal + championship halo!
    const tower = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.17, 6), mats.gold);
    tower.position.set(0, 0.14, -0.10);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), mats.accent);
    crystal.position.set(0, 0.25, -0.10);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.011, 8, 32), mats.gold);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 0.22, -0.10);
    g.add(tower, crystal, halo);
    anim.spinY.push({ obj: crystal, speed: 1.8 });
    anim.spinZ.push({ obj: halo, speed: 1.1 });

    // Triple mega-thruster array
    addThruster(g, 0, 0, -0.44, 0.062, 0.44, mats, anim.flames);
    addThruster(g, -0.13, -0.01, -0.41, 0.044, 0.34, mats, anim.flames);
    addThruster(g, 0.13, -0.01, -0.41, 0.044, 0.34, mats, anim.flames);
    return g;
  }

  const COCKPIT_SEATS = {
    interceptor: [0, 0.015, 0.09, 0.23],
    satellite:   [0, 0.085, 0.05, 0.24],
    prism:       [0, 0.055, 0.06, 0.23],
    valkyrie:    [0, 0.050, 0.15, 0.24],
    crown:       [0, 0.068, 0.16, 0.24]
  };

  /**
   * Build a high-detail 3D spacecraft with the player's customized 3D Pilot visibly seated inside!
   * @param {string} type 'interceptor' | 'satellite' | 'prism' | 'valkyrie' | 'crown'
   * @param {string} colorHex team accent hex
   * @param {number} targetScale default 0.22 for globe orbit; ~1.15 for Hangar/VS showcase
   * @param {object} pilotCfg optional { pilot, hat, glasses, back, color }
   */
  function buildShipMesh(type, colorHex, targetScale = 0.24, pilotCfg = null) {
    const mats = createMaterials(colorHex);
    const anim = { flames: [], spinY: [], spinX: [], spinZ: [], floaters: [], pilot: null };

    let ship;
    if (type === 'satellite') ship = buildAegisSatellite(mats, anim);
    else if (type === 'prism') ship = buildSeraphimPrism(mats, anim);
    else if (type === 'valkyrie') ship = buildCorsairCruiser(mats, anim);
    else if (type === 'crown') ship = buildSovereignTitan(mats, anim);
    else ship = buildValkyrieX9(mats, anim);

    // Mount the customized 3D Pilot directly inside the ship's clear glass cockpit!
    if (global.TBPilots && targetScale >= 0.45) {
      const seat = COCKPIT_SEATS[type] || COCKPIT_SEATS.interceptor;
      const cfg = pilotCfg
        ? { ...pilotCfg, color: pilotCfg.color || colorHex }
        : { pilot: 'astronaut', hat: 'none', glasses: 'none', back: 'none', color: colorHex };
      const pilotMesh = global.TBPilots.buildPilotMesh(cfg, { seated: true, scale: seat[3] });
      pilotMesh.position.set(seat[0], seat[1], seat[2]);
      // Sleek clear bubble cockpit dome framing the pilot
      const bubble = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
        mats.glass
      );
      bubble.position.set(seat[0], seat[1] + 0.08, seat[2] + 0.01);
      bubble.scale.set(0.95, 1.05, 1.25);
      ship.add(pilotMesh, bubble);
      anim.pilot = pilotMesh;
    }

    ship.scale.setScalar(targetScale);
    ship.traverse((obj) => {
      if (obj.isMesh && obj.material && !obj.material.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    ship.userData.shipAnim = anim;
    return ship;
  }

  /**
   * Tick live thruster flame flicker, rotating dishes/gyros, floating petals, and seated cockpit pilot!
   */
  function animateShip(shipGroup, timeSec) {
    const anim = shipGroup && shipGroup.userData && shipGroup.userData.shipAnim;
    if (!anim) return;
    for (const f of anim.flames) {
      const flick = 0.82 + Math.sin(timeSec * 28 + f.phase) * 0.14 + Math.cos(timeSec * 47 + f.phase) * 0.08;
      f.group.scale.set(0.94 + flick * 0.1, 0.94 + flick * 0.1, flick);
      if (f.shader && f.shader.uniforms && f.shader.uniforms.uTime) {
        f.shader.uniforms.uTime.value = timeSec + f.phase;
      }
    }
    for (const s of anim.spinY) s.obj.rotation.y = timeSec * s.speed;
    for (const s of anim.spinX) s.obj.rotation.x = timeSec * s.speed;
    for (const s of anim.spinZ) s.obj.rotation.z = timeSec * s.speed;
    for (const fl of anim.floaters) {
      fl.obj.position.y = fl.baseY + Math.sin(timeSec * 2.4 + fl.phase) * fl.amp;
    }
    if (anim.pilot && global.TBPilots) {
      global.TBPilots.animatePilot(anim.pilot, timeSec);
    }
  }

  /**
   * Reusable AAA 3-Point Studio Showcase Renderer (used in Hangar 3D & VERSUS Cards!)
   * Features metallic turntable hologram base, rim spotlight, and optional drag-to-spin!
   */
  class StudioShipViewer {
    constructor(containerEl, { size = 240, interactive = false, pedestal = true } = {}) {
      this.container = containerEl;
      this.stopped = false;
      this.paused = false;
      this.dragRotY = 0.55;
      this.dragRotX = 0.22;
      this.isDragging = false;
      this.lastX = 0;
      this.lastY = 0;

      if (!containerEl || typeof THREE === 'undefined') return;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 20);
      this.camera.position.set(0, 0.58, 1.85);
      this.camera.lookAt(0, 0, 0);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(size, size);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
      }
      if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
      containerEl.prepend(this.renderer.domElement);

      // Blender-Style HDRI Softbox Studio Reflections!
      this._studioEnv =
        global.TBAssets3D && global.TBAssets3D.createStudioEnvMap
          ? global.TBAssets3D.createStudioEnvMap(this.renderer, 'studio')
          : null;
      if (this._studioEnv) this.scene.environment = this._studioEnv.envMap;

      // Balanced Natural 3-Point Studio Lighting + Real Soft Shadows!
      this.scene.add(new THREE.AmbientLight(0xdce8ff, 0.62));
      const key = new THREE.DirectionalLight(0xfff6e5, 1.42);
      key.position.set(2.4, 3.8, 2.4);
      key.castShadow = true;
      key.shadow.mapSize.width = 512;
      key.shadow.mapSize.height = 512;
      key.shadow.camera.near = 0.5;
      key.shadow.camera.far = 10;
      key.shadow.camera.left = -1.2;
      key.shadow.camera.right = 1.2;
      key.shadow.camera.top = 1.2;
      key.shadow.camera.bottom = -1.2;
      key.shadow.bias = -0.002;

      const rim = new THREE.DirectionalLight(0x38bdf8, 0.95);
      rim.position.set(-4, 1.8, -3);
      const backGold = new THREE.DirectionalLight(0xe8c468, 0.45);
      backGold.position.set(1.5, -1.2, -3.5);
      this.accentLight = new THREE.PointLight(0xccff00, 0.9, 5.5);
      this.accentLight.position.set(0, -0.55, 0.95);
      this.scene.add(key, rim, backGold, this.accentLight);

      if (pedestal) {
        this.pedestalGroup = new THREE.Group();
        this.pedestalGroup.position.y = -0.36;

        // Real Sculpted Brushed-Titanium Turntable Plinth (receives ship soft shadow!)
        const deckTex = global.TBAssets3D && global.TBAssets3D.getStadiumDeckTextures
          ? global.TBAssets3D.getStadiumDeckTextures()
          : null;
        const MatClass = THREE.MeshPhysicalMaterial || THREE.MeshStandardMaterial;
        const baseMat = new MatClass({
          color: 0x121b2e,
          metalness: 0.78,
          roughness: 0.34,
          clearcoat: 0.42,
          clearcoatRoughness: 0.24,
          envMapIntensity: 0.85
        });
        if (deckTex) {
          baseMat.map = deckTex.map;
          baseMat.normalMap = deckTex.normalMap;
          baseMat.normalScale = new THREE.Vector2(0.25, 0.25);
        }
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.60, 0.055, 48), baseMat);
        plinth.position.y = -0.028;
        plinth.receiveShadow = true;

        const goldBevel = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.010, 10, 56),
          new THREE.MeshStandardMaterial({ color: 0xdcb858, metalness: 0.90, roughness: 0.20 })
        );
        goldBevel.rotation.x = Math.PI / 2;

        const holoRing = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 0.38, 48),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.32 })
        );
        holoRing.rotation.x = -Math.PI / 2;
        holoRing.position.y = 0.004;

        this.pedestalGroup.add(plinth, goldBevel, holoRing);
        this.scene.add(this.pedestalGroup);

        // Subtle floating optical dust motes around the studio turntable
        const mCount = 26;
        const mPos = new Float32Array(mCount * 3);
        for (let i = 0; i < mCount; i++) {
          const a = (i / mCount) * Math.PI * 2;
          const r = 0.32 + (i % 5) * 0.09;
          mPos[i * 3] = Math.cos(a) * r;
          mPos[i * 3 + 1] = -0.25 + ((i * 7) % 10) * 0.07;
          mPos[i * 3 + 2] = Math.sin(a) * r;
        }
        const mGeo = new THREE.BufferGeometry();
        mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
        const sparkTex = global.TBAssets3D && global.TBAssets3D.getSoftSparkTexture
          ? global.TBAssets3D.getSoftSparkTexture()
          : null;
        this.dustMotes = new THREE.Points(
          mGeo,
          new THREE.PointsMaterial({
            color: 0xbae6fd,
            size: 0.045,
            map: sparkTex || null,
            transparent: true,
            opacity: 0.42,
            blending: THREE.AdditiveBlending,
            depthWrite: false
          })
        );
        this.scene.add(this.dustMotes);
      }

      if (interactive) {
        const dom = this.renderer.domElement;
        dom.style.cursor = 'grab';
        dom.addEventListener('pointerdown', (e) => {
          this.isDragging = true;
          this.lastX = e.clientX;
          this.lastY = e.clientY;
          dom.style.cursor = 'grabbing';
          dom.setPointerCapture(e.pointerId);
        });
        dom.addEventListener('pointermove', (e) => {
          if (!this.isDragging) return;
          this.dragRotY += (e.clientX - this.lastX) * 0.015;
          this.dragRotX = Math.max(-0.85, Math.min(0.85, this.dragRotX + (e.clientY - this.lastY) * 0.012));
          this.lastX = e.clientX;
          this.lastY = e.clientY;
        });
        dom.addEventListener('pointerup', (e) => {
          this.isDragging = false;
          dom.style.cursor = 'grab';
          try { dom.releasePointerCapture(e.pointerId); } catch {}
        });
      }

      this.ship = null;
      this.pilotPreview = null;
      this.viewMode = 'ship';
      this._tick();
    }

    setShip(type, colorHex, pilotCfg = null) {
      if (!this.scene) return;
      this.viewMode = 'ship';
      if (this.pilotPreview) { this.scene.remove(this.pilotPreview); this.pilotPreview = null; }
      if (this.ship) this.scene.remove(this.ship);
      this.ship = buildShipMesh(type, colorHex, 1.05, pilotCfg);
      this.scene.add(this.ship);
      if (this.camera) {
        this.camera.position.set(0, 0.45, 2.35);
        this.camera.lookAt(0, 0, 0);
      }
      if (this.accentLight) this.accentLight.color.set(colorHex || '#CCFF00');
    }

    setPilot(pilotCfg = {}) {
      if (!this.scene || !global.TBPilots) return;
      this.viewMode = 'pilot';
      if (this.ship) { this.scene.remove(this.ship); this.ship = null; }
      if (this.pilotPreview) this.scene.remove(this.pilotPreview);
      this.pilotPreview = global.TBPilots.buildPilotMesh(pilotCfg, { seated: false, scale: 0.72 });
      this.pilotPreview.position.y = -0.58;
      this.scene.add(this.pilotPreview);
      if (this.camera) {
        this.camera.position.set(0, 0.30, 2.45);
        this.camera.lookAt(0, 0.10, 0);
      }
      if (this.accentLight) this.accentLight.color.set(pilotCfg.color || '#CCFF00');
    }

    triggerPilotEmote(emote = 'dance') {
      if (this.pilotPreview && global.TBPilots) {
        global.TBPilots.triggerPilotEmote(this.pilotPreview, emote, 3.2);
      }
    }

    setPaused(paused) {
      const next = Boolean(paused);
      if (this.paused === next) return;
      this.paused = next;
      if (!this.paused && !this.stopped) {
        this._tick();
      }
    }

    dispose() {
      this.stopped = true;
      this.paused = true;
      if (this._studioEnv) {
        try { this._studioEnv.dispose(); } catch {}
        this._studioEnv = null;
      }
      if (this.scene) {
        this.scene.traverse((obj) => {
          if (obj.geometry && !(obj.geometry.userData && obj.geometry.userData.sharedCached)) {
            try { obj.geometry.dispose(); } catch {}
          }
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => { if (m && (!m.userData || !m.userData.sharedCached)) { try { m.dispose(); } catch {} } });
          }
        });
      }
      if (this.renderer) {
        if (global.TBAssets3D && global.TBAssets3D.releaseRenderer) global.TBAssets3D.releaseRenderer(this.renderer);
        else { try { this.renderer.dispose(); } catch {} }
        this.renderer = null;
      }
      this.scene = null;
      this.camera = null;
    }

    _tick() {
      if (this.stopped || this.paused) return;
      requestAnimationFrame(() => this._tick());
      const t = performance.now() * 0.001;
      if (this.ship) {
        if (!this.isDragging) this.dragRotY += 0.011;
        this.ship.rotation.y = this.dragRotY;
        this.ship.rotation.x = this.dragRotX + Math.sin(t * 1.4) * 0.08;
        this.ship.position.y = Math.sin(t * 2.1) * 0.04;
        animateShip(this.ship, t);
      }
      if (this.pilotPreview) {
        if (!this.isDragging) this.dragRotY += 0.008;
        this.pilotPreview.rotation.y = this.dragRotY;
        if (global.TBPilots) global.TBPilots.animatePilot(this.pilotPreview, t);
      }
      if (this.pedestalGroup) {
        this.pedestalGroup.rotation.y = -t * 0.35;
      }
      if (this.dustMotes) {
        this.dustMotes.rotation.y = t * 0.22;
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  global.TBShips = {
    AVATAR_MODELS,
    buildShipMesh,
    animateShip,
    StudioShipViewer
  };
})(typeof window !== 'undefined' ? window : globalThis);
