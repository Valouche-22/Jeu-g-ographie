// Automated End-to-End Verification Suite for TERRA BREAKER 3D v3
import fs from 'node:fs';
import https from 'node:https';
import vm from 'node:vm';

const html = fs.readFileSync('TERRA_BREAKER_3D.html', 'utf8');

// 1. Verify EVERY getElementById(...) in JS exists in TERRA_BREAKER_3D.html (or dynamic templates)
const jsFiles = ['src/ui/motion-gsap.js', 'src/ui/mode-briefing.js', 'src/ui/app-ui.js', 'src/app.js'];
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
  console, Math, Date, Map, Set, Array, Object, Number, String, Boolean, JSON, Error,
  performance: { now: () => Date.now() },
  setTimeout, clearTimeout, setInterval, clearInterval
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
  'src/engine/social.js',
  'src/engine/game.js'
]) {
  vm.runInContext(fs.readFileSync(f, 'utf8'), sandbox, { filename: f });
}

const topo = JSON.parse(fs.readFileSync('src/data/world-50m.topo.json', 'utf8'));
const worldMap = sandbox.TBGeo.decodeTopoJSON(topo);

// 3. Test ALL active game modes (6 Geo + Missile 3D) + Daily Challenge + Europe filter!
if (sandbox.TBDeck.GAME_MODES.length !== 8) {
  throw new Error('Expected 8 active modes (6 geo + missile + valorant), got ' + sandbox.TBDeck.GAME_MODES.length);
}
for (const mode of sandbox.TBDeck.GAME_MODES) {
  if (mode.ruleType === 'missile') continue;
  const deck = new sandbox.TBDeck.QuestionDeck(worldMap);
  const seen = new Set();
  for (let r = 1; r <= 25; r++) {
    const q = deck.drawNext(mode.id, r, 'ALL', 'ALL');
    if (!q || !q.uid || !q.answerTitle) throw new Error('Invalid question in mode ' + mode.id);
    if (seen.has(q.uid)) throw new Error(`Duplicate question in ${mode.id}: ${q.uid}`);
    seen.add(q.uid);
  }
}
// Verify Daily Challenge deterministic 5-round seed!
const d1 = new sandbox.TBDeck.QuestionDeck(worldMap).drawDailyChallenge('2026-12-06');
const d2 = new sandbox.TBDeck.QuestionDeck(worldMap).drawDailyChallenge('2026-12-06');
if (d1.length !== 5 || d1.map((x) => x.uid).join('|') !== d2.map((x) => x.uid).join('|')) {
  throw new Error('Daily Challenge determinism failed!');
}
// Verify Europe filter works cleanly
const euDeck = new sandbox.TBDeck.QuestionDeck(worldMap);
for (let r = 1; r <= 15; r++) {
  const q = euDeck.drawNext('grand_tour', r, 'Europe', 'ALL');
  if (q.region !== 'Europe') throw new Error('Region filter failed: got ' + q.region);
}
console.log(`[2] All ${sandbox.TBDeck.GAME_MODES.length} core modes (150 draws) + Daily Challenge (5 seeded) + Region Filter: PASSED!`);

// 4. Simulate 2P Esport DUEL (BO9) + Treasure Hunt multi-probe + Passport!
const noop = () => {};
const mockGlobe = {
  syncPlayers: noop, clearRoundVisuals: noop, setInteractive: noop, setAutoSpin: noop,
  setBossVisuals: noop, resetOverview: noop, focusRegion: noop, pulseAvatar: noop,
  showOwnLockedPin: noop, showRadarZone: noop, renderReveal: noop,
  addTourArc: noop, clearTourArcs: noop, addHuntProbe: noop, clearHuntProbes: noop, showCompassHint: noop
};
const mockSound = {
  playClick: noop, playLockIn: noop, playOpponentLock: noop, playTick: noop,
  playStinger: noop, playVersusIntro: noop, playReveal: noop, playPowerup: noop,
  playEmote: noop, playKO: noop, playVictory: noop
};
const mockUI = {
  setNetStatus: noop, renderDiscoveredRooms: noop, setScanProgress: noop,
  showApprovalPopup: noop, showToast: noop, showSubtleNotice: noop,
  onStateUpdate: noop, playVersusIntro: noop, playStinger: noop, onRoundStart: noop,
  updateScoreboardOnly: noop, updatePowerupsUI: noop, triggerEMPGlitch: noop,
  showBroadcastEmote: noop, flashImpactBanner: noop, onRoundReveal: noop,
  onGameOver: noop, revealProgressiveHint: noop,
  showWaitingLockBanner: noop, updateRoundTimer: noop, syncProfileInputs: noop,
  updateHuntHUD: noop, updatePassportBadge: noop,
  clearChat: noop, renderChatHistory: noop, onChatMessage: noop,
  onSocialUpdate: noop, showFriendRequestPopup: noop, showRoomInvitePopup: noop
};

const deck = new sandbox.TBDeck.QuestionDeck(worldMap);
const game = new sandbox.TBGame.GameController({ worldMap, deck, globe: mockGlobe, sound: mockSound, ui: mockUI });
game.updateProfile({ name: 'VALENTIN', avatar: 'prism', color: '#CCFF00' });
game.startSoloArena();
game.net.role = 'HOST';
game._hostAddPlayer('p_alex', { name: 'ALEX', avatar: 'interceptor', color: '#FF462A' });
game.updateSettings({ mode: 'duel', roundsToWin: 5 });
game._hostStartNextRound();

const q = game.state.question;
const cGeom = q.countryId ? worldMap.get(q.countryId) : null;
const exactLat = q.lat != null ? q.lat : (sandbox.TBCountries.BY_ID.get(q.countryId)?.capLat ?? cGeom.center.lat);
const exactLon = q.lon != null ? q.lon : (sandbox.TBCountries.BY_ID.get(q.countryId)?.capLon ?? cGeom.center.lon);

game._hostHandleMessage(game.net.myId, { type: 'SUBMIT_GUESS', lat: exactLat, lon: exactLon, timeTakenSec: 1.9 });
if (game.state.phase !== 'PLAYING') throw new Error('Anti-cheat violated!');
game._hostHandleMessage('p_alex', { type: 'SUBMIT_GUESS', lat: -exactLat, lon: exactLon > 0 ? exactLon - 120 : exactLon + 120, timeTakenSec: 3.5 });

setTimeout(async () => {
  if (game.state.phase !== 'REVEAL') {
    console.error('Expected REVEAL phase, got:', game.state.phase);
    process.exit(1);
  }
  const p1 = game.state.players.find((p) => p.id === game.net.myId);
  if (p1.roundWins !== 1) throw new Error('Duel roundWins failed: ' + p1.roundWins);
  console.log('[3] 2P Esport Duel Round Sync & Anti-Cheat Test: PASSED! (P1 roundWins = 1)');
  game._clearTimers();

  // Live HTTP spot check on sample photos & flags
  const urls = [
    sandbox.TBMonuments[5].photo,
    sandbox.TBMonuments[40].photo,
    sandbox.TBCountries.getFlagUrl('fr', 320),
    sandbox.TBCountries.getFlagUrl('jp', 320)
  ];
  const check = (u) => new Promise((res) => {
    https.get(u, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (r) => { res(r.statusCode); r.destroy(); })
      .on('error', () => res(0));
  });
  const codes = await Promise.all(urls.map(check));
  console.log('[4] Live media HTTP statuses:', codes);
  process.exit(codes.every((c) => c === 200) ? 0 : 1);
}, 520);
