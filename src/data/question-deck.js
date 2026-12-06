// ============================================================================
// TERRA BREAKER 3D v3 — 12 Curated Esport Game Modes + Region/Difficulty Filters
// Over 1,250 unique non-repeating challenges.
// ============================================================================
(function (global) {
  'use strict';

  // Toggle to re-enable Valorant / League of Legends spinoff modes later (all code kept intact!)
  const ENABLE_SPINOFF_MODES = false;

  const ALL_MODE_CATEGORIES = [
    { id: 'popular', label: '★ Populaires' },
    { id: 'tactical', label: '🎯 Valorant & LoL' },
    { id: 'themed', label: '🌍 Thématiques' },
    { id: 'competitive', label: '⚡ Compétitif' }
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

  const ALL_GAME_MODES = [
    // --- POPULAIRES ---
    {
      id: 'valorant',
      category: 'tactical',
      alsoInPopular: true,
      name: 'VALORANT • VÉLOCITÉ',
      tag: 'FPS 3D • 1V1→5V5',
      shortDesc: 'FPS tactique 3D (style Ascent) : pose du Spike, boutique 16 armes Valorant, 5 agents (Jett, Raze, Omen, Phoenix, Sage) & 2 maps méditerranéennes !',
      accent: '#FF4655',
      ruleType: 'valorant',
      defaultDuration: 15
    },
    {
      id: 'lol',
      category: 'tactical',
      alsoInPopular: true,
      name: 'LEAGUE OF LEGENDS • 3D',
      tag: 'MOBA 3D • 1V1→5V5',
      shortDesc: 'Partie Rapide 3D sur la Faille (3 voies + Dragon + Baron) : ZIGGS, Yasuo, Lux, Jinx, Ahri, Garen, Zed, 28 sorts A/Z/E/R & 22 objets Hextech !',
      accent: '#C89B3C',
      ruleType: 'lol',
      defaultDuration: 15
    },
    {
      id: 'chaos',
      category: 'popular',
      name: 'CHAOS TOTAL',
      tag: 'RECOMMANDÉ',
      shortDesc: 'Mix équilibré de tous les formats : pays, drapeaux HD, photos, capitales, silhouettes et énigmes.',
      accent: '#FF462A',
      ruleType: 'score',
      defaultDuration: 15
    },
    {
      id: 'survival',
      category: 'popular',
      name: 'SURVIE BATTLE ROYALE',
      tag: 'HP • KO',
      shortDesc: 'Démarrez à 6 000 HP. L\'écart de distance inflige des dégâts directs multipliés par la Zone jusqu\'au KO.',
      accent: '#F43F8E',
      ruleType: 'survival',
      defaultDuration: 15
    },
    {
      id: 'duel',
      category: 'popular',
      name: 'DUEL ESPORT',
      tag: 'MANCHES GAGNANTES',
      shortDesc: 'Format tournoi : le plus précis gagne 1 manche. Premier à 5 victoires remporte le trophée !',
      accent: '#CCFF00',
      ruleType: 'duel',
      defaultDuration: 14
    },
    {
      id: 'classic',
      category: 'popular',
      name: 'CLASSIC PAYS',
      tag: 'PURISTE',
      shortDesc: 'Localisez les 197 pays le plus vite possible. Tout le territoire compte, distance exacte à la frontière.',
      accent: '#38BDF8',
      ruleType: 'score',
      defaultDuration: 13
    },

    // --- THÉMATIQUES ---
    {
      id: 'monuments',
      category: 'themed',
      name: 'MONUMENTS & MERVEILLES',
      tag: 'PHOTOS HD',
      shortDesc: 'Tour du monde en vraies photos : monuments mythiques et merveilles naturelles à situer au km près.',
      accent: '#FFB800',
      ruleType: 'score',
      defaultDuration: 16
    },
    {
      id: 'geoguessr',
      category: 'themed',
      name: 'PHOTO MYSTÈRE PURE',
      tag: '100 % VISUEL',
      shortDesc: 'Aucun nom affiché ! Reconnaissez le lieu uniquement grâce à la photographie et pointez le globe.',
      accent: '#FF6B2B',
      ruleType: 'score',
      defaultDuration: 16
    },
    {
      id: 'flags',
      category: 'themed',
      name: 'DRAPEAUX FLASH',
      tag: '197 DRAPEAUX HD',
      shortDesc: 'Reconnaissez les drapeaux haute définition (zéro emoji cassé) et cliquez sur le pays correspondant.',
      accent: '#38BDF8',
      ruleType: 'score',
      defaultDuration: 13
    },
    {
      id: 'capitals',
      category: 'themed',
      name: 'CAPITALES EXPRESS',
      tag: 'PRÉCISION',
      shortDesc: 'Pointez la capitale exacte au kilomètre près ! Bonus précision sous 50 km.',
      accent: '#00E5A0',
      ruleType: 'score',
      defaultDuration: 14
    },

    // --- COMPÉTITIF ---
    {
      id: 'sniper',
      category: 'competitive',
      name: 'SNIPER ZÉRO ERREUR',
      tag: 'SEUIL 250 KM',
      shortDesc: 'Tolérance zéro : seuls les tirs dans le pays ou à moins de 250 km rapportent des points !',
      accent: '#FF462A',
      ruleType: 'score',
      sniperStrict: true,
      defaultDuration: 15
    },
    {
      id: 'culture',
      category: 'competitive',
      name: 'CULTURE & ÉNIGMES',
      tag: '178 ÉNIGMES',
      shortDesc: 'Gastronomie, records mondiaux, monnaies, langues, faune, histoire et anecdotes géographiques.',
      accent: '#B967FF',
      ruleType: 'score',
      defaultDuration: 17
    },
    {
      id: 'silhouettes',
      category: 'competitive',
      name: 'SILHOUETTES & VOISINS',
      tag: 'DÉDUCTION RADAR',
      shortDesc: 'Identifiez les pays par leur silhouette vectorielle 50m ou par déduction de leurs pays frontaliers.',
      accent: '#CCFF00',
      ruleType: 'score',
      defaultDuration: 15
    },
    {
      id: 'blitz',
      category: 'competitive',
      name: 'BLITZ EXTRÊME',
      tag: '8 SEC • EXPERT',
      shortDesc: 'Chrono ultra-court et défis difficiles prioritaires. Réflexes purs et multiplicateurs massifs.',
      accent: '#FF462A',
      ruleType: 'score',
      defaultDuration: 8
    }
  ];

  const DIFF_LABELS = {
    1: { label: 'FACILE', mult: '×1.0', color: '#CCFF00' },
    2: { label: 'MOYEN', mult: '×1.35', color: '#FFB800' },
    3: { label: 'DIFFICILE', mult: '×1.85', color: '#FF6B2B' },
    4: { label: 'EXPERT', mult: '×2.5', color: '#F43F8E' }
  };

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

      for (const c of countries) {
        items.push({
          uid: `flag:${c.id}`,
          type: 'FLAG',
          typeLabel: 'DRAPEAU FLASH',
          targetType: 'country',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          flagUrl: global.TBCountries.getFlagUrl(c.iso2, 320),
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: 'QUEL EST CE PAYS ?',
          promptSub: 'Identifiez le drapeau et cliquez sur le territoire',
          diff: Math.min(4, c.diff + (c.diff === 1 ? 0 : 1)),
          hint: `Région : ${c.region} • Commence par « ${c.name[0]} »`
        });
      }

      for (const c of countries) {
        items.push({
          uid: `capital:${c.id}`,
          type: 'CAPITAL',
          typeLabel: 'CAPITALE EXPRESS',
          targetType: 'point',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          lat: c.capLat,
          lon: c.capLon,
          answerTitle: `${c.capital} (${c.name})`,
          answerSub: `Capitale • ${c.region}`,
          promptTitle: c.capital,
          promptSub: 'Pointez la capitale le plus précisément possible',
          diff: c.diff,
          hint: `Pays : ${c.name} (${c.region})`
        });
      }

      for (const c of countries) {
        const geom = this.worldMap ? this.worldMap.get(c.id) : null;
        if (!geom || geom.totalArea < 0.35) continue;
        const rotDeg = c.diff >= 3 ? (parseInt(c.id, 10) % 2 === 0 ? 22 : -22) : 0;
        items.push({
          uid: `silhouette:${c.id}`,
          type: 'SILHOUETTE',
          typeLabel: 'SILHOUETTE RADAR',
          targetType: 'country',
          countryId: c.id,
          region: c.region,
          iso2: c.iso2,
          rotDeg,
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: 'IDENTIFIEZ CE TERRITOIRE',
          promptSub: rotDeg !== 0 ? 'Scan radar (légèrement incliné)' : 'Orientation plein Nord',
          diff: Math.min(4, c.diff + 1),
          hint: `Région : ${c.region} • Capitale : ${c.capital}`
        });
      }

      if (this.worldMap) {
        for (const c of countries) {
          const geom = this.worldMap.get(c.id);
          if (!geom) continue;
          const validNeighbors = geom.neighbors.map((nid) => byId.get(nid)).filter(Boolean);
          if (validNeighbors.length < 2) continue;
          const sortedN = [...validNeighbors].sort((a, b) => a.diff - b.diff).slice(0, 5);
          items.push({
            uid: `neighbors:${c.id}`,
            type: 'NEIGHBORS',
            typeLabel: 'VOISINS MYSTÈRES',
            targetType: 'country',
            countryId: c.id,
            region: c.region,
            iso2: c.iso2,
            neighbors: sortedN.map((n) => ({
              id: n.id,
              name: n.name,
              iso2: n.iso2,
              flagUrl: global.TBCountries.getFlagUrl(n.iso2, 160)
            })),
            answerTitle: c.name,
            answerSub: `${validNeighbors.length} frontières terrestres • ${c.region}`,
            promptTitle: 'TROUVEZ LE PAYS CENTRAL',
            promptSub: 'Il touche TOUS ces pays voisins :',
            diff: Math.min(4, Math.max(2, c.diff)),
            hint: `Région : ${c.region} • Capitale : ${c.capital}`
          });
        }
      }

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

    drawNext(modeId, roundNum, regionFilter = 'ALL', diffFilter = 'ALL') {
      let allowedTypes;
      if (modeId === 'classic') allowedTypes = ['COUNTRY'];
      else if (modeId === 'flags') allowedTypes = ['FLAG'];
      else if (modeId === 'capitals') allowedTypes = ['CAPITAL'];
      else if (modeId === 'monuments') allowedTypes = ['MONUMENT', 'WONDER'];
      else if (modeId === 'geoguessr') allowedTypes = ['PHOTO_MYSTERE'];
      else if (modeId === 'culture') allowedTypes = ['ENIGMA'];
      else if (modeId === 'silhouettes') allowedTypes = ['SILHOUETTE', 'NEIGHBORS'];
      else if (modeId === 'sniper') allowedTypes = ['COUNTRY', 'CAPITAL', 'MONUMENT', 'WONDER'];
      else allowedTypes = ['COUNTRY', 'FLAG', 'CAPITAL', 'MONUMENT', 'WONDER', 'PHOTO_MYSTERE', 'SILHOUETTE', 'NEIGHBORS', 'ENIGMA'];

      let preferredType = allowedTypes[0];
      if (allowedTypes.length > 1) {
        const weights = {
          COUNTRY: 16, FLAG: 14, CAPITAL: 12, MONUMENT: 13, WONDER: 11,
          PHOTO_MYSTERE: 13, SILHOUETTE: 10, NEIGHBORS: 10, ENIGMA: 16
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
            else if (isBlitz && q.diff < 2) return false;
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
    QuestionDeck
  };
})(typeof window !== 'undefined' ? window : globalThis);
