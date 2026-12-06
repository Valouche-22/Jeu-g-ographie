// ============================================================================
// TERRA BREAKER 3D — Spherical Geography & TopoJSON Geometry Engine
// Pure JS, zero external geo library dependencies, antimeridian-safe.
// ============================================================================
(function (global) {
  'use strict';

  const EARTH_RADIUS_KM = 6371.0088;
  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  /**
   * Convert (lat, lon) in degrees to 3D unit sphere vector (Three.js convention).
   * Matches equirectangular canvas UV: lon=-180 -> u=0, lon=0 -> u=0.5, lon=+180 -> u=1.
   */
  function latLonToVec3(lat, lon, radius = 1) {
    const phi = (90 - lat) * DEG2RAD;
    const theta = (lon + 180) * DEG2RAD;
    const x = -radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.sin(theta);
    return { x, y, z };
  }

  /**
   * Inverse of latLonToVec3: convert 3D point on sphere back to { lat, lon }.
   */
  function vec3ToLatLon(x, y, z) {
    const r = Math.hypot(x, y, z) || 1;
    const lat = 90 - Math.acos(Math.max(-1, Math.min(1, y / r))) * RAD2DEG;
    let theta = Math.atan2(z, -x);
    if (theta < 0) theta += Math.PI * 2;
    let lon = theta * RAD2DEG - 180;
    if (lon > 180) lon -= 360;
    if (lon < -180) lon += 360;
    return { lat, lon };
  }

  /**
   * Haversine great-circle distance in km between two lat/lon points.
   */
  function haversineKm(lat1, lon1, lat2, lon2) {
    const dLat = (lat2 - lat1) * DEG2RAD;
    const dLon = (lon2 - lon1) * DEG2RAD;
    const a =
      Math.sin(dLat * 0.5) * Math.sin(dLat * 0.5) +
      Math.cos(lat1 * DEG2RAD) *
        Math.cos(lat2 * DEG2RAD) *
        Math.sin(dLon * 0.5) *
        Math.sin(dLon * 0.5);
    return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  }

  /**
   * Shortest distance (km) AND nearest point { lat, lon } from point P to geodesic segment A-B.
   * Uses 3D chord/great-circle projection for accuracy and speed.
   */
  function nearestPointOnSegment(pLat, pLon, aLon, aLat, bLon, bLat) {
    const P = latLonToVec3(pLat, pLon, 1);
    const A = latLonToVec3(aLat, aLon, 1);
    const B = latLonToVec3(bLat, bLon, 1);

    const abx = B.x - A.x, aby = B.y - A.y, abz = B.z - A.z;
    const apx = P.x - A.x, apy = P.y - A.y, apz = P.z - A.z;
    const abLenSq = abx * abx + aby * aby + abz * abz;
    let t = abLenSq > 1e-12 ? (apx * abx + apy * aby + apz * abz) / abLenSq : 0;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;

    // Closest point on chord, normalized back onto unit sphere
    const cx = A.x + t * abx;
    const cy = A.y + t * aby;
    const cz = A.z + t * abz;
    const clen = Math.hypot(cx, cy, cz) || 1;
    const nx = cx / clen, ny = cy / clen, nz = cz / clen;

    const dot = Math.max(-1, Math.min(1, P.x * nx + P.y * ny + P.z * nz));
    const distKm = Math.acos(dot) * EARTH_RADIUS_KM;
    const ll = vec3ToLatLon(nx, ny, nz);
    return { distKm, lat: ll.lat, lon: ll.lon };
  }

  /**
   * Decode TopoJSON into GeoJSON-like country polygon rings AND compute exact land neighbors via shared arcs.
   */
  function decodeTopoJSON(topo) {
    const scale = topo.transform ? topo.transform.scale : [1, 1];
    const translate = topo.transform ? topo.transform.translate : [0, 0];

    // Decode all arcs to [lon, lat] arrays
    const decodedArcs = topo.arcs.map((arc) => {
      let x = 0, y = 0;
      const pts = new Array(arc.length);
      for (let i = 0; i < arc.length; i++) {
        x += arc[i][0];
        y += arc[i][1];
        pts[i] = [x * scale[0] + translate[0], y * scale[1] + translate[1]];
      }
      return pts;
    });

    function stitchRing(arcIndices) {
      const coords = [];
      for (let i = 0; i < arcIndices.length; i++) {
        const idx = arcIndices[i];
        const rev = idx < 0;
        const arc = decodedArcs[rev ? ~idx : idx];
        if (!arc) continue;
        if (rev) {
          for (let j = arc.length - 1; j >= (i > 0 ? 1 : 0); j--) {
            coords.push(arc[j]);
          }
        } else {
          for (let j = i > 0 ? 1 : 0; j < arc.length; j++) {
            coords.push(arc[j]);
          }
        }
      }
      return coords;
    }

    // Track arc ownership to extract exact land borders (shared arcs)
    const arcOwners = new Map();
    const byId = new Map();

    const geoms = topo.objects.countries.geometries;
    for (const g of geoms) {
      if (!g.id) continue;
      // Ignore uninhabited Ashmore & Cartier duplicate ID 036
      if (g.properties && g.properties.name === 'Ashmore and Cartier Is.') continue;
      const id = String(g.id).padStart(3, '0');
      let entry = byId.get(id);
      if (!entry) {
        entry = {
          id,
          topoName: g.properties ? g.properties.name : id,
          polygons: [], // array of polygons, each polygon = [outerRing, hole1, ...]
          neighbors: new Set()
        };
        byId.set(id, entry);
      }

      const rawPolys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
      for (const polyArcs of rawPolys) {
        const rings = [];
        for (const ringArcs of polyArcs) {
          for (const aIdx of ringArcs) {
            const canonical = aIdx < 0 ? ~aIdx : aIdx;
            let owners = arcOwners.get(canonical);
            if (!owners) {
              owners = new Set();
              arcOwners.set(canonical, owners);
            }
            owners.add(id);
          }
          const stitched = stitchRing(ringArcs);
          if (stitched.length >= 3) rings.push(stitched);
        }
        if (rings.length > 0) entry.polygons.push(rings);
      }
    }

    // Populate exact land border neighbors from shared arcs
    for (const owners of arcOwners.values()) {
      if (owners.size >= 2) {
        const arr = Array.from(owners);
        for (let i = 0; i < arr.length; i++) {
          for (let j = i + 1; j < arr.length; j++) {
            const a = byId.get(arr[i]);
            const b = byId.get(arr[j]);
            if (a && b) {
              a.neighbors.add(arr[j]);
              b.neighbors.add(arr[i]);
            }
          }
        }
      }
    }

    // Compute per-polygon bounding boxes, unwrapped centroids, and country bbox/center
    for (const entry of byId.values()) {
      entry.neighbors = Array.from(entry.neighbors);
      entry.polyMeta = [];
      let bestArea = -1;
      let bestCenter = { lat: 0, lon: 0 };

      for (const rings of entry.polygons) {
        const outer = rings[0];
        let minLat = 90, maxLat = -90, minLon = 180, maxLon = -180;
        let area = 0;
        let cx = 0, cy = 0;
        // Handle antimeridian wrapping per ring by shifting longitudes continuously
        let prevLon = outer[0][0];
        let shiftAccum = 0;
        let uMinLon = prevLon, uMaxLon = prevLon;
        const unwrapped = new Array(outer.length);
        for (let i = 0; i < outer.length; i++) {
          let lon = outer[i][0];
          const lat = outer[i][1];
          let d = lon + shiftAccum - prevLon;
          if (d > 180) shiftAccum -= 360;
          else if (d < -180) shiftAccum += 360;
          const uLon = lon + shiftAccum;
          prevLon = uLon;
          unwrapped[i] = [uLon, lat];
          if (lat < minLat) minLat = lat;
          if (lat > maxLat) maxLat = lat;
          if (lon < minLon) minLon = lon;
          if (lon > maxLon) maxLon = lon;
          if (uLon < uMinLon) uMinLon = uLon;
          if (uLon > uMaxLon) uMaxLon = uLon;
        }
        // Shoelace area on unwrapped coords weighted by cos(midLat)
        const midLat = (minLat + maxLat) * 0.5;
        for (let i = 0; i < unwrapped.length; i++) {
          const [x1, y1] = unwrapped[i];
          const [x2, y2] = unwrapped[(i + 1) % unwrapped.length];
          const cross = x1 * y2 - x2 * y1;
          area += cross;
          cx += (x1 + x2) * cross;
          cy += (y1 + y2) * cross;
        }
        area = Math.abs(area) * 0.5 * Math.cos(midLat * DEG2RAD);
        let centerLon = (uMinLon + uMaxLon) * 0.5;
        let centerLat = midLat;
        if (Math.abs(area) > 1e-6) {
          // Use bbox center if centroid falls weird, or weighted centroid
          let rawAreaSigned = 0;
          for (let i = 0; i < unwrapped.length; i++) {
            const [x1, y1] = unwrapped[i];
            const [x2, y2] = unwrapped[(i + 1) % unwrapped.length];
            rawAreaSigned += x1 * y2 - x2 * y1;
          }
          if (Math.abs(rawAreaSigned) > 1e-6) {
            centerLon = cx / (3 * rawAreaSigned);
            centerLat = cy / (3 * rawAreaSigned);
          }
        }
        while (centerLon > 180) centerLon -= 360;
        while (centerLon < -180) centerLon += 360;

        entry.polyMeta.push({
          minLat, maxLat, minLon, maxLon,
          uMinLon, uMaxLon,
          area,
          centerLat, centerLon,
          unwrapped
        });

        if (area > bestArea) {
          bestArea = area;
          bestCenter = { lat: centerLat, lon: centerLon };
        }
      }
      entry.center = bestCenter;
      entry.totalArea = entry.polyMeta.reduce((s, m) => s + m.area, 0);
    }

    return byId;
  }

  /**
   * Ray-casting point-in-ring test handling antimeridian-unwrapped rings.
   */
  function pointInRing(lon, lat, unwrappedRing, uMinLon, uMaxLon) {
    // Try test lon shifted by -360, 0, +360 to cover antimeridian crossing polygons
    for (const shift of [0, -360, 360]) {
      const testLon = lon + shift;
      if (testLon < uMinLon - 0.01 || testLon > uMaxLon + 0.01) continue;
      let inside = false;
      for (let i = 0, j = unwrappedRing.length - 1; i < unwrappedRing.length; j = i++) {
        const xi = unwrappedRing[i][0], yi = unwrappedRing[i][1];
        const xj = unwrappedRing[j][0], yj = unwrappedRing[j][1];
        const intersect =
          yi > lat !== yj > lat &&
          testLon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi;
        if (intersect) inside = !inside;
      }
      if (inside) return true;
    }
    return false;
  }

  /**
   * Unwrap a hole ring the same way as outer ring.
   */
  function unwrapRing(ring) {
    let prevLon = ring[0][0];
    let shift = 0;
    let uMinLon = prevLon, uMaxLon = prevLon;
    const out = new Array(ring.length);
    for (let i = 0; i < ring.length; i++) {
      const lon = ring[i][0], lat = ring[i][1];
      const d = lon + shift - prevLon;
      if (d > 180) shift -= 360;
      else if (d < -180) shift += 360;
      const uLon = lon + shift;
      prevLon = uLon;
      out[i] = [uLon, lat];
      if (uLon < uMinLon) uMinLon = uLon;
      if (uLon > uMaxLon) uMaxLon = uLon;
    }
    return { unwrapped: out, uMinLon, uMaxLon };
  }

  /**
   * Returns true if (lat, lon) lies inside ANY polygon of the given country geometry (respecting holes!).
   */
  function isPointInCountry(lat, lon, countryGeom) {
    if (!countryGeom || !countryGeom.polygons) return false;
    for (let p = 0; p < countryGeom.polygons.length; p++) {
      const meta = countryGeom.polyMeta[p];
      if (lat < meta.minLat - 0.01 || lat > meta.maxLat + 0.01) continue;
      if (pointInRing(lon, lat, meta.unwrapped, meta.uMinLon, meta.uMaxLon)) {
        // Check if inside a hole (e.g. Lesotho inside South Africa, Vatican/San Marino inside Italy)
        const rings = countryGeom.polygons[p];
        let inHole = false;
        for (let h = 1; h < rings.length; h++) {
          const hu = unwrapRing(rings[h]);
          if (pointInRing(lon, lat, hu.unwrapped, hu.uMinLon, hu.uMaxLon)) {
            inHole = true;
            break;
          }
        }
        if (!inHole) return true;
      }
    }
    return false;
  }

  /**
   * Find which country ID contains (lat, lon), or null if ocean.
   */
  function findCountryAt(lat, lon, countryMap) {
    for (const [id, geom] of countryMap.entries()) {
      if (isPointInCountry(lat, lon, geom)) return id;
    }
    return null;
  }

  /**
   * Compute exact geodesic distance (km) from click (lat, lon) to the NEAREST point on the country's actual border.
   * If inside the country polygon (or within small tolerance for microstates), returns distKm = 0!
   */
  function evaluateCountryGuess(clickLat, clickLon, countryGeom, fallbackLat, fallbackLon) {
    if (!countryGeom || !countryGeom.polygons || countryGeom.polygons.length === 0) {
      const d = haversineKm(clickLat, clickLon, fallbackLat || 0, fallbackLon || 0);
      return {
        inside: d <= 25,
        distKm: d <= 25 ? 0 : d,
        nearestLat: fallbackLat || 0,
        nearestLon: fallbackLon || 0
      };
    }

    if (isPointInCountry(clickLat, clickLon, countryGeom)) {
      return {
        inside: true,
        distKm: 0,
        nearestLat: clickLat,
        nearestLon: clickLon
      };
    }

    // Find nearest point on any boundary segment of the country
    let bestDist = Infinity;
    let bestLat = countryGeom.center.lat;
    let bestLon = countryGeom.center.lon;

    for (let p = 0; p < countryGeom.polygons.length; p++) {
      const rings = countryGeom.polygons[p];
      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i];
          const b = ring[(i + 1) % ring.length];
          const res = nearestPointOnSegment(clickLat, clickLon, a[0], a[1], b[0], b[1]);
          if (res.distKm < bestDist) {
            bestDist = res.distKm;
            bestLat = res.lat;
            bestLon = res.lon;
          }
        }
      }
    }

    // Generous forgiveness for microstates (< 0.05 deg^2 area, e.g., Monaco, Vatican, Singapore, Malta)
    const isMicrostate = countryGeom.totalArea < 0.08;
    const microToleranceKm = isMicrostate ? 35 : 0;
    const effectiveDist = Math.max(0, bestDist - microToleranceKm);

    return {
      inside: effectiveDist <= 0.1,
      distKm: effectiveDist <= 0.1 ? 0 : bestDist,
      nearestLat: bestLat,
      nearestLon: bestLon
    };
  }

  /**
   * Evaluate a point target guess (Capital, Monument, Natural Wonder).
   */
  function evaluatePointGuess(clickLat, clickLon, targetLat, targetLon) {
    const distKm = haversineKm(clickLat, clickLon, targetLat, targetLon);
    return {
      inside: distKm <= 45,
      distKm: distKm <= 25 ? 0 : distKm,
      nearestLat: targetLat,
      nearestLon: targetLon
    };
  }

  /**
   * Calculate dynamic score based on distance, speed, difficulty, streak, Boss round, and All-In wager.
   */
  function computeRoundScore({
    distKm,
    inside,
    timeTakenSec,
    roundDurationSec,
    diff,
    targetType,
    isBoss,
    streak,
    allInActive,
    cryoActive
  }) {
    const diffMults = { 1: 1.0, 2: 1.35, 3: 1.85, 4: 2.5 };
    const diffMult = diffMults[diff] || 1.0;

    // Max cutoff distance depends on target type
    const maxDistKm = targetType === 'point' ? 2800 : 1800;

    let geoRatio = 0;
    if (inside || distKm <= 1) {
      geoRatio = 1.0;
    } else if (distKm < maxDistKm) {
      // Exponential + smooth precision decay: very rewarding close to border, drops sharply far away
      const decayScale = targetType === 'point' ? 680 : 420;
      geoRatio = Math.exp(-distKm / decayScale) * (1 - Math.pow(distKm / maxDistKm, 2.2));
      geoRatio = Math.max(0, Math.min(0.96, geoRatio));
    } else {
      geoRatio = 0;
    }

    if (geoRatio <= 0.01) {
      return {
        points: 0,
        geoRatio: 0,
        speedBonus: 0,
        diffMult,
        bullseye: false,
        allInWon: false,
        lightning: false
      };
    }

    // Speed multiplier: 1.0 (slow) up to 1.65 (instant reflex!)
    const effectiveDur = cryoActive ? roundDurationSec + 5 : roundDurationSec;
    const remainRatio = Math.max(0, Math.min(1, 1 - timeTakenSec / effectiveDur));
    const speedMult = 1.0 + remainRatio * 0.65;

    // Base score calibrated so ~8-12 rounds reach 10,000 pts
    const basePts = 850;
    let rawPoints = basePts * geoRatio * speedMult * diffMult;

    // Bullseye bonus (+250 scaled by diff)
    const bullseye = inside || distKm <= (targetType === 'point' ? 50 : 5);
    if (bullseye) {
      rawPoints += 220 * diffMult;
    }

    // Lightning reflex bonus (< 2.5s & good hit)
    const lightning = timeTakenSec <= 2.6 && geoRatio >= 0.7;
    if (lightning) {
      rawPoints += 250;
    }

    // Streak bonus (+10% per consecutive hit up to +50%)
    const streakMult = 1 + Math.min(streak, 5) * 0.1;
    rawPoints *= streakMult;

    // Boss round x2!
    if (isBoss) {
      rawPoints *= 2.0;
    }

    // All-In wager powerup: x2 if geoRatio >= 0.55, else 0!
    let allInWon = false;
    if (allInActive) {
      if (geoRatio >= 0.55) {
        rawPoints *= 2.0;
        allInWon = true;
      } else {
        rawPoints = 0;
      }
    }

    const points = Math.round(rawPoints / 10) * 10;
    return {
      points,
      geoRatio,
      speedMult,
      diffMult,
      bullseye,
      lightning,
      allInWon
    };
  }

  /**
   * Generate points along a raised 3D geodesic arc between two (lat, lon) coordinates.
   */
  function sampleGeodesicArc(lat1, lon1, lat2, lon2, baseRadius, segments = 40) {
    const v1 = latLonToVec3(lat1, lon1, 1);
    const v2 = latLonToVec3(lat2, lon2, 1);
    const dot = Math.max(-1, Math.min(1, v1.x * v2.x + v1.y * v2.y + v1.z * v2.z));
    const omega = Math.acos(dot);
    const distKm = omega * EARTH_RADIUS_KM;
    // Arc peak altitude scales smoothly with distance
    const peakLift = Math.min(0.45, Math.max(0.05, (distKm / 8000) * 0.36));

    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      let x, y, z;
      if (omega < 1e-4) {
        x = v1.x; y = v1.y; z = v1.z;
      } else {
        const sinO = Math.sin(omega);
        const s1 = Math.sin((1 - t) * omega) / sinO;
        const s2 = Math.sin(t * omega) / sinO;
        x = s1 * v1.x + s2 * v2.x;
        y = s1 * v1.y + s2 * v2.y;
        z = s1 * v1.z + s2 * v2.z;
      }
      const lift = Math.sin(t * Math.PI) * peakLift;
      const r = baseRadius + lift;
      pts.push({ x: x * r, y: y * r, z: z * r });
    }
    return pts;
  }

  /**
   * Extract clean mainland polygons for Silhouette rendering (filters out distant overseas islands).
   */
  function getSilhouettePolygons(countryGeom, mainBox) {
    if (!countryGeom || !countryGeom.polygons) return [];
    const selected = [];
    if (mainBox) {
      const [minLon, minLat, maxLon, maxLat] = mainBox;
      for (let i = 0; i < countryGeom.polygons.length; i++) {
        const m = countryGeom.polyMeta[i];
        if (
          m.centerLon >= minLon &&
          m.centerLon <= maxLon &&
          m.centerLat >= minLat &&
          m.centerLat <= maxLat
        ) {
          selected.push({ rings: countryGeom.polygons[i], meta: m });
        }
      }
    }
    if (selected.length === 0) {
      // Keep polygons that are either large (>= 2% of largest polygon) or within 12 deg of largest polygon
      let maxArea = 0;
      let mainIdx = 0;
      for (let i = 0; i < countryGeom.polyMeta.length; i++) {
        if (countryGeom.polyMeta[i].area > maxArea) {
          maxArea = countryGeom.polyMeta[i].area;
          mainIdx = i;
        }
      }
      const mc = countryGeom.polyMeta[mainIdx];
      for (let i = 0; i < countryGeom.polygons.length; i++) {
        const m = countryGeom.polyMeta[i];
        const d = haversineKm(mc.centerLat, mc.centerLon, m.centerLat, m.centerLon);
        if (m.area >= maxArea * 0.015 || d < 1600) {
          selected.push({ rings: countryGeom.polygons[i], meta: m });
        }
      }
    }
    return selected;
  }

  /**
   * Compute initial great-circle bearing in degrees (0 = North, 90 = East, 180 = South, 270 = West).
   */
  function computeBearing(lat1, lon1, lat2, lon2) {
    const f1 = lat1 * DEG2RAD;
    const f2 = lat2 * DEG2RAD;
    const dl = (lon2 - lon1) * DEG2RAD;
    const y = Math.sin(dl) * Math.cos(f2);
    const x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
  }

  function bearingToCompass(deg) {
    const dirs = [
      { arrow: '↑', label: 'NORD', short: 'N' },
      { arrow: '↗', label: 'NORD-EST', short: 'NE' },
      { arrow: '→', label: 'EST', short: 'E' },
      { arrow: '↘', label: 'SUD-EST', short: 'SE' },
      { arrow: '↓', label: 'SUD', short: 'S' },
      { arrow: '↙', label: 'SUD-OUEST', short: 'SO' },
      { arrow: '←', label: 'OUEST', short: 'O' },
      { arrow: '↖', label: 'NORD-OUEST', short: 'NO' }
    ];
    const idx = Math.round(((deg % 360) / 45)) % 8;
    return dirs[idx];
  }

  function getThermalInfo(distKm, inside = false) {
    if (inside || distKm <= 140) return { label: 'TRÉSOR TROUVÉ !', icon: '🏆', color: '#CCFF00', temp: 100, found: true };
    if (distKm <= 650) return { label: 'BRÛLANT !', icon: '🌋', color: '#FF3B30', temp: 90, found: false };
    if (distKm <= 1650) return { label: 'CHAUD', icon: '🔥', color: '#FF8A3D', temp: 72, found: false };
    if (distKm <= 3500) return { label: 'TIÈDE', icon: '🌤️', color: '#FACC15', temp: 48, found: false };
    if (distKm <= 6400) return { label: 'FROID', icon: '❄️', color: '#38BDF8', temp: 24, found: false };
    return { label: 'GLACIAL', icon: '🧊', color: '#818CF8', temp: 8, found: false };
  }

  global.TBGeo = {
    EARTH_RADIUS_KM,
    latLonToVec3,
    vec3ToLatLon,
    haversineKm,
    computeBearing,
    bearingToCompass,
    getThermalInfo,
    decodeTopoJSON,
    isPointInCountry,
    findCountryAt,
    evaluateCountryGuess,
    evaluatePointGuess,
    computeRoundScore,
    sampleGeodesicArc,
    getSilhouettePolygons
  };
})(typeof window !== 'undefined' ? window : globalThis);
