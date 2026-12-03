# Rétrospective IA

G16, Alexandre (tech-lead).

## Ce que j'ai appris sur l'IA du produit

L'IA du produit est qwen2.5:7b (Ollama). Les Data nous avaient dit qu'elle pourrait écrire les textes d'explication, et c'est ce qu'elle fait. Elle tourne sur le PC des Data, sans carte graphique, en 20 à 40 secondes par tendance. On a donc choisi de calculer les textes une fois à l'avance et de les servir par leur API ([ADR 0010](../adr/0010-ia-en-cache.md)). En ligne, ça coûte 0 €. Un texte qui ne change qu'à chaque collecte n'a pas besoin d'être regénéré à chaque visite.

On a vu une limite en vrai : le texte sur le « parfum gourmand » parle d'un « pic d'intérêt prévu pour 2025 », ce qui est approximatif. C'est pour ça que l'IA explique le score mais ne le calcule jamais : le score vient d'une formule fixe des Data (40 % évolution, 30 % récurrence, 30 % diffusion). Les Data ont validé ce score sur 28 cas (79 % de bons classements), mais personne n'a évalué les textes de l'IA eux-mêmes.

## Ce que j'ai construit avec les Data

Le site appelle leur API côté serveur, attend 3 secondes au maximum, vérifie chaque réponse et traduit les noms qui diffèrent ([PR #40](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/40)). Les chiffres et les textes de l'IA sont gardés en base : si l'API ne répond pas, la fiche affiche cette copie et indique « cache » ([ADR 0009](../adr/0009-api-data-en-direct.md)). J'ai aussi branché leur recommandation d'arôme ([PR #43](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/43)), puis aligné la base sur leurs 35 tendances ([PR #63](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/63)).

## Mes nouvelles compétences

- Appeler une API avec un délai maximum et une copie de secours, pour que le site ne casse pas.
- Travailler avec un assistant de code cadré par des règles écrites (AGENTS.md, [PR #11](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/11)), et relire ce qu'il produit avant de fusionner.
- Des outils que je ne connaissais pas, appris avec l'aide de l'IA : GitHub Projects, la mise en ligne sur Render et Neon, la protection des branches.
- Ce qu'est un ADR et pourquoi il doit rester court : les nôtres, rédigés avec Claude, ont été jugés trop longs par le professeur, puis raccourcis.

## L'IA dans mes futurs projets

Je l'utiliserai pour les tâches répétitives, la mise en forme de documents et les parties techniques complexes, comme le globe 3D ici. Je ne l'utiliserai pas pour le début d'un projet et le brainstorming : ici, on a écrit nos idées sur papier, et je veux garder ça.

## L'IA pour coder

J'ai codé avec Claude, cadré par AGENTS.md. Ça a bien marché pour les éléments complexes comme la planète en 3D, pour un projet très travaillé visuellement, et pour mettre le site à jour à chaque nouvelle version des Product ([PR #59](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/59), [#61](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/61)).

Ça a échoué deux fois. Les ADR, rédigés avec Claude, ont été jugés trop longs et « trop IA ». Et pour donner une photo aux nouvelles tendances, Claude a reteinté des photos existantes : le surimi était en fait des bananes teintées en rose. Je l'ai repéré et ces photos ont été remplacées par une vignette ([PR #65](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/65)).

Pour ces rétrospectives, j'ai écrit mes réponses en vrac ; Claude les a mises en forme et y a ajouté les dates et les liens des PR. Les avis sont les miens.

## Les risques à surveiller

Le premier risque, c'est de dépendre d'une API externe pour tout le site, et d'en tirer des informations utiles sans sortir du sujet. Le deuxième, ce sont les contraintes de calcul : une IA en direct demande des cartes graphiques qu'on ne pouvait pas avoir gratuitement. Le troisième, c'est la performance : j'avais peur d'un site lent sur un PC moins puissant. Ça s'est vérifié : les textures 8K du globe ont figé la carte graphique, on est passés en 4K ([ADR 0011](../adr/0011-globe-v3-courbes-svg.md)), et sur téléphone le globe est devenu un simple décor ([PR #65](https://github.com/Hetic-Hackathon-Givaudan-2026-Alexandre/hackathon-app/pull/65)). Le quatrième, ce sont les secrets : le 30/11, un mot de passe de la base est apparu dans une capture d'écran envoyée à l'assistant. Je l'ai changé aussitôt.
