import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

let dotenvLoaded = false;

/**
 * Charge les fichiers `.env` une seule fois par processus.
 *
 * On part du répertoire courant et on remonte jusqu'à la racine du monorepo (repérée par
 * `package-lock.json`). Le fichier le plus proche l'emporte ; les variables déjà présentes dans
 * `process.env` (celles injectées par la CI, par exemple) ne sont jamais écrasées.
 */
export function loadDotenv(startDir: string = process.cwd()): void {
  if (dotenvLoaded) return;
  dotenvLoaded = true;
  const files: string[] = [];
  let dir = path.resolve(startDir);
  for (;;) {
    const candidate = path.join(dir, '.env');
    if (fs.existsSync(candidate)) files.push(candidate);
    const isRepoRoot = fs.existsSync(path.join(dir, 'package-lock.json'));
    const parent = path.dirname(dir);
    if (isRepoRoot || parent === dir) break;
    dir = parent;
  }
  if (files.length > 0) dotenv.config({ path: files, quiet: true });
}

/**
 * Une variable « présente mais vide » est traitée comme absente, afin que sa valeur par défaut s'applique.
 * C'est la forme que prend un secret non défini dans les pipelines : chaîne vide sous GitHub Actions
 * ou GitLab, macro laissée telle quelle (« $(NOM) ») sous Azure Pipelines.
 */
function withoutBlankValues(keys: string[], source: NodeJS.ProcessEnv): Record<string, string> {
  const kept: Record<string, string> = {};
  for (const key of keys) {
    const value = source[key];
    if (value?.trim() && value !== `$(${key})`) kept[key] = value;
  }
  return kept;
}

/**
 * Déclare et valide un jeu de variables d'environnement avec Zod.
 * Une configuration invalide arrête l'exécution immédiatement, avec la liste des variables en cause :
 * mieux vaut un échec clair au démarrage qu'un test rouge pour une mauvaise raison.
 */
export function defineEnv<S extends z.ZodRawShape>(
  shape: S,
  source: NodeJS.ProcessEnv = process.env,
): Readonly<z.infer<z.ZodObject<S>>> {
  loadDotenv();
  const result = z.object(shape).safeParse(withoutBlankValues(Object.keys(shape), source));
  if (!result.success) {
    const lines = result.error.issues.map((issue) => `  • ${issue.path.join('.')} : ${issue.message}`);
    throw new Error(`Configuration d'environnement invalide :\n${lines.join('\n')}`);
  }
  return Object.freeze(result.data);
}

const coreShape = {
  /** all = une capture après chaque étape métier ; failure = seulement à l'étape qui échoue ; off = aucune. */
  STEP_SCREENSHOTS: z.enum(['all', 'failure', 'off']).default('all'),
  /** Capture pleine page après chaque étape (les captures d'échec sont toujours pleine page). */
  STEP_SCREENSHOT_FULL_PAGE: z.stringbool().default(false),
  /** Langue des mots-clés de steps dans les rapports : Étant donné / Quand / Alors… ou Given / When / Then… */
  STEP_LANGUAGE: z.enum(['fr', 'en']).default('fr'),
};

export type CoreEnv = Readonly<z.infer<z.ZodObject<typeof coreShape>>>;

let coreEnvCache: CoreEnv | undefined;

/** Variables d'environnement propres au harnais (évaluées paresseusement, une seule fois). */
export function getCoreEnv(): CoreEnv {
  coreEnvCache ??= defineEnv(coreShape);
  return coreEnvCache;
}
