# SC-AC-PROFIL — Profil, dépôt direct et préférences du membre

> Datapool : [`datapool/web/profil.datapool.json`](../../datapool/web/profil.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, rubriques du profil (à relever)

## Contexte

Le profil concentre les données les plus sensibles du portail : adresse, coordonnées bancaires, bénéficiaires
d'une assurance vie. Le scénario vérifie deux choses de nature différente. D'abord que l'information est juste
et **minimale** : un numéro de compte bancaire n'a pas à s'afficher en entier pour être reconnu (TC-AC-PRO-004).
Ensuite que chaque modification est protégée à la mesure de son risque : changer de compte de dépôt direct,
c'est détourner les remboursements à venir, et cela mérite une confirmation de plus qu'un changement de courriel.

## Spécification

```gherkin
# language: fr
@profil
Fonctionnalité: Tenir mon dossier à jour
  En tant que membre
  Je veux consulter et corriger mes coordonnées, mon dépôt direct et mes bénéficiaires
  Afin que mes remboursements et mes avis arrivent au bon endroit

  @compte-reel
  Scénario: Les coordonnées du membre sont affichées (TC-AC-PRO-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre son profil
    Alors nom, adresse, courriel et téléphone du membre sont affichés

  @ecriture @recette-uniquement
  Scénario: Modifier l’adresse postale (TC-AC-PRO-002)
    Étant donné un compte de test est connecté, profil ouvert
    Quand il saisit une nouvelle adresse et l’enregistre
    Et il saisit ensuite un code postal mal formé (123 456)
    Alors la nouvelle adresse est enregistrée et affichée
    Et le code postal mal formé est refusé (format A1A 1A1)

  @negative @recette-uniquement
  Scénario: Un courriel mal formé est refusé (TC-AC-PRO-003)
    Étant donné un compte de test est connecté, profil ouvert
    Quand il saisit « membre@exemple » comme courriel et l’enregistre
    Alors le courriel est refusé avec un message explicite
    Et l’ancien courriel est conservé

  @securite @compte-reel
  Scénario: Le numéro de compte du dépôt direct est masqué (TC-AC-PRO-004)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre les informations de dépôt direct
    Alors institution et transit sont affichés, le numéro de compte est partiellement masqué
    Et le numéro complet n’apparaît pas non plus dans le code de la page

  @ecriture @securite @recette-uniquement
  Scénario: Modifier le dépôt direct exige une confirmation supplémentaire (TC-AC-PRO-005)
    Étant donné un compte de test est connecté
    Quand il remplace ses coordonnées bancaires par celles d’un compte de test
    Alors une confirmation supplémentaire est exigée (mot de passe ou code)
    Et un avis de modification est envoyé au membre

  @compte-reel
  Scénario: Les bénéficiaires désignés sont affichés (TC-AC-PRO-006)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ouvre la désignation de bénéficiaires
    Alors chaque bénéficiaire est listé avec sa part, le total faisant 100 %
    Et le caractère révocable ou irrévocable est indiqué

  @ecriture @recette-uniquement
  Scénario: Les préférences de communication sont enregistrées (TC-AC-PRO-007)
    Étant donné un compte de test est connecté
    Quand il choisit de recevoir ses avis par courriel
    Et il se déconnecte et se reconnecte
    Alors le choix est conservé à la connexion suivante

  @ecriture @securite @recette-uniquement
  Scénario: Changer de mot de passe (TC-AC-PRO-008)
    Étant donné un compte de test est connecté
    Quand il ouvre le changement de mot de passe
    Et il saisit l’ancien mot de passe et un nouveau mot de passe conforme
    Alors l’ancien mot de passe est exigé
    Et un mot de passe non conforme est refusé, règles affichées
    Et le nouveau mot de passe fonctionne à la connexion suivante
```

## Cas de test

| ID            | Titre                                                          | Gravité  | Étiquettes                              | À relever avant d'automatiser                                                             |
| ------------- | -------------------------------------------------------------- | -------- | --------------------------------------- | ----------------------------------------------------------------------------------------- |
| TC-AC-PRO-001 | Les coordonnées du membre sont affichées                       | normal   | @compte-reel                            | rubrique et champs ; coordonnées modifiables dans le portail ou seulement par l’employeur |
| TC-AC-PRO-002 | Modifier l’adresse postale                                     | normal   | @ecriture @recette-uniquement           | champs de l’adresse ; message de validation                                               |
| TC-AC-PRO-003 | Un courriel mal formé est refusé                               | normal   | @negative @recette-uniquement           | message de validation                                                                     |
| TC-AC-PRO-004 | Le numéro de compte du dépôt direct est masqué                 | critical | @securite @compte-reel                  | existence de la rubrique ; règle de masquage (derniers chiffres visibles)                 |
| TC-AC-PRO-005 | Modifier le dépôt direct exige une confirmation supplémentaire | critical | @ecriture @securite @recette-uniquement | procédure de confirmation ; canal de l’avis                                               |
| TC-AC-PRO-006 | Les bénéficiaires désignés sont affichés                       | normal   | @compte-reel                            | existence de la rubrique dans le portail                                                  |
| TC-AC-PRO-007 | Les préférences de communication sont enregistrées             | minor    | @ecriture @recette-uniquement           | existence de préférences de communication                                                 |
| TC-AC-PRO-008 | Changer de mot de passe                                        | normal   | @ecriture @securite @recette-uniquement | emplacement du changement (portail ou clients.ia.ca) ; règles de complexité               |

## Observations

- Selon le régime, certaines coordonnées sont gérées par l'employeur et ne se modifient pas dans le portail.
  Le premier relevé de TC-AC-PRO-001 dira lesquels des cas 002, 003 et 005 ont un objet.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/profil.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
