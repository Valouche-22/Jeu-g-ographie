// ============================================================================
// TERRA BREAKER 3D v7 — Clean Broadcast UI Controller + GSAP 60fps Motion
// Asymmetric full-Earth Home, 1-click Pilot & 3D Ship card, smart GPU-paused
// StudioShipViewers, and silky GPU-composited Esport animations.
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
      this.motion = global.TBMotion ? new global.TBMotion.EsportMotion() : null;
      this.victory3d = null;
      this.valoEngine = null;
      this.demoVictoryActive = false;
      this._secretCodeBuf = '';
      this.homeShipViewer = null;
      this.hangarViewer = null;
      this._vsViewers = [];
      this.activeModeTab = 'all';
      this.inJoinView = false;
      this.hangarOpen = false;
      this.passportOpen = false;
      this.passportRegion = 'ALL';
      this.lastPhase = 'MENU';
      this.emoteDrawerOpen = false;
      this.settingsOpen = false;
      this._empTimeout = null;
      this._revealCountdownInt = null;
    }

    bind({ game, globe, sound }) {
      this.game = game;
      this.globe = globe;
      this.sound = sound;

      if (global.TBVictory3D && global.TBVictory3D.VictoryCinematicEngine) {
        this.victory3d = new global.TBVictory3D.VictoryCinematicEngine(
          document.getElementById('victory-3d-stage')
        );
      }

      if (global.TBLobby3D && global.TBLobby3D.LobbyStage3D) {
        this.lobby3d = new global.TBLobby3D.LobbyStage3D(document.getElementById('lobby-3d-stage'));
      }
      if (global.TBValorant3D && global.TBValorant3D.ValorantEngine) {
        this.valoEngine = new global.TBValorant3D.ValorantEngine(document.getElementById('screen-valorant'), sound);
      }
      if (global.TBLol3D && global.TBLol3D.LolEngine) {
        this.lolEngine = new global.TBLol3D.LolEngine(document.getElementById('screen-lol'), sound);
      }
      this.casierViewMode = 'pilot';
      this.casierTab = 'pilot';

      if (global.TBShips && global.TBShips.StudioShipViewer) {
        const homeStage = document.getElementById('home-ship-stage');
        if (homeStage) {
          this.homeShipViewer = new global.TBShips.StudioShipViewer(homeStage, {
            size: 96,
            interactive: false,
            pedestal: false
          });
        }
        const hangarStage = document.getElementById('avatar-preview-stage');
        if (hangarStage) {
          this.hangarViewer = new global.TBShips.StudioShipViewer(hangarStage, {
            size: 300,
            interactive: true,
            pedestal: true
          });
          // Pause hidden Hangar renderer until opened (keeps animations locked at 60fps!)
          this.hangarViewer.setPaused(true);
        }
      }

      this._renderPilotCustomizers();
      this.syncProfileInputs(game.profile);
      this._renderEmoteDrawer();
      this._bindDOMEvents();
      this._bindHotkeys();
      this._syncSettingsUI();
      this._syncDailyCard();
      this.updatePassportBadge(game.getPassport ? game.getPassport() : null);
      this._syncGlobeHomeFraming(true);

      // Gentle entrance for Home panel
      if (this.motion) {
        this.motion.animatePanelIn(document.getElementById('screen-menu'));
      }
    }

    _syncViewerPower() {
      const onHome = this.lastPhase === 'MENU' && !this.inJoinView && !this.hangarOpen && !this.passportOpen && !this.demoVictoryActive;
      const inLobby3D = this.lastPhase === 'LOBBY' && !this.hangarOpen && !this.passportOpen && !this.demoVictoryActive;
      if (this.homeShipViewer) this.homeShipViewer.setPaused(!onHome);
      if (this.hangarViewer) this.hangarViewer.setPaused(!this.hangarOpen || this.demoVictoryActive);
      if (this.lobby3d) this.lobby3d.setPaused(!inLobby3D);
    }

    _syncGlobeHomeFraming(immediateDist = false) {
      if (!this.globe || !this.globe.setViewShift) return;
      const onHome = this.lastPhase === 'MENU' && !this.inJoinView;
      if (onHome) {
        this.globe.setViewShift(0.20, immediateDist ? 7.45 : 7.45);
      } else {
        this.globe.setViewShift(0);
      }
    }

    // =========================================================================
    // 60FPS TWITCH / BROADCAST ESPORT STINGER SWEEPS (GSAP 3)
    // =========================================================================
    playScreenWipe(onMidpoint, label = 'TERRA BREAKER') {
      this.sound.playStinger(false);
      if (this.motion) {
        this.motion.playScreenWipe(onMidpoint, label);
      } else if (onMidpoint) {
        onMidpoint();
      }
    }

    playStinger(mainText, kickerText, isSpecial = false, onMidpoint = null) {
      if (this.motion) {
        this.motion.playRoundStinger(mainText, kickerText, isSpecial, onMidpoint);
      } else if (onMidpoint) {
        onMidpoint();
      }
      return true;
    }

    playReplayStinger(onMidpoint = null, onComplete = null) {
      this.sound.playStinger(false);
      if (this.motion) {
        this.motion.playReplayStinger(onMidpoint, onComplete);
      } else {
        if (onMidpoint) onMidpoint();
        if (onComplete) onComplete();
      }
    }

    flashImpactBanner(title, sub, colorHex) {
      if (this.motion) {
        this.motion.playImpactBanner(title, sub, colorHex);
      }
    }

    _disposeVsViewers() {
      for (const v of this._vsViewers) v.dispose();
      this._vsViewers = [];
    }

    playVersusIntro({ players, settings }) {
      this._disposeVsViewers();
      const rosterEl = document.getElementById('esv-roster');
      if (!rosterEl) return;

      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === settings.mode);
      const regObj = global.TBDeck.REGION_FILTERS.find((r) => r.id === settings.region);
      const modeTitle =
        (modeObj ? modeObj.name : settings.mode.toUpperCase()) +
        (settings.region && settings.region !== 'ALL' ? ` — ${regObj?.label.toUpperCase()}` : '');

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const parts = [];
      players.forEach((p, idx) => {
        if (idx > 0) {
          parts.push(`<div class="esv-vs-wrap"><div class="esv-vs-diamond"></div><div class="esv-vs-pulse"></div><div class="esv-vs">VS</div></div>`);
        }
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        parts.push(`
          <div class="esv-plate" style="--vs-color:${escHtml(p.color)}">
            <div class="esv-plate-sheen"></div>
            <div class="esv-ship-mini" id="vs-ship-${idx}"></div>
            <div class="esv-plate-info">
              <div class="esv-name">${escHtml(p.name)}</div>
              <div class="esv-ship">${escHtml(avName)}</div>
            </div>
          </div>`);
      });
      rosterEl.innerHTML = parts.join('');

      if (global.TBShips && global.TBShips.StudioShipViewer) {
        players.forEach((p, idx) => {
          const holder = document.getElementById(`vs-ship-${idx}`);
          if (!holder) return;
          const viewer = new global.TBShips.StudioShipViewer(holder, { size: 66, interactive: false, pedestal: false });
          viewer.setShip(p.avatar || 'interceptor', p.color || '#CCFF00', p);
          this._vsViewers.push(viewer);
        });
      }

      if (this.motion) {
        this.motion.playVersusIntro({
          players,
          modeTitle,
          onDone: () => this._disposeVsViewers()
        });
      }
    }

    // =========================================================================
    // 1-CLICK PILOT, 3D ACCESSORIES & SHIP CASIER (HOME + 360° CASIER + LOBBY)
    // =========================================================================
    _renderPilotCustomizers() {
      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;

      const avRow = document.getElementById('avatar-chips');
      if (avRow) {
        avRow.innerHTML = models
          .map((a) => `<button type="button" class="ship-opt-btn" data-avatar="${a.id}">${escHtml(a.name)}</button>`)
          .join('');
        avRow.querySelectorAll('[data-avatar]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.casierViewMode = 'ship';
            this.game.updateProfile({ avatar: btn.dataset.avatar });
            this.syncProfileInputs(this.game.profile);
          });
        });
      }

      // 10 Sculpted 3D Pilot Skins + 22 Custom 3D Accessories
      if (global.TBPilots) {
        const bindOptGrid = (elId, items, field) => {
          const el = document.getElementById(elId);
          if (!el) return;
          el.innerHTML = items
            .map(
              (it) => `
              <button type="button" class="casier-opt-btn" data-${field}="${it.id}" title="${escHtml(it.desc || it.name)}">
                <span class="casier-opt-ico">${it.icon}</span>
                <span>${escHtml(it.name)}</span>
              </button>`
            )
            .join('');
          el.querySelectorAll(`[data-${field}]`).forEach((btn) => {
            btn.addEventListener('click', () => {
              this.sound.playClick();
              this.casierViewMode = 'pilot';
              this.game.updateProfile({ [field]: btn.dataset[field] });
              this.syncProfileInputs(this.game.profile);
            });
          });
        };

        bindOptGrid('pilot-skins-grid', global.TBPilots.PILOT_SKINS, 'pilot');
        bindOptGrid('pilot-hats-grid', global.TBPilots.PILOT_HATS, 'hat');
        bindOptGrid('pilot-glasses-grid', global.TBPilots.PILOT_GLASSES, 'glasses');
        bindOptGrid('pilot-backs-grid', global.TBPilots.PILOT_BACKS, 'back');
      }

      // Casier Category Tabs (Pilote / Accessoires / Vaisseau)
      document.querySelectorAll('[data-casier-tab]').forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
          this.sound.playClick();
          this._setCasierTab(tabBtn.dataset.casierTab);
        });
      });

      // 360° Preview Mode Pills (Pilote 3D / Dans le Vaisseau / Danse)
      document.getElementById('btn-stage-pilot')?.addEventListener('click', () => {
        this.sound.playClick();
        this.casierViewMode = 'pilot';
        this.syncProfileInputs(this.game.profile);
      });
      document.getElementById('btn-stage-ship')?.addEventListener('click', () => {
        this.sound.playClick();
        this.casierViewMode = 'ship';
        this.syncProfileInputs(this.game.profile);
      });
      document.getElementById('btn-stage-dance')?.addEventListener('click', () => {
        this.sound.playClick();
        if (this.casierViewMode !== 'pilot') {
          this.casierViewMode = 'pilot';
          this.syncProfileInputs(this.game.profile);
        }
        if (this.hangarViewer && this.hangarViewer.triggerPilotEmote) {
          this.hangarViewer.triggerPilotEmote('dance');
        }
      });

      // Fun Random Combo Generator!
      document.getElementById('btn-random-pilot')?.addEventListener('click', () => {
        if (!global.TBPilots) return;
        this.sound.playClick();
        const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
        this.casierViewMode = 'pilot';
        this.game.updateProfile({
          pilot: pick(global.TBPilots.PILOT_SKINS).id,
          hat: pick(global.TBPilots.PILOT_HATS).id,
          glasses: pick(global.TBPilots.PILOT_GLASSES).id,
          back: pick(global.TBPilots.PILOT_BACKS).id,
          avatar: pick(models).id,
          color: pick(global.TBGlobe.PLAYER_COLORS).hex
        });
        this.syncProfileInputs(this.game.profile);
        if (this.hangarViewer && this.hangarViewer.triggerPilotEmote) {
          this.hangarViewer.triggerPilotEmote('cheer');
        }
      });

      const bindSwatches = (containerId, cls) => {
        const el = document.getElementById(containerId);
        if (!el) return;
        el.innerHTML = global.TBGlobe.PLAYER_COLORS.map(
          (c) => `<button type="button" class="${cls}" data-color="${c.hex}" style="background:${c.hex}" title="${escHtml(c.name)}"></button>`
        ).join('');
        el.querySelectorAll('[data-color]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.sound.playClick();
            this.game.updateProfile({ color: btn.dataset.color });
            this.syncProfileInputs(this.game.profile);
          });
        });
      };

      bindSwatches('color-swatches', 'color-swatch');
      bindSwatches('home-color-swatches', 'mini-swatch');
    }

    _setCasierTab(tabId) {
      this.casierTab = tabId || 'pilot';
      document.querySelectorAll('[data-casier-tab]').forEach((b) => {
        b.classList.toggle('active', b.dataset.casierTab === this.casierTab);
      });
      ['pilot', 'acc', 'ship'].forEach((k) => {
        document.getElementById(`casier-panel-${k}`)?.classList.toggle('hidden', k !== this.casierTab);
      });
      this.casierViewMode = this.casierTab === 'ship' ? 'ship' : 'pilot';
      this.syncProfileInputs(this.game.profile);
    }

    syncProfileInputs(profile) {
      const modalName = document.getElementById('player-name-input');
      const homeName = document.getElementById('home-name-input');
      if (modalName && document.activeElement !== modalName) modalName.value = profile.name || '';
      if (homeName && document.activeElement !== homeName) homeName.value = profile.name || '';

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const avObj = models.find((a) => a.id === profile.avatar) || models[0];
      const skins = (global.TBPilots && global.TBPilots.PILOT_SKINS) || [];
      const skinObj = skins.find((s) => s.id === (profile.pilot || 'astronaut')) || skins[0];
      const displayName = profile.name && profile.name.trim() ? profile.name.trim() : 'Pilote';
      const color = profile.color || '#CCFF00';

      const navName = document.getElementById('nav-player-name');
      const navDot = document.getElementById('nav-color-dot');
      if (navName) navName.textContent = displayName;
      if (navDot) navDot.style.background = color;

      // Update Pilot XP Level & Rank Badges (Home + Salon)
      if (global.TBGame && global.TBGame.getRankInfo) {
        const rk = global.TBGame.getRankInfo(profile.xp || 0);
        const xpLvl = document.getElementById('home-xp-lvl');
        const xpFill = document.getElementById('home-xp-fill');
        const lobXp = document.getElementById('lobby-xp-pill');
        if (xpLvl) xpLvl.textContent = `NIV. ${rk.level} • ${rk.rank}`;
        if (xpFill) xpFill.style.width = `${rk.pct}%`;
        if (lobXp) lobXp.textContent = `★ NIV. ${rk.level} • ${rk.rank}`;
      }

      const homeShipName = document.getElementById('home-ship-name');
      if (homeShipName) {
        homeShipName.textContent = skinObj ? `${skinObj.icon} ${skinObj.name} • ${avObj.name}` : avObj.name;
      }

      document.querySelectorAll('#avatar-chips [data-avatar]').forEach((b) => {
        b.classList.toggle('active', b.dataset.avatar === profile.avatar);
      });
      document.querySelectorAll('#pilot-skins-grid [data-pilot]').forEach((b) => {
        b.classList.toggle('active', b.dataset.pilot === (profile.pilot || 'astronaut'));
      });
      document.querySelectorAll('#pilot-hats-grid [data-hat]').forEach((b) => {
        b.classList.toggle('active', b.dataset.hat === (profile.hat || 'none'));
      });
      document.querySelectorAll('#pilot-glasses-grid [data-glasses]').forEach((b) => {
        b.classList.toggle('active', b.dataset.glasses === (profile.glasses || 'none'));
      });
      document.querySelectorAll('#pilot-backs-grid [data-back]').forEach((b) => {
        b.classList.toggle('active', b.dataset.back === (profile.back || 'none'));
      });
      document.querySelectorAll('#color-swatches [data-color], #home-color-swatches [data-color]').forEach((b) => {
        b.classList.toggle('active', b.dataset.color === color);
      });

      document.getElementById('btn-stage-pilot')?.classList.toggle('active', this.casierViewMode === 'pilot');
      document.getElementById('btn-stage-ship')?.classList.toggle('active', this.casierViewMode === 'ship');

      const avLabel = document.getElementById('avatar-stage-label');
      const avDesc = document.getElementById('avatar-desc');
      if (avLabel) {
        avLabel.textContent =
          this.casierViewMode === 'pilot' && skinObj
            ? `${skinObj.icon} ${skinObj.name}`
            : avObj.name;
      }
      if (avDesc) avDesc.textContent = avObj.desc || '';

      const pilotCfg = {
        pilot: profile.pilot || 'astronaut',
        hat: profile.hat || 'none',
        glasses: profile.glasses || 'none',
        back: profile.back || 'none',
        color
      };
      if (this.homeShipViewer) this.homeShipViewer.setShip(profile.avatar || 'interceptor', color, pilotCfg);
      if (this.hangarViewer) {
        if (this.casierViewMode === 'pilot' && this.hangarViewer.setPilot) {
          this.hangarViewer.setPilot(pilotCfg);
        } else {
          this.hangarViewer.setShip(profile.avatar || 'interceptor', color, pilotCfg);
        }
      }
      // Refresh 3D Fortnite Lobby immediately if player edits their pilot inside the Lobby!
      if (this.lastPhase === 'LOBBY' && this.game && this.game.state && this.lobby3d) {
        this.lobby3d.syncSquad(this.game.state.players, this.game.net.myId);
      }
    }

    _openHangar() {
      const hangarModal = document.getElementById('hangar-modal-backdrop');
      if (!hangarModal) return;
      this.sound.playClick();
      this.hangarOpen = true;
      hangarModal.classList.remove('hidden');
      this._syncViewerPower();
      if (this.motion) this.motion.animateModalIn(document.getElementById('hangar-modal-card'));
    }

    _closeHangar() {
      const hangarModal = document.getElementById('hangar-modal-backdrop');
      if (!hangarModal || !this.hangarOpen) return;
      this.sound.playClick();
      this.hangarOpen = false;
      hangarModal.classList.add('hidden');
      this._syncViewerPower();
    }

    // =========================================================================
    // NEW v18.0 : DAILY CHALLENGE CARD & 197-COUNTRY WORLD PASSPORT MODAL
    // =========================================================================
    _syncDailyCard() {
      const dateLbl = document.getElementById('daily-date-lbl');
      const bestEl = document.getElementById('daily-best-badge');
      if (!this.game) return;
      const key = global.TBDeck && global.TBDeck.getTodayKey ? global.TBDeck.getTodayKey() : new Date().toISOString().slice(0, 10);
      if (dateLbl) {
        try {
          const d = new Date(key + 'T12:00:00');
          dateLbl.textContent = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }).toUpperCase();
        } catch {
          dateLbl.textContent = key;
        }
      }
      if (bestEl && this.game.getDailyRecord) {
        const rec = this.game.getDailyRecord(key);
        if (rec && rec.score != null) {
          bestEl.textContent = `Record : ${Number(rec.score).toLocaleString('fr-FR')} pts ${rec.emojis || ''} • Rejouer →`;
        } else {
          bestEl.textContent = 'Même tirage mondial pour tous • Jouer →';
        }
      }
    }

    updatePassportBadge(passport) {
      const pp = passport || (this.game && this.game.getPassport ? this.game.getPassport() : { stamped: {} });
      const total = (global.TBCountries && global.TBCountries.LIST ? global.TBCountries.LIST.length : 197);
      const count = Object.keys(pp.stamped || {}).length;
      const pct = Math.min(100, Math.round((count / Math.max(1, total)) * 100));

      const navCnt = document.getElementById('nav-passport-count');
      const homeCnt = document.getElementById('home-passport-count');
      const homeFill = document.getElementById('home-passport-fill');
      if (navCnt) navCnt.textContent = `${count}/${total}`;
      if (homeCnt) homeCnt.textContent = `${count}/${total}`;
      if (homeFill) homeFill.style.width = `${pct}%`;
    }

    _openPassport() {
      const modal = document.getElementById('passport-modal-backdrop');
      if (!modal) return;
      this.sound.playClick();
      this.passportOpen = true;
      modal.classList.remove('hidden');
      this._renderPassportModal();
      this._syncViewerPower();
      if (this.motion) this.motion.animateModalIn(document.getElementById('passport-modal-card'));
    }

    _closePassport() {
      const modal = document.getElementById('passport-modal-backdrop');
      if (!modal || !this.passportOpen) return;
      this.sound.playClick();
      this.passportOpen = false;
      modal.classList.add('hidden');
      this._syncViewerPower();
    }

    _renderPassportModal() {
      if (!global.TBCountries || !this.game) return;
      const pp = this.game.getPassport ? this.game.getPassport() : { stamped: {} };
      const stamped = pp.stamped || {};
      const allCountries = global.TBCountries.LIST || [];
      const total = allCountries.length;
      const stampedCount = Object.keys(stamped).length;
      const pct = Math.min(100, Math.round((stampedCount / Math.max(1, total)) * 100));

      const statsRow = document.getElementById('passport-stats-row');
      if (statsRow) {
        statsRow.innerHTML = `
          <div class="pp-stat"><span class="pp-stat-val">${stampedCount}</span><span class="pp-stat-lbl">Pays tamponnés</span></div>
          <div class="pp-stat"><span class="pp-stat-val">${pp.totalBullseyes || 0}</span><span class="pp-stat-lbl">Bullseyes 🎯</span></div>
          <div class="pp-stat"><span class="pp-stat-val">🔥 ×${pp.bestStreak || 0}</span><span class="pp-stat-lbl">Meilleure série</span></div>
          <div class="pp-stat"><span class="pp-stat-val">${pp.totalRounds || 0}</span><span class="pp-stat-lbl">Manches jouées</span></div>`;
      }

      const progLbl = document.getElementById('passport-progress-lbl');
      const progFill = document.getElementById('passport-progress-fill');
      if (progLbl) progLbl.textContent = `${stampedCount} / ${total} pays (${pct}%)`;
      if (progFill) progFill.style.width = `${pct}%`;

      const regions = [
        { id: 'ALL', label: '🌍 Monde' },
        { id: 'Europe', label: '🇪🇺 Europe' },
        { id: 'Asie', label: '🌏 Asie' },
        { id: 'Afrique', label: '🌍 Afrique' },
        { id: 'Amériques', label: '🌎 Amériques' },
        { id: 'Océanie', label: '🏝️ Océanie' }
      ];
      const tabsEl = document.getElementById('passport-tabs');
      if (tabsEl) {
        tabsEl.innerHTML = regions
          .map((reg) => {
            const sub = reg.id === 'ALL' ? allCountries : allCountries.filter((c) => c.region === reg.id);
            const got = sub.filter((c) => stamped[c.id]).length;
            return `<button type="button" class="pp-tab ${this.passportRegion === reg.id ? 'active' : ''}" data-pp-reg="${reg.id}">${reg.label} <span>${got}/${sub.length}</span></button>`;
          })
          .join('');
        tabsEl.querySelectorAll('[data-pp-reg]').forEach((b) => {
          b.addEventListener('click', () => {
            this.sound.playClick();
            this.passportRegion = b.dataset.ppReg;
            this._renderPassportModal();
          });
        });
      }

      const gridEl = document.getElementById('passport-grid');
      if (gridEl) {
        const list = (this.passportRegion === 'ALL' ? allCountries : allCountries.filter((c) => c.region === this.passportRegion))
          .slice()
          .sort((a, b) => {
            const sa = stamped[a.id] ? 1 : 0;
            const sb = stamped[b.id] ? 1 : 0;
            if (sa !== sb) return sb - sa;
            return a.name.localeCompare(b.name, 'fr');
          });
        gridEl.innerHTML = list
          .map((c) => {
            const st = stamped[c.id];
            if (st) {
              const bestTxt = st.bestKm === 0 ? '🎯 0 km' : `${st.bestKm} km`;
              return `
                <div class="pp-card unlocked">
                  <img class="pp-flag" src="${escHtml(global.TBCountries.getFlagUrl(c.iso2, 80))}" alt="" loading="lazy" referrerpolicy="no-referrer" />
                  <div class="pp-card-info">
                    <div class="pp-card-name">${escHtml(c.name)}</div>
                    <div class="pp-card-sub">${escHtml(c.capital)} • <strong>${bestTxt}</strong></div>
                  </div>
                  <span class="pp-stamp">✓</span>
                </div>`;
            }
            return `
              <div class="pp-card locked">
                <div class="pp-flag-locked">?</div>
                <div class="pp-card-info">
                  <div class="pp-card-name">${escHtml(c.name)}</div>
                  <div class="pp-card-sub">${escHtml(c.region)} • Non tamponné</div>
                </div>
              </div>`;
          })
          .join('');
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
      // Home <-> Join View with silky 60fps GSAP Broadcast Wipe!
      document.getElementById('btn-open-join')?.addEventListener('click', () => {
        this.playScreenWipe(() => {
          this.inJoinView = true;
          document.getElementById('screen-menu')?.classList.add('hidden');
          const joinEl = document.getElementById('screen-join');
          joinEl?.classList.remove('hidden');
          this._syncGlobeHomeFraming();
          this._syncViewerPower();
          if (this.motion) this.motion.animatePanelIn(joinEl);
        });
      });

      document.getElementById('btn-back-home')?.addEventListener('click', () => {
        this.playScreenWipe(() => {
          this.inJoinView = false;
          document.getElementById('screen-join')?.classList.add('hidden');
          const menuEl = document.getElementById('screen-menu');
          menuEl?.classList.remove('hidden');
          this._syncGlobeHomeFraming();
          this._syncViewerPower();
          if (this.motion) this.motion.animatePanelIn(menuEl);
        });
      });

      // 4 Obvious Entry Points to the 360° 3D Hangar Modal!
      document.getElementById('btn-open-hangar')?.addEventListener('click', () => this._openHangar());
      document.getElementById('btn-open-hangar-home')?.addEventListener('click', () => this._openHangar());
      document.getElementById('btn-home-ship-preview')?.addEventListener('click', () => this._openHangar());
      document.getElementById('btn-lobby-hangar')?.addEventListener('click', () => this._openHangar());
      document.getElementById('btn-close-hangar')?.addEventListener('click', () => this._closeHangar());
      document.getElementById('btn-save-hangar')?.addEventListener('click', () => this._closeHangar());
      document.getElementById('hangar-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'hangar-modal-backdrop') this._closeHangar();
      });

      // World Passport Modal & Daily Challenge Launch
      document.getElementById('btn-open-passport')?.addEventListener('click', () => this._openPassport());
      document.getElementById('btn-open-passport-top')?.addEventListener('click', () => this._openPassport());
      document.getElementById('btn-lobby-passport')?.addEventListener('click', () => this._openPassport());
      document.getElementById('btn-close-passport')?.addEventListener('click', () => this._closePassport());
      document.getElementById('passport-modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'passport-modal-backdrop') this._closePassport();
      });
      document.getElementById('btn-daily-challenge')?.addEventListener('click', () => {
        if (this.game && this.game.startDailyChallenge) this.game.startDailyChallenge();
      });
      document.getElementById('btn-share-daily')?.addEventListener('click', () => {
        const rep = this.game?.state?.dailyReport;
        if (!rep) return;
        const txt = `🌍 TERRA BREAKER 3D — Défi du Jour (${rep.dateKey})\n${rep.emojis}\nScore : ${Number(rep.score || 0).toLocaleString('fr-FR')} pts\nhttps://valouche-22.github.io/Jeu-g-ographie/`;
        copyTextSafe(txt);
        this.sound.playClick();
        this.showToast('📋 Résultat du Défi du Jour copié ! Partagez-le à vos amis.', 'success');
      });

      // Two-way live Pseudo input sync (Home Card <-> Hangar Modal)
      const bindNameInput = (id) => {
        const el = document.getElementById(id);
        el?.addEventListener('input', () => {
          this.game.updateProfile({ name: el.value });
          this.syncProfileInputs(this.game.profile);
        });
      };
      bindNameInput('player-name-input');
      bindNameInput('home-name-input');

      // Settings popover
      const setPop = document.getElementById('settings-popover');
      const toggleSettingsPop = (e) => {
        e.stopPropagation();
        this.sound.playClick();
        this.settingsOpen = !this.settingsOpen;
        setPop.classList.toggle('hidden', !this.settingsOpen);
      };
      document.getElementById('btn-open-settings')?.addEventListener('click', toggleSettingsPop);
      document.getElementById('btn-lobby-settings')?.addEventListener('click', toggleSettingsPop);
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
      document.getElementById('btn-leave-lobby')?.addEventListener('click', () => {
        document.getElementById('lobby-modes-drawer')?.classList.add('hidden');
        this.game.leaveCurrentRoom();
      });

      // Fortnite 3D Lobby Tabs, Modes Drawer & Live 3D Dance/Emote Bar
      const openModesDrawer = () => {
        this.sound.playClick();
        document.getElementById('lobby-modes-drawer')?.classList.remove('hidden');
        document.getElementById('lobby-tab-play')?.classList.remove('active');
        document.getElementById('lobby-tab-modes')?.classList.add('active');
      };
      const closeModesDrawer = () => {
        this.sound.playClick();
        document.getElementById('lobby-modes-drawer')?.classList.add('hidden');
        document.getElementById('lobby-tab-modes')?.classList.remove('active');
        document.getElementById('lobby-tab-play')?.classList.add('active');
      };
      document.getElementById('lobby-tab-play')?.addEventListener('click', closeModesDrawer);
      document.getElementById('lobby-tab-modes')?.addEventListener('click', openModesDrawer);
      document.getElementById('btn-open-modes-drawer')?.addEventListener('click', openModesDrawer);
      document.getElementById('btn-close-modes-drawer')?.addEventListener('click', closeModesDrawer);
      document.getElementById('lobby-modes-drawer')?.addEventListener('click', (e) => {
        if (e.target.id === 'lobby-modes-drawer') closeModesDrawer();
      });
      document.querySelectorAll('[data-lobby-emote]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sound.playClick();
          const em = btn.dataset.lobbyEmote;
          if (this.game && this.game.sendLobbyEmote) {
            this.game.sendLobbyEmote(em);
          } else if (this.lobby3d) {
            this.lobby3d.triggerMyEmote(em);
          }
        });
      });

      // Live 3D Lobby Camera Angle Switcher (Escouade -> Pilote -> Vaisseau)
      const camPresets = [
        { id: 'squad', label: '🎥 Escouade' },
        { id: 'pilot', label: '🎥 Pilote' },
        { id: 'ship', label: '🎥 Vaisseau' }
      ];
      let camIdx = 0;
      const camBtn = document.getElementById('btn-lobby-cam');
      camBtn?.addEventListener('click', () => {
        this.sound.playClick();
        camIdx = (camIdx + 1) % camPresets.length;
        camBtn.textContent = camPresets[camIdx].label;
        if (this.lobby3d && this.lobby3d.setCameraPreset) {
          this.lobby3d.setCameraPreset(camPresets[camIdx].id);
        }
      });

      // Guest Fortnite Ready-Up Toggle
      document.getElementById('btn-lobby-ready')?.addEventListener('click', () => {
        if (this.game && this.game.toggleLobbyReady) this.game.toggleLobbyReady();
      });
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

      document.getElementById('btn-go-rematch')?.addEventListener('click', () => {
        if (this.demoVictoryActive) { this.launchDemoVictory(); return; }
        if (this.game?.state?.isDaily) { this.game.startDailyChallenge(); return; }
        this.game.startMatch();
      });
      document.getElementById('btn-go-lobby')?.addEventListener('click', () => {
        if (this.demoVictoryActive) { this.closeDemoVictory(); return; }
        this.game.returnToLobbyInRoom();
      });
      document.getElementById('btn-go-leave')?.addEventListener('click', () => {
        if (this.demoVictoryActive) { this.closeDemoVictory(); return; }
        this.game.leaveCurrentRoom();
      });
      document.getElementById('btn-skip-victory')?.addEventListener('click', () => {
        this.sound.playClick();
        if (this.victory3d) this.victory3d.skipToPodium();
      });

      document.getElementById('photo-lightbox')?.addEventListener('click', () => {
        document.getElementById('photo-lightbox').classList.add('hidden');
      });
    }

    _bindHotkeys() {
      window.addEventListener('keydown', (e) => {
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
        if (this.game && this.game.state && this.game.state.phase === 'VALORANT') return;

        // Secret Demo Trigger: type 22590 anywhere on the site to preview the 2P Epic Victory Cinematic!
        if (/^[0-9]$/.test(e.key)) {
          this._secretCodeBuf = (this._secretCodeBuf + e.key).slice(-5);
          if (this._secretCodeBuf === '22590') {
            this._secretCodeBuf = '';
            this.launchDemoVictory();
            return;
          }
        }

        const k = e.key.toLowerCase();
        if (this.game.state.phase === 'PLAYING') {
          if (k === 'q' || k === 'a') this.game.activatePowerup('radar');
          else if (k === 'w' || k === 'z') this.game.activatePowerup('allin');
          else if (k === 'e') this.game.activatePowerup('cryo');
          else if (k === 'r') this.game.activatePowerup('emp');
          else if (k === 't') this.game.activatePowerup('compass');
        }
        if (this.game.state.phase === 'REVEAL' && k === ' ') {
          e.preventDefault();
          this.game.readyForNextRound();
        }
        if (this.game.state.phase !== 'MENU' && !this.demoVictoryActive) {
          const num = parseInt(e.key, 10);
          if (num >= 1 && num <= global.TBGame.EMOTES.length) {
            this.game.sendEmote(global.TBGame.EMOTES[num - 1].id);
          }
        }
        if (e.key === 'Escape') {
          if (this.demoVictoryActive) { this.closeDemoVictory(); return; }
          document.getElementById('photo-lightbox')?.classList.add('hidden');
          this._closeHangar();
          this._closePassport();
          document.getElementById('settings-popover')?.classList.add('hidden');
          this.settingsOpen = false;
        }
      });
    }

    launchDemoVictory() {
      const prof = this.game?.profile || {};
      const myName = (prof.name && prof.name.trim()) ? prof.name.trim() : 'VALENTIN';
      const myAvatar = prof.avatar || 'crown';
      const myColor = prof.color || '#38BDF8';
      const rivalAvatar = myAvatar === 'valkyrie' ? 'interceptor' : 'valkyrie';
      const rivalColor = myColor === '#F43F8E' ? '#FFB800' : '#F43F8E';

      this.demoVictoryActive = true;
      const demoState = {
        phase: 'GAMEOVER',
        hostId: 'demo_p1',
        roundNum: 8,
        settings: { mode: 'grand_tour' },
        winnerIds: ['demo_p1'],
        matchSummary: [
          {
            id: 'demo_p1',
            name: myName,
            avatar: myAvatar,
            pilot: prof.pilot || 'astronaut',
            hat: prof.hat || 'none',
            glasses: prof.glasses || 'none',
            back: prof.back || 'none',
            color: myColor,
            score: 10480,
            roundWins: 5,
            hp: 6000,
            bullseyes: 4,
            bestDistKm: 0,
            maxStreak: 5
          },
          {
            id: 'demo_p2',
            name: 'NOVA',
            avatar: rivalAvatar,
            pilot: prof.pilot === 'unicorn' ? 'alien' : 'unicorn',
            hat: 'crown',
            glasses: 'visor',
            back: 'cyberwings',
            color: rivalColor,
            score: 8920,
            roundWins: 3,
            hp: 1850,
            bullseyes: 2,
            bestDistKm: 38,
            maxStreak: 3
          }
        ]
      };
      this.onGameOver(demoState, 'demo_p1');
      const rematchBtn = document.getElementById('btn-go-rematch');
      const lobbyBtn = document.getElementById('btn-go-lobby');
      const leaveBtn = document.getElementById('btn-go-leave');
      if (rematchBtn) rematchBtn.textContent = 'Rejouer la démo';
      if (lobbyBtn) lobbyBtn.classList.add('hidden');
      if (leaveBtn) leaveBtn.textContent = 'Fermer la démo';
    }

    closeDemoVictory() {
      if (!this.demoVictoryActive) return;
      this.demoVictoryActive = false;
      document.getElementById('screen-gameover')?.classList.remove('cinema-flight');
      if (this.victory3d && this.victory3d.running) this.victory3d.stop();
      if (this.globe && this.globe.setPaused) this.globe.setPaused(false);
      this._syncViewerPower();
      if (this.sound && this.sound.resumeBgm) this.sound.resumeBgm(700);
      const rematchBtn = document.getElementById('btn-go-rematch');
      const leaveBtn = document.getElementById('btn-go-leave');
      if (rematchBtn) rematchBtn.textContent = 'Rejouer dans ce salon';
      if (leaveBtn) leaveBtn.textContent = 'Quitter';
      this.lastPhase = this.game.state.phase;
      this.onStateUpdate(this.game.state, this.game.net.myId);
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
      const mSlider = document.getElementById('slider-music-vol');
      const mVal = document.getElementById('music-vol-val');
      const pct = Math.round((this.sound.musicVolume != null ? this.sound.musicVolume : 0.5) * 100);
      if (mSlider) mSlider.value = String(pct);
      if (mVal) mVal.textContent = `${pct}%`;
      if (mSlider && !mSlider.dataset.bound) {
        mSlider.dataset.bound = '1';
        mSlider.addEventListener('input', () => {
          const v = Math.max(0, Math.min(100, parseInt(mSlider.value, 10) || 0));
          if (mVal) mVal.textContent = `${v}%`;
          if (this.sound && this.sound.setMusicVolume) this.sound.setMusicVolume(v / 100);
        });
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
      const openRooms = (rooms || []).filter((r) => !r.inGame && r.playersCount < r.maxPlayers);
      const badge = document.getElementById('home-rooms-badge');
      if (badge) {
        if (openRooms.length > 0) {
          badge.textContent = openRooms.length === 1 ? '1 salon ouvert' : `${openRooms.length} salons ouverts`;
          badge.classList.remove('hidden');
        } else {
          badge.classList.add('hidden');
        }
      }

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
            <button type="button" class="btn-lime btn-sm" data-join-code="${escHtml(r.code)}" ${r.inGame || r.playersCount >= r.maxPlayers ? 'disabled' : ''}>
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
    // STATE TRANSITIONS WITH 60FPS GSAP BROADCAST SCREEN WIPES
    // =========================================================================
    onStateUpdate(state, myId) {
      const prevPhase = this.lastPhase;
      const nextPhase = state.phase;
      this.lastPhase = nextPhase;

      const applyScreens = (deferLobbyStart = false) => {
        const show = (id, cond) => {
          const el = document.getElementById(id);
          if (el) el.classList.toggle('hidden', !cond);
        };
        const inMenu = nextPhase === 'MENU';
        const inLobby = nextPhase === 'LOBBY';
        const inMatch = nextPhase === 'PLAYING' || nextPhase === 'REVEAL' || nextPhase === 'INTRO';
        const inGameOver = nextPhase === 'GAMEOVER';
        const inValo = nextPhase === 'VALORANT';
        const inLol = nextPhase === 'LOL';

        if (!inMenu) this.inJoinView = false;
        if (!inGameOver && this.victory3d && this.victory3d.running) {
          this.victory3d.stop();
        }
        if (!inValo && this.valoEngine && this.valoEngine.running) {
          this.valoEngine.stop();
        }
        if (!inLol && this.lolEngine && this.lolEngine.running) {
          this.lolEngine.stop();
        }
        if (inMenu || inLobby || inValo || inLol) {
          this.motion?.cancelMatchOverlays();
          this._disposeVsViewers();
        }
        show('screen-menu', inMenu && !this.inJoinView);
        show('screen-join', inMenu && this.inJoinView);
        show('screen-lobby', inLobby);
        show('screen-hud', inMatch);
        show('screen-gameover', inGameOver);
        show('screen-valorant', inValo);
        show('screen-lol', inLol);
        show('boss-border-pulse', nextPhase === 'PLAYING' && state.isBoss);
        show('btn-leave-hud', inMatch);
        show('btn-open-hangar', inMenu);
        show('btn-open-passport-top', inMenu);
        document.querySelector('.top-bar')?.classList.toggle('hidden', inLobby || inValo || inLol);
        if (inMenu) {
          this._syncDailyCard();
          this.updatePassportBadge(this.game && this.game.getPassport ? this.game.getPassport() : null);
        }
        if (!inLobby) document.getElementById('lobby-modes-drawer')?.classList.add('hidden');
        if (inValo || inLol) this._closeHangar();

        this._syncGlobeHomeFraming();
        if (deferLobbyStart || inValo || inLol) {
          if (this.homeShipViewer) this.homeShipViewer.setPaused(true);
          if (this.hangarViewer) this.hangarViewer.setPaused(true);
          if (this.lobby3d) this.lobby3d.setPaused(true);
        } else {
          this._syncViewerPower();
        }
        if (this.globe && this.globe.setPaused) {
          this.globe.setPaused(inGameOver || inLobby || inValo || inLol);
        }
        if (nextPhase !== 'GAMEOVER' && nextPhase !== 'VALORANT' && nextPhase !== 'LOL') {
          if (this.sound && this.sound.bgmSuspended && this.sound.resumeBgm) {
            this.sound.resumeBgm(700);
          }
        }

        if (inLobby) this._renderLobby(state, myId);
        if (inMatch) this.updateScoreboardOnly(state, myId);

        if (prevPhase !== nextPhase && this.motion) {
          if (inMenu && !this.inJoinView) this.motion.animatePanelIn(document.getElementById('screen-menu'));
        }
      };

      const enteringLobby = prevPhase !== nextPhase && nextPhase === 'LOBBY' && (prevPhase === 'MENU' || prevPhase === 'GAMEOVER' || prevPhase === 'VALORANT' || prevPhase === 'LOL');
      const shouldWipe =
        prevPhase !== nextPhase &&
        (prevPhase === 'LOBBY' || prevPhase === 'GAMEOVER' || prevPhase === 'PLAYING' || prevPhase === 'REVEAL') &&
        nextPhase === 'MENU';

      if (enteringLobby && this.motion && this.motion.playVictoryLoaderSweep && this.lobby3d && this.lobby3d.prepareAsync) {
        // Same silky continuous GPU-compositor sweep as Victory so Lobby 3D loads off-thread with ZERO stutter!
        this.sound.playStinger(false);
        this.motion.playVictoryLoaderSweep({
          title: 'SALON',
          kicker: 'ESCOUADE',
          variant: 'standard',
          minHoldSec: 2.2,
          maxWaitSec: 8.0,
          onCovered: async () => {
            applyScreens(true);
            await this.lobby3d.prepareAsync(state.players, myId);
          },
          onBeforeExit: () => {
            if (this.lastPhase === 'LOBBY' && !this.hangarOpen && !this.demoVictoryActive && this.lobby3d) {
              this.lobby3d.setPaused(false);
            }
          }
        });
      } else if (shouldWipe) {
        this.playScreenWipe(applyScreens);
      } else {
        applyScreens();
      }
    }

    triggerLobbyPlayerEmote(playerId, emote) {
      if (this.lobby3d && this.lobby3d.triggerPlayerEmote) {
        this.lobby3d.triggerPlayerEmote(playerId, emote);
      }
    }

    launchLolMatch(state, myId) {
      if (!this.lolEngine) {
        this.showToast('Moteur League of Legends 3D indisponible.', 'danger');
        return;
      }
      if (this.sound && this.sound.suspendBgm) this.sound.suspendBgm(350);
      if (this.globe && this.globe.setPaused) this.globe.setPaused(true);
      if (this.lobby3d && this.lobby3d.setPaused) this.lobby3d.setPaused(true);
      if (this.homeShipViewer && this.homeShipViewer.setPaused) this.homeShipViewer.setPaused(true);
      if (this.hangarViewer && this.hangarViewer.setPaused) this.hangarViewer.setPaused(true);

      this.lolEngine.start({
        teamSize: state.settings.valoTeamSize || 3,
        players: state.players || [],
        myId,
        onMatchEnd: () => {
          if (this.lolEngine) this.lolEngine.stop();
          if (this.game) this.game.returnToLobbyInRoom();
        },
        onQuit: () => {
          if (this.lolEngine) this.lolEngine.stop();
          if (this.game) this.game.returnToLobbyInRoom();
        }
      });
    }

    launchValorantMatch(state, myId, isHost) {
      if (!this.valoEngine) {
        this.showToast('Moteur Valorant 3D indisponible.', 'danger');
        return;
      }
      if (this.sound && this.sound.suspendBgm) this.sound.suspendBgm(350);
      if (this.globe && this.globe.setPaused) this.globe.setPaused(true);
      if (this.lobby3d && this.lobby3d.setPaused) this.lobby3d.setPaused(true);
      if (this.homeShipViewer && this.homeShipViewer.setPaused) this.homeShipViewer.setPaused(true);
      if (this.hangarViewer && this.hangarViewer.setPaused) this.hangarViewer.setPaused(true);

      this.valoEngine.start({
        mapId: state.settings.valoMap || 'venezia',
        teamSize: state.settings.valoTeamSize || 3,
        botDiff: state.settings.valoBotDiff || 'normal',
        players: state.players || [],
        hostId: state.hostId,
        myId,
        isHost,
        onNetOut: (payload) => this.game && this.game.sendValoNet(payload),
        onMatchEnd: (res, rematch) => this.game && this.game.finishValorantMatch(res, rematch),
        onQuit: () => {
          if (this.valoEngine) this.valoEngine.stop();
          if (this.game) this.game.returnToLobbyInRoom();
        }
      });
    }

    handleValoNet(payload) {
      if (this.valoEngine && this.valoEngine.running) {
        this.valoEngine.handleNetIn(payload);
      }
    }

    _renderLobby(state, myId) {
      const isHost = state.hostId === myId;
      document.getElementById('lobby-room-code').textContent = state.code || '----';
      document.getElementById('btn-copy-code').classList.toggle('hidden', state.code === 'SOLO');

      const currentModeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode);
      if (!isHost && currentModeObj) this.activeModeTab = currentModeObj.category;

      const models = (global.TBShips && global.TBShips.AVATAR_MODELS) || global.TBGlobe.AVATAR_MODELS;
      const skins = (global.TBPilots && global.TBPilots.PILOT_SKINS) || [];
      const rosterEl = document.getElementById('lobby-roster');
      const tiles = state.players.map((p) => {
        const avName = (models.find((m) => m.id === p.avatar) || models[0]).name;
        const sk = skins.find((s) => s.id === (p.pilot || 'astronaut')) || skins[0];
        const ico = sk ? sk.icon : '👨‍🚀';
        const statusHtml =
          p.inLobby === false
            ? `<span class="fn-status-tag away">⏳ Fin</span>`
            : p.lobbyReady || p.isHost
              ? `<span class="fn-status-tag ready">✓ Prêt</span>`
              : '';
        return `
          <div class="fn-roster-chip" style="--slot-color:${escHtml(p.color)}">
            <span class="fn-roster-icon">${ico}</span>
            <div class="fn-roster-meta">
              <div class="fn-roster-name">${escHtml(p.name)} ${p.isHost ? '<span style="color:var(--lime);font-size:11px">★</span>' : ''}</div>
              <div class="fn-roster-sub">${escHtml(sk ? sk.name : 'Pilote')} • ${escHtml(avName)}</div>
            </div>
            ${statusHtml}
          </div>`;
      });
      rosterEl.innerHTML = tiles.join('');

      // Update floating Fortnite "Mode Actuel" summary card
      const modeNameEl = document.getElementById('lobby-cur-mode-name');
      const modeRulesEl = document.getElementById('lobby-cur-mode-rules');
      const activeMode = currentModeObj || global.TBDeck.GAME_MODES[0];
      if (modeNameEl && activeMode) modeNameEl.textContent = `${activeMode.icon || '🌍'} ${activeMode.name}`;
      if (modeRulesEl && activeMode) {
        if (activeMode.ruleType === 'lol') {
          const sz = state.settings.valoTeamSize || 3;
          modeRulesEl.textContent = `Faille Mid-Lane • ${sz}v${sz} • Nexus à détruire`;
        } else if (activeMode.ruleType === 'valorant') {
          const mapLbl = state.settings.valoMap === 'solaris' ? 'SOLARIS (Portails)' : 'VENEZIA (Style Ascent)';
          const sz = state.settings.valoTeamSize || 3;
          const diffLbl = state.settings.valoBotDiff === 'radiant' ? 'Radiant' : state.settings.valoBotDiff === 'pro' ? 'Pro' : 'Normal';
          modeRulesEl.textContent = `${mapLbl} • ${sz}v${sz} Vélocité • Bots ${diffLbl}`;
        } else {
          const regLbl = (global.TBDeck.REGION_FILTERS.find((r) => r.id === state.settings.region) || { label: 'Monde' }).label;
          if (activeMode.ruleType === 'hunt') {
            modeRulesEl.textContent = `5 sondes chaud/froid • ${Math.max(18, state.settings.roundDuration || 24)}s • ${regLbl}`;
          } else if (activeMode.ruleType === 'blitz') {
            modeRulesEl.textContent = `8s (+2s/Bullseye) • Surcharge ×2.5 • ${regLbl}`;
          } else if (activeMode.ruleType === 'survival') {
            modeRulesEl.textContent = `${state.settings.startHp} HP (+400 Siphon) • ${state.settings.roundDuration || 15}s • ${regLbl}`;
          } else if (activeMode.ruleType === 'duel') {
            modeRulesEl.textContent = `Premier à ${state.settings.roundsToWin} manches • 5 pouvoirs • ${regLbl}`;
          } else {
            modeRulesEl.textContent = `${(state.settings.targetScore || 10000).toLocaleString('fr-FR')} pts • ${state.settings.roundDuration || 15}s • ${regLbl}`;
          }
        }
      }
      const changeModeBtn = document.getElementById('btn-open-modes-drawer');
      if (changeModeBtn) {
        changeModeBtn.textContent = isHost ? '⚙ Changer de mode (6 modes)' : '👁 Voir le mode & les règles';
      }

      // Sync the live 3D Fortnite Squad Stage with all players' pilots, accessories & ships!
      if (this.lobby3d) {
        this.lobby3d.syncSquad(state.players, myId);
      }

      // v18.0: Direct 6-Card Visual Mode Deck (zero hidden tabs!)
      const tabsEl = document.getElementById('lobby-mode-tabs');
      if (tabsEl) tabsEl.classList.add('hidden');

      const modesEl = document.getElementById('lobby-modes-grid');
      const visibleModes = global.TBDeck.GAME_MODES;
      modesEl.innerHTML = visibleModes
        .map(
          (m) => `
          <button type="button" class="mode-card mode-card-v18 ${state.settings.mode === m.id ? 'active' : ''} ${!isHost ? 'disabled' : ''}" data-mode="${m.id}" style="--mode-accent:${escHtml(m.accent || '#38BDF8')}">
            <div class="mc-top">
              <span class="mc-ico">${m.icon || '🌍'}</span>
              <span class="mc-tag">${escHtml(m.tag || 'GÉO 3D')}</span>
            </div>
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

      if (ruleType === 'lol') {
        setEl.innerHTML = `
          <div>
            <span class="set-label">Format d'équipe (Faille 3D)</span>
            <select class="clean-select" data-sel-num="valoTeamSize" ${dis}>
              ${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${(state.settings.valoTeamSize || 3) === v ? 'selected' : ''}>${v}v${v} (vous + bots IA)</option>`).join('')}
            </select>
          </div>
          <div>
            <span class="set-label">Règles</span>
            <div class="mode-desc">Détruisez 2 tourelles puis le Nexus ennemi. Clic droit : bouger/attaquer • A/Z/E/R : sorts • D : Flash • F : Soin • B : Rappel • P : Boutique.</div>
          </div>`;
      } else if (ruleType === 'valorant') {
        setEl.innerHTML = `
          <div>
            <span class="set-label">Carte (DA style Ascent)</span>
            <select class="clean-select" data-sel-str="valoMap" ${dis}>
              <option value="venezia" ${(state.settings.valoMap || 'venezia') === 'venezia' ? 'selected' : ''}>🇮🇹 Venezia — Style Ascent</option>
              <option value="solaris" ${state.settings.valoMap === 'solaris' ? 'selected' : ''}>☀️ Solaris — Forteresse &amp; Portails</option>
            </select>
          </div>
          <div>
            <span class="set-label">Format d'équipe</span>
            <select class="clean-select" data-sel-num="valoTeamSize" ${dis}>
              ${[1, 2, 3, 4, 5].map((v) => `<option value="${v}" ${(state.settings.valoTeamSize || 3) === v ? 'selected' : ''}>${v}v${v} (${v * 2} joueurs)</option>`).join('')}
            </select>
          </div>
          <div>
            <span class="set-label">Niveau des Bots IA</span>
            <select class="clean-select" data-sel-str="valoBotDiff" ${dis}>
              <option value="normal" ${(state.settings.valoBotDiff || 'normal') === 'normal' ? 'selected' : ''}>Normal (Accessible)</option>
              <option value="pro" ${state.settings.valoBotDiff === 'pro' ? 'selected' : ''}>Pro (Tactique)</option>
              <option value="radiant" ${state.settings.valoBotDiff === 'radiant' ? 'selected' : ''}>Radiant (Élite)</option>
            </select>
          </div>
          <div>
            <span class="set-label">Règles Vélocité</span>
            <div class="chip-row">
              <span class="chip-btn active" style="cursor:default">1er à 5 • Spike 45s</span>
              ${state.code !== 'SOLO' ? `<button type="button" class="chip-btn ${state.settings.requireApproval ? 'active' : ''}" data-toggle="requireApproval" ${dis}>Approb.</button>` : ''}
            </div>
          </div>
        `;
      } else {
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
              ${[8, 12, 15, 20, 24].map((v) => `<option value="${v}" ${state.settings.roundDuration === v ? 'selected' : ''}>${v} secondes</option>`).join('')}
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
      }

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

      const inLobbyCnt = state.players.filter((p) => p.inLobby !== false).length;
      const readyCnt = state.players.filter((p) => p.isHost || p.lobbyReady).length;
      const playSub = document.getElementById('lobby-play-sub');
      if (playSub) {
        playSub.textContent =
          state.players.length > 1
            ? `${inLobbyCnt}/${state.players.length} AU SALON • ${readyCnt}/${state.players.length} PRÊTS`
            : 'PRÊT AU DÉCOLLAGE';
      }

      document.getElementById('btn-start-match').classList.toggle('hidden', !isHost);
      const readyBtn = document.getElementById('btn-lobby-ready');
      const readyLbl = document.getElementById('lobby-ready-lbl');
      const meObj = state.players.find((p) => p.id === myId);
      const myReady = Boolean(meObj && meObj.lobbyReady);
      if (readyBtn) {
        readyBtn.classList.toggle('hidden', isHost);
        readyBtn.classList.toggle('is-ready', myReady);
      }
      if (readyLbl) readyLbl.textContent = myReady ? 'PRÊT ✓' : 'SE METTRE PRÊT';
      document.getElementById('lobby-guest-wait').classList.toggle('hidden', isHost);
    }

    // =========================================================================
    // FOCUSED IN-GAME HUD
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
      const roundBadge = state.isDaily
        ? `📅 DÉFI DU JOUR ${String(state.roundNum).padStart(2, '0')}/${String(state.dailyTotalRounds || 5).padStart(2, '0')}`
        : `MANCHE ${String(state.roundNum).padStart(2, '0')}`;
      document.getElementById('q-meta').innerHTML = `${roundBadge} • ${escHtml(q.typeLabel)}${bossTxt}`;

      const titleEl = document.getElementById('q-title');
      titleEl.textContent = q.promptTitle;
      titleEl.classList.toggle('is-riddle', q.type === 'ENIGMA' || q.type === 'FLIGHT_ROUTE' || q.promptTitle.length > 32);
      document.getElementById('q-sub').textContent = q.promptSub || '';
      document.getElementById('q-timer-num').textContent = state.roundDurationSec.toFixed(1);
      document.getElementById('q-timer-fill').style.width = '100%';
      document.getElementById('q-hint-box').classList.add('hidden');
      document.getElementById('waiting-lock-banner').classList.add('hidden');

      // Show Live Thermal Probe Bar in Chasse au Trésor 3D mode!
      const activeModeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const huntBar = document.getElementById('hunt-probe-bar');
      if (huntBar) {
        const showHunt = activeModeObj.ruleType === 'hunt' && !state.isDaily;
        huntBar.classList.toggle('hidden', !showHunt);
        if (showHunt) this.updateHuntHUD([], 5);
      }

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

    updateHuntHUD(probes = [], maxProbes = 5) {
      const slotsEl = document.getElementById('hunt-probes-slots');
      const readEl = document.getElementById('hunt-last-reading');
      if (slotsEl) {
        const html = [];
        for (let i = 0; i < maxProbes; i++) {
          const pr = probes[i];
          if (pr) {
            html.push(
              `<span class="hunt-slot used" style="--h-col:${escHtml(pr.thermal.color)}" title="${Math.round(pr.distKm)} km ${pr.compass.arrow}">${pr.thermal.icon} ${Math.round(pr.distKm)}km ${pr.compass.arrow}</span>`
            );
          } else {
            html.push(`<span class="hunt-slot empty">SONDE #${i + 1}</span>`);
          }
        }
        slotsEl.innerHTML = html.join('');
      }
      if (readEl) {
        if (!probes.length) {
          readEl.style.color = '#94a3b8';
          readEl.textContent = `🧭 Cliquez sur le globe pour déployer votre sonde thermique #1/${maxProbes}`;
        } else {
          const last = probes[probes.length - 1];
          readEl.style.color = last.thermal.color;
          readEl.textContent = last.thermal.found
            ? `💎 TRÉSOR LOCALISÉ EN ${probes.length} SONDE${probes.length > 1 ? 'S' : ''} !`
            : `${last.thermal.icon} ${last.thermal.label} • ${Math.round(last.distKm).toLocaleString('fr-FR')} km • Cap ${last.compass.arrow} ${last.compass.label} (${maxProbes - probes.length} sonde${maxProbes - probes.length > 1 ? 's' : ''} restante${maxProbes - probes.length > 1 ? 's' : ''})`;
        }
      }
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
        emp: { used: localRound.empUsed, avail: state.players.length > 1 ? me?.powerups?.emp || 0 : 0 },
        compass: { used: localRound.compassUsed, avail: me?.powerups?.compass || 0 }
      };

      bar.querySelectorAll('[data-powerup]').forEach((btn) => {
        const k = btn.dataset.powerup;
        const info = map[k];
        if (!info) return;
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
      document.getElementById('hunt-probe-bar')?.classList.add('hidden');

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
          const hpHtml = isSurvival && r.hpDelta < 0
            ? `<div class="reveal-php">${r.hpDelta} HP</div>`
            : isSurvival && r.hpDelta > 0
              ? `<div class="reveal-php heal">+${r.hpDelta} HP</div>`
              : '';
          const tagHtml = r.specialTag ? `<div class="reveal-special-tag">${escHtml(r.specialTag)}</div>` : '';
          return `
            <div class="reveal-row" style="--r-color:${escHtml(r.color)}">
              <div>
                <div class="reveal-pname">${escHtml(r.name)} ${r.wonRound && isDuel ? '<span style="color:var(--lime);font-size:12px">★ +1</span>' : ''}</div>
                <div class="reveal-pdist">${distStr} • ${r.timeTakenSec.toFixed(1)}s</div>
                ${tagHtml}
              </div>
              <div>
                <div class="reveal-ppts" id="rollup-pts-${i}">+0</div>
                ${hpHtml}
              </div>
            </div>`;
        })
        .join('');

      if (this.motion) this.motion.animateRevealCard(panel);

      (state.revealResults || []).forEach((r, i) => {
        const el = document.getElementById(`rollup-pts-${i}`);
        if (this.motion) {
          this.motion.animateNumberRoll(el, r.points, '+');
        } else if (el) {
          el.textContent = `+${(r.points || 0).toLocaleString('fr-FR')}`;
        }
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
      const isHost = state.hostId === myId;
      const summary = state.matchSummary || [];
      const winners = summary.filter((s) => state.winnerIds.includes(s.id));
      const modeObj = global.TBDeck.GAME_MODES.find((m) => m.id === state.settings.mode) || global.TBDeck.GAME_MODES[0];
      const ruleType = modeObj.ruleType;

      document.getElementById('go-kicker').textContent = state.isDaily
        ? `📅 DÉFI DU JOUR MONDIAL • ${state.dailyDateKey || ''}`
        : `${modeObj.name} • ${state.roundNum} MANCHES`;
      document.getElementById('go-winner').textContent = state.isDaily
        ? `DÉFI TERMINÉ !`
        : winners.length === 1
          ? `VICTOIRE DE ${winners[0].name}`
          : winners.length > 1
            ? `ÉGALITÉ : ${winners.map((w) => w.name).join(' & ')}`
            : 'FIN DE PARTIE';

      const dailyStrip = document.getElementById('go-daily-strip');
      const shareDailyBtn = document.getElementById('btn-share-daily');
      if (state.isDaily && state.dailyReport) {
        const rep = state.dailyReport;
        if (dailyStrip) {
          dailyStrip.classList.remove('hidden');
          dailyStrip.innerHTML = `
            <span class="gds-emojis">${escHtml(rep.emojis || '')}</span>
            <span class="gds-meta">${rep.isNewBest ? '🏆 NOUVEAU RECORD DU JOUR !' : `Record du jour : ${Number(rep.bestScore || 0).toLocaleString('fr-FR')} pts`}</span>`;
        }
        shareDailyBtn?.classList.remove('hidden');
        this._syncDailyCard();
      } else {
        dailyStrip?.classList.add('hidden');
        shareDailyBtn?.classList.add('hidden');
      }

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
                <div style="font-family:var(--font-display);font-weight:900;font-style:italic;font-size:22px;text-transform:uppercase">${escHtml(s.name)}</div>
                <div class="go-stat-lbl">${s.id === myId ? 'Vous' : 'Adversaire'}</div>
              </div>
              <div><div class="go-stat-lbl">${mainLbl}</div><div class="go-stat-val" style="color:#7dd3fc">${mainVal}</div></div>
              <div><div class="go-stat-lbl">Bullseyes</div><div class="go-stat-val">${s.bullseyes}</div></div>
              <div><div class="go-stat-lbl">Meilleur tir</div><div class="go-stat-val">${s.bestDistKm == null ? '—' : s.bestDistKm === 0 ? '0 km' : `${s.bestDistKm} km`}</div></div>
              <div><div class="go-stat-lbl">Série max</div><div class="go-stat-val">🔥 ×${s.maxStreak}</div></div>
            </div>`;
        })
        .join('');

      // End-of-Game button visibility: Daily gets Share + Replay + Menu; Standard gets Return to Salon + Menu!
      const rematchBtn = document.getElementById('btn-go-rematch');
      if (rematchBtn) {
        rematchBtn.classList.toggle('hidden', !state.isDaily);
        if (state.isDaily) rematchBtn.textContent = 'Rejouer le Défi';
      }
      const goLobbyBtn = document.getElementById('btn-go-lobby');
      if (goLobbyBtn) {
        goLobbyBtn.classList.toggle('hidden', Boolean(state.isDaily));
        goLobbyBtn.textContent = this.demoVictoryActive ? 'Fermer la démo' : 'Retourner au salon';
      }
      const goLeaveBtn = document.getElementById('btn-go-leave');
      if (goLeaveBtn) {
        goLeaveBtn.textContent = this.demoVictoryActive ? 'Retour au menu' : 'Quitter (Menu principal)';
      }
      document.getElementById('go-guest-note').classList.toggle('hidden', isHost || this.demoVictoryActive || Boolean(state.isDaily));

      const goScreen = document.getElementById('screen-gameover');
      const topBanner = document.getElementById('go-top-banner');
      const bottomDock = document.getElementById('go-bottom-dock');
      const skipBtn = document.getElementById('btn-skip-victory');

      const preparePreHiddenHUD = () => {
        goScreen?.classList.add('cinema-flight');
        topBanner?.classList.remove('hidden');
        bottomDock?.classList.remove('hidden');
        topBanner?.classList.add('go-pre-hidden');
        bottomDock?.classList.add('go-pre-hidden');
        skipBtn?.classList.remove('hidden');
      };

      // Pure GPU-composited staggered reveal (ZERO DOM layout reflow at touchdown!)
      const revealPodiumUI = () => {
        skipBtn?.classList.add('hidden');
        goScreen?.classList.remove('cinema-flight');
        requestAnimationFrame(() => {
          topBanner?.classList.remove('go-pre-hidden');
          setTimeout(() => {
            bottomDock?.classList.remove('go-pre-hidden');
          }, 220);
        });
      };

      const victoryOpts = {
        summary,
        winnerIds: state.winnerIds || [],
        sound: this.sound,
        onLanded: revealPodiumUI,
        onMusicEnded: () => {
          if (this.demoVictoryActive) {
            this.playScreenWipe(() => this.closeDemoVictory());
          } else if (this.game && this.game.state.phase === 'GAMEOVER') {
            this.game.leaveCurrentRoom();
          }
        }
      };

      // Fade out background music cleanly when the Victory Cinematic launches!
      if (this.sound && this.sound.suspendBgm) this.sound.suspendBgm(500);

      // Pause ALL background 3D WebGL renderers (Earth + Lobby 3D + Home/Hangar Ship Showcases) so 100% of GPU goes to 60 FPS Victory!
      if (this.globe && this.globe.setPaused) this.globe.setPaused(true);
      if (this.lobby3d && this.lobby3d.setPaused) this.lobby3d.setPaused(true);
      if (this.homeShipViewer && this.homeShipViewer.setPaused) this.homeShipViewer.setPaused(true);
      if (this.hangarViewer && this.hangarViewer.setPaused) this.hangarViewer.setPaused(true);

      // Hold the silky Esport Stinger curtain on "RÉSULTATS" until the 3D scene,
      // .glb models, GPU shaders & audio are 100% pre-compiled & ready -> ZERO stutter!
      if (this.motion && this.motion.playVictoryLoaderSweep && this.victory3d && this.victory3d.prepareAsync) {
        this.sound.playStinger(true);
        this.motion.playVictoryLoaderSweep({
          title: 'RÉSULTATS',
          kicker: 'FIN DE PARTIE',
          variant: 'special',
          minHoldSec: 2.8,
          maxWaitSec: 12.0,
          onCovered: async () => {
            this.onStateUpdate(state, myId);
            preparePreHiddenHUD();
            await this.victory3d.prepareAsync(victoryOpts);
          },
          onBeforeExit: () => {
            this.victory3d.beginPlayback();
          }
        });
      } else {
        const launchVictoryStage = () => {
          this.onStateUpdate(state, myId);
          if (this.victory3d) {
            preparePreHiddenHUD();
            this.victory3d.start(victoryOpts);
          } else {
            revealPodiumUI();
          }
        };
        this.playScreenWipe(launchVictoryStage);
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
      el.style.setProperty('--n-color', colorHex || '#38BDF8');
      el.textContent = text;
      stack.prepend(el);
      if (this.motion) this.motion.animateFloatingPop(el, 28);
      while (stack.children.length > 2) stack.lastElementChild.remove();
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.45s'; setTimeout(() => el.remove(), 480); }, 2800);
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
      if (this.motion) this.motion.animateFloatingPop(el, 32);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.45s'; setTimeout(() => el.remove(), 480); }, 2800);
    }

    showToast(message, variant = 'success') {
      const stack = document.getElementById('toast-stack');
      if (!stack) return;
      const el = document.createElement('div');
      el.className = `toast-item ${variant}`;
      el.textContent = message;
      stack.appendChild(el);
      if (this.motion) this.motion.animateFloatingPop(el, 26);
      setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.45s'; setTimeout(() => el.remove(), 480); }, 3800);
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
          <button type="button" class="btn-lime btn-sm" data-act="yes">Accepter</button>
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
