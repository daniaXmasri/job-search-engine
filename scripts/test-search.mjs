import { DatabaseSync } from "node:sqlite";
import { search } from "../lib/search-engine.js";

const db = new DatabaseSync("data/jobs.db", { readOnly: true });
const getJob = db.prepare(
  "SELECT title, max_salary, pay_period, annual_max, listed_time FROM jobs WHERE id = ?"
);

function show(query, options = {}) {
  const r = search(query, options);
  console.log(`\n🔎 "${query}" ${JSON.stringify(options)}`);
  console.log(`   total: ${r.total} | in title: ${r.titleMatches} | ${r.tookMs}ms`);

  for (const id of r.ids.slice(0, 5)) {
    const j = getJob.get(id);
    const date = new Date(j.listed_time).toISOString().slice(0, 10);
    console.log(`   - ${j.title} | ${j.max_salary ?? "-"} ${j.pay_period ?? ""} | ${date}`);
  }
}

show("c# developer");          
show("c# developer");          
show("c++");
show("c# developer", { minSalary: 60000 });