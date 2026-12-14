import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { expectApiError } from '../../src/api/expectations';
import { LoginResponseSchema, UserSchema } from '../../src/api/schemas';
import { ApiAuthCase, loadDatapool, type RawBodyAuthCase, type TokenExpiryAuthCase } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('api/auth.datapool.json', ApiAuthCase);

const hasRawBody = (tc: ApiAuthCase): tc is RawBodyAuthCase => tc.data.rawBody !== undefined;
const hasTokenTtl = (tc: ApiAuthCase): tc is TokenExpiryAuthCase => tc.data.tokenTtl !== undefined;

/** Délai accordé au-delà de la durée de vie du jeton : cadence des interrogations, machine de CI chargée. */
const EXPIRY_MARGIN_MS = 2_000;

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
      (tc) => tc.expected.status === 200,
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
      (tc) => tc.expected.status !== 200 && !hasRawBody(tc) && !hasTokenTtl(tc),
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

  test.describe('Expiration du jeton', () => {
    forEachCase(
      pool,
      (tc) => {
        test(caseTitle(tc), caseDetails(pool.scenario, tc), async ({ practiceApiWithTokenTtl, steps }) => {
          const ttl = tc.data.tokenTtl;
          const practiceApi = await steps.given(`une Practice API dont les jetons vivent ${ttl} s`, () =>
            practiceApiWithTokenTtl(ttl),
          );
          const login = await steps.when(`« ${tc.data.username} » se connecte`, () =>
            practiceApi.login({ username: tc.data.username, password: tc.data.password }),
          );
          const session = await steps.then(`un jeton valable ${ttl} s est délivré`, () => {
            expect(login).toHaveStatus(200);
            expect(login.body).toMatchSchema(LoginResponseSchema);
            expect(login.body.expiresIn, 'durée de vie annoncée, en secondes').toBe(ttl);
            return practiceApi.withToken(login.body.token);
          });
          await steps.and('le jeton est accepté par /api/auth/me tant qu’il est valide', async () => {
            expect(await session.me()).toHaveStatus(200);
          });
          /*
           * Pas d'attente fixe : on interroge /api/auth/me jusqu'au refus, dans un délai borné. Statut et code sont
           * vérifiés sur la même réponse, car le serveur oublie le jeton dès ce premier refus : un appel de plus
           * répondrait 401 INVALID_TOKEN. Avec l'anomalie B7, le jeton reste accepté et le délai s'épuise.
           */
          await steps.and(
            `/api/auth/me le refuse une fois sa durée de vie écoulée : ${tc.expected.status} ${tc.expected.errorCode}`,
            () =>
              expect(async () => expectApiError(await session.me(), tc.expected)).toPass({
                timeout: ttl * 1_000 + EXPIRY_MARGIN_MS,
                intervals: [250],
              }),
          );
        });
      },
      hasTokenTtl,
    );
  });
});
