"use client";

import { AnimatePresence, motion } from "framer-motion";
import { DURATION, EASE, scrollBehavior } from "@/lib/motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ReviewEvent, StepId, StepStatus } from "@/lib/events";
import { createEventParser } from "@/lib/ndjson";
import type { BoardEntry, Review, Subject } from "@/lib/review-types";
import { Report } from "./report";
import { Board } from "./stack";

const EXAMPLES = ["sindresorhus/is", "vercel/swr", "aashishgaire999/ai-project-reviewer"];

const STEPS: { id: StepId; label: string }[] = [
  { id: "repo", label: "Reading the repo" },
  { id: "site", label: "Visiting the site" },
  { id: "review", label: "Writing the review" },
];

type Steps = Record<StepId, StepStatus | "waiting">;
const NO_STEPS: Steps = { repo: "waiting", site: "waiting", review: "waiting" };

function Headline() {
  return (
    <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
      Your code, honestly reviewed.
    </h1>
  );
}

function StepDot({ status }: { status: Steps[StepId] }) {
  if (status === "done")
    return (
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-sm font-semibold text-[var(--on-accent)]">
        ✓
      </span>
    );
  if (status === "running")
    return (
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-[var(--accent)] border-t-transparent" />
    );
  if (status === "failed") return <span className="grid h-8 w-8 place-items-center rounded-full border-2 border-[var(--text-2)] text-sm font-semibold text-[var(--text-2)]">!</span>;
  if (status === "skipped") return <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--surface-2)] text-sm text-[var(--text-2)]">–</span>;
  return <span className="h-8 w-8 rounded-full border-2 border-[var(--hairline)]" />;
}

function Progress({ steps }: { steps: Steps }) {
  const done = Object.values(steps).filter((s) => s === "done" || s === "skipped" || s === "failed").length;
  return (
    <motion.div className="card p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: DURATION, ease: EASE }} role="status" aria-live="polite">
      <p className="text-xl font-semibold">Reviewing your project…</p>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
        <motion.div className="h-full rounded-full bg-[var(--accent)]" animate={{ width: `${(done / 3) * 100}%` }} transition={{ duration: DURATION, ease: EASE }} />
      </div>
      <ol className="mt-4 divide-y divide-[var(--hairline)]">
        {STEPS.map((step) => (
          <li key={step.id} className={`flex items-center gap-3 py-3 ${steps[step.id] === "waiting" ? "opacity-50" : ""}`}>
            <StepDot status={steps[step.id]} />
            <div>
              <p className="text-sm font-medium">{step.label}</p>
              {steps[step.id] === "skipped" && <p className="text-xs text-[var(--text-2)]">No live URL</p>}
              {steps[step.id] === "failed" && step.id === "site" && <p className="text-xs text-[var(--text-2)]">Couldn&apos;t load, skipping</p>}
            </div>
          </li>
        ))}
      </ol>
    </motion.div>
  );
}

