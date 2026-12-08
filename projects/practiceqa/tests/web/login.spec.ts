import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { LoginCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('web/login.datapool.json', LoginCase);

type Rejected = LoginCase & { expected: { outcome: 'rejected'; message: string; attemptsRemaining: string } };
const isRejected = (tc: LoginCase): tc is Rejected => tc.expected.outcome === 'rejected';
const rememberLabel = (checked: boolean) => (checked ? 'coché' : 'décoché');

describeScenario(pool, () => {
  test.describe('Connexions acceptées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ loginPage, steps }) => {
          await steps.given('l’utilisateur est sur la page « Login Form »', () => loginPage.open());
          await steps.when(
            `il se connecte en tant que « ${tc.data.username} », « Remember me » ${rememberLabel(tc.data.rememberMe)}`,
            () => loginPage.login(tc.data),
          );
          await steps.then(`le message « ${tc.expected.message} » s’affiche`, () =>
            expect(loginPage.successMessage).toHaveText(tc.expected.message),
          );
          await steps.and('aucun message d’erreur n’est affiché', () => expect(loginPage.errorMessage).toBeHidden());
        });
      },
      (tc) => tc.expected.outcome === 'success',
    );
  });

  test.describe('Identifiants refusés', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ loginPage, steps }) => {
          await steps.given('l’utilisateur est sur la page « Login Form »', () => loginPage.open());
          await steps.when(`il tente de se connecter en tant que « ${tc.data.username} »`, () =>
            loginPage.login(tc.data),
          );
          await steps.then(`le message « ${tc.expected.message} » s’affiche`, () =>
            expect(loginPage.errorMessage).toHaveText(tc.expected.message),
          );
          await steps.and(`le compteur indique « ${tc.expected.attemptsRemaining} »`, () =>
            expect(loginPage.attemptsRemaining).toHaveText(tc.expected.attemptsRemaining),
          );
          await steps.and('aucun message de bienvenue n’est affiché', () =>
            expect(loginPage.successMessage).toBeHidden(),
          );
        });
      },
      isRejected,
    );
  });

  test.describe('Saisie incomplète', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ loginPage, steps }) => {
          await steps.given('l’utilisateur est sur la page « Login Form »', () => loginPage.open());
          await steps.when('il valide le formulaire sans le remplir entièrement', () => loginPage.login(tc.data));
          await steps.then(`le message « ${tc.expected.message} » s’affiche`, () =>
            expect(loginPage.errorMessage).toHaveText(tc.expected.message),
          );
        });
      },
      (tc) => tc.expected.outcome === 'invalid-input',
    );
  });
});
