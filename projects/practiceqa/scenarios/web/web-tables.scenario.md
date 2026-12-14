# SC-WEB-TABLE-SELECT / SC-WEB-TABLE-SORT — Tableaux Web

> Datapools : [`web-tables-selection`](../../datapool/web/web-tables-selection.datapool.json) ·
> [`web-tables-sorting`](../../datapool/web/web-tables-sorting.datapool.json) ·
> Spec : [`tests/web/web-tables.spec.ts`](../../tests/web/web-tables.spec.ts) ·
> Page : <https://www.practiceqaautomation.com/elements/web-tables>

## Contexte

La page « Web Tables » pose deux problèmes classiques de l'automatisation des grilles :

1. **Retrouver une ligne par son contenu** et non par sa position. L'ordre d'affichage peut changer,
   l'identifiant d'une ligne non.
2. **Vérifier un tri** sur trois natures de données qui piègent les tris lexicographiques : identifiants
   alphanumériques (`ORD-2` doit précéder `ORD-10`), montants et dates.

## Spécification

```gherkin
# language: fr
Fonctionnalité: Manipuler un tableau de données

  Contexte:
    Étant donné l'utilisateur est sur la page « Web Tables »

  Plan du scénario: Cocher un employé repéré par le contenu de ses cellules
    Quand il coche la ligne contenant « <critères> »
    Alors le récapitulatif affiche « <sélection> »

    Exemples:
      | cas              | critères                              | sélection                    |
      | TC-TABLE-SEL-001 | Farah Siddiqui                        | Selected: EMP-1043           |
      | TC-TABLE-SEL-002 | Farah Siddiqui, puis Ananya Iyer      | Selected: EMP-1043, EMP-1041 |
      | TC-TABLE-SEL-003 | QA Engineering et Pune (même ligne)   | Selected: EMP-1046           |

  Plan du scénario: Vérifier que l'identifiant affiché correspond à la base de données
    Quand il coche la ligne contenant « <critère> »
    Alors le récapitulatif affiche « <identifiant écran> »
    Et l'identifiant lu en base pour « <critère> » est égal à « <identifiant écran> »

    Exemples:
      | cas              | critère         | identifiant écran  |
      | TC-TABLE-SEL-004 | Farah Siddiqui | Selected: EMP-1043 |

  Plan du scénario: Trier les commandes selon une colonne
    Quand il clique <clics> fois sur l'en-tête « <colonne> »
    Alors l'état du tri indique « <état> »
    Et la première page commence par <premières commandes>

    Exemples:
      | cas               | colonne | clics | état                              | premières commandes             |
      | TC-TABLE-SORT-001 | id      | 1     | Sorted by Order ID (ascending)    | ORD-1, ORD-2, ORD-3, ORD-4, ORD-7 |
      | TC-TABLE-SORT-002 | id      | 2     | Sorted by Order ID (descending)   | ORD-30, ORD-21, ORD-18, ORD-15, ORD-12 |
      | TC-TABLE-SORT-003 | amount  | 1     | Sorted by Amount (ascending)      | ORD-2, ORD-21, ORD-30           |
      | TC-TABLE-SORT-004 | amount  | 2     | Sorted by Amount (descending)     | ORD-10, ORD-12, ORD-18          |
      | TC-TABLE-SORT-005 | date    | 1     | Sorted by Order date (ascending)  | ORD-21, ORD-3, ORD-30           |
```

## Cas de test

| ID                | Titre                                                          | Gravité           |
| ----------------- | -------------------------------------------------------------- | ----------------- |
| TC-TABLE-SEL-001  | Sélection d'un employé par son nom                             | normal (@smoke)   |
| TC-TABLE-SEL-002  | Sélection de deux employés : l'ordre de sélection est conservé | normal            |
| TC-TABLE-SEL-003  | Sélection par équipe et ville combinées                        | minor             |
| TC-TABLE-SEL-004  | Concordance de l'identifiant affiché avec la base de données  | critical |
| TC-TABLE-SORT-001 | Identifiants triés en ordre naturel croissant                  | critical (@smoke) |
| TC-TABLE-SORT-002 | Identifiants triés en ordre naturel décroissant                | normal            |
| TC-TABLE-SORT-003 | Montants triés numériquement, croissant                        | critical          |
| TC-TABLE-SORT-004 | Montants triés numériquement, décroissant                      | normal            |
| TC-TABLE-SORT-005 | Dates triées chronologiquement (2025 avant 2026)               | normal            |

## Observations

- TC-TABLE-SORT-001 commence par `ORD-1, ORD-2, ORD-3, ORD-4, ORD-7` : les numéros manquants ne sont pas
  une anomalie, le jeu de données du site n'est pas continu.
- TC-TABLE-SORT-005 met `ORD-21` en tête : le jeu mêle 2025 et 2026, et un tri sur le texte de la date
  (format local) le placerait ailleurs. Le cas protège précisément contre cette régression.

## Notes pour l'automatisation

- `WebTablesPage.userRow(...textes)` enchaîne des `filter({ hasText })` : chaque critère du datapool
  restreint la même ligne. C'est ce qui permet le cas combiné « équipe + ville ».
- Le nombre de clics vient du datapool (1 = croissant, 2 = décroissant) : le test ne contient aucune
  logique de tri, il compare l'état affiché et les premières lignes.
- TC-TABLE-SEL-004 utilise SQLite via `PQA_DATABASE_PATH`. La table, les colonnes et le nom de l'employé
  sont déclarés dans le datapool; les identifiants SQL sont validés avant la requête.
