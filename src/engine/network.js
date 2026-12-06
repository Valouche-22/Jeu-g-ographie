// ============================================================================
// TERRA BREAKER 3D v22.0 — Hybrid P2P + WSS Cloud Relay Multiplayer Engine
//  - PC <-> PC: Keeps fast direct PeerJS WebRTC P2P intact (+ automatic WSS fallback)
//  - Mobile (4G/5G CGNAT, iOS Safari, Android Chrome) <-> Mobile & PC Crossplay:
//    Zero-backend TLS WebSocket MQTT 3.1.1 relay with deterministic 3-broker
//    failover, instant room creation on mobile, live room discovery & auto-reconnect!
//  - Local multi-tab: Instant 0ms BroadcastChannel fallback
// ============================================================================
(function (global) {
  'use strict';

  const PEER_PREFIX = 'tb3d-v4-';
  const WSS_NS = 'tb3d/v22';
  const ROOM_SLOTS = ['G001', 'G002', 'G003', 'G004', 'G005', 'G006', 'G007', 'G008', 'G009', 'G010', 'G011', 'G012'];
  const WSS_BROKERS = [
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ];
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

  // ===========================================================================
  // ULTRA-LIGHT PURE-JS MQTT 3.1.1 OVER WSS CLIENT (ZERO EXTERNAL DEPS!)
  // Handles binary framing, varint lengths, multi-packet chunks, keepalive ping,
  // automatic mobile visibilitychange reconnect & deterministic 3-broker failover.
  // ===========================================================================
  const _te = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
  const _td = typeof TextDecoder !== 'undefined' ? new TextDecoder() : null;

  function utf8Encode(str) {
    if (_te) return _te.encode(str);
    const s = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function utf8Decode(bytes) {
    if (_td) return _td.decode(bytes);
    let out = '';
    for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(out)); } catch { return out; }
  }

  function encodeVarInt(n) {
    const out = [];
    do {
      let b = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) b |= 128;
      out.push(b);
    } while (n > 0);
    return out;
  }

  function encodeMqttStr(str) {
    const b = utf8Encode(str);
    const out = new Uint8Array(2 + b.length);
    out[0] = (b.length >> 8) & 0xff;
    out[1] = b.length & 0xff;
    out.set(b, 2);
    return out;
  }

  function buildMqttPacket(headerByte, chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const rl = encodeVarInt(total);
    const pkt = new Uint8Array(1 + rl.length + total);
    pkt[0] = headerByte;
    for (let i = 0; i < rl.length; i++) pkt[1 + i] = rl[i];
    let off = 1 + rl.length;
    for (const c of chunks) {
      pkt.set(c, off);
      off += c.length;
    }
    return pkt;
  }

  function topicMatches(filter, topic) {
    if (filter === topic) return true;
    const fParts = filter.split('/');
    const tParts = topic.split('/');
    for (let i = 0; i < fParts.length; i++) {
      const fp = fParts[i];
      if (fp === '#') return true;
      if (i >= tParts.length) return false;
      if (fp !== '+' && fp !== tParts[i]) return false;
    }
    return fParts.length === tParts.length;
  }

  class WssRelayClient {
    constructor(brokers = WSS_BROKERS) {
      this.brokers = brokers;
      this.brokerIdx = 0;
      this.ws = null;
      this.connected = false;
      this.connecting = false;
      this.closedByUser = false;
      this.clientId = 'tb3d_' + Math.random().toString(36).slice(2, 11);
      this._pktId = 1;
      this._rxBuf = new Uint8Array(0);
      this._subs = new Map(); // filter -> Set<fn(topic, text)>
      this._outQueue = [];
      this._waiters = [];
      this._pingTimer = null;
      this._connectTimer = null;
      this._reconnectTimer = null;
      this._retryCount = 0;

      if (typeof document !== 'undefined' && document.addEventListener) {
        this._onVis = () => {
          if (document.visibilityState === 'visible' && !this.closedByUser && this._subs.size > 0 && !this.connected && !this.connecting) {
            this.connect();
          }
        };
        document.addEventListener('visibilitychange', this._onVis);
      }
      if (typeof window !== 'undefined' && window.addEventListener) {
        this._onOnline = () => {
          if (!this.closedByUser && this._subs.size > 0 && !this.connected && !this.connecting) {
            this.brokerIdx = 0;
            this.connect();
          }
        };
        window.addEventListener('online', this._onOnline);
      }
    }

    ensureConnected(timeoutMs = 4500) {
      if (this.connected) return Promise.resolve(true);
      this.closedByUser = false;
      this.connect();
      return new Promise((resolve) => {
        const entry = { resolve, timer: null };
        entry.timer = setTimeout(() => {
          const idx = this._waiters.indexOf(entry);
          if (idx >= 0) this._waiters.splice(idx, 1);
          resolve(this.connected);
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

    connect() {
      if (this.connected || this.connecting || this.closedByUser) return;
      if (typeof WebSocket === 'undefined') return;
      this.connecting = true;
      this._rxBuf = new Uint8Array(0);
      const url = this.brokers[this.brokerIdx % this.brokers.length];

      let ws;
      try {
        ws = new WebSocket(url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
      } catch {
        this.connecting = false;
        this._scheduleReconnect(true);
        return;
      }
      this.ws = ws;

      clearTimeout(this._connectTimer);
      this._connectTimer = setTimeout(() => {
        if (!this.connected && this.ws === ws) {
          try { ws.close(); } catch {}
          this._onSocketClosed(ws, true);
        }
      }, 3400);

      ws.onopen = () => {
        if (this.ws !== ws) return;
        const vh = new Uint8Array([0, 4, 77, 81, 84, 84, 4, 2, 0, 28]); // MQTT 3.1.1, clean, 28s keepalive
        const pl = encodeMqttStr(this.clientId);
        try { ws.send(buildMqttPacket(0x10, [vh, pl])); } catch {}
      };

      ws.onmessage = (ev) => {
        if (this.ws !== ws) return;
        const chunk = ev.data instanceof ArrayBuffer ? new Uint8Array(ev.data) : null;
        if (chunk && chunk.length) this._ingest(chunk);
      };

      ws.onerror = () => {
        if (this.ws !== ws) return;
        this._onSocketClosed(ws, true);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this._onSocketClosed(ws, !this.connected);
      };
    }

    _onSocketClosed(ws, failedDuringConnect) {
      if (this.ws !== ws) return;
      clearTimeout(this._connectTimer);
      if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
      this.ws = null;
      this.connected = false;
      this.connecting = false;
      if (!this.closedByUser) {
        this._scheduleReconnect(failedDuringConnect);
      }
    }

    _scheduleReconnect(switchBroker) {
      if (this.closedByUser || this._reconnectTimer) return;
      if (switchBroker) {
        this.brokerIdx = (this.brokerIdx + 1) % this.brokers.length;
      }
      this._retryCount = Math.min(this._retryCount + 1, 6);
      const delay = switchBroker && this._retryCount <= this.brokers.length ? 180 : Math.min(4000, 650 * this._retryCount);
      this._reconnectTimer = setTimeout(() => {
        this._reconnectTimer = null;
        if (!this.closedByUser && (this._subs.size > 0 || this._outQueue.length > 0 || this._waiters.length > 0)) {
          this.connect();
        }
      }, delay);
    }

    _ingest(chunk) {
      const merged = new Uint8Array(this._rxBuf.length + chunk.length);
      merged.set(this._rxBuf, 0);
      merged.set(chunk, this._rxBuf.length);
      this._rxBuf = merged;

      while (this._rxBuf.length >= 2) {
        const header = this._rxBuf[0];
        const pktType = header >> 4;
        let remLen = 0;
        let mult = 1;
        let idx = 1;
        let completeVarInt = false;
        while (idx < this._rxBuf.length && idx <= 4) {
          const b = this._rxBuf[idx++];
          remLen += (b & 127) * mult;
          if ((b & 128) === 0) {
            completeVarInt = true;
            break;
          }
          mult *= 128;
        }
        if (!completeVarInt || this._rxBuf.length < idx + remLen) break;

        const body = this._rxBuf.subarray(idx, idx + remLen);
        this._rxBuf = this._rxBuf.subarray(idx + remLen);
        this._handlePacket(pktType, header, body);
      }
    }

    _handlePacket(pktType, header, body) {
      if (pktType === 2) {
        // CONNACK
        clearTimeout(this._connectTimer);
        if (body.length >= 2 && body[1] === 0) {
          this.connected = true;
          this.connecting = false;
          this._retryCount = 0;
          this._startPing();
          // Re-subscribe all active topic filters!
          for (const filter of this._subs.keys()) {
            this._sendSubscribe(filter);
          }
          // Flush queued publishes
          const q = this._outQueue.splice(0);
          for (const item of q) {
            this._sendPublishRaw(item.topic, item.payloadStr);
          }
          this._resolveWaiters(true);
        } else if (this.ws) {
          try { this.ws.close(); } catch {}
        }
        return;
      }

      if (pktType === 3) {
        // PUBLISH
        if (body.length < 2) return;
        const topicLen = (body[0] << 8) | body[1];
        if (body.length < 2 + topicLen) return;
        const topic = utf8Decode(body.subarray(2, 2 + topicLen));
        const qos = (header >> 1) & 3;
        const payloadStart = 2 + topicLen + (qos > 0 ? 2 : 0);
        if (payloadStart > body.length) return;
        const text = utf8Decode(body.subarray(payloadStart));
        for (const [filter, listeners] of this._subs.entries()) {
          if (topicMatches(filter, topic)) {
            for (const fn of listeners) {
              try { fn(topic, text); } catch {}
            }
          }
        }
      }
    }

    _startPing() {
      if (this._pingTimer) clearInterval(this._pingTimer);
      this._pingTimer = setInterval(() => {
        if (this.connected && this.ws && this.ws.readyState === 1) {
          try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch {}
        }
      }, 15000);
    }

    _nextPktId() {
      this._pktId = (this._pktId % 65534) + 1;
      return this._pktId;
    }

    _sendSubscribe(filter) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return;
      const pid = this._nextPktId();
      const pidBuf = new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]);
      const topicBuf = encodeMqttStr(filter);
      const qosBuf = new Uint8Array([0]);
      try { this.ws.send(buildMqttPacket(0x82, [pidBuf, topicBuf, qosBuf])); } catch {}
    }

    _sendUnsubscribe(filter) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return;
      const pid = this._nextPktId();
      const pidBuf = new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]);
      const topicBuf = encodeMqttStr(filter);
      try { this.ws.send(buildMqttPacket(0xa2, [pidBuf, topicBuf])); } catch {}
    }

    _sendPublishRaw(topic, payloadStr) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) return false;
      const topicBuf = encodeMqttStr(topic);
      const plBuf = utf8Encode(payloadStr);
      try {
        this.ws.send(buildMqttPacket(0x30, [topicBuf, plBuf]));
        return true;
      } catch {
        return false;
      }
    }

    subscribe(filter, handler) {
      this.closedByUser = false;
      let set = this._subs.get(filter);
      const isNew = !set;
      if (!set) {
        set = new Set();
        this._subs.set(filter, set);
      }
      set.add(handler);
      if (this.connected) {
        if (isNew) this._sendSubscribe(filter);
      } else {
        this.connect();
      }
      return () => this.unsubscribe(filter, handler);
    }

    unsubscribe(filter, handler) {
      const set = this._subs.get(filter);
      if (!set) return;
      if (handler) set.delete(handler);
      else set.clear();
      if (set.size === 0) {
        this._subs.delete(filter);
        this._sendUnsubscribe(filter);
      }
    }

    publish(topic, objOrStr) {
      const payloadStr = typeof objOrStr === 'string' ? objOrStr : JSON.stringify(objOrStr);
      if (this.connected && this._sendPublishRaw(topic, payloadStr)) return true;
      if (this._outQueue.length < 40) {
        this._outQueue.push({ topic, payloadStr });
      }
      if (!this.closedByUser) this.connect();
      return false;
    }

    close() {
      this.closedByUser = true;
      clearTimeout(this._connectTimer);
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
      if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
      if (this.ws) {
        try {
          if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xe0, 0x00]));
          this.ws.close();
        } catch {}
        this.ws = null;
      }
      this.connected = false;
      this.connecting = false;
      this._subs.clear();
      this._outQueue = [];
      this._resolveWaiters(false);
    }
  }

  let _sharedRelay = null;
  function getSharedRelay() {
    if (!_sharedRelay) _sharedRelay = new WssRelayClient();
    return _sharedRelay;
  }

  // ===========================================================================
  // HYBRID NETWORK ENGINE (PeerJS WebRTC + WSS Relay + Local BroadcastChannel)
  // ===========================================================================
  class NetworkEngine {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.myId = makeId();
      this.isMobile = isMobileDevice();
      this.role = 'IDLE'; // 'IDLE' | 'HOST' | 'CLIENT' | 'SOLO'
      this.roomCode = null;
      this.peer = null;
      this.hostConn = null; // for client
      this.clientConns = new Map(); // playerId -> conn (PeerJS, BC, or WSS)
      this.pendingApprovals = new Map(); // playerId -> { conn, profile }

      // Background room scanner (PeerJS on PC + Live WSS room stream on ALL devices!)
      this.scannerPeer = null;
      this.scannerReady = false;
      this.scannerActive = false;
      this.scannerTimer = null;
      this.scanIndex = 0;
      this.discoveredRooms = new Map();

      // WSS Cloud Relay state (works on 4G/5G Mobile, iOS, Android, restrictive Wi-Fi & PC!)
      this.relay = getSharedRelay();
      this._wssRoomUnsubs = [];
      this._wssScanUnsub = null;
      this._wssAnnounceTimer = null;
      this._wssClientHbTimer = null;
      this._wssHostPruneTimer = null;
      this._wssClients = new Map(); // playerId -> { conn, lastSeen }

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
      if (!this.peerAvailable && typeof WebSocket === 'undefined') {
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
      // Preserve local transport priority if same machine tab
      const transport = prev && prev.transport === 'local' ? 'local' : (info.transport || 'wss');
      this.discoveredRooms.set(info.code, { ...info, transport, ts: Date.now() });
      this._emitRooms();
    }

    _emitRooms() {
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts > 12000) this.discoveredRooms.delete(code);
      }
      if (this.handlers.onRoomsUpdated) {
        const list = Array.from(this.discoveredRooms.values()).sort((a, b) => a.code.localeCompare(b.code));
        this.handlers.onRoomsUpdated(list);
      }
    }

    // =========================================================================
    // LIVE ROOM DISCOVERY (Instant WSS Relay + Local BC + PeerJS Scanner on PC)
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

      this.relay.ensureConnected(3800).then((ok) => {
        if (ok) {
          this.relay.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
          if (this.role === 'IDLE') {
            this._emitStatus('ONLINE', this.isMobile ? 'Réseau mobile connecté' : 'Réseau en ligne connecté');
            this._emitScanProgress(100, 'Salons en direct synchronisés');
          }
        }
      });
    }

    _stopWssRoomDiscovery() {
      if (this._wssScanUnsub) {
        try { this._wssScanUnsub(); } catch {}
        this._wssScanUnsub = null;
      }
    }

    startScanner() {
      if (this.role !== 'IDLE') return;
      this.scannerActive = true;
      this.scanIndex = 0;

      // 1) Local BroadcastChannel ping
      try {
        this.bc && this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId });
      } catch {}

      // 2) Instant Cloud WSS room discovery (works on BOTH Mobile & PC!)
      this._startWssRoomDiscovery();

      // On mobile, skip redundant PeerJS probing to save battery & avoid iOS WebRTC ICE stalls!
      if (this.isMobile || !this.peerAvailable) {
        this._emitScanProgress(100, 'Scan en direct actif');
        return;
      }

      // 3) Desktop PC keeps legacy PeerJS slot scanning as well (backward compatible)
      if (!this.scannerPeer || this.scannerPeer.destroyed) {
        try {
          this.scannerReady = false;
          this.scannerPeer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
          this.scannerPeer.on('open', () => {
            this.scannerReady = true;
            this._emitStatus('ONLINE', 'Réseau P2P connecté');
            if (this.scannerActive && this.role === 'IDLE') {
              this._runScanStep();
            }
          });
          this.scannerPeer.on('error', (err) => {
            if (err && err.type === 'peer-unavailable') return;
            if (err && (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error')) {
              if (!this.relay.connected) this._emitStatus('LOCAL', 'Réseau local actif');
            }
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
        if (conn) {
          try { conn.close(); } catch {}
        }
        if (!found) {
          const existing = this.discoveredRooms.get(code);
          if (existing && existing.transport === 'peer' && Date.now() - existing.ts > 9000) {
            this.discoveredRooms.delete(code);
            this._emitRooms();
          }
        }
        this.scanIndex = (this.scanIndex + 1) % activePool.length;
        if (this.scannerActive && this.role === 'IDLE') {
          const delay = this.scanIndex === 0 ? 1800 : 280;
          this.scannerTimer = setTimeout(() => this._runScanStep(), delay);
        }
      };

      try {
        conn = this.scannerPeer.connect(PEER_PREFIX + code, {
          reliable: true,
          metadata: { probe: true }
        });
        const timeout = setTimeout(() => done(false), 950);
        conn.on('open', () => {
          try { conn.send({ type: 'PROBE_ROOM' }); } catch {}
        });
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
    // CREATE ROOM AS HOST (Works seamlessly on Mobile 4G/5G AND PC!)
    //  - PC: Claims PeerJS P2P slot AND mounts WSS Relay simultaneously (crossplay!)
    //  - Mobile (or PeerJS blocked): Instant WSS Cloud Relay room creation (<0.5s!)
    // =========================================================================
    async createRoom(getRoomInfoFn) {
      this.leaveRoom(false);
      this._destroyScannerPeer();
      this.getRoomInfoFn = getRoomInfoFn;

      this._emitStatus('CONNECTING', this.isMobile ? 'Création du salon mobile en ligne…' : 'Initialisation du salon en ligne…');

      // Ensure WSS Relay is ready so BOTH Mobile & PC can always connect to this host!
      const wssReady = await this.relay.ensureConnected(4200);

      // MOBILE-FIRST FAST PATH: Pick an unoccupied slot on WSS Relay immediately (never blocked by WebRTC/CGNAT!)
      if (this.isMobile || !this.peerAvailable) {
        if (wssReady) {
          const slot = await this._pickFreeWssSlot();
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostWss(slot);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (Mobile + PC)`);
          return { code: slot, transport: 'wss' };
        }
        // True offline fallback
        this.role = 'HOST';
        this.roomCode = 'G001';
        this._startBCAnnounceLoop();
        this._emitStatus('LOCAL', 'Salon local G001 (hors-ligne)');
        return { code: 'G001', transport: 'local' };
      }

      // DESKTOP PC PATH: Claim PeerJS P2P slot (preserving exact PC behavior!) + dual-mount WSS Relay for Mobile crossplay!
      for (const slot of ROOM_SLOTS) {
        const res = await this._tryClaimSlot(slot);
        if (res.ok) {
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostPeer(res.peer);
          if (wssReady) this._bindHostWss(slot);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (P2P + Mobile)`);
          return { code: slot, transport: 'peer' };
        }
        if (res.fatal) {
          // PeerJS cloud blocked/down -> seamlessly host over WSS Relay instead of degrading to local-only!
          if (wssReady) {
            const wSlot = await this._pickFreeWssSlot();
            this.role = 'HOST';
            this.roomCode = wSlot;
            this._bindHostWss(wSlot);
            this._startBCAnnounceLoop();
            this._emitStatus('ONLINE', `Salon ${wSlot} en ligne (Relais Cloud)`);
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
      // Listen briefly for live room heartbeats if we don't have a fresh scan yet
      const seen = new Set();
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts < 10000) seen.add(code);
      }
      const unsub = this.relay.subscribe(`${WSS_NS}/rooms/+`, (_topic, raw) => {
        try {
          const d = JSON.parse(raw);
          if (d && d.code && !d.closed && d.hostId !== this.myId) seen.add(d.code);
        } catch {}
      });
      this.relay.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
      await new Promise((r) => setTimeout(r, 420));
      unsub();

      for (const slot of ROOM_SLOTS) {
        if (!seen.has(slot)) return slot;
      }
      // Extra overflow mobile slots M100..M999 so room creation NEVER fails even when G001-G012 are full!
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

      this._wssAnnounceTimer = setInterval(() => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
        }
      }, 2400);

      // Prune silently vanished mobile clients after 26s without heartbeat
      this._wssHostPruneTimer = setInterval(() => {
        if (this.role !== 'HOST') return;
        const now = Date.now();
        for (const [pid, entry] of this._wssClients.entries()) {
          if (now - entry.lastSeen > 26000) {
            this._disconnectWssClient(pid);
          }
        }
      }, 5000);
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
          if (!val.ok && peer) {
            try { peer.destroy(); } catch {}
          }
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
        try {
          conn.send({ type: 'JOIN_REJECTED', reason: check.reason || 'Salon complet ou fermé.' });
        } catch {}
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
        try {
          pending.conn.send({ type: 'JOIN_REJECTED', reason: 'L\'hôte a décliné la demande.' });
        } catch {}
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
    // JOIN ROOM AS CLIENT (Local BC -> PC PeerJS -> Seamless WSS Relay Fallback!)
    // =========================================================================
    async joinRoom(rawCode, profile) {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) throw new Error('Veuillez saisir un code de salon (ex: G001).');

      this.leaveRoom(false);
      this._destroyScannerPeer();

      // 1) Local same-browser tab discovery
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

      // 2) Mobile clients OR explicitly WSS-hosted rooms (e.g. Mobile Host): connect straight via WSS Relay!
      const preferWss = this.isMobile || !this.peerAvailable || (localDiscovered && !localDiscovered.peerAvailable);
      if (preferWss) {
        return this._joinViaWss(code, profile);
      }

      // 3) PC clients: Try direct PeerJS P2P first (exact desktop behavior), auto-fallback to WSS Relay!
      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);
      try {
        return await this._joinViaPeer(code, profile, 3600);
      } catch (peerErr) {
        // If host explicitly rejected us, do not retry on WSS
        if (peerErr && peerErr.rejected) throw peerErr;
        // Otherwise host may be on Mobile (WSS-only) or behind CGNAT -> switch seamlessly to WSS Relay!
        this._emitStatus('CONNECTING', `Connexion relais au salon ${code}…`);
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
      const ok = await this.relay.ensureConnected(4500);
      if (!ok) {
        throw new Error('Connexion au relais réseau impossible. Vérifiez votre connexion Internet.');
      }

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
        }, 7200);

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
              this._emitStatus('ONLINE', `Connecté au salon ${code} (Relais)`);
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
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, obj);
          },
          close: () => {
            try { this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_LEAVE', playerId: this.myId }); } catch {}
          }
        };

        // Heartbeat every 4.5s so mobile clients stay alive on the host
        this._wssClientHbTimer = setInterval(() => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_HB', playerId: this.myId });
          }
        }, 4500);

        const sendJoinReq = () => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, {
              type: 'JOIN_REQ',
              playerId: this.myId,
              profile
            });
          }
        };

        // Give broker 140ms to finish SUBACK before sending JOIN_REQ, with 1 retry at 1.6s
        setTimeout(sendJoinReq, 140);
        retryTimer = setTimeout(() => {
          if (!settled) sendJoinReq();
        }, 1600);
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
        this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_MSG', payload });
      }
    }

    sendToClient(playerId, payload) {
      if (this.role !== 'HOST') return;
      const conn = this.clientConns.get(playerId);
      if (conn) {
        try {
          conn.send({ type: 'HOST_MSG', payload });
        } catch {}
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
          try {
            this.bc.postMessage({ type: 'BC_ROOM_CLOSED', senderId: this.myId, code: this.roomCode });
          } catch {}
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
    WssRelayClient,
    getSharedRelay,
    isMobileDevice,
    NetworkEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
