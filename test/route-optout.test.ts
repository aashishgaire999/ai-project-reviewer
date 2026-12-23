import { describe, expect, it, vi } from "vitest";

// An opted-out project is still reviewed for whoever asked, but nothing is kept.
const saves: unknown[] = [];
const removed: string[] = [];
vi.mock("@/lib/optout", () => ({ isOptedOut: async () => true }));
vi.mock("@/lib/redis", () => ({ sharedPipeline: () => async () => [null, 1, 1000] }));
vi.mock("@/lib/store", async (original) => ({
  ...(await original<typeof import("@/lib/store")>()),
  createStore: () => ({ get: async () => null, save: async (s: unknown) => void saves.push(s), remove: async (k: string) => void removed.push(k) }),
}));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: async () => ({ text: JSON.stringify({ breakdown: { code_quality: 6, originality: 5, completeness: 6, documentation: 5 } }) }) };
  },
}));
vi.mock("@/lib/context", async (original) => ({
  ...(await original<typeof import("@/lib/context")>()),
  fetchGithubContext: async () => ({ text: "x", pushedAt: null, fullName: "a/b", read: [], depth: "partial", coverage: null, facts: undefined }),
}));

const { POST } = await import("@/app/api/review/route");

describe("reviewing an opted-out project", () => {
  it("returns the review without saving or listing it", async () => {
    const res = await POST(new Request("http://test/api/review", { method: "POST", body: JSON.stringify({ githubUrl: "https://github.com/a/b", apiKey: "k", share: true }) }));
    const events = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(events.at(-1)).toMatchObject({ type: "result", saved: false });
    expect(saves).toEqual([]);
    expect(removed).toEqual(["repo:a/b"]);
  });
});
