"use client";

import { Container, SiteFooter, SiteHeader } from "@/components/frame";

// Shown when a page fails to load, e.g. the review store is briefly
// unreachable. Different from "No review here": the review may well exist.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="py-20">
          <h1 className="text-3xl font-semibold tracking-tight">Couldn&apos;t load this page</h1>
          <p className="mt-2 text-[var(--text-2)]">The saved reviews couldn&apos;t be reached just now. The review is not lost.</p>
          <button onClick={reset} className="mt-6 inline-flex h-10 items-center rounded-full bg-[var(--accent)] px-5 text-sm font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90">
            Try again
          </button>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
