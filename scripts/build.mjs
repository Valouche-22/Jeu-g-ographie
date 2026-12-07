// Builds the 100% self-contained, double-click-ready TERRA_BREAKER_3D.html
// (and index.html) combining modular src/ files + Natural Earth 50m TopoJSON.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const template = fs.readFileSync(path.join(ROOT, 'src/template.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'src/styles/main.css'), 'utf8');
const topoRaw = fs.readFileSync(path.join(ROOT, 'src/data/world-50m.topo.json'), 'utf8');

const scriptOrder = [
  'src/engine/geo.js',
  'src/data/countries.js',
  'src/data/monuments.js',
  'src/data/enigmas.js',
  'src/data/question-deck.js',
  'src/engine/audio.js',
  'src/engine/assets3d.js',
  'src/engine/pilots3d.js',
  'src/engine/ships3d.js',
  'src/engine/lobby3d.js',
  'src/engine/valo-data.js',
  'src/engine/valo-audio.js',
  'src/engine/valo-agent-select3d.js',
  'src/engine/valorant3d.js',
  'src/engine/lol-data.js',
  'src/engine/lol-models3d.js',
  'src/engine/lol3d.js',
  'src/engine/victory3d.js',
  'src/engine/missile3d.js',
  'src/engine/globe3d.js',
  'src/engine/network.js',
  'src/engine/social.js',
  'src/engine/game.js',
  'src/ui/motion-gsap.js',
  'src/ui/mode-briefing.js',
  'src/ui/app-ui.js',
  'src/ui/mobile-ui.js',
  'src/app.js'
];

// Safely prevent closing </script> inside inlined JS
const escapeScript = (code) => code.replace(/<\/script/gi, '<\\/script');

const bundledScripts = [
  `<script>window.TB_WORLD_TOPO = ${escapeScript(topoRaw)};</script>`,
  ...scriptOrder.map((rel) => {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    return `<script>/* === ${rel} === */\n${escapeScript(src)}\n</script>`;
  })
].join('\n');

const finalHtml = template
  .replace('<!-- INLINE_CSS -->', `<style>\n${css}\n</style>`)
  .replace('<!-- INLINE_SCRIPTS -->', bundledScripts);

fs.writeFileSync(path.join(ROOT, 'TERRA_BREAKER_3D.html'), finalHtml, 'utf8');
fs.writeFileSync(path.join(ROOT, 'index.html'), finalHtml, 'utf8');

const kb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built TERRA_BREAKER_3D.html & index.html successfully (${kb} KB)`);
