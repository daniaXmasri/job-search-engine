import { DatabaseSync } from "node:sqlite";
import { tokenize } from "../lib/tokenize.js";

const db = new DatabaseSync("data/jobs.db", { readOnly: true });

console.time("build index");

const titleIndex = new Map();

for (const job of db.prepare("SELECT id, title FROM jobs").iterate()) {
  for (const token of new Set(tokenize(job.title))) {
    if (!titleIndex.has(token)) titleIndex.set(token, []);
    titleIndex.get(token).push(job.id);
  }
}

console.timeEnd("build index");
console.log("Unique words:", titleIndex.size);

function intersect(a, b) {
  const setB = new Set(b);
  return a.filter((id) => setB.has(id));
}

const vocabulary = [...titleIndex.keys()];

function union(lists) {
  const set = new Set();
  for (const list of lists) {
    for (const id of list) set.add(id);
  }
  return [...set];
}

function prefixIds(prefix) {
  const words = vocabulary.filter((word) => word.startsWith(prefix));
  return union(words.map((word) => titleIndex.get(word)));
}

function searchTitles(query) {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  const last = tokens.pop(); 

  let result = prefixIds(last);

  for (const token of tokens) {
    result = intersect(result, titleIndex.get(token) ?? []);
  }

  return result;
}

for (const query of ["C# d", "C# dev", "C# developer"]) {
  console.time(query);
  const ids = searchTitles(query);
  console.timeEnd(query);
  console.log("  Found:", ids.length);
}