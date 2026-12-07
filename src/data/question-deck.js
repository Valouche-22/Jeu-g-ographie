// ============================================================================
// TERRA BREAKER 3D v18.0 — 6 ICONIC GEOGRAPHY GAME MODES + FLIGHT ROUTES +
// DAILY SEEDED WORLD CHALLENGE + FULL 1,400+ NON-REPEATING CHALLENGE CATALOG!
// (Valorant & LoL spinoff configs preserved behind ENABLE_SPINOFF_MODES = false)
// ============================================================================
(function (global) {
  'use strict';

  const ENABLE_SPINOFF_MODES = false;

  const ALL_MODE_CATEGORIES = [
    { id: 'all', label: '🌍 Les 6 Modes Principaux' },
    { id: 'tactical', label: '🎯 Valorant & LoL' }
  ];
  const MODE_CATEGORIES = ENABLE_SPINOFF_MODES
    ? ALL_MODE_CATEGORIES
    : ALL_MODE_CATEGORIES.filter((c) => c.id !== 'tactical');

  const REGION_FILTERS = [
    { id: 'ALL', label: 'Monde entier' },
    { id: 'Europe', label: 'Europe' },
    { id: 'Afrique', label: 'Afrique' },
    { id: 'Asie', label: 'Asie' },
    { id: 'Amérique du Nord', label: 'Am. du Nord' },
    { id: 'Amérique du Sud', label: 'Am. du Sud' },
    { id: 'Moyen-Orient', label: 'Moyen-Orient' },
    { id: 'Océanie', label: 'Océanie' }
  ];

  const DIFF_FILTERS = [
    { id: 'ALL', label: 'Toutes' },
    { id: 'EASY', label: 'Accessible' },
    { id: 'HARD', label: 'Expert' }
  ];

  // THE 6 RADICALLY DIFFERENT CORE GEOGRAPHY MODES OF TERRA BREAKER 3D v18.0!
  const ALL_GAME_MODES = [
    {
      id: 'grand_tour',
      category: 'all',
      icon: '✈️',
      name: 'GRAND TOUR MONDIAL',
      tag: 'ROUTE 3D • MIX ULTIME',
      shortDesc: 'Reliez le monde sur le globe 3D avec une route aérienne dorée persistante ! Pays, drapeaux HD, photos, capitales, énigmes & vols longue distance.',
      accent: '#38BDF8',
      ruleType: 'tour',
      defaultDuration: 15
    },
    {
      id: 'chasse',
      category: 'all',
      icon: '🧭',
      name: 'CHASSE AU TRÉSOR 3D',
      tag: '5 SONDES • CHAUD/FROID',
      shortDesc: 'Traquez un lieu secret grâce à 5 sondes radar ! Chaque clic révèle la température (🧊→🔥→🌋), la distance et la boussole directionnelle 3D.',
      accent: '#FACC15',
      ruleType: 'hunt',
      defaultDuration: 24
    },
    {
      id: 'survival',
      category: 'all',
      icon: '💀',
      name: 'SURVIE BATTLE ROYALE',
      tag: '6 000 HP • SIPHON',
      shortDesc: 'Démarrez à 6 000 HP. L\'erreur inflige des dégâts amplifiés par la Zone Solaire… mais un tir Plein Centre vous soigne de +400 HP !',
      accent: '#F43F8E',
      ruleType: 'survival',
      defaultDuration: 15
    },
    {
      id: 'duel',
      category: 'all',
      icon: '⚡',
      name: 'DUEL ESPORT',
      tag: 'TOURNOI • COMPAS & EMP',
      shortDesc: 'Format tournoi manches gagnantes (premier à 5). Le plus précis gagne la manche. Utilisez vos 5 pouvoirs tactiques dont le Compas Orbital !',
      accent: '#CCFF00',
      ruleType: 'duel',
      defaultDuration: 14
    },
    {
      id: 'geophoto',
      category: 'all',
      icon: '📸',
      name: 'EXPLORATEUR PHOTO',
      tag: '100 % VISUEL • HD',
      shortDesc: 'Aucun nom affiché ! Reconnaissez monuments mythiques, merveilles naturelles, silhouettes et drapeaux HD uniquement à l\'œil nu (+500 pts Œil de Lynx).',
      accent: '#FF8A3D',
      ruleType: 'photo',
      defaultDuration: 16
    },
    {
      id: 'blitz',
      category: 'all',
      icon: '🔥',
      name: 'BLITZ SURCHARGE',
      tag: '8 SEC • OVERDRIVE ×4',
      shortDesc: 'Adrénaline pure : 8 secondes par défi, multiplicateur Overdrive jusqu\'à ×4 en série, et +2s de surcharge bonus sur la manche suivante à chaque Bullseye !',
      accent: '#FF3B30',
      ruleType: 'blitz',
      defaultDuration: 8
    },
    {
      id: 'missile',
      category: 'all',
      icon: '🚀',
      name: 'FRAPPE MISSILE 3D',
      tag: '1V1 MONDE OUVERT • VILLAGES',
      shortDesc: 'Monde ouvert 3D ensoleillé : maîtrisez l\'inertie et les appels/contre-appels entre collines, rivière, pont et hameaux pour raser les 5 grands bâtiments du mini-village ennemi !',
      accent: '#FF7A1A',
      ruleType: 'missile',
      defaultDuration: 15
    },
    // Preserved spinoff modes (hidden when ENABLE_SPINOFF_MODES = false)
    {
      id: 'valorant',
      category: 'geo',
      icon: '🎯',
      name: 'VALORANT • VÉLOCITÉ',
      tag: 'FPS 3D • 1V1→5V5',
      shortDesc: 'FPS tactique 3D (style Ascent) : pose du Spike, 16 armes, 10 agents & 2 maps (PC & Mobile).',
      accent: '#FF4655',
      ruleType: 'valorant',
      defaultDuration: 15
    },
    {
      id: 'lol',
      category: 'tactical',
      icon: '⚔️',
      name: 'LEAGUE OF LEGENDS • 3D',
      tag: 'MOBA 3D • 1V1→5V5',
      shortDesc: 'Partie Rapide 3D sur la Faille (3 voies + Dragon + Baron + Ziggs).',
      accent: '#C89B3C',
      ruleType: 'lol',
      defaultDuration: 15
    }
  ];

  const DIFF_LABELS = {
    1: { label: 'FACILE', mult: '×1.0', color: '#CCFF00' },
    2: { label: 'MOYEN', mult: '×1.35', color: '#FFB800' },
    3: { label: 'DIFFICILE', mult: '×1.85', color: '#FF6B2B' },
    4: { label: 'EXPERT', mult: '×2.5', color: '#F43F8E' }
  };

  // Seeded PRNG (Mulberry32) for deterministic Daily World Challenge!
  function seededRng(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6D2B79F5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  class QuestionDeck {
    constructor(worldMap) {
      this.worldMap = worldMap;
      this.seenIds = new Set();
      this.recentCountryIds = [];
      this.recentTypes = [];
      this.catalog = this._buildCatalog();
    }

    _buildCatalog() {
      const items = [];
      const countries = global.TBCountries.LIST;
      const byId = global.TBCountries.BY_ID;

      // 1) Countries
      for (const c of countries) {
        items.push({
          uid: `country:${c.id}`,
          type: 'COUNTRY',
          typeLabel: 'PAYS MYSTÈRE',
          targetType: 'country',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: c.name,
          promptSub: c.diff === 1 ? c.region : 'Localisez ce territoire sur le globe',
          diff: c.diff,
          hint: `Région : ${c.region} • Capitale : ${c.capital}`
        });
      }

      // 2) HD Flags
      for (const c of countries) {
        items.push({
          uid: `flag:${c.id}`,
          type: 'FLAG',
          typeLabel: 'DRAPEAU HD',
          targetType: 'country',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          flagUrl: global.TBCountries.getFlagUrl(c.iso2, 320),
          answerTitle: c.name,
          answerSub: `Drapeau officiel • Capitale : ${c.capital}`,
          promptTitle: 'QUEL EST CE PAYS ?',
          promptSub: 'Identifiez ce drapeau et pointez-le sur le globe 3D',
          diff: Math.min(4, c.diff + (c.diff === 1 ? 0 : 1)),
          hint: `Région : ${c.region} • Commence par « ${c.name[0]} »`
        });
      }

      // 3) Capitals
      for (const c of countries) {
        if (c.capLat == null || c.capLon == null || !c.capital) continue;
        items.push({
          uid: `capital:${c.id}`,
          type: 'CAPITAL',
          typeLabel: 'CAPITALE',
          targetType: 'point',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          lat: c.capLat,
          lon: c.capLon,
          answerTitle: `${c.capital} (${c.name})`,
          answerSub: `Capitale • ${c.region}`,
          promptTitle: c.capital.toUpperCase(),
          promptSub: c.diff <= 2 ? `Capitale — ${c.region}` : 'Pointez cette capitale au km près',
          diff: Math.min(4, c.diff + (c.diff <= 2 ? 0 : 1)),
          hint: `Pays : ${c.name} (${c.region})`
        });
      }

      // 4) Silhouettes, Neighbors & NEW FLIGHT_ROUTE Spatial Challenges!
      for (const c of countries) {
        const geom = this.worldMap.get(c.id);
        if (!geom || !geom.polygons || geom.polygons.length === 0) continue;

        if (geom.areaScore > 2.2) {
          items.push({
            uid: `sil:${c.id}`,
            type: 'SILHOUETTE',
            typeLabel: 'SILHOUETTE RADAR',
            targetType: 'country',
            countryId: c.id,
            region: c.region,
            iso2: c.iso2,
            rotDeg: c.diff >= 3 ? [0, 90, 180, 270][Math.floor(Math.random() * 4)] : 0,
            answerTitle: c.name,
            answerSub: `Territoire • ${c.region}`,
            promptTitle: 'SILHOUETTE MYSTÈRE',
            promptSub: 'Reconnaissez la forme de ce pays sur le globe',
            diff: Math.min(4, Math.max(2, c.diff)),
            hint: `Région : ${c.region} • Capitale : ${c.capital}`
          });
        }

        const validNeighbors = Array.from(geom.neighbors || [])
          .map((nid) => byId.get(nid))
          .filter(Boolean);
        if (validNeighbors.length >= 2) {
          items.push({
            uid: `neighbors:${c.id}`,
            type: 'NEIGHBORS',
            typeLabel: 'DÉDUCTION FRONTIÈRES',
            targetType: 'country',
            countryId: c.id,
            region: c.region,
            iso2: c.iso2,
            neighbors: validNeighbors.slice(0, 6).map((n) => ({
              name: n.name,
              iso2: n.iso2,
              flagUrl: global.TBCountries.getFlagUrl(n.iso2, 80)
            })),
            answerTitle: c.name,
            answerSub: `${validNeighbors.length} frontières terrestres • ${c.region}`,
            promptTitle: 'TROUVEZ LE PAYS CENTRAL',
            promptSub: 'Il touche TOUS ces pays voisins :',
            diff: Math.min(4, Math.max(2, c.diff)),
            hint: `Région : ${c.region} • Capitale : ${c.capital}`
          });
        }

        // NEW v18.0 FLIGHT_ROUTE Challenge: Spatial Bearing + Distance Flight Deduction!
        if (validNeighbors.length >= 1 && c.diff <= 2 && c.capLat != null && c.capLon != null) {
          const hub = validNeighbors[0];
          if (hub && hub.capLat != null && hub.capLon != null && global.TBGeo.computeBearing) {
            const km = Math.round(global.TBGeo.haversineKm(hub.capLat, hub.capLon, c.capLat, c.capLon) / 50) * 50;
            const brg = global.TBGeo.computeBearing(hub.capLat, hub.capLon, c.capLat, c.capLon);
            const comp = global.TBGeo.bearingToCompass(brg);
            if (km >= 150) {
              items.push({
                uid: `flight:${c.id}`,
                type: 'FLIGHT_ROUTE',
                typeLabel: '✈️ PLAN DE VOL',
                targetType: 'country',
                countryId: c.id,
                region: c.region,
                iso2: c.iso2,
                fromLat: hub.capLat,
                fromLon: hub.capLon,
                fromName: hub.capital,
                answerTitle: c.name,
                answerSub: `Vol ${hub.capital} → ${c.capital} (${km} km ${comp.arrow} ${comp.label})`,
                promptTitle: `DÉPART : ${hub.capital.toUpperCase()} (${hub.name})`,
                promptSub: `Volez ${km.toLocaleString('fr-FR')} km cap ${comp.arrow} ${comp.label} vers ce pays frontalier !`,
                diff: Math.min(4, Math.max(2, c.diff + 1)),
                hint: `Voisin de ${hub.name} • Capitale : ${c.capital}`
              });
            }
          }
        }
      }

      // 5) Monuments & Mystery Photos
      const monuments = global.TBMonuments || [];
      for (const m of monuments) {
        const c = byId.get(m.countryId);
        const reg = c ? c.region : 'Monde';
        items.push({
          uid: `monument:${m.id}`,
          type: m.kind === 'MERVEILLE' ? 'WONDER' : 'MONUMENT',
          typeLabel: m.kind === 'MERVEILLE' ? 'MERVEILLE NATURELLE' : 'MONUMENT',
          targetType: 'point',
          countryId: m.countryId,
          region: reg,
          iso2: c ? c.iso2 : null,
          lat: m.lat,
          lon: m.lon,
          photo: m.photo,
          answerTitle: m.title,
          answerSub: c ? `${c.name} • ${c.region}` : '',
          promptTitle: m.title,
          promptSub: m.clue,
          diff: m.diff,
          hint: c ? `Pays : ${c.name} (${c.region})` : m.clue
        });

        items.push({
          uid: `photo:${m.id}`,
          type: 'PHOTO_MYSTERE',
          typeLabel: 'PHOTO MYSTÈRE',
          targetType: 'point',
          countryId: m.countryId,
          region: reg,
          iso2: c ? c.iso2 : null,
          lat: m.lat,
          lon: m.lon,
          photo: m.photo,
          answerTitle: m.title,
          answerSub: c ? `${c.name} • ${c.region}` : '',
          promptTitle: 'OÙ SE TROUVE CE LIEU ?',
          promptSub: m.mysteryCaption || m.clue,
          diff: Math.min(4, m.diff + 1),
          hint: c ? `${m.title} — ${c.region}` : m.clue
        });
      }

      // 6) Cultural & Geographic Enigmas
      const enigmas = global.TBEnigmas || [];
      for (const e of enigmas) {
        const c = byId.get(e.countryId);
        items.push({
          uid: `enigma:${e.id}`,
          type: 'ENIGMA',
          typeLabel: e.category,
          targetType: e.targetType,
          countryId: e.countryId,
          region: c ? c.region : 'Monde',
          iso2: c ? c.iso2 : null,
          lat: e.lat,
          lon: e.lon,
          answerTitle: e.label || (c ? c.name : 'Cible'),
          answerSub: e.fact,
          promptTitle: e.question,
          promptSub: e.targetType === 'point' ? 'Pointez ce lieu sur le globe' : 'Cliquez sur le pays correspondant',
          diff: e.diff,
          hint: e.hint,
          fact: e.fact
        });
      }

      return items;
    }

    getTotalCount() {
      return this.catalog.length;
    }

    // Deterministic 5-round Daily World Challenge (identical worldwide for a given date!)
    drawDailyChallenge(dateKey = getTodayKey()) {
      const rng = seededRng('TB3D_DAILY_' + dateKey);
      const buckets = [
        ['COUNTRY', 'CAPITAL'],
        ['FLAG'],
        ['PHOTO_MYSTERE', 'MONUMENT', 'WONDER'],
        ['ENIGMA', 'FLIGHT_ROUTE'],
        ['SILHOUETTE', 'NEIGHBORS', 'PHOTO_MYSTERE']
      ];
      const usedC = new Set();
      const picks = [];
      for (const types of buckets) {
        const pool = this.catalog.filter((q) => types.includes(q.type) && q.diff <= 3 && (!q.countryId || !usedC.has(q.countryId)));
        const src = pool.length ? pool : this.catalog;
        const pick = src[Math.floor(rng() * src.length)];
        if (pick.countryId) usedC.add(pick.countryId);
        picks.push({ ...pick, isDaily: true, dailyDate: dateKey });
      }
      return picks;
    }

    drawNext(modeId, roundNum, regionFilter = 'ALL', diffFilter = 'ALL') {
      let allowedTypes;
      if (modeId === 'geophoto') {
        allowedTypes = ['PHOTO_MYSTERE', 'MONUMENT', 'WONDER', 'FLAG', 'SILHOUETTE'];
      } else if (modeId === 'chasse') {
        // Treasure Hunt: hidden countries, wonders, enigmas & capitals to track via 5 thermal probes!
        allowedTypes = ['ENIGMA', 'PHOTO_MYSTERE', 'FLAG', 'SILHOUETTE', 'NEIGHBORS', 'FLIGHT_ROUTE'];
      } else if (modeId === 'blitz') {
        allowedTypes = ['COUNTRY', 'FLAG', 'CAPITAL', 'SILHOUETTE', 'MONUMENT'];
      } else if (modeId === 'classic') {
        allowedTypes = ['COUNTRY'];
      } else {
        // grand_tour, survival, duel: full ultra-varied catalog including new FLIGHT_ROUTE!
        allowedTypes = ['COUNTRY', 'FLAG', 'CAPITAL', 'MONUMENT', 'WONDER', 'PHOTO_MYSTERE', 'SILHOUETTE', 'NEIGHBORS', 'ENIGMA', 'FLIGHT_ROUTE'];
      }

      let preferredType = allowedTypes[0];
      if (allowedTypes.length > 1) {
        const weights = {
          COUNTRY: 15, FLAG: 14, CAPITAL: 12, MONUMENT: 13, WONDER: 11,
          PHOTO_MYSTERE: 14, SILHOUETTE: 10, NEIGHBORS: 10, ENIGMA: 16, FLIGHT_ROUTE: 14
        };
        const lastType = this.recentTypes[this.recentTypes.length - 1];
        const prevType = this.recentTypes[this.recentTypes.length - 2];
        const weighted = [];
        for (const t of allowedTypes) {
          let w = weights[t] || 10;
          if (t === lastType) w = Math.max(1, Math.floor(w * 0.15));
          else if (t === prevType) w = Math.floor(w * 0.5);
          for (let k = 0; k < w; k++) weighted.push(t);
        }
        preferredType = weighted[Math.floor(Math.random() * weighted.length)];
      }

      const isBlitz = modeId === 'blitz';
      const filterPool = (typeFilter, ignoreRecent, ignoreDiff, ignoreRegion) => {
        return this.catalog.filter((q) => {
          if (typeFilter ? q.type !== typeFilter : !allowedTypes.includes(q.type)) return false;
          if (this.seenIds.has(q.uid)) return false;
          if (!ignoreRegion && regionFilter && regionFilter !== 'ALL' && q.region !== regionFilter) return false;
          if (!ignoreRecent && q.countryId && this.recentCountryIds.includes(q.countryId)) return false;
          if (!ignoreDiff) {
            if (diffFilter === 'EASY' && q.diff > 2) return false;
            else if (diffFilter === 'HARD' && q.diff < 3) return false;
            else if (isBlitz && q.diff > 3) return false;
            else if (diffFilter === 'ALL' && !isBlitz && roundNum <= 2 && q.diff >= 4) return false;
          }
          return true;
        });
      };

      let pool = filterPool(preferredType, false, false, false);
      if (pool.length === 0) pool = filterPool(null, false, false, false);
      if (pool.length === 0) pool = filterPool(null, true, true, false);
      if (pool.length === 0) {
        for (const q of this.catalog) {
          if (allowedTypes.includes(q.type)) this.seenIds.delete(q.uid);
        }
        pool = filterPool(null, true, true, false);
      }
      if (pool.length === 0) pool = filterPool(null, true, true, true);

      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.seenIds.add(pick.uid);
      if (pick.uid.startsWith('monument:')) this.seenIds.add(pick.uid.replace('monument:', 'photo:'));
      else if (pick.uid.startsWith('photo:')) this.seenIds.add(pick.uid.replace('photo:', 'monument:'));

      if (pick.countryId) {
        this.recentCountryIds.push(pick.countryId);
        if (this.recentCountryIds.length > 10) this.recentCountryIds.shift();
      }
      this.recentTypes.push(pick.type);
      if (this.recentTypes.length > 6) this.recentTypes.shift();
      return { ...pick };
    }
  }

  const GAME_MODES = ENABLE_SPINOFF_MODES
    ? ALL_GAME_MODES
    : ALL_GAME_MODES.filter((m) => m.category !== 'tactical');

  global.TBDeck = {
    ENABLE_SPINOFF_MODES,
    MODE_CATEGORIES,
    REGION_FILTERS,
    DIFF_FILTERS,
    GAME_MODES,
    DIFF_LABELS,
    getTodayKey,
    QuestionDeck
  };
})(typeof window !== 'undefined' ? window : globalThis);
