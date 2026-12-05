// ============================================================================
// TERRA BREAKER 3D v3 — Clean Broadcast UI Controller
// Handles 3D Hangar modal, Settings popover, 3-Tab 12-Mode Lobby, Focused HUD,
// Slow Choreographed Esport Stingers, VERSUS 3-2-1 Intro & Score Roll-Up.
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

  class AvatarPreview3D {
    constructor(containerEl) {
      this.container = containerEl;
      if (!containerEl || typeof THREE === 'undefined') return;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 10);
      this.camera.position.set(0, 0.22, 0.54);
      this.camera.lookAt(0, 0, 0);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(200, 200);
      containerEl.prepend(this.renderer.domElement);

      const amb = new THREE.AmbientLight(0xffffff, 1.5);
      const dir = new THREE.DirectionalLight(0xfff6e5, 1.3);
      dir.position.set(2, 3, 2);
      this.scene.add(amb, dir);

      this.mesh = null;
      this._tick();
    }

    setAvatar(type, colorHex) {
      if (!this.scene) return;
      if (this.mesh) this.scene.remove(this.mesh);
      this.mesh = global.TBGlobe.buildAvatarMesh(type, colorHex);
      this.mesh.scale.setScalar(1.9);
      this.scene.add(this.mesh);
    }

    _tick() {
      requestAnimationFrame(() => this._tick());
      if (this.mesh) {
        this.mesh.rotation.y += 0.015;
        this.mesh.rotation.x = Math.sin(performance.now() * 0.0014) * 0.2;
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
      this.vfx = null;
      this._vsPreviewRenderers = [];
      this.activeModeTab = 'popular';
      this.emoteDrawerOpen = false;
      this.settingsOpen = false;
      this._empTimeout = null;
      this._revealCountdownInt = null;
      this._stingerTimeout = null;
      this._impactTimeout = null;
      this._vsTimers = [];
    }

    bind({ game, globe, sound }) {
      this.game = game;
      this.globe = globe;
      this.sound = sound;

      this.avatarPreview = new AvatarPreview3D(document.getElementById('avatar-preview-stage'));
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
      if (avRow) {
        avRow.innerHTML = global.TBGlobe.AVATAR_MODELS.map(
          (a) => `<button type="button" class="pill-opt" data-avatar="${a.id}" title="${escHtml(a.desc)}">${escHtml(a.name)}</button>`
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
      const displayName = profile.name && profile.name.trim() ? profile.name.trim() : 'Définir un pseudo…';
      const pillName = document.getElementById('pilot-pill-name');
      const pillSub = document.getElementById('pilot-pill-sub');
      const pillDot = document.getElementById('pilot-pill-dot');
      const avObj = global.TBGlobe.AVATAR_MODELS.find((a) => a.id === profile.avatar) || global.TBGlobe.AVATAR_MODELS[0];

      if (pillName) pillName.textContent = displayName;
      if (pillSub) pillSub.textContent = `Vaisseau : ${avObj.name}`;
      if (pillDot) {
        pillDot.style.setProperty('--pilot-color', profile.color || '#CCFF00');
        pillDot.textContent = (displayName[0] || 'P').toUpperCase();
      }

      document.querySelectorAll('#avatar-chips [data-avatar]').forEach((b) => {
        b.classList.toggle('active', b.dataset.avatar === profile.avatar);
      });
      document.querySelectorAll('#color-swatches [data-color]').forEach((b) => {
        b.classList.toggle('active', b.dataset.color === profile.color);
      });
      const avLabel = document.getElementById('avatar-stage-label');
      if (avLabel) avLabel.textContent = avObj.name;
      if (this.avatarPreview) {
        this.avatarPreview.setAvatar(profile.avatar || 'interceptor', profile.color || '#CCFF00');
      }
    }

    _renderEmoteDrawer() {
      const drawer = document.getElementById('emote-drawer');
      if (!drawer) return;
      drawer.innerHTML = global.TBGame.EMOTES.map(
        (em, idx) => `
        <button type="button" class="emote-btn" data-emote="${em.id}">
          <span class="emote-lbl" style="color:${em.accent}">${escHtml(em.icon)} ${escHtml(em.label)}</span>
          <span style="font-size:10px;color:var(--ink-dim)">[${idx + 1}]</span>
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
      // Hangar 3D Modal open/close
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
      hangarModal?.addEventListener('click', (e) => {
        if (e.target === hangarModal) closeHangar();
      });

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

      // Create Room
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

      // Solo Arena
      document.getElementById('btn-solo-arena')?.addEventListener('click', () => this.game.startSoloArena());

      // Join by code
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

      // Copy code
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
      document.getElementById('btn-reset-cam')?.addEventListener('click', () => {
        this.sound.playClick();
        this.globe.resetOverview();
      });

      // Collapse question dock
      const collapseBtn = document.getElementById('btn-collapse-q');
      collapseBtn?.addEventListener('click', () => {
        const card = document.getElementById('question-card');
        if (!card) return;
        const c = card.classList.toggle('collapsed');
        collapseBtn.textContent = c ? 'Afficher' : 'Masquer';
      });

      // Powerups
      document.querySelectorAll('[data-powerup]').forEach((btn) => {
        btn.addEventListener('click', () => this.game.activatePowerup(btn.dataset.powerup));
      });

      // Emotes drawer
      const emoteToggle = document.getElementById('btn-emote-toggle');
      const emoteDrawer = document.getElementById('emote-drawer');
      emoteToggle?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.emoteDrawerOpen = !this.emoteDrawerOpen;
        emoteDrawer.classList.toggle('hidden', !this.emoteDrawerOpen);
      });

      // Reveal next
      const nextBtn = document.getElementById('btn-reveal-next');
      nextBtn?.addEventListener('click', () => {
        this.game.readyForNextRound();
        nextBtn.disabled = true;
        nextBtn.textContent = '✓ Prêt';
      });

      // Game Over buttons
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

    // =========================================================================
    // NETWORK & ROOM DISCOVERY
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
              <div class="room-row-name">Salon de ${escHtml(r.hostName)} <span style="color:var(--volt);font-family:var(--font-mono)">[${escHtml(r.code)}]</span></div>
              <div class="room-row-meta">${escHtml(r.mode)} • ${r.playersCount}/${r.maxPlayers} joueurs</div>
            </div>
            <button type="button" class="btn-volt" style="height:34px;font-size:14px;padding:0 12px" data-join-code="${escHtml(r.code)}" ${r.inGame || r.playersCount >= r.maxPlayers ? 'disabled' : ''}>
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

    updateHoverCoords() {
      // Intentionally kept clean (no noisy coordinate telemetry spam during gameplay!)
    }

    // =========================================================================
    // STATE TRANSITIONS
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
      show('screen-lobby', inLobby);
      show('screen-hud', inMatch);
      show('screen-gameover', inGameOver);
      show('boss-border-pulse', state.phase === 'PLAYING' && state.isBoss);
      show('btn-leave-hud', inMatch);

      if (inLobby) this._renderLobby(state, myId);
      if (inMatch) this.updateScoreboardOnly(state, myId);
      if (!inGameOver && this.vfx) this.vfx.setVictoryCelebration(false);
    }

    _renderLobby(state, myId) {
      const isHost = state.hostId === myId;
      document.getElementById('lobby-room-code').textContent = state.code || '----';
      document.getElementById('btn-copy-code').classList.toggle('hidden', state.code === 'SOLO');

      // Sync active tab to selected mode's category if guest
      const currentModeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      if (!isHost && currentModeObj) this.activeModeTab = currentModeObj.category;

      // Roster
      const rosterEl = document.getElementById('lobby-roster');
      const slots = state.players.map(
        (p) => `
        <div class="roster-slot" style="--slot-color:${escHtml(p.color)}">
          <div>
            <div class="roster-name">${escHtml(p.name)} ${p.id === myId ? '<span style="color:var(--ink-dim);font-size:12px">(Vous)</span>' : ''}</div>
            <div class="roster-sub">${escHtml((p.avatar || 'interceptor').toUpperCase())}</div>
          </div>
          ${p.isHost ? '<span class="host-badge">HÔTE</span>' : '<span class="roster-sub">Prêt</span>'}
        </div>`
      );
      const maxSlots = Math.max(state.players.length, state.settings.maxPlayers);
      for (let i = state.players.length; i < maxSlots; i++) {
        slots.push(`<div class="roster-slot empty">Place ${i + 1} — En attente d'un joueur…</div>`);
      }
      rosterEl.innerHTML = slots.join('');

      // 3-Tab Mode Category Bar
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

      // 4 Clean Mode Cards for active tab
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

      // Settings Strip
      const setEl = document.getElementById('lobby-settings-grid');
      const ruleType = currentModeObj ? currentModeObj.ruleType : 'score';
      const dis = isHost ? '' : 'disabled';

      let goalHtml = '';
      if (ruleType === 'survival') {
        goalHtml = `<div>
          <span class="set-label">Points de vie</span>
          <div class="pill-group">
            ${[4000, 6000, 10000].map((v) => `<button type="button" class="pill-opt ${state.settings.startHp === v ? 'active' : ''}" data-set="startHp" data-val="${v}" ${dis}>${v / 1000}k HP</button>`).join('')}
          </div>
        </div>`;
      } else if (ruleType === 'duel') {
        goalHtml = `<div>
          <span class="set-label">Manches gagnantes</span>
          <div class="pill-group">
            ${[3, 5, 7].map((v) => `<button type="button" class="pill-opt ${state.settings.roundsToWin === v ? 'active' : ''}" data-set="roundsToWin" data-val="${v}" ${dis}>${v} victoires</button>`).join('')}
          </div>
        </div>`;
      } else {
        goalHtml = `<div>
          <span class="set-label">Objectif de points</span>
          <div class="pill-group">
            ${[5000, 10000, 15000, 20000].map((v) => `<button type="button" class="pill-opt ${state.settings.targetScore === v ? 'active' : ''}" data-set="targetScore" data-val="${v}" ${dis}>${v / 1000}k</button>`).join('')}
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
    // FOCUSED IN-GAME HUD
    // =========================================================================
    updateScoreboardOnly(state, myId) {
      const sb = document.getElementById('broadcast-scoreboard');
      if (!sb) return;
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      const sorted = [...state.players].sort((a, b) =>
        ruleType === 'survival'
          ? b.hp - a.hp || b.score - a.score
          : ruleType === 'duel'
            ? b.roundWins - a.roundWins || b.score - a.score
            : b.score - a.score
      );

      sb.innerHTML = sorted
        .map((p) => {
          let pct = 0, valTxt = '', goalTxt = '';
          if (ruleType === 'survival') {
            pct = Math.max(0, Math.min(100, (p.hp / (p.maxHp || 6000)) * 100));
            valTxt = `${p.hp.toLocaleString('fr-FR')} HP`;
            goalTxt = `Zone ×${state.zoneMult}`;
          } else if (ruleType === 'duel') {
            pct = Math.max(0, Math.min(100, (p.roundWins / (state.settings.roundsToWin || 5)) * 100));
            valTxt = `${p.roundWins} / ${state.settings.roundsToWin}`;
            goalTxt = 'manches';
          } else {
            pct = Math.max(0, Math.min(100, (p.score / (state.settings.targetScore || 10000)) * 100));
            valTxt = `${p.score.toLocaleString('fr-FR')} pts`;
            goalTxt = `/ ${state.settings.targetScore / 1000}k`;
          }
          return `
            <div class="sb-card ${p.id === myId ? 'is-me' : ''} ${!p.alive ? 'is-dead' : ''}" style="--p-color:${escHtml(p.color)}">
              <div class="sb-row-top">
                <span class="sb-name">${escHtml(p.name)}</span>
                <div class="sb-status">
                  ${p.streak >= 2 ? `<span style="color:var(--gold)">🔥${p.streak}</span>` : ''}
                  ${p.hasGuessed ? `<span class="sb-lock-dot">✓</span>` : ''}
                  ${!p.alive ? `<span style="color:var(--magenta)">KO</span>` : ''}
                </div>
              </div>
              <div class="sb-val"><span>${valTxt}</span><small>${goalTxt}</small></div>
              <div class="sb-progress"><div class="sb-progress-fill" style="width:${pct}%"></div></div>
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

      const diffInfo = global.TBDeck.DIFF_LABELS[q.diff] || global.TBDeck.DIFF_LABELS[1];
      document.getElementById('q-round-tag').textContent = `MANCHE ${String(state.roundNum).padStart(2, '0')}`;
      document.getElementById('q-cat-tag').textContent = q.typeLabel;
      const diffEl = document.getElementById('q-diff-tag');
      diffEl.textContent = `${diffInfo.label} ${diffInfo.mult}`;
      diffEl.style.color = diffInfo.color;
      document.getElementById('q-boss-tag').classList.toggle('hidden', !state.isBoss);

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
        mediaSlot.innerHTML = `<div class="q-flag-frame"><img class="q-flag-img" src="${escHtml(q.flagUrl)}" alt="Drapeau" referrerpolicy="no-referrer" /></div>`;
      } else if ((q.type === 'MONUMENT' || q.type === 'WONDER' || q.type === 'PHOTO_MYSTERE') && q.photo) {
        mediaSlot.classList.remove('hidden');
        mediaSlot.innerHTML = `
          <div class="q-photo-frame" id="q-photo-trigger">
            <img class="q-photo-img" src="${escHtml(q.photo)}" alt="Photo" referrerpolicy="no-referrer" onerror="this.style.display='none'" />
            <span class="q-zoom-pill">🔍 Agrandir</span>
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
      el.innerHTML = `<span>✓ Réponse verrouillée (${timeSec.toFixed(1)}s)</span><span>En attente des autres…</span>`;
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
        const cnt = btn.querySelector('.pu-cnt');
        if (cnt) cnt.textContent = `×${info.avail}`;
      });
    }

    onRoundReveal(state, myId, revealSec) {
      this.onStateUpdate(state, myId);
      // Gracefully hide Question Card & Bottom Dock so 100% of the 3D Globe shines!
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

      const rowsEl = document.getElementById('reveal-rows');
      rowsEl.innerHTML = (state.revealResults || [])
        .map((r, i) => {
          const distStr = r.timedOut
            ? 'Temps écoulé'
            : r.bullseye
              ? '🎯 Bullseye (0 km)'
              : `${Math.round(r.distKm).toLocaleString('fr-FR')} km`;
          return `
            <div class="reveal-row" style="--r-color:${escHtml(r.color)}">
              <div>
                <div class="reveal-pname">${escHtml(r.name)} ${r.wonRound && isDuel ? '<span style="color:var(--volt);font-size:12px">★ +1 MANCHE</span>' : ''}</div>
                <div class="reveal-pdist">${distStr} • ${r.timeTakenSec.toFixed(1)}s</div>
              </div>
              <div>
                <div class="reveal-ppts" data-rollup="${r.points}" id="rollup-pts-${i}">+0</div>
                ${isSurvival && r.hpDelta < 0 ? `<div class="reveal-php">${r.hpDelta} HP</div>` : ''}
              </div>
            </div>`;
        })
        .join('');

      // Smooth broadcast score count-up animation!
      (state.revealResults || []).forEach((r, i) => {
        const el = document.getElementById(`rollup-pts-${i}`);
        if (!el || r.points <= 0) {
          if (el) el.textContent = '+0';
          return;
        }
        const t0 = performance.now();
        const dur = 850;
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = '+' + Math.round(eased * r.points).toLocaleString('fr-FR');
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

      document.getElementById('go-kicker').textContent = `${modeObj.name} • ${state.roundNum} MANCHES`;
      document.getElementById('go-winner').textContent =
        winners.length === 1
          ? `VICTOIRE DE ${winners[0].name}`
          : winners.length > 1
            ? `ÉGALITÉ : ${winners.map((w) => w.name).join(' & ')}`
            : 'PARTIE TERMINÉE';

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
                <div style="font-family:var(--font-display);font-weight:900;font-size:24px;text-transform:uppercase">${escHtml(s.name)}</div>
                <div class="go-stat-lbl">${s.id === myId ? 'Vous' : 'Adversaire'}</div>
              </div>
              <div><div class="go-stat-lbl">${mainLbl}</div><div class="go-stat-val" style="color:var(--volt)">${mainVal}</div></div>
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
        const winColor = winners.length > 0 ? winners[0].color : '#CCFF00';
        this.vfx.setVictoryCelebration(true, winColor);
      }
    }

    // =========================================================================
    // AAA 60FPS ESPORT BROADCAST VFX (STINGERS, 3D VS SHOWDOWN, FINISHERS)
    // =========================================================================
    playStinger(mainText, kickerText, isSpecial = false) {
      if (this.vfx) {
        this.vfx.playStinger({ mainText, kickerText, isSpecial });
      }
      if (this.globe && this.globe.triggerShake) {
        setTimeout(() => this.globe.triggerShake(isSpecial ? 0.045 : 0.025, 0.34), 460);
      }
    }

    _disposeVsRenderers() {
      for (const r of this._vsPreviewRenderers) {
        r.stopped = true;
        try { r.renderer.dispose(); } catch {}
      }
      this._vsPreviewRenderers = [];
    }

    playVersusIntro({ players, settings }) {
      const ov = document.getElementById('versus-overlay');
      if (!ov) return;
      this._vsTimers.forEach((t) => clearTimeout(t));
      this._vsTimers = [];
      this._disposeVsRenderers();

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === settings.mode);
      const regObj = global.TBDeck.REGION_FILTERS.find((r) => r.id === settings.region);
      document.getElementById('vs-kicker').textContent =
        settings.region && settings.region !== 'ALL' ? `ARÈNE EN DIRECT // ${regObj?.label.toUpperCase()}` : 'ARÈNE EN DIRECT';
      document.getElementById('vs-mode-title').textContent = modeObj ? modeObj.name : settings.mode.toUpperCase();

      const parts = [];
      players.forEach((p, idx) => {
        if (idx > 0) parts.push(`<div class="vs-sep">VS</div>`);
        parts.push(`
          <div class="vs-card" style="--vs-color:${escHtml(p.color)};animation-delay:${0.2 + idx * 0.14}s">
            <div class="vs-ship-stage" id="vs-ship-${idx}"></div>
            <div class="vs-card-ship" style="color:${escHtml(p.color)}">${escHtml((p.avatar || 'interceptor').toUpperCase())}</div>
            <div class="vs-card-name">${escHtml(p.name)}</div>
          </div>`);
      });
      document.getElementById('vs-roster-row').innerHTML = parts.join('');

      // Mount live spinning 3D spacecraft inside EVERY player's VS card!
      if (typeof THREE !== 'undefined') {
        players.forEach((p, idx) => {
          const holder = document.getElementById(`vs-ship-${idx}`);
          if (!holder) return;
          const scene = new THREE.Scene();
          const cam = new THREE.PerspectiveCamera(34, 1, 0.1, 10);
          cam.position.set(0, 0.22, 0.56);
          cam.lookAt(0, 0, 0);
          const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(118, 118);
          holder.appendChild(renderer.domElement);
          scene.add(new THREE.AmbientLight(0xffffff, 1.55));
          const dl = new THREE.DirectionalLight(0xfff6e5, 1.35);
          dl.position.set(2, 3, 2);
          scene.add(dl);
          const mesh = global.TBGlobe.buildAvatarMesh(p.avatar || 'interceptor', p.color || '#CCFF00');
          mesh.scale.setScalar(1.95);
          scene.add(mesh);
          const entry = { renderer, stopped: false };
          this._vsPreviewRenderers.push(entry);
          const spin = () => {
            if (entry.stopped) return;
            requestAnimationFrame(spin);
            mesh.rotation.y += 0.025;
            mesh.rotation.x = Math.sin(performance.now() * 0.002 + idx) * 0.24;
            renderer.render(scene, cam);
          };
          spin();
        });
      }

      // Launch 60fps Plasma Rift VFX + Deep-Space 3D Globe Warp Dolly!
      if (this.vfx) {
        const cols = players.length >= 2 ? [players[0].color, players[1].color] : [players[0]?.color || '#CCFF00', '#FF462A'];
        this.vfx.playVersusFx(cols);
      }
      if (this.globe && this.globe.playWarpEntry) {
        this.globe.playWarpEntry();
      }

      const cdEl = document.getElementById('vs-countdown');
      cdEl.textContent = '';
      ov.classList.remove('hidden');

      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '3'; }, 1800));
      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '2'; }, 2500));
      this._vsTimers.push(setTimeout(() => { cdEl.textContent = '1'; }, 3200));
      this._vsTimers.push(
        setTimeout(() => {
          ov.classList.add('hidden');
          this._disposeVsRenderers();
        }, 3980)
      );
    }

    flashImpactBanner(title, sub, colorHex) {
      if (this.vfx) {
        const style = String(title || '').includes('K.O') ? 'ko' : 'bullseye';
        this.vfx.playFinisher({ title, sub, color: colorHex || '#CCFF00', style });
      }
      if (this.globe && this.globe.triggerShake) {
        this.globe.triggerShake(0.05, 0.45);
      }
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
      el.style.setProperty('--n-color', colorHex || '#CCFF00');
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
        <div class="set-label" style="margin-bottom:6px;color:var(--volt)">Demande de participation</div>
        <div style="font-size:16px;font-weight:700;margin-bottom:14px">${escHtml(profile?.name || 'Un joueur')} souhaite rejoindre le salon.</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <button type="button" class="btn-volt" style="height:38px;font-size:15px" data-act="yes">Accepter</button>
          <button type="button" class="btn-ghost" data-act="no">Refuser</button>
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
