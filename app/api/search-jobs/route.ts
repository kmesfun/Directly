import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

export type Job = {
  id: string;
  title: string;
  company: string;
  location: string;
  description: string;
  url: string;
  source: string;
  postedAt?: string;
  salary?: string;
};

// JSearch (RapidAPI) — covers LinkedIn, Indeed, Glassdoor, ZipRecruiter, Google Jobs
async function searchJSearch(query: string, location: string): Promise<Job[]> {
  const key = process.env.RAPIDAPI_KEY;
  if (!key) return [];
  const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(
    query + " " + location
  )}&page=1&num_pages=1`;
  const res = await fetch(url, {
    headers: {
      "X-RapidAPI-Key": key,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return (data.data || []).map((j: any): Job => ({
    id: j.job_id,
    title: j.job_title,
    company: j.employer_name,
    location: [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", "),
    description: j.job_description || "",
    url: j.job_apply_link || j.job_google_link,
    source: j.job_publisher || "JSearch",
    postedAt: j.job_posted_at_datetime_utc,
    salary:
      j.job_min_salary && j.job_max_salary
        ? `$${j.job_min_salary}–$${j.job_max_salary}`
        : undefined,
  }));
}

// Adzuna — free API, covers many aggregators
async function searchAdzuna(query: string, location: string): Promise<Job[]> {
  const id = process.env.ADZUNA_APP_ID;
  const key = process.env.ADZUNA_API_KEY;
  if (!id || !key) return [];
  const country = (process.env.ADZUNA_COUNTRY || "us").toLowerCase();
  const url =
    `https://api.adzuna.com/v1/api/jobs/${country}/search/1` +
    `?app_id=${id}&app_key=${key}&results_per_page=20` +
    `&what=${encodeURIComponent(query)}` +
    `&where=${encodeURIComponent(location)}` +
    `&content-type=application/json`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results || []).map((j: any): Job => ({
    id: String(j.id),
    title: j.title,
    company: j.company?.display_name || "Unknown",
    location: j.location?.display_name || "",
    description: j.description || "",
    url: j.redirect_url,
    source: "Adzuna",
    postedAt: j.created,
    salary:
      j.salary_min && j.salary_max
        ? `$${Math.round(j.salary_min)}–$${Math.round(j.salary_max)}`
        : undefined,
  }));
}

export async function POST(req: NextRequest) {
  const { titles, location = "" } = (await req.json()) as {
    titles: string[];
    location?: string;
  };
  if (!titles?.length) return NextResponse.json({ jobs: [] });

  const results = await Promise.all(
    titles.flatMap((t) => [searchJSearch(t, location), searchAdzuna(t, location)])
  );
  const merged = results.flat();

  // Dedupe by title+company
  const seen = new Set<string>();
  const jobs: Job[] = [];
  for (const j of merged) {
    const k = `${j.title.toLowerCase()}|${j.company.toLowerCase()}`;
    if (seen.has(k)) continue;
    seen.add(k);
    jobs.push(j);
  }

  return NextResponse.json({ jobs });
}
