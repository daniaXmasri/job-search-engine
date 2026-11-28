import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tokenize } from "../lib/tokenize.js";

const OUT = "data/index";
fs.mkdirSync(OUT, { recursive: true });

const db = new DatabaseSync("data/jobs.db", { readOnly: true });
const { n: N } = db.prepare("SELECT COUNT(*) AS n FROM jobs").get();

const docToId = new Uint32Array(N);
const annualMax = new Float64Array(N);

const titleIndex = new Map();
const descIndex = new Map();

function addTokens(index, text, doc) {
  for (const token of new Set(tokenize(text))) {
    let list = index.get(token);
    if (!list) {
      list = [];
      index.set(token, list);
    }
    list.push(doc);
  }
}

console.time("build");

const rows = db
  .prepare(`
    SELECT id, title, description, annual_max
    FROM jobs
    ORDER BY listed_time DESC, id
  `)
  .iterate();

let doc = 0;
for (const job of rows) {
  docToId[doc] = job.id;
  annualMax[doc] = job.annual_max ?? NaN; // NaN = لا يوجد راتب

  addTokens(titleIndex, job.title, doc);
  addTokens(descIndex, job.description, doc);

  doc++;
  if (doc % 20000 === 0) console.log(`  ${doc} / ${N}`);
}

console.timeEnd("build");

function save(index, name) {
  let total = 0;
  for (const list of index.values()) total += list.length;

  const postings = new Uint32Array(total);
  const vocab = {};
  let offset = 0;

  for (const [token, list] of index) {
    vocab[token] = [offset, list.length];
    postings.set(list, offset);
    offset += list.length;
  }

  fs.writeFileSync(`${OUT}/${name}.bin`, postings);
  fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(vocab));
  console.log(`${name}: ${index.size} words, ${total} entries`);
}

save(titleIndex, "title");
save(descIndex, "desc");
fs.writeFileSync(`${OUT}/docToId.bin`, docToId);
fs.writeFileSync(`${OUT}/annualMax.bin`, annualMax);

console.log("Done ✅");
db.close();