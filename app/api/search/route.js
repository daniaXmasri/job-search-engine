// app/api/search/route.js
import { search } from "@/lib/search-engine";
import { getJobsByIds } from "@/lib/jobs-db";

export function GET(request) {
  const { searchParams } = new URL(request.url);

  // 1) نقرأ المدخلات وننظّفها
  const q = (searchParams.get("q") ?? "").trim();
  const minSalary = Number(searchParams.get("minSalary")) || 0;
  const page = Math.max(1, parseInt(searchParams.get("page")) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit")) || 20));

  // 2) نبحث
  const result = search(q, { minSalary, limit, offset: (page - 1) * limit });

  // 3) نجلب التفاصيل ونُرجع JSON
  const jobs = getJobsByIds(result.ids).map((job) => ({
    ...job,
    listed_at: new Date(job.listed_time).toISOString(),
  }));

  return Response.json({
    query: q,
    minSalary,
    page,
    limit,
    total: result.total,
    titleMatches: result.titleMatches ?? 0,
    tookMs: result.tookMs,
    jobs,
  });
}