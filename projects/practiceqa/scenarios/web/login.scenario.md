# SC-WEB-LOGIN — Authentification par le formulaire de connexion

> Datapool : [`datapool/web/login.datapool.json`](../../datapool/web/login.datapool.json) ·
> Spec : [`tests/web/login.spec.ts`](../../tests/web/login.spec.ts) · Page : <https://www.practiceqaautomation.com/elements/login-form>

## Contexte

La page « Login Form » est la porte d'entrée de l'espace étudiant fictif du site. Elle distingue trois
issues que le test doit séparer, car elles n'empruntent pas le même chemin dans l'application :

| Issue           | Ce que voit l'utilisateur                                 | Données concernées               |
| --------------- | --------------------------------------------------------- | -------------------------------- |
| `success`       | message de bienvenue, état du « Remember me » rappelé     | identifiants valides             |
| `rejected`      | message générique + compteur de tentatives restantes      | mot de passe ou identifiant faux |
| `invalid-input` | message de saisie obligatoire, aucune tentative consommée | champs vides                     |

Le message de refus est volontairement identique pour un identifiant inconnu et un mot de passe faux :
l'application ne révèle pas quels comptes existent (protection contre l'énumération). Le test le vérifie.

## Spécification

```gherkin
# language: fr
Fonctionnalité: Se connecter avec ses identifiants
  En tant qu'étudiant inscrit
  Je veux me connecter depuis le formulaire « Login Form »
  Afin d'accéder à mon espace personnel

  Contexte:
    Étant donné l'utilisateur est sur la page « Login Form »

  @smoke
  Plan du scénario: Connexion réussie
    Quand il se connecte en tant que « <identifiant> », « Remember me » <souvenir>
    Alors le message « <message> » s'affiche
    Et aucun message d'erreur n'est affiché

    Exemples:
      | cas          | identifiant | souvenir | message                                                     |
      | TC-LOGIN-001 | student     | décoché  | Login successful — welcome, student! (remember me: off)     |
      | TC-LOGIN-002 | student     | coché    | Login successful — welcome, student! (remember me: on)      |

  @negative
  Plan du scénario: Identifiants refusés sans révéler lequel est faux
    Quand il tente de se connecter en tant que « <identifiant> » avec un mot de passe <mot de passe>
    Alors le message « Invalid username or password. » s'affiche
    Et le compteur indique « 2 attempt(s) remaining »
    Et aucun message de bienvenue n'est affiché

    Exemples:
      | cas          | identifiant  | mot de passe |
      | TC-LOGIN-003 | student      | erroné       |
      | TC-LOGIN-004 | unknown.user | valide       |

  @negative
  Scénario: Formulaire soumis vide (TC-LOGIN-005)
    Quand il valide le formulaire sans le remplir entièrement
    Alors le message « Both username and password are required. » s'affiche
```

## Cas de test

| ID           | Titre                                                      | Gravité  | Étiquettes       |
| ------------ | ---------------------------------------------------------- | -------- | ---------------- |
| TC-LOGIN-001 | Connexion réussie sans « Remember me »                     | critical | @smoke           |
| TC-LOGIN-002 | Connexion réussie avec « Remember me » coché               | normal   |                  |
| TC-LOGIN-003 | Mot de passe erroné refusé                                 | critical | @smoke @negative |
| TC-LOGIN-004 | Identifiant inconnu refusé                                 | normal   | @negative        |
| TC-LOGIN-005 | Identifiant et mot de passe vides refusés                  | minor    | @negative        |
| TC-LOGIN-901 | [Démo] Message d'accueil attendu erroné — échec volontaire | trivial  | @demo-failure    |

TC-LOGIN-901 n'est pas un test : c'est une **démonstration du rapport**. Son résultat attendu est faux
à dessein, pour montrer dans Allure la capture plein écran prise à l'étape qui échoue. Il est exclu par
défaut (`grepInvert`) et ne s'exécute qu'avec `npm run test:demo-failure`.

## Observations

- Le site **verrouille le compte au troisième échec**. Chaque cas négatif ne consomme qu'une tentative et
  chaque test démarre dans un contexte de navigateur neuf : le compteur repart donc à « 2 » à chaque cas.
  Le verrouillage lui-même n'est **pas automatisé**. Il faudrait enchaîner volontairement des échecs
  contre un site public, ce que nous évitons. À couvrir sur un environnement dédié.
- Le mot de passe valide vient de `PQA_STUDENT_PASSWORD` (valeur publique de démonstration par défaut).
  Il est masqué dans les paramètres Allure.

## Notes pour l'automatisation

- Page Object : `LoginFormPage` (`src/pages/login-form.page.ts`) ; schéma : `LoginCase`, une union
  discriminée sur `expected.outcome`. Chaque issue a son propre `test.describe`, filtré par garde de type.
- Aucun branchement dans les tests : c'est le datapool qui oriente chaque cas vers le bon bloc.
