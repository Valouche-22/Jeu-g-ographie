// ============================================================================
// TERRA BREAKER 3D — Broadcast UI Controller, Live 3D Avatar Preview,
// Stingers, VERSUS Intro, Photo Lightbox, Hotkeys & Lobby Management
// ============================================================================
(function (global) {
  'use strict';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function copyTextSafe(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) return true;
    } catch {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
      return true;
    }
    return false;
  }

  /**
   * Real-time spinning 3D spacecraft previewer in the Pilot Customizer card!
   */
  class AvatarPreview3D {
    constructor(containerEl) {
      this.container = containerEl;
      if (!containerEl || typeof THREE === 'undefined') return;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 10);
      this.camera.position.set(0, 0.22, 0.56);
      this.camera.lookAt(0, 0, 0);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(112, 112);
      containerEl.prepend(this.renderer.domElement);

      const amb = new THREE.AmbientLight(0xffffff, 1.4);
      const dir = new THREE.DirectionalLight(0xfff4e0, 1.3);
      dir.position.set(2, 3, 2);
      this.scene.add(amb, dir);

      this.mesh = null;
      this._tick();
    }

    setAvatar(type, colorHex) {
      if (!this.scene) return;
      if (this.mesh) {
        this.scene.remove(this.mesh);
      }
      this.mesh = global.TBGlobe.buildAvatarMesh(type, colorHex);
      this.mesh.scale.setScalar(1.85);
      this.scene.add(this.mesh);
    }

    _tick() {
      requestAnimationFrame(() => this._tick());
      if (this.mesh) {
        this.mesh.rotation.y += 0.022;
        this.mesh.rotation.x = Math.sin(performance.now() * 0.0018) * 0.22;
      }
      if (this.renderer && this.scene && this.camera) {
        this.renderer.render(this.scene, this.camera);
      }
    }
  }

  class AppUI {
    constructor() {
      this.game = null;
      this.globe = null;
      this.sound = null;
      this.avatarPreview = null;
      this.emoteDrawerOpen = false;
      this._empTimeout = null;
      this._revealCountdownInt = null;
      this._stingerTimeout = null;
      this._impactTimeout = null;
    }

    bind({ game, globe, sound, totalChallenges }) {
      this.game = game;
      this.globe = globe;
      this.sound = sound;

      // Display massive challenge bank count!
      const countEl = document.getElementById('total-challenges-badge');
      if (countEl) countEl.textContent = `${totalChallenges.toLocaleString('fr-FR')} DÉFIS`;
      const bigEl = document.getElementById('menu-tele-count');
      if (bigEl) bigEl.textContent = `${totalChallenges.toLocaleString('fr-FR')}`;

      // Live 3D Avatar Previewer
      this.avatarPreview = new AvatarPreview3D(document.getElementById('avatar-preview-stage'));
      this._renderPilotCustomizers();
      this.syncProfileInputs(game.profile);
      this._renderEmoteDrawer();
      this._bindDOMEvents();
      this._bindHotkeys();
      this._syncSoundIcon();
    }

    _renderPilotCustomizers() {
      const avRow = document.getElementById('avatar-chips');
      if (avRow) {
        avRow.innerHTML = global.TBGlobe.AVATAR_MODELS.map(
          (a) => `<button type="button" class="mini-chip" data-avatar="${a.id}" title="${escHtml(a.desc)}">${escHtml(a.name)}</button>`
        ).join('');
        avRow.querySelectorAll('[data-avatar]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.game.updateProfile({ avatar: btn.dataset.avatar });
            this.syncProfileInputs(this.game.profile);
          });
        });
      }

      const colRow = document.getElementById('color-swatches');
      if (colRow) {
        colRow.innerHTML = global.TBGlobe.PLAYER_COLORS.map(
          (c) => `<button type="button" class="color-swatch" data-color="${c.hex}" style="background:${c.hex};color:${c.hex}" title="${escHtml(c.name)}"></button>`
        ).join('');
        colRow.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.game.updateProfile({ color: btn.dataset.color });
            this.syncProfileInputs(this.game.profile);
          });
        });
      }
    }

    syncProfileInputs(profile) {
      const nameInput = document.getElementById('player-name-input');
      if (nameInput && document.activeElement !== nameInput) {
        nameInput.value = profile.name || '';
      }
      document.querySelectorAll('#avatar-chips [data-avatar]').forEach((b) => {
        b.classList.toggle('active', b.dataset.avatar === profile.avatar);
      });
      document.querySelectorAll('#color-swatches [data-color]').forEach((b) => {
        b.classList.toggle('active', b.dataset.color === profile.color);
      });
      const avLabel = document.getElementById('avatar-stage-label');
      const avObj = global.TBGlobe.AVATAR_MODELS.find((a) => a.id === profile.avatar);
      if (avLabel && avObj) avLabel.textContent = avObj.name;
      if (this.avatarPreview) {
        this.avatarPreview.setAvatar(profile.avatar || 'interceptor', profile.color || '#CCFF00');
      }
    }

    _renderEmoteDrawer() {
      const drawer = document.getElementById('emote-drawer');
      if (!drawer) return;
      drawer.innerHTML = global.TBGame.EMOTES.map(
        (em, idx) => `
        <button type="button" class="emote-btn" data-emote="${em.id}" style="--em-accent:${em.accent}">
          <span class="emote-btn-lbl" style="color:${em.accent}">${escHtml(em.icon)} ${escHtml(em.label)}</span>
          <span class="emote-btn-sub">[${idx + 1}] ${escHtml(em.sub)}</span>
        </button>`
      ).join('');
      drawer.querySelectorAll('[data-emote]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.game.sendEmote(btn.dataset.emote);
          this.emoteDrawerOpen = false;
          drawer.classList.add('hidden');
        });
      });
    }

    _bindDOMEvents() {
      // Persistent pseudo input (saves immediately on every keystroke!)
      const nameInput = document.getElementById('player-name-input');
      if (nameInput) {
        nameInput.addEventListener('input', () => {
          this.game.updateProfile({ name: nameInput.value });
        });
      }

      // Create Multiplayer Salon
      const createBtn = document.getElementById('btn-create-room');
      if (createBtn) {
        createBtn.addEventListener('click', async () => {
          createBtn.disabled = true;
          const prevTxt = createBtn.textContent;
          createBtn.textContent = 'OUVERTURE DU SALON…';
          try {
            await this.game.createMultiplayerRoom();
          } catch (err) {
            this.showToast(err.message || 'Impossible de créer le salon.', 'danger');
          } finally {
            createBtn.disabled = false;
            createBtn.textContent = prevTxt;
          }
        });
      }

      // Solo Arena
      const soloBtn = document.getElementById('btn-solo-arena');
      if (soloBtn) {
        soloBtn.addEventListener('click', () => {
          this.game.startSoloArena();
        });
      }

      // Join Room by Code
      const joinBtn = document.getElementById('btn-join-code');
      const codeInput = document.getElementById('join-code-input');
      const doJoin = async () => {
        const code = (codeInput ? codeInput.value : '').trim().toUpperCase();
        if (!code) {
          this.showToast('Entrez un code de salon (ex: G001).', 'warn');
          return;
        }
        joinBtn.disabled = true;
        try {
          await this.game.joinMultiplayerRoom(code);
        } catch (err) {
          this.showToast(err.message || 'Connexion échouée.', 'danger');
        } finally {
          joinBtn.disabled = false;
        }
      };
      if (joinBtn) joinBtn.addEventListener('click', doJoin);
      if (codeInput) {
        codeInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') doJoin();
        });
      }

      // Copy Room Code
      const copyBtn = document.getElementById('btn-copy-code');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const code = this.game.state.code;
          if (!code) return;
          copyTextSafe(code);
          this.sound.playClick();
          copyBtn.textContent = '✓ COPIÉ';
          this.showToast(`Code ${code} copié dans le presse-papier !`, 'success');
          setTimeout(() => { copyBtn.textContent = 'COPIER'; }, 1800);
        });
      }

      // Start Match & Leave Room
      const startMatchBtn = document.getElementById('btn-start-match');
      if (startMatchBtn) {
        startMatchBtn.addEventListener('click', () => this.game.startMatch());
      }
      const leaveLobbyBtn = document.getElementById('btn-leave-lobby');
      if (leaveLobbyBtn) {
        leaveLobbyBtn.addEventListener('click', () => this.game.leaveCurrentRoom());
      }
      const leaveHudBtn = document.getElementById('btn-leave-hud');
      if (leaveHudBtn) {
        leaveHudBtn.addEventListener('click', () => this.game.leaveCurrentRoom());
      }

      // Globe Theme Cycle & Clouds Toggle & Reset Camera & Mute
      const themeKeys = ['obsidian', 'ivory', 'nocturne'];
      let themeIdx = 0;
      const themeBtn = document.getElementById('btn-globe-theme');
      if (themeBtn) {
        themeBtn.addEventListener('click', () => {
          this.sound.playClick();
          themeIdx = (themeIdx + 1) % themeKeys.length;
          const k = themeKeys[themeIdx];
          this.globe.setTheme(k);
          themeBtn.textContent = `GLOBE : ${global.TBGlobe.THEMES[k].name}`;
        });
      }

      const cloudsBtn = document.getElementById('btn-toggle-clouds');
      if (cloudsBtn) {
        cloudsBtn.addEventListener('click', () => {
          this.sound.playClick();
          const next = !this.globe.cloudsEnabled;
          this.globe.setClouds(next);
          cloudsBtn.classList.toggle('active', next);
          cloudsBtn.textContent = next ? 'NUAGES : ON' : 'NUAGES : OFF';
        });
      }

      const muteBtn = document.getElementById('btn-toggle-mute');
      if (muteBtn) {
        muteBtn.addEventListener('click', () => {
          this.sound.toggleMute();
          this._syncSoundIcon();
        });
      }

      const resetCamBtn = document.getElementById('btn-reset-cam');
      if (resetCamBtn) {
        resetCamBtn.addEventListener('click', () => {
          this.sound.playClick();
          this.globe.resetOverview();
        });
      }

      // Collapse/expand question card to inspect underneath
      const toggleQBtn = document.getElementById('btn-collapse-q');
      if (toggleQBtn) {
        toggleQBtn.addEventListener('click', () => {
          const card = document.getElementById('question-card');
          if (!card) return;
          const collapsed = card.classList.toggle('collapsed');
          toggleQBtn.textContent = collapsed ? 'AFFICHER' : 'RÉDUIRE';
        });
      }

      // Powerup buttons
      document.querySelectorAll('[data-powerup]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.game.activatePowerup(btn.dataset.powerup);
        });
      });

      // Emote drawer toggle
      const emoteToggle = document.getElementById('btn-emote-toggle');
      const emoteDrawer = document.getElementById('emote-drawer');
      if (emoteToggle && emoteDrawer) {
        emoteToggle.addEventListener('click', () => {
          this.sound.playClick();
          this.emoteDrawerOpen = !this.emoteDrawerOpen;
          emoteDrawer.classList.toggle('hidden', !this.emoteDrawerOpen);
        });
      }

      // Reveal next round button
      const nextRoundBtn = document.getElementById('btn-reveal-next');
      if (nextRoundBtn) {
        nextRoundBtn.addEventListener('click', () => {
          this.game.readyForNextRound();
          nextRoundBtn.disabled = true;
          nextRoundBtn.textContent = '✓ PRÊT';
        });
      }

      // Game Over Stay-In-Salon Rematch buttons!
      const rematchBtn = document.getElementById('btn-go-rematch');
      if (rematchBtn) {
        rematchBtn.addEventListener('click', () => this.game.startMatch());
      }
      const backLobbyBtn = document.getElementById('btn-go-lobby');
      if (backLobbyBtn) {
        backLobbyBtn.addEventListener('click', () => this.game.returnToLobbyInRoom());
      }
      const goLeaveBtn = document.getElementById('btn-go-leave');
      if (goLeaveBtn) {
        goLeaveBtn.addEventListener('click', () => this.game.leaveCurrentRoom());
      }

      // Lightbox close
      const lb = document.getElementById('photo-lightbox');
      if (lb) {
        lb.addEventListener('click', () => lb.classList.add('hidden'));
      }
    }

    _bindHotkeys() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
        const k = e.key.toLowerCase();
        if (this.game.state.phase === 'PLAYING') {
          if (k === 'q' || k === 'a') this.game.activatePowerup('radar');
          else if (k === 'w' || k === 'z') this.game.activatePowerup('allin');
          else if (k === 'e') this.game.activatePowerup('cryo');
          else if (k === 'r') this.game.activatePowerup('emp');
        }
        if (this.game.state.phase === 'REVEAL' && k === ' ') {
          e.preventDefault();
          this.game.readyForNextRound();
        }
        if (this.game.state.phase !== 'MENU') {
          const num = parseInt(e.key, 10);
          if (num >= 1 && num <= global.TBGame.EMOTES.length) {
            this.game.sendEmote(global.TBGame.EMOTES[num - 1].id);
          }
        }
        if (e.key === 'Escape') {
          const lb = document.getElementById('photo-lightbox');
          if (lb) lb.classList.add('hidden');
        }
      });
    }

    _syncSoundIcon() {
      const btn = document.getElementById('btn-toggle-mute');
      if (!btn) return;
      btn.textContent = this.sound.muted ? 'SON : OFF' : 'SON : ON';
      btn.classList.toggle('active', !this.sound.muted);
    }

    // =========================================================================
    // LIVE NETWORK, ROOM SCANNER & TELEMETRY UPDATES
    // =========================================================================
    setNetStatus(state, text) {
      const pill = document.getElementById('net-status-pill');
      const txt = document.getElementById('net-status-text');
      if (pill) {
        pill.classList.remove('online', 'local', 'error');
        if (state === 'ONLINE') pill.classList.add('online');
        else if (state === 'LOCAL') pill.classList.add('local');
        else if (state === 'ERROR') pill.classList.add('error');
      }
      if (txt) txt.textContent = text;
    }

    setScanProgress(pct, label) {
      const fill = document.getElementById('scan-bar-fill');
      const lbl = document.getElementById('scan-status-label');
      if (fill) fill.style.width = `${Math.max(8, pct)}%`;
      if (lbl) lbl.textContent = label;
    }

    renderDiscoveredRooms(rooms) {
      const list = document.getElementById('discovered-rooms-list');
      if (!list) return;
      if (!rooms || rooms.length === 0) {
        list.innerHTML = `<div class="empty-rooms">Aucun salon ouvert détecté pour le moment… Créez le vôtre ou attendez un ami !</div>`;
        return;
      }
      list.innerHTML = rooms
        .map(
          (r) => `
          <div class="room-card">
            <div>
              <div class="room-card-title">Salon de ${escHtml(r.hostName)} <span style="color:var(--volt);font-family:var(--font-mono)">[${escHtml(r.code)}]</span></div>
              <div class="room-card-meta">${escHtml(r.mode)} • ${r.playersCount}/${r.maxPlayers} joueurs • ${r.inGame ? 'EN PARTIE' : 'OUVERT'}</div>
            </div>
            <button type="button" class="room-join-btn" data-join-code="${escHtml(r.code)}" ${r.inGame || r.playersCount >= r.maxPlayers ? 'disabled' : ''}>
              ${r.inGame ? 'EN COURS' : 'REJOINDRE'}
            </button>
          </div>`
        )
        .join('');

      list.querySelectorAll('[data-join-code]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          btn.textContent = '…';
          try {
            await this.game.joinMultiplayerRoom(btn.dataset.joinCode);
          } catch (err) {
            this.showToast(err.message || 'Impossible de rejoindre.', 'danger');
            btn.disabled = false;
            btn.textContent = 'REJOINDRE';
          }
        });
      });
    }

    updateHoverCoords(lat, lon) {
      const el = document.getElementById('coord-telemetry');
      if (!el) return;
      const ns = lat >= 0 ? 'N' : 'S';
      const ew = lon >= 0 ? 'E' : 'W';
      el.innerHTML = `LAT <strong>${Math.abs(lat).toFixed(2)}° ${ns}</strong> // LON <strong>${Math.abs(lon).toFixed(2)}° ${ew}</strong>`;
    }

    // =========================================================================
    // STATE TRANSITIONS (MENU -> LOBBY -> PLAYING -> REVEAL -> GAMEOVER)
    // =========================================================================
    onStateUpdate(state, myId) {
      const show = (id, cond) => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', !cond);
      };

      const inMenu = state.phase === 'MENU';
      const inLobby = state.phase === 'LOBBY';
      const inMatch = state.phase === 'PLAYING' || state.phase === 'REVEAL' || state.phase === 'INTRO';
      const inGameOver = state.phase === 'GAMEOVER';

      show('screen-menu', inMenu);
      show('menu-telemetry', inMenu);
      show('screen-lobby', inLobby);
      show('screen-hud', inMatch);
      show('screen-gameover', inGameOver);
      show('boss-border-pulse', state.phase === 'PLAYING' && state.isBoss);
      show('btn-leave-hud', inMatch);

      if (inLobby) {
        this._renderLobby(state, myId);
      }
      if (inMatch) {
        this.updateScoreboardOnly(state, myId);
      }
    }

    _renderLobby(state, myId) {
      const isHost = state.hostId === myId;
      const codeEl = document.getElementById('lobby-room-code');
      if (codeEl) codeEl.textContent = state.code || '----';

      const copyBtn = document.getElementById('btn-copy-code');
      if (copyBtn) copyBtn.classList.toggle('hidden', state.code === 'SOLO');

      // Player roster (up to maxPlayers)
      const rosterEl = document.getElementById('lobby-roster');
      if (rosterEl) {
        const slots = [];
        for (const p of state.players) {
          slots.push(`
            <div class="roster-slot" style="--slot-color:${escHtml(p.color)}">
              <div>
                <div class="roster-name">${escHtml(p.name)} ${p.id === myId ? '<span style="color:var(--ink-muted);font-size:11px">(VOUS)</span>' : ''}</div>
                <div class="roster-sub">${escHtml((p.avatar || 'interceptor').toUpperCase())} • ${escHtml(p.callsign || 'PILOTE')}</div>
              </div>
              ${p.isHost ? '<span class="host-badge">HÔTE</span>' : '<span class="roster-sub">PRÊT</span>'}
            </div>`);
        }
        const maxSlots = Math.max(state.players.length, state.settings.maxPlayers);
        for (let i = state.players.length; i < maxSlots; i++) {
          slots.push(`<div class="roster-slot empty">EMPLACEMENT ${i + 1} — EN ATTENTE D'UN JOUEUR…</div>`);
        }
        rosterEl.innerHTML = slots.join('');
      }

      // 8 Game Modes Grid
      const modesEl = document.getElementById('lobby-modes-grid');
      if (modesEl) {
        modesEl.innerHTML = global.TBDeck.GAME_MODES.map(
          (m) => `
          <button type="button" class="mode-card ${state.settings.mode === m.id ? 'active' : ''} ${!isHost ? 'disabled' : ''}" data-mode="${m.id}" style="--mode-accent:${m.accent}">
            <span class="mode-tag">${escHtml(m.tag)}</span>
            <div class="mode-name">${escHtml(m.name)}</div>
            <div class="mode-desc">${escHtml(m.shortDesc)}</div>
          </button>`
        ).join('');
        if (isHost) {
          modesEl.querySelectorAll('[data-mode]').forEach((btn) => {
            btn.addEventListener('click', () => this.game.updateSettings({ mode: btn.dataset.mode }));
          });
        }
      }

      // Match Settings Bar
      const setEl = document.getElementById('lobby-settings-grid');
      if (setEl) {
        const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
        const isSurvival = modeObj ? modeObj.isSurvival : false;
        const dis = isHost ? '' : 'disabled';

        const goalBlock = isSurvival
          ? `<div>
              <span class="field-label">POINTS DE VIE (HP)</span>
              <div class="seg-group">
                ${[4000, 6000, 10000].map((v) => `<button type="button" class="seg-btn ${state.settings.startHp === v ? 'active' : ''}" data-set="startHp" data-val="${v}" ${dis}>${v / 1000}K HP</button>`).join('')}
              </div>
            </div>`
          : `<div>
              <span class="field-label">OBJECTIF VICTOIRE</span>
              <div class="seg-group">
                ${[5000, 10000, 15000, 20000, 30000].map((v) => `<button type="button" class="seg-btn ${state.settings.targetScore === v ? 'active' : ''}" data-set="targetScore" data-val="${v}" ${dis}>${v / 1000}K</button>`).join('')}
              </div>
            </div>`;

        setEl.innerHTML = `
          ${goalBlock}
          <div>
            <span class="field-label">CHRONO / MANCHE</span>
            <div class="seg-group">
              ${[8, 12, 14, 18].map((v) => `<button type="button" class="seg-btn ${state.settings.roundDuration === v ? 'active' : ''}" data-set="roundDuration" data-val="${v}" ${dis}>${v}s</button>`).join('')}
            </div>
          </div>
          ${state.code !== 'SOLO' ? `
          <div>
            <span class="field-label">JOUEURS MAX</span>
            <div class="seg-group">
              ${[2, 3, 4, 5].map((v) => `<button type="button" class="seg-btn ${state.settings.maxPlayers === v ? 'active' : ''}" data-set="maxPlayers" data-val="${v}" ${dis}>${v}</button>`).join('')}
            </div>
          </div>` : ''}
          <div>
            <span class="field-label">POUVOIRS & BOSS</span>
            <div class="seg-group">
              <button type="button" class="seg-btn ${state.settings.powerups ? 'active' : ''}" data-toggle="powerups" ${dis}>POUVOIRS ${state.settings.powerups ? 'ON' : 'OFF'}</button>
              <button type="button" class="seg-btn ${state.settings.bossRounds ? 'active' : ''}" data-toggle="bossRounds" ${dis}>BOSS ×2 ${state.settings.bossRounds ? 'ON' : 'OFF'}</button>
              ${state.code !== 'SOLO' ? `<button type="button" class="seg-btn ${state.settings.requireApproval ? 'active' : ''}" data-toggle="requireApproval" ${dis}>APPROBATION ${state.settings.requireApproval ? 'ON' : 'OFF'}</button>` : ''}
            </div>
          </div>
        `;

        if (isHost) {
          setEl.querySelectorAll('[data-set]').forEach((b) => {
            b.addEventListener('click', () => {
              this.game.updateSettings({ [b.dataset.set]: Number(b.dataset.val) });
            });
          });
          setEl.querySelectorAll('[data-toggle]').forEach((b) => {
            b.addEventListener('click', () => {
              const k = b.dataset.toggle;
              this.game.updateSettings({ [k]: !state.settings[k] });
            });
          });
        }
      }

      const startBtn = document.getElementById('btn-start-match');
      const waitNote = document.getElementById('lobby-guest-wait');
      if (startBtn) startBtn.classList.toggle('hidden', !isHost);
      if (waitNote) waitNote.classList.toggle('hidden', isHost);
    }

    // =========================================================================
    // LIVE SCOREBOARD, ROUND QUESTION BRIEFING & REVEAL
    // =========================================================================
    updateScoreboardOnly(state, myId) {
      const sb = document.getElementById('broadcast-scoreboard');
      if (!sb) return;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      const isSurvival = modeObj ? modeObj.isSurvival : false;

      const sorted = [...state.players].sort((a, b) =>
        isSurvival ? b.hp - a.hp || b.score - a.score : b.score - a.score
      );

      sb.innerHTML = sorted
        .map((p) => {
          const pct = isSurvival
            ? Math.max(0, Math.min(100, (p.hp / (p.maxHp || 6000)) * 100))
            : Math.max(0, Math.min(100, (p.score / (state.settings.targetScore || 10000)) * 100));
          const valTxt = isSurvival
            ? `${p.hp.toLocaleString('fr-FR')} HP`
            : `${p.score.toLocaleString('fr-FR')} PTS`;
          const goalTxt = isSurvival ? `ZONE ×${state.zoneMult}` : `/ ${(state.settings.targetScore / 1000)}K`;
          return `
            <div class="sb-player ${p.id === myId ? 'is-me' : ''} ${!p.alive ? 'is-dead' : ''}" style="--p-color:${escHtml(p.color)}">
              <div class="sb-top">
                <span class="sb-name">${escHtml(p.name)}</span>
                <div class="sb-badges">
                  ${p.streak >= 2 ? `<span class="sb-streak">🔥×${p.streak}</span>` : ''}
                  ${p.hasGuessed ? `<span class="sb-lock">✓</span>` : ''}
                  ${!p.alive ? `<span style="color:var(--magenta);font-weight:700">KO</span>` : ''}
                </div>
              </div>
              <div class="sb-score-row">
                <span class="sb-score">${valTxt}</span>
                <span class="sb-target">${goalTxt}</span>
              </div>
              <div class="sb-bar"><div class="sb-bar-fill" style="width:${pct}%"></div></div>
            </div>`;
        })
        .join('');
    }

    onRoundStart(state, myId) {
      this.onStateUpdate(state, myId);
      const q = state.question;
      const card = document.getElementById('question-card');
      const revealEl = document.getElementById('reveal-panel');
      if (revealEl) revealEl.classList.add('hidden');
      if (card) {
        card.classList.remove('hidden', 'collapsed');
        card.classList.toggle('is-boss', Boolean(state.isBoss));
      }
      const toggleQBtn = document.getElementById('btn-collapse-q');
      if (toggleQBtn) toggleQBtn.textContent = 'RÉDUIRE';

      const diffInfo = global.TBDeck.DIFF_LABELS[q.diff] || global.TBDeck.DIFF_LABELS[1];
      document.getElementById('q-type-pill').textContent = `M${String(state.roundNum).padStart(2, '0')} // ${q.typeLabel}`;
      const diffEl = document.getElementById('q-diff-pill');
      diffEl.textContent = `${diffInfo.label} ${diffInfo.mult}`;
      diffEl.style.color = diffInfo.color;
      document.getElementById('q-boss-pill').classList.toggle('hidden', !state.isBoss);

      const titleEl = document.getElementById('q-title');
      titleEl.textContent = q.promptTitle;
      titleEl.classList.toggle('is-riddle', q.type === 'ENIGMA' || q.promptTitle.length > 34);
      document.getElementById('q-sub').textContent = q.promptSub || '';

      // Clear previous hint & waiting banner
      const hintBox = document.getElementById('q-hint-box');
      if (hintBox) {
        hintBox.classList.add('hidden');
        hintBox.textContent = '';
      }
      const waitEl = document.getElementById('waiting-lock-banner');
      if (waitEl) waitEl.classList.add('hidden');

      // Render dynamic media showcase!
      const mediaEl = document.getElementById('q-media-slot');
      mediaEl.innerHTML = '';
      mediaEl.classList.add('hidden');

      if (q.type === 'FLAG' && q.flagUrl) {
        mediaEl.classList.remove('hidden');
        mediaEl.innerHTML = `
          <div class="q-media q-flag-wrap">
            <img class="q-flag-img" src="${escHtml(q.flagUrl)}" alt="Drapeau mystère" referrerpolicy="no-referrer" />
          </div>`;
      } else if ((q.type === 'MONUMENT' || q.type === 'WONDER' || q.type === 'PHOTO_MYSTERE') && q.photo) {
        mediaEl.classList.remove('hidden');
        mediaEl.innerHTML = `
          <div class="q-media q-photo-wrap" id="q-photo-trigger">
            <img class="q-photo-img" src="${escHtml(q.photo)}" alt="Lieu mystère" referrerpolicy="no-referrer" onerror="this.style.display='none';this.parentElement.insertAdjacentHTML('beforeend','<div style=\\'padding:22px;text-align:center;font-family:var(--font-mono);font-size:11px;color:var(--ink-muted)\\'>PHOTO HORS-LIGNE — FIER-VOUS À L\\'INDICE CI-DESSUS</div>')" />
            <span class="q-photo-zoom-tag">🔍 AGRANDIR</span>
          </div>`;
        const trig = document.getElementById('q-photo-trigger');
        if (trig) {
          trig.addEventListener('click', () => this._openLightbox(q.photo));
        }
      } else if (q.type === 'SILHOUETTE' && q.countryId) {
        mediaEl.classList.remove('hidden');
        mediaEl.innerHTML = `
          <div class="q-media q-silhouette-wrap">
            <canvas class="q-silhouette-canvas" id="q-silhouette-canvas" width="320" height="175"></canvas>
            <div class="radar-scan-line"></div>
          </div>`;
        const cvs = document.getElementById('q-silhouette-canvas');
        if (cvs) this.globe.renderCountrySilhouette(cvs, q.countryId, q.rotDeg || 0);
      } else if (q.type === 'NEIGHBORS' && q.neighbors) {
        mediaEl.classList.remove('hidden');
        mediaEl.innerHTML = `
          <div class="q-neighbors-grid">
            ${q.neighbors
              .map(
                (n) => `
              <div class="neighbor-pill">
                <img src="${escHtml(n.flagUrl)}" alt="" referrerpolicy="no-referrer" />
                <span>${escHtml(n.name)}</span>
              </div>`
              )
              .join('')}
          </div>`;
      }

      this.updatePowerupsUI(state, myId, this.game.localRoundState);
    }

    revealProgressiveHint(question) {
      if (!question || !question.hint) return;
      const box = document.getElementById('q-hint-box');
      if (!box) return;
      box.textContent = `INDICE : ${question.hint}`;
      box.classList.remove('hidden');
    }

    showWaitingLockBanner(timeSec) {
      const el = document.getElementById('waiting-lock-banner');
      if (!el) return;
      el.innerHTML = `<span>✓ RÉPONSE VERROUILLÉE (${timeSec.toFixed(1)}s)</span><span>EN ATTENTE…</span>`;
      el.classList.remove('hidden');
    }

    updateRoundTimer(remainSec, pct, cryoActive) {
      const numEl = document.getElementById('q-timer-num');
      const fillEl = document.getElementById('q-timer-fill');
      const urgent = remainSec <= 4.0 && !cryoActive;
      if (numEl) {
        numEl.textContent = remainSec.toFixed(1);
        numEl.classList.toggle('urgent', urgent);
        numEl.classList.toggle('cryo', cryoActive);
      }
      if (fillEl) {
        fillEl.style.width = `${pct}%`;
        fillEl.classList.toggle('urgent', urgent);
        fillEl.classList.toggle('cryo', cryoActive);
      }
    }

    updatePowerupsUI(state, myId, localRound) {
      const bar = document.getElementById('powerup-bar');
      if (!bar) return;
      if (!state.settings.powerups) {
        bar.classList.add('hidden');
        return;
      }
      bar.classList.remove('hidden');
      const me = state.players.find((p) => p.id === myId);
      const canUse = state.phase === 'PLAYING' && me && me.alive && !localRound.submitted;

      const map = {
        radar: { used: localRound.radarUsed, avail: me?.powerups?.radar || 0 },
        allin: { used: localRound.allInUsed, avail: me?.powerups?.allin || 0 },
        cryo: { used: localRound.cryoUsed, avail: me?.powerups?.cryo || 0 },
        emp: { used: localRound.empUsed, avail: state.players.length > 1 ? me?.powerups?.emp || 0 : 0 }
      };

      bar.querySelectorAll('[data-powerup]').forEach((btn) => {
        const k = btn.dataset.powerup;
        const info = map[k];
        btn.disabled = !canUse || info.used || info.avail <= 0;
        btn.classList.toggle('active', info.used);
        const cnt = btn.querySelector('.pu-count');
        if (cnt) cnt.textContent = `×${info.avail}`;
      });
    }

    onRoundReveal(state, myId, revealSec) {
      this.onStateUpdate(state, myId);
      const q = state.question;
      const panel = document.getElementById('reveal-panel');
      if (!panel) return;
      panel.classList.remove('hidden');

      const flagImg = document.getElementById('reveal-flag');
      if (flagImg && q.iso2) {
        flagImg.src = global.TBCountries.getFlagUrl(q.iso2, 160);
        flagImg.classList.remove('hidden');
      } else if (flagImg) {
        flagImg.classList.add('hidden');
      }

      document.getElementById('reveal-title').textContent = q.answerTitle;
      document.getElementById('reveal-fact').textContent = q.fact || q.answerSub || '';

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      const isSurvival = modeObj ? modeObj.isSurvival : false;

      const rowsEl = document.getElementById('reveal-rows');
      rowsEl.innerHTML = (state.revealResults || [])
        .map((r) => {
          const distStr = r.timedOut
            ? 'TEMPS ÉCOULÉ'
            : r.bullseye
              ? '🎯 BULLSEYE (0 km)'
              : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
          const extras = [
            r.lightning ? '⚡ÉCLAIR' : '',
            r.allInWon ? '🔥ALL-IN ×2' : r.allInActive ? '✕PARI PERDU' : ''
          ]
            .filter(Boolean)
            .join(' ');
          return `
            <div class="reveal-row" style="--r-color:${escHtml(r.color)}">
              <div>
                <div class="reveal-row-name">${escHtml(r.name)} ${r.playerId === myId ? '(VOUS)' : ''}</div>
                <div class="reveal-row-dist">${distStr} • ${r.timeTakenSec.toFixed(1)}s ${extras ? `• ${extras}` : ''}</div>
              </div>
              <div>
                <div class="reveal-row-pts">+${r.points.toLocaleString('fr-FR')}</div>
                ${isSurvival && r.hpDelta < 0 ? `<div class="reveal-row-hp">${r.hpDelta} HP</div>` : ''}
              </div>
            </div>`;
        })
        .join('');

      const nextBtn = document.getElementById('btn-reveal-next');
      if (nextBtn) {
        nextBtn.disabled = false;
        let rem = Math.ceil(revealSec);
        nextBtn.textContent = `SUIVANT (${rem}s) ▶`;
        if (this._revealCountdownInt) clearInterval(this._revealCountdownInt);
        this._revealCountdownInt = setInterval(() => {
          rem -= 1;
          if (rem <= 0 || this.game.state.phase !== 'REVEAL') {
            clearInterval(this._revealCountdownInt);
            return;
          }
          if (!nextBtn.disabled) nextBtn.textContent = `SUIVANT (${rem}s) ▶`;
        }, 1000);
      }
    }

    onGameOver(state, myId) {
      this.onStateUpdate(state, myId);
      const isHost = state.hostId === myId;
      const summary = state.matchSummary || [];
      const winners = summary.filter((s) => state.winnerIds.includes(s.id));
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      const isSurvival = modeObj ? modeObj.isSurvival : false;

      document.getElementById('go-kicker').textContent = `FIN DE PARTIE // ${modeObj ? modeObj.name : ''} • ${state.roundNum} MANCHES`;
      document.getElementById('go-winner').textContent =
        winners.length > 0
          ? winners.length === 1
            ? `VICTOIRE DE ${winners[0].name}`
            : `ÉGALITÉ : ${winners.map((w) => w.name).join(' & ')}`
          : 'PARTIE TERMINÉE';

      const table = document.getElementById('go-table');
      table.innerHTML = summary
        .map(
          (s, idx) => `
          <div class="go-row" style="--g-color:${escHtml(s.color)}">
            <div class="go-rank">#${idx + 1}</div>
            <div>
              <div style="font-family:var(--font-display);font-weight:900;font-size:22px;text-transform:uppercase">${escHtml(s.name)}</div>
              <div class="go-stat-lbl">${s.id === myId ? 'VOUS' : 'ADVERSAIRE'}</div>
            </div>
            <div>
              <div class="go-stat-lbl">${isSurvival ? 'HP RESTANTS' : 'SCORE FINAL'}</div>
              <div class="go-stat-val" style="color:var(--volt)">${isSurvival ? `${s.hp} HP` : `${s.score.toLocaleString('fr-FR')} PTS`}</div>
            </div>
            <div>
              <div class="go-stat-lbl">BULLSEYES</div>
              <div class="go-stat-val">${s.bullseyes}</div>
            </div>
            <div>
              <div class="go-stat-lbl">MEILLEUR TIR</div>
              <div class="go-stat-val">${s.bestDistKm == null ? '—' : s.bestDistKm === 0 ? '0 km' : `${s.bestDistKm} km`}</div>
            </div>
            <div>
              <div class="go-stat-lbl">SÉRIE MAX</div>
              <div class="go-stat-val">🔥 ×${s.maxStreak}</div>
            </div>
          </div>`
        )
        .join('');

      document.getElementById('btn-go-rematch').classList.toggle('hidden', !isHost);
      document.getElementById('btn-go-lobby').classList.toggle('hidden', !isHost);
      document.getElementById('go-guest-note').classList.toggle('hidden', isHost);
    }

    // =========================================================================
    // FULL-SCREEN ESPORT TWITCH BROADCAST ANIMATIONS & EFFECTS
    // =========================================================================
    playStinger(mainText, kickerText, isBoss = false) {
      const stage = document.getElementById('stinger-stage');
      if (!stage) return;
      clearTimeout(this._stingerTimeout);
      stage.classList.remove('active', 'boss');
      void stage.offsetWidth; // force reflow for crisp re-trigger!
      document.getElementById('stinger-main').textContent = mainText;
      document.getElementById('stinger-kicker').textContent = kickerText || '';
      if (isBoss) stage.classList.add('boss');
      stage.classList.add('active');
      this._stingerTimeout = setTimeout(() => {
        stage.classList.remove('active', 'boss');
      }, 1050);
    }

    playVersusIntro({ players, settings }) {
      const ov = document.getElementById('versus-overlay');
      if (!ov) return;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === settings.mode);
      document.getElementById('vs-mode-badge').textContent = `ARÈNE EN DIRECT // ${modeObj ? modeObj.name : settings.mode.toUpperCase()}`;

      const row = document.getElementById('vs-roster-row');
      const parts = [];
      players.forEach((p, idx) => {
        if (idx > 0) parts.push(`<div class="vs-divider">VS</div>`);
        parts.push(`
          <div class="vs-card" style="--vs-color:${escHtml(p.color)}">
            <div style="font-family:var(--font-mono);font-size:10px;color:${escHtml(p.color)};letter-spacing:0.14em">${escHtml((p.avatar || 'interceptor').toUpperCase())}</div>
            <div class="vs-card-name">${escHtml(p.name)}</div>
            <div class="vs-card-sub">${escHtml(p.callsign || 'PILOTE ORBITAL')}</div>
          </div>`);
      });
      row.innerHTML = parts.join('');
      ov.classList.remove('hidden');
      setTimeout(() => ov.classList.add('hidden'), 2650);
    }

    flashImpactBanner(title, sub, colorHex) {
      const el = document.getElementById('impact-banner');
      if (!el) return;
      clearTimeout(this._impactTimeout);
      el.classList.add('hidden');
      void el.offsetWidth;
      el.style.setProperty('--imp-color', colorHex || '#CCFF00');
      document.getElementById('impact-title').textContent = title;
      document.getElementById('impact-sub').textContent = sub || '';
      el.classList.remove('hidden');
      this._impactTimeout = setTimeout(() => el.classList.add('hidden'), 2050);
    }

    triggerEMPGlitch(attackerName) {
      const ov = document.getElementById('emp-overlay');
      if (!ov) return;
      clearTimeout(this._empTimeout);
      document.getElementById('emp-attacker').textContent = `SIGNAL BROUILLÉ PAR ${attackerName.toUpperCase()} — RECALIBRAGE EN COURS…`;
      ov.classList.remove('hidden');
      this._empTimeout = setTimeout(() => ov.classList.add('hidden'), 3400);
    }

    showBroadcastEmote(senderName, senderColor, emote) {
      const layer = document.getElementById('emote-pop-layer');
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'emote-pop';
      el.style.setProperty('--em-accent', emote.accent);
      el.innerHTML = `
        <span class="emote-pop-icon">${escHtml(emote.icon)}</span>
        <div>
          <div class="emote-pop-title">${escHtml(emote.label)}</div>
          <div class="emote-pop-sender" style="color:${escHtml(senderColor)}">${escHtml(senderName)}</div>
        </div>`;
      layer.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.25s';
        setTimeout(() => el.remove(), 260);
      }, 2400);
    }

    pushKillfeed(text, colorHex) {
      const kf = document.getElementById('killfeed');
      if (!kf) return;
      const el = document.createElement('div');
      el.className = 'kf-item';
      el.style.setProperty('--kf-color', colorHex || '#CCFF00');
      el.textContent = text;
      kf.prepend(el);
      while (kf.children.length > 5) kf.lastElementChild.remove();
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.35s';
        setTimeout(() => el.remove(), 360);
      }, 5200);
    }

    showToast(message, variant = 'success') {
      const stack = document.getElementById('toast-stack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = `toast-item ${variant}`;
      el.textContent = message;
      stack.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.28s';
        setTimeout(() => el.remove(), 300);
      }, 4200);
    }

    showApprovalPopup(playerId, profile) {
      const host = document.getElementById('approval-container');
      if (!host) return;
      const box = document.createElement('div');
      box.className = 'approval-popup';
      box.innerHTML = `
        <div class="panel-kicker" style="margin-bottom:6px">DEMANDE DE PARTICIPATION</div>
        <div style="font-size:15px;font-weight:700;margin-bottom:10px">${escHtml(profile?.name || 'Un joueur')} souhaite rejoindre votre salon !</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <button type="button" class="room-join-btn" data-act="yes">ACCEPTER</button>
          <button type="button" class="util-btn" style="justify-content:center;border-color:var(--vermilion);color:var(--vermilion)" data-act="no">REFUSER</button>
        </div>`;
      host.appendChild(box);
      box.querySelector('[data-act="yes"]').addEventListener('click', () => {
        this.game.approveJoinRequest(playerId, true);
        box.remove();
      });
      box.querySelector('[data-act="no"]').addEventListener('click', () => {
        this.game.approveJoinRequest(playerId, false);
        box.remove();
      });
    }

    _openLightbox(photoUrl) {
      const lb = document.getElementById('photo-lightbox');
      const img = document.getElementById('photo-lightbox-img');
      if (!lb || !img) return;
      img.src = photoUrl;
      lb.classList.remove('hidden');
    }
  }

  global.TBUI = { AppUI };
})(typeof window !== 'undefined' ? window : globalThis);
