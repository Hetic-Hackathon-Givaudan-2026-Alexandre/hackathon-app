# Rétrospective : collaboration (vue du tech-lead)

> **Trame à compléter par Alexandre après la démo, avec ses mots.** Les faits datés ci-dessous viennent du dépôt (PR, tickets, tags) et du journal. Les parties « À écrire » attendent votre avis : le cours pénalise un texte générique ou généré, et vérifie qu'aucun autre projet ne pourrait le signer.

- **Équipe :** G16
- **Auteurs :** Alexandre
- **Période :** du 9 novembre au 3 décembre 2026

## Le contexte

- Rôles : Alexandre (tech-lead), équipe Data (Berre250, elaroussiii…), équipe Product (antonindruvent, carronelena…). _À compléter : prénoms et rôles exacts._
- Prévu au départ : _À écrire : ce que vous pensiez livrer le 9 novembre._

## La chronologie

| Date  | Fait                                                                                                | Lien                  |
| ----- | --------------------------------------------------------------------------------------------------- | --------------------- |
| 10/11 | Socle : choix de l'IA, PostgreSQL, contrat d'API, `AGENTS.md`                                       | PR #2, #4, #9, #11    |
| 10/11 | `npm run dev` plante sous Windows (Turbopack)                                                       | ticket #5, PR #6      |
| 12/11 | Tranche verticale de bout en bout, `docker compose up`                                              | PR #14, #15           |
| 12/11 | Product crée 9 tickets de design (#17 à #25) ; interface de la maquette reprise                     | PR #26                |
| 13/11 | Import d'un export SQL des résultats Data (« photo » du 12/11) ; seuil « durable » passé de 70 à 35 | PR #28                |
| 13/11 | Ticket #36 « Brancher l'API de Data » fermé alors que le site n'appelait pas l'API                  | ticket #36            |
| 30/11 | Remarque d'un professeur : l'API Data est copiée, pas branchée. ADR de déploiement, site en ligne   | PR #38, #39           |
| 30/11 | Site branché en direct sur l'API Data, base en cache ; API Data via ngrok hors ligne à 16 h 37      | PR #40                |
| 01/12 | Arômes recommandés par l'API Data ; bandeau démo et page À propos                                   | PR #43, #44           |
| 01/12 | API Data mise en ligne sur Render par l'équipe Data, à la place de ngrok                            | Swagger de l'API Data |
| 01/12 | Faux conflit `develop` / `main` causé par un squash vers `main` ; réparé                            | PR #45, #46           |

## Avec la Data/IA

- Ce qui a marché : _À écrire_ (exemple de fait : le contrat des identifiants relu et approuvé par Berre250 sur la PR #40).
- Difficultés : _À écrire_ (pistes : identifiants différents, `serum-peptides` / `peptide_serum` ; API sur ngrok, dépendante d'un PC allumé).
- Actions et résultat : _À écrire._

## Avec le Product

- Vision et priorités : _À écrire._
- Arbitrages et désaccords : _À écrire_ (pistes : tickets #17 à #25 restés ouverts ; maquettes plus avancées que le code).

## Mes décisions de tech-lead

- Celles qui ont marché : _À écrire._
- Celles que je regrette, et pourquoi : _À écrire_ (piste : importer un fichier SQL le 13/11 au lieu de brancher l'API).

## Questions du cours

- Plus gros blocage, durée, et pourquoi pas moins : _À écrire._
- Quand j'ai dit non au Product, et comment : _À écrire._
- Ce que j'ai fait pour la Data sans l'avoir prévu, ce que nous avons appris : _À écrire._
- Le signal vu trop tard : _À écrire._
- La règle de la semaine 1 qui a tenu, celle qui a été abandonnée : _À écrire._

## La prochaine fois (3 actions au plus, vérifiables)

1. _À écrire_ (exemple de forme : « figer le contrat d'API avec la Data le premier jour, dans un fichier relu en PR »).
2. _À écrire._
3. _À écrire._
