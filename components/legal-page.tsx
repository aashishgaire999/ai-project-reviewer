import { Container, SiteFooter, SiteHeader } from "./frame";

export const CONTACT_URL = "https://github.com/aashishgaire999/ai-project-reviewer/issues";

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="text-[var(--accent)] hover:underline">
      {children}
    </a>
  );
}

// A plain page of headed sections, used for the privacy and terms pages.
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: { heading: string; body: React.ReactNode }[] }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main>
        <Container className="py-12 sm:py-16">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
            <p className="mt-2 text-sm text-[var(--text-2)]">Last updated {updated}</p>
            {sections.map((s) => (
              <section key={s.heading} className="mt-8 space-y-3 text-base">
                <h2 className="text-xl font-semibold">{s.heading}</h2>
                {s.body}
              </section>
            ))}
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
