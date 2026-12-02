import { describe, expect, it } from "vitest";
import { repoKeyFromPath, reviewPath, siteKeyFromPath } from "@/lib/paths";
import { subjectForRepo, subjectForSite } from "@/lib/store";

describe("review paths", () => {
  it("round-trips a repo between its store key and its page", () => {
    const subject = subjectForRepo("Vercel", "SWR");
    expect(reviewPath(subject)).toBe("/r/vercel/swr");
    expect(repoKeyFromPath("vercel", "swr")).toBe(subject.key);
    // Links typed with capitals still find the review.
    expect(repoKeyFromPath("Vercel", "SWR")).toBe(subject.key);
  });

  it("round-trips a site, path included", () => {
    const subject = subjectForSite(new URL("https://Example.com/docs/start/"));
    expect(reviewPath(subject)).toBe("/s/example.com/docs/start");
    expect(siteKeyFromPath(["example.com", "docs", "start"])).toBe(subject.key);
  });

  it("encodes characters that would break a URL", () => {
    expect(reviewPath({ kind: "site", key: "site:example.com/a b" })).toBe("/s/example.com/a%20b");
  });
});
