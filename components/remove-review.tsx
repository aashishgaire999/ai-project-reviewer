"use client";

import { useState } from "react";
import { OPT_OUT_FILE, SITE_OPT_OUT_PATH, SITE_OPT_OUT_TEXT } from "@/lib/optout-file";
import type { Subject } from "@/lib/review-types";

// Lets a project's owner take its review down, without signing in.
export function RemoveReview({ subjectKey, kind }: { subjectKey: string; kind: Subject["kind"] }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/remove", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: subjectKey }) });
      const data = await res.json().catch(() => null);
      if (res.ok) setDone(true);
      else setError(data?.error || "Something went wrong. Try again.");
    } catch {
      setError("Couldn't reach the server. Try again.");
    }
    setBusy(false);
  }

  if (done) return <p role="status" className="text-sm">Removed. While the file stays in place, new reviews of it are not saved.</p>;

  return (
    <div className="text-sm text-[var(--text-2)]">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="text-[var(--accent)] hover:underline">
        Own this project? Remove this review
      </button>
      {open && (
        <div className="mt-3 max-w-xl space-y-3">
          <p>
            {kind === "repo" ? (
              <>
                Add a file named <code className="font-mono text-[var(--text)]">{OPT_OUT_FILE}</code> to the top folder of the repository&apos;s main branch. It can be empty.
              </>
            ) : (
              <>
                Publish a plain text file at <code className="font-mono text-[var(--text)]">{SITE_OPT_OUT_PATH}</code> containing{" "}
                <code className="font-mono text-[var(--text)]">{SITE_OPT_OUT_TEXT}</code>.
              </>
            )}{" "}
            Then press the button.
          </p>
          <button onClick={remove} disabled={busy} className="rounded-full bg-[var(--surface-2)] px-3.5 py-1.5 font-medium text-[var(--text)] transition-colors hover:text-[var(--accent)] disabled:opacity-50">
            {busy ? "Checking…" : "Remove this review"}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </div>
  );
}
