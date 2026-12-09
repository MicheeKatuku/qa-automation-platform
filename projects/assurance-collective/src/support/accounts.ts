import { z } from '@qa/core';
import { env } from '../config/env';

/** Comptes membres utilisables par les datapools. Un datapool nomme un compte, jamais ses identifiants. */
export const AccountSchema = z.enum(['titulaire']);
export type Account = z.infer<typeof AccountSchema>;

export interface Credentials {
  username: string;
  password: string;
}

/**
 * Identifiants des comptes, lus dans l'environnement. Aucune valeur par défaut : ce sont des comptes réels,
 * pas des comptes de démonstration publics. Un compte non configuré vaut undefined ; la fixture
 * `credentialsOf` ignore alors le cas, avec la raison, au lieu de le faire échouer.
 */
export const accounts: Readonly<Record<Account, Credentials | undefined>> = Object.freeze({
  titulaire: env.AC_USERNAME && env.AC_PASSWORD ? { username: env.AC_USERNAME, password: env.AC_PASSWORD } : undefined,
});
