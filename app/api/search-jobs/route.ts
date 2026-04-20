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

// Remotive — 100% free, no API key required, remote jobs
async function searchRemotive(query: string): Promise<Job[]> {
  try {
    const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(query)}&limit=20`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.jobs || []).map((j: any): Job => ({
      id: `remotive-${j.id}`,
      title: j.title,
      company: j.company_name,
      location: j.candidate_required_location || "Remote",
      description: j.description || "",
      url: j.url,
      source: "Remotive",
      postedAt: j.publication_date,
      salary: j.salary || undefined,
    }));
  } catch {
    return [];
  }
}

// The Muse — free API key (unlimited), or keyless with rate limiting
// Sign up free: https://www.themuse.com/developers/api/v2
async function searchTheMuse(query: string): Promise<Job[]> {
  const key = process.env.THE_MUSE_API_KEY;
  const keyParam = key ? `&api_key=${key}` : "";
  try {
    // The Muse uses category-based search; we search via keyword in the name
    const url = `https://www.themuse.com/api/public/jobs?category=${encodeURIComponent(query)}&page=0&descending=true${keyParam}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((j: any): Job => ({
      id: `muse-${j.id}`,
      title: j.name,
      company: j.company?.name || "Unknown",
      location: j.locations?.map((l: any) => l.name).join(", ") || "Unknown",
      description: j.contents || "",
      url: j.refs?.landing_page || "",
      source: "The Muse",
      postedAt: j.publication_date,
    }));
  } catch {
    return [];
  }
}

// Adzuna — free tier: 250 calls/day
// Sign up free: https://developer.adzuna.com
async function searchAdzuna(query: string, location: string): Promise<Job[]> {
  const id = process.env.ADZUNA_APP_ID;
  const key = process.env.ADZUNA_API_KEY;
  if (!id || !key) return [];
  try {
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
      id: `adzuna-${j.id}`,
      title: j.title,
      company: j.company?.display_name || "Unknown",
      location: j.location?.display_name || "",
      description: j.description || "",
      url: j.redirect_url,
      source: "Adzuna",
      postedAt: j.created,
      salary:
        j.salary_min && j.salary_max
          ? `$${Math.round(j.salary_min).toLocaleString()}–$${Math.round(j.salary_max).toLocaleString()}`
          : undefined,
    }));
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  const { titles, location = "" } = (await req.json()) as {
    titles: string[];
    location?: string;
  };
  if (!titles?.length) return NextResponse.json({ jobs: [] });

  // Fan out all searches in parallel
  const results = await Promise.all(
    titles.flatMap((t) => [
      searchRemotive(t),
      searchTheMuse(t),
      searchAdzuna(t, location),
    ])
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
