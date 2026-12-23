import { afterEach, describe, expect, it, vi } from "vitest";

const page = { body: null as string | null };
vi.mock("@/lib/context", () => ({ fetchPublicPage: async () => page.body }));

const { isOptedOut } = await import("@/lib/optout");
const repo = { kind: "repo" as const, label: "Owner/Repo", url: "https://github.com/Owner/Repo" };
const site = { kind: "site" as const, label: "example.com", url: "https://example.com/" };
const reply = (status: number) => vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status })));

describe("isOptedOut", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("follows whether the file exists in a repo", async () => {
    reply(200);
    expect(await isOptedOut(repo, 100)).toBe(true);
    expect(fetch).toHaveBeenCalledWith("https://raw.githubusercontent.com/Owner/Repo/HEAD/repocred-hide.txt", expect.anything());
    reply(404);
    expect(await isOptedOut(repo, 100)).toBe(false);
  });

  it("says it can't tell when GitHub errors, so nothing is deleted or saved", async () => {
    reply(500);
    expect(await isOptedOut(repo, 100)).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await isOptedOut(repo, 100)).toBeNull();
  });

  it("needs the word in a site's file, so a catch-all page can't hide a site", async () => {
    page.body = "<!doctype html><title>Home</title>";
    expect(await isOptedOut(site, 100)).toBe(false);
    page.body = "repocred-hide\n";
    expect(await isOptedOut(site, 100)).toBe(true);
    page.body = null;
    expect(await isOptedOut(site, 100)).toBe(false);
  });
});
