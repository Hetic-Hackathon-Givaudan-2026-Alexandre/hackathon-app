# Rétrospective : l'IA

> **Trame à compléter par Alexandre après la démo, avec ses mots.** Les faits viennent du dépôt. Le cours attend des exemples concrets (prompts, PR, erreurs) et un avis argumenté, ni enthousiaste ni hostile par principe.

- **Équipe :** G16
- **Auteurs :** Alexandre

## Ce que j'ai appris sur l'IA du produit

- Modèle et données : qwen2.5:7b (Ollama) tourne sur le poste de l'équipe Data, 20 à 40 s par tendance sans carte graphique. Il rédige l'explication à partir des chiffres ; il ne calcule pas le score.
- Évaluation : _À écrire_ (piste : la validation sur 28 cas porte sur le score, pas sur les textes de l'IA).

## Ce que j'ai construit pour la Data/IA, ou avec elle

- Contrat : table de correspondance des identifiants (`lib/data-api.ts`), réponses vérifiées avant affichage (PR #40).
- Cache : explications et données gardées en base, source affichée sur la fiche (ADR 0009, 0010).
- Intégration : recommandation d'arôme lue sur `/trends/{id}/aromes` (PR #43).
- Déploiement : _À écrire_ (API Data sur ngrok ou sur Render ?).

## Mes nouvelles compétences en IA

_À écrire : ce que vous ne saviez pas faire il y a deux semaines._

## L'IA dans de futurs projets

_À écrire : quand elle apporte de la valeur, quand elle ne vaut pas son coût_ (piste : ici, une explication pré-calculée suffit ; un appel en direct coûterait un GPU ou une clé payante pour un texte qui change une fois par collecte).

## L'IA pour coder

- Outils : assistant de code (Claude), cadré par `AGENTS.md` et `CLAUDE.md` (PR #11). _À compléter : autres outils._
- Ce qui a marché, avec exemples : _À écrire._
- Ce qui a échoué, avec exemples : _À écrire_ (pistes vérifiables : ADR jugés trop longs et « trop IA » par le professeur, puis raccourcis ; une affirmation erronée sur le format de l'API Data, corrigée ensuite).

## Les risques à surveiller, en tant que tech-lead

_À écrire à partir de ce que vous avez observé dans ce projet_ (pistes du cours : code non compris, dépendances inventées, fuites de clés dans les prompts, charge de relecture). Faits de ce projet : un mot de passe de base de données affiché dans une capture d'écran le 30/11, changé aussitôt ; des fichiers produits par l'assistant relus en PR par un membre de l'équipe.
