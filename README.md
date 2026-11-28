# Job Search Engine

A fast, relevant job search over **200,000 job postings**, built with **Next.js** and a search engine written in **pure JavaScript** (custom inverted index — no search libraries).

> Send a text → the API returns matching jobs, ranked and filtered.

## Features

- **Instant search while typing** — the last word is treated as a prefix (`C# dev` already finds `C# Developer`).
- **`C#` ≠ `C++` ≠ `C`** — a custom tokenizer keeps `#` and `+` as part of the word.
- **Title first** — jobs with all query words in the title come first; jobs that only mention them in the description come after.
- **Newest first** — inside each group, the most recent jobs are on top.
- **Salary filter in yearly terms** — `$35/hour` is converted to `$72,800/year`, so it passes a `$60,000` minimum.
- **Jobs without a salary are always shown**, even when a salary filter is set.

## Requirements

- Node.js **22.5+** (uses the built-in `node:sqlite`)
- The dataset `postings.csv` from Kaggle: [LinkedIn Job Postings](https://www.kaggle.com/datasets/arshkon/linkedin-job-postings)

## Getting started

```bash
npm install

# 1. Put the dataset here:
#    data/postings.csv

# 2. Build the database and the search index (~2–3 minutes, one time only)
npm run setup

# 3. Start the server
npm run dev
```

Open http://localhost:3000 for the UI, or call the API directly.

`npm run setup` runs four scripts in order:

| Script | What it does |
|---|---|
| `scripts/create-db.mjs` | Creates `data/jobs.db` (SQLite) and the `jobs` table |
| `scripts/import.mjs` | Imports the 123,849 real postings and converts salaries to yearly |
| `scripts/extend.mjs` | Adds 76,151 realistic synthetic postings → **200,000 rows** |
| `scripts/build-index.mjs` | Builds the inverted index and saves it to `data/index/` |

## API

```
GET /api/search?q=<text>&minSalary=<number>&page=<n>&limit=<n>
```

| Param | Default | Description |
|---|---|---|
| `q` | — | Search text |
| `minSalary` | `0` | Minimum **yearly** salary in USD |
| `page` | `1` | Page number |
| `limit` | `20` | Results per page (max `50`) |

> ⚠️ URL-encode the query: `C#` must be sent as `C%23`, otherwise the browser treats `#` as a fragment and the server only receives `C`.

**Example**

```
/api/search?q=c%23%20developer&minSalary=60000
```

```json
{
  "query": "c# developer",
  "minSalary": 60000,
  "page": 1,
  "limit": 20,
  "total": 1118,
  "titleMatches": 44,
  "tookMs": 4.4,
  "jobs": [
    {
      "id": 91578,
      "title": "C#.NET Developer",
      "company_name": "Open Systems Technologies",
      "location": "New York, NY",
      "max_salary": 65,
      "pay_period": "HOURLY",
      "annual_max": 135200,
      "listed_at": "2024-04-19T15:21:50.000Z"
    }
  ]
}
```

## How it works

### 1. Tokenizer — `lib/tokenize.js`

```js
text.toLowerCase().match(/[\p{L}\p{N}]+[#+]*/gu)
```

A naive `split(/[^a-z0-9]+/)` turns both `C#` and `C++` into `c`, so a search for `C#` would return `C++` jobs. Allowing a trailing `#`/`+` keeps them distinct:

```
"Senior C#/.NET Developer"  →  ["senior", "c#", "net", "developer"]
"C++ Engineer"              →  ["c++", "engineer"]
```

### 2. Inverted index — `scripts/build-index.mjs`

For every word, the index stores the list of jobs that contain it — one index for **titles**, one for **descriptions**.

- **Newest-first numbering:** jobs are numbered by `listed_time DESC` before indexing (`doc 0` = newest). Every posting list is therefore already sorted by date, so "newest first" costs nothing at query time.
- **Compact storage:** all lists are stored in one `Uint32Array` (57.5M entries ≈ 230 MB) plus a vocabulary of `word → [offset, length]`. Building takes about a minute; the server only **loads** the files (~1–2 s).

### 3. Search — `lib/search-engine.js`

1. Tokenize the query (deduplicated, max 10 words).
2. The **last word is a prefix**: a binary search over the sorted vocabulary finds every word that starts with it (`dev` → `developer`, `development`, `devops`…). In descriptions this only applies from 3 characters, to keep one-letter queries fast.
3. Two counters per job (`Uint8Array`): how many query words matched anywhere, and how many matched in the title.
4. A job matches if **all** words are found. If all are in the title → first group; otherwise → second group. Both groups stay in newest-first order.
5. Salary filter: a job is removed **only** if it has a salary and that salary is below the minimum.

Typical query time: **1–70 ms** on 200,000 jobs.

### 4. Salary normalization — `lib/salary.js`

Every salary is converted to a yearly amount at import time (not at search time):

| Pay period | Multiplier |
|---|---|
| `HOURLY` | × 2080 (40 h × 52 weeks) |
| `WEEKLY` | × 52 |
| `BIWEEKLY` | × 26 |
| `MONTHLY` | × 12 |
| `YEARLY` | × 1 |

## Data issues found (and how they are handled)

| Issue | Example | Fix |
|---|---|---|
| Descriptions contain newlines and commas | The file has 3,383,602 lines but only 123,849 records | Real CSV parser (`csv-parse`) instead of reading line by line |
| 71% of jobs have no salary | 87,776 of 123,849 | Stored as `NULL` and always included in salary-filtered results |
| Salary only in `med_salary` | 6,280 jobs | Used as a fallback for min/max |
| Wrong `pay_period` | `$275,000 HOURLY` → $572M/year;