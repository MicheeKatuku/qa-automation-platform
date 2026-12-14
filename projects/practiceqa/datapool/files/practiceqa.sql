-- Base de référence des contrôles croisés UI / base de données (cas TC-TABLE-SEL-004).
--
-- Elle reproduit le tableau « Users » de la page Web Tables, relevé sur le site le 2026-12-14.
-- Sans PQA_DATABASE_PATH, la fixture sqliteData la recrée en mémoire pour chaque test : la CI et chaque
-- poste interrogent ainsi la même base, et un écart entre l'écran et cette référence fait échouer le cas.
-- Pour interroger une autre base (copie d'un environnement réel…), définir PQA_DATABASE_PATH : le fichier
-- est alors ouvert en lecture seule et ce script n'est pas utilisé.

CREATE TABLE employees (
  employee_id TEXT PRIMARY KEY,
  team        TEXT NOT NULL,
  name        TEXT NOT NULL,
  location    TEXT NOT NULL
);

INSERT INTO employees (employee_id, team, name, location) VALUES
  ('EMP-1041', 'QA Engineering', 'Ananya Iyer',    'Noida'),
  ('EMP-1042', 'Development',    'Rohan Mehta',    'Pune'),
  ('EMP-1043', 'QA Engineering', 'Farah Siddiqui', 'Bengaluru'),
  ('EMP-1044', 'DevOps',         'Vikram Rao',     'Noida'),
  ('EMP-1045', 'Development',    'Meera Kulkarni', 'Hyderabad'),
  ('EMP-1046', 'QA Engineering', 'Arjun Nair',     'Pune');
