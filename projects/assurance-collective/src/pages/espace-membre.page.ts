import { env } from '../config/env';
import { escapeRegExp } from '../support/text';
import { PortailPage } from './portail-page';

/**
 * Espace membre de l'assurance collective — iac.secureweb.inalco.com/HCMWPN10/memberspace/.
 *
 * Volontairement minimal : seule l'adresse est connue (relevée dans la redirection de connexion). Menus,
 * rubriques (« Mes contrats », « Documents et formulaires »…) et bouton de déconnexion seront ajoutés ici par
 * l'agent qa-script-writer, après exploration connectée (graine tests/agents/seed-connecte.spec.ts).
 */
export class EspaceMembrePage extends PortailPage {
  protected readonly path = env.AC_PORTAL_URL;

  /** Toute adresse de l'espace membre. */
  readonly urlPattern = new RegExp(`^${escapeRegExp(env.AC_PORTAL_URL)}`);

  /** Adresse de la rubrique « Documents et formulaires » d'un contrat (lien profond relevé dans fromURI). */
  documentsUrl(contractId: string): string {
    return new URL(`mycontracts/${encodeURIComponent(contractId)}/documentsandforms`, env.AC_PORTAL_URL).href;
  }
}
