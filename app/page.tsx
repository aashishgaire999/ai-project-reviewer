import { connection } from "next/server";
import { Board } from "@/components/board";
import { Container, SiteFooter, SiteHeader } from "@/components/frame";
import { ReviewForm } from "@/components/review-form";
import { getBoard, storeEnabled } from "@/lib/saved";

const STEPS = [
  { title: "Reads the code", body: "The README, manifest, CI workflow, tests and the most central source files, up to about 200 KB." },
  { title: "Visits the site", body: "If you give a live URL, its title, description and visible text." },
  { title: "Scores four things", body: "Code quality, originality, completeness and docs, capped by facts it checked itself." },
];

export default async function Home() {
  // The board changes with every shared review, so read it per request.
  await connection();
  const entries = await getBoard(12);

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="pt-12 sm:pt-20">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Your code, honestly reviewed.</h1>
          <p className="mt-3 text-base text-[var(--text-2)] sm:text-xl">Paste a repo. Get a score.</p>
          <div className="mt-8">
            <ReviewForm canShare={storeEnabled} />
          </div>
        </Container>

        {entries.length > 0 && (
          <Container className="pt-16 sm:pt-24">
            <section id="recent" className="scroll-mt-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xl font-semibold">Recent reviews</h2>
                <p className="hidden text-sm text-[var(--text-2)] sm:block">Shared by the people who ran them</p>
              </div>
              <div className="mt-4">
                <Board entries={entries} />
              </div>
            </section>
          </Container>
        )}

        <Container className="py-16 sm:py-24">
          <section>
            <h2 className="text-xl font-semibold">How it works</h2>
            <ol className="mt-4 grid gap-6 sm:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.title} className="border-t border-[var(--hairline)] pt-4">
                  <p className="font-mono text-xs text-[var(--text-2)]">{i + 1}</p>
                  <h3 className="mt-1 font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm text-[var(--text-2)]">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
