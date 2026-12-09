# Practice REST API (outil tiers, embarqué)

`practiceqa-api.mjs` est le serveur d'API d'entraînement publié par PracticeQAAutomation sur
<https://www.practiceqaautomation.com/api-practice> (licence MIT, en-tête de copyright conservé dans le fichier).

| Élément | Valeur |
| --- | --- |
| Version | 1.0.1 |
| SHA-256 | `470d9b1eb4c531fcbf516230182de221c4e7cc46694375305f46fc1a44353be3` |
| Dépendances | aucune (modules Node intégrés uniquement) |
| Réseau | écoute uniquement sur 127.0.0.1 / ::1, aucun appel sortant |

Le fichier est versionné ici plutôt que téléchargé à chaque exécution : la CI ne dépend pas de la
disponibilité du site, et toute modification passe par une revue de code. Les tests vérifient son
empreinte SHA-256 avant de le démarrer ; un fichier altéré bloque l'exécution. Les fins de ligne sont
ramenées à LF avant le calcul : une extraction Git sous Windows (CRLF) n'est pas une altération.

Mise à jour : télécharger la nouvelle version depuis la page officielle, comparer l'empreinte avec
celle affichée sous « Verify the download », relire le diff, puis mettre à jour la constante
`PRACTICE_API_SHA256` dans `src/support/practice-api-server.ts`.
