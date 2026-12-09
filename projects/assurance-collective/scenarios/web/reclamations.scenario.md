# SC-AC-RECLAMATIONS — Réclamations et relevés de prestations

> Datapool : [`datapool/web/reclamations.datapool.json`](../../datapool/web/reclamations.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, rubrique des réclamations (à relever)

## Contexte

Les réclamations sont la seule rubrique où le membre **écrit** quelque chose qui a une conséquence financière.
Le scénario est donc coupé en deux, et la coupure ne se discute pas :

| Partie       | Cas       | Où                                                                            |
| ------------ | --------- | ----------------------------------------------------------------------------- |
| Consultation | 001 à 006 | production possible, compte du membre, lecture seule                          |
| Soumission   | 007 à 012 | recette uniquement : le formulaire n'est même pas ouvert contre la production |

Ouvrir le formulaire de soumission en production sans l'envoyer serait techniquement sans effet, mais un
script qui s'arrête au mauvais moment, un clic de trop d'un agent IA, et la déclaration part. La règle est
donc portée par l'étiquette @recette-uniquement, que la fixture `environmentGuard` fait respecter d'office.

## Spécification

```gherkin
# language: fr
@reclamations
Fonctionnalité: Suivre mes réclamations et mes remboursements
  En tant que membre
  Je veux soumettre mes réclamations en ligne et suivre leur remboursement
  Afin que je sois remboursé sans formulaire papier ni appel

  @compte-reel
  Scénario: L’historique liste les réclamations, la plus récente d’abord (TC-AC-RCL-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre l’historique de ses réclamations
    Alors les réclamations sont listées de la plus récente à la plus ancienne
    Et chaque ligne indique date des soins, personne assurée, type de soin, montant réclamé, montant remboursé et statut

  @compte-reel
  Scénario: Le détail d’une réclamation explique le remboursement (TC-AC-RCL-002)
    Étant donné l’historique des réclamations est ouvert
    Quand il ouvre une réclamation traitée
    Alors montants réclamé, admissible et remboursé sont affichés
    Et un remboursement partiel est motivé

  @compte-reel
  Scénario: L’historique se filtre par période (TC-AC-RCL-003)
    Étant donné l’historique des réclamations est ouvert
    Quand il choisit une période
    Alors seules les réclamations dont la date de soins tombe dans la période restent affichées

  @compte-reel
  Scénario: L’historique se filtre par personne assurée (TC-AC-RCL-004)
    Étant donné l’historique des réclamations est ouvert
    Quand il choisit une personne à charge
    Alors seules les réclamations de cette personne restent affichées

  @compte-reel
  Scénario: Un relevé de prestations se télécharge (TC-AC-RCL-005)
    Étant donné l’historique des réclamations est ouvert
    Quand il télécharge le relevé d’une réclamation ou d’une période
    Alors le relevé est un PDF valide, non vide, qui correspond à la réclamation ou à la période choisie

  Scénario: Un historique vide affiche un message explicite (TC-AC-RCL-006)
    Étant donné un compte de test sans aucune réclamation est connecté
    Quand il ouvre l’historique de ses réclamations
    Alors un message explicite remplace la liste vide

  @ecriture @recette-uniquement
  Scénario: Soumettre une réclamation de soins (TC-AC-RCL-007)
    Étant donné un compte de test, dépôt direct configuré, est connecté
    Quand il ouvre la soumission d’une réclamation
    Et il choisit la personne assurée et le type de soin
    Et il saisit la date des soins, le montant et le fournisseur
    Et il joint un reçu de test (PDF)
    Et il confirme la soumission
    Alors un numéro de confirmation s’affiche
    Et la réclamation apparaît dans l’historique avec le statut « reçue » ou équivalent

  @negative @recette-uniquement
  Scénario: Les champs obligatoires de la réclamation sont exigés (TC-AC-RCL-008)
    Étant donné le formulaire de réclamation est ouvert en recette
    Quand il tente de confirmer sans rien remplir
    Alors chaque champ obligatoire est signalé
    Et rien n’est soumis

  @negative @recette-uniquement
  Scénario: Un montant nul ou négatif est refusé (TC-AC-RCL-009)
    Étant donné le formulaire de réclamation est ouvert en recette
    Quand il saisit un montant de 0 $, puis de −10 $
    Alors chaque montant est refusé avec un message explicite

  @negative @recette-uniquement
  Scénario: Une date de soins future est refusée (TC-AC-RCL-010)
    Étant donné le formulaire de réclamation est ouvert en recette
    Quand il saisit une date de soins postérieure à aujourd’hui
    Alors la date est refusée avec un message explicite

  @negative @recette-uniquement
  Scénario: Une pièce jointe d’un format ou d’une taille non admis est refusée (TC-AC-RCL-011)
    Étant donné le formulaire de réclamation est ouvert en recette
    Quand il joint un fichier exécutable, puis un fichier trop volumineux
    Alors chaque fichier est refusé
    Et le message indique les formats et la taille admis

  @ecriture @recette-uniquement
  Scénario: Une réclamation en double est signalée (TC-AC-RCL-012)
    Étant donné une réclamation vient d’être soumise en recette (TC-AC-RCL-007)
    Quand il soumet une seconde réclamation identique (même date, montant et fournisseur)
    Alors la seconde est signalée comme doublon possible, ou refusée
```

## Cas de test

| ID            | Titre                                                              | Gravité  | Étiquettes                    | À relever avant d'automatiser                                                   |
| ------------- | ------------------------------------------------------------------ | -------- | ----------------------------- | ------------------------------------------------------------------------------- |
| TC-AC-RCL-001 | L’historique liste les réclamations, la plus récente d’abord       | critical | @compte-reel                  | existence et nom de la rubrique ; colonnes exactes ; profondeur de l’historique |
| TC-AC-RCL-002 | Le détail d’une réclamation explique le remboursement              | normal   | @compte-reel                  | champs du détail                                                                |
| TC-AC-RCL-003 | L’historique se filtre par période                                 | minor    | @compte-reel                  | existence du filtre ; forme du choix de période                                 |
| TC-AC-RCL-004 | L’historique se filtre par personne assurée                        | minor    | @compte-reel                  | existence du filtre                                                             |
| TC-AC-RCL-005 | Un relevé de prestations se télécharge                             | normal   | @compte-reel                  | emplacement des relevés (rubrique réclamations ou documents)                    |
| TC-AC-RCL-006 | Un historique vide affiche un message explicite                    | minor    |                               | texte du message ; compte de test approprié                                     |
| TC-AC-RCL-007 | Soumettre une réclamation de soins                                 | blocker  | @ecriture @recette-uniquement | parcours de soumission (étapes, champs) ; statut initial affiché                |
| TC-AC-RCL-008 | Les champs obligatoires de la réclamation sont exigés              | normal   | @negative @recette-uniquement | champs obligatoires et messages                                                 |
| TC-AC-RCL-009 | Un montant nul ou négatif est refusé                               | normal   | @negative @recette-uniquement | message de validation                                                           |
| TC-AC-RCL-010 | Une date de soins future est refusée                               | normal   | @negative @recette-uniquement | message de validation ; délai maximal de réclamation après les soins            |
| TC-AC-RCL-011 | Une pièce jointe d’un format ou d’une taille non admis est refusée | normal   | @negative @recette-uniquement | formats et taille maximale                                                      |
| TC-AC-RCL-012 | Une réclamation en double est signalée                             | minor    | @ecriture @recette-uniquement | règle de détection des doublons                                                 |

## Observations

- Les validations du formulaire (008 à 011) se testent sans soumettre de réclamation : on vérifie que le
  bouton de confirmation est refusé. Elles restent pourtant en recette, pour la raison donnée plus haut.
- Le reçu joint en TC-AC-RCL-007 est un PDF de test, versionné dans `datapool/files/` au moment de
  l'automatisation ; jamais un vrai reçu.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/reclamations.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
