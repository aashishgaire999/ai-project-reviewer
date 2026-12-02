import type { Subject } from "./review-types";

// Every saved review has its own page. Repos live at /r/owner/repo and sites
// at /s/host/path, built from the same key the store uses.

export function reviewPath(subject: Pick<Subject, "kind" | "key">): string {
  const rest = subject.key.slice(subject.key.indexOf(":") + 1);
  const encoded = rest.split("/").map(encodeURIComponent).join("/");
  return subject.kind === "repo" ? `/r/${encoded}` : `/s/${encoded}`;
}

export const repoKeyFromPath = (owner: string, repo: string) => `repo:${owner}/${repo}`.toLowerCase();

export const siteKeyFromPath = (parts: string[]) => `site:${parts.join("/")}`.toLowerCase();
