---
agent: qa-test-healer
description: Diagnostiquer les tests en échec et corriger ceux qui relèvent du code de test.
---

Analyse les échecs de `${input:perimetre:tests/web}`.

Pour chaque échec, rends : la cause (locator, synchronisation, donnée, application), la preuve (étape, capture, message),
la correction appliquée ou, s'il s'agit d'une anomalie de l'application, un rapport d'anomalie prêt à copier
(titre, étapes, attendu, obtenu, environnement).
