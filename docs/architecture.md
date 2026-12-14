# Architecture du framework

## 1. Le problème de départ

Une suite de tests automatisés vieillit mal pour trois raisons, presque toujours les mêmes. Les données
sont **mêlées au code** : ajouter un cas oblige à toucher un script. Le savoir-faire technique (captures,
rapports, appels HTTP, secrets) est **recopié** dans chaque projet, puis il dérive. Et un échec se lit
mal, faute d'étapes nommées et de preuves rattachées à l'étape fautive.

L'architecture retenue répond à chacune de ces causes par une séparation explicite :

| Préoccupation                                               | Où elle vit                                         | Qui la modifie                          |
| ----------------------------------------------------------- | --------------------------------------------------- | --------------------------------------- |
| _Quoi_ tester (cas, données, résultats attendus)            | `datapool/*.json` + `scenarios/*.scenario.md`       | analyste QA, agent `qa-scenario-writer` |
| _Comment_ interagir avec l'application                      | Page Objects (`src/pages`), API Objects (`src/api`) | SDET, agent `qa-script-writer`          |
| _Ce qui_ est vérifié, étape par étape                       | specs (`tests/web`, `tests/api`, `tests/hybrid`)    | SDET, agent `qa-script-writer`          |
| Mécanique commune (étapes, preuves, HTTP, masquage, config) | harnais `@qa/core`                                  | équipe framework, sur revue             |

## 2. Vue d'ensemble

```mermaid
flowchart TB
  subgraph repo["Monorepo npm (workspaces)"]
    direction TB
    subgraph core["packages/core — @qa/core (harnais)"]
      direction LR
      C1["config<br/>defineEnv · .env"]
      C2["data<br/>datapool · interpolation · registre"]
      C3["steps<br/>StepRunner · @step"]
      C4["reporting<br/>EvidenceCollector · Allure"]
      C5["api<br/>ApiClient · matchers"]
      C6["web<br/>BasePage · en-têtes cadrés"]
      C7["security<br/>masquage"]
      C8["services<br/>LocalService"]
    end
    subgraph proj["projects/practiceqa — @qa/practiceqa (projet de test)"]
      direction LR
      P1["datapool/ + scenarios/"]
      P2["src/datapool/schemas.ts"]
      P3["src/pages · src/api"]
      P4["src/fixtures"]
      P5["tests/web · api · hybrid"]
    end
    proj -- "importe uniquement depuis @qa/core" --> core
  end
  core -. "peerDependencies" .-> PW["@playwright/test"]
  core -. .-> AL["allure-js-commons"]
  P5 --> SUT1["www.practiceqaautomation.com"]
  P5 --> SUT2["Practice REST API<br/>(serveur local par worker)"]
```

Le harnais est **compilé et typé** comme une bibliothèque (`tsc -b`, déclarations `.d.ts`). Il ne connaît
aucune application : aucune URL, aucun sélecteur, aucune donnée métier. Un second projet de test
(`projects/autre-application`) le réutiliserait tel quel. C'est le critère qui garantit la séparation :
si une modification du harnais nomme l'application testée, elle n'est pas à sa place.

Les dépendances `@playwright/test` et `allure-js-commons` sont déclarées _peer_ : le projet de test fixe
leur version, et le harnais n'en embarque pas une seconde copie. Deux copies de `@playwright/test`
produiraient deux objets `test` incompatibles, une erreur classique et déroutante.

## 3. Du datapool au rapport : le cycle de vie d'un cas

```mermaid
sequenceDiagram
  autonumber
  participant J as datapool JSON
  participant L as Chargeur (@qa/core)
  participant S as Spec Playwright
  participant F as Fixtures
  participant R as StepRunner
  participant A as Allure
  J->>L: lecture du fichier
  L->>L: interpolation ${env:…} et ${uniq}
  L->>L: validation Zod (scénario + schéma du cas)
  L->>L: unicité des IDs, enregistrement dans le registre
  L-->>S: Datapool typé
  S->>S: describeScenario / forEachCase : 1 cas = 1 test
  F->>A: métadonnées du cas (epic, feature, story, gravité, paramètres masqués)
  S->>R: given / when / then / and / but
  R->>A: étape nommée + capture après l'étape
  R--xA: en cas d'échec : capture pleine page « ÉCHEC · … » dans l'étape fautive
```

Quelques décisions méritent d'être justifiées :

