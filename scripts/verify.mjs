// Automated End-to-End Verification Suite for TERRA BREAKER 3D
import fs from 'node:fs';
import https from 'node:https';
import vm from 'node:vm';

const html = fs.readFileSync('TERRA_BREAKER_3D.html', 'utf8');

// 1. Verify EVERY getElementById(...) in JS exists in TERRA_BREAKER_3D.html (or dynamically rendered HTML)
const jsFiles = ['src/ui/app-ui.js', 'src/app.js'];
const missingIds = [];
const checkedIds = new Set();
const idRe = /getElementById\(['"]([^'"]+)['"]\)/g;
for (const f of jsFiles) {
  const code = fs.readFileSync(f, 'utf8');
  for (const m of code.matchAll(idRe)) {
    const id = m[1];
    checkedIds.add(id);
    if (!html.includes(`id="${id}"`) && !code.includes(`id="${id}"`)) {
      missingIds.push({ file: f, id });
    }
  }
}
console.log(`[1] DOM ID audit: ${checkedIds.size} IDs checked | Missing: ${missingIds.length}`, missingIds);
if (missingIds.length > 0) process.exit(1);

// 2. Load modules into shared sandbox context
const sandbox = {
  window: {},
  globalThis: {},
  console,
  Math,
  Date,
  Map,
  Set,
  Array,
  Object,
  Number,
  String,
  Boolean,
  JSON,
  Error,
  performance: { now: () => Date.now() },
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

for (const f of [
  'src/engine/geo.js',
  'src/data/countries.js',
  'src/data/monuments.js',
  'src/data/enigmas.js',
  'src/data/question-deck.js',
  'src/engine/network.js',
  'src/engine/game.js'
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
}

const topo = JSON.parse(fs.readFileSync('src/data/world-50m.topo.json', 'utf8'));
const worldMap = sandbox.TBGeo.decodeTopoJSON(topo);

// 3. Test ALL 8 game modes x 30 rounds = 240 simulated rounds!
for (const mode of sandbox.TBDeck.GAME_MODES) {
  const deck = new sandbox.TBDeck.QuestionDeck(worldMap);
  const seen = new Set();
  for (let r = 1; r <= 30; r++) {
    const q = deck.drawNext(mode.id, r);
    if (!q || !q.uid || !q.answerTitle) throw new Error('Invalid question in mode ' + mode.id);
    if (seen.has(q.uid)) throw new Error(`Duplicate question in ${mode.id}: ${q.uid}`);
    seen.add(q.uid);
    if (q.targetType === 'country' && !worldMap.has(q.countryId)) {
      throw new Error('Missing polygon for ' + q.uid);
    }
    if (q.targetType === 'point' && (q.lat == null || q.lon == null)) {
      throw new Error('Missing lat/lon for ' + q.uid);
    }
  }
}
console.log('[2] All 8 game modes × 30 rounds (240 draws): PASSED with 0 duplicates & 0 errors!');

// 4. Verify EVERY single country capital falls inside or close to its 50m polygon
const capOutliers = [];
for (const c of sandbox.TBCountries.LIST) {
  const g = worldMap.get(c.id);
  const ev = sandbox.TBGeo.evaluateCountryGuess(c.capLat, c.capLon, g, c.capLat, c.capLon);
  if (ev.distKm > 60) {
    capOutliers.push({ id: c.id, name: c.name, cap: c.capital, distKm: Math.round(ev.distKm) });
  }
}
console.log(`[3] Capital vs 50m Polygon sanity check (${sandbox.TBCountries.LIST.length} countries) | Outliers >60km: ${capOutliers.length}`, capOutliers);

// 5. Verify ALL monuments & enigmas referential integrity
const monErrors = [];
for (const m of sandbox.TBMonuments) {
  if (!sandbox.TBCountries.BY_ID.has(m.countryId)) monErrors.push('Bad countryId: ' + m.id);
  if (typeof m.lat !== 'number' || typeof m.lon !== 'number') monErrors.push('Bad coords: ' + m.id);
  if (!m.photo || !m.photo.startsWith('https://')) monErrors.push('Bad photo: ' + m.id);
}
const enErrors = [];
for (const e of sandbox.TBEnigmas) {
  if (e.targetType === 'country' && !worldMap.has(e.countryId)) enErrors.push('Missing poly: ' + e.id);
  if (e.targetType === 'point' && (typeof e.lat !== 'number' || typeof e.lon !== 'number')) enErrors.push('Bad coords: ' + e.id);
}
console.log(`[4] Monuments (${sandbox.TBMonuments.length}) errors: ${monErrors.length} | Enigmas (${sandbox.TBEnigmas.length}) errors: ${enErrors.length}`);
if (monErrors.length || enErrors.length) {
  console.error(monErrors, enErrors);
  process.exit(1);
}

// 6. Simulate a full 2-Player Synchronized Multiplayer Round (Host + Client via mocked network!)
const noop = () => {};
const mockGlobe = {
  syncPlayers: noop, clearRoundVisuals: noop, setInteractive: noop, setAutoSpin: noop,
  setBossVisuals: noop, resetOverview: noop, pulseAvatar: noop, showOwnLockedPin: noop,
  showRadarZone: noop, renderReveal: noop
};
const mockSound = {
  playClick: noop, playLockIn: noop, playOpponentLock: noop, playTick: noop,
  playStinger: noop, playVersusIntro: noop, playReveal: noop, playPowerup: noop,
  playEmote: noop, playKO: noop, playVictory: noop
};
const eventsLog = [];
const mockUI = {
  setNetStatus: noop, renderDiscoveredRooms: noop, setScanProgress: noop,
  showApprovalPopup: noop, showToast: noop, pushKillfeed: (t) => eventsLog.push('KF:' + t),
  onStateUpdate: noop, playVersusIntro: noop, playStinger: noop, onRoundStart: noop,
  updateScoreboardOnly: noop, updatePowerupsUI: noop, triggerEMPGlitch: noop,
  showBroadcastEmote: noop, flashImpactBanner: noop, onRoundReveal: (st) => eventsLog.push('REVEAL:' + st.revealResults.length),
  onGameOver: () => eventsLog.push('GAMEOVER'), revealProgressiveHint: noop,
  showWaitingLockBanner: noop, updateRoundTimer: noop, syncProfileInputs: noop
};

const deck = new sandbox.TBDeck.QuestionDeck(worldMap);
const game = new sandbox.TBGame.GameController({ worldMap, deck, globe: mockGlobe, sound: mockSound, ui: mockUI });
game.updateProfile({ name: 'VALENTIN', avatar: 'prism', color: '#CCFF00' });
game.startSoloArena();
game.net.role = 'HOST';
game._hostAddPlayer('p_alex', { name: 'ALEX', avatar: 'interceptor', color: '#FF3B1D' });
game.updateSettings({ mode: 'survival', startHp: 6000 });
game._hostStartNextRound();

const q = game.state.question;
const cGeom = q.countryId ? worldMap.get(q.countryId) : null;
const exactLat = q.lat != null ? q.lat : (sandbox.TBCountries.BY_ID.get(q.countryId)?.capLat ?? cGeom.center.lat);
const exactLon = q.lon != null ? q.lon : (sandbox.TBCountries.BY_ID.get(q.countryId)?.capLon ?? cGeom.center.lon);

// Player 1 locks bullseye! Verify round does NOT reveal yet until Player 2 guesses!
game._hostHandleMessage(game.net.myId, { type: 'SUBMIT_GUESS', lat: exactLat, lon: exactLon, timeTakenSec: 1.8 });
if (game.state.phase !== 'PLAYING') throw new Error('Anti-cheat failed: round revealed before P2 guessed!');

// Player 2 uses EMP & guesses far away -> triggers synchronized reveal!
game._hostHandleMessage('p_alex', { type: 'USE_POWERUP', kind: 'emp' });
game._hostHandleMessage('p_alex', { type: 'SUBMIT_GUESS', lat: -exactLat, lon: exactLon > 0 ? exactLon - 120 : exactLon + 120, timeTakenSec: 4.2 });

// Wait 350ms for the dramatic 280ms sync reveal delay
setTimeout(async () => {
  if (game.state.phase !== 'REVEAL') {
    console.error('Expected REVEAL phase, got:', game.state.phase);
    process.exit(1);
  }
  const r1 = game.state.revealResults.find((r) => r.playerId === game.net.myId);
  const r2 = game.state.revealResults.find((r) => r.playerId === 'p_alex');
  console.log('[5] Synchronized 2P Survival Round Test: PASSED!');
  console.log('    Question:', q.type, '->', q.answerTitle);
  console.log('    P1 (Bullseye):', { distKm: Math.round(r1.distKm), pts: r1.points, hpDelta: r1.hpDelta });
  console.log('    P2 (Far):     ', { distKm: Math.round(r2.distKm), pts: r2.points, hpDelta: r2.hpDelta });
  game._clearTimers();

  // 7. Live HTTP spot check on 5 random monument photos & 5 FlagCDN flags!
  const samplePhotos = [0, 18, 42, 65, 88].map((i) => sandbox.TBMonuments[i]?.photo).filter(Boolean);
  const sampleFlags = ['fr', 'jp', 'br', 'za', 'np'].map((iso) => sandbox.TBCountries.getFlagUrl(iso, 320));
  const checkUrl = (u) => new Promise((res) => {
    https.get(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (r) => {
      res({ status: r.statusCode, type: r.headers['content-type'] });
      r.destroy();
    }).on('error', (e) => res({ status: 0, err: e.message }));
  });
  const statuses = await Promise.all([...samplePhotos, ...sampleFlags].map(checkUrl));
  const allOk = statuses.every((s) => s.status === 200);
  console.log('[6] Live HTTP 200 check (5 Wikimedia photos + 5 FlagCDN flags):', allOk ? 'ALL 10/10 HTTP 200!' : statuses);
  process.exit(allOk ? 0 : 1);
}, 400);
