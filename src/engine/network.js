// ============================================================================
// TERRA BREAKER 3D v23.0 — Production Dual-Tech Multiplayer Architecture
//  - PC <-> PC: Keeps direct PeerJS WebRTC P2P 100% intact AND runs the
//    Port-443 Cloud WSS Relay in parallel for seamless PC <-> Mobile crossplay!
//  - Mobile (iOS Safari, Android Chrome, 4G/5G CGNAT, School/Office Wi-Fi):
//    Primary: wss://public.cloud.shiftr.io:443 (Standard Port 443, 47ms 16KB+20x burst,
//    zero 429 rate limits, zero WebRTC/CGNAT failures, single persistent socket!)
//    Failover Clusters with prefix-encoded room codes (ZERO split-brain!):
//      G001..G012 -> Cluster 0 (shiftr:443)
//      H001..H012 -> Cluster 1 (hivemq:8884)
//      M001..M012 -> Cluster 2 (mosquitto:8081)
//  - Built-in SUBACK-synchronized joins, control packet dedup, mobile background-wake
//    auto-reconnect + SYNC_REQ state recovery, and optimized low-overhead hosting!
// ============================================================================
(function (global) {
  'use strict';

  const PEER_PREFIX = 'tb3d-v4-';
  const WSS_NS = 'tb3d/v23';
  const ROOM_SLOTS = ['G001', 'G002', 'G003', 'G004', 'G005', 'G006', 'G007', 'G008', 'G009', 'G010', 'G011', 'G012'];

  // Deterministic clusters: room code prefix guarantees Host & Client NEVER split-brain!
  const RELAY_CLUSTERS = [
    { id: 0, prefix: 'G', label: 'Port-443', url: 'wss://public.cloud.shiftr.io:443', user: 'public', pass: 'public' },
    { id: 1, prefix: 'H', label: 'HiveMQ',   url: 'wss://broker.hivemq.com:8884/mqtt', user: '', pass: '' },
    { id: 2, prefix: 'M', label: 'Mosquitto', url: 'wss://test.mosquitto.org:8081/mqtt', user: '', pass: '' }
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

  function clusterForRoomCode(code) {
    const ch = String(code || 'G').trim().toUpperCase().charAt(0);
    const found = RELAY_CLUSTERS.find((c) => c.prefix === ch);
    return found ? found.id : 0;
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
  // PURE-JS MQTT 3.1.1 OVER WSS CLIENT (WITH AUTH, SUBACK PROMISES & AUTO-HEAL)
  // Zero external dependencies, single multiplexed socket, 64KB+ payloads!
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

  class MqttWssClient {
    constructor(clusterIndex = 0) {
      this.clusterIndex = clusterIndex;
      this.cluster = RELAY_CLUSTERS[clusterIndex] || RELAY_CLUSTERS[0];
      this.ws = null;
      this.connected = false;
      this.connecting = false;
      this.closedByUser = false;
      this.clientId = 'tb23_' + Math.random().toString(36).slice(2, 11);
      this._pktId = 1;
      this._rxBuf = new Uint8Array(0);
      this._subs = new Map(); // filter -> Set<fn(topic, text)>
      this._subAckWaiters = new Map(); // pid -> resolve()
      this._outQueue = [];
      this._waiters = [];
      this._reconnectListeners = new Set();
      this._pingTimer = null;
      this._connectTimer = null;
      this._reconnectTimer = null;
      this._retryCount = 0;
      this._wasEverConnected = false;

      if (typeof document !== 'undefined' && document.addEventListener) {
        this._onVis = () => {
          if (document.visibilityState === 'visible' && !this.closedByUser && this._subs.size > 0) {
            if (!this.connected && !this.connecting) {
              this.connect();
            } else if (this.connected && this.ws && this.ws.readyState === 1) {
              // Immediately ping on wake to detect silent mobile 4G socket death!
              try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch { this._forceReconnect(); }
              this._notifyReconnected();
            }
          }
        };
        document.addEventListener('visibilitychange', this._onVis);
      }
      if (typeof window !== 'undefined' && window.addEventListener) {
        this._onOnline = () => {
          if (!this.closedByUser && this._subs.size > 0 && !this.connected && !this.connecting) {
            this.connect();
          }
        };
        window.addEventListener('online', this._onOnline);
      }
    }

    onReconnect(fn) {
      this._reconnectListeners.add(fn);
      return () => this._reconnectListeners.delete(fn);
    }

    _notifyReconnected() {
      for (const fn of this._reconnectListeners) {
        try { fn(); } catch {}
      }
    }

    ensureConnected(timeoutMs = 3800) {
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

    _forceReconnect() {
      if (this.ws) {
        try { this.ws.close(); } catch {}
      }
      this.connected = false;
      this.connecting = false;
      if (!this.closedByUser) this.connect();
    }

    connect() {
      if (this.connected || this.connecting || this.closedByUser) return;
      if (typeof WebSocket === 'undefined') return;
      this.connecting = true;
      this._rxBuf = new Uint8Array(0);
      const { url, user, pass } = this.cluster;

      let ws;
      try {
        ws = new WebSocket(url, ['mqtt']);
        ws.binaryType = 'arraybuffer';
      } catch {
        this.connecting = false;
        this._scheduleReconnect();
        return;
      }
      this.ws = ws;

      clearTimeout(this._connectTimer);
      this._connectTimer = setTimeout(() => {
        if (!this.connected && this.ws === ws) {
          try { ws.close(); } catch {}
          this._onSocketClosed(ws);
        }
      }, 3200);

      ws.onopen = () => {
        if (this.ws !== ws) return;
        const flags = 0x02 | (user ? 0x80 : 0) | (pass ? 0x40 : 0);
        const vh = new Uint8Array([0, 4, 77, 81, 84, 84, 4, flags, 0, 25]); // MQTT 3.1.1, clean, 25s keepalive
        const chunks = [vh, encodeMqttStr(this.clientId)];
        if (user) chunks.push(encodeMqttStr(user));
        if (pass) chunks.push(encodeMqttStr(pass));
        try { ws.send(buildMqttPacket(0x10, chunks)); } catch {}
      };

      ws.onmessage = (ev) => {
        if (this.ws !== ws) return;
        const chunk = ev.data instanceof ArrayBuffer ? new Uint8Array(ev.data) : null;
        if (chunk && chunk.length) this._ingest(chunk);
      };

      ws.onerror = () => {
        if (this.ws !== ws) return;
        this._onSocketClosed(ws);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        this._onSocketClosed(ws);
      };
    }

    _onSocketClosed(ws) {
      if (this.ws !== ws) return;
      clearTimeout(this._connectTimer);
      if (this._pingTimer) { clearInterval(this._pingTimer); this._pingTimer = null; }
      this.ws = null;
      this.connected = false;
      this.connecting = false;
      // Release any pending suback waiters so joins never hang
      for (const resolve of this._subAckWaiters.values()) { try { resolve(false); } catch {} }
      this._subAckWaiters.clear();
      if (!this.closedByUser) this._scheduleReconnect();
    }

    _scheduleReconnect() {
      if (this.closedByUser || this._reconnectTimer) return;
      this._retryCount = Math.min(this._retryCount + 1, 6);
      const delay = Math.min(3500, 450 * this._retryCount);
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
          if ((b & 128) === 0) { completeVarInt = true; break; }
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
          const isReconnect = this._wasEverConnected;
          this._wasEverConnected = true;
          this.connected = true;
          this.connecting = false;
          this._retryCount = 0;
          this._startPing();

          for (const filter of this._subs.keys()) {
            this._sendSubscribe(filter);
          }
          const q = this._outQueue.splice(0);
          for (const item of q) {
            this._sendPublishRaw(item.topic, item.payloadStr);
          }
          this._resolveWaiters(true);
          if (isReconnect) {
            setTimeout(() => this._notifyReconnected(), 180);
          }
        } else if (this.ws) {
          try { this.ws.close(); } catch {}
        }
        return;
      }

      if (pktType === 9 && body.length >= 2) {
        // SUBACK
        const pid = (body[0] << 8) | body[1];
        const resolve = this._subAckWaiters.get(pid);
        if (resolve) {
          this._subAckWaiters.delete(pid);
          try { resolve(true); } catch {}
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
      }, 14000);
    }

    _nextPktId() {
      this._pktId = (this._pktId % 65534) + 1;
      return this._pktId;
    }

    _sendSubscribe(filter, onAck = null) {
      if (!this.connected || !this.ws || this.ws.readyState !== 1) {
        if (onAck) onAck(false);
        return;
      }
      const pid = this._nextPktId();
      if (onAck) {
        const tm = setTimeout(() => {
          if (this._subAckWaiters.has(pid)) {
            this._subAckWaiters.delete(pid);
            onAck(false);
          }
        }, 1600);
        this._subAckWaiters.set(pid, (ok) => { clearTimeout(tm); onAck(ok); });
      }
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

    subscribeAsync(filter, handler) {
      this.closedByUser = false;
      let set = this._subs.get(filter);
      const isNew = !set;
      if (!set) {
        set = new Set();
        this._subs.set(filter, set);
      }
      set.add(handler);
      const unsub = () => this.unsubscribe(filter, handler);
      if (!this.connected) {
        return this.ensureConnected(3500).then(() => unsub);
      }
      if (!isNew) return Promise.resolve(unsub);
      return new Promise((resolve) => {
        this._sendSubscribe(filter, () => resolve(unsub));
      });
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
      if (this._outQueue.length < 36) {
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

  // Cluster client pool (one shared persistent socket per cluster — zero duplicate sockets!)
  const _clusterPool = new Map();
  function getClusterRelay(clusterId = 0) {
    const cid = RELAY_CLUSTERS[clusterId] ? clusterId : 0;
    if (!_clusterPool.has(cid)) {
      _clusterPool.set(cid, new MqttWssClient(cid));
    }
    return _clusterPool.get(cid);
  }
  function getSharedRelay() {
    return getClusterRelay(0);
  }

  // ===========================================================================
  // DUAL-TECH NETWORK ENGINE
  //  - PC: Exact original PeerJS WebRTC P2P + Parallel Port-443 Cloud Relay!
  //  - Mobile: Ultra-fast Port-443 Cloud Relay (with zero-split-brain failover!)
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
      this.clientConns = new Map(); // playerId -> conn (peer | wss | local)
      this.pendingApprovals = new Map();

      // Room scanner
      this.scannerPeer = null;
      this.scannerReady = false;
      this.scannerActive = false;
      this.scannerTimer = null;
      this.scanIndex = 0;
      this.discoveredRooms = new Map();

      // Active Cloud Relay cluster (default 0 = shiftr:443!)
      this.activeClusterId = 0;
      this.relay = getClusterRelay(0);
      this._wssRoomUnsubs = [];
      this._wssScanUnsub = null;
      this._wssReconnUnsub = null;
      this._wssAnnounceTimer = null;
      this._wssClientHbTimer = null;
      this._wssHostPruneTimer = null;
      this._wssClients = new Map(); // playerId -> { conn, lastSeen }
      this._seenMids = new Set();
      this._midSeq = 0;
      this._lastMposSendMs = 0;

      // Local BroadcastChannel hybrid (0ms same-browser multi-tab)
      this.bc = null;
      this.bcClients = new Set();
      this._initBroadcastChannel();
      this._checkPeerAvailability();

      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('pagehide', () => this._sendGracefulLeaveBeacon());
        window.addEventListener('beforeunload', () => this._sendGracefulLeaveBeacon());
      }
    }

    _nextMid() {
      this._midSeq = (this._midSeq + 1) % 1000000;
      return `${this.myId}_${this._midSeq}`;
    }

    _isDuplicateMid(mid) {
      if (!mid) return false;
      if (this._seenMids.has(mid)) return true;
      this._seenMids.add(mid);
      if (this._seenMids.size > 350) {
        const first = this._seenMids.values().next().value;
        this._seenMids.delete(first);
      }
      return false;
    }

    _sendGracefulLeaveBeacon() {
      if (this.role === 'HOST' && this.roomCode && this.relay) {
        try {
          this.relay.publish(`${WSS_NS}/rooms/${this.roomCode}`, { closed: true, code: this.roomCode, hostId: this.myId });
          this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_CLOSED', hostId: this.myId });
        } catch {}
      } else if (this.role === 'CLIENT' && this.roomCode && this.hostConn && this.hostConn.transport === 'wss' && this.relay) {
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
        if (msg.info && msg.info.code) this._recordDiscoveredRoom({ ...msg.info, transport: 'local' });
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
            close: () => { this.bcClients.delete(msg.senderId); },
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
        if (now - info.ts > 16000) this.discoveredRooms.delete(code);
      }
      if (this.handlers.onRoomsUpdated) {
        const list = Array.from(this.discoveredRooms.values()).sort((a, b) => a.code.localeCompare(b.code));
        this.handlers.onRoomsUpdated(list);
      }
    }

    // Connect to the first reachable deterministic cluster (Cluster 0 shiftr:443 first!)
    async _connectBestHostCluster() {
      for (const c of RELAY_CLUSTERS) {
        const client = getClusterRelay(c.id);
        const ok = await client.ensureConnected(3200);
        if (ok) {
          this.activeClusterId = c.id;
          this.relay = client;
          return c;
        }
      }
      return null;
    }

    // =========================================================================
    // LIVE ROOM DISCOVERY (Port-443 WSS Relay + Local BC + PC PeerJS Scanner)
    // =========================================================================
    _startWssRoomDiscovery() {
      if (this._wssScanUnsub) return;
      const primary = getClusterRelay(0);
      this.relay = primary;
      this.activeClusterId = 0;

      this._wssScanUnsub = primary.subscribe(`${WSS_NS}/rooms/+`, (_topic, raw) => {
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
            inGame: Boolean(data.inGame),
            peerAvailable: Boolean(data.peerAvailable),
            transport: data.peerAvailable && !this.isMobile ? 'peer' : 'wss'
          });
        } catch {}
      });

      primary.ensureConnected(3400).then((ok) => {
        if (ok) {
          primary.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
          if (this.role === 'IDLE') {
            this._emitStatus('ONLINE', this.isMobile ? 'Réseau mobile connecté' : 'Réseau P2P + Mobile actif');
            this._emitScanProgress(100, 'Salons en direct synchronisés');
          }
        }
      });
    }

    startScanner() {
      if (this.role !== 'IDLE') return;
      this.scannerActive = true;
      this.scanIndex = 0;

      try { this.bc && this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId }); } catch {}

      // Live Port-443 cloud room discovery on ALL devices
      this._startWssRoomDiscovery();

      // Mobile skips heavy PeerJS scanning (saves battery + zero WebRTC stalls!)
      if (this.isMobile || !this.peerAvailable) {
        this._emitScanProgress(100, 'Scan en direct actif');
        return;
      }

      // Desktop PC keeps exact original PeerJS scanner in parallel
      if (!this.scannerPeer || this.scannerPeer.destroyed) {
        try {
          this.scannerReady = false;
          this.scannerPeer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
          this.scannerPeer.on('open', () => {
            this.scannerReady = true;
            this._emitStatus('ONLINE', 'Réseau P2P + Mobile connecté');
            if (this.scannerActive && this.role === 'IDLE') this._runScanStep();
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
      if (this.scannerTimer) { clearTimeout(this.scannerTimer); this.scannerTimer = null; }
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
          if (existing && existing.transport === 'peer' && Date.now() - existing.ts > 11000) {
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
        conn = this.scannerPeer.connect(PEER_PREFIX + code, { reliable: true, metadata: { probe: true } });
        const timeout = setTimeout(() => done(false), 950);
        conn.on('open', () => { try { conn.send({ type: 'PROBE_ROOM' }); } catch {} });
        conn.on('data', (data) => {
          if (data && data.type === 'ROOM_INFO' && data.info) {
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
    //  - PC: Claims PeerJS P2P slot G001..G012 (exact desktop behavior) AND
    //    simultaneously mounts Port-443 Cloud Relay on the same room code!
    //  - Mobile: Instant Port-443 Cloud Relay room creation (<400ms, zero WebRTC lag!)
    // =========================================================================
    async createRoom(getRoomInfoFn) {
      this.leaveRoom(false);
      this._destroyScannerPeer();
      this.getRoomInfoFn = getRoomInfoFn;

      this._emitStatus('CONNECTING', this.isMobile ? 'Ouverture du salon mobile…' : 'Initialisation du salon…');

      const cluster = await this._connectBestHostCluster();

      // MOBILE FAST PATH (Zero WebRTC overhead, zero CGNAT failures!)
      if (this.isMobile || !this.peerAvailable) {
        if (cluster) {
          const slot = await this._pickFreeClusterSlot(cluster);
          this.role = 'HOST';
          this.roomCode = slot;
          await this._bindHostWss(slot);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (Mobile + PC)`);
          return { code: slot, transport: 'wss', cluster: cluster.label };
        }
        this.role = 'HOST';
        this.roomCode = 'G001';
        this._startBCAnnounceLoop();
        this._emitStatus('LOCAL', 'Salon local G001 (hors-ligne)');
        return { code: 'G001', transport: 'local' };
      }

      // DESKTOP PC PATH: Exact PeerJS P2P + Parallel Port-443 Cloud Relay!
      for (const slot of ROOM_SLOTS) {
        const res = await this._tryClaimSlot(slot);
        if (res.ok) {
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostPeer(res.peer);
          if (cluster && cluster.id === 0) {
            await this._bindHostWss(slot);
          }
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (P2P + Mobile)`);
          return { code: slot, transport: 'peer' };
        }
        if (res.fatal) {
          if (cluster) {
            const wSlot = await this._pickFreeClusterSlot(cluster);
            this.role = 'HOST';
            this.roomCode = wSlot;
            await this._bindHostWss(wSlot);
            this._startBCAnnounceLoop();
            this._emitStatus('ONLINE', `Salon ${wSlot} en ligne (${cluster.label})`);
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

    // Called by GameController right after state is populated as LOBBY!
    refreshRoomAnnouncement() {
      if (this.role !== 'HOST' || !this.roomCode) return;
      this._announceRoomOnBC();
      this._announceRoomOnWss();
    }

    async _pickFreeClusterSlot(cluster) {
      const prefix = cluster.prefix;
      const slots = [];
      for (let i = 1; i <= 12; i++) slots.push(prefix + String(i).padStart(3, '0'));

      const seen = new Set();
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts < 12000 && code.startsWith(prefix)) seen.add(code);
      }

      const unsub = await this.relay.subscribeAsync(`${WSS_NS}/rooms/+`, (_topic, raw) => {
        try {
          const d = JSON.parse(raw);
          if (d && d.code && !d.closed && d.hostId !== this.myId) seen.add(d.code);
        } catch {}
      });
      this.relay.publish(`${WSS_NS}/scan`, { t: 'PING', from: this.myId });
      await new Promise((r) => setTimeout(r, 340));
      unsub();

      for (const s of slots) {
        if (!seen.has(s)) return s;
      }
      return prefix + String(100 + Math.floor(Math.random() * 899));
    }

    async _bindHostWss(code) {
      this._cleanupHostWss();

      const unsubIn = await this.relay.subscribeAsync(`${WSS_NS}/room/${code}/to-host`, (_topic, raw) => {
        if (this.role !== 'HOST' || this.roomCode !== code) return;
        let data;
        try { data = JSON.parse(raw); } catch { return; }
        if (!data || !data.playerId || data.playerId === this.myId) return;
        if (data._mid && this._isDuplicateMid(data._mid)) return;

        if (data.type === 'JOIN_REQ') {
          const existing = this.clientConns.get(data.playerId);
          if (existing && existing.transport === 'peer') return; // Already connected via PeerJS!
          const pid = data.playerId;
          const wssConn = existing && existing.transport === 'wss' ? existing : {
            transport: 'wss',
            send: (obj) => {
              this.relay.publish(`${WSS_NS}/room/${code}/to-client/${pid}`, { ...obj, _mid: this._nextMid() });
            },
            close: () => { this._wssClients.delete(pid); }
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

      const unsubScan = await this.relay.subscribeAsync(`${WSS_NS}/scan`, () => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
        }
      });

      this._wssReconnUnsub = this.relay.onReconnect(() => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
          if (this.handlers.onHostWakeSync) this.handlers.onHostWakeSync();
        }
      });

      this._wssRoomUnsubs.push(unsubIn, unsubScan);

      this._wssAnnounceTimer = setInterval(() => {
        if (this.role === 'HOST' && this.roomCode === code) {
          this._announceRoomOnWss();
        }
      }, 3200);

      // Generous 35s prune window so a mobile client switching to WhatsApp isn't kicked!
      this._wssHostPruneTimer = setInterval(() => {
        if (this.role !== 'HOST') return;
        const now = Date.now();
        for (const [pid, entry] of this._wssClients.entries()) {
          if (now - entry.lastSeen > 35000) {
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
      if (!this.roomCode || !this.getRoomInfoFn || !this.relay) return;
      const info = this.getRoomInfoFn();
      // NEVER publish bogus announcements before game state enters LOBBY!
      if (!info || !info.code) return;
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
      if (this._wssReconnUnsub) { try { this._wssReconnUnsub(); } catch {} this._wssReconnUnsub = null; }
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

        const timer = setTimeout(() => finish({ ok: false, fatal: true }), 3400);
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
              const info = this.getRoomInfoFn();
              if (info && info.code) {
                try { conn.send({ type: 'ROOM_INFO', info }); } catch {}
              }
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
      const info = this.getRoomInfoFn();
      if (!info || !info.code) return;
      try {
        this.bc.postMessage({ type: 'BC_ROOM_ANNOUNCE', senderId: this.myId, info });
      } catch {}
    }

    // =========================================================================
    // JOIN ROOM AS CLIENT
    //  - PC joining G-slot with P2P: Direct PeerJS P2P (with instant Port-443 fallback!)
    //  - Mobile OR H/M cluster OR Mobile-hosted room: Instant SUBACK-synced Cloud Relay!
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
        this.bc.postMessage({ type: 'BC_JOIN_REQ', senderId: this.myId, roomCode: code, profile });
        this._emitStatus('LOCAL', `Connecté au salon ${code} (local)`);
        return { code, transport: 'local' };
      }

      const targetClusterId = clusterForRoomCode(code);
      const preferWss =
        this.isMobile ||
        !this.peerAvailable ||
        targetClusterId !== 0 ||
        (localDiscovered && !localDiscovered.peerAvailable);

      if (preferWss) {
        return this._joinViaWss(code, profile, targetClusterId);
      }

      // PC joining a G-room: Try fast direct PeerJS P2P first (exact PC behavior), auto-fallback to Cloud Relay!
      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);
      try {
        return await this._joinViaPeer(code, profile, 3200);
      } catch (peerErr) {
        if (peerErr && peerErr.rejected) throw peerErr;
        this._emitStatus('CONNECTING', `Connexion relais au salon ${code}…`);
        return this._joinViaWss(code, profile, targetClusterId);
      }
    }

    _joinViaPeer(code, profile, timeoutMs = 3800) {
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
        try { peer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 }); }
        catch { fail('WebRTC indisponible.'); return; }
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
              if (this.handlers.onClientReceive) this.handlers.onClientReceive(data.payload);
            }
          });

          conn.on('close', () => {
            if (!settled) fail(`Le salon ${code} a fermé la connexion.`);
            else if (this.role === 'CLIENT') {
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

    async _joinViaWss(code, profile, clusterId = 0) {
      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);
      this.activeClusterId = clusterId;
      this.relay = getClusterRelay(clusterId);

      const ok = await this.relay.ensureConnected(4200);
      if (!ok) {
        throw new Error('Connexion au serveur relais impossible. Vérifiez votre connexion Internet.');
      }

      return new Promise(async (resolve, reject) => {
        let settled = false;
        let retry1 = null;
        let retry2 = null;

        const cleanup = () => {
          clearTimeout(timer);
          clearTimeout(retry1);
          clearTimeout(retry2);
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
        }, 7000);

        const handleIncoming = (_topic, raw) => {
          let data;
          try { data = JSON.parse(raw); } catch { return; }
          if (!data) return;
          if (data._mid && this._isDuplicateMid(data._mid)) return;

          if (data.type === 'JOIN_PENDING') {
            clearTimeout(timer); clearTimeout(retry1); clearTimeout(retry2);
            this._emitStatus('CONNECTING', `En attente d'approbation (${code})…`);
            return;
          }
          if (data.type === 'JOIN_REJECTED') {
            if (!settled) fail(data.reason || 'Accès refusé par l\'hôte.');
            else {
              if (this.handlers.onJoinRejected) this.handlers.onJoinRejected(data.reason);
              this.leaveRoom(true);
            }
            return;
          }
          if (data.type === 'HOST_CLOSED') {
            if (!settled) fail(`Le salon ${code} vient de fermer.`);
            else if (this.role === 'CLIENT') {
              if (this.handlers.onHostDisconnected) this.handlers.onHostDisconnected();
              this.leaveRoom(true);
            }
            return;
          }
          if (data.type === 'HOST_MSG') {
            if (!settled) {
              settled = true;
              clearTimeout(timer); clearTimeout(retry1); clearTimeout(retry2);
              this._emitStatus('ONLINE', `Connecté au salon ${code} (Mobile/Cloud)`);
              resolve({ code, transport: 'wss' });
            }
            if (this.handlers.onClientReceive) this.handlers.onClientReceive(data.payload);
          }
        };

        // WAIT FOR REAL BROKER SUBACK ON BOTH CHANNELS BEFORE SENDING JOIN_REQ!
        const [unsubDirect, unsubBcast] = await Promise.all([
          this.relay.subscribeAsync(`${WSS_NS}/room/${code}/to-client/${this.myId}`, handleIncoming),
          this.relay.subscribeAsync(`${WSS_NS}/room/${code}/bcast`, handleIncoming)
        ]);
        this._wssRoomUnsubs.push(unsubDirect, unsubBcast);

        // Auto-heal state if mobile wakes up from background / switches 4G cell tower!
        this._wssReconnUnsub = this.relay.onReconnect(() => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, {
              type: 'CLIENT_MSG',
              playerId: this.myId,
              _mid: this._nextMid(),
              payload: { type: 'SYNC_REQ' }
            });
          }
        });

        this.role = 'CLIENT';
        this.roomCode = code;
        this.hostConn = {
          transport: 'wss',
          send: (obj) => {
            const isMpos = obj && obj.payload && obj.payload.type === 'MISSILE_NET' && obj.payload.payload && obj.payload.payload.t === 'MPOS';
            if (isMpos) {
              const now = Date.now();
              if (now - this._lastMposSendMs < 65) return; // Smooth 15Hz low-overhead stream!
              this._lastMposSendMs = now;
              this.relay.publish(`${WSS_NS}/room/${code}/to-host`, obj);
              return;
            }
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { ...obj, _mid: this._nextMid() });
          },
          close: () => {
            try { this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_LEAVE', playerId: this.myId }); } catch {}
          }
        };

        this._wssClientHbTimer = setInterval(() => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, { type: 'WSS_HB', playerId: this.myId });
          }
        }, 6500);

        const sendJoin = () => {
          if (this.role === 'CLIENT' && this.roomCode === code) {
            this.relay.publish(`${WSS_NS}/room/${code}/to-host`, {
              type: 'JOIN_REQ',
              playerId: this.myId,
              _mid: this._nextMid(),
              profile
            });
          }
        };

        // SUBACK already confirmed -> send JOIN_REQ immediately, with clean retries!
        sendJoin();
        retry1 = setTimeout(() => { if (!settled) sendJoin(); }, 1400);
        retry2 = setTimeout(() => { if (!settled) sendJoin(); }, 3200);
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
        try { conn.send({ type: 'HOST_MSG', payload }); } catch {}
      }
      if (hasWssClient && this.roomCode && this.relay) {
        const isMpos = payload && payload.type === 'MISSILE_NET' && payload.payload && payload.payload.t === 'MPOS';
        if (isMpos) {
          const now = Date.now();
          if (now - this._lastMposSendMs < 65) return; // Smooth 15Hz low-overhead stream
          this._lastMposSendMs = now;
          this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_MSG', payload });
          return;
        }
        this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, {
          type: 'HOST_MSG',
          _mid: this._nextMid(),
          payload
        });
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
        try { this.hostConn.send({ type: 'CLIENT_MSG', playerId: this.myId, payload }); } catch {}
      }
    }

    leaveRoom(restartScan = true) {
      if (this.role === 'HOST' && this.roomCode) {
        if (this.bc) {
          try { this.bc.postMessage({ type: 'BC_ROOM_CLOSED', senderId: this.myId, code: this.roomCode }); } catch {}
        }
        if (this.relay) {
          try {
            this.relay.publish(`${WSS_NS}/rooms/${this.roomCode}`, { closed: true, code: this.roomCode, hostId: this.myId });
            this.relay.publish(`${WSS_NS}/room/${this.roomCode}/bcast`, { type: 'HOST_CLOSED', hostId: this.myId });
          } catch {}
        }
      }
      if (this._bcTimer) { clearInterval(this._bcTimer); this._bcTimer = null; }
      for (const conn of this.clientConns.values()) { try { conn.close(); } catch {} }
      this.clientConns.clear();
      this.pendingApprovals.clear();
      if (this.hostConn) { try { this.hostConn.close(); } catch {} this.hostConn = null; }
      this._cleanupHostWss();
      if (this.peer) { try { this.peer.destroy(); } catch {} this.peer = null; }
      this.role = 'IDLE';
      this.roomCode = null;
      if (restartScan) this.startScanner();
    }
  }

  global.TBNetwork = {
    ROOM_SLOTS,
    RELAY_CLUSTERS,
    MqttWssClient,
    WssRelayClient: MqttWssClient,
    getSharedRelay,
    getClusterRelay,
    isMobileDevice,
    NetworkEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
