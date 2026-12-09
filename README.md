# QA Automation Platform — Playwright + TypeScript

Framework d'automatisation de tests **Web, API et hybrides** pour
[PracticeQAAutomation](https://www.practiceqaautomation.com/). Le harnais de test est séparé du projet,
les cas de test sont pilotés par des datapools, les rapports Allure sont détaillés étape par étape, la
CI est prête pour quatre plateformes et la couche IA (serveur MCP Playwright, agents GitHub Copilot)
est intégrée.

## En une image

```mermaid
flowchart LR
  subgraph IA["Conception assistée (VS Code + Copilot)"]
    A1["agent<br/>qa-scenario-writer"] --> A2["agent<br/>qa-script-writer"] --> A3["agent<br/>qa-test-healer"]
  end
  subgraph Projet["projects/practiceqa"]
    D["datapool/*.json<br/>scenarios/*.md"]
    PO["Page Objects<br/>API Objects"]
    T["specs<br/>web · api · hybrid"]
  end
  subgraph Core["packages/core (@qa/core)"]
    H["étapes Gherkin · preuves · HTTP<br/>datapools · masquage · config"]
  end
  A1 -. écrit .-> D
  A2 -. écrit .-> PO & T
  D --> T --> PO --> H
  T --> H
  H --> AL["Rapport Allure<br/>capture par étape<br/>capture de l'échec"]
  T --> CI["CI : GitHub · GitLab<br/>Jenkins · Azure"]
```

## Démarrage rapide

Prérequis : Node.js ≥ 22.18 (version 22 recommandée, voir `.nvmrc` ; le CLI Allure 3 l’exige), VS Code.

```bash
npm ci
```

```bash
npm run browsers:install
```

```bash
cp .env.example .env
```

```bash
npm test
```

```bash
npm run report && npm run report:open
```

`npm run browsers:install` installe les navigateurs de `BROWSERS` (Microsoft Edge par défaut, déjà présent
sous Windows). `npm test` compile le harnais, exécute les projets Web (Edge, en navigation privée), API et
hybride en parallèle, puis laisse les résultats bruts dans `projects/practiceqa/allure-results`. Le rapport s'ouvre dans le
navigateur, en français.

### Commandes utiles

| Besoin                                   | Commande                                                                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Une couche seulement                     | `npm run test:web` · `npm run test:api` · `npm run test:hybrid`                                                           |
| Fumée (cas `@smoke`)                     | `npm run test:smoke`                                                                                                      |
| Un cas, un scénario, une étiquette       | `npm test -- --grep TC-LOGIN-003` · `--grep SC-API-ORDERS` · `--grep @negative`                                           |
| Quatre navigateurs (Edge en premier)     | `BROWSERS=edge,chromium,firefox,safari npm run browsers:install` puis `… npm run test:web`                                |
| Vérifier la navigation privée            | `npm test -- --grep @private-browsing`                                                                                    |
| Mode interactif                          | `npm run test:ui -w @qa/practiceqa`                                                                                       |
| Démonstration d'un échec dans le rapport | `npm run test:demo-failure`                                                                                               |
| La suite détecte-t-elle les anomalies ?  | `npm run test:sentinel`                                                                                                   |
| Qualité du code                          | `npm run lint` · `npm run typecheck` · `npm run format:check` · `npm run check:traceability` (tout : `npm run ci:verify`) |

## Organisation du dépôt

```text
packages/core/                 harnais @qa/core : générique, réutilisable, sans connaissance de l'application
projects/practiceqa/
  scenarios/{web,api,hybrid}/  spécifications Gherkin en français (une par scénario)
  datapool/{web,api,hybrid}/   scénarios et cas de test (JSON validé par Zod)
  src/datapool/schemas.ts      forme des données et des résultats attendus de chaque scénario
  src/pages/                   Page Objects (locators + actions, étapes @step)
  src/api/                     API Objects + contrats Zod des réponses
  src/fixtures/                test/expect du projet : Page Objects, serveur d'API par worker, acteurs
  tests/{web,api,hybrid}/      specs : étapes Étant donné / Quand / Alors
  tools/practiceqa-api/        Practice REST API embarquée (empreinte SHA-256 vérifiée)
projects/assurance-collective/ second projet, Web seul : Espace Client d'assurance collective (voir son README)
  azure-pipelines.yml          campagne Azure DevOps, lancement manuel uniquement
.github/
  agents/ prompts/ instructions/   couche IA pour GitHub Copilot
  workflows/                       pipeline GitHub Actions + environnement de l'agent Copilot
.gitlab-ci.yml  Jenkinsfile  azure-pipelines.yml
.vscode/mcp.json               serveur MCP Playwright pour les agents
docs/                          documentation détaillée
```

## Ce que couvre la campagne

| Couche  | Scénarios                                                                                                     | Cas | Points notables                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------- | --- | ------------------------------------------------------------------- |
| Web     | connexion, formulaire d'inscription, sélection et tri dans un tableau ; navigation privée (socle)             | 21  | téléversement de fichier, tri naturel, dates, traces entre fenêtres |
| API     | authentification, catalogue (recherche, tri, pagination), administration, contrôle d'accès, commandes         | 38  | contrats stricts, BOLA, exposition de données, idempotence          |
| Hybride | produit créé par l'API puis vu dans la console Web ; commande passée dans la console puis contrôlée par l'API | 4   | deux canaux dans un même test                                       |

Résultats de référence : 63 tests verts par campagne d'un navigateur (Edge par défaut), 126 avec les
quatre navigateurs ; la suite API s'exécute en environ 1,5 s avec
4 workers. En mode `buggy`, la sentinelle confirme que **7 anomalies sur 8** sont détectées, chacune par
le cas prévu. La huitième (expiration des jetons) est documentée comme non couverte.

## Rapport Allure

Chaque cas de test apparaît sous _epic → feature → story_, avec sa gravité, ses étiquettes, ses
paramètres (secrets masqués), ses étapes en français, **une capture après chaque étape** et **une
capture pleine page dans l'étape qui échoue**. S'y ajoutent la trace Playwright, les requêtes et
réponses API, et l'historique des campagnes.

![Cas en échec dans Allure](docs/images/allure-failed-step.png)

## Intelligence artificielle

Trois agents Copilot se relaient. Le **rédacteur de scénarios** explore l'application via le serveur
MCP de Playwright et écrit la spécification Gherkin et le datapool. Le **rédacteur de scripts** écrit
le schéma, le Page Object et la spec, puis exécute. Le **réparateur** diagnostique les échecs sans
jamais masquer une anomalie de l'application. Chaque agent n'a accès qu'aux outils de son rôle ; chaque
relais est déclenché par un humain.

Mise en route : clé d'agent du site dans `.env` (`PQA_KEY`), puis **Start** sur le serveur de
`.vscode/mcp.json`, puis `/nouveau-scenario` dans Copilot Chat. Voir [docs/agents-ia.md](docs/agents-ia.md).

## Documentation

| Document                                                                           | Contenu                                                                                                   |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| [docs/architecture.md](docs/architecture.md)                                       | séparation des responsabilités, cycle de vie d'un cas, fixtures, parallélisme                             |
| [docs/datapool.md](docs/datapool.md)                                               | format, jetons, orientation des cas, règles de rédaction                                                  |
| [docs/agents-ia.md](docs/agents-ia.md)                                             | serveur MCP, agents, prompts, garde-fous                                                                  |
| [docs/rapports-allure.md](docs/rapports-allure.md)                                 | étapes et captures, réglages, seuil de qualité, sentinelle                                                |
| [docs/ci-cd.md](docs/ci-cd.md)                                                     | les quatre pipelines, shards, secrets, publication                                                        |
| [docs/recommandations.md](docs/recommandations.md)                                 | sécurité, scalabilité, maintenabilité, feuille de route                                                   |
| [docs/prompts/PECT-projet.md](docs/prompts/PECT-projet.md)                         | le prompt PECT ayant servi à construire le dépôt                                                          |
| [docs/tracabilite.md](docs/tracabilite.md)                                         | matrice exigences → fichiers → preuves, limites de la preuve                                              |
| [AGENTS.md](AGENTS.md)                                                             | règles de contribution pour les agents IA                                                                 |
| [projects/assurance-collective/README.md](projects/assurance-collective/README.md) | second projet : portail d'assurance collective, couverture, règles propres à un portail réel, agents      |
| [docs/manuel/manuel-technique.pdf](docs/manuel/manuel-technique.pdf)               | manuel technique PDF : harnais, projet, écrire un test, CI, mise à jour des versions (`npm run docs:pdf`) |

## Conditions d'usage du site testé

PracticeQAAutomation est un site d'entraînement public. Les agents IA qui y accèdent doivent envoyer
une clé `x-pqa-key` (offre gratuite : 500 chargements de page par jour). La campagne est conçue pour être
sobre : aucune charge, aucun verrouillage de compte provoqué volontairement, et les règles métier sont
testées contre l'API locale plutôt que par l'interface.
