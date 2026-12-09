# SC-AC-GARANTIES — Garanties, personnes à charge et carte d’assurance

> Datapool : [`datapool/web/garanties.datapool.json`](../../datapool/web/garanties.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, rubriques du contrat (à relever)

## Contexte

Ce scénario décrit ce qu'un membre d'assurance collective s'attend à trouver ; il ne présume pas de ce que
le portail affiche réellement. La capture d'écran de départ ne montre que la page de connexion, et l'adresse
relevée ne nomme qu'une rubrique (« Documents et formulaires »). Chaque cas porte donc, dans ses valeurs à
relever, la question préalable : **la rubrique existe-t-elle ?** Si la réponse est non, le cas est supprimé
du datapool et de cette spécification, dans le même commit.

Les montants sont vérifiés au format canadien français (`1 234,56 $`, espace insécable comme séparateur
de milliers) : c'est la locale fr-CA de la configuration Playwright, et une source fréquente d'écarts.

## Spécification

```gherkin
# language: fr
@garanties
Fonctionnalité: Savoir ce qui est couvert, et pour qui
  En tant que membre
  Je veux connaître mes garanties, mes personnes à charge et ma carte d’assurance
  Afin que je sache avant une dépense ce qui me sera remboursé

  @compte-reel
  Scénario: Le résumé présente les garanties du contrat (TC-AC-GAR-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre la rubrique des garanties de son contrat
    Alors les garanties du contrat sont listées (soins de santé, soins dentaires, assurance vie, invalidité…)
    Et chaque garantie indique le niveau de protection (individuelle, couple, familiale)

  @compte-reel
  Scénario: Le détail d’une garantie donne taux, franchise et maximums (TC-AC-GAR-002)
    Étant donné la rubrique des garanties est ouverte
    Quand il ouvre le détail d’une garantie (soins de santé)
    Alors taux de remboursement, franchise et maximums sont affichés
    Et les montants suivent le format canadien français (1 234,56 $)

  @compte-reel
  Scénario: Les personnes à charge couvertes sont listées (TC-AC-GAR-003)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre la liste de ses personnes à charge
    Alors conjoint et enfants couverts sont listés avec leur statut
    Et aucune personne étrangère au dossier n’apparaît

  @compte-reel
  Scénario: La carte d’assurance s’affiche (TC-AC-GAR-004)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre sa carte d’assurance
    Alors numéros de contrat et de certificat, nom du membre
    Et coordonnées d’assistance (voyage, pharmacie) si elles sont incluses

  @compte-reel
  Scénario: La carte d’assurance se télécharge (TC-AC-GAR-005)
    Étant donné la carte d’assurance est affichée
    Quand il clique sur le bouton de téléchargement ou d’impression
    Alors un PDF ou une image de la carte est obtenu, lisible et non vide

  @compte-reel
  Scénario: Les soldes et maximums utilisés sont à jour (TC-AC-GAR-006)
    Étant donné la rubrique des garanties est ouverte
    Quand il consulte une garantie plafonnée
    Alors le montant utilisé et le solde de l’année sont affichés
    Et solde = maximum − montant utilisé

  Scénario: Une garantie non souscrite n’est pas présentée comme couverte (TC-AC-GAR-007)
    Étant donné un compte de test dont le contrat exclut une garantie est connecté
    Quand il ouvre la rubrique des garanties
    Alors la garantie exclue est absente ou explicitement marquée « non couvert »
```

## Cas de test

| ID            | Titre                                                         | Gravité  | Étiquettes   | À relever avant d'automatiser                                         |
| ------------- | ------------------------------------------------------------- | -------- | ------------ | --------------------------------------------------------------------- |
| TC-AC-GAR-001 | Le résumé présente les garanties du contrat                   | critical | @compte-reel | existence et nom de la rubrique ; garanties réellement présentées     |
| TC-AC-GAR-002 | Le détail d’une garantie donne taux, franchise et maximums    | normal   | @compte-reel | champs du détail                                                      |
| TC-AC-GAR-003 | Les personnes à charge couvertes sont listées                 | normal   | @compte-reel | existence et nom de la rubrique ; informations affichées par personne |
| TC-AC-GAR-004 | La carte d’assurance s’affiche                                | normal   | @compte-reel | existence d’une carte dans le portail ; contenu de la carte           |
| TC-AC-GAR-005 | La carte d’assurance se télécharge                            | minor    | @compte-reel | format proposé (PDF, image, portefeuille mobile)                      |
| TC-AC-GAR-006 | Les soldes et maximums utilisés sont à jour                   | minor    | @compte-reel | existence de cette information dans le portail                        |
| TC-AC-GAR-007 | Une garantie non souscrite n’est pas présentée comme couverte | minor    |              | compte de test approprié                                              |

## Observations

- Les données de garanties sont des données de santé au sens de la Loi 25 (Québec) : captures d'étapes
  et rapports ne doivent circuler qu'au sein de l'équipe, et l'exploration se fait avec un compte de test.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/garanties.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
