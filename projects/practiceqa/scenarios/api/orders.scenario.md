# SC-API-ORDERS — Passage de commande (`POST /api/orders`)

> Datapool : [`datapool/api/orders.datapool.json`](../../datapool/api/orders.datapool.json) ·
> Spec : [`tests/api/orders.spec.ts`](../../tests/api/orders.spec.ts)

## Contexte

Une commande est un objet **calculé** par le serveur : le client envoie des lignes (produit, quantité) et
l'API fixe les prix unitaires, le total et le propriétaire. Le test ne fait donc jamais confiance au calcul
du serveur : le total attendu est écrit dans le datapool, calculé à la main à partir du catalogue.

| Cas            | Lignes                       | Calcul attendu                                  | Total    |
| -------------- | ---------------------------- | ----------------------------------------------- | -------- |
| TC-API-ORD-001 | produit 1 × 2, produit 8 × 1 | 2 × 799 (Wireless Mouse) + 1 × 899 (Clean Code) | **2497** |
| TC-API-ORD-002 | produit 24 × 1               | 1 × 399 (Water Bottle)                          | **399**  |

L'**idempotence** (TC-API-ORD-002) protège contre la double commande, quand un client réseau rejoue une
requête après un délai d'attente. Une même clé `Idempotency-Key` doit renvoyer la même commande, et non
en créer une seconde.

## Spécification

```gherkin
# language: fr
Fonctionnalité: Commander des produits en stock

  @smoke
  Scénario: Commande de deux produits (TC-API-ORD-001)
    Étant donné le client « ravi » est authentifié
    Quand il commande [{"productId":1,"quantity":2},{"productId":8,"quantity":1}]
    Alors la commande est créée et conforme au contrat
    Et le total vaut 2497 (Σ quantité × prix unitaire)
    Et la commande appartient bien au client et est relisible

  Scénario: Rejeu idempotent (TC-API-ORD-002)
    Étant donné le client « meera » est authentifié
    Quand il passe la commande avec une clé d'idempotence
    Et il rejoue exactement la même requête
    Alors la seconde réponse est un rejeu de la première, sans nouvelle commande
    Et le total vaut 399

  @negative
  Plan du scénario: Commande refusée
    Étant donné l'acteur « <acteur> »
    Quand il tente de commander <lignes>
    Alors la réponse est <statut> <code>

    Exemples:
      | cas            | acteur    | lignes                         | statut | code              | champ             |
      | TC-API-ORD-003 | ravi      | produit 2 (stock 0) × 1        | 409    | OUT_OF_STOCK      |                   |
      | TC-API-ORD-004 | ravi      | produit 1 × 11                 | 422    | VALIDATION_FAILED | items[0].quantity |
      | TC-API-ORD-005 | ravi      | produit 999 × 1                | 422    | VALIDATION_FAILED | items[0].productId|
      | TC-API-ORD-006 | meera     | panier vide                    | 422    | VALIDATION_FAILED | items             |
      | TC-API-ORD-007 | anonymous | produit 1 × 1                  | 401    | UNAUTHORIZED      |                   |
```

## Couverture des anomalies du mode `buggy`

| Anomalie | Description                                                    | Cas qui la détecte                                 |
| -------- | -------------------------------------------------------------- | -------------------------------------------------- |
| B6       | Le total additionne les prix unitaires et ignore les quantités | TC-API-ORD-001 (quantité 2 : 1698 au lieu de 2497) |

TC-API-ORD-002 ne peut pas détecter B6 : avec une quantité de 1, prix unitaire et total de ligne coïncident.
D'où la règle de conception : **au moins un cas nominal doit avoir une quantité supérieure à 1**.

## Observations

- La clé d'idempotence contient `${uniq:8}` : deux exécutions parallèles, ou deux relances en CI, n'entrent
  jamais en collision sur un serveur partagé.
- La relecture finale (`GET /api/orders/{id}` par le même client) vérifie que la commande est réellement
  persistée, pas seulement renvoyée.

## Notes pour l'automatisation

- `ApiOrderCase` : `replay: true` oriente le cas vers le bloc « idempotence » ; `errorFields` vers les refus.
