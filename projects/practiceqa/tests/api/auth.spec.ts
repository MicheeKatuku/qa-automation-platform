import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { expectApiError } from '../../src/api/expectations';
import { LoginResponseSchema, UserSchema } from '../../src/api/schemas';
import { ApiAuthCase, loadDatapool, type RawBodyAuthCase } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('api/auth.datapool.json', ApiAuthCase);

const hasRawBody = (tc: ApiAuthCase): tc is RawBodyAuthCase => tc.data.rawBody !== undefined;

describeScenario(pool, () => {
  test.describe('Connexions acceptées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceApi, steps }) => {
          const login = await steps.when(`« ${tc.data.username} » se connecte`, () =>
            practiceApi.login({ username: tc.data.username, password: tc.data.password }),
          );
          const session = await steps.then('un jeton Bearer conforme au contrat est délivré', () => {
            expect(login).toHaveStatus(tc.expected.status);
            expect(login.body).toMatchSchema(LoginResponseSchema);
            return login.body;
          });
          await steps.and(`l’utilisateur a le rôle « ${tc.expected.role} »`, () =>
            expect(session.user.role).toBe(tc.expected.role),
          );
          await steps.and('le jeton est accepté par /api/auth/me', async () => {
            const me = await practiceApi.withToken(session.token).me();
            expect(me).toHaveStatus(200);
            expect(me.body).toMatchSchema(UserSchema);
            expect(me.body).toEqual(session.user);
          });
        });
      },
      (tc: { expected: { status: number } }) => tc.expected.status === 200,
    );
  });

  test.describe('Connexions refusées', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceApi, steps }) => {
          const login = await steps.when(`une connexion est tentée pour « ${tc.data.username} »`, () =>
            practiceApi.login({ username: tc.data.username, password: tc.data.password }),
          );
          await steps.then(`la réponse est ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(login, tc.expected),
          );
        });
      },
      (tc) => tc.expected.status !== 200 && !hasRawBody(tc),
    );
  });

  test.describe('Corps de requête invalide', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceApi, steps }) => {
          const login = await steps.when(`un corps « ${tc.data.contentType} » non conforme est envoyé`, () =>
            practiceApi.loginWithRawBody(tc.data.rawBody, tc.data.contentType),
          );
          await steps.then(`la réponse est ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(login, tc.expected),
          );
        });
      },
      hasRawBody,
    );
  });
});
