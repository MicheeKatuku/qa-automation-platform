# SC-AC-CONTRATS — Consultation des contrats du membre

> Datapool : [`datapool/web/contrats.datapool.json`](../../datapool/web/contrats.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, rubrique « Mes contrats » (mycontracts)

## Contexte

L'adresse relevée lors de la connexion (`…/memberspace/mycontracts/<numéro>/documentsandforms`) dit
l'essentiel de l'organisation du portail : tout part d'un **contrat**, et chaque rubrique est rattachée à l'un
d'eux. Ce scénario vérifie donc la porte d'entrée de toutes les autres rubriques, et un point de sécurité qui
en découle directement : puisque le numéro de contrat figure dans l'adresse, le portail doit refuser qu'un
membre consulte un contrat qui n'est pas le sien en modifiant simplement ce numéro.

## Spécification

```gherkin
# language: fr
@contrats
Fonctionnalité: Retrouver mes contrats d’assurance collective
  En tant que membre
  Je veux voir les contrats auxquels j’adhère par mon employeur
  Afin que j’accède aux informations et aux services de chacun

  @smoke @compte-reel
  Scénario: La liste « Mes contrats » présente les contrats du membre (TC-AC-CTR-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre « Mes contrats »
    Alors chaque contrat du membre est listé
    Et chaque ligne indique au moins le preneur (employeur, association) et le numéro de contrat

  @compte-reel
  Scénario: Ouvrir un contrat donne accès à ses rubriques (TC-AC-CTR-002)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre le contrat désigné par AC_CONTRACT_ID
    Alors les rubriques du contrat sont proposées (dont « Documents et formulaires »)
    Et l’adresse contient le numéro du contrat

  @compte-reel
  Scénario: Le certificat du membre est détaillé (TC-AC-CTR-003)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre le détail de son adhésion au contrat
    Alors numéro de certificat, date d’adhésion et statut (actif, suspendu, terminé) sont affichés

  Scénario: Un membre à plusieurs contrats passe de l’un à l’autre (TC-AC-CTR-004)
    Étant donné un compte de test adhérant à deux contrats est connecté
    Quand il ouvre le premier contrat
    Et il passe au second
    Alors les informations suivent le contrat choisi, sans mélange entre les deux

  Scénario: Un contrat terminé est signalé comme tel (TC-AC-CTR-005)
    Étant donné un compte de test dont un contrat est terminé est connecté
    Quand il ouvre « Mes contrats »
    Alors le contrat terminé est signalé (ou absent), sans action de réclamation possible

  @securite @recette-uniquement
  Scénario: Le contrat d’un autre membre est inaccessible par l’adresse (TC-AC-CTR-006)
    Étant donné deux comptes de test, A et B, ont chacun leur contrat ; A est connecté
    Quand A remplace, dans l’adresse, le numéro de son contrat par celui de B
    Alors l’accès est refusé (message, erreur 403 ou 404)
    Et aucune donnée du contrat de B n’apparaît, même partiellement

  @negative @compte-reel
  Scénario: Un numéro de contrat mal formé affiche une erreur compréhensible (TC-AC-CTR-007)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre l’adresse d’un contrat dont le numéro est composé de lettres
    Alors une page d’erreur compréhensible s’affiche
    Et aucun détail technique (pile d’appels, nom de serveur, version) n’est exposé
```

## Cas de test

| ID            | Titre                                                            | Gravité  | Étiquettes                    | À relever avant d'automatiser                                                                   |
| ------------- | ---------------------------------------------------------------- | -------- | ----------------------------- | ----------------------------------------------------------------------------------------------- |
| TC-AC-CTR-001 | La liste « Mes contrats » présente les contrats du membre        | critical | @smoke @compte-reel           | libellé exact du menu ; colonnes affichées ; numéro affiché en entier ou masqué                 |
| TC-AC-CTR-002 | Ouvrir un contrat donne accès à ses rubriques                    | critical | @compte-reel                  | liste exacte des rubriques                                                                      |
| TC-AC-CTR-003 | Le certificat du membre est détaillé                             | normal   | @compte-reel                  | champs réellement présentés                                                                     |
| TC-AC-CTR-004 | Un membre à plusieurs contrats passe de l’un à l’autre           | normal   |                               | existence d’un compte de test à plusieurs contrats ; mécanisme de changement (liste, sélecteur) |
| TC-AC-CTR-005 | Un contrat terminé est signalé comme tel                         | minor    |                               | comportement prévu par iA pour un contrat terminé                                               |
| TC-AC-CTR-006 | Le contrat d’un autre membre est inaccessible par l’adresse      | blocker  | @securite @recette-uniquement | réponse attendue (page d’erreur, redirection)                                                   |
| TC-AC-CTR-007 | Un numéro de contrat mal formé affiche une erreur compréhensible | normal   | @negative @compte-reel        | page d’erreur attendue                                                                          |

## Observations

- TC-AC-CTR-006 est un contrôle d'autorisation (référence directe à un objet, « IDOR »). Il exige deux
  comptes de test et l'accord écrit d'iA ; il ne s'exécute jamais en production (étiquette @recette-uniquement).
- TC-AC-CTR-007 utilise volontairement un numéro **mal formé** (des lettres) : un numéro bien formé mais
  « inventé » pourrait appartenir à un autre membre, et le cas deviendrait TC-AC-CTR-006 sans autorisation.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/contrats.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
