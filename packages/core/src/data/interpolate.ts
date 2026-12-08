import { randomInt } from 'node:crypto';

/**
 * Jetons acceptés dans les valeurs texte d'un datapool :
 *
 *   ${env:NOM}            valeur de la variable d'environnement NOM (obligatoire)
 *   ${env:NOM:-défaut}    valeur de NOM, ou « défaut » si elle est absente
 *   ${uniq}               nombre unique de 6 chiffres (ex. pour un SKU ou un e-mail jetable)
 *   ${uniq:N}             nombre unique de N chiffres (3 à 12)
 *
 * Les secrets ne s'écrivent donc jamais dans les fichiers JSON : on y référence une variable,
 * fournie par le fichier .env en local et par le coffre de secrets en CI.
 */
const TOKEN = /\$\{(env|uniq)(?::([^}]*))?\}/g;
const issued = new Set<string>();

function uniqueDigits(length: number): string {
  if (!Number.isInteger(length) || length < 3 || length > 12) {
    throw new Error(`\${uniq:${length}} : la longueur doit être un entier entre 3 et 12`);
  }
  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const min = 10 ** (length - 1);
    const value = String(randomInt(min, Math.min(10 * min, 2 ** 48 - 1)));
    if (!issued.has(value)) {
      issued.add(value);
      return value;
    }
  }
  throw new Error(`Impossible de générer une valeur unique de ${length} chiffres`);
}

function resolveToken(kind: string, arg: string | undefined, where: string): string {
  if (kind === 'uniq') return uniqueDigits(arg ? Number(arg) : 6);
  const [name, fallback] = (arg ?? '').split(':-', 2) as [string, string | undefined];
  if (!name) throw new Error(`${where} : jeton \${env:...} sans nom de variable`);
  const value = process.env[name];
  // Vide ou macro Azure non résolue « $(NOM) » : la variable est considérée comme absente (cf. defineEnv).
  if (value?.trim() && value !== `$(${name})`) return value;
  if (fallback !== undefined) return fallback;
  throw new Error(`${where} : la variable d'environnement « ${name} » est requise (voir .env.example)`);
}

/** Remplace récursivement les jetons dans toutes les chaînes d'une structure JSON. */
export function interpolate<T>(value: T, where = 'datapool'): T {
  if (typeof value === 'string') {
    return value.replace(TOKEN, (_match, kind: string, arg: string | undefined) => resolveToken(kind, arg, where)) as T;
  }
  if (Array.isArray(value)) return (value as unknown[]).map((item, i) => interpolate(item, `${where}[${i}]`)) as T;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, interpolate(inner, `${where}.${key}`)]),
    ) as T;
  }
  return value;
}
