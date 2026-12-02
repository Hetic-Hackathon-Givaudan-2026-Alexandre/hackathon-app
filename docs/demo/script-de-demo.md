# Script de démo et priorités (brouillon Tech, à valider avec le Product)

Le Product décide du parcours ; le Tech dit ce qui est faisable. Gel du code : **mercredi 2 décembre au soir**. Ensuite, seulement des corrections, vérifiées sur le lien en ligne.

## Le parcours (environ 3 minutes, sur le lien en ligne)

Camille, cheffe de produit Taste, reçoit une demande : « une boisson aux agrumes pour l'Asie ».

1. **Accueil** : le globe interactif (glisser pour tourner, molette pour zoomer). Ouvrir le site 10 minutes avant (réveil de l'hébergement et de l'API Data).
2. **Recherche** (Ctrl+K ou « Répondre à un brief client ») : « agrumes ». Le yuzu sort.
3. **Fiche yuzu, Aperçu** : 21/100, « Tendance en déclin », pastille « Données Data · en direct ». Phrase clé : _« On pensait le yuzu durable ; les vraies données montrent un pic en mai 2023, puis un déclin. »_
4. **Onglet Prix** : matière sous tension, l'équipe Data recommande la bergamote.
5. **Onglet Historique** : la vraie courbe Google Trends sur 5 ans.
6. **Contre-exemple durable** : fiche ube, 60/100, arôme à développer (6 mois).
7. **Générer et envoyer la fiche (PDF)** puis **Proposer en co-création** (envoi simulé).
8. **À propos** : ce qui est réel, simulé, écrit par l'IA.

Plan B si l'API Data est éteinte : la fiche affiche « Cache » avec la date de collecte. Le dire : c'est prévu (ADR 0009).

## MoSCoW

| Priorité | Fonctionnalité                                                                | État                      |
| -------- | ----------------------------------------------------------------------------- | ------------------------- |
| Must     | Lien public (Render + Neon)                                                   | fait                      |
| Must     | Score, critères et courbe réels via l'API Data, avec repli en cache           | fait                      |
| Must     | Source affichée (direct, cache, simulé) + bandeau démo + page À propos        | fait                      |
| Must     | Recherche client, fiche, fiche PDF, « Proposer en co-création »               | fait                      |
| Should   | Arômes recommandés par l'API Data                                             | fait                      |
| Should   | API Data hébergée (Render) au lieu de ngrok                                   | fait par Data (01/12)     |
| Should   | Design final de l'équipe Product (globe, photos, fiche à onglets)             | fait (ADR 0011)           |
| Could    | Masquer les 6 tendances simulées du fil du jour                               | à décider avec le Product |
| Won't    | Comptes utilisateurs (favoris dans le navigateur, profil « Camille » de démo) | dit à la démo             |
| Won't    | Envoi réel de la note (bouton simulé)                                         | dit à la démo             |
| Won't    | IA appelée en direct en ligne (pas de GPU gratuit, ADR 0010)                  | dit à la démo             |
| Won't    | Plusieurs langues : français seulement                                        | dit à la démo             |
