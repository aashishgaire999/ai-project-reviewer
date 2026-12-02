import { CATEGORIES, type Category, type Item, type Review, type Subject } from "./review-types";

// Text helpers for showing and exporting a review. No React here, so the
// server, the browser and tests can all use them.

export const LABELS: Record<Category, string> = {
  code_quality: "Code quality",
  originality: "Originality",
  completeness: "Completeness",
  documentation: "Documentation",
};

// Same scale the prompt gives the model. Used on the board cards.
export function verdict(score: number) {
  if (score <= 4) return "Needs work";
  if (score <= 6) return "Decent start";
  if (score <= 8) return "Solid";
  if (score === 9) return "Excellent";
  return "Exceptional";
}

export const formatValue = (v: number | null) => (v === null ? "—" : `${v}/10`);

const itemLine = (i: Item) => `**${i.title}**${i.detail ? `: ${i.detail}` : ""}${i.evidence ? ` _(${i.evidence})_` : ""}`;

export function toMarkdown(review: Review, repository: string) {
  const list = (items: Item[]) => items.map((i) => `- ${itemLine(i)}`).join("\n");
  return [
    `## Review: ${repository} (${review.score}/10)`,
    review.summary,
    review.grounded.read?.length ? `_Read: ${review.grounded.read.join(", ")}_` : "",
    `| ${CATEGORIES.map((c) => LABELS[c]).join(" | ")} |\n|${CATEGORIES.map(() => "---").join("|")}|\n| ${CATEGORIES.map((c) => formatValue(review.breakdown[c])).join(" | ")} |`,
    review.reasons && Object.keys(review.reasons).length
      ? `### Why these scores\n${CATEGORIES.filter((c) => review.reasons?.[c]).map((c) => `- **${LABELS[c]}**: ${review.reasons![c]}`).join("\n")}`
      : "",
    review.improvements.length && `### Fix next\n${list(review.improvements)}`,
    review.roadmap.length && `### Roadmap\n${review.roadmap.map((r, i) => `${i + 1}. ${itemLine(r)}`).join("\n")}`,
    review.strengths.length && `### What's working\n${list(review.strengths)}`,
    review.references.length && `### Worth studying\n${list(review.references)}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// One line about how much the review saw, decided by the server, not the model.
export function groundingNote(review: Review, kind: Subject["kind"]) {
  const g = review.grounded;
  if (kind === "site") return { label: "Site only", note: "Only the live site was read. The code was not inspected." };
  if (!g.depth) return { label: "Surface read", note: "Older review: based on the README and top-level file names only." };
  const c = g.coverage;
  const share = c && c.total > 0 ? ` (${Math.round((c.read / c.total) * 100)}%)` : "";
  const counted = c ? `${c.read} of ${c.total} source files${share}` : null;
  if (g.depth === "full") return { label: "Full read", note: `Read every source file${counted ? `: ${counted}` : ""}, plus the README and project settings.` };
  if (g.depth === "deep") return { label: "Deep read", note: `Read ${counted ?? "most core source files"}, the most central ones first. Files not listed were not opened.` };
  if (g.depth === "partial") return { label: "Partial read", note: `Read ${counted ?? "a few files"}. Treat the scores as rough.` };
  return { label: "Surface read", note: "Only the README and repo details were readable. The scores are a rough guess." };
}
