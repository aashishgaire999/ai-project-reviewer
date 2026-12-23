import { BRAND } from "@/lib/brand";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container, SiteFooter, SiteHeader } from "./frame";
import { RemoveReview } from "./remove-review";
import { Report, ReportActions } from "./report";
import { imageSize } from "./review-image";
import { reviewPath } from "@/lib/paths";
import { getSavedReview } from "@/lib/saved";

// Title and description for a review page. Reviews not on the public board
// are reachable by link but kept out of search results.
export async function reviewMetadata(key: string): Promise<Metadata> {
  // A store error is shown by the page itself; the title just stays generic.
  const saved = await getSavedReview(key).catch(() => null);
  if (!saved) return { title: `Review not found · ${BRAND}` };
  const { subject, review } = saved;
  const title = `${subject.label}: ${review.score}/10 · ${BRAND}`;
  return {
    title,
    description: review.summary,
    openGraph: { title, description: review.summary, images: [{ url: `/og?key=${encodeURIComponent(key)}`, ...imageSize }] },
    twitter: { card: "summary_large_image" },
    robots: saved.public ? undefined : { index: false },
  };
}

export async function SavedReviewPage({ subjectKey }: { subjectKey: string }) {
  const saved = await getSavedReview(subjectKey);
  if (!saved) notFound();
  const { subject, review, reviewedAt } = saved;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="pt-8 sm:pt-12">
          <Link href="/#recent" className="text-sm text-[var(--text-2)] transition-colors hover:text-[var(--text)]">
            ← Recent reviews
          </Link>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-3xl font-semibold tracking-tight">{subject.label}</h1>
              <a href={subject.url} className="mt-1 inline-block text-sm text-[var(--accent)] hover:underline">
                {subject.kind === "repo" ? "View on GitHub" : "Visit the site"}
              </a>
            </div>
            <ReportActions review={review} subject={subject} path={reviewPath(subject)} />
          </div>
          <div className="mt-6">
            <Report review={review} subject={subject} reviewedAt={reviewedAt} showLabel={false} />
          </div>
          <div className="mt-8">
            <RemoveReview subjectKey={subjectKey} kind={subject.kind} />
          </div>
          <div className="mt-12 border-t border-[var(--hairline)] py-10">
            <p className="text-xl font-semibold">Want a second opinion on your own project?</p>
            <Link href="/" className="mt-4 inline-flex h-10 items-center rounded-full bg-[var(--accent)] px-5 text-sm font-medium text-[var(--on-accent)] transition-opacity hover:opacity-90">
              Review a repo
            </Link>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
