import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { expectApiError, expectDistinctAcrossPages, expectProductPage } from '../../src/api/expectations';
import { ProductSchema, type ProductInput } from '../../src/api/schemas';
import { ApiProductAdminCase, ApiProductSearchCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const search = loadDatapool('api/products-search.datapool.json', ApiProductSearchCase);
const admin = loadDatapool('api/products-admin.datapool.json', ApiProductAdminCase);

describeScenario(search, () => {
  test.describe('Recherches valides', () => {
    forEachCase(
      search,
      (tc) => {
        test(caseTitle(tc), caseDetails(search.scenario, tc), async ({ practiceApi, steps }) => {
          const response = await steps.when(`le catalogue est interrogé avec ${JSON.stringify(tc.data.query)}`, () =>
            practiceApi.listProducts(tc.data.query),
          );
          await steps.then('la page de résultats respecte le contrat et les attentes du cas', () =>
            expectProductPage(response, tc.expected),
          );
        });
      },
      (tc) => tc.expected.status === 200 && !tc.expected.distinctAcrossPages,
    );
  });

  test.describe('Pagination', () => {
    forEachCase(
      search,
      (tc) => {
        test(caseTitle(tc), caseDetails(search.scenario, tc), async ({ practiceApi, steps }) => {
          const first = await steps.when('la première page est demandée', () =>
            practiceApi.listProducts(tc.data.query),
          );
          await steps.then('la première page est conforme', () => expectProductPage(first, tc.expected));
          await steps.and('les pages suivantes ne répètent aucun produit et le total est atteint', () =>
            expectDistinctAcrossPages(practiceApi, tc.data.query, first.body),
          );
        });
      },
      (tc) => tc.expected.distinctAcrossPages === true,
    );
  });

  test.describe('Paramètres invalides', () => {
    forEachCase(
      search,
      (tc) => {
        test(caseTitle(tc), caseDetails(search.scenario, tc), async ({ practiceApi, steps }) => {
          const response = await steps.when(`le catalogue est interrogé avec ${JSON.stringify(tc.data.query)}`, () =>
            practiceApi.listProducts(tc.data.query),
          );
          await steps.then(`la réponse est ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(response, tc.expected),
          );
        });
      },
      (tc) => tc.expected.status !== 200,
    );
  });
});

describeScenario(admin, () => {
  test.describe('Création acceptée', () => {
    forEachCase(
      admin,
      (tc) => {
        test(caseTitle(tc), caseDetails(admin.scenario, tc), async ({ actAs, steps }) => {
          const api = await steps.given(`l’acteur « ${tc.data.actor} » est authentifié`, () => actAs(tc.data.actor));
          const created = await steps.when('il crée le produit', () =>
            api.createProduct(tc.data.product as ProductInput),
          );
          await steps.then(
            `la réponse est ${tc.expected.status} avec les en-têtes ${tc.expected.headers?.join(', ')}`,
            () => {
              expect(created).toHaveStatus(tc.expected.status);
              expect(created.body).toMatchSchema(ProductSchema);
              expect(created.body).toMatchObject(tc.data.product);
              for (const header of tc.expected.headers ?? [])
                expect(created.headers, `en-tête ${header}`).toHaveProperty(header);
            },
          );
          await steps.and('le produit est relisible à l’adresse indiquée par Location', async () => {
            const reread = await api.getProduct(created.body.id);
            expect(reread).toHaveStatus(200);
            expect(created.headers['location']).toBe(`/api/products/${created.body.id}`);
            expect(reread.body).toEqual(created.body);
          });
        });
      },
      (tc) => tc.expected.status === 201,
    );
  });

  test.describe('Création refusée', () => {
    forEachCase(
      admin,
      (tc) => {
        test(caseTitle(tc), caseDetails(admin.scenario, tc), async ({ actAs, practiceApi, steps }) => {
          const api = await steps.given(`l’acteur « ${tc.data.actor} »`, () => actAs(tc.data.actor));
          const created = await steps.when('il tente de créer le produit', () =>
            api.createProduct(tc.data.product as ProductInput),
          );
          await steps.then(`la réponse est ${tc.expected.status} ${tc.expected.errorCode}`, () =>
            expectApiError(created, tc.expected),
          );
          await steps.and('le catalogue ne contient pas le produit refusé', async () => {
            const name = String(tc.data.product['name']);
            const found = await practiceApi.listProducts({ search: name });
            expect(found.body.data.filter((product) => product.name === name)).toEqual([]);
          });
        });
      },
      (tc) => tc.expected.status !== 201,
    );
  });
});
