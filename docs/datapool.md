# Datapools : les cas de test comme données

## 1. Principe

Un **scénario** décrit une intention métier (« se connecter avec ses identifiants ») ; il se décline en
**cas de test**, qui en sont les variations : identifiants valides, mot de passe faux, champs vides… Dans
ce framework, un scénario et ses cas forment un fichier JSON, le _datapool_. La spec Playwright, elle,
décrit une seule fois les étapes, valables pour tous les cas.

```mermaid
flowchart LR
  subgraph D["datapool/web/login.datapool.json"]
    SC["scenario<br/>SC-WEB-LOGIN"]
    C1["TC-LOGIN-001"]
    C2["TC-LOGIN-002"]
    C3["TC-LOGIN-003"]
    C4["…"]
  end
  SP["tests/web/login.spec.ts<br/>étapes écrites une fois"]
  D --> SP
  SP --> T1["test TC-LOGIN-001"] & T2["test TC-LOGIN-002"] & T3["test TC-LOGIN-003"] & T4["…"]
```

Chaque cas devient un **test indépendant**, avec son propre statut, ses captures et sa trace. Un cas en
échec n'interrompt jamais les suivants. Ajouter un cas, c'est ajouter un objet JSON, sans toucher au code.

## 2. Anatomie d'un datapool

<!-- prettier-ignore -->
```jsonc
{
  "scenario": {
    "id": "SC-WEB-LOGIN",                    // préfixe SC- obligatoire, unique dans le dépôt
    "title": "Authentification par le formulaire de connexion",
    "epic": "Web — Éléments",                // ┐
    "feature": "Login Form",                 // ├ arborescence « Comportements » d'Allure
    "story": "Se connecter avec ses identifiants", // ┘
    "layer": "web",                          // web | api | hybrid
    "owner": "equipe-qa",
    "specification": "scenarios/web/login.scenario.md",
    "description": "Contexte utile au lecteur du rapport…",
    "tags": ["@login"]                        // étiquettes héritées par tous les cas
  },
  "cases": [
    {
      "id": "TC-LOGIN-003",                  // préfixe TC- obligatoire, unique dans le dépôt
      "title": "Mot de passe erroné refusé",
      "severity": "critical",                // blocker | critical | normal | minor | trivial
      "tags": ["@smoke", "@negative"],
      "issue": "JIRA-123",                   // facultatif : lien vers un ticket
      "enabled": true,                       // false → test « ignoré », visible dans le rapport
      "skipReason": "…",                     // raison affichée quand enabled = false
      "data": { "username": "student", "password": "WrongPassword" },
      "expected": { "outcome": "rejected", "message": "Invalid username or password.", "attemptsRemaining": "2 attempt(s) remaining" }
    }
  ]
}
```

La partie commune (`scenario`, `id`, `title`, `severity`, `tags`, `enabled`…) est validée par le harnais.
Les blocs `data` et `expected` sont propres à chaque scénario : leur forme est déclarée en Zod dans
`src/datapool/schemas.ts` avec `caseSchema(data, expected)`.

## 3. Jetons dynamiques

| Jeton                | Résultat                                 | Usage typique                                 |
| -------------------- | ---------------------------------------- | --------------------------------------------- |
| `${env:NOM}`         | valeur de la variable `NOM`, obligatoire | secret sans valeur par défaut                 |
| `${env:NOM:-défaut}` | valeur de `NOM`, sinon `défaut`          | mot de passe de démonstration surchargé en CI |
| `${uniq}`            | 6 chiffres aléatoires                    | SKU, e-mail, référence à créer                |
| `${uniq:N}`          | N chiffres aléatoires                    | clé d'idempotence, suffixe de nom             |

Une variable vide, ou laissée sous forme de macro non résolue (`$(NOM)` sous Azure Pipelines), est
considérée comme **absente** : la valeur par défaut s'applique. C'est ainsi que se présente un secret
non configuré en CI.

