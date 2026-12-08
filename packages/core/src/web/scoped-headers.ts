import type { BrowserContext } from '@playwright/test';

/**
 * Ajoute des en-têtes (clé d'accès, jeton…) uniquement aux requêtes destinées à une origine donnée.
 *
 * À préférer à `use.extraHTTPHeaders` pour tout secret : extraHTTPHeaders est envoyé à TOUS les
 * domaines contactés par la page (CDN, analytics, services tiers), ce qui revient à divulguer le secret.
 */
export async function scopeHeadersToOrigin(
  context: BrowserContext,
  origin: string,
  headers: Record<string, string>,
): Promise<void> {
  const target = new URL(origin).origin;
  await context.route(
    (url) => url.origin === target,
    async (route) => {
      await route.continue({ headers: { ...(await route.request().allHeaders()), ...headers } });
    },
  );
}
