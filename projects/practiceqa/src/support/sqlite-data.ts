import { DatabaseSync } from 'node:sqlite';

export interface EmployeeLookup {
  table: string;
  nameColumn: string;
  idColumn: string;
  employeeName: string;
}

export class SqliteData {
  private readonly database: DatabaseSync;

  constructor(databasePath: string) {
    this.database = new DatabaseSync(databasePath);
  }

  findEmployeeId(lookup: EmployeeLookup): string {
    const sql = `SELECT "${lookup.idColumn}" AS employeeId
      FROM "${lookup.table}"
      WHERE "${lookup.nameColumn}" = ?`;
    const row = this.database.prepare(sql).get(lookup.employeeName) as { employeeId: unknown } | undefined;
    if (!row) throw new Error(`Aucun employé trouvé en base pour « ${lookup.employeeName} »`);
    return String(row.employeeId);
  }

  close(): void {
    this.database.close();
  }
}
