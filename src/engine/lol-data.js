// ============================================================================
// TERRA BREAKER 3D v15.0 — LEAGUE OF LEGENDS 3D MOBA DATA
// 6 Iconic Champions, 24 Real MOBA Abilities (A/Z/E/R), Summoner Spells (D/F),
// 8 Iconic Shop Items & French TTS Voicelines!
// ============================================================================
(function (global) {
  'use strict';

  const CHAMPIONS = [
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
      desc: 'Épéiste agile qui fend le vent, bloque les projectiles et déchaîne des tornades dévastatrices.',
      hp: 620, hpPerLv: 92, mana: 100, ad: 64, adPerLv: 4.5, ap: 0, speed: 6.4, range: 3.0, atkSpeed: 1.05,
      voice: {
        gender: 'm', pitch: 0.92, rate: 1.04,
        selectLine: 'Ma lame et le vent ne font qu\'un. Personne ne nous arrêtera.',
        lockLine: 'Que la tempête se lève sur la Faille !'
      },
      skills: {
        q: { id: 'steel_tempest', key: 'A', name: 'Tempête d\'acier', icon: '🗡️', cd: 3.5, mana: 0, dmg: 85, range: 9.5, desc: 'Frappe d\'estoc qui projette une lame de vent en ligne droite.' },
        w: { id: 'wind_wall', key: 'Z', name: 'Mur de vent', icon: '🌬️', cd: 12, mana: 0, dmg: 0, range: 6.0, desc: 'Érige une barrière de vent qui octroie un bouclier et repousse les ennemis.' },
        e: { id: 'sweeping_blade', key: 'E', name: 'Cercle tranchant', icon: '💨', cd: 4.5, mana: 0, dmg: 75, range: 8.5, desc: 'Ruée rapide vers le curseur en infligeant des dégâts sur le passage.' },
        r: { id: 'last_breath', key: 'R', name: 'Dernier soupir', icon: '🌪️', cd: 28, mana: 0, dmg: 230, range: 11.0, desc: 'Déchaîne une tornade géante qui projette et tranche tous les ennemis dans la zone.' }
      }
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
      accent2: '#FEF08A',
      desc: 'Mage radieuse à longue portée qui immobilise ses cibles et les pulvérise d\'un laser doré.',
      hp: 560, hpPerLv: 82, mana: 420, ad: 52, adPerLv: 3.0, ap: 35, speed: 6.0, range: 9.2, atkSpeed: 0.88,
      voice: {
        gender: 'f', pitch: 1.18, rate: 1.06,
        selectLine: 'La lumière nous guidera vers la victoire !',
        lockLine: 'Prête à illuminer la Faille !'
      },
      skills: {
        q: { id: 'light_binding', key: 'A', name: 'Entrave de lumière', icon: '💫', cd: 6.5, mana: 45, dmg: 95, range: 15.0, desc: 'Sphère de lumière qui immobilise (1.4s) et blesse les ennemis.' },
        w: { id: 'prismatic_barrier', key: 'Z', name: 'Barrière prismatique', icon: '🛡️', cd: 10, mana: 50, dmg: 0, range: 8.0, desc: 'Enveloppe Lux et ses alliés proches d\'un bouclier lumineux.' },
        e: { id: 'lucent_singularity', key: 'E', name: 'Anomalie radieuse', icon: '☀️', cd: 7.5, mana: 55, dmg: 115, range: 13.5, desc: 'Zone lumineuse qui ralentit puis explose en AoE.' },
        r: { id: 'final_spark', key: 'R', name: 'Éclat final', icon: '⚡', cd: 26, mana: 90, dmg: 290, range: 26.0, desc: 'Rayon laser doré ultra-longue portée qui traverse toute la voie.' }
      }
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
      accent2: '#38BDF8',
      desc: 'Tireuse explosive qui accélère sur chaque élimination et tire des roquettes dévastatrices.',
      hp: 580, hpPerLv: 86, mana: 340, ad: 62, adPerLv: 4.8, ap: 0, speed: 6.2, range: 9.8, atkSpeed: 1.15,
      voice: {
        gender: 'f', pitch: 1.24, rate: 1.12,
        selectLine: 'Des tourelles bien alignées ? Parfait, ça fera un plus gros boum !',
        lockLine: 'Trois, deux, un… feu d\'artifice !'
      },
      skills: {
        q: { id: 'zap', key: 'A', name: 'Zap !', icon: '⚡', cd: 5.5, mana: 40, dmg: 105, range: 16.0, desc: 'Rayon électrique rapide qui ralentit l\'ennemi touché.' },
        w: { id: 'chomp', key: 'Z', name: 'Pyromâcheurs', icon: '💣', cd: 11, mana: 45, dmg: 90, range: 10.5, desc: 'Lance une zone de pièges explosifs qui immobilisent l\'ennemi.' },
        e: { id: 'fishbones', key: 'E', name: 'Roquette Poiscaille', icon: '💥', cd: 6.0, mana: 35, dmg: 120, range: 14.0, desc: 'Tire une roquette explosive infligeant des dégâts de zone.' },
        r: { id: 'super_mega_rocket', key: 'R', name: 'Super Méga Roquette !', icon: '🚀', cd: 30, mana: 85, dmg: 310, range: 32.0, desc: 'Missile géant global qui explose violemment à l\'impact.' }
      }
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
      desc: 'Mage agile qui charme ses proies, projette son orbe spirituel et enchaîne les ruées.',
      hp: 585, hpPerLv: 85, mana: 390, ad: 54, adPerLv: 3.2, ap: 38, speed: 6.35, range: 8.8, atkSpeed: 0.94,
      voice: {
        gender: 'f', pitch: 1.10, rate: 1.02,
        selectLine: 'Ne vous fiez pas aux apparences… mon charme est fatal.',
        lockLine: 'Dansons sous la lumière des esprits !'
      },
      skills: {
        q: { id: 'orb_deception', key: 'A', name: 'Orbe d\'illusion', icon: '🔮', cd: 5.0, mana: 45, dmg: 110, range: 14.5, desc: 'Lance un orbe magique qui traverse et blesse tous les ennemis.' },
        w: { id: 'fox_fire', key: 'Z', name: 'Lucioles', icon: '🔥', cd: 6.5, mana: 35, dmg: 95, range: 9.0, desc: 'Boost de vitesse + 3 flammes qui frappent les ennemis proches.' },
        e: { id: 'charm', key: 'E', name: 'Charme', icon: '💘', cd: 8.5, mana: 55, dmg: 85, range: 14.0, desc: 'Baiser envoûtant qui étourdit (1.5s) et affaiblit la cible.' },
        r: { id: 'spirit_rush', key: 'R', name: 'Assaut spirituel', icon: '✨', cd: 25, mana: 80, dmg: 225, range: 11.5, desc: 'Ruée spirituelle qui projette 3 traits d\'énergie dévastateurs.' }
      }
    },
    {
      id: 'garen',
      name: 'GAREN',
      title: 'La Force de Demacia',
      role: 'MASTODONTE',
      roleIcon: '🛡️',
      region: 'Demacia',
      icon: '⚔️',
      color: '#3B82F6',
      accent2: '#FBBF24',
      desc: 'Guerrier blindé inarrêtable qui tourbillonne dans la mêlée et exécute avec une épée géante.',
      hp: 710, hpPerLv: 108, mana: 0, ad: 68, adPerLv: 5.0, ap: 0, speed: 6.15, range: 3.1, atkSpeed: 0.95,
      voice: {
        gender: 'm', pitch: 0.80, rate: 0.96,
        selectLine: 'Pour Demacia ! Mon épée et mon cœur ne failliront jamais !',
        lockLine: 'Justice sera rendue !'
      },
      skills: {
        q: { id: 'decisive_strike', key: 'A', name: 'Coup décisif', icon: '⚡', cd: 6.0, mana: 0, dmg: 105, range: 5.0, desc: 'Sprint fulgurant (+40% vitesse) et frappe lourde.' },
        w: { id: 'courage', key: 'Z', name: 'Courage', icon: '🛡️', cd: 11.0, mana: 0, dmg: 0, range: 0, desc: 'Gagne un puissant bouclier doré qui absorbe les dégâts.' },
        e: { id: 'judgment', key: 'E', name: 'Jugement', icon: '🌀', cd: 7.0, mana: 0, dmg: 145, range: 4.8, desc: 'Tourbillon d\'épée dévastateur infligeant des dégâts de zone.' },
        r: { id: 'demacian_justice', key: 'R', name: 'Justice de Demacia', icon: '🗡️', cd: 28, mana: 0, dmg: 280, range: 9.5, desc: 'Invoque une épée dorée géante du ciel pour exécuter la cible.' }
      }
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
      desc: 'Ninja des ombres mortel capable de se téléporter, lancer des shurikens et exécuter en un éclair.',
      hp: 605, hpPerLv: 90, mana: 200, ad: 67, adPerLv: 4.9, ap: 0, speed: 6.45, range: 3.2, atkSpeed: 1.08,
      voice: {
        gender: 'm', pitch: 0.76, rate: 0.98,
        selectLine: 'La lame invisible est toujours la plus mortelle.',
        lockLine: 'Embrassez les ténèbres…'
      },
      skills: {
        q: { id: 'razor_shuriken', key: 'A', name: 'Shuriken-rasoir', icon: '✴️', cd: 4.5, mana: 35, dmg: 100, range: 14.0, desc: 'Projette un shuriken acéré à haute vitesse.' },
        w: { id: 'living_shadow', key: 'Z', name: 'Ombre vivante', icon: '🌑', cd: 10.0, mana: 30, dmg: 45, range: 10.5, desc: 'Téléportation instantanée dans un nuage d\'ombres.' },
        e: { id: 'shadow_slash', key: 'E', name: 'Taillade des ombres', icon: '⚔️', cd: 4.0, mana: 25, dmg: 90, range: 4.8, desc: 'Frappe circulaire immédiate qui ralentit les ennemis proches.' },
        r: { id: 'death_mark', key: 'R', name: 'Marque de la mort', icon: '💀', cd: 26, mana: 0, dmg: 270, range: 11.5, desc: 'Fonce sur la zone cible et fait exploser la Marque des Ombres.' }
      }
    }
  ];

  const SHOP_ITEMS = [
    { id: 'doran_blade', name: 'Lame de Doran', icon: '🗡️', cost: 450, ad: 12, hp: 80, desc: '+12 AD • +80 PV' },
    { id: 'boots_swift', name: 'Bottes de célérité', icon: '👢', cost: 600, speed: 1.0, hp: 40, desc: '+1.0 Vitesse • +40 PV' },
    { id: 'trinity', name: 'Force de la Trinité', icon: '🔱', cost: 1400, ad: 28, hp: 180, speed: 0.45, desc: '+28 AD • +180 PV • +Vitesse' },
    { id: 'infinity_edge', name: 'Lame d\'infini', icon: '⚔️', cost: 1800, ad: 52, desc: '+52 AD (Dégâts massifs)' },
    { id: 'rabadon', name: 'Coiffe de Rabadon', icon: '🎩', cost: 1800, ap: 75, desc: '+75 Puissance des Sorts' },
    { id: 'warmog', name: 'Armure de Warmog', icon: '🛡️', cost: 1500, hp: 420, desc: '+420 PV max + Régénération' },
    { id: 'zhonya', name: 'Sablier de Zhonya', icon: '⏳', cost: 1350, ap: 45, hp: 160, desc: '+45 AP • +160 PV' },
    { id: 'guardian', name: 'Ange gardien', icon: '🪽', cost: 1600, ad: 32, hp: 220, desc: '+32 AD • +220 PV' }
  ];

  global.TBLolData = { CHAMPIONS, SHOP_ITEMS };
})(typeof window !== 'undefined' ? window : globalThis);
