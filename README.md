# Directly — AI Job Search

Upload a resume PDF, enter target job titles, get ranked listings from major job sites with AI fit scores, then generate a tailored resume and cover letter for each.

**All APIs are free.**

## Setup

```bash
npm install
cp .env.example .env.local   # fill in keys (see below)
npm run dev
```

Open http://localhost:3000.

## API Keys (all free)

| Service | Purpose | Free tier | Sign-up |
|---|---|---|---|
| **Groq** | AI scoring + tailoring (llama-3.3-70b) | 14,400 req/day | [console.groq.com](https://console.groq.com) |
| **Remotive** | Remote job listings | Unlimited, no key | Built-in — no sign-up needed |
| **The Muse** | Job listings | Free API key | [themuse.com/developers](https://www.themuse.com/developers/api/v2) |
| **Adzuna** | Broad job index | 250 calls/day | [developer.adzuna.com](https://developer.adzuna.com) |

**Minimum to get started:** only `GROQ_API_KEY` is required. Remotive works with zero config — you'll get remote jobs immediately.

## How it works

1. `POST /api/parse-resume` — `pdf-parse` extracts text from the uploaded PDF.
2. `POST /api/search-jobs` — fans out to Remotive, The Muse, and Adzuna in parallel, dedupes by title+company.
3. `POST /api/score-jobs` — Groq (llama-3.3-70b) scores each job 0–100 with fit reasons and gaps.
4. `POST /api/tailor` — Groq rewrites the resume or drafts a cover letter per job.
5. **Apply** opens the original posting in a new tab.

## Notes

- Scraping LinkedIn/Indeed directly violates ToS and is blocked; aggregator APIs are the correct legal approach.
- Resume tailoring stays truthful — the AI is explicitly instructed not to invent experience.
- Groq's llama-3.3-70b is fast (often under 2s) and the free tier is very generous.
