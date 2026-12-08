# SC-API-ACCESS — Contrôle d'accès et exposition des données

> Datapool : [`datapool/api/access-control.datapool.json`](../../datapool/api/access-control.datapool.json) ·
> Spec : [`tests/api/access-control.spec.ts`](../../tests/api/access-control.spec.ts)

## Contexte

Ce scénario relève de la sécurité applicative : il vérifie **qui peut voir quoi**. Il couvre deux familles
de risques du Top 10 API de l'OWASP :

- **BOLA** (_Broken Object Level Authorization_) : un client authentifié lit l'objet d'un autre en
  changeant un identifiant dans l'URL ;
- **exposition excessive de données** : une réponse légitime renvoie des champs qui n'auraient jamais dû
  quitter le serveur (empreinte de mot de passe, jetons…).

La matrice ci-dessous est la règle métier testée ; chaque cellule correspond à un cas.

| Ressource                                 | anonyme       | jeton invalide              | client (ravi / meera)                | admin                              |
| ----------------------------------------- | ------------- | --------------------------- | ------------------------------------ | ---------------------------------- |
| `GET /api/users`                          | 401 (ACC-003) | —                           | 403 (ACC-002)                        | 200, contrat sans secret (ACC-001) |
| `GET /api/orders/1` (commande de ravi)    | —             | —                           | ravi : 200 (ACC-004)                 | —                                  |
| `GET /api/orders/2` (commande d'un autre) | —             | —                           | ravi : 403 (ACC-005)                 | —                                  |
| `GET /api/auth/me`                        | —             | 401 INVALID_TOKEN (ACC-006) | meera : 200, profil public (ACC-007) | —                                  |

## Spécification

```gherkin
# language: fr
Fonctionnalité: Chaque acteur ne voit que ce qui lui revient

  Plan du scénario: Accès autorisé, réponse sans donnée sensible
    Étant donné l'acteur « <acteur> »
    Quand il appelle <méthode> <chemin>
    Alors la réponse est 200 et respecte le contrat « <contrat> »

    Exemples:
      | cas            | acteur | méthode | chemin         | contrat   |
      | TC-API-ACC-001 | admin  | GET     | /api/users     | user-list |
      | TC-API-ACC-004 | ravi   | GET     | /api/orders/1  | order     |
      | TC-API-ACC-007 | meera  | GET     | /api/auth/me   | user      |

  @negative
  Plan du scénario: Accès refusé
    Étant donné l'acteur « <acteur> »
    Quand il appelle <méthode> <chemin>
    Alors l'accès est refusé : <statut> <code>

    Exemples:
      | cas            | acteur        | méthode | chemin        | statut | code          |
      | TC-API-ACC-002 | ravi          | GET     | /api/users    | 403    | FORBIDDEN     |
      | TC-API-ACC-003 | anonymous     | GET     | /api/users    | 401    | UNAUTHORIZED  |
      | TC-API-ACC-005 | ravi          | GET     | /api/orders/2 | 403    | FORBIDDEN     |
      | TC-API-ACC-006 | invalid-token | GET     | /api/auth/me  | 401    | INVALID_TOKEN |
```

## Couverture des anomalies du mode `buggy`

| Anomalie | Description                             | Cas qui la détecte | Mécanisme                                          |
| -------- | --------------------------------------- | ------------------ | -------------------------------------------------- |
| B4       | Une liste expose des données sensibles  | TC-API-ACC-001     | contrat Zod **strict** : tout champ en trop échoue |
| B5       | Un client voit les commandes des autres | TC-API-ACC-005     | statut 403 attendu                                 |

## Observations

- B4 n'est détectable que parce que le contrat `UserSchema` est `strict()`. Un contrat permissif, qui
  ignore les champs supplémentaires, laisserait passer la fuite. C'est un argument général pour des
  contrats stricts sur toute réponse qui touche à des personnes.
- Les acteurs sont des **rôles nommés** (`admin`, `ravi`, `meera`, `anonymous`, `invalid-token`) résolus
  par la fixture `actAs`. Le datapool ne contient jamais de jeton.

## Notes pour l'automatisation

- `PracticeApi.raw(method, path)` sert ici : le chemin vient du datapool tel quel, ce qui permet d'ajouter
  une ligne à la matrice sans toucher au code.
