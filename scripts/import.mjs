import fs from "node:fs";
import { parse } from "csv-parse";
import { DatabaseSync } from "node:sqlite";
import { toAnnual } from "../lib/salary.js";

const db = new DatabaseSync("data/jobs.db");


const insert = db.prepare(`
  INSERT INTO jobs (
    job_id, title, company_name, location, description,
    min_salary, max_salary, pay_period,
    annual_min, annual_max, listed_time
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const parser = fs
  .createReadStream("data/postings.csv")
  .pipe(parse({ columns: true }));

console.time("import");
db.exec("BEGIN");

let count = 0;

for await (const job of parser) {
  const minRaw = job.min_salary || job.med_salary;
  const maxRaw = job.max_salary || job.med_salary;

  insert.run(
    job.job_id,
    job.title,
    job.company_name,
    job.location,
    job.description,
    parseFloat(minRaw) || null,
    parseFloat(maxRaw) || null,
    job.pay_period || null,
    toAnnual(minRaw, job.pay_period),
    toAnnual(maxRaw, job.pay_period),
    parseInt(job.listed_time) || null
  );

  count++;
}

db.exec("COMMIT");
console.timeEnd("import");

console.log("Imported:", count);
console.log(
  db.prepare("SELECT COUNT(*) AS n FROM jobs WHERE annual_max IS NOT NULL").get()
);

db.close();