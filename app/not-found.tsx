import Link from "next/link";
import { Container, SiteFooter, SiteHeader } from "@/components/frame";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="py-20">
          <h1 className="text-3xl font-semibold tracking-tight">No review here</h1>
          <p className="mt-2 text-[var(--text-2)]">It may have expired after 90 days, or the link is wrong.</p>
          <Link href="/" className="mt-6 inline-flex h-10 items-center rounded-full bg-[var(--accent)] px-5 text-sm font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90">
            Review a repo
          </Link>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
