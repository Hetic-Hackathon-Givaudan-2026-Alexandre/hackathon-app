# 0009. Lire l'API Data en direct, avec la base comme cache

- **Statut :** acceptée
- **Date :** 2026-11-30
- **Décideurs :** Alexandre (tech-lead), équipe Data

## Contexte

En semaine 1, on copiait les résultats Data dans notre base (`003-donnees-reelles.sql`) : une photo du 12/11, sans lien avec leur API. Le site doit maintenant appeler l'API de l'équipe Data. Elle n'est pas toujours joignable (veille, PC éteint, réseau), et la démo ne doit pas en dépendre.

## Options

- **Appeler l'API seule** : toujours à jour, mais la page plante si l'API ne répond pas.
- **Lire `radar.json` sur GitHub** : simple, mais ce n'est pas leur API.
- **Appeler l'API, avec la base en cache** : à jour quand l'API répond, et le site marche quand même sinon.

## Décision

Le serveur Next.js appelle l'API Data (`lib/data-api.ts`), à l'adresse donnée par `DATA_API_URL`, jamais depuis le navigateur (leur API n'a pas de CORS). Délai maximal : 3 s. Chaque réponse est vérifiée (scores entre 0 et 100, confiance connue), puis enregistrée dans `trends` et `analyses` : la base garde la dernière réponse. Si l'API ne répond pas, on affiche la base. Chaque fiche dit d'où viennent les chiffres : API en direct, cache ou simulé. Une table de correspondance relie nos identifiants aux leurs (`serum-peptides` = `peptide_serum`).

## Conséquences

- Le site suit les nouvelles collectes Data sans copier de fichier ni fusionner de PR.
- La démo marche même si l'API Data est éteinte, en affichant « cache ».
- Si Data renomme une route ou un champ, on bascule sur le cache : le contrat est leur Swagger (`/docs`).
- L'API Data est hébergée par l'équipe Data sur Render depuis le 1er décembre (avant : ngrok sur un poste, hors ligne dès qu'il s'éteint). Elle aussi se met en veille : le premier appel peut dépasser 3 s et afficher « Cache ».
