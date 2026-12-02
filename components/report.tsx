"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { DURATION, EASE } from "@/lib/motion";
import { groundingNote, LABELS, toMarkdown, verdict, formatValue } from "@/lib/report-format";
import { CATEGORIES, type Item, type Review, type Subject } from "@/lib/review-types";
import { Rings } from "./rings";

const buttonQuiet = "rounded-full bg-[var(--surface-2)] px-3.5 py-1.5 text-sm font-medium transition-colors hover:text-[var(--accent)]";

// Copy buttons for a review. With a path, also copies a link to its page.
export function ReportActions({ review, subject, path }: { review: Review; subject: Subject; path?: string }) {
  const [copied, setCopied] = useState<"link" | "markdown" | null>(null);
  async function copy(kind: "link" | "markdown") {
    try {
      await navigator.clipboard.writeText(kind === "link" ? new URL(path!, window.location.origin).toString() : toMarkdown(review, subject.label));
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }
  return (
    <div className="flex flex-wrap gap-2">
      {path && (
        <button onClick={() => copy("link")} className={buttonQuiet}>
          {copied === "link" ? "Link copied" : "Copy link"}
        </button>
      )}
      <button onClick={() => copy("markdown")} className={buttonQuiet}>
        {copied === "markdown" ? "Copied" : "Copy as Markdown"}
      </button>
    </div>
  );
}

function ReadLine({ read }: { read: string[] }) {
  const [all, setAll] = useState(false);
  if (!read.length) return null;
  const shown = all ? read : read.slice(0, 3);
  return (
    <p className={all ? "" : "truncate"} title={all ? undefined : `Read: ${read.join(", ")}`}>
      Read: <span className="font-mono text-[var(--text)]">{shown.join(", ")}</span>
      {read.length > 3 && (
        <button onClick={() => setAll((a) => !a)} className="ml-1.5 text-[var(--accent)] hover:underline">
          {all ? "show less" : `+${read.length - 3} more`}
        </button>
      )}
    </p>
  );
}

// Collapsed: title plus one line of detail. Open: the full detail and the
// file it was seen in.
function Row({ item, marker, warn, tag }: { item: Item; marker?: React.ReactNode; warn?: boolean; tag?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="border-t border-[var(--hairline)] first:border-t-0">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`my-1 flex w-full items-start gap-2.5 py-1.5 text-left ${warn ? "border-l-[3px] border-[var(--warn)] pl-2.5" : ""}`}
      >
        {marker}
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold">{item.title}</span>
            {tag && (
              <span className="shrink-0 rounded-full px-1.5 py-px text-xs font-medium" style={{ background: "color-mix(in srgb, var(--warn) 14%, transparent)", color: "var(--warn)" }}>
                {tag}
              </span>
            )}
          </span>
          {item.detail && <span className={`block text-sm leading-snug text-[var(--text-2)] ${open ? "" : "truncate"}`}>{item.detail}</span>}
          <AnimatePresence initial={false}>
            {open && (
              <motion.span initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DURATION, ease: EASE }} className="block overflow-hidden">
                <span className="mt-1 block text-xs text-[var(--text-2)]">
                  {item.evidence ? (
                    <>
                      Seen in <span className="font-mono text-[var(--text)]">{item.evidence}</span>
                    </>
                  ) : (
                    "No specific file cited."
                  )}
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <svg viewBox="0 0 20 20" className={`mt-0.5 h-4 w-4 shrink-0 text-[var(--text-2)] transition-transform ${open ? "rotate-90" : ""}`} aria-hidden>
          <path d="M7 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </li>
  );
}

type Tone = "strong" | "normal" | "quiet";
type PanelSpec = { key: string; title: string; short: string; tone: Tone; body: React.ReactNode };

function panelClass(tone: Tone) {
  if (tone === "strong") return "card p-4 !border-[color-mix(in_srgb,var(--warn)_40%,transparent)]";
  if (tone === "quiet") return "card p-4 !bg-transparent";
  return "card p-4";
}

function Panel({ spec }: { spec: PanelSpec }) {
  return (
    <section className={panelClass(spec.tone)}>
      <h3 className={`text-sm font-semibold ${spec.tone === "quiet" ? "text-[var(--text-2)]" : ""}`}>{spec.title}</h3>
      <ul className={`mt-1 ${spec.tone === "quiet" ? "opacity-80" : ""}`}>{spec.body}</ul>
    </section>
  );
}

