# RepoCred

**Live:** https://ai-project-reviewer-wine.vercel.app

![RepoCred home page](docs/screenshot.jpg)

Paste a public GitHub repo and get an honest code review, grounded in what is actually in the repo rather than in what its description claims.

It reads the README, the file list and the code itself: the manifest (e.g. `package.json`), a CI workflow, up to three tests, and every source file in a small repo. In a bigger one it reads the most central files first, up to about 200 KB, skipping dependencies, build output, lock files, configs and minified files. Gemini then scores code quality, originality, completeness and documentation from 1 to 10. The result page lists every file it read, shows coverage ("18 of 18 source files") and cites a file for each point.

## Why I built this

At Codyza, every project a member submits gets an AI review before an admin looks at it. I wanted anyone, not just members, to be able to get that kind of review on their own project. You paste a public GitHub repo, and it reads the actual code before it scores anything, then shows exactly which files it read. The point is a review grounded in the code, not in what the README claims.

## How it works

```
GitHub URL ─┐                         ┌─ repo metadata, README, files, languages
            ├─> /api/review ─ fetch ──┤
Live URL ───┘                         └─ live page title, meta, visible text
                      │
                      └─> Gemini (JSON mode) ─> validated review ─> page
```

- **Grounded prompt.** The model sees the fetched content and is told to say so when content is missing, instead of inventing specifics. Fetched text is marked as data, not instructions.
- **Untrusted output.** The model's JSON is validated: scores are clamped, malformed fields dropped, and a reply with no score is rejected and retried.
- **Real progress.** `/api/review` streams newline-delimited JSON events (`repo`, `site`, `review` steps, then a result or error), so the checklist on the page ticks off when the server actually finishes each step.
- **Calibrated scoring.** The model scores four categories against a strict rubric with concrete anchors ("a common project done the standard way is a 5 for originality"). The overall score is not the model's: it is a weighted average (code quality 35%, completeness 25%, documentation 20%, originality 20%). The server then applies caps from facts it checked itself: no test files caps completeness at 6 and code quality at 7, no CI caps completeness at 8, no README caps documentation at 2, and no readable source means code quality is not scored. Any cap is shown on the report. The model must write a one-sentence reason for each category before scoring it, which makes it less likely to give all four the same number; hover a category to see its reason.
- **Claims checked against code.** The model is told to verify what the README claims (auth, bot protection, rate limiting, tests) in the files it read, and to flag anything documented but switched off, such as a disabled flag or middleware imported but never registered. A security checklist covers secrets in code, debug logging, schema changes at startup and thin content security policies.
- **Repo hygiene facts.** Recent CI runs on the default branch, how many of the last 30 commit messages say nothing ("update"), and source files over 20 KB are measured and given to the model. A failing latest CI run caps completeness at 7.
- **Multi-app repos.** Folders with their own manifest (`package.json`, `pyproject.toml`, `deno.json`…, up to three levels deep) are treated as separate apps: each app's manifest is read, tests are spread across apps, and the source budget is shared between apps in turn so one large app can't use it all.
- **One score per version.** A finished review is saved. Reviewing the same repo again returns the saved review until new code is pushed (GitHub's `pushed_at` changes), so retrying can't fish for a better number. Sites have no version signal, so their review is reused for a week.
- **A page per review.** Every saved review has its own address: `/r/owner/repo` for repos, `/s/host/path` for sites. A finished review opens there, so the link can be shared, and pasting it into chat apps shows a preview image with the score (`/og`). Pages read the saved review only, so opening one never calls Gemini.
- **Public board.** Reviews people choose to list appear on the home page, newest first, and each row opens that review's page. A review that is not listed still has a page for anyone with the link, but it is kept out of search engines (`noindex`).
- **Site-only reviews.** Leave GitHub empty to review just a live site. Code quality shows as "—" because there is no code to judge.
- **Fallback models.** The main model is tried twice, then lighter fallbacks that are rarely overloaded. Each attempt has its own time limit and is cancelled when it runs out. A model that times out is not retried at full size: the next one gets a shorter context (the least central files dropped), and the report then lists only the files actually sent and says why. If every attempt fails, the app says so rather than making up a score.

## Project layout

```
app/
  page.tsx                 home: form, recent reviews, how it works
  r/[owner]/[repo]/        a repo's review page
  s/[...path]/             a site's review page
  og/                      preview image for review links
  api/review/              runs a review and streams progress
components/                UI shared by the pages (form, report, board, header)
lib/                       everything without UI: fetching, scoring, storage, formatting
test/                      Vitest tests for lib/
```

`DESIGN_RULES.md` sets the rules for anything people see.

## Removing a review

A project's owner can take its review down without signing in. For a repo, add a file named `repocred-hide.txt` to the top folder of the default branch. For a site, publish `/.well-known/repocred-hide.txt` as plain text starting with `repocred-hide`. Then use **Remove this review** on the review page. While the file is there, new reviews of that project are shown to whoever ran them but are not saved or listed.

## Security

The server fetches URLs that visitors type in, which is a classic SSRF risk. Before fetching a live site it:

- only accepts `https://` on port 443, with no credentials in the URL
- rejects private, loopback, link-local, carrier-grade NAT and cloud-metadata addresses, IPv4 and IPv6, including IPv4-mapped IPv6
- resolves the hostname **inside the HTTP client's connect step** (an undici `Agent` with a custom `lookup`) and refuses it if **any** address is private. The socket connects only to the addresses that were just checked, so DNS rebinding (a safe answer for the check, a private one for the connection) has no gap to use
- follows redirects by hand (max 3) and re-checks every hop's URL; each hop's connection goes through the same pinned lookup
- reads at most 1 MB of HTML

`test/safe-url.test.ts` covers encoded hosts (`2130706433`, `0x7f.0.0.1`, `127.1`, `[::ffff:127.0.0.1]`), the pinned lookup, and a real local server that a plain lookup reaches but the pinned one never connects to.

## Running it

```bash
npm install
cp .env.example .env.local   # optional, see below
npm run dev
```

Open http://localhost:3000.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Optional. Lets visitors review without their own key. Without it, visitors paste their own key, used for that request only and never stored. |
| `REVIEWS_PER_HOUR` | Reviews per IP per hour on the server's key. Default 5. |
| `READ_BUDGET_KB` | How much source code to read per review, in KB (20–2000). Default 200. Bigger reads see more of large repos but use more Gemini tokens. |
| `DAILY_REVIEW_LIMIT` | AI reviews per day across all visitors on the server's key, resetting at midnight UTC. Default 50. Saved repeat reviews and visitors' own keys don't count. Shared across instances when Redis is configured. |
| `REDIS_URL` | Optional, but needed for saved reviews, the one-score-per-version rule and the public board. A direct Redis connection, e.g. Redis Cloud from Vercel's marketplace. Used first if set. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Alternative to `REDIS_URL`: Upstash over its REST API, with the same uses. Vercel's Upstash integration sets `KV_REST_API_URL` / `KV_REST_API_TOKEN`, which also work. |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS` | Override the models. |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API limit from 60 to 5,000 requests an hour. |

With Redis configured, the rate limit is shared by every instance. Without it, each instance counts in its own memory, which slows abuse rather than capping it exactly. If Redis is down, the limiter falls back to memory rather than taking the site offline. It keys on `x-forwarded-for`, which is only reliable behind a proxy that sets it (Vercel does).

## Private repositories

Not supported, on purpose. GitHub only lets the owner, or an app the owner signs in to, read a private repo. A "Sign in with GitHub" flow that asks owners for read access would be the legitimate way to add it.

## Scripts

```bash
npm test          # Vitest: SSRF and DNS pinning, redirects, review parsing, rate limiting, report export
npm run typecheck
npm run lint
npm run build
```

## Stack

Next.js 16 (App Router, route handlers), React 19, TypeScript, Tailwind CSS 4, Framer Motion, Google Gen AI SDK, Vitest.

## Built with

Built with [Codyza](https://codyza.com).

## License

MIT
