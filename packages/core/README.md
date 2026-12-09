# @qa/core — harnais de test

Bibliothèque commune à tous les projets de test du dépôt. Elle ne connaît **aucune application** :
ni URL, ni sélecteur, ni donnée métier. Si une modification nomme l'application testée, elle appartient
au projet de test, pas ici.

Compilée en CommonJS avec déclarations de types (`npm run build`). `@playwright/test` et
`allure-js-commons` sont des _peer dependencies_ : une seule copie, celle du projet.

## Ce que fournit le harnais

| Module         | Exports                                                                                            | Rôle                                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `fixtures`     | `test`                                                                                             | fixtures `evidence`, `page` (liée aux preuves), `steps`, `api`, `testCase`, `caseMetadata` (auto), `openWindow`                                |
| `api/matchers` | `expect`                                                                                           | `expect` de Playwright + `toHaveStatus(code)` et `toMatchSchema(schemaZod)`                                                                    |
| `config`       | `defineEnv`, `getCoreEnv`, `loadDotenv`                                                            | configuration validée par Zod ; valeurs vides et macros `$(NOM)` traitées comme absentes                                                       |
| `data`         | `createDatapoolLoader`, `caseSchema`, `describeScenario`, `forEachCase`, `interpolate`, `findCase` | datapools : chargement, jetons, validation, unicité, un test par cas, contrôle des cas orphelins                                               |
| `reporting`    | `caseTitle`, `caseDetails`, `scenarioTitle`, `scenarioDetails`, `EvidenceCollector`                | titres, étiquettes Allure, captures et pièces jointes numérotées                                                                               |
| `steps`        | `StepRunner`, `step`                                                                               | étapes Gherkin (`given/when/then/and/but`) avec captures ; décorateur `@step` pour les Page Objects                                            |
| `api`          | `ApiClient`, `ApiClientFactory`                                                                    | client HTTP typé, corps bruts transmis tels quels, échanges joints au rapport (masqués)                                                        |
| `web`          | `BasePage`, `BaseComponent`, `scopeHeadersToOrigin`, `browserUse`, `parseBrowsers`, `PrivacyProbe` | base des Page Objects ; en-têtes limités à une origine ; catalogue Edge → Chromium → Firefox → Safari en navigation privée ; sonde d'isolement |
| `services`     | `LocalService`, `findFreePort`                                                                     | démarrage d'un service local (port libre, attente de santé, journal circulaire)                                                                |
| `security`     | `maskDeep`, `maskHeaders`, `isSensitiveKey`, `registerSensitiveKeys`, `MASK`                       | masquage des secrets dans tout ce qui part vers un rapport                                                                                     |
| —              | `z`                                                                                                | Zod réexporté : une seule version dans tout le dépôt                                                                                           |

## Exemple minimal

```ts
// projects/mon-app/src/fixtures/index.ts
import { test as coreTest } from '@qa/core';
import { AccueilPage } from '../pages/accueil.page';

export const test = coreTest.extend<{ accueil: AccueilPage }>({
  accueil: async ({ page }, use) => use(new AccueilPage(page)),
});
export { expect } from '@qa/core';
```

```ts
// projects/mon-app/tests/web/accueil.spec.ts
const pool = loadDatapool('web/accueil.datapool.json', AccueilCase);

describeScenario(pool, () => {
  forEachCase(pool, (tc) => {
    test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ accueil, steps }) => {
      await steps.given('l’utilisateur ouvre la page d’accueil', () => accueil.open());
      await steps.then(`le titre « ${tc.expected.titre} » s’affiche`, () =>
        expect(accueil.titre).toHaveText(tc.expected.titre),
      );
    });
  });
});
```

## Navigateurs et navigation privée

```ts
// playwright.config.ts d'un projet
import { browserUse, parseBrowsers } from '@qa/core';

const browsers = parseBrowsers(process.env.BROWSERS ?? 'edge'); // alias webkit → safari, ordre de priorité imposé
export default defineConfig({
  projects: browsers.map((name) => ({ name: `web-${name}`, use: browserUse(name) })), // privé par défaut
});
```

`browserUse(name)` renvoie le profil d'appareil, le canal (`msedge` pour Edge) et les drapeaux natifs de
navigation privée. `PrivacyProbe` et `isEphemeralContext()` permettent de vérifier, dans un test, qu'aucune
trace ne passe d'une fenêtre à l'autre ; la fixture `openWindow` ouvre ces fenêtres supplémentaires.

## Règles de contribution

- Toute évolution sert au moins deux usages plausibles ; sinon elle reste dans le projet.
- API publique uniquement via `src/index.ts` ; pas d'import profond depuis un projet.
- Pas de champs privés `#x` dans une classe décorée (décorateurs TypeScript 2023) : `private readonly`.
- Une modification du harnais est relue par l'équipe framework (`CODEOWNERS` recommandé).
