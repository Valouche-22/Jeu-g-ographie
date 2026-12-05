// ============================================================================
// TERRA BREAKER 3D — 1,100+ Challenge Deck & Anti-Repetition Generator
// ============================================================================
(function (global) {
  'use strict';

  const GAME_MODES = [
    {
      id: 'chaos',
      name: 'CHAOS TOTAL',
      tag: 'RECOMMANDÉ',
      shortDesc: 'Tous les défis mélangés : Pays, Drapeaux HD, Photos, Capitales, Silhouettes, Voisins & Énigmes.',
      accent: '#FF3B1D',
      isSurvival: false,
      defaultDuration: 14
    },
    {
      id: 'survival',
      name: 'SURVIE BATTLE ROYALE',
      tag: 'HP • KO',
      shortDesc: 'Démarrez à 6 000 HP. L\'écart de précision inflige des dégâts directs aux adversaires jusqu\'au KO !',
      accent: '#FF2A85',
      isSurvival: true,
      defaultDuration: 14
    },
    {
      id: 'classic',
      name: 'CLASSIC PAYS',
      tag: 'PURISTE',
      shortDesc: 'Localisez les pays du monde le plus vite possible. Tout le territoire compte, distance exacte à la frontière.',
      accent: '#CCFF00',
      isSurvival: false,
      defaultDuration: 12
    },
    {
      id: 'monuments',
      name: 'MONUMENTS & PHOTOS',
      tag: 'VISUEL HD',
      shortDesc: 'Merveilles du monde, monuments iconiques et Photos Mystères façon GeoGuessr Express.',
      accent: '#F5A623',
      isSurvival: false,
      defaultDuration: 15
    },
    {
      id: 'flags',
      name: 'DRAPEAUX FLASH',
      tag: '197 DRAPEAUX HD',
      shortDesc: 'Reconnaissez les drapeaux haute définition (zéro emoji cassé) et cliquez sur le bon pays.',
      accent: '#2E6BFF',
      isSurvival: false,
      defaultDuration: 12
    },
    {
      id: 'capitals',
      name: 'CAPITALES EXPRESS',
      tag: 'SNIPER',
      shortDesc: 'Visez la capitale exacte au kilomètre près ! Bonus SNIPER sous 50 km.',
      accent: '#00E5A0',
      isSurvival: false,
      defaultDuration: 13
    },
    {
      id: 'culture',
      name: 'ÉNIGMES & DÉDUCTION',
      tag: 'CERVEAU',
      shortDesc: 'Culture géo, gastronomie, records, silhouettes vectorielles 3D et déduction par pays frontaliers.',
      accent: '#B967FF',
      isSurvival: false,
      defaultDuration: 16
    },
    {
      id: 'blitz',
      name: 'BLITZ EXTRÊME',
      tag: '7 SEC • ×1.5',
      shortDesc: 'Chrono ultra-court, pays rares et défis corsés. Réflexes purs et adrénaline maximale !',
      accent: '#FF3B1D',
      isSurvival: false,
      defaultDuration: 8
    }
  ];

  const DIFF_LABELS = {
    1: { label: 'FACILE', mult: '×1.0', color: '#CCFF00' },
    2: { label: 'MOYEN', mult: '×1.35', color: '#F5A623' },
    3: { label: 'DIFFICILE', mult: '×1.85', color: '#FF6B2B' },
    4: { label: 'EXPERT', mult: '×2.5', color: '#FF2A55' }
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

      // 1. PAYS MYSTÈRE (197)
      for (const c of countries) {
        items.push({
          uid: `country:${c.id}`,
          type: 'COUNTRY',
          typeLabel: 'PAYS MYSTÈRE',
          targetType: 'country',
          countryId: c.id,
          iso2: c.iso2,
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: c.name,
          promptSub: c.diff === 1 ? `Région : ${c.region}` : 'Localisez ce territoire sur le globe',
          diff: c.diff,
          hint: `Continent / Région : ${c.region} • Capitale : ${c.capital}`
        });
      }

      // 2. DRAPEAU FLASH HD (197)
      for (const c of countries) {
        items.push({
          uid: `flag:${c.id}`,
          type: 'FLAG',
          typeLabel: 'DRAPEAU FLASH',
          targetType: 'country',
          countryId: c.id,
          iso2: c.iso2,
          flagUrl: global.TBCountries.getFlagUrl(c.iso2, 320),
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: 'QUEL EST CE PAYS ?',
          promptSub: 'Identifiez ce drapeau et localisez le pays',
          diff: Math.min(4, c.diff + (c.diff === 1 ? 0 : 1)),
          hint: `Région : ${c.region} • Commence par « ${c.name[0]} »`
        });
      }

      // 3. CAPITALE EXPRESS (197)
      for (const c of countries) {
        items.push({
          uid: `capital:${c.id}`,
          type: 'CAPITAL',
          typeLabel: 'CAPITALE EXPRESS',
          targetType: 'point',
          countryId: c.id,
          iso2: c.iso2,
          lat: c.capLat,
          lon: c.capLon,
          answerTitle: `${c.capital} (${c.name})`,
          answerSub: `Coordonnées exactes • ${c.region}`,
          promptTitle: c.capital,
          promptSub: 'Visez la capitale au kilomètre près !',
          diff: c.diff,
          hint: `Pays : ${c.name} (${c.region})`
        });
      }

      // 4. SILHOUETTE TACTIQUE (~165 non-microstate countries with crisp polygons)
      for (const c of countries) {
        const geom = this.worldMap ? this.worldMap.get(c.id) : null;
        if (!geom || geom.totalArea < 0.35) continue;
        // Slight rotation on Hard/Expert silhouettes for extra spice!
        const rotDeg = c.diff >= 3 ? (parseInt(c.id, 10) % 2 === 0 ? 25 : -25) : 0;
        items.push({
          uid: `silhouette:${c.id}`,
          type: 'SILHOUETTE',
          typeLabel: 'SILHOUETTE RADAR',
          targetType: 'country',
          countryId: c.id,
          iso2: c.iso2,
          rotDeg,
          answerTitle: c.name,
          answerSub: `Capitale : ${c.capital} • ${c.region}`,
          promptTitle: 'IDENTIFIEZ LA FORME',
          promptSub: rotDeg !== 0 ? 'Scan radar (légèrement incliné)' : 'Scan satellite orienté plein Nord',
          diff: Math.min(4, c.diff + 1),
          hint: `Région : ${c.region} • Capitale : ${c.capital}`
        });
      }

      // 5. VOISINS MYSTÈRES (~138 auto-extracted from exact TopoJSON shared arcs)
      if (this.worldMap) {
        for (const c of countries) {
          const geom = this.worldMap.get(c.id);
          if (!geom) continue;
          const validNeighbors = geom.neighbors
            .map((nid) => byId.get(nid))
            .filter(Boolean);
          if (validNeighbors.length < 2) continue;
          // Pick up to 5 distinct recognizable neighbors (prefer easier ones first)
          const sortedN = [...validNeighbors].sort((a, b) => a.diff - b.diff).slice(0, 5);
          items.push({
            uid: `neighbors:${c.id}`,
            type: 'NEIGHBORS',
            typeLabel: 'VOISINS MYSTÈRES',
            targetType: 'country',
            countryId: c.id,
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
            promptSub: 'Ce pays partage une frontière avec TOUS ces voisins :',
            diff: Math.min(4, Math.max(2, c.diff)),
            hint: `Région : ${c.region} • Capitale : ${c.capital}`
          });
        }
      }

      // 6. MONUMENTS, MERVEILLES & PHOTO MYSTÈRE (Real verified Wikimedia photos)
      const monuments = global.TBMonuments || [];
      for (const m of monuments) {
        const c = byId.get(m.countryId);
        // Mode A: Named Monument / Natural Wonder with photo + clue
        items.push({
          uid: `monument:${m.id}`,
          type: m.kind === 'MERVEILLE' ? 'WONDER' : 'MONUMENT',
          typeLabel: m.kind === 'MERVEILLE' ? 'MERVEILLE NATURELLE' : 'MONUMENT CÉLÈBRE',
          targetType: 'point',
          countryId: m.countryId,
          iso2: c ? c.iso2 : null,
          lat: m.lat,
          lon: m.lon,
          photo: m.photo,
          answerTitle: m.title,
          answerSub: c ? `${c.name} • ${c.region}` : 'Lieu célèbre',
          promptTitle: m.title,
          promptSub: m.clue,
          diff: m.diff,
          hint: c ? `Pays : ${c.name} (${c.region})` : m.clue
        });

        // Mode B: Blind PHOTO MYSTÈRE (GeoGuessr Express — NO title shown!)
        items.push({
          uid: `photo:${m.id}`,
          type: 'PHOTO_MYSTERE',
          typeLabel: 'PHOTO MYSTÈRE',
          targetType: 'point',
          countryId: m.countryId,
          iso2: c ? c.iso2 : null,
          lat: m.lat,
          lon: m.lon,
          photo: m.photo,
          answerTitle: m.title,
          answerSub: c ? `${c.name} • ${c.region}` : '',
          promptTitle: 'OÙ A ÉTÉ PRISE CETTE PHOTO ?',
          promptSub: m.mysteryCaption || m.clue,
          diff: Math.min(4, m.diff + 1),
          hint: c ? `Indice : ${m.title} — ${c.region}` : m.clue
        });
      }

      // 7. ENIGMAS & CULTURAL CHALLENGES (178)
      const enigmas = global.TBEnigmas || [];
      for (const e of enigmas) {
        const c = byId.get(e.countryId);
        items.push({
          uid: `enigma:${e.id}`,
          type: 'ENIGMA',
          typeLabel: e.category,
          targetType: e.targetType,
          countryId: e.countryId,
          iso2: c ? c.iso2 : null,
          lat: e.lat,
          lon: e.lon,
          answerTitle: e.label || (c ? c.name : 'Cible'),
          answerSub: e.fact,
          promptTitle: e.question,
          promptSub: e.targetType === 'point' ? 'Pointez ce lieu précis sur le globe' : 'Trouvez le pays correspondant',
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

    getStatsByType() {
      const counts = {};
      for (const q of this.catalog) {
        counts[q.type] = (counts[q.type] || 0) + 1;
      }
      return counts;
    }

    /**
     * Draw next balanced, non-repeating question for the active game mode & round number.
     */
    drawNext(modeId, roundNum) {
      let allowedTypes;
      if (modeId === 'classic') {
        allowedTypes = ['COUNTRY'];
      } else if (modeId === 'flags') {
        allowedTypes = ['FLAG'];
      } else if (modeId === 'capitals') {
        allowedTypes = ['CAPITAL'];
      } else if (modeId === 'monuments') {
        allowedTypes = ['MONUMENT', 'WONDER', 'PHOTO_MYSTERE'];
      } else if (modeId === 'culture') {
        allowedTypes = ['ENIGMA', 'SILHOUETTE', 'NEIGHBORS'];
      } else {
        // chaos, survival, blitz: full exciting variety!
        allowedTypes = ['COUNTRY', 'FLAG', 'CAPITAL', 'MONUMENT', 'WONDER', 'PHOTO_MYSTERE', 'SILHOUETTE', 'NEIGHBORS', 'ENIGMA'];
      }

      // Weighted type pick for multi-type modes so photo/enigma/country/flag feel evenly distributed and thrilling
      let preferredType = null;
      if (allowedTypes.length > 1) {
        const weights = {
          COUNTRY: 16,
          FLAG: 14,
          CAPITAL: 12,
          MONUMENT: 13,
          WONDER: 11,
          PHOTO_MYSTERE: 13,
          SILHOUETTE: 10,
          NEIGHBORS: 10,
          ENIGMA: 18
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
      } else {
        preferredType = allowedTypes[0];
      }

      // Filter pool
      const isBlitz = modeId === 'blitz';
      const filterPool = (typeFilter, ignoreRecentCountries, ignoreDiffCurve) => {
        return this.catalog.filter((q) => {
          if (typeFilter ? q.type !== typeFilter : !allowedTypes.includes(q.type)) return false;
          if (this.seenIds.has(q.uid)) return false;
          if (!ignoreRecentCountries && q.countryId && this.recentCountryIds.includes(q.countryId)) {
            return false;
          }
          if (!ignoreDiffCurve) {
            // Smooth ramp: round 1-2 favor diff 1-2 (unless blitz), later rounds unlock all diffs!
            if (isBlitz) {
              if (q.diff < 2) return false;
            } else if (roundNum <= 2 && q.diff >= 4) {
              return false;
            }
          }
          return true;
        });
      };

      let pool = filterPool(preferredType, false, false);
      if (pool.length === 0) pool = filterPool(preferredType, true, true);
      if (pool.length === 0) pool = filterPool(null, false, true);
      if (pool.length === 0) {
        // Exhausted everything for this mode -> reset seen IDs for this mode only
        for (const q of this.catalog) {
          if (allowedTypes.includes(q.type)) this.seenIds.delete(q.uid);
        }
        pool = filterPool(null, true, true);
      }

      const pick = pool[Math.floor(Math.random() * pool.length)];
      this.seenIds.add(pick.uid);
      // Also prevent picking the exact same monument in both MONUMENT and PHOTO_MYSTERE in one session!
      if (pick.uid.startsWith('monument:')) {
        this.seenIds.add(pick.uid.replace('monument:', 'photo:'));
      } else if (pick.uid.startsWith('photo:')) {
        this.seenIds.add(pick.uid.replace('photo:', 'monument:'));
      }

      if (pick.countryId) {
        this.recentCountryIds.push(pick.countryId);
        if (this.recentCountryIds.length > 12) this.recentCountryIds.shift();
      }
      this.recentTypes.push(pick.type);
      if (this.recentTypes.length > 6) this.recentTypes.shift();

      return { ...pick };
    }
  }

  global.TBDeck = {
    GAME_MODES,
    DIFF_LABELS,
    QuestionDeck
  };
})(typeof window !== 'undefined' ? window : globalThis);
