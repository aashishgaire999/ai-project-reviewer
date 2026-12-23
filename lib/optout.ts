import { fetchPublicPage } from "./context";
import { OPT_OUT_FILE, SITE_OPT_OUT_PATH, SITE_OPT_OUT_TEXT } from "./optout-file";
import type { Subject } from "./review-types";

// Owners take a project off the site by publishing a small file in it. Only
// someone who can write to the project can do that, so no sign-in is needed.

// true: the owner has opted out. false: they have not. null: couldn't tell.
export async function isOptedOut(subject: Pick<Subject, "kind" | "label" | "url">, timeoutMs: number): Promise<boolean | null> {
  try {
    if (subject.kind === "repo") {
      const res = await fetch(`https://raw.githubusercontent.com/${subject.label}/HEAD/${OPT_OUT_FILE}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      return res.ok ? true : res.status === 404 ? false : null;
    }
    const body = await fetchPublicPage(new URL(SITE_OPT_OUT_PATH, subject.url), timeoutMs, undefined, "text/plain");
    return body !== null && body.trim().toLowerCase().startsWith(SITE_OPT_OUT_TEXT);
  } catch {
    return null;
  }
}
