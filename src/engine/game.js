// ============================================================================
// TERRA BREAKER 3D v18.0 — WORLD TOUR EDITION Match Controller
// 6 Core Distinct Geography Modes: Grand Tour 3D, Chasse au Trésor (5 sondes),
// Survie Battle Royale (+Siphon), Duel Esport (5 pouvoirs), Explorateur Photo,
// Blitz Surcharge (+2s Bullseye), + Défi du Jour Mondial & Passeport 197 Pays!
// ============================================================================
(function (global) {
  'use strict';

  const PROFILE_STORAGE_KEY = 'tb3d_profile_v4';
  const PASSPORT_STORAGE_KEY = 'tb3d_passport_v1';
  const DAILY_STORAGE_KEY = 'tb3d_daily_v1';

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

  function loadPassport() {
    const fallback = { stamped: {}, totalBullseyes: 0, totalRounds: 0, bestStreak: 0 };
    try {
      const raw = localStorage.getItem(PASSPORT_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        stamped: parsed && typeof parsed.stamped === 'object' && parsed.stamped ? parsed.stamped : {},
        totalBullseyes: Number(parsed?.totalBullseyes) || 0,
        totalRounds: Number(parsed?.totalRounds) || 0,
        bestStreak: Number(parsed?.bestStreak) || 0
      };
    } catch {
      return fallback;
    }
  }

  function savePassport(pp) {
    try { localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(pp)); } catch {}
  }

  function loadDailyStore() {
    try {
      const raw = localStorage.getItem(DAILY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveDailyStore(store) {
    try { localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(store)); } catch {}
  }

  function resolveModeObj(modeId) {
    const list = (global.TBDeck && global.TBDeck.GAME_MODES) || [];
    return list.find((m) => m.id === modeId) || list[0] || { id: 'grand_tour', name: 'GRAND TOUR MONDIAL', ruleType: 'tour', defaultDuration: 15 };
  }

  class GameController {
    constructor({ worldMap, deck, globe, sound, ui }) {
      this.worldMap = worldMap;
      this.deck = deck;
      this.globe = globe;
      this.sound = sound;
      this.ui = ui;

      this.profile = loadProfile();
      this.passport = loadPassport();
      this._dailyQueue = null;
      this._dailyEmojis = [];
      this._lastTourPt = null;
      this._blitzBonusSec = 0;
      this.net = new global.TBNetwork.NetworkEngine({
        onNetStatus: (st, txt) => this.ui.setNetStatus(st, txt),
        onRoomsUpdated: (rooms) => this.ui.renderDiscoveredRooms(rooms),
        onScanProgress: (pct, txt) => this.ui.setScanProgress(pct, txt),
        onHostValidateJoin: (pid, prof) => this._hostValidateJoin(pid, prof),
        onHostApprovalRequest: (pid, prof) => this._hostRouteApprovalRequest(pid, prof),
        onPlayerJoin: (pid, prof) => this._hostAddPlayer(pid, prof),
        onPlayerDisconnect: (pid) => this._hostRemovePlayer(pid),
        onHostReceive: (pid, msg) => this._hostHandleMessage(pid, msg),
        onClientReceive: (msg) => this._clientHandleMessage(msg),
        onJoinRejected: (reason) => this.ui.showToast(reason, 'danger'),
        onHostDisconnected: () => this._onHostDisconnected(),
        onHostWakeSync: () => { if (this.isHost() && this.state.phase !== 'MENU') this._syncStateEverywhere(); }
      });

      this.state = this._createEmptyState();
      this.localRoundState = this._freshLocalRoundState();
      this._roundTimerInterval = null;
      this._revealTimeout = null;
      this._stingerDelayTimer = null;
      this._hostGuesses = new Map();
      this._matchStats = new Map();
      this.chatMessages = [];
      this._lastChatMs = 0;

      this.social = global.TBSocial
        ? new global.TBSocial.SocialEngine({
            onSocialUpdate: (snap) => this.ui.onSocialUpdate && this.ui.onSocialUpdate(snap),
            onFriendRequest: (req) => {
              if (this.sound && this.sound.playOpponentLock) this.sound.playOpponentLock();
              if (this.ui.showFriendRequestPopup) this.ui.showFriendRequestPopup(req);
            },
            onFriendAccepted: (info) => {
              if (this.sound && this.sound.playClick) this.sound.playClick();
              this.ui.showToast(`👥 ${info.name} a accepté votre demande d'ami !`, 'success');
              if (this.state.phase === 'LOBBY') this.ui.onStateUpdate(this.state, this.net.myId);
            },
            onRoomInvite: (inv) => {
              if (this.sound && this.sound.playOpponentLock) this.sound.playOpponentLock();
              if (this.ui.showRoomInvitePopup) this.ui.showRoomInvitePopup(inv);
            }
          })
        : null;
      if (this.social) {
        this.profile.friendTag = this.social.getMyTag();
      }
    }

    _createEmptyState() {
      return {
        code: null,
        hostId: null,
        leaderId: null,
        phase: 'MENU',
        isDaily: false,
        dailyDateKey: null,
        dailyTotalRounds: 5,
        dailyReport: null,
        settings: {
          mode: 'grand_tour',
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
          valoBotDiff: 'normal',
          missileTheater: 'vallee'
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
        compassUsed: false,
        huntProbes: [],
        bestHuntProbe: null,
        hintShown: false,
        lastTickSec: -1
      };
    }

    getPassport() {
      return this.passport;
    }

    getDailyRecord(dateKey) {
      const key = dateKey || (global.TBDeck && global.TBDeck.getTodayKey ? global.TBDeck.getTodayKey() : new Date().toISOString().slice(0, 10));
      const store = loadDailyStore();
      return store[key] || null;
    }

    _saveDailyResult(dateKey, score, emojis) {
      const store = loadDailyStore();
      const prev = store[dateKey];
      const isNewBest = !prev || score > prev.score;
      const bestScore = isNewBest ? score : prev.score;
      store[dateKey] = {
        score: bestScore,
        lastScore: score,
        emojis: isNewBest ? emojis : (prev.emojis || emojis),
        playedAt: Date.now()
      };
      saveDailyStore(store);
      return { dateKey, score, bestScore, isNewBest, emojis };
    }

    _recordPassportProgress(q, myRes) {
      if (!myRes || myRes.timedOut) return null;
      this.passport.totalRounds = (this.passport.totalRounds || 0) + 1;
      if (myRes.bullseye) this.passport.totalBullseyes = (this.passport.totalBullseyes || 0) + 1;
      const me = this.state.players.find((p) => p.id === this.net.myId);
      if (me && me.streak > (this.passport.bestStreak || 0)) {
        this.passport.bestStreak = me.streak;
      }

      let newlyStamped = null;
      const cid = q && q.countryId;
      if (cid && (myRes.inside || myRes.distKm <= 350)) {
        const existing = this.passport.stamped[cid];
        const roundedKm = Math.round(myRes.distKm || 0);
        if (!existing) {
          this.passport.stamped[cid] = { count: 1, bestKm: roundedKm, firstAt: Date.now() };
          const cObj = global.TBCountries && global.TBCountries.BY_ID ? global.TBCountries.BY_ID.get(cid) : null;
          newlyStamped = {
            countryId: cid,
            name: cObj ? cObj.name : (q.answerTitle || 'Pays'),
            total: Object.keys(this.passport.stamped).length
          };
        } else {
          existing.count = (existing.count || 1) + 1;
          if (roundedKm < (existing.bestKm ?? 9999)) existing.bestKm = roundedKm;
        }
      }
      savePassport(this.passport);
      if (this.ui && this.ui.updatePassportBadge) this.ui.updatePassportBadge(this.passport);
      return newlyStamped;
    }

    startDailyChallenge() {
      this.ensureValidName();
      this.sound.playClick();
      this._clearTimers();
      this.net.startSolo();

      const dateKey = global.TBDeck.getTodayKey ? global.TBDeck.getTodayKey() : new Date().toISOString().slice(0, 10);
      const dailyList = this.deck.drawDailyChallenge ? this.deck.drawDailyChallenge(dateKey) : [];

      this.state = this._createEmptyState();
      this.state.code = 'DAILY';
      this.state.hostId = this.net.myId;
      this.state.leaderId = this.net.myId;
      this.state.phase = 'LOBBY';
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      this.state.isDaily = true;
      this.state.dailyDateKey = dateKey;
      this.state.dailyTotalRounds = dailyList.length || 5;
      this.state.settings.mode = 'grand_tour';
      this.state.settings.maxPlayers = 1;
      this.state.settings.roundDuration = 15;
      this.state.settings.powerups = false;
      this.state.settings.bossRounds = false;
      this.state.players = [this._makePlayerObj(this.net.myId, this.profile, true)];

      this._dailyQueue = dailyList;
      this._dailyEmojis = [];
      this.startMatch();
    }

    start() {
      this.net.startScanner();
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      if (this.social) {
        this.social.start({
          name: this.profile.name || 'PILOTE',
          color: this.profile.color || '#CCFF00',
          pilot: this.profile.pilot || 'astronaut',
          phase: 'MENU',
          roomCode: null,
          modeName: ''
        });
      }
      // Support direct invite link ?join=G001
      try {
        const params = new URLSearchParams(window.location.search);
        const joinCode = (params.get('join') || '').trim().toUpperCase();
        if (joinCode && /^[GHM]\d{3}$/.test(joinCode)) {
          setTimeout(() => {
            if (this.state.phase === 'MENU') {
              this.ui.showToast(`📩 Connexion au salon invité ${joinCode}…`, 'info');
              this.joinMultiplayerRoom(joinCode).catch((err) => {
                this.ui.showToast(err.message || `Salon ${joinCode} introuvable.`, 'danger');
              });
            }
          }, 700);
        }
      } catch {}
    }

    _syncSocialPresence() {
      if (!this.social) return;
      const modeObj = resolveModeObj(this.state.settings.mode);
      const isPublicRoom = Boolean(this.state.code && this.state.code !== 'SOLO' && this.state.code !== 'DAILY');
      this.social.updatePresence({
        name: this.profile.name || 'PILOTE',
        color: this.profile.color || '#CCFF00',
        pilot: this.profile.pilot || 'astronaut',
        phase: this.state.phase,
        roomCode: isPublicRoom ? this.state.code : null,
        modeName: modeObj ? modeObj.name : ''
      });
    }

    getSocialSnapshot() {
      if (!this.social) return { myTag: 'TB-0000', friends: [], online: [], requests: [], invites: [] };
      return {
        myTag: this.social.getMyTag(),
        friends: this.social.getFriends(),
        online: this.social.getOnlinePlayers(),
        requests: this.social.getPendingRequests(),
        invites: this.social.getPendingInvites()
      };
    }

    sendFriendRequest(rawTag, hintInfo = null) {
      if (!this.social) return;
      this.ensureValidName();
      this._syncSocialPresence();
      this.sound.playClick();
      const res = this.social.sendFriendRequest(rawTag, hintInfo);
      if (!res.ok) {
        this.ui.showToast(res.reason || 'Impossible d\'envoyer la demande.', 'warn');
        return;
      }
      if (res.acceptedMutual) {
        this.ui.showToast(`👥 Vous êtes maintenant amis avec ${res.tag} !`, 'success');
      } else if (res.targetOnline) {
        this.ui.showToast(`👥 Demande d'ami envoyée à ${hintInfo?.name || res.tag} !`, 'success');
      } else {
        this.ui.showToast(`👥 Code ${res.tag} ajouté (demande envoyée dès qu'il sera en ligne).`, 'info');
      }
      if (this.state.phase === 'LOBBY') this.ui.onStateUpdate(this.state, this.net.myId);
    }

    acceptFriendRequest(fromTag) {
      if (!this.social) return;
      this.sound.playClick();
      if (this.social.acceptFriendRequest(fromTag)) {
        this.ui.showToast(`👥 Ami ajouté ! Vous pouvez maintenant vous inviter en 1 clic.`, 'success');
        if (this.state.phase === 'LOBBY') this.ui.onStateUpdate(this.state, this.net.myId);
      }
    }

    declineFriendRequest(fromTag) {
      if (!this.social) return;
      this.sound.playClick();
      this.social.declineFriendRequest(fromTag);
    }

    removeFriend(tag) {
      if (!this.social) return;
      this.sound.playClick();
      this.social.removeFriend(tag);
      this.ui.showToast('Ami retiré de votre liste.', 'info');
      if (this.state.phase === 'LOBBY') this.ui.onStateUpdate(this.state, this.net.myId);
    }

    async invitePlayerToSalon(targetTag, targetName = '') {
      if (!this.social) return;
      this.ensureValidName();
      this.sound.playClick();
      // Auto-create a multiplayer salon if player invites directly from Home or Solo!
      if (!this.state.code || this.state.code === 'SOLO' || this.state.code === 'DAILY' || this.state.phase === 'MENU') {
        try {
          await this.createMultiplayerRoom();
        } catch (err) {
          this.ui.showToast(err.message || 'Impossible d\'ouvrir un salon pour inviter.', 'danger');
          return;
        }
      }
      if (this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER') {
        this.ui.showToast('Terminez la manche ou retournez au salon pour inviter un joueur.', 'warn');
        return;
      }
      const modeObj = resolveModeObj(this.state.settings.mode);
      this.social.sendRoomInvite(targetTag, {
        roomCode: this.state.code,
        modeName: modeObj ? modeObj.name : 'GRAND TOUR MONDIAL',
        playersCount: this.state.players.length,
        maxPlayers: this.state.settings.maxPlayers
      });
      this.ui.showToast(`📩 Invitation envoyée à ${targetName || targetTag} (Salon ${this.state.code}) !`, 'success');
    }

    async acceptRoomInvite(inviteId, roomCode) {
      if (this.social && inviteId) this.social.dismissInvite(inviteId);
      if (!roomCode) return;
      if (this.state.code === roomCode && this.state.phase !== 'MENU') {
        this.ui.showToast(`Vous êtes déjà dans le salon ${roomCode}.`, 'info');
        return;
      }
      if (this.state.phase !== 'MENU') {
        this._clearTimers();
        this.net.leaveRoom(false);
      }
      try {
        await this.joinMultiplayerRoom(roomCode);
      } catch (err) {
        this.ui.showToast(err.message || `Impossible de rejoindre le salon ${roomCode}.`, 'danger');
      }
    }

    dismissRoomInvite(inviteId) {
      if (this.social && inviteId) this.social.dismissInvite(inviteId);
    }

    getInviteLink() {
      if (!this.state.code || this.state.code === 'SOLO' || this.state.code === 'DAILY') return '';
      try {
        return `${window.location.origin}${window.location.pathname}?join=${encodeURIComponent(this.state.code)}`;
      } catch {
        return this.state.code;
      }
    }

    updateProfile(patch) {
      this.profile = { ...this.profile, ...patch };
      if (this.social) this.profile.friendTag = this.social.getMyTag();
      if (this.profile.name) this.profile.name = this.profile.name.trim().slice(0, 18);
      saveProfile(this.profile);
      this._syncSocialPresence();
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
      this.state.leaderId = this.net.myId;
      this.state.phase = 'LOBBY';
      this.state.players = [this._makePlayerObj(this.net.myId, this.profile, true)];
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      if (this.net.refreshRoomAnnouncement) this.net.refreshRoomAnnouncement();
      this._syncStateEverywhere();
      this._hostBroadcastSystemChat(`Salon ${res.code} ouvert. Bienvenue dans le chat !`);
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
      this.state.leaderId = this.net.myId;
      this.state.phase = 'LOBBY';
      this.state.settings.maxPlayers = 1;
      this.state.players = [this._makePlayerObj(this.net.myId, this.profile, true)];
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      if (this.net.refreshRoomAnnouncement) this.net.refreshRoomAnnouncement();
      this._syncStateEverywhere();
    }

    async joinMultiplayerRoom(code) {
      this.ensureValidName();
      this.sound.playClick();
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      await this.net.joinRoom(code, this.profile);
    }

    leaveCurrentRoom() {
      this.sound.playClick();
      this._clearTimers();
      this.net.leaveRoom(true);
      this.state = this._createEmptyState();
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      this.globe.clearRoundVisuals();
      if (this.globe.clearTourArcs) this.globe.clearTourArcs();
      this._lastTourPt = null;
      this._dailyQueue = null;
      this._dailyEmojis = [];
      this._blitzBonusSec = 0;
      this.globe.syncPlayers([]);
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);
      this._syncSocialPresence();
      this.ui.onStateUpdate(this.state, this.net.myId);
    }

    _hostRouteApprovalRequest(playerId, profile) {
      const leaderId = this.state.leaderId || this.state.hostId;
      if (leaderId && leaderId !== this.net.myId && this.net.sendToClient) {
        this.net.sendToClient(leaderId, { type: 'APPROVAL_REQUEST', playerId, profile });
      } else {
        this.ui.showApprovalPopup(playerId, profile);
      }
    }

    approveJoinRequest(playerId, accepted) {
      this.sound.playClick();
      if (this.isHost()) {
        this.net.resolveApproval(playerId, accepted);
      } else if (this.isRoomLeader()) {
        this.net.sendToHost({ type: 'LEADER_RESOLVE_APPROVAL', playerId, accepted: Boolean(accepted) });
      }
    }

    _onHostDisconnected() {
      this._clearTimers();
      this.state = this._createEmptyState();
      this.chatMessages = [];
      if (this.ui && this.ui.clearChat) this.ui.clearChat();
      this.globe.clearRoundVisuals();
      if (this.globe.clearTourArcs) this.globe.clearTourArcs();
      this._lastTourPt = null;
      this.globe.syncPlayers([]);
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);
      this.ui.showToast('L\'hôte a fermé le salon.', 'danger');
      this._syncSocialPresence();
      this.ui.onStateUpdate(this.state, this.net.myId);
    }

    _getPublicRoomInfo() {
      if (!this.state || !this.state.code || this.state.phase === 'MENU') return null;
      const leaderId = this.state.leaderId || this.state.hostId;
      const host = this.state.players.find((p) => p.id === leaderId) || this.state.players.find((p) => p.isHost);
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
        friendTag: prof.friendTag || null,
        isHost: Boolean(isHost),
        isLeader: Boolean(isHost),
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
        powerups: { radar: 2, allin: 2, cryo: 2, emp: 2, compass: 2 }
      };
    }

    _hostValidateJoin(playerId, profile) {
      // Allow seamless re-attach for an already-connected mobile player waking up from background!
      if (this.state.players.some((p) => p.id === playerId)) {
        return { allowed: true, requireApproval: false };
      }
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
      if (this.state.players.some((p) => p.id === playerId)) {
        // Re-attached mobile player -> send fresh authoritative state immediately!
        if (this.net.sendToClient) {
          this.net.sendToClient(playerId, this._buildStateSyncPayload());
        }
        return;
      }
      const p = this._makePlayerObj(playerId, profile, false);
      this.state.players.push(p);
      this.sound.playOpponentLock();
      this.ui.showToast(`${p.name} a rejoint le salon`, 'info');
      this._syncStateEverywhere();
      if (this.net.sendToClient && this.chatMessages.length > 0) {
        this.net.sendToClient(playerId, { type: 'CHAT_HISTORY', messages: this.chatMessages.slice(-40) });
      }
      this._hostBroadcastSystemChat(`${p.name} a rejoint le salon.`);
    }

    _hostRemovePlayer(playerId) {
      const idx = this.state.players.findIndex((p) => p.id === playerId);
      if (idx === -1) return;
      const removed = this.state.players.splice(idx, 1)[0];
      this._hostGuesses.delete(playerId);
      this.ui.showToast(`${removed.name} a quitté le salon`, 'warn');

      // Auto-reclaim salon leadership if the delegated leader disconnects
      let leaderReclaimedName = null;
      if (removed.id === this.state.leaderId) {
        this.state.leaderId = this.state.hostId;
        for (const pl of this.state.players) {
          pl.isLeader = pl.id === this.state.leaderId;
          if (pl.isLeader) {
            pl.lobbyReady = true;
            leaderReclaimedName = pl.name;
          }
        }
      }

      this._syncStateEverywhere();
      this._hostBroadcastSystemChat(`${removed.name} a quitté le salon.`);
      if (leaderReclaimedName) {
        this._hostBroadcastSystemChat(`👑 ${leaderReclaimedName} reprend automatiquement les droits du salon.`);
      }
      if (this.state.phase === 'PLAYING') this._checkAllGuessed();
    }

    isHost() {
      return this.net.role === 'HOST' || this.net.role === 'SOLO';
    }

    isRoomLeader() {
      const lid = this.state.leaderId || this.state.hostId;
      return Boolean(lid && lid === this.net.myId);
    }

    transferHostRights(targetPlayerId) {
      if (!this.isRoomLeader() || this.state.phase !== 'LOBBY') return;
      if (!targetPlayerId || targetPlayerId === this.net.myId) return;
      this.sound.playClick();
      this.net.sendToHost({ type: 'TRANSFER_LEADER', targetPlayerId });
    }

    sendChatMessage(rawText) {
      if (this.state.phase === 'MENU') return false;
      const text = String(rawText || '').replace(/\s+/g, ' ').trim().slice(0, 180);
      if (!text) return false;
      const now = Date.now();
      if (now - this._lastChatMs < 350) return false;
      this._lastChatMs = now;
      this.net.sendToHost({ type: 'CHAT_SEND', text });
      return true;
    }

    _hostBroadcastSystemChat(text) {
      if (!this.isHost() || !text) return;
      const evt = {
        type: 'CHAT_EVENT',
        id: 'sys_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        senderId: 'SYSTEM',
        name: 'SYSTÈME',
        color: '#38BDF8',
        isLeader: false,
        system: true,
        text: String(text).slice(0, 200),
        ts: Date.now()
      };
      this.net.broadcastFromHost(evt);
      this._clientHandleMessage(evt);
    }

    _applySettingsPatch(patch, settingsOnlySync = false) {
      if (!patch || typeof patch !== 'object') return;
      this.state.settings = { ...this.state.settings, ...patch };
      if (patch.mode) {
        const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === patch.mode);
        if (modeObj && modeObj.defaultDuration) {
          this.state.settings.roundDuration = modeObj.defaultDuration;
        }
      }
      if (settingsOnlySync) {
        const evt = { type: 'SETTINGS_SYNC', settings: this.state.settings };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
      } else {
        this._syncStateEverywhere();
      }
    }

    updateSettings(patch) {
      if (!this.isRoomLeader()) return;
      this.sound.playClick();
      if (this.isHost()) {
        this._applySettingsPatch(patch);
      } else {
        this.net.sendToHost({ type: 'LEADER_UPDATE_SETTINGS', patch });
      }
    }

    startMatch() {
      if (!this.isRoomLeader()) return;
      const modeId = this.state.settings.mode;
      const shouldBrief = !this.state.isDaily && global.TBBriefing && global.TBBriefing.shouldShow(modeId);

      if (!this.isHost()) {
        this.sound.playClick();
        this.net.sendToHost({ type: 'LEADER_START_MATCH', withBriefing: Boolean(shouldBrief) });
        return;
      }
      if (shouldBrief) {
        this._hostRunBriefingThenStart(modeId);
      } else {
        this._hostStartMatch();
      }
    }

    _hostRunBriefingThenStart(modeId) {
      if (!this.isHost()) return;
      const cfg = global.TBBriefing && global.TBBriefing.BRIEFINGS && global.TBBriefing.BRIEFINGS[modeId];
      if (!cfg) {
        this._hostStartMatch();
        return;
      }
      this._clearTimers();
      this._briefingPendingMode = modeId;
      const payload = { type: 'MODE_BRIEFING', modeId };
      this.net.broadcastFromHost(payload);
      this._clientHandleMessage(payload);
    }

    skipModeBriefing() {
      if (this.isRoomLeader()) {
        this.net.sendToHost({ type: 'SKIP_BRIEFING' });
      }
    }

    _hostStartMatch() {
      if (!this.isHost()) return;
      this._briefingPendingMode = null;
      this._clearTimers();

      this._matchStats.clear();
      this._lastTourPt = null;
      this._blitzBonusSec = 0;
      if (!this.state.isDaily) {
        this._dailyQueue = null;
        this._dailyEmojis = [];
      }
      if (this.globe.clearTourArcs) this.globe.clearTourArcs();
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
          emp: this.state.players.length > 1 ? 2 : 0,
          compass: 2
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

      // FRAPPE MISSILE 3D — 1V1 GTA STUNT MISSILE FIGHT AROUND THE PLANET!
      if (this.state.settings.mode === 'missile') {
        this.state.phase = 'MISSILE';
        for (const p of this.state.players) {
          p.inLobby = false;
          p.lobbyReady = false;
        }
        const theaterKeys = ['vallee', 'canyon', 'alpes'];
        const chosenTheater =
          this.state.settings.missileTheater && theaterKeys.includes(this.state.settings.missileTheater)
            ? this.state.settings.missileTheater
            : theaterKeys[Math.floor(Math.random() * theaterKeys.length)];
        const missilePayload = {
          type: 'MISSILE_START',
          hostId: this.state.hostId,
          leaderId: this.state.leaderId || this.state.hostId,
          theaterId: chosenTheater,
          settings: this.state.settings,
          players: this.state.players
        };
        this.net.broadcastFromHost(missilePayload);
        this._clientHandleMessage(missilePayload);
        return;
      }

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
      if (this.globe.clearTourArcs) this.globe.clearTourArcs();
      this._lastTourPt = null;
      this._blitzBonusSec = 0;
      this.state.isDaily = false;
      this.state.dailyReport = null;
      this._dailyQueue = null;
      this._dailyEmojis = [];
      this.globe.setInteractive(false);
      this.globe.setAutoSpin(true);
      this.globe.setBossVisuals(false);

      if (this.isHost()) {
        this.state.phase = 'LOBBY';
        this.state.question = null;
        this.state.revealResults = null;
        this._syncSocialPresence();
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
      if (this.state.phase !== 'LOBBY' || this.isRoomLeader()) return;
      this.sound.playClick();
      this.net.sendToHost({ type: 'TOGGLE_LOBBY_READY' });
    }

    sendValoNet(payload) {
      if (this.state.phase !== 'VALORANT') return;
      this.net.sendToHost({ type: 'VALO_NET', payload });
    }

    sendMissileNet(payload) {
      if (this.state.phase !== 'MISSILE') return;
      this.net.sendToHost({ type: 'MISSILE_NET', payload });
    }

    finishMissileMatch(result, rematch = false, showCinema = false) {
      if (result) {
        const prevInfo = getRankInfo(this.profile.xp);
        const gain = 130 + (result.destroyedCount || 0) * 55 + (result.ringsHit || 0) * 15 + (result.playerWon ? 240 : 50);
        this.profile.xp = (Number(this.profile.xp) || 0) + gain;
        saveProfile(this.profile);
        const nextInfo = getRankInfo(this.profile.xp);
        this.ui.syncProfileInputs(this.profile);
        if (nextInfo.level > prevInfo.level) {
          this.ui.showToast(`★ NIVEAU ${nextInfo.level} ATTEINT ! (Frappe Missile 3D • +${gain} XP)`, 'success');
        } else {
          this.ui.showToast(
            `${result.playerWon ? '🏆 Village ennemi rasé !' : '💥 Fin de Frappe Missile 3D'} • +${gain} XP`,
            result.playerWon ? 'success' : 'info'
          );
        }
      }
      if (showCinema && result) {
        const me = this.state.players.find((p) => p.id === this.net.myId) || this._makePlayerObj(this.net.myId, this.profile, true);
        const other = this.state.players.find((p) => p.id !== this.net.myId) || {
          id: 'ai_missile',
          name: 'IA MISSILES',
          color: '#EF4444',
          avatar: 'valkyrie',
          pilot: 'cyborg',
          hat: 'helmet',
          glasses: 'visor',
          back: 'jetpack'
        };
        const myRow = {
          id: me.id, name: me.name, color: me.color, avatar: me.avatar,
          pilot: me.pilot, hat: me.hat, glasses: me.glasses, back: me.back,
          destroyedCount: result.destroyedCount || 0,
          hits: result.hits || 0,
          launches: result.launches || 0,
          score: (result.destroyedCount || 0) * 1000
        };
        const otherRow = {
          id: other.id, name: other.name, color: other.color, avatar: other.avatar,
          pilot: other.pilot, hat: other.hat, glasses: other.glasses, back: other.back,
          destroyedCount: result.enemyDestroyedCount || 0,
          hits: result.enemyDestroyedCount || 0,
          launches: Math.max(result.enemyDestroyedCount || 0, 1),
          score: (result.enemyDestroyedCount || 0) * 1000
        };
        const winnerRow = result.playerWon ? myRow : otherRow;
        const loserRow = result.playerWon ? otherRow : myRow;
        this.state.phase = 'GAMEOVER';
        this.state.winnerIds = [winnerRow.id];
        this.state.matchSummary = [winnerRow, loserRow];
        this._syncSocialPresence();
        this.ui.onGameOver(this.state, this.net.myId);
        return;
      }
      if (rematch && this.isRoomLeader()) {
        this.startMatch();
      } else {
        this.returnToLobbyInRoom();
      }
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
      const modeObj = resolveModeObj(this.state.settings.mode);
      const modeId = modeObj.id;
      const isSurvival = modeObj.ruleType === 'survival';
      const isDuel = modeObj.ruleType === 'duel';
      const isBlitz = modeObj.ruleType === 'blitz';
      const isHunt = modeObj.ruleType === 'hunt';

      this.state.isBoss = Boolean(!this.state.isDaily && !isDuel && !isHunt && this.state.settings.bossRounds && this.state.roundNum % 4 === 0);
      this.state.zoneMult = isSurvival ? Number(Math.min(2.8, 1 + (this.state.roundNum - 1) * 0.25).toFixed(2)) : 1.0;

      if (this.state.isDaily) {
        this.state.roundDurationSec = 15;
      } else if (isBlitz) {
        this.state.roundDurationSec = 8 + Math.min(4, this._blitzBonusSec || 0);
        this._blitzBonusSec = 0;
      } else if (isHunt) {
        this.state.roundDurationSec = Math.max(18, this.state.settings.roundDuration || 24);
      } else {
        this.state.roundDurationSec = this.state.settings.roundDuration || modeObj.defaultDuration || 15;
      }

      if (this.state.isDaily && Array.isArray(this._dailyQueue) && this._dailyQueue[this.state.roundNum - 1]) {
        this.state.question = this._dailyQueue[this.state.roundNum - 1];
      } else {
        this.state.question = this.deck.drawNext(
          modeId,
          this.state.roundNum,
          this.state.settings.region,
          this.state.settings.difficulty
        );
      }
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

      if (msg.type === 'SYNC_REQ') {
        if (this.net.sendToClient) {
          this.net.sendToClient(playerId, this._buildStateSyncPayload());
        }
        return;
      }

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
          if (msg.profile.friendTag) p.friendTag = msg.profile.friendTag;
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
          cryoActive: Boolean(msg.cryoActive),
          probeCount: Number(msg.probeCount) || 1,
          huntFound: Boolean(msg.huntFound)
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

      if (msg.type === 'MISSILE_NET' && this.state.phase === 'MISSILE') {
        const evt = { type: 'MISSILE_NET', payload: msg.payload };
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

      if (msg.type === 'CHAT_SEND') {
        const p = this.state.players.find((x) => x.id === playerId);
        if (!p) return;
        const cleanText = String(msg.text || '').replace(/\s+/g, ' ').trim().slice(0, 180);
        if (!cleanText) return;
        const evt = {
          type: 'CHAT_EVENT',
          id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          senderId: p.id,
          name: p.name,
          color: p.color,
          isLeader: p.id === (this.state.leaderId || this.state.hostId),
          system: false,
          text: cleanText,
          ts: Date.now()
        };
        this.net.broadcastFromHost(evt);
        this._clientHandleMessage(evt);
        return;
      }

      if (msg.type === 'TRANSFER_LEADER') {
        const currentLeader = this.state.leaderId || this.state.hostId;
        if (playerId !== currentLeader) return;
        if (this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER') return;
        const fromP = this.state.players.find((x) => x.id === playerId);
        const toP = this.state.players.find((x) => x.id === msg.targetPlayerId);
        if (!toP || toP.id === playerId) return;

        this.state.leaderId = toP.id;
        for (const pl of this.state.players) {
          pl.isLeader = pl.id === toP.id;
          if (pl.isLeader) pl.lobbyReady = true;
        }
        const leaderEvt = {
          type: 'LEADER_CHANGED',
          leaderId: toP.id,
          players: this.state.players,
          fromName: fromP ? fromP.name : 'Chef',
          toName: toP.name
        };
        this.net.broadcastFromHost(leaderEvt);
        this._clientHandleMessage(leaderEvt);
        if (this.state.phase === 'LOBBY') {
          this._syncStateEverywhere();
        }
        this._hostBroadcastSystemChat(`👑 ${leaderEvt.fromName} a transféré les droits du salon à ${toP.name} !`);
        return;
      }

      if (msg.type === 'LEADER_UPDATE_SETTINGS') {
        const currentLeader = this.state.leaderId || this.state.hostId;
        if (playerId !== currentLeader) return;
        if (this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER') return;
        this._applySettingsPatch(msg.patch, this.state.phase === 'GAMEOVER');
        return;
      }

      if (msg.type === 'LEADER_START_MATCH') {
        const currentLeader = this.state.leaderId || this.state.hostId;
        if (playerId !== currentLeader) return;
        if (this.state.phase !== 'LOBBY' && this.state.phase !== 'GAMEOVER') return;
        if (msg.withBriefing) {
          this._hostRunBriefingThenStart(this.state.settings.mode);
        } else {
          this._hostStartMatch();
        }
        return;
      }

      if (msg.type === 'SKIP_BRIEFING') {
        const currentLeader = this.state.leaderId || this.state.hostId;
        if (playerId !== currentLeader || !this._briefingPendingMode) return;
        const stopEvt = { type: 'STOP_BRIEFING' };
        this.net.broadcastFromHost(stopEvt);
        this._clientHandleMessage(stopEvt);
        this._hostStartMatch();
        return;
      }

      if (msg.type === 'LEADER_RESOLVE_APPROVAL') {
        const currentLeader = this.state.leaderId || this.state.hostId;
        if (playerId !== currentLeader) return;
        this.net.resolveApproval(msg.playerId, Boolean(msg.accepted));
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
      const modeObj = resolveModeObj(this.state.settings.mode);
      const isSurvival = modeObj.ruleType === 'survival';
      const isDuel = modeObj.ruleType === 'duel';
      const isHunt = modeObj.ruleType === 'hunt';
      const isPhoto = modeObj.ruleType === 'photo';
      const isBlitz = modeObj.ruleType === 'blitz';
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

        // MODE-SPECIFIC SIGNATURE BONUSES (v18.0 — 6 DISTINCT MODES!)
        let specialTag = null;
        if (isHunt) {
          const found = Boolean(g.huntFound || geoEval.inside || geoEval.distKm <= 180);
          const probes = Math.max(1, Math.min(5, Number(g.probeCount) || 1));
          if (found) {
            const probeBonus = [0, 1400, 1000, 700, 420, 200][probes] || 200;
            scoreRes = { ...scoreRes, points: scoreRes.points + probeBonus, bullseye: true };
            specialTag = `💎 Trésor en ${probes} sonde${probes > 1 ? 's' : ''} (+${probeBonus})`;
          }
        } else if (isPhoto && (geoEval.inside || geoEval.distKm <= 150)) {
          scoreRes = { ...scoreRes, points: scoreRes.points + 500 };
          specialTag = '🦅 Œil de Lynx (+500)';
        } else if (isBlitz && scoreRes.points > 0) {
          const blitzMult = Math.min(2.5, 1 + p.streak * 0.2);
          if (blitzMult > 1.05) {
            scoreRes = { ...scoreRes, points: Math.round(scoreRes.points * blitzMult) };
            specialTag = `🔥 Surcharge ×${blitzMult.toFixed(1)}`;
          }
          if (scoreRes.bullseye) {
            this._blitzBonusSec = Math.min(4, (this._blitzBonusSec || 0) + 2);
            specialTag = (specialTag ? specialTag + ' • ' : '') + '⏱️ +2s manche suiv.';
          }
        }

        let bonusCharge = null;
        if (scoreRes.geoRatio >= 0.45) {
          p.streak += 1;
          if (p.streak > st.maxStreak) st.maxStreak = p.streak;
          if (this.state.settings.powerups && p.streak % 3 === 0) {
            const keys = this.state.players.length > 1
              ? ['radar', 'allin', 'cryo', 'emp', 'compass']
              : ['radar', 'allin', 'cryo', 'compass'];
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
          specialTag,
          probeCount: isHunt ? g.probeCount : null,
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

      // SURVIVAL BATTLE ROYALE HP DAMAGE + PRECISION SIPHON (+400 HP on Bullseye!)
      const eliminatedNames = [];
      if (isSurvival && results.length > 0) {
        if (results.length > 1) {
          const topPts = Math.max(...results.map((r) => r.points));
          for (const r of results) {
            const dmg = Math.round(Math.max(0, topPts - r.points) * 0.72 * this.state.zoneMult);
            const p = this.state.players.find((x) => x.id === r.playerId);
            if (p) {
              if (r.bullseye && dmg === 0) {
                const heal = Math.min(400, Math.max(0, p.maxHp - p.hp));
                p.hp += heal;
                r.hpDelta = heal;
                if (heal > 0) r.specialTag = `💚 Siphon +${heal} HP`;
              } else {
                r.hpDelta = -dmg;
                p.hp = Math.max(0, p.hp - dmg);
                if (p.hp <= 0) {
                  p.alive = false;
                  eliminatedNames.push(p.name);
                }
              }
            }
          }
        } else {
          const r = results[0];
          const p = this.state.players.find((x) => x.id === r.playerId);
          if (p) {
            if (r.bullseye) {
              const heal = Math.min(400, Math.max(0, p.maxHp - p.hp));
              p.hp += heal;
              r.hpDelta = heal;
              if (heal > 0) r.specialTag = `💚 Siphon +${heal} HP`;
            } else {
              const dmg = Math.min(2500, Math.round(r.distKm * 0.85 * this.state.zoneMult));
              r.hpDelta = -dmg;
              p.hp = Math.max(0, p.hp - dmg);
              if (p.hp <= 0) {
                p.alive = false;
                eliminatedNames.push(p.name);
              }
            }
          }
        }
      }

      // Daily Challenge emoji strip tracking (🟩/🟨/🟧/🟥)
      if (this.state.isDaily) {
        const meRes = results.find((r) => r.playerId === this.net.myId);
        const em = !meRes || meRes.timedOut
          ? '🟥'
          : meRes.bullseye || meRes.distKm <= 120
            ? '🟩'
            : meRes.distKm <= 650
              ? '🟨'
              : meRes.distKm <= 2000
                ? '🟧'
                : '🟥';
        this._dailyEmojis.push(em);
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

      const modeObj = resolveModeObj(this.state.settings.mode);
      const ruleType = modeObj.ruleType;

      let gameOver = false;
      let winners = [];

      if (this.state.isDaily) {
        if (this.state.roundNum >= (this.state.dailyTotalRounds || 5)) {
          gameOver = true;
          winners = [this.state.players[0].id];
        }
      } else if (ruleType === 'survival') {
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
        let dailyReport = null;
        if (this.state.isDaily) {
          const myRow = summary.find((s) => s.id === this.net.myId);
          dailyReport = this._saveDailyResult(
            this.state.dailyDateKey,
            myRow ? myRow.score : 0,
            this._dailyEmojis.join('')
          );
          this.state.dailyReport = dailyReport;
        }
        const payload = {
          type: 'GAME_OVER',
          winnerIds: winners,
          summary,
          roundNum: this.state.roundNum,
          players: this.state.players,
          isDaily: Boolean(this.state.isDaily),
          dailyReport
        };
        this.net.broadcastFromHost(payload);
        this._clientHandleMessage(payload);
      } else {
        this._hostStartNextRound();
      }
    }

    _buildStateSyncPayload() {
      return {
        type: 'STATE_SYNC',
        state: {
          code: this.state.code,
          hostId: this.state.hostId,
          leaderId: this.state.leaderId || this.state.hostId,
          phase: this.state.phase,
          settings: this.state.settings,
          players: this.state.players,
          roundNum: this.state.roundNum,
          isBoss: this.state.isBoss,
          zoneMult: this.state.zoneMult
        }
      };
    }

    _syncStateEverywhere() {
      const payload = this._buildStateSyncPayload();
      this.net.broadcastFromHost(payload);
      this._clientHandleMessage(payload);
    }

    _clientHandleMessage(msg) {
      if (!msg) return;

      if (msg.type === 'STATE_SYNC') {
        this.state = { ...this.state, ...msg.state };
        this.globe.syncPlayers(this.state.players);
        this._syncSocialPresence();
        this.ui.onStateUpdate(this.state, this.net.myId);
        return;
      }

      if (msg.type === 'CHAT_HISTORY') {
        this.chatMessages = Array.isArray(msg.messages) ? msg.messages.slice(-80) : [];
        if (this.ui && this.ui.renderChatHistory) {
          this.ui.renderChatHistory(this.chatMessages, this.net.myId);
        }
        return;
      }

      if (msg.type === 'CHAT_EVENT') {
        this.chatMessages.push(msg);
        if (this.chatMessages.length > 80) this.chatMessages.shift();
        if (!msg.system && msg.senderId !== this.net.myId && this.sound && this.sound.playTick) {
          this.sound.playTick(false);
        }
        if (this.ui && this.ui.onChatMessage) {
          this.ui.onChatMessage(msg, this.net.myId);
        }
        return;
      }

      if (msg.type === 'SETTINGS_SYNC') {
        this.state.settings = msg.settings || this.state.settings;
        if (this.state.phase === 'LOBBY') {
          this.ui.onStateUpdate(this.state, this.net.myId);
        }
        return;
      }

      if (msg.type === 'LEADER_CHANGED') {
        this.state.leaderId = msg.leaderId;
        if (Array.isArray(msg.players)) this.state.players = msg.players;
        const isMe = msg.leaderId === this.net.myId;
        this.sound.playOpponentLock();
        this.ui.showToast(
          isMe
            ? `👑 Vous êtes maintenant Chef du salon !`
            : `👑 ${msg.toName} est maintenant Chef du salon`,
          isMe ? 'success' : 'info'
        );
        if (this.state.phase === 'LOBBY') {
          this.ui.onStateUpdate(this.state, this.net.myId);
        }
        return;
      }

      if (msg.type === 'APPROVAL_REQUEST') {
        this.ui.showApprovalPopup(msg.playerId, msg.profile);
        return;
      }

      if (msg.type === 'MODE_BRIEFING') {
        const isLeader = this.isRoomLeader();
        if (this.ui && this.ui.playModeBriefing) {
          this.ui.playModeBriefing(msg.modeId, {
            canSkip: isLeader,
            onDone: () => {
              if (this.isHost() && this._briefingPendingMode) {
                this.net.broadcastFromHost({ type: 'STOP_BRIEFING' });
                this._hostStartMatch();
              } else if (isLeader) {
                this.net.sendToHost({ type: 'SKIP_BRIEFING' });
              }
            }
          });
        } else if (this.isHost()) {
          this._hostStartMatch();
        }
        return;
      }

      if (msg.type === 'STOP_BRIEFING') {
        if (this.ui && this.ui.stopModeBriefing) this.ui.stopModeBriefing();
        return;
      }

      if (msg.type === 'MISSILE_START') {
        this._stopClientCountdown();
        this.state.phase = 'MISSILE';
        if (msg.hostId) this.state.hostId = msg.hostId;
        if (msg.leaderId) this.state.leaderId = msg.leaderId;
        this.state.settings = msg.settings || this.state.settings;
        this.state.players = msg.players || this.state.players;
        this.globe.clearRoundVisuals();
        this.globe.setInteractive(false);
        this.globe.setBossVisuals(false);
        this._syncSocialPresence();
        this.ui.onStateUpdate(this.state, this.net.myId);
        if (this.ui && this.ui.launchMissileMatch) {
          this.ui.launchMissileMatch(this.state, this.net.myId, msg.theaterId);
        }
        return;
      }

      if (msg.type === 'MISSILE_NET') {
        if (this.state.phase === 'MISSILE' && this.ui && this.ui.handleMissileNet) {
          this.ui.handleMissileNet(msg.payload);
        }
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
        this._syncSocialPresence();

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
          // For ✈️ FLIGHT_ROUTE challenges, drop the live glowing departure hub pin on the 3D Earth!
          if (msg.question && msg.question.type === 'FLIGHT_ROUTE' && msg.question.fromLat != null && this.globe.addHuntProbe) {
            this.globe.addHuntProbe(
              msg.question.fromLat,
              msg.question.fromLon,
              '#38BDF8',
              '✈️ DÉPART',
              msg.question.fromName || 'Origine'
            );
          }
          this.ui.onRoundStart(this.state, this.net.myId);
        };

        const stingerTitle = this.state.isDaily
          ? `DÉFI DU JOUR ${String(msg.roundNum).padStart(2, '0')}/${String(this.state.dailyTotalRounds || 5).padStart(2, '0')}`
          : msg.isMatchPoint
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

        // Stamp World Passport on accurate guess!
        const stampInfo = this._recordPassportProgress(msg.question, myRes);

        // Persistent 3D Golden Flight Path Arcs in GRAND TOUR mode & Défi du Jour!
        const modeObj = resolveModeObj(this.state.settings.mode);
        if ((modeObj.ruleType === 'tour' || this.state.isDaily) && this.globe.addTourArc) {
          const q = msg.question;
          let tLat = q.lat, tLon = q.lon;
          if (tLat == null || tLon == null) {
            const cInfo = global.TBCountries && global.TBCountries.BY_ID.get(q.countryId);
            const geom = this.worldMap.get(q.countryId);
            tLat = cInfo ? cInfo.capLat : geom ? geom.center.lat : 0;
            tLon = cInfo ? cInfo.capLon : geom ? geom.center.lon : 0;
          }
          if (this._lastTourPt) {
            this.globe.addTourArc(this._lastTourPt.lat, this._lastTourPt.lon, tLat, tLon);
          }
          this._lastTourPt = { lat: tLat, lon: tLon };
        }

        const applyRevealVisuals = () => {
          if (this.state.phase !== 'REVEAL') return;
          this.globe.renderReveal({ question: msg.question, results: msg.results });
          this.ui.onRoundReveal(this.state, this.net.myId, msg.revealDurationSec || 7.5);
          if (stampInfo) {
            const totalC = (global.TBCountries && global.TBCountries.LIST ? global.TBCountries.LIST.length : 197);
            this.ui.showToast(`🛂 Passeport : ${stampInfo.name} tamponné (${stampInfo.total}/${totalC}) !`, 'success');
          }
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
        if (msg.dailyReport) this.state.dailyReport = msg.dailyReport;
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
        this._syncSocialPresence();
        this.ui.onGameOver(this.state, this.net.myId);
      }
    }

    handleGlobeClick(lat, lon) {
      if (this.state.phase !== 'PLAYING' || this.localRoundState.submitted || !this.localRoundState.canAcceptClick) return;
      const me = this.state.players.find((p) => p.id === this.net.myId);
      if (me && !me.alive) return;

      const modeObj = resolveModeObj(this.state.settings.mode);
      const timeTakenSec = Math.max(0.15, (performance.now() - this.localRoundState.roundStartLocalMs) / 1000);

      // 🧭 MODE CHASSE AU TRÉSOR 3D — 5 sondes thermiques chaud/froid + boussole en direct !
      if (modeObj.ruleType === 'hunt' && !this.state.isDaily) {
        const q = this.state.question;
        const countryGeom = q.countryId ? this.worldMap.get(q.countryId) : null;
        const geoEval =
          q.targetType === 'point' && q.lat != null && q.lon != null
            ? global.TBGeo.evaluatePointGuess(lat, lon, q.lat, q.lon)
            : global.TBGeo.evaluateCountryGuess(lat, lon, countryGeom, q.lat, q.lon);
        const tLat = geoEval.nearestLat != null ? geoEval.nearestLat : (q.lat ?? 0);
        const tLon = geoEval.nearestLon != null ? geoEval.nearestLon : (q.lon ?? 0);
        const bearing = global.TBGeo.computeBearing(lat, lon, tLat, tLon);
        const compass = global.TBGeo.bearingToCompass(bearing);
        const thermal = global.TBGeo.getThermalInfo(geoEval.distKm, geoEval.inside);

        const num = this.localRoundState.huntProbes.length + 1;
        const probe = { num, lat, lon, distKm: geoEval.distKm, inside: geoEval.inside, compass, thermal, timeTakenSec };
        this.localRoundState.huntProbes.push(probe);

        if (
          !this.localRoundState.bestHuntProbe ||
          (probe.inside && !this.localRoundState.bestHuntProbe.inside) ||
          probe.distKm < this.localRoundState.bestHuntProbe.distKm
        ) {
          this.localRoundState.bestHuntProbe = probe;
        }

        if (this.globe.addHuntProbe) {
          this.globe.addHuntProbe(
            lat,
            lon,
            thermal.color,
            `${thermal.icon} #${num}`,
            thermal.found ? 'TROUVÉ !' : `${Math.round(geoEval.distKm).toLocaleString('fr-FR')} km ${compass.arrow}`
          );
        }
        if (this.ui && this.ui.updateHuntHUD) {
          this.ui.updateHuntHUD(this.localRoundState.huntProbes, 5);
        }

        if (thermal.found || num >= 5) {
          const finalProbe = thermal.found ? probe : this.localRoundState.bestHuntProbe;
          this.localRoundState.submitted = true;
          this.sound.playLockIn();
          this.globe.setInteractive(false);
          this.globe.showOwnLockedPin(finalProbe.lat, finalProbe.lon, me ? me.color : '#CCFF00');
          this.ui.showWaitingLockBanner(timeTakenSec);
          this.net.sendToHost({
            type: 'SUBMIT_GUESS',
            lat: finalProbe.lat,
            lon: finalProbe.lon,
            timeTakenSec,
            allInActive: this.localRoundState.allInUsed,
            cryoActive: this.localRoundState.cryoUsed,
            probeCount: num,
            huntFound: thermal.found
          });
        } else {
          this.sound.playTick(thermal.temp >= 0.72);
          this.ui.showSubtleNotice(
            `Sonde #${num}/5 : ${thermal.icon} ${thermal.label} • ${Math.round(geoEval.distKm).toLocaleString('fr-FR')} km • Cap ${compass.arrow} ${compass.short}`,
            thermal.color
          );
        }
        return;
      }

      this.localRoundState.submitted = true;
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
      } else if (kind === 'compass' && !this.localRoundState.compassUsed) {
        this.localRoundState.compassUsed = true;
        this.sound.playPowerup('radar');
        const q = this.state.question;
        let tLat = q.lat, tLon = q.lon;
        if (tLat == null || tLon == null) {
          const cInfo = global.TBCountries.BY_ID.get(q.countryId);
          const geom = this.worldMap.get(q.countryId);
          tLat = cInfo ? cInfo.capLat : geom ? geom.center.lat : 0;
          tLon = cInfo ? cInfo.capLon : geom ? geom.center.lon : 0;
        }
        if (this.globe.showCompassHint) this.globe.showCompassHint(tLat, tLon);
        this.ui.showSubtleNotice('🧭 Compas Orbital : faisceau directionnel déployé', '#00F5D4');
        this.net.sendToHost({ type: 'USE_POWERUP', kind: 'compass' });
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

        // Auto-submit best Hunt probe right before timer expires so exploration is rewarded!
        if (!this.localRoundState.submitted && remain <= 0.12 && this.localRoundState.bestHuntProbe) {
          const bp = this.localRoundState.bestHuntProbe;
          this.localRoundState.submitted = true;
          this.globe.setInteractive(false);
          this.net.sendToHost({
            type: 'SUBMIT_GUESS',
            lat: bp.lat,
            lon: bp.lon,
            timeTakenSec: this.localRoundState.durationSec,
            allInActive: this.localRoundState.allInUsed,
            cryoActive: this.localRoundState.cryoUsed,
            probeCount: this.localRoundState.huntProbes.length,
            huntFound: Boolean(bp.thermal && bp.thermal.found)
          });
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
