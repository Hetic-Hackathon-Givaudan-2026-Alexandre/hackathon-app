# 0008. Déployer le site sur Render avec une base Neon

- **Statut :** acceptée (révisée le 2026-12-01 : critères pondérés, API Data, IA, retour arrière)
- **Date :** 2026-11-30
- **Décideurs :** Alexandre (tech-lead), équipes Data et Product

## Contexte

Le jury veut un lien public qui marche sans nos machines, du 3 au 31 décembre. Contraintes : 0 €, sans carte bancaire ; le site est déjà une image Docker (ADR 0005) qui sert le front et l'API Next.js ; les données sont dans PostgreSQL (ADR 0003) ; aucun secret dans l'image ; pas de carte graphique gratuite pour l'IA ; l'API de l'équipe Data est un service à part.

## Critères

Fixés avant de comparer les offres.

- **Éliminatoires :** gratuit sans carte bancaire ; accepte notre `Dockerfile` ; joignable jusqu'au 31 décembre sans intervention ; secrets saisis hors de l'image.
- **Notés de 1 à 3, avec un poids :** disponibilité (réveil, pause) × 3 ; déploiement automatique depuis `main` × 2 ; effort de mise en place × 2 ; région UE × 1.

## Options

Offres relevées le 30 novembre 2026 (page « Déployer » du cours, vérifiées sur Render et Neon à la création des comptes).

| Option                          | Éliminatoires                                | Disponibilité ×3                            | Auto `main` ×2        | Effort ×2 | UE ×1 | Total  |
| ------------------------------- | -------------------------------------------- | ------------------------------------------- | --------------------- | --------- | ----- | ------ |
| **Render (site) + Neon (base)** | OK                                           | 2 (veille après 15 min, réveil ≈ 1 min)     | 3                     | 3         | 3     | **21** |
| Render (site) + Supabase (base) | OK                                           | 1 (base en pause après 7 jours sans visite) | 3                     | 3         | 3     | 18     |
| Azure for Students              | OK (crédit de 100 $)                         | 2                                           | 2 (workflow à écrire) | 1         | 3     | 15     |
| Render (site) + base Render     | Non : la base gratuite expire après 30 jours |                                             |                       |           |       |        |
| Railway                         | Non : payant après 30 jours                  |                                             |                       |           |       |        |
| Koyeb, Fly.io                   | Non : carte bancaire demandée                |                                             |                       |           |       |        |
| Vercel                          | Non : ne lance pas notre image Docker        |                                             |                       |           |       |        |

## Décision

- **Site (front + API Next.js) :** Render, offre gratuite, Francfort, construit par Render depuis notre `Dockerfile` (multi-étapes, Node 24 trixie, `USER node`, port lu dans `PORT`).
- **Base :** Neon, PostgreSQL 17, Francfort, connexion TLS (`sslmode` dans `DATABASE_URL`).
- **API Data :** service FastAPI de l'équipe Data, hébergé par elle sur Render (Francfort), appelé par notre serveur à l'adresse `DATA_API_URL` (ADR 0009).
- Raison : seule option sans pause de la base avant le 31 décembre, avec un déploiement automatique et sans carte bancaire.

## Stratégie de déploiement

- **Déclenchement :** `feature/…` → `develop` (squash), puis `develop` → `main` par pull request, CI `qualite` verte, en **merge commit** (un squash vers `main` a créé un faux conflit le 1er décembre, PR #46). Chaque push sur `main` redéploie le site.
- **Secrets :** `DATABASE_URL` et `DATA_API_URL` saisies dans la console Render uniquement. `.dockerignore` exclut `.env*` ; vérifié avec `docker history` et une recherche de `.env` dans l'image.
- **Schéma de la base :** `db/init/` n'est joué que par l'image Postgres locale. Sur Neon, chaque fichier SQL est joué une fois dans le SQL Editor (le port 5432 est bloqué par le wifi de l'école), **avant** de déployer le code qui en dépend.
- **IA :** aucun appel en ligne ; explications pré-calculées par l'équipe Data et gardées en base (ADR 0010).
- **Vérification :** Render attend que `/api/health` réponde avant de basculer ; puis, en navigation privée et en 4G : `/api/health`, bandeau démo, `/a-propos`, fiche yuzu (source affichée).
- **Retour arrière :** bouton **Rollback** sur un déploiement précédent dans la console Render ; le code reste à corriger par une pull request.

## Conséquences

- Lien public à 0 €, mis à jour à chaque fusion sur `main`.
- Sacrifié : la disponibilité immédiate. Après 15 minutes sans visite, le premier chargement prend environ 1 minute ; on réveille le site 10 minutes avant chaque démo, et la page À propos le dit.
- Risque accepté : si l'API Data ne répond pas, le site affiche ses dernières données en cache (ADR 0009).
- Réversible : image Docker et PostgreSQL standards.
- **À revoir si** le prototype sert à de vrais utilisateurs (offre payante sans veille), si la base dépasse la limite gratuite de Neon, ou si Render ou Neon changent leurs offres gratuites.
