# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install          # install dependencies
cp .env.example .env.local  # then fill in API keys
npm run dev          # start dev server at http://localhost:3000
npm run build        # production build
npm run lint         # ESLint via next lint
```

There are no tests in this project.

## Environment variables

All keys go in `.env.local`. At least one job-source key is required for search to return results.

| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Required — AI scoring and tailoring via `claude-sonnet-4-6` |
| `RAPIDAPI_KEY` | JSearch on RapidAPI (LinkedIn, Indeed, Glassdoor, ZipRecruiter, Google Jobs) |
| `ADZUNA_APP_ID` / `ADZUNA_API_KEY` | Adzuna free-tier fallback aggregator |
| `ADZUNA_COUNTRY` | Country code for Adzuna, defaults to `us` |

## Architecture

Single-page Next.js 15 app (App Router) with four Route Handler API endpoints. All state lives in the client — no database, no auth, no server-side session.

**Request flow:**

1. User uploads PDF → `POST /api/parse-resume` → `pdf-parse` extracts text → returned as plain string to client
2. User enters job titles + location → `POST /api/search-jobs` → fans out all title×source combinations with `Promise.all`, dedupes by `title|company` key → returns `Job[]`
3. Client immediately POSTs jobs + resume to `POST /api/score-jobs` → single Claude call with full job list serialized as JSON, Claude returns `{scores:[{id, score, reasons[], gaps[]}]}`
4. User clicks "Tailor resume" or "Cover letter" → `POST /api/tailor` → Claude call with mode-specific system prompt → returns plain-text string

**Key constraints:**
- All API routes set `runtime = "nodejs"` (required for `pdf-parse` which uses native modules)
- `pdf-parse` is listed in `next.config.mjs` `serverExternalPackages` to prevent bundling
- Job descriptions are truncated to 1500 chars before sending to score-jobs, 4000 chars in tailor — keep this in mind if changing prompts
- Resume text is capped at 8000 chars in Claude calls
- The tailor system prompt explicitly instructs Claude never to invent experience — preserve this constraint

**Job sources:**
- JSearch (`jsearch.p.rapidapi.com`) — single aggregator covering multiple boards
- Adzuna (`api.adzuna.com/v1/api/jobs/{country}/search/1`) — free tier, country configurable
- Auto-apply is intentionally not implemented; "Apply" opens the posting URL in a new tab

**Claude model:** `claude-sonnet-4-6` is hardcoded in both `score-jobs/route.ts` and `tailor/route.ts`.
