import { existsSync, readFileSync } from 'node:fs';
import type * as sqlite from 'node:sqlite';

export interface EmployeeLookup {
  table: string;
  nameColumn: string;
  idColumn: string;
  employeeName: string;
}

/*
 * Seules les valeurs passent en paramètre (?) : une table ou une colonne est forcément écrite dans la requête.
 * On la refuse donc si elle sort du format d'un identifiant SQL, même si le datapool l'a déjà validée.
 */
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

function identifier(name: string): string {
  if (!IDENTIFIER.test(name)) throw new Error(`Identifiant SQL refusé : « ${name} »`);
  return `"${name}"`;
}

/*
 * Node signale encore node:sqlite comme expérimental et l'annonce au premier chargement du module. Le charger ici,
 * à l'ouverture d'une base, limite l'avertissement aux workers qui exécutent réellement un cas UI / base de données.
 */
function sqliteModule(): typeof sqlite {
  return process.getBuiltinModule('node:sqlite');
}

/** Lecture d'une base SQLite pour les contrôles croisés UI / base de données. */
export class SqliteData {
  private readonly database: sqlite.DatabaseSync;

  private constructor(database: sqlite.DatabaseSync) {
    this.database = database;
  }

  /**
   * Ouvre un fichier SQLite existant, en lecture seule : un chemin erroné ne crée pas de base vide,
   * et le test ne peut rien modifier dans la base qu'il contrôle.
   */
  static openFile(databasePath: string): SqliteData {
    if (!existsSync(databasePath)) {
      throw new Error(`PQA_DATABASE_PATH désigne un fichier introuvable : ${databasePath}`);
    }
    return new SqliteData(new (sqliteModule().DatabaseSync)(databasePath, { readOnly: true }));
  }

  /** Crée une base en mémoire à partir d'un script SQL (la base de référence versionnée du projet). */
  static fromScript(scriptPath: string): SqliteData {
    const database = new (sqliteModule().DatabaseSync)(':memory:');
    database.exec(readFileSync(scriptPath, 'utf8'));
    return new SqliteData(database);
  }

  /** Identifiant de l'employé portant ce nom. Exactement une ligne doit correspondre, sinon le contrôle n'a pas de sens. */
  findEmployeeId(lookup: EmployeeLookup): string {
    const sql =
      `SELECT ${identifier(lookup.idColumn)} AS employeeId FROM ${identifier(lookup.table)} ` +
      `WHERE ${identifier(lookup.nameColumn)} = ?`;
    const rows = this.database.prepare(sql).all(lookup.employeeName) as { employeeId: unknown }[];
    const [row] = rows;
    if (rows.length !== 1 || !row) {
      throw new Error(`« ${lookup.employeeName} » : ${rows.length} ligne(s) dans ${lookup.table}, une seule attendue`);
    }
    return String(row.employeeId);
  }

  close(): void {
    this.database.close();
  }
}
