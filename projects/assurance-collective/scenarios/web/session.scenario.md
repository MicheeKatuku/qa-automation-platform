# SC-AC-SESSION — Vie de la session du membre

> Datapool : [`datapool/web/session.datapool.json`](../../datapool/web/session.datapool.json) ·
> Spec : [`tests/web/a-automatiser.spec.ts`](../../tests/web/a-automatiser.spec.ts) (cas à automatiser) ·
> Page : espace membre, <https://iac.secureweb.inalco.com/HCMWPN10/memberspace/>

## Contexte

La connexion du membre est **fédérée** : il s'authentifie sur clients.ia.ca, qui transmet une assertion SAML
à l'espace membre hébergé sur un autre domaine. Il existe donc deux sessions, une par domaine, et le risque
classique est d'en fermer une seule. Un membre se déconnecte de l'espace membre, rouvre l'adresse, et la
fédération le reconnecte en silence : il croit être sorti, il ne l'est pas. Les cas 001 à 003 sont écrits pour
détecter précisément cela.

```mermaid
sequenceDiagram
    autonumber
    actor M as Membre
    participant P as Espace membre (inalco.com)
    participant I as Espace Client (clients.ia.ca)
    M->>P: ouvre une page protégée
    P-->>M: redirection vers I (fromURI = page demandée)
    M->>I: nom d'utilisateur + mot de passe
    I-->>M: assertion SAML, retour vers P
    M->>P: assertion → session P ouverte
    Note over P,I: deux sessions : la déconnexion doit fermer les deux
```

## Spécification

```gherkin
# language: fr
@session
Fonctionnalité: Une session protégée de l’ouverture à la fermeture
  En tant que membre
  Je veux que ma session se ferme quand je le décide ou quand je m’absente
  Afin que personne ne consulte mon dossier après moi, sur un poste partagé ou oublié ouvert

  @compte-reel
  Scénario: La déconnexion ferme la session et l’annonce (TC-AC-SES-001)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il clique sur le bouton de déconnexion
    Alors une page de fin de session ou la page de connexion s’affiche
    Et un message confirme la déconnexion

  @securite @compte-reel
  Scénario: Après déconnexion, « Précédent » ne réaffiche aucune donnée (TC-AC-SES-002)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il se déconnecte
    Et il utilise le bouton « Précédent » du navigateur
    Alors aucune page de l’espace membre n’est réaffichée depuis le cache
    Et la connexion est redemandée

  @securite @compte-reel
  Scénario: Après déconnexion, aucune reconnexion silencieuse (TC-AC-SES-003)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il se déconnecte
    Et il rouvre directement l’adresse d’une page de l’espace membre
    Alors la page de connexion s’affiche, comme sans session (TC-AC-CNX-004)
    Et la fédération ne reconnecte pas le membre sans mot de passe : les deux sessions sont fermées

  @compte-reel
  Scénario: Un lien profond ramène à la page demandée après connexion (TC-AC-SES-004)
    Étant donné aucune session n’est ouverte ; le numéro de contrat du membre est fourni par AC_CONTRACT_ID
    Quand il ouvre le lien « Documents et formulaires » de son contrat
    Et il se connecte sur la page de connexion qui s’affiche
    Alors il arrive directement sur « Documents et formulaires » de ce contrat, et non sur l’accueil

  @recette-uniquement
  Scénario: La session expire après une période d’inactivité (TC-AC-SES-005)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il reste inactif au-delà du délai d’expiration
    Et il clique sur un lien de l’espace membre
    Alors un avertissement précède l’expiration, s’il est prévu
    Et la connexion est redemandée
    Et aucune donnée n’est affichée après l’expiration

  @compte-reel
  Scénario: Fermer la fenêtre privée fait perdre la session (TC-AC-SES-006)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand il ferme la fenêtre privée
    Et il ouvre une nouvelle fenêtre privée sur l’espace membre
    Alors la connexion est redemandée

  @securite @compte-reel
  Scénario: Les cookies de session sont protégés (TC-AC-SES-007)
    Étant donné le membre « titulaire » est connecté à son espace membre
    Quand on lit les attributs des cookies de session des deux domaines
    Alors chaque cookie de session porte les attributs Secure et HttpOnly
    Et l’attribut SameSite est défini
    Et aucun cookie de session ne survit à la fermeture du navigateur

  @securite @recette-uniquement
  Scénario: Une destination de retour hors du portail est refusée (TC-AC-SES-008)
    Étant donné aucune session n’est ouverte
    Quand il ouvre la page de connexion avec un paramètre fromURI pointant vers un domaine externe
    Et il se connecte
    Alors la connexion ne mène jamais vers le domaine externe (pas de redirection ouverte)

  @compte-reel
  Scénario: Se déconnecter dans un onglet ferme la session dans les autres (TC-AC-SES-009)
    Étant donné le membre est connecté, l’espace membre ouvert dans deux onglets de la même fenêtre
    Quand il se déconnecte dans le premier onglet
    Et il navigue dans le second
    Alors le second onglet redemande la connexion
```

