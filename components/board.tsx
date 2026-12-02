import Link from "next/link";
import { reviewPath } from "@/lib/paths";
import { verdict } from "@/lib/report-format";
import { CATEGORIES, type BoardEntry } from "@/lib/review-types";
import { Rings } from "./rings";

const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" });

// Shared reviews, newest first, as a list. Each row opens that review's page.
export function Board({ entries }: { entries: BoardEntry[] }) {
  return (
    <ul className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
      {entries.map((entry) => (
        <li key={entry.subject.key}>
          <Link href={reviewPath(entry.subject)} className="flex items-center gap-4 py-3 transition-colors hover:bg-[var(--surface-2)] sm:px-2">
            <Rings values={CATEGORIES.map((c) => entry.breakdown[c] ?? 0)} size={40} stroke={4} gap={1.5} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm">{entry.subject.label}</span>
              <span className="block text-xs text-[var(--text-2)]">
                {entry.subject.kind === "site" ? "Site · " : ""}
                {dateFormat.format(new Date(entry.reviewedAt))}
              </span>
            </span>
            <span className="hidden text-sm text-[var(--text-2)] sm:block">{verdict(entry.score)}</span>
            <span className="w-8 text-right text-xl font-semibold">{entry.score}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
