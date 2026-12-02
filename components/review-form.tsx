"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { ReviewEvent, StepId, StepStatus } from "@/lib/events";
import { DURATION, EASE, scrollBehavior } from "@/lib/motion";
import { createEventParser } from "@/lib/ndjson";
import { reviewPath } from "@/lib/paths";
import type { Review, Subject } from "@/lib/review-types";
import { Report, ReportActions } from "./report";

const EXAMPLES = ["sindresorhus/is", "vercel/swr", "aashishgaire999/ai-project-reviewer"];

const STEPS: { id: StepId; label: string }[] = [
  { id: "repo", label: "Reading the repo" },
  { id: "site", label: "Visiting the site" },
  { id: "review", label: "Writing the review" },
];

type Steps = Record<StepId, StepStatus | "waiting">;
const NO_STEPS: Steps = { repo: "waiting", site: "waiting", review: "waiting" };

function StepDot({ status }: { status: Steps[StepId] }) {
  if (status === "done") return <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--accent)] text-xs font-semibold text-[var(--on-accent)]">✓</span>;
  if (status === "running") return <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />;
  if (status === "failed") return <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-[var(--text-2)] text-xs font-semibold text-[var(--text-2)]">!</span>;
  if (status === "skipped") return <span className="grid h-6 w-6 place-items-center rounded-full bg-[var(--surface-2)] text-xs text-[var(--text-2)]">–</span>;
  return <span className="h-6 w-6 rounded-full border-2 border-[var(--hairline)]" />;
}

function Progress({ steps }: { steps: Steps }) {
  const done = Object.values(steps).filter((s) => s === "done" || s === "skipped" || s === "failed").length;
  return (
    <motion.div className="card p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURATION, ease: EASE }} role="status" aria-live="polite">
      <p className="font-semibold">Reviewing your project…</p>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <motion.div className="h-full rounded-full bg-[var(--accent)]" animate={{ width: `${(done / 3) * 100}%` }} transition={{ duration: DURATION, ease: EASE }} />
      </div>
      <ol className="mt-3 divide-y divide-[var(--hairline)]">
        {STEPS.map((step) => (
          <li key={step.id} className={`flex items-center gap-3 py-2.5 ${steps[step.id] === "waiting" ? "opacity-50" : ""}`}>
            <StepDot status={steps[step.id]} />
            <p className="text-sm">{step.label}</p>
            {steps[step.id] === "skipped" && <p className="text-xs text-[var(--text-2)]">No live URL</p>}
            {steps[step.id] === "failed" && step.id === "site" && <p className="text-xs text-[var(--text-2)]">Couldn&apos;t load, skipping</p>}
          </li>
        ))}
      </ol>
    </motion.div>
  );
}

const inputRow = "flex items-center gap-3 px-4";
const input = "min-w-0 flex-1 bg-transparent py-3.5 text-base outline-none placeholder:text-[var(--text-2)]";
const field = "mt-1.5 w-full rounded-lg bg-[var(--surface-2)] px-3 py-2 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]";

