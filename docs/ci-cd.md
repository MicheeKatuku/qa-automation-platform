# Intégration continue : GitHub Actions, GitLab CI, Jenkins, Azure Pipelines

## 1. Une seule architecture, quatre syntaxes

Les quatre pipelines fournis suivent la même structure. Passer d'une plateforme à l'autre ne change
que la syntaxe, jamais la logique de la campagne.

```mermaid
flowchart LR
  subgraph V["1 · Vérification (parallèle)"]
    Q["Qualité<br/>lint · format · types<br/>traçabilité · npm audit (high)"]
    S["Sentinelle<br/>mode buggy :<br/>7 anomalies détectées ?"]
  end
  subgraph T["2 · Tests (4 shards en parallèle)"]
    T1["shard 1/4"]
    T2["shard 2/4"]
    T3["shard 3/4"]
    T4["shard 4/4"]
  end
  subgraph R["3 · Rapport (toujours exécuté)"]
    M["fusion allure-results<br/>+ rapports blob"]
    G["rapport Allure<br/>+ HTML Playwright"]
    QG["seuil de qualité<br/>0 échec · ≥ N tests"]
  end
  P["4 · Publication<br/>(facultative)"]
  Q --> T1 & T2 & T3 & T4
  T1 & T2 & T3 & T4 --> M --> G --> QG --> P
```

|                   | GitHub Actions                                                              | GitLab CI                       | Jenkins                                        | Azure Pipelines                   |
| ----------------- | --------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------- | --------------------------------- |
| Fichier           | `.github/workflows/e2e.yml`                                                 | `.gitlab-ci.yml`                | `Jenkinsfile`                                  | `azure-pipelines.yml`             |
| Navigateurs       | image `mcr.microsoft.com/playwright` + Edge installé par `browsers:install` | même image + `browsers:install` | image + Edge (`ci/playwright-edge.Dockerfile`) | `browsers:install -- --with-deps` |
| Shards            | `matrix.shard`                                                              | `parallel: 4`                   | `matrix` (axe `SHARD`)                         | `strategy.parallel: 4`            |
| Fusion            | artefacts `merge-multiple`                                                  | artefacts des jobs parallèles   | `stash` / `unstash`                            | artefacts de pipeline             |
| Résultats JUnit   | (dans Allure)                                                               | `reports:junit`                 | étape `junit`                                  | `PublishTestResults@2`            |
| Historique Allure | `actions/cache`                                                             | `cache` par branche             | (à brancher sur un stockage)                   | (idem)                            |
| Publication       | GitHub Pages si `PUBLISH_REPORT_TO_PAGES`                                   | GitLab Pages, idem              | HTML Publisher                                 | artefact `allure-report`          |
| Campagne nocturne | `schedule`, 4 navigateurs                                                   | planification GitLab            | `cron('H 2 * * 1-5')`, Edge seul               | `schedules`, 4 navigateurs        |

## 2. Choix de conception

**Image officielle Playwright.** Elle contient les navigateurs et leurs dépendances système dans la
version exacte attendue par `@playwright/test`. Le temps d'installation disparaît, et le résultat ne
dépend plus de la machine. Contrepartie : la version de l'image (`v1.65.2-noble`) doit être mise à jour
**en même temps** que le paquet npm. Dependabot regroupe les mises à jour Playwright pour faciliter ce
geste, mais ne modifie pas l'étiquette de l'image.

**Edge, navigateur prioritaire.** Microsoft Edge n'est pas dans l'image officielle : c'est un navigateur
de marque, installé depuis le dépôt apt de Microsoft. `npm run browsers:install` (script
`projects/practiceqa/scripts/install-browsers.mjs`) lit `BROWSERS`, résout les alias avec le catalogue
de `@qa/core` et installe exactement ce qu'il faut, Edge compris. GitHub, GitLab et Azure l'appellent à
chaque exécution (comptez une trentaine de secondes pour Edge). Jenkins, dont les conteneurs tournent sans
droits root, utilise une image dérivée qui contient déjà Edge : `ci/playwright-edge.Dockerfile`,
construite une fois puis gardée en cache par l'agent.

**Navigation privée partout.** Les projets à navigateur reçoivent les drapeaux natifs (Edge
`--inprivate`, Chromium `--incognito`, Firefox `browser.privatebrowsing.autostart`) en plus du contexte
éphémère de Playwright. Le scénario `SC-WEB-PRIVATE` le vérifie sur chaque navigateur, sans charger le site.

**Échec isolé, campagne complète.** `fail-fast: false` (GitHub), `catchError` → `UNSTABLE` (Jenkins),
`succeededOrFailed()` (Azure), `when: always` (GitLab) : un shard rouge n'annule ni les autres shards
ni le rapport. C'est la transposition, à l'échelle du pipeline, du principe « un cas en échec
n'empêche pas l'exécution du suivant ».

