import { caseSchema, z } from '@qa/core';
import { CategorySchema } from '../api/schemas';

/**
 * Schémas des cas de test, un par datapool.
 *
 * C'est le contrat entre les données (rédigées par l'agent « rédacteur de scénarios » ou par un
 * analyste) et le code (rédigé par l'agent « rédacteur de scripts ») : un champ mal orthographié
 * ou une valeur hors domaine est refusé au chargement, avec le chemin exact de l'erreur.
 */

const ActorSchema = z.enum(['admin', 'ravi', 'meera', 'anonymous', 'invalid-token']);
export type Actor = z.infer<typeof ActorSchema>;
const HttpStatus = z.number().int().min(100).max(599);

/* ───────────────────────────── Web ───────────────────────────── */

export const LoginCase = caseSchema(
  z.object({ username: z.string(), password: z.string(), rememberMe: z.boolean().default(false) }).strict(),
  z.discriminatedUnion('outcome', [
    /** Connexion acceptée : message de bienvenue. */
    z.object({ outcome: z.literal('success'), message: z.string().min(1) }).strict(),
    /** Identifiants refusés : message d'erreur et compteur de tentatives restantes. */
    z
      .object({ outcome: z.literal('rejected'), message: z.string().min(1), attemptsRemaining: z.string().min(1) })
      .strict(),
    /** Saisie incomplète : message de validation, sans consommer de tentative. */
    z.object({ outcome: z.literal('invalid-input'), message: z.string().min(1) }).strict(),
  ]),
);
export type LoginCase = z.infer<typeof LoginCase>;

/* Navigation privée : une trace écrite dans une fenêtre ne doit jamais être lisible depuis une autre. */
export const PrivateBrowsingCase = caseSchema(
  z
    .object({
      /** Trace déposée par le site : stockage local, cookie persistant ou base IndexedDB. */
      trace: z.enum(['localStorage', 'cookie', 'indexedDB']),
      /** after-close : recherchée après fermeture de la fenêtre ; concurrent : depuis une fenêtre ouverte en même temps. */
      window: z.enum(['after-close', 'concurrent']),
      /** Valeur écrite, unique par exécution (jeton ${uniq}). */
      marker: z.string().min(3),
    })
    .strict(),
  /** Ce que lit l'autre fenêtre : null = aucune trace (seule valeur admise en navigation privée). */
  z.object({ traceInOtherWindow: z.null() }).strict(),
);
export type PrivateBrowsingCase = z.infer<typeof PrivateBrowsingCase>;

const StudentSchema = z
  .object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().optional(),
    gender: z.enum(['male', 'female', 'other']),
    mobile: z.string(),
    dateOfBirth: z.iso.date().optional(),
    subjects: z.array(z.string()).optional(),
    hobbies: z.array(z.enum(['reading', 'music', 'sports'])).optional(),
    picture: z.string().optional(),
    address: z.string().optional(),
    state: z.string().optional(),
    city: z.string().optional(),
  })
  .strict();

export const PracticeFormCase = caseSchema(
  StudentSchema,
  z
    .object({
      /** Valeurs attendues dans le récapitulatif, par libellé (« Name », « Email »…). */
      summary: z.record(z.string(), z.string()).default({}),
      /** Champs que le navigateur doit signaler comme invalides. */
      invalidFields: z.array(z.enum(['email'])).default([]),
    })
    .strict(),
);
export type PracticeFormCase = z.infer<typeof PracticeFormCase>;

export const TableSelectionCase = caseSchema(
  z
    .object({
      /** Chaque entrée désigne une ligne par un ou plusieurs textes qu'elle doit contenir. */
      rows: z.array(z.array(z.string()).min(1)).min(1),
    })
    .strict(),
  z.object({ selectedText: z.string() }).strict(),
);
export type TableSelectionCase = z.infer<typeof TableSelectionCase>;

export const TableSortCase = caseSchema(
  z
    .object({ column: z.enum(['id', 'customer', 'amount', 'date', 'status']), clicks: z.number().int().min(1).max(3) })
    .strict(),
  z.object({ summary: z.string(), firstOrderIds: z.array(z.string()).min(1) }).strict(),
);
export type TableSortCase = z.infer<typeof TableSortCase>;

/* ───────────────────────────── API ───────────────────────────── */

/** Cas d'authentification envoyant un corps brut (non JSON ou JSON invalide). */
export type RawBodyAuthCase = ApiAuthCase & { data: { rawBody: string; contentType: string } };

/** Cas d'expiration : connexion sur un serveur dédié aux jetons de courte durée, puis refus du jeton expiré. */
export type TokenExpiryAuthCase = ApiAuthCase & { data: { username: string; password: string; tokenTtl: number } };

