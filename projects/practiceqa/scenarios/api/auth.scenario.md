# SC-API-AUTH — Authentification par jeton (`POST /api/auth/login`)

> Datapool : [`datapool/api/auth.datapool.json`](../../datapool/api/auth.datapool.json) ·
> Spec : [`tests/api/auth.spec.ts`](../../tests/api/auth.spec.ts) ·
> Cible : Practice REST API (serveur embarqué, un par worker)

## Contexte

L'API délivre un jeton Bearer en échange d'un couple identifiant / mot de passe. Toutes les autres routes
protégées en dépendent : si ce scénario échoue, les échecs des autres scénarios API sont des conséquences,
pas des causes. C'est pourquoi TC-API-AUTH-001 a la gravité `blocker`.

Les refus se répartissent en trois familles, que le test distingue parce que les codes HTTP n'ont pas
le même sens :

```mermaid
flowchart LR
  R[Requête de connexion] --> F{Corps lisible ?}
  F -- "Content-Type ≠ JSON" --> E415[415 UNSUPPORTED_MEDIA_TYPE]
  F -- "JSON cassé" --> E400J[400 INVALID_JSON]
  F -- oui --> V{Champs présents ?}
  V -- non --> E400V[400 VALIDATION_FAILED]
  V -- oui --> C{Identifiants justes ?}
  C -- non --> E401[401 INVALID_CREDENTIALS]
  C -- oui --> OK[200 + jeton Bearer]
```

## Spécification

```gherkin
# language: fr
Fonctionnalité: Obtenir un jeton Bearer et l'utiliser

  @smoke
  Plan du scénario: Connexion acceptée
    Quand « <identifiant> » se connecte
    Alors un jeton Bearer conforme au contrat est délivré
    Et l'utilisateur a le rôle « <rôle> »
    Et le jeton est accepté par /api/auth/me

    Exemples:
      | cas             | identifiant | rôle     |
      | TC-API-AUTH-001 | admin       | admin    |
      | TC-API-AUTH-002 | ravi        | customer |
      | TC-API-AUTH-003 | MEERA       | customer |

  @negative
  Plan du scénario: Connexion refusée
    Quand une connexion est tentée pour « <identifiant> »
    Alors la réponse est <statut> <code>

    Exemples:
      | cas             | identifiant | particularité        | statut | code                |
      | TC-API-AUTH-004 | ravi        | mot de passe erroné  | 401    | INVALID_CREDENTIALS |
      | TC-API-AUTH-005 | ghost       | compte inexistant    | 401    | INVALID_CREDENTIALS |
      | TC-API-AUTH-006 | ravi        | mot de passe absent  | 400    | VALIDATION_FAILED   |

  @negative
  Plan du scénario: Corps de requête non conforme
    Quand un corps « <type> » non conforme est envoyé
    Alors la réponse est <statut> <code>

    Exemples:
      | cas             | type             | statut | code                   |
      | TC-API-AUTH-007 | text/plain       | 415    | UNSUPPORTED_MEDIA_TYPE |
      | TC-API-AUTH-008 | application/json | 400    | INVALID_JSON           |

  @negative @security
  Plan du scénario: Jeton expiré refusé
    Étant donné une Practice API dont les jetons vivent <durée> s
    Quand « <identifiant> » se connecte
    Alors un jeton valable <durée> s est délivré
    Et le jeton est accepté par /api/auth/me tant qu'il est valide
    Et /api/auth/me le refuse une fois sa durée de vie écoulée : <statut> <code>

    Exemples:
      | cas             | identifiant | durée | statut | code          |
      | TC-API-AUTH-009 | ravi        | 2     | 401    | TOKEN_EXPIRED |
```

## Cas de test