export default function Home() {
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [description, setDescription] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [more, setMore] = useState(false);
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Steps>(NO_STEPS);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ review: Review; subject: Subject; reviewedAt: string; reused: boolean } | null>(null);
  const [share, setShare] = useState(true);
  const [board, setBoard] = useState<{ enabled: boolean; entries: BoardEntry[] }>({ enabled: false, entries: [] });

  const loadBoard = useCallback(() => {
    fetch("/api/board")
      .then((res) => res.json())
      .then((data) => setBoard({ enabled: Boolean(data?.enabled), entries: Array.isArray(data?.entries) ? data.entries : [] }))
      .catch(() => {});
  }, []);
  useEffect(() => loadBoard(), [loadBoard]);
  // Bring the finished report to the top of the screen so it fits in one view.
  // Two frames later, so the progress card above it is gone and the layout
  // has settled before the scroll target is measured.
  useEffect(() => {
    if (!result) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => reportRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }));
    });
    return () => cancelAnimationFrame(frame);
  }, [result]);
  const outputRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function handle(event: ReviewEvent) {
    if (event.type === "step") setSteps((s) => ({ ...s, [event.step]: event.status }));
    else if (event.type === "result") {
      setResult({ review: event.review, subject: event.subject, reviewedAt: event.reviewedAt, reused: event.reused });
      loadBoard();
    }
    else setError(event.error);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true);
    setError("");
    setResult(null);
    setSteps(NO_STEPS);
    requestAnimationFrame(() => outputRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }));
    const request = new AbortController();
    requestRef.current = request;
    try {
      const res = await fetch("/api/review", {
        signal: request.signal,
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUrl, liveUrl, description, apiKey, share }),
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => null);
        setError(data?.error || "Something went wrong. Try again.");
      } else {
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let gotResult = false;
        const parser = createEventParser(
          (event) => {
            if (event.type !== "step") gotResult = true;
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
        if (!gotResult && !request.signal.aborted) setError("The review stopped before it finished. Try again.");
      }
    } catch {
      // A review cancelled by going home is not an error.
      if (!request.signal.aborted) setError("Couldn't reach the server. Check your connection and try again.");
    }
    if (requestRef.current === request) {
      requestRef.current = null;
      setRunning(false);
    }
  }

  // The logo works like a home button: cancel any running review, clear the
  // page back to its first state and scroll to the top.
  function goHome() {
    requestRef.current?.abort();
    requestRef.current = null;
    setRunning(false);
    setGithubUrl("");
    setLiveUrl("");
    setDescription("");
    setMore(false);
    setResult(null);
    setError("");
    setSteps(NO_STEPS);
    loadBoard();
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  }

  function startOver() {
    setResult(null);
    setError("");
    setSteps(NO_STEPS);
    formRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
    setTimeout(() => inputRef.current?.focus(), 500);
  }

  return (
    <div className="min-h-screen overflow-x-clip">
      <main>
        <section className="mx-auto max-w-6xl px-4 pt-16 text-center sm:px-6 sm:pt-24">
          <div className="flex justify-center">
          <Link
            href="/"
            onClick={(e) => {
              // Plain clicks reset in place; Cmd/Ctrl/middle-click still open a new tab.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              goHome();
            }}
            className="flex items-center gap-2 rounded-full px-3 py-1 text-base font-semibold text-[var(--accent)] transition-opacity hover:opacity-75"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
              <circle cx="12" cy="12" r="9" fill="none" stroke="var(--ring-1)" strokeWidth="3" strokeDasharray="44 100" strokeLinecap="round" transform="rotate(-90 12 12)" />
              <circle cx="12" cy="12" r="4.5" fill="none" stroke="var(--ring-3)" strokeWidth="3" strokeDasharray="20 100" strokeLinecap="round" transform="rotate(-90 12 12)" />
            </svg>
            Project Reviewer
          </Link>
          </div>
          <div className="mt-3"><Headline /></div>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[var(--text-2)] sm:text-xl">
            Paste a repo. Get a score.
          </p>
        </section>

        <section ref={formRef} className="mx-auto mt-10 max-w-2xl scroll-mt-24 px-4 sm:px-6">
          <form onSubmit={submit}>
            <label htmlFor="github" className="sr-only">GitHub repository URL</label>
            <div className="card flex items-center gap-2 !rounded-full p-1.5 pl-5 focus-within:border-[var(--accent)]">
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-[var(--text-2)]" aria-hidden>
                <path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
              </svg>
              <input
                ref={inputRef}
                id="github"
                type="url"
                placeholder="https://github.com/owner/repo"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-[var(--text-2)]"
              />
              <button
                type="submit"
                disabled={running || (!githubUrl.trim() && !liveUrl.trim())}
                className="flex h-12 shrink-0 items-center rounded-full bg-[var(--accent)] px-5 text-base font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90 disabled:bg-[var(--surface-2)] disabled:text-[var(--text-2)] disabled:hover:opacity-100"
              >
                {running ? "Reviewing…" : "Review"}
              </button>
            </div>

            <label htmlFor="live" className="sr-only">Live site URL (optional)</label>
            <div className="mx-auto mt-3 flex max-w-xl items-center gap-3 rounded-full border border-transparent bg-[var(--surface-2)] px-5 focus-within:border-[var(--accent)]">
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-[var(--text-2)]" aria-hidden>
                <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M2.5 12h19M12 2.5c2.6 2.6 3.9 5.8 3.9 9.5s-1.3 6.9-3.9 9.5c-2.6-2.6-3.9-5.8-3.9-9.5s1.3-6.9 3.9-9.5Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              <input
                id="live"
                type="url"
                placeholder="Live site, or use this on its own"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-3 text-base outline-none placeholder:text-[var(--text-2)]"
              />
            </div>

            {board.enabled && (
              <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 text-sm text-[var(--text-2)]">
                <input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
                Share the score on the public board
              </label>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-[var(--text-2)]">Try</span>
              {EXAMPLES.map((repo) => (
                <button
                  key={repo}
                  type="button"
                  onClick={() => setGithubUrl(`https://github.com/${repo}`)}
                  className="font-mono rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs transition-colors hover:text-[var(--accent)]"
                >
                  {repo}
                </button>
              ))}
              <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="ml-1 text-[var(--accent)] hover:underline">
                {more ? "Fewer options" : "More options"}
              </button>
            </div>

            <AnimatePresence initial={false}>
              {more && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DURATION, ease: EASE }} className="overflow-hidden">
                  <div className="card mt-4 grid gap-4 p-5 text-left">
                    {[
                      { id: "description", label: "What it does", type: "text", placeholder: "A habit tracker for…", value: description, set: setDescription },
                    ].map((f) => (
                      <div key={f.id}>
                        <label htmlFor={f.id} className="text-sm font-medium">{f.label}</label>
                        <input id={f.id} type={f.type} placeholder={f.placeholder} value={f.value} maxLength={1000} onChange={(e) => f.set(e.target.value)} className="mt-1.5 w-full rounded-lg bg-[var(--surface-2)] px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]" />
                      </div>
                    ))}
                    <div>
                      <label htmlFor="key" className="text-sm font-medium">Your Gemini API key</label>
                      <input id="key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} className="mt-1.5 w-full rounded-lg bg-[var(--surface-2)] px-3.5 py-2.5 text-base outline-none focus:ring-2 focus:ring-[var(--accent)]" />
                      <p className="mt-1.5 text-xs text-[var(--text-2)]">
                        Optional. Sent once, never stored.{" "}
                        <a className="text-[var(--accent)] hover:underline" href="https://aistudio.google.com/apikey">aistudio.google.com</a>.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </section>

        <section ref={outputRef} className="mx-auto max-w-5xl scroll-mt-20 px-4 sm:px-6">
          {/* No exit animation: the card must leave the layout at once so the report scroll lands right. */}
          {running && !result && !error && <div key="p" className="pt-12"><Progress steps={steps} /></div>}
          <AnimatePresence>
            {error && (
              <motion.div key="e" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DURATION, ease: EASE }} role="alert" className="card mt-12 flex items-start gap-4 p-6">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-[var(--text-2)] font-semibold text-[var(--text-2)]">!</span>
                <div>
                  <p className="font-semibold">That didn&apos;t work.</p>
                  <p className="mt-1 text-[var(--text-2)]">{error}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {result && (
            <div ref={reportRef} className="mt-12 scroll-mt-4">
              <Report review={result.review} subject={result.subject} reviewedAt={result.reviewedAt} reused={result.reused} onReset={startOver} />
            </div>
          )}
        </section>

        {board.entries.length > 0 && (
          <section className="px-4 pt-20 sm:px-6">
            <Board entries={board.entries} />
          </section>
        )}

        <section id="how" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-3">
            {[
              { title: "Reads the code", body: "The README, manifest, CI workflow, tests and the most central source files, up to about 200 KB." },
              { title: "Visits the site", body: "If you give a live URL, its title, description and visible text." },
              { title: "Scores four things", body: "Code quality, originality, completeness and docs, capped by facts it checked itself." },
            ].map((step, i) => (
              <li key={step.title} className="border-t border-[var(--hairline)] pt-4">
                <p className="font-mono text-xs text-[var(--text-2)]">{i + 1}</p>
                <h3 className="mt-1 text-xl font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-[var(--text-2)]">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-[var(--hairline)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-[var(--text-2)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Built with{" "}
            <a href="https://codyza.com" className="font-semibold text-[var(--text)] hover:text-[var(--accent)]">Codyza</a>
          </p>
          <p>
            <a href="https://github.com/aashishgaire999/ai-project-reviewer" className="hover:text-[var(--text)] hover:underline">GitHub</a>
            {" "}· A second opinion, not a verdict.
          </p>
        </div>
      </footer>
    </div>
  );
}
