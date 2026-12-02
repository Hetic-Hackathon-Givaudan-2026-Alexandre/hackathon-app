# 0011. Globe v3 (lueur, villes, arcs) et courbes en SVG

- **Statut :** acceptée (validée par Alexandre le 2026-12-01)
- **Date :** 2026-11-12
- **Décideurs :** Antonin (design), à valider par Alexandre (tech-lead)
- **Complète :** ADR 0007 (Terre réaliste avec Three.js)

## Contexte

Les maquettes « Trend Intelligence » (accueil, fiche yuzu, onglets Alternatives, Prix et Historique) montrent une vraie Terre en haute définition : continents, nuages, lumières des villes, halo bleu de l'atmosphère, et des régions qui s'allument en vert quand une tendance y monte. Le globe actuel (bibliothèque `cobe`) est un globe de points : il ne peut pas ressembler aux maquettes.

Les maquettes montrent aussi des courbes vertes lumineuses (dégradé, point final qui brille, bulle au survol, clic pour choisir un mois). L'ADR 0001 prévoit Recharts pour les graphiques.

## Options

### A. Garder `cobe` et Recharts

- Avantages : aucune nouvelle dépendance.
- Inconvénients : globe de points, loin des maquettes ; les courbes Recharts demandent beaucoup de réglages pour obtenir la lueur et l'interaction de la vue Historique.

### B. `three.js` pour le globe, courbes en SVG écrites à la main

- Avantages : rendu photoréaliste (textures NASA Blue Marble 4K, domaine public), rotation et zoom à la souris ou au doigt, zones vertes par pays ; courbes nettes en HD, sans dépendance.
- Inconvénients : `three` pèse environ 170 ko gzip (chargé à part, seulement quand le globe s'affiche) ; environ 3,5 Mo de textures 4K dans `public/textures/` (le jeu 8K a été écarté : son envoi à la carte graphique gelait la page).

### C. Une bibliothèque de globe toute faite (`globe.gl`, `react-globe.gl`)

- Avantages : moins de code.
- Inconvénients : rendu moins proche des maquettes (pas de lumières des villes en vert, pas d'ombre des nuages) et une dépendance de plus au-dessus de three.js.

## Décision

Option B. Le globe est dans `app/components/globe/scene.ts` (three.js, sans React, avec les passes de post-traitement fournies par three : lueur `UnrealBloomPass` et sortie `OutputPass`) et `app/components/Globe.tsx` (points et étiquettes en HTML). Les courbes sont dans `app/components/CourbeLumineuse.tsx` (SVG). Cette décision remplace « Les graphiques utiliseront Recharts » de l'ADR 0001 pour ces écrans.

Les 40 tendances ajoutées au jeu de données (`db/init/002-seed.sql`) s'inspirent des rapports de tendances 2025-2026 (McCormick, Kerry, Datassential, T. Hasegawa, Tastewise, Spate, Cosmetics Business) ; leurs courbes et scores restent simulés.

Les pays producteurs (`lib/ressources.ts`) et les combinaisons de tendances (`lib/combinaisons.ts`) sont aussi calculés côté front, simulés, en attendant les données achats.

Les chiffres des maquettes absents de la base (mentions, vues, interactions, pays actifs, prix, cycle de vie par mois, intensité par région) sont calculés dans `lib/indicateurs.ts` à partir des colonnes existantes. Ils sont simulés, déterministes, et annoncés comme tels. Aucune route ni aucun champ n'est ajouté à `openapi.yaml`.

## Conséquences

- Positives : rendu fidèle aux maquettes ; globe interactif (163 villes lumineuses, arcs de propagation) ; images décodées hors du fil principal et gardées en cache entre les pages ; résolution qui s'adapte à la machine ; aucun changement d'API.
- Négatives acceptées : dépendances `three` et `@types/three` ; `cobe` et `recharts` ne servent plus et peuvent être retirés ; WebGL est requis (un message s'affiche s'il manque).
- À revoir si : l'équipe Data livre les vraies mesures d'audience et de prix (remplacer `lib/indicateurs.ts` par une lecture en base).
