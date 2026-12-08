# SC-API-PRODUCTS-SEARCH / SC-API-PRODUCTS-ADMIN — Catalogue produits

> Datapools : [`products-search`](../../datapool/api/products-search.datapool.json) ·
> [`products-admin`](../../datapool/api/products-admin.datapool.json) ·
> Spec : [`tests/api/products.spec.ts`](../../tests/api/products.spec.ts)

## Contexte

Le catalogue compte **24 produits** répartis en cinq catégories (`electronics`, `books`, `home`, `fashion`,
`sports`), dont trois en rupture. La consultation (`GET /api/products`) est publique ; la création
(`POST /api/products`) est réservée à l'administrateur.

Le serveur est **réinitialisé avant chaque test** : les cas de création ne polluent pas les cas de
recherche, quel que soit l'ordre d'exécution ou le worker. Les SKU créés portent `${uniq}`, ce qui évite
les collisions quand un serveur partagé est utilisé (`PRACTICE_API_URL`).

## Spécification

```gherkin
# language: fr
Fonctionnalité: Consulter le catalogue sans être connecté

  Plan du scénario: Recherche, filtres et tri
    Quand le catalogue est interrogé avec <requête>
    Alors la page de résultats respecte le contrat et les attentes du cas

    Exemples:
      | cas            | requête                          | attendu                                   |
      | TC-API-PRD-001 | search=MOUSE                     | 1 résultat, EL-101, nom contient « mouse » |
      | TC-API-PRD-002 | category=books                   | 5 résultats, tous « books »               |
      | TC-API-PRD-003 | sort=-price                      | 24, HM-303 en tête, prix décroissants     |
      | TC-API-PRD-004 | (aucun paramètre)                | 24, 10 par page, FS-404 en tête, tri nom  |
      | TC-API-PRD-005 | inStock=false                    | 3 résultats, tous en rupture              |
      | TC-API-PRD-006 | minPrice=500 & maxPrice=1000     | 9 résultats, bornes incluses              |

  Scénario: Pagination sans répétition (TC-API-PRD-007)
    Quand la première page est demandée
    Alors la première page est conforme
    Et les pages suivantes ne répètent aucun produit et le total est atteint

  @negative
  Plan du scénario: Paramètres de requête invalides
    Quand le catalogue est interrogé avec <requête>
    Alors la réponse est 400 INVALID_QUERY
    # le champ en cause est nommé dans error.details

    Exemples:
      | cas            | requête        | champ    |
      | TC-API-PRD-008 | limit=0        | limit    |
      | TC-API-PRD-009 | category=toys  | category |

Fonctionnalité: Administrer le catalogue

  @smoke
  Scénario: L'administrateur crée un produit (TC-API-ADM-001)
    Étant donné l'acteur « admin » est authentifié
    Quand il crée le produit
    Alors la réponse est 201 avec les en-têtes location, etag
    Et le produit est relisible à l'adresse indiquée par Location

  @negative
  Plan du scénario: Création refusée
    Étant donné l'acteur « <acteur> »
    Quand il tente de créer le produit
    Alors la réponse est <statut> <code>
    Et le catalogue ne contient pas le produit refusé

    Exemples:
      | cas            | acteur    | motif                        | statut | code              |
      | TC-API-ADM-002 | ravi      | client, pas administrateur   | 403    | FORBIDDEN         |
      | TC-API-ADM-003 | anonymous | aucun jeton                  | 401    | UNAUTHORIZED      |
      | TC-API-ADM-004 | admin     | prix nul                     | 422    | VALIDATION_FAILED |
      | TC-API-ADM-005 | admin     | prix négatif                 | 422    | VALIDATION_FAILED |
      | TC-API-ADM-006 | admin     | SKU EL-101 déjà existant     | 409    | DUPLICATE_SKU     |
      | TC-API-ADM-007 | admin     | SKU mal formé + champ inconnu| 422    | VALIDATION_FAILED |
```

## Couverture des anomalies du mode `buggy`

| Anomalie | Description                            | Cas qui la détecte             |
| -------- | -------------------------------------- | ------------------------------ |
| B1       | La création renvoie 200 au lieu de 201 | TC-API-ADM-001                 |
| B2       | Les prix invalides sont acceptés       | TC-API-ADM-004, TC-API-ADM-005 |
| B3       | La pagination répète un produit        | TC-API-PRD-007                 |
| B8       | Le tri décroissant ne trie pas         | TC-API-PRD-003                 |

## Observations

- Le dernier contrôle des refus (« le catalogue ne contient pas le produit refusé ») n'est pas redondant.
  Sans lui, une API qui renverrait 422 **après** avoir enregistré le produit passerait le test.
- TC-API-ADM-007 attend deux erreurs de validation à la fois (`color`, `sku`) : le contrat exige que
  l'API rapporte **toutes** les erreurs, pas seulement la première.

## Notes pour l'automatisation

- Les attentes de recherche sont déclaratives (`everyItem`, `sortedBy`, `firstSku`) et interprétées par
  `expectProductPage()` (`src/api/expectations.ts`). Ajouter un filtre ne demande qu'une ligne de datapool.
- Contrats Zod stricts (`src/api/schemas.ts`) : un champ inattendu dans la réponse fait échouer le test.
