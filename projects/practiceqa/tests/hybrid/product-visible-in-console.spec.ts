import { caseDetails, caseTitle, describeScenario, forEachCase } from '@qa/core';
import { ProductSchema, type Product, type ProductPage } from '../../src/api/schemas';
import { HybridProductCase, loadDatapool } from '../../src/datapool';
import { expect, test } from '../../src/fixtures';

const pool = loadDatapool('hybrid/product-visible-in-console.datapool.json', HybridProductCase);

describeScenario(pool, () => {
  forEachCase(pool, (tc) => {
    test(
      caseTitle(tc),
      caseDetails(pool.scenario, tc),
      async ({ actAs, practiceApi, practiceApiServer, apiConsolePage, steps }) => {
        const product = await steps.given(
          `l’administrateur a créé le produit « ${tc.data.product.name} » par l’API`,
          async () => {
            const created = await (await actAs('admin')).createProduct(tc.data.product);
            expect(created).toHaveStatus(201);
            expect(created.body).toMatchSchema(ProductSchema);
            return created.body;
          },
          { screenshot: false },
        );

        await steps.when('l’utilisateur ouvre la console du site et la connecte au serveur d’API', async () => {
          await apiConsolePage.open();
          await apiConsolePage.connect(practiceApiServer.port);
        });

        await steps.and('il recherche le produit par son nom depuis la console', () =>
          apiConsolePage.send({ method: 'GET', path: `/api/products?search=${encodeURIComponent(product.name)}` }),
        );

        await steps.then(`la console affiche le statut ${tc.expected.consoleStatus} et le produit créé`, async () => {
          await expect(apiConsolePage.responseStatus).toHaveText(String(tc.expected.consoleStatus));
          const page = await apiConsolePage.responseJson<ProductPage>();
          expect(page.total).toBe(tc.expected.total);
          expect(page.data.map((item: Product) => item.sku)).toEqual([product.sku]);
        });

        await steps.and(
          'l’API confirme le même produit par son identifiant',
          async () => {
            const reread = await practiceApi.getProduct(product.id);
            expect(reread).toHaveStatus(200);
            expect(reread.body).toEqual(product);
          },
          { screenshot: false },
        );
      },
    );
  });
});
