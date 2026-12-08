# Recommandations : sécurité, scalabilité, maintenabilité

Ce document distingue ce qui est **déjà en place** dans le dépôt de ce qui est **recommandé** pour la
suite. Chaque recommandation est motivée : une règle sans raison est la première à être contournée.

## 1. Sécurité (réduction des vulnérabilités)

### 1.1 Le modèle de menace d'un framework de test

Un dépôt de tests est rarement perçu comme une cible, et c'est précisément ce qui en fait une. Il
concentre des identifiants d'environnements, il s'exécute en CI avec des droits, il installe de
nombreuses dépendances, et il pilote désormais des agents IA qui lisent du contenu non maîtrisé.

```mermaid
flowchart TB
  subgraph Entrées["Ce qui entre"]
    D["dépendances npm"]
    W["contenu des pages / réponses d'API"]
    I["entrées de pipeline (filtres manuels)"]
    O["outil tiers embarqué (serveur d'API)"]
  end
  subgraph Actifs["Ce qu'il faut protéger"]
    S["secrets : clé d'agent, mots de passe"]
    C["runner CI et ses jetons"]
    R["rapports (captures, réponses)"]
  end
  D -- "paquet compromis" --> C
  W -- "injection de prompt" --> A["agent IA"] --> S
  I -- "injection de commande" --> C
  O -- "fichier altéré" --> C
  S -- "fuite dans un rapport ou un en-tête" --> R
```

### 1.2 Mesures en place

