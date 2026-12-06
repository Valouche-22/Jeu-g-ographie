// ============================================================================
// TERRA BREAKER 3D v3 — Authoritative Synchronized Match Controller
// Supports Score Race, Survival HP Battle Royale, Esport Duel (BO5/BO7/BO9),
// Sniper Zero-Error mode, Region/Difficulty filters, and choreographed timing!
// ============================================================================
(function (global) {
  'use strict';

  const PROFILE_STORAGE_KEY = 'tb3d_profile_v4';

  const EMOTES = [
    { id: 'gg', label: 'GG', sub: 'Bien joué', accent: '#CCFF00', icon: '★' },
    { id: 'sniped', label: 'SNIPED', sub: 'Chirurgical', accent: '#FF462A', icon: '◎' },
    { id: 'clutch', label: 'CLUTCH', sub: 'Sous pression', accent: '#FFB800', icon: '⚡' },
    { id: 'fire', label: 'EN FEU', sub: 'Inarrêtable', accent: '#FF6B2B', icon: '▲' },
    { id: 'oof', label: 'OOF...', sub: 'À côté !', accent: '#38BDF8', icon: '✕' },
    { id: 'mindblown', label: 'INSANE', sub: 'Incroyable', accent: '#F43F8E', icon: '✦' },
    { id: 'ez', label: 'PROPRE', sub: 'Sans effort', accent: '#00E5A0', icon: '◆' },
    { id: 'salute', label: 'RESPECT', sub: 'Chapeau', accent: '#F2EEE5', icon: '◈' }
  ];

  const XP_PER_LEVEL = 500;
  function getRankInfo(totalXp = 0) {
    const xp = Math.max(0, Math.floor(Number(totalXp) || 0));
    const level = Math.floor(xp / XP_PER_LEVEL) + 1;
    const xpInLevel = xp % XP_PER_LEVEL;
    const pct = Math.min(100, Math.round((xpInLevel / XP_PER_LEVEL) * 100));
    let rank = 'RECRUE';
    if (level >= 25) rank = 'MAÎTRE TERRESTRE';
    else if (level >= 15) rank = 'LÉGENDE ORBITALE';
    else if (level >= 10) rank = 'COMMANDANT';
    else if (level >= 6) rank = 'PILOTE D\'ÉLITE';
    else if (level >= 3) rank = 'ÉCLAIREUR';
    return { xp, level, rank, xpInLevel, xpNeeded: XP_PER_LEVEL, pct };
  }

  function loadProfile() {
    const fallback = {
      name: '',
      avatar: 'interceptor',
      pilot: 'astronaut',
      hat: 'none',
      glasses: 'none',
      back: 'none',
      color: '#CCFF00',
      callsign: 'CARTOGRAPHE',
      xp: 0
    };
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (!raw) return fallback;
      return { ...fallback, ...JSON.parse(raw) };
    } catch {
      return fallback;
    }
  }

  function saveProfile(p) {
    try { localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(p)); } catch {}
  }

  class GameController {
    constructor({ worldMap, deck, globe, sound, ui }) {
      this.worldMap = worldMap;
      this.deck = deck;
      this.globe = globe;
      this.sound = sound;
      this.ui = ui;

      this.profile = loadProfile();
      this.net = new global.TBNetwork.NetworkEngine({
        onNetStatus: (st, txt) => this.ui.setNetStatus(st, txt),
        onRoomsUpdated: (rooms) => this.ui.renderDiscoveredRooms(rooms),
        onScanProgress: (pct, txt) => this.ui.setScanProgress(pct, txt),
        onHostValidateJoin: (pid, prof) => this._hostValidateJoin(pid, prof),
        onHostApprovalRequest: (pid, prof) => this.ui.showApprovalPopup(pid, prof),
        onPlayerJoin: (pid, prof) => this._hostAddPlayer(pid, prof),
        onPlayerDisconnect: (pid) => this._hostRemovePlayer(pid),
        onHostReceive: (pid, msg) => this._hostHandleMessage(pid, msg),
        onClientReceive: (msg) => this._clientHandleMessage(msg),
        onJoinRejected: (reason) => this.ui.showToast(reason, 'danger'),
        onHostDisconnected: () => this._onHostDisconnected()
      });

      this.state = this._createEmptyState();
      this.localRoundState = this._freshLocalRoundState();
      this._roundTimerInterval = null;
      this._revealTimeout = null;
      this._stingerDelayTimer = null;
      this._hostGuesses = new Map();
      this._matchStats = new Map();
    }

    _createEmptyState() {
      return {
        code: null,
        hostId: null,
        phase: 'MENU',
        settings: {
          mode: 'chaos',
          region: 'ALL',
          difficulty: 'ALL',
          targetScore: 10000,
          startHp: 6000,
          roundsToWin: 5,
          roundDuration: 15,
          maxPlayers: 5,
          powerups: true,
          bossRounds: true,
          requireApproval: false,
          valoMap: 'venezia',
          valoTeamSize: 3,
          valoBotDiff: 'normal'
        },
        players: [],
        roundNum: 0,
        isBoss: false,
        zoneMult: 1.0,
        question: null,
        roundDurationSec: 15,
        revealResults: null,
        roundWinnerName: null,
        winnerIds: [],
        matchSummary: null
      };
    }

    _freshLocalRoundState() {
      return {
        submitted: false,
        canAcceptClick: false,
        roundStartLocalMs: 0,
        durationSec: 15,
        cryoUsed: false,
        allInUsed: false,
        radarUsed: false,
        empUsed: false,
        hintShown: false,
        lastTickSec: -1
      };
    }

    start() {
      this.net.startScanner();
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
    }

    updateProfile(patch) {
      this.profile = { ...this.profile, ...patch };
      if (this.profile.name) this.profile.name = this.profile.name.trim().slice(0, 18);
      saveProfile(this.profile);
      if (this.state.phase === 'LOBBY') {
        this.net.sendToHost({ type: 'UPDATE_PROFILE', profile: this.profile });
      }
    }

    ensureValidName() {
      if (!this.profile.name || !this.profile.name.trim()) {
        const rand = 'PILOTE-' + Math.floor(100 + Math.random() * 899);
        this.updateProfile({ name: rand });
        this.ui.syncProfileInputs(this.profile);
      }
      return this.profile.name.trim();
    }

    async createMultiplayerRoom() {
      this.ensureValidName();
      this.sound.playClick();
      const res = await this.net.createRoom(() => this._getPublicRoomInfo());
      this.state = this._createEmptyState();
      this.state.code = res.code;
      this.state.hostId = this.net.myId;
      this.state.phase = 'LOBBY';
      this.state.players = [this._makePlayerObj(this.net.myId, this.profile, true)];
      this._syncStateEverywhere();
      this.ui.showToast(`Salon ${res.code} ouvert ! Partagez le code ou attendez vos amis.`, 'success');
      return res;
    }

    startSoloArena() {
      this.ensureValidName();
      this.sound.playClick();
      this.net.startSolo();
      this.state = this._createEmptyState();
      this.state.code = 'SOLO';
      this.state.hostId = this.net.myId;
      this.state.phase = 'LOBBY';
      this.state.settings.maxPlayers = 1;
      this.state.players = [this._makePlayerObj(this.net.myId, this.profile, true)];
      this._syncStateEverywhere();
    }

    async joinMultiplayerRoom(code) {
      this.ensureValidName();
      this.sound.playClick();
      await this.net.joinRoom(code, this.profile);
    }

    leaveCurrentRoom() {
      this.sound.playClick();
      this._clearTimers();
      this.net.leaveRoom(true);
      this.state = this._createEmptyState();
      this.globe.clearRoundVisuals();
      this.globe.syncPlayers([]);
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);
      this.ui.onStateUpdate(this.state, this.net.myId);
    }

    approveJoinRequest(playerId, accepted) {
      this.sound.playClick();
      this.net.resolveApproval(playerId, accepted);
    }

    _onHostDisconnected() {
      this._clearTimers();
      this.state = this._createEmptyState();
      this.globe.clearRoundVisuals();
      this.globe.syncPlayers([]);
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);
      this.ui.showToast('L\'hôte a fermé le salon.', 'danger');
      this.ui.onStateUpdate(this.state, this.net.myId);
    }

    _getPublicRoomInfo() {
      const host = this.state.players.find((p) => p.isHost);
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === this.state.settings.mode);
      return {
        code: this.state.code,
        hostName: host ? host.name : this.profile.name,
        playersCount: this.state.players.length,
        maxPlayers: this.state.settings.mode === 'valorant' ? 10 : this.state.settings.maxPlayers,
        mode: modeObj ? modeObj.name : this.state.settings.mode,
        targetScore: this.state.settings.targetScore,
        inGame: this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER'
      };
    }

    _makePlayerObj(id, prof, isHost) {
      const takenColors = new Set(this.state.players.map((p) => p.color));
      let color = prof.color || '#CCFF00';
      if (takenColors.has(color)) {
        const free = global.TBGlobe.PLAYER_COLORS.find((c) => !takenColors.has(c.hex));
        if (free) color = free.hex;
      }
      return {
        id,
        name: (prof.name || 'PILOTE').slice(0, 18),
        avatar: prof.avatar || 'interceptor',
        pilot: prof.pilot || 'astronaut',
        hat: prof.hat || 'none',
        glasses: prof.glasses || 'none',
        back: prof.back || 'none',
        color,
        callsign: prof.callsign || 'CARTOGRAPHE',
        isHost: Boolean(isHost),
        inLobby: true,
        lobbyReady: Boolean(isHost),
        score: 0,
        roundWins: 0,
        hp: this.state.settings.startHp,
        maxHp: this.state.settings.startHp,
        alive: true,
        streak: 0,
        hasGuessed: false,
        readyForNext: false,
        powerups: { radar: 2, allin: 2, cryo: 2, emp: 2 }
      };
    }

    _hostValidateJoin(playerId, profile) {
      const maxCap = this.state.settings.mode === 'valorant' ? 10 : this.state.settings.maxPlayers;
      if (this.state.players.length >= maxCap) {
        return { allowed: false, reason: `Le salon ${this.state.code} est complet.` };
      }
      if (this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER') {
        return { allowed: false, reason: 'Une partie est déjà en cours dans ce salon.' };
      }
      return { allowed: true, requireApproval: Boolean(this.state.settings.requireApproval) };
    }

    _hostAddPlayer(playerId, profile) {
      if (this.state.players.some((p) => p.id === playerId)) return;
      const p = this._makePlayerObj(playerId, profile, false);
      this.state.players.push(p);
      this.sound.playOpponentLock();
      this.ui.showToast(`${p.name} a rejoint le salon`, 'info');
      this._syncStateEverywhere();
    }

    _hostRemovePlayer(playerId) {
      const idx = this.state.players.findIndex((p) => p.id === playerId);
      if (idx === -1) return;
      const removed = this.state.players.splice(idx, 1)[0];
      this._hostGuesses.delete(playerId);
      this.ui.showToast(`${removed.name} a quitté le salon`, 'warn');
      this._syncStateEverywhere();
      if (this.state.phase === 'PLAYING') this._checkAllGuessed();
    }

    isHost() {
      return this.net.role === 'HOST' || this.net.role === 'SOLO';
    }

    updateSettings(patch) {
      if (!this.isHost()) return;
      this.sound.playClick();
      this.state.settings = { ...this.state.settings, ...patch };
      if (patch.mode) {
        const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === patch.mode);
        if (modeObj && modeObj.defaultDuration) {
          this.state.settings.roundDuration = modeObj.defaultDuration;
        }
      }
      this._syncStateEverywhere();
    }

    startMatch() {
      if (!this.isHost()) return;
      this._clearTimers();

      this._matchStats.clear();
      for (const p of this.state.players) {
        p.score = 0;
        p.roundWins = 0;
        p.hp = this.state.settings.startHp;
        p.maxHp = this.state.settings.startHp;
        p.alive = true;
        p.streak = 0;
        p.hasGuessed = false;
        p.readyForNext = false;
        p.powerups = {
          radar: 2,
          allin: 2,
          cryo: 2,
          emp: this.state.players.length > 1 ? 2 : 0
        };
        this._matchStats.set(p.id, {
          bullseyes: 0,
          bestDistKm: Infinity,
          totalDistKm: 0,
          guessCount: 0,
          maxStreak: 0
        });
      }

      this.state.roundNum = 0;
      this.state.isBoss = false;
      this.state.zoneMult = 1.0;
      this.state.winnerIds = [];
      this.state.revealResults = null;
      this.state.roundWinnerName = null;
      this.state.matchSummary = null;

      // LEAGUE OF LEGENDS 3D MOBA LAUNCH!
      if (this.state.settings.mode === 'lol') {
        this.state.phase = 'LOL';
        for (const p of this.state.players) {
          p.inLobby = false;
          p.lobbyReady = false;
        }
        const lolPayload = {
          type: 'LOL_START',
          hostId: this.state.hostId,
          settings: this.state.settings,
          players: this.state.players
        };
        this.net.broadcastFromHost(lolPayload);
        this._clientHandleMessage(lolPayload);
        return;
      }

      // VALORANT • VÉLOCITÉ FULL 3D FPS LAUNCH!
      if (this.state.settings.mode === 'valorant') {
        this.state.phase = 'VALORANT';
        for (const p of this.state.players) {
          p.inLobby = false;
          p.lobbyReady = false;
        }
        const valoPayload = {
          type: 'VALO_START',
          hostId: this.state.hostId,
          settings: this.state.settings,
          players: this.state.players
        };
        this.net.broadcastFromHost(valoPayload);
        this._clientHandleMessage(valoPayload);
        return;
      }

      // Solo starts immediately into Round 1 (no empty VERSUS screen!)
      if (this.state.players.length <= 1) {
        this._hostStartNextRound();
        return;
      }

      this.state.phase = 'INTRO';
      this._syncStateEverywhere();

      const introPayload = {
        type: 'MATCH_INTRO',
        players: this.state.players,
        settings: this.state.settings
      };
      this.net.broadcastFromHost(introPayload);
      this._clientHandleMessage(introPayload);

      // Cinema 4.4s transparent broadcast matchup intro over the live 3D Earth
      this._revealTimeout = setTimeout(() => {
        if (this.state.phase === 'INTRO') this._hostStartNextRound();
      }, 4550);
    }

    returnToLobbyInRoom() {
      this._clearTimers();
      this.globe.clearRoundVisuals();
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);

      if (this.isHost()) {
        this.state.phase = 'LOBBY';
        this.state.question = null;
        this.state.revealResults = null;
        const me = this.state.players.find((p) => p.id === this.net.myId);
        if (me) {
          me.inLobby = true;
          me.lobbyReady = true;
        }
        // Notify other players who are already in the lobby (without yanking players still watching the podium!)
        const evt = {
          type: 'LOBBY_PRESENCE',
          players: this.state.players.map((p) => ({ id: p.id, inLobby: p.inLobby !== false, lobbyReady: Boolean(p.lobbyReady) }))
        };
        this.net.broadcastFromHost(evt);
        this.ui.onStateUpdate(this.state, this.net.myId);
      } else {
        // Guest returns locally to the Salon & notifies host to show they're waiting for rematch!
        this.state.phase = 'LOBBY';
        const me = this.state.players.find((p) => p.id === this.net.myId);
        if (me) {
          me.inLobby = true;
          me.lobbyReady = true;
        }
        this.net.sendToHost({ type: 'RETURN_TO_LOBBY' });
        this.ui.onStateUpdate(this.state, this.net.myId);
      }
    }

    sendLobbyEmote(emote = 'dance') {
      if (this.state.phase !== 'LOBBY') return;
      this.net.sendToHost({ type: 'LOBBY_EMOTE', emote });
    }

    toggleLobbyReady() {
      if (this.state.phase !== 'LOBBY' || this.isHost()) return;
      this.sound.playClick();
      this.net.sendToHost({ type: 'TOGGLE_LOBBY_READY' });
    }

    sendValoNet(payload) {
      if (this.state.phase !== 'VALORANT') return;
      this.net.sendToHost({ type: 'VALO_NET', payload });
    }

    finishValorantMatch(result, rematch = false) {
      const myRow = result && Array.isArray(result.summary) ? result.summary.find((r) => r.id === this.net.myId) : null;
      if (myRow) {
        const prevInfo = getRankInfo(this.profile.xp);
        const gain = 140 + (myRow.kills || 0) * 45 + (result.playerWon ? 220 : 60);
        this.profile.xp = (Number(this.profile.xp) || 0) + gain;
        saveProfile(this.profile);
        const nextInfo = getRankInfo(this.profile.xp);
        this.ui.syncProfileInputs(this.profile);
        const scoreTxt = `${result.atkScore} - ${result.defScore}`;
        if (nextInfo.level > prevInfo.level) {
          this.ui.showToast(`★ NIVEAU ${nextInfo.level} ATTEINT ! (${result.playerWon ? 'Victoire' : 'Fin'} ${scoreTxt} • +${gain} XP)`, 'success');
        } else {
          this.ui.showToast(`${result.playerWon ? '🏆 Victoire Valorant' : 'Fin de match Valorant'} (${scoreTxt}) • ${myRow.kills} kills • +${gain} XP`, result.playerWon ? 'success' : 'info');
        }
      }
      if (rematch && this.isHost()) {
        this.startMatch();
      } else {
        this.returnToLobbyInRoom();
      }
    }

    _hostStartNextRound() {
      if (!this.isHost()) return;
      this._clearTimers();

      this.state.roundNum += 1;
      const modeId = this.state.settings.mode;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === modeId) || global.TBDeck.GAME_MODES[0];
      const isSurvival = modeObj.ruleType === 'survival';
      const isDuel = modeObj.ruleType === 'duel';

      this.state.isBoss = Boolean(!isDuel && this.state.settings.bossRounds && this.state.roundNum % 4 === 0);
      this.state.zoneMult = isSurvival ? Number((1 + (this.state.roundNum - 1) * 0.25).toFixed(2)) : 1.0;
      this.state.roundDurationSec = modeId === 'blitz' ? 8 : this.state.settings.roundDuration;
      this.state.question = this.deck.drawNext(
        modeId,
        this.state.roundNum,
        this.state.settings.region,
        this.state.settings.difficulty
      );
      this.state.revealResults = null;
      this.state.roundWinnerName = null;
      this.state.phase = 'PLAYING';

      // Match Point detection in Duel mode!
      const isMatchPoint =
        isDuel && this.state.players.some((p) => p.roundWins === this.state.settings.roundsToWin - 1);

      this._hostGuesses.clear();
      for (const p of this.state.players) {
        p.hasGuessed = false;
        p.readyForNext = false;
      }

      const payload = {
        type: 'ROUND_START',
        roundNum: this.state.roundNum,
        isBoss: this.state.isBoss,
        isMatchPoint,
        zoneMult: this.state.zoneMult,
        durationSec: this.state.roundDurationSec,
        question: this.state.question,
        players: this.state.players
      };

      this.net.broadcastFromHost(payload);
      this._clientHandleMessage(payload);

      // Account for silky 2.15s cinema broadcast stinger sweep + full round duration + network grace
      this._hostRoundDeadlineMs = Date.now() + (this.state.roundDurationSec + 3.4) * 1000;
      this._hostDeadlineChecker = setInterval(() => {
        if (this.state.phase !== 'PLAYING') {
          clearInterval(this._hostDeadlineChecker);
          return;
        }
        if (Date.now() >= this._hostRoundDeadlineMs) {
          clearInterval(this._hostDeadlineChecker);
          this._hostFinalizeRound();
        }
      }, 200);
    }

    _hostHandleMessage(playerId, msg) {
      if (!msg) return;

      if (msg.type === 'UPDATE_PROFILE') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (p && msg.profile) {
          p.name = (msg.profile.name || p.name).slice(0, 18);
          p.avatar = msg.profile.avatar || p.avatar;
          p.pilot = msg.profile.pilot || p.pilot || 'astronaut';
          p.hat = msg.profile.hat != null ? msg.profile.hat : (p.hat || 'none');
          p.glasses = msg.profile.glasses != null ? msg.profile.glasses : (p.glasses || 'none');
          p.back = msg.profile.back != null ? msg.profile.back : (p.back || 'none');
          p.color = msg.profile.color || p.color;
          this._syncStateEverywhere();
        }
        return;
      }

      if (msg.type === 'SUBMIT_GUESS' && this.state.phase === 'PLAYING') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (!p || !p.alive || this._hostGuesses.has(playerId)) return;

        this._hostGuesses.set(playerId, {
          lat: msg.lat,
          lon: msg.lon,
          timeTakenSec: Math.max(0.15, Number(msg.timeTakenSec) || this.state.roundDurationSec),
          allInActive: Boolean(msg.allInActive),
          cryoActive: Boolean(msg.cryoActive)
        });
        p.hasGuessed = true;

        const lockEvt = {
          type: 'PLAYER_LOCKED',
          playerId,
          name: p.name,
          color: p.color,
          timeTakenSec: msg.timeTakenSec
        };
        this.net.broadcastFromHost(lockEvt);
        this._clientHandleMessage(lockEvt);

        this._checkAllGuessed();
        return;
      }

      if (msg.type === 'USE_POWERUP' && this.state.phase === 'PLAYING') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (!p || !p.alive || !this.state.settings.powerups) return;
        const kind = msg.kind;
        if (!p.powerups || (p.powerups[kind] || 0) <= 0) return;

        p.powerups[kind] -= 1;
        if (kind === 'cryo') {
          this._hostRoundDeadlineMs = Math.max(this._hostRoundDeadlineMs, Date.now() + 5600);
        }

        const evt = {
          type: 'POWERUP_EVENT',
          playerId,
          name: p.name,
          color: p.color,
          kind,
          players: this.state.players
        };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
        return;
      }

      if (msg.type === 'RETURN_TO_LOBBY') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (p) {
          p.inLobby = true;
          p.lobbyReady = true;
          const evt = {
            type: 'LOBBY_PRESENCE',
            players: this.state.players.map((pl) => ({ id: pl.id, inLobby: pl.inLobby !== false, lobbyReady: Boolean(pl.lobbyReady) }))
          };
          this.net.broadcastFromHost(evt);
          this._clientHandleMessage(evt);
        }
        return;
      }

      if (msg.type === 'TOGGLE_LOBBY_READY') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (p) {
          p.lobbyReady = !p.lobbyReady;
          this._syncStateEverywhere();
        }
        return;
      }

      if (msg.type === 'VALO_NET' && this.state.phase === 'VALORANT') {
        const evt = { type: 'VALO_NET', payload: msg.payload };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
        return;
      }

      if (msg.type === 'LOBBY_EMOTE') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (!p) return;
        const evt = { type: 'LOBBY_EMOTE_EVENT', playerId, emote: msg.emote || 'dance' };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
        return;
      }

      if (msg.type === 'EMOTE') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (!p) return;
        const evt = {
          type: 'EMOTE_EVENT',
          playerId,
          name: p.name,
          color: p.color,
          emoteId: msg.emoteId
        };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
        return;
      }

      if (msg.type === 'READY_NEXT' && this.state.phase === 'REVEAL') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (p) p.readyForNext = true;
        const allReady = this.state.players.every((x) => !x.alive || x.readyForNext);
        if (allReady || (playerId === this.state.hostId && this.state.players.length === 1)) {
          this._hostAdvanceAfterReveal();
        } else {
          this._syncStateEverywhere();
        }
      }
    }

    _checkAllGuessed() {
      const alivePlayers = this.state.players.filter((p) => p.alive);
      if (alivePlayers.length > 0 && alivePlayers.every((p) => this._hostGuesses.has(p.id))) {
        clearInterval(this._hostDeadlineChecker);
        setTimeout(() => {
          if (this.state.phase === 'PLAYING') this._hostFinalizeRound();
        }, 420);
      }
    }

    _hostFinalizeRound() {
      if (this.state.phase !== 'PLAYING') return;
      clearInterval(this._hostDeadlineChecker);

      const q = this.state.question;
      const countryGeom = q.countryId ? this.worldMap.get(q.countryId) : null;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === this.state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const isSurvival = modeObj.ruleType === 'survival';
      const isDuel = modeObj.ruleType === 'duel';
      const isSniper = Boolean(modeObj.sniperStrict);
      const results = [];

      for (const p of this.state.players) {
        if (!p.alive) continue;
        const g = this._hostGuesses.get(p.id);
        const st = this._matchStats.get(p.id) || { bullseyes: 0, bestDistKm: Infinity, totalDistKm: 0, guessCount: 0, maxStreak: 0 };

        if (!g) {
          p.streak = 0;
          results.push({
            playerId: p.id,
            name: p.name,
            color: p.color,
            avatar: p.avatar,
            timedOut: true,
            clickLat: null,
            clickLon: null,
            distKm: 9999,
            inside: false,
            bullseye: false,
            lightning: false,
            allInWon: false,
            points: 0,
            hpDelta: 0,
            wonRound: false,
            timeTakenSec: this.state.roundDurationSec
          });
          continue;
        }

        const geoEval =
          q.targetType === 'point' && q.lat != null && q.lon != null
            ? global.TBGeo.evaluatePointGuess(g.lat, g.lon, q.lat, q.lon)
            : global.TBGeo.evaluateCountryGuess(g.lat, g.lon, countryGeom, q.lat, q.lon);

        let scoreRes = global.TBGeo.computeRoundScore({
          distKm: geoEval.distKm,
          inside: geoEval.inside,
          timeTakenSec: g.timeTakenSec,
          roundDurationSec: this.state.roundDurationSec,
          diff: q.diff,
          targetType: q.targetType,
          isBoss: this.state.isBoss,
          streak: p.streak,
          allInActive: g.allInActive,
          cryoActive: g.cryoActive
        });

        // SNIPER ZERO-ERROR strict threshold (250 km max!)
        if (isSniper && !geoEval.inside && geoEval.distKm > 250) {
          scoreRes = { ...scoreRes, points: 0, geoRatio: 0, bullseye: false, allInWon: false };
        }

        let bonusCharge = null;
        if (scoreRes.geoRatio >= 0.45) {
          p.streak += 1;
          if (p.streak > st.maxStreak) st.maxStreak = p.streak;
          if (this.state.settings.powerups && p.streak % 3 === 0) {
            const keys = this.state.players.length > 1 ? ['radar', 'allin', 'cryo', 'emp'] : ['radar', 'allin', 'cryo'];
            bonusCharge = keys[Math.floor(Math.random() * keys.length)];
            p.powerups[bonusCharge] = (p.powerups[bonusCharge] || 0) + 1;
          }
        } else {
          p.streak = 0;
        }

        if (scoreRes.bullseye) st.bullseyes += 1;
        if (geoEval.distKm < st.bestDistKm) st.bestDistKm = geoEval.distKm;
        st.totalDistKm += geoEval.distKm;
        st.guessCount += 1;
        this._matchStats.set(p.id, st);

        p.score += scoreRes.points;

        results.push({
          playerId: p.id,
          name: p.name,
          color: p.color,
          avatar: p.avatar,
          timedOut: false,
          clickLat: g.lat,
          clickLon: g.lon,
          nearestLat: geoEval.nearestLat,
          nearestLon: geoEval.nearestLon,
          distKm: geoEval.distKm,
          inside: geoEval.inside,
          bullseye: scoreRes.bullseye,
          lightning: scoreRes.lightning,
          allInWon: scoreRes.allInWon,
          allInActive: g.allInActive,
          points: scoreRes.points,
          hpDelta: 0,
          wonRound: false,
          bonusCharge,
          timeTakenSec: g.timeTakenSec
        });
      }

      // Sort by points descending, then distance ascending, then speed ascending
      results.sort((a, b) => b.points - a.points || a.distKm - b.distKm || a.timeTakenSec - b.timeTakenSec);

      // DUEL ESPORT: Round Winner earns +1 round win!
      let roundWinnerName = null;
      if (isDuel && results.length > 0 && !results[0].timedOut) {
        const top = results[0];
        if (this.state.players.length === 1) {
          if (top.points > 0) {
            top.wonRound = true;
            const wp = this.state.players.find((x) => x.id === top.playerId);
            if (wp) wp.roundWins += 1;
            roundWinnerName = top.name;
          }
        } else {
          const second = results[1];
          // Must clearly beat 2nd place (or faster on mutual Bullseye)
          if (!second || top.points > second.points || top.distKm < second.distKm - 1 || top.timeTakenSec < second.timeTakenSec) {
            top.wonRound = true;
            const wp = this.state.players.find((x) => x.id === top.playerId);
            if (wp) wp.roundWins += 1;
            roundWinnerName = top.name;
          }
        }
      }

      // SURVIVAL BATTLE ROYALE HP DAMAGE
      const eliminatedNames = [];
      if (isSurvival && results.length > 0) {
        if (results.length > 1) {
          const topPts = Math.max(...results.map((r) => r.points));
          for (const r of results) {
            const dmg = Math.round(Math.max(0, topPts - r.points) * 0.72 * this.state.zoneMult);
            r.hpDelta = -dmg;
            const p = this.state.players.find((x) => x.id === r.playerId);
            if (p) {
              p.hp = Math.max(0, p.hp - dmg);
              if (p.hp <= 0) {
                p.alive = false;
                eliminatedNames.push(p.name);
              }
            }
          }
        } else {
          const r = results[0];
          const dmg = r.bullseye ? 0 : Math.min(2500, Math.round(r.distKm * 0.85 * this.state.zoneMult));
          r.hpDelta = -dmg;
          const p = this.state.players.find((x) => x.id === r.playerId);
          if (p) {
            p.hp = Math.max(0, p.hp - dmg);
            if (p.hp <= 0) {
              p.alive = false;
              eliminatedNames.push(p.name);
            }
          }
        }
      }

      this.state.phase = 'REVEAL';
      this.state.revealResults = results;
      this.state.roundWinnerName = roundWinnerName;

      const revealPayload = {
        type: 'ROUND_REVEAL',
        question: q,
        results,
        roundWinnerName,
        eliminatedNames,
        players: this.state.players,
        revealDurationSec: 7.5
      };

      this.net.broadcastFromHost(revealPayload);
      this._clientHandleMessage(revealPayload);

      this._revealTimeout = setTimeout(() => {
        if (this.state.phase === 'REVEAL') this._hostAdvanceAfterReveal();
      }, 7500);
    }

    _hostAdvanceAfterReveal() {
      if (!this.isHost()) return;
      this._clearTimers();

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === this.state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      let gameOver = false;
      let winners = [];

      if (ruleType === 'survival') {
        const alive = this.state.players.filter((p) => p.alive);
        if (this.state.players.length > 1) {
          if (alive.length <= 1) {
            gameOver = true;
            winners = alive.length === 1 ? [alive[0].id] : [[...this.state.players].sort((a, b) => b.score - a.score)[0].id];
          }
        } else if (alive.length === 0) {
          gameOver = true;
          winners = [this.state.players[0].id];
        }
      } else if (ruleType === 'duel') {
        const reached = this.state.players.filter((p) => p.roundWins >= this.state.settings.roundsToWin);
        if (reached.length > 0) {
          gameOver = true;
          const maxW = Math.max(...this.state.players.map((p) => p.roundWins));
          winners = this.state.players.filter((p) => p.roundWins === maxW).map((p) => p.id);
        }
      } else {
        const reached = this.state.players.filter((p) => p.score >= this.state.settings.targetScore);
        if (reached.length > 0) {
          gameOver = true;
          const maxScore = Math.max(...this.state.players.map((p) => p.score));
          winners = this.state.players.filter((p) => p.score === maxScore).map((p) => p.id);
        }
      }

      if (gameOver) {
        this.state.phase = 'GAMEOVER';
        this.state.winnerIds = winners;
        const summary = this.state.players
          .map((p) => {
            const st = this._matchStats.get(p.id) || {};
            return {
              id: p.id,
              name: p.name,
              color: p.color,
              avatar: p.avatar,
              pilot: p.pilot || 'astronaut',
              hat: p.hat || 'none',
              glasses: p.glasses || 'none',
              back: p.back || 'none',
              score: p.score,
              roundWins: p.roundWins,
              hp: p.hp,
              alive: p.alive,
              bullseyes: st.bullseyes || 0,
              bestDistKm: st.bestDistKm === Infinity || st.bestDistKm == null ? null : Math.round(st.bestDistKm),
              avgDistKm: st.guessCount ? Math.round(st.totalDistKm / st.guessCount) : null,
              maxStreak: st.maxStreak || 0
            };
          })
          .sort((a, b) =>
            ruleType === 'survival'
              ? b.hp - a.hp || b.score - a.score
              : ruleType === 'duel'
                ? b.roundWins - a.roundWins || b.score - a.score
                : b.score - a.score
          );

        this.state.matchSummary = summary;
        const payload = {
          type: 'GAME_OVER',
          winnerIds: winners,
          summary,
          roundNum: this.state.roundNum,
          players: this.state.players
        };
        this.net.broadcastFromHost(payload);
        this._clientHandleMessage(payload);
      } else {
        this._hostStartNextRound();
      }
    }

    _syncStateEverywhere() {
      const payload = {
        type: 'STATE_SYNC',
        state: {
          code: this.state.code,
          hostId: this.state.hostId,
          phase: this.state.phase,
          settings: this.state.settings,
          players: this.state.players,
          roundNum: this.state.roundNum,
          isBoss: this.state.isBoss,
          zoneMult: this.state.zoneMult
        }
      };
      this.net.broadcastFromHost(payload);
      this._clientHandleMessage(payload);
    }

    _clientHandleMessage(msg) {
      if (!msg) return;

      if (msg.type === 'STATE_SYNC') {
        this.state = { ...this.state, ...msg.state };
        this.globe.syncPlayers(this.state.players);
        this.ui.onStateUpdate(this.state, this.net.myId);
        return;
      }

      if (msg.type === 'LOL_START') {
        this._stopClientCountdown();
        this.state.phase = 'LOL';
        if (msg.hostId) this.state.hostId = msg.hostId;
        this.state.settings = msg.settings || this.state.settings;
        this.state.players = msg.players || this.state.players;
        this.globe.clearRoundVisuals();
        this.globe.setInteractive(false);
        this.globe.setBossVisuals(false);
        this.ui.onStateUpdate(this.state, this.net.myId);
        if (this.ui && this.ui.launchLolMatch) {
          this.ui.launchLolMatch(this.state, this.net.myId);
        }
        return;
      }

      if (msg.type === 'VALO_START') {
        this._stopClientCountdown();
        this.state.phase = 'VALORANT';
        if (msg.hostId) this.state.hostId = msg.hostId;
        this.state.settings = msg.settings || this.state.settings;
        this.state.players = msg.players || this.state.players;
        this.globe.clearRoundVisuals();
        this.globe.setInteractive(false);
        this.globe.setBossVisuals(false);
        this.ui.onStateUpdate(this.state, this.net.myId);
        if (this.ui && this.ui.launchValorantMatch) {
          this.ui.launchValorantMatch(this.state, this.net.myId, this.isHost());
        }
        return;
      }

      if (msg.type === 'VALO_NET') {
        if (this.state.phase === 'VALORANT' && this.ui && this.ui.handleValoNet) {
          this.ui.handleValoNet(msg.payload);
        }
        return;
      }

      if (msg.type === 'MATCH_INTRO') {
        this.state.phase = 'INTRO';
        this.state.players = msg.players;
        this.state.settings = msg.settings;
        this.globe.clearRoundVisuals();
        this.globe.syncPlayers(this.state.players);
        this.globe.setInteractive(false);
        this.globe.setAutoSpin(true);
        this.sound.playVersusIntro();
        this.ui.playVersusIntro(msg);
        this.ui.onStateUpdate(this.state, this.net.myId);
        return;
      }

      if (msg.type === 'ROUND_START') {
        this._stopClientCountdown();
        clearTimeout(this._stingerDelayTimer);
        this.state.phase = 'PLAYING';
        this.state.roundNum = msg.roundNum;
        this.state.isBoss = msg.isBoss;
        this.state.zoneMult = msg.zoneMult;
        this.state.question = msg.question;
        this.state.roundDurationSec = msg.durationSec;
        this.state.players = msg.players;
        this.state.revealResults = null;

        this.localRoundState = this._freshLocalRoundState();
        this.localRoundState.durationSec = msg.durationSec;

        const me = this.state.players.find((p) => p.id === this.net.myId);
        const canPlay = me ? me.alive : true;
        this.globe.setInteractive(false);

        const applyRoundVisuals = () => {
          if (this.state.phase !== 'PLAYING') return;
          this.globe.clearRoundVisuals();
          this.globe.syncPlayers(this.state.players);
          this.globe.setBossVisuals(msg.isBoss);
          this.globe.setAutoSpin(false);
          if (this.state.settings.region && this.state.settings.region !== 'ALL') {
            this.globe.focusRegion(this.state.settings.region);
          } else {
            this.globe.resetOverview();
          }
          this.ui.onRoundStart(this.state, this.net.myId);
        };

        const stingerTitle = msg.isMatchPoint
          ? 'BALLE DE MATCH'
          : msg.isBoss
            ? 'MANCHE BOSS ×2'
            : `MANCHE ${String(msg.roundNum).padStart(2, '0')}`;

        this.sound.playStinger(msg.isBoss || msg.isMatchPoint);
        const handledByStinger =
          this.ui.playStinger &&
          this.ui.playStinger(stingerTitle, msg.question.typeLabel, msg.isBoss || msg.isMatchPoint, applyRoundVisuals) === true;
        if (!handledByStinger) {
          applyRoundVisuals();
        }

        // Open clicks & start clock right as the cinema broadcast stinger clears the 3D Earth!
        this._stingerDelayTimer = setTimeout(() => {
          if (this.state.phase !== 'PLAYING') return;
          this.localRoundState.roundStartLocalMs = performance.now();
          this.localRoundState.canAcceptClick = true;
          this.globe.setInteractive(canPlay);
          this._startClientCountdown();
        }, 2120);
        return;
      }

      if (msg.type === 'PLAYER_LOCKED') {
        const p = this.state.players.find((x) => x.id === msg.playerId);
        if (p) p.hasGuessed = true;
        this.globe.syncPlayers(this.state.players);
        this.globe.pulseAvatar(msg.playerId, msg.color);
        if (msg.playerId !== this.net.myId) {
          this.sound.playOpponentLock();
          this.ui.showSubtleNotice(`${msg.name} a validé sa réponse`, msg.color);
        }
        this.ui.updateScoreboardOnly(this.state, this.net.myId);
        return;
      }

      if (msg.type === 'POWERUP_EVENT') {
        this.state.players = msg.players;
        this.ui.updateScoreboardOnly(this.state, this.net.myId);
        this.ui.updatePowerupsUI(this.state, this.net.myId, this.localRoundState);

        if (msg.kind === 'emp') {
          this.sound.playPowerup('emp');
          if (msg.playerId !== this.net.myId) {
            this.globe.triggerShake?.(0.06, 0.55);
            this.ui.triggerEMPGlitch(msg.name);
          } else {
            this.ui.showSubtleNotice('Frappe EMP envoyée !', '#CCFF00');
          }
        } else if (msg.kind === 'allin' && msg.playerId !== this.net.myId) {
          this.ui.showSubtleNotice(`${msg.name} joue ALL-IN ×2`, '#FFB800');
        }
        return;
      }

      if (msg.type === 'LOBBY_PRESENCE') {
        if (Array.isArray(msg.players)) {
          for (const st of msg.players) {
            const p = this.state.players.find((x) => x.id === st.id);
            if (p) {
              p.inLobby = st.inLobby;
              p.lobbyReady = st.lobbyReady;
            }
          }
          if (this.state.phase === 'LOBBY') {
            this.ui.onStateUpdate(this.state, this.net.myId);
          }
        }
        return;
      }

      if (msg.type === 'LOBBY_EMOTE_EVENT') {
        if (this.state.phase === 'LOBBY' && this.ui && this.ui.triggerLobbyPlayerEmote) {
          this.ui.triggerLobbyPlayerEmote(msg.playerId, msg.emote);
        }
        return;
      }

      if (msg.type === 'EMOTE_EVENT') {
        this.sound.playEmote();
        this.globe.pulseAvatar(msg.playerId, msg.color, true);
        const em = EMOTES.find((e) => e.id === msg.emoteId) || EMOTES[0];
        this.ui.showBroadcastEmote(msg.name, msg.color, em);
        return;
      }

      if (msg.type === 'ROUND_REVEAL') {
        this._stopClientCountdown();
        clearTimeout(this._stingerDelayTimer);
        this.state.phase = 'REVEAL';
        this.state.players = msg.players;
        this.state.revealResults = msg.results;
        this.state.roundWinnerName = msg.roundWinnerName;
        this.globe.setInteractive(false);
        this.globe.syncPlayers(this.state.players);

        const myRes = msg.results.find((r) => r.playerId === this.net.myId);
        const applyRevealVisuals = () => {
          if (this.state.phase !== 'REVEAL') return;
          this.globe.renderReveal({ question: msg.question, results: msg.results });
          this.ui.onRoundReveal(this.state, this.net.myId, msg.revealDurationSec || 7.5);
          if (myRes) {
            if (myRes.bullseye) this.sound.playReveal('bullseye');
            else if (myRes.points > 0) this.sound.playReveal('good');
            else this.sound.playReveal('miss');
          } else {
            this.sound.playReveal('good');
          }
        };

        const showPostSweepCallout = () => {
          if (this.state.phase !== 'REVEAL') return;
          if (msg.eliminatedNames && msg.eliminatedNames.length > 0) {
            this.sound.playKO();
            this.ui.flashImpactBanner('ÉLIMINATION K.O.', msg.eliminatedNames.join(' & '), '#F43F8E');
          } else if (myRes && myRes.bullseye) {
            this.ui.flashImpactBanner('BULLSEYE', `IMPACT DIRECT • +${myRes.points.toLocaleString('fr-FR')} PTS`, '#2DD4BF');
          } else if (msg.roundWinnerName && this.state.players.length > 1) {
            this.ui.flashImpactBanner('MANCHE REMPORTÉE', msg.roundWinnerName, '#38BDF8');
          }
        };

        if (this.ui.playReplayStinger) {
          this.ui.playReplayStinger(applyRevealVisuals, showPostSweepCallout);
        } else {
          applyRevealVisuals();
          showPostSweepCallout();
        }
        return;
      }

      if (msg.type === 'GAME_OVER') {
        this._stopClientCountdown();
        this.state.phase = 'GAMEOVER';
        this.state.players = msg.players.map((p) => ({ ...p, inLobby: false, lobbyReady: false }));
        this.state.winnerIds = msg.winnerIds;
        this.state.matchSummary = msg.summary;
        this.globe.setInteractive(false);
        this.globe.setBossVisuals(false);
        this.globe.setAutoSpin(true);

        // Award Pilot XP & check for Level-Up!
        const myRow = (msg.summary || []).find((s) => s.id === this.net.myId);
        if (myRow) {
          const prevInfo = getRankInfo(this.profile.xp);
          const won = (msg.winnerIds || []).includes(this.net.myId);
          const gain = 120 + Math.round((myRow.score || 0) / 45) + (won ? 150 : 0) + (myRow.bullseyes || 0) * 60;
          this.profile.xp = (Number(this.profile.xp) || 0) + gain;
          saveProfile(this.profile);
          const nextInfo = getRankInfo(this.profile.xp);
          this.ui.syncProfileInputs(this.profile);
          setTimeout(() => {
            if (nextInfo.level > prevInfo.level) {
              this.ui.showToast(`★ NIVEAU ${nextInfo.level} ATTEINT ! (${nextInfo.rank}) +${gain} XP`, 'success');
            } else {
              this.ui.showToast(`+${gain} XP Pilote (Niv. ${nextInfo.level} • ${nextInfo.rank})`, 'info');
            }
          }, 16200);
        }

        if (!global.TBVictory3D) this.sound.playVictory();
        this.ui.onGameOver(this.state, this.net.myId);
      }
    }

    handleGlobeClick(lat, lon) {
      if (this.state.phase !== 'PLAYING' || this.localRoundState.submitted || !this.localRoundState.canAcceptClick) return;
      const me = this.state.players.find((p) => p.id === this.net.myId);
      if (me && !me.alive) return;

      this.localRoundState.submitted = true;
      const timeTakenSec = Math.max(0.15, (performance.now() - this.localRoundState.roundStartLocalMs) / 1000);

      this.sound.playLockIn();
      this.globe.setInteractive(false);
      this.globe.showOwnLockedPin(lat, lon, me ? me.color : '#CCFF00');
      this.ui.showWaitingLockBanner(timeTakenSec);

      this.net.sendToHost({
        type: 'SUBMIT_GUESS',
        lat,
        lon,
        timeTakenSec,
        allInActive: this.localRoundState.allInUsed,
        cryoActive: this.localRoundState.cryoUsed
      });
    }

    activatePowerup(kind) {
      if (this.state.phase !== 'PLAYING' || this.localRoundState.submitted || !this.localRoundState.canAcceptClick) return;
      if (!this.state.settings.powerups) return;
      const me = this.state.players.find((p) => p.id === this.net.myId);
      if (!me || !me.alive || !me.powerups || (me.powerups[kind] || 0) <= 0) return;

      if (kind === 'radar' && !this.localRoundState.radarUsed) {
        this.localRoundState.radarUsed = true;
        this.sound.playPowerup('radar');
        const q = this.state.question;
        let tLat = q.lat, tLon = q.lon;
        if (tLat == null || tLon == null) {
          const cInfo = global.TBCountries.BY_ID.get(q.countryId);
          const geom = this.worldMap.get(q.countryId);
          tLat = cInfo ? cInfo.capLat : geom ? geom.center.lat : 0;
          tLon = cInfo ? cInfo.capLon : geom ? geom.center.lon : 0;
        }
        const angle = Math.random() * Math.PI * 2;
        const offDeg = 3.0 + Math.random() * 2.8;
        const rLat = Math.max(-75, Math.min(75, tLat + Math.sin(angle) * offDeg));
        const rLon = tLon + (Math.cos(angle) * offDeg) / Math.max(0.35, Math.cos((tLat * Math.PI) / 180));
        this.globe.showRadarZone(rLat, rLon, 1400);
        this.net.sendToHost({ type: 'USE_POWERUP', kind: 'radar' });
      } else if (kind === 'cryo' && !this.localRoundState.cryoUsed) {
        this.localRoundState.cryoUsed = true;
        this.localRoundState.durationSec += 5;
        this.sound.playPowerup('cryo');
        this.ui.showSubtleNotice('Cryo-Stase : +5 secondes', '#38BDF8');
        this.net.sendToHost({ type: 'USE_POWERUP', kind: 'cryo' });
      } else if (kind === 'allin' && !this.localRoundState.allInUsed) {
        this.localRoundState.allInUsed = true;
        this.sound.playPowerup('allin');
        this.ui.showSubtleNotice('Pari All-In ×2 activé', '#FFB800');
        this.net.sendToHost({ type: 'USE_POWERUP', kind: 'allin' });
      } else if (kind === 'emp' && !this.localRoundState.empUsed && this.state.players.length > 1) {
        this.localRoundState.empUsed = true;
        this.net.sendToHost({ type: 'USE_POWERUP', kind: 'emp' });
      }
      this.ui.updatePowerupsUI(this.state, this.net.myId, this.localRoundState);
    }

    sendEmote(emoteId) {
      if (this.state.phase === 'MENU') return;
      this.net.sendToHost({ type: 'EMOTE', emoteId });
    }

    readyForNextRound() {
      if (this.state.phase !== 'REVEAL') return;
      this.sound.playClick();
      this.net.sendToHost({ type: 'READY_NEXT' });
    }

    _startClientCountdown() {
      this._stopClientCountdown();
      this._roundTimerInterval = setInterval(() => {
        if (this.state.phase !== 'PLAYING') {
          this._stopClientCountdown();
          return;
        }
        const elapsed = (performance.now() - this.localRoundState.roundStartLocalMs) / 1000;
        const remain = Math.max(0, this.localRoundState.durationSec - elapsed);
        const pct = Math.max(0, Math.min(100, (remain / this.localRoundState.durationSec) * 100));

        if (!this.localRoundState.hintShown && elapsed >= this.localRoundState.durationSec * 0.52) {
          this.localRoundState.hintShown = true;
          this.ui.revealProgressiveHint(this.state.question);
        }

        const ceilSec = Math.ceil(remain);
        if (!this.localRoundState.submitted && ceilSec <= 4 && ceilSec > 0 && ceilSec !== this.localRoundState.lastTickSec) {
          this.localRoundState.lastTickSec = ceilSec;
          this.sound.playTick(ceilSec <= 2);
        }

        this.ui.updateRoundTimer(remain, pct, this.localRoundState.cryoUsed);
      }, 60);
    }

    _stopClientCountdown() {
      if (this._roundTimerInterval) {
        clearInterval(this._roundTimerInterval);
        this._roundTimerInterval = null;
      }
    }

    _clearTimers() {
      this._stopClientCountdown();
      clearTimeout(this._stingerDelayTimer);
      if (this._hostDeadlineChecker) {
        clearInterval(this._hostDeadlineChecker);
        this._hostDeadlineChecker = null;
      }
      if (this._revealTimeout) {
        clearTimeout(this._revealTimeout);
        this._revealTimeout = null;
      }
    }
  }

  global.TBGame = {
    EMOTES,
    getRankInfo,
    GameController
  };
})(typeof window !== 'undefined' ? window : globalThis);
