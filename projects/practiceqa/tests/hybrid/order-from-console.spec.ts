import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { OrderSchema, type Order } from '../../src/api/schemas';
import { HybridOrderCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('hybrid/order-from-console.datapool.json', HybridOrderCase);

describeScenario(pool, () => {
  forEachCase(pool, (tc) => {
    test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, practiceApiServer, apiConsolePage, steps }) => {
      await steps.given(`« ${tc.data.customer} » est connecté dans la console Web du site`, async () => {
        await apiConsolePage.open();
        await apiConsolePage.connect(practiceApiServer.port);
        await apiConsolePage.loginAs(tc.data.customer);
      });

      await steps.when(`il passe la commande ${JSON.stringify(tc.data.items)} depuis la console`, () =>
        apiConsolePage.send({ method: 'POST', path: '/api/orders', body: { items: tc.data.items } }),
      );

      const order = await steps.then(
        `la console affiche le statut ${tc.expected.consoleStatus} et un total de ${tc.expected.total}`,
        async () => {
          await expect(apiConsolePage.responseStatus).toHaveText(String(tc.expected.consoleStatus));
          const placed = await apiConsolePage.responseJson<Order>();
          expect(placed).toMatchSchema(OrderSchema);
          expect(placed.total).toBe(tc.expected.total);
          return placed;
        },
      );

      await steps.and(
        `l’API confirme que la commande appartient à « ${tc.data.customer} »`,
        async () => {
          const reread = await (await actAs(tc.data.customer)).getOrder(order.id);
          expect(reread).toHaveStatus(200);
          expect(reread.body).toEqual(order);
        },
        { screenshot: false },
      );

      await steps.but(
        `« ${tc.data.otherCustomer} » ne peut pas la consulter`,
        async () => {
          const denied = await (await actAs(tc.data.otherCustomer)).getOrder(order.id);
          expect(denied).toHaveStatus(tc.expected.otherCustomerStatus);
        },
        { screenshot: false },
      );
    });
  });
});
