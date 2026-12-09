# SC-AC-TRANSVERSE — Qualités transverses du portail

> Datapool : [`datapool/web/transverse.datapool.json`](../../datapool/web/transverse.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : page de connexion d’abord, puis chaque page de l’espace membre

## Contexte

Ces cas ne suivent pas un parcours : ils valent pour toutes les pages. On les écrit d'abord pour la page de
connexion, la seule accessible sans compte, puis on les étend page par page à mesure que l'espace membre est
automatisé. Ce sont aussi les cas les moins coûteux à automatiser en premier : ils ne demandent ni compte, ni
données, et plusieurs ne dépendent d'aucune valeur à relever (TC-AC-TRV-005, 007, 008, 009).

## Spécification

```gherkin
# language: fr
@transverse
Fonctionnalité: Un portail utilisable par tous, partout
  En tant que membre, quels que soient mon navigateur, mon appareil ou ma situation de handicap
  Je veux un portail lisible, utilisable au clavier et dans ma langue
  Afin que j’y accède sans aide

  Scénario: Passer du français à l’anglais conserve la page en cours (TC-AC-TRV-001)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il passe l’interface en anglais
    Et il ouvre ensuite une autre page
    Alors la même page s’affiche en anglais
    Et le choix de langue est conservé à la page suivante

  Scénario: Aucun texte n’est laissé non traduit (TC-AC-TRV-002)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il parcourt la page dans chaque langue
    Alors aucune clé brute (ex. « login.submit ») ni texte de l’autre langue n’apparaît

  @accessibilite
  Scénario: La page de connexion respecte WCAG 2.1 AA (TC-AC-TRV-003)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand on analyse la page avec axe-core (règles WCAG 2.1 A et AA)
    Alors aucune violation critique ou sérieuse
    Et chaque champ a un libellé accessible

  @accessibilite
  Scénario: Le formulaire de connexion s’utilise au clavier (TC-AC-TRV-004)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il parcourt la page avec la touche Tab
    Alors l’ordre suit la lecture : nom d’utilisateur, mot de passe, « Me connecter », liens d’aide
    Et le focus est toujours visible

  Scénario: La page de connexion s’affiche correctement sur téléphone (TC-AC-TRV-005)
    Étant donné la page de connexion est affichée dans une fenêtre de 390 × 844 (téléphone)
    Quand il remplit le formulaire
    Alors le formulaire est lisible sans zoom ni défilement horizontal
    Et les cibles tactiles mesurent au moins 44 px

  Scénario: Chaque page a un titre d’onglet qui la nomme (TC-AC-TRV-006)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il ouvre successivement les pages du portail
    Alors le titre de l’onglet nomme la page (connexion, contrats, documents…)

  @securite
  Scénario: Les liens externes ouvrent un onglet sans exposer la page d’origine (TC-AC-TRV-007)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand on inspecte les liens qui ouvrent un nouvel onglet
    Alors chacun porte rel="noopener" (ou noreferrer)

  Scénario: Une coupure réseau produit un message compréhensible (TC-AC-TRV-008)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand le réseau est coupé une fois la page chargée (simulé par Playwright : rien ne part vers le portail)
    Et il saisit des identifiants fictifs et clique sur « Me connecter »
    Alors un message compréhensible s’affiche, jamais une page blanche ni une erreur brute

  Scénario: La page de connexion se charge sans erreur JavaScript (TC-AC-TRV-009)
    Étant donné aucune session n’est ouverte
    Quand il ouvre l’espace membre et attend la page de connexion
    Alors la console ne contient aucune erreur
    Et aucune requête vers les domaines du portail n’échoue (4xx, 5xx)

  Scénario: Refuser les témoins non essentiels laisse le portail utilisable (TC-AC-TRV-010)
    Étant donné aucune session n’est ouverte, aucun consentement enregistré
    Quand il refuse les témoins non essentiels dans la bannière de consentement
    Et il ouvre la page de connexion
    Alors le portail reste pleinement utilisable
    Et aucun témoin de mesure d’audience n’est déposé

  Scénario: Le formulaire de connexion est vite utilisable (TC-AC-TRV-011)
    Étant donné aucune session n’est ouverte
    Quand il ouvre l’espace membre
    Alors le bouton « Me connecter » est utilisable en moins de 3 secondes
```

## Cas de test

| ID            | Titre                                                               | Gravité  | Étiquettes     | À relever avant d'automatiser                                           |
| ------------- | ------------------------------------------------------------------- | -------- | -------------- | ----------------------------------------------------------------------- |
| TC-AC-TRV-001 | Passer du français à l’anglais conserve la page en cours            | normal   |                | emplacement et libellé du sélecteur de langue                           |
| TC-AC-TRV-002 | Aucun texte n’est laissé non traduit                                | minor    |                | —                                                                       |
| TC-AC-TRV-003 | La page de connexion respecte WCAG 2.1 AA                           | critical | @accessibilite | niveau de conformité visé par iA                                        |
| TC-AC-TRV-004 | Le formulaire de connexion s’utilise au clavier                     | normal   | @accessibilite | ordre réel de tabulation (en-tête, bannière de témoins)                 |
| TC-AC-TRV-005 | La page de connexion s’affiche correctement sur téléphone           | normal   |                | —                                                                       |
| TC-AC-TRV-006 | Chaque page a un titre d’onglet qui la nomme                        | minor    |                | titres actuels des pages                                                |
| TC-AC-TRV-007 | Les liens externes ouvrent un onglet sans exposer la page d’origine | minor    | @securite      | —                                                                       |
| TC-AC-TRV-008 | Une coupure réseau produit un message compréhensible                | minor    |                | —                                                                       |
| TC-AC-TRV-009 | La page de connexion se charge sans erreur JavaScript               | normal   |                | erreurs tierces tolérées (mesure d’audience, clavardage)                |
| TC-AC-TRV-010 | Refuser les témoins non essentiels laisse le portail utilisable     | minor    |                | existence d’une bannière de consentement ; liste des témoins essentiels |
| TC-AC-TRV-011 | Le formulaire de connexion est vite utilisable                      | minor    |                | seuil retenu par l’équipe                                               |

## Observations

- TC-AC-TRV-003 suppose d'ajouter `@axe-core/playwright` aux dépendances du dépôt (absente aujourd'hui) :
  décision d'équipe, à prendre avant l'automatisation.
- TC-AC-TRV-010 renvoie à la Loi 25 (Québec) : le consentement aux témoins non essentiels doit être libre,
  et refuser ne doit pas dégrader le service.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/transverse.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
