// ============================================================================
// TERRA BREAKER 3D v22.1 — Dual-Tech Multiplayer Engine
//  - PC <-> PC: Fast direct PeerJS WebRTC P2P + Port-443 HTTPS Relay (doubled!)
//  - Mobile (iOS Safari / Android Chrome / 4G / 5G CGNAT / School Wi-Fi):
//    100% Standard Port-443 HTTPS POST + Multiplexed WSS:443 / SSE Fallback
//    via ntfy.sh (CORS: *, zero non-443 ports, zero NAT/WebRTC failures!)
//  - Local multi-tab: Instant 0ms BroadcastChannel fallback
// ============================================================================
(function (global) {
  'use strict';

  const PEER_PREFIX = 'tb3d-v4-';
  const WSS_NS = 'tb3d/v22';
  const NTFY_BASE = 'https://ntfy.sh';
  const NTFY_WS_BASE = 'wss://ntfy.sh';
  const ROOM_SLOTS = ['G001', 'G002', 'G003', 'G004', 'G005', 'G006', 'G007', 'G008', 'G009', 'G010', 'G011', 'G012'];
  const ICE_CONFIG = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      { urls: 'stun:stun.cloudflare.com:3478' }
    ]
  };

  function makeId() {
    return 'p_' + Math.random().toString(36).slice(2, 10);
  }

  function isMobileDevice() {
    try {
      const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      if (/Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(ua)) return true;
      if (typeof window !== 'undefined' && window.matchMedia) {
        if (window.matchMedia('(hover: none) and (pointer: coarse)').matches && window.innerWidth <= 1024) return true;
      }
    } catch {}
    return false;
  }

  // Map logical topics (including wildcard rooms/+) to clean ntfy.sh Port-443 topic names
  function toNtfyTopic(rawTopic) {
    const s = String(rawTopic || '');
    if (s.startsWith(`${WSS_NS}/rooms/`)) return 'tb3d22_rooms_dir';
    return 'tb3d22_' + s.replace(`${WSS_NS}/`, '').replace(/[^A-Za-z0-9_-]/g, '_');
  }

  // ===========================================================================
  // PORT-443 HTTPS + MULTIPLEXED WSS:443 / EVENTSOURCE SSE RELAY CLIENT
  // Works on 100% of mobile phones (4G/5G CGNAT, iOS Safari, Android, Wi-Fi)!
  // ===========================================================================
  class Http443RelayClient {
    constructor() {
      this.connected = false;
      this.connecting = false;
      this.closedByUser = false;
      this.useSse = false;
      this.ws = null;
      this.es = null;
      this._activeKey = '';
      this._subs = new Map(); // ntfyTopic -> Set<{ filter, fn }>
      this._waiters = [];
      this._syncTimer = null;
      this._reconnectTimer = null;
      this._seenMsgIds = new Set();

      if (typeof document !== 'undefined' && document.addEventListener) {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && !this.closedByUser && this._subs.size > 0 && !this.connected && !this.connecting) {
            this._reconnectNow();
          }
        });
      }
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('online', () => {
          if (!this.closedByUser && this._subs.size > 0) {
            this.useSse = false;
            this._reconnectNow();
          }
        });
      }
    }

    ensureConnected(timeoutMs = 4500) {
      this.closedByUser = false;
      if (this.connected) return Promise.resolve(true);
      // If no topics subscribed yet, subscribe to lightweight ping channel so connection opens immediately
      if (this._subs.size === 0) {
        this._openTransport(['tb3d22_rooms_dir']);
      } else {
        this._syncTransport();
      }
      return new Promise((resolve) => {
        const entry = { resolve, timer: null };
        entry.timer = setTimeout(() => {
          const idx = this._waiters.indexOf(entry);
          if (idx >= 0) this._waiters.splice(idx, 1);
          // Even if WS/SSE is still warming up, HTTPS POST on port 443 is always available!
          resolve(true);
        }, timeoutMs);
        this._waiters.push(entry);
      });
    }

    _resolveWaiters(ok) {
      const list = this._waiters.splice(0);
      for (const w of list) {
        clearTimeout(w.timer);
        w.resolve(ok);
      }
    }

    _syncTransport() {
      if (this.closedByUser) return;
      clearTimeout(this._syncTimer);
      // Batch rapid subscribe calls (e.g. direct + bcast) into ONE multiplexed port-443 connection!
      this._syncTimer = setTimeout(() => {
        const topics = Array.from(this._subs.keys()).sort();
        if (topics.length === 0) {
          this._closeSocketOnly();
          return;
        }
        const key = topics.join(',');
        if (key === this._activeKey && (this.connected || this.connecting)) return;
        this._openTransport(topics);
      }, 45);
    }

    _reconnectNow() {
      const topics = Array.from(this._subs.keys()).sort();
      if (topics.length > 0) this._openTransport(topics);
    }

    _closeSocketOnly() {
      if (this.ws) {
        try { this.ws.onopen = this.ws.onmessage = this.ws.onerror = this.ws.onclose = null; this.ws.close(); } catch {}
        this.ws = null;
      }
      if (this.es) {
        try { this.es.onopen = this.es.onmessage = this.es.onerror = null; this.es.close(); } catch {}
        this.es = null;
      }
      this.connected = false;
      this.connecting = false;
      this._activeKey = '';
    }

    _openTransport(topics) {
      this._closeSocketOnly();
      if (this.closedByUser || !topics.length) return;
      this.connecting = true;
      const joined = topics.join(',');
      this._activeKey = joined;

      const onIncomingEvent = (rawJson) => {
        let ev;
        try { ev = JSON.parse(rawJson); } catch { return; }
        if (!ev || ev.event !== 'message' || !ev.topic) return;
        if (ev.id) {
          if (this._seenMsgIds.has(ev.id)) return;
          this._seenMsgIds.add(ev.id);
          if (this._seenMsgIds.size > 300) {
            const first = this._seenMsgIds.values().next().value;
            this._seenMsgIds.delete(first);
          }
        }
        const set = this._subs.get(ev.topic);
        if (!set) return;
        const text = typeof ev.message === 'string' ? ev.message : '';
        for (const sub of set) {
          try { sub.fn(ev.topic, text); } catch {}
        }
      };

      // Transport A: Multiplexed WebSocket on standard Port 443 (wss://ntfy.sh/t1,t2/ws)
      if (!this.useSse && typeof WebSocket !== 'undefined') {
        let ws;
        try {
          ws = new WebSocket(`${NTFY_WS_BASE}/${joined}/ws`);
        } catch {
          this.useSse = true;
          this._openTransport(topics);
          return;
        }
        this.ws = ws;
        const connTimer = setTimeout(() => {
          if (!this.connected && this.ws === ws) {
            // If WebSocket on 443 stalls, switch cleanly to pure HTTP/2 EventSource SSE on port 443!
            this.useSse = true;
            this._openTransport(topics);
          }
        }, 3800);

        ws.onopen = () => {
          if (this.ws !== ws) return;
          clearTimeout(connTimer);
          this.connected = true;
          this.connecting = false;
          this._resolveWaiters(true);
        };
        ws.onmessage = (e) => {
          if (this.ws !== ws) return;
          onIncomingEvent(e.data);
        };
        ws.onerror = () => {
          if (this.ws !== ws) return;
          clearTimeout(connTimer);
          if (!this.connected) {
            this.useSse = true;
            this._openTransport(topics);
          }
        };
        ws.onclose = () => {
          if (this.ws !== ws) return;
          clearTimeout(connTimer);
          this.connected = false;
          this.connecting = false;
          if (!this.closedByUser && this._subs.size > 0) {
            clearTimeout(this._reconnectTimer);
            this._reconnectTimer = setTimeout(() => this._reconnectNow(), 1200);
          }
        };
        return;
      }

      // Transport B: Pure HTTP/2 EventSource SSE on standard Port 443 (works even when WS is blocked!)
      if (typeof EventSource !== 'undefined') {
        try {
          const es = new EventSource(`${NTFY_BASE}/${joined}/sse`);
          this.es = es;
          es.onopen = () => {
            if (this.es !== es) return;
            this.connected = true;
            this.connecting = false;
            this._resolveWaiters(true);
          };
          es.onmessage = (e) => {
            if (this.es !== es) return;
            if (!this.connected) {
              this.connected = true;
              this.connecting = false;
              this._resolveWaiters(true);
            }
            onIncomingEvent(e.data);
          };
          es.onerror = () => {
            if (this.es !== es) return;
            this.connected = false;
          };
        } catch {
          this.connecting = false;
        }
      }
    }

    subscribe(filter, handler) {
      this.closedByUser = false;
      const ntfyTopic = toNtfyTopic(filter);
      let set = this._subs.get(ntfyTopic);
      const isNew = !set;
      if (!set) {
        set = new Set();
        this._subs.set(ntfyTopic, set);
      }
      const entry = { filter, fn: handler };
      set.add(entry);
      if (isNew || (!this.connected && !this.connecting)) {
        this._syncTransport();
      }
      return () => this.unsubscribe(filter, handler);
    }

    unsubscribe(filter, handler) {
      const ntfyTopic = toNtfyTopic(filter);
      const set = this._subs.get(ntfyTopic);
      if (!set) return;
      if (handler) {
        for (const item of set) {
          if (item.fn === handler) set.delete(item);
        }
      } else {
        set.clear();
      }
      if (set.size === 0) {
        this._subs.delete(ntfyTopic);
        this._syncTransport();
      }
    }

    publish(topic, objOrStr) {
      const ntfyTopic = toNtfyTopic(topic);
      const body = typeof objOrStr === 'string' ? objOrStr : JSON.stringify(objOrStr);
      if (typeof fetch !== 'function') return false;
      try {
        fetch(`${NTFY_BASE}/${ntfyTopic}`, {
          method: 'POST',
          body
        }).catch(() => {});
        return true;
      } catch {
        return false;
      }
    }

    close() {
      this.closedByUser = true;
      clearTimeout(this._syncTimer);
      clearTimeout(this._reconnectTimer);
      this._closeSocketOnly();
      this._subs.clear();
      this._resolveWaiters(false);
    }
  }

  let _sharedRelay = null;
  function getSharedRelay() {
    if (!_sharedRelay) _sharedRelay = new Http443RelayClient();
    return _sharedRelay;
  }

  // ===========================================================================
  // DUAL-TECH NETWORK ENGINE (PC: PeerJS P2P + Port-443 Relay | Mobile: Port-443)
  // ===========================================================================
  class NetworkEngine {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.myId = makeId();
      this.isMobile = isMobileDevice();
      this.role = 'IDLE'; // 'IDLE' | 'HOST' | 'CLIENT' | 'SOLO'
      this.roomCode = null;
      this.peer = null;
      this.hostConn = null;
      this.clientConns = new Map();
      this.pendingApprovals = new Map();

      this.scannerPeer = null;
      this.scannerReady = false;
      this.scannerActive = false;
      this.scannerTimer = null;
      this.scanIndex = 0;
      this.discoveredRooms = new Map();

      // Port-443 HTTPS/WSS/SSE Cloud Relay (100% Mobile 4G/5G + PC Crossplay!)
      this.relay = getSharedRelay();
      this._wssRoomUnsubs = [];
      this._wssScanUnsub = null;
      this._wssAnnounceTimer = null;
      this._wssClientHbTimer = null;
      this._wssHostPruneTimer = null;
      this._wssClients = new Map();
      this._lastMposRelayMs = 0;

      // Local BroadcastChannel hybrid (instant local multi-tab discovery & fallback)
      this.bc = null;
      this.bcClients = new Set();
      this._initBroadcastChannel();
      this._checkPeerAvailability();

      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('pagehide', () => this._sendGracefulLeaveBeacon());
        window.addEventListener('beforeunload', () => this._sendGracefulLeaveBeacon());
      }
    }

    _sendGracefulLeaveBeacon() {
      if (this.role === 'HOST' && this.roomCode) {
        try {
          this.relay.publish(`${WSS_NS}/rooms/${this.roomCode}`, { closed: true, code: this.roomCode, hostId: this.myId });
          this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_CLOSED', hostId: this.myId });
        } catch {}
      } else if (this.role === 'CLIENT' && this.roomCode && this.hostConn && this.hostConn.transport === 'wss') {
        try {
          this.relay.publish(`${WSS_NS}/room/${this.roomCode}/to-host`, { type: 'WSS_LEAVE', playerId: this.myId });
        } catch {}
      }
    }

    _checkPeerAvailability() {
      this.peerAvailable = typeof global.Peer === 'function';
      if (!this.peerAvailable && typeof fetch !== 'function') {
        this._emitStatus('LOCAL', 'Mode local actif');
      }
    }

    _emitStatus(state, text) {
      if (this.handlers.onNetStatus) this.handlers.onNetStatus(state, text);
    }

    _initBroadcastChannel() {
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          this.bc = new BroadcastChannel('terra-breaker-3d-v4');
          this.bc.onmessage = (ev) => this._handleBCMessage(ev.data);
        }
      } catch {
        this.bc = null;
      }
    }

    _handleBCMessage(msg) {
      if (!msg || msg.senderId === this.myId) return;

      if (msg.type === 'BC_ROOM_ANNOUNCE' && this.role === 'IDLE') {
        this._recordDiscoveredRoom({ ...msg.info, transport: 'local' });
        return;
      }
      if (msg.type === 'BC_ROOM_CLOSED') {
        this.discoveredRooms.delete(msg.code);
        this._emitRooms();
        return;
      }
      if (msg.type === 'BC_SCAN_PING' && this.role === 'HOST') {
        this._announceRoomOnBC();
        return;
      }

      if (msg.targetId && msg.targetId !== this.myId) return;
      if (this.role === 'HOST' && msg.roomCode === this.roomCode) {
        if (msg.type === 'BC_JOIN_REQ') {
          this.bcClients.add(msg.senderId);
          this._onHostIncomingJoin(msg.senderId, msg.profile, {
            transport: 'local',
            send: (payload) => {
              this.bc && this.bc.postMessage({ ...payload, senderId: this.myId, targetId: msg.senderId, roomCode: this.roomCode });
            },
            close: () => {
              this.bcClients.delete(msg.senderId);
            },
            isBC: true
          });
        } else if (msg.type === 'BC_CLIENT_MSG') {
          if (this.handlers.onHostReceive) this.handlers.onHostReceive(msg.senderId, msg.payload);
        } else if (msg.type === 'BC_LEAVE') {
          this.bcClients.delete(msg.senderId);
          this.clientConns.delete(msg.senderId);
          if (this.handlers.onPlayerDisconnect) this.handlers.onPlayerDisconnect(msg.senderId);
        }
      } else if (this.role === 'CLIENT' && msg.roomCode === this.roomCode) {
        if (msg.type === 'HOST_MSG') {
          if (this.handlers.onClientReceive) this.handlers.onClientReceive(msg.payload);
        } else if (msg.type === 'JOIN_REJECTED') {
          if (this.handlers.onJoinRejected) this.handlers.onJoinRejected(msg.reason);
          this.leaveRoom();
        }
      }
    }

    _recordDiscoveredRoom(info) {
      if (!info || !info.code) return;
      const prev = this.discoveredRooms.get(info.code);
      const transport = prev && prev.transport === 'local' ? 'local' : (info.transport || 'wss');
      this.discoveredRooms.set(info.code, { ...info, transport, ts: Date.now() });
      this._emitRooms();
    }

    _emitRooms() {
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts > 22000) this.discoveredRooms.delete(code);
      }
      if (this.handlers.onRoomsUpdated) {
        const list = Array.from(this.discoveredRooms.values()).sort((a, b) => a.code.localeCompare(b.code));
        this.handlers.onRoomsUpdated(list);
      }
    }

    // =========================================================================
    // LIVE ROOM DISCOVERY (Port-443 Relay + Local BC + PeerJS Scanner on PC)
    // =========================================================================
    _startWssRoomDiscovery() {
      if (this._wssScanUnsub) return;
      this._wssScanUnsub = this.relay.subscribe(`${WSS_NS}/rooms/+`, (_topic, raw) => {
        try {
          const data = JSON.parse(raw);
          if (!data || !data.code) return;
          if (data.closed) {
            this.discoveredRooms.delete(data.code);
            this._emitRooms();
            return;
          }
          if (data.hostId === this.myId) return;
          this._recordDiscoveredRoom({
            code: data.code,
            hostName: data.hostName || 'Hôte',
            playersCount: data.playersCount || 1,
            maxPlayers: data.maxPlayers || 5,
            mode: data.mode || 'grand_tour',
            targetScore: data.targetScore || 5000,
            status: data.status || 'OPEN',
            peerAvailable: Boolean(data.peerAvailable),
            transport: data.peerAvailable && !this.isMobile ? 'peer' : 'wss'
          });
        } catch {}
      });

      this.relay.ensureConnected(3500).then((ok) => {
        if (ok) {
          this.relay.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
          if (this.role === 'IDLE') {
            this._emitStatus('ONLINE', this.isMobile ? 'Réseau mobile 443 actif' : 'Réseau en ligne connecté');
            this._emitScanProgress(100, 'Salons en direct synchronisés');
          }
        }
      });
    }

    startScanner() {
      if (this.role !== 'IDLE') return;
      this.scannerActive = true;
      this.scanIndex = 0;

      try {
        this.bc && this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId });
      } catch {}

      this._startWssRoomDiscovery();

      if (this.isMobile || !this.peerAvailable) {
        this._emitScanProgress(100, 'Scan en direct actif');
        return;
      }

      if (!this.scannerPeer || this.scannerPeer.destroyed) {
        try {
          this.scannerReady = false;
          this.scannerPeer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
          this.scannerPeer.on('open', () => {
            this.scannerReady = true;
            this._emitStatus('ONLINE', 'Réseau P2P + 443 connecté');
            if (this.scannerActive && this.role === 'IDLE') {
              this._runScanStep();
            }
          });
          this.scannerPeer.on('error', (err) => {
            if (err && err.type === 'peer-unavailable') return;
          });
        } catch {
          this.scannerReady = false;
        }
      } else if (this.scannerReady) {
        this._runScanStep();
      }
    }

    stopScanner() {
      this.scannerActive = false;
      if (this.scannerTimer) {
        clearTimeout(this.scannerTimer);
        this.scannerTimer = null;
      }
    }

    _destroyScannerPeer() {
      this.stopScanner();
      if (this.scannerPeer) {
        try { this.scannerPeer.destroy(); } catch {}
        this.scannerPeer = null;
        this.scannerReady = false;
      }
    }

    _emitScanProgress(pct, label) {
      if (this.handlers.onScanProgress) this.handlers.onScanProgress(pct, label);
    }

    _runScanStep() {
      if (!this.scannerActive || this.role !== 'IDLE') return;
      if (!this.scannerPeer || !this.scannerReady || this.scannerPeer.destroyed) return;

      if (this.scanIndex === 0 && this.bc) {
        try { this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId }); } catch {}
      }

      const activePool = ROOM_SLOTS.slice(0, 8);
      const code = activePool[this.scanIndex % activePool.length];
      const pct = Math.round(((this.scanIndex % activePool.length) + 1) / activePool.length * 100);
      this._emitScanProgress(pct, 'Recherche de salons actifs…');

      let settled = false;
      let conn = null;
      const done = (found) => {
        if (settled) return;
        settled = true;
        if (conn) { try { conn.close(); } catch {} }
        if (!found) {
          const existing = this.discoveredRooms.get(code);
          if (existing && existing.transport === 'peer' && Date.now() - existing.ts > 12000) {
            this.discoveredRooms.delete(code);
            this._emitRooms();
          }
        }
        this.scanIndex = (this.scanIndex + 1) % activePool.length;
        if (this.scannerActive && this.role === 'IDLE') {
          const delay = this.scanIndex === 0 ? 2000 : 280;
          this.scannerTimer = setTimeout(() => this._runScanStep(), delay);
        }
      };

      try {
        conn = this.scannerPeer.connect(PEER_PREFIX + code, { reliable: true, metadata: { probe: true } });
        const timeout = setTimeout(() => done(false), 950);
        conn.on('open', () => { try { conn.send({ type: 'PROBE_ROOM' }); } catch {} });
        conn.on('data', (data) => {
          if (data && data.type === 'ROOM_INFO') {
            clearTimeout(timeout);
            this._recordDiscoveredRoom({ ...data.info, code, transport: 'peer', peerAvailable: true });
            done(true);
          }
        });
        conn.on('error', () => { clearTimeout(timeout); done(false); });
        conn.on('close', () => { clearTimeout(timeout); done(false); });
      } catch {
        done(false);
      }
    }

    // =========================================================================
    // SOLO MODE
    // =========================================================================
    startSolo() {
      this.stopScanner();
      this.role = 'SOLO';
      this.roomCode = 'SOLO';
      this._emitStatus('ONLINE', 'Mode Solo Arena');
      return 'SOLO';
    }

    // =========================================================================
    // CREATE ROOM AS HOST
    //  - Mobile: Instant Port-443 HTTPS Relay room creation (<0.5s, works on 4G/5G!)
    //  - PC: DOUBLED — PeerJS WebRTC P2P + Port-443 HTTPS Relay simultaneously!
    // =========================================================================
    async createRoom(getRoomInfoFn) {
      this.leaveRoom(false);
      this._destroyScannerPeer();
      this.getRoomInfoFn = getRoomInfoFn;

      this._emitStatus('CONNECTING', this.isMobile ? 'Création du salon mobile…' : 'Initialisation du salon en ligne…');

      const relayReady = await this.relay.ensureConnected(3800);

      // MOBILE FAST PATH: Pure Port-443 HTTPS Relay (zero WebRTC/CGNAT/port blocks!)
      if (this.isMobile || !this.peerAvailable) {
        if (relayReady && typeof fetch === 'function') {
          const slot = await this._pickFreeWssSlot();
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostWss(slot);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (Mobile + PC)`);
          return { code: slot, transport: 'wss' };
        }
        this.role = 'HOST';
        this.roomCode = 'G001';
        this._startBCAnnounceLoop();
        this._emitStatus('LOCAL', 'Salon local G001 (hors-ligne)');
        return { code: 'G001', transport: 'local' };
      }

      // DESKTOP PC PATH: PeerJS P2P + Port-443 HTTPS Relay DOUBLED for full PC <-> Mobile crossplay!
      for (const slot of ROOM_SLOTS) {
        const res = await this._tryClaimSlot(slot);
        if (res.ok) {
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostPeer(res.peer);
          if (relayReady) this._bindHostWss(slot);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (P2P + Mobile)`);
          return { code: slot, transport: 'peer' };
        }
        if (res.fatal) {
          if (relayReady) {
            const wSlot = await this._pickFreeWssSlot();
            this.role = 'HOST';
            this.roomCode = wSlot;
            this._bindHostWss(wSlot);
            this._startBCAnnounceLoop();
            this._emitStatus('ONLINE', `Salon ${wSlot} en ligne (Relais 443)`);
            return { code: wSlot, transport: 'wss' };
          }
          this.role = 'HOST';
          this.roomCode = 'G001';
          this._startBCAnnounceLoop();
          this._emitStatus('LOCAL', 'Salon local G001 (multi-onglets)');
          return { code: 'G001', transport: 'local' };
        }
      }

      throw new Error('Tous les salons G001–G012 sont actuellement occupés. Réessayez !');
    }

    async _pickFreeWssSlot() {
      const seen = new Set();
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts < 18000) seen.add(code);
      }
      const unsub = this.relay.subscribe(`${WSS_NS}/rooms/+`, (_topic, raw) => {
        try {
          const d = JSON.parse(raw);
          if (d && d.code && !d.closed && d.hostId !== this.myId) seen.add(d.code);
        } catch {}
      });
      this.relay.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
      await new Promise((r) => setTimeout(r, 450));
      unsub();

      for (const slot of ROOM_SLOTS) {
        if (!seen.has(slot)) return slot;
      }
      return 'M' + (100 + Math.floor(Math.random() * 899));
    }

    _bindHostWss(code) {
      this._cleanupHostWss();

      const unsubIn = this.relay.subscribe(`${WSS_NS}/room/${code}/to-host`, (_topic, raw) => {
        if (this.role !== 'HOST' || this.roomCode !== code) return;
        let data;
        try { data = JSON.parse(raw); } catch { return; }
        if (!data || !data.playerId || data.playerId === this.myId) return;

        if (data.type === 'JOIN_REQ') {
          const existing = this.clientConns.get(data.playerId);
          if (existing) {
            if (existing.transport === 'wss') {
              const entry = this._wssClients.get(data.playerId);
              if (entry) entry.lastSeen = Date.now();
            }
            return;
          }
          const pid = data.playerId;
          const wssConn = {
            transport: 'wss',
            send: (obj) => {
              this.relay.publish(`${WSS_NS}/room/${code}/to-client/${pid}`, obj);
            },
            close: () => {
              this._wssClients.delete(pid);
            }
          };
          this._wssClients.set(pid, { conn: wssConn, lastSeen: Date.now() });
          this._onHostIncomingJoin(pid, data.profile, wssConn);
        } else if (data.type === 'CLIENT_MSG') {
          const entry = this._wssClients.get(data.playerId);
          if (entry) entry.lastSeen = Date.now();
          if (this.handlers.onHostReceive) {
            this.handlers.onHostReceive(data.playerId, data.payload);
          }
        } else if (data.type === 'WSS_HB') {
          const entry = this._wssClients.get(data.playerId);
          if (entry) entry.lastSeen = Date.now();
        } else if (data.type === 'WSS_LEAVE') {
          this._disconnectWssClient(data.playerId);
        }
      });

      const unsubScan = this.relay.subscribe(`${WSS_NS}/scan`, () => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
        }
      });

      this._wssRoomUnsubs.push(unsubIn, unsubScan);
      this._announceRoomOnWss();

      // Clean 6s room heartbeat (rate-limit friendly on HTTPS port 443!)
      this._wssAnnounceTimer = setInterval(() => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
        }
      }, 6000);

      this._wssHostPruneTimer = setInterval(() => {
        if (this.role !== 'HOST') return;
        const now = Date.now();
        for (const [pid, entry] of this._wssClients.entries()) {
          if (now - entry.lastSeen > 32000) {
            this._disconnectWssClient(pid);
          }
        }
      }, 6000);
    }

    _disconnectWssClient(playerId) {
      this._wssClients.delete(playerId);
      const cur = this.clientConns.get(playerId);
      if (cur && cur.transport === 'wss') {
        this.clientConns.delete(playerId);
        if (this.handlers.onPlayerDisconnect) this.handlers.onPlayerDisconnect(playerId);
      }
    }

    _announceRoomOnWss() {
      if (!this.roomCode || !this.getRoomInfoFn) return;
      const info = this.getRoomInfoFn();
      this.relay.publish(`${WSS_NS}/rooms/${this.roomCode}`, {
        ...info,
        code: this.roomCode,
        hostId: this.myId,
        peerAvailable: Boolean(this.peer && !this.peer.destroyed),
        ts: Date.now()
      });
    }

    _cleanupHostWss() {
      for (const unsub of this._wssRoomUnsubs) {
        try { unsub(); } catch {}
      }
      this._wssRoomUnsubs = [];
      if (this._wssAnnounceTimer) { clearInterval(this._wssAnnounceTimer); this._wssAnnounceTimer = null; }
      if (this._wssClientHbTimer) { clearInterval(this._wssClientHbTimer); this._wssClientHbTimer = null; }
      if (this._wssHostPruneTimer) { clearInterval(this._wssHostPruneTimer); this._wssHostPruneTimer = null; }
      this._wssClients.clear();
    }

    _tryClaimSlot(slot) {
      return new Promise((resolve) => {
        let finished = false;
        let peer = null;
        const finish = (val) => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          if (!val.ok && peer) { try { peer.destroy(); } catch {} }
          resolve(val);
        };

        const timer = setTimeout(() => finish({ ok: false, fatal: true }), 3600);
        try {
          peer = new global.Peer(PEER_PREFIX + slot, { config: ICE_CONFIG, debug: 0 });
        } catch {
          finish({ ok: false, fatal: true });
          return;
        }
        peer.on('open', () => finish({ ok: true, peer }));
        peer.on('error', (err) => {
          if (err && err.type === 'unavailable-id') finish({ ok: false, fatal: false });
          else finish({ ok: false, fatal: true });
        });
      });
    }

    _bindHostPeer(peer) {
      this.peer = peer;
      peer.on('connection', (conn) => {
        const isProbe = conn.metadata && conn.metadata.probe;
        conn.on('data', (data) => {
          if (!data) return;
          if (data.type === 'PROBE_ROOM') {
            if (this.getRoomInfoFn) {
              try { conn.send({ type: 'ROOM_INFO', info: this.getRoomInfoFn() }); } catch {}
            }
            setTimeout(() => { try { conn.close(); } catch {} }, 350);
            return;
          }
          if (isProbe) return;

          if (data.type === 'JOIN_REQ') {
            conn.transport = 'peer';
            this._onHostIncomingJoin(data.playerId, data.profile, conn);
          } else if (data.type === 'CLIENT_MSG') {
            if (this.handlers.onHostReceive) {
              this.handlers.onHostReceive(data.playerId, data.payload);
            }
          }
        });

        conn.on('close', () => {
          if (isProbe) return;
          for (const [pid, c] of this.clientConns.entries()) {
            if (c === conn) {
              this.clientConns.delete(pid);
              if (this.handlers.onPlayerDisconnect) this.handlers.onPlayerDisconnect(pid);
              break;
            }
          }
        });

        conn.on('error', () => {});
      });

      peer.on('disconnected', () => {
        if (this.role === 'HOST' && this.peer && !this.peer.destroyed) {
          try { this.peer.reconnect(); } catch {}
        }
      });
    }

    _onHostIncomingJoin(playerId, profile, conn) {
      const check = this.handlers.onHostValidateJoin
        ? this.handlers.onHostValidateJoin(playerId, profile)
        : { allowed: true };

      if (!check.allowed) {
        try { conn.send({ type: 'JOIN_REJECTED', reason: check.reason || 'Salon complet ou fermé.' }); } catch {}
        setTimeout(() => { try { conn.close(); } catch {} }, 250);
        return;
      }

      if (check.requireApproval) {
        this.pendingApprovals.set(playerId, { conn, profile });
        try { conn.send({ type: 'JOIN_PENDING' }); } catch {}
        if (this.handlers.onHostApprovalRequest) {
          this.handlers.onHostApprovalRequest(playerId, profile);
        }
        return;
      }

      this._acceptClient(playerId, profile, conn);
    }

    resolveApproval(playerId, accepted) {
      const pending = this.pendingApprovals.get(playerId);
      if (!pending) return;
      this.pendingApprovals.delete(playerId);
      if (accepted) {
        this._acceptClient(playerId, pending.profile, pending.conn);
      } else {
        try { pending.conn.send({ type: 'JOIN_REJECTED', reason: 'L\'hôte a décliné la demande.' }); } catch {}
        setTimeout(() => { try { pending.conn.close(); } catch {} }, 200);
      }
    }

    _acceptClient(playerId, profile, conn) {
      this.clientConns.set(playerId, conn);
      if (this.handlers.onPlayerJoin) {
        this.handlers.onPlayerJoin(playerId, profile);
      }
    }

    _startBCAnnounceLoop() {
      this._announceRoomOnBC();
      if (this._bcTimer) clearInterval(this._bcTimer);
      this._bcTimer = setInterval(() => {
        if (this.role === 'HOST') this._announceRoomOnBC();
      }, 2500);
    }

    _announceRoomOnBC() {
      if (!this.bc || !this.getRoomInfoFn) return;
      try {
        this.bc.postMessage({
          type: 'BC_ROOM_ANNOUNCE',
          senderId: this.myId,
          info: this.getRoomInfoFn()
        });
      } catch {}
    }

    // =========================================================================
    // JOIN ROOM AS CLIENT (Local BC -> PC PeerJS + Port-443 Auto-Fallback!)
    // =========================================================================
    async joinRoom(rawCode, profile) {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) throw new Error('Veuillez saisir un code de salon (ex: G001).');

      this.leaveRoom(false);
      this._destroyScannerPeer();

      const localDiscovered = this.discoveredRooms.get(code);
      if (localDiscovered && localDiscovered.transport === 'local' && this.bc) {
        this.role = 'CLIENT';
        this.roomCode = code;
        this.hostConn = {
          transport: 'local',
          send: (payload) => {
            this.bc.postMessage({
              type: 'BC_CLIENT_MSG',
              senderId: this.myId,
              roomCode: code,
              payload: payload.payload
            });
          },
          close: () => {
            try { this.bc.postMessage({ type: 'BC_LEAVE', senderId: this.myId, roomCode: code }); } catch {}
          },
          isBC: true
        };
        this.bc.postMessage({
          type: 'BC_JOIN_REQ',
          senderId: this.myId,
          roomCode: code,
          profile
        });
        this._emitStatus('LOCAL', `Connecté au salon ${code} (local)`);
        return { code, transport: 'local' };
      }

      const preferWss = this.isMobile || !this.peerAvailable || (localDiscovered && !localDiscovered.peerAvailable);
      if (preferWss) {
        return this._joinViaWss(code, profile);
      }

      // PC: Try direct PeerJS P2P first, seamlessly fallback to Port-443 HTTPS Relay!
      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);
      try {
        return await this._joinViaPeer(code, profile, 3600);
      } catch (peerErr) {
        if (peerErr && peerErr.rejected) throw peerErr;
        this._emitStatus('CONNECTING', `Connexion relais 443 au salon ${code}…`);
        return this._joinViaWss(code, profile);
      }
    }

    _joinViaPeer(code, profile, timeoutMs = 4500) {
      return new Promise((resolve, reject) => {
        let settled = false;
        const fail = (msg, rejected = false) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (this.hostConn) { try { this.hostConn.close(); } catch {} this.hostConn = null; }
          if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
          this.role = 'IDLE';
          this.roomCode = null;
          const err = new Error(msg);
          err.rejected = rejected;
          reject(err);
        };

        const timer = setTimeout(() => fail(`Salon ${code} introuvable via P2P.`), timeoutMs);

        let peer;
        try {
          peer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
        } catch {
          fail('WebRTC indisponible.');
          return;
        }
        this.peer = peer;

        peer.on('open', () => {
          const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
          conn.transport = 'peer';
          this.hostConn = conn;

          conn.on('open', () => {
            this.role = 'CLIENT';
            this.roomCode = code;
            conn.send({ type: 'JOIN_REQ', playerId: this.myId, profile });
          });

          conn.on('data', (data) => {
            if (!data) return;
            if (data.type === 'JOIN_PENDING') {
              clearTimeout(timer);
              this._emitStatus('CONNECTING', `En attente d'approbation (${code})…`);
              return;
            }
            if (data.type === 'JOIN_REJECTED') {
              fail(data.reason || 'Accès refusé par l\'hôte.', true);
              return;
            }
            if (data.type === 'HOST_MSG') {
              if (!settled) {
                settled = true;
                clearTimeout(timer);
                this._emitStatus('ONLINE', `Connecté au salon ${code} (P2P)`);
                resolve({ code, transport: 'peer' });
              }
              if (this.handlers.onClientReceive) {
                this.handlers.onClientReceive(data.payload);
              }
            }
          });

          conn.on('close', () => {
            if (!settled) {
              fail(`Le salon ${code} a fermé la connexion.`);
            } else if (this.role === 'CLIENT') {
              if (this.handlers.onHostDisconnected) this.handlers.onHostDisconnected();
              this.leaveRoom(true);
            }
          });

          conn.on('error', () => fail(`Erreur de connexion au salon ${code}.`));
        });

        peer.on('error', (err) => {
          if (err && err.type === 'peer-unavailable') fail(`Aucun salon P2P ${code}.`);
          else fail(`Erreur réseau P2P (${err ? err.type : 'inconnue'}).`);
        });
      });
    }

    async _joinViaWss(code, profile) {
      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);
      await this.relay.ensureConnected(4200);

      return new Promise((resolve, reject) => {
        let settled = false;
        let retryTimer = null;

        const cleanup = () => {
          clearTimeout(timer);
          clearTimeout(retryTimer);
          this._cleanupHostWss();
        };

        const fail = (msg) => {
          if (settled) return;
          settled = true;
          cleanup();
          this.role = 'IDLE';
          this.roomCode = null;
          this.hostConn = null;
          this.startScanner();
          reject(new Error(msg));
        };

        const timer = setTimeout(() => {
          fail(`Salon ${code} introuvable ou fermé.`);
        }, 8000);

        const handleIncoming = (_topic, raw) => {
          let data;
          try { data = JSON.parse(raw); } catch { return; }
          if (!data) return;

          if (data.type === 'JOIN_PENDING') {
            clearTimeout(timer);
            clearTimeout(retryTimer);
            this._emitStatus('CONNECTING', `En attente d'approbation (${code})…`);
            return;
          }
          if (data.type === 'JOIN_REJECTED') {
            if (!settled) {
              fail(data.reason || 'Accès refusé par l\'hôte.');
            } else {
              if (this.handlers.onJoinRejected) this.handlers.onJoinRejected(data.reason);
              this.leaveRoom(true);
            }
            return;
          }
          if (data.type === 'HOST_CLOSED') {
            if (!settled) {
              fail(`Le salon ${code} vient de fermer.`);
            } else if (this.role === 'CLIENT') {
              if (this.handlers.onHostDisconnected) this.handlers.onHostDisconnected();
              this.leaveRoom(true);
            }
            return;
          }
          if (data.type === 'HOST_MSG') {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              clearTimeout(retryTimer);
              this._emitStatus('ONLINE', `Connecté au salon ${code} (Relais 443)`);
              resolve({ code, transport: 'wss' });
            }
            if (this.handlers.onClientReceive) {
              this.handlers.onClientReceive(data.payload);
            }
          }
        };

        const unsubDirect = this.relay.subscribe(`${WSS_NS}/room/${code}/to-client/${this.myId}`, handleIncoming);
        const unsubBcast = this.relay.subscribe(`${WSS_NS}/room/${code}/bcast`, handleIncoming);
        this._wssRoomUnsubs.push(unsubDirect, unsubBcast);

        this.role = 'CLIENT';
        this.roomCode = code;
        this.hostConn = {
          transport: 'wss',
          send: (obj) => {
            // Rate-limit-friendly throttle for high-frequency Missile MPOS over HTTPS relay (4Hz)
            if (obj && obj.payload && obj.payload.type === 'MISSILE_NET' && obj.payload.payload && obj.payload.payload.t === 'MPOS') {
              const now = Date.now();
              if (now - this._lastMposRelayMs < 240) return;
              this._lastMposRelayMs = now;
            }
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, obj);
          },
          close: () => {
            try { this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_LEAVE', playerId: this.myId }); } catch {}
          }
        };

        this._wssClientHbTimer = setInterval(() => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_HB', playerId: this.myId });
          }
        }, 9000);

        const sendJoinReq = () => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, {
              type: 'JOIN_REQ',
              playerId: this.myId,
              profile
            });
          }
        };

        // Wait briefly for multiplexed WSS:443 subscription to finish opening, with 1 retry
        setTimeout(sendJoinReq, 380);
        retryTimer = setTimeout(() => {
          if (!settled) sendJoinReq();
        }, 2100);
      });
    }

    // =========================================================================
    // MESSAGING PRIMITIVES
    // =========================================================================
    broadcastFromHost(payload) {
      if (this.role !== 'HOST') return;
      let hasWssClient = false;
      for (const conn of this.clientConns.values()) {
        if (conn.transport === 'wss') {
          hasWssClient = true;
          continue;
        }
        try {
          conn.send({ type: 'HOST_MSG', payload });
        } catch {}
      }
      if (hasWssClient && this.roomCode) {
        if (payload && payload.type === 'MISSILE_NET' && payload.payload && payload.payload.t === 'MPOS') {
          const now = Date.now();
          if (now - this._lastMposRelayMs < 240) return;
          this._lastMposRelayMs = now;
        }
        this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_MSG', payload });
      }
    }

    sendToClient(playerId, payload) {
      if (this.role !== 'HOST') return;
      const conn = this.clientConns.get(playerId);
      if (conn) {
        try { conn.send({ type: 'HOST_MSG', payload }); } catch {}
      }
    }

    sendToHost(payload) {
      if (this.role === 'HOST' || this.role === 'SOLO') {
        if (this.handlers.onHostReceive) this.handlers.onHostReceive(this.myId, payload);
        return;
      }
      if (this.role === 'CLIENT' && this.hostConn) {
        try {
          this.hostConn.send({ type: 'CLIENT_MSG', playerId: this.myId, payload });
        } catch {}
      }
    }

    leaveRoom(restartScan = true) {
      if (this.role === 'HOST' && this.roomCode) {
        if (this.bc) {
          try { this.bc.postMessage({ type: 'BC_ROOM_CLOSED', senderId: this.myId, code: this.roomCode }); } catch {}
        }
        try {
          this.relay.publish(`${WSS_NS}/rooms/${this.roomCode}`, { closed: true, code: this.roomCode, hostId: this.myId });
          this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_CLOSED', hostId: this.myId });
        } catch {}
      }
      if (this._bcTimer) {
        clearInterval(this._bcTimer);
        this._bcTimer = null;
      }
      for (const conn of this.clientConns.values()) {
        try { conn.close(); } catch {}
      }
      this.clientConns.clear();
      this.pendingApprovals.clear();
      if (this.hostConn) {
        try { this.hostConn.close(); } catch {}
        this.hostConn = null;
      }
      this._cleanupHostWss();
      if (this.peer) {
        try { this.peer.destroy(); } catch {}
        this.peer = null;
      }
      this.role = 'IDLE';
      this.roomCode = null;
      if (restartScan) {
        this.startScanner();
      }
    }
  }

  global.TBNetwork = {
    ROOM_SLOTS,
    Http443RelayClient,
    WssRelayClient: Http443RelayClient,
    getSharedRelay,
    isMobileDevice,
    NetworkEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
