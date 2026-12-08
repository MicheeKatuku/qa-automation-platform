import { expect as baseExpect } from '@playwright/test';
import type { z } from 'zod';
import type { ApiResponse } from './api-client';

function preview(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return text && text.length > 1_500 ? `${text.slice(0, 1_500)}…` : String(text);
}

/**
 * `expect` enrichi de deux assertions orientées API :
 *
 *   await expect(response).toHaveStatus(201);
 *   expect(response.body).toMatchSchema(ProductSchema);   // test de contrat (Zod)
 *
 * Les messages d'échec contiennent le corps de la réponse ou la liste précise des écarts au contrat :
 * on comprend l'échec depuis le rapport, sans relancer le test.
 */
export const expect = baseExpect.extend({
  toHaveStatus(response: ApiResponse, expected: number) {
    const pass = response.status === expected;
    return {
      pass,
      name: 'toHaveStatus',
      expected,
      actual: response.status,
      message: () =>
        pass
          ? `${response.method} ${response.url} : statut ${expected} non attendu`
          : `${response.method} ${response.url}\nStatut attendu : ${expected}\nStatut reçu    : ${response.status}\nCorps :\n${preview(response.body)}`,
    };
  },

  toMatchSchema(received: unknown, schema: z.ZodType) {
    const result = schema.safeParse(received);
    const issues = result.success
      ? []
      : result.error.issues.map((issue) => `  • ${issue.path.join('.') || '(racine)'} : ${issue.message}`);
    return {
      pass: result.success,
      name: 'toMatchSchema',
      expected: 'conforme au contrat',
      actual: received,
      message: () =>
        result.success
          ? 'La valeur respecte le contrat, alors que ce n’était pas attendu'
          : `La réponse ne respecte pas le contrat :\n${issues.join('\n')}\nValeur reçue :\n${preview(received)}`,
    };
  },
});
