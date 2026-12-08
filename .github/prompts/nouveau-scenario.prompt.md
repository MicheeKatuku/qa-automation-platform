---
agent: qa-scenario-writer
description: Explorer une page ou un endpoint et rédiger sa spécification Gherkin + son datapool.
---

Rédige la spécification et le datapool de la fonctionnalité suivante :

- Page ou endpoint : ${input:cible:/elements/check-box}
- Couche : ${input:couche:web}
- Objectif métier / risques à couvrir : ${input:objectif:parcours nominal, variantes, erreurs de saisie}

Respecte le format des fichiers existants (`scenarios/web/login.scenario.md`, `datapool/web/login.datapool.json`).
Termine par un tableau récapitulatif des cas et la liste des points « À CONFIRMER ».
