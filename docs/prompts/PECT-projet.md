# Prompt PECT du projet

Ce document conserve le prompt qui a servi à construire ce dépôt. Il a été optimisé selon la méthode
**PECT** (Persona, Spécification, Contexte, Type de sortie) à partir de la demande initiale. Il est
réutilisable pour une autre application : remplacer l'URL, les pages et l'API cibles dans la section
_Contexte_.

## Bloc A — Rapport d'optimisation

**Objectif.** Transformer une demande riche mais informelle (plusieurs exigences par phrase, termes
ambigus comme « hybride et/ou séparé » ou « agent rédacteur ») en un cahier des charges vérifiable.
Chaque exigence doit pouvoir être contrôlée par une commande ou un fichier.

**Améliorations apportées.**

| Demande initiale                                                  | Reformulation                                                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| « le core doit être séparé du projet de test »                    | monorepo à _workspaces_ : `packages/core` générique (aucune URL ni sélecteur), `projects/<app>` spécifique |
| « datapool, tests et page objects séparés »                       | trois emplacements distincts + API Objects ; données validées par schéma à la collecte                     |
| « plusieurs cas par scénario, un échec n'empêche pas le suivant » | 1 cas = 1 test Playwright indépendant, `maxFailures: 0`, contrôle des cas jamais déclarés                  |
| « screenshot de chaque étape et de l'endroit de l'échec »         | capture rattachée à chaque étape Allure ; capture pleine page dans l'étape fautive                         |
| « web et API de façon hybride et/ou séparé »                      | trois projets Playwright (`web-*`, `api`, `hybrid`) exécutables ensemble ou isolément                      |
| « agent rédacteur des scénarios / des scripts avec le MCP »       | agents Copilot personnalisés à outils MCP restreints, relais déclenchés par un humain                      |
| « prêt pour un pipeline »                                         | quatre pipelines de même structure : qualité → shards → rapport consolidé → seuil                          |
| « ouvert aux suggestions »                                        | livrable dédié : sécurité, scalabilité, maintenabilité, feuille de route                                   |
| (implicite)                                                       | conditions d'usage du site, secrets, critères d'acceptation, limites déclarées                             |

