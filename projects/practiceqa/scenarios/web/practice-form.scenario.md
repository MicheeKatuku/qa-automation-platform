# SC-WEB-PRACTICE-FORM — Inscription d'un étudiant via le formulaire complet

> Datapool : [`datapool/web/practice-form.datapool.json`](../../datapool/web/practice-form.datapool.json) ·
> Spec : [`tests/web/practice-form.spec.ts`](../../tests/web/practice-form.spec.ts) ·
> Page : <https://www.practiceqaautomation.com/forms/practice-form>

## Contexte

Le « Practice Form » concentre en une page presque tous les types de contrôles qu'un framework doit savoir
piloter : champs texte, boutons radio, cases à cocher, sélecteur de date, saisie semi-automatique des
matières, téléversement de fichier, listes liées État → Ville. Une soumission valide affiche un
**récapitulatif** sous forme de liste de définitions (`dt` / `dd`), que le test relit libellé par libellé.

## Spécification

```gherkin
# language: fr
Fonctionnalité: Inscrire un étudiant et vérifier le récapitulatif

  Contexte:
    Étant donné l'utilisateur est sur le formulaire d'inscription

  @smoke
  Plan du scénario: Inscription soumise et récapitulatif fidèle
    Quand il renseigne l'inscription de « <prénom> <nom> »
    Et il soumet le formulaire
    Alors le récapitulatif reprend chaque valeur attendue

    Exemples:
      | cas         | prénom | nom      | champs renseignés                                    |
      | TC-FORM-001 | Ada    | Lovelace | tous, photo et adresse compris                       |
      | TC-FORM-002 | Alan   | Turing   | nom, genre et mobile seulement (les autres → « — ») |

  @negative
  Scénario: E-mail mal formé (TC-FORM-003)
    Quand il saisit une valeur mal formée puis soumet
    Alors le navigateur signale les champs email
```

## Cas de test

| ID          | Titre                                                     | Gravité  | Étiquettes |
| ----------- | --------------------------------------------------------- | -------- | ---------- |
| TC-FORM-001 | Inscription avec tous les champs renseignés               | critical | @smoke     |
| TC-FORM-002 | Inscription minimale : seuls nom, genre et mobile         | normal   |            |
| TC-FORM-003 | E-mail mal formé signalé comme invalide par le navigateur | minor    | @negative  |

## Observations

- **TC-FORM-003, point à remonter à l'équipe produit.** Le champ e-mail est bien marqué invalide par la
  validation native du navigateur (`:invalid`), mais la soumission **n'est pas bloquée**. Le test vérifie
  ce qui est spécifié (le champ est signalé) ; savoir si le récapitulatif devrait s'afficher reste une
  question de règle métier.
- Les champs facultatifs non renseignés sont restitués par un tiret cadratin « — ». Le cas minimal
  le vérifie pour qu'une régression vers une valeur vide ou `undefined` soit visible.

## Notes pour l'automatisation

- Le fichier téléversé est référencé dans le datapool par un chemin relatif (`files/avatar.png`) et rendu
  absolu par `datapoolFile()`. Le datapool reste ainsi portable d'une machine à l'autre.
- `PracticeFormPage.summaryValue(label)` cible `dt:text-is("<label>") + dd` : la correspondance exacte
  évite que « Name » attrape aussi « Last name ».
