# 0008. Déployer le site sur Render avec une base Neon

- **Statut :** proposée
- **Date :** 2026-11-30
- **Décideurs :** Alexandre (tech-lead), équipes Data et Product

## Contexte

Le jury veut un lien public qui marche sans nos machines, du 3 au 31 décembre. Budget : 0 €, sans carte bancaire. Le site est déjà une image Docker (ADR 0005) et utilise PostgreSQL (ADR 0003).

## Critères

Éliminatoires : gratuit sans carte, accepte un Dockerfile, en ligne jusqu'au 31 décembre, secrets hors de l'image.
Notés de 1 à 3 : temps de réveil, déploiement automatique depuis `main`, région UE, effort.

## Options

| Option                      | Éliminatoires                         | Réveil | Auto depuis `main` | UE  | Effort | Total |
| --------------------------- | ------------------------------------- | ------ | ------------------ | --- | ------ | ----- |
| Render (site) + Neon (base) | OK                                    | 1      | 3                  | 3   | 3      | 10    |
| Render (site) + base Render | Non : la base expire après 30 jours   |        |                    |     |        |       |
| Railway                     | Non : payant après 30 jours           |        |                    |     |        |       |
| Koyeb, Fly.io               | Non : carte bancaire demandée         |        |                    |     |        |       |
| Vercel                      | Non : ne lance pas notre image Docker |        |                    |     |        |       |

## Décision

Le site tourne sur Render (offre gratuite, Francfort), construit depuis notre `Dockerfile`. La base est chez Neon (PostgreSQL 17, Francfort), en TLS (`sslmode=require`). `DATABASE_URL` est saisie uniquement dans la console Render.

## Stratégie de déploiement

`develop` → `main` par pull request avec CI verte. Chaque push sur `main` redéploie le site. Render vérifie `/api/health` avant de basculer. En cas de problème, on redéploie la version précédente depuis la console Render. Le schéma et les données sont joués une fois sur Neon avec `psql`.

## Conséquences

- Un lien public à 0 €, mis à jour à chaque fusion sur `main`.
- Après 15 minutes sans visite, le site se met en veille : le premier chargement prend environ 1 minute. On l'ouvre avant chaque démo.
- Pas d'IA en direct en ligne (pas de GPU gratuit) : on affiche les explications en cache (ADR à venir).
- On pourrait changer d'hébergeur facilement : c'est une image Docker standard et une base PostgreSQL standard.
