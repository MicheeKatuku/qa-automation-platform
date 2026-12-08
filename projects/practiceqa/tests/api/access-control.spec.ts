import { caseDetails, caseTitle, describeScenario, forEachCase, type z } from '@qa/core';
import { expectApiError } from '../../src/api/expectations';
import { OrderSchema, UserListSchema, UserSchema } from '../../src/api/schemas';
import { ApiAccessCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('api/access-control.datapool.json', ApiAccessCase);

const contracts: Record<'user-list' | 'order' | 'user', z.ZodType> = {
  'user-list': UserListSchema,
  order: OrderSchema,
  user: UserSchema,
};

describeScenario(pool, () => {
  test.describe('Accès autorisés', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`l’acteur « ${tc.data.actor} »`, () => actAs(tc.data.actor));
          const response = await steps.when(`il appelle ${tc.data.request.method} ${tc.data.request.path}`, () =>
            api.raw(tc.data.request.method, tc.data.request.path),
          );
          await steps.then(
            `la réponse est ${tc.expected.status} et respecte le contrat « ${tc.expected.contract} »`,
            () => {
              expect(response).toHaveStatus(tc.expected.status);
              expect(response.body).toMatchSchema(contracts[tc.expected.contract ?? 'user']);
            },
          );
        });
      },
      (tc) => tc.expected.status < 400,
    );
  });

  test.describe('Accès refusés', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`l’acteur « ${tc.data.actor} »`, () => actAs(tc.data.actor));
          const response = await steps.when(`il appelle ${tc.data.request.method} ${tc.data.request.path}`, () =>
            api.raw(tc.data.request.method, tc.data.request.path),
          );
          await steps.then(`l’accès est refusé : ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(response, tc.expected),
          );
        });
      },
      (tc) => tc.expected.status >= 400,
    );
  });
});
