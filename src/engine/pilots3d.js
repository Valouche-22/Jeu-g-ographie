// ============================================================================
// TERRA BREAKER 3D v11.0 — Stylized PBR 3D Pilots & Accessories Forge
// 10 Expressive Playable 3D Characters (Humans, Alien, Standing Unicorn,
// Banana Royale, Cyber-Bot, Astro-Cat, Space T-Rex, Galactic Duck, Knight)
// + 22 Custom 3D Accessories (9 Hats, 6 Glasses/Face, 7 Backpacks/Wings/Capes)
// Works full-body in the Fortnite 3D Lobby, 360° Casier, Seated Inside ALL 5
// 3D Spacecrafts' Glass Cockpits, and Celebrating on the Victory Podium!
// ============================================================================
(function (global) {
  'use strict';

  const PILOT_SKINS = [
    { id: 'astronaut', name: 'Spationaute', icon: '👨‍🚀', desc: 'Combinaison orbitale blanche & visière or miroir' },
    { id: 'human', name: 'Explorateur', icon: '🧑‍✈️', desc: 'Pilote d’élite en blouson tactique & lunettes aviateur' },
    { id: 'alien', name: 'Zorg Alien', icon: '👽', desc: 'Extraterrestre émeraude à antennes bioluminescentes' },
    { id: 'unicorn', name: 'Licorne Debout', icon: '🦄', desc: 'Licorne cosmique debout, crinière arc-en-ciel & corne d’or' },
    { id: 'banana', name: 'Banane Royale', icon: '🍌', desc: 'Banane géante épluchée en collerette — 100% culte' },
    { id: 'robot', name: 'Cyber-Bot', icon: '🤖', desc: 'Droïde titane & chrome avec écran facial LED' },
    { id: 'cat', name: 'Chat Astro', icon: '🐱', desc: 'Félin galactique mignon avec oreilles & queue animée' },
    { id: 'dino', name: 'T-Rex Astro', icon: '🦖', desc: 'Dinosaure cosmonaute à crêtes dorsales & grand sourire' },
    { id: 'duck', name: 'Canard Galactique', icon: '🦆', desc: 'Canard intrépide à gros bec orange & ailes battantes' },
    { id: 'knight', name: 'Chevalier Solaire', icon: '🛡️', desc: 'Armure obsidienne & or avec visière lumineuse' }
  ];

  const PILOT_HATS = [
    { id: 'none', name: 'Aucun', icon: '✕' },
    { id: 'crown', name: 'Couronne', icon: '👑' },
    { id: 'tophat', name: 'Haut-de-forme', icon: '🎩' },
    { id: 'cap', name: 'Casquette', icon: '🧢' },
    { id: 'viking', name: 'Viking', icon: '⚔️' },
    { id: 'sombrero', name: 'Sombrero', icon: '🌮' },
    { id: 'halo', name: 'Auréole', icon: '😇' },
    { id: 'party', name: 'Fête', icon: '🎉' },
    { id: 'headphones', name: 'Casque RGB', icon: '🎧' }
  ];

  const PILOT_GLASSES = [
    { id: 'none', name: 'Aucunes', icon: '✕' },
    { id: 'shades', name: 'Solaires', icon: '🕶️' },
    { id: 'visor', name: 'Visière Cyber', icon: '🥽' },
    { id: 'monocle', name: 'Monocle Or', icon: '🧐' },
    { id: 'star', name: 'Étoiles', icon: '⭐' },
    { id: 'mustache', name: 'Moustache', icon: '🥸' }
  ];

  const PILOT_BACKS = [
    { id: 'none', name: 'Aucun', icon: '✕' },
    { id: 'jetpack', name: 'Jetpack', icon: '🚀' },
    { id: 'cape', name: 'Cape Héros', icon: '🦸' },
    { id: 'wings', name: 'Ailes Ange', icon: '👼' },
    { id: 'cyberwings', name: 'Ailes Néon', icon: '⚡' },
    { id: 'katana', name: 'Katanas', icon: '⚔️' },
    { id: 'guitar', name: 'Guitare', icon: '🎸' }
  ];

  function makeMat(hex, opts = {}) {
    const MatClass = opts.physical && THREE.MeshPhysicalMaterial
      ? THREE.MeshPhysicalMaterial
      : THREE.MeshStandardMaterial;
    return new MatClass({
      color: new THREE.Color(hex),
      roughness: opts.roughness != null ? opts.roughness : 0.42,
      metalness: opts.metalness != null ? opts.metalness : 0.14,
      emissive: opts.emissive != null ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity || 0,
      clearcoat: opts.clearcoat || 0,
      clearcoatRoughness: opts.clearcoatRoughness != null ? opts.clearcoatRoughness : 0.18,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  function addCuteEyes(parent, y, z, sep = 0.115, scale = 1.0, eyeHex = 0x0b1020) {
    const eyeMat = makeMat(eyeHex, { roughness: 0.08, metalness: 0.25, physical: true, clearcoat: 1.0 });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 14, 12), eyeMat);
      eye.position.set(s * sep, y, z);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.019 * scale, 8, 8), glintMat);
      glint.position.set(s * sep + 0.018 * scale, y + 0.02 * scale, z + 0.044 * scale);
      parent.add(eye, glint);
    }
  }

  function addHat(headGroup, hatId, teamHex, hatY, anim) {
    if (!hatId || hatId === 'none') return;
    const g = new THREE.Group();
    g.position.set(0, hatY, 0);

    const goldMat = makeMat(0xf5c84c, { metalness: 0.9, roughness: 0.18, emissive: 0x6b4808, emissiveIntensity: 0.18, physical: true, clearcoat: 0.8 });
    const teamMat = makeMat(teamHex, { metalness: 0.35, roughness: 0.3, emissive: teamHex, emissiveIntensity: 0.32 });
    const darkMat = makeMat(0x141a29, { metalness: 0.25, roughness: 0.55 });
    const rubyMat = makeMat(0xff3366, { emissive: 0xff2255, emissiveIntensity: 0.85, roughness: 0.15 });

    if (hatId === 'crown') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 16), goldMat);
      band.position.y = 0.06;
      g.add(band);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.17, 6), goldMat);
        spike.position.set(Math.cos(a) * 0.20, 0.18, Math.sin(a) * 0.20);
        g.add(spike);
        if (i % 2 === 0) {
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), rubyMat);
          gem.position.set(Math.cos(a) * 0.24, 0.07, Math.sin(a) * 0.24);
          g.add(gem);
        }
      }
    } else if (hatId === 'tophat') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.035, 22), darkMat);
      brim.position.y = 0.02;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.21, 0.36, 20), darkMat);
      body.position.y = 0.20;
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.218, 0.065, 20), goldMat);
      ribbon.position.y = 0.07;
      g.add(brim, body, ribbon);
    } else if (hatId === 'cap') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), teamMat);
      dome.position.y = -0.04;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.26), darkMat);
      visor.position.set(0, 0.01, 0.24);
      visor.rotation.x = 0.14;
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.03), goldMat);
      badge.position.set(0, 0.11, 0.25);
      g.add(dome, visor, badge);
    } else if (hatId === 'viking') {
      const steel = makeMat(0x7c8aa6, { metalness: 0.85, roughness: 0.26 });
      const hornMat = makeMat(0xf4ecd8, { roughness: 0.45, metalness: 0.05 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.54), steel);
      dome.position.y = -0.04;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.032, 10, 22), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.0;
      g.add(dome, rim);
      for (const s of [-1, 1]) {
        const h1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.28, 10), hornMat);
        h1.position.set(s * 0.30, 0.13, 0);
        h1.rotation.z = -s * 0.85;
        const h2 = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.18, 8), hornMat);
        h2.position.set(s * 0.41, 0.24, 0);
        h2.rotation.z = -s * 0.22;
        g.add(h1, h2);
      }
    } else if (hatId === 'sombrero') {
      const straw = makeMat(0xeab852, { roughness: 0.62, metalness: 0.05 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.045, 24), straw);
      brim.position.y = 0.02;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.028, 8, 24), teamMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.04;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.30, 16), straw);
      cone.position.y = 0.17;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.23, 0.06, 16), rubyMat);
      band.position.y = 0.07;
      g.add(brim, trim, cone, band);
    } else if (hatId === 'halo') {
      const haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.032, 12, 32),
        makeMat(0xffe066, { emissive: 0xffcc22, emissiveIntensity: 1.15, metalness: 0.8, roughness: 0.15 })
      );
      haloRing.rotation.x = Math.PI / 2;
      haloRing.position.y = 0.22;
      g.add(haloRing);
      anim.floaters.push({ obj: haloRing, baseY: 0.22, amp: 0.035, speed: 3.2 });
    } else if (hatId === 'party') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.40, 14), teamMat);
      cone.position.y = 0.20;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), goldMat);
      pom.position.y = 0.41;
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 18), goldMat);
      stripe.rotation.x = Math.PI / 2;
      stripe.position.y = 0.14;
      g.add(cone, pom, stripe);
    } else if (hatId === 'headphones') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.032, 10, 24, Math.PI), darkMat);
      arch.position.y = -0.14;
      g.add(arch);
      const glowRingMat = makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.2, roughness: 0.2 });
      for (const s of [-1, 1]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.075, 16), darkMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(s * 0.30, -0.17, 0);
        const led = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 8, 18), glowRingMat);
        led.rotation.y = Math.PI / 2;
        led.position.set(s * 0.34, -0.17, 0);
        g.add(cup, led);
      }
    }

    headGroup.add(g);
  }

  function addGlasses(headGroup, glassesId, teamHex, eyeY, faceZ) {
    if (!glassesId || glassesId === 'none') return;
    const g = new THREE.Group();
    g.position.set(0, eyeY, faceZ);

    const blackGloss = makeMat(0x090d18, { roughness: 0.08, metalness: 0.7, physical: true, clearcoat: 1.0 });
    const goldMat = makeMat(0xf5c84c, { metalness: 0.92, roughness: 0.16 });
    const cyberMat = makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.15, roughness: 0.1, metalness: 0.4 });

    if (glassesId === 'shades') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.035, 0.035), blackGloss);
      frame.position.set(0, 0.03, 0.015);
      for (const s of [-1, 1]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.095, 0.03), blackGloss);
        lens.position.set(s * 0.105, 0, 0.02);
        const sheen = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.034), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        sheen.position.set(s * 0.105 - 0.03, 0.01, 0.022);
        sheen.rotation.z = 0.4;
        g.add(lens, sheen);
      }
      g.add(frame);
    } else if (glassesId === 'visor') {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.285, 0.11, 22, 1, true, -Math.PI * 0.36, Math.PI * 0.72), cyberMat);
      band.position.set(0, 0, -faceZ + 0.02);
      g.add(band);
    } else if (glassesId === 'monocle') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.014, 10, 22), goldMat);
      ring.position.set(0.115, 0, 0.025);
      const glass = new THREE.Mesh(
        new THREE.CircleGeometry(0.066, 18),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, side: THREE.DoubleSide })
      );
      glass.position.set(0.115, 0, 0.024);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), goldMat);
      chain.position.set(0.185, -0.09, 0.01);
      chain.rotation.z = 0.22;
      g.add(ring, glass, chain);
    } else if (glassesId === 'star') {
      for (const s of [-1, 1]) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.088, 0), goldMat);
        star.scale.set(1.05, 1.05, 0.28);
        star.position.set(s * 0.115, 0, 0.022);
        star.rotation.z = Math.PI / 4;
        g.add(star);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.02, 0.02), goldMat);
      bridge.position.set(0, 0.01, 0.022);
      g.add(bridge);
    } else if (glassesId === 'mustache') {
      const hairMat = makeMat(0x2a1b12, { roughness: 0.72, metalness: 0.05 });
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.19, 10), hairMat);
        wing.position.set(s * 0.088, -0.09, 0.03);
        wing.rotation.z = -s * 1.32;
        wing.rotation.y = s * 0.22;
        g.add(wing);
      }
    }

    headGroup.add(g);
  }

  function addBackAccessory(torsoGroup, backId, teamHex, anim) {
    if (!backId || backId === 'none') return;
    const g = new THREE.Group();
    g.position.set(0, 0.04, -0.25);

    const metalMat = makeMat(0x9aa8c2, { metalness: 0.85, roughness: 0.24 });
    const darkMat = makeMat(0x182034, { metalness: 0.55, roughness: 0.35 });
    const teamMat = makeMat(teamHex, { metalness: 0.35, roughness: 0.30, emissive: teamHex, emissiveIntensity: 0.35, doubleSide: true });
    const goldMat = makeMat(0xf5c84c, { metalness: 0.90, roughness: 0.18 });
    const whiteMat = makeMat(0xf8fafc, { roughness: 0.32, metalness: 0.08, emissive: 0xdbeafe, emissiveIntensity: 0.18 });

    if (backId === 'jetpack') {
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), darkMat);
      g.add(pack);
      const flameMat = makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.4, roughness: 0.1 });
      for (const s of [-1, 1]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.40, 14), metalMat);
        tank.position.set(s * 0.13, 0.02, -0.04);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), goldMat);
        cap.position.set(s * 0.13, 0.22, -0.04);
        const flame = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 10), flameMat);
        flame.rotation.x = Math.PI;
        flame.position.set(s * 0.13, -0.27, -0.04);
        g.add(tank, cap, flame);
        anim.pulseY.push({ obj: flame, base: 1.0, amp: 0.32, speed: 24, phase: s });
      }
    } else if (backId === 'cape') {
      const capePivot = new THREE.Group();
      capePivot.position.set(0, 0.20, 0.03);
      const capeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.88, 2, 4), teamMat);
      capeMesh.position.set(0, -0.44, -0.04);
      capeMesh.rotation.x = 0.16;
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.06), goldMat);
      capePivot.add(capeMesh, clasp);
      g.add(capePivot);
      anim.swayX.push({ obj: capePivot, base: 0.12, amp: 0.10, speed: 3.4 });
    } else if (backId === 'wings' || backId === 'cyberwings') {
      const isCyber = backId === 'cyberwings';
      const wMat = isCyber
        ? makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.1, roughness: 0.15, doubleSide: true })
        : whiteMat;
      for (const s of [-1, 1]) {
        const wPivot = new THREE.Group();
        wPivot.position.set(s * 0.10, 0.10, -0.02);
        for (let f = 0; f < 3; f++) {
          const feather = new THREE.Mesh(
            new THREE.BoxGeometry(0.46 - f * 0.08, 0.13 - f * 0.015, 0.032),
            f === 0 && !isCyber ? goldMat : wMat
          );
          feather.position.set(s * (0.26 - f * 0.04), 0.14 - f * 0.13, -0.04);
          feather.rotation.z = s * (0.34 - f * 0.24);
          wPivot.add(feather);
        }
        g.add(wPivot);
        anim.wings.push({ obj: wPivot, side: s, speed: isCyber ? 5.2 : 3.6 });
      }
    } else if (backId === 'katana') {
      const bladeMat = makeMat(0xe2e8f0, { metalness: 0.94, roughness: 0.14 });
      for (const s of [-1, 1]) {
        const sword = new THREE.Group();
        const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.88, 0.035), darkMat);
        const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.22, 8), teamMat);
        hilt.position.y = 0.54;
        const guard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.06), goldMat);
        guard.position.y = 0.43;
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4), bladeMat);
        tip.rotation.x = Math.PI;
        tip.position.y = -0.47;
        sword.add(scabbard, hilt, guard, tip);
        sword.position.set(0, 0.06, -0.03);
        sword.rotation.z = s * 0.56;
        g.add(sword);
      }
    } else if (backId === 'guitar') {
      const gtr = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.36, 0.07), teamMat);
      body.position.y = -0.18;
      const bodyCut = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), teamMat);
      bodyCut.scale.set(1.0, 0.9, 0.26);
      bodyCut.position.y = -0.26;
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.56, 0.04), darkMat);
      neck.position.y = 0.24;
      const headstock = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.045), goldMat);
      headstock.position.y = 0.56;
      gtr.add(body, bodyCut, neck, headstock);
      gtr.position.set(0.04, 0.08, -0.04);
      gtr.rotation.z = -0.52;
      g.add(gtr);
    }

    torsoGroup.add(g);
  }

  /**
   * Build a full sculpted 3D Pilot character with accessories!
   * @param {object} config { pilot, hat, glasses, back, color }
   * @param {object} opts { seated: false, scale: 1.0 }
   */
  function buildPilotMesh(config = {}, opts = {}) {
    const skinId = config.pilot || 'astronaut';
    const hatId = config.hat || 'none';
    const glassesId = config.glasses || 'none';
    const backId = config.back || 'none';
    const teamHex = config.color || '#38BDF8';
    const seated = Boolean(opts.seated);
    const targetScale = opts.scale != null ? opts.scale : 1.0;

    const root = new THREE.Group();
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    const anim = {
      bodyRig,
      head: null,
      leftArm: null,
      rightArm: null,
      leftLeg: null,
      rightLeg: null,
      floaters: [],
      pulseY: [],
      swayX: [],
      wings: [],
      spinY: [],
      wags: [],
      seated,
      emote: 'idle',
      emoteUntil: 0
    };

    const teamMat = makeMat(teamHex, { metalness: 0.35, roughness: 0.32, emissive: teamHex, emissiveIntensity: 0.26 });
    const whiteSuit = makeMat(0xeef4ff, { roughness: 0.28, metalness: 0.22, physical: true, clearcoat: 0.45 });
    const darkArmor = makeMat(0x151e34, { roughness: 0.34, metalness: 0.62 });
    const goldMat = makeMat(0xf5c84c, { metalness: 0.90, roughness: 0.18, physical: true, clearcoat: 0.75 });

    // Palette & material presets per skin
    let suitMat = whiteSuit;
    let limbMat = darkArmor;
    let bootMat = darkArmor;
    if (skinId === 'human') {
      suitMat = makeMat(0x1f355e, { roughness: 0.52, metalness: 0.15 });
      limbMat = makeMat(0x283f6b, { roughness: 0.52 });
      bootMat = makeMat(0x1b1f2b, { roughness: 0.6 });
    } else if (skinId === 'alien') {
      suitMat = makeMat(0x1b2744, { roughness: 0.36, metalness: 0.45 });
      limbMat = makeMat(0x4ade80, { roughness: 0.38, metalness: 0.08 });
      bootMat = makeMat(0x1e293b, { roughness: 0.4, metalness: 0.5 });
    } else if (skinId === 'unicorn') {
      suitMat = makeMat(0xfef7ff, { roughness: 0.38, metalness: 0.06, physical: true, clearcoat: 0.3 });
      limbMat = makeMat(0xfdf2ff, { roughness: 0.40 });
      bootMat = makeMat(0xf472b6, { roughness: 0.32, metalness: 0.25 });
    } else if (skinId === 'banana') {
      suitMat = makeMat(0xfacc15, { roughness: 0.34, metalness: 0.08, physical: true, clearcoat: 0.35 });
      limbMat = makeMat(0xfde047, { roughness: 0.4 });
      bootMat = makeMat(0x713f12, { roughness: 0.6 });
    } else if (skinId === 'robot') {
      suitMat = makeMat(0x94a3b8, { roughness: 0.22, metalness: 0.88, physical: true, clearcoat: 0.6 });
      limbMat = makeMat(0x475569, { roughness: 0.28, metalness: 0.85 });
      bootMat = makeMat(0x1e293b, { roughness: 0.25, metalness: 0.85 });
    } else if (skinId === 'cat') {
      suitMat = makeMat(0xf59e0b, { roughness: 0.55, metalness: 0.05 });
      limbMat = makeMat(0xfbbf24, { roughness: 0.55 });
      bootMat = makeMat(0xfffbeb, { roughness: 0.5 });
    } else if (skinId === 'dino') {
      suitMat = makeMat(0x22c55e, { roughness: 0.52, metalness: 0.06 });
      limbMat = makeMat(0x16a34a, { roughness: 0.52 });
      bootMat = makeMat(0x14532d, { roughness: 0.55 });
    } else if (skinId === 'duck') {
      suitMat = makeMat(0xfde047, { roughness: 0.48, metalness: 0.05 });
      limbMat = makeMat(0xfef08a, { roughness: 0.48 });
      bootMat = makeMat(0xf97316, { roughness: 0.42 });
    } else if (skinId === 'knight') {
      suitMat = makeMat(0x1e2638, { roughness: 0.24, metalness: 0.90, physical: true, clearcoat: 0.65 });
      limbMat = makeMat(0x334155, { roughness: 0.26, metalness: 0.88 });
      bootMat = goldMat;
    }

    // ---- TORSO ----
    const torso = new THREE.Group();
    torso.position.y = seated ? 0.42 : 0.92;
    bodyRig.add(torso);

    if (skinId === 'banana') {
      // Iconic full tall curved banana body!
      const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.92, 16), suitMat);
      bBody.position.y = 0.16;
      const bTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.30, 16), suitMat);
      bTop.position.y = 0.77;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.055, 0.12, 8), makeMat(0x5c3a14, { roughness: 0.8 }));
      stem.position.y = 0.94;
      const bBot = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 12), suitMat);
      bBot.position.y = -0.30;
      // Peeled collar petals around waist
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const peel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.04), makeMat(0xfef9c3, { roughness: 0.5 }));
        peel.position.set(Math.cos(a) * 0.26, -0.14, Math.sin(a) * 0.26);
        peel.lookAt(0, -0.14, 0);
        peel.rotateX(-0.55);
        torso.add(peel);
      }
      torso.add(bBody, bTop, stem, bBot);
    } else {
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.58, 16), suitMat);
      chest.scale.set(1.06, 1, 0.82);
      torso.add(chest);

      // Stylized chest emblem / belt in team color
      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.08, 16), darkArmor);
      belt.scale.set(1.06, 1, 0.84);
      belt.position.y = -0.22;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.05), teamMat);
      buckle.position.set(0, -0.22, 0.20);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), teamMat);
      badge.scale.set(1.1, 1.1, 0.35);
      badge.position.set(0, 0.09, 0.21);
      torso.add(belt, buckle, badge);

      // Cute belly patches for animals
      if (skinId === 'cat' || skinId === 'dino') {
        const belly = new THREE.Mesh(
          new THREE.SphereGeometry(0.17, 14, 12),
          makeMat(skinId === 'cat' ? 0xfff7ed : 0xbef264, { roughness: 0.55 })
        );
        belly.scale.set(0.95, 1.3, 0.45);
        belly.position.set(0, -0.02, 0.16);
        torso.add(belly);
      }
      if (skinId === 'knight') {
        for (const s of [-1, 1]) {
          const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), goldMat);
          pauldron.position.set(s * 0.31, 0.20, 0);
          torso.add(pauldron);
        }
      }
      // Animated tail for Unicorn, Cat, Dino!
      if (skinId === 'cat' || skinId === 'unicorn' || skinId === 'dino') {
        const tailPivot = new THREE.Group();
        tailPivot.position.set(0, -0.22, -0.20);
        const tailCol = skinId === 'unicorn' ? 0xf472b6 : skinId === 'cat' ? 0xf59e0b : 0x16a34a;
        const tail = new THREE.Mesh(
          new THREE.ConeGeometry(skinId === 'dino' ? 0.11 : 0.055, skinId === 'dino' ? 0.52 : 0.42, 10),
          makeMat(tailCol, { roughness: 0.48 })
        );
        tail.position.set(0, 0.04, -0.20);
        tail.rotation.x = -Math.PI * 0.36;
        tailPivot.add(tail);
        torso.add(tailPivot);
        anim.wags.push({ obj: tailPivot, speed: 4.5, amp: 0.26 });
      }
    }

    // ---- ARMS ----
    const armY = skinId === 'banana' ? 0.12 : 0.20;
    const armX = skinId === 'banana' ? 0.30 : 0.33;
    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * armX, armY, 0);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.42, 12), limbMat);
      upper.position.y = -0.19;
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), skinId === 'duck' ? bootMat : teamMat);
      glove.position.y = -0.41;
      pivot.add(upper, glove);
      if (seated) {
        pivot.rotation.x = -0.95;
        pivot.rotation.z = side * -0.18;
      } else {
        pivot.rotation.z = side * 0.16;
      }
      torso.add(pivot);
      return pivot;
    };
    anim.leftArm = makeArm(-1);
    anim.rightArm = makeArm(1);

    // ---- LEGS (tucked cleanly when seated in cockpit, full standing in Lobby/Hangar/Podium!) ----
    if (!seated) {
      const makeLeg = (side) => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.135, 0.58, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.44, 12), limbMat);
        leg.position.y = -0.22;
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.24), bootMat);
        boot.position.set(0, -0.48, 0.04);
        pivot.add(leg, boot);
        bodyRig.add(pivot);
        return pivot;
      };
      anim.leftLeg = makeLeg(-1);
      anim.rightLeg = makeLeg(1);
    }

    // ---- HEAD ----
    const head = new THREE.Group();
    head.position.y = skinId === 'banana' ? 0.46 : 0.56;
    torso.add(head);
    anim.head = head;

    let hatY = 0.27;
    let eyeY = 0.03;
    let faceZ = 0.26;

    if (skinId === 'astronaut') {
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 18), whiteSuit);
      const visor = new THREE.Mesh(
        new THREE.SphereGeometry(0.255, 20, 16, -Math.PI * 0.38, Math.PI * 0.76, Math.PI * 0.22, Math.PI * 0.52),
        makeMat(0xf5b82e, { metalness: 0.96, roughness: 0.08, emissive: 0x5c3d04, emissiveIntensity: 0.22, physical: true, clearcoat: 1.0 })
      );
      visor.rotation.y = Math.PI / 2;
      visor.position.z = 0.065;
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 10, 20), teamMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = -0.23;
      head.add(helmet, visor, collar);
      hatY = 0.28; faceZ = 0.295;
    } else if (skinId === 'human') {
      const skinMat = makeMat(0xf1c29b, { roughness: 0.52 });
      const hairMat = makeMat(0x2a1c14, { roughness: 0.68 });
      const face = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 16), skinMat);
      const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.275, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
      hairTop.position.set(0, 0.02, -0.02);
      const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.16), hairMat);
      quiff.position.set(0, 0.24, 0.11);
      quiff.rotation.x = -0.28;
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 8, 16, Math.PI), makeMat(0x7c2d12, { roughness: 0.6 }));
      smile.rotation.z = Math.PI;
      smile.position.set(0, -0.07, 0.24);
      head.add(face, hairTop, quiff, smile);
      addCuteEyes(head, 0.03, 0.23, 0.095, 0.92);
      hatY = 0.28; faceZ = 0.265;
    } else if (skinId === 'alien') {
      const alienMat = makeMat(0x4ade80, { roughness: 0.34, metalness: 0.1, physical: true, clearcoat: 0.35 });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.275, 20, 16), alienMat);
      skull.scale.set(1.10, 1.05, 0.95);
      head.add(skull);
      // Giant glossy alien eyes
      const aEyeMat = makeMat(0x050814, { roughness: 0.05, metalness: 0.6, physical: true, clearcoat: 1.0 });
      for (const s of [-1, 1]) {
        const ae = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), aEyeMat);
        ae.scale.set(0.85, 1.25, 0.55);
        ae.position.set(s * 0.125, 0.02, 0.22);
        ae.rotation.z = -s * 0.26;
        head.add(ae);
      }
      // 2 Glowing bobbing antennas
      const orbMat = makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.3 });
      for (const s of [-1, 1]) {
        const antPivot = new THREE.Group();
        antPivot.position.set(s * 0.13, 0.25, 0);
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 8), alienMat);
        stalk.position.y = 0.11;
        stalk.rotation.z = -s * 0.28;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), orbMat);
        orb.position.set(s * 0.06, 0.22, 0);
        antPivot.add(stalk, orb);
        head.add(antPivot);
        anim.wags.push({ obj: antPivot, speed: 4.8, amp: 0.14 });
      }
      hatY = 0.29; faceZ = 0.27;
    } else if (skinId === 'unicorn') {
      const uniWhite = makeMat(0xffffff, { roughness: 0.35, physical: true, clearcoat: 0.3 });
      const pinkMat = makeMat(0xf472b6, { roughness: 0.42 });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.255, 20, 16), uniWhite);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.24, 14), pinkMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.23);
      // Iconic spiraling golden unicorn horn!
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.34, 12), goldMat);
      horn.position.set(0, 0.26, 0.15);
      horn.rotation.x = 0.48;
      // Cute pointed ears
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.18, 8), uniWhite);
        ear.position.set(s * 0.17, 0.22, -0.02);
        ear.rotation.z = -s * 0.38;
        head.add(ear);
      }
      // Rainbow pastel mane tufts down the back of the head!
      const rainbow = [0xf43f5e, 0xf59e0b, 0x38bdf8, 0xa855f7];
      rainbow.forEach((hex, idx) => {
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), makeMat(hex, { roughness: 0.4, emissive: hex, emissiveIntensity: 0.2 }));
        tuft.position.set(0, 0.20 - idx * 0.10, -0.22 - idx * 0.01);
        head.add(tuft);
      });
      head.add(skull, snout, horn);
      addCuteEyes(head, 0.05, 0.21, 0.115, 0.95);
      hatY = 0.28; faceZ = 0.28;
    } else if (skinId === 'banana') {
      // Face painted directly on upper banana torso!
      addCuteEyes(head, 0.04, 0.22, 0.095, 1.05);
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI), makeMat(0x5c3a14, { roughness: 0.6 }));
      smile.rotation.z = Math.PI;
      smile.position.set(0, -0.06, 0.24);
      head.add(smile);
      hatY = 0.44; faceZ = 0.255;
    } else if (skinId === 'robot') {
      const botMetal = makeMat(0x94a3b8, { metalness: 0.9, roughness: 0.2, physical: true, clearcoat: 0.7 });
      const boxHead = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.40), botMetal);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.04), makeMat(0x071224, { roughness: 0.1 }));
      screen.position.set(0, 0.01, 0.195);
      const ledMat = makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.5 });
      for (const s of [-1, 1]) {
        const ledEye = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, 0.03), ledMat);
        ledEye.position.set(s * 0.095, 0.03, 0.21);
        head.add(ledEye);
      }
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 8), goldMat);
      dish.position.y = 0.27;
      const radarTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), ledMat);
      radarTop.position.y = 0.36;
      head.add(boxHead, screen, dish, radarTop);
      anim.spinY.push({ obj: radarTop, speed: 3.5 });
      hatY = 0.21; faceZ = 0.22;
    } else if (skinId === 'cat') {
      const furMat = makeMat(0xf59e0b, { roughness: 0.55 });
      const innerEar = makeMat(0xfda4af, { roughness: 0.5 });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 16), furMat);
      skull.scale.set(1.08, 0.95, 0.96);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.045, 3), innerEar);
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, -0.02, 0.26);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.20, 4), furMat);
        ear.position.set(s * 0.17, 0.24, 0);
        ear.rotation.z = -s * 0.28;
        const whisk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.012), whiteSuit);
        whisk.position.set(s * 0.18, -0.04, 0.22);
        whisk.rotation.z = -s * 0.14;
        head.add(ear, whisk);
      }
      head.add(skull, nose);
      addCuteEyes(head, 0.05, 0.22, 0.11, 1.0);
      hatY = 0.26; faceZ = 0.265;
    } else if (skinId === 'dino') {
      const dGreen = makeMat(0x22c55e, { roughness: 0.5 });
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.30, 0.34), dGreen);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.22, 0.28), dGreen);
      jaw.position.set(0, -0.03, 0.24);
      // Cute smiling white fangs
      for (const s of [-1, 1]) {
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 6), whiteSuit);
        fang.rotation.x = Math.PI;
        fang.position.set(s * 0.095, -0.14, 0.33);
        head.add(fang);
      }
      // Yellow dorsal spikes
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.12, 6), goldMat);
        sp.position.set(0, 0.18 - i * 0.10, -0.16 - i * 0.04);
        sp.rotation.x = -0.6;
        head.add(sp);
      }
      head.add(skull, jaw);
      addCuteEyes(head, 0.08, 0.19, 0.135, 1.0);
      hatY = 0.17; faceZ = 0.28;
    } else if (skinId === 'duck') {
      const duckY = makeMat(0xfde047, { roughness: 0.45 });
      const beakMat = makeMat(0xf97316, { roughness: 0.38 });
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.265, 20, 16), duckY);
      const beak = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.085, 0.24), beakMat);
      beak.position.set(0, -0.05, 0.27);
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 8), duckY);
      tuft.position.set(0, 0.29, 0.02);
      tuft.rotation.x = -0.25;
      head.add(skull, beak, tuft);
      addCuteEyes(head, 0.06, 0.22, 0.115, 1.0);
      hatY = 0.27; faceZ = 0.27;
    } else if (skinId === 'knight') {
      const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.42, 14), suitMat);
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.07, 0.06),
        makeMat(teamHex, { emissive: teamHex, emissiveIntensity: 1.45 })
      );
      slit.position.set(0, 0.02, 0.25);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.36), teamMat);
      crest.position.set(0, 0.26, -0.02);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.06), goldMat);
      goldTrim.position.set(0, 0, 0.26);
      head.add(helm, slit, crest, goldTrim);
      hatY = 0.23; faceZ = 0.28;
    }

    // Mount all 3D custom accessories!
    addHat(head, hatId, teamHex, hatY, anim);
    addGlasses(head, glassesId, teamHex, eyeY, faceZ);
    if (!seated) addBackAccessory(torso, backId, teamHex, anim);

    root.scale.setScalar(targetScale);
    root.traverse((obj) => {
      if (obj.isMesh && obj.material && !obj.material.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    root.userData.pilotAnim = anim;
    return root;
  }

  function triggerPilotEmote(pilotGroup, emote = 'dance', durationSec = 3.2) {
    const anim = pilotGroup && pilotGroup.userData && pilotGroup.userData.pilotAnim;
    if (!anim) return;
    anim.emote = emote;
    anim.emoteUntil = performance.now() * 0.001 + durationSec;
  }

  function animatePilot(pilotGroup, timeSec, phaseOffset = 0) {
    const anim = pilotGroup && pilotGroup.userData && pilotGroup.userData.pilotAnim;
    if (!anim) return;
    const t = timeSec + phaseOffset;

    if (anim.emote !== 'idle' && performance.now() * 0.001 > anim.emoteUntil) {
      anim.emote = 'idle';
    }

    if (anim.seated) {
      // Lively seated pilot inside cockpit glass!
      if (anim.head) {
        anim.head.rotation.y = Math.sin(t * 2.1) * 0.22;
        anim.head.rotation.x = Math.sin(t * 3.4) * 0.08;
      }
      if (anim.bodyRig) anim.bodyRig.position.y = Math.sin(t * 4.5) * 0.015;
    } else if (anim.emote === 'dance') {
      // HILARIOUS FORTNITE VICTORY DANCE!
      anim.bodyRig.position.y = Math.abs(Math.sin(t * 7.5)) * 0.18;
      anim.bodyRig.rotation.y = Math.sin(t * 3.75) * 0.38;
      if (anim.head) {
        anim.head.rotation.z = Math.sin(t * 7.5) * 0.16;
        anim.head.rotation.y = Math.cos(t * 3.75) * 0.22;
      }
      if (anim.leftArm) {
        anim.leftArm.rotation.z = -2.35 + Math.sin(t * 7.5) * 0.55;
        anim.leftArm.rotation.x = Math.cos(t * 7.5) * 0.45;
      }
      if (anim.rightArm) {
        anim.rightArm.rotation.z = 2.35 + Math.sin(t * 7.5) * 0.55;
        anim.rightArm.rotation.x = -Math.cos(t * 7.5) * 0.45;
      }
      if (anim.leftLeg) anim.leftLeg.rotation.x = Math.sin(t * 7.5) * 0.42;
      if (anim.rightLeg) anim.rightLeg.rotation.x = -Math.sin(t * 7.5) * 0.42;
    } else if (anim.emote === 'wave') {
      anim.bodyRig.position.y = Math.sin(t * 3.2) * 0.03;
      anim.bodyRig.rotation.y = Math.sin(t * 2.0) * 0.08;
      if (anim.head) {
        anim.head.rotation.z = 0.10;
        anim.head.rotation.y = Math.sin(t * 2.4) * 0.12;
      }
      if (anim.rightArm) {
        anim.rightArm.rotation.z = 2.55 + Math.sin(t * 12.0) * 0.32;
        anim.rightArm.rotation.x = 0;
      }
      if (anim.leftArm) { anim.leftArm.rotation.z = -0.22; anim.leftArm.rotation.x = 0; }
      if (anim.leftLeg) anim.leftLeg.rotation.x = 0;
      if (anim.rightLeg) anim.rightLeg.rotation.x = 0;
    } else if (anim.emote === 'flip') {
      // HILARIOUS 360° BACKFLIP JUMP!
      const cyc = (t * 1.45) % 1;
      const jump = Math.sin(cyc * Math.PI);
      anim.bodyRig.position.y = jump * 0.72;
      anim.bodyRig.rotation.x = -cyc * Math.PI * 2;
      anim.bodyRig.rotation.y = 0;
      if (anim.leftArm) { anim.leftArm.rotation.z = -2.1; anim.leftArm.rotation.x = 0.5; }
      if (anim.rightArm) { anim.rightArm.rotation.z = 2.1; anim.rightArm.rotation.x = 0.5; }
      if (anim.leftLeg) anim.leftLeg.rotation.x = -0.6 * jump;
      if (anim.rightLeg) anim.rightLeg.rotation.x = -0.6 * jump;
    } else if (anim.emote === 'cheer') {
      anim.bodyRig.rotation.x = 0;
      anim.bodyRig.position.y = Math.abs(Math.sin(t * 6.0)) * 0.24;
      anim.bodyRig.rotation.y = Math.sin(t * 6.0) * 0.14;
      if (anim.head) { anim.head.rotation.z = 0; anim.head.rotation.x = -0.14; }
      if (anim.leftArm) { anim.leftArm.rotation.z = -2.65; anim.leftArm.rotation.x = 0; }
      if (anim.rightArm) { anim.rightArm.rotation.z = 2.65; anim.rightArm.rotation.x = 0; }
      if (anim.leftLeg) anim.leftLeg.rotation.x = -Math.abs(Math.sin(t * 6.0)) * 0.22;
      if (anim.rightLeg) anim.rightLeg.rotation.x = -Math.abs(Math.sin(t * 6.0)) * 0.22;
    } else {
      // Relaxed confident Fortnite lobby idle!
      anim.bodyRig.rotation.x = 0;
      anim.bodyRig.position.y = Math.sin(t * 2.4) * 0.028;
      anim.bodyRig.rotation.y = Math.sin(t * 0.9) * 0.09;
      if (anim.head) {
        anim.head.rotation.y = Math.sin(t * 1.3) * 0.16;
        anim.head.rotation.z = Math.sin(t * 0.8) * 0.045;
        anim.head.rotation.x = Math.sin(t * 2.4) * 0.03;
      }
      if (anim.leftArm) {
        anim.leftArm.rotation.z = -0.18 + Math.sin(t * 2.4) * 0.06;
        anim.leftArm.rotation.x = Math.sin(t * 1.4) * 0.08;
      }
      if (anim.rightArm) {
        anim.rightArm.rotation.z = 0.18 - Math.sin(t * 2.4) * 0.06;
        anim.rightArm.rotation.x = -Math.sin(t * 1.4) * 0.08;
      }
      if (anim.leftLeg) anim.leftLeg.rotation.x = 0;
      if (anim.rightLeg) anim.rightLeg.rotation.x = 0;
    }

    for (const fl of anim.floaters) fl.obj.position.y = fl.baseY + Math.sin(t * fl.speed) * fl.amp;
    for (const py of anim.pulseY) py.obj.scale.y = py.base + Math.sin(t * py.speed + py.phase) * py.amp;
    for (const sx of anim.swayX) sx.obj.rotation.x = sx.base + Math.sin(t * sx.speed) * sx.amp;
    for (const w of anim.wings) w.obj.rotation.y = -w.side * (0.28 + Math.sin(t * w.speed) * 0.24);
    for (const sp of anim.spinY) sp.obj.rotation.y = t * sp.speed;
    for (const wg of anim.wags) wg.obj.rotation.y = Math.sin(t * wg.speed) * wg.amp;
  }

  global.TBPilots = {
    PILOT_SKINS,
    PILOT_HATS,
    PILOT_GLASSES,
    PILOT_BACKS,
    buildPilotMesh,
    animatePilot,
    triggerPilotEmote
  };
})(typeof window !== 'undefined' ? window : globalThis);
