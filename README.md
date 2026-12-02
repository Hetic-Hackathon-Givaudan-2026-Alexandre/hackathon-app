# Détecteur de tendances — Givaudan AI Challenge 2026

**En ligne : https://givaudan-g16.onrender.com** (hébergement gratuit : après 15 min sans visite, le premier chargement prend environ 1 minute).

Thématique 03 : « De la tendance émergente aux opportunités de demain ».

Prototype d'un outil qui repère les signaux faibles (réseaux sociaux, recherches web, actualités, brevets, données de consommation), les regroupe en tendances alimentaires et olfactives, leur donne un score et explique **pourquoi une tendance mérite d'être suivie ou non** : buzz passager ou tendance durable.

## Ce qui est réel, ce qui est simulé

| Donnée                                                                                                                                         | Statut                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Score, sous-scores, courbe, confiance et sources de 7 tendances (yuzu, matcha, ube, sérum aux peptides, pistache, kombucha, chocolat de Dubaï) | **Réel** : API de l'équipe Data (Google Trends France, Wikipedia, Google News)                       |
| 31 autres tendances                                                                                                                            | **Simulé** (`db/init/002-seed.sql`, colonne `simule`)                                                |
| Catalogue d'arômes (prix, disponibilité, délais)                                                                                               | **Simulé**                                                                                           |
| Explications et recommandations                                                                                                                | **IA** : pré-calculées par l'équipe Data (qwen2.5:7b), jamais appelées en direct en ligne (ADR 0010) |

Le détail est aussi sur la page `/a-propos` du site.

## Architecture

```
Navigateur → site Next.js (Render) ─┬─ PostgreSQL (Neon) : données et cache
                                    └─ API de l'équipe Data (DATA_API_URL), délai 3 s
```

Textures du globe (`public/textures/`) : NASA Visible Earth (Blue Marble, Earth at Night, topographie), domaine public. Photos des tendances (`public/images/tendances/`) : fournies par l'équipe design, droits à vérifier avant diffusion publique.

- Le serveur appelle l'API Data (`lib/data-api.ts`) ; si elle ne répond pas, il affiche la base, marquée « Cache » (ADR 0009).
- Contrat de notre API : `openapi.yaml`. Contrat de l'API Data : son Swagger (`/docs`).
- Hébergement : Render + Neon, 0 €, sans carte bancaire (ADR 0008).

## Démarrer (nouvel arrivant)

### 1. Installer, une seule fois, sur votre machine

