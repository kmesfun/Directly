# Directly — AI Job Search

Upload a resume PDF, enter target job titles, get ranked listings from major job sites with AI fit scores, then generate a tailored resume and cover letter for each.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in keys
npm run dev
```

Open http://localhost:3000.

## API keys

- `ANTHROPIC_API_KEY` — required (AI scoring + tailoring). Uses `claude-sonnet-4-6`.
- `RAPIDAPI_KEY` — JSearch on RapidAPI aggregates **LinkedIn, Indeed, Glassdoor, ZipRecruiter, Google Jobs** in one call.
- `ADZUNA_APP_ID` / `ADZUNA_API_KEY` — free tier, fallback aggregator.

At least one job-source key is needed, otherwise the search returns empty.

## How it works

1. `POST /api/parse-resume` — pdf-parse extracts text from the uploaded PDF.
2. `POST /api/search-jobs` — fans out to JSearch + Adzuna in parallel, dedupes.
3. `POST /api/score-jobs` — Claude scores each job 0–100 with fit reasons and gaps.
4. `POST /api/tailor` — Claude rewrites the resume or drafts a cover letter per job.
5. **Apply** opens the original posting in a new tab — true auto-apply on LinkedIn/Indeed violates their ToS and isn't supported.

## Notes

- Scraping LinkedIn/Indeed/Glassdoor directly violates ToS and is blocked; aggregator APIs are the legal path.
- Resume tailoring is instructed to stay truthful and never invent experience.
