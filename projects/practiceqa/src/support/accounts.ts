import { env } from '../config/env';
import type { Credentials } from '../api/practice-api';

/** Comptes de la Practice API. Les mots de passe viennent de l'environnement (valeurs publiques par défaut). */
export const accounts: Record<'admin' | 'ravi' | 'meera', Credentials> = {
  admin: { username: 'admin', password: env.PRACTICE_API_ADMIN_PASSWORD },
  ravi: { username: 'ravi', password: env.PRACTICE_API_RAVI_PASSWORD },
  meera: { username: 'meera', password: env.PRACTICE_API_MEERA_PASSWORD },
};
