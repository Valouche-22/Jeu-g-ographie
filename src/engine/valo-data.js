// ============================================================================
// TERRA BREAKER 3D v12.0 — VALORANT VÉLOCITÉ DATA, ARSENAL, AGENTS & MAPS
// Authentic Valorant weapons & damage stats, 5 iconic playable Agents (20 skills),
// Swiftplay/Vélocité economy, procedural Venetian/Mediterranean PBR textures,
// and 2 handcrafted Ascent-art-direction architectural maps (VENEZIA & SOLARIS)!
// ============================================================================
(function (global) {
  'use strict';

  // Exact Valorant Swiftplay (Vélocité) Economy: First to 5 rounds, side swap at Round 4!
  const SWIFTPLAY_RULES = {
    roundsToWin: 5,
    halftimeAfter: 4,
    buyPhaseSec: 12,
    roundSec: 100,
    spikeTimerSec: 45,
    plantSec: 4.0,
    defuseSec: 7.0,
    roundEndSec: 5.0,
    baseCredsByHalfRound: [800, 2400, 4250, 4250, 4250],
    killBonus: 200,
    plantBonus: 300,
    winBonus: 600,
    maxCreds: 9000
  };

  // Rebalanced Tactical Arsenal (5-6 body shots / 3-4 headshots — ZERO unfair 1-taps!)
  const WEAPONS = {
    knife: {
      id: 'knife', name: 'Couteau Tactique', cat: 'melee', slot: 3, cost: 0,
      mag: 1, reserve: 0, rpm: 120, reloadSec: 0, auto: false,
      dmgHead: 55, dmgBody: 35, dmgLeg: 30, range: 2.6, spread: 0, recoil: 0,
      moveMult: 1.15, zoom: 1.0, pellets: 1, silenced: false, color: 0x38bdf8
    },
    classic: {
      id: 'classic', name: 'Classic', cat: 'sidearm', slot: 2, cost: 0,
      mag: 12, reserve: 36, rpm: 405, reloadSec: 1.75, auto: false, burstAlt: true,
      dmgHead: 28, dmgBody: 16, dmgLeg: 13, range: 110, spread: 0.008, recoil: 0.014,
      moveMult: 1.02, zoom: 1.0, pellets: 1, silenced: false, color: 0x475569
    },
    ghost: {
      id: 'ghost', name: 'Ghost', cat: 'sidearm', slot: 2, cost: 500,
      mag: 15, reserve: 45, rpm: 405, reloadSec: 1.5, auto: false,
      dmgHead: 32, dmgBody: 18, dmgLeg: 15, range: 120, spread: 0.005, recoil: 0.012,
      moveMult: 1.02, zoom: 1.0, pellets: 1, silenced: true, color: 0x1e293b
    },
    sheriff: {
      id: 'sheriff', name: 'Sheriff', cat: 'sidearm', slot: 2, cost: 800,
      mag: 6, reserve: 24, rpm: 240, reloadSec: 2.25, auto: false,
      dmgHead: 48, dmgBody: 26, dmgLeg: 21, range: 130, spread: 0.004, recoil: 0.036,
      moveMult: 1.0, zoom: 1.0, pellets: 1, silenced: false, color: 0x94a3b8
    },
    stinger: {
      id: 'stinger', name: 'Stinger', cat: 'smg', slot: 1, cost: 1100,
      mag: 20, reserve: 60, rpm: 920, reloadSec: 2.25, auto: true,
      dmgHead: 24, dmgBody: 14, dmgLeg: 12, range: 85, spread: 0.022, recoil: 0.012,
      moveMult: 1.01, zoom: 1.15, pellets: 1, silenced: false, color: 0x334155
    },
    spectre: {
      id: 'spectre', name: 'Spectre', cat: 'smg', slot: 1, cost: 1600,
      mag: 30, reserve: 90, rpm: 780, reloadSec: 2.25, auto: true,
      dmgHead: 28, dmgBody: 16, dmgLeg: 14, range: 95, spread: 0.013, recoil: 0.011,
      moveMult: 1.0, zoom: 1.15, pellets: 1, silenced: true, color: 0x1e293b
    },
    bucky: {
      id: 'bucky', name: 'Bucky', cat: 'shotgun', slot: 1, cost: 850,
      mag: 5, reserve: 15, rpm: 70, reloadSec: 2.4, auto: false,
      dmgHead: 11, dmgBody: 7, dmgLeg: 5, range: 26, spread: 0.068, recoil: 0.048,
      moveMult: 0.96, zoom: 1.0, pellets: 10, silenced: false, color: 0x4b5563
    },
    judge: {
      id: 'judge', name: 'Judge', cat: 'shotgun', slot: 1, cost: 1850,
      mag: 5, reserve: 15, rpm: 200, reloadSec: 2.2, auto: true,
      dmgHead: 9, dmgBody: 6, dmgLeg: 5, range: 24, spread: 0.075, recoil: 0.040,
      moveMult: 0.95, zoom: 1.0, pellets: 9, silenced: false, color: 0x374151
    },
    bulldog: {
      id: 'bulldog', name: 'Bulldog', cat: 'rifle', slot: 1, cost: 2050,
      mag: 24, reserve: 72, rpm: 580, reloadSec: 2.5, auto: true,
      dmgHead: 32, dmgBody: 18, dmgLeg: 15, range: 135, spread: 0.008, recoil: 0.018,
      moveMult: 0.96, zoom: 1.25, pellets: 1, silenced: false, color: 0x475569
    },
    guardian: {
      id: 'guardian', name: 'Guardian', cat: 'rifle', slot: 1, cost: 2250,
      mag: 12, reserve: 36, rpm: 315, reloadSec: 2.5, auto: false,
      dmgHead: 46, dmgBody: 25, dmgLeg: 20, range: 160, spread: 0.002, recoil: 0.028,
      moveMult: 0.96, zoom: 1.5, pellets: 1, silenced: false, color: 0x64748b
    },
    phantom: {
      id: 'phantom', name: 'Phantom', cat: 'rifle', slot: 1, cost: 2900,
      mag: 30, reserve: 90, rpm: 640, reloadSec: 2.5, auto: true,
      dmgHead: 35, dmgBody: 19, dmgLeg: 16, range: 145, spread: 0.005, recoil: 0.015,
      moveMult: 0.96, zoom: 1.25, pellets: 1, silenced: true, color: 0x1e293b
    },
    vandal: {
      id: 'vandal', name: 'Vandal', cat: 'rifle', slot: 1, cost: 2900,
      mag: 25, reserve: 75, rpm: 560, reloadSec: 2.5, auto: true,
      dmgHead: 38, dmgBody: 20, dmgLeg: 17, range: 160, spread: 0.004, recoil: 0.019,
      moveMult: 0.96, zoom: 1.25, pellets: 1, silenced: false, color: 0x334155
    },
    marshal: {
      id: 'marshal', name: 'Marshal', cat: 'sniper', slot: 1, cost: 950,
      mag: 5, reserve: 15, rpm: 92, reloadSec: 2.5, auto: false, sniperScope: true,
      dmgHead: 68, dmgBody: 38, dmgLeg: 30, range: 200, spread: 0.001, recoil: 0.048,
      moveMult: 0.96, zoom: 2.6, pellets: 1, silenced: false, color: 0x78716c
    },
    operator: {
      id: 'operator', name: 'Operator', cat: 'sniper', slot: 1, cost: 4700,
      mag: 5, reserve: 10, rpm: 48, reloadSec: 3.7, auto: false, sniperScope: true, wideShot: 0.44,
      dmgHead: 255, dmgBody: 150, dmgLeg: 115, range: 220, spread: 0.0005, recoil: 0.075,
      moveMult: 0.88, zoom: 3.4, pellets: 1, silenced: false, color: 0x0f172a
    },
    ares: {
      id: 'ares', name: 'Ares', cat: 'heavy', slot: 1, cost: 1600,
      mag: 50, reserve: 100, rpm: 740, reloadSec: 3.25, auto: true,
      dmgHead: 26, dmgBody: 15, dmgLeg: 12, range: 120, spread: 0.018, recoil: 0.014,
      moveMult: 0.90, zoom: 1.15, pellets: 1, silenced: false, color: 0x3f3f46
    },
    odin: {
      id: 'odin', name: 'Odin', cat: 'heavy', slot: 1, cost: 3200,
      mag: 100, reserve: 200, rpm: 860, reloadSec: 5.0, auto: true,
      dmgHead: 30, dmgBody: 17, dmgLeg: 14, range: 135, spread: 0.015, recoil: 0.014,
      moveMult: 0.87, zoom: 1.15, pellets: 1, silenced: false, color: 0x27272a
    }
  };

  const SHIELDS = [
    { id: 'light', name: 'Bouclier Léger', ap: 25, cost: 400 },
    { id: 'heavy', name: 'Bouclier Lourd', ap: 50, cost: 1000 }
  ];

  // 10 Iconic Playable Agents with Full 3D Tactical Abilities (C / A(Q) / E / X),
  // Unique 3D Showcase Entrance Animations & French TTS Voicelines!
  const AGENTS = [
    {
      id: 'jett', name: 'JETT', role: 'DUELLISTE', roleIcon: '⚡', color: '#38BDF8', accent2: '#E0F2FE', icon: '💨', origin: 'CORÉE DU SUD',
      desc: 'Mobilité extrême : Dash éclair, saut vertical, smokes rapides & Tempête de lames.',
      voice: {
        gender: 'f', pitch: 1.15, rate: 1.08,
        selectLine: 'Regardez bien… c\'est moi qui mène la danse !',
        lockLine: 'Cool ! On y va !'
      },
      skills: {
        c: { id: 'cloudburst', name: 'Averse', icon: '☁️', max: 2, start: 2, cost: 200, desc: 'Lance une sphère de fumée rapide (7s).' },
        q: { id: 'updraft', name: 'Courant ascendant', icon: '⬆️', max: 2, start: 2, cost: 150, desc: 'Propulsion verticale pour grimper sur les caisses/Heaven.' },
        e: { id: 'dash', name: 'Vent arrière (Dash)', icon: '💨', max: 1, start: 1, cost: 0, desc: 'Dash directionnel instantané à haute vitesse.' },
        x: { id: 'knives', name: 'Tempête de lames', icon: '🗡️', ultPts: 6, desc: '5 couteaux précis (48 HS / 26 corps), recharge sur kill !' }
      }
    },
    {
      id: 'raze', name: 'RAZE', role: 'DUELLISTE', roleIcon: '⚡', color: '#F97316', accent2: '#FDE047', icon: '💣', origin: 'BRÉSIL',
      desc: 'Explosifs dévastateurs : Grenade à sous-munitions, Sacoche propulsive, Boum-Bot & Roquette.',
      voice: {
        gender: 'f', pitch: 1.10, rate: 1.12,
        selectLine: 'Oui ! Je suis survoltée ! Qui veut goûter à mes explosifs ?',
        lockLine: 'Faites place, ça va péter !'
      },
      skills: {
        c: { id: 'boombot', name: 'Boum Bot', icon: '🤖', max: 1, start: 1, cost: 300, desc: 'Drone explosif qui fonce sur l\'ennemi et détone.' },
        q: { id: 'satchel', name: 'Pack explosif', icon: '🧨', max: 2, start: 2, cost: 200, desc: 'Lance un C4 puis réappuie sur A/Q pour exploser & te propulser !' },
        e: { id: 'grenade', name: 'Grenade Gigogne', icon: '💣', max: 1, start: 1, cost: 0, desc: 'Grenade à fragmentation qui se divise en 4 sous-bombes !' },
        x: { id: 'rocket', name: 'Bouquet final', icon: '🚀', ultPts: 6, desc: 'Lance-roquettes à dégâts massifs de zone.' }
      }
    },
    {
      id: 'omen', name: 'OMEN', role: 'CONTRÔLEUR', roleIcon: '◉', color: '#818CF8', accent2: '#312E81', icon: '🌑', origin: 'INCONNUE',
      desc: 'Maître des ombres : Smokes géantes, Téléportation tactique & Flash Paranoïa.',
      voice: {
        gender: 'm', pitch: 0.56, rate: 0.86,
        selectLine: 'Je suis le commencement… et la fin. Personne n\'échappe aux ombres.',
        lockLine: 'Regardez-les courir.'
      },
      skills: {
        c: { id: 'tp', name: 'Voie des ombres (TP)', icon: '🌀', max: 2, start: 2, cost: 100, desc: 'Téléportation rapide vers le point visé (jusqu\'à 18m).' },
        q: { id: 'paranoia', name: 'Paranoïa (Flash)', icon: '👁️', max: 1, start: 1, cost: 250, desc: 'Orbe d\'ombre qui aveugle les ennemis à travers les murs.' },
        e: { id: 'smoke', name: 'Voile sombre (Smoke)', icon: '🌑', max: 2, start: 2, cost: 0, desc: 'Déploie une grande sphère de fumée opaque (15s).' },
        x: { id: 'ult_tp', name: 'Depuis les ombres', icon: '⚡', ultPts: 6, desc: 'Téléportation longue portée sur le site opposé !' }
      }
    },
    {
      id: 'phoenix', name: 'PHOENIX', role: 'DUELLISTE', roleIcon: '⚡', color: '#F59E0B', accent2: '#EF4444', icon: '🔥', origin: 'ROYAUME-UNI',
      desc: 'Flamme immortelle : Flash courbe, Mur de feu, Molly soignante & Seconde vie.',
      voice: {
        gender: 'm', pitch: 0.96, rate: 1.05,
        selectLine: 'Détendez-vous, je gère la situation. Le feu est prêt !',
        lockLine: 'C\'est parti, montrez-moi ce que vous savez faire !'
      },
      skills: {
        c: { id: 'firewall', name: 'Brasier (Mur feu)', icon: '🔥', max: 1, start: 1, cost: 150, desc: 'Mur de flammes qui bloque la vue, brûle les ennemis et te soigne.' },
        q: { id: 'flash', name: 'Balle courbe (Flash)', icon: '✨', max: 2, start: 2, cost: 250, desc: 'Flash solaire rapide qui aveugle les ennemis devant toi.' },
        e: { id: 'molly', name: 'Mains brûlantes', icon: '🌋', max: 1, start: 1, cost: 0, desc: 'Zone de feu au sol : inflige des dégâts et te soigne !' },
        x: { id: 'rebirth', name: 'Revanche', icon: '☀️', ultPts: 6, desc: 'Pose une ancre : si tu meurs sous 10s, tu réapparais à 100 HP !' }
      }
    },
    {
      id: 'sage', name: 'SAGE', role: 'SENTINELLE', roleIcon: '🛡️', color: '#2DD4BF', accent2: '#99F6E4', icon: '❄️', origin: 'CHINE',
      desc: 'Forteresse de jade : Mur de glace solide destructible, Orbe de lenteur & Soin.',
      voice: {
        gender: 'f', pitch: 0.98, rate: 0.94,
        selectLine: 'Je suis à la fois le bouclier et l\'épée. Je protégerai notre équipe.',
        lockLine: 'Ensemble, nous sommes inébranlables.'
      },
      skills: {
        c: { id: 'icewall', name: 'Orbe barrière (Mur)', icon: '🧊', max: 1, start: 1, cost: 400, desc: 'Érige un vrai mur de glace 3D solide et destructible !' },
        q: { id: 'sloworb', name: 'Orbe de lenteur', icon: '❄️', max: 2, start: 2, cost: 200, desc: 'Zone glacée au sol qui ralentit fortement les ennemis.' },
        e: { id: 'heal', name: 'Orbe de soin', icon: '💚', max: 1, start: 1, cost: 0, desc: 'Régénère instantanément jusqu\'à 100 HP !' },
        x: { id: 'res', name: 'Résurrection', icon: '✨', ultPts: 6, desc: 'Restaure 100 HP + 50 Bouclier ou ranime un allié !' }
      }
    },
    {
      id: 'reyna', name: 'REYNA', role: 'DUELLISTE', roleIcon: '⚡', color: '#E879F9', accent2: '#A21CAF', icon: '👁️', origin: 'MEXIQUE',
      desc: 'Impératrice des âmes : Œillade aveuglante, Dévoration de vie, Rebuffade spectrale & Furie.',
      voice: {
        gender: 'f', pitch: 0.88, rate: 0.96,
        selectLine: 'Ils vont trembler en entendant mon nom. Personne ne m\'arrêtera.',
        lockLine: 'Laissez-moi les dévorer.'
      },
      skills: {
        c: { id: 'leer', name: 'Œillade (Leer)', icon: '👁️', max: 2, start: 2, cost: 250, desc: 'Projette un œil violet qui aveugle tous les ennemis devant toi !' },
        q: { id: 'devour', name: 'Dévoration', icon: '💜', max: 2, start: 1, cost: 200, desc: 'Absorbe l\'énergie vitale : +55 HP instantanés (jusqu\'à 125 HP) !' },
        e: { id: 'dismiss', name: 'Rebuffade', icon: '👻', max: 1, start: 1, cost: 0, desc: 'Propulsion spectrale rapide (+45% vitesse pendant 2s) pour esquiver.' },
        x: { id: 'empress', name: 'Impératrice', icon: '👑', ultPts: 6, desc: 'Overdrive 12s : cadence de tir boostée + soin automatique sur chaque kill !' }
      }
    },
    {
      id: 'sova', name: 'SOVA', role: 'INITIATEUR', roleIcon: '🎯', color: '#60A5FA', accent2: '#1D4ED8', icon: '🏹', origin: 'RUSSIE',
      desc: 'Chasseur infaillible : Flèche sonar à travers les murs, Flèche électrique & Fureur du Chasseur.',
      voice: {
        gender: 'm', pitch: 0.80, rate: 0.94,
        selectLine: 'Où qu\'ils se cachent… je les trouverai toujours.',
        lockLine: 'Je suis le chasseur !'
      },
      skills: {
        c: { id: 'shockbolt', name: 'Flèche de choc', icon: '⚡', max: 2, start: 2, cost: 150, desc: 'Tire une flèche électrique qui explose à l\'impact en zone !' },
        q: { id: 'recon', name: 'Flèche de reco', icon: '📡', max: 1, start: 1, cost: 200, desc: 'Sonar qui révèle les ennemis sur la minimap & à travers les murs (6s) !' },
        e: { id: 'owlpulse', name: 'Drone Rapace', icon: '🦅', max: 1, start: 1, cost: 0, desc: 'Onde de reconnaissance longue portée qui marque les cibles devant toi.' },
        x: { id: 'hunterfury', name: 'Fureur du chasseur', icon: '🏹', ultPts: 6, desc: 'Déclenche un rayon d\'énergie bleue géant qui traverse les murs !' }
      }
    },
    {
      id: 'chamber', name: 'CHAMBER', role: 'SENTINELLE', roleIcon: '🛡️', color: '#FBBF24', accent2: '#1E3A8A', icon: '🎩', origin: 'FRANCE',
      desc: 'Tireur d\'élite français : Pistolet Chasseur de têtes, TP Rendez-vous & Sniper Doré.',
      voice: {
        gender: 'm', pitch: 0.90, rate: 0.96,
        selectLine: 'Vous voulez jouer ? Alors jouons… avec élégance et précision.',
        lockLine: 'Un travail d\'orfèvre, comme toujours.'
      },
      skills: {
        c: { id: 'trademark', name: 'Marque déposée', icon: '⚜️', max: 1, start: 1, cost: 200, desc: 'Pose un piège doré au sol qui ralentit fortement la zone.' },
        q: { id: 'headhunter', name: 'Chasseur de têtes', icon: '🔫', max: 3, start: 2, cost: 150, desc: 'Tir de pistolet doré ultra-précis sans recul (88 HS / 52 corps) !' },
        e: { id: 'rendezvous', name: 'Rendez-vous (TP)', icon: '✨', max: 1, start: 1, cost: 0, desc: '1er appui : pose ton ancre dorée • 2e appui : téléportation instantanée !' },
        x: { id: 'tourdeforce', name: 'Tour de force', icon: '👑', ultPts: 6, desc: 'Équipe gratuitement le Sniper Doré (255 HS / 150 corps) !' }
      }
    },
    {
      id: 'cypher', name: 'CYPHER', role: 'SENTINELLE', roleIcon: '🛡️', color: '#CBD5E1', accent2: '#38BDF8', icon: '🕵️', origin: 'MAROC',
      desc: 'Réseau d\'espionnage : Cybercages tactiques, Fils pièges, Caméra & Vol neural global.',
      voice: {
        gender: 'm', pitch: 0.76, rate: 0.95,
        selectLine: 'Rien ne m\'échappe… je sais exactement où ils sont.',
        lockLine: 'Mes caméras voient tout.'
      },
      skills: {
        c: { id: 'tripwire', name: 'Fil de détente', icon: '🕸️', max: 2, start: 2, cost: 200, desc: 'Déploie un piège électrique qui ralentit les intrus.' },
        q: { id: 'cybercage', name: 'Cybercage', icon: '🔷', max: 2, start: 2, cost: 100, desc: 'Déploie une cage lumineuse qui bloque la vue et ralentit les ennemis.' },
        e: { id: 'spycam', name: 'Caméra espionne', icon: '📷', max: 1, start: 1, cost: 0, desc: 'Scanne devant toi et révèle les ennemis cachés pendant 4s !' },
        x: { id: 'neuraltheft', name: 'Vol neural', icon: '🧠', ultPts: 6, desc: 'Révèle TOUS les ennemis vivants sur toute la carte pendant 6s !' }
      }
    },
    {
      id: 'neon', name: 'NEON', role: 'DUELLISTE', roleIcon: '⚡', color: '#22D3EE', accent2: '#FACC15', icon: '⚡', origin: 'PHILIPPINES',
      desc: 'Hyper-vitesse foudroyante : Sprint électrique, Double mur, Éclair relais & Laser Surcharge.',
      voice: {
        gender: 'f', pitch: 1.24, rate: 1.16,
        selectLine: 'Écartez-vous du chemin ! Je suis bien trop rapide pour eux !',
        lockLine: 'Allez, allez, allez ! On fonce !'
      },
      skills: {
        c: { id: 'fastlane', name: 'Voie rapide', icon: '⚡', max: 1, start: 1, cost: 300, desc: 'Projette deux murs parallèles d\'énergie bleue pour foncer sur le site !' },
        q: { id: 'relaybolt', name: 'Éclair relais', icon: '🌩️', max: 2, start: 2, cost: 200, desc: 'Éclair qui ralentit et électrocute une zone devant toi.' },
        e: { id: 'highgear', name: 'Vitesse supérieure', icon: '🏃', max: 1, start: 1, cost: 0, desc: 'Hyper-sprint (+55% vitesse + glissade éclair pendant 4.5s) !' },
        x: { id: 'overdrive', name: 'Surcharge', icon: '⚡', ultPts: 6, desc: 'Déchaîne un rayon électrique haute tension ultra-rapide !' }
      }
    }
  ];

  // ==========================================================================
  // PROCEDURAL MEDITERRANEAN / VENETIAN PBR TEXTURE FORGE (ASCENT ART STYLE!)
  // Zero external downloads, 100% offline-ready, crisp warm stonework & roofs!
  // ==========================================================================
  let _cachedTex = null;
  function getValoTextures() {
    if (_cachedTex || typeof THREE === 'undefined') return _cachedTex;

    const makeCanvas = (w, h, fn, repX = 1, repY = 1) => {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      fn(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repX, repY);
      tex.anisotropy = 4;
      return tex;
    };

    // 1. Warm Venetian Cream Stucco Plaster (Ascent sunlit walls)
    const plasterWarm = makeCanvas(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#efe1c8');
      g.addColorStop(0.65, '#e2ceb0');
      g.addColorStop(1, '#cbb390');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(130,98,66,0.06)' : 'rgba(255,250,240,0.08)';
        ctx.fillRect((i * 73) % w, (i * 41) % h, 14 + (i % 24), 6 + (i % 14));
      }
      // Subtle lower stone wainscoting band
      ctx.fillStyle = '#b9a68b'; ctx.fillRect(0, h - 42, w, 42);
      ctx.fillStyle = 'rgba(70,56,42,0.22)'; ctx.fillRect(0, h - 44, w, 4);
      ctx.strokeStyle = 'rgba(92,74,56,0.16)'; ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 64) { ctx.strokeRect(x, h - 42, 64, 42); }
    }, 1, 1);

    // 2. Tuscan Rose-Terracotta Stucco (Ascent Market & B Main walls!)
    const plasterRose = makeCanvas(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#d99574');
      g.addColorStop(0.7, '#c77f5e');
      g.addColorStop(1, '#aa6648');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 380; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(95,42,24,0.08)' : 'rgba(255,228,205,0.08)';
        ctx.fillRect((i * 59) % w, (i * 83) % h, 18 + (i % 26), 8 + (i % 16));
      }
      ctx.fillStyle = '#b49e84'; ctx.fillRect(0, h - 38, w, 38);
      ctx.fillStyle = 'rgba(60,40,28,0.25)'; ctx.fillRect(0, h - 40, w, 4);
    }, 1, 1);

    // 3. Carved Mediterranean Limestone Ashlar Blocks
    const stoneWall = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#b6a892'; ctx.fillRect(0, 0, w, h);
      const rowH = 32;
      for (let r = 0; r < h / rowH; r++) {
        const off = (r % 2) * 32;
        for (let c = -1; c < 5; c++) {
          const bx = c * 64 + off;
          const by = r * rowH;
          const shade = 165 + ((r * 17 + c * 31) & 23);
          ctx.fillStyle = `rgb(${shade + 14},${shade + 4},${shade - 12})`;
          ctx.fillRect(bx + 2, by + 2, 60, rowH - 4);
          ctx.strokeStyle = 'rgba(72,62,48,0.34)';
          ctx.lineWidth = 2;
          ctx.strokeRect(bx + 1, by + 1, 62, rowH - 2);
        }
      }
    }, 1, 1);

    // 4. Sunlit Venetian Plaza Cobblestone
    const cobble = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b8174'; ctx.fillRect(0, 0, w, h);
      const sz = 32;
      for (let y = 0; y < h; y += sz) {
        const shift = ((y / sz) % 2) * 16;
        for (let x = -sz; x < w + sz; x += sz) {
          const v = 162 + ((x * 13 + y * 29) & 26);
          ctx.fillStyle = `rgb(${v + 16},${v + 8},${v - 4})`;
          ctx.fillRect(x + shift + 2, y + 2, sz - 4, sz - 4);
          ctx.fillStyle = 'rgba(255,248,235,0.16)';
          ctx.fillRect(x + shift + 3, y + 3, sz - 8, 3);
        }
      }
    }, 14, 14);

    // 5. Warm Limestone Courtyard Tiles (Site A & Site B floors)
    const siteTile = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#c9bba4'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        for (let x = 0; x < w; x += 64) {
          const alt = ((x / 64 + y / 64) & 1) === 0;
          ctx.fillStyle = alt ? '#d7cbb6' : '#c6b69d';
          ctx.fillRect(x + 2, y + 2, 60, 60);
          ctx.strokeStyle = 'rgba(105,88,68,0.28)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, 62, 62);
        }
      }
    }, 4, 4);

    // 6. Italian Clay Barrel Terracotta Roof Tiles
    const roofTile = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#9c4328'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        for (let x = 0; x < w; x += 24) {
          const g = ctx.createLinearGradient(x, y, x + 24, y);
          g.addColorStop(0, '#80321c');
          g.addColorStop(0.45, '#cc5d38');
          g.addColorStop(1, '#752c17');
          ctx.fillStyle = g;
          ctx.fillRect(x, y + 2, 23, 28);
        }
      }
    }, 2, 2);

    // 7. Weathered Wooden Cover Crates (Ascent Dice / Mid Boxes)
    const woodCrate = makeCanvas(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#8b633c'; ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? '#966d44' : '#825b36';
        ctx.fillRect(0, y + 1, w, 30);
        ctx.fillStyle = 'rgba(42,26,12,0.35)';
        ctx.fillRect(0, y, w, 2);
      }
      // Diagonal brace + heavy iron frame
      ctx.strokeStyle = '#5c3f24'; ctx.lineWidth = 18;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.beginPath(); ctx.moveTo(18, 18); ctx.lineTo(w - 18, h - 18); ctx.stroke();
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }, 1, 1);

    // 8. Golden Sandstone (Solaris Map!)
    const sandstone = makeCanvas(256, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#e9cfa0');
      g.addColorStop(0.6, '#d9b77c');
      g.addColorStop(1, '#bf985b');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 320; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(130,90,40,0.08)' : 'rgba(255,244,218,0.10)';
        ctx.fillRect((i * 67) % w, (i * 47) % h, 24, 6);
      }
    }, 1, 1);

    // 9. Striped Mediterranean Market Awning
    const awningRed = makeCanvas(128, 128, (ctx, w, h) => {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#b9382c' : '#f4e8d4';
        ctx.fillRect(x, 0, 32, h);
      }
    }, 2, 1);
    const awningBlue = makeCanvas(128, 128, (ctx, w, h) => {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#1d5d8c' : '#f4e8d4';
        ctx.fillRect(x, 0, 32, h);
      }
    }, 2, 1);

    _cachedTex = {
      plasterWarm, plasterRose, stoneWall, cobble, siteTile,
      roofTile, woodCrate, sandstone, awningRed, awningBlue
    };
    return _cachedTex;
  }

  // ==========================================================================
  // 2 HANDCRAFTED ARCHITECTURAL MAPS (NON-FUTURISTIC ASCENT ART DIRECTION!)
  // Coordinate system: X = West(-)/East(+), Y = Up, Z = North(- Def)/South(+ Atk)
  // Each wall/box: [cx, cy, cz, w, h, d, matKey, roof?]
  // Each ramp: { x, z, w, d, yLow, yHigh, dir: 'N'|'S'|'E'|'W' }
  // ==========================================================================
  const MAPS = {
    venezia: {
      id: 'venezia',
      name: 'VENEZIA',
      subtitle: 'Place vénitienne ensoleillée — Style Ascent (3 couloirs • Mid ouvert • Heaven A • Canal B)',
      skyTop: 0x3b82c4,
      skyMid: 0x8ec5e8,
      skyHorizon: 0xf7dfc0,
      fogHex: 0xebd7bc,
      fogDensity: 0.0042,
      sunColor: 0xfff0d4,
      sunPos: [48, 64, 34],
      floorMat: 'cobble',
      bounds: { minX: -40, maxX: 40, minZ: -42, maxZ: 42 },

      atkSpawns: [
        [-6, 0, 36], [-2, 0, 37], [2, 0, 37], [6, 0, 36], [0, 0, 38.5]
      ],
      defSpawns: [
        [-6, 0, -36], [-2, 0, -37], [2, 0, -37], [6, 0, -36], [0, 0, -38.5]
      ],
      sites: [
        { id: 'A', x: -27, z: -14, r: 7.5, label: 'SITE A' },
        { id: 'B', x: 27, z: -14, r: 7.5, label: 'SITE B' }
      ],
      buyLineAtkZ: 17,
      buyLineDefZ: -17,
      buyBarriers: [
        // Impenetrable full-width Buy-Phase energy barriers (ATK at Z=+17, DEF at Z=-17)
        { x: 0, y: 5.5, z: 17, w: 82, h: 11.0, d: 0.7, team: 'ATK' },
        { x: 0, y: 5.5, z: -17, w: 82, h: 11.0, d: 0.7, team: 'DEF' }
      ],
      teleporters: [],

      // Walkable Stone Ramps (Ascent A Heaven stairs + Catwalk ramp!)
      ramps: [
        { x: -16, z: -31, w: 4.5, d: 9.0, yLow: 0, yHigh: 3.0, dir: 'S' }, // Def Spawn up to A Heaven!
        { x: -11, z: 1.0, w: 3.6, d: 6.5, yLow: 0, yHigh: 1.2, dir: 'N' }  // Mid up to Catwalk step
      ],

      // Architectural Solids [cx, cy, cz, w, h, d, mat, roof?]
      solids: [
        // ---- OUTER VENETIAN PALAZZI PERIMETER WALLS (Terracotta roofed!) ----
        [0, 5.0, 43, 86, 10.0, 2.5, 'plasterWarm', true],
        [0, 5.0, -43, 86, 10.0, 2.5, 'plasterWarm', true],
        [-41, 5.0, 0, 2.5, 10.0, 88, 'plasterRose', true],
        [41, 5.0, 0, 2.5, 10.0, 88, 'plasterRose', true],

        // ---- ATTACKER SPAWN PLAZA BUILDINGS (separating A Lobby / Mid / B Lobby) ----
        [-14, 3.8, 25, 9.5, 7.6, 10.5, 'plasterWarm', true],
        [14, 3.8, 25, 9.5, 7.6, 10.5, 'plasterRose', true],

        // ---- A MAIN & SITE A ARCHITECTURE (Classic Ascent Site A!) ----
        [-15.5, 3.6, 7.5, 6.5, 7.2, 14.0, 'plasterWarm', true],  // Wall between A Main & Mid
        [-36.5, 3.6, 8.0, 6.5, 7.2, 13.0, 'stoneWall', false],   // A Main West alcove
        [-15.5, 3.4, -10.5, 4.0, 6.8, 7.0, 'plasterRose', true], // A Tree / Garden divider
        // Site A iconic Cover: Generator Pillar + Dice Crate Stack!
        [-29.5, 1.55, -13.5, 3.4, 3.1, 3.4, 'stoneWall', false], // A Generator
        [-22.5, 1.05, -10.5, 2.4, 2.1, 2.4, 'woodCrate', false], // A Dice Box
        [-22.5, 2.55, -10.5, 1.4, 1.1, 1.4, 'woodCrate', false], // Jumpable top crate!
        [-34.5, 0.95, -19.5, 2.2, 1.9, 2.2, 'woodCrate', false], // A Back-site crate
        // A HEAVEN BALCONY PLATFORM (Y = 3.0m) + Guard Parapet + Support Column
        [-24.5, 2.85, -26.5, 14.0, 0.45, 5.5, 'stoneWall', false], // Heaven Deck
        [-29.0, 3.65, -24.0, 4.5, 1.15, 0.45, 'stoneWall', false], // Heaven low wall cover
        [-31.2, 1.45, -26.5, 1.0, 2.9, 5.2, 'stoneWall', false],   // Hell West support

        // ---- MID COURTYARD LANDMARKS (Ascent Mid Piazza!) ----
        [0, 1.15, 7.0, 3.2, 2.3, 2.4, 'woodCrate', false],         // Mid Bottom cover crates
        [2.4, 0.65, 7.0, 1.5, 1.3, 1.5, 'woodCrate', false],       // Step-up crate!
        [-9.2, 0.60, -7.0, 5.0, 1.2, 10.0, 'stoneWall', false],    // Catwalk elevated deck
        [-4.5, 1.25, -14.0, 3.2, 2.5, 2.0, 'stoneWall', false],    // Mid Pizza / Arch cover
        [5.5, 1.25, -4.5, 2.6, 2.5, 2.6, 'woodCrate', false],      // Mid Tiles crate

        // ---- B MAIN, MARKET & SITE B ARCHITECTURE (Classic Ascent Site B!) ----
        [15.5, 3.6, 7.5, 6.5, 7.2, 14.0, 'plasterRose', true],     // Wall between B Main & Mid
        [36.5, 3.6, 8.0, 6.5, 7.2, 13.0, 'stoneWall', false],      // B Main East wall
        [15.5, 3.4, -10.5, 4.0, 6.8, 7.0, 'plasterWarm', true],    // B Market arch pillar
        // Site B Cover: Lane Pillar + Boathouse + Crates!
        [28.0, 1.55, -13.0, 3.2, 3.1, 3.2, 'woodCrate', false],    // B Center Crate Stack
        [21.5, 1.05, -16.5, 2.4, 2.1, 2.4, 'woodCrate', false],    // B Logs / Switch cover
        [32.5, 2.2, -23.5, 7.5, 4.4, 4.2, 'plasterWarm', true],    // B Boathouse Shelter!
        [29.5, 1.1, -6.5, 3.0, 2.2, 1.6, 'stoneWall', false],      // B Lane wall

        // ---- DEFENDER SPAWN ARCHWAY BUILDINGS ----
        [-9.2, 3.8, -26.5, 6.2, 7.6, 6.5, 'plasterWarm', true],
        [11.0, 3.8, -26.5, 9.5, 7.6, 6.5, 'plasterRose', true],

        // ---- ICONIC VENETIAN BELL TOWER (Campanile visible from anywhere on map!) ----
        [0, 11.5, -30.5, 5.2, 23.0, 5.2, 'plasterRose', true]
      ],

      // Decorative Mediterranean Landmarks (Cypress trees, awnings, fountain, clock, canals!)
      decor: [
        { type: 'fountain', x: 0, z: 29.5 },
        { type: 'clock', x: 0, y: 19.5, z: -27.8 },
        { type: 'awning', x: -19.5, y: 3.6, z: 12.0, rotY: 0, mat: 'awningRed' },
        { type: 'awning', x: 19.5, y: 3.6, z: 12.0, rotY: 0, mat: 'awningBlue' },
        { type: 'awning', x: 13.0, y: 3.6, z: -10.5, rotY: Math.PI / 2, mat: 'awningRed' },
        { type: 'cypress', x: -37, z: 34 }, { type: 'cypress', x: 37, z: 34 },
        { type: 'cypress', x: -37, z: -36 }, { type: 'cypress', x: 37, z: -36 },
        { type: 'cypress', x: -11, z: -20 }, { type: 'cypress', x: 11, z: 16 },
        { type: 'canal', x: 38.2, z: -14, w: 3.5, d: 34 },
        { type: 'arch', x: 0, y: 0, z: -17, w: 9.5, h: 6.2 }
      ],

      // Tactical AI Waypoints (Lanes to A, Mid, B!)
      waypoints: {
        A: [[-27, 24], [-27, 10], [-27, -4], [-27, -14], [-26, -24]],
        MID: [[0, 24], [0, 12], [-4, 0], [0, -10], [0, -24]],
        B: [[27, 24], [27, 10], [27, -4], [27, -14], [24, -24]]
      }
    },

    // ========================================================================
    // MAP 2 : SOLARIS — SUN-DRENCHED MEDITERRANEAN FORTRESS (BIND / BREEZE DA!)
    // Warm sandstone arches, cobalt-blue dome, bustling bazaar & 2 One-Way Portals!
    // ========================================================================
    solaris: {
      id: 'solaris',
      name: 'SOLARIS',
      subtitle: 'Forteresse méditerranéenne dorée — Portails anciens (style Bind) • Cour A • Souk B',
      skyTop: 0x1e6bb8,
      skyMid: 0x6ab4e8,
      skyHorizon: 0xfce1b6,
      fogHex: 0xf3d7b0,
      fogDensity: 0.0038,
      sunColor: 0xffe8bd,
      sunPos: [-52, 68, 28],
      floorMat: 'siteTile',
      bounds: { minX: -40, maxX: 40, minZ: -42, maxZ: 42 },

      atkSpawns: [
        [-6, 0, 36], [-2, 0, 37], [2, 0, 37], [6, 0, 36], [0, 0, 38.5]
      ],
      defSpawns: [
        [-6, 0, -36], [-2, 0, -37], [2, 0, -37], [6, 0, -36], [0, 0, -38.5]
      ],
      sites: [
        { id: 'A', x: -26, z: -12, r: 7.5, label: 'SITE A' },
        { id: 'B', x: 26, z: -12, r: 7.5, label: 'SITE B' }
      ],
      buyLineAtkZ: 16,
      buyLineDefZ: -19,
      buyBarriers: [
        { x: 0, y: 5.5, z: 16, w: 82, h: 11.0, d: 0.7, team: 'ATK' },
        { x: 0, y: 5.5, z: -19, w: 82, h: 11.0, d: 0.7, team: 'DEF' }
      ],
      // 2 WORKING ANCIENT BIND-STYLE ONE-WAY TELEPORTERS!
      teleporters: [
        { x: -13.5, z: 1.5, r: 1.8, toX: 25.0, toZ: 18.0, label: 'TP → B LONG' },
        { x: 13.5, z: -1.5, r: 1.8, toX: -25.0, toZ: 18.0, label: 'TP → A LOBBY' }
      ],

      ramps: [
        { x: 18, z: 4.5, w: 4.0, d: 7.5, yLow: 0, yHigh: 2.6, dir: 'N' },  // Up into B Hookah Window!
        { x: -15, z: -29, w: 4.2, d: 8.5, yLow: 0, yHigh: 2.8, dir: 'S' }  // Up to A Sun Terrace!
      ],

      solids: [
        // Perimeter Fortress Sandstone Walls
        [0, 5.2, 43, 86, 10.4, 2.5, 'sandstone', true],
        [0, 5.2, -43, 86, 10.4, 2.5, 'sandstone', true],
        [-41, 5.2, 0, 2.5, 10.4, 88, 'sandstone', true],
        [41, 5.2, 0, 2.5, 10.4, 88, 'sandstone', true],

        // Central Citadel Divider (creates Bind-like fast flanks + Central Bazaar)
        [0, 4.2, 0, 14.0, 8.4, 15.0, 'sandstone', true],
        [-14, 3.6, 23, 8.0, 7.2, 9.0, 'plasterWarm', true],
        [14, 3.6, 23, 8.0, 7.2, 9.0, 'plasterWarm', true],

        // Site A Courtyard (Obelisk Truck + Lamps U-Hall + Sun Terrace Heaven)
        [-27, 1.8, -11, 3.2, 3.6, 4.2, 'stoneWall', false],      // Central Obelisk / Truck cover
        [-35.5, 3.4, -12, 6.0, 6.8, 12.0, 'sandstone', true],    // A Lamps / U-Hall
        [-20.5, 1.05, -7.5, 2.5, 2.1, 2.5, 'woodCrate', false],  // A Short crate
        [-22.5, 2.65, -24.5, 13.0, 0.45, 5.2, 'sandstone', false], // A Sun Terrace Deck
        [-26.5, 3.45, -22.1, 4.8, 1.15, 0.45, 'sandstone', false], // Terrace parapet

        // Site B Market & Hookah Window
        [27, 1.6, -12, 3.8, 3.2, 3.8, 'sandstone', false],       // B Container / Bazaar Cube
        [18, 2.45, -1.8, 6.5, 0.45, 5.5, 'sandstone', false],    // B Hookah Elevated Window!
        [33.5, 1.05, -8.5, 2.4, 2.1, 2.4, 'woodCrate', false],   // B Elbow crate
        [22.5, 1.1, -19.5, 2.6, 2.2, 2.0, 'woodCrate', false],   // B Back-site crate
        [35.5, 3.6, 6.5, 6.0, 7.2, 12.0, 'plasterRose', true],   // B Long East pillar

        // Defender Arches
        [-7.5, 4.0, -27.5, 8.5, 8.0, 6.5, 'sandstone', true],
        [10.5, 4.0, -27.5, 9.5, 8.0, 6.5, 'sandstone', true]
      ],

      decor: [
        { type: 'dome', x: 0, y: 8.4, z: 0 },
        { type: 'fountain', x: 0, z: 28 },
        { type: 'awning', x: -26, y: 3.8, z: 12, rotY: 0, mat: 'awningBlue' },
        { type: 'awning', x: 26, y: 3.8, z: 12, rotY: 0, mat: 'awningRed' },
        { type: 'awning', x: 27, y: 3.8, z: -12, rotY: Math.PI / 4, mat: 'awningBlue' },
        { type: 'cypress', x: -37, z: 33 }, { type: 'cypress', x: 37, z: 33 },
        { type: 'cypress', x: -37, z: -34 }, { type: 'cypress', x: 37, z: -34 },
        { type: 'cypress', x: 0, z: -14 }, { type: 'cypress', x: 0, z: 16 },
        { type: 'arch', x: -26, y: 0, z: 15, w: 9.0, h: 6.0 },
        { type: 'arch', x: 26, y: 0, z: 15, w: 9.0, h: 6.0 }
      ],

      waypoints: {
        A: [[-26, 24], [-26, 10], [-25, -4], [-26, -12], [-24, -22]],
        MID: [[0, 22], [-11, 10], [-11, -8], [-4, -17], [0, -25]],
        B: [[26, 24], [26, 10], [25, -4], [26, -12], [24, -22]]
      }
    }
  };

  global.TBValoData = {
    SWIFTPLAY_RULES,
    WEAPONS,
    SHIELDS,
    AGENTS,
    MAPS,
    getValoTextures
  };
})(typeof window !== 'undefined' ? window : globalThis);
