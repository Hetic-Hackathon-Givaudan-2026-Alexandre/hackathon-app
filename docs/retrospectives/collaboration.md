# Rétrospective collaboration

G16, Alexandre (tech-lead), du 9 novembre au 3 décembre 2026.

## Le contexte

Je suis le tech-lead : j'intègre, je déploie et je surveille la qualité du code. L'équipe Data (Rabah et Amir) s'occupe de la collecte, du score, de l'IA et de leur API. L'équipe Product (Elena et Antonin) s'occupe de la direction artistique, des maquettes et des tickets.

Au début, je voyais un tableau de bord un peu « trader » : voir tout de suite si une tendance est réelle et si elle tient. Je n'imaginais pas de 3D, j'avais peur qu'un globe soit trop lourd. L'idée du globe vient des Product, pour voir où une tendance a de l'impact. Je n'étais pas sûr d'avoir des données réelles, ni de savoir comment capter une tendance avec une API.

On a livré un site en ligne (https://givaudan-g16.onrender.com) avec un globe 3D, les 35 tendances réelles de l'API Data lues en direct et des textes d'IA calculés à l'avance par les Data.

## Les dates clés

- 10/11 : socle du projet, choix de l'IA, base PostgreSQL, contrat d'API ([PR #2](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/2), [#4](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/4), [#9](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/9), [#11](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/11)).
- 12/11 : les Product créent 9 tickets de design, je reprends l'interface de la maquette ([PR #26](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/26)).
- 13/11 : j'importe un export des résultats des Data pour avoir des exemples réalistes ([PR #28](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/28)).
- 30/11 : un professeur nous conseille de passer dès maintenant sur une API en ligne. Je mets le site en ligne ([PR #39](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/39)) et je le branche sur l'API des Data ([PR #40](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/40)).
- 01/12 : les Data mettent leur API en ligne sur Render. J'intègre le design final des Product ([PR #59](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/59)).
- 02/12 : j'intègre la dernière révision des Product ([PR #61](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/61)). Je remplace les 31 tendances simulées par les 35 de l'API Data ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)), puis je corrige l'affichage mobile et j'explique le score ([PR #65](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/65)).
- 03/12 : démo technique finale.

## Avec les Data

Dès la première semaine, on a fixé ensemble les données nécessaires, et les Data ont expliqué au groupe leur rôle et leur méthode. On s'est mis d'accord sur la mise en place : ils nous ont dit que leur IA allait pouvoir écrire les textes d'explication, et moi j'intégrais le tout au site. Leurs données collaient à ce que le site affiche, parce qu'on s'était concertés avant. Je leur ai expliqué la base qui garde une copie de leurs réponses si l'API ne répond pas. Quand ils ont mis leur API en ligne, je n'avais plus qu'à la brancher. Ils relisaient et approuvaient mes PR.

Ce qui a coincé : au début je n'affichais que 7 de leurs 35 tendances, le reste était simulé. On l'a corrigé le 02/12 ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)). Et trois tendances n'avaient pas le même nom des deux côtés : j'ai ajouté une table de correspondance.

## Avec les Product

La première semaine, on s'est tous mis d'accord sur la direction artistique, les fonctionnalités et le visuel. Les Product savaient à qui l'outil allait servir, moi je parlais de comment le mettre en place.

Ensuite, pendant que je construisais et hébergeais le site, les Product avançaient sur un artefact Claude très abouti. À chaque nouvelle version, j'intégrais leurs changements ([PR #26](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/26), [#59](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/59), [#61](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/61)), ils faisaient des retours, et on recommençait. Ils relisaient aussi mes PR. On était en îlot à côté des Data, la communication était très bonne.

Le 02/12, en intégrant leur dernière révision, j'ai gardé la source des données et l'avis des Data, que leur version retirait.

## Mes décisions

Je suis content d'avoir mis le site en ligne tôt ([PR #39](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/39)) : on a pu tout tester en conditions réelles, et vérifier qu'il tournait bien, sans lag. Je suis content aussi d'avoir choisi les 35 tendances de l'API ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)) : le plus important, c'était d'avoir les bonnes données.

Je regrette de ne pas avoir vraiment utilisé le kanban GitHub (GitHub Projects). Je ne m'en servais presque pas pour organiser le travail, je n'ai pas fait de spike pour les points incertains : j'utilisais GitHub comme si cet outil n'existait pas.

## Questions du cours

Plus gros blocage : passer des données d'exemple aux vraies données. Au début, on utilisait un export des résultats des Data ([PR #28](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/28)) pour avoir vite des exemples réalistes, ce qui était normal à ce stade : leur API n'était pas encore en ligne. Le 30/11, un professeur nous a conseillé de passer dès maintenant sur une API en ligne, et on l'a fait dans les deux jours ([PR #40](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/40), [#63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)).

Quand j'ai dit non : j'ai préféré les 35 tendances de l'API Data aux 31 tendances inventées du design ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)). J'ai dit que ce n'était pas grave de ne pas avoir de photo pour certaines nouvelles tendances, d'autant que pour certaines saveurs il n'en existe pas vraiment : le plus important, c'était d'avoir les bonnes données.

Les ajustements avec les Data : il y avait des choses à caler entre leur API et le site, comme les noms des tendances ([PR #40](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/40)), l'alignement de la base sur leurs 35 tendances ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)) et les calculs.

Le signal vu trop tard : j'aurais dû mettre directement toutes leurs tendances, demander plus tôt que leur API soit en ligne, et mieux utiliser le repo et le kanban GitHub.

Règle de la semaine 1 : les PR relues et approuvées ont tenu jusqu'au bout, rien n'a été fusionné sans approbation ni CI verte. Celle qui a moins bien tenu : suivre tout le travail du groupe dans le repo et le kanban.

## La prochaine fois

1. Mettre l'API des Data en ligne dès la première semaine, même avec une seule tendance, et la brancher au site dans une PR.
2. Dès le premier jour, écrire avec les Data la liste de toutes leurs tendances avec leur nom exact, dans un fichier du repo relu en PR. Ici, le site n'a eu au début que 7 de leurs 35 tendances, et 3 noms différaient des deux côtés.
3. Mettre tout le travail du groupe dans le kanban GitHub, Data et Product compris, avec un ticket par tâche, et le passer en revue ensemble chaque semaine.
