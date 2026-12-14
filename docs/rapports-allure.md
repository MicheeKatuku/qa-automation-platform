# Rapports Allure : lire un résultat sans relancer le test

## 1. Ce qu'un bon rapport doit permettre

Un rapport de test répond à trois publics. Le responsable de recette veut une **vue d'ensemble** :
quelles fonctionnalités sont couvertes, lesquelles régressent. Le développeur veut comprendre **un échec
sans le reproduire** : quelle étape, quel écran, quelle requête. L'auditeur veut une **preuve** : que
s'est-il passé, avec quelles données ?

Le framework structure chaque résultat pour ces trois lectures :

| Besoin                 | Réponse dans Allure                                                            | Source                      |
| ---------------------- | ------------------------------------------------------------------------------ | --------------------------- |
| Vue par fonctionnalité | arbre _epic → feature → story_                                                 | bloc `scenario` du datapool |
| Priorisation           | gravité (`blocker` … `trivial`), étiquettes `@smoke`, `@negative`              | `severity`, `tags` du cas   |
| Traçabilité            | ID du cas dans le titre, lien vers la spécification Gherkin, ticket (`issue`)  | datapool                    |
| Données du cas         | onglet _Paramètres_ (valeurs sensibles masquées `••••••`)                      | fixture `caseMetadata`      |
| Déroulé                | étapes Gherkin en français : _Étant donné, Quand, Alors, Et, Mais_             | `StepRunner`                |
| Preuve visuelle        | capture après **chaque** étape ; capture **pleine page** de l'étape qui échoue | `EvidenceCollector`         |
| Preuve technique       | requêtes et réponses API (JSON masqué), trace Playwright, vidéo                | `ApiClient`, Playwright     |
| Tendance               | historique des 20 dernières campagnes, tests instables                         | `allure-history/`           |

