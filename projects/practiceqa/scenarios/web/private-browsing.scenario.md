# SC-WEB-PRIVATE — Les tests Web s'exécutent en navigation privée

> Datapool : [`datapool/web/private-browsing.datapool.json`](../../datapool/web/private-browsing.datapool.json) ·
> Spec : [`tests/web/private-browsing.spec.ts`](../../tests/web/private-browsing.spec.ts) · Page : synthétique,
> servie par Playwright sur `https://navigation-privee.test` (aucun chargement du site testé)

## Contexte

Tous les tests Web tournent en navigation privée, sur chaque navigateur de la campagne. Ce scénario ne teste pas
l'application : il teste **le socle d'exécution**. Il garantit qu'aucune trace laissée par un test (session,
préférence, panier, consentement) ne peut fausser le suivant. Sans lui, un test peut réussir parce qu'un test
précédent l'a connecté, et échouer seul : c'est la première cause de tests « instables ».

La navigation privée repose sur deux mécanismes, et le scénario vérifie leur effet commun :

| Niveau        | Mécanisme                                                                                                                                                                  | Où                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Fenêtre       | chaque test reçoit un contexte Playwright neuf et éphémère : profil en mémoire, rien sur le disque                                                                         | Playwright (par défaut)                |
| Navigateur    | drapeau natif : Edge `--inprivate`, Chromium `--incognito`, Firefox `browser.privatebrowsing.autostart` ; WebKit (Safari) n'a pas de drapeau, ses contextes sont éphémères | `privateLaunchOptions()` de `@qa/core` |
| Garde-fou     | un contexte persistant (`launchPersistentContext`) ou un `storageState` réutilisé casserait le contrat : l'étape « Étant donné » le détecterait                            | `isEphemeralContext()` de `@qa/core`   |
| Désactivation | `PRIVATE_BROWSING=false` retire les drapeaux natifs (diagnostic uniquement) ; les contextes restent éphémères                                                              | `.env` / variable CI                   |

## Spécification

```gherkin
# language: fr
Fonctionnalité: Aucune trace ne passe d'une fenêtre à l'autre
  En tant qu'équipe QA
  Je veux que chaque test Web s'exécute en navigation privée
  Afin qu'aucun test ne dépende des traces laissées par un autre

  Contexte:
    Étant donné une fenêtre privée est ouverte sur le site
    Quand le site y dépose une trace « <trace> »
    Et la trace est bien lisible dans cette fenêtre

  @smoke
  Plan du scénario: La trace disparaît à la fermeture de la fenêtre privée
    Et l'utilisateur ferme la fenêtre privée
    Et il ouvre une nouvelle fenêtre privée sur le même site
    Alors la trace « <trace> » y est introuvable

    Exemples:
      | cas         | trace             |
      | TC-PRIV-001 | stockage local    |
      | TC-PRIV-002 | cookie persistant |
      | TC-PRIV-003 | base IndexedDB    |

  Plan du scénario: Deux fenêtres privées simultanées ne partagent rien
    Et il ouvre une seconde fenêtre privée, en même temps, sur le même site
    Alors la trace « <trace> » y est introuvable
    Et la première fenêtre conserve sa trace

    Exemples:
      | cas         | trace             |
      | TC-PRIV-004 | stockage local    |
      | TC-PRIV-005 | cookie persistant |
```

## Cas de test

| ID          | Titre                                                                | Gravité  | Étiquettes |
| ----------- | -------------------------------------------------------------------- | -------- | ---------- |
| TC-PRIV-001 | Le stockage local disparaît à la fermeture de la fenêtre privée      | critical | @smoke     |
| TC-PRIV-002 | Un cookie persistant disparaît à la fermeture de la fenêtre privée   | critical |            |
| TC-PRIV-003 | Une base IndexedDB disparaît à la fermeture de la fenêtre privée     | normal   |            |
| TC-PRIV-004 | Deux fenêtres privées simultanées ne partagent pas le stockage local | normal   |            |
| TC-PRIV-005 | Deux fenêtres privées simultanées ne partagent pas les cookies       | normal   |            |

Le scénario porte l'étiquette `@private-browsing` : `--grep @private-browsing` le lance seul, sur tous les
navigateurs de `BROWSERS`.

## Observations

- Le cookie écrit est **persistant** (`max-age` d'un an). Un cookie de session disparaîtrait à la fermeture
  même hors navigation privée ; seul un cookie persistant prouve que rien n'est écrit sur le disque.
- L'étape « la trace est bien lisible dans cette fenêtre » est indispensable : sans elle, une écriture qui
  échoue en silence ferait réussir le test pour une mauvaise raison (faux positif).
- **Safari.** Playwright pilote WebKit, le moteur de Safari, et non Safari.app. Les contextes WebKit non
  persistants sont l'équivalent de la « Navigation privée » de Safari. Une vérification sur un vrai Safari
  macOS reste un contrôle manuel ou une ferme d'appareils.
- La page est servie par `page.route()` : ni DNS, ni réseau, ni chargement du site public. Le quota de
  500 chargements par jour du site n'est pas consommé.

## Notes pour l'automatisation

- Sonde : `PrivacyProbe` (`@qa/core`, `src/web/privacy-probe.ts`) ; fenêtres : fixture `openWindow` du
  harnais, qui ouvre un nouveau contexte avec les options du test et le ferme en fin de test.
- Deux `test.describe`, un par mode (`after-close`, `concurrent`), filtrés sur `data.window` : aucun
  branchement dans les tests.
