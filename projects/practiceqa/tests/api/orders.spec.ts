import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { expectApiError } from '../../src/api/expectations';
import { OrderSchema } from '../../src/api/schemas';
import { ApiOrderCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('api/orders.datapool.json', ApiOrderCase);

describeScenario(pool, () => {
  test.describe('Commandes acceptées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`le client « ${tc.data.actor} » est authentifié`, () => actAs(tc.data.actor));
          const placed = await steps.when(`il commande ${JSON.stringify(tc.data.items)}`, () =>
            api.placeOrder(tc.data.items, tc.data.idempotencyKey),
          );
          const order = await steps.then('la commande est créée et conforme au contrat', () => {
            expect(placed).toHaveStatus(tc.expected.status);
            expect(placed.body).toMatchSchema(OrderSchema);
            return placed.body;
          });
          await steps.and(`le total vaut ${tc.expected.total} (Σ quantité × prix unitaire)`, () => {
            const recomputed = order.items.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0);
            expect(order.total, 'total calculé par le serveur').toBe(recomputed);
            expect(order.total, 'total attendu par le datapool').toBe(tc.expected.total);
          });
          await steps.and('la commande appartient bien au client et est relisible', async () => {
            const reread = await api.getOrder(order.id);
            expect(reread).toHaveStatus(200);
            expect(reread.body).toEqual(order);
          });
        });
      },
      (tc) => tc.expected.status === 201 && !tc.data.replay,
    );
  });

  test.describe('Idempotence', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`le client « ${tc.data.actor} » est authentifié`, () => actAs(tc.data.actor));
          const first = await steps.when('il passe la commande avec une clé d’idempotence', () =>
            api.placeOrder(tc.data.items, tc.data.idempotencyKey),
          );
          const second = await steps.and('il rejoue exactement la même requête', () =>
            api.placeOrder(tc.data.items, tc.data.idempotencyKey),
          );
          await steps.then('la seconde réponse est un rejeu de la première, sans nouvelle commande', async () => {
            expect(first).toHaveStatus(tc.expected.status);
            expect(second).toHaveStatus(tc.expected.status);
            expect(second.headers['idempotent-replayed']).toBe('true');
            expect(second.body).toEqual(first.body);
            const orders = await api.listOrders();
            expect(orders.body.data.filter((order) => order.id === first.body.id)).toHaveLength(1);
          });
          await steps.and(`le total vaut ${tc.expected.total}`, () => expect(first.body.total).toBe(tc.expected.total));
        });
      },
      (tc) => tc.data.replay,
    );
  });

  test.describe('Commandes refusées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`l’acteur « ${tc.data.actor} »`, () => actAs(tc.data.actor));
          const placed = await steps.when(`il tente de commander ${JSON.stringify(tc.data.items)}`, () =>
            api.placeOrder(tc.data.items, tc.data.idempotencyKey),
          );
          await steps.then(`la réponse est ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(placed, tc.expected),
          );
        });
      },
      (tc) => tc.expected.status !== 201,
    );
  });
});
