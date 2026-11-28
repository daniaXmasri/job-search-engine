import { tokenize } from "../lib/tokenize.js";

const jobs = [
  { id: 1, title: "C# Developer" },
  { id: 2, title: "C++ Engineer" },
  { id: 3, title: "Senior C# Engineer" },
];

const index = new Map();

for (const job of jobs) {
  const tokens = new Set(tokenize(job.title));

  for (const token of tokens) {
    if (!index.has(token)) {
      index.set(token, []);
    }
    index.get(token).push(job.id);
  }
}

console.log(index);

function intersect(a, b) {
  const setB = new Set(b);
  return a.filter((id) => setB.has(id));
}

console.log(intersect(index.get("c#"), index.get("engineer"))); 
console.log(intersect(index.get("c#"), index.get("developer"))); 