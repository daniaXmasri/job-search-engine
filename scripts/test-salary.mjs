import { toAnnual } from "../lib/salary.js";

console.log(toAnnual("35", "HOURLY"));
console.log(toAnnual("5000", "MONTHLY"));
console.log(toAnnual("2000", "WEEKLY"));
console.log(toAnnual("", "BIWEEKLY"));
console.log(toAnnual("50", ""));
console.log(toAnnual("2000", "BIWEEKLY"));