**Aucun secret réel ne doit apparaître en clair dans un datapool.** Les valeurs par défaut présentes ici
sont des identifiants de démonstration publiés par le site. Les vrais secrets viennent de l'environnement
(`.env` en local, coffre de secrets en CI) et sont masqués partout dans les rapports.

## 4. Orienter les cas vers les bons blocs de test

Un même scénario mélange souvent des cas nominaux et des cas d'erreur, dont les étapes diffèrent. Plutôt
qu'un `if` dans le test (interdit par le lint, car il rend le scénario illisible et cache des chemins non
testés), on sépare les blocs et on filtre avec une **garde de type** :

```ts
const pool = loadDatapool('web/login.datapool.json', LoginCase);

// Garde de type : dans le bloc filtré, TypeScript sait que expected.attemptsRemaining existe.
type Rejected = LoginCase & { expected: { outcome: 'rejected'; message: string; attemptsRemaining: string } };
const isRejected = (tc: LoginCase): tc is Rejected => tc.expected.outcome === 'rejected';

describeScenario(pool, () => {
  test.describe('Identifiants refusés', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ loginPage, steps }) => {
          await steps.given('l’utilisateur est sur la page « Login Form »', () => loginPage.open());
          // …
          await steps.and(`le compteur indique « ${tc.expected.attemptsRemaining} »`, () =>
            expect(loginPage.attemptsRemaining).toHaveText(tc.expected.attemptsRemaining),
          );
        });
      },
      isRejected,
    );
  });
  // … un bloc « Connexion réussie », un bloc « Saisie incomplète »
});
```

Le harnais contrôle que **chaque cas est pris en charge exactement une fois**, tous blocs confondus. Un
nouveau type de résultat ajouté au datapool, sans bloc correspondant, fait échouer la collecte avec la
liste des cas orphelins. Il ne peut pas être ignoré par mégarde.

## 5. Ajouter un cas, ajouter un scénario

**Un cas de plus dans un scénario existant** : ajouter l'objet JSON avec un nouvel ID `TC-…`, puis lancer
`npm test -- --grep TC-NOUVEAU`. Si le schéma refuse la donnée, le message nomme le fichier, l'ID et le
champ.

**Un nouveau scénario** : c'est le travail des agents IA (voir [agents-ia.md](agents-ia.md)).

```mermaid
flowchart LR
  A["qa-scenario-writer<br/>explore via MCP"] --> B["scenarios/…/x.scenario.md<br/>datapool/…/x.datapool.json"]
  B --> C["qa-script-writer"] --> D["schéma Zod · Page Object · spec"]
  D --> E["npx playwright test --grep SC-…"] --> F{"vert ?"}
  F -- non --> G["qa-test-healer"] --> E
  F -- oui --> H["revue humaine (PR)"]
```

## 6. Règles de rédaction

- **Un ID ne se réutilise jamais.** Un cas supprimé libère son numéro, mais l'historique Allure reste
  attaché à l'ancien ID. Mieux vaut désactiver (`enabled: false` + `skipReason`) que renuméroter.
- **Le titre dit ce qui est vérifié, pas comment.** « Mot de passe erroné refusé » plutôt que « Saisir
  WrongPassword et cliquer ».
- **Le résultat attendu est écrit, jamais calculé par le test.** Un total de commande attendu se calcule
  à la main, à partir du catalogue, et s'inscrit dans le datapool. Un test qui recalcule avec la même
  formule que l'application reproduirait son erreur.
- **Une gravité honnête.** `blocker` : le reste de la fonctionnalité en dépend ; `critical` : parcours
  principal ; `normal` : variante courante ; `minor` : cas limite ; `trivial` : cosmétique ou démo.
- **Les étiquettes servent à la sélection.** `@smoke` (fumée, moins de deux minutes), `@negative`,
  `@security`, `@demo-failure` (exclu par défaut). Elles se combinent : `--grep "@smoke.*@negative"`.
