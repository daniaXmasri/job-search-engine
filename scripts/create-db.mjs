import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync("data/jobs.db");

db.exec(`
  DROP TABLE IF EXISTS jobs;

  CREATE TABLE jobs (
    id            INTEGER PRIMARY KEY,
    job_id        TEXT,
    title         TEXT NOT NULL,
    company_name  TEXT,
    location      TEXT,
    description   TEXT,
    min_salary    REAL,
    max_salary    REAL,
    pay_period    TEXT,
    annual_min    REAL,
    annual_max    REAL,
    listed_time   INTEGER
  );
`);

const tables = db.prepare(
  "SELECT name FROM sqlite_master WHERE type = 'table'"
).all();

console.log("Tables:", tables);

db.close();