![Détail d'un cas en échec : erreur, trace Playwright et paramètres masqués](images/allure-failed-step.png)

## 2. Étapes et captures : le mécanisme

```mermaid
sequenceDiagram
  participant S as Spec
  participant R as StepRunner
  participant P as page
  participant A as Allure
  S->>R: steps.when("il tente de se connecter…", action)
  R->>A: ouvre l'étape « Quand il tente de se connecter… »
  R->>P: exécute l'action
  alt l'action réussit
    R->>P: capture (viewport ou pleine page)
    R->>A: pièce jointe « 03 · Quand il tente… » dans l'étape
  else l'action échoue
    R->>P: capture pleine page
    R->>A: pièce jointe « 04 · ÉCHEC · Quand il tente… » dans l'étape fautive
    R-->>S: relance l'erreur d'origine (le test échoue normalement)
  end
  R->>A: ferme l'étape (statut, durée, ligne du code source)
```

L'étape porte l'**emplacement dans la spec** (fichier et ligne), pas celui du harnais. Allure affiche donc
le bon extrait de code autour de l'échec. Les captures sont numérotées dans l'ordre d'exécution, ce qui
permet de lire le parcours comme une bande dessinée.

![Étapes d'un cas avec la capture jointe à chaque étape](images/allure-steps.png)

Les méthodes des Page Objects décorées par `@step('Saisir l’identifiant {0}')` apparaissent comme
sous-étapes. Leurs arguments sont formatés dans le titre et **masqués** s'ils sont sensibles.

### Réglages

| Variable                    | Valeurs                                                       | Effet                                                          |
| --------------------------- | ------------------------------------------------------------- | -------------------------------------------------------------- |
| `STEP_SCREENSHOTS`          | `all` (défaut), `failure`, `off`                              | capture après chaque étape, à l'échec seulement, ou jamais     |
| `STEP_SCREENSHOT_FULL_PAGE` | `false` (défaut), `true`                                      | pleine page pour toutes les captures (toujours vrai à l'échec) |
| `STEP_LANGUAGE`             | `fr` (défaut), `en`                                           | mots-clés _Étant donné…_ ou _Given…_                           |
| `VIDEO`                     | `retain-on-failure` (défaut), `on`, `off`                     | vidéo de l'exécution                                           |
| `TRACE`                     | `retain-on-failure` en local, `retain-on-first-failure` en CI | trace Playwright, ouvrable depuis Allure                       |
| `KEEP_ALLURE_RESULTS`       | `false` (défaut), `true`                                      | cumuler plusieurs commandes dans un même rapport               |

Une étape sans valeur visuelle (appel API dans un test Web) passe `{ screenshot: false }`. Une capture
d'écran n'y prouverait rien, et elle alourdirait le rapport.

## 3. Produire et consulter le rapport

```bash
npm test                 # exécution : résultats bruts dans projects/practiceqa/allure-results
npm run report           # génération : projects/practiceqa/allure-report (Allure 3, interface en français)
npm run report:open      # consultation dans le navigateur
```

`allure-results` est **vidé au début de chaque campagne** (`globalSetup`), sinon le rapport mélangerait
d'anciennes exécutions. L'historique, lui, vit à part (`allure-history/history.jsonl`, 20 campagnes) :
les tendances et la détection des tests instables survivent au nettoyage. En CI, ce fichier est
conservé d'un pipeline à l'autre par le cache de la plateforme.

![Page d'accueil du rapport : synthèse et arbre des comportements](images/allure-overview.png)

Le rapport HTML natif de Playwright reste disponible (`npm run report:html`), avec ses vues de trace
et de diff d'images. Il est plus technique et moins orienté recette.

## 4. Seuil de qualité

En CI, après la fusion des shards :

```bash
npx allure quality-gate ./allure-results --max-failures 0 --min-tests-count 64
```

Le second seuil est le plus précieux. Une campagne **vide** (filtre `--grep` erroné, shard mal configuré,
fichier de spec exclu par mégarde) est verte : aucun test n'a échoué, puisque aucun n'a tourné. Exiger
un nombre minimal de tests transforme ce faux succès en échec visible. La valeur se règle par la variable
`ALLURE_MIN_TESTS` (GitHub) ou `MIN_TESTS` (autres plateformes), et le seuil est abaissé à 1 quand un
filtre est demandé explicitement.

## 5. La sentinelle : tester les tests

Un rapport tout vert ne dit rien de la **capacité de détection** de la suite. Le serveur Practice API
embarqué contient des anomalies activables (`PRACTICE_API_MODE=buggy`). La commande
`npm run test:sentinel` exécute la suite API contre ce serveur défectueux et exige que chaque anomalie
soit attrapée **par le cas prévu** :

| Anomalie                              | Cas qui doit échouer           |
| ------------------------------------- | ------------------------------ |
| B1 · statut de création erroné        | TC-API-ADM-001                 |
| B2 · prix invalides acceptés          | TC-API-ADM-004, TC-API-ADM-005 |
| B3 · pagination qui répète un produit | TC-API-PRD-007                 |
| B4 · fuite de données sensibles       | TC-API-ACC-001                 |
| B5 · commandes d'autrui visibles      | TC-API-ACC-005                 |
| B6 · total de commande faux           | TC-API-ORD-001                 |
| B7 · jeton expiré accepté             | TC-API-AUTH-009                |
| B8 · tri décroissant inopérant        | TC-API-PRD-003                 |

Si quelqu'un affaiblit une assertion ou rend un contrat permissif, la suite normale reste verte, mais la
sentinelle échoue en nommant l'anomalie qui n'est plus détectée. C'est une forme légère de _test de
mutation_, ciblée sur les défauts qui comptent. B7 demande un montage particulier : un serveur dédié
dont les jetons vivent 2 s, et une attente réelle de leur expiration, sans pause fixe (voir
[`scenarios/api/auth.scenario.md`](../projects/practiceqa/scenarios/api/auth.scenario.md)).

## 6. Le rapport lu par une IA

```bash
npx allure agent inspect ./allure-results --report off -o .allure-agent
npx allure agent query --from .allure-agent findings
```

La sortie (`index.md`, `manifest/*.jsonl`) est conçue pour un LLM : synthèse, échecs, constats,
commandes de relance ciblée. C'est le point d'entrée recommandé pour l'agent `qa-test-healer` (voir
[agents-ia.md](agents-ia.md)).
