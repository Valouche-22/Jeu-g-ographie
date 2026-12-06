// ============================================================================
// TERRA BREAKER 3D v18.2 — P2P Social, Friends, Live Online Presence & Invites
// 100% Serverless: Self-healing PeerJS Online Hub + Direct Social Peer + Local BC
// Persistent Friend Code (TB-XXXX), Friends List, Friend Requests & Room Invites!
// ============================================================================
(function (global) {
  'use strict';

  const STORAGE_KEY = 'tb3d_social_v1';
  const HUB_PEER_ID = 'tb3d-hub-v18-1';
  const SOC_PREFIX = 'tb3d-soc-';
  const TAG_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  };

  function generateFriendTag() {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += TAG_CHARS[Math.floor(Math.random() * TAG_CHARS.length)];
    }
    return `TB-${code}`;
  }

  function normalizeTag(raw) {
    const clean = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) return '';
    const body = clean.startsWith('TB') && clean.length >= 6 ? clean.slice(2, 6) : clean.slice(0, 4);
    if (body.length < 4) return '';
    return `TB-${body}`;
  }

  function peerIdForTag(tag) {
    return SOC_PREFIX + String(tag || '').replace(/[^A-Z0-9]/g, '');
  }

  function loadStore() {
    const fallback = { myTag: generateFriendTag(), friends: [] };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
        return fallback;
      }
      const parsed = JSON.parse(raw);
      const myTag = normalizeTag(parsed?.myTag) || generateFriendTag();
      const friends = Array.isArray(parsed?.friends) ? parsed.friends.filter((f) => f && normalizeTag(f.tag)) : [];
      const store = { myTag, friends };
      if (!parsed?.myTag) localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      return store;
    } catch {
      return fallback;
    }
  }

  function saveStore(store) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch {}
  }

  class SocialEngine {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.store = loadStore();
      this.myTag = this.store.myTag;

      this.myInfo = {
        tag: this.myTag,
        name: 'PILOTE',
        color: '#CCFF00',
        pilot: 'astronaut',
        phase: 'MENU',
        roomCode: null,
        modeName: '',
        updatedAt: Date.now()
      };

      this.onlineMap = new Map(); // tag -> { tag, name, color, pilot, phase, roomCode, modeName, lastSeen, source }
      this.pendingRequests = new Map(); // fromTag -> { fromTag, fromName, fromColor, fromPilot, ts }
      this.sentRequests = new Set(); // targetTag
      this.pendingInvites = new Map(); // inviteId -> { id, fromTag, fromName, fromColor, roomCode, modeName, playersCount, maxPlayers, ts }
      this._seenIds = new Set();

      this.myPeer = null;
      this.hubPeer = null;
      this.isHub = false;
      this.hubConn = null;
      this.hubClients = new Map(); // tag -> { conn, info, lastSeen }
      this._bc = null;
      this._relay = null;
      this._relayUnsubs = [];
      this._hbTimer = null;
      this._reconnectTimer = null;
      this._started = false;
    }

    start(initialInfo = {}) {
      if (this._started) return;
      this._started = true;
      this.updatePresence(initialInfo, false);
      this._initBC();
      this._initWssRelay();
      this._initPeers();

      this._hbTimer = setInterval(() => this._heartbeat(), 7500);
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('beforeunload', () => this.destroy());
      }
      this._emitUpdate();
    }

    destroy() {
      if (this._hbTimer) { clearInterval(this._hbTimer); this._hbTimer = null; }
      if (this._reconnectTimer) { clearTimeout(this._reconnectTimer); this._reconnectTimer = null; }
      try { this._bc && this._bc.postMessage({ type: 'BC_SOC_BYE', tag: this.myTag }); } catch {}
      if (this._relay) {
        try { this._relay.publish('tb3d/v23/social/presence', { t: 'BYE', tag: this.myTag }); } catch {}
      }
      for (const u of this._relayUnsubs) { try { u(); } catch {} }
      this._relayUnsubs = [];
      try { this.hubConn && this.hubConn.close(); } catch {}
      try { this.hubPeer && this.hubPeer.destroy(); } catch {}
      try { this.myPeer && this.myPeer.destroy(); } catch {}
    }

    getMyTag() {
      return this.myTag;
    }

    isFriend(tag) {
      const norm = normalizeTag(tag);
      return Boolean(norm && this.store.friends.some((f) => f.tag === norm));
    }

    getFriends() {
      const now = Date.now();
      return this.store.friends
        .map((f) => {
          const live = this.onlineMap.get(f.tag);
          const online = Boolean(live && now - live.lastSeen < 20000);
          return {
            tag: f.tag,
            name: (online && live.name) || f.name || f.tag,
            color: (online && live.color) || f.color || '#38BDF8',
            pilot: (online && live.pilot) || f.pilot || 'astronaut',
            online,
            phase: online ? live.phase : 'OFFLINE',
            roomCode: online ? live.roomCode : null,
            modeName: online ? live.modeName : ''
          };
        })
        .sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name, 'fr'));
    }

    getOnlinePlayers() {
      const now = Date.now();
      const out = [];
      for (const p of this.onlineMap.values()) {
        if (!p || !p.tag || p.tag === this.myTag) continue;
        if (now - p.lastSeen > 20000) continue;
        out.push({
          ...p,
          isFriend: this.isFriend(p.tag),
          requestSent: this.sentRequests.has(p.tag)
        });
      }
      return out.sort((a, b) => Number(b.isFriend) - Number(a.isFriend) || a.name.localeCompare(b.name, 'fr'));
    }

    getPendingRequests() {
      return Array.from(this.pendingRequests.values()).sort((a, b) => b.ts - a.ts);
    }

    getPendingInvites() {
      const now = Date.now();
      for (const [id, inv] of this.pendingInvites.entries()) {
        if (now - inv.ts > 120000) this.pendingInvites.delete(id);
      }
      return Array.from(this.pendingInvites.values()).sort((a, b) => b.ts - a.ts);
    }

    updatePresence(patch = {}, broadcast = true) {
      this.myInfo = {
        ...this.myInfo,
        ...patch,
        tag: this.myTag,
        name: String((patch.name != null ? patch.name : this.myInfo.name) || 'PILOTE').trim().slice(0, 18) || 'PILOTE',
        updatedAt: Date.now()
      };
      if (broadcast) {
        this._broadcastPresence();
      }
    }

    // =========================================================================
    // FRIEND ACTIONS & LIVE ROOM INVITES
    // =========================================================================
    sendFriendRequest(rawTag, hintInfo = null) {
      const targetTag = normalizeTag(rawTag);
      if (!targetTag) return { ok: false, reason: 'Code ami invalide (ex : TB-7K4M).' };
      if (targetTag === this.myTag) return { ok: false, reason: 'Vous ne pouvez pas vous ajouter vous-même.' };
      if (this.isFriend(targetTag)) return { ok: false, alreadyFriend: true, reason: `${targetTag} est déjà dans vos amis.` };

      // If they ALREADY sent us a request, accept it immediately!
      if (this.pendingRequests.has(targetTag)) {
        this.acceptFriendRequest(targetTag);
        return { ok: true, acceptedMutual: true, tag: targetTag };
      }

      this.sentRequests.add(targetTag);
      const packet = {
        id: 'fr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        type: 'FRIEND_REQ',
        from: { ...this.myInfo },
        ts: Date.now()
      };
      this._sendDirectOrRelay(targetTag, packet);

      // If target is currently offline, also allow saving locally if hint or code was entered?
      // Better: keep request sent; if offline, inform user clearly & allow quick re-ping when online!
      const isLive = this.onlineMap.has(targetTag) && (Date.now() - this.onlineMap.get(targetTag).lastSeen < 20000);
      if (!isLive && !hintInfo) {
        // Save as pending friend entry so user doesn't lose the code!
        this._upsertFriend({ tag: targetTag, name: targetTag, color: '#38BDF8', pilot: 'astronaut' });
      }
      this._emitUpdate();
      return { ok: true, tag: targetTag, targetOnline: isLive };
    }

    acceptFriendRequest(rawTag) {
      const fromTag = normalizeTag(rawTag);
      const req = this.pendingRequests.get(fromTag);
      if (!req) return false;
      this.pendingRequests.delete(fromTag);
      this._upsertFriend({
        tag: fromTag,
        name: req.fromName || fromTag,
        color: req.fromColor || '#38BDF8',
        pilot: req.fromPilot || 'astronaut'
      });

      const packet = {
        id: 'fa_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        type: 'FRIEND_ACC',
        from: { ...this.myInfo },
        ts: Date.now()
      };
      this._sendDirectOrRelay(fromTag, packet);
      this._emitUpdate();
      return true;
    }

    declineFriendRequest(rawTag) {
      const fromTag = normalizeTag(rawTag);
      if (!this.pendingRequests.has(fromTag)) return false;
      this.pendingRequests.delete(fromTag);
      this._emitUpdate();
      return true;
    }

    removeFriend(rawTag) {
      const tag = normalizeTag(rawTag);
      this.store.friends = this.store.friends.filter((f) => f.tag !== tag);
      this.sentRequests.delete(tag);
      saveStore(this.store);
      this._emitUpdate();
    }

    sendRoomInvite(rawTag, roomInfo) {
      const targetTag = normalizeTag(rawTag);
      if (!targetTag || targetTag === this.myTag || !roomInfo || !roomInfo.roomCode) return false;
      const packet = {
        id: 'inv_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        type: 'ROOM_INVITE',
        from: { ...this.myInfo },
        roomCode: roomInfo.roomCode,
        modeName: roomInfo.modeName || 'GRAND TOUR MONDIAL',
        playersCount: roomInfo.playersCount || 1,
        maxPlayers: roomInfo.maxPlayers || 5,
        ts: Date.now()
      };
      this._sendDirectOrRelay(targetTag, packet);
      return true;
    }

    dismissInvite(inviteId) {
      this.pendingInvites.delete(inviteId);
      this._emitUpdate();
    }

    _upsertFriend(entry) {
      const tag = normalizeTag(entry.tag);
      if (!tag || tag === this.myTag) return;
      const existing = this.store.friends.find((f) => f.tag === tag);
      if (existing) {
        if (entry.name && entry.name !== tag) existing.name = entry.name;
        if (entry.color) existing.color = entry.color;
        if (entry.pilot) existing.pilot = entry.pilot;
      } else {
        this.store.friends.push({
          tag,
          name: entry.name || tag,
          color: entry.color || '#38BDF8',
          pilot: entry.pilot || 'astronaut',
          addedAt: Date.now()
        });
      }
      saveStore(this.store);
    }

    // =========================================================================
    // TRANSPORT 1: LOCAL BROADCASTCHANNEL (0ms Multi-Tab Sync)
    // =========================================================================
    _initBC() {
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this._bc = new BroadcastChannel('tb3d-social-v1');
          this._bc.onmessage = (ev) => this._handleBCMessage(ev.data);
          this._bc.postMessage({ type: 'BC_SOC_HELLO', info: this.myInfo });
        }
      } catch {
        this._bc = null;
      }
    }

    _handleBCMessage(msg) {
      if (!msg) return;
      if (msg.type === 'BC_SOC_HELLO' || msg.type === 'BC_SOC_PING') {
        if (msg.info && msg.info.tag && msg.info.tag !== this.myTag) {
          this._recordOnline(msg.info, 'bc');
          if (msg.type === 'BC_SOC_HELLO') {
            try { this._bc.postMessage({ type: 'BC_SOC_PING', info: this.myInfo }); } catch {}
          }
        }
        return;
      }
      if (msg.type === 'BC_SOC_BYE' && msg.tag) {
        this.onlineMap.delete(msg.tag);
        this._emitUpdate();
        return;
      }
      if (msg.type === 'BC_SOC_DIRECT' && msg.targetTag === this.myTag && msg.packet) {
        this._handleIncomingPacket(msg.packet);
      }
    }

    // =========================================================================
    // TRANSPORT 1B: SHARED WSS CLOUD RELAY (Works on Mobile 4G/5G <-> PC!)
    // =========================================================================
    _initWssRelay() {
      if (!global.TBNetwork || typeof global.TBNetwork.getSharedRelay !== 'function') return;
      try {
        this._relay = global.TBNetwork.getSharedRelay();
        const uPres = this._relay.subscribe('tb3d/v23/social/presence', (_topic, raw) => {
          try {
            const msg = JSON.parse(raw);
            if (!msg) return;
            if (msg.t === 'BYE' && msg.tag && msg.tag !== this.myTag) {
              this.onlineMap.delete(msg.tag);
              this._emitUpdate();
              return;
            }
            if ((msg.t === 'HELLO' || msg.t === 'PING') && msg.info && msg.info.tag && msg.info.tag !== this.myTag) {
              this._recordOnline(msg.info, 'wss');
              if (msg.t === 'HELLO') {
                this._relay.publish('tb3d/v23/social/presence', { t: 'PING', info: this.myInfo });
              }
            }
          } catch {}
        });
        const uDir = this._relay.subscribe(`tb3d/v23/social/direct/${this.myTag}`, (_topic, raw) => {
          try {
            const msg = JSON.parse(raw);
            if (msg && msg.packet) this._handleIncomingPacket(msg.packet);
          } catch {}
        });
        this._relayUnsubs.push(uPres, uDir);
        this._relay.ensureConnected(4000).then((ok) => {
          if (ok) this._relay.publish('tb3d/v23/social/presence', { t: 'HELLO', info: this.myInfo });
        });
      } catch {}
    }

    // =========================================================================
    // TRANSPORT 2: SELF-HEALING PEERJS SOCIAL PEER + GLOBAL ONLINE HUB
    // =========================================================================
    _initPeers() {
      if (typeof global.Peer !== 'function') return;

      // 1) Personal Social Peer (receives direct friend requests & invites by Friend Code!)
      try {
        const p = new global.Peer(peerIdForTag(this.myTag), { config: ICE_CONFIG, debug: 0 });
        this.myPeer = p;
        p.on('open', () => {
          this._connectOrElectHub();
        });
        p.on('connection', (conn) => {
          conn.on('data', (data) => {
            if (!data) return;
            if (data.type === 'SOC_PACKET' && data.packet) {
              this._handleIncomingPacket(data.packet);
            } else if (data.type === 'SOC_PING' && data.info) {
              this._recordOnline(data.info, 'peer');
              try { conn.send({ type: 'SOC_PONG', info: this.myInfo }); } catch {}
            } else if (data.type === 'SOC_PONG' && data.info) {
              this._recordOnline(data.info, 'peer');
            }
          });
          conn.on('error', () => {});
        });
        p.on('error', (err) => {
          // If same tab/browser profile already owns this tag's Peer ID, open anonymous social peer so hub still works!
          if (err && err.type === 'unavailable-id') {
            try { p.destroy(); } catch {}
            const anon = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
            this.myPeer = anon;
            anon.on('open', () => this._connectOrElectHub());
            anon.on('error', () => {});
          }
        });
      } catch {}
    }

    _connectOrElectHub() {
      if (!this.myPeer || this.myPeer.destroyed || this.isHub) return;
      try {
        const conn = this.myPeer.connect(HUB_PEER_ID, { reliable: true });
        let opened = false;
        const failTimer = setTimeout(() => {
          if (!opened) {
            try { conn.close(); } catch {}
            this._tryBecomeHub();
          }
        }, 2600);

        conn.on('open', () => {
          opened = true;
          clearTimeout(failTimer);
          this.hubConn = conn;
          try { conn.send({ type: 'HUB_HELLO', info: this.myInfo }); } catch {}
        });

        conn.on('data', (data) => {
          if (!data) return;
          if (data.type === 'HUB_ROSTER' && Array.isArray(data.players)) {
            const now = Date.now();
            for (const info of data.players) {
              if (info && info.tag && info.tag !== this.myTag) {
                this.onlineMap.set(info.tag, { ...info, lastSeen: now, source: 'hub' });
                // Sync friend display name/color if already friend
                if (this.isFriend(info.tag)) this._upsertFriend(info);
              }
            }
            this._emitUpdate();
          } else if (data.type === 'HUB_DELIVER' && data.packet) {
            this._handleIncomingPacket(data.packet);
          }
        });

        conn.on('close', () => {
          clearTimeout(failTimer);
          if (this.hubConn === conn) this.hubConn = null;
          this._scheduleHubReconnect();
        });

        conn.on('error', () => {
          clearTimeout(failTimer);
          if (!opened) this._tryBecomeHub();
        });
      } catch {
        this._tryBecomeHub();
      }
    }

    _scheduleHubReconnect() {
      if (this.isHub || this._reconnectTimer) return;
      const jitter = 600 + Math.floor(Math.random() * 1400);
      this._reconnectTimer = setTimeout(() => {
        this._reconnectTimer = null;
        this._connectOrElectHub();
      }, jitter);
    }

    _tryBecomeHub() {
      if (this.isHub || typeof global.Peer !== 'function') return;
      try {
        const hp = new global.Peer(HUB_PEER_ID, { config: ICE_CONFIG, debug: 0 });
        hp.on('open', () => {
          this.hubPeer = hp;
          this.isHub = true;
          this._broadcastHubRoster();
        });
        hp.on('connection', (conn) => {
          let clientTag = null;
          conn.on('data', (data) => {
            if (!data) return;
            if (data.type === 'HUB_HELLO' && data.info && data.info.tag) {
              clientTag = normalizeTag(data.info.tag);
              if (!clientTag) return;
              this.hubClients.set(clientTag, { conn, info: { ...data.info, tag: clientTag }, lastSeen: Date.now() });
              if (clientTag !== this.myTag) {
                this._recordOnline({ ...data.info, tag: clientTag }, 'hub');
              }
              this._broadcastHubRoster();
            } else if (data.type === 'HUB_RELAY' && data.targetTag && data.packet) {
              const tgt = normalizeTag(data.targetTag);
              if (tgt === this.myTag) {
                this._handleIncomingPacket(data.packet);
              } else {
                const entry = this.hubClients.get(tgt);
                if (entry && entry.conn) {
                  try { entry.conn.send({ type: 'HUB_DELIVER', packet: data.packet }); } catch {}
                }
              }
            }
          });
          conn.on('close', () => {
            if (clientTag) {
              const cur = this.hubClients.get(clientTag);
              if (cur && cur.conn === conn) {
                this.hubClients.delete(clientTag);
                this.onlineMap.delete(clientTag);
                this._broadcastHubRoster();
                this._emitUpdate();
              }
            }
          });
          conn.on('error', () => {});
        });
        hp.on('error', (err) => {
          try { hp.destroy(); } catch {}
          if (err && err.type === 'unavailable-id') {
            // Someone else just became hub -> connect to them!
            this._scheduleHubReconnect();
          }
        });
      } catch {}
    }

    _broadcastHubRoster() {
      if (!this.isHub) return;
      const now = Date.now();
      const players = [{ ...this.myInfo, updatedAt: now }];
      for (const [tag, entry] of this.hubClients.entries()) {
        if (now - entry.lastSeen > 22000) {
          this.hubClients.delete(tag);
          continue;
        }
        players.push(entry.info);
      }
      const msg = { type: 'HUB_ROSTER', players };
      for (const entry of this.hubClients.values()) {
        try { entry.conn.send(msg); } catch {}
      }
    }

    _broadcastPresence() {
      if (this._bc) {
        try { this._bc.postMessage({ type: 'BC_SOC_PING', info: this.myInfo }); } catch {}
      }
      if (this._relay && this._relay.connected) {
        try { this._relay.publish('tb3d/v23/social/presence', { t: 'PING', info: this.myInfo }); } catch {}
      }
      if (this.isHub) {
        this._broadcastHubRoster();
      } else if (this.hubConn && this.hubConn.open) {
        try { this.hubConn.send({ type: 'HUB_HELLO', info: this.myInfo }); } catch {}
      }
    }

    _heartbeat() {
      this._broadcastPresence();
      const now = Date.now();
      let pruned = false;
      for (const [tag, p] of this.onlineMap.entries()) {
        if (now - p.lastSeen > 20000) {
          this.onlineMap.delete(tag);
          pruned = true;
        }
      }
      if (pruned) this._emitUpdate();
    }

    _sendDirectOrRelay(targetTag, packet) {
      // 1) Local BC (instant multi-tab)
      if (this._bc) {
        try { this._bc.postMessage({ type: 'BC_SOC_DIRECT', targetTag, packet }); } catch {}
      }
      // 1B) Shared WSS Cloud Relay (Mobile 4G/5G <-> PC!)
      if (this._relay) {
        try { this._relay.publish(`tb3d/v23/social/direct/${targetTag}`, { packet }); } catch {}
      }
      // 2) Hub Relay (fast cross-PC through active Hub)
      if (this.isHub) {
        const entry = this.hubClients.get(targetTag);
        if (entry && entry.conn) {
          try { entry.conn.send({ type: 'HUB_DELIVER', packet }); } catch {}
        }
      } else if (this.hubConn && this.hubConn.open) {
        try { this.hubConn.send({ type: 'HUB_RELAY', targetTag, packet }); } catch {}
      }
      // 3) Direct PeerJS fallback to player's personal social Peer ID
      if (this.myPeer && !this.myPeer.destroyed) {
        try {
          const dc = this.myPeer.connect(peerIdForTag(targetTag), { reliable: true });
          dc.on('open', () => {
            try { dc.send({ type: 'SOC_PACKET', packet }); } catch {}
            setTimeout(() => { try { dc.close(); } catch {} }, 600);
          });
          dc.on('error', () => {});
        } catch {}
      }
    }

    _recordOnline(info, source) {
      const tag = normalizeTag(info.tag);
      if (!tag || tag === this.myTag) return;
      this.onlineMap.set(tag, {
        tag,
        name: info.name || tag,
        color: info.color || '#38BDF8',
        pilot: info.pilot || 'astronaut',
        phase: info.phase || 'MENU',
        roomCode: info.roomCode || null,
        modeName: info.modeName || '',
        lastSeen: Date.now(),
        source
      });
      if (this.isFriend(tag)) {
        this._upsertFriend({ tag, name: info.name, color: info.color, pilot: info.pilot });
      }
      this._emitUpdate();
    }

    _handleIncomingPacket(packet) {
      if (!packet || !packet.type) return;
      if (packet.id) {
        if (this._seenIds.has(packet.id)) return;
        this._seenIds.add(packet.id);
        if (this._seenIds.size > 250) {
          const first = this._seenIds.values().next().value;
          this._seenIds.delete(first);
        }
      }

      const from = packet.from || {};
      const fromTag = normalizeTag(from.tag);
      if (!fromTag || fromTag === this.myTag) return;
      this._recordOnline(from, 'direct');

      if (packet.type === 'FRIEND_REQ') {
        if (this.isFriend(fromTag)) {
          // Already friends locally -> auto confirm back!
          const acc = {
            id: 'fa_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
            type: 'FRIEND_ACC',
            from: { ...this.myInfo },
            ts: Date.now()
          };
          this._sendDirectOrRelay(fromTag, acc);
          return;
        }
        const reqObj = {
          fromTag,
          fromName: from.name || fromTag,
          fromColor: from.color || '#38BDF8',
          fromPilot: from.pilot || 'astronaut',
          ts: packet.ts || Date.now()
        };
        this.pendingRequests.set(fromTag, reqObj);
        if (this.handlers.onFriendRequest) this.handlers.onFriendRequest(reqObj);
        this._emitUpdate();
        return;
      }

      if (packet.type === 'FRIEND_ACC') {
        this.sentRequests.delete(fromTag);
        this._upsertFriend({
          tag: fromTag,
          name: from.name || fromTag,
          color: from.color || '#38BDF8',
          pilot: from.pilot || 'astronaut'
        });
        if (this.handlers.onFriendAccepted) {
          this.handlers.onFriendAccepted({ tag: fromTag, name: from.name || fromTag, color: from.color || '#38BDF8' });
        }
        this._emitUpdate();
        return;
      }

      if (packet.type === 'ROOM_INVITE' && packet.roomCode) {
        const invObj = {
          id: packet.id || ('inv_' + Date.now()),
          fromTag,
          fromName: from.name || fromTag,
          fromColor: from.color || '#CCFF00',
          roomCode: String(packet.roomCode).toUpperCase(),
          modeName: packet.modeName || 'GRAND TOUR MONDIAL',
          playersCount: packet.playersCount || 1,
          maxPlayers: packet.maxPlayers || 5,
          ts: packet.ts || Date.now()
        };
        this.pendingInvites.set(invObj.id, invObj);
        if (this.handlers.onRoomInvite) this.handlers.onRoomInvite(invObj);
        this._emitUpdate();
      }
    }

    _emitUpdate() {
      if (this.handlers.onSocialUpdate) {
        this.handlers.onSocialUpdate({
          myTag: this.myTag,
          friends: this.getFriends(),
          online: this.getOnlinePlayers(),
          requests: this.getPendingRequests(),
          invites: this.getPendingInvites()
        });
      }
    }
  }

  global.TBSocial = {
    normalizeTag,
    SocialEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