| ID              | Titre                                                      | Gravité          |
| --------------- | ---------------------------------------------------------- | ---------------- |
| TC-API-AUTH-001 | Administrateur authentifié, jeton accepté par /api/auth/me | blocker (@smoke) |
| TC-API-AUTH-002 | Client authentifié avec le rôle « customer »               | critical         |
| TC-API-AUTH-003 | Identifiant insensible à la casse (MEERA)                  | minor            |
| TC-API-AUTH-004 | Mot de passe erroné : 401 INVALID_CREDENTIALS              | critical         |
| TC-API-AUTH-005 | Utilisateur inconnu : 401 INVALID_CREDENTIALS              | normal           |
| TC-API-AUTH-006 | Mot de passe absent : 400 VALIDATION_FAILED                | normal           |
| TC-API-AUTH-007 | Corps texte au lieu de JSON : 415                          | minor            |
| TC-API-AUTH-008 | JSON mal formé : 400 INVALID_JSON                          | minor            |
| TC-API-AUTH-009 | Jeton expiré refusé par /api/auth/me : 401 TOKEN_EXPIRED   | critical         |

## Observations

- **B7 (« Expired tokens still work ») est couverte par TC-API-AUTH-009.** Cette section affirmait
  auparavant que le serveur ne permettait pas de régler la durée de vie des jetons : c'était faux. Son aide
  (`node practiceqa-api.mjs --help`) documente `--token-ttl=<secondes>`, entier ≥ 1, 900 par défaut, transmis
  à `createApi({ tokenTtlSeconds })`. Le cas démarre donc son propre serveur, aux jetons de 2 s, dans le mode
  de la campagne (`clean` ou `buggy`) ; le serveur du worker garde ses 900 s et aucun autre cas n'attend.
- **Le serveur ne signale l'expiration qu'une fois.** Au premier appel qui suit l'échéance, il répond
  `401 TOKEN_EXPIRED` et supprime le jeton : les appels suivants reçoivent `401 INVALID_TOKEN`. Attendre le
  401, puis rappeler `/api/auth/me` pour en lire le code, échouerait donc à coup sûr. Le test interroge
  `/api/auth/me` toutes les 250 ms (`expect(…).toPass`) et vérifie statut, contrat et code sur la même
  réponse, dans un délai borné à la durée de vie plus 2 s. En mode `buggy`, le jeton reste accepté, le délai
  s'épuise et l'étape échoue sur « statut attendu 401, reçu 200 ».

```mermaid
stateDiagram-v2
  direction LR
  state "Valide (GET /me → 200)" as valide
  state "Expiré, encore connu" as expire
  state "Oublié" as oublie
  [*] --> valide: login, expiresIn = 2
  valide --> expire: 2 s écoulées
  expire --> oublie: 1er GET /me → 401 TOKEN_EXPIRED
  oublie --> oublie: GET /me → 401 INVALID_TOKEN
  expire --> expire: mode buggy (B7), GET /me → 200
```

- TC-API-AUTH-008 a révélé un piège de Playwright : avec un `Content-Type` JSON, une chaîne passée en
  `data` est re-sérialisée par `JSON.stringify`, et le JSON cassé devient une chaîne JSON valide.
  `ApiClient` envoie donc les corps bruts sous forme de `Buffer`, transmis octet pour octet.

## Notes pour l'automatisation

- Les mots de passe viennent de `PRACTICE_API_*_PASSWORD` via `${env:…:-défaut}` ; ils sont masqués dans
  les paramètres Allure et dans les pièces jointes JSON (`maskDeep`).
- `RawBodyAuthCase` est une variante du schéma : `rawBody` et `contentType` remplacent le couple
  identifiant / mot de passe.
- `TokenExpiryAuthCase` ajoute `tokenTtl` (secondes, borné à 10 : le test attend l'expiration réelle). La
  fixture `practiceApiWithTokenTtl(secondes)` démarre le serveur dédié et l'arrête à la fin du test. Ce
  serveur est toujours local, même quand `PRACTICE_API_URL` désigne un serveur partagé : la durée de vie
  des jetons ne se règle qu'au démarrage.
