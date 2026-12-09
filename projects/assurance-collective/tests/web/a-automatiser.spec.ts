import { describeScenario, forEachCase } from '@qa/core';
import { PendingCase, loadDatapool } from '../../src/datapool';

/**
 * Scénarios spécifiés, pas encore automatisés.
 *
 * Chaque cas apparaît « ignoré » dans le rapport, avec sa raison : la couverture visée est visible dès la
 * première campagne, et l'écart entre ce qui est spécifié et ce qui est exécuté se lit d'un coup d'œil.
 * Automatiser un scénario, c'est retirer son datapool de cette liste et lui écrire sa propre spec
 * (prompt /automatiser-scenario) : schéma typé, Page Object, script.
 */
const backlog = [
  'web/connexion-refusee.datapool.json',
  'web/session.datapool.json',
  'web/contrats.datapool.json',
  'web/documents.datapool.json',
  'web/garanties.datapool.json',
  'web/reclamations.datapool.json',
  'web/profil.datapool.json',
  'web/transverse.datapool.json',
].map((file) => loadDatapool(file, PendingCase));

for (const pool of backlog) {
  describeScenario(pool, () => {
    forEachCase(pool, (tc) => {
      /* Inatteignable : le schéma PendingCase refuse un cas activé. Garde-fou si le schéma venait à changer. */
      throw new Error(`${tc.id} est activé mais n’a pas de script : automatisez-le avant de l’activer.`);
    });
  });
}
