// ============================================================================
// TERRA BREAKER 3D — Application Bootstrapper
// ============================================================================
(function (global) {
  'use strict';

  function bootTerraBreaker() {
    const loader = document.getElementById('boot-loader');
    try {
      if (typeof THREE === 'undefined') {
        throw new Error('Three.js n\'a pas pu charger (vérifiez votre connexion Internet).');
      }
      if (!global.TB_WORLD_TOPO) {
        throw new Error('Données cartographiques introuvables.');
      }

      const worldMap = global.TBGeo.decodeTopoJSON(global.TB_WORLD_TOPO);
      const deck = new global.TBDeck.QuestionDeck(worldMap);
      const sound = new global.TBSound.SoundEngine();
      const ui = new global.TBUI.AppUI();

      let game = null;
      const globe = new global.TBGlobe.GlobeEngine(
        document.getElementById('globe-stage'),
        worldMap,
        {
          onGlobeClick: (lat, lon) => game && game.handleGlobeClick(lat, lon),
          onHoverCoords: (lat, lon) => ui.updateHoverCoords(lat, lon)
        }
      );

      game = new global.TBGame.GameController({
        worldMap,
        deck,
        globe,
        sound,
        ui
      });

      ui.bind({
        game,
        globe,
        sound,
        totalChallenges: deck.getTotalCount()
      });

      game.start();

      // Expose cleanly for debug/testing if needed
      global.TerraBreaker = { game, globe, deck, sound, ui, worldMap };

      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => loader.remove(), 350);
      }
    } catch (err) {
      console.error('Boot error:', err);
      if (loader) {
        loader.innerHTML = `<div style="max-width:440px;padding:24px;border:2px solid #FF3B1D;background:#111318;text-align:center">
          <div style="font-family:'Barlow Condensed',sans-serif;font-size:32px;font-weight:900;color:#FF3B1D">ERREUR D'INITIALISATION</div>
          <p style="margin-top:8px;font-size:13px;color:#F2EEE5">${err.message}</p>
        </div>`;
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootTerraBreaker);
  } else {
    bootTerraBreaker();
  }
})(typeof window !== 'undefined' ? window : globalThis);
