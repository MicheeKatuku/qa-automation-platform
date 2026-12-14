import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { TableSelectionCase, TableSortCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const selection = loadDatapool('web/web-tables-selection.datapool.json', TableSelectionCase);
const sorting = loadDatapool('web/web-tables-sorting.datapool.json', TableSortCase);
type TableSelectionWithDatabase = TableSelectionCase & {
  data: TableSelectionCase['data'] & { database: NonNullable<TableSelectionCase['data']['database']> };
};
const hasDatabase = (tc: TableSelectionCase): tc is TableSelectionWithDatabase => tc.data.database !== undefined;

describeScenario(selection, () => {
  forEachCase(selection, (tc) => {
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
  }, (tc) => !hasDatabase(tc));
});

describeScenario(selection, () => {
  forEachCase(selection, (tc) => {
    test(caseTitle(tc), caseDetails(selection.scenario, tc), async ({ webTablesPage, sqliteData, steps }) => {
      await steps.given('l’utilisateur est sur la page « Web Tables »', () => webTablesPage.open());
      for (const criteria of tc.data.rows) {
        await steps.when(`il coche la ligne contenant « ${criteria.join(' » et « ')} »`, () =>
          webTablesPage.selectUser(...criteria),
        );
      }
      await steps.then(`l’identifiant affiché correspond à celui enregistré en base`, async () => {
        const databaseId = sqliteData.findEmployeeId(tc.data.database);
        expect(await webTablesPage.selectedUserIds()).toEqual([databaseId]);
        expect(tc.expected.selectedText).toBe(`Selected: ${databaseId}`);
      });
    });
  }, hasDatabase);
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
