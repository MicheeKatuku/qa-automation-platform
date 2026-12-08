import { expect, type ApiResponse } from '@qa/core';
import type { ProductListExpectation } from '../datapool/schemas';
import type { PracticeApi } from './practice-api';
import { ErrorSchema, ProductPageSchema, type ApiError, type Product, type ProductPage } from './schemas';

/**
 * Vérifications réutilisables, pilotées par la partie « expected » des datapools.
 * Elles vivent hors des tests pour que chaque spec reste une suite d'étapes lisibles.
 */

export interface ErrorExpectation {
  status: number;
  errorCode?: string | undefined;
  errorFields?: string[] | undefined;
}

/** Réponse d'erreur conforme : statut, contrat d'erreur, code et champs fautifs (ensemble exact). */
export function expectApiError(response: ApiResponse, expected: ErrorExpectation): void {
  expect(response).toHaveStatus(expected.status);
  expect(response.body).toMatchSchema(ErrorSchema);
  const { error } = response.body as ApiError;
  if (expected.errorCode) expect(error.code, 'code d’erreur').toBe(expected.errorCode);
  if (expected.errorFields) {
    const fields = (error.details ?? []).map((detail) => detail.field).sort();
    expect(fields, 'champs signalés en erreur').toEqual([...expected.errorFields].sort());
  }
}

function compare(a: Product, b: Product, field: 'price' | 'name' | 'rating'): number {
  return field === 'name' ? a.name.localeCompare(b.name) : a[field] - b[field];
}

/** Vérifie une page de produits par rapport aux attentes du datapool. */
export function expectProductPage(response: ApiResponse<ProductPage>, expected: ProductListExpectation): void {
  expect(response).toHaveStatus(expected.status);
  expect(response.body).toMatchSchema(ProductPageSchema);
  const page = response.body;

  if (expected.total !== undefined) {
    expect(page.total, 'total').toBe(expected.total);
    expect(response.headers['x-total-count'], 'en-tête X-Total-Count').toBe(String(expected.total));
  }
  if (expected.count !== undefined) expect(page.data, 'nombre d’éléments de la page').toHaveLength(expected.count);
  if (expected.firstSku !== undefined) expect(page.data[0]?.sku, 'premier SKU').toBe(expected.firstSku);

  const rule = expected.everyItem;
  if (rule) {
    for (const product of page.data) {
      const label = `produit ${product.sku}`;
      if (rule.category) expect(product.category, label).toBe(rule.category);
      if (rule.inStock !== undefined) expect(product.stock > 0, `${label} en stock`).toBe(rule.inStock);
      if (rule.minPrice !== undefined) expect(product.price, label).toBeGreaterThanOrEqual(rule.minPrice);
      if (rule.maxPrice !== undefined) expect(product.price, label).toBeLessThanOrEqual(rule.maxPrice);
      if (rule.nameContains) expect(product.name.toLowerCase(), label).toContain(rule.nameContains.toLowerCase());
    }
  }

  const sort = expected.sortedBy;
  if (sort) {
    const sign = sort.order === 'asc' ? 1 : -1;
    for (let i = 1; i < page.data.length; i += 1) {
      const [previous, current] = [page.data[i - 1] as Product, page.data[i] as Product];
      expect(
        sign * compare(previous, current, sort.field),
        `tri ${sort.field} ${sort.order} : ${previous.sku} puis ${current.sku}`,
      ).toBeLessThanOrEqual(0);
    }
  }
}

/** Parcourt toutes les pages d'une recherche : aucun produit répété, total atteint. */
export async function expectDistinctAcrossPages(
  api: PracticeApi,
  query: Record<string, string | number | boolean>,
  firstPage: ProductPage,
): Promise<void> {
  const seen = new Map<string, number>();
  for (let pageNumber = 1; pageNumber <= firstPage.totalPages; pageNumber += 1) {
    const response = pageNumber === 1 ? undefined : await api.listProducts({ ...query, page: pageNumber });
    if (response) expect(response).toHaveStatus(200);
    const page = response ? response.body : firstPage;
    for (const product of page.data) {
      expect(seen.has(product.sku), `${product.sku} déjà vu en page ${seen.get(product.sku)}`).toBe(false);
      seen.set(product.sku, pageNumber);
    }
  }
  expect(seen.size, 'produits distincts sur l’ensemble des pages').toBe(firstPage.total);
}
