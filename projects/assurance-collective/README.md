# @qa/assurance-collective — Espace Client d'assurance collective

Projet de test du portail des membres d'un régime d'assurance collective : connexion sur la page
« Espace Client » de <https://clients.ia.ca>, puis espace membre sur <https://iac.secureweb.inalco.com/HCMWPN10/memberspace/>.
Il est bâti sur le harnais `@qa/core`, comme PracticeQA, et n'en modifie rien. **Web uniquement.**

> **État.** Dix scénarios, 86 cas, tous spécifiés en Gherkin. Deux scénarios sont automatisés (connexion et
> navigation privée, 10 cas) ; les huit autres attendent l'exploration du portail connecté. **Aucun test n'a
> encore été exécuté** : seule la collecte (`--list`) a été vérifiée, avec le lint, les types et la traçabilité.

## Comment le portail se présente au test

Le membre n'ouvre jamais la page de connexion : il ouvre son espace membre, qui le renvoie vers iA s'il n'a
pas de session, puis le ramène où il voulait aller. Tout le projet suit ce chemin, relevé dans l'adresse
d'une vraie redirection.

```mermaid
sequenceDiagram
    autonumber
    actor M as Membre (test)
    participant P as Espace membre<br/>iac.secureweb.inalco.com
    participant I as Espace Client<br/>clients.ia.ca
    M->>P: ouvre /HCMWPN10/memberspace/…
    P-->>M: pas de session : redirection vers I
    Note right of M: /account/login?fromURI=… (TC-AC-CNX-004)
    M->>I: Nom d'utilisateur + Mot de passe, « Me connecter »
    I-->>M: assertion SAML
    M->>P: retour à la page demandée (TC-AC-CNX-005)
```

## Couverture

| Scénario                  | Cas | Statut         | Contre la production                                            |
| ------------------------- | --: | -------------- | --------------------------------------------------------------- |
| `SC-AC-CONNEXION`         |   5 | **automatisé** | oui ; un seul cas utilise le compte (TC-AC-CNX-005)             |
| `SC-AC-PRIVATE`           |   5 | **automatisé** | aucun accès au portail : page synthétique servie par Playwright |
| `SC-AC-CONNEXION-REFUSEE` |  15 | à automatiser  | en partie ; verrouillage et récupération en recette             |
| `SC-AC-SESSION`           |   9 | à automatiser  | oui, sauf expiration et redirection ouverte                     |
| `SC-AC-CONTRATS`          |   7 | à automatiser  | oui, sauf le contrôle d'autorisation entre membres              |
| `SC-AC-DOCUMENTS`         |   7 | à automatiser  | oui (lecture et téléchargement)                                 |
| `SC-AC-GARANTIES`         |   7 | à automatiser  | oui (lecture)                                                   |
| `SC-AC-RECLAMATIONS`      |  12 | à automatiser  | consultation seulement ; toute soumission en recette            |
| `SC-AC-PROFIL`            |   8 | à automatiser  | consultation seulement ; toute modification en recette          |
| `SC-AC-TRANSVERSE`        |  11 | à automatiser  | oui, surtout sur la page de connexion, sans compte              |

Un cas « à automatiser » n'est pas un cas oublié. Il est chargé par `tests/web/a-automatiser.spec.ts` et
apparaît **ignoré** dans le rapport, avec ce qu'il reste à relever : la couverture visée se lit dès la
première campagne. Le schéma `PendingCase` interdit de l'activer tant qu'aucun script ne l'exécute.

Les spécifications vivent dans `scenarios/web/*.scenario.md`, les données dans `datapool/web/*.datapool.json` ;
`npm run check:traceability` vérifie que chaque cas est cité dans sa spécification.

## Règles propres à ce projet

Le portail est réel, le compte aussi. Cinq règles en découlent ; elles sont inscrites dans le code, pas
seulement ici.

1. **Aucun identifiant dans le dépôt.** `AC_USERNAME`, `AC_PASSWORD` et `AC_CONTRACT_ID` viennent du `.env`
   (jamais versionné) ou du coffre de la CI. Un datapool nomme un compte (`"account": "titulaire"`), jamais ses
   identifiants. Compte absent : les cas concernés sont ignorés avec la raison (fixture `credentialsOf`).
2. **Rien d'irréversible en production.** Écritures, échecs de connexion répétés et contrôles d'autorisation
   portent l'étiquette `@recette-uniquement` ; la fixture automatique `environmentGuard` les ignore tant que
   `AC_ENVIRONMENT` ne vaut pas `recette`, même si quelqu'un les active.
3. **Un seul worker, aucune relance** par défaut (`AC_WORKERS=1`, `AC_RETRIES=0`) : un seul compte, donc jamais deux
   sessions simultanées, et un échec ne se rejoue pas tout seul sur un compte réel.
4. **Données personnelles hors des preuves.** Traces et vidéos désactivées par défaut (une trace Playwright
   enregistre les valeurs saisies) ; le nom d'utilisateur n'apparaît dans aucun titre d'étape ; le pipeline
   Azure ne capture qu'à l'étape qui échoue. Les captures d'étapes locales montrent l'espace membre : le
   rapport ne se partage qu'au sein de l'équipe.
5. **Un compte de test, pas un compte personnel.** Pour automatiser l'espace membre et, surtout, pour
   l'explorer avec un agent IA (qui transmet les pages au modèle), il faut un compte de test fourni par iA,
   idéalement sur un environnement de recette, et une autorisation écrite pour les cas de sécurité.

## Configuration

Les variables se placent dans le `.env` **de la racine** (le même fichier que PracticeQA : le préfixe `AC_`
évite toute collision). `BROWSERS`, `PRIVATE_BROWSING` et `HEADLESS` sont partagés ; parallélisme, relances,
vidéo et traces ne le sont pas, car ils engagent le compte et les données du membre. Elles sont déclarées et validées dans `src/config/env.ts` ; `.env.example` les
documente.

