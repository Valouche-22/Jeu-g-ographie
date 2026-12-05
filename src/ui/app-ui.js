// ============================================================================
// TERRA BREAKER 3D v6 — Radical Minimalist UI + Pure 2D Esport Motion Engine
// Clean 1-purpose screens, 5-layer 2D stingers, 3-layer screen wipes,
// 2D split-screen VERSUS intro & sculpted 360° 3D ships in Hangar & VS.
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

  class AppUI {
    constructor() {
      this.game = null;
      this.globe = null;
      this.sound = null;
      this.hangarViewer = null;
      this._vsViewers = [];
      this.activeModeTab = 'popular';
      this.inJoinView = false;
      this.lastPhase = 'MENU';
      this.emoteDrawerOpen = false;
      this.settingsOpen = false;
      this._empTimeout = null;
      this._revealCountdownInt = null;
      this._stingerTimer = null;
      this._wipeTimer = null;
      this._impactTimer = null;
      this._vsTimers = [];
    }

    bind({ game, globe, sound }) {
      this.game = game;
      this.globe = globe;
      this.sound = sound;

      if (global.TBShips && global.TBShips.StudioShipViewer) {
        this.hangarViewer = new global.TBShips.StudioShipViewer(
          document.getElementById('avatar-preview-stage'),
          { size: 240, interactive: true, pedestal: true }
        );
      }

      this._renderPilotCustomizers();
      this.syncProfileInputs(game.profile);
      this._renderEmoteDrawer();
      this._bindDOMEvents();
      this._bindHotkeys();
      this._syncSettingsUI();
    }

    // =========================================================================
    // PURE 2D ESPORT MOTION GRAPHICS TRIGGERS (RAZOR-SHARP 2D!)
    // =========================================================================
    playScreenWipe(onMidpoint) {
      const el = document.getElementById('wipe-2d');
      if (!el) {
        if (onMidpoint) onMidpoint();
        return;
      }
      clearTimeout(this._wipeTimer);
      el.classList.remove('active');
      void el.offsetWidth;
      el.classList.add('active');
      this.sound.playStinger(false);
      setTimeout(() => { if (onMidpoint) onMidpoint(); }, 370);
      this._wipeTimer = setTimeout(() => el.classList.remove('active'), 1020);
    }

    playStinger(mainText, kickerText, isSpecial = false) {
      const el = document.getElementById('stinger-2d');
      if (!el) return;
      clearTimeout(this._stingerTimer);
      el.classList.remove('active', 'special');
      void el.offsetWidth;
      document.getElementById('s2d-title').textContent = mainText;
      document.getElementById('s2d-kicker').textContent = kickerText || '';
      document.getElementById('s2d-ghost').textContent = mainText;
      if (isSpecial) el.classList.add('special');
      el.classList.add('active');
      this._stingerTimer = setTimeout(() => el.classList.remove('active', 'special'), 1980);
    }

    flashImpactBanner(title, sub, colorHex) {
      const el = document.getElementById('impact-2d');
      if (!el) return;
      clearTimeout(this._impactTimer);
      el.classList.remove('active');
      void el.offsetWidth;
      el.style.setProperty('--imp-color', colorHex || '#B8FF00');
      document.getElementById('imp2d-title').textContent = title;
      document.getElementById('imp2d-sub').textContent = sub || '';
      el.classList.add('active');
      this._impactTimer = setTimeout(() => el.classList.remove('active'), 2580);
    }

    _disposeVsViewers() {
      for (const v of this._vsViewers) v.dispose();
      this._vsViewers = [];
    }

    playVersusIntro({ players, settings }) {
      const ov = document.getElementById('versus-2d');
      if (!ov) return;
      this._vsTimers.forEach((t) => clearTimeout(t));
      this._vsTimers = [];
      this._disposeVsViewers();

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === settings.mode);
      const regObj = global.TBDeck.REGION_FILTERS.find((r) => r.id === settings.region);
      document.getElementById('vs-mode-title').textContent =
        (modeObj ? modeObj.name : settings.mode.toUpperCase()) +
        (settings.region && settings.region !== 'ALL' ? ` — ${regObj?.label.toUpperCase()}` : '');
      document.getElementById('vs2d-ghost-bg').textContent = modeObj ? modeObj.name : 'VERSUS';

      ov.style.setProperty('--vs-left', players[0]?.color || '#B8FF00');
      ov.style.setProperty('--vs-right', players[1]?.color || '#FF3D2E');

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const parts = [];
      players.forEach((p, idx) => {
        if (idx > 0) parts.push(`<div class="vs2d-emblem">VS</div>`);
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        parts.push(`
          <div class="vs2d-card" style="--vs-color:${escHtml(p.color)};animation-delay:${0.18 + idx * 0.14}s">
            <div class="vs-ship-stage" id="vs-ship-${idx}"></div>
            <div class="vs2d-name">${escHtml(p.name)}</div>
            <div class="vs2d-ship">${escHtml(avName)}</div>
          </div>`);
      });
      document.getElementById('vs-roster-row').innerHTML = parts.join('');

      if (global.TBShips && global.TBShips.StudioShipViewer) {
        players.forEach((p, idx) => {
          const holder = document.getElementById(`vs-ship-${idx}`);
          if (!holder) return;
          const viewer = new global.TBShips.StudioShipViewer(holder, { size: 132, interactive: false, pedestal: false });
          viewer.setShip(p.avatar || 'interceptor', p.color || '#B8FF00');
          this._vsViewers.push(viewer);
        });
      }

      const cdEl = document.getElementById('vs-countdown');
      const setCd = (txt) => {
        cdEl.classList.remove('pop');
        void cdEl.offsetWidth;
        cdEl.textContent = txt;
        cdEl.classList.add('pop');
      };
      cdEl.textContent = '';
      ov.classList.remove('hidden');

      this._vsTimers.push(setTimeout(() => setCd('3'), 1750));
      this._vsTimers.push(setTimeout(() => setCd('2'), 2450));
      this._vsTimers.push(setTimeout(() => setCd('1'), 3150));
      this._vsTimers.push(
        setTimeout(() => {
          ov.classList.add('hidden');
          this._disposeVsViewers();
        }, 3950)
      );
    }

    // =========================================================================
    // PILOT CUSTOMIZER & EVENTS
    // =========================================================================
    _renderPilotCustomizers() {
      const avRow = document.getElementById('avatar-chips');
      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      if (avRow) {
        avRow.innerHTML = models
          .map((a) => `<button type="button" class="chip-btn" data-avatar="${a.id}">${escHtml(a.name)}</button>`)
          .join('');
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
      if (nameInput && document.activeElement !== nameInput) nameInput.value = profile.name || '';

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const avObj = models.find((a) => a.id === profile.avatar) || models[0];
      const displayName = profile.name && profile.name.trim() ? profile.name.trim() : 'Profil';

      const navName = document.getElementById('nav-player-name');
      const navDot = document.getElementById('nav-color-dot');
      if (navName) navName.textContent = displayName;
      if (navDot) navDot.style.background = profile.color || '#B8FF00';

      document.querySelectorAll('#avatar-chips [data-avatar]').forEach((b) => {
        b.classList.toggle('active', b.dataset.avatar === profile.avatar);
      });
      document.querySelectorAll('#color-swatches [data-color]').forEach((b) => {
        b.classList.toggle('active', b.dataset.color === profile.color);
      });

      const avLabel = document.getElementById('avatar-stage-label');
      const avDesc = document.getElementById('avatar-desc');
      if (avLabel) avLabel.textContent = avObj.name;
      if (avDesc) avDesc.textContent = avObj.desc || '';
      if (this.hangarViewer) this.hangarViewer.setShip(profile.avatar || 'interceptor', profile.color || '#B8FF00');
    }

    _renderEmoteDrawer() {
      const drawer = document.getElementById('emote-drawer');
      if (!drawer) return;
      drawer.innerHTML = global.TBGame.EMOTES.map(
        (em, idx) => `
        <button type="button" class="emote-btn" data-emote="${em.id}">
          <span class="emote-lbl" style="color:${em.accent}">${escHtml(em.icon)} ${escHtml(em.label)}</span>
          <span style="font-size:9.5px;color:var(--ink-dim)">[${idx + 1}]</span>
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
      // Home <-> Join View with crisp 2D Screen Wipe!
      document.getElementById('btn-open-join')?.addEventListener('click', () => {
        this.playScreenWipe(() => {
          this.inJoinView = true;
          document.getElementById('screen-menu')?.classList.add('hidden');
          document.getElementById('screen-join')?.classList.remove('hidden');
        });
      });
      document.getElementById('btn-back-home')?.addEventListener('click', () => {
        this.playScreenWipe(() => {
          this.inJoinView = false;
          document.getElementById('screen-join')?.classList.add('hidden');
          document.getElementById('screen-menu')?.classList.remove('hidden');
        });
      });

      // Hangar 3D modal
      const hangarModal = document.getElementById('hangar-modal-backdrop');
      const openHangar = () => { this.sound.playClick(); hangarModal.classList.remove('hidden'); };
      const closeHangar = () => { this.sound.playClick(); hangarModal.classList.add('hidden'); };
      document.getElementById('btn-open-hangar')?.addEventListener('click', openHangar);
      document.getElementById('btn-close-hangar')?.addEventListener('click', closeHangar);
      document.getElementById('btn-save-hangar')?.addEventListener('click', closeHangar);
      hangarModal?.addEventListener('click', (e) => { if (e.target === hangarModal) closeHangar(); });

      const nameInput = document.getElementById('player-name-input');
      nameInput?.addEventListener('input', () => {
        this.game.updateProfile({ name: nameInput.value });
        this.syncProfileInputs(this.game.profile);
      });

      // Settings popover
      const setPop = document.getElementById('settings-popover');
      document.getElementById('btn-open-settings')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.settingsOpen = !this.settingsOpen;
        setPop.classList.toggle('hidden', !this.settingsOpen);
      });
      document.addEventListener('click', (e) => {
        if (this.settingsOpen && setPop && !setPop.contains(e.target)) {
          this.settingsOpen = false;
          setPop.classList.add('hidden');
        }
      });

      document.querySelectorAll('#theme-pills [data-theme]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          this.globe.setTheme(btn.dataset.theme);
          this._syncSettingsUI();
        });
      });
      document.getElementById('btn-toggle-clouds')?.addEventListener('click', () => {
        this.sound.playClick();
        this.globe.setClouds(!this.globe.cloudsEnabled);
        this._syncSettingsUI();
      });
      document.getElementById('btn-toggle-mute')?.addEventListener('click', () => {
        this.sound.toggleMute();
        this._syncSettingsUI();
      });

      // Create / Solo / Join
      const createBtn = document.getElementById('btn-create-room');
      createBtn?.addEventListener('click', async () => {
        createBtn.disabled = true;
        const prev = createBtn.textContent;
        createBtn.textContent = 'Ouverture…';
        try {
          await this.game.createMultiplayerRoom();
        } catch (err) {
          this.showToast(err.message || 'Impossible de créer le salon.', 'danger');
        } finally {
          createBtn.disabled = false;
          createBtn.textContent = prev;
        }
      });

      document.getElementById('btn-solo-arena')?.addEventListener('click', () => this.game.startSoloArena());

      const joinBtn = document.getElementById('btn-join-code');
      const codeInput = document.getElementById('join-code-input');
      const doJoin = async () => {
        const code = (codeInput?.value || '').trim().toUpperCase();
        if (!code) { this.showToast('Entrez un code de salon (ex : G001).', 'warn'); return; }
        joinBtn.disabled = true;
        try {
          await this.game.joinMultiplayerRoom(code);
        } catch (err) {
          this.showToast(err.message || 'Connexion échouée.', 'danger');
        } finally {
          joinBtn.disabled = false;
        }
      };
      joinBtn?.addEventListener('click', doJoin);
      codeInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });

      const copyBtn = document.getElementById('btn-copy-code');
      copyBtn?.addEventListener('click', () => {
        const code = this.game.state.code;
        if (!code) return;
        copyTextSafe(code);
        this.sound.playClick();
        copyBtn.textContent = '✓ Copié';
        this.showToast(`Code ${code} copié !`, 'success');
        setTimeout(() => { copyBtn.textContent = 'Copier'; }, 1800);
      });

      document.getElementById('btn-start-match')?.addEventListener('click', () => this.game.startMatch());
      document.getElementById('btn-leave-lobby')?.addEventListener('click', () => this.game.leaveCurrentRoom());
      document.getElementById('btn-leave-hud')?.addEventListener('click', () => this.game.leaveCurrentRoom());
      document.getElementById('btn-reset-cam')?.addEventListener('click', () => { this.sound.playClick(); this.globe.resetOverview(); });

      const collapseBtn = document.getElementById('btn-collapse-q');
      collapseBtn?.addEventListener('click', () => {
        const card = document.getElementById('question-card');
        if (!card) return;
        const c = card.classList.toggle('collapsed');
        collapseBtn.textContent = c ? 'Afficher' : 'Masquer';
      });

      document.querySelectorAll('[data-powerup]').forEach((btn) => {
        btn.addEventListener('click', () => this.game.activatePowerup(btn.dataset.powerup));
      });

      const emoteToggle = document.getElementById('btn-emote-toggle');
      const emoteDrawer = document.getElementById('emote-drawer');
      emoteToggle?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.emoteDrawerOpen = !this.emoteDrawerOpen;
        emoteDrawer.classList.toggle('hidden', !this.emoteDrawerOpen);
      });

      const nextBtn = document.getElementById('btn-reveal-next');
      nextBtn?.addEventListener('click', () => {
        this.game.readyForNextRound();
        nextBtn.disabled = true;
        nextBtn.textContent = '✓ Prêt';
      });

      document.getElementById('btn-go-rematch')?.addEventListener('click', () => this.game.startMatch());
      document.getElementById('btn-go-lobby')?.addEventListener('click', () => this.game.returnToLobbyInRoom());
      document.getElementById('btn-go-leave')?.addEventListener('click', () => this.game.leaveCurrentRoom());

      document.getElementById('photo-lightbox')?.addEventListener('click', () => {
        document.getElementById('photo-lightbox').classList.add('hidden');
      });
    }

    _bindHotkeys() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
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
          document.getElementById('photo-lightbox')?.classList.add('hidden');
          document.getElementById('hangar-modal-backdrop')?.classList.add('hidden');
          document.getElementById('settings-popover')?.classList.add('hidden');
          this.settingsOpen = false;
        }
      });
    }

    _syncSettingsUI() {
      document.querySelectorAll('#theme-pills [data-theme]').forEach((b) => {
        b.classList.toggle('active', b.dataset.theme === this.globe.themeKey);
      });
      const cBtn = document.getElementById('btn-toggle-clouds');
      if (cBtn) {
        cBtn.classList.toggle('active', this.globe.cloudsEnabled);
        cBtn.textContent = this.globe.cloudsEnabled ? 'Nuages : ON' : 'Nuages : OFF';
      }
      const mBtn = document.getElementById('btn-toggle-mute');
      if (mBtn) {
        mBtn.classList.toggle('active', !this.sound.muted);
        mBtn.textContent = this.sound.muted ? 'Son : OFF' : 'Son : ON';
      }
    }

    setNetStatus(state, text) {
      const dot = document.getElementById('net-dot');
      if (!dot) return;
      dot.classList.remove('online', 'local', 'error');
      if (state === 'ONLINE') dot.classList.add('online');
      else if (state === 'LOCAL') dot.classList.add('local');
      else if (state === 'ERROR') dot.classList.add('error');
      dot.title = text || '';
    }

    setScanProgress(pct, label) {
      const fill = document.getElementById('scan-bar-fill');
      const lbl = document.getElementById('scan-status-label');
      if (fill) fill.style.width = `${Math.max(10, pct)}%`;
      if (lbl) lbl.textContent = label;
    }

    renderDiscoveredRooms(rooms) {
      const list = document.getElementById('discovered-rooms-list');
      if (!list) return;
      if (!rooms || rooms.length === 0) {
        list.innerHTML = `<div class="empty-rooms">Aucun salon ouvert détecté pour le moment.</div>`;
        return;
      }
      list.innerHTML = rooms
        .map(
          (r) => `
          <div class="room-row">
            <div>
              <div class="room-row-name">Salon de ${escHtml(r.hostName)} <span style="color:var(--lime);font-family:var(--font-mono);font-size:13px">${escHtml(r.code)}</span></div>
              <div class="room-row-meta">${escHtml(r.mode)} • ${r.playersCount}/${r.maxPlayers} joueurs</div>
            </div>
            <button type="button" class="btn-lime" style="height:36px;font-size:15px;padding:0 14px" data-join-code="${escHtml(r.code)}" ${r.inGame || r.playersCount >= r.maxPlayers ? 'disabled' : ''}>
              ${r.inGame ? 'En cours' : 'Rejoindre'}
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
            btn.textContent = 'Rejoindre';
          }
        });
      });
    }

    updateHoverCoords() {}

    // =========================================================================
    // STATE TRANSITIONS WITH PURE 2D SCREEN WIPES!
    // =========================================================================
    onStateUpdate(state, myId) {
      const prevPhase = this.lastPhase;
      const nextPhase = state.phase;
      this.lastPhase = nextPhase;

      const applyScreens = () => {
        const show = (id, cond) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', !cond);
        };
        const inMenu = nextPhase === 'MENU';
        const inLobby = nextPhase === 'LOBBY';
        const inMatch = nextPhase === 'PLAYING' || nextPhase === 'REVEAL' || nextPhase === 'INTRO';
        const inGameOver = nextPhase === 'GAMEOVER';

        if (!inMenu) this.inJoinView = false;
        show('screen-menu', inMenu && !this.inJoinView);
        show('screen-join', inMenu && this.inJoinView);
        show('screen-lobby', inLobby);
        show('screen-hud', inMatch);
        show('screen-gameover', inGameOver);
        show('boss-border-pulse', nextPhase === 'PLAYING' && state.isBoss);
        show('btn-leave-hud', inMatch);
        show('btn-open-hangar', inMenu || inLobby);

        if (inLobby) this._renderLobby(state, myId);
        if (inMatch) this.updateScoreboardOnly(state, myId);
      };

      const shouldWipe =
        prevPhase !== nextPhase &&
        ((prevPhase === 'MENU' && nextPhase === 'LOBBY') ||
          ((prevPhase === 'LOBBY' || prevPhase === 'GAMEOVER' || prevPhase === 'PLAYING' || prevPhase === 'REVEAL') && nextPhase === 'MENU') ||
          (prevPhase === 'GAMEOVER' && nextPhase === 'LOBBY') ||
          (prevPhase === 'REVEAL' && nextPhase === 'GAMEOVER'));

      if (shouldWipe) {
        this.playScreenWipe(applyScreens);
      } else {
        applyScreens();
      }
    }

    _renderLobby(state, myId) {
      const isHost = state.hostId === myId;
      document.getElementById('lobby-room-code').textContent = state.code || '----';
      document.getElementById('btn-copy-code').classList.toggle('hidden', state.code === 'SOLO');

      const currentModeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      if (!isHost && currentModeObj) this.activeModeTab = currentModeObj.category;

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const rosterEl = document.getElementById('lobby-roster');
      const tiles = state.players.map((p) => {
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        return `
          <div class="roster-tile" style="--slot-color:${escHtml(p.color)}">
            <div class="roster-name">${escHtml(p.name)} ${p.isHost ? '<span style="color:var(--lime);font-size:11px">★</span>' : ''}</div>
            <div class="roster-sub">${escHtml(avName)}</div>
          </div>`;
      });
      const maxSlots = Math.max(state.players.length, state.settings.maxPlayers);
      for (let i = state.players.length; i < maxSlots; i++) {
        tiles.push(`<div class="roster-tile empty">Libre</div>`);
      }
      rosterEl.innerHTML = tiles.join('');

      const tabsEl = document.getElementById('lobby-mode-tabs');
      tabsEl.innerHTML = global.TBDeck.MODE_CATEGORIES.map(
        (cat) => `<button type="button" class="mode-tab ${this.activeModeTab === cat.id ? 'active' : ''}" data-cat="${cat.id}">${escHtml(cat.label)}</button>`
      ).join('');
      tabsEl.querySelectorAll('[data-cat]').forEach((b) => {
        b.addEventListener('click', () => {
          this.sound.playClick();
          this.activeModeTab = b.dataset.cat;
          this._renderLobby(state, myId);
        });
      });

      const modesEl = document.getElementById('lobby-modes-grid');
      const visibleModes = global.TBDeck.GAME_MODES.filter((m) => m.category === this.activeModeTab);
      modesEl.innerHTML = visibleModes
        .map(
          (m) => `
          <button type="button" class="mode-card ${state.settings.mode === m.id ? 'active' : ''} ${!isHost ? 'disabled' : ''}" data-mode="${m.id}">
            <div class="mode-name">${escHtml(m.name)}</div>
            <div class="mode-desc">${escHtml(m.shortDesc)}</div>
          </button>`
        )
        .join('');
      if (isHost) {
        modesEl.querySelectorAll('[data-mode]').forEach((btn) => {
          btn.addEventListener('click', () => this.game.updateSettings({ mode: btn.dataset.mode }));
        });
      }

      // Clean 4-column dropdown rules bar (zero clutter!)
      const setEl = document.getElementById('lobby-settings-grid');
      const ruleType = currentModeObj ? currentModeObj.ruleType : 'score';
      const dis = isHost ? '' : 'disabled';

      let goalSelect = '';
      if (ruleType === 'survival') {
        goalSelect = `<div>
          <span class="set-label">Points de vie</span>
          <select class="clean-select" data-sel-num="startHp" ${dis}>
            ${[4000, 6000, 10000].map((v) => `<option value="${v}" ${state.settings.startHp === v ? 'selected' : ''}>${v.toLocaleString('fr-FR')} HP</option>`).join('')}
          </select>
        </div>`;
      } else if (ruleType === 'duel') {
        goalSelect = `<div>
          <span class="set-label">Manches gagnantes</span>
          <select class="clean-select" data-sel-num="roundsToWin" ${dis}>
            ${[3, 5, 7].map((v) => `<option value="${v}" ${state.settings.roundsToWin === v ? 'selected' : ''}>Premier à ${v} manches</option>`).join('')}
          </select>
        </div>`;
      } else {
        goalSelect = `<div>
          <span class="set-label">Objectif</span>
          <select class="clean-select" data-sel-num="targetScore" ${dis}>
            ${[5000, 10000, 15000, 20000].map((v) => `<option value="${v}" ${state.settings.targetScore === v ? 'selected' : ''}>${v.toLocaleString('fr-FR')} points</option>`).join('')}
          </select>
        </div>`;
      }

      setEl.innerHTML = `
        ${goalSelect}
        <div>
          <span class="set-label">Chrono</span>
          <select class="clean-select" data-sel-num="roundDuration" ${dis}>
            ${[8, 12, 15, 20].map((v) => `<option value="${v}" ${state.settings.roundDuration === v ? 'selected' : ''}>${v} secondes</option>`).join('')}
          </select>
        </div>
        <div>
          <span class="set-label">Zone</span>
          <select class="clean-select" data-sel-str="region" ${dis}>
            ${global.TBDeck.REGION_FILTERS.map((r) => `<option value="${escHtml(r.id)}" ${state.settings.region === r.id ? 'selected' : ''}>${escHtml(r.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <span class="set-label">Options</span>
          <div class="chip-row">
            <button type="button" class="chip-btn ${state.settings.powerups ? 'active' : ''}" data-toggle="powerups" ${dis}>Pouvoirs</button>
            <button type="button" class="chip-btn ${state.settings.bossRounds ? 'active' : ''}" data-toggle="bossRounds" ${dis}>Boss</button>
            ${state.code !== 'SOLO' ? `<button type="button" class="chip-btn ${state.settings.requireApproval ? 'active' : ''}" data-toggle="requireApproval" ${dis}>Approb.</button>` : ''}
          </div>
        </div>
      `;

      if (isHost) {
        setEl.querySelectorAll('[data-sel-num]').forEach((s) => {
          s.addEventListener('change', () => this.game.updateSettings({ [s.dataset.selNum]: Number(s.value) }));
        });
        setEl.querySelectorAll('[data-sel-str]').forEach((s) => {
          s.addEventListener('change', () => this.game.updateSettings({ [s.dataset.selStr]: s.value }));
        });
        setEl.querySelectorAll('[data-toggle]').forEach((b) => {
          b.addEventListener('click', () => this.game.updateSettings({ [b.dataset.toggle]: !state.settings[b.dataset.toggle] }));
        });
      }

      document.getElementById('btn-start-match').classList.toggle('hidden', !isHost);
      document.getElementById('lobby-guest-wait').classList.toggle('hidden', isHost);
    }

    // =========================================================================
    // MINIMAL IN-GAME HUD
    // =========================================================================
    updateScoreboardOnly(state) {
      const box = document.getElementById('mini-scores');
      if (!box) return;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      const sorted = [...state.players].sort((a, b) =>
        ruleType === 'survival' ? b.hp - a.hp : ruleType === 'duel' ? b.roundWins - a.roundWins : b.score - a.score
      );

      box.innerHTML = sorted
        .map((p) => {
          const val =
            ruleType === 'survival'
              ? `${p.hp} HP`
              : ruleType === 'duel'
                ? `${p.roundWins}/${state.settings.roundsToWin}`
                : p.score.toLocaleString('fr-FR');
          return `
            <div class="mini-score-row ${!p.alive ? 'is-dead' : ''}" style="--p-color:${escHtml(p.color)}">
              <span class="mini-dot"></span>
              <span class="mini-name">${escHtml(p.name)}</span>
              <span class="mini-val">${val}</span>
              ${p.hasGuessed ? `<span class="mini-lock">✓</span>` : ''}
            </div>`;
        })
        .join('');
    }

    onRoundStart(state, myId) {
      this.onStateUpdate(state, myId);
      const q = state.question;
      const card = document.getElementById('question-card');
      const dock = document.getElementById('bottom-dock');
      document.getElementById('reveal-panel')?.classList.add('hidden');

      card.classList.remove('collapsed', 'is-hidden-up');
      card.classList.toggle('is-boss', Boolean(state.isBoss));
      dock.classList.remove('is-hidden');
      document.getElementById('btn-collapse-q').textContent = 'Masquer';

      const bossTxt = state.isBoss ? ' • <b>BOSS ×2</b>' : '';
      document.getElementById('q-meta').innerHTML = `MANCHE ${String(state.roundNum).padStart(2, '0')} • ${escHtml(q.typeLabel)}${bossTxt}`;

      const titleEl = document.getElementById('q-title');
      titleEl.textContent = q.promptTitle;
      titleEl.classList.toggle('is-riddle', q.type === 'ENIGMA' || q.promptTitle.length > 32);
      document.getElementById('q-sub').textContent = q.promptSub || '';
      document.getElementById('q-timer-num').textContent = state.roundDurationSec.toFixed(1);
      document.getElementById('q-timer-fill').style.width = '100%';
      document.getElementById('q-hint-box').classList.add('hidden');
      document.getElementById('waiting-lock-banner').classList.add('hidden');

      const mediaSlot = document.getElementById('q-media-slot');
      const neighSlot = document.getElementById('q-neighbors-slot');
      mediaSlot.innerHTML = '';
      mediaSlot.classList.add('hidden');
      neighSlot.innerHTML = '';
      neighSlot.classList.add('hidden');

      if (q.type === 'FLAG' && q.flagUrl) {
        mediaSlot.classList.remove('hidden');
        mediaSlot.innerHTML = `<img class="q-flag-img" src="${escHtml(q.flagUrl)}" alt="Drapeau" referrerpolicy="no-referrer" />`;
      } else if ((q.type === 'MONUMENT' || q.type === 'WONDER' || q.type === 'PHOTO_MYSTERE') && q.photo) {
        mediaSlot.classList.remove('hidden');
        mediaSlot.innerHTML = `
          <div class="q-photo-frame" id="q-photo-trigger">
            <img class="q-photo-img" src="${escHtml(q.photo)}" alt="Photo" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
            <span class="q-zoom-pill">🔍 Zoom</span>
          </div>`;
        document.getElementById('q-photo-trigger')?.addEventListener('click', () => this._openLightbox(q.photo));
      } else if (q.type === 'SILHOUETTE' && q.countryId) {
        mediaSlot.classList.remove('hidden');
        mediaSlot.innerHTML = `
          <div class="q-sil-frame">
            <canvas class="q-sil-canvas" id="q-silhouette-canvas" width="220" height="145"></canvas>
            <div class="radar-sweep"></div>
          </div>`;
        const cvs = document.getElementById('q-silhouette-canvas');
        if (cvs) this.globe.renderCountrySilhouette(cvs, q.countryId, q.rotDeg || 0);
      } else if (q.type === 'NEIGHBORS' && q.neighbors) {
        neighSlot.classList.remove('hidden');
        neighSlot.innerHTML = `
          <div class="q-neighbors">
            ${q.neighbors
              .map(
                (n) => `
              <div class="neighbor-chip">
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
      box.textContent = `Indice : ${question.hint}`;
      box.classList.remove('hidden');
    }

    showWaitingLockBanner(timeSec) {
      const el = document.getElementById('waiting-lock-banner');
      if (!el) return;
      el.innerHTML = `<span>✓ Verrouillé (${timeSec.toFixed(1)}s)</span><span>En attente…</span>`;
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
      if (!state.settings.powerups) { bar.classList.add('hidden'); return; }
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
        const cnt = btn.querySelector('.pu-cnt');
        if (cnt) cnt.textContent = `×${info.avail}`;
      });
    }

    onRoundReveal(state, myId, revealSec) {
      this.onStateUpdate(state, myId);
      document.getElementById('question-card')?.classList.add('is-hidden-up');
      document.getElementById('bottom-dock')?.classList.add('is-hidden');

      const q = state.question;
      const panel = document.getElementById('reveal-panel');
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

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const isSurvival = modeObj.ruleType === 'survival';
      const isDuel = modeObj.ruleType === 'duel';

      document.getElementById('reveal-rows').innerHTML = (state.revealResults || [])
        .map((r, i) => {
          const distStr = r.timedOut
            ? 'Temps écoulé'
            : r.bullseye
              ? '🎯 Bullseye (0 km)'
              : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
          return `
            <div class="reveal-row" style="--r-color:${escHtml(r.color)}">
              <div>
                <div class="reveal-pname">${escHtml(r.name)} ${r.wonRound && isDuel ? '<span style="color:var(--lime);font-size:12px">★ +1</span>' : ''}</div>
                <div class="reveal-pdist">${distStr} • ${r.timeTakenSec.toFixed(1)}s</div>
              </div>
              <div>
                <div class="reveal-ppts" id="rollup-pts-${i}">+0</div>
                ${isSurvival && r.hpDelta < 0 ? `<div class="reveal-php">${r.hpDelta} HP</div>` : ''}
              </div>
            </div>`;
        })
        .join('');

      (state.revealResults || []).forEach((r, i) => {
        const el = document.getElementById(`rollup-pts-${i}`);
        if (!el || r.points <= 0) { if (el) el.textContent = '+0'; return; }
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / 850);
          el.textContent = '+' + Math.round((1 - Math.pow(1 - p, 3)) * r.points).toLocaleString('fr-FR');
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });

      const nextBtn = document.getElementById('btn-reveal-next');
      if (nextBtn) {
        nextBtn.disabled = false;
        let rem = Math.ceil(revealSec);
        nextBtn.textContent = `Suivant (${rem}s) ▶`;
        clearInterval(this._revealCountdownInt);
        this._revealCountdownInt = setInterval(() => {
          rem -= 1;
          if (rem <= 0 || this.game.state.phase !== 'REVEAL') { clearInterval(this._revealCountdownInt); return; }
          if (!nextBtn.disabled) nextBtn.textContent = `Suivant (${rem}s) ▶`;
        }, 1000);
      }
    }

    onGameOver(state, myId) {
      this.onStateUpdate(state, myId);
      const isHost = state.hostId === myId;
      const summary = state.matchSummary || [];
      const winners = summary.filter((s) => state.winnerIds.includes(s.id));
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      document.getElementById('go-kicker').textContent = `${modeObj.name} • ${state.roundNum} MANCHES`;
      document.getElementById('go-winner').textContent =
        winners.length === 1
          ? `VICTOIRE DE ${winners[0].name}`
          : winners.length > 1
            ? `ÉGALITÉ : ${winners.map((w) => w.name).join(' & ')}`
            : 'FIN DE PARTIE';

      document.getElementById('go-table').innerHTML = summary
        .map((s, idx) => {
          const mainLbl = ruleType === 'survival' ? 'HP' : ruleType === 'duel' ? 'Manches' : 'Score';
          const mainVal =
            ruleType === 'survival'
              ? `${s.hp} HP`
              : ruleType === 'duel'
                ? `${s.roundWins}`
                : `${s.score.toLocaleString('fr-FR')}`;
          return `
            <div class="go-row" style="--g-color:${escHtml(s.color)}">
              <div class="go-rank">#${idx + 1}</div>
              <div>
                <div style="font-family:var(--font-display);font-weight:900;font-style:italic;font-size:24px;text-transform:uppercase">${escHtml(s.name)}</div>
                <div class="go-stat-lbl">${s.id === myId ? 'Vous' : 'Adversaire'}</div>
              </div>
              <div><div class="go-stat-lbl">${mainLbl}</div><div class="go-stat-val" style="color:var(--lime)">${mainVal}</div></div>
              <div><div class="go-stat-lbl">Bullseyes</div><div class="go-stat-val">${s.bullseyes}</div></div>
              <div><div class="go-stat-lbl">Meilleur tir</div><div class="go-stat-val">${s.bestDistKm == null ? '—' : s.bestDistKm === 0 ? '0 km' : `${s.bestDistKm} km`}</div></div>
              <div><div class="go-stat-lbl">Série max</div><div class="go-stat-val">🔥 ×${s.maxStreak}</div></div>
            </div>`;
        })
        .join('');

      document.getElementById('btn-go-rematch').classList.toggle('hidden', !isHost);
      document.getElementById('btn-go-lobby').classList.toggle('hidden', !isHost);
      document.getElementById('go-guest-note').classList.toggle('hidden', isHost);
    }

    triggerEMPGlitch(attackerName) {
      const ov = document.getElementById('emp-overlay');
      if (!ov) return;
      clearTimeout(this._empTimeout);
      document.getElementById('emp-attacker').textContent = `Signal brouillé par ${attackerName}…`;
      ov.classList.remove('hidden');
      this._empTimeout = setTimeout(() => ov.classList.add('hidden'), 3400);
    }

    showSubtleNotice(text, colorHex) {
      const stack = document.getElementById('subtle-notice-stack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = 'subtle-notice';
      el.style.setProperty('--n-color', colorHex || '#B8FF00');
      el.textContent = text;
      stack.prepend(el);
      while (stack.children.length > 2) stack.lastElementChild.remove();
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.35s'; setTimeout(() => el.remove(), 380); }, 2600);
    }

    showBroadcastEmote(senderName, senderColor, emote) {
      const layer = document.getElementById('emote-pop-layer');
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'emote-pop';
      el.style.setProperty('--em-accent', emote.accent);
      el.innerHTML = `
        <span style="font-size:22px;color:${escHtml(emote.accent)}">${escHtml(emote.icon)}</span>
        <div>
          <div class="emote-pop-title">${escHtml(emote.label)}</div>
          <div class="emote-pop-sender" style="color:${escHtml(senderColor)}">${escHtml(senderName)}</div>
        </div>`;
      layer.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.35s'; setTimeout(() => el.remove(), 380); }, 2600);
    }

    showToast(message, variant = 'success') {
      const stack = document.getElementById('toast-stack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = `toast-item ${variant}`;
      el.textContent = message;
      stack.appendChild(el);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.35s'; setTimeout(() => el.remove(), 380); }, 3600);
    }

    showApprovalPopup(playerId, profile) {
      const host = document.getElementById('approval-container');
      if (!host) return;
      const box = document.createElement('div');
      box.className = 'approval-popup';
      box.innerHTML = `
        <div class="set-label" style="margin-bottom:6px;color:var(--lime)">Demande d'accès</div>
        <div style="font-size:15.5px;font-weight:700;margin-bottom:14px">${escHtml(profile?.name || 'Un joueur')} souhaite rejoindre le salon.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button type="button" class="btn-lime" style="height:38px;font-size:15px" data-act="yes">Accepter</button>
          <button type="button" class="nav-pill" style="justify-content:center" data-act="no">Refuser</button>
        </div>`;
      host.appendChild(box);
      box.querySelector('[data-act="yes"]').addEventListener('click', () => { this.game.approveJoinRequest(playerId, true); box.remove(); });
      box.querySelector('[data-act="no"]').addEventListener('click', () => { this.game.approveJoinRequest(playerId, false); box.remove(); });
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
