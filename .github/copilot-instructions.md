# Instructions GitHub Copilot

Projet Playwright + TypeScript en monorepo npm : harnais `@qa/core` (packages/core) séparé du projet de test
`@qa/practiceqa` (projects/practiceqa). Langue des tests, des étapes et de la documentation : **français** ;
identifiants de code : anglais.

Lis `AGENTS.md` pour la carte du dépôt, les commandes et les règles. Les règles par type de fichier sont dans
`.github/instructions/` (datapools, Page Objects, specs, harnais).

Pour créer de nouveaux tests, utilise les agents `qa-scenario-writer` puis `qa-script-writer`
(ou les prompts `/nouveau-scenario` et `/automatiser-scenario`). Pour un échec : `qa-test-healer` (`/analyser-echecs`).

Toujours terminer une modification de code par `npm run lint` et `npm run typecheck`.
