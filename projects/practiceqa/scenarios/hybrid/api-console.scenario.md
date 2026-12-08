# SC-HYB-PRODUCT / SC-HYB-ORDER — Console API du site : Web et API dans un même test

> Datapools : [`product-visible-in-console`](../../datapool/hybrid/product-visible-in-console.datapool.json) ·
> [`order-from-console`](../../datapool/hybrid/order-from-console.datapool.json) ·
> Specs : [`tests/hybrid/`](../../tests/hybrid/) · Page : <https://www.practiceqaautomation.com/api-practice>

## Contexte

Le site propose une **console Web** qui envoie des requêtes à la Practice REST API. C'est le terrain idéal
pour un test hybride, qui combine les deux canaux là où chacun est le plus fort :

- **l'API pour préparer et vérifier** : rapide, déterministe, sans dépendre de l'interface ;
- **le navigateur pour le parcours réel** : ce que l'utilisateur voit et fait.

```mermaid
sequenceDiagram
  autonumber
  participant T as Test (Playwright)
  participant API as Practice API (worker)
  participant UI as Console Web du site
  Note over T,UI: SC-HYB-PRODUCT : préparer par l'API, vérifier par l'interface
  T->>API: POST /api/products (admin)
  API-->>T: 201 + produit
  T->>UI: connecter la console au serveur du worker
  UI->>API: GET /api/products?search=<nom>
  UI-->>T: statut 200, 1 résultat affiché
  Note over T,UI: SC-HYB-ORDER : agir par l'interface, vérifier par l'API
  T->>UI: connexion de « ravi », envoi de la commande
  UI->>API: POST /api/orders
  T->>API: GET /api/orders/{id} en tant que ravi → 200
  T->>API: GET /api/orders/{id} en tant que meera → 403
```

## Spécification

```gherkin
# language: fr
Fonctionnalité: Préparer les données par l'API, vérifier par l'interface

  @smoke
  Plan du scénario: Un produit créé par l'API est retrouvé depuis la console
    Étant donné l'administrateur a créé le produit « <nom> » par l'API
    Quand l'utilisateur ouvre la console du site et la connecte au serveur d'API
    Et il recherche le produit par son nom depuis la console
    Alors la console affiche le statut 200 et le produit créé
    Et l'API confirme le même produit par son identifiant

    Exemples:
      | cas             | nom (généré)             | catégorie |
      | TC-HYB-PRD-001  | Lampe hybride ${uniq:5}  | home      |
      | TC-HYB-PRD-002  | Livre hybride ${uniq:5}  | books     |

Fonctionnalité: Agir par l'interface, vérifier par l'API

  @smoke
  Plan du scénario: Une commande passée depuis la console reste privée
    Étant donné « <client> » est connecté dans la console Web du site
    Quand il passe la commande <lignes> depuis la console
    Alors la console affiche le statut 201 et un total de <total>
    Et l'API confirme que la commande appartient à « <client> »
    Mais « <autre client> » ne peut pas la consulter

    Exemples:
      | cas             | client | autre client | lignes                         | total |
      | TC-HYB-ORD-001  | ravi   | meera        | produit 4 (Webcam HD, 2199) × 1 | 2199  |
      | TC-HYB-ORD-002  | meera  | ravi         | produit 21 (Yoga Mat, 899) × 2  | 1798  |
```

## Observations

- La console du site s'exécute dans le navigateur et appelle le serveur local du worker
  (`http://127.0.0.1:<port>`). Chaque worker possède donc son propre serveur, et les tests hybrides restent
  parallélisables sans données partagées.
- TC-HYB-ORD-002 (quantité 2) détecterait aussi B6 si la suite hybride tournait en mode `buggy`.
- Le site exige une clé `x-pqa-key` pour les agents automatisés. La fixture `context` la limite à
  l'origine du site (`scopeHeadersToOrigin`) : elle n'est **jamais** envoyée au serveur d'API local ni à
  un tiers.

## Notes pour l'automatisation

- Page Object : `ApiConsolePage` (`connect`, `loginAs`, `send`, `responseJson`).
- Les étapes de vérification relisent l'objet par l'API et le comparent **en entier** (`toEqual`) à l'objet
  de référence (créé par l'API, ou renvoyé à la console) : un champ divergent fait échouer le test.
- Les étapes purement API passent `{ screenshot: false }` : une capture d'écran n'y prouverait rien.