**Rapport consolidé, pas quatre rapports.** Chaque shard produit ses `allure-results` (fichiers à noms
uniques) et un rapport _blob_ Playwright. Le job de rapport les fusionne, puis génère un seul rapport
Allure (et, sur GitHub et GitLab, qui fusionnent aussi les rapports _blob_, un seul rapport HTML Playwright).

**Sentinelle en parallèle de la qualité.** Elle ne charge aucune page Web (serveur d'API local) et
s'exécute en quelques secondes. Elle vérifie que la suite _sait encore échouer_ (voir
[rapports-allure.md](rapports-allure.md#5-la-sentinelle--tester-les-tests)).

## 3. Paramètres d'une exécution

| Paramètre                        | Défaut                                         | Rôle                                                |
| -------------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| `BROWSERS`                       | `edge` (nuit : `edge,chromium,firefox,safari`) | projets Web générés, Edge toujours en premier       |
| `GREP`                           | vide                                           | filtre : `@smoke`, `TC-LOGIN-003`, `SC-API-ORDERS`… |
| `MIN_TESTS` / `ALLURE_MIN_TESTS` | `63`                                           | seuil minimal de tests (1 si un filtre est donné)   |
| `PUBLISH_REPORT_TO_PAGES`        | non défini                                     | publie le rapport (branche principale)              |

Le parallélisme se règle à deux niveaux : le **nombre de shards** dans le fichier de pipeline, et le
**nombre de workers** par shard (`WORKERS`, `50 %` des cœurs par défaut en CI). Les tests API et
hybrides démarrent un serveur d'API par worker : augmenter les workers ne crée aucune contention de données.

## 4. Secrets

| Secret                    | Obligatoire | Usage                                                                      |
| ------------------------- | ----------- | -------------------------------------------------------------------------- |
| `PQA_KEY`                 | non         | clé d'agent du site ; utile pour l'agent de codage Copilot, pas pour la CI |
| `PQA_STUDENT_PASSWORD`    | non         | surcharge du mot de passe de démonstration                                 |
| `PRACTICE_API_*_PASSWORD` | non         | idem pour les comptes de l'API                                             |

Les secrets se déclarent dans le coffre de chaque plateforme : _Secrets_ GitHub, variables _Masked +
Protected_ GitLab, _Credentials_ Jenkins, groupe de variables Azure. Un secret absent arrive dans les
scripts sous forme de chaîne vide (GitHub, GitLab) ou de macro non résolue `$(NOM)` (Azure). Le harnais
traite ces deux formes comme « non défini » et applique la valeur par défaut. Les pipelines n'ont donc
pas à tester leur présence.

Deux règles de sécurité sont appliquées dans les fichiers :

- **Aucune entrée utilisateur interpolée dans un script.** Le filtre `grep` du déclenchement manuel passe
  par une variable d'environnement (`${GREP:+--grep "$GREP"}`). L'écrire directement dans la commande
  (`${{ inputs.grep }}`) permettrait une injection de commande.
- **Permissions minimales.** GitHub : `contents: read` au niveau du workflow ; seules les permissions
  `pages: write` et `id-token: write` du job de publication s'y ajoutent.

## 5. Publier le rapport : attention à la visibilité

Un rapport contient des captures d'écran, des réponses d'API et des traces. Les secrets y sont masqués,
mais les données de test restent visibles. **Un site GitHub Pages ou GitLab Pages peut être public même
si le dépôt est privé**, selon l'offre et la configuration. La publication est donc désactivée par
défaut ; on l'active en connaissance de cause (`PUBLISH_REPORT_TO_PAGES=true`), après avoir vérifié la
visibilité du site. Les artefacts de pipeline, eux, héritent des droits du dépôt.

## 6. Mettre en service

**GitHub** : rien à faire pour les PR et `main`. Facultatif : secrets `PQA_KEY`, variable
`PUBLISH_REPORT_TO_PAGES=true` et source Pages « GitHub Actions ».

**GitLab** : rien à faire. Pour la nuit : _Build → Pipeline schedules_, variable `BROWSERS=edge,chromium,firefox,safari`.

**Jenkins** : job _Pipeline_ ou _Multibranch_ pointant sur le dépôt ; plugins Docker Pipeline, JUnit,
HTML Publisher. Les agents doivent disposer de Docker.

**Azure** : _New pipeline_ → dépôt → _Existing YAML file_ → `azure-pipelines.yml`. Créer le groupe de
variables `qa-secrets` et décommenter sa référence si des secrets sont utilisés.
