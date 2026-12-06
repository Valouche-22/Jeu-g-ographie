// ============================================================================
// TERRA BREAKER 3D v16.0 — LEAGUE OF LEGENDS PARTIE RAPIDE 3D DATA
// 7 Iconic Champions (ZIGGS, YASUO, LUX, JINX, AHRI, GAREN, ZED),
// 28 Authentic MOBA Abilities (A/Z/E/R), Summoner Spells (D Flash / F Heal),
// 18 Rebuilt LoL Shop Items (Départ, Bottes, AD, AP, Tank, Consommables)!
// ============================================================================
(function (global) {
  'use strict';

  const CHAMPIONS = [
    {
      id: 'ziggs',
      name: 'ZIGGS',
      title: 'Expert des Hexplosifs',
      role: 'MAGE',
      roleIcon: '💣',
      region: 'Zaun',
      icon: '💣',
      color: '#F97316',
      accent2: '#FACC15',
      ranged: true,
      projCol: '#FB923C',
      desc: "Yordle génial obsédé par les explosions ! Il harcèle à très longue portée, détruit les tourelles affaiblies avec sa Charge explosive et rase les teamfights avec sa Méga-bombe infernale.",
      stats: { hp: 575, hpL: 92, mana: 480, manaL: 34, mpRegen: 8, ad: 55, adL: 3.1, armor: 22, armorL: 4.4, mr: 30, mrL: 1.3, as: 0.68, asL: 2.0, ms: 7.9, range: 13.0 },
      voice: {
        gender: 'm', pitch: 1.42, rate: 1.16,
        selectLine: "Hé hé ! Quelqu'un a commandé une grosse explosion ?",
        lockLine: "Mèche allumée ! Tout le monde aux abris, ça va péter !"
      },
      skills: {
        q: { key: 'A', name: 'Bombe rebondissante', icon: '💣', type: 'aoe', arc: true, range: 21, radius: 4.0, delay: 0.48, cd: 4.5, mana: 45, base: 95, per: 42, apR: 0.68, dmgType: 'magic', desc: 'Lance une bombe en cloche qui rebondit et explose en zone.' },
        w: { key: 'Z', name: 'Charge explosive', icon: '💥', type: 'satchel', arc: true, range: 16, radius: 4.6, delay: 0.35, cd: 13, mana: 60, base: 80, per: 35, apR: 0.52, dmgType: 'magic', cc: { knockback: 7.5 }, turretExec: 0.30, desc: 'Repousse les ennemis, propulse Ziggs si proche et exécute les tourelles sous 30% PV !' },
        e: { key: 'E', name: 'Mines Hexplosives', icon: '🧨', type: 'mines', range: 17, radius: 5.2, count: 8, cd: 14, mana: 65, base: 52, per: 24, apR: 0.34, dmgType: 'magic', cc: { slow: 0.42, dur: 1.8 }, desc: 'Disperse 8 mines au sol qui explosent au contact et ralentissent.' },
        r: { key: 'R', name: 'Méga-bombe infernale', icon: '☄️', type: 'aoe', arc: true, range: 65, radius: 9.5, delay: 1.15, cd: 55, mana: 95, base: 290, per: 135, apR: 1.05, dmgType: 'magic', desc: 'Bombe géante à portée quasi-globale qui dévaste toute une zone !' }
      },
      build: ['anneau_doran', 'potion', 'bottes_sorcier', 'luden', 'rabadon', 'zhonya', 'vide', 'banshee']
    },
    {
      id: 'yasuo',
      name: 'YASUO',
      title: 'Le Disgracié',
      role: 'COMBATTANT',
      roleIcon: '⚔️',
      region: 'Ionia',
      icon: '🌪️',
      color: '#38BDF8',
      accent2: '#E0F2FE',
      ranged: false,
      desc: "Épéiste agile d'Ionia qui tranche à travers les vagues de sbires, bloque les assauts d'un Mur de vent et déchaîne son Dernier soupir.",
      stats: { hp: 640, hpL: 105, mana: 0, manaL: 0, mpRegen: 0, ad: 64, adL: 3.6, armor: 32, armorL: 4.6, mr: 32, mrL: 1.5, as: 0.72, asL: 2.8, ms: 8.2, range: 3.2 },
      voice: {
        gender: 'm', pitch: 0.90, rate: 1.02,
        selectLine: 'Le vent tourne… et ma lame est prête.',
        lockLine: 'Suis le vent, mais surveille tes arrières !'
      },
      skills: {
        q: { key: 'A', name: "Tempête d'acier", icon: '🗡️', type: 'line', range: 9.2, width: 2.3, delay: 0, cd: 3.5, mana: 0, base: 45, per: 28, adR: 1.02, dmgType: 'phys', desc: 'Estoc rapide qui transperce tous les ennemis en ligne.' },
        w: { key: 'Z', name: 'Mur de vent', icon: '🌬️', type: 'shield', base: 110, per: 45, adR: 0.45, dur: 3.2, cd: 14, mana: 0, desc: 'Érige une barrière de vent qui octroie un bouclier puissant.' },
        e: { key: 'E', name: 'Cercle tranchant', icon: '💨', type: 'dash', range: 9.5, radius: 3.4, base: 70, per: 24, adR: 0.55, dmgType: 'phys', cd: 6.0, mana: 0, desc: 'Ruée éclair vers le curseur en tranchant les ennemis.' },
        r: { key: 'R', name: 'Dernier soupir', icon: '🌪️', type: 'self_aoe', radius: 7.5, base: 220, per: 115, adR: 1.15, dmgType: 'phys', cc: { stun: 1.1 }, cd: 52, mana: 0, desc: 'Cyclone dévastateur qui étourdit et tranche tous les ennemis autour.' }
      },
      build: ['lame_doran', 'potion', 'jambieres', 'kraken', 'infini', 'soif_sang', 'ange_gardien', 'sterak']
    },
    {
      id: 'lux',
      name: 'LUX',
      title: 'La Dame de lumière',
      role: 'MAGE',
      roleIcon: '✨',
      region: 'Demacia',
      icon: '🌟',
      color: '#FACC15',
      accent2: '#FFFFFF',
      ranged: true,
      projCol: '#FDE047',
      desc: "Mage radieuse à très longue portée qui immobilise ses adversaires et balaie la voie entière d'un Éclat final doré.",
      stats: { hp: 565, hpL: 90, mana: 500, manaL: 34, mpRegen: 8, ad: 54, adL: 3.2, armor: 21, armorL: 4.3, mr: 30, mrL: 1.3, as: 0.67, asL: 1.6, ms: 7.8, range: 12.8 },
      voice: {
        gender: 'f', pitch: 1.16, rate: 1.05,
        selectLine: 'La lumière nous guidera vers la victoire !',
        lockLine: 'Prête à illuminer la Faille !'
      },
      skills: {
        q: { key: 'A', name: 'Entrave de lumière', icon: '💫', type: 'skillshot', range: 22, speed: 34, width: 1.4, base: 90, per: 45, apR: 0.62, dmgType: 'magic', cc: { stun: 1.5 }, cd: 9.5, mana: 50, desc: 'Sphère de lumière qui immobilise le premier ennemi touché.' },
        w: { key: 'Z', name: 'Barrière prismatique', icon: '🛡️', type: 'shield', allies: true, radius: 11, base: 75, per: 35, apR: 0.40, dur: 3.2, cd: 13, mana: 55, desc: 'Bouclier lumineux sur Lux et ses alliés proches.' },
        e: { key: 'E', name: 'Anomalie radieuse', icon: '☀️', type: 'aoe', range: 20, radius: 5.2, delay: 0.42, base: 80, per: 42, apR: 0.65, dmgType: 'magic', cc: { slow: 0.4, dur: 2.0 }, cd: 8.5, mana: 65, desc: 'Zone lumineuse qui explose et ralentit les ennemis.' },
        r: { key: 'R', name: 'Éclat final', icon: '⚡', type: 'line', range: 58, width: 3.8, delay: 0.75, base: 310, per: 125, apR: 0.95, dmgType: 'magic', cd: 48, mana: 95, desc: 'Gigantesque laser doré qui traverse toute la voie !' }
      },
      build: ['anneau_doran', 'potion', 'bottes_sorcier', 'luden', 'rabadon', 'zhonya', 'vide', 'banshee']
    },
    {
      id: 'jinx',
      name: 'JINX',
      title: 'La Gâchette folle',
      role: 'TIREUSE',
      roleIcon: '🎯',
      region: 'Zaun',
      icon: '🚀',
      color: '#EC4899',
      accent2: '#22D3EE',
      ranged: true,
      projCol: '#F472B6',
      desc: "Tireuse explosive de Zaun qui mitraille en rafale, piège ses cibles et tire sa Super Méga Roquette à travers toute la carte.",
      stats: { hp: 590, hpL: 95, mana: 380, manaL: 28, mpRegen: 7, ad: 63, adL: 3.7, armor: 26, armorL: 4.5, mr: 30, mrL: 1.3, as: 0.70, asL: 3.5, ms: 7.9, range: 13.2 },
      voice: {
        gender: 'f', pitch: 1.24, rate: 1.14,
        selectLine: "Des tourelles bien alignées ? Parfait, ça fera un plus gros boum !",
        lockLine: "Trois, deux, un… feu d'artifice !"
      },
      skills: {
        q: { key: 'A', name: 'Flip Flap ! (Cadence)', icon: '⚡', type: 'buff', asBuff: 0.48, asPer: 0.12, dur: 4.5, cd: 10, mana: 30, desc: '+48% de vitesse d’attaque pendant 4,5 secondes.' },
        w: { key: 'Z', name: 'Zap !', icon: '🎯', type: 'skillshot', range: 26, speed: 44, width: 1.2, base: 50, per: 45, adR: 1.25, dmgType: 'phys', cc: { slow: 0.5, dur: 1.6 }, cd: 7.5, mana: 45, desc: 'Rayon électrique longue portée qui ralentit fortement.' },
        e: { key: 'E', name: 'Pyromâcheurs !', icon: '💣', type: 'aoe', arc: true, range: 15, radius: 4.2, delay: 0.45, base: 70, per: 40, apR: 0.5, dmgType: 'magic', cc: { stun: 1.3 }, cd: 15, mana: 65, desc: 'Lance des pièges qui explosent et immobilisent les ennemis.' },
        r: { key: 'R', name: 'Super Méga Roquette !', icon: '🚀', type: 'skillshot', range: 160, speed: 50, width: 2.6, explode: 6.5, base: 270, per: 150, adR: 0.95, dmgType: 'phys', cd: 58, mana: 95, desc: 'Missile géant global qui explose sur le premier champion touché !', champOnly: true }
      },
      build: ['lame_doran', 'potion', 'jambieres', 'kraken', 'infini', 'danseur', 'soif_sang', 'ange_gardien']
    },
    {
      id: 'ahri',
      name: 'AHRI',
      title: 'Le Renard à neuf queues',
      role: 'ASSASSIN MAGE',
      roleIcon: '🦊',
      region: 'Ionia',
      icon: '🔮',
      color: '#A855F7',
      accent2: '#F472B6',
      ranged: true,
      projCol: '#C084FC',
      desc: "Mage agile d'Ionia qui charme ses proies, projette son orbe spirituel transperçant et enchaîne les ruées.",
      stats: { hp: 585, hpL: 92, mana: 430, manaL: 32, mpRegen: 8, ad: 54, adL: 3.2, armor: 22, armorL: 4.4, mr: 30, mrL: 1.3, as: 0.68, asL: 2.0, ms: 8.0, range: 12.2 },
      voice: {
        gender: 'f', pitch: 1.10, rate: 1.03,
        selectLine: 'Ne vous fiez pas aux apparences… mon charme est fatal.',
        lockLine: 'Dansons sous la lumière des esprits !'
      },
      skills: {
        q: { key: 'A', name: "Orbe d'illusion", icon: '🔮', type: 'skillshot', range: 21, speed: 34, width: 1.5, pierce: true, base: 95, per: 42, apR: 0.68, dmgType: 'magic', desc: 'Orbe magique qui transperce tous les ennemis sur sa trajectoire.' },
        w: { key: 'Z', name: 'Lucioles', icon: '🔥', type: 'self_aoe', radius: 7.5, base: 75, per: 32, apR: 0.45, msBuff: 0.30, dur: 2.2, dmgType: 'magic', cd: 6.5, mana: 35, desc: 'Accélération + 3 flammes qui frappent les ennemis proches.' },
        e: { key: 'E', name: 'Charme', icon: '💘', type: 'skillshot', range: 21, speed: 35, width: 1.3, base: 85, per: 38, apR: 0.55, dmgType: 'magic', cc: { stun: 1.5 }, cd: 9.5, mana: 55, desc: 'Baiser envoûtant qui étourdit la cible.' },
        r: { key: 'R', name: 'Assaut spirituel', icon: '✨', type: 'dash', range: 12, radius: 6.5, base: 200, per: 90, apR: 0.75, dmgType: 'magic', cd: 48, mana: 85, desc: 'Ruée spirituelle libérant une salve d’énergie autour d’Ahri.' }
      },
      build: ['anneau_doran', 'potion', 'bottes_sorcier', 'luden', 'rabadon', 'zhonya', 'vide', 'banshee']
    },
    {
      id: 'garen',
      name: 'GAREN',
      title: 'La Force de Demacia',
      role: 'COLOSSE',
      roleIcon: '🛡️',
      region: 'Demacia',
      icon: '⚔️',
      color: '#3B82F6',
      accent2: '#FBBF24',
      ranged: false,
      desc: "Guerrier blindé inarrêtable de Demacia qui tourbillonne dans la mêlée et exécute les cibles affaiblies d'une épée géante tombée du ciel.",
      stats: { hp: 700, hpL: 115, mana: 0, manaL: 0, mpRegen: 0, ad: 68, adL: 4.6, armor: 36, armorL: 4.8, mr: 32, mrL: 1.6, as: 0.66, asL: 3.0, ms: 8.1, range: 3.3 },
      voice: {
        gender: 'm', pitch: 0.78, rate: 0.96,
        selectLine: 'Pour Demacia ! Mon épée et mon cœur ne failliront jamais !',
        lockLine: 'Justice sera rendue sur la Faille !'
      },
      skills: {
        q: { key: 'A', name: 'Coup décisif', icon: '⚡', type: 'empower', base: 45, per: 32, adR: 0.55, msBuff: 0.36, dur: 2.6, cc: { slow: 0.35, dur: 1.5 }, cd: 7.5, mana: 0, desc: 'Sprint fulgurant (+36% vitesse) et prochaine frappe renforcée.' },
        w: { key: 'Z', name: 'Courage', icon: '🛡️', type: 'shield', base: 130, per: 55, hpR: 0.09, dur: 3.5, cd: 15, mana: 0, desc: 'Puissant bouclier doré basé sur les PV max.' },
        e: { key: 'E', name: 'Jugement', icon: '🌀', type: 'self_aoe', radius: 5.5, base: 130, per: 48, adR: 1.1, dmgType: 'phys', cd: 8.0, mana: 0, desc: 'Tourbillon d’épée dévastateur en zone.' },
        r: { key: 'R', name: 'Justice de Demacia', icon: '🗡️', type: 'execute', range: 10, base: 190, per: 160, missingR: 0.28, dmgType: 'true', cd: 62, mana: 0, desc: 'Épée dorée céleste : dégâts bruts + 28% des PV manquants !' }
      },
      build: ['bouclier_doran', 'potion', 'coques_acier', 'trinite', 'sterak', 'warmog', 'cotte_epines', 'ange_gardien']
    },
    {
      id: 'zed',
      name: 'ZED',
      title: 'Le Maître des ombres',
      role: 'ASSASSIN',
      roleIcon: '🥷',
      region: 'Ionia',
      icon: '🌑',
      color: '#EF4444',
      accent2: '#94A3B8',
      ranged: false,
      desc: "Ninja des ombres mortel capable de se téléporter, lancer des shurikens perforants et exécuter en un éclair avec sa Marque de la mort.",
      stats: { hp: 620, hpL: 100, mana: 200, manaL: 0, mpRegen: 24, ad: 66, adL: 3.8, armor: 32, armorL: 4.7, mr: 32, mrL: 1.5, as: 0.68, asL: 3.3, ms: 8.25, range: 3.2 },
      voice: {
        gender: 'm', pitch: 0.74, rate: 0.97,
        selectLine: 'La lame invisible est toujours la plus mortelle.',
        lockLine: 'Embrassez les ténèbres… la chasse commence.'
      },
      skills: {
        q: { key: 'A', name: 'Shuriken-rasoir', icon: '✴️', type: 'skillshot', range: 19, speed: 38, width: 1.25, pierce: true, base: 85, per: 42, adR: 0.95, dmgType: 'phys', cd: 5.5, mana: 40, desc: 'Shuriken acéré qui transperce tous les ennemis.' },
        w: { key: 'Z', name: 'Ombre vivante', icon: '🌑', type: 'blink', range: 11.5, cd: 12, mana: 30, desc: 'Téléportation instantanée dans un nuage d’ombres.' },
        e: { key: 'E', name: 'Taillade des ombres', icon: '⚔️', type: 'self_aoe', radius: 4.8, base: 75, per: 28, adR: 0.75, dmgType: 'phys', cc: { slow: 0.35, dur: 1.5 }, cd: 4.5, mana: 30, desc: 'Taillade circulaire immédiate qui ralentit.' },
        r: { key: 'R', name: 'Marque de la mort', icon: '💀', type: 'execute', blink: true, range: 13, base: 185, per: 110, adR: 1.2, dmgType: 'phys', cd: 56, mana: 0, desc: 'Apparaît derrière un champion ennemi et fait exploser la Marque.' }
      },
      build: ['lame_doran', 'potion', 'coques_acier', 'youmuu', 'trinite', 'infini', 'soif_sang', 'ange_gardien']
    }
  ];

  // 18 COMPLETELY REBUILT ICONIC LEAGUE OF LEGENDS ITEMS (REAL STATS + CATEGORIES!)
  const ITEMS = [
    // Consommables & Départ
    { id: 'potion', name: 'Potion de soin', icon: '🧪', cost: 50, cat: 'Départ', consumable: true, desc: 'Rend 180 PV rapidement (touche [1]). Max 5.' },
    { id: 'lame_doran', name: 'Lame de Doran', icon: '🗡️', cost: 450, cat: 'Départ', ad: 12, hp: 90, ls: 4 },
    { id: 'anneau_doran', name: 'Anneau de Doran', icon: '💍', cost: 400, cat: 'Départ', ap: 22, hp: 80, mana: 120 },
    { id: 'bouclier_doran', name: 'Bouclier de Doran', icon: '🛡️', cost: 450, cat: 'Départ', hp: 150, armor: 8, mr: 8 },
    // Bottes
    { id: 'jambieres', name: 'Jambières du berzerker', icon: '⚡', cost: 1000, cat: 'Bottes', ms: 0.95, as: 35 },
    { id: 'bottes_sorcier', name: 'Chaussures de sorcier', icon: '🔮', cost: 1000, cat: 'Bottes', ms: 0.95, ap: 32 },
    { id: 'coques_acier', name: "Coques en acier", icon: '🥾', cost: 1000, cat: 'Bottes', ms: 0.95, armor: 30, mr: 15 },
    // Dégâts d'Attaque (AD)
    { id: 'trinite', name: 'Force de la Trinité', icon: '🔱', cost: 2600, cat: 'AD', ad: 42, hp: 280, as: 28, ms: 0.35, haste: 20 },
    { id: 'infini', name: "Lame d'infini", icon: '⚔️', cost: 2900, cat: 'AD', ad: 80 },
    { id: 'kraken', name: 'Tueur de krakens', icon: '🏹', cost: 2600, cat: 'AD', ad: 45, as: 40, ms: 0.35 },
    { id: 'soif_sang', name: 'Soif-de-sang', icon: '🩸', cost: 2700, cat: 'AD', ad: 60, ls: 18 },
    { id: 'youmuu', name: 'Lame spectre de Youmuu', icon: '👻', cost: 2500, cat: 'AD', ad: 58, ms: 0.65, haste: 15 },
    { id: 'danseur', name: 'Danseur fantôme', icon: '🌪️', cost: 2400, cat: 'AD', as: 55, ms: 0.55 },
    // Puissance des Sorts (AP)
    { id: 'luden', name: 'Compagnon de Luden', icon: '📘', cost: 2600, cat: 'AP', ap: 95, mana: 350, haste: 20 },
    { id: 'rabadon', name: 'Coiffe de Rabadon', icon: '🎩', cost: 3100, cat: 'AP', ap: 140 },
    { id: 'zhonya', name: 'Sablier de Zhonya', icon: '⏳', cost: 2600, cat: 'AP', ap: 85, armor: 48, haste: 15 },
    { id: 'vide', name: 'Bâton du Vide', icon: '🪄', cost: 2500, cat: 'AP', ap: 105 },
    { id: 'banshee', name: 'Voile de la banshee', icon: '🧣', cost: 2600, cat: 'AP', ap: 80, mr: 52, hp: 220 },
    // Défense / Tank
    { id: 'warmog', name: 'Armure de Warmog', icon: '❤️‍🔥', cost: 2600, cat: 'Défense', hp: 850, ms: 0.35 },
    { id: 'cotte_epines', name: 'Cotte épineuse', icon: '🪨', cost: 2500, cat: 'Défense', hp: 420, armor: 70 },
    { id: 'sterak', name: 'Gage de Sterak', icon: '🥊', cost: 2700, cat: 'Défense', ad: 45, hp: 420 },
    { id: 'ange_gardien', name: 'Ange gardien', icon: '🪽', cost: 2700, cat: 'Défense', ad: 48, armor: 45, hp: 200 }
  ];

  const STAT_LABELS = {
    ad: 'AD', ap: 'AP', hp: 'PV', mana: 'Mana', armor: 'Armure', mr: 'RM',
    as: '% Vit. Atq', ms: 'Vit.', haste: 'Accél.', ls: '% Vol de vie'
  };
  for (const it of ITEMS) {
    if (it.desc) continue;
    it.desc = Object.keys(STAT_LABELS)
      .filter((k) => it[k])
      .map((k) => `+${k === 'ms' ? Math.round(it[k] * 40) : it[k]} ${STAT_LABELS[k]}`)
      .join(' • ');
  }

  const ITEM_CATS = ['Tous', 'Départ', 'Bottes', 'AD', 'AP', 'Défense'];

  global.TBLolData = { CHAMPIONS, ITEMS, ITEM_CATS };
})(typeof window !== 'undefined' ? window : globalThis);
