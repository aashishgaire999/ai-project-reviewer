"use client";

import { CATEGORIES, type BoardEntry } from "@/lib/review-types";
import { verdict } from "./report";
import { Rings } from "./rings";

function ago(iso: string) {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 60) return minutes <= 1 ? "just now" : `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function Card({ entry }: { entry: BoardEntry }) {
  return (
    <a href={entry.subject.url} className="card flex min-w-0 flex-col items-center gap-3 p-4 transition-colors hover:border-[var(--text-2)]">
      <Rings values={CATEGORIES.map((c) => entry.breakdown[c] ?? 0)} size={112} stroke={8} gap={3}>
        <span className="text-3xl font-semibold tracking-tight">{entry.score}</span>
      </Rings>
      <span className="rounded-full bg-[var(--surface-2)] px-3 py-1 text-xs font-medium">{verdict(entry.score)}</span>
      <p className="font-mono w-full truncate text-center text-xs" title={entry.subject.label}>{entry.subject.label}</p>
      <p className="text-xs text-[var(--text-2)]">
        {entry.subject.kind === "site" ? "Site · " : ""}
        {ago(entry.reviewedAt)}
      </p>
    </a>
  );
}

// Shared reviews, newest first. Every card is a real saved review.
export function Board({ entries }: { entries: BoardEntry[] }) {
  return (
    <div className="mx-auto max-w-5xl">
      <h2 className="text-3xl font-semibold tracking-tight">Recent reviews</h2>
      <p className="mt-2 text-sm text-[var(--text-2)]">Reviews people chose to share.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {entries.map((entry) => (
          <Card key={entry.subject.key} entry={entry} />
        ))}
      </div>
    </div>
  );
}
