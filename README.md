# TERRA BREAKER 3D — Arène Géographique Multijoueur

Jeu de géographie multijoueur en temps réel sur un globe terrestre 3D interactif (Three.js + Natural Earth 50m, sans noms de pays).

## Jouer en ligne (GitHub Pages)
👉 **https://valouche-22.github.io/Jeu-g-ographie/**

## Fonctionnalités
- **Globe 3D interactif sans étiquettes** (3 thèmes : Obsidienne, Atlas Ivoire, Radar Nocturne) avec frontières vectorielles réelles 50m et détection complète des territoires + distance exacte à la frontière la plus proche.
- **1 253 défis uniques anti-répétition** : Pays Mystère (197), Drapeaux Flash HD (197 via FlagCDN), Capitales Express (197), Silhouettes Radar (168), Voisins Mystères (138), Monuments/Merveilles/Photos Mystères vérifiées (89), et Énigmes culturelles & records (178).
- **12 Modes de jeu** (3 catégories) + **Filtres Région & Difficulté** : Chaos Total, Survie Battle Royale (HP & KO), Duel Esport (Manches gagnantes), Classic Pays, Monuments & Merveilles, Photo Mystère Pure, Drapeaux Flash HD, Capitales Express, Sniper Zéro Erreur (seuil 250 km), Culture & Énigmes, Silhouettes & Voisins, Blitz Extrême.
- **Multijoueur P2P en direct (2 à 5 joueurs)** : création de salon instantanée (`G001`–`G012`), recherche automatique des salons disponibles, manches 100 % synchronisées anti-triche, revanche dans le même salon sans ressaisir le code.
- **Avatars 3D personnalisables**, 4 pouvoirs tactiques (Radar 3D, All-In ×2, Cryo +5s, EMP), emotes broadcast animées et synthétiseur audio Web Audio API.

## Développement local
```bash
node scripts/build.mjs   # Recompile index.html et TERRA_BREAKER_3D.html depuis src/
node scripts/verify.mjs  # Lance la suite de vérification automatisée
node server.mjs          # Lance un serveur local sur http://127.0.0.1:3456
```