- [Docker Desktop](https://www.docker.com/products/docker-desktop/), lancé avant d'ouvrir le projet
- [VS Code](https://code.visualstudio.com/) avec l'extension **Dev Containers** (`ms-vscode-remote.remote-containers`)
- [Git](https://git-scm.com/downloads)
- [Ollama](https://ollama.com/download) pour l'IA gratuite, puis dans un terminal de votre machine :
  ```bash
  ollama pull llama3.2:1b
  ```

### 2. Lancer le projet

1. Cloner : `git clone https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app.git`
2. Dans VS Code : **File → Open Folder**, choisir `hackathon-app`, puis cliquer sur **Reopen in Container** (ou `F1` → **Dev Containers: Reopen in Container**).
   Le premier lancement prend quelques minutes : il construit le conteneur, démarre PostgreSQL, crée `.env.local` depuis `.env.example` et lance `npm ci`.
3. Dans le terminal de VS Code (il s'ouvre dans le conteneur) :
   ```bash
   npm run dev
   ```
4. Ouvrir http://localhost:3000 : les tendances s'affichent avec leur score.

Pour lire l'API Data en local, mettre son adresse dans `.env.local` (`DATA_API_URL=…`). Vide : le site lit seulement la base.

### 3. Vérifier

| Vérification     | Commande (terminal du conteneur)                                      | Résultat attendu                          |
| ---------------- | --------------------------------------------------------------------- | ----------------------------------------- |
| API + base       | `curl localhost:3000/api/health`                                      | `"status":"ok"` et la version PostgreSQL  |
| Données          | `psql postgres://app:app@db:5432/app -c "SELECT id, nom FROM trends"` | 13 tendances                              |
| IA               | `curl -X POST localhost:3000/api/trends/dubai-chocolate/analyse`      | une `recommandation` et une `explication` |
| Analyses gardées | `psql postgres://app:app@db:5432/app -c "SELECT * FROM analyses"`     | une ligne par analyse                     |

### En cas de problème

- **`Fournisseur d'IA indisponible`** : Ollama n'est pas lancé sur votre machine, ou le modèle n'est pas téléchargé (`ollama pull llama3.2:1b`).
- **`base injoignable`** : le service `db` ne tourne pas. Dans VS Code : `F1` → **Dev Containers: Rebuild Container**.
- **Rejouer le schéma ou les données de test** : supprimer le dossier `db/data/`, puis **Rebuild Container**.
- **Utiliser Claude au lieu d'Ollama** : modifier les trois lignes `AI_` de `.env.local` (exemple commenté dans `.env.example`), puis relancer `npm run dev`.

## Lancer toute l'application (démo)

Depuis un terminal **de votre machine** (PowerShell, pas le dev container), à la racine du projet :

```bash
docker compose up --build
```

Puis ouvrir http://localhost:8080. Ollama doit tourner sur la machine pour que l'IA rédige ; sinon l'application affiche des textes calculés.

- Arrêter : `Ctrl + C`, puis `docker compose down`
- Repartir des données de test (obligatoire après un changement de `db/init/`) : `docker compose down`, supprimer le dossier `db/data/`, puis `docker compose up --build`
- Démo avec Claude : créer un fichier `.env` à la racine avec `AI_BASE_URL=https://api.anthropic.com/v1`, `AI_MODEL=claude-haiku-5-5` et `AI_API_KEY=votre-cle`

### Parcours de démo (cas yuzu)

Voir `docs/demo/script-de-demo.md`. En bref : recherche « boisson aux agrumes pour l'Asie » → fiche yuzu (21/100, buzz, données réelles) → l'équipe Data recommande la bergamote → contre-exemple ube (60/100, durable) → fiche PDF et « Proposer en co-création ».

## Mise en ligne

- `develop` → `main` par pull request (CI verte) ; chaque push sur `main` redéploie le site sur Render.
- Variables dans la console Render, jamais dans le code : `DATABASE_URL` (Neon, `sslmode=require`) et `DATA_API_URL`.
- `db/init/` n'est joué qu'en local : sur Neon, chaque nouveau fichier SQL se joue une fois dans le **SQL Editor**.
- Vérifier : `/api/health` renvoie `"status":"ok"`, puis le parcours de démo en navigation privée.

## Commandes

| Commande               | Rôle                          |
| ---------------------- | ----------------------------- |
| `npm run dev`          | serveur de développement      |
| `npm run lint`         | ESLint                        |
| `npm run format`       | formate le code avec Prettier |
| `npm run format:check` | vérifie le formatage (CI)     |
| `npm run build`        | build de production (CI)      |

## Organisation du dépôt

```
app/            pages et routes d'API Next.js (app/api/)
lib/            base (db.ts), tendances (trends.ts), API Data (data-api.ts), arômes (catalogue.ts), IA (ia.ts)
db/init/        schéma et données de test PostgreSQL
docs/adr/       décisions d'architecture (0008 déploiement, 0009 API Data, 0010 IA en cache)
docs/demo/      script de démo et priorités (MoSCoW)
docs/equipe/    qui décide quoi entre Data, Product et Tech
docs/notes/     journal du tech-lead (pour la rétrospective)
openapi.yaml    contrat de l'API
AGENTS.md       consignes pour l'assistant de code
```

## Travailler à plusieurs

- Branches : `main` (démontrable), `develop` (intégration, par défaut), `feature/*`, `hotfix/*`.
- Chaque tâche part d'un ticket du tableau GitHub Projects, puis d'une branche `feature/…` et d'une pull request vers `develop` contenant `Closes #numéro`.
- `main` et `develop` sont protégées : pull request, une approbation et le check `qualite` vert obligatoires.
- Committer **depuis le dev container** : le hook `pre-commit` (ESLint + Prettier) y est installé.

## Équipe

| Nom       | Rôle      |
| --------- | --------- |
| Alexandre | Tech-lead |
| …         | Data      |
| …         | Product   |
