import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { interpolate } from './interpolate';
import { registerCase } from './case-registry';

/**
 * Un datapool = un scénario + N cas de test.
 *
 * Chaque cas devient un test Playwright indépendant : s'il échoue, les cas suivants s'exécutent
 * quand même, et chacun peut tourner en parallèle sur un worker différent.
 */
export const SeveritySchema = z.enum(['blocker', 'critical', 'normal', 'minor', 'trivial']);
export const LayerSchema = z.enum(['web', 'api', 'hybrid']);
export const TagSchema = z
  .string()
  .regex(/^@[a-z0-9][\w-]*$/i, 'un tag commence par « @ » et ne contient ni espace ni ponctuation');

export const ScenarioSchema = z
  .object({
    id: z.string().regex(/^SC-[A-Z0-9-]+$/, 'format attendu : SC-XXX-...'),
    title: z.string().min(3),
    epic: z.string().min(2),
    feature: z.string().min(2),
    story: z.string().optional(),
    layer: LayerSchema,
    owner: z.string().optional(),
    description: z.string().optional(),
    /** Fichier de spécification (Gherkin) dont provient le scénario, pour la traçabilité. */
    specification: z.string().optional(),
    tags: z.array(TagSchema).default([]),
  })
  .strict();

export type Scenario = z.infer<typeof ScenarioSchema>;

const baseCaseShape = {
  id: z.string().regex(/^TC-[A-Z0-9-]+$/, 'format attendu : TC-XXX-NNN'),
  title: z.string().min(3),
  description: z.string().optional(),
  severity: SeveritySchema.default('normal'),
  tags: z.array(TagSchema).default([]),
  /** false = le cas reste visible dans le rapport, mais marqué « ignoré » avec sa raison. */
  enabled: z.boolean().default(true),
  skipReason: z.string().optional(),
  /** Lien vers une anomalie connue (ticket), affiché dans Allure. */
  issue: z.string().optional(),
};

/** Construit le schéma d'un cas de test à partir du schéma de ses données et de son résultat attendu. */
export function caseSchema<D extends z.ZodType, E extends z.ZodType>(data: D, expected: E) {
  return z.object({ ...baseCaseShape, data, expected }).strict();
}

/** Forme commune à tous les cas, quel que soit le datapool. */
export interface BaseCase {
  id: string;
  title: string;
  description?: string | undefined;
  severity: z.infer<typeof SeveritySchema>;
  tags: string[];
  enabled: boolean;
  skipReason?: string | undefined;
  issue?: string | undefined;
  data: unknown;
  expected: unknown;
}

export interface Datapool<C extends BaseCase> {
  readonly scenario: Scenario;
  readonly cases: readonly C[];
  readonly file: string;
}

function formatIssues(error: z.ZodError): string {
  return error.issues.map((issue) => `  • ${issue.path.join('.') || '(racine)'} : ${issue.message}`).join('\n');
}

/**
 * Crée un chargeur de datapools relatif à un dossier racine (celui du projet de test).
 * Le fichier est lu, ses jetons ${...} résolus, puis il est validé : un datapool mal formé
 * fait échouer le chargement avec un message précis, avant même le lancement des tests.
 */
export function createDatapoolLoader(rootDir: string) {
  return function loadDatapool<S extends z.ZodType<BaseCase>>(
    relativePath: string,
    schemaOfCase: S,
  ): Datapool<z.infer<S>> {
    const file = path.resolve(rootDir, relativePath);
    let raw: unknown;
    try {
      raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      throw new Error(`Datapool illisible : ${file}\n${(error as Error).message}`, { cause: error });
    }
    if (raw && typeof raw === 'object' && '$schema' in raw) delete (raw as Record<string, unknown>)['$schema'];

    const parsed = z
      .object({ scenario: ScenarioSchema, cases: z.array(schemaOfCase).min(1, 'au moins un cas de test') })
      .strict()
      .safeParse(interpolate(raw, path.basename(file)));
    if (!parsed.success) {
      throw new Error(`Datapool invalide : ${file}\n${formatIssues(parsed.error)}`);
    }

    const { scenario, cases } = parsed.data;
    const seen = new Set<string>();
    for (const testCase of cases) {
      if (seen.has(testCase.id)) throw new Error(`Datapool ${file} : identifiant de cas en double « ${testCase.id} »`);
      seen.add(testCase.id);
      registerCase({ scenario, testCase, file });
    }
    return Object.freeze({ scenario, cases: Object.freeze(cases), file });
  };
}