// On phones the four panels become tabs, so the report stays short.
function PanelTabs({ panels }: { panels: PanelSpec[] }) {
  const [active, setActive] = useState(panels[0]?.key);
  const current = panels.find((p) => p.key === active) ?? panels[0];
  if (!current) return null;
  return (
    <div className="md:hidden">
      <div role="tablist" className="flex gap-1 rounded-full bg-[var(--surface-2)] p-1">
        {panels.map((p) => (
          <button
            key={p.key}
            role="tab"
            aria-selected={p.key === current.key}
            onClick={() => setActive(p.key)}
            className={`flex-1 rounded-full px-2 py-1.5 text-xs font-medium transition-colors ${p.key === current.key ? "bg-[var(--surface)] text-[var(--text)]" : "text-[var(--text-2)]"}`}
          >
            {p.short}
          </button>
        ))}
      </div>
      <div className="mt-3" role="tabpanel">
        <Panel spec={current} />
      </div>
    </div>
  );
}

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// showLabel: false on a review page, where the page heading already names the project.
export function Report({ review, subject, reviewedAt, showLabel = true }: { review: Review; subject: Subject; reviewedAt: string; showLabel?: boolean }) {
  const grounding = groundingNote(review, subject.kind);

  const panels: PanelSpec[] = [
    review.improvements.length > 0 && {
      key: "fix",
      title: "Fix next",
      short: "Fix next",
      tone: "strong" as Tone,
      body: review.improvements.map((item, i) => <Row key={item.title} item={item} warn tag={i === 0 ? "Highest impact" : undefined} />),
    },
    review.roadmap.length > 0 && {
      key: "roadmap",
      title: "Roadmap",
      short: "Roadmap",
      tone: "normal" as Tone,
      body: review.roadmap.map((item, i) => (
        <Row
          key={item.title}
          item={item}
          marker={<span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[var(--surface-2)] text-xs font-medium">{i + 1}</span>}
        />
      )),
    },
    review.strengths.length > 0 && {
      key: "working",
      title: "What's working",
      short: "Working",
      tone: "normal" as Tone,
      body: review.strengths.map((item) => <Row key={item.title} item={item} />),
    },
    review.references.length > 0 && {
      key: "study",
      title: "Worth studying",
      short: "Study",
      tone: "quiet" as Tone,
      body: review.references.map((item) => <Row key={item.title} item={item} />),
    },
  ].filter(Boolean) as PanelSpec[];

  return (
    <article className="space-y-3">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-2" aria-label={`Score ${review.score} out of 10, ${verdict(review.score)}`}>
            <Rings values={CATEGORIES.map((c) => review.breakdown[c] ?? 0)} size={160} stroke={11} gap={3}>
              <p className="text-5xl font-semibold leading-none tracking-tight">{review.score}</p>
            </Rings>
            <span className="text-sm font-medium">{verdict(review.score)}</span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {showLabel && (
                <a href={subject.url} className="truncate font-mono text-sm text-[var(--accent)] hover:underline">
                  {subject.label}
                </a>
              )}
              <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-medium" title={grounding.note}>
                {grounding.label}
              </span>
            </div>
            <p className="mt-2 text-xl font-semibold leading-snug">{review.summary}</p>
            {review.one_liner && <p className="mt-1 text-[var(--text-2)]">{review.one_liner}</p>}
            <dl className="mt-4 grid gap-x-6 sm:grid-cols-2">
              {CATEGORIES.map((key, i) => (
                <div key={key} title={review.reasons?.[key]} className="flex items-center justify-between gap-3 border-t border-[var(--hairline)] py-2">
                  <dt className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--ring-${i + 1})` }} />
                    {LABELS[key]}
                  </dt>
                  <dd className="text-sm font-semibold">{formatValue(review.breakdown[key])}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 space-y-1 border-t border-[var(--hairline)] pt-3 text-xs text-[var(--text-2)]">
              <ReadLine read={review.grounded.read ?? []} />
              <p>{grounding.note}</p>
              {(review.grounded.adjustments?.length ?? 0) > 0 && <p>{review.grounded.adjustments!.join(" · ")}</p>}
              <p>Reviewed {dateFormat.format(new Date(reviewedAt))}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="hidden gap-3 md:grid md:grid-cols-2">
        {panels.map((spec) => (
          <Panel key={spec.key} spec={spec} />
        ))}
      </div>
      <PanelTabs panels={panels} />
    </article>
  );
}