| Risque                                      | Mesure                                                                                                                                      | Où                                   |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Secret en clair dans le code                | variables d'environnement validées, `.env` ignoré par Git, `.env.example` sans valeur réelle                                                | `src/config/env.ts`, `.gitignore`    |
| Secret dans un rapport                      | masquage récursif des clés sensibles (paramètres, JSON, en-têtes, titres d'étapes)                                                          | `@qa/core/security/masking`          |
| Clé d'agent envoyée à des tiers             | en-tête ajouté **par origine** (`scopeHeadersToOrigin`), et non par `extraHTTPHeaders` qui l'enverrait à toute origine (CDN, statistiques…) | fixture `context`                    |
| Outil tiers altéré                          | serveur d'API versionné dans le dépôt, empreinte SHA-256 vérifiée avant chaque démarrage                                                    | `src/support/practice-api-server.ts` |
| Dépendance vulnérable                       | `npm ci` sur lockfile, versions exactes (`save-exact`), `npm audit --audit-level=high` en CI, Dependabot hebdomadaire                       | `.npmrc`, pipelines                  |
| Vulnérabilités transitives de la CLI Allure | `glob` 13.x (dépendance d'Allure) forcé en 14.0.8 corrigé via `overrides` : **0 vulnérabilité** à l'audit                                   | `package.json`                       |
| Injection de commande en CI                 | entrées manuelles passées par variable d'environnement, jamais interpolées                                                                  | `e2e.yml` et suivants                |
| Droits CI excessifs                         | `permissions: contents: read` par défaut, droits Pages limités au job de publication                                                        | `e2e.yml`                            |
| Rapport publié par erreur                   | publication Pages désactivée par défaut                                                                                                     | `PUBLISH_REPORT_TO_PAGES`            |
| Injection de prompt                         | consigne explicite dans chaque agent, liste blanche d'outils MCP, relais déclenchés par un humain                                           | `.github/agents/`                    |
| Exposition réseau du MCP                    | serveur MCP en `stdio`, local à VS Code, sans port ouvert                                                                                   | `.vscode/mcp.json`                   |

### 1.3 Recommandations

1. **Épingler les actions GitHub par SHA de commit** (`actions/checkout@<sha> # v5`) plutôt que par
   étiquette. Une étiquette peut être déplacée par un attaquant qui compromet le dépôt de l'action.
   Dependabot sait mettre à jour les SHA épinglés.
2. **Activer la détection de secrets** : _push protection_ de GitHub, ou `gitleaks` en hook de
   pré-commit et en CI. Le masquage protège les rapports, pas l'historique Git.
3. **Faire tourner les secrets d'environnement** et préférer des comptes de test dédiés, sans droits sur
   la production. Un mot de passe de test est un vrai mot de passe dès qu'il ouvre un vrai environnement.
4. **Ne jamais exposer de secret aux PR venant de forks** (comportement par défaut de GitHub : le garder).
   Une PR externe exécute du code arbitraire dans le runner.
5. **Étendre la couverture sécurité de l'API** : l'expiration des jetons (anomalie B7, non couverte),
   la limitation de débit sur la connexion (environnement dédié uniquement), les en-têtes de sécurité
   (`Content-Security-Policy`, `Strict-Transport-Security`) via un scénario `@security`.
6. **Durcir la revue du code généré par IA** : modèle de PR avec une case « code proposé par un agent,
   relu ligne à ligne », et `CODEOWNERS` sur `packages/core` et `.github/`.

## 2. Scalabilité

### 2.1 En place

- **Parallélisme par conception** : un cas = un test, `fullyParallel`, contexte de navigateur neuf par
  test, serveur d'API par worker réinitialisé avant chaque test, données uniques (`${uniq}`).
- **Deux niveaux de répartition** : workers sur une machine, shards sur plusieurs machines, fusion des
  résultats en un rapport unique.
- **Pyramide respectée** : 38 tests API en 1 à 2 secondes, 16 tests Web, 4 tests hybrides. Les règles
  métier sont couvertes au niveau API ; le Web vérifie les parcours.

### 2.2 Recommandations

1. **Dimensionner les shards par la durée, pas par le nombre de tests.** Viser 5 à 8 minutes par shard
   et ajuster `shard: [1..N]` quand la campagne grossit. Au-delà, le coût de démarrage d'un shard
   (installation, compilation) domine.
2. **Sélectionner selon l'événement.** PR : `--only-changed=origin/main` (tests touchés par le diff) et
   `@smoke`. Nuit : tout, trois navigateurs. Relance : `allure agent select` → plan des seuls échecs.
3. **Alléger les rapports des grandes campagnes.** Une capture par étape coûte environ 18 Mo pour
   60 tests. Pour la nuit multi-navigateurs : `STEP_SCREENSHOTS=failure`. Garder `all` pour la recette
   et les PR.
4. **Ne pas monter en charge contre un site public.** Le parallélisme Web est borné par le quota et la
   courtoisie, pas par la machine. Pour plus de volume : un environnement de recette dédié
   (`BASE_URL`), ou un service virtualisé (le serveur d'API embarqué en est un exemple).
5. **Publier `@qa/core` dans un registre privé** dès qu'un second dépôt l'utilise, avec un versionnage
   sémantique et un journal des changements. Dans un même dépôt, les _workspaces_ suffisent.
6. **Historique long hors CI** : `historyLimit: 20` en cache CI suffit pour les tendances récentes ; pour
   des tendances trimestrielles, stocker `history.jsonl` dans un stockage objet ou Allure TestOps.

## 3. Maintenabilité

### 3.1 En place

| Principe                               | Mécanisme qui le fait respecter                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------------ |
| Données hors du code                   | datapools JSON validés par Zod à la collecte                                         |
| Aucune perte silencieuse de couverture | contrôle des cas jamais déclarés (« orphelins ») ou déclarés deux fois               |
| Contrats explicites                    | schémas Zod stricts des réponses API : un champ ajouté par l'API est vu              |
| Tests lisibles                         | étapes Gherkin françaises ; lint : pas de condition dans un test, pas d'attente fixe |
| Erreurs de code asynchrone             | `no-floating-promises`, `await-thenable`, `no-misused-promises`                      |
| Harnais indépendant de l'application   | paquet séparé, aucune URL ni sélecteur ; règle écrite pour les agents                |
| Traçabilité                            | ID `TC-…` dans le titre, lien vers la spécification `.scenario.md`, ticket `issue`   |
| Capacité de détection                  | sentinelle en CI (mode `buggy`)                                                      |

### 3.2 Recommandations

1. **Politique d'instabilité écrite.** Un test instable (_flaky_) signalé par Allure passe en
   quarantaine (`enabled: false`, `skipReason`, `issue`) **avec un ticket et une date**, jamais par un
   `retries` augmenté. `retries: 1` en CI sert à mesurer l'instabilité, pas à la cacher.
2. **Revue de couverture trimestrielle** à partir de l'arbre _epic → feature → story_ d'Allure : les
   _stories_ sans cas `critical` sont des angles morts.
3. **Décisions d'architecture tracées** (ADR, `docs/adr/0001-…md`) : pourquoi Allure 3, pourquoi un
   serveur d'API par worker… Les raisons se perdent plus vite que le code.
4. **Mise à jour Playwright en un seul geste** : PR Dependabot du groupe `playwright` + version de
   l'image Docker dans les quatre pipelines + exécution complète. TypeScript reste bloqué sous 6.1 tant
   que `typescript-eslint` ne l'accepte pas (règle `ignore` dans Dependabot).
5. **Garder les spécifications vivantes** : une PR qui modifie un datapool modifie aussi le
   `.scenario.md` correspondant. Un contrôle CI simple (même ID présent des deux côtés) peut l'imposer.
6. **Mesurer avant d'optimiser** : la durée par test est dans Allure ; les 10 tests les plus lents sont
   les premiers candidats à une préparation par l'API plutôt que par l'interface.

## 4. Feuille de route proposée

| Priorité | Action                                                                               | Effort      | Bénéfice                      |
| -------- | ------------------------------------------------------------------------------------ | ----------- | ----------------------------- |
| 1        | Épingler les actions par SHA ; activer la _push protection_                          | 1 h         | chaîne d'approvisionnement CI |
| 1        | `CODEOWNERS` sur `packages/core` et `.github/` ; modèle de PR « code généré »        | 1 h         | revue du code IA              |
| 2        | Cas `TC-API-AUTH-009` (jeton expiré, B7) après ajout d'une durée de vie configurable | ½ j         | trou de couverture sécurité   |
| 2        | `--only-changed` + `@smoke` sur les PR, campagne complète la nuit                    | ½ j         | temps de retour développeur   |
| 3        | Contrôle CI datapool ↔ `.scenario.md`                                                | ½ j         | documentation vivante         |
| 3        | Environnement de recette dédié pour la montée en charge Web                          | selon infra | scalabilité réelle            |
