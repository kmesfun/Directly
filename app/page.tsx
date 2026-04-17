"use client";
import { useState } from "react";

type Job = {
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
type Score = { id: string; score: number; reasons: string[]; gaps: string[] };

export default function Page() {
  const [resume, setResume] = useState("");
  const [fileName, setFileName] = useState("");
  const [titles, setTitles] = useState("");
  const [location, setLocation] = useState("");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [scores, setScores] = useState<Record<string, Score>>({});
  const [busy, setBusy] = useState<string>("");
  const [output, setOutput] = useState<{ jobId: string; mode: string; text: string } | null>(null);

  async function onPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy("Parsing resume…");
    setFileName(file.name);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/parse-resume", { method: "POST", body: fd });
    const data = await res.json();
    setResume(data.text || "");
    setBusy("");
  }

  async function search() {
    const ts = titles.split(",").map((s) => s.trim()).filter(Boolean);
    if (!ts.length || !resume) return;
    setBusy("Searching jobs…");
    setJobs([]);
    setScores({});
    const res = await fetch("/api/search-jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ titles: ts, location }),
    });
    const { jobs: found } = await res.json();
    setJobs(found);

    if (found.length) {
      setBusy("Scoring fit…");
      const sres = await fetch("/api/score-jobs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ resume, jobs: found }),
      });
      const { scores: arr = [] } = await sres.json();
      const map: Record<string, Score> = {};
      for (const s of arr) map[s.id] = s;
      setScores(map);
    }
    setBusy("");
  }

  async function tailor(job: Job, mode: "resume" | "cover-letter") {
    setBusy(mode === "resume" ? "Tailoring resume…" : "Writing cover letter…");
    setOutput(null);
    const res = await fetch("/api/tailor", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ resume, job, mode }),
    });
    const { text } = await res.json();
    setOutput({ jobId: job.id, mode, text });
    setBusy("");
  }

  const sortedJobs = [...jobs].sort(
    (a, b) => (scores[b.id]?.score ?? 0) - (scores[a.id]?.score ?? 0)
  );

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-semibold">Directly</h1>
      <p className="text-neutral-400 mt-1">
        Upload resume → search jobs → AI fit score → tailor resume & cover letter → apply.
      </p>

      <section className="mt-8 grid gap-4 rounded-xl border border-neutral-800 p-5">
        <label className="block">
          <span className="text-sm text-neutral-300">1. Upload resume (PDF)</span>
          <input
            type="file"
            accept="application/pdf"
            onChange={onPdf}
            className="mt-2 block w-full text-sm file:mr-4 file:rounded file:border-0 file:bg-indigo-600 file:px-4 file:py-2 file:text-white hover:file:bg-indigo-500"
          />
          {fileName && <span className="text-xs text-neutral-500 mt-1 block">Loaded: {fileName} ({resume.length} chars)</span>}
        </label>

        <label className="block">
          <span className="text-sm text-neutral-300">2. Job titles (comma-separated)</span>
          <input
            value={titles}
            onChange={(e) => setTitles(e.target.value)}
            placeholder="Senior Software Engineer, Staff Engineer, Tech Lead"
            className="mt-2 w-full rounded bg-neutral-900 border border-neutral-800 px-3 py-2 text-sm"
          />
        </label>

        <label className="block">
          <span className="text-sm text-neutral-300">3. Location (optional)</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="San Francisco, Remote, etc."
            className="mt-2 w-full rounded bg-neutral-900 border border-neutral-800 px-3 py-2 text-sm"
          />
        </label>

        <button
          onClick={search}
          disabled={!resume || !titles || !!busy}
          className="mt-2 rounded bg-indigo-600 px-4 py-2 text-sm font-medium hover:bg-indigo-500 disabled:opacity-50"
        >
          Search & Score Jobs
        </button>
        {busy && <span className="text-sm text-indigo-300">{busy}</span>}
      </section>

      <section className="mt-8 space-y-3">
        {sortedJobs.map((j) => {
          const s = scores[j.id];
          return (
            <div key={j.id} className="rounded-xl border border-neutral-800 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-medium">{j.title}</h2>
                  <p className="text-sm text-neutral-400">
                    {j.company} · {j.location} · <span className="text-neutral-500">{j.source}</span>
                    {j.salary && <> · {j.salary}</>}
                  </p>
                </div>
                {s && (
                  <div className="text-right">
                    <div
                      className={`text-2xl font-bold ${
                        s.score >= 80 ? "text-emerald-400" : s.score >= 60 ? "text-yellow-400" : "text-neutral-400"
                      }`}
                    >
                      {s.score}
                    </div>
                    <div className="text-xs text-neutral-500">fit</div>
                  </div>
                )}
              </div>

              {s && (
                <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <div className="text-xs uppercase text-emerald-400">Why you fit</div>
                    <ul className="list-disc pl-5 text-neutral-300">
                      {s.reasons?.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div className="text-xs uppercase text-amber-400">Gaps</div>
                    <ul className="list-disc pl-5 text-neutral-300">
                      {s.gaps?.map((r, i) => <li key={i}>{r}</li>)}
                    </ul>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={j.url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded bg-emerald-600 px-3 py-1.5 text-sm hover:bg-emerald-500"
                >
                  Apply ↗
                </a>
                <button
                  onClick={() => tailor(j, "resume")}
                  className="rounded bg-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-700"
                >
                  Tailor resume
                </button>
                <button
                  onClick={() => tailor(j, "cover-letter")}
                  className="rounded bg-neutral-800 px-3 py-1.5 text-sm hover:bg-neutral-700"
                >
                  Cover letter
                </button>
              </div>

              {output?.jobId === j.id && (
                <div className="mt-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-medium text-neutral-300">
                      {output.mode === "resume" ? "Tailored resume" : "Cover letter"}
                    </h3>
                    <button
                      onClick={() => navigator.clipboard.writeText(output.text)}
                      className="text-xs text-indigo-300 hover:text-indigo-200"
                    >
                      Copy
                    </button>
                  </div>
                  <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap rounded bg-neutral-900 border border-neutral-800 p-3 text-sm text-neutral-200">
{output.text}
                  </pre>
                </div>
              )}
            </div>
          );
        })}
        {!sortedJobs.length && !busy && (
          <p className="text-sm text-neutral-500">No jobs yet. Upload a resume and search.</p>
        )}
      </section>
    </main>
  );
}
