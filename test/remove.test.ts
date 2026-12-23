import { beforeEach, describe, expect, it, vi } from "vitest";

const state = { optedOut: false as boolean | null, removed: [] as string[], saved: true };
vi.mock("@/lib/optout", () => ({ isOptedOut: async () => state.optedOut }));
vi.mock("@/lib/redis", () => ({ sharedPipeline: () => async () => [null, 1, 1000] }));
vi.mock("@/lib/store", () => ({
  createStore: () => ({
    get: async () => (state.saved ? { subject: { kind: "repo", key: "repo:a/b", label: "a/b", url: "https://github.com/a/b" } } : null),
    remove: async (key: string) => void state.removed.push(key),
  }),
}));

const { POST } = await import("@/app/api/remove/route");
const call = (body: unknown) => POST(new Request("http://test/api/remove", { method: "POST", body: JSON.stringify(body) }));

describe("POST /api/remove", () => {
  beforeEach(() => Object.assign(state, { optedOut: false, removed: [], saved: true }));

  it("keeps a review when the owner's file is not there", async () => {
    expect((await call({ key: "repo:a/b" })).status).toBe(403);
    expect(state.removed).toEqual([]);
  });

  it("keeps a review when the file can't be checked", async () => {
    state.optedOut = null;
    expect((await call({ key: "repo:a/b" })).status).toBe(502);
    expect(state.removed).toEqual([]);
  });

  it("removes it once the file is there", async () => {
    state.optedOut = true;
    expect((await call({ key: "repo:a/b" })).status).toBe(200);
    expect(state.removed).toEqual(["repo:a/b"]);
  });

  it("rejects anything that isn't a review key", async () => {
    expect((await call({ key: "board" })).status).toBe(400);
  });
});
