// ============================================================================
// TERRA BREAKER 3D — Hybrid P2P Multiplayer Engine (PeerJS WebRTC + Local BC)
// Zero-config cross-PC networking, single-peer rate-limit-free auto scanner,
// host-authoritative synchronized rounds, anti-cheat lock phase & instant rematch.
// ============================================================================
(function (global) {
  'use strict';

  const PEER_PREFIX = 'tb3d-v4-';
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

  class NetworkEngine {
    constructor(handlers = {}) {
      this.handlers = handlers;
      this.myId = makeId();
      this.role = 'IDLE'; // 'IDLE' | 'HOST' | 'CLIENT' | 'SOLO'
      this.roomCode = null;
      this.peer = null;
      this.hostConn = null; // for client
      this.clientConns = new Map(); // playerId -> DataConnection (for host)
      this.pendingApprovals = new Map(); // playerId -> { conn, profile }

      // Background room scanner (single persistent Peer instance!)
      this.scannerPeer = null;
      this.scannerReady = false;
      this.scannerActive = false;
      this.scannerTimer = null;
      this.scanIndex = 0;
      this.discoveredRooms = new Map(); // code -> { code, hostName, playersCount, maxPlayers, mode, targetScore, status, ts, transport }

      // Local BroadcastChannel hybrid (instant local multi-tab discovery & fallback)
      this.bc = null;
      this.bcClients = new Set(); // virtual local tab IDs connected to host
      this._initBroadcastChannel();
      this._checkPeerAvailability();
    }

    _checkPeerAvailability() {
      this.peerAvailable = typeof global.Peer === 'function';
      if (!this.peerAvailable) {
        this._emitStatus('LOCAL', 'Mode local actif (PeerJS hors-ligne)');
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

      // Room discovery broadcasts over local BC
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

      // Direct local tab transport messages
      if (msg.targetId && msg.targetId !== this.myId) return;
      if (this.role === 'HOST' && msg.roomCode === this.roomCode) {
        if (msg.type === 'BC_JOIN_REQ') {
          this.bcClients.add(msg.senderId);
          this._onHostIncomingJoin(msg.senderId, msg.profile, {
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
      this.discoveredRooms.set(info.code, { ...info, ts: Date.now() });
      this._emitRooms();
    }

    _emitRooms() {
      const now = Date.now();
      for (const [code, info] of this.discoveredRooms.entries()) {
        if (now - info.ts > 14000) this.discoveredRooms.delete(code);
      }
      if (this.handlers.onRoomsUpdated) {
        const list = Array.from(this.discoveredRooms.values()).sort((a, b) => a.code.localeCompare(b.code));
        this.handlers.onRoomsUpdated(list);
      }
    }

    // =========================================================================
    // AUTOMATIC BACKGROUND ROOM SCANNER (Single persistent Peer — zero spam!)
    // =========================================================================
    startScanner() {
      if (this.role !== 'IDLE') return;
      this.scannerActive = true;
      this.scanIndex = 0;

      // Ping local BroadcastChannel immediately
      try {
        this.bc && this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId });
      } catch {}

      if (!this.peerAvailable) {
        this._emitScanProgress(100, 'Scan local actif');
        return;
      }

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
            // Silently ignore peer-unavailable during scanning (normal when slot is empty!)
            if (err && err.type === 'peer-unavailable') return;
            if (err && (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error')) {
              this._emitStatus('LOCAL', 'Réseau local actif');
            }
          });
        } catch {
          this.scannerReady = false;
          this._emitStatus('LOCAL', 'Mode local sécurisé');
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

      // Also broadcast local BC ping at start of each cycle
      if (this.scanIndex === 0 && this.bc) {
        try { this.bc.postMessage({ type: 'BC_SCAN_PING', senderId: this.myId }); } catch {}
      }

      // Prioritize first 8 slots most heavily (G001 is always tried first on host creation!)
      const activePool = ROOM_SLOTS.slice(0, 8);
      const code = activePool[this.scanIndex % activePool.length];
      const pct = Math.round(((this.scanIndex % activePool.length) + 1) / activePool.length * 100);
      this._emitScanProgress(pct, `Recherche de salons actifs…`);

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
          // Slight pause at end of full sweep, brisk pacing through slots
          const delay = this.scanIndex === 0 ? 1400 : 240;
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
            this._recordDiscoveredRoom({ ...data.info, code, transport: 'peer' });
            done(true);
          }
        });
        conn.on('error', () => {
          clearTimeout(timeout);
          done(false);
        });
        conn.on('close', () => {
          clearTimeout(timeout);
          done(false);
        });
      } catch {
        done(false);
      }
    }

    // =========================================================================
    // SOLO MODE (Instant 1-Player Arena — Zero Network Wait!)
    // =========================================================================
    startSolo() {
      this.stopScanner();
      this.role = 'SOLO';
      this.roomCode = 'SOLO';
      this._emitStatus('ONLINE', 'Mode Solo Arena');
      return 'SOLO';
    }

    // =========================================================================
    // CREATE ROOM AS HOST (Fast sequential G001 -> G012, never freezes!)
    // =========================================================================
    async createRoom(getRoomInfoFn) {
      this.leaveRoom(false);
      this._destroyScannerPeer();
      this.getRoomInfoFn = getRoomInfoFn;

      if (!this.peerAvailable) {
        // Offline / local-tab-only fallback
        this.role = 'HOST';
        this.roomCode = 'G001';
        this._startBCAnnounceLoop();
        this._emitStatus('LOCAL', 'Salon local G001 actif');
        return { code: 'G001', transport: 'local' };
      }

      this._emitStatus('CONNECTING', 'Initialisation du salon P2P…');

      for (const slot of ROOM_SLOTS) {
        const res = await this._tryClaimSlot(slot);
        if (res.ok) {
          this.role = 'HOST';
          this.roomCode = slot;
          this._bindHostPeer(res.peer);
          this._startBCAnnounceLoop();
          this._emitStatus('ONLINE', `Salon ${slot} en ligne (P2P)`);
          return { code: slot, transport: 'peer' };
        }
        if (res.fatal) {
          // WebSocket/broker blocked -> fallback cleanly to local BC room!
          this.role = 'HOST';
          this.roomCode = 'G001';
          this._startBCAnnounceLoop();
          this._emitStatus('LOCAL', 'Salon local G001 (multi-onglets)');
          return { code: 'G001', transport: 'local' };
        }
      }

      throw new Error('Tous les salons G001–G012 sont actuellement occupés. Réessayez !');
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

        const timer = setTimeout(() => finish({ ok: false, fatal: true }), 4200);

        try {
          peer = new global.Peer(PEER_PREFIX + slot, { config: ICE_CONFIG, debug: 0 });
        } catch {
          finish({ ok: false, fatal: true });
          return;
        }

        peer.on('open', () => {
          finish({ ok: true, peer });
        });

        peer.on('error', (err) => {
          if (err && err.type === 'unavailable-id') {
            finish({ ok: false, fatal: false });
          } else {
            finish({ ok: false, fatal: true });
          }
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
              try {
                conn.send({ type: 'ROOM_INFO', info: this.getRoomInfoFn() });
              } catch {}
            }
            setTimeout(() => {
              try { conn.close(); } catch {}
            }, 350);
            return;
          }
          if (isProbe) return;

          if (data.type === 'JOIN_REQ') {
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
    // JOIN ROOM AS CLIENT (PeerJS WebRTC + Local BroadcastChannel auto-select!)
    // =========================================================================
    async joinRoom(rawCode, profile) {
      const code = String(rawCode || '').trim().toUpperCase();
      if (!code) throw new Error('Veuillez saisir un code de salon (ex: G001).');

      this.leaveRoom(false);
      this._destroyScannerPeer();

      // Check if this room was discovered locally via BroadcastChannel first!
      const localDiscovered = this.discoveredRooms.get(code);
      if (localDiscovered && localDiscovered.transport === 'local' && this.bc) {
        this.role = 'CLIENT';
        this.roomCode = code;
        this.hostConn = {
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

      if (!this.peerAvailable) {
        throw new Error('PeerJS indisponible et aucun salon local trouvé pour ' + code);
      }

      this._emitStatus('CONNECTING', `Connexion au salon ${code}…`);

      return new Promise((resolve, reject) => {
        let settled = false;
        const fail = (msg) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.leaveRoom(true);
          reject(new Error(msg));
        };

        const timer = setTimeout(() => {
          fail(`Salon ${code} introuvable ou délai dépassé.`);
        }, 7500);

        let peer;
        try {
          peer = new global.Peer(undefined, { config: ICE_CONFIG, debug: 0 });
        } catch {
          fail('Impossible d\'ouvrir la connexion WebRTC.');
          return;
        }
        this.peer = peer;

        peer.on('open', () => {
          const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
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
              fail(data.reason || 'Accès refusé par l\'hôte.');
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

          conn.on('error', () => {
            fail(`Erreur de connexion au salon ${code}.`);
          });
        });

        peer.on('error', (err) => {
          if (err && err.type === 'peer-unavailable') {
            fail(`Aucun salon actif trouvé avec le code ${code}.`);
          } else {
            fail(`Erreur réseau P2P (${err ? err.type : 'inconnue'}).`);
          }
        });
      });
    }

    // =========================================================================
    // MESSAGING PRIMITIVES
    // =========================================================================
    broadcastFromHost(payload) {
      if (this.role !== 'HOST') return;
      for (const conn of this.clientConns.values()) {
        try {
          conn.send({ type: 'HOST_MSG', payload });
        } catch {}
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
      if (this.role === 'HOST' && this.bc && this.roomCode) {
        try {
          this.bc.postMessage({ type: 'BC_ROOM_CLOSED', senderId: this.myId, code: this.roomCode });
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
    NetworkEngine
  };
})(typeof window !== 'undefined' ? window : globalThis);
