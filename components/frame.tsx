import { BRAND } from "@/lib/brand";
import Link from "next/link";

// One width and one left edge for every section on every page.
export function Container({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-4xl px-4 sm:px-6 ${className}`}>{children}</div>;
}

export function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="var(--ring-1)" strokeWidth="3" strokeDasharray="44 100" strokeLinecap="round" transform="rotate(-90 12 12)" />
      <circle cx="12" cy="12" r="4.5" fill="none" stroke="var(--ring-3)" strokeWidth="3" strokeDasharray="20 100" strokeLinecap="round" transform="rotate(-90 12 12)" />
    </svg>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--hairline)]">
      <Container className="flex h-14 items-center justify-between">
        {/* A full page load, so going home also cancels a review in progress. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="flex items-center gap-2 text-sm font-semibold">
          <Logo />
          {BRAND}
        </a>
        <nav className="flex items-center gap-5 text-sm text-[var(--text-2)]">
          <Link href="/#recent" className="transition-colors hover:text-[var(--text)]">Recent</Link>
          <a href="https://github.com/aashishgaire999/ai-project-reviewer" className="transition-colors hover:text-[var(--text)]">GitHub</a>
        </nav>
      </Container>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--hairline)]">
      <Container className="flex flex-col gap-1 py-6 text-sm text-[var(--text-2)] sm:flex-row sm:justify-between">
        <p>
          Built with{" "}
          <a href="https://codyza.com" className="font-medium text-[var(--text)] transition-colors hover:text-[var(--accent)]">Codyza</a>
        </p>
        <p>A second opinion, not a verdict.</p>
        <nav className="flex gap-4">
          <Link href="/privacy" className="transition-colors hover:text-[var(--text)]">Privacy</Link>
          <Link href="/terms" className="transition-colors hover:text-[var(--text)]">Terms</Link>
        </nav>
      </Container>
    </footer>
  );
}
