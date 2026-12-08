import path from 'node:path';
import { createDatapoolLoader } from '@qa/core';

/** Charge un datapool du dossier `datapool/` du projet (chemin relatif, ex. « web/login.datapool.json »). */
export const loadDatapool = createDatapoolLoader(path.resolve(__dirname, '../../datapool'));

export * from './schemas';

/** Chemin absolu d'un fichier de données (pièce à téléverser…), relatif au dossier datapool/. */
export function datapoolFile(relativePath: string): string {
  return path.resolve(__dirname, '../../datapool', relativePath);
}