// The form, its progress and errors. A stored review opens on its own page;
// without a store (e.g. local development) it is shown here instead.
export function ReviewForm({ canShare }: { canShare: boolean }) {
  const router = useRouter();
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [description, setDescription] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [share, setShare] = useState(true);
  const [more, setMore] = useState(false);
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Steps>(NO_STEPS);
  const [error, setError] = useState("");
  const [inline, setInline] = useState<{ review: Review; subject: Subject; reviewedAt: string } | null>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  function handle(event: ReviewEvent) {
    if (event.type === "step") setSteps((s) => ({ ...s, [event.step]: event.status }));
    else if (event.type === "result") {
      if (event.saved) router.push(reviewPath(event.subject));
      else setInline({ review: event.review, subject: event.subject, reviewedAt: event.reviewedAt });
    } else setError(event.error);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    setError("");
    setInline(null);
    setSteps(NO_STEPS);
    requestAnimationFrame(() => outputRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" }));
    let navigating = false;
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUrl, liveUrl, description, apiKey, share }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Something went wrong. Try again.");
      } else {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let finished = false;
        const parser = createEventParser(
          (event) => {
            if (event.type !== "step") finished = true;
            if (event.type === "result" && event.saved) navigating = true;
            handle(event);
          },
          (line) => console.warn("Skipped a malformed review event", line.slice(0, 200)),
        );
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          parser.push(value);
        }
        parser.end();
        // The stream ended without a result or error, e.g. the server timed out.
        if (!finished) setError("The review stopped before it finished. Try again.");
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
    // Keep the progress showing while the review page loads.
    if (!navigating) setRunning(false);
  }

  return (
    <>
      <form onSubmit={submit} className="card max-w-2xl divide-y divide-[var(--hairline)] focus-within:border-[var(--text-2)]">
        <label className={inputRow}>
          <span className="sr-only">GitHub repository URL</span>
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[var(--text-2)]" aria-hidden>
            <path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
          </svg>
          <input id="github" type="url" placeholder="https://github.com/owner/repo" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className={input} />
        </label>
        <label className={inputRow}>
          <span className="sr-only">Live site URL (optional)</span>
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[var(--text-2)]" aria-hidden>
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5s1.3-6.9 3.9-9.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </svg>
          <input id="live" type="url" placeholder="Live site URL (optional)" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} className={input} />
        </label>

        <AnimatePresence initial={false}>
          {more && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DURATION, ease: EASE }} className="overflow-hidden">
              <div className="grid gap-4 p-4">
                <div>
                  <label htmlFor="description" className="text-sm font-medium">What it does</label>
                  <input id="description" type="text" placeholder="A habit tracker for…" value={description} maxLength={1000} onChange={(e) => setDescription(e.target.value)} className={field} />
                </div>
                <div>
                  <label htmlFor="key" className="text-sm font-medium">Your Gemini API key</label>
                  <input id="key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className={field} />
                  <p className="mt-1.5 text-xs text-[var(--text-2)]">
                    Optional. Sent once, never stored. Get one at{" "}
                    <a className="text-[var(--accent)] hover:underline" href="https://aistudio.google.com/apikey">aistudio.google.com</a>.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--text-2)]">
            {canShare && (
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                List on the public board
              </label>
            )}
            <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="text-[var(--accent)] hover:underline">
              {more ? "Fewer options" : "More options"}
            </button>
          </div>
          <button
            type="submit"
            disabled={running || (!githubUrl.trim() && !liveUrl.trim())}
            className="ml-auto h-10 rounded-full bg-[var(--accent)] px-5 text-sm font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:bg-[var(--surface-2)] disabled:text-[var(--text-2)] disabled:hover:opacity-100"
          >
            {running ? "Reviewing…" : "Review"}
          </button>
        </div>
      </form>

      <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--text-2)]">
        Try
        {EXAMPLES.map((repo) => (
          <button key={repo} type="button" onClick={() => setGithubUrl(`https://github.com/${repo}`)} className="font-mono text-xs text-[var(--text)] underline decoration-[var(--hairline)] underline-offset-4 transition-colors hover:text-[var(--accent)]">
            {repo}
          </button>
        ))}
      </p>

      <div ref={outputRef} className="scroll-mt-4">
        {running && !error && !inline && (
          <div className="mt-6 max-w-2xl">
            <Progress steps={steps} />
          </div>
        )}
        <AnimatePresence>
          {error && (
            <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DURATION, ease: EASE }} role="alert" className="card mt-6 flex max-w-2xl items-start gap-3 p-5">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 border-[var(--text-2)] text-xs font-semibold text-[var(--text-2)]">!</span>
              <div>
                <p className="font-semibold">That didn&apos;t work.</p>
                <p className="mt-1 text-sm text-[var(--text-2)]">{error}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {inline && (
          <div className="mt-8 space-y-3">
            <ReportActions review={inline.review} subject={inline.subject} />
            <Report review={inline.review} subject={inline.subject} reviewedAt={inline.reviewedAt} />
          </div>
        )}
      </div>
    </>
  );
}
