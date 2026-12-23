import { isOptedOut } from "@/lib/optout";
import { createLimiter } from "@/lib/rate-limit";
import { sharedPipeline } from "@/lib/redis";
import { createStore } from "@/lib/store";

const redis = sharedPipeline();
const store = redis ? createStore(redis) : null;
const limit = createLimiter(10, 60 * 60 * 1000, redis);
const fail = (status: number, error: string) => Response.json({ error }, { status });

// Deletes a saved review once its owner's opt-out file is in place. The
// address checked comes from the saved review, never from the request.
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const key = typeof body?.key === "string" ? body.key : "";
  if (!/^(repo|site):/.test(key)) return fail(400, "Missing review.");
  if (!store) return fail(503, "Reviews aren't stored on this server.");

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!(await limit(`remove:${ip}`)).allowed) return fail(429, "Too many tries. Wait a while and try again.");

  try {
    const saved = await store.get(key);
    if (!saved) return Response.json({ removed: true });
    const optedOut = await isOptedOut(saved.subject, 5_000);
    if (optedOut === null) return fail(502, "Couldn't check for the file. Try again in a minute.");
    if (!optedOut) return fail(403, "The file isn't there yet. A new file can take a few minutes to show up.");
    await store.remove(key);
    return Response.json({ removed: true });
  } catch (e) {
    console.error("Removing a review failed", String(e).slice(0, 200));
    return fail(500, "Couldn't remove the review. Try again.");
  }
}
