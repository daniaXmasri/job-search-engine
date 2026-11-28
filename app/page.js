"use client";

import { useEffect, useState } from "react";

const PERIOD = {
  HOURLY: "hour",
  WEEKLY: "week",
  BIWEEKLY: "2 weeks",
  MONTHLY: "month",
  YEARLY: "year",
};

const money = (n) => "$" + Math.round(n).toLocaleString("en-US");

function formatSalary(job) {
  if (!job.max_salary) return "Salary not listed";

  const range =
    job.min_salary && job.min_salary !== job.max_salary
      ? `${money(job.min_salary)} – ${money(job.max_salary)}`
      : money(job.max_salary);

  const per = PERIOD[job.pay_period] ? ` / ${PERIOD[job.pay_period]}` : "";

  const annual =
    job.annual_max && job.annual_max !== job.max_salary
      ? `  (≈ ${money(job.annual_max)} / year)`
      : "";

  return range + per + annual;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [minSalary, setMinSalary] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false); // 🆕 (1)

  useEffect(() => {
    if (!query.trim()) {
      setData(null);
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: query });
        if (minSalary) params.set("minSalary", minSalary);

        const res = await fetch(`/api/search?${params}`, {
          signal: controller.signal,
        });
        setData(await res.json());
      } catch (err) {
        if (err.name !== "AbortError") console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, minSalary]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({ q: query, page: String(data.page + 1) });
      if (minSalary) params.set("minSalary", minSalary);

      const res = await fetch(`/api/search?${params}`);
      const more = await res.json();

      setData((prev) => {
        if (!prev || prev.query !== more.query || prev.minSalary !== more.minSalary) {
          return prev;
        }
        return { ...more, jobs: [...prev.jobs, ...more.jobs] };
      });
    } catch (err) {
      console.error("Load more failed:", err);
    }  finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl p-6">
      <h1 className="mb-4 text-2xl font-bold">Job Search</h1>

      <div className="mb-4 flex gap-2">
        <input
          className="flex-1 rounded border px-3 py-2"
          placeholder='Try "C# developer"'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <input
          className="w-44 rounded border px-3 py-2"
          type="number"
          placeholder="Min salary / year"
          value={minSalary}
          onChange={(e) => setMinSalary(e.target.value)}
        />
      </div>

      <p className="mb-3 h-5 text-sm text-gray-500">
        {data && (
          <>
            {data.total.toLocaleString("en-US")} jobs ({data.titleMatches} in title) ·{" "}
            {data.tookMs} ms {loading && "· searching…"}
          </>
        )}
      </p>

      <ul className="space-y-3">
        {data?.jobs.map((job) => (
          <li key={job.id} className="rounded border p-3">
            <div className="truncate font-semibold" title={job.title}>
              {job.title}
            </div>
            <div className="text-sm text-gray-500">
              {job.company_name || "Unknown company"} · {job.location}
            </div>
            <div className="mt-1 text-sm">{formatSalary(job)}</div>
            <div className="text-xs text-gray-400">
              {new Date(job.listed_time).toLocaleString("en-US")}
            </div>
          </li>
        ))}
      </ul>

      {data && data.jobs.length < data.total && (
        <button
          onClick={loadMore}
          disabled={loadingMore}
          className="mt-4 w-full rounded border py-2 hover:bg-gray-100 disabled:opacity-50"
        >
          {loadingMore
            ? "Loading…"
            : `Load more (${data.jobs.length} of ${data.total.toLocaleString("en-US")})`}
        </button>
      )}
    </main>
  );
}