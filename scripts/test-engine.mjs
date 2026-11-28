import { getEngine, docsFor } from "../lib/search-engine.js";

const engine = getEngine();

const inTitle = docsFor(engine.title, "c#");
const inDesc = docsFor(engine.desc, "c#");

console.log("c# in titles:", inTitle.length);
console.log("c# in descriptions:", inDesc.length);
console.log("Newest 3 docs:", inTitle.subarray(0, 3));
console.log("Their real ids:", [...inTitle.subarray(0, 3)].map((d) => engine.docToId[d]));

getEngine();