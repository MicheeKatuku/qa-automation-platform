import { caseSchema, z } from '@qa/core';
import { AccountSchema } from '../support/accounts';

/**
 * Schémas des cas de test, un par famille de datapool.
 *
 * C'est le contrat entre les données (rédigées par l'agent « rédacteur de scénarios » ou par un analyste) et le
 * code (rédigé par l'agent « rédacteur de scripts ») : un champ mal orthographié ou une valeur hors domaine est
 * refusé au chargement, avec le chemin exact de l'erreur.
 */

/* ───────────────────────── Connexion (automatisé) ───────────────────────── */

const FormElementSchema = z
  .object({
    kind: z.enum(['champ', 'bouton', 'lien']),
    /** Libellé visible, tel qu'il s'affiche (apostrophes, espaces et astérisque tolérés). */
    name: z.string().min(1),
  })
  .strict();

export const ConnexionCase = caseSchema(
  z
    .object({
      /** Compte qui se connecte (src/support/accounts.ts). Absent : le cas ne saisit aucun identifiant. */
      account: AccountSchema.optional(),
      /** Texte d'essai saisi dans un champ, jamais un vrai mot de passe. */
      sample: z.string().min(1).optional(),
    })
    .strict(),
  z.discriminatedUnion('outcome', [
    /** Formulaire affiché : chaque élément attendu est visible. */
    z.object({ outcome: z.literal('form-displayed'), elements: z.array(FormElementSchema).min(1) }).strict(),
    /** Le mot de passe saisi n'est jamais lisible à l'écran. */
    z.object({ outcome: z.literal('password-masked'), inputType: z.literal('password') }).strict(),
    /** Page protégée ouverte sans session : renvoi vers la connexion, destination conservée dans l'adresse. */
    z.object({ outcome: z.literal('redirected-to-login'), returnParameter: z.string().min(1) }).strict(),
    /** Connexion acceptée : le membre arrive dans son espace. */
    z.object({ outcome: z.literal('member-space'), urlContains: z.string().min(1) }).strict(),
  ]),
);
export type ConnexionCase = z.infer<typeof ConnexionCase>;

/* ───────────────────── Navigation privée (automatisé) ───────────────────── */

/* Une trace écrite dans une fenêtre ne doit jamais être lisible depuis une autre. */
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

/* ───────────────────────── À automatiser ───────────────────────── */

/**
 * Cas spécifié mais pas encore automatisé : un cas de test « manuel » structuré, que l'agent qa-script-writer
 * convertira en schéma typé, Page Object et script, une fois les valeurs exactes relevées sur le portail.
 *
 * Un tel cas ne peut pas être activé : le schéma le refuse. On ne laisse donc jamais croire qu'un cas est
 * couvert alors qu'aucun script ne l'exécute ; il apparaît « ignoré » dans le rapport, avec ce qui manque.
 */
export const PendingCase = caseSchema(
  z
    .object({
      /** Situation de départ : page, état de la session, compte utilisé. */
      start: z.string().min(3),
      /** Actions de l'utilisateur, dans l'ordre. */
      actions: z.array(z.string().min(3)).min(1),
    })
    .strict(),
  z
    .object({
      /** Résultats observables attendus, en langage métier. */
      observable: z.array(z.string().min(3)).min(1),
      /** Ce qu'il faut relever sur le portail avant d'automatiser : libellés exacts, messages, seuils, adresses. */
      toConfirm: z.array(z.string().min(3)).default([]),
    })
    .strict(),
).refine((testCase) => !testCase.enabled, {
  path: ['enabled'],
  message: 'cas « à automatiser » : écrivez son schéma typé et son script avant de l’activer',
});
export type PendingCase = z.infer<typeof PendingCase>;
