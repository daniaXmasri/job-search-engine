import fs from "node:fs";
import path from "node:path";
import { tokenize } from "./tokenize.js";

const DIR = path.join(process.cwd(), "data", "index");

function readTyped(file, Type) {
    const buf = fs.readFileSync(path.join(DIR, file));
    return new Type(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
}

function loadPart(name) {
    const postings = readTyped(`${name}.bin`, Uint32Array);
    const json = JSON.parse(fs.readFileSync(path.join(DIR, `${name}.json`), "utf8"));
    const vocab = new Map(Object.entries(json));
    const words = [...vocab.keys()].sort(); // للبحث بالبدايات لاحقاً

    return { postings, vocab, words };
}

export function docsFor(part, word) {
    const entry = part.vocab.get(word);
    if (!entry) return new Uint32Array(0);

    const [offset, length] = entry;
    return part.postings.subarray(offset, offset + length);
}

let engine = null;

export function getEngine() {
    if (!engine) {
        console.time("load index");
        engine = {
            title: loadPart("title"),
            desc: loadPart("desc"),
            docToId: readTyped("docToId.bin", Uint32Array),
            annualMax: readTyped("annualMax.bin", Float64Array),
        };
        console.timeEnd("load index");
    }
    return engine;
}


function lowerBound(words, prefix) {
    let lo = 0;
    let hi = words.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1; 
        if (words[mid] < prefix) lo = mid + 1;
        else hi = mid;
    }
    return lo;
}

function expand(part, token, isPrefix) {
    if (!isPrefix) return part.vocab.has(token) ? [token] : [];

    const result = [];
    for (let i = lowerBound(part.words, token); i < part.words.length; i++) {
        if (!part.words[i].startsWith(token)) break;
        result.push(part.words[i]);
    }
    return result;
}

export function search(query, { minSalary = 0, limit = 20, offset = 0 } = {}) {
    const start = performance.now();
    const engine = getEngine();
    const N = engine.docToId.length;

    const MAX_TOKENS = 10;
    const tokens = [...new Set(tokenize(query))].slice(0, MAX_TOKENS);
    if (tokens.length === 0) return { total: 0, titleMatches: 0, ids: [], tookMs: 0 };

    const hits = new Uint8Array(N);      // كم كلمة وُجدت في الوظيفة (عنوان أو وصف)
    const titleHits = new Uint8Array(N); // كم كلمة وُجدت في العنوان

    tokens.forEach((token, i) => {
        const isLast = i === tokens.length - 1;

        const seen = new Uint8Array(N);
        const seenTitle = new Uint8Array(N);

        for (const word of expand(engine.title, token, isLast)) {
            for (const doc of docsFor(engine.title, word)) {
                if (!seenTitle[doc]) { seenTitle[doc] = 1; titleHits[doc]++; }
                if (!seen[doc]) { seen[doc] = 1; hits[doc]++; }
            }
        }

        for (const word of expand(engine.desc, token, isLast && token.length >= 3)) {
            for (const doc of docsFor(engine.desc, word)) {
                if (!seen[doc]) { seen[doc] = 1; hits[doc]++; }
            }
        }
    });

    const k = tokens.length;
    const inTitle = [];
    const inDesc = [];

    for (let doc = 0; doc < N; doc++) {
        if (hits[doc] !== k) continue;

        const salary = engine.annualMax[doc];
        if (minSalary > 0 && !Number.isNaN(salary) && salary < minSalary) continue;

        if (titleHits[doc] === k) inTitle.push(doc);
        else inDesc.push(doc);
    }

    const ordered = inTitle.concat(inDesc);

    return {
        total: ordered.length,
        titleMatches: inTitle.length,
        ids: ordered.slice(offset, offset + limit).map((doc) => engine.docToId[doc]),
        tookMs: Math.round((performance.now() - start) * 10) / 10,
    };
}