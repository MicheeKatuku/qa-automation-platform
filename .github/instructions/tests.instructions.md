---
applyTo: 'projects/**/tests/**/*.ts'
---

# Specs

- Imports : `test`, `expect` depuis `src/fixtures` ; `loadDatapool` et le schéma depuis `src/datapool` ;
  `describeScenario`, `forEachCase`, `caseTitle`, `caseDetails` depuis `@qa/core`.
- Structure : `describeScenario(pool, () => { forEachCase(pool, (tc) => { test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ … }) => { … }) }, filtre) })`.
- Chaque étape métier passe par `steps.given/when/then/and/but('…', () => …)` : capture d'écran automatique,
  capture pleine page à l'étape qui échoue.
- Aucun branchement dans un test : un groupe `forEachCase` par variante, avec un filtre (garde de type si besoin).
- Valeurs attendues lues dans `tc.expected`. Étape purement API dans un test Web : `{ screenshot: false }`.
