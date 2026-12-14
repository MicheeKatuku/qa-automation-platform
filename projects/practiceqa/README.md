# @qa/practiceqa — projet de test PracticeQAAutomation

Projet de test de <https://www.practiceqaautomation.com/> construit sur le harnais `@qa/core`.

## Cibles

| Cible             | Accès                                                                | Remarque                                                                                 |
| ----------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Site Web          | `BASE_URL` (défaut : le site public)                                 | pages Login Form, Practice Form, Web Tables, console API                                 |
| Practice REST API | serveur local par worker, démarré par la fixture `practiceApiServer` | `tools/practiceqa-api/`, empreinte vérifiée ; `PRACTICE_API_URL` pour un serveur partagé |

## Projets Playwright

| Projet                                                  | Specs                       | Commande                                      |
| ------------------------------------------------------- | --------------------------- | --------------------------------------------- |
| `web-edge`, `web-chromium`, `web-firefox`, `web-safari` | `tests/web`                 | `npm run test:web` (navigateurs : `BROWSERS`) |
| `api`                                                   | `tests/api`                 | `npm run test:api`                            |
| `hybrid`                                                | `tests/hybrid`              | `npm run test:hybrid` (Edge, sinon Chromium)  |
| `agents`                                                | `tests/agents/seed.spec.ts` | activé par `PW_AGENTS=1` (serveur MCP)        |

Tous les projets à navigateur tournent en **navigation privée** (contexte éphémère + drapeau natif :
Edge `--inprivate`, Chromium `--incognito`, Firefox `browser.privatebrowsing.autostart`, WebKit sans
drapeau). Le scénario `SC-WEB-PRIVATE` le vérifie sur chaque navigateur. **Safari** est piloté par
WebKit, son moteur : Playwright ne pilote pas Safari.app.

Autres scripts : `test:smoke`, `test:api:buggy` (API à anomalies injectées), `test:sentinel`
(vérifie que chaque anomalie est détectée par le cas prévu), `test:demo-failure`, `test:ui`, `test:list`,
`report`, `report:open`, `report:html`, `clean`, `browsers:install` (navigateurs de `BROWSERS`).

## Configuration

Toutes les variables sont déclarées et validées dans `src/config/env.ts` ; `.env.example` (racine) les
documente. Les principales :

| Variable                                | Défaut                                 | Rôle                                                                 |
| --------------------------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| `BASE_URL`                              | `https://www.practiceqaautomation.com` | site sous test                                                       |
| `PQA_KEY`                               | —                                      | clé d'agent IA du site, envoyée uniquement à son origine             |
| `PQA_DATABASE_PATH`                     | base de référence en mémoire           | base SQLite des contrôles UI / base de données, en lecture seule     |
| `BROWSERS`                              | `edge`                                 | projets Web générés, dans l'ordre Edge → Chromium → Firefox → Safari |
| `PRIVATE_BROWSING`                      | `true`                                 | drapeaux natifs de navigation privée (diagnostic : `false`)          |
| `WORKERS`, `RETRIES`                    | 50 % des cœurs et 1 en CI              | parallélisme, relances                                               |
| `PRACTICE_API_URL`, `PRACTICE_API_MODE` | serveur local, `clean`                 | API partagée ; `buggy` pour les anomalies                            |
| `STEP_SCREENSHOTS`                      | `all`                                  | `all`, `failure` ou `off`                                            |
| `VIDEO`, `TRACE`                        | conservées en cas d'échec              | preuves Playwright                                                   |
| `KEEP_ALLURE_RESULTS`                   | `false`                                | cumuler plusieurs commandes dans un rapport                          |
| `CHROMIUM_EXECUTABLE_PATH`              | —                                      | Chromium déjà installé (poste verrouillé) ; sans effet sur Edge      |

## Ajouter un test

Voir [docs/datapool.md](../../docs/datapool.md). En bref : spécification dans `scenarios/`, cas dans
`datapool/`, schéma dans `src/datapool/schemas.ts`, comportement dans `src/pages` ou `src/api`,
étapes dans `tests/`.

## Écarts observés sur l'application

| Où            | Observation                                                                                      | Statut                                              |
| ------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------- |
| Practice Form | un e-mail mal formé est signalé invalide par le navigateur, mais la soumission n'est pas bloquée | à qualifier avec le métier (TC-FORM-003)            |
| Login Form    | verrouillage au troisième échec                                                                  | volontairement non automatisé contre le site public |
