---
applyTo: 'projects/**/src/pages/**/*.ts'
---

# Page Objects

- `extends BasePage` (ou `BaseComponent` pour un fragment réutilisable) ; `protected readonly path = '/…'`.
- Locators déclarés comme propriétés `readonly`, via `this.testId('…')` en priorité (attributs `data-testid` du site).
- Méthodes = intentions métier, décorées `@step('Libellé avec {0} ou {0.champ}')`. Les champs sensibles sont masqués automatiquement.
- Interdits : `expect`, `waitForTimeout`, `force: true`, XPath positionnel, champs privés `#champ` (utiliser `private`).
- Surcharger `waitUntilReady()` avec un état observable qui signifie « page utilisable ».
