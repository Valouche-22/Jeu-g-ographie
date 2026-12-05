// ============================================================================
// TERRA BREAKER 3D v5 PRIME — LoL Worlds / LEC Live TV Broadcast UI Controller
// Interactive 360° 3D Hangar, Mini 3D Pilot Emblem, TV Top Scoreboard,
// Screen-Change Broadcast Wipes, Live 3D VS Showdown & Replay Accuracy Graph!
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
      this.miniShipViewer = null;
      this.vfx = null;
      this._vsViewers = [];
      this.activeModeTab = 'popular';
      this.lastPhase = 'MENU';
      this.emoteDrawerOpen = false;
      this.settingsOpen = false;
      this._empTimeout = null;
      this._revealCountdownInt = null;
      this._vsTimers = [];
    }

    bind({ game, globe, sound }) {
      this.game = game;
      this.globe = globe;
      this.sound = sound;

      // High-detail 3-Point Studio 3D Spacecraft Viewers (Interactive Hangar + Live Menu Badge!)
      if (global.TBShips && global.TBShips.StudioShipViewer) {
        this.hangarViewer = new global.TBShips.StudioShipViewer(
          document.getElementById('avatar-preview-stage'),
          { size: 270, interactive: true, pedestal: true }
        );
        this.miniShipViewer = new global.TBShips.StudioShipViewer(
          document.getElementById('pilot-mini-3d'),
          { size: 62, interactive: false, pedestal: false }
        );
      }

      if (global.TBVFX) {
        this.vfx = new global.TBVFX.EsportVFX(document.getElementById('vfx-esport-canvas'));
      }

      this._renderPilotCustomizers();
      this.syncProfileInputs(game.profile);
      this._renderEmoteDrawer();
      this._bindDOMEvents();
      this._bindHotkeys();
      this._syncSettingsUI();
    }

    _renderPilotCustomizers() {
      const avRow = document.getElementById('avatar-chips');
      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      if (avRow) {
        avRow.innerHTML = models
          .map((a) => `<button type="button" class="pill-opt" data-avatar="${a.id}">${escHtml(a.name)}</button>`)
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
      if (nameInput && document.activeElement !== nameInput) {
        nameInput.value = profile.name || '';
      }
      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const avObj = models.find((a) => a.id === profile.avatar) || models[0];
      const displayName = profile.name && profile.name.trim() ? profile.name.trim() : 'PILOTE';

      const pillName = document.getElementById('pilot-pill-name');
      const pillSub = document.getElementById('pilot-pill-sub');
      const pilotPlate = document.getElementById('pilot-plate');
      if (pillName) pillName.textContent = displayName;
      if (pillSub) pillSub.textContent = avObj.name;
      if (pilotPlate) pilotPlate.style.setProperty('--pilot-color', profile.color || '#E6C167');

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

      if (this.hangarViewer) this.hangarViewer.setShip(profile.avatar || 'interceptor', profile.color || '#CCFF00');
      if (this.miniShipViewer) this.miniShipViewer.setShip(profile.avatar || 'interceptor', profile.color || '#CCFF00');
    }

    _renderEmoteDrawer() {
      const drawer = document.getElementById('emote-drawer');
      if (!drawer) return;
      drawer.innerHTML = global.TBGame.EMOTES.map(
        (em, idx) => `
        <button type="button" class="emote-btn" data-emote="${em.id}">
          <span class="emote-lbl" style="color:${em.accent}">${escHtml(em.icon)} ${escHtml(em.label)}</span>
          <span style="font-family:var(--font-mono);font-size:9px;color:var(--ink-dim)">[${idx + 1}]</span>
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
      const hangarModal = document.getElementById('hangar-modal-backdrop');
      const openHangar = () => {
        this.sound.playClick();
        hangarModal.classList.remove('hidden');
      };
      const closeHangar = () => {
        this.sound.playClick();
        hangarModal.classList.add('hidden');
      };
      document.getElementById('btn-open-hangar')?.addEventListener('click', openHangar);
      document.getElementById('btn-close-hangar')?.addEventListener('click', closeHangar);
      document.getElementById('btn-save-hangar')?.addEventListener('click', closeHangar);
      hangarModal?.addEventListener('click', (e) => { if (e.target === hangarModal) closeHangar(); });

      const nameInput = document.getElementById('player-name-input');
      nameInput?.addEventListener('input', () => {
        this.game.updateProfile({ name: nameInput.value });
        this.syncProfileInputs(this.game.profile);
      });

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

      const createBtn = document.getElementById('btn-create-room');
      createBtn?.addEventListener('click', async () => {
        createBtn.disabled = true;
        const prev = createBtn.textContent;
        createBtn.textContent = 'OUVERTURE…';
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
        if (!code) {
          this.showToast('Entrez un code de salon (ex : G001).', 'warn');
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
      joinBtn?.addEventListener('click', doJoin);
      codeInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') doJoin(); });

      const copyBtn = document.getElementById('btn-copy-code');
      copyBtn?.addEventListener('click', () => {
        const code = this.game.state.code;
        if (!code) return;
        copyTextSafe(code);
        this.sound.playClick();
        copyBtn.textContent = '✓ COPIÉ';
        this.showToast(`Code ${code} copié !`, 'success');
        setTimeout(() => { copyBtn.textContent = 'Copier'; }, 1800);
      });

      document.getElementById('btn-start-match')?.addEventListener('click', () => this.game.startMatch());
      document.getElementById('btn-leave-lobby')?.addEventListener('click', () => this.game.leaveCurrentRoom());
      document.getElementById('btn-leave-hud')?.addEventListener('click', () => this.game.leaveCurrentRoom());
      document.getElementById('btn-reset-cam')?.addEventListener('click', () => {
        this.sound.playClick();
        this.globe.resetOverview();
      });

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
        nextBtn.textContent = '✓ PRÊT';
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
              <div class="room-row-name">${escHtml(r.hostName)} <span style="color:var(--gold);font-family:var(--font-mono);font-size:13px">[${escHtml(r.code)}]</span></div>
              <div class="room-row-meta">${escHtml(r.mode)} • ${r.playersCount}/${r.maxPlayers} joueurs</div>
            </div>
            <button type="button" class="btn-gold" style="height:34px;font-size:14px;padding:0 12px" data-join-code="${escHtml(r.code)}" ${r.inGame || r.playersCount >= r.maxPlayers ? 'disabled' : ''}>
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
    // STATE TRANSITIONS WITH BREATHTAKING TV SCREEN-CHANGE BROADCAST WIPES!!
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

        show('screen-menu', inMenu);
        show('screen-lobby', inLobby);
        show('tv-ticker-bar', inMenu || inLobby);
        show('screen-hud', inMatch);
        show('screen-gameover', inGameOver);
        show('boss-border-pulse', nextPhase === 'PLAYING' && state.isBoss);
        show('btn-leave-hud', inMatch);

        if (inLobby) this._renderLobby(state, myId);
        if (inMatch) this.updateScoreboardOnly(state, myId);
        if (!inGameOver && this.vfx) this.vfx.setVictoryCelebration(false);
      };

      // Fire Championship TV Broadcast Screen Wipe on major screen changes!
      if (this.vfx && prevPhase !== nextPhase) {
        if (prevPhase === 'MENU' && nextPhase === 'LOBBY') {
          this.sound.playStinger(false);
          this.vfx.playScreenTransition({
            label: state.code === 'SOLO' ? 'SOLO ARENA' : `SALON ${state.code}`,
            sub: 'DÉPLOIEMENT OFFICIEL',
            color: '#E6C167',
            onMidpoint: applyScreens
          });
          return;
        }
        if ((prevPhase === 'LOBBY' || prevPhase === 'GAMEOVER' || prevPhase === 'PLAYING' || prevPhase === 'REVEAL') && nextPhase === 'MENU') {
          this.sound.playStinger(false);
          this.vfx.playScreenTransition({
            label: 'TERRA BREAKER',
            sub: 'STUDIO PRINCIPAL',
            color: '#E6C167',
            onMidpoint: applyScreens
          });
          return;
        }
        if (prevPhase === 'GAMEOVER' && nextPhase === 'LOBBY') {
          this.sound.playStinger(false);
          this.vfx.playScreenTransition({
            label: 'RETOUR SALON',
            sub: 'NOUVELLE RENCONTRE',
            color: '#00F0FF',
            onMidpoint: applyScreens
          });
          return;
        }
      }

      applyScreens();
    }

    _renderLobby(state, myId) {
      const isHost = state.hostId === myId;
      document.getElementById('lobby-room-code').textContent = state.code || '----';
      document.getElementById('btn-copy-code').classList.toggle('hidden', state.code === 'SOLO');

      const currentModeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      if (!isHost && currentModeObj) this.activeModeTab = currentModeObj.category;

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const rosterEl = document.getElementById('lobby-roster');
      const slots = state.players.map((p) => {
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        return `
          <div class="roster-slot" style="--slot-color:${escHtml(p.color)}">
            <div>
              <div class="roster-name">${escHtml(p.name)} ${p.id === myId ? '<span style="color:var(--ink-dim);font-size:12px">(Vous)</span>' : ''}</div>
              <div class="roster-sub">${escHtml(avName)}</div>
            </div>
            ${p.isHost ? '<span class="host-badge">HÔTE</span>' : '<span class="roster-sub" style="color:var(--volt)">PRÊT</span>'}
          </div>`;
      });
      const maxSlots = Math.max(state.players.length, state.settings.maxPlayers);
      for (let i = state.players.length; i < maxSlots; i++) {
        slots.push(`<div class="roster-slot empty">PLACE ${i + 1} — EN ATTENTE D'UN ADVERSAIRE…</div>`);
      }
      rosterEl.innerHTML = slots.join('');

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
          <button type="button" class="mode-card ${state.settings.mode === m.id ? 'active' : ''} ${!isHost ? 'disabled' : ''}" data-mode="${m.id}" style="--mode-accent:${m.accent}">
            <span class="mode-tag">${escHtml(m.tag)}</span>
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

      const setEl = document.getElementById('lobby-settings-grid');
      const ruleType = currentModeObj ? currentModeObj.ruleType : 'score';
      const dis = isHost ? '' : 'disabled';

      let goalHtml = '';
      if (ruleType === 'survival') {
        goalHtml = `<div>
          <span class="set-label">Points de vie</span>
          <div class="pill-group">
            ${[4000, 6000, 10000].map((v) => `<button type="button" class="pill-opt ${state.settings.startHp === v ? 'active' : ''}" data-set="startHp" data-val="${v}" ${dis}>${v / 1000}K HP</button>`).join('')}
          </div>
        </div>`;
      } else if (ruleType === 'duel') {
        goalHtml = `<div>
          <span class="set-label">Manches gagnantes</span>
          <div class="pill-group">
            ${[3, 5, 7].map((v) => `<button type="button" class="pill-opt ${state.settings.roundsToWin === v ? 'active' : ''}" data-set="roundsToWin" data-val="${v}" ${dis}>BO${v * 2 - 1} (${v})</button>`).join('')}
          </div>
        </div>`;
      } else {
        goalHtml = `<div>
          <span class="set-label">Objectif score</span>
          <div class="pill-group">
            ${[5000, 10000, 15000, 20000].map((v) => `<button type="button" class="pill-opt ${state.settings.targetScore === v ? 'active' : ''}" data-set="targetScore" data-val="${v}" ${dis}>${v / 1000}K</button>`).join('')}
          </div>
        </div>`;
      }

      setEl.innerHTML = `
        ${goalHtml}
        <div>
          <span class="set-label">Chrono / manche</span>
          <div class="pill-group">
            ${[8, 12, 15, 20].map((v) => `<button type="button" class="pill-opt ${state.settings.roundDuration === v ? 'active' : ''}" data-set="roundDuration" data-val="${v}" ${dis}>${v}s</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="set-label">Zone du monde</span>
          <select id="lobby-region-select" class="select-clean" ${dis}>
            ${global.TBDeck.REGION_FILTERS.map((r) => `<option value="${escHtml(r.id)}" ${state.settings.region === r.id ? 'selected' : ''}>${escHtml(r.label)}</option>`).join('')}
          </select>
        </div>
        <div>
          <span class="set-label">Difficulté</span>
          <div class="pill-group">
            ${global.TBDeck.DIFF_FILTERS.map((d) => `<button type="button" class="pill-opt ${state.settings.difficulty === d.id ? 'active' : ''}" data-set-str="difficulty" data-val="${d.id}" ${dis}>${escHtml(d.label)}</button>`).join('')}
          </div>
        </div>
        ${state.code !== 'SOLO' ? `
        <div>
          <span class="set-label">Joueurs max</span>
          <div class="pill-group">
            ${[2, 3, 4, 5].map((v) => `<button type="button" class="pill-opt ${state.settings.maxPlayers === v ? 'active' : ''}" data-set="maxPlayers" data-val="${v}" ${dis}>${v}</button>`).join('')}
          </div>
        </div>` : ''}
        <div>
          <span class="set-label">Options</span>
          <div class="pill-group">
            <button type="button" class="pill-opt ${state.settings.powerups ? 'active' : ''}" data-toggle="powerups" ${dis}>Pouvoirs</button>
            <button type="button" class="pill-opt ${state.settings.bossRounds ? 'active' : ''}" data-toggle="bossRounds" ${dis}>Boss ×2</button>
            ${state.code !== 'SOLO' ? `<button type="button" class="pill-opt ${state.settings.requireApproval ? 'active' : ''}" data-toggle="requireApproval" ${dis}>Approbation</button>` : ''}
          </div>
        </div>
      `;

      if (isHost) {
        setEl.querySelectorAll('[data-set]').forEach((b) => {
          b.addEventListener('click', () => this.game.updateSettings({ [b.dataset.set]: Number(b.dataset.val) }));
        });
        setEl.querySelectorAll('[data-set-str]').forEach((b) => {
          b.addEventListener('click', () => this.game.updateSettings({ [b.dataset.setStr]: b.dataset.val }));
        });
        setEl.querySelectorAll('[data-toggle]').forEach((b) => {
          b.addEventListener('click', () => this.game.updateSettings({ [b.dataset.toggle]: !state.settings[b.dataset.toggle] }));
        });
        document.getElementById('lobby-region-select')?.addEventListener('change', (e) => {
          this.game.updateSettings({ region: e.target.value });
        });
      }

      document.getElementById('btn-start-match').classList.toggle('hidden', !isHost);
      document.getElementById('lobby-guest-wait').classList.toggle('hidden', isHost);
    }

    // =========================================================================
    // AUTHENTIC LoL WORLDS / LEC TELEVISION SCOREBOARD (TOP CENTER!)
    // =========================================================================
    updateScoreboardOnly(state, myId) {
      const wrap = document.getElementById('tv-scoreboard-wrap');
      if (!wrap) return;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      const prevTimerTxt = document.getElementById('tv-crest-timer')?.textContent || state.roundDurationSec.toFixed(1);
      const roundLabel = state.isBoss ? `BOSS M${String(state.roundNum).padStart(2, '0')}` : `MANCHE ${String(state.roundNum).padStart(2, '0')}`;

      const formatVal = (p) => {
        if (ruleType === 'survival') return `${p.hp.toLocaleString('fr-FR')} HP`;
        if (ruleType === 'duel') return `${p.roundWins} — ${state.settings.roundsToWin}`;
        return `${p.score.toLocaleString('fr-FR')}`;
      };
      const formatPct = (p) => {
        if (ruleType === 'survival') return Math.max(0, Math.min(100, (p.hp / (p.maxHp || 6000)) * 100));
        if (ruleType === 'duel') return Math.max(0, Math.min(100, (p.roundWins / (state.settings.roundsToWin || 5)) * 100));
        return Math.max(0, Math.min(100, (p.score / (state.settings.targetScore || 10000)) * 100));
      };
      const renderPipsOrBar = (p) => {
        if (ruleType === 'duel') {
          const total = state.settings.roundsToWin || 5;
          let pips = '';
          for (let i = 0; i < total; i++) {
            pips += `<span class="tv-pip ${i < p.roundWins ? 'filled' : ''}"></span>`;
          }
          return `<div class="tv-pips">${pips}</div>`;
        }
        return `<div class="tv-pbar"><div class="tv-pbar-fill" style="width:${formatPct(p)}%"></div></div>`;
      };

      const renderWing = (p, side) => `
        <div class="tv-team-wing ${side} ${!p.alive ? 'is-dead' : ''}" style="--p-color:${escHtml(p.color)}">
          <div class="tv-wing-row">
            <span class="tv-pname">${escHtml(p.name)} ${p.streak >= 2 ? `<span style="color:var(--gold);font-size:14px">🔥${p.streak}</span>` : ''}</span>
            <div style="display:flex;align-items:center;gap:6px">
              ${p.hasGuessed ? `<span class="tv-lock-tag">✓ PRÊT</span>` : ''}
              ${!p.alive ? `<span class="tv-lock-tag" style="background:var(--crimson);color:#fff">KO</span>` : ''}
              <span class="tv-pscore">${formatVal(p)}</span>
            </div>
          </div>
          ${renderPipsOrBar(p)}
        </div>`;

      const centerCrest = `
        <div class="tv-center-crest">
          <div class="tv-crest-round">${escHtml(roundLabel)}</div>
          <div id="tv-crest-timer" class="tv-crest-timer">${escHtml(prevTimerTxt)}</div>
        </div>`;

      if (state.players.length === 2) {
        // Classic Iconic LoL Worlds Blue vs Red TV Broadcast Header!
        wrap.innerHTML = `<div class="tv-scoreboard">${renderWing(state.players[0], 'left')}${centerCrest}${renderWing(state.players[1], 'right')}</div>`;
      } else if (state.players.length === 1) {
        wrap.innerHTML = `<div class="tv-scoreboard">${renderWing(state.players[0], 'left')}${centerCrest}</div>`;
      } else {
        // 3–5 Players Championship FFA Header!
        const sorted = [...state.players].sort((a, b) =>
          ruleType === 'survival' ? b.hp - a.hp : ruleType === 'duel' ? b.roundWins - a.roundWins : b.score - a.score
        );
        wrap.innerHTML = `
          <div class="tv-scoreboard">${centerCrest}</div>
          <div class="tv-multi-row">
            ${sorted
              .map(
                (p) => `
              <div class="tv-mini-card" style="--p-color:${escHtml(p.color)};opacity:${p.alive ? 1 : 0.4}">
                <div class="tv-wing-row">
                  <span style="font-family:var(--font-display);font-weight:900;font-size:16px;text-transform:uppercase">${escHtml(p.name)}</span>
                  <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${escHtml(p.color)}">${p.hasGuessed ? '✓ ' : ''}${formatVal(p)}</span>
                </div>
                <div class="tv-pbar" style="height:3px;margin-top:4px"><div class="tv-pbar-fill" style="width:${formatPct(p)}%"></div></div>
              </div>`
              )
              .join('')}
          </div>`;
      }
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

      const diffInfo = global.TBDeck.DIFF_LABELS[q.diff] || global.TBDeck.DIFF_LABELS[1];
      document.getElementById('q-cat-tag').textContent = q.typeLabel;
      const diffEl = document.getElementById('q-diff-tag');
      diffEl.textContent = `${diffInfo.label} ${diffInfo.mult}`;
      diffEl.style.color = diffInfo.color;
      document.getElementById('q-boss-tag').classList.toggle('hidden', !state.isBoss);

      const titleEl = document.getElementById('q-title');
      titleEl.textContent = q.promptTitle;
      titleEl.classList.toggle('is-riddle', q.type === 'ENIGMA' || q.promptTitle.length > 32);
      document.getElementById('q-sub').textContent = q.promptSub || '';

      const crestTimer = document.getElementById('tv-crest-timer');
      if (crestTimer) {
        crestTimer.textContent = state.roundDurationSec.toFixed(1);
        crestTimer.classList.remove('urgent', 'cryo');
      }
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
        mediaSlot.innerHTML = `<div class="q-flag-frame"><img class="q-flag-img" src="${escHtml(q.flagUrl)}" alt="Drapeau" referrerpolicy="no-referrer" /></div>`;
      } else if ((q.type === 'MONUMENT' || q.type === 'WONDER' || q.type === 'PHOTO_MYSTERE') && q.photo) {
        mediaSlot.classList.remove('hidden');
        mediaSlot.innerHTML = `
          <div class="q-photo-frame" id="q-photo-trigger">
            <img class="q-photo-img" src="${escHtml(q.photo)}" alt="Photo" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
            <span class="q-zoom-pill">🔍 ZOOM</span>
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
      el.innerHTML = `<span>✓ TIR VERROUILLÉ (${timeSec.toFixed(1)}s)</span><span>EN ATTENTE DES ADVERSAIRES…</span>`;
      el.classList.remove('hidden');
    }

    updateRoundTimer(remainSec, pct, cryoActive) {
      const numEl = document.getElementById('tv-crest-timer');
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
        const cnt = btn.querySelector('.pu-cnt');
        if (cnt) cnt.textContent = `×${info.avail}`;
      });
    }

    onRoundReveal(state, myId, revealSec) {
      this.onStateUpdate(state, myId);
      if (this.vfx) this.vfx.playReplayCut();

      document.getElementById('question-card')?.classList.add('is-hidden-up');
      document.getElementById('bottom-dock')?.classList.add('is-hidden');
      const crestTimer = document.getElementById('tv-crest-timer');
      if (crestTimer) {
        crestTimer.textContent = 'REPLAY';
        crestTimer.classList.remove('urgent', 'cryo');
      }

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

      const rowsEl = document.getElementById('reveal-rows');
      const maxPts = Math.max(1000, ...(state.revealResults || []).map((r) => r.points));

      rowsEl.innerHTML = (state.revealResults || [])
        .map((r, i) => {
          const distStr = r.timedOut
            ? 'Temps écoulé'
            : r.bullseye
              ? '🎯 BULLSEYE (0 km)'
              : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
          const barPct = r.timedOut ? 0 : r.bullseye ? 100 : Math.max(4, Math.min(96, Math.round((r.points / maxPts) * 100)));
          return `
            <div class="reveal-row" style="--r-color:${escHtml(r.color)}">
              <div>
                <div class="reveal-pname">${escHtml(r.name)} ${r.wonRound && isDuel ? '<span style="color:var(--gold);font-size:12px">★ +1</span>' : ''}</div>
                <div class="reveal-pdist">${distStr} • ${r.timeTakenSec.toFixed(1)}s</div>
              </div>
              <div class="reveal-graph-track">
                <div class="reveal-graph-bar" data-bar-pct="${barPct}" id="rgraph-${i}"></div>
              </div>
              <div>
                <div class="reveal-ppts" id="rollup-pts-${i}">+0</div>
                ${isSurvival && r.hpDelta < 0 ? `<div class="reveal-php">${r.hpDelta} HP</div>` : ''}
              </div>
            </div>`;
        })
        .join('');

      // Animate LoL-style Accuracy Graph Bars + Count-Up Score Rollers!
      requestAnimationFrame(() => {
        (state.revealResults || []).forEach((r, i) => {
          const bar = document.getElementById(`rgraph-${i}`);
          if (bar) bar.style.width = bar.dataset.barPct + '%';

          const el = document.getElementById(`rollup-pts-${i}`);
          if (!el || r.points <= 0) {
            if (el) el.textContent = '+0';
            return;
          }
          const t0 = performance.now();
          const dur = 950;
          const step = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = '+' + Math.round(eased * r.points).toLocaleString('fr-FR');
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      });

      const nextBtn = document.getElementById('btn-reveal-next');
      if (nextBtn) {
        nextBtn.disabled = false;
        let rem = Math.ceil(revealSec);
        nextBtn.textContent = `Suivant (${rem}s) ▶`;
        clearInterval(this._revealCountdownInt);
        this._revealCountdownInt = setInterval(() => {
          rem -= 1;
          if (rem <= 0 || this.game.state.phase !== 'REVEAL') {
            clearInterval(this._revealCountdownInt);
            return;
          }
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

      document.getElementById('go-kicker').textContent = `GRANDES FINALES // ${modeObj.name} • ${state.roundNum} MANCHES`;
      document.getElementById('go-winner').textContent =
        winners.length === 1
          ? `CHAMPION : ${winners[0].name}`
          : winners.length > 1
            ? `ÉGALITÉ : ${winners.map((w) => w.name).join(' & ')}`
            : 'FIN DE RENCONTRE';

      document.getElementById('go-table').innerHTML = summary
        .map((s, idx) => {
          const mainLbl = ruleType === 'survival' ? 'HP Restants' : ruleType === 'duel' ? 'Manches' : 'Score Final';
          const mainVal =
            ruleType === 'survival'
              ? `${s.hp} HP`
              : ruleType === 'duel'
                ? `${s.roundWins} victoires`
                : `${s.score.toLocaleString('fr-FR')} pts`;
          return `
            <div class="go-row" style="--g-color:${escHtml(s.color)}">
              <div class="go-rank">#${idx + 1}</div>
              <div>
                <div style="font-family:var(--font-display);font-weight:900;font-style:italic;font-size:26px;text-transform:uppercase">${escHtml(s.name)}</div>
                <div class="go-stat-lbl">${s.id === myId ? 'Vous' : 'Adversaire'}</div>
              </div>
              <div><div class="go-stat-lbl">${mainLbl}</div><div class="go-stat-val" style="color:var(--gold-bright)">${mainVal}</div></div>
              <div><div class="go-stat-lbl">Bullseyes</div><div class="go-stat-val">${s.bullseyes}</div></div>
              <div><div class="go-stat-lbl">Meilleur tir</div><div class="go-stat-val">${s.bestDistKm == null ? '—' : s.bestDistKm === 0 ? '0 km' : `${s.bestDistKm} km`}</div></div>
              <div><div class="go-stat-lbl">Série max</div><div class="go-stat-val">🔥 ×${s.maxStreak}</div></div>
            </div>`;
        })
        .join('');

      document.getElementById('btn-go-rematch').classList.toggle('hidden', !isHost);
      document.getElementById('btn-go-lobby').classList.toggle('hidden', !isHost);
      document.getElementById('go-guest-note').classList.toggle('hidden', isHost);

      if (this.vfx) {
        const winColor = winners.length > 0 ? winners[0].color : '#E6C167';
        this.vfx.setVictoryCelebration(true, winColor);
      }
    }

    // =========================================================================
    // 60FPS TV ESPORT STINGERS, LIVE 3D VS SHOWDOWN & FINISHERS
    // =========================================================================
    playStinger(mainText, kickerText, isSpecial = false) {
      if (this.vfx) this.vfx.playStinger({ mainText, kickerText, isSpecial });
      if (this.globe && this.globe.triggerShake) {
        setTimeout(() => this.globe.triggerShake(isSpecial ? 0.045 : 0.025, 0.34), 460);
      }
    }

    _disposeVsViewers() {
      for (const v of this._vsViewers) v.dispose();
      this._vsViewers = [];
    }

    playVersusIntro({ players, settings }) {
      const ov = document.getElementById('versus-overlay');
      if (!ov) return;
      this._vsTimers.forEach((t) => clearTimeout(t));
      this._vsTimers = [];
      this._disposeVsViewers();

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === settings.mode);
      const regObj = global.TBDeck.REGION_FILTERS.find((r) => r.id === settings.region);
      document.getElementById('vs-kicker').textContent =
        settings.region && settings.region !== 'ALL'
          ? `DIFFUSION OFFICIELLE // ${regObj?.label.toUpperCase()}`
          : 'DIFFUSION OFFICIELLE // EN DIRECT';
      document.getElementById('vs-mode-title').textContent = modeObj ? modeObj.name : settings.mode.toUpperCase();

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const parts = [];
      players.forEach((p, idx) => {
        if (idx > 0) parts.push(`<div class="vs-sep">VS</div>`);
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        parts.push(`
          <div class="vs-card" style="--vs-color:${escHtml(p.color)};animation-delay:${0.2 + idx * 0.15}s">
            <div class="vs-ship-stage" id="vs-ship-${idx}"></div>
            <div class="vs-card-ship" style="color:${escHtml(p.color)}">${escHtml(avName)}</div>
            <div class="vs-card-name">${escHtml(p.name)}</div>
          </div>`);
      });
      document.getElementById('vs-roster-row').innerHTML = parts.join('');

      // Mount LIVE 3-Point Studio Sculpted 3D Spacecraft inside EVERY player card!
      if (global.TBShips && global.TBShips.StudioShipViewer) {
        players.forEach((p, idx) => {
          const holder = document.getElementById(`vs-ship-${idx}`);
          if (!holder) return;
          const viewer = new global.TBShips.StudioShipViewer(holder, { size: 150, interactive: false, pedestal: true });
          viewer.setShip(p.avatar || 'interceptor', p.color || '#E6C167');
          this._vsViewers.push(viewer);
        });
      }

      if (this.vfx) {
        const cols = players.length >= 2 ? [players[0].color, players[1].color] : [players[0]?.color || '#E6C167', '#FF2A3C'];
        this.vfx.playVersusFx(cols);
      }
      if (this.globe && this.globe.playWarpEntry) this.globe.playWarpEntry();

      const cdEl = document.getElementById('vs-countdown');
      cdEl.textContent = '';
      ov.classList.remove('hidden');

      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '3'; }, 1800));
      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '2'; }, 2500));
      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '1'; }, 3200));
      this._vsTimers.push(
        setTimeout(() => {
          ov.classList.add('hidden');
          this._disposeVsViewers();
        }, 3980)
      );
    }

    flashImpactBanner(title, sub, colorHex) {
      if (this.vfx) {
        const style = String(title || '').includes('K.O') ? 'ko' : 'bullseye';
        this.vfx.playFinisher({ title, sub, color: colorHex || '#E6C167', style });
      }
      if (this.globe && this.globe.triggerShake) this.globe.triggerShake(0.05, 0.45);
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
      el.style.setProperty('--n-color', colorHex || '#E6C167');
      el.textContent = text;
      stack.prepend(el);
      while (stack.children.length > 2) stack.lastElementChild.remove();
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.4s';
        setTimeout(() => el.remove(), 420);
      }, 2800);
    }

    showBroadcastEmote(senderName, senderColor, emote) {
      if (this.vfx) this.vfx.spawnEmoteBurst(emote.accent);
      const layer = document.getElementById('emote-pop-layer');
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'emote-pop';
      el.style.setProperty('--em-accent', emote.accent);
      el.innerHTML = `
        <span style="font-size:24px;color:${escHtml(emote.accent)}">${escHtml(emote.icon)}</span>
        <div>
          <div class="emote-pop-title">${escHtml(emote.label)}</div>
          <div class="emote-pop-sender" style="color:${escHtml(senderColor)}">${escHtml(senderName)}</div>
        </div>`;
      layer.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.35s';
        setTimeout(() => el.remove(), 380);
      }, 2800);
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
        el.style.transition = 'opacity 0.35s';
        setTimeout(() => el.remove(), 380);
      }, 3800);
    }

    showApprovalPopup(playerId, profile) {
      const host = document.getElementById('approval-container');
      if (!host) return;
      const box = document.createElement('div');
      box.className = 'approval-popup';
      box.innerHTML = `
        <div class="set-label" style="margin-bottom:6px">Demande de participation</div>
        <div style="font-size:16px;font-weight:700;margin-bottom:14px">${escHtml(profile?.name || 'Un joueur')} souhaite rejoindre le salon.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button type="button" class="btn-gold" style="height:38px;font-size:15px" data-act="yes">Accepter</button>
          <button type="button" class="tv-btn" style="justify-content:center" data-act="no">Refuser</button>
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
