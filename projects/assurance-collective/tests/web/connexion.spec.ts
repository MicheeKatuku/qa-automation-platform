import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { ConnexionCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';
import type { Account } from '../../src/support/accounts';
import { containing } from '../../src/support/text';

const pool = loadDatapool('web/connexion.datapool.json', ConnexionCase);

type Outcome = ConnexionCase['expected']['outcome'];
type CaseWith<O extends Outcome> = ConnexionCase & { expected: Extract<ConnexionCase['expected'], { outcome: O }> };

/** Garde de type : retient les cas d'une issue donnée, avec leur résultat attendu typé. */
const outcome =
  <O extends Outcome>(wanted: O) =>
  (tc: ConnexionCase): tc is CaseWith<O> =>
    tc.expected.outcome === wanted;

const isFormDisplayed = outcome('form-displayed');
const isRedirectedToLogin = outcome('redirected-to-login');

type SignInCase = CaseWith<'member-space'> & { data: { account: Account } };
const isSignIn = (tc: ConnexionCase): tc is SignInCase =>
  tc.expected.outcome === 'member-space' && tc.data.account !== undefined;

type MaskingCase = CaseWith<'password-masked'> & { data: { sample: string } };
const isMasking = (tc: ConnexionCase): tc is MaskingCase =>
  tc.expected.outcome === 'password-masked' && tc.data.sample !== undefined;

const listed = (names: readonly string[]) => names.map((name) => `« ${name} »`).join(', ');

describeScenario(pool, () => {
  test.describe('Formulaire de connexion', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ connexionPage, steps }) => {
          await steps.given('l’utilisateur ouvre l’espace membre sans session', () => connexionPage.open());
          await steps.then(
            `les éléments ${listed(tc.expected.elements.map((e) => e.name))} sont affichés`,
            async () => {
              for (const element of tc.expected.elements) {
                await expect(
                  connexionPage.element(element.kind, element.name),
                  `${element.kind} « ${element.name} »`,
                ).toBeVisible();
              }
            },
          );
        });
      },
      isFormDisplayed,
    );
  });

  test.describe('Saisie du mot de passe', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ connexionPage, steps }) => {
          await steps.given('l’utilisateur ouvre l’espace membre sans session', () => connexionPage.open());
          await steps.when('il tape un texte d’essai dans le champ « Mot de passe »', () =>
            connexionPage.typeSampleInPassword(tc.data.sample),
          );
          await steps.then('le texte saisi reste masqué', () =>
            expect(connexionPage.passwordInput).toHaveAttribute('type', tc.expected.inputType),
          );
        });
      },
      isMasking,
    );
  });

  test.describe('Accès sans session', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ connexionPage, page, steps }) => {
          await steps.when('l’utilisateur ouvre directement une page de l’espace membre, sans session', () =>
            connexionPage.open(),
          );
          await steps.then('la page de connexion s’affiche à la place', async () => {
            await expect(page).toHaveURL(connexionPage.urlPattern);
            await expect(connexionPage.submitButton).toBeVisible();
          });
          await steps.and(`l’adresse conserve la page demandée (paramètre « ${tc.expected.returnParameter} »)`, () =>
            expect(new URL(page.url()).searchParams.has(tc.expected.returnParameter)).toBe(true),
          );
        });
      },
      isRedirectedToLogin,
    );
  });

  test.describe('Connexion acceptée', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ connexionPage, credentialsOf, page, steps }) => {
          const credentials = credentialsOf(tc.data.account);
          await steps.given('le membre ouvre son espace membre et reçoit la page de connexion', () =>
            connexionPage.open(),
          );
          await steps.when(`il se connecte avec le compte « ${tc.data.account} »`, () =>
            connexionPage.login(credentials),
          );
          await steps.then('il arrive dans son espace membre', () =>
            expect(page).toHaveURL(containing(tc.expected.urlContains)),
          );
          await steps.and('le formulaire de connexion n’est plus affiché', () =>
            expect(connexionPage.passwordInput).toBeHidden(),
          );
        });
      },
      isSignIn,
    );
  });
});
