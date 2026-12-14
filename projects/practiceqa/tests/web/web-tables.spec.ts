import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { TableSelectionCase, TableSortCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const selection = loadDatapool('web/web-tables-selection.datapool.json', TableSelectionCase);
const sorting = loadDatapool('web/web-tables-sorting.datapool.json', TableSortCase);

/** Cas dont l'identifiant affiché est aussi contrôlé en base : ils portent un bloc `data.database`. */
type TableSelectionWithDatabase = TableSelectionCase & {
  data: TableSelectionCase['data'] & { database: NonNullable<TableSelectionCase['data']['database']> };
};
const hasDatabase = (tc: TableSelectionCase): tc is TableSelectionWithDatabase => tc.data.database !== undefined;

/*
 * Un seul describeScenario par datapool : c'est lui qui vérifie, en fin de collecte, que chaque cas a été déclaré.
 * Les deux groupes se partagent les cas grâce à des filtres complémentaires (avec ou sans bloc `database`).
 */
describeScenario(selection, () => {
  forEachCase(
    selection,
    (tc) => {
      test(caseTitle(tc), caseDetails(selection.scenario, tc), async ({ webTablesPage, steps }) => {
        await steps.given('l’utilisateur est sur la page « Web Tables »', () => webTablesPage.open());
        for (const criteria of tc.data.rows) {
          await steps.when(`il coche la ligne contenant « ${criteria.join(' » et « ')} »`, () =>
            webTablesPage.selectUser(...criteria),
          );
        }
        await steps.then(`le récapitulatif affiche « ${tc.expected.selectedText} »`, () =>
          expect(webTablesPage.selectedUsers).toHaveText(tc.expected.selectedText),
        );
      });
    },
    (tc) => !hasDatabase(tc),
  );

  test.describe('Contrôle croisé avec la base de données', () => {
    forEachCase(
      selection,
      (tc) => {
        test(caseTitle(tc), caseDetails(selection.scenario, tc), async ({ webTablesPage, sqliteData, steps }) => {
          const { database } = tc.data;
          await steps.given('l’utilisateur est sur la page « Web Tables »', () => webTablesPage.open());
          for (const criteria of tc.data.rows) {
            await steps.when(`il coche la ligne contenant « ${criteria.join(' » et « ')} »`, () =>
              webTablesPage.selectUser(...criteria),
            );
          }
          /* L'assertion Web attend la mise à jour du récapitulatif : la lecture qui suit porte sur un texte stable. */
          await steps.then(`le récapitulatif affiche « ${tc.expected.selectedText} »`, () =>
            expect(webTablesPage.selectedUsers).toHaveText(tc.expected.selectedText),
          );
          await steps.and(`l’identifiant lu en base pour « ${database.employeeName} » est celui affiché`, async () => {
            const databaseId = sqliteData.findEmployeeId(database);
            expect(await webTablesPage.selectedUserIds(), `${database.table}.${database.idColumn}`).toEqual([
              databaseId,
            ]);
          });
        });
      },
      hasDatabase,
    );
  });
});

describeScenario(sorting, () => {
  forEachCase(sorting, (tc) => {
    test(caseTitle(tc), caseDetails(sorting.scenario, tc), async ({ webTablesPage, steps }) => {
      await steps.given('l’utilisateur est sur la page « Web Tables »', () => webTablesPage.open());
      await steps.when(`il clique ${tc.data.clicks} fois sur l’en-tête « ${tc.data.column} »`, () =>
        webTablesPage.sortBy(tc.data.column, tc.data.clicks),
      );
      await steps.then(`l’état du tri indique « ${tc.expected.summary} »`, () =>
        expect(webTablesPage.sortSummary).toHaveText(tc.expected.summary),
      );
      await steps.and(`la première page commence par ${tc.expected.firstOrderIds.join(', ')}`, async () => {
        const ids = await webTablesPage.visibleOrderIds();
        expect(ids.slice(0, tc.expected.firstOrderIds.length)).toEqual(tc.expected.firstOrderIds);
      });
    });
  });
});
