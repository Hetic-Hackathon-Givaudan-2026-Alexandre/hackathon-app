# Journal du tech-lead

Deux lignes par soir : ce qui a bloqué, ce qui a été fait, ce qu'on ferait autrement. Sert à la rétrospective.

## Lundi 30 novembre

- **Fait :** site en ligne (Render + Neon, ADR 0008) ; site branché en direct sur l'API Data avec la base en cache (ADR 0009) ; arômes de l'API Data sur la fiche.
- **Bloqué :** `psql` vers Neon bloqué par le wifi de l'école (SQL Editor à la place) ; Render relié au mauvais compte GitHub ; `main` encore en semaine 1 au premier déploiement ; API Data sur ngrok, hors ligne dès que leur PC s'éteint.
- **Autrement :** passer `develop` sur `main` avant de créer le service Render ; mettre l'API Data en ligne en binôme dès le matin.

## Mardi 1er décembre

- **Fait :** PR #40, #43, #44 fusionnées et mises en ligne (#45) ; base Neon mise à jour (SQL Editor) ; `DATA_API_URL` ajoutée dans Render.
- **Bloqué :** `develop` → `main` impossible à fusionner : la PR #39 avait été fusionnée en squash. Réparé par une fusion sans changement de fichiers (PR #46). Conflit sur `lib/data-api.ts` en remettant à jour la branche des arômes : branches empilées.
- **API Data :** hébergée sur Render par l'équipe Data à 14 h 55 (https://trends-api-g16.onrender.com), contrat inchangé ; `DATA_API_URL` mise à jour.
- **Autrement :** `develop` → `main` toujours en merge commit ; attendre la fusion d'une PR avant de créer la branche suivante.

## Mercredi 2 décembre

- **Fait :** révision G16 de l'équipe Product intégrée (la décision d'abord, une action principale « Lancer avec les équipes », cartes du feed, Mes briefs, notifications, compte, design system).
- **Bloqué :** la Product a livré la version compilée du site (un seul `app.js`) et non le code source : sa révision a été reportée à la main dans les composants Next.js.
- **Gardé côté Tech :** la source des données sur chaque fiche, l'avis de l'équipe Data et le bouton PDF, absents de la maquette.
- **Autrement :** demander le code source (patch ou branche) à chaque livraison de design.
- **Données :** le site affiche désormais les 35 tendances de l'API Data (au lieu de 7 réelles et 31 simulées) : script `db/init/007-tendances-api-data.sql`, joué dans Neon. Photos des nouvelles tendances dérivées des visuels design ; bandeau « Démo » retiré (la page « Réel ou simulé ? » reste dans le pied de page), « i » sur le score, globe en simple décor sur téléphone.
