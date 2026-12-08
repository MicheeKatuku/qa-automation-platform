---
applyTo: 'projects/**/datapool/**/*.json'
---

# Datapools

- Un fichier = un scénario (`scenario`) + ses cas (`cases`). Chaque cas devient un test indépendant.
- Identifiants : `SC-<COUCHE>-<SUJET>` et `TC-<SUJET>-NNN`, uniques dans tout le dépôt (vérifié au chargement).
- `data` = entrées du cas ; `expected` = résultat attendu. Aucune logique, aucune valeur calculée.
- Secrets : `${env:NOM:-valeur publique}`. Valeurs uniques : `${uniq}` (6 chiffres) ou `${uniq:N}`.
- Le schéma Zod correspondant est dans `src/datapool/schemas.ts` ; un champ inconnu est refusé (`.strict()`).
- Cas désactivé : `"enabled": false` + `"skipReason"`. Anomalie connue : `"issue": "<URL du ticket>"`.
