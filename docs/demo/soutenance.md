# Soutenance du jeudi 3 décembre (environ 20 min)

Déroulé de la page « Évaluation » du cours. Démonstration **sur le lien public**, jamais sur `localhost`.

## Avant de passer

- [ ] 10 min avant : ouvrir https://givaudan-g16.onrender.com/api/health (réveil du site), puis l'API Data (`/health`) si elle est en ligne.
- [ ] Ouvrir les onglets du parcours en navigation privée : accueil, recherche, fiche yuzu, fiche ube, À propos.
- [ ] Plan B prêt : vidéo du parcours **enregistrée sur la production** (à utiliser seulement si le réseau tombe).
- [ ] Dire ce qui est simulé **avant** qu'on le demande (bandeau, page À propos).

## 1. Démo (7 min) : Product mène, Tech au clavier

Parcours de `docs/demo/script-de-demo.md` : demande client « boisson aux agrumes pour l'Asie » → fiche yuzu (21/100, buzz, données réelles, source affichée) → arôme bergamote recommandé par l'équipe Data → contre-exemple ube (60/100, durable) → fiche PDF et « Proposer en co-création ».

## 2. Arbitrages (4 min)

- **Fait :** parcours complet en ligne ; données réelles pour les 35 tendances de l'API Data (plus de tendances simulées) ; source visible sur chaque fiche ; recommandation d'arôme de l'équipe Data.
- **Sacrifié, et pourquoi :**
  - IA en direct en ligne → pas de GPU gratuit ; textes pré-calculés (ADR 0010).
  - Comptes utilisateurs → favoris dans le navigateur, profil de démo.
  - Envoi réel de la note → bouton simulé.
  - Une partie des maquettes Product → priorité au parcours de démo (MoSCoW).
- **Choix difficile :** le yuzu, notre cas de démo, est tombé de 82 (simulé) à 21 avec les vraies données. On a suivi les données, et le seuil « durable » a été fixé à 35 sur la validation de l'équipe Data (79 % de bons classements sur 28 cas).

## 3. Déploiement (4 min)

- Schéma : navigateur → site Next.js (Render) → PostgreSQL (Neon) + API Data (`DATA_API_URL`).
- Pourquoi Render + Neon : grille pondérée de l'ADR 0008 (0 €, sans carte, base sans expiration, déploiement auto depuis `main`).
- Adaptations : SQL joué dans le SQL Editor de Neon ; secrets uniquement dans Render ; `develop` → `main` en merge commit.
- Cache de l'IA et des données : si l'API Data ne répond pas en 3 s, la fiche affiche « Cache » et la date de collecte (ADR 0009, 0010). Montrer une capture de ce cas.
- Sécurité : aucun secret dans le dépôt ni dans l'image ; `npm audit --omit=dev` : 0 vulnérabilité en production.

## 4. La semaine du tech-lead (2 min)

À dire avec vos mots, à partir de `docs/notes/journal.md` : un blocage, une décision, ce que vous referiez autrement.

## 5. Questions (3 min) : réponses prêtes

| Question probable                    | Réponse courte                                                                    |
| ------------------------------------ | --------------------------------------------------------------------------------- |
| L'IA calcule-t-elle le score ?       | Non : formule de l'équipe Data (40/30/30), l'IA n'écrit que l'explication.        |
| Et si l'API Data tombe ?             | La fiche affiche le cache et le dit ; le site ne plante pas.                      |
| Pourquoi pas d'IA en direct ?        | Pas de GPU gratuit ; coût et clé à protéger pour une API commerciale.             |
| Qu'est-ce qui est simulé ?           | Catalogue d'arômes, 6 tendances, pays du globe, envoi de la note (page À propos). |
| Pourquoi le site est lent au début ? | Offre gratuite en veille après 15 min ; réveil d'environ 1 min.                   |
