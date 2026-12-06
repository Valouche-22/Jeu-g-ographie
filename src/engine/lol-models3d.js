// ============================================================================
// TERRA BREAKER 3D v17.0 — LEAGUE OF LEGENDS AAA 3D ART & MODEL FACTORY
// Painterly 512x512 Summoner's Rift PBR Canvas Textures (Grass, Carved Stone
// Lanes, Flowing River Water, Hextech Base Plazas) + High-Detail Sculpted 3D
// Champions (ZIGGS, Yasuo, Lux, Jinx, Ahri, Garen, Zed), Flapping Dragon,
// 3-Headed Baron Nashor, Blue/Red Jungle Buffs, Gothic Turrets, Crystal Nexus,
// Inhibitors, Hooded/Armored/Cannon Minions & Swaying Bushes!
// ============================================================================
(function (global) {
  'use strict';

  function makeCanvasTex(size, drawFn, repeatX = 1, repeatY = 1) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    try {
      const cv = document.createElement('canvas');
      cv.width = size;
      cv.height = size;
      const ctx = cv.getContext('2d');
      if (!ctx) return null;
      drawFn(ctx, size);
      const tex = new THREE.CanvasTexture(cv);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      return tex;
    } catch {
      return null;
    }
  }

  function createRiftTextures() {
    // 1) Painterly Summoner's Rift Emerald Meadow Grass
    const grassTex = makeCanvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#245238';
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 65; i++) {
        const x = Math.random() * S, y = Math.random() * S, r = 24 + Math.random() * 64;
        const g = ctx.createRadialGradient(x, y, 2, x, y, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(68, 138, 86, 0.30)' : 'rgba(18, 48, 32, 0.32)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * S, y = Math.random() * S;
        ctx.strokeStyle = i % 3 === 0 ? 'rgba(116, 194, 114, 0.32)' : 'rgba(20, 62, 38, 0.42)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 6, y - 5 - Math.random() * 6); ctx.stroke();
      }
    }, 10, 10);

    // 2) Hand-Carved Summoner's Rift Cobblestone Lane with Gold Rune Trim
    const laneTex = makeCanvasTex(512, (ctx, S) => {
      ctx.fillStyle = '#4c545e';
      ctx.fillRect(0, 0, S, S);
      const rows = 8, cols = 4;
      const rh = S / rows, cw = S / cols;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + off, y = r * rh;
          const shade = 74 + Math.floor(Math.random() * 24);
          ctx.fillStyle = `rgb(${shade + 8}, ${shade + 12}, ${shade + 18})`;
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(22, 28, 36, 0.65)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 3, y + 3, cw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(218, 226, 236, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(x + 5, y + rh - 5); ctx.lineTo(x + 5, y + 5); ctx.lineTo(x + cw - 5, y + 5); ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(200, 155, 60, 0.45)';
      ctx.fillRect(0, 0, 14, S);
      ctx.fillRect(S - 14, 0, 14, S);
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = 'rgba(42, 102, 58, 0.28)';
        ctx.beginPath(); ctx.arc(Math.random() * S, Math.random() * S, 4 + Math.random() * 10, 0, Math.PI * 2); ctx.fill();
      }
    }, 1, 14);

    // 3) Shimmering Animated River Water with Caustics
    const waterTex = makeCanvasTex(512, (ctx, S) => {
      const g = ctx.createLinearGradient(0, 0, S, 0);
      g.addColorStop(0, '#0c4a6e');
      g.addColorStop(0.5, '#0284c7');
      g.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, S, S);
      for (let i = 0; i < 85; i++) {
        const x = Math.random() * S, y = Math.random() * S;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.35)' : 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 2 + Math.random() * 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 18, y + 14, x - 18, y + 36, x + 8, y + 54);
        ctx.stroke();
      }
    }, 1, 10);

    // 4) Ornate Circular Base Plaza Texture
    const baseTex = makeCanvasTex(512, (ctx, S) => {
      const c = S / 2;
      ctx.fillStyle = '#253142';
      ctx.fillRect(0, 0, S, S);
      for (let r = 240; r >= 40; r -= 40) {
        ctx.strokeStyle = r % 80 === 0 ? 'rgba(200, 155, 60, 0.52)' : 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = r % 80 === 0 ? 4 : 2;
        ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
      }
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        ctx.strokeStyle = 'rgba(200, 155, 60, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(ang) * 245, c + Math.sin(ang) * 245); ctx.stroke();
      }
    }, 1, 1);

    return { grassTex, laneTex, waterTex, baseTex };
  }

  // ==========================================================================
  // SCULPTED GOTHIC HEXTECH TURRET, CRYSTAL NEXUS & INHIBITOR
  // ==========================================================================
  function buildTurretMesh(side) {
    const isBlue = side === 'BLUE';
    const hex = isBlue ? 0x38bdf8 : 0xff4655;
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: isBlue ? 0x475569 : 0x4b3b42, roughness: 0.58, metalness: 0.28 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc89b3c, metalness: 0.82, roughness: 0.24 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.35 });

    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.8, 8), stone);
    base1.position.y = 0.4;
    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.1, 0.7, 8), gold);
    base2.position.y = 1.1;

    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.55, 4.6, 8), stone);
    col.position.y = 3.5;
    col.castShadow = true;

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.0, 0.7), stone);
      b.position.set(Math.cos(a) * 1.28, 3.0, Math.sin(a) * 1.28);
      b.rotation.y = -a;
      g.add(b);
    }

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.15, 0.65, 8), gold);
    crown.position.y = 5.95;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), crystalMat);
    orb.position.y = 7.45;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.09, 8, 20), gold);
    ring1.position.y = 7.45; ring1.rotation.x = 1.15;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.07, 8, 20), new THREE.MeshBasicMaterial({ color: hex }));
    ring2.position.y = 7.45; ring2.rotation.y = 0.8;

    const rangeRing = new THREE.Mesh(
      new THREE.RingGeometry(12.2, 12.6, 40),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
    );
    rangeRing.rotation.x = -Math.PI / 2;
    rangeRing.position.y = 0.08;

    g.add(base1, base2, col, crown, orb, ring1, ring2, rangeRing);
    g.userData = { orb, ring1, ring2 };
    return g;
  }

  function buildNexusMesh(side) {
    const isBlue = side === 'BLUE';
    const hex = isBlue ? 0x38bdf8 : 0xff4655;
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a43f, metalness: 0.85, roughness: 0.22 });
    const crysMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.35 });

    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.2, 0.7, 12), stone); step1.position.y = 0.35;
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4.0, 0.7, 12), gold); step2.position.y = 1.05;
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.5, 0), crysMat); crystal.position.y = 4.2;

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pyl = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.8, 0.85), stone);
      pyl.position.set(Math.cos(a) * 3.1, 2.5, Math.sin(a) * 3.1);
      pyl.rotation.y = -a;
      pyl.rotation.z = 0.25;
      g.add(pyl);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.16, 10, 28), gold);
    ring.rotation.x = Math.PI / 2; ring.position.y = 3.6;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.10, 8, 24), new THREE.MeshBasicMaterial({ color: hex }));
    ring2.rotation.x = 0.75; ring2.position.y = 4.2;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 1.8, 14, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    beam.position.y = 7.0;

    g.add(step1, step2, crystal, ring, ring2, beam);
    g.userData = { crystal, ring, ring2 };
    return g;
  }

  function buildInhibitorMesh(side) {
    const hex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.0, 2.4, 0.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 })
    );
    base.position.y = 0.4;
    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.35, 1),
      new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.72, roughness: 0.2 })
    );
    dome.position.y = 1.65;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.11, 8, 20),
      new THREE.MeshStandardMaterial({ color: 0xc89b3c, metalness: 0.85, roughness: 0.25 })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 1.0;
    g.add(base, dome, ring);
    g.userData = { dome };
    return g;
  }

  // ==========================================================================
  // SCULPTED FLAPPING DRAGON, 3-HEADED BARON NASHOR, JUNGLE BUFFS & MINIONS
  // ==========================================================================
  function buildDragonMesh() {
    const g = new THREE.Group();
    const scales = new THREE.MeshStandardMaterial({ color: 0xd9480f, emissive: 0x7c2d12, emissiveIntensity: 0.35, roughness: 0.42, metalness: 0.25 });
    const belly = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.45, side: THREE.DoubleSide, roughness: 0.35 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 3.2, 8), scales);
    body.rotation.x = Math.PI / 2; body.position.set(0, 2.8, 0);
    const chest = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), belly);
    chest.position.set(0, 2.7, 0.9);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.72, 2.1, 8), scales);
    neck.position.set(0, 3.9, 1.85); neck.rotation.x = 0.55;
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.82, 1.55), scales);
    head.position.set(0, 4.7, 2.65);
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.0, 6), belly); hornL.position.set(-0.38, 5.25, 2.25); hornL.rotation.x = -0.6;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.0, 6), belly); hornR.position.set(0.38, 5.25, 2.25); hornR.rotation.x = -0.6;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), eyeMat); eyeL.position.set(-0.42, 4.82, 3.15);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 6), eyeMat); eyeR.position.set(0.42, 4.82, 3.15);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.8, 7), scales);
    tail.rotation.x = -Math.PI / 2 - 0.15; tail.position.set(0, 2.5, -2.9);

    const wingL = new THREE.Group(); wingL.position.set(-0.9, 3.3, 0.2);
    const wlMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.4), wingMat); wlMesh.position.set(-2.2, 0, -0.3);
    wingL.add(wlMesh);
    const wingR = new THREE.Group(); wingR.position.set(0.9, 3.3, 0.2);
    const wrMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.12, 2.4), wingMat); wrMesh.position.set(2.2, 0, -0.3);
    wingR.add(wrMesh);

    g.add(body, chest, neck, head, hornL, hornR, eyeL, eyeR, tail, wingL, wingR);
    g.userData = { wingL, wingR };
    return g;
  }

  function buildBaronMesh() {
    const g = new THREE.Group();
    const voidMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x3b0764, emissiveIntensity: 0.45, roughness: 0.38, metalness: 0.35 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x7e22ce, roughness: 0.32, metalness: 0.5 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xe879f9 });

    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(1.3 - i * 0.14, 1.5 - i * 0.14, 1.6, 9), i % 2 === 0 ? voidMat : armorMat);
      seg.position.set(0, 0.8 + i * 1.45, -i * 0.22);
      g.add(seg);
    }
    const headOffsets = [[0, 6.2, 0.5, 1.15], [-1.35, 5.1, 0.7, 0.78], [1.35, 5.1, 0.7, 0.78]];
    for (const [hx, hy, hz, sc] of headOffsets) {
      const h = new THREE.Mesh(new THREE.BoxGeometry(1.1 * sc, 1.0 * sc, 1.5 * sc), armorMat);
      h.position.set(hx, hy, hz);
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.15 * sc, 6, 6), glowMat); e1.position.set(hx - 0.32 * sc, hy + 0.15, hz + 0.72 * sc);
      const e2 = new THREE.Mesh(new THREE.SphereGeometry(0.15 * sc, 6, 6), glowMat); e2.position.set(hx + 0.32 * sc, hy + 0.15, hz + 0.72 * sc);
      g.add(h, e1, e2);
    }
    return g;
  }

  function buildGolemMesh(kind) {
    const isBlue = kind === 'blue_buff';
    const g = new THREE.Group();
    const bodyCol = isBlue ? 0x334155 : 0x5c3a21;
    const coreCol = isBlue ? 0x38bdf8 : 0xf97316;
    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.82 });
    const coreMat = new THREE.MeshBasicMaterial({ color: coreCol });
    const torso = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), bodyMat); torso.position.y = 1.9;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat); core.position.set(0, 1.95, 1.05);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.75, 0.65), bodyMat); armL.position.set(-1.45, 1.6, 0.2);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.75, 0.65), bodyMat); armR.position.set(1.45, 1.6, 0.2);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 20), new THREE.MeshBasicMaterial({ color: coreCol, side: THREE.DoubleSide, transparent: true, opacity: 0.45 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08;
    g.add(torso, core, armL, armR, ring);
    return g;
  }

  function buildMinionMesh(side, kind = 'melee', hasBaron = false) {
    const g = new THREE.Group();
    const col = hasBaron ? 0xa855f7 : side === 'BLUE' ? 0x2563eb : 0xdc2626;
    const trim = hasBaron ? 0xe879f9 : side === 'BLUE' ? 0x7dd3fc : 0xfca5a5;
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.48, metalness: 0.22 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xc89b3c, metalness: 0.75, roughness: 0.3 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    if (kind === 'cannon') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.45), mat); hull.position.y = 0.65;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.35, 8), gold);
      barrel.rotation.x = Math.PI / 2 - 0.15; barrel.position.set(0, 1.12, 0.45);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
      for (const wx of [-0.62, 0.62]) for (const wz of [-0.42, 0.42]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 8), wheelMat);
        w.rotation.z = Math.PI / 2; w.position.set(wx, 0.32, wz);
        g.add(w);
      }
      g.add(hull, barrel);
      return g;
    }

    const cloak = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.15, 7), mat); cloak.position.y = 0.58;
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.56, 7), mat); hood.position.y = 1.28;
    const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.12), eyeMat); eyes.position.set(0, 1.15, 0.24);
    g.add(cloak, hood, eyes);
    if (kind === 'caster') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), gold); staff.position.set(0.48, 0.85, 0.15);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: trim })); orb.position.set(0.48, 1.56, 0.15);
      g.add(staff, orb);
    } else {
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.10, 8), gold);
      shield.rotation.x = Math.PI / 2; shield.position.set(-0.46, 0.72, 0.25);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.75, 0.12), gold); blade.position.set(0.46, 0.82, 0.22);
      g.add(shield, blade);
    }
    return g;
  }

  // ==========================================================================
  // 7 HIGH-DETAIL ARTICULATED SCULPTED 3D CHAMPIONS (ZIGGS & ROSTER!)
  // ==========================================================================
  function buildChampionMesh(def, side = 'BLUE') {
    const g = new THREE.Group();
    const id = def.id;
    const col = new THREE.Color(def.color);
    const col2 = new THREE.Color(def.accent2 || '#ffffff');
    const teamHex = side === 'BLUE' ? 0x38bdf8 : 0xff4655;
    const isYordle = id === 'ziggs';

    const mat1 = new THREE.MeshStandardMaterial({ color: col, roughness: 0.38, metalness: 0.28 });
    const mat2 = new THREE.MeshStandardMaterial({ color: col2, roughness: 0.32, metalness: 0.42 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a43f, metalness: 0.82, roughness: 0.24 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.55 });
    const skin = new THREE.MeshStandardMaterial({ color: isYordle ? 0xd99b66 : 0xf2c9a0, roughness: 0.48 });

    const bodyWrap = new THREE.Group();
    if (isYordle) bodyWrap.scale.setScalar(0.84);

    const legL = new THREE.Group(); legL.position.set(-0.20, 0.78, 0);
    const lM = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), dark); lM.position.y = -0.36;
    const lB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.34), gold); lB.position.set(0, -0.66, 0.04);
    legL.add(lM, lB);

    const legR = new THREE.Group(); legR.position.set(0.20, 0.78, 0);
    const rM = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.26), dark); rM.position.y = -0.36;
    const rB = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.34), gold); rB.position.set(0, -0.66, 0.04);
    legR.add(rM, rB);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 1.05, 10), mat1);
    torso.position.y = 1.28; torso.castShadow = true;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.48, 0.16, 10), gold);
    belt.position.y = 0.85;

    const armL = new THREE.Group(); armL.position.set(-0.48, 1.62, 0);
    const aLM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), mat1); aLM.position.y = -0.28;
    armL.add(aLM);

    const armR = new THREE.Group(); armR.position.set(0.48, 1.62, 0);
    const aRM = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), mat1); aRM.position.y = -0.28;
    armR.add(aRM);

    const head = new THREE.Mesh(new THREE.SphereGeometry(isYordle ? 0.46 : 0.34, 14, 12), skin);
    head.position.y = 2.04; head.castShadow = true;

    bodyWrap.add(legL, legR, torso, belt, armL, armR, head);

    let tails = null;
    if (id === 'ziggs') {
      const lensMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (const sx of [-0.19, 0.19]) {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 16), gold);
        rim.position.set(sx, 2.08, 0.42);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.15, 12), lensMat);
        lens.position.set(sx, 2.08, 0.44);
        bodyWrap.add(rim, lens);
      }
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 6), skin); earL.position.set(-0.52, 2.18, 0); earL.rotation.z = 0.95;
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 6), skin); earR.position.set(0.52, 2.18, 0); earR.rotation.z = -0.95;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.42, 6), mat1); tuft.position.set(0, 2.52, 0.05);
      const megaBomb = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), dark); megaBomb.position.set(0, 1.48, -0.62);
      const megaBand = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), mat1); megaBand.position.set(0, 1.48, -0.62);
      const megaCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 8), gold); megaCap.position.set(0, 2.08, -0.62);
      const megaSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), lensMat); megaSpark.position.set(0, 2.32, -0.62);
      const handBomb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), dark); handBomb.position.set(0.14, -0.45, 0.28);
      const handSpark = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), lensMat); handSpark.position.set(0.14, -0.10, 0.28);
      armR.add(handBomb, handSpark);
      armR.rotation.x = -0.75;
      bodyWrap.add(earL, earR, tuft, megaBomb, megaBand, megaCap, megaSpark);
    } else if (id === 'yasuo') {
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.85, 6), dark); hair.position.set(0, 2.28, -0.32); hair.rotation.x = -0.82;
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat2); pauldron.position.set(-0.50, 1.72, 0);
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.95), mat1); scarf.position.set(0, 1.72, -0.42); scarf.rotation.x = 0.25;
      const katana = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, 2.25), mat2); katana.position.set(0.06, -0.42, 0.95);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 8), gold); hilt.rotation.x = Math.PI / 2; hilt.position.set(0.06, -0.42, -0.15);
      armR.add(katana, hilt); armR.rotation.x = -0.45;
      bodyWrap.add(hair, pauldron, scarf);
    } else if (id === 'lux') {
      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.37, 12, 10), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.4 })); hair.position.set(0, 2.12, -0.05);
      const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 6, 16), gold); tiara.rotation.x = Math.PI / 2; tiara.position.y = 2.34;
      const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.88, 10), mat2); skirt.position.y = 0.72;
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), gold); staff.position.set(0.12, 0.15, 0.28);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshBasicMaterial({ color: 0xfef08a })); star.position.set(0.12, 1.52, 0.28);
      armR.add(staff, star);
      bodyWrap.add(hair, tiara, skirt);
    } else if (id === 'jinx') {
      const braidMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.25, roughness: 0.4 });
      const bL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.65, 6), braidMat); bL.position.set(-0.32, 1.42, -0.28); bL.rotation.z = 0.15;
      const bR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 1.65, 6), braidMat); bR.position.set(0.32, 1.42, -0.28); bR.rotation.z = -0.15;
      const baz = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 1.85, 10), mat1); baz.rotation.x = Math.PI / 2; baz.position.set(0.16, 0.02, 0.35);
      const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 14), gold); muzzle.position.set(0.16, 0.02, 1.25);
      armR.add(baz, muzzle); armR.rotation.x = -0.25;
      bodyWrap.add(bL, bR);
    } else if (id === 'ahri') {
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), dark); earL.position.set(-0.22, 2.42, 0); earL.rotation.z = 0.25;
      const earR = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 6), dark); earR.position.set(0.22, 2.42, 0); earR.rotation.z = -0.25;
      tails = new THREE.Group(); tails.position.set(0, 1.05, -0.45);
      const tailMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ff, emissive: 0xa855f7, emissiveIntensity: 0.35, roughness: 0.3 });
      for (let t = -4; t <= 4; t++) {
        const tl = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.35, 6), tailMat);
        tl.position.set(t * 0.16, 0.18 + (4 - Math.abs(t)) * 0.06, -0.35);
        tl.rotation.x = -1.05; tl.rotation.z = -t * 0.18;
        tails.add(tl);
      }
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: 0xc084fc }));
      orb.position.set(0.16, -0.45, 0.35);
      armR.add(orb); armR.rotation.x = -0.55;
      bodyWrap.add(earL, earR, tails);
    } else if (id === 'garen') {
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.56), gold); pL.position.set(-0.62, 1.72, 0);
      const pR = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.56), gold); pR.position.set(0.62, 1.72, 0);
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.25, 0.08), mat1); cape.position.set(0, 1.12, -0.46); cape.rotation.x = 0.14;
      const sword = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 2.35), gold); sword.position.set(0.12, -0.38, 1.02);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.18), mat1); guard.position.set(0.12, -0.38, -0.05);
      armR.add(sword, guard); armR.rotation.x = -0.45;
      bodyWrap.add(pL, pR, cape);
    } else if (id === 'zed') {
      const helm = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.50), dark); helm.position.y = 2.06;
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xff2d44 })); eyes.position.set(0, 2.08, 0.25);
      const spL = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5), mat1); spL.position.set(-0.56, 1.82, 0); spL.rotation.z = 0.7;
      const spR = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5), mat1); spR.position.set(0.56, 1.82, 0); spR.rotation.z = -0.7;
      const blL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.35), mat1); blL.position.set(0, -0.42, 0.52);
      const blR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.35), mat1); blR.position.set(0, -0.42, 0.52);
      armL.add(blL); armR.add(blR); armL.rotation.x = -0.45; armR.rotation.x = -0.45;
      bodyWrap.add(helm, eyes, spL, spR);
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 1.16, 28),
      new THREE.MeshBasicMaterial({ color: teamHex, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;

    g.add(bodyWrap, ring);
    g.userData = { bodyWrap, legL, legR, armL, armR, tails };
    return g;
  }

  // ==========================================================================
  // ENVIRONMENT: FANTASY TREES & SWAYING STEALTH BUSHES
  // ==========================================================================
  function buildFantasyTree() {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.65, 2.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.92 })
    );
    trunk.position.y = 1.4;
    const leaf1 = new THREE.Mesh(new THREE.ConeGeometry(2.8, 4.2, 8), new THREE.MeshStandardMaterial({ color: 0x165b33, roughness: 0.85 }));
    leaf1.position.y = 4.0; leaf1.castShadow = true;
    const leaf2 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.5, 8), new THREE.MeshStandardMaterial({ color: 0x1e7a44, roughness: 0.85 }));
    leaf2.position.y = 6.2;
    g.add(trunk, leaf1, leaf2);
    return g;
  }

  function buildBushMesh() {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x228b49, roughness: 0.88 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.1, 6), mat);
      tuft.position.set(Math.cos(a) * 1.15, 0.95, Math.sin(a) * 1.15);
      tuft.rotation.z = (Math.random() - 0.5) * 0.25;
      g.add(tuft);
    }
    return g;
  }

  global.TBLolModels3D = {
    createRiftTextures,
    buildTurretMesh,
    buildNexusMesh,
    buildInhibitorMesh,
    buildDragonMesh,
    buildBaronMesh,
    buildGolemMesh,
    buildMinionMesh,
    buildChampionMesh,
    buildFantasyTree,
    buildBushMesh
  };
})(typeof window !== 'undefined' ? window : globalThis);
