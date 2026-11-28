import { DatabaseSync } from "node:sqlite";

const TARGET = 200_000;
const db = new DatabaseSync("data/jobs.db");

const { total } = db.prepare("SELECT COUNT(*) AS total FROM jobs").get();
const needed = TARGET - total;

if (needed <= 0) {
  console.log("Already have", total, "jobs. Nothing to do.");
  process.exit(0);
}

const { minTime, maxTime } = db.prepare(
  "SELECT MIN(listed_time) AS minTime, MAX(listed_time) AS maxTime FROM jobs"
).get();

const getJob = db.prepare("SELECT * FROM jobs WHERE id = ?");
const insert = db.prepare(`
  INSERT INTO jobs (
    job_id, title, company_name, location, description,
    min_salary, max_salary, pay_period,
    annual_min, annual_max, listed_time
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

function vary(value, factor) {
  if (value === null) return null;
  return Math.round(value * factor * 100) / 100;
}

console.time("extend");
db.exec("BEGIN");

for (let i = 1; i <= needed; i++) {

  const randomId = 1 + Math.floor(Math.random() * total);
  const job = getJob.get(randomId);

  const factor = 0.9 + Math.random() * 0.2; 
  const newTime = minTime + Math.floor(Math.random() * (maxTime - minTime));

  insert.run(
    `SYN-${i}`,
    job.title,
    job.company_name,
    job.location,
    job.description,
    vary(job.min_salary, factor),
    vary(job.max_salary, factor),
    job.pay_period,
    vary(job.annual_min, factor),
    vary(job.annual_max, factor),
    newTime
  );
}

db.exec("COMMIT");
console.timeEnd("extend");

console.log(db.prepare("SELECT COUNT(*) AS total FROM jobs").get());
db.close();