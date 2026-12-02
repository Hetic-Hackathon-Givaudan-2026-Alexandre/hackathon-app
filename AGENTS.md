# AGENTS.md — consignes pour l'assistant de code

Projet : prototype Next.js (TypeScript) du Détecteur de tendances Givaudan. Une page de radar (`app/page.tsx`), une API (`app/api/`), une base PostgreSQL (service `db` de `compose.yaml`) et un appel à l'IA (`lib/ia.ts`).

## Lancer

Toutes les commandes se lancent dans le dev container (`/workspace`).

- Installer : `npm ci`
- Démarrer : `npm run dev`, puis ouvrir http://localhost:3000
- Vérifier l'API et la base : `curl http://localhost:3000/api/health` doit renvoyer `"status":"ok"` et la version de PostgreSQL
- Lire la base : `psql postgres://app:app@db:5432/app -c "SELECT id, nom FROM trends"`
- Lancer toute l'application comme en démo (depuis la machine, pas le conteneur) : `docker compose up --build`, puis http://localhost:8080
- Avant de dire qu'une tâche est finie, lancer les contrôles de la CI : `npm run lint`, `npm run format:check`, `npm run build`. Les trois doivent passer.

## Règles

- Le contrat de l'API est `openapi.yaml`. Coder contre ce contrat ; ne jamais inventer une route ou un champ absent. Si une route doit changer, modifier d'abord `openapi.yaml`.
- Routes d'API : un dossier par route dans `app/api/`, fichier `route.ts`.
- Logique métier et score : `lib/trends.ts`. Les composants n'implémentent pas de calcul de score.
- Base : tables `trends`, `aromes` (catalogue simulé) et `analyses` ; schéma dans `db/init/001-schema.sql`, données de test dans `db/init/002-seed.sql`, joués au premier démarrage seulement (supprimer `db/data/` pour les rejouer). Accès SQL uniquement via `lib/db.ts`, requêtes paramétrées (`$1`). Toute donnée simulée garde `simule = true`. Les tendances sont celles de l'API Data (`db/init/007-tendances-api-data.sql`) ; un identifiant qui diffère de l'API se déclare dans `CORRESPONDANCE` (`lib/data-api.ts`).
- IA : uniquement via `demanderJson` de `lib/ia.ts`, toujours avec un délai maximal et un repli calculé, et en vérifiant que les identifiants renvoyés existent (ADR 0006) ; côté serveur, via l'API compatible OpenAI configurée par `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` (`.env.local`, modèle dans `.env.example`) : Ollama en dev, Claude en démo (ADR 0002). N'envoyer que des indicateurs agrégés.
- Pages (document Product « Fonctionnalités du MVP », cas de démo : yuzu) : `/` accueil : globe puis feed en mur d'épingles (depuis hier, tendances en hausse, associations proposées, prochains marchés ; analyses rédigées à partir des données), `/recherche?q=` Mes briefs (recherche client et briefs simulés), `/tendance/[id]` fiche (la décision d'abord, puis un onglet par question : Pourquoi, Accords, Matière, Prix, Diffusion), `/suivies` mes tendances, `/tendance/[id]/piste` note à proposer, `/notifications`, `/compte` (profil de démo) et `/design-system` (révision G16 de l'équipe Product). Composants serveur qui lisent la base via `lib/trends.ts` et `lib/catalogue.ts`.
- Données réelles : API de l'équipe Data via `lib/data-api.ts` uniquement (côté serveur, `DATA_API_URL`, délai 3 s, réponses vérifiées), avec la base comme cache (ADR 0009). Champ `source` : `api`, `cache` ou `simule`.
- Code utilisable dans le navigateur : importer depuis `lib/modele.ts` (jamais `lib/trends.ts`, qui charge le pilote PostgreSQL). Suivi des tendances : `lib/suivi.ts` ; lancements envoyés aux équipes (simulés) : `lib/lancements.ts` ; briefs clients simulés : `lib/briefs.ts` ; avis personnel « j'investirais ou pas » : `lib/avis.ts` (localStorage, pas de compte, jamais calculé par l'IA).
- Courbes (SVG, `CourbeLumineuse`) et globe 3D (Three.js, `app/components/globe/`, textures dans `public/textures/`, ADR 0007 et 0011) uniquement dans `app/components/` (composants `'use client'`). Chiffres simulés des maquettes (audience, prix, cycle de vie, producteurs, combinaisons) : `lib/indicateurs.ts`, `lib/ressources.ts`, `lib/combinaisons.ts`.
- Styles : DA « Trend Intelligence » des maquettes (fond espace, panneaux `.verre`, vert `lueur`, orange `givaudan` pour l'action). Couleurs définies dans `@theme` de `app/globals.css` ; pas de nouveau fichier CSS.
- Git : une branche `feature/…` depuis `develop` par ticket, PR vers `develop` avec `Closes #numéro` dans la description, fusion en « Squash and merge ».

## Décisions

- Lire `docs/adr/` avant d'ajouter une dépendance ou de changer d'outil.
- Ne jamais contredire un ADR au statut « acceptée ». Si un changement s'impose, rédiger un nouvel ADR à partir de `docs/adr/0000-modele.md`, puis s'arrêter et demander une relecture.

## À ne pas faire

- Contourner les hooks (`git commit --no-verify`) ou désactiver une règle ESLint sans justification écrite dans `eslint.config.mjs`.
- Installer des dépendances ou committer hors du dev container.
- Écrire une clé API, un mot de passe ou un `.env` dans le code ou dans git.
- Pousser directement sur `main` ou `develop`.
- Lancer `/init` (il écraserait `CLAUDE.md`).