| Variable                     | Défaut                                                   | Rôle                                                     |
| ---------------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| `AC_LOGIN_URL`               | `https://clients.ia.ca`                                  | fournisseur d'identité (page de connexion)               |
| `AC_PORTAL_URL`              | `https://iac.secureweb.inalco.com/HCMWPN10/memberspace/` | espace membre, point d'entrée de chaque test             |
| `AC_ENVIRONMENT`             | `production`                                             | `recette` autorise les cas `@recette-uniquement`         |
| `AC_USERNAME`, `AC_PASSWORD` | —                                                        | compte « titulaire » ; absents : cas connectés ignorés   |
| `AC_CONTRACT_ID`             | —                                                        | contrat consulté par les parcours de l'espace membre     |
| `BROWSERS`                   | `edge`                                                   | Edge → Chromium → Firefox → Safari, en navigation privée |
| `AC_WORKERS`, `AC_RETRIES`   | `1`, `0`                                                 | voir règle 3                                             |
| `AC_VIDEO`, `AC_TRACE`       | `off`, `off`                                             | voir règle 4 ; diagnostic seulement                      |

La locale est `fr-CA` et le fuseau `America/Toronto` : montants (`1 234,56 $`) et dates s'affichent comme
pour un membre au Québec.

## Commandes

Depuis la racine du dépôt :

| Besoin                         | Commande                                                        |
| ------------------------------ | --------------------------------------------------------------- |
| Navigateurs de la campagne     | `npm run browsers:install -w @qa/assurance-collective`          |
| Voir les tests sans les lancer | `npm run test:list -w @qa/assurance-collective`                 |
| Navigation privée seule        | `npm run test:private -w @qa/assurance-collective`              |
| Fumée (connexion)              | `npm run test:smoke -w @qa/assurance-collective`                |
| Toute la campagne              | `npm test -w @qa/assurance-collective`                          |
| Un cas                         | `npm test -w @qa/assurance-collective -- --grep TC-AC-CNX-004`  |
| Rapport Allure                 | `npm run report -w @qa/assurance-collective` puis `report:open` |

Ordre conseillé pour un premier passage : `test:private` (aucun accès au portail), puis
`--grep TC-AC-CNX-00[1-4]` (page de connexion, sans compte), puis `TC-AC-CNX-005` une fois le compte
configuré. Chaque étape valide une hypothèse avant de passer à la suivante.

## Automatiser la suite avec les agents

Les agents de `.github/agents/` travaillent sur le projet désigné par `.vscode/mcp.json`. Pour les faire
travailler ici, une seule ligne change dans ce fichier (à remettre ensuite pour PracticeQA) :

```diff
- "args": ["playwright", "run-test-mcp-server", "--config", "projects/practiceqa/playwright.config.ts"],
+ "args": ["playwright", "run-test-mcp-server", "--config", "projects/assurance-collective/playwright.config.ts"],
```

Deux graines sont prêtes : `tests/agents/seed.spec.ts` s'arrête sur la page de connexion ;
`tests/agents/seed-connecte.spec.ts` se connecte avec `AC_USERNAME` / `AC_PASSWORD` et remet à l'agent un
navigateur déjà dans l'espace membre. L'agent ne voit ni ne tape jamais le mot de passe, mais il lit les pages
connectées : compte de test exclusivement (règle 5).

Pour chaque scénario « à automatiser », dans cet ordre :

1. `/nouveau-scenario` : l'agent qa-scenario-writer explore la rubrique et remplit les valeurs « À relever »
   de la spécification ; il retire un cas dont la rubrique n'existe pas.
2. `/automatiser-scenario` : qa-script-writer écrit le schéma typé, enrichit `EspaceMembrePage`, crée
   `tests/web/<scénario>.spec.ts` et retire le datapool de la liste de `a-automatiser.spec.ts`.
3. `/analyser-echecs` si besoin ; puis revue humaine de la PR.

Les premiers candidats ne demandent aucun compte : `SC-AC-TRANSVERSE` (TC-AC-TRV-005, 007, 008, 009) et les
validations de `SC-AC-CONNEXION-REFUSEE` (TC-AC-REF-003 à 005, 010, 013, 014).

## Azure DevOps

`azure-pipelines.yml` (dans ce dossier) se branche depuis le navigateur : _Pipelines › New pipeline ›
Existing Azure Pipelines YAML file_. Il ne se déclenche **que manuellement** (`trigger: none`, `pr: none`) et
propose trois paramètres : navigateurs, environnement, filtre. Les secrets passent par un groupe de variables
`assurance-collective` (procédure en tête du fichier). Les pipelines GitHub, GitLab et Jenkins du dépôt ne
lancent pas ce projet : ils en vérifient seulement le lint, les types et la traçabilité (`npm run ci:verify`).

## Points ouverts

| Sujet                                   | Pourquoi c'est ouvert                                                            | Qui tranche                |
| --------------------------------------- | -------------------------------------------------------------------------------- | -------------------------- |
| Libellés exacts de la page de connexion | relevés sur une capture d'écran, pas dans le code de la page                     | premier passage ou agent   |
| Vérification en deux étapes             | invisible sur la capture ; bloquerait TC-AC-CNX-005 et tout le parcours connecté | iA (compte de test adapté) |
| Signal « page interactive »             | inconnu : `PortailPage` attend l'événement `load`                                | premier échec de clic      |
| Environnement de recette                | requis pour 20 cas (`@recette-uniquement`)                                       | iA                         |
| Conditions d'utilisation du portail     | l'automatisation d'un portail client relève des conditions d'iA                  | iA, avant toute campagne   |
