import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

/*
 * Racine du paquet @qa/core (dist/utils → racine). Les cadres situés dessous appartiennent au harnais, qu'ils
 * pointent vers dist/*.js ou, via les source maps, vers src/*.ts.
 */
const HARNESS_ROOT = path.resolve(__dirname, '..', '..');

/** Fin d'un cadre de pile : « :ligne:colonne », suivi d'une parenthèse fermante si le cadre nomme une fonction. */
const POSITION = /:(\d+):(\d+)\)?$/;

/**
 * Extrait l'emplacement d'un cadre de pile V8, sous ses deux formes :
 *   at fonction (C:\dossier\git (2)\fichier.ts:12:5)
 *   at C:\dossier\git (2)\fichier.ts:12:5
 * Le chemin peut contenir des espaces et des parenthèses : on le délimite par la position finale et par le
 * premier « ( » qui suit le nom de la fonction, jamais par une liste de caractères interdits.
 */
export function parseStackFrame(frame: string): SourceLocation | undefined {
  const text = frame.trim().replace(/^at\s+/, '');
  const position = POSITION.exec(text);
  if (!position) return undefined;
  const [suffix, line, column] = position;
  let file = text.slice(0, text.length - suffix.length);
  if (suffix.endsWith(')')) {
    const open = file.indexOf(' (');
    if (open === -1) return undefined;
    file = file.slice(open + 2);
  }
  // Cadres sans fichier réel : eval, code natif, promesses internes.
  if (!file || file.startsWith('eval at ') || file.includes('<anonymous>')) return undefined;
  if (file.startsWith('file://')) file = fileURLToPath(file);
  return { file, line: Number(line), column: Number(column) };
}

/**
 * Retrouve l'emplacement (fichier:ligne) du code appelant, hors du harnais lui-même.
 * Les étapes affichées dans le rapport Playwright pointent ainsi vers la ligne du test,
 * pas vers l'intérieur de @qa/core.
 */
export function callerLocation(): SourceLocation | undefined {
  const stack = new Error().stack?.split('\n').slice(1) ?? [];
  for (const frame of stack) {
    const location = parseStackFrame(frame);
    if (!location) continue;
    const { file } = location;
    if (file.startsWith('node:') || file.includes('node_modules')) continue;
    if (path.resolve(file).startsWith(HARNESS_ROOT + path.sep)) continue;
    return location;
  }
  return undefined;
}