- **La validation a lieu à la collecte, pas à l'exécution.** Un datapool invalide (champ manquant, gravité
  inconnue, ID dupliqué) arrête `playwright test --list` avec un message qui nomme le fichier et le champ.
  Une erreur de saisie ne devient jamais un test rouge, ce qui serait trompeur.
- **Chaque cas est un test Playwright à part entière.** Une boucle _à l'intérieur_ d'un test arrêterait la
  série au premier échec. Ici, `forEachCase` déclare un test par cas : l'échec de `TC-LOGIN-003` n'empêche
  pas `TC-LOGIN-004` de s'exécuter, et chaque cas a son propre statut, sa trace et son rapport.
- **Un cas qui n'est déclaré par aucun test fait échouer la collecte.** `forEachCase` accepte un filtre
  (garde de type) qui oriente les cas vers le bon bloc (`success`, `rejected`, `invalid-input`…). Le
  harnais vérifie que chaque cas du datapool est pris en charge **exactement une fois**. Un cas oublié
  par un filtre mal écrit ne disparaît donc pas en silence.
- **Un cas désactivé reste visible.** `"enabled": false` produit un `test.skip` qui porte la raison
  déclarée (`skipReason`). Il apparaît « ignoré » dans Allure, il ne s'évapore pas.

## 4. Les fixtures : une chaîne de responsabilités

```mermaid
flowchart LR
  subgraph worker["Portée worker (1 par processus)"]
    W1["practiceApiServer<br/>port libre · empreinte SHA-256 vérifiée"]
  end
  subgraph test["Portée test (1 par cas)"]
    T1["evidence"] --> T2["page<br/>(liée aux preuves)"]
    T2 --> T3["steps<br/>StepRunner"]
    T4["context<br/>x-pqa-key cadrée sur le site"] --> T2
    T2 --> T5["Page Objects<br/>loginPage, practiceFormPage…"]
    T6["api (ApiClientFactory)"] --> T7["practiceApi<br/>reset avant le test"]
    W1 --> T7
    T7 --> T8["actAs(acteur)"]
    T9["caseMetadata (auto)"]
  end
```

`@qa/core` fournit les fixtures génériques (`evidence`, `page`, `steps`, `api`, `testCase`,
`caseMetadata`). Le projet les **étend** dans `src/fixtures/index.ts` avec ce qui lui est propre :
Page Objects, serveur d'API, acteurs nommés. Les specs n'importent `test` et `expect` que de ce
fichier, jamais directement de `@playwright/test`.

`caseMetadata` est une fixture _automatique_ : elle s'exécute pour chaque test sans être demandée. Elle
retrouve le cas courant dans le registre (grâce à l'annotation `case` posée par `caseDetails`) et publie
ses paramètres dans Allure. Les valeurs sensibles sont masquées, et les paramètres sont exclus du
`historyId`, pour qu'un mot de passe tourné ne casse pas l'historique.

## 5. Le modèle de parallélisme

Le parallélisme est une propriété de **conception**, pas un réglage. Trois règles le rendent sûr :

1. **Aucun état partagé entre tests.** `fullyParallel: true` : Playwright répartit les cas, même ceux
   d'un même fichier, sur tous les workers. Chaque test reçoit un contexte de navigateur neuf (cookies,
   stockage, compteur de tentatives de connexion).
2. **Un serveur d'API par worker.** La fixture `practiceApiServer` (portée _worker_) démarre le serveur
   embarqué sur un port libre, puis chaque test le **réinitialise** avant de s'exécuter. Deux workers ne
   partagent jamais de données. À l'intérieur d'un worker, les tests sont séquentiels, la remise à zéro
   suffit.
