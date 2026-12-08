---
agent: qa-script-writer
description: Automatiser une spécification et son datapool (schéma, Page Object, fixture, spec), puis exécuter.
---

Automatise la spécification `${input:specification:projects/practiceqa/scenarios/web/login.scenario.md}`
et son datapool associé.

Livrables attendus, dans cet ordre : schéma Zod du cas, Page Object (ou API Object), fixture, spec.
Exécute la spec, puis `npm run lint` et `npm run typecheck`. Indique les fichiers créés ou modifiés.
