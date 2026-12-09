# SC-AC-CONNEXION — Connexion du membre à l'Espace Client

> Datapool : [`datapool/web/connexion.datapool.json`](../../datapool/web/connexion.datapool.json) ·
> Spec : [`tests/web/connexion.spec.ts`](../../tests/web/connexion.spec.ts) ·
> Page : <https://clients.ia.ca/account/login>, atteinte depuis <https://iac.secureweb.inalco.com/HCMWPN10/memberspace/>

## Contexte

Le membre d'un régime d'assurance collective n'ouvre pas la page de connexion : il ouvre son espace membre,
hébergé sur un domaine distinct (iac.secureweb.inalco.com). Sans session, l'espace membre le renvoie vers la
page « Espace Client » d'iA (clients.ia.ca), qui l'authentifie puis le ramène, par une assertion SAML, à la page
qu'il avait demandée. Cette destination voyage dans le paramètre `fromURI` de l'adresse de connexion.

```mermaid
flowchart LR
    A["Espace membre<br/>iac.secureweb.inalco.com<br/>/HCMWPN10/memberspace/…"] -- "sans session<br/>TC-AC-CNX-004" --> B["Espace Client<br/>clients.ia.ca/account/login?fromURI=…<br/>formulaire : TC-AC-CNX-001 à 003"]
    B -- "identifiants valides<br/>TC-AC-CNX-005" --> C["Assertion SAML"]
    C --> D["Page demandée,<br/>dans l'espace membre"]
```

Le scénario couvre donc le chemin réel, et non une page de connexion ouverte « à nu » : sans `fromURI`, la page
ne saurait pas où renvoyer le membre, et le test vérifierait un parcours que personne n'emprunte.

**D'où viennent les valeurs attendues.** De deux sources, et de deux seulement : une capture d'écran de la
page de connexion (libellés des champs, du bouton et des liens) et l'adresse complète d'une redirection de
connexion (domaines, chemin `/account/login`, paramètre `fromURI`, chemin `/memberspace/`). Rien n'a été
relevé dans le code de la page, faute d'exploration : les locators reposent sur les rôles et libellés
accessibles, tolérants aux variantes typographiques (apostrophe courbe, espace insécable avant « ? »). Le
premier passage, ou l'agent qa-scenario-writer par MCP, confirmera ou corrigera ces valeurs.

## Spécification

```gherkin
# language: fr
@connexion
Fonctionnalité: Se connecter pour accéder à son espace membre
  En tant que membre d'un régime d'assurance collective
  Je veux me connecter depuis la page « Espace Client »
  Afin de consulter mes contrats, mes documents et mes réclamations

  Contexte:
    Étant donné l'utilisateur ouvre l'espace membre sans session

  @smoke
  Scénario: Le formulaire de connexion s'affiche à l'accès à l'espace membre (TC-AC-CNX-001)
    Alors les éléments « Nom d'utilisateur », « Mot de passe », « Me connecter » sont affichés

  Scénario: Les liens d'aide sont proposés avec le formulaire (TC-AC-CNX-002)
    Alors les éléments « Mot de passe oublié? », « Retour à la page de connexion », « Besoin d'aide? » sont affichés

  @securite
  Scénario: Le mot de passe saisi reste masqué (TC-AC-CNX-003)
    Quand il tape un texte d'essai dans le champ « Mot de passe »
    Alors le texte saisi reste masqué

  @smoke @securite
  Scénario: Une page de l'espace membre exige la connexion et conserve la destination (TC-AC-CNX-004)
    Alors la page de connexion s'affiche à la place
    Et l'adresse conserve la page demandée (paramètre « fromURI »)

  @smoke @compte-reel
  Scénario: Le titulaire se connecte et arrive dans son espace membre (TC-AC-CNX-005)
    Quand il se connecte avec le compte « titulaire »
    Alors il arrive dans son espace membre
    Et le formulaire de connexion n'est plus affiché
```

## Cas de test

| ID            | Titre                                                                     | Gravité  | Étiquettes          |
| ------------- | ------------------------------------------------------------------------- | -------- | ------------------- |
| TC-AC-CNX-001 | Le formulaire de connexion s'affiche à l'accès à l'espace membre          | critical | @smoke              |
| TC-AC-CNX-002 | Les liens d'aide sont proposés avec le formulaire                         | normal   |                     |
| TC-AC-CNX-003 | Le mot de passe saisi reste masqué                                        | critical | @securite           |
| TC-AC-CNX-004 | Une page de l'espace membre exige la connexion et conserve la destination | critical | @smoke @securite    |
| TC-AC-CNX-005 | Le titulaire se connecte et arrive dans son espace membre                 | blocker  | @smoke @compte-reel |

## Observations

- **Quatre cas sur cinq n'utilisent aucun compte.** Ils lisent la page de connexion et s'arrêtent là : aucune
  tentative n'est consommée, aucune donnée personnelle n'apparaît dans le rapport. TC-AC-CNX-003 tape un texte
  d'essai unique (`essai-${uniq:8}`) et ne soumet jamais le formulaire.
- **TC-AC-CNX-005 exige un compte.** Les identifiants viennent de `AC_USERNAME` et `AC_PASSWORD`, jamais d'un
  fichier versionné. Absents, le cas est ignoré avec la raison, et la campagne continue. Le nom d'utilisateur
  n'apparaît pas dans les titres d'étapes ; le mot de passe est masqué partout.
- **Vérification en deux étapes.** Si le portail demande un code après le mot de passe, TC-AC-CNX-005 échouera
  à l'étape « il arrive dans son espace membre ». Ce n'est pas une anomalie : c'est le signal qu'il faut un
  compte de test prévu pour l'automatisation (voir TC-AC-REF-015).
- Les refus, le verrouillage et la récupération du mot de passe sont dans SC-AC-CONNEXION-REFUSEE : ils ont
  un coût sur le compte et se règlent à part.

## Notes pour l'automatisation

- Page Objects : `ConnexionPage` (`src/pages/connexion.page.ts`), dont `open()` passe par l'espace membre, et
  `EspaceMembrePage` (`src/pages/espace-membre.page.ts`). Schéma : `ConnexionCase`, union discriminée sur
  `expected.outcome` ; un `test.describe` par issue, filtré par garde de type.
- Comptes : `src/support/accounts.ts` nomme les comptes (`titulaire`) ; la fixture `credentialsOf` les résout
  et ignore le cas si le compte n'est pas configuré.
- Les éléments attendus de TC-AC-CNX-001 et 002 sont des données : ajouter un lien ou corriger un libellé se
  fait dans le datapool, sans toucher au code.