export const ApiAuthCase = caseSchema(
  z
    .object({
      username: z.string().optional(),
      password: z.string().optional(),
      /** Corps brut envoyé tel quel (cas de corps non JSON ou mal formé). */
      rawBody: z.string().optional(),
      contentType: z.string().optional(),
      /**
       * Durée de vie des jetons, en secondes, d'un serveur démarré pour ce seul cas. Le test attend
       * l'expiration réelle : au-delà de 10 s, il deviendrait lent sans rien prouver de plus.
       */
      tokenTtl: z.number().int().min(1).max(10).optional(),
    })
    .strict(),
  z
    .object({
      status: HttpStatus,
      role: z.enum(['admin', 'customer']).optional(),
      errorCode: z.string().optional(),
    })
    .strict(),
);
export type ApiAuthCase = z.infer<typeof ApiAuthCase>;

export const ProductListExpectation = z
  .object({
    status: HttpStatus,
    total: z.number().int().optional(),
    count: z.number().int().optional(),
    firstSku: z.string().optional(),
    everyItem: z
      .object({
        category: CategorySchema.optional(),
        inStock: z.boolean().optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        nameContains: z.string().optional(),
      })
      .strict()
      .optional(),
    sortedBy: z
      .object({ field: z.enum(['price', 'name', 'rating']), order: z.enum(['asc', 'desc']) })
      .strict()
      .optional(),
    /** Parcourt toutes les pages : aucun produit ne doit apparaître deux fois, et le total doit être atteint. */
    distinctAcrossPages: z.boolean().optional(),
    errorCode: z.string().optional(),
    errorFields: z.array(z.string()).optional(),
  })
  .strict();
export type ProductListExpectation = z.infer<typeof ProductListExpectation>;

export const ApiProductSearchCase = caseSchema(
  z.object({ query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])) }).strict(),
  ProductListExpectation,
);
export type ApiProductSearchCase = z.infer<typeof ApiProductSearchCase>;

export const ApiProductAdminCase = caseSchema(
  z.object({ actor: ActorSchema, product: z.record(z.string(), z.unknown()) }).strict(),
  z
    .object({
      status: HttpStatus,
      errorCode: z.string().optional(),
      errorFields: z.array(z.string()).optional(),
      /** En-têtes qui doivent être présents dans la réponse (ex. location, etag). */
      headers: z.array(z.string()).optional(),
    })
    .strict(),
);
export type ApiProductAdminCase = z.infer<typeof ApiProductAdminCase>;

export const ApiAccessCase = caseSchema(
  z
    .object({
      actor: ActorSchema,
      request: z.object({ method: z.enum(['GET']), path: z.string().startsWith('/api/') }).strict(),
    })
    .strict(),
  z
    .object({
      status: HttpStatus,
      errorCode: z.string().optional(),
      /** Contrat que doit respecter le corps d'une réponse réussie. */
      contract: z.enum(['user-list', 'order', 'user']).optional(),
    })
    .strict(),
);
export type ApiAccessCase = z.infer<typeof ApiAccessCase>;

const OrderLineSchema = z.object({ productId: z.number().int(), quantity: z.number().int() }).strict();

export const ApiOrderCase = caseSchema(
  z
    .object({
      actor: ActorSchema,
      items: z.array(OrderLineSchema),
      idempotencyKey: z.string().optional(),
      /** Rejoue la même requête : avec une clé d'idempotence, la réponse doit être identique. */
      replay: z.boolean().default(false),
    })
    .strict(),
  z
    .object({
      status: HttpStatus,
      errorCode: z.string().optional(),
      errorFields: z.array(z.string()).optional(),
      total: z.number().optional(),
    })
    .strict(),
);
export type ApiOrderCase = z.infer<typeof ApiOrderCase>;

/* ─────────────────────────── Hybride ─────────────────────────── */

export const HybridProductCase = caseSchema(
  z
    .object({
      product: z
        .object({
          sku: z.string(),
          name: z.string(),
          category: CategorySchema,
          price: z.number(),
          stock: z.number().int(),
        })
        .strict(),
    })
    .strict(),
  z.object({ consoleStatus: HttpStatus, total: z.number().int() }).strict(),
);
export type HybridProductCase = z.infer<typeof HybridProductCase>;

export const HybridOrderCase = caseSchema(
  z
    .object({
      customer: z.enum(['ravi', 'meera']),
      otherCustomer: z.enum(['ravi', 'meera']),
      items: z.array(OrderLineSchema).min(1),
    })
    .strict(),
  z.object({ consoleStatus: HttpStatus, total: z.number(), otherCustomerStatus: HttpStatus }).strict(),
);
export type HybridOrderCase = z.infer<typeof HybridOrderCase>;
