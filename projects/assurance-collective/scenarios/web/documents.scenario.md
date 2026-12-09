# SC-AC-DOCUMENTS — Documents et formulaires du contrat

> Datapool : [`datapool/web/documents.datapool.json`](../../datapool/web/documents.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, `mycontracts/<AC_CONTRACT_ID>/documentsandforms`

## Contexte

C'est la page que visait le lien de départ : la rubrique est donc à la fois la première destination
réelle d'un membre et la plus simple à vérifier une fois connecté. Le point délicat n'est pas l'affichage, mais
le **fichier** : un lien qui pointe vers un PDF vide, tronqué ou servi sans session est une anomalie que l'œil
ne voit pas sur la page. Les cas 003, 004 et 007 vérifient donc le fichier lui-même (signature `%PDF`,
taille non nulle) et l'accès à ce fichier hors session.

## Spécification

```gherkin
# language: fr
@documents
Fonctionnalité: Consulter et télécharger les documents de mon contrat
  En tant que membre
  Je veux retrouver la brochure, les formulaires et les avis de mon contrat
  Afin que je les consulte ou les remplisse sans passer par mon employeur

  @smoke @compte-reel
  Scénario: La rubrique « Documents et formulaires » s’affiche pour le contrat (TC-AC-DOC-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre « Documents et formulaires » du contrat AC_CONTRACT_ID
    Alors la page s’affiche avec au moins un document
    Et le titre de la page et le contrat courant sont indiqués

  @compte-reel
  Scénario: Les documents sont classés par catégorie (TC-AC-DOC-002)
    Étant donné la rubrique « Documents et formulaires » est ouverte
    Quand il parcourt la rubrique
    Alors chaque document est rangé sous une catégorie
    Et aucune catégorie vide n’est affichée

  @compte-reel
  Scénario: Un document du contrat se télécharge en PDF valide (TC-AC-DOC-003)
    Étant donné la rubrique « Documents et formulaires » est ouverte
    Quand il clique sur le document de référence (brochure du régime)
    Alors le fichier est téléchargé ou s’ouvre dans un nouvel onglet
    Et c’est un PDF valide et non vide (signature %PDF)
    Et son nom permet de le reconnaître

  @compte-reel
  Scénario: Un formulaire vierge se télécharge dans la langue de l’interface (TC-AC-DOC-004)
    Étant donné la rubrique « Documents et formulaires » est ouverte
    Quand il clique sur un formulaire (ex. demande de règlement)
    Alors le formulaire est un PDF valide
    Et il est rédigé dans la langue de l’interface

  @compte-reel
  Scénario: La recherche filtre les documents par mot-clé (TC-AC-DOC-005)
    Étant donné la rubrique « Documents et formulaires » est ouverte
    Quand il saisit un mot-clé dans la recherche
    Et il saisit ensuite un mot-clé sans résultat
    Alors seuls les documents correspondants restent affichés
    Et un mot-clé sans résultat affiche un message explicite

  @compte-reel
  Scénario: Les documents suivent la langue de l’interface (TC-AC-DOC-006)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il passe l’interface en anglais
    Et il ouvre la rubrique « Documents et formulaires »
    Alors titres et fichiers sont proposés en anglais lorsqu’ils existent dans cette langue

  @securite @compte-reel
  Scénario: Un lien de document copié ne s’ouvre pas sans session (TC-AC-DOC-007)
    Étant donné la rubrique « Documents et formulaires » est ouverte
    Quand il relève l’adresse d’un document
    Et il se déconnecte
    Et il ouvre l’adresse relevée dans une nouvelle fenêtre privée
    Alors le document n’est pas servi
    Et la connexion est demandée
```

## Cas de test

| ID            | Titre                                                              | Gravité  | Étiquettes             | À relever avant d'automatiser                                                 |
| ------------- | ------------------------------------------------------------------ | -------- | ---------------------- | ----------------------------------------------------------------------------- |
| TC-AC-DOC-001 | La rubrique « Documents et formulaires » s’affiche pour le contrat | critical | @smoke @compte-reel    | titre exact de la page ; présentation (liste, catégories, onglets)            |
| TC-AC-DOC-002 | Les documents sont classés par catégorie                           | normal   | @compte-reel           | noms des catégories (brochure, formulaires de réclamation, avis…)             |
| TC-AC-DOC-003 | Un document du contrat se télécharge en PDF valide                 | critical | @compte-reel           | téléchargement ou ouverture dans le navigateur ; document de référence stable |
| TC-AC-DOC-004 | Un formulaire vierge se télécharge dans la langue de l’interface   | normal   | @compte-reel           | formulaire de référence                                                       |
| TC-AC-DOC-005 | La recherche filtre les documents par mot-clé                      | minor    | @compte-reel           | existence d’une recherche ou d’un filtre dans la rubrique                     |
| TC-AC-DOC-006 | Les documents suivent la langue de l’interface                     | minor    | @compte-reel           | documents disponibles dans les deux langues                                   |
| TC-AC-DOC-007 | Un lien de document copié ne s’ouvre pas sans session              | critical | @securite @compte-reel | forme des adresses de documents (lien signé, durée de validité)               |

## Observations

- Choisir comme document de référence un fichier **stable** (la brochure du régime plutôt qu'un relevé
  mensuel), sans quoi le test changerait de cible à chaque période.
- Playwright reçoit les téléchargements dans un dossier temporaire du contexte, effacé à sa fermeture :
  aucune pièce du membre ne reste sur le disque du poste ou de l'agent de build.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/documents.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
