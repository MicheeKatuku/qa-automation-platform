# SC-AC-CONNEXION-REFUSEE — Connexion refusée, aide et récupération du compte

> Datapool : [`datapool/web/connexion-refusee.datapool.json`](../../datapool/web/connexion-refusee.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : page de connexion, <https://clients.ia.ca/account/login>

## Contexte

Une connexion refusée est le moment où le portail en dit le moins, et c'est voulu. Un bon refus ne révèle
ni si le compte existe, ni lequel des deux champs est faux : sinon un tiers pourrait dresser la liste des membres
en essayant des noms d'utilisateur. Le scénario vérifie donc autant ce que le portail **tait** que ce qu'il affiche.

Les cas se répartissent en trois familles, qui n'ont pas le même coût :

| Famille                               | Cas                      | Contre la production ?                                              |
| ------------------------------------- | ------------------------ | ------------------------------------------------------------------- |
| Validation des champs et liens d'aide | 003 à 005, 010, 013, 014 | oui : aucune tentative consommée                                    |
| Variantes d'une connexion réussie     | 009, 015                 | oui, avec le compte « titulaire »                                   |
| Refus d'identifiants                  | 001, 002, 006, 007       | 002 seul (compte inexistant) ; les autres consomment des tentatives |
| Verrouillage et récupération          | 008, 011, 012            | jamais : verrouillage, demandes et modifications réelles            |

## Spécification

```gherkin
# language: fr
@connexion
Fonctionnalité: Être refusé sans danger et retrouver l’accès
  En tant que membre d’un régime d’assurance collective
  Je veux comprendre pourquoi ma connexion échoue et retrouver l’accès par moi-même
  Afin que je ne dépende pas du service à la clientèle pour consulter mon dossier

  @negative @recette-uniquement
  Scénario: Mot de passe erroné : refus générique, aucune session ouverte (TC-AC-REF-001)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit le nom d’utilisateur du compte de test et un mot de passe erroné
    Et il clique sur « Me connecter »
    Alors un message de refus s’affiche, sans préciser lequel des deux champs est faux
    Et l’utilisateur reste sur la page de connexion
    Et aucune session de l’espace membre n’est ouverte

  @negative @securite
  Scénario: Nom d’utilisateur inconnu : même refus qu’un mot de passe erroné (TC-AC-REF-002)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit un nom d’utilisateur inexistant, généré et unique, et un mot de passe quelconque
    Et il clique sur « Me connecter »
    Alors le message est identique, mot pour mot, à celui de TC-AC-REF-001
    Et rien n’indique si le compte existe (protection contre l’énumération des comptes)

  @negative
  Scénario: Formulaire soumis vide (TC-AC-REF-003)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il clique sur « Me connecter » sans rien saisir
    Alors chaque champ vide est signalé, avec un message rattaché au champ
    Et la page ne change pas

  @negative
  Scénario: Nom d’utilisateur saisi, mot de passe vide (TC-AC-REF-004)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit un nom d’utilisateur et laisse le mot de passe vide
    Et il clique sur « Me connecter »
    Alors seul le champ « Mot de passe » est signalé obligatoire

  @negative
  Scénario: Mot de passe saisi, nom d’utilisateur vide (TC-AC-REF-005)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit un mot de passe et laisse le nom d’utilisateur vide
    Et il clique sur « Me connecter »
    Alors seul le champ « Nom d’utilisateur » est signalé obligatoire

  @recette-uniquement
  Scénario: Espaces autour du nom d’utilisateur (TC-AC-REF-006)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit le nom d’utilisateur du compte de test entouré d’espaces, et le bon mot de passe
    Et il clique sur « Me connecter »
    Alors la connexion aboutit (espaces ignorés) ou le refus est le refus générique, jamais une erreur technique

  @recette-uniquement
  Scénario: Casse du nom d’utilisateur (TC-AC-REF-007)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit le nom d’utilisateur du compte de test en majuscules, et le bon mot de passe
    Et il clique sur « Me connecter »
    Alors le comportement suit la règle documentée (casse ignorée ou refus générique)

  @securite @recette-uniquement
  Scénario: Verrouillage après des échecs répétés (TC-AC-REF-008)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il échoue N fois de suite avec un mot de passe erroné sur le compte de test
    Et il tente ensuite de se connecter avec le bon mot de passe
    Alors le compte est verrouillé, ou les essais ralentis, après N échecs
    Et un message indique comment retrouver l’accès
    Et le bon mot de passe est refusé tant que dure le verrouillage

  @compte-reel
  Scénario: La touche Entrée soumet le formulaire (TC-AC-REF-009)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il saisit les identifiants du compte « titulaire »
    Et il appuie sur Entrée dans le champ « Mot de passe »
    Alors la connexion aboutit comme avec le bouton « Me connecter »

  Scénario: « Mot de passe oublié? » ouvre la récupération du compte (TC-AC-REF-010)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il clique sur « Mot de passe oublié? »
    Alors une page de récupération s’ouvre et demande un identifiant (nom d’utilisateur ou courriel)
    Et aucune information de compte n’est affichée

  @securite @recette-uniquement
  Scénario: Récupération demandée pour un identifiant inconnu (TC-AC-REF-011)
    Étant donné la page de récupération du compte est affichée
    Quand il demande la réinitialisation pour un identifiant inexistant
    Alors la réponse est la même que pour un identifiant connu (« si un compte existe, un courriel a été envoyé »)

  @ecriture @recette-uniquement
  Scénario: Réinitialisation complète du mot de passe (TC-AC-REF-012)
    Étant donné un compte de test dont la boîte courriel est accessible au test
    Quand il demande la réinitialisation du mot de passe
    Et il ouvre le lien reçu par courriel
    Et il choisit un nouveau mot de passe conforme
    Et il se connecte avec le nouveau mot de passe
    Alors le lien ne sert qu’une fois et expire
    Et l’ancien mot de passe est refusé
    Et le nouveau mot de passe ouvre l’espace membre

  Scénario: « Besoin d’aide? » ouvre l’aide (TC-AC-REF-013)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il clique sur « Besoin d’aide? »
    Alors une aide s’affiche (page, panneau ou coordonnées du service à la clientèle)
    Et le formulaire de connexion reste accessible

  Scénario: « Retour à la page de connexion » ramène au formulaire (TC-AC-REF-014)
    Étant donné la page de connexion est affichée (accès par l’espace membre)
    Quand il clique sur « Retour à la page de connexion »
    Alors le formulaire de connexion s’affiche, champs vides
    Et la destination demandée est conservée (paramètre fromURI)

  @securite @compte-reel
  Scénario: Vérification en deux étapes, si le portail l’exige (TC-AC-REF-015)
    Étant donné le compte « titulaire » est soumis à la vérification en deux étapes
    Quand il se connecte avec le bon mot de passe
    Et il saisit d’abord un code erroné, puis le bon code
    Alors un code est demandé avant tout accès à l’espace membre
    Et le code erroné est refusé
    Et l’espace membre n’est jamais accessible sans code valide
```

## Cas de test

| ID            | Titre                                                            | Gravité  | Étiquettes                    | À relever avant d'automatiser                                                                                                                                           |
| ------------- | ---------------------------------------------------------------- | -------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-AC-REF-001 | Mot de passe erroné : refus générique, aucune session ouverte    | critical | @negative @recette-uniquement | texte exact du message de refus ; emplacement du message et son rôle ARIA (alert, status)                                                                               |
| TC-AC-REF-002 | Nom d’utilisateur inconnu : même refus qu’un mot de passe erroné | critical | @negative @securite           | texte exact du message de refus                                                                                                                                         |
| TC-AC-REF-003 | Formulaire soumis vide                                           | normal   | @negative                     | messages de validation exacts ; validation par le navigateur ou par le serveur                                                                                          |
| TC-AC-REF-004 | Nom d’utilisateur saisi, mot de passe vide                       | minor    | @negative                     | message de validation exact                                                                                                                                             |
| TC-AC-REF-005 | Mot de passe saisi, nom d’utilisateur vide                       | minor    | @negative                     | message de validation exact                                                                                                                                             |
| TC-AC-REF-006 | Espaces autour du nom d’utilisateur                              | minor    | @recette-uniquement           | règle retenue : espaces supprimés ou refus                                                                                                                              |
| TC-AC-REF-007 | Casse du nom d’utilisateur                                       | minor    | @recette-uniquement           | règle retenue pour la casse du nom d’utilisateur                                                                                                                        |
| TC-AC-REF-008 | Verrouillage après des échecs répétés                            | critical | @securite @recette-uniquement | seuil N ; durée du verrouillage ; procédure de déverrouillage du compte de test                                                                                         |
| TC-AC-REF-009 | La touche Entrée soumet le formulaire                            | normal   | @compte-reel                  | —                                                                                                                                                                       |
| TC-AC-REF-010 | « Mot de passe oublié? » ouvre la récupération du compte         | normal   |                               | adresse et titre de la page de récupération ; identifiant demandé                                                                                                       |
| TC-AC-REF-011 | Récupération demandée pour un identifiant inconnu                | normal   | @securite @recette-uniquement | texte exact de la confirmation                                                                                                                                          |
| TC-AC-REF-012 | Réinitialisation complète du mot de passe                        | critical | @ecriture @recette-uniquement | règles de complexité du mot de passe ; durée de validité du lien ; accès automatisé à la boîte courriel de test                                                         |
| TC-AC-REF-013 | « Besoin d’aide? » ouvre l’aide                                  | minor    |                               | nature et adresse de l’aide                                                                                                                                             |
| TC-AC-REF-014 | « Retour à la page de connexion » ramène au formulaire           | minor    |                               | contexte d’affichage de ce lien : page de connexion elle-même ou étape suivante                                                                                         |
| TC-AC-REF-015 | Vérification en deux étapes, si le portail l’exige               | critical | @securite @compte-reel        | existence de la vérification en deux étapes sur ce portail ; canal du code (texto, courriel, application) ; compte de test exempté ou secret TOTP de test fourni par iA |

## Observations

- La capture d'écran de départ montre un seul écran avec les deux champs, et trois liens : « Mot de passe
  oublié? », « Retour à la page de connexion » et « Besoin d'aide? ». Le lien « Retour à la page de connexion »
  sur la page de connexion elle-même laisse penser qu'il existe des variantes de cette page (après un refus,
  après une demande de réinitialisation) : TC-AC-REF-014 le précisera.
- TC-AC-REF-015 n'est pas un cas d'erreur, mais il conditionne toute la connexion : si le portail exige un code
  à usage unique, aucun parcours connecté ne s'automatise sans compte de test prévu pour.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/connexion-refusee.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
