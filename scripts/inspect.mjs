import fs from "node:fs";
import { parse } from "csv-parse";

const parser = fs
  .createReadStream("data/postings.csv")
  .pipe(parse({ columns: true }));

let rows = 0;
const payPeriods = {};

for await (const job of parser) {
  rows++;

  if (rows === 1) {
    console.log("First job:", job.title, "|", job.max_salary, job.pay_period);
  }

  const period = job.pay_period || "(empty)";
  payPeriods[period] = (payPeriods[period] || 0) + 1;
}

console.log("Total jobs:", rows);
console.log(payPeriods);