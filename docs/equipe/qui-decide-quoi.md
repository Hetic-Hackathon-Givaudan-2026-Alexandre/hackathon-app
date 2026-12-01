# Qui décide quoi (Data, Product, Tech)

Brouillon du tech-lead, **à relire et corriger ensemble**. En cas de désaccord, on relit ce tableau plutôt que de réécrire le code de l'autre.

| Sujet                                                | Qui décide               | Rôle des autres                                          |
| ---------------------------------------------------- | ------------------------ | -------------------------------------------------------- |
| Modèle, prompt, données collectées                   | Data                     | Tech propose, ne tranche pas                             |
| Formule et seuils du score (≥ 35 durable)            | Data                     | Tech applique dans `lib/modele.ts`                       |
| « La réponse est-elle bonne ? » (validation, 28 cas) | Data                     | Tech fournit les outils                                  |
| Contrat d'API (routes, champs, identifiants)         | Data et Tech ensemble    | Tech veille au respect (`lib/data-api.ts`, Swagger Data) |
| Service de l'API Data (FastAPI, hébergement)         | Tech construit avec Data | Data tape, Tech guide                                    |
| Git, CI, déploiement du site                         | Tech                     | —                                                        |
| Parcours, écrans, contenu de la démo                 | Product                  | Tech dit ce qui est faisable                             |
| Ce qui est coupé (Won't)                             | Product et Tech          | dit à voix haute à la démo                               |