3. **Des données uniques quand le partage est inévitable.** Si `PRACTICE_API_URL` pointe vers un serveur
   partagé, la réinitialisation est désactivée. Les jetons `${uniq}` des datapools (SKU, clés
   d'idempotence) évitent alors les collisions entre exécutions concurrentes.

```mermaid
flowchart LR
  subgraph CI["Pipeline CI"]
    direction TB
    S1["shard 1/4"] & S2["shard 2/4"] & S3["shard 3/4"] & S4["shard 4/4"]
  end
  S1 --> W11["worker 1<br/>API :port a"] & W12["worker 2<br/>API :port b"]
  S2 --> W21["worker 1<br/>API :port c"] & W22["worker 2<br/>API :port d"]
  S1 & S2 & S3 & S4 --> M["Fusion<br/>allure-results + blob"] --> R["Rapport unique"]
```

Deux niveaux s'additionnent : les **workers** (processus parallèles sur une machine) et les **shards**
(machines parallèles en CI). `maxFailures: 0` garantit qu'aucun seuil d'échecs n'interrompt la
campagne : tous les cas sont toujours exécutés et rapportés.

## 6. Web, API et hybride : un seul harnais, trois projets Playwright

| Projet Playwright  | Contenu                     | Navigateur                         | Commande                         |
| ------------------ | --------------------------- | ---------------------------------- | -------------------------------- |
| `web-<navigateur>` | `tests/web`                 | un projet par entrée de `BROWSERS` | `npm run test:web`               |
| `api`              | `tests/api`                 | aucun                              | `npm run test:api`               |
| `hybrid`           | `tests/hybrid`              | Edge (sinon Chromium)              | `npm run test:hybrid`            |
| `agents`           | `tests/agents/seed.spec.ts` | Edge (sinon Chromium)              | seulement si `PW_AGENTS=1` (MCP) |

### Navigateurs : Edge d'abord, tous en navigation privée

Le catalogue vit dans le harnais (`packages/core/src/web/browsers.ts`), pas dans le projet : un autre
projet de test hérite des mêmes noms, du même ordre et du même mode privé.

| Nom `BROWSERS` | Navigateur réel                   | Moteur   | Drapeau de navigation privée        | Installation               |
| -------------- | --------------------------------- | -------- | ----------------------------------- | -------------------------- |
| `edge`         | Microsoft Edge (canal `msedge`)   | Chromium | `--inprivate`                       | dépôt Microsoft (`msedge`) |
| `chromium`     | Chromium fourni par Playwright    | Chromium | `--incognito`                       | `chromium`                 |
| `firefox`      | Firefox fourni par Playwright     | Gecko    | `browser.privatebrowsing.autostart` | `firefox`                  |
| `safari`       | WebKit, profil « Desktop Safari » | WebKit   | aucun : contextes éphémères natifs  | `webkit`                   |

`parseBrowsers()` accepte les alias `webkit` et `msedge`, retire les doublons et **remet toujours la liste
dans cet ordre** : Edge passe en premier, quel que soit l'ordre de saisie. Les parcours hybrides et les
agents IA prennent le premier navigateur de la famille Chromium demandé, Edge en priorité, car la console
du site exige la permission « Local Network Access » propre à Chromium.

La navigation privée tient sur deux niveaux. Au niveau de la **fenêtre**, Playwright donne à chaque test
un contexte neuf, en mémoire, détruit à la fin du test. Au niveau du **navigateur**, `browserUse()` ajoute
le drapeau natif de chacun. Le scénario `SC-WEB-PRIVATE` vérifie l'effet, sur chaque navigateur : une
trace (stockage local, cookie persistant, IndexedDB) écrite dans une fenêtre n'est jamais lisible depuis
une autre, ni après fermeture, ni en parallèle. Safari, enfin, est piloté par **WebKit**, son moteur :
Playwright ne sait pas piloter Safari.app ; une recette sur un vrai Safari macOS reste manuelle.

Les tests API n'ouvrent **aucun navigateur** : leurs fixtures n'utilisent que `request`. Les 39 cas
s'exécutent en trois secondes environ, dont deux passées à attendre l'expiration réelle d'un jeton
(TC-API-AUTH-009) : une suite de fumée idéale avant toute campagne Web.

Un test hybride emploie chaque canal là où il excelle : l'API pour préparer un état et pour vérifier ce
qui ne se voit pas (propriétaire d'une commande, persistance), le navigateur pour le parcours réel. Voir
[`scenarios/hybrid/api-console.scenario.md`](../projects/practiceqa/scenarios/hybrid/api-console.scenario.md).

## 7. Ajouter une nouvelle application à tester

```text
projects/
  practiceqa/          ← projet existant
  mon-application/     ← nouveau projet : copier la structure, pas le code
    datapool/ scenarios/ src/{config,datapool,pages,api,fixtures}/ tests/
    playwright.config.ts  allurerc.mjs  package.json (dépend de @qa/core)
```

Le nouveau projet déclare sa configuration avec `defineEnv`, ses schémas de cas avec `caseSchema`, ses
fixtures en étendant `test` de `@qa/core`. Le harnais, les pipelines (à dupliquer par projet ou à
paramétrer par `working-directory`) et les agents IA s'appliquent sans modification.
