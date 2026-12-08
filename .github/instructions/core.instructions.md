---
applyTo: 'packages/core/**'
---

# Harnais @qa/core

- Le harnais ne connaît aucune application : aucune URL, aucun sélecteur, aucune donnée métier ici.
- API publique = `src/index.ts` uniquement. Toute évolution doit rester rétrocompatible pour les projets existants
  (ou faire l'objet d'une version majeure).
- Compilé par `tsc -b` en CommonJS + déclarations ; `@playwright/test` et `allure-js-commons` sont des peerDependencies.
- Tout ce qui part vers un rapport passe par le masquage (`maskDeep`, `maskHeaders`).
