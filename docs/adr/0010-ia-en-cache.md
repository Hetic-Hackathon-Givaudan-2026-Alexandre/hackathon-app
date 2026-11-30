# 0010. En ligne, afficher des réponses de l'IA pré-calculées

- **Statut :** acceptée
- **Date :** 2026-11-30
- **Décideurs :** Alexandre (tech-lead), équipe Data
- **Remplace :** 0002

## Contexte

L'ADR 0002 appelait l'IA en direct (Ollama en dev, Claude en démo). En ligne, il n'y a pas de carte graphique gratuite, une API commerciale coûte de l'argent, et le lien doit marcher jusqu'au 31 décembre sans nos machines.

## Options

- **Appeler l'IA en direct** : impossible à 0 € et sans GPU.
- **Une API commerciale (Claude)** : payante, et une clé à protéger.
- **Des réponses pré-calculées** : l'équipe Data fait tourner qwen2.5:7b sur son poste après chaque collecte, et le site affiche ces textes.

## Décision

Les explications et recommandations sont pré-calculées par l'équipe Data, puis lues sur leur API et gardées dans la table `analyses`. Le site ne rappelle pas l'IA en ligne (`AI_BASE_URL` vide sur Render) : sans texte en base, il affiche une phrase calculée à partir des 3 critères (ADR 0006). Chaque texte indique son modèle, et chaque fiche sa source (ADR 0009). La recherche client classe alors les tendances par mots-clés et le dit.

## Conséquences

- Coût nul, réponse immédiate, même texte à chaque visite.
- Un texte n'est mis à jour qu'après une nouvelle collecte de l'équipe Data.
- En dev, on peut toujours brancher Ollama avec `AI_BASE_URL`.