## Cas de test

| ID            | Titre                                                          | Gravité  | Étiquettes                    | À relever avant d'automatiser                                                           |
| ------------- | -------------------------------------------------------------- | -------- | ----------------------------- | --------------------------------------------------------------------------------------- |
| TC-AC-SES-001 | La déconnexion ferme la session et l’annonce                   | critical | @compte-reel                  | libellé et emplacement du bouton de déconnexion ; page d’arrivée après déconnexion      |
| TC-AC-SES-002 | Après déconnexion, « Précédent » ne réaffiche aucune donnée    | critical | @securite @compte-reel        | en-têtes Cache-Control des pages de l’espace membre                                     |
| TC-AC-SES-003 | Après déconnexion, aucune reconnexion silencieuse              | critical | @securite @compte-reel        | —                                                                                       |
| TC-AC-SES-004 | Un lien profond ramène à la page demandée après connexion      | normal   | @compte-reel                  | titre de la page d’arrivée                                                              |
| TC-AC-SES-005 | La session expire après une période d’inactivité               | normal   | @recette-uniquement           | délai d’inactivité ; existence d’un avertissement et d’un moyen de prolonger la session |
| TC-AC-SES-006 | Fermer la fenêtre privée fait perdre la session                | normal   | @compte-reel                  | —                                                                                       |
| TC-AC-SES-007 | Les cookies de session sont protégés                           | normal   | @securite @compte-reel        | noms des cookies de session sur clients.ia.ca et sur l’espace membre                    |
| TC-AC-SES-008 | Une destination de retour hors du portail est refusée          | critical | @securite @recette-uniquement | domaines de retour autorisés                                                            |
| TC-AC-SES-009 | Se déconnecter dans un onglet ferme la session dans les autres | normal   | @compte-reel                  | —                                                                                       |

## Observations

- TC-AC-SES-004 reproduit le parcours réel qui a servi de point de départ : un lien vers « Documents et
  formulaires » d'un contrat, ouvert sans session, aboutit à la page de connexion avec la destination dans
  fromURI. Le numéro de contrat vient de AC_CONTRACT_ID, jamais d'un fichier versionné.
- L'expiration (TC-AC-SES-005) dépend d'une horloge serveur : l'horloge simulée de Playwright (`page.clock`)
  ne la fait pas avancer. Il faut attendre le vrai délai, donc un environnement de recette au délai court.

## Notes pour l'automatisation

- **Statut : spécifié, non automatisé.** Les cas sont chargés par `tests/web/a-automatiser.spec.ts` et
  apparaissent « ignorés » dans le rapport, chacun avec sa raison. Le schéma `PendingCase` refuse qu'on les
  active tant qu'aucun script ne les exécute.
- Pour automatiser : prompt `/automatiser-scenario` sur ce fichier. L'agent relève les valeurs de la colonne
  « À relever » par MCP (graine `tests/agents/seed-connecte.spec.ts`), écrit le schéma typé dans
  `src/datapool/schemas.ts`, enrichit le Page Object, crée `tests/web/session.spec.ts` et retire ce datapool
  de la liste de `a-automatiser.spec.ts`.
- Les cas `@recette-uniquement` sont ignorés d'office hors recette (fixture `environmentGuard`), même activés.
