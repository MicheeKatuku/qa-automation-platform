import { BROWSER_NAMES, defineEnv, parseBrowsers, z } from '@qa/core';

/**
 * Configuration du projet, lue depuis l'environnement (fichier .env en local, variables/secrets en CI).
 * Toute valeur invalide arrête le lancement avec un message explicite.
 */
export const env = defineEnv({
  /** Application Web sous test. */
  BASE_URL: z.url().default('https://www.practiceqaautomation.com'),

  /**
   * Clé « x-pqa-key » exigée par le site pour les agents IA automatisés (voir /agent-access).
   * Facultative pour vos propres scripts Playwright. Si elle est fournie, elle n'est envoyée
   * qu'au domaine du site, jamais aux services tiers.
   */
  PQA_KEY: z.string().min(8).optional(),

  /**
   * Fichier SQLite interrogé par les contrôles croisés UI / base de données, ouvert en lecture seule.
   * Facultatif : sans lui, ces tests chargent en mémoire la base de référence datapool/files/practiceqa.sql.
   */
  PQA_DATABASE_PATH: z.string().min(1).optional(),

  /**
   * URL d'une Practice API déjà démarrée et partagée. Si absente (cas par défaut), chaque worker
   * démarre son propre serveur local sur un port libre : isolation totale en parallèle.
   */
  PRACTICE_API_URL: z.url().optional(),
  /** buggy = le serveur active ses 8 anomalies cachées (les tests doivent les détecter). */
  PRACTICE_API_MODE: z.enum(['clean', 'buggy']).default('clean'),
  /* Comptes de démonstration de la Practice API. Valeurs publiques par défaut, surchargeables
     pour un environnement réel : on ne code jamais un mot de passe dans un test ou un datapool. */
  PRACTICE_API_ADMIN_PASSWORD: z.string().default('Admin@123'),
  PRACTICE_API_RAVI_PASSWORD: z.string().default('Ravi@123'),
  PRACTICE_API_MEERA_PASSWORD: z.string().default('Meera@123'),

  /**
   * Navigateurs des tests Web : edge, chromium, firefox, safari (alias : webkit, msedge), séparés par des virgules.
   * Ils s'exécutent toujours dans l'ordre de priorité (Edge d'abord), quel que soit l'ordre de saisie.
   * Safari est piloté par WebKit, son moteur : Playwright ne pilote pas Safari.app.
   */
  BROWSERS: z
    .string()
    .default('edge')
    .transform((value, ctx) => {
      try {
        return parseBrowsers(value);
      } catch (error) {
        ctx.addIssue({ code: 'custom', message: (error as Error).message });
        return z.NEVER;
      }
    })
    .pipe(z.array(z.enum(BROWSER_NAMES)).min(1, 'au moins un navigateur')),
  /** Navigation privée (InPrivate, incognito, privatebrowsing) : activée par défaut, à ne désactiver que pour un diagnostic. */
  PRIVATE_BROWSING: z.stringbool().default(true),
  /** Binaire Chromium déjà installé sur la machine (postes verrouillés, images CI personnalisées). Sans effet sur Edge. */
  CHROMIUM_EXECUTABLE_PATH: z.string().optional(),
  HEADLESS: z.stringbool().default(true),
  /** Vidéo des tests : conservée seulement en cas d'échec par défaut (coûteuse en temps et en stockage). */
  VIDEO: z.enum(['off', 'on', 'retain-on-failure', 'on-first-retry']).default('retain-on-failure'),
  /** Traces Playwright (DOM, réseau, console) : la meilleure preuve pour diagnostiquer un échec. */
  TRACE: z.enum(['off', 'on', 'retain-on-failure', 'retain-on-first-failure', 'on-first-retry']).optional(),

  WORKERS: z
    .string()
    .regex(/^\d+%?$/, 'nombre de workers (ex. 4) ou pourcentage des cœurs (ex. 50%)')
    /* Playwright exige un nombre, ou une chaîne en « % » : « 4 » lu dans l'environnement devient 4. */
    .transform((value) => (value.endsWith('%') ? value : Number(value)))
    .optional(),
  RETRIES: z.coerce.number().int().min(0).max(3).optional(),
  /** Active les cas de démonstration d'échec (tag @demo-failure), exclus par défaut. */
  DEMO_FAILURES: z.stringbool().default(false),
  /** Conserver allure-results entre deux commandes pour un rapport cumulé (vidé par défaut à chaque campagne). */
  KEEP_ALLURE_RESULTS: z.stringbool().default(false),
  CI: z.stringbool().default(false),
});
