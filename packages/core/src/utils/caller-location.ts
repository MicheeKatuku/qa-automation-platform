import path from 'node:path';

export interface SourceLocation {
  file: string;
  line: number;
  column: number;
}

const HARNESS_DIR = path.resolve(__dirname, '..');

/**
 * Retrouve l'emplacement (fichier:ligne) du code appelant, hors du harnais lui-même.
 * Les étapes affichées dans le rapport Playwright pointent ainsi vers la ligne du test,
 * pas vers l'intérieur de @qa/core.
 */
export function callerLocation(): SourceLocation | undefined {
  const stack = new Error().stack?.split('\n').slice(1) ?? [];
  for (const frame of stack) {
    const match = /\(?((?:[A-Za-z]:)?[^():]+):(\d+):(\d+)\)?$/.exec(frame.trim());
    if (!match) continue;
    const [, file, line, column] = match;
    if (!file || file.startsWith('node:') || file.includes('node_modules')) continue;
    if (path.resolve(file).startsWith(HARNESS_DIR)) continue;
    return { file, line: Number(line), column: Number(column) };
  }
  return undefined;
}
