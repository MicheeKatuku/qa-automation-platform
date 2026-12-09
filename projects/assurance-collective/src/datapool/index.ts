import path from 'node:path';
import { createDatapoolLoader } from '@qa/core';

/** Charge un datapool du dossier `datapool/` du projet (chemin relatif, ex. « web/connexion.datapool.json »). */
export const loadDatapool = createDatapoolLoader(path.resolve(__dirname, '../../datapool'));

export * from './schemas';
