// Reviews the same code several times and reports how far each score moves.
// Uses real Gemini quota, so it is not part of `npm test`. Run with:
//   GEMINI_API_KEY=... npx vitest run --config scripts/stability.config.ts
// REPOS (comma separated owner/name) and RUNS change what is measured.
import { it } from "vitest";
import { fetchGithubContext } from "@/lib/context";
import { generateReview } from "@/lib/review";
import { CATEGORIES } from "@/lib/review-types";

const REPOS = (process.env.REPOS || "aashishgaire999/ai-project-reviewer").split(",");
const RUNS = Number(process.env.RUNS) || 5;

it("measures how stable the scores are", { timeout: 20 * 60_000 }, async () => {
  for (const full of REPOS) {
    const [owner, name] = full.split("/");
    // Read the code once, so every run judges exactly the same input.
    const github = await fetchGithubContext(owner, name, 15_000);
    if (!github) throw new Error(`Couldn't read ${full}`);
    const rows: Record<string, number | null>[] = [];
    for (let i = 0; i < RUNS; i++) {
      const review = await generateReview(
        { githubUrl: `https://github.com/${full}`, liveUrl: null, description: "", githubContext: github.text, liveSiteContext: null, read: github.read, depth: github.depth, coverage: github.coverage ?? undefined, facts: github.facts },
        process.env.GEMINI_API_KEY!,
        Date.now() + 90_000,
      );
      if (!review) {
        console.log(full, `run ${i + 1}: no usable review`);
        continue;
      }
      const row = { overall: review.score, ...review.breakdown };
      rows.push(row);
      console.log(full, `run ${i + 1}:`, JSON.stringify(row), review.grounded.adjustments?.join("; ") ?? "");
    }
    for (const key of ["overall", ...CATEGORIES]) {
      const values = rows.map((r) => r[key]).filter((v): v is number => v !== null);
      if (values.length) console.log(`${full} ${key}: ${Math.min(...values)}-${Math.max(...values)} over ${values.length} runs`);
    }
  }
});
