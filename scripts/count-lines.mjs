import fs from "node:fs";
import readline from "node:readline";

const stream = fs.createReadStream("data/postings.csv", { encoding: "utf8" });
const rl = readline.createInterface({ input: stream });

let lines = 0;

rl.on("line", () => {
  lines++;
});

rl.on("close", () => {
  console.log("Total lines:", lines);
})