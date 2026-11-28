import { DatabaseSync } from "node:sqlite";
import path from "node:path";

let db = null;

function getDb() {
  if (!db) {
    db = new DatabaseSync(path.join(process.cwd(), "data", "jobs.db"), { readOnly: true });
  }
  return db;
}

export function getJobsByIds(ids) {
  if (ids.length === 0) return [];

  const placeholders = ids.map(() => "?").join(", "); // "?, ?, ?"

  const rows = getDb()
    .prepare(`
      SELECT id, title, company_name, location,
             min_salary, max_salary, pay_period,
             annual_min, annual_max, listed_time
      FROM jobs
      WHERE id IN (${placeholders})
    `)
    .all(...ids);

  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id));
}