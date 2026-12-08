/**
 * Masquage des secrets dans tout ce qui part vers les rapports (pièces jointes Allure, paramètres, logs).
 * Un rapport de test circule beaucoup — CI, tickets, messageries : il ne doit jamais contenir un mot de passe,
 * un jeton ou une clé d'API en clair.
 */
export const MASK = '••••••';

const sensitiveKeyPatterns: RegExp[] = [
  /pass(word|wd)?$/i,
  /secret/i,
  /token/i,
  /authorization/i,
  /api[-_]?key/i,
  /^x-[\w-]*key$/i,
  /cookie/i,
  /credential/i,
  /session/i,
];

/** Ajoute des motifs de clés sensibles propres à un projet (ex. /^iban$/i). */
export function registerSensitiveKeys(...patterns: RegExp[]): void {
  sensitiveKeyPatterns.push(...patterns);
}

export function isSensitiveKey(key: string): boolean {
  return sensitiveKeyPatterns.some((pattern) => pattern.test(key));
}

/** Copie profonde d'une valeur où toute propriété dont le nom est sensible est remplacée par un masque. */
export function maskDeep<T>(value: T, depth = 0): T {
  if (depth > 20 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return (value as unknown[]).map((item) => maskDeep(item, depth + 1)) as T;
  const out: Record<string, unknown> = {};
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    out[key] = isSensitiveKey(key) && inner !== undefined && inner !== '' ? MASK : maskDeep(inner, depth + 1);
  }
  return out as T;
}

/** Masque les en-têtes HTTP sensibles (Authorization, Cookie, x-*-key…). */
export function maskHeaders(headers: Record<string, string> | undefined): Record<string, string> {
  if (!headers) return {};
  return Object.fromEntries(Object.entries(headers).map(([key, val]) => [key, isSensitiveKey(key) ? MASK : val]));
}