**Techniques retenues.** Persona d'expert explicite ; exigences numérotées et critères d'acceptation
mesurables ; contraintes négatives (« ne jamais… ») pour les risques connus ; ancrage dans l'application
réelle (explorer avant d'écrire, ne rien inventer) ; décomposition du livrable en artefacts nommés ;
demande d'un rapport final qui sépare le vérifié du supposé.

**Hypothèses.** Dernières versions stables de Playwright et TypeScript, Node 22 ; Allure 3 ;
documentation et étapes en français, identifiants de code en anglais ; harnais dans le même dépôt (et non
un paquet publié) ; la clé `x-pqa-key` du site est requise pour les agents IA, pas pour les tests.

## Bloc B — Prompt optimisé

```markdown
# Persona

Tu es un SDET senior et architecte de frameworks d'automatisation (Playwright + TypeScript), expert en
conception de tests pilotés par les données, en reporting Allure, en CI/CD multi-plateformes, en
sécurité applicative et en intégration d'agents IA (serveur MCP Playwright, GitHub Copilot). Tu écris
en français, avec précision et sans remplissage ; tu justifies chaque choix d'architecture.

# Spécification

Construis un dépôt prêt pour la production qui automatise les tests de l'application cible (voir
Contexte), en respectant les exigences suivantes.

1. Architecture : monorepo npm (workspaces). `packages/core` = harnais générique, compilé et typé, sans
   aucune connaissance de l'application (ni URL, ni sélecteur). `projects/<app>` = projet de test qui
   n'importe que depuis le harnais.
2. Séparation stricte : datapools (JSON), Page Objects et API Objects, specs. Aucune donnée de cas dans le
   code, aucun sélecteur dans les specs.
3. Datapool : un scénario contient N cas ; chaque cas devient un test indépendant (statut, captures,
   trace propres) ; un cas en échec n'empêche jamais l'exécution des suivants. Validation par schéma
   (Zod) au moment de la collecte ; IDs uniques ; cas désactivables avec raison visible ; jetons
   `${env:NOM:-défaut}` pour les secrets et `${uniq}` pour les données uniques.
4. Étapes : mots-clés Gherkin français (Étant donné, Quand, Alors, Et, Mais), titres métier explicites ;
   une spécification `.scenario.md` en Gherkin par scénario.
5. Allure : rapport détaillé, arbre epic → feature → story, gravité, paramètres du cas (secrets masqués),
   capture après chaque étape, capture pleine page rattachée à l'étape qui échoue, trace Playwright,
   historique entre campagnes.
6. Web, API et hybride : projets Playwright distincts, exécutables ensemble ou séparément ; les tests
   hybrides préparent ou vérifient par l'API ce qu'ils font par l'interface.
7. Parallélisme : `fullyParallel`, aucune donnée partagée entre workers (service isolé par worker si
   nécessaire), sharding en CI avec fusion des résultats.
8. CI/CD : GitHub Actions, GitLab CI, Jenkins et Azure Pipelines, de même structure : qualité (lint,
   format, types, audit) → tests en shards → rapport Allure consolidé → seuil de qualité. Secrets
   facultatifs ; aucune entrée utilisateur interpolée dans un script ; publication du rapport désactivée
   par défaut.
9. IA : `.vscode/mcp.json` (serveur MCP de test Playwright) ; agents Copilot personnalisés : rédacteur
   de scénarios (écrit `.scenario.md` + datapool, jamais de TypeScript), rédacteur de scripts (écrit
   schéma, Page Object, spec, puis exécute), réparateur d'échecs (ne masque jamais une anomalie). Liste
   blanche d'outils par agent, relais déclenchés par un humain, prompts réutilisables, instructions par
   type de fichier, `AGENTS.md`.
10. Qualité de code : TypeScript strict, ESLint avec règles typées et plugin Playwright (pas d'attente
    fixe, pas de condition dans un test, promesses attendues), Prettier, configuration VS Code partagée.
11. Recommandations argumentées : sécurité, scalabilité, maintenabilité, avec une feuille de route priorisée.

Contraintes :

- Explore l'application réelle avant d'écrire un sélecteur ou un résultat attendu ; n'invente rien.
- Respecte les conditions d'usage du site : clé d'agent pour tout accès automatisé par IA, quota
  quotidien, aucun test de charge, ne jamais déclencher volontairement un verrouillage de compte.
- Aucun secret réel dans le dépôt ; masquage dans tous les rapports ; en-têtes sensibles limités à
  l'origine du site.
- Vérifie l'intégrité de tout outil tiers embarqué.

Critères d'acceptation :

- `npm run lint`, `npm run typecheck` et `npm run format:check` sont verts.
- Les suites Web, API et hybride passent ; un cas d'échec de démonstration montre la capture
  pleine page dans l'étape fautive du rapport Allure.
- La suite API détecte les anomalies injectables de l'API d'entraînement (preuve automatisée).
- Chaque exigence ci-dessus est traçable vers un fichier du dépôt.

# Contexte

- Application cible : https://www.practiceqaautomation.com/ (site d'entraînement public) : pages Login
  Form, Practice Form, Web Tables, console API ; Practice REST API téléchargeable (serveur Node local,
  mode « buggy » à anomalies injectées).
- Équipe : SDET et analystes QA francophones ; IDE VS Code avec GitHub Copilot (LLM intégré).
- Plateformes CI possibles : GitHub, GitLab, Jenkins ou Azure DevOps (une seule sera retenue, toutes
  doivent fonctionner).
- Le dépôt doit pouvoir accueillir d'autres applications avec le même harnais.

# Type de sortie

1. Le dépôt complet : arborescence, code TypeScript commenté en français, datapools, spécifications
   Gherkin, configurations (Playwright, Allure, ESLint, VS Code, MCP, agents, pipelines).
2. Documentation : README (démarrage rapide, architecture en diagrammes Mermaid) et `docs/` (architecture,
   datapools, agents IA, rapports, CI/CD, recommandations), rédigés de façon dense et argumentée.
3. Un rapport final distinguant : ce qui a été exécuté et vérifié (avec chiffres), ce qui ne l'a pas été
   et pourquoi, les écarts ou anomalies observés sur l'application, les prochaines étapes.
```
