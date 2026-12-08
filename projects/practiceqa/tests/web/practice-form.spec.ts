import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { PracticeFormCase, datapoolFile, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('web/practice-form.datapool.json', PracticeFormCase);

/** Le datapool référence les fichiers à téléverser par un chemin relatif au dossier datapool/. */
const withAbsolutePicture = (tc: PracticeFormCase) => ({
  ...tc.data,
  picture: tc.data.picture && datapoolFile(tc.data.picture),
});

describeScenario(pool, () => {
  test.describe('Inscriptions soumises', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceFormPage, steps }) => {
          await steps.given('l’utilisateur est sur le formulaire d’inscription', () => practiceFormPage.open());
          await steps.when(`il renseigne l’inscription de « ${tc.data.firstName} ${tc.data.lastName} »`, () =>
            practiceFormPage.fill(withAbsolutePicture(tc)),
          );
          await steps.and('il soumet le formulaire', () => practiceFormPage.submit());
          await steps.then('le récapitulatif reprend chaque valeur attendue', async () => {
            await expect(practiceFormPage.summary).toBeVisible();
            for (const [label, value] of Object.entries(tc.expected.summary)) {
              await expect(practiceFormPage.summaryValue(label), `récapitulatif « ${label} »`).toHaveText(value);
            }
          });
        });
      },
      (tc) => Object.keys(tc.expected.summary).length > 0,
    );
  });

  test.describe('Contrôles de saisie', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceFormPage, steps }) => {
          await steps.given('l’utilisateur est sur le formulaire d’inscription', () => practiceFormPage.open());
          await steps.when('il saisit une valeur mal formée puis soumet', async () => {
            await practiceFormPage.fill(withAbsolutePicture(tc));
            await practiceFormPage.submit();
          });
          await steps.then(`le navigateur signale les champs ${tc.expected.invalidFields.join(', ')}`, async () => {
            for (const field of tc.expected.invalidFields) {
              expect(await practiceFormPage.isInvalid(practiceFormPage[field]), `champ ${field} invalide`).toBe(true);
            }
          });
        });
      },
      (tc) => tc.expected.invalidFields.length > 0,
    );
  });
});
